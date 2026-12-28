// Universitet bulvari: joylashuv (malumot.js) dan izi va yeri. Ochilishda o'qiladi, shuning uchun yengil: shakli shakl.js da, faqat yaqinlashganda yuklanadi.
// Bulvar to'rt bo'lakda (bulvar, bulvar-2, -3, -4): hammasi shu faylni ishlatadi, farqi faqat s oralig'i. s: haykaldan janubi-g'arbga, d: o'qdan sharqqa, metr.
import { X0, Y0, UX, UY, SMAX, YARIM, G, SH, YOL, DOIRA, FAV, ARIQ, KOPRIK, HAYKAL } from './malumot.js';

export const NX = -UY, NY = UX, xy = (s, d) => [X0 + UX * s + NX * d, Y0 + UY * s + NY * d], sd = (x, y) => [(x - X0) * UX + (y - Y0) * UY, (x - X0) * NX + (y - Y0) * NY];
export const BOLAK = { bulvar: [-76, 164], 'bulvar-2': [164, 385], 'bulvar-3': [385, 640], 'bulvar-4': [640, SMAX] };

// ---------- o'lchamlar (m). OSM da yo'q: suratlardan ko'z bilan, taxminiy ----------
export const O = { plita: 0.08, chet: 0.12, chetEn: 0.12, chiroqQadam: 24, chiroqBosh: 6, chiroqD: 3.9, ariq: { tor: { c: 0.95, w: 0.27, D: 0.62, r: 0.62 }, keng: { c: 6.4, w: 1.45, D: 1.25, r: 1.75 } }, panjara: { c: 1.95, qadam: 2.5 }, shar: { c: 3.0, qadam: 30 } };
export const HK = { r0: 10.6, n: 8, eni: 0.5, h: 0.15, halqa: 23, nishab: 33, chet: 36 };      // haykal maydoni: zinaning ustki radiusi, soni, eni, balandligi; to'shama halqasi; maysali nishab tugaydigan joy

const oraliq = (J, s) => { let i = 1; while (i < J.length - 1 && J[i][0] < s) i++; const a = J[i - 1], b = J[i], k = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * k; };
export const chetG = s => oraliq(G, s) + YARIM, tashG = s => oraliq(G, s) - YARIM, chetSh = s => oraliq(SH, s) - YARIM;

// ---------- to'shama: kesma va doiralar. sdf < 0: ichida ----------
export const SEG = [], KAT = new Map(); const KT = 8;
for (const [P, en, tur] of YOL) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; SEG.push({ s: a[0], d: a[1], ux, uy, L, w: en / 2, tur, bosh: i > 1 ? 0.2 : 0, oxir: i < P.length - 1 ? 0.2 : 0 }); }
for (const [s, d, r] of DOIRA) SEG.push({ doira: 1, s, d, r, tur: 3 });
for (const q of SEG) { const a = q.doira ? q.s - q.r : Math.min(q.s, q.s + q.ux * q.L) - q.w, b = q.doira ? q.s + q.r : Math.max(q.s, q.s + q.ux * q.L) + q.w; for (let k = Math.floor((a - 1) / KT); k <= Math.floor((b + 1) / KT); k++) { if (!KAT.has(k)) KAT.set(k, []); KAT.get(k).push(q); } }
const biri = (q, s, d) => { const x = s - q.s, y = d - q.d; if (q.doira) return Math.hypot(x, y) - q.r; const u = x * q.ux + y * q.uy, v = Math.abs(y * q.ux - x * q.uy); return Math.max(v - q.w, -u - (q.bosh && 3), u - q.L - (q.oxir && 3)); };
export function sdf(s, d, shart = null) { let e = 1e9; const K = KAT.get(Math.floor(s / KT)); if (K) for (const q of K) { if (shart && !shart(q)) continue; const v = biri(q, s, d); if (v < e) e = v; } return e; }

// ---------- yer balandligi: haykal atrofi tekis maydon, orqasi va yonlari maysali nishab bilan shahar yeriga tushadi ----------
let hA = () => 0, H0 = 0; export const yerOl = f => { hA = f; H0 = f(...xy(5, 0)) + 0.05; }, asos = () => H0;
const sil = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export const haykalR = (s, d) => Math.hypot(s - HAYKAL[0], d - HAYKAL[1]);
export function T(s, d) { const h = hA(...xy(s, d)), r = haykalR(s, d); return r >= HK.nishab ? h : H0 + (h - H0) * sil((r - HK.halqa) / (HK.nishab - HK.halqa)); }
export const zina = r => { for (let i = HK.n; i--;) if (r < HK.r0 + (HK.n - 1 - i) * HK.eni) return (i + 1) * HK.h; return 0; };      // r radiusda maydondan balandligi

// ---------- ariq ----------
export const ariqda = s => { for (const [a, b, k] of ARIQ) if (s >= a && s <= b) return k ? O.ariq.keng : O.ariq.tor; return null; }, koprikda = (s, k = 0) => { for (const [c, w] of KOPRIK) if (Math.abs(s - c) < w / 2 + k) return true; return false; };

// ---------- qo'yiladigan narsalar ----------
const ichda = (J, s) => s >= J[0] && s < J[1], markazD = s => { let e = 0; for (const [P, en] of YOL) if (en === 6 && P[0][0] !== P[1][0]) { if (s >= P[0][0] - 12 && s <= P[P.length - 1][0] + 6) e = oraliq(P, s); } return e; };
export { markazD };
export const chiroqlar = (() => { const R = []; for (let k = 1; O.chiroqBosh + k * O.chiroqQadam < SMAX - 6; k++) { const s = O.chiroqBosh + k * O.chiroqQadam, g = k % 2 ? -1 : 1; if (DOIRA.some(q => Math.abs(q[0] - s) < q[2])) continue; R.push([s, markazD(s) + g * O.chiroqD, g]); } return R; })();
export const sharlar = (() => { const R = []; for (const [a, b, k] of ARIQ) if (!k) for (let s = a + 9; s < b - 4; s += O.shar.qadam) if (!koprikda(s, 1.5)) R.push([s, tashG(s) - O.shar.c]); return R; })();
export const skameykalar = (() => { const R = []; for (let k = 1; O.chiroqBosh + (k + 0.5) * O.chiroqQadam < SMAX - 8; k += 1) { const s = O.chiroqBosh + (k + 0.5) * O.chiroqQadam, g = k % 2 ? 1 : -1, d = markazD(s) + g * 4.0; if (sdf(s, d) > 0.75) R.push([s, d, g]); } return R; })();
export const gulzorlar = [[33, -4.6], [33, 7.0], [150.5, -2.6], [150.5, 7.0], [189.5, -2.2], [189.5, 7.2], [355.5, -2.0], [355.5, 8.0], [384.5, -2.0], [384.5, 8.0], [589, -1.6], [589, 7.6], [622, -1.6], [622, 7.6], [861, -4.6], [861, 3.6]].map(q => [...q, 3.2, 0.95]);
// panjara oraliqlari: ariq bor joyda, ko'prik va o'tish joylari ochiq
export const panjaralar = (() => { const R = []; for (const [a, b, k] of ARIQ) { if (k) continue; let s = a + 0.6; while (s < b - 1) { let e = s; while (e < b - 0.6 && !koprikda(e, 0.5)) e += 0.1; if (e - s > 2) R.push([s, e]); s = e; while (s < b && koprikda(s, 0.5)) s += 0.1; } } return R; })();
export const devorchalar = [[1.5, 23.5, -7.25], [1.5, 23.5, 7.0 + 0.75 + 0.6]].map(([a, b, d]) => [a, b, d]);

const tort = (s, d, a, b) => [[s - a, d - b], [s + a, d - b], [s + a, d + b], [s - a, d + b]], xarita = P => P.map(([s, d]) => xy(s, d).map(v => +v.toFixed(2)));

export function izi(nom, { heightAt }) {
  yerOl(heightAt); const J = BOLAK[nom], dev = [], us = [];
  for (const [a, b] of panjaralar) for (let s = a; s < b; s += 24) { const e = Math.min(b, s + 24); if (!ichda(J, s)) continue; const c0 = tashG(s) - O.panjara.c, c1 = tashG(e) - O.panjara.c; dev.push([[s, c0 - 0.08], [e, c1 - 0.08], [e, c1 + 0.08], [s, c0 + 0.08]]); }
  for (const [s, d, r] of FAV) if (ichda(J, s)) dev.push(Array.from({ length: 12 }, (_, i) => [s + r * Math.cos(i * Math.PI / 6), d + r * Math.sin(i * Math.PI / 6)]));
  for (const [s, d] of skameykalar) if (ichda(J, s)) dev.push(tort(s, d, 0.9, 0.3));
  if (J[0] < 0) { dev.push(tort(HAYKAL[0], HAYKAL[1], 6.4, 6.4)); for (const [a, b, d] of devorchalar) dev.push(tort((a + b) / 2, d, (b - a) / 2, 0.25)); }
  for (const [s, d] of chiroqlar) if (ichda(J, s)) us.push([...xy(s, d), 0.09, 'chiroq']); for (const [s, d] of sharlar) if (ichda(J, s)) us.push([...xy(s, d), 0.09, 'chiroq']);
  const yaqin = (R, s, d, k) => { for (const q of R) if (Math.abs(q[0] - s) < k && Math.abs(q[1] - d) < k) return true; return false; };
  const band = (x, y, k) => { const [s, d] = sd(x, y); if (!ichda(J, s) || Math.abs(d) > 58) return false; if (sdf(s, d) < k) return true; const r = haykalR(s, d); if (r < 26 || (s < HAYKAL[0] && r < 38)) return true;
    const A = ariqda(s); if (A) { const q = tashG(s) - d; if (Math.abs(q - A.c) < A.r + k * 0.5 || (A === O.ariq.tor && q > 0 && q < O.panjara.c + 0.5)) return true; } return yaqin(FAV, s, d, 4.4) || yaqin(chiroqlar, s, d, 1.2) || yaqin(sharlar, s, d, 1.0) || yaqin(skameykalar, s, d, 1.6); };
  return { devorlar: dev.map(xarita), ustunlar: us, daraxtsiz: (x, y) => band(x, y, 0.7), otsiz: (x, y) => band(x, y, 0.15) };
}

const Z = { h: 0, t: 3 }, jav = (h, t) => { Z.h = h; Z.t = t; return Z; };
export function yeri(nom, x, y) {
  const J = BOLAK[nom], [s, d] = sd(x, y); if (s < J[0] || s >= J[1] || d < -56 || d > 38) return null;
  let kot = 0; if (s < 5) { const r = haykalR(s, d); if (r < HK.chet) { const h = hA(x, y); if (r < HK.halqa) return jav(H0 + (zina(r) || O.plita) - h, 4); kot = T(s, d) - h; } }
  const e = sdf(s, d); if (e < -O.chetEn) return jav(kot + O.plita, 4); if (e < 0) return jav(kot + O.chet, 1); if (kot > 0.01) return jav(kot + 0.03, 3);
  const A = ariqda(s); if (A) { const q = Math.abs(tashG(s) - A.c - d); if (q < A.r) return koprikda(s) ? jav(0.14, 4) : q < A.w ? jav(-0.32, 2) : jav(0.09, 4); }
  return null;
}
export function joyi(nom, yaqin = 430) { const [a, b] = BOLAK[nom], P = [[a, -58], [a, 38], [b, -58], [b, 38]].map(q => xy(...q)), x = P.map(p => p[0]), y = P.map(p => p[1]), m = (q, f) => f(...q), x0 = m(x, Math.min), x1 = m(x, Math.max), y0 = m(y, Math.min), y1 = m(y, Math.max); return { nom, markaz: [(x0 + x1) / 2, (y0 + y1) / 2], radius: Math.max(x1 - x0, y1 - y0) / 2 + 1, yaqin }; }
