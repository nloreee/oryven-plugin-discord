# Changelog

## [2.0.0] - 2026-12-20
- Migrated Discord webhook storage from browser `localStorage` to Oryven's server-side DB secret config (`#162`).
- Added automatic server-side event delivery (`server/events.js`) for watched movies/episodes and ratings with retry/backoff.
- Added server-side test route (`POST /api/v1/p/oryven-plugin-discord/test`) and one-click migration from legacy `localStorage` webhooks.

## [1.2.0] - 2026-12-20
- Updated for Oryven Plugin SDK v0.2.0 with repository metadata and CHANGELOG.md.
