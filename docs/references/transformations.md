# Transformations

How a character changes form: Wild Shape now; Polymorph, disguises and
ultimate forms in later Wild Forms stages. Decisions 0020, 0053, 0054;
plan [wild-forms-addon](../plans/wild-forms-addon.md).

## State

`characters.transformation jsonb`, null when the character is itself:

```json
{ "kind": "wild_shape", "form": "wolf", "started_at": "…", "by": "<user id>" }
```

- `kind` is checked in the database: `wild_shape`, `polymorph`,
  `disguise` or `ultimate`.
- One at a time. Starting a new form replaces the old one.
- Read it through `wildShapeKey(character)` (`features/characters/lib/shapeShift.ts`);
  write it through `saveForm` (`lib/wildShapeApi.ts`), which does the one
  JSON cast.

## Older apps

`characters.wild_shape` is kept in step for one release by the
`a_sync_wild_shape` trigger: an older app writing `wild_shape` gets a
transformation, and a `wild_shape` transformation sets `wild_shape`. Other
kinds leave it null. Drop the column and `sync_wild_shape()` a release
after Wild Forms 3a.

## What ends a form

| Event                                           | Where it happens                             |
| ----------------------------------------------- | -------------------------------------------- |
| Return to normal (player, or DM at any time)    | `useWildShape().revert`                      |
| Shape-shifting again                            | replaces `transformation`                    |
| Long Rest                                       | `longRestChanges` (any kind)                 |
| Incapacitated or a condition including it, 0 HP | `b_end_wild_shape` trigger (Wild Shape only) |

There's no game clock, so "lasts up to half the Druid level in hours" is
shown, not counted (decision 0054).

## Encounter rules

In the campaign's running encounter, shape-shifting and leaving a form
take the Bonus Action on the Druid's own turn: `useWildShape` checks
`encounters.current_participant_id` and `bonus_used`, then sets
`bonus_used`. The DM ending a form from the sheet isn't held to the turn.
The encounter's Druid panel has its own Wild Shape section
(`encounter/components/stage/WildShapeAction.tsx`); the economy bar no
longer lists Wild Shape as a plain Bonus Action.

## Gotchas

- Triggers on `characters` fire in name order; the sync (`a_`) must run
  before the end check (`b_`).
- The Wild Shape uses row is a sheet resource named "Wild Shape". A Short
  Rest gives back one use whatever its recharge setting; a Long Rest
  restores all. Without the row, uses aren't counted.
- In a form the sheet is read-only (decision 0020), and spells can't be
  cast; slot pips stay usable for features that spend slots in a form.
