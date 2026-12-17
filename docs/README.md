# Dokumentasi Proyek — Icon Draw Search

Dokumen ini menjadi titik masuk dokumentasi proyek **website galeri ikon open-source dengan fitur draw-to-search**.

## Entry Point untuk Agent
Sebelum bekerja/implementasi, agent harus mengikuti:
- [`../AGENTS.md`](../AGENTS.md) (aturan kerja utama untuk semua agent)
- [`../CLAUDE.md`](../CLAUDE.md) (pointer untuk Claude/agent yang membaca file ini)

## Sumber Utama
- **PRD:** [`../icon-draw-search-prd.md`](../icon-draw-search-prd.md) (v1.2 Disetujui, 2026-12-17)

## Dokumen
- [`implementation-plan.md`](./implementation-plan.md) — target implementasi, strategi, milestone, dan definisi selesai MVP.
- [`tech-stack-and-conventions.md`](./tech-stack-and-conventions.md) — **tech stack lengkap, struktur folder, dan aturan penulisan ketat** (acuan implementasi).
- [`technical-design.md`](./technical-design.md) — desain teknis awal: arsitektur, model data, pipeline matching, dan struktur proyek.
- [`additional-requirements.md`](./additional-requirements.md) — tempat mencatat requirement tambahan/perubahan scope setelah PRD (belum diimplementasikan sampai disepakati).

## Panduan per tugas

- [Keputusan D-001–D-013](decisions.md) — default aktif, tindak lanjut implementasi dan pemetaan 24 temuan audit.
- [Dataset dan lisensi](dataset-and-licensing.md) — pin sumber, verifikasi Lucide, notice dan pembaruan koleksi.
- [Algoritma matching](matching-algorithm.md) — normalisasi bersama, cosine dan eksperimen.
- [Pengujian dan benchmark](testing-and-benchmark.md) — kriteria prototipe dan evaluasi wajib sebelum rilis.
- [UX/UI](ux-ui-specification.md) — wireframe, mode pencarian, pointer, keyboard dan kegagalan.
- [Keamanan dan privasi](security-and-privacy.md) — batas data, validasi SVG dan pemeriksaan browser.
- [Deployment](deployment.md) — build bersih, caching, smoke test dan rollback.

## Status
- Fase saat ini: **M2 — pipeline data ikon, matching dasar, dan prototipe lokal selesai** (siap menuju integrasi UI penuh M3).
- Pipeline `icons:import`, `icons:index`, `icons:verify`, dan `icons:benchmark` tersedia untuk 2.199 ikon Lucide valid beserta notice ISC/MIT, indeks `shape-v1`, serta prototipe `/prototype`.
- Stack implementasi: **SvelteKit + Svelte 5 + TypeScript + pnpm (static)**.
- Requirement tambahan akan dicatat di `additional-requirements.md` sebelum masuk ke rencana implementasi.

## Cara Pakai Dokumen Ini
1. Baca PRD untuk konteks produk.
2. Gunakan `implementation-plan.md` untuk urutan kerja dan target.
3. Gunakan `tech-stack-and-conventions.md` untuk aturan teknis/coding (wajib saat implementasi).
4. Gunakan `technical-design.md` sebagai acuan arsitektur dan data flow.
5. Tambahkan perubahan/requirement baru ke `additional-requirements.md`, lalu perbarui plan/design/konvensi jika sudah disetujui.
