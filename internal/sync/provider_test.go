//nolint:exhaustruct,exhaustruct_v5 // test fixtures and HTTP clients use partial structs
package sync

import (
	"context"
	"errors"
	"testing"
)

// mockProvider is a test double implementing Provider.
type mockProvider struct {
	name    string
	version string
	entries []SkillEntry
	err     error
}

func (m *mockProvider) Name() string    { return m.name }
func (m *mockProvider) Version() string { return m.version }
func (m *mockProvider) Fetch(ctx context.Context) ([]SkillEntry, error) {
	if m.err != nil {
		return nil, m.err
	}
	return m.entries, nil
}

func TestProviderInterface_MockImplementsContract(t *testing.T) {
	// Compile-time check: mockProvider satisfies Provider.
	var _ Provider = (*mockProvider)(nil)

	p := &mockProvider{
		name:    "ESCO",
		version: "v1.2.1",
		entries: []SkillEntry{
			{Name: "Go", ExternalID: "http://data.europa.eu/esco/skill/abc", TypeName: "Programming Language"},
			{Name: "Communication", ExternalID: "http://data.europa.eu/esco/skill/def", TypeName: "Transversal Skill"},
		},
	}

	if p.Name() != "ESCO" {
		t.Errorf("Name() = %q, want %q", p.Name(), "ESCO")
	}
	if p.Version() != "v1.2.1" {
		t.Errorf("Version() = %q, want %q", p.Version(), "v1.2.1")
	}

	entries, err := p.Fetch(context.Background())
	if err != nil {
		t.Fatalf("Fetch() error = %v", err)
	}
	if len(entries) != 2 {
		t.Fatalf("Fetch() returned %d entries, want 2", len(entries))
	}
	if entries[0].Name != "Go" {
		t.Errorf("entries[0].Name = %q, want %q", entries[0].Name, "Go")
	}
	if entries[1].TypeName != "Transversal Skill" {
		t.Errorf("entries[1].TypeName = %q, want %q", entries[1].TypeName, "Transversal Skill")
	}
}

func TestProviderInterface_FetchError(t *testing.T) {
	p := &mockProvider{
		name: "ROME",
		err:  errors.New("network error"),
	}

	entries, err := p.Fetch(context.Background())
	if err == nil {
		t.Fatal("Fetch() should return error")
	}
	if entries != nil {
		t.Errorf("Fetch() entries = %v, want nil on error", entries)
	}
}

func TestSyncResult_Fields(t *testing.T) {
	r := SyncResult{
		Source:   "ESCO",
		Version:  "v1.2.1",
		Fetched:  100,
		Inserted: 80,
		Skipped:  false,
	}
	if r.Source != "ESCO" || r.Fetched != 100 || r.Inserted != 80 || r.Skipped {
		t.Errorf("SyncResult fields not set correctly: %+v", r)
	}
}
