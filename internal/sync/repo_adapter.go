package sync

import (
	"fmt"
	"time"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/repository"
)

// SQLRepoAdapter adapts *repository.SkillSQLRepository to the SkillRepo
// interface used by SkillSyncService.
type SQLRepoAdapter struct {
	repo *repository.SkillSQLRepository
}

// NewSQLRepoAdapter wraps a SkillSQLRepository for use with SkillSyncService.
func NewSQLRepoAdapter(repo *repository.SkillSQLRepository) *SQLRepoAdapter {
	return &SQLRepoAdapter{repo: repo}
}

// GetSourceByName returns the source ID and last sync timestamp.
func (a *SQLRepoAdapter) GetSourceByName(name string) (int, time.Time, error) {
	src, err := a.repo.GetSourceSyncMetadata(name)
	if err != nil {
		return 0, time.Time{}, err
	}
	var lastSynced time.Time
	if src.LastSyncedAt != nil && *src.LastSyncedAt != "" {
		t, err := time.Parse(time.RFC3339, *src.LastSyncedAt)
		if err == nil {
			lastSynced = t
		}
	}

	return src.ID, lastSynced, nil
}

// ResolveTypeID returns the type ID for a type name.
func (a *SQLRepoAdapter) ResolveTypeID(typeName string) (int, error) {
	return a.repo.ResolveTypeID(typeName)
}

// BulkInsertSkillsForSource converts SkillEntries to models.Skill and inserts them.
func (a *SQLRepoAdapter) BulkInsertSkillsForSource(
	sourceID int,
	entries []SkillEntry,
	resolveType func(string) (int, error),
) (int, error) {
	skills := make([]*models.Skill, 0, len(entries))
	for _, entry := range entries {
		typeID, typeErr := resolveType(entry.TypeName)
		if typeErr != nil {
			return 0, fmt.Errorf("resolve type %q: %w", entry.TypeName, typeErr)
		}
		skills = append(skills, &models.Skill{ //nolint:exhaustruct,exhaustruct_v5 // only insert-relevant fields set
			SourceID:    sourceID,
			TypeID:      typeID,
			Name:        entry.Name,
			ExternalID:  entry.ExternalID,
			Description: entry.Description,
		})
	}
	if err := a.repo.BulkInsertSkills(skills); err != nil {
		return 0, err
	}

	return len(skills), nil
}

// UpdateSourceSyncMetadata records the sync timestamp and upstream version.
func (a *SQLRepoAdapter) UpdateSourceSyncMetadata(sourceName, version string) error {
	return a.repo.UpdateSourceSyncMetadata(sourceName, version)
}
