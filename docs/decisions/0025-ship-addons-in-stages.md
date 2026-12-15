# 0025 — Ship generalization and add-ons in four stages

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [generalization-and-addons](../plans/generalization-and-addons.md)

## Context

The first draft put generalization, the add-on base and two add-ons on
four stacked branches under one plan, released together. That's about 30
requirements, one status and one release that migrates live City of Stars
data.

## Options

- **One plan, one release:** one document; a big release with the riskiest
  migration mixed in with new features.
- **An overview plus a plan per stage, released per stage:** more files;
  each stage is reviewed, released and checked on its own.

## Decision

An overview plan plus one plan per stage, each with its own branch,
requirements, tests and status. Stages ship in order, each in its own
release: campaign mechanics and currency, then the add-on base, then the
Wild Forms and Vampire add-ons (in either order). Each branch is cut from
`origin/master` once the stage before it has merged.

## Consequences

The City of Stars migration ships and is checked in production before any
add-on depends on it. Old columns can be dropped in the next stage's
migration.
