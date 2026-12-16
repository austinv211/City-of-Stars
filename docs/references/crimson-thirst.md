# Crimson Thirst

The vampire add-on (plan [crimson-thirst-addon](../plans/crimson-thirst-addon.md)),
in `src/frontend/addons/crimson-thirst/`. It ships in four PRs (decision
0071); this file grows with them.

## What 4a holds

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

## Rules that must hold

- Hunger rises only by healing or by the DM (decision 0073).
- Healing rolls one Hit Die + CON, at least 1, on the client; the database
  applies HP and the cost together and refuses it at Hunger 5.
- In-app text stays short and non-graphic (R12).

## Gotchas

- `drawsMeters: ["hunger"]` keeps Hunger out of the sheet's Campaign card,
  which would otherwise draw it a second time as a bar.
- `isAddOnMember` reads the meter rows, so it answers only while the
  add-on is on.
