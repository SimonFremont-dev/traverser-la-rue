package api

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"maps"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/service"
	"github.com/gorilla/mux"
)

const (
	maxTemplateUploadBytes = 10 << 20 // 10 MB
	maxPictureUploadBytes  = 5 << 20  // 5 MB
)

// Handlers holds API handlers.
type Handlers struct {
	service *service.Service
}

// NewHandlers creates new API handlers.
func NewHandlers(service *service.Service) *Handlers {
	return &Handlers{
		service: service,
	}
}

// SetupRoutes sets up API routes.
func (h *Handlers) SetupRoutes(r *mux.Router) {
	// Profile routes (legacy, multi-profile — kept for backward compat)
	r.HandleFunc("/api/profiles", h.listProfiles).Methods("GET")
	r.HandleFunc("/api/profiles", h.createProfile).Methods("POST")
	r.HandleFunc("/api/profiles/{id}", h.getProfile).Methods("GET")
	r.HandleFunc("/api/profiles/{id}", h.updateProfile).Methods("PUT")

	// Single-profile routes (no ID in path)
	r.HandleFunc("/api/profile", h.getSingleProfile).Methods("GET")
	r.HandleFunc("/api/profile", h.createSingleProfile).Methods("POST")
	r.HandleFunc("/api/profile", h.updateSingleProfile).Methods("PUT")

	// Skill routes
	r.HandleFunc("/api/profiles/{id}/skills", h.listSkills).Methods("GET")
	r.HandleFunc("/api/profiles/{id}/skills", h.addSkill).Methods("POST")

	// Experience, education and project CRUD
	registerEntityRoutes(r, "/api/profiles/{id}/experiences", "expId", entityCRUD[models.ProfileExperience]{
		add:    h.service.AddExperience,
		update: h.service.UpdateExperience,
		remove: h.service.DeleteExperience,
		get:    h.service.GetExperience,
		setID:  func(e *models.ProfileExperience, id int) { e.ID = id },
	})
	registerEntityRoutes(r, "/api/profiles/{id}/education", "eduId", entityCRUD[models.ProfileEducation]{
		add:    h.service.AddEducation,
		update: h.service.UpdateEducation,
		remove: h.service.DeleteEducation,
		get:    h.service.GetEducation,
		setID:  func(e *models.ProfileEducation, id int) { e.ID = id },
	})
	registerEntityRoutes(r, "/api/profiles/{id}/projects", "projId", entityCRUD[models.Project]{
		add:    h.service.AddProject,
		update: h.service.UpdateProject,
		remove: h.service.DeleteProject,
		get:    h.service.GetProject,
		setID:  func(p *models.Project, id int) { p.ID = id },
	})

	// Skill linking on experiences, education and projects
	for _, entity := range []struct{ path, kind string }{
		{"experiences/{expId}", "experience"},
		{"education/{eduId}", "education"},
		{"projects/{projId}", "project"},
	} {
		base := "/api/profiles/{id}/" + entity.path + "/skills"
		r.HandleFunc(base, h.linkEntitySkillHandler(entity.kind)).Methods("POST")
		r.HandleFunc(base+"/{skillId}", h.linkEntitySkillHandler(entity.kind)).Methods("POST")
		r.HandleFunc(base+"/{skillId}", h.unlinkEntitySkillHandler(entity.kind)).Methods("DELETE")
	}

	// Custom skills
	r.HandleFunc("/api/profiles/{id}/custom-skills", h.listCustomSkills).Methods("GET")
	r.HandleFunc("/api/profiles/{id}/custom-skills", h.createCustomSkill).Methods("POST")
	r.HandleFunc("/api/profiles/{id}/custom-skills/{skillId}", h.deleteCustomSkill).Methods("DELETE")

	// Skills dictionary search
	r.HandleFunc("/api/skills/search", h.searchSkills).Methods("GET")

	// Export
	r.HandleFunc("/api/export", h.exportResume).Methods("POST")

	// Keyword extraction routes
	r.HandleFunc("/api/extract-keywords", h.extractKeywords).Methods("POST")

	// Matching routes
	r.HandleFunc("/api/match", h.matchProfile).Methods("POST")

	// Resume generation routes
	r.HandleFunc("/api/resume/generate", h.generateResume).Methods("POST")

	// Resume templates
	r.HandleFunc("/api/templates", h.listTemplates).Methods("GET")
	r.HandleFunc("/api/templates", h.uploadTemplate).Methods("POST")
	r.HandleFunc("/api/templates/{id}", h.deleteTemplate).Methods("DELETE")

	// Profile picture
	r.HandleFunc("/api/profile/picture", h.getProfilePicture).Methods("GET")
	r.HandleFunc("/api/profile/picture", h.uploadProfilePicture).Methods("POST")

	// Generated resumes history
	r.HandleFunc("/api/resumes", h.listResumes).Methods("GET")
	r.HandleFunc("/api/resumes/{id}/download", h.downloadResume).Methods("GET")

	// Job offer processing
	r.HandleFunc("/api/job-offers/process", h.processJobOffer).Methods("POST")

	// Skills endpoint
	r.HandleFunc("/api/skills", h.getAllSkills).Methods("GET")

	// URL fetch endpoint
	r.HandleFunc("/api/fetch-url", h.fetchURL).Methods("GET")

	// Health check
	r.HandleFunc("/api/health", h.healthCheck).Methods("GET")

	// Serve static files (frontend)
	// Use FileServer directly for static directory
	staticHandler := http.StripPrefix("/static/", http.FileServer(http.Dir("web/static")))
	r.PathPrefix("/static/").Handler(staticHandler)

	// Root path serves index.html
	r.HandleFunc("/", h.serveIndex).Methods("GET")
}

// listProfiles lists all profiles.
func (h *Handlers) listProfiles(w http.ResponseWriter, r *http.Request) {
	profiles, err := h.service.GetAllProfiles()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)

		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(profiles)
}

// createProfile creates a new profile.
func (h *Handlers) createProfile(w http.ResponseWriter, r *http.Request) {
	var profile models.Profile

	err := json.NewDecoder(r.Body).Decode(&profile)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)

		return
	}

	// Create profile using SQLite repository
	err = h.service.CreateProfile(&profile)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)

		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(profile)
}

// getProfile gets a profile by ID.
func (h *Handlers) getProfile(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		http.Error(w, "Invalid profile ID", http.StatusBadRequest)

		return
	}

	profile, err := h.service.GetProfile(id)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)

		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(profile)
}

// updateProfile updates a profile.
func (h *Handlers) updateProfile(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		http.Error(w, "Invalid profile ID", http.StatusBadRequest)

		return
	}

	var profile models.Profile

	err = json.NewDecoder(r.Body).Decode(&profile)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)

		return
	}

	profile.ID = id

	// Update profile using SQLite repository
	err = h.service.UpdateProfile(&profile)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)

		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(profile)
}

// getSingleProfile returns the single profile, or 404 if none exists.
func (h *Handlers) getSingleProfile(writer http.ResponseWriter, _ *http.Request) {
	profile, err := h.service.GetSingleProfile()
	if err != nil {
		if errors.Is(err, service.ErrNoProfile) {
			http.Error(writer, "No profile exists", http.StatusNotFound)

			return
		}

		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writer.Header().Set("Content-Type", "application/json")

	err = json.NewEncoder(writer).Encode(profile)
	if err != nil {
		log.Printf("failed to encode response: %v", err)
	}
}

// createSingleProfile creates the single profile. Returns 409 if one already exists.
func (h *Handlers) createSingleProfile(writer http.ResponseWriter, request *http.Request) {
	var profile models.Profile

	err := json.NewDecoder(request.Body).Decode(&profile)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	err = h.service.CreateSingleProfile(&profile)
	if err != nil {
		if err.Error() == "profile already exists" {
			http.Error(writer, "Profile already exists", http.StatusConflict)

			return
		}

		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	// Load the full profile (with nested data) for the response so the
	// frontend receives initialized arrays instead of null.
	full, err := h.service.GetSingleProfile()
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writer.Header().Set("Content-Type", "application/json")
	writer.WriteHeader(http.StatusCreated)

	err = json.NewEncoder(writer).Encode(full)
	if err != nil {
		log.Printf("failed to encode response: %v", err)
	}
}

// updateSingleProfile updates the single profile. Returns 404 if none exists.
func (h *Handlers) updateSingleProfile(writer http.ResponseWriter, request *http.Request) {
	var profile models.Profile

	err := json.NewDecoder(request.Body).Decode(&profile)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	err = h.service.UpdateSingleProfile(&profile)
	if err != nil {
		if errors.Is(err, service.ErrNoProfile) {
			http.Error(writer, "No profile exists", http.StatusNotFound)

			return
		}

		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writer.Header().Set("Content-Type", "application/json")

	err = json.NewEncoder(writer).Encode(profile)
	if err != nil {
		log.Printf("failed to encode response: %v", err)
	}
}

// listSkills lists skills for a profile.
func (h *Handlers) listSkills(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		http.Error(w, "Invalid profile ID", http.StatusBadRequest)

		return
	}

	skills, err := h.service.GetProfileSkills(id)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)

		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(skills)
}

// addSkill adds a skill to a profile.
func (h *Handlers) addSkill(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)

	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		http.Error(w, "Invalid profile ID", http.StatusBadRequest)

		return
	}

	var skillUpdate models.SkillUpdate

	err = json.NewDecoder(r.Body).Decode(&skillUpdate)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)

		return
	}

	// Add skill
	err = h.service.AddMissingSkill(id, skillUpdate.Name, &skillUpdate)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)

		return
	}

	// Return the updated skills list
	skills, err := h.service.GetProfileSkills(id)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)

		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(skills)
}

// extractKeywords extracts keywords from text.
func (h *Handlers) extractKeywords(w http.ResponseWriter, r *http.Request) {
	var req models.KeywordExtractionRequest

	err := json.NewDecoder(r.Body).Decode(&req)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)

		return
	}

	keywords, err := h.service.ExtractKeywords(req.Text, req.ProfileID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)

		return
	}

	response := models.KeywordExtractionResponse{
		Keywords: keywords,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// matchProfile matches a profile against keywords and returns a flat DTO
// ({matched, unmatched}) consumed by the React frontend.
func (h *Handlers) matchProfile(w http.ResponseWriter, r *http.Request) {
	var req models.MatchRequest

	err := json.NewDecoder(r.Body).Decode(&req)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)

		return
	}

	matchResult, err := h.service.MatchProfileToKeywords(req.ProfileID, req.Keywords)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)

		return
	}

	dto := models.MatchResultDTO{
		Matched:   make([]string, 0, len(matchResult.MatchedSkills)),
		Unmatched: matchResult.UnmatchedKeywords,
	}
	for _, ms := range matchResult.MatchedSkills {
		dto.Matched = append(dto.Matched, ms.SkillName)
	}

	w.Header().Set("Content-Type", "application/json")

	err = json.NewEncoder(w).Encode(dto)
	if err != nil {
		log.Printf("failed to encode response: %v", err)
	}
}

// generateResume generates a resume. With a template_id (or format=docx) it
// returns a rendered .docx file download; with format=html an HTML download;
// otherwise the legacy plain-text resume.
func (h *Handlers) generateResume(writer http.ResponseWriter, request *http.Request) {
	var req models.ResumeGenerationRequest

	decodeErr := json.NewDecoder(request.Body).Decode(&req)
	if decodeErr != nil {
		http.Error(writer, decodeErr.Error(), http.StatusBadRequest)

		return
	}

	if req.TemplateID > 0 || strings.EqualFold(req.Format, "docx") || strings.EqualFold(req.Format, "html") {
		h.generateResumeDocument(writer, &req)

		return
	}

	// Legacy text resume.
	var keywords []string
	if req.Keywords != nil {
		keywords = req.Keywords
	}

	resumeContent, err := h.service.GenerateResume(req.ProfileID, keywords, true)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	resume := &models.Resume{
		ProfileID:  req.ProfileID,
		JobOfferID: req.JobOfferID,
		Content:    resumeContent,
		Format:     "text",
	}

	err = h.service.SaveResume(resume)
	if err != nil {
		log.Printf("Warning: failed to save resume: %v", err)
	}

	writer.Header().Set("Content-Type", "text/plain")
	_, _ = fmt.Fprint(writer, resumeContent)
}

// generateResumeDocument renders a resume file and streams it as a download.
func (h *Handlers) generateResumeDocument(writer http.ResponseWriter, req *models.ResumeGenerationRequest) {
	resumeRecord, content, contentType, err := h.service.GenerateResumeDocument(req)
	if err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, service.ErrTemplateRequired) || strings.Contains(err.Error(), "not found") {
			status = http.StatusBadRequest
		}

		http.Error(writer, err.Error(), status)

		return
	}

	writer.Header().Set("Content-Type", contentType)
	writer.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=%q", resumeRecord.Filename))
	writer.WriteHeader(http.StatusOK)
	_, _ = writer.Write(content)
}

// --- Resume templates ---.

// listTemplates lists all uploaded resume templates.
func (h *Handlers) listTemplates(writer http.ResponseWriter, _ *http.Request) {
	templates, err := h.service.ListTemplates()
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writeJSON(writer, http.StatusOK, map[string]any{"templates": templates})
}

// uploadTemplate handles a .docx template upload (multipart form, field "file").
func (h *Handlers) uploadTemplate(writer http.ResponseWriter, request *http.Request) {
	request.Body = http.MaxBytesReader(writer, request.Body, maxTemplateUploadBytes)

	//nolint:gosec // bounded by MaxBytesReader above
	parseErr := request.ParseMultipartForm(maxTemplateUploadBytes)
	if parseErr != nil {
		http.Error(writer, "invalid multipart form: "+parseErr.Error(), http.StatusBadRequest)

		return
	}

	file, header, err := request.FormFile("file")
	if err != nil {
		http.Error(writer, "missing file field", http.StatusBadRequest)

		return
	}

	defer func() { _ = file.Close() }()

	content, err := io.ReadAll(file)
	if err != nil {
		http.Error(writer, "failed to read file", http.StatusBadRequest)

		return
	}

	ext := strings.TrimPrefix(filepath.Ext(header.Filename), ".")
	if !strings.EqualFold(ext, "docx") || len(content) < 4 || string(content[:4]) != "PK\x03\x04" {
		http.Error(writer, "only .docx templates are accepted", http.StatusBadRequest)

		return
	}

	name := request.FormValue("name")
	if name == "" {
		name = strings.TrimSuffix(header.Filename, filepath.Ext(header.Filename))
	}

	template, err := h.service.CreateTemplate(name, content)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	writeJSON(writer, http.StatusCreated, template)
}

// deleteTemplate removes a template by ID.
func (h *Handlers) deleteTemplate(writer http.ResponseWriter, request *http.Request) {
	templateID, err := parsePathID(mux.Vars(request), "id")
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	err = h.service.DeleteTemplate(templateID)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writer.WriteHeader(http.StatusNoContent)
}

// --- Profile picture ---.

// uploadProfilePicture stores the profile picture (multipart field "picture").
func (h *Handlers) uploadProfilePicture(writer http.ResponseWriter, request *http.Request) {
	request.Body = http.MaxBytesReader(writer, request.Body, maxPictureUploadBytes)

	//nolint:gosec // bounded by MaxBytesReader above
	parseErr := request.ParseMultipartForm(maxPictureUploadBytes)
	if parseErr != nil {
		http.Error(writer, "invalid multipart form: "+parseErr.Error(), http.StatusBadRequest)

		return
	}

	file, header, err := request.FormFile("picture")
	if err != nil {
		http.Error(writer, "missing picture field", http.StatusBadRequest)

		return
	}

	defer func() { _ = file.Close() }()

	content, err := io.ReadAll(file)
	if err != nil {
		http.Error(writer, "failed to read picture", http.StatusBadRequest)

		return
	}

	contentType := http.DetectContentType(content)
	if !strings.HasPrefix(contentType, "image/") {
		http.Error(writer, "only image files are accepted", http.StatusBadRequest)

		return
	}

	ext := imageExt(contentType, header.Filename)

	profile, err := h.service.GetSingleProfile()
	if err != nil {
		http.Error(writer, "no profile found", http.StatusNotFound)

		return
	}

	_, err = h.service.UploadProfilePicture(profile.ID, content, ext)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	//nolint:goconst // pre-existing
	writeJSON(writer, http.StatusCreated, map[string]any{"url": "/api/profile/picture"})
}

// getProfilePicture serves the stored profile picture.
func (h *Handlers) getProfilePicture(writer http.ResponseWriter, _ *http.Request) {
	profile, err := h.service.GetSingleProfile()
	if err != nil {
		http.Error(writer, "no profile found", http.StatusNotFound)

		return
	}

	picturePath, err := h.service.ProfilePicturePath(profile.ID)
	if err != nil || picturePath == "" {
		http.Error(writer, "no picture set", http.StatusNotFound)

		return
	}

	//nolint:gosec // path read from our own DB record
	content, err := os.ReadFile(picturePath)
	if err != nil {
		http.Error(writer, "failed to read picture", http.StatusInternalServerError)

		return
	}

	writer.Header().Set("Content-Type", imageContentType(picturePath))
	writer.WriteHeader(http.StatusOK)
	_, _ = writer.Write(content)
}

func imageExt(contentType, filename string) string {
	switch contentType {
	case "image/png":
		return "png"
	case "image/jpeg":
		return "jpg"
	case "image/gif":
		return "gif"
	default:
		return strings.TrimPrefix(filepath.Ext(filename), ".")
	}
}

func imageContentType(path string) string {
	switch strings.ToLower(filepath.Ext(path)) {
	case ".png":
		return "image/png"
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".gif":
		return "image/gif"
	default:
		return "application/octet-stream"
	}
}

// --- Generated resumes history ---.

// listResumes lists generated resumes for a profile (?profile_id=).
func (h *Handlers) listResumes(writer http.ResponseWriter, request *http.Request) {
	profileID, err := strconv.Atoi(request.URL.Query().Get("profile_id"))
	if err != nil || profileID <= 0 {
		http.Error(writer, "profile_id query parameter is required", http.StatusBadRequest)

		return
	}

	resumes, err := h.service.ListResumes(profileID)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writeJSON(writer, http.StatusOK, resumes)
}

// downloadResume streams a previously generated resume file.
func (h *Handlers) downloadResume(writer http.ResponseWriter, request *http.Request) {
	resumeID, err := parsePathID(mux.Vars(request), "id")
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	resumeRecord, err := h.service.GetResume(resumeID)
	if err != nil {
		http.Error(writer, "resume not found", http.StatusNotFound)

		return
	}

	//nolint:gosec // path read from our own DB record
	content, err := os.ReadFile(resumeRecord.FilePath)
	if err != nil {
		http.Error(writer, "failed to read resume file", http.StatusInternalServerError)

		return
	}

	contentType := "application/octet-stream"

	switch resumeRecord.Format {
	case "html":
		contentType = "text/html; charset=utf-8"
	case "docx":
		contentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
	}

	writer.Header().Set("Content-Type", contentType)
	writer.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=%q", resumeRecord.Filename))
	writer.WriteHeader(http.StatusOK)
	//nolint:gosec // static error strings only
	_, _ = writer.Write(content)
}

// processJobOffer processes a job offer and generates a resume.
func (h *Handlers) processJobOffer(writer http.ResponseWriter, request *http.Request) {
	var jobOffer models.JobOffer

	err := json.NewDecoder(request.Body).Decode(&jobOffer)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	// Get profile ID from query parameter
	profileID, err := strconv.Atoi(request.URL.Query().Get("profile_id"))
	if err != nil || profileID == 0 {
		http.Error(writer, "Missing or invalid profile_id query parameter", http.StatusBadRequest)

		return
	}

	matchResult, resumeContent, err := h.service.ProcessJobOffer(profileID, &jobOffer)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	// Return both match result and resume content
	response := map[string]any{
		"match":  matchResult,
		"resume": resumeContent,
	}

	writer.Header().Set("Content-Type", "application/json")
	//nolint:errchkjson,errcheck // pre-existing
	json.NewEncoder(writer).Encode(response) //nolint:gosec
}

// healthCheck returns health status.
func (h *Handlers) healthCheck(writer http.ResponseWriter, request *http.Request) { //nolint:revive
	writer.Header().Set("Content-Type", "application/json")
	//nolint:errchkjson,errcheck // pre-existing
	json.NewEncoder(writer).Encode(map[string]any{ //nolint:gosec
		"status":  "healthy",
		"time":    time.Now().Format(time.RFC3339),
		"message": "Backend is running",
	})
}

// serveIndex serves the main index.html file.
func (h *Handlers) serveIndex(writer http.ResponseWriter, request *http.Request) {
	// Try to serve index.html from static directory
	http.ServeFile(writer, request, "web/static/index.html")
}

// fetchURL fetches content from a URL.
//
//nolint:funlen // pre-existing
func (h *Handlers) fetchURL(writer http.ResponseWriter, request *http.Request) {
	url := request.URL.Query().Get("url")
	if url == "" {
		http.Error(writer, "URL parameter is required", http.StatusBadRequest)

		return
	}

	// Check if it's a LinkedIn URL - they block scraping
	if strings.Contains(url, "linkedin.com/jobs") {
		writer.Header().Set("Content-Type", "application/json")
		//nolint:errchkjson,errcheck // pre-existing
		json.NewEncoder(writer).Encode(map[string]any{ //nolint:gosec
			"error": "LinkedIn URLs cannot be fetched automatically due to their anti-scraping protection",
			"hint":  "Please copy the job description text directly and paste it into the text area",
			"url":   url,
		})

		return
	}

	// Create HTTP client with timeout and redirect following
	client := &http.Client{
		Timeout: 15 * time.Second,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			// Allow up to 5 redirects
			if len(via) >= 5 {
				return errors.New("too many redirects") //nolint:err113 // pre-existing
			}
			// Check if redirecting to a blocked domain
			if strings.Contains(req.URL.Host, "linkedin.com") && len(via) > 0 {
				return errors.New("linkedin redirect detected") //nolint:err113 // pre-existing
			}

			return nil
		},
	}

	// Create request with headers to mimic a browser
	//nolint:gosec // user-supplied URL fetch is the feature (fetch-url endpoint)
	req, err := http.NewRequest(http.MethodGet, url, nil) //nolint:noctx
	if err != nil {
		http.Error(writer, fmt.Sprintf("Failed to create request: %v", err), http.StatusInternalServerError)

		return
	}

	// Set headers
	req.Header.Set("User-Agent", "Mozilla/5.0 (compatible; CV-Builder/1.0; +http://localhost)")
	req.Header.Set("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
	req.Header.Set("Accept-Language", "en-US,en;q=0.5")

	// Fetch the URL
	resp, err := client.Do(req)
	if err != nil {
		http.Error(writer, fmt.Sprintf("Failed to fetch URL: %v", err), http.StatusInternalServerError)

		return
	}

	defer resp.Body.Close()

	// Check status code
	if resp.StatusCode >= 400 {
		body, _ := io.ReadAll(resp.Body)
		http.Error(writer, fmt.Sprintf("HTTP %d: %s - %s", resp.StatusCode, resp.Status, string(body)), resp.StatusCode)

		return
	}

	// Read the response body
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		http.Error(writer, fmt.Sprintf("Failed to read response: %v", err), http.StatusInternalServerError)

		return
	}

	// Return the content
	writer.Header().Set("Content-Type", "application/json")
	//nolint:errchkjson,errcheck // pre-existing
	json.NewEncoder(writer).Encode(map[string]any{ //nolint:gosec
		"content": string(body),
		"url":     url,
		"status":  resp.Status,
		"length":  len(body),
	})
}

// getAllSkills returns all skills from the database.
func (h *Handlers) getAllSkills(writer http.ResponseWriter, request *http.Request) { //nolint:revive
	skills, err := h.service.GetAllSkills()
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writer.Header().Set("Content-Type", "application/json")
	//nolint:errchkjson,errcheck // pre-existing
	json.NewEncoder(writer).Encode(map[string]any{ //nolint:gosec
		"skills": skills,
		"count":  len(skills),
	})
}

// errInvalidPathID is returned when a path variable is not a valid integer ID.
var errInvalidPathID = errors.New("invalid path ID")

// parsePathID extracts and converts a path variable to an int.
func parsePathID(vars map[string]string, name string) (int, error) {
	id, err := strconv.Atoi(vars[name])
	if err != nil {
		return 0, fmt.Errorf("%w: %s=%s", errInvalidPathID, name, vars[name])
	}

	return id, nil
}

// writeJSON encodes v as JSON with the given status code.
func writeJSON(writer http.ResponseWriter, status int, v any) {
	writer.Header().Set("Content-Type", "application/json")
	writer.WriteHeader(status)

	err := json.NewEncoder(writer).Encode(v)
	if err != nil {
		log.Printf("failed to encode response: %v", err)
	}
}

// entityIDVar returns the path variable holding the entity ID for each entity kind.
func entityIDVar(entityType string) string {
	switch entityType {
	case "experience":
		return "expId"
	case "education":
		return "eduId"
	case "project":
		return "projId"
	}

	return ""
}

// entityCRUD groups the service operations for one entity kind (experience,
// education or project).
type entityCRUD[T any] struct {
	add    func(profileID int, entity *T) error
	update func(profileID int, entity *T) error
	remove func(profileID, entityID int) error
	get    func(profileID, entityID int) (*T, error)
	setID  func(entity *T, id int)
}

// registerEntityRoutes registers POST/PUT/DELETE CRUD routes for an entity kind.
func registerEntityRoutes[T any](r *mux.Router, base, idVar string, crud entityCRUD[T]) {
	item := base + "/{" + idVar + "}"
	r.HandleFunc(base, addEntityHandler(crud)).Methods("POST")
	r.HandleFunc(item, updateEntityHandler(crud, idVar)).Methods("PUT")
	r.HandleFunc(item, deleteEntityHandler(crud, idVar)).Methods("DELETE")
}

// parseProfileAndEntityID extracts the profile ID and the entity ID path variables.
func parseProfileAndEntityID(request *http.Request, idVar string) (int, int, error) {
	vars := mux.Vars(request)

	profileID, err := parsePathID(vars, "id")
	if err != nil {
		return 0, 0, err
	}

	entityID, err := parsePathID(vars, idVar)
	if err != nil {
		return 0, 0, err
	}

	return profileID, entityID, nil
}

// addEntityHandler handles POST on an entity collection.
func addEntityHandler[T any](crud entityCRUD[T]) http.HandlerFunc {
	return func(writer http.ResponseWriter, request *http.Request) {
		vars := mux.Vars(request)

		profileID, err := parsePathID(vars, "id")
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		var entity T

		err = json.NewDecoder(request.Body).Decode(&entity)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		err = crud.add(profileID, &entity)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusInternalServerError)

			return
		}

		writeJSON(writer, http.StatusCreated, entity)
	}
}

// updateEntityHandler handles PUT on a single entity. It does a
// read-modify-write: the existing row is loaded first, then only the fields
// present in the request body are overlaid, so a partial payload (e.g. only
// include_in_export) cannot wipe the other columns.
func updateEntityHandler[T any](crud entityCRUD[T], idVar string) http.HandlerFunc {
	return func(writer http.ResponseWriter, request *http.Request) {
		profileID, entityID, err := parseProfileAndEntityID(request, idVar)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		existing, err := crud.get(profileID, entityID)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusNotFound)

			return
		}

		entity, err := mergePatch[T](existing, request.Body)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		crud.setID(&entity, entityID)

		err = crud.update(profileID, &entity)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusInternalServerError)

			return
		}

		writeJSON(writer, http.StatusOK, entity)
	}
}

// mergePatch overlays the JSON fields from body onto existing and returns the
// merged entity. Only keys present in body override the existing values.
//
//nolint:ireturn // generic return needed for type-safe merge
func mergePatch[T any](existing *T, body io.Reader) (T, error) {
	var patch map[string]json.RawMessage

	err := json.NewDecoder(body).Decode(&patch)
	if err != nil {
		return *existing, fmt.Errorf("invalid JSON body: %w", err)
	}

	existingJSON, err := json.Marshal(existing)
	if err != nil {
		return *existing, fmt.Errorf("failed to marshal existing entity: %w", err)
	}

	var merged map[string]json.RawMessage

	err = json.Unmarshal(existingJSON, &merged)
	if err != nil {
		return *existing, fmt.Errorf("failed to unmarshal existing entity: %w", err)
	}

	maps.Copy(merged, patch)

	mergedJSON, err := json.Marshal(merged)
	if err != nil {
		return *existing, fmt.Errorf("failed to marshal merged entity: %w", err)
	}

	var entity T

	err = json.Unmarshal(mergedJSON, &entity)
	if err != nil {
		return *existing, fmt.Errorf("failed to unmarshal merged entity: %w", err)
	}

	return entity, nil
}

// deleteEntityHandler handles DELETE on a single entity.
func deleteEntityHandler[T any](crud entityCRUD[T], idVar string) http.HandlerFunc {
	return func(writer http.ResponseWriter, request *http.Request) {
		profileID, entityID, err := parseProfileAndEntityID(request, idVar)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		err = crud.remove(profileID, entityID)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusInternalServerError)

			return
		}

		writer.WriteHeader(http.StatusNoContent)
	}
}

// --- Entity skill links ---.

// linkEntitySkillHandler links a skill to an entity (experience, education or project).
func (h *Handlers) linkEntitySkillHandler(entityType string) http.HandlerFunc {
	return func(writer http.ResponseWriter, request *http.Request) {
		vars := mux.Vars(request)

		entityID, err := parsePathID(vars, entityIDVar(entityType))
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		var req linkSkillRequest

		err = json.NewDecoder(request.Body).Decode(&req)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		ref, err := h.resolveSkillRef(req)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		// An optional skill ID in the path takes precedence over the body.
		skillID, pathErr := parsePathID(vars, "skillId")
		if pathErr == nil {
			ref.ID = skillID
		}

		err = h.service.LinkEntitySkill(entityType, entityID, ref)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusInternalServerError)

			return
		}

		writeJSON(writer, http.StatusOK, ref)
	}
}

// linkSkillRequest is the body of POST .../skills endpoints.
// snake_case fields are the API contract shared with the React frontend.
type linkSkillRequest struct {
	ID            int    `json:"id"`
	Name          string `json:"name"`
	SkillName     string `json:"skill_name"`      //nolint:tagliatelle // snake_case is the API contract
	SkillID       int    `json:"skill_id"`        //nolint:tagliatelle // snake_case is the API contract
	CustomSkillID int    `json:"custom_skill_id"` //nolint:tagliatelle // snake_case is the API contract
}

// resolveSkillRef maps a link request body to a SkillRef, resolving the
// dictionary skill ID by name when no explicit ID is provided.
func (h *Handlers) resolveSkillRef(req linkSkillRequest) (models.SkillRef, error) {
	name := req.SkillName
	if name == "" {
		name = req.Name
	}

	ref := models.SkillRef{ID: req.SkillID, Name: name, Source: "db"}

	switch {
	case req.CustomSkillID != 0:
		ref.ID = req.CustomSkillID
		ref.Source = "custom"
	case req.ID != 0:
		ref.ID = req.ID
	case name != "":
		id, err := h.service.ResolveDBSkillID(name)
		if err != nil {
			return ref, fmt.Errorf("failed to resolve skill ID: %w", err)
		}

		ref.ID = id
	}

	return ref, nil
}

// unlinkEntitySkillHandler removes a skill link from an entity.
func (h *Handlers) unlinkEntitySkillHandler(entityType string) http.HandlerFunc {
	return func(writer http.ResponseWriter, request *http.Request) {
		vars := mux.Vars(request)

		entityID, err := parsePathID(vars, entityIDVar(entityType))
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		skillID, err := parsePathID(vars, "skillId")
		if err != nil {
			http.Error(writer, err.Error(), http.StatusBadRequest)

			return
		}

		source := request.URL.Query().Get("source")
		if source == "" {
			source = "db"
		}

		err = h.service.UnlinkEntitySkill(entityType, entityID, skillID, source)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusInternalServerError)

			return
		}

		writer.WriteHeader(http.StatusNoContent)
	}
}

// --- Custom skills ---.

// listCustomSkills lists the custom skills of a profile.
func (h *Handlers) listCustomSkills(writer http.ResponseWriter, request *http.Request) {
	vars := mux.Vars(request)

	profileID, err := parsePathID(vars, "id")
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	skills, err := h.service.GetProfileSkills(profileID)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writeJSON(writer, http.StatusOK, skills)
}

// createCustomSkill creates a custom skill for a profile.
func (h *Handlers) createCustomSkill(writer http.ResponseWriter, request *http.Request) {
	vars := mux.Vars(request)

	profileID, err := parsePathID(vars, "id")
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	var skill models.CustomSkill

	err = json.NewDecoder(request.Body).Decode(&skill)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	err = h.service.CreateCustomSkill(profileID, &skill)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writeJSON(writer, http.StatusCreated, skill)
}

// deleteCustomSkill deletes a custom skill from a profile.
func (h *Handlers) deleteCustomSkill(writer http.ResponseWriter, request *http.Request) {
	vars := mux.Vars(request)

	profileID, err := parsePathID(vars, "id")
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	skillID, err := parsePathID(vars, "skillId")
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	err = h.service.DeleteCustomSkill(profileID, skillID)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writer.WriteHeader(http.StatusNoContent)
}

// --- Skills search ---.

// searchSkills searches the skills dictionary by query.
func (h *Handlers) searchSkills(writer http.ResponseWriter, request *http.Request) {
	query := request.URL.Query().Get("q")

	skills, err := h.service.SearchSkills(query)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writeJSON(writer, http.StatusOK, map[string]any{
		"skills": skills,
		"count":  len(skills),
	})
}

// --- Export ---.

// exportResume exports the selected profile sections as resume content.
func (h *Handlers) exportResume(writer http.ResponseWriter, request *http.Request) {
	var req models.ExportRequest

	err := json.NewDecoder(request.Body).Decode(&req)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusBadRequest)

		return
	}

	resp, err := h.service.ExportResume(&req)
	if err != nil {
		http.Error(writer, err.Error(), http.StatusInternalServerError)

		return
	}

	writeJSON(writer, http.StatusOK, resp)
}
