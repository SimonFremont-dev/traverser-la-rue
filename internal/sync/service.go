package sync

import (
	"context"
	"errors"
	"fmt"
	"log"
	"time"
)

// errAllProvidersFailed is returned when every provider failed to sync.
var errAllProvidersFailed = errors.New("all providers failed")

// errProviderNotFound is returned when a named provider is not configured.
var errProviderNotFound = errors.New("provider not found")

// syncSkipWindow is how long a source is considered "already synced"
// before it is fetched again (unless force=true).
const syncSkipWindow = 24 * time.Hour

// SkillRepo abstracts the repository methods the sync service needs.
// *repository.SkillSQLRepository satisfies this interface.
type SkillRepo interface {
	GetSourceByName(name string) (sourceID int, lastSyncedAt time.Time, err error)
	ResolveTypeID(typeName string) (int, error)
	BulkInsertSkillsForSource(sourceID int, entries []SkillEntry, resolveType func(string) (int, error)) (int, error)
	UpdateSourceSyncMetadata(sourceName, version string) error
}

// SkillSyncService orchestrates syncing skills from multiple providers
// into the PostgreSQL skills dictionary.
type SkillSyncService struct {
	repo      SkillRepo
	providers []Provider
	force     bool
}

// NewSkillSyncService creates a new sync service.
// force=true re-syncs sources even if they were synced recently.
func NewSkillSyncService(repo SkillRepo, providers []Provider, force bool) *SkillSyncService {
	return &SkillSyncService{
		repo:      repo,
		providers: providers,
		force:     force,
	}
}

// SyncAll syncs all configured providers sequentially.
// A failure in one provider does not stop the others.
// Returns one SyncResult per provider; the returned error is non-nil
// only if all providers failed.
func (s *SkillSyncService) SyncAll(ctx context.Context) ([]SyncResult, error) {
	results := make([]SyncResult, 0, len(s.providers))
	var allErrs []error

	for _, provider := range s.providers {
		result := s.syncProvider(ctx, provider)

		results = append(results, result)
		switch {
		case result.Error != nil:
			allErrs = append(allErrs, fmt.Errorf("%s: %w", provider.Name(), result.Error))
			log.Printf("skill sync: %s failed: %v", provider.Name(), result.Error)
		case result.Skipped:
			log.Printf("skill sync: %s skipped (already synced recently)", provider.Name())
		default:
			log.Printf("skill sync: %s v%s — fetched %d, inserted %d in %s",
				result.Source, result.Version, result.Fetched, result.Inserted, result.Duration)
		}
	}

	if len(allErrs) == len(s.providers) && len(s.providers) > 0 {
		return results, fmt.Errorf("%w: %v", errAllProvidersFailed, allErrs)
	}

	return results, nil
}

// SyncSource syncs a single provider by name (case-insensitive).
func (s *SkillSyncService) SyncSource(ctx context.Context, name string) (SyncResult, error) {
	for _, provider := range s.providers {
		if equalFold(provider.Name(), name) {
			result := s.syncProvider(ctx, provider)

			return result, result.Error
		}
	}

	return SyncResult{}, fmt.Errorf("%w: %s", errProviderNotFound, name) //nolint:exhaustruct_v5 // error case
}

// syncProvider syncs one provider and returns its result.
func (s *SkillSyncService) syncProvider(ctx context.Context, provider Provider) SyncResult {
	start := time.Now()
	result := SyncResult{
		Source:  provider.Name(),
		Version: provider.Version(),
	}

	// Check if recently synced (skip unless force)
	if !s.force {
		sourceID, lastSyncedAt, err := s.repo.GetSourceByName(provider.Name())
		if err == nil && sourceID > 0 && time.Since(lastSyncedAt) < syncSkipWindow {
			result.Skipped = true
			result.Duration = time.Since(start)

			return result
		}
	}

	entries, err := provider.Fetch(ctx)
	if err != nil {
		result.Error = err
		result.Duration = time.Since(start)

		return result
	}
	result.Fetched = len(entries)

	// Resolve source ID
	sourceID, _, err := s.repo.GetSourceByName(provider.Name())
	if err != nil {
		result.Error = fmt.Errorf("source %q not found in database: %w", provider.Name(), err)
		result.Duration = time.Since(start)

		return result
	}

	// Insert skills
	inserted, err := s.repo.BulkInsertSkillsForSource(sourceID, entries, s.repo.ResolveTypeID)
	if err != nil {
		result.Error = fmt.Errorf("bulk insert failed: %w", err)
		result.Duration = time.Since(start)

		return result
	}
	result.Inserted = inserted

	// Update sync metadata
	metadataErr := s.repo.UpdateSourceSyncMetadata(provider.Name(), provider.Version())
	if metadataErr != nil {
		log.Printf("skill sync: warning: failed to update metadata for %s: %v", provider.Name(), metadataErr)
	}

	result.Duration = time.Since(start)

	return result
}

// equalFold is a case-insensitive string comparison.
func equalFold(a, b string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		charA, charB := a[i], b[i]
		if charA >= 'A' && charA <= 'Z' {
			charA += 'a' - 'A'
		}
		if charB >= 'A' && charB <= 'Z' {
			charB += 'a' - 'A'
		}
		if charA != charB {
			return false
		}
	}

	return true
}
