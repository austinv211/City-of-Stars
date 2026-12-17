# Download page, email confirmation and deep links

## Download page

`site/index.html` is the page to share with players. It reads
`api.github.com/repos/<repo>/releases` in the browser, recommends the file for
the visitor's OS and lists every older version. The file-name patterns in its
`PLATFORMS` list must match the asset names `release.yml` uploads. Prereleases
are left out.

## What's new page

`site/whats-new/` is a players' preview of what changed in a release, with
phone and desktop screenshots in `img/` and `img/d/` (from the PRs'
`pr-assets/*` branches). The download page links to it. Update its text and
dates when a release adds something players will notice.

## Email confirmation landing page

Sign-up passes `emailRedirectTo` (default
`https://austinv211.github.io/City-of-Stars/`, override with
`VITE_AUTH_LANDING_URL`), so confirmation links land on the static page in
`site/`, deployed by `.github/workflows/pages.yml`. One-time setup:

- GitHub repo Settings → Pages → Source: **GitHub Actions**.
- Supabase dashboard → Authentication → URL Configuration: set **Site URL**
  to that address and add it to **Redirect URLs**.

## Deep links

The page's "Open City of Stars" button is a `cityofstars://` link. The app
registers that scheme with `tauri-plugin-deep-link` (config in
`tauri.conf.json`), and `tauri-plugin-single-instance` hands it to a window
that's already open. `core/hooks/useDeepLinks.ts` reacts to it. A scheme
registers only for an installed build (or at runtime on Windows/Linux), so
`vite dev` in a browser never receives one.
