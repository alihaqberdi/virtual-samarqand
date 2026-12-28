// Virtual Samarqand: sayoz ariq. Mashina suvga kirsa sekinlashadi, suv sachraydi, «shaa» degan tovush chiqadi.
// main.js shu modulni yuklaydi va ula(oyin) ni chaqiradi; ula() { qadam(dt) } qaytaradi.
// - Suv joyi shaharning o'zidan: city.waterways chiziqlari, yerda chizilgan eni bilan (samarqand/js/terrain.js: soy 3,4 m, zovur 1,6 m).
// - Ustidan yo'l, yo'lak yoki tosh sahn chizilgan joy (ko'prik) suv emas: u yerda ko'k tasma ham ko'rinmaydi.
// - Hovuz va havza: suviga kirib bo'lmaydi, qirg'og'i to'siq (toqnashuv.js). Bu yerda shu qirg'oqqa tosh hoshiya chiziladi: ko'rinmas devor qolmaydi.
// Fizikaga faqat mashina.muhit orqali ta'sir qiladi (qarshilik, tutish); suvdan chiqqach ikkalasi ham 1 ga qaytadi.
import * as THREE from 'three';
import { heightAt } from '../../samarqand/js/terrain.js';

export const NUSXA = 'O-015';

// Sozlanadigan sonlar (jonli: __oyin.sozlama.SUV)
export const SUV = {
  qarshilik: 24,          // to'rt g'ildirak suvda: dumalash va havo qarshiligi shuncha marta ortadi (taxminan 4 m/s² sekinlashish)
  tutish: 0.35,           // to'rt g'ildirak suvda: shina tutishi shuncha ulushga kamayadi
  chokish: 0.3,           // m/s: har o'q ariqqa tushganda kuzov silkinishi
  kirishda: [8, 38],      // bitta g'ildirak suvga tushganda tomchilar soni: sekin yurganda, tez yurganda
  yurganda: 60,           // tomchi/s: suv ichida yurayotgan bitta g'ildirakdan (tez yurganda)
  toliqTezlik: 14,        // m/s: sachrash shu tezlikda eng kuchli
  chiqish: 0.12,          // s: hamma g'ildirak shuncha vaqt quruqda tursa «chiqdi» hisoblanadi
  // Hovuz hoshiyasi (faqat sahifa ochilganda o'qiladi). Tashqi yuzi to'siq chizig'ida: bamper toshga tegib to'xtaydi, eni suv tomonga
  hoshiya: { baland: 0.4, en: 0.35, chuqur: 0.2, tosh: 1.4, rang: 0xcdc3ad, rangFarqi: 0.14 },      // m; chuqur: yerga kirib turgani; tosh: bitta toshning uzunligi; rangFarqi: toshlar orasida
};

const ENI = { stream: 3.4, drain: 1.6 };                              // m: terrain.js dagi chizilgan eni
const YOL_QOSHIMCHA = [6, 5.5, 4.5, 0, 0, 2.2, 0.3, 0, 0];            // m: terrain.js yo'l turi (0..8) eniga shuncha qo'shib chizadi
const KATAK = 8;
const chek = (v, a, b) => Math.min(b, Math.max(a, v));
const aralash = (a, b, t) => a + (b - a) * t;
const kalit = (i, j) => (i + 2048) * 4096 + j + 2048;

function kesmagacha2(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 > 0 ? chek(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1) : 0, px = ax + dx * t - x, py = ay + dy * t - y;
  return px * px + py * py;
}

// Ko'rinib turgan suv: chiziqlar 1 m li nuqtalarga bo'linadi, usti yopilgan nuqtalar olib tashlanadi
export function suvXaritasi(city, sites) {
  const nx = [], ny = [], yarim = [], ulangan = [], quruq = [], tor = new Map();
  const qoy = (t, i, j, v) => { const k = kalit(i, j), r = t.get(k); if (r) r.push(v); else t.set(k, [v]); };
  for (const w of city.waterways) {
    const h = (ENI[w.kind] || 1.6) / 2; let boshi = true;
    for (let i = 1; i < w.pts.length; i++) {
      const a = w.pts[i - 1], b = w.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L));
      for (let k = i === 1 ? 0 : 1; k <= m; k++) {
        const x = aralash(a[0], b[0], k / m), y = aralash(a[1], b[1], k / m), n = nx.length;
        nx.push(x); ny.push(y); yarim.push(h); ulangan.push(!boshi); quruq.push(false); boshi = false;
        qoy(tor, Math.floor(x / KATAK), Math.floor(y / KATAK), n);
      }
    }
  }
  const jami = nx.length;
  for (const rd of city.roads) {
    if (rd.fl & 2) continue;
    const R = (rd.width + (YOL_QOSHIMCHA[rd.cls] || 0)) / 2, R2 = R * R;
    for (let i = 1; i < rd.pts.length; i++) {
      const a = rd.pts[i - 1], b = rd.pts[i];
      const i0 = Math.floor((Math.min(a[0], b[0]) - R) / KATAK), i1 = Math.floor((Math.max(a[0], b[0]) + R) / KATAK), j0 = Math.floor((Math.min(a[1], b[1]) - R) / KATAK), j1 = Math.floor((Math.max(a[1], b[1]) + R) / KATAK);
      for (let p = i0; p <= i1; p++) for (let q = j0; q <= j1; q++) { const r = tor.get(kalit(p, q)); if (r) for (const n of r) if (!quruq[n] && kesmagacha2(nx[n], ny[n], a[0], a[1], b[0], b[1]) < R2) quruq[n] = true; }
    }
  }
  for (const p of (sites && sites.pavings) || []) {
    const f = p.frame, o = f.toMap(0, 0), u = f.toMap(1, 0), v = f.toMap(0, 1), ux = u[0] - o[0], uy = u[1] - o[1], vx = v[0] - o[0], vy = v[1] - o[1];
    for (let n = 0; n < jami; n++) if (!quruq[n]) { const dx = nx[n] - o[0], dy = ny[n] - o[1]; if (Math.abs(dx * ux + dy * uy) < p.w / 2 && Math.abs(dx * vx + dy * vy) < p.d / 2) quruq[n] = true; }
  }
  // ho'l bo'laklar: ikki uchi ham ochiq suv
  const bolak = [], toR = new Map();
  for (let n = 1; n < jami; n++) {
    if (!ulangan[n] || quruq[n] || quruq[n - 1]) continue;
    const h = yarim[n], s = bolak.length; bolak.push([nx[n - 1], ny[n - 1], nx[n], ny[n], h * h]);
    for (let p = Math.floor((Math.min(nx[n - 1], nx[n]) - h) / KATAK); p <= Math.floor((Math.max(nx[n - 1], nx[n]) + h) / KATAK); p++)
      for (let q = Math.floor((Math.min(ny[n - 1], ny[n]) - h) / KATAK); q <= Math.floor((Math.max(ny[n - 1], ny[n]) + h) / KATAK); q++) qoy(toR, p, q, s);
  }
  return {
    jami, hol: bolak.length, bolak,
    suvdami(x, y) { const r = toR.get(kalit(Math.floor(x / KATAK), Math.floor(y / KATAK))); if (!r) return false; for (const s of r) { const b = bolak[s]; if (kesmagacha2(x, y, b[0], b[1], b[2], b[3]) < b[4]) return true; } return false; },
  };
}

// Hamma hovuzning hoshiyasi bitta geometriya. halqalar: [[x, y], ...] xarita koordinatasida. Burchakda tashqi va ichki chiziq bitta nuqtada uchrashadi: tirqish yo'q.
export function hoshiyaYasa(halqalar, K) {
  const P = [], N = [], R = [];
  let urug = 7, uzunlik = 0; const tas = () => (urug = urug * 16807 % 2147483647) / 2147483647;
  const orta = (a, b, t) => [aralash(a[0], b[0], t), aralash(a[1], b[1], t)], V = (q, h) => [q[0], h, -q[1]];
  const tort = (a, b, c, d, n, q) => {                                   // to'rtburchak, old yuzi n tomonga qaraydi
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const togri = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] > 0;
    for (const v of togri ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) { P.push(v[0], v[1], v[2]); N.push(n[0], n[1], n[2]); R.push(q, q, q); }
  };
  for (const halqa of halqalar) {
    const p = [], uzoq = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (const q of halqa) if (!p.length || uzoq(q, p[p.length - 1]) > 0.05) p.push(q);
    if (p.length > 1 && uzoq(p[0], p[p.length - 1]) <= 0.05) p.pop();
    const n = p.length; if (n < 3) continue;
    let yuza = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; yuza += a[0] * b[1] - b[0] * a[1]; }
    const s = yuza > 0 ? 1 : -1;
    const nor = p.map((a, i) => { const b = p[(i + 1) % n], L = uzoq(a, b); return [-(b[1] - a[1]) / L * s, (b[0] - a[0]) / L * s]; });      // har qirraning suv tomonga qaragan normali
    const ich = p.map((a, i) => { const u = nor[(i + n - 1) % n], v = nor[i], m = Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]); return [a[0] + (u[0] + v[0]) / m * K.en, a[1] + (u[1] + v[1]) / m * K.en]; });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, L = uzoq(p[i], p[j]), m = Math.max(1, Math.round(L / K.tosh)), t = nor[i]; uzunlik += L;
      for (let k = 0; k < m; k++) {
        const A = orta(p[i], p[j], k / m), B = orta(p[i], p[j], (k + 1) / m), C = orta(ich[i], ich[j], k / m), D = orta(ich[i], ich[j], (k + 1) / m), q = 1 - K.rangFarqi * tas();
        const a = heightAt(A[0], A[1]), b = heightAt(B[0], B[1]), a1 = a + K.baland, b1 = b + K.baland, a0 = a - K.chuqur, b0 = b - K.chuqur;
        tort(V(A, a0), V(B, b0), V(B, b1), V(A, a1), [-t[0], 0, t[1]], q);      // tashqi yuzi
        tort(V(A, a1), V(B, b1), V(D, b1), V(C, a1), [0, 1, 0], q);              // usti
        tort(V(C, a1), V(D, b1), V(D, b0), V(C, a0), [t[0], 0, -t[1]], q);      // suv tomoni
      }
    }
  }
  const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('color', F(R, 3));
  g.userData = { uzunlik, uchburchak: P.length / 9 };
  return g;
}

let jonli = null;         // ula() dan keyin: sinov va tekshiruv uchun
export const suv = () => jonli;

export async function ula(oyin) {
  const { mashina, hodisa, shahar } = oyin, K = SUV, M = mashina.muhit;
  if (!M || !shahar.city.waterways || !shahar.city.waterways.length) return null;
  oyin.sozlama.SUV = K;
  const X = suvXaritasi(shahar.city, shahar.sites), oldin = [false, false, false, false], qoldiq = [0, 0, 0, 0], st = { kirish: 0, vaqt: 0 };
  let soni = 0, ichida = false, quruqS = 0;
  const r = () => Math.random();

  // ---------- hovuz hoshiyasi ----------
  // Qirg'og'i to'siq bo'lgan hovuzlar: ro'yxatni toqnashuv.js beradi (tosiq.havzalar). U bo'lmasa fizikaning o'zidan so'raladi: qirralarining o'rtasi to'siqmi.
  const T = oyin.T, berilgan = oyin.tosiq && oyin.tosiq.havzalar, royxat = typeof berilgan === 'function' ? berilgan() : berilgan, tek = {};
  const toSiqmi = p => { let n = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (T.doiraTek((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.05, tek)) n++; } return n > p.length * 0.7; };
  const havzalar = Array.isArray(royxat) ? royxat.map(p => p.pts || p) : shahar.city.areas.filter(a => a.kind === 'water').map(a => a.pts).filter(toSiqmi);
  let hoshiya = null;
  if (havzalar.length) {
    hoshiya = new THREE.Mesh(hoshiyaYasa(havzalar, K.hoshiya), shahar.env.reg(new THREE.MeshStandardMaterial({ color: K.hoshiya.rang, vertexColors: true, roughness: 0.92 })));
    hoshiya.name = 'hovuz_hoshiyasi'; hoshiya.castShadow = hoshiya.receiveShadow = true; oyin.scene.add(hoshiya);
  }

  const sachrat = (n, x, y, cf, sf, tash, k) => {
    const E = oyin.effekt; if (!E || !E.sachrat) return;
    const h = mashina.h;
    for (let i = 0; i < n; i++) { const yn = tash * aralash(0, 4.2, r()) * k, old = aralash(-0.8, 1.6, r()) * k; E.sachrat(x + (r() - 0.5) * 0.3, y + (r() - 0.5) * 0.3, h.vx * 0.45 + cf * old - sf * yn, h.vy * 0.45 + sf * old + cf * yn, aralash(1, 5.6, r()) * (0.4 + 0.6 * k), k); }
  };
  function qadam(dt) {
    const h = mashina.h, C = oyin.sozlama.MASHINA, G = oyin.model && oyin.model.gildirak && oyin.model.gildirak.length === 4 ? oyin.model.gildirak : null;
    const cf = Math.cos(h.yon), sf = Math.sin(h.yon), k = chek(h.tezlik / K.toliqTezlik, 0.12, 1); let n = 0;
    for (let i = 0; i < 4; i++) {
      const f = G ? G[i].joy.z : (i < 2 ? 0.5 : -0.5) * C.baza, c = G ? G[i].joy.x : (i % 2 === 0 ? 0.5 : -0.5) * C.izEni, x = h.x + cf * f - sf * c, y = h.y + sf * f + cf * c, s = X.suvdami(x, y);
      if (s) {
        n++;
        if (!oldin[i] && h.tezlik > 0.5) {
          sachrat(Math.round(aralash(K.kirishda[0], K.kirishda[1], k)), x, y, cf, sf, c >= 0 ? 1 : -1, k);
          const e = mashina.ichki && mashina.ichki.egil; if (e && i % 2 === 0) e.zV -= K.chokish * k;
        }
        if (h.tezlik > 1) { qoldiq[i] += K.yurganda * k * dt; while (qoldiq[i] >= 1) { qoldiq[i] -= 1; sachrat(1, x, y, cf, sf, c >= 0 ? 1 : -1, k * 0.7); } }
      }
      oldin[i] = s;
    }
    if (n !== soni) { soni = n; M.qarshilik = 1 + K.qarshilik * n / 4; M.tutish = 1 - K.tutish * n / 4; }
    if (n) { st.vaqt += dt; quruqS = 0; if (!ichida) { ichida = true; st.kirish++; hodisa.chiq('suv', { tur: 'ariq', holat: 'kirdi' }); } }
    else if (ichida && (quruqS += dt) > K.chiqish) { ichida = false; hodisa.chiq('suv', { tur: 'ariq', holat: 'chiqdi' }); }
  }
  jonli = { holat: () => ({ nusxa: NUSXA, nuqta: X.jami, holM: X.hol, gildirak: soni, ichida, kirish: st.kirish, vaqt: +st.vaqt.toFixed(3), muhit: { ...M }, hovuz: havzalar.length, hoshiyaM: hoshiya ? Math.round(hoshiya.geometry.userData.uzunlik) : 0 }), havzalar, hoshiya, xarita: X, qadam, oyin };
  oyin.suv = jonli;
  return { qadam };
}
