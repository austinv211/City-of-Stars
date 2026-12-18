# Crimson Thirst

The vampire add-on (plan [crimson-thirst-addon](../plans/crimson-thirst-addon.md)),
in `src/frontend/addons/crimson-thirst/`. It ships in four PRs (decision
0071); this file grows with them.

## What 4a, 4b and 4c hold

- **Bundle** (`index.ts`): the `hunger` meter (character, 0 to 5, start 1)
  and the `heal` ability (player, costs 1 Hunger, `heals`), both
  `members: true`. Only characters the DM turns, or who start as one, have
  them (decision 0077).
- **`HungerPanel`** (`sheetPanel`): drops, status, Heal, and for the DM
  −/+ and Cure. A character who isn't a vampire shows the DM "Turn into a
  vampire" and players nothing.
- **`HungerBadge`** (`characterBadge`): small drops on cards and
  encounter rows, for everyone (decision 0075).
- **`StartAsVampire`** (`creatorStep`) and **`Settings`**: the
  `players_may_join` setting, off by default, offers the choice in the
  creator; `onCharacterCreated` applies it.
- **`restLimit`**: a vampire's rests heal nothing (R8).
- **The coffin rest** (4d, R10, decisions 0084, 0085): `claimsRestScene`
  claims a vampire's long rest, and `onRest` sends the `coffin` campaign
  signal for it. `CoffinRest`, inside `FrenzyPortrait`, plays it on every
  screen: night falls, a lid with Lucide Lab's rose slides down, rests and
  lifts (3.2 s; a tap skips it; reduced motion: the rose fades, 0.9 s).
  Short rests are left to Wild Forms, or play nothing.
- **Frenzy** (4b, decisions 0080, 0081): the `frenzy` meter (character,
  0 to 1, start 0, members only); 1 is frenzied.
  - The database sends a DC 15 Wisdom save when a vampire at Hunger 5, not
    frenzied, starts a turn: the bundle's `turn_started` trigger keyed
    `frenzy` (decision 0098), with no DM screen needed. Its request key
    `frenzy:<encounter>:<round>:<participant>` is the one v0.17.x DM
    screens sent from `onTurnStartDM`, so mixed versions ask once.
    `frenzyCheck.ts` is the sheet's Call for a frenzy check.
  - A failure sets `frenzy` to 1 in the database with the answer
    (`on_fail`); no client applies it.
  - The sheet shows the banner, the DM's End the frenzy or Call for a
    frenzy check, and the frenzy portrait upload (add-on character data
    `{ art }`).
  - `HungerBadge` adds "Frenzied", marked `data-addon-accent="danger"`
    for the crimson border.
  - **`FrenzyPortrait`** (`portrait`): the frenzy art or a crimson tint,
    with the pulsing ring, and the droplet burst when frenzy starts live.
    `TurnScene` inside it (decision 0094) keeps a soft crimson cast on a
    vampire's portrait and plays the turned scene (colour drains to
    crimson) or the cured one (dawn washes it back) when membership
    changes live.
- **Feeding** (4c, decisions 0072, 0082, 0083): the `feed` and `blood`
  abilities (approval, members only) carry the database effects `feed`
  and `give_blood`; `vampire_feeds` holds each feed.
  - **Feed** on the Vampire panel and in the encounter quick reference
    (`VampireEncounterSection`, `encounterSection`) opens `FeedDialog`:
    pick a combatant (`readFight`) or name one and pick a size, wait for
    the DM, then Drink deep or Stop.
  - The DM approves in the Requests inbox, which shows the database's
    summary ("on Bandit (Medium, up to 2 Hunger)").
  - Stop rolls a Wisdom save (DC 10 + Hunger, disadvantage below half HP)
    through `useSaveRoll`, logged in the roll log; the client then calls
    `feed_stop` on a pass or `feed_deep` on a failure.
  - After a deep feed on a combatant, Give your blood; the DM marks the
    victim They died or They lived on the vampire's panel or quick
    reference (`SiredVictims`). A risen character joins the add-on.

## Rules that must hold

- Hunger rises only by healing or by the DM (decision 0073).
- Healing rolls one Hit Die + CON, at least 1, on the client; the database
  applies HP and the cost together and refuses it at Hunger 5.
- In-app text stays short and non-graphic (R12).
- A feed takes at most the size's limit in all: Tiny or Small 1, Medium 2,
  Large or bigger 3 (decision 0082). Light takes 1 and 1 Exhaustion;
  deep takes the rest and drops the victim to 0 HP.
- A frenzied feed can't stop; any finished feed ends the frenzy.

## Gotchas

- `drawsMeters: ["hunger", "frenzy"]` keeps both out of the sheet's
  Campaign card, which would otherwise draw them a second time as bars.
- The scene plays when a screen sees frenzy go from 0 to 1, never on load:
  a page opened on a frenzied vampire just shows the look.
- A campaign that had the add-on on before 0098 gets the trigger at the
  DM's next bundle sync (once a session, on any DM screen).
- `isAddOnMember` reads the meter rows, so it answers only while the
  add-on is on.
- Feeding checks run twice: when the player asks and again when the DM
  approves, so a victim healed or downed in between is caught.
- The victim's name in a feed is the one players see (the nickname, if
  any), since the player reads the request too.
- A sired character also turns on their third failed death save (a
  trigger on `characters`); a monster's fate is only the DM's word.
- Combatants added before 4c have no size; the player picks one, and the
  DM sees it in the request.
- No icon set has a coffin; the lid is a CSS `clip-path` shape, so keep
  it a plain shape rather than drawing an icon.
- The portrait has three live regions on the sheet, for frenzy, the
  coffin and turning, so each announcement stands alone.
- `TurnScene` counts a change only between two known states: while the
  mechanics load, or with the add-on off, the state is unknown, so a page
  opening on a vampire or the DM switching the add-on off plays nothing.
