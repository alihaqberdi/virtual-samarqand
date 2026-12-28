// Umumiy yordamchilar: tasodifiy sonlar, poligon geometriyasi, mesh yig'uvchi.
// Xarita koordinatalari: x = sharq, y = shimol (metr). Sahna: X = x, Y = balandlik, Z = -y.
import * as THREE from 'three';

export const BOUNDS = { minX: -1690, maxX: 1740, minY: -1265, maxY: 1675 };
export const WIDTH = BOUNDS.maxX - BOUNDS.minX;
export const DEPTH = BOUNDS.maxY - BOUNDS.minY;

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const inBounds = (x, y, m = 0) => x > BOUNDS.minX + m && x < BOUNDS.maxX - m && y > BOUNDS.minY + m && y < BOUNDS.maxY - m;

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(ix, iy) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); a *= 0.5; f *= 2.03; }
  return s;
}

// ---------- poligonlar ----------

export function decode(a) {
  const n = a.length >> 1, out = new Array(n);
  let x = 0, y = 0;
  for (let i = 0; i < n; i++) { x += a[2 * i]; y += a[2 * i + 1]; out[i] = [x / 10, y / 10]; }
  return out;
}

export function signedArea(p) {
  let a = 0;
  for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n]; a += p[i][0] * q[1] - q[0] * p[i][1]; }
  return a / 2;
}

export function centroid(p) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, n = p.length; i < n; i++) {
    const q = p[(i + 1) % n], f = p[i][0] * q[1] - q[0] * p[i][1];
    a += f; cx += (p[i][0] + q[0]) * f; cy += (p[i][1] + q[1]) * f;
  }
  if (Math.abs(a) < 1e-6) return [p[0][0], p[0][1]];
  return [cx / (3 * a), cy / (3 * a)];
}

// Eng kichik yuzali yo'naltirilgan to'rtburchak. u = w o'qi, v = (-uy, ux) = d o'qi.
export function obb(p) {
  let best = null;
  const n = p.length;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const L = Math.hypot(dx, dy);
    if (L < 0.4) continue;
    dx /= L; dy /= L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let k = 0; k < n; k++) {
      const q = p[k], u = q[0] * dx + q[1] * dy, v = -q[0] * dy + q[1] * dx;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area) {
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
      best = { area, w: u1 - u0, d: v1 - v0, ux: dx, uy: dy, cx: cu * dx - cv * dy, cy: cu * dy + cv * dx };
    }
  }
  return best;
}

export function pointInRing(x, y, p) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function ringBounds(p) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
  return [x0, y0, x1, y1];
}

// Yodgorlikning mahalliy koordinata tizimi: +Z = fasad yo'nalishi, +X = fasadga qaraganda o'ng tomon.
export function frameFrom(o, toward, isDirection = false) {
  let tx = isDirection ? toward[0] : toward[0] - o.cx, ty = isDirection ? toward[1] : toward[1] - o.cy;
  const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
  const cands = [[o.ux, o.uy, o.w, o.d], [-o.ux, -o.uy, o.w, o.d], [-o.uy, o.ux, o.d, o.w], [o.uy, -o.ux, o.d, o.w]];
  let best = cands[0], bd = -2;
  for (const c of cands) { const d = c[0] * tx + c[1] * ty; if (d > bd) { bd = d; best = c; } }
  return makeFrame(o.cx, o.cy, best[0], best[1], best[3], best[2]);
}

export function makeFrame(cx, cy, fx, fy, W, D) {
  return {
    cx, cy, fx, fy, rx: -fy, ry: fx, W, D, rotY: Math.atan2(fx, -fy),
    toMap(lx, lz) { return [this.cx + this.rx * lx + this.fx * lz, this.cy + this.ry * lx + this.fy * lz]; },
    toLocal(x, y) { const dx = x - this.cx, dy = y - this.cy; return [dx * this.rx + dy * this.ry, dx * this.fx + dy * this.fy]; },
    contains(x, y, m = 0) { const l = this.toLocal(x, y); return Math.abs(l[0]) < this.W / 2 + m && Math.abs(l[1]) < this.D / 2 + m; },
  };
}

// ---------- mesh yig'uvchi ----------

export class MeshBuilder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; this.count = 0; }

  vert(x, y, z, nx, ny, nz, u, v, r, g, b) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, v); this.c.push(r, g, b);
    return this.count++;
  }

  // a,b,c,d — tashqaridan qaraganda soat miliga teskari; uv to'rtburchagi (u0,v0)-(u1,v1)
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0, v0, u1, v1, r, g, b) {
    this.quad4(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0, v0, u1, v0, u1, v1, u0, v1, r, g, b);
  }

  quad4(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ua, va, ub, vb, uc, vc, ud, vd, r, g, b) {
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az, e2x = dx - ax, e2y = dy - ay, e2z = dz - az;
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i0 = this.vert(ax, ay, az, nx, ny, nz, ua, va, r, g, b);
    this.vert(bx, by, bz, nx, ny, nz, ub, vb, r, g, b);
    this.vert(cx, cy, cz, nx, ny, nz, uc, vc, r, g, b);
    this.vert(dx, dy, dz, nx, ny, nz, ud, vd, r, g, b);
    this.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }

  tri(ax, ay, az, bx, by, bz, cx, cy, cz, ua, va, ub, vb, uc, vc, r, g, b) {
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az, e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i0 = this.vert(ax, ay, az, nx, ny, nz, ua, va, r, g, b);
    this.vert(bx, by, bz, nx, ny, nz, ub, vb, r, g, b);
    this.vert(cx, cy, cz, nx, ny, nz, uc, vc, r, g, b);
    this.i.push(i0, i0 + 1, i0 + 2);
  }

  build() {
    if (!this.count) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

// sRGB hex -> chiziqli [r,g,b] (vertex ranglari uchun)
const _c = new THREE.Color();
export function lin(hex, mul = 1) { _c.set(hex); return [_c.r * mul, _c.g * mul, _c.b * mul]; }

// Kesmani chegaraga qirqish (Liang–Barsky). Natija: [ax, ay, bx, by] yoki null.
export function clipSegment(ax, ay, bx, by, m = 0) {
  const x0 = BOUNDS.minX + m, x1 = BOUNDS.maxX - m, y0 = BOUNDS.minY + m, y1 = BOUNDS.maxY - m;
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  const P = [-dx, dx, -dy, dy], Q = [ax - x0, x1 - ax, ay - y0, y1 - ay];
  for (let k = 0; k < 4; k++) {
    if (P[k] === 0) { if (Q[k] < 0) return null; }
    else { const t = Q[k] / P[k]; if (P[k] < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; } }
  }
  return [ax + dx * t0, ay + dy * t0, ax + dx * t1, ay + dy * t1];
}

// Siniq chiziqni chegaraga qirqib, bir yoki bir nechta bo'lakka ajratadi.
export function clipPolyline(p, m = 0) {
  const runs = []; let cur = null;
  for (let i = 0; i < p.length - 1; i++) {
    const c = clipSegment(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], m);
    if (!c) { cur = null; continue; }
    if (cur && Math.abs(cur[cur.length - 1][0] - c[0]) < 1e-6 && Math.abs(cur[cur.length - 1][1] - c[1]) < 1e-6) cur.push([c[2], c[3]]);
    else { cur = [[c[0], c[1]], [c[2], c[3]]]; runs.push(cur); }
  }
  return runs.filter(r => r.length >= 2);
}
