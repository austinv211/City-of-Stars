# 0039 — Segment meters, a meter palette, typed trigger values

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

The stage 1 concept demo showed three meter styles (pips, bar,
segments), trigger sentences built from menus, and two money-card
layouts. The Void used the theme's violet, which already means Wild Magic
surges.

## Options

- **Meter style:** pips, a bar, or segments; or a style per meter.
- **Colour:** fixed by the app, or chosen by the DM from a palette.
- **Trigger values:** menus only, or typed in place.
- **Money:** a Spend/Add toggle, or separate buttons.

## Decision

- Every meter is drawn as segments, one per point. Ranges over 20 draw as
  one filled track in the same style.
- The DM picks a meter's colour when creating it, from eight theme
  colours: Indigo, Rose, Copper, Gold, Moss, Teal, Steel, Slate. Violet
  isn't offered, so surges keep their meaning. The Void's meters are
  Indigo.
- In a trigger sentence, the DM taps a part to change it. Amounts and dice
  are typed in place and checked as they're typed, showing the range they
  can roll; DM messages are typed in place, up to 120 characters.
- The money card keeps a Spend/Add toggle. D&D coins are paid with the
  named coin, then smaller coins, then by breaking a larger one, with
  change in the largest coins and never in EP.

## Consequences

The theme gains eight `--meter-*` tokens, each checked for contrast. The
meter has no style setting, so stage 1 is simpler. Dice parsing is shared
by triggers and any later add-on that rolls.
