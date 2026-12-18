# Add-ons

How add-ons work, how to build one and what to watch for. Plan:
[addons-base](../plans/addons-base.md); decisions 0030, 0032, 0036, 0050,
0051, 0052.

## The pieces

| Piece                                | Where                                                      |
| ------------------------------------ | ---------------------------------------------------------- |
| Contract (types, `CONTRACT_VERSION`) | `src/frontend/core/addons/contract.ts`                     |
| SDK, the only import add-ons may use | `src/frontend/addons/sdk/`                                 |
| Registry of every add-on             | `src/frontend/addons/registry.ts`                          |
| Provider, slots, hooks               | `src/frontend/core/addons/`                                |
| Gallery (DM)                         | `src/frontend/features/addon-gallery/`, route `/dm/addons` |
| Players' list                        | `features/campaign/components/CampaignAddOns.tsx`          |
| Tables and functions                 | `supabase/migrations/20261218000001_campaign_addons.sql`   |
| Test add-on                          | `src/frontend/addons/example/`                             |

`App.tsx` passes the registry to `AddOnsProvider`, inside `CampaignProvider`.
Core and features never import `src/frontend/addons/`, and add-ons import
only `@/addons/sdk` and their own folder. Both rules are
`import-x/no-restricted-paths` **errors** in `eslint.config.js`, proven by
`addons/boundary.test.ts`.

## An add-on

Each add-on is a folder, `src/frontend/addons/<id>/`, with:

- `listing.ts`: identity and gallery art, loaded with the app. `status` is
  `"available"` or `"coming-soon"`; a coming-soon listing has no module
  and can't be switched on.
- `Art.tsx`: the card art (spec below).
- `index.ts`: the module, `export default` an `AddOn`. It's lazy: the
  registry entry's `load: () => import("./<id>")` runs only for campaigns
  that switched it on.

The module holds:

- **`version`**: the add-on's own version, which is also the schema
  version of its stored data.
- **`contractVersion`**: must equal `CONTRACT_VERSION`, or the add-on
  can't be switched on, and a switched-on one shows as paused (R9).
- **`mechanics`**: a bundle of meters, abilities and triggers in stage 1's
  format, with `key`s in place of ids (`cost_meter: "focus"`). An ability
  may also give `requires_meter`/`requires_value`, `transforms`,
  `targets_others`, `spell_slot`, `concentration` and `heals` (decision
  0078: details `{heal: n}`, HP applied with the cost; refused, not
  clamped, past the meter's maximum) and `effect` (decision 0083:
  `feed` or `give_blood`, run by the database; it checks the details,
  writes a `summary` the DM's inbox shows, and core's ability lists leave
  the ability to its add-on). A meter or ability with
  `members: true` applies only to the characters chosen for it (decision
  0077, below); a trigger
  `encounter_ended` with `event_condition: "wild_shape"`. `enable_addon`
  installs it **once**, the first time the add-on is switched on;
  `sync_addon_bundle` covers an add-on that was on before it had a bundle,
  and adds meters and abilities missing by key; a new `members` row takes
  the add-on's current members (decision 0083). Changing an existing row in a later
  version needs a migration.
  New optional fields don't bump `CONTRACT_VERSION`.
- **`slots`**: components for named places. Each renders inside its own
  error boundary, so one broken add-on can't take a page down.
- **`hooks`**: callbacks the app makes. A failing hook is logged and
  skipped.
- **`settings`** (a schema with defaults) and an optional **`migrate`**
  for stored data.
- **`drawsMeters`** (optional, decision 0079): meter keys the add-on
  draws itself, so the sheet's Campaign card leaves them out.
- **`forms(data)`** (optional, decision 0064): the forms in the add-on's
  campaign data, each `{ key, block, kind, granted }`. Core resolves their
  keys in `useFormBlocks` and lists a `form` on the Wild Shape row of each
  character granted it; data that doesn't read gives no forms.

## Slots

| Slot               | Where it renders                                     | Props                                                            |
| ------------------ | ---------------------------------------------------- | ---------------------------------------------------------------- |
| `sheetPanel`       | Character sheet, after the campaign mechanics        | `campaignId, characterId, canEdit`                               |
| `characterBadge`   | Character cards and encounter rows, beside the name  | `campaignId, characterId`                                        |
| `encounterSection` | Encounter quick reference, after campaign abilities  | `campaignId, characterId, canEdit` (the DM or the owner)         |
| `campaignPanel`    | Players' campaign page; DM's Add-ons page            | `campaignId, isDM`                                               |
| `settings`         | The add-on's card in the DM's gallery                | `campaignId, settings, onChange`                                 |
| `creatorStep`      | Character creator, on the review step                | `campaignId, characterName, choice, setChoice`                   |
| `portrait`         | Wraps a character's portrait: sheet, card, encounter | `campaignId, characterId, size, round, transformation, children` |

A `characterBadge` element marked `data-addon-accent="danger"` turns its
card's or row's border to the danger colour (decision 0081): the card
carries `data-addon-accent-host` and a global `:has()` rule does the rest.

`portrait` (decision 0058) is the one slot that wraps rather than adds:
`children` is the app's own portrait, which the add-on draws when it has
nothing to change. Core renders it through `core/addons/PortraitSlot.tsx`
(not `AddOnSlot`); several add-ons nest, and one that throws falls back to
the portrait it was given. `size` is `"sheet"`, `"card"` or `"avatar"`; an
avatar may sit inside another button, so draw no controls on one. On the
encounter screen each character's form comes from
`encounter/context/CharacterForms.tsx`.

Beyond `useCharacterAddOnData`, the SDK offers `useKnownForms(characterId)`,
`useFormNames(keys?)` (pass any non-Beast keys you'll name, so their blocks
are read), `uploadCharacterImage(characterId, label, file)` (the
`character-portraits` bucket, under the uploader's id),
`useReducedMotion()`, `useAddOnMechanics(campaignId, addonId)` (the
add-on's own meters and abilities by bundle key: values, open requests,
`use` with a form, and `withdraw(key, characterId)` for the character's
player to take a waiting request back; decision 0097), `WaitingForDm` (a
waiting line with an optional Withdraw), `useCharacterBasics(characterId)`, `useIsDM()`,
`requestedForm(details)` and `HYBRID_PREFIX`. For campaign data and
forms: `useCampaignAddOnData(meta, fallback)` (the current campaign's
data and a save for the DM), `useCampaignDruids(campaignId)`,
`useBeasts()`, the Wild Shape limits `beastShapes`, `crValue`,
`formSpeeds` and `formHint`, and the form controls `Input`, `Label`,
`NativeSelect`, `Textarea` and `ResponsiveDialog`. To reach every screen
open on the campaign: `sendCampaignSignal(campaignId, name, data)` and
`useCampaignSignal(campaignId, name, onSignal)` (decision 0068). For
Polymorph and disguises: `useCampaignCharacters(campaignId)`,
`useKnowsSpell(characterId, name)` and `setDisguise(characterId, disguise
| null)`. For members (decision 0077): `setAddOnMember(campaignId, addonId,
characterId, member)`, `isAddOnMember(...)` (outside React, for hooks),
`useAddOnMechanics`' `appliesTo(key, characterId)` and `setValue` (the DM
only), and `useAddOnSettings(addonId)`. And `readCharacterAddOnData(meta, characterId, fallback)` to read a
character's data from a hook, and `readAddOnMeters(campaignId, addonId,
characterId)` for their meter values by key, each with whether it
applies. `requestRoll(request)` sends a roll request as the DM; it may
carry `onFail` (a character meter the database sets when the total misses
the DC) and a `key` that makes a repeat send nothing (decision 0081).
`useCharacterBasics` also gives `hpCurrent`, `hpMax` and `wisdomSave`.

For an add-on's own saves (decision 0083): `useSaveRoll()` rolls a d20
save in the app or takes table dice, logging it in the roll log either
way, and `RollPrompt` (with a `title`) is the sheet's usual prompt.
`readFight(campaignId, isDM)` reads the running fight's combatants (with
`size` from the stat block, decision 0082). Crimson Thirst's feeds:
`useFeeds`, `feedDeep`, `feedStop`, `feedBloodOutcome`.

The transition kit (decisions 0056, 0080): `Burst`, `burstSet(count,
scale, { colours, aspect })` and `jitter` draw the particle burst Wild
Forms' leaves and Crimson Thirst's drops share. Particles swirl in, cover
the portrait for the change, and scatter over 1.1 s (`--burst-ms` to
stretch it); with reduced motion, draw none and fade in 150 ms.
`SkipButton` covers a portrait during a scene, so a tap skips it.

A slot renders only for the **current** campaign's add-ons. A character
from another campaign (on the Characters page, say) gets no badge.

## Hooks

| Hook                 | Called                                                  |
| -------------------- | ------------------------------------------------------- |
| `onRest`             | After a short or long rest, after the campaign triggers |
| `onTurnStart`        | After a turn advances, on the device that advanced it   |
| `onTurnStartDM`      | On every DM screen showing the encounter, each new turn |
| `onAbilityUsed`      | After a campaign ability is applied (not requested)     |
| `characterPortrait`  | When a character card draws its portrait                |
| `restLimit`          | As a rest begins: a reason it heals nothing, or null    |
| `claimsRestScene`    | Before `onRest`: whether it plays its own rest scene    |
| `onCharacterCreated` | After the creator saves, with the `creatorStep` choice  |

`onTurnStart` runs once, on the device that pressed Next turn, not on
every screen, so a hook that writes data writes it once. A player may end
their own turn, so a write only the DM may make belongs in
`onTurnStartDM` (decision 0081): it runs on each DM screen when the turn
moves, but never for the turn a screen opened on. Several DM screens may
each run it, so key what it writes. With no DM screen open it doesn't run:
for a save at the start of a turn, declare a `turn_started` trigger with
`request_save` in the bundle instead (decision 0098). `onRest` likewise
runs only on the resting device; to show something on the others, send a
campaign signal from it.

`claimsRestScene` (decision 0085) lets one add-on's rest scene replace the
others'. Core asks each add-on in order; the first to say yes is passed to
every `onRest` as `sceneBy` (or null), and an add-on whose scene wasn't
claimed by it stays quiet. A claim that fails counts as no. Crimson Thirst
claims a vampire's long rest; Wild Forms plays only when `sceneBy` is null
or its own.

`restLimit` (decision 0079) is asked when the sheet loads, to show the
reason, and **again as each rest begins**: the DM may have turned the
character since, and the rest buttons wait while add-ons load. A limited
rest still resets slots and features; only HP and Hit Dice stay.

`creatorStep` keeps one value per add-on in the creator (`choice`,
`setChoice`); the character doesn't exist yet, so the add-on acts on it
in `onCharacterCreated`.

## Signals

A campaign signal is a realtime broadcast on one shared channel per
campaign (`addons:<campaignId>`), named per use (Wild Forms sends `rest`).
Nothing is stored: a screen opened later never hears an old one. The
sending screen's own listeners hear it at once, without the round trip.
Any member can send one, so check its shape before acting on it, and use
it only for things a forged signal can't harm, such as an animation.

## Data

- **Campaign:** `campaign_addons` (one row per add-on per campaign):
  `enabled`, `settings`, `data`, `data_version`. Members read it; only the
  DM updates it. Read and save `data` with `useCampaignAddOnData`; the last
  save wins. Switching goes through `enable_addon` and `disable_addon`.
- **Character:** `character_addon_data` (one row per character per add-on).
  The owner or the campaign's DM writes it (R7); campaign members read it.
  Use `useCharacterAddOnData(meta, characterId, fallback)` from the SDK; it
  runs `migrate` when the stored `data_version` is older.
- **Mechanics** carry `addon_id`. Off sets the add-on's rows' `enabled` to
  false, so stage 1's read policies and engine skip them; on sets them
  back. Nothing is deleted. While the add-on is on, a trigger refuses to
  delete its rows or switch one off alone (R5); the Mechanics page shows
  "From <add-on>" and hides those buttons.
- **Notices:** each switch writes a line to `addon_notices`. Players see
  "The DM turned on …" in the Requests inbox until they press Got it,
  which stores their `seen_at` in `addon_notice_reads`.

## Card art spec

Every gallery card's art follows one spec, so the gallery looks like one
set:

- **16:9**, drawn as SVG on a 320×180 viewBox, inside the SDK's
  `CardArtFrame`.
- **One hue** per add-on on a dark ground of the same hue (OKLCH lightness
  0.15–0.2). Accent strokes and fills at about lightness 0.6–0.8.
- **Emblem centred**, inside the middle 56% of the height. Thin rings or
  lines in the ground's hue may fill the rest.
- **Inset frame**: `CardArtFrame` draws a 1px border 10px in, in the hue
  at 50% alpha.
- No text, no photos. Drawn in code or CC0, with the licence in the repo.

Wild Forms is green (hue 155–165), Crimson Thirst red (20–25), Example the
app's steel blue.

## Motion

Use the shared presets, `transitions` from the SDK (decision 0032; demo
pick: standard timing): enter 200 ms, transform 600 ms, rest 1800 ms, all
with `EASE`. When `useReducedMotion()` is true, use `transitions.reduced`
(a 120 ms fade, no movement).

## Building one: the example

`src/frontend/addons/example/` fills every slot and answers every hook; it
is registered only in dev and e2e builds. `registry.test.ts` checks that it
still fills every slot, receives every hook and migrates version 1 data. A
contract change that breaks it fails CI. Copy it to start a new add-on,
then:

1. Give it an id that matches `^[a-z][a-z0-9-]{1,39}$`.
2. Add its entry to `registry.ts`.
3. Add tests for its own rules next to its files.

## Gotchas

- The bundle installs once. Switching off and on again restores the same
  rows, with their values; it doesn't reinstall a changed bundle.
- Realtime skips rows RLS hides; the mechanics touch trigger on campaigns
  makes players reload when an add-on's rows hide or show.
