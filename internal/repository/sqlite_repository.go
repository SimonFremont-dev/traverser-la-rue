package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	_ "github.com/mattn/go-sqlite3"
)

const dirPerm = 0o750 // private directory permissions //nolint:mnd

// SQLiteRepository handles SQLite database operations for personal data.
type SQLiteRepository struct {
	db     *sql.DB
	dbPath string
}

// NewSQLiteRepository creates a new SQLite repository.
func NewSQLiteRepository(dbPath string) (*SQLiteRepository, error) {
	// Create directory if it doesn't exist
	err := os.MkdirAll(filepath.Dir(dbPath), dirPerm)
	if err != nil {
		return nil, fmt.Errorf("failed to create directory: %w", err)
	}

	// Open database connection
	db, err := sql.Open("sqlite3", dbPath)
	if err != nil {
		return nil, fmt.Errorf("failed to open database: %w", err)
	}

	// Enable WAL mode for better performance
	_, err = db.Exec("PRAGMA journal_mode=WAL;")
	if err != nil {
		return nil, fmt.Errorf("failed to set journal mode: %w", err)
	}

	repo := &SQLiteRepository{
		db:     db,
		dbPath: dbPath,
	}

	// Initialize schema
	err = repo.InitSchema()
	if err != nil {
		return nil, fmt.Errorf("failed to initialize schema: %w", err)
	}

	return repo, nil
}

// InitSchema initializes the SQLite database schema.
func (r *SQLiteRepository) InitSchema() error {
	schema := `
	-- Profile table
	CREATE TABLE IF NOT EXISTS profiles (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name TEXT NOT NULL,
		email TEXT UNIQUE NOT NULL,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Profile skills (links to standardized skills in PostgreSQL)
	CREATE TABLE IF NOT EXISTS profile_skills (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		profile_id INTEGER NOT NULL,
		skill_id INTEGER NOT NULL,
		skill_name TEXT NOT NULL,
		skill_source_id INTEGER NOT NULL,
		skill_type_id INTEGER NOT NULL,
		proficiency TEXT CHECK(proficiency IN ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
		years_experience INTEGER DEFAULT 0,
		last_verified TIMESTAMP,
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
		UNIQUE(profile_id, skill_id)
	);

	-- Experience table
	CREATE TABLE IF NOT EXISTS experience (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		profile_id INTEGER NOT NULL,
		company TEXT NOT NULL,
		position TEXT NOT NULL,
		start_date TEXT NOT NULL,
		end_date TEXT,
		current BOOLEAN DEFAULT FALSE,
		description TEXT,
		include_in_export BOOLEAN DEFAULT FALSE,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
	);

	-- Education table
	CREATE TABLE IF NOT EXISTS education (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		profile_id INTEGER NOT NULL,
		institution TEXT NOT NULL,
		degree TEXT NOT NULL,
		field_of_study TEXT,
		start_date TEXT,
		end_date TEXT,
		gpa REAL,
		include_in_export BOOLEAN DEFAULT FALSE,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
	);

	-- Job offers table (local cache)
	CREATE TABLE IF NOT EXISTS job_offers (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		title TEXT NOT NULL,
		company TEXT NOT NULL,
		description TEXT,
		requirements TEXT,
		location TEXT,
		url TEXT,
		source TEXT,
		raw_content TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Keywords extracted from job offers
	CREATE TABLE IF NOT EXISTS keywords (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		job_offer_id INTEGER NOT NULL,
		keyword TEXT NOT NULL,
		category TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (job_offer_id) REFERENCES job_offers(id) ON DELETE CASCADE,
		UNIQUE(job_offer_id, keyword)
	);

	-- Resumes table
	CREATE TABLE IF NOT EXISTS resumes (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		profile_id INTEGER NOT NULL,
		job_offer_id INTEGER,
		content TEXT NOT NULL,
		format TEXT NOT NULL DEFAULT 'text',
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
		FOREIGN KEY (job_offer_id) REFERENCES job_offers(id) ON DELETE SET NULL
	);

	-- Custom skills table (user-defined skills not in standardized dictionaries)
	CREATE TABLE IF NOT EXISTS custom_skills (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		profile_id INTEGER NOT NULL,
		name TEXT NOT NULL COLLATE NOCASE,
		category TEXT,
		proficiency TEXT CHECK(proficiency IN ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
		years_experience INTEGER DEFAULT 0,
		detection_only BOOLEAN DEFAULT FALSE,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
		UNIQUE(profile_id, name COLLATE NOCASE)
	);

	-- Projects table
	CREATE TABLE IF NOT EXISTS projects (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		profile_id INTEGER NOT NULL,
		name TEXT NOT NULL,
		description TEXT,
		start_date TEXT,
		end_date TEXT,
		include_in_export BOOLEAN DEFAULT FALSE,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
	);

	-- Entity skills (links skills to experience, education or project entries)
	CREATE TABLE IF NOT EXISTS entity_skills (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		entity_type TEXT NOT NULL CHECK(entity_type IN ('experience', 'education', 'project')),
		entity_id INTEGER NOT NULL,
		skill_id INTEGER NOT NULL,
		skill_source TEXT NOT NULL CHECK(skill_source IN ('db', 'custom')),
		skill_name TEXT NOT NULL,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		UNIQUE(entity_type, entity_id, skill_id, skill_source)
	);

	-- Indexes
	CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
	CREATE INDEX IF NOT EXISTS idx_profile_skills_profile ON profile_skills(profile_id);
	CREATE INDEX IF NOT EXISTS idx_profile_skills_skill ON profile_skills(skill_id);
	CREATE INDEX IF NOT EXISTS idx_experience_profile ON experience(profile_id);
	CREATE INDEX IF NOT EXISTS idx_education_profile ON education(profile_id);
	CREATE INDEX IF NOT EXISTS idx_keywords_job ON keywords(job_offer_id);
	CREATE INDEX IF NOT EXISTS idx_keywords_keyword ON keywords(keyword);
	CREATE INDEX IF NOT EXISTS idx_resumes_profile ON resumes(profile_id);
	CREATE INDEX IF NOT EXISTS idx_custom_skills_profile ON custom_skills(profile_id);
	CREATE INDEX IF NOT EXISTS idx_custom_skills_name ON custom_skills(LOWER(name));
	CREATE INDEX IF NOT EXISTS idx_projects_profile ON projects(profile_id);
	CREATE INDEX IF NOT EXISTS idx_entity_skills_entity ON entity_skills(entity_type, entity_id);

	-- Resume templates (uploaded .docx files with tagged placeholders)
	CREATE TABLE IF NOT EXISTS templates (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name TEXT NOT NULL,
		format TEXT NOT NULL DEFAULT 'docx',
		file_path TEXT NOT NULL,
		tag_count INTEGER DEFAULT 0,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_templates_format ON templates(format);
	`

	_, err := r.db.Exec(schema)
	if err != nil {
		return fmt.Errorf("failed to create schema: %w", err)
	}

	// Migrate: add family_name and phone columns if they don't exist yet
	err = r.migrateProfileColumns()
	if err != nil {
		return fmt.Errorf("failed to migrate profile columns: %w", err)
	}

	err = r.migrateCustomSkillsColumns()
	if err != nil {
		return fmt.Errorf("failed to migrate custom_skills columns: %w", err)
	}

	err = r.migrateResumeColumns()
	if err != nil {
		return fmt.Errorf("failed to migrate resumes columns: %w", err)
	}

	err = r.migrateEntityIncludeColumns()
	if err != nil {
		return fmt.Errorf("failed to migrate entity include_in_export columns: %w", err)
	}

	return nil
}

// Close closes the database connection.
func (r *SQLiteRepository) Close() error {
	if r.db != nil {
		return r.db.Close()
	}

	return nil
}

// GetDBPath returns the database path.
func (r *SQLiteRepository) GetDBPath() string {
	return r.dbPath
}

// --- Profile operations ---

// CreateProfile creates a new profile.
func (r *SQLiteRepository) CreateProfile(profile *models.Profile) error {
	tx, err := r.db.Begin()
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	// Insert profile
	result, err := tx.Exec(
		"INSERT INTO profiles (name, family_name, email, phone) VALUES (?, ?, ?, ?)",
		profile.Name, profile.FamilyName, profile.Email, profile.Phone,
	)
	if err != nil {
		return fmt.Errorf("failed to insert profile: %w", err)
	}

	profileID, err := result.LastInsertId()
	if err != nil {
		return fmt.Errorf("failed to get profile ID: %w", err)
	}

	profile.ID = int(profileID)

	// Insert skills
	for _, skill := range profile.Skills {
		_, err := tx.Exec(
			"INSERT INTO profile_skills (profile_id, skill_id, skill_name, skill_source_id, skill_type_id, proficiency, years_experience, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
			profileID, skill.SkillID, skill.SkillName, skill.SourceID, skill.TypeID, skill.Proficiency, skill.YearsExperience, skill.Notes,
		)
		if err != nil {
			return fmt.Errorf("failed to insert skill: %w", err)
		}
	}

	// Insert experience
	for _, exp := range profile.Experience {
		_, err := tx.Exec(
			"INSERT INTO experience (profile_id, company, position, start_date, end_date, current, description, "+
				"include_in_export) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
			profileID, exp.Company, exp.Position, exp.StartDate, exp.EndDate, exp.Current, exp.Description, exp.IncludeInExport,
		)
		if err != nil {
			return fmt.Errorf("failed to insert experience: %w", err)
		}
	}

	// Insert education
	for _, edu := range profile.Education {
		_, err := tx.Exec(
			"INSERT INTO education (profile_id, institution, degree, field_of_study, start_date, end_date, gpa, "+
				"include_in_export) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
			profileID, edu.Institution, edu.Degree, edu.FieldOfStudy, edu.StartDate, edu.EndDate, edu.GPA, edu.IncludeInExport,
		)
		if err != nil {
			return fmt.Errorf("failed to insert education: %w", err)
		}
	}

	// Insert projects
	for _, proj := range profile.Projects {
		_, err := tx.ExecContext(
			context.Background(),
			"INSERT INTO projects (profile_id, name, description, start_date, end_date, include_in_export) "+
				"VALUES (?, ?, ?, ?, ?, ?)",
			profileID, proj.Name, proj.Description, proj.StartDate, proj.EndDate, proj.IncludeInExport,
		)
		if err != nil {
			return fmt.Errorf("failed to insert project: %w", err)
		}
	}

	// Insert custom skills
	for _, skill := range profile.CustomSkills {
		_, err := tx.Exec(
			"INSERT INTO custom_skills (profile_id, name, category, proficiency, years_experience, detection_only) "+
				"VALUES (?, ?, ?, ?, ?, ?)",
			profileID, skill.Name, skill.Category, nullableString(skill.Proficiency), skill.YearsExperience,
			skill.DetectionOnly,
		)
		if err != nil {
			return fmt.Errorf("failed to insert custom skill: %w", err)
		}
	}

	return tx.Commit()
}

// nullableString returns nil for an empty string so CHECK constraints on
// optional text columns are not violated, and the string otherwise.
func nullableString(s string) any {
	if s == "" {
		return nil
	}

	return s
}

// GetProfile retrieves a profile by ID.
func (r *SQLiteRepository) GetProfile(id int) (*models.Profile, error) {
	//nolint:exhaustruct,exhaustruct_v5 // slices initialized; scalar fields scanned below
	profile := &models.Profile{
		Skills:       []models.ProfileSkill{},
		CustomSkills: []models.CustomSkill{},
		Experience:   []models.ProfileExperience{},
		Education:    []models.ProfileEducation{},
		Projects:     []models.Project{},
	}

	// Get profile
	err := r.db.QueryRow(
		"SELECT id, name, family_name, email, COALESCE(phone, '') AS phone FROM profiles WHERE id = ?", id,
	).Scan(&profile.ID, &profile.Name, &profile.FamilyName, &profile.Email, &profile.Phone)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("profile not found") //nolint:err113 // pre-existing
		}

		return nil, fmt.Errorf("failed to get profile: %w", err)
	}

	// Get skills
	rows, err := r.db.Query(
		"SELECT id, skill_id, skill_name, skill_source_id, skill_type_id, proficiency, years_experience, last_verified, notes FROM profile_skills WHERE profile_id = ?", id,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get skills: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		skill := models.ProfileSkill{}

		var lastVerified sql.NullString

		err := rows.Scan(&skill.ID, &skill.SkillID, &skill.SkillName, &skill.SourceID, &skill.TypeID, &skill.Proficiency, &skill.YearsExperience, &lastVerified, &skill.Notes) //nolint:lll
		if err != nil {
			return nil, fmt.Errorf("failed to scan skill: %w", err)
		}

		if lastVerified.Valid {
			skill.LastVerified = lastVerified.String
		}

		profile.Skills = append(profile.Skills, skill)
	}

	// Get experience
	rows, err = r.db.Query(
		"SELECT id, company, position, start_date, end_date, current, description, include_in_export "+
			"FROM experience WHERE profile_id = ?", id,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get experience: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		exp := models.ProfileExperience{}

		err := rows.Scan(&exp.ID, &exp.Company, &exp.Position, &exp.StartDate, &exp.EndDate, &exp.Current,
			&exp.Description, &exp.IncludeInExport)
		if err != nil {
			return nil, fmt.Errorf("failed to scan experience: %w", err)
		}

		profile.Experience = append(profile.Experience, exp)
	}

	// Get education
	rows, err = r.db.Query(
		"SELECT id, institution, degree, field_of_study, start_date, end_date, gpa, include_in_export "+
			"FROM education WHERE profile_id = ?", id,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get education: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		edu := models.ProfileEducation{}

		err := rows.Scan(&edu.ID, &edu.Institution, &edu.Degree, &edu.FieldOfStudy, &edu.StartDate, &edu.EndDate,
			&edu.GPA, &edu.IncludeInExport)
		if err != nil {
			return nil, fmt.Errorf("failed to scan education: %w", err)
		}

		profile.Education = append(profile.Education, edu)
	}

	// Get projects
	rows, err = r.db.QueryContext(
		context.Background(),
		"SELECT id, name, description, start_date, end_date, include_in_export FROM projects WHERE profile_id = ?", id,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get projects: %w", err)
	}

	defer func() { _ = rows.Close() }()

	for rows.Next() {
		//nolint:exhaustruct,exhaustruct_v5 // scanned field by field below
		proj := models.Project{}

		err = rows.Scan(&proj.ID, &proj.Name, &proj.Description, &proj.StartDate, &proj.EndDate, &proj.IncludeInExport)
		if err != nil {
			return nil, fmt.Errorf("failed to scan project: %w", err)
		}

		profile.Projects = append(profile.Projects, proj)
	}

	err = rows.Err()

	if err != nil {
		return nil, fmt.Errorf("failed to iterate projects: %w", err)
	}

	// Get custom skills
	rows, err = r.db.QueryContext(
		context.Background(),
		"SELECT id, name, category, proficiency, years_experience, detection_only, created_at "+
			"FROM custom_skills WHERE profile_id = ?", id,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get custom skills: %w", err)
	}

	defer func() { _ = rows.Close() }()

	for rows.Next() {
		//nolint:exhaustruct,exhaustruct_v5 // scanned field by field below
		skill := models.CustomSkill{}

		var (
			category, proficiency sql.NullString
			detectionOnly         bool
		)

		err := rows.Scan(&skill.ID, &skill.Name, &category, &proficiency, &skill.YearsExperience,
			&detectionOnly, &skill.CreatedAt)
		if err != nil {
			return nil, fmt.Errorf("failed to scan custom skill: %w", err)
		}

		skill.Category = category.String
		skill.Proficiency = proficiency.String
		skill.DetectionOnly = detectionOnly
		profile.CustomSkills = append(profile.CustomSkills, skill)
	}

	// Attach linked skills to experiences, education and projects
	for idx := range profile.Experience {
		skills, err := r.GetEntitySkills("experience", profile.Experience[idx].ID)
		if err != nil {
			return nil, fmt.Errorf("failed to get experience skills: %w", err)
		}

		profile.Experience[idx].Skills = skills
	}

	for idx := range profile.Education {
		skills, err := r.GetEntitySkills("education", profile.Education[idx].ID)
		if err != nil {
			return nil, fmt.Errorf("failed to get education skills: %w", err)
		}

		profile.Education[idx].Skills = skills
	}

	for idx := range profile.Projects {
		skills, err := r.GetEntitySkills("project", profile.Projects[idx].ID)
		if err != nil {
			return nil, fmt.Errorf("failed to get project skills: %w", err)
		}

		profile.Projects[idx].Skills = skills
	}

	return profile, nil
}

// UpdateProfile updates only the scalar fields of a profile (name, family_name,
// email, phone). Nested collections (experience, education, projects, skills)
// are managed through their dedicated CRUD endpoints and must not be touched here.
func (r *SQLiteRepository) UpdateProfile(profile *models.Profile) error {
	_, err := r.db.ExecContext(
		context.Background(),
		"UPDATE profiles SET name = ?, family_name = ?, email = ?, phone = ? WHERE id = ?",
		profile.Name, profile.FamilyName, profile.Email, profile.Phone, profile.ID,
	)
	if err != nil {
		return fmt.Errorf("failed to update profile: %w", err)
	}

	return nil
}

// AddSkill adds a skill to a profile.
func (r *SQLiteRepository) AddSkill(profileID int, skill *models.ProfileSkill) error {
	_, err := r.db.Exec(
		"INSERT INTO profile_skills (profile_id, skill_id, skill_name, skill_source_id, skill_type_id, proficiency, years_experience, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
		profileID, skill.SkillID, skill.SkillName, skill.SourceID, skill.TypeID, skill.Proficiency, skill.YearsExperience, skill.Notes,
	)
	if err != nil {
		return fmt.Errorf("failed to add skill: %w", err)
	}

	return nil
}

// GetProfileSkills returns all skills for a profile.
func (r *SQLiteRepository) GetProfileSkills(profileID int) ([]models.ProfileSkill, error) {
	var skills []models.ProfileSkill

	rows, err := r.db.Query(
		"SELECT id, skill_id, skill_name, skill_source_id, skill_type_id, proficiency, years_experience, last_verified, notes FROM profile_skills WHERE profile_id = ?", profileID,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get skills: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		skill := models.ProfileSkill{}

		var lastVerified sql.NullString

		err := rows.Scan(&skill.ID, &skill.SkillID, &skill.SkillName, &skill.SourceID, &skill.TypeID, &skill.Proficiency, &skill.YearsExperience, &lastVerified, &skill.Notes) //nolint:lll
		if err != nil {
			return nil, fmt.Errorf("failed to scan skill: %w", err)
		}

		if lastVerified.Valid {
			skill.LastVerified = lastVerified.String
		}

		skills = append(skills, skill)
	}

	return skills, nil
}

// CheckSkillExists checks if a profile has a specific skill by skill_id.
func (r *SQLiteRepository) CheckSkillExists(profileID int, skillID int) (bool, error) {
	var exists int

	err := r.db.QueryRow(
		"SELECT COUNT(*) FROM profile_skills WHERE profile_id = ? AND skill_id = ?",
		profileID, skillID,
	).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("failed to check skill: %w", err)
	}

	return exists > 0, nil
}

// SaveJobOffer saves a job offer.
func (r *SQLiteRepository) SaveJobOffer(offer *models.JobOffer) error {
	tx, err := r.db.Begin()
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	// Insert job offer
	result, err := tx.Exec(
		"INSERT INTO job_offers (title, company, description, requirements, location, url, source, raw_content) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
		offer.Title, offer.Company, offer.Description, offer.Requirements, offer.Location, offer.URL, offer.Source, offer.RawContent,
	)
	if err != nil {
		return fmt.Errorf("failed to insert job offer: %w", err)
	}

	offerID, err := result.LastInsertId()
	if err != nil {
		return fmt.Errorf("failed to get job offer ID: %w", err)
	}

	offer.ID = int(offerID)

	return tx.Commit()
}

// SaveKeywords saves extracted keywords for a job offer.
func (r *SQLiteRepository) SaveKeywords(jobOfferID int, keywords []string) error {
	tx, err := r.db.Begin()
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	// Clear existing keywords for this job offer
	_, err = tx.Exec("DELETE FROM keywords WHERE job_offer_id = ?", jobOfferID)
	if err != nil {
		return fmt.Errorf("failed to delete keywords: %w", err)
	}

	// Insert new keywords
	for _, keyword := range keywords {
		_, err := tx.Exec(
			"INSERT INTO keywords (job_offer_id, keyword) VALUES (?, ?)",
			jobOfferID, keyword,
		)
		if err != nil {
			return fmt.Errorf("failed to insert keyword: %w", err)
		}
	}

	return tx.Commit()
}

// GetKeywords returns keywords for a job offer.
func (r *SQLiteRepository) GetKeywords(jobOfferID int) ([]string, error) {
	var keywords []string

	rows, err := r.db.Query(
		"SELECT keyword FROM keywords WHERE job_offer_id = ?", jobOfferID,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get keywords: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var keyword string

		err := rows.Scan(&keyword)
		if err != nil {
			return nil, fmt.Errorf("failed to scan keyword: %w", err)
		}

		keywords = append(keywords, keyword)
	}

	return keywords, nil
}

// SaveResume saves a generated resume.
func (r *SQLiteRepository) SaveResume(resume *models.Resume) error {
	result, err := r.db.Exec( //nolint:noctx
		"INSERT INTO resumes (profile_id, job_offer_id, content, format, filename, file_path) VALUES (?, ?, ?, ?, ?, ?)",
		resume.ProfileID, resume.JobOfferID, resume.Content, resume.Format, resume.Filename, resume.FilePath,
	)
	if err != nil {
		return fmt.Errorf("failed to save resume: %w", err)
	}

	id, err := result.LastInsertId()
	if err == nil {
		resume.ID = int(id)
	}

	return nil
}

// ListResumes returns the resumes generated for a profile, newest first.
func (r *SQLiteRepository) ListResumes(profileID int) ([]models.Resume, error) {
	rows, err := r.db.QueryContext(
		context.Background(),
		`SELECT id, profile_id, job_offer_id, content, format, COALESCE(filename, ''), COALESCE(file_path, ''), created_at
		 FROM resumes WHERE profile_id = ? ORDER BY created_at DESC, id DESC`,
		profileID,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to list resumes: %w", err)
	}

	defer func() { _ = rows.Close() }()

	resumes := make([]models.Resume, 0)

	for rows.Next() {
		var (
			resume     models.Resume
			jobOfferID any
			createdAt  any
		)

		err = rows.Scan(&resume.ID, &resume.ProfileID, &jobOfferID, &resume.Content, &resume.Format, &resume.Filename, &resume.FilePath, &createdAt) //nolint:lll
		if err != nil {
			return nil, fmt.Errorf("failed to scan resume: %w", err)
		}

		if id, ok := jobOfferID.(int64); ok {
			resume.JobOfferID = int(id)
		}

		if ts, ok := createdAt.(string); ok {
			resume.CreatedAt = ts
		}

		resumes = append(resumes, resume)
	}

	err = rows.Err()
	if err != nil {
		return resumes, fmt.Errorf("failed to iterate resumes: %w", err)
	}

	return resumes, nil
}

// GetResume returns a single resume by ID.
func (r *SQLiteRepository) GetResume(resumeID int) (*models.Resume, error) {
	var (
		resume     models.Resume
		jobOfferID any
		createdAt  any
	)

	err := r.db.QueryRowContext(
		context.Background(),
		`SELECT id, profile_id, job_offer_id, content, format, COALESCE(filename, ''), COALESCE(file_path, ''), created_at
		 FROM resumes WHERE id = ?`,
		resumeID,
	).Scan(&resume.ID, &resume.ProfileID, &jobOfferID, &resume.Content, &resume.Format, &resume.Filename, &resume.FilePath, &createdAt) //nolint:lll
	if err != nil {
		return nil, fmt.Errorf("failed to get resume: %w", err)
	}

	if v, ok := jobOfferID.(int64); ok {
		resume.JobOfferID = int(v)
	}

	if ts, ok := createdAt.(string); ok {
		resume.CreatedAt = ts
	}

	return &resume, nil
}

// GetAllProfiles returns all profiles.
func (r *SQLiteRepository) GetAllProfiles() ([]*models.Profile, error) {
	query := "SELECT id, name, family_name, email, COALESCE(phone, '') AS phone FROM profiles"

	rows, err := r.db.QueryContext(context.Background(), query)
	if err != nil {
		return nil, fmt.Errorf("failed to get profiles: %w", err)
	}

	defer func() { _ = rows.Close() }()

	var profiles []*models.Profile

	for rows.Next() {
		profile := &models.Profile{}

		err = rows.Scan(&profile.ID, &profile.Name, &profile.FamilyName, &profile.Email, &profile.Phone)
		if err != nil {
			return nil, fmt.Errorf("failed to scan profile: %w", err)
		}

		profiles = append(profiles, profile)
	}

	err = rows.Err()
	if err != nil {
		return nil, fmt.Errorf("failed to iterate profiles: %w", err)
	}

	return profiles, nil
}

// CheckCustomSkillExists checks if a custom skill exists for a profile.
func (r *SQLiteRepository) CheckCustomSkillExists(profileID int, skillName string) (bool, error) {
	var exists int

	err := r.db.QueryRow(
		"SELECT COUNT(*) FROM custom_skills WHERE profile_id = ? AND LOWER(name) = LOWER(?)",
		profileID, skillName,
	).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("failed to check custom skill: %w", err)
	}

	return exists > 0, nil
}

// AddCustomSkill adds a custom skill to a profile.
func (r *SQLiteRepository) AddCustomSkill(profileID int, skill *models.CustomSkill) error {
	result, err := r.db.ExecContext(
		context.Background(),
		"INSERT INTO custom_skills (profile_id, name, category, proficiency, years_experience, detection_only) "+
			"VALUES (?, ?, ?, ?, ?, ?)",
		profileID, skill.Name, skill.Category, nullableString(skill.Proficiency), skill.YearsExperience,
		skill.DetectionOnly,
	)
	if err != nil {
		return fmt.Errorf("failed to add custom skill: %w", err)
	}

	id, err := result.LastInsertId()
	if err != nil {
		return fmt.Errorf("failed to get custom skill ID: %w", err)
	}

	skill.ID = int(id)

	return nil
}

// GetProfileCustomSkills returns all custom skills for a profile.
func (r *SQLiteRepository) GetProfileCustomSkills(profileID int) ([]models.CustomSkill, error) {
	var skills []models.CustomSkill

	rows, err := r.db.Query(
		"SELECT id, name, category, proficiency, years_experience, detection_only, created_at "+
			"FROM custom_skills WHERE profile_id = ?", profileID,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get custom skills: %w", err)
	}

	defer func() { _ = rows.Close() }()

	for rows.Next() {
		//nolint:exhaustruct,exhaustruct_v5 // scanned field by field below
		skill := models.CustomSkill{}

		var (
			category, proficiency sql.NullString
			detectionOnly         bool
		)

		err := rows.Scan(&skill.ID, &skill.Name, &category, &proficiency, &skill.YearsExperience,
			&detectionOnly, &skill.CreatedAt)
		if err != nil {
			return nil, fmt.Errorf("failed to scan custom skill: %w", err)
		}

		skill.Category = category.String
		skill.Proficiency = proficiency.String
		skill.DetectionOnly = detectionOnly
		skills = append(skills, skill)
	}

	return skills, nil
}

// --- Experience operations ---.

// AddExperience adds a work experience to a profile.
func (r *SQLiteRepository) AddExperience(profileID int, exp *models.ProfileExperience) error {
	result, err := r.db.ExecContext(
		context.Background(),
		"INSERT INTO experience (profile_id, company, position, start_date, end_date, current, description, "+
			"include_in_export) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
		profileID, exp.Company, exp.Position, exp.StartDate, exp.EndDate, exp.Current, exp.Description,
		exp.IncludeInExport,
	)
	if err != nil {
		return fmt.Errorf("failed to add experience: %w", err)
	}

	id, err := result.LastInsertId()
	if err != nil {
		return fmt.Errorf("failed to get experience ID: %w", err)
	}

	exp.ID = int(id)

	return nil
}

// UpdateExperience updates a work experience.
func (r *SQLiteRepository) UpdateExperience(profileID int, exp *models.ProfileExperience) error {
	_, err := r.db.ExecContext(
		context.Background(),
		"UPDATE experience SET company = ?, position = ?, start_date = ?, end_date = ?, current = ?, description = ?, "+
			"include_in_export = ? WHERE id = ? AND profile_id = ?",
		exp.Company, exp.Position, exp.StartDate, exp.EndDate, exp.Current, exp.Description, exp.IncludeInExport,
		exp.ID, profileID,
	)
	if err != nil {
		return fmt.Errorf("failed to update experience: %w", err)
	}

	return nil
}

// GetExperience returns a single work experience by ID.
func (r *SQLiteRepository) GetExperience(profileID, expID int) (*models.ProfileExperience, error) {
	//nolint:exhaustruct,exhaustruct_v5 // scanned field by field below
	exp := &models.ProfileExperience{}

	err := r.db.QueryRowContext(
		context.Background(),
		"SELECT id, company, position, start_date, end_date, current, description, include_in_export "+
			"FROM experience WHERE id = ? AND profile_id = ?",
		expID, profileID,
	).Scan(&exp.ID, &exp.Company, &exp.Position, &exp.StartDate, &exp.EndDate, &exp.Current,
		&exp.Description, &exp.IncludeInExport)
	if err != nil {
		return nil, fmt.Errorf("failed to get experience: %w", err)
	}

	return exp, nil
}

// DeleteExperience deletes a work experience and its linked skills.
func (r *SQLiteRepository) DeleteExperience(profileID, expID int) error {
	return r.deleteEntityWithSkills("experience", expID, func(tx *sql.Tx) error {
		_, err := tx.ExecContext(
			context.Background(),
			"DELETE FROM experience WHERE id = ? AND profile_id = ?",
			expID, profileID,
		)

		return err //nolint:wrapcheck // wrapped by deleteEntityWithSkills
	})
}

// --- Education operations ---.

// AddEducation adds an education entry to a profile.
func (r *SQLiteRepository) AddEducation(profileID int, edu *models.ProfileEducation) error {
	result, err := r.db.ExecContext(
		context.Background(),
		"INSERT INTO education (profile_id, institution, degree, field_of_study, start_date, end_date, gpa, "+
			"include_in_export) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
		profileID, edu.Institution, edu.Degree, edu.FieldOfStudy, edu.StartDate, edu.EndDate, edu.GPA,
		edu.IncludeInExport,
	)
	if err != nil {
		return fmt.Errorf("failed to add education: %w", err)
	}

	id, err := result.LastInsertId()
	if err != nil {
		return fmt.Errorf("failed to get education ID: %w", err)
	}

	edu.ID = int(id)

	return nil
}

// UpdateEducation updates an education entry.
func (r *SQLiteRepository) UpdateEducation(profileID int, edu *models.ProfileEducation) error {
	_, err := r.db.ExecContext(
		context.Background(),
		"UPDATE education SET institution = ?, degree = ?, field_of_study = ?, start_date = ?, end_date = ?, gpa = ?, "+
			"include_in_export = ? WHERE id = ? AND profile_id = ?",
		edu.Institution, edu.Degree, edu.FieldOfStudy, edu.StartDate, edu.EndDate, edu.GPA, edu.IncludeInExport,
		edu.ID, profileID,
	)
	if err != nil {
		return fmt.Errorf("failed to update education: %w", err)
	}

	return nil
}

// GetEducation returns a single education entry by ID.
func (r *SQLiteRepository) GetEducation(profileID, eduID int) (*models.ProfileEducation, error) {
	//nolint:exhaustruct,exhaustruct_v5 // scanned field by field below
	edu := &models.ProfileEducation{}

	err := r.db.QueryRowContext(
		context.Background(),
		"SELECT id, institution, degree, field_of_study, start_date, end_date, gpa, include_in_export "+
			"FROM education WHERE id = ? AND profile_id = ?",
		eduID, profileID,
	).Scan(&edu.ID, &edu.Institution, &edu.Degree, &edu.FieldOfStudy, &edu.StartDate, &edu.EndDate,
		&edu.GPA, &edu.IncludeInExport)
	if err != nil {
		return nil, fmt.Errorf("failed to get education: %w", err)
	}

	return edu, nil
}

// DeleteEducation deletes an education entry and its linked skills.
func (r *SQLiteRepository) DeleteEducation(profileID, eduID int) error {
	return r.deleteEntityWithSkills("education", eduID, func(tx *sql.Tx) error {
		_, err := tx.ExecContext(
			context.Background(),
			"DELETE FROM education WHERE id = ? AND profile_id = ?",
			eduID, profileID,
		)

		return err //nolint:wrapcheck // wrapped by deleteEntityWithSkills
	})
}

// --- Project operations ---.

// AddProject adds a project to a profile.
func (r *SQLiteRepository) AddProject(profileID int, project *models.Project) error {
	result, err := r.db.ExecContext(
		context.Background(),
		"INSERT INTO projects (profile_id, name, description, start_date, end_date, include_in_export) "+
			"VALUES (?, ?, ?, ?, ?, ?)",
		profileID, project.Name, project.Description, project.StartDate, project.EndDate, project.IncludeInExport,
	)
	if err != nil {
		return fmt.Errorf("failed to add project: %w", err)
	}

	id, err := result.LastInsertId()
	if err != nil {
		return fmt.Errorf("failed to get project ID: %w", err)
	}

	project.ID = int(id)

	return nil
}

// UpdateProject updates a project.
func (r *SQLiteRepository) UpdateProject(profileID int, project *models.Project) error {
	_, err := r.db.ExecContext(
		context.Background(),
		"UPDATE projects SET name = ?, description = ?, start_date = ?, end_date = ?, include_in_export = ? "+
			"WHERE id = ? AND profile_id = ?",
		project.Name, project.Description, project.StartDate, project.EndDate, project.IncludeInExport,
		project.ID, profileID,
	)
	if err != nil {
		return fmt.Errorf("failed to update project: %w", err)
	}

	return nil
}

// GetProject returns a single project by ID.
func (r *SQLiteRepository) GetProject(profileID, projectID int) (*models.Project, error) {
	//nolint:exhaustruct,exhaustruct_v5 // scanned field by field below
	proj := &models.Project{}

	err := r.db.QueryRowContext(
		context.Background(),
		"SELECT id, name, description, start_date, end_date, include_in_export FROM projects WHERE id = ? AND profile_id = ?",
		projectID, profileID,
	).Scan(&proj.ID, &proj.Name, &proj.Description, &proj.StartDate, &proj.EndDate, &proj.IncludeInExport)
	if err != nil {
		return nil, fmt.Errorf("failed to get project: %w", err)
	}

	return proj, nil
}

// DeleteProject deletes a project and its linked skills.
func (r *SQLiteRepository) DeleteProject(profileID, projectID int) error {
	return r.deleteEntityWithSkills("project", projectID, func(tx *sql.Tx) error {
		_, err := tx.ExecContext(
			context.Background(),
			"DELETE FROM projects WHERE id = ? AND profile_id = ?",
			projectID, profileID,
		)

		return err //nolint:wrapcheck // wrapped by deleteEntityWithSkills
	})
}

// --- Entity skill links ---.

// LinkSkillToEntity links a skill (db or custom) to an experience, education or project.
func (r *SQLiteRepository) LinkSkillToEntity(entityType string, entityID int, skill models.SkillRef) error {
	source := skill.Source
	if source == "" {
		source = "db"
	}

	_, err := r.db.ExecContext(
		context.Background(),
		"INSERT OR IGNORE INTO entity_skills (entity_type, entity_id, skill_id, skill_source, skill_name) "+
			"VALUES (?, ?, ?, ?, ?)",
		entityType, entityID, skill.ID, source, skill.Name,
	)
	if err != nil {
		return fmt.Errorf("failed to link skill to entity: %w", err)
	}

	return nil
}

// UnlinkSkillFromEntity removes a skill link from an experience, education or project.
func (r *SQLiteRepository) UnlinkSkillFromEntity(entityType string, entityID, skillID int, source string) error {
	if source == "" {
		source = "db"
	}

	_, err := r.db.ExecContext(
		context.Background(),
		"DELETE FROM entity_skills WHERE entity_type = ? AND entity_id = ? AND skill_id = ? AND skill_source = ?",
		entityType, entityID, skillID, source,
	)
	if err != nil {
		return fmt.Errorf("failed to unlink skill from entity: %w", err)
	}

	return nil
}

// GetEntitySkills returns the skills linked to an experience, education or project.
func (r *SQLiteRepository) GetEntitySkills(entityType string, entityID int) ([]models.SkillRef, error) {
	var skills []models.SkillRef

	rows, err := r.db.QueryContext(
		context.Background(),
		"SELECT skill_id, skill_source, skill_name FROM entity_skills WHERE entity_type = ? AND entity_id = ? "+
			"ORDER BY skill_name",
		entityType, entityID,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get entity skills: %w", err)
	}

	defer func() { _ = rows.Close() }()

	for rows.Next() {
		//nolint:exhaustruct,exhaustruct_v5 // scanned field by field below
		skill := models.SkillRef{}

		err = rows.Scan(&skill.ID, &skill.Source, &skill.Name)
		if err != nil {
			return nil, fmt.Errorf("failed to scan entity skill: %w", err)
		}

		skills = append(skills, skill)
	}

	err = rows.Err()
	if err != nil {
		return nil, fmt.Errorf("failed to iterate entity skills: %w", err)
	}

	return skills, nil
}

// --- Custom skill operations ---.

// DeleteCustomSkill deletes a custom skill from a profile.
func (r *SQLiteRepository) DeleteCustomSkill(profileID, skillID int) error {
	_, err := r.db.ExecContext(
		context.Background(),
		"DELETE FROM custom_skills WHERE id = ? AND profile_id = ?",
		skillID, profileID,
	)
	if err != nil {
		return fmt.Errorf("failed to delete custom skill: %w", err)
	}

	return nil
}

// deleteEntityWithSkills deletes an entity's skill links and the entity itself
// in a single transaction.
//
//nolint:funcorder // pre-existing unexported helper, kept before new exported methods
func (r *SQLiteRepository) deleteEntityWithSkills(
	entityType string,
	entityID int,
	deleteEntity func(tx *sql.Tx) error,
) error {
	txn, err := r.db.BeginTx(context.Background(), nil)
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}

	defer func() { _ = txn.Rollback() }()

	_, err = txn.ExecContext(
		context.Background(),
		"DELETE FROM entity_skills WHERE entity_type = ? AND entity_id = ?",
		entityType, entityID,
	)
	if err != nil {
		return fmt.Errorf("failed to delete entity skills: %w", err)
	}

	err = deleteEntity(txn)
	if err != nil {
		return fmt.Errorf("failed to delete %s: %w", entityType, err)
	}

	err = txn.Commit()
	if err != nil {
		return fmt.Errorf("failed to commit transaction: %w", err)
	}

	return nil
}

// --- Single-profile operations ---.

// errProfileAlreadyExists is returned when trying to create a second profile.
var errProfileAlreadyExists = errors.New("profile already exists")

// ErrProfileNotFound is returned when no profile row exists.
var ErrProfileNotFound = errors.New("profile not found")

// GetSingleProfile returns the first (and only) profile, or errProfileNotFound if none exists.
func (r *SQLiteRepository) GetSingleProfile() (*models.Profile, error) {
	//nolint:exhaustruct,exhaustruct_v5 // scanned field by field below
	profile := &models.Profile{}

	err := r.db.QueryRowContext(
		context.Background(),
		"SELECT id, name, family_name, email, COALESCE(phone, '') AS phone FROM profiles ORDER BY id LIMIT 1",
	).Scan(&profile.ID, &profile.Name, &profile.FamilyName, &profile.Email, &profile.Phone)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrProfileNotFound
		}

		return nil, fmt.Errorf("failed to get single profile: %w", err)
	}

	return profile, nil
}

// HasProfile returns true when a profile row exists.
func (r *SQLiteRepository) HasProfile() (bool, error) {
	var count int

	err := r.db.QueryRowContext(context.Background(), "SELECT COUNT(*) FROM profiles").Scan(&count)
	if err != nil {
		return false, fmt.Errorf("failed to count profiles: %w", err)
	}

	return count > 0, nil
}

// CreateSingleProfile creates the profile only when none exists yet.
func (r *SQLiteRepository) CreateSingleProfile(profile *models.Profile) error {
	has, err := r.HasProfile()
	if err != nil {
		return err
	}

	if has {
		return errProfileAlreadyExists
	}

	return r.CreateProfile(profile)
}

// UpdateSingleProfile updates the first (and only) profile.
func (r *SQLiteRepository) UpdateSingleProfile(profile *models.Profile) error {
	existing, err := r.GetSingleProfile()
	if err != nil {
		return err
	}

	profile.ID = existing.ID

	return r.UpdateProfile(profile)
}

// migrateProfileColumns adds family_name and phone columns to the profiles
// table when upgrading from an older schema (SQLite has no ADD COLUMN IF NOT EXISTS).

// ListTemplates returns all uploaded templates, newest first.
func (r *SQLiteRepository) ListTemplates() ([]models.Template, error) {
	rows, err := r.db.QueryContext(
		context.Background(),
		"SELECT id, name, format, file_path, tag_count, created_at FROM templates ORDER BY created_at DESC, id DESC",
	)
	if err != nil {
		return nil, fmt.Errorf("failed to list templates: %w", err)
	}

	defer func() { _ = rows.Close() }()

	templates := make([]models.Template, 0)

	for rows.Next() {
		var (
			template  models.Template
			createdAt any
		)

		err = rows.Scan(&template.ID, &template.Name, &template.Format, &template.FilePath, &template.TagCount, &createdAt)
		if err != nil {
			return nil, fmt.Errorf("failed to scan template: %w", err)
		}

		if ts, ok := createdAt.(string); ok {
			template.CreatedAt = ts
		}

		templates = append(templates, template)
	}

	err = rows.Err()
	if err != nil {
		return templates, fmt.Errorf("failed to iterate templates: %w", err)
	}

	return templates, nil
}

// DeleteTemplate removes a template by ID.
func (r *SQLiteRepository) DeleteTemplate(id int) error {
	_, err := r.db.ExecContext(context.Background(), "DELETE FROM templates WHERE id = ?", id)
	if err != nil {
		return fmt.Errorf("failed to delete template: %w", err)
	}

	return nil
}

// --- Profile picture ---

// SetProfilePicture stores the picture file path for a profile.
func (r *SQLiteRepository) SetProfilePicture(profileID int, picturePath string) error {
	_, err := r.db.ExecContext(
		context.Background(),
		"UPDATE profiles SET picture_path = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
		picturePath, profileID,
	)
	if err != nil {
		return fmt.Errorf("failed to set profile picture: %w", err)
	}

	return nil
}

// GetProfilePicture returns the picture file path for a profile ("" if none).
func (r *SQLiteRepository) GetProfilePicture(profileID int) (string, error) {
	var picturePath any

	err := r.db.QueryRowContext(
		context.Background(),
		"SELECT picture_path FROM profiles WHERE id = ?",
		profileID,
	).Scan(&picturePath)
	if err != nil {
		return "", fmt.Errorf("failed to get profile picture: %w", err)
	}

	if path, ok := picturePath.(string); ok {
		return path, nil
	}

	return "", nil
}

// migrateResumeColumns adds filename and file_path to resumes if missing.

// UpdateTemplateFile persists the resolved file path and tag count of a template.
func (r *SQLiteRepository) UpdateTemplateFile(id int, filePath string, tagCount int) error {
	_, err := r.db.ExecContext(
		context.Background(),
		"UPDATE templates SET file_path = ?, tag_count = ? WHERE id = ?",
		filePath, tagCount, id,
	)
	if err != nil {
		return fmt.Errorf("failed to update template file: %w", err)
	}

	return nil
}

// migrateCustomSkillsColumns adds detection_only to custom_skills if missing.

// --- Templates ---

// CreateTemplate stores a resume template and sets its ID.
func (r *SQLiteRepository) CreateTemplate(template *models.Template) error {
	result, err := r.db.Exec( //nolint:noctx
		"INSERT INTO templates (name, format, file_path, tag_count) VALUES (?, ?, ?, ?)",
		template.Name, template.Format, template.FilePath, template.TagCount,
	)
	if err != nil {
		return fmt.Errorf("failed to insert template: %w", err)
	}

	id, err := result.LastInsertId()
	if err != nil {
		return fmt.Errorf("failed to get template ID: %w", err)
	}

	template.ID = int(id)

	return nil
}

func (r *SQLiteRepository) migrateProfileColumns() error {
	rows, err := r.db.QueryContext(context.Background(), "PRAGMA table_info(profiles)")
	if err != nil {
		return fmt.Errorf("failed to inspect profiles table: %w", err)
	}

	defer func() { _ = rows.Close() }()

	columns := make(map[string]bool)

	for rows.Next() {
		var (
			cid       int
			name      string
			ctype     string
			notnull   int
			dfltValue any
			pk        int
		)

		err = rows.Scan(&cid, &name, &ctype, &notnull, &dfltValue, &pk)
		if err != nil {
			return fmt.Errorf("failed to scan column info: %w", err)
		}

		columns[name] = true
	}

	err = rows.Err()
	if err != nil {
		return fmt.Errorf("failed to iterate columns: %w", err)
	}

	for column, ddl := range map[string]string{
		"family_name":  "ALTER TABLE profiles ADD COLUMN family_name TEXT NOT NULL DEFAULT ''",
		"phone":        "ALTER TABLE profiles ADD COLUMN phone TEXT",
		"picture_path": "ALTER TABLE profiles ADD COLUMN picture_path TEXT",
	} {
		if !columns[column] {
			_, err = r.db.ExecContext(context.Background(), ddl)
			if err != nil {
				return fmt.Errorf("failed to add %s column: %w", column, err)
			}
		}
	}

	return nil
}

func (r *SQLiteRepository) migrateCustomSkillsColumns() error {
	rows, err := r.db.QueryContext(context.Background(), "PRAGMA table_info(custom_skills)")
	if err != nil {
		return fmt.Errorf("failed to inspect custom_skills table: %w", err)
	}

	defer func() { _ = rows.Close() }()

	columns := make(map[string]bool)

	for rows.Next() {
		var (
			cid       int
			name      string
			ctype     string
			notnull   int
			dfltValue any
			pk        int
		)

		err = rows.Scan(&cid, &name, &ctype, &notnull, &dfltValue, &pk)
		if err != nil {
			return fmt.Errorf("failed to scan column info: %w", err)
		}

		columns[name] = true
	}

	err = rows.Err()
	if err != nil {
		return fmt.Errorf("failed to iterate columns: %w", err)
	}

	if !columns["detection_only"] {
		_, err = r.db.ExecContext(
			context.Background(),
			"ALTER TABLE custom_skills ADD COLUMN detection_only BOOLEAN DEFAULT FALSE",
		)
		if err != nil {
			return fmt.Errorf("failed to add detection_only column: %w", err)
		}
	}

	return nil
}

func (r *SQLiteRepository) migrateResumeColumns() error {
	rows, err := r.db.QueryContext(context.Background(), "PRAGMA table_info(resumes)")
	if err != nil {
		return fmt.Errorf("failed to inspect resumes table: %w", err)
	}

	defer func() { _ = rows.Close() }()

	columns := make(map[string]bool)

	for rows.Next() {
		var (
			cid       int
			name      string
			ctype     string
			notnull   int
			dfltValue any
			pk        int
		)

		err = rows.Scan(&cid, &name, &ctype, &notnull, &dfltValue, &pk)
		if err != nil {
			return fmt.Errorf("failed to scan column info: %w", err)
		}

		columns[name] = true
	}

	err = rows.Err()
	if err != nil {
		return fmt.Errorf("failed to iterate columns: %w", err)
	}

	if !columns["filename"] {
		_, err = r.db.ExecContext(context.Background(), "ALTER TABLE resumes ADD COLUMN filename TEXT")
		if err != nil {
			return fmt.Errorf("failed to add filename column: %w", err)
		}
	}

	if !columns["file_path"] {
		_, err = r.db.ExecContext(context.Background(), "ALTER TABLE resumes ADD COLUMN file_path TEXT")
		if err != nil {
			return fmt.Errorf("failed to add file_path column: %w", err)
		}
	}

	return nil
}

// migrateEntityIncludeColumns adds include_in_export to experience, education
// and projects tables when upgrading from an older schema.
func (r *SQLiteRepository) migrateEntityIncludeColumns() error {
	for _, table := range []string{"experience", "education", "projects"} {
		hasColumn, err := r.tableHasColumn(table, "include_in_export")
		if err != nil {
			return err
		}

		if !hasColumn {
			_, err = r.db.ExecContext(
				context.Background(),
				"ALTER TABLE "+table+" ADD COLUMN include_in_export BOOLEAN DEFAULT FALSE",
			)
			if err != nil {
				return fmt.Errorf("failed to add include_in_export column to %s: %w", table, err)
			}
		}
	}

	return nil
}

// tableHasColumn reports whether the given table has the named column.
func (r *SQLiteRepository) tableHasColumn(table, column string) (bool, error) {
	rows, err := r.db.QueryContext(context.Background(), "PRAGMA table_info("+table+")")
	if err != nil {
		return false, fmt.Errorf("failed to inspect %s table: %w", table, err)
	}

	defer func() { _ = rows.Close() }()

	for rows.Next() {
		var (
			cid       int
			name      string
			ctype     string
			notnull   int
			dfltValue any
			pk        int
		)

		err = rows.Scan(&cid, &name, &ctype, &notnull, &dfltValue, &pk)
		if err != nil {
			return false, fmt.Errorf("failed to scan column info: %w", err)
		}

		if name == column {
			return true, nil
		}
	}

	err = rows.Err()
	if err != nil {
		return false, fmt.Errorf("failed to iterate columns: %w", err)
	}

	return false, nil
}
