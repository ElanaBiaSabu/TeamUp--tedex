import { DAYS, PERIODS, makeSlotKey } from '../data/sampleData';
import type {
  BeginnerStarterProject,
  MatchScoreBreakdown,
  ProjectNeed,
  RankedBeginnerPeer,
  RankedMatch,
  RankedMentor,
  RequestStatus,
  SkillLevel,
  SlotKey,
  StudentProfile,
  TeamAnalysis,
  TeamHeatmapSlot,
} from '../types';

const LEVEL_WEIGHT: Record<SkillLevel, number> = {
  Advanced: 1.0,
  Intermediate: 0.85,
  Beginner: 0.65,
};

const LEARNING_CREDIT = 0.45;
const ENDORSEMENT_CAP = 10;

function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function scoreStudentMatch(
  student: StudentProfile,
  need: ProjectNeed,
  fallbackSlots: SlotKey[]
): MatchScoreBreakdown {
  const required = need.skillsNeeded;
  const matchedSkills: string[] = [];
  const learningCreditSkills: string[] = [];
  const missingSkills: string[] = [];

  let skillScore = 50;

  if (required.length > 0) {
    let totalCredit = 0;

    for (const reqSkill of required) {
      const normalizedReq = normalizeSkill(reqSkill);
      const owned = student.skills.find(
        (s) => normalizeSkill(s.name) === normalizedReq
      );

      if (owned) {
        totalCredit += LEVEL_WEIGHT[owned.level];
        matchedSkills.push(reqSkill);
      } else if (
        need.beginnerFriendly &&
        student.wantsToLearn.some((w) => normalizeSkill(w) === normalizedReq)
      ) {
        totalCredit += LEARNING_CREDIT;
        learningCreditSkills.push(reqSkill);
      } else {
        missingSkills.push(reqSkill);
      }
    }

    skillScore = Math.min(50, Math.round((totalCredit / required.length) * 50));
  }

  const targetSlots =
    need.preferredSlots.length > 0 ? need.preferredSlots : fallbackSlots;

  const studentSlotSet = new Set(student.freeSlots);
  const sharedSlots = targetSlots.filter((slot) => studentSlotSet.has(slot));

  let scheduleScore = 0;
  if (targetSlots.length > 0) {
    scheduleScore = Math.min(
      30,
      Math.round((sharedSlots.length / targetSlots.length) * 30)
    );
  }

  const normalizedEndorsements = Math.min(
    ENDORSEMENT_CAP,
    Math.max(0, student.endorsements)
  );
  const endorsementScore = Math.round(
    (normalizedEndorsements / ENDORSEMENT_CAP) * 20
  );

  const total = Math.min(100, skillScore + scheduleScore + endorsementScore);

  return {
    total,
    skillScore,
    scheduleScore,
    endorsementScore,
    matchedSkills,
    learningCreditSkills,
    missingSkills,
    sharedSlots,
    targetSlotCount: targetSlots.length,
  };
}

export function rankStudentsForNeed(
  students: StudentProfile[],
  need: ProjectNeed,
  creatorSlots: SlotKey[],
  requestsForNeed: Record<string, RequestStatus>
): RankedMatch[] {
  return students
    .map((student) => ({
      student,
      breakdown: scoreStudentMatch(student, need, creatorSlots),
      requestStatus: requestsForNeed[student.id] ?? 'none',
    }))
    .sort((a, b) => {
      if (b.breakdown.total !== a.breakdown.total) {
        return b.breakdown.total - a.breakdown.total;
      }
      return b.student.endorsements - a.student.endorsements;
    });
}

export function rankMentorsForUser(
  students: StudentProfile[],
  userProfile: StudentProfile,
  mentorRequests: Record<string, RequestStatus>
): RankedMentor[] {
  const learnGoalSet = new Set(
    userProfile.wantsToLearn.map((s) => normalizeSkill(s))
  );
  const userSlotSet = new Set(userProfile.freeSlots);

  return students
    .filter((s) => s.isMentor)
    .map((mentor) => {
      const teachable = mentor.skills.filter(
        (sk) => sk.level === 'Advanced' || sk.level === 'Intermediate'
      );
      const teachableTopics = teachable.map((sk) => sk.name);

      const matchingLearnGoals = teachableTopics.filter((topic) =>
        learnGoalSet.has(normalizeSkill(topic))
      );

      const topicScore =
        learnGoalSet.size > 0
          ? Math.round((matchingLearnGoals.length / learnGoalSet.size) * 55)
          : Math.min(55, teachableTopics.length * 15);

      const sharedSlots = mentor.freeSlots.filter((slot) =>
        userSlotSet.has(slot)
      );
      const slotScore =
        userProfile.freeSlots.length > 0
          ? Math.min(
              30,
              Math.round((sharedSlots.length / userProfile.freeSlots.length) * 30)
            )
          : 15;

      const endorsementScore = Math.round(
        (Math.min(ENDORSEMENT_CAP, mentor.endorsements) / ENDORSEMENT_CAP) * 15
      );

      return {
        mentor,
        score: Math.min(100, topicScore + slotScore + endorsementScore),
        teachableTopics,
        matchingLearnGoals,
        sharedSlots,
        requestStatus: mentorRequests[mentor.id] ?? 'none',
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.mentor.endorsements - a.mentor.endorsements;
    });
}

export function rankBeginnerPeers(
  students: StudentProfile[],
  userProfile: StudentProfile,
  starterProject: BeginnerStarterProject,
  podRequests: Record<string, RequestStatus>
): RankedBeginnerPeer[] {
  const userLearnSet = new Set(
    userProfile.wantsToLearn.map((s) => normalizeSkill(s))
  );
  const starterSkillSet = new Set(
    starterProject.skillsPracticed.map((s) => normalizeSkill(s))
  );
  const userSlotSet = new Set(userProfile.freeSlots);

  return students
    .filter((s) => {
      if (!s.openToTeams) return false;
      const advancedCount = s.skills.filter(
        (sk) => sk.level === 'Advanced'
      ).length;
      return Boolean(s.seekingBeginnerPod) || advancedCount <= 1;
    })
    .map((peer) => {
      const sharedLearningGoals = peer.wantsToLearn.filter((w) =>
        userLearnSet.has(normalizeSkill(w))
      );

      const peerInterestedOrKnown = [
        ...peer.wantsToLearn,
        ...peer.skills.map((sk) => sk.name),
      ];
      const starterOverlapSkills = Array.from(
        new Set(
          peerInterestedOrKnown.filter((name) =>
            starterSkillSet.has(normalizeSkill(name))
          )
        )
      );

      const learningFit =
        userLearnSet.size > 0
          ? Math.min(
              35,
              Math.round((sharedLearningGoals.length / userLearnSet.size) * 35)
            )
          : 15;

      const starterFit =
        starterSkillSet.size > 0
          ? Math.min(
              25,
              Math.round(
                (starterOverlapSkills.length / starterSkillSet.size) * 25
              )
            )
          : 15;

      const sharedSlots = peer.freeSlots.filter((slot) =>
        userSlotSet.has(slot)
      );
      const slotScore =
        userProfile.freeSlots.length > 0
          ? Math.min(
              40,
              Math.round((sharedSlots.length / userProfile.freeSlots.length) * 40)
            )
          : 20;

      return {
        peer,
        score: Math.min(100, learningFit + starterFit + slotScore),
        sharedLearningGoals,
        starterOverlapSkills,
        sharedSlots,
        requestStatus: podRequests[peer.id] ?? 'none',
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.sharedSlots.length - a.sharedSlots.length;
    });
}

export function analyzeTeam(
  need: ProjectNeed,
  userProfile: StudentProfile,
  allStudents: StudentProfile[],
  requestsForNeed: Record<string, RequestStatus>
): TeamAnalysis {
  const acceptedMembers = allStudents.filter(
    (student) => requestsForNeed[student.id] === 'accepted'
  );
  const members: StudentProfile[] = [userProfile, ...acceptedMembers];

  const coveredSkills: string[] = [];
  const missingSkills: string[] = [];
  const skillCoverage: TeamAnalysis['skillCoverage'] = [];
  for (const req of need.skillsNeeded) {
    const normReq = normalizeSkill(req);
    const coveredBy: { name: string; level: SkillLevel }[] = [];
    for (const member of members) {
      const match = member.skills.find(
        (sk) => normalizeSkill(sk.name) === normReq
      );
      if (match) {
        coveredBy.push({ name: member.name, level: match.level });
      }
    }
    skillCoverage.push({ skill: req, coveredBy });
    if (coveredBy.length > 0) {
      coveredSkills.push(req);
    } else {
      missingSkills.push(req);
    }
  }

  const preferredSet = new Set(need.preferredSlots);
  const heatmap: TeamHeatmapSlot[] = [];

  for (const period of PERIODS) {
    for (const day of DAYS) {
      const slot = makeSlotKey(day, period);
      const availableMemberNames = members
        .filter((m) => m.freeSlots.includes(slot))
        .map((m) => m.name);

      heatmap.push({
        slot,
        day,
        period,
        freeCount: availableMemberNames.length,
        totalMembers: members.length,
        isPreferredByNeed: preferredSet.has(slot),
        availableMemberNames,
      });
    }
  }

  const sortedByAvailability = [...heatmap].sort((a, b) => {
    if (b.freeCount !== a.freeCount) {
      return b.freeCount - a.freeCount;
    }
    if (a.isPreferredByNeed !== b.isPreferredByNeed) {
      return a.isPreferredByNeed ? -1 : 1;
    }
    return 0;
  });

  const bestSlot =
    sortedByAvailability.length > 0 && sortedByAvailability[0].freeCount > 0
      ? sortedByAvailability[0]
      : null;

  return {
    members,
    isFull: members.length >= need.teamSize,
    coveredSkills,
    missingSkills,
    skillCoverage,
    heatmap,
    bestSlot,
  };
}
