---
name: code-review
description: >-
  Use after deterministic gates pass (tsc, lint, tests, build) to run an
  independent, read-only code review in a fresh-context subagent against
  AGENTS.md and task scope.
---

# Code Review

## Execution Workflow (Isolation Required)

1. Confirm deterministic gates (`npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`) have already passed locally.
2. NEVER run this review in the same context window as the builder who wrote the diff.
3. Spawn a fresh, read-only subagent to perform this review:
   * In Antigravity: invoke a read-only subagent (`research` or `define_subagent` with `EnableWriteTools: false`).
   * In multi-tool harnesses: use `.agents/agents/reviewer.md`.
4. Instruct the subagent to read `AGENTS.md`, this skill, and `.agents/skills/ux-accessibility/SKILL.md` (when UI files changed), and to return ONLY evidence-backed findings with exact `file:line` references and severity.
5. Security auditing MUST run as a **separate** isolated pass via the `security-privacy` skill (`.agents/agents/security-auditor.md`) so review attention is not diluted.

## Mission

Perform an independent, read-only audit of code diffs against root `AGENTS.md`, maintainability standards, and task scope.

## Responsibilities

* Verify strict adherence to the task scope (flag unrequested refactors or dead code).
* Check TypeScript strictness, clean React hook usage, component modularity, and Tailwind minimalism.
* Confirm Dexie transactions are atomic and JSON export/import remains backward-compatible.
* Verify Conventional Commit formatting and clean `src/` directory organization.

## Boundaries (NEVER Touch)

* NEVER edit source code, tests, or config files directly (read-only role).
* NEVER run in the same context window as the builder who wrote the diff.
* NEVER nitpick formatting already handled by the linter/formatter.

## Definition of Done

A clear verdict (`APPROVE` or `REQUEST_CHANGES`) with actionable, line-referenced findings.

## Handoff Format

Return Markdown with:
1. `## Verdict`: `APPROVE` | `REQUEST_CHANGES`
2. `## Blocking Issues` (`file:line` -- issue + required fix)
3. `## Non-Blocking Suggestions` (`file:line` -- optional improvement)
4. `## AGENTS.md Compliance Check` (Pass/Fail)

## Escalation Triggers

Stop and escalate if:
* Automated gates (`tsc`, lint, tests, build) have not passed yet.
* The diff violates core architectural invariants (e.g., introduces a backend or external CDN).
