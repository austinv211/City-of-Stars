# Add-on base

- **Branch:** `feature/addons-base` (from `origin/master`, after stage 1
  merges)
- **Status:** Done: merged in #38
- **Part of:** [Generalization and add-ons](generalization-and-addons.md),
  stage 2
- **Decisions:** [0025](../decisions/0025-ship-addons-in-stages.md),
  [0030](../decisions/0030-addons-are-first-party-modules.md),
  [0032](../decisions/0032-motion-for-animation.md),
  [0034](../decisions/0034-demos-and-four-lens-reviews.md),
  [0036](../decisions/0036-addon-action-permissions.md),
  [0050](../decisions/0050-addon-gallery-placement-and-notices.md),
  [0051](../decisions/0051-crimson-thirst-name.md),
  [0052](../decisions/0052-addon-base-build-choices.md)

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
    format, each ability with its **who** setting);
  - **slots**: React components for named places: sheet panel, character
    card badge, encounter quick-ref section, campaign page panel, add-on
    settings, character creator step;
  - **hooks**: typed callbacks the app calls: on rest, on turn start, on
    ability used, on character portrait (to swap art);
  - **settings**: a schema of the DM's options, with defaults.
- **R2:** The app finds add-ons through one registry. Core and feature code
  never import from `src/frontend/addons/`; an ESLint rule fails the build
  if they do. Add-ons import only from a public `addons/sdk` module.
- **R3:** DMs get an **Add-ons** page (`/dm/addons`), its own item in the
  DM nav next to Mechanics: a gallery of cards, each with art, name,
  tagline and the list of what it adds. Opening a card shows a preview and
  the full description. Card art follows one spec (size, framing, palette)
  in `docs/references/addons.md`. Until stages 3 and 4 ship, Wild Forms
  and Crimson Thirst appear as **Coming soon** cards that can't be switched on;
  the test add-on is registered only in dev and e2e builds (decision
  [0050](../decisions/0050-addon-gallery-placement-and-notices.md)).
- **R4:** The DM switches an add-on on or off per campaign. On: its
  mechanics are added to the campaign, marked as owned by the add-on, and
  its slots and hooks start working. Off: everything it added is hidden
  and its hooks stop; data is kept, and switching it back on restores it.
  Players see a short entry in the campaign's notices feed (stage 1's
  notices and badge) when an add-on is switched on or off, such as "The
  DM turned on Crimson Thirst." (decision
  [0050](../decisions/0050-addon-gallery-placement-and-notices.md)).
- **R5:** The DM edits an add-on's settings from its card. Its mechanics
  can be tuned on the Mechanics page (names, numbers, triggers) but not
  deleted while the add-on is on.
- **R6:** Players see the campaign's add-ons in a read-only list on the
  campaign page, each opening its card (decision
  [0036](../decisions/0036-addon-action-permissions.md)).
- **R7:** Add-on actions that change values go through stage 1's
  ability-use function, which enforces each ability's **who** setting.
  Add-on data a player may write is limited by RLS to their own
  characters.
- **R8:** Each add-on stores its own data per campaign and per character
  as JSON keyed by add-on id, with a schema version. An add-on provides a
  `migrate` function from older versions; the app runs it when loading
  older data.
- **R9:** An add-on whose contract version the app doesn't support can't be
  switched on, and a switched-on one is paused with a message to the DM
  instead of crashing the app. Each slot renders inside an error boundary.
- **R10:** A test-only add-on exercises every slot and hook, so contract
  changes that break add-ons fail CI.
- **R11:** `docs/references/addons.md` explains the contract, the card art
  spec and how to build an add-on, with the test add-on as the example.

## Demos

1. **Add-on gallery:** card layouts and art treatments, the detail view,
   switching on, on phone and desktop.
2. **Transition kit:** the shared `motion` presets (enter, transform,
   rest) at two or three timings, with reduced motion.

### Demo picks

Approved 2026-12-15 from the demo canvas (artifact
`77df0b49-86a2-4261-8874-5a0008a9f816`):

- **Gallery:** option A, art tiles. A grid of cards with a 16:9 art band,
  the name in Cinzel, the tagline, chips for what it adds, then Details
  and the switch or a "Coming soon" label. Opening a card shows a side
  panel on desktop and a bottom sheet on phones.
- **Card art:** 16:9, one hue per add-on on a dark ground, emblem
  centred, a 1 px inset frame 10 px in. Drawn as SVG in code.
- **Transition kit:** standard timing. Enter 200 ms, transform 600 ms,
  rest 1800 ms, easing `cubic-bezier(0.2, 0.8, 0.2, 1)`. Reduced motion
  turns each into a 120 ms fade with no movement.

## In scope

- Migration: `campaign_addons` (campaign, add-on id, enabled, settings,
  data) and per-character add-on data, with RLS: DM writes campaign rows.
- Adding `motion` as a dependency and a shared transition kit in the SDK
  (decision [0032](../decisions/0032-motion-for-animation.md)).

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

## Review

Four-lens review of this plan, 2026-12-15.

| Lens          | Finding                                                                           | Kind     | Resolution                               |
| ------------- | --------------------------------------------------------------------------------- | -------- | ---------------------------------------- |
| Product owner | Players had no way to know which house rules are in play.                         | blocking | R6: read-only list on the campaign page  |
| Product owner | The gallery is the future showcase for paid add-ons; it should look the part now. | note     | R3, demo 1; no pricing UI                |
| Head artist   | Without one art spec, each add-on's card will look different.                     | blocking | R3, R11: card art spec                   |
| Head artist   | Each add-on inventing its own motion would feel inconsistent.                     | note     | Shared transition kit, demo 2            |
| Tech lead     | Permissions declared in client code can't be trusted.                             | blocking | R7: enforced by the ability-use function |
| Tech lead     | Vampire turning at creation needs an extension point the contract lacked.         | blocking | R1: character creator step slot          |
| Tech lead     | One broken add-on must not take the sheet down.                                   | note     | R9: error boundary per slot              |
| UX engineer   | An add-on switched off mid-session makes UI vanish without explanation.           | note     | R4: notice to players                    |

## Test plan

| Req    | Test                                                                   | Layer     |
| ------ | ---------------------------------------------------------------------- | --------- |
| R1     | `registry.test.ts` with the test add-on: every slot and hook is called | unit      |
| R2     | ESLint `no-restricted-imports` rule; a fixture import fails lint       | lint      |
| R4, R5 | `addons.spec.ts`: switch on, mechanics appear, off hides, on restores  | e2e       |
| R4     | `addons.db.test.ts`: only the DM writes `campaign_addons`              | db        |
| R6     | `addons.spec.ts`: a player sees the list, can't switch anything        | e2e       |
| R7     | `addons.db.test.ts`: a player can't change another character's data    | db        |
| R8     | `addonData.test.ts`: old data migrated on load                         | unit      |
| R9     | `AddOnSlot.component.test.tsx`: a throwing slot shows the fallback     | component |
| R3     | `verify:responsive`, `verify:android` screenshots of the gallery       | e2e       |
| R3     | `AddOnCard.component.test.tsx`: a coming-soon card has no switch       | component |
| R4     | `addons.spec.ts`: a player sees "The DM turned on …" in notices        | e2e       |

## Manual testing

1. Switch the test add-on on in a campaign on Android and check the sheet
   and encounter quick ref slots.
2. Switch it off mid-encounter; players see the notice and nothing breaks.
