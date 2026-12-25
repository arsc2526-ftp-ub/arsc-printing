# Uji mesin cetak di sekretariat

Satu-satunya pekerjaan Printing yang tersisa. Situs, API, dan program cetaknya sudah lulus tes tanpa mesin. Yang belum pernah terbukti adalah satu pesanan dari situs sampai keluar di kertas.

Perlu: komputer `arsc-t530` dan printer Brother menyala, internet tersambung, satu akun petugas, satu akun anggota, penggaris, dan sekitar 15 lembar A4. Catat hasilnya di tabel paling bawah.

> **Biarkan printer mati sampai langkah 3 selesai.** Program cetak di komputer itu masih versi lama. Pesanan anggota yang sudah antre bisa langsung tercetak dengan versi itu.

## 1. Sebelum menyalakan printer
1. Nyalakan komputer dan sambungkan internetnya. `https://arsc.adsurkasur.my.id` tidak lagi menjawab 530.
2. Di `/admin`, tab **Printer**: harus ada printer Brother dengan tulisan **Terdaftar aktif**. Kalau tidak ada, berhenti. Identitas mesinnya harus didaftarkan dulu oleh programmer (lihat [worker/README](../worker/README.md)).
3. Di tab **Pesanan**: tolak pesanan uji lama `ARSC-7695`, dan periksa apakah ada pesanan lain yang sedang antre.

## 2. Periksa komputernya
Dijalankan di `arsc-t530`. Semuanya hanya membaca.

```bash
systemctl list-units --all 'arsc*' --no-pager   # nama layanan dan statusnya
lsusb                                           # printer muncul setelah dinyalakan
lpstat -t                                       # nama antrean CUPS yang sebenarnya
ls -l /opt/arsc-printing/worker                 # versi program cetak yang terpasang
```

Catatan lama menyebut antreannya `Brother_DCP_T220_USB`, sedangkan contoh pengaturan memakai `BROTHER_DCP_T220`. Yang benar adalah nama dari `lpstat -t`, dan `CUPS_QUEUE` di `/etc/arsc-printing/worker.env` harus sama persis.

## 3. Pasang program cetak terbaru
1. Hentikan layanannya: `sudo systemctl stop <nama layanan>`.
2. Simpan versi lama: `sudo cp -a /opt/arsc-printing/worker /opt/arsc-printing/worker.lama`.
3. Salin seluruh isi folder `worker/` dari `main` ke `/opt/arsc-printing/worker/`. Program ini tidak butuh paket tambahan.
4. Uji di komputer itu: `cd /opt/arsc-printing && node --test worker/worker.test.mjs worker/cups-printer.test.mjs`. Harus 17 lulus dan 0 gagal.
5. Jangan hapus `/var/lib/arsc-print-worker`. Isinya catatan pesanan yang sudah dikirim ke printer, supaya tidak tercetak dua kali.

Kalau ada masalah, kembalikan `worker.lama`, lalu nyalakan layanannya lagi.

## 4. Cetak satu per satu
Nyalakan printer, lalu layanannya. Tunggu setiap pesanan selesai sebelum membuat yang berikutnya. Berkas ujinya buatan sendiri, tanpa data mahasiswa.

| No | Pemesan | Berkas | Pengaturan | Yang diperiksa di kertas |
| --- | --- | --- | --- | --- |
| 1 | Tamu | `01-skripsi-margin-ub-2hal-bw.pdf` | Hitam putih, ukuran asli | Garis kalibrasi tepat 10 cm. Margin kiri 4, atas 4, kanan 3, bawah 3 cm. 2 lembar |
| 2 | Tamu | `02-grafik-praktikum-1hal-color.pdf` | Warna | Warna grafiknya bisa dibedakan. 1 lembar |
| 3 | Anggota | `03-handout-slide-4hal-2up.pdf` | Hitam putih, 2 halaman per lembar | Urutan halaman benar, tidak terpotong. 2 lembar |
| 4 | Anggota | `04-catatan-ringkas-4hal-4up-2x.pdf` | Hitam putih, 4 halaman per lembar, 2 rangkap | Masih terbaca. 2 lembar |
| 5 | Tamu | `05-makalah-besar-over45mb-2hal-color.pdf` | Warna | Berkas 4,64 MB tercetak utuh. 2 lembar |

- Nomor 1 menentukan. Kalau garisnya tidak 10 cm, berhenti dan catat ukurannya.
- Pesanan tamu perlu bukti bayar dan persetujuan petugas. Pesanan anggota langsung tercetak.

## 5. Coba saat ada gangguan
1. **Kertas habis:** kosongkan baki, lalu cetak nomor 2. Pesanannya harus berstatus perlu diperiksa petugas, bukan selesai.
2. **Internet putus:** cabut jaringan setelah kertas mulai keluar, tunggu selesai, lalu sambungkan lagi. Tidak boleh tercetak dua kali.
3. **Mati listrik:** nyalakan ulang komputer. Layanannya berjalan lagi sendiri, dan pesanan yang antre dilanjutkan.

## Hasil

| Uji | Tanggal | Kode pesanan | Lulus? | Catatan ukuran atau masalah |
| --- | --- | --- | --- | --- |
| 1 Margin | | | | |
| 2 Warna | | | | |
| 3 Dua halaman | | | | |
| 4 Empat halaman, dua rangkap | | | | |
| 5 Berkas besar | | | | |
| Kertas habis | | | | |
| Internet putus | | | | |
| Mati listrik | | | | |

Kalau semuanya lulus, Printing siap dipakai. Berkas uji ada di komputer pemilik, folder `ARSC/misc/kerja-claude/e2e-print-tests`.
