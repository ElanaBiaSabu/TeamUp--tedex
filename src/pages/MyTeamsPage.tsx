import {
  Check,
  Clock,
  LogIn,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../components/AuthContext';
import { StudentMonogram } from '../components/BrandVisuals';
import { getFriendlyFirebaseError } from '../lib/firebase';
import {
  acceptJoinRequest,
  deleteCloudTeam,
  fetchIncomingJoinRequests,
  fetchMyTeams,
  fetchSentJoinRequests,
  fetchTeamMembers,
  rejectJoinRequest,
  withdrawJoinRequest,
} from '../services/firestoreService';
import type {
  CloudJoinRequest,
  CloudTeam,
  CloudTeamMember,
  PageId,
} from '../types';
import { computeTeamSkillMatch } from '../utils/teamMatching';

interface MyTeamsPageProps {
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onNavigate: (page: PageId) => void;
}

export function MyTeamsPage({ onOpenAuth, onNavigate }: MyTeamsPageProps) {
  const { user, authReady, isVerified } = useAuth();
  const [activeTab, setActiveTab] = useState<'joined' | 'requests' | 'leader'>(
    'joined'
  );
  const [myTeams, setMyTeams] = useState<CloudTeam[]>([]);
  const [sentRequests, setSentRequests] = useState<CloudJoinRequest[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<CloudJoinRequest[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [rosterTeam, setRosterTeam] = useState<CloudTeam | null>(null);
  const [rosterMembers, setRosterMembers] = useState<CloudTeamMember[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [confirmDeleteTeamId, setConfirmDeleteTeamId] = useState<string | null>(
    null
  );

  const loadAll = useCallback(async () => {
    if (!authReady || !user) return;
    setLoading(true);
    setError(null);
    try {
      const [teamsRes, sentRes, incomingRes] = await Promise.all([
        fetchMyTeams(user.uid),
        fetchSentJoinRequests(user.uid),
        fetchIncomingJoinRequests(user.uid),
      ]);
      setMyTeams(teamsRes);
      setSentRequests(sentRes);
      setIncomingRequests(incomingRes);
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const ledTeams = useMemo(
    () => (user ? myTeams.filter((t) => t.leaderUid === user.uid) : []),
    [myTeams, user]
  );

  const pendingSent = useMemo(
    () => sentRequests.filter((r) => r.status === 'pending'),
    [sentRequests]
  );

  const pastSent = useMemo(
    () => sentRequests.filter((r) => r.status !== 'pending'),
    [sentRequests]
  );

  const pendingIncomingCount = useMemo(
    () => incomingRequests.filter((r) => r.status === 'pending').length,
    [incomingRequests]
  );

  const incomingByTeam = useMemo(() => {
    const map = new Map<string, CloudJoinRequest[]>();
    for (const req of incomingRequests) {
      const list = map.get(req.teamId) ?? [];
      list.push(req);
      map.set(req.teamId, list);
    }
    for (const [key, list] of map.entries()) {
      map.set(
        key,
        [...list].sort((a, b) =>
          a.status === 'pending' && b.status !== 'pending'
            ? -1
            : b.status === 'pending' && a.status !== 'pending'
              ? 1
              : a.applicantName.localeCompare(b.applicantName)
        )
      );
    }
    return map;
  }, [incomingRequests]);

  const handleOpenRoster = async (team: CloudTeam) => {
    setRosterTeam(team);
    setRosterMembers([]);
    setRosterLoading(true);
    try {
      const members = await fetchTeamMembers(team.id);
      setRosterMembers(members);
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setRosterLoading(false);
    }
  };

  const handleAccept = async (req: CloudJoinRequest) => {
    setBusyId(req.id);
    setError(null);
    setNotice(null);
    try {
      await acceptJoinRequest(req);
      setNotice(`Accepted ${req.applicantName} into "${req.teamName}".`);
      await loadAll();
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (req: CloudJoinRequest) => {
    setBusyId(req.id);
    setError(null);
    setNotice(null);
    try {
      await rejectJoinRequest(req.id);
      setNotice(`Rejected ${req.applicantName}'s request for "${req.teamName}".`);
      await loadAll();
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleWithdraw = async (req: CloudJoinRequest) => {
    setBusyId(req.id);
    setError(null);
    setNotice(null);
    try {
      await withdrawJoinRequest(req.id);
      setSentRequests((prev) => prev.filter((r) => r.id !== req.id));
      setNotice(`Withdrew your request for "${req.teamName}".`);
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTeam = async (teamId: string, teamName: string) => {
    setBusyId(teamId);
    setError(null);
    setNotice(null);
    try {
      await deleteCloudTeam(teamId);
      setConfirmDeleteTeamId(null);
      setNotice(`Deleted team "${teamName}".`);
      await loadAll();
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusyId(null);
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
      <div className="mx-auto max-w-2xl">
        <div className="glass-elevated rounded-[8px] p-8 text-center space-y-4">
          <Users className="mx-auto h-10 w-10 text-[#8E2C4A] dark:text-[#E49CB8]" aria-hidden="true" />
          <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            My Teams &amp; Leader Dashboard
          </h1>
          <p className="mx-auto max-w-md text-base text-[#473138] dark:text-[#D4C3C9]">
            Sign in to view the teams you have joined, track your pending join
            requests, and accept or reject applicants for teams you lead.
          </p>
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
    );
  }

  return (
    <div className="space-y-6">
      <div className="glass-elevated flex flex-col justify-between gap-4 rounded-[8px] p-6 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            My Teams
          </h1>
          <p className="max-w-2xl text-base text-[#473138] dark:text-[#D4C3C9]">
            View teams you have joined, manage pending requests, and review
            applicants on the Team Leader Dashboard.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAll()}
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

      {!isVerified && (
        <div className="glass-elevated flex flex-wrap items-center justify-between gap-3 rounded-[8px] border-[#8E2C4A] px-5 py-3 text-sm">
          <span>Verify your email to accept, reject, or manage team requests.</span>
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="rounded-[6px] bg-[#8E2C4A] px-3.5 py-1.5 text-sm font-semibold text-white"
          >
            Verify email
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="glass-elevated rounded-[8px] border-[#8E2C4A] px-4 py-3 text-sm font-medium text-[#8E2C4A] dark:text-[#F2C2D4]"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="glass-elevated flex items-center gap-2 rounded-[8px] px-4 py-3 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
        >
          <Check className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="glass flex flex-wrap items-center justify-between gap-4 rounded-[8px] p-4">
        <div
          role="tablist"
          aria-label="My Teams views"
          className="glass-input inline-flex flex-wrap rounded-[6px] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'joined'}
            onClick={() => setActiveTab('joined')}
            className={`inline-flex items-center gap-2 rounded-[4px] px-4 py-2 text-sm font-semibold whitespace-nowrap ${
              activeTab === 'joined'
                ? 'bg-[#8E2C4A] text-white'
                : 'text-[#473138] dark:text-[#D4C3C9]'
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Joined Teams ({myTeams.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'requests'}
            onClick={() => setActiveTab('requests')}
            className={`inline-flex items-center gap-2 rounded-[4px] px-4 py-2 text-sm font-semibold whitespace-nowrap ${
              activeTab === 'requests'
                ? 'bg-[#8E2C4A] text-white'
                : 'text-[#473138] dark:text-[#D4C3C9]'
            }`}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>My Requests ({pendingSent.length} pending)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'leader'}
            onClick={() => setActiveTab('leader')}
            className={`inline-flex items-center gap-2 rounded-[4px] px-4 py-2 text-sm font-semibold whitespace-nowrap ${
              activeTab === 'leader'
                ? 'bg-[#8E2C4A] text-white'
                : 'text-[#473138] dark:text-[#D4C3C9]'
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Leader Dashboard ({pendingIncomingCount})</span>
          </button>
        </div>
      </div>

      {activeTab === 'joined' && (
        <section aria-label="Joined teams" className="space-y-4">
          {myTeams.length === 0 ? (
            <div className="glass rounded-[8px] p-8 text-center space-y-3">
              <p className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                No joined teams yet
              </p>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                Create your own team or browse open teams in Find a Team.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('find-teams')}
                  className="glass-input rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
                >
                  Find a Team
                </button>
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
              {myTeams.map((team) => {
                const isLeader = team.leaderUid === user.uid;
                const openSeats = Math.max(0, team.maxSize - team.memberCount);
                return (
                  <li
                    key={team.id}
                    className="glass flex flex-col gap-4 rounded-[8px] p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1.5">
                      <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                        <span className="font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                          {team.eventName}
                        </span>
                        {' · '}
                        {isLeader ? 'Team Leader' : `Member (Leader: ${team.leaderName})`}
                      </p>
                      <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                        {team.teamName}
                      </h2>
                      <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                        Skills: {team.requiredSkills.join(', ')}
                      </p>
                      <p className="font-mono text-xs text-[#473138] tabular-nums dark:text-[#D4C3C9]">
                        {team.memberCount}/{team.maxSize} members ·{' '}
                        {openSeats === 0
                          ? 'Team full'
                          : `${openSeats} open`}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleOpenRoster(team)}
                        className="glass-input inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] dark:text-[#F2E9EC]"
                      >
                        View members
                      </button>
                      {isLeader && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('leader')}
                          className="inline-flex min-h-[40px] items-center rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
                        >
                          Review requests
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {activeTab === 'requests' && (
        <section aria-label="Joining requests" className="space-y-6">
          <div className="glass rounded-[8px] p-6 space-y-4">
            <h2 className="border-b border-[var(--glass-border)] pb-3 font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Pending joining requests ({pendingSent.length})
            </h2>
            {pendingSent.length === 0 ? (
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                You have no pending join requests.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--glass-border)]">
                {pendingSent.map((req) => (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="space-y-0.5">
                      <p className="text-base font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                        {req.teamName}
                      </p>
                      <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                        {req.eventName} · Status: Pending
                      </p>
                      {req.message && (
                        <p className="text-xs italic text-[#6B5058] dark:text-[#A9959C]">
                          “{req.message}”
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleWithdraw(req)}
                      className="glass-input inline-flex min-h-[36px] items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span>Withdraw</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {pastSent.length > 0 && (
            <div className="glass rounded-[8px] p-6 space-y-4">
              <h2 className="border-b border-[var(--glass-border)] pb-3 font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Past request decisions ({pastSent.length})
              </h2>
              <ul className="divide-y divide-[var(--glass-border)]">
                {pastSent.map((req) => (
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
                    <span
                      className={`text-sm font-semibold ${
                        req.status === 'accepted'
                          ? 'text-[#8E2C4A] dark:text-[#E49CB8]'
                          : 'text-[#6B5058] dark:text-[#A9959C]'
                      }`}
                    >
                      {req.status === 'accepted' ? 'Accepted' : 'Rejected'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {activeTab === 'leader' && (
        <section aria-label="Team Leader Dashboard" className="space-y-4">
          {ledTeams.length === 0 ? (
            <div className="glass rounded-[8px] p-8 text-center space-y-3">
              <p className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                You don&apos;t lead any shared teams yet
              </p>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                Publish a team from Post a need to receive join requests here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('post-need')}
                className="rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
              >
                Create a team
              </button>
            </div>
          ) : (
            ledTeams.map((team) => {
              const reqs = incomingByTeam.get(team.id) ?? [];
              const isFull =
                team.status === 'full' || team.memberCount >= team.maxSize;
              const openSeats = Math.max(0, team.maxSize - team.memberCount);
              return (
                <div key={team.id} className="glass rounded-[8px] p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--glass-border)] pb-4">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                        {team.eventName} · {team.memberCount}/{team.maxSize}{' '}
                        members ({isFull ? 'Team full' : `${openSeats} open`})
                      </p>
                      <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                        {team.teamName}
                      </h2>
                      <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                        Needs: {team.requiredSkills.join(', ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleOpenRoster(team)}
                        className="glass-input rounded-[6px] px-3 py-1.5 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
                      >
                        Roster
                      </button>
                      {confirmDeleteTeamId === team.id ? (
                        <div className="glass-input inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1">
                          <button
                            type="button"
                            disabled={busyId === team.id}
                            onClick={() =>
                              void handleDeleteTeam(team.id, team.teamName)
                            }
                            className="rounded-[4px] bg-[#8E2C4A] px-2 py-0.5 text-xs font-semibold text-white"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTeamId(null)}
                            className="px-1.5 py-0.5 text-xs font-medium text-[#473138] dark:text-[#D4C3C9]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete ${team.teamName}`}
                          onClick={() => setConfirmDeleteTeamId(team.id)}
                          className="glass-input inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {reqs.length === 0 ? (
                    <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                      No join requests received for this team yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--glass-border)]">
                      {reqs.map((req) => {
                        const match = computeTeamSkillMatch(
                          req.applicantSkills,
                          team.requiredSkills
                        );
                        return (
                          <li
                            key={req.id}
                            className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-start gap-3">
                              <StudentMonogram
                                name={req.applicantName}
                                className="h-10 w-10 text-sm"
                              />
                              <div className="space-y-1">
                                <p className="text-base font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                                  {req.applicantName}{' '}
                                  <span className="font-mono text-sm font-semibold text-[#8E2C4A] tabular-nums dark:text-[#E49CB8]">
                                    {match.percentage}% match
                                  </span>
                                </p>
                                <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                                  {req.applicantDepartment} ·{' '}
                                  {req.applicantSemester}
                                  {req.applicantCollege
                                    ? ` · ${req.applicantCollege}`
                                    : ''}
                                </p>
                                <p className="text-sm text-[#2A1A1F] dark:text-[#F2E9EC]">
                                  Skills:{' '}
                                  {req.applicantSkills.length > 0
                                    ? req.applicantSkills.join(', ')
                                    : 'None listed'}
                                </p>
                                {req.message && (
                                  <p className="text-sm italic text-[#473138] dark:text-[#D4C3C9]">
                                    “{req.message}”
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {req.status === 'pending' ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={
                                      isFull ||
                                      !isVerified ||
                                      busyId === req.id
                                    }
                                    onClick={() => void handleAccept(req)}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-[#702038] disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <Check className="h-4 w-4" aria-hidden="true" />
                                    <span>{isFull ? 'Team full' : 'Accept'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!isVerified || busyId === req.id}
                                    onClick={() => void handleReject(req)}
                                    className="glass-input inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] disabled:opacity-50 dark:text-[#F2E9EC]"
                                  >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                    <span>Reject</span>
                                  </button>
                                </>
                              ) : (
                                <span
                                  className={`text-sm font-semibold ${
                                    req.status === 'accepted'
                                      ? 'text-[#8E2C4A] dark:text-[#E49CB8]'
                                      : 'text-[#6B5058] dark:text-[#A9959C]'
                                  }`}
                                >
                                  {req.status === 'accepted'
                                    ? 'Accepted'
                                    : 'Rejected'}
                                </span>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </section>
      )}

      {rosterTeam && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="roster-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRosterTeam(null);
          }}
        >
          <div className="glass-elevated max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[8px] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--glass-border)] pb-3">
              <div>
                <p className="text-xs font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                  {rosterTeam.eventName}
                </p>
                <h2
                  id="roster-modal-title"
                  className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]"
                >
                  {rosterTeam.teamName} Roster
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close roster"
                onClick={() => setRosterTeam(null)}
                className="glass-input inline-flex h-8 w-8 items-center justify-center rounded-[6px]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {rosterLoading ? (
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                Loading members…
              </p>
            ) : (
              <ul className="divide-y divide-[var(--glass-border)]">
                {rosterMembers.map((m) => (
                  <li key={m.uid} className="flex items-start gap-2.5 py-2.5">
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
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
