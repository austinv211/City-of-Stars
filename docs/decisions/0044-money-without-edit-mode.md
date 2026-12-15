# 0044 — Money changes without Edit Character

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

The Money card's Spend/Add controls only showed while Edit Character was
on, like the old dollars row (issue #27). Buying something at a shop
happens mid-session, and inventory's **+ Add** already works without
edit mode.

## Options

- **Always on** for the owner and the DM. Saves are already safe when two
  people change money at once (`set_money` checks the money shown).
- **Only in edit mode**, as before.

## Decision

The owner and the campaign's DM see Spend/Add on the sheet at all times,
edit mode or not. Other viewers see the balance only.

## Consequences

- Money is the one part of the sheet that ignores edit mode, which is fine
  because a purchase is a play action, not an edit.
- `e2e/money.spec.ts` covers the owner and the DM.
