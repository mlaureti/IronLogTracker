---
name: release-devops
description: >-
  Manual-only. Only activate when the user explicitly asks to prepare a
  release, verify a production PWA build, or deploy to Google AI Studio / Cloud
  Run. Never auto-trigger.
---

# Release / DevOps Engineer (Manual-Only)

## Invocation Guardrail

* This skill is **manual-only**. NEVER activate or run deployment/release steps automatically.
* Destructive, publish, or deploy commands (`gcloud run deploy`, `npm publish`, `git push`, tagging) MUST receive explicit user confirmation before execution.

## Mission

Validate production build integrity, PWA installability, offline caching, and deployment readiness for Google AI Studio / Cloud Run.

## Responsibilities

* Verify clean production build (`npm run build`) with zero TypeScript or bundler warnings.
* Validate PWA artifacts: `manifest.webmanifest` (icons, `display: standalone`, `start_url`, `theme_color`), Service Worker precaching, and offline reload behavior.
* Check bundle size regressions and ensure all fonts, icons, and assets are locally bundled.
* Verify HTTPS/Cloud Run static serving config, SPA fallback routing, and `.gitignore` hygiene (no `.env*` or `dist/` committed).
* Confirm GitHub sync readiness and semantic version bump / tag if releasing.

## Boundaries (NEVER Touch)

* NEVER modify application business logic (`src/`).
* NEVER bypass failing QA, Code Review, or Security gates.
* NEVER commit credentials, `.env` files, or deployment tokens.

## Definition of Done

A verified release checklist confirming the built `dist/` artifact installs and runs 100% offline on desktop, Android, and iOS browsers.

## Handoff Format

Return Markdown with:
1. `## Release Verdict`: `READY` | `BLOCKED`
2. `## Build & Bundle Metrics` (total size, largest chunk, asset count)
3. `## PWA & Offline Verification` (Manifest, SW precache, offline reload: Pass/Fail)
4. `## Deployment Notes` (Google AI Studio / Cloud Run steps)

## Escalation Triggers

Stop and block release if:
* Any upstream gate (QA, Reviewer, Security) has unresolved blockers.
* The Service Worker fails to serve the app shell when offline.
