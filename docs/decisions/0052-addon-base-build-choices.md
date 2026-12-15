# 0052 — How the add-on base is built

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [addons-base](../plans/addons-base.md)
- **Amends:** [0050](0050-addon-gallery-placement-and-notices.md)'s
  notices consequence

## Context

Starting stage 2 turned up four technical questions the plan left open:

1. Decision 0050 put the "The DM turned on …" line in stage 1's notices
   feed. That feed (`mechanic_notices`) can only be read by the DM, and
   its `seen` flag is one per notice, shared by everyone.
2. R2 forbids core and feature code from importing `src/frontend/addons/`,
   but something has to load the add-ons.
3. R4 hides an add-on's mechanics when it's switched off. Stage 1's read
   policies and engine already skip rows with `enabled = false`.
4. Add-on mechanics are written in TypeScript, but meters, abilities and
   triggers live in the database and refer to each other by id.

## Options

1. **Player notices:** open `mechanic_notices` to players, which would
   also show them the DM's trigger notices; or add a small
   member-readable `addon_notices` table with per-user read marks.
2. **Loading add-ons:** the registry sits in `src/frontend/addons/` and
   is passed in from `App.tsx` through a core context; or core imports
   the registry directly, with an exception to the rule.
3. **Hiding mechanics:** add an `addon_id` column and switch the owned
   rows' `enabled` with the add-on; or change every read policy and engine
   query to check whether the add-on is on.
4. **Installing mechanics:** one database function that takes the add-on's
   bundle (with keys in place of ids) and inserts it in one transaction;
   or client-side inserts one at a time.

## Decision

1. A new `addon_notices` table, which campaign members can read, holds one
   line per switch. `addon_notice_reads` stores each user's last-seen time
   per campaign. Players see the lines in the Requests inbox, and the
   lines count towards its badge until they're dismissed. The DM's own
   switches don't notify the DM.
2. `src/frontend/addons/registry.ts` lists every add-on. `App.tsx` (app
   level) passes it to `AddOnsProvider` in core. Core and features reach
   add-ons only through that context. Add-ons import only
   `@/addons/sdk` and their own folder.
3. `campaign_meters`, `campaign_abilities` and `mechanic_triggers` gain an
   `addon_id` column. Switching an add-on off sets its rows' `enabled` to
   false; switching it on sets them back to true. Values, logs and the
   add-on's data stay, so switching it back on restores everything. While
   the add-on is on, the Mechanics page can edit its rows but not delete
   them or switch them off one by one (R5).
4. `enable_addon(campaign, addon, bundle)` installs the bundle the first
   time, then switches the add-on on, all in one transaction.
   `disable_addon(campaign, addon)` switches it off. Both are DM-only and
   write the notice.

## Consequences

- One more realtime subscription, on `addon_notices`, for players.
- Changing an add-on's mechanics in a later version needs its own
  migration step in the add-on (R8); the bundle is only installed once.
