// Shahar relyefi va yo'l holati: BITTA manba. Yer, yo'l, bino, daraxt, chiroq, suv va mashina fizikasi hammasi shu ikki funksiyadan oladi.

//   balandlik(x, y)  -> yerning balandligi, metr. Registon maydoni 0. x sharqqa, y shimolga (o'yin fizikasidagi va heightAt dagi xarita koordinatasi, sahnadagi z emas: z = -y).
//   qoplama(x, y)    -> { turi, kod, ushlash, notekis, qarshilik }. turi: 'asfalt' | 'yamoq' | 'plitka' | 'tosh' | 'tuproq' | 'maysa' | 'beton' | 'shag\'al'; kod: 0..7 (shu tartibda, solishtirish tez);
//                       ushlash: 0..1, quruq asfaltga nisbatan; notekis: metr, notekislikning kvadratik o'rtachasi (balandligi emas); qarshilik: dumalash qarshiligining asfaltdan ortig'i, m/s2.
//                       Obyekt oldindan yasalgan va o'zgarmas: nusxa olish shart emas.
//   qiyalik(x, y, o) -> o[0] = sharqqa qiyalik, o[1] = shimolga qiyalik (0,05 = 5 %), qaytargani balandlik. Bitta chaqiriqda uchalasi: to'rtta balandlik ayirmasidan arzon va aniq.
//   gadir(x, y)      -> shu nuqtadagi notekislikning o'zi, metr (o'rtachasi 0); betonda har 6 m da plita choki ham shu yerda. G'ildirak balandligi = balandlik + qoplama balandligi (0,14 yo'lda) + gadir.

// Hammasi sinxron, obyekt yaratmaydi. Ma'lumot fayli relyef2.bin modul yuklanayotganda o'qiladi: import tugagan paytda tayyor.
// Sirt: 1025 x 1025 nuqtali to'r (3,35 x 2,87 m) ustida kubik B-spline: qiyalik ham, uning o'zgarishi ham uzluksiz (ikki tomonlama interpolyatsiyada har 3 metrda qiyalik sakrab, mashinani silkitardi).
import * as THREE from 'three';
import { BOUNDS, WIDTH, DEPTH, clamp, hash2, vnoise } from '../util.js';
import { heightAt as eskiYer } from '../terrain.js?asl=1';

const X0 = BOUNDS.minX, Y0 = BOUNDS.minY;
export const RELYEF = { bor: false, manba: 'relyef2.bin topilmadi: eski qo\'lda qo\'yilgan tepaliklar', litsenziya: '', taxminiy: true, sana: '' };   // sahifa yoki sinov ko'rsatishi uchun

// ---------- navbat ----------
// Uzun ish bo'lib bajariladi: generator har kichik bo'lakdan keyin `yield` qiladi, bolib() esa BOLAK ms o'tgach navbatdagi kadr chizilishini kutadi (yuklash ekrani qimirlab turadi, videokartada
// chizish navbati ham yig'ilib qolmaydi). Sahifa ko'rinmay turgan bo'lsa kadr chaqirilmaydi, shunda 60 ms dan keyin davom etadi.
const BOLAK = 24, nafas = () => new Promise(h => { const c = new MessageChannel(), t = setTimeout(h, 60); c.port1.onmessage = () => { c.port1.close(); clearTimeout(t); h(); }; requestAnimationFrame(() => c.port2.postMessage(0)); });
export async function bolib(g) { for (let t = performance.now(); ;) { const r = g.next(); if (r.done) return r.value; if (performance.now() - t > BOLAK) { await nafas(); t = performance.now(); } } }
export function birdan(g) { for (; ;) { const r = g.next(); if (r.done) return r.value; } }

// ---------- ma'lumot ----------
// relyef2.bin: relyef.bin ning internet uchun siqilgani (MB o'rniga 0,27 MB). Har katak 13 qo'shnisidan bashorat qilinadi, qolgan xatosi moslashuvchan arifmetik kodda.
// Z: chetiga qo'shimcha qatorlari bor to'r (tepada 3 qator, chapda 3, o'ngda 2 ustun), qiymati s.birlik metrda.
function* ochishQatorlab(b) {
  const n = new DataView(b).getUint32(4, true), s = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), nx = s.nx, ny = s.ny, W = nx + 5, K = new Int16Array(b, 8 + n, 156), kod = new Uint8Array(b, 8 + n + 312);
  const Z = new Int32Array(W * (ny + 3)), E = new Int32Array(Z.length), D = new Int8Array(Z.length), P = new Uint16Array(2048).fill(32768), Q = new Uint16Array(2048).fill(32768), H = [(kod[0] << 24 | kod[1] << 16 | kod[2] << 8 | kod[3]) >>> 0, 0xffffffff, 4];
  const qator = j => {
    const o = (j + 3) * W + 3; let [ko, or, y] = H; if (j) Z[o - 1] = Z[o - 2] = Z[o - 3] = Z[o - W];
    for (let i = 0; i < nx; i++) {
      const x = o + i, u = x - W, a = 2 * (E[x - 1] + E[u]) + E[u - 1] + E[u + 1] + E[x - 2] + E[u - W] + 1, q = 31 - Math.clz32(a); let c = q ? 2 * q + (a >> q - 1 & 1) : 0; if (c > 23) c = 23;
      let v = Z[x - 1];
      if (j) { const k = (q < 12 ? q : 11) * 13, w = u - W; v = K[k] * v + K[k + 1] * Z[u] + K[k + 2] * Z[u - 1] + K[k + 3] * Z[u + 1] + K[k + 4] * Z[x - 2] + K[k + 5] * Z[w] + K[k + 6] * Z[u - 2] + K[k + 7] * Z[w - 1] + K[k + 8] * Z[u + 2] + K[k + 9] * Z[w + 1] + K[k + 10] * Z[w - 2] + K[k + 11] * Z[x - 3] + K[k + 12] * Z[w - W] + 2048 >> 12; }
      let k = c, h = 0, m = 0, g = 0, l = 0, r = 0;                      // h: nima o'qilyapti (0 mi, ishorasi, darajasi, uchta kattalik bosqichi)
      for (; ;) {
        const p = P[k], e = Q[k], f = (or >>> 16) * (p + e >> 1); let bit = 0;
        if (ko < f) { or = f; P[k] = p + (65536 - p >> 4); Q[k] = e + (65536 - e >> 7); } else { bit = 1; ko -= f; or -= f; P[k] = p - (p >> 4); Q[k] = e - (e >> 7); }
        while (or < 16777216) { ko = (ko * 256 + kod[y++]) % 4294967296; or *= 256; }
        if (h === 2) { if (bit && ++l < 15) { k++; continue; } m = 1; if (!l) break; h = 3; k = 448 + c * 16 + l; }
        else if (h === 0) { if (!bit) break; h = 1; k = 45 + D[x - 1] * 9 + D[u] * 3 + D[u + 1]; }
        else if (h === 1) { g = bit; h = 2; k = 64 + c * 16; }
        else if (h === 3) { m = 2 + bit; if (l === 1) break; h = 4; k = 832 + (c >> 1) * 32 + l * 2 + bit; }
        else { m = m * 2 + bit; if (h === 4) { h = 5; r = l - 2; } if (--r < 0) break; k = 1216 + l * 16 + r; }
      }
      if (m) { E[x] = m; D[x] = g ? 1 : -1; v += g ? m : -m; } Z[x] = v;
    }
    Z[o + nx] = Z[o + nx + 1] = Z[o + nx - 1]; H[0] = ko; H[1] = or; H[2] = y;
    if (!j) for (let r = 0; r < 3; r++) { Z.copyWithin(r * W, 3 * W, 4 * W); Z[r * W] = Z[r * W + 1] = Z[r * W + 2] = Z[o]; }
  };
  for (let j = 0; j < ny; j++) { qator(j); if ((j & 7) === 7) yield; }
  return { s, Z, W };
}
export const ochish = b => bolib(ochishQatorlab(b));

let N = 257, A = null;                                                  // N: to'r nuqtalari (har o'qda), A: chetiga qo'shilgan to'r (past tomoniga 1, baland tomoniga 2 qator)
{
  let q = null;
  try {
    // window.__relyef2: sahifa <head> da boshlab qo'ygan so'rov (oyin/index.html): baytlar yoki null (olinmagan bo'lsa shu yerda qayta so'raladi)
    const olish = async () => { const j = await fetch(new URL('./relyef2.bin?v=1', import.meta.url)); if (!j.ok) throw new Error('HTTP ' + j.status); return j.arrayBuffer(); };
    const { s, Z, W } = await ochish(await globalThis.__relyef2 || await olish()); globalThis.__relyef2 = null;
    if (s.v !== 2 || s.nx !== s.ny || Math.abs(s.x0 - X0) > 0.01 || Math.abs(s.y0 - Y0) > 0.01 || Math.abs(s.sx * (s.nx - 1) - WIDTH) > 0.01 || Math.abs(s.sy * (s.ny - 1) - DEPTH) > 0.01) throw new Error('relyef2.bin shu xaritaga mos emas');
    N = s.nx; q = (i, j) => Z[(j + 3) * W + 3 + i] * s.birlik;
    Object.assign(RELYEF, { bor: true, manba: s.manba || '', litsenziya: s.litsenziya || '', taxminiy: s.taxminiy !== false, sana: s.sana || '', registon: s.registon, son: s.son });
  } catch (x) { console.warn('relyef yuklanmadi, eski tepaliklar qoladi:', x.message || x); q = (i, j) => eskiYer(X0 + WIDTH * i / (N - 1), Y0 + DEPTH * j / (N - 1)); }
  A = new Float32Array((N + 3) * (N + 3));
  for (let j = 0; j < N + 3; j++) for (let i = 0; i < N + 3; i++) A[j * (N + 3) + i] = q(clamp(i - 1, 0, N - 1), clamp(j - 1, 0, N - 1));
}
const H = A, M = N + 3, U = N - 1, IX = U / WIDTH, IY = U / DEPTH;

// ---------- balandlik ----------
export function balandlik(x, y) {
  let u = (x - X0) * IX, v = (y - Y0) * IY;
  if (!(u > 0)) u = 0; else if (u > U) u = U;
  if (!(v > 0)) v = 0; else if (v > U) v = U;
  const i = u | 0, j = v | 0, a = u - i, b = v - j, p = 1 - a, q = 1 - b, k = j * M + i, k1 = k + M, k2 = k1 + M, k3 = k2 + M;
  const a0 = p * p * p / 6, a3 = a * a * a / 6, a1 = 2 / 3 - a * a * (1 - 0.5 * a), a2 = 1 - a0 - a1 - a3, b0 = q * q * q / 6, b3 = b * b * b / 6, b1 = 2 / 3 - b * b * (1 - 0.5 * b), b2 = 1 - b0 - b1 - b3;
  return b0 * (a0 * H[k] + a1 * H[k + 1] + a2 * H[k + 2] + a3 * H[k + 3]) + b1 * (a0 * H[k1] + a1 * H[k1 + 1] + a2 * H[k1 + 2] + a3 * H[k1 + 3])
    + b2 * (a0 * H[k2] + a1 * H[k2 + 1] + a2 * H[k2 + 2] + a3 * H[k2 + 3]) + b3 * (a0 * H[k3] + a1 * H[k3 + 1] + a2 * H[k3 + 2] + a3 * H[k3 + 3]);
}

// To'r uchun shu hisobning o'zi (natijasi bitma-bit bir xil): ustunlarning og'irligi bir marta hisoblanadi. xs: x lar; qaytgani f(y, o): o[i] = balandlik(xs[i], y)
export function balandlikTor(xs) {
  const n = xs.length, I = new Int32Array(n), C = new Float64Array(n * 4); for (let m = 0; m < n; m++) { let u = (xs[m] - X0) * IX; if (!(u > 0)) u = 0; else if (u > U) u = U; const i = u | 0, a = u - i, p = 1 - a, a0 = p * p * p / 6, a3 = a * a * a / 6, a1 = 2 / 3 - a * a * (1 - 0.5 * a), a2 = 1 - a0 - a1 - a3; I[m] = i; C[m * 4] = a0; C[m * 4 + 1] = a1; C[m * 4 + 2] = a2; C[m * 4 + 3] = a3; }
  return (y, o) => {
    let v = (y - Y0) * IY; if (!(v > 0)) v = 0; else if (v > U) v = U; const j = v | 0, b = v - j, q = 1 - b, b0 = q * q * q / 6, b3 = b * b * b / 6, b1 = 2 / 3 - b * b * (1 - 0.5 * b), b2 = 1 - b0 - b1 - b3;
    for (let m = 0, c = 0; m < n; m++, c += 4) { const k = j * M + I[m], k1 = k + M, k2 = k1 + M, k3 = k2 + M, a0 = C[c], a1 = C[c + 1], a2 = C[c + 2], a3 = C[c + 3];
      o[m] = b0 * (a0 * H[k] + a1 * H[k + 1] + a2 * H[k + 2] + a3 * H[k + 3]) + b1 * (a0 * H[k1] + a1 * H[k1 + 1] + a2 * H[k1 + 2] + a3 * H[k1 + 3])
        + b2 * (a0 * H[k2] + a1 * H[k2 + 1] + a2 * H[k2 + 2] + a3 * H[k2 + 3]) + b3 * (a0 * H[k3] + a1 * H[k3 + 1] + a2 * H[k3 + 2] + a3 * H[k3 + 3]); }
  };
}

export function qiyalik(x, y, o) {
  let u = (x - X0) * IX, v = (y - Y0) * IY;
  if (!(u > 0)) u = 0; else if (u > U) u = U;
  if (!(v > 0)) v = 0; else if (v > U) v = U;
  const i = u | 0, j = v | 0, a = u - i, b = v - j, p = 1 - a, q = 1 - b, k = j * M + i, k1 = k + M, k2 = k1 + M, k3 = k2 + M;
  const a0 = p * p * p / 6, a3 = a * a * a / 6, a1 = 2 / 3 - a * a * (1 - 0.5 * a), a2 = 1 - a0 - a1 - a3, b0 = q * q * q / 6, b3 = b * b * b / 6, b1 = 2 / 3 - b * b * (1 - 0.5 * b), b2 = 1 - b0 - b1 - b3;
  const c0 = -0.5 * p * p, c3 = 0.5 * a * a, c1 = a * (1.5 * a - 2), c2 = -c0 - c1 - c3, d0 = -0.5 * q * q, d3 = 0.5 * b * b, d1 = b * (1.5 * b - 2), d2 = -d0 - d1 - d3;
  const h0 = a0 * H[k] + a1 * H[k + 1] + a2 * H[k + 2] + a3 * H[k + 3], h1 = a0 * H[k1] + a1 * H[k1 + 1] + a2 * H[k1 + 2] + a3 * H[k1 + 3];
  const h2 = a0 * H[k2] + a1 * H[k2 + 1] + a2 * H[k2 + 2] + a3 * H[k2 + 3], h3 = a0 * H[k3] + a1 * H[k3 + 1] + a2 * H[k3 + 2] + a3 * H[k3 + 3];
  o[0] = IX * (b0 * (c0 * H[k] + c1 * H[k + 1] + c2 * H[k + 2] + c3 * H[k + 3]) + b1 * (c0 * H[k1] + c1 * H[k1 + 1] + c2 * H[k1 + 2] + c3 * H[k1 + 3])
    + b2 * (c0 * H[k2] + c1 * H[k2 + 1] + c2 * H[k2 + 2] + c3 * H[k2 + 3]) + b3 * (c0 * H[k3] + c1 * H[k3 + 1] + c2 * H[k3 + 2] + c3 * H[k3 + 3]));
  o[1] = IY * (d0 * h0 + d1 * h1 + d2 * h2 + d3 * h3);
  return b0 * h0 + b1 * h1 + b2 * h2 + b3 * h3;
}

// ---------- qoplama ----------
// Sonlar o'lchangan IRI dan (1 mm notekis = 0,81 m/km). notekis: [eng silliq, eng g'adir] ko'cha, metr; orasida besh pog'ona. Taxmin qolganlari: yamoq va plitkaning
// tutishi, maysaning tutishi va notekisligi, beton chokining chuqurligi va plitaning uzunligi. Tuproq quruq: tutishi 0,80 (o'yin sozlamasidagi eski son 0,72 edi).
// qarshilik: dumalash qarshiligi, m/s² (koeffitsient × 9,81). qarshilikTez: tezlik bilan qo'shiladigani, 29 km/soatdan boshlab to'liq (oyin/js/yer.js). Manbasi (maqolalarning qisqacha bayonidan,
// to'liq matni o'qilmagan): maysa qattiq va quruq 0,10, yumshoq va nam 0,23 (kichik traktor, Bangkok loy tuprog'i, researchgate.net/publication/288218298); yumshoq keng ATV
// shinasi kalta maysada 0,045-0,09 (Cambridge, DESIGN 2020, «Rolling resistance of ATV tyres in agriculture»); yengil mashina o'rtacha qattiq tuproqda 0,04-0,08, bo'sh qumda 0,2-0,4 (engineeringtoolbox.com).
// Maysa turganda 1,0 (quruq cheti), yurganda 2,0 (sug'orilgan cheti). Tezlikka bog'liqligi manbada yo'q, o'yin uchun olingan: bitta 2,0 bilan Damas 5 % tepaga o'zi chiqolmaydi, bitta 1,5 bilan esa Nexialar
// 77 km/soatdan maysada tezlashib ketaveradi.
export const YUZA = {
  asfalt: { ushlash: 1.00, notekis: [0.0020, 0.0060], qarshilik: 0 },
  yamoq: { ushlash: 0.95, notekis: [0.0060, 0.0140], qarshilik: 0.03 },
  plitka: { ushlash: 0.93, notekis: [0.0025, 0.0050], qarshilik: 0.02 },
  tosh: { ushlash: 0.85, notekis: [0.0100, 0.0200], qarshilik: 0.02 },
  tuproq: { ushlash: 0.80, notekis: [0.0080, 0.0240], qarshilik: 0.60 },
  maysa: { ushlash: 0.60, notekis: [0.0140, 0.0240], qarshilik: 1.00, qarshilikTez: 1.00 },
  beton: { ushlash: 1.00, notekis: [0.0030, 0.0060], qarshilik: 0 },
  "shag'al": { ushlash: 0.71, notekis: [0.0070, 0.0090], qarshilik: 0.07 },
};
export const CHOK = { plita: 6, en: 0.24, chuqur: 0.006 };              // beton: plita uzunligi, chokning yarim eni va chuqurligi, m. En 0,24: 50 km/soatda ham fizika qadami (1/120 s, 12 sm) uni sezadi
export const TURLAR = Object.keys(YUZA);                                // kod -> turi
const POG = 5, J = [];                                                  // J[kod * POG + pog'ona]: tayyor natijalar
TURLAR.forEach((turi, kod) => { const q = YUZA[turi]; for (let p = 0; p < POG; p++) J.push(Object.freeze({ turi, kod, ushlash: q.ushlash, qarshilik: q.qarshilik, qarshilikTez: q.qarshilikTez || 0, notekis: +(q.notekis[0] + (q.notekis[1] - q.notekis[0]) * p / (POG - 1)).toFixed(5) })); });
const kodi = turi => TURLAR.indexOf(turi) * POG, YERK = kodi('tuproq') + 1, BETON = TURLAR.indexOf('beton');
//            sinf:  0 magistral     1               2               3 mahalla      4 xizmat       5 piyodalar    6 yo'lka       7 zina        8 tuproq yo'l      [turi, pog'ona dan, gacha]
const SINF = [['asfalt', 0, 2], ['asfalt', 0, 3], ['asfalt', 1, 4], ['yamoq', 0, 4], ['yamoq', 1, 4], ['plitka', 0, 2], ['plitka', 2, 4], ['tosh', 4, 4], ['tuproq', 1, 4]];
const TARTIB = [9, 8, 7, 5, 4, 6, 2, 3, 3];                             // ustma-ust yo'llardan qaysi biri tepada (sifat3/yol.js bilan bir xil)
const MAYDON = { grass: 'maysa', park: 'maysa', wood: 'maysa', orchard: 'maysa', pitch: 'maysa', scrub: 'maysa', market: 'plitka', plaza: 'plitka', sand: 'tuproq', ruins: 'tuproq', cemetery: 'tuproq', water: 'tuproq' };
const MTARTIB = ['sand', 'ruins', 'cemetery', 'scrub', 'grass', 'orchard', 'park', 'wood', 'pitch', 'market', 'plaza', 'water'];
const KAT = 12, KNX = Math.ceil(WIDTH / KAT), KNY = Math.ceil(DEPTH / KAT), MK = 2, MNX = Math.ceil(WIDTH / MK), MNY = Math.ceil(DEPTH / MK);
let S = null, SK = null, bosh = null, royxat = null, R = null;          // kesmalar, ularning kodi, kataklar, maydonlar rasmi (2 m)

// city: loadCity() natijasi, sites: planSites() natijasi. holat: ko'cha belgilaridan, yo'l raqami -> [turi, pog'ona 0..4] (relyef/data.js, city.holat); bo'lmasa toifadan (SINF).
export function qoplamaQur(city, sites, holat = null) {
  const s = [], k = [];
  city.roads.map((r, n) => n).filter(n => !(city.roads[n].fl & 2)).sort((a, b) => TARTIB[city.roads[b].cls] - TARTIB[city.roads[a].cls]).forEach(n => {
    const rd = city.roads[n], q = SINF[rd.cls], t = holat && holat[n], kd = t ? kodi(t[0]) + t[1] : kodi(q[0]) + Math.min(q[2], q[1] + Math.floor(hash2(n, 77) * (q[2] - q[1] + 1)));
    let yol = 0;                                                        // yo'l boshidan masofa: beton choklari burilishda ham bir tekis tursin
    for (let i = 0; i < rd.pts.length - 1; i++) {
      const a = rd.pts[i], b = rd.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), d0 = yol; yol += L;
      if (L < 0.01 || (rd.cls >= 4 && sites.plazaHit((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))) continue;
      s.push(a[0], a[1], dx / L, dy / L, L, rd.width / 2, d0); k.push(kd);
    }
  });
  for (const p of sites.pavings) { const f = p.frame; s.push(f.cx - f.fx * p.d / 2, f.cy - f.fy * p.d / 2, f.fx, f.fy, p.d, p.w / 2, 0); k.push(kodi('plitka') + 1 + 64); }      // 64: uchlari yumaloq emas
  S = new Float32Array(s); SK = Uint8Array.from(k);
  const n = SK.length, kx = x => clamp(Math.floor((x - X0) / KAT), 0, KNX - 1), ky = y => clamp(Math.floor((y - Y0) / KAT), 0, KNY - 1);
  // kesma qaysi kataklarga tegadi: katak markazidan kesmagacha masofa bilan (uzun qiya kesma keraksiz katakka yozilmaydi)
  const kez = f => { for (let j = 0; j < n; j++) {
    const o = j * 7, ax = S[o], ay = S[o + 1], dx = S[o + 2], dy = S[o + 3], L = S[o + 4], w = S[o + 5], z = w + KAT * 0.7072 + 0.01, bx = ax + dx * L, by = ay + dy * L;
    for (let y = ky(Math.min(ay, by) - w); y <= ky(Math.max(ay, by) + w); y++) for (let x = kx(Math.min(ax, bx) - w); x <= kx(Math.max(ax, bx) + w); x++) {
      const rx = X0 + (x + 0.5) * KAT - ax, ry = Y0 + (y + 0.5) * KAT - ay, t = clamp(rx * dx + ry * dy, SK[j] & 64 ? -w : 0, SK[j] & 64 ? L + w : L), qx = rx - dx * t, qy = ry - dy * t;
      if (qx * qx + qy * qy <= z * z) f(y * KNX + x, j);
    }
  } };
  bosh = new Uint32Array(KNX * KNY + 1); kez(c => { bosh[c + 1]++; });
  for (let i = 0; i < KNX * KNY; i++) bosh[i + 1] += bosh[i];
  royxat = new Uint16Array(bosh[KNX * KNY]); const uch = bosh.slice(0, KNX * KNY);
  if (n > 65535) throw new Error('kesma ko\'p: ' + n);
  kez((c, j) => { royxat[uch[c]++] = j; });
  // maydonlar: 2 metrlik rasm
  R = new Uint8Array(MNX * MNY).fill(kodi('tuproq') + 1); const xs = [];
  for (const tur of MTARTIB) for (const a of city.areas) {
    if (a.kind !== tur) continue;
    const halqa = [a.pts, ...a.holes], v = kodi(MAYDON[tur]) + 1; let y0 = Infinity, y1 = -Infinity;
    for (const p of a.pts) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    for (let j = Math.max(0, Math.ceil((y0 - Y0) / MK - 0.5)), e = Math.min(MNY - 1, Math.floor((y1 - Y0) / MK - 0.5)); j <= e; j++) {
      const y = Y0 + (j + 0.5) * MK; xs.length = 0;
      for (const h of halqa) for (let i = 0, m = h.length - 1; i < h.length; m = i++) { const p = h[i], q = h[m]; if ((p[1] > y) !== (q[1] > y)) xs.push(p[0] + (y - p[1]) * (q[0] - p[0]) / (q[1] - p[1])); }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) { const a0 = Math.max(0, Math.ceil((xs[i] - X0) / MK - 0.5)), a1 = Math.min(MNX - 1, Math.floor((xs[i + 1] - X0) / MK - 0.5)); if (a1 >= a0) R.fill(v, j * MNX + a0, j * MNX + a1 + 1); }
    }
  }
  return { kesma: n, yozuv: royxat.length };
}

let bo_y = 0;                                                            // izla() topgan yo'lda: yo'l boshidan masofa
function izla(x, y) {                                                   // J dagi raqam
  if (R === null) return YERK;
  const i = Math.floor((x - X0) / KAT), j = Math.floor((y - Y0) / KAT);
  if (!(i >= 0 && j >= 0 && i < KNX && j < KNY)) return YERK;
  for (let c = j * KNX + i, k = bosh[c], e = bosh[c + 1]; k < e; k++) {
    const n = royxat[k], o = n * 7, dx = S[o + 2], dy = S[o + 3], rx = x - S[o], ry = y - S[o + 1], L = S[o + 4], w = S[o + 5], kd = SK[n]; let t = rx * dx + ry * dy;
    if (t < 0) { if (kd & 64) continue; t = 0; } else if (t > L) { if (kd & 64) continue; t = L; }
    const qx = rx - dx * t, qy = ry - dy * t;
    if (qx * qx + qy * qy <= w * w) { bo_y = S[o + 6] + t; return kd & 63; }
  }
  return R[Math.min(MNY - 1, (y - Y0) / MK | 0) * MNX + Math.min(MNX - 1, (x - X0) / MK | 0)];
}
export function qoplama(x, y) { return J[izla(x, y)]; }

// Uch to'lqin uzunligi: 5,5 m (kuzov chayqaladi), 2,1 m va 0,8 m (g'ildirak sakraydi); qisqasi pastroq (haqiqiy yo'llardagidek: to'lqin qisqargan sari balandligi kamayadi).
// 3,772: yig'indining kvadratik o'rtachasi aynan `notekis` ga teng bo'lishi uchun.
export function gadir(x, y) {
  const q = J[izla(x, y)]; let h = q.notekis * 3.772 * ((vnoise(x / 5.5 + 71.3, y / 5.5 - 33.1) - 0.5) + 0.62 * (vnoise(x / 2.1 - 11.7, y / 2.1 + 5.9) - 0.5) + 0.38 * (vnoise(x / 0.8 + 3.3, y / 0.8 + 19.7) - 0.5));
  if (q.kod === BETON) { const u = bo_y / CHOK.plita, s = Math.abs(u - Math.round(u)) * CHOK.plita; if (s < CHOK.en) h -= CHOK.chuqur * 0.5 * (1 + Math.cos(Math.PI * s / CHOK.en)); }
  return h;
}

// ---------- yer to'ri ----------
// Tekis joyda katta, egri joyda mayda uchburchak: to'r ikkiga bo'linib boradi (RTIN), tirqish qolmaydi. xato: to'r chinakam sirtdan ko'pi bilan taxminan shuncha metr farq qiladi.
// Natija: bo'laklar (kamera ko'rmagani chizilmaydi), har birida position, normal (sirtning aniq qiyaligidan), uv (eski yer to'ri bilan bir xil).
export function yerTori(xato, bolak) { return birdan(yerToriBolib(xato, bolak)); }
export function* yerToriBolib(xato = 0.03, bolak = 4) {
  const n = N - 1, W = N, K = new Float32Array(W * W), E = new Float32Array(W * W), abs = Math.abs, max = Math.max;
  if (n & (n - 1)) throw new Error('to\'r 2^k + 1 emas');
  const silliq = j => { for (let i = 0; i < W; i++) { const k = j * M + i, m = k + M, r = m + M; K[j * W + i] = (H[k] + H[k + 2] + H[r] + H[r + 2] + 4 * (H[k + 1] + H[m] + H[m + 2] + H[r + 1]) + 16 * H[m + 1]) / 36; } };
  for (let j = 0; j < W; j++) { silliq(j); if ((j & 63) === 63) yield; }
  const T = n / bolak;
  for (let s = 1; s < T; s *= 2) {
    const q = 2 * s, h = s >> 1;
    const qirraOrta = j => { for (let i = (j / s) & 1 ? 0 : s; i <= n; i += q) {                                         // qirra o'rtalari: gipotenuza gorizontal (j juft) yoki vertikal
      const k = j * W + i, d = (j / s) & 1 ? s * W : s; let e = abs(K[k] - 0.5 * (K[k - d] + K[k + d]));
      if (h) { if (j > 0) { if (i > 0) e = max(e, E[k - h * W - h]); if (i < n) e = max(e, E[k - h * W + h]); } if (j < n) { if (i > 0) e = max(e, E[k + h * W - h]); if (i < n) e = max(e, E[k + h * W + h]); } }
      E[k] = e;
    } }, markaz = j => { for (let i = s; i < n; i += q) {                                                                // kvadrat markazlari: gipotenuza diagonal
      const k = j * W + i, d = (((i - s) / q + (j - s) / q) & 1) ? s * W - s : s * W + s;
      E[k] = max(abs(K[k] - 0.5 * (K[k - d] + K[k + d])), E[k - s], E[k + s], E[k - s * W], E[k + s * W]);
    } };
    for (let j = 0, m = 0; j <= n; j += s) { qirraOrta(j); if ((++m & 31) === 0) yield; }
    for (let j = s, m = 0; j < n; j += q) { markaz(j); if ((++m & 31) === 0) yield; }
  }
  const nomer = new Int32Array(W * W).fill(-1), out = [], g = [0, 0], MAYDA = 0.04; let soni = 0, mayda = 0;
  for (let bj = 0; bj < bolak; bj++) for (let bi = 0; bi < bolak; bi++) {
    const ix = [], ui = [], uj = [], uk = [], qirra = new Map(), x0 = bi * T, y0 = bj * T, x1 = x0 + T, y1 = y0 + T;
    const uch = k => { let v = nomer[k]; if (v < 0) { v = nomer[k] = ui.length; const i = k % W; ui.push(i); uj.push((k - i) / W); uk.push(k); } return v; };
    // Supa va jar chetida sirt to'rning ikki qo'shni nuqtasi orasida ham egiladi (0,3 m gacha): bunday qirraning o'rtasiga yana bitta nuqta. Qaror faqat qirraning o'ziga
    // qarab qilinadi, shuning uchun qo'shni uchburchakda ham, qo'shni bo'lakda ham bir xil chiqadi: tirqish qolmaydi.
    const orta = (k1, k2) => {
      const i1 = k1 % W, i2 = k2 % W, j1 = (k1 - i1) / W, j2 = (k2 - i2) / W; if (abs(i1 - i2) > 1 || abs(j1 - j2) > 1) return -1;
      const i = (i1 + i2) / 2, j = (j1 + j2) / 2; if (abs(balandlik(X0 + WIDTH * i / n, Y0 + DEPTH * j / n) - (K[k1] + K[k2]) / 2) <= MAYDA) return -1;
      const q = k1 < k2 ? k1 * W * W + k2 : k2 * W * W + k1; let v = qirra.get(q); if (v === undefined) { v = ui.length; ui.push(i); uj.push(j); qirra.set(q, v); mayda++; } return v;
    };
    const bol = (ax, ay, bx, by, cx, cy) => {
      const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
      if (abs(ax - cx) + abs(ay - cy) > 1 && E[my * W + mx] > xato) { bol(cx, cy, ax, ay, mx, my); bol(bx, by, cx, cy, mx, my); return; }
      const k = [ay * W + ax, cy * W + cx, by * W + bx], v = k.map(uch), o = [orta(k[0], k[1]), orta(k[1], k[2]), orta(k[2], k[0])], s = (o[0] >= 0) + (o[1] >= 0) + (o[2] >= 0);
      if (s === 0) ix.push(v[0], v[1], v[2]);
      else if (s === 3) ix.push(v[0], o[0], o[2], o[0], v[1], o[1], o[2], o[1], v[2], o[0], o[1], o[2]);
      else { const e = o.findIndex(q => (q >= 0) === (s === 1)), a = v[e], b = v[(e + 1) % 3], c = v[(e + 2) % 3], p = o[(e + 1) % 3], q = o[(e + 2) % 3]; if (s === 1) ix.push(a, o[e], c, o[e], b, c); else ix.push(a, b, p, a, p, q, q, p, c); }
    };
    if ((bi + bj) & 1) { bol(x1, y0, x0, y1, x1, y1); bol(x0, y1, x1, y0, x0, y0); } else { bol(x0, y0, x1, y1, x1, y0); bol(x1, y1, x0, y0, x0, y1); }
    yield; const m = ui.length, P = new Float32Array(m * 3), Q = new Float32Array(m * 3), V = new Float32Array(m * 2);
    for (const k of uk) nomer[k] = -1;
    for (let v = 0; v < m; v++) {
      const i = ui[v], j = uj[v], x = X0 + WIDTH * i / n, y = Y0 + DEPTH * j / n, h = qiyalik(x, y, g), l = 1 / Math.hypot(g[0], 1, g[1]);
      P[v * 3] = x; P[v * 3 + 1] = h; P[v * 3 + 2] = -y; Q[v * 3] = -g[0] * l; Q[v * 3 + 1] = l; Q[v * 3 + 2] = g[1] * l; V[v * 2] = i / n; V[v * 2 + 1] = j / n;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(V, 2));
    geo.setIndex(m > 65535 ? new THREE.BufferAttribute(Uint32Array.from(ix), 1) : new THREE.BufferAttribute(Uint16Array.from(ix), 1)); geo.computeBoundingSphere();
    out.push(geo); soni += ix.length / 3; yield;
  }
  return { bolaklar: out, uchburchak: soni, mayda };
}
