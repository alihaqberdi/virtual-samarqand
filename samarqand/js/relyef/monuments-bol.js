// Asl js/monuments.js ning nusxasi (tools dasturi chiqargan, qo'lda o'zgartirilmaydi): shakllar aynan o'sha, faqat buildMonuments generator qilingan, har binodan keyin `yield`.
// Kuchsiz noutbukda hammasi birdan qurilsa, sahifa 0,45 s qotib qolardi.
// Yodgorliklar: joylashuvi va o'lchami OpenStreetMap konturlaridan, shakli esa qo'lda yozilgan protsedura modellaridan.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { obb, frameFrom, makeFrame, pointInRing, signedArea, clamp, rng } from '../util.js';
import { archPoints } from '../textures.js';
import { heightAt } from './terrain.js';

// ======================= 1. Reja: ramkalar, hududlar, yorliqlar =======================

const SZ_POLY = [[1008, 738], [1098, 738], [1098, 940], [1008, 940]];
const SZ_LANE = [[1050, 764], [1046, 780], [1040, 796], [1036, 804], [1033, 817], [1034, 832], [1038, 844], [1046, 865], [1062, 918]];
const TEMUR = [-926, -492];

export function planSites(city) {
  const H = city.heroes, F = {}, courts = {};
  const big = k => { let best = H[k].outers[0], a = 0; for (const r of H[k].outers) { const s = Math.abs(signedArea(r)); if (s > a) { a = s; best = r; } } return obb(best); };
  const inner = (k, f) => {
    const o = H[k].inners.length ? obb(H[k].inners[0]) : null;
    if (!o) return { x: 0, z: 0, w: f.W * 0.56, d: f.D * 0.46 };
    const c = f.toLocal(o.cx, o.cy), alongX = Math.abs(o.ux * f.rx + o.uy * f.ry) > 0.7;
    return { x: c[0], z: c[1], w: alongX ? o.w : o.d, d: alongX ? o.d : o.w };
  };
  const SQ = [5, -15];
  for (const k of ['ulughbek', 'sherdor', 'tillakori']) { F[k] = frameFrom(big(k), SQ); courts[k] = inner(k, F[k]); }
  const ig = H.guramir.inners.length ? obb(H.guramir.inners[0]) : null;
  F.guramir = ig ? frameFrom(big('guramir'), [ig.cx, ig.cy]) : frameFrom(big('guramir'), [-0.3, 0.95], true);
  courts.guramir = ig ? inner('guramir', F.guramir) : { x: 0, z: 11, w: 34.5, d: 34.5 };
  F.bibikhanym = frameFrom(big('bibikhanym'), [1, 0.12], true);
  F.chorsu = frameFrom(big('chorsu'), [0, -1], true);
  F.rukhobod = frameFrom(big('rukhobod'), [0.3, -1], true);
  F.aksaray = frameFrom(big('aksaray'), [0, 1], true);
  F.bibimaus = frameFrom(big('bibimaus'), [-1, 0], true);
  F.hazratkhizr = frameFrom(big('hazratkhizr'), [0.2, -1], true);
  F.karimov = frameFrom(big('karimov'), [0.2, -1], true);

  // Registon maydoni: uch madrasa fasadlari orasidagi to'rtburchak
  const tk = F.tillakori;
  const xL = tk.toLocal(...F.ulughbek.toMap(0, F.ulughbek.D / 2))[0] + 1.5, xR = tk.toLocal(...F.sherdor.toMap(0, F.sherdor.D / 2))[0] - 1.5;
  const pd = 116, pc = tk.toMap((xL + xR) / 2, tk.D / 2 + 1.5 + pd / 2);
  F.plaza = makeFrame(pc[0], pc[1], tk.fx, tk.fy, xR - xL, pd);
  F.siabGate = makeFrame(470, 737, 0.12, -0.993, 30, 4);

  const courtFrame = k => { const f = F[k], c = courts[k], m = f.toMap(c.x, c.z); return makeFrame(m[0], m[1], f.fx, f.fy, c.w, c.d); };
  const bk = F.bibikhanym, ga = F.guramir, gc = courts.guramir;
  const sub = (f, lx, lz, w, d) => { const m = f.toMap(lx, lz); return { frame: makeFrame(m[0], m[1], f.fx, f.fy, w, d), w, d }; };
  const pavings = [
    // Go'ri Amir atrofidagi bog' va kirish yo'lagi
    { ...sub(ga, 0, 6, ga.W + 52, ga.D + 74), color: '#86a05e', tex: null },
    { ...sub(ga, gc.x, gc.z + gc.d / 2 + 24, 13, 40), color: '#cbbd9f', tex: 'paving' },
    { frame: F.plaza, w: F.plaza.W, d: F.plaza.D, color: '#b08a70', tex: 'pavingRed' },
    { frame: courtFrame('ulughbek'), w: courts.ulughbek.w, d: courts.ulughbek.d, color: '#c9bb9f', tex: 'paving' },
    { frame: courtFrame('sherdor'), w: courts.sherdor.w, d: courts.sherdor.d, color: '#c9bb9f', tex: 'paving' },
    { frame: courtFrame('tillakori'), w: courts.tillakori.w, d: courts.tillakori.d, color: '#c9bb9f', tex: 'paving' },
    { frame: courtFrame('guramir'), w: courts.guramir.w, d: courts.guramir.d, color: '#cbbd9f', tex: 'paving' },
    { frame: bk, w: bk.W - 5, d: bk.D - 6, color: '#c7b998', tex: 'paving' },
  ];
  // Bibixonim hovlisidagi maysazorlar
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const m = bk.toMap(sx * 22, sz * 22 + 4);
    pavings.push({ frame: makeFrame(m[0], m[1], bk.fx, bk.fy, 26, 30), w: 26, d: 30, color: '#7b9a58', tex: null });
  }

  const zones = [
    [F.ulughbek, 4], [F.sherdor, 4], [F.tillakori, 4], [F.plaza, 0], [F.guramir, 8], [F.bibikhanym, 5], [F.chorsu, 2], [F.rukhobod, 2],
    [F.aksaray, 2], [F.bibimaus, 3], [F.hazratkhizr, 7], [F.karimov, 3], [F.siabGate, 1],
  ];
  const rect = (f, m) => { const hw = f.W / 2 + m, hd = f.D / 2 + m; return [f.toMap(-hw, -hd), f.toMap(hw, -hd), f.toMap(hw, hd), f.toMap(-hw, hd)]; };

  const trees = [];
  const tr = rng(99);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 7; i++) {
    const m = bk.toMap(sx * (11 + tr() * 22), sz * (9 + tr() * 26) + 4);
    trees.push({ x: m[0], y: m[1], s: 0.7 + tr() * 0.4 });
  }
  for (const sx of [-1, 1]) for (let lz = -ga.D / 2 - 24; lz <= ga.D / 2 + 38; lz += 8.5) {
    const m = ga.toMap(sx * (ga.W / 2 + 13 + tr() * 9), lz + tr() * 3), n = ga.toMap(sx * (ga.W / 2 + 4), lz + 4);
    trees.push({ x: m[0], y: m[1], s: 0.65 + tr() * 0.35, type: tr() < 0.3 ? 1 : 0 });
    if (Math.abs(lz - (gc.z + gc.d / 2)) > 8 && tr() < 0.5) trees.push({ x: n[0], y: n[1], s: 0.5, type: 1 });
  }
  for (let lx = -ga.W / 2 - 14; lx <= ga.W / 2 + 14; lx += 9) { const m = ga.toMap(lx, -ga.D / 2 - 16 - tr() * 8); trees.push({ x: m[0], y: m[1], s: 0.7 + tr() * 0.3 }); }
  const lamps = [];
  const pool = (f, lx, lz) => { const m = f.toMap(lx, lz); lamps.push({ x: m[0], y: m[1], k: 3 }); };
  for (const lz of [-34, 0, 34]) for (const lx of [-20, 20]) pool(F.plaza, lx, lz);
  pool(F.guramir, 3, 10); pool(F.guramir, 3, 42); pool(F.bibikhanym, 0, 0); pool(F.bibikhanym, 0, 78); pool(F.bibikhanym, 0, -40);
  lamps.push({ x: 1048, y: 752, k: 3 }, { x: 1036, y: 815, k: 3 }, { x: 1046, y: 866, k: 3 }, { x: TEMUR[0], y: TEMUR[1], k: 3 }, { x: 470, y: 722, k: 3 }, { x: 652, y: 936, k: 3 }, { x: -645, y: -470, k: 3 });

  const labels = [
    { id: 'registon', name: 'Registon', note: "Ulug'bek, Sherdor va Tillakori madrasalari", x: 5, y: -12, h: 54, view: { x: 8, y: -22, dist: 330, az: -0.62, pol: 1.13 } },
    { id: 'guramir', name: "Go'ri Amir", note: 'Amir Temur maqbarasi', x: -560, y: -712, h: 48, view: { x: -562, y: -700, dist: 185, az: Math.PI + 0.5, pol: 1.14 } },
    { id: 'bibixonim', name: 'Bibixonim masjidi', note: 'Temur davrining eng ulkan masjidi', x: 345, y: 640, h: 52, view: { x: 366, y: 644, dist: 290, az: 1.05, pol: 1.1 } },
    { id: 'siyob', name: 'Siyob bozori', note: 'Shaharning eski bozori', x: 410, y: 835, h: 26, view: { x: 420, y: 835, dist: 330, az: 0.3, pol: 1.02 } },
    { id: 'xizr', name: 'Hazrati Xizr', note: 'Tepalikdagi masjid', x: 654, y: 950, h: 36, view: { x: 656, y: 948, dist: 150, az: 0.25, pol: 1.2 } },
    { id: 'shohizinda', name: 'Shohi Zinda', note: "Maqbaralar ko'chasi", x: 1044, y: 838, h: 50, view: { x: 1044, y: 832, dist: 200, az: -0.4, pol: 1.12 } },
    { id: 'ruhobod', name: 'Ruhobod', note: 'Maqbara, XIV asr', x: -645, y: -450, h: 36, minor: true, view: { x: -645, y: -452, dist: 130, az: 0.7, pol: 1.15 } },
    { id: 'temur', name: 'Amir Temur haykali', note: 'Universitet xiyoboni boshi', x: TEMUR[0], y: TEMUR[1], h: 24, minor: true, view: { x: TEMUR[0], y: TEMUR[1], dist: 120, az: 1.1, pol: 1.25 } },
    { id: 'chorsu', name: 'Chorsu', note: 'Gumbazli savdo rastasi', x: 106, y: 54, h: 26, minor: true, view: { x: 106, y: 54, dist: 130, az: 0.5, pol: 1.1 } },
  ];

  return {
    F, courts, pavings, trees, lamps, labels, szPoly: SZ_POLY,
    zonePolys: [...zones.map(z => rect(z[0], z[1])), SZ_POLY],
    zoneHit(x, y) {
      for (const z of zones) if (z[0].contains(x, y, z[1])) return true;
      return pointInRing(x, y, SZ_POLY) || Math.hypot(x - TEMUR[0], y - TEMUR[1]) < 14;
    },
    plazaHit(x, y) { for (const z of zones) if (z[0].contains(x, y, 0)) return true; return false; },
  };
}

// ======================= 2. Geometriya yordamchilari =======================

function TR(x, y, z, ry = 0) { const m = new THREE.Matrix4(); if (ry) m.makeRotationY(ry); m.setPosition(x, y, z); return m; }

class Parts {
  constructor() { this.map = new Map(); }
  add(geom, mat, m4) {
    const g = geom.index ? geom.toNonIndexed() : geom.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    g.clearGroups();
    if (m4) g.applyMatrix4(m4);
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g);
  }
  build(group) {
    for (const [mat, list] of this.map) {
      const g = mergeGeometries(list, false);
      if (!g) continue;
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
    }
    return group;
  }
}

function box(w, h, d, tile = 3) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  g.translate(0, h / 2, 0);
  return g;
}

function plane(w, h, ru = 1, rv = 1) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  if (ru !== 1 || rv !== 1) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv);
  g.translate(0, h / 2, 0);
  return g;
}

function cyl(rt, rb, h, seg, tileU = 3, tileV = 3, open = true) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), uv = g.attributes.uv;
  const rep = Math.max(1, Math.round(Math.PI * (rt + rb) / tileU)), n = (seg + 1) * 2;
  for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * h / tileV);
  g.translate(0, h / 2, 0);
  return g;
}

function prism(n, r, h, tile = 3) {
  const g = cyl(r, r, h, n, tile, tile, false).toNonIndexed();
  g.computeVertexNormals();
  return g;
}

// Aylanish jismi; profil pastdan yuqoriga [r, y]. ribs > 0 bo'lsa — qovurg'ali gumbaz.
function lathe(profile, seg, { ribs = 0, ribDepth = 0.085, uRep = 1, vRep = 1 } = {}) {
  const m = profile.length, row = seg + 1, len = [0];
  for (let j = 1; j < m; j++) len.push(len[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
  const total = len[m - 1] || 1, pos = [], nrm = [], uv = [], idx = [];
  for (let j = 0; j < m; j++) {
    const a = profile[Math.max(0, j - 1)], b = profile[Math.min(m - 1, j + 1)];
    let nr = b[1] - a[1], ny = -(b[0] - a[0]); const nl = Math.hypot(nr, ny) || 1; nr /= nl; ny /= nl;
    const vy = len[j] / total, fade = ribs ? Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, vy)))) : 0;
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, th = u * Math.PI * 2;
      let r = profile[j][0];
      if (ribs) { const f = (u * ribs) % 1; r *= 1 + ribDepth * (Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)) - 0.6) * fade; }
      const s = Math.sin(th), c = Math.cos(th);
      pos.push(r * s, profile[j][1], r * c); nrm.push(nr * s, ny, nr * c); uv.push(u * uRep, vy * vRep);
    }
  }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < seg; i++) { const a = j * row + i, b = a + 1, c = a + row, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (ribs) {
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let j = 0; j < m; j++) { const a = j * row, b = a + seg, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  }
  return g;
}

// Uchli gumbaz profili. bulge — asosidan pastga "qorin" (piyozsimon shakl), point — uchlilik darajasi.
function domeProfile(R, bulge = 0.12, point = 0.25, n = 26) {
  const c = R * point, rr = R + c, t0 = -Math.asin(Math.min(0.9, bulge * 1.9)), t1 = Math.acos(c / rr), pts = [];
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; pts.push([Math.max(0.001, -c + rr * Math.cos(t)), rr * Math.sin(t)]); }
  const y0 = pts[0][1]; for (const p of pts) p[1] -= y0;
  return pts;
}

function splitGroups(g) {
  return g.groups.map(gr => {
    const out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; out.setAttribute(k, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize)); }
    return out;
  });
}

// Ravoqli devor paneli: old yuzi z = 0 da, qalinligi orqaga. Yerga tegib turgan ravoqlar konturga, qolganlari teshik sifatida kiradi.
function archPanel({ w, h, depth, arches, capUV, sideTile = 3 }) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  for (const a of arches.filter(a => a.y < 0.01).sort((p, q) => p.x - q.x)) for (const p of archPoints(a.w, a.h)) shape.lineTo(a.x + p[0], p[1]);
  shape.lineTo(w / 2, 0); shape.lineTo(w / 2, h); shape.lineTo(-w / 2, h);
  for (const a of arches) {
    if (a.y < 0.01) continue;
    const hole = new THREE.Path();
    archPoints(a.w, a.h).forEach((p, i) => i ? hole.lineTo(a.x + p[0], a.y + p[1]) : hole.moveTo(a.x + p[0], a.y + p[1]));
    shape.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -depth);
  const [caps, sides] = splitGroups(g);
  const p = caps.attributes.position, uv = caps.attributes.uv;
  for (let i = 0; i < p.count; i++) { const t = capUV(p.getX(i), p.getY(i)); uv.setXY(i, t[0], t[1]); }
  const su = sides.attributes.uv;
  for (let i = 0; i < su.count; i++) su.setXY(i, su.getX(i) / sideTile, su.getY(i) / sideTile);
  return { caps, sides };
}

// ======================= 3. Qurilish bloklari =======================

function makeKit(tx, env) {
  const std = o => env.hero(new THREE.MeshStandardMaterial(o));
  const M = {
    brick: std({ map: tx.brick, roughness: 0.93 }), bannai: std({ map: tx.bannai, roughness: 0.8 }),
    girih: std({ map: tx.girih, roughness: 0.42 }), girihNavy: std({ map: tx.girihNavy, roughness: 0.42 }),
    majolica: std({ map: tx.majolica, roughness: 0.38 }), kufic: std({ map: tx.kufic, roughness: 0.45 }),
    domeTile: std({ map: tx.domeTile, roughness: 0.27 }), domeBlue: std({ map: tx.domeBlue, roughness: 0.27 }),
    rib: std({ map: tx.rib, roughness: 0.27 }), drum: std({ map: tx.drum, roughness: 0.55 }),
    brickDome: std({ map: tx.brick, color: 0xe2cfa8, roughness: 0.9 }),
    gold: std({ color: 0xd9aa3e, metalness: 1, roughness: 0.3 }), marble: std({ map: tx.marble, roughness: 0.5 }),
    niche: std({ map: tx.niche, roughness: 0.95 }), white: std({ color: 0xeee9dd, roughness: 0.6 }),
    wood: std({ color: 0x6b4a2e, roughness: 0.8 }), bronze: std({ color: 0x4a3c28, metalness: 0.85, roughness: 0.42 }),
    granite: std({ color: 0x7a4b42, roughness: 0.45 }), stone: std({ map: tx.paving, roughness: 0.9 }),
  };
  const cache = new Map();
  const memo = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
  const q = v => Math.round(v * 2) / 2;
  M.portal = (w, h, aw, ah, style, px = 1024, solid = false) => memo(`p|${q(w)}|${q(h)}|${q(aw)}|${q(ah)}|${style}|${solid}`, () => std({ map: tx.portal(w, h, aw, ah, style, px, solid), roughness: 0.55 }));
  M.iwan = (aw, ah, style) => memo(`i|${q(aw)}|${q(ah)}|${style}`, () => std({ map: tx.iwanBack(aw, ah, style), roughness: 0.6 }));
  M.cell = (bw, th, aw, ah, y0, blue) => memo(`c|${q(bw)}|${q(th)}|${blue}`, () => std({ map: tx.cell(bw, th, aw, ah, y0, blue), roughness: 0.7 }));
  return M;
}

function addDome(P, M, x, y, z, R, { drumH = 0, drumR = R * 0.9, ribs = 0, bulge = 0.12, point = 0.25, mat = M.domeTile, band = 'kufic', cornice = false, finial = true } = {}) {
  let yy = y;
  if (drumH > 0) {
    if (band === 'drum') P.add(cyl(drumR, drumR, drumH, 40, drumH * 4, drumH), M.drum, TR(x, yy, z));
    else {
      const bh = Math.min(drumH * 0.4, 2.2);
      P.add(cyl(drumR, drumR, drumH - bh, 32, 4, 4), band === 'brick' ? M.brick : M.bannai, TR(x, yy, z));
      P.add(cyl(drumR, drumR, bh, 32, bh * 4, bh), band === 'brick' ? M.brick : M.kufic, TR(x, yy + drumH - bh, z));
    }
    yy += drumH;
  }
  const prof = domeProfile(R, bulge, point);
  if (cornice) {
    const br = prof[0][0];
    P.add(lathe([[drumR, 0], [drumR * 1.03, R * 0.03], [br * 1.07, R * 0.1], [br * 1.07, R * 0.13], [br, R * 0.15]], 48, { uRep: 16 }), M.girihNavy, TR(x, yy, z));
    yy += R * 0.15;
  }
  P.add(lathe(prof, ribs ? ribs * 8 : 48, { ribs, uRep: ribs || Math.max(4, Math.round(2 * Math.PI * R / 2.4)), vRep: Math.max(2, Math.round(R * 1.7 / (ribs ? 3.2 : 2.4))) }), mat, TR(x, yy, z));
  const top = yy + prof[prof.length - 1][1];
  if (finial) P.add(lathe([[R * 0.07, 0], [R * 0.1, R * 0.05], [R * 0.035, R * 0.1], [R * 0.08, R * 0.17], [R * 0.025, R * 0.24], [0.001, R * 0.42]], 8), M.gold, TR(x, top - R * 0.03, z));
  return top;
}

function addMinaret(P, M, x, z, h, r, { cap = 'flat', y = 0, mat = null } = {}) {
  const hs = h * 0.86, bh = h * 0.05;
  P.add(prism(8, r * 1.22, 2, 2), M.marble, TR(x, y, z));
  P.add(cyl(r * 0.8, r, hs, 20, 4, 4), mat || M.bannai, TR(x, y, z));
  P.add(cyl(r * 0.84, r * 0.8, bh, 20, bh * 4, bh), M.kufic, TR(x, y + hs, z));
  const cy = y + hs + bh;
  P.add(lathe([[r * 0.84, 0], [r * 1.02, h * 0.012], [r * 1.27, h * 0.035], [r * 1.27, h * 0.05], [r * 0.9, h * 0.05]], 20, { uRep: 6 }), M.girih, TR(x, cy, z));
  const ty = cy + h * 0.05, rest = Math.max(0.6, h - (ty - y));
  if (cap === 'flat') P.add(cyl(r * 0.78, r * 0.86, rest, 16, 3, 3, false), M.brick, TR(x, ty, z));
  else if (cap === 'lantern') {
    P.add(cyl(r * 0.62, r * 0.66, rest + 1.4, 12, 2.4, 2.4, false), M.girih, TR(x, ty, z));
    addDome(P, M, x, ty + rest + 1.4, z, r * 0.74, { ribs: 12, bulge: 0.16, mat: M.rib });
  } else addDome(P, M, x, ty, z, r * 0.95, { ribs: 16, bulge: 0.14, mat: M.rib });
}

function addPortal(P, M, m4, { w, h, aw, ah, depth = 6, style, px = 1024, backMass = 0, sideMat = null }) {
  const { caps, sides } = archPanel({ w, h, depth, arches: [{ x: 0, y: 0, w: aw, h: ah }], capUV: (x, y) => [x / w + 0.5, y / h] });
  P.add(caps, M.portal(w, h, aw, ah, style, px), m4);
  P.add(sides, sideMat || M.bannai, m4);
  P.add(plane(aw, ah), M.iwan(aw, ah, style), m4.clone().multiply(TR(0, 0, -depth + 0.12)));
  if (backMass) P.add(box(w - 0.1, h * 0.985, backMass, 3), M.brick, m4.clone().multiply(TR(0, 0, -depth - backMass / 2)));
}

// Ikki qavatli ravoqli devor (hujralar qatori)
// Bir xil o'lchamli ravoqli devor bir marta hisoblanadi (Parts.add o'zi nusxa oladi)
const RAVOQ = new Map();
function ravoqShakl(L, H, n, tiers = 2, depth = 1, skip = null) {
  const kalit = [L, H, n, tiers, depth].join(); if (!skip && RAVOQ.has(kalit)) return RAVOQ.get(kalit);
  const bw = L / n, th = H / tiers, aw = bw * 0.6, ah = th * 0.74, y0 = th * 0.1, arches = [];
  for (let t = 0; t < tiers; t++) for (let i = 0; i < n; i++) {
    const x = -L / 2 + bw * (i + 0.5);
    if (skip && skip(x)) continue;
    arches.push(t === 0 ? { x, y: 0, w: aw, h: ah + y0 } : { x, y: t * th + y0, w: aw, h: ah });
  }
  const q = archPanel({ w: L, h: H, depth, arches, capUV: (x, y) => [(x + L / 2) / bw, y / th], sideTile: 3 });
  if (!skip) RAVOQ.set(kalit, q); return q;
}
function addArcade(P, M, m4, L, H, n, { tiers = 2, skip = null, blue = false, depth = 1 } = {}) {
  const bw = L / n, th = H / tiers, aw = bw * 0.6, ah = th * 0.74, y0 = th * 0.1;
  const { caps, sides } = ravoqShakl(L, H, n, tiers, depth, skip);
  P.add(caps, M.cell(bw, th, aw, ah, y0, blue), m4);
  P.add(sides, blue ? M.girih : M.brick, m4);
  P.add(plane(L, H, n, tiers), M.niche, m4.clone().multiply(TR(0, 0, -depth + 0.1)));
}

const domelet = lathe(domeProfile(1.7, 0, 0.12, 6).map(p => [p[0], p[1] * 0.72]), 10, { uRep: 2, vRep: 1 });

function* buildMadrasah(P, M, s) {
  const { W, D, wallH, court, portal: pt, style } = s, hw = W / 2, hd = D / 2, AD = 1;
  // shakllar kichigidan boshlab oldindan tayyorlanadi: brauzer kodni shu orada tezlashtirib oladi, hech bir bo'lak uzun bo'lmaydi
  { const Lw = hw - pt.w / 2 - s.minaretR * 1.3; ravoqShakl(Lw, wallH, s.wingBays); yield; for (const L of [court.w, court.d]) { const seg = (L - 8.6) / 2; ravoqShakl(seg, wallH, Math.max(1, Math.round(seg / 4.3))); yield; } for (const L of [D - s.minaretR * 3, W - s.minaretR * 3]) { ravoqShakl(L, wallH, Math.round(L / 4.7)); yield; } }
  const cxL = court.x - court.w / 2, cxR = court.x + court.w / 2, czB = court.z - court.d / 2, czF = court.z + court.d / 2;
  const wing = (x0, x1, z0, z1) => P.add(box(x1 - x0, wallH, z1 - z0, 4), M.bannai, TR((x0 + x1) / 2, 0, (z0 + z1) / 2));
  // old qanot peshtoq chuqurchasini to'sib qo'ymasligi uchun uch bo'lakdan iborat
  const pe = pt.w / 2 - 0.3, ox = hw - AD;
  wing(-ox, -pe, czF + AD, hd - AD); wing(pe, ox, czF + AD, hd - AD); wing(-pe, pe, czF + AD, hd + 1.4 - pt.depth - 0.1);
  wing(-ox, ox, -hd + AD, czB - AD); wing(-ox, cxL - AD, czB - AD, czF + AD); wing(cxR + AD, ox, czB - AD, czF + AD);
  // tashqi devorlar: yon va orqa tomonda ham ikki qavatli ravoqlar
  const sideL = D - s.minaretR * 3, backL = W - s.minaretR * 3;
  for (const sx of [-1, 1]) { addArcade(P, M, TR(sx * hw, 0, 0, sx * Math.PI / 2), sideL, wallH, Math.round(sideL / 4.7)); yield; }
  addArcade(P, M, TR(0, 0, -hd, Math.PI), backL, wallH, Math.round(backL / 4.7)); yield;

  // hovli: to'rt tomonda ikki qavatli ravoqlar va o'rtada ayvon
  const ih = wallH + 3.5, iw = 8.6;
  const sideWalls = [[court.x, czB, 0, court.w], [court.x, czF, Math.PI, court.w], [cxL, court.z, Math.PI / 2, court.d], [cxR, court.z, -Math.PI / 2, court.d]];
  for (const [x, z, ry, L] of sideWalls) {
    const m4 = TR(x, 0, z, ry), seg = (L - iw) / 2, nb = Math.max(1, Math.round(seg / 4.3));
    for (const sx of [-1, 1]) addArcade(P, M, m4.clone().multiply(TR(sx * (iw / 2 + seg / 2), 0, 0)), seg, wallH, nb);
    addPortal(P, M, m4.clone().multiply(TR(0, 0, 0.5)), { w: iw, h: ih, aw: 5.4, ah: wallH - 0.6, depth: 1.5, style, px: 512, backMass: 0 }); yield;
  }

  // asosiy fasad: peshtoq va uning ikki yonidagi qanotlar
  const mr = s.minaretR, Lw = hw - pt.w / 2 - mr * 1.3;
  for (const sx of [-1, 1]) addArcade(P, M, TR(sx * (pt.w / 2 + Lw / 2), 0, hd), Lw, wallH, s.wingBays);
  addPortal(P, M, TR(0, 0, hd + 1.4), { w: pt.w, h: pt.h, aw: pt.aw, ah: pt.ah, depth: pt.depth, style, backMass: 3.2 });
  for (const sx of [-1, 1]) P.add(cyl(0.95, 1.05, pt.h + 1.2, 12, 4, 4, false), M.bannai, TR(sx * (pt.w / 2 - 0.2), 0, hd + 1.5));

  for (const mn of s.minarets) { yield; addMinaret(P, M, mn.sx * (hw - mr * 0.75), mn.sz * (hd - mr * 0.75), mn.h, mr, { cap: mn.cap || 'flat' }); }
  yield;

  // tom ustidagi kichik g'isht gumbazchalar
  const zf = (czF + hd) / 2, zb = (czB - hd) / 2, xl = (cxL - hw) / 2, xr = (cxR + hw) / 2;
  for (let x = -hw + 5; x <= hw - 5; x += 4.7) { if (Math.abs(x) > pt.w / 2 + 2) P.add(domelet, M.brickDome, TR(x, wallH, zf)); P.add(domelet, M.brickDome, TR(x, wallH, zb)); }
  for (let z = czB + 2; z <= czF - 2; z += 4.7) { P.add(domelet, M.brickDome, TR(xl, wallH, z)); P.add(domelet, M.brickDome, TR(xr, wallH, z)); }

  yield;
  for (const d of s.domes) addDome(P, M, d.x, wallH, d.z, d.R, d);
  yield;
}

// ======================= 4. Yodgorliklar =======================

export function* yodgorliklarBolib(city, sites, tx, env, minor) {
  const root = new THREE.Group();
  const M = makeKit(tx, env), F = sites.F, C = sites.courts;
  const place = (frame, P, y = 0) => { const g = P.build(new THREE.Group()); g.position.set(frame.cx, y, -frame.cy); g.rotation.y = frame.rotY; root.add(g); return g; };

  // --- Registon ---
  {
    const f = F.ulughbek, P = new Parts();
    yield* buildMadrasah(P, M, {
      W: f.W, D: f.D, wallH: 13.6, court: C.ulughbek, style: 'ulughbek', wingBays: 2, minaretR: 2.6,
      portal: { w: 31, h: 34.5, aw: 16.5, ah: 25, depth: 7 },
      minarets: [{ sx: -1, sz: 1, h: 33 }, { sx: 1, sz: 1, h: 33 }, { sx: -1, sz: -1, h: 25 }, { sx: 1, sz: -1, h: 25 }], domes: [],
    });
    place(f, P); yield;
  }
  {
    const f = F.sherdor, P = new Parts(), c = C.sherdor, zf = (c.z + c.d / 2 + f.D / 2) / 2, dx = 15.5 + (f.W / 2 - 15.5) / 2 - 0.5;
    yield* buildMadrasah(P, M, {
      W: f.W, D: f.D, wallH: 13.6, court: c, style: 'sherdor', wingBays: 2, minaretR: 2.6,
      portal: { w: 31, h: 32.5, aw: 16.5, ah: 23.5, depth: 7 },
      minarets: [{ sx: -1, sz: 1, h: 31.5 }, { sx: 1, sz: 1, h: 31.5 }, { sx: -1, sz: -1, h: 18, cap: 'domelet' }, { sx: 1, sz: -1, h: 18, cap: 'domelet' }],
      domes: [-1, 1].map(sx => ({ x: sx * dx, z: zf, R: 5.5, drumH: 6.5, drumR: 5, ribs: 40, bulge: 0.2, mat: M.rib, band: 'drum', cornice: true })),
    });
    place(f, P); yield;
  }
  {
    const f = F.tillakori, P = new Parts(), c = C.tillakori;
    yield* buildMadrasah(P, M, {
      W: f.W, D: f.D, wallH: 14.4, court: c, style: 'tillakori', wingBays: 8, minaretR: 2.3,
      portal: { w: 25, h: 27.5, aw: 13, ah: 19.5, depth: 6.5 },
      minarets: [{ sx: -1, sz: 1, h: 21, cap: 'domelet' }, { sx: 1, sz: 1, h: 21, cap: 'domelet' }, { sx: -1, sz: -1, h: 17, cap: 'domelet' }, { sx: 1, sz: -1, h: 17, cap: 'domelet' }],
      domes: [{ x: (-f.W / 2 + c.x - c.w / 2) / 2, z: c.z, R: 9.2, drumH: 8.5, drumR: 8.3, bulge: 0.1, mat: M.domeTile, band: 'drum' }],
    });
    place(f, P); yield;
  }
  {
    const P = new Parts();   // Chorsu: o'n ikki qirrali gumbazli rasta
    P.add(prism(12, 14.6, 7, 3), M.brick, TR(0, 0, 0));
    addDome(P, M, 0, 7, 0, 8.4, { drumH: 2.6, drumR: 8.4, bulge: 0, point: 0.12, mat: M.brickDome, band: 'brick', finial: false });
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.5; addDome(P, M, Math.sin(a) * 10.8, 7, Math.cos(a) * 10.8, 2.7, { bulge: 0, point: 0.12, mat: M.brickDome, finial: false }); }
    place(F.chorsu, P); yield;
  }

  // --- Go'ri Amir ---
  {
    const f = F.guramir, c = C.guramir, P = new Parts();
    const zS = c.z - c.d / 2, zN = c.z + c.d / 2, mz = zS - 11.5, mx = c.x - 0.5;
    P.add(prism(8, 11.6, 13, 3), M.bannai, TR(mx, 0, mz, Math.PI / 8));
    P.add(cyl(11.75, 11.75, 1.6, 8, 6.4, 1.6), M.kufic, TR(mx, 11.4, mz, Math.PI / 8));
    addDome(P, M, mx, 13, mz, 8.4, { drumH: 8.6, drumR: 7.5, ribs: 64, bulge: 0.24, mat: M.rib, band: 'drum', cornice: true });
    addPortal(P, M, TR(mx, 0, zS + 0.5), { w: 15, h: 15.5, aw: 8.2, ah: 11.6, depth: 4, style: 'guramir', px: 768, backMass: 2 });
    P.add(box(9, 6.5, 19, 3), M.brick, TR(mx + 13.5, 0, mz + 1));           // sharqiy galereya
    P.add(box(7, 5.5, 14, 3), M.brick, TR(mx - 13, 0, mz + 1));
    for (const sx of [-1, 1]) addMinaret(P, M, c.x + sx * (c.w / 2 - 1), zS + 1.5, 26, 2.1, { cap: 'lantern' });
    // hovli devorlari va darvozaxona
    const wh = 5.2;
    for (const sx of [-1, 1]) addArcade(P, M, TR(c.x + sx * c.w / 2, 0, c.z, -sx * Math.PI / 2), c.d, wh, 7, { tiers: 1, depth: 0.9 });
    for (const sx of [-1, 1]) P.add(box(0.9, wh, c.d + 1.8, 3), M.brick, TR(c.x + sx * (c.w / 2 + 1.35), 0, c.z));
    const gw = 12.5, seg = (c.w - gw) / 2;
    for (const sx of [-1, 1]) {
      addArcade(P, M, TR(c.x + sx * (gw / 2 + seg / 2), 0, zN, Math.PI), seg, wh, 3, { tiers: 1, depth: 0.9 });
      P.add(box(seg, wh, 0.9, 3), M.brick, TR(c.x + sx * (gw / 2 + seg / 2), 0, zN + 1.35));
    }
    addPortal(P, M, TR(c.x, 0, zN + 3.6), { w: gw, h: 13.2, aw: 7, ah: 9.8, depth: 4.6, style: 'guramir', px: 768, backMass: 0 });
    P.add(box(gw - 0.2, 13, 0.3, 3), M.brick, TR(c.x, 0, zN - 1.2));
    place(f, P); yield;
  }
  {
    const P = new Parts(), f = F.rukhobod;   // Ruhobod: oddiy g'isht kub va konussimon gumbaz
    P.add(box(f.W, 12.5, f.D, 3), M.brick, TR(0, 0, 0));
    P.add(prism(8, Math.min(f.W, f.D) * 0.52, 3.4, 3), M.brick, TR(0, 12.5, 0, Math.PI / 8));
    addDome(P, M, 0, 15.9, 0, Math.min(f.W, f.D) * 0.47, { bulge: 0, point: 0.5, mat: M.brickDome, finial: true });
    place(f, P); yield;
  }
  {
    const P = new Parts(), f = F.aksaray;
    P.add(box(f.W, 8.5, f.D, 3), M.brick, TR(0, 0, 0));
    addDome(P, M, 0, 8.5, 0, 5, { drumH: 3, drumR: 4.8, bulge: 0, point: 0.2, mat: M.brickDome, band: 'brick', finial: false });
    place(f, P); yield;
  }

  // --- Bibixonim ---
  {
    const f = F.bibikhanym, P = new Parts(), hw = f.W / 2, hd = f.D / 2;
    // sharqiy darvozaxona
    addPortal(P, M, TR(0, 0, hd - 1), { w: 36, h: 33, aw: 18, ah: 25, depth: 9, style: 'bibi', backMass: 4 });
    for (const sx of [-1, 1]) { P.add(prism(8, 3.4, 36, 4), M.bannai, TR(sx * 19.6, 0, hd - 4, Math.PI / 8)); P.add(cyl(3.6, 3.4, 1.8, 8, 7.2, 1.8), M.kufic, TR(sx * 19.6, 34.2, hd - 4, Math.PI / 8)); }
    // asosiy masjid (g'arbda)
    const mzF = -hd + 40;
    addPortal(P, M, TR(0, 0, mzF), { w: 31, h: 38, aw: 15.5, ah: 28, depth: 8, style: 'bibi', backMass: 3 });
    for (const sx of [-1, 1]) { P.add(prism(8, 2.7, 40, 4), M.bannai, TR(sx * 17.4, 0, mzF - 3, Math.PI / 8)); P.add(cyl(2.9, 2.7, 1.6, 8, 6.4, 1.6), M.kufic, TR(sx * 17.4, 38.4, mzF - 3, Math.PI / 8)); }
    P.add(box(27, 20, 27, 4), M.bannai, TR(0, 0, mzF - 24));
    addDome(P, M, 0, 20, mzF - 24, 9.8, { drumH: 8, drumR: 9, bulge: 0.1, mat: M.domeTile, band: 'drum' });
    // yon masjidlar (shimol va janub)
    for (const sx of [-1, 1]) {
      const x = sx * (hw - 11), ry = -sx * Math.PI / 2;
      P.add(box(15, 13, 15, 4), M.bannai, TR(x, 0, -3));
      addPortal(P, M, TR(x - sx * 10.4, 0, -3, ry), { w: 14, h: 20, aw: 7.6, ah: 14, depth: 3, style: 'bibi', px: 512, backMass: 1.5 });
      addDome(P, M, x, 13, -3, 5.9, { drumH: 6.5, drumR: 5.3, ribs: 36, bulge: 0.2, mat: M.rib, band: 'drum', cornice: true });
    }
    // tashqi devor va burchak minoralari
    const wh = 8;
    P.add(box(1.6, wh, f.D - 2, 4), M.bannai, TR(-hw + 0.8, 0, 0)); P.add(box(1.6, wh, f.D - 2, 4), M.bannai, TR(hw - 0.8, 0, 0));
    P.add(box(f.W, wh, 1.6, 4), M.bannai, TR(0, 0, -hd + 0.8));
    for (const sx of [-1, 1]) P.add(box(hw - 21, wh, 1.6, 4), M.bannai, TR(sx * (21 + (hw - 21) / 2), 0, hd - 2));
    addMinaret(P, M, hw - 1.5, -hd + 1.5, 29, 2.2); addMinaret(P, M, -hw + 1.5, -hd + 1.5, 16, 2.2); addMinaret(P, M, hw - 1.5, hd - 2, 14, 2.2); addMinaret(P, M, -hw + 1.5, hd - 2, 14, 2.2);
    // hovli o'rtasidagi marmar lavh (Qur'on kursisi)
    P.add(box(4.2, 0.9, 3.4, 2), M.marble, TR(0, 0, 4)); P.add(box(2.6, 1.5, 2.2, 2), M.marble, TR(0, 0.9, 4));
    place(f, P); yield;
  }
  {
    const P = new Parts(), f = F.bibimaus, s = Math.min(f.W, f.D);
    P.add(box(f.W + 6, 1.2, f.D + 6, 3), M.stone, TR(0, 0, 0));
    P.add(prism(8, s * 0.62, 9, 3), M.brick, TR(0, 1.2, 0, Math.PI / 8));
    addDome(P, M, 0, 10.2, 0, 5, { drumH: 6.5, drumR: 4.5, bulge: 0.12, mat: M.domeTile, band: 'drum' });
    place(f, P); yield;
  }

  // --- Hazrati Xizr va Islom Karimov maqbarasi ---
  {
    const f = F.hazratkhizr, P = new Parts(), y0 = heightAt(f.cx, f.cy);
    P.add(box(f.W + 12, 9, f.D + 10, 3), M.stone, TR(0, -8.4, 0));
    P.add(box(21, 7.4, 8.5, 3), M.white, TR(-2, 0.6, -3.5));
    P.add(box(23, 0.5, 6.6, 3), M.wood, TR(-2, 7.1, 3.4));
    for (let i = 0; i < 8; i++) P.add(cyl(0.2, 0.28, 6.5, 8, 2, 2), M.wood, TR(-12.5 + i * 3, 0.6, 6.2));
    P.add(box(7.5, 10.5, 7.5, 3), M.white, TR(12.5, 0.6, 0));
    P.add(plane(7.5, 10.5), M.portal(7.5, 10.5, 3.6, 6.8, 'sz', 512, true), TR(12.5, 0.6, 3.8));
    addDome(P, M, 12.5, 11.1, 0, 3.3, { drumH: 2.2, drumR: 3, ribs: 24, bulge: 0.18, mat: M.rib });
    addDome(P, M, -2, 8, -3.5, 2.6, { drumH: 1.6, drumR: 2.4, bulge: 0.1, mat: M.domeTile });
    addMinaret(P, M, -15.5, -4, 19, 1.3, { cap: 'lantern', y: 0.6, mat: M.white });
    place(f, P, y0); yield;
    const k = F.karimov, K = new Parts();
    K.add(box(9.5, 0.8, 9.5, 2), M.marble, TR(0, 0, 0));
    K.add(box(7.2, 6.4, 7.2, 3), M.white, TR(0, 0.8, 0));
    for (let i = 0; i < 4; i++) K.add(plane(7.2, 6.4), M.portal(7.2, 6.4, 3.2, 4.8, 'sz', 512, true), TR(Math.sin(i * Math.PI / 2) * 3.66, 0.8, Math.cos(i * Math.PI / 2) * 3.66, i * Math.PI / 2));
    addDome(K, M, 0, 7.2, 0, 3.5, { drumH: 2.4, drumR: 3.2, ribs: 24, bulge: 0.18, mat: M.rib });
    place(k, K, heightAt(k.cx, k.cy)); yield;
  }

  // --- Shohi Zinda: OSM dagi har bir maqbara konturi ustiga gumbaz ---
  {
    const P = new Parts(), r = rng(4242);
    const bs = city.buildings.filter(b => pointInRing(b.cx, b.cy, sites.szPoly));
    const drums = bs.filter(b => b.pts.length >= 8 && Math.abs(b.obb.w - b.obb.d) < 1.6 && b.obb.w < 12.5);
    const bodies = bs.filter(b => !drums.includes(b) && Math.min(b.obb.w, b.obb.d) > 2.4);
    const used = new Set(), mats = [M.domeTile, M.domeTile, M.domeBlue, M.rib, M.rib, M.brickDome];
    const nearLane = (x, y) => { let bd = 1e9, bp = null; for (let i = 0; i < SZ_LANE.length - 1; i++) { const a = SZ_LANE[i], b = SZ_LANE[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; bp = [px, py]; } } return [bd, bp]; };
    const domeAt = (x, y, top, R, tall) => {
      const mat = mats[r() * mats.length | 0], ribbed = mat === M.rib;
      addDome(P, M, x, top, -y, R, { drumH: R * (tall ? 1.5 : 0.7 + r() * 0.6), drumR: R * 0.92, ribs: ribbed ? 24 : 0, bulge: ribbed ? 0.18 : 0.1, mat, band: mat === M.brickDome ? 'brick' : 'kufic' });
    };
    for (const b of bodies) {
      const o = b.obb, base = heightAt(o.cx, o.cy), short = Math.min(o.w, o.d), long = Math.max(o.w, o.d);
      const Hb = clamp(4.5 + short * 0.42, 5, 10.5), ang = Math.atan2(o.uy, o.ux);
      P.add(box(o.w, Hb + 2.5, o.d, 3), M.brick, TR(o.cx, base - 2.5, -o.cy, ang));
      const [dist, lp] = nearLane(o.cx, o.cy);
      if (dist < 24 && short >= 4.5 && dist > 1) {      // ko'chaga qaragan koshinli peshtoq
        const tx_ = (lp[0] - o.cx) / dist, ty_ = (lp[1] - o.cy) / dist;
        const du = tx_ * o.ux + ty_ * o.uy, dv = -tx_ * o.uy + ty_ * o.ux, alongU = Math.abs(du) > Math.abs(dv);
        const fx = alongU ? Math.sign(du) * o.ux : -Math.sign(dv) * o.uy, fy = alongU ? Math.sign(du) * o.uy : Math.sign(dv) * o.ux;
        const pw = alongU ? o.d : o.w, off = (alongU ? o.w : o.d) / 2, ph = Hb + 2.4, ry = Math.atan2(fx, -fy);
        const px = o.cx + fx * (off + 0.35), py = o.cy + fy * (off + 0.35), pb = heightAt(px, py);
        P.add(box(pw, ph + 2.5, 0.7, 3), M.majolica, TR(px, pb - 2.5, -py, ry));
        P.add(plane(pw, ph), M.portal(8, 10, 4.2, 7, 'sz', 512, true), TR(px, pb, -py, ry).multiply(TR(0, 0, 0.47)));
      }
      const dm = drums.find(d => !used.has(d) && pointInRing(d.cx, d.cy, b.pts));
      if (dm) { used.add(dm); domeAt(dm.obb.cx, dm.obb.cy, base + Hb, dm.obb.w / 2 * 0.96, dm.obb.cx < 1030); }
      else if (long / short < 1.7 && short >= 5) domeAt(o.cx, o.cy, base + Hb, short * 0.36, false);
    }
    for (const d of drums) {
      if (used.has(d)) continue;
      const base = heightAt(d.obb.cx, d.obb.cy), R = d.obb.w / 2;
      P.add(prism(8, R * 1.08, 7.5, 3), M.girihNavy, TR(d.obb.cx, base - 2, -d.obb.cy));
      domeAt(d.obb.cx, d.obb.cy, base + 5.5, R * 0.9, false);
    }
    // kirish peshtoqi (janubda, yo'l tomonda)
    addPortal(P, M, TR(1049, heightAt(1049, 760), -760, Math.atan2(0.12, 1)), { w: 13.5, h: 12.5, aw: 5.6, ah: 8.4, depth: 4.5, style: 'sz', px: 768, backMass: 0 });
    yield; root.add(P.build(new THREE.Group())); yield;
  }

  // --- Siyob bozori darvozasi ---
  {
    const f = F.siabGate, P = new Parts(), arches = [{ x: 0, y: 0, w: 7.6, h: 10 }, { x: -9.6, y: 0, w: 5.6, h: 8 }, { x: 9.6, y: 0, w: 5.6, h: 8 }];
    const { caps, sides } = archPanel({ w: f.W, h: 13, depth: 3.2, arches, capUV: (x, y) => [x / f.W + 0.5, y / 13] });
    P.add(caps, env.hero(new THREE.MeshStandardMaterial({ map: tx.gate(f.W, 13, arches), roughness: 0.4 })), TR(0, 0, 1.6));
    P.add(sides, M.girih, TR(0, 0, 1.6));
    for (const x of [-11.5, -5.8, 0, 5.8, 11.5]) addDome(P, M, x, 13, 0, 2.3, { drumH: 1.2, drumR: 2.1, bulge: 0.1, mat: M.domeTile, finial: false });
    place(f, P); yield;
  }

  // --- Amir Temur haykali ---
  {
    const P = new Parts();
    P.add(box(11, 0.9, 11, 2), M.stone, TR(0, 0, 0)); P.add(box(7.6, 0.9, 7.6, 2), M.stone, TR(0, 0.9, 0));
    P.add(box(4.6, 4.6, 4.2, 2), M.granite, TR(0, 1.8, 0));
    P.add(box(2.9, 3.3, 2.3, 2), M.bronze, TR(0, 6.4, -0.5));                       // taxt
    P.add(box(2.4, 1.5, 1.9, 2), M.bronze, TR(0, 6.4, 1.2));                         // tizzalar
    P.add(cyl(0.85, 1.15, 2.7, 10, 2, 2, false), M.bronze, TR(0, 7.9, 0.1));         // gavda
    P.add(new THREE.SphereGeometry(0.62, 12, 10), M.bronze, TR(0, 11.25, 0.15));
    P.add(cyl(0.5, 0.66, 0.6, 10, 2, 2, false), M.bronze, TR(0, 11.7, 0.15));        // toj
    for (const sx of [-1, 1]) P.add(box(0.6, 0.6, 2.2, 2), M.bronze, TR(sx * 1.25, 8.3, 0.7));
    const g = P.build(new THREE.Group()); g.position.set(TEMUR[0], 0, -TEMUR[1]); g.rotation.y = Math.atan2(0.86, -0.5); root.add(g);
  }

  // --- boshqa masjid va maqbaralar ustidagi gumbazlar ---
  {
    const P = new Parts(), r = rng(31337);
    for (const d of minor) {
      const mat = d.tomb || r() < 0.65 ? (r() < 0.3 ? M.rib : M.domeTile) : M.brickDome;
      addDome(P, M, d.x, d.top, -d.y, d.r, { drumH: d.r * 0.7, drumR: d.r * 0.92, ribs: mat === M.rib ? 24 : 0, bulge: mat === M.rib ? 0.18 : 0.08, mat, band: mat === M.brickDome ? 'brick' : 'kufic' });
    }
    root.add(P.build(new THREE.Group()));
  }

  // --- maydon va hovlilar to'shamasi ---
  for (const p of sites.pavings) {
    if (!p.tex) continue;
    const g = new THREE.PlaneGeometry(p.w, p.d), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * p.w / 6, uv.getY(i) * p.d / 6);
    g.rotateX(-Math.PI / 2);
    const mat = env.hero(new THREE.MeshStandardMaterial({ map: tx[p.tex], roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const mesh = new THREE.Mesh(g, mat); mesh.position.set(p.frame.cx, 0.07, -p.frame.cy); mesh.rotation.y = p.frame.rotY; mesh.receiveShadow = true; root.add(mesh);
  }
  RAVOQ.clear();
  return root;
}
