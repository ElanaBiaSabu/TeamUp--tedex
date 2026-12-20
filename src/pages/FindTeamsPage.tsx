import {
  Check,
  Clock,
  Eye,
  LogIn,
  Plus,
  RefreshCw,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../components/AuthContext';
import { StudentMonogram } from '../components/BrandVisuals';
import { getFriendlyFirebaseError } from '../lib/firebase';
import {
  fetchPublicTeams,
  fetchSentJoinRequests,
  fetchTeamMembers,
  submitJoinRequest,
} from '../services/firestoreService';
import type {
  CloudJoinRequest,
  CloudTeam,
  CloudTeamMember,
  PageId,
  TeamSkillMatch,
} from '../types';
import { rankCloudTeams } from '../utils/teamMatching';

interface FindTeamsPageProps {
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onNavigate: (page: PageId) => void;
}

export function FindTeamsPage({ onOpenAuth, onNavigate }: FindTeamsPageProps) {
  const { user, authReady, cloudProfile, isVerified } = useAuth();
  const [teams, setTeams] = useState<CloudTeam[]>([]);
  const [sentRequests, setSentRequests] = useState<CloudJoinRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [skillFilter, setSkillFilter] = useState<string>('ALL');
  const [openOnly, setOpenOnly] = useState(false);
  const [hideOwnTeams, setHideOwnTeams] = useState(false);
  const [activeTeam, setActiveTeam] = useState<{
    team: CloudTeam;
    match: TeamSkillMatch;
  } | null>(null);
  const [teamMembers, setTeamMembers] = useState<CloudTeamMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [joinTarget, setJoinTarget] = useState<CloudTeam | null>(null);
  const [joinNote, setJoinNote] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!authReady || !user) return;
    setLoading(true);
    setError(null);
    try {
      const [publicTeams, myReqs] = await Promise.all([
        fetchPublicTeams(50),
        fetchSentJoinRequests(user.uid),
      ]);
      setTeams(publicTeams);
      setSentRequests(myReqs);
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const requestByTeamId = useMemo(() => {
    const map = new Map<string, CloudJoinRequest>();
    for (const req of sentRequests) {
      map.set(req.teamId, req);
    }
    return map;
  }, [sentRequests]);

  const studentSkills = cloudProfile?.skills ?? [];

  const ranked = useMemo(
    () => rankCloudTeams(teams, studentSkills),
    [teams, studentSkills]
  );

  const allSkills = useMemo(() => {
    const set = new Set<string>();
    for (const team of teams) {
      for (const sk of team.requiredSkills) {
        set.add(sk);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [teams]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ranked.filter(({ team }) => {
      if (hideOwnTeams && user && team.leaderUid === user.uid) return false;
      if (openOnly && (team.status === 'full' || team.memberCount >= team.maxSize)) {
        return false;
      }
      if (
        skillFilter !== 'ALL' &&
        !team.requiredSkills.some(
          (sk) => sk.toLowerCase() === skillFilter.toLowerCase()
        )
      ) {
        return false;
      }
      if (q) {
        const hay = `${team.teamName} ${team.eventName} ${team.leaderName} ${team.description} ${team.requiredSkills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ranked, searchQuery, skillFilter, openOnly, hideOwnTeams, user]);

  const handleOpenDetails = async (team: CloudTeam, match: TeamSkillMatch) => {
    setActiveTeam({ team, match });
    setTeamMembers([]);
    setMembersLoading(true);
    try {
      const members = await fetchTeamMembers(team.id);
      setTeamMembers(members);
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setMembersLoading(false);
    }
  };

  const handleSendJoinRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinTarget) return;
    if (!user) {
      setJoinError('Please sign in to send a join request.');
      onOpenAuth('login');
      return;
    }
    if (!isVerified) {
      setJoinError('Please verify your email address before sending a join request.');
      onOpenAuth('register');
      return;
    }
    if (!cloudProfile) {
      setJoinError('Please complete your student profile before sending a join request.');
      onOpenAuth('register');
      return;
    }
    if (user.uid !== cloudProfile.uid) {
      setJoinError('Your signed-in account changed. Please refresh and try again.');
      return;
    }
    setSubmittingId(joinTarget.id);
    setJoinError(null);
    setError(null);
    setFeedback(null);
    const targetTeam = joinTarget;
    try {
      const created = await submitJoinRequest({
        team: targetTeam,
        applicant: cloudProfile,
        message: joinNote.trim(),
      });
      setSentRequests((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
      setFeedback(`Request sent to "${targetTeam.teamName}". Track it in My Teams.`);
      setJoinTarget(null);
      setJoinNote('');
      setJoinError(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const friendly = getFriendlyFirebaseError(err);
      console.error('Failed to send join request:', err);
      setJoinError(friendly);
    } finally {
      setSubmittingId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="glass rounded-[8px] p-8 text-center text-sm text-[#473138] dark:text-[#D4C3C9]">
        Checking Firebase session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="glass-elevated rounded-[8px] p-8 text-center space-y-4">
          <Users className="mx-auto h-10 w-10 text-[#8E2C4A] dark:text-[#E49CB8]" aria-hidden="true" />
          <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            Find a team
          </h1>
          <p className="mx-auto max-w-md text-base text-[#473138] dark:text-[#D4C3C9]">
            Sign in with your student account to browse real teams posted by
            other students, see your skill match percentage, and send join
            requests stored in Cloud Firestore.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#702038]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Sign in / Register</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="glass-elevated flex flex-col justify-between gap-4 rounded-[8px] p-6 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            Find a team
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadData()}
            className="glass-input inline-flex min-h-[40px] items-center gap-2 rounded-[6px] px-3.5 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('post-need')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create a team</span>
          </button>
        </div>
      </div>

      {!isVerified || !cloudProfile ? (
        <div className="glass-elevated flex flex-wrap items-center justify-between gap-3 rounded-[8px] border-[#8E2C4A] px-5 py-4 text-sm">
          <p className="text-[#2A1A1F] dark:text-[#F2E9EC]">
            {!isVerified
              ? 'Verify your email address to send join requests and publish teams.'
              : 'Complete your student profile (college, department, semester, and skills) to calculate accurate skill matches and request to join.'}
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
          >
            {!isVerified ? 'Verify email' : 'Complete profile'}
          </button>
        </div>
      ) : null}

      {error && (
        <div
          role="alert"
          className="glass-elevated rounded-[8px] border-[#8E2C4A] px-4 py-3 text-sm font-medium text-[#8E2C4A] dark:text-[#F2C2D4]"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="glass-elevated flex flex-wrap items-center justify-between gap-3 rounded-[8px] px-4 py-3 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
        >
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]" aria-hidden="true" />
            <span>{feedback}</span>
          </span>
          <button
            type="button"
            onClick={() => onNavigate('my-teams')}
            className="text-sm font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
          >
            Open My Teams
          </button>
        </div>
      )}

      <section
        aria-label="Filter teams"
        className="glass flex flex-col gap-3 rounded-[8px] p-4 md:flex-row md:items-center md:justify-between"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5058] dark:text-[#A9959C]"
            aria-hidden="true"
          />
          <label htmlFor="find-teams-search" className="sr-only">
            Search teams by name, event, skill, or leader
          </label>
          <input
            id="find-teams-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search team name, event, leader, or skill…"
            className="glass-input w-full rounded-[6px] py-2 pl-9 pr-3 text-sm text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="find-teams-skill" className="sr-only">
            Filter by skill
          </label>
          <select
            id="find-teams-skill"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            className="glass-input min-h-[38px] rounded-[6px] px-3 py-1.5 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
          >
            <option value="ALL">All skills</option>
            {allSkills.map((sk) => (
              <option key={sk} value={sk}>
                {sk}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-pressed={openOnly}
            onClick={() => setOpenOnly((prev) => !prev)}
            className={`min-h-[38px] rounded-[6px] px-3 py-1.5 text-sm font-medium ${
              openOnly
                ? 'bg-[#8E2C4A] text-white'
                : 'glass-input text-[#2A1A1F] dark:text-[#F2E9EC]'
            }`}
          >
            Open spots only
          </button>

          <button
            type="button"
            aria-pressed={hideOwnTeams}
            onClick={() => setHideOwnTeams((prev) => !prev)}
            className={`min-h-[38px] rounded-[6px] px-3 py-1.5 text-sm font-medium ${
              hideOwnTeams
                ? 'bg-[#8E2C4A] text-white'
                : 'glass-input text-[#2A1A1F] dark:text-[#F2E9EC]'
            }`}
          >
            Hide my teams
          </button>
        </div>
      </section>

      {loading && teams.length === 0 ? (
        <div className="glass rounded-[8px] p-8 text-center text-sm text-[#473138] dark:text-[#D4C3C9]">
          Loading teams from Cloud Firestore…
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-[8px] p-8 text-center space-y-3">
          <p className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            No matching teams yet
          </p>
          <p className="mx-auto max-w-md text-sm text-[#473138] dark:text-[#D4C3C9]">
            {teams.length === 0
              ? 'No public teams have been published to Cloud Firestore yet. Click Create a team while signed in with a completed student profile (and Sharing: On) so it appears here for everyone.'
              : hideOwnTeams && teams.some((t) => t.leaderUid === user.uid)
                ? 'Only your own teams match right now. Toggle "Hide my teams" off or create another team.'
                : 'No teams match your current search or filters.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {teams.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSkillFilter('ALL');
                  setOpenOnly(false);
                  setHideOwnTeams(false);
                }}
                className="glass-input rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('post-need')}
              className="rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
            >
              Create a team
            </button>
          </div>
        </div>
      ) : (
        <ul className="space-y-4">
          {filtered.map(({ team, match }) => {
            const isLeader = team.leaderUid === user.uid;
            const isMember = team.memberIds.includes(user.uid);
            const isFull =
              team.status === 'full' || team.memberCount >= team.maxSize;
            const availablePositions = Math.max(0, team.maxSize - team.memberCount);
            const req = requestByTeamId.get(team.id);

            return (
              <li
                key={team.id}
                className="glass rounded-[8px] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                      <span className="font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                        {team.eventName}
                      </span>
                      {' · '}
                      Leader: {team.leaderName}
                      {team.leaderCollege ? ` (${team.leaderCollege})` : ''}
                    </p>
                    <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                      {team.teamName}
                    </h2>
                    {team.description && (
                      <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
                        {team.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#473138] dark:text-[#D4C3C9]">
                      <span className="font-mono tabular-nums">
                        {team.memberCount}/{team.maxSize} members
                      </span>
                      <span>
                        {isFull
                          ? 'Team full'
                          : `${availablePositions} ${
                              availablePositions === 1 ? 'position' : 'positions'
                            } open`}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm">
                      {match.matchedSkills.length > 0 && (
                        <p className="text-[#2A1A1F] dark:text-[#F2E9EC]">
                          <span className="font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                            Matched:
                          </span>{' '}
                          {match.matchedSkills.join(', ')}
                        </p>
                      )}
                      {match.missingSkills.length > 0 && (
                        <p className="text-[#473138] dark:text-[#D4C3C9]">
                          <span className="font-semibold">Missing:</span>{' '}
                          {match.missingSkills.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-3 md:items-end shrink-0">
                    <div className="text-left md:text-right">
                      <span className="font-mono text-2xl font-bold text-[#8E2C4A] tabular-nums dark:text-[#E49CB8]">
                        {match.percentage}%
                      </span>
                      <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                        skill match
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isLeader ? (
                        <button
                          type="button"
                          onClick={() => onNavigate('my-teams')}
                          className="glass-input inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]"
                        >
                          Manage in Leader Dashboard
                        </button>
                      ) : isMember || req?.status === 'accepted' ? (
                        <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-3.5 py-2 text-sm font-semibold text-white">
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Accepted / Joined</span>
                        </span>
                      ) : req?.status === 'pending' ? (
                        <span className="glass-input inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border-[#8E2C4A] px-3.5 py-2 text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                          <Clock className="h-4 w-4" aria-hidden="true" />
                          <span>Request pending</span>
                        </span>
                      ) : req?.status === 'rejected' ? (
                        <span className="glass-input inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-sm font-semibold text-[#473138] dark:text-[#D4C3C9]">
                          Rejected
                        </span>
                      ) : isFull ? (
                        <span className="glass-input inline-flex min-h-[40px] items-center rounded-[6px] px-3.5 py-2 text-sm font-semibold text-[#6B5058] dark:text-[#A9959C]">
                          Team full
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={submittingId === team.id || !cloudProfile || !isVerified}
                          onClick={() => {
                            setJoinTarget(team);
                            setJoinNote('');
                            setJoinError(null);
                          }}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>Request to Join</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleOpenDetails(team, match)}
                        className="glass-input inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-sm font-medium text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span>Details</span>
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {joinTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && submittingId !== joinTarget.id) {
              setJoinTarget(null);
              setJoinError(null);
            }
          }}
        >
          <form
            onSubmit={handleSendJoinRequest}
            className="glass-elevated w-full max-w-md space-y-4 rounded-[8px] p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--glass-border)] pb-3">
              <div>
                <h2
                  id="join-modal-title"
                  className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]"
                >
                  Request to join {joinTarget.teamName}
                </h2>
                <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                  {joinTarget.eventName} · Leader: {joinTarget.leaderName}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close join dialog"
                onClick={() => {
                  setJoinTarget(null);
                  setJoinError(null);
                }}
                className="glass-input inline-flex h-8 w-8 items-center justify-center rounded-[6px]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {joinError && (
              <div
                role="alert"
                className="glass-input rounded-[6px] border-[#8E2C4A] px-3.5 py-2.5 text-sm font-medium text-[#8E2C4A] dark:text-[#F2C2D4]"
              >
                {joinError}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="join-message"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Short note to the team leader (optional)
              </label>
              <textarea
                id="join-message"
                rows={3}
                maxLength={300}
                value={joinNote}
                onChange={(e) => setJoinNote(e.target.value)}
                placeholder="Share what role you can take or a project you built."
                className="glass-input w-full rounded-[6px] px-3 py-2 text-sm text-[#2A1A1F] dark:text-[#F2E9EC]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setJoinTarget(null);
                  setJoinError(null);
                }}
                className="glass-input rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingId === joinTarget.id}
                className="inline-flex items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submittingId === joinTarget.id ? 'Sending…' : 'Send request'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTeam && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="team-details-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveTeam(null);
          }}
        >
          <div className="glass-elevated max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[8px] p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--glass-border)] pb-3">
              <div>
                <p className="text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                  {activeTeam.team.eventName}
                </p>
                <h2
                  id="team-details-title"
                  className="font-serif text-2xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]"
                >
                  {activeTeam.team.teamName}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close team details"
                onClick={() => setActiveTeam(null)}
                className="glass-input inline-flex h-8 w-8 items-center justify-center rounded-[6px]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {activeTeam.team.description && (
              <p className="text-sm leading-relaxed text-[#2A1A1F] dark:text-[#F2E9EC]">
                {activeTeam.team.description}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="glass-input rounded-[6px] p-3">
                <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                  Skill match
                </p>
                <p className="font-mono text-xl font-bold text-[#8E2C4A] tabular-nums dark:text-[#E49CB8]">
                  {activeTeam.match.percentage}%
                </p>
              </div>
              <div className="glass-input rounded-[6px] p-3">
                <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                  Available positions
                </p>
                <p className="font-mono text-xl font-bold text-[#2A1A1F] tabular-nums dark:text-[#F2E9EC]">
                  {Math.max(
                    0,
                    activeTeam.team.maxSize - activeTeam.team.memberCount
                  )}{' '}
                  / {activeTeam.team.maxSize}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <p className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Required skills
              </p>
              <p className="text-[#473138] dark:text-[#D4C3C9]">
                {activeTeam.team.requiredSkills.join(', ')}
              </p>
              {activeTeam.match.matchedSkills.length > 0 && (
                <p className="text-[#8E2C4A] dark:text-[#E49CB8]">
                  Matched: {activeTeam.match.matchedSkills.join(', ')}
                </p>
              )}
              {activeTeam.match.missingSkills.length > 0 && (
                <p className="text-[#473138] dark:text-[#D4C3C9]">
                  Missing: {activeTeam.match.missingSkills.join(', ')}
                </p>
              )}
            </div>

            <div className="space-y-2 border-t border-[var(--glass-border)] pt-4">
              <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Current members ({activeTeam.team.memberCount})
              </p>
              {membersLoading ? (
                <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                  Loading roster…
                </p>
              ) : (
                <ul className="divide-y divide-[var(--glass-border)]">
                  {teamMembers.map((m) => (
                    <li
                      key={m.uid}
                      className="flex items-start justify-between gap-3 py-2.5"
                    >
                      <div className="flex items-start gap-2.5">
                        <StudentMonogram name={m.name} className="h-8 w-8 text-xs" />
                        <div className="text-sm">
                          <p className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                            {m.name}{' '}
                            <span className="font-normal text-[#8E2C4A] dark:text-[#E49CB8]">
                              ({m.role === 'leader' ? 'Leader' : 'Member'})
                            </span>
                          </p>
                          <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                            {m.department} · {m.semester}
                            {m.college ? ` · ${m.college}` : ''}
                          </p>
                          {m.skills.length > 0 && (
                            <p className="mt-0.5 text-xs text-[#473138] dark:text-[#D4C3C9]">
                              Skills: {m.skills.join(', ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
