# 0041 — Money lives on the campaign and character rows

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

Decision 0028 settled what currencies look like; this settles how they're
stored and written so every path that makes a campaign or a character gets
a working wallet, and two devices can't lose each other's changes.

## Options

- **Separate tables** for currencies and wallets: normalised, but every
  campaign insert path (the app, seeds, tests, admin tools) must remember
  to add a row.
- **JSON columns with defaults** on `campaigns` and `characters`: any
  insert gets D&D coins and an empty wallet; reads come with rows the app
  already loads and already receives in realtime.

## Decision

- `campaigns.currency` (jsonb, not null, default D&D coins): kind
  (`coins` or `decimal`), name, value of 1 GP in the smallest unit, and
  the denominations (id, name, symbol, value in the smallest unit). A
  check constraint validates its shape.
- `characters.money` (jsonb, not null, default `{}`): a count per
  denomination id. A decimal currency keeps everything in its smallest
  unit (`{"cent": 142750}`).
- Money changes go through one function, `set_money(character, expected,
next)`: the owner or the campaign's DM, and only if the stored wallet
  still equals `expected`; otherwise it reports a conflict and the client
  reloads and retries.
- `change_campaign_currency(campaign, currency)` (campaign creator only)
  converts every wallet in the campaign and saves the currency in one
  transaction.
- Prices and starting money in the rules stay in GP. The app converts
  them for display (`formatPrices`) and when creating a character: money
  goes into the denomination worth exactly 1 GP when there is one,
  otherwise into the largest denominations first.
- The maths lives in one TypeScript module, `core/lib/currency.ts`; the
  database repeats only conversion, covered by db tests.

## Consequences

No new tables, and realtime needs no change. `currency_dollars` is no
longer read and is dropped a release later.
