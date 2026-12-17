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
- Stack (Node.js 24 LTS, Cloudflare Pages): **SvelteKit + Svelte 5 + TypeScript + pnpm (static)**.
- Koleksi awal: Lucide (ISC, serta MIT untuk turunan Feather yang tercantum). Gunakan seluruh ikon valid; uji kapasitas 5.000 dan beban 10.000 secara terpisah. Lihat [sumber dan lisensi](docs/dataset-and-licensing.md).

- UI berbahasa Inggris. Cari dengan teks, sketsa, atau keduanya; undo hingga 30 aksi termasuk clear.

## Berkontribusi
Belum ada aplikasi, `package.json` atau perintah instalasi yang bisa dijalankan. Mulai dari [keputusan M1](docs/decisions.md) dan [rencana kerja](docs/implementation-plan.md). Ajukan perubahan scope sebagai `Proposed` di [log requirement](docs/additional-requirements.md). Untuk review, jelaskan masalah, ID requirement terkait, perubahan, dan bukti pemeriksaan. Jangan sertakan sketsa pengguna atau aset tanpa izin.

Kode aplikasi: [MIT](LICENSE). Ikon pihak ketiga tetap mengikuti lisensi sumber masing-masing.

## Dokumentasi
Lihat [`docs/README.md`](./docs/README.md).
