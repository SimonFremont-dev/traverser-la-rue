package models

// Source represents a data source for skills (ESCO, O*NET, Personal)
//
//nolint:tagliatelle // snake_case json tags are the API contract
type Source struct {
	ID              int     `json:"id"`
	Name            string  `json:"name"`
	Description     string  `json:"description,omitempty"`
	IsOfficial      bool    `json:"is_official"`
	CreatedAt       string  `json:"created_at,omitempty"`
	UpdatedAt       string  `json:"updated_at,omitempty"`
	LastSyncedAt    *string `json:"last_synced_at,omitempty"`   //nolint:tagliatelle // nullable DB column
	UpstreamVersion *string `json:"upstream_version,omitempty"` //nolint:tagliatelle // nullable DB column
}

// Type represents a skill type category (Programming Language, Tool, etc.)
type Type struct {
	ID          int    `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description,omitempty"`
	CreatedAt   string `json:"created_at,omitempty"`
}

// Skill represents a skill with source, type, and name.
type Skill struct {
	ID          int    `json:"id"`
	SourceID    int    `json:"source_id"`
	TypeID      int    `json:"type_id"`
	Name        string `json:"name"`
	ExternalID  string `json:"external_id,omitempty"`
	Description string `json:"description,omitempty"`
	CreatedAt   string `json:"created_at,omitempty"`
	UpdatedAt   string `json:"updated_at,omitempty"`

	// Transient fields (populated from joins)
	SourceName string `json:"source_name,omitempty"`
	TypeName   string `json:"type_name,omitempty"`
	IsOfficial bool   `json:"is_official,omitempty"`
}

// SkillWithDetails represents a skill with full source and type information.
type SkillWithDetails struct {
	ID          int    `json:"id"`
	SourceID    int    `json:"source_id"`
	TypeID      int    `json:"type_id"`
	Source      Source `json:"source"`
	Type        Type   `json:"type"`
	Name        string `json:"name"`
	ExternalID  string `json:"external_id,omitempty"`
	Description string `json:"description,omitempty"`
	CreatedAt   string `json:"created_at,omitempty"`
	UpdatedAt   string `json:"updated_at,omitempty"`
}

// SkillRef represents a reference to a skill attached to a profile entity
// (experience, education or project). Source is "db" for skills from the
// standardized dictionary (PostgreSQL) or "custom" for user-defined skills
// stored in SQLite.
type SkillRef struct {
	ID     int    `json:"id"`
	Name   string `json:"name"`
	Source string `json:"source"` // "db" | "custom"
}

// Profile represents personal data stored in SQLite.
type Profile struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
	//nolint:tagliatelle // snake_case is the API contract
	FamilyName   string              `json:"family_name"`
	Email        string              `json:"email"`
	Phone        string              `json:"phone,omitempty"`
	Skills       []ProfileSkill      `json:"skills"`
	CustomSkills []CustomSkill       `json:"custom_skills,omitempty"`
	Experience   []ProfileExperience `json:"experience"`
	Education    []ProfileEducation  `json:"education"`
	Projects     []Project           `json:"projects"`
	//nolint:tagliatelle // snake_case is the API contract
	PicturePath string `json:"picture_path,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	CreatedAt string `json:"created_at,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	UpdatedAt string `json:"updated_at,omitempty"`
}

// ProfileSkill represents a link between a profile and a skill.
type ProfileSkill struct {
	ID              int    `json:"id"`
	SkillID         int    `json:"skill_id"`
	SourceID        int    `json:"source_id"`
	TypeID          int    `json:"type_id"`
	Proficiency     string `json:"proficiency,omitempty"` // Beginner, Intermediate, Advanced, Expert
	YearsExperience int    `json:"years_experience,omitempty"`
	LastVerified    string `json:"last_verified,omitempty"`
	Notes           string `json:"notes,omitempty"`
	CreatedAt       string `json:"created_at,omitempty"`

	// Transient fields
	SkillName  string `json:"skill_name,omitempty"`
	SourceName string `json:"source_name,omitempty"`
	TypeName   string `json:"type_name,omitempty"`
	IsOfficial bool   `json:"is_official,omitempty"`
}

// ProfileExperience represents work experience.
type ProfileExperience struct {
	ID       int    `json:"id"`
	Company  string `json:"company"`
	Position string `json:"position"`
	//nolint:tagliatelle // snake_case is the API contract
	StartDate string `json:"start_date"`
	//nolint:tagliatelle // snake_case is the API contract
	EndDate     string     `json:"end_date,omitempty"`
	Current     bool       `json:"current"`
	Description string     `json:"description,omitempty"`
	Skills      []SkillRef `json:"skills,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	IncludeInExport bool `json:"include_in_export"`
}

// ProfileEducation represents education history.
type ProfileEducation struct {
	ID          int    `json:"id"`
	Institution string `json:"institution"`
	Degree      string `json:"degree"`
	//nolint:tagliatelle // snake_case is the API contract
	FieldOfStudy string `json:"field_of_study,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	StartDate string `json:"start_date,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	EndDate string     `json:"end_date,omitempty"`
	GPA     float64    `json:"gpa,omitempty"`
	Skills  []SkillRef `json:"skills,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	IncludeInExport bool `json:"include_in_export"`
}

// Project represents a personal or professional project.
type Project struct {
	ID          int    `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	StartDate string `json:"start_date,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	EndDate string     `json:"end_date,omitempty"`
	Skills  []SkillRef `json:"skills,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	IncludeInExport bool `json:"include_in_export"`
}

// JobOffer represents a job offer to match against.
type JobOffer struct {
	ID           int    `json:"id"`
	Title        string `json:"title"`
	Company      string `json:"company,omitempty"`
	Description  string `json:"description,omitempty"`
	Requirements string `json:"requirements,omitempty"`
	Location     string `json:"location,omitempty"`
	URL          string `json:"url,omitempty"`
	Source       string `json:"source,omitempty"`
	RawContent   string `json:"raw_content,omitempty"`
}

// KeywordExtractionRequest represents a request to extract keywords from text.
// ProfileID is optional: when set, the profile's custom skill names are also
// used as extraction candidates so custom skills are detected in offers.
//
//nolint:tagliatelle // snake_case json tags are the API contract
type KeywordExtractionRequest struct {
	Text      string `json:"text"`
	ProfileID int    `json:"profile_id,omitempty"`
}

// KeywordExtractionResponse contains extracted keywords.
type KeywordExtractionResponse struct {
	Keywords     []string            `json:"keywords"`
	Standardized []StandardizedSkill `json:"standardized,omitempty"`
}

// StandardizedSkill represents a keyword mapped to a standardized skill.
type StandardizedSkill struct {
	Keyword    string  `json:"keyword"`
	Skill      Skill   `json:"skill,omitempty"`
	SkillType  string  `json:"skill_type,omitempty"`
	SkillID    int     `json:"skill_id,omitempty"`
	SkillName  string  `json:"skill_name,omitempty"`
	Confidence float64 `json:"confidence"`
}

// MatchRequest represents a request to match a profile against keywords.
type MatchRequest struct {
	ProfileID  int      `json:"profile_id"`
	Keywords   []string `json:"keywords"`
	JobOfferID int      `json:"job_offer_id,omitempty"`
}

// MatchedSkill represents a skill that matched.
type MatchedSkill struct {
	ProfileSkillID  int     `json:"profile_skill_id"`
	Skill           Skill   `json:"skill,omitempty"`
	SkillType       string  `json:"skill_type,omitempty"`
	SkillID         int     `json:"skill_id,omitempty"`
	SkillName       string  `json:"skill_name,omitempty"`
	Proficiency     string  `json:"proficiency,omitempty"`
	YearsExperience int     `json:"years_experience,omitempty"`
	MatchScore      float64 `json:"match_score"`
	MatchType       string  `json:"match_type"` // exact, partial, fuzzy
}

// MatchResultDTO is the flat API response sent to the frontend by POST /api/match.
// matched holds the keywords found in the user's skills; unmatched the rest.
type MatchResultDTO struct {
	Matched   []string `json:"matched"`
	Unmatched []string `json:"unmatched"`
}

// MatchResponse contains matching results.
type MatchResponse struct {
	Profile *Profile `json:"profile"`
	//nolint:tagliatelle // snake_case is the API contract
	MatchedSkills []MatchedSkill `json:"matched_skills"`
	//nolint:tagliatelle // snake_case is the API contract
	CommonSkills      []SkillRef          `json:"common_skills,omitempty"`
	UnmatchedKeywords []string            `json:"unmatched_keywords"`
	MissingSkills     []StandardizedSkill `json:"missing_skills"`
	Suggestions       []string            `json:"suggestions,omitempty"`
	MatchScore        float64             `json:"match_score,omitempty"`
	MatchGrade        string              `json:"match_grade,omitempty"`
}

// SkillUpdate represents a request to add/update a skill.
type SkillUpdate struct {
	Name        string `json:"name"`
	Category    string `json:"category,omitempty"`
	TypeName    string `json:"type_name,omitempty"` // Type name (not ID)
	Proficiency string `json:"proficiency,omitempty"`
	Years       int    `json:"years,omitempty"`
}

// ResumeGenerationRequest represents a request to generate a resume.
type ResumeGenerationRequest struct {
	//nolint:tagliatelle // snake_case is the API contract
	ProfileID int `json:"profile_id"`
	//nolint:tagliatelle // snake_case is the API contract
	JobOfferID int `json:"job_offer_id,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	TemplateID int      `json:"template_id,omitempty"`
	Format     string   `json:"format,omitempty"` // docx (default with template), html, text (legacy)
	Keywords   []string `json:"keywords,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	IncludeUnmatched bool `json:"include_unmatched,omitempty"`
}

// ExportRequest represents a request to export selected profile sections
// into resume content. A nil selection slice means "all entries of the
// section"; an empty non-nil slice means "none".
type ExportRequest struct {
	//nolint:tagliatelle // snake_case is the API contract
	ProfileID int `json:"profile_id"`
	//nolint:tagliatelle // snake_case is the API contract
	SelectedExperienceIDs []int `json:"selected_experience_ids,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	SelectedEducationIDs []int `json:"selected_education_ids,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	SelectedProjectIDs []int    `json:"selected_project_ids,omitempty"`
	Keywords           []string `json:"keywords,omitempty"`
}

// ExportResponse contains the exported content ordered by experience,
// education and projects in separate sections.
type ExportResponse struct {
	//nolint:tagliatelle // snake_case is the API contract
	ProfileID int    `json:"profile_id"`
	Content   string `json:"content"`
}

// Resume represents the generated resume.
type Resume struct {
	ID int `json:"id"`
	//nolint:tagliatelle // snake_case is the API contract
	ProfileID int `json:"profile_id"`
	//nolint:tagliatelle // snake_case is the API contract
	JobOfferID int    `json:"job_offer_id,omitempty"`
	Content    string `json:"content"`
	Format     string `json:"format"` // text, markdown, json, html, pdf, docx
	Filename   string `json:"filename,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	FilePath string `json:"file_path,omitempty"`
	//nolint:tagliatelle // snake_case is the API contract
	CreatedAt string `json:"created_at,omitempty"`
}

// Template represents an uploaded resume template with tagged placeholders.
type Template struct {
	ID     int    `json:"id"`
	Name   string `json:"name"`
	Format string `json:"format"` // docx
	//nolint:tagliatelle // snake_case is the API contract
	FilePath string `json:"file_path"`
	//nolint:tagliatelle // snake_case is the API contract
	TagCount int `json:"tag_count"`
	//nolint:tagliatelle // snake_case is the API contract
	CreatedAt string `json:"created_at,omitempty"`
}

// DatabaseConfig represents configuration for database connections.
type DatabaseConfig struct {
	SQLitePath string `json:"sqlite_path"`
	SQLDSN     string `json:"sql_dsn,omitempty"`
}

// AppConfig represents application configuration.
type AppConfig struct {
	Port          string        `json:"port"`
	SQLitePath    string        `json:"sqlite_path"`
	SQLDSN        string        `json:"sql_dsn,omitempty"`
	KeywordConfig KeywordConfig `json:"keyword_config"`
	AtlasConfig   AtlasConfig   `json:"atlas_config,omitempty"`
}

// AtlasConfig represents Atlas migration configuration.
type AtlasConfig struct {
	URL string `json:"url,omitempty"`
}

// KeywordConfig represents configuration for keyword extraction.
type KeywordConfig struct {
	MinLength      int     `json:"min_length"`
	MaxLength      int     `json:"max_length"`
	MatchThreshold float64 `json:"match_threshold"`
}

// CustomSkill represents a user-defined custom skill.
// DetectionOnly marks skills added from offer text selection: they are used
// as keyword-extraction candidates (detected in offers) but are NOT matched
// against the profile — the user does not possess them yet.
type CustomSkill struct {
	ID              int    `json:"id"`
	Name            string `json:"name"`
	Category        string `json:"category,omitempty"`
	Proficiency     string `json:"proficiency,omitempty"`
	YearsExperience int    `json:"years_experience,omitempty"`
	DetectionOnly   bool   `json:"detection_only,omitempty"` //nolint:tagliatelle // snake_case is the API contract
	CreatedAt       string `json:"created_at,omitempty"`
}

// SkillFilter represents filters for skill queries.
type SkillFilter struct {
	SourceIDs  []int  `json:"source_ids,omitempty"`
	TypeIDs    []int  `json:"type_ids,omitempty"`
	IsOfficial *bool  `json:"is_official,omitempty"`
	Search     string `json:"search,omitempty"`
	Limit      int    `json:"limit,omitempty"`
}

// SkillQueryResult represents a paginated skill query result.
type SkillQueryResult struct {
	Skills     []SkillWithDetails `json:"skills"`
	TotalCount int                `json:"total_count"`
	Page       int                `json:"page"`
	PageSize   int                `json:"page_size"`
}
