package models

import (
	"encoding/json"
	"testing"

	"github.com/stretchr/testify/assert"
)

// Test.ProfileJSON tests JSON serialization and deserialization of Profile.
func TestProfileJSON(t *testing.T) {
	t.Run("serializes profile to JSON", func(t *testing.T) {
		profile := &Profile{
			ID:    1,
			Name:  "Test User",
			Email: "test@example.com",
		}

		jsonData, err := json.Marshal(profile)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"name":"Test User"`)
		assert.Contains(t, string(jsonData), `"email":"test@example.com"`)
	})

	t.Run("deserializes profile from JSON", func(t *testing.T) {
		jsonStr := `{"id":1,"name":"Test User","email":"test@example.com"}`
		var profile Profile
		err := json.Unmarshal([]byte(jsonStr), &profile)
		assert.NoError(t, err)
		assert.Equal(t, 1, profile.ID)
		assert.Equal(t, "Test User", profile.Name)
		assert.Equal(t, "test@example.com", profile.Email)
	})
}

// Test.ProfileSkillJSON tests JSON serialization of ProfileSkill.
func TestProfileSkillJSON(t *testing.T) {
	t.Run("serializes profile skill to JSON", func(t *testing.T) {
		skill := ProfileSkill{
			ID:              1,
			SkillID:         100,
			SkillName:       "Go",
			SourceID:        1,
			TypeID:          1,
			Proficiency:     "Advanced",
			YearsExperience: 5,
			Notes:           "Primary language",
		}

		jsonData, err := json.Marshal(skill)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"skill_name":"Go"`)
		assert.Contains(t, string(jsonData), `"proficiency":"Advanced"`)
	})
}

// Test.ProfileExperienceJSON tests JSON serialization of ProfileExperience.
func TestProfileExperienceJSON(t *testing.T) {
	t.Run("serializes experience to JSON", func(t *testing.T) {
		exp := ProfileExperience{
			ID:          1,
			Company:     "Test Corp",
			Position:    "Software Engineer",
			StartDate:   "2020-01-01",
			EndDate:     "2024-12-31",
			Current:     false,
			Description: "Developed software solutions",
		}

		jsonData, err := json.Marshal(exp)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"company":"Test Corp"`)
		assert.Contains(t, string(jsonData), `"position":"Software Engineer"`)
	})
}

// Test.ProfileEducationJSON tests JSON serialization of ProfileEducation.
func TestProfileEducationJSON(t *testing.T) {
	t.Run("serializes education to JSON", func(t *testing.T) {
		edu := ProfileEducation{
			ID:           1,
			Institution:  "Test University",
			Degree:       "Bachelor of Science",
			FieldOfStudy: "Computer Science",
			StartDate:    "2016-09-01",
			EndDate:      "2020-06-30",
			GPA:          3.8,
		}

		jsonData, err := json.Marshal(edu)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"institution":"Test University"`)
		assert.Contains(t, string(jsonData), `"degree":"Bachelor of Science"`)
	})
}

// Test.JobOfferJSON tests JSON serialization of JobOffer.
func TestJobOfferJSON(t *testing.T) {
	t.Run("serializes job offer to JSON", func(t *testing.T) {
		offer := JobOffer{
			ID:           1,
			Title:        "Software Engineer",
			Company:      "Test Company",
			Description:  "We are looking for a software engineer",
			Requirements: "5+ years of Go experience",
			Location:     "San Francisco, CA",
			URL:          "https://example.com/job",
			Source:       "LinkedIn",
		}

		jsonData, err := json.Marshal(offer)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"title":"Software Engineer"`)
		assert.Contains(t, string(jsonData), `"company":"Test Company"`)
	})
}

// Test.CustomSkillJSON tests JSON serialization of CustomSkill.
func TestCustomSkillJSON(t *testing.T) {
	t.Run("serializes custom skill to JSON", func(t *testing.T) {
		skill := CustomSkill{
			ID:              1,
			Name:            "Custom Skill",
			Category:        "Other",
			Proficiency:     "Intermediate",
			YearsExperience: 2,
			CreatedAt:       "2024-01-01",
		}

		jsonData, err := json.Marshal(skill)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"name":"Custom Skill"`)
		assert.Contains(t, string(jsonData), `"category":"Other"`)
	})
}

// Test.KeywordExtractionRequestJSON tests JSON serialization of KeywordExtractionRequest.
func TestKeywordExtractionRequestJSON(t *testing.T) {
	t.Run("serializes keyword extraction request to JSON", func(t *testing.T) {
		req := KeywordExtractionRequest{
			Text: "Go Python JavaScript Docker",
		}

		jsonData, err := json.Marshal(req)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"text":"Go Python JavaScript Docker"`)
	})
}

// Test.MatchRequestJSON tests JSON serialization of MatchRequest.
func TestMatchRequestJSON(t *testing.T) {
	t.Run("serializes match request to JSON", func(t *testing.T) {
		req := MatchRequest{
			ProfileID:  1,
			Keywords:   []string{"Go", "Python", "Docker"},
			JobOfferID: 100,
		}

		jsonData, err := json.Marshal(req)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"profile_id":1`)
		assert.Contains(t, string(jsonData), `"keywords":["Go","Python","Docker"]`)
	})
}

// Test.ResumeJSON tests JSON serialization of Resume.
func TestResumeJSON(t *testing.T) {
	t.Run("serializes resume to JSON", func(t *testing.T) {
		resume := Resume{
			ID:         1,
			ProfileID:  1,
			JobOfferID: 100,
			Content:    "Resume content here",
			Format:     "text",
			Filename:   "resume.txt",
			CreatedAt:  "2024-01-01",
		}

		jsonData, err := json.Marshal(resume)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"content":"Resume content here"`)
		assert.Contains(t, string(jsonData), `"format":"text"`)
	})
}

// Test.SkillUpdateJSON tests JSON serialization of SkillUpdate.
func TestSkillUpdateJSON(t *testing.T) {
	t.Run("serializes skill update to JSON", func(t *testing.T) {
		update := SkillUpdate{
			Name:        "New Skill",
			Category:    "Technical",
			TypeName:    "Tool",
			Proficiency: "Advanced",
			Years:       5,
		}

		jsonData, err := json.Marshal(update)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"name":"New Skill"`)
		assert.Contains(t, string(jsonData), `"proficiency":"Advanced"`)
	})
}

// Test.DatabaseConfigJSON tests JSON serialization of DatabaseConfig.
func TestDatabaseConfigJSON(t *testing.T) {
	t.Run("serializes database config to JSON", func(t *testing.T) {
		config := DatabaseConfig{
			SQLitePath: "/path/to/sqlite.db",
			SQLDSN:     "host=localhost user=test password=test dbname=test sslmode=disable",
		}

		jsonData, err := json.Marshal(config)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"sqlite_path":"/path/to/sqlite.db"`)
	})
}

// Test.AppConfigJSON tests JSON serialization of AppConfig.
func TestAppConfigJSON(t *testing.T) {
	t.Run("serializes app config to JSON", func(t *testing.T) {
		config := AppConfig{
			Port:       "8080",
			SQLitePath: "/path/to/sqlite.db",
			SQLDSN:     "host=localhost dbname=test",
		}

		jsonData, err := json.Marshal(config)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"port":"8080"`)
	})
}
