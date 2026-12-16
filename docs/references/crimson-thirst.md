# Crimson Thirst

The vampire add-on (plan [crimson-thirst-addon](../plans/crimson-thirst-addon.md)),
in `src/frontend/addons/crimson-thirst/`. It ships in four PRs (decision
0071); this file grows with them.

## What 4a and 4b hold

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
  - `onTurnStartDM` sends a DC 15 Wisdom save (`frenzyCheck.ts`) when a
    vampire at Hunger 5, not frenzied, starts a turn. Keyed by encounter,
    round and participant, so several DM screens send it once.
  - A failure sets `frenzy` to 1 in the database with the answer
    (`on_fail`); no client applies it.
  - The sheet shows the banner, the DM's End the frenzy or Call for a
    frenzy check, and the frenzy portrait upload (add-on character data
    `{ art }`).
  - `HungerBadge` adds "Frenzied", marked `data-addon-accent="danger"`
    for the crimson border.
  - **`FrenzyPortrait`** (`portrait`): the frenzy art or a crimson tint,
    with the pulsing ring, and the droplet burst when frenzy starts live.

## Rules that must hold

- Hunger rises only by healing or by the DM (decision 0073).
- Healing rolls one Hit Die + CON, at least 1, on the client; the database
  applies HP and the cost together and refuses it at Hunger 5.
- In-app text stays short and non-graphic (R12).

## Gotchas

- `drawsMeters: ["hunger", "frenzy"]` keeps both out of the sheet's
  Campaign card, which would otherwise draw them a second time as bars.
- The scene plays when a screen sees frenzy go from 0 to 1, never on load:
  a page opened on a frenzied vampire just shows the look.
- No DM screen on the encounter means no turn-start save; the DM can call
  for one from the sheet.
- `isAddOnMember` reads the meter rows, so it answers only while the
  add-on is on.
- No icon set has a coffin; the lid is a CSS `clip-path` shape, so keep
  it a plain shape rather than drawing an icon.
- The portrait has two live regions on the sheet, one for frenzy and one
  for the coffin, so each announcement stands alone.
