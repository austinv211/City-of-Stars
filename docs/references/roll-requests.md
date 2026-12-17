# Roll requests

The DM asks characters for a roll and players answer in the app (decision
0042; plan campaign-mechanics-and-currency, R20–R24).

## Where things are

| What                                       | Where                                                       |
| ------------------------------------------ | ----------------------------------------------------------- |
| Tables, RLS, the three functions           | `supabase/migrations/20261217000001_roll_requests.sql`      |
| Labels, outcome, the DM's skill list       | `src/frontend/core/lib/rollRequests.ts`                     |
| The request form's draft, from a notice    | `core/lib/rollRequestDraft.ts`                              |
| Calls (RPCs)                               | `core/lib/rollRequestsApi.ts`                               |
| Open requests, live                        | `core/hooks/useRollRequests.ts`                             |
| The DM's dialog, results, campaign section | `core/components/rolls/`                                    |
| Waiting rolls in the badge                 | `core/components/rolls/WaitingRolls.tsx`                    |
| Opening the pop-up from anywhere           | `core/lib/rollPopup.ts`                                     |
| The pop-up, and the banner for "Later"     | `features/characters/components/rolls/RollRequestPopup.tsx` |
| A character's modifiers off the sheet      | `features/characters/hooks/useCharacterChecks.ts`           |
| The modifier and table dice maths          | `features/characters/lib/rollAnswer.ts`                     |
| The prompt                                 | `features/characters/components/sheet/RollPrompt.tsx`       |

## Rules that must hold

- **Only the functions write.** `request_roll` (the campaign's DM),
  `answer_roll_request` (the character's owner, once, while open) and
  `close_roll_request` (DM). Authenticated users have select only.
- **A hidden DC never leaves the database.** It lives in
  `roll_request_dcs`, whose RLS shows it to the DM always and to an asked
  player only when `show_dc` is on. Don't add a `dc` column to
  `roll_requests`: RLS can't hide a column.
- **The answer is logged once, by the database.** `answer_roll_request`
  inserts the `dice_rolls` row with `context.kind = "roll_request"`,
  `requestId` and `method`, and links it as `roll_id`. An app roll calls
  `rollPool({ ..., record: false })` for the dice and the table broadcast,
  so the client doesn't log it a second time.
- **The modifier is the sheet's.** Answers are given in a pop-up on any
  page (decision 0091). `useCharacterChecks` loads the character and runs
  the sheet's own `characterChecks`, so `checkModifiers` folds in
  proficiency, effects and Wild Shape exactly as the sheet would. The
  database checks the face against the dice (1–20, or the custom dice's
  range) but trusts the modifier, as every app roll does.
- **A failure's effect is the database's** (decision 0081). A request
  may carry `on_fail` `{meter_id, value}`: when a target's total is under
  the DC, `answer_roll_request` sets that character meter for them, while
  it's on and applies to them. Or `{transformation: {kind: "polymorph",
form, hp}}` (decision 0092): the target becomes that Beast, with its HP
  as Temporary HP and no caster. `roll_request_check_effect` checks either
  when asked, `roll_request_apply_effect` applies it. It needs a DC.
  `request_key` is unique per
  campaign: asking again with a used key returns that request and sends
  nothing, so several DM screens send a turn's check once.

## Gotchas

- Players see a request only through a target on their own character
  (`owns_roll_target`, security definer, so the policy doesn't recurse).
  Realtime therefore tells a player about the target row, not the request
  row; `useRollRequests` reloads on either.
- `ROLL_SKILLS` in core duplicates the sheet's skill names, because core
  can't import a feature. `rollRequest.test.ts` fails if they drift.
- The DM's own characters are left out of "Everyone": the DM rolls for
  them at the table (walkthrough choice q5).
