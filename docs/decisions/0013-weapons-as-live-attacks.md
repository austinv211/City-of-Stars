# 0013 — Weapons as live attack rows

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [ruleset-2024-data](../plans/ruleset-2024-data.md)

## Context

Starting weapons land in the inventory but players had to re-add each one
in Attacks, and stored attack numbers go stale on level-up.

## Options

- **Stored rows at creation** — editable, but stale.
- **Live rows from the inventory** — like damage cantrips (decision 0005).

## Decision

Each inventory item that matches a content weapon shows as an attack row
worked out on render. A stored attack with the same name (case-insensitive)
is hidden, not deleted. Custom attacks stay.

## Consequences

Numbers always match the sheet. Homebrew weapons not in the content still
need a custom attack.
