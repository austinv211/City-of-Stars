# Sheet choices

How a character sheet asks for, shows and saves the picks its class,
subclass, species, background and feats offer. Plan:
[feature-choices](../plans/feature-choices.md); decisions 0015–0019.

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

## Gotchas

- Stored ability scores are base scores. An ability choice is only asked
  when the stored build recorded it or it's newly opened, so a legacy sheet
  that already folded an ASI in never gets it twice (`shownOnSheet`).
- Removal never touches `source = 'custom'` features. A hand-added list
  value (a language, a resistance) equal to a removed pick is removed too.
- The router is declarative (`BrowserRouter`), so `useBlocker` isn't
  available. `useUnsavedGuard` covers beforeunload, in-app link clicks and
  the back button with a history sentinel. Native navigation outside the
  web view isn't covered.
- The edit bar renders twice, once per placement; CSS hides the other, so
  only one is in the accessibility tree.
