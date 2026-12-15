# 0047 — New campaign dialog: bottom sheet, plain text, one custom coin

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)
- **Amends:** R17 and [0040](0040-guided-campaign-setup.md)

## Context

The guided setup (#31) was built a little differently from R17's wording,
and review raised three small questions (issue #30).

## Options

- **Phones:** a bottom sheet like every other dialog, or full screen as
  R17 said.
- **Description:** a plain text box, or the rich editor now. The rich
  editor uploads pictures into the open campaign, which doesn't exist yet.
- **Custom money:** one coin (name, symbol, 1 GP = N), or several
  denominations with a coin editor, as R17 said.
- **Icon label:** top-align it with Name, or leave it.

## Decision

- On phones the dialog is a bottom sheet, like every other dialog.
- The description stays a plain text box; formatting and pictures are added
  later from the campaign page.
- A custom currency has one coin. The Dollars preset already covers a main
  unit with cents.
- "Icon" is top-aligned with "Name" and uses the same label style.

## Consequences

- R17's "full screen on phones" and "denominations" are replaced by this.
- If the sheet feels cramped on a real device, or a table asks for several
  custom coins, that becomes a new plan item.
