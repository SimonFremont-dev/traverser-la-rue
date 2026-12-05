// ============================================================================
// API Response Types
// ============================================================================

/** Generic API response wrapper */
export interface ApiResponse<T> {
  data: T;
  error?: string;
  message?: string;
}

/** Paginated response */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

// ============================================================================
// Source Types
// ============================================================================

/** Represents a data source for skills (ESCO, O*NET, Personal) */
export interface Source {
  id: number;
  name: string;
  description?: string;
  is_official: boolean;
  created_at?: string;
  updated_at?: string;
}

// ============================================================================
// Type (Skill Type Category) Types
// ============================================================================

/** Represents a skill type category */
export interface SkillType {
  id: number;
  name: string;
  description?: string;
  created_at?: string;
}

// ============================================================================
// Skill Types
// ============================================================================

/** Represents a standardized skill from the database */
export interface Skill {
  id: number;
  source_id: number;
  type_id: number;
  name: string;
  external_id?: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
  // Transient fields (populated from joins)
  source?: Source;
  type?: SkillType;
  source_name?: string;
  type_name?: string;
  is_official?: boolean;
}

/** Skill with full source and type information */
export interface SkillWithDetails extends Skill {
  source: Source;
  type: SkillType;
}

// ============================================================================
// Profile Types
// ============================================================================

/** Represents a user profile */
export interface Profile {
  id: number;
  name: string;
  email: string;
  skills?: ProfileSkill[];
  custom_skills?: CustomSkill[];
  experience?: ProfileExperience[];
  education?: ProfileEducation[];
  created_at?: string;
  updated_at?: string;
}

/** Create profile request */
export type CreateProfileRequest = Omit<
  Profile,
  'id' | 'created_at' | 'updated_at' | 'skills' | 'experience' | 'education'
>;

/** Represents a link between a profile and a skill */
export interface ProfileSkill {
  id: number;
  skill_id?: number;
  source_id?: number;
  type_id?: number;
  proficiency: string; // Beginner, Intermediate, Advanced, Expert
  years_experience: number;
  last_verified?: string;
  notes?: string;
  created_at?: string;
  // Transient fields
  skill_name?: string;
  source_name?: string;
  type_name?: string;
  is_official?: boolean;
}

/** Represents a user-defined custom skill */
export interface CustomSkill {
  id: number;
  name: string;
  category?: string;
  proficiency?: string;
  years_experience?: number;
  created_at?: string;
}

/** Represents work experience */
export interface ProfileExperience {
  id: number;
  company: string;
  position: string;
  start_date: string;
  end_date?: string;
  current: boolean;
  description?: string;
}

/** Represents education history */
export interface ProfileEducation {
  id: number;
  institution: string;
  degree: string;
  field_of_study?: string;
  start_date?: string;
  end_date?: string;
  gpa?: number;
}

// ============================================================================
// Job Offer Types
// ============================================================================

/** Represents a job offer */
export interface JobOffer {
  id: number;
  title: string;
  company?: string;
  description?: string;
  requirements?: string;
  location?: string;
  url?: string;
  source?: string;
  raw_content?: string;
}

// ============================================================================
// Keyword Extraction Types
// ============================================================================

/** Request to extract keywords from text */
export interface KeywordExtractionRequest {
  text: string;
}

/** Response containing extracted keywords */
export interface KeywordExtractionResponse {
  keywords: string[];
  standardized?: StandardizedSkill[];
}

/** Represents a keyword mapped to a standardized skill */
export interface StandardizedSkill {
  keyword: string;
  skill?: Skill;
  skill_type?: string;
  skill_id?: number;
  skill_name?: string;
  confidence: number;
}

// ============================================================================
// Skill Matching Types
// ============================================================================

/** Request to match a profile against keywords */
export interface MatchRequest {
  profile_id: number;
  keywords: string[];
  job_offer_id?: number;
}

/** Represents a matched skill */
export interface MatchedSkill {
  profile_skill_id: number;
  skill?: Skill;
  skill_type?: string;
  skill_id?: number;
  skill_name?: string;
  proficiency?: string;
  years_experience?: number;
  match_score: number;
  match_type: string; // exact, partial, fuzzy
}

/** Response containing matching results */
export interface MatchResponse {
  profile?: Profile;
  matched_skills: MatchedSkill[];
  unmatched_keywords: string[];
  missing_skills: StandardizedSkill[];
  suggestions?: string[];
  match_score?: number;
  match_grade?: string;
}

// ============================================================================
// Resume Types
// ============================================================================

/** Request to generate a resume */
export interface ResumeGenerationRequest {
  profile_id: number;
  job_offer_id?: number;
  keywords?: string[];
  include_unmatched?: boolean;
}

/** Represents a generated resume */
export interface Resume {
  id: number;
  profile_id: number;
  job_offer_id?: number;
  content: string;
  format: string; // text, markdown, json, html, pdf, docx
  filename?: string;
  created_at?: string;
}

// ============================================================================
// Skill Update Types
// ============================================================================

/** Request to add/update a skill */
export interface SkillUpdate {
  name: string;
  category?: string;
  type_name?: string; // Type name (not ID)
  proficiency?: string;
  years?: number;
}

// ============================================================================
// URL Fetch Types
// ============================================================================

/** Response from URL fetch */
export interface UrlFetchResponse {
  content: string;
  url: string;
  status: string;
  length: number;
  error?: string;
  hint?: string;
}

// ============================================================================
// Health Check Types
// ============================================================================

/** Health check response */
export interface HealthCheckResponse {
  status: string;
  time: string;
  message: string;
}

// ============================================================================
// API Endpoint Types
// ============================================================================

/** Response for listing profiles */
export type ListProfilesResponse = Profile[];

/** Response for listing profile skills */
export type ListProfileSkillsResponse = ProfileSkill[];

/** Response for listing all skills */
export interface ListSkillsResponse {
  skills: Skill[];
  count: number;
}

// ============================================================================
// Frontend State Types
// ============================================================================

/** Workflow step */
export type WorkflowStep = 1 | 2 | 3 | 4;

/** Loading state */
export interface LoadingState {
  isLoading: boolean;
  message?: string;
}

/** Error state */
export interface ErrorState {
  hasError: boolean;
  message?: string;
  details?: string;
}

/** Toast notification */
export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  duration?: number;
}

// ============================================================================
// Form Types
// ============================================================================

/** Profile form values */
export interface ProfileFormValues {
  name: string;
  email: string;
}

/** Skill form values */
export interface SkillFormValues {
  name: string;
  category?: string;
  proficiency: string;
  years: number;
}

/** Job offer form values */
export interface JobOfferFormValues {
  url?: string;
  file?: File;
  text?: string;
}

// ============================================================================
// Utility Types
// ============================================================================

/** Make all properties optional except for specified keys */
export type PartialExcept<T, K extends keyof T> = Partial<T> & Pick<T, K>;

/** Make all properties nullable */
export type Nullable<T> = { [P in keyof T]: T[P] | null };

/** Deep partial */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/** Deep readonly */
export type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P];
};

// ============================================================================
// Constants
// ============================================================================

/** Available proficiency levels */
export const PROFICIENCY_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'] as const;
export type ProficiencyLevel = (typeof PROFICIENCY_LEVELS)[number];

/** Available skill categories */
export const SKILL_CATEGORIES = [
  'Programming Languages',
  'Frameworks',
  'Tools',
  'Databases',
  'DevOps',
  'Cloud',
  'Methodologies',
  'Other',
] as const;
export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

/** Workflow step labels */
export const WORKFLOW_STEPS = {
  1: 'Load Job Offer',
  2: 'Extracted Keywords',
  3: 'Skill Matching',
  4: 'Resume Generation',
} as const;

/** API base path */
export const API_BASE = '/api';
