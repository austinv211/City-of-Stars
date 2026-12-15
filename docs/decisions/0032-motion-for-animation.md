# 0032 — Motion and CSS for animation

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [addons-base](../plans/addons-base.md)

## Context

Add-ons call for striking transformation and rest scenes. The app has no
animation library, only CSS.

## Options

- **Motion + CSS:** the `motion` React library for sequences and layout
  transitions, CSS for simple loops.
- **Lottie:** richest visuals, but needs designer-made, royalty-free files
  and adds about 250 KB.
- **CSS only:** no dependency, simpler effects.

## Decision

Add `motion`. Sequences and shared transitions use it; simple loops stay in
CSS. Every scene is short, skippable, and replaced by an instant change
when the user prefers reduced motion. Art is royalty-free SVG or images
with licences kept beside them.

## Consequences

One new dependency, lazy-loaded with the add-ons that use it. A shared
transition kit lives in the add-on SDK.
