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
- **An ability can need a meter value** (`requires_meter_id`,
  `requires_value`; Wild Forms decision 0060). `mechanics_require` checks
  it when the ability is used and again when the DM approves, so a meter
  that fell in between refuses the approval.
- **A transforming ability carries its form** (`transforms`). `use_ability`
  takes `p_details` `{ "transformation": { "kind", "form" } }` (kind
  `ultimate` or `polymorph`); other abilities refuse details. The request
  keeps them in `ability_requests.details`. Applying sets the character's
  `transformation` first, then the cost and triggers, in one transaction.
  Core's sheet and encounter lists hide these abilities; their add-on draws
  the button.
- **An ability can target someone else, spend a slot and need
  concentration** (`targets_others`, `spell_slot`, `concentration`;
  decision 0069). Details may name a `target` character in the campaign,
  checked before a request is made. Applying spends the user's lowest free
  slot of at least `spell_slot` (refused if none), sets the user's
  `concentrating_on` to the ability's name, then the target's
  `transformation` with `caster` and `spell`. A `polymorph` also takes `hp`
  and sets the target's `hp_temp` to it.
- **Cast forms end together with their concentration.** On `characters`,
  `c_end_cast_form` (before) and `end_cast_form_links` (after) end a
  Polymorph at 0 `hp_temp`; end a caster's forms when their
  `concentrating_on` changes; and when a cast form ends or is replaced,
  clear the caster's concentration on it. Any Polymorph that ends, with or
  without a caster, drops its `hp_temp`, unless Wild Shape or a new
  Polymorph set its own (decision 0092).
- **Every value change is logged.** Character meters go to
  `character_audit_log` with a `cause`; party meters to `campaign_log`
  (DM only).

## Events

`ability_used`, `meter_reaches`, `short_rest`, `long_rest`,
`encounter_ended` and `turn_started`. The last fires once per character in an encounter that
goes from active to completed (trigger `encounters_mechanics_ended`). With
`event_condition` `wild_shape` it fires only for a character still in Wild
Shape then; the log's cause says "Ended an encounter in Wild Shape".

`turn_started` (decision 0098) fires when an active encounter's combatant
or round changes, for that combatant's character (trigger
`encounters_mechanics_turn_started`), however the turn moved. With
`event_meter` and `event_value` it fires only while the character's value
is at least the value and the meter applies to them. Its usual effect is
`request_save`: a roll request for `save_ability` at `save_dc`, created as
the campaign's DM, whose fail sets the target meter to `amount`; skipped
when the meter is already there, and keyed
`<addon_key or trigger id>:<encounter>:<round>:<participant>`. Only
add-on bundles make these today; the DM's editor doesn't offer them.
Add-on triggers with a `key` are added by bundle sync, like meters and
abilities.

## Add-on rows

Rows an add-on bundle installed keep their bundle key in `addon_key`
(unique per campaign and add-on), so the add-on finds its own meter or
ability: the SDK's `useAddOnMechanics(campaignId, addonId)` looks them up
by key. An add-on switched on before its module had a bundle gets it from
`sync_addon_bundle`, which the DM's app calls once a session; it installs
only while nothing of the add-on exists.

## Members

A meter or ability applies to every character (`all_characters`) or only
to those in `character_ids` (decision 0077). A bundle row with
`members: true` installs with nobody in it; `set_addon_member` adds or
removes a character from every such row of the add-on at once. The DM can
change anyone; an owner can only add their own character, while the
add-on's `players_may_join` setting is on and within an hour of the
character's creation. Joining sets the add-on's character meters to their
start values; leaving keeps them. Use `appliesTo(row, characterId)` from
`core/lib/mechanics.ts` wherever meters or abilities are listed.

A `heals` ability (decision 0078) is drawn by its add-on, like a
`transforms` one; the sheet and encounter lists skip both.

## Gotchas

- Never give a function a table row as its **only** argument: PostgREST
  reads it as a computed column of that table, and the generated types
  add it to every row. Pass the id instead (migration 20261225000001).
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
