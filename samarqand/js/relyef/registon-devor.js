// Registon madrasalarining ko'cha tomondagi devorlari. Asl kod (js/monuments.js) tashqi devorga ham maydondagidek ikki qavat ravoq chizadi, haqiqatda u devorlar TEKIS va yirik naqshli.
// (Commons suratlari k-1, k-2, r-1, y-1 va Registondagi reja taxtasi). Suratning o'zi ishlatilmagan: naqsh kod bilan chizilgan, faqat geometrik, yozuv yo'q.
// ULUG'BEK. G'arbiy devor: deyarli yalang'och och g'isht, siyrak nuqtali naqsh, tarnovlar, peshtoqsiz. Janubiy va shimoliy devor: yirik qiya (45 daraja) romblar, o'rtasida bittadan peshtoq. G'arbiy ikki minora
//   kesik va qalpoqsiz. Suratdan CHAMALANGAN (devor balandligi 13,6 m deb olingan): peshtoq 11,8 x 16,7 m, ravog'i 5,9 x 13,3 m; g'arbiy uchi 2,3 m balandroq; minoralar devorning 1,95 va 1,4 baravari.
// TILLAKORI. Old qanotdan narisi bir qavat (devor old qanotning 0,46 qismi), yulduzli girih. Gumbaz tagida uch pog'ona. Balandliklari bitta suratdan hisoblangan (kamera xaritadagi kontur bo'yicha topilgan,
//   aniqligi 10 % atrofida): zal 6,4, pog'onalar 10,3 / 13,5 / 15,3, old qanot 14,2 m. Orqa burchaklarida minora yo'q, shimoli-g'arbiy burchagi qiya kesilgan: ikkovi reja taxtasida ham, xaritadagi
//   konturda ham shunday. Xaritada janubi-g'arbiy minora 6 m sharqroqda (old qanot g'arbda qisqaroq): maydon tomoni tegilmagani uchun modelda asl joyida qoldi.
// SHERDOR. Orqa va yon devori yaqindan ko'rilmagan: eski bitta suratda (k-2, 2-rasm, Sherdor bo'lsa kerak) tekis va yirik rombli. TAXMIN.
// Maydonga qaragan ravoqlar, gumbazlar, old minoralar va hovlilar (Tillakoridan tashqari) o'zgarmaydi. Devorlar xaritadagi konturdan 0,2-0,6 m farq qiladi; Tillakorining gumbaz osti bo'lagi chiqib turadi,
// xaritada ham shunday. Yerdagi izi (to'qnashuv uchun) sites.registonIz ga yoziladi: ko'pburchaklar, xarita koordinatasida. U bor bo'lsa, asl to'rtburchaklar (devordan 0,85 m tashqarida) kerak emas.
import * as THREE from 'three';
import { rng } from '../util.js';
import { toTexture, archPoints } from '../textures.js';
import { guruhTop, olib, qirq, sur, hamma, Bolak } from './kes.js';

export const REGISTON = { olindi: 0, qirqildi: 0, qoshildi: 0, ms: 0 };

// ---------- 1. Mozaika: bitta katak = bitta g'isht boshi (6,25 sm), 64 x 64 katak = 4 m ----------
const N = 64, Q = 16, KV = [4, 4], TOQ = 1, FIR = 2, OQ = 3, RANG = { [TOQ]: [34, 36, 92], [FIR]: [58, 146, 152], [OQ]: [233, 227, 210] };
function mozaika(seed, asos, f, katak = 1) {
  const c = document.createElement('canvas'); c.width = c.height = N * Q; const g = c.getContext('2d'), r = rng(seed), [R, G, B] = asos;
  g.fillStyle = `rgb(${R * 0.70 | 0},${G * 0.68 | 0},${B * 0.66 | 0})`; g.fillRect(0, 0, N * Q, N * Q);
  for (let j = 0; j < N; j++) for (let i = -1; i < N / 4; i++) { const k = 0.90 + r() * 0.18, w = r() * 0.05, x = i * 4 * Q + (j % 2) * 2 * Q; g.fillStyle = `rgb(${R * k * (1 + w) | 0},${G * k | 0},${B * k * (1 - w) | 0})`; g.fillRect(x + 1, j * Q + 1, 4 * Q - 2, Q - 3); }      // g'isht qatorlari
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const s = f(i, j); if (!s) continue; const [a, b, d] = RANG[s], k = 0.82 + r() * 0.34, e = (1 - katak) * Q / 2; g.fillStyle = `rgb(${Math.min(255, a * k) | 0},${Math.min(255, b * k) | 0},${Math.min(255, d * k) | 0})`; g.fillRect(i * Q + 0.5 + e, j * Q + 0.5 + e, Q - 1 - 2 * e, Q - 1.5 - 2 * e); }
  return c;
}
// Qiya to'r: 45 daraja burilgan ikki xil katak navbatlashadi (biri ichma-ich romb, biri ikkiga bo'lingan)
const chiz = q => Math.min(q, 65 - q), qiya = (i, j) => {
  const p = i + j & 63, q = i - j & 63, a = chiz(p), b = chiz(q), r = Math.min(a, b), mp = Math.abs(p - 32.5), mq = Math.abs(q - 32.5); if (r < 2) return TOQ;
  if ((Math.floor((i + j) / 64) + Math.floor((i - j) / 64) & 1) === 0) {
    if (r > 6 && r < 10) return Math.min(mp, mq) < 4 ? 0 : FIR; if (r > 9 && r < 15 && Math.min(mp, mq) < 1.6) return FIR; if (r === 15 || r === 16) return TOQ; if (r > 20 && r < 24) return FIR; return r > 28 ? (r > 30 ? OQ : TOQ) : 0;
  }
  if (mp < 1.1) return TOQ; const pp = p < 32 ? p : p - 32, rr = Math.min(Math.min(pp, 33 - pp), b); if (rr > 5 && rr < 9) return mq < 4 && b > 9 ? 0 : FIR; return rr > 12 && mq > 9 && mq < 21 ? FIR : 0;
};
// Siyrak nuqtalar: yirik romb chiziqlari bitta-yarim g'isht boshidan
const siyrak = (i, j) => {
  const p = i + j & 63, q = i - j & 63, a = Math.min(p, 64 - p), b = Math.min(q, 64 - q), r = Math.min(a, b), m = Math.max(a, b); if (i % 2) return 0;
  if (r === 0) return m > 3 || m === 0 ? TOQ : 0; if (r === 12) return m > 12 && m < 27 ? FIR : 0; if (r === 20) return m > 24 && i % 4 === 0 ? TOQ : 0; return r === 32 || (r === 28 && m === 28) ? FIR : r === 6 && m % 12 === 6 ? FIR : 0;      // romb chizig'i, ichida uzuq feruza romb, o'rtasida belgi
};
// Yulduzli girih: yulduz (0, 0) va (32, 32) da, ular orasida katta romb, burchaklarida tik kvadrat; hammasi bitta uchburchakka yig'iladi: (0,0) yulduz, (32,0) romb, (16,16) kvadrat
const girih = (i, j) => {
  let x = Math.abs((i + 32 & 63) - 31.5), y = Math.abs((j + 32 & 63) - 31.5); if (x + y > 32) { x = 32 - x; y = 32 - y; } if (y > x) [x, y] = [y, x]; const s = x + y, d = x - y;
  if (s === 16 || s === 15 || d === 16 || d === 15) return TOQ;
  if (s < 15) { if (x > 7 && x < 9 && y > 4) return TOQ; if (s < 2) return OQ; if (y < 1 && x > 11) return TOQ; if (y < 1 ? x > 3 && x < 10 : d < 1 && x > 2 && x < 6) return FIR; return y < 2 && x > 5 && x < 8 ? FIR : 0; }
  if (d > 16) { const e = 32 - x + y; if (e < 2) return OQ; if (e > 3 && e < 6) return TOQ; return e > 8 && e < 12 ? (y < 1.4 ? 0 : FIR) : 0; }
  const u = Math.abs(x - 16), v = Math.abs(y - 16), m = Math.max(u, v); if (m > 7 && m < 9) return TOQ;
  if (m < 7) return u + v < 2 ? TOQ : Math.min(u, v) < 1 && m < 4.6 ? OQ : (u > 3 && v > 3 && m < 6) || (Math.min(u, v) < 1 && m > 5) ? FIR : 0;
  return y < 6 && y > 1.4 && s > 18 && d < 13 ? FIR : 0;
};

// ---------- 2. Mayda bo'laklar atlasi: 1024 x 1024; tasmalar butun eni bo'ylab (gorizontal takrorlanadi), pastda deraza, eshik va oddiy ranglar ----------
const A = 1024, V = (y0, y1) => [1 - y1 / A, 1 - y0 / A], J = (x0, y0, x1, y1) => [x0 / A, 1 - y1 / A, x1 / A, 1 - y0 / A];
const TASMA = { gul: V(8, 168), nuqta: V(184, 312) }, YER = { panjara: J(12, 332, 204, 620), ravoqli: J(220, 332, 476, 844), eshik: J(492, 332, 684, 652), rux: J(708, 340, 760, 392), qora: J(788, 340, 840, 392) };
function maydaRasm(asos) {
  const c = document.createElement('canvas'); c.width = c.height = A; const g = c.getContext('2d'), r = rng(733), [R, G, B] = asos, ton = (a, k = 1) => `rgb(${Math.min(255, a[0] * k) | 0},${Math.min(255, a[1] * k) | 0},${Math.min(255, a[2] * k) | 0})`;
  g.fillStyle = ton(asos, 0.92); g.fillRect(0, 0, A, A);
  const tasma = (y, n, f) => { for (let j = 0; j < n; j++) for (let i = 0; i < 64; i++) { const s = f(i, j); g.fillStyle = s ? ton(RANG[s], 0.84 + r() * 0.3) : ton(asos, 0.88 + r() * 0.2); g.fillRect(i * 16, y + j * 16, 15.4, 14.6); } g.drawImage(c, 0, y, A, 2, 0, y - 8, A, 8); g.drawImage(c, 0, y + n * 16 - 3, A, 2, 0, y + n * 16, A, 8); };
  tasma(8, 10, (i, j) => { if (j === 0 || j === 9) return TOQ; const x = Math.abs(i % 8 - 3.5), y = Math.abs(j - 4.5), m = x + y; return m < 2 ? OQ : m < 4 ? TOQ : m > 6 ? FIR : 0; });      // gulli hoshiya
  tasma(184, 8, (i, j) => { if (j < 2) return TOQ; return (i + j) % 2 ? 0 : (i + j) % 8 === 0 || (i - j + 64) % 8 === 0 ? TOQ : (i + 2 * j) % 6 === 0 ? FIR : 0; });              // poydevor ustidagi nuqtali qator, tepasida to'q chiziq
  const tor = (x, y, w, h) => { g.fillStyle = '#20262c'; g.fillRect(x, y, w, h); g.strokeStyle = '#6f97a0'; g.lineWidth = 3.4; const k = 16; for (let j = -1; j * k * 0.87 < h + k; j++) for (let i = -1; i * k < w + k; i++) { const X = x + i * k + (j % 2 ? k / 2 : 0), Y = y + j * k * 0.87; g.beginPath(); for (let q = 0; q < 6; q++) g[q ? 'lineTo' : 'moveTo'](X + 7.6 * Math.cos(q * Math.PI / 3 + 0.52), Y + 7.6 * Math.sin(q * Math.PI / 3 + 0.52)); g.closePath(); g.stroke(); } };
  const ramka = (x, y, w, h, q, rang) => { g.fillStyle = rang; g.fillRect(x, y, w, q); g.fillRect(x, y + h - q, w, q); g.fillRect(x, y, q, h); g.fillRect(x + w - q, y, q, h); };
  g.save(); g.beginPath(); g.rect(12, 332, 192, 288); g.clip(); tor(12, 332, 192, 288); ramka(12, 332, 192, 288, 15, '#2f7f92'); ramka(27, 347, 162, 258, 5, '#1c4f63'); g.restore();
  // ravoqli deraza: to'q ko'k chiziqli g'isht ramka ichida panjara
  g.save(); g.beginPath(); g.rect(220, 332, 256, 512); g.clip(); for (let j = 0; j < 32; j++) for (let i = -1; i < 5; i++) { g.fillStyle = ton(asos, 0.92 + r() * 0.16); g.fillRect(220 + i * 64 + (j % 2) * 32 + 1, 332 + j * 16 + 1, 62, 13); }
  ramka(220, 332, 256, 512, 11, ton(RANG[TOQ])); ramka(240, 352, 216, 472, 4, ton(RANG[FIR])); g.fillStyle = ton(RANG[OQ], 0.94); g.fillRect(264, 376, 168, 56);
  g.beginPath(); const W = 150, H = 356, P = archPoints(W, H, 12); P.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](348 + q[0], 806 - q[1])); g.closePath(); g.save(); g.clip(); tor(262, 440, 172, 372); const s = g.createLinearGradient(0, 446, 0, 640); s.addColorStop(0, 'rgba(8,8,10,0.55)'); s.addColorStop(1, 'rgba(8,8,10,0)'); g.fillStyle = s; g.fillRect(262, 440, 172, 372); g.restore(); g.lineWidth = 9; g.strokeStyle = ton(asos, 0.74); g.stroke(); g.restore();
  // eshik
  g.fillStyle = '#4b3220'; g.fillRect(492, 332, 192, 320); for (const x of [504, 592]) { g.fillStyle = '#7b5230'; g.fillRect(x, 346, 80, 306); for (const [y, h] of [[358, 76], [448, 104], [566, 74]]) { g.fillStyle = '#553720'; g.fillRect(x + 11, y, 58, h); g.fillStyle = '#8f6239'; g.fillRect(x + 17, y + 6, 46, h - 12); } } for (let k = 0; k < 160; k++) { g.fillStyle = r() < 0.5 ? 'rgba(40,24,12,0.18)' : 'rgba(214,166,108,0.10)'; g.fillRect(496 + r() * 184, 336 + r() * 260, 1 + r() * 2, 18 + r() * 50); }
  g.fillStyle = '#8b8d8c'; g.fillRect(696, 328, 76, 76); g.fillStyle = '#120f0d'; g.fillRect(776, 328, 76, 76); return c;
}

// ---------- 3. Tomonlar: tashqaridan qaraganda s chapdan o'ngga, d markazdan tashqariga ----------
const TOMON = { ong: { n: [1, 0], t: [0, -1] }, chap: { n: [-1, 0], t: [0, 1] }, orqa: { n: [0, -1], t: [-1, 0] }, old: { n: [0, 1], t: [1, 0] } };
class Yigish extends Bolak {
  constructor(M) { super(); this.M = M; }
  j(T, s, d) { return [T.n[0] * d + T.t[0] * s, T.n[1] * d + T.t[1] * s]; }
  tekis(mat, T, s0, s1, y0, y1, d, k = KV, u0 = 0, v0 = 0) { if (s1 - s0 > 0.01 && y1 - y0 > 0.01) this.devor(mat, ...this.j(T, s0, d), ...this.j(T, s1, d), y0, y1, k, s0 + u0, v0); }
  rasm(T, s0, s1, y0, y1, d, [a, b, c, e]) { const p = this.j(T, s0, d), q = this.j(T, s1, d); this.tort(this.M.mayda, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [a, b], [c, b], [c, e], [a, e]); }
  tasma(T, s0, s1, y0, y1, d, [v0, v1], k = 1) { if (s1 - s0 > 0.01) this.rasm(T, s0, s1, y0, y1, d, [s0 / 4 / k, v0, s1 / 4 / k, v1]); }
  // tomonga nisbatan quti: old yuzi d1 da, orqasi d0 da; orqa va ost yuzi yo'q
  bolak(mat, T, s0, s1, y0, y1, d0, d1, k = [3, 3]) { const [a, b, c, e] = [this.j(T, s0, d1), this.j(T, s1, d1), this.j(T, s1, d0), this.j(T, s0, d0)]; this.devor(mat, ...a, ...b, y0, y1, k, s0); this.devor(mat, ...b, ...c, y0, y1, k); this.devor(mat, ...e, ...a, y0, y1, k); this.tom(mat, [a, b, c, e], y1); }
  ruxQuti(T, s0, s1, y0, y1, d0, d1) { const R = YER.rux, m = this.M.mayda, u = [R[0], R[1]], [a, b, c, e] = [this.j(T, s0, d1), this.j(T, s1, d1), this.j(T, s1, d0), this.j(T, s0, d0)], T4 = (p, q, y2 = y0, y3 = y1) => this.tort(m, [p[0], y2, p[1]], [q[0], y2, q[1]], [q[0], y3, q[1]], [p[0], y3, p[1]], u, u, u, u); T4(a, b); T4(b, c); T4(e, a); this.tort(m, [a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [e[0], y1, e[1]], u, u, u, u); this.tort(m, [e[0], y0, e[1]], [c[0], y0, c[1]], [b[0], y0, b[1]], [a[0], y0, a[1]], u, u, u, u); }
  // Bitta devor: marmar poydevor, hoshiya, naqsh maydoni, tepa hoshiya, g'isht gultoj. s0..s1, balandligi H, yuzi d da
  // b0, b1: devor burchakda tugasa, chiqib turgan poydevor va gultoj shuncha uzayadi (to'g'ri burchakda 0,09, 45 daraja burilishda 0,037): burchakda tirqish qolmasin
  naqshli(mat, T, s0, s1, H, d, { poy = 1.0, v0 = null, nuqta = false, y0 = 0, b0 = 0, b1 = 0 } = {}) {
    const M = this.M, P = 0.09; let y = y0;
    if (!y0) { this.tekis(M.marmar, T, s0 - b0, s1 + b1, 0, poy, d + P, [4, 4]); const a = this.j(T, s0 - b0, d + P), b = this.j(T, s1 + b1, d + P), c = this.j(T, s1, d), e = this.j(T, s0, d); this.tom(M.marmar, [a, b, c, e], poy, 4); y = poy; }
    if (nuqta) { this.tasma(T, s0, s1, y, y + 0.5, d, TASMA.nuqta); y += 0.5; } else { this.tasma(T, s0, s1, y, y + 0.625, d, TASMA.gul); y += 0.625; }
    const tepa = H - 0.45, m = nuqta ? tepa : tepa - 0.625; this.tekis(mat, T, s0, s1, y, m, d, KV, 0, v0 === null ? (y + m) / 2 : v0); if (!nuqta) this.tasma(T, s0, s1, m, tepa, d, TASMA.gul);
    this.bolak(M.gisht, T, s0 - b0 * 0.55, s1 + b1 * 0.55, tepa, H + 0.18, d - 0.55, d + 0.05);
  }
  // Derazalar qatori: markazlari teng oraliqda; bor(s) false qaytarsa, o'sha joyda deraza yo'q
  derazalar(T, s0, s1, qadam, y0, en, boy, d, yer = YER.panjara, bor = null) { const n = Math.max(1, Math.round((s1 - s0) / qadam)); for (let i = 0; i < n; i++) { const s = s0 + (i + 0.5) * (s1 - s0) / n; if (!bor || bor(s)) this.rasm(T, s - en / 2, s + en / 2, y0, y0 + boy, d + 0.05, yer); } }
  tarnovlar(T, s0, s1, qadam, y, d) { const n = Math.max(1, Math.round((s1 - s0) / qadam)); for (let i = 0; i < n; i++) { const s = s0 + (i + 0.5) * (s1 - s0) / n; this.ruxQuti(T, s - 0.13, s + 0.13, y, y + 0.14, d - 0.05, d + 1.15); } }
  // Qavariq ko'pburchak bo'yicha devorlar va tomi (gumbaz tagidagi pog'ona). Nuqtalar tepadan qaraganda soat miliga teskari, ya'ni tashqarisi o'ngda
  pogona(N, y0, y1, chizmalar) { for (let i = 0; i < N.length; i++) { const a = N[i], b = N[(i + 1) % N.length]; for (const [y2, y3, mat, k, v] of chizmalar) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (v) this.tort(mat, [a[0], y2, a[1]], [b[0], y2, b[1]], [b[0], y3, b[1]], [a[0], y3, a[1]], [-L / 2 / k, v[0]], [L / 2 / k, v[0]], [L / 2 / k, v[1]], [-L / 2 / k, v[1]]); else this.devor(mat, ...a, ...b, y2, y3, k, -L / 2, (y2 + y3) / 2); } } this.tom(this.M.gisht, N, y1); }
}

// ---------- 4. Yon peshtoq (Ulug'bekning shimoliy va janubiy devori): markazi s, eni w, bo'yi h, ravog'i aw x ah, chuqurligi q ----------
function peshtoq(b, T, s, d, { w, h, aw, ah, q }) {
  const M = b.M, P = archPoints(aw, ah, 9), D = d + 0.7, yuza = (mat, p, uv) => { for (const t of p) { const r = b._r(mat); for (const [x, y, z, u, v] of t) { const j = b.j(T, s + x, z); r.p.push(j[0], y, j[1]); r.n.push(T.n[0], 0, T.n[1]); r.t.push(u, v); } } };
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); for (const p of P) sh.lineTo(p[0], p[1]); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); const g = new THREE.ShapeGeometry(sh).toNonIndexed(), a = g.attributes.position, U = [];
  for (let i = 0; i < a.count; i += 3) U.push([0, 1, 2].map(k => [a.getX(i + k), a.getY(i + k), D, a.getX(i + k) / w + 0.5, a.getY(i + k) / h])); yuza(M.peshtoq, U);
  yuza(M.ayvon, [[[-aw / 2, 0, D - q, 0, 0], [aw / 2, 0, D - q, 1, 0], [aw / 2, ah, D - q, 1, 1]], [[-aw / 2, 0, D - q, 0, 0], [aw / 2, ah, D - q, 1, 1], [-aw / 2, ah, D - q, 0, 1]]]);
  let L = 0; for (let i = 0; i + 1 < P.length; i++) { const p = P[i], r = P[i + 1], e = Math.hypot(r[0] - p[0], r[1] - p[1]), A1 = b.j(T, s + p[0], D), A2 = b.j(T, s + p[0], D - q), B1 = b.j(T, s + r[0], D), B2 = b.j(T, s + r[0], D - q); b.tort(M.qiya, [A1[0], p[1], A1[1]], [A2[0], p[1], A2[1]], [B2[0], r[1], B2[1]], [B1[0], r[1], B1[1]], [0, L / 4], [q / 4, L / 4], [q / 4, (L + e) / 4], [0, (L + e) / 4]); L += e; }      // ravoq ichi: yon devori va qubbasi
  for (const e of [-1, 1]) { const x = s + e * w / 2, i = b.j(T, x, D), o = b.j(T, x, d - 1.6); if (e > 0) b.devor(M.gisht, ...i, ...o, 0, h, [3, 3]); else b.devor(M.gisht, ...o, ...i, 0, h, [3, 3]); }
  { const i = b.j(T, s + w / 2, d - 1.6), o = b.j(T, s - w / 2, d - 1.6); b.devor(M.gisht, ...i, ...o, 0, h, [3, 3]); b.tom(M.gisht, [b.j(T, s - w / 2, D), b.j(T, s + w / 2, D), i, o], h); }
  b.bolak(M.gisht, T, s - w / 2 - 0.06, s + w / 2 + 0.06, h - 0.02, h + 0.24, d - 1.66, D + 0.06);
}
// Kesik minora: marmar sakkizqirra, yalang'och g'isht belbog', qiya naqshli tana, tepasi tekis kesilgan
function kesik(b, x, z, r, H) {
  const M = b.M, K = [...Array(8)].map((_, i) => { const a = -(i + 0.5) * Math.PI / 4; return [x + Math.sin(-a) * r * 1.13, z + Math.cos(-a) * r * 1.13]; }), yp = 3.2, yb = 5.0; for (let i = 0; i < 8; i++) b.devor(M.marmar, ...K[i], ...K[(i + 1) % 8], 0, yp, [4, 4]); b.tom(M.marmar, K, yp, 4);
  const R = y => r - r * 0.09 * y / 30; b.aylan(M.gisht, x, z, [[R(yp), yp], [R(yb), yb]], 24, 5, 3); b.halqa(M.mayda, x, z, R(yb) + 0.02, R(yb) + 0.02, yb, yb + 0.625, 24, 4, ...TASMA.gul); b.aylan(M.qiya, x, z, [[R(yb + 0.625), yb + 0.625], [R(H - 0.5), H - 0.5]], 24, 4, 4); b.aylan(M.gisht, x, z, [[R(H) + 0.05, H - 0.5], [R(H) + 0.05, H], [R(H) - 0.45, H], [R(H) - 0.5, H - 0.35], [0.001, H - 0.4]], 24, 5, 3);
}

// ---------- 5. Asosiy funksiya ----------
export function registonDevor(root, sites, tx, env) {
  if (root.userData.registonDevor) return; const t0 = performance.now(), F = sites.F, K = ['ulughbek', 'sherdor', 'tillakori'], G = Object.fromEntries(K.map(k => [k, guruhTop(root, F[k])])); if (K.some(k => !G[k])) return; root.userData.registonDevor = true;
  let gisht = null, marmar = null; G.ulughbek.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m.map === tx.brick && m.roughness > 0.92) gisht = gisht || m; if (m.map === tx.marble) marmar = marmar || m; }); if (!gisht || !marmar) return;
  const asos = [208, 178, 133], och = [216, 187, 142], mat = (nom, rasm, roughness, o = {}) => { const m = new THREE.MeshStandardMaterial({ map: rasm, roughness, ...o }); m.name = nom; return env.hero(m) || m; };
  const M = { gisht, marmar, qiya: mat('registon-qiya', toTexture(mozaika(61, asos, qiya)), 0.74), siyrak: mat('registon-siyrak', toTexture(mozaika(62, och, siyrak, 0.92)), 0.84), girih: mat('registon-girih', toTexture(mozaika(63, asos, girih)), 0.70), mayda: mat('registon-mayda', toTexture(maydaRasm(asos)), 0.66) };
  const PT = { w: 11.8, h: 16.7, aw: 5.9, ah: 13.3, q: 3.0 }; M.peshtoq = mat('registon-peshtoq', tx.portal(PT.w, PT.h, PT.aw, PT.ah, 'ulughbek', 768), 0.55); M.ayvon = mat('registon-ayvon', tx.iwanBack(PT.aw, PT.ah, 'ulughbek'), 0.6);

  // Tashqi ravoqlar, ular yopib turgan qanot yuzlari va kerak bo'lsa orqa minoralar olinadi
  const yodgor = [tx.marble, tx.bannai, tx.kufic, tx.girih, tx.girihNavy, tx.rib, tx.drum, tx.domeTile, tx.domeBlue], arkada = m => m.map && !yodgor.includes(m.map) && !/^registon-/.test(m.name), E = 0.02;
  const iz = [], izQosh = (f, L) => iz.push(L.map(q => f.toMap(q[0], q[1]))), izDoira = (f, x, z, r, n = 10) => izQosh(f, [...Array(n)].map((_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z + Math.sin(i / n * Math.PI * 2) * r])), POY = 0.09;
  // old tomoni (tegilmagan): peshtoq, ravog'ining ichi, ikki ustuni; yon va orqa chizig'ini har bino o'zi beradi (o'ng tomon orqadan oldinga, chap tomon oldindan orqaga)
  const izBino = (f, mr, [pw, aw, ch], ong, chap, minora, orqa = 1.25) => {      // orqa: orqa minora tagining radiusi, mr ga nisbatan (kesik minoraniki ingichkaroq)
    const hw = f.W / 2, hd = f.D / 2, x = hw - 0.94 + POY, old = hd + 1.4, p = pw / 2, a = aw / 2, ich = old - ch + 0.12; izQosh(f, [...ong, [x, hd], [p, hd], [p, old], [a, old], [a, ich], [-a, ich], [-a, old], [-p, old], [-p, hd], [-x, hd], ...chap]);
    for (const s of [-1, 1]) izDoira(f, s * (p - 0.2), hd + 1.5, 1.05); for (const [sx, sz] of minora) izDoira(f, sx * (hw - mr * 0.75), sz * (hd - mr * 0.75), mr * (sz > 0 ? 1.25 : orqa));
  };
  const tozala = (k, wallH, mr, minora) => {
    const g = G[k], hw = F[k].W / 2, hd = F[k].D / 2, ox = hw - 1, oz = hd - 1, L = hd - 1.5 * mr + E, B = hw - 1.5 * mr + E, past = (P, i) => Math.max(P[i + 1], P[i + 4], P[i + 7]) < wallH + E;
    REGISTON.olindi += olib(g, m => arkada(m) ? (P, i) => past(P, i) && (hamma(P, i, (x, y, z) => Math.abs(x) > ox - E && Math.abs(z) < L) || hamma(P, i, (x, y, z) => z < -oz + E && Math.abs(x) < B)) : null);
    REGISTON.olindi += olib(g, m => m.map === tx.bannai ? (P, i) => past(P, i) && (hamma(P, i, x => x > ox - 0.005) || hamma(P, i, x => x < -ox + 0.005) || hamma(P, i, (x, y, z) => Math.abs(z + oz) < 0.005)) : null);      // bitta tomondagi yuzlar: tomning uchlari ikki chetda yotadi, u qolishi kerak
    for (const [sx, sz] of minora) REGISTON.olindi += olib(g, m => !m.map || yodgor.includes(m.map) || m.map === tx.brick ? (P, i) => hamma(P, i, (x, y, z) => Math.hypot(x - sx * (hw - 0.75 * mr), z - sz * (hd - 0.75 * mr)) < mr * 1.36) : null);
    return { g, hw, hd, ox, oz, d: ox + 0.06, dz: oz + 0.06 };
  };

  // --- Ulug'bek ---
  {
    const H = 13.6, H2 = 15.9, mr = 2.6, c = sites.courts.ulughbek, { g, ox, oz, d, dz } = tozala('ulughbek', H, mr, [[-1, -1], [1, -1]]), b = new Yigish(M), zk = -25.3, zp = c.z;      // zk: g'arbiy baland bo'lakning cheti
    for (const [T, q] of [[TOMON.ong, -1], [TOMON.chap, 1]]) {                 // q: s = q * z
      const p = q * zp, k = q * zk, S = (a, e) => a < e ? [a, e] : [e, a], chap = p - PT.w / 2, ong = p + PT.w / 2;
      for (const [a, e, h] of q < 0 ? [[-oz, chap, H], [ong, k, H], [k, oz, H2]] : [[-oz, k, H2], [k, chap, H], [ong, oz, H]]) { b.naqshli(M.qiya, T, a, e, h, d, { v0: 1.6 }); if (h === H) { b.derazalar(T, ...S(a + (a < -oz + 1 ? 3 : 1), e - (e > oz - 1 ? 3 : 1)), 5.2, 4.6, 1.0, 1.55, d); b.tarnovlar(T, a + 2, e - 2, 6.4, H - 1.15, d); } }
      const o = q * (zk - 8.2); b.rasm(T, o - 1.7, o + 1.7, 3.0, 11.4, d + 0.05, YER.ravoqli);                                    // baland bo'lakdagi katta ravoqli deraza
      peshtoq(b, T, p, d, PT);
    }
    b.naqshli(M.siyrak, TOMON.orqa, -ox, ox, H2, dz, { nuqta: true, v0: 1.6 }); b.derazalar(TOMON.orqa, -ox + 9, ox - 9, 6.3, 5.4, 1.3, 2.6, dz, YER.ravoqli); b.tarnovlar(TOMON.orqa, -ox + 3, ox - 3, 5.0, H2 - 2.3, dz); for (const s of [-1, 1]) b.rasm(TOMON.orqa, s * (ox - 6.6) - 1.7, s * (ox - 6.6) + 1.7, 3.0, 11.4, dz + 0.05, YER.ravoqli);
    b.tom(M.gisht, [[-ox, zk], [ox, zk], [ox, -oz], [-ox, -oz]], H2); b.devor(M.gisht, -ox, zk, ox, zk, H, H2);                    // baland bo'lakning tomi va hovliga qaragan yuzi
    sur(g, m => m.map === tx.brick && m !== gisht ? (P, i) => hamma(P, i, (x, y, z) => z < zk && y > H - E) : null, (P, k) => { P[k + 1] += H2 - H; });      // tomdagi gumbazchalar ham ko'tariladi
    kesik(b, F.ulughbek.W / 2 - 0.75 * mr, -(F.ulughbek.D / 2 - 0.75 * mr), mr, 30.5); kesik(b, -(F.ulughbek.W / 2 - 0.75 * mr), -(F.ulughbek.D / 2 - 0.75 * mr), mr, 22.2);      // shimoli-g'arbiy va janubi-g'arbiy
    const x = d + POY, z = dz + POY, y = d + 0.7, yon = [[x, zp - PT.w / 2], [y, zp - PT.w / 2], [y, zp - PT.aw / 2], [y - PT.q, zp - PT.aw / 2], [y - PT.q, zp + PT.aw / 2], [y, zp + PT.aw / 2], [y, zp + PT.w / 2], [x, zp + PT.w / 2]];
    izBino(F.ulughbek, mr, [31, 16.5, 7], [[x, -z], ...yon], [...yon.map(q => [-q[0], q[1]]).reverse(), [-x, -z]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], 1.16);
    REGISTON.qoshildi += b.uchburchak; b.qosh(g, 'registon-devor');
  }
  // --- Sherdor (TAXMIN) ---
  {
    const H = 13.6, mr = 2.6, { g, ox, oz, d, dz } = tozala('sherdor', H, mr, []), b = new Yigish(M);
    for (const [T, s, e] of [[TOMON.ong, oz, d], [TOMON.chap, oz, d], [TOMON.orqa, ox, dz]]) { b.naqshli(M.qiya, T, -s, s, H, e, { v0: 1.6 }); b.derazalar(T, -s + 4, s - 4, 6.0, 5.2, 0.95, 1.35, e); b.tarnovlar(T, -s + 4, s - 4, 6.4, H - 1.15, e); }
    izBino(F.sherdor, mr, [31, 16.5, 7], [[d + POY, -dz - POY]], [[-d - POY, -dz - POY]], [[-1, -1], [1, -1], [-1, 1], [1, 1]]);
    REGISTON.qoshildi += b.uchburchak; b.qosh(g, 'registon-devor');
  }
  // --- Tillakori: old qanotdan narisi bir qavatga tushadi ---
  {
    const H = 14.4, HL = 6.7, mr = 2.3, c = sites.courts.tillakori, { g, hw, hd, ox, oz, d, dz } = tozala('tillakori', H, mr, [[-1, -1], [1, -1]]), b = new Yigish(M), cxL = c.x - c.w / 2, cxR = c.x + c.w / 2, czB = c.z - c.d / 2, czF = c.z + c.d / 2, zq = czF + 1;
    const X = [-ox, cxL - 1, cxR + 1, ox], Z = [-oz, czB - 1, zq], ichida = (v, L) => L.some(q => Math.abs(q - v) < 0.005);
    REGISTON.olindi += olib(g, m => m.map === tx.bannai ? (P, i) => hamma(P, i, (x, y, z) => ichida(x, X) && ichida(z, Z) && (Math.abs(y) < 0.005 || Math.abs(y - H) < 0.005)) && !hamma(P, i, (x, y, z) => Math.abs(z - zq) < 0.005) : null);      // yon va orqa qanot qutilari
    const uchTomon = (x, y, z) => z < czF + E && z > czB - 1 - E && x > cxL - 1 - E && x < cxR + 1 + E && (x < cxL + E || x > cxR - E || z < czB + E);
    REGISTON.qirqildi += qirq(g, m => arkada(m) && m.roughness !== 0.55 && m.roughness !== 0.6 && !(m.map === tx.brick && m !== gisht) ? (P, i) => hamma(P, i, uchTomon) : null, HL);      // hovli ravoqlarining tepa qavati
    // sharqiy va shimoliy ayvon past (10 m), g'arbiysi (gumbaz oldidagi) o'z balandligida
    const ih = H + 3.5, ha = 10, ayvon = (x, y, z) => (x > cxR - 0.52 && x < cxR + 1.02 && Math.abs(z - c.z) < 4.32) || (z < czB + 0.52 && z > czB - 1.02 && Math.abs(x - c.x) < 4.32);
    sur(g, m => m.map === tx.bannai || m.roughness === 0.55 || m.roughness === 0.6 ? (P, i) => hamma(P, i, ayvon) : null, (P, k) => { P[k + 1] *= ha / ih; });
    b.quti(gisht, cxR + 0.98, cxR + 4, HL, ha - 0.05, c.z - 4.3, c.z + 4.3); b.quti(gisht, c.x - 4.3, c.x + 4.3, HL, ha - 0.05, czB - 4, czB - 0.98);
    // tomdagi gumbazchalar: past qismdagilari tushadi, gumbaz tagidagilari olinadi
    const cx = (-hw + cxL) / 2, gumb = m => m.map === tx.brick && m !== gisht; olib(g, m => gumb(m) ? (P, i) => hamma(P, i, (x, y, z) => x < cxL && Math.abs(z - c.z) < 11.5) : null); sur(g, m => gumb(m) ? (P, i) => hamma(P, i, (x, y, z) => z < zq) : null, (P, k) => { P[k + 1] -= H - HL; });
    // shimoli-g'arbiy qiya burchak: xaritadagi (-37.04, -31.09) .. (-31.56, -36.80) chizig'i, devor tekisliklarigacha uzaytirilgan. QA g'arbiy uchi, QB shimoliy uchi
    const QA = [-d, -31.09 + (d - 37.04) * 5.71 / 5.48], QB = [-37.04 + (dz - 31.09) * 5.48 / 5.71, -dz], qL = Math.hypot(QA[0] - QB[0], QA[1] - QB[1]), qt = [(QA[0] - QB[0]) / qL, (QA[1] - QB[1]) / qL], QIYA = { t: qt, n: [-qt[1], qt[0]] }, qs = QB[0] * qt[0] + QB[1] * qt[1], qd = QB[0] * QIYA.n[0] + QB[1] * QIYA.n[1], B9 = 0.09, B4 = 0.037;
    sur(g, m => gumb(m) ? (P, i) => hamma(P, i, (x, y, z) => x < -32 && z < -29.5) : null, (P, k) => { P[k] += 0.55; P[k + 2] += 0.5; });      // burchakdagi gumbazcha gultojga tegmasin
    // past zallarning tomi, tashqi devorlari
    b.tom(gisht, [[-ox, zq], [cxL, zq], [cxL, czB], [-ox, czB]], HL); b.tom(gisht, [[cxR, zq], [ox, zq], [ox, czB], [cxR, czB]], HL); b.tom(gisht, [[-ox, czB], [ox, czB], [ox, -oz], [QB[0], -oz], [-ox, QA[1]]], HL);
    const y0 = 1.0, past = { poy: y0 }, yarim = 9.23, W1 = c.z - 8.2, W2 = c.z + 8.2, kes = 2.2;      // W1, W2: zal devorining uchi bo'lakning kesik burchagi ichiga kirib turadi
    b.naqshli(M.girih, TOMON.chap, QA[1], W1, HL, d, { ...past, b0: B4 }); b.naqshli(M.girih, QIYA, qs, qs + qL, HL, qd, { ...past, b0: B4, b1: B4 }); b.naqshli(M.girih, TOMON.chap, W2, oz, HL, d, past); b.derazalar(TOMON.chap, QA[1] + 1, W1 - 1, 4.2, 3.9, 0.95, 1.2, d); b.derazalar(TOMON.chap, W2 + 1, zq, 4.2, 3.9, 0.95, 1.2, d); b.tarnovlar(TOMON.chap, QA[1] + 1, W1 - 1, 4.4, HL - 0.75, d); b.tarnovlar(TOMON.chap, W2 + 1, zq + 6, 4.4, HL - 0.75, d);
    b.naqshli(M.girih, TOMON.orqa, -d, -QB[0], HL, dz, { ...past, b0: B9, b1: B4 }); b.derazalar(TOMON.orqa, -ox + 4, -QB[0] - 2, 5.2, 2.5, 0.95, 2.1, dz); b.tarnovlar(TOMON.orqa, -ox + 4, -QB[0] - 2, 5.6, HL - 0.75, dz);
    b.naqshli(M.girih, TOMON.ong, -zq, dz, HL, d, { ...past, b1: B9 }); b.derazalar(TOMON.ong, -zq + 2, oz - 5, 4.9, 2.5, 0.95, 2.1, d, YER.panjara, s => Math.abs(s - 8) > 2.2); b.rasm(TOMON.ong, 7.0, 9.0, 0.02, 3.4, d + 0.12, YER.eshik); b.tarnovlar(TOMON.ong, -zq + 2, oz - 4, 5.6, HL - 0.75, d);
    // old qanotning yon devorlari: g'arbda yalang'och g'isht, sharqda naqsh tepagacha
    b.tekis(gisht, TOMON.chap, zq, oz, HL + 0.18, H, d - 0.1, [3, 3]); b.bolak(gisht, TOMON.chap, zq, oz, H - 0.02, H + 0.18, d - 0.7, d - 0.05); b.naqshli(M.girih, TOMON.ong, -oz, -zq, H, d, { poy: y0, v0: 3.7 }); b.derazalar(TOMON.ong, -oz + 4.4, -zq - 1.5, 5, 8.8, 0.95, 1.4, d);
    // gumbaz tagidagi uch pog'ona; hovliga qaragan yuzi ayvonning orqa devoridan (cxL - 0,88) narida turadi, aks holda ayvon ichi yopilib qoladi
    const orol = (hx0, hx1, hz, q) => [[hx0, c.z - hz + q], [hx0, c.z + hz - q], [hx0 + q, c.z + hz], [hx1 - q, c.z + hz], [hx1, c.z + hz - q], [hx1, c.z - hz + q], [hx1 - q, c.z - hz], [hx0 + q, c.z - hz]], T1 = 10.6, T2 = 13.4, T3 = 15.0;
    b.pogona(orol(cx - yarim, cxL - 0.95, yarim, kes), 0, T1, [[0, y0, marmar, [4, 4]], [y0, y0 + 0.625, M.mayda, 4, TASMA.gul], [y0 + 0.625, 8.1, M.qiya, [4, 4]], [8.1, 10.2, M.mayda, 13.4, TASMA.gul], [10.2, T1, gisht, [3, 3]]]);
    b.pogona(orol(cx - 8.95, cxL - 0.95, 8.95, 3.7), T1, T2, [[T1, T2 - 0.25, M.girih, [3.1, 3.1]], [T2 - 0.25, T2, gisht, [3, 3]]]);
    b.pogona([...Array(16)].map((_, i) => { const a = (i + 0.5) * Math.PI / 8; return [cx + Math.sin(a) * 8.72, c.z + Math.cos(a) * 8.72]; }), T2, T3, [[T2, T3 - 0.2, M.mayda, 9, TASMA.gul], [T3 - 0.2, T3, gisht, [3, 3]]]);
    // gumbazning o'ziga tegilmaydi: uning bo'ynidan kengroq etagi ostida osmon ko'rinib turgan tirqish gultoj bilan yopiladi (asl kodda bu gumbazga gultoj yozilmagan)
    let koshin = null; g.traverse(o => { if (!koshin && o.isMesh && o.material.map === tx.girih) koshin = o.material; }); b.aylan(koshin || M.qiya, cx, c.z, [[8.31, H + 7.75], [8.55, H + 7.95], [8.62, H + 8.2], [9.0, H + 8.42], [9.04, H + 8.56]], 48, 26, 1.0);
    { const x = d + POY, z = dz + POY, o = cx - yarim, q = kes - (x + o < 0 ? -(x + o) : 0); izBino(F.tillakori, mr, [25, 13, 6.5], [[x, -z]], [[-x, c.z + yarim - q], [o, c.z + yarim - kes], [o, c.z - yarim + kes], [-x, c.z - yarim + q], [-x, QA[1] - B4], [QB[0] - B4, -z]], [[-1, 1], [1, 1]]); }
    REGISTON.qoshildi += b.uchburchak; b.qosh(g, 'registon-devor');
  }
  sites.registonIz = iz; REGISTON.ms = Math.round(performance.now() - t0);
}
