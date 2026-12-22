# Peta Kode Cepat — Website Gelas Pagi

Gunakan fitur **Cari (`Ctrl + F`)** di editor kode menggunakan kata kunci atau nomor seksi berikut:

| Mau Ubah Apa? | Buka File Apa? | Cari Kata Kunci / Nomor Seksi |
| :--- | :--- | :--- |
| Nomor WhatsApp admin toko | `script.js` (`index.html` untuk ikon footer) | `[01] CONFIG` → `WA_NUMBER` (dan `[14] FOOTER`) |
| Kode kupon promo & persen diskon | `script.js` (`index.html` untuk teks ticker/tombol) | `[01] CONFIG` → `VOUCHER_CODE` / `[02] TICKER` |
| Syarat & persen diskon grosir | `script.js` | `[01] CONFIG` → `BULK_MIN_QTY` & `BULK_DISCOUNT_PERCENT` |
| Ongkos kirim / batas gratis ongkir | `script.js` | `[01] CONFIG` → `SHIPPING_FEE` & `FREE_SHIPPING_MIN` |
| Gambar QRIS pembayaran | `script.js` & folder `images/` | `[01] CONFIG` → `QRIS_IMAGE_URL` (`images/qris.png`) |
| URL Web App Google Sheets (`/exec`) | `script.js` **dan** `admin.html` | `[01] CONFIG` → `SHEETS_API_URL` (ubah di kedua file) |
| PIN keamanan Portal Admin | **Google Apps Script** (di Google Sheets) | Variabel `ADMIN_PIN` di editor Apps Script (bukan di HTML) |
| Harga, nama, deskripsi, atau foto produk | `script.js` | `[02] DATA KATEGORI & PRODUK` → `const products` |
| Tambah/ubah kategori filter menu | `script.js` | `[02] DATA KATEGORI & PRODUK` → `const categories` |
| Palet warna brand & jenis font | `index.html` | `[01] KONFIGURASI WARNA & FONT` → `tailwind.config` |
| Teks berjalan (promo paling atas) | `index.html` | `[02] TICKER PROMO ATAS` |
| Logo navbar & logo footer | `index.html` | `[03] NAVBAR` & `[14] FOOTER` (`images/favicon.png`) |
| Judul, teks, & foto banner utama | `index.html` | `[04] HERO / BANNER UTAMA` (`images/varian-botol.png`) |
| Pertanyaan & jawaban FAQ | `index.html` | `[08] FAQ` → `id="faqAccordion"` |
| Jam operasional, lokasi, & link IG/TikTok | `index.html` | `[14] FOOTER` |
| Format pesan konfirmasi WhatsApp | `script.js` | `[08] CHECKOUT` → `function buildWhatsAppMessage` |
| Format kolom ekspor CSV Admin | `admin.html` | `[06] LOGIKA FETCH` → `function exportOrdersToCSV` |
| Efek bayangan kartu & warna opsi aktif | `style.css` | `[03] BAYANGAN` (`.soft-shadow`) & `[05] STATUS AKTIF` |
