// js/sifat3/yol.js ning relyefli o'rinbosari. Yo'l shakli o'sha koddan olinadi: avval tekis yerda quriladi, keyin har bo'lagi yerga yotqiziladi. Asl fayl o'zgarmaydi.
// Yotqizish: to'rtburchak yo'l bo'ylab shuncha bo'linadiki, qoplama yerdan 0,14 m balandlikdan ANIQLIK dan ortiq chetlashmaydi; soya-yorug' uchun normal yerning haqiqiy qiyaligidan olinadi.
import * as THREE from 'three';
import * as ASL from '../sifat3/yol.js?asl=1';
import { tekisYerda } from './terrain.js';
import { balandlik, qiyalik } from './relyef.js';
import { holatYoz, holatYama } from './holat.js';
import { TUN } from './city.js';
import { BOUNDS, WIDTH, DEPTH } from '../util.js';

export const YOL = ASL.YOL, kesmalarQur = ASL.kesmalarQur, yolMaterial = ASL.yolMaterial;
export const YOTQIZ = { aniqlik: 0.012, engQisqa: 1.5, engUzun: 24, keng: 3, kondalang: 0.04, ms: 0, oldin: 0, keyin: 0 };      // m. keng: yarim eni shundan katta yo'lning o'rtasiga ham nuqta qo'yiladi; kondalang: ko'ndalang kesimda yerdan farqi

// ---------- tor oraliq ----------
// Yo'lka va yo'l tasmalari yerdan 0,14 m baland: ikkitasining orasida tor joy qolsa, u ariqdek chuqur va zinasimon qirrali ko'rinardi (tekis shaharda ham). Bu yerda bordyursiz chetning
// yerga tushadigan qiyaligi (sifat3/yol.js, `nishab`) shu oraliqda qo'shni tasmagacha deyarli tekis tortiladi: yo'lak yoniga tuproq to'ldirilgandek. Rangi yo'lka ostidagi yerdan.
export const TOLDIR = { keng: 2.6, qadam: 2, past: 0.03, son: 0 };       // m. keng: shundan tor oraliq to'ldiriladi; past: qo'shni tasma ostiga shuncha kirib turadi

function nur(S, R, ox, oy, dx, dy, L) {                                  // nuqtadan yo'nalish bo'ylab eng yaqin tasmagacha masofa; 0: nuqtaning o'zi tasma ustida, Infinity: L ichida yo'q
  let eng = Infinity;
  for (const j of R) {
    const o = j * 8, ex = S[o + 2], ey = S[o + 3], U = S[o + 4], w = S[o + 5], rx = ox - S[o], ry = oy - S[o + 1], a0 = rx * ex + ry * ey, b0 = ry * ex - rx * ey, a1 = dx * ex + dy * ey, b1 = dy * ex - dx * ey;
    const c = Math.max(0, Math.min(U, a0)), ich = w - 0.03;
    if ((a0 - c) * (a0 - c) + b0 * b0 < ich * ich) return 0;
    let s0 = 0, s1 = L;
    if (Math.abs(a1) < 1e-6) { if (a0 < 0 || a0 > U) s1 = -1; } else { const p = -a0 / a1, q = (U - a0) / a1; s0 = Math.max(s0, Math.min(p, q)); s1 = Math.min(s1, Math.max(p, q)); }
    if (Math.abs(b1) < 1e-6) { if (Math.abs(b0) > w) s1 = -1; } else { const p = (-w - b0) / b1, q = (w - b0) / b1; s0 = Math.max(s0, Math.min(p, q)); s1 = Math.min(s1, Math.max(p, q)); }
    if (s1 > s0 && s0 > 0.03) eng = Math.min(eng, s0);
    for (let k = 0; k < 2; k++) { const q = a0 - (k ? U : 0), b = q * a1 + b0 * b1, D = b * b - (q * q + b0 * b0 - w * w); if (D > 0) { const s = -b - Math.sqrt(D); if (s > 0.03 && s < L) eng = Math.min(eng, s); } }
  }
  return eng;
}

export function toldir(g, { S, atrof }) {
  const at = ['position', 'normal', 'yol', 'qosh'].map(k => g.attributes[k]), [P, N, Y, Q] = at.map(a => a.array), n = P.length / 12, { keng, qadam, past } = TOLDIR, R = [], yangi = [[], [], [], []], ol = new Uint8Array(n); let son = 0;
  for (let k = 0; k < n; k++) {
    const a = k * 12, b = k * 16, yuq = P[a + 1] > 0; if (yuq === P[a + 10] > 0) continue;                                // ko'ndalangiga tushib borayotgan to'rtburchak: chet qiyaligi
    const v = yuq ? [0, 1, 2, 3] : [3, 2, 1, 0], [i0, i1, t1, t0] = v, X = q => P[a + q * 3], Z = q => -P[a + q * 3 + 2], ax = X(i0), ay = Z(i0), bx = X(i1), by = Z(i1), m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / qadam)), K = [];
    atrof(ax, ay, bx, by, keng + 0.1, -1, R); let bor = false;
    for (let i = 0; i <= m; i++) {
      const t = i / m, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, ox = X(t0) + (X(t1) - X(t0)) * t - x, oy = Z(t0) + (Z(t1) - Z(t0)) * t - y, l = Math.hypot(ox, oy) || 1, d = nur(S, R, x, y, ox / l, oy / l, keng), tor = d > 0 && d < keng;
      bor = bor || tor; K.push([t, x, y, ox / l, oy / l, tor ? d + 0.1 : l, tor]);
    }
    if (!bor) continue;
    ol[k] = 1; son++;
    for (let i = 0; i < m; i++) {
      const A = K[i], B = K[i + 1];
      for (let q = 0; q < 4; q++) {                                                                                       // asl tartib saqlanadi: old yuzi tepaga qaragan
        const w = v[q], C = w === i0 || w === t0 ? A : B, tash = w === t0 || w === t1, u = tash ? C[5] : 0, e = tash ? 0.5 + C[5] : 0.5, yx = Y[b + i0 * 4] + (Y[b + i1 * 4] - Y[b + i0 * 4]) * C[0];
        yangi[0].push(C[1] + C[3] * u, tash ? (C[6] ? 0.14 - past : -0.02) : 0.14, -(C[2] + C[4] * u)); yangi[1].push(0, 1, 0);
        yangi[2].push(yx + Math.sign(yx) * u, Y[b + i0 * 4 + 1] + (Y[b + i1 * 4 + 1] - Y[b + i0 * 4 + 1]) * C[0], Y[b + 2], Y[b + 3]);
        yangi[3].push(-1e4, 1e4, C[6] ? -C[3] * e : C[3] * 1.3, C[6] ? C[4] * e : -C[4] * 1.3);
      }
    }
  }
  const q = yangi[0].length / 12, jami = n - son + q;                                                                     // yangilari boshiga: chet qiyaligi hamma tasmadan oldin chiziladi (sifat3/yol.js, 0-qatlam)
  [P, N, Y, Q].forEach((A, i) => {
    const e = at[i].itemSize * 4, out = new Float32Array(jami * e); out.set(yangi[i]); let o = q * e;
    for (let k = 0; k < n; k++) if (!ol[k]) { out.set(A.subarray(k * e, (k + 1) * e), o); o += e; }
    g.setAttribute(['position', 'normal', 'yol', 'qosh'][i], new THREE.BufferAttribute(out, at[i].itemSize));
  });
  TOLDIR.son = q;
  return g;                                                                                                               // indeksni yotqiz() qaytadan yozadi
}

// ---------- yotqizish ----------
// Geometriya to'rttadan nuqta: 0-1 va 3-2 yo'l bo'ylab, 1-2 va 0-3 ko'ndalang (yol.js, qoy va bordyur bir xil tartibda yozadi).
export function yotqiz(g) {
  const P = g.attributes.position.array, Q = g.attributes.normal.array, Y = g.attributes.yol.array, S = g.attributes.qosh.array, n = P.length / 12, T = new Float64Array(66), o = [0, 0];
  let sig = Math.ceil(n * 1.8) + 64, m = 0, p = new Float32Array(sig * 12), q = new Float32Array(sig * 12), y = new Float32Array(sig * 16), s = new Float32Array(sig * 16);
  const kattalashtir = () => { sig *= 2; const f = (a, k) => { const b = new Float32Array(sig * k); b.set(a); return b; }; p = f(p, 12); q = f(q, 12); y = f(y, 16); s = f(s, 16); };
  const { aniqlik, engQisqa, engUzun, keng, kondalang } = YOTQIZ;
  for (let k = 0; k < n; k++) {
    const a = k * 12, b = k * 16;
    const ax = P[a], az = P[a + 2], bx = P[a + 3], bz = P[a + 5], cx = P[a + 6], cz = P[a + 8], dx = P[a + 9], dz = P[a + 11], L = Math.max(Math.hypot(bx - ax, bz - az), Math.hypot(cx - dx, cz - dz));
    const h0 = balandlik(ax, -az), h1 = balandlik(bx, -bz), h2 = balandlik(cx, -cz), h3 = balandlik(dx, -dz);
    // bo'linish joylari: ikki chetida ham yer to'g'ri chiziqdan `aniqlik` dan ko'p farq qilmaguncha ikkiga bo'linadi
    let tn = 0; T[tn++] = 0;
    const birXil = Y[b + 3] === Y[b + 7] && Y[b + 3] === Y[b + 11] && Y[b + 3] === Y[b + 15];      // yo'l tusi bo'lak bo'ylab o'zgarmaydi (ulanish emas)
    const nishab = (Y[b + 3] & 7) === 7;                                                  // chetning yerga tushadigan qiyaligi
    const orta = t => balandlik((ax + dx + (bx - ax + cx - dx) * t) / 2, -(az + dz + (bz - az + cz - dz) * t) / 2);
    const bol = (t0, t1, l0, l1, r0, r1, m0, m1, chuq) => {
      const tm = (t0 + t1) / 2, u = (t1 - t0) * L; let katta = u > engUzun;
      const lm = balandlik(ax + (bx - ax) * tm, -(az + (bz - az) * tm)), rm = balandlik(dx + (cx - dx) * tm, -(dz + (cz - dz) * tm)), mm = nishab ? 0 : orta(tm);
      if (!katta && !nishab && u > 0.7) katta = Math.abs(lm - (l0 + l1) / 2) > kondalang || Math.abs(rm - (r0 + r1) / 2) > kondalang || Math.abs(mm - (m0 + m1) / 2) > kondalang;      // supa va jar cheti: o'rta chiziq ham
      if (!katta && u > engQisqa) {
        katta = Math.abs(lm - (l0 + l1) / 2) > aniqlik || Math.abs(rm - (r0 + r1) / 2) > aniqlik;
        for (let f = 0.25; !katta && f < 1; f += 0.5) { const t = t0 + (t1 - t0) * f; katta = Math.abs(balandlik(ax + (bx - ax) * t, -(az + (bz - az) * t)) - l0 - (l1 - l0) * f) > aniqlik || Math.abs(balandlik(dx + (cx - dx) * t, -(dz + (cz - dz) * t)) - r0 - (r1 - r0) * f) > aniqlik; }
      }
      if (katta && chuq < 6) { bol(t0, tm, l0, lm, r0, rm, m0, mm, chuq + 1); bol(tm, t1, lm, l1, rm, r1, mm, m1, chuq + 1); } else T[tn++] = t1;
    };
    bol(0, 1, h0, h1, h3, h2, nishab ? 0 : orta(0), nishab ? 0 : orta(1), 0);
    let kes =Y[b + 2] > keng && !nishab && Math.hypot(ax - dx, az - dz) > keng ? 2 : 1;
    // ko'ndalangiga: supa yoki jar chetida yer tasmaning o'rtasidan chiqib qolmasin (yoki o'rtasi havoda qolmasin): farq `kondalang` dan oshsa, tasma ko'ndalangiga ham maydaroq bo'linadi
    if (!nishab) for (; kes < 16; kes *= 2) {
      let e = 0;
      for (let i = 0; i < tn && e <= kondalang; i++) {
        const t = T[i], lx = ax + (bx - ax) * t, lz = az + (bz - az) * t, qx = dx + (cx - dx) * t - lx, qz = dz + (cz - dz) * t - lz; let old = balandlik(lx, -lz);
        for (let c = 1; c <= kes; c++) { const f = c / kes, fm = f - 0.5 / kes, hf = balandlik(lx + qx * f, -(lz + qz * f)); e = Math.max(e, Math.abs(balandlik(lx + qx * fm, -(lz + qz * fm)) - (old + hf) / 2)); old = hf; }
      }
      if (e <= kondalang) break;
    }
    while (m + (tn - 1) * kes > sig) kattalashtir();
    for (let i = 0; i < tn - 1; i++) for (let c = 0; c < kes; c++) {
      const t0 = T[i], t1 = T[i + 1], c0 = c / kes, c1 = (c + 1) / kes, w = m++;
      for (let v = 0; v < 4; v++) {
        const t = v === 1 || v === 2 ? t1 : t0, f = v > 1 ? c1 : c0, k0 = (1 - t) * (1 - f), k1 = t * (1 - f), k2 = t * f, k3 = (1 - t) * f, i3 = w * 12 + v * 3, i4 = w * 16 + v * 4;
        const x = k0 * ax + k1 * bx + k2 * cx + k3 * dx, z = k0 * az + k1 * bz + k2 * cz + k3 * dz, tep = k0 * P[a + 1] + k1 * P[a + 4] + k2 * P[a + 7] + k3 * P[a + 10], h = qiyalik(x, -z, o);
        p[i3] = x; p[i3 + 1] = tep + h; p[i3 + 2] = z;
        let nx = Q[a + v * 3], ny = Q[a + v * 3 + 1], nz = Q[a + v * 3 + 2];
        if (ny > 0.9) { nx = -o[0]; ny = 1; nz = o[1]; const l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l; }
        q[i3] = nx; q[i3 + 1] = ny; q[i3 + 2] = nz;
        for (let e = 0; e < 4; e++) { y[i4 + e] = k0 * Y[b + e] + k1 * Y[b + 4 + e] + k2 * Y[b + 8 + e] + k3 * Y[b + 12 + e]; s[i4 + e] = k0 * S[b + e] + k1 * S[b + 4 + e] + k2 * S[b + 8 + e] + k3 * S[b + 12 + e]; }
        y[i4 + 3] = birXil ? Y[b + 3] : k0 * Y[b + 3] + k1 * Y[b + 7] + k2 * Y[b + 11] + k3 * Y[b + 15]; y[i4 + 2] = Y[b + 2];      // yarim en va kodning butun qismi o'zgarmaydi, tusi (kasr qismi) ulanishda silliq o'tadi
      }
    }
  }
  const I = new Uint32Array(m * 6); for (let i = 0, k = 0; k < m; k++) { const v = k * 4; I[i++] = v; I[i++] = v + 1; I[i++] = v + 2; I[i++] = v; I[i++] = v + 2; I[i++] = v + 3; }
  g.setAttribute('position', new THREE.BufferAttribute(p.slice(0, m * 12), 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.slice(0, m * 12), 3));
  g.setAttribute('yol', new THREE.BufferAttribute(y.slice(0, m * 16), 4)); g.setAttribute('qosh', new THREE.BufferAttribute(s.slice(0, m * 16), 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
  YOTQIZ.oldin += n * 2; YOTQIZ.keyin += m * 2;
  return g;
}

// ---------- kechki chiroq dog'i ----------
// Chiroqlar ostidagi yorug' doiralar shaharning yer tasvirida bor (js/terrain.js, emissiveMap), lekin yo'l endi alohida qatlam bo'lib uning ustida yotadi va dog'ni yopib qo'ygan edi: ko'cha
// qop-qora ko'rinardi. Yo'l o'sha tasvirni o'z rangiga ko'paytirib oladi. Tasvir ustunlar surilgandan keyin chiziladi (chiroq.js), shuning uchun dog' chindan yonib turgan ustun tagida.
// NUR.kuch: ko'z bilan tanlangan son (taxmin). Kunduzi hisoblanmaydi.
export const NUR = { kuch: 4.2 };
function nurYama(m, env) {
  const eski = m.onBeforeCompile, kalit = m.customProgramCacheKey(), r1 = v => v.toFixed(1);
  m.onBeforeCompile = function (sh, r) {
    eski.call(this, sh, r); if (!sh.fragmentShader.includes('#include <emissivemap_fragment>')) { console.warn('kechki nur: shaderda joy topilmadi'); return; }
    sh.uniforms.tNur = { value: env.groundMat.emissiveMap }; sh.uniforms.uTun = env.U.night;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNur; uniform float uTun;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif (uTun > 0.0) totalEmissiveRadiance += diffuseColor.rgb * texture2D(tNur, vec2((vYer.x - (${r1(BOUNDS.minX)})) / ${r1(WIDTH)}, (-vYer.y - (${r1(BOUNDS.minY)})) / ${r1(DEPTH)})).rgb * uTun * ${NUR.kuch.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => `${kalit}-nur`; m.needsUpdate = true;
}

export function yolGeometriya(city, sites, kesmalar = null) { const K = kesmalar || kesmalarQur(city, sites), g = tekisYerda(() => ASL.yolGeometriya(city, sites, K)); yotqiz(toldir(g.yol, K)); yotqiz(g.bordyur); return g; }

export function yolQur(q) {
  const t0 = performance.now(), K = q.kesmalar || kesmalarQur(q.city, q.sites), R = tekisYerda(() => ASL.yolQur({ ...q, kesmalar: K })), t1 = performance.now(); YOTQIZ.oldin = YOTQIZ.keyin = 0;
  toldir(R.group.children[0].geometry, K); TOLDIR.ms = Math.round(performance.now() - t1);
  holatYoz(R.group.children[0].geometry, q.city); holatYama(R.group.children[0].material);
  if (TUN.nur) for (const m of R.group.children) nurYama(m.material, q.env);                // kechqurun: yo'l va bordyur
  for (const m of R.group.children) yotqiz(m.geometry);
  YOTQIZ.ms = Math.round(performance.now() - t1); YOTQIZ.jami = Math.round(performance.now() - t0);
  return R;
}
