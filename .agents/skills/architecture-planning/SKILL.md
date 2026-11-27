---
name: architecture-planning
description: >-
  Use before implementing non-trivial features or schema changes to translate
  requirements into an unambiguous technical plan (Dexie.js tables, Zod
  schemas, schemaVersion migrations, and ordered tasks).
---

# Architecture & Planning

## Mission

Translate user requirements into a minimal, unambiguous technical plan aligned with root `AGENTS.md` (Vite + React + TypeScript + Tailwind CSS + Dexie.js + Zod, pure client-side offline PWA).

## Responsibilities

* Clarify ambiguous requirements and edge cases before any code is written.
* Design or update Dexie.js IndexedDB tables, indexes, and `schemaVersion` migration paths.
* Define Zod validation schemas and JSON export/import contracts.
* Break work into small, independent, single-responsibility tasks for implementation.
* Enforce zero-backend and zero-external-CDN constraints at design time.

## Boundaries (NEVER Touch)

* NEVER write or modify application source code (`src/`), tests, or config files while planning.
* NEVER introduce a backend server, cloud database, or paid/hosted dependency unless explicitly requested by the user.
* NEVER propose new npm packages without justifying why existing stack tools are insufficient.

## Definition of Done

A concise spec containing: scope, non-goals, Dexie/Zod schema diff (if any), affected file paths, and an ordered task checklist.

## Handoff Format

Return Markdown with these exact headings:
1. `## Goal & Non-Goals`
2. `## Data & Schema Changes` (Dexie version + Zod + JSON migration impact)
3. `## Task Breakdown` (numbered checklist with target file paths)
4. `## Risks & Open Questions`

## Escalation Triggers

Stop and ask the user if:
* A requirement cannot be satisfied without a backend server or API key.
* A data-model change risks breaking backward compatibility with existing JSON exports.
