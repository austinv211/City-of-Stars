# 0019 — Option effects as `effect` grants

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [feature-choices](../plans/feature-choices.md)

## Context

R13 needs every effect of a pick that changes a number on the sheet to be
applied. Grants already cover proficiencies, spells, senses, speeds and
resistances. They don't cover modifiers: Defense's +1 AC and Archery's +2
were found by feat key in `useSheetRules`. Many others weren't applied:
Dueling, Alert, Potent Spellcasting, Agonizing Blast, Thaumaturge, the
spellcasting ability chosen for lineage spells, and more.

## Options

- **Special-case each feat or option by key in the sheet:** quick, but
  every new option needs code, and content can't say what it does.
- **A typed `effect` grant the sheet reads:** content states the effect.
  The sheet applies each kind of effect in one place.

## Decision

A new fixed grant type, `effect`. It has a `value` naming the kind of effect
and typed fields per kind. The engine collects effects into
`BuiltCharacter.effects`, each with its source.

| Kind              | Fields                                                    | Applied in                        |
| ----------------- | --------------------------------------------------------- | --------------------------------- |
| `ac`              | `amount`, `when: "armored"`                               | armor class                       |
| `armor-dex-cap`   | `amount`, `armor: "medium"`                               | armor class                       |
| `attack`          | `amount`, `weapons` (tags)                                | weapon attacks                    |
| `damage`          | `amount` or `per: "pb"`, `weapons` (tags)                 | weapon attacks                    |
| `initiative`      | `per: "pb"`                                               | initiative                        |
| `check`           | `ability`, `skills`, `min`                                | skill checks                      |
| `spell-damage`    | `ability`, then `spells`, `classCantrips` or `damageType` | spell and cantrip damage          |
| `casting-ability` | `ability`                                                 | spells granted by the same source |
| `speed-as-walk`   | `mode` (climb, swim)                                      | speeds                            |
| `unarmed-die`     | `die`, `dieFree`                                          | the Unarmed Strike attack         |

- An effect can name a sibling choice (`spellsFrom: "<choice id>"`) whose
  picks it targets. Agonizing Blast targets the cantrip the player chose.
- Resources a pick brings use the existing `resource` grant. A new
  `per: "pb"` makes the maximum the Proficiency Bonus (Lucky, Goliath
  ancestry).
- Species that list more than one size get a "Size" choice. Its options
  grant `size`, and the sync writes it to the character's size.
- Defense and Archery move to `effect` grants. The feat-key checks go
  away.

Effects that only matter at the table (Riposte, Metamagic, Eldritch Mind)
stay as descriptions. `docs/references/choice-effects.md` lists every option
and feat as applied or table-only (R13).

## Consequences

- No database change. The sheet works out per-spell casting abilities and
  effect totals from the build each time it renders.
- Legacy characters without a build get no effects until their picks are
  inferred or made. That's the same as other build-driven numbers today.
