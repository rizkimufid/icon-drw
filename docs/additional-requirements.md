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

## Template

```md
### AR-XXX — <judul singkat>
- Tanggal: YYYY-MM-DD
- Pemohon: <nama/role>
- Status: Proposed | Accepted | Deferred | Rejected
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
| AR-009 | Accepted | P1 / M4 | Hosting statis Cloudflare Pages. | Verifikasi preview, HTTPS, cache dan rollback sebelum rilis. |
