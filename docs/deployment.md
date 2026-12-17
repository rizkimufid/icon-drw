# Deployment statis MVP

Status: pipeline impor, indeks, header cache Cloudflare (`static/_headers`), build statis, dan `pnpm build:verify` tersedia beserta CI quality. Target hosting: Cloudflare Pages (AR-009); unggah artefak `build/` dan smoke test browser di preview Cloudflare Pages menjadi langkah rilis eksternal.

## Setup dan CI

Saat setup, kunci versi lengkap Node.js **24 LTS** (termasuk patch) dan pnpm yang kompatibel di konfigurasi proyek dan CI. Catat pnpm di `packageManager`, commit `pnpm-lock.yaml` dan periksa versi lokal serta CI. [AR-006](./additional-requirements.md) mewajibkan pemeriksaan kompatibilitas SvelteKit, rasterizer dan CI.

Mulai setiap build dari checkout bersih. Lacak generator, pin [sumber ikon dan lisensi](./dataset-and-licensing.md), bukan hasil generate. Abaikan `src/lib/data/` dan `static/icons/` di Git. Cache dependensi boleh digunakan, tetapi jangan mengandalkan artefak dari build sebelumnya.

Jalankan berurutan dan hentikan pada kegagalan pertama:

```sh
pnpm install --frozen-lockfile
pnpm icons:import
pnpm icons:index
pnpm lint
pnpm check
pnpm test
pnpm build
```

- `pnpm build` menjalankan `prebuild`: jika artefak ikon belum ada (misalnya pada build host dengan checkout bersih), ia mengimpor sumber sesuai SHA dan membangun indeks; setelah itu ia selalu menjalankan `icons:verify`. CI yang menyiapkan data sebelum `check` hanya perlu mengimpor dan membangun indeks terlebih dulu. Hasilkan `icons.meta.json`, `icons.index.v3.json` dan `manifest.json` di `src/lib/data/`. Muat JSON sesuai kebutuhan lewat `import()` dinamis Vite; jangan `fetch` jalur `src/`. Pastikan indeks tidak masuk bundel awal.
- SVG di `static/icons/<set>/` disalin ke `icons/<set>/` dalam keluaran. Gunakan base path situs untuk URL publik. Prerender semua rute dengan `@sveltejs/adapter-static`.
- Simpan keluaran statis (default `build/`) sebagai satu artefak dengan identitas commit aplikasi, SHA dataset dan versi indeks. Unggah hanya direktori keluaran ke Cloudflare Pages melalui Direct Upload dari CI ([`.github/workflows/deploy-cloudflare.yml`](../.github/workflows/deploy-cloudflare.yml)), tanpa server Node. Gunakan HTTPS dan simpan kredensial deploy hanya di secret CI (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, serta opsional repository variable `CLOUDFLARE_PAGES_PROJECT` dengan default `icon-draw-search`). Jalankan workflow dengan input `preview` terlebih dahulu sebelum mempromosikan `production`.
- Untuk deployment Vercel yang memakai build statis, [`vercel.json`](../vercel.json) mengarahkan Output Directory ke `build/`, keluaran `adapter-static`.

## Cache dan rilis

Gunakan `Cache-Control: public, max-age=31536000, immutable` hanya untuk aset bernama hash konten, termasuk chunk data Vite. Untuk HTML dan SVG ber-URL tetap gunakan `Cache-Control: no-cache` agar selalu divalidasi ulang. Nomor versi algoritma bukan hash konten.

Uji artefak di pratinjau, lalu promosikan artefak yang sama secara atomik. Pertahankan rilis terakhir yang lulus dan chunk lama untuk tab yang masih terbuka. Ulangi smoke test di produksi.

## Smoke test dan rollback

- Di Chrome, Edge, Firefox dan Safari desktop terbaru, buka dan muat ulang situs. Cek base path, chunk data, SVG, header cache dan tidak adanya 404 dengan cache kosong lalu hangat.
- Gambar dengan mouse dan uji sentuhan dasar. Periksa minimal 12 hasil tanpa filter, undo setelah clear, teks saja, kombinasi teks dan sketsa, filter set, detail, atribusi, salin dan unduh beserta notice. Jalankan [pemeriksaan privasi](./security-and-privacy.md).
- Jika gagal di pratinjau, batalkan promosi. Jika gagal di produksi, pulihkan seluruh artefak terakhir yang lulus, bukan indeks saja. Invalidasi cache HTML dan aset ber-URL tetap di CDN bila ada. Ulangi smoke test dan catat versi terdampak serta penyebabnya.
