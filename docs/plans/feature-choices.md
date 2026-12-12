# Feature choices on the sheet

- **Branch:** `feature/feature-choices` (from `origin/master`)
- **Status:** Agreed
- **Decisions:** [0015](../decisions/0015-feature-choices-in-the-row.md), [0016](../decisions/0016-any-pick-can-change.md), [0017](../decisions/0017-pinned-edit-bar.md), [0018](../decisions/0018-notes-only-on-custom-features.md), [0019](../decisions/0019-effect-grants.md)

## User story

As a player, I want every class feature, species trait and feat that offers
a choice to show that choice as a real selection on my sheet. Picking applies
whatever the 2024 rules say it gives, including ability scores and Hit
Points, so I never type "Fighting Style: Defense" into a notes box and then
fix the numbers by hand.

## Background

- The Features panel (`FeaturesPanel.tsx`) shows a free-text
  "choice / notes" box on every feature row. Nothing reads what's typed there.
- The rules engine already models almost every 2024 choice as a choice grant
  with options: Fighting Style, Weapon Mastery, Metamagic, Eldritch
  Invocations, Divine Order, Primal Order, Blessed Strikes, Elemental Fury,
  Hunter's Prey, Maneuvers, lineages and ancestries, ASI or feat, and every
  feat's own picks.
- Those choices only surface in the creator, the level-up wizard and the
  sheet's "Choices to make" prompt (decision 0006). The prompt never asks
  ability-score choices, because an existing sheet's scores already include
  them. So an ASI or half-feat picked from the sheet never raises a score.
- Each choice carries the name of what granted it and a label, which mostly
  match the feature row ("Fighter" / "Fighting Style"). Some don't, e.g.
  "Thieves' Cant extra language" belongs to the Thieves' Cant row.
- Edit mode is hard to finish. "Done Editing" is only at the top of the
  sheet, and the "Choices to make" picks need their own "Save choices"
  button. Nothing warns before leaving with unsaved picks. A forgotten edit
  lock blocks the DM for up to 30 minutes (`useEditLock`).
- Known content gaps against SRD 5.2.1: Human, Tiefling and Aasimar choose
  Small or Medium, and our content has no size grant for them. The full audit
  is R6.

## Requirements

- **R1:** A feature row whose feature offers a choice shows that choice as a
  selection: the options from the 2024 content, what each one gives, and the
  current picks. It has no free-text box.
- **R2:** Saving a pick stores it in the character's build and applies its
  grants through the existing sync: skills, expertise, proficiencies,
  languages, resistances, senses, speeds, spells, resources, and any feat it
  picks along with that feat's own choices.
- **R3:** Ability increases from a pick made on the sheet (ASI, half-feats,
  Epic Boons) are asked for and raise the stored scores. The cap is 20, or 30
  for Epic Boons. Max HP changes to match, including the retroactive
  Constitution change and Tough-style per-level HP. Increases already folded
  into a sheet are never asked for or applied twice.
- **R4:** Before saving, the row shows what the pick will change, e.g.
  "STR 16 → 18, max HP unchanged".
- **R5:** Every choice in the content belongs to exactly one feature row, or
  to a named group shown in the same panel (e.g. starting skills). A test
  fails if a choice has no home.
- **R6:** The content covers every build choice in SRD 5.2.1. An audit test
  lists each SRD class feature, species trait and feat whose text offers a
  choice. Each one maps to a content choice, or to an explicit "not a build
  choice" entry with a reason (e.g. Hunter's Prey can be swapped on a rest,
  but it's still a build choice). Gaps found are filled in the importer and
  content, including size for Human, Tiefling and Aasimar.
- **R7:** Features without a choice show no input. Custom features keep a
  notes field. Text already typed into the old box stays visible as a note,
  so nothing players wrote is lost.
- **R11:** Any pick can be changed from its row (decision 0016). Saving a
  change removes what only the old pick gave, adds what the new one gives,
  and reverses or applies the ability and HP changes. Hand-added rows are
  never removed.
- **R12:** Every option says what picking it does. Each option in the
  content has a summary in our own words, checked against SRD 5.2.1. The
  picker shows it with the concrete result for this character, e.g.
  "Resistance to Fire; Breath Weapon deals Fire damage" or "+1 STR (16 → 17)
  and proficiency in Strength saves". A content test fails on an option
  without a summary. Today 146 of 483 options have none: Maneuvers, Hunter's
  Prey, Defensive Tactics, Primal Companion, Elemental Affinity, Circle of the
  Land, Dragonborn ancestries, Resilient, and the spellcasting-ability picks.
- **R13:** Every effect of every option that changes a number or a list on
  the sheet is applied, not just described (decision 0019). An audit file
  (`docs/references/choice-effects.md`) lists each option's and feat's
  effects and marks each one as applied (and where), or as a table effect
  with no sheet number (e.g. Riposte). A test checks every option appears in
  it. Gaps found in the 2026-12-12 read-through:
  - casting ability for lineage, Magic Initiate, Fey-Touched, Shadow-Touched
    and Ritual Caster spells;
  - spell damage: Potent Spellcasting, Agonizing Blast (on the cantrip the
    player picks), Elemental Affinity;
  - checks: Thaumaturge and Magician (Wis to two skills, min +1);
  - weapons: Dueling, Thrown Weapon Fighting, Great Weapon Master (+PB on
    Heavy weapons);
  - initiative: Alert (+PB);
  - AC: Medium Armor Master (Dex cap 3);
  - speeds: Athlete and Panther (climb), Salmon (swim);
  - senses: Devil's Sight, Witch Sight, Telepathic;
  - Unarmed Strike: a live attack, with Unarmed Fighting and Tavern Brawler
    dice;
  - resources: Lucky and the Goliath ancestry (uses equal to PB);
  - size: Small or Medium for species that allow both (creation always
    wrote Medium).
- **R8:** People who can't edit the character see the picks read-only.
- **R10:** Finishing an edit doesn't depend on scrolling back up. While
  editing, a bar pinned to the screen (bottom on phones, top on desktop)
  shows what's unsaved and holds Save and Done Editing. Leaving the sheet
  with unsaved picks asks first. Done Editing with unsaved picks offers to
  save them or discard them.
- **R9:** Phone and desktop layouts: 44px targets, labelled controls, and
  one picker pattern shared with the creator and the "Choices to make"
  prompt.

## In scope

- A pinned edit bar and unsaved-change guards on the character sheet.
- Features panel selections, the link from choice to feature, and the sync
  of ability and HP changes.
- Content and importer fixes for the gaps the audit finds, with a new
  `dnd-2024` content migration proven locally.
- The prompt and the panel sharing one draft, so a pick made in either place
  shows in both.

## Out of scope

- Changes to the creator and level-up wizard beyond sharing components.
- Monsters, and the DM screens.
- Rewriting legacy free-text notes into structured picks.

## Constraints

- Production data: the content migration needs the developer's go-ahead to
  push. No writes to production from tests.
- Must work for legacy characters without a stored build. Their existing
  picks are inferred from the sheet, as the prompt already does.
- Decision 0006 still holds: fixed grants missing from the sheet are only
  added when the player says so.
- Lint ratchet: fix warnings in every touched file.

## Open questions

All resolved on 2026-12-12:

- [x] Pick inline in the feature row: [0015](../decisions/0015-feature-choices-in-the-row.md)
- [x] Any pick can be changed, and the old pick's grants and stat changes
      are undone: [0016](../decisions/0016-any-pick-can-change.md)
- [x] Picks collect into a draft saved from a pinned edit bar, with a
      preview: [0017](../decisions/0017-pinned-edit-bar.md)
- [x] The notes box stays on custom features only; old notes stay
      visible: [0018](../decisions/0018-notes-only-on-custom-features.md)

## Test plan

| Req        | Test                                                                                                                                                                                              | Layer          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| R1         | Fighter row "Fighting Style" renders the fighting-style feats as options                                                                                                                          | component      |
| R2         | Picking Elf "Elven Lineage: Wood Elf" plans speed 35 and the Druidcraft cantrip                                                                                                                   | unit           |
| R3         | Level 4 sheet picks ASI STR+2 → scores and HP deltas; a legacy feat is not re-asked                                                                                                               | unit           |
| R4         | Preview text for ASI and for Tough                                                                                                                                                                | unit           |
| R5         | Every content choice maps to a feature row or group                                                                                                                                               | unit (content) |
| R6         | SRD choice audit: each SRD choice-bearing feature maps to content or an exclusion                                                                                                                 | unit (content) |
| R11        | Swapping Fighting Style Defense → Archery removes Defense, adds Archery; swapping ASI STR → DEX moves the +2; swapping a feat removes its sub-grants; a grant still given by another source stays | unit           |
| R7         | Rows without choices have no input; a legacy note shows read-only                                                                                                                                 | component      |
| R8         | Viewer sees picks, no controls                                                                                                                                                                    | component      |
| R10        | Edit bar shows the unsaved count; Done Editing with unsaved picks asks first; leaving the route with unsaved picks asks first                                                                     | component      |
| R10        | Phone: the edit bar stays visible while scrolling to the Features panel                                                                                                                           | e2e (phone)    |
| R2, R3, R9 | Fighter level 4 picks Defense from the row and ASI STR on the sheet; AC and STR update                                                                                                            | e2e            |

## Manual testing

1. Open an existing (legacy) character in the installed app and check the
   picks already on the sheet show as selected and aren't re-asked.
2. On a phone, pick a Warlock invocation from the feature row and check the
   option text is readable and the save button is reachable.
