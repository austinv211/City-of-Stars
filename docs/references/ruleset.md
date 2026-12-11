# Ruleset content and the rules engine

Character creation, level-up and the sheet's "Choices to make" all run on
one engine over one body of content. Decisions 0002, 0003, 0005, 0006 and
0009 are the source of truth; this file covers how to work with them.

## Where things live

| What                               | Where                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------ |
| Content (JSON, one file per thing) | `content/rulesets/dnd-2024/<kind>/`                                      |
| Schema for every kind              | `src/frontend/lib/ruleset/schema.ts`                                     |
| Engine                             | `src/frontend/lib/ruleset/engine.ts`, `options.ts`                       |
| Stored builds, legacy fallback     | `src/frontend/lib/ruleset/build.ts`                                      |
| Loading from the database          | `src/frontend/lib/ruleset/load.ts`                                       |
| Writing a build to a character     | `features/characters/lib/buildSync.ts`, `applySync.ts`                   |
| What a level-up writes             | `features/characters/lib/levelSync.ts`                                   |
| Level-up maths                     | `features/characters/lib/levelUp.ts`                                     |
| Prepared-spell limit on the sheet  | `features/characters/lib/preparedLimit.ts`, `hooks/useSheetRules.ts`     |
| Spell picker (decision 0010)       | `features/characters/components/choices/SpellPicker.tsx`, `SpellRow.tsx` |
| Sheet prompt (decision 0006)       | `features/characters/lib/pendingChoices.ts`, `hooks/useSheetChoices.ts`  |

## Changing content

1. SRD-derived kinds (weapons, tools, spells, classes, SRD subclasses) are
   generated: edit `scripts/ruleset/import-srd.mjs` or
   `class-overlay.mjs`, then `npm run ruleset:import`. Never hand-edit
   their JSON; the next import overwrites it.
2. Species, backgrounds, feats and non-SRD subclasses and spells are
   hand-written. Every entry has a `source`; text is a summary in our own
   words, never copied book text (decision 0004).
3. `npm test` validates every file against the schema, checks references
   resolve, and builds every combination at level 1 and every
   class/subclass at levels 1–20.
4. `npm run ruleset:sync` writes a new
   `supabase/migrations/*_ruleset_dnd_2024_content.sql`. It's skipped when
   the content hash hasn't changed. Prove it with `npm run db:reset`; the
   developer pushes it to production.

The app reads content only from `ruleset_content`, so a content change
reaches players only through that migration.

## Engine rules worth knowing

- `buildCharacter(ruleset, selection, decisions)` repeats passes until the
  grants stop changing. Options for a choice are computed from the previous
  pass's grants, so the fixpoint check compares grants only (choices and
  options are derived from them). Comparing the option lists too made a
  level-20 caster take ~50 ms per build.
- **Earlier wins.** When two picks claim the same thing (a skill from
  Skillful and the class list), the one reached first keeps it; the later
  pick becomes illegal and its choice reopens. Order: rules, species,
  background, class, subclass.
- Choice paths are stable keys: `class:fighter/asi-4`, and a feat's own
  choices hang off the pick, `class:fighter/asi-4:ability-score-improvement/increase`.
  Stored decisions use these, so renaming a choice `id` orphans saved picks.
- `decisionsOf(built)` keeps only the picks the build still reaches; store
  that, not the raw draft, so a changed feat leaves no stale sub-picks.
- Spells (decision 0010). A grant or pick is prepared unless it says
  `prepared: false` (a Wizard's spellbook). A `prepared-spell` choice has
  `from: { picked: "spells" }`: its options are the spells the character
  holds unprepared, and picking one marks it prepared. Each spell in
  `built.spells` records `pickedBy`, the choice path that picked it.
- Under 2024 rules, spells kept prepared by something other than the
  class's own picks (a feat, lineage, Hunter's Mark) don't count toward the
  Prepared Spells limit. `preparedOutsideLimit` finds them: always
  prepared, and not picked by a `class:` path.
- The engine doesn't enforce ability caps. The UI caps at 20, and
  level-up at 30 from level 19 (Epic Boons are the only feats then).

## Writing to characters

- Syncs are additive: nothing the player has is removed, and names compare
  case-insensitively against what's stored (display names, not keys).
- Level-up uses `planLevelSync(before, after)` (`levelSync.ts`): only what
  the level adds. Gaps from earlier levels belong to the sheet prompt, where
  the player sees and accepts them. It's also the only plan that marks
  held spells prepared (`SyncPlan.prepare`); `planSync` never does, so a
  Wizard's Long Rest swaps on the sheet aren't flagged as missing.
- Builds are the only way grants reach a sheet. The old name-based
  "Sync class & species" (and its level-up fallback) is gone: it added
  look-alike duplicates of what the build grants, and every production
  character resolves to the ruleset (checked 2026-12-11). Characters the
  rules don't know get features through the Features panel's "Add".
- Creation puts on the first body armor and shield in the starting gear
  and saves the AC they give (`lib/armorClass.ts`). Armor stats come from
  the `srd_armor` table, matched by `armorKey`. `armoredAcBonus(built)` (the
  Defense style's +1) goes into `computeArmorAC` in both the creator and the
  sheet's "AC from armor", so they never disagree.
- Feat ability increases go into `ability_scores` base values; only the
  background's +2/+1 stays in the bonus columns, because every reader adds
  those back. A +1/+1/+1 split is folded into the base at creation.
- Characters made before builds have `build = null`. `characterBuild`
  rebuilds a selection from their names, and the sheet prompt infers their
  existing picks from what the sheet holds. It never asks again about
  starting equipment or ability increases.

## Known gaps

- Size for "Small or Medium" species defaults to Medium.
- Conditional speeds (e.g. while not wearing heavy armour) apply always.
- Some PHB subclasses and three spells are summarised from secondary
  sources; see the `source` notes in their files.
- The build records a Wizard's first prepared picks only; later swaps live
  on the sheet.
- Starting weapons go into the inventory but don't become attack rows:
  the content has no damage dice, so the Attacks panel still looks them up
  from dnd5eapi.co.
- Characters made before builds don't record which feat gave a spell, so a
  legacy Sage Wizard's Magic Initiate spell counts toward the limit until a
  build is stored for them (saving "Choices to make" does that).
