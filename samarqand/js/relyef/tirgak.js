// Tosh poydevor, tirgak. Qiyalikdagi uyning pastki tomonida poydevor ko'rinib qoladi: haqiqiy ko'chada u toshdan terilgan tirgak devor bo'ladi, uy devorining davomi emas.
// Har uyning ko'rinadigan tomonlariga (oldidagi yer poydevordan `boshi` dan ko'p past bo'lsa) devordan sal chiqib turgan, pastga qarab kengaygan tosh belbog' qo'yiladi. Tosh terilishi canvas'da chizilgan.
import * as THREE from 'three';
import { BOUNDS, WIDTH, MeshBuilder, lin, rng, hash2 } from '../util.js';
import { toTexture } from '../textures.js';
import { balandlik } from './relyef.js';
import { royxat } from './poydevor.js';

// m. qiya: har metr chuqurlikda shuncha kengayadi; tepa: poldan shuncha pastda boshlanadi; uv: rasmning tomoni
// chiqiq + qiya * chuqurlik eshik tavaqasining yuzidan (devordan 0,082 m, sifat3/bino.js) kichik bo'lishi shart: aks holda ko'cha balandligidagi eshikning pasti toshning orqasida qoladi.
export const TIRGAK = { boshi: 0.45, chiqiq: 0.03, qiya: 0.012, tepa: 0.04, chuqur: 0.35, uv: 2.4, bino: 0, tomon: 0, uchburchak: 0, ms: 0 };

// Notekis qatorli tosh terish, 2,4 x 2,4 m, to'rt tomoni ham ulanadi.
function toshRasm(n = 512) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), r = rng(5077), T = 2.4, m = n / T, qator = [];
  g.fillStyle = '#968b77'; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 2600; k++) { const v = 118 + r() * 60 | 0; g.fillStyle = `rgba(${v + 14},${v + 4},${v - 14},0.35)`; g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); }      // qorishma
  for (let h = 0; h < T - 0.01;) { let q = 0.2 + r() * 0.17; if (T - h - q < 0.2) q = T - h; qator.push([h, q]); h += q; }
  const RANG = ['#b9ad95', '#aba08b', '#a19988', '#bfb39a', '#989080', '#b0a38a', '#a8a194'];
  for (const [y0, qh] of qator) {
    const bosh = r() * 0.4, oxir = bosh + T;
    for (let x = bosh; x < oxir - 0.01;) {
      let w = 0.2 + r() * 0.42; if (oxir - x - w < 0.2) w = oxir - x;
      const e = 0.012, q = 0.02, rang = RANG[r() * RANG.length | 0], don = Array.from({ length: 26 }, () => [r(), r(), r(), r()]);
      const t = [[x + e + r() * q, y0 + e + r() * q], [x + w - e - r() * q, y0 + e + r() * q], [x + w - e - r() * q, y0 + qh - e - r() * q], [x + e + r() * q, y0 + qh - e - r() * q]];
      for (const dx of [0, -T]) {                                         // o'ng chetdan chiqqani chapdan davom etadi
        const P = t.map(p => [(p[0] + dx) * m, p[1] * m]), k = 0.12;
        g.save(); g.beginPath();
        for (let i = 0; i < 4; i++) {                                     // burchagi yumaloqlangan to'rtburchak
          const a = P[i], b = P[(i + 1) % 4], s = P[(i + 2) % 4], bx = a[0] + (b[0] - a[0]) * k, by = a[1] + (b[1] - a[1]) * k;
          if (i) g.lineTo(bx, by); else g.moveTo(bx, by);
          g.lineTo(b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k); g.quadraticCurveTo(b[0], b[1], b[0] + (s[0] - b[0]) * k, b[1] + (s[1] - b[1]) * k);
        }
        g.closePath(); g.fillStyle = rang; g.fill(); g.clip();
        for (const o of don) { g.fillStyle = o[2] > 0.5 ? `rgba(255,246,222,${0.10 * o[3]})` : `rgba(40,30,18,${0.16 * o[3]})`; g.beginPath(); g.ellipse((x + dx + o[0] * w) * m, (y0 + o[1] * qh) * m, 2 + o[3] * 11, 1 + o[3] * 6, o[2] * 3, 0, 7); g.fill(); }
        const sv = g.createLinearGradient(0, y0 * m, 0, (y0 + qh) * m);   // toshning tepasi yorug', tagi soyada
        sv.addColorStop(0, 'rgba(255,248,228,0.34)'); sv.addColorStop(0.22, 'rgba(255,248,228,0.05)'); sv.addColorStop(0.7, 'rgba(30,22,12,0.04)'); sv.addColorStop(1, 'rgba(30,22,12,0.30)');
        g.fillStyle = sv; g.fillRect((x + dx) * m, y0 * m, w * m, qh * m); g.restore();
      }
      x += w;
    }
  }
  return c;
}

export function tirgakQur(city, sites, env) {
  const t0 = performance.now(), { boshi, chiqiq, qiya, tepa, chuqur, uv } = TIRGAK, CS = 430, NX = Math.ceil(WIDTH / CS), bolak = new Map(), guruh = new THREE.Group();
  const RANG = ['#d9cfbd', '#cfc4b2', '#e2d6bf', '#c9c3b8'].map(h => lin(h));
  TIRGAK.bino = TIRGAK.tomon = TIRGAK.uchburchak = 0; guruh.name = 'relyef-tirgak';
  royxat(city, sites).forEach((q, nomer) => {
    if (q.tag - q.past < boshi) return;
    const { pts, tag, past } = q, n = pts.length, N = [], kor = [], tub = past - chuqur; let eng = 0;
    for (let i = 0; i < n; i++) {                                         // tomonlar: tashqi normal, uzunlik, oldidagi yer poydevordan qancha past
      const a = pts[i], c = pts[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / L, ny = -(c[0] - a[0]) / L, m = Math.max(1, Math.ceil(L / 2.5)); let yer = Infinity;
      for (let k = 0; k <= m; k++) yer = Math.min(yer, balandlik(a[0] + (c[0] - a[0]) * k / m + nx * 0.2, a[1] + (c[1] - a[1]) * k / m + ny * 0.2));
      N.push([nx, ny, L]); kor.push(tag - yer); eng = Math.max(eng, tag - yer);
    }
    if (eng < boshi) return;
    const f = 0.86 + hash2(nomer, 31) * 0.24, [r, g, b] = RANG[Math.floor(hash2(nomer, 17) * RANG.length)].map(v => v * f), y1 = tag - tepa, d0 = chiqiq, d1 = chiqiq + qiya * (y1 - tub);
    const J = pts.map((p, i) => {                                         // burchak: ikki tomon normalining o'rtasi, tomonlar ulanib turadi
      const a = N[(i + n - 1) % n], c = N[i], l = Math.hypot(a[0] + c[0], a[1] + c[1]); let x = c[0], y = c[1];
      if (l > 0.2) { x = (a[0] + c[0]) / l; y = (a[1] + c[1]) / l; }
      const s = 1 / Math.max(0.42, x * c[0] + y * c[1]); return [p[0], p[1], x * s, y * s];
    });
    const key = Math.floor((pts[0][0] - BOUNDS.minX) / CS) + NX * Math.floor((pts[0][1] - BOUNDS.minY) / CS); let mb = bolak.get(key); if (!mb) bolak.set(key, mb = new MeshBuilder());
    let u = hash2(nomer, 5) * 3;
    for (let i = 0; i < n; i++) {
      const L = N[i][2], A = J[i], C = J[(i + 1) % n], u0 = u / uv, u1 = (u + L) / uv, v0 = (tub - tag) / uv, v1 = -tepa / uv; u += L;
      if (kor[i] < 0.14 || L < 0.05) continue;
      const X = (p, d) => p[0] + p[2] * d, Z = (p, d) => -(p[1] + p[3] * d);
      mb.quad4(X(A, d1), tub, Z(A, d1), X(C, d1), tub, Z(C, d1), X(C, d0), y1, Z(C, d0), X(A, d0), y1, Z(A, d0), u0, v0, u1, v0, u1, v1, u0, v1, r, g, b);
      mb.quad4(X(A, d0), y1, Z(A, d0), X(C, d0), y1, Z(C, d0), X(C, -0.02), y1 + 0.015, Z(C, -0.02), X(A, -0.02), y1 + 0.015, Z(A, -0.02), u0, 0.02, u1, 0.02, u1, 0.055, u0, 0.055, r * 1.12, g * 1.12, b * 1.12);      // tepasi
      TIRGAK.tomon++;
    }
    TIRGAK.bino++;
  });
  const mat = env.reg(new THREE.MeshStandardMaterial({ map: toTexture(toshRasm()), vertexColors: true, roughness: 0.95 }));
  for (const mb of bolak.values()) {
    const g = mb.build(); if (!g) continue;
    const o = new THREE.Mesh(g, mat); o.name = 'relyef-tirgak'; o.receiveShadow = true; o.matrixAutoUpdate = false; o.updateMatrix(); guruh.add(o); TIRGAK.uchburchak += g.index.count / 3;
  }
  TIRGAK.ms = Math.round(performance.now() - t0);
  return guruh;
}
