# 0083 — Feeding runs on ability requests and a feeds table

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Crimson Thirst add-on](../plans/crimson-thirst-addon.md)

## Context

A feed changes another combatant's HP and Exhaustion, so the database has
to check it (plan review, tech lead). It needs two DM approvals (the feed,
then giving blood) and three steps after the first: drink deep, stop, and
the sired victim's fate (decision 0082). The DM already approves abilities
in the Requests inbox, through `use_ability` and `answer_ability_request`.

## Options

- **A** — the add-on brings two abilities, Feed and Give your blood, that
  go through the inbox like any other; an ability can name an add-on
  **effect** the database runs when it applies. What happens after
  approval lives in a feeds table with its own functions.
- **B** — a separate requests table and inbox section for feeding.

## Decision

A, the developer's to check:

- `campaign_abilities.effect` is null or one of `feed`, `give_blood`. When
  such an ability is used, the database checks the details and writes a
  summary the DM reads in the inbox ("on Bandit (Medium, up to 2)"); when
  it applies, the database runs the effect. Bundles set it with `effect`.
- **Feed** details: a combatant `{ participant }` in the vampire's active
  encounter, or `{ name, size }` outside one. The victim's size is the
  combatant's, else its character's, else the given size. The vampire
  needs Hunger 1 or more; the victim can't be the vampire or at 0 HP.
- Applying Feed adds a row to `vampire_feeds` (victim, size, limit, Hunger
  before, frenzied or not), takes 1 Hunger and gives the victim 1
  Exhaustion (at most 6). If the limit or the Hunger leaves nothing more,
  the feed is `done`; otherwise it is `light` and waits.
- `feed_deep(feed)` (the vampire's owner or the DM) takes the rest of the
  limit and drops the victim to 0 HP; `feed_stop(feed)` ends it, refused
  while the feed is frenzied. The stopping save is rolled in the app
  against the shown DC and lands in the roll log; the player's client then
  calls the one the result calls for, as it already chooses healing
  amounts (decision 0078). Either ends a frenzy, as does a light-only feed.
- **Give your blood** details: `{ feed }`, a `deep` feed in an encounter
  whose victim is still at 0 HP. Applying it marks the feed's blood
  `given`. The DM sets `feed_blood_outcome(feed, died)`: `risen` or
  `lived`. A risen character joins the add-on (Hunger 1, decision 0074);
  for anyone else the DM has already been told by the card. A sired
  character's third failed death save makes them risen too.
- Combatants gain `size`, set from the stat block when the DM adds one.
- `sync_addon_bundle` now also adds missing meters, and a new members row
  takes the add-on's current members, so campaigns that turned an add-on
  on before an update get its new rows.

## Consequences

Feed and siring requests show in the inbox with no new UI there. The feeds
table is Crimson Thirst's own; the core engine only learns that an
ability can name an effect.
