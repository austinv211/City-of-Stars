# 0023 — Move to a data router for navigation blocking

- **Status:** Accepted
- **Date:** 2026-12-12
- **Plan:** [choices-follow-ups](../plans/choices-follow-ups.md)

## Context

Decision 0017's unsaved-picks guard is hand-rolled (beforeunload, link
capture, a history sentinel) because `BrowserRouter` has no `useBlocker`.

## Decision

Replace `BrowserRouter` with `createBrowserRouter` + `RouterProvider`, keep
every route and guard as is, and block leaving the sheet with
`useBlocker`. Remove the history sentinel and link capture; keep
beforeunload for closing the window.

## Consequences

Touches the app's routing root; every route is covered by the e2e suite.

The blocker only holds navigations inside the app's own history. Back from
a sheet that was the first page loaded (a pasted link, a reload) leaves
the document, which only the browser's beforeunload prompt can catch; the
old history sentinel covered that case. Players normally reach the sheet
in-app, so this is accepted.
