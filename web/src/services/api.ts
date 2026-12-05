import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import {
  Profile,
  CreateProfileRequest,
  ProfileSkill,
  SkillUpdate,
  JobOffer,
  KeywordExtractionResponse,
  MatchRequest,
  MatchResponse,
  ResumeGenerationRequest,
  UrlFetchResponse,
  HealthCheckResponse,
  ListProfilesResponse,
  ListProfileSkillsResponse,
  ListSkillsResponse,
} from '../types';

// Create axios instance with base configuration
const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add any required headers
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Add auth token if available in the future
    // const token = localStorage.getItem('token');
    // if (token && config.headers) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Handle specific error cases
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(new Error('Request timeout. Please try again.'));
    }

    if (!error.response) {
      // Network error
      return Promise.reject(new Error('Network error. Please check your connection.'));
    }

    const { status, data } = error.response as { status: number; data: any };

    // Handle specific HTTP status codes
    switch (status) {
      case 400:
        return Promise.reject(new Error(data?.error || 'Bad request. Please check your input.'));
      case 401:
        return Promise.reject(new Error('Unauthorized. Please log in.'));
      case 403:
        return Promise.reject(new Error('Forbidden. You do not have permission.'));
      case 404:
        return Promise.reject(new Error(data?.error || 'Resource not found.'));
      case 500:
        return Promise.reject(new Error(data?.error || 'Server error. Please try again later.'));
      default:
        return Promise.reject(new Error(data?.error || 'An unexpected error occurred.'));
    }
  }
);

// ============================================================================
// Profile API
// ============================================================================

export const profileApi = {
  /** Get all profiles */
  getAll: async (): Promise<Profile[]> => {
    const response = await api.get<ListProfilesResponse>('/profiles');
    return response.data;
  },

  /** Get a specific profile */
  getById: async (id: number): Promise<Profile> => {
    const response = await api.get<Profile>(`/profiles/${id}`);
    return response.data;
  },

  /** Create a new profile */
  create: async (profile: CreateProfileRequest): Promise<Profile> => {
    const response = await api.post<Profile>('/profiles', profile);
    return response.data;
  },

  /** Update a profile */
  update: async (id: number, profile: Partial<Profile>): Promise<Profile> => {
    const response = await api.put<Profile>(`/profiles/${id}`, profile);
    return response.data;
  },
};

// ============================================================================
// Profile Skills API
// ============================================================================

export const profileSkillsApi = {
  /** Get all skills for a profile */
  getAll: async (profileId: number): Promise<ProfileSkill[]> => {
    const response = await api.get<ListProfileSkillsResponse>(`/profiles/${profileId}/skills`);
    return response.data;
  },

  /** Add a skill to a profile */
  add: async (profileId: number, skill: SkillUpdate): Promise<ProfileSkill[]> => {
    const response = await api.post<ProfileSkill[]>(`/profiles/${profileId}/skills`, skill);
    return response.data;
  },
};

// ============================================================================
// Skills API
// ============================================================================

export const skillsApi = {
  /** Get all skills from the database */
  getAll: async (): Promise<ListSkillsResponse> => {
    const response = await api.get<ListSkillsResponse>('/skills');
    return response.data;
  },

  /** Get skills with filters */
  getByFilter: async (params: {
    source_id?: number;
    type_id?: number;
    search?: string;
    limit?: number;
  }): Promise<ListSkillsResponse> => {
    const response = await api.get<ListSkillsResponse>('/skills', { params });
    return response.data;
  },
};

// ============================================================================
// Keyword Extraction API
// ============================================================================

export const keywordApi = {
  /** Extract keywords from text */
  extract: async (text: string): Promise<KeywordExtractionResponse> => {
    const response = await api.post<KeywordExtractionResponse>('/extract-keywords', {
      text,
    });
    return response.data;
  },
};

// ============================================================================
// Matching API
// ============================================================================

export const matchApi = {
  /** Match a profile against keywords */
  match: async (request: MatchRequest): Promise<MatchResponse> => {
    const response = await api.post<MatchResponse>('/match', request);
    return response.data;
  },
};

// ============================================================================
// Resume API
// ============================================================================

export const resumeApi = {
  /** Generate a resume */
  generate: async (request: ResumeGenerationRequest): Promise<string> => {
    const response = await api.post<string>('/resume/generate', request, {
      headers: {
        Accept: 'text/plain',
      },
    });
    return response.data;
  },
};

// ============================================================================
// Job Offer API
// ============================================================================

export const jobOfferApi = {
  /** Process a job offer (extract, match, generate) */
  process: async (
    jobOffer: JobOffer,
    profileId: number
  ): Promise<{
    match: MatchResponse;
    resume: string;
  }> => {
    const response = await api.post<{ match: MatchResponse; resume: string }>(
      '/job-offers/process',
      jobOffer,
      {
        params: { profile_id: profileId },
      }
    );
    return response.data;
  },
};

// ============================================================================
// URL Fetch API
// ============================================================================

export const urlApi = {
  /** Fetch content from a URL */
  fetch: async (url: string): Promise<UrlFetchResponse> => {
    const response = await api.get<UrlFetchResponse>('/fetch-url', {
      params: { url },
    });
    return response.data;
  },
};

// ============================================================================
// Health Check API
// ============================================================================

export const healthApi = {
  /** Check backend health */
  check: async (): Promise<HealthCheckResponse> => {
    const response = await api.get<HealthCheckResponse>('/health');
    return response.data;
  },
};

// ============================================================================
// Main API Export
// ============================================================================

export const apiService = {
  profile: profileApi,
  profileSkills: profileSkillsApi,
  skills: skillsApi,
  keyword: keywordApi,
  match: matchApi,
  resume: resumeApi,
  jobOffer: jobOfferApi,
  url: urlApi,
  health: healthApi,
  // Direct access to axios instance for special cases
  get: api.get,
  post: api.post,
  put: api.put,
  delete: api.delete,
  patch: api.patch,
};

export default api;
