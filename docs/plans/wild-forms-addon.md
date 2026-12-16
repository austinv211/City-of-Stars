# Wild Forms add-on

- **Branches:** stacked PRs (decisions
  [0055](../decisions/0055-stage-3-stacked-prs.md),
  [0062](../decisions/0062-split-3c.md)):
  `feature/wild-forms-core` (3a) → `feature/wild-forms-scene` (3b) →
  `feature/wild-forms-ultimate` (3c) → `feature/wild-forms-custom` (3c2) →
  `feature/wild-forms-rest` (3d) → `feature/wild-forms-polymorph` (3d2)
  (decision [0067](../decisions/0067-split-3d.md))
- **Status:** 3a–3d merged; 3d2 (Polymorph, disguises) in progress
- **Part of:** [Generalization and add-ons](generalization-and-addons.md),
  stage 3
- **Decisions:** [0020](../decisions/0020-wild-shape-forms-and-transform.md),
  [0030](../decisions/0030-addons-are-first-party-modules.md),
  [0031](../decisions/0031-wild-forms-rules-in-core.md),
  [0032](../decisions/0032-motion-for-animation.md),
  [0034](../decisions/0034-demos-and-four-lens-reviews.md),
  [0037](../decisions/0037-wild-forms-scope.md),
  [0053](../decisions/0053-transformation-state.md),
  [0054](../decisions/0054-wild-shape-duration.md),
  [0055](../decisions/0055-stage-3-stacked-prs.md),
  [0056](../decisions/0056-transformation-scene.md),
  [0057](../decisions/0057-form-icons.md),
  [0058](../decisions/0058-portrait-slot.md),
  [0059](../decisions/0059-ultimate-presets.md),
  [0060](../decisions/0060-evolution-and-approval.md),
  [0061](../decisions/0061-ultimate-and-hybrid-rules.md),
  [0062](../decisions/0062-split-3c.md),
  [0063](../decisions/0063-custom-form-kinds.md),
  [0064](../decisions/0064-custom-forms-storage.md),
  [0065](../decisions/0065-rest-scenes.md),
  [0066](../decisions/0066-polymorph-and-disguise.md),
  [0067](../decisions/0067-split-3d.md),
  [0068](../decisions/0068-rest-signal.md),
  [0069](../decisions/0069-polymorph-engine.md),
  [0070](../decisions/0070-disguise.md)

## User story

As a Druid player, I want turning into a beast to feel like a moment, with
my sheet and portrait becoming the beast, so that Wild Shape is as fun in
the app as at the table. As a DM, I want to add my own forms and build up
to rare, powerful transformations, so that big story beats get a big
payoff.

## Background

Wild Shape already works in core (decision
[0020](../decisions/0020-wild-shape-forms-and-transform.md)): a Druid picks
known forms, shape-shifts from the sheet or quick ref, and the sheet uses
the form's numbers. It doesn't yet enforce timing rules, and it has no
presentation beyond the numbers changing.

Decision [0031](../decisions/0031-wild-forms-rules-in-core.md) splits the
work: rules as written stay in core, for every campaign; spectacle, art,
homebrew forms and the evolution meter go in the add-on. The add-on also
covers other changes of appearance (disguises, Polymorph), hence the
general name.

## Requirements

### Core (every campaign)

- **R1:** Wild Shape follows the 2024 rules in `docs/rules/classes.md`
  (Druid, Level 2: Wild Shape), verified line by line:
  - **R1a:** In an encounter, shape-shifting and leaving the form early
    each take the Bonus Action; with it spent, the button says so.
  - **R1b:** The sheet shows "Lasts up to N hours" (half the Druid level,
    rounded down). The form ends when the player or DM ends it, on
    shape-shifting again, on a long rest, on the Incapacitated condition
    (or one that includes it) and at 0 HP, enforced in the database
    (decision [0054](../decisions/0054-wild-shape-duration.md)).
  - **R1c:** Assuming a form grants Temporary Hit Points equal to the
    Druid level (kept if higher already).
  - **R1d:** While in a form, the encounter's Cast controls give way to
    "Can't cast spells in Wild Shape", and the sheet's spells say so too.
    Slot pips stay usable: they track slots, and features such as Wild
    Resurgence spend slots in a form.
  - **R1e:** Uses recover one on a short rest and all on a long rest, and
    the button says why when none are left.
  - **R1f:** The form lives in `characters.transformation` (decision
    [0053](../decisions/0053-transformation-state.md)); `wild_shape` stays
    in step for one release so older apps keep working.

### Add-on

- **R2:** **Transformation scene.** Shape-shifting plays the leaf burst
  (decision [0056](../decisions/0056-transformation-scene.md)): under 2
  seconds, skippable, a plain fade with reduced motion. The portrait gives
  way to the form's art or icon on the sheet, the campaign page's character
  card and the encounter, each through the add-on's portrait slot (decision
  [0058](../decisions/0058-portrait-slot.md)), with the form's name and
  accent colour. Returning plays it in reverse. Screen readers hear "Now a
  Wolf" (and "Back to normal").
- **R3:** **Form art.** A player sets a picture for each known form from a
  Form art panel on the sheet, and removes it again. Without one, the form
  shows its creature group's icon (decision
  [0057](../decisions/0057-form-icons.md)), not one per beast. (Disguise
  art comes with disguises in 3d.)
- **R4:** **Custom forms** (3c2). The DM adds forms to the campaign,
  starting from any SRD Beast's stat block or from scratch, and chooses
  which Druids know them; a granted form is known at once, on top of the
  Druid's picks. Custom forms obey the same rules as SRD forms unless
  marked as ultimate; breaking a limit warns but saves (decision
  [0062](../decisions/0062-split-3c.md)). A custom form is ordinary or an
  ultimate full form; the DM can hide a preset (decision
  [0063](../decisions/0063-custom-form-kinds.md)). Forms live in the
  add-on's campaign data and reach core through the contract's `forms`
  (decision [0064](../decisions/0064-custom-forms-storage.md)).
- **R5:** **Evolution meter.** A character meter (stage 1), 0–10: +1 when
  an encounter ends with the Druid in Wild Shape, plus points the DM
  awards (decisions [0037](../decisions/0037-wild-forms-scope.md),
  [0060](../decisions/0060-evolution-and-approval.md)). When it's full,
  the DM can unlock an **ultimate form** for that character, for good;
  each use needs a full meter and the DM's approval, and empties it.
- **R6:** **Ultimate forms.** An ultimate extension of Wild Shape that
  stays within D&D: presets grounded in SRD creatures, plus DM-made ones.
  An ultimate form is a full form (its own stat block) or a **hybrid**:
  the character keeps their stats and gains listed abilities, speeds and
  attacks (e.g. spider limbs: a climb speed and a bite). Using one always
  needs the DM's approval. No kaiju or giant-monster forms. Presets: young
  dragon (grows at level 11), giant spider hybrid, owlbear (decision
  [0059](../decisions/0059-ultimate-presets.md)); hybrids can't cast
  spells, and both kinds end like Wild Shape (decision
  [0061](../decisions/0061-ultimate-and-hybrid-rules.md)).
- **R7:** **Polymorph and disguises.** A polymorphed character takes the
  target creature's stats, reusing the shape-shift maths, with the same
  scene. A disguise (Disguise Self, a disguise kit) changes only the
  portrait and the displayed name. The DM approves each Polymorph; a
  disguise shows as the real name, marked (decision
  [0066](../decisions/0066-polymorph-and-disguise.md)). Polymorph spends
  the caster's slot, needs their concentration and ends at 0 Temporary
  Hit Points (decision [0069](../decisions/0069-polymorph-engine.md)); a
  disguise may have a picture (decision
  [0070](../decisions/0070-disguise.md)).
- **R8:** **Rest scenes.** On a short or long rest, every character in the
  campaign plays a short rest scene the player picked: animals settling to
  sleep (cat, dog) and others such as a campfire, a bedroll under the
  stars, or quiet meditation. Over the portrait, eight scenes (decision
  [0065](../decisions/0065-rest-scenes.md)), sent to other screens as a
  broadcast (decision [0068](../decisions/0068-rest-signal.md)).
- **R9:** **Gallery card.** Art, tagline and the list of what the add-on
  adds, on the Add-ons page (stage 2 R3).

## Demos

1. **Transformation scene:** two or three treatments at different timings,
   on a phone sheet and an encounter card.
2. **Default form icons and art style:** the creature-group icon set.
3. **Ultimate forms:** the preset shortlist with art direction. Proposal
   to review: a young dragon, a giant spider hybrid, and one more chosen
   in the demo.
4. **Rest scenes:** the set of options and their style.

## In scope

- Core: Wild Shape rule checks.
- Add-on module `src/frontend/addons/wild-forms/`, its art (royalty-free,
  licences kept in the folder), custom and ultimate form data, Polymorph
  targeting, migrations for form art and rest-scene choice.

## Out of scope

- Circle of the Moon forms (not in the SRD).
- True Polymorph and Shapechange stat changes (only their appearance).
- Animated 3D or video forms.

## Constraints

- Turning the add-on off leaves rules-as-written Wild Shape fully working.
- Each animation runs smoothly on the Android emulator; check with
  `verify:android` and a recording.

## Review

Four-lens review of this plan, 2026-12-15.

| Lens          | Finding                                                                                           | Kind     | Resolution                                          |
| ------------- | ------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------- |
| Product owner | R1 changes Wild Shape for every Druid, add-on or not; players may be surprised by new blocks.     | note     | Release notes; the button says why                  |
| Product owner | Ultimate forms must stay rare and D&D-grounded.                                                   | note     | R5, R6; decision 0037                               |
| Head artist   | Custom art for every SRD Beast is out of reach and would be inconsistent.                         | blocking | R3: creature-group icons; demo 2                    |
| Head artist   | Rest scenes for everyone need a coherent, larger set.                                             | note     | Demo 4                                              |
| Tech lead     | Polymorph on any character reuses `characters.wild_shape`, a misleading name for a general state. | note     | Decide the column's shape in a decision before code |
| Tech lead     | Polymorph is applied to another player's character; needs permission.                             | blocking | R7 use goes through the ability-use function (0036) |
| UX engineer   | A visual-only change leaves screen-reader users unaware of the new form.                          | blocking | R2: announcement                                    |
| UX engineer   | The scene must not hold up a turn in an encounter.                                                | note     | R2: under 2 s, skippable                            |

Four-lens review of demo 3, 2026-12-15.

| Lens          | Finding                                                                              | Kind     | Resolution                                        |
| ------------- | ------------------------------------------------------------------------------------ | -------- | ------------------------------------------------- |
| Product owner | Three presets must each play differently and stay rare.                              | note     | Flier, hybrid, brute; DM approves each use (0059) |
| Head artist   | No dragon icon exists in lucide or Lucide Lab.                                       | note     | Flame emblem in a gold crest; player art inside   |
| Tech lead     | An approved request can't say which form, and the engine can't require a full meter. | blocking | Generic engine additions (0060)                   |
| Tech lead     | Custom forms need core to read add-on stat blocks.                                   | note     | Split to 3c2 (0062)                               |
| UX engineer   | The meter and the DM's request must be announced, not only drawn.                    | blocking | `role="meter"` with a label; request announced    |

Four-lens review of demo 4, 2026-12-15.

| Lens          | Finding                                                                     | Kind     | Resolution                                     |
| ------------- | --------------------------------------------------------------------------- | -------- | ---------------------------------------------- |
| Product owner | Every character needs a scene that fits, and long rests should feel longer. | note     | Eight scenes; long rest at night (0065)        |
| Head artist   | Scenes must match the app's icons, not look drawn.                          | blocking | Lucide emblems, five shared motions (0065)     |
| Tech lead     | Only the resting device knows a rest happened.                              | blocking | Campaign broadcast, no migration (0068)        |
| Tech lead     | Polymorph changes another player's character.                               | blocking | The DM approves each cast (0066)               |
| UX engineer   | A rest must be announced, and reduced motion respected.                     | blocking | Live region; emblem fade only (0065)           |

## Test plan

| Req      | Test                                                                                                          | Layer     |
| -------- | ------------------------------------------------------------------------------------------------------------- | --------- |
| R1       | `shapeShift.test.ts`: Bonus Action, duration, temp HP, no spellcasting, rests                                 | unit      |
| R1b, R1f | `wild-shape.db.test.ts`: Incapacitated, 0 HP and long rest end it; `wild_shape` kept in step                  | db        |
| R1       | `e2e/wild-shape.spec.ts`: shift spends the Bonus Action; spells disabled; temp HP shown                       | e2e       |
| R2, R3   | `wild-forms.spec.ts`: shape-shift shows form art and name on sheet, card and encounter; off again, rules only | e2e       |
| R3       | `groups.test.ts`: every SRD Beast's creature group                                                            | unit      |
| R2       | `PortraitSlot.component.test.tsx`: the slot wraps, falls back, passes the form                                | component |
| R4       | `customForms.test.ts`: custom form stats, Druid allow-list, rule limits                                       | unit      |
| R4       | `addOnForms.test.ts`: core collects forms from add-ons switched on, by character and kind                     | unit      |
| R4       | `FormsEditor.component.test.tsx`: start from a Beast, edit, grant, warn but save, hide a preset               | component |
| R4       | `UltimatePanel.component.test.tsx`: a granted custom ultimate form; a hidden preset isn't offered             | component |
| R4       | `wild-forms-custom.spec.ts`: DM makes a form and grants it; the Druid shape-shifts into it                    | e2e       |
| R5, R6   | `wild-forms-ultimate.spec.ts`: meter fills, DM unlocks, player asks, DM approves, form shows, meter empties   | e2e       |
| R5, R6   | `ultimate-forms.db.test.ts`: required value, transforming requests, encounter-ended trigger, end rules, sync  | db        |
| R6       | `presets.test.ts`: preset keys by level; hybrid numbers from the character                                    | unit      |
| R6       | `shapeShift.test.ts`: a full form takes a stat block, a hybrid keeps the character's own, neither casts       | unit      |
| R6       | `UltimatePanel.component.test.tsx`: DM unlocks; player asks when full; waiting; hybrid limbs                  | component |
| R6       | `RequestsList.component.test.tsx`, `CharacterMechanics.component.test.tsx`: form named; core hides it         | component |
| R7       | `shapeShift.test.ts`: Polymorph replaces all six scores and blocks spells; a disguise changes no numbers      | unit      |
| R7       | `polymorph.db.test.ts`: request, approve, slot spent, concentration, temp HP, ends at 0 / on concentration    | db        |
| R7       | `PolymorphPanel.component.test.tsx`: button only with the spell; CR limit by target level; asks the DM        | component |
| R7       | `DisguisePanel.component.test.tsx`: put on and drop; "Disguised as" shown                                    | component |
| R7       | `wild-forms-polymorph.spec.ts`: cast on another player, DM approves, stats change; a disguise shows marked    | e2e       |
| R8       | `restScenes.test.ts`: the eight scenes, default campfire, short and long timings                              | unit      |
| R8       | `RestScene.component.test.tsx`: plays on a rest signal for this character only; skip; reduced motion; spoken  | component |
| R8       | `campaignSignal.test.ts`: one channel per campaign, sends reach listeners, own sends too                      | unit      |
| R8       | `wild-forms-rest.spec.ts`: player picks a scene; a rest plays it on their sheet and on the DM's screen        | e2e       |
| R2, R3   | `FormPortrait.component.test.tsx`: scene plays, skips, reduced motion; announcement; art; R6 crest and sigil  | component |
| R8       | `RestScene.component.test.tsx`: reduced motion skips; announcement read                                       | component |

## Manual testing

1. Shape-shift on an Android phone in an encounter: the scene plays
   smoothly and the card updates on the DM's screen.
2. Check every bundled art file has its licence beside it.
