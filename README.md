# SertiChain — Sistem Verifikasi Integritas Sertifikat Digital Berbasis Blockchain

**SertiChain** adalah aplikasi web untuk **penerbitan dan verifikasi integritas sertifikat digital berbasis Blockchain** (tugas mata kuliah Keamanan Informasi).  
Aplikasi ini menggunakan **Arsitektur Hibrida (*Off-chain Database* + *On-chain Blockchain*)** untuk mencegah pemalsuan sertifikat maupun manipulasi database secara diam-diam (*insider threat*):

- **Off-chain Storage:** Database **MySQL** (`sertichain_db` via Laragon / HeidiSQL) + folder `sertichain/uploads/` untuk menyimpan metadata dan file sertifikat asli secara efisien dan permanen.
- **On-chain Storage:** **Blockchain 3 Node** (`Node A`, `Node B`, `Node C` di `sertichain/storage/node_1..3.json`) untuk menyimpan catatan permanen berupa hash file **SHA-256**, tanda tangan digital **ECDSA (P-256)**, rantai `previous hash`, dan **Proof of Work (PoW)** (`000`).
- **Audit On-Demand & Pemulihan:** Deteksi manipulasi dijalankan saat pengguna menekan tombol **Validasi & Audit**, serta dilengkapi pemulihan **Database MySQL dari Blockchain** dan pemulihan **Node Rusak via Konsensus Mayoritas (2/3)**.

*(Aplikasi juga memiliki mode fallback otomatis berbasis `localStorage` jika dibuka langsung tanpa server PHP/MySQL.)*

---

## Cara Menjalankan (Laragon — Mode Hybrid MySQL + Blockchain)

1. Pastikan folder proyek berada di dalam direktori `www` Laragon (misalnya `D:\laragon\www\Aplikasi-Blockchain`).
2. Buka **Laragon**, pastikan versi PHP aktif lengkap (misalnya **PHP 8.3**), lalu klik **Start All** hingga **Apache** (port `80`) dan **MySQL** (port `3306`) berjalan.
3. Buka browser dan akses:
   ```text
   http://localhost/Aplikasi-Blockchain/sertichain/
   ```
   *(Database `sertichain_db` beserta tabel `issuers` dan `certificates`, serta folder `storage/` dan `uploads/`, akan dibuat otomatis pada akses pertama. Skema manual juga tersedia di [`sertichain/database.sql`](sertichain/database.sql).)*
4. Pastikan badge di kiri atas halaman menampilkan:  
   **`Mode Hybrid: MySQL (sertichain_db) + 3 Node Blockchain · ECDSA P-256 & SHA-256 (PoW)`**

---

## Panduan Simulasi & Demo

### 1. Penerbitan & Verifikasi Sertifikat
1. Buka tab **Terbitkan**, pilih penerbit (atau buat penerbit baru dengan pasangan kunci ECDSA P-256).
2. Isi data sertifikat (**Nama**, **Kegiatan**, **Peringkat**, **Tanggal**, **Nomor sertifikat**), lalu unggah file sertifikat (**PNG, JPG, PDF, dll.**) atau biarkan kosong untuk membuat `.svg` otomatis.
3. Klik **Terbitkan ke blockchain** — data otomatis masuk ke tabel `sertichain_db.certificates` di MySQL, file tersimpan di `sertichain/uploads/`, dan blok ditambang ke 3 node blockchain (`sertichain/storage/node_1..3.json`).
4. Buka tab **Verifikasi** untuk mengecek keaslian sertifikat berdasarkan file (*Avalanche Effect* SHA-256) atau nomor sertifikat.

### 2. Simulasi Serangan Off-chain (Manipulasi Database MySQL via HeidiSQL)
1. Buka **HeidiSQL** → database **`sertichain_db`** → tabel **`certificates`** → tab **Data**.
2. Klik dua kali salah satu kolom (misalnya `nama` atau `peringkat`), ubah nilainya, lalu **klik ikon centang hijau (`✓` Post)** atau klik baris lain hingga muncul query `UPDATE` di log bawah.
3. Kembali ke browser dan buka tab **Rantai blok** (status masih tenang sebelum diaudit), lalu klik **Validasi & Audit**.
4. **Hasil:**
   - Status berubah merah menjadi **`DB Diubah!`**.
   - Blok terdampak ditandai **`MYSQL DIUBAH`** pada Peta Rantai & Detail Blok (sementara rantai Blockchain on-chain tetap utuh).
   - Daftar sertifikat menampilkan **`DIMANIPULASI DI MYSQL`** beserta rincian kolom yang diubah (`MySQL ≠ Blockchain`).
5. Klik **Pulihkan Database MySQL** lalu tekan `F5` di HeidiSQL — data MySQL otomatis pulih kembali sesuai catatan Blockchain.

### 3. Simulasi Serangan On-chain (Manipulasi 1 Node Blockchain & Konsensus 3 Node)
1. Buka [`sertichain/storage/node_1.json`](sertichain/storage/node_1.json) (milik **Node A**), ubah 1 huruf pada `"nama"` atau `"peringkat"` di salah satu blok sertifikat, lalu simpan (`Ctrl + S`).
2. Kembali ke tab **Rantai blok** → klik **Validasi & Audit**.
3. **Hasil:** **Node A** terdeteksi **`RUSAK`** beserta efek berantai pada blok-blok sesudahnya di Peta Rantai, sedangkan **Node B** dan **Node C** tetap **`UTUH`**.
4. Klik **Sinkronisasi konsensus** — **Node A** dan file `node_1.json` otomatis dipulihkan dari mayoritas (**2/3 node**).

---

## Struktur Proyek
```text
Aplikasi-Blockchain/
├── README.md
└── sertichain/
    ├── index.html          Antarmuka web (Terbitkan, Verifikasi, Rantai blok, Penjelasan)
    ├── config.php          Konfigurasi koneksi MySQL Laragon (sertichain_db)
    ├── database.sql        Skema database MySQL (issuers & certificates)
    ├── api.php             Backend PHP REST API (Off-chain MySQL + On-chain 3 Node + upload)
    ├── css/style.css       Styling antarmuka
    ├── js/crypto.js        SHA-256, konfigurasi ECDSA P-256, helper
    ├── js/blockchain.js    Struktur blok, PoW, ECDSA, multi-node, konsensus, audit hybrid
    ├── js/app.js           Logika antarmuka, audit on-demand, QR, ekspor JSON
    ├── uploads/            Penyimpanan file sertifikat fisik (Off-chain, dibuat otomatis)
    ├── storage/            Ledger 3 node: node_1.json, node_2.json, node_3.json (On-chain)
    └── README.md           Dokumentasi detail internal aplikasi
```

---

## Keterbatasan Prototipe
- Hanya sertifikat dari penerbit yang sudah terdaftar yang dapat diverifikasi.
- Sistem menjamin keutuhan data dan file sejak dicatat, bukan kebenaran faktual isinya.
- Karena dijalankan pada lingkungan lokal (Laragon), database MySQL dan ketiga node blockchain masih disimulasikan dalam satu komputer (`localhost`), belum terdistribusi lintas server melalui jaringan P2P sungguhan.
- Kunci privat penerbit disimpan untuk keperluan demonstrasi akademik (bukan standar HSM produksi).
