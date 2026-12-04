package repository

import (
	"database/sql"
	"os"
	"path/filepath"
	"testing"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	_ "github.com/mattn/go-sqlite3"
	"github.com/stretchr/testify/assert"
)

// setupTestDB creates an in-memory SQLite database for testing.
func setupTestDB(t *testing.T) *sql.DB {
	t.Helper()

	// Create an in-memory database
	db, err := sql.Open("sqlite3", ":memory:")
	if err != nil {
		t.Fatalf("Failed to open test database: %v", err)
	}

	// Enable WAL mode for better performance
	_, err = db.Exec("PRAGMA journal_mode=WAL;")
	if err != nil {
		t.Fatalf("Failed to set journal mode: %v", err)
	}

	// Initialize schema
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
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
		UNIQUE(profile_id, name COLLATE NOCASE)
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
	`

	_, err = db.Exec(schema)
	if err != nil {
		t.Fatalf("Failed to create schema: %v", err)
	}

	return db
}

// Test.NewSQLiteRepository tests the NewSQLiteRepository function.
func TestNewSQLiteRepository(t *testing.T) {
	t.Run("creates new repository", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		assert.NotNil(t, repo)
		defer repo.Close()

		assert.Equal(t, dbPath, repo.GetDBPath())
	})

	t.Run("creates directory if it does not exist", func(t *testing.T) {
		tmpDir := t.TempDir()
		nestedDir := filepath.Join(tmpDir, "nested", "dir")
		dbPath := filepath.Join(nestedDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		assert.NotNil(t, repo)
		defer repo.Close()

		// Check that directory was created
		_, err = os.Stat(nestedDir)
		assert.NoError(t, err)
	})
}

// Test.SQLiteRepository_CreateProfile tests the CreateProfile method.
func TestSQLiteRepository_CreateProfile(t *testing.T) {
	t.Run("creates profile successfully", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		profile := &models.Profile{
			Name:  "Test User",
			Email: "test@example.com",
		}

		err = repo.CreateProfile(profile)
		assert.NoError(t, err)
		assert.NotZero(t, profile.ID)
	})

	t.Run("creates profile with skills and experience", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		profile := &models.Profile{
			Name:  "Test User",
			Email: "test@example.com",
			Skills: []models.ProfileSkill{
				{
					SkillID:         1,
					SkillName:       "Go",
					SourceID:        1,
					TypeID:          1,
					Proficiency:     "Advanced",
					YearsExperience: 5,
				},
			},
			Experience: []models.ProfileExperience{
				{
					Company:   "Test Corp",
					Position:  "Developer",
					StartDate: "2020-01-01",
					EndDate:   "2024-12-31",
				},
			},
		}

		err = repo.CreateProfile(profile)
		assert.NoError(t, err)
		assert.NotZero(t, profile.ID)

		// Verify profile was created
		createdProfile, err := repo.GetProfile(profile.ID)
		assert.NoError(t, err)
		assert.Equal(t, profile.Name, createdProfile.Name)
		assert.Equal(t, profile.Email, createdProfile.Email)
	})
}

// Test.SQLiteRepository_GetProfile tests the GetProfile method.
func TestSQLiteRepository_GetProfile(t *testing.T) {
	t.Run("gets profile by ID", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		// Create a profile
		profile := &models.Profile{
			Name:  "Test User",
			Email: "test@example.com",
		}
		err = repo.CreateProfile(profile)
		assert.NoError(t, err)

		// Get the profile
		createdProfile, err := repo.GetProfile(profile.ID)
		assert.NoError(t, err)
		assert.NotNil(t, createdProfile)
		assert.Equal(t, profile.ID, createdProfile.ID)
		assert.Equal(t, profile.Name, createdProfile.Name)
		assert.Equal(t, profile.Email, createdProfile.Email)
	})

	t.Run("returns error for non-existent profile", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		_, err = repo.GetProfile(9999)
		assert.Error(t, err)
	})
}

// Test.SQLiteRepository_GetAllProfiles tests the GetAllProfiles method.
func TestSQLiteRepository_GetAllProfiles(t *testing.T) {
	t.Run("gets all profiles", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		// Create multiple profiles
		profile1 := &models.Profile{Name: "User 1", Email: "user1@test.com"}
		profile2 := &models.Profile{Name: "User 2", Email: "user2@test.com"}

		err = repo.CreateProfile(profile1)
		assert.NoError(t, err)
		err = repo.CreateProfile(profile2)
		assert.NoError(t, err)

		// Get all profiles
		profiles, err := repo.GetAllProfiles()
		assert.NoError(t, err)
		assert.Len(t, profiles, 2)
	})

	t.Run("returns empty list when no profiles exist", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		profiles, err := repo.GetAllProfiles()
		assert.NoError(t, err)
		assert.Empty(t, profiles)
	})
}

// Test.SQLiteRepository_UpdateProfile tests the UpdateProfile method.
func TestSQLiteRepository_UpdateProfile(t *testing.T) {
	t.Run("updates profile successfully", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		// Create a profile
		profile := &models.Profile{
			Name:  "Test User",
			Email: "test@example.com",
		}
		err = repo.CreateProfile(profile)
		assert.NoError(t, err)

		// Update the profile
		profile.Name = "Updated User"
		profile.Email = "updated@example.com"
		err = repo.UpdateProfile(profile)
		assert.NoError(t, err)

		// Verify update
		updatedProfile, err := repo.GetProfile(profile.ID)
		assert.NoError(t, err)
		assert.Equal(t, "Updated User", updatedProfile.Name)
		assert.Equal(t, "updated@example.com", updatedProfile.Email)
	})
}

// Test.SQLiteRepository_AddCustomSkill tests the AddCustomSkill method.
func TestSQLiteRepository_AddCustomSkill(t *testing.T) {
	t.Run("adds custom skill to profile", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		// Create a profile
		profile := &models.Profile{
			Name:  "Test User",
			Email: "test@example.com",
		}
		err = repo.CreateProfile(profile)
		assert.NoError(t, err)

		// Add a custom skill
		skill := &models.CustomSkill{
			Name:            "Custom Skill",
			Category:        "Other",
			Proficiency:     "Intermediate",
			YearsExperience: 2,
		}
		err = repo.AddCustomSkill(profile.ID, skill)
		assert.NoError(t, err)

		// Verify skill was added
		skills, err := repo.GetProfileCustomSkills(profile.ID)
		assert.NoError(t, err)
		assert.Len(t, skills, 1)
		assert.Equal(t, "Custom Skill", skills[0].Name)
	})
}

// Test.SQLiteRepository_CheckCustomSkillExists tests the CheckCustomSkillExists method.
func TestSQLiteRepository_CheckCustomSkillExists(t *testing.T) {
	t.Run("returns true for existing skill", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		// Create a profile
		profile := &models.Profile{
			Name:  "Test User",
			Email: "test@example.com",
		}
		err = repo.CreateProfile(profile)
		assert.NoError(t, err)

		// Add a custom skill
		skill := &models.CustomSkill{
			Name:            "Test Skill",
			Category:        "Other",
			Proficiency:     "Beginner",
			YearsExperience: 1,
		}
		err = repo.AddCustomSkill(profile.ID, skill)
		assert.NoError(t, err)

		// Check if skill exists
		exists, err := repo.CheckCustomSkillExists(profile.ID, "Test Skill")
		assert.NoError(t, err)
		assert.True(t, exists)
	})

	t.Run("returns false for non-existing skill", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		// Create a profile
		profile := &models.Profile{
			Name:  "Test User",
			Email: "test@example.com",
		}
		err = repo.CreateProfile(profile)
		assert.NoError(t, err)

		// Check for non-existing skill
		exists, err := repo.CheckCustomSkillExists(profile.ID, "Non-Existent Skill")
		assert.NoError(t, err)
		assert.False(t, exists)
	})
}

// Test.SQLiteRepository_SaveJobOffer tests the SaveJobOffer method.
func TestSQLiteRepository_SaveJobOffer(t *testing.T) {
	t.Run("saves job offer successfully", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		offer := &models.JobOffer{
			Title:        "Software Engineer",
			Company:      "Test Company",
			Description:  "Test description",
			Requirements: "Test requirements",
			Location:     "Test Location",
			URL:          "https://example.com/job",
			Source:       "Test Source",
		}

		err = repo.SaveJobOffer(offer)
		assert.NoError(t, err)
		assert.NotZero(t, offer.ID)
	})
}

// Test.SQLiteRepository_SaveKeywords tests the SaveKeywords method.
func TestSQLiteRepository_SaveKeywords(t *testing.T) {
	t.Run("saves keywords for job offer", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		// Create a job offer
		offer := &models.JobOffer{
			Title:       "Test Job",
			Company:     "Test Company",
			Description: "Test",
		}
		err = repo.SaveJobOffer(offer)
		assert.NoError(t, err)

		// Save keywords
		keywords := []string{"Go", "Python", "Docker"}
		err = repo.SaveKeywords(offer.ID, keywords)
		assert.NoError(t, err)

		// Verify keywords were saved
		savedKeywords, err := repo.GetKeywords(offer.ID)
		assert.NoError(t, err)
		assert.ElementsMatch(t, keywords, savedKeywords)
	})
}

// Test.SQLiteRepository_SaveResume tests the SaveResume method.
func TestSQLiteRepository_SaveResume(t *testing.T) {
	t.Run("saves resume successfully", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)
		defer repo.Close()

		resume := &models.Resume{
			ProfileID:  1,
			JobOfferID: 1,
			Content:    "Test resume content",
			Format:     "text",
		}

		err = repo.SaveResume(resume)
		assert.NoError(t, err)
	})
}

// Test.SQLiteRepository_Close tests the Close method.
func TestSQLiteRepository_Close(t *testing.T) {
	t.Run("closes database connection", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "test.db")

		repo, err := NewSQLiteRepository(dbPath)
		assert.NoError(t, err)

		err = repo.Close()
		assert.NoError(t, err)
	})
}
