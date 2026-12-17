# Tech Stack, Struktur Folder, dan Aturan Penulisan

> Status: Disetujui untuk MVP (2026-12-17)
> Berlaku untuk MVP kecuali ada requirement yang disetujui di `additional-requirements.md`.

M1 memakai SvelteKit 2.70.4, Svelte 5.61.1, Vite 7.3.8, TypeScript 5.9.3, Tailwind 4.3.5 dan Vitest 4.1.12. Versi exact lainnya ada di `package.json`. SvelteKit 3 tidak dipakai karena menghapus pola `svelte.config.js`. Folder implementasi dibuat saat ada modul nyata, bukan sebagai placeholder kosong. Skrip `icons:*` tetap target M2; M1 menyediakan `tooling:verify`. Formatting gate berlaku untuk kode/config; Markdown lama dan notice pihak ketiga dipertahankan.

Dokumen ini adalah acuan teknis utama untuk implementasi. Jika agent/developer mulai coding, ikuti dokumen ini.

## 1. Ringkasan Keputusan

### 1.1 Stack Inti (Locked Default)
- **Runtime dev/build:** Node.js 24 LTS
- **Package manager:** pnpm
- **Framework:** SvelteKit + Svelte 5 (runes) + TypeScript
- **Build/runtime tooling:** Vite (bawaan SvelteKit)
- **Output deploy:** Static site via `@sveltejs/adapter-static`
- **Styling:** Tailwind CSS + CSS token/variable
- **Matching MVP:** Client-side shape matching (Opsi A), lokal di browser
- **Worker:** Web Worker untuk matching/ranking saat dibutuhkan
- **Testing:** Vitest + Testing Library (Svelte) + jsdom (+ Playwright opsional)
- **Quality:** ESLint + Prettier + svelte-check + TypeScript strict

### 1.2 Prinsip Teknis
- **Performa nyata > klaim framework:** Svelte membantu, tetapi performa utama ditentukan oleh normalisasi, ukuran vektor, debounce, dan worker.
- **MVP sederhana & statis:** tanpa backend wajib, tanpa upload gambar user.
- **Deterministik:** pipeline normalisasi/matching harus menghasilkan output konsisten untuk input yang sama.
- **Mudah dites:** logic matching/normalisasi di modul TS murni, bukan tersembunyi di komponen UI.

## 2. Tech Stack Lengkap

### 2.1 Core App
- Node.js **24 LTS**
- pnpm (lockfile wajib di-commit)
- SvelteKit
- Svelte 5 (mode runes)
- TypeScript (strict)
- `@sveltejs/adapter-static` (prerender/static output)
- Vite

**Alasan memilih SvelteKit (bukan Vite+Svelte saja):** tetap bisa full static, tapi struktur route rapi jika nanti ada halaman tambahan (`/licenses`, dsb.) tanpa mengganti arsitektur.

### 2.2 Styling & UI
- Tailwind CSS
- `clsx` + `tailwind-merge` (helper `cn()`)
- CSS variables/tokens untuk warna, spacing, radius, shadow
- Font: system font stack (MVP)
- Ikon untuk UI chrome: SVG inline seperlunya (jangan campur dengan dataset ikon produk)

### 2.3 Canvas, Matching, dan Data Runtime
- Canvas 2D API (native)
- Pointer Events (mouse + touch dasar)
- Web Worker (Vite worker) untuk matching berat
- State lokal: Svelte 5 runes (`$state`, `$derived`, `$props`, `$effect`)
- Data runtime: JSON statis hasil generate (`icons.meta.json`, `icons.index.v*.json`, `manifest.json`)
- Penyimpanan lokal (hanya jika dibutuhkan nanti): `localStorage` (pasca-MVP / requirement tambahan)

### 2.4 Script Data / Precompute (Build-time)
- `tsx` untuk menjalankan script TypeScript
- `svgo` untuk optimasi/normalisasi SVG
- `@resvg/resvg-js` untuk rasterisasi SVG -> bitmap secara deterministik
- `zod` untuk validasi schema metadata/index saat generate (disarankan kuat)
- Typed arrays (`Uint8Array`, `Float32Array`) untuk representasi fitur

### 2.5 Quality Tooling (Wajib)
- ESLint (flat config)
- `typescript-eslint`
- `eslint-plugin-svelte`
- Prettier
- `prettier-plugin-svelte`
- `prettier-plugin-tailwindcss`
- `svelte-check`
- Vitest
- `@testing-library/svelte`
- `jsdom`
- Playwright (opsional, pasca-MVP / smoke E2E)
- Husky + lint-staged (disarankan)

### 2.6 Deploy / CI
- Static hosting: GitHub Pages (AR-011)
- CI (disarankan): GitHub Actions
- Pipeline CI minimum: `pnpm lint` + `pnpm check` + `pnpm test` + `pnpm build`

### 2.7 Sengaja Tidak Dipakai di MVP
- Backend/API/DB/auth
- Upload gambar user
- Model ML berat runtime (CLIP/ONNX)
- Library canvas berat (Fabric/Konva)
- State manager berat (Redux-like)
- SSR-dependent features (app targetnya static)

## 3. Struktur Folder (Ketat)

```text
icon-drw/
├── AGENTS.md
├── CLAUDE.md
├── icon-draw-search-prd.md
├── docs/
│   ├── README.md                    # indeks seluruh spesifikasi dan keputusan
│   ├── implementation-plan.md
│   ├── technical-design.md
│   ├── tech-stack-and-conventions.md
│   └── additional-requirements.md
│
├── scripts/                         # Build-time only (Node/TS), BUKAN runtime app
│   ├── import-icons.ts
│   ├── build-icon-index.ts
│   ├── verify-licenses.ts
│   └── lib/
│       ├── svg/
│       ├── raster/

│       └── schema/
│
├── static/
│   ├── favicon.svg
│   └── icons/                       # Aset SVG statis (generated/copied)
│       └── <set-name>/
│
├── src/
│   ├── routes/                      # SvelteKit routes (UI entry)
│   │   ├── +layout.ts               # prerender = true, ssr config sesuai kebutuhan static
│   │   ├── +layout.svelte
│   │   └── +page.svelte             # Halaman utama MVP
│   │
│   ├── lib/
│   │   ├── core/shape/              # TS murni: normalisasi, signature, cosine, parameter
│   │   ├── features/                # Domain features (UI + domain logic)
│   │   │   ├── canvas/
│   │   │   │   ├── components/      # CanvasBoard.svelte, CanvasToolbar.svelte
│   │   │   │   ├── lib/             # model stroke dan adaptor raster
│   │   │   │   ├── types.ts
│   │   │   │   └── index.ts         # Public API feature
│   │   │   ├── matching/
│   │   │   │   ├── lib/             # ranker dan matcher memakai core/shape
│   │   │   │   ├── worker/          # worker entry + message protocol
│   │   │   │   ├── types.ts
│   │   │   │   └── index.ts
│   │   │   ├── search/
│   │   │   │   ├── components/      # SearchBar.svelte, FilterBar.svelte
│   │   │   │   ├── lib/             # text filter/search
│   │   │   │   ├── types.ts
│   │   │   │   └── index.ts
│   │   │   └── icons/
│   │   │       ├── components/      # IconGrid.svelte, IconCard.svelte, IconDetail.svelte
│   │   │       ├── lib/             # metadata lookup, copy/download svg
│   │   │       ├── types.ts
│   │   │       └── index.ts
│   │   │
│   │   ├── shared/                  # Generic reusable (tanpa business logic domain)
│   │   │   ├── components/          # Button.svelte, Input.svelte, Modal.svelte
│   │   │   ├── lib/                 # cn, debounce, clamp, metrics, assert
│   │   │   ├── types/
│   │   │   └── styles/
│   │   │
│   │   ├── data/                    # Generated data (hasil scripts)
│   │   │   ├── icons.meta.json
│   │   │   ├── icons.index.v1.json
│   │   │   └── manifest.json
│   │   │
│   │   └── index.ts                 # optional barrel untuk export terbatas (jika perlu)
│   │
│   ├── app.css
│   ├── app.d.ts
│   └── app.html
│
├── tests/
│   ├── unit/
│   ├── components/
│   └── fixtures/
│
├── .editorconfig
├── .gitattributes
├── .gitignore
├── .prettierrc
├── eslint.config.js
├── package.json
├── pnpm-lock.yaml
├── svelte.config.js
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### 3.1 Aturan Struktur (Wajib)
- `src/lib/features/*` berisi domain logic + komponen fitur. `src/lib/shared/*` hanya util/UI generik.
- `scripts/` **tidak boleh** di-import oleh runtime `src/`.
- `src/lib/data/` dan `static/icons/` dihasilkan ulang dari pin sumber; jangan edit atau commit hasil generate. Lacak konfigurasi, generator, fixture dan notice sumber sesuai [alur build](deployment.md).
- `src/lib/core/shape/` dipakai oleh skrip, browser dan worker sesuai [spesifikasi](matching-algorithm.md). Gunakan impor relatif dalam core dan dari skrip Node; jangan tarik DOM, UI atau dependensi Node ke core.
- Setiap feature punya `index.ts` sebagai public API. Import antar-feature hanya lewat `index.ts`.
- Hindari "god file" dan folder `utils` tanpa konteks.
- Logic algoritma (normalisasi/skor/ranking) ditaruh di `.ts` murni agar mudah di-test.

## 4. Aturan Penulisan (Ketat)

### 4.1 TypeScript
- `strict: true` wajib.
- Aktifkan opsi ketat tambahan (minimal): `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`.
- **Dilarang `any`.** Gunakan `unknown` + narrowing.
- Hindari `as` (type assertion). Jika perlu di boundary (parse JSON), lakukan validasi (mis. Zod) lalu kembalikan tipe aman.
- Hindari non-null assertion `!` kecuali invariant benar-benar terbukti.
- Semua fungsi export/public punya tipe parameter dan return yang eksplisit.
- Gunakan union type/string literal untuk status/state yang terbatas.

### 4.2 Svelte 5 / Komponen
- Gunakan Svelte 5 runes secara konsisten (`$state`, `$derived`, `$props`, `$effect`).
- Gunakan `$derived` untuk nilai turunan; **jangan** pakai `$effect` untuk sekadar derive state.
- `$effect` hanya untuk side effect nyata (DOM/canvas sync, event listener, metrics logging terkontrol).
- Props harus bertipe eksplisit (`type Props = { ... }`).
- Satu komponen satu tanggung jawab; pecah komponen jika mulai kompleks.
- Jangan taruh logic matching berat di komponen; panggil modul `lib/` atau worker.

### 4.3 Naming & File Convention
- Komponen Svelte: `PascalCase.svelte` (contoh: `CanvasBoard.svelte`)
- Modul TS: `camelCase.ts` (contoh: `normalizeSignature.ts`)
- Tipe: `PascalCase` (contoh: `IconMeta`, `MatchResult`)
- Konstanta global: `UPPER_SNAKE_CASE` (contoh: `DEFAULT_TOP_N`)
- Boolean: prefix `is/has/can/should`
- Folder: `kebab-case` atau `lowercase` konsisten (pilih satu saat setup; rekomendasi `kebab-case` jika multi-kata)
- Hindari singkatan ambigu (`tmp2`, `data2`, `res`).

### 4.4 Imports & Dependency Rules
- Gunakan alias `$lib/*` untuk import internal.
- Urutan import: external → `$lib/...` → relative.
- `shared/` tidak boleh import dari `features/`.
- `features/` boleh import `shared/` dan `data/`.
- Antar-feature hanya lewat public API (`$lib/features/<name>` / `index.ts`).
- `scripts/` boleh pakai Node/dev deps, tapi tidak boleh import modul runtime UI.

### 4.5 State, Error Handling, dan Side Effects
- Single source of truth; hindari duplikasi state turunan.
- Semua async operation punya error handling eksplisit (load index, copy, download).
- Jangan silent catch.
- Guard clause untuk input invalid/kosong (canvas kosong tidak memicu matching).
- Debounce trigger matching (awal 150 ms; ukur terhadap anggaran AR-004).

### 4.6 Aturan Khusus Proyek (Canvas + Matching)
- Pipeline normalisasi ikon (build-time) dan input user (runtime) **harus sama** (fungsi/parameter sumber kebenaran tunggal).
- Setiap perubahan algoritma menaikkan `version` index (`shape-v1` -> `shape-v2`).
- Matching berjalan lokal; **dilarang** menambah request network yang mengirim data gambar user.
- Matching tidak boleh blocking interaksi menggambar.
- Gunakan Web Worker jika matching melewati budget performa.
- Ranking deterministik untuk input yang sama.
- UI menampilkan top-N (minimal 12 bila tersedia, default 20) dan tidak merender seluruh dataset.

### 4.7 Styling & Aksesibilitas
- Gunakan Tailwind untuk layout/utilities; pola berulang diekstrak ke komponen shared.
- Hindari inline style kecuali nilai dinamis yang benar-benar perlu (mis. ukuran pixel canvas).
- Semua kontrol interaktif punya label/`aria-label` yang jelas.
- Fokus keyboard harus terlihat.
- State empty/loading/no-result/error wajib ada.
- Kontras warna memadai; jangan bergantung pada warna saja.

### 4.8 Testing & Quality Gates
- Unit test wajib untuk: normalisasi signature, scoring/ranking, text filter, util kritikal.
- Minimal 1 test kontrak matcher/worker (input -> top-N deterministik). Ikuti [matriks QA](testing-and-benchmark.md) untuk uji paritas dan browser nyata.
- Sebelum merge/selesai: `pnpm lint`, `pnpm check`, `pnpm test`, `pnpm build` lulus.
- Jangan commit kode yang mematikan lint/test tanpa alasan terdokumentasi.

### 4.9 Git & Dokumentasi
- Commit kecil dan fokus (1 perubahan logis per commit).
- Disarankan Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
- Jangan commit secret/env pribadi.
- Jika ada requirement baru: catat dulu di `docs/additional-requirements.md`.
- Jika keputusan teknis berubah: update docs terkait (`implementation-plan.md`, `technical-design.md`, dan dokumen ini bila perlu).

## 5. Konfigurasi Proyek yang Direkomendasikan (Saat Setup)

### 5.1 Scripts `package.json` (minimum)
- `dev` — jalankan SvelteKit dev server
- `build` — build static site
- `preview` — preview build
- `lint` — ESLint
- `format` — Prettier write
- `format:check` — Prettier check
- `check` — `svelte-check`
- `test` — Vitest run
- `test:watch` — Vitest watch
- `icons:import` — import/normalize metadata ikon
- `icons:index` — generate index matching
- `icons:verify` — verifikasi lisensi/metadata/hasil generate

### 5.2 Standar Config
- Kunci patch Node 24, versi pnpm (`packageManager`) dan major Tailwind kompatibel dengan Vite saat setup. Catat versi dan cara menjalankan proyek di README.
- Alias `$lib` aktif (default SvelteKit)
- ESLint error untuk `any`, unused vars, hooks/runes misuse yang relevan, import/order issues
- Prettier sebagai formatter tunggal
- `.editorconfig` untuk indentasi/line ending konsisten

## 6. Definisi Kepatuhan (Untuk Agent/Developer)
Pekerjaan dianggap mengikuti standar proyek ini jika:
- Stack dan struktur folder sesuai dokumen ini (atau deviasi dicatat dan disetujui).
- Tidak ada pelanggaran MVP constraint (no backend/upload untuk matching).
- Kode lolos quality gates.
- Docs diperbarui saat ada perubahan requirement/arsitektur.
