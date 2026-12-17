# Additional Requirements / Change Log

Dokumen ini dipakai untuk mencatat **requirement tambahan** setelah PRD awal, sebelum diimplementasikan.

## Cara Pakai
- Tambahkan setiap requirement baru sebagai item baru (jangan overwrite riwayat).
- Lakukan triage dulu: tentukan dampak dan apakah masuk MVP atau pasca-MVP.
- Jangan implementasi requirement berstatus `Proposed` sebelum disetujui.

## Status yang Dipakai
- `Proposed` — baru diajukan, belum disetujui.
- `Accepted` — disetujui, siap dimasukkan ke plan.
- `Deferred` — disetujui tapi ditunda (pasca-MVP/fase berikutnya).
- `Rejected` — tidak akan dikerjakan.
- `Superseded` — digantikan requirement Accepted yang lebih baru; riwayat tetap dipertahankan.

## Template

```md
### AR-XXX — <judul singkat>
- Tanggal: YYYY-MM-DD
- Pemohon: <nama/role>
- Status: Proposed | Accepted | Deferred | Rejected | Superseded
- Prioritas: P0 | P1 | P2
- Fase target: M1 | M2 | M3 | M4 | Post-MVP

**Deskripsi**
<jelaskan requirement>

**Alasan / Nilai**
<kenapa dibutuhkan>

**Dampak**
- Scope/UX:
- Data/schema:
- Matching/algoritma:
- Performa:
- Lisensi/legal:
- Testing/QA:

**Catatan Implementasi**
<catatan teknis singkat>

**Keputusan**
- Disetujui oleh:
- Tanggal keputusan:
- Tindak lanjut:
```

## Backlog Requirement Tambahan

<!-- Tambahkan item baru di bawah ini -->

### AR-001 — Gunakan Svelte sebagai stack frontend (SvelteKit)
- Tanggal: 2026-12-17
- Pemohon: User/Owner
- Status: Accepted
- Prioritas: P1
- Fase target: M1

**Deskripsi**
Gunakan **Svelte** untuk implementasi web app. Stack default dikunci ke **SvelteKit + Svelte 5 (runes) + TypeScript + pnpm**, dengan output static (`@sveltejs/adapter-static`).

**Alasan / Nilai**
- Preferensi owner.
- Svelte/SvelteKit cocok untuk UI ringan dan app statis.
- Tetap menjaga performa dengan arsitektur matching yang benar (debounce, worker, vektor kecil).

**Dampak**
- Scope/UX: Tidak mengubah scope MVP.
- Data/schema: Tidak berubah.
- Matching/algoritma: Tidak berubah (tetap Opsi A client-side). Implementasi worker mengikuti pola Vite/SvelteKit.
- Performa: Netral/positif untuk overhead UI; performa utama tetap ditentukan pipeline matching.
- Lisensi/legal: Tidak ada dampak.
- Testing/QA: Tooling disesuaikan (`svelte-check`, Testing Library Svelte, plugin ESLint/Prettier Svelte).

**Catatan Implementasi**
- Acuan wajib: `docs/tech-stack-and-conventions.md`.
- `docs/implementation-plan.md` dan `docs/technical-design.md` sudah disesuaikan ke Svelte.

**Keputusan**
- Disetujui oleh: User/Owner (chat)
- Tanggal keputusan: 2026-12-17
- Tindak lanjut: Gunakan sebagai default saat setup M1.

## Keputusan hasil audit — 2026-12-17

User/Owner menyetujui seluruh delapan rekomendasi melalui chat pada 2026-12-17. AR-002–006 beralih dari `Proposed` ke `Accepted`; AR-007–009 mencatat tiga pilihan lainnya. Persetujuan menentukan scope, bukan hasil implementasi atau pengujian.

| ID | Status | Prioritas / fase | Keputusan | Dampak dan tindak lanjut |
|---|---|---|---|---|
| AR-002 | Accepted | P0 / M1 | Rilis dengan seluruh Lucide valid walau di bawah 3.000; pisahkan kapasitas 5k dan stress test 10k dari jumlah konten. | Hitung SVG lolos impor, ukur memori dan waktu, tinjau notice. Tidak perlu set kedua untuk memenuhi kuota. |
| AR-003 | Accepted | P1 / M3 | Izinkan teks menyaring kandidat sebelum ranking sketsa untuk mempersempit hasil. | Mengubah PRD §6.2, mode UI dan pengujian kombinasi; tanpa perubahan schema atau pengiriman data. |
| AR-004 | Accepted | P0 / M2 | Standar evaluasi 300 sketsa, Hit@K dan batas latensi lebih ketat sesuai [protokol](testing-and-benchmark.md). | Mulai dengan 10 sketsa di M2; wajib evaluasi lengkap sebelum rilis publik M4. |
| AR-005 | Accepted | P1 / M3 | Undo multi-langkah termasuk clear agar kesalahan bisa dipulihkan. | Simpan 30 aksi terakhir dalam memori. Kuas 1–12 px, awal 3 px. Uji resize, clear, undo dan hasil lama. |
| AR-006 | Accepted | P2 / M1 | Node.js 24 LTS untuk development dan build. | Uji kompatibilitas SvelteKit, rasterizer dan CI saat setup. |
| AR-007 | Accepted | P1 / M3 | UI berbahasa Inggris untuk pengguna global. | Uji label, status, galat dan teks aksesibilitas. Dokumentasi internal tetap bahasa Indonesia. |
| AR-008 | Accepted | P1 / M1 | MIT untuk kode aplikasi. | Sertakan [LICENSE](../LICENSE); lisensi ikon tetap berlaku terpisah. |
| AR-009 | Superseded | P1 / M4 | Hosting statis Cloudflare Pages. | Digantikan pilihan GitHub Pages pada AR-011. |

### AR-010 — Audit tampilan, dukungan dark mode, dan optimasi UX mobile & tablet
- Tanggal: 2026-12-17
- Pemohon: User/Owner
- Status: Accepted
- Prioritas: P1
- Fase target: M4

**Deskripsi**
Melakukan audit menyeluruh, perapian visual, dan perancangan ulang antarmuka agar lebih rapi dan modern, menambahkan dukungan **dark mode** (Light / Dark / System dengan persistensi lokal), serta meningkatkan kemudahan penggunaan pada **mobile dan tablet** (tata letak responsif, panel kanvas sticky di tablet/desktop, target sentuh minimal 40–44 px, modal ramah layar sentuh, dan kontrol kanvas ergonomis).

**Alasan / Nilai**
- Antarmuka awal masih bersifat prototipe/utilitarian dan belum melalui audit visual maupun ergonomi lintas ukuran layar.
- Pengguna mobile dan tablet membutuhkan target sentuh memadai, navigasi kanvas-ke-hasil yang ringkas, serta tata letak adaptif tanpa scroll horizontal.
- Dark mode meningkatkan kenyamanan visual dan mengikuti preferensi sistem pengguna.

**Dampak**
- Scope/UX: Mengganti keputusan `D-003` (dari sekadar touch dasar menjadi responsif penuh untuk mobile & tablet) dan `D-005` (menambahkan dark mode). Menjaga seluruh perilaku inti MVP (ruang kerja langsung, bahasa Inggris UI, matching lokal tanpa upload, 3 tombol aksi kartu terpisah, undo 30 aksi).
- Data/schema: Tidak ada perubahan.
- Matching/algoritma: Tidak ada perubahan (`rasterizeDrawing` tetap menggunakan alpha channel offscreen `#000` sehingga hasil deterministik identik di light/dark mode).
- Performa: Minimal; toggle tema menggunakan CSS custom properties dan penyimpanan preferensi lokal `localStorage`.
- Lisensi/legal: Tidak ada dampak; atribusi dan notice lisensi tetap tampil jelas di halaman utama, modal detail, dan `/licenses`.
- Testing/QA: Tambahkan unit/component tests untuk tema, redraw kanvas saat tema berubah, kontrol mobile/tablet, serta verifikasi `lint`, `check`, `test`, dan `build`.

**Catatan Implementasi**
- Aset ikon Lucide memakai `stroke="currentColor"` dalam `<img>`; gunakan filter `dark:invert` agar tetap kontras di permukaan gelap.
- Pastikan backdrop modal memakai scrim gelap eksplisit agar tetap terbaca pada dark mode.
- Beri tombol primary solid token kontras tinggi (`--color-accent-solid`) terpisah dari warna aksen teks/ring (`--color-accent`).

**Keputusan**
- Disetujui oleh: User/Owner (chat)
- Tanggal keputusan: 2026-12-17
- Tindak lanjut: Dokumentasikan audit di `ux-ui-specification.md`, perbarui `decisions.md`, lalu implementasikan dan verifikasi.

### AR-011 — Gunakan GitHub Pages sebagai satu-satunya hosting web
- Tanggal: 2026-12-17
- Pemohon: User/Owner
- Status: Accepted
- Prioritas: P1
- Fase target: M4

**Deskripsi**
Gunakan GitHub Pages saja untuk hosting situs statis dan deployment otomatis dari repository ini. Requirement ini menggantikan pilihan hosting Cloudflare Pages pada AR-009. Deployment Vercel juga tidak digunakan.

**Alasan / Nilai**
- Pemilik memilih GitHub Pages sebagai tujuan hosting.
- Sumber kode dan proses rilis berada di GitHub, sehingga Actions dapat membangun dan menerbitkan artefak statis secara langsung.

**Dampak**
- Scope/UX: URL project site memakai base path repository; seluruh navigasi dan aset harus bekerja di bawah base path tersebut.
- Data/schema: Tidak ada perubahan.
- Matching/algoritma: Tidak ada perubahan; matching tetap lokal di browser.
- Performa: Tidak ada perubahan algoritma; Pages menyajikan hasil build statis.
- Lisensi/legal: Tidak ada perubahan.
- Testing/QA: Build harus menggunakan base path GitHub Pages, diverifikasi pada artefak statis dan URL preview setelah Pages diaktifkan.

**Catatan Implementasi**
- Gunakan GitHub Actions dengan `actions/configure-pages`, `actions/upload-pages-artifact`, dan `actions/deploy-pages`.
- Atur `kit.paths.base` dari `BASE_PATH` saat build; pertahankan string kosong untuk development lokal.
- Repository `rizkimufid/icon-drw` memakai base path `/icon-drw` pada project site.
- Hapus konfigurasi deploy Cloudflare Pages dan Vercel agar tidak tersisa target hosting alternatif.

**Keputusan**
- Disetujui oleh: User/Owner (chat)
- Tanggal keputusan: 2026-12-17
- Tindak lanjut: Perbarui keputusan D-012, workflow deploy, konfigurasi base path dan panduan deployment.

### AR-012 — Identitas open-source di web app, kredit pembuat, dan kelengkapan repo publik
- Tanggal: 2026-12-17
- Pemohon: User/Owner
- Status: Accepted
- Prioritas: P1
- Fase target: M4

**Deskripsi**
Melengkapi antarmuka website dan repositori dengan identitas proyek open-source: tombol **Star on GitHub** di header (sejajar `h-10` dengan toggle tema), footer proyek dengan kredit `@rizkimufid`, metadata Open Graph dan `package.json`, pembaruan `README.md` publik, `CONTRIBUTING.md`, serta template issue dan pull request GitHub.

**Alasan / Nilai**
- Memudahkan pengunjung memberi star, meninjau kode sumber, dan melaporkan isu.
- Menjaga tampilan header proporsional dan menampilkan kredit pembuat proyek secara jelas.

**Dampak**
- Scope/UX: Menambah tautan eksternal statis ke GitHub (`rel="noopener noreferrer" referrerpolicy="no-referrer"`) dan footer global; nol request API eksternal saat runtime.
- Data/schema: Tidak ada perubahan.
- Matching/algoritma: Tidak ada perubahan.
- Performa & Privasi: Nol telemetri/request pihak ketiga di browser sesuai `docs/security-and-privacy.md`.
- Hosting: Tetap mengikuti GitHub Pages (`AR-011`).

**Keputusan**
- Disetujui oleh: User/Owner (chat)
- Tanggal keputusan: 2026-12-17
- Tindak lanjut: Terapkan di `AppHeader`, `ThemeToggle`, `AppFooter`, `projectLinks`, `README.md`, `CONTRIBUTING.md`, dan template `.github/`.
