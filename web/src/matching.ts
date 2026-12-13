import type { DbSkill } from "./types";

export function matchKeywordsWithSkills(
  keywords: string[],
  dbSkills: DbSkill[],
): { matched: string[]; unmatched: string[] } {
  if (dbSkills.length === 0) {
    return { matched: [], unmatched: keywords };
  }
  const skillNames = dbSkills.map((skill) => skill.name.toLowerCase());
  const matched: string[] = [];
  const unmatched: string[] = [];
  for (const keyword of keywords) {
    const keywordLower = keyword.toLowerCase();
    if (
      skillNames.some(
        (name) => name.includes(keywordLower) || keywordLower.includes(name),
      )
    ) {
      matched.push(keyword);
    } else {
      unmatched.push(keyword);
    }
  }
  return { matched, unmatched };
}

/**
 * Compute the global match percentage: matched keywords as a fraction of
 * total active keywords, rounded to the nearest integer.
 */
export function computeMatchPercentage(
  matched: string[],
  totalActive: number,
): number {
  if (totalActive === 0) {
    return 0;
  }
  return Math.round((matched.length / totalActive) * 100);
}

/**
 * Compute what fraction of the active offer keywords are covered by a given
 * set of skill names linked to an experience. Uses the same bidirectional
 * substring matching as matchKeywordsWithSkills.
 */
export function computeExperienceScore(
  experienceSkills: string[],
  activeKeywords: string[],
): number {
  if (activeKeywords.length === 0) {
    return 0;
  }
  const skillNames = experienceSkills.map((s) => s.toLowerCase());
  const matchedCount = activeKeywords.filter((keyword) => {
    const keywordLower = keyword.toLowerCase();
    return skillNames.some(
      (name) => name.includes(keywordLower) || keywordLower.includes(name),
    );
  }).length;
  return Math.round((matchedCount / activeKeywords.length) * 100);
}
