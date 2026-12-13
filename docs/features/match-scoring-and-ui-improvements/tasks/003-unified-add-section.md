# Task 003 — Unified Add section in MainPanel (TDD)

**Type**: sequential (independent of tasks 001/002, but same file as 004)

## What

Replace the three always-visible add forms with a single "Add" section that
has a type selector dropdown.

## Implementation

- In `MainPanel.tsx`, add `const [addType, setAddType] = useState<EntityKind>("experience")`.
- Replace `<div className="add-forms">` with:
  ```tsx
  <div className="add-section">
    <h3>Add</h3>
    <select
      value={addType}
      onChange={(e) => setAddType(e.target.value as EntityKind)}
    >
      <option value="experience">Experience</option>
      <option value="education">Education</option>
      <option value="project">Project</option>
    </select>
    {addType === "experience" && <AddExperienceForm onAddItem={onAddItem} />}
    {addType === "education" && <AddEducationForm onAddItem={onAddItem} />}
    {addType === "project" && <AddProjectForm onAddItem={onAddItem} />}
  </div>
  ```

## Tests (in `MainPanel.test.tsx`)

- Only one form visible at a time
- Default is Experience form
- Switching dropdown shows Education form, then Project form
- Submitting still calls onAddItem with correct kind

## Files

- `web/src/components/MainPanel.tsx`
- `web/src/components/MainPanel.test.tsx`
- `web/src/styles.css` (add `.add-section` style if needed)
