import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Eye,
  FileCheck2,
  FolderGit2,
  Lock,
  Search,
  Send,
  ShieldCheck,
  Unlock,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  EventLogo,
  SPOT_IMAGES,
  SpotIllustration,
  StudentMonogram,
} from '../components/BrandVisuals';
import { CertificateModal } from '../components/CertificateModal';
import { EndorsementModal } from '../components/EndorsementModal';
import { SkillProofModal } from '../components/SkillProofModal';
import type {
  PageId,
  ProjectNeed,
  RankedMatch,
  RequestStatus,
  SkillProof,
  StudentCertificate,
  StudentProfile,
} from '../types';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(true);
  const [sortBy, setSortBy] = useState<SortKey>('total');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'none' | 'requested' | 'accepted'
  >('all');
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

  const toggleDetails = (studentId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));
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
        return b.breakdown.skillScore - a.breakdown.skillScore || b.breakdown.total - a.breakdown.total;
      }
      if (sortBy === 'schedule') {
        return b.breakdown.scheduleScore - a.breakdown.scheduleScore || b.breakdown.total - a.breakdown.total;
      }
      return b.student.endorsements - a.student.endorsements || b.breakdown.total - a.breakdown.total;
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

  return (
    <div className="space-y-6">
      <div className="glass-elevated rounded-[8px] p-6 space-y-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4">
            <SpotIllustration
              src={SPOT_IMAGES.teamMatch}
              alt="Two teammates connecting over a laptop illustration"
              className="hidden h-14 w-14 sm:block"
            />
            <div className="space-y-1.5">
              <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Teammate matches
              </h1>
              <p className="text-base text-[#473138] dark:text-[#D4C3C9]">
                Ranked out of 100 for {activeNeed.projectName} ({activeNeed.eventTag}
                ). All 12 profiles are Sample demo data.
              </p>
              <p className="inline-flex flex-wrap items-center gap-1.5 text-sm text-[#473138] dark:text-[#D4C3C9]">
                <EventLogo
                  tag={activeNeed.eventTag}
                  className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                />
                <span>
                  Looking for:{' '}
                  <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                    {activeNeed.skillsNeeded.join(', ')}
                  </span>{' '}
                  · {activeNeed.teamSize} members ·{' '}
                  {activeNeed.beginnerFriendly
                    ? 'Beginner friendly'
                    : 'Experienced focus'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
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

        <div className="flex flex-col gap-3 border-t border-[var(--glass-border)] pt-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#473138] dark:text-[#D4C3C9]"
              aria-hidden="true"
            />
            <label htmlFor="match-search" className="sr-only">
              Search sample profiles by name, branch, or skill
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

            <div
              role="group"
              aria-label="Filter by request status"
              className="glass-input inline-flex rounded-[6px] p-0.5"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'none', label: 'New' },
                  { id: 'requested', label: 'Requested' },
                  { id: 'accepted', label: 'Accepted' },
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
              <option value="schedule">Sort: Free hours</option>
              <option value="endorsements">Sort: Endorsements</option>
            </select>
          </div>
        </div>

        {(missingTeamSkills.length > 0 || skillFilter) && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--glass-border)] pt-3 text-sm">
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
                <span>
                  Fill missing skills ({missingTeamSkills.join(', ')})
                </span>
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
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <button
            type="button"
            onClick={() => onNavigate('post-need')}
            className="font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
          >
            Post or edit a project need
          </button>
          <button
            type="button"
            onClick={() => onNavigate('beginners')}
            className="font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
          >
            Looking for beginner pods or mentors?
          </button>
        </div>
      </div>

      {isTeamFull && (
        <div
          role="status"
          className="glass-elevated flex flex-wrap items-center justify-between gap-3 rounded-[8px] border-[#8E2C4A] px-5 py-4 text-sm"
        >
          <p className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
            Team full, group created ({currentTeamCount} of {activeNeed.teamSize}{' '}
            members). Review skills and meeting times on the Team page.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('team')}
            className="rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap"
          >
            Open team view
          </button>
        </div>
      )}

      {filteredMatches.length === 0 ? (
        <div className="glass rounded-[8px] p-10 text-center">
          <p className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            No sample profiles match those filters
          </p>
          <p className="mt-1 text-base text-[#473138] dark:text-[#D4C3C9]">
            Clear the search text or turn off "Open to teams" to see everyone.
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
            className="glass-input mt-4 rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <ul className="space-y-4">
          {filteredMatches.map(({ student, breakdown, requestStatus }) => {
            const isEndorsed = endorsedSet.has(student.id);
            const isExpanded = Boolean(expandedIds[student.id]);
            const certificates = student.certificates ?? [];
            const skillProofs = student.skillProofs ?? [];
            const endorsementNotes = student.endorsementNotes ?? [];
            const sortedSkills = [...student.skills].sort((a, b) => {
              const aReq = requiredSkillSet.has(a.name.toLowerCase()) ? 1 : 0;
              const bReq = requiredSkillSet.has(b.name.toLowerCase()) ? 1 : 0;
              return bReq - aReq;
            });
            const topThreeSkills = sortedSkills.slice(0, 3);
            const extraSkills = sortedSkills.slice(3);
            const filledGaps =
              requestStatus !== 'accepted'
                ? student.skills
                    .filter((s) => missingSkillSet.has(s.name.toLowerCase()))
                    .map((s) => s.name)
                : [];

            return (
              <li key={student.id} className="glass rounded-[8px] p-5 sm:p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex items-start gap-3">
                      <StudentMonogram name={student.name} className="h-11 w-11 text-sm" />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                            {student.name}
                          </h2>
                          <span className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                            Sample · {student.year}, {student.branch}
                          </span>
                        </div>
                        <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck
                              className="h-3.5 w-3.5 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{student.endorsements} verified endorsements</span>
                          </span>{' '}
                          ·{' '}
                          {certificates.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setCertModal({
                                  studentName: student.name,
                                  isSample: student.isSample,
                                  certificates,
                                  index: 0,
                                })
                              }
                              className="font-semibold text-[#8E2C4A] underline underline-offset-2 hover:text-[#702038] dark:text-[#E49CB8]"
                            >
                              {certificates.length}{' '}
                              {certificates.length === 1
                                ? 'certificate'
                                : 'certificates'}
                            </button>
                          ) : (
                            '0 certificates'
                          )}{' '}
                          ·{' '}
                          {skillProofs.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setProofModal({
                                  studentName: student.name,
                                  isSample: student.isSample,
                                  proofs: skillProofs,
                                  index: 0,
                                })
                              }
                              className="font-semibold text-[#8E2C4A] underline underline-offset-2 hover:text-[#702038] dark:text-[#E49CB8]"
                            >
                              View {skillProofs.length}{' '}
                              {skillProofs.length === 1
                                ? 'skill proof'
                                : 'skill proofs'}
                            </button>
                          ) : (
                            '0 skill proofs'
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {topThreeSkills.map((skill) => {
                        const isRequired = requiredSkillSet.has(
                          skill.name.toLowerCase()
                        );
                        return (
                          <span
                            key={skill.name}
                            className={`glass-input inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-sm font-medium ${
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
                    <div className="space-y-1.5">
                      <p className="font-mono text-xs text-[#473138] tabular-nums dark:text-[#D4C3C9]">
                        Skill {breakdown.skillScore}/50 · Free hours{' '}
                        {breakdown.scheduleScore}/30 ({breakdown.sharedSlots.length}/
                        {breakdown.targetSlotCount}) · Endorse{' '}
                        {breakdown.endorsementScore}/20
                        {filledGaps.length > 0 && (
                          <span className="ml-2 font-sans font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                            · Fills gap: {filledGaps.join(', ')}
                          </span>
                        )}
                      </p>
                      <div
                        aria-hidden="true"
                        className="flex h-1.5 w-full max-w-xs overflow-hidden rounded-[3px] bg-[#8E2C4A]/10 dark:bg-white/10"
                      >
                        <div
                          className="h-full bg-[#8E2C4A] dark:bg-[#E49CB8]"
                          style={{ width: `${breakdown.skillScore}%` }}
                        />
                        <div
                          className="h-full bg-[#B8628F] dark:bg-[#C77E9B]"
                          style={{ width: `${breakdown.scheduleScore}%` }}
                        />
                        <div
                          className="h-full bg-[#5A1A2B]/65 dark:bg-[#9D5B76]"
                          style={{ width: `${breakdown.endorsementScore}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-left md:text-right">
                      <span className="font-mono text-2xl font-bold text-[#8E2C4A] tabular-nums dark:text-[#E49CB8]">
                        {breakdown.total}%
                      </span>
                      <span className="ml-1 text-sm text-[#473138] dark:text-[#D4C3C9]">
                        match
                      </span>
                    </div>

                    {requestStatus === 'none' && (
                      <button
                        type="button"
                        disabled={isTeamFull}
                        onClick={() =>
                          onUpdateRequest(student.id, 'requested')
                        }
                        className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>{isTeamFull ? 'Team full' : 'Send request'}</span>
                      </button>
                    )}

                    {requestStatus === 'requested' && (
                      <button
                        type="button"
                        disabled={isTeamFull}
                        onClick={() =>
                          onUpdateRequest(student.id, 'accepted')
                        }
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                      >
                        <UserCheck className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isTeamFull ? 'Team full' : 'Simulate accept'}
                        </span>
                      </button>
                    )}

                    {requestStatus === 'accepted' && (
                      <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Accepted</span>
                      </span>
                    )}

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleDetails(student.id)}
                      className="glass-input inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#F2E9EC]"
                    >
                      <span>Details</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-5 space-y-5 border-t border-[var(--glass-border)] pt-5">
                    <p className="text-base leading-relaxed text-[#2A1A1F] dark:text-[#F2E9EC]">
                      {student.bio}
                    </p>

                    <div className="grid grid-cols-1 gap-6 divide-y divide-[var(--glass-border)] border-y border-[var(--glass-border)] py-4 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
                      <div className="space-y-2.5 lg:pr-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                          <FileCheck2
                            className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                            aria-hidden="true"
                          />
                          <span>Certificates ({certificates.length})</span>
                        </div>
                        {certificates.length === 0 ? (
                          <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                            No certificates listed yet.
                          </p>
                        ) : (
                          <ul className="space-y-2.5">
                            {certificates.map((cert, idx) => (
                              <li key={`${cert.title}-${idx}`}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCertModal({
                                      studentName: student.name,
                                      isSample: student.isSample,
                                      certificates,
                                      index: idx,
                                    })
                                  }
                                  className="group flex w-full items-start justify-between gap-2 rounded-[6px] p-1.5 -mx-1.5 text-left hover:bg-[#8E2C4A]/5 dark:hover:bg-[#E49CB8]/10"
                                >
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#2A1A1F] group-hover:text-[#8E2C4A] dark:text-[#F2E9EC] dark:group-hover:text-[#E49CB8]">
                                      {cert.title}
                                    </p>
                                    <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                                      {cert.issuer} · {cert.year}
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 pt-0.5 text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>View</span>
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="space-y-2.5 pt-4 lg:px-4 lg:pt-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                          <FolderGit2
                            className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                            aria-hidden="true"
                          />
                          <span>Proof of skills ({skillProofs.length})</span>
                        </div>
                        {skillProofs.length === 0 ? (
                          <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                            No skill proofs added yet.
                          </p>
                        ) : (
                          <ul className="space-y-2.5">
                            {skillProofs.map((proof, idx) => {
                              const hasDemo = Boolean(
                                proof.demoVideoUrl || (proof.demoSteps?.length ?? 0) > 0
                              );
                              const hasRepo = Boolean(proof.repoUrl);
                              return (
                                <li key={`${proof.title}-${idx}`}>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setProofModal({
                                        studentName: student.name,
                                        isSample: student.isSample,
                                        proofs: skillProofs,
                                        index: idx,
                                      })
                                    }
                                    className="group flex w-full items-start justify-between gap-2 rounded-[6px] p-1.5 -mx-1.5 text-left hover:bg-[#8E2C4A]/5 dark:hover:bg-[#E49CB8]/10"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-sm font-semibold text-[#2A1A1F] group-hover:text-[#8E2C4A] dark:text-[#F2E9EC] dark:group-hover:text-[#E49CB8]">
                                        {proof.type}: {proof.title}
                                      </p>
                                      <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                                        {proof.detail}
                                      </p>
                                      {(hasDemo || hasRepo) && (
                                        <p className="mt-0.5 text-xs font-medium text-[#8E2C4A] dark:text-[#E49CB8]">
                                          {[
                                            hasDemo ? 'Demo walkthrough' : null,
                                            hasRepo ? 'GitHub repo' : null,
                                          ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                        </p>
                                      )}
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 pt-0.5 text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                                      {hasDemo ? (
                                        <Video className="h-3.5 w-3.5" aria-hidden="true" />
                                      ) : (
                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                      )}
                                      <span>{hasDemo ? 'Watch' : 'View'}</span>
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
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
                            No verified endorsement notes yet.
                          </p>
                        ) : (
                          <ul className="space-y-3">
                            {endorsementNotes.map((item, idx) => (
                              <li key={`${item.from}-${idx}`} className="space-y-0.5">
                                <p className="text-sm text-[#2A1A1F] dark:text-[#F2E9EC]">
                                  &ldquo;{item.note}&rdquo;
                                </p>
                                <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                                  {item.verified !== false && (
                                    <span className="mr-1.5 inline-flex items-center gap-1 font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                                      <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                                      <span>Verified</span>
                                    </span>
                                  )}
                                  {item.from} · {item.skill}
                                  {item.verifierRole ? ` · ${item.verifierRole}` : ''}
                                </p>
                                {(item.verifiedVia || item.date) && (
                                  <p className="text-xs text-[#6B5058] dark:text-[#B9A4AC]">
                                    {[item.verifiedVia, item.date]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 text-sm text-[#473138] dark:text-[#D4C3C9]">
                      <p>
                        <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                          Score breakdown:
                        </span>{' '}
                        <span className="font-mono tabular-nums">
                          Skill fit {breakdown.skillScore}/50 · Free hours{' '}
                          {breakdown.scheduleScore}/30 (
                          {breakdown.sharedSlots.length}/
                          {breakdown.targetSlotCount} shared slots) ·
                          Endorsements {breakdown.endorsementScore}/20
                        </span>
                      </p>

                      {extraSkills.length > 0 && (
                        <p>
                          <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                            Other skills:
                          </span>{' '}
                          {extraSkills
                            .map((s) => `${s.name} (${s.level})`)
                            .join(', ')}
                        </p>
                      )}

                      {student.wantsToLearn.length > 0 && (
                        <p>
                          <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                            Wants to learn:
                          </span>{' '}
                          {student.wantsToLearn
                            .map((learnSkill) =>
                              breakdown.learningCreditSkills.some(
                                (c) => c.toLowerCase() === learnSkill.toLowerCase()
                              )
                                ? `${learnSkill} (partial credit)`
                                : learnSkill
                            )
                            .join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="text-sm">
                        {requestStatus === 'accepted' ? (
                          <span className="inline-flex items-center gap-2 font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                            <Unlock
                              className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                              aria-hidden="true"
                            />
                            <span>Contact: {student.contact}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[#473138] dark:text-[#D4C3C9]">
                            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              {requestStatus === 'requested'
                                ? 'Requested · Contact hidden until accepted'
                                : 'Contact stays hidden until request is accepted'}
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
                                onClick={() => onRemoveVerifiedEndorsement(student.id)}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-3.5 py-1.5 text-sm font-medium text-white whitespace-nowrap hover:bg-[#702038]"
                              >
                                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                                <span>Verified by you · Undo</span>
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
                                className="glass-input inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-sm font-semibold text-[#8E2C4A] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#E49CB8]"
                              >
                                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                                <span>Give verified endorsement</span>
                              </button>
                            );
                          }

                          return (
                            <span
                              className="inline-flex min-h-[38px] items-center gap-1.5 text-xs text-[#6B5058] dark:text-[#B9A4AC]"
                              title={
                                userProfile.isVerifiedCampus
                                  ? 'Only verified teammates who share an accepted project can endorse each other.'
                                  : 'Verify your campus email on Profile to give verified endorsements.'
                              }
                            >
                              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {userProfile.isVerifiedCampus
                                  ? 'Accept on a team to unlock verified endorsement'
                                  : 'Verify campus email on Profile to endorse'}
                              </span>
                            </span>
                          );
                        })()}

                        {requestStatus === 'requested' && (
                          <button
                            type="button"
                            onClick={() => onUpdateRequest(student.id, 'none')}
                            className="glass-input inline-flex min-h-[38px] items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                            <span>Withdraw</span>
                          </button>
                        )}

                        {requestStatus === 'accepted' && (
                          <button
                            type="button"
                            onClick={() => onUpdateRequest(student.id, 'none')}
                            className="glass-input inline-flex min-h-[38px] items-center rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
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
