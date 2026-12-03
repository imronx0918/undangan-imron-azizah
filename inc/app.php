<?php
/**
 * Inti aplikasi undangan: penyimpanan JSON, sesi admin, sanitasi data.
 * Tidak butuh database. Semua data ada di folder /data (wajib bisa ditulis oleh PHP).
 */
declare(strict_types=1);

date_default_timezone_set('Asia/Jakarta');
mb_internal_encoding('UTF-8');

define('APP_ROOT', dirname(__DIR__));
define('DATA_DIR', APP_ROOT . '/data');
define('UPLOAD_DIR', APP_ROOT . '/uploads');

const FONT_JUDUL = ['Gochi Hand', 'Caveat Brush', 'Kalam', 'Patrick Hand', 'Amatic SC', 'Pacifico', 'Dancing Script', 'Great Vibes', 'Playfair Display', 'Cormorant Garamond', 'Poppins'];
const FONT_TEKS  = ['Patrick Hand', 'Kalam', 'Caveat', 'Nunito', 'Quicksand', 'Poppins', 'Lora'];
const FONT_ARAB  = ['Amiri', 'Scheherazade New', 'Lateef', 'Reem Kufi'];
const ZONA = ['WIB' => '+07:00', 'WITA' => '+08:00', 'WIT' => '+09:00'];

/* ---------- data bawaan (dipakai saat pertama kali dijalankan) ---------- */
function default_config(): array
{
    return [
        'pria'   => ['panggilan' => 'Imron', 'lengkap' => 'Imron Rosadi', 'keterangan' => 'Putra ke-3 dari', 'ayah' => 'Bapak Toha', 'ibu' => 'Ibu Umi Fatonah'],
        'wanita' => ['panggilan' => 'Azizah', 'lengkap' => "Rofi'atul Azizah", 'keterangan' => 'Putri pertama dari', 'ayah' => 'Bapak M Khusen', 'ibu' => 'Ibu Aminatul Afifah'],
        'tanggal' => '2026-12-27',
        'jam' => '08:00',
        'zona' => 'WIB',
        'acara' => [[
            'nama' => 'Resepsi', 'tanggal' => '2026-12-27', 'mulai' => '08:00', 'selesai' => '',
            'tempat' => 'Desa Lubuk Harjo',
            'alamat' => 'Kecamatan Belitang Madang Raya, Kabupaten Ogan Komering Ulu Timur, Sumatera Selatan',
            'maps' => 'https://maps.app.goo.gl/QtoYMp49gTsqqHw69?g_st=ac',
        ]],
        'kisah' => [
            'aktif' => true,
            'judul' => 'Love Story',
            'bab' => [
                ['tahun' => '2020', 'judul' => 'Tumbuh di Ruang yang Sama', 'isi' => 'Kisah kami tidak dimulai dengan tatapan yang dramatis, melainkan dari kesederhanaan. Ruang kelas perkuliahan di tahun 2020 menjadi saksi pertemuan pertama kami. Saat itu, kami hanya dua orang yang menuntut ilmu di bangku yang sama, tanpa pernah menyangka bahwa garis takdir perlahan mulai bersinggungan.'],
                ['tahun' => '2021', 'judul' => 'Jarak, Rindu, dan Sebuah Pengakuan', 'isi' => 'Kedekatan kami mulai terajut utuh. Dengan segala keterbatasannya, komunikasi tidak bisa dilakukan setiap saat. Pesan-pesan di Messenger dan waktu luang yang sangat terbatas justru membuat setiap sapaan terasa begitu berharga. Hingga akhirnya, di momen libur panjang, sebuah keberanian terkumpul. Rasa itu akhirnya terucap, menandai awal mula kami melangkah bersama.'],
                ['tahun' => '2022', 'judul' => 'Jeda untuk Mendewasa', 'isi' => 'Layaknya pelayaran, perahu kami tak luput dari ujian. Ada arah yang sempat keliru dan angin yang membawa kami pada perpisahan. Jeda di tahun ini menjadi masa bagi kami untuk bermuhasabah, meredam ego, dan menyadari bahwa terkadang kita harus berjarak sejenak untuk benar-benar menghargai arti kehadiran satu sama lain.'],
                ['tahun' => '2023 – 2025', 'judul' => 'Kembali Pulang dan Mengikat Komitmen', 'isi' => 'Sejauh apa pun langkah tersasar, hati selalu tahu ke mana ia harus pulang. Di tahun 2023, upaya untuk menjemput kembali kisah yang tertunda mulai dilakukan. Perjuangan itu tak mudah, namun ketulusan untuk memperbaiki diri akhirnya bersambut hangat. Dengan syarat-syarat yang mendewasakan, kami kembali bersama bukan lagi untuk sekadar menjalin asmara, melainkan membangun komitmen yang lurus menuju ibadah.'],
                ['tahun' => '2026', 'judul' => 'Restu Langit dan Bumi', 'isi' => 'Bermodalkan keyakinan, doa, serta restu dari Guru yang sangat kami takdzimi, niat baik ini kami labuhkan. Pada 20 Juni 2026, ikatan kami diresmikan dalam sebuah lamaran. Insyaallah, pada 27 Desember 2026 nanti, kami, Imron dan Azizah, akan mengikat janji suci. Memulai ibadah terpanjang, menyempurnakan separuh agama.'],
            ],
        ],
        'ayat' => [
            'aktif' => true,
            'teks' => 'Di antara tanda-tanda (kebesaran)-Nya ialah bahwa Dia menciptakan pasangan-pasangan untukmu dari (jenis) dirimu sendiri agar kamu merasa tenteram kepadanya. Dia menjadikan di antaramu rasa cinta dan kasih sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.',
            'sumber' => 'QS. Ar-Rum: 21 (terjemahan Kemenag)',
        ],
        'teks' => [
            'sampul' => "We are\ngetting\nmarried",
            'tombol' => 'Open Invitation',
            'saveDate' => 'Save the date!',
            'salam' => "Assalamu'alaikum Warahmatullahi Wabarakatuh",
            'pembuka' => 'Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan kami.',
            'penutup' => 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
            'bigDay' => 'Our big day awaits',
            'seeYou' => 'See you on',
            'terimaKasih' => 'Atas kehadiran dan doa restunya, kami ucapkan terima kasih.',
            'salamPenutup' => "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
            'keluarga' => "Keluarga Besar Bapak Toha & Ibu Umi Fatonah\nKeluarga Besar Bapak M Khusen & Ibu Aminatul Afifah",
        ],
        'hadiah' => [
            'judul' => 'Tanda Kasih',
            'teks' => 'Doa restu Anda adalah karunia terindah bagi kami. Bagi yang ingin memberikan tanda kasih, dapat melalui:',
            'rekening' => [],
            'untukUmum' => false,
            'catatanTanpa' => '',
            'kado' => ['penerima' => '', 'telepon' => '', 'alamat' => ''],
        ],
        'musik' => ['file' => '', 'judul' => '', 'artis' => '', 'otomatis' => false],
        'foto' => ['berdua' => '', 'pria' => '', 'wanita' => '', 'strip' => ['', '', ''], 'sampulMusik' => ''],
        'tema' => [
            'utama' => '#a8131c', 'latar' => '#f7f4f0', 'tinta' => '#2d2424',
            'fontJudul' => 'Gochi Hand', 'fontTeks' => 'Patrick Hand', 'fontArab' => 'Amiri',
            'kapital' => true, 'gerak' => true,
        ],
        'situs' => [
            'urlDasar' => '',
            'pesanWA' => "Assalamu'alaikum Warahmatullahi Wabarakatuh\n\nKepada Yth.\n*{nama}*\n\nTanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami:\n\n*{mempelai}*\n{tanggal}\n\nInformasi lengkap acara dapat dilihat melalui tautan berikut:\n{link}\n\nMerupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nWassalamu'alaikum Warahmatullahi Wabarakatuh",
        ],
    ];
}

/* template untuk daftar yang default-nya kosong */
function list_template(string $path): ?array
{
    return [
        'hadiah.rekening' => ['bank' => '', 'nomor' => '', 'nama' => ''],
    ][$path] ?? null;
}

/* ---------- penyimpanan JSON dengan kunci file ---------- */
function ensure_dirs(): void
{
    foreach ([DATA_DIR, UPLOAD_DIR] as $d) {
        if (!is_dir($d)) @mkdir($d, 0775, true);
        if (!is_writable($d)) {
            http_response_code(500);
            exit('Folder ' . basename($d) . '/ belum bisa ditulis oleh PHP. Jalankan: sudo chown -R www-data:www-data data uploads');
        }
    }
}

function store_path(string $name): string { return DATA_DIR . '/' . $name . '.json'; }

function store_read(string $name, $default)
{
    $f = store_path($name);
    if (!is_file($f)) return $default;
    $s = @file_get_contents($f);
    $d = json_decode($s ?: 'null', true);
    return $d ?? $default;
}

function store_write(string $name, $data): void
{
    $f = store_path($name);
    $tmp = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
    file_put_contents($tmp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    rename($tmp, $f);
}

/** Baca-ubah-tulis yang aman dari tabrakan. $fn menerima data by reference. */
function store_update(string $name, $default, callable $fn)
{
    $lock = fopen(DATA_DIR . '/' . $name . '.lock', 'c');
    flock($lock, LOCK_EX);
    try {
        $data = store_read($name, $default);
        $res = $fn($data);
        store_write($name, $data);
        return $res;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function merge_defaults(array $def, array $cur): array
{
    foreach ($def as $k => $v) {
        if (!array_key_exists($k, $cur)) $cur[$k] = $v;
        elseif (is_array($v) && $v !== [] && !array_is_list($v) && is_array($cur[$k])) $cur[$k] = merge_defaults($v, $cur[$k]);
    }
    return $cur;
}

function load_config(): array
{
    $cur = store_read('config', null);
    if ($cur === null) {
        $cur = default_config();
        store_write('config', $cur);
    }
    return merge_defaults(default_config(), $cur);
}

/* ---------- sanitasi ---------- */
function clean_text($s, int $max = 4000): string
{
    $s = is_scalar($s) ? (string)$s : '';
    $s = str_replace(["\r\n", "\r", "\u{200B}", "\u{FEFF}"], ["\n", "\n", '', ''], $s);
    $s = strip_tags($s);
    $s = preg_replace('/[^\P{C}\n\t]/u', '', $s) ?? '';
    return mb_substr(trim($s), 0, $max);
}

function sanitize_like($in, $def, string $path = '')
{
    if (is_bool($def)) return filter_var($in, FILTER_VALIDATE_BOOLEAN);
    if (is_string($def)) return is_scalar($in) ? clean_text($in) : $def;
    if (is_array($def) && ($def === [] || array_is_list($def))) {
        $in = is_array($in) ? array_values($in) : [];
        $tpl = $def[0] ?? list_template($path);
        if (is_string($tpl) || $tpl === null) {
            $out = array_map(fn($x) => is_scalar($x) ? clean_text($x, 300) : '', array_slice($in, 0, 12));
            return count($def) ? array_pad(array_slice($out, 0, count($def)), count($def), '') : $out;
        }
        return array_map(fn($x) => sanitize_like(is_array($x) ? $x : [], $tpl, $path), array_slice($in, 0, 20));
    }
    if (is_array($def)) {
        $in = is_array($in) ? $in : [];
        $o = [];
        foreach ($def as $k => $v) $o[$k] = sanitize_like($in[$k] ?? $v, $v, ltrim($path . '.' . $k, '.'));
        return $o;
    }
    return $def;
}

function valid_upload_path(string $p): string
{
    return preg_match('~^uploads/[a-z0-9][a-z0-9._-]{0,80}$~', $p) ? $p : '';
}

function sanitize_config(array $in): array
{
    $def = default_config();
    $c = sanitize_like($in, $def);
    $hex = fn($v, $d) => preg_match('/^#[0-9a-f]{6}$/i', $v) ? strtolower($v) : $d;
    foreach (['utama', 'latar', 'tinta'] as $k) $c['tema'][$k] = $hex($c['tema'][$k], $def['tema'][$k]);
    if (!in_array($c['tema']['fontJudul'], FONT_JUDUL, true)) $c['tema']['fontJudul'] = $def['tema']['fontJudul'];
    if (!in_array($c['tema']['fontTeks'], FONT_TEKS, true)) $c['tema']['fontTeks'] = $def['tema']['fontTeks'];
    if (!in_array($c['tema']['fontArab'], FONT_ARAB, true)) $c['tema']['fontArab'] = $def['tema']['fontArab'];
    $date = fn($v, $d) => preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) ? $v : $d;
    $time = fn($v, $d) => preg_match('/^\d{2}:\d{2}$/', $v) ? $v : $d;
    $c['tanggal'] = $date($c['tanggal'], $def['tanggal']);
    $c['jam'] = $time($c['jam'], $def['jam']);
    if (!isset(ZONA[$c['zona']])) $c['zona'] = 'WIB';
    foreach ($c['acara'] as &$a) {
        $a['tanggal'] = $date($a['tanggal'], $c['tanggal']);
        $a['mulai'] = $time($a['mulai'], '');
        $a['selesai'] = $time($a['selesai'], '');
        if (!preg_match('~^https://~i', $a['maps'])) $a['maps'] = '';
    }
    unset($a);
    foreach (['berdua', 'pria', 'wanita', 'sampulMusik'] as $k) $c['foto'][$k] = valid_upload_path($c['foto'][$k]);
    $c['foto']['strip'] = array_map('valid_upload_path', $c['foto']['strip']);
    $c['musik']['file'] = valid_upload_path($c['musik']['file']);
    if ($c['situs']['urlDasar'] !== '' && !preg_match('~^https?://[^\s"<>]+$~i', $c['situs']['urlDasar'])) $c['situs']['urlDasar'] = '';
    $c['hadiah']['rekening'] = array_values(array_filter($c['hadiah']['rekening'], fn($r) => $r['nomor'] !== '' || $r['bank'] !== ''));
    return $c;
}

/* ---------- utilitas ---------- */
function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

function json_out(array $data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

function app_base_url(array $cfg): string
{
    $u = trim($cfg['situs']['urlDasar'] ?? '');
    if ($u !== '') return rtrim($u, '/');
    $dir = dirname(str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '/index.php'));
    if (basename($dir) === 'admin') $dir = dirname($dir);
    $dir = rtrim($dir, '/');
    $host = preg_replace('/[^a-z0-9.:\-\[\]]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
    return (is_https() ? 'https' : 'http') . '://' . $host . $dir;
}

function slugify(string $s): string
{
    $s = mb_strtolower($s);
    $s = strtr($s, ['á' => 'a', 'à' => 'a', 'â' => 'a', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'í' => 'i', 'ó' => 'o', 'ô' => 'o', 'ú' => 'u', 'ü' => 'u', 'ç' => 'c', 'ñ' => 'n']);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? '';
    return substr(trim($s, '-'), 0, 32) ?: 'tamu';
}

function new_code(string $name, array $existing): string
{
    do {
        $code = slugify($name) . '-' . substr(base_convert(bin2hex(random_bytes(4)), 16, 36), 0, 4);
    } while (isset($existing[$code]));
    return $code;
}

function font_url(array $tema): string
{
    $fams = array_unique([$tema['fontJudul'], $tema['fontTeks'], $tema['fontArab']]);
    $q = implode('&', array_map(fn($f) => 'family=' . str_replace(' ', '+', $f), $fams));
    return 'https://fonts.googleapis.com/css2?' . $q . '&display=swap';
}

function client_ip(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    // Di balik Cloudflare Tunnel semua permintaan datang dari localhost; IP asli tamu ada di header CF-Connecting-IP.
    if (in_array($ip, ['127.0.0.1', '::1'], true) && !empty($_SERVER['HTTP_CF_CONNECTING_IP'])) {
        $ip = (string)$_SERVER['HTTP_CF_CONNECTING_IP'];
    }
    return $ip;
}

function ip_key(): string
{
    return substr(hash('sha256', client_ip() . '|' . __DIR__), 0, 16);
}

/* ---------- sesi admin ---------- */
function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('undangan_admin');
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict', 'secure' => is_https(), 'path' => '/']);
    session_start();
}

function is_admin(): bool { start_session(); return !empty($_SESSION['admin']); }

function csrf_token(): string
{
    start_session();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
    return $_SESSION['csrf'];
}

function check_csrf(): void
{
    $t = $_SERVER['HTTP_X_CSRF'] ?? ($_POST['csrf'] ?? ($_GET['csrf'] ?? ''));
    if (!is_string($t) || !hash_equals(csrf_token(), $t)) json_out(['ok' => false, 'error' => 'Sesi kedaluwarsa. Muat ulang halaman.'], 403);
}

ensure_dirs();
