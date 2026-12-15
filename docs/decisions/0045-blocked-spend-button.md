# 0045 — A blocked Spend button looks blocked and says why

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

When the amount was empty or more than the character had, the Spend
button was disabled, but the shared button's disabled style (a dimmed
blue) still looked pressable on the dark background (issue #28).

## Options

- **Mute it and explain**, on the Money card only.
- **Change the shared Button's disabled style** everywhere: a broader
  change for its own PR.
- **Leave it**; the red "Not enough money" preview is enough.

## Decision

On the Money card only, a blocked apply button uses the muted surface
(`--border` fill, muted text) and stays focusable with `aria-disabled`.
Hovering shows why (`title`), and pressing it says why in the card's
alert line: "Type an amount first.", "Type an amount like 15." or "Not
enough money: this character has 1 PP · 23 GP."

## Consequences

- Phones get the reason too, since they can't hover.
- Other disabled buttons keep the shared style; changing that app-wide
  stays a separate follow-up.
