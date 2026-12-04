# SertiChain

Aplikasi verifikasi sertifikat digital dengan blockchain (tugas Keamanan Informasi).
Berjalan penuh di browser: tanpa instalasi, tanpa server.

## Cara menjalankan
1. Ekstrak folder ini.
2. Buka `index.html` dengan double-click (Chrome, Edge, atau Firefox).
3. Jika fitur kriptografi tidak jalan saat dibuka langsung, jalankan server lokal:
   `python -m http.server 8000` di dalam folder ini, lalu buka `http://localhost:8000`.
   Atau pakai ekstensi Live Server di VS Code.

## Struktur folder
```
sertichain/
  index.html          kerangka halaman (tab, form, tombol)
  css/style.css       tampilan; warna ada di variabel :root
  js/crypto.js        SHA-256, konfigurasi ECDSA, helper
  js/blockchain.js    blok, mining, tanda tangan, validasi, penyimpanan
  js/app.js           antarmuka: terbitkan, verifikasi, QR, statistik
```
Urutan pemuatan script di `index.html` penting: crypto, blockchain, app.

## Bagian yang enak diutak-atik
- **Tingkat kesulitan mining:** `const D='000'` di `js/crypto.js`. Coba `'0000'` (lebih lambat) atau `'0'` (hampir instan).
  Setelah diganti, klik "Reset semua" agar rantai lama (dengan aturan lama) dibuang.
- **Isi blok sertifikat:** objek `d` di fungsi `runIssue` (`js/app.js`) dan `msgOf` (`js/blockchain.js`). Menambah field baru berarti menambahkannya ke keduanya agar ikut ditandatangani.
- **Aturan validasi:** fungsi `validate` di `js/blockchain.js`. Coba hapus satu pengecekan lalu lihat serangan mana yang lolos.
- **Simulasi serangan:** handler `#atkBtn` di `js/app.js`. Coba ubah field lain, atau hitung ulang hash blok yang diubah dan lihat blok berikutnya ikut terdeteksi.
- **Tampilan:** ubah warna di `:root` pada `css/style.css`.

## Konsep (bahan laporan)
- **Hash SHA-256:** sidik digital file; berubah total jika file diubah satu karakter.
- **ECDSA P-256:** tanda tangan digital penerbit; kunci publik tercatat di blockchain (blok ISSUER).
- **Rantai hash:** tiap blok menyimpan hash blok sebelumnya, sehingga perubahan terdeteksi.
- **Proof of Work:** hash blok harus diawali sejumlah nol, jadi menambah atau mengubah blok butuh komputasi.
- **Penyimpanan:** localStorage browser (kunci `sertichain`), lokal per perangkat.

## Alur kerja
1. Penerbit dibuat: pasangan kunci ECDSA dibuat, kunci publik dicatat sebagai blok `ISSUER`.
2. Sertifikat diterbitkan: hash file dihitung, data ditandatangani, blok `CERT` ditambang.
3. Verifikasi: hash file yang diunggah dicari di rantai, lalu tanda tangan dan keutuhan rantai dicek.

## Keterbatasan
- Hanya sertifikat dari penerbit yang sudah mendaftarkannya yang bisa diverifikasi.
- Menjamin file asli dan tidak berubah, bukan kebenaran isi secara fakta.
- Satu node; blockchain sungguhan memakai banyak node dan konsensus.
- Kunci privat disimpan di browser hanya untuk demo (tidak aman untuk produksi).
- Library QR dan font dimuat dari internet; tanpa internet, QR tidak tampil.
