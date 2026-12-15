# 0036 — Add-on actions declare who may take them

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [addons-base](../plans/addons-base.md)

## Context

Stage 1 lets only the DM change meter values. Add-ons are built around
players acting quickly (a vampire feeding, a druid spending evolution
points); routing every one through the DM would slow the table.

## Options

- **Per action:** each add-on action says who may take it.
- **Always DM-approved:** same as stage 1.

## Decision

Each ability, including those an add-on brings, has a **who** setting:
DM only, player with DM approval (the stage 1 default), or player. The
database enforces it: values change only through one ability-use function
that checks the setting, never through direct writes. Players see which
add-ons are on in a read-only list on the campaign page.

## Consequences

Stage 1's mechanics gain the setting; DM-made abilities default to "player
with DM approval". Add-on code can't grant itself more than its abilities
declare, since the check is server-side.
