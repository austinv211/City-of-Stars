# 0091 — Roll requests open as a pop-up on any page

- **Status:** Accepted
- **Date:** 2026-12-17
- **Plan:** [Roll requests as a pop-up](../plans/roll-request-popup.md)

## Context

A DM's roll request showed as a banner on every page linking to the
character's sheet, where a prompt sat at the top, above HP. The developer
wants it answered in place, and the sheet's top kept for HP and stats.

## Options

Demo 6 compared them:

- **A · Opens on its own** (the developer's pick): the pop-up opens the
  moment the request arrives.
- **B · Banner, then pop-up**: one more tap, less interruption.
- **C · Floating dice button**: easy to miss on a phone.

## Decision

- A pop-up (`ResponsiveDialog`: a dialog on desktop, a bottom sheet on a
  phone) opens on its own for each roll waiting on the player's characters,
  one at a time, oldest first. It holds today's roll prompt.
- "Later" closes it for the requests it showed; the banner and the badge
  keep them, and "Answer" in either reopens it. A new request opens it
  again.
- After an answer it shows the result for about two seconds, then moves to
  the next request or closes.
- The sheet stops showing roll requests; only roll requests leave the top.
- Modifiers come from a hook that loads the character and applies the same
  `checkModifiers` the sheet uses.

## Consequences

Answering no longer depends on which page the player is on. The sheet's
prompt component is reused inside the pop-up.
