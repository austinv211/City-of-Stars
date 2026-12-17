# 0089 — A rest scene covers the portrait

- **Status:** Accepted
- **Date:** 2026-12-16
- **Plan:** [Sheet and add-on polish](../plans/sheet-addon-polish.md)

## Context

The developer: too much of the portrait shows behind the rest animation.
The Wild Forms veil is 97% opaque and fades in, so the initials or art read
through the emblem; the coffin lid is a narrow shape, so the portrait shows
on both sides.

## Options

Demo 5 compared them over a bright test portrait, at sheet and card size:

- **A · Painted scene** (the developer's pick): an opaque painted backdrop
  covers the portrait within the first tenth of the scene.
- **B · Iris**: the same scene opening as a circle from the centre; the
  portrait's edge shows while it opens and closes.

## Decision

A, for the Wild Forms rest scenes and the coffin.

- **Wild Forms:** the veil becomes a fully opaque painted backdrop. At night
  it's a deep indigo sky with a few stars; by day a dusk in the scene's hue.
  Both have a ground glow in the scene's hue and an inner vignette. It
  arrives in the first 9% of the scene (scaling 1.08 to 1) and leaves in the
  last 9%. The emblem is larger, rises from the ground with a soft halo
  behind it and a glow around it, and the particles stay.
- **Coffin** (second pass, after the developer saw the first cut off by
  the round frame): an opaque crimson velvet backdrop with faint diagonal
  folds arrives the same way. The whole coffin sits inside the frame, round
  or square: a six-sided silhouette (top 41-59%, shoulders 27-73% at 30%,
  foot 38-62% at 90%), drawn as one SVG with a brass rim, a mahogany panel
  with a faint grain and a light sheen, an inner brass moulding, brass studs
  at the corners and a brass-rimmed rose medallion in the upper third. It
  casts a shadow on the velvet. At sheet size two candles stand beside it,
  their flames flickering (transform only); cards leave out the candles and
  studs. The lid slides down, lands with a 1.5% bump, rests and lifts.
- **Reduced motion:** both draw still, fully covering, for 0.9 s (#50).
- No filter or blend is animated; glows are static gradients and a static
  drop shadow.

## Consequences

Nothing of the portrait shows while a scene holds, at any size.
