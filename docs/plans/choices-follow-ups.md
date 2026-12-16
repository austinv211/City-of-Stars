# Feature choices follow-ups

- **Branch:** `feature/choices-follow-ups` (from `origin/master`)
- **Status:** Done: merged in #25, released in v0.13.0
- **Decisions:** [0020](../decisions/0020-wild-shape-forms-and-transform.md),
  [0021](../decisions/0021-pact-weapon-toggle.md),
  [0022](../decisions/0022-keep-hand-added-values.md),
  [0023](../decisions/0023-data-router.md),
  [0024](../decisions/0024-floating-edit-button.md)

## User story

As a player, I want the last table-only choices (Wild Shape forms, my pact
weapon) to work on my sheet, changing a pick never to take away something I
added myself, and editing to be one tap away wherever I am on the sheet.

## Background

The follow-ups listed in PR #24 (feature-choices), with the answers the
developer gave on 2026-12-12.

## Requirements

- **R1:** A Druid picks known Beast forms in the Wild Shape row. The count,
  maximum CR and whether Fly Speed is allowed follow the Beast Shapes table
  (2: 4 forms CR 1/4 no fly; 4: 6 forms CR 1/2 no fly; 8: 8 forms CR 1 with
  fly). Each option shows the Beast's size, CR, AC, HP and speeds; tapping
  it shows the stat block.
- **R2:** Shape-shift: from the Wild Shape row (sheet) or the quick ref
  (encounter), the player picks a known form. While shape-shifted the sheet
  and encounter screen use the form's AC, speeds, size, STR/DEX/CON and
  attacks; the character keeps its HP, Hit Dice, INT/WIS/CHA, proficiencies
  (using the higher of its own or the form's modifier) and gains Temporary
  HP equal to its Druid level. It spends one Wild Shape use. "Return to
  normal" ends it. Spellcasting is marked unavailable while shape-shifted.
- **R3:** A Pact of the Blade Warlock can mark one melee weapon in the
  inventory as the pact weapon. Its attack row counts as proficient, uses
  CHA for attack and damage when that's higher than STR/DEX, and notes
  "can deal Necrotic, Psychic or Radiant". With Lifedrinker it notes "+1d6
  Necrotic, Psychic or Radiant once per turn"; with Thirsting Blade,
  "attack twice with the Attack action".
- **R4:** When a changed pick would remove a list value (language,
  resistance, proficiency) the preview lists it with "Keep" so a value the
  player also added by hand can stay. Kept values aren't removed.
- **R5:** While viewing their own sheet (not editing), the owner has an Edit
  button pinned on screen in the edit bar's place.
- **R6:** On phones the edit bar fits on one line: Changes is icon-only with
  an accessible name.
- **R7:** The app uses a data router; leaving the sheet with unsaved picks
  (links, back, Android back) is blocked with `useBlocker` and the custom
  history-sentinel guard is removed.
- **R8:** Structural lint in CharacterSheet, SkillsPanel, SpellsPanel,
  CharacterQuickRef and InitiativeRollScreen: Supabase queries move into
  hooks, functions split under the size and complexity limits.

## In scope

- Content: the Wild Shape forms choice, the Beast Shapes table.
- Migration: `character_inventory.is_pact_weapon`, `characters.wild_shape`.

## Out of scope

- Circle of the Moon forms (not in the SRD).
- Transforming for other shape-changers (Polymorph, Shapechange).

## Constraints

- The migration is proven locally with `db:reset`; production needs the
  developer's go-ahead.

## Test plan

| Req    | Test                                                                          | Layer           |
| ------ | ----------------------------------------------------------------------------- | --------------- |
| R1     | `engine.wildshape.test.ts`: 4/6/8 forms, CR cap, Fly from 8, option hint      | unit            |
| R2     | `shapeShift.test.ts`: form AC, speed, size, scores; HP kept; attacks; Temp HP | unit            |
| R1, R2 | `wild-shape.spec.ts`: forms picked, stat block, shape-shift, return           | e2e             |
| R3     | `weaponAttacks.test.ts` pact weapon: CHA, proficiency, notes, eligible items  | unit            |
| R4     | `changePlan.test.ts` keeping list values; `EditBar` Keep checkbox             | unit, component |
| R5, R6 | `EditBar.component.test.tsx`; `feature-choices.spec.ts` phone test            | component, e2e  |
| R7     | `feature-choices.spec.ts`: Back and a link ask; Keep editing; Discard leaves  | e2e             |
| R8     | Lint on the five components clean; ratchet 419 → 400                          | lint            |

## Manual testing

1. Android: system back with unsaved picks asks first.
2. Shape-shift in an encounter on a phone and check the quick ref.
