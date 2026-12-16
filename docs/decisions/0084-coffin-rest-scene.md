# 0084 — The coffin rest: the lid closes, on every long rest

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Crimson Thirst add-on](../plans/crimson-thirst-addon.md)

## Context

R10 asks for a coffin-closing scene when a vampire takes a long rest,
"added to the stage 3 rest scene options when both add-ons are on". Demo 4
showed three looks and asked how the scene sits with Wild Forms' rest
scenes (decision [0065](0065-rest-scenes.md)), whether it needs Wild Forms
at all, and what a short rest plays.

## Options

- **Look:** A the lid closes, B bats at dusk, C the candle goes out.
- **With Wild Forms:** the coffin replaces a vampire's long-rest scene, or
  it's a choice in the Wild Forms picker.
- **Without Wild Forms:** the coffin plays anyway, or not at all.
- **Short rests:** the usual scene (or none), or a shorter coffin.

## Decision

Chosen by the developer, all as recommended:

- **A, the lid closes.** Night falls over the portrait; a coffin lid with
  a crimson rose slides down, rests, and lifts. 3.2 s, like Wild Forms'
  long rest; a tap skips it; with reduced motion only the rose fades in
  and out (0.9 s). The live region says "Long rest, in the coffin."
- **It replaces** a vampire's long-rest scene when Wild Forms is on too.
  Nothing to set.
- **It plays with Crimson Thirst alone.** It's Crimson Thirst's own scene,
  not a Wild Forms option.
- **Short rests** play the Wild Forms scene if that add-on is on, and
  nothing otherwise.
- No icon set has a coffin, so the lid is a plain coffin shape. The rose is
  Lucide Lab's `flower-rose-single`, which adds `@lucide/lab`.

## Consequences

R10's "added to the rest scene options when both add-ons are on" no longer
holds: the coffin needs only Crimson Thirst. Two add-ons can now both want
a character's rest, so core has to choose one (decision
[0085](0085-rest-scene-claims.md)).
