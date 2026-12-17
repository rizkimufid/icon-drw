# Keputusan dan tindak lanjut audit

Status 2026-12-17. Ringkasan [aturan proyek](../AGENTS.md), [PRD](../icon-draw-search-prd.md) dan [log perubahan](additional-requirements.md). `Locked` berarti default yang berlaku, bukan bukti implementasi. `Open` memerlukan keputusan; catat hasil, alasan, tanggal dan pihak yang menyetujui di log untuk perubahan scope. Jangan menjalankan usulan sebagai requirement.

| ID | Status | Keputusan atau tindakan | Temuan audit |
|---|---|---|---|
| D-001 | Locked | AR-001 dan AR-006: SvelteKit, Svelte 5, TypeScript, pnpm, static. Pin Node.js 24 LTS saat M1. | AUD-005, AUD-021 |
| D-002 | Locked | Lucide lebih dulu; verifikasi ISC serta MIT untuk turunan Feather. Tabler bukan default. | AUD-001, AUD-023 |
| D-003 | Superseded | Digantikan AR-010: responsif mobile, tablet dan desktop dengan target sentuh 40–44 px, panel sticky di tablet/desktop, serta kontrol keyboard penuh. | AUD-008, AUD-015, AUD-020 |
| D-004 | Locked | Tidak ada URL berbagi hasil pada MVP. | AUD-005 |
| D-005 | Superseded | Digantikan AR-010: mendukung dark mode (Light / Dark / System) dengan token CSS dan inversi pratinjau SVG `currentColor`. | AUD-005 |
| D-006 | Locked | AR-002: seluruh Lucide valid. Kapasitas 5.000 dan stress test 10.000 bukan kuota konten. | AUD-002 |
| D-007 | Locked | JSON untuk baseline, konversi ke Float32 saat runtime. Bandingkan format lain di M2 sebelum mengganti. | AUD-009, AUD-010, AUD-014 |
| D-008 | Locked | AR-005: undo 30 aksi termasuk clear; kuas 1–12 px, awal 3 px. | AUD-015 |
| D-009 | Locked | AR-003: teks menyaring kandidat sebelum ranking sketsa. Kedua input dapat digunakan sendiri. | AUD-006 |
| D-010 | Locked | AR-004: prototipe 10 sketsa, lalu [evaluasi 300 sketsa](testing-and-benchmark.md) dan ambang latensi wajib sebelum rilis. | AUD-003, AUD-004, AUD-011, AUD-016 |
| D-011 | Locked | Sketch lokal, tanpa telemetri. Validasi SVG, abaikan hasil lama, sediakan fallback. | AUD-012, AUD-013, AUD-019, AUD-024 |
| D-012 | Locked | MIT untuk kode aplikasi (AR-008), hosting statis GitHub Pages (AR-011; supersedes AR-009). | AUD-017, AUD-018 |
| D-013 | Locked | AR-007: UI berbahasa Inggris, dokumentasi internal berbahasa Indonesia. | AUD-007, AUD-022 |

ID audit mengacu pada review 24 temuan. Pemetaan ini bukan penanda lulus; simpan bukti pengujian dan keputusan bersama review milestone terkait.
