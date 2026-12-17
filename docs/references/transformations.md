# Transformations

How a character changes form: Wild Shape, and Wild Forms' ultimate forms;
Polymorph and disguises in later stages. Decisions 0020, 0053, 0054, 0061;
plan [wild-forms-addon](../plans/wild-forms-addon.md).

## State

`characters.transformation jsonb`, null when the character is itself:

```json
{ "kind": "wild_shape", "form": "wolf", "started_at": "…", "by": "<user id>" }
```

- `kind` is checked in the database: `wild_shape`, `polymorph`,
  `disguise` or `ultimate`.
- One at a time. Starting a new form replaces the old one.
- Read it through `transformed(character)` (`features/characters/lib/shapeShift.ts`):
  Wild Shape and a full ultimate form give a `statBlock` key; a hybrid
  (`hybrid:<creature>`) gives none and keeps the character's own numbers.
  None can cast spells. Write it through `saveForm` (`lib/wildShapeApi.ts`),
  which does the one JSON cast; an ultimate form is written by the database
  when its ability applies.
- A form's stat block and name come from `useFormBlocks(keys)`
  (`features/characters/hooks/`). The session's ruleset holds only Beasts;
  any other form's block (an owlbear, a dragon) is read once by key.

## Older apps

`characters.wild_shape` is kept in step for one release by the
`a_sync_wild_shape` trigger: an older app writing `wild_shape` gets a
transformation, and a `wild_shape` transformation sets `wild_shape`. Other
kinds leave it null. Drop the column and `sync_wild_shape()` a release
after Wild Forms 3a.

## What ends a form

| Event                                                                                                  | Where it happens                                  |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| Return to normal (player, or DM at any time)                                                           | `useWildShape().revert`                           |
| Shape-shifting again                                                                                   | replaces `transformation`                         |
| Long Rest                                                                                              | `longRestChanges` (any kind)                      |
| Incapacitated or a condition including it, 0 HP                                                        | `b_end_wild_shape` trigger (Wild Shape, ultimate) |
| Polymorph: 0 Temporary HP, caster's concentration ends; any Polymorph that ends takes its Temporary HP | `c_end_cast_form`, `end_cast_form_links` triggers |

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

## Wild Forms: the scene and form art

With the Wild Forms add-on on (`src/frontend/addons/wild-forms/`), the
add-on's `portrait` slot shows the character's form wherever its portrait
is drawn, and plays the leaf burst (decision 0056) when the form changes on
screen, on every screen that sees it. A page that opens in a form shows it
without the scene. `FormPortrait.tsx` keeps the scene in state, set during
render when the form key changes; the timings live in `scene.css`. The
sheet's portrait carries the live region that says "Now a Wolf".

A form's picture is the player's (Form art panel, stored as the add-on's
character data `{ art: { [formKey]: url } }`), else its creature group's
icon (`groups.ts`, decision 0057). Turned off, nothing of this shows and
Wild Shape works as above.

## Wild Forms: Evolution and ultimate forms

The add-on's bundle (decision 0060) installs a character meter, Evolution
(0–10), filled by one when an encounter ends with the character in Wild
Shape, and an `approval` ability, Ultimate form, that needs Evolution at 10,
transforms, and empties Evolution when it applies. The DM unlocks presets
per character in the add-on's character data (`unlocked: string[]`); they
stay unlocked. `presets.ts` holds the presets (young dragon, giant spider
hybrid, owlbear; decision 0059), which form each applies at a Druid level
and the hybrid's limbs. The sheet's banner reads "Ultimate form: …"; the
portrait wears a gold crest, or for a hybrid keeps the portrait with the
creature's sigil, and the scene turns gold for 1.4 s.

## Wild Forms: campaign forms

The DM makes forms on the Add-ons page (Wild Forms' `campaignPanel`,
decisions 0062–0064): from an SRD Beast or from scratch, as an ordinary
form or an ultimate full form. They live in Wild Forms' campaign data,
`{ forms, hidden }`; a form is a whole stat block keyed `custom:<uuid>`
with `from`, `kind` and `granted`. Core reads them through the contract's
`forms`: `useFormBlocks` resolves the key, and `useWildShape().granted`
adds granted ordinary forms to the Wild Shape row on top of the Druid's
picks. A granted ultimate form is unlocked for that Druid in the Ultimate
forms panel. An ordinary form outside a granted Druid's limits (CR cap,
flying before level 8) warns in the editor and still saves. `hidden`
holds preset ids the DM stopped offering. A custom form shows its Beast's
creature group (`useGroupOf`).

## Wild Forms: Polymorph and disguises

**Polymorph** (decision 0069) is the bundle ability `polymorph`. A player
whose character has Polymorph among their spells casts it from their own
sheet: the dialog picks a target in the campaign, an ally taken as willing,
and a Beast of CR at most the target's level (`BeastPicker`,
`polymorphBeasts`), and sends
`{ transformation: { kind: "polymorph", form, hp }, target }`. The DM's
request reads "… on Corin as Giant Toad (39 Temporary HP)".

**The DM's Polymorph** (decision 0092) is an enemy's cast, not the
character's: on any sheet and in the encounter's quick view
(`encounterSection`), "An enemy casts Polymorph" picks the Beast and a DC
and sends a Wisdom save roll request (`enemyPolymorph`) whose `on_fail` is
the form. The player answers in the roll pop-up; `answer_roll_request`
sets the form and its Temporary HP on a failure, with no `caster`, so no
slot or concentration is spent. It ends at 0 Temporary HP, by Return to
normal, or on a Long Rest. The sheet maths
(`transformed`, `inForm`) treat it like Wild Shape but replace all six
ability scores; the banner says "Polymorphed" and only the DM gets Return
to normal (the caster ends it by dropping concentration). The scene is the
leaf burst in violets.

A **disguise** (decision 0070) is `{ kind: "disguise", form: <name>,
art? }`, set with the SDK's `setDisguise`. No numbers change, so
`transformed` ignores it and `useWildShape` doesn't read its name as a form.
Core's `DisguiseNote` shows "Disguised as …" under the real name on the
sheet and cards; the portrait shows the picture or initials with a mask.

## Wild Forms: rest scenes

Each character picks one of eight rest scenes on their sheet
(`restScene` in their Wild Forms data; the campfire until they do). The
`onRest` hook reads it and sends a `rest` campaign signal with
`{ characterId, kind, scene }`; every portrait of that character on any
open screen plays it (`RestScene.tsx`, decision 0065): the portrait dims,
the scene's lucide emblem rises with its particles, then clears. 2 s for a
short rest, 3.2 s at night with a moon for a long one, 0.9 s and no
particles with reduced motion. A tap skips it; it never plays over a
change of form in progress. Scenes are an icon, a hue and one of five
motions in `restScenes.ts`, so adding one is one line.

## Gotchas

- Triggers on `characters` fire in name order; the sync (`a_`) must run
  before the end check (`b_`).
- The Wild Shape uses row is a sheet resource named "Wild Shape". A Short
  Rest gives back one use whatever its recharge setting; a Long Rest
  restores all. Without the row, uses aren't counted.
- In an encounter, leaving a form needs the Druid's turn too: a test that
  starts an encounter before returning to normal will be refused.
- In a form the sheet is read-only (decision 0020), and spells can't be
  cast; slot pips stay usable for features that spend slots in a form.
