# 0017 — Picks save from a pinned edit bar

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [feature-choices](../plans/feature-choices.md)

## Context

"Done Editing" sits only at the top of the sheet, and the prompt has its own
"Save choices" button. Players scroll away and forget both. A forgotten edit
lock blocks the DM for up to 30 minutes.

## Options

- **Collect picks and save them from a pinned bar:** a pick and its
  sub-choices (a feat's ability increase) save together, after a preview.
- **Save each pick at once:** no button to forget, but sub-choices save
  half-done.
- **Save at once, confirm stat changes:** two behaviours to learn.

## Decision

Picks build up as one draft for the sheet, with a preview of what they
change ("STR 16 → 18, max HP 44 → 48"). While editing, a bar pinned to the
screen (bottom on phones, top on desktop) shows the number of unsaved picks,
Save, Discard and Done Editing.

- Done Editing with unsaved picks asks: Save, Discard, or keep editing.
- Leaving the sheet (another route, or closing the window) with unsaved
  picks asks first.
- Fields that already save when you leave them keep doing so.

## Consequences

- Draft state moves out of `useSheetChoices` into a provider shared by the
  rows, the prompt and the bar.
- The prompt's own "Save choices" button goes away.
