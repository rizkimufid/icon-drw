# Desain Teknis Awal (MVP)

> Dasar: [`../icon-draw-search-prd.md`](../icon-draw-search-prd.md)  
> Terkait: [`./implementation-plan.md`](./implementation-plan.md)  
> Acuan stack/struktur/aturan coding: [`./tech-stack-and-conventions.md`](./tech-stack-and-conventions.md)  
> Status: Draft pra-implementasi (2026-12-17)

## 1. Tujuan
Mendefinisikan desain teknis MVP untuk fitur **draw-to-search** yang:
- cepat dibuat (Opsi A / shape matching),
- berjalan lokal di browser (privasi),
- mudah dioptimasi dan dimigrasi ke Opsi B (embedding) tanpa rombak UI.

## 1.1 Stack Teknis (Default Terkunci)
Stack implementasi default mengikuti `docs/tech-stack-and-conventions.md`:
- **SvelteKit + Svelte 5 (runes) + TypeScript + pnpm**
- **Static output** (`@sveltejs/adapter-static`)
- **Tailwind CSS** + token CSS variable
- **Web Worker** untuk matching jika diperlukan
- Script precompute Node/TS (`tsx`, `svgo`, `@resvg/resvg-js`, `zod`)

Dokumen ini fokus pada arsitektur & data flow; detail aturan coding/struktur wajib ada di `tech-stack-and-conventions.md`.

## 2. Keputusan Arsitektur (Awal)

### 2.1 Pendekatan MVP (Dipilih)
**Opsi A — Client-side shape matching** (PRD §10.1):
- Precompute representasi ikon saat build.
- Normalisasi gambar kanvas user dengan pipeline yang sama.
- Hitung skor kemiripan (cosine/L2) dan tampilkan top-N.

Alasan: cepat, murah, statis, privasi bagus, sesuai target MVP.

### 2.2 Batasan Arsitektur MVP
- Tidak ada backend wajib.
- Tidak ada upload gambar user.
- Tidak ada model ML berat di runtime MVP.
- Dataset awal dibatasi (target 3k–5k ikon) untuk menjaga performa.

## 3. Arsitektur Sistem (High Level)

```text
[Icon Sources (SVG + license)]
          |
          | (build-time script)
          v
[Precompute Pipeline] ---> [icons.meta.json] + [icons.index.v1.*]
                                      |
                                      | (load at runtime)
                                      v
[Browser App]
  - Canvas Input  -> Normalize -> Signature/Vector
  - Matching Engine (worker optional) -> Top-N icon IDs
  - Search/Filter -> merged results
  - Icon Gallery/Detail -> Copy/Download SVG
```

### 3.1 Komponen Runtime
- **Canvas Module:** menangkap goresan, undo/clear/brush, export bitmap ternormalisasi.
- **Matching Module:** menghitung similarity dan ranking.
- **Icon Data Module:** memuat metadata + index, lookup ikon by id.
- **Search/Filter Module:** pencarian teks (nama/tag) dan filter set/style.
- **UI Module:** layout 2 panel, grid hasil, detail ikon, aksi copy/download.

## 4. Model Data

### 4.1 Metadata Ikon (`icons.meta`)
Sesuai PRD §11.1 (dengan sedikit field operasional):

```ts
type IconMeta = {
  id: string;          // unik, stabil (contoh: "lucide:home")
  name: string;        // "home"
  set: string;         // "lucide"
  style?: 'outline' | 'filled' | 'mixed' | string;
  tags: string[];      // ["house", "main"]
  license: string;     // "MIT"
  source: string;      // URL sumber/repo
  svgPath: string;     // path aset SVG di app/build
  viewBox?: string;    // opsional, berguna untuk render/debug
};
```

### 4.2 Index Matching (`icons.index`)
Sesuai PRD §11.2:

```ts
type IconIndexEntry = {
  iconId: string;
  vector: number[] | Float32Array; // fitur bentuk ternormalisasi
  width: number;                   // ukuran normalisasi (mis. 24)
  height: number;                  // ukuran normalisasi (mis. 24)
  version: string;                 // "shape-v1"
};

type IconIndex = {
  version: string;                 // versi index/pipeline
  algo: 'shape-bitmap-cosine-v1';
  size: number;                    // dimensi sisi (mis. 24)
  count: number;
  entries: IconIndexEntry[];       // atau format kolomar/kompak
};
```

Catatan: format fisik bisa JSON awal, lalu dioptimasi ke format kompak (typed array/binary) jika ukuran/loading jadi masalah.

### 4.3 Hasil Pencocokan (Runtime)

```ts
type MatchResult = {
  iconId: string;
  score: number; // semakin besar = semakin mirip (untuk cosine)
};
```

## 5. Pipeline Precompute (Build-time)

### 5.1 Input
- File SVG dari set ikon terpilih.
- Metadata sumber (nama, tag, lisensi, source URL).

### 5.2 Langkah
1. **Import & validasi metadata**
   - Pastikan `id` unik, lisensi ada, `svgPath` valid.
2. **Render SVG ke bitmap normalisasi**
   - Ukuran kanvas kerja: 128x128 (atau 64x64) untuk konsistensi.
   - Latar putih/transparent dinormalisasi ke representasi biner/grayscale konsisten.
3. **Normalisasi bentuk**
   - Crop ke bounding box konten.
   - Center + padding proporsional.
   - Scale ke ukuran fitur akhir (mis. 24x24).
   - (Opsional) penebalan stroke ringan sebelum downscale agar goresan tipis tidak hilang.
4. **Ekstraksi fitur**
   - Grayscale matrix 24x24 (576 nilai), normalisasi nilai (0..1).
   - Simpan sebagai `vector`.
5. **Tulis output**
   - `icons.meta.json` (atau chunked).
   - `icons.index.v1.json` (atau format kompak).
   - Manifest versi (`version`, jumlah ikon, tanggal generate).

### 5.3 Prinsip Penting
- Pipeline normalisasi ikon **harus sama** dengan pipeline normalisasi input user.
- Setiap perubahan algoritma menaikkan `version` (mis. `shape-v1` -> `shape-v2`).

## 6. Pipeline Matching (Runtime)

### 6.1 Input User
- Stroke dari kanvas (pointer events).
- Trigger matching saat user berhenti menggambar (debounce 150–250 ms) atau saat stroke selesai.

### 6.2 Langkah
1. Ambil snapshot kanvas.
2. Normalisasi (crop, center, pad, scale ke 24x24).
3. Buat vektor fitur yang sama dengan precompute.
4. Jika kanvas kosong -> kembalikan state default (tanpa matching).
5. Hitung skor similarity terhadap seluruh index (atau subset terfilter).
6. Urutkan desc, ambil top-N (default 20, UI tampilkan 12+).
7. Render hasil.

### 6.3 Algoritma Skor (MVP)
Default: **cosine similarity** pada vektor ternormalisasi.
- Kelebihan: sederhana dan cukup cepat untuk ribuan ikon.
- Alternatif fallback: L2 distance (dibandingkan saat tuning).

### 6.4 Performa
- Debounce input.
- Jalankan matching di **Web Worker** jika main thread mulai berat.
- Hindari alokasi objek besar per ikon pada hot path.
- Filter set/style diterapkan sebelum ranking (mengurangi kandidat).
- Cache hasil untuk signature yang sama (opsional kecil).

## 7. Pencarian Teks & Penggabungan Hasil

### 7.1 Pencarian Teks (MVP)
- Match sederhana pada `name` dan `tags` (case-insensitive, contains/token sederhana).
- Dipakai sebagai mode fallback atau filter tambahan.

### 7.2 Strategi Penggabungan (MVP)
Agar sederhana dan mudah diprediksi:
- **Mode default:** draw-to-search (ranking by similarity).
- **Saat ada query teks:** filter hasil kandidat berdasarkan teks, lalu ranking similarity (jika ada gambar) atau ranking teks (jika kanvas kosong).
- **Filter set/style:** selalu bisa diterapkan.

(Detail final bisa disesuaikan saat implementasi, tapi kontrak UI harus mendukung kombinasi ini.)

## 8. Desain UI (Teknis)

### 8.1 Layout
- Desktop: 2 panel (kiri canvas, kanan hasil).
- Mobile: stack vertikal (canvas atas, hasil bawah) sebagai dukungan dasar.

### 8.2 Komponen Utama (Svelte)
- `CanvasBoard.svelte` (draw area)
- `CanvasToolbar.svelte` (brush size, undo, clear)
- `SearchBar.svelte` (teks)
- `FilterBar.svelte` (set/style)
- `IconResultsGrid.svelte`
- `IconCard.svelte` (preview + quick actions)
- `IconDetailPanel.svelte` / modal
- `LicenseAttributionSection.svelte` (bisa di halaman utama/footer atau route `/licenses` bila dipisah)

### 8.3 State UI
- `idle-empty`: kanvas kosong, tampilkan prompt.
- `matching`: proses ringan/debounce.
- `results`: hasil top-N tampil.
- `no-results`: tidak ada hasil setelah filter.
- `error`: gagal load index / gagal copy / error tak terduga (non-fatal).

## 9. Struktur Proyek yang Disarankan (SvelteKit)

```text
docs/
  implementation-plan.md
  technical-design.md
  tech-stack-and-conventions.md
  additional-requirements.md
scripts/                         # build-time only (Node/TS)
  import-icons.ts
  build-icon-index.ts
  verify-licenses.ts
  lib/
src/
  routes/                        # SvelteKit routes (static)
    +layout.ts
    +layout.svelte
    +page.svelte
  lib/
    features/
      canvas/                    # komponen canvas + normalisasi/signature
      matching/                  # matcher + worker + scoring/ranking
      search/                    # text search + filter
      icons/                     # grid/detail/copy/download
    shared/                      # komponen/util generik
    data/                        # generated (meta/index/manifest)
  app.css
static/
  icons/                         # aset SVG statis
tests/
  unit/
  components/
  fixtures/
```

Catatan: ini ringkasan. Struktur lengkap + aturan penamaan/import/dependency ada di `docs/tech-stack-and-conventions.md` (sumber aturan teknis yang wajib diikuti).

## 10. Kontrak Modul (Agar Mudah Migrasi ke Opsi B)

```ts
interface IconMatcher {
  readonly version: string;
  init(): Promise<void>;
  match(input: NormalizedSignature, options?: MatchOptions): Promise<MatchResult[]>;
}

type MatchOptions = {
  limit?: number;
  allowedIconIds?: string[]; // hasil filter teks/set/style
};
```

Implementasi MVP: `ShapeBitmapMatcher` (Opsi A).  
Implementasi masa depan: `EmbeddingMatcher` (Opsi B) dengan kontrak yang sama.

## 11. Strategi Performa & Pengujian

### 11.1 Performa
- Ukur waktu: normalisasi input, matching, total end-to-end.
- Target: p50 < 300 ms setelah berhenti menggambar (dataset MVP).
- Pantau ukuran index dan waktu load awal.

### 11.2 Pengujian (Minimum)
- Unit test: fungsi normalisasi, scoring, ranking, filter teks.
- Uji manual: 10 sketsa bentuk umum (PRD/plan) dan cek top-12.
- Smoke test browser: Chrome, Edge, Firefox, Safari (desktop).
- Verifikasi privasi: tidak ada network request upload gambar saat menggambar/matching.

## 12. Lisensi & Atribusi (Teknis)
- Simpan lisensi/sumber di metadata per set ikon.
- Render atribusi di UI (footer/section khusus).
- Simpan file lisensi/notice sumber di repo saat diperlukan oleh lisensi.
- Jangan hapus atribusi wajib dari sumber ikon.

## 13. Known Limitations (MVP yang Diterima)
- Akurasi terbatas untuk gaya gambar yang sangat berbeda dari gaya ikon.
- Set ikon terbatas (1–2 set).
- Belum ada personalisasi (favorit/riwayat/akun).
- Mobile touch dasar (belum optimasi penuh).

## 14. Item Teknis yang Bergantung Requirement Tambahan
Area yang kemungkinan terdampak saat ada requirement tambahan:
- **Skema data** (mis. favorit, kategori baru, multi-style).
- **Pipeline matching** (mis. bobot gabungan teks+gambar, embedding).
- **UI/layout** (mis. dark mode, share URL, mobile-full).
- **Build/deploy** (mis. backend/API, analytics, auth).

Semua perubahan harus direfleksikan di dokumen rencana/desain setelah requirement disetujui.
