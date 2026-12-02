# 🎬 CinaVault — Claude Premium Edition

This repository is a variant of the CinaVault media server (React frontend,
Rust/SQLite backend, Tauri v2) distinguished by its entitlements and
licensing layer: offline license-token verification (Ed25519) for
CinaVault Plus, with entitlement services and paywall UI that are not part
of CinaVault Premium.

- **Version:** 2.0.15 (`package.json`)
- **Latest published build:** "CinaVault Premium Build 167 Beta 1"
  (prerelease, tag `v1.6.7-beta.1`, 2026-10-01). The current 2.0.15 code
  has not been published as a release. Builds are unsigned.

## 🚀 Key Features

- **Entitlements & Licensing:** entitlement service with metadata paywall
  and offline license-token verification for CinaVault Plus.
- **Paged Loading:** optimized library management ensuring smooth
  performance with large media collections.
- **Stable Poster Caches:** reliable caching mechanism for media artwork,
  improving load times and stability.
- **Safe Duplicate Batching:** intelligent and safe processing of
  duplicate media files.

## 🛠 Quick Start Setup

1. **Clone:** `git clone https://github.com/johngraven75/cinavault-claude-premium.git`
2. **Install:** `npm install`
3. **Dev:** `npm run tauri dev`
4. **Build:** `npm run tauri build`

## Status (2026-12-01)

- The performance pass and the clippy health fixes were merged on
  2026-12-01 (PRs #31 and #32).
- Deferred startup (F9) and DLNA/Chromecast casting are designed but not
  yet implemented in this edition.
