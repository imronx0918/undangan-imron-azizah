<?php
declare(strict_types=1);
require dirname(__DIR__) . '/inc/app.php';
start_session();
$hasAuth = is_file(store_path('auth'));
$logged = is_admin();
$csrf = csrf_token();
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
$v = fn($f) => '?v=' . @filemtime(__DIR__ . '/' . $f);
?><!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="csrf" content="<?= h($csrf) ?>">
<title>Panel Undangan</title>
<link rel="stylesheet" href="admin.css<?= $v('admin.css') ?>">
</head>
<body>
<?php if (!$logged): ?>
<main class="auth">
  <form class="card" id="authForm" data-mode="<?= $hasAuth ? 'login' : 'setup' ?>">
    <h1>Panel Undangan</h1>
    <?php if ($hasAuth): ?>
      <p class="muted">Masukkan sandi admin.</p>
      <label>Sandi<input type="password" name="sandi" autocomplete="current-password" required autofocus></label>
      <button class="btn" type="submit">Masuk</button>
    <?php else: ?>
      <p class="muted">Pertama kali dibuka. Buat sandi admin (minimal 8 karakter) untuk mengamankan panel ini.</p>
      <label>Sandi baru<input type="password" name="sandi" autocomplete="new-password" minlength="8" required autofocus></label>
      <label>Ulangi sandi<input type="password" name="ulang" autocomplete="new-password" minlength="8" required></label>
      <button class="btn" type="submit">Buat sandi &amp; masuk</button>
    <?php endif; ?>
    <p class="err" id="authErr" role="alert"></p>
  </form>
</main>
<?php else: ?>
<header class="top">
  <strong>Panel Undangan</strong>
  <a class="btn ghost sm" id="viewLink" href="../?pratinjau=1" target="_blank" rel="noopener">Lihat undangan</a>
</header>
<nav class="tabs" id="tabs">
  <button data-tab="tamu" class="on">Tamu &amp; Kirim</button>
  <button data-tab="mempelai">Mempelai</button>
  <button data-tab="acara">Acara</button>
  <button data-tab="kisah">Love Story</button>
  <button data-tab="media">Foto &amp; Lagu</button>
  <button data-tab="tampilan">Tampilan</button>
  <button data-tab="rekening">Rekening</button>
  <button data-tab="ucapan">Ucapan</button>
  <button data-tab="setelan">Setelan</button>
</nav>

<main class="wrap">
  <!-- TAMU -->
  <section class="tab on" id="t-tamu">
    <div class="stats" id="stats"></div>
    <details class="card" id="addBox" open>
      <summary>Tambah tamu</summary>
      <label>Nama tamu, satu nama per baris
        <textarea id="gNames" rows="5" placeholder="Bapak Ahmad Fauzi&#10;Ibu Siti Rahma | 081234567890&#10;Keluarga Pak RT"></textarea></label>
      <p class="hint">Opsional: tambahkan nomor WhatsApp setelah tanda <b>|</b> agar tombol Kirim WA langsung membuka chat orang tersebut.</p>
      <label>Grup (opsional)<input id="gGroup" list="groupList" maxlength="40" placeholder="mis. Teman kampus, Keluarga, Guru"></label>
      <datalist id="groupList"></datalist>
      <label class="sw"><input type="checkbox" id="gGift"><span>Tampilkan rekening untuk tamu-tamu ini</span></label>
      <button class="btn" id="gAdd" type="button">Tambah ke daftar</button>
    </details>

    <div class="card general">
      <div><b>Link umum</b> <span class="muted">(tanpa nama, untuk grup WA atau status)</span><code id="genLink"></code></div>
      <div class="acts"><button class="btn ghost sm" id="genCopy" type="button">Salin link</button><a class="btn sm wa" id="genWa" target="_blank" rel="noopener">Bagikan ke WA</a></div>
    </div>

    <div class="tools">
      <input type="search" id="gSearch" placeholder="Cari nama…" aria-label="Cari nama tamu">
      <select id="gFilter" aria-label="Saring status">
        <option value="">Semua</option><option value="belum">Belum dikirim</option><option value="kirim">Sudah dikirim</option><option value="buka">Sudah dibuka</option><option value="hadir">Konfirmasi hadir</option><option value="rek">Dengan rekening</option><option value="norek">Tanpa rekening</option>
      </select>
      <select id="gGroupF" aria-label="Saring grup"></select>
    </div>
    <div class="bulk" id="bulk" hidden>
      <label class="sw"><input type="checkbox" id="selAll"><span id="selCount">0 dipilih</span></label>
      <button class="btn sm ghost" data-bulk="rekening_on" type="button">Rekening ON</button>
      <button class="btn sm ghost" data-bulk="rekening_off" type="button">Rekening OFF</button>
      <button class="btn sm danger" data-bulk="hapus" type="button">Hapus</button>
    </div>
    <ul class="glist" id="glist"></ul>
    <p class="muted center" id="gEmpty" hidden>Belum ada tamu. Tambahkan nama di atas.</p>
    <div class="row-end"><button class="btn ghost sm" id="gExport" type="button">Unduh daftar link (CSV)</button></div>
  </section>

  <!-- MEMPELAI -->
  <section class="tab" id="t-mempelai">
    <div class="card"><h2>Mempelai pria</h2>
      <div class="grid2"><label>Nama panggilan<input data-k="pria.panggilan"></label><label>Nama lengkap<input data-k="pria.lengkap"></label></div>
      <label>Keterangan<input data-k="pria.keterangan" placeholder="Putra ke-3 dari"></label>
      <div class="grid2"><label>Nama ayah<input data-k="pria.ayah"></label><label>Nama ibu<input data-k="pria.ibu"></label></div>
    </div>
    <div class="card"><h2>Mempelai wanita</h2>
      <div class="grid2"><label>Nama panggilan<input data-k="wanita.panggilan"></label><label>Nama lengkap<input data-k="wanita.lengkap"></label></div>
      <label>Keterangan<input data-k="wanita.keterangan" placeholder="Putri pertama dari"></label>
      <div class="grid2"><label>Nama ayah<input data-k="wanita.ayah"></label><label>Nama ibu<input data-k="wanita.ibu"></label></div>
    </div>
    <div class="card"><h2>Penutup</h2>
      <label>Nama keluarga (satu baris per keluarga)<textarea data-k="teks.keluarga" rows="3"></textarea></label>
    </div>
  </section>

  <!-- ACARA -->
  <section class="tab" id="t-acara">
    <div class="card"><h2>Tanggal utama</h2>
      <p class="hint">Dipakai untuk hitung mundur, kalender, dan tulisan "See you on".</p>
      <div class="grid3"><label>Tanggal<input type="date" data-k="tanggal"></label><label>Jam<input type="time" data-k="jam"></label>
        <label>Zona<select data-k="zona"><option>WIB</option><option>WITA</option><option>WIT</option></select></label></div>
    </div>
    <div id="evList"></div>
    <button class="btn ghost" data-add="acara" type="button">+ Tambah acara</button>
  </section>

  <!-- LOVE STORY -->
  <section class="tab" id="t-kisah">
    <div class="card">
      <label class="sw"><input type="checkbox" data-k="kisah.aktif"><span>Tampilkan Love Story</span></label>
      <label>Judul bagian<input data-k="kisah.judul"></label>
    </div>
    <div id="babList"></div>
    <button class="btn ghost" data-add="kisah.bab" type="button">+ Tambah bab cerita</button>
  </section>

  <!-- FOTO & LAGU -->
  <section class="tab" id="t-media">
    <div class="card"><h2>Foto</h2>
      <p class="hint">Setelah memilih foto, Anda bisa menggeser dan memperbesar foto agar pas di bingkainya. Foto otomatis diperkecil supaya undangan cepat dibuka.</p>
      <div class="slots">
        <div class="slot" data-up="foto.pria" data-aspect="0.85" data-label="Bingkai sampul kiri: foto pria"></div>
        <div class="slot" data-up="foto.wanita" data-aspect="0.85" data-label="Bingkai sampul kanan: foto wanita"></div>
        <div class="slot wide" data-up="foto.berdua" data-aspect="0.8025" data-label="Foto berdua (Bride &amp; Groom)"></div>
        <div class="slot" data-up="foto.strip.0" data-aspect="1.163" data-label="Strip foto 1"></div>
        <div class="slot" data-up="foto.strip.1" data-aspect="1.163" data-label="Strip foto 2"></div>
        <div class="slot" data-up="foto.strip.2" data-aspect="1.163" data-label="Strip foto 3"></div>
        <div class="slot" data-up="foto.sampulMusik" data-aspect="1" data-label="Sampul lagu (opsional)"></div>
      </div>
    </div>
    <div class="card"><h2>Lagu</h2>
      <div class="slot audio" data-up="musik.file" data-kind="audio" data-label="Berkas lagu (MP3/M4A)"></div>
      <div class="grid2"><label>Judul lagu<input data-k="musik.judul"></label><label>Penyanyi<input data-k="musik.artis"></label></div>
      <label class="sw"><input type="checkbox" data-k="musik.otomatis"><span>Putar otomatis saat tamu menekan tombol buka undangan</span></label>
      <p class="hint" id="limitInfo"></p>
    </div>
  </section>

  <!-- TAMPILAN -->
  <section class="tab" id="t-tampilan">
    <div class="card"><h2>Warna</h2>
      <div class="presets" id="presets"></div>
      <div class="grid3"><label>Utama<input type="color" data-k="tema.utama"></label><label>Latar<input type="color" data-k="tema.latar"></label><label>Teks<input type="color" data-k="tema.tinta"></label></div>
    </div>
    <div class="card"><h2>Font</h2>
      <div class="grid3"><label>Judul<select data-k="tema.fontJudul" id="fJ"></select></label><label>Teks<select data-k="tema.fontTeks" id="fT"></select></label><label>Arab<select data-k="tema.fontArab" id="fA"></select></label></div>
      <label class="sw"><input type="checkbox" data-k="tema.kapital"><span>Judul huruf kapital semua</span></label>
      <label class="sw"><input type="checkbox" data-k="tema.gerak"><span>Animasi &amp; transisi aktif</span></label>
    </div>
    <div class="pv" id="pv" aria-label="Contoh tampilan">
      <p class="pv-t">We are getting married</p>
      <p class="pv-n" id="pvN"></p>
      <p class="pv-a">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
      <p class="pv-b">Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i.</p>
      <span class="pv-btn">Open Invitation</span>
    </div>
    <div class="card"><h2>Teks</h2>
      <label>Judul sampul (Enter untuk baris baru)<textarea data-k="teks.sampul" rows="3"></textarea></label>
      <div class="grid2"><label>Tombol buka<input data-k="teks.tombol"></label><label>Save the date<input data-k="teks.saveDate"></label>
        <label>Hitung mundur<input data-k="teks.bigDay"></label><label>See you on<input data-k="teks.seeYou"></label></div>
      <label>Salam pembuka<input data-k="teks.salam"></label>
      <label>Kalimat pembuka<textarea data-k="teks.pembuka" rows="3"></textarea></label>
      <label>Kalimat setelah acara<textarea data-k="teks.penutup" rows="3"></textarea></label>
      <label>Ucapan terima kasih<textarea data-k="teks.terimaKasih" rows="2"></textarea></label>
      <label>Salam penutup<input data-k="teks.salamPenutup"></label>
    </div>
    <div class="card"><h2>Ayat</h2>
      <label class="sw"><input type="checkbox" data-k="ayat.aktif"><span>Tampilkan ayat</span></label>
      <label>Teks<textarea data-k="ayat.teks" rows="4"></textarea></label>
      <label>Sumber<input data-k="ayat.sumber"></label>
    </div>
  </section>

  <!-- REKENING -->
  <section class="tab" id="t-rekening">
    <div class="card">
      <p class="hint">Rekening hanya tampil untuk tamu yang sakelar <b>Rekening</b>-nya menyala di tab Tamu. Tamu lain sama sekali tidak menerima data rekening.</p>
      <label>Judul bagian<input data-k="hadiah.judul"></label>
      <label>Kalimat pengantar<textarea data-k="hadiah.teks" rows="3"></textarea></label>
      <label class="sw"><input type="checkbox" data-k="hadiah.untukUmum"><span>Tampilkan juga di link umum (tanpa nama)</span></label>
      <label>Catatan untuk tamu tanpa rekening (opsional, kosongkan bila tidak perlu)<textarea data-k="hadiah.catatanTanpa" rows="2"></textarea></label>
    </div>
    <div id="rekList"></div>
    <button class="btn ghost" data-add="hadiah.rekening" type="button">+ Tambah rekening / e-wallet</button>
    <div class="card" style="margin-top:14px">
      <p class="hint"><b>Alamat kirim kado</b> — tampil di bawah rekening untuk tamu yang sama. Kosongkan alamat bila tidak ingin ditampilkan.</p>
      <div class="grid2"><label>Nama penerima<input data-k="hadiah.kado.penerima" placeholder="Rofi'atul Azizah"></label><label>No. HP penerima (opsional)<input data-k="hadiah.kado.telepon" inputmode="tel" placeholder="08xxxxxxxxxx"></label></div>
      <label>Alamat lengkap<textarea data-k="hadiah.kado.alamat" rows="3" placeholder="Jalan, RT/RW, desa, kecamatan, kabupaten, provinsi, kode pos"></textarea></label>
    </div>
  </section>

  <!-- UCAPAN -->
  <section class="tab" id="t-ucapan">
    <div class="stats" id="wStats"></div>
    <ul class="wlist" id="wlist"></ul>
  </section>

  <!-- SETELAN -->
  <section class="tab" id="t-setelan">
    <div class="card"><h2>Pesan WhatsApp</h2>
      <p class="hint">Kode yang otomatis diganti: <code>{nama}</code> <code>{link}</code> <code>{mempelai}</code> <code>{tanggal}</code>. Tanda *bintang* = huruf tebal di WhatsApp.</p>
      <textarea data-k="situs.pesanWA" rows="12"></textarea>
    </div>
    <div class="card"><h2>Alamat situs</h2>
      <p class="hint">Kosongkan agar otomatis. Isi bila link tamu salah, mis. <code>https://undangan.domainanda.com</code></p>
      <input data-k="situs.urlDasar" type="url" placeholder="https://">
    </div>
    <form class="card" id="pwForm"><h2>Ganti sandi</h2>
      <div class="grid2"><label>Sandi lama<input type="password" name="lama" autocomplete="current-password" required></label><label>Sandi baru<input type="password" name="baru" autocomplete="new-password" minlength="8" required></label></div>
      <button class="btn ghost" type="submit">Simpan sandi</button>
    </form>
    <button class="btn danger" id="logout" type="button">Keluar</button>
  </section>
</main>

<div class="savebar" id="savebar" hidden><span>Ada perubahan yang belum disimpan</span><button class="btn" id="save" type="button">Simpan</button></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>

<dialog id="cropDlg">
  <form method="dialog">
    <h2>Atur posisi foto</h2>
    <p class="hint">Geser foto dengan jari/mouse. Perbesar dengan penggeser di bawah.</p>
    <div class="crop-box" id="cropBox"><img id="cropImg" alt="" draggable="false"></div>
    <label>Perbesar<input type="range" id="cropZoom" min="1" max="4" step="0.01" value="1"></label>
    <div class="acts end"><button class="btn ghost" value="batal" type="submit">Batal</button><button class="btn" value="ok" type="submit">Pakai foto ini</button></div>
  </form>
</dialog>
<dialog id="dlg">
  <form method="dialog" id="dlgForm">
    <h2>Ubah tamu</h2>
    <label>Nama<input name="nama" maxlength="80" required></label>
    <label>Grup<input name="grup" list="groupList" maxlength="40"></label>
    <label>No. WhatsApp<input name="hp" inputmode="tel" placeholder="0812…"></label>
    <label class="sw"><input type="checkbox" name="hadiah"><span>Tampilkan rekening</span></label>
    <p class="hint">Link: <code id="dlgLink"></code></p>
    <div class="acts">
      <a class="btn ghost sm" id="dlgView" target="_blank" rel="noopener">Lihat sebagai tamu ini</a>
      <button class="btn danger sm" value="hapus" type="button" id="dlgDel">Hapus</button>
    </div>
    <div class="acts end"><button class="btn ghost" value="batal" formnovalidate>Batal</button><button class="btn" value="simpan" id="dlgSave">Simpan</button></div>
  </form>
</dialog>
<script id="boot" type="application/json"><?= json_encode(['fonts' => ['judul' => FONT_JUDUL, 'teks' => FONT_TEKS, 'arab' => FONT_ARAB]], JSON_HEX_TAG) ?></script>
<?php endif; ?>
<script src="admin.js<?= $v('admin.js') ?>"></script>
</body>
</html>
