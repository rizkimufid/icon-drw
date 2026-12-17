# Keamanan dan privasi MVP

Status: pra-implementasi. Pemeriksaan berikut berlaku untuk build produksi statis.

## Batas data

- Proses goresan, bitmap, vektor, pencarian teks dan peringkat di memori browser, termasuk Web Worker bila digunakan. Jangan unggah, masukkan ke URL atau log, maupun simpan sebagai riwayat di cookie, `localStorage` atau IndexedDB. Buang data sesi saat halaman ditutup.
- Tanpa telemetri, analitik, rekaman sesi atau pelaporan galat jarak jauh. Ukur performa secara lokal saat QA. Nonaktifkan penyisipan skrip pelacakan oleh hosting.
- Muat aset aplikasi, data dan SVG dari origin sendiri. Hosting masih dapat mencatat IP dan jalur aset, termasuk nama ikon yang diminta. Tinjau akses dan retensi log saat memilih penyedia. Buka sumber eksternal hanya atas tindakan pengguna, tanpa mengirim referrer.
- Gunakan HTTPS. Salin atau unduh hanya SVG ikon tervalidasi atas tindakan pengguna; jangan baca clipboard. Jika izin ditolak atau indeks gagal dimuat, tampilkan pesan tanpa mengirim data ke layanan lain.

## Validasi SVG saat build

1. Perlakukan sumber sebagai input tak tepercaya. Batasi ukuran dan kompleksitas. Parse XML tanpa DTD, entitas eksternal atau akses jaringan. Tolak XML rusak, root selain `svg` dan `viewBox` tidak valid.
2. Izinkan hanya elemen geometri, grup dan atribut SVG yang diperlukan beserta nilai yang valid. Tolak skrip, `foreignObject`, atribut `on*`, CSS, `href`/`xlink:href`, `url()` dan referensi eksternal. Jangan mengandalkan regex atau SVGO sebagai penyaring keamanan.
3. Validasi sebelum optimasi/rasterisasi dan ulangi pada SVG akhir dengan [notice lisensi](./dataset-and-licensing.md). Gagalkan build jika tidak aman; laporkan berkas dan alasan. Batasi jalur ke `static/icons/` dan cegah traversal. Untuk pratinjau, gunakan `img` dengan URL aset lokal, bukan `{@html}`.

## Bukti sebelum rilis

- Uji fixture SVG sah dan berbahaya. Pastikan input berbahaya ditolak tanpa mengambil sumber eksternal dan tidak masuk artefak.
- Di DevTools, aktifkan **Network → Preserve log**. Muat ulang, gambar, undo, clear, cari teks, buka detail, salin dan unduh. Periksa tujuan, URL, header dan isi permintaan: hanya aset statis yang diharapkan, tanpa input, vektor atau event pelacakan.
- Periksa **Application/Storage** dan konsol; muat ulang dan pastikan sketsa serta kueri tidak dipulihkan oleh aplikasi. Blokir rilis jika ada kebocoran.
