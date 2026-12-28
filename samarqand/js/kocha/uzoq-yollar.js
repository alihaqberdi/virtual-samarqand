// Yangi ko'cha ko'rinishida (js/kocha/) halqadan uzoqdagi ko'chalar. Halqa.js yon ko'chaga YON_M (130 m) gacha asfalt tasmasi quradi; undan nari faqat yer rasmidagi bo'yoq qolardi
// (0,84 m li piksel, tusi tuproqqa aralashgan): haydab borayotganda asfalt birdan tugagandek ko'rinardi. Bu fayl o'sha tasmaning o'zini butun xaritaga davom ettiradi: material, kesim, balandlik
// qoidasi, qator chiziqlari va rasm bo'laklash bitta, faqat to'ri siyrak (tekis joyda qatorlar orasi 8 m gacha). Shuning uchun chegarada na tus, na chet, na yorug'lik o'zgaradi: chok qolmaydi.
// Ulanishi, halqa.js da 'yon' tasmalaridan keyin:
//   import { uzoqYollar } from '../uzoq/yollar.js';
//   for (const g of uzoqYollar({ yollar: asl.roads, sites: xom, yol, eni, YON_M, KS, son })) QOSH(g, yM, 'uzoq');
// va yuzaOl da yon ko'chaning balandligi hamma joyda bitta (chegarada g'ildirak 6 sm pastga tushmasin):  javob(0.066 - 0.012 * b.d / b.yarim, 0)
import * as THREE from 'three';
import { heightAt } from '../terrain.js';
import { BOUNDS } from '../util.js';

export const UZOQ = {
  vatar: 0.008,        // m: ikki qator orasida yo'l chinakam balandlikdan ko'pi bilan shuncha og'adi. Yer to'rining xatosi 0,03 m, tasmaning cheti yerdan 0,054 m baland: yer hech qayerda chiqib qolmaydi
  yon: 0.04,           // m: burilishda chetining og'ishi
  eng: 8,              // m: qatorlar orasi ko'pi bilan
  ulan: 4, past: 0.012, // yaqin tasma tagiga necha metr kiradi va u yerda qancha pastroq turadi (ustma-ust joyda miltillamasin)
  katak: 1024,         // m: bitta mesh shuncha joyni oladi (128 ga karrali). Tasma yengil (butun xaritada 140 ming uchburchak), chizish buyrug'i qimmatroq: 384 da 88 ta mesh kadriga 0,3-0,4 ms qo'shgan edi
  bolak: 170,          // m: uzun ko'cha shunday bo'laklarga bo'linib o'z katagiga tushadi
  chorraha: 6,         // m: eni shundan katta ko'cha kesib o'tgan joyda keng ko'chaning chizig'i uziladi
  tag: 0.035,          // m: chorrahada tor ko'chaning tasmasi kengining tagida shuncha past yotadi (aks holda uning changli cheti keng ko'cha ustida jigarrang yo'l bo'lib ko'rinadi)
};
// Qator chizig'i eni 12 m dan boshlab (halqa.js dagi nq bilan bitta): qatorlar soni, 0: chiziqsiz
export const qatorlar = e => e >= 12 ? 2 * Math.max(1, Math.round(e / 6.6)) : 0;
// Yo'l rasmi va uzuq chiziqning boshlanishi: city.roads dagi nomer-yo'lning boshidan s metr naridagi nuqtada aST.x. Yaqin tasma ham shu qoidadan olsa, yoriq, yamoq va chiziq chegaradan uzilmay o'tadi.
// 9600 = 100 x 96: rasmning davri 96 m, shuning uchun ko'rinish o'zgarmaydi, lekin qiymat halqanikidan (0..1920) tashqarida: halqaning zebrasi va burilishlari (uZeb, uBur) bu ko'chaga chizilmaydi
export const rasmBoshi = (nomer, s, KS = 1) => 9600 + nomer * 37.31 % 96 + s * KS;

// Ko'chalar kesishadigan joylar. chiziqsiz(x, y, T, nomer): keng ko'chaning shu nuqtasida chorraha bormi (chizig'i uzilsin). tagida(x, y, T, nomer, en, uch): shu nuqtani ustunroq ko'cha yopganmi
// (tasma pastga tushsin). Ustun: kengrog'i; eni teng bo'lsa kesib o'tib ketgani, ikkalasi ham o'tib ketsa ro'yxatda oldin turgani. T: o'z yo'nalishi (birlik), uch: shu nuqta o'z ko'chasining uchidami
export function kesishma(yollar) {
  const KT = 40, K = new Map(); yollar.forEach((r, n) => { if (r.cls > 4 || (r.fl & 2)) return; const m = r.pts.length; for (let i = 1; i < m; i++) { const [ax, ay] = r.pts[i - 1], [bx, by] = r.pts[i], L = Math.hypot(bx - ax, by - ay); if (L < 0.01) continue; const h = r.width / 2, k = h + 4, q = { n, ax, ay, ux: (bx - ax) / L, uy: (by - ay) / L, L, h, en: r.width, katta: r.cls <= 2, bosh: i === 1, oxir: i === m - 1 }; for (let u = Math.floor((Math.min(ax, bx) - k) / KT); u <= Math.floor((Math.max(ax, bx) + k) / KT); u++) for (let v = Math.floor((Math.min(ay, by) - k) / KT); v <= Math.floor((Math.max(ay, by) + k) / KT); v++) { const j = u * 4096 + v, a = K.get(j); if (a) a.push(q); else K.set(j, [q]); } } });
  const bor = (x, y) => K.get(Math.floor(x / KT) * 4096 + Math.floor(y / KT)) || [], burchak = (T, q) => Math.abs(T[0] * q.uy - T[1] * q.ux);
  return {
    chiziqsiz(x, y, T, nomer) { for (const q of bor(x, y)) { if (q.n === nomer || q.en < UZOQ.chorraha || burchak(T, q) < 0.42) continue; const a = x - q.ax, b = y - q.ay, t = Math.max(0, Math.min(q.L, a * q.ux + b * q.uy)); if (Math.hypot(a - q.ux * t, b - q.uy * t) < q.h + (q.katta ? 4 : 1.5)) return true; } return false; },
    tagida(x, y, T, nomer, en, uch) { for (const q of bor(x, y)) { if (q.n === nomer || q.en < en - 0.3) continue; const a = x - q.ax, b = y - q.ay, t = a * q.ux + b * q.uy; if (t < 0 || t > q.L || Math.abs(a * q.uy - b * q.ux) > q.h - 0.25 || burchak(T, q) < 0.35) continue; if (q.en > en + 0.3 || ((t > 1 || !q.bosh) && (t < q.L - 1 || !q.oxir) && (uch || q.n < nomer))) return true; } return false; },
  };
}

// yollar: city.roads; sites: yodgorliklar (to'shama ustidagi tor yo'lak chizilmasin, eski city.js dagidek); yol: halqa o'qi (YopiqYol); eni(s): halqa asfaltining eni; YON_M: yaqin tasmalar chegarasi;
// KS: rasm qadami. Qaytaradi: BufferGeometry ro'yxati (position, normal, aST, aTan, aYol), unda .chegara ham bor: [[x, y, yon (rad, tashqariga), eni], ...]
// uzoqYollar: birdan; uzoqYollar.bol(soz, nafas): xuddi shu, har ko'chadan keyin nafas() (ochilishda sahifa qotmasin)
export function uzoqYollar(soz) { const g = uzoqQ(soz); for (; ;) { const r = g.next(); if (r.done) return r.value; } }
uzoqYollar.bol = async (soz, nafas) => { const g = uzoqQ(soz); for (; ;) { const r = g.next(); if (r.done) return r.value; await nafas(); } };
function* uzoqQ({ yollar, sites = null, yol, eni = () => 0, YON_M = 130, KS = 1, son = {} }) {
  const t0 = performance.now(), Z = UZOQ, G = new Map(), KES = kesishma(yollar), O8 = []; for (let i = 0; i < yol.p.length; i += Math.max(1, Math.round(8 / yol.h))) O8.push(yol.p[i]);
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9; for (const p of yol.p) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); } const K = YON_M + 9; bx0 -= K; bx1 += K; by0 -= K; by1 += K;
  // halqa.js dagi shartning o'zi (yol.yaqin(x, y, YON_M) yo'q), faqat ko'p joyda uni chaqirmasdan bilinadi: 8 m da bir olingan nuqtagacha masofa haqiqiysidan ko'pi bilan 4 m katta
  const narida = (x, y) => { if (x < bx0 || x > bx1 || y < by0 || y > by1) return true; let e = 1e12; for (const p of O8) { const a = p[0] - x, b = p[1] - y, d = a * a + b * b; if (d < e) e = d; } e = Math.sqrt(e); return e > YON_M + 8.5 ? true : e <= YON_M ? false : !yol.yaqin(x, y, YON_M); };
  const ichkarida = p => p[0] > BOUNDS.minX && p[0] < BOUNDS.maxX && p[1] > BOUNDS.minY && p[1] < BOUNDS.maxY;
  son.uzoqM = son.uzoqNuqta = son.uzoqUch = son.uzoqUlanish = 0; const chegara = [];

  const birYol = (rd, nomer) => {
    if (rd.cls > 4 || (rd.fl & 2)) return; const S = [], A = [0];             // halqa.js bilan bir xil bo'linish (1,5 m): chegara nuqtasi ham bir xil chiqadi. A: yo'lning boshidan metr
    for (let i = 0; i < rd.pts.length; i++) { const P = rd.pts[i], C = rd.pts[i + 1], n = C ? Math.max(1, Math.ceil(Math.hypot(C[0] - P[0], C[1] - P[1]) / 1.5)) : 1; for (let k = 0; k < n; k++) S.push(C ? [P[0] + (C[0] - P[0]) * k / n, P[1] + (C[1] - P[1]) * k / n] : [P[0], P[1]]); }
    for (let i = 1; i < S.length; i++) A.push(A[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
    const F = S.map(p => ichkarida(p) ? narida(p[0], p[1]) ? rd.cls >= 4 && sites?.plazaHit(p[0], p[1]) ? 0 : 2 : 1 : 0);      // 2 narida, 1 halqa yaqinida (tasmasi bor), 0 xaritadan tashqarida yoki maydon to'shamasida
    for (let i = 0; i < S.length;) {
      if (F[i] !== 2) { i++; continue; } let a = i, b = i; while (b + 1 < S.length && F[b + 1] === 2) b++; i = b + 1;
      const orqaga = (k, d) => { const k0 = k; while (S[k + d] && F[k + d] === 1 && Math.abs(A[k] - A[k0]) < Z.ulan) k += d; return k; }, a1 = orqaga(a, -1), b1 = orqaga(b, 1), La = A[a] - A[a1], Lb = A[b1] - A[b]; if (b1 - a1 < 1) continue;
      if (La) chegara.push([S[a][0], S[a][1], Math.atan2(S[a][1] - S[a1][1], S[a][0] - S[a1][0]), rd.width]); if (Lb) chegara.push([S[b][0], S[b][1], Math.atan2(S[b][1] - S[b1][1], S[b][0] - S[b1][0]), rd.width]);
      tasma(S.slice(a1, b1 + 1), rd.width, La, Lb, U => La || !Lb ? rasmBoshi(nomer, A[a], KS) - La * KS : rasmBoshi(nomer, A[b], KS) - (U - Lb) * KS, nomer, a1 === 0, b1 === S.length - 1);      // rasm chegara nuqtasiga bog'lanadi: silliqlash yo'lni sal qisqartirsa ham, chegarada mos keladi
    }
  };
  for (let i = 0; i < yollar.length; i++) { birYol(yollar[i], i); yield; }

  // P: o'q nuqtalari; La, Lb: boshida va oxirida necha metri yaqin tasmaning tagida; rasm(U): boshidagi aST.x; uch0, uch1: tasmaning uchi ko'chaning o'zining uchimi
  function tasma(P, en, La, Lb, rasm, nomer, uch0, uch1) {
    const h = en / 2, nl = qatorlar(en);
    // halqa.js dagi new Yol(p, 1, 4) bilan bir xil silliqlash: 1 m qadam, to'rt marta. Oxirgi nuqtasi ham qoladi
    let p = [P[0]], q = 0; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], L = Math.hypot(bx - ax, by - ay); for (let d = 1 - q; d <= L; d += 1) p.push([ax + (bx - ax) * d / L, ay + (by - ay) * d / L]); q = (q + L) % 1; }
    { const a = p[p.length - 1], b = P[P.length - 1], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > 0.3 || p.length < 2) p.push(b); else p[p.length - 1] = b; }
    for (let k = 0; k < 4; k++) p = p.map((v, i) => i === 0 || i === p.length - 1 ? v : [(p[i - 1][0] + 2 * v[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * v[1] + p[i + 1][1]) / 4]);
    const m = p.length, s = [0], T = []; for (let i = 1; i < m; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const U = s[m - 1]; if (U < 3) return; const o = rasm(U);
    for (let i = 0; i < m; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(m - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; T.push([(b[0] - a[0]) / L, (b[1] - a[1]) / L]); }
    // kesimdagi nuqtalar: rasm qatorlari shu joylarda buriladi (halqa.js dagi m = |d % 2 - 1|), orasi to'g'ri chiziq. Chiziqli ko'chada o'q ikki marta: chap va o'ng yarmining rasmi boshqa-boshqa
    const n = nl || (h > 4 ? Math.max(2, Math.round(h / 1.65)) : 0), w = n ? 2 * h / n : 0, TL = [0]; if (!n) TL.push(h, -h); else for (let k = 0; h - w * k > 0.01; k++) TL.push(h - w * k, w * k - h); TL.sort((a, b) => a - b); const oq = TL.indexOf(0); if (nl) TL.splice(oq, 0, 0);
    const ST = TL.map((t, k) => { if (!n) return t / h * 3.6; const d = (h - Math.abs(t)) / w, e = 1.875 - w / 2 + w * Math.abs(d % 2 - 1); return nl && k <= oq ? -e : e; });
    // chorrahalar: CR chiziq uzilgan joy (faqat keng ko'cha), TG qaysi nuqtasi ustunroq ko'chaning tagida (chap cheti, o'qi, o'ng cheti). O'zgargan joyning ikki tomonida albatta qator turadi
    const H = new Float32Array(m * 3), CR = new Uint8Array(m), TG = new Uint8Array(m), tag = (i, x, y) => KES.tagida(x, y, T[i], nomer, en, (uch0 && s[i] < h + 6) || (uch1 && U - s[i] < h + 6));
    for (let i = 0; i < m; i++) { if (nl) CR[i] = KES.chiziqsiz(p[i][0], p[i][1], T[i], nomer) ? 1 : 0; for (let k = 0; k < 3; k++) { const t = (k - 1) * h, x = p[i][0] - T[i][1] * t, y = p[i][1] + T[i][0] * t; H[i * 3 + k] = heightAt(x, y); if (tag(i, x, y)) TG[i] |= 1 << k; } }
    // qatorlar: o'qda va ikki chetda balandlik vatardan ko'p og'maydigan eng uzun qadam. Ulanish joyida har metrda
    const bo = La + 4, ox = U - Lb - 4, zich = i => (La && s[i] < bo) || (Lb && s[i] > ox) || TG[i] !== TG[i - 1] || TG[i] !== TG[i + 1] || CR[i] !== CR[i - 1], R = [0];
    const mos = (i, j) => { const L = s[j] - s[i], dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1], D = Math.hypot(dx, dy) || 1; if (T[i][0] * T[j][0] + T[i][1] * T[j][1] < 0.9962) return false; for (let k = i + 1; k < j; k++) { const f = (s[k] - s[i]) / L; for (let c = 0; c < 3; c++) if (Math.abs(H[k * 3 + c] - H[i * 3 + c] - (H[j * 3 + c] - H[i * 3 + c]) * f) > Z.vatar) return false; if (Math.abs((p[k][0] - p[i][0]) * dy - (p[k][1] - p[i][1]) * dx) / D > Z.yon) return false; } return true; };
    for (let i = 0; i < m - 1;) { let e = i + 1; while (e < m - 1 && s[e + 1] - s[i] <= Z.eng && !zich(e)) e++; while (e > i + 1 && !mos(i, e)) e--; R.push(e); i = e; }
    // nuqtalar
    const c = TL.length, N = R.length, V = new Float32Array(N * c * 3), kir = x => { let z = 0; if (La) z = Math.max(z, 1 - Math.max(0, (x - La) / 3)); if (Lb) z = Math.max(z, 1 - Math.max(0, (U - Lb - x) / 3)); return z * Z.past; };
    R.forEach((r, i) => { for (let k = 0; k < c; k++) { const t = TL[k], x = p[r][0] - T[r][1] * t, y = p[r][1] + T[r][0] * t, v = (i * c + k) * 3; V[v] = x; V[v + 1] = heightAt(x, y) + 0.066 - 0.012 * Math.abs(t) / h - kir(s[r]) - (TG[r] && tag(r, x, y) ? Z.tag : 0); V[v + 2] = -y; } });
    // bo'laklab katakka qo'yish. aYol: [o'qdan metr, yarim eni, qatorlar soni]; chorrahada son -0,01: chiziq chizilmaydi, asfaltning o'zi o'zgarmaydi (halqa.js dagi manfiy son qoidasi)
    for (let i0 = 0; i0 < N - 1;) {
      const cr = CR[R[i0]]; let i1 = i0 + 1; while (i1 < N - 1 && s[R[i1 + 1]] - s[R[i0]] <= Z.bolak && CR[R[i1]] === cr) i1++; const r = R[(i0 + i1) >> 1], kk = Math.floor(p[r][0] / Z.katak) + '|' + Math.floor(p[r][1] / Z.katak); let g = G.get(kk); if (!g) G.set(kk, g = { pos: [], nor: [], st: [], tan: [], yol: [], idx: [] }); const bosh = g.pos.length / 3;
      for (let i = i0; i <= i1; i++) for (let k = 0; k < c; k++) {
        const v = (i * c + k) * 3, a = (Math.max(0, i - 1) * c + k) * 3, b = (Math.min(N - 1, i + 1) * c + k) * 3, l = (i * c + Math.max(0, k - 1)) * 3, u = (i * c + Math.min(c - 1, k + 1)) * 3, ax = V[b] - V[a], ay = V[b + 1] - V[a + 1], az = V[b + 2] - V[a + 2], bx = V[u] - V[l], by = V[u + 1] - V[l + 1], bz = V[u + 2] - V[l + 2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, L = Math.hypot(nx, ny, nz) || 1; g.pos.push(V[v], V[v + 1], V[v + 2]); g.nor.push(nx / L, ny / L, nz / L); g.st.push(s[R[i]] * KS + o, ST[k]); g.tan.push(T[R[i]][0], T[R[i]][1]); g.yol.push(nl ? TL[k] : 0, h, nl ? cr ? -0.01 : nl : 0);
      }
      for (let i = 0; i < i1 - i0; i++) for (let k = 0; k < c - 1; k++) { if (TL[k] === TL[k + 1]) continue; const a = bosh + i * c + k, b = a + c; g.idx.push(a, b, b + 1, a, b + 1, a + 1); }
      son.uzoqNuqta += (i1 - i0 + 1) * c; i0 = i1;
    }
    son.uzoqM += Math.round(U); son.uzoqUlanish += (La > 0) + (Lb > 0);
  }

  const out = []; for (const g of G.values()) { yield;
    const b = new THREE.BufferGeometry(); for (const [nom, a, k] of [['position', g.pos, 3], ['normal', g.nor, 3], ['aST', g.st, 2], ['aTan', g.tan, 2], ['aYol', g.yol, 3]]) b.setAttribute(nom, new THREE.Float32BufferAttribute(a, k));
    b.setIndex(g.idx); b.computeBoundingSphere(); son.uzoqUch += g.idx.length / 3; out.push(b);
  }
  out.chegara = chegara; son.uzoqMs = Math.round(performance.now() - t0); return out;
}
