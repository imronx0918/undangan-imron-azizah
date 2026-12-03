(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CSRF = $('meta[name=csrf]').content;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(action, body) {
  const opt = { method: body ? 'POST' : 'GET', headers: { 'X-CSRF': CSRF } };
  if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  const r = await fetch('api.php?action=' + action, opt);
  const j = await r.json().catch(() => ({ ok: false, error: 'Respons server tidak valid.' }));
  if (r.status === 401 && action !== 'login') { location.reload(); throw new Error(j.error); }
  if (!j.ok) throw new Error(j.error || 'Terjadi kesalahan.');
  return j;
}

/* ================= HALAMAN MASUK ================= */
const authForm = $('#authForm');
if (authForm) {
  authForm.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, err = $('#authErr'), mode = f.dataset.mode;
    err.textContent = '';
    if (mode === 'setup' && f.sandi.value !== f.ulang.value) { err.textContent = 'Kedua sandi tidak sama.'; return; }
    try { await api(mode, { sandi: f.sandi.value }); location.reload(); } catch (x) { err.textContent = x.message; }
  });
  return;
}

/* ================= PANEL ================= */
const BOOT = JSON.parse($('#boot').textContent);
let cfg = {}, guests = [], wishes = [], base = '', dirty = false;
const sel = new Set();

const getP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setP = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] ??= {}), o); t[last] = v; };
const toast = (msg, bad) => { const t = $('#toast'); t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(toast.h); toast.h = setTimeout(() => (t.className = 'toast'), 2600); };
const markDirty = () => { dirty = true; $('#savebar').hidden = false; };
const copy = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove(); return ok;
  }
};

/* ---------- tab ---------- */
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  $$('#tabs button').forEach(x => x.classList.toggle('on', x === b));
  $$('.tab').forEach(t => t.classList.toggle('on', t.id === 't-' + b.dataset.tab));
  b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  scrollTo({ top: 0 });
});

/* ---------- binding form ---------- */
const fill = (root = document) => $$('[data-k]', root).forEach(el => {
  const v = getP(cfg, el.dataset.k);
  if (el.type === 'checkbox') el.checked = !!v; else el.value = v ?? '';
});
const onField = e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  setP(cfg, el.dataset.k, el.type === 'checkbox' ? el.checked : el.value);
  markDirty();
  if (el.dataset.k.startsWith('tema.') || el.dataset.k.startsWith('pria.panggilan') || el.dataset.k.startsWith('wanita.panggilan')) preview();
};
document.addEventListener('input', onField);
document.addEventListener('change', e => { if (e.target.matches('[data-k][type=checkbox],select[data-k]')) onField(e); });

/* ---------- daftar yang bisa ditambah ---------- */
const TPL = {
  'acara': () => ({ nama: '', tanggal: cfg.tanggal, mulai: '08:00', selesai: '', tempat: '', alamat: '', maps: '' }),
  'kisah.bab': () => ({ tahun: '', judul: '', isi: '' }),
  'hadiah.rekening': () => ({ bank: '', nomor: '', nama: '' }),
};
const listCard = (path, i, title, inner) => `<div class="card item"><div class="item-h"><b>${esc(title)}</b><span class="item-btn"><button type="button" data-mv="${path}|${i}|-1" aria-label="Naik">↑</button><button type="button" data-mv="${path}|${i}|1" aria-label="Turun">↓</button><button type="button" class="del" data-rm="${path}|${i}" aria-label="Hapus">✕</button></span></div>${inner}</div>`;
const renderLists = () => {
  $('#evList').innerHTML = (cfg.acara || []).map((a, i) => listCard('acara', i, 'Acara ' + (i + 1),
    `<label>Nama acara<input data-k="acara.${i}.nama" placeholder="Akad Nikah / Resepsi"></label>
     <div class="grid3"><label>Tanggal<input type="date" data-k="acara.${i}.tanggal"></label><label>Mulai<input type="time" data-k="acara.${i}.mulai"></label><label>Selesai<input type="time" data-k="acara.${i}.selesai"></label></div>
     <p class="hint">Kosongkan jam selesai untuk menampilkan "s/d selesai".</p>
     <label>Tempat<input data-k="acara.${i}.tempat"></label>
     <label>Alamat<textarea data-k="acara.${i}.alamat" rows="2"></textarea></label>
     <label>Link Google Maps<input type="url" data-k="acara.${i}.maps" placeholder="https://maps.app.goo.gl/…"></label>`)).join('');
  $('#babList').innerHTML = (cfg.kisah.bab || []).map((b, i) => listCard('kisah.bab', i, 'Bab ' + (i + 1),
    `<div class="grid2 yr"><label>Tahun<input data-k="kisah.bab.${i}.tahun" placeholder="2020"></label><label>Judul<input data-k="kisah.bab.${i}.judul"></label></div>
     <label>Cerita<textarea data-k="kisah.bab.${i}.isi" rows="6"></textarea></label>`)).join('');
  $('#rekList').innerHTML = (cfg.hadiah.rekening || []).map((r, i) => listCard('hadiah.rekening', i, 'Rekening ' + (i + 1),
    `<div class="grid3"><label>Bank / e-wallet<input data-k="hadiah.rekening.${i}.bank" placeholder="BSI / DANA"></label><label>Nomor<input data-k="hadiah.rekening.${i}.nomor" inputmode="numeric"></label><label>Atas nama<input data-k="hadiah.rekening.${i}.nama"></label></div>`)).join('')
    || '<p class="muted center">Belum ada rekening.</p>';
  fill($('#evList')); fill($('#babList')); fill($('#rekList'));
};
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]'), rm = e.target.closest('[data-rm]'), mv = e.target.closest('[data-mv]');
  if (add) { const p = add.dataset.add; const arr = getP(cfg, p) || []; arr.push(TPL[p]()); setP(cfg, p, arr); renderLists(); markDirty(); }
  if (rm) { const [p, i] = rm.dataset.rm.split('|'); if (!confirm('Hapus bagian ini?')) return; getP(cfg, p).splice(+i, 1); renderLists(); markDirty(); }
  if (mv) { const [p, i, d] = mv.dataset.mv.split('|'); const arr = getP(cfg, p), a = +i, b = a + +d; if (b < 0 || b >= arr.length) return; [arr[a], arr[b]] = [arr[b], arr[a]]; renderLists(); markDirty(); }
});

/* ---------- simpan ---------- */
const save = async () => {
  const btn = $('#save'); btn.disabled = true; btn.textContent = 'Menyimpan…';
  try {
    const j = await api('simpan', { config: cfg });
    cfg = j.config; base = j.base; dirty = false; $('#savebar').hidden = true;
    fill(); renderLists(); renderMedia(); renderGuests(); preview(); toast('Tersimpan ✓');
  } catch (x) { toast(x.message, true); }
  btn.disabled = false; btn.textContent = 'Simpan';
};
$('#save').addEventListener('click', save);
addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (dirty) save(); } });

/* ---------- foto & lagu ---------- */
const compress = async file => {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap) return file;
  const bmp = await createImageBitmap(file).catch(() => null); if (!bmp) return file;
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85));
  return blob && blob.size < file.size ? new File([blob], 'foto.jpg', { type: 'image/jpeg' }) : file;
};
const renderMedia = () => $$('.slot').forEach(s => {
  const key = s.dataset.up, path = getP(cfg, key) || '', audio = s.dataset.kind === 'audio';
  const ar = s.dataset.aspect ? `style="aspect-ratio:${+s.dataset.aspect}"` : '';
  const media = !path ? `<div class="empty-slot" ${ar}>${audio ? '♪' : '+'}</div>` : audio ? `<audio controls preload="none" src="../${esc(path)}"></audio>` : `<img src="../${esc(path)}" alt="" ${ar}>`;
  s.innerHTML = `<span class="slot-l">${esc(s.dataset.label)}</span>${media}<div class="acts"><label class="btn ghost sm">${path ? 'Ganti' : 'Pilih'} ${audio ? 'lagu' : 'foto'}<input type="file" accept="${audio ? 'audio/*' : 'image/*'}" hidden></label>${path ? '<button type="button" class="btn sm danger" data-clear>Hapus</button>' : ''}</div><p class="slot-s"></p>`;
});
document.addEventListener('change', async e => {
  const inp = e.target.closest('.slot input[type=file]'); if (!inp || !inp.files[0]) return;
  const slot = inp.closest('.slot'), audio = slot.dataset.kind === 'audio', st = $('.slot-s', slot);
  try {
    let file = inp.files[0];
    const ar = parseFloat(slot.dataset.aspect);
    if (!audio && ar && file.type !== 'image/gif') {
      const blob = await cropImage(file, ar);
      inp.value = '';
      if (blob === null) return;
      if (!blob) throw new Error('Format foto tidak didukung. Gunakan JPG atau PNG.');
      file = new File([blob], 'foto.jpg', { type: 'image/jpeg' });
    } else if (!audio) file = await compress(file);
    st.textContent = audio ? 'Mengunggah lagu…' : 'Mengunggah foto…';
    const fd = new FormData(); fd.append('berkas', file, file.name || 'berkas'); fd.append('jenis', audio ? 'audio' : 'gambar'); fd.append('csrf', CSRF);
    const r = await fetch('api.php?action=unggah', { method: 'POST', body: fd });
    const j = await r.json().catch(() => ({ ok: false, error: 'Unggah gagal (berkas mungkin terlalu besar untuk server).' }));
    if (!j.ok) throw new Error(j.error);
    setP(cfg, slot.dataset.up, j.path); await save();
  } catch (x) { st.textContent = x.message; toast(x.message, true); }
});
document.addEventListener('click', e => {
  const c = e.target.closest('[data-clear]'); if (!c) return;
  if (!confirm('Hapus berkas ini dari undangan?')) return;
  setP(cfg, c.closest('.slot').dataset.up, ''); save();
});

/* ---------- atur posisi foto (geser, perbesar, cubit) ---------- */
const cropDlg = $('#cropDlg'), cropBox = $('#cropBox'), cropImg = $('#cropImg'), cropZoom = $('#cropZoom');
const cropImage = (file, ar) => new Promise(resolve => {
  const url = URL.createObjectURL(file);
  cropImg.onerror = () => { URL.revokeObjectURL(url); resolve(undefined); };
  cropImg.onload = () => {
    cropDlg.returnValue = ''; cropDlg.showModal();
    const W = cropBox.clientWidth, H = Math.round(W / ar); cropBox.style.height = H + 'px';
    const iw = cropImg.naturalWidth, ih = cropImg.naturalHeight, s0 = Math.max(W / iw, H / ih);
    let z = 1, s = s0, x = (W - iw * s) / 2, y = (H - ih * s) / 2, drag = null, pinch = null;
    const pts = new Map();
    const draw = () => {
      x = Math.min(0, Math.max(W - iw * s, x)); y = Math.min(0, Math.max(H - ih * s, y));
      cropImg.style.width = iw * s + 'px'; cropImg.style.height = ih * s + 'px'; cropImg.style.transform = `translate(${x}px,${y}px)`;
    };
    const zoomTo = nz => { const cx = (W / 2 - x) / s, cy = (H / 2 - y) / s; z = Math.min(4, Math.max(1, nz)); s = s0 * z; x = W / 2 - cx * s; y = H / 2 - cy * s; cropZoom.value = z; draw(); };
    const startDrag = () => { const p = [...pts.values()][0]; drag = p ? { px: p.x, py: p.y, x, y } : null; };
    cropZoom.value = 1; draw();
    cropBox.onpointerdown = e => {
      cropBox.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z }; drag = null; } else startDrag();
    };
    cropBox.onpointermove = e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; zoomTo(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d); }
      else if (drag) { x = drag.x + e.clientX - drag.px; y = drag.y + e.clientY - drag.py; draw(); }
    };
    cropBox.onpointerup = cropBox.onpointercancel = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; startDrag(); };
    cropBox.onwheel = e => { e.preventDefault(); zoomTo(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); };
    cropZoom.oninput = () => zoomTo(+cropZoom.value);
    cropDlg.onclose = () => {
      URL.revokeObjectURL(url);
      if (cropDlg.returnValue !== 'ok') { resolve(null); return; }
      const outW = ar >= 1 ? 1400 : Math.round(1400 * ar), outH = ar >= 1 ? Math.round(1400 / ar) : 1400;
      const cv = document.createElement('canvas'); cv.width = outW; cv.height = outH;
      const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(cropImg, -x / s, -y / s, W / s, H / s, 0, 0, outW, outH);
      cv.toBlob(b => resolve(b || undefined), 'image/jpeg', .86);
    };
  };
  cropImg.src = url;
});

/* ---------- tampilan ---------- */
const PRESETS = [
  ['Merah doodle', '#a8131c', '#f7f4f0', '#2d2424'], ['Biru putih', '#1f4e9c', '#f5f8fd', '#1c2533'], ['Hijau sage', '#4a6b4f', '#f4f6f0', '#253028'],
  ['Marun', '#7a1c2e', '#fbf6ef', '#2e1e22'], ['Cokelat kopi', '#7b4a2e', '#faf5ee', '#2f241d'], ['Hitam elegan', '#1d1d1d', '#f6f4f0', '#1d1d1d'],
  ['Ungu lavender', '#5b3f8c', '#f7f5fb', '#2a2333'], ['Merah muda', '#c2416b', '#fdf6f7', '#3a2329'], ['Hijau zamrud', '#0f6b5a', '#f3f8f6', '#18302b'],
];
$('#presets').innerHTML = PRESETS.map((p, i) => `<button type="button" data-pre="${i}" title="${p[0]}"><i style="background:${p[1]}"></i><i style="background:${p[2]}"></i><span>${p[0]}</span></button>`).join('');
$('#presets').addEventListener('click', e => {
  const b = e.target.closest('[data-pre]'); if (!b) return;
  const p = PRESETS[+b.dataset.pre]; cfg.tema.utama = p[1]; cfg.tema.latar = p[2]; cfg.tema.tinta = p[3];
  fill($('#t-tampilan')); preview(); markDirty();
});
const opt = (list) => list.map(f => `<option>${esc(f)}</option>`).join('');
$('#fJ').innerHTML = opt(BOOT.fonts.judul); $('#fT').innerHTML = opt(BOOT.fonts.teks); $('#fA').innerHTML = opt(BOOT.fonts.arab);
const loaded = new Set();
const loadFont = f => { if (!f || loaded.has(f)) return; loaded.add(f); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + f.replace(/ /g, '+') + '&display=swap'; document.head.append(l); };
const preview = () => {
  const t = cfg.tema || {}, pv = $('#pv');
  [t.fontJudul, t.fontTeks, t.fontArab].forEach(loadFont);
  pv.style.setProperty('--c', t.utama); pv.style.setProperty('--paper', t.latar); pv.style.setProperty('--ink', t.tinta);
  pv.style.setProperty('--fh', `"${t.fontJudul}",cursive`); pv.style.setProperty('--fb', `"${t.fontTeks}",sans-serif`); pv.style.setProperty('--fa', `"${t.fontArab}",serif`);
  pv.classList.toggle('caps', !!t.kapital);
  $('#pvN').textContent = `${cfg.pria?.panggilan || ''} & ${cfg.wanita?.panggilan || ''}`;
};

/* ---------- tamu ---------- */
const pair = () => `${cfg.pria.panggilan} & ${cfg.wanita.panggilan}`;
const longDate = () => { const d = new Date(cfg.tanggal + 'T12:00:00'); return isNaN(d) ? cfg.tanggal : new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d); };
const linkOf = g => base + '/?to=' + encodeURIComponent(g.kode);
const msgOf = (nama, link) => String(cfg.situs.pesanWA || '{link}').replaceAll('{nama}', nama).replaceAll('{link}', link).replaceAll('{mempelai}', pair()).replaceAll('{tanggal}', longDate());
const waOf = (hp, text) => 'https://wa.me/' + (hp || '') + '?text=' + encodeURIComponent(text);
const fmtTime = iso => iso ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '';
const statBox = (items) => items.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('');

const renderGuests = () => {
  const q = $('#gSearch').value.trim().toLowerCase(), f = $('#gFilter').value, gf = $('#gGroupF').value;
  const groups = [...new Set(guests.map(g => g.grup).filter(Boolean))].sort();
  $('#groupList').innerHTML = groups.map(g => `<option value="${esc(g)}">`).join('');
  const cur = $('#gGroupF').value;
  $('#gGroupF').innerHTML = '<option value="">Semua grup</option>' + groups.map(g => `<option ${g === cur ? 'selected' : ''}>${esc(g)}</option>`).join('');
  const st = { kirim: 0, buka: 0, hadir: 0, rek: 0 };
  guests.forEach(g => { if (g.dikirim) st.kirim++; if (g.dibuka) st.buka++; if (g.rsvp && g.rsvp.hadir === 'hadir') st.hadir++; if (g.hadiah) st.rek++; });
  $('#stats').innerHTML = statBox([[guests.length, 'tamu'], [st.kirim, 'dikirim'], [st.buka, 'dibuka'], [st.hadir, 'hadir'], [st.rek, 'rekening']]);
  const list = guests.filter(g => {
    if (q && !g.nama.toLowerCase().includes(q)) return false;
    if (gf && g.grup !== gf) return false;
    return !f || (f === 'belum' && !g.dikirim) || (f === 'kirim' && g.dikirim) || (f === 'buka' && g.dibuka) || (f === 'hadir' && g.rsvp && g.rsvp.hadir === 'hadir') || (f === 'rek' && g.hadiah) || (f === 'norek' && !g.hadiah);
  }).slice().reverse();
  $('#gEmpty').hidden = guests.length > 0;
  $('#glist').innerHTML = list.map(g => {
    const chips = [g.dikirim ? `<span class="st s1" title="${esc(fmtTime(g.dikirim))}">Terkirim</span>` : '<span class="st">Belum dikirim</span>',
      g.dibuka ? `<span class="st s2" title="${esc(fmtTime(g.dibuka))}">Dibuka${g.bukaKali > 1 ? ' ' + g.bukaKali + '×' : ''}</span>` : '',
      g.rsvp ? `<span class="st ${g.rsvp.hadir === 'hadir' ? 's3' : 's4'}">${g.rsvp.hadir === 'hadir' ? 'Hadir' : 'Tidak hadir'}</span>` : ''].join('');
    return `<li class="g${sel.has(g.id) ? ' picked' : ''}" data-id="${esc(g.id)}">
      <input type="checkbox" class="pick" data-pick="${esc(g.id)}" ${sel.has(g.id) ? 'checked' : ''} aria-label="Pilih ${esc(g.nama)}">
      <div class="gm">
        <div class="gn"><b>${esc(g.nama)}</b>${g.grup ? `<span class="chip">${esc(g.grup)}</span>` : ''}</div>
        <div class="gs">${chips}</div>
        <div class="ga">
          <label class="sw mini"><input type="checkbox" data-gift="${esc(g.id)}" ${g.hadiah ? 'checked' : ''}><span>Rekening</span></label>
          <a class="btn sm wa" data-wa="${esc(g.id)}" href="${esc(waOf(g.hp, msgOf(g.nama, linkOf(g))))}" target="_blank" rel="noopener">Kirim WA</a>
          <button class="btn sm ghost" type="button" data-cmsg="${esc(g.id)}">Salin pesan</button>
          <button class="btn sm ghost" type="button" data-clink="${esc(g.id)}">Salin link</button>
          <button class="btn sm ghost icon" type="button" data-edit="${esc(g.id)}" aria-label="Ubah ${esc(g.nama)}">✎</button>
        </div>
      </div></li>`;
  }).join('');
  $('#bulk').hidden = sel.size === 0;
  $('#selCount').textContent = sel.size + ' dipilih';
  $('#selAll').checked = list.length > 0 && list.every(g => sel.has(g.id));
  $('#genLink').textContent = base + '/';
  $('#genWa').href = waOf('', msgOf('Bapak/Ibu/Saudara/i', base + '/'));
  $('#viewLink').href = '../?pratinjau=1';
};
['input', 'change'].forEach(ev => ['#gSearch', '#gFilter', '#gGroupF'].forEach(s => $(s).addEventListener(ev, renderGuests)));
$('#gAdd').addEventListener('click', async () => {
  const names = $('#gNames').value.trim(); if (!names) { toast('Tulis minimal satu nama.', true); return; }
  try {
    const before = guests.length;
    const j = await api('tamu_tambah', { nama: names, grup: $('#gGroup').value, hadiah: $('#gGift').checked });
    guests = j.tamu; $('#gNames').value = ''; renderGuests(); toast(`${guests.length - before} tamu ditambahkan ✓`);
  } catch (x) { toast(x.message, true); }
});
$('#genCopy').addEventListener('click', async () => { const ok = await copy(base + '/'); toast(ok ? 'Link umum disalin ✓' : 'Gagal menyalin', !ok); });
$('#glist').addEventListener('click', async e => {
  const t = e.target, byId = id => guests.find(g => g.id === id);
  if (t.closest('[data-wa]')) { const id = t.closest('[data-wa]').dataset.wa; api('tamu_kirim', { id }).then(j => { guests = j.tamu; renderGuests(); }).catch(() => {}); return; }
  if (t.closest('[data-cmsg]')) { const g = byId(t.closest('[data-cmsg]').dataset.cmsg); if (await copy(msgOf(g.nama, linkOf(g)))) { toast('Pesan disalin ✓'); api('tamu_kirim', { id: g.id }).then(j => { guests = j.tamu; renderGuests(); }).catch(() => {}); } return; }
  if (t.closest('[data-clink]')) { const g = byId(t.closest('[data-clink]').dataset.clink); toast(await copy(linkOf(g)) ? 'Link disalin ✓' : 'Gagal menyalin', false); return; }
  if (t.closest('[data-edit]')) openEdit(byId(t.closest('[data-edit]').dataset.edit));
});
$('#glist').addEventListener('change', async e => {
  const gift = e.target.closest('[data-gift]'), pick = e.target.closest('[data-pick]');
  if (gift) { try { const j = await api('tamu_ubah', { id: gift.dataset.gift, hadiah: gift.checked }); guests = j.tamu; renderGuests(); toast(gift.checked ? 'Rekening ditampilkan untuk tamu ini' : 'Rekening disembunyikan untuk tamu ini'); } catch (x) { toast(x.message, true); renderGuests(); } }
  if (pick) { pick.checked ? sel.add(pick.dataset.pick) : sel.delete(pick.dataset.pick); renderGuests(); }
});
$('#selAll').addEventListener('change', e => { $$('#glist [data-pick]').forEach(p => (e.target.checked ? sel.add(p.dataset.pick) : sel.delete(p.dataset.pick))); renderGuests(); });
$('#bulk').addEventListener('click', async e => {
  const b = e.target.closest('[data-bulk]'); if (!b) return;
  const op = b.dataset.bulk;
  if (op === 'hapus' && !confirm(`Hapus ${sel.size} tamu terpilih? Link mereka tidak akan berlaku lagi.`)) return;
  try { const j = await api('tamu_massal', { ids: [...sel], op }); guests = j.tamu; if (op === 'hapus') sel.clear(); renderGuests(); toast('Selesai ✓'); } catch (x) { toast(x.message, true); }
});
$('#gExport').addEventListener('click', () => { location.href = 'api.php?action=ekspor&csrf=' + encodeURIComponent(CSRF); });

/* ---------- ubah tamu ---------- */
const dlg = $('#dlg'), df = $('#dlgForm'); let editing = null;
const openEdit = g => {
  editing = g; df.nama.value = g.nama; df.grup.value = g.grup || ''; df.hp.value = g.hp || ''; df.hadiah.checked = !!g.hadiah;
  $('#dlgLink').textContent = linkOf(g); $('#dlgView').href = linkOf(g) + '&pratinjau=1';
  dlg.showModal();
};
dlg.addEventListener('close', async () => {
  if (dlg.returnValue !== 'simpan' || !editing) return;
  try { const j = await api('tamu_ubah', { id: editing.id, nama: df.nama.value, grup: df.grup.value, hp: df.hp.value, hadiah: df.hadiah.checked }); guests = j.tamu; renderGuests(); toast('Tamu diperbarui ✓'); } catch (x) { toast(x.message, true); }
});
$('#dlgDel').addEventListener('click', async () => {
  if (!editing || !confirm(`Hapus ${editing.nama}? Link-nya tidak akan berlaku lagi.`)) return;
  try { const j = await api('tamu_massal', { ids: [editing.id], op: 'hapus' }); guests = j.tamu; sel.delete(editing.id); dlg.close('batal'); renderGuests(); toast('Tamu dihapus'); } catch (x) { toast(x.message, true); }
});

/* ---------- ucapan ---------- */
const renderWishes = () => {
  const yes = wishes.filter(w => w.hadir === 'hadir').length;
  $('#wStats').innerHTML = statBox([[wishes.length, 'ucapan'], [yes, 'hadir'], [wishes.length - yes, 'tidak hadir']]);
  $('#wlist').innerHTML = wishes.map(w => `<li class="card"><div class="wh"><b>${esc(w.nama)}</b><span class="st ${w.hadir === 'hadir' ? 's3' : 's4'}">${w.hadir === 'hadir' ? 'Hadir' : 'Tidak hadir'}</span></div>${w.ucapan ? `<p>${esc(w.ucapan)}</p>` : ''}<div class="wf"><span class="muted">${esc(fmtTime(w.waktu))}</span><button class="btn sm danger" type="button" data-wdel="${esc(w.id)}">Hapus</button></div></li>`).join('') || '<p class="muted center">Belum ada ucapan.</p>';
};
$('#wlist').addEventListener('click', async e => {
  const b = e.target.closest('[data-wdel]'); if (!b || !confirm('Hapus ucapan ini?')) return;
  try { const j = await api('ucapan_hapus', { id: b.dataset.wdel }); wishes = j.ucapan; renderWishes(); } catch (x) { toast(x.message, true); }
});

/* ---------- setelan ---------- */
$('#pwForm').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  try { await api('sandi', { lama: f.lama.value, baru: f.baru.value }); f.reset(); toast('Sandi diganti ✓'); } catch (x) { toast(x.message, true); }
});
$('#logout').addEventListener('click', async () => { if (dirty && !confirm('Ada perubahan belum disimpan. Tetap keluar?')) return; dirty = false; await api('keluar', {}).catch(() => {}); location.reload(); });

/* ---------- mulai ---------- */
(async () => {
  try {
    const j = await api('data');
    cfg = j.config; guests = j.tamu; wishes = j.ucapan; base = j.base;
    $('#limitInfo').textContent = `Batas unggah server saat ini: ${j.batas.upload} per berkas. Bila lagu gagal diunggah, naikkan batasnya (lihat README).`;
    fill(); renderLists(); renderMedia(); renderGuests(); renderWishes(); preview();
  } catch (x) { toast(x.message, true); }
})();
})();
