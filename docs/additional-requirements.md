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
