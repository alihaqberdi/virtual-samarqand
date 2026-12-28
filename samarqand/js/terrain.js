// Relyef (Afrosiyob tepaliklari), yer teksturasi va "maket" asosi.
import * as THREE from 'three';
import { BOUNDS, WIDTH, DEPTH, smoothstep, fbm, rng, pointInRing, ringBounds, MeshBuilder } from './util.js';
import { toTexture } from './textures.js';

// [markaz x, y, radius x, y, balandlik, yonbag'ir yumshoqligi]
const HILLS = [
  [1250, 1330, 760, 540, 17, 0.5],
  [900, 1060, 330, 260, 15, 0.55],
  [1062, 885, 120, 112, 16, 0.55],
  [664, 957, 52, 40, 8, 0.6],
];

export function heightAt(x, y) {
  let s = 0;
  for (let k = 0; k < HILLS.length; k++) {
    const e = HILLS[k], dx = (x - e[0]) / e[2], dy = (y - e[1]) / e[3], r2 = dx * dx + dy * dy;
    if (r2 < 1) { const v = e[4] * smoothstep(0, e[5], 1 - Math.sqrt(r2)); s += v * v * v * v; }
  }
  if (s === 0) return 0;
  let h = Math.sqrt(Math.sqrt(s));
  h += (fbm(x * 0.011, y * 0.011, 3) - 0.47) * 3.2 * Math.min(1, h / 7);
  return Math.max(0, h);
}

const FILL = {
  sand: '#c6b48e', ruins: '#bfae8b', cemetery: '#aa9a7c', scrub: '#8f956b', grass: '#7f9a5c', orchard: '#789557',
  park: '#6f9152', wood: '#5a7e48', pitch: '#6da258', market: '#a9a297', plaza: '#c2b299', water: '#4f8f9c',
};
const ORDER = ['sand', 'ruins', 'cemetery', 'scrub', 'grass', 'orchard', 'park', 'wood', 'pitch', 'market', 'plaza', 'water'];

export function paintGround(city, sites, lamps) {
  const PX = 4096, s = PX / WIDTH, PH = Math.round(DEPTH * s);
  const c = document.createElement('canvas'); c.width = PX; c.height = PH;
  const ctx = c.getContext('2d');
  const X = x => (x - BOUNDS.minX) * s, Y = y => (BOUNDS.maxY - y) * s;
  const r = rng(101);
  const trace = pts => { ctx.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i][0]), Y(pts[i][1])); ctx.closePath(); };

  ctx.fillStyle = '#b5a486'; ctx.fillRect(0, 0, PX, PH);
  for (let i = 0; i < 1500; i++) {
    const x = r() * PX, y = r() * PH, rad = 15 + r() * r() * 150;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const col = r() < 0.5 ? '206,191,160' : '150,132,104';
    g.addColorStop(0, `rgba(${col},${0.1 + r() * 0.14})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // tepaliklar: quruq tuproq tusi
  {
    const hw = PX >> 3, hh = Math.ceil(PH / 8), hc = document.createElement('canvas'); hc.width = hw; hc.height = hh;
    const hx = hc.getContext('2d'), img = hx.createImageData(hw, hh);
    for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
      const x = BOUNDS.minX + (i + 0.5) * 8 / s, y = BOUNDS.maxY - (j + 0.5) * 8 / s, h = heightAt(x, y), k = (j * hw + i) * 4;
      const n = fbm(x * 0.02, y * 0.02, 3);
      img.data[k] = 172 + n * 34; img.data[k + 1] = 146 + n * 30; img.data[k + 2] = 108 + n * 24; img.data[k + 3] = Math.min(1, h / 7) * 215;
    }
    hx.putImageData(img, 0, 0);
    ctx.drawImage(hc, 0, 0, PX, PH);
  }

  for (const kind of ORDER) for (const a of city.areas) {
    if (a.kind !== kind) continue;
    ctx.beginPath(); trace(a.pts); for (const h of a.holes) if (h.length > 2) trace(h);
    ctx.fillStyle = FILL[kind]; ctx.fill('evenodd');
    if (kind === 'water') { ctx.strokeStyle = 'rgba(214,226,220,0.8)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    if (kind === 'pitch') { ctx.strokeStyle = 'rgba(240,240,230,0.7)'; ctx.lineWidth = 1; ctx.stroke(); }
  }
  // yashil maydonlar ichidagi dog'lar, qabristondagi qabr toshlari
  for (const a of city.areas) {
    const green = a.kind === 'park' || a.kind === 'wood' || a.kind === 'grass' || a.kind === 'orchard';
    if (!green && a.kind !== 'cemetery') continue;
    const bb = ringBounds(a.pts), n = green ? Math.min(500, a.area / 45) : Math.min(9000, a.area / 20);
    for (let i = 0; i < n; i++) {
      const x = bb[0] + r() * (bb[2] - bb[0]), y = bb[1] + r() * (bb[3] - bb[1]);
      if (!pointInRing(x, y, a.pts)) continue;
      if (green) {
        ctx.fillStyle = r() < 0.6 ? `rgba(44,84,40,${0.12 + r() * 0.16})` : `rgba(160,186,104,${0.1 + r() * 0.14})`;
        ctx.beginPath(); ctx.ellipse(X(x), Y(y), (2 + r() * 5) * s, (2 + r() * 4) * s, r() * 3, 0, 7); ctx.fill();
      } else {
        const v = 190 + r() * 50 | 0; ctx.fillStyle = `rgba(${v},${v - 6},${v - 22},0.85)`;
        ctx.fillRect(X(x), Y(y), 1.1 + r() * 1.2, 0.9 + r() * 0.8);
      }
    }
  }

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const stroke = (cls, style, extra) => {
    ctx.strokeStyle = style;
    for (const rd of city.roads) {
      if (rd.cls !== cls || (rd.fl & 2)) continue;
      ctx.lineWidth = Math.max(0.9, (rd.width + extra) * s);
      ctx.beginPath(); ctx.moveTo(X(rd.pts[0][0]), Y(rd.pts[0][1]));
      for (let i = 1; i < rd.pts.length; i++) ctx.lineTo(X(rd.pts[i][0]), Y(rd.pts[i][1]));
      ctx.stroke();
    }
  };
  for (const w of city.waterways) {
    ctx.strokeStyle = w.kind === 'drain' ? 'rgba(86,140,150,0.7)' : '#5593a0'; ctx.lineWidth = (w.kind === 'drain' ? 1.6 : 3.4) * s;
    ctx.beginPath(); ctx.moveTo(X(w.pts[0][0]), Y(w.pts[0][1])); for (let i = 1; i < w.pts.length; i++) ctx.lineTo(X(w.pts[i][0]), Y(w.pts[i][1])); ctx.stroke();
  }
  stroke(3, 'rgba(110,98,82,0.35)', 2.6); stroke(4, 'rgba(110,98,82,0.25)', 1.6);
  stroke(0, '#aaa398', 6); stroke(1, '#aaa398', 5.5); stroke(2, '#ada698', 4.5); stroke(5, '#b8ab92', 2.2);
  stroke(8, '#a39071', 0); stroke(6, '#c0b298', 0.3); stroke(7, '#bdaf96', 0);
  stroke(4, '#8a8274', 0); stroke(3, '#77716a', 0); stroke(5, '#cfc0a2', 0);
  stroke(2, '#4f4e50', 0); stroke(1, '#4c4b4d', 0); stroke(0, '#4a494b', 0);

  // binolar ostidagi soya
  ctx.beginPath(); for (const b of city.buildings) trace(b.pts);
  ctx.fillStyle = 'rgba(52,42,32,0.3)'; ctx.fill();
  ctx.strokeStyle = 'rgba(40,32,24,0.2)'; ctx.lineWidth = 3.4 * s; ctx.stroke();

  for (const p of sites.pavings) {
    const f = p.frame, hw = p.w / 2, hd = p.d / 2;
    ctx.beginPath(); trace([f.toMap(-hw, -hd), f.toMap(hw, -hd), f.toMap(hw, hd), f.toMap(-hw, hd)]);
    ctx.fillStyle = p.color; ctx.fill();
  }

  const map = toTexture(c, { repeat: false }); map.anisotropy = 16;

  // tungi yoritish: chiroqlar ostidagi iliq dog'lar
  const EPX = 2048, es = EPX / WIDTH, ec = document.createElement('canvas'); ec.width = EPX; ec.height = Math.round(DEPTH * es);
  const ex = ec.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, ec.width, ec.height);
  const sp = document.createElement('canvas'); sp.width = sp.height = 64;
  const sx = sp.getContext('2d'), sg = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
  sg.addColorStop(0, 'rgba(255,198,124,1)'); sg.addColorStop(0.35, 'rgba(255,180,100,0.5)'); sg.addColorStop(1, 'rgba(255,160,80,0)');
  sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
  ex.globalCompositeOperation = 'lighter';
  const R = [18, 13, 10, 44], A = [0.8, 0.75, 0.45, 0.6];
  for (const l of lamps) {
    const rad = R[l.k] * es, x = (l.x - BOUNDS.minX) * es, y = (BOUNDS.maxY - l.y) * es;
    ex.globalAlpha = A[l.k]; ex.drawImage(sp, x - rad, y - rad, rad * 2, rad * 2);
  }
  const emissive = toTexture(ec, { repeat: false });
  return { map, emissive };
}

export function buildTerrain(ground, tx, env) {
  const group = new THREE.Group();
  const nx = 300, ny = 256, row = nx + 1;
  const pos = new Float32Array(row * (ny + 1) * 3), uv = new Float32Array(row * (ny + 1) * 2);
  let k = 0, q = 0;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = BOUNDS.minX + WIDTH * i / nx, y = BOUNDS.minY + DEPTH * j / ny;
    pos[k++] = x; pos[k++] = heightAt(x, y); pos[k++] = -y;
    uv[q++] = i / nx; uv[q++] = j / ny;
  }
  const idx = new Uint32Array(nx * ny * 6); let t = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * row + i, b = a + 1, c = a + row + 1, d = a + row;
    idx[t++] = a; idx[t++] = b; idx[t++] = c; idx[t++] = a; idx[t++] = c; idx[t++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ map: ground.map, roughness: 1, metalness: 0, emissiveMap: ground.emissive, emissive: 0xffffff, emissiveIntensity: 0 });
  const ru = (WIDTH / 13).toFixed(1), rv = (DEPTH / 13).toFixed(1), ru2 = (WIDTH / 97).toFixed(1), rv2 = (DEPTH / 97).toFixed(1);
  env.reg(mat, 'ground', shader => {
    shader.uniforms.tDetail = { value: tx.detail };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tDetail;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float gd1 = texture2D(tDetail, vMapUv * vec2(${ru}, ${rv})).r;
        float gd2 = texture2D(tDetail, vMapUv * vec2(${ru2}, ${rv2})).r;
        diffuseColor.rgb *= clamp(1.0 + (gd1 - 0.5) * 1.5 + (gd2 - 0.5) * 1.5, 0.6, 1.4);`);
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  group.add(mesh);
  env.groundMat = mat;

  // maket asosi (yon devorlari)
  const mb = new MeshBuilder(), bottom = -70, step = 20;
  const side = (ax, ay, bx, by) => {
    const L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L / step);
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const x0 = ax + (bx - ax) * t0, y0 = ay + (by - ay) * t0, x1 = ax + (bx - ax) * t1, y1 = ay + (by - ay) * t1;
      const h0 = heightAt(x0, y0), h1 = heightAt(x1, y1);
      mb.quad4(x0, bottom, -y0, x1, bottom, -y1, x1, h1, -y1, x0, h0, -y0, L * t0 / 90, 0, L * t1 / 90, 0, L * t1 / 90, 1, L * t0 / 90, 1, 1, 1, 1);
    }
  };
  side(BOUNDS.minX, BOUNDS.minY, BOUNDS.maxX, BOUNDS.minY);
  side(BOUNDS.maxX, BOUNDS.minY, BOUNDS.maxX, BOUNDS.maxY);
  side(BOUNDS.maxX, BOUNDS.maxY, BOUNDS.minX, BOUNDS.maxY);
  side(BOUNDS.minX, BOUNDS.maxY, BOUNDS.minX, BOUNDS.minY);
  const sg = mb.build(); sg.deleteAttribute('color');
  const slab = new THREE.Mesh(sg, env.reg(new THREE.MeshStandardMaterial({ map: tx.strata, roughness: 1 })));
  slab.receiveShadow = true;
  group.add(slab);
  return group;
}
