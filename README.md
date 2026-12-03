# Undangan Digital Imron & Azizah

Aplikasi undangan pernikahan + panel admin. Ditulis dengan PHP murni, **tanpa database dan tanpa Composer**.
Semua data tersimpan sebagai file JSON di folder `data/`, sedangkan foto dan lagu ada di `uploads/`.

```
index.php            halaman undangan untuk tamu
api.php              simpan & tampilkan ucapan/RSVP
admin/               panel admin (/admin)
assets/              tampilan & animasi undangan
inc/                 kode inti (diblokir dari browser)
data/                data JSON (diblokir dari browser, wajib bisa ditulis PHP)
uploads/             foto & lagu hasil unggahan (wajib bisa ditulis PHP)
deploy/              contoh konfigurasi Nginx
```

## 1. Pasang di Ubuntu Server (Nginx + PHP-FPM)

```bash
sudo apt update
sudo apt install nginx php-fpm php-mbstring unzip
php -v                      # catat versinya, mis. 8.3
ls /run/php/                # catat nama socket, mis. php8.3-fpm.sock
```

Salin dan ekstrak paket ke server:

```bash
sudo mkdir -p /var/www/undangan
sudo unzip undangan-imron-azizah.zip -d /var/www/undangan
sudo chown -R www-data:www-data /var/www/undangan/data /var/www/undangan/uploads
sudo chmod -R 775 /var/www/undangan/data /var/www/undangan/uploads
```

Pasang konfigurasi Nginx:

```bash
sudo cp /var/www/undangan/deploy/nginx-undangan.conf /etc/nginx/sites-available/undangan
sudo nano /etc/nginx/sites-available/undangan     # ganti server_name & versi php-fpm
sudo ln -s /etc/nginx/sites-available/undangan /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

## 2. Naikkan batas unggah (wajib untuk lagu)

Bawaan PHP hanya mengizinkan 2 MB per berkas, sedangkan file lagu biasanya 3–10 MB.

```bash
sudo nano /etc/php/8.3/fpm/php.ini      # sesuaikan versi
#   upload_max_filesize = 20M
#   post_max_size = 25M
sudo systemctl restart php8.3-fpm
```

Foto sudah otomatis diperkecil oleh panel sebelum diunggah, jadi biasanya tidak terkena batas ini.

## 3a. Memakai Cloudflare Tunnel (disarankan bila server di jaringan lokal)

Tidak perlu certbot dan tidak perlu membuka port di router; HTTPS diurus Cloudflare.
Di dashboard Cloudflare: **Networking → Tunnels** → pilih tunnel server → tab **Routes** → **Add route** → **Published application**:

| Hostname | Service URL | Fungsi |
|---|---|---|
| `undangan.domainanda.com` | `http://localhost:80` | halaman undangan & panel admin |
| `ssh.domainanda.com` | `ssh://localhost:22` | masuk SSH dari luar kota (opsional) |

Sangat disarankan: lindungi `ssh.domainanda.com` dengan Cloudflare Access (aplikasi *self-hosted*, login kode OTP ke email Anda).

SSH dari laptop Windows (PowerShell):

```powershell
winget install --id Cloudflare.cloudflared
ssh -o ProxyCommand="cloudflared access ssh --hostname %h" user@ssh.domainanda.com
scp -o ProxyCommand="cloudflared access ssh --hostname %h" undangan-imron-azizah.zip user@ssh.domainanda.com:/tmp/
```

Aplikasi sudah membaca IP asli tamu dari header Cloudflare, jadi batas kirim ucapan tetap berlaku per tamu.

## 3b. Domain & HTTPS tanpa Cloudflare Tunnel

1. Di pengelola DNS domain Anda, buat **A record** (mis. `undangan`) yang mengarah ke **IP publik** server.
2. Bila server ada di jaringan rumah/kantor (IP `192.168.x.x`), arahkan port **80** dan **443** di router ke IP server itu,
   atau gunakan Cloudflare Tunnel bila ISP tidak memberi IP publik.
3. Pasang sertifikat HTTPS gratis:

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d undangan.domainanda.com
```

## 4. Mulai pakai

1. Buka `https://undangan.domainanda.com/admin`
2. Saat pertama kali dibuka, buat sandi admin (minimal 8 karakter).
3. Data mempelai, resepsi, dan love story sudah terisi. Unggah foto & lagu di tab **Foto & Lagu**.
   Foto untuk bingkai sampul: *Bingkai sampul kiri* = foto pria, *Bingkai sampul kanan* = foto wanita.
   Setelah memilih foto, geser/perbesar (bisa dicubit di HP) agar wajah pas di bingkai, lalu tekan *Pakai foto ini*.
4. Isi nomor rekening di tab **Rekening**.
5. Tambahkan tamu di tab **Tamu & Kirim**, lalu tekan **Kirim WA** untuk tiap tamu.

## Cara kerja fitur

**Link per tamu.** Setiap nama mendapat link unik, mis. `https://undangan.domainanda.com/?to=ibu-siti-rahma-1rmz`.
Nama tamu muncul di sampul, dan panel mencatat kapan link dikirim, kapan dibuka, dan apakah tamu konfirmasi hadir.
Ada juga link umum tanpa nama (untuk grup WA/status) dan link cepat `/?nama=Nama+Bebas`.

**Rekening per tamu.** Sakelar *Rekening* di tiap tamu menentukan apakah bagian Tanda Kasih tampil.
Untuk tamu yang sakelarnya mati, data rekening sama sekali tidak dikirim ke browser mereka (tidak sekadar disembunyikan).
Bisa diatur massal: centang beberapa tamu → *Rekening ON/OFF*. Link umum mengikuti setelan di tab Rekening.

**Tambah tamu sekaligus.** Tulis satu nama per baris. Tambahkan nomor WA setelah `|` agar tombol Kirim WA langsung
membuka chat orang itu, mis. `Ibu Siti | 081234567890`. Tanpa nomor, WhatsApp akan meminta Anda memilih kontak.

**Pesan WA** bisa diubah di tab Setelan. Kode `{nama}`, `{link}`, `{mempelai}`, `{tanggal}` otomatis diganti.

**Tampilan.** Warna (9 pilihan siap pakai + bebas), font judul/teks/Arab, huruf kapital, dan animasi bisa diatur di tab Tampilan.
Semua teks di undangan juga bisa diubah di sana.

**Lagu.** Diputar saat tamu menekan tombol putar. Bila sakelar *Putar otomatis* dinyalakan, lagu mulai saat tombol buka undangan ditekan.

## Cadangan & pembaruan

- Cadangkan cukup folder `data/` dan `uploads/`.
- Untuk memperbarui kode, timpa semua file **kecuali** `data/` dan `uploads/`.

## Keamanan yang sudah disiapkan

- Sandi admin disimpan sebagai hash (bcrypt), dikunci 10 menit setelah 5 kali salah.
- Semua aksi admin memakai token CSRF; cookie sesi HttpOnly + SameSite=Strict.
- Folder `data/` dan `inc/` diblokir dari browser; skrip di `uploads/` tidak bisa dijalankan.
- Unggahan dicek jenis aslinya (bukan dari nama file) dan diberi nama acak.
- Form ucapan dibatasi 3 kiriman per 10 menit per perangkat dan punya jebakan bot.

Server Apache juga didukung melalui file `.htaccess` yang sudah disertakan.
