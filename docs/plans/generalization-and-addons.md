# Generalization and add-ons

- **Branch:** none of its own. Four branches, each with its own plan
  (below).
- **Status:** Done: all four stages merged (see each plan)
- **Decisions:** [0025](../decisions/0025-ship-addons-in-stages.md),
  [0030](../decisions/0030-addons-are-first-party-modules.md),
  [0034](../decisions/0034-demos-and-four-lens-reviews.md)

## User story

As a DM, I want the rules that are special to my campaign to be optional
mechanics and add-ons I can switch on, so that the app works for any
campaign and mine still gets its own flavour.

## Background

The app was built for one campaign, City of Stars. Its homebrew (the Void
meters and powers, money in dollars) is hard-coded and shows in every
campaign. This work turns that homebrew into campaign settings, then adds a
way to ship larger homebrew rule sets ("add-ons") that a DM switches on per
campaign.

## Stages

Each stage is its own plan, branch and PR, cut from `origin/master` after
the previous one merges. Each is released on its own (decision
[0025](../decisions/0025-ship-addons-in-stages.md)).

| #   | Plan                                                                  | Branch                         | What it delivers                                                                                                               |
| --- | --------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | [Campaign mechanics and currency](campaign-mechanics-and-currency.md) | `feature/generalization`       | DM-built meters, abilities and triggers; custom currency; guided campaign setup; DM roll requests; City of Stars moved onto it |
| 2   | [Add-on base](addons-base.md)                                         | `feature/addons-base`          | The add-on contract, registry and the DM's add-on gallery                                                                      |
| 3   | [Wild Forms add-on](wild-forms-addon.md)                              | `feature/wild-forms-addon`     | Transformation spectacle, form art, custom and ultimate forms, the evolution meter                                             |
| 4   | [Crimson Thirst add-on](crimson-thirst-addon.md)                      | `feature/crimson-thirst-addon` | Hunger, feeding, frenzy and vampire healing                                                                                    |

Stage 2 must merge before 3 and 4; 3 and 4 don't depend on each other.

## Principles

These hold for every stage. Each plan's requirements must respect them.

- **Rules as written stay in core.** Anything the 2024 rules define (Wild
  Shape, coins, conditions) works without an add-on. Add-ons and campaign
  mechanics only add homebrew and presentation.
- **Add-ons build on campaign mechanics.** An add-on is a bundle of meters,
  abilities and triggers plus optional code for UI and flows (decision
  [0030](../decisions/0030-addons-are-first-party-modules.md)).
- **Nothing breaks.** Existing campaigns and characters keep working
  through every release. Data moves by migration, never by hand.
- **Short words.** In-app text is brief and plain: a label, not a sentence;
  a sentence, not a paragraph.
- **Feels premium.** Transitions and animations are deliberate, quick and
  skippable; all respect reduced motion (decision
  [0032](../decisions/0032-motion-for-animation.md)).
- **Assets are free to ship.** Every image, icon, sound or animation is
  CC0 or royalty-free with a licence we keep in the repo.

## Demos and reviews

Decision [0034](../decisions/0034-demos-and-four-lens-reviews.md) adds two
steps to the AGENTS.md loop for every stage:

1. **Concept demos before building.** Any art, animation or new screen is
   first shown as a private, interactive preview page with its options
   side by side. The developer picks; the pick is recorded in the stage's
   plan. Only then is it built into the app. Each plan lists its demos.
2. **Four-lens reviews** at three points: the plan (before it's Agreed),
   each demo (before it's approved) and the PR (alongside the adversarial
   review). Each lists findings as blocking or note:
   - **Product owner:** serves the user story, worth its cost, nothing
     missing or extra.
   - **Head artist:** on brand, coherent art, colour, type and motion;
     every asset licensed.
   - **Tech lead:** correct, secure, maintainable, testable, fits the
     architecture.
   - **UX engineer:** clear, quick on a phone, accessible.

   Plan reviews live in each plan's **Review** section; PR reviews in the
   PR description.

The built version is shown in each PR with phone and desktop screenshots
and a short recording of any animation.

## Out of scope

- Rewriting existing systems (character sheet, encounter engine, ruleset
  content). New work plugs into them.
- Third-party or paid add-ons, and loading add-on code at runtime
  (decision [0030](../decisions/0030-addons-are-first-party-modules.md)).
- Turning the Void into an add-on: it stays as City of Stars' campaign
  mechanics.
