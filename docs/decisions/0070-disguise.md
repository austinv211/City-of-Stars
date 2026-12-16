# 0070 — A disguise is a transformation with a name and maybe a picture

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [Wild Forms add-on](../plans/wild-forms-addon.md)

## Context

R7's disguises change only looks. Decision
[0066](0066-polymorph-and-disguise.md) shows the real name, marked;
decision [0053](0053-transformation-state.md) made a disguise a kind of
transformation.

## Decision

Chosen by the developer: an optional picture.

- `transformation` `{ kind: "disguise", form: <name, 1–60 characters>,
  art?: <url> }`, set or dropped by the character's owner or the DM from
  Wild Forms' sheet panel. No approval: it changes no numbers.
- Everywhere the character's name shows with a portrait (sheet header,
  cards), core adds "Disguised as {name}" under the real name. The
  portrait shows the picture, or the disguise's initials, with a mask
  badge.
- It ends on a Long Rest, by Drop the disguise, or when another
  transformation starts (one at a time).

## Consequences

Core reads `disguise` for display only; sheet maths ignores it.
