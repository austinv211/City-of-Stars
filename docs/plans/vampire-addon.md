# Vampire add-on

- **Branch:** `feature/vampire-addon` (from `origin/master`, after stage 2
  merges)
- **Status:** Draft
- **Part of:** [Generalization and add-ons](generalization-and-addons.md),
  stage 4
- **Decisions:** [0030](../decisions/0030-addons-are-first-party-modules.md),
  [0032](../decisions/0032-motion-for-animation.md),
  [0033](../decisions/0033-becoming-a-vampire.md)

## User story

As a player whose character becomes a vampire, I want my sheet to track my
hunger and push me toward frenzy, so that being a vampire feels dangerous
and different. As a DM, I want the app to run the hunger and frenzy rules,
so that I can focus on the story.

## Background

A homebrew rule set, not D&D rules as written. It replaces the vampire's
healing from rests with healing paid for in Hunger. Numbers marked
_proposed_ below need the developer's sign-off (see open questions).

## Requirements

- **R1:** **Becoming a vampire.** The DM turns any character into a
  vampire, or cures them. If the DM allows it in the add-on settings,
  players can also start as a vampire when creating a character (decision
  [0033](../decisions/0033-becoming-a-vampire.md)).
- **R2:** **Hunger.** A vampire has a Hunger meter from 0 to 5, shown
  prominently on the sheet and their card.
- **R3:** **Frenzy check.** At Hunger 5 the vampire makes a check to resist
  frenzy: at the start of each of their turns in an encounter, and
  whenever the DM calls for one out of combat. The app prompts the roll
  and applies the result. _Proposed: DC 15 Wisdom saving throw._
- **R4:** **Frenzy.** A failed check puts the vampire in frenzy until the
  DM ends it: the sheet and card show the frenzy state, and the player is
  told to attack the nearest creature with blood and to feed fully if they
  can.
- **R5:** **Feeding.** The vampire feeds on a creature: a light feed lowers
  Hunger by 1 and gives the victim 1 Exhaustion level; a deep feed lowers
  Hunger by up to 2 (a human's maximum) and drops the victim to 0 HP. In an
  encounter, a victim's HP and condition update.
- **R6:** **Stopping.** Partway through a feed, the vampire checks whether
  they can stop before a deep feed. Hunger, frenzy and conditions affect
  the check. In frenzy they can't stop. _Proposed: Wisdom save, DC 10 +
  Hunger._
- **R7:** **Healing.** A vampire heals by paying Hunger instead of resting:
  each payment raises Hunger by 1 and restores HP by level. _Proposed:
  1d8 + level HP per point._ Rests restore no HP for a vampire.
- **R8:** **Frenzy scene.** Entering frenzy plays a short transformation
  scene; the player can set a frenzy portrait.
- **R9:** **Rest scene.** A vampire's long rest plays a coffin-closing
  animation.
- **R10:** **Gallery card.** Art, tagline and what it adds, on the
  Add-ons page.

## In scope

- Add-on module `src/frontend/addons/vampire/`, its art, its data and
  migrations.
- Prompts for the frenzy and stopping checks in the encounter screen.

## Out of scope

- Other vampire rules (sunlight, invitations, spawn) beyond a note the DM
  can add.
- Automating the frenzy target (the app tells the player; it doesn't move
  tokens).

## Constraints

- Uses stage 1 mechanics for Hunger and stage 2 hooks for turn start,
  rests and portraits; no changes to core rules code.
- Curing a vampire restores normal resting and removes the add-on UI from
  their sheet without losing their history.

## Open questions

Each answer becomes a decision record.

- [ ] "Spending hunger bars on HP": does healing raise Hunger (as in R7,
      the vampire grows hungrier) or lower it? R7 assumes raise, since
      feeding is what lowers it.
- [ ] Frenzy check: ability, DC and modifiers (R3). How does frenzy end?
- [ ] Feeding: Hunger removed per creature type (human 2; animals?
      monsters?), and is a deep feed always lethal or only to 0 HP (R5)?
- [ ] Stopping check: DC and what raises or lowers it (R6).
- [ ] Healing per Hunger point by level (R7), and do vampires still spend
      Hit Dice on short rests?
- [ ] Who can trigger feeding and healing: the player (with an add-on
      permission, stage 2 open question) or only the DM?

## Test plan

| Req    | Test                                                                       | Layer     |
| ------ | -------------------------------------------------------------------------- | --------- |
| R1     | `vampire.spec.ts`: DM turns and cures; creation option only when allowed   | e2e       |
| R3, R4 | `frenzy.test.ts`: check at turn start at Hunger 5 only; fail enters frenzy | unit      |
| R5, R6 | `feeding.test.ts`: light and deep feed effects, caps, stop check modifiers | unit      |
| R7     | `vampireHealing.test.ts`: Hunger cost and HP by level; rests heal nothing  | unit      |
| R3–R5  | `vampire.spec.ts`: an encounter turn with a frenzy check and a feed        | e2e       |
| R8, R9 | `verify:android` screenshots; reduced-motion component test                | component |

## Manual testing

1. Run a full encounter on Android with a vampire at Hunger 5 and check
   each turn's prompt.
2. Cure the vampire and long rest: HP restores normally.
