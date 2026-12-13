# Implementation — Drag & Drop Skill from Job Offer to Profile

## Changes

### `web/src/components/JobOfferPanel.tsx`

- Skill tags now have `draggable={!isDeactivated}` — deactivated tags are not draggable
- Added `onDragStart` handler that sets `dataTransfer.setData("text/plain", keyword)` with `effectAllowed = "copy"`
- Updated tooltip to hint at drag-to-link

### `web/src/components/MainPanel.tsx`

- `ItemCard` accepts new optional `onDropSkill` prop
- Item card div has `onDragOver` (preventDefault + dropEffect), `onDragLeave`, and `onDrop` handlers
- `dragOver` state toggles a `drag-over` CSS class for visual feedback
- `MainPanelProps` and `MainPanel` pass `onDropSkill` through to each `ItemCard`

### `web/src/App.tsx`

- New `onDropSkill(skillName, target)` handler calls the appropriate `api.link*Skill()` based on `target.kind`, then `refresh()` and shows a success toast
- Passed to `<MainPanel onDropSkill={onDropSkill} />`

### `web/src/styles.css`

- `button.tag[draggable="true"]` — cursor: grab/grabbing
- `.item-card.drag-over` — green highlight border/background

## Tests

### JobOfferPanel.test.tsx (+3 tests)

- Skill tags are draggable when not deactivated
- Deactivated skill tags are not draggable
- Drag start sets the skill name in dataTransfer

### MainPanel.test.tsx (+3 tests)

- Dropping a skill on an item card calls onDropSkill with correct args
- Item card shows drag-over class during dragOver, removes on dragLeave
- Dropping without onDropSkill does not throw

## Verification

- All 55 tests pass (6 test files)
- TypeScript compiles with no errors
- ESLint clean on all modified files
