# Every lookup from our own 2024 data

- **Branch:** `feature/ruleset-2024-data` (stacked on `feature/rebuild-character`, #22)
- **Status:** Done: merged in #23, released in v0.11.0
- **Decisions:** [0012](../decisions/0012-no-outside-rules-lookups.md), [0013](../decisions/0013-weapons-as-live-attacks.md), [0014](../decisions/0014-keep-stored-2014-rows.md)

## User story

As a player or DM, I want every stat, item, spell and monster the app
offers to follow the 2024 rules and come from our own data, so that what I
pick is correct, works offline from outside sites, and my sheet keeps
itself up to date.

## Requirements

- **R1** — Every SRD 5.2.1 weapon in the content has its damage dice,
  damage type, properties, range and versatile die.
- **R2** — Every weapon in a character's inventory shows in Attacks as a
  live row: to-hit and damage from the 2024 rules (finesse takes the better
  of STR/DEX, ranged uses DEX, thrown melee uses STR, proficiency only if
  proficient), versatile die, and mastery only if the character has it.
  Rows follow level and ability changes with no button. A stored attack
  with the same name is hidden, not deleted.
- **R3** — Adding a weapon attack by hand searches our weapon content.
- **R4** — Inventory search offers 2024 SRD equipment (weapons, armor,
  gear, packs, tools) from our content, and armor AC comes from content.
- **R5** — Spell search offers only our 2024 spells.
- **R6** — Language and tool pickers in Proficiencies offer the 2024 lists.
- **R7** — Long Rest follows 2024: all HP, all Hit Point Dice, all spell
  slots, death saves cleared, one Exhaustion level removed.
- **R8** — 2024 terms throughout: actions Magic, Utilize, Influence and
  Study; Monk Focus Points and Deflect Attacks.
- **R9** — The DM Monsters page and the encounter picker search 2024 SRD
  monsters from our content. Monsters already copied into a campaign are
  unchanged.
- **R10** — The app makes no requests to outside rules sites; the
  dnd5eapi.co client is removed.

## In scope

- Extending `scripts/ruleset/import-srd.mjs` for weapon stats, armor,
  gear and monsters; new content kinds; the generated content migration.
- Attacks, Inventory, Spells, Proficiencies panels; rests; encounter
  action catalog; DM monster search.

## Out of scope

- Rewriting stored rows made from 2014 lookups (decision 0014).
- Magic items.
- Non-SRD (PHB/MM-only) items and monsters.

## Constraints

- Content is generated from `docs/rules/` (SRD 5.2.1, CC BY 4.0); never
  hand-edit generated JSON (decision 0002).
- The content migration is proven with `npm run db:reset`; the developer
  pushes it.
- Phone first: search results and attack rows keep 44px targets.

## Test plan

| Req   | Test                                                                                              | Layer           |
| ----- | ------------------------------------------------------------------------------------------------- | --------------- |
| R1    | Every weapon parses with dice, type and properties; spot checks (Trident 1d8/1d10, Longbow range) | unit            |
| R2    | Attack maths per weapon kind; mastery only when held; stored duplicate hidden                     | unit, component |
| R2    | A created Fighter shows Greatsword and Javelin attacks; raising STR changes the to-hit            | e2e             |
| R3–R6 | Searches return our content; no `dnd5eapi` import remains                                         | component, unit |
| R7    | Long Rest restores all Hit Point Dice and removes one Exhaustion level                            | unit            |
| R8    | Action catalog uses 2024 names                                                                    | unit            |
| R9    | Every monster parses with AC, HP, abilities and actions; DM adds a 2024 monster                   | unit, e2e       |
| R10   | e2e fails on any request to dnd5eapi.co                                                           | e2e             |

## Manual testing

1. On a phone, add a Trident to a character's inventory: Attacks shows
   1d8 (1d10 two-handed) with Topple if the character has its mastery.
2. Take a Long Rest at level 4 with 1 Hit Point Die and 2 Exhaustion: all
   4 dice back, Exhaustion 1.
3. As DM, search "Goblin" on Monsters and add it to an encounter.
