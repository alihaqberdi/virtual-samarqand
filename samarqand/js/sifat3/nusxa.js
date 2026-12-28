// Shahar sifati 2: ko'p nusxali buyumlar (simyog'och, chiroq, soyabon) uchun umumiy yordamchilar.
// Shahar bo'ylab minglab nusxa bor, lekin har kadrda faqat kamera yaqinidagilari chiziladi: bitta tur = bitta chaqiriq.
import * as THREE from 'three';
import { BOUNDS, WIDTH, DEPTH, clamp, pointInRing, ringBounds } from '../util.js';

// ---------- mayda shakllar: hammasi bitta geometriyaga yig'iladi, rangi uchida (vertex color) ----------
// rang: [r, g, b, a]. a = 1 oddiy (yozilmasa ham shu), 0 oyna (yaltiroq), 2 bo'yaladigan joy: nusxaning o'z rangiga ko'paytiriladi (bino.js dagi material).
export class Shakl {
  constructor() { this.p = []; this.m = []; this.c = []; this.i = []; this.n = 0; }
  uch(x, y, z, nx, ny, nz, r) { this.p.push(x, y, z); this.m.push(nx, ny, nz); this.c.push(r[0], r[1], r[2], r[3] === undefined ? 1 : r[3]); return this.n++; }
  // to'rtburchak yuz: a, b, c, d tashqaridan qaraganda soat miliga teskari
  yuz(a, b, c, d, r) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const k = this.uch(...a, nx, ny, nz, r); this.uch(...b, nx, ny, nz, r); this.uch(...c, nx, ny, nz, r); this.uch(...d, nx, ny, nz, r);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this;
  }
  // o'qi a dan b ga ketgan, uchlari ra va rb radiusli n qirrali naycha; qopqoq: b uchi yopiladi
  nay(a, b, ra, rb, n, r, qopqoq = false, burilish = 0) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1; d.forEach((v, k) => { d[k] = v / L; });
    const s = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]; const ul = Math.hypot(...u); u = u.map(v => v / ul);
    const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], bosh = this.n;
    for (let k = 0; k <= n; k++) {
      const t = k / n * Math.PI * 2 + burilish, c = Math.cos(t), q = Math.sin(t), nx = u[0] * c + w[0] * q, ny = u[1] * c + w[1] * q, nz = u[2] * c + w[2] * q;
      this.uch(a[0] + nx * ra, a[1] + ny * ra, a[2] + nz * ra, nx, ny, nz, r); this.uch(b[0] + nx * rb, b[1] + ny * rb, b[2] + nz * rb, nx, ny, nz, r);
    }
    for (let k = 0; k < n; k++) { const o = bosh + k * 2; this.i.push(o, o + 2, o + 3, o, o + 3, o + 1); }
    if (qopqoq) { const m = this.uch(...b, ...d, r), o = this.n; for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2 + burilish, c = Math.cos(t), q = Math.sin(t); this.uch(b[0] + (u[0] * c + w[0] * q) * rb, b[1] + (u[1] * c + w[1] * q) * rb, b[2] + (u[2] * c + w[2] * q) * rb, ...d, r); } for (let k = 0; k < n; k++) this.i.push(m, o + k, o + k + 1); }
    return this;
  }
  quti(x, y, z, a, b, c, r) {       // markazi x, y, z; o'lchami a, b, c
    const X = [x - a / 2, x + a / 2], Y = [y - b / 2, y + b / 2], Z = [z - c / 2, z + c / 2];
    this.yuz([X[0], Y[0], Z[1]], [X[1], Y[0], Z[1]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]], r).yuz([X[1], Y[0], Z[0]], [X[0], Y[0], Z[0]], [X[0], Y[1], Z[0]], [X[1], Y[1], Z[0]], r);
    this.yuz([X[1], Y[0], Z[1]], [X[1], Y[0], Z[0]], [X[1], Y[1], Z[0]], [X[1], Y[1], Z[1]], r).yuz([X[0], Y[0], Z[0]], [X[0], Y[0], Z[1]], [X[0], Y[1], Z[1]], [X[0], Y[1], Z[0]], r);
    return this.yuz([X[0], Y[1], Z[1]], [X[1], Y[1], Z[1]], [X[1], Y[1], Z[0]], [X[0], Y[1], Z[0]], r).yuz([X[0], Y[0], Z[0]], [X[1], Y[0], Z[0]], [X[1], Y[0], Z[1]], [X[0], Y[0], Z[1]], r);
  }
  qur() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.m, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4));
    g.setIndex(this.i); return g;
  }
}

// ---------- kamera yaqinidagi nusxalar ----------
// joylar: [{ m: Matrix4 elementlari (16), rang }] yoki tekis ro'yxat { n, M: [16 tadan], C: [3 tadan] } (minglab nusxada tezroq); radius: shundan narida chizilmaydi; yangilanish kamera `qadam` metr yurganda.
export class Yaqin {
  constructor(geo, mat, joylar, { radius = 260, qadam = 16, soya = true, engKop = 900, nom = '' } = {}) {
    const yassi = !Array.isArray(joylar); this.n = yassi ? joylar.n : joylar.length; this.R2 = radius * radius; this.qadam2 = qadam * qadam; this.engKop = Math.min(engKop, this.n);
    if (yassi) { this.M = new Float32Array(joylar.M); if (joylar.C.length) this.C = new Float32Array(joylar.C); }
    else {
      this.M = new Float32Array(this.n * 16); joylar.forEach((j, i) => this.M.set(j.m, i * 16));
      if (this.n > 0 && joylar[0].rang) { this.C = new Float32Array(this.n * 3); joylar.forEach((j, i) => this.C.set(j.rang, i * 3)); }
    }
    this.x = new Float32Array(this.n); this.z = new Float32Array(this.n); for (let i = 0; i < this.n; i++) { this.x[i] = this.M[i * 16 + 12]; this.z[i] = this.M[i * 16 + 14]; }
    const rangli = !!this.C;
    const t = this.tor = new THREE.InstancedMesh(geo, mat, Math.max(1, this.engKop));
    t.name = nom; t.count = 0; t.frustumCulled = false; t.castShadow = soya; t.receiveShadow = true; t.matrixAutoUpdate = false; t.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (rangli) { t.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, this.engKop) * 3), 3); t.instanceColor.setUsage(THREE.DynamicDrawUsage); }
    this.kx = Infinity; this.kz = 0;
  }
  yangila(cx, cz) {
    const dx = cx - this.kx, dz = cz - this.kz; if (dx * dx + dz * dz < this.qadam2) return;
    this.kx = cx; this.kz = cz; const A = this.tor.instanceMatrix.array; let k = 0;
    for (let i = 0; i < this.n && k < this.engKop; i++) { const a = this.x[i] - cx, b = this.z[i] - cz; if (a * a + b * b < this.R2) { A.set(this.M.subarray(i * 16, i * 16 + 16), k * 16); if (this.C) this.tor.instanceColor.array.set(this.C.subarray(i * 3, i * 3 + 3), k * 3); k++; } }
    this.tor.count = k; this.tor.instanceMatrix.needsUpdate = true; if (this.C) this.tor.instanceColor.needsUpdate = true;
  }
}

// ---------- bino bor-yo'qligi ----------
export function binolarQur(city) {
  const KAT = 24, nx = Math.ceil(WIDTH / KAT) + 1, ny = Math.ceil(DEPTH / KAT) + 1, jadval = new Map();
  const kx = x => clamp(Math.floor((x - BOUNDS.minX) / KAT), 0, nx - 1), ky = y => clamp(Math.floor((y - BOUNDS.minY) / KAT), 0, ny - 1);
  for (const b of city.buildings) { const q = ringBounds(b.pts); for (let y = ky(q[1] - 2); y <= ky(q[3] + 2); y++) for (let x = kx(q[0] - 2); x <= kx(q[2] + 2); x++) { const k = y * nx + x; let l = jadval.get(k); if (!l) jadval.set(k, l = []); l.push(b.pts, q); } }
  // nuqta bino ichida yoki devoridan z metrdan yaqinmi
  return (x, y, z = 0) => {
    const l = jadval.get(ky(y) * nx + kx(x)); if (!l) return false;
    for (let k = 0; k < l.length; k += 2) {
      const pts = l[k], c = l[k + 1]; if (x < c[0] - z || y < c[1] - z || x > c[2] + z || y > c[3] + z) continue;      // to'rtburchagidan tashqarida
      if (pointInRing(x, y, pts)) return true;
      if (z > 0) for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), ex = x - p[0] - dx * t, ey = y - p[1] - dy * t; if (ex * ex + ey * ey < z * z) return true; }
    }
    return false;
  };
}
