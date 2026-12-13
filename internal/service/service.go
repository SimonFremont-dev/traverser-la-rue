package service

import (
	"errors"
	"fmt"
	"strings"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/keyword"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/repository"
)

// errSkillNotFound is returned when a skill name cannot be resolved in the dictionary.
var errSkillNotFound = errors.New("skill not found in dictionary")

// Service handles business logic
type Service struct {
	repo      *repository.SQLiteRepository
	sqlRepo   *repository.SQLRepository
	extractor *keyword.Extractor
}

// NewService creates a new service
func NewService(repo *repository.SQLiteRepository, sqlRepo *repository.SQLRepository) *Service {
	// Initialize keyword extractor with technical keywords
	categories := map[string][]string{}
	extractor := keyword.NewExtractor(categories)

	return &Service{
		repo:      repo,
		sqlRepo:   sqlRepo,
		extractor: extractor,
	}
}

// ExtractKeywords extracts keywords from text

func (s *Service) ExtractKeywords(text string) ([]string, error) {
	keywords := s.extractor.ExtractTechnicalKeywords(text, s.dbSkillNames())
	return keywords, nil
}

// ExtractAndStandardizeKeywords extracts keywords and tries to map them to standardized skills
func (s *Service) ExtractAndStandardizeKeywords(text string) ([]models.StandardizedSkill, error) {
	keywords := s.extractor.ExtractTechnicalKeywords(text, s.dbSkillNames())

	// For now, just return as standardized skills with empty skill info
	// This will be enhanced when we have the SQL repository connected
	var result []models.StandardizedSkill
	for _, kw := range keywords {
		result = append(result, models.StandardizedSkill{
			Keyword:    kw,
			SkillType:  "custom",
			SkillName:  kw,
			Confidence: 0.8,
		})
	}

	return result, nil
}

// MatchProfileToKeywords matches a profile against extracted keywords
const (
	matchScoreExact   = 100.0
	matchScorePartial = 80.0
)

func (s *Service) MatchProfileToKeywords(profileID int, keywords []string) (*models.MatchResponse, error) {
	// Get profile
	profile, err := s.repo.GetProfile(profileID)
	if err != nil {
		return nil, fmt.Errorf("failed to get profile: %w", err)
	}

	var matchedSkills []models.MatchedSkill
	var unmatchedKeywords []string
	var missingSkills []models.StandardizedSkill

	// Index custom skills by lowercased name for exact-match lookup
	profileCustomSkills := make(map[string]models.CustomSkill)
	for _, skill := range profile.CustomSkills {
		profileCustomSkills[strings.ToLower(skill.Name)] = skill
	}

	// Collect every skill name the profile has (custom, DB, entity-linked)
	// so keywords can match any of them, not just custom skills.
	allRefs := profileSkillRefs(profile)
	skillNames := make(map[string]models.SkillRef, len(allRefs))

	for _, ref := range allRefs {
		skillNames[strings.ToLower(ref.Name)] = ref
	}

	// Check each keyword

	for _, kw := range keywords {
		kwLower := strings.ToLower(kw)

		// Exact match against any profile skill (custom, DB, or entity-linked)
		if ref, exists := skillNames[kwLower]; exists {
			matchedSkills = append(matchedSkills, models.MatchedSkill{
				ProfileSkillID:  0,
				Skill:           models.Skill{}, //nolint:exhaustruct,exhaustruct_v5 // zero-value embedded skill
				SkillType:       ref.Source,
				SkillID:         ref.ID,
				SkillName:       ref.Name,
				Proficiency:     "",
				YearsExperience: 0,
				MatchScore:      matchScoreExact,
				MatchType:       "exact",
			})

			continue
		}

		// Partial match: keyword contained in a skill name or vice versa
		found := false

		for _, ref := range allRefs {
			refLower := strings.ToLower(ref.Name)
			if strings.Contains(refLower, kwLower) || strings.Contains(kwLower, refLower) {
				matchedSkills = append(matchedSkills, models.MatchedSkill{
					ProfileSkillID:  0,
					Skill:           models.Skill{}, //nolint:exhaustruct,exhaustruct_v5 // zero-value embedded skill
					SkillType:       ref.Source,
					SkillID:         ref.ID,
					SkillName:       ref.Name,
					Proficiency:     "",
					YearsExperience: 0,
					MatchScore:      matchScorePartial,
					MatchType:       "partial",
				})
				found = true

				break
			}
		}

		if !found {
			if customSkill, exists := profileCustomSkills[kwLower]; exists {
				matchedSkills = append(matchedSkills, models.MatchedSkill{
					ProfileSkillID:  customSkill.ID,
					Skill:           models.Skill{}, //nolint:exhaustruct,exhaustruct_v5 // zero-value embedded skill
					SkillType:       "custom",
					SkillID:         customSkill.ID,
					SkillName:       customSkill.Name,
					Proficiency:     customSkill.Proficiency,
					YearsExperience: customSkill.YearsExperience,
					MatchScore:      matchScoreExact,
					MatchType:       "exact",
				})

				continue
			}

			unmatchedKeywords = append(unmatchedKeywords, kw)
			missingSkills = append(missingSkills, models.StandardizedSkill{
				Keyword:    kw,
				Skill:      models.Skill{}, //nolint:exhaustruct,exhaustruct_v5 // zero-value embedded skill
				SkillID:    0,
				SkillType:  "unknown",
				SkillName:  kw,
				Confidence: 0.0,
			})
		}
	}

	return &models.MatchResponse{
		Profile:           profile,
		MatchedSkills:     matchedSkills,
		CommonSkills:      commonSkills(profile, keywords),
		UnmatchedKeywords: unmatchedKeywords,
		MissingSkills:     missingSkills,
	}, nil
}

// commonSkills returns the profile skills (dictionary, custom and entity-linked)
// whose name matches one of the given keywords (case-insensitive).
func commonSkills(profile *models.Profile, keywords []string) []models.SkillRef {
	if len(keywords) == 0 {
		return nil
	}

	keywordSet := make(map[string]bool, len(keywords))
	for _, kw := range keywords {
		keywordSet[strings.ToLower(kw)] = true
	}

	var result []models.SkillRef

	seen := make(map[models.SkillRef]bool)

	for _, ref := range profileSkillRefs(profile) {
		if keywordSet[strings.ToLower(ref.Name)] && !seen[ref] {
			seen[ref] = true

			result = append(result, ref)
		}
	}

	return result
}

// profileSkillRefs collects every skill reference of a profile: dictionary
// skills, custom skills and the skills linked to experiences, education and
// projects.
func profileSkillRefs(profile *models.Profile) []models.SkillRef {
	var refs []models.SkillRef

	for _, skill := range profile.Skills {
		refs = append(refs, models.SkillRef{ID: skill.SkillID, Name: skill.SkillName, Source: "db"})
	}

	for _, skill := range profile.CustomSkills {
		refs = append(refs, models.SkillRef{ID: skill.ID, Name: skill.Name, Source: "custom"})
	}

	linked := make([][]models.SkillRef, 0, len(profile.Experience)+len(profile.Education)+len(profile.Projects))
	for _, exp := range profile.Experience {
		linked = append(linked, exp.Skills)
	}

	for _, edu := range profile.Education {
		linked = append(linked, edu.Skills)
	}

	for _, proj := range profile.Projects {
		linked = append(linked, proj.Skills)
	}

	for _, skills := range linked {
		refs = append(refs, skills...)
	}

	return refs
}

// AddMissingSkill adds a skill to a profile after user confirmation
func (s *Service) AddMissingSkill(profileID int, skillName string, skillData *models.SkillUpdate) error {
	// Check if skill already exists
	exists, err := s.repo.CheckCustomSkillExists(profileID, skillName)
	if err != nil {
		return fmt.Errorf("failed to check skill: %w", err)
	}

	if exists {
		return fmt.Errorf("skill already exists")
	}

	// Create custom skill from update data
	skill := &models.CustomSkill{
		Name:            skillName,
		Category:        skillData.Category,
		Proficiency:     skillData.Proficiency,
		YearsExperience: skillData.Years,
	}

	// Add skill to profile
	if err := s.repo.AddCustomSkill(profileID, skill); err != nil {
		return fmt.Errorf("failed to add skill: %w", err)
	}

	return nil
}

// GenerateResume generates a simple text resume based on profile and matched keywords
func (s *Service) GenerateResume(profileID int, keywords []string, includeUnmatched bool) (string, error) {
	// Get profile
	profile, err := s.repo.GetProfile(profileID)
	if err != nil {
		return "", fmt.Errorf("failed to get profile: %w", err)
	}

	// Perform matching
	matchResult, err := s.MatchProfileToKeywords(profileID, keywords)
	if err != nil {
		return "", fmt.Errorf("failed to match: %w", err)
	}

	// Build resume content
	var sb strings.Builder

	// Header
	sb.WriteString(fmt.Sprintf("=%s\n\n", strings.Repeat("=", 50)))
	sb.WriteString(fmt.Sprintf("Name: %s\n", profile.Name))
	sb.WriteString(fmt.Sprintf("Email: %s\n", profile.Email))
	sb.WriteString("\n")

	// Experience
	if len(profile.Experience) > 0 {
		sb.WriteString("EXPERIENCE\n")
		sb.WriteString(strings.Repeat("-", 50) + "\n")
		for _, exp := range profile.Experience {
			sb.WriteString(fmt.Sprintf("\n%s at %s\n", exp.Position, exp.Company))
			sb.WriteString(fmt.Sprintf("  %s - %s\n", exp.StartDate, exp.EndDate))
			if exp.Description != "" {
				sb.WriteString(fmt.Sprintf("  %s\n", exp.Description))
			}
		}
		sb.WriteString("\n")
	}

	// Education
	if len(profile.Education) > 0 {
		sb.WriteString("EDUCATION\n")
		sb.WriteString(strings.Repeat("-", 50) + "\n")
		for _, edu := range profile.Education {
			sb.WriteString(fmt.Sprintf("\n%s in %s\n", edu.Degree, edu.FieldOfStudy))
			sb.WriteString(fmt.Sprintf("  %s, %s - %s\n", edu.Institution, edu.StartDate, edu.EndDate))
		}
		sb.WriteString("\n")
	}

	// Skills section
	sb.WriteString("SKILLS\n")
	sb.WriteString(strings.Repeat("-", 50) + "\n")

	// Matched skills
	if len(matchResult.MatchedSkills) > 0 {
		sb.WriteString("\nMatched Skills:\n")
		for _, skill := range matchResult.MatchedSkills {
			proficiency := skill.Proficiency
			if proficiency == "" {
				proficiency = "Proficient"
			}
			sb.WriteString(fmt.Sprintf("  - %s (%s, %d years)\n", skill.SkillName, proficiency, skill.YearsExperience))
		}
	}

	// Other custom skills from profile
	if len(profile.CustomSkills) > len(matchResult.MatchedSkills) {
		sb.WriteString("\nOther Skills:\n")
		matchedSkillNames := make(map[string]bool)
		for _, skill := range matchResult.MatchedSkills {
			matchedSkillNames[skill.SkillName] = true
		}
		for _, skill := range profile.CustomSkills {
			if !matchedSkillNames[skill.Name] {
				proficiency := skill.Proficiency
				if proficiency == "" {
					proficiency = "Proficient"
				}
				sb.WriteString(fmt.Sprintf("  - %s (%s, %d years)\n", skill.Name, proficiency, skill.YearsExperience))
			}
		}
	}

	// If includeUnmatched, show unmatched keywords as potential skills
	if includeUnmatched && len(matchResult.UnmatchedKeywords) > 0 {
		sb.WriteString("\nPotential Skills to Add:\n")
		for _, kw := range matchResult.UnmatchedKeywords {
			sb.WriteString(fmt.Sprintf("  - %s\n", kw))
		}
	}

	sb.WriteString("\n" + strings.Repeat("=", 50) + "\n")

	return sb.String(), nil
}

// ProcessJobOffer processes a job offer: extracts keywords, matches to profile, and generates resume
func (s *Service) ProcessJobOffer(profileID int, jobOffer *models.JobOffer) (*models.MatchResponse, string, error) {
	// Save job offer to SQLite
	if err := s.repo.SaveJobOffer(jobOffer); err != nil {
		return nil, "", fmt.Errorf("failed to save job offer: %w", err)
	}

	// Extract keywords from job offer
	keywords := s.extractor.ExtractTechnicalKeywords(jobOffer.Description+" "+jobOffer.Requirements, s.dbSkillNames())

	// Save keywords
	if err := s.repo.SaveKeywords(jobOffer.ID, keywords); err != nil {
		return nil, "", fmt.Errorf("failed to save keywords: %w", err)
	}

	// Match profile to keywords
	matchResult, err := s.MatchProfileToKeywords(profileID, keywords)
	if err != nil {
		return nil, "", fmt.Errorf("failed to match: %w", err)
	}

	// Generate resume
	resumeContent, err := s.GenerateResume(profileID, keywords, true)
	if err != nil {
		return nil, "", fmt.Errorf("failed to generate resume: %w", err)
	}

	return matchResult, resumeContent, nil
}

// SaveResume saves a resume
func (s *Service) SaveResume(resume *models.Resume) error {
	if err := s.repo.SaveResume(resume); err != nil {
		return fmt.Errorf("failed to save resume: %w", err)
	}
	return nil
}

// GetAllProfiles returns all profiles
func (s *Service) GetAllProfiles() ([]*models.Profile, error) {
	return s.repo.GetAllProfiles()
}

// ErrNoProfile is returned when no profile exists in the database yet.
var ErrNoProfile = errors.New("no profile exists")

// errProfileExists is returned when a profile already exists.
var errProfileExists = errors.New("profile already exists")

// GetSingleProfile returns the single profile, or ErrNoProfile when none exists.
func (s *Service) GetSingleProfile() (*models.Profile, error) {
	profile, err := s.repo.GetSingleProfile()
	if err != nil {
		if errors.Is(err, repository.ErrProfileNotFound) {
			return nil, ErrNoProfile
		}

		return nil, fmt.Errorf("failed to get single profile: %w", err)
	}

	// Load full profile with nested data
	full, err := s.repo.GetProfile(profile.ID)
	if err != nil {
		return nil, fmt.Errorf("failed to load full profile: %w", err)
	}

	return full, nil
}

// CreateSingleProfile creates the profile only when none exists yet.
func (s *Service) CreateSingleProfile(profile *models.Profile) error {
	has, err := s.repo.HasProfile()
	if err != nil {
		return fmt.Errorf("failed to check profile existence: %w", err)
	}

	if has {
		return errProfileExists
	}

	return wrapRepoOp("failed to create profile", s.repo.CreateProfile(profile))
}

// UpdateSingleProfile updates the single profile.
func (s *Service) UpdateSingleProfile(profile *models.Profile) error {
	existing, err := s.repo.GetSingleProfile()
	if err != nil {
		return fmt.Errorf("failed to get single profile: %w", err)
	}

	profile.ID = existing.ID

	return wrapRepoOp("failed to update profile", s.repo.UpdateProfile(profile))
}

// GetProfileSkills returns all custom skills for a profile
func (s *Service) GetProfileSkills(profileID int) ([]models.CustomSkill, error) {
	return s.repo.GetProfileCustomSkills(profileID)
}

// GetAllSkills returns all skills from the SQL database
func (s *Service) GetAllSkills() ([]models.SkillWithDetails, error) {
	if s.sqlRepo == nil {
		// Return empty array if SQL repository is not configured
		return []models.SkillWithDetails{}, nil
	}

	// Create skill repository
	skillRepo := repository.NewSkillSQLRepository(s.sqlRepo.DB())
	skills, err := skillRepo.GetAllSkills()
	if err != nil {
		return nil, err
	}

	// Convert []*models.SkillWithDetails to []models.SkillWithDetails
	result := make([]models.SkillWithDetails, len(skills))
	for i, skill := range skills {
		if skill != nil {
			result[i] = *skill
		}
	}
	return result, nil
}

// CreateProfile creates a new profile in SQLite
func (s *Service) CreateProfile(profile *models.Profile) error {
	return wrapRepoOp("failed to create profile", s.repo.CreateProfile(profile))
}

// UpdateProfile updates a profile in SQLite
func (s *Service) UpdateProfile(profile *models.Profile) error {
	return wrapRepoOp("failed to update profile", s.repo.UpdateProfile(profile))
}

// Service-level constants for export and search.
const (
	// searchSkillsLimit caps the number of dictionary skills returned by a search.
	searchSkillsLimit = 20
	// sectionRuleLength is the length of the separator line between export sections.
	sectionRuleLength = 50
)

// errSkillAlreadyExists is returned when creating a custom skill that already exists.
var errSkillAlreadyExists = errors.New("skill already exists")

// wrapRepoOp wraps a repository operation error with the operation name.
func wrapRepoOp(op string, err error) error {
	if err == nil {
		return nil
	}

	return fmt.Errorf("%s: %w", op, err)
}

// GetProfile returns the full profile with nested experiences, education,
// projects, custom skills and their linked skills.
func (s *Service) GetProfile(profileID int) (*models.Profile, error) {
	profile, err := s.repo.GetProfile(profileID)
	if err != nil {
		return nil, fmt.Errorf("failed to get profile: %w", err)
	}

	return profile, nil
}

// --- Experience operations ---.

// AddExperience adds a work experience to a profile.
func (s *Service) AddExperience(profileID int, exp *models.ProfileExperience) error {
	return wrapRepoOp("failed to add experience", s.repo.AddExperience(profileID, exp))
}

// UpdateExperience updates a work experience.
func (s *Service) UpdateExperience(profileID int, exp *models.ProfileExperience) error {
	return wrapRepoOp("failed to update experience", s.repo.UpdateExperience(profileID, exp))
}

// DeleteExperience deletes a work experience.
func (s *Service) DeleteExperience(profileID, expID int) error {
	return wrapRepoOp("failed to delete experience", s.repo.DeleteExperience(profileID, expID))
}

// --- Education operations ---.

// AddEducation adds an education entry to a profile.
func (s *Service) AddEducation(profileID int, edu *models.ProfileEducation) error {
	return wrapRepoOp("failed to add education", s.repo.AddEducation(profileID, edu))
}

// UpdateEducation updates an education entry.
func (s *Service) UpdateEducation(profileID int, edu *models.ProfileEducation) error {
	return wrapRepoOp("failed to update education", s.repo.UpdateEducation(profileID, edu))
}

// DeleteEducation deletes an education entry.
func (s *Service) DeleteEducation(profileID, eduID int) error {
	return wrapRepoOp("failed to delete education", s.repo.DeleteEducation(profileID, eduID))
}

// --- Project operations ---.

// AddProject adds a project to a profile.
func (s *Service) AddProject(profileID int, project *models.Project) error {
	return wrapRepoOp("failed to add project", s.repo.AddProject(profileID, project))
}

// UpdateProject updates a project.
func (s *Service) UpdateProject(profileID int, project *models.Project) error {
	return wrapRepoOp("failed to update project", s.repo.UpdateProject(profileID, project))
}

// DeleteProject deletes a project.
func (s *Service) DeleteProject(profileID, projectID int) error {
	return wrapRepoOp("failed to delete project", s.repo.DeleteProject(profileID, projectID))
}

// --- Entity skill links ---.

// LinkEntitySkill links a skill to an experience, education or project.
func (s *Service) LinkEntitySkill(entityType string, entityID int, skill models.SkillRef) error {
	return wrapRepoOp("failed to link skill", s.repo.LinkSkillToEntity(entityType, entityID, skill))
}

// UnlinkEntitySkill removes a skill link from an experience, education or project.
func (s *Service) UnlinkEntitySkill(entityType string, entityID, skillID int, source string) error {
	return wrapRepoOp("failed to unlink skill", s.repo.UnlinkSkillFromEntity(entityType, entityID, skillID, source))
}

// --- Custom skills ---.

// CreateCustomSkill creates a custom skill for a profile.
func (s *Service) CreateCustomSkill(profileID int, skill *models.CustomSkill) error {
	exists, err := s.repo.CheckCustomSkillExists(profileID, skill.Name)
	if err != nil {
		return fmt.Errorf("failed to check skill: %w", err)
	}

	if exists {
		return errSkillAlreadyExists
	}

	err = s.repo.AddCustomSkill(profileID, skill)
	if err != nil {
		return fmt.Errorf("failed to add custom skill: %w", err)
	}

	return nil
}

// DeleteCustomSkill deletes a custom skill from a profile.
func (s *Service) DeleteCustomSkill(profileID, skillID int) error {
	return wrapRepoOp("failed to delete custom skill", s.repo.DeleteCustomSkill(profileID, skillID))
}

// --- Skills search ---.

// SearchSkills searches the standardized skills dictionary (PostgreSQL).
// Returns an empty result when no SQL repository is configured.
func (s *Service) SearchSkills(query string) ([]models.SkillWithDetails, error) {
	if s.sqlRepo == nil {
		return []models.SkillWithDetails{}, nil
	}

	skillRepo := repository.NewSkillSQLRepository(s.sqlRepo.DB())

	//nolint:exhaustruct,exhaustruct_v5 // only search and limit are relevant here
	filter := &models.SkillFilter{
		Search: query,
		Limit:  searchSkillsLimit,
	}

	skills, err := skillRepo.SearchSkills(filter)
	if err != nil {
		return nil, fmt.Errorf("failed to search skills: %w", err)
	}

	result := make([]models.SkillWithDetails, len(skills))

	for idx, skill := range skills {
		if skill != nil {
			result[idx] = *skill
		}
	}

	return result, nil
}

// ResolveDBSkillID resolves a dictionary skill's ID by name (case-insensitive
// exact match preferred, first partial match as fallback). Returns 0 when no
// SQL repository is configured.
func (s *Service) ResolveDBSkillID(name string) (int, error) {
	if s.sqlRepo == nil || name == "" {
		return 0, nil
	}

	skillRepo := repository.NewSkillSQLRepository(s.sqlRepo.DB())

	//nolint:exhaustruct,exhaustruct_v5 // only search and limit are relevant here
	skills, err := skillRepo.SearchSkills(&models.SkillFilter{Search: name, Limit: searchSkillsLimit})
	if err != nil {
		return 0, fmt.Errorf("failed to resolve skill %q: %w", name, err)
	}

	for _, skill := range skills {
		if skill != nil && strings.EqualFold(skill.Name, name) {
			return skill.ID, nil
		}
	}

	if len(skills) > 0 && skills[0] != nil {
		return skills[0].ID, nil
	}

	return 0, fmt.Errorf("%w: %s", errSkillNotFound, name)
}

// --- Export ---.

// ExportResume builds resume content from the selected profile sections,
// ordered by experience, education and projects in separate sections.
// A nil selection slice includes all entries of the section; an empty
// non-nil slice includes none.
func (s *Service) ExportResume(req *models.ExportRequest) (*models.ExportResponse, error) {
	profile, err := s.repo.GetProfile(req.ProfileID)
	if err != nil {
		return nil, fmt.Errorf("failed to get profile: %w", err)
	}

	var builder strings.Builder

	fmt.Fprintf(&builder, "Name: %s\n", profile.Name)
	fmt.Fprintf(&builder, "Email: %s\n", profile.Email)
	builder.WriteString("\n")

	writeExperienceSection(&builder, filterExperiences(profile.Experience, req.SelectedExperienceIDs))
	writeEducationSection(&builder, filterEducation(profile.Education, req.SelectedEducationIDs))
	writeProjectsSection(&builder, filterProjects(profile.Projects, req.SelectedProjectIDs))

	if len(req.Keywords) > 0 {
		writeMatchedKeywordsSection(&builder, commonSkills(profile, req.Keywords))
	}

	return &models.ExportResponse{
		ProfileID: req.ProfileID,
		Content:   builder.String(),
	}, nil
}

// dbSkillNames returns all skill names from the SQL dictionary.
// Returns an empty slice when no SQL repository is configured.
func (s *Service) dbSkillNames() []string {
	skills, err := s.GetAllSkills()
	if err != nil {
		return nil
	}

	names := make([]string, len(skills))

	for i, skill := range skills {
		names[i] = skill.Name
	}

	return names
}

// writeExperienceSection writes the EXPERIENCE section.
func writeExperienceSection(builder *strings.Builder, experiences []models.ProfileExperience) {
	writeSectionRule(builder, "EXPERIENCE")

	for _, exp := range experiences {
		fmt.Fprintf(builder, "\n%s at %s\n", exp.Position, exp.Company)
		fmt.Fprintf(builder, "  %s - %s\n", exp.StartDate, endDateOrCurrent(exp.EndDate, exp.Current))

		if exp.Description != "" {
			fmt.Fprintf(builder, "  %s\n", exp.Description)
		}

		writeSkillRefs(builder, exp.Skills)
	}

	builder.WriteString("\n")
}

// writeEducationSection writes the EDUCATION section.
func writeEducationSection(builder *strings.Builder, education []models.ProfileEducation) {
	writeSectionRule(builder, "EDUCATION")

	for _, edu := range education {
		fmt.Fprintf(builder, "\n%s in %s\n", edu.Degree, edu.FieldOfStudy)
		fmt.Fprintf(builder, "  %s, %s - %s\n", edu.Institution, edu.StartDate, edu.EndDate)
		writeSkillRefs(builder, edu.Skills)
	}

	builder.WriteString("\n")
}

// writeProjectsSection writes the PROJECTS section.
func writeProjectsSection(builder *strings.Builder, projects []models.Project) {
	writeSectionRule(builder, "PROJECTS")

	for _, proj := range projects {
		fmt.Fprintf(builder, "\n%s\n", proj.Name)

		if proj.StartDate != "" || proj.EndDate != "" {
			fmt.Fprintf(builder, "  %s - %s\n", proj.StartDate, proj.EndDate)
		}

		if proj.Description != "" {
			fmt.Fprintf(builder, "  %s\n", proj.Description)
		}

		writeSkillRefs(builder, proj.Skills)
	}

	builder.WriteString("\n")
}

// writeMatchedKeywordsSection writes the MATCHED KEYWORDS section when the
// profile shares skills with the given keywords.
func writeMatchedKeywordsSection(builder *strings.Builder, common []models.SkillRef) {
	if len(common) == 0 {
		return
	}

	writeSectionRule(builder, "MATCHED KEYWORDS")

	for _, skill := range common {
		fmt.Fprintf(builder, "  - %s\n", skill.Name)
	}

	builder.WriteString("\n")
}

// writeSectionRule writes a section header followed by a separator line.
func writeSectionRule(builder *strings.Builder, title string) {
	builder.WriteString(title + "\n")
	builder.WriteString(strings.Repeat("-", sectionRuleLength) + "\n")
}

// filterExperiences applies the selection filter: nil means all, otherwise
// only the listed IDs.
func filterExperiences(experiences []models.ProfileExperience, selected []int) []models.ProfileExperience {
	if selected == nil {
		return experiences
	}

	keep := make(map[int]bool, len(selected))
	for _, id := range selected {
		keep[id] = true
	}

	var result []models.ProfileExperience

	for _, exp := range experiences {
		if keep[exp.ID] {
			result = append(result, exp)
		}
	}

	return result
}

// filterEducation applies the selection filter: nil means all, otherwise
// only the listed IDs.
func filterEducation(education []models.ProfileEducation, selected []int) []models.ProfileEducation {
	if selected == nil {
		return education
	}

	keep := make(map[int]bool, len(selected))
	for _, id := range selected {
		keep[id] = true
	}

	var result []models.ProfileEducation

	for _, edu := range education {
		if keep[edu.ID] {
			result = append(result, edu)
		}
	}

	return result
}

// filterProjects applies the selection filter: nil means all, otherwise
// only the listed IDs.
func filterProjects(projects []models.Project, selected []int) []models.Project {
	if selected == nil {
		return projects
	}

	keep := make(map[int]bool, len(selected))
	for _, id := range selected {
		keep[id] = true
	}

	var result []models.Project

	for _, proj := range projects {
		if keep[proj.ID] {
			result = append(result, proj)
		}
	}

	return result
}

// endDateOrCurrent returns "Present" for current positions with no end date.
func endDateOrCurrent(endDate string, current bool) string {
	if endDate == "" && current {
		return "Present"
	}

	return endDate
}

// writeSkillRefs writes a "Skills:" line when the entity has linked skills.
func writeSkillRefs(builder *strings.Builder, skills []models.SkillRef) {
	if len(skills) == 0 {
		return
	}

	names := make([]string, len(skills))
	for idx, skill := range skills {
		names[idx] = skill.Name
	}

	fmt.Fprintf(builder, "  Skills: %s\n", strings.Join(names, ", "))
}
