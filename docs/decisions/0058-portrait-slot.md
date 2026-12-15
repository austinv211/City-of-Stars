# 0058 — A portrait slot for add-ons

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

R2 and R3 change how a character's portrait looks while in a form, on the
sheet, the campaign page and the encounter. The add-on contract (decision 0030) has a `characterPortrait` hook, but it is synchronous, returns only a
URL, and knows nothing of the character's form, so it can neither play a
scene nor draw an icon.

## Options

- **A: Extend `characterPortrait`** to return an element: a breaking change
  to a hook, and still no form data.
- **B: A new optional `portrait` slot** that wraps the app's portrait and
  receives the character's transformation and form.
- **C: Build the scene into core**: simplest, but the scene and art are the
  add-on's (R2, R3 are add-on requirements) and turning it off must leave
  rules-as-written Wild Shape.

## Decision

B. `portrait` slot props: `campaignId`, `characterId`, `size`
(`"sheet" | "card" | "avatar"`), `round` (a circle or a square),
`transformation` (`kind`, `form`) or null, and `children`: the app's own
portrait, which the add-on draws when it has nothing to change. Core wraps
each portrait (sheet header, campaign character card, encounter cards) in
it; with no add-on filling it, `children` render as today.

The slot is optional, so add-ons built for contract 1 keep working and
`CONTRACT_VERSION` stays 1. The SDK gains `uploadCharacterImage` (the
`character-portraits` bucket, under the uploader's id, as portraits are
today), `useKnownForms(characterId)`, `useFormNames()` (a form's display
name from the ruleset) and `useReducedMotion()`, all documented as
contract.

Form art is the add-on's character data (`useCharacterAddOnData`):
`{ art: { [formKey]: url } }`, set from a "Form art" sheet panel that lists
the known forms with Set picture and Remove. No migration is needed.

## Consequences

One seam serves 3c's ultimate forms and 3d's Polymorph and disguises too.
A portrait wrapped by an add-on renders inside an error boundary, so a
broken add-on falls back to the app's portrait.
