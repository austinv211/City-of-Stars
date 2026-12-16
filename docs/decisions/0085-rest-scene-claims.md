# 0085 — An add-on claims a rest's scene before core says who rested

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Crimson Thirst add-on](../plans/crimson-thirst-addon.md)

## Context

A vampire's long rest plays the coffin in place of their Wild Forms scene
(decision [0084](0084-coffin-rest-scene.md)). Each add-on wraps the same
portrait (decision 0058) and hears the rest through `onRest`, so both would
play, one over the other. Add-ons can't import each other.

## Options

- **Each add-on checks for the other's members.** Wild Forms would have to
  know about vampires: ruled out by decision 0030.
- **The outer portrait hides the inner one's scene.** Depends on which
  add-on wraps which, and the lid doesn't cover the whole portrait.
- **Core asks first.** A new optional hook, `claimsRestScene(ctx)`, answers
  whether the add-on plays its own scene for this rest. Core asks each
  add-on in turn and passes the first one that says yes to every `onRest`
  as `sceneBy` (an add-on id, or null).

## Decision

Core asks first.

- `useRest` asks `claimsRestScene` of each add-on, in order, before it
  calls `onRest`; the first `true` wins. A hook that fails counts as no.
- `onRest` gains `sceneBy: string | null`.
- Wild Forms sends its rest signal only when `sceneBy` is null or its own
  id.
- Crimson Thirst claims a long rest of a character who is a vampire, and
  on `onRest` with `sceneBy` its own sends a `coffin` campaign signal
  (decision [0068](0068-rest-signal.md)). Its portrait plays the coffin for
  that character on every screen showing them.

New optional fields: `CONTRACT_VERSION` stays 1.

## Consequences

Any later add-on with its own rest scene uses the same claim. No
migration; a forged signal can only play an animation.
