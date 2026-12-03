(() => {
'use strict';
const C = JSON.parse(document.getElementById('inv-data').textContent);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('still');
const OFF = C.offset || '+07:00';
const TZ = { '+07:00': 'Asia/Jakarta', '+08:00': 'Asia/Makassar', '+09:00': 'Asia/Jayapura' }[OFF] || 'Asia/Jakarta';
const ZL = C.zona || 'WIB';
const mk = (d, t) => new Date(`${d}T${t || '00:00'}:00${OFF}`);
const fmt = (d, o) => new Intl.DateTimeFormat('id-ID', { timeZone: TZ, ...o }).format(d);
const longDate = d => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const hm = d => fmt(d, { hour: '2-digit', minute: '2-digit', hour12: false });
const D = mk(C.tanggal, C.jam);
const shortDate = d => { const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'numeric', year: '2-digit' }).formatToParts(d).forEach(x => (p[x.type] = x.value)); return `${+p.day}.${+p.month}.${p.year}`; };
const okUrl = u => (/^(uploads\/|https:\/\/|data:)/.test(u || '') ? u : '');
const ph = lbl => `<div class="ph"><svg viewBox="0 0 40 40" class="dd" style="stroke:currentColor" aria-hidden="true"><use href="#cam"/></svg><span>${esc(lbl)}</span></div>`;

/* ---------- teks ---------- */
const setText = (n, s) => {
  n.replaceChildren();
  String(s ?? '').split('\n').forEach((line, i) => { if (i) n.append(document.createElement('br')); n.append(line); });
};
const F = { pair: `${C.pria.panggilan} & ${C.wanita.panggilan}`, short: shortDate(D), long: longDate(D) };
$$('[data-f]').forEach(n => (n.textContent = F[n.dataset.f] ?? ''));
$$('[data-t]').forEach(n => setText(n, n.dataset.q ? `“${get(C, n.dataset.t) ?? ''}”` : get(C, n.dataset.t)));
$('#pOrtu').textContent = [C.pria.ayah, C.pria.ibu].filter(Boolean).join(' & ');
$('#wOrtu').textContent = [C.wanita.ayah, C.wanita.ibu].filter(Boolean).join(' & ');
if (C.tamu && C.tamu.nama) { $('#guestBox').hidden = false; $('#guestName').textContent = C.tamu.nama; $('#fNama').value = C.tamu.nama; }
if (!C.ayat.aktif) $('#ayatBox').hidden = true;

/* ---------- foto ---------- */
const putFace = (img, doodle, url) => { url = okUrl(url); if (!url) return; img.setAttribute('href', url); img.style.display = ''; doodle.style.display = 'none'; };
putFace($('#imP'), $('#phP'), C.foto.pria);
putFace($('#imW'), $('#phW'), C.foto.wanita);
const wavy = (cx, cy, rx, ry, a, n) => { let d = ''; for (let i = 0; i <= 240; i++) { const t = i / 240 * Math.PI * 2, k = 1 + a * Math.sin(n * t); d += (i ? 'L' : 'M') + (cx + rx * k * Math.cos(t)).toFixed(1) + ' ' + (cy + ry * k * Math.sin(t)).toFixed(1); } return d + 'Z'; };
{
  const p = wavy(150, 196, 116, 148, .035, 18), p2 = wavy(150, 196, 124, 156, .03, 18), u = okUrl(C.foto.berdua);
  const inner = u ? `<image href="${esc(u)}" x="20" y="34" width="260" height="324" preserveAspectRatio="xMidYMid slice" clip-path="url(#fc)"/>`
    : `<g clip-path="url(#fc)"><rect width="300" height="380" fill="var(--soft)"/><use href="#cam" x="124" y="160" width="52" height="52" class="dd" style="stroke:var(--muted)"/><text x="150" y="234" text-anchor="middle" fill="var(--muted)" font-size="18" style="font-family:var(--fb)">Foto berdua</text></g>`;
  $('#frame').innerHTML = `<svg viewBox="0 0 300 370" role="img" aria-label="Foto kedua mempelai"><defs><clipPath id="fc"><path d="${p}"/></clipPath></defs>${inner}<path class="dd dr" pathLength="1" d="${p}"/><path class="dd" stroke-width="1.5" d="${p2}"/><g class="wig" style="transform-origin:150px 40px"><use href="#bow" x="110" y="12" width="80" height="66" class="dd" style="fill:var(--paper)"/></g></svg>`;
}
$('#strip').innerHTML = [0, 1, 2].map(i => okUrl(C.foto.strip[i]) ? `<img src="${esc(C.foto.strip[i])}" alt="Foto kenangan ${i + 1}" loading="lazy">` : ph('Foto ' + (i + 1))).join('');

/* ---------- love story ---------- */
const bab = (C.kisah && C.kisah.aktif ? C.kisah.bab : []) || [];
if (!bab.length) $('#kisah').hidden = true;
else {
  const icons = ['i-book', 'i-chat', 'i-boat', 'i-home', 'i-ring'];
  $('#chapters').innerHTML = bab.map((b, i) => `<article class="bab" data-a="right"><span class="yr">${esc(b.tahun)}</span><svg class="ico wig" viewBox="0 0 40 40" aria-hidden="true"><use href="#${icons[i % icons.length]}" class="dd"/></svg><h3>${esc(b.judul)}</h3>${String(b.isi || '').split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}</article>`).join('');
}

/* ---------- kalender & acara ---------- */
{
  const day = 864e5, cells = [-1, 0, 1].map(k => new Date(D.getTime() + k * day));
  $('#cal').innerHTML = cells.map((d, i) => `<div class="c"><span class="wd">${esc(fmt(d, { weekday: 'long' }))}</span><span class="dn">${esc(fmt(d, { day: 'numeric' }))}</span>${i === 1 ? '<svg class="circ" viewBox="0 0 96 84" aria-hidden="true"><path class="dd dr" pathLength="1" d="M60 8C30 2 6 20 8 44C10 70 44 82 70 72C92 62 94 30 74 16C62 8 44 8 34 12"/></svg><span class="dday">D-day!!</span>' : ''}</div>`).join('');
}
const candles = `<svg class="candles" data-a="pop" viewBox="0 0 70 80" aria-hidden="true"><use href="#candles" class="dd"/><path class="flame" fill="var(--c)" d="M22 31C18 27 20 22 22 17C24 22 26 27 22 31Z"/><path class="flame" style="animation-delay:-.3s" fill="var(--c)" d="M35 19C31 15 33 10 35 5C37 10 39 15 35 19Z"/><path class="flame" style="animation-delay:-.6s" fill="var(--c)" d="M48 27C44 23 46 18 48 13C50 18 52 23 48 27Z"/></svg>`;
$('#events').innerHTML = (C.acara || []).map(a => {
  const s = mk(a.tanggal || C.tanggal, a.mulai || '00:00'), e = a.selesai ? mk(a.tanggal || C.tanggal, a.selesai) : null, m = /^https:\/\//.test(a.maps || '') ? a.maps : '';
  const time = a.mulai ? `${hm(s)} ${ZL} – ${e ? hm(e) + ' ' + ZL : 'selesai'}` : '';
  return `<article class="ev"><h3 class="hand t-l" data-a="pop">${esc(a.nama)}</h3><p class="ev-date" data-a="up">${esc(longDate(s))}</p>${time ? `<p class="ev-time" data-a="up">${esc(time)}</p>` : ''}<p class="ev-place" data-a="up">${esc(a.tempat)}</p><p class="ev-addr" data-a="up">${esc(a.alamat)}</p>${m ? `<a class="btn" data-a="pop" href="${esc(m)}" target="_blank" rel="noopener">Lihat Lokasi</a>` : ''}</article>${candles}`;
}).join('');

/* ---------- tanda kasih ---------- */
const rek = (C.hadiah && C.hadiah.rekening) || [];
const kado = C.hadiah && C.hadiah.kado;
if (rek.length || kado) {
  $('#hadiah').hidden = false;
  // nomor ditampilkan per 4 digit agar mudah dibaca; yang disalin tetap nomor asli tanpa spasi
  const grup = n => /^[\d\s-]+$/.test(n) ? n.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ') : n;
  const salin = n => /^[\d\s-]+$/.test(n) ? n.replace(/\D/g, '') : n;
  $('#accts').innerHTML = rek.map(r => `<div class="acct" data-a="tilt">
    <div class="acct-top"><span class="acct-bank">${esc(r.bank)}</span><svg class="acct-chip" viewBox="0 0 40 30" aria-hidden="true"><rect x="1" y="1" width="38" height="28" rx="6"/><path d="M1 11h11M1 19h11M28 11h11M28 19h11M12 1v28M28 1v28M12 15h16"/></svg></div>
    <p class="acct-no">${esc(grup(r.nomor))}</p>
    <div class="acct-bot"><div><span class="acct-lbl">Atas nama</span><span class="acct-nama">${esc(r.nama)}</span></div>
    <button class="acct-copy" type="button" data-copy="${esc(salin(r.nomor))}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><span>Salin</span></button></div>
  </div>`).join('') + (kado ? `<div class="kado" data-a="up">
    <div class="kado-top"><svg class="kado-ico" viewBox="0 0 40 40" aria-hidden="true"><path d="M6 16h28v6H6ZM8 22h24v13H8ZM20 16v19M20 16c-3-6-11-7-11-2 0 3 6 2 11 2Zm0 0c3-6 11-7 11-2 0 3-6 2-11 2Z"/></svg><span class="kado-jdl">Kirim Kado</span></div>
    ${kado.penerima ? `<p class="kado-nama">${esc(kado.penerima)}</p>` : ''}${kado.telepon ? `<p class="kado-telp">${esc(kado.telepon)}</p>` : ''}
    <p class="kado-alamat">${esc(kado.alamat)}</p>
    <button class="acct-copy" type="button" data-copy="${esc([kado.penerima, kado.telepon, kado.alamat].filter(Boolean).join('\n'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><span>Salin alamat</span></button>
  </div>` : '');
  $('#accts').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-copy]'); if (!b) return;
    let ok = false;
    try { await navigator.clipboard.writeText(b.dataset.copy); ok = true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = b.dataset.copy; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.append(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove();
    }
    const lbl = b.querySelector('span'), asal = lbl.dataset.asal || (lbl.dataset.asal = lbl.textContent);
    lbl.textContent = ok ? 'Tersalin ✓' : 'Salin manual ya'; b.classList.toggle('ok', ok); if (ok) burst(b);
    setTimeout(() => { lbl.textContent = asal; b.classList.remove('ok'); }, 1800);
  });
} else if (C.hadiah && C.hadiah.catatanTanpa) { $('#noGift').hidden = false; $('#noGift').textContent = C.hadiah.catatanTanpa; }

/* ---------- musik ---------- */
const audio = $('#audio'), player = $('#playerBox'), fab = $('#fab');
let playing = false;
const musicUrl = okUrl(C.musik.file);
if (!musicUrl) player.hidden = true;
else {
  audio.src = musicUrl;
  $('#mTitle').textContent = C.musik.judul || 'Lagu kami';
  $('#mArtist').textContent = C.musik.artis || '';
  const t = okUrl(C.foto.sampulMusik) || okUrl(C.foto.berdua);
  $('#mThumb').innerHTML = t ? `<img src="${esc(t)}" alt="">` : '<svg class="disc" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="#120f0f" stroke="#5a4b48"/><circle cx="30" cy="30" r="18" fill="none" stroke="#3a3030"/><circle cx="30" cy="30" r="9" fill="var(--c)"/><circle cx="30" cy="30" r="2" fill="#f2ece8"/></svg>';
}
const mm = s => { s = Math.max(0, Math.floor(s || 0)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const syncMusic = () => {
  $('#mIcon').setAttribute('d', playing ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z');
  $('#mPlay').setAttribute('aria-label', playing ? 'Jeda musik' : 'Putar musik');
  fab.setAttribute('aria-label', playing ? 'Jeda musik' : 'Putar musik');
  fab.classList.toggle('on', playing); player.classList.toggle('playing', playing);
  if (playing) fab.classList.add('show');
};
const play = () => audio.play().then(() => { playing = true; $('#mHint').textContent = 'Selamat menikmati'; syncMusic(); }).catch(() => { $('#mHint').textContent = 'Ketuk tombol putar untuk mendengarkan musik'; });
const toggle = () => { if (!musicUrl) return; if (playing) { audio.pause(); playing = false; syncMusic(); } else play(); };
$('#mPlay').addEventListener('click', toggle);
fab.addEventListener('click', toggle);
$('#mBack').addEventListener('click', () => { audio.currentTime = Math.max(0, audio.currentTime - 10); });
$('#mFwd').addEventListener('click', () => { if (audio.duration) audio.currentTime = Math.min(audio.duration - 1, audio.currentTime + 10); });
$('#mSeek').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); if (audio.duration) audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; });
audio.addEventListener('timeupdate', () => { $('#mCur').textContent = mm(audio.currentTime); $('#mDur').textContent = mm(audio.duration); $('#mBar').style.width = audio.duration ? (audio.currentTime / audio.duration * 100).toFixed(1) + '%' : '0'; });
audio.addEventListener('loadedmetadata', () => ($('#mDur').textContent = mm(audio.duration)));
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { audio.pause(); playing = false; syncMusic(); } });

/* ---------- hitung mundur ---------- */
const target = D.getTime(), last = {};
const tick = () => {
  let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
  const v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60].map(x => String(x).padStart(2, '0'));
  ['cdD', 'cdH', 'cdM', 'cdS'].forEach((id, i) => {
    if (last[id] === v[i]) return;
    const b = document.getElementById(id); b.textContent = v[i]; last[id] = v[i];
    if (!still) { b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); }
  });
  $('#cdMsg').textContent = target <= Date.now() ? 'Alhamdulillah, hari bahagia telah tiba.' : `Menuju ${longDate(D)}`;
};
tick(); setInterval(tick, 1000);
{
  const a = (C.acara || [])[0] || {}, s = mk(a.tanggal || C.tanggal, a.mulai || C.jam), e = a.selesai ? mk(a.tanggal || C.tanggal, a.selesai) : new Date(s.getTime() + 4 * 36e5);
  const g = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  $('#calLink').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Pernikahan ' + F.pair) + '&dates=' + g(s) + '/' + g(e) + '&location=' + encodeURIComponent([a.tempat, a.alamat].filter(Boolean).join(', '));
}

/* ---------- ucapan & kehadiran ---------- */
let wishes = [], shown = 12;
const rel = iso => {
  const t = new Date(iso).getTime(); if (!t) return '';
  const s = (Date.now() - t) / 1000, r = new Intl.RelativeTimeFormat('id', { numeric: 'auto' });
  if (s < 60) return 'baru saja'; if (s < 3600) return r.format(-Math.round(s / 60), 'minute'); if (s < 86400) return r.format(-Math.round(s / 3600), 'hour');
  return fmt(new Date(t), { day: 'numeric', month: 'short', year: 'numeric' });
};
const renderWishes = (info) => {
  const list = $('#wishes'); list.replaceChildren();
  $('#wishCount').textContent = info && info.jumlah ? `${info.jumlah} ucapan · ${info.hadir} konfirmasi hadir` : '';
  if (!wishes.length) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'Belum ada ucapan. Jadilah yang pertama mendoakan.'; list.append(p); }
  wishes.slice(0, shown).forEach((w, k) => {
    const li = document.createElement('li'), top = document.createElement('div'), b = document.createElement('b'), badge = document.createElement('span'), p = document.createElement('p'), tm = document.createElement('time');
    const ok = w.hadir === 'hadir';
    li.style.setProperty('--k', Math.min(k, 10)); top.className = 'wh';
    b.textContent = w.nama || 'Tamu'; badge.className = 'badge' + (ok ? '' : ' no'); badge.textContent = ok ? '✓ Hadir' : 'Tidak hadir';
    p.textContent = w.ucapan || ''; tm.textContent = rel(w.waktu);
    top.append(b, badge); li.append(top); if (w.ucapan) li.append(p); li.append(tm); list.append(li);
  });
  $('#moreWishes').hidden = wishes.length <= shown;
};
let info = null;
const loadWishes = async () => {
  if (C.pratinjau) { renderWishes(null); return; }
  try { const r = await fetch(C.api + '?action=ucapan', { cache: 'no-store' }); const j = await r.json(); wishes = j.data || []; info = j; }
  catch (e) { $('#wishCount').textContent = 'Ucapan belum bisa dimuat.'; }
  renderWishes(info);
};
$('#moreWishes').addEventListener('click', () => { shown += 12; renderWishes(info); });
loadWishes();
$('#rsvpForm').addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target, note = $('#rsvpNote'), btn = $('#fKirim');
  const nama = f.nama.value.trim(), hadir = (f.querySelector('input[name=hadir]:checked') || {}).value, ucapan = f.ucapan.value.trim();
  if (!nama) { note.textContent = 'Mohon isi nama Anda.'; f.nama.focus(); return; }
  if (!hadir) { note.textContent = 'Mohon pilih konfirmasi kehadiran.'; return; }
  if (C.pratinjau) { note.textContent = 'Mode pratinjau: ucapan tidak disimpan. Di server Anda, ucapan langsung tersimpan.'; burst(btn); return; }
  btn.disabled = true; btn.textContent = 'Mengirim...'; note.textContent = '';
  try {
    const r = await fetch(C.api + '?action=kirim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nama, hadir, ucapan, kode: (C.tamu && C.tamu.kode) || '', website: f.website.value }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'Gagal mengirim.');
    f.ucapan.value = ''; note.textContent = 'Terima kasih, ucapan Anda sudah terkirim.'; burst(btn); shown = 12; await loadWishes();
  } catch (e) { note.textContent = e.message || 'Gagal mengirim. Periksa koneksi lalu coba lagi.'; }
  btn.disabled = false; btn.textContent = 'Kirim Ucapan';
});

/* ---------- efek hati beterbangan ---------- */
function burst(el) {
  if (still || !el.animate) return;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('span'); s.className = 'burst';
    s.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><use href="#heart"/></svg>';
    s.style.left = x + 'px'; s.style.top = y + 'px'; document.body.append(s);
    const a = -Math.PI * Math.random(), d = 60 + Math.random() * 90, sc = .6 + Math.random() * .8;
    s.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(${sc}) rotate(${(Math.random() - .5) * 70}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => s.remove();
  }
}

/* ---------- tulisan tangan huruf demi huruf ---------- */
$$('.type').forEach(node => {
  const label = node.textContent.replace(/\s+/g, ' ').trim();
  let i = 0;
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const frag = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
        for (const ch of part) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.setProperty('--i', i++); s.style.setProperty('--r', (Math.random() * 24 - 12).toFixed(1) + 'deg'); w.append(s); }
        frag.append(w);
      });
      c.replaceWith(frag);
    } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
  });
  walk(node); node.setAttribute('aria-label', label);
});
$$('[data-stagger]').forEach(p => [...p.children].forEach((c, i) => c.style.setProperty('--d', (i * .1) + 's')));

/* ---------- muncul saat digulir ---------- */
let hold = false; const pending = [];
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  io.unobserve(e.target);
  if (hold) pending.push(e.target); else e.target.classList.add('is-in');
}), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
const observeAll = () => $$('[data-a],.type,#frame,.cal,.ev,.thread,.ls-dood,.disco').forEach(n => { if (!n.classList.contains('is-in')) io.observe(n); });
if (still) $$('[data-a],.type').forEach(n => n.classList.add('is-in'));
else {
  // isi sampul langsung tampil (tidak menunggu digulir): di layar pendek tombol buka bisa jatuh di luar ambang pengamat
  requestAnimationFrame(() => requestAnimationFrame(() => $$('#cover [data-a],#cover .type').forEach(n => n.classList.add('is-in'))));
  observeAll();
}

/* ---------- efek gulir: progres, paralaks, benang love story ---------- */
const prog = $('#progress'), par = $$('[data-par]'), tl = $('#tl'), fg = $('.tl-line .fg'), pin = $('.tl-pin');
let tlLen = 0, ticking = false;
const drawTimeline = () => {
  if (!tl || $('#kisah').hidden || !tl.offsetHeight) return;
  const h = tl.offsetHeight, svg = $('.tl-line', tl);
  svg.setAttribute('viewBox', `0 0 44 ${h}`);
  let d = 'M22 0', y = 0, s = 1;
  while (y < h) { const y2 = Math.min(h, y + 120); d += ` C${22 + 9 * s} ${(y + (y2 - y) * .33).toFixed(0)} ${22 + 9 * s} ${(y + (y2 - y) * .66).toFixed(0)} 22 ${y2}`; y = y2; s = -s; }
  $$('path', svg).forEach(p => p.setAttribute('d', d));
  tlLen = fg.getTotalLength();
  frame();
};
function frame() {
  ticking = false;
  const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
  prog.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  if (!still) par.forEach(el => {
    const r = el.parentElement.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return;
    el.style.translate = `0 ${(-(r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.par)).toFixed(1)}px`;
  });
  if (tlLen) {
    const r = tl.getBoundingClientRect(), p = Math.max(0, Math.min(1, (vh * .72 - r.top) / r.height));
    fg.style.strokeDashoffset = (1 - p).toFixed(4);
    const pt = fg.getPointAtLength(p * tlLen);
    pin.style.transform = `translate(${pt.x}px,${pt.y}px)`;
  }
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
if ('ResizeObserver' in window && tl) new ResizeObserver(drawTimeline).observe(tl);
addEventListener('resize', drawTimeline);

/* ---------- buka undangan: tirai lingkaran lalu terangkat ---------- */
const curtain = $('#curtain'), openBtn = $('#open');
const unlock = () => {
  document.body.classList.remove('locked');
  drawTimeline();
  scrollTo({ top: $('#save').getBoundingClientRect().top + scrollY, behavior: 'auto' });
};
openBtn.addEventListener('click', async () => {
  openBtn.disabled = true;
  if (musicUrl && C.musik.otomatis) play();
  if (still || !curtain.animate) { unlock(); openBtn.disabled = false; return; }
  const r = openBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  curtain.hidden = false;
  hold = true;
  const grow = curtain.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(150% at ${x}px ${y}px)` }], { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
  await grow.finished.catch(() => {});
  unlock();
  $$('.cur-names,.cur-sub', curtain).forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(18px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: i * 140, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }));
  await new Promise(res => setTimeout(res, 1150));
  const lift = curtain.animate([{ transform: 'translateY(0)', borderRadius: '0' }, { transform: 'translateY(-105%)', borderRadius: '0 0 50% 50% / 0 0 14% 14%' }], { duration: 950, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
  setTimeout(() => { hold = false; pending.splice(0).forEach(n => n.classList.add('is-in')); }, 380);
  await lift.finished.catch(() => {});
  curtain.hidden = true; grow.cancel(); lift.cancel(); $$('.cur-names,.cur-sub', curtain).forEach(n => n.getAnimations().forEach(a => a.cancel()));
  openBtn.disabled = false;
});
})();
