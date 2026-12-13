package sync

import (
	"time"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/config"
)

// escoPageDelay is the delay between ESCO API pages for rate limiting.
const escoPageDelay = 100 * time.Millisecond

// BuildProviders creates the list of enabled providers from the app config.
// Providers whose required credentials are missing are skipped.
func BuildProviders(cfg config.SkillSyncConfig) []Provider {
	var providers []Provider

	if cfg.ESCOEnabled {
		providers = append(providers, NewESCOProvider(ESCOConfig{ //nolint:exhaustruct,exhaustruct_v5,lll // only relevant fields set
			BaseURL:   "https://ec.europa.eu/esco/api",
			Langs:     cfg.ESCOLangs,
			Version:   "v1.2.1",
			PageDelay: escoPageDelay,
		}))
	}

	if cfg.ROMEEnabled && cfg.ROMEToken != "" {
		providers = append(providers, NewROMEProvider(ROMEConfig{ //nolint:exhaustruct,exhaustruct_v5,lll // only relevant fields set
			BaseURL: "https://api.francetravail.io/partenaire/rome4.0/v1/referentiel",
			Token:   cfg.ROMEToken,
			Version: "4.0",
		}))
	}

	if cfg.ONETEnabled && cfg.ONETEmail != "" && cfg.ONETAPIKey != "" {
		providers = append(providers, NewONETProvider(ONETConfig{ //nolint:exhaustruct,exhaustruct_v5,lll // only relevant fields set
			BaseURL: "https://services.onetcenter.org/ws/v2.0",
			Email:   cfg.ONETEmail,
			Key:     cfg.ONETAPIKey,
			Version: "29.0",
		}))
	}

	return providers
}
