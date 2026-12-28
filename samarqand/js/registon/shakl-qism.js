// Registon binolarining umumiy qismlari: lavha, tokcha, arqon ustun, minora va qalpog'i, qovurg'ali gumbaz, muqarnasli yarim gumbaz, marmar etak, eshik.
import { ravoqYarim, surilgan } from './shakl-ravoq.js';
import { Yuz, TASHQI } from './shakl-yigish.js';

const { PI, sin, cos, abs, max, min, round, hypot, ceil } = Math;

// Ravoqli teshik yo'li: chap tagidan uchi orqali o'ng tagigacha (d: tashqariga surilgan nusxasi, nuqtalar soni bir xil)
export function yol(m, en, h0, yelka, uch, n = 10, d = 0) { const R = ravoqYarim(en, uch - yelka, n), Q = (d ? surilgan(R, d) : R).map(q => [q[0], q[1] + yelka]); return [[m - en - d, h0], ...Q.map(q => [m - q[0], q[1]]), ...Q.slice(0, -1).reverse().map(q => [m + q[0], q[1]]), [m + en + d, h0]]; }
export const yopiq = P => [...P].reverse().concat([P[P.length - 1]]);      // teshik devori uchun: ichkariga qaragan, tagi bilan
export const tort4 = (s0, h0, s1, h1) => [[s0, h0], [s1, h0], [s1, h1], [s0, h1]];

// Bir martalik rasm (eshik): lavhaning o'zi butun to'rtburchakka yotqiziladi
export function rasm(y, mat, s0, h0, s1, h1, d) { const [e, t] = y.Y.naqsh.olcham(mat); y.tort(mat, s0, h0, s1, h1, d, { u0: s0, v0: h0, ku: e / (s1 - s0), kv: t / (h1 - h0) }); }

// Lavha: g'isht ramka (0,04 bo'rtgan), ichida ravoq (ustida gulli burchak), maydoni ch chuqurlikda. Devorda shu to'rtburchak teshik qoldiriladi (teshik).
export const teshik = L => L.map(l => tort4(...l));
export function lavha(y, s0, h0, s1, h1, { ic = 'lavha-1', fon = 'hoshiya-keng', g = 0.15, bo = 0.04, ch = 0.13, rav = true, darcha = null, n = 8, uv = null } = {}) {
  const a = s0 + g, b = h0 + g, c = s1 - g, e = h1 - g, m = (a + c) / 2, W = (c - a) / 2;
  if (y.Y.yengil) { y.tort(ic, s0, h0, s1, h1, 0, { sig: true }); return; }
  y.ramka('gisht', s0, h0, s1, h1, g, bo, 0, rav ? -0.05 : -ch);
  const UV = en => { if (!uv) return { sig: true }; const [p, t] = y.Y.naqsh.olcham(y.Y.almash[ic] || ic), k = p / (2 * en); return { u0: m - en, v0: b + uv(e - b, k) - t / 2 / k, ku: k, kv: k }; };      // uv(bo'yi, k): naqsh markazining tubdan balandligi
  if (!rav) y.tort(ic, a, b, c, e, -ch, UV(W));
  else {
    const t = min(0.11, W * 0.12), en = W - t, uch = e - t * 1.25 - 0.05, yelka = uch - en * 1.12, I = yol(m, en, b, yelka, uch, n), O = yol(m, en, b, yelka, uch, n, t);
    y.tasma('gisht', I, O, -0.015); y.chet('gisht', O.slice(1, -1), -0.015, -0.05); y.kop(fon, [...O.slice(1, -1), [c, e], [a, e]], [], -0.05, { u0: m, v0: e }); y.kop(ic, I, [], -ch, UV(en)); y.chet('gisht', yopiq(I), -0.015, -ch, { silliq: true });
  }
  if (darcha) { const [w, h, q] = darcha, k = b + (e - b) * q; y.ramka('gisht', m - w / 2 - 0.06, k - 0.06, m + w / 2 + 0.06, k + h + 0.06, 0.06, -ch + 0.05, -ch); y.tort('panjara', m - w / 2, k, m + w / 2, k + h, -ch + 0.02); }
}

// Chuqur joyning ichi: 12 sm dan ichkarida osmon nuri kamayadi, qaytgan nur ham chuqurlashgan sari so'nadi (Y.ich, izohi shakl-yigish.js da). fn ichida chizilgan hamma narsaga tegadi
export function soyali(y, d, ch, fn, nur = 0.42) { const Y = y.Y, eski = Y.ich; Y.ich = (X, H, Z, a, b, c) => { const q = d - ((X - y.x) * y.k + (Z - y.z) * y.c), e = (eski || TASHQI)(X, H, Z, a, b, c); if (q < 0.12 && abs(a * y.k + c * y.c) > 0.3) return e; const t = min(1, max(0, q) / ch), n = eski ? (typeof e === 'number' ? e : e[0]) * nur / 0.84 : nur; return [n * (1 - 0.5 * t), eski ? 1 : 0.8 + 0.2 * t]; }; fn(); Y.ich = eski; }
// Tokcha: ravoqli chuqur teshik (devorda teshigi yol() bilan qoldiriladi). yon: ichki yuzi, orqa: orqa devori, eshik/darcha: [eni, bo'yi, tubidan balandligi]
export const tokcha = (y, m, en, h0, yelka, uch, ch, o = {}) => soyali(y, o.d || 0, ch, () => tokchaCh(y, m, en, h0, yelka, uch, ch, o), o.nur);
function tokchaCh(y, m, en, h0, yelka, uch, ch, { yon = 'gisht', orqa = 'lavha-4', n = 8, d = 0, hosh = 0.12, eshik = null, darcha = null, tag = 'gisht', ravoqDarcha = null, mayda = 1 } = {}) {
  const I = yol(m, en, h0, yelka, uch, n); if (hosh) { const O = yol(m, en, h0, yelka, uch, n, hosh); y.tasma('gisht', I, O, d + 0.03); if (!y.Y.yengil) y.chet('gisht', O, d + 0.03, d); }
  y.chet(yon, [...I].reverse(), d + (hosh ? 0.03 : 0), d - ch, { silliq: true, ku: mayda, kv: mayda }); y.chet(tag, [I[0], I[I.length - 1]], d + (hosh ? 0.03 : 0), d - ch); y.kop(orqa, I, [], d - ch, { sig: true, mayda });
  if (darcha) { const [w, h, k] = darcha; y.ramka('gisht', m - w / 2 - 0.07, h0 + k - 0.07, m + w / 2 + 0.07, h0 + k + h + 0.07, 0.07, d - ch + 0.06, d - ch); y.tort('panjara', m - w / 2, h0 + k, m + w / 2, h0 + k + h, d - ch + 0.03); }
  if (ravoqDarcha) { const [w, k, ye, u] = ravoqDarcha, D = yol(m, w, k, ye, u, 6), O = yol(m, w, k, ye, u, 6, 0.08); y.tasma('gisht', D, O, d - ch + 0.07); y.chet('gisht', O, d - ch + 0.07, d - ch); y.kop('panjara', D, [], d - ch + 0.03, { u0: m, v0: k }); }
  if (eshik) { const [w, h, k = 0] = eshik; y.ramka('eshik', m - w / 2 - 0.08, h0 + k, m + w / 2 + 0.08, h0 + k + h + 0.08, 0.08, d - ch + 0.09, d - ch, d - ch, { tag: 0 }); rasm(y, 'eshik', m - w / 2, h0 + k, m + w / 2, h0 + k + h, d - ch + 0.04); }
}

// Burama arqon: yo'l bo'ylab, ip soni ip, bir aylanishi qadam metr; uchidan ikki tomonga ko'zgu. Har ip alohida bo'rtiq tasma: qirrasi silliq, orasi chuqur chiqadi.
export function arqon(y, P, { r = 0.27, d = -0.16, ip = 7, qadam = 1.75, mat = 'gisht', nt = 9, nk = 5, yollar = 0 } = {}) {      // yollar: naqshda V bo'yicha shuncha rangli yo'l bor, iplar navbat bilan oladi
  const yen = y.Y.yengil, L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L[L.length - 1];
  const N = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], x = b[0] - a[0], h = b[1] - a[1], l = hypot(x, h); return [-h / l, x / l]; }), u = N.reduce((q, v, i) => (v[1] > N[q][1] ? i : q), 0), M = L[u];
  const nuq = l => { let k = 0; while (k < L.length - 2 && L[k + 1] < l) k++; const t = min(1, max(0, (l - L[k]) / (L[k + 1] - L[k] || 1))), A = k === u ? N[min(k + 1, L.length - 1)] : N[k], B = k + 1 === u ? N[max(0, k)] : N[k + 1]; const nx = A[0] + (B[0] - A[0]) * t, nh = A[1] + (B[1] - A[1]) * t, q = hypot(nx, nh); return [P[k][0] + (P[k + 1][0] - P[k][0]) * t, P[k][1] + (P[k + 1][1] - P[k][1]) * t, nx / q, nh / q]; };
  if (yen) { const n = 40; y.tur(mat, n, 5, (i, j) => { const q = nuq(T * i / n), a = -0.3 + (PI + 0.6) * j / 5; return [q[0] + q[2] * r * cos(a), q[1] + q[3] * r * cos(a), d + r * sin(a), T * i / n, a * r]; }); return; }
  const oraliq = qadam / ip, yoy = 2 * PI / ip, [, vt] = y.Y.naqsh.olcham(mat); for (const s of [-1, 1]) {
    const U = s < 0 ? M : T - M, n = ceil(U / oraliq + ip * 0.7); for (let k = -ceil(ip * 0.35); k < n; k++) {
      const e0 = (k + 0.5) * oraliq, f = (i, j) => { const ac = -0.5 + (PI + 1.0) * i / nt, e = min(U, max(0, e0 + (ac - PI / 2) * qadam / (2 * PI))), g = j / nk - 0.5, a = ac + g * yoy, R = r * (0.76 + 0.27 * cos(PI * g) ** 0.8), q = nuq(M + s * e), x = q[2] * R * cos(a); return [s < 0 ? min(0, q[0] + x) : max(0, q[0] + x), q[1] + q[3] * R * cos(a), d + R * sin(a), e, yollar ? ((k % yollar + yollar) % yollar + 0.12 + 0.76 * j / nk) / yollar * vt : a * r]; };
      const e1 = e0 + (-0.5 - PI / 2) * qadam / (2 * PI), e2 = e0 + (PI / 2 + 0.5) * qadam / (2 * PI); if (e2 <= 0.01 || e1 >= U - 0.01) continue; y.tur(mat, nt, nk, f, { ag: s < 0 });
    }
  }
}
// Burchak ustuni: sirli g'ishtdan qiya yo'l-yo'l (naqsh qiyshaytirib o'raladi)
export function ustun(Y, x, z, y0, y1, r, { mat = 'bannai-sherdor', burama = 0.9, tomon = 1, n = 20 } = {}) {
  const maxsus = Y.bor('ustun-burama', ''), m = maxsus || mat, [en] = Y.naqsh.olcham(m), N = Y.yengil ? 8 : n, k = Y.yengil || maxsus ? 1 : 8, nU = maxsus ? max(1, round(2 * PI * r / en)) : 1, bu = maxsus ? 0 : burama, ko = maxsus ? tomon : 1;
  Y.tur(m, k, N, (i, j) => { const a = 2 * PI * j / N, h = y0 + (y1 - y0) * i / k; return [x + r * sin(a), h, z + r * cos(a), ko * a / (2 * PI) * en * nU + tomon * bu * h, h]; }, { halqa: true });
}
// Muqarnas halqasi: pastdagi radiusdan tepadagisiga qavat-qavat kengayadi, qavatlari shaxmatdek siljigan. Har katak: chetida tor qovurg'a (oldi tekis, tagi qiya osilgan), o'rtasida ravoqli chuqur uyacha, tepasida uzluksiz tik belbog'
// (qatorlar uzoqdan shu belbog'dan o'qiladi). Ravoq qirrasi va belbog' muqarnas-koshin rasmida ham shu joyda chizilgan. Besh qatorlisida (minora) qatorlar tepaga qarab balandlashadi, tepadagisi deyarli tik (S65, U49). Oldi maydondan qaytgan nurni oladi, ichi soyada.
const MU_F = [0, 0.1, 0.3, 0.5, 0.7, 0.9], MU_V = [0, 0.26, 0.6, 0.86, 1], MU_Q = [0, 0.8, 1, 1, 1], MU_Y = [0, -0.05, 0.1, 0.72, 0.88], MU_S = [MU_Q, MU_Q, MU_Y, [0, -0.2, -0.15, 0.3, 0.7], MU_Y, MU_Q], MU_B = [0.72, 0.78, 0.9, 1.1, 1.62], MU_R = [0, 0.2, 0.46, 0.7, 0.9, 1];
export function muqarnas(Y, x, z, y0, y1, r0, r1, { qator = 4, N = 20, mat = Y.bor('muqarnas-koshin', 'muqarnas'), chek = 0.05, egri = 0.9 } = {}) {
  if (Y.yengil) { Y.aylana(mat, x, z, [[y0, r0], [(y0 + y1) / 2, r0 + (r1 - r0) * 0.4], [y1, r1]], { n: 16, en: 1 }); return; }
  const B = [0]; for (let q = 0; q < qator; q++) B.push(B[q] + (qator === 5 ? MU_B[q] : 1)); const H = q => y0 + (y1 - y0) * B[q] / B[qator], R = q => r0 + (r1 - r0) * (qator === 5 ? MU_R[q] : (q / qator) ** egri);
  for (let q = 0; q < qator; q++) {
    const ya = H(q), yb = H(q + 1), ra = R(q) - (q ? chek : 0), rb = R(q + 1), m = MU_F.length, sur = (q % 2) * 0.5, eski = Y.ich; if (!eski) Y.ich = (X, h, Z) => { const k = min(1, max(0, (rb - hypot(X - x, Z - z)) / (rb - ra))); return [0.42 - 0.28 * k, 0.8 * k]; };
    Y.tur(mat, 4, N * m, (i, j) => { const t = Math.floor(j / m) + MU_F[j % m] + sur, v = MU_V[i], r = ra + (rb - ra) * (i === 4 && qator < 2 ? 1 : MU_S[j % m][i]), a = 2 * PI * t / N; return [x + r * sin(a), ya + (yb - ya) * v - (i || !q ? 0 : (j % m) < 2 || j % m === 5 ? 0.07 : 0.02), z + r * cos(a), t * 0.5, (q + v) * 0.5]; }, { halqa: true }); Y.ich = eski;
  }
}

// Minora. K: [[material, y0, y1, naqsh eni], ...]; radius r(y), og'ishi og(y)
export function minora(Y, x, z, { K, r, og = () => [0, 0], n = 36, qalpoq, etak = 2.69, rEtak, past = 0 }) {
  const N = Y.yengil ? 16 : n;
  if (etak) { Y.aylana('izora', x, z, [[past, rEtak + 0.12], [Math.min(0.42, etak - 0.6), rEtak + 0.12], [Math.min(0.5, etak - 0.5), rEtak], [etak - 0.12, rEtak - 0.02], [etak, r(etak)]], { n: N, en: 2 }); }
  for (const [mat, a, b, en = 4, chiq = 0, kv = 1] of K) { if (mat === 'boyin-sherdor') { Y.aylana(mat, x, z, [[a, r(a)], [b, r(b)]], { n: N, nU: 3, VV: [0, 2], ogish: og }); continue; } if (/^hoshiya-/.test(mat) && b - a < 2.6) { belbog(Y, mat, x, z, a, b, r, { chiq, n: N, og }); continue; } const q = Y.yengil ? 1 : max(1, round((b - a) / 5)), P = []; if (chiq) P.push([a, r(a)]); for (let i = 0; i <= q; i++) P.push([a + (b - a) * i / q, r(a + (b - a) * i / q) + chiq]); if (chiq) P.push([b, r(b)]); Y.aylana(mat, x, z, P, { n: N, en, r: r(a), v0: a, ogish: og, kv }); }
  if (qalpoq) { const { y0, y1, r1, qator = 4, N: kat = 20, tom = 'gisht-eski', mat } = qalpoq, o = og(y0), X = x + o[0], Z = z + o[1]; muqarnas(Y, X, Z, y0, y1 - 0.12, r(y0), r1, { qator, N: kat, chek: 0.13, egri: 0.8, mat }); Y.aylana('gisht', X, Z, [[y1 - 0.12, r1 - 0.12], [y1 - 0.12, r1 + 0.05], [y1 - 0.03, r1 + 0.05]], { n: N }); Y.aylana(tom, X, Z, [[y1 - 0.03, r1 + 0.07], [y1 + 0.02, r1 + 0.07], [y1 + 0.2, 0.01]], { n: N }); }
}

const silliqEgri = K => t => { const n = K.length - 1, x = min(n - 1e-9, max(0, t * n)), i = Math.floor(x), f = x - i, p = j => K[min(n, max(0, j))], h = k => { const a = p(i - 1)[k], b = p(i)[k], c = p(i + 1)[k], d = p(i + 2)[k]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }; return [h(0), h(1)]; };
// Sherdor gumbazining yon ko'rinishi: surat silueti va kamera bilan hisoblangan (o'rtacha farqi 1,9 piksel); [balandlik, radius] ulushda, 1 = eng keng joyi. Uchi konussimon, tuxumsimon emas
export const QOVURGALI = [[0, 0.967], [0.10, 0.987], [0.20, 1.0], [0.33, 0.992], [0.486, 0.889], [0.636, 0.675], [0.767, 0.452], [0.88, 0.25], [0.954, 0.09], [1, 0.012]];

// Qovurg'ali gumbaz: N qovurg'a, har biriga naqshning bitta bo'lagi. y0 qovurg'a tagi, H bo'yi, R eng keng radiusi, rb bo'yin radiusi
export const nurli = (Y, k, fn) => { const e = Y.ich; Y.ich = () => [k, 0]; fn(); Y.ich = e; };      // soya tomoni qora bo'lib qolmaydi: osmon va tomdan qaytgan nur (k ulushi), oftob tushgan tomoniga qo'shilmaydi
export const gumbazQovurga = (Y, ...a) => nurli(Y, 0.34, () => gumbazQ(Y, ...a)), gumbazSilliq = (Y, ...a) => nurli(Y, 0.34, () => gumbazS(Y, ...a));
function gumbazQ(Y, x, z, y0, H, R, rb, { N = 28, mat = 'qovurga', chuq = 0.3, m = 8, nt = 26, tirgak = null } = {}) {
  if (Y.yengil) { m = 2; nt = 10; } const F = silliqEgri(QOVURGALI), J = N * m, V = [0]; for (let i = 1; i <= nt; i++) { const a = F((i - 1) / nt), b = F(i / nt); V.push(V[i - 1] + hypot((b[0] - a[0]) * H, (b[1] - a[1]) * R)); }
  Y.tur(mat, nt + 2, J, (i, j) => {
    const f = (j % m) / m, k = Math.sqrt(max(0, 1 - (2 * f - 1) ** 2)), a = 2 * PI * j / J; let h, r, v; if (i < 2) { const [, q] = F(0), w = q * R - chuq * (1 - k); r = i ? w - 0.03 : rb; h = i ? -0.05 : -0.09; v = i ? 0.06 : 0.4; } else { const [p, q] = F((i - 2) / nt); h = p * H; r = max(0.02, q * R - chuq * (1 - k) * min(1, q * 1.25)); v = V[i - 2]; }
    return [x + r * sin(a), y0 + h, z + r * cos(a), j / m, v];
  }, { halqa: true });
  // har qovurg'a tagida osilib turgan ikki pog'onali muqarnas tirgak, orasi bo'yingacha chuqur (S81)
  if (tirgak && !Y.yengil) { const B = [0, 0.2, 0.24, 0.5, 0.76, 0.8], K = [[0, 0.93], [-0.42, 0.9], [-0.42, 0.52], [-0.8, 0.46], [-0.95, 0]], q0 = F(0)[1] * R - rb, eski = Y.ich; Y.ich = (X, H, Z) => (hypot(X - x, Z - z) < rb + 0.12 ? 0.085 : 0); Y.tur(tirgak, 4, N * 6, (i, j) => { const t = Math.floor(j / 6) + B[j % 6], oldi = j % 6 > 1 && j % 6 < 5, s = i > 1 && oldi ? 0.5 + (B[j % 6] - 0.5) * 0.62 + Math.floor(j / 6) : t, a = 2 * PI * s / N, r = rb + (oldi ? q0 * K[i][1] : 0.01); return [x + r * sin(a), y0 - 0.07 + K[i][0], z + r * cos(a), t * 0.5, 0.25 + K[i][0] * 0.5]; }, { halqa: true, ag: true }); Y.ich = eski; }
}

// Silliq gumbaz: K yon ko'rinishi ([balandlik, radius] ulushda, 1 = eng keng joyi); y0 tagi, H bo'yi, R radiusi
function gumbazS(Y, x, z, y0, H, R, K, { mat = 'gumbaz-silliq', n = 64, nt = 22 } = {}) { if (Y.yengil) { n = 24; nt = 9; } const F = silliqEgri(K), P = []; for (let i = 0; i <= nt; i++) { const [h, r] = F(i / nt); P.push([y0 + h * H, max(0.02, r * R)]); } Y.aylana(mat, x, z, P, { n, r: R, v0: y0 }); }
// Tillakori gumbazlari (suratdan): katta gumbaz va burchak minorachasining gumbazi
export const SILLIQ = [[0, 0.985], [0.12, 0.998], [0.27, 1.0], [0.397, 0.981], [0.543, 0.91], [0.65, 0.79], [0.76, 0.605], [0.86, 0.36], [0.94, 0.155], [1, 0.012]], KICHIK = [[0, 1], [0.12, 1.0], [0.27, 0.97], [0.45, 0.9], [0.63, 0.75], [0.78, 0.54], [0.9, 0.29], [0.97, 0.1], [1, 0.015]];

// Tepalik (qubba): kichik shar va uchi
export function qubba(Y, x, z, y, h = 1, mat = 'gumbaz-silliq') { const K = [[0, 0.24], [0.1, 0.17], [0.26, 0.09], [0.4, 0.09], [0.47, 0.16], [0.58, 0.24], [0.7, 0.265], [0.83, 0.22], [0.93, 0.1], [1, 0.012]].map(q => [y + q[0] * h, q[1] * h * 0.95]); Y.aylana(mat, x, z, K, { n: Y.yengil ? 6 : 14, en: 1 }); }

// Tillakorining oltin uchi: pastida shar, ustida halqali nayza (suratdan 1,25 m)
export function tillaUch(Y, x, z, y, h = 1.25, mat = Y.bor('tilla', 'gisht')) { Y.aylana(mat, x, z, [[-0.02, 0.11], [0.06, 0.1], [0.12, 0.17], [0.2, 0.19], [0.3, 0.13], [0.38, 0.055], [0.46, 0.09], [0.52, 0.05], [0.62, 0.065], [0.66, 0.035], [0.8, 0.03], [1, 0.008]].map(q => [y + q[0] * h, q[1] * h]), { n: Y.yengil ? 6 : 12 }); }

// Muqarnasli yarim gumbaz: tokchaning tepasi. O'qi m, og'zi d0 da, chuqurligi c, yelkasi hs, uchi hb; yarim eni ravoq chizig'iga teng
export function yarimGumbaz(y, m, en, hs, hb, d0, c, { qator = 6, N = 12, mat = 'muqarnas', katak = 6, ni = 4 } = {}) {
  const R = ravoqYarim(en, hb - hs, 40), W = h => { for (let i = 1; i < R.length; i++) if (R[i][1] >= h) { const a = R[i - 1], b = R[i], t = (h - a[1]) / (b[1] - a[1] || 1); return a[0] + (b[0] - a[0]) * t; } return 0; }; if (y.Y.yengil) { qator = 1; ni = 5; katak = 1; N = 8; }
  for (let q = 0; q < qator; q++) {
    const J = max(4, round(N * (1 - 0.55 * q / qator))) * katak, ha = (hb - hs) * q / qator, hc = (hb - hs) * (q + 1) / qator, wa = W(ha) * (q ? 1.02 : 1), wc = W(hc) * 0.97;
    y.tur(mat, ni, J, (i, j) => { const f = ((j / katak + (q % 2) * 0.5) % 1 + 1) % 1, p = katak > 1 ? abs(2 * f - 1) : 0.5, v = i / ni, S = qator > 1 ? v ** (0.6 + 3 * (1 - p * p)) : (wa - W(ha + (hc - ha) * v)) / (wa - wc || 1), w = wa + (wc - wa) * S, a = PI * j / J, k = (w / en) ** 0.85; return [m + w * cos(a), hs + ha + (hc - ha) * v, d0 - c * k * sin(a), j / katak * 0.5, (q + v) * 0.5]; }, { ag: true });
  }
}

// Marmar etak: s0..s1, balandligi H; poyi 0,5 m gacha 0,28 chiqqan. Ikki cheti yopiladi (chap, ong)
export function etak(y, s0, s1, H = 2.69, { d = 0.1, poy = 0.28, ph = 0.5, h0 = 0, chap = true, ong = true, mat = 'izora', karniz = 0 } = {}) {
  if (y.Y.yengil) { y.tort(mat, s0, h0, s1, H, d, { v0: h0 }); return; }
  y.tort(mat, s0, h0 + ph, s1, H - 0.05, d, { v0: h0 }); y.tasma(mat, [[s0, H - 0.05], [s1, H - 0.05]], [[s0, H], [s1, H]], [d, 0.0]); y.tort(mat, s0 - (chap ? poy - d : 0), h0, s1 + (ong ? poy - d : 0), h0 + ph - 0.05, poy, { v0: h0 }); y.tasma(mat, [[s0, h0 + ph - 0.05], [s1, h0 + ph - 0.05]], [[s0, h0 + ph], [s1, h0 + ph]], [poy, d]);
  if (karniz) { const a = H - 0.42, b = H - 0.14, e = d + karniz; y.tort(mat, s0, a, s1, b, e, { v0: a }); y.tasma(mat, [[s0, b], [s1, b]], [[s0, b + 0.07], [s1, b + 0.07]], [e, d]); y.chet(mat, [[s1, a], [s0, a]], e, d); if (chap) y.chet(mat, [[s0, a], [s0, b]], e, -0.3); if (ong) y.chet(mat, [[s1, b], [s1, a]], e, -0.3); }
  if (chap) { y.chet(mat, [[s0, h0 + ph], [s0, H]], d, -0.3); y.chet(mat, [[s0 - poy + d, h0], [s0 - poy + d, h0 + ph]], poy, -0.3); } if (ong) { y.chet(mat, [[s1, H], [s1, h0 + ph]], d, -0.3); y.chet(mat, [[s1 + poy - d, h0 + ph], [s1 + poy - d, h0]], poy, -0.3); }
}
// Ravoq og'zining burchagi: fasad etagi bilan ichki etak qiya kesikda uchrashadi, guldon-ustun shu kesikka yarmigacha botib turadi, tagida ikkala etakning poyini yopadigan bitta kursi. Soyali o'yiq ham, teshik ham qolmaydi.
// s: tomon, en: ravoqning yarim eni, ZP: fasad. old, ich: fasad va ichki etakning chiqishi; poy: ichki etak poyining chiqishi; kes: kesik; H: etak tepasi; kur: [tashqi cheti, oldi, tepasi, tagi]; karniz: [fasadniki, ichkiniki]. Fasad etagi en - ich + kes dan, ichkisi old - kes chuqurlikdan boshlanadi.
export function ravoqBurchak(Y, s, en, ZP, { old = 0.1, ich = 0.08, poy = 0.2, kes = 0.44, H = 2.69, kur: [x1, d1, h1, h0 = 0], karniz = null, mat = 'izora' }) {
  const P = new Yuz(Y, 0, ZP), a = en - ich, b = a + kes, c = en - poy, z0 = old - kes, q = (u, v) => (s > 0 ? [u, v] : [-v, -u]), tik = (x, y0, y1, ichki) => ((s > 0) === ichki ? [[s * x, y0], [s * x, y1]] : [[s * x, y1], [s * x, y0]]), [k0, k1] = q(c, x1), [t0, t1] = q(a, b + 0.2);
  (s > 0 ? new Yuz(Y, a, ZP + z0, -PI / 4) : new Yuz(Y, -b, ZP + old, PI / 4)).tort(mat, 0, h1 - 0.05, kes * Math.SQRT2, H, 0, { v0: h0 }); P.tort(mat, k0, h0, k1, h1, d1, { v0: h0 }); P.chet(mat, tik(c, h0, h1, true), d1, z0 - 0.02); P.chet(mat, tik(x1, h0, h1, false), d1, 0);
  Y.yotiq(mat, k0, ZP + z0 - 0.02, k1, ZP + d1, h1); Y.yotiq(mat, t0, ZP + z0, t1, ZP, H); if (karniz && !Y.yengil) { const [u, v] = q(a - karniz[1], a); P.chet(mat, tik(b, H - 0.42, H - 0.14, true), old + karniz[0], old); P.tort(mat, u, H - 0.42, v, H - 0.14, z0); }
}
// Hoshiya bo'lagi: naqshi uzunasiga ketadi (U uzunasi bo'ylab, V eni bo'ylab). Uzun tomoni o'zi aniqlanadi; naqshning butun eni bo'lakka sig'adi. butun: uzunasiga ham butun marta (ikki uchi bir xil joyda tugaydi).
export function bolak(y, mat, s0, h0, s1, h1, d = 0, butun = false) { const [e, v] = y.Y.naqsh.olcham(y.Y.almash[mat] || mat), W = s1 - s0, H = h1 - h0, L = W > H ? W : H, k = v / (W > H ? H : W), n = max(1, round(L * k / e)), ku = butun ? n * e / L : k; if (W > H) y.tort(mat, s0, h0, s1, h1, d, { u0: butun ? s0 : (s0 + s1) / 2, v0: h0, ku, kv: k }); else y.tasma(mat, [[s1, h0], [s1, h1]], [[s0, h0], [s0, h1]], d, { ku, kv: k }); }
// Aylana belbog': minora yoki bo'yin bo'ylab hoshiya (naqshning butun eni sig'adi), chiq: bo'rtishi. r: radius yoki r(y)
export function belbog(Y, mat, x, z, a, b, r, { chiq = 0.05, n = 36, og = null } = {}) { const R = typeof r === 'function' ? r : () => r, [e, v] = Y.naqsh.olcham(Y.almash[mat] || mat), k = v / (b - a), ra = R(a), rb = R(b); Y.aylana(mat, x, z, chiq ? [[a, ra - 0.01], [a, ra + chiq], [b, rb + chiq], [b, rb - 0.01]] : [[a, ra], [b, rb]], { n: Y.yengil ? 16 : n, nU: max(1, round(2 * PI * ra * k / e)), ogish: og, VV: chiq ? [0, 0, v, v] : [0, v] }); }
// Tik chiziqdagi pog'ona: o'qqa (s = 0) qaragan ingichka devor, d0 chuqurlikdan d1 gacha
export function tikChet(y, mat, s, h0, h1, d0, d1) { y.chet(mat, s > 0 ? [[s, h0], [s, h1]] : [[s, h1], [s, h0]], d0, d1); }
export { Yuz };