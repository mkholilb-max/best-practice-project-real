# KasirPOS

Kasir tunai lokal dengan katalog, keranjang aktif, stok, dan riwayat struk.

## Jalankan

Gunakan Node.js 24 LTS. Backend memakai modul bawaan `node:sqlite`.

```sh
cd my-app
npm ci
```

Jalankan backend dan frontend dari `my-app` di dua terminal berbeda.

```sh
npm run dev:api
```

```sh
npm run dev
```

Buka [KasirPOS](http://localhost:5173). Vite meneruskan `/api` ke `127.0.0.1:3001`. Di PowerShell, pakai `npm.cmd` jika execution policy memblokir `npm.ps1`.

Backend membuat `server/data/kasir.sqlite` dan mengisi enam produk saat pertama kali dijalankan. Pakai kembali file yang sama saat restart agar stok dan riwayat tetap tersimpan. Set `KASIR_DB_PATH` saat menjalankan backend untuk memakai file lain, misalnya database khusus uji coba. Jika port API perlu diubah, set `KASIR_API_PORT` ke nilai yang sama di kedua terminal.

## Coba satu transaksi

1. Cari `MNM-001` atau `kopi`, lalu tambah dua Kopi Susu Gula Aren. Bersihkan pencarian, pilih **Pastry**, lalu tambah satu Croissant Butter. Subtotalnya Rp61.000.
2. Kurangi satu kopi. Subtotal menjadi Rp43.000 dan total dengan PPN 11% menjadi Rp47.730. Angka 11% mengikuti kalkulasi demo yang sudah ada di proyek.
3. Buka **Lanjut Pembayaran**. Masukkan `43000` dan konfirmasi untuk melihat penolakan. Ganti dengan `50000`, cek kembalian Rp2.270, lalu konfirmasi lagi.
4. Pastikan keranjang kosong dan stok kopi serta croissant masing-masing turun satu. Buka **Riwayat**, cari nama produk atau nomor struk, lalu pilih **Lihat**. Muat ulang halaman dan restart backend dengan file SQLite yang sama untuk mengecek persistensi.
5. Untuk menguji kegagalan, buat pesanan baru dan buka dialog pembayaran. Hentikan backend sebelum mengonfirmasi nominal yang cukup. Pesan kegagalan muncul dan keranjang tetap berisi barang. Jalankan backend lagi dan kirim ulang pembayaran dengan pesanan serta nominal yang sama.

## Pembagian tanggung jawab

- **Zustand** menyimpan ID produk dan kuantitas pesanan aktif di memori tab. Ringkasan dihitung dari katalog dan isi keranjang. Pesanan aktif bertahan saat pindah halaman dalam aplikasi dan mulai kosong setelah reload.
- **TanStack Query** mengambil katalog dan riwayat dari API serta menjalankan mutation checkout. Setelah checkout sukses, cache katalog dan riwayat diinvalidasi. **TanStack Table** mencari struk berdasarkan nomor, nama produk, atau SKU dan mengurutkan berdasarkan kolom.
- **SQLite** menyimpan katalog, stok, struk, dan detail penjualan. Server memakai harga dan stok dari database, menyimpan nama, SKU, dan harga saat penjualan, lalu mengurangi stok dalam transaksi database yang sama. Percobaan ulang untuk pesanan dan nominal yang sama memakai kembali kunci permintaan selama sesi di tab itu untuk mencegah pencatatan ganda.

## Verifikasi

```sh
npm run build
npm run lint
npm test
```

`npm test` menjalankan API dengan database sementara. Tes mencakup penolakan stok dan uang kurang, rollback saat penulisan gagal, request ganda, snapshot harga, dan riwayat setelah backend restart. Untuk mencoba build lokal, jalankan backend lalu `npm run preview`.

Aplikasi ini ditujukan untuk penggunaan lokal. Riwayat dimuat sekaligus untuk pencarian di browser.
