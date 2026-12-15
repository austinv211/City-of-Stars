# Campaign mechanics and currency

- **Branch:** `feature/generalization` (from `origin/master`)
- **Status:** Draft
- **Part of:** [Generalization and add-ons](generalization-and-addons.md),
  stage 1
- **Decisions:** [0025](../decisions/0025-ship-addons-in-stages.md),
  [0026](../decisions/0026-campaign-mechanics.md),
  [0027](../decisions/0027-void-as-campaign-mechanics.md),
  [0028](../decisions/0028-campaign-currency.md),
  [0029](../decisions/0029-city-of-stars-dollar-rate.md)

## User story

As a DM, I want to build my campaign's homebrew trackers and abilities and
choose its money, so that my players' sheets show my rules instead of
another campaign's.

## Background

Today the Void is hard-coded and shows in every campaign:

- `party_stats.void_alignment` (0–10) on the campaign page
  (`PartyStatsPanel`).
- `characters.will_of_void` (0–5) and `will_of_void_notes` on every sheet
  (`VoidPanel`), with the ten Powers of the Void as a constant in the
  component. Long rest resets it to 0 (`rests.ts`); the campaign rules
  ([docs/campaign/rules.md](../campaign/rules.md)) say long rest lowers it
  by 1d6 and short rest by 1d4.
- `CharacterStatMeter` shows each character's Will on the campaign page.

Money is split two ways: one whole-number `characters.currency_dollars`
shown as `$`, and starting coins that character creation adds to the
inventory as a "Gold Pieces" item (`createCharacter.ts`). Rules prices are
in GP.

## Requirements

### Campaign mechanics

- **R1:** DMs get a **Mechanics** page under the DM tools (`/dm/mechanics`)
  for the current campaign. It lists the campaign's meters and abilities
  and lets the DM create, edit, reorder and delete them.
- **R2:** A **party meter** has a name, short description, icon, colour,
  minimum, maximum and starting value. It shows on the campaign page for
  everyone in the campaign.
- **R3:** A **character meter** is defined once per campaign; every
  character in the campaign has its own value and notes. It shows on the
  character sheet and on the character's card on the campaign page.
- **R4:** An **ability** has a name, short description, cost (a meter and
  an amount, or none), the characters who can use it (all or chosen ones)
  and an encounter slot: Action, Bonus Action, Reaction, Free or none.
- **R5:** **Triggers** connect mechanics. Each is "when _event_ → _effect_",
  picked from menus:
  - Events: an ability is used; a meter reaches a value; a short rest; a
    long rest.
  - Effects: add or subtract a fixed amount or a dice roll; reset to the
    minimum or maximum; notify the DM with a message.
  - Targets: the same character's meter, a party meter, or every
    character's meter.
    Meters clamp to their range. One event's triggers run once; a trigger
    can't fire itself again in the same chain.
- **R6:** The DM turns each meter and ability on or off at any time.
  Players see the change live, without reloading. Turned-off mechanics are
  hidden from players and keep their values.
- **R7:** Only the DM changes meter values and edits mechanics. Players see
  their own character meters, party meters and their abilities. A player
  taps **Use** on an ability to send a request; the DM approves or
  declines it from the campaign page or the encounter screen. Approval
  applies the cost and runs the triggers; the player sees the outcome.
- **R8:** In an encounter, a character's available abilities show in the
  quick reference and action panel under their slot. An approved use
  spends that slot for the turn.
- **R9:** Every change to a meter value is logged with its cause (DM edit,
  ability, trigger or rest): character meters in the character's existing
  audit log, party meters in a new campaign log the DM can read.

### City of Stars migration

- **R10:** A migration recreates the Void for the City of Stars campaign as
  campaign mechanics (decision
  [0027](../decisions/0027-void-as-campaign-mechanics.md)):
  - Party meter **Void Alignment**, 0–10, with its current value.
  - Character meter **Will of the Void**, 0–5, with each character's
    current value and notes.
  - The ten **Powers of the Void** as abilities with their costs.
  - Triggers: using a power adds its cost to the user's Will; That's a
    Wrap adds 3 to every character's Will; Will reaching 5 notifies the DM
    ("loses control for 1 turn, then WIS check or Unconscious"); Void
    Alignment reaching 10 notifies the DM ("the Void encounter begins");
    long rest −1d6 Will; short rest −1d4 Will.
- **R11:** After the migration, no campaign shows Void UI unless its
  mechanics define it. `VoidPanel`, the Void gauge and the Will meter are
  replaced by the generic mechanics components. The old columns stay,
  unread, for one release (decision
  [0027](../decisions/0027-void-as-campaign-mechanics.md)).

### Currency

- **R12:** In campaign settings the DM picks the campaign's currency:
  **D&D coins** (the default: CP, SP, EP, GP, PP) or **custom**. A custom
  currency has a name, and one or more denominations, each with a name,
  symbol and value in the smallest denomination (e.g. Dollars: `$` = 100,
  `¢` = 1). Presets for common currencies (dollars and cents, credits)
  fill this in.
- **R13:** A custom currency has an exchange rate: how much one GP is
  worth. Every rules price (gear, armour, weapons, starting equipment
  money) shows in the campaign currency, rounded to its smallest
  denomination.
- **R14:** The sheet's money card shows the wallet in the campaign
  currency: D&D coins as one count per coin; a custom currency as one
  balance (`$1,234.56`). Adding or spending money takes an amount and a
  denomination in one step, with the new total previewed. With D&D coins,
  spending makes change from larger coins.
- **R15:** Character creation puts starting money in the wallet, converted
  to the campaign currency, instead of adding a "Gold Pieces" item.
- **R16:** A migration sets up money for existing data (decisions
  [0028](../decisions/0028-campaign-currency.md),
  [0029](../decisions/0029-city-of-stars-dollar-rate.md)):
  - City of Stars gets a custom **Dollars** currency (`$`, `¢`) at
    1 GP = $100. Each character's `currency_dollars` becomes their balance;
    "Gold Pieces" inventory items are converted at that rate and removed.
  - Every other campaign gets D&D coins. "Gold Pieces" inventory items
    move into the GP count and are removed.
  - `currency_dollars` stays, unread, for one release.

## In scope

- Migrations: mechanics tables (definitions, character values, party
  values, ability requests), campaign currency settings, character wallet;
  the City of Stars and currency backfills. All with RLS: DM writes,
  campaign members read.
- Realtime for meter values, availability and ability requests.
- `docs/references/campaign-mechanics.md` for the new module.

## Out of scope

- Formulas between meters (decision
  [0026](../decisions/0026-campaign-mechanics.md)); only the triggers in R5.
- Add-ons (stage 2) and sharing mechanics between campaigns.
- Dropping the old Void and `currency_dollars` columns (next stage).
- Currency exchange between campaigns, banks, or item prices the DM sets
  per item.

## Constraints

- Migrations are proven locally with `npm run db:reset` and the e2e seed,
  which gains a City of Stars-like campaign with Void values, notes and
  "Gold Pieces" items. Production needs the developer's go-ahead.
- The City of Stars campaign is found by its id in the migration, not by
  name.
- Players can't write meter values or mechanics, enforced by RLS, not only
  hidden in the UI.
- Phone first: the Mechanics page, request prompts and money card pass
  `verify:responsive` and `verify:android`.

## Open questions

Resolve with the developer; each answer becomes a decision record.

- [ ] Does "a player has their will breached by the Void" mean their Will
      reaching 5? R10 assumes yes (Will reaching 5 adds 1 to Void
      Alignment). If it's a separate event, the DM raises Alignment by hand.
- [ ] Are there other campaigns in production with a non-zero
      `currency_dollars`? R16 assumes no. If there are, they get a Dollars
      currency too.
- [ ] Can the DM use an ability on a character's behalf without a request
      (e.g. a power the DM narrates)? Recommended: yes, a **Use for…**
      action on the Mechanics page.
- [ ] Do requests expire? Recommended: they stay until answered and show
      as a badge on the campaign page.

## Test plan

| Req      | Test                                                                               | Layer     |
| -------- | ---------------------------------------------------------------------------------- | --------- |
| R5       | `triggers.test.ts`: each event and effect, clamping, dice range, no self-loop      | unit      |
| R1–R4    | `MechanicEditor.component.test.tsx`: create meter and ability, validation          | component |
| R6, R7   | `mechanics.db.test.ts`: player can't write values or definitions; DM can           | db        |
| R7, R8   | `campaign-mechanics.spec.ts`: player requests, DM approves, cost and slot spent    | e2e       |
| R9       | `triggers.test.ts`: every applied change carries its cause                         | unit      |
| R10, R16 | `migration-backfill.db.test.ts`: seeded Void, notes, dollars and gold carried over | db        |
| R11      | `campaign-mechanics.spec.ts`: a campaign without mechanics shows no Void UI        | e2e       |
| R12, R13 | `currency.test.ts`: denomination maths, GP conversion, rounding, making change     | unit      |
| R14      | `MoneyCard.component.test.tsx`: add and spend in each currency type                | component |
| R15      | `createCharacter.test.ts`: starting money lands in the wallet, no Gold Pieces item | unit      |

## Manual testing

1. On two devices, DM turns a power off: it disappears on the player's
   phone without a reload.
2. Player requests a Void power in an encounter on Android; DM approves on
   desktop; the player's Will and action slot update.
3. After the production migration, open three City of Stars characters and
   compare Will, notes and dollars with values noted before it.
