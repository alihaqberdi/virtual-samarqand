// Registon binolarining umumiy tanasi: yon devor (panjarali darchalar bilan), peshtoqcha, hovli (hujralar va to'rt peshtoqcha), past g'isht gumbaz.
import { yol, yopiq, tort4, tokcha, etak, Yuz } from './shakl-qism.js';

// Devor (S35, U62): marmar etak (tepasi e1, tagi past), atrofida romb zanjirli hoshiya (eni j) va ingichka g'isht chiziq, ichida naqsh maydoni, tepasida g'isht jiyak.
// oyna: [s0, h0, s1, h1, burchak]: burchak naqshi berilsa g'isht ramkali ravoqli darcha, bo'lmasa mayda to'g'ri panjara; bosh: devorning boshqa narsaga (peshtoqcha, baland bo'lak) berilgan joylari [s0, s1]; tarnov: devordan chiqqan suv novlari
export function yonDevor(W, w, H, { mat = W.Y.bor('bannai-yon', 'bannai-sherdor'), e1 = 1.45, past = 0, oyna = [], bosh = [], j = 0.62, tarnov = [] } = {}) {
  const yen = W.Y.yengil, JI = W.Y.bor('hoshiya-rombcha', 'hoshiya-tor'), B = [0, ...bosh.flat(), w], t = H - 0.35; for (let i = 0; i < B.length; i += 2) {
    const a = B[i], b = B[i + 1]; if (b - a < 0.05) continue; const q = Math.min(j, (b - a) / 6), c = q + 0.09, L = (yen ? [] : oyna).filter(l => l[0] > a && l[2] < b); W.ramka(JI, a, e1, b, t, q, 0, 0); W.ramka('gisht', a + q, e1 + q, b - q, t - q, 0.09, 0.015, 0); W.kop(mat, tort4(a + c, e1 + c, b - c, t - c), L.map(l => tort4(l[0], l[1], l[2], l[3])), 0);
    etak(W, a, b, e1, { d: 0.08, poy: 0.16, ph: 0.65, h0: past, chap: false, ong: false }); W.tort('gisht', a, t, b, H, 0.06); W.chet('gisht', [[b, t], [a, t]], 0.06, 0);
    for (const l of L) {
      if (!l[4]) { W.ramka('gisht', l[0], l[1], l[2], l[3], 0.07, 0.02, 0, -0.14); W.tort('panjara', l[0] + 0.07, l[1] + 0.07, l[2] - 0.07, l[3] - 0.07, -0.14); continue; }
      W.ramka('gisht', l[0], l[1], l[2], l[3], 0.17, 0.05, 0, -0.16); const m = (l[0] + l[2]) / 2, r = (l[2] - l[0]) / 2 - 0.26, k = yol(m, r, l[1] + 0.17, l[3] - 0.36 - r * 1.05, l[3] - 0.36, 7); W.kop(l[4], tort4(l[0] + 0.17, l[1] + 0.17, l[2] - 0.17, l[3] - 0.17), [k], -0.05, { u0: m, v0: l[3] }); W.chet('gisht', yopiq(k), -0.05, -0.16, { silliq: true }); W.kop('panjara', k, [], -0.16, { u0: m, v0: l[1] + 0.17 });
    }
  }
  if (!yen) for (const s of tarnov) { const h = H - 1.45, P = [[s - 0.07, h], [s - 0.07, h + 0.13], [s + 0.07, h + 0.13], [s + 0.07, h], [s - 0.07, h]]; W.tort('eshik', s - 0.07, h, s + 0.07, h + 0.13, 0.95); W.chet('eshik', P, 0.95, 0); }
}

// Devordan d chiqib turgan peshtoqcha: m markazi, en x h, ravog'i (yarim eni r, yelka, uch), chuqurligi ch; orqasi T balandlikdagi tomga tushadi
export function peshtoqcha(W, m, T, { en = 10.2, h = 16.4, r = 3.4, yelka = 8.4, uch = 12.4, ch = 4.2, d = 0.5, orqa = -1.6, mat = 'hoshiya-keng', ich = 'lavha-2', yon = 'ravoq-ichi', past = 0, ramka = null, chekka = 'gisht', qoplangan = false, niche = 0 } = {}) {
  const a = m - en / 2, b = m + en / 2, n = W.Y.yengil ? 6 : 9, I = yol(m, r, 0, yelka, uch, n); if (uch > T && !qoplangan) orqa = Math.min(orqa, d - ch - 0.12);      // ravog'i tomdan baland bo'lsa, qutisi uni to'liq yopadi (qoplangan: orqasida boshqa bino bor)
  W.kop(mat, tort4(a, 0, b, h), [I], d, { u0: m }); if (past < 0) { W.tort('izora', a, past, b, 0, d); } W.chet(chekka, [[a, past], [a, h], [b, h], [b, past]], d, orqa); tokcha(W, m, r, 0, yelka, uch, ch, { d, n, hosh: 0.2, orqa: ich, yon });
  if (ramka && !W.Y.yengil) { W.ramka(ramka, a + 0.25, 0, b - 0.25, h - 0.25, 0.5, d + 0.04, d, d, { tag: 0 }); W.ramka(ramka, m - r - 0.75, 0, m + r + 0.75, uch + 1.0, 0.5, d + 0.04, d, d, { tag: 0 }); }
  W.tort('gisht-eski', a, T, b, h, orqa + 0.001); const q = W.joy(b, 0, orqa), O = new Yuz(W.Y, q[0], q[2], 0); O.c = -W.c; O.k = -W.k; const M = W.Y.yengil ? [] : Array.from({ length: niche }, (_, i) => [(i + 0.5) * en / niche, 0.62, T + 1.0, T + 2.5, T + 3.35]); if (M.length) { O.kop('gisht', tort4(0, T, en, h), M.map(k => yol(...k, 5)), 0); for (const k of M) tokcha(O, ...k, 0.7, { n: 5, hosh: 0, orqa: 'gisht' }); } else O.tort('gisht', 0, T, en, h, 0); const [x0, , z0] = W.joy(a, 0, orqa), [x1, , z1] = W.joy(b, 0, d); W.Y.yotiq('gisht-eski', Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), h);
}

// Hovli: to'rt devori hujralar bilan (qavat: [pol, yelka, uch]), har birining o'rtasida peshtoqcha. T(i): shu tomon devorining balandligi (0 old, 1 orqa, 2 chap, 3 o'ng)
export function hovli(Y, { x0, x1, z0, z1, T = 13, qavat = [[0.6, 3.7, 5.2], [6.9, 9.7, 11.2]], ren = 1.45, qadam = 4.1, pesh = {}, mat = 'hoshiya-keng', orqa = 'bannai-sherdor', pol = 'gisht-eski' }) {
  Y.yotiq(pol, x0, z0, x1, z1, 0); const D = [[new Yuz(Y, x1, z1, Math.PI), x1 - x0], [new Yuz(Y, x0, z0, 0), x1 - x0], [new Yuz(Y, x0, z1, Math.PI / 2), z1 - z0], [new Yuz(Y, x1, z0, -Math.PI / 2), z1 - z0]];
  D.forEach(([W, w], i) => {
    const t = typeof T === 'function' ? T(i) : T, PE = typeof pesh === 'function' ? pesh(i) : pesh, E = PE.en || 10.2, c = E / 2 + 0.2, n = Math.max(1, Math.floor((w / 2 - c) / qadam)), q = (w / 2 - c) / n, M = []; for (let k = 0; k < n; k++) for (const s of [-1, 1]) for (const [h0, ye, u] of qavat) if (u < t - 0.3) M.push([w / 2 + s * (c + q * (k + 0.5)), ren, h0, ye, u]);
    if (Y.yengil) { W.tort(mat, 0, 0, w, t, 0); if (PE.h > t + 6) peshtoqcha(W, w / 2, t, { mat, ...PE }); return; } W.kop(mat, tort4(0, 0, w, t), [tort4(w / 2 - E / 2, 0, w / 2 + E / 2, t - 0.01), ...M.map(k => yol(k[0], k[1], k[2], k[3], k[4], 5))], 0); for (const k of M) tokcha(W, k[0], k[1], k[2], k[3], k[4], 1.6, { n: 5, hosh: 0, orqa, eshik: k[2] < 1 ? [0.9, 1.9] : null }); peshtoqcha(W, w / 2, t, { mat, ...PE });
  });
}

// Ravoq ichiga maydondan qaytgan yorug'lik ulushi (0..1). zp: ravoqning old yuzi, zb: orqa devor, pol: ichki pol balandligi, en: ravoqning yarim eni, H: uchining poldan balandligi. 0 dan katta har joyda osmon nuri ham kamayadi (naqsh.js dagi ilgak). kuch: old maydoni quyoshda bo'lsa 1; Ulug'bekniki tushdan keyin o'z soyasida, shuning uchun 0,1 (soyadagi haqiqiy suratda ichi 48,48,52 va 30,30,36).
// Suratdan (s4.png, 13-ko'z): tashqi devor 99, ravoq uchi 58, ko'k tasma 53, pastki devor 52, o'rta eshik ichi 32. Yorug'lik pastdan (maydondan) keladi: tepasi va burchaklar to'qroq, tokchalar ichi yana to'q, o'rtadagi chuqur eshik eng qorong'i.
export const ichkari = (zp, zb, pol, en = 8, H = 21, kuch = 1) => (x, y, z, nx, ny, nz) => { if (z > zp - 0.05) return [0.28, 0]; const c = zp - z, t = Math.min(1, Math.max(0, (y - pol) / H)), burchak = Math.min(1, Math.max(0, Math.abs(nx) > 0.7 ? (z - zb) / 2.2 : (en - Math.abs(x)) / 2.2)), kir = z < zb - 0.02 ? Math.max(0.08, 1 - (zb - z) * 0.55) : 1; const q = Math.min(1, c / 1.4); return [kuch * (1 - 0.35 * t) * (0.6 + 0.4 * burchak) * kir * q + 0.28 * (1 - q), (0.75 + 0.25 * Math.max(t, 1 - burchak)) * q]; };

// Past gumbaz (sirsiz g'isht): R radiusi, H bo'yi, tepasida qubbacha
export function pastGumbaz(Y, x, z, y, R, H, { mat = 'gisht-eski', boyin = 0.5, n = 32, k = 8 } = {}) { const N = Y.yengil ? 14 : n, q = Y.yengil ? 4 : k, K = [[y - 0.3, R + 0.12], [y + boyin, R + 0.12], [y + boyin + 0.02, R]]; for (let i = 1; i <= q; i++) { const a = Math.PI / 2 * i / q; K.push([y + boyin + H * Math.sin(a), Math.max(0.02, R * Math.cos(a) ** 0.92)]); } Y.aylana(mat, x, z, K, { n: N, en: 2 }); if (!Y.yengil) Y.aylana('gisht', x, z, [[y + boyin + H - 0.03, 0.16], [y + boyin + H + 0.12, 0.09], [y + boyin + H + 0.24, 0.14], [y + boyin + H + 0.36, 0.1], [y + boyin + H + 0.62, 0.012]], { n: 8, en: 1 }); }