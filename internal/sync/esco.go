package sync

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

// errESCOAPI is returned when the ESCO API returns a non-200 status.
var errESCOAPI = errors.New("ESCO API returned non-200 status")

// maxErrorBodyBytes limits how much of an error response body is read.
const maxErrorBodyBytes = 512

// ESCOConfig configures the ESCO provider.
type ESCOConfig struct {
	BaseURL    string       // e.g. "https://ec.europa.eu/esco/api"
	Langs      []string     // languages to fetch, e.g. ["en", "fr"]
	Version    string       // upstream version, e.g. "v1.2.1"
	HTTPClient *http.Client //nolint:exhaustruct_v5,lll // only Timeout matters
	PageLimit  int          // optional; defaults to 100
	PageDelay  time.Duration
}

// ESCOProvider fetches skills from the ESCO REST API.
type ESCOProvider struct {
	cfg ESCOConfig
}

// NewESCOProvider creates a new ESCO provider.
func NewESCOProvider(cfg ESCOConfig) *ESCOProvider {
	if cfg.HTTPClient == nil {
		cfg.HTTPClient = &http.Client{Timeout: defaultHTTPTimeout} //nolint:exhaustruct,exhaustruct_v5 // only Timeout matters here
	}
	if cfg.PageLimit <= 0 {
		cfg.PageLimit = 100
	}
	if len(cfg.Langs) == 0 {
		cfg.Langs = []string{"en"}
	}

	return &ESCOProvider{cfg: cfg}
}

// Name returns the source name matching the database `source` table.
func (p *ESCOProvider) Name() string { return "ESCO" }

// Version returns the upstream ESCO version string.
func (p *ESCOProvider) Version() string { return p.cfg.Version }

// escoConceptRef is a reference to a concept in the paginated list.
type escoConceptRef struct {
	URI  string `json:"uri"`
	HREF string `json:"href"`
}

// escoConceptDetail is the full concept in the _embedded map.
// preferredLabel and description are language-keyed objects in the ESCO API;
// we decode them as raw JSON and extract the target language.
type escoConceptDetail struct {
	URI            string          `json:"uri"`
	Title          string          `json:"title"`
	PreferredLabel json.RawMessage `json:"preferredLabel"`
	Description    json.RawMessage `json:"description"`
}

// langMap extracts a language-specific string from a JSON object like
// {"en": "text", "fr": "texte"}.
func langMap(raw json.RawMessage, lang string) string {
	if len(raw) == 0 {
		return ""
	}
	var m map[string]string
	if err := json.Unmarshal(raw, &m); err != nil {
		return ""
	}

	return m[lang]
}

// escoAPIResponse mirrors the ESCO REST API paginated response.
type escoAPIResponse struct {
	Count    int                          `json:"count"`
	Total    int                          `json:"total"`
	Concepts []escoConceptRef             `json:"concepts"`
	Embedded map[string]escoConceptDetail `json:"_embedded"` //nolint:tagliatelle // ESCO API uses HAL _embedded
}

// Fetch retrieves all skill entries from ESCO for each configured language.
func (p *ESCOProvider) Fetch(ctx context.Context) ([]SkillEntry, error) {
	var all []SkillEntry

	for _, lang := range p.cfg.Langs {
		entries, err := p.fetchLanguage(ctx, lang)
		if err != nil {
			return nil, fmt.Errorf("ESCO fetch (%s): %w", lang, err)
		}
		all = append(all, entries...)
	}

	return all, nil
}

// fetchLanguage paginates through all ESCO skill concepts for one language.
func (p *ESCOProvider) fetchLanguage(ctx context.Context, lang string) ([]SkillEntry, error) {
	var entries []SkillEntry
	offset := 0

	for {
		if err := ctx.Err(); err != nil {
			return nil, err //nolint:noinlineerr // ctx check
		}

		resp, err := p.fetchPage(ctx, lang, offset)
		if err != nil {
			return nil, err
		}

		for _, conceptRef := range resp.Concepts {
			entry, ok := conceptToEntry(resp.Embedded[conceptRef.URI], lang)
			if !ok {
				continue
			}

			entries = append(entries, entry)
		}

		offset += len(resp.Concepts)
		if len(resp.Concepts) == 0 || offset >= resp.Total {
			break
		}

		if p.cfg.PageDelay > 0 {
			select {
			case <-ctx.Done():
				return nil, ctx.Err()
			case <-time.After(p.cfg.PageDelay):
			}
		}
	}

	return entries, nil
}

// conceptToEntry converts an ESCO concept detail to a SkillEntry.
func conceptToEntry(detail escoConceptDetail, lang string) (SkillEntry, bool) {
	name := langMap(detail.PreferredLabel, lang)
	if name == "" {
		name = detail.Title
	}
	if name == "" {
		return SkillEntry{}, false
	}

	return SkillEntry{
		Name:        name,
		ExternalID:  detail.URI,
		Description: langMap(detail.Description, lang),
		TypeName:    typeOther,
	}, true
}

// fetchPage retrieves one page of ESCO concepts.
func (p *ESCOProvider) fetchPage(ctx context.Context, lang string, offset int) (*escoAPIResponse, error) {
	parsedURL, err := url.Parse(p.cfg.BaseURL + "/resource/concept")
	if err != nil {
		return nil, fmt.Errorf("invalid base URL: %w", err)
	}

	query := parsedURL.Query()
	query.Set("isInScheme", "http://data.europa.eu/esco/concept-scheme/skills")
	query.Set("language", lang)
	query.Set("offset", strconv.Itoa(offset))
	query.Set("limit", strconv.Itoa(p.cfg.PageLimit))
	query.Set("selectedVersion", p.cfg.Version)
	parsedURL.RawQuery = query.Encode()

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
		return nil, fmt.Errorf("%w: status %d: %s", errESCOAPI, resp.StatusCode, strings.TrimSpace(string(body)))
	}

	var apiResp escoAPIResponse
	decodeErr := json.NewDecoder(resp.Body).Decode(&apiResp)
	if decodeErr != nil {
		return nil, fmt.Errorf("failed to decode ESCO response: %w", decodeErr)
	}

	return &apiResp, nil
}

// mapConceptType maps an ESCO concept type string to a local type name.
func mapConceptType(conceptType string) string {
	switch strings.ToLower(strings.ReplaceAll(conceptType, " ", "")) {
	case "transversalskill":
		return "Transversal Skill"
	default:
		return typeOther
	}
}
