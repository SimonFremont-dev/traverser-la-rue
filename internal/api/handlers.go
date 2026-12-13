package api

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/service"
	"github.com/gorilla/mux"
)

// Handlers holds API handlers
type Handlers struct {
	service *service.Service
}

// NewHandlers creates new API handlers
func NewHandlers(service *service.Service) *Handlers {
	return &Handlers{
		service: service,
	}
}

// SetupRoutes sets up API routes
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
		setID:  func(e *models.ProfileExperience, id int) { e.ID = id },
	})
	registerEntityRoutes(r, "/api/profiles/{id}/education", "eduId", entityCRUD[models.ProfileEducation]{
		add:    h.service.AddEducation,
		update: h.service.UpdateEducation,
		remove: h.service.DeleteEducation,
		setID:  func(e *models.ProfileEducation, id int) { e.ID = id },
	})
	registerEntityRoutes(r, "/api/profiles/{id}/projects", "projId", entityCRUD[models.Project]{
		add:    h.service.AddProject,
		update: h.service.UpdateProject,
		remove: h.service.DeleteProject,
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

// listProfiles lists all profiles
func (h *Handlers) listProfiles(w http.ResponseWriter, r *http.Request) {
	profiles, err := h.service.GetAllProfiles()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(profiles)
}

// createProfile creates a new profile
func (h *Handlers) createProfile(w http.ResponseWriter, r *http.Request) {
	var profile models.Profile
	if err := json.NewDecoder(r.Body).Decode(&profile); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Create profile using SQLite repository
	err := h.service.CreateProfile(&profile)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(profile)
}

// getProfile gets a profile by ID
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

// updateProfile updates a profile
func (h *Handlers) updateProfile(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		http.Error(w, "Invalid profile ID", http.StatusBadRequest)
		return
	}

	var profile models.Profile
	if err := json.NewDecoder(r.Body).Decode(&profile); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	profile.ID = id

	// Update profile using SQLite repository
	if err := h.service.UpdateProfile(&profile); err != nil {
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

// listSkills lists skills for a profile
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

// addSkill adds a skill to a profile
func (h *Handlers) addSkill(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.Atoi(vars["id"])
	if err != nil {
		http.Error(w, "Invalid profile ID", http.StatusBadRequest)
		return
	}

	var skillUpdate models.SkillUpdate
	if err := json.NewDecoder(r.Body).Decode(&skillUpdate); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Add skill
	if err := h.service.AddMissingSkill(id, skillUpdate.Name, &skillUpdate); err != nil {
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

// extractKeywords extracts keywords from text
func (h *Handlers) extractKeywords(w http.ResponseWriter, r *http.Request) {
	var req models.KeywordExtractionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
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
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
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

// generateResume generates a resume
func (h *Handlers) generateResume(w http.ResponseWriter, r *http.Request) {
	var req models.ResumeGenerationRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Get keywords if provided, otherwise use empty slice
	var keywords []string
	if req.Keywords != nil {
		keywords = req.Keywords
	} else if req.JobOfferID > 0 {
		// For now, we don't have SQL repo in service, so we'll skip this
		// This will be enhanced when we integrate SQL repository
	}

	resumeContent, err := h.service.GenerateResume(req.ProfileID, keywords, true)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Save resume
	resume := &models.Resume{
		ProfileID:  req.ProfileID,
		JobOfferID: req.JobOfferID,
		Content:    resumeContent,
		Format:     "text",
	}
	if err := h.service.SaveResume(resume); err != nil {
		log.Printf("Warning: failed to save resume: %v", err)
	}

	w.Header().Set("Content-Type", "text/plain")
	fmt.Fprint(w, resumeContent)
}

// processJobOffer processes a job offer and generates a resume
func (h *Handlers) processJobOffer(w http.ResponseWriter, r *http.Request) {
	var jobOffer models.JobOffer
	if err := json.NewDecoder(r.Body).Decode(&jobOffer); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Get profile ID from query parameter
	profileID, err := strconv.Atoi(r.URL.Query().Get("profile_id"))
	if err != nil || profileID == 0 {
		http.Error(w, "Missing or invalid profile_id query parameter", http.StatusBadRequest)
		return
	}

	matchResult, resumeContent, err := h.service.ProcessJobOffer(profileID, &jobOffer)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Return both match result and resume content
	response := map[string]interface{}{
		"match":  matchResult,
		"resume": resumeContent,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// healthCheck returns health status
func (h *Handlers) healthCheck(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":  "healthy",
		"time":    time.Now().Format(time.RFC3339),
		"message": "Backend is running",
	})
}

// serveIndex serves the main index.html file
func (h *Handlers) serveIndex(w http.ResponseWriter, r *http.Request) {
	// Try to serve index.html from static directory
	http.ServeFile(w, r, "web/static/index.html")
}

// fetchURL fetches content from a URL
func (h *Handlers) fetchURL(w http.ResponseWriter, r *http.Request) {
	url := r.URL.Query().Get("url")
	if url == "" {
		http.Error(w, "URL parameter is required", http.StatusBadRequest)
		return
	}

	// Check if it's a LinkedIn URL - they block scraping
	if strings.Contains(url, "linkedin.com/jobs") {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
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
				return fmt.Errorf("too many redirects")
			}
			// Check if redirecting to a blocked domain
			if strings.Contains(req.URL.Host, "linkedin.com") && len(via) > 0 {
				return fmt.Errorf("linkedin redirect detected")
			}
			return nil
		},
	}

	// Create request with headers to mimic a browser
	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		http.Error(w, fmt.Sprintf("Failed to create request: %v", err), http.StatusInternalServerError)
		return
	}

	// Set headers
	req.Header.Set("User-Agent", "Mozilla/5.0 (compatible; CV-Builder/1.0; +http://localhost)")
	req.Header.Set("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
	req.Header.Set("Accept-Language", "en-US,en;q=0.5")

	// Fetch the URL
	resp, err := client.Do(req)
	if err != nil {
		http.Error(w, fmt.Sprintf("Failed to fetch URL: %v", err), http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	// Check status code
	if resp.StatusCode >= 400 {
		body, _ := io.ReadAll(resp.Body)
		http.Error(w, fmt.Sprintf("HTTP %d: %s - %s", resp.StatusCode, resp.Status, string(body)), resp.StatusCode)
		return
	}

	// Read the response body
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		http.Error(w, fmt.Sprintf("Failed to read response: %v", err), http.StatusInternalServerError)
		return
	}

	// Return the content
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"content": string(body),
		"url":     url,
		"status":  resp.Status,
		"length":  len(body),
	})
}

// getAllSkills returns all skills from the database
func (h *Handlers) getAllSkills(w http.ResponseWriter, r *http.Request) {
	skills, err := h.service.GetAllSkills()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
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

// updateEntityHandler handles PUT on a single entity.
func updateEntityHandler[T any](crud entityCRUD[T], idVar string) http.HandlerFunc {
	return func(writer http.ResponseWriter, request *http.Request) {
		profileID, entityID, err := parseProfileAndEntityID(request, idVar)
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

		crud.setID(&entity, entityID)

		err = crud.update(profileID, &entity)
		if err != nil {
			http.Error(writer, err.Error(), http.StatusInternalServerError)

			return
		}

		writeJSON(writer, http.StatusOK, entity)
	}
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
