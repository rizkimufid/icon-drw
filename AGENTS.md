# AGENTS.md — Project Instructions (Icon Draw Search)

This file is the **entry point for any AI agent** working in this repository.
Before making changes, read the docs listed below and follow the project rules.

## Project Summary
Build a web app for an **open-source icon gallery with draw-to-search**:
- Users draw an icon shape on a canvas.
- The app suggests the most similar icons from a local icon collection.
- MVP matching runs **client-side only** (no user drawing upload).
- Project is at **M1 foundation**: static shell, typed contracts and quality tooling exist. Icon import and matching belong to M2; functional canvas/gallery to M3.

## Read This First (Required)
1. `docs/README.md` — docs index and current status
2. `icon-draw-search-prd.md` — product requirements (PRD)
3. `docs/implementation-plan.md` — targets, phases, milestones, DoD
4. `docs/tech-stack-and-conventions.md` — locked tech stack, folder structure, strict coding rules
5. `docs/technical-design.md` — architecture, data model, matching pipeline
6. `docs/additional-requirements.md` — new requirements / scope changes (must be updated first when new requirements appear)

For task-specific specs, follow the links in `docs/README.md`. Check `docs/decisions.md` for current defaults and pending decisions; proposals do not override requirements.

If there is a conflict:
- **New approved requirement** in `docs/additional-requirements.md` (Accepted) overrides older planning details.
- `docs/tech-stack-and-conventions.md` defines engineering rules/stack unless explicitly superseded.
- `icon-draw-search-prd.md` remains the product baseline.

## Current Locked Defaults (unless explicitly changed in docs)
- Stack: **SvelteKit + Svelte 5 + TypeScript + pnpm**
- Output: **static** (`@sveltejs/adapter-static`)
- Styling: **Tailwind CSS** + CSS tokens
- Matching: **client-side shape matching (Opsi A)**, local only, Web Worker when needed
- Initial icon set: **Lucide (ISC; retain MIT notices for listed Feather derivatives)** (Tabler optional later)
- MVP platform: **desktop-first + basic touch support**
- MVP dataset target: all valid Lucide icons; benchmark capacity at 5k and stress-test at 10k
- English UI; text filters candidates before shape ranking; undo last 30 actions including clear
- Node.js 24 LTS, Cloudflare Pages, MIT for application code; see AR-002–009 for release gates
- MVP excludes: backend/auth/upload, ML embedding runtime, dark mode, shareable URL (unless added as approved requirement)

## Working Rules for Agents
- **Do not guess requirements.** If a request is unclear, ask or record it in `docs/additional-requirements.md` as `Proposed`.
- **Document before/with scope changes.** Any new requirement must be added to `docs/additional-requirements.md` before implementation.
- **Keep docs in sync.** When implementation decisions change, update the relevant docs in the same work.
- **Follow the stack and conventions** in `docs/tech-stack-and-conventions.md`.
- **Protect MVP constraints:** no user drawing upload, no backend dependency for matching.
- **Respect icon licenses.** Only import icons with clear open-source licenses and keep attribution/license metadata.

## Expected Implementation Workflow
1. Confirm requirement status (PRD / accepted additional requirement).
2. Update docs if scope or decisions changed.
3. Implement in small, verifiable steps.
4. Run quality checks (`lint`, `check`, `test`, `build`) before finishing.
5. Update docs for any behavior/structure changes.

## Quality Gates (when code exists)
- `pnpm lint`
- `pnpm check` (svelte-check)
- `pnpm test`
- `pnpm build`

## Notes
- This repo may be used by different coding agents. `CLAUDE.md` also points here.
- Prefer simple, deterministic, testable solutions for MVP.
