# 0014 — Keep rows saved from 2014 lookups

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [ruleset-2024-data](../plans/ruleset-2024-data.md)

## Context

Existing characters hold attacks, spells and items saved from the 2014
API.

## Decision

They stay as saved: they're the player's data. Everything added from now
on is 2024. Weapon attacks that live rows cover are hidden (decision 0013).

## Consequences

No production data migration. A player can delete an old row and re-add it.
