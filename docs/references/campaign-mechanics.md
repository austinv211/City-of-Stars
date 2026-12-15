# Campaign mechanics

A campaign's own meters, abilities and triggers, built by its DM (decisions
0026, 0027, 0035, 0039). The Void in City of Stars is one set of them, made
by a migration; nothing in the app knows about the Void any more.

## Where things are

| What                                          | Where                                                         |
| --------------------------------------------- | ------------------------------------------------------------- |
| Tables, RLS, the functions that change values | `supabase/migrations/20261216000001_campaign_mechanics.sql`   |
| The Void, as data                             | `supabase/migrations/20261216000002_void_mechanics.sql`       |
| Row types, slot labels                        | `src/frontend/core/lib/mechanics.ts`                          |
| Calls that change values (RPCs)               | `src/frontend/core/lib/mechanicsApi.ts`                       |
| Loading and live updates for any screen       | `src/frontend/core/hooks/useMechanics.ts`                     |
| The segmented meter, a meter row              | `core/components/MeterSegments.tsx`, `MeterRow.tsx`           |
| The request badge and dialog                  | `core/components/mechanics/`                                  |
| Typed amounts (`2`, `1d6`, `1d4+1`)           | `core/lib/diceInput.ts`                                       |
| The DM's page and editors                     | `features/mechanics/`                                         |
| The sheet's card                              | `features/characters/components/sheet/CharacterMechanics.tsx` |
| Party meters on the campaign page             | `features/campaign/components/PartyMeters.tsx`                |
| Encounter slots and quick reference           | `features/encounter/lib/encounterAbilities.ts`                |

## Rules that must hold

- **Values only change through the database functions.** `set_meter_value`
  (DM), `use_ability`, `answer_ability_request` (DM) and `rest_mechanics`
  (owner or DM). Each clamps, logs with a cause and runs the triggers in
  one transaction. Players can't write `meter_values` directly; RLS refuses.
- **Definitions are DM-only writes.** Meters, abilities and triggers are
  written straight to their tables by the Mechanics page; RLS lets only the
  campaign's DM do it. Players read only what is enabled.
- **A trigger fires at most once per event.** `mechanics_fire` carries the
  ids already fired, so a trigger that feeds its own meter can't loop.
  `meter_reaches` fires when a change crosses the value upwards
  (`old < value <= new`), not when it sits there.
- **Who may use an ability is enforced in `use_ability`**, not just hidden
  in the UI: `dm` only the DM, `approval` makes a request for the owner,
  `player` applies for the owner.
- **Every value change is logged.** Character meters go to
  `character_audit_log` with a `cause`; party meters to `campaign_log`
  (DM only).

## Gotchas

- **Realtime doesn't tell a client about a row RLS now hides.** Turning a
  meter or ability off would never leave a player's screen, so any change
  to either bumps `campaigns.mechanics_changed_at`, and `useMechanics`
  reloads on that campaign update.
- **`meter_values` has `REPLICA IDENTITY FULL`** so deletes and updates
  reach realtime with the old row. Its realtime subscription is unfiltered
  (values carry no campaign id); RLS limits what each user receives.
- **A party value has `character_id` null.** The unique key is
  `nulls not distinct`, so there is one party row per meter.
- **A short rest that spends no Hit Dice runs no triggers**, same as before
  the Void moved here.
- `useMechanics` opens one realtime channel per caller with a random
  suffix; screens that need mechanics in several places should call it once
  and pass the data down (see `CampaignSessionTabs`).
