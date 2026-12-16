# 0077 — Add-on rows can apply to chosen characters; the DM picks them

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Crimson Thirst add-on](../plans/crimson-thirst-addon.md)

## Context

A character meter applies to every character in the campaign, so a Hunger
meter would show on everyone's sheet (Wild Forms' Evolution already shows
on non-Druids). R1 makes "is a vampire" the DM's call, with players
allowed to start as one only when the DM's setting says so.

## Options

- **A** — meters get `all_characters` and `character_ids`, like abilities;
  one function sets a character's membership across all of an add-on's
  rows that don't apply to everyone.
- **B** — a vampire flag in `character_addon_data`: simple, but its owner
  can write it, so a player could turn themselves.
- **C** — the list in `campaign_addons.data`: DM-only, but the engine
  would still show the meter to everyone.

## Decision

A, a generic engine addition.

- `campaign_meters` gains `all_characters boolean default true` and
  `character_ids uuid[]`. Sheets, cards and the engine treat a character
  meter as the character's only when it applies to them, as abilities do.
- A bundle meter or ability may say `"members": true`; it installs with
  `all_characters = false`.
- `set_addon_member(p_campaign_id, p_addon_id, p_character_id, p_member)`
  adds the character to, or removes them from, every one of the add-on's
  rows with `all_characters = false`, in one transaction. Adding sets each
  such character meter to its `start_value` (Hunger 1, decision 0074);
  removing keeps the values and their log.
- The DM may call it for any character in the campaign. The owner may call
  it only to add their own character, only when the add-on's
  `settings.players_may_join` is true, and only within an hour of the
  character's creation (R1: "when creating a character").

## Consequences

Crimson Thirst's "turn" and "cure" are this one call. Any DM meter can now
apply to chosen characters too (the Mechanics page editor is out of scope:
follow-up). Evolution keeps applying to everyone.
