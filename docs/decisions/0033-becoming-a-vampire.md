# 0033 — DMs turn characters into vampires; players may start as one

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [vampire-addon](../plans/vampire-addon.md)

## Context

With the Vampire add-on on, the app needs to know which characters are
vampires.

## Options

- **The DM turns them** as a story event.
- **The player picks it** when creating a character.
- **Both.**

## Decision

Both. The DM can turn any character into a vampire or cure them at any
time. Players can choose to start as a vampire at character creation only
when the DM allows it in the add-on's settings (off by default).

## Consequences

The add-on needs a creation slot in the character creator, and a cure
that restores normal rests without deleting vampire history.
