# 0011 — Rebuild as a new draft from the original's flavor

- **Status:** Accepted
- **Date:** 2026-12-11
- **Plan:** [rebuild-from-character](../plans/rebuild-from-character.md)

## Context

Players with characters made before the new creator, or who want a
do-over, have to retype their name and story and re-upload pictures to
start again. Decision 0006 already expects some to start over.

## Options

- **Original:** kept with the rebuild as a new draft; rebuilt in place
  (keeps its id and history, loses the old build); or the rebuild made
  active and the original set to backup.
- **Level:** the original's, by walking level-up in the same flow; or 1,
  with the DM levelling it afterwards.
- **Rules picks:** pre-selected from the original, or blank.

## Decision

- The original is never changed. The rebuild is a new character, created
  as a draft in the original's campaign; the existing active-character
  rule and "set active" apply as for any second character.
- It starts at level 1. The DM levels it with the existing level-up.
- Carried over: name, portrait URL, full art URL, backstory, alignment,
  personality traits, ideals, bonds, flaws, feature notes. Everything else,
  species, class and background included, starts blank.
- Pictures are shared by URL. Uploads always get a new file name and
  nothing deletes stored pictures, so changing either character's picture
  later leaves the other's alone.
- Only the owner is offered Rebuild, from their sheet. The creator opens
  at `/characters/new?from=<id>` and says it's a rebuild.

## Consequences

- Nothing a player has can be lost by trying a rebuild; abandoning the
  creator creates nothing.
- The player ends up with two characters until they delete one, as with
  any draft.
- A rebuilt level-5 character needs the DM to level it back up.
