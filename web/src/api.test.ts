import { afterEach, expect, test, vi } from "vitest";
import { api } from "./api";

function mockFetchOnce(payload: unknown, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 500,
    statusText: ok ? "OK" : "Server Error",
    json: async () => payload,
    text: async () => JSON.stringify(payload),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("listProfiles GETs /api/profiles", async () => {
  const fetchMock = mockFetchOnce([{ id: 1, name: "Jane", email: "j@x.io" }]);
  const profiles = await api.listProfiles();
  expect(fetchMock).toHaveBeenCalledWith("/api/profiles", undefined);
  expect(profiles).toHaveLength(1);
  expect(profiles[0].name).toBe("Jane");
});

test("createProfile POSTs to /api/profiles with JSON body", async () => {
  const fetchMock = mockFetchOnce({ id: 2, name: "John", email: "j@x.io" });
  await api.createProfile({
    name: "John",
    family_name: "Doe",
    email: "j@x.io",
  });
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/profiles");
  expect(init.method).toBe("POST");
  expect(JSON.parse(String(init.body))).toEqual({
    name: "John",
    family_name: "Doe",
    email: "j@x.io",
  });
});

test("getProfile GETs /api/profiles/{id}", async () => {
  const fetchMock = mockFetchOnce({ id: 7 });
  await api.getProfile(7);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/profiles/7");
});

test("updateProfile PUTs to /api/profiles/{id}", async () => {
  const fetchMock = mockFetchOnce({ id: 7, name: "New" });
  await api.updateProfile(7, { name: "New" });
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/profiles/7");
  expect(init.method).toBe("PUT");
  expect(JSON.parse(String(init.body))).toEqual({ name: "New" });
});

test("experience CRUD hits /api/profiles/{id}/experiences", async () => {
  const fetchMock = mockFetchOnce({ id: 1 });
  await api.createExperience(3, { position: "Dev", company: "Acme" });
  let [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/experiences");
  expect(init.method).toBe("POST");

  await api.updateExperience(3, 9, { position: "Senior Dev" });
  [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/experiences/9");
  expect(init.method).toBe("PUT");

  await api.deleteExperience(3, 9);
  [url, init] = fetchMock.mock.calls[2] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/experiences/9");
  expect(init.method).toBe("DELETE");
});

test("education CRUD hits /api/profiles/{id}/education", async () => {
  const fetchMock = mockFetchOnce({ id: 1 });
  await api.createEducation(3, { institution: "MIT", degree: "MSc" });
  expect(fetchMock.mock.calls[0][0]).toBe("/api/profiles/3/education");
  await api.deleteEducation(3, 4);
  const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/education/4");
  expect(init.method).toBe("DELETE");
});

test("project CRUD hits /api/profiles/{id}/projects", async () => {
  const fetchMock = mockFetchOnce({ id: 1 });
  await api.createProject(3, { name: "Site" });
  expect(fetchMock.mock.calls[0][0]).toBe("/api/profiles/3/projects");
  await api.deleteProject(3, 8);
  const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/projects/8");
  expect(init.method).toBe("DELETE");
});

test("skill linking POST/DELETE on each entity type", async () => {
  const fetchMock = mockFetchOnce({ id: 1 });
  await api.linkExperienceSkill(3, 5, { skill_name: "Go" });
  let [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/experiences/5/skills");
  expect(init.method).toBe("POST");

  await api.unlinkExperienceSkill(3, 5, 11);
  [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/experiences/5/skills/11");
  expect(init.method).toBe("DELETE");

  await api.linkEducationSkill(3, 6, { skill_name: "Math" });
  expect(fetchMock.mock.calls[2][0]).toBe("/api/profiles/3/education/6/skills");

  await api.unlinkProjectSkill(3, 7, 12);
  [url, init] = fetchMock.mock.calls[3] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/projects/7/skills/12");
  expect(init.method).toBe("DELETE");
});

test("custom skills GET/POST/DELETE /api/profiles/{id}/custom-skills", async () => {
  const fetchMock = mockFetchOnce([]);
  await api.listCustomSkills(3);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/profiles/3/custom-skills");

  await api.createCustomSkill(3, { name: "Rust" });
  let [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/custom-skills");
  expect(init.method).toBe("POST");
  expect(JSON.parse(String(init.body))).toEqual({ name: "Rust" });

  await api.deleteCustomSkill(3, 2);
  [url, init] = fetchMock.mock.calls[2] as [string, RequestInit];
  expect(url).toBe("/api/profiles/3/custom-skills/2");
  expect(init.method).toBe("DELETE");
});

test("listSkills GETs /api/skills", async () => {
  const fetchMock = mockFetchOnce({ skills: [{ name: "Go" }] });
  const skills = await api.listSkills();
  expect(fetchMock.mock.calls[0][0]).toBe("/api/skills");
  expect(skills[0].name).toBe("Go");
});

test("extractKeywords POSTs /api/extract-keywords and unwraps keywords", async () => {
  const fetchMock = mockFetchOnce({ keywords: ["go", "docker"] });
  const keywords = await api.extractKeywords("we use go and docker");
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/extract-keywords");
  expect(init.method).toBe("POST");
  expect(keywords).toEqual(["go", "docker"]);
});

test("fetchUrl GETs /api/fetch-url with encoded url", async () => {
  const fetchMock = mockFetchOnce({ content: "job text" });
  const content = await api.fetchUrl("https://example.com/job?a=1&b=2");
  expect(fetchMock.mock.calls[0][0]).toBe(
    "/api/fetch-url?url=" +
      encodeURIComponent("https://example.com/job?a=1&b=2"),
  );
  expect(content).toBe("job text");
});

test("match POSTs /api/match with profile id and keywords", async () => {
  const fetchMock = mockFetchOnce({ matched: ["go"], unmatched: ["cobol"] });
  const result = await api.match({
    profile_id: 3,
    keywords: ["go", "cobol"],
  });
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/match");
  expect(init.method).toBe("POST");
  expect(JSON.parse(String(init.body))).toEqual({
    profile_id: 3,
    keywords: ["go", "cobol"],
  });
  expect(result.matched).toEqual(["go"]);
  expect(result.unmatched).toEqual(["cobol"]);
});

test("exportResume POSTs /api/export", async () => {
  const fetchMock = mockFetchOnce({ sections: {} });
  await api.exportResume({ profile_id: 3 });
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/export");
  expect(init.method).toBe("POST");
});

test("DELETE with 204 No Content resolves without parsing an empty body", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      statusText: "No Content",
      json: async () => {
        throw new SyntaxError(
          "JSON.parse: unexpected end of data at line 1 column 1 of the JSON data",
        );
      },
      text: async () => "",
    }),
  );
  await expect(api.deleteExperience(3, 9)).resolves.toBeUndefined();
});

test("throws an Error with server message when response is not ok", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      text: async () => "invalid profile",
      json: async () => ({}),
    }),
  );
  await expect(api.listProfiles()).rejects.toThrow("invalid profile");
});

// ---- resume generation ----

test("listTemplates GETs /api/templates and unwraps the wrapper", async () => {
  const fetchMock = mockFetchOnce({
    templates: [
      { id: 1, name: "CV", format: "docx", file_path: "x", tag_count: 9 },
    ],
  });
  const templates = await api.listTemplates();
  expect(fetchMock).toHaveBeenCalledWith("/api/templates", undefined);
  expect(templates).toHaveLength(1);
  expect(templates[0].tag_count).toBe(9);
});

test("uploadTemplate POSTs multipart form", async () => {
  const fetchMock = mockFetchOnce({ id: 3, name: "CV", format: "docx" });
  const file = new File(["PK\x03\x04"], "cv.docx");
  await api.uploadTemplate("CV", file);
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/templates");
  expect(init.method).toBe("POST");
  expect(init.body).toBeInstanceOf(FormData);
});

test("generateResume POSTs JSON and returns a blob", async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    blob: async () => new Blob(["docx-bytes"]),
    text: async () => "",
  });
  vi.stubGlobal("fetch", fetchMock);
  const blob = await api.generateResume({
    profile_id: 1,
    template_id: 2,
    format: "docx",
  });
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/resume/generate");
  expect(JSON.parse(String(init.body))).toEqual({
    profile_id: 1,
    template_id: 2,
    format: "docx",
  });
  expect(blob).toBeInstanceOf(Blob);
  expect(blob.size).toBe(10);
});

test("listResumes GETs /api/resumes?profile_id=", async () => {
  const fetchMock = mockFetchOnce([{ id: 9, profile_id: 1, format: "docx" }]);
  const resumes = await api.listResumes(1);
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/resumes?profile_id=1",
    undefined,
  );
  expect(resumes[0].format).toBe("docx");
});

test("generateResume throws on HTTP error", async () => {
  mockFetchOnce("boom", false);
  await expect(
    api.generateResume({ profile_id: 1, format: "html" }),
  ).rejects.toThrow();
});
