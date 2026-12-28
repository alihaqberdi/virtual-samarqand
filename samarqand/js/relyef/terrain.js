// js/terrain.js ning relyefli o'rinbosari. Sahifa importmap bilan almashtiradi (almash.json), asl fayl o'zgarmaydi: u `?asl=1` bilan chaqiriladi.
// heightAt ni ishlatadigan hamma modul (o'yinniki ham) shu yerdan haqiqiy balandlikni oladi, hech biriga o'zgartirish kerak emas.
import * as THREE from 'three';
import { BOUNDS, WIDTH, DEPTH, MeshBuilder, fbm, rng, pointInRing, ringBounds } from '../util.js';
import { toTexture } from '../textures.js';
import * as ASL from '../terrain.js?asl=1';
import { balandlik, qoplamaQur, yerToriBolib, bolib, birdan } from './relyef.js';
import { dalaBoyaBolib, dalaOt, birYol } from './dala.js';
import { royxatBolib } from './poydevor.js';
import './manba.js';                                                    // balandlik ma'lumotining majburiy muallif yozuvi

export { balandlik, qiyalik, qoplama, gadir } from './relyef.js';       // mashina fizikasi (oyin/js/yer.js) shu nomlar bor-yo'qligidan relyef yoqilganini biladi: relyefsiz sahifa relyef.bin ni yuklamaydi
export let heightAt = balandlik;
export const eskiBalandlik = ASL.heightAt;
// f ishlayotganda heightAt o'rniga h turadi.
export function yerBilan(h, f) { heightAt = h; try { return f(); } finally { heightAt = balandlik; } }
// Eski tepaliklar bilan (daraxtlar ro'yxati eski balandlikka bog'langan: city.js).
export const eskiYerda = f => yerBilan(ASL.heightAt, f);
// Butunlay tekis yerda (yo'l shakli tekis yerda quriladi, keyin yotqiziladi: yol.js).
export const tekisYerda = f => yerBilan(() => 0, f);

// Yo'l yonidagi ariq (OSM: drain) yer rasmida ko'k chiziq bo'lib chiziladi, ko'pini yo'l va yo'lka yopadi, ochiq qolgan parchasi esa yerga to'kilgan bo'yoqqa o'xshardi.
// Shuning uchun yo'l chetidan ARIQ.yol gacha bo'lgan qismi va qisqa parchalari chizilmaydi; ochiq joydagi uzun ariqlar qoladi.
export const ARIQ = { yol: 7, qisqa: 20, oldin: 0, keyin: 0 };           // m
function ariqlar(city) {
  const yollar = city.roads.filter(r => r.cls <= 4 && !(r.fl & 2)).map(r => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of r.pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } const m = r.width / 2 + ARIQ.yol; return { r, m, q: [x0 - m, y0 - m, x1 + m, y1 + m] }; });
  const yoldami = (x, y) => yollar.some(({ r, m, q }) => x > q[0] && y > q[1] && x < q[2] && y < q[3] && r.pts.some((b, i) => { if (!i) return false; const a = r.pts[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < m; }));
  const out = []; ARIQ.oldin = city.waterways.length;
  for (const w of city.waterways) {
    if (w.kind !== 'drain') { out.push(w); continue; }
    let bolak = [], L = 0; const tugat = () => { if (L >= ARIQ.qisqa) out.push({ ...w, pts: bolak }); bolak = []; L = 0; };
    w.pts.forEach((b, i) => {
      if (!i) { if (!yoldami(b[0], b[1])) bolak.push(b); return; }
      const a = w.pts[i - 1], U = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(U / 3));
      for (let k = 1; k <= n; k++) { const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; if (yoldami(p[0], p[1])) { tugat(); continue; } if (bolak.length) L += U / n; bolak.push(p); }
    });
    tugat();
  }
  ARIQ.keyin = out.length;
  return out;
}

// Yer rasmi: ../terrain.js dagi paintGround ning nusxasi, bitta farqi bor: ish kichik bo'laklarga bo'lingan (`yield`). Chizish va tasodifiy sonlar tartibi aslidagidek, rasm piksel-piksel bir xil.
const FILL = {
  sand: '#c6b48e', ruins: '#bfae8b', cemetery: '#aa9a7c', scrub: '#8f956b', grass: '#7f9a5c', orchard: '#789557',
  park: '#6f9152', wood: '#5a7e48', pitch: '#6da258', market: '#a9a297', plaza: '#c2b299', water: '#4f8f9c',
};
const ORDER = ['sand', 'ruins', 'cemetery', 'scrub', 'grass', 'orchard', 'park', 'wood', 'pitch', 'market', 'plaza', 'water'];

function* yerRasmi(city, sites, lamps) {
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
    if ((i & 15) === 15) yield;
  }

  // tepaliklar: quruq tuproq tusi. Tepalik yo'q joyda (h = 0) piksel butunlay shaffof, rangi hisoblanmaydi: aslida ham ko'rinmaydi
  {
    const hw = PX >> 3, hh = Math.ceil(PH / 8), hc = document.createElement('canvas'); hc.width = hw; hc.height = hh;
    const hx = hc.getContext('2d'), img = hx.createImageData(hw, hh), q = img.data;
    const qator = j => {
      const y = BOUNDS.maxY - (j + 0.5) * 8 / s;
      for (let i = 0; i < hw; i++) {
        const x = BOUNDS.minX + (i + 0.5) * 8 / s, h = ASL.heightAt(x, y); if (!(h > 0)) continue;
        const k = (j * hw + i) * 4, n = fbm(x * 0.02, y * 0.02, 3);
        q[k] = 172 + n * 34; q[k + 1] = 146 + n * 30; q[k + 2] = 108 + n * 24; q[k + 3] = Math.min(1, h / 7) * 215;
      }
    };
    for (let j = 0; j < hh; j++) { qator(j); if ((j & 3) === 3) yield; }
    hx.putImageData(img, 0, 0);
    ctx.drawImage(hc, 0, 0, PX, PH); yield;
  }

  for (const kind of ORDER) for (const a of city.areas) {
    if (a.kind !== kind) continue;
    ctx.beginPath(); trace(a.pts); for (const h of a.holes) if (h.length > 2) trace(h);
    ctx.fillStyle = FILL[kind]; ctx.fill('evenodd');
    if (kind === 'water') { ctx.strokeStyle = 'rgba(214,226,220,0.8)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    if (kind === 'pitch') { ctx.strokeStyle = 'rgba(240,240,230,0.7)'; ctx.lineWidth = 1; ctx.stroke(); }
    yield;
  }
  // yashil maydonlar ichidagi dog'lar, qabristondagi qabr toshlari
  for (const a of city.areas) {
    const green = a.kind === 'park' || a.kind === 'wood' || a.kind === 'grass' || a.kind === 'orchard';
    if (!green && a.kind !== 'cemetery') continue;
    const bb = ringBounds(a.pts), n = green ? Math.min(500, a.area / 45) : Math.min(9000, a.area / 20);
    for (let i = 0; i < n; i++) {
      if ((i & 31) === 31) yield;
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
    yield;
  }

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  function* stroke(cls, style, extra) {
    let n = 0;
    for (const rd of city.roads) {
      if (rd.cls !== cls || (rd.fl & 2)) continue;
      ctx.strokeStyle = style; ctx.lineWidth = Math.max(0.9, (rd.width + extra) * s);
      ctx.beginPath(); ctx.moveTo(X(rd.pts[0][0]), Y(rd.pts[0][1]));
      for (let i = 1; i < rd.pts.length; i++) ctx.lineTo(X(rd.pts[i][0]), Y(rd.pts[i][1]));
      ctx.stroke(); if ((++n & 15) === 0) yield;
    }
    yield;
  }
  for (const w of city.waterways) {
    ctx.strokeStyle = w.kind === 'drain' ? 'rgba(86,140,150,0.7)' : '#5593a0'; ctx.lineWidth = (w.kind === 'drain' ? 1.6 : 3.4) * s;
    ctx.beginPath(); ctx.moveTo(X(w.pts[0][0]), Y(w.pts[0][1])); for (let i = 1; i < w.pts.length; i++) ctx.lineTo(X(w.pts[i][0]), Y(w.pts[i][1])); ctx.stroke();
  }
  for (const [cls, rang, qosh] of [[3, 'rgba(110,98,82,0.35)', 2.6], [4, 'rgba(110,98,82,0.25)', 1.6], [0, '#aaa398', 6], [1, '#aaa398', 5.5], [2, '#ada698', 4.5], [5, '#b8ab92', 2.2], [8, '#a39071', 0], [6, '#c0b298', 0.3], [7, '#bdaf96', 0],
    [4, '#8a8274', 0], [3, '#77716a', 0], [5, '#cfc0a2', 0], [2, '#4f4e50', 0], [1, '#4c4b4d', 0], [0, '#4a494b', 0]]) yield* stroke(cls, rang, qosh);

  // binolar ostidagi soya
  const soya = yield* birYol(city.buildings, X, Y);
  ctx.fillStyle = 'rgba(52,42,32,0.3)'; ctx.fill(soya);
  yield; ctx.strokeStyle = 'rgba(40,32,24,0.2)'; ctx.lineWidth = 3.4 * s; ctx.stroke(soya); yield;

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
  const R = [18, 13, 10, 44], A = [0.8, 0.75, 0.45, 0.6]; let nl = 0;
  for (const l of lamps) {
    const rad = R[l.k] * es, x = (l.x - BOUNDS.minX) * es, y = (BOUNDS.maxY - l.y) * es;
    ex.globalAlpha = A[l.k]; ex.drawImage(sp, x - rad, y - rad, rad * 2, rad * 2); if ((++nl & 63) === 0) yield;
  }
  const emissive = toTexture(ec, { repeat: false });
  return { map, emissive };
}

const dala = new URLSearchParams(location.search).get('dala') !== '0';                     // &dala=0: solishtirish uchun
export const RASM = { ms: 0, qism: [] };                                                    // qism: [nomi, sahifa ochilgandan beri ms]
function* rasmQatorlab(city, sites, lamps) {
  const belgi = nom => RASM.qism.push([nom, Math.round(performance.now())]); belgi('boshlandi');
  qoplamaQur(city, sites, city.holat || null); belgi('qoplama'); yield;                     // shahar ma'lumoti birinchi marta shu yerda qo'lga tushadi: qoplama() shundan keyin tayyor
  const suv = ariqlar(city); belgi('ariq'); yield;
  const yer = yield* yerRasmi({ ...city, waterways: suv }, sites, lamps); belgi('rasm');
  if (dala) yield* dalaBoyaBolib(yer.map.image, city, sites);                               // bo'sh yerga yovvoyi o't va so'qmoq (rekonstruksiya)
  belgi('dala'); return yer;
}
// paintGround(...): hammasi birdan (eski chaqiruvlar uchun). await paintGround.bol(...): xuddi shu rasm, lekin sahifa qotmaydi.
// Chaqiradigan kod ikkalasi bilan ham ishlaydi: const ground = await (paintGround.bol || paintGround)(city, sites, lamps);
export function paintGround(city, sites, lamps) { return birdan(rasmQatorlab(city, sites, lamps)); }
paintGround.bol = (city, sites, lamps) => bolib((function* () { const yer = yield* rasmQatorlab(city, sites, lamps); yield* royxatBolib(city, sites); RASM.qism.push(['poydevor', Math.round(performance.now())]); TOR = yield* yerToriBolib(YER.xato, YER.bolak); RASM.qism.push(['tor', Math.round(performance.now())]); return yer; })());      // poydevorlar ro'yxati va yer to'ri ham: buildTerrain va binolar bosqichi ularni tayyor oladi

export const YER = { xato: 0.03, bolak: 4, uchburchak: 0, ms: 0 };       // xato: yer to'rining aniqligi (m). Yo'l qoplamasi yerdan 0,14 m baland: xato undan ancha kichik bo'lishi shart

let TOR = null;                                                                              // yer to'ri: paintGround.bol oldindan bo'lib-bo'lib quradi, buildTerrain tayyorini oladi
// Yer materiali: ../terrain.js dagidek (eski 300 x 256 to'r qurilmaydi: u baribir tashlanardi)
function yerMat(ground, tx, env) {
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
  env.groundMat = mat; return mat;
}

export function buildTerrain(ground, tx, env) {
  const t0 = performance.now(), guruh = new THREE.Group(), mat = yerMat(ground, tx, env), T = TOR || birdan(yerToriBolib(YER.xato, YER.bolak)); TOR = null;
  for (const g of T.bolaklar) { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.name = 'relyef-yer'; guruh.add(m); }
  // maket asosining yon devorlari: tepasi yangi yer chetida
  const mb = new MeshBuilder(), past = -70;
  const yon = (ax, ay, bx, by) => {
    const n = 256, L = Math.hypot(bx - ax, by - ay);
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, x0 = ax + (bx - ax) * a, y0 = ay + (by - ay) * a, x1 = ax + (bx - ax) * b, y1 = ay + (by - ay) * b;
      mb.quad4(x0, past, -y0, x1, past, -y1, x1, balandlik(x1, y1), -y1, x0, balandlik(x0, y0), -y0, L * a / 90, 0, L * b / 90, 0, L * b / 90, 1, L * a / 90, 1, 1, 1, 1);
    }
  };
  const B = BOUNDS; yon(B.minX, B.minY, B.maxX, B.minY); yon(B.maxX, B.minY, B.maxX, B.maxY); yon(B.maxX, B.maxY, B.minX, B.maxY); yon(B.minX, B.maxY, B.minX, B.minY);
  const g = mb.build(); g.deleteAttribute('color'); const taxta = new THREE.Mesh(g, env.reg(new THREE.MeshStandardMaterial({ map: tx.strata, roughness: 1 }))); taxta.receiveShadow = true; guruh.add(taxta); guruh.children.unshift(guruh.children.pop());      // tartibi avvalgidek: birinchisi taxta
  if (dala) guruh.add(dalaOt(env));
  YER.uchburchak = T.uchburchak; YER.mayda = T.mayda; YER.ms = Math.round(performance.now() - t0);
  return guruh;
}
