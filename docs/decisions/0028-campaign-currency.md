# 0028 — Campaign currency: D&D coins or a custom currency

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

The sheet stores one whole number, `currency_dollars`, shown as `$`, while
character creation adds starting coins as a "Gold Pieces" inventory item
and rules prices are in GP. Campaigns need their own money.

## Options

- **One balance per campaign currency:** simple, but loses the D&D habit
  of counting each coin.
- **D&D coins plus fully custom currencies:** D&D campaigns keep CP, SP,
  EP, GP and PP; custom ones define their own denominations (dollars and
  cents).

## Decision

D&D coins plus custom currencies, as the developer chose.

- A currency is a list of denominations, each with a name, symbol and
  value in the smallest one. D&D coins: CP 1, SP 10, EP 50, GP 100,
  PP 1000.
- D&D coins are counted per coin; spending makes change from larger coins.
  A custom currency is held as one balance in its smallest unit and shown
  formatted (`$1,234.56`).
- A custom currency has an exchange rate from GP; rules prices and
  starting money convert at it, rounded to the smallest unit.
- Starting money goes into the wallet, not the inventory. Existing "Gold
  Pieces" items migrate into the wallet.

## Consequences

The money card is rebuilt for both kinds. `currency_dollars` stays unread
for a release. Prices shown anywhere in the app go through one conversion
helper.
