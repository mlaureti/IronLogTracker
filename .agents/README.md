# Agent Workflow Architecture

Multi-tool customization layout designed to pair with root `AGENTS.md` (**Vite + React + TypeScript + Tailwind CSS + Dexie.js + Zod**, pure client-side offline PWA).

## Structure Overview

* **`AGENTS.md`**: Always-on core rules, security invariants, and definition of done.
* **`.agents/skills/`**: On-demand procedural skills loaded progressively only when needed:
  * `architecture-planning` -- Pre-implementation planning, Dexie/Zod schema diffs, task breakdown.
  * `qa-testing` -- Vitest unit tests, Playwright E2E/offline tests, adversarial JSON import tests.
  * `code-review` -- Orchestrates an independent, read-only review pass in a fresh context.
  * `security-privacy` -- Proactive security guidance + dedicated read-only adversarial audit (`references/pwa-security-checklist.md`).
  * `ux-accessibility` -- Minimalist UI, WCAG 2.1 AA, keyboard nav, and mobile/iOS PWA ergonomics.
  * `documentation` -- `README.md`, `CHANGELOG.md`, and `docs/SCHEMA.md` updates.
  * `release-devops` -- Manual-only PWA production build and Google AI Studio / Cloud Run readiness.
* **`.agents/agents/`**: Thin, fresh-context, read-only subagent specifications:
  * `reviewer.md` -- General code & UX/A11y review pass (loads `code-review` and `ux-accessibility`).
  * `security-auditor.md` -- Separate adversarial security & privacy audit pass (loads `security-privacy` + checklist).
* **`.agents/hooks.json` & `.agents/hooks/safety-gate.mjs`**: Deterministic `PreToolUse` safety gate for `run_command` (prompts via `force_ask` on package installs/mutations, deploys, or destructive git commands). Enabled by default (`"enabled": true`) for Antigravity / Antigravity CLI; set `"enabled": false` in `.agents/hooks.json` to disable.

## Multi-Tool Compatibility

* **Antigravity / Antigravity CLI:** Automatically discovers root `AGENTS.md`, `.agents/skills/*/SKILL.md`, and `.agents/hooks.json`. For isolated reviews, `code-review` and `security-privacy` instruct the agent to spawn a fresh read-only subagent (`research` or `define_subagent` with `EnableWriteTools: false`) reading `.agents/agents/reviewer.md` or `.agents/agents/security-auditor.md`.
* **Agent Skills-Compatible Harnesses (e.g., Kangentic / Aperant / Backlog.md / Claude Code / OpenCode):** Share the exact same `.agents/skills/` and `.agents/agents/` files as a portable project convention.

## Precedence Rules

1. **Direct user prompt** wins on task specifics.
2. **Root `AGENTS.md`** always wins on security, secrets, and stack invariants (no backend server, no external runtime CDNs, offline-first).
3. **Skill / Subagent file** wins on specialized workflow steps, file boundaries, and handoff format.

## Recommended Pipelines

* **Lean (Solo / Small Feature):** `architecture-planning` -> implement per `AGENTS.md` -> `qa-testing` -> Deterministic Gate -> isolated `reviewer` + separate isolated `security-auditor` passes.
* **Full (Major Release):** `architecture-planning` -> implement per `AGENTS.md` -> `qa-testing` -> Deterministic Gate -> parallel isolated `reviewer` (with `ux-accessibility`) + isolated `security-auditor` -> `documentation` -> manual `release-devops`.

## Deterministic Gate (Run Before Review)

Do not invoke isolated Review or Security Auditor subagents until these pass locally:
```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```
