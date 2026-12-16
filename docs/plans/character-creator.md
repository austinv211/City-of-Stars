# Character Creator and Sheet Overhaul

- **Branch:** `feature/character-creator` (from `origin/master`)
- **Status:** Done: merged in #21, released in v0.11.0
- **Decisions:** [0002](../decisions/0002-ruleset-content-as-data.md),
  [0003](../decisions/0003-grants-and-choices-model.md),
  [0004](../decisions/0004-rules-sources-and-verification.md),
  [0005](../decisions/0005-one-cantrip-list.md),
  [0006](../decisions/0006-pending-choices-on-the-sheet.md),
  [0007](../decisions/0007-full-phb-2024-coverage.md),
  [0008](../decisions/0008-test-strategy-and-seeds.md),
  [0009](../decisions/0009-character-build-storage.md),
  [0010](../decisions/0010-spell-picking-and-preparing.md)

## User story

As a player, I want to build the exact 2024 character I mean to play, and
have every bonus, proficiency and choice from my species, background and
class applied for me, so I don't have to fix the sheet by hand or work
around the app.

Reported problems this must fix:

1. Damage cantrips and regular cantrips are separate and confusing; some
   cantrips are both utility and damage.
2. Backgrounds don't give the right proficiencies.
3. Proficiencies from species, background and class don't combine correctly.
4. Expertise is hard to find; a Rogue couldn't choose it.
5. Couldn't choose an Elven Lineage, so no lineage spells.
6. Couldn't choose Weapon Mastery.
7. Couldn't choose a proficiency granted by species.
8. Most backgrounds don't give their feat, skills, tool or equipment.
9. Humans don't get Versatile (an extra origin feat).
10. Humans don't get Skillful (a skill proficiency).

## Requirements

- **R1** — Species, background and class apply every fixed grant at
  creation: ability score increases, skill, tool, saving throw, armor,
  weapon and language proficiencies, origin feat, traits, speed, size,
  senses, starting equipment and HP.
- **R2** — Every choice the 2024 rules offer is a real picker over the
  legal options, never a free-text field, and its result changes the
  character's stats (e.g. lineage spells, Skillful skill, Versatile feat,
  Keen Senses skill, expertise, weapon mastery, fighting style, feat
  sub-choices such as Magic Initiate's list and spells).
- **R3** — Every combination of species × background × class, and every
  level-up choice from level 1 to 20 (subclass at 3, ASI/feats, expertise,
  mastery growth, invocations, metamagic, maneuvers, spells known/prepared,
  etc.), resolves with no unpickable or missing choice, matching the 2024
  rules as written.
- **R4** — The creator and sheet make it obvious what you get and what you
  still have to choose: grants are listed with where they come from, and
  open choices are flagged until made.
- **R5** — Cantrips live in one list; any cantrip that makes an attack or
  forces a save for damage shows in Attacks automatically.
- **R6** — Existing characters show a "Choices to make" prompt for anything
  the rules give them that's missing or unresolved; picking applies it.
- **R7** — Ruleset content (backgrounds, species, feats, classes,
  subclasses, spells) is data, validated by one schema, cites its source,
  and loads into the database through one loader that a future ruleset can
  reuse.

## In scope

- Character creator, level-up wizard and character sheet.
- Ruleset content pipeline (files, schema, loader, migration).
- All PHB 2024 player options (decision 0007).
- E2E seeds derived from anonymized production characters.

## Out of scope

- Monsters, magic items, encounter rules.
- Rewriting modules that don't depend on character building.
- Bulk-fixing existing characters' data (they get the sheet prompt).

## Constraints

- Works on desktop and Android layouts (phone tap targets ≥ 44px).
- No production writes. Production reads only for seed extraction,
  anonymized before commit.
- Non-SRD content is mechanics only, in our own words (decision 0004).
- Existing characters keep loading; schema changes are additive.

## Open questions

All resolved; see the decisions above.

## Test plan

| Req    | Test                                                                                                                                                | Layer     |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| R7     | Every content file parses against the schema; every entry has a source; ids unique; all references (feat, spell, tool) resolve                      | unit      |
| R1, R3 | Every species × background × class at level 1 builds with all fixed grants applied and the expected open choices                                    | unit      |
| R3     | Every class × subclass, levels 1–20, has the choices the class table says, each with at least `count` legal options                                 | unit      |
| R2     | Each choice kind applies its effect (skill → proficiency, expertise → doubled, feat → feat grants, spell → spell list)                              | unit      |
| R1     | SRD backgrounds/species match docs/rules exactly (cross-check)                                                                                      | unit      |
| R4     | Creator shows grants with sources and blocks Next until choices are made                                                                            | component |
| R5     | A damage cantrip in Spells appears in Attacks; a utility one doesn't                                                                                | component |
| R6     | A seeded legacy character shows the prompt; resolving it clears it                                                                                  | e2e       |
| R1–R4  | Create a Human Rogue (Skillful, Versatile, expertise, mastery), an Elf Wizard (lineage), a Dragonborn Fighter (ancestry, style, mastery) end to end | e2e       |
| R3     | Level a seeded character 2 → 3 (subclass) and 3 → 4 (feat)                                                                                          | e2e       |

## Manual testing

1. Create one character of each species on a phone-size window; check
   every choice is a picker and the sheet shows what you picked.
2. Open an existing (pre-overhaul) character and resolve its prompts.
3. Level a character to 3 and pick a subclass.
