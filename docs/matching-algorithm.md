# Pencocokan bentuk — baseline cosine 24×24

Rancangan audit pra-implementasi untuk [Opsi A](technical-design.md). Seluruh pencocokan berjalan lokal di browser. Parameter rinci di bawah adalah titik awal yang dapat direproduksi, bukan hasil optimasi.

## Satu jalur normalisasi

Gunakan satu inti TypeScript murni di `src/lib/core/shape/` untuk parameter, normalisasi, ekstraksi fitur dan skor. Skrip indeks, browser dan worker mengimpor inti yang sama. Inti tidak bergantung pada DOM, Node, Svelte atau `scripts/`; runtime tidak mengimpor `scripts/`.

1. **Adaptor raster:** saat build, render SVG dengan `@resvg/resvg-js`; saat pencarian, render ulang goresan Canvas 2D dalam koordinat logis, independen dari DPR. Gunakan bidang kerja transparan 128×128, tinta hitam, tanpa latar UI. Pertahankan rasio aspek dan skala lebar goresan bersama koordinatnya.
2. **Masker:** gunakan `alpha / 255` sebagai cakupan tinta dalam `[0,1]`. Cari kotak pembatas terkecil seluruh piksel bernilai positif, termasuk komponen terpisah. Hitung lebar dan tinggi inklusif (`maks − min + 1`).
3. **Geometri:** pusatkan kotak pada `(12,12)` di bidang 24×24. Skalakan kedua sumbu dengan `20 / max(lebar, tinggi)` sehingga sisi terpanjang menyisakan 2 sel di tiap ujung. Jangan rotasi, cerminkan, atau tebalkan garis.
4. **Fitur:** hitung rata-rata cakupan berbobot luas per sel tujuan, termasuk area kosong bernilai nol. Pertahankan pecahan hingga penyimpanan `Float32Array` sepanjang 576, urutan baris `i = 24*y + x` dari kiri atas. Jangan binarisasi baseline.

**Paritas:** masukkan fixture RGBA identik melalui jalur build dan runtime; bandingkan seluruh 576 nilai secara eksak, termasuk setelah indeks dibaca kembali. Uji rasterisasi SVG dan Canvas secara terpisah: inspeksi pergeseran, garis hilang dan pemotongan; antialiasing kedua adaptor tidak dijamin identik.

## Indeks dan peringkat

- Cocokkan manifest dan indeks: `version = shape-v3`, `algo = shape-multifeature-v3`, `size = 24`, jumlah entri dan ID unik yang ada di metadata. Tolak dimensi salah, nilai non-finit atau di luar rentang, dan norma nol. Indeks `v3` tetap menyimpan 576 nilai cakupan tinta `24×24`, sedangkan matcher `shape-v3` memakai pemeringkatan 2 tahap: tahap 1 memindai seluruh kandidat dengan bitmap terhalus Gaussian (`σ = 1,15`), soft-binned HOG (`324` dimensi, interpolasi linear antar-bin orientasi), dan relaksasi rasio aspek terkendali (maks ~2×, tidak diterapkan pada garis 1D); tahap 2 menyaring 120 kandidat teratas dengan toleransi rotasi ringan (`±10°`, redaman `0,96×`) serta jarak kurva Chamfer simetris dari Euclidean Distance Transform `O(W×H)` (`baseSim === 0` tetap bernilai 0). Jika algoritma atau parameter berubah lagi, naikkan versi ke `shape-v4`, bangun ulang indeks dan batalkan cache lama.
- Terapkan filter set dan, bila tersedia, gaya sebelum menghitung skor. Jika teks diisi, saring nama/tag sebelum ranking bentuk sesuai [AR-003](additional-requirements.md).
- Untuk kueri `q` dan ikon `v`, hitung `cosine = Σ(qᵢvᵢ) / (√Σqᵢ² × √Σvᵢ²)`. Hitung norma kueri sekali dan simpan norma ikon saat inisialisasi. Batasi galat pembulatan ke `[0,1]`; 1 berarti searah, 0 tanpa tumpang tindih.
- Urutkan skor menurun tanpa pembulatan tampilan, lalu `iconId` menaik menurut unit kode UTF-16, bukan lokal browser. Ambil 20 secara default; tampilkan minimal 12 bila tersedia. Biaya pemindaian `O(576 × jumlah kandidat)` sebelum pengurutan.

## Kasus batas

| Kondisi | Tindakan |
|---|---|
| Kosong, clear, undo terakhir atau norma kueri nol | Batalkan pekerjaan tertunda, tampilkan hasil teks atau galeri dan prompt; jangan membagi dengan nol atau memberi peringkat bentuk. |
| Titik, garis 1 piksel, bentuk di tepi | Proses sebagai tinta valid; gunakan batas inklusif dan ruang kosong virtual agar padding tidak terpotong. |
| Kandidat kurang dari 12 atau habis | Tampilkan semua yang tersedia tanpa duplikasi, atau status tanpa hasil. Skor seri tetap mengikuti aturan ID. |
| SVG kosong atau indeks tidak valid | Gagalkan pembuatan dengan ID bermasalah; saat pemuatan, tolak indeks tidak kompatibel dan tampilkan galat tanpa mematikan kanvas. |
| Input berubah saat proses berjalan | Naikkan revisi saat sketsa/filter berubah, termasuk clear. Abaikan respons revisi lama. Gunakan worker bila interaksi terhambat atau anggaran waktu terlewati. |

## Eksperimen terpisah, bukan default

Gunakan [protokol yang sama](testing-and-benchmark.md) dan ubah satu metode per percobaan. Untuk IoU dan Chamfer, mulai dengan masker `cakupan ≥ 0,5`; bila salah satu masker kosong, beri skor 0 dan catat kasusnya.

| Metode | Percobaan | Risiko yang diperiksa |
|---|---|---|
| IoU | `luas irisan / luas gabungan` masker tinta; lebih tinggi lebih baik. | Garis tipis hilang saat dibinerkan. |
| Chamfer simetris | Rata-ratakan jarak Euclidean tiap piksel tinta ke tinta terdekat di masker lain, lalu rata-ratakan kedua arah. Skor `1/(1+jarak)`. | Toleransi pergeseran kecil dibanding biaya peta jarak. |
| HOG | Histogram gradien berbobot magnitudo pada grayscale, sel 6×6, 9 bin arah 0–180° tanpa tanda, normalisasi L2 blok 2×2 sel, langkah 1 sel; bandingkan dengan cosine. Blok nol tetap nol. | Ketahanan terhadap variasi ketebalan dibanding hilangnya detail kecil. |

Bandingkan perubahan Hit@K, latensi, ukuran indeks dan memori terhadap cosine. Jangan mengganti baseline hanya berdasarkan hasil penyetelan.
