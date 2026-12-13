# Feature Spec — Drag & Drop Skill from Job Offer to Profile

## Goal

Allow the user to drag a detected skill tag from the Job Offer panel (left)
and drop it onto an experience, education, or project card in the Main
panel (center). Dropping links that skill to the target item.

## User Stories

1. As a user, after loading a job offer, I see detected skills as draggable
   tags in the left panel.
2. As a user, I can drag a skill tag from the job offer panel onto any item
   card (experience, education, project) in the main panel.
3. As a user, when I drop the skill on an item card, the skill is linked to
   that item (same as using the skill search in the Skill panel).
4. As a user, I see visual feedback while dragging (the tag follows the
   cursor) and when hovering over a valid drop target (highlight).
5. As a user, deactivated skills cannot be dragged (they are greyed out).

## Acceptance Criteria

- [ ] Skill tags in the Job Offer panel are draggable via HTML5 drag-and-drop
- [ ] Item cards in the Main panel are valid drop targets with visual feedback
- [ ] Dropping a skill on an item card calls the same link-skill API as the
      Skill panel
- [ ] After a successful drop, the profile refreshes and the skill appears
      under the target item
- [ ] Deactivated skill tags are not draggable
- [ ] Tests cover: draggable attribute, drop handler, deactivated not draggable

## Non-goals

- No drag-and-drop reordering of items
- No multi-select drag
- No touch-device drag (HTML5 DnD is desktop-only; out of scope)
