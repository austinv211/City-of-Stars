# 0046 — A rebuild keeps the character's money

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [campaign-mechanics-and-currency](../plans/campaign-mechanics-and-currency.md)

## Context

A rebuild (decision 0011) creates a new character from the creator. With
money in the campaign's currency (R15), the rebuild got fresh starting
gold, so a player could lose what they had earned, or gain by rebuilding.

## Options

- **Keep the wallet:** the rebuild starts with the original's money.
- **Fresh starting gold,** as for any new character.

## Decision

A rebuild starts with the original's wallet instead of the starting gold
from its equipment picks. Starting items still come from the picks. The
money is written through `set_money`, like any new character's.

## Consequences

- A rebuild changes the build, not the story.
- Decision 0011 leaves the original untouched as a draft, so it keeps its
  own copy of the money. Only the active character is played, and the
  player deletes the one they don't want, so this needs no special case.
