<?php
/** API panel admin. Semua aksi (kecuali setup/login) wajib login + token CSRF. */
declare(strict_types=1);
require dirname(__DIR__) . '/inc/app.php';
start_session();
header('Cache-Control: no-store');

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$in = [];
if ($method === 'POST') {
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    $in = str_contains($ct, 'application/json') ? (json_decode((string)file_get_contents('php://input'), true) ?: []) : $_POST;
    if (empty($_FILES) && $ct !== '' && !str_contains($ct, 'application/json') && ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0 && !$_POST) {
        json_out(['ok' => false, 'error' => 'Berkas melebihi batas unggah server (post_max_size). Lihat README bagian batas unggah.'], 413);
    }
    check_csrf();
}

/* ---------- masuk ---------- */
if ($action === 'setup') {
    if (is_file(store_path('auth'))) json_out(['ok' => false, 'error' => 'Sandi admin sudah dibuat. Silakan masuk.'], 409);
    $p = (string)($in['sandi'] ?? '');
    if (mb_strlen($p) < 8) json_out(['ok' => false, 'error' => 'Sandi minimal 8 karakter.'], 422);
    store_write('auth', ['hash' => password_hash($p, PASSWORD_DEFAULT), 'gagal' => 0, 'kunci' => 0]);
    session_regenerate_id(true);
    $_SESSION['admin'] = true;
    json_out(['ok' => true]);
}
if ($action === 'login') {
    $a = store_read('auth', null);
    if (!$a) json_out(['ok' => false, 'error' => 'Sandi admin belum dibuat.'], 409);
    if (($a['kunci'] ?? 0) > time()) json_out(['ok' => false, 'error' => 'Terlalu banyak percobaan. Coba lagi 10 menit lagi.'], 429);
    if (password_verify((string)($in['sandi'] ?? ''), $a['hash'])) {
        store_update('auth', [], function (array &$x) { $x['gagal'] = 0; $x['kunci'] = 0; });
        session_regenerate_id(true);
        $_SESSION['admin'] = true;
        json_out(['ok' => true]);
    }
    store_update('auth', [], function (array &$x) {
        $x['gagal'] = ($x['gagal'] ?? 0) + 1;
        if ($x['gagal'] >= 5) { $x['kunci'] = time() + 600; $x['gagal'] = 0; }
    });
    usleep(400000);
    json_out(['ok' => false, 'error' => 'Sandi salah.'], 401);
}
if (!is_admin()) json_out(['ok' => false, 'error' => 'Sesi berakhir. Silakan masuk lagi.'], 401);

/* ---------- helper tamu ---------- */
function norm_hp(string $s): string
{
    $d = preg_replace('/\D+/', '', $s) ?? '';
    if ($d === '') return '';
    if (str_starts_with($d, '0')) $d = '62' . substr($d, 1);
    elseif (str_starts_with($d, '8')) $d = '62' . $d;
    return substr($d, 0, 16);
}
function guests_out(): void
{
    json_out(['ok' => true, 'tamu' => store_read('tamu', [])]);
}

switch ($action) {
    case 'data':
        $cfg = load_config();
        json_out([
            'ok' => true,
            'config' => $cfg,
            'tamu' => store_read('tamu', []),
            'ucapan' => array_reverse(store_read('ucapan', [])),
            'base' => app_base_url($cfg),
            'batas' => ['upload' => ini_get('upload_max_filesize'), 'post' => ini_get('post_max_size')],
        ]);

    case 'simpan':
        $c = sanitize_config(is_array($in['config'] ?? null) ? $in['config'] : []);
        store_write('config', $c);
        json_out(['ok' => true, 'config' => $c, 'base' => app_base_url($c)]);

    case 'unggah':
        $f = $_FILES['berkas'] ?? null;
        $jenis = ($_POST['jenis'] ?? '') === 'audio' ? 'audio' : 'gambar';
        if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) {
            $e = $f['error'] ?? -1;
            $msg = in_array($e, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)
                ? 'Berkas melebihi batas unggah server (' . ini_get('upload_max_filesize') . '). Lihat README bagian batas unggah.'
                : 'Gagal mengunggah berkas.';
            json_out(['ok' => false, 'error' => $msg], 400);
        }
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
        $types = $jenis === 'gambar'
            ? ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif']
            : ['audio/mpeg' => 'mp3', 'audio/mp3' => 'mp3', 'audio/mp4' => 'm4a', 'audio/x-m4a' => 'm4a', 'video/mp4' => 'm4a', 'audio/aac' => 'aac', 'audio/ogg' => 'ogg', 'audio/x-hx-aac-adts' => 'aac'];
        $max = $jenis === 'gambar' ? 8 * 1024 * 1024 : 20 * 1024 * 1024;
        if (!isset($types[$mime])) json_out(['ok' => false, 'error' => $jenis === 'gambar' ? 'Format foto harus JPG, PNG, WEBP, atau GIF.' : 'Format lagu harus MP3, M4A, AAC, atau OGG.'], 415);
        if ($f['size'] > $max) json_out(['ok' => false, 'error' => 'Ukuran berkas terlalu besar (maks ' . ($max >> 20) . ' MB).'], 413);
        $name = ($jenis === 'gambar' ? 'foto-' : 'lagu-') . date('ymd') . '-' . bin2hex(random_bytes(5)) . '.' . $types[$mime];
        if (!move_uploaded_file($f['tmp_name'], UPLOAD_DIR . '/' . $name)) json_out(['ok' => false, 'error' => 'Folder uploads/ tidak bisa ditulis.'], 500);
        @chmod(UPLOAD_DIR . '/' . $name, 0644);
        json_out(['ok' => true, 'path' => 'uploads/' . $name]);

    case 'tamu_tambah':
        $lines = preg_split('/\R/', (string)($in['nama'] ?? '')) ?: [];
        $grup = clean_text($in['grup'] ?? '', 40);
        $hadiah = filter_var($in['hadiah'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $added = store_update('tamu', [], function (array &$g) use ($lines, $grup, $hadiah) {
            $codes = array_flip(array_column($g, 'kode'));
            $n = 0;
            foreach ($lines as $line) {
                $parts = preg_split('/\s*[|;]\s*/', trim($line));
                $nama = clean_text($parts[0] ?? '', 80);
                if ($nama === '') continue;
                $kode = new_code($nama, $codes);
                $codes[$kode] = 1;
                $g[] = ['id' => bin2hex(random_bytes(6)), 'kode' => $kode, 'nama' => $nama, 'grup' => $grup, 'hp' => norm_hp($parts[1] ?? ''),
                    'hadiah' => $hadiah, 'dibuat' => date('c'), 'dikirim' => null, 'dibuka' => null, 'bukaKali' => 0, 'rsvp' => null];
                if (++$n >= 1000) break;
            }
            return $n;
        });
        if (!$added) json_out(['ok' => false, 'error' => 'Tulis minimal satu nama tamu.'], 422);
        guests_out();

    case 'tamu_ubah':
        $id = (string)($in['id'] ?? '');
        store_update('tamu', [], function (array &$g) use ($id, $in) {
            foreach ($g as &$t) {
                if ($t['id'] !== $id) continue;
                if (isset($in['nama'])) { $n = clean_text($in['nama'], 80); if ($n !== '') $t['nama'] = $n; }
                if (isset($in['grup'])) $t['grup'] = clean_text($in['grup'], 40);
                if (isset($in['hp'])) $t['hp'] = norm_hp((string)$in['hp']);
                if (isset($in['hadiah'])) $t['hadiah'] = filter_var($in['hadiah'], FILTER_VALIDATE_BOOLEAN);
            }
        });
        guests_out();

    case 'tamu_massal':
        $ids = array_flip(array_map('strval', (array)($in['ids'] ?? [])));
        $op = (string)($in['op'] ?? '');
        store_update('tamu', [], function (array &$g) use ($ids, $op, $in) {
            if ($op === 'hapus') { $g = array_values(array_filter($g, fn($t) => !isset($ids[$t['id']]))); return; }
            foreach ($g as &$t) {
                if (!isset($ids[$t['id']])) continue;
                if ($op === 'rekening_on') $t['hadiah'] = true;
                if ($op === 'rekening_off') $t['hadiah'] = false;
                if ($op === 'grup') $t['grup'] = clean_text($in['grup'] ?? '', 40);
                if ($op === 'reset_kirim') $t['dikirim'] = null;
            }
        });
        guests_out();

    case 'tamu_kirim':
        $id = (string)($in['id'] ?? '');
        store_update('tamu', [], function (array &$g) use ($id) {
            foreach ($g as &$t) if ($t['id'] === $id) $t['dikirim'] = date('c');
        });
        guests_out();

    case 'ucapan_hapus':
        $id = (string)($in['id'] ?? '');
        store_update('ucapan', [], function (array &$w) use ($id) { $w = array_values(array_filter($w, fn($x) => $x['id'] !== $id)); });
        json_out(['ok' => true, 'ucapan' => array_reverse(store_read('ucapan', []))]);

    case 'sandi':
        $a = store_read('auth', null);
        if (!$a || !password_verify((string)($in['lama'] ?? ''), $a['hash'])) json_out(['ok' => false, 'error' => 'Sandi lama salah.'], 401);
        $b = (string)($in['baru'] ?? '');
        if (mb_strlen($b) < 8) json_out(['ok' => false, 'error' => 'Sandi baru minimal 8 karakter.'], 422);
        store_update('auth', [], function (array &$x) use ($b) { $x['hash'] = password_hash($b, PASSWORD_DEFAULT); });
        json_out(['ok' => true]);

    case 'keluar':
        $_SESSION = [];
        session_destroy();
        json_out(['ok' => true]);

    case 'ekspor':
        check_csrf();
        $cfg = load_config();
        $base = app_base_url($cfg);
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="daftar-tamu-' . date('Ymd') . '.csv"');
        $out = fopen('php://output', 'w');
        fwrite($out, "\xEF\xBB\xBF");
        $cell = fn($v) => preg_match('/^[=+\-@\t\r]/', (string)$v) ? "'" . $v : (string)$v;
        fputcsv($out, ['Nama', 'Grup', 'No. WhatsApp', 'Rekening', 'Link undangan', 'Dikirim', 'Dibuka', 'Kehadiran']);
        foreach (store_read('tamu', []) as $t) {
            fputcsv($out, [$cell($t['nama']), $cell($t['grup']), $t['hp'], $t['hadiah'] ? 'Ya' : 'Tidak', $base . '/?to=' . $t['kode'],
                $t['dikirim'] ? date('d/m/Y H:i', strtotime($t['dikirim'])) : '', $t['dibuka'] ? date('d/m/Y H:i', strtotime($t['dibuka'])) : '',
                $t['rsvp']['hadir'] ?? '']);
        }
        exit;
}

json_out(['ok' => false, 'error' => 'Aksi tidak dikenali.'], 400);
