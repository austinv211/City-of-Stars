# Sheet choices

How a character sheet asks for, shows and saves the picks its class,
subclass, species, background and feats offer. Plan:
[feature-choices](../plans/feature-choices.md); decisions 0015–0019, and
[choices-follow-ups](../plans/choices-follow-ups.md); decisions 0020–0024.

## Flow

1. `SheetChoicesProvider` (`features/characters/context/`) builds the
   character from its stored build and holds one draft of picks for the
   whole sheet. The "Choices to make" prompt, the feature rows and the edit
   bar all read it through `useSheetChoicesContext`.
2. `placeChoices` (`lib/sheetChoices.ts`) puts each choice in a feature row
   or a named group, using `choiceHome` (`lib/choiceHome.ts`). Rows render
   pickers with `RowChoices`; groups (Starting picks, Feats, Spells, More
   picks) render under the Features panel.
3. `planChange` (`lib/changePlan.ts`) diffs the stored build against the
   draft: what to remove, what to add, ability and HP changes.
   `describeChange` turns that into the preview lines.
4. Save runs `applyChange` (`lib/applyChange.ts`): removals first, then the
   character's columns, ability scores, then the add-only `applySync`.

## Where a choice lives (R5)

`choiceHome` tries, in order: the `feature` named on the grant, a row whose
name matches the label, the feat that owns it, the option it's nested in,
then the group for its id. `choiceHome.test.ts` builds every class,
subclass and species at level 20 and fails on a choice with no home. When
you add a choice whose label doesn't name its feature row, set `feature` on
the grant.

## Effects

Option and feat effects are numbers on the built character
(`built.effects`), turned into sheet numbers by `sheetEffects` and
`spellHooks` at render time. Nothing about them is stored. The audit of
which effects apply where is `choice-effects.md` (`npm run
ruleset:effects-doc`); the SRD coverage audit is `srd-choice-audit.json`
(see [ruleset.md](ruleset.md)).

## Wild Shape (decision 0020)

The forms choice (`beast-form`, `from: { wildShapeForms: true }`) gets its
options from `lib/ruleset/wildShape.ts` at the Druid's current level: the
Beast Shapes table's count, CR cap and Fly Speed. Picked forms show in the
Wild Shape row as Known forms, each with its stat block and Shape-shift.

`characters.wild_shape` holds the form's monster key while shape-shifted.
Nothing else is stored: `inForm` (`features/characters/lib/shapeShift.ts`)
swaps in the form's AC, speeds, size and STR/DEX/CON for display, and
`useAttackList` returns the form's attacks. Shape-shifting spends a
"Wild Shape" resource use when the sheet tracks one and sets Temp HP to
the Druid level (never lowering it). Editing is off while shape-shifted,
so the form's numbers are never saved over the character's.

## Pact weapon (decision 0021)

Pact of the Blade marks one inventory weapon (`is_pact_weapon`, at most
one per character by a partial unique index). `pactWeaponItems` lists the
melee weapons that can take the switch; the marked one's attack uses CHA
when higher and counts as proficient. Lifedrinker and Thirsting Blade
apply only to it (`weapons: ["pact"]`).

## Gotchas

- Stored ability scores are base scores. An ability choice is only asked
  when the stored build recorded it or it's newly opened, so a legacy sheet
  that already folded an ASI in never gets it twice (`shownOnSheet`).
- Removal never touches `source = 'custom'` features. A list value (a
  language, a resistance) equal to a removed pick is removed too, unless
  the player ticks it under "Added any of these yourself?" in the preview
  (decision 0022, `useKeptValues`).
- The app runs on a data router (`createBrowserRouter`, decision 0023).
  `useUnsavedGuard` blocks in-app navigation and Back with `useBlocker`
  and keeps beforeunload for closing the window. A back button that calls
  `navigate` needs no guard of its own; the blocker asks.
- The owner starts editing from the pinned bar (decision 0024); the
  top-of-sheet Edit button is the DM's.
- The edit bar renders twice, once per placement; CSS hides the other, so
  only one is in the accessibility tree.
