# Wild Forms add-on

- **Branch:** `feature/wild-forms-addon` (from `origin/master`, after
  stage 2 merges)
- **Status:** Draft
- **Part of:** [Generalization and add-ons](generalization-and-addons.md),
  stage 3
- **Decisions:** [0020](../decisions/0020-wild-shape-forms-and-transform.md),
  [0030](../decisions/0030-addons-are-first-party-modules.md),
  [0031](../decisions/0031-wild-forms-rules-in-core.md),
  [0032](../decisions/0032-motion-for-animation.md)

## User story

As a Druid player, I want turning into a beast to feel like a moment, with
my sheet and portrait becoming the beast, so that Wild Shape is as fun in
the app as at the table. As a DM, I want to add my own forms and build up
to rare, legendary transformations, so that big story beats get a big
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

- **R1:** Wild Shape follows the 2024 rules in `docs/rules/`, verified
  line by line before implementation: it takes a Bonus Action in an
  encounter; it lasts up to half the Druid level in hours; it ends early
  as a Bonus Action, on the Incapacitated condition, or on death; uses
  recover as the rules say on short and long rests. When a rule blocks
  shape-shifting, the button says why.

### Add-on

- **R2:** **Transformation scene.** Shape-shifting plays a short scene
  (under 2 seconds, skippable, reduced-motion safe): the portrait morphs
  into the form's art, then the sheet and the character's card (campaign
  page, encounter) restyle with the form's icon, name and accent colour.
  Returning plays it in reverse.
- **R3:** **Form art.** A player sets a picture for each known form and
  for each disguise. Without one, the form's default icon is used.
- **R4:** **Custom forms.** The DM adds forms to the campaign, starting
  from any SRD Beast's stat block or from scratch, and chooses which
  Druids may know them. Custom forms obey the same rules as SRD forms
  unless marked as ultimate.
- **R5:** **Evolution meter.** A character meter (stage 1 mechanics) that
  the DM fills through triggers or by hand. When it's full, the DM can
  unlock an **ultimate form** for that character; using it empties the
  meter.
- **R6:** **Ultimate forms.** Presets based on the SRD (e.g. a young
  dragon), plus DM-made ones. An ultimate form can be a full form (its
  own stat block) or a **hybrid**: the character keeps their stats and
  gains listed abilities, speeds and attacks (e.g. spider limbs: climb
  speed and an extra bite). Ultimate forms always need the DM's approval
  to use.
- **R7:** **Disguises.** Any character can take on a disguise (Disguise
  Self, a disguise kit, being polymorphed): their portrait and displayed
  name change with the same scene, the stats don't. Polymorph changes
  stats too, reusing the shape-shift maths.
- **R8:** **Rest scene.** On a short or long rest, a shape-shifted or
  Druid character sees a short animal-settling-to-sleep animation (a cat
  or dog curling up).
- **R9:** **Gallery card.** Art, tagline and the list of what the add-on
  adds, on the Add-ons page (stage 2 R3).

## In scope

- Core: Wild Shape rule checks.
- Add-on module `src/frontend/addons/wild-forms/`, its art (royalty-free,
  licences kept in the folder), custom and ultimate form data, migrations
  for form art.

## Out of scope

- Circle of the Moon forms (not in the SRD).
- True Polymorph and Shapechange stat changes (only their appearance).
- Animated 3D or video forms.

## Constraints

- Turning the add-on off leaves rules-as-written Wild Shape fully working.
- Each animation runs at 60 fps on the Android emulator's mid-range
  profile; check with `verify:android`.

## Open questions

- [ ] Which preset ultimate forms ship first? Proposal: young red dragon,
      giant ape (kaiju feel), and the spider hybrid.
- [ ] How does the evolution meter fill by default? Proposal: +1 per
      shape-shift that lasts a full encounter, +2 for a DM-awarded moment;
      max 10.
- [ ] Is Polymorph's stat change in this stage or later? It overlaps with
      decision 0020's "reuse the column later".
- [ ] Rest scene: only Druids, or everyone with the add-on on, each with
      their own animal?

## Test plan

| Req    | Test                                                                         | Layer     |
| ------ | ---------------------------------------------------------------------------- | --------- |
| R1     | `shapeShift.test.ts`: Bonus Action, duration, ends on Incapacitated, rests   | unit      |
| R2, R3 | `wild-forms.spec.ts`: shape-shift shows form art and name on sheet and card  | e2e       |
| R4     | `customForms.test.ts`: custom form stats, Druid allow-list, rule limits      | unit      |
| R5, R6 | `wild-forms.spec.ts`: meter full, DM unlocks, ultimate used, meter empties   | e2e       |
| R6     | `hybridForm.test.ts`: hybrid keeps stats, adds speeds and attacks            | unit      |
| R7     | `disguise.test.ts`: disguise changes art and name, not stats                 | unit      |
| R2, R8 | `TransformScene.component.test.tsx`: reduced motion skips straight to result | component |

## Manual testing

1. Shape-shift on an Android phone in an encounter: the scene plays
   smoothly and the card updates on the DM's screen.
2. Check every bundled art file has its licence beside it.
