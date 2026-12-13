import { useState } from "react";
import type {
  CreateItemRequest,
  Education,
  EntityItem,
  EntityKind,
  Experience,
  MatchResult,
  Profile,
  Project,
  SelectedItem,
  UpdateItemRequest,
} from "../types";

interface MainPanelProps {
  profile: Profile;
  selected: SelectedItem | null;
  matchResult: MatchResult | null;
  experienceScores?: Map<number, number>;
  onProfileFieldChange: (
    field: "name" | "family_name" | "email" | "phone",
    value: string,
  ) => void;
  onSelectItem: (selected: SelectedItem | null) => void;
  onAddItem: (kind: EntityKind, body: CreateItemRequest) => void;
  onUpdateItem: (selected: SelectedItem, body: UpdateItemRequest) => void;
  onDeleteItem: (selected: SelectedItem) => void;
  onToggleInclude: (selected: SelectedItem, include: boolean) => void;
  onSave: () => void;
  onGenerate: () => void;
  onUploadPicture: (file: File) => void;
  pictureUrl?: string;
  onDropSkill?: (skillName: string, target: SelectedItem) => void;
}

function itemTitle(kind: EntityKind, item: EntityItem): string {
  switch (kind) {
    case "experience":
      return (item as Experience).position;
    case "education":
      return (item as Education).institution;
    case "project":
      return (item as Project).name;
  }
}

function itemSubtitle(kind: EntityKind, item: EntityItem): string {
  switch (kind) {
    case "experience": {
      const exp = item as Experience;
      return [exp.company, exp.start_date, exp.end_date || "Present"]
        .filter(Boolean)
        .join(" · ");
    }
    case "education": {
      const edu = item as Education;
      return [edu.degree, edu.field_of_study].filter(Boolean).join(" · ");
    }
    case "project":
      return (item as Project).url ?? "";
  }
}

function isSkillMatched(
  skillName: string,
  matchResult: MatchResult | null,
): boolean {
  if (!matchResult) {
    return false;
  }
  const lower = skillName.toLowerCase();
  return matchResult.matched.some((keyword) => keyword.toLowerCase() === lower);
}

function ScoreBadge({ score }: { score: number }) {
  const cls = score >= 50 ? "score-badge high" : "score-badge";
  return <span className={cls}>{score}% match</span>;
}

function ItemCard({
  kind,
  item,
  selected,
  matchResult,
  score,
  onSelectItem,
  onDeleteItem,
  onToggleInclude,
  onUpdateItem,
  onDropSkill,
}: {
  kind: EntityKind;
  item: EntityItem;
  selected: SelectedItem | null;
  matchResult: MatchResult | null;
  score?: number;
  onSelectItem: (selected: SelectedItem | null) => void;
  onDeleteItem: (selected: SelectedItem) => void;
  onToggleInclude: (selected: SelectedItem, include: boolean) => void;
  onUpdateItem: (selected: SelectedItem, body: UpdateItemRequest) => void;
  onDropSkill?: (skillName: string, target: SelectedItem) => void;
}) {
  const sel: SelectedItem = { kind, item };
  const isSelected =
    selected !== null && selected.kind === kind && selected.item.id === item.id;
  const [dragOver, setDragOver] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(itemTitle(kind, item));
  const [draftSubtitle, setDraftSubtitle] = useState(itemSubtitle(kind, item));
  const [draftStartDate, setDraftStartDate] = useState("");
  const [draftEndDate, setDraftEndDate] = useState("");

  const startEdit = () => {
    onSelectItem(sel);
    if (kind === "experience") {
      const exp = item as Experience;
      setDraftSubtitle(exp.company);
      setDraftStartDate(exp.start_date ?? "");
      setDraftEndDate(exp.end_date ?? "");
    }
    setEditing(true);
  };

  const saveEdit = () => {
    const body: UpdateItemRequest =
      kind === "experience"
        ? {
            position: draftTitle,
            company: draftSubtitle,
            start_date: draftStartDate || undefined,
            end_date: draftEndDate || undefined,
            description: (item as Experience).description,
            current: (item as Experience).current ?? false,
          }
        : kind === "education"
          ? {
              institution: draftTitle,
              degree: draftSubtitle,
              field_of_study: (item as Education).field_of_study,
              start_date: (item as Education).start_date,
              end_date: (item as Education).end_date,
            }
          : {
              name: draftTitle,
              url: draftSubtitle,
              description: (item as Project).description,
              start_date: (item as Project).start_date,
              end_date: (item as Project).end_date,
            };
    onUpdateItem(sel, body);
    setEditing(false);
  };

  return (
    <div
      className={`item-card${isSelected ? " selected" : ""}${dragOver ? " drag-over" : ""}`}
      onClick={() => onSelectItem(sel)}
      onDragOver={(e) => {
        if (onDropSkill) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setDragOver(true);
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const skillName = e.dataTransfer.getData("text/plain");
        if (skillName && onDropSkill) {
          onDropSkill(skillName, sel);
        }
      }}
    >
      <div className="item-card-header">
        {matchResult && (
          <input
            type="checkbox"
            aria-label={`Include ${itemTitle(kind, item)} in export`}
            checked={item.include_in_export}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => onToggleInclude(sel, e.target.checked)}
          />
        )}
        <div className="item-card-titles">
          <strong>{itemTitle(kind, item)}</strong>
          <span className="item-subtitle">{itemSubtitle(kind, item)}</span>
        </div>
        {kind === "experience" && score !== undefined && (
          <ScoreBadge score={score} />
        )}
        <div className="item-card-actions" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-secondary btn-sm" onClick={startEdit}>
            Edit
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => onDeleteItem(sel)}
          >
            Delete
          </button>
        </div>
      </div>

      {editing && (
        <div className="item-edit-form">
          <label htmlFor={`edit-title-${kind}-${item.id}`}>
            {kind === "experience"
              ? "Job title"
              : kind === "education"
                ? "Institution"
                : "Name"}
          </label>
          <input
            id={`edit-title-${kind}-${item.id}`}
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
          />
          <label htmlFor={`edit-sub-${kind}-${item.id}`}>
            {kind === "experience"
              ? "Company"
              : kind === "education"
                ? "Degree"
                : "URL"}
          </label>
          <input
            id={`edit-sub-${kind}-${item.id}`}
            type="text"
            value={draftSubtitle}
            onChange={(e) => setDraftSubtitle(e.target.value)}
          />
          {kind === "experience" && (
            <div className="inline-actions">
              <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
                <label htmlFor={`edit-start-${item.id}`}>Start date:</label>
                <input
                  id={`edit-start-${item.id}`}
                  type="date"
                  value={draftStartDate}
                  onChange={(e) => setDraftStartDate(e.target.value)}
                />
              </div>
              <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
                <label htmlFor={`edit-end-${item.id}`}>End date:</label>
                <input
                  id={`edit-end-${item.id}`}
                  type="date"
                  value={draftEndDate}
                  onChange={(e) => setDraftEndDate(e.target.value)}
                />
              </div>
            </div>
          )}
          <div className="btn-group">
            <button className="btn btn-success btn-sm" onClick={saveEdit}>
              Save
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {item.skills.length > 0 && (
        <div className="tag-container">
          {item.skills.map((skill) => (
            <span
              key={skill.id}
              className={`skill-tag${isSkillMatched(skill.name, matchResult) ? " matched" : ""}`}
            >
              {skill.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function AddExperienceForm({
  onAddItem,
}: {
  onAddItem: (kind: EntityKind, body: CreateItemRequest) => void;
}) {
  const [position, setPosition] = useState("");
  const [company, setCompany] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");

  const submit = () => {
    if (!position.trim() || !company.trim()) {
      return;
    }
    onAddItem("experience", {
      position: position.trim(),
      company: company.trim(),
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      description: description.trim() || undefined,
    });
    setPosition("");
    setCompany("");
    setStartDate("");
    setEndDate("");
    setDescription("");
  };

  return (
    <div className="add-form">
      <h4>Add Experience</h4>
      <label htmlFor="add-exp-title">Job title:</label>
      <input
        id="add-exp-title"
        type="text"
        value={position}
        onChange={(e) => setPosition(e.target.value)}
      />
      <label htmlFor="add-exp-company">Company:</label>
      <input
        id="add-exp-company"
        type="text"
        value={company}
        onChange={(e) => setCompany(e.target.value)}
      />
      <div className="inline-actions">
        <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
          <label htmlFor="add-exp-start">Start date:</label>
          <input
            id="add-exp-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
          <label htmlFor="add-exp-end">End date:</label>
          <input
            id="add-exp-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>
      <textarea
        aria-label="Description"
        rows={2}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <button onClick={submit} className="btn btn-primary btn-sm">
        Add Experience
      </button>
    </div>
  );
}

function AddEducationForm({
  onAddItem,
}: {
  onAddItem: (kind: EntityKind, body: CreateItemRequest) => void;
}) {
  const [institution, setInstitution] = useState("");
  const [degree, setDegree] = useState("");
  const [fieldOfStudy, setFieldOfStudy] = useState("");

  const submit = () => {
    if (!institution.trim() || !degree.trim()) {
      return;
    }
    onAddItem("education", {
      institution: institution.trim(),
      degree: degree.trim(),
      field_of_study: fieldOfStudy.trim() || undefined,
    });
    setInstitution("");
    setDegree("");
    setFieldOfStudy("");
  };

  return (
    <div className="add-form">
      <h4>Add Education</h4>
      <label htmlFor="add-edu-institution">Institution:</label>
      <input
        id="add-edu-institution"
        type="text"
        value={institution}
        onChange={(e) => setInstitution(e.target.value)}
      />
      <label htmlFor="add-edu-degree">Degree:</label>
      <input
        id="add-edu-degree"
        type="text"
        value={degree}
        onChange={(e) => setDegree(e.target.value)}
      />
      <label htmlFor="add-edu-field">Field of study:</label>
      <input
        id="add-edu-field"
        type="text"
        value={fieldOfStudy}
        onChange={(e) => setFieldOfStudy(e.target.value)}
      />
      <button onClick={submit} className="btn btn-primary btn-sm">
        Add Education
      </button>
    </div>
  );
}

function AddProjectForm({
  onAddItem,
}: {
  onAddItem: (kind: EntityKind, body: CreateItemRequest) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");

  const submit = () => {
    if (!name.trim()) {
      return;
    }
    onAddItem("project", {
      name: name.trim(),
      description: description.trim() || undefined,
      url: url.trim() || undefined,
    });
    setName("");
    setDescription("");
    setUrl("");
  };

  return (
    <div className="add-form">
      <h4>Add Project</h4>
      <label htmlFor="add-proj-name">Project name:</label>
      <input
        id="add-proj-name"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <label htmlFor="add-proj-desc">Description:</label>
      <textarea
        id="add-proj-desc"
        rows={2}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <label htmlFor="add-proj-url">URL:</label>
      <input
        id="add-proj-url"
        type="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      <button onClick={submit} className="btn btn-primary btn-sm">
        Add Project
      </button>
    </div>
  );
}

export function MainPanel({
  profile,
  selected,
  matchResult,
  experienceScores,
  onProfileFieldChange,
  onSelectItem,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onToggleInclude,
  onSave,
  onGenerate,
  onUploadPicture,
  pictureUrl,
  onDropSkill,
}: MainPanelProps) {
  const [addType, setAddType] = useState<EntityKind>("experience");

  const sections: { kind: EntityKind; title: string; items: EntityItem[] }[] = [
    { kind: "experience", title: "Experiences", items: profile.experience },
    { kind: "education", title: "Education", items: profile.education },
    { kind: "project", title: "Personal Projects", items: profile.projects },
  ];

  return (
    <section className="panel main-panel">
      <h2>Profile</h2>

      <div className="inline-actions">
        <div className="input-group" style={{ flex: 1 }}>
          <label htmlFor="profile-name">Name:</label>
          <input
            type="text"
            id="profile-name"
            value={profile.name}
            onChange={(e) => onProfileFieldChange("name", e.target.value)}
          />
        </div>
        <div className="input-group" style={{ flex: 1 }}>
          <label htmlFor="profile-family-name">Family name:</label>
          <input
            type="text"
            id="profile-family-name"
            value={profile.family_name}
            onChange={(e) =>
              onProfileFieldChange("family_name", e.target.value)
            }
          />
        </div>
      </div>

      <div className="inline-actions">
        <div className="input-group" style={{ flex: 1 }}>
          <label htmlFor="profile-email">Email:</label>
          <input
            type="email"
            id="profile-email"
            value={profile.email}
            onChange={(e) => onProfileFieldChange("email", e.target.value)}
          />
        </div>
        <div className="input-group" style={{ flex: 1 }}>
          <label htmlFor="profile-phone">Phone:</label>
          <input
            type="tel"
            id="profile-phone"
            value={profile.phone ?? ""}
            onChange={(e) => onProfileFieldChange("phone", e.target.value)}
          />
        </div>
      </div>

      <div className="inline-actions" style={{ alignItems: "center" }}>
        <label className="btn btn-secondary" htmlFor="picture-upload">
          {pictureUrl ? "Change picture" : "Add picture"}
        </label>
        <input
          id="picture-upload"
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadPicture(file);
            }
          }}
        />
        {pictureUrl && (
          <img
            src={pictureUrl}
            alt="Profile"
            style={{ width: 48, height: 48, borderRadius: "50%" }}
          />
        )}
      </div>

      {sections.map((section) => (
        <div key={section.kind} className="item-section">
          <h3>{section.title}</h3>
          {section.items.length === 0 ? (
            <p className="empty-note">No {section.title.toLowerCase()} yet.</p>
          ) : (
            section.items.map((item) => (
              <ItemCard
                key={item.id}
                kind={section.kind}
                item={item}
                selected={selected}
                matchResult={matchResult}
                score={
                  section.kind === "experience" && experienceScores
                    ? experienceScores.get(item.id)
                    : undefined
                }
                onSelectItem={onSelectItem}
                onDeleteItem={onDeleteItem}
                onToggleInclude={onToggleInclude}
                onUpdateItem={onUpdateItem}
                onDropSkill={onDropSkill}
              />
            ))
          )}
        </div>
      ))}

      <div className="add-section">
        <h3>Add</h3>
        <div className="input-group">
          <label htmlFor="add-type-select">Type:</label>
          <select
            id="add-type-select"
            value={addType}
            onChange={(e) => setAddType(e.target.value as EntityKind)}
          >
            <option value="experience">Experience</option>
            <option value="education">Education</option>
            <option value="project">Project</option>
          </select>
        </div>
        {addType === "experience" && (
          <AddExperienceForm onAddItem={onAddItem} />
        )}
        {addType === "education" && <AddEducationForm onAddItem={onAddItem} />}
        {addType === "project" && <AddProjectForm onAddItem={onAddItem} />}
      </div>

      <div className="btn-group">
        <button onClick={onSave} className="btn btn-success">
          Save
        </button>
        <button onClick={onGenerate} className="btn btn-primary">
          Generate
        </button>
      </div>
    </section>
  );
}
