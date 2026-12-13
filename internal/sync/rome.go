//nolint:exhaustruct,exhaustruct_v5 // http.Client only needs Timeout
package sync

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
)

// errROMEMissingToken is returned when no ROME API token is configured.
var errROMEMissingToken = errors.New("ROME API token is required (set ROME_API_TOKEN)")

// errROMEAPI is returned when the ROME API returns a non-200 status.
var errROMEAPI = errors.New("ROME API returned non-200 status")

// ROMEConfig configures the ROME 4.0 provider.
type ROMEConfig struct {
	BaseURL    string       // e.g. "https://api.francetravail.io/partenaire/rome4.0/v1/referentiel"
	Token      string       // Bearer token from France Travail
	Version    string       // e.g. "4.0"
	HTTPClient *http.Client // optional; defaults to 30s timeout
}

// ROMEProvider fetches skills/competences from the ROME 4.0 API (France Travail).
type ROMEProvider struct {
	cfg ROMEConfig
}

// NewROMEProvider creates a new ROME provider.
func NewROMEProvider(cfg ROMEConfig) *ROMEProvider {
	if cfg.HTTPClient == nil {
		cfg.HTTPClient = &http.Client{Timeout: defaultHTTPTimeout}
	}
	if cfg.Version == "" {
		cfg.Version = "4.0"
	}

	return &ROMEProvider{cfg: cfg}
}

// Name returns the source name matching the database `source` table.
func (p *ROMEProvider) Name() string { return "ROME" }

// Version returns the ROME version string.
func (p *ROMEProvider) Version() string { return p.cfg.Version }

// romeCompetence mirrors a ROME 4.0 competence entry.
type romeCompetence struct {
	Code       string `json:"code"`
	Libelle    string `json:"libelle"`
	Type       string `json:"type"` // "savoir-faire" | "savoir-être"
	Definition string `json:"definition"`
}

// Fetch retrieves all competences from ROME 4.0.
func (p *ROMEProvider) Fetch(ctx context.Context) ([]SkillEntry, error) {
	if p.cfg.Token == "" {
		return nil, errROMEMissingToken
	}

	url := strings.TrimSuffix(p.cfg.BaseURL, "/") + "/competences"

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+p.cfg.Token)
	req.Header.Set("Accept", "application/json")

	resp, err := p.cfg.HTTPClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("HTTP request failed: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, maxErrorBodyBytes))

		return nil, fmt.Errorf("%w: status %d: %s", errROMEAPI, resp.StatusCode, strings.TrimSpace(string(body)))
	}

	var competences []romeCompetence
	if err := json.NewDecoder(resp.Body).Decode(&competences); err != nil {
		return nil, fmt.Errorf("failed to decode ROME response: %w", err)
	}

	entries := make([]SkillEntry, 0, len(competences))
	for _, c := range competences {
		entries = append(entries, SkillEntry{
			Name:        c.Libelle,
			ExternalID:  c.Code,
			Description: c.Definition,
			TypeName:    mapROMEType(c.Type),
		})
	}

	return entries, nil
}

// mapROMEType maps a ROME competence type to a local `type` table name.
func mapROMEType(t string) string {
	switch strings.ToLower(t) {
	case "savoir-être", "savoir-etre":
		return "Soft Skill"
	default:
		return typeOther
	}
}
