// Sherdor. Reja xaritadan (sites.F.sherdor), balandlik va bo'linishlar to'g'ridan olingan suratdan kamera bilan birga hisoblangan (masshtab: minoralar tashqi chetidan 60,3 m; suratga xatosi 3 piksel).
// Peshtoqning eni suratdan 33 m (xaritadagi chizmada 29,2): surat olindi. Rekonstruksiya: ravoq chuqurligi (7,2 m), hovli, tomning orqa qismi, devorlarning qalinligi, orqa burchaklar.
import { yol, yopiq, teshik, tort4, rasm, lavha, tokcha, arqon, ustun, muqarnas, minora, gumbazQovurga, qubba, yarimGumbaz, etak, ravoqBurchak, bolak, belbog, Yuz } from './shakl-qism.js';
import { timpanChegara, PESHTOQ } from './shakl-ravoq.js';
import { yonDevor, hovli, ichkari } from './shakl-tana.js';

const X0 = 0.1, ZP = 35.65, ZW = 32.83, ZB = 28.45, HM = 2.69, POL = 0.45, TOM = 13.4, HT = 30.83, PW = 16.68;

export function sherdor(Y, f, { supa = 0 } = {}) {
  const yen = Y.yengil, F = { ...f, cx: f.cx + X0 * f.rx, cy: f.cy + X0 * f.ry }, KUFIY = Y.bor('hoshiya-kufiy', 'hoshiya-keng'), YULDUZ = Y.bor('hoshiya-yulduz', 'hoshiya-tor'), BM = Y.bor('bannai-minora', 'bannai-sherdor'), OCH = Y.bor('hoshiya-kufiy-och', 'hoshiya-kufiy', 'hoshiya-keng'); Y.joy(F, supa);
  const past = -supa - 0.3; peshtoq(Y, yen, KUFIY, YULDUZ); Y.ich = ichkari(ZP, ZB, POL, 8.07, 21.85); ravoqIchi(Y, yen, YULDUZ); Y.ich = null; for (const t of [-1, 1]) qanot(Y, yen, t);
  for (const t of [-1, 1]) {
    // Old minora: marmar poy, girihli keng tasma, tana, tepasida yana girih va koshin tasmalar, muqarnas qalpoq. Tashqariga 0,7 m og'gan (suratdan).
    const r = y => 1.98 - 0.57 * Math.max(0, y - HM) / 25.6, og = y => [t * 0.7 * Math.max(0, y - HM) / 25.6, 0];
    minora(Y, t * 28.05, 32.6, { r, og, rEtak: 2.06, etak: HM, past: -supa, n: 40, qalpoq: { y0: 28.05, y1: 30.05, r1: 2.12, qator: 5, N: 20 }, K: [['hoshiya-tor', HM, 2.95, 0.5, 0.05], [OCH, 2.95, 5.0], ['hoshiya-tor', 5.0, 5.3, 0.5, 0.05], [BM, 5.3, 23.6], ['hoshiya-tor', 23.6, 23.85, 0.5, 0.05], [OCH, 23.85, 25.7, 1.6], ['hoshiya-tor', 25.7, 25.95, 0.5, 0.05], ['hoshiya-keng', 25.95, 26.9, 1.6], ['gisht', 26.9, 27.35, 2], ['boyin-sherdor', 27.35, 28.05]] });
    // Gumbaz: baland bo'yin (girihli g'isht, tepasida ko'k tasma), qovurg'alar tagida muqarnas
    const gx = t * 21.2, gz = 23.4; const RB = 3.98, bel = (mat, a, b, chiq = 0) => belbog(Y, mat, gx, gz, a, b, RB, { chiq, n: 48 }); Y.ich = () => [0.25, 0]; Y.aylana('gisht', gx, gz, [[TOM - 0.1, RB], [14.35, RB]], { n: yen ? 20 : 48 }); bel('hoshiya-romb', 14.35, 14.9); bel(OCH, 14.9, 17.0); bel('hoshiya-romb', 17.0, 17.5); bel(Y.bor('belbog-oq', 'hoshiya-keng'), 17.5, 18.1, 0.02); bel(Y.bor('boyin-sherdor', 'muqarnas-koshin'), 18.1, 19.15);
    Y.aylana('gisht', gx, gz, [[19.1, RB - 0.01], [20.0, RB - 0.01]], { n: yen ? 20 : 48 }); gumbazQovurga(Y, gx, gz, 19.97, 7.6, 4.44, RB, { N: 28, chuq: 0.28, tirgak: Y.bor('muqarnas-koshin', 'muqarnas') }); qubba(Y, gx, gz, 27.48, 1.05); Y.ich = null;      // qovurg'alar tagi ichkariga qayriladi, uchida to'q tishlar (S43)
  }
  tana(Y, yen, past);
  return iz(f);
}

// ---------- peshtoqning old yuzi ----------
function peshtoq(Y, yen, KUFIY, YULDUZ) {
  const P = new Yuz(Y, 0, ZP), p = PESHTOQ.sherdor, t = p.timpan, L = [[11.61, 3.46, 14.92, 10.25, { ic: 'lavha-1' }], [11.61, 11.02, 14.92, 17.83, { ic: 'lavha-2' }], [11.61, 18.57, 14.92, 25.48, { ic: Y.bor('lavha-5', 'lavha-1'), darcha: [0.75, 0.95, 0.16] }], [11.61, 26.24, 14.92, 29.88, { ic: 'lavha-3', rav: false }]];
  const LL = L.flatMap(q => [q, [-q[2], q[1], -q[0], q[3], q[4]]]);
  // asosiy maydon (П shaklida) va sakkiz lavha
  const ROM = Y.bor('hoshiya-romb', 'bannai-sherdor'); for (const s of [-1, 1]) { const b = (a, c, h0, h1) => bolak(P, ROM, s > 0 ? a : -c, h0, s > 0 ? c : -a, h1, 0); b(10.69, 11.61, HM, 30.5); b(14.92, 15.95, HM, 30.5); for (const [h0, h1] of [[HM, 3.46], [10.25, 11.02], [17.83, 18.57], [25.48, 26.24], [29.88, 30.5]]) b(11.61, 14.92, h0, h1); } bolak(P, ROM, -10.69, 29.84, 10.69, 30.5, 0); for (const q of LL) lavha(P, q[0], q[1], q[2], q[3], { g: 0.19, ch: 0.16, n: 10, ...q[4] });
  // kufiy o'rnidagi keng girih hoshiya: ikki yonida g'isht chiziq, tubida kichik lavha
  const pi = (x, tepa, past) => [[-x, past], [-x, tepa], [x, tepa], [x, past]], K0 = 5.62; const T = (mat, a, ta, b, tb, past, d, o) => P.tasma(mat, pi(a, ta, past), pi(b, tb, past), d, { w: b - a, ...o });
  T('gisht', 10.65, 29.82, 10.69, 29.84, HM, 0.03); P.ramka(KUFIY, -10.65, K0, 10.65, 29.82, 1.22, -0.09, -0.09, -0.09, { tag: 0 }); T('gisht', 9.36, 28.55, 9.43, 28.6, HM, 0.0);
  P.chet('gisht', pi(10.69, 29.84, HM), 0.03, 0); P.chet('gisht', pi(10.65, 29.82, HM).reverse(), 0.03, -0.09); P.chet('gisht', pi(9.43, 28.6, HM), 0, -0.09);
  for (const s of [-1, 1]) { const a = s > 0 ? 9.43 : -10.65, b = a + 1.22; P.tort('lavha-4', a + 0.08, HM + 0.1, b - 0.08, K0 - 0.12, -0.07, { sig: true }); P.tort('gisht', a, HM, b, K0, -0.1); P.tort('gisht', a, K0 - 0.12, b, K0, -0.02); }
  // g'isht chekka, gulli tor hoshiya (ramka), bo'sh g'isht lavha, uning tagidagi hoshiya
  T('gisht', 9.09, 28.37, 9.36, 28.55, HM, -0.05); P.chet('gisht', pi(9.36, 28.55, HM).reverse(), 0, -0.05); P.chet('gisht', pi(9.09, 28.37, HM).reverse(), -0.05, -0.2); T('hoshiya-tor', 8.73, 28.0, 9.09, 28.37, 13.7, -0.155, { w: 0.5, ku: 1.39 }); P.chet('gisht', pi(8.73, 28.0, 13.7).reverse(), -0.155, -0.24);
  P.tort('gisht', -8.73, t.tepa, 8.73, 28.0, -0.2); P.chet('gisht', [[8.73, t.tepa], [-8.73, t.tepa]], -0.2, -0.24);
  // timpan: ikki yarmi ko'zgu; pastki cheti gulli tasmaning tagiga 12 sm kiradi
  const C = timpanChegara('sherdor', yen ? 12 : 26).map(q => [q[0] - t.en, q[1] + t.past - 0.12]); P.kop('timpan-sherdor', [...C, [0, t.tepa], [-t.en, t.tepa]], [], -0.24, { u0: -t.en, v0: t.past }); P.kop('timpan-sherdor', [...C.map(q => [-q[0], q[1]]), [0, t.tepa], [t.en, t.tepa]], [], -0.24, { u0: t.en, v0: t.past, koz: true });
  // ravoq bo'ylab: gulli tasma, yulduzli tasma, burama arqon
  const n = yen ? 10 : 26, A = d => yol(0, p.en, HM, p.yelka, p.uch, n, d), ic = A(0.5), or = A(1.02), ta = A(1.52); P.tasma('hoshiya-tor', or.slice(1, -1), ta.slice(1, -1), -0.19, { w: 0.5 }); if (!yen) P.chet('gisht', ta.slice(1, -1), -0.19, -0.24);
  P.tasma(YULDUZ, ic, or, -0.13, { w: 0.5 }); if (!yen) P.chet('gisht', or, -0.13, -0.19); P.tort('gisht', -9.12, HM, -9.05, 13.8, -0.12); P.tort('gisht', 9.05, HM, 9.12, 13.8, -0.12);
  arqon(P, yol(0, p.en, 3.5, p.yelka, p.uch, 26, 0.24), { r: 0.35, d: -0.1, ip: 6, qadam: 1.9 });
  for (const s of [-1, 1]) { ravoqBurchak(Y, s, p.en, ZP, { H: HM, kur: [8.74, 0.3, POL + 0.4] }); Y.aylana('izora', s * 8.31, ZP - 0.1, [[0.8, 0.34], [0.95, 0.34], [1.0, 0.25], [1.08, 0.25], [1.38, 0.36], [1.62, 0.34], [1.82, 0.24], [2.0, 0.3], [2.5, 0.31], [3.1, 0.28], [3.5, 0.29]], { n: yen ? 8 : 18, en: 2 }); P.tort('gisht', s > 0 ? p.en : -p.en - 0.52, HM, s > 0 ? p.en + 0.52 : -p.en, p.yelka, -0.135); }
  // marmar etak, burchak ustunlari, tepa jiyagi
  for (const s of [-1, 1]) {
    const e = new Yuz(Y, 0, ZP); etak(e, s > 0 ? 8.43 : -15.9, s > 0 ? 15.9 : -8.43, HM, { chap: s < 0, ong: s > 0 }); P.chet('gisht', s > 0 ? [[15.95, 30.5], [15.95, HM]] : [[-15.95, HM], [-15.95, 30.5]], 0, -0.4);
    const cx = s * (PW - 0.47), cz = ZP - 0.45; Y.aylana('izora', cx, cz, [[0, 0.78], [0.45, 0.78], [0.5, 0.6], [HM - 0.05, 0.6], [HM, 0.47]], { n: yen ? 10 : 24, en: 2 }); ustun(Y, cx, cz, HM, 30.5, 0.47, { tomon: s, n: 22 });
    // peshtoqning yoni: old bo'lagi va orqadagi ingichkarog'i
    const yon = new Yuz(Y, s * (PW - 0.32), s > 0 ? ZP - 0.7 : ZW - 0.9, s * Math.PI / 2), w = ZP - 0.7 - (ZW - 0.9); yon.tort('bannai-sherdor', 0, HM, w, 30.5, 0); yon.tort('gisht', 0, HM, 0.22, 30.5, 0.03); yon.tort('gisht', w - 0.22, HM, w, 30.5, 0.03); etak(yon, 0, w, HM, { chap: s < 0, ong: s > 0 });
  }
  Y.quti('gisht', -PW, 30.5, ZW - 0.95, PW, HT, ZP + 0.05, { tepa: 'gisht-eski' }); Y.yotiq('gisht', -PW, ZW - 0.95, PW, ZP + 0.05, 30.5, true);
  new Yuz(Y, PW - 0.32, ZW - 0.9, Math.PI).tort('gisht-eski', 0, TOM, 2 * PW - 0.64, 30.5, 0);
  // orqa bo'lagi (tom ustida ko'rinadi): torroq va pastroq, orqasida to'qqiz tokchali ayvoncha (hovlidan olingan suratdan)
  const Q = 15.4, zo = 26.0, ht = 29.35; for (const s of [-1, 1]) new Yuz(Y, s * Q, s > 0 ? ZW - 0.9 : zo, s * Math.PI / 2).tort('bannai-sherdor', 0, TOM, ZW - 0.9 - zo, ht, 0); Y.yotiq('gisht-eski', -Q, zo, Q, ZW - 0.9, ht);
  const O = new Yuz(Y, Q, zo, Math.PI), M = yen ? [] : Array.from({ length: 9 }, (_, i) => [3.4 + i * 3, 1.05, 25.6, 26.6, 27.8]); O.kop('gisht', tort4(0, TOM, 2 * Q, ht), M.map(q => yol(q[0], q[1], q[2], q[3], q[4], 5)), 0); for (const q of M) tokcha(O, q[0], q[1], q[2], q[3], q[4], 1.4, { n: 5, hosh: 0, orqa: 'gisht-eski' });
}

// ---------- ravoq ichi ----------
function ravoqIchi(Y, yen, YULDUZ) {
  const p = PESHTOQ.sherdor, n = yen ? 9 : 26, P = new Yuz(Y, 0, ZP), I = yol(0, p.en, p.yelka, p.yelka, p.uch, n).slice(1, -1), c = ZP - ZB; let l = 0; for (let i = 1; i < I.length; i++) l += Math.hypot(I[i][0] - I[i - 1][0], I[i][1] - I[i - 1][1]);
  P.chet('ravoq-ichi', [...I].reverse(), -0.12, -c, { silliq: true, u0: -l / 2 });
  for (const s of [-1, 1]) {      // yon devor: marmar etak, g'isht va gulli ramka, ichida yirik girih
    const w = c - 0.12, W = new Yuz(Y, s * p.en, s > 0 ? ZB : ZP - 0.12, -s * Math.PI / 2); W.tort('gisht', 0, HM - 0.06, w, p.yelka, 0); if (!yen) W.ramka('hoshiya-tor', 0.3, 3.0, w - 0.3, 13.0, 0.5, 0.03, 0); W.tort(Y.bor('ravoq-yon', 'lavha-2'), yen ? 0.4 : 0.95, yen ? 3.0 : 3.65, w - (yen ? 0.4 : 0.95), yen ? 13 : 12.35, 0.02, { sig: true }); etak(W, s > 0 ? 0 : 0.22, s > 0 ? w - 0.22 : w, HM, { d: 0.08, poy: 0.2, ph: 0.4, h0: POL, chap: false, ong: false });
  }
  const B = new Yuz(Y, 0, ZB); // orqa devor: tepada yirik girihli yarim oy, ko'k tasma, ikki qavat tokcha, o'rtada muqarnasli eshik
  const LY = yol(0, p.en - 0.32, 13.34, p.yelka, p.uch - 0.36, n), LT = yol(0, p.en - 0.32, 13.34, p.yelka, p.uch - 0.36, n, 0.36); B.tasma('gisht', LY, LT, 0.05); B.chet('gisht', [...LY].reverse(), 0.05, 0, { silliq: true }); B.kop('ravoq-ichi', LY, [], 0, { u0: 0, v0: 13.34 });
  B.tort('gisht', -p.en, 11.2, p.en, 13.34, 0); B.ramka('hoshiya-tor', -7.75, 11.3, 7.75, 13.2, 0.25, 0.05, 0, 0); bolak(B, Y.bor('belbog-oq', 'hoshiya-keng'), -7.5, 11.45, 7.5, 13.05, 0.025);
  const N = [], tk = []; for (const s of [-1, 1]) { N.push([s * 3.7 - 0.55, 7.55, s * 3.7 + 0.55, 10.9, { ic: 'lavha-4' }], [s * 3.7 - 0.55, 2.8, s * 3.7 + 0.55, 6.15, { ic: 'lavha-4' }], [s * 3.7 - 0.55, 6.5, s * 3.7 + 0.55, 7.2, { ic: 'hoshiya-keng', rav: false }]); tk.push([s * 6.2, 1.26, 6.95, 9.05, 10.45, 1.15, { darcha: [0.62, 0.8, 1.35], eshik: [0.6, 1.0, 0] }], [s * 6.2, 1.26, POL, 4.4, 5.8, 1.3, { eshik: [1.9, 3.0] }]); }
  const me = 2.22, my = 6.3, mu = 8.45, kn = yen ? 7 : 14, KO = yol(0, me, POL, my, mu, kn), ram = [[-7.62, 6.65, -4.78, 10.95], [4.78, 6.65, 7.62, 10.95], [-7.62, POL, -4.78, 6.3], [4.78, POL, 7.62, 6.3]];
  B.kop(Y.bor('bannai-siyrak', 'bannai-sherdor'), tort4(-p.en, POL, p.en, 11.2), [...teshik(N), ...teshik(ram), tort4(-2.85, POL, 2.85, 10.95)], 0); for (const q of N) lavha(B, q[0], q[1], q[2], q[3], { g: 0.12, ch: 0.09, n: 6, ...q[4] });
  tk.forEach((q, i) => { const r = [q[0] - 1.42, i % 2 ? POL : 6.65, q[0] + 1.42, i % 2 ? 6.3 : 10.95]; B.kop('hoshiya-keng', tort4(r[0] + 0.1, r[1], r[2] - 0.1, r[3] - 0.1), [yol(q[0], q[1], q[2], q[3], q[4], 8)], -0.04, { u0: q[0], v0: r[3] }); B.ramka('gisht', r[0], r[1], r[2], r[3], 0.1, 0.05, 0, -0.04, { tag: i % 2 ? 0 : 0.1 }); tokcha(B, q[0], q[1], q[2], q[3], q[4], q[5], { d: -0.04, n: 8, hosh: 0.1, ...q[6] }); });
  // o'rta eshik: tosh ravoq, ko'k timpan, tepasida tasma, ichi yarim doira muqarnas, orqasida panjarali eshik
  B.ramka('gisht', -2.85, POL, 2.85, 10.95, 0.16, 0.06, 0, -0.06, { tag: 0 }); bolak(B, Y.bor('belbog-oq', 'hoshiya-keng'), -2.6, 9.95, 2.6, 10.7, -0.03); B.kop('hoshiya-keng', tort4(-2.69, POL, 2.69, 10.79), [yol(0, me, POL, my, mu, kn, 0.3)], -0.06, { u0: 0, v0: 10.79 }); const KT = yol(0, me, POL, my, mu, kn, 0.36); B.tasma('izora', KO, KT, 0.06); B.chet('izora', KT, 0.06, -0.06, { silliq: true }); B.chet('izora', [...KO].reverse(), 0.06, -0.45, { silliq: true });
  const dc = 1.85; yarimGumbaz(B, 0, me, my, mu, -0.45, dc, { qator: 7, N: 13 }); B.tur('ravoq-ichi', 1, yen ? 6 : 18, (i, j) => { const a = Math.PI * j / (yen ? 6 : 18); return [me * Math.cos(a), POL + (my - POL) * i, -0.45 - dc * Math.sin(a), a * 2, (my - POL) * i]; }, { ag: true });
  B.ramka('eshik', -1.2, POL, 1.2, 4.05, 0.13, -0.45 - dc + 0.42, -0.45 - dc - 0.1, -0.45 - dc + 0.3, { tag: 0 }); B.tort('panjara', -1.07, POL, 1.07, 3.92, -0.45 - dc + 0.34); B.tort('gisht', -1.07, POL, 1.07, 3.92, -0.45 - dc + 0.1);
  Y.yotiq('izora', -p.en, ZB, p.en, ZP, POL); Y.yotiq('izora', -me, ZB - 0.45 - dc, me, ZB, POL); P.tort('izora', -p.en, 0, p.en, POL, 0);
}

// ---------- qanot (peshtoq bilan minora orasi): tekis naqshli devor, ikki qator lavha, bitta darcha va past eshik ----------
function qanot(Y, yen, s) {
  const W = new Yuz(Y, 0, ZW), a = 16.4, b = 28.0, q = (x0, x1) => (s > 0 ? [x0, x1] : [-x1, -x0]), H0 = 3.1, L = [];
  const qo = (x0, h0, x1, h1, o) => { const [u, v] = q(x0, x1); L.push([u, h0, v, h1, o]); }; qo(17.35, 11.85, 18.3, 12.86, { ic: 'hoshiya-keng', rav: false }); qo(17.35, 7.82, 18.3, 11.6, { ic: 'lavha-4', rav: false }); qo(17.35, 6.55, 18.3, 7.46, { ic: 'hoshiya-keng', rav: false }); qo(17.35, H0, 18.3, 6.3, { ic: 'lavha-4', rav: false });
  qo(18.65, 7.82, 21.35, 12.86, { ic: 'lavha-2', darcha: [0.5, 0.75, 0.52] }); for (const [x0, x1] of [[21.7, 23.5], [23.9, 25.7]]) { qo(x0, 7.82, x1, 12.86, { ic: 'lavha-4' }); qo(x0, H0, x1, 7.46, { ic: 'lavha-4' }); }
  const m = s * 20.0, E = [m - 1.35, HM, m + 1.35, 7.46]; for (const [x0, x1] of [[a, 17.35], [26.06, b]]) { const [u, v] = q(x0, x1); W.tort('gisht', u, HM, v, 13.25); } for (const l of L) lavha(W, l[0], l[1], l[2], l[3], { g: 0.11, ch: 0.11, n: 7, fon: Y.bor('bannai-siyrak', 'hoshiya-keng'), ...l[4] });
  // lavhalar orasidagi tor tasmalar to'ri (S30): X naqshli bo'laklar, kesishgan joyida tugun
  const IKS = Y.bor('hoshiya-iks', 'hoshiya-romb'), [ie, it] = Y.naqsh.olcham(Y.almash[IKS] || IKS), ORA = [[18.3, 18.65], [21.35, 21.7], [23.5, 23.9], [25.7, 26.06]], USTUN = [[17.35, 18.3], [18.65, 21.35], [21.7, 23.5], [23.9, 25.7]], QATOR = [[HM, H0], [7.46, 7.82], [12.86, 13.25]]; const tasm = (x0, h0, x1, h1) => { const [u, v] = q(x0, x1); bolak(W, IKS, u, h0, v, h1, 0, true); };
  QATOR.forEach(([h0, h1], i) => { USTUN.forEach(([x0, x1], j) => { if (i || j !== 1) tasm(x0, h0, x1, h1); }); for (const [x0, x1] of ORA) { const [u, v] = q(x0, x1), k = it / (h1 - h0); W.tort(IKS, u, h0, v, h1, 0, { u0: (u + v) / 2 - ie / k / 2, v0: h0, ku: k, kv: k }); if (i) tasm(x0, QATOR[i - 1][1], x1, h0); } }); tasm(17.35, 11.6, 18.3, 11.85); tasm(17.35, 6.3, 18.3, 6.55);
  // eshik ustidagi ravoqli chuqurcha: ichida panjarali darcha
  W.kop('hoshiya-keng', tort4(E[0] + 0.1, HM, E[2] - 0.1, E[3] - 0.1), [yol(m, 1.02, HM, 5.65, 6.8, 9)], -0.05, { u0: m, v0: E[3] }); W.ramka('gisht', E[0], HM, E[2], E[3], 0.1, 0.05, 0, -0.05, { tag: 0 }); tokcha(W, m, 1.02, HM, 5.65, 6.8, 0.85, { d: -0.05, n: 9, hosh: 0.12, orqa: 'gisht', ravoqDarcha: [0.6, 1.0 + HM, 5.35, 6.1] });
  // marmar etak, unda past eshik
  const [e0, e1] = q(16.75, 25.95), d0 = m - 0.72, d1 = m + 0.72; if (yen) W.tort('izora', e0, 0, e1, HM, 0.1); else { etak(W, e0, d0 - 0.18, HM, { ong: false, chap: false }); etak(W, d1 + 0.18, e1, HM, { ong: false, chap: false }); W.tort('izora', d0 - 0.18, 2.02, d1 + 0.18, HM - 0.05, 0.1); W.tasma('izora', [[d0 - 0.18, HM - 0.05], [d1 + 0.18, HM - 0.05]], [[d0 - 0.18, HM], [d1 + 0.18, HM]], [0.1, 0]); W.chet('izora', [[d0, 2.02], [d0, 0]].reverse().concat([]), 0.1, -0.3); W.tort('izora', d0 - 0.18, 0, d0, 2.02, 0.1); W.tort('izora', d1, 0, d1 + 0.18, 2.02, 0.1); W.chet('izora', [[d1, 0], [d1, 2.02], [d0, 2.02], [d0, 0]], 0.1, -0.35); }
  rasm(W, 'eshik', d0, 0, d1, 2.02, yen ? 0.12 : -0.3);
  // tepa jiyagi va tomning old cheti
  const [c0, c1] = q(16.3, 28.0); W.tort('gisht', c0, 13.25, c1, 13.82, 0.07); W.chet('gisht', [[c1, 13.25], [c0, 13.25]], 0.07, 0); Y.yotiq('gisht-eski', c0, ZW - 0.45, c1, ZW + 0.07, 13.82); new Yuz(Y, c1, ZW - 0.45, Math.PI).tort('gisht', 0, TOM, c1 - c0, 13.82, 0);
}

// ---------- yon va orqa devorlar, tom, hovli, orqa burchak minoralari ----------
function tana(Y, yen, past) {
  const A = 29.05, zo = -34.4, H = 13.0, e1 = 1.45, HK = { x0: -19.4, x1: 19.4, z0: -23.5, z1: 14.3 };
  // janubiy devor (S35, konturi xaritadan): minora yonidagi 7,6 m bo'lak balandroq va alohida hoshiyali, unda ustma-ust ikki ravoqli darcha; keyin past devor, ikki qator mayda panjara va suv novlari. Rekonstruksiya: shimoliy devor (ko'zgusi) va 31 m dan naridagi darchalar
  const uz = 31.2 - zo, b1 = 7.6, H1 = 13.82, KO = 'hoshiya-keng', Q1 = [[1.72, 9.75, 2.16, 10.38], [3.9, 9.5, 5.75, 12.75, KO], [3.75, 3.85, 5.65, 7.35, KO]], Q2 = [...[11.5, 15.6, 20.7, 25.6, 30.3, 35.2, 39.8, 44.6, 49.4, 54.2, 59].map((m, i) => [m - 0.41, i === 5 ? 9.2 : 7.0, m + 0.41, i === 5 ? 10.4 : 8.25]), ...[12.2, 15.4, 25.8, 30.5, 40.2, 44.9, 54.5, 59.3].map(m => [m - 0.42, 3.4, m + 0.42, 4.7])];
  for (const s of [1, -1]) {
    const W = s > 0 ? new Yuz(Y, A, 31.2, Math.PI / 2) : new Yuz(Y, -A, zo, -Math.PI / 2), kz = (L, w) => (s > 0 ? L : L.map(q => [w - q[2], q[1], w - q[0], q[3], q[4]]));
    yonDevor(W, uz, H, { e1, past, oyna: kz(Q2, uz), bosh: [s > 0 ? [0, b1] : [uz - b1, uz]], tarnov: [15, 19.5, 24.4, 29.2, 34, 38.8, 43.6, 48.4, 53.2, 58].map(q => (s > 0 ? q : uz - q)) });
    yonDevor(s > 0 ? W : W.surma(uz - b1), b1, H1, { e1, past, oyna: kz(Q1, b1) }); Y.quti('gisht', s > 0 ? A - 0.45 : -A - 0.06, H - 0.4, 31.2 - b1, s > 0 ? A + 0.06 : 0.45 - A, H1, 31.2, { yuz: s > 0 ? 'bct' : 'bot' });
  }
  yonDevor(new Yuz(Y, A, zo, Math.PI), 2 * A, H, { e1, past });
  for (const s of [-1, 1]) minora(Y, s * 28.9, -34.2, { r: () => 1.75, rEtak: 1.86, etak: e1 + 0.05, past, n: 28, K: [['hoshiya-tor', e1 + 0.05, e1 + 0.55, 0.5, 0.03], ['bannai-sherdor', e1 + 0.55, H - 0.4, 4], ['gisht', H - 0.4, H + 0.05, 2, 0.06]] }), Y.aylana('gisht-eski', s * 28.9, -34.2, [[H + 0.05, 1.81], [H + 0.3, 0.02]], { n: yen ? 12 : 28, en: 2 });
  // tom: hovli atrofida to'rt bo'lak
  const T = H - 0.02; const ai = A - 1.2; Y.yotiq('gisht-eski', -ai, HK.z1, ai, ZW - 0.4, TOM); Y.yotiq('gisht-eski', -A, HK.z1, -ai, ZW - 0.4, T); Y.yotiq('gisht-eski', ai, HK.z1, A, ZW - 0.4, T); Y.yotiq('gisht-eski', -A, zo, A, HK.z0, T); Y.yotiq('gisht-eski', -A, HK.z0, HK.x0, HK.z1, T); Y.yotiq('gisht-eski', HK.x1, HK.z0, A, HK.z1, T); new Yuz(Y, ai, HK.z1, Math.PI).tort('gisht', 0, T, 2 * ai, TOM, 0); for (const s of [-1, 1]) new Yuz(Y, s * ai, s > 0 ? ZW : HK.z1, s * Math.PI / 2).tort('gisht', 0, T, ZW - HK.z1, TOM, 0);
  hovli(Y, { x0: HK.x0, x1: HK.x1, z0: HK.z0, z1: HK.z1, T, mat: Y.bor('bannai-siyrak', 'hoshiya-keng') });      // ikki qavat hujra, har tomonda bittadan peshtoqcha
}

// To'qnashuv izi (xarita koordinatasi). Mashina ravoq ichiga ham kirmaydi: old chiziq yopiq
function iz(f) {
  const q = (a, z0, b, z1) => [[a, z0], [b, z0], [b, z1], [a, z1]].map(p => f.toMap(p[0] + X0, p[1])), d = (x, z, r) => [...f.toMap(x + X0, z), r];
  return { iz: [q(-PW - 0.25, ZB, PW + 0.25, ZP + 0.3), q(PW, ZB, 28, ZW + 0.3), q(-28, ZB, -PW, ZW + 0.3), q(-29.15, -34.5, 29.15, ZB)], doira: [d(28.05, 32.6, 2.35), d(-28.05, 32.6, 2.35), d(28.9, -34.2, 1.95), d(-28.9, -34.2, 1.95)] };
}
