import type { CloudTeam, TeamSkillMatch } from '../types';

function normalize(skill: string): string {
  return skill.trim().toLowerCase();
}

export function computeTeamSkillMatch(
  studentSkills: string[],
  requiredSkills: string[]
): TeamSkillMatch {
  const cleanRequired = Array.from(
    new Map(
      requiredSkills
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => [normalize(s), s])
    ).values()
  );

  if (cleanRequired.length === 0) {
    return {
      percentage: 100,
      matchedSkills: [],
      missingSkills: [],
    };
  }

  const ownedSet = new Set(studentSkills.map(normalize).filter(Boolean));
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of cleanRequired) {
    if (ownedSet.has(normalize(req))) {
      matchedSkills.push(req);
    } else {
      missingSkills.push(req);
    }
  }

  const percentage = Math.round(
    (matchedSkills.length / cleanRequired.length) * 100
  );

  return {
    percentage,
    matchedSkills,
    missingSkills,
  };
}

export function rankCloudTeams(
  teams: CloudTeam[],
  studentSkills: string[]
): { team: CloudTeam; match: TeamSkillMatch }[] {
  return teams
    .map((team) => ({
      team,
      match: computeTeamSkillMatch(studentSkills, team.requiredSkills),
    }))
    .sort((a, b) => {
      if (b.match.percentage !== a.match.percentage) {
        return b.match.percentage - a.match.percentage;
      }
      if (b.match.matchedSkills.length !== a.match.matchedSkills.length) {
        return b.match.matchedSkills.length - a.match.matchedSkills.length;
      }
      const openA = a.team.maxSize - a.team.memberCount;
      const openB = b.team.maxSize - b.team.memberCount;
      return openB - openA;
    });
}
