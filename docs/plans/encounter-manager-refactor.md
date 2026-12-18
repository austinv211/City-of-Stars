# Encounter manager refactor

- **Branch:** `refactor/encounter-hp-panel` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** none: no behaviour change
- **Issue:** #61 (useEncounterManager part)

## User story

As a developer changing the DM's encounter list, I want
`useEncounterManager` in focused hooks, so each can be read and tested on
its own.

## Requirements

- **R1** — The DM's encounter list, templates and Run behave as before.
- **R2** — `useEncounterManager`'s 2 lint warnings are gone: no state set
  synchronously in an effect, no over-long function.

## Out of scope

- Any behaviour change.

## Test plan

| Req | Test                         | Layer |
| --- | ---------------------------- | ----- |
| R1  | existing encounter e2e specs | e2e   |
| R2  | `npx eslint`                 | lint  |
