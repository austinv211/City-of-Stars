# 0049 — Roll request UI stays as built

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)
- **Amends:** R20 and R21 wording

## Context

#34 was built a little differently from R20 and R21's wording, and review
asked about it (issue #35 and the demo's q5).

## Options

- **Where players answer:** on the sheet, with a banner and the badge
  linking there; or inline on any page, which means moving the sheet's
  modifier logic out of the characters feature.
- **A trigger notice's button:** "Request a roll", prefilled from the
  notice's text; or "Request WIS save", which needs a roll field on
  triggers.
- **The DM's Rolls section:** on the campaign page and the encounter's
  Rolls tab; or a page of its own.
- **"Everyone" and the DM's own characters:** left out, or included.

## Decision

All stay as built:

- Players answer on their character sheet, which alone knows the full
  modifier (effects, Wild Shape). On any other page, the banner (with
  Answer and Later) and the request badge link to it. This meets R21's
  "answer from any page".
- A notice about a character offers **Request a roll**, prefilled with the
  character and the check or save the notice's text names.
- The DM asks from the campaign page's Rolls section and the encounter's
  Rolls tab. A button on the DM characters page remains a follow-up.
- "Everyone" leaves out the DM's own characters; the DM rolls for them at
  the table.

## Consequences

- Triggers need no roll field.
- Answering takes one extra tap from pages other than the sheet.
