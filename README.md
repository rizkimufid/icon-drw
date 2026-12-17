# Icon Draw Search

Web app galeri ikon open-source dengan fitur **draw-to-search** (gambar bentuk ikon, lalu dapatkan saran ikon yang mirip).

> Status: **M4 — implementasi lokal siap pratinjau; validasi pra-rilis masih berjalan**. Lihat [status dan batasan terkini](docs/README.md).

## Untuk Agent / Kontributor

**Wajib baca sebelum bekerja:**
1. [`AGENTS.md`](./AGENTS.md) — entry point aturan kerja agent
2. [`docs/README.md`](./docs/README.md) — indeks dokumentasi
3. [`icon-draw-search-prd.md`](./icon-draw-search-prd.md) — PRD
4. [`docs/tech-stack-and-conventions.md`](./docs/tech-stack-and-conventions.md) — stack, struktur folder, aturan penulisan ketat

## Ringkasan MVP
- Gambar ikon di canvas, sistem menyarankan ikon paling mirip.
- Matching berjalan **lokal di browser** (tanpa upload gambar user).
- Stack (Node.js 24 LTS, GitHub Pages): **SvelteKit + Svelte 5 + TypeScript + pnpm (static)**.
- Koleksi awal: Lucide (ISC, serta MIT untuk turunan Feather yang tercantum). Gunakan seluruh ikon valid; uji kapasitas 5.000 dan beban 10.000 secara terpisah. Lihat [sumber dan lisensi](docs/dataset-and-licensing.md).

- UI berbahasa Inggris. Cari dengan teks, sketsa, atau keduanya; undo hingga 30 aksi termasuk clear.

## Berkontribusi
Gunakan Node **24.24.0** (lihat `.node-version`) dan pnpm **10.34.10**. Versi dependency dikunci dalam `package.json` dan `pnpm-lock.yaml`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Quality gates dan preview produksi:

```sh
pnpm format:check
pnpm lint
pnpm check
pnpm test
pnpm tooling:verify
pnpm build
pnpm preview
```

`build/` adalah output statis untuk GitHub Pages. Workflow `.github/workflows/deploy-pages.yml` mem-build dengan base path project site, lalu menerbitkan artefak lewat GitHub Actions. `pnpm check` memeriksa aplikasi serta konfigurasi/skrip build.

`tooling:verify` menguji SVGO → resvg, determinisme sederhana, Zod dan hash notice Lucide; **bukan** validasi seluruh dataset. Pin sumber tersedia di `scripts/icon-sources.json`. `pnpm dev` dan `pnpm build` menyiapkan dataset Lucide yang belum ada lalu memverifikasi metadata, indeks, lisensi, serta SVG.

Tailwind **4** memakai plugin Vite dan token CSS di `src/app.css`; SvelteKit **2**, Vite **7**, Vitest **4**, dan TypeScript **5.9** dipilih untuk kompatibilitas konfigurasi. Upgrade major harus diuji, bukan dilakukan otomatis.

Folder `.tools/` dan `.pnpm-store/` hanya cache lokal yang diabaikan Git; gunakan instalasi Node/pnpm sendiri pada checkout baru. Riwayat dokumentasi tidak diformat massal oleh quality gate kode.

 Mulai dari [keputusan M1](docs/decisions.md) dan [rencana kerja](docs/implementation-plan.md). Ajukan perubahan scope sebagai `Proposed` di [log requirement](docs/additional-requirements.md). Untuk review, jelaskan masalah, ID requirement terkait, perubahan, dan bukti pemeriksaan. Jangan sertakan sketsa pengguna atau aset tanpa izin.

Kode aplikasi: [MIT](LICENSE). Ikon pihak ketiga tetap mengikuti lisensi sumber masing-masing.

## Dokumentasi
Lihat [`docs/README.md`](./docs/README.md).
