//nolint:exhaustruct,exhaustruct_v5 // test fixtures and HTTP clients use partial structs
package sync

import (
	"context"
	"errors"
	"testing"
	"time"
)

// stubSkillRepo is a minimal in-memory implementation of the repository
// methods the sync service needs.
type stubSkillRepo struct {
	sources     map[string]stubSource
	typeIDs     map[string]int
	skills      []stubSkill
	inserted    int
	metadataUpd []string
}

type stubSource struct {
	id           int
	name         string
	lastSyncedAt time.Time
	version      string
}

type stubSkill struct {
	sourceID    int
	typeID      int
	name        string
	externalID  string
	description string
}

func newStubRepo() *stubSkillRepo {
	return &stubSkillRepo{
		sources: map[string]stubSource{
			"ESCO":  {id: 1, name: "ESCO"},
			"ROME":  {id: 3, name: "ROME"},
			"O*NET": {id: 2, name: "O*NET"},
		},
		typeIDs: map[string]int{
			"Other":             12,
			"Transversal Skill": 13,
			"Soft Skill":        14,
		},
	}
}

// skillRepo abstracts the SkillSQLRepository methods used by the service.
type skillRepo interface {
	GetSourceByName(name string) (sourceID int, lastSyncedAt time.Time, err error)
	ResolveTypeID(typeName string) (int, error)
	BulkInsertSkillsForSource(sourceID int, entries []SkillEntry, resolveType func(string) (int, error)) (int, error)
	UpdateSourceSyncMetadata(sourceName, version string) error
}

// stubRepoAdapter adapts stubSkillRepo to skillRepo.
type stubRepoAdapter struct {
	repo *stubSkillRepo
}

func (a *stubRepoAdapter) GetSourceByName(name string) (int, time.Time, error) {
	s, ok := a.repo.sources[name]
	if !ok {
		return 0, time.Time{}, errors.New("source not found")
	}
	return s.id, s.lastSyncedAt, nil
}

func (a *stubRepoAdapter) ResolveTypeID(typeName string) (int, error) {
	id, ok := a.repo.typeIDs[typeName]
	if !ok {
		return 0, errors.New("type not found: " + typeName)
	}
	return id, nil
}

func (a *stubRepoAdapter) BulkInsertSkillsForSource(sourceID int, entries []SkillEntry, resolveType func(string) (int, error)) (int, error) {
	inserted := 0
	for _, e := range entries {
		typeID, err := resolveType(e.TypeName)
		if err != nil {
			return inserted, err
		}
		a.repo.skills = append(a.repo.skills, stubSkill{
			sourceID: sourceID, typeID: typeID, name: e.Name, externalID: e.ExternalID, description: e.Description,
		})
		inserted++
	}
	return inserted, nil
}

func (a *stubRepoAdapter) UpdateSourceSyncMetadata(sourceName, version string) error {
	s := a.repo.sources[sourceName]
	s.lastSyncedAt = time.Now()
	s.version = version
	a.repo.sources[sourceName] = s
	a.repo.metadataUpd = append(a.repo.metadataUpd, sourceName+":"+version)
	return nil
}

func TestSkillSyncService_SyncAll(t *testing.T) {
	repo := &stubRepoAdapter{repo: newStubRepo()}

	esco := &mockProvider{
		name:    "ESCO",
		version: "v1.2.1",
		entries: []SkillEntry{
			{Name: "Go", TypeName: "Other", ExternalID: "esco-1"},
			{Name: "Communication", TypeName: "Transversal Skill", ExternalID: "esco-2"},
		},
	}
	rome := &mockProvider{
		name:    "ROME",
		version: "4.0",
		entries: []SkillEntry{
			{Name: "Communiquer", TypeName: "Soft Skill", ExternalID: "rome-1"},
		},
	}

	svc := NewSkillSyncService(repo, []Provider{esco, rome}, false)
	results, err := svc.SyncAll(context.Background())
	if err != nil {
		t.Fatalf("SyncAll() error = %v", err)
	}
	if len(results) != 2 {
		t.Fatalf("SyncAll() returned %d results, want 2", len(results))
	}

	// ESCO result
	if results[0].Source != "ESCO" || results[0].Fetched != 2 || results[0].Inserted != 2 || results[0].Error != nil {
		t.Errorf("results[0] = %+v", results[0])
	}
	// ROME result
	if results[1].Source != "ROME" || results[1].Fetched != 1 || results[1].Inserted != 1 {
		t.Errorf("results[1] = %+v", results[1])
	}

	// Verify metadata was updated
	if len(repo.repo.metadataUpd) != 2 {
		t.Errorf("metadata updates = %v, want 2", repo.repo.metadataUpd)
	}
}

func TestSkillSyncService_SkipsRecentlySynced(t *testing.T) {
	stub := newStubRepo()
	stub.sources["ESCO"] = stubSource{id: 1, name: "ESCO", lastSyncedAt: time.Now().Add(-1 * time.Hour)} // synced 1h ago
	repo := &stubRepoAdapter{repo: stub}

	p := &mockProvider{name: "ESCO", version: "v1.2.1", entries: []SkillEntry{{Name: "Go", TypeName: "Other"}}}
	svc := NewSkillSyncService(repo, []Provider{p}, false) // force=false

	results, err := svc.SyncAll(context.Background())
	if err != nil {
		t.Fatalf("SyncAll() error = %v", err)
	}
	if len(results) != 1 {
		t.Fatalf("got %d results", len(results))
	}
	if !results[0].Skipped {
		t.Error("should skip recently-synced source")
	}
	if results[0].Fetched != 0 {
		t.Errorf("Fetched = %d, want 0 when skipped", results[0].Fetched)
	}
}

func TestSkillSyncService_ForceReSyncs(t *testing.T) {
	stub := newStubRepo()
	stub.sources["ESCO"] = stubSource{id: 1, name: "ESCO", lastSyncedAt: time.Now().Add(-1 * time.Hour)}
	repo := &stubRepoAdapter{repo: stub}

	p := &mockProvider{name: "ESCO", version: "v1.2.1", entries: []SkillEntry{{Name: "Go", TypeName: "Other"}}}
	svc := NewSkillSyncService(repo, []Provider{p}, true) // force=true

	results, _ := svc.SyncAll(context.Background())
	if results[0].Skipped {
		t.Error("should NOT skip when force=true")
	}
	if results[0].Fetched != 1 {
		t.Errorf("Fetched = %d, want 1", results[0].Fetched)
	}
}

func TestSkillSyncService_ProviderErrorDoesNotStopOthers(t *testing.T) {
	repo := &stubRepoAdapter{repo: newStubRepo()}

	bad := &mockProvider{name: "ESCO", version: "v1.2.1", err: errors.New("network down")}
	good := &mockProvider{name: "ROME", version: "4.0", entries: []SkillEntry{{Name: "X", TypeName: "Other"}}}

	svc := NewSkillSyncService(repo, []Provider{bad, good}, false)
	results, err := svc.SyncAll(context.Background())
	// SyncAll returns results even with partial errors; err may be non-nil
	_ = err
	if len(results) != 2 {
		t.Fatalf("got %d results, want 2", len(results))
	}
	if results[0].Error == nil {
		t.Error("results[0].Error should be set for failed provider")
	}
	if results[1].Error != nil {
		t.Errorf("results[1].Error = %v, want nil", results[1].Error)
	}
	if results[1].Inserted != 1 {
		t.Errorf("results[1].Inserted = %d, want 1", results[1].Inserted)
	}
}

func TestSkillSyncService_SyncSourceByName(t *testing.T) {
	repo := &stubRepoAdapter{repo: newStubRepo()}
	p := &mockProvider{name: "ESCO", version: "v1.2.1", entries: []SkillEntry{{Name: "Go", TypeName: "Other"}}}

	svc := NewSkillSyncService(repo, []Provider{p}, false)
	result, err := svc.SyncSource(context.Background(), "ESCO")
	if err != nil {
		t.Fatalf("SyncSource() error = %v", err)
	}
	if result.Source != "ESCO" || result.Inserted != 1 {
		t.Errorf("result = %+v", result)
	}

	// Unknown source
	_, err = svc.SyncSource(context.Background(), "UNKNOWN")
	if err == nil {
		t.Error("SyncSource() should error for unknown source")
	}
}
