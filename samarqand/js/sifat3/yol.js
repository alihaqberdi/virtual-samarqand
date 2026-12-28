// Yo'llar, sifat 2. Joyi, eni va balandligi city.js dagi buildRoads bilan bir xil (o'yin fizikasi, shina izi va mayda narsalar shunga bog'langan).
// Farqi: har nuqtada yo'l o'qidan masofa va yo'l bo'ylab masofa METRDA beriladi, chiziq, asfalt tusi, plita va chang shader'da shundan hisoblanadi.
// Bordyur asosiy ko'chalarda (0-2-sinf) o'yin fizikasidagi yo'l chetining aynan o'sha chizig'ida: toqnashuv.js dagi yolda() qoidasi (o'qdan eni/2,
// uchlari yumaloq). Boshqa yo'l ustidan o'tadigan joyda bordyur uziladi va uchi pasayadi.
import * as THREE from 'three';
import { BOUNDS, WIDTH, DEPTH, clamp, clipPolyline, hash2 } from '../util.js';
import { heightAt } from '../terrain.js';
import { CHIZIQ_GLSL, YER_GLSL } from './yuza.js';

export const YOL = {
  baland: 0.14,                 // m: qoplamaning yerdan balandligi. O'ZGARTIRILMAYDI (city.js, toqnashuv.js, effekt.js da ham shu son)
  bordyur: { baland: 0.12, en: 0.16, qiya: 0.5, engQisqa: 1.4, sinf: 2 },   // m; qiya: uzilgan joyda shuncha uzunlikda pasayadi; sinf: shu va undan katta yo'llarga
  nishab: 0.4,                  // m: bordyursiz yo'l chetidan yerga tushadigan tuproq qiyaligi
  chetChiziq: 0.45,             // m: chet chizig'i yo'l chetidan shuncha ichkarida
  zebraOraliq: 30,              // m: ikki chorraha orasi shundan qisqa bo'lsa, piyoda o'tish joyi chizilmaydi
};
const TUR = [0, 0, 0, 1, 2, 3, 4, 5, 6], BORDYUR = 7;                     // yo'l sinfi (data.js) -> shader turi: 0 asfalt, 1 mahalla ko'chasi, 2 xizmat, 3 piyodalar ko'chasi, 4 yo'lka, 5 zina, 6 tuproq yo'l
const TARTIB = [9, 8, 7, 5, 4, 6, 2, 3, 3];                              // chizish tartibi: kattasi ustiga tushadi (0 nishab)

// ---------- to'rtburchaklar yig'uvchisi ----------
class Tasma {
  constructor(n = 2048) { this.n = 0; this.sig = n; this.p = new Float32Array(n * 3); this.m = new Float32Array(n * 3); this.y = new Float32Array(n * 4); this.q = new Float32Array(n * 4); }
  kattalashtir() {
    this.sig *= 2;
    for (const k of ['p', 'm', 'y', 'q']) { const a = new Float32Array(this[k].length * 2); a.set(this[k]); this[k] = a; }
  }
  // burchak: joy (xaritada x, y; h balandlik), normal (sahnada), yol (o'qdan masofa, bo'ylama masofa, yarim en, kod), qosh (orqadagi va oldindagi chorraha, tashqari yo'nalish)
  nuqta(x, y, h, nx, ny, nz, a, b, c, d, e, f, g, k) {
    if (this.n >= this.sig) this.kattalashtir();
    const i = this.n * 3, j = this.n * 4; this.n++;
    this.p[i] = x; this.p[i + 1] = h; this.p[i + 2] = -y; this.m[i] = nx; this.m[i + 1] = ny; this.m[i + 2] = nz;
    this.y[j] = a; this.y[j + 1] = b; this.y[j + 2] = c; this.y[j + 3] = d; this.q[j] = e; this.q[j + 1] = f; this.q[j + 2] = g; this.q[j + 3] = k;
  }
}

function yigGeometriya(tasmalar) {
  let n = 0; for (const t of tasmalar) n += t.n;
  const P = new Float32Array(n * 3), M = new Float32Array(n * 3), Y = new Float32Array(n * 4), Q = new Float32Array(n * 4), I = new Uint32Array(n / 4 * 6);
  let o = 0;
  for (const t of tasmalar) { P.set(t.p.subarray(0, t.n * 3), o * 3); M.set(t.m.subarray(0, t.n * 3), o * 3); Y.set(t.y.subarray(0, t.n * 4), o * 4); Q.set(t.q.subarray(0, t.n * 4), o * 4); o += t.n; }
  for (let i = 0, k = 0; i < n; i += 4) { I[k++] = i; I[k++] = i + 1; I[k++] = i + 2; I[k++] = i; I[k++] = i + 2; I[k++] = i + 3; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M, 3));
  g.setAttribute('yol', new THREE.BufferAttribute(Y, 4)); g.setAttribute('qosh', new THREE.BufferAttribute(Q, 4));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3((BOUNDS.minX + BOUNDS.maxX) / 2, 0, -(BOUNDS.minY + BOUNDS.maxY) / 2), Math.hypot(WIDTH, DEPTH) / 2 + 50);
  return g;
}

// ---------- hamma chizilgan yo'l kesmalari: chorraha va bordyur uzilishini topish uchun ----------
export function kesmalarQur(city, sites) {
  const KAT = 24, S = [];
  city.roads.forEach((rd, n) => {
    if (rd.fl & 2) return;
    for (let i = 0; i < rd.pts.length - 1; i++) {
      const a = rd.pts[i], b = rd.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 0.01 || (rd.cls >= 4 && sites.plazaHit((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))) continue;
      S.push(a[0], a[1], dx / L, dy / L, L, rd.width / 2, n, rd.cls);
    }
  });
  const soni = S.length / 8, nx = Math.ceil(WIDTH / KAT) + 2, ny = Math.ceil(DEPTH / KAT) + 2;
  const kx = x => clamp(Math.floor((x - BOUNDS.minX) / KAT) + 1, 0, nx - 1), ky = y => clamp(Math.floor((y - BOUNDS.minY) / KAT) + 1, 0, ny - 1);
  const bosh = new Uint32Array(nx * ny + 1), quti = new Uint16Array(soni * 4);
  for (let j = 0; j < soni; j++) {
    const o = j * 8, w = S[o + 5], x1 = S[o] + S[o + 2] * S[o + 4], y1 = S[o + 1] + S[o + 3] * S[o + 4];
    const a = quti[j * 4] = kx(Math.min(S[o], x1) - w), b = quti[j * 4 + 1] = kx(Math.max(S[o], x1) + w), c = quti[j * 4 + 2] = ky(Math.min(S[o + 1], y1) - w), d = quti[j * 4 + 3] = ky(Math.max(S[o + 1], y1) + w);
    for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) bosh[y * nx + x + 1]++;
  }
  for (let i = 0; i < nx * ny; i++) bosh[i + 1] += bosh[i];
  const royxat = new Uint32Array(bosh[nx * ny]), uch = bosh.slice(0, nx * ny);
  for (let j = 0; j < soni; j++) for (let y = quti[j * 4 + 2]; y <= quti[j * 4 + 3]; y++) for (let x = quti[j * 4]; x <= quti[j * 4 + 1]; x++) royxat[uch[y * nx + x]++] = j;
  const tamga = new Uint32Array(soni); let navbat = 0;
  // Kesma atrofidagi (z metr zaxira bilan) boshqa yo'llarning kesmalari.
  const atrof = (x0, y0, x1, y1, z, ozi, out) => {
    out.length = 0; navbat++;
    const a = kx(Math.min(x0, x1) - z), b = kx(Math.max(x0, x1) + z), c = ky(Math.min(y0, y1) - z), d = ky(Math.max(y0, y1) + z);
    for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) { const i = y * nx + x; for (let k = bosh[i]; k < bosh[i + 1]; k++) { const j = royxat[k]; if (tamga[j] !== navbat) { tamga[j] = navbat; if (S[j * 8 + 6] !== ozi) out.push(j); } } }
    return out;
  };
  return { S, atrof };
}

// Nurning (boshi ox, oy; yo'nalishi dx, dy; uzunligi L) to'rtburchak yoki doira ichidagi oralig'i: natija K[0], K[1].
const K = [0, 0];
function tortburchakda(S, j, ox, oy, dx, dy, L, uz) {
  const o = j * 8, ex = S[o + 2], ey = S[o + 3], Lj = S[o + 4], w = S[o + 5], rx = ox - S[o], ry = oy - S[o + 1];
  let s0 = 0, s1 = L;
  const a0 = rx * ex + ry * ey, a1 = dx * ex + dy * ey, b0 = ry * ex - rx * ey, b1 = dy * ex - dx * ey;
  if (Math.abs(a1) < 1e-6) { if (a0 < -uz || a0 > Lj + uz) return false; }
  else { const p = (-uz - a0) / a1, q = (Lj + uz - a0) / a1; s0 = Math.max(s0, Math.min(p, q)); s1 = Math.min(s1, Math.max(p, q)); }
  if (Math.abs(b1) < 1e-6) { if (Math.abs(b0) > w) return false; }
  else { const p = (-w - b0) / b1, q = (w - b0) / b1; s0 = Math.max(s0, Math.min(p, q)); s1 = Math.min(s1, Math.max(p, q)); }
  if (s1 - s0 < 0.02) return false;
  K[0] = s0; K[1] = s1; return true;
}
function doirada(cx, cy, w, ox, oy, dx, dy, L) {
  const rx = ox - cx, ry = oy - cy, b = rx * dx + ry * dy, D = b * b - (rx * rx + ry * ry - w * w);
  if (D <= 0) return false;
  const q = Math.sqrt(D), s0 = Math.max(0, -b - q), s1 = Math.min(L, -b + q);
  if (s1 - s0 < 0.02) return false;
  K[0] = s0; K[1] = s1; return true;
}
function birlashtir(a, oraliq) {              // [[s0, s1, belgi], ...]: kesishgani va orasi yaqini bitta bo'ladi
  if (a.length < 2) return a;
  a.sort((p, q) => p[0] - q[0]);
  const out = [a[0]];
  for (let i = 1; i < a.length; i++) { const o = out[out.length - 1]; if (a[i][0] <= o[1] + oraliq) { if (a[i][1] > o[1]) o[1] = a[i][1]; if (a[i][2]) o[2] = 1; } else out.push(a[i]); }
  return out;
}
const ichida = (a, d) => { for (let i = 0; i < a.length; i++) if (d > a[i][0] && d < a[i][1]) return true; return false; };

// ---------- geometriya ----------
export function yolGeometriya(city, sites, kesmalar = null) {
  const { S, atrof } = kesmalar || kesmalarQur(city, sites), qatlam = Array.from({ length: 10 }, () => new Tasma()), bordyur = new Tasma(8192), yaqin = [];
  const son = { bolak: 0, zebra: 0, bordyurM: 0, bordyurUzilish: 0 }, chorraha = [], BK = YOL.bordyur, H = YOL.baland;

  city.roads.forEach((rd, nomer) => {
    if (rd.fl & 2) return;
    const cls = rd.cls, hw = rd.width / 2, tur = TUR[cls], asfalt = cls <= 2, bir = (rd.fl & 4) ? 1 : 0, chetli = cls <= BK.sinf;
    const nl = asfalt ? clamp(rd.lanes || (cls === 0 ? 4 : 2), 1, 6) : 1, yosh = hash2(nomer, 77);
    const T = qatlam[TARTIB[cls]], N0 = qatlam[0], kod0 = tur + nl * 8 + bir * 64;
    for (const xom of clipPolyline(rd.pts, 1.5)) {
      if (cls >= 4) { const m = xom[xom.length >> 1]; if (sites.plazaHit(m[0], m[1])) continue; }
      // city.js dagi densify: tepalikda har 9 m da nuqta, balandlik ham shu nuqtalarda olinadi
      let pts = xom;
      if (xom.some(p => heightAt(p[0], p[1]) > 0.05)) {
        pts = [xom[0]];
        for (let i = 1; i < xom.length; i++) { const a = xom[i - 1], b = xom[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); for (let k = 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      }
      // kesimlar: chap va o'ng nuqta (city.js dagi ribbon formulasi)
      const n = pts.length, ks = new Array(n), dx = new Float64Array(n), dy = new Float64Array(n), uz = new Float64Array(n), dist = new Float64Array(n);
      for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; dx[i] = (b[0] - a[0]) / L; dy[i] = (b[1] - a[1]) / L; uz[i] = L; dist[i + 1] = dist[i] + L; }
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 1), b = Math.min(n - 2, i), n1x = -dy[a], n1y = dx[a], n2x = -dy[b], n2y = dx[b];
        let mx = n1x + n2x, my = n1y + n2y; const ml = Math.hypot(mx, my);
        if (ml < 1e-4) { mx = n2x; my = n2y; } else { mx /= ml; my /= ml; }
        const q = 1 / Math.max(0.5, mx * n2x + my * n2y), sc = hw * q, p = pts[i], lx = p[0] + mx * sc, ly = p[1] + my * sc, rx = p[0] - mx * sc, ry = p[1] - my * sc;
        ks[i] = { mx, my, q, lx, ly, rx, ry, lh: heightAt(lx, ly) + H, rh: heightAt(rx, ry) + H };
      }
      // chorrahalar: boshqa yo'l ustidan o'tadigan oraliqlar (yo'l bo'ylab masofada). Yo'nalishi 25 gradusdan yaqin yo'l hisobga olinmaydi (yonma-yon yo'nalish yoki davomi).
      let chapU = [], ortaU = [], ongU = [];
      const chetO = Math.max(0.2, hw - (asfalt ? YOL.chetChiziq : 0.2));
      if (cls <= 5 || cls === 8) for (let i = 0; i < n - 1; i++) {
        const p = pts[i], L = uz[i], ux = dx[i], uy = dy[i];
        atrof(p[0], p[1], pts[i + 1][0], pts[i + 1][1], hw, nomer, yaqin);
        for (let k = 0; k < yaqin.length; k++) {
          const j = yaqin[k], o = j * 8, c2 = S[o + 7], kes = Math.abs(ux * S[o + 3] - uy * S[o + 2]);
          if (c2 >= 6 || kes < 0.42) continue;
          if (tortburchakda(S, j, p[0] - uy * chetO, p[1] + ux * chetO, ux, uy, L, 0)) chapU.push([dist[i] + K[0], dist[i] + K[1], 0]);
          if (tortburchakda(S, j, p[0] + uy * chetO, p[1] - ux * chetO, ux, uy, L, 0)) ongU.push([dist[i] + K[0], dist[i] + K[1], 0]);
          if (asfalt && c2 <= 2 && tortburchakda(S, j, p[0], p[1], ux, uy, L, 1)) ortaU.push([dist[i] + K[0], dist[i] + K[1], kes > 0.75 && S[o + 5] > 3 ? 1 : 0]);
        }
      }
      chapU = birlashtir(chapU, 0.6); ongU = birlashtir(ongU, 0.6); ortaU = birlashtir(ortaU, 9);
      const zeb = asfalt && hw > 3 ? ortaU.filter(u => u[2] && u[1] - u[0] > 4) : [];

      // sirt: har kesma chorraha chegaralarida bo'linadi, bo'lak ichida belgilar o'zgarmaydi
      for (let i = 0; i < n - 1; i++) {
        const A = ks[i], B = ks[i + 1], p = pts[i], d0 = dist[i], L = uz[i], ux = dx[i], uy = dy[i], kes = [0, 1];
        for (const a of [chapU, ortaU, ongU]) for (const u of a) for (let k = 0; k < 2; k++) { const t = (u[k] - d0) / L; if (t > 0.002 && t < 0.998) kes.push(t); }
        if (kes.length > 2) kes.sort((a, b) => a - b);
        // yo'l o'qiga nisbatan aniq joy: burilishda ham chiziq siniqsiz
        const X = (x, y) => (y - p[1]) * ux - (x - p[0]) * uy, Y = (x, y) => d0 + (x - p[0]) * ux + (y - p[1]) * uy;
        const lx0 = X(A.lx, A.ly), ly0 = Y(A.lx, A.ly), rx0 = X(A.rx, A.ry), ry0 = Y(A.rx, A.ry), lx1 = X(B.lx, B.ly), ly1 = Y(B.lx, B.ly), rx1 = X(B.rx, B.ry), ry1 = Y(B.rx, B.ry);
        const f = (a, b, t) => a + (b - a) * t;
        for (let k = 0; k < kes.length - 1; k++) {
          const t0 = kes[k], t1 = kes[k + 1]; if (t1 - t0 < 1e-4) continue;
          const m = d0 + L * (t0 + t1) / 2, kod = kod0 + (ichida(chapU, m) ? 0 : 128) + (ichida(ortaU, m) ? 0 : 256) + (ichida(ongU, m) ? 0 : 512) + 0.1 + yosh * 0.5;
          let orqa = -1e4, old = 1e4;
          if (zeb.length) {
            for (const z of zeb) { if (z[1] <= m + 0.01 && z[1] > orqa) orqa = z[1]; if (z[0] >= m - 0.01 && z[0] < old) old = z[0]; }
            if (old - orqa < YOL.zebraOraliq) { orqa = -1e4; old = 1e4; }
          }
          const qoy = (t, s) => s > 0
            ? T.nuqta(f(A.lx, B.lx, t), f(A.ly, B.ly, t), f(A.lh, B.lh, t), 0, 1, 0, f(lx0, lx1, t), f(ly0, ly1, t), hw, kod, orqa, old, f(A.mx, B.mx, t) * 1.3, -f(A.my, B.my, t) * 1.3)
            : T.nuqta(f(A.rx, B.rx, t), f(A.ry, B.ry, t), f(A.rh, B.rh, t), 0, 1, 0, f(rx0, rx1, t), f(ry0, ry1, t), hw, kod, orqa, old, -f(A.mx, B.mx, t) * 1.3, f(A.my, B.my, t) * 1.3);
          qoy(t0, -1); qoy(t1, -1); qoy(t1, 1); qoy(t0, 1);
          son.bolak++;
        }
        // bordyursiz yo'l: chetidan yerga tushadigan qiyalik
        if (!chetli && cls !== 7) for (const s of [1, -1]) {
          const w = YOL.nishab, kod = kod0 + 896 + 0.1 + yosh * 0.5;
          const a1 = s > 0 ? [A.lx, A.ly, A.lh] : [A.rx, A.ry, A.rh], b1 = s > 0 ? [B.lx, B.ly, B.lh] : [B.rx, B.ry, B.rh];
          const tash = (C, q) => { const x = q[0] + C.mx * w * C.q * s, y = q[1] + C.my * w * C.q * s; return [x, y, heightAt(x, y) - 0.02]; };
          const a2 = tash(A, a1), b2 = tash(B, b1);
          for (const [C, q] of s > 0 ? [[A, a1], [B, b1], [B, b2], [A, a2]] : [[A, a2], [B, b2], [B, b1], [A, a1]])
            N0.nuqta(q[0], q[1], q[2], 0, 1, 0, X(q[0], q[1]), Y(q[0], q[1]), hw, kod, -1e4, 1e4, C.mx * 1.3 * s, -C.my * 1.3 * s);
        }
      }

      // bordyur: chet chizig'i bo'ylab, boshqa yo'l qoplamasi ustiga tushgan joyda uziladi
      if (chetli) for (const s of [1, -1]) for (let i = 0; i < n - 1; i++) {
        const A = ks[i], B = ks[i + 1], ux = dx[i], uy = dy[i], nx = -uy * s, ny = ux * s;                 // nx, ny: yo'ldan tashqariga
        const ax = s > 0 ? A.lx : A.rx, ay = s > 0 ? A.ly : A.ry, bx = s > 0 ? B.lx : B.rx, by = s > 0 ? B.ly : B.ry, L = (bx - ax) * ux + (by - ay) * uy;
        if (L < 0.05) continue;
        const ox = ax + nx * 0.08, oy = ay + ny * 0.08; let u = [];
        atrof(ox, oy, ox + ux * L, oy + uy * L, 0.5, nomer, yaqin);
        for (let k = 0; k < yaqin.length; k++) {
          const j = yaqin[k], o = j * 8, w = S[o + 5];
          if (tortburchakda(S, j, ox, oy, ux, uy, L, 0)) u.push([K[0], K[1], 0]);
          if (doirada(S[o], S[o + 1], w, ox, oy, ux, uy, L)) u.push([K[0], K[1], 0]);
          if (doirada(S[o] + S[o + 2] * S[o + 4], S[o + 1] + S[o + 3] * S[o + 4], w, ox, oy, ux, uy, L)) u.push([K[0], K[1], 0]);
        }
        u = birlashtir(u, BK.engQisqa);
        son.bordyurUzilish += u.length;
        const h0 = (s > 0 ? A.lh : A.rh) - H, h1 = (s > 0 ? B.lh : B.rh) - H, y0 = dist[i] + (ax - pts[i][0]) * ux + (ay - pts[i][1]) * uy, kod = BORDYUR + 8 + 0.1 + hash2(nomer * 7 + i, s + 5) * 0.5;
        // a..b oraliqda bordyur; ka, kb: shu uchidagi balandlik ulushi (0: asfalt bilan teng)
        const uchi = (t, k) => {
          const C = t < 0.01 ? A : t > L - 0.01 ? B : null, ex = C ? C.mx * C.q * s : nx, ey = C ? C.my * C.q * s : ny;      // burilishda qo'shni bo'lak bilan ulanadi
          const x = ax + ux * t, y = ay + uy * t, h = h0 + (h1 - h0) * t / L, tepa = h + H + BK.baland * k, w = BK.en;
          return [[x, y, h + H - 0.03, 0], [x + ex * 0.015, y + ey * 0.015, tepa, BK.baland * k], [x + ex * w, y + ey * w, tepa, BK.baland * k + w], [x + ex * (w + 0.02), y + ey * (w + 0.02), h - 0.05, 0.6], y0 + t, ex, ey];
        };
        const bolak = (a, b, ka, kb) => {
          if (b - a < 0.02) return;
          son.bordyurM += b - a;
          const P = uchi(a, ka), Q = uchi(b, kb);
          for (let f = 0; f < 3; f++) {
            const v = (q, C) => bordyur.nuqta(q[0], q[1], q[2], f === 1 ? 0 : f ? nx : -nx, f === 1 ? 1 : 0.1, f === 1 ? 0 : f ? -ny : ny, q[3], C[4], hw, kod, -1e4, 1e4, C[5] * 1.3, -C[6] * 1.3);
            if (s > 0) { v(P[f], P); v(Q[f], Q); v(Q[f + 1], Q); v(P[f + 1], P); } else { v(Q[f], Q); v(P[f], P); v(P[f + 1], P); v(Q[f + 1], Q); }
          }
        };
        let bosh = 0;
        for (let k = 0; k <= u.length; k++) {
          const oxir = k < u.length ? u[k][0] : L, qB = k > 0, qO = k < u.length;                             // qB, qO: bo'lakning boshi va oxiri uzilgan joyda
          if (oxir - bosh > (qB && qO ? BK.engQisqa : qB || qO ? BK.qiya + 0.05 : 0.02)) {
            const a = bosh + (qB ? BK.qiya : 0), b = oxir - (qO ? BK.qiya : 0);
            if (qB) bolak(bosh, a, 0, 1);
            bolak(a, b, 1, 1);
            if (qO) bolak(b, oxir, 1, 0);
          }
          if (k < u.length) bosh = u[k][1];
        }
      }
      son.zebra += zeb.length;
      for (const z of zeb) for (let i = 0; i < n - 1; i++) if (z[0] >= dist[i] && z[0] <= dist[i + 1]) { const q = z[0] - dist[i]; chorraha.push([Math.round(pts[i][0] + dx[i] * q), Math.round(pts[i][1] + dy[i] * q), cls, nl]); break; }
    }
  });
  son.bordyurM = Math.round(son.bordyurM);
  return { yol: yigGeometriya(qatlam), bordyur: yigGeometriya([bordyur]), son, chorraha };
}

// ---------- material ----------
const s1 = v => v.toFixed(1), s2 = v => v.toFixed(2);
// asfaltDona: asfaltning mayda donasi va yoriqlari. Odatda o'chiq: o'yinda ularni mashina atrofida `yaqin` moduli chizadi (oyin/js/yaqin*.js).
export function yolMaterial(env, tYuza, tYer, asfaltDona = false) {
  const yamoq = sh => {
    sh.uniforms.tYuza = { value: tYuza }; sh.uniforms.tYer = { value: tYer };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 yol;\nattribute vec4 qosh;\nvarying vec4 vYol;\nvarying vec4 vQosh;\nvarying vec2 vYer;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vYol = yol; vQosh = qosh; vYer = position.xz;
        if (mod(floor(yol.w), 8.0) > 6.5) transformed.y -= 0.45 * smoothstep(90.0, 140.0, distance(cameraPosition, transformed));   // uzoqda bordyur yerga botadi, o'rnini yo'l chetidagi och hoshiya egallaydi`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D tYuza; uniform sampler2D tYer; varying vec4 vYol; varying vec4 vQosh; varying vec2 vYer; float yolGadir; float yolIz;      // yolIz: g'ildirak izi 0..1 (qor.js uni bosilgan qor uchun ishlatadi)
        const float DONA = ${asfaltDona ? '1.0' : '0.0'};
        ${CHIZIQ_GLSL}${YER_GLSL}
        float kamay(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }        // x <= a da 1, x >= b da 0
        vec3 plita(vec2 p, vec2 o, vec2 f, vec3 rang, float farq) {                      // galma-gal terilgan plitalar: choki va har birining tusi
          float q = floor(p.y / o.y); p.x += mod(q, 2.0) * o.x * 0.5;
          vec2 id = floor(p / o), u = p - id * o, d = min(u, o - u);
          float chok = max(chiziqch(d.x, 0.007, f.x), chiziqch(d.y, 0.007, f.y)), yaq = clamp(1.6 - 1.6 * max(f.x / o.x, f.y / o.y), 0.0, 1.0);
          return rang * (1.0 + (tasodif(id) - 0.5) * farq * yaq) * (1.0 - 0.55 * chok);
        }`)
      .replace('#include <map_fragment>', `
        {
          int kod = int(vYol.w), tur = kod & 7, nq = (kod >> 3) & 7;
          float yosh = clamp((fract(vYol.w) - 0.1) * 2.0, 0.0, 1.0), hw = vYol.z, yx = vYol.x, yy = vYol.y, ax = abs(yx), e = hw - ax;
          float fx = max(length(vec2(dFdx(yx), dFdy(yx))), 1e-3), fy = max(length(vec2(dFdx(yy), dFdy(yy))), 1e-3);
          vec4 n1 = texture2D(tYuza, vYer * 0.41), n2 = texture2D(tYuza, vYer.yx * 0.0613 + 0.37), n3 = texture2D(tYuza, vYer * 0.0137 + 0.71);
          float yoriq = texture2D(tYuza, vYer * 0.173 + 0.2).b * DONA;
          vec2 ty = vYer + vQosh.zw;                                                      // yo'l tashqarisidagi yer rangi: chang va qiyalik shu rangda
          vec3 tuproq = yerDona(texture2D(tYer, vec2((ty.x - (${s1(BOUNDS.minX)})) / ${s1(WIDTH)}, (-ty.y - (${s1(BOUNDS.minY)})) / ${s1(DEPTH)})).rgb, n1, n2);
          float dona = n1.r - 0.5, dog = n2.g - 0.5, katta = n3.g - 0.5, notekis = (n2.a - 0.5) * 1.6 + (n1.a - 0.5) * 0.9;
          vec3 r; yolGadir = 0.95; yolIz = 0.0;
          float ochiq = ((yx > 0.0 ? kod & 128 : kod & 512) != 0) ? 1.0 : 0.0;            // 0: shu chetda boshqa yo'l ulanadi
          if (tur == 7) {                                                                 // bordyur: yx = kesim bo'ylab (0 asfaltdan, 0,12 tepasi)
            r = vec3(0.43, 0.415, 0.375) * (1.0 + (tasodif(vec2(floor(yy), floor(yosh * 40.0))) - 0.5) * 0.22 * clamp(1.4 - fy, 0.0, 1.0) + dona * 0.45 + dog * 0.35);
            r *= 1.0 - 0.62 * chiziqch(fract(yy + 0.5) - 0.5, 0.009, fy);
            r = mix(r, tuproq * 0.62, clamp(kamay(0.0, 0.075, yx) + smoothstep(0.36, 0.6, yx), 0.0, 1.0) * 0.6);
          } else if (tur <= 2) {                                                          // asfalt
            float lw = 2.0 * hw / float(max(nq, 1)), c = (fract((yx + hw) / lw) - 0.5) * lw, g1 = (abs(c) - 0.76) / 0.27, g2 = c / 0.25;
            float iz = exp(-g1 * g1), moy = exp(-g2 * g2);
            float cq = (abs(c + (n3.a - 0.5) * 0.9 + (n2.g - 0.5) * 0.45) - 0.76) / 0.30, qat = floor((yx + hw) / lw);                 // qordagi iz: sal adashib yuradi, chetki qatorlarda siyrak
            yolIz = mix(exp(-cq * cq), 0.35, smoothstep(0.25, 0.9, fx)) * (nq >= 4 && (qat < 0.5 || qat > float(nq) - 1.5) ? 0.35 : 0.9);                                // g'ildirak izi va o'rtadagi moy yo'li
            r = tur == 0 ? mix(vec3(0.082, 0.083, 0.086), vec3(0.116, 0.116, 0.116), yosh) : tur == 1 ? vec3(0.150, 0.139, 0.121) : vec3(0.205, 0.184, 0.149);
            r *= 1.0 + dona * 0.92 * DONA + dog * 0.36 + katta * 0.55;
            r *= 1.0 - iz * 0.13 - moy * clamp((n2.a - 0.38) * 0.9, 0.0, 0.24);
            r *= 1.0 - yoriq * (tur == 0 ? 0.35 + 0.25 * yosh : 0.62);
            yolGadir = 0.93 - 0.10 * iz;
            r = mix(r, tuproq * 0.72, (1.0 - iz) * clamp(0.05 + (n2.a - 0.5) * 0.16, 0.0, 0.14));   // qatorlar orasidagi chang
            float chet = tur == 0 ? kamay(-0.12, 0.62, e + notekis * 0.55) * 0.66 : max(kamay(-0.10, 0.40, e + notekis * 0.42), kamay(0.0, 0.09, e));
            r = mix(r, tuproq * (tur == 0 ? 0.80 : 1.0), chet * ochiq);
            if (tur == 0) {
              float b = chiziqch(ax - (hw - ${s2(YOL.chetChiziq)}), 0.07, fx) * ochiq;                                         // chet chizig'i
              if ((kod & 256) != 0) {
                float oldin = vQosh.y - yy, keyin = yy - vQosh.x, z = min(oldin, keyin);
                if (nq > 1 && z > 6.1) {
                  float k = floor((yx + hw) / lw + 0.5), d = yx + hw - k * lw;
                  if (k > 0.5 && k < float(nq) - 0.5) b = max(b, (kod & 64) == 0 && nq >= 4 && int(k) * 2 == nq
                    ? chiziqch(d - 0.13, 0.055, fx) + chiziqch(d + 0.13, 0.055, fx)                                            // qarama-qarshi oqimlar orasida qo'sh chiziq
                    : chiziqch(d, 0.07, fx) * uzuq(yy, 8.0, 3.0, fy));                                                         // qatorlar orasida uzuq chiziq
                }
                if (z < 9.0) {                                                                                                 // chorraha oldida: piyoda o'tish joyi va to'xtash chizig'i
                  b = max(b, uzuq(yx + 200.2, 1.0, 0.45, fx) * chiziqch(z - 3.3, 1.7, fy) * step(ax, hw - 0.4));
                  bool kiradi = (kod & 64) != 0 ? oldin < keyin : (oldin < keyin ? yx < 0.0 : yx > 0.0);
                  if (kiradi) b = max(b, chiziqch(z - 6.3, 0.2, fy) * step(ax, hw - 0.4));
                }
              }
              float butun = smoothstep(0.24, 0.56, n1.a * 0.42 + n2.a * 0.58 + dona * 0.2);                                    // bo'yoq yeyilgan joylar
              b *= mix(0.34, 0.90, butun) * (1.0 - 0.2 * iz) * (1.0 - 0.5 * yoriq);
              r = mix(r, vec3(0.62, 0.60, 0.55) * (1.0 + dona * 0.2), clamp(b, 0.0, 1.0)); yolGadir = mix(yolGadir, 0.72, b);
              r = mix(r, vec3(0.43, 0.415, 0.375), chiziqch(e - 0.08, 0.08, fx) * smoothstep(90.0, 140.0, length(vViewPosition)) * ochiq);   // uzoqda bordyur o'rniga och hoshiya
            }
          } else if (tur == 3) {                                                          // piyodalar ko'chasi: plita, o'rtasida qizg'ish yo'l
            r = plita(vec2(yx + 60.0, yy), vec2(0.6, 0.3), vec2(fx, fy), vec3(0.545, 0.468, 0.348), 0.26);
            r = mix(r, plita(vec2(yx + 60.0, yy), vec2(0.30, 0.15), vec2(fx, fy), vec3(0.31, 0.158, 0.098), 0.30), clamp((0.45 - ax) / fx + 0.5, 0.0, 1.0) * 0.85);
            r = mix(r, vec3(0.36, 0.335, 0.285), chiziqch(ax - 0.52, 0.07, fx) * 0.8);
            r *= 1.0 + dona * 0.30 + dog * 0.38 + katta * 0.3;
            r = mix(r, tuproq, max(kamay(-0.08, 0.22, e + notekis * 0.25), kamay(0.0, 0.05, e)) * ochiq);
          } else if (tur == 4) {                                                          // yo'lka
            r = plita(vec2(yx + 60.0, yy), vec2(0.4, 0.4), vec2(fx, fy), vec3(0.500, 0.436, 0.330), 0.24) * (1.0 + dona * 0.4 + dog * 0.4);
            r = mix(r, tuproq, max(kamay(-0.06, 0.20, e + notekis * 0.22), kamay(0.0, 0.05, e)));
          } else if (tur == 5) {                                                          // zina
            r = vec3(0.53, 0.465, 0.345) * (1.0 + dona * 0.4) * (1.0 - 0.5 * chiziqch(fract(yy / 0.36) * 0.36 - 0.03, 0.03, fy));
          } else {                                                                        // tuproq yo'l: ikki iz, o'rtasi yer rangida
            float g3 = (ax - 0.72) / 0.30; yolIz = mix(exp(-g3 * g3), 0.35, smoothstep(0.25, 0.9, fx));
            r = mix(tuproq, vec3(0.360, 0.284, 0.170) * (1.0 + dona * 0.8 + dog * 0.5), 0.35 + 0.55 * exp(-g3 * g3));
            r = mix(r, tuproq, max(kamay(-0.10, 0.40, e + notekis * 0.4), kamay(0.0, 0.08, e)));
          }
          diffuseColor.rgb = max(r, vec3(0.004));
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = yolGadir;');
  };
  const kalit = asfaltDona ? 'yol2-dona' : 'yol2';
  return {
    sirt: env.reg(new THREE.MeshStandardMaterial({ roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), kalit, yamoq),
    chet: env.reg(new THREE.MeshStandardMaterial({ roughness: 0.95 }), kalit, yamoq),
  };
}

export function yolQur({ env, city, sites, tYuza, tYer, asfaltDona, kesmalar }) {
  const g = yolGeometriya(city, sites, kesmalar), m = yolMaterial(env, tYuza, tYer, asfaltDona), group = new THREE.Group();
  const sirt = new THREE.Mesh(g.yol, m.sirt), chet = new THREE.Mesh(g.bordyur, m.chet);
  group.name = 'yol2'; sirt.name = 'yol2-sirt'; chet.name = 'yol2-bordyur'; sirt.renderOrder = 9;
  for (const o of [sirt, chet]) { o.receiveShadow = true; o.matrixAutoUpdate = false; o.updateMatrix(); group.add(o); }
  return { group, son: g.son, chorraha: g.chorraha };
}
