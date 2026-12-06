import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type {
  DbSkill,
  EntityKind,
  LinkSkillRequest,
  SelectedItem,
} from "../types";

function linkSkill(
  profileId: number,
  kind: EntityKind,
  itemId: number,
  body: LinkSkillRequest,
): Promise<unknown> {
  switch (kind) {
    case "experience":
      return api.linkExperienceSkill(profileId, itemId, body);
    case "education":
      return api.linkEducationSkill(profileId, itemId, body);
    case "project":
      return api.linkProjectSkill(profileId, itemId, body);
  }
}

function unlinkSkill(
  profileId: number,
  kind: EntityKind,
  itemId: number,
  skillId: number,
): Promise<void> {
  switch (kind) {
    case "experience":
      return api.unlinkExperienceSkill(profileId, itemId, skillId);
    case "education":
      return api.unlinkEducationSkill(profileId, itemId, skillId);
    case "project":
      return api.unlinkProjectSkill(profileId, itemId, skillId);
  }
}

export function SkillPanel({
  profileId,
  selected,
  onClose,
  onChanged,
}: {
  profileId: number;
  selected: SelectedItem;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [query, setQuery] = useState("");
  const [skills, setSkills] = useState<DbSkill[]>([]);
  const [customName, setCustomName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { kind, item } = selected;

  const loadSkills = useCallback(async () => {
    try {
      setSkills(await api.listSkills());
    } catch {
      // the panel still works with an empty dictionary
      setSkills([]);
    }
  }, []);

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const search = async () => {
    const q = query.trim();
    try {
      setSkills(q ? await api.searchSkills(q) : await api.listSkills());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      setError(null);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const addSkill = (skill: DbSkill) =>
    run(() => linkSkill(profileId, kind, item.id, { skill_name: skill.name }));

  const removeSkill = (skillId: number) =>
    run(() => unlinkSkill(profileId, kind, item.id, skillId));

  const createCustomSkill = () =>
    run(async () => {
      const name = customName.trim();
      if (!name) {
        throw new Error("Please enter a skill name");
      }
      const created = await api.createCustomSkill(profileId, { name });
      await linkSkill(profileId, kind, item.id, {
        custom_skill_id: created.id,
        skill_name: name,
      });
      setCustomName("");
    });

  return (
    <aside className="panel skill-panel">
      <div className="skill-panel-header">
        <h2>Skills</h2>
        <button onClick={onClose} className="btn btn-secondary btn-sm">
          Close
        </button>
      </div>
      <p className="hint">
        Linking skills to{" "}
        <strong>
          {kind} #{item.id}
        </strong>
      </p>

      {error && (
        <p className="error-note" role="alert">
          {error}
        </p>
      )}

      <div className="input-group">
        <label htmlFor="skill-search">Search skills:</label>
        <div className="inline-actions">
          <input
            type="text"
            id="skill-search"
            placeholder="e.g. Go, Docker..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                void search();
              }
            }}
          />
          <button
            onClick={() => void search()}
            className="btn btn-primary btn-sm"
            disabled={busy}
          >
            Search
          </button>
        </div>
      </div>

      <h3>Linked skills ({item.skills.length})</h3>
      {item.skills.length === 0 ? (
        <p className="empty-note">No skills linked yet.</p>
      ) : (
        <ul className="linked-skills">
          {item.skills.map((skill) => (
            <li key={skill.id} className="linked-skill">
              <span>
                {skill.name}
                {skill.source === "custom" && (
                  <em className="custom-badge">custom</em>
                )}
              </span>
              <button
                onClick={() => void removeSkill(skill.id)}
                className="btn btn-danger btn-sm"
                disabled={busy}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <h3>Skills dictionary ({skills.length})</h3>
      {skills.length === 0 ? (
        <p className="empty-note">No skills found.</p>
      ) : (
        <ul className="db-skills">
          {skills.map((skill) => (
            <li key={skill.name} className="db-skill">
              <span>{skill.name}</span>
              <button
                onClick={() => void addSkill(skill)}
                className="btn btn-success btn-sm"
                disabled={busy}
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="input-group">
        <label htmlFor="custom-skill-name">New custom skill:</label>
        <div className="inline-actions">
          <input
            type="text"
            id="custom-skill-name"
            placeholder="e.g. Proprietary tool"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
          />
          <button
            onClick={() => void createCustomSkill()}
            className="btn btn-success btn-sm"
            disabled={busy}
          >
            Create Custom Skill
          </button>
        </div>
      </div>
    </aside>
  );
}
