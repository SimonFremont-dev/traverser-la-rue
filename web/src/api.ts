import type {
  CreateCustomSkillRequest,
  GenerateResumeRequest,
  CreateEducationRequest,
  CreateExperienceRequest,
  CreateProfileRequest,
  CreateProjectRequest,
  CustomSkill,
  DbSkill,
  Education,
  EntityKind,
  ExportRequest,
  ExportResult,
  Experience,
  LinkSkillRequest,
  MatchRequest,
  MatchResult,
  Profile,
  Project,
  Resume,
  Template,
  UpdateEducationRequest,
  UpdateExperienceRequest,
  UpdateProfileRequest,
  UpdateProjectRequest,
} from "./types";

const API_BASE = "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}: ${response.statusText}`);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

const jsonInit = (body: unknown, method = "POST"): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const deleteInit: RequestInit = { method: "DELETE" };

/** Accepts either a bare array or a `{ [key]: [...] }` wrapper. */
function unwrapArray<T>(data: unknown, key: string): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }
  if (
    data &&
    typeof data === "object" &&
    Array.isArray((data as Record<string, unknown>)[key])
  ) {
    return (data as Record<string, T[]>)[key];
  }
  return [];
}

const ENTITY_PATH: Record<EntityKind, string> = {
  experience: "experiences",
  education: "education",
  project: "projects",
};

export const api = {
  // ---- profiles (legacy, multi-profile) ----
  listProfiles: () => request<Profile[]>("/profiles"),

  createProfile: (body: CreateProfileRequest) =>
    request<Profile>("/profiles", jsonInit(body)),

  getProfile: (id: number) => request<Profile>(`/profiles/${id}`),

  updateProfile: (id: number, body: UpdateProfileRequest) =>
    request<Profile>(`/profiles/${id}`, jsonInit(body, "PUT")),

  // ---- single profile (no ID in path) ----
  getSingleProfile: () => request<Profile>("/profile"),

  createSingleProfile: (body: CreateProfileRequest) =>
    request<Profile>("/profile", jsonInit(body)),

  updateSingleProfile: (body: UpdateProfileRequest) =>
    request<Profile>("/profile", jsonInit(body, "PUT")),

  // ---- experiences ----
  listExperiences: (profileId: number) =>
    request<Experience[]>(`/profiles/${profileId}/experiences`),

  createExperience: (profileId: number, body: CreateExperienceRequest) =>
    request<Experience>(`/profiles/${profileId}/experiences`, jsonInit(body)),

  updateExperience: (
    profileId: number,
    id: number,
    body: UpdateExperienceRequest,
  ) =>
    request<Experience>(
      `/profiles/${profileId}/experiences/${id}`,
      jsonInit(body, "PUT"),
    ),

  deleteExperience: (profileId: number, id: number) =>
    request<void>(`/profiles/${profileId}/experiences/${id}`, deleteInit),

  // ---- education ----
  listEducation: (profileId: number) =>
    request<Education[]>(`/profiles/${profileId}/education`),

  createEducation: (profileId: number, body: CreateEducationRequest) =>
    request<Education>(`/profiles/${profileId}/education`, jsonInit(body)),

  updateEducation: (
    profileId: number,
    id: number,
    body: UpdateEducationRequest,
  ) =>
    request<Education>(
      `/profiles/${profileId}/education/${id}`,
      jsonInit(body, "PUT"),
    ),

  deleteEducation: (profileId: number, id: number) =>
    request<void>(`/profiles/${profileId}/education/${id}`, deleteInit),

  // ---- projects ----
  listProjects: (profileId: number) =>
    request<Project[]>(`/profiles/${profileId}/projects`),

  createProject: (profileId: number, body: CreateProjectRequest) =>
    request<Project>(`/profiles/${profileId}/projects`, jsonInit(body)),

  updateProject: (profileId: number, id: number, body: UpdateProjectRequest) =>
    request<Project>(
      `/profiles/${profileId}/projects/${id}`,
      jsonInit(body, "PUT"),
    ),

  deleteProject: (profileId: number, id: number) =>
    request<void>(`/profiles/${profileId}/projects/${id}`, deleteInit),

  // ---- skill linking on each entity type ----
  linkExperienceSkill: (
    profileId: number,
    experienceId: number,
    body: LinkSkillRequest,
  ) =>
    request<unknown>(
      `/profiles/${profileId}/experiences/${experienceId}/skills`,
      jsonInit(body),
    ),

  unlinkExperienceSkill: (
    profileId: number,
    experienceId: number,
    skillId: number,
    source?: string,
  ) =>
    request<void>(
      `/profiles/${profileId}/experiences/${experienceId}/skills/${skillId}${source ? `?source=${source}` : ""}`,
      deleteInit,
    ),

  linkEducationSkill: (
    profileId: number,
    educationId: number,
    body: LinkSkillRequest,
  ) =>
    request<unknown>(
      `/profiles/${profileId}/education/${educationId}/skills`,
      jsonInit(body),
    ),

  unlinkEducationSkill: (
    profileId: number,
    educationId: number,
    skillId: number,
    source?: string,
  ) =>
    request<void>(
      `/profiles/${profileId}/education/${educationId}/skills/${skillId}${source ? `?source=${source}` : ""}`,
      deleteInit,
    ),

  linkProjectSkill: (
    profileId: number,
    projectId: number,
    body: LinkSkillRequest,
  ) =>
    request<unknown>(
      `/profiles/${profileId}/projects/${projectId}/skills`,
      jsonInit(body),
    ),

  unlinkProjectSkill: (
    profileId: number,
    projectId: number,
    skillId: number,
    source?: string,
  ) =>
    request<void>(
      `/profiles/${profileId}/projects/${projectId}/skills/${skillId}${source ? `?source=${source}` : ""}`,
      deleteInit,
    ),

  // ---- custom skills (SQLite) ----
  listCustomSkills: async (profileId: number): Promise<CustomSkill[]> => {
    const data = await request<unknown>(`/profiles/${profileId}/custom-skills`);
    return unwrapArray<CustomSkill>(data, "custom_skills");
  },

  createCustomSkill: (profileId: number, body: CreateCustomSkillRequest) =>
    request<CustomSkill>(
      `/profiles/${profileId}/custom-skills`,
      jsonInit(body),
    ),

  deleteCustomSkill: (profileId: number, id: number) =>
    request<void>(`/profiles/${profileId}/custom-skills/${id}`, deleteInit),

  // ---- skills dictionary (PostgreSQL) ----
  listSkills: async (): Promise<DbSkill[]> => {
    const response = await fetch(`${API_BASE}/skills`);
    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        text || `HTTP ${response.status}: ${response.statusText}`,
      );
    }
    return unwrapArray<DbSkill>(await response.json(), "skills");
  },

  // ---- job offer processing ----
  extractKeywords: async (
    text: string,
    profileId?: number,
  ): Promise<string[]> => {
    const data = await request<{ keywords?: string[] }>(
      "/extract-keywords",
      jsonInit(
        profileId !== undefined ? { text, profile_id: profileId } : { text },
      ),
    );
    return data.keywords ?? [];
  },

  fetchUrl: async (url: string): Promise<string> => {
    const response = await fetch(
      `/api/fetch-url?url=${encodeURIComponent(url)}`,
    );
    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        text || `HTTP ${response.status}: ${response.statusText}`,
      );
    }
    const data = (await response.json()) as {
      content?: string;
      error?: string;
    };
    if (data.error) {
      throw new Error(data.error);
    }
    if (!data.content?.trim()) {
      throw new Error("No content received from URL");
    }
    return data.content;
  },

  // ---- matching & export ----
  match: (body: MatchRequest) => request<MatchResult>("/match", jsonInit(body)),

  exportResume: (body: ExportRequest) =>
    request<ExportResult>("/export", jsonInit(body)),

  // ---- resume generation ----
  listTemplates: async (): Promise<Template[]> => {
    const data = await request<unknown>("/templates");
    return unwrapArray<Template>(data, "templates");
  },

  uploadTemplate: async (name: string, file: File): Promise<Template> => {
    const form = new FormData();
    form.append("name", name);
    form.append("file", file);
    const response = await fetch(`${API_BASE}/templates`, {
      method: "POST",
      body: form,
    });
    if (!response.ok) {
      throw new Error(await response.text());
    }
    return (await response.json()) as Template;
  },

  deleteTemplate: (id: number) => request<void>(`/templates/${id}`, deleteInit),

  uploadProfilePicture: async (file: File): Promise<{ url: string }> => {
    const form = new FormData();
    form.append("picture", file);
    const response = await fetch(`${API_BASE}/profile/picture`, {
      method: "POST",
      body: form,
    });
    if (!response.ok) {
      throw new Error(await response.text());
    }
    return (await response.json()) as { url: string };
  },

  profilePictureUrl: () => `${API_BASE}/profile/picture`,

  generateResume: async (body: GenerateResumeRequest): Promise<Blob> => {
    const response = await fetch(`${API_BASE}/resume/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      throw new Error(await response.text());
    }
    return await response.blob();
  },

  listResumes: (profileId: number) =>
    request<Resume[]>(`/resumes?profile_id=${profileId}`),

  resumeDownloadUrl: (id: number) => `${API_BASE}/resumes/${id}/download`,
};

export { ENTITY_PATH };
