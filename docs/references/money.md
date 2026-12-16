# Money

Campaign currency and character money (decisions 0028, 0029, 0039, 0040,
0041).

## Where things are

| What                                    | Where                                                           |
| --------------------------------------- | --------------------------------------------------------------- |
| All money maths (pure)                  | `src/frontend/core/lib/currency.ts`                             |
| Reading/writing money (Supabase)        | `src/frontend/core/lib/money.ts`                                |
| Open campaign's currency, `usePrices()` | `src/frontend/core/context/currency.ts` + `CurrencyContext.tsx` |
| A given campaign's currency (sheet)     | `src/frontend/core/hooks/useCampaignCurrency.ts`                |
| Starting gold → wallet                  | `features/characters/lib/startingMoney.ts`, `applyEquipment`    |
| The sheet's money card                  | `features/characters/components/sheet/MoneyCard.tsx`            |
| Columns, checks, functions              | `supabase/migrations/20261215000001_campaign_currency.sql`      |

## Rules that must hold

- **A wallet is whole counts per denomination id.** A decimal currency
  (Dollars) keeps one count in its smallest unit: `{"cent": 142750}` is
  $1,427.50. Never store fractions or display strings.
- **Money only changes through `set_money`** (owner or the campaign's DM)
  **or `change_campaign_currency`** (the campaign's creator). A trigger
  refuses any other signed-in write that changes `characters.money`; the
  service role (tests, seeds, backfills) is not limited.
- **`set_money` is compare-and-set.** Pass the wallet you showed as
  `expected`. If it changed meanwhile you get `40001`: reload and let the
  player try again. Never retry blindly with the new value.
- **Every campaign has a currency.** The column has a D&D-coins default and
  a `currency_is_valid` check, so inserts that don't mention it are fine.
- **Rules text stays in GP.** The ruleset is never rewritten; prices are
  converted at display with `usePrices()` / `formatPrices`. Anything new that
  shows a rules price (option names, hints, item costs) must go through it.
- **Starting gold is money, not an item.** `startingKit` splits `gp` out of
  the build's equipment; there is no "Gold Pieces" inventory item any more.

## Gotchas

- `formatPrices` leaves text exactly as the rules wrote it when the
  currency has D&D's coins (`usesDndCoins`), even if the DM renamed the
  currency, and even when it was loaded from the database (a different
  object from `DND_COINS`).
- Electrum is `noChange`: it can be spent and added but change is never
  given in it.
- Converting wallets rounds **down** to whole smallest units, so changing
  currency back and forth can lose fractions of a copper. The setup screen
  shows the before/after for this reason (R19).
- The SQL `money_of` / `money_value` must give the same answers as
  `walletOf` / `walletValue` in `currency.ts`; both are tested
  (`currency.test.ts`, `money.db.test.ts`).
- `characters.currency_dollars` is unread and goes away one release after
  stage 1 ships (R11).
