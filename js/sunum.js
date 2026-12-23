/* Konuşan Mağaza — sunum akışı: yükleme, gezinme, kumanda, genel bakış, konuşmacı penceresi */
(function () {
'use strict';
const KM = window.KM, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = $$('.sahne'), N = el.length, kok = document.documentElement, govde = document.body;
const soru = new URLSearchParams(location.search), sabit = soru.has('sabit') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const saat = () => performance.now() / 1000;
let i = -1, b = 0, t0 = 0, st0 = 0, gecis = null, ctx = {}, glVar = false, hazir = false;
const S = () => KM.S[i];

/* ---------- gezinme ---------- */
function sinif(s, v) { for (let k = 0; k < 4; k++) s.classList.toggle('v' + k, k <= v && k > 0); }
/* yon: 1 ileri, -1 geri, 0 doğrudan */
function git(n, v, yon) {
  n = Math.max(0, Math.min(N - 1, n)); const T = KM.S[n]; v = Math.max(0, Math.min(T.ot.length - 1, v)); if (n === i && v === b) return;
  const ayni = n === i, eski = i, bitti = sabit || yon < 0, simdi = saat(); KM.ses.baslat();
  if (!ayni) {
    if (eski >= 0) { const o = el[eski]; KM.S[eski].cikis && KM.S[eski].cikis(); o.classList.remove('on'); o.classList.add('cik'); setTimeout(() => { if (el[i] !== o) { o.classList.remove('cik', 'hazir'); sinif(o, 0); } else o.classList.remove('cik'); }, 320); }
    if (glVar && eski >= 0) { KM.anlik(); const org = yon > 0 && eski === n - 1 && KM.S[eski].org ? KM.S[eski].org() : [.5, .5]; gecis = sabit ? null : { tur: yon < 0 ? 99 : (T.gecis == null ? 0 : T.gecis), sure: yon < 0 ? .5 : (T.sure || .9), bas: simdi, org }; }
    i = n; b = v; ctx = { ileri: !bitti, not_: 0 }; const s = el[n]; s.classList.remove('cik', 'on', 'hazir'); void s.offsetWidth; s.classList.toggle('hazir', bitti); sinif(s, v); s.classList.add('on');
    T.gir && T.gir(); st0 = simdi - (bitti ? 60 : v ? T.ot[0] : 0);
  } else { const s = el[n]; b = v; s.classList.toggle('hazir', bitti); sinif(s, v); ctx.ileri = !bitti; if (yon < 0) st0 = simdi - 60; }
  T.vurus && T.vurus(b, !bitti);
  t0 = simdi - (bitti ? Math.max(20, T.ot[b] + 10) : 0); ctx.caldi = 0;
  arayuz(); if (n || b) kok.classList.add('ilerledi'); try { history.replaceState(null, '', '#' + (i + 1) + (b ? '.' + b : '')); } catch (e) {}
}
const ileri = () => { if (!hazir) return; b < S().ot.length - 1 ? git(i, b + 1, 1) : i < N - 1 && git(i + 1, 0, 1); };
const geri = () => { if (!hazir) return; b > 0 ? git(i, b - 1, -1) : i > 0 && git(i - 1, KM.S[i - 1].ot.length - 1, -1); };
KM.sabit = sabit; KM.git = git; KM.ileri = ileri; KM.geri = geri; KM.durum = () => ({ i, b, t: saat() - t0 });

/* ---------- kare döngüsü ---------- */
let sonK = 0, yavas = 0, say = 0, donuk = null;
function kare() {
  requestAnimationFrame(kare); if (i < 0) return; const T = saat(), dt = T - sonK; sonK = T; const s = S(), c = ctx, f = KM.fare;
  f.x += (f.hx - f.x) * .06; f.y += (f.hy - f.y) * .06;
  c.T = sabit ? 44.2 : T; c.t = sabit ? 28 : donuk != null ? donuk : T - t0; c.st = sabit ? 60 : donuk != null && !b ? donuk : T - st0; c.b = b;
  if (c.ileri && s.ipucu && s.ipucu[b]) { const L = s.ipucu[b]; while (c.caldi < L.length && c.t >= L[c.caldi][0]) { const [z, fn, a1, a2] = L[c.caldi++]; if (typeof fn === 'function') fn(); else KM.ses[fn] && KM.ses[fn](a1, a2); } }
  if (glVar) {
    let g = null; if (gecis) { const p = (T - gecis.bas) / gecis.sure; if (p >= 1) gecis = null; else g = { tur: gecis.tur, p, org: gecis.org }; }
    if (!sabit && !g && dt < .5 && !document.hidden) { say++; if (dt > .045) yavas++; if (say >= 90) { if (yavas > 55 && KM.olcu().kalite > .5) KM.kaliteAyarla(Math.max(.5, KM.olcu().kalite - .2)); say = yavas = 0; } }
    KM.boyut(); KM.kareCiz(() => s.ciz(c), g, T);
  }
  s.dom && s.dom(c);
}
KM.dondur = v => { donuk = v; };

/* ---------- arayüz ---------- */
const pk = $('#pikseller'), adlar = el.map(e => e.dataset.ad), durakEl = $$('#plan [data-i]');
adlar.forEach((a, n) => { const l = document.createElement('li'), d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', `${n + 1}. sahne: ${a}`); d.dataset.ad = a; d.addEventListener('click', () => git(n, 0, 0)); l.append(d); pk.append(l); });
const PLAN = { 1: [44, 100], 2: [104, 100], 3: [215, 44], 4: [306, 72], 5: [380, 100], 6: [420, 100], 7: [452, 100] };
function arayuz() {
  const s = S(), acik = !!s.acik || i === 2; kok.classList.toggle('acik-mod', acik);
  [...pk.children].forEach((l, n) => { l.classList.toggle('yan', n <= i); l.classList.toggle('su', n === i); l.firstChild.toggleAttribute('aria-current', n === i); });
  $('#sayac').textContent = `${i + 1} / ${N}`;
  const d = s.durak || (i === 16 ? 3 : 0), p = $('#plan'); p.classList.toggle('gor', !!s.durak || i === 16); p.dataset.d = d; p.dataset.yer = (i + 1) + '-' + b;
  durakEl.forEach(g => { const k = +g.dataset.i; g.classList.toggle('su', k === d); g.classList.toggle('gecti', i !== 16 && k !== d && el.some((_, n) => n < i && KM.S[n].durak === k)); }); if (PLAN[d]) $('#plan-nokta').style.transform = `translate(${PLAN[d][0]}px,${PLAN[d][1]}px)`;
  notYaz();
}
let gizle; function goster() { govde.classList.add('kumanda-acik'); clearTimeout(gizle); gizle = setTimeout(() => govde.classList.remove('kumanda-acik'), 2600); }
addEventListener('pointermove', goster); let gizliydi = false;
addEventListener('pointerdown', e => { gizliydi = e.pointerType !== 'mouse' && !govde.classList.contains('kumanda-acik') && !$('#kumanda').contains(document.activeElement); goster(); }, true);
['mousedown', 'click'].forEach(o => addEventListener(o, e => { if (gizliydi && e.detail && e.target.closest('#kumanda')) { e.preventDefault(); e.stopPropagation(); } }, true));
function tamEkran() { const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const f = kok.requestFullscreen || kok.webkitRequestFullscreen; if (f) { const r = f.call(kok); r && r.catch && r.catch(() => {}); } } }
function sesDegis() { KM.ses.baslat(); const a = KM.ses.degistir(); const d = $('#d-ses'); d.setAttribute('aria-pressed', a); d.setAttribute('aria-label', a ? 'Sesi kapat' : 'Sesi aç'); goster(); }
$('#d-tam').addEventListener('click', tamEkran); $('#d-ses').addEventListener('click', sesDegis); $('#d-genel').addEventListener('click', genel); const notVar = !!$('.sahne aside') && !!$('#d-not'); if (notVar) $('#d-not').addEventListener('click', notAc); // yayın kopyasında not yoktur
kok.classList.toggle('yayin', !notVar); if (matchMedia('(pointer: coarse)').matches) $('#ipucu').textContent = 'İlerlemek için dokunun';

/* ---------- genel bakış ---------- */
const G = $('#genel'), GL = $('#genel-liste');
adlar.forEach((a, n) => { const l = document.createElement('li'); l.innerHTML = `<button type="button"><img loading="lazy" src="medya/kucuk/${String(n + 1).padStart(2, '0')}.jpg" alt=""><span><b>${n + 1}</b> ${a}</span></button>`; l.firstChild.addEventListener('click', () => { G.close(); git(n, 0, 0); }); GL.append(l); });
function genel() { if (G.open) return G.close(); G.showModal(); [...GL.children].forEach((l, n) => l.classList.toggle('su', n === i)); GL.children[i].firstChild.focus(); }
G.addEventListener('click', e => { if (e.target === G) G.close(); });

/* ---------- konuşmacı penceresi ---------- */
let pen = null, basla = Date.now();
function notMetni(n) { const e = el[n] && el[n].querySelector('aside'); return e ? e.textContent.trim() : ''; }
function notAc() {
  if (!notVar) return;
  if (pen && !pen.closed) { pen.focus(); return; } try { pen = window.open('', 'konusmaci', 'width=760,height=620'); } catch (e) { pen = null; }
  if (!pen) { const k = $('#not-kutu'); k.hidden = !k.hidden; notYaz(); return; }
  pen.document.open(); pen.document.write(`<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><title>Konuşmacı notları</title><style>body{margin:0;background:#19171C;color:#F4F0E9;font:22px/1.5 Manrope,Segoe UI,sans-serif;padding:36px;box-sizing:border-box;min-height:100vh;display:flex;flex-direction:column}header{display:flex;justify-content:space-between;color:#B9B4BF;font-size:17px}h1{font-size:34px;line-height:1.15;margin:26px 0 14px}p{margin:0;max-width:34em}footer{margin-top:auto;padding-top:28px;color:#B9B4BF;font-size:17px}nav{margin-top:18px;display:flex;gap:10px}button{font:inherit;font-size:17px;padding:10px 20px;border:1px solid #4a4452;background:none;color:inherit;cursor:pointer}button:focus-visible{outline:3px solid #FF6B1A}</style><header><span id="s"></span><span id="z">00.00</span></header><h1 id="b"></h1><p id="n"></p><footer><span id="r"></span><nav><button id="g">Geri</button><button id="i">İleri</button></nav></footer>`); pen.document.close();
  pen.document.getElementById('g').onclick = geri; pen.document.getElementById('i').onclick = ileri; pen.addEventListener('keydown', tus); basla = Date.now(); notYaz();
}
function notYaz() {
  if (i < 0) return; const sn = S().ot.length > 1 ? `, adım ${b + 1}/${S().ot.length}` : ''; $('#not-kutu').textContent = notMetni(i);
  if (pen && !pen.closed) { const d = pen.document, y = (k, v) => { const e = d.getElementById(k); if (e) e.textContent = v; }; y('s', `Sahne ${i + 1} / ${N}${sn}`); y('b', adlar[i]); y('n', notMetni(i)); y('r', i < N - 1 ? 'Sıradaki: ' + adlar[i + 1] : 'Son sahne'); }
}
setInterval(() => { if (pen && !pen.closed) { const s = Math.floor((Date.now() - basla) / 1000), e = pen.document.getElementById('z'); if (e) e.textContent = String(Math.floor(s / 60)).padStart(2, '0') + '.' + String(s % 60).padStart(2, '0'); } }, 1000);

/* ---------- klavye, dokunma, tıklama ---------- */
let rakam = '', rakamZ; const girdi = $('#kp-girdi');
function tus(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
  if (G.open) { if (k === 'o' || k === 'O') { G.close(); e.preventDefault(); } return; }
  if (e.target === girdi) { if (k === 'Escape' || k === 'Enter') { girdi.blur(); e.preventDefault(); } if (k !== 'PageUp' && k !== 'PageDown' && !((k === 'ArrowLeft' || k === 'ArrowUp') && !girdi.value)) return; girdi.blur(); }
  const dugme = e.target.closest && e.target.closest('button,a'); if (dugme && (k === 'Enter' || k === ' ') && e.target.ownerDocument === document && dugme.matches(':focus-visible')) return;
  if (i === N - 1 && k.length === 1 && k !== ' ' && e.target.ownerDocument === document) { girdi.focus(); return; }
  if (/^[0-9]$/.test(k)) { rakam += k; clearTimeout(rakamZ); rakamZ = setTimeout(() => rakam = '', 1600); return; }
  if (k === 'Enter' && rakam) { git(+rakam - 1, 0, 0); rakam = ''; e.preventDefault(); return; }
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); ileri(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); geri(); }
  else if (k === 'Home') { e.preventDefault(); git(0, 0, 0); } else if (k === 'End') { e.preventDefault(); git(N - 1, 0, 0); }
  else if (k === 'f' || k === 'F') tamEkran(); else if (k === 'm' || k === 'M') sesDegis(); else if (k === 'o' || k === 'O') genel(); else if (k === 'n' || k === 'N') notAc();
}
addEventListener('keydown', tus);
addEventListener('click', e => { const d = e.detail > 0 && e.target.closest('button'); if (d && !d.closest('#an-liste')) d.blur(); }); // fareyle basılan düğme boşluk tuşunu tutmasın
G.addEventListener('close', () => $('#d-genel').blur());
let dx = 0, dy = 0, dz = 0, surukle = false, yyBas = false;
let tk = 0; addEventListener('wheel', e => { if (!hazir || G.open || e.ctrlKey || Math.abs(e.deltaY) < 8 || performance.now() < tk) return; tk = performance.now() + 750; e.deltaY > 0 ? ileri() : geri(); }, { passive: true });
addEventListener('pointerdown', e => { dx = e.clientX; dy = e.clientY; dz = saat(); const dg = e.target.closest('button,a,input,label,nav,dialog'); surukle = !!dg && !(e.pointerType === 'touch' && dg.closest('#an-liste')); yyBas = !!e.target.closest('#yy'); });
addEventListener('pointerup', e => { if (surukle || !hazir || G.open || e.button > 0) return; const x = e.clientX - dx, y = e.clientY - dy; if (yyBas && Math.hypot(x, y) >= 8) return; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.2) { x < 0 ? ileri() : geri(); return; } if (Math.hypot(x, y) < 14 && saat() - dz < .8) { if (document.activeElement === girdi) { girdi.blur(); return; } e.clientX < innerWidth * .18 ? geri() : ileri(); } });

/* ---------- sahne içi etkileşimler ---------- */
$('#et-dugme').addEventListener('click', () => { KM.ses.baslat(); KM.fiyatDegis(); });
$('#ses-tekrar').addEventListener('click', () => { t0 = saat(); ctx.ileri = true; ctx.caldi = 0; el[13].classList.remove('hazir'); });
$$('#an-liste button').forEach(d => { const n = +d.dataset.i; d.addEventListener('pointerenter', () => KM.analizSec(n)); d.addEventListener('focus', () => KM.analizSec(n)); d.addEventListener('pointerleave', () => KM.analizSec(0)); d.addEventListener('blur', () => KM.analizSec(0)); });
girdi.addEventListener('input', () => { KM.mesaj = girdi.value; KM.ses.tik(.05); });
if (KM.mesaj) girdi.value = KM.mesaj;
{ const y = $('#yy'); let tut = false; const o = e => { const r = y.querySelector('.yy-sat .yy-kol').getBoundingClientRect(); KM.gun(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); }; let bx = 0, sur = false; y.addEventListener('pointerdown', e => { tut = true; sur = false; bx = e.clientX; }); y.addEventListener('pointermove', e => { if (!tut) return; if (!sur && Math.abs(e.clientX - bx) >= 8) { sur = true; y.setPointerCapture(e.pointerId); } if (sur) o(e); }); const br = () => tut = false; y.addEventListener('pointerup', br); y.addEventListener('pointercancel', br); }

/* ---------- yükleme ---------- */
async function coz(ad) { const s = atob(MEDYA[ad]), u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return createImageBitmap(new Blob([u], { type: 'image/jpeg' })); }
/* dokular: ağ üzerinden okunurken ilerleme gösterilir; dosyadan açılınca düz betik olarak yüklenir */
async function medyaYukle(ilerle) {
  if (window.MEDYA) return; const ad = 'js/medya.js', BOY = +$('#acilis').dataset.boy || 6.3e6;
  if (/^http/.test(location.protocol) && window.ReadableStream) { try { const c = await fetch(ad); if (!c.ok || !c.body) throw 0; const o = c.body.getReader(), P = []; let n = 0; for (;;) { const { done, value } = await o.read(); if (done) break; P.push(value); n += value.length; ilerle(Math.min(.98, n / BOY)); } const u = URL.createObjectURL(new Blob(P, { type: 'text/javascript' })); await betik(u); URL.revokeObjectURL(u); return; } catch (e) { if (window.MEDYA) return; } }
  await betik(ad);
}
const betik = u => new Promise((t, r) => { const s = document.createElement('script'); s.src = u; s.onload = t; s.onerror = r; document.head.append(s); });
async function basla_() {
  const kare_ = [...$('.acilis-kare').children], ilerle = p => kare_.slice(0, Math.round(p * 18)).forEach(x => x.classList.add('yan')); await medyaYukle(ilerle).catch(() => {}); const ad = Object.keys(window.MEDYA || {}).filter(k => !k.startsWith('ses_')); let n = 0; const im = {};
  await Promise.all([document.fonts.load('700 40px "Space Grotesk"', 'ĞŞİ₺'), document.fonts.load('600 40px "Space Grotesk"', 'ĞŞİ₺'), document.fonts.load('400 20px Manrope', 'ğşı'), document.fonts.load('600 20px Manrope', 'ğşı')]).catch(() => {});
  KM.domKur();
  try { if (window.MEDYA && !soru.has('glsiz')) glVar = KM.kur($('#tuval')); } catch (e) { console.error(e); glVar = false; }
  if (glVar) { await Promise.all(ad.map(async k => { im[k] = await coz(k); n++; })); for (const k of ad) KM.tex[k] = KM.doku(im[k]); KM.sahneKur(im); KM.tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); let n = 9; try { n = +sessionStorage.kmGl || 0; sessionStorage.kmGl = n + 1; } catch (x) {} if (n < 1) return location.reload(); soru.set('glsiz', ''); location.replace('?' + soru + location.hash); }); setTimeout(() => { try { sessionStorage.removeItem('kmGl'); } catch (x) {} }, 6e4); }
  else { kok.classList.add('gl-yok'); $$('.ph').forEach(p => p.style.backgroundImage = `url(medya/${p.dataset.foto}.jpg)`); KM.S.forEach(s => { s.ciz = () => {}; }); }
  if (sabit) kok.classList.add('sabit');
  const h = location.hash.slice(1).split('.').map(Number); hazir = true; $('#acilis').classList.add('bitti'); setTimeout(() => $('#acilis').remove(), 500);
  git(h[0] ? h[0] - 1 : 0, h[1] || 0, 0); requestAnimationFrame(kare); goster(); if (!sabit) $('#kasap-video').preload = 'auto';
}
addEventListener('hashchange', () => { const h = location.hash.slice(1).split('.').map(Number); if (h[0]) git(h[0] - 1, h[1] || 0, 0); });
basla_();
})();
