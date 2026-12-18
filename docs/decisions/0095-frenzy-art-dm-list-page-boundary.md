# 0095 — Frenzy art covers the portrait; the DM's list by status; a page boundary

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** [Frenzy art, the DM's list, no blank screens](../plans/frenzy-art-and-dm-list.md)

## Context

The developer reported three things on v0.17.0:

1. Uploading a frenzy picture crashed the client to a blank screen.
2. The DM's character list didn't show which characters are active and
   which are drafts.
3. The frenzy picture overlaid the regular portrait, both visible at once.

## Decision

Taken while the developer was away, following the patterns already in use:

- **Frenzy art** gets the same opaque backing Wild Forms gives its form
  art (a dark crimson), so a picture with transparency or letterboxing no
  longer shows the portrait under it.
- **The DM's list** splits each player's characters under the Active,
  Drafts and Backups headings the player's own Characters page uses, in
  that order. The status badges stay.
- **The crash** didn't reproduce: uploads of small and large pictures, by
  the player and the DM, frenzied or not, with Wild Forms on, all worked
  locally. Production logs show the upload and the save succeeding, then a
  reload 11 s later, which fits a render error: the character pages had no
  error boundary, so any one blanked the whole app. A boundary now wraps
  AppShell's page outlet, keyed by the path, so a failing page shows the
  error screen inside the app and its message, logs it, and clears on
  navigation. If it happens again, the message says what failed.

## Consequences

Every page now has a boundary; the existing per-route ones still catch
first and keep their behaviour.
