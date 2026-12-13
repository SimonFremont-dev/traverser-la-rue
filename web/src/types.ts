export interface Profile {
  id: number;
  name: string;
  family_name: string;
  email: string;
  phone?: string;
  experience: Experience[];
  education: Education[];
  projects: Project[];
  custom_skills: CustomSkill[];
}

export interface Experience {
  id: number;
  profile_id: number;
  position: string;
  company: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  current?: boolean;
  description?: string;
  include_in_export: boolean;
  skills: SkillRef[];
}

export interface Education {
  id: number;
  profile_id: number;
  institution: string;
  degree: string;
  field_of_study?: string;
  start_date?: string;
  end_date?: string;
  description?: string;
  include_in_export: boolean;
  skills: SkillRef[];
}

export interface Project {
  id: number;
  profile_id: number;
  name: string;
  description?: string;
  url?: string;
  start_date?: string;
  end_date?: string;
  include_in_export: boolean;
  skills: SkillRef[];
}

/** A skill linked to an experience, education or project. */
export interface SkillRef {
  id: number;
  name: string;
  source?: "db" | "custom";
}

/** A user-defined skill stored in SQLite, linkable to any item. */
export interface CustomSkill {
  id: number;
  profile_id: number;
  name: string;
}

/** A skill from the PostgreSQL skills dictionary. */
export interface DbSkill {
  id?: number;
  name: string;
  source?: { name?: string };
  type?: { name?: string };
}

export interface MatchResult {
  matched: string[];
  unmatched: string[];
}

export type EntityKind = "experience" | "education" | "project";

export type EntityItem = Experience | Education | Project;

export interface SelectedItem {
  kind: EntityKind;
  item: EntityItem;
}

// ---- request / response types ----

export interface CreateProfileRequest {
  name: string;
  family_name: string;
  email: string;
  phone?: string;
}

export interface UpdateProfileRequest {
  name?: string;
  family_name?: string;
  email?: string;
  phone?: string;
}

export interface CreateExperienceRequest {
  position: string;
  company: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  current?: boolean;
  description?: string;
}

export interface UpdateExperienceRequest extends Partial<CreateExperienceRequest> {
  include_in_export?: boolean;
}

export interface CreateEducationRequest {
  institution: string;
  degree: string;
  field_of_study?: string;
  start_date?: string;
  end_date?: string;
  description?: string;
}

export interface UpdateEducationRequest extends Partial<CreateEducationRequest> {
  include_in_export?: boolean;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  url?: string;
  start_date?: string;
  end_date?: string;
}

export interface UpdateProjectRequest extends Partial<CreateProjectRequest> {
  include_in_export?: boolean;
}

export type CreateItemRequest =
  CreateExperienceRequest | CreateEducationRequest | CreateProjectRequest;

export type UpdateItemRequest =
  UpdateExperienceRequest | UpdateEducationRequest | UpdateProjectRequest;

export interface LinkSkillRequest {
  skill_name?: string;
  skill_id?: number;
  custom_skill_id?: number;
}

export interface CreateCustomSkillRequest {
  name: string;
  detection_only?: boolean;
}

export interface MatchRequest {
  profile_id: number;
  keywords: string[];
}

export interface ExportRequest {
  profile_id: number;
}

export interface ExportResult {
  profile: { name: string; email: string };
  sections: {
    experience: Experience[];
    education: Education[];
    projects: Project[];
  };
  exported_at?: string;
}

export interface Toast {
  message: string;
  kind: "error" | "info";
}

// ---- resume generation ----

export interface Template {
  id: number;
  name: string;
  format: "docx";
  file_path: string;
  tag_count: number;
  created_at?: string;
}

export interface Resume {
  id: number;
  profile_id: number;
  job_offer_id?: number;
  content: string;
  format: string;
  filename?: string;
  file_path?: string;
  created_at?: string;
}

export interface GenerateResumeRequest {
  profile_id: number;
  template_id?: number;
  format?: "docx" | "html";
  keywords?: string[];
}
