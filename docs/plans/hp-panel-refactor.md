# HP panel refactor

- **Branch:** `refactor/encounter-hp-panel` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** none: no behaviour changes beyond R1's keyboard access
- **Issue:** #61 (HPPanel part)

## User story

As a developer changing the sheet's HP card, I want it split into small,
lint-clean pieces, so a change to one part can't quietly break another.

## Requirements

- **R1** — Current, Max and Temp HP stay tap-to-edit for whoever can edit;
  each is now a button a keyboard reaches. Enter or leaving the box saves
  and logs the change; Escape puts it back and saves nothing.
- **R2** — A value changed elsewhere shows without a reload, as before.
- **R3** — Hit Dice, death saves and rests behave as before.
- **R4** — HPPanel's 18 lint warnings are gone: no database import in the
  component, no state set in effects, no `autoFocus`, no clickable `<p>`,
  no over-long function or file.

## In scope

- `HPPanel` split into `hp/` components, `useHpCard`, `useHpSave`, and
  `useLocalCopy` (a server value the screen may run ahead of).

## Out of scope

- Any visual change.

## Test plan

| Req   | Test                         | Layer     |
| ----- | ---------------------------- | --------- |
| R1-R3 | `HPPanel.component.test.tsx` | component |
| R4    | `npx eslint` on the files    | lint      |
