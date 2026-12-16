# 0034 — Concept demos and four-lens reviews

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [generalization-and-addons](../plans/generalization-and-addons.md)

## Context

This work adds a lot of art, animation and new screens, and its quality
bar is "premium". Reviewing only finished PRs finds problems late, when
they're expensive to change, and the usual adversarial review is a code
review: it doesn't judge product value, art or interaction.

## Options

- **Demos:** a concept page before building, then the real build in the
  PR; an in-app demo route only; or PR screenshots only.
- **Reviews:** four lenses at plan, demo and PR; or the lenses at PR only.

## Decision

**Demos.** Before any art, animation or new screen is built into the app,
a concept demo is published as a private, interactive preview page the
developer opens on phone and desktop. It shows the options (art styles,
animation timing, layouts) side by side, with real copy. The developer
picks; the choice is recorded in the plan (or as a decision when it sets
a rule). The built version is then shown in the PR with phone and desktop
screenshots and a short recording of any animation.

**Reviews.** Plans, demos and PRs each get a review from four lenses:

| Lens          | Asks                                                                                    |
| ------------- | --------------------------------------------------------------------------------------- |
| Product owner | Does it serve the user story? Is it worth its cost? Is anything missing or unneeded?    |
| Head artist   | Is it on brand (Polaris)? Are art, colour, type and motion coherent and licensed?       |
| Tech lead     | Is it correct, secure (RLS), maintainable, testable and within the architecture?        |
| UX engineer   | Is it clear, quick on a phone, accessible (contrast, targets, reduced motion, readers)? |

Each review is a table of findings, each marked **blocking** or **note**.
Blocking findings are fixed (or turned into a decision) before the plan is
Agreed, the demo is approved, or the PR is opened. Plan reviews live in a
**Review** section of the plan; PR reviews go in the PR description.

## Consequences

More up-front work per stage, and a pause for the developer's pick before
building visual work. Art direction is settled before assets are made, so
fewer rebuilds. PRs for this work add a four-lens findings table to the
description.
