// Ulug'bek. Reja xaritadan (sites.F.ulughbek), balandlik va bo'linishlar to'g'ridan olingan suratdan (Kamol Azzam, CC BY-SA 4.0) kamera bilan birga hisoblangan: masshtab minoralar o'qlari orasi 54,9 m, xatosi 2,3 piksel.
// Peshtoq 32,5 x 29,9 m chiqdi (xaritadagi chizmada eni 29,2; adabiyotdagi 34,7 m balandlik suratga to'g'ri kelmaydi): surat olindi. O'ng (shimoliy) minora 1,3 m, chapi 0,6 m ichkariga og'gan (ikki suratda ham).
// Rekonstruksiya: ravoq chuqurligi (7,2 m), gumbazlarning joyi, hovli, tom, yon peshtoqlar va orqa minoralar o'lchami (devorga nisbatan chamalangan).
import { yol, yopiq, teshik, tort4, rasm, lavha, tokcha, arqon, ustun, minora, yarimGumbaz, etak, ravoqBurchak, bolak, tikChet, Yuz } from './shakl-qism.js';
import { timpanChegara, PESHTOQ } from './shakl-ravoq.js';
import { yonDevor, peshtoqcha, hovli, pastGumbaz, ichkari } from './shakl-tana.js';

const ZP = 43.5, ZW = 40.75, ZB = 36.3, HM = 3.0, POL = 0.85, TOM = 14.85, HT = 29.9, PW = 16.24, SUP = 4.98, BAN = 'bannai-ulugbek';

export function ulugbek(Y, f, { supa = 0 } = {}) {
  const yen = Y.yengil; Y.joy(f, supa); peshtoq(Y, yen); Y.ich = ichkari(ZP, ZB, POL, 8.08, 23.9, 0.5); ravoqIchi(Y, yen); Y.ich = null; const KUF = Y.bor('hoshiya-kufiy-och', 'hoshiya-kufiy', BAN);
  for (const s of [-1, 1]) {
    qanot(Y, yen, s); const t = s > 0 ? -0.7 : 0.15, og = y => [-s * (s > 0 ? 1.27 : 0.58) * Math.max(0, y - 2.9) / 28, 0], r = y => 2.02 - 0.0172 * Math.max(0, y - 2.9);
    minora(Y, s * 27.45, 40.5, { r, og, rEtak: 2.14, etak: 2.9, past: -0.2, n: 40, qalpoq: { y0: 30.7 + t, y1: 32.7 + t, r1: s > 0 ? 2.12 : 2.33, qator: 5, N: 20, mat: Y.bor('muqarnas-koshin', 'muqarnas') }, K: [['hoshiya-tor', 2.9, 3.4, 0.5, 0.04], [KUF, 3.4, 5.3, KUF === BAN ? 4 : 1.6], ['hoshiya-tor', 5.3, 5.75, 0.5, 0.03], [Y.bor('minora-ulugbek', 'bannai-minora', BAN), 5.75, 26.1 + t], ['hoshiya-tor', 26.1 + t, 26.6 + t, 0.5, 0.03], [KUF, 26.6 + t, 28.4 + t, KUF === BAN ? 4 : 1.6], ['hoshiya-tor', 28.4 + t, 28.85 + t, 0.5, 0.03], ['hoshiya-keng', 28.85 + t, 29.65 + t, 1.6], ['hoshiya-tor', 29.65 + t, 29.9 + t, 0.5, 0.03], ['boyin-sherdor', 29.9 + t, 30.7 + t]] });
    if (!yen) Y.aylana('izora', s * 27.45, 40.5, [[-0.2, 2.42], [1.15, 2.42], [1.25, 2.2]], { n: 40, en: 2 }); pastGumbaz(Y, s * 20.8, 31.5, TOM, 3.45, 2.05, { boyin: 0.35 });
  }
  tana(Y, yen); return iz(f);
}

// ---------- peshtoqning old yuzi ----------
function peshtoq(Y, yen) {
  const P = new Yuz(Y, 0, ZP), p = PESHTOQ.ulugbek, t = p.timpan, ZAN = Y.bor('hoshiya-zanjir', BAN), KUF = Y.bor('hoshiya-toqima', 'hoshiya-kufiy-och', BAN), U1 = Y.bor('lavha-u1', 'lavha-5', 'lavha-1'), ARQ = Y.bor('arqon-koshin', 'hoshiya-tor'), TT = HT - 0.3, XS = PW - 0.26, XO = PW - 0.62, Y1 = ZP - 0.9, Y2 = ZP - 2.02, zo = ZB - 0.2;
  for (const s of [-1, 1]) {
    const q = (a, b) => (s > 0 ? [a, b] : [-b, -a]), B = (mat, a, b, h0, h1, dd = 0) => { const [x0, x1] = q(a, b); bolak(P, mat, x0, h0, x1, h1, dd); }, T = (mat, a, b, h0, h1, dd = 0, o = {}) => { const [x0, x1] = q(a, b); P.tort(mat, x0, h0, x1, h1, dd, o); };
    // lavhalar ustuni: uchta uchli lavha, atrofida zanjirli hoshiya
    B(ZAN, 10.43, 11.39, HM, 29.1); B(ZAN, 14.28, 15.42, HM, 29.1); for (const [a, b] of [[HM, 4.12], [11.37, 12.4], [19.78, 20.8], [28.2, 29.1]]) B(ZAN, 11.39, 14.28, a, b); T('gisht', 10.35, 10.43, HM, 29.1, 0.02); T('gisht', 10.35, 15.42, 29.1, TT);
    for (const [h0, h1, ic, darcha] of [[4.12, 11.37, U1], [12.4, 19.78, Y.bor('lavha-u2', 'lavha-2')], [20.8, 28.2, U1, [0.72, 0.95, 0.07]]]) { const [x0, x1] = q(11.39, 14.28); lavha(P, x0, h0, x1, h1, { ic, g: 0.12, bo: 0.03, ch: 0.12, n: 10, darcha }); }
    // sarg'ish yozuv o'rnidagi naqshli hoshiya: tagida kichik lavha, tepasi tekis g'isht
    T('gisht', 9.14, 10.35, HM, 3.1, -0.06); T(U1, 9.14, 10.35, 3.1, 4.9, -0.06, { sig: true }); B(KUF, 9.14, 10.35, 4.9, 28.2, -0.06); T('gisht', 9.14, 10.35, 28.2, TT, -0.06); tikChet(P, 'gisht', s * 10.35, HM, TT, 0.02, -0.06);
    T('gisht', 9.02, 9.14, HM, 28.75, -0.1); tikChet(P, 'gisht', s * 9.14, HM, TT, -0.06, -0.1);
  }
  P.tort('gisht', -9.14, 28.75, 9.14, TT, -0.1);
  // timpan: ko'k tor hoshiya ichida yulduzli girih, ikki yarmi ko'zgu
  const pi = (x, tepa, past) => [[-x, past], [-x, tepa], [x, tepa], [x, past]]; P.tasma('hoshiya-tor', pi(8.72, 28.45, 16.5), pi(9.02, 28.75, 16.5), -0.16, { w: 0.5 }); P.chet('gisht', pi(9.02, 28.75, 16.5).reverse(), -0.1, -0.16); P.chet('gisht', pi(8.72, 28.45, 17.4).reverse(), -0.16, -0.2);
  const C = timpanChegara('ulugbek', yen ? 12 : 26).map(q => [q[0] - t.en, q[1] + t.past - 0.1]); P.kop('timpan-ulugbek', [...C, [0, t.tepa], [-t.en, t.tepa]], [], -0.2, { u0: -t.en, v0: t.past }); P.kop('timpan-ulugbek', [...C.map(q => [-q[0], q[1]]), [0, t.tepa], [t.en, t.tepa]], [], -0.2, { u0: t.en, v0: t.past, koz: true });
  // ravoq bo'ylab: nuqtali g'isht tasma va sirli burama arqon, tagida ko'k tsilindr va marmar guldon
  const n = yen ? 10 : 26, A = d => yol(0, p.en, HM, p.yelka, p.uch, n, d), ic = A(0.44), ta = A(1.0); P.tasma('gisht', ic, ta, -0.12); if (!yen) P.chet('gisht', ta, -0.12, -0.2);
  arqon(P, yol(0, p.en, 4.3, p.yelka, p.uch, 26, 0.24), { r: 0.26, d: -0.15, mat: ARQ, yollar: ARQ === 'arqon-koshin' ? 4 : 0, ip: 8, qadam: 1.9 });
  for (const s of [-1, 1]) {
    const vx = s * 8.32, vz = ZP - 0.15; Y.aylana('izora', vx, vz, [[1.1, 0.36], [1.24, 0.36], [1.29, 0.27], [1.38, 0.27], [1.7, 0.37], [2.0, 0.35], [2.25, 0.25], [2.45, 0.31], [HM, 0.31]], { n: yen ? 8 : 18, en: 2 }); Y.aylana('hoshiya-keng', vx, vz, [[HM, 0.29], [4.32, 0.27]], { n: yen ? 8 : 18, en: 1.6 }); ravoqBurchak(Y, s, p.en, ZP, { old: 0.12, poy: 0.16, kes: 0.5, H: HM, kur: [8.84, 0.38, POL + 0.3, -0.2], karniz: [0.07, 0.05] }); P.tort('gisht', s > 0 ? p.en : -p.en - 0.46, HM, s > 0 ? p.en + 0.46 : -p.en, p.yelka, -0.125); new Yuz(Y, s * (p.en - 0.16), s > 0 ? ZP - 1.32 : ZP - 0.38, -s * Math.PI / 2).tort('izora', 0, -0.1, 0.94, POL, 0);
    // marmar etak, burchak ustunlari
    const e = new Yuz(Y, 0, ZP), o = { d: 0.12, poy: 0.36, ph: 0.85, h0: -0.2, karniz: 0.07 }; etak(e, s > 0 ? 8.5 : -15.35, s > 0 ? 15.35 : -8.5, HM, { ...o, chap: s < 0, ong: s > 0 }); P.chet('gisht', s > 0 ? [[15.42, TT], [15.42, HM]] : [[-15.42, HM], [-15.42, TT]], 0, -0.5);
    const cx = s * (PW - 0.55), cz = ZP - 0.46; Y.aylana('izora', cx, cz, [[-0.2, 0.98], [0.66, 0.98], [0.74, 0.74], [2.52, 0.72], [2.62, 0.62], [HM, 0.56]], { n: yen ? 8 : 24, en: 2 }); ustun(Y, cx, cz, HM, HT - 0.14, 0.55, { mat: BAN, tomon: s, n: 24 }); Y.aylana('gisht', cx, cz, [[HT - 0.14, 0.55], [HT - 0.14, 0.58], [HT, 0.58]], { n: yen ? 8 : 24 }); Y.doira('gisht', cx, cz, HT, 0.58, yen ? 8 : 24);
    // peshtoqning yoni (U62 va U30 suratlari, kamerasi hisoblab topilgan): ustun yonida oldga bo'rtgan romb zanjirli tasma, orqa bo'lagi undan 0,36 m ichkarida va 0,3 m past. Tepasi uzluksiz, osilgan karniz yo'q
    const L = Y1 - Y2, T = new Yuz(Y, s * XS, s > 0 ? Y1 : Y2, s * Math.PI / 2), f = (a, b) => (s > 0 ? [a, b] : [L - b, L - a]), tk = (mat, a, b, h0, h1) => { const [u, v] = f(a, b); T.tort(mat, u, h0, v, h1, 0); }; tk('gisht', 0, 0.16, HM, HT); tk('gisht', 0.98, L, HM, HT); { const [u, v] = f(0.16, 0.98); bolak(T, Y.bor('hoshiya-rombcha', 'hoshiya-romb', BAN), u, HM, v, HT - 0.35, 0); T.tort('gisht', u, HT - 0.35, v, HT, 0); }
    T.chet('gisht', s > 0 ? [[L, HT], [L, HM]] : [[0, HM], [0, HT]], 0, XO - XS); etak(T, 0, L, HM, { ...o, chap: s < 0, ong: s > 0 });
    const R = new Yuz(Y, s * XO, s > 0 ? Y2 : zo, s * Math.PI / 2), w = Y2 - zo, k = Y2 - ZW; R.tort(BAN, 0, HM, w, HT - 1.2, 0); R.tort(Y.bor('hoshiya-toqima', 'gisht'), 0, HT - 1.2, w, HT - 0.72, 0, { v0: HT - 1.2, kv: 2.5, ku: 2.5 }); R.tort('gisht', 0, HT - 0.72, w, HT - 0.3, 0.04); R.chet('gisht', [[w, HT - 0.72], [0, HT - 0.72]], 0.04, 0); etak(R, s > 0 ? 0 : w - k, s > 0 ? k : w, HM, { ...o, chap: false, ong: false });
  }
  P.tort('gisht', -15.42, TT, 15.42, HT, 0.04); P.chet('gisht', [[15.42, TT], [-15.42, TT]], 0.04, -0.6); Y.yotiq('gisht-eski', -XS, Y2, XS, ZP + 0.04, HT); Y.yotiq('gisht-eski', -XO, zo, XO, Y2, HT - 0.3); new Yuz(Y, XS, Y2, Math.PI).tort('gisht', 0, HT - 0.3, 2 * XS, HT, 0);
  // orqa yuzi (hovlidan ko'rinadi), ravoqning tomi shu ichida
  const O = new Yuz(Y, XO, zo, Math.PI); O.tort(BAN, 0, TOM, 2 * XO, HT - 0.72, 0); O.tort('gisht', 0, HT - 0.72, 2 * XO, HT - 0.3, 0.04); O.chet('gisht', [[2 * XO, HT - 0.72], [0, HT - 0.72]], 0.04, 0);
}

// ---------- ravoq ichi ----------
function ravoqIchi(Y, yen) {
  const RAV = Y.bor('ravoq-ulugbek', 'ravoq-ichi'), BEL = Y.bor('belbog-oq', 'hoshiya-keng'), SIY = Y.bor('bannai-siyrak', BAN), U1 = Y.bor('lavha-u1', 'lavha-4'), p = PESHTOQ.ulugbek, n = yen ? 9 : 26, P = new Yuz(Y, 0, ZP), I = yol(0, p.en, p.yelka, p.yelka, p.uch, n).slice(1, -1), c = ZP - ZB; let l = 0; for (let i = 1; i < I.length; i++) l += Math.hypot(I[i][0] - I[i - 1][0], I[i][1] - I[i - 1][1]);
  P.chet(RAV, [...I].reverse(), -0.12, -c, { silliq: true, u0: -l / 2 });
  for (const s of [-1, 1]) {      // yon devor: marmar etak, ramka ichida yirik girih, ustida ko'k tasma (orqa devorniki bilan bir chiziqda)
    const w = c - 0.12, W = new Yuz(Y, s * p.en, s > 0 ? ZB : ZP - 0.12, -s * Math.PI / 2); W.tort('gisht', 0, HM - 0.06, w, 12.3, 0); bolak(W, BEL, 0, 12.3, w, 13.95, 0); W.tort(RAV, 0, 13.95, w, p.yelka, 0, { v0: 13.95 }); if (!yen) { W.ramka('gisht', 0, 12.3, w, 13.95, 0.12, 0.06, 0, 0); W.ramka('hoshiya-tor', 0.35, 3.5, w - 0.35, 12.0, 0.5, 0.04, 0); }
    W.tort(Y.bor('ravoq-yon', 'lavha-2'), yen ? 0.4 : 0.98, yen ? 3.5 : 4.12, w - (yen ? 0.4 : 0.98), yen ? 12 : 11.38, 0.03, { sig: true }); etak(W, s > 0 ? 0 : 0.26, s > 0 ? w - 0.26 : w, HM, { d: 0.08, poy: 0.16, ph: 0.3, h0: POL, chap: false, ong: false, karniz: 0.05 });
  }
  const B = new Yuz(Y, 0, ZB); // orqa devor: girihli yarim oy, ko'k tasma, ikki qavat tokcha, o'rtada tosh ravoqli eshik
  const LY = yol(0, p.en - 0.4, 13.95, p.yelka, p.uch - 0.5, n), LT = yol(0, p.en - 0.4, 13.95, p.yelka, p.uch - 0.5, n, 0.44); B.tasma('gisht', LY, LT, 0.05); B.chet('gisht', [...LY].reverse(), 0.05, 0, { silliq: true }); B.kop(RAV, LY, [], 0, { u0: 0, v0: 13.95 });
  bolak(B, BEL, -p.en, 12.3, p.en, 13.95, 0); if (!yen) B.ramka('gisht', -p.en, 12.3, p.en, 13.95, 0.12, 0.06, 0, 0);
  const N = [], tk = []; for (const s of [-1, 1]) { N.push([s * 3.85 - 0.5, 8.2, s * 3.85 + 0.5, 11.75, { ic: U1 }], [s * 3.85 - 0.5, 7.25, s * 3.85 + 0.5, 7.95, { ic: 'hoshiya-keng', rav: false }], [s * 3.85 - 0.5, 3.25, s * 3.85 + 0.5, 6.95, { ic: U1 }]); tk.push([s * 6.24, 1.38, 7.93, 10.2, 11.6, 1.15, { darcha: [0.62, 0.8, 1.7], eshik: [0.62, 1.05, 0] }], [s * 6.24, 1.38, POL, 5.05, 6.45, 1.5, { eshik: [2.3, 2.85] }]); }
  const me = 2.21, my = 7.3, mu = 9.61, kn = yen ? 7 : 14, KO = yol(0, me, POL, my, mu, kn), ram = [[-7.86, 7.15, -4.62, 12.05], [4.62, 7.15, 7.86, 12.05], [-7.86, POL, -4.62, 6.95], [4.62, POL, 7.86, 6.95]];
  B.kop(SIY, tort4(-p.en, POL, p.en, 12.3), [...teshik(N), ...teshik(ram), tort4(-2.95, POL, 2.95, 12.05)], 0); for (const q of N) lavha(B, q[0], q[1], q[2], q[3], { g: 0.1, ch: 0.09, n: 6, ...q[4] });
  tk.forEach((q, i) => { const past = i % 2 === 1, r = [q[0] - 1.62, past ? POL : 7.15, q[0] + 1.62, past ? 6.95 : 12.05]; B.kop('hoshiya-keng', tort4(r[0] + 0.1, r[1], r[2] - 0.1, r[3] - 0.1), [yol(q[0], q[1], q[2], q[3], q[4], 8)], -0.04, { u0: q[0], v0: r[3] }); B.ramka('gisht', r[0], r[1], r[2], r[3], 0.1, 0.05, 0, -0.04, { tag: past ? 0 : 0.1 }); tokcha(B, q[0], q[1], q[2], q[3], q[4], q[5], { d: -0.04, n: 8, hosh: 0.1, orqa: SIY, ...q[6] }); if (!past && !yen) B.ramka('hoshiya-tor', q[0] - 1.42, 7.28, q[0] + 1.42, 7.92, 0.08, 0.02, -0.04); });
  if (!yen) for (const s of [-1, 1]) { const [a, b] = s > 0 ? [2.95, 4.62] : [-4.62, -2.95]; etak(B, a, b, HM, { d: 0.06, poy: 0.14, ph: 0.3, h0: POL, chap: false, ong: false }); }
  // o'rta eshik: ramka, ko'k lavha, koshinli timpan, tosh ravoq, ichida muqarnasli yarim gumbaz, orqasida panjarali eshik
  B.ramka('gisht', -2.95, POL, 2.95, 12.05, 0.14, 0.06, 0, -0.06, { tag: 0 }); bolak(B, BEL, -2.72, 10.95, 2.72, 11.8, -0.02); B.kop('hoshiya-keng', tort4(-2.81, POL, 2.81, 11.91), [yol(0, me, POL, my, mu, kn, 0.42)], -0.06, { u0: 0, v0: 11.91 }); const K1 = yol(0, me, POL, my, mu, kn, 0.2), K2 = yol(0, me, POL, my, mu, kn, 0.46);
  B.tasma('izora', KO, K1, [-0.02, 0.1]); B.tasma('izora', K1, K2, [0.1, 0.05]); B.chet('izora', K2, 0.05, -0.06, { silliq: true }); B.chet('izora', [...KO].reverse(), -0.02, -0.6, { silliq: true });
  const dc = 1.9; yarimGumbaz(B, 0, me, my, mu, -0.6, dc, { qator: 7, N: 13 }); B.tur('hoshiya-keng', 1, yen ? 6 : 18, (i, j) => { const a = Math.PI * j / (yen ? 6 : 18); return [me * Math.cos(a), POL + (my - POL) * i, -0.6 - dc * Math.sin(a), a * 2, (my - POL) * i]; }, { ag: true });
  B.ramka('izora', -1.35, POL, 1.35, 4.75, 0.16, -0.6 - dc + 0.42, -0.6 - dc - 0.1, -0.6 - dc + 0.3, { tag: 0 }); B.tort('panjara', -1.19, POL, 1.19, 4.59, -0.6 - dc + 0.34);
  // supacha: poli 0,85 m, oldi tik marmar, ikki chetida beshta tor pog'ona
  const zs = ZP - 1.28; Y.yotiq('izora', -p.en, ZB, p.en, zs, POL); Y.yotiq('izora', -SUP, zs, SUP, ZP, POL); Y.yotiq('izora', -me, ZB - 0.6 - dc, me, ZB, POL); P.tort('izora', -SUP, -0.1, SUP, POL - 0.08, 0); P.tort('izora', -SUP, POL - 0.1, SUP, POL, 0.04); P.chet('izora', [[SUP, POL - 0.1], [-SUP, POL - 0.1]], 0.04, 0); Y.yotiq('izora', -SUP, ZP, SUP, ZP + 0.04, POL);
  for (const s of [-1, 1]) { const a = s > 0 ? SUP : -p.en, b = s > 0 ? p.en : -SUP; if (yen) { P.tasma('izora', [[a, 0], [b, 0]], [[a, POL], [b, POL]], [0, -1.28]); new Yuz(Y, s * SUP, s > 0 ? ZP : zs, s * Math.PI / 2).tort('izora', 0, 0, 1.28, POL, 0); continue; } for (let i = 0; i < 5; i++) { P.tort('izora', a, POL * i / 5, b, POL * (i + 1) / 5, -0.32 * i, { v0: POL * i / 5 }); if (i < 4) Y.yotiq('izora', a, ZP - 0.32 * (i + 1), b, ZP - 0.32 * i, POL * (i + 1) / 5); } new Yuz(Y, s * SUP, s > 0 ? ZP : zs, s * Math.PI / 2).tort('izora', 0, 0, 1.28, POL, 0); }
}

// ---------- qanot: tekis naqshli devor, ikki qator lavha, bitta eshikli tokcha ----------
function qanot(Y, yen, s) {
  const W = new Yuz(Y, 0, ZW), H = 2.6, a = 15.6, b = 27.3, q = (x0, x1) => (s > 0 ? [x0, x1] : [-x1, -x0]), L = [], qo = (x0, h0, x1, h1, o) => { const [u, v] = q(x0, x1); L.push([u, h0, v, h1, o]); };
  qo(17.32, 13.3, 18.4, 14.23, { ic: 'hoshiya-keng', rav: false }); const U1 = Y.bor('lavha-u1', 'lavha-1'), U2 = Y.bor('lavha-u2', 'lavha-2'), SIY = Y.bor('bannai-siyrak', BAN); qo(17.32, 9.25, 18.4, 12.95, { ic: U1 }); qo(18.98, 9.19, 21.35, 14.23, { ic: U1 }); qo(21.96, 9.19, 24.62, 14.23, { ic: U2 }); qo(17.32, 7.5, 18.4, 8.58, { ic: 'hoshiya-keng', rav: false }); qo(17.32, 3.17, 18.4, 7.05, { ic: U1 }); qo(21.96, 3.17, 24.62, 8.58, { ic: U2 });
  const m = s * 20.17, E = [m - 1.25, H, m + 1.25, 8.58], [k0, k1] = q(a, b); W.kop(SIY, tort4(k0, H, k1, 14.6), [...teshik(L), tort4(...E)], 0); for (const l of L) lavha(W, l[0], l[1], l[2], l[3], { g: 0.1, bo: 0.03, ch: 0.1, n: 7, fon: SIY, ...l[4] });
  W.kop('hoshiya-keng', tort4(E[0] + 0.1, H, E[2] - 0.1, E[3] - 0.1), [yol(m, 1.05, H, 6.6, 7.87, 9)], -0.05, { u0: m, v0: E[3] }); W.ramka('gisht', E[0], H, E[2], E[3], 0.1, 0.04, 0, -0.05, { tag: 0 }); tokcha(W, m, 1.05, H, 6.6, 7.87, 0.8, { d: -0.05, n: 9, hosh: 0.1, orqa: 'gisht', ravoqDarcha: [0.7, 4.1, 6.55, 7.35] }); if (!yen) W.tort('hoshiya-keng', m - 0.72, 3.0, m + 0.72, 3.75, -0.8, { v0: 3.0, kv: 1.6 / 0.75 });
  // marmar etak va baland ostonali eshik (tagida to'rt pog'ona)
  const [e0, e1] = q(15.6, 25.9), d0 = m - 0.54, d1 = m + 0.54, h0 = 0.72, h1 = 2.4, o = { d: 0.1, poy: 0.28, ph: 0.7, h0: -0.2, chap: false, ong: false };
  if (yen) W.tort('izora', e0, -0.2, e1, H, 0.1); else { etak(W, e0, d0 - 0.16, H, o); etak(W, d1 + 0.16, e1, H, o); W.tort('izora', d0 - 0.16, h1, d1 + 0.16, H - 0.05, 0.1); W.tasma('izora', [[d0 - 0.16, H - 0.05], [d1 + 0.16, H - 0.05]], [[d0 - 0.16, H], [d1 + 0.16, H]], [0.1, 0]); W.tort('izora', d0 - 0.16, -0.2, d0, h1, 0.1); W.tort('izora', d1, -0.2, d1 + 0.16, h1, 0.1); W.chet('izora', [[d1, h0], [d1, h1], [d0, h1], [d0, h0], [d1, h0]], 0.1, -0.35); W.tort('izora', d0, -0.2, d1, h0, 0.1); const z = W.joy(0, 0, 0.1)[2]; for (let i = 0; i < 4; i++) Y.quti('izora', d0 - 0.12, -0.2, z, d1 + 0.12, h0 - 0.18 * i, z + 0.3 * (i + 1), { yuz: 'foct' }); }
  rasm(W, 'eshik', d0, h0, d1, h1, yen ? 0.13 : -0.32);
  // tepa jiyagi
  const [c0, c1] = q(15.6, 27.3); W.tort('gisht', c0, 14.6, c1, 15.1, 0.07); W.chet('gisht', [[c1, 14.6], [c0, 14.6]], 0.07, 0); Y.yotiq('gisht-eski', c0, ZW - 0.45, c1, ZW + 0.07, 15.1); new Yuz(Y, c1, ZW - 0.45, Math.PI).tort('gisht', 0, TOM, c1 - c0, 15.1, 0);
}

// ---------- yon va orqa devorlar, tom, hovli, orqa minoralar ----------
function tana(Y, yen) {
  // Bo'linishi xarita konturidan (old burchak bo'lagi 9,6 m, yon peshtoq 7,1 m, orqa burchak bo'lagi 11 m), balandliklari U62 suratidan nisbat bilan (old bo'lak 15,1 m bo'lsa, past devor 13,2 m, yon peshtoq 15,9 m)
  const A = 27.5, zo = -42.0, zk = -30.9, zh = 39.2, z1 = 29.6, H = 14.9, HL = 13.2, H1 = 15.1, H2 = 17.4, e1 = 1.45, past = -0.2, HK = { x0: -17.05, x1: 17.05, z0: -13.05, z1: 18.9 }, SIY = Y.bor('bannai-siyrak', BAN), zm = -0.75, PT = { en: 7.1, h: 15.9, r: 2.0, yelka: 6.7, uch: 9.3, ch: 2.2, d: 0.6, orqa: -1.7, mat: SIY, ich: Y.bor('lavha-u1', 'lavha-1'), past, ramka: Y.bor('hoshiya-rombcha', 'hoshiya-tor') };
  const oyna = (a, b) => { const n = Math.max(1, Math.round((b - a) / 7)), O = []; for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * (b - a) / n; O.push([s - 0.85, 5.2, s + 0.85, 8.1]); } return O; };
  // janubiy devor (U62): baland old bo'lakda ramkali ravoqli darcha, past devorda ikki qator mayda panjara va suv novlari. Rekonstruksiya: shimoliy devor (ko'zgusi), yon peshtoqning ravog'i, undan narigi darchalar
  const YON = Y.bor('bannai-yon', BAN); for (const s of [1, -1]) {
    const W = s > 0 ? new Yuz(Y, A, zh, Math.PI / 2) : new Yuz(Y, -A, zk, -Math.PI / 2), S = z => (s > 0 ? zh - z : z - zk), or = (a, b) => [Math.min(S(a), S(b)), Math.max(S(a), S(b))], D = (z, h) => [S(z) - 0.42, h, S(z) + 0.42, h + 1.45], [f0, f1] = or(zh, z1), m = S(35.4) - f0, pt = or(zm - PT.en / 2, zm + PT.en / 2);
    yonDevor(W, zh - zk, HL, { mat: YON, e1, past, bosh: s > 0 ? [[f0, f1], pt] : [pt, [f0, f1]], oyna: [...[27.6, 24.1, 19.2, 12.6, 5.6, -7.2, -12.4, -17.6, -22.8, -28].map(z => D(z, 8.45)), ...[24.1, 19.2, 5.6, -7.2, -17.6, -22.8].map(z => D(z, 5.0))], tarnov: [25.8, 20.9, 14.4, 7.6, -9.6, -15, -20.2, -25.4].map(S) });
    yonDevor(W.surma(f0), zh - z1, H1, { mat: YON, e1, past, oyna: [[m - 1.35, 4.4, m + 1.35, 9.4, 'gisht']] }); Y.yotiq('gisht', s > 0 ? A - 0.45 : -A - 0.06, z1, s > 0 ? A + 0.06 : 0.45 - A, zh, H1); peshtoqcha(W, S(zm), HL, PT);
    yonDevor(s > 0 ? new Yuz(Y, A, zk, Math.PI / 2) : new Yuz(Y, -A, zo, -Math.PI / 2), zk - zo, H2, { mat: YON, e1, past, oyna: [[4.2, 3.4, 6.8, 9.8, 'gisht']] });
  }
  // g'arbiy devor deyarli yalang'och g'isht
  const G = new Yuz(Y, A, zo, Math.PI); yonDevor(G, 2 * A, H2, { mat: 'gisht', e1, past, oyna: [...oyna(9, 2 * A - 9).map(q => [q[0], 5.8, q[2], 8.8]), [4.6, 3.4, 7.2, 9.8], [2 * A - 7.2, 3.4, 2 * A - 4.6, 9.8]] }); new Yuz(Y, -A, zk, 0).tort('gisht', 0, HL - 0.1, 2 * A, H2, 0);
  for (const [s, h] of [[1, 29.5], [-1, 21]]) { const r = y => 1.95 - 0.0172 * Math.max(0, y - 3); minora(Y, s * 27.35, -41.9, { r, rEtak: 2.1, etak: 3.0, past, n: 32, K: [['gisht', 3.0, 5.0, 2], ['hoshiya-tor', 5.0, 5.5, 0.5, 0.03], [Y.bor('bannai-siyrak', BAN), 5.5, h - 0.9, 4], ['hoshiya-tor', h - 0.9, h - 0.4, 0.5, 0.03], ['gisht', h - 0.4, h, 2, 0.05]] }); Y.doira('gisht-eski', s * 27.35, -41.9, h, r(h) + 0.05, yen ? 16 : 32); }
  // tom va hovli
  // U62: past devor ortida tom ham past, faqat hovli peshtog'ining orqasi (to'rt tokchali) ko'tarilib turadi
  const T = H - 0.05, TL = HL - 0.05; Y.yotiq('gisht-eski', -A, z1, A, ZW - 0.4, T); Y.yotiq('gisht-eski', -A, HK.z1, A, z1, TL); Y.yotiq('gisht-eski', -A, zk, A, HK.z0, TL); Y.yotiq('gisht-eski', -A, HK.z0, HK.x0, HK.z1, TL); Y.yotiq('gisht-eski', HK.x1, HK.z0, A, HK.z1, TL); { const F = new Yuz(Y, A, z1, Math.PI); F.tort('gisht', 0, TL - 0.05, 2 * A, T, 0); for (const u of [0, 2 * A - 0.45]) F.tort('gisht', u, T, u + 0.45, H1, 0); } Y.yotiq('gisht-eski', -A, zo, A, zk, H2 - 0.05); for (const s of [-1, 1]) new Yuz(Y, s * A, s > 0 ? ZW - 0.4 : zh, s * Math.PI / 2).tort('gisht', 0, 0, ZW - 0.4 - zh, 15.1, 0);
  hovli(Y, { ...HK, T: TL, qavat: [[0.6, 3.9, 5.5], [7.4, 10.4, 12.0]], ren: 1.6, qadam: 4.3, pesh: i => ({ en: 10.4, h: 18.4, r: 3.5, yelka: 9.4, uch: 13.6, niche: i === 2 || i === 3 ? 4 : 0 }), mat: SIY, orqa: BAN });
}

// To'qnashuv izi (xarita koordinatasi). Ravoq ichidagi supacha 0,85 m: mashina chiqolmaydi, peshtoq yaxlit to'siq
function iz(f) {
  const q = (a, z0, b, z1) => [[a, z0], [b, z0], [b, z1], [a, z1]].map(p => f.toMap(p[0], p[1])), d = (x, z, r) => [...f.toMap(x, z), r];
  return { iz: [q(-PW - 0.4, ZB, PW + 0.4, ZP + 0.36), q(PW, ZB, 27.4, ZW + 0.3), q(-27.4, ZB, -PW, ZW + 0.3), q(-27.65, -42.2, 27.65, ZB), q(27.4, -4.4, 28.2, 2.9), q(-28.2, -4.4, -27.4, 2.9)], doira: [d(27.45, 40.5, 2.5), d(-27.45, 40.5, 2.5), d(27.35, -41.9, 2.25), d(-27.35, -41.9, 2.25)] };
}