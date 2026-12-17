# Dataset dan lisensi ikon

Status: pipeline impor dan verifikasi M2 tersedia (`pnpm icons:import`, `pnpm icons:verify`). Lisensi [MIT untuk kode aplikasi](../LICENSE) terpisah dari lisensi ikon.

## Acuan audit Lucide

Audit sebelumnya mencatat **2.199 berkas SVG** di [`icons/`](https://github.com/lucide-icons/lucide/tree/4efd7845f98665cbc764c055fa90f3ac526ffc90/icons) pada commit `4efd7845f98665cbc764c055fa90f3ac526ffc90`. Ini jumlah sumber, bukan jumlah ikon yang lolos impor.

Sesuai [AR-002](additional-requirements.md), rilis seluruh ikon Lucide valid dari revisi terkunci. Kapasitas 5.000 dan stress test 10.000 adalah pengujian terpisah, bukan target konten. Jangan menghitung alias atau duplikat sebagai ikon tambahan.

## Atribusi dan distribusi

- Gunakan [LICENSE pada commit audit](https://github.com/lucide-icons/lucide/blob/4efd7845f98665cbc764c055fa90f3ac526ffc90/LICENSE), bukan label MIT untuk seluruh set. Lucide menggunakan **ISC**; pertahankan juga **MIT** untuk turunan Feather yang tercantum dalam daftar upstream. Cocokkan nama berkas dengan daftar itu sebelum mengganti nama atau mengoptimalkan SVG.
- Simpan salinan lengkap LICENSE beserta daftar Feather di repositori saat integrasi. Tampilkan teksnya di **Licenses & Attribution**. Detail ikon menampilkan set, lisensi yang berlaku, tautan sumber pada commit terkait dan akses ke atribusi.
- Sertakan notice lengkap yang berlaku (hak cipta, izin, dan penyangkalan) sebagai komentar XML dalam SVG distribusi setelah optimasi. Gunakan SVG yang sama untuk **salin dan unduh**. Tautan saja tidak menggantikan notice. Uji hasil tempel dan berkas unduhan untuk contoh ISC serta turunan Feather.

## Impor dan pembaruan sumber

1. Kunci URL dan SHA penuh sumber dalam konfigurasi yang dilacak Git. Saat memperbarui, tinjau selisih LICENSE, daftar Feather, ikon baru, perubahan nama dan penghapusan sebelum mengganti pin. Hentikan jika asal atau lisensi meragukan.
2. Jalankan [alur CI dari checkout bersih](./deployment.md). Terapkan [validasi SVG](./security-and-privacy.md) sebelum rasterisasi. Catat jumlah sumber, lolos, dan ditolak beserta alasannya.
3. Verifikasi ID unik dan stabil, nama, set, tag, lisensi, URL sumber, `svgPath` lokal, serta kecocokan satu-ke-satu SVG, metadata dan entri indeks. Periksa dimensi vektor, jumlah dan versi pada manifest; catat SHA sumber. Naikkan versi indeks bila algoritma berubah.
4. Bandingkan hasil dua generasi dengan input sama (abaikan waktu pembuatan), periksa sampel visual dan notice. Blokir rilis bila ada selisih tak terjelaskan, notice hilang atau ikon valid terlewat.
