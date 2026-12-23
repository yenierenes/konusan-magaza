/* Konuşan Mağaza — 18 sahnenin çizimi. Her şey zamanın fonksiyonu: t = vuruşun saniyesi, st = sahnenin saniyesi. */
(function () {
'use strict';
const KM = window.KM, { m4, rgb } = KM;
const sik = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ar = (t, a, b) => sik((t - a) / (b - a));                       // aralıkta 0..1
const yum = x => x * x * (3 - 2 * x), cik = x => 1 - Math.pow(1 - x, 4), gc = x => x < .5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2;
const kar = (a, b, x) => a + (b - a) * x, k3 = (a, b, x) => [kar(a[0], b[0], x), kar(a[1], b[1], x), kar(a[2], b[2], x)];
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const rnd = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
const dikey = () => innerHeight > innerWidth;
const RENK = ['#FF6B1A', '#F5503A', '#E9335A', '#DF176F', '#C81D94', '#8B45EA', '#A336CC'];   // cephe, giriş, tezgâh, raf, etiket, hoparlör, kasa
const KAGIT = [.957, .941, .914], KOYU = [.071, .066, .082];
const kutu = id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
const el = {}; const D = id => el[id] || (el[id] = document.getElementById(id));

/* ================= LED yazıları (atlas) ================= */
function atlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1536; const x = c.getContext('2d'), yer = {};
  const gr = (x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#FF6B1A'); g.addColorStop(.52, '#DF176F'); g.addColorStop(1, '#7728D8'); return g; };
  x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1536); x.textBaseline = 'middle';
  const serit = (ad, y, parca, zemin, yazi, renk) => {
    const h = 128; x.fillStyle = zemin === 'g' ? (() => { const g = x.createLinearGradient(0, 0, 2048, 0); g.addColorStop(0, '#FF6B1A'); g.addColorStop(.3, '#DF176F'); g.addColorStop(.6, '#7728D8'); g.addColorStop(.8, '#DF176F'); g.addColorStop(1, '#FF6B1A'); return g; })() : zemin; x.fillRect(0, y, 2048, h);
    const bos = 60, kr = 26; let pt = 95, w; do { x.font = `700 ${--pt}px "Space Grotesk"`; w = parca.reduce((a, p) => a + x.measureText(p).width + bos * 2 + kr, 0); } while (w > 2048); const n = Math.floor(2048 / w), ek = (2048 / n - w) / parca.length; let px = 0;
    for (let i = 0; i < n; i++) for (const p of parca) { x.fillStyle = yazi; x.fillText(p, px + bos / 2, y + h / 2 + 6); px += x.measureText(p).width + bos + ek / 2; x.fillStyle = renk; x.fillRect(px + bos / 2, y + h / 2 - kr / 2, kr, kr); px += kr + bos + ek / 2; }
    yer[ad] = { tip: 's', y: (y + 1) / 1536, h: (h - 2) / 1536, oran: h / 2048, renk: zemin === 'g' ? [.62, .20, .34] : zemin === '#000' ? [.42, .16, .18] : [.6, .56, .6] };
  };
  serit('firsat', 0, ['HAFTANIN FIRSATI'], 'g', '#fff', '#fff'); serit('gunun', 128, ['GÜNÜN FIRSATI'], 'g', '#fff', '#fff'); serit('firin', 256, ['SICAK EKMEK', 'ÖĞLE SANDVİÇİ', 'GÜNÜN PASTASI'], '#000', '#FFB27A', '#DF176F');
  serit('raf', 384, ['FİYAT', 'MENŞEİ', 'KAMPANYA'], '#F4F0E9', '#C4135F', '#FF6B1A'); serit('gondol', 512, ['TEK MARKA', 'TEK KAMPANYA'], 'g', '#fff', '#fff'); serit('aksam', 640, ['AKŞAM İNDİRİMİ'], 'g', '#fff', '#fff');
  const poster = (ad, i, satir, ok, zemin) => { const w = 256, h = 512, x0 = i * w, y0 = 800; x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.fillStyle = zemin || gr(x0, y0, x0 + w * .6, y0 + h); x.fillRect(x0, y0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center';
    let b = 74; x.font = `700 ${b}px "Space Grotesk"`; const m = Math.max(...satir.map(s => x.measureText(s).width)); b = Math.min(92, b * (w - 26) / m); x.font = `700 ${b}px "Space Grotesk"`; const oy = ok ? y0 + h * .30 : y0 + h / 2; satir.forEach((s, k) => x.fillText(s, x0 + w / 2, oy + (k - (satir.length - 1) / 2) * b * 1.12));
    if (ok) { const p = 20, P = ['0001000', '0011000', '0111111', '1111111', '0111111', '0011000', '0001000']; P.forEach((r, j) => [...r].forEach((v, k) => { if (v === '1') { const kk = ok < 0 ? k : 6 - k; x.fillRect(x0 + w / 2 - 3.5 * p + kk * p + 1, y0 + h * .64 - 3.5 * p + j * p + 1, p - 3, p - 3); } })); }
    x.restore(); yer[ad] = { tip: 'p', x: x0 / 2048, y: y0 / 1536, w: w / 2048, h: h / 1536, renk: [.62, .20, .34] }; };
  poster('p_gun', 0, ['GÜNÜN', 'FIRSATI']); poster('p_manav', 1, ['MANAV'], 1); poster('p_kasap', 2, ['KASAP'], -1); poster('p_firin', 3, ['FIRIN'], 1); poster('p_sark', 4, ['ŞARKÜTERİ'], -1); poster('p_yeni', 5, ['YENİ', 'ÜRÜN']); poster('p_marka', 6, ['TEK', 'MARKA']); poster('p_hafta', 7, ['HAFTANIN', 'FIRSATI']);
  KM.atlas = { doku: KM.doku(c), yer };
}

/* ================= fotoğraflardaki LED yüzeyler (1672 px genişlikte ölçüldü) ================= */
const F = {};
function fotolar() {
  const T = KM.fotoTanim, W = 1672, H = 941;
  F.cephe = T(W, H, [{ k: [175, 314, 772, 63, 776, 400, 176, 516], en: 3.3, sat: 44, yaz: 'firsat', hiz: .045, isik: .5, mod: 8 }, { k: [772, 63, 1444, 338, 1451, 512, 776, 400], en: 3.3, sat: 44, yaz: 'firsat', hiz: .045, faz: 3.3 * .0625, isik: .5, mod: 8 }], [], { gece: [.16, .17, .26], odak: [.5, .42] });
  F.totem = T(W, H, [{ k: [452, 119, 604, 83, 608, 663, 452, 657], sat: 90, dik: 1, yaz: 'p_hafta', isik: .4 }, { k: [615, 84, 757, 124, 757, 655, 615, 667], sat: 90, dik: 1, yaz: 'p_hafta', isik: .4 }], [], { gece: [.30, .30, .40], odak: [.33, .4] });
  F.kafe = T(1672, 868, [{ k: [0, 330, 500, 234, 500, 326, 0, 405], mod: 4 }, { k: [500, 234, 835, 197, 835, 297, 500, 326], mod: 3 }, { k: [835, 197, 1180, 227, 1180, 317, 835, 297], mod: 3 }, { k: [1180, 227, 1672, 448, 1672, 515, 1180, 317], mod: 4 }, { k: [1026, 473, 1118, 476, 1118, 833, 1026, 833], dik: 1, sat: 90 }], [], { gece: [.34, .34, .46], odak: [.55, .4] });
  F.giris = T(W, H, [{ k: [295, 136, 518, 162, 521, 672, 300, 722], sat: 96, dik: 1, yaz: 'p_gun', isik: .3 }, { k: [1027, 238, 1190, 228, 1187, 617, 1027, 603], sat: 84, dik: 1, yaz: 'p_manav', isik: .3 }], [], { gece: [.42, .42, .50], odak: [.4, .5] });
  F.koridor = T(W, H, [{ k: [246, 69, 414, 69, 414, 377, 246, 377], sat: 80, dik: 1, yaz: 'p_firin', isik: .3 }, { k: [546, 244, 646, 244, 646, 434, 546, 434], sat: 70, dik: 1, yaz: 'p_kasap', isik: .24 }, { k: [660, 325, 733, 325, 733, 460, 660, 460], sat: 56, dik: 1, yaz: 'p_sark', isik: .2 }, { k: [868, 387, 924, 387, 924, 489, 868, 489], sat: 48, dik: 1, yaz: 'p_manav', isik: .2 }, { k: [1015, 387, 1070, 387, 1070, 489, 1015, 489], sat: 48, dik: 1, yaz: 'p_firin', isik: .2 }, { k: [1160, 387, 1218, 387, 1218, 489, 1160, 489], sat: 48, dik: 1, yaz: 'p_kasap', isik: .2 }], [], { gece: [.34, .34, .42], odak: [.48, .5] });
  F.kolon = T(1672, 1154, [{ k: [337, 203, 482, 188, 482, 902, 337, 890], sat: 110, dik: 1, yaz: 'p_yeni', isik: .4 }, { k: [922, 347, 1180, 330, 1180, 485, 922, 489], sat: 44 }, { k: [1204, 208, 1672, 158, 1672, 290, 1204, 326], sat: 40 }], [], { kes: [0, 0, 1, .755], gece: [.40, .38, .42], odak: [.24, .5] });
  F.manav = T(W, H, [{ k: [222, 190, 1452, 190, 1452, 443, 222, 443], sat: 56, yaz: 'gunun', hiz: .05, isik: .55, mod: 10 }], [[684, 430, 24, 38], [1302, 446, 44, 38]], { gece: [.26, .25, .32], odak: [.5, .45] });
  F.firin = T(W, H, [{ k: [0, 273, 752, 130, 752, 250, 0, 345], en: 7.2, yaz: 'firin', hiz: .035, mod: 8 }, { k: [752, 126, 1000, 134, 1000, 252, 752, 250], en: 2.2, yaz: 'firin', hiz: .035, faz: 7.2 * .0625, mod: 3 }, { k: [1000, 134, 1452, 232, 1452, 318, 1000, 252], en: 5, yaz: 'firin', hiz: .035, faz: 9.4 * .0625, mod: 6 }, { k: [1452, 408, 1655, 408, 1655, 610, 1452, 610], sat: 50 }], [], { gece: [.30, .27, .32], odak: [.5, .4] });
  F.dolap = T(W, H, [{ k: [152, 350, 1152, 18, 1152, 222, 152, 400], en: 11, yaz: 'aksam', hiz: .03, mod: 12, isik: .45 }, { k: [1152, 18, 1518, 178, 1518, 298, 1152, 222], en: 2.8, yaz: 'aksam', hiz: .03, faz: 11 * .0625, mod: 3 }, { k: [288, 550, 1107, 700, 1105, 796, 288, 579], en: 14, sat: 24, mod: 10 }, { k: [1194, 712, 1570, 640, 1570, 700, 1194, 795], en: 5, sat: 24, mod: 4 }], [], { gece: [.30, .30, .38], odak: [.62, .4] });
  F.raf = T(W, H, [{ k: [231, 68, 428, 40, 428, 848, 231, 817], sat: 120, dik: 1, isik: .4 }, { k: [644, 83, 1351, 229, 1351, 260, 644, 147], en: 13, sat: 22, yaz: 'raf', hiz: .03, mod: 9 }, { k: [645, 330, 1351, 350, 1351, 383, 645, 388], en: 13, sat: 22, yaz: 'raf', hiz: -.03, mod: 9 }, { k: [645, 557, 1351, 472, 1351, 502, 645, 620], en: 13, sat: 22, yaz: 'raf', hiz: .03, faz: .4, mod: 9 }, { k: [646, 825, 1353, 603, 1353, 633, 646, 884], en: 13, sat: 22, yaz: 'raf', hiz: -.03, faz: .3, mod: 9 }], [], { gece: [.30, .28, .34], odak: [.42, .5] });
  F.gondol = T(W, H, [{ k: [605, 63, 1222, 15, 1222, 226, 605, 240], sat: 50, en: 3, yaz: 'gondol', hiz: .04, isik: .45 }, { k: [400, 278, 522, 276, 525, 742, 402, 727], sat: 90, dik: 1, yaz: 'p_marka', isik: .3 }, { k: [566, 363, 1174, 366, 1174, 407, 566, 398], en: 14, sat: 20, mod: 6 }, { k: [566, 516, 1173, 549, 1173, 590, 566, 551], en: 14, sat: 20, mod: 6 }, { k: [566, 660, 1171, 724, 1171, 767, 566, 697], en: 14, sat: 20, mod: 6 }], [], { gece: [.28, .26, .31], odak: [.5, .45] });
}

/* ================= 3B mağaza ================= */
const plan = (x, y) => [(x - 960) / 100, (y - 580) / 100];
const YOL = [[128, 730], [650, 730], [650, 478], [1180, 478], [1180, 730], [1640, 730]].map(p => plan(p[0], p[1]));
const YOLB = (() => { let s = [0]; for (let i = 1; i < YOL.length; i++) s.push(s[i - 1] + Math.hypot(YOL[i][0] - YOL[i - 1][0], YOL[i][1] - YOL[i - 1][1])); return s; })();
function yolda(p) { const L = YOLB[YOLB.length - 1] * sik(p); let i = 1; while (i < YOLB.length - 1 && YOLB[i] < L) i++; const f = (L - YOLB[i - 1]) / (YOLB[i] - YOLB[i - 1]); return [kar(YOL[i - 1][0], YOL[i][0], f), kar(YOL[i - 1][1], YOL[i][1], f)]; }
const DURAK = [.18, .27, .43, .57, .70, .82, .955];                     // müşterinin durağa vardığı an (yolun oranı)
const CAPA = [[450, 470, 1.9], [637, 815, 1.1], [1040, 335, 1.75], [930, 555, 1.35], [1430, 560, .9], [1639, 427, 1.55], [1719, 722, .9]].map(p => { const q = plan(p[0], p[1]); return [q[0], p[2], q[1]]; });
function magazaKur() {
  const L = [], h = .15; const ekle = (x, y, z, sx, sy, sz, c, g, t) => L.push({ p: [x, y, z], s: [sx, sy, sz], c, g, t });
  const N = [1, 1, 1], C = RENK.map(rgb); let q;
  for (let z = 0; z < 17; z++) for (let y = 0; y < 9; y++) { q = plan(450, 323 + z * 19); ekle(q[0], .35 + y * .175, q[1], .10, h, h, C[0], 1, rnd(z * 9 + y)); }
  q = plan(450, 475); ekle(q[0] + .09, 1.05, q[1], .06, 1.75, 3.35, [.7, .7, .7], 0, 0); ekle(q[0] + .09, .1, q[1] - 1.5, .1, .2, .1, N, 0, 0); ekle(q[0] + .09, .1, q[1] + 1.5, .1, .2, .1, N, 0, 0);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 5; y++) { q = plan(577 + x * 19, 815); ekle(q[0], .22 + y * .175, q[1], h, h, .10, C[1], 2, rnd(x * 5 + y + 50)); }
  q = plan(644, 806); ekle(q[0], .5, q[1], 1.55, 1., .05, [.75, .75, .75], 0, 0);
  for (let x = 0; x < 42; x++) for (let y = 0; y < 4; y++) { q = plan(657 + x * 19, 322); ekle(q[0], .98 + y * .175, q[1], h, h, .10, C[2], 3, x / 42 * .7 + rnd(x + y * 42) * .3); }
  q = plan(1046, 372); ekle(q[0], .27, q[1], 7.95, .54, .42, [.95, .9, .95], 0, 0); ekle(q[0], .57, q[1], 8.05, .05, .5, [1.5, 1.45, 1.5], 0, 0); q = plan(1046, 312); ekle(q[0], .85, q[1], 8.1, 1.7, .05, [.7, .7, .7], 0, 0);
  for (let s = 0; s < 2; s++) { const yy = s ? 660 : 548; for (let k = 0; k < 4; k++) { q = plan(921, yy); ekle(q[0], .12 + k * .30, q[1], 3.75, .04, .38, [1.2, 1.2, 1.25], 0, 0);
    for (let x = 0; x < 20; x++) { q = plan(740 + x * 19, yy); if (k < 4) ekle(q[0], .24 + k * .30, q[1] - .02, .13, .10 + .10 * rnd(x * 3 + k * 7 + s), .24, [.75 + .7 * rnd(x + k * 20 + s * 90), .78 + .5 * rnd(x * 2 + k), .9 + .5 * rnd(x * 5 + k)], 0, 0); if (!s) ekle(q[0], .125 + k * .30, q[1] + .205, .15, .07, .03, C[3], 4, x / 20 * .7 + rnd(x + k * 20) * .3); } } }
  for (let x = 0; x < 7; x++) for (let y = 0; y < 2; y++) { q = plan(1257 + x * 57, 547 + y * 38); ekle(q[0], .25, q[1], .03, .5, .03, N, 0, 0); ekle(q[0], .56, q[1], .17, .12, .05, C[4], 5, .3); ekle(q[0], .10, q[1], .26, .2, .22, [.8, .8, .85], 0, 0); }
  q = plan(1639, 427); ekle(q[0], .65, q[1], .035, 1.3, .035, N, 0, 0); for (let a = 0; a < 26; a++) { const r = a < 10 ? .17 : .33, w = a < 10 ? a / 10 : (a - 10) / 16; ekle(q[0] + Math.cos(w * 6.283) * r, 1.32 + (a < 10 ? .06 : 0), q[1] + Math.sin(w * 6.283) * r, .07, .07, .07, C[5], 6, rnd(a) * .5); } ekle(q[0], 1.42, q[1], .15, .15, .15, C[5], 6, 0);
  for (let k = 0; k < 4; k++) { q = plan(1719, 671 + k * 38); ekle(q[0], .17, q[1], .72, .34, .17, [.95, .92, .98], 0, 0); for (let x = 0; x < 4; x++) for (let y = 0; y < 2; y++) ekle(q[0] - .285 + x * .19, .46 + y * .165, q[1], h, .14, .06, C[6], 7, rnd(k * 8 + x * 2 + y)); }
  const duv = (x0, y0, x1, y1) => { const a = plan(x0, y0), b = plan(x1, y1); ekle((a[0] + b[0]) / 2, .06, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) + .05, .12, Math.abs(b[1] - a[1]) + .05, [1.25, 1.2, 1.3], 0, 0); };
  duv(500, 300, 1792, 300); duv(1792, 300, 1792, 860); duv(500, 860, 1792, 860); duv(500, 300, 500, 680); duv(500, 780, 500, 860);
  for (let i = 0, n = 110; i < n; i++) { const p = yolda(i / n); ekle(p[0], .02, p[1], .045, .02, .045, [3.1, 2.9, 3.1], 0, 0); }
  ekle(0, .17, 0, .24, .24, .24, [1, .98, .94], 8, 0);                  // müşteri: beyaz piksel
  const isik = new Float32Array(28), renk = new Float32Array(21); [[450, 475, 10, 160], [644, 815, 70, 10], [1046, 345, 395, 22], [921, 560, 188, 18], [1428, 566, 180, 25], [1639, 427, 16, 16], [1719, 728, 36, 62]].forEach((a, i) => { const p = plan(a[0], a[1]); isik.set([p[0], p[1], a[2] / 100, a[3] / 100], i * 4); renk.set(C[i], i * 3); });
  const a = plan(500, 300), b = plan(1792, 860); KM.MGZ = { kume: KM.kume(L), isik, renk, ic: [a[0], a[1], b[0], b[1]] };
}
function kamera(o) { // hedef, uzaklık, eğim, sapma
  const { W, H } = KM.olcu(), asp = W / H, fov = o.fov || .62; const e = o.egim, s = o.sap, d = o.uz * (o.sigdir ? Math.max(1, (o.sigdir) / asp) : 1); const g = [o.h[0] + Math.sin(s) * Math.cos(e) * d, o.h[1] + Math.sin(e) * d, o.h[2] + Math.cos(s) * Math.cos(e) * d];
  let P = m4.persp(fov, asp, .1, 80); if (o.kay) { P = P.slice(); P[8] -= o.kay[0]; P[9] -= o.kay[1]; } return { vp: m4.carp(P, m4.bak(g, o.h, [0, 1, 0])), goz: g };
}
const ekrana = (vp, p) => { const r = m4.nokta(vp, p); return [(r[0] * .5 + .5) * innerWidth, (.5 - r[1] * .5) * innerHeight]; };
const BIR = new Float32Array(9).fill(1);
const fareE = { x: 0, y: 0, hx: 0, hy: 0, var: 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { fareE.hx = e.clientX / innerWidth * 2 - 1; fareE.hy = e.clientY / innerHeight * 2 - 1; fareE.var = 1; } });

/* ================= rakam karoları ================= */
let rakamK, montajK, bantA, bantB;
function rakamKur() {
  const c = document.createElement('canvas'), W = 920, H = 340; c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.font = '600 330px "Space Grotesk"'; x.textBaseline = 'alphabetic'; try { x.letterSpacing = '-13px'; } catch (e) {} const bb = x.measureText('+%8,1'), w = bb.actualBoundingBoxRight + bb.actualBoundingBoxLeft, yk = bb.actualBoundingBoxAscent + bb.actualBoundingBoxDescent, o = Math.min(W / w, H / yk); x.setTransform(o, 0, 0, o, 0, 0); x.fillText('+%8,1', bb.actualBoundingBoxLeft, bb.actualBoundingBoxAscent);
  const d = x.getImageData(0, 0, W, H).data, A = 8, L = []; for (let j = 0; j < H; j += A) for (let i = 0; i < W; i += A) { let s = 0; for (let v = 1; v < A; v += 2) for (let u = 1; u < A; u += 2) s += d[((j + v) * W + i + u) * 4 + 3]; if (s / 16 > 118) L.push([i, j]); }
  L.sort((a, b) => a[0] - b[0] + (rnd(a[1]) - .5) * 60); const M = 237, sut = 21, sat = Math.ceil(M / sut), R = RENK.map(rgb), K = [];
  L.forEach(([i, j], n) => { const m = n % M, sx = m % sut, sy = Math.floor(m / sut), bas = Math.floor(n / M); const kx = bas % 2, ky = (bas >> 1) % 2; // 237 büyük kare, her biri parçalara ayrılıp rakamı kurar
    K.push({ p: [(sx + .5) / sut + (kx - .5) * .0106, (sy + .5) / sat + (ky - .5) * .030, .0305], s: [(i + A / 2) / W, (j + A / 2) / H, A / H * 1.0], c: R[(sx + sy) % 5], g: i / W * .8 + rnd(n) * .2, t: rnd(m * 3.7) }); });
  rakamK = KM.kume(K, true);
}
function bantlariKur(im) {
  const yap = (w, parca) => { const c = document.createElement('canvas'); c.width = w; c.height = 128; const x = c.getContext('2d'); let px = 0, i = 0; while (px < w) { const p = im[parca[i++ % parca.length]], pw = p.width * 128 / p.height; x.drawImage(p, px, 0, pw, 128); px += pw; } return { c, d: KM.doku(c, { tekrar: 1 }) }; };
  bantA = yap(2624, ['b_flash', 'b_manav']); bantB = yap(3584, ['b_sf', 'b_kasap']);
  /* 17. sahne: tek tezgâhın bandı, küplerden */
  const n = 168, m = 14, c = document.createElement('canvas'); c.width = n; c.height = m; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; const p = im.b_kasap; x.drawImage(p, 0, 0, p.width * .905, p.height, 0, 0, n, m); const d = x.getImageData(0, 0, n, m).data; const K = [], s = .1, X0 = -n * s / 2;
  const kat = 12; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = (j * n + i) * 4; K.push({ p: [X0 + (i + .5) * s, 3.55 - j * s, 0], s: [s * .9, s * .9, .08], c: [Math.pow(d[o] / 255, 1.25), Math.pow(d[o + 1] / 255, 1.25), Math.pow(d[o + 2] / 255, 1.25)], g: 1, t: Math.floor(i / (n / kat)) / kat }); }
  const W2 = n * s, ek = (p, s, c, g, t = 0) => K.push({ p, s, c, g, t }); const T = [.10, .09, .12], O = [1, .42, .10], M = [.77, .075, .37];
  ek([0, .55, .55], [W2 * .92, 1.1, 1.05], [.93, .92, .90], 0); ek([0, 1.14, .55], [W2 * .94, .09, 1.2], [.80, .78, .74], 0); for (let i = 0; i < 6; i++) ek([-W2 * .46 + (i + .5) * W2 * .92 / 6, .55, 1.09], [W2 * .92 / 6 - .1, .92, .03], [.86, .845, .81], 0);
  /* 2: ölçü çizgileri (keşif) */ ek([0, 4.05, 0], [W2, .035, .035], M, 2, 0); ek([-W2 / 2, 4.05, 0], [.035, .34, .035], M, 2, .1); ek([W2 / 2, 4.05, 0], [.035, .34, .035], M, 2, .6); ek([W2 / 2 + .45, 2.95, 0], [.035, 1.4, .035], M, 2, .5); ek([W2 / 2 + .45, 3.65, 0], [.3, .035, .035], M, 2, .5); ek([W2 / 2 + .45, 2.25, 0], [.3, .035, .035], M, 2, .7);
  for (let i = 0; i < 5; i++) ek([-3.2, .02, 1.45 + i * .40], [.06, .03, .24], M, 2, i / 5); ek([-3.2, .82, 3.6], [.50, .84, .32], O, 2, .8); ek([-3.2, 1.44, 3.6], [.30, .30, .30], O, 2, .85); ek([-3.2, .21, 3.6], [.38, .40, .28], O, 2, .75);
  /* 5: taşıyıcı (projelendirme) */ for (let i = 0; i <= 6; i++) ek([-W2 / 2 + i * W2 / 6, 2.9, -.14], [.05, 1.5, .05], [.42, .40, .45], 3, i / 7); ek([0, 3.62, -.14], [W2, .05, .05], [.42, .40, .45], 4, 0); ek([0, 2.2, -.14], [W2, .05, .05], [.42, .40, .45], 4, .3); for (const sx of [-1, 1]) ek([sx * W2 * .47, 1.1, -.2], [.09, 2.2, .09], [.42, .40, .45], 3, .2);
  montajK = KM.kume(K);
}

/* ================= sahne parçaları ================= */
const leke = (x, y, s, g, c) => [x, y, s, g, rgb(c)];
/* ekrandaki içerik: fotoğraftaki görüntü ile Türkçe LED yazısı dönüşümlü */
const nobet = (t, bas, sure = 5.2, ara = 5.2, geri = .9) => { if (t < bas) return 0; const f = (t - bas) % (sure + ara); return f < geri ? yum(f / geri) : f < sure ? 1 : f < sure + geri ? 1 - yum((f - sure) / geri) : 0; };
const vu = new Float32Array(64);
const S = [];

/* 1 — Kapak: tek piksel yanar, başlığı yazar, yerine oturur */
S.push({ ot: [3.4], ipucu: [[[.45, 'guc'], [.95, 'vuu', 1.1]]], ciz(c) {
  const b = D('kapak-baslik').getBoundingClientRect(), t = c.t; const ev = dikey() ? [.76, .22] : [.7396, .315];
  const x0 = b.left / innerWidth, x1 = b.right / innerWidth, y = (b.top + b.height * .5) / innerHeight; const g = gc(ar(t, .9, 2.15)), d = gc(ar(t, 2.2, 2.95));
  const px = kar(kar(x0, x1 + .01, g), ev[0], d), py = kar(y, ev[1], d); const yan = t < .45 ? 0 : t < .55 ? .9 : t < .65 ? .15 : t < .72 ? 1 : t < .78 ? .4 : 1;
  D('kapak-baslik').style.setProperty('--p', t > 2.2 ? 1.05 : g);
  KM.duvar('kapak', { t: c.T, p: yan, p2: fareE.var * ar(t, 2.6, 3.4), pix: [px, py], fare: [fareE.x * .5 + .5, fareE.y * .5 + .5] });
}, org: () => dikey() ? [.76, .22] : [.7396, .315] });

/* 2 — Sessizlik: mağaza var, ışık yok */
S.push({ gecis: 1, sure: 1.15, ot: [4.6], ipucu: [[[0, 'vuu', 1.2, 1]]], ciz(c) {
  const t = c.t, g = cik(ar(t, 0, 2.6)), m = yolda(kar(.02, .70, yum(ar(t, .3, 4.4)))); const K = kamera({ h: k3([m[0], 0, m[1]], [.55, 0, .1], g), uz: kar(5, 20, g), egim: kar(1.25, .80, g), sap: kar(.5, dikey() ? -1.40 : -.30, g) + fareE.x * .05 + Math.sin(c.T * .13) * .02, kay: dikey() ? [.04, .06] : [.13, -.01], sigdir: dikey() ? .74 : 1.75 });
  KM.temizle([.098, .090, .110]); KM.magaza({ vp: K.vp, t: c.T, on: new Float32Array(9), buyu: BIR, musteri: [m[0], 0, m[1]] }); c.K = K; S[1].son = ekrana(K.vp, [m[0], .2, m[1]]);
}, org: () => { const p = S[1].son || [innerWidth * .5, innerHeight * .5]; return [p[0] / innerWidth, p[1] / innerHeight]; } });

/* 3 — Kanıt: 237 kare, rakamı kurar */
S.push({ gecis: 1, sure: 1.05, ot: [4.2], ipucu: [[[.5, 'tik'], [.62, 'tik'], [.74, 'tik'], [1.35, 'vuu', .9], [2.55, 'akor']]], ciz(c) {
  KM.temizle(KAGIT); const t = c.t; const k = kutu('rakam'); const r = D('rakam').firstElementChild.getBoundingClientRect(); const y = [r.left, r.top + r.height * .5 - r.width * 340 / 920 * .5, r.width, r.width * 340 / 920];
  const P = dikey() ? [innerWidth * .07, k[1] - innerHeight * .02, innerWidth * .86, k[3] * 1.2] : [k[0], k[1] + k[3] * .02, k[2], k[3] * .96];
  KM.rakam(rakamK, { t: c.T, gir: ar(t, .25, 1.15), p: ar(t, 1.35, 2.65), yer: P, hedef: y });
}, dom(c) { if (c.sayTamam) return; $$('#s-kanit [data-say]').forEach((e, i) => { const h = +e.dataset.say, b = i ? 2.0 + i * .2 : .45, f = cik(ar(c.t, b, b + 1)); e.textContent = (e.dataset.on || '') + Math.round(h * f) + (e.dataset.son || ''); }); } });

/* 4 — Yol: yedi durak sırayla yanar */
S.push({ gecis: 3, sure: .95, ot: [6.2], ipucu: [[[0, 'vuu', .9]]], ciz(c) {
  const t = c.t, p = kar(.0, 1, ar(t, .7, 5.1)); const m = yolda(p), on = new Float32Array(9); DURAK.forEach((d, i) => { on[i + 1] = ar(p, d - .015, d + .07); if (c.ileri && p >= d && !(c.not_ & 1 << i)) { c.not_ |= 1 << i; if (t < 5.6) KM.ses.nota(i); } });
  const g = yum(ar(t, .2, 5)); const K = kamera({ h: [.45, 0, .15], uz: kar(14.5, 18.2, g), egim: kar(.60, .88, g), sap: dikey() ? -1.40 : kar(-.62, -.26, g) + fareE.x * .05, kay: dikey() ? [.04, .17] : [.02, -.11], sigdir: dikey() ? .86 : 1.72 }); 
  KM.temizle([.098, .090, .110]); KM.magaza({ vp: K.vp, t: c.T, on, buyu: BIR, musteri: [m[0], 0, m[1]] });
  const li = $$('#yol-etiket li'); if (dikey()) li.forEach((e, i) => { e.style.transform = ''; e.classList.toggle('yan', on[i + 1] > .3); }); else li.forEach((e, i) => { const q = ekrana(K.vp, CAPA[i]); e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; e.classList.toggle('yan', on[i + 1] > .3); });
  S[3].son = ekrana(K.vp, [-5.1, 1.1, -1.05]);
}, org: () => { const p = S[3].son || [innerWidth * .2, innerHeight * .5]; return [p[0] / innerWidth, p[1] / innerHeight]; } });

const par = () => [fareE.x, fareE.y];
/* 5 — Cephe: gece, bina söner, LED modül modül yanar */
S.push({ gecis: 7, sure: 1.25, durak: 1, ot: [4.4, 2.6], ipucu: [[[.1, 'vuu', 1.1], [1.25, 'guc']], [[0, 'kilit'], [.25, 'kilit'], [.45, 'kilit']]], ciz(c) {
  const t = c.t, s = c.st; KM.duvar('sakin', { t: c.T, leke: [leke(.6, .4, 2.6, .10, '#FF6B1A')] });
  const mur = i => nobet(s, 6.5); const y = i => ar(s, 1.15 + i * .28, 2.9 + i * .28), top = ar(s, 1.4, 3.1);
  KM.foto('cephe', F.cephe, { kutu: kutu('ph-cephe'), t: c.T, yan: y, murekkep: mur, ortam: .02 + .80 * top * (1 - .35 * mur()), sacilma: .85, yakin: 1.10 - .10 * cik(ar(s, 0, 4)) + .02 * Math.sin(c.T * .2) + .02, nokta: [.47, .4], kayma: par() });
  if (c.b > 0) { KM.foto('totem', F.totem, { kutu: kutu('ph-totem'), t: c.T, ac: ar(t, .15, .95), bicim: 2, yan: i => ar(t, .9 + i * .2, 1.9), murekkep: () => nobet(t, 4.5), ortam: .35 + .65 * ar(t, 1, 2), kayma: par() });
    KM.foto('kafe', F.kafe, { kutu: kutu('ph-kafe'), t: c.T, ac: ar(t, .35, 1.15), bicim: 1, yan: i => ar(t, 1.1 + i * .16, 1.9 + i * .16), ortam: .35 + .65 * ar(t, 1.2, 2.2), kayma: par() }); }
} });

/* 6 — Giriş: kapı açılır, içeri yürünür; koridor yön gösterir */
S.push({ gecis: 6, sure: 1.35, durak: 2, ot: [3.6, 4.2], ipucu: [[[.1, 'vuu', 1.2]], [[0, 'vuu', 1.1, 1]]], ciz(c) {
  const t = c.t, s = c.st, b1 = c.b > 0; const yur = .16 * cik(ar(s, .2, 4.5)) + (b1 ? 5 * Math.pow(ar(t, 0, 1.1), 2) : 0);
  if (!b1 || t < 1.3) KM.foto('giris', F.giris, { kutu: kutu('ph-giris'), t: c.T, yan: i => ar(s, .8 + i * .45, 1.9 + i * .45), murekkep: i => nobet(s - i * .4, 5), ortam: .55 + .45 * ar(s, .6, 1.8), yuru: [.80, .47, yur], kayma: par() });
  if (b1) { if (t >= 1.3) KM.duvar('sakin', { t: c.T, leke: [leke(.5, .1, 2.4, .10, '#F5503A')] }); KM.foto('koridor', F.koridor, { kutu: kutu('ph-koridor'), t: c.T, ac: ar(t, .25, 1.35), bicim: 0, kaynak: [.62, .5], yan: i => ar(t, .9 + i * .22, 1.7 + i * .22), murekkep: i => nobet(t - i * .25, 3.4), ortam: .5 + .5 * ar(t, 1, 2), yuru: [.508, .53, .34 * cik(ar(t, .2, 7))], kayma: par() });
    KM.foto('kolon', F.kolon, { kutu: kutu('ph-kolon'), t: c.T, ac: ar(t, .7, 1.5), bicim: 2, yan: i => ar(t, 1.5, 2.5), murekkep: i => i ? 0 : nobet(t, 5), ortam: .5 + .5 * ar(t, 1.5, 2.5) }); }
} });

/* 7 — Tezgâh: kamera tezgâhlar boyunca yana kayar */
S.push({ gecis: 5, sure: .95, durak: 3, ot: [3.4, 3], ipucu: [[[0, 'vuu', .8]], [[0, 'vuu', .9]]], ciz(c) {
  const t = c.t, s = c.st; KM.duvar('sakin', { t: c.T, leke: [leke(.5, .8, 2.4, .12, '#E9335A')] });
  KM.foto('manav', F.manav, { kutu: kutu('ph-manav'), t: c.T, yan: i => ar(s, .7, 2.1), murekkep: () => nobet(s, 4.6), ortam: .18 + .62 * ar(s, 1, 2.3), sacilma: .7, kayma: par(), yakin: 1.02 });
  if (c.b > 0) { KM.foto('firin', F.firin, { kutu: kutu('ph-firin'), t: c.T, yan: i => ar(t, .5 + i * .15, 1.5 + i * .15), murekkep: i => i > 2 ? 0 : nobet(t, 3.4), ortam: .25 + .75 * ar(t, .6, 1.7), kayma: par() });
    KM.foto('dolap', F.dolap, { kutu: kutu('ph-dolap'), t: c.T, yan: i => ar(t, .8 + i * .15, 1.8 + i * .15), murekkep: i => i > 1 ? 0 : nobet(t, 4.4), ortam: .3 + .7 * ar(t, .9, 2), kayma: par() }); }
} });

/* 8 — Raf: LED'in alt pikselinden rafın tamamına */
S.push({ gecis: 2, sure: .7, durak: 4, ot: [4, 2.6], ipucu: [[[.55, 'vuu', 1.7], [2.3, 'kilit'], [2.45, 'kilit'], [2.6, 'kilit'], [2.75, 'kilit']], [[0, 'vuu', .6]]], ciz(c) {
  const t = c.t, s = c.st; KM.duvar('sakin', { t: c.T, leke: [leke(.4, .5, 2.4, .10, '#DF176F')] }); const g = gc(ar(s, .15, 2.55)); const z = Math.exp(Math.log(70) * (1 - g)); const mk = s < 2.6 ? 1 : 0;
  KM.foto('raf', F.raf, { kutu: kutu('ph-raf'), t: c.T, yakin: z * 1.0, nokta: k3([.1975, .33, 0], [.42, .5, 0], Math.pow(g, 5)).slice(0, 2), makro: mk, yan: i => i ? ar(s, 2.0 + i * .16, 2.9 + i * .16) : 1, murekkep: i => i ? nobet(s - i * .12, 5) : 0, ortam: .22 + .78 * ar(s, 2.1, 3.2), kayma: mk ? [0, 0] : par() });
  if (c.b > 0) KM.foto('gondol', F.gondol, { kutu: kutu('ph-gondol'), t: c.T, ac: ar(t, .15, 1.1), bicim: 4, yan: i => ar(t, .9 + i * .14, 1.8 + i * .14), murekkep: i => i > 1 ? 0 : nobet(t, 4), ortam: .4 + .6 * ar(t, 1, 2), kayma: par() });
} });

/* 9 — Etiket: e-mürekkep. Bütün duvar aynı anda öğrenir */
const URUN = [['Mango', 'kg', 79.95], ['Domates', 'kg', 44.9], ['Ayran', '1 L', 38.5], ['Fındık ezmesi', '350 g', 124.9], ['Elma', 'kg', 52.9], ['Türk kahvesi', '250 g', 244], ['Çavdar ekmeği', 'adet', 29.9], ['Muz', 'kg', 89.9], ['Dana kıyma', 'kg', 549], ['Limon', 'kg', 39.9], ['Zeytinyağı', '1 L', 329], ['Yoğurt', '1 kg', 74.5], ['Simit', 'adet', 15], ['Maydanoz', 'demet', 12.5], ['Makarna', '500 g', 27.9], ['Portakal', 'kg', 34.9], ['Beyaz peynir', '500 g', 164.9], ['Pirinç', '1 kg', 79.9], ['Çay', '500 g', 149.9], ['Ispanak', 'kg', 49.9], ['Kruvasan', 'adet', 45], ['Tavuk but', 'kg', 129.9], ['Soğan', 'kg', 19.9], ['Salatalık', 'kg', 42.9]];
const tl = v => v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let etTur = 0, etKurulu = false;
function etiketKur() { const k = D('et-izgara'); if (etKurulu) return; etKurulu = true; k.innerHTML = URUN.map((u, i) => `<div class="et" style="--i:${i}"><span>${u[0]}</span><small>${u[1]}</small><b></b><i></i></div>`).join(''); fiyatYaz(); }
function fiyatYaz() { $$('#et-izgara .et b').forEach((e, i) => { const f = URUN[i][2], y = etTur % 2 ? Math.max(5, Math.round(f * (.78 + .14 * rnd(i + 3)) * 2) / 2 - .1) : f; const [a, b] = tl(y).split(','); e.innerHTML = `${a}<sup>,${b}</sup><u>₺</u>`; }); }
KM.fiyatDegis = function () { const k = D('et-izgara'); if (k.classList.contains('tazele')) return; k.classList.add('tazele'); KM.ses.eink(); setTimeout(() => { etTur++; fiyatYaz(); k.classList.toggle('indirim', etTur % 2 === 1); }, 420); setTimeout(() => k.classList.remove('tazele'), 900); };
S.push({ gecis: 8, sure: .75, durak: 5, ot: [2.6, 1.6], ipucu: [[[0, 'eink'], [2.9, () => KM.fiyatDegis()]], [[0, 'eink']]], gir: etiketKur, ciz(c) { KM.duvar('sakin', { t: c.T, leke: [leke(.75, .45, 2.0, .22, '#C81D94'), leke(.1, .95, 3, .12, '#7728D8')] }); } });

/* 10 — Kasa: ürünler okunur, toplam yazılır, ekran son sözü söyler */
S.push({ gecis: 9, sure: .9, durak: 7, ot: [4.4, 1.6], ipucu: [[[.1, 'vuu', .7], [1.35, 'bip'], [1.85, 'bip'], [2.35, 'bip'], [3.1, 'akor']], [[.05, 'kilit'], [.2, 'kilit'], [.35, 'kilit']]], ciz(c) { KM.duvar('sakin', { t: c.T, leke: [leke(.70, .42, 1.9, .30, '#A336CC'), leke(.15, .9, 3, .10, '#FF6B1A')] }); },
  dom(c) { const t = c.st, A = [[1.35, 244], [1.85, 282.5], [2.35, 312.4]]; let v = 0; for (const [z, n] of A) if (t >= z) v = n; D('ke-top').textContent = tl(v) + ' ₺'; const e = D('kasa-ekran'); $$('#kasa-ekran li').forEach((l, i) => l.classList.toggle('var', t >= A[i][0])); e.classList.toggle('son', t > 3.05); e.style.setProperty('--t', sik((t - 1) / 1.6)); } });

/* 11 — Analiz: aynı mağaza, kâğıt üzerinde */
let anSec = 0;
S.push({ gecis: 4, sure: 1.1, ot: [6.4], acik: 1, ipucu: [[[0, 'vuu', .8], [1.7, 'tik'], [2.4, 'tik'], [3.1, 'tik'], [3.8, 'tik'], [4.5, 'tik'], [5.7, 'kilit']]], gir() { anSec = 0; }, ciz(c) {
  const t = c.t, on = new Float32Array(9), bu = new Float32Array(9).fill(1); const Z = { 1: 1.7, 3: 2.4, 4: 3.1, 5: 3.8, 6: 4.5 }; for (let i = 1; i < 8; i++) { on[i] = Z[i] ? yum(ar(t, Z[i], Z[i] + .6)) : 0; if (!Z[i]) bu[i] = 1 - yum(ar(t, 5.5, 6.2)); if (anSec && anSec !== i) on[i] *= .12; }
  const g = cik(ar(t, 0, 2.4)); const K = kamera({ h: [.35, 0, .1], uz: kar(22, 30.5, g), egim: kar(1.35, .96, g), sap: kar(-.7, -.26, g) + fareE.x * .04, kay: dikey() ? [0, .17] : [-.52, -.40], sigdir: 1.72 * (dikey() ? .62 : 1) }); const m = yolda((c.T * .055) % 1);
  KM.temizle(KAGIT); KM.magaza({ vp: K.vp, t: c.T, on, buyu: bu, musteri: [m[0], 0, m[1]], kagit: 1 });
} });
KM.analizSec = i => { anSec = i; };

/* 12 — İçerik: önce boş ekran, sonra yayın */
S.push({ gecis: 10, sure: 1.05, ot: [2.2, 2], ipucu: [[[0, 'kapan']], [[0, 'guc'], [.25, 'kilit'], [.4, 'kilit'], [.55, 'kilit']]], cikis() { D('kasap-video').pause(); }, vurus(b) { const v = D('kasap-video'); if (b > 0 && !KM.sabit) { try { v.currentTime = 0; } catch (e) {} const p = v.play(); if (p) p.catch(() => {}); } else v.pause(); }, ciz(c) { KM.duvar('bos', { t: c.T, adim: 20, p: c.b > 0 ? ar(c.t, 0, 1.2) : 0, renk: [1, .07, .12] }); },
  dom(c) { if (c.b) return; const e = D('sinyal'), w = innerWidth - e.offsetWidth, h = innerHeight - e.offsetHeight, u = (a, m) => { const x = a % (2 * m); return x < m ? x : 2 * m - x; }; const hiz = innerWidth * .085; e.style.transform = KM.sabit ? `translate(${w * .8}px,${h * .8}px)` : `translate(${u(c.T * hiz + w * .62, w).toFixed(1)}px,${u(c.T * hiz * .72 + h * .3, h).toFixed(1)}px)`; } });

/* 13 — Yayın: bir gün, on saniyede */
let gunEl = null;
KM.gun = v => { gunEl = v; };
S.push({ gecis: 2, sure: 1, ot: [8.2], ipucu: [[[0, 'vuu', .9]]], gir() { gunEl = null; }, ciz(c) { const o = gunEl != null ? gunEl : ar(c.t, 1.2, 8); c.gun = o; const yk = $('#yy .yy-sat .yy-kol').getBoundingClientRect(); KM.duvar('gok', { t: c.T, adim: 40, p: o, p2: ar(c.t, 0, 1.2), pix: [(yk.left + yk.width * o) / innerWidth, 0] }); },
  dom(c) { const o = c.gun = gunEl != null ? gunEl : ar(c.t, 1.2, 8), dk = Math.round(o * 12 * 60 / 5) * 5; D('yy-saat').textContent = String(8 + Math.floor(dk / 60)).padStart(2, '0') + '.' + String(dk % 60).padStart(2, '0'); D('yy').style.setProperty('--o', o); $$('#yy .yy-kol i').forEach(e => { const a = +e.style.getPropertyValue('--a') / 3, b = +e.style.getPropertyValue('--b') / 3; e.style.setProperty('--f', sik((o - a) / b)); e.classList.toggle('simdi', o >= a && (o < a + b || o === 1 && a + b >= 1)); }); const sa = Math.floor(o * 12 + 1e-6); if (c.ileri && gunEl == null && sa !== c.sonSaat && c.t > 1.2) { c.sonSaat = sa; if (sa % 1 === 0) KM.ses.tik(.035); } } });

/* 14 — Ses: karanlık, yalnız dalga */
S.push({ gecis: 11, sure: 1.7, durak: 6, ot: [3, 7.4], ipucu: [[[.9, () => KM.ses.muzik(true)]], [[.02, () => KM.ses.anons()]]], cikis() { KM.ses.muzik(false); }, vurus(b, ileri) { if (!ileri) KM.ses.muzik(true); }, ciz(c) {
  const t = c.t, g = c.b ? ar(t, 1.1, 1.5) * (1 - ar(t, 6.3, 7)) : 0; KM.ses.seviye(vu, c.T, g); const f = c.b ? Math.max(.42 * ar(t, 6.6, 7.2), g) : 0; const y = kutu('ses-durum'); KM.duvar('ses', { t: c.T, adim: 15, vu, p: c.b ? Math.max(g, ar(t, 0, .3) * .35 * (1 - g)) * 1 + 0 * f : 0, p2: (c.b ? .30 : .36) * yum(ar(c.st, 1.1, 2.4)), pix: [.5, dikey() ? .42 : .475] }); },
  dom(c) { const Z = [1.3, 2.88, 4.36, 5.38]; $$('#ses-anons span').forEach((e, i) => e.classList.toggle('soyle', c.b > 0 && c.t >= Z[i])); D('ses-durum').textContent = c.b === 0 ? 'Mağaza müziği' : c.t < 6.6 ? 'Anons' : 'Müzik devam ediyor'; } });

/* 15 — Pro-Inter: 31 metre boyunca uçuş */
S.push({ gecis: 5, sure: .8, ot: [5.4], ipucu: [[[0, 'vuu', 3.2], [3.3, 'akor']]], ciz(c) {
  const t = c.t, A = 13.12, B = 17.92, ara = .0; const p = gc(ar(t, .15, 3.25)), q = gc(ar(t, 2.9, 4.6)); const uz = A + B; const x = kar(-1.2, uz - 1.5, p); const dk = dikey();
  const gz = k3([x, 1.75 + Math.sin(p * 3.14) * .25, kar(1.55, 1.75, p)], dk ? [-1.6, 1.75, 4.2] : [-.6, 1.62, 2.95], q), hd = k3([x + 3.4, 1.72, -.6], dk ? [5.6, .75, -2.2] : [7.5, 1.06, -2.7], q); gz[0] += fareE.x * .15 * q; 
  const { W, H } = KM.olcu(); const vp = m4.carp(m4.persp(kar(1.05, dk ? .95 : .72, q), W / H, .05, 90), m4.bak(gz, hd, [0, 1, 0])); KM.temizle([.075, .070, .086]);
  const y0 = 1.5, h = .64, kay = c.T * .012; for (const [d, o, w] of [[bantA, 0, A], [bantB, A + ara, B]]) { KM.serit({ vp, goz: gz, o: [o, 2 * 1.24 - y0 - h, 0], x: [w, 0, 0], y: [0, h, 0], doku: d.d, led: [d.c.width, 128], kis: .20, yansi: 1, kay: -kay, sis: .045 }); KM.serit({ vp, goz: gz, o: [o, y0, 0], x: [w, 0, 0], y: [0, h, 0], doku: d.d, led: [d.c.width, 128], kis: 1.05, kay, sis: .02 }); }
  if (metreK) KM.kupler(metreK, { vp, t: c.T, on: BIR, buyu: BIR, montaj: 1, sonuk: [1, 1, 1] }); c.metre = sik((x + 1.2) / (uz - .3)) * uz; c.q = q;
}, dom(c) { const e = D('pi-sayac'); e.textContent = tl(c.t > 3.2 ? 31.04 : Math.min(31.04, c.metre || 0)) + ' m'; e.style.opacity = 1 - ar(c.t, 3.15, 3.5); } });
let metreK;
function metreKur() { const K = []; for (let i = 0; i <= 31; i++) { const b = i % 5 === 0; K.push({ p: [i, 1.36, .02], s: [.018, b ? .20 : .10, .018], c: b ? [.95, .55, .35] : [.45, .42, .5], g: 6, t: 0 }); } metreK = KM.kume(K); }

/* 16 — Bir kampanya, beş yüzey */
const IS = { p_hachee: { r: [6, 5, 36, 22.2], f: [33.1, 67, 33.4, 20.8] }, p_insta: { r: [5.2, 3.8, 32.6, 27.2], f: [59.4, 70, 33.6, 22.6] }, p_katalog: { r: [32.5, 16.6, 35.2, 27.2], f: [60.2, 77, 33.6, 17.2] }, p_kart: { r: [4, 3, 24, 37.8], f: [63, 48.6, 25, 34.6] }, b_sf: { r: [72.4, 6, 14.6, 88] }, b_kasap: { f: [[7.2, 10, 4.7, 82], [20.5, 10, 4.5, 82], [34.2, 10, 4.5, 82], [47.3, 10, 4.5, 82], [63, 10, 4.5, 82], [76.6, 10, 4.3, 82], [89.6, 10, 4.5, 82]] } };
function kampanyaKur() { $$('#km figure').forEach(f => { const a = f.dataset.r, a2 = f.dataset.f || a, d = f.firstElementChild; const img = (n, c) => `<img class="${c}" src="medya/${n}.jpg" alt="">`; const kes = (n, k, c) => (Array.isArray(k[0]) ? k : [k]).map(b => `<i class="km-kes ${c}" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%;background-image:url(medya/${n}.jpg);background-size:${1e4 / b[2]}% ${1e4 / b[3]}%;background-position:${b[0] / (100 - b[2]) * 100}% ${b[1] / (100 - b[3]) * 100}%"></i>`).join('');
  d.innerHTML = img(a, 'km-as') + (a2 !== a ? img(a2, 'km-as2') : '') + img(a + '_k', 'km-kir') + kes(a, IS[a].r, 'ro') + kes(a2, IS[a2].f, 'fi'); }); }
S.push({ gecis: 4, sure: .95, ot: [2.6, 4.9], ipucu: [[[.5, 'kilit'], [.7, 'kilit'], [.9, 'kilit'], [1.1, 'kilit'], [1.3, 'kilit']], [[.1, 'nota', 0], [1.7, 'nota', 2], [3.3, 'nota', 4]]], ciz(c) { KM.duvar('sakin', { t: c.T, leke: [leke(.5, .55, 2.1, c.b && c.t > 3.3 ? .16 + .12 * ar(c.t, 3.3, 3.8) : .16, '#C4135F')] }); },
  dom(c) { const k = D('km'), a = !c.b ? 0 : c.t < 1.7 ? 1 : c.t < 3.3 ? 2 : c.t < 5.2 ? 3 : 4; if (k.dataset.a !== String(a)) { k.dataset.a = a; $$('#km-soz span').forEach((e, i) => { e.classList.toggle('var', a > i); e.classList.toggle('simdi', a === i + 1); }); } } });

/* 17 — Tek reyon: ölçü, taşıyıcı, paneller, yayın */
S.push({ gecis: 1, sure: 1, acik: 1, ot: [7], ipucu: [[[1.2, 'tik'], [2.5, 'kilit'], [3.8, 'vuu', 1.3], [4.2, 'kilit'], [4.5, 'kilit'], [4.8, 'kilit'], [5.1, 'kilit'], [5.6, 'guc'], [6, 'akor']]], ciz(c) {
  const t = c.t, bu = new Float32Array(9).fill(1); bu[2] = ar(t, 1.1, 2.3); bu[3] = bu[4] = ar(t, 2.4, 3.6); const on = new Float32Array(9); on[1] = ar(t, 5.5, 6.7); const a = kutu('bs-alan'); const cx = (a[0] + a[2] / 2) / innerWidth * 2 - 1, cy = 1 - (a[1] + a[3] * .46) / innerHeight * 2; const { W, H } = KM.olcu();
  const fov = .5, gen = 19.5, uzak = Math.max(gen / (a[2] / innerWidth) / (2 * Math.tan(fov / 2) * W / H), 5.3 / (a[3] / innerHeight) / (2 * Math.tan(fov / 2))); const s = kar(-.42, -.17, cik(ar(t, .2, 6.5))) + fareE.x * .05; const g = [Math.sin(s) * uzak, 2.1 + uzak * .16, Math.cos(s) * uzak]; const P = m4.persp(fov, W / H, .5, 120); P[8] -= cx; P[9] -= cy;
  KM.temizle(KAGIT); KM.kupler(montajK, { vp: m4.carp(P, m4.bak(g, [0, 2.1, 0], [0, 1, 0])), t: c.T, on, buyu: bu, montaj: ar(t, 3.7, 5.4), kagit: 1, sonukK: [.17, .16, .19] });
}, dom(c) { const Z = [1.1, 2.4, 3.7, 5.5]; $$('#bs-adim li').forEach((e, i) => { e.classList.toggle('var', c.t >= Z[i]); }); }, org: () => { const a = kutu('bs-alan'); return [(a[0] + a[2] / 2) / innerWidth, (a[1] + a[3] * .24) / innerHeight]; } });

/* 18 — Kapanış: tek pikselden bütün duvara. Yazılanı duvar söyler */
const yazT = document.createElement('canvas'), yazX = yazT.getContext('2d'); let yazD, yazSon = '', yazBas = 0;
const SOZ = ['Cephe çağırır', 'Giriş karşılar', 'Tezgâh iştah açar', 'Raf ikna eder', 'Etiket doğruyu söyler', 'Hoparlör herkese ulaşır', 'Kasa son sözü söyler'];
KM.mesaj = new URLSearchParams(location.search).get('mesaj') || '';
S.push({ gecis: 7, sure: 1.1, ot: [4.2], ipucu: [[[0, 'vuu', .9], [.95, 'tik'], [1.35, 'guc'], [1.4, 'vuu', 1.6], [2.4, 'akor']]], ciz(c) {
  const t = c.t, b = KM.birim() / KM.olcu().dpr, ad = 14, P = Math.max(4, Math.round(ad * KM.birim())) / KM.olcu().dpr; const sut = Math.ceil(innerWidth / P), k = kutu('kp-duvar'), m = D('kp-metin').getBoundingClientRect(); const sat = 27, y0 = Math.max(1, Math.round((k[1] + k[3] / 2) / P - sat / 2)); const w = KM.mesaj.trim(); const gec = c.T - yazBas; const soz = w || SOZ[Math.floor(Math.max(0, t - 2.4) / 3.4) % SOZ.length];
  if (soz !== yazSon) { yazSon = soz; yazBas = c.T; }
  if (yazT.width !== sut || yazT.height !== sat) { yazT.width = sut; yazT.height = sat; yazD = null; } yazX.fillStyle = '#000'; yazX.fillRect(0, 0, sut, sat); yazX.fillStyle = '#fff'; yazX.textBaseline = 'alphabetic'; const met = w ? w.toLocaleUpperCase('tr-TR') : soz; const F0 = 23; yazX.font = `700 ${F0}px "Space Grotesk"`; let bo = Math.max(13, Math.min(F0, F0 * (sut - 8) / yazX.measureText(met).width)); yazX.font = `700 ${bo.toFixed(1)}px "Space Grotesk"`; const g = yazX.measureText(met).width, ty = Math.round(sat / 2 + bo * .33); let x = Math.round((sut - g) / 2); if (g > sut - 4) { const yol = g + sut * .35; x = sut * .06 - ((c.T - yazBas) * 16) % yol; yazX.fillText(met, x + yol, ty); } yazX.fillText(met, x, ty);
  if (!w) { const a = KM.sabit ? 1 : sik((c.T - yazBas) / .5); const aa = Math.round((1 - yum(a)) * sut); yazX.fillStyle = '#000'; yazX.fillRect(sut - aa, 0, aa, sat); }
  if (!yazD) yazD = KM.doku(yazT, { sade: 1 }); else KM.dokuYenile(yazD, yazT);
  const pp = 1.6 * b * 10; KM.duvar('kapanis', { t: c.T, adim: ad, p: t < 1.4 ? .02 * ar(t, .95, 1) : .02 + .98 * cik(ar(t, 1.4, 3.5)), p2: yum(ar(t, 2.3, 2.9)), pix: S[0].org(), yazi: yazD, yaziKutu: [0, y0 * P, sut * P, sat * P], sessiz: [m.left - pp, m.top - pp, m.width + 2 * pp, m.height + 2 * pp] });
} });

KM.S = S; KM.fare = fareE; KM.RENK = RENK;
KM.sahneKur = function (im) { atlas(); fotolar(); magazaKur(); rakamKur(); bantlariKur(im); metreKur(); };
KM.domKur = function () { kampanyaKur(); etiketKur(); };
})();
