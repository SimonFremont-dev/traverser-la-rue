import { expect, test } from "vitest";
import {
  computeExperienceScore,
  computeMatchPercentage,
  matchKeywordsWithSkills,
} from "./matching";
import type { DbSkill } from "./types";

const dbSkills: DbSkill[] = [
  { name: "Go" },
  { name: "Kubernetes" },
  { name: "Docker" },
];

test("matches keywords contained in a skill name", () => {
  const { matched, unmatched } = matchKeywordsWithSkills(
    ["golang", "docker"],
    dbSkills,
  );
  expect(matched).toEqual(["golang", "docker"]);
  expect(unmatched).toEqual([]);
});

test("unmatched keywords are returned when no skill matches", () => {
  const { matched, unmatched } = matchKeywordsWithSkills(
    ["Go", "COBOL"],
    dbSkills,
  );
  expect(matched).toEqual(["Go"]);
  expect(unmatched).toEqual(["COBOL"]);
});

test("empty database matches nothing", () => {
  const { matched, unmatched } = matchKeywordsWithSkills(["Go"], []);
  expect(matched).toEqual([]);
  expect(unmatched).toEqual(["Go"]);
});

// --- computeMatchPercentage ---

test("computeMatchPercentage returns 0 when totalActive is 0", () => {
  expect(computeMatchPercentage([], 0)).toBe(0);
});

test("computeMatchPercentage returns 50 for 2 matched of 4", () => {
  expect(computeMatchPercentage(["a", "b"], 4)).toBe(50);
});

test("computeMatchPercentage returns 100 for full match", () => {
  expect(computeMatchPercentage(["a", "b", "c", "d"], 4)).toBe(100);
});

test("computeMatchPercentage returns 0 when nothing matched", () => {
  expect(computeMatchPercentage([], 5)).toBe(0);
});

test("computeMatchPercentage rounds to nearest integer", () => {
  // 2/3 = 66.67 → 67
  expect(computeMatchPercentage(["a", "b"], 3)).toBe(67);
});

// --- computeExperienceScore ---

test("computeExperienceScore returns 0 when no active keywords", () => {
  expect(computeExperienceScore(["React"], [])).toBe(0);
});

test("computeExperienceScore returns 0 when experience has no skills", () => {
  expect(computeExperienceScore([], ["react"])).toBe(0);
});

test("computeExperienceScore matches bidirectional substring", () => {
  // "react" matches "React" (case-insensitive), "typescript" matches "TypeScript"
  // 2 of 3 = 67%
  expect(
    computeExperienceScore(
      ["React", "TypeScript"],
      ["react", "typescript", "docker"],
    ),
  ).toBe(67);
});

test("computeExperienceScore returns 100 when all keywords covered", () => {
  expect(
    computeExperienceScore(["Go", "Docker"], ["go", "docker"]),
  ).toBe(100);
});

test("computeExperienceScore returns 0 when no keywords match", () => {
  expect(computeExperienceScore(["Python"], ["go", "docker"])).toBe(0);
});
