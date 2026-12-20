# Changelog

## [2.1.0] - 2026-12-20
- Added official Oryven logo `avatar_url` to all automatic and test Discord webhook payloads, with clean fallback when custom/LAN URLs are unreachable (fixes #1).
- Added full Italian (`it`) and English (`en`) localization to watch, rating, and test Discord embeds, with optional `language` and `avatarUrl` settings and unit tests.

## [2.0.0] - 2026-12-20
- Migrated Discord webhook storage from browser `localStorage` to Oryven's server-side DB secret config (`#162`).
- Added automatic server-side event delivery (`server/events.js`) for watched movies/episodes and ratings with retry/backoff.
- Added server-side test route (`POST /api/v1/p/oryven-plugin-discord/test`) and one-click migration from legacy `localStorage` webhooks.

## [1.2.0] - 2026-12-20
- Updated for Oryven Plugin SDK v0.2.0 with repository metadata and CHANGELOG.md.
