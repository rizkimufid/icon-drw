# Icon Draw Search

Web app galeri ikon open-source dengan fitur **draw-to-search** (gambar bentuk ikon, lalu dapatkan saran ikon yang mirip).

> Status: **pra-implementasi / documentation-first**.

## Untuk Agent / Kontributor

**Wajib baca sebelum bekerja:**
1. [`AGENTS.md`](./AGENTS.md) — entry point aturan kerja agent
2. [`docs/README.md`](./docs/README.md) — indeks dokumentasi
3. [`icon-draw-search-prd.md`](./icon-draw-search-prd.md) — PRD
4. [`docs/tech-stack-and-conventions.md`](./docs/tech-stack-and-conventions.md) — stack, struktur folder, aturan penulisan ketat

## Ringkasan MVP
- Gambar ikon di canvas, sistem menyarankan ikon paling mirip.
- Matching berjalan **lokal di browser** (tanpa upload gambar user).
- Stack rencana: **SvelteKit + Svelte 5 + TypeScript + pnpm (static)**.
- Koleksi awal: Lucide (MIT), target 3k–5k ikon.

## Dokumentasi
Lihat [`docs/README.md`](./docs/README.md).
