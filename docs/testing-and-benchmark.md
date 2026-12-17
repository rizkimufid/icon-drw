# Pengujian dan benchmark pencocokan

Protokol audit pra-implementasi untuk [baseline cosine](matching-algorithm.md). Semua angka berikut adalah kriteria, target atau rancangan sampel, **bukan hasil pengukuran**.

## Kriteria keputusan

| Status | Relevansi | Latensi ujung ke ujung |
|---|---|---|
| **Prototipe M2 saja** — [rencana §3.2](implementation-plan.md) | Ikon yang diharapkan masuk 12 teratas pada mayoritas 10 sketsa manual: **minimal 6/10**. | **p50 < 300 ms** pada desktop umum dan dataset MVP, termasuk debounce. Catat p95. |
| **Rilis publik M4 — [AR-004](additional-requirements.md)** | Hit@1 ≥ 40%, Hit@5 ≥ 65%, Hit@12 ≥ 80%, Hit@20 ≥ 90%. | p50 < 200 ms dan p95 < 300 ms, dengan batas ukur yang sama. |

Untuk uji manual prototipe, tetapkan satu sketsa per konsep: rumah, pencarian, pengguna, pengaturan, panah, hati, tambah, tutup, menu, dan berkas/folder. Tentukan arah panah dan pilihan berkas atau folder sebelum menggambar. Catat peringkat relevan pertama atau gagal untuk setiap sketsa, tanpa memilih ulang percobaan terbaik.

## Relevansi dan ground truth

1. Bekukan versi koleksi dan daftar `iconId` relevan per konsep sebelum melihat hasil. Tinjau varian yang setara secara visual; jangan menerima semua ikon bertag sama. Pastikan tiap daftar tidak kosong dan semua ID ada dalam indeks. Bila tidak, perbaiki acuan sebelum evaluasi, jangan menghapus kasus sulit.
2. **Evaluasi rilis AR-004:** 30 konsep × 10 penggambar berizin, satu sketsa per pasangan = 300 sketsa. Sertakan bentuk sederhana, kompleks dan mudah tertukar. Gunakan ID samaran; catat konsep, alat input dan izin penggunaan. Jangan mengambil sketsa pengguna aplikasi.
3. Pisahkan berdasarkan penggambar: 6 untuk penyetelan (180 sketsa), 4 untuk uji terkunci (120 sketsa). Semua konsep hadir di kedua bagian; turunan satu sketsa tetap bersama sumbernya. Bekukan pembagian dan parameter sebelum membuka bagian uji. Target relevansi rilis dinilai pada bagian uji saja, bukan gabungan 300 sketsa.
4. Jalankan setiap metode pada indeks penuh yang sama, tanpa teks atau filter. `Hit@K = 100% × jumlah sketsa dengan ≥1 ID relevan di K teratas / jumlah sketsa uji`. Satu sketsa bernilai paling banyak satu hit; hasil kosong atau gagal bernilai nol. Laporkan pembilang, penyebut dan persentase untuk K = 1, 5, 12, 20, keseluruhan dan per konsep. Pengulangan untuk latensi tidak menambah sampel relevansi.

## Protokol latensi

- **Perangkat:** tetapkan desktop umum acuan sebelum pengujian. Catat model CPU, RAM, OS, browser dan versi, DPR, mode daya, jaringan dan pembatasan CPU. Gunakan build produksi statis, tab aktif, tanpa beban latar berat. Catat revisi build, versi dan ukuran indeks, jumlah ikon aktual (seluruh Lucide valid), worker dan nilai debounce. Pisahkan beban sintetis dari koleksi nyata.
- **Batas ukur:** tandai `t0` pada peristiwa input terakhir yang mengakhiri sketsa, sebelum debounce. Tandai `t1` pada frame pertama yang menampilkan grid hasil revisi itu; verifikasi lewat rekaman frame browser. Ukur `t1 − t0` dengan jam monoton, termasuk antrean, debounce, normalisasi, transfer worker, skor, pengurutan dan render. Waktu matcher saja bukan gate.
- **Skalabilitas:** ulangi uji dengan 5.000 dan 10.000 kandidat sintetis ber-ID unik dan seed tetap. Ukur p50/p95, memori puncak, waktu inisialisasi, kegagalan dan respons kanvas. Verifikasi ranking berjalan pada 5.000; catat batas pada 10.000. Jangan masukkan data sintetis ke skor relevansi atau koleksi rilis.
- **Anggaran:** debounce awal 150 ms menyisakan kurang dari 150 ms untuk tahap lain pada prototipe, dan kurang dari 50 ms untuk p50 rilis. Debounce tetap ≥ 200 ms tidak mungkin memenuhi p50 < 200 ms pada jalur ini. Jangan mengurangi debounce dari hasil ukur.
- **Cold:** gunakan profil baru dengan cache kosong dan worker belum aktif per percobaan. Putar ulang satu sketsa segera setelah kanvas interaktif. Catat navigasi hingga indeks siap secara terpisah; waktu tunggu indeks setelah `t0` tetap masuk latensi. Ulangi 3 kali per sketsa manual (30 percobaan).
- **Warm:** pertahankan halaman, indeks dan worker siap. Lakukan 5 pemanasan di luar sampel, lalu 10 putaran atas 10 sketsa (100 percobaan). Kosongkan cache hasil kueri antarpercobaan agar tidak mengukur pengambilan hasil lama. Gunakan urutan acak dengan seed tercatat dan jeda hingga hasil tampil sebelum input berikutnya.
- **Pelaporan:** pisahkan cold/warm, perangkat, browser dan metode. Urutkan durasi; ambil posisi `ceil(p × n)` berbasis satu untuk p50 dan p95 (`p = 0,50` atau `0,95`). Laporkan `n`, kegagalan, waktu per tahap dan status gate per kondisi. Jangan gabungkan persentil atau nyatakan lulus bila sampel tidak lengkap.

## Matriks pengujian

| Lapisan | Pemeriksaan dan hasil yang diharapkan |
|---|---|
| Unit — Vitest | Fixture RGBA identik menghasilkan 576 nilai identik di build/runtime. Uji translasi, rasio aspek, titik, tepi, kosong, norma nol, data rusak, cosine identik ≈ 1 dan terpisah = 0, seri menurut ID, batas top-N, filter nama/tag dan set. |
| Kontrak matcher/worker | Kueri dan indeks tetap menghasilkan urutan ID yang sama dengan dan tanpa worker. Tolak versi salah; respons lama tidak boleh menimpa hasil baru atau clear. |
| Komponen — Testing Library + jsdom | Gunakan timer terkendali untuk debounce, undo setelah clear, batas 30 aksi, aksi ke-31 dan kuas 1–12 px (awal 3). Periksa status kosong, proses, tanpa hasil dan galat; kontrol berlabel dan dapat diakses lewat keyboard. |
| Browser nyata | Chrome, Edge, Firefox, Safari desktop terbaru; tambah sentuhan dasar di perangkat nyata. Periksa mouse, kuas, resize/DPR, respons saat menggambar, UI Inggris, teks saja, sketsa saja, kombinasi teks + sketsa (termasuk irisan kosong), filter, detail, atribusi, copy dan unduh SVG. |
| Privasi | Rekam jaringan sejak pemuatan hingga menggambar, undo, clear dan pencocokan. Periksa URL, header, isi permintaan, beacon dan WebSocket: tidak boleh ada goresan, bitmap atau vektor sketsa yang keluar. Bedakan aset statis dari unggahan. Setelah aset siap, putus jaringan dan pastikan peringkat tetap dihitung lokal. |

Saat kode tersedia, sertakan status `pnpm lint`, `pnpm check`, `pnpm test` dan `pnpm build` dalam laporan. Pisahkan bukti prototipe dan rilis. Hasil 10 sketsa saja tidak cukup untuk rilis publik.
