// Ko'cha: oddiy uylar va hovli devorlari avtomatik. Tarhi shahar ma'lumotidan (OSM), balandligi, derazasi, eshigi, tomi, devori va darvozasi qoida bo'yicha
// tanlanadi (rekonstruksiya). Qo'lda joylash kerak emas: shu ikki funksiya istalgan ko'chaga ishlatiladi.
import * as THREE from 'three';
import { tasodif } from './yadro.js';
import { Quruvchi, devor, uy, RANG } from './uy.js';

const DEVOR = [RANG.sariq, RANG.oq, RANG.kok, RANG.pushti, RANG.sariq, RANG.kul, RANG.oq], ESHIK = [RANG.darJigar, RANG.darYashil, RANG.darKok, RANG.darJigar], TOM = [RANG.tomQizil, RANG.tomKok, RANG.tomYashil, RANG.tomQizil], KASSA = { gisht: [0.53, 0.345, 0.172], tom: [0.115, 0.062, 0.040] }, DARVOZA = [[RANG.darKok, [0.075, 0.24, 0.33]], [RANG.darYashil, [0.10, 0.27, 0.19]], [RANG.darJigar, [0.25, 0.13, 0.08]], [RANG.kul, [0.36, 0.34, 0.30]]];

// Tarhdagi ortiqcha nuqtalar: juda yaqin yoki to'g'ri chiziq ustida
function tozala(pts) {
  let p = pts.map(q => q.slice());
  for (let k = 0; k < 2; k++) { const e = p, n = e.length; p = e.filter((b, i) => { const a = e[(i + n - 1) % n], c = e[(i + 1) % n], x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - b[0], y2 = c[1] - b[1], l1 = Math.hypot(x1, y1), l2 = Math.hypot(x2, y2); return l1 > 0.35 && Math.abs(x1 * y2 - y1 * x2) > 0.06 * l1 * l2; }); }
  return p;
}

// Ko'p qavatli uyning ko'chaga qaragan devori: balkon ustunlari (ba'zisi oynalangan, ba'zisida kir osilgan) va konditsionerlar. w: devor(), T: shu devorning teshiklari, k: bir qavatdagi oynalar soni
const BALKON = [[0.42, 0.43, 0.41], [0.20, 0.32, 0.40], [0.44, 0.36, 0.22], [0.17, 0.29, 0.22], [0.33, 0.20, 0.13], [0.50, 0.49, 0.45]], KIR = [[0.62, 0.62, 0.60], [0.12, 0.22, 0.42], [0.50, 0.10, 0.08], [0.55, 0.42, 0.12], [0.62, 0.62, 0.60], [0.10, 0.12, 0.16]];
function bezakQur(Q, w, T, { r, old, qavat, H, panel = 0, uzoq = false }) {
  const D = T.filter(t => t.tur === 'deraza'), bor = new Set(), asos = BALKON[r() * BALKON.length | 0], j0 = r() * 3 | 0, qat = t => Math.round((t.v - 1) / 3.1), ust = [...new Set(D.map(t => t.u))].sort((a, b) => a - b);
  if ((old || panel) && qavat >= 3 && ust.length >= 4) ust.forEach((u, j) => { if (panel ? !D.some(t => t.u === u && t.balkon) : j % 3 !== j0) return; for (const t of D) { if (t.u !== u || qat(t) < 1) continue;
    const chap = j ? ust[j - 1] + t.w : 0, ong = j < ust.length - 1 ? ust[j + 1] : w.L, a = Math.max(chap + 0.12, u - 0.75), b = Math.min(ong - 0.12, u + t.w + 0.75), e = b - a, v = t.v - 0.92, id = r(), c = (r() < 0.6 ? asos : BALKON[r() * BALKON.length | 0]).map(x => x * (0.85 + 0.3 * r())), ch = 0.92; if (e < 1.4) continue; bor.add(t);
    w.box('beton', a, v - 0.13, 0, e, 0.13, ch, [0.92, 0.91, 0.88], [id, 0]); w.box('boyoq', a, v, ch - 0.05, e, 0.98, 0.035, c, [id, 1]); w.box('boyoq', a, v, 0, 0.035, 0.98, ch - 0.04, c, [id + 0.1, 1]); w.box('boyoq', b - 0.035, v, 0, 0.035, 0.98, ch - 0.04, c, [id + 0.2, 1]); w.box('boyoq', a - 0.02, v + 0.98, ch - 0.07, e + 0.04, 0.045, 0.07, [0.36, 0.36, 0.35], [id, 1]);
    if (r() < 0.42) { const y0 = v + 1.03, y1 = v + 2.42, n = Math.max(2, Math.round(e / 0.75)), rm = r() < 0.7 ? RANG.romOq : RANG.romJigar; Q.tort('oyna', [w.N(a, y0, ch - 0.03), w.N(b, y0, ch - 0.03), w.N(b, y1, ch - 0.03), w.N(a, y1, ch - 0.03)], [[0, 0], [e, 0], [e, 1.39], [0, 1.39]], [1, 1, 1], [id, e], w.n);
      for (const [q, s] of [[a + 0.01, -1], [b - 0.01, 1]]) { const P = [w.N(q, y0, 0.02), w.N(q, y0, ch - 0.03), w.N(q, y1, ch - 0.03), w.N(q, y1, 0.02)]; Q.tort('oyna', s < 0 ? P : [P[1], P[0], P[3], P[2]], [[0, 0], [0.87, 0], [0.87, 1.39], [0, 1.39]], [1, 1, 1], [id + 0.3, 0.87], w.d.clone().multiplyScalar(s)); w.box('boyoq', q - 0.02, y0, 0.02, 0.04, 0.04, 0.87, rm, [id, 0]); }
      for (let i = 0; i <= n; i++) w.box('boyoq', a + (e - 0.05) * i / n, y0, ch - 0.045, 0.05, 1.39, 0.045, rm, [id, 0]); w.box('boyoq', a, y0 + 0.92, ch - 0.045, e, 0.045, 0.04, rm, [id, 0]); w.box('boyoq', a - 0.06, y1, 0, e + 0.12, 0.05, ch + 0.08, [0.40, 0.41, 0.41], [id, 2]); }
    else { if (!uzoq && r() < 0.45) { w.box('boyoq', a, v + 1.55, ch + 0.16, e, 0.012, 0.012, [0.2, 0.2, 0.2], [id, 1]); w.box('boyoq', a, v + 1.53, ch - 0.06, 0.02, 0.05, 0.24, [0.2, 0.2, 0.2], [id, 1]); w.box('boyoq', b - 0.02, v + 1.53, ch - 0.06, 0.02, 0.05, 0.24, [0.2, 0.2, 0.2], [id, 1]); let x = a + 0.08; while (x < b - 0.45) { const l = 0.28 + 0.4 * r(), h = 0.45 + 0.45 * r(); if (r() < 0.8) w.box('mol', x, v + 1.55 - h, ch + 0.155, Math.min(l, b - 0.05 - x), h, 0.022, KIR[r() * KIR.length | 0], [r(), 0]); x += l + 0.05; } }
      if (qat(t) === qavat - 1 && r() < 0.6) w.box('boyoq', a - 0.1, v + 2.5, 0, e + 0.2, 0.04, ch + 0.25, [0.36, 0.38, 0.38], [id, 2]); } } });
  // panel choklari, pod'ezd: beton soyabon, ikki ustun va supa
  if (panel) { const id = r(), c = [0.30, 0.29, 0.27], L = w.L, chok = (u, v, e, h) => Q.tort('boyoq', [w.N(u, v, 0.012), w.N(u + e, v, 0.012), w.N(u + e, v + h, 0.012), w.N(u, v + h, 0.012)], [[0, 0], [e, 0], [e, h], [0, h]], c, [id, 0], w.n); if (!uzoq) { for (let f = 1; f <= qavat; f++) chok(0, f * 3.1 - 0.03, L, 0.03); for (let u = panel; u < L - 1; u += panel) chok(u - 0.014, 0.36, 0.028, qavat * 3.1 - 0.4); }
    for (const t of T) if (t.podezd) { const g = Math.min(-0.05, t.tag ?? -0.1), k = t.keng ? 1.5 : 0.75, a = t.u - 0.65, e = t.w + 1.3, y = 2.40; w.box('beton', a, y, 0, e, 0.15, k + 0.12, [0.92, 0.90, 0.86], [id, 0]); if (!t.keng) continue; w.box('beton', a, g - 0.25, 0, e, 0.13 - g + 0.25, k, [0.95, 0.93, 0.88], [id, 0]); w.box('beton', a, g - 0.25, k, e, (0.13 - g) / 2 + 0.25, 0.32, [0.95, 0.93, 0.88], [id, 0]); for (const x of [a + 0.06, a + e - 0.13]) w.box('boyoq', x, 0.1, k - 0.12, 0.07, y - 0.1, 0.07, [0.22, 0.30, 0.33], [id, 1]); } }
  if (uzoq) return;
  for (const t of D) { if (bor.has(t) || r() > (old ? 0.17 : 0.09)) continue; if (panel && (t.zina || D.some(x => x.balkon && x.u > t.u && x.u - t.u < panel * 1.2))) continue; const o = ust[ust.indexOf(t.u) + 1] ?? w.L, u = t.u + t.w + 0.14; if (o - u < 1.0 || t.v + 1.1 > H) continue; const v = t.v + 0.15 + 0.5 * r(), id = r(); w.box('boyoq', u, v, 0.03, 0.80, 0.55, 0.28, [0.60, 0.60, 0.57], [id, 1]); w.box('boyoq', u + 0.07, v + 0.055, 0.31, 0.44, 0.44, 0.012, [0.07, 0.07, 0.07], [id, 1]); w.box('boyoq', u + 0.06, v - 0.06, 0.02, 0.05, 0.06, 0.26, [0.2, 0.2, 0.2], [id, 1]); w.box('boyoq', u + 0.68, v - 0.06, 0.02, 0.05, 0.06, 0.26, [0.2, 0.2, 0.2], [id, 1]); }
}

// binolar: [{pts, cx, cy, h, lv, t, area, obb, idx}]; yoq(x, y): eng yaqin yo'l nuqtasi {x, y, d}; zamin(x, y): yer balandligi. Natija: bo'laklarga (KATAK metr) yig'ilgan guruh
// bezak: true bo'lsa ko'p qavatli uylarga balkon va konditsioner qo'shiladi
// b.kassa: yodgorlik oldidagi kichik bino, tasodifiy rang va eskirish o'rniga toza g'isht devor, jigarrang rom, eshik va tom, panjarasiz
// zina(x, y): eshik oldidagi yerning balandligi (yer) va pastki pog'onaga joy bor-yo'qligi (keng); qiyalikda baland qolgan eshikning zinasi yergacha tushadi
// uylarAvto: birdan; uylarAvto.bol(soz, nafas): xuddi shu, har uydan keyin nafas() (ochilishda sahifa qotmasin)
export function uylarAvto(soz) { const g = uylarQ(soz); for (; ;) { const r = g.next(); if (r.done) return r.value; } }
uylarAvto.bol = async (soz, nafas) => { const g = uylarQ(soz); for (; ;) { const r = g.next(); if (r.done) return r.value; await nafas(); } };
function* uylarQ({ binolar, M, yoq, zamin, KATAK = 80, bezak = false, zina = null }) {
  const G = new THREE.Group(), K = new Map(); G.name = 'uylar avto'; G.userData.son = 0;
  for (const b of binolar) { yield;
    const r = tasodif(b.idx * 7919 + 13), p = tozala(b.pts), n = p.length; if (n < 3) continue;
    const kn = Math.floor(b.cx / KATAK) + '|' + Math.floor(b.cy / KATAK); if (!K.has(kn)) K.set(kn, new Quruvchi()); const Q = K.get(kn);
    const kichik = Math.min(b.obb.w, b.obb.d), kas = !!b.kassa, H = b.h > 0 ? b.h : b.lv > 1 ? b.lv * 3.1 + 0.6 : kas ? 3.0 + r() * 0.2 : b.area < 45 ? 2.6 + r() * 0.5 : b.area < 140 || b.lv === 1 ? 3.2 + r() * 0.6 : r() < 0.22 ? 6.4 + r() * 0.5 : 3.4 + r() * 0.7;
    const olish = a => a[r() * a.length | 0], rang = (kas ? KASSA.gisht : olish(DEVOR)).map(v => v * (kas ? 0.98 : 0.90 + r() * 0.16)), id = r(), qavat = Math.max(1, Math.round((H - 0.4) / 3.15)), past = zamin(b.cx, b.cy), y = yoq(b.cx, b.cy), romR = kas ? RANG.romJigar : r() < 0.55 ? RANG.romOq : r() < 0.5 ? RANG.romJigar : RANG.romKok, panj = kas ? null : r() < 0.6 ? 'tik' : r() < 0.4 ? 'quyosh' : null, eshR = kas ? RANG.darJigar : olish(ESHIK), dw = 1.1 + r() * 0.3, teshik = {}, uz = b.uz ?? y.d;
    const qirra = p.map((A, i) => { const B = p[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, D = Math.hypot(y.x - mx, y.y - my) || 1; return { i, L, q: ((B[1] - A[1]) * (y.x - mx) - (B[0] - A[0]) * (y.y - my)) / L / D }; }).sort((a, b) => b.q - a.q);
    let eshik = b.area < 25 && !kas, podezd = false; const baland = bezak && qavat >= 4, Lmax = qirra.reduce((w, e) => Math.max(w, e.L), 0), panel = {};
    for (const { i, L, q } of qirra) {
      if (L < 2.3 || (uz > 45 && q < (qavat > 2 ? -2 : -0.3))) continue;                                                       // yo'ldan ko'rinmaydigan orqa devorga deraza qo'yilmaydi (ko'p qavatlisi har tomondan ko'rinadi)
      if (baland && L > 11) { // panel uy: oynalar zich, har bo'limda (≈16 m) bir juft balkon ustuni, ko'chaga qaragan uzun devorda pod'ezd va yarim qavat siljigan zina oynalari
        const uzun = L > 0.6 * Lmax, kir = uzun && !podezd, m = Math.max(1, Math.round(L / 16)), k = Math.max(uzun ? m * 4 : 3, Math.round(L / 3.05)), e = L / k, w = Math.min(1.5, e - 1.2), zi = new Set(), ba = new Set(), a = [], S = uz > 60; if (kir) podezd = eshik = true;
        if (uzun) for (let x = 0; x < m; x++) { const c = Math.min(k - 1, Math.max(0, Math.round((x + 0.5) * k / m - 0.5))); if (kir) { zi.add(c); ba.add(c - 2); ba.add(c + 2); } else { ba.add(c); ba.add(c + 1); } }
        const zn = u => { if (!zina) return {}; const A = p[i], B = p[(i + 1) % n], dx = (B[0] - A[0]) / L, dy = (B[1] - A[1]) / L, z = zina(A[0] + dx * u + dy * 1.6, A[1] + dy * u - dx * 1.6); return { tag: z.yer - past, keng: z.keng }; };
        for (let f = 0; f < qavat; f++) for (let j = 0; j < k; j++) { const rm = r() < 0.62 ? RANG.romOq : r() < 0.6 ? RANG.romJigar : RANG.romKok; if (!uzun && (j === 0 || j === k - 1)) continue;
          if (zi.has(j)) a.push(f ? { tur: 'deraza', u: j * e + (e - 1.2) / 2, v: 1.0 + f * 3.1 - 1.5, w: 1.2, h: 1.15, rom: RANG.romOq, sodda: S, zina: true } : { tur: 'eshik', u: j * e + (e - 1.3) / 2, v: 0.14, w: 1.3, h: 2.12, rang: eshR, rom: eshR, podezd: true, ...zn(j * e + e / 2) });
          else a.push({ tur: 'deraza', u: j * e + (e - w) / 2, v: 1.0 + f * 3.1, w, h: 1.45, panjara: f === 0 && uz < 34 && r() < 0.8 ? panj : null, panjaraRang: romR, rom: rm, sodda: S, balkon: f > 0 && ba.has(j) }); }
        teshik[i] = a; panel[i] = e; continue; }
      const old = q > 0.35, qad = old ? 2.35 + r() * 0.8 : 3.3 + r() * 1.5, k = Math.max(kas && old && L > 3.7 ? 2 : 1, Math.floor((L - 0.4) / qad)), e = L / k, w = Math.min(dw, e - 1.0), a = [], ei = old && !eshik && L > 3.4 ? r() * k | 0 : -1; if (w < 0.7) continue; if (ei >= 0) eshik = true;
      const zn = u => { if (!zina) return null; const A = p[i], B = p[(i + 1) % n], dx = (B[0] - A[0]) / L, dy = (B[1] - A[1]) / L, z = zina(A[0] + dx * u + dy * 0.4, A[1] + dy * u - dx * 0.4); return { tag: z.yer - past, keng: z.keng }; };
      for (let f = 0; f < qavat; f++) for (let j = 0; j < k; j++) f === 0 && j === ei ? a.push({ tur: 'eshik', u: j * e + (e - 0.98) / 2, v: 0.14, w: 0.98, h: 2.12, rang: eshR, rom: eshR, ...zn(j * e + e / 2) }) : a.push({ tur: 'deraza', u: j * e + (e - w) / 2, v: 1.0 + f * 3.1, w, h: 1.42, panjara: f === 0 && uz < 34 ? panj : null, panjaraRang: romR, rom: romR, sodda: uz > 95 });
      if (H > 2.75) teshik[i] = a;
    }
    G.userData.son++; const bz = (w, i) => { if (bezak && qavat >= 2 && (uz < 80 || (panel[i] && uz < 150)) && teshik[i]) bezakQur(Q, w, teshik[i], { r: tasodif(b.idx * 131 + i * 17 + 5), old: qirra.find(e => e.i === i).q > 0.35, qavat, H, panel: panel[i] || 0, uzoq: uz >= 80 }); }, etak = w => w.box('beton', -0.03, -0.45, 0, w.L + 0.06, 0.45, 0.034, [0.9, 0.88, 0.84], [id, 0]);      // yer pastroq bo'lgan tomonda tirqish qolmasin
    if (n === 4 && b.area / b.obb.area > 0.8 && kichik > 3 && kichik < 15 && H < 7.6 && (kas || r() < 0.88)) { const s = !kas && r() < 0.5; uy(Q, p, { H, rang, id, teshik, past, panel: kas ? 2 : 0, tom: s ? 'shifer' : 'profnastil', tomRang: kas ? KASSA.tom : olish(TOM), tomBal: Math.min(2.3, 0.25 + kichik * (0.12 + r() * 0.06)), karniz: 0.34 + r() * 0.12, tarnov: uz < 40 }).forEach((w, i) => { etak(w); bz(w, i); }); continue; }
    // tekis tom, chetida past devorcha
    for (let i = 0; i < n; i++) { const w = devor(Q, p[i], p[(i + 1) % n], H + 0.42, { teshik: teshik[i] || [], rang, id: (id + i * 0.271) % 1, past, usti: [0.03, 0.08], panel: kas ? 2 : baland ? 1 : 0 }); w.box('beton', -0.03, 0, 0, w.L + 0.06, 0.34, 0.035, [0.9, 0.88, 0.84], [id, 0]); etak(w); bz(w, i); }
    const ich = (b.holes || []).map(tozala).filter(h => h.length > 2), hamma = p.concat(...ich), v2 = a => a.map(q => new THREE.Vector2(q[0], q[1])); for (const h of ich) h.forEach((A, i) => devor(Q, A, h[(i + 1) % h.length], H + 0.42, { teshik: [], rang, id: (id + i * 0.271) % 1, past, usti: [0.03, 0.08] }));      // ichki hovli devorlari
    for (const f of THREE.ShapeUtils.triangulateShape(v2(p), ich.map(v2))) { let [A, B, C] = f.map(i => hamma[i]); if ((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) < 0) [B, C] = [C, B]; const P = q => new THREE.Vector3(q[0], past + H, -q[1]); Q.tort('beton', [P(A), P(B), P(C), P(C)], [A, B, C, C], [0.62, 0.59, 0.54], [id, 0], new THREE.Vector3(0, 1, 0)); }
  }
  for (const Q of K.values()) { yield; const g = Q.yasa(M); G.add(...g.children); }
  return G;
}

// Ko'cha bo'yidagi hovli devori: t(s) chizig'i bo'ylab, uy yoki ko'cha og'zi bor joyda uziladi, orada darvozalar. band(x, y): shu nuqta uy yoki yo'l bilan band
// reja: joylarini oldindan hisoblaydi (darvoza oldiga kirish joyi qilinadi, daraxt qo'yilmaydi)
export function devorReja({ yol, t, s0, s1, band, urug = 7 }) {
  const r = tasodif(urug), bol = [], q = [], darvoza = []; let a = null;
  for (let s = s0; s <= s1 + 0.01; s += 0.5) { const j = yol.joy(s, t(s)), b = band(j.x, j.y) || s >= s1; if (!b && a === null) a = s; if (b && a !== null) { if (s - 0.5 - a > 2.5) bol.push([a, s - 0.5]); a = null; } }
  for (const [x, z] of bol) {
    let s = x, keyingi = x + 4 + r() * 5, rang = DEVOR[r() * DEVOR.length | 0], H = 2.1 + r() * 0.35, id = r();
    while (s < z - 0.3) {
      if (keyingi - s < 0.6 && z - s > 4.6) { const [c, c2] = DARVOZA[r() * DARVOZA.length | 0]; q.push({ darvoza: true, s, z: s + 3.9, c, c2, id: r(), rang: DEVOR[r() * DEVOR.length | 0], tom: TOM[r() * TOM.length | 0] }); darvoza.push([s + 0.4, s + 3.5]); s += 3.9; keyingi = s + 10 + r() * 12; rang = DEVOR[r() * DEVOR.length | 0]; H = 2.1 + r() * 0.35; id = r(); continue; }
      const e = Math.min(z, s + 5.5, keyingi - s > 0.6 ? keyingi : s + 5.5); q.push({ s, z: e, rang, H, id }); id += 0.013; s = e;
    }
  }
  return { yol, t, qism: q, darvoza, bolak: bol.length, metr: Math.round(bol.reduce((w, b) => w + b[1] - b[0], 0)) };
}
export function devorAvto(reja, { M, past, tomon = 1 }) {
  const Q = new Quruvchi(), { yol, t } = reja, J = s => { const j = yol.joy(s, t(s)); return [j.x, j.y]; }, chiz = (x, z, H, soz) => { const A = J(x), B = J(z); devor(Q, tomon > 0 ? A : B, tomon > 0 ? B : A, H, { past, usti: [0.05, 0.09], ...soz }); };
  const ustun = (s, H, rang, id) => { const [x, y] = J(s), j = yol.joy(s), c = 0.21, X = new THREE.Vector3(j.tx, 0, -j.ty), Z = new THREE.Vector3(-j.ty, 0, -j.tx); Q.quti('suvoq', new THREE.Vector3(x, past + H / 2, -y), X.clone().multiplyScalar(c), new THREE.Vector3(0, H / 2, 0), Z.clone().multiplyScalar(c), rang, [id, 0]); Q.quti('beton', new THREE.Vector3(x, past + H + 0.05, -y), X.clone().multiplyScalar(c + 0.05), new THREE.Vector3(0, 0.05, 0), Z.clone().multiplyScalar(c + 0.05), [1, 1, 1], [id, 0]); };
  for (const e of reja.qism) {
    if (!e.darvoza) { chiz(e.s, e.z, e.H, { rang: e.rang, id: e.id }); continue; }
    ustun(e.s + 0.15, 2.95, e.rang, e.id); ustun(e.s + 3.75, 2.95, e.rang, e.id + 0.3);
    chiz(e.s + 0.32, e.s + 3.58, 2.68, { rang: e.rang, id: e.id, qalin: 0.10, usti: null, teshik: [{ u: 0.06, v: 0.02, w: 3.10, h: 2.60, tur: 'darvoza', rang: e.c, rang2: e.c2, tomRang: e.tom }] });
  }
  const G = Q.yasa(M); G.name = 'devor avto'; G.userData = { bolak: reja.bolak, darvoza: reja.darvoza.length, metr: reja.metr }; return G;
}
