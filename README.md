<div align="center">

# Icon Draw Search

**Draw a shape, find matching open-source icons — 100% locally in your browser.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js 24 LTS](https://img.shields.io/badge/Node.js-24%20LTS-339933?logo=node.js&logoColor=white)](./.node-version)
[![SvelteKit + Svelte 5](https://img.shields.io/badge/SvelteKit-Svelte%205-ff3e00?logo=svelte&logoColor=white)](https://svelte.dev/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178c6?logo=typescript&logoColor=white)](./tsconfig.json)
[![Lucide Icons](https://img.shields.io/badge/Icons-2%2C199%20Lucide-0f172a)](./docs/dataset-and-licensing.md)
[![GitHub Stars](https://img.shields.io/github/stars/rizkimufid/icon-drw?style=social)](https://github.com/rizkimufid/icon-drw)

[Live App](https://rizkimufid.github.io/icon-drw/) · [Features](#features) · [Quick Start](#quick-start) · [How Matching Works](#how-matching-works) · [Deployment](#deployment) · [Contributing](./CONTRIBUTING.md) · [Docs Index](./docs/README.md)

</div>

---

## Overview

**Icon Draw Search** is a static, privacy-first web application for browsing and searching open-source SVG icons by sketching directly on a canvas. Instead of sending drawings to a remote server or running heavy ML models, all rasterization, feature extraction, and shape ranking run deterministically on your device inside a Web Worker.

## Features

- **Draw-to-Search in Browser (`shape-v3`)**: Sketch with mouse, touch, or stylus. A local Web Worker ranks candidate icons using multi-feature shape similarity (soft-HOG, rotational tolerance, Chamfer EDT, and normalized bitmap signatures).
- **Combined Text & Sketch Filtering**: Filter by name or tag (`Search icons`), icon set, or style — use text alone, sketch alone, or combine text filtering before shape ranking.
- **Responsive Mobile, Tablet & Desktop UI**: Sticky drawing workspace on tablet/desktop, collapsible sketch pad on mobile, 40–44 px touch targets, and bottom-sheet detail modal on narrow screens.
- **Light, Dark & System Theme**: Automatic OS theme sync with manual `Light` / `Dark` / `System` toggle, persisted locally without FOUC.
- **1-Click Copy & Save with Upstream Notices**: Copy clean, validated SVGs or download `<set>-<name>.svg` files with preserved upstream license comments.
- **History & Precision Controls**: Adjustable brush size (`1–12 px`) with live preview and stepper buttons, plus up to **30 undo actions** (including recovering from `Clear`).
- **Privacy by Design**: Zero drawing uploads, zero external API calls, zero telemetry or analytics.

## Tech Stack

| Layer | Choice |
| :--- | :--- |
| Framework | [SvelteKit](https://svelte.dev/) + Svelte 5 (Runes) + TypeScript (`strict`) |
| Build & Output | Vite + `@sveltejs/adapter-static` (full static prerendered output) |
| Styling | Tailwind CSS v4 + CSS custom properties (Light / Dark tokens) |
| Matching Runtime | Canvas 2D + Web Worker (`Float32Array` feature vectors) |
| Build-time Pipeline | `tsx`, `svgo`, `@resvg/resvg-js`, `zod` |
| Testing & Quality | Vitest, Testing Library (Svelte), ESLint, Prettier, `svelte-check` |

## Quick Start

### Prerequisites

- **Node.js 24 LTS** (pinned in [`.node-version`](./.node-version) — `24.24.0`)
- **pnpm 10** (`10.34.10`, declared in [`package.json`](./package.json))

### 1. Install dependencies

```sh
pnpm install --frozen-lockfile
```

### 2. Import icons & build the local shape index

Generated assets (`src/lib/data/` and `static/icons/`) are intentionally excluded from Git and built deterministically from pinned upstream commits in [`scripts/icon-sources.json`](./scripts/icon-sources.json). Both `pnpm dev` and `pnpm build` run `scripts/prepare-build.ts` automatically, or you can run the pipeline manually:

```sh
pnpm icons:import
pnpm icons:index
pnpm icons:verify
```

### 3. Start the development server

```sh
pnpm dev
```

Open the local URL printed by Vite.

## Scripts & Quality Gates

| Command | Purpose |
| :--- | :--- |
| `pnpm dev` | Prepare local dataset if needed and start Vite dev server |
| `pnpm icons:import` | Fetch pinned upstream icons, sanitize SVG, preserve license notices |
| `pnpm icons:index` | Precompute `shape-v3` index and manifest (`src/lib/data/`) |
| `pnpm icons:verify` | Verify generated metadata, index, and embedded SVG license notices |
| `pnpm icons:benchmark` | Benchmark matching latency and memory across 5k / 10k synthetic scale |
| `pnpm format:check` | Check Prettier + Tailwind class formatting |
| `pnpm lint` | Run ESLint across app, scripts, and tests |
| `pnpm check` | Run `svelte-kit sync`, `svelte-check`, and strict tools typecheck |
| `pnpm test` | Run Vitest unit and component test suite |
| `pnpm build` | Build static site into `build/` |
| `pnpm build:verify` | Verify static output chunks, routes, base path, and SVG notices |

## How Matching Works

```text
User Sketch (Canvas 2D) ──▶ normalizeRgba (128×128 alpha) ──▶ shape-v3 vector
                                                                     │
Text / Set / Style Filter ──▶ Candidate IDs ─────────────────────────▼
                                                        Web Worker Cosine + Chamfer
                                                                     │
                                                                     ▼
                                                          Top-20 Ranked Icons
```

- **Single Source of Truth**: Build-time SVG rasterization (`@resvg/resvg-js`) and runtime Canvas 2D drawings share the exact same normalization & feature pipeline in [`src/lib/core/shape/`](./src/lib/core/shape/).
- **Theme-Independent Parity**: Canvas strokes adapt visually to light/dark themes on screen while offscreen rasterization uses the alpha channel (`#000`), ensuring identical ranking scores across themes.

## Deployment

This project is deployed as a static site on **GitHub Pages** (`https://rizkimufid.github.io/icon-drw/`) via [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml).

- `kit.paths.base` reads `BASE_PATH` at build time (`/icon-drw` on GitHub Actions, empty for local development).
- See [`docs/deployment.md`](./docs/deployment.md) for setup, smoke test, and rollback instructions.

## Privacy & Security

- Drawings, undo history, and feature vectors stay strictly in memory and are cleared when the tab closes.
- Only theme preference (`light` / `dark` / `system`) is persisted in `localStorage`.
- Every imported SVG passes strict XML/geometry sanitization (disallowing scripts, `foreignObject`, `on*` handlers, external `href`, and `<style>`) before entering `static/icons/`.
- External links (upstream sources and GitHub) open only on user click with `rel="noopener noreferrer"` and `referrerpolicy="no-referrer"`.

See [`docs/security-and-privacy.md`](./docs/security-and-privacy.md) for the full checklist.

## Contributing

Contributions are welcome! Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before opening a pull request.

- If you use coding agents or plan scope changes, start at [`AGENTS.md`](./AGENTS.md) and [`docs/README.md`](./docs/README.md).
- Product and engineering specs live in [`docs/`](./docs/) (written in Indonesian per project convention, while app UI and public repo docs are in English).

## License & Icon Attribution

- **Application Code**: Released under the [MIT License](./LICENSE).
- **Icon Collection**: Imported icons retain their upstream open-source licenses (**Lucide** under ISC, plus MIT notices for listed Feather derivatives) inside both [`licenses/lucide.txt`](./licenses/lucide.txt) and embedded XML comments in every distributed SVG file.

---

<div align="center">
  Created by <a href="https://github.com/rizkimufid"><strong>@rizkimufid</strong></a> ·
  If you find <strong>Icon Draw Search</strong> useful, please consider giving it a
  <a href="https://github.com/rizkimufid/icon-drw"><strong>★ Star on GitHub</strong></a>!
</div>
