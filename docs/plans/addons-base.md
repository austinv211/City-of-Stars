# Add-on base

- **Branch:** `feature/addons-base` (from `origin/master`, after stage 1
  merges)
- **Status:** Draft
- **Part of:** [Generalization and add-ons](generalization-and-addons.md),
  stage 2
- **Decisions:** [0025](../decisions/0025-ship-addons-in-stages.md),
  [0030](../decisions/0030-addons-are-first-party-modules.md),
  [0032](../decisions/0032-motion-for-animation.md)

## User story

As a DM, I want to browse homebrew add-ons and switch them on for my
campaign, so that my table gets new rules and UI without me building them.
As a developer, I want a small, stable contract for add-ons, so that a new
add-on doesn't need changes to the app and app updates don't break
add-ons.

## Background

Stage 1 gives every campaign meters, abilities and triggers. An add-on
packages those with code the mechanics editor can't express: custom sheet
panels, encounter flows, rest scenes, transformations. Add-ons are
TypeScript modules shipped with the app (decision
[0030](../decisions/0030-addons-are-first-party-modules.md)).

## Requirements

- **R1:** An add-on is a module in `src/frontend/addons/<id>/` that exports
  one object satisfying the `AddOn` contract:
  - identity: id, name, tagline, description, version, contract version,
    gallery art;
  - **mechanics**: the meters, abilities and triggers it brings (stage 1
    format);
  - **slots**: React components for named places: sheet panel, character
    card badge, encounter quick-ref section, campaign page panel, add-on
    settings;
  - **hooks**: typed callbacks the app calls: on rest, on turn start, on
    ability used, on character portrait (to swap art);
  - **settings**: a schema of the DM's options, with defaults.
- **R2:** The app finds add-ons through one registry. Core and feature code
  never import from `src/frontend/addons/`; an ESLint rule fails the build
  if they do. Add-ons import only from a public `addons/sdk` module.
- **R3:** DMs get an **Add-ons** page (`/dm/addons`): a gallery of cards,
  each with art, name, tagline and the list of what it adds. Opening a
  card shows a preview and the full description. Text is short; the page
  feels premium on phone and desktop.
- **R4:** The DM switches an add-on on or off per campaign. On: its
  mechanics are added to the campaign, marked as owned by the add-on, and
  its slots and hooks start working. Off: everything it added is hidden
  and its hooks stop; data is kept, and switching it back on restores it.
- **R5:** The DM edits an add-on's settings from its card. Its mechanics
  can be tuned in the Mechanics page (names, numbers, triggers) but not
  deleted while the add-on is on.
- **R6:** Each add-on stores its own data per campaign and per character
  as JSON keyed by add-on id, with a schema version. An add-on provides a
  `migrate` function from older versions; the app runs it when loading
  older data.
- **R7:** An add-on whose contract version the app doesn't support can't be
  switched on, and a switched-on one is paused with a message to the DM
  instead of crashing the app. Each slot renders inside an error boundary.
- **R8:** A test-only add-on exercises every slot and hook, so contract
  changes that break add-ons fail CI.
- **R9:** `docs/references/addons.md` explains the contract and how to
  build an add-on, with the test add-on as the example.

## In scope

- Migration: `campaign_addons` (campaign, add-on id, enabled, settings,
  data) and per-character add-on data. RLS: DM writes campaign rows;
  character data follows the add-on's permission (see open questions).
- Adding `motion` as a dependency and a shared transition kit (decision
  [0032](../decisions/0032-motion-for-animation.md)).

## Out of scope

- Real add-ons (stages 3 and 4).
- Third-party add-ons, a store, payments or runtime loading.
- Add-ons changing rules-as-written maths (AC, attacks) except through a
  hook the contract defines.

## Constraints

- Turning an add-on off never deletes data.
- No add-on code runs for campaigns that haven't switched it on; add-on
  modules are lazy-loaded.
- Migration proven locally; production needs the developer's go-ahead.

## Open questions

- [ ] Can an add-on let players change their own meters (e.g. a vampire
      choosing to feed), unlike stage 1's DM-only rule? Recommended: yes,
      each add-on action declares who may take it, enforced by RLS on
      add-on data.
- [ ] Should a Player see which add-ons are on? Recommended: yes, a small
      "Add-ons" list on the campaign page, read-only.

## Test plan

| Req    | Test                                                                   | Layer     |
| ------ | ---------------------------------------------------------------------- | --------- |
| R1, R8 | `registry.test.ts` with the test add-on: every slot and hook is called | unit      |
| R2     | ESLint `no-restricted-imports` rule; a fixture import fails lint       | lint      |
| R4, R5 | `addons.spec.ts`: switch on, mechanics appear, off hides, on restores  | e2e       |
| R4     | `addons.db.test.ts`: only the DM writes `campaign_addons`              | db        |
| R6     | `addonData.test.ts`: old data migrated on load                         | unit      |
| R7     | `AddOnSlot.component.test.tsx`: a throwing slot shows the fallback     | component |
| R3     | `verify:responsive`, `verify:android` screenshots of the gallery       | e2e       |

## Manual testing

1. Switch the test add-on on in a campaign on Android and check the sheet
   and encounter quick ref slots.
2. Switch it off mid-encounter; nothing breaks for players.
