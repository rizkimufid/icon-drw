# Deployment GitHub Pages

Status: target hosting GitHub Pages sesuai [AR-011](./additional-requirements.md). Build statis dipublikasikan lewat GitHub Actions; tidak ada server atau secret deploy pihak ketiga.

## Setup dan build

Gunakan Node.js **24.24.0** dan pnpm **10.34.10** sesuai `.node-version` dan `packageManager`. Hasil generate `src/lib/data/` dan `static/icons/` diabaikan Git. Workflow menghasilkannya sebelum pemeriksaan tipe; `pnpm dev` dan `pnpm build` juga menjalankan `prepare-build.ts` untuk checkout bersih dan memverifikasi dataset.

Workflow [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml) berjalan saat push ke `main` atau pemicu manual. Ia menjalankan quality gates, mem-build situs dengan `BASE_PATH` dari `actions/configure-pages`, lalu mengunggah direktori `build/` sebagai Pages artifact.

Repository project site `rizkimufid/icon-drw` diterbitkan di `https://rizkimufid.github.io/icon-drw/`. `kit.paths.base` menggunakan `/icon-drw` saat build Actions dan kosong di development lokal. `trailingSlash = 'always'` menghasilkan `licenses/index.html` dan `prototype/index.html`, yang dapat dilayani GitHub Pages tanpa rewrite server.

## Aktifkan GitHub Pages

Di repository GitHub, buka **Settings → Pages → Build and deployment**, lalu pilih **GitHub Actions** sebagai source. Setelah workflow berhasil, tautan situs ditampilkan pada environment `github-pages` di hasil workflow.

Workflow memakai `actions/configure-pages`, `actions/upload-pages-artifact`, dan `actions/deploy-pages`. Job build memiliki izin `contents: read` dan `pages: read`; izin deploy (`pages: write`, `id-token: write`) hanya diberikan ke job deploy. Build quality biasa menggunakan base path kosong, sedangkan workflow Pages memakai base path project site.

## Smoke test dan rollback

- Pada URL Pages, muat ulang `/`, `/licenses/`, dan `/prototype/`. Pastikan file JS/CSS, worker, SVG, ikon favicon dan tautan internal dimuat di bawah `/icon-drw/` tanpa 404.
- Uji tema, pencarian, gambar, filter, modal, salin/unduh SVG beserta notice, dan pastikan seluruh matching tetap berjalan di browser tanpa upload sketsa.
- Jalankan smoke test Chrome, Edge, Firefox dan Safari desktop serta perangkat sentuh sebelum rilis publik.
- Jika workflow gagal, perbaiki build dan jalankan ulang. Untuk rollback, revert commit deploy yang bermasalah agar Pages menerbitkan lagi artefak dari commit sebelumnya yang lulus.
