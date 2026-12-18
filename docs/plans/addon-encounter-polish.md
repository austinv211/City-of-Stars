# Add-on gallery and encounter polish

- **Branch:** `fix/addon-encounter-polish` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** [0096](../decisions/0096-addon-encounter-polish.md)
- **Issues:** #55, #56, #58, #59

## User story

As a DM, I want the add-on switches, the add-on settings and the encounter
turn bar to show the truth from the first moment, so I never act on a
screen that hasn't caught up.

## Requirements

- **R1** (#55) — Until the campaign's add-on rows load, the gallery's
  switches are disabled, so a click can't flip an add-on by mistake.
- **R2** (#56) — After an add-on's settings save, the gallery reloads the
  rows, so the form shows the saved value without waiting for realtime.
- **R3** (#58) — An encounter with a current turn never shows "Not
  started" while its combatants load; the turn bar waits quietly.
- **R4** (#59) — ESLint ignores `artifacts/**`, so local lint counts match
  CI when a Playwright build is present.

## In scope

- `AddOnsPage`, `AddOnSettings`, `encounterStage`, `TurnBar`, the ESLint
  ignores.

## Out of scope

- #57 and #60, which need database work: their own plans.

## Constraints

- No migration.

## Test plan

| Req | Test                                                       | Layer           |
| --- | ---------------------------------------------------------- | --------------- |
| R1  | switches disabled while rows load                          | component       |
| R2  | a settings save reloads the rows                           | component       |
| R3  | a started stage with no combatants yet isn't "Not started" | unit, component |
| R4  | config only; `npx eslint .` with `artifacts/` present      | manual          |
