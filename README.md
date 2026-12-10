# SertiChain

**SertiChain** adalah aplikasi web untuk **penerbitan dan verifikasi integritas sertifikat digital berbasis blockchain** (tugas mata kuliah Keamanan Informasi).  
Aplikasi ini dirancang untuk mencegah pemalsuan sertifikat dan manipulasi data secara diam-diam (*insider threat*) dengan menggabungkan kriptografi **SHA-256**, tanda tangan digital **ECDSA (P-256)**, mekanisme **Proof of Work (PoW)**, serta **simulasi jaringan 3 node dengan konsensus mayoritas**.

Seluruh sistem berjalan langsung di browser tanpa perlu instalasi atau server backend.

---

## Fitur Utama & Metode yang Digunakan
- **Hash SHA-256 (*Avalanche Effect*):** File sertifikat (PNG, JPG, PDF, SVG, dll.) diubah menjadi sidik jari digital 64 karakter heksadesimal. Perubahan 1 huruf/bit saja akan mengubah hash secara total.
- **Tanda Tangan Digital ECDSA (P-256):** Penerbit menandatangani metadata & hash sertifikat dengan kunci privat; siapa pun dapat memverifikasinya memakai kunci publik yang tercatat di blok `ISSUER`.
- **Struktur Rantai Hash & Efek Berantai (*Cascading*):** Setiap blok menyimpan `index`, `timestamp`, `data`, `previous hash`, `nonce`, dan `hash`. Perubahan pada satu blok akan merusak validitas blok tersebut sekaligus memutus rantai blok-blok sesudahnya.
- **Proof of Work (PoW):** Setiap blok baru harus melalui proses mining hingga hash-nya diawali prefix kesulitan `000`.
- **Arsitektur Hibrida (Off-chain File, On-chain Hash):** File asli tidak disimpan di dalam blockchain—hanya hash dan metadatanya yang dicatat demi efisiensi dan privasi.
- **Simulasi Multi-Node & Konsensus Mayoritas:** Setiap blok baru direplikasi ke 3 node (**Node A (Utama)**, **Node B (Kampus)**, dan **Node C (Auditor)**). Jika 1 node dimanipulasi, mayoritas node (2 dari 3 node valid) dapat memulihkan node yang rusak.

---

## Cara Menjalankan
1. Buka folder `sertichain/`.
2. Klik dua kali `index.html` menggunakan browser modern (Chrome, Edge, atau Firefox).
3. *(Opsional)* Jika ingin menjalankan lewat server lokal, jalankan di dalam folder `sertichain/`:
   ```bash
   python -m http.server 8000
   ```
   lalu buka `http://localhost:8000` (atau gunakan ekstensi **Live Server** di VS Code).

---

## Tutorial Simulasi & Pengujian (Panduan Demo)

SertiChain sengaja **tidak** menyediakan tombol "serang" di dalam antarmuka agar realistis seperti aplikasi produksi. Pengujian manipulasi dilakukan langsung dari luar aplikasi (mengubah file sertifikat atau mengubah penyimpanan database di `localStorage`).

### 1. Menerbitkan Sertifikat (Disarankan minimal 2 sertifikat)
1. Buka tab **Terbitkan**.
2. Pilih penerbit yang tersedia (atau buat penerbit baru di kolom *Nama penerbit baru* → klik **Buat penerbit dan kunci**).
3. Isi **Nama penerima**, **Kegiatan**, **Peringkat**, **Tanggal**, dan **Nomor sertifikat**.
4. Pada kolom **File sertifikat (opsional)**:
   - Kamu bisa mengunggah file sertifikat sendiri (**PNG, JPG, PDF, dll.**), **atau**
   - Biarkan kosong agar sistem otomatis membuatkan sertifikat contoh (`.svg`) yang bisa diunduh.
5. Klik **Terbitkan ke blockchain** dan tunggu proses *mining* PoW selesai.
6. Ulangi langkah 3–5 dengan nama berbeda untuk menerbitkan **sertifikat ke-2** (sehingga ada Blok `#2` dan Blok `#3` untuk mendemokan efek berantai).

### 2. Verifikasi Keaslian & Uji Perubahan File (*Avalanche Effect*)
1. Buka tab **Verifikasi**.
2. **Uji file asli:** Unggah file sertifikat yang sama persis dengan yang tadi diterbitkan di kolom **Cek dengan file** → hasil: **Valid dan asli**.
3. **Uji file palsu / diubah:**
   - Unggah file lain yang belum pernah diterbitkan, **atau**
   - Jika memakai file contoh `.svg`, buka file tersebut dengan **Notepad**, ubah 1 huruf saja, simpan, lalu unggah lagi → hasil: **Tidak valid** karena hash SHA-256 berubah total.
4. Kamu juga bisa menguji pencarian lewat **Cek dengan nomor sertifikat**.

### 3. Simulasi Serangan ke Penyimpanan Ledger (via DevTools `F12`)
Skenario ini mensimulasikan peretas atau *insider threat* yang berhasil masuk langsung ke penyimpanan data (**Node A**) dan mengubah data sertifikat secara ilegal:

1. Tekan **`F12`** di browser, lalu buka tab **Console**.
2. Jika Chrome menampilkan peringatan keamanan saat pertama kali *paste*, ketik `allow pasting` lalu tekan **Enter**.
3. Jalankan perintah berikut untuk mengubah nama penerima **dan** hash pada **Node A, Blok `#2`** (agar terlihat deteksi manipulasi sekaligus **efek berantai** ke Blok `#3`):
   ```js
   let db = JSON.parse(localStorage.getItem('sertichain'));
   db.nodes[0].chain[2].data.nama = 'NAMA PALSU';
   db.nodes[0].chain[2].hash = '0009999999999999999999999999999999999999999999999999999999999999';
   localStorage.setItem('sertichain', JSON.stringify(db));
   ```
   *(Jika hanya ingin menguji perubahan data tanpa mengubah hash blok, hapus baris ke-3.)*
4. Kembali ke aplikasi dan buka tab **Rantai blok** (atau klik **Validasi rantai**).
5. **Hasil yang terlihat:**
   - Status rantai berubah menjadi **Rusak**.
   - **Node A (Utama)** ditandai **RUSAK**, sedangkan **Node B (Kampus)** dan **Node C (Auditor)** tetap **UTUH**.
   - Detail kesalahan menampilkan kerusakan pada Blok `#2` (hash tidak cocok & tanda tangan ECDSA tidak sah) dan Blok `#3` (rantai putus / efek berantai).

### 4. Pemulihan Data dengan Konsensus Mayoritas
1. Masih di tab **Rantai blok**, klik tombol **Sinkronisasi konsensus**.
2. Sistem memvalidasi seluruh node, mengambil rantai sah yang disepakati mayoritas (**2/3 node**: Node B & Node C), lalu memulihkan **Node A**.
3. Status rantai dan seluruh node kembali **UTUH**, dan data nama pada Blok `#2` kembali ke nilai asli.

### 5. Ekspor Bukti Audit
- Klik **Ekspor Ledger (JSON)** di tab **Rantai blok** untuk mengunduh file `sertichain-ledger.json` sebagai lampiran audit atau dokumentasi laporan.

---

## Struktur Folder
```
sertichain/
  index.html          Kerangka halaman (tab, form, tombol)
  css/style.css       Tampilan formal & akademik (variabel warna di :root)
  js/crypto.js        SHA-256, konfigurasi ECDSA P-256, helper
  js/blockchain.js    Struktur blok, mining PoW, ECDSA, multi-node, konsensus, validasi
  js/app.js           Logika antarmuka: penerbitan, verifikasi, audit, QR, ekspor JSON
```
Urutan pemuatan script di `index.html` penting: `crypto.js` → `blockchain.js` → `app.js`.

---

## Keterbatasan
- Hanya sertifikat dari penerbit yang sudah mendaftarkannya yang dapat diverifikasi.
- Sistem menjamin file asli dan tidak berubah sejak dicatat, bukan kebenaran isi secara faktual.
- Jaringan 3 node pada prototipe ini disimulasikan di dalam satu browser (`localStorage`), belum lintas komputer melalui jaringan P2P sungguhan.
- Kunci privat penerbit disimpan di browser hanya untuk keperluan demonstrasi (bukan untuk produksi).
- Library QR dan font dimuat dari internet; tanpa koneksi internet, QR code tidak tampil.
