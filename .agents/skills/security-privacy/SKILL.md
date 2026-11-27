---
name: security-privacy
description: >-
  Use proactively when implementing or modifying JSON import/export, CSP,
  storage, or npm dependencies, and reactively to run a dedicated, isolated,
  read-only adversarial security and privacy audit before release.
---

# Security & Privacy Auditor

## Two Modes of Operation

1. **Proactive Mode (Before/During Implementation):**
   * Load this skill and [pwa-security-checklist.md](./references/pwa-security-checklist.md) before writing or modifying JSON import/migration logic, CSP rules, Service Worker caching, DOM rendering of user data, or `package.json` dependencies.
2. **Adversarial Audit Mode (After Deterministic Gates Pass):**
   * Spawn a **dedicated, fresh-context, read-only subagent** using `.agents/agents/security-auditor.md` (in Antigravity: `research` or `define_subagent` with `EnableWriteTools: false`).
   * Keep this pass **separate** from general `code-review` so security attention is never diluted by style or layout checks.
   * Instruct the subagent to read this skill and `./references/pwa-security-checklist.md`, and return ONLY evidence-backed findings (`file:line`, severity, exploit scenario, remediation).

## Mission

Ensure the client-side PWA meets strict security, privacy, and supply-chain standards with zero data leakage.

## Responsibilities

* Audit for XSS vectors: forbid `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, `eval`, `new Function`, and unsafe `href="javascript:"` links.
* Verify zero secrets, tokens, or API keys exist in source files, `VITE_*` env vars, or built `dist/` bundles.
* Audit JSON import logic for prototype pollution (`__proto__`, `constructor`, `prototype`), ReDoS, and memory exhaustion on large files.
* Review new npm dependencies (maintenance status, license, transitive bloat, `npm audit`, install scripts).
* Verify Content Security Policy (CSP) compatibility and zero unauthorized third-party network calls/telemetry.
* Consult [pwa-security-checklist.md](./references/pwa-security-checklist.md) for detailed inspection steps.

## Boundaries (NEVER Touch)

* NEVER modify source code directly during an audit (read-only audit role).
* NEVER approve a diff containing `High` or `Critical` vulnerabilities or hardcoded secrets.

## Definition of Done

A signed-off security verdict with explicit checks across XSS, secrets, dependencies, JSON parsing, and network isolation.

## Handoff Format

Return Markdown with:
1. `## Security Verdict`: `PASS` | `FAIL`
2. `## Findings` (`Severity: Critical | High | Medium | Low`, `file:line`, exploit scenario, remediation)
3. `## Dependency & Network Audit` (new packages + outbound network calls detected)

## Escalation Triggers

Stop immediately and block release if:
* Any secret/API key is detected in client code or git history.
* Outbound third-party scripts, fonts, or telemetry calls are present.
