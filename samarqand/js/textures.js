// Barcha teksturalar kod bilan chiziladi (canvas): g'isht, koshin naqshlari, peshtoq bezaklari, yo'l va devorlar.
import * as THREE from 'three';
import { rng } from './util.js';

export const PAL = {
  sand: '#c9aa78', sandDark: '#a88a5c', sandLight: '#dcc49a',
  turq: '#27a9b5', turqLight: '#63cdd2', turqDeep: '#157f92',
  cobalt: '#1f3f93', navy: '#14285f', white: '#efe9da', gold: '#d9aa3e', ochre: '#c68a36', green: '#2f7d5c',
};

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

export function toTexture(canvas, { repeat = true, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function rgb(hex, f = 1) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f) | 0, g = Math.min(255, ((n >> 8) & 255) * f) | 0, b = Math.min(255, (n & 255) * f) | 0;
  return `rgb(${r},${g},${b})`;
}

// Uchli (forscha) ravoq nuqtalari: markaz-pastdan hisoblanadi, [x, y] ro'yxati (chapdan o'ngga).
export function archPoints(w, h, n = 9) {
  const a = w / 2;
  const rise = Math.min(a * 1.16, h * 0.62);
  const hs = h - rise;
  const c = Math.max(0, (rise * rise - a * a) / (2 * a)), r = a + c;
  const ta = Math.acos(-c / r);
  const pts = [[-a, 0], [-a, hs]];
  for (let i = 1; i <= n; i++) { const t = Math.PI + (ta - Math.PI) * (i / n); pts.push([c + r * Math.cos(t), hs + r * Math.sin(t)]); }
  for (let i = n - 1; i >= 0; i--) { const t = Math.PI + (ta - Math.PI) * (i / n); pts.push([-c - r * Math.cos(t), hs + r * Math.sin(t)]); }
  pts.push([a, 0]);
  return pts;
}

function archPath(ctx, cx, y0, w, h) {
  const pts = archPoints(w, h, 10);
  ctx.beginPath();
  ctx.moveTo(cx + pts[0][0], y0 + pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(cx + pts[i][0], y0 + pts[i][1]);
  ctx.closePath();
}

// ---------- takrorlanuvchi naqsh plitkalari ----------

function brickCanvas(seed, base = PAL.sand, mortar = '#a48a60') {
  const [c, ctx] = mk(512, 512), r = rng(seed);
  ctx.fillStyle = mortar; ctx.fillRect(0, 0, 512, 512);
  const rows = 48, ch = 512 / rows, bw = 512 / 12;
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * bw / 2;
    for (let i = -1; i < 13; i++) {
      ctx.fillStyle = rgb(base, 0.88 + r() * 0.22);
      ctx.fillRect(i * bw + off + 0.6, row * ch + 0.6, bw - 1.2, ch - 1.2);
    }
  }
  return c;
}

function bannaiCanvas(seed) {
  const c = brickCanvas(seed), ctx = c.getContext('2d');
  const s = 16;
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
    const d1 = (i + j) % 8 === 0, d2 = (((i - j) % 8) + 8) % 8 === 0;
    if (!d1 && !d2) { if (i % 8 === 4 && j % 8 === 4) { ctx.fillStyle = PAL.cobalt; ctx.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); } continue; }
    ctx.fillStyle = d1 && d2 ? PAL.white : d1 ? PAL.turq : PAL.cobalt;
    ctx.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
  }
  return c;
}

function star(ctx, cx, cy, R, k, n = 8, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const rr = i % 2 ? R * k : R, a = rot + i * Math.PI / n;
    const x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

function girihCanvas(bg, starCol, innerCol) {
  const [c, ctx] = mk(512, 512);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 512);
  const cell = 128;
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) {
    const cx = i * cell + cell / 2, cy = j * cell + cell / 2;
    star(ctx, cx, cy, 60, 0.7654); ctx.fillStyle = starCol; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = PAL.white; ctx.stroke();
    star(ctx, cx, cy, 26, 0.7654, 8, Math.PI / 8); ctx.fillStyle = innerCol; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = PAL.navy; ctx.stroke();
    ctx.fillStyle = PAL.white; ctx.save(); ctx.translate(i * cell, j * cell); ctx.rotate(Math.PI / 4); ctx.fillRect(-9, -9, 18, 18); ctx.restore();
    ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(i * cell, j * cell, 4, 0, 7); ctx.fill();
  }
  return c;
}

function starsCanvas(seed) { // Ulug'bek madrasasi peshtoqidagi "yulduzli osmon"
  const [c, ctx] = mk(512, 512), r = rng(seed);
  ctx.fillStyle = '#c9a56a'; ctx.fillRect(0, 0, 512, 512);
  const cell = 128;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const cx = i * cell + cell / 2, cy = j * cell + cell / 2;
    star(ctx, cx, cy, 50, 0.5, 5, -Math.PI / 2 + (i + j) % 2 * Math.PI); ctx.fillStyle = (i + j) % 2 ? PAL.cobalt : PAL.turq; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = PAL.white; ctx.stroke();
    star(ctx, i * cell, j * cell, 30, 0.62, 10, r()); ctx.fillStyle = PAL.navy; ctx.fill(); ctx.strokeStyle = PAL.white; ctx.lineWidth = 2; ctx.stroke();
    star(ctx, i * cell + 512, j * cell, 30, 0.62, 10); ctx.fill();
    star(ctx, i * cell, j * cell + 512, 30, 0.62, 10); ctx.fill();
  }
  return c;
}

function majolicaCanvas(seed) { // Shohi Zinda peshtoqlari uchun to'q ko'k-feruza koshin
  const [c, ctx] = mk(512, 512);
  ctx.fillStyle = PAL.navy; ctx.fillRect(0, 0, 512, 512);
  const cell = 128;
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) {
    const cx = i * cell, cy = j * cell;
    ctx.strokeStyle = PAL.turq; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, 52, 0, 7); ctx.stroke();
    ctx.strokeStyle = PAL.white; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, 40, 0, 7); ctx.stroke();
    star(ctx, cx, cy, 30, 0.45, 6, (i + j) * 0.5); ctx.fillStyle = PAL.turqLight; ctx.fill();
    ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
    star(ctx, cx + cell / 2, cy + cell / 2, 26, 0.5, 4, Math.PI / 4); ctx.fillStyle = PAL.cobalt; ctx.fill();
    ctx.strokeStyle = PAL.turqLight; ctx.lineWidth = 2; ctx.stroke();
  }
  return c;
}

function kuficCanvas(vertical = false) {
  const [c, ctx] = mk(512, 128);
  ctx.fillStyle = PAL.cobalt; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = PAL.turq; ctx.fillRect(0, 0, 512, 9); ctx.fillRect(0, 119, 512, 9);
  ctx.fillStyle = PAL.white; ctx.fillRect(0, 11, 512, 3); ctx.fillRect(0, 114, 512, 3);
  ctx.strokeStyle = PAL.white; ctx.lineWidth = 9; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
  for (let k = 0; k < 4; k++) {
    const x = k * 128, f = k % 2;
    ctx.beginPath();
    if (!f) { ctx.moveTo(x + 14, 102); ctx.lineTo(x + 14, 28); ctx.lineTo(x + 114, 28); ctx.lineTo(x + 114, 102); ctx.lineTo(x + 38, 102); ctx.lineTo(x + 38, 52); ctx.lineTo(x + 90, 52); ctx.lineTo(x + 90, 78); ctx.lineTo(x + 62, 78); }
    else { ctx.moveTo(x + 14, 28); ctx.lineTo(x + 14, 102); ctx.lineTo(x + 114, 102); ctx.lineTo(x + 114, 28); ctx.lineTo(x + 38, 28); ctx.lineTo(x + 38, 78); ctx.lineTo(x + 90, 78); ctx.lineTo(x + 90, 52); ctx.lineTo(x + 62, 52); }
    ctx.stroke();
  }
  if (!vertical) return c;
  const [v, vctx] = mk(128, 512);
  vctx.translate(128, 0); vctx.rotate(Math.PI / 2); vctx.drawImage(c, 0, 0);
  return v;
}

function domeTileCanvas(seed, base = PAL.turq) {
  const [c, ctx] = mk(256, 256), r = rng(seed);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { ctx.fillStyle = rgb(base, 0.9 + r() * 0.2); ctx.fillRect(i * 16, j * 16, 16, 16); }
  ctx.strokeStyle = 'rgba(10,60,80,0.35)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(i * 16, 0); ctx.lineTo(i * 16, 256); ctx.moveTo(0, i * 16); ctx.lineTo(256, i * 16); ctx.stroke(); }
  ctx.strokeStyle = PAL.cobalt; ctx.lineWidth = 3;
  for (let k = -4; k <= 8; k++) { ctx.beginPath(); ctx.moveTo(k * 64, 0); ctx.lineTo(k * 64 + 256, 256); ctx.moveTo(k * 64, 0); ctx.lineTo(k * 64 - 256, 256); ctx.stroke(); }
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) {
    ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(i * 64, j * 64, 5, 0, 7); ctx.fill();
    ctx.fillStyle = PAL.white; ctx.beginPath(); ctx.arc(i * 64 + 32, j * 64 + 32, 3.5, 0, 7); ctx.fill();
  }
  return c;
}

function ribTileCanvas() { // bitta qovurg'a: chetlari to'qroq, o'rtasida olmos zanjiri
  const [c, ctx] = mk(64, 256);
  const g = ctx.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, '#12707f'); g.addColorStop(0.22, PAL.turq); g.addColorStop(0.5, PAL.turqLight); g.addColorStop(0.78, PAL.turq); g.addColorStop(1, '#12707f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 256);
  for (let k = 0; k < 4; k++) {
    const cy = k * 64 + 32;
    ctx.beginPath(); ctx.moveTo(32, cy - 24); ctx.lineTo(46, cy); ctx.lineTo(32, cy + 24); ctx.lineTo(18, cy); ctx.closePath();
    ctx.fillStyle = PAL.cobalt; ctx.fill(); ctx.strokeStyle = PAL.white; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(32, cy, 5, 0, 7); ctx.fill();
    ctx.fillStyle = PAL.white; ctx.beginPath(); ctx.arc(32, k * 64, 3, 0, 7); ctx.fill();
  }
  return c;
}

function drumCanvas(seed) { // gumbaz bo'yni: yirik kufiy harflar
  const c = bannaiCanvasWide(seed), ctx = c.getContext('2d'), r = rng(seed + 7);
  ctx.fillStyle = PAL.cobalt; ctx.fillRect(0, 0, 1024, 30); ctx.fillRect(0, 226, 1024, 30);
  ctx.fillStyle = PAL.white;
  for (let x = 8; x < 1024; x += 24) { ctx.beginPath(); ctx.arc(x, 15, 5, 0, 7); ctx.arc(x, 241, 5, 0, 7); ctx.fill(); }
  ctx.fillStyle = PAL.turq; ctx.fillRect(0, 30, 1024, 5); ctx.fillRect(0, 221, 1024, 5);
  let x = 16;
  const bar = (bx, by, bw, bh) => { ctx.fillStyle = PAL.navy; ctx.fillRect(bx - 3, by - 3, bw + 6, bh + 6); ctx.fillStyle = PAL.white; ctx.fillRect(bx, by, bw, bh); };
  while (x < 1000) {
    const w = 20, h = 90 + Math.floor(r() * 3) * 28, gap = 26 + Math.floor(r() * 3) * 14;
    bar(x, 204 - h, w, h);
    if (r() < 0.6 && x + gap + w < 1000) bar(x, 184, gap + w, 20);
    if (r() < 0.3 && x + gap + w < 1000) bar(x, 204 - h, gap + w, 20);
    x += gap + w;
  }
  return c;
}

function bannaiCanvasWide(seed) {
  const [c, ctx] = mk(1024, 256), b = bannaiCanvas(seed);
  ctx.drawImage(b, 0, 0, 512, 256, 0, 0, 512, 256); ctx.drawImage(b, 0, 0, 512, 256, 512, 0, 512, 256);
  ctx.fillStyle = 'rgba(201,170,120,0.45)'; ctx.fillRect(0, 0, 1024, 256);
  return c;
}

function pavingCanvas(seed, base, joint, slab = 64, border = null) {
  const [c, ctx] = mk(512, 512), r = rng(seed);
  ctx.fillStyle = joint; ctx.fillRect(0, 0, 512, 512);
  const n = 512 / slab;
  for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
    ctx.fillStyle = rgb(base, 0.9 + r() * 0.18);
    ctx.fillRect(i * slab + (j % 2) * slab / 2 + 1, j * slab + 1, slab - 2, slab - 2);
  }
  if (border) { ctx.fillStyle = border; ctx.fillRect(0, 0, 512, 7); ctx.fillRect(0, 0, 7, 512); }
  return c;
}

function roofCanvas(seed) {
  const [c, ctx] = mk(128, 128), r = rng(seed);
  ctx.fillStyle = '#f1f1f1'; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(${90 + r() * 60 | 0},${60 + r() * 30 | 0},40,${0.03 + r() * 0.05})`; ctx.fillRect(r() * 128, r() * 128, 6 + r() * 26, 10 + r() * 40); }
  for (let x = 0; x < 128; x += 32) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, 0, 2, 128); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + 2, 0, 1.5, 128); }
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(0, 62, 128, 1.5);
  return c;
}

function strataCanvas(seed) {
  const [c, ctx] = mk(512, 256), r = rng(seed);
  const cols = ['#8a6f52', '#7a6148', '#9b8060', '#6e5841', '#a58b68', '#84694b'];
  let y = 0;
  while (y < 256) { const h = 5 + r() * 22; ctx.fillStyle = cols[r() * cols.length | 0]; ctx.fillRect(0, y, 512, h + 1); y += h; }
  for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,240,210'},${0.04 + r() * 0.08})`; ctx.fillRect(r() * 512, r() * 256, 2 + r() * 14, 1 + r() * 3); }
  const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(60,45,30,0.35)'); g.addColorStop(0.08, 'rgba(0,0,0,0)'); g.addColorStop(0.6, 'rgba(0,0,0,0.1)'); g.addColorStop(1, 'rgba(10,8,14,0.75)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
  return c;
}

function detailCanvas(seed) {
  const [c, ctx] = mk(256, 256), r = rng(seed);
  ctx.fillStyle = 'rgb(128,128,128)'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = r() < 0.5 ? 0 : 255, a = 0.03 + r() * 0.07, s = 1 + r() * r() * 22, x = r() * 256, y = r() * 256;
    ctx.fillStyle = `rgba(${v},${v},${v},${a})`;
    for (const ox of [0, -256]) for (const oy of [0, -256]) { ctx.beginPath(); ctx.ellipse(x + ox + s, y + oy + s, s, s * (0.5 + r() * 0.5), 0, 0, 7); ctx.fill(); }
  }
  return c;
}

function glowCanvas() {
  const [c, ctx] = mk(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.75)'); g.addColorStop(0.5, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return c;
}

// ---------- yo'llar ----------

function roadCanvas(kind, lanes, seed) {
  const [c, ctx] = mk(128, 512), r = rng(seed);
  const noise = (n, a) => { for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 0 : 255; ctx.fillStyle = `rgba(${v},${v},${v},${a * r()})`; ctx.fillRect(r() * 128, r() * 512, 1 + r() * 3, 2 + r() * 8); } };
  if (kind === 'asphalt') {
    ctx.fillStyle = '#4a4a4d'; ctx.fillRect(0, 0, 128, 512); noise(1800, 0.09);
    ctx.fillStyle = 'rgba(120,112,100,0.5)'; ctx.fillRect(0, 0, 5, 512); ctx.fillRect(123, 0, 5, 512);
    ctx.fillStyle = 'rgba(238,236,226,0.85)'; ctx.fillRect(7, 0, 2.5, 512); ctx.fillRect(118.5, 0, 2.5, 512);
    for (let k = 1; k < lanes; k++) {
      const x = 128 * k / lanes;
      if (lanes >= 4 && k * 2 === lanes) { ctx.fillRect(x - 2.6, 0, 1.8, 512); ctx.fillRect(x + 0.8, 0, 1.8, 512); }    // o'rtada qo'sh uzluksiz chiziq
      else for (let y = 0; y < 512; y += 256) ctx.fillRect(x - 1.2, y + 40, 2.4, 96);
    }
  } else if (kind === 'street') {
    ctx.fillStyle = '#6c675f'; ctx.fillRect(0, 0, 128, 512); noise(1600, 0.1);
    ctx.fillStyle = 'rgba(150,138,118,0.55)'; ctx.fillRect(0, 0, 9, 512); ctx.fillRect(119, 0, 9, 512);
    ctx.fillStyle = 'rgba(40,36,32,0.12)'; ctx.fillRect(34, 0, 16, 512); ctx.fillRect(78, 0, 16, 512);
  } else if (kind === 'service') {
    ctx.fillStyle = '#867e70'; ctx.fillRect(0, 0, 128, 512); noise(1400, 0.1);
  } else if (kind === 'ped' || kind === 'foot') {
    ctx.fillStyle = kind === 'ped' ? '#b9a98c' : '#b3a58a'; ctx.fillRect(0, 0, 128, 512);
    const s = kind === 'ped' ? 16 : 32;
    for (let y = 0; y < 512; y += s) for (let x = -s; x < 128; x += s) { ctx.fillStyle = rgb(kind === 'ped' ? '#d2c3a4' : '#c9bb9f', 0.92 + r() * 0.14); ctx.fillRect(x + ((y / s) % 2) * s / 2 + 0.8, y + 0.8, s - 1.6, s - 1.6); }
    if (kind === 'ped') { ctx.fillStyle = 'rgba(150,104,74,0.8)'; ctx.fillRect(60, 0, 8, 512); ctx.fillStyle = 'rgba(120,110,95,0.6)'; ctx.fillRect(0, 0, 4, 512); ctx.fillRect(124, 0, 4, 512); }
  } else if (kind === 'steps') {
    ctx.fillStyle = '#c2b499'; ctx.fillRect(0, 0, 128, 512);
    for (let y = 0; y < 512; y += 16) { ctx.fillStyle = 'rgba(60,50,40,0.5)'; ctx.fillRect(0, y, 128, 3); ctx.fillStyle = 'rgba(255,250,235,0.4)'; ctx.fillRect(0, y + 3, 128, 2); }
  } else {
    ctx.fillStyle = '#a39071'; ctx.fillRect(0, 0, 128, 512); noise(1600, 0.12);
    ctx.fillStyle = 'rgba(70,58,44,0.18)'; ctx.fillRect(30, 0, 18, 512); ctx.fillRect(80, 0, 18, 512);
  }
  return c;
}

// ---------- oddiy binolar ----------

function wallBlockCanvas(seed) {
  const [c, ctx] = mk(256, 256), r = rng(seed);
  ctx.fillStyle = '#f1eee6'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) { ctx.fillStyle = `rgba(90,80,65,${r() * 0.05})`; ctx.fillRect(r() * 256, r() * 256, 2 + r() * 10, 3 + r() * 30); }
  ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(0, 250, 256, 6);
  ctx.fillStyle = '#d9d4ca'; ctx.fillRect(58, 54, 140, 134);
  const g = ctx.createLinearGradient(0, 60, 0, 182); g.addColorStop(0, '#5d7890'); g.addColorStop(1, '#27323f');
  ctx.fillStyle = g; ctx.fillRect(66, 62, 124, 118);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.moveTo(66, 150); ctx.lineTo(150, 62); ctx.lineTo(176, 62); ctx.lineTo(66, 176); ctx.fill();
  ctx.fillStyle = '#d9d4ca'; ctx.fillRect(125, 62, 6, 118); ctx.fillRect(66, 100, 124, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(54, 188, 148, 5);
  ctx.fillStyle = '#e9e5db'; ctx.fillRect(52, 184, 152, 5);
  return c;
}

function wallBlockEmissive(seed) {
  const [c, ctx] = mk(512, 512), r = rng(seed);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 512, 512);
  const cols = ['#ffd9a0', '#ffc878', '#fff0d0', '#ffcf8f', '#cfe2ff'];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    if (r() > 0.4) continue;
    ctx.fillStyle = rgb(cols[r() * cols.length | 0], 0.45 + r() * 0.55);
    ctx.fillRect(i * 128 + 33, j * 128 + 31, 62, 59);
  }
  return c;
}

function wallOldCanvas(seed) {
  const [c, ctx] = mk(512, 256), r = rng(seed);
  ctx.fillStyle = '#efe9dc'; ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(100,85,60,${r() * 0.06})`; ctx.fillRect(r() * 512, r() * 256, 2 + r() * 14, 4 + r() * 40); }
  ctx.fillStyle = 'rgba(70,55,40,0.16)'; ctx.fillRect(0, 228, 512, 28);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 0, 512, 5);
  // eshik
  ctx.fillStyle = '#cbbfa8'; ctx.fillRect(208, 112, 86, 144);
  ctx.fillStyle = '#5a3c27'; ctx.fillRect(215, 120, 72, 136);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(250, 120, 2, 136); ctx.fillRect(222, 132, 22, 50); ctx.fillRect(258, 132, 22, 50);
  // derazalar
  for (const [x, y, w, h] of [[366, 74, 64, 74], [118, 84, 44, 52]]) {
    ctx.fillStyle = '#d8d2c4'; ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
    ctx.fillStyle = '#2e3a48'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#d8d2c4'; ctx.fillRect(x + w / 2 - 2, y, 4, h); ctx.fillRect(x, y + h * 0.4, w, 3);
  }
  return c;
}

function wallOldEmissive(seed) {
  const [c, ctx] = mk(1024, 256), r = rng(seed);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1024, 256);
  for (let t = 0; t < 4; t++) for (const [x, y, w, h] of [[183, 74, 32, 74], [59, 84, 22, 52]]) {
    if (r() > 0.45) continue;
    ctx.fillStyle = rgb(r() < 0.8 ? '#ffc97a' : '#ffe9c4', 0.5 + r() * 0.5);
    ctx.fillRect(t * 256 + x, y, w, h);
  }
  return c;
}

// ---------- chizilgan fasadlar (metr o'lchovida) ----------

function meterCanvas(W, H, px = 1024) {
  const s = px / W, [c, ctx] = mk(px, Math.max(64, Math.round(H * s)));
  ctx.setTransform(s, 0, 0, -s, px / 2, c.height);   // boshlanish: pastki markaz, y yuqoriga
  return [c, ctx];
}

function pat(ctx, tile, wM, hM = wM) {
  const p = ctx.createPattern(tile, 'repeat');
  p.setTransform(new DOMMatrix().scale(wM / tile.width, hM / tile.height));
  return p;
}

function blindNiche(ctx, cx, y0, w, h, fill) {
  ctx.fillStyle = fill; ctx.fillRect(cx - w / 2, y0, w, h);
  ctx.strokeStyle = PAL.white; ctx.lineWidth = Math.max(0.06, w * 0.035); ctx.strokeRect(cx - w / 2, y0, w, h);
  const aw = w * 0.62, ah = h * 0.74;
  archPath(ctx, cx, y0 + h * 0.08, aw, ah);
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#5f4d3a'); g.addColorStop(1, '#241c17');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = PAL.turq; ctx.lineWidth = Math.max(0.08, w * 0.05); ctx.stroke();
}

function tigerAndSun(ctx, aw, ah, sp) { // Sherdor: sher, ohu va quyosh (chap burchak; o'ng tomon ko'zgu aksi)
  for (const sgn of [-1, 1]) {
    ctx.save(); ctx.scale(sgn, 1);
    const cx = -aw * 0.3, cy = ah + sp - aw * 0.15, u = aw * 0.1;
    // quyosh
    ctx.fillStyle = PAL.gold;
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; ctx.beginPath(); ctx.moveTo(cx - u * 0.5 + Math.cos(a) * u * 0.8, cy + u * 0.55 + Math.sin(a) * u * 0.8); ctx.lineTo(cx - u * 0.5 + Math.cos(a + 0.2) * u * 1.25, cy + u * 0.55 + Math.sin(a + 0.2) * u * 1.25); ctx.lineTo(cx - u * 0.5 + Math.cos(a + 0.4) * u * 0.8, cy + u * 0.55 + Math.sin(a + 0.4) * u * 0.8); ctx.fill(); }
    ctx.beginPath(); ctx.arc(cx - u * 0.5, cy + u * 0.55, u * 0.85, 0, 7); ctx.fill();
    ctx.fillStyle = PAL.white; ctx.beginPath(); ctx.arc(cx - u * 0.5, cy + u * 0.55, u * 0.5, 0, 7); ctx.fill();
    // sher
    ctx.fillStyle = '#e08a2c';
    ctx.beginPath(); ctx.ellipse(cx, cy - u * 0.2, u * 1.45, u * 0.5, 0.18, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + u * 1.5, cy + u * 0.25, u * 0.42, 0, 7); ctx.fill();
    ctx.lineWidth = u * 0.2; ctx.strokeStyle = '#e08a2c'; ctx.lineCap = 'round';
    for (const lx of [-1.0, -0.6, 0.7, 1.1]) { ctx.beginPath(); ctx.moveTo(cx + lx * u, cy - u * 0.4); ctx.lineTo(cx + lx * u + u * 0.25, cy - u * 1.15); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - u * 1.4, cy - u * 0.3); ctx.quadraticCurveTo(cx - u * 2.2, cy - u * 0.2, cx - u * 2.0, cy + u * 0.6); ctx.stroke();
    ctx.strokeStyle = '#3a2412'; ctx.lineWidth = u * 0.09;
    for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(cx + k * u * 0.27, cy + u * 0.22); ctx.lineTo(cx + k * u * 0.27 - u * 0.1, cy - u * 0.5); ctx.stroke(); }
    // ohu
    ctx.fillStyle = PAL.white;
    ctx.beginPath(); ctx.ellipse(cx + u * 2.6, cy + u * 0.75, u * 0.55, u * 0.24, 0.35, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + u * 3.15, cy + u * 1.12, u * 0.2, 0, 7); ctx.fill();
    ctx.restore();
  }
}

// Peshtoq (darvozaxona) fasadi. Ravoq teshigi geometriyada kesiladi; bu yerda atrofidagi bezaklar chiziladi.
function portalCanvas(T, W, H, aw, ah, style, px = 1024, solid = false) {
  const [c, ctx] = meterCanvas(W, H, px);
  const allBlue = style === 'sz';
  ctx.fillStyle = pat(ctx, allBlue ? T.majolica : T.brick, 3); ctx.fillRect(-W / 2, 0, W, H);
  const fb = W * 0.052;
  // tashqi kufiy hoshiya
  ctx.fillStyle = pat(ctx, T.kuficV, fb, fb * 4); ctx.fillRect(-W / 2, 0, fb, H); ctx.fillRect(W / 2 - fb, 0, fb, H);
  ctx.fillStyle = pat(ctx, T.kufic, fb * 4, fb); ctx.fillRect(-W / 2, H - fb, W, fb);
  ctx.fillStyle = PAL.turq; ctx.fillRect(-W / 2 + fb, 0, 0.18, H - fb); ctx.fillRect(W / 2 - fb - 0.18, 0, 0.18, H - fb); ctx.fillRect(-W / 2 + fb, H - fb - 0.18, W - 2 * fb, 0.18);

  const fw = Math.max(0.5, aw * 0.075), sp = aw * 0.1;
  const bx = aw / 2 + fw * 0.55;                 // ravoq ramkasining ichki cheti
  const top = ah + sp;
  // burchaklar (ravoq va ramka orasi)
  const spFill = style === 'ulughbek' ? pat(ctx, T.stars, 3.2) : style === 'sherdor' ? pat(ctx, T.girihNavy, 2.6) : style === 'tillakori' ? pat(ctx, T.girihGold, 2.4) : pat(ctx, T.girih, 2.4);
  ctx.fillStyle = spFill; ctx.fillRect(-bx, 0, bx * 2, top);
  if (style === 'sherdor') tigerAndSun(ctx, aw, ah, sp);
  if (solid) {                                    // ravoq kesilmaydigan tekis panel: ichini ham chizamiz
    archPath(ctx, 0, 0, aw, ah);
    const g = ctx.createLinearGradient(0, 0, 0, ah); g.addColorStop(0, '#4a382a'); g.addColorStop(1, '#15100d');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); archPath(ctx, 0, 0, aw, ah); ctx.clip();
    ctx.globalAlpha = 0.55; ctx.fillStyle = pat(ctx, allBlue ? T.girih : T.girihNavy, 1.8); ctx.fillRect(-aw / 2, ah * 0.52, aw, ah * 0.5); ctx.globalAlpha = 1;
    ctx.restore();
    archPath(ctx, 0, 0, aw * 0.5, ah * 0.5); ctx.fillStyle = '#0f0b09'; ctx.fill(); ctx.strokeStyle = PAL.turq; ctx.lineWidth = aw * 0.03; ctx.stroke();
  }
  // ravoq ramkasi
  ctx.fillStyle = pat(ctx, T.kuficV, fw, fw * 4); ctx.fillRect(-bx - fw, 0, fw, top + fw); ctx.fillRect(bx, 0, fw, top + fw);
  ctx.fillStyle = pat(ctx, T.kufic, fw * 4, fw); ctx.fillRect(-bx - fw, top, 2 * (bx + fw), fw);
  ctx.strokeStyle = PAL.white; ctx.lineWidth = 0.1; ctx.strokeRect(-bx - fw, 0, 2 * (bx + fw), top + fw);
  // ravoq cheti ("arqon" bezak)
  archPath(ctx, 0, 0, aw, ah); ctx.strokeStyle = PAL.turq; ctx.lineWidth = fw * 0.9; ctx.stroke();
  archPath(ctx, 0, 0, aw + fw * 0.9, ah + fw * 0.45); ctx.strokeStyle = PAL.white; ctx.lineWidth = 0.1; ctx.stroke();
  // yozuv tasmasi
  const ib = Math.min(H * 0.07, 2.4), iy = top + fw + 0.25;
  if (iy + ib < H - fb - 0.3) { ctx.fillStyle = pat(ctx, T.kufic, ib * 4, ib); ctx.fillRect(-bx - fw, iy, 2 * (bx + fw), ib); }
  // yuqori maydon
  const ty = iy + ib + 0.3, th = H - fb - 0.4 - ty;
  if (th > 1.2) {
    ctx.fillStyle = pat(ctx, allBlue ? T.girih : T.bannai, 4); ctx.fillRect(-bx - fw, ty, 2 * (bx + fw), th);
    ctx.strokeStyle = PAL.turq; ctx.lineWidth = 0.16; ctx.strokeRect(-bx - fw, ty, 2 * (bx + fw), th);
  }
  // yon ustunlar: ustma-ust naqshli tokchalar
  const px0 = bx + fw + 0.35, pw = W / 2 - fb - 0.5 - px0;
  if (pw > 1.2) {
    const dado = 1.3, ph = Math.max(pw * 1.7, 3), n = Math.max(1, Math.floor((H - fb - 0.5 - dado) / ph)), hh = (H - fb - 0.5 - dado) / n;
    for (const sgn of [-1, 1]) for (let k = 0; k < n; k++) {
      const cx = sgn * (px0 + pw / 2);
      blindNiche(ctx, cx, dado + k * hh + 0.2, pw, hh - 0.4, pat(ctx, k % 2 ? T.girih : T.girihNavy, 2.2));
    }
  }
  // poydevor (marmar)
  ctx.fillStyle = '#b8b2a2'; ctx.fillRect(-W / 2, 0, W, 1.1);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = -W / 2; x < W / 2; x += 1.6) ctx.fillRect(x, 0, 0.05, 1.1);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-W / 2, 1.05, W, 0.08);
  return c;
}

// Ayvon ichki devori (ravoq ortidagi chuqurlik)
function iwanBackCanvas(T, aw, ah, style) {
  const [c, ctx] = meterCanvas(aw, ah, 512);
  ctx.fillStyle = pat(ctx, style === 'sz' ? T.majolica : T.girih, 2.2); ctx.fillRect(-aw / 2, 0, aw, ah);
  ctx.fillStyle = 'rgba(201,170,120,0.35)'; ctx.fillRect(-aw / 2, 0, aw, ah);
  // muqarnas "yarim gumbaz"
  for (let k = 0; k < 7; k++) {
    const f = 1 - k / 8;
    archPath(ctx, 0, ah * 0.5 + k * ah * 0.012, aw * f, ah * 0.5 * (0.55 + 0.45 * f));
    ctx.fillStyle = [PAL.navy, PAL.turqDeep, PAL.cobalt, PAL.ochre][k % 4]; ctx.fill();
    ctx.strokeStyle = PAL.white; ctx.lineWidth = aw * 0.008; ctx.stroke();
  }
  // eshik va panjara
  ctx.fillStyle = pat(ctx, T.kufic, aw * 0.16, aw * 0.04); ctx.fillRect(-aw / 2, ah * 0.5, aw, aw * 0.04);
  archPath(ctx, 0, 0, aw * 0.34, ah * 0.36); ctx.fillStyle = '#15100d'; ctx.fill(); ctx.strokeStyle = PAL.turq; ctx.lineWidth = aw * 0.02; ctx.stroke();
  for (const sgn of [-1, 1]) for (let t = 0; t < 2; t++) blindNiche(ctx, sgn * aw * 0.34, ah * (0.03 + t * 0.24), aw * 0.2, ah * 0.2, pat(ctx, T.girihNavy, 2));
  const g = ctx.createLinearGradient(0, 0, 0, ah); g.addColorStop(0, 'rgba(20,14,10,0.25)'); g.addColorStop(1, 'rgba(10,8,14,0.6)');
  ctx.fillStyle = g; ctx.fillRect(-aw / 2, 0, aw, ah);
  return c;
}

// Ravoqli qator (hujralar) uchun bitta katak
function cellCanvas(T, bw, th, aw, ah, y0, blue = false) {
  const [c, ctx] = meterCanvas(bw, th, 256);
  ctx.fillStyle = pat(ctx, blue ? T.majolica : T.brick, 3); ctx.fillRect(-bw / 2, 0, bw, th);
  const fx = aw / 2 + bw * 0.06, ft = y0 + ah + bw * 0.07;
  ctx.fillStyle = pat(ctx, blue ? T.girih : T.girihNavy, 1.7); ctx.fillRect(-fx, y0, fx * 2, ft - y0);
  ctx.strokeStyle = PAL.turq; ctx.lineWidth = bw * 0.03; ctx.strokeRect(-fx, y0 - 0.05, fx * 2, ft - y0 + 0.05);
  archPath(ctx, 0, y0, aw, ah); ctx.strokeStyle = PAL.white; ctx.lineWidth = bw * 0.035; ctx.stroke();
  ctx.fillStyle = pat(ctx, T.kufic, 1.6, 0.4); ctx.fillRect(-bw / 2, th - 0.42, bw, 0.42);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(-bw / 2, 0, bw * 0.05, th); ctx.fillRect(bw / 2 - bw * 0.05, 0, bw * 0.05, th);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-bw / 2, 0, bw, 0.25);
  return c;
}

// Siyob bozori darvozasi: uch ravoqli ko'k koshinli devor
function gateCanvas(T, W, H, arches) {
  const [c, ctx] = meterCanvas(W, H);
  ctx.fillStyle = pat(ctx, T.girih, 2.6); ctx.fillRect(-W / 2, 0, W, H);
  ctx.fillStyle = 'rgba(20,40,95,0.25)'; ctx.fillRect(-W / 2, 0, W, H);
  for (const a of arches) {
    const fw = a.w * 0.11;
    ctx.fillStyle = pat(ctx, T.majolica, 2.2); ctx.fillRect(a.x - a.w / 2 - fw * 2.2, 0, a.w + fw * 4.4, a.h + fw * 2.4);
    ctx.strokeStyle = PAL.white; ctx.lineWidth = 0.14; ctx.strokeRect(a.x - a.w / 2 - fw * 2.2, -0.2, a.w + fw * 4.4, a.h + fw * 2.4 + 0.2);
    archPath(ctx, a.x, 0, a.w + fw, a.h + fw * 0.5); ctx.strokeStyle = PAL.turqLight; ctx.lineWidth = fw; ctx.stroke();
    archPath(ctx, a.x, 0, a.w + fw * 2.1, a.h + fw * 1.05); ctx.strokeStyle = PAL.white; ctx.lineWidth = 0.1; ctx.stroke();
  }
  ctx.fillStyle = pat(ctx, T.kufic, 4.4, 1.1); ctx.fillRect(-W / 2, H - 1.1, W, 1.1);
  ctx.fillStyle = PAL.navy; ctx.fillRect(-W * 0.2, H - 2.55, W * 0.4, 1.25);
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 0.08; ctx.strokeRect(-W * 0.2, H - 2.55, W * 0.4, 1.25);
  ctx.save(); ctx.translate(0, H - 1.93); ctx.scale(1, -1);
  ctx.fillStyle = PAL.white; ctx.font = '700 0.82px "Trebuchet MS", Verdana, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SIYOB BOZORI', 0, 0);
  ctx.restore();
  ctx.fillStyle = '#b8b2a2'; ctx.fillRect(-W / 2, 0, W, 0.9);
  return c;
}

function nicheCanvas(T) {
  const [c, ctx] = mk(128, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#2a211b'); g.addColorStop(1, '#6b5743');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#3a2717'; ctx.fillRect(40, 130, 48, 126);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(63, 130, 2, 126);
  ctx.globalAlpha = 0.5; ctx.drawImage(T.girih, 0, 0, 256, 128, 34, 60, 60, 44); ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(39,169,181,0.7)'; ctx.lineWidth = 3; ctx.strokeRect(34, 60, 60, 44);
  return c;
}

// ---------- to'plam ----------

export function buildTextures() {
  const T = {};
  T.brick = brickCanvas(11);
  T.bannai = bannaiCanvas(12);
  T.girih = girihCanvas(PAL.cobalt, PAL.turq, PAL.gold);
  T.girihNavy = girihCanvas(PAL.navy, PAL.cobalt, PAL.turqLight);
  T.girihGold = girihCanvas(PAL.navy, PAL.gold, PAL.turq);
  T.stars = starsCanvas(13);
  T.majolica = majolicaCanvas(14);
  T.kufic = kuficCanvas(false);
  T.kuficV = kuficCanvas(true);
  T.domeTile = domeTileCanvas(15);
  T.domeBlue = domeTileCanvas(16, '#2a62b0');
  T.rib = ribTileCanvas();
  T.drum = drumCanvas(17);

  const tx = {
    canvases: T,
    brick: toTexture(T.brick), bannai: toTexture(T.bannai), girih: toTexture(T.girih), girihNavy: toTexture(T.girihNavy),
    majolica: toTexture(T.majolica), kufic: toTexture(T.kufic), domeTile: toTexture(T.domeTile), domeBlue: toTexture(T.domeBlue),
    rib: toTexture(T.rib), drum: toTexture(T.drum),
    paving: toTexture(pavingCanvas(21, '#cdbfa2', '#a3967c', 64)),
    pavingRed: toTexture(pavingCanvas(22, '#b9917a', '#9a7560', 32, '#d3c5aa')),
    marble: toTexture(pavingCanvas(23, '#e4dfd2', '#bdb6a6', 128)),
    roof: toTexture(roofCanvas(24)), strata: toTexture(strataCanvas(25)),
    detail: toTexture(detailCanvas(26), { srgb: false }), glow: toTexture(glowCanvas(), { repeat: false }),
    wallBlock: toTexture(wallBlockCanvas(31)), wallBlockE: toTexture(wallBlockEmissive(32)),
    wallOld: toTexture(wallOldCanvas(33)), wallOldE: toTexture(wallOldEmissive(34)),
    niche: toTexture(nicheCanvas(T)),
    roads: {},
  };
  tx.wallBlockE.repeat.set(0.25, 0.25);
  tx.wallOldE.repeat.set(0.25, 1);
  for (let l = 1; l <= 6; l++) tx.roads['asphalt' + l] = toTexture(roadCanvas('asphalt', l, 40 + l));
  for (const k of ['street', 'service', 'ped', 'foot', 'steps', 'track']) tx.roads[k] = toTexture(roadCanvas(k, 0, 50 + k.length));

  tx.portal = (W, H, aw, ah, style, px = 1024, solid = false) => toTexture(portalCanvas(T, W, H, aw, ah, style, px, solid), { repeat: false });
  tx.gate = (W, H, arches) => toTexture(gateCanvas(T, W, H, arches), { repeat: false });
  tx.iwanBack = (aw, ah, style) => toTexture(iwanBackCanvas(T, aw, ah, style), { repeat: false });
  tx.cell = (bw, th, aw, ah, y0, blue) => toTexture(cellCanvas(T, bw, th, aw, ah, y0, blue));
  return tx;
}
