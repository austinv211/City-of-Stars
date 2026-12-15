# 0040 — Guided campaign setup; changing currency converts wallets

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

Currency belongs to a campaign from the start, but creating a campaign is
one small dialog: name and description, with Enter in the name creating it
at once. The icon can only be set afterwards, and nothing says what to do
next. A four-lens review of that flow is in the plan.

## Options

- **Setup:** a short guided setup, or the one dialog with a money section.
- **Changing currency later:** wallets convert; only before any money
  exists; or relabel only.

## Decision

- Creating a campaign is a short guided setup: a full screen on phones and
  a dialog on desktop. Step 1, **Basics**: name, icon, description. Step 2,
  **Money**: D&D coins (default), a preset (Dollars and cents, Credits) or
  custom. Then **Create**. Enter never skips a step. After creating, a
  **Next steps** card offers: invite players, add mechanics, schedule a
  session.
- Everything set up there can be changed later in the campaign's
  settings.
- The DM can change the currency while characters hold money. A preview
  lists every character's money before and after, converted at the
  exchange rates and rounded down to the smallest denomination; the DM
  confirms, and the change and every wallet's conversion happen in one
  transaction.

## Consequences

The create dialog is replaced. A campaign settings area is needed on the
DM's campaign page. Converting rounds down, so a DM switching back and
forth can lose fractions of the smallest coin; the preview shows it.
