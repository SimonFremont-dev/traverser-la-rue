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
