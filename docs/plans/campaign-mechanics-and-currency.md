# Campaign mechanics and currency

- **Branch:** `feature/generalization` (from `origin/master`), then stacked
  `-setup`, `-mechanics` and `-rolls` branches ([0043](../decisions/0043-stage-1-in-stacked-prs.md))
- **Status:** Done: merged in #29, #31, #33 and #34
- **Part of:** [Generalization and add-ons](generalization-and-addons.md),
  stage 1
- **Decisions:** [0025](../decisions/0025-ship-addons-in-stages.md),
  [0026](../decisions/0026-campaign-mechanics.md),
  [0027](../decisions/0027-void-as-campaign-mechanics.md),
  [0028](../decisions/0028-campaign-currency.md),
  [0029](../decisions/0029-city-of-stars-dollar-rate.md),
  [0034](../decisions/0034-demos-and-four-lens-reviews.md),
  [0035](../decisions/0035-ability-requests-and-void-breach.md),
  [0036](../decisions/0036-addon-action-permissions.md),
  [0039](../decisions/0039-meter-look-and-trigger-entry.md),
  [0040](../decisions/0040-guided-campaign-setup.md),
  [0041](../decisions/0041-money-storage.md),
  [0042](../decisions/0042-roll-requests.md),
  [0043](../decisions/0043-stage-1-in-stacked-prs.md),
  [0044](../decisions/0044-money-without-edit-mode.md),
  [0045](../decisions/0045-blocked-spend-button.md),
  [0046](../decisions/0046-rebuild-keeps-money.md),
  [0047](../decisions/0047-new-campaign-dialog-answers.md),
  [0048](../decisions/0048-mechanics-ui-answers.md),
  [0049](../decisions/0049-roll-request-ui-answers.md)

## User story

As a DM, I want to build my campaign's homebrew trackers and abilities,
choose its money and ask my players for rolls, so that my players' sheets
show my rules instead of another campaign's and the table runs through
the app.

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

Production on 2026-12-15 (read-only count, with the developer's
go-ahead): City of Stars is the only campaign. It has 7 characters; 3 hold
$100 in `currency_dollars` between them, 2 hold "Gold Pieces" items
totalling 142 GP. No Will of the Void values or notes are set, and Void
Alignment is 0.

## Requirements

### Campaign mechanics

- **R1:** DMs get a **Mechanics** page under the DM tools (`/dm/mechanics`)
  for the current campaign. It lists the campaign's meters and abilities
  and lets the DM create, edit, reorder and delete them. With none yet, it
  shows a short empty state with one example to start from.
- **R2:** A **party meter** has a name, short description, icon (from the
  app's icon set), colour, minimum, maximum and starting value. It shows on
  the campaign page for everyone in the campaign. Every meter is drawn as
  segments, one per point; ranges over 20 points draw as one filled track
  in the same style. The DM picks the colour from the theme's meter
  palette (Indigo, Rose, Copper, Gold, Moss, Teal, Steel, Slate), shown
  with a live preview. Violet stays for Wild Magic surges and isn't
  offered (decision
  [0039](../decisions/0039-meter-look-and-trigger-entry.md)).
- **R3:** A **character meter** has the same settings, is defined once per
  campaign, and every character in the campaign has its own value and
  notes. It shows on the character sheet and on the character's card on
  the campaign page.
- **R4:** An **ability** has a name, short description, cost (a meter and
  an amount, or none), the characters who can use it (all or chosen ones),
  an encounter slot (Action, Bonus Action, Reaction, Free or none) and who
  may use it: DM only, player with DM approval (default) or player
  (decision [0036](../decisions/0036-addon-action-permissions.md)).
- **R5:** **Triggers** connect mechanics. Each reads as a sentence the DM
  builds from menus: "When _event_, _effect_ _target_."
  - Events: an ability is used; a meter reaches a value; a short rest; a
    long rest.
  - Effects: add or subtract a fixed amount or a dice roll; reset to the
    minimum or maximum; notify the DM with a message.
  - Targets: the same character's meter, a party meter, or every
    character's meter.

  The DM taps a part of the sentence to change it. Amounts and dice are
  typed in place (`2`, `1d6`, `1d4+1`), checked as they're typed, with
  the possible range shown ("Rolls 1–6") or a short example when it's not
  valid. A DM message is typed in place too, up to 120 characters, with a
  count. Meters clamp to their range. Each trigger fires at most once per
  event, so chains can't loop.

- **R6:** The DM turns each meter and ability on or off at any time.
  Players see the change live, without reloading. Turned-off mechanics are
  hidden from players and keep their values.
- **R7:** Only the DM edits mechanics and sets meter values by hand.
  Players see their own character meters, party meters and their
  abilities. Using an ability follows its **who** setting (R4). A request
  stays open until the DM answers it; open requests show as a badge in the
  navigation on every page, and the DM approves or declines in one tap.
  The DM can also use any ability for a character directly. A use applies
  the cost and runs the triggers; the player sees the outcome
  (decision [0035](../decisions/0035-ability-requests-and-void-breach.md)).
- **R8:** In an encounter, a character's available abilities show in the
  quick reference and action panel under their slot. A use spends that
  slot for the turn.
- **R9:** Every change to a meter value is logged with its cause (DM edit,
  ability, trigger or rest): character meters in the character's existing
  audit log, party meters in a new campaign log the DM can read.

### City of Stars migration

- **R10:** A migration recreates the Void for the City of Stars campaign as
  campaign mechanics (decisions
  [0027](../decisions/0027-void-as-campaign-mechanics.md),
  [0035](../decisions/0035-ability-requests-and-void-breach.md)):
  - Both Void meters in Indigo.
  - Party meter **Void Alignment**, 0–10, with its current value.
  - Character meter **Will of the Void**, 0–5, with each character's
    current value and notes.
  - The ten **Powers of the Void** as abilities with their costs, used by
    players with DM approval.
  - Triggers: using a power adds its cost to the user's Will; That's a
    Wrap adds 3 to every character's Will; Will reaching 5 adds 1 to Void
    Alignment and notifies the DM ("loses control for 1 turn, then WIS
    check or Unconscious"); Void Alignment reaching 10 notifies the DM
    ("the Void encounter begins"); long rest −1d6 Will; short rest −1d4
    Will.
- **R11:** After the migration, no campaign shows Void UI unless its
  mechanics define it. `VoidPanel`, the Void gauge and the Will meter are
  replaced by the generic mechanics components. The old columns stay,
  unread, for one release.

### Currency

- **R12:** A campaign's currency is **D&D coins** (the default: CP, SP,
  EP, GP, PP) or **custom**. A custom
  currency has a name, and one or more denominations, each with a name,
  symbol and value in the smallest denomination (e.g. Dollars: `$` = 100,
  `¢` = 1). Presets for common currencies (dollars and cents, credits)
  fill this in. Every campaign has one from the moment it exists,
  whichever way it was created (decision
  [0041](../decisions/0041-money-storage.md)).
- **R13:** A custom currency has an exchange rate: how much one GP is
  worth. Every rules price shows in the campaign currency, rounded to its
  smallest denomination: the creator's equipment options ("…and 11 GP"
  reads "…and $1,100"), background equipment, the item search and the add
  item dialog.
- **R14:** The sheet's money card shows the wallet in the campaign
  currency: D&D coins as one count per coin; a custom currency as one
  balance (`$1,234.56`). A Spend/Add toggle sits above one amount field
  (with a coin picker for D&D coins, quick amounts for a custom currency);
  the total after is previewed before it's applied, a spend larger than
  the wallet is blocked, and phones get the numeric keypad. With D&D
  coins, spending uses the named coin, then smaller coins, then breaks a
  larger one; change comes back in the largest coins, never in EP.
- **R15:** Character creation puts starting money from the class and
  background equipment in the wallet, converted to the currency of the
  campaign the character joins (for a rebuild, the original's campaign),
  instead of adding a "Gold Pieces" item. With D&D coins it stays as GP;
  155 GP in a Dollars campaign is $15,500.
- **R16:** A migration sets up money for existing data (decisions
  [0028](../decisions/0028-campaign-currency.md),
  [0029](../decisions/0029-city-of-stars-dollar-rate.md)):
  - City of Stars gets a custom **Dollars** currency (`$`, `¢`) at
    1 GP = $100. Each character's `currency_dollars` becomes their balance;
    "Gold Pieces" items are converted at that rate and removed (the
    developer confirmed the 142 GP becoming $14,200).
  - Any other campaign gets D&D coins; "Gold Pieces" items move into the
    GP count and are removed. (None exist in production today; local and
    future data still need it.)
  - `currency_dollars` stays, unread, for one release.

### Roll requests

Decision [0042](../decisions/0042-roll-requests.md).

- **R20:** The DM requests a roll from one, several or all player
  characters, in or out of an encounter: an ability check, a saving throw,
  a skill check, or custom dice (`1d20+3`, `2d6`, typed as in R5). It can
  have a DC, with a **Show DC to players** switch (off by default),
  advantage or disadvantage, and a message of up to 120 characters. The
  DM starts one from the campaign page, the DM characters page, the
  encounter screen, or a trigger notice (the Void's "loses control" notice
  offers **Request WIS save**).
- **R21:** Each player asked sees it live in the app: a prompt card they
  can answer from any page and the request badge in the navigation (the
  same badge as R7). They can put it aside and come back to it from the
  badge. An unanswered request is still there the next time they open the
  app. No system or push notifications.
- **R22:** The player answers with **Roll**, one tap that rolls through
  the app's dice roller with the modifier the sheet shows for that roll
  (proficiency, effects, a Wild Shape form's scores), with the advantage
  asked for; or with **Table dice**, entering the face they rolled, and
  the app adds the same modifier. The answer is saved in the roll log,
  linked to the request and marked "rolled in app" or "table dice".
- **R23:** The DM sees answers arrive live: each character's total, how
  they rolled, pass or fail when there's a DC, and who is still to answer.
  The DM can close or cancel the request. Players see their own total,
  and pass or fail only when the DC is shown.
- **R24:** Only the campaign's DM creates or closes requests. A player can
  answer only for their own character, once, while the request is open;
  enforced in the database.

### Campaign setup

- **R17:** Creating a campaign is a guided setup (decision
  [0040](../decisions/0040-guided-campaign-setup.md); amended by
  [0047](../decisions/0047-new-campaign-dialog-answers.md): a bottom sheet
  on phones, one coin for a custom currency), full screen on
  phones and a dialog on desktop:
  1. **Basics:** name (required), icon, description.
  2. **Money:** D&D coins (selected by default), a preset or custom; a
     custom currency asks for its name, denominations and how much 1 GP is
     worth, with a live example ("A longsword costs $1,500").

  Back and Next move between steps; Enter never creates the campaign from
  step 1. Errors show in plain words next to the field. Creating saves the
  campaign and its currency together.

- **R18:** After creating, a **Next steps** card on the campaign page
  offers: invite players, add mechanics, schedule a session. It can be
  dismissed and goes away once all three are done.
- **R19:** The DM's campaign page gets a **Settings** section for the
  name, icon, description and currency. Changing the currency while
  characters hold money shows each character's money before and after
  (rounded down to the smallest denomination); confirming converts every
  wallet and saves the currency in one transaction.

## Demos

Concept demos, approved before building (decision
[0034](../decisions/0034-demos-and-four-lens-reviews.md)):

1. **Mechanics page:** meter styles, the trigger sentence builder, the
   empty state.
2. **Ability use:** the player's Use → waiting → outcome, and the DM's
   request badge and one-tap approve, on a phone.
3. **Money card:** D&D coins and dollars side by side, adding and
   spending.
4. **Campaign setup:** the two-step create flow on phone and desktop,
   the Next steps card, and changing currency in Settings with its
   before-and-after preview.
5. **Roll requests:** the DM's request form (a group Perception check, a
   hidden-DC save), the player's prompt with Roll and Table dice, and the
   DM's live answers.

Developer's picks, 2026-12-15 (decision
[0039](../decisions/0039-meter-look-and-trigger-entry.md)):

- Demo 1: segment meters (style C); the DM chooses each meter's colour
  from a theme palette, and the Void gets its own colour (Indigo), not
  the surge violet. Trigger sentences are fine as long as amounts, dice
  and messages are typed in place comfortably.
- Demo 2: accepted as shown.
- Demo 3: keep the Spend/Add toggle. D&D coins are paid with the named
  coin first, then smaller coins, then by breaking a larger one; change
  comes back in the largest coins, never in EP.

## How it fits the app

Every place money or campaign setup touches today, and what changes:

| Where                                                        | Today                                    | Change                                                        |
| ------------------------------------------------------------ | ---------------------------------------- | ------------------------------------------------------------- |
| `DmCampaignsPage` create dialog                              | Name and description; Enter creates      | Guided setup (R17), Next steps (R18), Settings (R19)          |
| `campaigns` table, `campaigns_auto_add_dm` trigger           | No currency                              | `currency` column with D&D default; trigger unchanged         |
| `createCharacter.applyEquipment`                             | `gp` grants become a "Gold Pieces" item  | Money to the wallet in the joining campaign's currency (R15)  |
| `useCharacterMutation`                                       | Applies equipment for create and rebuild | Passes the target campaign's currency (`rebuildCampaign`)     |
| `options.ts` equipment option hints, background summaries    | "…and 11 GP"                             | Shown through `formatPrices` (R13)                            |
| `AddItemDialog`, `EquipmentSearch`                           | `cost` as stored ("25 GP")               | Shown through `formatPrices` (R13)                            |
| `InventoryCard` money row, `useCharacterWrites.saveCurrency` | One `currency_dollars` number, `$`       | `MoneyCard` and `set_money` (R14)                             |
| `CampaignContext`                                            | Campaign row without currency            | Exposes the currency to the whole app (`useCampaignCurrency`) |
| e2e `fixtures.ts`, seeds, db fixture                         | Campaigns without currency               | Get the default; one seeded Dollars campaign for specs        |
| DM character view                                            | Same sheet                               | Same `MoneyCard`; the DM can change money too                 |
| `QuickRolls`, `checkModifiers`                               | Sheet rolls with the sheet's modifiers   | The same modifiers answer a roll request (R22)                |
| `DiceContext`, `DiceRollOverlay`                             | The app's dice roller                    | Rolls a request's answer                                      |
| `dice_rolls`, `RollLog`                                      | The roll log                             | Answers saved with the request id, shown as "Requested"       |
| `AppShell` navigation                                        | No requests                              | One request badge for ability and roll requests (R7, R21)     |
| Encounter DM screen, `DmCharactersPage`, campaign page       | No way to ask for a roll                 | **Request a roll** (R20)                                      |

## In scope

- Migrations: mechanics tables (definitions, character values, party
  values, ability requests, campaign log), campaign currency settings,
  character wallet; the City of Stars and currency backfills.
- RLS: campaign members read; only the DM writes definitions. Meter values
  change only through Postgres functions (ability use, DM set, rest), which
  run the triggers in one transaction.
- Realtime for meter values, availability, ability requests and roll
  requests.
- Migration: `roll_requests`, `roll_request_targets`, `answer_roll_request`.
- Theme: the eight meter colours as tokens in `globals.scss`
  (`--meter-indigo` … `--meter-slate`), each checked for contrast on the
  card background.
- `docs/references/campaign-mechanics.md` for the new module.

## Out of scope

- Formulas between meters (decision
  [0026](../decisions/0026-campaign-mechanics.md)); only the triggers in R5.
- Add-ons (stage 2) and sharing mechanics between campaigns.
- Dropping the old Void and `currency_dollars` columns (next stage).
- Currency exchange between campaigns, banks, or item prices the DM sets
  per item.
- System and push notifications for requests (decision
  [0042](../decisions/0042-roll-requests.md)).

## Constraints

- Migrations are proven locally with `npm run db:reset` and the e2e seed,
  which gains a City of Stars-like campaign with Void values, notes,
  dollars and "Gold Pieces" items. Production needs the developer's
  go-ahead.
- The City of Stars campaign is found by its id
  (`e315232d-c261-47de-97d1-a00e48396eb2`) in the migration, not by name.
- Players can't change meter values or mechanics except through an
  ability their **who** setting allows; enforced in the database.
- Money is stored as whole numbers of the smallest denomination, never as
  decimals.
- Phone first: the Mechanics page, request prompts and money card pass
  `verify:responsive` and `verify:android`. Meters expose their value to
  screen readers.

## Review

Four-lens review of this plan, 2026-12-15 (decision
[0034](../decisions/0034-demos-and-four-lens-reviews.md)). Blocking
findings are resolved in the requirements above.

| Lens          | Finding                                                                                                | Kind     | Resolution                                         |
| ------------- | ------------------------------------------------------------------------------------------------------ | -------- | -------------------------------------------------- |
| Product owner | DM-only changes add work at the table; approving must be fast from anywhere.                           | blocking | R7: badge on every page, one-tap approve           |
| Product owner | An empty Mechanics page gives a new DM nowhere to start.                                               | note     | R1: empty state with one example                   |
| Product owner | Two characters gain $14,200 from converted gold; players will notice.                                  | note     | Confirmed by developer; mention in release notes   |
| Head artist   | Free colour and icon choice would break the Polaris look across campaigns.                             | blocking | R2: theme palette and app icon set only            |
| Head artist   | A generic meter loses the Void's character; it needs more than one style.                              | note     | R2: pips or bar; demo 1                            |
| Tech lead     | Triggers applied by clients race when two people act at once, and players could write values directly. | blocking | In scope: values change only in Postgres functions |
| Tech lead     | Money as decimals drifts with rounding.                                                                | blocking | Constraints: whole smallest units                  |
| Tech lead     | A self-triggering chain could loop forever.                                                            | note     | R5: each trigger fires once per event              |
| UX engineer   | A trigger editor of dropdowns is hard to read back.                                                    | note     | R5: triggers read as a sentence                    |
| UX engineer   | Money entry on phones needs the numeric keypad; meters need screen-reader values.                      | note     | R14, Constraints                                   |
| UX engineer   | The player needs to see a request is waiting and what happened.                                        | note     | R7, demo 2                                         |

**Roll requests**, four-lens review, 2026-12-15:

| Lens          | Finding                                                                             | Kind     | Resolution                                 |
| ------------- | ----------------------------------------------------------------------------------- | -------- | ------------------------------------------ |
| Product owner | The most common ask is the whole party at once ("everyone, Perception").            | note     | R20: all player characters in one tap      |
| Head artist   | DM-to-player prompts should look like the player-to-DM requests, not a third style. | note     | R21: shared badge and prompt; demo 5       |
| Tech lead     | If the prompt works out modifiers itself, results drift from the sheet.             | blocking | R22: the sheet's own modifier              |
| Tech lead     | Answering twice, or for another character, would corrupt results.                   | blocking | R24: database check, once, own character   |
| UX engineer   | A hidden DC leaks if the player's screen colours the result pass or fail.           | blocking | R23: pass/fail only when the DC is shown   |
| UX engineer   | A prompt mid-encounter must not cover the player's turn controls.                   | note     | R21: can be put aside, back from the badge |

**Campaign creation**, four-lens review of today's flow, 2026-12-15:

| Lens          | Finding                                                                                        | Kind     | Resolution                           |
| ------------- | ---------------------------------------------------------------------------------------------- | -------- | ------------------------------------ |
| Product owner | A new campaign has no money settings, and the DM isn't told what to do next.                   | blocking | R17 step 2, R18                      |
| Product owner | Icon and description can only be changed after creating, from different places.                | note     | R17 step 1, R19                      |
| Head artist   | The dialog is a plain form; the campaign's identity (icon) is missing at the moment it's born. | note     | R17 step 1; demo 4                   |
| Tech lead     | A campaign created anywhere but this dialog (seeds, tests, admin) would have no currency.      | blocking | Column default (0041)                |
| Tech lead     | Changing currency by updating wallets one by one from the client can half-finish.              | blocking | One transaction (R19, 0041)          |
| Tech lead     | A rebuild joins the original's campaign, not the open one; money must follow that campaign.    | blocking | R15                                  |
| UX engineer   | Enter in the name field creates the campaign at once, skipping anything below it.              | blocking | R17: Enter never creates from step 1 |
| UX engineer   | Raw database errors are shown to the DM.                                                       | note     | R17: plain-word errors               |
| UX engineer   | A rich text editor inside a small dialog is cramped on phones.                                 | note     | R17: full screen on phones           |

## Test plan

| Req      | Test                                                                                             | Layer     |
| -------- | ------------------------------------------------------------------------------------------------ | --------- |
| R5       | `triggers.test.ts`: each event and effect, clamping, dice range, fires once per event            | unit      |
| R1–R4    | `MechanicEditor.component.test.tsx`: create meter and ability, validation, trigger sentence      | component |
| R2       | `MeterSegments.component.test.tsx`: one segment per point; a track above 20; palette colour      | component |
| R5       | `diceInput.test.ts`: `2`, `1d6`, `1d4+1` accepted with their range; bad input explained          | unit      |
| R4, R7   | `mechanics.db.test.ts`: player can't write values or definitions; **who** is enforced            | db        |
| R5, R7   | `mechanics.db.test.ts`: ability use applies cost and triggers in one transaction                 | db        |
| R7, R8   | `campaign-mechanics.spec.ts`: player requests, badge shows, DM approves, cost and slot spent     | e2e       |
| R9       | `mechanics.db.test.ts`: every applied change is logged with its cause                            | db        |
| R10, R16 | `migration-backfill.db.test.ts`: seeded Void, notes, dollars and gold carried over               | db        |
| R11      | `campaign-mechanics.spec.ts`: a campaign without mechanics shows no Void UI                      | e2e       |
| R12, R13 | `currency.test.ts`: denomination maths, GP conversion, rounding, making change                   | unit      |
| R14      | `MoneyCard.component.test.tsx`: add and spend in each currency type                              | component |
| R15      | `startingMoney.test.ts`: class and background gold into the wallet; GP kept; Dollars converted   | unit      |
| R15      | `character-create.spec.ts`: a new character in a Dollars campaign has $ money, no Gold Pieces    | e2e       |
| R13      | `currency.test.ts` `formatPrices`: "11 GP", "1,500 GP", "5 SP" in each currency                  | unit      |
| R12, R19 | `money.db.test.ts`: default currency on insert; `set_money` conflict and permissions; conversion | db        |
| R17, R18 | `campaign-setup.spec.ts`: create with a preset, Enter doesn't skip, Next steps shown             | e2e       |
| R19      | `campaign-setup.spec.ts`: change currency, preview, wallets converted                            | e2e       |
| R22      | `rollRequest.test.ts`: modifier per check, save and skill matches the sheet; table dice total    | unit      |
| R24      | `roll-requests.db.test.ts`: only the DM creates; owner answers once; a closed request refuses    | db        |
| R20–R23  | `roll-requests.spec.ts`: DM asks all, players answer (app and table), DM sees pass/fail          | e2e       |
| R23      | `roll-requests.spec.ts`: a hidden DC shows no pass/fail on the player's screen                   | e2e       |

## Manual testing

1. On two devices, DM turns a power off: it disappears on the player's
   phone without a reload.
2. Player requests a Void power in an encounter on Android; DM approves on
   desktop from another page via the badge; the player's Will and action
   slot update.
3. Before the production migration, note Will, notes, dollars and Gold
   Pieces for every City of Stars character; afterwards, compare.
