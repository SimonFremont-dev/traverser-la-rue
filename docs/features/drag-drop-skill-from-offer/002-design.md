# Technical Design — Drag & Drop Skill from Job Offer to Profile

## Approach

Use the native HTML5 Drag and Drop API. No external library needed.

### Data flow

```
JobOfferPanel tag (draggable)
  -> dragstart: set dataTransfer with skill name (text/plain)
  -> MainPanel ItemCard (onDragOver preventDefault, onDrop)
  -> onDrop: read skill name from dataTransfer, call onDropSkill(skillName, { kind, item })
  -> App.tsx: link skill via existing api.link*Skill(), then refresh()
```

### Component changes

**JobOfferPanel.tsx**

- Add `draggable` attribute to skill tag buttons (except deactivated ones)
- Add `onDragStart` handler that sets `e.dataTransfer.setData("text/plain", keyword)`
  and `e.dataTransfer.effectAllowed = "copy"`

**MainPanel.tsx**

- `ItemCard` gets new optional prop `onDropSkill?: (skillName: string, target: SelectedItem) => void`
- Add `onDragOver` (preventDefault to allow drop) and `onDrop` on the item-card div
- Add `dragOver` state for visual highlight

**App.tsx**

- New handler `onDropSkill(skillName, target)` that calls the appropriate
  `api.link*Skill` then `refresh()` and shows a toast
- Pass `onDropSkill` down to `MainPanel` -> `ItemCard`

### CSS

- `.item-card.drag-over` — highlighted border/background when a skill is dragged over
- `.tag[draggable="true"]` — cursor: grab
- `.tag.dragging` — opacity reduced while dragging

### Edge cases

- Dropping a skill that is already linked to the item -> backend should handle
  gracefully (idempotent or error toast)
- Dropping on a card while no profile exists -> not possible (MainPanel only
  renders when profile exists)
- Deactivated skills -> not draggable
