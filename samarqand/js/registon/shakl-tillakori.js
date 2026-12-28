// Tillakori. Old tomoni to'g'ridan olingan suratdan (Bernard Gagnon, CC0) kamera bilan birga hisoblangan: masshtab minoralar o'qlari orasi 69,43 m (xarita), xatosi 1,4 piksel. X minoralar o'rtasidan.
// Xaritada peshtoq 3,1 m chapda chizilgan; suratda u ikki minoraning o'rtasida, maydon o'qi ham shu yerdan o'tadi: surat olindi (X0). Masjid peshtog'ining burchagi hisobda x = -21,45, xaritadagi hovli cheti -21,5: kamera to'g'ri topilgan.
// Rekonstruksiya: hovli, tom, yon va orqa devorlar, gumbaz xonasining tanasi, ravoq ichidagi qubbaning qirralari. Shimoli-g'arbiy burchakning qiyasi soddalashtirilgan (to'g'ri burchak).
import { yol, teshik, tort4, lavha, tokcha, arqon, muqarnas, minora, belbog, bolak, tikChet, etak, ravoqBurchak, tillaUch, soyali, gumbazSilliq, SILLIQ, KICHIK, Yuz } from './shakl-qism.js';
import { egri } from './shakl-yigish.js';
import { timpanChegara, PESHTOQ, ravoqYarim } from './shakl-ravoq.js';
import { yonDevor, hovli, ichkari } from './shakl-tana.js';

const X0 = 3.11, ZP = 36.75, ZW = 35.3, ZO = 35.85, AP = 6.5, YC = AP * Math.tan(Math.PI / 8), ZB = ZO - AP, HM = 2.13, POL = 0.04, TOM = 13.05, HT = 25.11, HK = 24.59, PW = 13.36, XM = 34.71, ZM = 35.0, BAN = 'bannai-tillakori', TP = 8.2;
const { PI, sin, cos, tan, abs, max, min, round, hypot, sqrt } = Math;

export function tillakori(Y, f, { supa = 0 } = {}) {
  const yen = Y.yengil, F = { ...f, cx: f.cx + X0 * f.rx, cy: f.cy + X0 * f.ry }, past = -supa - 0.3; Y.joy(F, supa);
  peshtoq(Y, yen); Y.ich = ichkari(ZP, ZB, POL, 6.5, 19.2, 0.62); ravoqIchi(Y, yen); Y.ich = null;
  for (const s of [-1, 1]) { qanot(Y, yen, s, past); burchak(Y, yen, s, past); }
  gumbaz(Y, yen); tana(Y, yen, past); return iz(f);
}

// ---------- peshtoqning old yuzi ----------
function peshtoq(Y, yen) {
  const P = new Yuz(Y, 0, ZP), p = PESHTOQ.tillakori, t = p.timpan, NIS = Y.bor('hoshiya-nishon', BAN), KUF = Y.bor('hoshiya-kufiy-t', 'hoshiya-kufiy-och', 'hoshiya-kufiy'), ARQ = Y.bor('arqon-oqqora', 'arqon-koshin', 'gisht'), GIR = Y.bor('lavha-6', 'lavha-1'), kv = Y.naqsh.olcham(Y.almash[KUF] || KUF)[1];
  for (const s of [-1, 1]) {
    const q = (a, b) => (s > 0 ? [a, b] : [-b, -a]), B = (mat, a, b, h0, h1, dd = 0) => { const [x0, x1] = q(a, b); bolak(P, mat, x0, h0, x1, h1, dd); }, T = (mat, a, b, h0, h1, dd = 0, o = {}) => { const [x0, x1] = q(a, b); P.tort(mat, x0, h0, x1, h1, dd, o); };
    // gul nishonli hoshiyalar orasida to'rtta lavha: uchtasi uchli, tepadagisi kvadrat
    B(NIS, 11.69, 12.6, HM, HK); B(NIS, 8.6, 9.48, HM, 23.8); for (const [a, b] of [[HM, 2.98], [8.22, 9.18], [14.34, 15.28], [20.51, 21.43], [23.75, HK]]) B(NIS, 9.48, 11.69, a, b); if (s > 0) bolak(P, NIS, -9.48, 23.8, 9.48, HK);
    for (const [h0, h1, ic, rav] of [[2.98, 8.22, GIR, true], [9.18, 14.34, GIR, true], [15.28, 20.51, GIR, true], [21.43, 23.75, GIR, false]]) { const [x0, x1] = q(9.48, 11.69); lavha(P, x0, h0, x1, h1, { ic, g: 0.1, bo: 0.03, ch: 0.11, n: 10, rav, uv: (H, k) => (rav ? 1.0 / k : H / 2) }); }      // pastki yulduzning markazi tubdan 1 m (suratdan)
    // yozuv o'rnidagi keng hoshiyaning tagi: girih lavhacha
    T('gisht', 7.18, 8.54, HM, 2.3, -0.07); T(BAN, 7.18, 8.54, 2.3, 5.2, -0.07, { u0: s * 7.86, v0: 3.75 }); T('gisht', 7.18, 8.54, 5.2, 5.32, -0.05); T('gisht', 8.54, 8.6, HM, 23.8, 0.02); tikChet(P, 'gisht', s * 8.54, HM, 23.75, 0.02, -0.07);
    T('gisht', 7.06, 7.18, HM, 22.29, -0.03); tikChet(P, 'gisht', s * 7.06, HM, 22.18, -0.03, -0.14); P.chet('gisht', s > 0 ? [[7.18, 22.29], [7.18, HM]] : [[-7.18, HM], [-7.18, 22.29]], -0.03, -0.07);
  }
  P.tort(KUF, -8.54, 22.29, 8.54, 23.75, -0.07, { v0: 22.29, ku: kv / 1.4, kv: kv / 1.46 }); for (const s of [-1, 1]) { const tik = x => (s > 0 ? [[x, 22.29], [x, 5.32]] : [[-x, 5.32], [-x, 22.29]]); P.tasma(KUF, tik(7.18), tik(8.54), -0.07, { w: kv, ku: kv / 1.4 }); }      // tepasi butun eni bo'ylab, yonlari tik: naqsh burchakda qiyshaymaydi
  P.tort('gisht', -8.6, 23.75, 8.6, 23.8, 0.02); P.chet('gisht', [[8.54, 23.75], [-8.54, 23.75]], 0.02, -0.07); P.tort('gisht', -7.18, 22.18, 7.18, 22.29, -0.03); P.chet('gisht', [[7.06, 22.18], [-7.06, 22.18]], -0.03, -0.14); P.chet('gisht', [[-7.18, 22.29], [7.18, 22.29]], -0.03, -0.07);
  // timpan: chap yarmi va ko'zgusi
  const C = timpanChegara('tillakori', yen ? 12 : 26).map(q => [q[0] - t.en, q[1] + t.past - 0.1]), h0 = C[0][1]; P.kop('timpan-tillakori', [[-t.en, h0], ...C, [0, t.tepa], [-t.en, t.tepa]], [], -0.14, { u0: -t.en, v0: t.past }); P.kop('timpan-tillakori', [[t.en, h0], ...C.map(q => [-q[0], q[1]]), [0, t.tepa], [t.en, t.tepa]], [], -0.14, { u0: t.en, v0: t.past, koz: true });
  for (const s of [-1, 1]) P.tort('gisht', s > 0 ? 6.75 : -7.06, HM, s > 0 ? 7.06 : -6.75, h0 + 0.03, -0.145);
  // oq-qora burama arqon, tagida naqshli silindr va marmar guldon
  arqon(P, yol(0, p.en, 3.75, p.yelka, p.uch, 26, 0.23), { r: 0.25, d: -0.13, mat: ARQ, yollar: ARQ === 'gisht' ? 0 : 4, ip: 8, qadam: 1.5 });
  for (const s of [-1, 1]) {
    const vx = s * 6.68, vz = ZP - 0.13, N = yen ? 8 : 18; Y.aylana('izora', vx, vz, [[0.3, 0.33], [0.44, 0.33], [0.5, 0.24], [0.72, 0.22], [1.0, 0.33], [1.35, 0.3], [1.65, 0.2], [1.9, 0.29], [HM, 0.29]], { n: N }); Y.aylana('hoshiya-keng', vx, vz, [[HM, 0.27], [2.97, 0.25]], { n: N }); Y.aylana('gisht', vx, vz, [[2.97, 0.28], [3.75, 0.25]], { n: N }); ravoqBurchak(Y, s, p.en, ZP, { ich: 0.04, poy: 0.12, kes: 0.46, H: HM, kur: [7.16, 0.28, POL + 0.3, -0.1] }); P.tort('gisht', s > 0 ? p.en : -6.78, HM, s > 0 ? 6.78 : -p.en, p.yelka, -0.15);
    const e = new Yuz(Y, 0, ZP), o = { d: 0.1, poy: 0.26, ph: 0.4, h0: -0.1 }; etak(e, s > 0 ? 6.87 : -12.75, s > 0 ? 12.75 : -6.87, HM, { ...o, chap: s < 0, ong: s > 0 }); P.chet('gisht', s > 0 ? [[12.6, HK], [12.6, HM]] : [[-12.6, HM], [-12.6, HK]], 0, -0.4);
    // burchak ustuni (mayda gulli, buramasiz), ikki belbog'i bilan
    const cx = s * (PW - 0.39), cz = ZP - 0.37, UST = Y.bor('ustun-gulli', BAN); Y.aylana('izora', cx, cz, [[-0.1, 0.66], [0.34, 0.66], [0.42, 0.52], [HM - 0.05, 0.5], [HM, 0.4]], { n: yen ? 10 : 24 }); Y.aylana(UST, cx, cz, [[HM, 0.39], [HK, 0.39]], { n: yen ? 8 : 22 }); if (!yen) for (const [a, b] of [[HM, 2.45], [5.2, 5.4], [6.1, 6.3]]) belbog(Y, 'hoshiya-tor', cx, cz, a, b, 0.39, { chiq: 0.02, n: 22 });
    // peshtoqning yoni: zanjirli tasma va to'r naqsh
    const zo = ZW - 3.3, w = ZP - 0.66 - zo, k = ZP - 0.66 - ZW, yon = new Yuz(Y, s * (PW - 0.22), s > 0 ? ZP - 0.66 : zo, s * PI / 2), g = s > 0 ? [0.12, 0.72] : [w - 0.72, w - 0.12]; bolak(yon, Y.bor('hoshiya-chorsu', 'hoshiya-zanjir', BAN), g[0], HM, g[1], HK); yon.tort(BAN, s > 0 ? 0.72 : 0, HM, s > 0 ? w : w - 0.72, HK, 0); yon.tort('gisht', s > 0 ? 0 : w - 0.12, HM, s > 0 ? 0.12 : w, HK, 0.02); etak(yon, s > 0 ? 0 : w - k, s > 0 ? k : w, HM, { ...o, chap: false, ong: false });
  }
  const zo = ZW - 3.3; Y.quti('gisht', -PW, HK, zo - 0.05, PW, HT, ZP + 0.07, { tepa: 'gisht-eski' }); Y.yotiq('gisht', -PW, zo - 0.05, PW, ZP + 0.07, HK, true); new Yuz(Y, PW - 0.22, zo, PI).tort('gisht-eski', 0, TOM, 2 * PW - 0.44, HK, 0);
  const Q = 9.6, zq = 27.5, hq = 21.2; for (const s of [-1, 1]) new Yuz(Y, s * Q, s > 0 ? zo : zq, s * PI / 2).tort('gisht', 0, TOM, zo - zq, hq, 0); Y.yotiq('gisht-eski', -Q, zq, Q, zo, hq); new Yuz(Y, Q, zq, PI).tort('gisht', 0, TP - 0.1, 2 * Q, hq, 0);      // ravoqning orqa tanasi
}

// ---------- ravoq ichi: muntazam sakkizqirraning yarmi. Uchta bir xil yuz (5,38 m), har birida ikki qavat tokcha, tepasida kesishgan qirrali qubba ----------
function ravoqIchi(Y, yen) {
  const p = PESHTOQ.tillakori, w = 2 * YC, HL = 12.7, QUB = Y.bor('ravoq-tillakori', 'ravoq-ichi'), n = yen ? 9 : 26, P = new Yuz(Y, 0, ZP), I = yol(0, p.en, p.yelka, p.yelka, p.uch, n).slice(1, -1); let l = 0; for (let i = 1; i < I.length; i++) l += hypot(I[i][0] - I[i - 1][0], I[i][1] - I[i - 1][1]);
  P.chet(QUB, [...I].reverse(), -0.12, -(ZP - ZO), { silliq: true, u0: -l / 2 });
  const zj = ZO - YC, wj = ZP - 0.12 - zj; for (const s of [-1, 1]) { const W = new Yuz(Y, s * p.en, s > 0 ? zj : ZP - 0.12, -s * PI / 2); W.tort(BAN, 0, HM, wj, 11.57, 0, { v0: HM }); W.tort(QUB, 0, 11.57, wj, 12.46, 0, { v0: 7.765 }); W.tort('gisht', 0, 12.46, wj, HL, 0.02); etak(W, s > 0 ? 0 : 0.24, s > 0 ? wj - 0.24 : wj, HM, { d: 0.04, poy: 0.12, ph: 0.3, h0: POL, chap: false, ong: false }); }
  const YU = [new Yuz(Y, -AP, zj, PI / 4), new Yuz(Y, -YC, ZB, 0), new Yuz(Y, YC, ZB, -PI / 4)]; YU.forEach((B, i) => yuzcha(B, w, i === 1));
  // qubba: devor ustidagi uchli yarim oylar (lunet) dan uchgacha; kesimi old ravoqning o'zi bilan bir xil
  const R = ravoqYarim(p.en, p.uch - p.yelka, 60), A = x => { for (let i = 1; i < R.length; i++) if (R[i][0] <= x) { const a = R[i - 1], b = R[i], k = (a[0] - x) / (a[0] - b[0] || 1); return p.yelka + a[1] + (b[1] - a[1]) * k; } return p.uch; }, a = g => max(0, (A(p.en * g) - HL) / (p.uch - HL));
  const LU = ravoqYarim(YC - 0.02, 3.5, 40), L = x => { x = abs(x); if (x >= YC - 0.02) return 0; for (let i = 1; i < LU.length; i++) if (LU[i][0] <= x) { const c = LU[i - 1], b = LU[i], k = (c[0] - x) / (c[0] - b[0] || 1); return c[1] + (b[1] - c[1]) * k; } return 3.5; };
  const S = (fi, g) => { const k = round(fi / (PI / 4)), de = fi - k * PI / 4, r = AP / cos(de) * g, h0 = HL + (k > 0 && k < 4 ? L(AP * tan(de)) : 0); return [r * cos(fi), h0 + (p.uch - h0) * a(g), ZO - r * sin(fi)]; };
  const nt = yen ? 5 : 14, G = i => 1 - (i / nt) ** 1.25; for (const [f0, f1] of [[0, 0.5], [0.5, 1.5], [1.5, 2.5], [2.5, 3.5], [3.5, 4]]) { const nf = max(2, round((f1 - f0) * (yen ? 4 : 16))); Y.tur(QUB, nt, nf, (i, j) => { const fi = (f0 + 1e-4 + (f1 - f0 - 2e-4) * j / nf) * PI / 4; return [...S(fi, G(i)), (fi / (PI / 4) + 0.5) * 5.3, 4.78 + (1 - G(i)) * 4.22]; }, { ag: true }); }
  // qirralar: burchakdan qo'shni lunetning ustiga kesishib chiqadigan bo'rtiq tasmalar
  if (!yen) for (const k of [0.5, 1.5, 2.5, 3.5]) for (const y of [-1, 0, 1]) { if (k + y < -0.01 || k + y > 4.01) continue; const m = 12, N = Array.from({ length: m + 1 }, (_, i) => [(k + y * i / m) * PI / 4, 1 - (y ? 0.62 : 0.8) * i / m]); Y.tur(QUB, m, 3, (i, j) => { const [fi, g] = N[i], c = S(fi, g), b = S(...N[min(m, i + 1)]), e = S(...N[max(0, i - 1)]), T = [b[0] - e[0], b[1] - e[1], b[2] - e[2]], gh = sqrt(max(0.05, g)), gv = sqrt(1 - 0.95 * g), ic = [-cos(fi) * gh, -gv, sin(fi) * gh], v = [T[1] * ic[2] - T[2] * ic[1], T[2] * ic[0] - T[0] * ic[2], T[0] * ic[1] - T[1] * ic[0]], vl = hypot(...v) || 1, o = [-0.1, -0.07, 0.07, 0.1][j], z = j === 1 || j === 2 ? 0.08 : -0.03; return [0, 1, 2].map(q => c[q] + v[q] / vl * o + ic[q] * z).concat([i * 0.44, 3.38 + j * 0.108]); }); }
  Y.yotiq('izora', -p.en, ZB - 0.2, p.en, ZP, POL); P.tort('izora', -p.en, -0.1, p.en, POL, 0);

  function yuzcha(B, w, orta) {
    const m = w / 2, e = 1.77, r = 2.05, U = [[m - r, POL, m + r, 5.42], [m - r, 6.02, m + r, 11.06]], TK = [[POL, 3.55, 5.0], [6.1, 8.98, 10.5]];
    B.kop(BAN, tort4(0, POL, w, 11.57), teshik(U), 0); U.forEach((q, i) => { const [h0, ye, u] = TK[i]; B.kop(Y.bor('timpan-hujra', 'hoshiya-keng'), tort4(q[0] + 0.1, i ? 6.1 : q[1], q[2] - 0.1, q[3] - 0.1), [yol(m, e, h0, ye, u, 9)], -0.05, { u0: m, v0: q[3] }); B.ramka('gisht', q[0], q[1], q[2], q[3], 0.1, 0.04, 0, -0.05, { tag: i ? 0.08 : 0 });
      if (i) tokcha(B, m, e, h0, ye, u, 1.5, { d: -0.05, n: 9, hosh: 0.1, orqa: BAN, mayda: 1.3, eshik: [0.95, 1.6], darcha: [0.72, 1.2, 2.15] }); else tokcha(B, m, e, h0, ye, u, 1.7, { d: -0.05, n: 9, hosh: 0.1, orqa: BAN, mayda: 1.3, eshik: orta ? null : [1.7, 2.9], darcha: orta ? [2.33, 3.0, 0.42] : null }); });
    if (!yen) for (const [a, b] of [[0, m - r], [m + r, w]]) etak(B, a, b, HM, { d: 0.05, poy: 0.1, ph: 0.3, h0: POL, chap: false, ong: false });
    B.tort(QUB, 0, 11.57, w, 12.46, 0, { v0: 7.765 }); B.tort('gisht', 0, 12.46, w, HL, 0.1); B.chet('gisht', [[w, 12.46], [0, 12.46]], 0.1, 0); B.tasma('gisht', [[0, HL], [w, HL]], [[0, HL + 0.06], [w, HL + 0.06]], [0.1, 0]);
    const LI = yol(m, YC - 0.24, HL, HL, HL + 3.2, yen ? 7 : 14), LO = yol(m, YC - 0.02, HL, HL, HL + 3.5, yen ? 7 : 14); B.kop(QUB, LI, [], 0, { u0: m - 2.65, v0: HL }); B.tasma('gisht', LI, LO, 0.05); B.chet('gisht', [...LI].reverse(), 0.05, 0, { silliq: true });      // lunet
  }
}

// ---------- qanot: ikki qavat, to'rttadan ochiq ravoq ----------
function qanot(Y, yen, s, past) {
  const W = new Yuz(Y, 0, ZW), ZAN = Y.bor('hoshiya-chorsu', 'hoshiya-zanjir', BAN), KT = Y.bor('timpan-hujra', 'hoshiya-keng'), r = 1.985, e = 1.63, HE = 1.26, X = i => 15.94 + 4.773 * i, M = [0, 1, 2, 3].map(i => s * X(i)), TK = [[0.02, 3.2, 4.8, 5.3], [6.16, 9.6, 11.32, 11.82]], q = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
  for (const [a, b] of [[PW - 0.22, X(0) - r], ...[0, 1, 2].map(i => [X(i) + r, X(i + 1) - r]), [X(3) + r, XM - 1.2]]) { const [x0, x1] = q(a, b), [m0, m1] = q(a - 0.34, b + 0.34); { const [u0, u1] = b > 33 && !yen ? q(a, 33) : [x0, x1]; bolak(W, ZAN, u0, HE, u1, 12.52); if (b > 33 && !yen) W.tort('gisht', ...(s > 0 ? [33, HE, b, 12.52] : [-b, HE, -33, 12.52]), 0); } yen ? W.tort('izora', x0, past, x1, HE, 0.05) : etak(W, m0, m1, HE, { d: 0.05, poy: 0.12, ph: 0.3, h0: 0 }); }
  W.tort('izora', ...(s > 0 ? [PW - 0.3, past, XM, 0.02] : [-XM, past, -PW + 0.3, 0.02]), 0);
  for (const m of M) TK.forEach(([h0, ye, u, t], i) => {
    bolak(W, ZAN, m - r, t, m + r, i ? 12.52 : 6.02); if (i) { W.tort('gisht', m - r, 6.02, m + r, 6.16, 0.035); W.chet('gisht', [[m + r, 6.02], [m - r, 6.02]], 0.035, 0); } W.kop(KT, tort4(m - r + 0.1, h0, m + r - 0.1, t - 0.1), [yol(m, e, h0, ye, u, yen ? 6 : 10)], -0.05, { u0: m, v0: t }); W.ramka('gisht', m - r, h0, m + r, t, 0.1, 0.035, 0, -0.05, { tag: i ? 0.06 : 0 });
    tokcha(W, m, e, h0, ye, u, 2.2, { d: -0.05, n: yen ? 6 : 10, hosh: 0.1, yon: BAN, orqa: BAN, mayda: i ? 1.4 : 1.15, eshik: yen ? null : [0.92, 1.55], ravoqDarcha: yen ? null : i ? [0.37, 8.42, 9.75, 10.14] : [0.37, 2.2, 3.35, 3.72], tag: i ? 'gisht' : 'izora', nur: 1 });
    const D = -2.25; if (yen) { W.tort('eshik', m - 0.46, h0, m + 0.46, h0 + 1.55, D + 0.03, { sig: true }); return; } soyali(W, 0, 2.2, () => { W.tort('hoshiya-keng', m - 0.5, h0 + 1.72, m + 0.5, h0 + 2.1, D + 0.04, { v0: h0 + 1.72 }); W.ramka('gisht', m - 0.74, h0, m + 0.74, u - 0.5, 0.09, D + 0.08, D, D, { tag: 0 }); if (!i) { W.tort('izora', m - e, h0, m - 0.74, HE, D + 0.04); W.tort('izora', m + 0.74, h0, m + e, HE, D + 0.04); } }, 1);
  });
  const [c0, c1] = q(PW - 0.3, XM - 1.2); W.tort('gisht', c0, 12.52, c1, TOM, 0.09); W.chet('gisht', [[c1, 12.52], [c0, 12.52]], 0.09, 0); Y.yotiq('gisht-eski', c0, ZW - 0.4, c1, ZW + 0.09, TOM); new Yuz(Y, c1, ZW - 0.4, PI).tort('gisht', 0, TOM - 0.25, c1 - c0, TOM, 0);
}

// ---------- burchak minorachasi: girihli tana, sakkiz ravoqli ochiq chiroqxona, feruza gumbaz ----------
function burchak(Y, yen, s, past) {
  const x = s * XM, r = y => 1.755 - 0.07 * max(0, y - 1.7) / 10.8, GIR = Y.bor('minora-tillakori', 'bannai-minora', BAN), N = 36, h0 = 12.68, R = 1.62, h1 = 14.32, w = 2 * PI * R / 8;
  minora(Y, x, ZM, { r, rEtak: 1.84, etak: 1.7, past, n: N, K: [['hoshiya-tor', 1.7, 2.0, 0.5, 0.02], [GIR, 2.0, 12.1], ['hoshiya-tor', 12.1, 12.45, 0.5, 0.02], ['gisht', 12.45, h0, 2, 0.07]] }); Y.doira('gisht-eski', x, ZM, h0, r(h0) + 0.07, yen ? 16 : N);
  if (yen) { Y.aylana(BAN, x, ZM, [[h0, R], [15.3, R]], { n: 16 }); for (let k = 0; k < 8; k++) egri(Y, x, ZM, R, k * PI / 4).tort('eshik', -0.36, h0, 0.36, 13.95, 0.02, { sig: true }); }
  else {
    for (let k = 0; k < 8; k++) { const a = k * PI / 4, W = egri(Y, x, ZM, R, a), e = 0.365, A = yol(0, e, h0, 13.5, 14.06, 6), O = yol(0, e, h0, 13.5, 14.06, 6, 0.08), qir = (w, A) => [[-w / 2, h0], ...A, [w / 2, h0], [w / 2, h1], [w / 4, h1], [0, h1], [-w / 4, h1], [-w / 2, h1]]; W.kop(BAN, qir(w, A), [], 0, { u0: 0, v0: h0 }); W.tasma('gisht', A, O, 0.025); W.chet('gisht', O, 0.025, 0); W.chet('izora', [...A].reverse(), 0.025, -0.34, { silliq: true }); const ri = R - 0.34, k2 = ri / R, V = egri(Y, x, ZM, ri, a, -1); V.kop('izora', qir(w * k2, A.map(q => [q[0] * k2, q[1]])), [], 0); }
    Y.doira('izora', x, ZM, h1, R - 0.02, 24, true); Y.aylana(BAN, x, ZM, [[h1, R], [14.92, R]], { n: N });
  }
  belbog(Y, 'hoshiya-yulduz', x, ZM, 14.92, 15.33, R, { chiq: 0.01, n: N }); muqarnas(Y, x, ZM, 15.33, 15.6, R + 0.01, 1.76, { qator: 1, N: 26 }); belbog(Y, 'hoshiya-tor', x, ZM, 15.6, 15.92, 1.77, { chiq: 0.02, n: N }); gumbazSilliq(Y, x, ZM, 15.9, 2.03, 1.79, KICHIK, { n: 36, nt: 16 }); tillaUch(Y, x, ZM, 17.9, 0.62);
}

// ---------- masjidning katta silliq gumbazi ----------
const GX = -35.95, GZ = -3.4;
function gumbaz(Y, yen) {
  const n = 72, r = 7.15, b = (mat, a, c, q = r, chiq = 0.03) => belbog(Y, mat, GX, GZ, a, c, q, { chiq, n }); Y.ich = () => [0.25, 0]; Y.aylana('gisht', GX, GZ, [[13.9, 7.38], [15.0, 7.38], [15.1, r]], { n: yen ? 16 : 32 }); Y.aylana('boyin-tillakori', GX, GZ, [[15.05, r], [19.4, r]], { n: yen ? 24 : n, v0: 15.05 });
  b('hoshiya-tor', 19.4, 19.85); b('hoshiya-yulduz', 19.85, 20.35, r, 0.02); b('hoshiya-keng', 20.35, 21.1, r, 0.02); muqarnas(Y, GX, GZ, 21.1, 21.8, r + 0.02, 7.45, { qator: 1, N: 72 }); b('hoshiya-tor', 21.8, 22.4, 7.44, 0.05); gumbazSilliq(Y, GX, GZ, 22.4, 11.85, 7.38, SILLIQ, { n: 80, nt: 28 }); tillaUch(Y, GX, GZ, 34.2); Y.ich = null;
}

// ---------- old bino orqasi: bir qavatli hovli, masjid peshtog'i, tashqi devorlar ----------
function tana(Y, yen, past) {
  const YON = Y.bor('bannai-yon', BAN), zf = 26.85, zo = -36.5, xc = -40.9, xo = 34.8, HO = { x0: -24.6, x1: 22.7, z0: -26.3, z1: 20.2 }, e1 = 1.45, oyna = w => { const n = max(1, round(w / 8)), O = []; for (let i = 0; i < n; i++) { const s = (i + 0.5) * w / n; O.push([s - 0.85, 3.6, s + 0.85, 6.4]); } return O; };
  // old binoning uchlari va orqasi
  for (const s of [-1, 1]) yonDevor(s > 0 ? new Yuz(Y, XM + 0.05, ZM, PI / 2) : new Yuz(Y, -XM - 0.05, zf, -PI / 2), ZM - zf, TOM, { mat: YON, e1, past, oyna: [[2.6, 7.2, 4.3, 10]] }); new Yuz(Y, XM + 0.05, zf, PI).tort('gisht', 0, TP - 0.1, 2 * XM + 0.1, TOM, 0); Y.yotiq('gisht-eski', -XM - 0.05, zf, XM + 0.05, ZW - 0.3, TOM - 0.05);
  // bir qavatli qism
  yonDevor(new Yuz(Y, xo, zf, PI / 2), zf - zo, TP, { mat: YON, e1, past, oyna: oyna(zf - zo) }); yonDevor(new Yuz(Y, xc, zo, -PI / 2), 20.3 - zo, TP, { mat: YON, e1, past, oyna: oyna(-12.3 - zo), bosh: [[-12.3 - zo, 5.5 - zo]] }); garb(); yonDevor(new Yuz(Y, xo, zo, PI), xo - xc, TP, { mat: YON, e1, past, oyna: oyna(xo - xc) });
  const T = TP - 0.05; Y.yotiq('gisht-eski', -XM - 0.05, HO.z1, xo, zf, T); Y.yotiq('gisht-eski', xc, HO.z1, -XM - 0.05, 20.3, T); Y.yotiq('gisht-eski', xc, zo, xo, HO.z0, T); Y.yotiq('gisht-eski', xc, HO.z0, HO.x0, HO.z1, T); Y.yotiq('gisht-eski', HO.x1, HO.z0, xo, HO.z1, T);
  hovli(Y, { ...HO, T, qavat: [[0.5, 4.2, 6.0]], ren: 1.75, qadam: 5.0, mat: BAN, orqa: 'lavha-4', pesh: i => (i === 2 ? { en: 13.2, h: 18.7, r: 4.6, yelka: 9.0, uch: 14.0, ch: 4.6, d: 0.1, orqa: -1.9, qoplangan: true, chekka: BAN, ramka: 'hoshiya-tor', mat: BAN } : { en: 9.4, h: 12.4, r: 3.1, yelka: 6.6, uch: 10.0, ch: 3.6, mat: BAN }) });
  // minoracha yonidagi past bo'lak (suratda chap chetda): 5,3 m, panjarali ravoqli deraza, tagida eshik
  function garb() {
    const H = 5.3, x1 = -XM - 0.05, z0 = 20.3, W = new Yuz(Y, xc, zf, 0), m = 0.75; yonDevor(W, x1 - xc, H, { mat: YON, e1, past, oyna: [] }); yonDevor(new Yuz(Y, xc, z0, -PI / 2), zf - z0, H, { mat: YON, e1, past, oyna: [] }); Y.yotiq('gisht-eski', xc, z0, x1, zf, H - 0.05); new Yuz(Y, xc, z0, 0).tort('gisht', 0, H - 0.1, x1 - xc, TP, 0); new Yuz(Y, x1, z0, -PI / 2).tort('gisht', 0, H - 0.1, zf - z0, TP, 0);
    if (!yen) { W.ramka('gisht', m - 0.62, 0, m + 0.62, 4.15, 0.12, 0.14, 0.0, 0.1, { tag: 0 }); W.tort('gisht', m - 0.5, 0, m + 0.5, 4.03, 0.09); W.tort('eshik', m - 0.42, 0, m + 0.42, 1.75, 0.11, { sig: true }); W.kop('panjara', yol(m, 0.42, 2.1, 3.3, 3.85, 6), [], 0.11, { u0: m, v0: 2.1 }); }
  }
  // gumbaz xonasi va masjid peshtog'ining orqa tanasi
  Y.quti('gisht', -43.0, past, -12.3, -28.2, 13.95, 5.5, { tepa: 'gisht-eski' }); Y.quti('gisht', -29.5, T, -10.0, -26.15, 16.75, 3.2, { tepa: 'gisht-eski' });
}

// To'qnashuv izi (xarita koordinatasi). Mashina ravoq ichiga ham kirmaydi: old chiziq yopiq
function iz(f) {
  const q = (a, z0, b, z1) => [[a, z0], [b, z0], [b, z1], [a, z1]].map(p => f.toMap(p[0] + X0, p[1])), d = (x, z, r) => [...f.toMap(x + X0, z), r];
  return { iz: [q(-PW - 0.25, 26.8, PW + 0.25, ZP + 0.26), q(PW, 26.8, XM, ZW + 0.12), q(-XM, 26.8, -PW, ZW + 0.12), q(-41, -36.6, 34.9, 26.85), q(-43.1, -12.4, -41, 5.6)], doira: [d(XM, ZM, 1.98), d(-XM, ZM, 1.98)] };
}