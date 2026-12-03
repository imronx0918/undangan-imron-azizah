<?php
/** API publik: daftar ucapan (GET ?action=ucapan) dan kirim ucapan/RSVP (POST ?action=kirim). */
declare(strict_types=1);
require __DIR__ . '/inc/app.php';

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' && $action === 'ucapan') {
    $w = store_read('ucapan', []);
    $data = array_map(fn($x) => ['nama' => $x['nama'], 'hadir' => $x['hadir'], 'ucapan' => $x['ucapan'], 'waktu' => $x['waktu']], array_reverse($w));
    json_out([
        'ok' => true,
        'jumlah' => count($w),
        'hadir' => count(array_filter($w, fn($x) => $x['hadir'] === 'hadir')),
        'data' => array_slice($data, 0, 300),
    ]);
}

if ($method === 'POST' && $action === 'kirim') {
    $in = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($in)) $in = $_POST;
    if (!empty($in['website'])) json_out(['ok' => true]); // jebakan bot

    $nama = clean_text($in['nama'] ?? '', 60);
    $ucapan = clean_text($in['ucapan'] ?? '', 500);
    $hadir = in_array($in['hadir'] ?? '', ['hadir', 'tidak'], true) ? $in['hadir'] : '';
    $kode = preg_replace('/[^a-z0-9-]/', '', strtolower((string)($in['kode'] ?? ''))) ?? '';
    if ($nama === '' || $hadir === '') json_out(['ok' => false, 'error' => 'Nama dan konfirmasi kehadiran wajib diisi.'], 422);

    // batas kirim: maksimal 3 ucapan per 10 menit per perangkat/IP
    $ip = ip_key();
    $allowed = store_update('batas', [], function (array &$b) use ($ip) {
        $now = time();
        foreach ($b as $k => $list) {
            $b[$k] = array_values(array_filter($list, fn($t) => $t > $now - 600));
            if (!$b[$k]) unset($b[$k]);
        }
        if (count($b[$ip] ?? []) >= 3) return false;
        $b[$ip][] = $now;
        return true;
    });
    if (!$allowed) json_out(['ok' => false, 'error' => 'Terlalu banyak kiriman. Coba lagi beberapa menit lagi.'], 429);

    store_update('ucapan', [], function (array &$w) use ($nama, $hadir, $ucapan, $kode) {
        $w[] = ['id' => bin2hex(random_bytes(6)), 'nama' => $nama, 'hadir' => $hadir, 'ucapan' => $ucapan, 'kode' => $kode, 'waktu' => date('c')];
        if (count($w) > 3000) array_shift($w);
    });
    if ($kode !== '') {
        store_update('tamu', [], function (array &$g) use ($kode, $hadir) {
            foreach ($g as &$t) if ($t['kode'] === $kode) $t['rsvp'] = ['hadir' => $hadir, 'waktu' => date('c')];
        });
    }
    json_out(['ok' => true]);
}

json_out(['ok' => false, 'error' => 'Permintaan tidak dikenali.'], 400);
