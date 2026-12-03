<?php
/** Halaman undangan untuk tamu. Link: /?to=kode-tamu  (atau /?nama=Nama+Bebas untuk link cepat). */
declare(strict_types=1);
require __DIR__ . '/inc/app.php';

$cfg = load_config();
$preview = isset($_GET['pratinjau']);
$kode = preg_replace('/[^a-z0-9-]/', '', strtolower((string)($_GET['to'] ?? ''))) ?? '';
$guest = null;
if ($kode !== '') {
    foreach (store_read('tamu', []) as $g) if ($g['kode'] === $kode) { $guest = $g; break; }
}
if ($guest && !$preview) {
    store_update('tamu', [], function (array &$all) use ($kode) {
        foreach ($all as &$t) if ($t['kode'] === $kode) { $t['dibuka'] = $t['dibuka'] ?: date('c'); $t['bukaKali'] = ($t['bukaKali'] ?? 0) + 1; }
    });
}
$guestName = $guest['nama'] ?? clean_text($_GET['nama'] ?? '', 60);
$showGift = $guest ? !empty($guest['hadiah']) : !empty($cfg['hadiah']['untukUmum']);

$pub = $cfg;
unset($pub['situs']);
$pub['hadiah']['rekening'] = $showGift ? $cfg['hadiah']['rekening'] : [];
// alamat rumah = data pribadi: hanya untuk tamu yang boleh melihat tanda kasih
$pub['hadiah']['kado'] = $showGift && $cfg['hadiah']['kado']['alamat'] !== '' ? $cfg['hadiah']['kado'] : null;
$pub['tamu'] = ['nama' => $guestName, 'kode' => $guest ? $kode : ''];
$pub['api'] = 'api.php';
$pub['offset'] = ZONA[$cfg['zona']] ?? '+07:00';
$pub['pratinjau'] = false;

$t = $cfg['tema'];
$pair = $cfg['pria']['panggilan'] . ' & ' . $cfg['wanita']['panggilan'];
$hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
$bulan = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
$ts = strtotime($cfg['tanggal'] . ' 12:00') ?: time();
$tglPanjang = $hari[(int)date('w', $ts)] . ', ' . (int)date('j', $ts) . ' ' . $bulan[(int)date('n', $ts)] . ' ' . date('Y', $ts);
$base = app_base_url($cfg);
$ogImg = $cfg['foto']['berdua'] ?: ($cfg['foto']['strip'][0] ?? '');
$v = fn($f) => '?v=' . @filemtime(__DIR__ . '/' . $f);
header('Referrer-Policy: same-origin');
header('X-Content-Type-Options: nosniff');
?><!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Undangan Pernikahan <?= h($pair) ?></title>
<meta name="description" content="<?= h(($guestName ? 'Kepada Yth. ' . $guestName . ' · ' : '') . $tglPanjang) ?>">
<meta property="og:type" content="website">
<meta property="og:title" content="Undangan Pernikahan <?= h($pair) ?>">
<meta property="og:description" content="<?= h(($guestName ? 'Kepada Yth. ' . $guestName . ' · ' : '') . $tglPanjang) ?>">
<?php if ($ogImg): ?><meta property="og:image" content="<?= h($base . '/' . $ogImg) ?>"><?php endif; ?>
<meta name="theme-color" content="<?= h($t['utama']) ?>">
<meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="<?= h(font_url($t)) ?>">
<?php if ($showGift): ?><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&family=Space+Mono:wght@700&display=swap"><?php endif; ?>
<link rel="stylesheet" href="assets/invite.css<?= $v('assets/invite.css') ?>">
<style>:root{--c:<?= $t['utama'] ?>;--paper:<?= $t['latar'] ?>;--ink:<?= $t['tinta'] ?>;--fh:"<?= $t['fontJudul'] ?>","Gochi Hand",cursive;--fb:"<?= $t['fontTeks'] ?>","Patrick Hand",system-ui,sans-serif;--fa:"<?= $t['fontArab'] ?>","Amiri",serif}</style>
</head>
<body class="locked<?= $t['kapital'] ? ' caps' : '' ?><?= $t['gerak'] ? '' : ' still' ?>">
<?php include __DIR__ . '/inc/view.php'; ?>
<script id="inv-data" type="application/json"><?= json_encode($pub, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<script src="assets/invite.js<?= $v('assets/invite.js') ?>"></script>
</body>
</html>
