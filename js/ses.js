/* Sesler: hepsi tarayıcıda üretilir; yalnız anons bir kayıttır (medya/anons.mp3). */
(function () {
'use strict';
const KM = window.KM = window.KM || {};
let c, ana, sus, cozumle, veri, muzikK, muzikS, anonsBuf, muzikBuf, acik = true, gurultu;
const S = KM.ses = { get acik() { return acik; }, hazir: () => !!c && c.state === 'running' };
S.baslat = function () {
  if (c) { if (c.state === 'suspended') c.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { c = new AC(); } catch (e) { return; }
  ana = c.createGain(); ana.gain.value = .55; cozumle = c.createAnalyser(); cozumle.fftSize = 512; cozumle.smoothingTimeConstant = .72; veri = new Uint8Array(cozumle.frequencyBinCount);
  sus = c.createGain(); sus.gain.value = acik ? 1 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -14; ana.connect(k); k.connect(cozumle); cozumle.connect(sus); sus.connect(c.destination);
  gurultu = c.createBuffer(1, c.sampleRate, c.sampleRate); const g = gurultu.getChannelData(0); for (let i = 0; i < g.length; i++) g[i] = Math.random() * 2 - 1;
  if (window.MEDYA && MEDYA.ses_anons) { const b = atob(MEDYA.ses_anons), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); c.decodeAudioData(u.buffer, x => anonsBuf = x, () => {}); }
  muzikYap();
};
document.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : c.resume(); });
S.degistir = function () { acik = !acik; if (c) sus.gain.setTargetAtTime(acik ? 1 : 0, c.currentTime, .05); return acik; };
const tamam = () => c && c.state === 'running';
function ton(f, t, s, v, tip = 'sine', hed) { const o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.setValueAtTime(f, t); if (hed) o.frequency.exponentialRampToValueAtTime(hed, t + s); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + s); o.connect(g); g.connect(ana); o.start(t); o.stop(t + s + .02); }
function hisir(t, s, v, f0, f1, q = 1, tip = 'bandpass') { const n = c.createBufferSource(); n.buffer = gurultu; n.loop = true; const f = c.createBiquadFilter(); f.type = tip; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + s); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + s * .35); g.gain.exponentialRampToValueAtTime(.0001, t + s); n.connect(f); f.connect(g); g.connect(ana); n.start(t); n.stop(t + s + .02); }
const NOTA = [261.63, 329.63, 392, 493.88, 587.33, 659.25, 783.99, 987.77];
S.nota = i => { if (!tamam()) return; const t = c.currentTime; ton(NOTA[i % 8], t, 1.5, .16, 'triangle'); ton(NOTA[i % 8] * 2, t, .7, .05); };
S.akor = () => { if (!tamam()) return; const t = c.currentTime; [130.81, 261.63, 392, 493.88, 659.25].forEach((f, i) => ton(f, t + i * .045, 2.6, .09, 'triangle')); };
S.tik = (v = .08) => { if (tamam()) { ton(2100, c.currentTime, .035, v, 'square'); } };
S.kilit = () => { if (!tamam()) return; const t = c.currentTime; ton(160, t, .12, .22, 'sine', 70); hisir(t, .05, .12, 2400, 900, 2); };
S.vuu = (s = .8, y) => { if (tamam()) hisir(c.currentTime, s, .20, y ? 2600 : 320, y ? 260 : 3200, 1.1); };
S.bip = () => { if (tamam()) ton(1318, c.currentTime, .11, .11, 'square'); };
S.eink = () => { if (!tamam()) return; const t = c.currentTime; for (let i = 0; i < 4; i++) hisir(t + i * .13, .05, .10, 1800, 1400, 6); };
S.guc = () => { if (!tamam()) return; const t = c.currentTime; ton(52, t, 1.5, .30, 'sine', 104); hisir(t, 1.3, .07, 240, 5200, .8); };
S.kapan = () => { if (!tamam()) return; const t = c.currentTime; ton(420, t, .4, .14, 'sine', 40); hisir(t, .3, .10, 5000, 200, 1); };
S.ding = () => { if (!tamam()) return; const t = c.currentTime; [[659.25, 0], [523.25, .42]].forEach(([f, d]) => { ton(f, t + d, 1.3, .20); ton(f * 2.01, t + d, .8, .05); ton(f * 3, t + d, .4, .02); }); };
/* mağaza müziği: 4 ölçülük sakin döngü, bir kez üretilip çalınır */
function muzikYap() {
  const bpm = 88, v = 60 / bpm, uz = v * 16, sr = c.sampleRate, o = new OfflineAudioContext(2, Math.ceil(uz * sr), sr), m = o.createGain(); m.gain.value = .8;
  const lp = o.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2300; m.connect(lp); lp.connect(o.destination);
  const A = [[174.61, 220, 261.63, 329.63], [164.81, 196, 246.94, 293.66], [146.83, 174.61, 220, 261.63], [196, 246.94, 293.66, 349.23]], bas = [87.31, 82.41, 73.42, 98];
  const n = (f, t, s, g, tip) => { const x = o.createOscillator(), k = o.createGain(); x.type = tip; x.frequency.value = f; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(g, t + .02); k.gain.exponentialRampToValueAtTime(.0005, Math.min(t + s, uz)); x.connect(k); k.connect(m); x.start(t); x.stop(Math.min(t + s, uz)); };
  for (let b = 0; b < 4; b++) { const t = b * 4 * v; for (const [d, s] of [[0, 2.2], [1.5, 1], [2.5, 1.6]]) A[b].forEach((f, i) => n(f * 2, t + d * v + i * .012, s * v * 1.6, .055, 'triangle')); n(bas[b], t, v * 1.6, .22, 'sine'); n(bas[b] * 1.5, t + 2.5 * v, v, .14, 'sine'); [[0, 5], [1, 7], [2.75, 3]].forEach(([d, h], i) => n(A[b][(i + b) % 4] * 4, t + (d + .5) * v, v * .9, .032, 'sine')); }
  const g = o.createBuffer(1, sr, sr), gd = g.getChannelData(0); for (let i = 0; i < sr; i++) gd[i] = Math.random() * 2 - 1;
  for (let i = 0; i < 32; i++) { const s = o.createBufferSource(), f = o.createBiquadFilter(), k = o.createGain(), t = i * v / 2 + (i % 2 ? .02 : 0); s.buffer = g; f.type = 'highpass'; f.frequency.value = 6500; k.gain.setValueAtTime(i % 2 ? .035 : .018, t); k.gain.exponentialRampToValueAtTime(.0005, t + .06); s.connect(f); f.connect(k); k.connect(o.destination); s.start(t); s.stop(t + .07); }
  for (let i = 0; i < 8; i++) { const x = o.createOscillator(), k = o.createGain(), t = i * 2 * v; x.frequency.setValueAtTime(110, t); x.frequency.exponentialRampToValueAtTime(42, t + .16); k.gain.setValueAtTime(.26, t); k.gain.exponentialRampToValueAtTime(.0005, t + .26); x.connect(k); k.connect(o.destination); x.start(t); x.stop(t + .3); }
  o.startRendering().then(b => { muzikBuf = b; if (S._bekle) { S._bekle = false; S.muzik(true); } });
}
S.muzik = function (ac) {
  if (!c) return; if (ac) { if (anonsS) { try { anonsS.stop(); } catch (e) {} anonsS = null; muzikK && muzikK.gain.cancelScheduledValues(c.currentTime); } if (muzikS) { muzikK.gain.setTargetAtTime(.75, c.currentTime, .3); return; } if (!muzikBuf) { S._bekle = true; return; } muzikS = c.createBufferSource(); muzikS.buffer = muzikBuf; muzikS.loop = true; muzikK = c.createGain(); muzikK.gain.value = 0; muzikK.gain.setTargetAtTime(.75, c.currentTime, .5); muzikS.connect(muzikK); muzikK.connect(ana); muzikS.start(); }
  else { S._bekle = false; if (anonsS) { try { anonsS.stop(); } catch (e) {} anonsS = null; } if (muzikS) { const s = muzikS; muzikK.gain.setTargetAtTime(0, c.currentTime, .12); setTimeout(() => { try { s.stop(); } catch (e) {} }, 700); muzikS = null; } }
};
let anonsS = null;
S.anons = function () { if (!tamam()) return; S.muzik(true); const t = c.currentTime; if (muzikK) { muzikK.gain.cancelScheduledValues(t); muzikK.gain.setTargetAtTime(.10, t, .16); muzikK.gain.setTargetAtTime(.75, t + 6.5, .5); } S.ding(); if (anonsBuf) { if (anonsS) try { anonsS.stop(); } catch (e) {} anonsS = c.createBufferSource(); anonsS.buffer = anonsBuf; const g = c.createGain(); g.gain.value = 1.5; anonsS.connect(g); g.connect(ana); anonsS.start(t + 1.3); } };
/* 64 sütunluk seviye: ses çalışmıyorsa aynı ritimde yapay dalga */
S.seviye = function (cikis, t, guc) {
  const canli = tamam() && muzikS; if (canli) cozumle.getByteFrequencyData(veri);
  for (let i = 0; i < 64; i++) { const u = Math.abs(i - 31.5) / 31.5; let y = .10 + .22 * Math.abs(Math.sin(i * 1.7 + t * 2.1) * Math.sin(i * .53 - t * 1.3)) + .10 * Math.abs(Math.sin(t * 4.6 + i));
    if (guc > 0) y += guc * Math.exp(-u * u * 3.2) * (.30 + .45 * Math.abs(Math.sin(t * 9 + i * .9) * Math.sin(t * 5.3 + i * 2.3)));
    if (canli) { const h = veri[Math.min(200, Math.floor(2 + u * 90))] / 255; y = y * .35 + Math.pow(h, 1.5) * (.55 + .55 * guc * Math.exp(-u * 2)) + .05; }
    cikis[i] += (Math.min(1, y) - cikis[i]) * .32; }
};
})();
