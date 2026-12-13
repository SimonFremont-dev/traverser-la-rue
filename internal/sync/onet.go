//nolint:exhaustruct,exhaustruct_v5 // http.Client only needs Timeout
package sync

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
)

// errONETMissingCreds is returned when O*NET API credentials are missing.
var errONETMissingCreds = errors.New("O*NET API credentials required (set ONET_API_EMAIL and ONET_API_KEY)")

// errONETAPI is returned when the O*NET API returns a non-200 status.
var errONETAPI = errors.New("O*NET API returned non-200 status")

// ONETConfig configures the O*NET provider.
type ONETConfig struct {
	BaseURL    string       // e.g. "https://services.onetcenter.org/ws/v2.0"
	Email      string       // O*NET API registered email
	Key        string       // O*NET API key
	Version    string       // e.g. "29.0"
	HTTPClient *http.Client // optional; defaults to 30s timeout
}

// ONETProvider fetches skills from the O*NET Web Services API v2.0.
type ONETProvider struct {
	cfg ONETConfig
}

// NewONETProvider creates a new O*NET provider.
func NewONETProvider(cfg ONETConfig) *ONETProvider {
	if cfg.HTTPClient == nil {
		cfg.HTTPClient = &http.Client{Timeout: defaultHTTPTimeout}
	}
	if cfg.Version == "" {
		cfg.Version = "29.0"
	}

	return &ONETProvider{cfg: cfg}
}

// Name returns the source name matching the database `source` table.
func (p *ONETProvider) Name() string { return "O*NET" }

// Version returns the O*NET database version string.
func (p *ONETProvider) Version() string { return p.cfg.Version }

// onetElement mirrors a skill/ability element in the O*NET response.
type onetElement struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
}

// onetResponse mirrors the O*NET skills response wrapper.
type onetResponse struct {
	Element []onetElement `json:"element"`
}

// Fetch retrieves skill entries from O*NET.
func (p *ONETProvider) Fetch(ctx context.Context) ([]SkillEntry, error) {
	if p.cfg.Email == "" || p.cfg.Key == "" {
		return nil, errONETMissingCreds
	}

	parsedURL, err := url.Parse(strings.TrimSuffix(p.cfg.BaseURL, "/") + "/skills")
	if err != nil {
		return nil, fmt.Errorf("invalid base URL: %w", err)
	}
	q := parsedURL.Query()
	q.Set("email", p.cfg.Email)
	q.Set("key", p.cfg.Key)
	parsedURL.RawQuery = q.Encode()

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, parsedURL.String(), nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	req.Header.Set("Accept", "application/json")

	resp, err := p.cfg.HTTPClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("HTTP request failed: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, maxErrorBodyBytes))

		return nil, fmt.Errorf("%w: status %d: %s", errONETAPI, resp.StatusCode, strings.TrimSpace(string(body)))
	}

	var apiResp onetResponse
	if err := json.NewDecoder(resp.Body).Decode(&apiResp); err != nil {
		return nil, fmt.Errorf("failed to decode O*NET response: %w", err)
	}

	entries := make([]SkillEntry, 0, len(apiResp.Element))
	for _, e := range apiResp.Element {
		entries = append(entries, SkillEntry{
			Name:        e.Name,
			ExternalID:  e.ID,
			Description: e.Description,
			TypeName:    typeOther,
		})
	}

	return entries, nil
}
