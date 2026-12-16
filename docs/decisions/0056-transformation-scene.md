# 0056 — Transformation scene: the leaf burst

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

R2 asks for a short, skippable scene when a character changes form. Demo 1
showed three treatments (morph, leaf burst, silhouette) on a sheet header
and an encounter card. The developer picked the leaf burst, then asked for
it to be made more robust; a frame-by-frame review found gaps in the
cover, a dark dip at the swap, clipped leaves and stray dust.

## Options

- **A: Morph** (scale and turn with one ring): plain, close to the shared
  Transform preset.
- **B: Leaf burst**: leaves swirl in, cover the portrait, then scatter.
- **C: Silhouette**: the portrait darkens, then the form fades up.

## Decision

B, as refined in the demo canvas:

- 18 leaves with a midrib (three greens and one gold) on the sheet, 7 at
  0.45 scale on a card. Each leaf's size, angle, spin, radii and start
  delay come from a fixed jitter, so every play is the same scene.
- CSS keyframes only. A replay switches between two identical animation
  names, so a press mid-scene restarts from the top. Skip, and the end of
  the scene, set the final state and clear the timers.
- The form's picture sits **under** the portrait; the portrait fades out
  (or back in) from 180 ms over 240 ms, while the leaves cover it, so the
  picture never dips to dark. The form settles from 1.08 scale.
- 1.1 s in all. With reduced motion (the OS setting) there are no leaves
  and the portrait fades in 150 ms.
- It plays on every screen that sees the change: when a character's
  transformation changes while its portrait is on screen. It never blocks
  input. A first render, or a page load, shows the end state.
- Screen readers hear "Now a Wolf" or "Back to normal" from a polite live
  region on the character sheet, the screen where a form is changed. Cards
  and the encounter play the scene silently, so one change isn't read out
  several times on one page.

## Consequences

The scene needs a seam where the app draws portraits (decision 0058).
Leaves are DOM elements: 18 is cheap, but the Android check (plan
constraints) must confirm it stays smooth.
