# SertiChain

**SertiChain** adalah aplikasi web untuk **penerbitan dan verifikasi integritas sertifikat digital berbasis blockchain** (tugas mata kuliah Keamanan Informasi).  
Aplikasi ini mengimplementasikan **Arsitektur Hibrida (*Off-chain Database* + *On-chain Blockchain*)** dengan menggabungkan:
- **Database MySQL (Laragon / HeidiSQL)** + folder `uploads/` sebagai penyimpanan *Off-chain* (data sertifikat & file asli tetap tersimpan permanen meskipun halaman di-refresh),
- **Hash SHA-256** (*Avalanche Effect*),
- **Tanda Tangan Digital ECDSA (P-256)** untuk autentikasi penerbit (*non-repudiation*),
- **Proof of Work (PoW)** dengan prefix kesulitan `000`, serta
- **Jaringan 3 Node (`Node A`, `Node B`, `Node C`) & Konsensus Mayoritas (2/3)** sebagai penyimpanan *On-chain*.

*(Aplikasi juga mendukung mode fallback otomatis di browser via `localStorage` jika dibuka langsung tanpa Laragon.)*

---

## Cara Menjalankan di Laragon (Disarankan — Mode Hybrid MySQL + Blockchain)

1. Pastikan **Laragon** sudah aktif (klik **Start All** hingga Apache/Nginx dan MySQL berjalan).
2. Pastikan folder proyek berada di dalam direktori `www` Laragon (misalnya `D:\laragon\www\Aplikasi-Blockchain\sertichain`).
3. Buka browser dan akses:
   ```
   http://localhost/Aplikasi-Blockchain/sertichain/
   ```
   *(Database `sertichain_db` beserta tabel `issuers` dan `certificates` akan otomatis dibuat pada akses pertama! File `database.sql` juga tersedia jika ingin di-import manual di HeidiSQL.)*
4. Pastikan badge di kiri atas halaman bertuliskan:  
   **`Mode Hybrid: MySQL (sertichain_db) + 3 Node Blockchain`**

---

## Tutorial Simulasi & Pengujian (Panduan Demo Video)

### 1. Menerbitkan Sertifikat (Minimal 2 Sertifikat)
1. Buka tab **Terbitkan**, isi data sertifikat (Nama penerima, Kegiatan, Peringkat, Tanggal, Nomor sertifikat).
2. Unggah file sertifikat (**PNG, JPG, PDF, dll.**) atau biarkan kosong untuk membuat sertifikat contoh `.svg`.
3. Klik **Terbitkan ke blockchain**.
4. Data & file tersimpan permanen di **MySQL (`sertichain_db.certificates`)** dan folder `uploads/`, sementara hash & tanda tangannya ditambang ke **3 Node Blockchain** (`storage/node_1.json` .. `node_3.json`).
5. **Coba Refresh (`F5`):** semua sertifikat dan link file tetap muncul di tabel **Daftar Sertifikat Tersimpan**.

### 2. Verifikasi Keaslian & Uji Perubahan File (*Avalanche Effect*)
1. Buka tab **Verifikasi**.
2. Unggah file sertifikat **asli** → hasil: **Valid dan asli**.
3. Unggah file lain / file yang sudah diubah 1 huruf → hasil: **Tidak valid** karena hash SHA-256 berubah total.

### 3. Simulasi Serangan ke Database MySQL via HeidiSQL (*Insider Threat*)
Skenario ini membuktikan bahwa meskipun admin/peretas berhasil masuk langsung ke database MySQL dan mengubah data secara ilegal, **Blockchain langsung mendeteksinya**:

1. Di Laragon, klik tombol **Database** untuk membuka **HeidiSQL**.
2. Buka database **`sertichain_db`** → klik tabel **`certificates`** → buka tab **Data**.
3. Ubah langsung salah satu kolom (misalnya ubah **`nama`** menjadi `Budi` atau ubah **`peringkat`** dari `Juara 1` menjadi `Juara 3`), lalu **klik ikon centang hijau (`✓` Post)** atau klik baris lain hingga muncul query `UPDATE` di log bawah HeidiSQL.
4. Kembali ke web **SertiChain**, buka tab **Rantai blok** (status tetap tenang sebelum diaudit), lalu klik **Validasi & Audit**.
5. **Hasil yang terlihat:**
   - Status di bagian atas langsung berubah merah menjadi **`DB Diubah!`**.
   - Blok yang datanya dimanipulasi ditandai **`MYSQL DIUBAH`** pada Peta Rantai & Detail Blok (sementara rantai on-chain tetap utuh).
   - Pada tabel **Daftar Sertifikat Tersimpan** dan kotak **Audit & Validasi Integritas**, sertifikat yang diubah langsung ditandai **`DIMANIPULASI DI MYSQL`** beserta detail kolom mana yang diubah (*nilai MySQL ≠ nilai sah di Blockchain*).
6. Klik tombol **Pulihkan Database MySQL** di tab **Rantai blok** → baris MySQL yang dimanipulasi otomatis dikembalikan ke data asli yang tercatat di Blockchain!

### 4. Simulasi Serangan ke Ledger Blockchain (Node A) & Pemulihan Konsensus 3 Node
1. Buka file `storage/node_1.json` (milik **Node A**) menggunakan Notepad/VS Code, ubah `nama` dan 1 huruf pada `hash` di Blok `#2`, lalu simpan.
2. Klik **Validasi & Audit** di tab **Rantai blok** → **Node A** ditandai **`RUSAK`** (termasuk efek berantai ke Blok `#3`), sementara **Node B** dan **Node C** tetap **`UTUH`**.
3. Klik **Sinkronisasi konsensus** → **Node A** otomatis dipulihkan dari kesepakatan mayoritas (**2/3 node**: Node B & Node C).

### 5. Ekspor Bukti Audit
- Klik **Ekspor Ledger (JSON)** di tab **Rantai blok** untuk mengunduh `sertichain-ledger.json` sebagai lampiran laporan.

---

## Struktur Folder
```
sertichain/
  index.html          Antarmuka web (Terbitkan, Verifikasi, Rantai blok, Penjelasan)
  config.php          Konfigurasi koneksi MySQL Laragon (sertichain_db)
  database.sql        Skema tabel MySQL (issuers & certificates)
  api.php             Backend PHP REST API (MySQL Off-chain + 3 Node On-chain + upload file)
  css/style.css       Tampilan formal & akademik
  js/crypto.js        SHA-256, konfigurasi ECDSA P-256, helper
  js/blockchain.js    Struktur blok, PoW, ECDSA, multi-node, konsensus, audit MySQL vs Blockchain
  js/app.js           Logika antarmuka & interaksi pengguna
  uploads/            Penyimpanan file sertifikat asli (Off-chain, dibuat otomatis)
  storage/            Ledger 3 node terdistribusi: node_1.json, node_2.json, node_3.json (On-chain)
```

---

## Keterbatasan
- Hanya sertifikat dari penerbit yang sudah terdaftar yang dapat diverifikasi.
- Sistem menjamin keutuhan data & file sejak dicatat, bukan kebenaran faktual isinya.
- Jaringan 3 node dijalankan secara lokal dalam satu server (`storage/node_1..3.json`), belum terdistribusi lintas komputer melalui jaringan P2P TCP/WebSocket.
- Kunci privat penerbit disimpan untuk keperluan demonstrasi (bukan standar HSM produksi).
