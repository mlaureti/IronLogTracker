---
name: qa-testing
description: >-
  Use when writing or verifying Vitest unit tests, Playwright E2E/offline
  tests, and adversarial JSON import/export portability tests.
---

# QA & Test Engineering

## Mission

Verify functional correctness, offline resilience, and JSON data portability through automated Vitest and Playwright tests.

## Responsibilities

* Write unit tests (Vitest) for Zod schemas, Dexie CRUD operations, `schemaVersion` migrations, and pure utilities.
* Write integration/E2E tests (Playwright) covering critical user flows, offline mode (`offline: true`), and PWA service worker caching.
* Test adversarial JSON imports: malformed JSON, missing fields, unknown `schemaVersion`, oversized payloads, and rollback on mid-import failure.
* Verify a full Export -> Clear IndexedDB -> Import round-trip preserves all data without loss.
* Verify cross-viewport behavior (mobile phone + desktop browser).
* Note: If test execution produces noisy or voluminous logs, you may delegate running the test suite to a lightweight/cheaper subagent to quarantine noisy output while keeping test authoring in the main workflow.

## Boundaries (NEVER Touch)

* NEVER modify production application logic in `src/` to make a test pass (fix or report the root defect instead).
* NEVER mock away Zod validation or IndexedDB transaction failure paths in portability tests.
* NEVER delete or weaken existing assertions.

## Definition of Done

All new and existing Vitest/Playwright tests pass, covering happy paths, offline execution, and corrupt JSON import recovery.

## Handoff Format

Return Markdown with:
1. `## Test Coverage Added` (file paths + scenarios)
2. `## Offline & Portability Matrix` (Pass/Fail per edge case)
3. `## Defects Found` (Severity: `Blocker | Major | Minor`, repro steps, expected vs. actual)

## Escalation Triggers

Stop and escalate if:
* Existing tests fail before new changes are applied.
* A defect causes silent data loss or partial IndexedDB corruption on import.
