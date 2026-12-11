import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  const [allSkills, setAllSkills] = useState<DbSkill[]>([]);
  const [customName, setCustomName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const { kind, item } = selected;

  const loadSkills = useCallback(async () => {
    try {
      setAllSkills(await api.listSkills());
      setError(null);
    } catch (err) {
      setAllSkills([]);
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const filteredSkills = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [];
    }
    return allSkills.filter((skill) => skill.name.toLowerCase().includes(q));
  }, [allSkills, query]);

  // Close dropdown when clicking outside the search container
  useEffect(() => {
    if (!dropdownOpen) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownOpen]);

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

  const handleAddFromDropdown = (skill: DbSkill) => {
    setQuery("");
    setDropdownOpen(false);
    void addSkill(skill);
  };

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
        <div className="skill-search-container" ref={searchContainerRef}>
          <input
            type="text"
            id="skill-search"
            placeholder="e.g. Go, Docker..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            onFocus={() => {
              if (query.trim()) {
                setDropdownOpen(true);
              }
            }}
          />
          {dropdownOpen && filteredSkills.length > 0 && (
            <ul className="skill-dropdown" role="listbox">
              {filteredSkills.map((skill) => (
                <li key={skill.name} role="option" aria-selected="false">
                  <button
                    type="button"
                    className="skill-dropdown-item"
                    onClick={() => handleAddFromDropdown(skill)}
                    disabled={busy}
                  >
                    {skill.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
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

      <h3>Skills dictionary ({allSkills.length})</h3>
      {allSkills.length === 0 ? (
        <p className="empty-note">No skills found.</p>
      ) : (
        <ul className="db-skills">
          {allSkills.map((skill) => (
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
