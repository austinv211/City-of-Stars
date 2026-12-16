# 0063 — Custom form kinds and the presets in the editor

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [Wild Forms add-on](../plans/wild-forms-addon.md)

## Context

Demo 3's editor let the DM make three kinds of custom form: an ordinary
Wild Shape form, an ultimate full form and an ultimate hybrid. A hybrid
needs its own limbs editor, because its numbers are worked out from the
character (decision [0061](0061-ultimate-and-hybrid-rules.md)). The demo
also listed the three ultimate presets (decision
[0059](0059-ultimate-presets.md)) with "edit a copy or hide".

## Options

- **Kinds:** all three; ordinary and ultimate full; ordinary only.
- **Presets:** hide and edit a copy; hide only; neither.

## Decision

Chosen by the developer:

- 3c2 builds **ordinary forms and ultimate full forms**. Both are a full
  stat block. Custom hybrids wait for a later PR; the giant spider preset
  stays the only hybrid.
- The editor lists the presets, and the DM can **hide** one from the
  campaign. A hidden preset isn't offered in the Ultimate forms panel and
  can't be unlocked. To change a preset, the DM makes a custom form that
  starts from its stat block; there's no "edit a copy" shortcut.

## Consequences

The editor has one stat block form for both kinds. A later hybrid editor
adds a third kind without changing stored forms.
