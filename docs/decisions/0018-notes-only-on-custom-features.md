# 0018 — Notes box only on custom features

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [feature-choices](../plans/feature-choices.md)

## Context

Every feature row had a free-text "choice / notes" box. With real pickers it
duplicates them, and invites typing picks that change nothing.

## Decision

- Ruleset features have no text box.
- Custom features (source "custom") keep an optional notes field.
- Text already in a ruleset row's `choice` column stays visible, read-only,
  as "Note", with a button to clear it. Nothing players wrote is lost.

## Consequences

- No schema change. `character_features.choice` is now only used by custom
  rows and old notes.
