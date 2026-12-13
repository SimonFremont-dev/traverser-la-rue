-- +atlas:sum "Add sync metadata columns to source and soft-skill types"

-- ============================================
-- SYNC METADATA ON SOURCE
-- ============================================
-- Tracks when each official source was last synced and which upstream
-- version was imported, so the sync service can skip already-synced sources.

ALTER TABLE source ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE source ADD COLUMN IF NOT EXISTS upstream_version VARCHAR(50);

-- ============================================
-- SOFT SKILL / COMPETENCE TYPES
-- ============================================
-- New type entries so soft skills from ESCO (transversal), ROME (savoir-être)
-- and O*NET (abilities) can be classified distinctly from hard skills.

INSERT INTO type (name, description) VALUES
    ('Soft Skill', 'Transversal / soft skills (communication, teamwork, problem-solving, ...)'),
    ('Transversal Skill', 'ESCO transversal skills and competences'),
    ('Competence', 'ROME savoir-être and EU competence frameworks (EntreComp, LifeComp)')
ON CONFLICT (name) DO NOTHING;
