# nektovia.com

Laman web NEKTOVIA: laman jualan The Golden Trio (AIDA), halaman tentang kami, troli, checkout CHIP, dan halaman admin.

| Alamat | Fungsi |
|---|---|
| `/` | Laman utama — jualan The Golden Trio (ramuan, kelebihan, testimoni, pakej, soalan lazim) |
| `/tentang/` | Tentang kami (syarikat, produk, koperasi, hubungi) |
| `/goldentrio/` | Dialih (301) ke `/` |
| `/madulebahasli/` | Landing page Madu Lebah Asli (cadangan, belum dibuka) |
| `/checkout/` | Troli, alamat, bayar melalui CHIP |
| `/checkout/selesai/` | Status pesanan selepas bayaran |
| `/admin/` | Pesanan, status penghantaran, eksport CSV |

**Dua mod checkout:**
- **GitHub Pages (sekarang)** — tiada PHP. Checkout mengira harga dalam pelayar (katalog statik dalam `assets/js/cart.js`) dan pesanan dihantar ke WhatsApp 601152804888 dengan ringkasan penuh. Pembayaran CHIP dipaparkan sebagai "akan dibuka".
- **Hosting PHP 8.1+ dan MySQL (contoh Hostinger)** — checkout automatik bertukar ke bayaran CHIP sebenar, admin dan rekod pesanan.

Jika harga atau caj penghantaran berubah, kemas kini `api/products.php`, `api/lib.php` **dan** katalog statik dalam `assets/js/cart.js`.

## Pasang di Hostinger

1. **Pangkalan data** — hPanel → *Databases → MySQL Databases*. Cipta database dan pengguna. Simpan nama database, nama pengguna dan kata laluan.
2. **Kod** — hPanel → *Advanced → Git*. Repository: `https://github.com/amirulhakim08/nektovia.git`, Branch: `main`, Directory: kosongkan (public_html). *Folder public_html mesti kosong sebelum deploy pertama.* Hidupkan **Auto Deployment** dan tambah webhook yang diberi ke GitHub (repo → Settings → Webhooks).
3. **Tetapan** — hPanel → *File Manager* → `public_html/api/`. Salin `config.sample.php` kepada `config.php` dan isikan:
   - maklumat database (langkah 1)
   - `chip_brand_id` dan `chip_secret_key` (dashboard CHIP → Developers)
   - `admin_password` (kata laluan kuat untuk `/admin/`)
   `config.php` tidak disimpan dalam GitHub, jadi deploy tidak akan memadamnya.
4. **Domain** — di GoDaddy, tukar rekod **A `@`** kepada IP Hostinger (hPanel → *Websites → nektovia.com → DNS / Domain*), padam rekod A GitHub (185.199.x.x), dan tukar **CNAME `www`** kepada `nektovia.com`. Kemudian matikan GitHub Pages (repo → Settings → Pages → Unpublish).
5. **SSL** — hPanel → *Security → SSL* → pasang SSL percuma untuk nektovia.com.
6. **Uji** — buka `/admin/`, log masuk. Buat satu pesanan ujian dengan kunci ujian CHIP (test key) sebelum guna kunci sebenar.

## Ubah suai

- **Harga / pakej** — `api/products.php` (harga dalam sen). The Golden Trio dijual dalam 3 pakej: SINGLE 1 botol RM49, COUPLE 2 botol RM89, FAMILY 3 botol RM119 (maksimum 3 botol setiap pesanan). Produk baharu: `active => true` untuk buka jualan. Kemas kini juga harga dalam `index.html` (kad pakej + JSON-LD) dan `llms.txt`.
- **Caj penghantaran** — `SHIPPING` dalam `api/lib.php` (Semenanjung RM8, Sabah/Sarawak/Labuan RM18 setiap pesanan).
- **Penghantaran percuma** — `FREE_SHIPPING_MIN` (RM100, sebelum penghantaran) dan `FREE_SHIPPING_REGIONS` (Semenanjung sahaja) dalam `api/lib.php`.
- **Testimoni** — rekod penuh dan status paparan dalam `docs/testimoni.md`.

## Keselamatan

- Harga, penghantaran dan jumlah dikira di pelayan, bukan di pelayar.
- Status "Dibayar" disahkan terus dengan API CHIP (bukan berdasarkan data yang dihantar ke laman).
- Jumlah yang dicaj CHIP disemak sama dengan jumlah pesanan sebelum pelanggan dihantar ke halaman bayaran.
