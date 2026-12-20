import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  Eye,
  FileCheck2,
  FolderGit2,
  Lock,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Unlock,
  Video,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../components/AuthContext';
import {
  EventLogo,
  StudentMonogram,
} from '../components/BrandVisuals';
import { CertificateModal } from '../components/CertificateModal';
import { EndorsementModal } from '../components/EndorsementModal';
import { SkillProofModal } from '../components/SkillProofModal';
import { getFriendlyFirebaseError } from '../lib/firebase';
import {
  acceptJoinRequest,
  fetchIncomingJoinRequests,
  fetchSentJoinRequests,
  rejectJoinRequest,
  withdrawJoinRequest,
} from '../services/firestoreService';
import type {
  CloudJoinRequest,
  PageId,
  ProjectNeed,
  RankedMatch,
  RequestStatus,
  SkillProof,
  SlotKey,
  StudentCertificate,
  StudentProfile,
} from '../types';
import { formatGitHubRepoLabel, sanitizeExternalUrl } from '../utils/urlSafety';

interface MatchesPageProps {
  needs: ProjectNeed[];
  activeNeed: ProjectNeed;
  userProfile: StudentProfile;
  acceptedProjectsByStudent: Record<string, string[]>;
  onSelectActiveNeed: (needId: string) => void;
  rankedMatches: RankedMatch[];
  acceptedCount: number;
  missingTeamSkills: string[];
  skillFilter: string | null;
  onChangeSkillFilter: (skill: string | null) => void;
  gapsOnly: boolean;
  onChangeGapsOnly: (gapsOnly: boolean) => void;
  endorsedIds: string[];
  onAddVerifiedEndorsement: (
    studentId: string,
    skill: string,
    note: string,
    sharedProjectName: string
  ) => void;
  onRemoveVerifiedEndorsement: (studentId: string) => void;
  onUpdateRequest: (studentId: string, status: RequestStatus) => void;
  onNavigate: (page: PageId) => void;
}

type SortKey = 'total' | 'skill' | 'schedule' | 'endorsements';
type ActiveView = 'matches' | 'requests';
type StatusFilter = 'all' | 'none' | 'requested' | 'accepted' | 'rejected';

// Each schedule block in TeamUp represents a 2-hour block (Morning 9-11, Afternoon 14-16, Evening 18-20)
const HOURS_PER_SLOT = 2;

function getWeeklyHours(freeSlots: SlotKey[]): number {
  return freeSlots.length * HOURS_PER_SLOT;
}

function formatSlotLabel(slot: SlotKey): string {
  return slot.replace('-', ' ');
}

function getPublicCertificates(student: StudentProfile): StudentCertificate[] {
  return (student.certificates ?? []).filter((cert) => !cert.isPrivate);
}

function getPublicSkillProofs(student: StudentProfile): SkillProof[] {
  return (student.skillProofs ?? []).filter((proof) => !proof.isPrivate);
}

function getVisibleContact(
  student: StudentProfile,
  requestStatus: RequestStatus
): string | null {
  if (requestStatus !== 'accepted') return null;
  return student.contact?.trim() ? student.contact : null;
}

function RequestStatusBadge({ status }: { status: RequestStatus }) {
  if (status === 'accepted') {
    return (
      <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-3.5 py-1.5 text-sm font-semibold text-white whitespace-nowrap">
        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Accepted</span>
      </span>
    );
  }
  if (status === 'requested') {
    return (
      <span className="glass-input inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] border-[#8E2C4A] px-3.5 py-1.5 text-sm font-semibold text-[#8E2C4A] whitespace-nowrap dark:text-[#E49CB8]">
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Pending</span>
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="glass-input inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-sm font-semibold text-[#6B5058] whitespace-nowrap dark:text-[#A9959C]">
        <X className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Rejected</span>
      </span>
    );
  }
  return null;
}

export function MatchesPage({
  needs,
  activeNeed,
  userProfile,
  acceptedProjectsByStudent,
  onSelectActiveNeed,
  rankedMatches,
  acceptedCount,
  missingTeamSkills,
  skillFilter,
  onChangeSkillFilter,
  gapsOnly,
  onChangeGapsOnly,
  endorsedIds,
  onAddVerifiedEndorsement,
  onRemoveVerifiedEndorsement,
  onUpdateRequest,
  onNavigate,
}: MatchesPageProps) {
  const { user, authReady, isVerified } = useAuth();
  const [activeView, setActiveView] = useState<ActiveView>('matches');
  const [searchQuery, setSearchQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(true);
  const [sortBy, setSortBy] = useState<SortKey>('total');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [certModal, setCertModal] = useState<{
    studentName: string;
    isSample: boolean;
    certificates: StudentCertificate[];
    index: number;
  } | null>(null);
  const [proofModal, setProofModal] = useState<{
    studentName: string;
    isSample: boolean;
    proofs: SkillProof[];
    index: number;
  } | null>(null);
  const [endorseTarget, setEndorseTarget] = useState<{
    student: StudentProfile;
    sharedProjectName: string;
  } | null>(null);

  // Live Firestore joinRequests (reuses existing collection, no duplicate collections)
  const [incomingCloudReqs, setIncomingCloudReqs] = useState<CloudJoinRequest[]>([]);
  const [sentCloudReqs, setSentCloudReqs] = useState<CloudJoinRequest[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudBusyId, setCloudBusyId] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);

  const loadCloudRequests = useCallback(async () => {
    if (!authReady || !user) {
      setIncomingCloudReqs([]);
      setSentCloudReqs([]);
      return;
    }
    setCloudLoading(true);
    setCloudError(null);
    try {
      const [incoming, sent] = await Promise.all([
        fetchIncomingJoinRequests(user.uid),
        fetchSentJoinRequests(user.uid),
      ]);
      setIncomingCloudReqs(incoming);
      setSentCloudReqs(sent);
    } catch (err) {
      setCloudError(getFriendlyFirebaseError(err));
    } finally {
      setCloudLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadCloudRequests();
  }, [loadCloudRequests]);

  const currentTeamCount = 1 + acceptedCount;
  const isTeamFull = currentTeamCount >= activeNeed.teamSize;
  const endorsedSet = useMemo(() => new Set(endorsedIds), [endorsedIds]);
  const requiredSkillSet = useMemo(
    () => new Set(activeNeed.skillsNeeded.map((s) => s.toLowerCase())),
    [activeNeed.skillsNeeded]
  );
  const missingSkillSet = useMemo(
    () => new Set(missingTeamSkills.map((s) => s.toLowerCase())),
    [missingTeamSkills]
  );

  const activeLocalRequests = useMemo(
    () => rankedMatches.filter((m) => m.requestStatus !== 'none'),
    [rankedMatches]
  );

  const pendingCloudIncomingCount = useMemo(
    () => incomingCloudReqs.filter((r) => r.status === 'pending').length,
    [incomingCloudReqs]
  );

  const totalPendingRequests = useMemo(
    () =>
      activeLocalRequests.filter((m) => m.requestStatus === 'requested').length +
      pendingCloudIncomingCount +
      sentCloudReqs.filter((r) => r.status === 'pending').length,
    [activeLocalRequests, pendingCloudIncomingCount, sentCloudReqs]
  );

  const toggleDetails = (studentId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));
  };

  // Guard against duplicate connection requests
  const handleSendConnectionRequest = (
    studentId: string,
    currentStatus: RequestStatus
  ) => {
    if (isTeamFull || currentStatus !== 'none') return;
    onUpdateRequest(studentId, 'requested');
  };

  const handleCloudAccept = async (req: CloudJoinRequest) => {
    if (!user || req.leaderUid !== user.uid || req.status !== 'pending') return;
    setCloudBusyId(req.id);
    setCloudError(null);
    setCloudNotice(null);
    try {
      await acceptJoinRequest(req);
      setCloudNotice(`Accepted ${req.applicantName} into ${req.teamName}.`);
      await loadCloudRequests();
    } catch (err) {
      setCloudError(getFriendlyFirebaseError(err));
    } finally {
      setCloudBusyId(null);
    }
  };

  const handleCloudReject = async (req: CloudJoinRequest) => {
    if (!user || req.leaderUid !== user.uid || req.status !== 'pending') return;
    setCloudBusyId(req.id);
    setCloudError(null);
    setCloudNotice(null);
    try {
      await rejectJoinRequest(req.id);
      setCloudNotice(`Rejected ${req.applicantName}'s request.`);
      await loadCloudRequests();
    } catch (err) {
      setCloudError(getFriendlyFirebaseError(err));
    } finally {
      setCloudBusyId(null);
    }
  };

  const handleCloudWithdraw = async (req: CloudJoinRequest) => {
    if (!user || req.applicantUid !== user.uid || req.status !== 'pending') return;
    setCloudBusyId(req.id);
    setCloudError(null);
    setCloudNotice(null);
    try {
      await withdrawJoinRequest(req.id);
      setSentCloudReqs((prev) => prev.filter((item) => item.id !== req.id));
      setCloudNotice(`Withdrew your request to ${req.teamName}.`);
    } catch (err) {
      setCloudError(getFriendlyFirebaseError(err));
    } finally {
      setCloudBusyId(null);
    }
  };

  const filteredMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const skillFilterNorm = skillFilter ? skillFilter.toLowerCase() : null;

    const list = rankedMatches.filter(({ student, requestStatus }) => {
      if (openOnly && !student.openToTeams) {
        return false;
      }
      if (statusFilter !== 'all' && requestStatus !== statusFilter) {
        return false;
      }
      if (skillFilterNorm) {
        const hasSkill = student.skills.some(
          (s) => s.name.toLowerCase() === skillFilterNorm
        );
        if (!hasSkill) return false;
      }
      if (gapsOnly && missingSkillSet.size > 0) {
        const coversGap = student.skills.some((s) =>
          missingSkillSet.has(s.name.toLowerCase())
        );
        if (!coversGap) return false;
      }
      if (!query) {
        return true;
      }
      const haystack = [
        student.name,
        student.branch,
        student.year,
        ...student.skills.map((s) => s.name),
        ...student.wantsToLearn,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    if (sortBy === 'total') return list;
    return [...list].sort((a, b) => {
      if (sortBy === 'skill') {
        return (
          b.breakdown.skillScore - a.breakdown.skillScore ||
          b.breakdown.total - a.breakdown.total
        );
      }
      if (sortBy === 'schedule') {
        return (
          b.student.freeSlots.length - a.student.freeSlots.length ||
          b.breakdown.total - a.breakdown.total
        );
      }
      return (
        b.student.endorsements - a.student.endorsements ||
        b.breakdown.total - a.breakdown.total
      );
    });
  }, [
    rankedMatches,
    openOnly,
    statusFilter,
    searchQuery,
    skillFilter,
    gapsOnly,
    missingSkillSet,
    sortBy,
  ]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() || !openOnly || statusFilter !== 'all' || skillFilter || gapsOnly
  );

  return (
    <div className="space-y-6">
      <div className="glass-elevated rounded-[8px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="space-y-1.5">
            <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              People who fill your missing skills
            </h1>
            <p className="inline-flex flex-wrap items-center gap-1.5 text-sm text-[#473138] dark:text-[#D4C3C9]">
              <EventLogo
                tag={activeNeed.eventTag}
                className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
              />
              <span>
                Project:{' '}
                <strong className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  {activeNeed.projectName}
                </strong>
                {missingTeamSkills.length > 0
                  ? ` · Missing: ${missingTeamSkills.join(', ')}`
                  : ' · All needed skills covered'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div>
              <label htmlFor="active-need-select" className="sr-only">
                Select active project need
              </label>
              <select
                id="active-need-select"
                value={activeNeed.id}
                onChange={(e) => onSelectActiveNeed(e.target.value)}
                className="glass-input min-h-[40px] rounded-[6px] px-3 py-2 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                {needs.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.projectName} ({n.eventTag})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('team')}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap shrink-0"
            >
              <span>
                Team ({currentTeamCount}/{activeNeed.teamSize})
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--glass-border)] pt-4">
          <div
            role="tablist"
            aria-label="Matches and requests view"
            className="glass-input inline-flex rounded-[6px] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'matches'}
              onClick={() => setActiveView('matches')}
              className={`rounded-[4px] px-4 py-1.5 text-sm font-semibold whitespace-nowrap ${
                activeView === 'matches'
                  ? 'bg-[#8E2C4A] text-white'
                  : 'text-[#473138] hover:text-[#2A1A1F] dark:text-[#D4C3C9] dark:hover:text-[#F2E9EC]'
              }`}
            >
              Matches ({rankedMatches.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'requests'}
              onClick={() => setActiveView('requests')}
              className={`rounded-[4px] px-4 py-1.5 text-sm font-semibold whitespace-nowrap ${
                activeView === 'requests'
                  ? 'bg-[#8E2C4A] text-white'
                  : 'text-[#473138] hover:text-[#2A1A1F] dark:text-[#D4C3C9] dark:hover:text-[#F2E9EC]'
              }`}
            >
              Requests ({totalPendingRequests} pending)
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('post-need')}
            className="text-sm font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
          >
            Edit project need
          </button>
        </div>

        {activeView === 'matches' && (
          <>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#473138] dark:text-[#D4C3C9]"
                  aria-hidden="true"
                />
                <label htmlFor="match-search" className="sr-only">
                  Search matches by name, branch, or skill
                </label>
                <input
                  id="match-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, branch, or skill"
                  className="glass-input min-h-[40px] w-full rounded-[6px] pl-9 pr-3.5 py-2 text-sm text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={openOnly}
                  onClick={() => setOpenOnly((prev) => !prev)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-sm font-medium whitespace-nowrap ${
                    openOnly
                      ? 'bg-[#8E2C4A] text-white'
                      : 'glass-input text-[#2A1A1F] dark:text-[#F2E9EC]'
                  }`}
                >
                  {openOnly && <Check className="h-4 w-4" aria-hidden="true" />}
                  <span>Open to teams</span>
                </button>

                <label htmlFor="match-sort" className="sr-only">
                  Sort matches by
                </label>
                <select
                  id="match-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="glass-input min-h-[40px] rounded-[6px] px-3 py-2 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
                >
                  <option value="total">Sort: Best match</option>
                  <option value="skill">Sort: Skill fit</option>
                  <option value="schedule">Sort: Availability</option>
                  <option value="endorsements">Sort: Endorsements</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-sm">
              <div
                role="group"
                aria-label="Filter by request status"
                className="glass-input inline-flex flex-wrap rounded-[6px] p-0.5"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'none', label: 'New' },
                    { id: 'requested', label: 'Pending' },
                    { id: 'accepted', label: 'Accepted' },
                    { id: 'rejected', label: 'Rejected' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={statusFilter === tab.id}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-[4px] px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                      statusFilter === tab.id
                        ? 'bg-[#8E2C4A] text-white'
                        : 'text-[#473138] hover:text-[#2A1A1F] dark:text-[#D4C3C9] dark:hover:text-[#F2E9EC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {missingTeamSkills.length > 0 && (
                <button
                  type="button"
                  aria-pressed={gapsOnly}
                  onClick={() => {
                    onChangeGapsOnly(!gapsOnly);
                    if (!gapsOnly) onChangeSkillFilter(null);
                  }}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                    gapsOnly
                      ? 'bg-[#8E2C4A] text-white'
                      : 'glass-input text-[#8E2C4A] hover:border-[#8E2C4A] dark:text-[#E49CB8]'
                  }`}
                >
                  {gapsOnly && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>Fills missing skills</span>
                </button>
              )}

              {skillFilter && (
                <button
                  type="button"
                  onClick={() => onChangeSkillFilter(null)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-3 py-1.5 text-sm font-medium text-white whitespace-nowrap hover:bg-[#702038]"
                >
                  <span>Skill: {skillFilter}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setOpenOnly(true);
                    setStatusFilter('all');
                    onChangeSkillFilter(null);
                    onChangeGapsOnly(false);
                  }}
                  className="px-2 py-1 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                >
                  Clear filters
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {activeView === 'matches' && isTeamFull && (
        <div
          role="status"
          className="glass-elevated flex flex-wrap items-center justify-between gap-3 rounded-[8px] border-[#8E2C4A] px-5 py-3.5 text-sm"
        >
          <p className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
            Your team is full ({currentTeamCount}/{activeNeed.teamSize} members).
          </p>
          <button
            type="button"
            onClick={() => onNavigate('team')}
            className="rounded-[6px] bg-[#8E2C4A] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap"
          >
            View team
          </button>
        </div>
      )}

      {activeView === 'matches' && (
        <>
          {filteredMatches.length === 0 ? (
            <div className="glass rounded-[8px] p-10 text-center space-y-2">
              <p className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                No matches found
              </p>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                Try clearing your search or filters to see more people.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setOpenOnly(false);
                  setStatusFilter('all');
                  onChangeSkillFilter(null);
                  onChangeGapsOnly(false);
                }}
                className="glass-input mt-2 rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {filteredMatches.map(({ student, breakdown, requestStatus }) => {
                const isEndorsed = endorsedSet.has(student.id);
                const isExpanded = Boolean(expandedIds[student.id]);
                const publicCertificates = getPublicCertificates(student);
                const publicSkillProofs = getPublicSkillProofs(student);
                const endorsementNotes = student.endorsementNotes ?? [];
                const weeklyHours = getWeeklyHours(student.freeSlots);
                const visibleContact = getVisibleContact(student, requestStatus);
                const publicGithubUrl = sanitizeExternalUrl(student.githubUrl);
                const publicLinkedinUrl = sanitizeExternalUrl(student.linkedinUrl);

                const sortedSkills = [...student.skills].sort((a, b) => {
                  const aReq = requiredSkillSet.has(a.name.toLowerCase()) ? 1 : 0;
                  const bReq = requiredSkillSet.has(b.name.toLowerCase()) ? 1 : 0;
                  return bReq - aReq;
                });
                const filledGaps =
                  requestStatus !== 'accepted'
                    ? student.skills
                        .filter((s) => missingSkillSet.has(s.name.toLowerCase()))
                        .map((s) => s.name)
                    : [];

                return (
                  <li key={student.id} className="glass rounded-[8px] p-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex items-start gap-3">
                          <StudentMonogram
                            name={student.name}
                            className="h-11 w-11 shrink-0 text-sm"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                                {student.name}
                              </h2>
                              <span className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                                · {student.year}, {student.branch}
                              </span>
                            </div>

                            <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                              Available: {weeklyHours} hrs/week ·{' '}
                              <span className="inline-flex items-center gap-1">
                                <ShieldCheck
                                  className="h-3.5 w-3.5 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>
                                  {student.endorsements} verified{' '}
                                  {student.endorsements === 1
                                    ? 'endorsement'
                                    : 'endorsements'}
                                </span>
                              </span>
                            </p>
                          </div>
                        </div>

                        {filledGaps.length > 0 && (
                          <p className="text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                            Fills gap: {filledGaps.join(', ')}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-1.5">
                          {sortedSkills.map((skill) => {
                            const isRequired = requiredSkillSet.has(
                              skill.name.toLowerCase()
                            );
                            return (
                              <span
                                key={skill.name}
                                className={`glass-input inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-sm font-medium ${
                                  isRequired
                                    ? 'border-[#8E2C4A] text-[#8E2C4A] dark:text-[#E49CB8]'
                                    : 'text-[#2A1A1F] dark:text-[#F2E9EC]'
                                }`}
                              >
                                {isRequired && (
                                  <Check
                                    className="h-3.5 w-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <span>
                                  {skill.name} ({skill.level})
                                </span>
                              </span>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#473138] dark:text-[#D4C3C9]">
                          {publicCertificates.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setCertModal({
                                  studentName: student.name,
                                  isSample: student.isSample,
                                  certificates: publicCertificates,
                                  index: 0,
                                })
                              }
                              className="font-medium text-[#8E2C4A] underline underline-offset-2 hover:text-[#702038] dark:text-[#E49CB8]"
                            >
                              {publicCertificates.length}{' '}
                              {publicCertificates.length === 1
                                ? 'certificate'
                                : 'certificates'}
                            </button>
                          ) : (
                            <span>0 certificates</span>
                          )}
                          <span aria-hidden="true">·</span>
                          {publicSkillProofs.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setProofModal({
                                  studentName: student.name,
                                  isSample: student.isSample,
                                  proofs: publicSkillProofs,
                                  index: 0,
                                })
                              }
                              className="font-medium text-[#8E2C4A] underline underline-offset-2 hover:text-[#702038] dark:text-[#E49CB8]"
                            >
                              {publicSkillProofs.length}{' '}
                              {publicSkillProofs.length === 1
                                ? 'skill proof'
                                : 'skill proofs'}
                            </button>
                          ) : (
                            <span>0 skill proofs</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-start gap-2.5 md:items-end shrink-0">
                        <div className="text-left md:text-right">
                          <span className="font-mono text-2xl font-bold text-[#8E2C4A] tabular-nums dark:text-[#E49CB8]">
                            {breakdown.total}%
                          </span>
                          <span className="ml-1 text-sm text-[#473138] dark:text-[#D4C3C9]">
                            match
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 md:justify-end">
                          {requestStatus === 'none' ? (
                            <button
                              type="button"
                              disabled={isTeamFull}
                              onClick={() =>
                                handleSendConnectionRequest(
                                  student.id,
                                  requestStatus
                                )
                              }
                              className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#702038] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                            >
                              <Send className="h-4 w-4" aria-hidden="true" />
                              <span>
                                {isTeamFull ? 'Team full' : 'Send request'}
                              </span>
                            </button>
                          ) : (
                            <RequestStatusBadge status={requestStatus} />
                          )}

                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => toggleDetails(student.id)}
                            className="glass-input inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#F2E9EC]"
                          >
                            <span>{isExpanded ? 'Hide details' : 'Details'}</span>
                            <ChevronDown
                              className={`h-4 w-4 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {requestStatus === 'requested' && student.isSample && (
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5058] dark:text-[#A9959C]">
                            <span>Demo response:</span>
                            <button
                              type="button"
                              disabled={isTeamFull}
                              onClick={() =>
                                onUpdateRequest(student.id, 'accepted')
                              }
                              className="font-semibold text-[#8E2C4A] hover:underline disabled:opacity-50 dark:text-[#E49CB8]"
                            >
                              Accept
                            </button>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateRequest(student.id, 'rejected')
                              }
                              className="font-semibold text-[#473138] hover:underline dark:text-[#D4C3C9]"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-5 space-y-5 border-t border-[var(--glass-border)] pt-5">
                        <div className="space-y-3">
                          <div className="space-y-1">
                            <h3 className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                              Bio
                            </h3>
                            <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
                              {student.bio || 'No bio added yet.'}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <h3 className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                              Availability
                            </h3>
                            <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                              <strong className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                                {weeklyHours} hrs/week
                              </strong>
                              {student.freeSlots.length > 0
                                ? ` · ${student.freeSlots.map(formatSlotLabel).join(', ')}`
                                : ' · No weekly time slots listed'}
                            </p>
                            {breakdown.sharedSlots.length > 0 && (
                              <p className="text-xs text-[#8E2C4A] dark:text-[#E49CB8]">
                                {breakdown.sharedSlots.length} overlapping{' '}
                                {breakdown.sharedSlots.length === 1
                                  ? 'time slot'
                                  : 'time slots'}{' '}
                                with your project schedule.
                              </p>
                            )}
                          </div>

                          {student.wantsToLearn.length > 0 && (
                            <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                              <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                                Wants to learn:
                              </span>{' '}
                              {student.wantsToLearn.join(', ')}
                            </p>
                          )}

                          {(publicGithubUrl || publicLinkedinUrl) && (
                            <div className="flex flex-wrap items-center gap-4 text-sm">
                              {publicGithubUrl && (
                                <a
                                  href={publicGithubUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
                                >
                                  <span>GitHub profile</span>
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                              )}
                              {publicLinkedinUrl && (
                                <a
                                  href={publicLinkedinUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
                                >
                                  <span>LinkedIn profile</span>
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-6 divide-y divide-[var(--glass-border)] border-y border-[var(--glass-border)] py-4 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
                          <div className="space-y-3 lg:pr-4">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                              <FolderGit2
                                className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                Projects &amp; skill proofs ({publicSkillProofs.length})
                              </span>
                            </div>
                            {publicSkillProofs.length === 0 ? (
                              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                                No public projects or skill proofs listed.
                              </p>
                            ) : (
                              <ul className="space-y-3">
                                {publicSkillProofs.map((proof, idx) => {
                                  const hasDemo = Boolean(
                                    proof.demoVideoUrl ||
                                      (proof.demoSteps?.length ?? 0) > 0
                                  );
                                  const repoHref = sanitizeExternalUrl(proof.repoUrl);
                                  const repoLabel = formatGitHubRepoLabel(proof.repoUrl);
                                  const screenshotHref = sanitizeExternalUrl(
                                    proof.screenshotUrl
                                  );

                                  return (
                                    <li
                                      key={`${proof.title}-${idx}`}
                                      className="space-y-1.5 rounded-[6px] border border-[var(--glass-border)] p-3"
                                    >
                                      {screenshotHref && (
                                        <img
                                          src={screenshotHref}
                                          alt={`Screenshot for ${proof.title}`}
                                          className="mb-2 max-h-28 w-full rounded-[4px] object-cover"
                                        />
                                      )}
                                      <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                                        {proof.title}{' '}
                                        <span className="font-normal text-[#6B5058] dark:text-[#A9959C]">
                                          · {proof.type}
                                        </span>
                                      </p>
                                      <p className="text-xs leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
                                        {proof.detail}
                                      </p>
                                      {proof.techStack &&
                                        proof.techStack.length > 0 && (
                                          <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                                            <span className="font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                                              Tech:
                                            </span>{' '}
                                            {proof.techStack.join(', ')}
                                          </p>
                                        )}
                                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setProofModal({
                                              studentName: student.name,
                                              isSample: student.isSample,
                                              proofs: publicSkillProofs,
                                              index: idx,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
                                        >
                                          {hasDemo ? (
                                            <Video
                                              className="h-3.5 w-3.5"
                                              aria-hidden="true"
                                            />
                                          ) : (
                                            <Eye
                                              className="h-3.5 w-3.5"
                                              aria-hidden="true"
                                            />
                                          )}
                                          <span>{hasDemo ? 'Open demo' : 'Open proof'}</span>
                                        </button>

                                        {repoHref &&
                                          (student.isSample ? (
                                            <span
                                              className="font-mono text-[#6B5058] dark:text-[#A9959C]"
                                              title="Sample reference repository"
                                            >
                                              {repoLabel || 'GitHub'}
                                            </span>
                                          ) : (
                                            <a
                                              href={repoHref}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1 font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
                                            >
                                              <span>GitHub</span>
                                              <ExternalLink
                                                className="h-3 w-3"
                                                aria-hidden="true"
                                              />
                                            </a>
                                          ))}
                                      </div>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </div>

                          <div className="space-y-2.5 pt-4 lg:px-4 lg:pt-0">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                              <FileCheck2
                                className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                Certificates ({publicCertificates.length})
                              </span>
                            </div>
                            {publicCertificates.length === 0 ? (
                              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                                No public certificates listed.
                              </p>
                            ) : (
                              <ul className="space-y-2.5">
                                {publicCertificates.map((cert, idx) => (
                                  <li key={`${cert.title}-${idx}`}>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCertModal({
                                          studentName: student.name,
                                          isSample: student.isSample,
                                          certificates: publicCertificates,
                                          index: idx,
                                        })
                                      }
                                      className="group flex w-full items-start justify-between gap-2 rounded-[6px] p-1.5 -mx-1.5 text-left hover:bg-[#8E2C4A]/5 dark:hover:bg-[#E49CB8]/10"
                                    >
                                      <div className="min-w-0">
                                        <p className="text-sm font-semibold text-[#2A1A1F] group-hover:text-[#8E2C4A] dark:text-[#F2E9EC] dark:group-hover:text-[#E49CB8]">
                                          {cert.title}
                                        </p>
                                        <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                                          {cert.issuer} · {cert.year}
                                        </p>
                                      </div>
                                      <span className="inline-flex shrink-0 items-center gap-1 pt-0.5 text-xs font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                                        <Eye
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                        <span>Open</span>
                                      </span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="space-y-2.5 pt-4 lg:pl-4 lg:pt-0">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                              <Award
                                className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                Verified endorsements ({student.endorsements})
                              </span>
                            </div>
                            {endorsementNotes.length === 0 ? (
                              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                                No endorsement notes yet.
                              </p>
                            ) : (
                              <ul className="space-y-3">
                                {endorsementNotes.map((item, idx) => (
                                  <li
                                    key={`${item.from}-${idx}`}
                                    className="space-y-0.5"
                                  >
                                    <p className="text-sm text-[#2A1A1F] dark:text-[#F2E9EC]">
                                      &ldquo;{item.note}&rdquo;
                                    </p>
                                    <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                                      {item.verified !== false && (
                                        <span className="mr-1.5 inline-flex items-center gap-1 font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                                          <ShieldCheck
                                            className="h-3 w-3 shrink-0"
                                            aria-hidden="true"
                                          />
                                          <span>Verified</span>
                                        </span>
                                      )}
                                      {item.from} · {item.skill}
                                    </p>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="text-sm">
                            {visibleContact ? (
                              <span className="inline-flex items-center gap-2 font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                                <Unlock
                                  className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Contact: {visibleContact}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[#473138] dark:text-[#D4C3C9]">
                                <Lock
                                  className="h-4 w-4 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>
                                  {requestStatus === 'rejected'
                                    ? 'Request rejected · Contact remains private'
                                    : requestStatus === 'requested'
                                      ? 'Pending · Contact stays private until accepted'
                                      : 'Contact stays private until accepted'}
                                </span>
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {(() => {
                              const sharedProjects =
                                acceptedProjectsByStudent[student.id] ?? [];
                              const canEndorse =
                                Boolean(userProfile.isVerifiedCampus) &&
                                sharedProjects.length > 0;

                              if (isEndorsed) {
                                return (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onRemoveVerifiedEndorsement(student.id)
                                    }
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-3 py-1.5 text-sm font-medium text-white whitespace-nowrap hover:bg-[#702038]"
                                  >
                                    <ShieldCheck
                                      className="h-4 w-4"
                                      aria-hidden="true"
                                    />
                                    <span>Endorsed · Undo</span>
                                  </button>
                                );
                              }

                              if (canEndorse) {
                                return (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEndorseTarget({
                                        student,
                                        sharedProjectName: sharedProjects[0],
                                      })
                                    }
                                    className="glass-input inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-semibold text-[#8E2C4A] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#E49CB8]"
                                  >
                                    <ShieldCheck
                                      className="h-4 w-4"
                                      aria-hidden="true"
                                    />
                                    <span>Endorse teammate</span>
                                  </button>
                                );
                              }

                              return null;
                            })()}

                            {requestStatus === 'requested' && (
                              <button
                                type="button"
                                onClick={() => onUpdateRequest(student.id, 'none')}
                                className="glass-input inline-flex min-h-[36px] items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                              >
                                <X className="h-4 w-4" aria-hidden="true" />
                                <span>Withdraw</span>
                              </button>
                            )}

                            {requestStatus === 'accepted' && (
                              <button
                                type="button"
                                onClick={() => onUpdateRequest(student.id, 'none')}
                                className="glass-input inline-flex min-h-[36px] items-center rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                              >
                                Remove from team
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {activeView === 'requests' && (
        <section aria-label="Connection requests" className="space-y-6">
          {cloudError && (
            <div
              role="alert"
              className="glass-elevated rounded-[8px] border-[#8E2C4A] px-4 py-3 text-sm font-medium text-[#8E2C4A] dark:text-[#F2C2D4]"
            >
              {cloudError}
            </div>
          )}

          {cloudNotice && (
            <div
              role="status"
              className="glass-elevated flex items-center gap-2 rounded-[8px] px-4 py-3 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              <Check
                className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]"
                aria-hidden="true"
              />
              <span>{cloudNotice}</span>
            </div>
          )}

          <div className="glass rounded-[8px] p-5 sm:p-6 space-y-4">
            <h2 className="border-b border-[var(--glass-border)] pb-3 font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Requests for {activeNeed.projectName} ({activeLocalRequests.length})
            </h2>

            {activeLocalRequests.length === 0 ? (
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                No connection requests sent for this project yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--glass-border)]">
                {activeLocalRequests.map(({ student, requestStatus }) => {
                  const visibleContact = getVisibleContact(
                    student,
                    requestStatus
                  );
                  return (
                    <li
                      key={student.id}
                      className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3">
                        <StudentMonogram
                          name={student.name}
                          className="h-10 w-10 shrink-0 text-sm"
                        />
                        <div className="space-y-0.5">
                          <p className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                            {student.name}{' '}
                            <span className="text-sm font-normal text-[#473138] dark:text-[#D4C3C9]">
                              · {student.year}, {student.branch}
                            </span>
                          </p>
                          <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                            Available: {getWeeklyHours(student.freeSlots)}{' '}
                            hrs/week · {student.endorsements} verified{' '}
                            {student.endorsements === 1
                              ? 'endorsement'
                              : 'endorsements'}
                          </p>
                          {visibleContact ? (
                            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8E2C4A] dark:text-[#E49CB8]">
                              <Unlock
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Contact: {visibleContact}</span>
                            </p>
                          ) : (
                            <p className="inline-flex items-center gap-1.5 text-xs text-[#6B5058] dark:text-[#A9959C]">
                              <Lock
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {requestStatus === 'rejected'
                                  ? 'Rejected · Contact remains private'
                                  : 'Pending · Contact stays private until accepted'}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <RequestStatusBadge status={requestStatus} />
                        {requestStatus === 'requested' && (
                          <>
                            {student.isSample && (
                              <>
                                <button
                                  type="button"
                                  disabled={isTeamFull}
                                  onClick={() =>
                                    onUpdateRequest(student.id, 'accepted')
                                  }
                                  className="inline-flex min-h-[36px] items-center gap-1 rounded-[6px] bg-[#8E2C4A] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#702038] disabled:opacity-50"
                                >
                                  <Check className="h-4 w-4" aria-hidden="true" />
                                  <span>Accept</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateRequest(student.id, 'rejected')
                                  }
                                  className="glass-input inline-flex min-h-[36px] items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
                                >
                                  <X className="h-4 w-4" aria-hidden="true" />
                                  <span>Reject</span>
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => onUpdateRequest(student.id, 'none')}
                              className="glass-input inline-flex min-h-[36px] items-center rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                            >
                              Withdraw
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {user && (
            <div className="glass rounded-[8px] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-3">
                <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  Team join requests
                </h2>
                <button
                  type="button"
                  disabled={cloudLoading}
                  onClick={() => void loadCloudRequests()}
                  className="glass-input inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${cloudLoading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  Incoming requests ({incomingCloudReqs.length})
                </h3>
                {incomingCloudReqs.length === 0 ? (
                  <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                    No incoming requests for teams you lead.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--glass-border)]">
                    {incomingCloudReqs.map((req) => {
                      const canManage =
                        user.uid === req.leaderUid &&
                        req.status === 'pending' &&
                        isVerified;
                      return (
                        <li
                          key={req.id}
                          className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-0.5">
                            <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                              {req.applicantName}{' '}
                              <span className="font-normal text-[#473138] dark:text-[#D4C3C9]">
                                → {req.teamName} ({req.eventName})
                              </span>
                            </p>
                            <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                              {req.applicantDepartment} · {req.applicantSemester}
                              {req.applicantSkills.length > 0
                                ? ` · ${req.applicantSkills.join(', ')}`
                                : ''}
                            </p>
                            {req.message && (
                              <p className="text-xs italic text-[#6B5058] dark:text-[#A9959C]">
                                &ldquo;{req.message}&rdquo;
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {canManage ? (
                              <>
                                <button
                                  type="button"
                                  disabled={cloudBusyId === req.id}
                                  onClick={() => void handleCloudAccept(req)}
                                  className="inline-flex min-h-[36px] items-center gap-1 rounded-[6px] bg-[#8E2C4A] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#702038] disabled:opacity-50"
                                >
                                  <Check className="h-4 w-4" aria-hidden="true" />
                                  <span>Accept</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={cloudBusyId === req.id}
                                  onClick={() => void handleCloudReject(req)}
                                  className="glass-input inline-flex min-h-[36px] items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] disabled:opacity-50 dark:text-[#F2E9EC]"
                                >
                                  <X className="h-4 w-4" aria-hidden="true" />
                                  <span>Reject</span>
                                </button>
                              </>
                            ) : (
                              <RequestStatusBadge
                                status={
                                  req.status === 'pending'
                                    ? 'requested'
                                    : req.status
                                }
                              />
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="space-y-3 border-t border-[var(--glass-border)] pt-4">
                <h3 className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  Sent requests ({sentCloudReqs.length})
                </h3>
                {sentCloudReqs.length === 0 ? (
                  <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                    You haven&apos;t sent any team join requests yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--glass-border)]">
                    {sentCloudReqs.map((req) => (
                      <li
                        key={req.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                            {req.teamName}
                          </p>
                          <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                            {req.eventName}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <RequestStatusBadge
                            status={
                              req.status === 'pending'
                                ? 'requested'
                                : req.status
                            }
                          />
                          {req.status === 'pending' && (
                            <button
                              type="button"
                              disabled={cloudBusyId === req.id}
                              onClick={() => void handleCloudWithdraw(req)}
                              className="glass-input inline-flex min-h-[36px] items-center rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] disabled:opacity-50 dark:text-[#D4C3C9]"
                            >
                              Withdraw
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {certModal && (
        <CertificateModal
          studentName={certModal.studentName}
          isSample={certModal.isSample}
          certificates={certModal.certificates}
          activeIndex={certModal.index}
          onSelectIndex={(index) =>
            setCertModal((prev) => (prev ? { ...prev, index } : null))
          }
          onClose={() => setCertModal(null)}
        />
      )}

      {proofModal && (
        <SkillProofModal
          studentName={proofModal.studentName}
          isSample={proofModal.isSample}
          proofs={proofModal.proofs}
          activeIndex={proofModal.index}
          onSelectIndex={(index) =>
            setProofModal((prev) => (prev ? { ...prev, index } : null))
          }
          onClose={() => setProofModal(null)}
        />
      )}

      {endorseTarget && (
        <EndorsementModal
          student={endorseTarget.student}
          sharedProjectName={endorseTarget.sharedProjectName}
          verifierName={`${userProfile.name} (${userProfile.year} ${userProfile.branch})`}
          verifierRole={`Teammate · ${endorseTarget.sharedProjectName}`}
          verifiedVia={
            userProfile.verifiedEmail
              ? `Campus email (${userProfile.verifiedEmail}) & shared project team verified`
              : 'Shared project team verified'
          }
          onSubmit={(skill, note) => {
            onAddVerifiedEndorsement(
              endorseTarget.student.id,
              skill,
              note,
              endorseTarget.sharedProjectName
            );
            setEndorseTarget(null);
          }}
          onClose={() => setEndorseTarget(null)}
        />
      )}
    </div>
  );
}
