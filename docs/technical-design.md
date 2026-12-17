# Desain teknis MVP — Icon Draw Search

Desain pra-implementasi, 2026-12-17. [PRD](../icon-draw-search-prd.md) menentukan perilaku dan [konvensi](tech-stack-and-conventions.md) mengatur struktur. Lihat [keputusan](decisions.md) sebelum mengganti default.

## 1. Arsitektur

Aplikasi SvelteKit + Svelte 5 runes, TypeScript, Tailwind dan `adapter-static`. Prerender shell; inisialisasi Canvas, clipboard dan worker hanya di browser. Tidak ada backend, model ML runtime atau pengiriman sketsa. Opsi A: fitur bentuk dihitung saat build untuk ikon, saat interaksi untuk sketsa.

```text
SVG + notice → validasi → optimasi → SVG distribusi → resvg ─┐
                                                              ├→ core/shape → signature
Stroke logis → adaptor Canvas 2D ──────────────────────────────┘

Build:   signature ikon → indeks + metadata + manifest
Browser: signature sketsa + indeks terfilter → matcher → ID → grid
         teks + metadata terfilter ─────────────────────────→ grid
```

- `scripts/` menangani I/O, validasi, rasterisasi dan serialisasi. `src/lib/core/shape/` berisi fungsi murni dan parameter [normalisasi dan skor](matching-algorithm.md). Tidak ada salinan kedua fungsi di skrip atau UI.
- `features/canvas` mengelola stroke dan adaptor raster; `features/matching` mengelola pemuatan indeks, ranking dan worker; `features/search` menangani teks dan filter; `features/icons` menyediakan lookup metadata, grid, detail dan ekspor. Halaman menghubungkan API publik fitur; hindari siklus impor.
- Objek UI tidak menyimpan seluruh indeks reaktif. Matcher memiliki vektor; UI hanya membutuhkan ID dan skor hasil. Batasi render sesuai [skenario UX](ux-ui-specification.md).

## 2. Kontrak data build

```ts
type IconMeta = {
  id: string; // stabil: set:slug
  name: string;
  set: string;
  style?: 'outline' | 'filled' | 'mixed';
  tags: string[];
  licenses: string[]; // ID notice pada sumber terkait
  source: string; // URL ikon pada revisi terkunci
  svgPath: string; // relatif terhadap base situs
  viewBox: string;
};

type Source = {
  set: string;
  repository: string;
  sourceVersion: string; // SHA penuh
  notices: Record<string, { identifier: string; text: string }>;
};

type Dataset = {
  schemaVersion: number;
  datasetVersion: string;
  count: number;
};

type Metadata = Dataset & { sources: Source[]; icons: IconMeta[] };
type IconIndex = Dataset & {
  version: 'shape-v2'; // algoritma + parameter
  algo: 'shape-blur-hog-cosine-v2';
  size: 24;
  entries: { iconId: string; vector: number[] }[];
};

type Manifest = Dataset & {
  version: IconIndex['version'];
  algo: IconIndex['algo'];
  size: IconIndex['size'];
  encoding: 'json-float32';
  sourceVersions: Record<string, string>;
  sha256: { metadata: string; index: string };
};
```

Hasilkan `icons.meta.json`, `icons.index.v2.json` dan `manifest.json` di `src/lib/data/`.

1. Ikuti [impor dan lisensi](dataset-and-licensing.md). Urutkan set dan ikon menurut ID. `datasetVersion` adalah SHA-256 daftar terurut sumber, konfigurasi impor, hash notice dan hash SVG final. Ganti `schemaVersion` jika kontrak berubah, `version` jika algoritma atau parameter berubah. Jangan masukkan timestamp ke data deterministik.
2. Serialisasi fitur Float32 sebagai array angka JSON, bukan objek typed array. Hash byte UTF-8 kedua file sebelum bundling; `icons:verify` menghitung ulang hash dan membandingkan dengan manifest. Hash ini mendeteksi campuran artefak, bukan bukti keaslian sumber. Distribusikan satu build atomik.
3. Validasi data tak bertipe pada batas masuk. Tolak ID ganda, referensi notice kosong/tidak dikenal, path di luar aset ikon, versi atau jumlah tidak cocok, ID metadata tanpa pasangan indeks maupun sebaliknya. Validasi vektor sesuai [baseline](matching-algorithm.md) sebelum konversi dan periksa kembali norma setelah konversi. Jangan diam-diam melewati entri rusak.
4. Muat manifest dan metadata melalui `import()` Vite untuk galeri. Muat indeks terpisah setelah shell interaktif, bukan dalam JS awal. Cocokkan versi, hitungan, sumber dan dimensi saat runtime. Konversikan ke buffer Float32 kontigu sekali di pemilik matcher. Ukur juga memori JSON yang dipertahankan cache modul.

Untuk 5.000 ikon, fitur mentah memerlukan `5000 × 576 × 4 = 11.520.000` byte Float32, belum termasuk JSON, metadata dan salinan. Ukur transfer terkompresi, waktu parse, memori puncak dan waktu siap. Bandingkan binary jika perlu; kuantisasi Uint8 mengubah paritas dan perlu versi serta evaluasi ulang.

## 3. Matcher dan komunikasi worker

```ts
type NormalizedSignature = Float32Array;
type MatchResult = { iconId: string; score: number };
type MatchOptions = { limit?: number; allowedIconIds?: string[] };

interface IconMatcher {
  readonly version: string;
  init(): Promise<void>;
  match(input: NormalizedSignature, options?: MatchOptions): Promise<MatchResult[]>;
}

type RequestMessage =
  | { type: 'init'; dataset: Dataset; version: string }
  | { type: 'match'; requestId: number; signature: NormalizedSignature; options: MatchOptions };
type ResponseMessage =
  | { type: 'ready'; dataset: Dataset; version: string }
  | { type: 'result'; requestId: number; results: MatchResult[] }
  | { type: 'error'; requestId: number | null; code: 'INIT' | 'INDEX' | 'MATCH' };
```

- `ShapeBitmapMatcher` di balik antarmuka ini menjadi baseline. `allowedIconIds` tidak diberikan berarti semua, `[]` berarti tidak ada; teks, set dan gaya menyaring sebelum ranking. Default `limit = 20`. Migrasi embedding pasca-MVP harus meninjau representasi input, bukan mengasumsikan bitmap 24×24 cukup.
- Gunakan worker bila main thread menghambat gambar atau melewati anggaran. Saat `init`, worker memuat indeks sekali dan memeriksa dataset. Tunggu `ready` yang cocok. Jika indeks belum siap, simpan hanya input terbaru. Jangan kirim ulang seluruh indeks per goresan. Transfer hanya buffer signature yang tidak lagi dibutuhkan pengirim.
- Naikkan `requestId` monoton **saat input berubah**, sebelum debounce (awal 150 ms). Ini termasuk clear, undo, teks dan filter. Batalkan timer lama, abaikan hasil maupun galat lama. Maksimal satu pencarian aktif dan satu revisi terbaru yang menunggu. Kanvas kosong tidak memicu matcher. Aturan berlaku juga tanpa worker.
- Saat komponen dilepas, batalkan timer, lepas listener, hentikan worker dan abaikan semua respons sesi lama. Gagal inisialisasi worker: coba matcher lokal hanya bila memenuhi anggaran; bila tidak, pertahankan teks dan galeri. Indeks rusak: jangan coba algoritma lain pada data sama; tampilkan pesan dan opsi muat ulang. Jangan mengirim input ke layanan eksternal.

## 4. Pencarian dan UI

`SearchBar` dan `FilterBar` mengatur kandidat. Pangkas spasi dan gunakan huruf kecil untuk pencocokan nama/tag. Tanpa sketsa, prioritas: nama sama persis, awalan nama, substring nama, lalu substring tag. Seri diurutkan menurut nama lalu ID dengan urutan unit kode UTF-16. Dengan sketsa, kirim irisan ID hasil teks dan filter set/gaya sebagai `allowedIconIds` sebelum ranking bentuk. Jangan campur skor teks ke skor bentuk. Jika indeks tidak tersedia, tampilkan hasil teks dengan pesan fallback (AR-003).

`CanvasBoard` dan `CanvasToolbar` mengelola input. `IconGrid`, `IconCard`, `IconDetail` dan bagian atribusi membaca metadata. Pisahkan status sumber (`loading/ready/error`) dari status pencarian (`idle/matching/results/no-results`) dan pesan aksi seperti salin gagal. Lihat [transisi, aksesibilitas dan pemulihan](ux-ui-specification.md) serta [keamanan](security-and-privacy.md).

## 5. Bukti dan batasan

Ikuti [protokol benchmark](testing-and-benchmark.md) sebelum integrasi penuh dan [alur deploy](deployment.md) sebelum publikasi. Belum ada hasil akurasi atau performa. Baseline tidak menjamin toleransi rotasi, distorsi, atau ketebalan garis. Touch hanya dukungan dasar; riwayat persisten, personalisasi dan akun bukan bagian MVP.