# Rencana Implementasi (MVP)

> Dasar: [`../icon-draw-search-prd.md`](../icon-draw-search-prd.md)  
> Status: Draft pra-implementasi (2026-12-17)

## 1. Tujuan Dokumen
Menetapkan **target** dan **strategi implementasi** MVP agar pengembangan bisa dimulai dengan scope yang jelas, terukur, dan mudah disesuaikan ketika ada requirement tambahan.

## 2. Ringkasan Scope MVP (Patokan)
Fitur wajib MVP (mengacu PRD §6.1, §17):
- Galeri ikon open-source (1–2 set) dengan metadata + lisensi.
- Kanvas gambar (mouse + touch dasar) dengan clear, undo, ukuran kuas.
- Draw-to-search berbasis kemiripan bentuk, berjalan **lokal di browser** (tanpa upload gambar).
- Hasil mirip minimal 12 ikon, update near real-time (debounce).
- Pencarian teks (nama/tag) sebagai fallback + filter dasar (set ikon).
- Aksi ikon: preview/detail, copy SVG, download SVG.
- Halaman/section lisensi & atribusi.

Di luar scope MVP: generasi ikon AI, editor vektor penuh, akun/sinkronisasi cloud.

## 3. Target Implementasi

### 3.1 Target Produk
- **T1. Alur end-to-end berjalan:** gambar di kanvas → hasil mirip muncul → pilih ikon → copy/download SVG.
- **T2. Koleksi awal siap pakai:** 1–2 set ikon open-source, target awal **3.000–5.000 ikon** (rentang aman untuk MVP; bisa dievaluasi naik ke 10k jika performa aman).
- **T3. Transparansi lisensi:** setiap ikon menampilkan sumber/lisensi; tersedia halaman/section “Licenses & Attribution”.
- **T4. Fallback pencarian tersedia:** pencarian teks (nama/tag) dan filter set dapat digunakan saat hasil gambar kurang tepat.

### 3.2 Target UX & Performa (Terukur)
- **P1. Respons matching:** hasil diperbarui < **300 ms (p50)** setelah user berhenti menggambar pada dataset MVP (desktop umum).
- **P2. Kanvas responsif:** tidak ada lag nyata saat menggambar; komputasi matching di-debounce dan dipindah ke Web Worker bila perlu.
- **P3. Relevansi praktis:** untuk bentuk umum (home, search, user, settings, arrow, heart, plus, close, menu, file/folder) ikon yang diharapkan muncul di **top 12** pada mayoritas uji manual.
- **P4. State UI jelas:** empty state, loading/proses halus, no-result, dan error state tidak memutus interaksi.

### 3.3 Target Teknis & Kualitas
- **K1. Client-side only untuk matching MVP:** tidak ada upload gambar user ke server.
- **K2. Pipeline deterministik & versiable:** data precompute menyertakan `version` untuk invalidasi saat algoritma berubah.
- **K3. Mudah dimigrasi ke Opsi B (embedding):** UI dan kontrak data dipisah dari algoritma matching (strategy/interface).
- **K4. Kompatibilitas:** Chrome/Edge/Firefox/Safari terbaru (desktop prioritas, touch dasar).
- **K5. Aksesibilitas minimum:** kontrol clear/undo/brush dapat diakses keyboard, label jelas, kontras memadai.
- **K6. Deploy statis:** build dapat di-host sebagai static site (tanpa backend wajib).

## 4. Strategi Implementasi

### 4.1 Prinsip
- **Mulai dari Opsi A (shape matching sederhana)** untuk validasi UX cepat (PRD §10.1).
- **Data pipeline dulu, lalu UI:** kualitas matching bergantung pada normalisasi yang konsisten.
- **Pemisahan layer:** `icon data` (metadata) ↔ `matching engine` ↔ `UI`.
- **Ukur sejak awal:** catat waktu matching (p50/p95) dan ukuran index.
- **Siap berubah:** requirement tambahan dicatat di addendum lalu di-*triage* sebelum masuk scope.

### 4.2 Fase Kerja

#### Fase 0 — Keputusan & Setup Fondasi
**Tujuan:** mengunci scope awal agar implementasi tidak melebar.
- Kunci keputusan terbuka (lihat §7).
- Setup proyek (default terkunci): SvelteKit + Svelte 5 + TypeScript + pnpm + adapter-static.
- Terapkan struktur folder dan aturan ketat sesuai `tech-stack-and-conventions.md`.
- Tetapkan struktur folder, format metadata, dan konvensi script precompute.
- Tetapkan set ikon awal + verifikasi lisensi.
- **Output:** repo aplikasi berjalan, keputusan scope tercatat.

#### Fase 1 — Data Ikon & Precompute (Inti MVP)
**Tujuan:** menyiapkan data ikon dan representasi matching yang cepat.
- Import SVG + metadata (`id, name, set, style, tags, license, source, svgPath`).
- Script precompute (build-time):
  1. Render/normalisasi SVG ke bitmap tetap (mis. 128x128).
  2. Normalisasi visual: center, padding, monokrom, konsistensi stroke.
  3. Ekstraksi fitur ringkas (mis. grayscale 24x24 = 576 nilai) + versi algoritma.
  4. Simpan metadata + index matching sebagai aset statis.
- Validasi sampling visual normalisasi (tidak terpotong/geser).
- **Output:** `icons.meta` + `icons.index.v*` + script reproducible.

#### Fase 2 — Matching Engine (Client-side)
**Tujuan:** menghasilkan top-N ikon mirip secara cepat dan stabil.
- Normalisasi input kanvas memakai pipeline yang sama dengan ikon.
- Algoritma awal: cosine similarity / L2 distance pada vektor fitur.
- Urutkan top-N (default 20, tampilkan minimal 12).
- Performa: debounce (150–250 ms), opsi Web Worker, hindari blocking main thread.
- Kontrak internal: `match(signature, {limit, filters}) -> rankedResults`.
- **Output:** modul matching teruji + benchmark sederhana.

#### Fase 3 — UI/UX MVP
**Tujuan:** pengalaman end-to-end yang jelas.
- Layout desktop 2 panel: kiri kanvas+kontrol, kanan hasil.
- Kanvas: draw (pointer events mouse/touch dasar), clear, undo (minimal 1; disarankan multi-step), brush size.
- Galeri hasil: grid responsif, kartu ikon, preview, copy SVG, download SVG.
- Detail ikon: nama, set, lisensi, sumber, tag.
- Pencarian teks + filter set (gabung dengan hasil/filter).
- State: empty, loading halus, no-result, error.
- **Output:** alur MVP dapat dipakai end-to-end.

#### Fase 4 — Tuning, QA, dan Rilis
**Tujuan:** memenuhi target performa/kualitas dan siap rilis.
- Tuning akurasi: padding/center/scale/stroke normalization, parameter fitur.
- Tuning performa: p50/p95 matching, ukuran bundle/index, lazy-load index.
- QA manual: Chrome/Edge/Firefox/Safari desktop + skenario utama.
- Kepatuhan lisensi: halaman “Licenses & Attribution” + verifikasi sumber.
- **Output:** MVP rilis (static deploy) + known limitations.

## 5. Milestone & Estimasi

| Milestone | Fokus | Output Utama | Estimasi |
|---|---|---|---|
| M1 (Minggu 1) | Discovery & Setup | Keputusan scope, repo setup, format data | 2–4 hari |
| M2 (Minggu 2) | Data & Matching Dasar | Import ikon, precompute index, matcher dasar | 4–6 hari |
| M3 (Minggu 3) | UI & Integrasi | Kanvas, galeri, hasil real-time, copy/download | 4–6 hari |
| M4 (Minggu 4) | Tuning & Rilis | Optimasi, QA, lisensi, deploy | 3–5 hari |

Catatan: estimasi untuk 1 developer; bisa bergeser bila ada requirement tambahan.

## 6. Definisi Selesai (MVP DoD)
MVP dianggap selesai bila:
- [ ] Semua acceptance criteria PRD §17 terpenuhi.
- [ ] Target P1–P4 tervalidasi pada uji manual/internal.
- [ ] Tidak ada upload gambar user saat matching (verifikasi network).
- [ ] Smoke test lulus di Chrome/Edge/Firefox/Safari desktop terbaru.
- [ ] Halaman lisensi/atribusi lengkap dan akurat.
- [ ] Build statis berhasil dan dapat di-deploy.
- [ ] Known limitations didokumentasikan.

## 7. Keputusan Terbuka (Perlu Dikunci Sebelum Implementasi)

| ID | Keputusan | Rekomendasi Default | Status |
|---|---|---|---|
| D-001 | Stack frontend | SvelteKit + Svelte 5 + TypeScript + pnpm (`@sveltejs/adapter-static`) | Locked (default) |
| D-002 | Set ikon awal | Lucide (MIT) dulu; Tabler opsional fase berikut | Open |
| D-003 | Target platform MVP | Desktop-first + touch dasar | Open |
| D-004 | Shareable URL hasil pencarian | Tidak untuk MVP | Open |
| D-005 | Dark mode | Pasca-MVP | Open |
| D-006 | Jumlah ikon awal | 3k–5k | Open |
| D-007 | Format index (JSON/typed/binary) | Mulai JSON/typed array sederhana, optimasi bila perlu | Open |
| D-008 | Strategi undo | Multi-step history stack (kecil, aman) | Open |

## 8. Risiko & Mitigasi
- **Akurasi rendah untuk goresan kasar:** normalisasi agresif (center/pad/scale), top-N 20, fallback teks, set gaya konsisten.
- **Lag saat menggambar/matching:** debounce + Web Worker + vektor fitur kecil (24x24) + render efisien.
- **Index terlalu besar:** batasi set awal, format kompak, lazy-load.
- **Lisensi/atribusi salah:** metadata lisensi wajib saat import, checklist verifikasi, halaman atribusi.
- **Scope creep dari requirement tambahan:** semua tambahan masuk `additional-requirements.md` lalu di-triage (MVP / pasca-MVP / tolak).

## 9. Dampak Saat Ada Requirement Tambahan
Setiap requirement baru harus dicatat dengan:
- deskripsi & alasan,
- dampak ke scope/UX/data/performa/lisensi,
- status (proposed/accepted/deferred),
- keputusan masuk fase mana (M0-M4 atau post-MVP).

Dokumen yang wajib diperbarui saat requirement diterima: `additional-requirements.md`, rencana ini, dan/atau `technical-design.md`.
