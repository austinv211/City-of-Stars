# 0094 — Turned drains to crimson; cured washes back with dawn

- **Status:** Accepted
- **Date:** 2026-12-17
- **Plan:** [Turned and cured scenes](../plans/turned-cured-scenes.md)

## Context

Turning a character into a vampire changed only the panels on its sheet.
The developer asked for a clear moment, from an artist's point of view.
Demo 7 showed three turning scenes and one cure.

## Options

- Turned: **A** colour drains, **B** blood moon, **C** blood veil.
- Who sees it: everyone showing the character, or only its player and
  the DM.
- Cure: a reverse scene, or none.

## Decision

Chosen by the developer, all as recommended:

- **A, colour drains**, 1.6 s: the portrait fades to grey, crimson floods
  in, a crimson glow rises from the edges, and the sheet shows "Turned".
  The demo's red eyes become that glow, since a portrait's eyes can't be
  found. Afterwards a soft crimson cast stays on a vampire's portrait.
- **Cure: dawn**, 1.6 s: a band of warm light sweeps down, and the crimson
  and the cast lift behind it. The sheet shows "Cured".
- **Everyone** showing the character sees it, live; never on reload, as
  with frenzy (decision 0080).
- Reduced motion: a 150 ms fade.

A change counts only between two loaded states of an installed add-on, so
the mechanics loading or the DM switching the add-on off plays nothing.

## Consequences

Every vampire's portrait, on cards and the encounter too, now carries the
crimson cast.
