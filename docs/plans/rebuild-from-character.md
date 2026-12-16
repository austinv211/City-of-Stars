# Rebuild from an existing character

- **Branch:** `feature/rebuild-character` (stacked on `feature/character-creator`
  until PR #21 merges, then rebased onto `origin/master`)
- **Status:** Done: merged in #22, released in v0.11.0
- **Decisions:** [0011](../decisions/0011-rebuild-as-new-draft.md)

## User story

As a player whose character was made before the new creator (or who just
wants a do-over), I want to start character creation again from my
existing character, keeping who they are (name, pictures, story,
personality) but making every rules choice fresh, so I don't have to
retype and re-upload everything that makes them mine.

## Requirements

- **R1** — On their own character's sheet, a player can choose "Rebuild".
  It opens the creator with the original's name, portrait, full art,
  backstory, alignment, personality traits, ideals, bonds, flaws and
  feature notes carried over.
- **R2** — Species, class, background, ability scores and every choice
  start blank, as in a new creation.
- **R3** — Finishing creates a new level-1 character in the original's
  campaign, holding the carried fields. The creator's usual rule sets its
  status, so it's a draft while the original is active. The original is unchanged: its
  status, sheet and pictures.
- **R4** — Only the character's owner is offered "Rebuild".
- **R5** — The creator says it's a rebuild and that the original stays as
  it is. Name, backstory, alignment and portrait stay editable there;
  changing the portrait doesn't touch the original's.

## In scope

- The sheet's Rebuild entry point, the creator's rebuild mode, and
  writing the carried fields on creation.

## Out of scope

- Rebuilding at the original's level (the DM levels the draft afterwards
  with the existing level-up).
- Carrying inventory, currency, HP, conditions or resources.
- Retiring or deleting the original automatically; the player switches the
  active character as they do today.

## Constraints

- No schema change: every carried field already exists on `characters`.
- Phone and desktop layouts; tap targets ≥ 44px.
- Pictures are shared by URL (decision 0011), never copied or deleted.

## Open questions

All resolved; see decision 0011.

## Test plan

| Req    | Test                                                                                                                                 | Layer |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| R1, R2 | A character becomes a wizard start state with its flavor filled in and every rules field blank                                       | unit  |
| R3     | Creating from that state writes the carried fields and the original's campaign                                                       | unit  |
| R4     | The DM isn't offered Rebuild; another player's `?from=` link starts a fresh creator                                                  | e2e   |
| R1–R5  | player1 rebuilds the fixture Fighter as an Elf Wizard: a new level-1 draft with her name, story and pictures; the original unchanged | e2e   |

## Manual testing

1. Open one of your characters, choose Rebuild, and check the creator shows
   the name, backstory and portrait, with species and class blank.
2. Finish it; check the new draft has the personality fields on its sheet
   and the original is still active and unchanged.
3. As DM, open a player's character: no Rebuild.
