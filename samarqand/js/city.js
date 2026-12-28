// Shahar to'qimasi: 8 000 ga yaqin oddiy bino, yo'llar, daraxtlar va ko'cha chiroqlari.
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOUNDS, WIDTH, DEPTH, rng, clamp, MeshBuilder, lin, inBounds, clipPolyline, pointInRing, ringBounds } from './util.js';
import { heightAt } from './terrain.js';

const CS = 430;                                   // bo'lak (chunk) o'lchami, metr
const NX = Math.ceil(WIDTH / CS);
const chunkKey = (x, y) => Math.floor((x - BOUNDS.minX) / CS) + NX * Math.floor((y - BOUNDS.minY) / CS);

const WALL_OLD = ['#e9dfcd', '#dccbab', '#d3b98f', '#e0cab4', '#c2a47d', '#cfd8da', '#e8e2d4', '#d9c3a0', '#e4d8c0'].map(h => lin(h));
const WALL_BLOCK = ['#e0d6c2', '#d2ccc0', '#d6c3a2', '#e3d6ad', '#cdbfae', '#e6e0d2'].map(h => lin(h));
const ROOF_OLD = ['#9a5140', '#8a4a3a', '#7a4638', '#a35d45', '#94503d', '#5f4c42', '#8e9196', '#b0b0ab', '#787c82', '#9a9c9c', '#62806c', '#6f8196', '#a8a39a'].map(h => lin(h));
const ROOF_FLAT = ['#a39c90', '#8f8a80', '#b3ab9c', '#77726b', '#9c9488'].map(h => lin(h));
const ROOF_BAZAAR = ['#3f7fae', '#a5503c', '#4a8f9c', '#b9b3a8', '#a5503c'].map(h => lin(h));
const SAND = lin('#c9aa78'), WHITE = lin('#ebe6da');

export function buildBuildings(city, sites, tx, env) {
  const group = new THREE.Group();
  const chunks = new Map();
  const chunk = (x, y) => {
    const key = chunkKey(x, y); let c = chunks.get(key);
    if (!c) { c = { old: new MeshBuilder(), block: new MeshBuilder(), roof: new MeshBuilder() }; chunks.set(key, c); }
    return c;
  };
  const market = city.areas.filter(a => a.kind === 'market');
  const minor = [];
  let idx = 0, built = 0;

  for (const b of city.buildings) {
    idx++;
    const { cx, cy, obb: o, pts } = b;
    if (!inBounds(cx, cy, 3) || sites.zoneHit(cx, cy)) continue;
    let out = false; for (const p of pts) if (!inBounds(p[0], p[1], 0.5)) { out = true; break; }
    if (out) continue;
    const r = rng(idx * 7919 + 13);
    const short = Math.min(o.w, o.d), long = Math.max(o.w, o.d), fillRatio = b.area / o.area;
    const inMarket = market.some(m => pointInRing(cx, cy, m.pts));
    const sacred = b.t === 4 || b.t === 5;

    let H;
    if (b.h > 0) H = b.h;
    else if (b.lv > 0) H = b.lv * 3.1 + 0.7;
    else if (inMarket) H = b.area > 400 ? 6.5 + r() * 2 : 4 + r() * 1.5;
    else if (b.t === 1) H = (3 + Math.floor(r() * 3)) * 3.1 + 0.7;
    else if (b.t === 2) H = b.area > 1500 ? 10 + r() * 5 : 6.5 + r() * 4;
    else if (b.t === 3) H = 5 + r() * 2.5;
    else if (sacred) H = Math.min(11, 5 + short * 0.3);
    else if (b.t === 6) H = 3 + r();
    else if (b.area < 60) H = 2.7 + r() * 0.7;
    else if (b.area < 320) H = r() < 0.2 ? 5.8 + r() * 1.2 : 3.1 + r() * 1.3;
    else if (b.area < 800) H = 4 + r() * 3.5;
    else if (b.area < 2200) H = 6 + r() * 5;
    else H = 8 + r() * 6;
    H = Math.min(H, 48);

    const old = sacred || ((b.t === 0 || b.t === 6) && b.area < 520 && H < 7.6 && !inMarket);
    const hip = !sacred && (old || inMarket) && fillRatio > 0.8 && short >= 3.2 && short <= (inMarket ? 46 : 15) && pts.length <= 8 && b.holes.length === 0;

    let hmin = Infinity, hmax = -Infinity;
    for (const p of pts) { const h = heightAt(p[0], p[1]); if (h < hmin) hmin = h; if (h > hmax) hmax = h; }
    const base = hmin + (hmax - hmin) * 0.25, y0 = hmin - 0.8, y1 = base + H;

    const ch = chunk(cx, cy), wb = old ? ch.old : ch.block;
    const wcol = sacred ? SAND : inMarket ? WHITE : old ? WALL_OLD[r() * WALL_OLD.length | 0] : WALL_BLOCK[r() * WALL_BLOCK.length | 0];
    const wm = 0.88 + r() * 0.2, wr = wcol[0] * wm, wg = wcol[1] * wm, wbl = wcol[2] * wm;
    const floors = old ? (H > 5.5 ? 2 : 1) : Math.max(1, Math.round(H / 3.1));
    const vb = (y0 - base) / (H / floors), flip = r() < 0.5;

    for (const ring of [pts, ...b.holes]) {
      const n = ring.length;
      for (let i = 0; i < n; i++) {
        const a = ring[i], c = ring[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (L < 0.05) continue;
        const nb = Math.round(L / (old ? 8 : 3.2));
        let u0 = 0, u1 = nb < 1 ? (old ? Math.min(0.22, L / 16) : 0.1) : nb;
        if (flip && nb >= 1) { u0 = u1; u1 = 0; }
        wb.quad(a[0], y0, -a[1], c[0], y0, -c[1], c[0], y1, -c[1], a[0], y1, -a[1], u0, vb, u1, floors, wr, wg, wbl);
      }
    }

    if (hip) {
      const pal = inMarket ? ROOF_BAZAAR : ROOF_OLD, rc = pal[r() * pal.length | 0], rm = 0.85 + r() * 0.25;
      const cr = rc[0] * rm, cg = rc[1] * rm, cb = rc[2] * rm;
      const lx = o.w >= o.d ? o.ux : -o.uy, ly = o.w >= o.d ? o.uy : o.ux, sx = -ly, sy = lx;
      const e = 0.35, hl = long / 2 + e, hs = short / 2 + e;
      const rise = Math.min(3.4, short * (inMarket ? 0.14 : 0.15 + r() * 0.1));
      const gable = !inMarket && r() < 0.3;
      const rl = gable ? hl : Math.max(0, hl - hs * (0.7 + r() * 0.4));
      const P = (a, c) => [o.cx + lx * a + sx * c, o.cy + ly * a + sy * c];
      const p1 = P(-hl, -hs), p2 = P(hl, -hs), p3 = P(hl, hs), p4 = P(-hl, hs), r1 = P(-rl, 0), r2 = P(rl, 0);
      const ye = y1 + 0.03, yr = y1 + rise, T = 2.4, sl = Math.hypot(hs, rise) / T;
      ch.roof.quad4(p1[0], ye, -p1[1], p2[0], ye, -p2[1], r2[0], yr, -r2[1], r1[0], yr, -r1[1], 0, 0, 2 * hl / T, 0, (hl + rl) / T, sl, (hl - rl) / T, sl, cr, cg, cb);
      ch.roof.quad4(p3[0], ye, -p3[1], p4[0], ye, -p4[1], r1[0], yr, -r1[1], r2[0], yr, -r2[1], 0, 0, 2 * hl / T, 0, (hl + rl) / T, sl, (hl - rl) / T, sl, cr, cg, cb);
      if (gable) {
        wb.tri(p2[0], ye, -p2[1], p3[0], ye, -p3[1], r2[0], yr, -r2[1], 0.02, 0.55, 0.2, 0.55, 0.11, 0.85, wr, wg, wbl);
        wb.tri(p4[0], ye, -p4[1], p1[0], ye, -p1[1], r1[0], yr, -r1[1], 0.02, 0.55, 0.2, 0.55, 0.11, 0.85, wr, wg, wbl);
      } else {
        ch.roof.tri(p2[0], ye, -p2[1], p3[0], ye, -p3[1], r2[0], yr, -r2[1], 0, 0, 2 * hs / T, 0, hs / T, sl, cr, cg, cb);
        ch.roof.tri(p4[0], ye, -p4[1], p1[0], ye, -p1[1], r1[0], yr, -r1[1], 0, 0, 2 * hs / T, 0, hs / T, sl, cr, cg, cb);
      }
    } else {
      const rc = sacred ? SAND : ROOF_FLAT[r() * ROOF_FLAT.length | 0], rm = 0.85 + r() * 0.25;
      const yr = y1;
      const contour = pts.map(p => new THREE.Vector2(p[0], p[1]));
      const holes = b.holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
      const faces = THREE.ShapeUtils.triangulateShape(contour, holes);     // kirish massivlarini o'zgartirishi mumkin
      const all = holes.length ? contour.concat(...holes) : contour;
      for (const f of faces) {
        let A = all[f[0]], B = all[f[1]], C = all[f[2]];
        if ((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y) < 0) { const t = B; B = C; C = t; }
        ch.roof.tri(A.x, yr, -A.y, B.x, yr, -B.y, C.x, yr, -C.y, 0.4, 0.3, 0.4, 0.3, 0.4, 0.3, rc[0] * rm, rc[1] * rm, rc[2] * rm);
      }
      if (sacred && short > 5) minor.push({ x: o.cx, y: o.cy, top: yr, r: clamp(short * 0.3, 1.8, 6.5), tomb: b.t === 5 });
    }
    built++;
  }

  const matOld = env.reg(new THREE.MeshStandardMaterial({ map: tx.wallOld, vertexColors: true, roughness: 0.93, emissiveMap: tx.wallOldE, emissive: 0xffc27a, emissiveIntensity: 0 }));
  const matBlock = env.reg(new THREE.MeshStandardMaterial({ map: tx.wallBlock, vertexColors: true, roughness: 0.9, emissiveMap: tx.wallBlockE, emissive: 0xffffff, emissiveIntensity: 0 }));
  const matRoof = env.reg(new THREE.MeshStandardMaterial({ map: tx.roof, vertexColors: true, roughness: 0.62, metalness: 0.12 }));
  env.windowMats.push(matOld, matBlock);
  let tris = 0;
  for (const c of chunks.values()) for (const [mb, mat] of [[c.old, matOld], [c.block, matBlock], [c.roof, matRoof]]) {
    const g = mb.build(); if (!g) continue;
    const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
    tris += g.index.count / 3;
  }
  return { group, minor, built, tris };
}

// ---------- yo'llar ----------

function densify(run) {
  let hilly = false;
  for (const p of run) if (heightAt(p[0], p[1]) > 0.05) { hilly = true; break; }
  if (!hilly) return run;
  const out = [run[0]];
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 9));
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}

function ribbon(mb, pts, hw, lift, vlen) {
  const n = pts.length;
  let dist = 0, pl = null, pr = null, pv = 0, phl = 0, phr = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    let n1x = 0, n1y = 0, n2x = 0, n2y = 0;
    if (i > 0) { const a = pts[i - 1], dx = p[0] - a[0], dy = p[1] - a[1], L = Math.hypot(dx, dy) || 1; n1x = -dy / L; n1y = dx / L; dist += L; }
    if (i < n - 1) { const b = pts[i + 1], dx = b[0] - p[0], dy = b[1] - p[1], L = Math.hypot(dx, dy) || 1; n2x = -dy / L; n2y = dx / L; }
    if (i === 0) { n1x = n2x; n1y = n2y; }
    if (i === n - 1) { n2x = n1x; n2y = n1y; }
    let mx = n1x + n2x, my = n1y + n2y;
    const ml = Math.hypot(mx, my);
    if (ml < 1e-4) { mx = n2x; my = n2y; } else { mx /= ml; my /= ml; }
    const sc = hw / Math.max(0.5, mx * n2x + my * n2y);
    const l = [p[0] + mx * sc, p[1] + my * sc], rr = [p[0] - mx * sc, p[1] - my * sc];
    const hl = heightAt(l[0], l[1]) + lift, hr = heightAt(rr[0], rr[1]) + lift, v = dist / vlen;
    if (pl) mb.quad4(pr[0], phr, -pr[1], rr[0], hr, -rr[1], l[0], hl, -l[1], pl[0], phl, -pl[1], 1, pv, 1, v, 0, v, 0, pv, 1, 1, 1);
    pl = l; pr = rr; pv = v; phl = hl; phr = hr;
  }
}

export function buildRoads(city, sites, tx, env) {
  const group = new THREE.Group();
  const sets = new Map();
  const get = (key, order) => { let s = sets.get(key); if (!s) { s = { mb: new MeshBuilder(), order }; sets.set(key, s); } return s; };
  for (const rd of city.roads) {
    if (rd.fl & 2) continue;
    const cls = rd.cls;
    let key, order, vlen = 16;
    if (cls <= 2) { key = 'asphalt' + clamp(rd.lanes || (cls === 0 ? 4 : 2), 1, 6); order = 9 - cls; }
    else if (cls === 3) { key = 'street'; order = 5; }
    else if (cls === 4) { key = 'service'; order = 4; }
    else if (cls === 5) { key = 'ped'; order = 6; }
    else if (cls === 6) { key = 'foot'; order = 2; }
    else if (cls === 7) { key = 'steps'; order = 3; vlen = 8; }
    else { key = 'track'; order = 3; }
    for (const run of clipPolyline(rd.pts, 1.5)) {
      if (cls >= 4) { const m = run[run.length >> 1]; if (sites.plazaHit(m[0], m[1])) continue; }
      ribbon(get(key, order).mb, densify(run), rd.width / 2, 0.14, vlen);
    }
  }
  for (const [key, s] of sets) {
    const g = s.mb.build(); if (!g) continue;
    g.deleteAttribute('color');
    const mat = env.reg(new THREE.MeshStandardMaterial({ map: tx.roads[key], roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.renderOrder = s.order; group.add(mesh);
  }
  return group;
}

// ---------- daraxtlar ----------

export function buildTrees(city, sites, env) {
  // Band joylar xaritasi: qizil = bino, yashil = yo'l, ko'k = suv / maydon / yodgorlik hududi
  const MS = 0.5, mw = Math.ceil(WIDTH * MS), mh = Math.ceil(DEPTH * MS);
  const mc = document.createElement('canvas'); mc.width = mw; mc.height = mh;
  const m = mc.getContext('2d', { willReadFrequently: true });
  const X = x => (x - BOUNDS.minX) * MS, Y = y => (BOUNDS.maxY - y) * MS;
  const trace = pts => { m.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let i = 1; i < pts.length; i++) m.lineTo(X(pts[i][0]), Y(pts[i][1])); m.closePath(); };
  m.fillStyle = '#000'; m.fillRect(0, 0, mw, mh);
  m.globalCompositeOperation = 'lighter';
  m.fillStyle = '#f00'; m.strokeStyle = '#f00'; m.lineWidth = 2.2; m.lineJoin = 'round';
  m.beginPath(); for (const b of city.buildings) trace(b.pts); m.fill(); m.stroke();
  m.strokeStyle = '#0f0'; m.lineCap = 'round';
  for (const rd of city.roads) {
    m.lineWidth = Math.max(1.6, (rd.width + 2.6) * MS);
    m.beginPath(); m.moveTo(X(rd.pts[0][0]), Y(rd.pts[0][1])); for (let i = 1; i < rd.pts.length; i++) m.lineTo(X(rd.pts[i][0]), Y(rd.pts[i][1])); m.stroke();
  }
  m.fillStyle = '#00f';
  m.beginPath();
  for (const a of city.areas) if (a.kind === 'water' || a.kind === 'pitch' || a.kind === 'market' || a.kind === 'plaza') trace(a.pts);
  for (const z of sites.zonePolys) trace(z);
  m.fill();
  const data = m.getImageData(0, 0, mw, mh).data;
  const mask = (x, y) => {
    const px = Math.floor(X(x)), py = Math.floor(Y(y));
    if (px < 0 || py < 0 || px >= mw || py >= mh) return 7;
    const i = (py * mw + px) * 4;
    return (data[i] > 60 ? 1 : 0) | (data[i + 1] > 60 ? 2 : 0) | (data[i + 2] > 60 ? 4 : 0);
  };

  const r = rng(777), taken = new Set(), trees = [];
  const add = (x, y, type, s) => {
    if (!inBounds(x, y, 4)) return false;
    const key = Math.floor(x / 4) * 100003 + Math.floor(y / 4);
    if (taken.has(key)) return false;
    taken.add(key); trees.push({ x, y, type, s }); return true;
  };

  const DENS = { park: 1 / 150, wood: 1 / 60, orchard: 1 / 60, grass: 1 / 900, cemetery: 1 / 1500, scrub: 1 / 500 };
  for (const a of city.areas) {
    const d = DENS[a.kind]; if (!d) continue;
    const bb = ringBounds(a.pts), n = Math.min(2600, a.area * d * 1.7);
    for (let i = 0; i < n; i++) {
      const x = bb[0] + r() * (bb[2] - bb[0]), y = bb[1] + r() * (bb[3] - bb[1]);
      if (!pointInRing(x, y, a.pts) || mask(x, y)) continue;
      add(x, y, r() < (a.kind === 'cemetery' ? 0.6 : 0.14) ? 1 : 0, a.kind === 'orchard' ? 0.6 : 0.75 + r() * 0.5);
    }
  }
  for (const rd of city.roads) {
    const cls = rd.cls;
    if (cls > 3 && cls !== 5) continue;
    const sp = cls === 3 ? 30 : cls === 5 ? 11 : 12.5, off = rd.width / 2 + 2.7;
    let acc = sp * r();
    for (let i = 0; i < rd.pts.length - 1; i++) {
      const a = rd.pts[i], b = rd.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.01) continue;
      const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      while (acc < L) {
        for (const side of [-1, 1]) {
          if (cls === 3 && r() > 0.35) continue;
          const x = a[0] + dx * acc - dy * off * side, y = a[1] + dy * acc + dx * off * side;
          if (!mask(x, y)) add(x, y, r() < 0.12 ? 1 : 0, cls === 3 ? 0.6 + r() * 0.3 : 0.85 + r() * 0.4);
        }
        acc += sp * (0.85 + r() * 0.3);
      }
      acc -= L;
    }
  }
  for (let i = 0; i < 16000; i++) {
    const x = BOUNDS.minX + r() * WIDTH, y = BOUNDS.minY + r() * DEPTH;
    if (mask(x, y) || heightAt(x, y) > 1.5) continue;
    if (!((mask(x + 7, y) | mask(x - 7, y) | mask(x, y + 7) | mask(x, y - 7)) & 1) || r() > 0.6) continue;
    add(x, y, r() < 0.2 ? 1 : 0, 0.5 + r() * 0.4);
  }
  for (const t of sites.trees) add(t.x, t.y, t.type || 0, t.s || 1);

  // Bitta toj ko'p marta chiziladi (instancing). Yaqinda mayda, uzoqda qo'pol to'r ishlatiladi.
  const makeCrown = detail => {
    let g = new THREE.IcosahedronGeometry(1, detail);
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    g = mergeVertices(g, 1e-4);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const lump = Math.sin(v.x * 4.6 + v.y * 2.9 + 0.4) * Math.sin(v.z * 4.3 - v.y * 2.2) * 0.17 + Math.sin(v.x * 9.5 + 1.3) * Math.sin(v.y * 8.2 + v.z * 9.1) * 0.08;
      const f = 0.9 + lump, yy = v.y < -0.25 ? -0.25 + (v.y + 0.25) * 0.55 : v.y;
      p.setXYZ(i, v.x * f, yy * f, v.z * f);
      const c = (0.52 + 0.5 * (v.y * 0.5 + 0.5)) * (0.86 + lump * 1.5);
      col[i * 3] = c; col[i * 3 + 1] = c; col[i * 3 + 2] = c;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  };
  const crownHi = makeCrown(2), crownLo = makeCrown(1);
  const trunk = new THREE.CylinderGeometry(0.5, 0.75, 1, 5, 1, true); trunk.translate(0, 0.5, 0); trunk.deleteAttribute('uv');
  const crownMat = env.reg(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const trunkMat = env.reg(new THREE.MeshStandardMaterial({ color: 0x57432f, roughness: 1 }));
  const GREENS = ['#3f6b36', '#4f7f3f', '#5d8a43', '#6b9448', '#57803c', '#7a9a4e', '#476f3a'].map(h => new THREE.Color(h)), POPLAR = new THREE.Color('#355f34');

  const byChunk = new Map();
  for (const t of trees) { const k = chunkKey(t.x, t.y); if (!byChunk.has(k)) byChunk.set(k, []); byChunk.get(k).push(t); }
  const group = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  const lods = [];
  for (const list of byChunk.values()) {
    const hi = new THREE.InstancedMesh(crownHi, crownMat, list.length), tm = new THREE.InstancedMesh(trunk, trunkMat, list.length);
    list.forEach((t, i) => {
      const h = heightAt(t.x, t.y);
      let rx, ry, th;
      if (t.type === 1) { rx = (1.2 + r() * 0.7) * t.s; ry = (5.5 + r() * 3.5) * t.s; th = 1.4; }
      else { rx = (2.7 + r() * 2.1) * t.s; ry = rx * (0.74 + r() * 0.3); th = 2 + r() * 2 * t.s; }
      Q.setFromAxisAngle(UP, r() * 6.283);
      M.compose(Pv.set(t.x, h + th + ry * 0.72, -t.y), Q, S.set(rx, ry, rx)); hi.setMatrixAt(i, M);
      M.compose(Pv.set(t.x, h - 0.3, -t.y), Q, S.set(rx * 0.1 + 0.1, th + ry * 0.5, rx * 0.1 + 0.1)); tm.setMatrixAt(i, M);
      C.copy(t.type === 1 ? POPLAR : GREENS[r() * GREENS.length | 0]).multiplyScalar(0.82 + r() * 0.36); hi.setColorAt(i, C);
    });
    hi.instanceMatrix.needsUpdate = true; tm.instanceMatrix.needsUpdate = true; hi.instanceColor.needsUpdate = true;
    hi.computeBoundingSphere(); tm.computeBoundingSphere();
    const lo = new THREE.InstancedMesh(crownLo, crownMat, list.length);
    lo.instanceMatrix = hi.instanceMatrix; lo.instanceColor = hi.instanceColor; lo.boundingSphere = hi.boundingSphere.clone();
    for (const m of [hi, lo, tm]) { m.castShadow = true; m.receiveShadow = m !== tm; }
    lo.visible = false;
    group.add(hi, lo, tm);
    lods.push({ hi, lo, c: hi.boundingSphere.center, r: hi.boundingSphere.radius });
  }
  // kamera uzoqlashganda soddaroq tojga o'tish
  const update = cam => { for (const l of lods) { const near = cam.distanceTo(l.c) - l.r < 480; l.hi.visible = near; l.lo.visible = !near; } };
  return { group, count: trees.length, update };
}

// ---------- mashinalar (asosiy ko'chalarda harakatlanadi) ----------

export function buildCars(city, env) {
  const r = rng(2024);
  const ways = city.roads.filter(w => w.cls <= 2 && !(w.fl & 2) && w.pts.length >= 2);
  const key = p => Math.round(p[0] * 2) + ':' + Math.round(p[1] * 2);
  const nodes = new Map();
  for (const w of ways) for (const start of [true, false]) {
    const k = key(start ? w.pts[0] : w.pts[w.pts.length - 1]);
    if (!nodes.has(k)) nodes.set(k, []);
    nodes.get(k).push({ w, start });
  }
  // OSM bo'laklarini uzun yo'llarga ulaymiz: chorrahada eng to'g'ri davomi tanlanadi
  const used = new Set(), paths = [];
  const dir = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  for (const w0 of ways) {
    if (used.has(w0)) continue;
    used.add(w0);
    const oneway = !!(w0.fl & 4);
    const pts = w0.pts.map(p => [p[0], p[1], w0.width / 2, w0.lanes || 0, w0.cls]);
    for (const tail of [true, false]) {
      for (;;) {
        const n = pts.length, end = tail ? pts[n - 1] : pts[0], d = tail ? dir(pts[n - 2], end) : dir(pts[1], end);
        let best = null, bd = 0.5;
        for (const c of nodes.get(key(end)) || []) {
          if (used.has(c.w) || !!(c.w.fl & 4) !== oneway) continue;
          if (oneway && c.start !== tail) continue;                      // bir tomonlama yo'l faqat o'z yo'nalishida
          const q = c.w.pts, m = q.length, cd = c.start ? dir(q[0], q[1]) : dir(q[m - 1], q[m - 2]), dot = d[0] * cd[0] + d[1] * cd[1];
          if (dot > bd) { bd = dot; best = c; }
        }
        if (!best) break;
        used.add(best.w);
        const add = (best.start ? best.w.pts.slice(1) : best.w.pts.slice(0, -1).reverse()).map(p => [p[0], p[1], best.w.width / 2, best.w.lanes || 0, best.w.cls]);
        if (tail) pts.push(...add); else pts.unshift(...add.reverse());
      }
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    if (cum[cum.length - 1] > 60) paths.push({ pts, cum, L: cum[cum.length - 1], oneway });
  }

  const cars = [];
  const PAINT = [[0.9, 0.9, 0.88], [0.9, 0.9, 0.88], [0.9, 0.9, 0.88], [0.86, 0.87, 0.88], [0.55, 0.57, 0.6], [0.06, 0.06, 0.07], [0.1, 0.16, 0.34], [0.5, 0.08, 0.07], [0.62, 0.55, 0.42], [0.9, 0.9, 0.88]];
  for (const p of paths) {
    const cls = p.pts[0][4], lanes = p.pts[0][3] || (cls === 0 ? 4 : 2), nd = p.oneway ? clamp(lanes, 1, 4) : clamp(lanes >> 1, 1, 3);
    for (const sgn of p.oneway ? [1] : [1, -1]) for (let j = 0; j < nd; j++) {
      const v = (cls === 0 ? 11.5 : cls === 1 ? 9.5 : 8) * (0.85 + r() * 0.3) * (1 + j * 0.12);
      const frac = p.oneway ? (j + 0.5) / nd * 2 - 1 : (j + 0.5) / nd;       // yo'l o'qidan o'ngga siljish ulushi
      let s = r() * 60;
      while (s < p.L - 5) {
        cars.push({ p, s, v, sgn, frac, i: 0, col: PAINT[r() * PAINT.length | 0] });
        s += (cls === 0 ? 16 : 22) + r() * r() * (cls === 0 ? 110 : 170);
      }
    }
  }

  // mashina shakli: g'ildirak qismi, kuzov va oynali kabina
  const part = (w, h, d, y, z, side, top) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(0, y + h / 2, z);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const c = Math.floor(k / 6) === 2 ? top : side; col[k * 3] = c[0]; col[k * 3 + 1] = c[1]; col[k * 3 + 2] = c[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv');
    return g;
  };
  const W1 = [1, 1, 1], DARK = [0.05, 0.05, 0.06], GLASS = [0.1, 0.13, 0.17];
  const geo = mergeGeometries([part(1.6, 0.36, 3.7, 0, 0, DARK, DARK), part(1.74, 0.56, 4.2, 0.3, 0, W1, W1), part(1.5, 0.5, 2.2, 0.86, -0.25, GLASS, W1)]);
  const mat = env.reg(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25 }));
  const mesh = new THREE.InstancedMesh(geo, mat, cars.length);
  mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
  const C = new THREE.Color();
  cars.forEach((c, k) => mesh.setColorAt(k, C.setRGB(c.col[0], c.col[1], c.col[2])));
  const arr = mesh.instanceMatrix.array;
  for (let k = 0; k < cars.length; k++) { arr[k * 16 + 5] = 1; arr[k * 16 + 15] = 1; }
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  // tungi faralar: har bir mashinaga oldida oq, orqasida qizil nuqta
  const lp = new Float32Array(cars.length * 6), lc = new Float32Array(cars.length * 6), ls = new Float32Array(cars.length * 2);
  for (let k = 0; k < cars.length; k++) { lc.set([1, 0.93, 0.78, 1, 0.1, 0.05], k * 6); ls[k * 2] = 1.9; ls[k * 2 + 1] = 1.3; }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3).setUsage(THREE.DynamicDrawUsage));
  lg.setAttribute('aColor', new THREE.BufferAttribute(lc, 3));
  lg.setAttribute('aSize', new THREE.BufferAttribute(ls, 1));
  const lights = new THREE.Points(lg, new THREE.ShaderMaterial({
    uniforms: { uScale: env.U.pointScale, uNight: env.U.night, uFog: env.U.fogDensity },
    vertexShader: `attribute float aSize; attribute vec3 aColor; uniform float uScale, uFog; varying float vFade; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vCol = aColor;
        float ps = aSize * uScale / -mv.z; vFade = clamp(ps / 1.8, 0.22, 1.0) * exp(-uFog * uFog * mv.z * mv.z); gl_PointSize = clamp(ps, 1.8, 40.0); }`,
    fragmentShader: `uniform float uNight; varying float vFade; varying vec3 vCol;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.5);
        gl_FragColor = vec4(vCol * a * smoothstep(0.25, 0.8, uNight) * vFade * 3.2, 1.0); }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  lights.frustumCulled = false; lights.renderOrder = 21;

  const update = dt => {
    const night = env.U.night.value > 0.25;
    lights.visible = night;
    for (let k = 0; k < cars.length; k++) {
      const c = cars[k], p = c.p, cum = p.cum;
      c.s += c.v * c.sgn * dt;
      if (c.s >= p.L) { c.s -= p.L; c.i = 0; } else if (c.s < 0) { c.s += p.L; c.i = cum.length - 2; }
      let i = c.i;
      while (i < cum.length - 2 && c.s > cum[i + 1]) i++;
      while (i > 0 && c.s < cum[i]) i--;
      c.i = i;
      const a = p.pts[i], b = p.pts[i + 1], L = cum[i + 1] - cum[i] || 1, t = (c.s - cum[i]) / L;
      let fx = (b[0] - a[0]) / L * c.sgn, fy = (b[1] - a[1]) / L * c.sgn;
      const off = c.frac * a[2], x = a[0] + (b[0] - a[0]) * t + fy * off, y = a[1] + (b[1] - a[1]) * t - fx * off, hy = heightAt(x, y);
      const o = k * 16;
      arr[o] = -fy; arr[o + 2] = -fx; arr[o + 8] = fx; arr[o + 10] = -fy;
      arr[o + 12] = x; arr[o + 13] = hy + 0.16; arr[o + 14] = -y;
      if (night) {
        const q = k * 6;
        lp[q] = x + fx * 2.15; lp[q + 1] = hy + 0.8; lp[q + 2] = -(y + fy * 2.15);
        lp[q + 3] = x - fx * 2.15; lp[q + 4] = hy + 0.85; lp[q + 5] = -(y - fy * 2.15);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (night) lg.attributes.position.needsUpdate = true;
  };
  update(0);
  return { mesh, lights, count: cars.length, update };
}

// ---------- ko'cha chiroqlari (tunda yonadi) ----------

export function buildLamps(lamps, env) {
  const list = lamps.filter(l => l.k < 3);
  const pos = new Float32Array(list.length * 3), size = new Float32Array(list.length);
  list.forEach((l, i) => { pos[i * 3] = l.x; pos[i * 3 + 1] = heightAt(l.x, l.y) + (l.k === 0 ? 8.5 : 6); pos[i * 3 + 2] = -l.y; size[i] = [4.2, 3.6, 2.8][l.k]; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: env.U.pointScale, uNight: env.U.night, uFog: env.U.fogDensity, uColor: { value: new THREE.Color(1.0, 0.62, 0.3) } },
    vertexShader: `attribute float aSize; uniform float uScale, uFog; varying float vFade;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float ps = aSize * uScale / -mv.z; vFade = clamp(ps / 2.4, 0.4, 1.0) * exp(-uFog * uFog * mv.z * mv.z); gl_PointSize = clamp(ps, 2.4, 64.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uNight; varying float vFade;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 3.0);
        gl_FragColor = vec4(uColor * a * uNight * vFade * 2.6, 1.0); }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false; pts.renderOrder = 20;
  return pts;
}
