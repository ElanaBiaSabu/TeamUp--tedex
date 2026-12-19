import { useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './components/AuthContext';
import { AuthModal } from './components/AuthModal';
import { FirestoreErrorBoundary } from './components/FirestoreErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { RoseBackground } from './components/RoseBackground';
import {
  BEGINNER_STARTER_PROJECTS,
  INITIAL_APP_STATE,
  SAMPLE_STUDENTS,
} from './data/sampleData';
import { BeginnersPage } from './pages/BeginnersPage';
import { FindTeamsPage } from './pages/FindTeamsPage';
import { HomePage } from './pages/HomePage';
import { PrivacyPolicyPage, TermsPage } from './pages/LegalPages';
import { MatchesPage } from './pages/MatchesPage';
import { MyTeamsPage } from './pages/MyTeamsPage';
import { PostNeedPage } from './pages/PostNeedPage';
import { ProfilePage } from './pages/ProfilePage';
import { TeamPage } from './pages/TeamPage';
import type {
  AppPersistedState,
  PageId,
  PeerEndorsementNote,
  ProjectNeed,
  RequestStatus,
  StudentProfile,
} from './types';
import {
  analyzeTeam,
  rankBeginnerPeers,
  rankMentorsForUser,
  rankStudentsForNeed,
} from './utils/matching';
import {
  readStorage,
  readThemePreference,
  removeStorage,
  writeStorage,
  writeThemePreference,
} from './utils/storage';

const STORAGE_KEY = 'teamup_app_state_v1';

const VALID_PAGES: PageId[] = [
  'home',
  'profile',
  'post-need',
  'find-teams',
  'my-teams',
  'matches',
  'beginners',
  'team',
  'privacy',
  'terms',
];

function getInitialPage(): PageId {
  try {
    const hash = window.location.hash.replace(/^#/, '') as PageId;
    if (VALID_PAGES.includes(hash)) {
      return hash;
    }
  } catch {
    // Ignore hash read issues
  }
  return 'home';
}

function loadSafeAppState(): AppPersistedState {
  const raw = readStorage<Partial<AppPersistedState> | null>(STORAGE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return INITIAL_APP_STATE;
  }

  const userProfile: StudentProfile =
    raw.userProfile &&
    typeof raw.userProfile === 'object' &&
    typeof raw.userProfile.name === 'string'
      ? {
          ...INITIAL_APP_STATE.userProfile,
          ...raw.userProfile,
          skills: Array.isArray(raw.userProfile.skills)
            ? raw.userProfile.skills
            : INITIAL_APP_STATE.userProfile.skills,
          wantsToLearn: Array.isArray(raw.userProfile.wantsToLearn)
            ? raw.userProfile.wantsToLearn
            : INITIAL_APP_STATE.userProfile.wantsToLearn,
          freeSlots: Array.isArray(raw.userProfile.freeSlots)
            ? raw.userProfile.freeSlots
            : INITIAL_APP_STATE.userProfile.freeSlots,
          certificates: Array.isArray(raw.userProfile.certificates)
            ? raw.userProfile.certificates
            : INITIAL_APP_STATE.userProfile.certificates,
          skillProofs: Array.isArray(raw.userProfile.skillProofs)
            ? raw.userProfile.skillProofs
            : INITIAL_APP_STATE.userProfile.skillProofs,
          endorsementNotes: Array.isArray(raw.userProfile.endorsementNotes)
            ? raw.userProfile.endorsementNotes
            : INITIAL_APP_STATE.userProfile.endorsementNotes,
          isMentor: Boolean(raw.userProfile.isMentor),
          mentorFocus:
            typeof raw.userProfile.mentorFocus === 'string'
              ? raw.userProfile.mentorFocus
              : '',
          seekingBeginnerPod:
            typeof raw.userProfile.seekingBeginnerPod === 'boolean'
              ? raw.userProfile.seekingBeginnerPod
              : true,
        }
      : INITIAL_APP_STATE.userProfile;

  const needs: ProjectNeed[] =
    Array.isArray(raw.needs) && raw.needs.length > 0
      ? raw.needs
      : INITIAL_APP_STATE.needs;

  const activeNeedId =
    typeof raw.activeNeedId === 'string' &&
    needs.some((n) => n.id === raw.activeNeedId)
      ? raw.activeNeedId
      : needs[0].id;

  const requestsByNeed =
    raw.requestsByNeed && typeof raw.requestsByNeed === 'object'
      ? raw.requestsByNeed
      : {};

  const endorsedIds = Array.isArray(raw.endorsedIds) ? raw.endorsedIds : [];

  const endorsementNotesByStudent: Record<string, PeerEndorsementNote[]> =
    raw.endorsementNotesByStudent &&
    typeof raw.endorsementNotesByStudent === 'object'
      ? raw.endorsementNotesByStudent
      : {};

  const mentorRequests =
    raw.mentorRequests && typeof raw.mentorRequests === 'object'
      ? raw.mentorRequests
      : {};

  const podRequests =
    raw.podRequests && typeof raw.podRequests === 'object'
      ? raw.podRequests
      : {};

  const activeStarterProjectId =
    typeof raw.activeStarterProjectId === 'string' &&
    BEGINNER_STARTER_PROJECTS.some((p) => p.id === raw.activeStarterProjectId)
      ? raw.activeStarterProjectId
      : BEGINNER_STARTER_PROJECTS[0].id;

  return {
    userProfile,
    needs,
    activeNeedId,
    requestsByNeed,
    endorsedIds,
    endorsementNotesByStudent,
    mentorRequests,
    podRequests,
    activeStarterProjectId,
  };
}

function AppContent() {
  const { cloudProfile, needsProfileSetup } = useAuth();
  const [appState, setAppState] = useState<AppPersistedState>(() =>
    loadSafeAppState()
  );
  const [currentPage, setCurrentPage] = useState<PageId>(() =>
    getInitialPage()
  );
  const [isDark, setIsDark] = useState<boolean>(
    () => readThemePreference() === 'dark'
  );
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [matchSkillFilter, setMatchSkillFilter] = useState<string | null>(null);
  const [matchGapsOnly, setMatchGapsOnly] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(
    null
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    writeThemePreference(isDark ? 'dark' : 'light');
  }, [isDark]);

  // Keep local profile name/skills synced gently when a verified cloud profile loads
  useEffect(() => {
    if (!cloudProfile) return;
    setAppState((prev) => {
      const existingNames = new Set(
        prev.userProfile.skills.map((s) => s.name.toLowerCase())
      );
      const mergedSkills = [...prev.userProfile.skills];
      for (const sk of cloudProfile.skills) {
        if (!existingNames.has(sk.toLowerCase())) {
          mergedSkills.push({ name: sk, level: 'Intermediate' });
        }
      }
      return {
        ...prev,
        userProfile: {
          ...prev.userProfile,
          name: cloudProfile.name || prev.userProfile.name,
          branch: cloudProfile.department || prev.userProfile.branch,
          skills: mergedSkills,
          contact: cloudProfile.contact || prev.userProfile.contact,
          isVerifiedCampus: true,
          verifiedEmail: cloudProfile.email,
        },
      };
    });
  }, [cloudProfile]);

  useEffect(() => {
    const saved = writeStorage(STORAGE_KEY, appState);
    if (!saved) {
      setStorageWarning(
        'Browser storage is full. Remove a large certificate attachment or reset demo data so new changes save.'
      );
    } else {
      setStorageWarning((prev) => (prev ? null : prev));
    }
  }, [appState]);

  useEffect(() => {
    const onLocationChange = () => {
      setCurrentPage(getInitialPage());
    };
    window.addEventListener('hashchange', onLocationChange);
    window.addEventListener('popstate', onLocationChange);
    return () => {
      window.removeEventListener('hashchange', onLocationChange);
      window.removeEventListener('popstate', onLocationChange);
    };
  }, []);

  const navigate = (page: PageId) => {
    setCurrentPage(page);
    try {
      if (window.location.hash !== `#${page}`) {
        window.history.pushState(null, '', `#${page}`);
      }
    } catch {
      // Ignore history push errors in sandboxed frames
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeNeed = useMemo(
    () =>
      appState.needs.find((n) => n.id === appState.activeNeedId) ??
      appState.needs[0],
    [appState.needs, appState.activeNeedId]
  );

  const activeStarterProject = useMemo(
    () =>
      BEGINNER_STARTER_PROJECTS.find(
        (p) => p.id === appState.activeStarterProjectId
      ) ?? BEGINNER_STARTER_PROJECTS[0],
    [appState.activeStarterProjectId]
  );

  const effectiveSampleStudents = useMemo(() => {
    const customNotesMap = appState.endorsementNotesByStudent ?? {};
    return SAMPLE_STUDENTS.map((student) => {
      const customNotes = customNotesMap[student.id] ?? [];
      const baseNotes = student.endorsementNotes ?? [];
      const verifiedCustomCount = customNotes.filter((n) => n.verified).length;
      return {
        ...student,
        endorsementNotes: [...customNotes, ...baseNotes],
        endorsements: student.endorsements + verifiedCustomCount,
      };
    });
  }, [appState.endorsementNotesByStudent]);

  const acceptedProjectsByStudent = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const need of appState.needs) {
      const reqs = appState.requestsByNeed[need.id] ?? {};
      for (const [studentId, status] of Object.entries(reqs)) {
        if (status === 'accepted') {
          if (!map[studentId]) map[studentId] = [];
          map[studentId].push(need.projectName);
        }
      }
    }
    return map;
  }, [appState.needs, appState.requestsByNeed]);

  const activeRequests = useMemo(
    () => appState.requestsByNeed[activeNeed.id] ?? {},
    [appState.requestsByNeed, activeNeed.id]
  );

  const rankedMatches = useMemo(
    () =>
      rankStudentsForNeed(
        effectiveSampleStudents,
        activeNeed,
        appState.userProfile.freeSlots,
        activeRequests
      ),
    [
      effectiveSampleStudents,
      activeNeed,
      appState.userProfile.freeSlots,
      activeRequests,
    ]
  );

  const rankedMentors = useMemo(
    () =>
      rankMentorsForUser(
        effectiveSampleStudents,
        appState.userProfile,
        appState.mentorRequests
      ),
    [effectiveSampleStudents, appState.userProfile, appState.mentorRequests]
  );

  const rankedBeginnerPeers = useMemo(
    () =>
      rankBeginnerPeers(
        effectiveSampleStudents,
        appState.userProfile,
        activeStarterProject,
        appState.podRequests
      ),
    [
      effectiveSampleStudents,
      appState.userProfile,
      activeStarterProject,
      appState.podRequests,
    ]
  );

  const teamAnalysis = useMemo(
    () =>
      analyzeTeam(
        activeNeed,
        appState.userProfile,
        effectiveSampleStudents,
        activeRequests
      ),
    [activeNeed, appState.userProfile, effectiveSampleStudents, activeRequests]
  );

  const acceptedCount = useMemo(
    () =>
      Object.values(activeRequests).filter((status) => status === 'accepted')
        .length,
    [activeRequests]
  );

  const handleUpdateProfile = (nextProfile: StudentProfile) => {
    setAppState((prev) => ({
      ...prev,
      userProfile: nextProfile,
    }));
  };

  const handleResetDemoData = () => {
    removeStorage(STORAGE_KEY);
    setAppState(INITIAL_APP_STATE);
  };

  const handleSelectActiveNeed = (needId: string) => {
    setAppState((prev) => ({
      ...prev,
      activeNeedId: needId,
    }));
  };

  const handleCreateNeed = (newNeed: ProjectNeed) => {
    setAppState((prev) => ({
      ...prev,
      needs: [newNeed, ...prev.needs],
      activeNeedId: newNeed.id,
    }));
  };

  const handleUpdateNeed = (updatedNeed: ProjectNeed) => {
    setAppState((prev) => ({
      ...prev,
      needs: prev.needs.map((n) => (n.id === updatedNeed.id ? updatedNeed : n)),
    }));
  };

  const handleDeleteNeed = (needId: string) => {
    setAppState((prev) => {
      const remaining = prev.needs.filter((n) => n.id !== needId);
      if (remaining.length === 0) {
        return prev;
      }
      const nextRequests = { ...prev.requestsByNeed };
      delete nextRequests[needId];
      return {
        ...prev,
        needs: remaining,
        activeNeedId:
          prev.activeNeedId === needId ? remaining[0].id : prev.activeNeedId,
        requestsByNeed: nextRequests,
      };
    });
  };

  const handleUpdateRequest = (studentId: string, status: RequestStatus) => {
    setAppState((prev) => {
      const currentMap = prev.requestsByNeed[activeNeed.id] ?? {};
      const nextMap = { ...currentMap };
      if (status === 'none') {
        delete nextMap[studentId];
      } else {
        nextMap[studentId] = status;
      }
      return {
        ...prev,
        requestsByNeed: {
          ...prev.requestsByNeed,
          [activeNeed.id]: nextMap,
        },
      };
    });
  };

  const handleUpdateMentorRequest = (
    mentorId: string,
    status: RequestStatus
  ) => {
    setAppState((prev) => {
      const nextMap = { ...prev.mentorRequests };
      if (status === 'none') {
        delete nextMap[mentorId];
      } else {
        nextMap[mentorId] = status;
      }
      return {
        ...prev,
        mentorRequests: nextMap,
      };
    });
  };

  const handleUpdatePodRequest = (peerId: string, status: RequestStatus) => {
    setAppState((prev) => {
      const nextMap = { ...prev.podRequests };
      if (status === 'none') {
        delete nextMap[peerId];
      } else {
        nextMap[peerId] = status;
      }
      return {
        ...prev,
        podRequests: nextMap,
      };
    });
  };

  const handleLaunchStarterNeed = (
    newNeed: ProjectNeed,
    joinedPeerIds: string[]
  ) => {
    const starterId = newNeed.starterProjectId;
    setAppState((prev) => {
      const existing = starterId
        ? prev.needs.find(
            (n) =>
              n.starterProjectId === starterId ||
              n.id === `need-starter-${starterId}`
          )
        : undefined;

      const targetId = existing ? existing.id : newNeed.id;
      const existingRequests = prev.requestsByNeed[targetId] ?? {};
      const nextRequests: Record<string, RequestStatus> = {
        ...existingRequests,
      };
      for (const peerId of joinedPeerIds) {
        nextRequests[peerId] = 'accepted';
      }

      const nextNeeds = existing
        ? prev.needs.map((n) =>
            n.id === existing.id
              ? {
                  ...n,
                  preferredSlots: newNeed.preferredSlots,
                  description: newNeed.description,
                  starterProjectId: starterId,
                }
              : n
          )
        : [newNeed, ...prev.needs];

      return {
        ...prev,
        needs: nextNeeds,
        activeNeedId: targetId,
        requestsByNeed: {
          ...prev.requestsByNeed,
          [targetId]: nextRequests,
        },
      };
    });
    navigate('team');
  };

  const launchedStarterIds = useMemo(
    () =>
      appState.needs
        .map((n) => n.starterProjectId)
        .filter((id): id is string => Boolean(id)),
    [appState.needs]
  );

  const handleOpenMatchesForGaps = (specificSkill?: string) => {
    if (specificSkill) {
      setMatchSkillFilter(specificSkill);
      setMatchGapsOnly(false);
    } else {
      setMatchSkillFilter(null);
      setMatchGapsOnly(true);
    }
    navigate('matches');
  };

  const handleAddVerifiedEndorsement = (
    studentId: string,
    skill: string,
    note: string,
    sharedProjectName: string
  ) => {
    if (!appState.userProfile.isVerifiedCampus) return;
    const isTeammate = (acceptedProjectsByStudent[studentId]?.length ?? 0) > 0;
    if (!isTeammate) return;

    const newNote: PeerEndorsementNote = {
      from: `${appState.userProfile.name} (${appState.userProfile.year} ${appState.userProfile.branch})`,
      skill,
      note,
      verified: true,
      verifierRole: `Teammate · ${sharedProjectName}`,
      verifiedVia: appState.userProfile.verifiedEmail
        ? 'Campus email & shared team verified'
        : 'Shared project team verified',
      date: 'Dec 2026',
    };

    setAppState((prev) => {
      const currentNotes = prev.endorsementNotesByStudent?.[studentId] ?? [];
      const nextEndorsedIds = prev.endorsedIds.includes(studentId)
        ? prev.endorsedIds
        : [...prev.endorsedIds, studentId];
      return {
        ...prev,
        endorsedIds: nextEndorsedIds,
        endorsementNotesByStudent: {
          ...(prev.endorsementNotesByStudent ?? {}),
          [studentId]: [newNote, ...currentNotes],
        },
      };
    });
  };

  const handleRemoveVerifiedEndorsement = (studentId: string) => {
    setAppState((prev) => {
      const nextNotes = { ...(prev.endorsementNotesByStudent ?? {}) };
      delete nextNotes[studentId];
      return {
        ...prev,
        endorsedIds: prev.endorsedIds.filter((id) => id !== studentId),
        endorsementNotesByStudent: nextNotes,
      };
    });
  };

  return (
    <div className="relative z-0 flex min-h-screen flex-col text-[#2A1A1F] dark:text-[#F2E9EC]">
      <RoseBackground
        variant={currentPage === 'home' ? 'home' : 'inner'}
        isDark={isDark}
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[6px] focus:bg-[#8E2C4A] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Header
        currentPage={currentPage}
        onNavigate={navigate}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onOpenAuth={(mode = 'login') => setAuthModalMode(mode)}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10"
      >
        {storageWarning && (
          <div
            role="alert"
            className="glass-elevated mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border-[#8E2C4A] px-4 py-3 text-sm font-medium text-[#8E2C4A] dark:text-[#F2C2D4]"
          >
            <span>{storageWarning}</span>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              className="glass-input rounded-[6px] px-3 py-1 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              Dismiss
            </button>
          </div>
        )}

        {currentPage === 'home' && (
          <HomePage
            userProfile={appState.userProfile}
            activeNeed={activeNeed}
            topMatches={rankedMatches}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'profile' && (
          <ProfilePage
            profile={appState.userProfile}
            onUpdateProfile={handleUpdateProfile}
            onResetDemoData={handleResetDemoData}
            onOpenAuth={(mode = 'login') => setAuthModalMode(mode)}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'post-need' && (
          <PostNeedPage
            needs={appState.needs}
            activeNeedId={activeNeed.id}
            onSelectActiveNeed={handleSelectActiveNeed}
            onCreateNeed={handleCreateNeed}
            onUpdateNeed={handleUpdateNeed}
            onDeleteNeed={handleDeleteNeed}
            onOpenAuth={(mode = 'login') => setAuthModalMode(mode)}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'find-teams' && (
          <FindTeamsPage
            onOpenAuth={(mode = 'login') => setAuthModalMode(mode)}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'my-teams' && (
          <MyTeamsPage
            onOpenAuth={(mode = 'login') => setAuthModalMode(mode)}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'matches' && (
          <MatchesPage
            needs={appState.needs}
            activeNeed={activeNeed}
            userProfile={appState.userProfile}
            acceptedProjectsByStudent={acceptedProjectsByStudent}
            onSelectActiveNeed={(needId) => {
              handleSelectActiveNeed(needId);
              setMatchSkillFilter(null);
              setMatchGapsOnly(false);
            }}
            rankedMatches={rankedMatches}
            acceptedCount={acceptedCount}
            missingTeamSkills={teamAnalysis.missingSkills}
            skillFilter={matchSkillFilter}
            onChangeSkillFilter={setMatchSkillFilter}
            gapsOnly={matchGapsOnly}
            onChangeGapsOnly={setMatchGapsOnly}
            endorsedIds={appState.endorsedIds}
            onAddVerifiedEndorsement={handleAddVerifiedEndorsement}
            onRemoveVerifiedEndorsement={handleRemoveVerifiedEndorsement}
            onUpdateRequest={handleUpdateRequest}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'beginners' && (
          <BeginnersPage
            userProfile={appState.userProfile}
            activeStarterProject={activeStarterProject}
            launchedStarterIds={launchedStarterIds}
            onSelectStarterProject={(id) =>
              setAppState((prev) => ({
                ...prev,
                activeStarterProjectId: id,
              }))
            }
            rankedPeers={rankedBeginnerPeers}
            rankedMentors={rankedMentors}
            onUpdatePodRequest={handleUpdatePodRequest}
            onUpdateMentorRequest={handleUpdateMentorRequest}
            onLaunchStarterNeed={handleLaunchStarterNeed}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'team' && (
          <TeamPage
            needs={appState.needs}
            activeNeed={activeNeed}
            userProfile={appState.userProfile}
            endorsedIds={appState.endorsedIds}
            onAddVerifiedEndorsement={handleAddVerifiedEndorsement}
            onSelectActiveNeed={handleSelectActiveNeed}
            analysis={teamAnalysis}
            onRemoveMember={(studentId) =>
              handleUpdateRequest(studentId, 'none')
            }
            onMatchMissingSkills={handleOpenMatchesForGaps}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'privacy' && (
          <PrivacyPolicyPage onNavigate={navigate} />
        )}

        {currentPage === 'terms' && <TermsPage onNavigate={navigate} />}
      </main>

      <Footer onNavigate={navigate} />

      {(authModalMode !== null || needsProfileSetup) && (
        <AuthModal
          initialMode={authModalMode ?? 'register'}
          forceProfileSetup={needsProfileSetup}
          onClose={() => setAuthModalMode(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <FirestoreErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </FirestoreErrorBoundary>
  );
}
