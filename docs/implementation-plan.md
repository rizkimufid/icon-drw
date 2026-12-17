# Rencana Implementasi (MVP)

> Dasar: [`../icon-draw-search-prd.md`](../icon-draw-search-prd.md)  
> Status: M4 implementasi lokal siap pratinjau. Audit UX AR-010 sedang dituntaskan; gerbang rilis yang belum lulus adalah evaluasi manusia AR-004 (300 sketsa berizin), QA lintas browser desktop/sentuh nyata, dan Direct Upload Cloudflare Pages.

### Tindak lanjut AR-010 (Accepted, M4)
- Fondasi Light / Dark / System, persistensi lokal, pencegahan FOUC, redraw kanvas saat tema berubah, layout mobile dengan kanvas collapsible, modal bottom-sheet, panel sticky, dan inversi ikon SVG telah diimplementasikan.
- Penyelarasan target sentuh minimum 40 px pada header dan kontrol buka/tutup kanvas disertakan dalam audit ini.
- Selesaikan review visual pada viewport mobile/tablet/desktop dan catat temuan. Jalankan lint, check, test, dan build setelah perapian; uji perangkat nyata tetap menjadi gerbang eksternal.

### Bukti M1
- Shell SvelteKit 2 / Svelte 5 dengan prerender statis, Tailwind 4 dan kontrak tipe fitur.
- Node 24.24.0 dan pnpm 10.34.10; dependency exact + lockfile, TypeScript strict termasuk skrip/config.
- 10 test unit/komponen awal; CI lint, format, check, test, smoke tooling dan build statis.
- Pin Lucide dan notice ISC/MIT tersimpan; hash diverifikasi oleh `tooling:verify`.

### Bukti M2
- Pipeline `pnpm icons:import`, `pnpm icons:index`, `pnpm icons:verify`: mengimpor dan memvalidasi **2.199 ikon Lucide** (`2.085` ISC-only, `114` ISC + MIT Feather melalui pencocokan nama berkas dan alias upstream), menyisipkan notice XML lengkap setelah optimasi SVGO, serta menghasilkan `icons.meta.json`, `icons.index.v1.json` (`9,30 MiB` raw / `1,79 MiB` gzip / `4,83 MiB` Float32), dan `manifest.json` secara deterministik (`datasetVersion = 9c9aae32c8a9b0a310b9117d1c31f18c1f182c4476bca53b2b1b1246100c3a8c`).
- Validasi keamanan SVG ketat (`scripts/lib/svg/validateSvg.ts`) tanpa DTD/entitas eksternal, menolak `<script>`, `<foreignObject>`, `on*`, `style`, `href`/`xlink:href`, dan `url()`.
- Prototipe M2 di `/prototype` terhubung dengan `CanvasBoard`, Web Worker (`matching.worker.ts`), `ShapeBitmapMatcher`, dan filter teks `searchIcons`.
- Benchmark M2 (`pnpm icons:benchmark`): **Hit@12 = 6/10** pada 10 sketsa konsep acuan (keterbatasan: sketsa stroke sintetis tipis 3 px vs tebal garis Lucide; `search`, `settings`, `menu` meleset dan `heart` di peringkat 13), latensi warm `n=100` dengan debounce 150 ms: **p50 = 152,75 ms**, **p95 = 152,90 ms** (match-only `p50 = 2,63 ms`, `p95 = 2,77 ms`), serta uji skalabilitas sintetis `5.000` (`p50 = 5,85 ms`) dan `10.000` (`p50 = 11,85 ms`).
- Validasi browser nyata, evaluasi 300 sketsa AR-004, dan deployment Cloudflare Pages tetap menjadi target M4.

### Bukti M3
- Halaman utama MVP ([`/`](../src/routes/+page.svelte)): layout 2 panel responsif (kanvas kiri, pencarian/filter/galeri kanan) dengan seluruh UI berbahasa Inggris (`AR-007`).
- Kanvas & kontrol (`CanvasBoard.svelte`): stroke mouse/touch dasar dengan pointer capture, kuas 1–12 px (awal 3 px), clear dan undo hingga 30 aksi termasuk clear (`AR-005`), serta fallback non-blocking saat Canvas 2D gagal.
- Pencarian & filter (`SearchBar.svelte`, `FilterBar.svelte`, `searchIcons.ts`): filter set (`lucide`) dan gaya (`outline`) diterapkan sebelum ranking bentuk maupun teks (`AR-003`), reset paginasi 40 ikon/halaman, dan tombol reset filter saat kosong.
- Galeri & aksi ikon (`IconGrid.svelte`, `IconCard.svelte`, `IconDetailModal.svelte`, `iconActions.ts`): pratinjau `<img>` lokal, tombol terpisah Details / Copy / Save, modal dialog dengan focus trap + Escape restore focus, salin SVG tervalidasi dengan fallback Download SVG jika clipboard ditolak, serta unduh `<set>-<slug>.svg` dengan notice XML penuh.
- Transparansi lisensi (`LicensesSection.svelte`, [`/licenses`](../src/routes/licenses/+page.svelte)): menampilkan teks MIT aplikasi serta sumber, commit SHA terpin, dan teks notice ISC + Feather MIT dari `icons.meta.json`.

### Bukti M4 & Batasan Diketahui (Known Limitations)
- **Eksperimen algoritma (`pnpm icons:experiment`)** pada 30 konsep × 10 variasi prosedural (`300` sketsa sintetis, **bukan** pengganti 300 sketsa manusia berizin AR-004):
  - `baseline-v1` (24×24 cosine): `Hit@1 = 55.7%`, `Hit@5 = 79.3%`, `Hit@12 = 84.7%`, `Hit@20 = 88.0%`, `match p50 = 2.77 ms`.
  - `soft-cosine`: `Hit@1 = 58.0%`, `Hit@5 = 82.3%`, `Hit@12 = 86.7%`, `Hit@20 = 89.0%`, `match p50 = 2.77 ms`.
  - `iou`: `Hit@1 = 47.0%`, `Hit@5 = 68.0%`, `Hit@12 = 77.0%`, `Hit@20 = 83.3%`, `match p50 = 5.54 ms`.
  - `chamfer` (`n=60`): `Hit@1 = 46.7%`, `Hit@5 = 71.7%`, `Hit@12 = 83.3%`, `Hit@20 = 88.3%`, `match p50 = 312.67 ms` (terlalu lambat untuk target P1).
  - `hog` (sel 6×6, 9 bin, blok 2×2 L2): `Hit@1 = 66.3%`, `Hit@5 = 86.3%`, `Hit@12 = 92.7%`, `Hit@20 = 94.3%`, `match p50 = 2.03 ms`.
  - **Peningkatan `shape-v3` (`shape-multifeature-v3`, `icons.index.v3.json`)**: pemeringkatan 2 tahap yang menggabungkan bitmap terhalus Gaussian (`σ = 1,15`), soft-binned HOG 324 dimensi, relaksasi rasio aspek terkendali, toleransi rotasi ringan (`±10°`), dan jarak kurva Chamfer simetris pada 120 kandidat teratas (EDT `O(W×H)`, init `557,6 ms`), serta `CanvasBoard` mempertahankan hasil sketsa antar-goresan hingga clear/undo kosong. Hasil: benchmark 10 konsep (`pnpm icons:benchmark`) **Hit@12 = 10/10** (`match p50 = 6,94 ms`, `p95 = 12,40 ms`, `e2e p50 = 157,10 ms`, `p95 = 162,52 ms`); uji 15 kasus sulit (huruf `A` 1 px / sangat sempit / miring 12° / melengkung, rumah tanpa pintu / miring 10°, hati miring 12°, keranjang sampah tanpa garis dalam, gear 4 gigi, dll.) naik menjadi **13/15** di 12 teratas.
- **Optimasi & verifikasi build (`pnpm build:verify`)**: 16 preload JS awal `<= 101.6 kB` per chunk (`icons.meta.json` 862.71 kB / 102.25 kB gzip dimuat dinamis setelah mount; `icons.index.v3.json` 9,749.21 kB dimuat hanya di Web Worker), `static/_headers` tersalin ke `build/_headers` dengan aturan `immutable` untuk `/_app/immutable/*` dan `no-cache` untuk HTML serta `/icons/*`, serta uji smoke `vite preview` untuk `/`, `/licenses`, `/prototype`, dan SVG bernotice lulus.
- **CI GitHub Actions & QA browser lokal (`17 Des 2026`)**:
  - Workflow [`.github/workflows/quality.yml`](../.github/workflows/quality.yml) lulus pada commit `775b207` (`Quality` run `49996144780`).
  - QA interaktif pada `vite preview` (`http://127.0.0.1:4173`): lulus untuk render awal (40 dari 2.199 ikon), gambar multi-goresan `+` -> `plus` via Web Worker, `Clear` lalu `Undo` memulihkan hasil sketsa, pencarian teks `house` + filter set `lucide` + mode kombinasi sketsa, modal detail + `Escape`, rute `/licenses` (termasuk reload langsung), zero 404/console error, dan seluruh permintaan jaringan hanya GET aset lokal (catatan keterbatasan sandbox: inspeksi API `localStorage`/`sessionStorage` via eval tidak tersedia, namun reload halaman memulihkan keadaan kosong tanpa riwayat tersimpan).
  - Workflow Direct Upload Cloudflare Pages ditambahkan di [`.github/workflows/deploy-cloudflare.yml`](../.github/workflows/deploy-cloudflare.yml) (mode manual `preview` / `production`, memakai secret CI `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID`).
- **Batasan diketahui (Known Limitations)**:
  - `shape-v3` masih sensitif terhadap rotasi besar (`> 20°`), pencerminan horizontal penuh (mis. kaca pembesar menghadap ke kiri), atau sketsa dengan komponen lingkaran sangat kecil dan ekor sangat panjang.
  - Evaluasi AR-004 dengan **300 sketsa manusia berizin** (180 tuning / 120 uji terkunci), QA lintas browser lain (Edge, Safari, perangkat sentuh nyata), serta eksekusi workflow deploy Cloudflare Pages dengan secret akun pemilik proyek masih perlu dijalankan.

## 1. Tujuan Dokumen
Menetapkan **target** dan **strategi implementasi** MVP agar pengembangan bisa dimulai dengan scope yang jelas, terukur, dan mudah disesuaikan ketika ada requirement tambahan.

## 2. Ringkasan Scope MVP (Patokan)
Fitur wajib MVP (mengacu PRD §6.1, §17):
- Galeri Lucide dengan metadata + lisensi.
- Kanvas gambar (mouse + touch dasar) dengan clear, undo, ukuran kuas.
- Draw-to-search berbasis kemiripan bentuk, berjalan **lokal di browser** (tanpa upload gambar).
- Hasil mirip minimal 12 ikon bila tersedia, update near real-time (debounce).
- Pencarian teks (nama/tag) mandiri atau sebagai filter kandidat sketsa bersama filter set.
- Aksi ikon: preview/detail, copy SVG, download SVG.
- Halaman/section lisensi & atribusi.

Di luar scope MVP: generasi ikon AI, editor vektor penuh, akun/sinkronisasi cloud.

## 3. Target Implementasi

### 3.1 Target Produk
- **T1. Alur end-to-end berjalan:** gambar di kanvas → hasil mirip muncul → pilih ikon → copy/download SVG.
- **T2. Koleksi awal siap pakai:** seluruh Lucide valid. Uji kapasitas 5.000 ikon dan stress test 10.000 secara terpisah.
- **T3. Transparansi lisensi:** setiap ikon menampilkan sumber/lisensi; tersedia halaman/section “Licenses & Attribution”.
- **T4. Fallback pencarian tersedia:** pencarian teks (nama/tag) dan filter set dapat digunakan saat hasil gambar kurang tepat.

### 3.2 Target UX & Performa (Terukur)
- **P1. Respons matching:** hasil rilis diperbarui dalam **p50 < 200 ms dan p95 < 300 ms** setelah user berhenti menggambar pada dataset MVP (desktop umum).
- **P2. Kanvas responsif:** tidak ada lag nyata saat menggambar; komputasi matching di-debounce dan dipindah ke Web Worker bila perlu.
- **P3. Relevansi praktis:** Hit@1/5/12/20 minimal 40/65/80/90% pada bagian uji terkunci AR-004 sebelum rilis.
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
- Verifikasi kompatibilitas Node.js 24 LTS, pin tooling dan sertakan lisensi MIT aplikasi.
- Setup proyek (default terkunci): SvelteKit + Svelte 5 + TypeScript + pnpm + adapter-static.
- Terapkan struktur folder dan aturan ketat sesuai `tech-stack-and-conventions.md`.
- Tetapkan struktur folder, format metadata, dan konvensi script precompute.
- Tetapkan set ikon awal + verifikasi lisensi.
- **Output:** repo aplikasi berjalan, keputusan scope tercatat.

#### Fase 1 — Data Ikon & Precompute (Inti MVP)
**Tujuan:** menyiapkan data ikon dan representasi matching yang cepat.
- Import SVG + metadata (`id, name, set, style, tags, licenses, source, svgPath`).
- Script precompute (build-time):
  1. Validasi [SVG](security-and-privacy.md) dan [notice](dataset-and-licensing.md), rasterisasi 128×128.
  2. Gunakan inti bersama untuk crop, center dan padding.
  3. Ekstraksi cakupan tinta 24×24 = 576 nilai sesuai [baseline](matching-algorithm.md) + versi algoritma.
  4. Simpan metadata + index matching sebagai aset statis.
- Validasi sampling visual normalisasi (tidak terpotong/geser).
- **Output:** `icons.meta` + `icons.index.v*` + script reproducible.

#### Fase 2 — Matching Engine (Client-side)
**Tujuan:** menghasilkan top-N ikon mirip secara cepat dan stabil.
- Normalisasi input kanvas memakai pipeline yang sama dengan ikon.
- Baseline cosine similarity. Bandingkan alternatif secara terpisah bila perlu.
- Urutkan top-N (default 20, tampilkan minimal 12 bila tersedia).
- Performa: debounce (awal 150 ms), opsi Web Worker, hindari blocking main thread.
- Kontrak internal: `match(signature, {limit, allowedIconIds}) -> rankedResults`.
- **Output M2:** prototipe dengan kanvas dan grid minimum, hasil [benchmark](testing-and-benchmark.md) per sketsa, p50/p95, ukuran indeks, memori dan versi dataset.
- **Sebelum integrasi UI penuh:** uji prototipe dengan 10 sketsa (minimal 6 hit di top 12, p50 < 300 ms). Jika gagal, tinjau normalisasi, bandingkan alternatif dan ulangi sebelum melanjutkan. Catat keterbatasan sampel; uji ulang pada build dan dataset final.

#### Fase 3 — UI/UX MVP
**Tujuan:** pengalaman end-to-end yang jelas.
- Layout desktop 2 panel: kiri kanvas+kontrol, kanan hasil.
- Kanvas: draw (pointer events mouse/touch dasar), clear, undo (30 aksi termasuk clear), brush size.
- Galeri hasil: grid responsif, kartu ikon, preview, copy SVG, download SVG.
- Detail ikon: nama, set, lisensi, sumber, tag.
- UI berbahasa Inggris; teks dan set menyaring kandidat sebelum ranking sketsa sesuai [spesifikasi UI](ux-ui-specification.md).
- State: empty, loading halus, no-result, error.
- **Output:** alur MVP dapat dipakai end-to-end.

#### Fase 4 — Tuning, QA, dan Rilis
**Tujuan:** memenuhi target performa/kualitas dan siap rilis.
- Tuning akurasi: padding/center/scale/stroke normalization, parameter fitur.
- Evaluasi 300 sketsa sesuai AR-004. Tuning performa: p50/p95 matching, ukuran bundle/index, lazy-load index.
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

Estimasi awal 13–21 hari kerja untuk 1 developer, bukan komitmen rilis. Evaluasi ulang setelah verifikasi dataset M1 dan eksperimen M2.

## 6. Definisi Selesai (MVP DoD)
MVP dianggap selesai bila:
- [ ] Semua acceptance criteria PRD §17 terpenuhi.
- [ ] Target P1–P4 tervalidasi pada uji manual/internal.
- [ ] Tidak ada upload gambar user saat matching (verifikasi network).
- [ ] Smoke test lulus di Chrome/Edge/Firefox/Safari desktop terbaru.
- [ ] Halaman lisensi/atribusi lengkap dan akurat.
- [ ] Build statis berhasil dan dapat di-deploy.
- [ ] Known limitations didokumentasikan.
- [ ] `pnpm lint`, `pnpm check`, `pnpm test`, `pnpm build` lulus dari checkout bersih; pipeline ikon dan [smoke test deploy](deployment.md) lulus.
- [ ] Seluruh Lucide valid tercakup, bukti uji kapasitas dan stres tercatat, lisensi serta keamanan diverifikasi pada preview Cloudflare Pages.

## 7. Keputusan per milestone

Gunakan [register keputusan](decisions.md). M1: verifikasi D-001, D-002 dan D-006. M2 dan M4: ukur D-010. M3: uji D-008, D-009 dan D-013. M4: verifikasi D-012. Usulan di log perubahan bukan instruksi implementasi.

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
- keputusan masuk fase mana (M1–M4 atau post-MVP).

Dokumen yang wajib diperbarui saat requirement diterima: `additional-requirements.md`, rencana ini, dan/atau `technical-design.md`.
