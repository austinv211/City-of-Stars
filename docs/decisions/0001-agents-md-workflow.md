# 0001 — AGENTS.md workflow and docs layout

- **Status:** Accepted
- **Date:** 2026-12-10
- **Plan:** none (set up on `feature/agentic-standardization`)

## Context

CLAUDE.md mixed project facts, commands and module notes, and said nothing
about how an agent should work with the developer. Plans lived in a
gitignored `.plans/` folder, and decisions weren't recorded anywhere.

## Options

- **Keep one CLAUDE.md** — simple, but Claude-specific and keeps growing.
- **AGENTS.md for workflow, docs/ for knowledge** — tool-agnostic, each kind
  of knowledge has one home.

## Decision

- `AGENTS.md` holds only the workflow and guardrails. `CLAUDE.md` imports it
  with `@AGENTS.md`; no symlink, because Windows needs extra setup for those.
- `docs/plans/`, `docs/decisions/`, `docs/references/` and
  `docs/tech-stack.md` sit side by side under `docs/`, all tracked in git.
- One file per decision, numbered `NNNN-<slug>.md`.
- Campaign lore moves to `docs/campaign/`. `docs/rules/` (SRD source) and
  `docs/quality-baseline.json` stay where scripts and CI expect them.
- A checked-in `.githooks/pre-push` hook refuses pushes to master or main;
  `setup` enables it.

## Consequences

- Agents must keep plans and decisions current. The PR template links them.
- Knowledge added to CLAUDE.md or AGENTS.md that isn't workflow belongs in
  `docs/` instead.
- The pre-push hook only works once someone runs `setup` (or sets
  `core.hooksPath`). GitHub branch protection on master is still the real
  backstop.
