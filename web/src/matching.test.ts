import { expect, test } from "vitest";
import { matchKeywordsWithSkills } from "./matching";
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
