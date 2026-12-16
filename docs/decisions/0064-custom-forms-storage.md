# 0064 — Where custom forms live and how core reads them

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [Wild Forms add-on](../plans/wild-forms-addon.md)

## Context

Custom forms (R4) are made by the DM, used by players, and must be read by
core: the sheet's numbers in a form come from `useFormBlocks`, and the Wild
Shape row lists the forms a Druid knows. Demo 3's tech lead note: core
can't read an add-on's stat blocks yet.

## Options

- **A new core table** for campaign forms: a migration, RLS and realtime,
  for data only Wild Forms uses.
- **`custom_monsters`**: the DM's encounter monsters. One walking speed,
  and forms would show in the encounter's monster library.
- **The add-on's campaign data** (`campaign_addons.data`): already DM
  written, member read and sent over realtime; no migration.

## Decision

- Wild Forms keeps `{ forms: CustomForm[], hidden: string[] }` in its
  campaign data. A custom form is a whole stat block keyed
  `custom:<uuid>`, with `from` (the SRD Beast it started from, or null),
  `kind` (`form` or `ultimate`, decision
  [0063](0063-custom-form-kinds.md)) and `granted` (character ids). Its
  block is saved whole, not as a list of changes from its Beast, so a later
  change to SRD content can't alter a form the DM already made.
- The add-on contract gains an optional `forms(data)` that returns those
  forms. Core collects them from the add-ons switched on:
  `useFormBlocks` resolves their keys, and the Wild Shape row adds the
  `form` kind granted to that character to the Druid's own picks. With the
  add-on off, none of them shows. Optional, so `CONTRACT_VERSION` stays 1.
- A granted `ultimate` form counts as unlocked for that Druid and is used
  like a preset, through the Ultimate form ability.
- The editor is Wild Forms' `campaignPanel` on the campaign page, for the
  DM. An ordinary form outside a granted Druid's Wild Shape limits (CR
  cap, flying before level 8) shows a warning and still saves; an
  ultimate form has no such limits.

## Consequences

No migration. Campaign data is one row, so two DMs saving at once keep
the last save; a campaign has one DM. A character left in a custom form
when the add-on is switched off shows the form's key until they return to
normal, which they still can.
