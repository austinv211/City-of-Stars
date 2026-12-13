# 0022 — Ask before removing list values a pick gave

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [choices-follow-ups](../plans/choices-follow-ups.md)

## Context

Changing a pick removes list values (languages, resistances, proficiencies)
the old pick gave, even if the player also added the same value by hand.

## Options

- **Ask before removing** — no schema change; the player decides.
- **Track provenance** — exact, but a new column and a migration for every list.

## Decision

The change preview lists each list value a save would remove with a "Keep"
checkbox (unchecked). Kept values are left out of the removal plan.

## Consequences

One extra tap in the rare case. No data model change.
