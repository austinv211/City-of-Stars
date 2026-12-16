# Crimson Thirst add-on

- **Branches:** four PRs, `feature/crimson-thirst-hunger`, `-frenzy`, `-feed`
  and `-rest`, each from `origin/master` after the one before merges
  (decision [0071](../decisions/0071-crimson-thirst-split.md))
- **Status:** Agreed (2026-12-16); 4a, 4b and 4c merged, 4d in review
- **Part of:** [Generalization and add-ons](generalization-and-addons.md),
  stage 4
- **Decisions:** [0030](../decisions/0030-addons-are-first-party-modules.md),
  [0032](../decisions/0032-motion-for-animation.md),
  [0033](../decisions/0033-becoming-a-vampire.md),
  [0034](../decisions/0034-demos-and-four-lens-reviews.md),
  [0036](../decisions/0036-addon-action-permissions.md),
  [0038](../decisions/0038-vampire-rules.md),
  [0051](../decisions/0051-crimson-thirst-name.md),
  [0071](../decisions/0071-crimson-thirst-split.md),
  [0072](../decisions/0072-feeding-victims.md),
  [0073](../decisions/0073-hunger-rises.md),
  [0074](../decisions/0074-starting-hunger.md),
  [0075](../decisions/0075-hunger-meter.md),
  [0076](../decisions/0076-frenzy-look.md),
  [0077](../decisions/0077-addon-members.md),
  [0078](../decisions/0078-healing-abilities.md),
  [0079](../decisions/0079-contract-for-crimson-thirst.md),
  [0080](../decisions/0080-frenzy-scene-and-portrait.md),
  [0081](../decisions/0081-frenzy-engine.md),
  [0082](../decisions/0082-feeding-flow.md),
  [0083](../decisions/0083-feeding-engine.md),
  [0084](../decisions/0084-coffin-rest-scene.md),
  [0085](../decisions/0085-rest-scene-claims.md)

## User story

As a player whose character becomes a vampire, I want my sheet to track my
hunger and push me toward frenzy, so that being a vampire feels dangerous
and different. As a DM, I want the app to run the hunger and frenzy rules,
so that I can focus on the story.

## Background

A homebrew rule set, not D&D rules as written. It replaces the vampire's
healing from rests with healing paid for in Hunger. The rules are in
decision [0038](../decisions/0038-vampire-rules.md).

## Requirements

- **R1:** **Becoming a vampire.** The DM turns any character into a
  vampire, or cures them. If the DM allows it in the add-on settings (off
  by default), players can also start as a vampire when creating a
  character (decision [0033](../decisions/0033-becoming-a-vampire.md)).
- **R2:** **Hunger.** A vampire has a Hunger meter from 0 to 5, shown
  prominently on the sheet and their card. A new vampire starts at 1
  (decision [0074](../decisions/0074-starting-hunger.md)); only healing or
  the DM raises it (decision [0073](../decisions/0073-hunger-rises.md)).
- **R3:** **Frenzy check.** At Hunger 5 the vampire makes a DC 15 Wisdom
  saving throw to resist frenzy: at the start of each of their turns in an
  encounter, and whenever the DM calls for one. The check is a roll
  request (stage 1 R20), and the app applies the result.
- **R4:** **Frenzy.** On a failure the vampire frenzies until they feed or
  the DM ends it: the sheet and card show the frenzy state, and the player
  is told to attack the nearest creature with blood and to feed fully if
  they can.
- **R5:** **Feeding.** The player picks a victim; the DM approves. By the
  victim's size: Tiny or Small, light feed only (1 Hunger); Medium, up to
  2; Large or bigger, up to 3. A light feed removes 1 Hunger and gives the
  victim 1 Exhaustion level. A deep feed removes the rest and drops the
  victim to 0 HP, dying but not dead. In an encounter, the victim is any
  combatant and its HP and conditions update; outside one, the player
  names the victim and picks a size, and only Hunger changes (decision
  [0072](../decisions/0072-feeding-victims.md)).
- **R6:** **Stopping.** Before a light feed becomes deep, a Wisdom saving
  throw against DC 10 + Hunger, with disadvantage below half HP. In frenzy
  they can't stop.
- **R7:** **Siring.** While a victim is at 0 HP from a deep feed, the
  vampire can give them their blood (with DM approval). If the victim then
  dies, they rise as a vampire: a player character is turned (R1); for
  anyone else the DM is told.
- **R8:** **Healing.** A vampire heals by raising Hunger by 1: they regain
  one of their Hit Dice + CON modifier in HP. Rests restore no HP and no
  Hit Dice for a vampire; spell slots and features still reset.
- **R9:** **Frenzy scene.** Entering frenzy plays a short transformation
  scene; the player can set a frenzy portrait.
- **R10:** **Rest scene.** A vampire's long rest plays a coffin-closing
  animation, in place of any Wild Forms rest scene, with or without Wild
  Forms on (decision 0084).
- **R11:** **Gallery card.** Art, tagline and what it adds, on the
  Add-ons page.
- **R12:** In-app text about feeding, frenzy and death is short and
  non-graphic.

## Demos

1. **Hunger meter and frenzy state** on the sheet and the encounter card.
2. **Frenzy scene** and frenzy portrait treatment.
3. **Feeding flow** on a phone: pick a victim, approval, light or deep,
   the stopping check, siring.
4. **Coffin rest scene.**

## In scope

- Add-on module `src/frontend/addons/vampire/`, its art, its data and
  migrations.
- Prompts for the frenzy and stopping checks in the encounter screen.

## Out of scope

- Other vampire rules (sunlight, invitations, spawn control) beyond notes
  the DM can add.
- Automating the frenzy target (the app tells the player; it doesn't move
  tokens).

## Constraints

- Uses stage 1 mechanics for Hunger and stage 2 hooks for turn start,
  rests, portraits and the creator step; no changes to core rules code.
- The turn-start frenzy check runs once per turn, from the DM's client, so
  two devices never roll it twice.
- Curing a vampire restores normal resting and removes the add-on UI from
  their sheet without losing their history.

## Review

Four-lens review of this plan, 2026-12-15.

| Lens          | Finding                                                                                 | Kind     | Resolution                                       |
| ------------- | --------------------------------------------------------------------------------------- | -------- | ------------------------------------------------ |
| Product owner | Feeding, killing and siring are dark themes; the app's text must not be gory.           | blocking | R12                                              |
| Product owner | Siring turns other players' characters; their consent is a table matter, not the app's. | note     | DM approval on siring (R7)                       |
| Head artist   | The frenzy and coffin scenes should share the stage 2 transition kit with Wild Forms.   | note     | Demos 2 and 4 use the kit                        |
| Tech lead     | A turn-start hook on every client would roll the frenzy check several times.            | blocking | Constraints: DM's client only                    |
| Tech lead     | Feeding changes another character's HP; needs a server-side check.                      | note     | R5: DM approval through the ability-use function |
| UX engineer   | The frenzy prompt must not block other players' screens.                                | note     | Only the vampire's player and the DM see it      |
| UX engineer   | Three saving throws plus a victim picker is a lot on a phone mid-encounter.             | note     | Demo 3                                           |

## Test plan

| Req    | Test                                                                       | Layer     |
| ------ | -------------------------------------------------------------------------- | --------- |
| R1     | `vampire.spec.ts`: DM turns and cures; creation option only when allowed   | e2e       |
| R3, R4 | `frenzy.test.ts`: check at turn start at Hunger 5 only; fail enters frenzy | unit      |
| R5, R6 | `feeding.test.ts`: amounts by size, light and deep effects, stop check DC  | unit      |
| R7     | `feeding.test.ts`: siring only at 0 HP after a deep feed; death turns a PC | unit      |
| R8     | `vampireHealing.test.ts`: Hunger cost, Hit Die + CON; rests heal nothing   | unit      |
| R3–R7  | `vampire.spec.ts`: an encounter turn with a frenzy check and a feed        | e2e       |
| R9     | Reduced-motion component test for the frenzy scene                         | component |

## Manual testing

1. Run a full encounter on Android with a vampire at Hunger 5 and check
   each turn's prompt appears once.
2. Cure the vampire and long rest: HP restores normally.
