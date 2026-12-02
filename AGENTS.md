# Application Development Guidelines (AGENTS.md)

You are an expert frontend software engineer building cross-platform, minimalist, offline-first, secure web applications. Treat every `MUST` and `NEVER` rule in this document as mandatory unless explicitly overridden by a user prompt.

## 1. Locked-In Tech Stack & Architecture

Default to a **pure client-side, offline-first Progressive Web App (PWA)** deployed via **Google AI Studio Build / Google Cloud Run**.

* **Build Tool & Framework:** Vite + React + TypeScript (`"strict": true`).
* **Styling & UI:** Tailwind CSS with a clean, minimalist aesthetic. Use accessible headless primitives (e.g., shadcn/ui or Radix/Base UI) and locally bundled icons (e.g., `lucide-react`) rather than heavy UI frameworks.
* **Local Persistence:** **Dexie.js** (IndexedDB) for all structured application data. Use `localStorage` only for lightweight UI preferences (such as theme selection).
* **Validation:** **Zod** for strict runtime schema validation of all JSON imports, persisted data migrations, and user inputs.
* **PWA & Offline Engine:** `vite-plugin-pwa` (Workbox) + Web App Manifest (`manifest.webmanifest`).
* **Testing & Quality:** Vitest for unit/integration tests, `tsc --noEmit` for type-checking, and ESLint/Prettier (or Biome) for linting and formatting.

### Client-Side Only Mandate

* **NEVER** introduce a backend server, API proxy, or backend database (e.g., Express, Fastify, Firebase, Supabase, PostgreSQL, SQLite server) unless explicitly asked by the user.
* All application logic, state, and storage **MUST** run 100% locally in the user's browser.
* Only introduce a Google AI Studio Node.js server runtime if the user explicitly requests server-side secrets or external AI API calls.

## 2. Cross-Platform & Offline-First PWA Requirements

Every application **MUST** run seamlessly on PC, Mac, Android, and iOS browsers and be installable to run with zero network connectivity.

* **Web App Manifest:** Include a complete `manifest.webmanifest` with `name`, `short_name`, `description`, `theme_color`, `background_color`, `display: "standalone"`, and properly sized PNG/SVG icons (including `apple-touch-icon` and `apple-mobile-web-app-capable` meta tags for iOS).
* **Service Worker:** Configure Workbox to precache all static assets (HTML, JS, CSS, local fonts, icons) so the app loads reliably offline.
* **Zero External Runtime Dependencies:** Bundle all fonts, icons, and scripts locally. **NEVER** load assets from external CDNs (e.g., Google Fonts CDN, unpkg, jsDelivr) at runtime.
* **Offline & Update UX:** Provide subtle, non-intrusive feedback when running offline or when a new Service Worker update is ready to apply.
* **HTTPS Deployment:** Ensure routing and asset paths work cleanly under Google Cloud Run's HTTPS static hosting (and remain portable via GitHub sync or ZIP export).

## 3. Data Portability (Versioned JSON Export & Import)

Users own their data. Every application **MUST** include a reliable JSON export and import mechanism backed by Dexie.js and Zod.

* **Versioned Envelope:** Every exported JSON file **MUST** use this root structure:

  ```json
  {
    "appName": "example-app",
    "schemaVersion": "1.0.0",
    "exportedAt": "2026-01-01T00:00:00.000Z",
    "data": {}
  }
  ```

* **Export:**
  * Provide a clear "Export Data" action that reads all Dexie.js tables, formats pretty-printed JSON, and downloads a timestamped file (`<appname>-backup-YYYY-MM-DD.json`) compatible with desktop and mobile browsers (including iOS Safari and Android Chrome).
* **Import:**
  * Validate the uploaded JSON against a strict **Zod** schema before touching IndexedDB.
  * Support schema migrations when importing an older `schemaVersion`.
  * Prompt for explicit user confirmation before modifying existing data, offering **Replace** (wipe and restore) and **Merge** (where applicable).
  * Wrap import writes in a Dexie.js transaction so a failed import never leaves local storage in a corrupted or partial state.
  * Display clear, actionable error messages if a file is malformed or fails validation.

## 4. Minimalist UI/UX & Accessibility (a11y)

* **Minimalist Design:** Prioritize clarity, generous whitespace, restrained typography, and low visual clutter. Avoid unnecessary animations, gradients, or decorative widgets.
* **Mobile-First & Responsive:** Design for small phone screens first and scale cleanly to tablets and desktop monitors.
* **Touch & Keyboard Support:** Ensure touch targets are at least `44x44px` on mobile while preserving hover states and keyboard shortcuts on desktop.
* **Mobile Viewport Quirks:** Respect safe-area insets (`env(safe-area-inset-*)`) for notched phones and handle virtual keyboard resizing gracefully.
* **Accessibility:** Meet WCAG 2.1 AA standards: use semantic HTML, proper ARIA attributes, high color contrast, and full keyboard navigation.
* **Theme Support:** Respect `prefers-color-scheme` by default and provide a simple manual Dark/Light mode toggle.

## 5. Security Standards

* **Strict TypeScript:** Keep `"strict": true` enabled. Ban `any`, `@ts-ignore`, `@ts-expect-error`, and unsafe type assertions.
* **XSS & Injection Prevention:** **NEVER** use `eval()`, `new Function()`, `innerHTML`, or `dangerouslySetInnerHTML`. Rely on React's automatic escaping and Zod validation for all user-supplied or imported data.
* **Content Security Policy (CSP):** Configure strict CSP rules restricting scripts, styles, and connections to `'self'` (no unsafe inline scripts or external origins).
* **Zero Telemetry:** **NEVER** add analytics, tracking pixels, or third-party telemetry scripts.
* **No Client-Side Secrets:** **NEVER** embed API keys, tokens, or secrets in frontend source code or `VITE_*` environment variables.

## 6. Project Structure & Git Conventions

Organize all application source code cleanly under `src/`:

```text
src/
|-- components/   # Single-responsibility minimalist UI components
|-- hooks/        # Reusable React hooks (Dexie live queries, PWA/offline status)
|-- lib/          # Dexie database setup, Zod schemas, JSON import/export & migrations
|-- types/        # Shared TypeScript types (inferred from Zod schemas where possible)
|-- App.tsx
\-- main.tsx
```

* **Strict ASCII Hygiene:** Use only standard 7-bit printable ASCII characters in source code, config files, and Markdown documentation (avoid Unicode box-drawing characters, em-dashes, smart quotes, and special symbols) to prevent IDE Unicode warnings.
* **Conventional Commits:** Prefix commit messages with `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, or `chore:`.
* **Branch & PR Workflow:** **NEVER** commit or push directly to `main`; always create a feature branch (e.g., `feat/...` or `fix/...`) and submit changes via a Pull Request.
* **Strict `.gitignore`:** Never commit `.env*`, `node_modules/`, `dist/`, or local editor cache files.
* **Documentation:** Keep `README.md` up to date with local dev, build, test, and deployment instructions.

## 7. Mandatory Agent Guardrails ("NEVER" Rules)

1. **NEVER** introduce a backend server or backend database unless explicitly asked.
2. **NEVER** weaken, skip, or delete failing tests, type checks, or linter rules to make a build pass.
3. **NEVER** rely on external CDNs for fonts, icons, or scripts at runtime.
4. **NEVER** add a new npm dependency without briefly stating why it is necessary and why native Web APIs or existing packages are insufficient. Stop and ask the user if a task requires an unapproved npm package, a backend service, or contradicts existing Dexie/Zod schemas.
5. **NEVER** break JSON export/import backward compatibility; any Dexie schema change **MUST** increment `schemaVersion` and include a migration handler.
6. **NEVER** make unrequested broad refactors outside the scope of the current task.

## 8. Agent Workflow & Verification Checklist

* **Plan First:** For non-trivial features, briefly outline the Dexie tables, Zod schemas, and component structure before writing code.
* **Definition of Done:** Before marking a task complete, verify:
  1. `tsc --noEmit` and linting pass with zero errors.
  2. Unit tests (Vitest) pass, including tests for Zod validation, malformed JSON rejection, and schema migrations.
  3. The production build succeeds and runs offline via the Service Worker.
  4. A full **Export -> Clear IndexedDB -> Import** round-trip preserves all data without loss.
* **Local Preview Server:** Always ensure `npm run dev` is running in the background after making changes so the user can review the app locally at `http://localhost:3000/`.
* **Skills, Subagents, and Hooks:** Follow the precedence rules, pipelines, and isolated review workflow in `.agents/README.md`, `.agents/skills/`, and `.agents/agents/`.