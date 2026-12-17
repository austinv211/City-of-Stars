# 0087 — Ultimate forms and Evolution are for Druids only

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Sheet and add-on polish](../plans/sheet-addon-polish.md)

## Context

Ultimate forms and the Evolution meter showed on every character, so a
Fighter's sheet offered an owlbear. Evolution only fills in Wild Shape.

## Options

- **Hide the panel and Evolution for non-Druids** (the developer's pick).
- **Hide the panel only.**
- **Make Evolution a members-only meter.** Membership would have to follow
  class changes; no such sync exists.

## Decision

- A Druid is a character whose `class` is Druid (case-insensitive), as
  `useCampaignDruids` already reads it. The app has no multiclassing.
- Wild Forms renders Ultimate forms only for Druids, for players and the DM.
- Wild Forms lists `evolution` in `drawsMeters` (its panel draws it), and a
  new optional hook, `showsMeter(key, character)`, hides it from a
  non-Druid's campaign-page card. Core asks it wherever a character's
  meters are listed.
- Nothing stored is removed; a character who becomes a Druid sees both.

## Consequences

Visibility only: the database still lets the ability run for anyone, as
before; its only entry point is the hidden panel.
