# AGENTS.md

How coding agents work in this repository. Repo facts and commands live in
[docs/tech-stack.md](docs/tech-stack.md); module notes live in
[docs/references/](docs/references/). This file is only the workflow and the
rules that never bend.

## Start here

1. Read `docs/tech-stack.md`.
2. Read the plan you're working from in `docs/plans/`, every decision it
   links in `docs/decisions/`, and any `docs/references/` file for the
   modules you'll touch.
3. If there's no plan yet, copy `docs/plans/_template.md` and fill it in
   with the developer before writing code.

## Production data

`.env` points at the **production** Supabase project. Real players' data
lives there.

- Never run migrations, seeds, `db:reset`, tests or any write against it.
- Anything that writes to a database runs against the local stack
  (`npm run e2e:up`, `.env.e2e`) and goes through `npm run guard`
  (`scripts/assert-not-production.mjs`). Never weaken or bypass the guard.
- Supabase MCP `apply_migration` / `execute_sql` and `dev.ps1 db-push` need
  the developer's explicit go-ahead for that specific change, every time.
  Read-only inspection (list tables, advisors, logs) is fine.
- New migrations go in `supabase/migrations/` and are proven locally with
  `npm run db:reset` first.
- Never commit secrets. `.env*` stays untracked; gitleaks runs in CI.

## The loop

### 1. Plan

Walk through the plan with the developer. It must have a user story,
numbered requirements (R1, R2…), in scope, out of scope and constraints.
Ask about every ambiguity. Don't guess and don't fill gaps silently.

### 2. Decide

Each question you resolve becomes a decision record in `docs/decisions/`
(copy `_template.md`, next free number). Decisions are the source of truth
for implementation: if the code and a decision disagree, the code is wrong
or the decision needs a new record that supersedes it. Link the decisions
from the plan, then commit the plan and decisions before any code.

### 3. Branch

Each plan names its branch. Start it from the latest master and track its
own remote branch, never master:

```sh
git fetch origin
git switch -c feature/<slug> --no-track origin/master
git push -u origin feature/<slug>
```

Never commit to or push master. The `.githooks/pre-push` hook refuses it
(`git config core.hooksPath .githooks`, done by `setup`).

### 4. Tests first

- Write tests for the requirements before implementing them. Run them and
  see them fail for the right reason, then pass after implementation.
- Each test names the requirement it protects (`R2: …` in the test name).
- A test must earn its place: it would catch a real regression in this
  feature. Skip tests of framework behaviour, trivial wiring, or anything
  existing tests already cover.
- Use the cheapest layer that proves the requirement: unit, then
  component, then db, then e2e.

### 5. Implement in small chunks

Work in small, coherent pieces and commit each one:

```
Short imperative subject, 60 chars max

One to three lines on why, if the subject doesn't say it.
```

Stay inside the plan's scope. Anything else you notice goes in the PR's
follow-ups, not in this branch.

### 6. Adversarial review

Review your own diff (`git diff origin/master...`) as a reviewer trying to
reject it. Check, in order:

1. **Lint**: `npx eslint <changed files>` is clean. Fix every warning in
   each file you touch, not just the ones you added, unless the fix would
   pull in work outside the plan (note those in the PR). Then lower the
   ratchet to the new total: the `--max-warnings` number in `package.json`'s
   `lint` script, and `eslint` in `docs/quality-baseline.json`
   (`npm run lint:report` measures it). The cap only ever goes down.
2. **Cognitive complexity**: no deeply nested branching or functions doing
   several jobs. Split them.
3. **Readability**: names say what things are; comments explain why, not
   what; no dead code.
4. **Duplication**: reuse existing helpers and components; `npm run dup`
   stays under its threshold.
5. **Componentization**: UI pieces and logic sit in the right module
   (`core` vs `features/<name>`), sized so each does one thing.
6. **Scope creep**: every change traces to a requirement or decision.
   Revert what doesn't.

Fix, commit, and review again until a pass finds nothing. Then run
`npm run quality`.

### 7. Verify end to end

- Start the local stack and run the Playwright specs that cover the change,
  plus `npm run verify:responsive` / `npm run verify:android` for UI work.
- Look at the screenshots. Passing checks aren't proof the screen looks
  right.
- Check every claim you'll make in the PR against something you actually
  ran or saw.
- Write manual test steps for what automation can't reach (Tauri-native
  behaviour, deep links, installed APKs, updates).

### 8. Pull request

Open a PR into master with `gh pr create`, filling in
`.github/pull_request_template.md`. The developer reviews, merges and
labels releases. Agents never merge, release or push tags.

## Where knowledge goes

| Kind                            | Location             |
| ------------------------------- | -------------------- |
| A choice made for a plan        | `docs/decisions/`    |
| How a module works, its gotchas | `docs/references/`   |
| Stack, commands, project facts  | `docs/tech-stack.md` |
| What we'll build next           | `docs/plans/`        |
| How agents work                 | `AGENTS.md`          |

When you set up a new module or subsystem, add a reference file for it in
the same PR.
