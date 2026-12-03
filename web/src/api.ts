import type { DbSkill, Profile, ProfileSkill } from "./types";

const API_BASE = "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}: ${response.statusText}`);
  }
  return (await response.json()) as T;
}

const jsonInit = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const api = {
  listProfiles: () => request<Profile[]>("/profiles"),

  createProfile: (name: string, email: string) =>
    request<Profile>("/profiles", jsonInit({ name, email })),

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

  extractKeywords: async (text: string): Promise<string[]> => {
    const data = await request<{ keywords?: string[] }>(
      "/extract-keywords",
      jsonInit({ text }),
    );
    return data.keywords ?? [];
  },

  listDbSkills: async (): Promise<DbSkill[]> => {
    const response = await fetch(`${API_BASE}/skills`);
    if (!response.ok) {
      return [];
    }
    const data = (await response.json()) as { skills?: DbSkill[] };
    return data.skills ?? [];
  },

  listProfileSkills: (profileId: number) =>
    request<ProfileSkill[]>(`/profiles/${profileId}/skills`),

  addProfileSkill: (profileId: number, keyword: string) =>
    request<ProfileSkill[]>(
      `/profiles/${profileId}/skills`,
      jsonInit({
        name: keyword,
        category: "Other",
        proficiency: "Intermediate",
        years: 1,
      }),
    ),

  generateResume: async (
    profileId: number,
    keywords: string[],
  ): Promise<string> => {
    const response = await fetch(
      `${API_BASE}/resume/generate`,
      jsonInit({
        profile_id: profileId,
        keywords,
        include_unmatched: true,
      }),
    );
    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        text || `HTTP ${response.status}: ${response.statusText}`,
      );
    }
    return response.text();
  },
};
