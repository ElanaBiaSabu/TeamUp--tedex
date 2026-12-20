export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening';

export type SlotKey = `${DayOfWeek}-${TimeOfDay}`;

export type EventTag =
  | 'SIH'
  | 'GSSoC'
  | 'Course project'
  | 'Club build'
  | 'TEDx event';

export type RequestStatus = 'none' | 'requested' | 'accepted' | 'rejected';

export type PageId =
  | 'home'
  | 'profile'
  | 'post-need'
  | 'find-teams'
  | 'my-teams'
  | 'matches'
  | 'beginners'
  | 'team'
  | 'privacy'
  | 'terms';

export interface StudentSkill {
  name: string;
  level: SkillLevel;
}

export interface StudentCertificate {
  title: string;
  issuer: string;
  year: string;
  credentialId?: string;
  skillsCovered?: string[];
  fileName?: string;
  fileDataUrl?: string;
  isPrivate?: boolean;
}

export interface SkillProofDemoStep {
  timestamp: string;
  label: string;
  summary: string;
}

export interface SkillProof {
  title: string;
  detail: string;
  type: 'Project' | 'Repo' | 'Workshop' | 'Competition';
  repoUrl?: string;
  demoVideoUrl?: string;
  demoDuration?: string;
  techStack?: string[];
  screenshotUrl?: string;
  demoSteps?: SkillProofDemoStep[];
  isPrivate?: boolean;
}

export interface PeerEndorsementNote {
  from: string;
  skill: string;
  note: string;
  verified?: boolean;
  verifierRole?: string;
  verifiedVia?: string;
  date?: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  year: string;
  branch: string;
  contact: string;
  bio: string;
  skills: StudentSkill[];
  wantsToLearn: string[];
  freeSlots: SlotKey[];
  openToTeams: boolean;
  endorsements: number;
  certificates?: StudentCertificate[];
  skillProofs?: SkillProof[];
  endorsementNotes?: PeerEndorsementNote[];
  isSample: boolean;
  isMentor?: boolean;
  mentorFocus?: string;
  seekingBeginnerPod?: boolean;
  isVerifiedCampus?: boolean;
  verifiedEmail?: string;
  verifierBadge?: string;
  githubUrl?: string;
  linkedinUrl?: string;
}

export interface ProjectNeed {
  id: string;
  projectName: string;
  eventTag: EventTag;
  skillsNeeded: string[];
  teamSize: number;
  preferredSlots: SlotKey[];
  beginnerFriendly: boolean;
  description: string;
  createdAt: string;
  starterProjectId?: string;
}

export interface BeginnerStarterProject {
  id: string;
  title: string;
  eventTag: EventTag;
  summary: string;
  skillsPracticed: string[];
  suggestedTeamSize: number;
  milestones: string[];
}

export interface MatchScoreBreakdown {
  total: number;
  skillScore: number;
  scheduleScore: number;
  endorsementScore: number;
  matchedSkills: string[];
  learningCreditSkills: string[];
  missingSkills: string[];
  sharedSlots: SlotKey[];
  targetSlotCount: number;
}

export interface RankedMatch {
  student: StudentProfile;
  breakdown: MatchScoreBreakdown;
  requestStatus: RequestStatus;
}

export interface RankedMentor {
  mentor: StudentProfile;
  score: number;
  teachableTopics: string[];
  matchingLearnGoals: string[];
  sharedSlots: SlotKey[];
  requestStatus: RequestStatus;
}

export interface RankedBeginnerPeer {
  peer: StudentProfile;
  score: number;
  sharedLearningGoals: string[];
  starterOverlapSkills: string[];
  sharedSlots: SlotKey[];
  requestStatus: RequestStatus;
}

export interface TeamHeatmapSlot {
  slot: SlotKey;
  day: DayOfWeek;
  period: TimeOfDay;
  freeCount: number;
  totalMembers: number;
  isPreferredByNeed: boolean;
  availableMemberNames: string[];
}

export interface TeamSkillCoverage {
  skill: string;
  coveredBy: { name: string; level: SkillLevel }[];
}

export interface TeamAnalysis {
  members: StudentProfile[];
  isFull: boolean;
  coveredSkills: string[];
  missingSkills: string[];
  skillCoverage: TeamSkillCoverage[];
  heatmap: TeamHeatmapSlot[];
  bestSlot: TeamHeatmapSlot | null;
}

export interface AppPersistedState {
  userProfile: StudentProfile;
  needs: ProjectNeed[];
  activeNeedId: string;
  requestsByNeed: Record<string, Record<string, RequestStatus>>;
  endorsedIds: string[];
  endorsementNotesByStudent?: Record<string, PeerEndorsementNote[]>;
  mentorRequests: Record<string, RequestStatus>;
  podRequests: Record<string, RequestStatus>;
  activeStarterProjectId: string;
}

export interface CloudUserProfile {
  uid: string;
  name: string;
  email: string;
  college: string;
  department: string;
  semester: string;
  skills: string[];
  wantsToLearn: string[];
  bio: string;
  contact: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CloudTeam {
  id: string;
  teamName: string;
  eventName: string;
  description: string;
  requiredSkills: string[];
  maxSize: number;
  memberCount: number;
  memberIds: string[];
  leaderUid: string;
  leaderName: string;
  leaderCollege: string;
  status: 'open' | 'full';
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CloudTeamMember {
  uid: string;
  name: string;
  college: string;
  department: string;
  semester: string;
  skills: string[];
  role: 'leader' | 'member';
  joinedAt?: unknown;
}

export type JoinRequestStatus = 'pending' | 'accepted' | 'rejected';

export interface CloudJoinRequest {
  id: string;
  teamId: string;
  teamName: string;
  eventName: string;
  leaderUid: string;
  applicantUid: string;
  applicantName: string;
  applicantCollege: string;
  applicantDepartment: string;
  applicantSemester: string;
  applicantSkills: string[];
  message: string;
  status: JoinRequestStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeamSkillMatch {
  percentage: number;
  matchedSkills: string[];
  missingSkills: string[];
}
