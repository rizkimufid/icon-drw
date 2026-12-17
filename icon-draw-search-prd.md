# PRD: Website Icon Open-Source dengan Fitur Draw-to-Search

- **Versi:** 1.2
- **Tanggal:** 2026-12-17
- **Pemilik produk:** User/Owner (nama belum dikonfirmasi)
- **Status:** Disetujui User/Owner untuk MVP; implementasi M4 dan validasi pra-rilis berlangsung

## 1. Ringkasan
Produk ini adalah website galeri ikon open-source yang memungkinkan pengguna **menggambar ikon secara manual (mouse/touch)** di kanvas, lalu sistem memberikan **saran ikon yang paling mirip** dari koleksi ikon yang tersedia. Tujuannya membantu pengguna menemukan ikon dengan cepat meskipun tidak tahu nama/keyword yang tepat.

## 2. Latar Belakang & Masalah
- Pengguna sering kesulitan mencari ikon karena tidak tahu istilah/keyword yang tepat.
- Pencarian berbasis teks terbatas pada kualitas tag/nama ikon.
- Sketsa bentuk sederhana sering lebih cepat untuk menggambarkan kebutuhan ikon daripada menulis deskripsi.

## 3. Tujuan Produk
- Memudahkan pencarian ikon berbasis bentuk (visual) melalui gambar/sketsa.
- Menyediakan koleksi ikon open-source yang jelas lisensinya dan mudah digunakan.
- Memberikan pengalaman eksplorasi ikon yang cepat, ringan, dan menyenangkan.

### Non-Tujuan (di luar scope awal)
- Membuat ikon baru berbasis AI (image generation).
- Editor vektor penuh (seperti Figma/Illustrator).
- Akun pengguna/sinkronisasi cloud pada MVP.

## 4. Target Pengguna
- **Desainer UI/UX** yang mencari ikon berdasarkan bentuk.
- **Frontend developer** yang butuh ikon cepat untuk proyek.
- **Content creator** yang ingin ikon sederhana tanpa harus mencari keyword.

## 5. Value Proposition
- "Gambar bentuknya, temukan ikonnya."
- Pencarian ikon lebih intuitif dibanding keyword saja.
- Koleksi open-source dengan atribusi/lisensi yang transparan.

## 6. Ruang Lingkup Fitur

### 6.1 MVP (Rilis Awal)
1. **Galeri ikon open-source**
   - Menampilkan daftar ikon dari seluruh Lucide valid.
   - Informasi ikon: nama, set, lisensi, tag (jika ada).
   - Aksi: preview, copy SVG, download SVG.

2. **Kanvas gambar (Draw)**
   - Gambar menggunakan mouse (dan touch dasar).
   - Kontrol: hapus kanvas (clear), undo, ukuran kuas.
   - Kanvas menghasilkan gambar yang dinormalisasi untuk proses pencocokan.

3. **Draw-to-Search (saran ikon mirip)**
   - Sistem mencocokkan gambar pengguna dengan ikon di koleksi.
   - Menampilkan hasil urutan paling mirip (mis. top 12/20) secara real-time atau near real-time.
   - Klik hasil untuk melihat detail & download/copy.

4. **Pencarian teks (pelengkap)**
   - Cari berdasarkan nama/tag, sendiri atau sebagai filter sebelum ranking sketsa.

5. **Filter dasar**
   - Filter berdasarkan set ikon.
   - (Opsional MVP) filter gaya: outline/filled jika tersedia.

### 6.2 Fitur Lanjutan (Pasca-MVP)
- Dukungan lebih banyak set ikon.
- Penyesuaian gaya hasil (stroke width, filled/outline).
- Riwayat gambar/pencarian lokal (localStorage).
- Favorit/koleksi ikon.
- Export hasil gambar user.
- Peningkatan akurasi dengan model embedding (mis. CLIP) di browser/backend.
- Akun pengguna & sinkronisasi.

## 7. User Flow Utama

### Flow A — Cari ikon dengan menggambar
1. Pengguna membuka halaman utama.
2. Pengguna menggambar bentuk ikon di panel kanvas.
3. Sistem memproses gambar dan menampilkan daftar ikon paling mirip.
4. Pengguna memilih ikon.
5. Pengguna menyalin SVG atau mengunduh file.

### Flow B — Cari ikon dengan teks
1. Pengguna mengetik keyword di kolom pencarian.
2. Sistem menampilkan hasil berdasarkan nama/tag.
3. Pengguna memilih dan mengunduh/menyalin ikon.

## 8. Kebutuhan Fungsional

### 8.1 Galeri & Manajemen Ikon
- Sistem dapat memuat metadata ikon (nama, file, set, lisensi, tag).
- Sistem menampilkan ikon dalam grid responsif.
- Sistem menyediakan halaman/panel detail ikon.
- Sistem menyediakan aksi copy SVG dan download SVG.
- Sistem menampilkan atribusi lisensi/sumber set ikon.

### 8.2 Kanvas Gambar
- Pengguna dapat menggambar garis di kanvas dengan mouse.
- Pengguna dapat menghapus seluruh gambar.
- Pengguna dapat melakukan undo hingga 30 aksi terakhir termasuk clear, hanya dalam memori.
- Pengguna dapat mengubah kuas 1–12 px logis (awal 3 px).
- Sistem menangkap gambar kanvas sebagai input pencocokan.

### 8.3 Pencocokan Kemiripan
- Sistem menghasilkan skor kemiripan antara gambar user dan ikon.
- Sistem mengurutkan hasil dari skor tertinggi ke terendah.
- Sistem memperbarui hasil saat gambar berubah (debounce untuk performa).
- Sistem menampilkan minimal 12 hasil teratas bila tersedia; jika kurang, tampilkan semua kandidat valid.
- Sistem menangani kondisi kanvas kosong (tampilkan state default/prompt).

### 8.4 Pencarian & Filter
- Sistem dapat memfilter hasil berdasarkan set ikon.
- Sistem dapat mencari berdasarkan teks (nama/tag).
- Sistem dapat menggabungkan filter dengan hasil pencarian (minimal filter set).

## 9. Kebutuhan Non-Fungsional
- **Performa:**
  - Hasil tampil dalam p50 < 200 ms dan p95 < 300 ms dari input terakhir sampai frame hasil, termasuk debounce, pada desktop acuan dengan dataset MVP.
  - Interaksi gambar terasa responsif (tanpa lag nyata).
- **Skalabilitas:**
  - Seluruh Lucide valid untuk rilis. Uji kapasitas 5.000 ikon dan stress test 10.000 ikon secara terpisah.
- **Aksesibilitas:**
  - Kontrol kanvas dapat diakses keyboard (clear/undo).
  - Kontras UI memadai dan label tombol jelas.
- **Kompatibilitas:**
  - Browser modern terbaru (Chrome, Edge, Firefox, Safari).
  - Desktop prioritas; mobile/touch sebagai dukungan dasar.
- **Keandalan:**
  - Jika pencocokan gagal, UI tetap berjalan dan menampilkan pesan yang jelas.
- **Privasi:**
  - Gambar user diproses lokal di browser pada MVP (tanpa upload ke server), kecuali fitur lanjutan yang membutuhkan backend.

## 10. Pendekatan Teknis (Rekomendasi)

### 10.1 Opsi A — MVP (Disarankan)
**Client-side shape matching (tanpa model ML berat)**
- Precompute representasi ikon saat build:
  - Render SVG ikon ke bitmap ukuran tetap (mis. 128x128).
  - Normalisasi (center, padding, stroke/warna konsisten).
  - Buat fitur sederhana (mis. downscale 24x24 grayscale atau signature bentuk).
- Saat user menggambar:
  - Normalisasi gambar kanvas dengan pipeline yang sama.
  - Hitung cosine similarity sebagai baseline.
  - Urutkan dan tampilkan top-N.
- **Kelebihan:** cepat dibuat, murah, privasi bagus, mudah di-host statis.
- **Kekurangan:** akurasi terbatas pada kemiripan bentuk visual sederhana.

### 10.2 Opsi B — Lanjutan (Akurasi Lebih Tinggi)
**Embedding-based matching**
- Precompute embedding ikon (vision/CLIP).
- Generate embedding gambar user saat runtime (browser via ONNX/transformers.js atau backend).
- Cari nearest-neighbor (cosine similarity).
- **Kelebihan:** lebih robust terhadap variasi goresan.
- **Kekurangan:** kompleksitas dan biaya komputasi lebih tinggi.

### 10.3 Rekomendasi Implementasi
- Mulai dengan **Opsi A** untuk validasi UX dan nilai fitur.
- Siapkan struktur data agar bisa migrasi ke Opsi B tanpa merombak UI.

## 11. Arsitektur Data (Usulan)

### 11.1 Entitas Ikon (metadata)
Contoh field:
- `id` (string, unik)
- `name` (string)
- `set` (string, contoh: "lucide")
- `style` (string, contoh: "outline"/"filled")
- `tags` (array string)
- `licenses` (daftar ID lisensi yang berlaku, dengan referensi notice sumber)
- `source` (string/url)
- `svgPath` (string/path file)

### 11.2 Data Pencocokan
- `iconId`
- `vector` / `signature` (hasil precompute)
- `width`/`height` normalisasi
- `version` (untuk invalidasi saat algoritma berubah)

## 12. Kebutuhan Konten & Lisensi
- Gunakan hanya ikon dengan lisensi open-source yang jelas (mis. MIT, Apache-2.0, ISC).
- Simpan dan tampilkan informasi lisensi per set ikon.
- Sertakan halaman/section "Licenses & Attribution" di website.
- Jangan menghapus atribusi yang diwajibkan oleh lisensi sumber.

**Set awal:** Lucide (ISC serta MIT untuk turunan Feather yang tercantum). Verifikasi [sumber dan notice](docs/dataset-and-licensing.md) setiap impor. Tabler, Phosphor, Heroicons dan Remix Icon hanya kandidat; verifikasi lisensi versi yang dipilih sebelum integrasi.

## 13. UX/UI (Kebutuhan Minimum)
- Layout 2 panel (desktop):
  - Kiri: kanvas gambar + kontrol.
  - Kanan/bawah: hasil ikon mirip.
- Grid ikon responsif.
- Bahasa UI: Inggris. State kosong: "Draw an icon to search".
- State loading/proses ringan (indikator halus).
- Aksi cepat pada kartu ikon: copy SVG, download.

## 14. Metrik Keberhasilan
Gunakan sesi uji berizin dan pengukuran lokal, bukan pelacakan produksi. Jangan mengekstrapolasi hasil sesi internal sebagai statistik semua pengunjung.
- **Activation:** % pengunjung yang mencoba fitur gambar.
- **Search success:** % sesi gambar yang menghasilkan klik ikon.
- **Time-to-find:** waktu rata-rata dari mulai gambar sampai copy/download.
- **Performance:** waktu respon pencocokan (p50/p95).
- **Quality proxy:** posisi klik ikon yang dipilih (mis. mayoritas dari top 10).

## 15. Risiko & Mitigasi
- **Akurasi pencocokan kurang bagus**
  - Mitigasi: normalisasi gambar kuat (centering, padding, ketebalan garis), tampilkan top-N besar, sediakan pencarian teks.
- **Performa menurun saat dataset besar**
  - Mitigasi: precompute, vektor ringkas, debounce input, batching, Web Worker.
- **Perbedaan gaya set ikon (outline vs filled) membingungkan**
  - Mitigasi: filter set/gaya, mulai dari set yang gaya-nya konsisten.
- **Isu lisensi/atribusi**
  - Mitigasi: metadata lisensi wajib, halaman atribusi, proses impor terstandar.

## 16. Milestone Usulan
1. **Minggu 1 — Discovery & Setup**
   - Siapkan struktur repo dan kunci revisi Lucide.
2. **Minggu 2 — Data & Matching Dasar**
   - Import ikon + metadata lisensi, precompute fitur, fungsi matching dasar.
3. **Minggu 3 — UI & Integrasi**
   - Kanvas gambar, galeri ikon, hasil mirip real-time, copy/download.
4. **Minggu 4 — Tuning & Rilis**
   - Optimasi performa/akurasi, QA browser, dokumentasi lisensi, rilis MVP.

## 17. Kriteria Penerimaan MVP (Acceptance Criteria)
Gunakan [skenario UI](docs/ux-ui-specification.md) dan [protokol QA](docs/testing-and-benchmark.md). Catat hasil per ID, termasuk kegagalan.

| ID | Bukti penerimaan |
|---|---|
| FR-001 | Galeri responsif dapat dijelajahi dengan kanvas kosong. Jumlah ikon valid sesuai keputusan D-006. |
| FR-002 / FR-003 | Mouse dan sentuhan dasar menghasilkan stroke; resize tidak menghapus gambar. |
| FR-004 / FR-005 | Clear mengosongkan kanvas; undo memulihkan keadaan sebelum tiap aksi, termasuk clear, hingga 30 aksi. Abaikan hasil pencarian kedaluwarsa. |
| FR-006 | Mengubah ukuran kuas memengaruhi stroke baru. |
| FR-007 | Gambar memperbarui ranking secara lokal. Default 20, minimal 12 jika tersedia. Pada bagian uji terkunci AR-004, Hit@1/5/12/20 minimal 40/65/80/90%. |
| FR-008 / FR-009 | Nama/tag dan set menyaring kandidat sebelum ranking sketsa. Teks dan sketsa juga berfungsi sendiri. Tampilkan status tanpa hasil jika kosong. |
| FR-010 | Detail menampilkan preview, nama, set, tag bila ada, sumber dan lisensi. |
| FR-011 / FR-012 | Salin dan unduh menghasilkan SVG valid yang sama beserta notice. Kegagalan tidak menghilangkan hasil. |
| FR-013 | Bagian atribusi menampilkan teks lisensi dan sumber yang sesuai versi impor. |
| NFR-001 | Verifikasi jaringan: sketsa, koordinat dan vektor tidak dikirim ke luar browser. |
| NFR-002 | Target latensi §9 tercapai, gambar tetap responsif dan indeks gagal tidak mematikan pencarian teks. |
| NFR-003 | Smoke test desktop §9 dan touch dasar lulus. Clear, undo, kuas dan aksi hasil dapat digunakan dengan keyboard; label, fokus dan kontras diperiksa. |

## 18. Keputusan dan riwayat
- 1.0: draft awal. 1.1 (2026-12-17): koreksi lisensi, sinkronisasi AR-001 dan kriteria penerimaan. Saat itu usulan audit masih menunggu persetujuan.
- Lihat [register keputusan](docs/decisions.md) dan [AR-002–009](docs/additional-requirements.md) untuk persetujuan 1.2 (2026-12-17): seluruh delapan rekomendasi diterima.
