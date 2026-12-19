import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  GraduationCap,
  Lock,
  Send,
  ShieldCheck,
  Unlock,
  UserCheck,
  Users,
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
import { SkillProofModal } from '../components/SkillProofModal';
import {
  BEGINNER_STARTER_PROJECTS,
  DAYS,
  PERIODS,
  makeSlotKey,
} from '../data/sampleData';
import type {
  BeginnerStarterProject,
  PageId,
  ProjectNeed,
  RankedBeginnerPeer,
  RankedMentor,
  RequestStatus,
  SkillProof,
  StudentCertificate,
  StudentProfile,
} from '../types';

interface BeginnersPageProps {
  userProfile: StudentProfile;
  activeStarterProject: BeginnerStarterProject;
  launchedStarterIds: string[];
  onSelectStarterProject: (id: string) => void;
  rankedPeers: RankedBeginnerPeer[];
  rankedMentors: RankedMentor[];
  onUpdatePodRequest: (peerId: string, status: RequestStatus) => void;
  onUpdateMentorRequest: (mentorId: string, status: RequestStatus) => void;
  onLaunchStarterNeed: (need: ProjectNeed, joinedPeerIds: string[]) => void;
  onNavigate: (page: PageId) => void;
}

export function BeginnersPage({
  userProfile,
  activeStarterProject,
  launchedStarterIds,
  onSelectStarterProject,
  rankedPeers,
  rankedMentors,
  onUpdatePodRequest,
  onUpdateMentorRequest,
  onLaunchStarterNeed,
  onNavigate,
}: BeginnersPageProps) {
  const [activeTab, setActiveTab] = useState<'pods' | 'mentors'>('pods');
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>(
    {}
  );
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

  const toggleCard = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const joinedPeers = useMemo(
    () =>
      rankedPeers
        .filter((item) => item.requestStatus === 'accepted')
        .map((item) => item.peer),
    [rankedPeers]
  );

  const podMembers = useMemo(
    () => [userProfile, ...joinedPeers],
    [userProfile, joinedPeers]
  );

  const isPodFull = podMembers.length >= activeStarterProject.suggestedTeamSize;
  const isAlreadyLaunched = launchedStarterIds.includes(activeStarterProject.id);

  const bestPodSlot = useMemo(() => {
    let best: { label: string; count: number } | null = null;
    for (const period of PERIODS) {
      for (const day of DAYS) {
        const slot = makeSlotKey(day, period);
        const count = podMembers.filter((m) =>
          m.freeSlots.includes(slot)
        ).length;
        if (!best || count > best.count) {
          best = { label: `${day} ${period}`, count };
        }
      }
    }
    return best && best.count > 0 ? best : null;
  }, [podMembers]);

  const handleLaunchProject = () => {
    const newNeed: ProjectNeed = {
      id: `need-starter-${activeStarterProject.id}`,
      projectName: activeStarterProject.title,
      eventTag: activeStarterProject.eventTag,
      skillsNeeded: activeStarterProject.skillsPracticed,
      teamSize: activeStarterProject.suggestedTeamSize,
      preferredSlots: userProfile.freeSlots.slice(0, 4),
      beginnerFriendly: true,
      description: activeStarterProject.summary,
      createdAt: new Date().toISOString(),
      starterProjectId: activeStarterProject.id,
    };
    onLaunchStarterNeed(
      newNeed,
      joinedPeers.map((p) => p.id)
    );
  };

  const acceptedMentorsCount = rankedMentors.filter(
    (m) => m.requestStatus === 'accepted'
  ).length;

  return (
    <div className="space-y-6">
      <div className="glass-elevated flex flex-col justify-between gap-4 rounded-[8px] p-6 lg:flex-row lg:items-end">
        <div className="flex items-start gap-4">
          <SpotIllustration
            src={SPOT_IMAGES.beginnerMentor}
            alt="Mentor guiding a beginner learner illustration"
            className="hidden h-14 w-14 sm:block"
          />
          <div className="space-y-1.5">
            <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Beginner pods and mentors
            </h1>
            <p className="max-w-2xl text-base text-[#473138] dark:text-[#D4C3C9]">
              Team up with fellow beginners on small starter builds or ask
              experienced student mentors for guidance.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('matches')}
          className="glass-input inline-flex min-h-[40px] items-center gap-2 rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap shrink-0 dark:text-[#F2E9EC]"
        >
          <span>Back to Project Matches</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <section
        aria-label="Beginner starter projects"
        className="glass rounded-[8px] p-6 space-y-5"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--glass-border)] pb-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Starter projects to build skills together
            </h2>
            <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
              Guided 3-week scopes designed for 1st and 2nd year students.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLaunchProject}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap shrink-0"
          >
            <span>
              {isAlreadyLaunched
                ? 'Update pod in Team view'
                : 'Launch as project team'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {BEGINNER_STARTER_PROJECTS.map((project) => {
            const selected = project.id === activeStarterProject.id;
            return (
              <button
                key={project.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectStarterProject(project.id)}
                className={`glass-input flex flex-col justify-between rounded-[6px] p-4 text-left transition-colors ${
                  selected ? 'border-[#8E2C4A]' : ''
                }`}
              >
                <div className="space-y-2">
                  <p className="inline-flex items-center gap-1.5 text-sm text-[#473138] dark:text-[#D4C3C9]">
                    <EventLogo
                      tag={project.eventTag}
                      className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                    />
                    <span>
                      {project.eventTag} · {project.suggestedTeamSize} beginners
                    </span>
                  </p>
                  <p className="font-serif text-lg font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                    {project.title}
                  </p>
                  <p className="text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
                    {project.summary}
                  </p>
                </div>

                <p className="mt-3 pt-2 text-sm font-medium text-[#8E2C4A] dark:text-[#E49CB8]">
                  Skills: {project.skillsPracticed.slice(0, 3).join(' · ')}
                </p>
              </button>
            );
          })}
        </div>

        <div className="border-t border-[var(--glass-border)] pt-4">
          <button
            type="button"
            aria-expanded={showRoadmap}
            onClick={() => setShowRoadmap((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
          >
            <span>Weekly roadmap for {activeStarterProject.title}</span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#8E2C4A] transition-transform dark:text-[#E49CB8] ${
                showRoadmap ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {showRoadmap && (
            <ul className="mt-3 grid grid-cols-1 gap-4 border-t border-[var(--glass-border)] pt-3 text-sm text-[#2A1A1F] md:grid-cols-3 dark:text-[#F2E9EC]">
              {activeStarterProject.milestones.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="glass flex flex-wrap items-center justify-between gap-4 rounded-[8px] p-4">
        <div
          role="tablist"
          aria-label="Beginner support options"
          className="glass-input inline-flex rounded-[6px] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pods'}
            onClick={() => setActiveTab('pods')}
            className={`inline-flex items-center gap-2 rounded-[4px] px-4 py-2 text-sm font-semibold whitespace-nowrap ${
              activeTab === 'pods'
                ? 'bg-[#8E2C4A] text-white'
                : 'text-[#473138] hover:text-[#2A1A1F] dark:text-[#D4C3C9] dark:hover:text-[#F2E9EC]'
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Practice Pods ({joinedPeers.length} joined)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mentors'}
            onClick={() => setActiveTab('mentors')}
            className={`inline-flex items-center gap-2 rounded-[4px] px-4 py-2 text-sm font-semibold whitespace-nowrap ${
              activeTab === 'mentors'
                ? 'bg-[#8E2C4A] text-white'
                : 'text-[#473138] hover:text-[#2A1A1F] dark:text-[#D4C3C9] dark:hover:text-[#F2E9EC]'
            }`}
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            <span>Campus Mentors ({acceptedMentorsCount} active)</span>
          </button>
        </div>

        <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
          Learning goals:{' '}
          <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
            {userProfile.wantsToLearn.length > 0
              ? userProfile.wantsToLearn.join(', ')
              : 'None set yet'}
          </span>
        </p>
      </div>

      {activeTab === 'pods' && (
        <section aria-label="Beginner practice pods" className="space-y-4">
          <div className="glass-elevated rounded-[8px] p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="text-base font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                  Practice pod: {activeStarterProject.title} (
                  {podMembers.length}/{activeStarterProject.suggestedTeamSize})
                </p>
                <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                  Members: {podMembers.map((m) => m.name).join(', ')}
                </p>
                {bestPodSlot && (
                  <p className="inline-flex items-center gap-1.5 text-sm text-[#473138] dark:text-[#D4C3C9]">
                    <Calendar
                      className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]"
                      aria-hidden="true"
                    />
                    <span>
                      Best study slot:{' '}
                      <strong className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                        {bestPodSlot.label}
                      </strong>{' '}
                      ({bestPodSlot.count}/{podMembers.length} free)
                    </span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleLaunchProject}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap shrink-0"
              >
                <span>Open pod in Team view</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <ul className="space-y-4">
            {rankedPeers.map(
              ({
                peer,
                score,
                sharedLearningGoals,
                starterOverlapSkills,
                sharedSlots,
                requestStatus,
              }) => {
                const isExpanded = Boolean(expandedCards[peer.id]);
                return (
                  <li key={peer.id} className="glass rounded-[8px] p-5 sm:p-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex items-center gap-3">
                          <StudentMonogram name={peer.name} className="h-10 w-10 text-sm" />
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                            <h3 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                              {peer.name}
                            </h3>
                            <span className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                              Sample · {peer.year} · {peer.branch}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {peer.wantsToLearn.slice(0, 3).map((goal) => {
                            const isShared = sharedLearningGoals.includes(goal);
                            return (
                              <span
                                key={`goal-${goal}`}
                                className={`glass-input inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-sm font-medium ${
                                  isShared
                                    ? 'border-[#8E2C4A] text-[#8E2C4A] dark:text-[#E49CB8]'
                                    : 'text-[#2A1A1F] dark:text-[#F2E9EC]'
                                }`}
                              >
                                <BookOpen
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{goal}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <span className="font-mono text-2xl font-bold text-[#8E2C4A] tabular-nums dark:text-[#E49CB8]">
                          {score}%
                        </span>

                        {requestStatus === 'none' && (
                          <button
                            type="button"
                            disabled={isPodFull}
                            onClick={() =>
                              onUpdatePodRequest(peer.id, 'requested')
                            }
                            className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                          >
                            <Send className="h-4 w-4" aria-hidden="true" />
                            <span>{isPodFull ? 'Pod full' : 'Invite to pod'}</span>
                          </button>
                        )}

                        {requestStatus === 'requested' && (
                          <button
                            type="button"
                            disabled={isPodFull}
                            onClick={() =>
                              onUpdatePodRequest(peer.id, 'accepted')
                            }
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                          >
                            <UserCheck className="h-4 w-4" aria-hidden="true" />
                            <span>{isPodFull ? 'Pod full' : 'Simulate join'}</span>
                          </button>
                        )}

                        {requestStatus === 'accepted' && (
                          <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>Joined pod</span>
                          </span>
                        )}

                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleCard(peer.id)}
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
                      <div className="mt-4 space-y-3 border-t border-[var(--glass-border)] pt-4 text-sm">
                        <p className="text-base text-[#2A1A1F] dark:text-[#F2E9EC]">
                          {peer.bio}
                        </p>
                        {peer.skills.length > 0 && (
                          <p className="text-[#473138] dark:text-[#D4C3C9]">
                            <span className="font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                              Current skills:{' '}
                            </span>
                            {peer.skills
                              .map((sk) => `${sk.name} (${sk.level})`)
                              .join(', ')}
                          </p>
                        )}
                        <p className="text-[#473138] dark:text-[#D4C3C9]">
                          {sharedSlots.length} shared study slots
                          {starterOverlapSkills.length > 0
                            ? ` · Starter overlap: ${starterOverlapSkills.join(', ')}`
                            : ''}
                          {(peer.skillProofs?.length ?? 0) > 0 && (
                            <>
                              {' · '}
                              <button
                                type="button"
                                onClick={() =>
                                  setProofModal({
                                    studentName: peer.name,
                                    isSample: peer.isSample,
                                    proofs: peer.skillProofs ?? [],
                                    index: 0,
                                  })
                                }
                                className="font-semibold text-[#8E2C4A] underline underline-offset-2 hover:text-[#702038] dark:text-[#E49CB8]"
                              >
                                View {peer.skillProofs?.length}{' '}
                                {peer.skillProofs?.length === 1
                                  ? 'skill proof'
                                  : 'skill proofs'}
                              </button>
                            </>
                          )}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          {requestStatus === 'accepted' ? (
                            <span className="glass-input inline-flex items-center gap-2 rounded-[6px] px-3 py-1.5 font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                              <Unlock
                                className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]"
                                aria-hidden="true"
                              />
                              <span>Contact: {peer.contact}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[#473138] dark:text-[#D4C3C9]">
                              <Lock className="h-4 w-4" aria-hidden="true" />
                              <span>
                                Contact stays hidden until peer joins your pod
                              </span>
                            </span>
                          )}

                          {requestStatus !== 'none' && (
                            <button
                              type="button"
                              onClick={() => onUpdatePodRequest(peer.id, 'none')}
                              className="glass-input inline-flex items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                              <span>
                                {requestStatus === 'requested'
                                  ? 'Cancel invite'
                                  : 'Leave / remove'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              }
            )}
          </ul>
        </section>
      )}

      {activeTab === 'mentors' && (
        <section aria-label="Campus mentors" className="space-y-4">
          <ul className="space-y-4">
            {rankedMentors.map(
              ({
                mentor,
                score,
                teachableTopics,
                matchingLearnGoals,
                sharedSlots,
                requestStatus,
              }) => {
                const isExpanded = Boolean(expandedCards[mentor.id]);
                return (
                  <li key={mentor.id} className="glass rounded-[8px] p-5 sm:p-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex items-center gap-3">
                          <StudentMonogram name={mentor.name} className="h-10 w-10 text-sm" />
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                            <h3 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
                              {mentor.name}
                            </h3>
                            <span className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                              Sample mentor · {mentor.year} · {mentor.branch}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {teachableTopics.slice(0, 3).map((topic) => {
                            const matchesGoal =
                              matchingLearnGoals.includes(topic);
                            return (
                              <span
                                key={topic}
                                className={`glass-input inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-sm font-medium ${
                                  matchesGoal
                                    ? 'border-[#8E2C4A] text-[#8E2C4A] dark:text-[#E49CB8]'
                                    : 'text-[#2A1A1F] dark:text-[#F2E9EC]'
                                }`}
                              >
                                {matchesGoal && (
                                  <Check
                                    className="h-3.5 w-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <span>{topic}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <span className="font-mono text-2xl font-bold text-[#8E2C4A] tabular-nums dark:text-[#E49CB8]">
                          {score}%
                        </span>

                        {requestStatus === 'none' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMentorRequest(mentor.id, 'requested')
                            }
                            className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap"
                          >
                            <Send className="h-4 w-4" aria-hidden="true" />
                            <span>Request mentoring</span>
                          </button>
                        )}

                        {requestStatus === 'requested' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMentorRequest(mentor.id, 'accepted')
                            }
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#702038] whitespace-nowrap"
                          >
                            <UserCheck className="h-4 w-4" aria-hidden="true" />
                            <span>Simulate accept</span>
                          </button>
                        )}

                        {requestStatus === 'accepted' && (
                          <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>Mentoring active</span>
                          </span>
                        )}

                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleCard(mentor.id)}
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
                      <div className="mt-4 space-y-3 border-t border-[var(--glass-border)] pt-4 text-sm">
                        {mentor.mentorFocus && (
                          <p className="text-base font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                            Mentoring focus: {mentor.mentorFocus}
                          </p>
                        )}
                        <p className="text-[#473138] dark:text-[#D4C3C9]">
                          {mentor.endorsements} verified endorsements ·{' '}
                          {sharedSlots.length} shared check-in slots
                          {(mentor.skillProofs?.length ?? 0) > 0 && (
                            <>
                              {' · '}
                              <button
                                type="button"
                                onClick={() =>
                                  setProofModal({
                                    studentName: mentor.name,
                                    isSample: mentor.isSample,
                                    proofs: mentor.skillProofs ?? [],
                                    index: 0,
                                  })
                                }
                                className="font-semibold text-[#8E2C4A] underline underline-offset-2 hover:text-[#702038] dark:text-[#E49CB8]"
                              >
                                View {mentor.skillProofs?.length}{' '}
                                {mentor.skillProofs?.length === 1
                                  ? 'skill proof'
                                  : 'skill proofs'}
                              </button>
                            </>
                          )}
                          {(mentor.certificates?.length ?? 0) > 0 && (
                            <>
                              {' · '}
                              <button
                                type="button"
                                onClick={() =>
                                  setCertModal({
                                    studentName: mentor.name,
                                    isSample: mentor.isSample,
                                    certificates: mentor.certificates ?? [],
                                    index: 0,
                                  })
                                }
                                className="font-semibold text-[#8E2C4A] underline underline-offset-2 hover:text-[#702038] dark:text-[#E49CB8]"
                              >
                                View {mentor.certificates?.length}{' '}
                                {mentor.certificates?.length === 1
                                  ? 'certificate'
                                  : 'certificates'}
                              </button>
                            </>
                          )}
                        </p>

                        {(mentor.endorsementNotes?.length ?? 0) > 0 && (
                          <ul className="space-y-2 border-t border-[var(--glass-border)] pt-3">
                            {(mentor.endorsementNotes ?? [])
                              .slice(0, 2)
                              .map((note, idx) => (
                                <li
                                  key={`${note.from}-${note.skill}-${idx}`}
                                  className="text-sm text-[#473138] dark:text-[#D4C3C9]"
                                >
                                  <p className="text-[#2A1A1F] dark:text-[#F2E9EC]">
                                    “{note.note}”
                                  </p>
                                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#473138] dark:text-[#D4C3C9]">
                                    {note.verified && (
                                      <span className="inline-flex items-center gap-1 font-semibold text-[#8E2C4A] dark:text-[#E49CB8]">
                                        <ShieldCheck
                                          className="h-3.5 w-3.5 shrink-0"
                                          aria-hidden="true"
                                        />
                                        <span>Verified</span>
                                      </span>
                                    )}
                                    <span className="font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                                      {note.from}
                                    </span>
                                    {note.verifierRole && (
                                      <span>· {note.verifierRole}</span>
                                    )}
                                    <span>· {note.skill}</span>
                                    {note.verifiedVia && (
                                      <span>· {note.verifiedVia}</span>
                                    )}
                                    {note.date && <span>· {note.date}</span>}
                                  </p>
                                </li>
                              ))}
                          </ul>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          {requestStatus === 'accepted' ? (
                            <span className="glass-input inline-flex items-center gap-2 rounded-[6px] px-3 py-1.5 font-medium text-[#2A1A1F] dark:text-[#F2E9EC]">
                              <Unlock
                                className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]"
                                aria-hidden="true"
                              />
                              <span>
                                Mentor contact: {mentor.contact}
                                {sharedSlots.length > 0
                                  ? ` · Suggested: ${sharedSlots[0].replace('-', ' ')}`
                                  : ''}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[#473138] dark:text-[#D4C3C9]">
                              <Lock className="h-4 w-4" aria-hidden="true" />
                              <span>
                                Mentor contact stays hidden until accepted
                              </span>
                            </span>
                          )}

                          {requestStatus !== 'none' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateMentorRequest(mentor.id, 'none')
                              }
                              className="glass-input inline-flex items-center gap-1 rounded-[6px] px-3 py-1.5 text-sm font-medium text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                              <span>
                                {requestStatus === 'requested'
                                  ? 'Withdraw'
                                  : 'End mentoring'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              }
            )}
          </ul>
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
    </div>
  );
}
