// Command skill-sync manually triggers a sync of official skill dictionaries
// (ESCO, ROME 4.0, O*NET) into the PostgreSQL skills dictionary.
//
// Usage:
//
//	go run ./cmd/skill-sync [--source=esco,rome] [--force]
//
// Flags:
//
//	--source   comma-separated provider names to sync (default: all enabled in config)
//	--force    re-sync even if the source was synced recently
package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"strings"
	"time"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/config"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/repository"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/sync"
)

// tableSeparatorWidth is the width of the separator line in the summary table.
const tableSeparatorWidth = 70

func main() {
	sourceFlag := flag.String("source", "", "comma-separated provider names (e.g. esco,rome)")
	forceFlag := flag.Bool("force", false, "re-sync even if recently synced")

	flag.Parse()

	cfg := config.LoadFromEnv()
	if cfg.SQLDSN == "" {
		log.Fatal("SQL_DSN is required - set it to connect to PostgreSQL")
	}

	sqlRepo, err := repository.NewSQLRepository(cfg.SQLDSN)
	if err != nil {
		log.Fatalf("failed to connect to PostgreSQL: %v", err)
	}

	run(sqlRepo, cfg, *sourceFlag, *forceFlag)
	_ = sqlRepo.Close()
}

// run performs the actual sync work after the DB connection is established.
func run( //nolint:cyclop // sync logic
	sqlRepo *repository.SQLRepository,
	cfg *config.Config,
	sourceFlag string,
	forceFlag bool,
) {
	// Run migrations first so the schema is up to date
	migErr := sqlRepo.RunMigrations("migrations")
	if migErr != nil {
		log.Printf("Warning: migrations: %v", migErr)
	}

	allProviders := sync.BuildProviders(cfg.SkillSync)
	if len(allProviders) == 0 {
		log.Fatal("no providers enabled - check SKILL_SYNC_ESCO_ENABLED, SKILL_SYNC_ROME_ENABLED, SKILL_SYNC_ONET_ENABLED")
	}

	// Filter by --source if given
	var providers []sync.Provider
	if sourceFlag != "" {
		wanted := strings.Split(sourceFlag, ",")
		for _, p := range allProviders {
			for _, w := range wanted {
				if strings.EqualFold(strings.TrimSpace(w), p.Name()) {
					providers = append(providers, p)

					break
				}
			}
		}
		if len(providers) == 0 {
			log.Fatalf("no matching providers for --source=%s (available: %s)", sourceFlag, providerNames(allProviders))
		}
	} else {
		providers = allProviders
	}

	skillRepo := repository.NewSkillSQLRepository(sqlRepo.DB())
	svc := sync.NewSkillSyncService(sync.NewSQLRepoAdapter(skillRepo), providers, forceFlag)

	fmt.Printf("%-10s %-10s %-10s %-10s %-12s %s\n", "SOURCE", "VERSION", "FETCHED", "INSERTED", "DURATION", "STATUS")
	fmt.Println(strings.Repeat("-", tableSeparatorWidth))

	results, err := svc.SyncAll(context.Background())
	hasError := false
	for _, result := range results {
		status := "OK"
		if result.Skipped {
			status = "SKIPPED"
		} else if result.Error != nil {
			status = "ERROR: " + result.Error.Error()
			hasError = true
		}
		fmt.Printf("%-10s %-10s %-10d %-10d %-12s %s\n",
			result.Source, result.Version, result.Fetched, result.Inserted, result.Duration.Round(time.Millisecond), status)
	}

	if err != nil {
		fmt.Fprintf(os.Stderr, "\nSync error: %v\n", err)
	}
	if hasError {
		os.Exit(1)
	}
}

func providerNames(providers []sync.Provider) string {
	names := make([]string, len(providers))
	for i, p := range providers {
		names[i] = p.Name()
	}

	return strings.Join(names, ", ")
}
