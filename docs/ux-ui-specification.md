# Perilaku antarmuka MVP

Rancangan awal untuk [PRD §17](../icon-draw-search-prd.md). Angka ukuran dan tampilan berikut adalah titik awal prototipe, bukan keputusan visual final.

## Ruang kerja

```text
Product                                          Licenses
┌────────────────────┐  ┌───────────────────────────────┐
│ Canvas             │  │ Search icons       Icon set   │
│                    │  │ Results                       │
│                    │  │ Icon grid and actions         │
│ Brush Undo  Clear  │  │ Load more                     │
└────────────────────┘  └───────────────────────────────┘
```

Tampilkan ruang kerja langsung. Pada layar sempit, susun kanvas di atas hasil, tanpa scroll horizontal. Kuas 1–12 px logis (awal 3). Usulan awal: kanvas persegi 320 px dibatasi lebar panel, halaman galeri 40 ikon. Jangan render seluruh dataset sekaligus. Tampilkan set aktif meski hanya satu. Gaya hanya jika tersedia. Gunakan bahasa Inggris untuk seluruh UI, termasuk status, galat dan label aksesibilitas.

## Transisi dan hasil

| Tindakan | Perilaku |
|---|---|
| Buka halaman atau kedua input kosong | Prompt menggambar dan galeri diurutkan nama lalu ID. |
| Mulai stroke saat ada teks | Pertahankan teks dan set, urutkan kandidat yang cocok berdasarkan bentuk. |
| Ketik teks nonkosong | Saring nama/tag. Jika ada sketsa, urutkan kandidat menurut kemiripan bentuk; jika tidak, gunakan ranking teks. |
| Hapus teks | Cari ulang sketsa bila ada, selain itu tampilkan galeri. |
| Clear atau undo terakhir | Batalkan ranking gambar. Pertahankan teks dan filter; tanpa teks kembali ke prompt dan galeri. |
| Ubah set | Terapkan sebelum ranking atau pencarian; reset halaman. Bila kosong, tawarkan reset filter. |
| Hasil gambar | Maksimum 20 secara default; jika kurang dari 12 tampilkan semua kandidat. Tanpa persentase keyakinan. |
| Indeks belum siap / gagal | Tampilkan status / pesan dan aksi muat ulang; kanvas, galeri dan teks tetap dapat digunakan jika metadata tersedia. |
| Metadata gagal | Tampilkan galat dan aksi coba lagi, pertahankan sketsa; jangan tampilkan hasil dari dataset lain. |

Setiap perubahan input membatalkan debounce dan mengusangkan respons terdahulu. Terapkan filter sebelum mengambil 20 hasil teratas, bukan sesudahnya. Jika indeks gagal, tandai hasil sebagai pencarian teks saja.

## Kanvas

- Simpan urutan stroke dalam memori: titik relatif bidang logis persegi dan lebar saat stroke dimulai. Perubahan kuas hanya untuk stroke berikutnya. Gambar ulang dari model saat resize, rotasi atau DPR berubah; jangan memakai piksel layar sebagai koordinat model.
- Gunakan pointer utama dan pointer capture. Abaikan pointer kedua, batasi `touch-action: none` pada kanvas. Potong segmen di batas kanvas, jangan sambungkan lintasan yang terputus di luar bidang. `pointerup` mengakhiri stroke termasuk titik tunggal. Saat `pointercancel` atau kehilangan capture tak terduga, buang hanya stroke sementara dan pulihkan hasil terakhir yang valid.
- Simpan hingga 30 aksi terakhir dalam memori. Satu stroke selesai atau satu clear pada sketsa berisi dihitung satu aksi. Saat penuh, buang hanya riwayat tertua, bukan goresan yang masih terlihat. Undo membatalkan aksi terakhir, termasuk memulihkan seluruh sketsa sebelum clear. Nonaktifkan Undo hanya jika riwayat kosong. Hitung ulang hasil dengan teks dan filter saat ini.

## Detail, aksi dan aksesibilitas

- Kartu memiliki tombol detail, salin dan unduh yang terpisah. Dialog menampilkan preview, nama, set, tag, sumber dan lisensi. Fokus masuk dialog, tetap di dalam saat Tab, Escape menutup dan mengembalikan fokus ke pemicu.
- Salin SVG tervalidasi saat pengguna meminta. Nyatakan sukses hanya setelah operasi berhasil; jika ditolak, tawarkan unduh. Gunakan nama aman `<set>-<slug>.svg`. Jika aset gagal dimuat, pertahankan hasil dan sediakan coba lagi.
- Semua kontrol berlabel, urutan Tab mengikuti layout, fokus terlihat, slider kuas dapat diubah dengan panah. Teks merupakan alternatif tanpa menggambar. Umumkan perubahan jumlah hasil dan status aksi melalui live region tanpa memindahkan fokus setiap stroke.
- Periksa kontras teks biasa minimal 4,5:1 dan kontrol penting 3:1 sebagai acuan QA. Uji zoom 200%, keyboard saja dan sentuhan nyata; jangan mengandalkan warna saja.

## Tema (Dark Mode) dan Ergonomi Mobile & Tablet (AR-010)

- **Mode tema**: dukung `Light`, `Dark`, dan `System` (`prefers-color-scheme`) via kelas `.dark` pada elemen akar dan penyimpanan `localStorage` (`icon-draw-search:theme`), dengan skrip inisialisasi awal di `app.html` untuk mencegah kilatan tema (FOUC).
- **Kontras & pratinjau SVG**: gunakan token warna terpisah antara teks/ring aksen (`--color-accent`) dan tombol primer solid (`--color-accent-solid` berteks putih ≥ 4,5:1). Karena SVG Lucide memakai `stroke="currentColor"` dalam elemen `<img>`, terapkan `dark:invert` pada pratinjau ikon agar tetap terbaca jelas pada latar gelap. Pada kanvas, gambar stroke memakai warna tinta tema aktif saat tampil di layar, sementara `rasterizeDrawing` tetap merasterisasi di kanvas offscreen `#000` (berbasis kanal alfa) sehingga skor matching identik antara mode terang dan gelap.
- **Tata letak responsif**:
  - **Mobile (`< 768px`)**: kanvas berada di atas hasil dalam kartu terpusat yang dapat dilipat/dibuka (*collapsible*, terbuka secara default) dengan bantalan samping ringkas (`px-4`), tanpa scroll horizontal. Modal detail tampil bergaya *bottom-sheet* ramah jempol.
  - **Tablet (`>= 768px`) & Desktop (`>= 1024px`)**: tata letak 2 kolom (`md:grid-cols-[18.5rem_1fr]` lalu `lg:grid-cols-[21.5rem_1fr]`) dengan panel kanvas menempel (`md:sticky md:top-20`, di bawah header sticky) agar pengguna dapat menggambar ulang sambil menggulir daftar hasil.
- **Target sentuh & kontrol**: tombol aksi kartu (`Details`, `Copy`, `Save`), kontrol kanvas (`Undo`, `Clear`, pengatur kuas +/- serta slider), input pencarian, dan dropdown filter memakai tinggi target minimal 40–44 px (`min-h-10`/`min-h-11`). Kartu tetap mempertahankan tiga tombol terpisah dengan ikon UI inline + label jelas.
