# PRD: Website Icon Open-Source dengan Fitur Draw-to-Search

- **Versi:** 1.0 (Draft)
- **Tanggal:** 2026-12-17
- **Pemilik produk:** (isi)
- **Status:** Draft untuk review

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
   - Menampilkan daftar ikon dari 1–2 set ikon open-source.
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
   - Cari ikon berdasarkan nama/tag sebagai fallback.

5. **Filter dasar**
   - Filter berdasarkan set ikon.
   - (Opsional MVP) filter gaya: outline/filled jika tersedia.

### 6.2 Fitur Lanjutan (Pasca-MVP)
- Dukungan lebih banyak set ikon.
- Mode "draw + text" (gabungkan bentuk dan keyword).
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
- Pengguna dapat melakukan undo minimal 1 langkah (disarankan multi-step).
- Pengguna dapat mengubah ukuran kuas.
- Sistem menangkap gambar kanvas sebagai input pencocokan.

### 8.3 Pencocokan Kemiripan
- Sistem menghasilkan skor kemiripan antara gambar user dan ikon.
- Sistem mengurutkan hasil dari skor tertinggi ke terendah.
- Sistem memperbarui hasil saat gambar berubah (debounce untuk performa).
- Sistem menampilkan minimal 12 hasil teratas.
- Sistem menangani kondisi kanvas kosong (tampilkan state default/prompt).

### 8.4 Pencarian & Filter
- Sistem dapat memfilter hasil berdasarkan set ikon.
- Sistem dapat mencari berdasarkan teks (nama/tag).
- Sistem dapat menggabungkan filter dengan hasil pencarian (minimal filter set).

## 9. Kebutuhan Non-Fungsional
- **Performa:**
  - Hasil pencocokan tampil < 300 ms setelah user berhenti menggambar (untuk dataset MVP di perangkat umum).
  - Interaksi gambar terasa responsif (tanpa lag nyata).
- **Skalabilitas:**
  - MVP mendukung ribuan ikon (target awal 2k–10k ikon).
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
  - Hitung kemiripan (mis. cosine distance / L2).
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
- `license` (string, contoh: "MIT")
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

**Contoh set ikon kandidat (verifikasi lisensi saat integrasi):**
- Lucide (MIT)
- Tabler Icons (MIT)
- Phosphor Icons (MIT)
- Heroicons (MIT)
- Remix Icon (Apache-2.0)

## 13. UX/UI (Kebutuhan Minimum)
- Layout 2 panel (desktop):
  - Kiri: kanvas gambar + kontrol.
  - Kanan/bawah: hasil ikon mirip.
- Grid ikon responsif.
- State kosong: "Gambar bentuk ikon untuk mulai mencari".
- State loading/proses ringan (indikator halus).
- Aksi cepat pada kartu ikon: copy SVG, download.

## 14. Metrik Keberhasilan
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
   - Finalisasi scope MVP, pilih 1–2 set ikon, siapkan struktur repo.
2. **Minggu 2 — Data & Matching Dasar**
   - Import ikon + metadata lisensi, precompute fitur, fungsi matching dasar.
3. **Minggu 3 — UI & Integrasi**
   - Kanvas gambar, galeri ikon, hasil mirip real-time, copy/download.
4. **Minggu 4 — Tuning & Rilis**
   - Optimasi performa/akurasi, QA browser, dokumentasi lisensi, rilis MVP.

## 17. Kriteria Penerimaan MVP (Acceptance Criteria)
- Pengguna dapat menggambar di kanvas dan menghapus/undo gambar.
- Sistem menampilkan daftar ikon mirip berdasarkan gambar user.
- Pengguna dapat membuka detail ikon dan melihat lisensi/sumbernya.
- Pengguna dapat copy SVG dan download SVG dari ikon yang dipilih.
- Pencocokan berjalan lokal di browser (tanpa upload gambar) untuk MVP.
- Website memuat dan dapat digunakan di browser desktop modern.

## 18. Pertanyaan Terbuka (Perlu Keputusan)
- Stack frontend yang dipakai? (mis. Next.js / Vite + React / lainnya)
- Set ikon awal mana yang diprioritaskan?
- Apakah MVP harus mendukung mobile touch penuh atau desktop-first dulu?
- Apakah hasil pencarian perlu bisa dibagikan lewat URL?
- Perlu dukungan dark mode sejak MVP?
