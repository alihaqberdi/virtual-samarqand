// Uylarning pastki qavati, sifat 3. Devorlar faqat tekstura edi: haydovchi yonidan o'tganda ko'cha bo'sh ko'rinardi.
// Mahallada: bo'yalgan darvoza va eshik (teksturadagi jigarrang eshikning o'rnida), devor bo'ylab sariq gaz quvuri. Katta ko'chada: vitrina, bo'yalgan
// peshtoq (yozuvsiz: soxta do'kon nomi yozilmaydi), soyabon. Ko'p qavatli uyda konditsioner va kirish joyi.
// Bino joyi va balandligi city.js (buildBuildings) bilan bir xil hisoblanadi. Devordan chiqib turgani: 1,3 m dan pastda ko'pi bilan 12 sm, ya'ni
// mashina devorga tekkanda to'xtaydi va ichiga kirib qolmaydi. Soyabon 2,2 m dan baland (mashina tomi 1,4-1,9 m), tagidan o'tadi.
import * as THREE from 'three';
import { inBounds, rng, clamp, lin, pointInRing } from '../util.js';
import { heightAt } from '../terrain.js';
import { Shakl, Yaqin } from './nusxa.js';

const DARVOZA_RANG = ['#2f6b4f', '#2c5c8a', '#2a8a8f', '#6b3f26', '#7d8280', '#7a2f2b', '#c9c1ab', '#3f5f3c', '#41719a'].map(h => lin(h));
const PESHTOQ_RANG = ['#a83a32', '#2e7d4f', '#2d5fa3', '#c9742b', '#c9b68c', '#2a9a9c', '#7b7f86', '#8c3b57'].map(h => lin(h));
const B = (k = 1) => [k, k, k, 2];                    // bo'yaladigan joy

// ---------- balandlik: city.js bilan bir xil tartibda (tasodifiy sonlar ham o'sha urug'dan) ----------
export function binolar(city, sites) {
  const market = city.areas.filter(a => a.kind === 'market'), out = []; let idx = 0;
  for (const b of city.buildings) {
    idx++;
    const { cx, cy, obb: o, pts } = b;
    if (!inBounds(cx, cy, 3) || sites.zoneHit(cx, cy) || pts.some(p => !inBounds(p[0], p[1], 0.5))) continue;
    const r = rng(idx * 7919 + 13), short = Math.min(o.w, o.d), inMarket = market.some(m => pointInRing(cx, cy, m.pts)), sacred = b.t === 4 || b.t === 5;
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
    let hmin = Infinity, hmax = -Infinity; for (const p of pts) { const h = heightAt(p[0], p[1]); if (h < hmin) hmin = h; if (h > hmax) hmax = h; }
    out.push({ b, idx, H, old, sacred, inMarket, yer: hmin + (hmax - hmin) * 0.25, qavat: old ? (H > 5.5 ? 2 : 1) : Math.max(1, Math.round(H / 3.1)) });
  }
  return out;
}

// ---------- shakllar. Mahalliy o'qlar: +X devor bo'ylab, +Y tepaga, +Z devordan ko'chaga; boshi devorning yer bilan tutashgan joyida ----------
function darvoza() {          // ikki tavaqali temir darvoza, 2,8 x 2,35 m
  const g = lin('#b9b2a4'), t = lin('#4a4440'), s = new Shakl();
  for (const k of [-1, 1]) {
    s.quti(k * 1.47, 1.28, 0.06, 0.17, 2.56, 0.12, g);
    s.quti(k * 0.69, 1.22, 0.05, 1.34, 2.24, 0.05, B(0.86));
    s.quti(k * 0.69, 0.52, 0.085, 1.08, 0.62, 0.025, B(1)).quti(k * 0.69, 1.86, 0.085, 1.08, 0.66, 0.025, B(1));
    s.nay([k * 0.69, 1.19, 0.075], [k * 0.69, 1.19, 0.105], 0.27, 0.22, 4, B(1.25), true);                    // o'rtadagi to'rt qirrali gul
    s.quti(k * 0.09, 1.2, 0.105, 0.035, 0.26, 0.03, t);
  }
  s.quti(0, 2.52, 0.065, 3.1, 0.2, 0.13, g).quti(0, 0.05, 0.05, 2.75, 0.1, 0.04, t);
  s.yuz([-1.62, 2.58, 0.62], [1.62, 2.58, 0.62], [1.62, 2.72, 0.02], [-1.62, 2.72, 0.02], B(0.7)).yuz([1.62, 2.55, 0.62], [-1.62, 2.55, 0.62], [-1.62, 2.69, 0.02], [1.62, 2.69, 0.02], B(0.35));   // tunuka soyabon
  return s.quti(0, 2.565, 0.62, 3.24, 0.045, 0.02, B(0.8)).qur();
}
function eshik() {            // bir tavaqali eshik, 1,1 x 2,1 m
  const g = lin('#b9b2a4'), t = lin('#4a4440'), s = new Shakl();
  for (const k of [-1, 1]) s.quti(k * 0.7, 1.24, 0.06, 0.13, 2.48, 0.12, g);
  s.quti(0, 2.44, 0.065, 1.53, 0.13, 0.13, g).quti(0, 1.2, 0.045, 1.27, 2.36, 0.05, B(0.9)).quti(0, 0.62, 0.08, 0.86, 0.8, 0.025, B(1.05)).quti(0, 1.76, 0.08, 0.86, 0.84, 0.025, B(1.05)).quti(0.5, 1.12, 0.1, 0.035, 0.2, 0.03, t);
  return s.yuz([-0.85, 2.58, 0.55], [0.85, 2.58, 0.55], [0.85, 2.7, 0.02], [-0.85, 2.7, 0.02], B(0.7)).yuz([0.85, 2.55, 0.55], [-0.85, 2.55, 0.55], [-0.85, 2.67, 0.02], [0.85, 2.67, 0.02], B(0.35)).qur();
}
const SARIQ = lin('#d9a81e');
const quvur = () => new Shakl().nay([-0.5, 0, 0.11], [0.5, 0, 0.11], 0.036, 0.036, 6, SARIQ, true).nay([-0.499, 0, 0.11], [-0.5, 0, 0.11], 0.036, 0.036, 6, SARIQ, true).qur();           // uzunligi masshtab bilan (X), ikki uchi yopiq
const tushish = () => new Shakl().nay([0, 0, 0.11], [0, 1, 0.11], 0.03, 0.03, 6, SARIQ).qur();                 // quvurning yerga tushishi (Y masshtab bilan)
const hisoblagich = () => new Shakl().quti(0.0, 1.35, 0.1, 0.34, 0.42, 0.17, lin('#c7c9c4')).quti(0.0, 1.42, 0.19, 0.16, 0.12, 0.012, lin('#2b3034')).qur();

const OYNA = [0.030, 0.042, 0.052, 0], ROM = lin('#30343a'), TOSH = lin('#8b857b');
function vitrina(tur) {       // bitta oraliq: 3,2 m eni, 3,1 m bo'yi. tur 0: vitrina, 1: eshikli, 2: tushirilgan temir parda
  const s = new Shakl();
  s.quti(0, 0.15, 0.05, 3.06, 0.30, 0.1, TOSH);
  if (tur === 2) {
    for (let k = 0; k < 11; k++) { const y = 0.32 + k * 0.195; s.yuz([-1.4, y, 0.075], [1.4, y, 0.075], [1.4, y + 0.15, 0.045], [-1.4, y + 0.15, 0.045], B(0.75)).yuz([-1.4, y + 0.15, 0.045], [1.4, y + 0.15, 0.045], [1.4, y + 0.195, 0.075], [-1.4, y + 0.195, 0.075], B(0.4)); }
  } else {
    s.yuz([-1.42, 0.3, 0.035], [1.42, 0.3, 0.035], [1.42, 2.46, 0.035], [-1.42, 2.46, 0.035], OYNA);
    const r = rng(91 + tur), ichi = ['#c23b30', '#d9a63a', '#e9e3d4', '#3f7f4d', '#3a6ea8', '#b9764a', '#d8d2c4', '#8a3a58'].map(h => lin(h));      // oyna ortidagi mollar: rangli bo'laklar
    for (let k = 0; k < 26; k++) {
      const x = -1.3 + r() * 2.6, y = 0.36 + Math.floor(r() * 3) * 0.44, a = 0.09 + r() * 0.17, h = 0.12 + r() * 0.26, c = ichi[r() * ichi.length | 0], m = 0.10 + r() * 0.24; if (tur === 1 && Math.abs(x) < 0.7) continue;
      s.yuz([x - a / 2, y, 0.04], [x + a / 2, y, 0.04], [x + a / 2, y + h, 0.04], [x - a / 2, y + h, 0.04], [c[0] * m, c[1] * m, c[2] * m, 0.12]);
    }
    for (const y of [0.78, 1.22]) s.quti(0, y, 0.042, 2.8, 0.02, 0.012, [0.05, 0.048, 0.045]);
    s.quti(0, 2.06, 0.07, 2.84, 0.05, 0.07, ROM);
    if (tur === 1) { for (const x of [-0.56, 0.56]) s.quti(x, 1.36, 0.075, 0.08, 2.2, 0.08, ROM); s.yuz([-0.52, 0.12, 0.09], [0.52, 0.12, 0.09], [0.52, 2.03, 0.09], [-0.52, 2.03, 0.09], [0.055, 0.075, 0.088, 0.02]).quti(0.4, 1.1, 0.12, 0.035, 0.42, 0.035, lin('#c9cbc8')).quti(0, 0.17, 0.095, 1.04, 0.22, 0.02, ROM); }
    else s.quti(0, 1.36, 0.07, 0.06, 2.2, 0.07, ROM);
  }
  for (const k of [-1, 1]) s.quti(k * 1.47, 1.38, 0.06, 0.12, 2.3, 0.12, ROM);
  s.quti(0, 2.8, 0.11, 3.14, 0.5, 0.2, B(1)).quti(0, 3.07, 0.12, 3.2, 0.05, 0.26, lin('#d9d5ca')).quti(0, 2.53, 0.10, 3.14, 0.05, 0.2, lin('#e8e3d6'));     // peshtoq: bir rangli, yozuvsiz
  return s.qur();
}
function soyabon() {          // yo'l-yo'l mato soyabon: 3 m, ko'chaga 1,15 m chiqadi
  const s = new Shakl(), n = 6, e = 3.0 / n, oq = lin('#ece6d6');
  for (let k = 0; k < n; k++) {
    const x0 = -1.5 + k * e, x1 = x0 + e, c = k % 2 ? oq : B(1), q = k % 2 ? [oq[0] * 0.45, oq[1] * 0.45, oq[2] * 0.45] : B(0.45);
    s.yuz([x0, 2.62, 1.15], [x1, 2.62, 1.15], [x1, 3.0, 0.16], [x0, 3.0, 0.16], c).yuz([x1, 2.60, 1.15], [x0, 2.60, 1.15], [x0, 2.98, 0.16], [x1, 2.98, 0.16], q);
    s.yuz([x0, 2.42, 1.16], [x1, 2.42, 1.16], [x1, 2.62, 1.15], [x0, 2.62, 1.15], c).yuz([x1, 2.42, 1.15], [x0, 2.42, 1.15], [x0, 2.62, 1.14], [x1, 2.62, 1.14], q);
  }
  for (const k of [-1, 1]) s.nay([k * 1.5, 2.45, 0.14], [k * 1.5, 2.56, 1.13], 0.014, 0.014, 4, ROM);
  return s.qur();
}
function konditsioner() {
  const o = lin('#dedcd4'), t = lin('#5a5d5e');
  return new Shakl().quti(0, 0, 0.27, 0.82, 0.56, 0.3, o).nay([-0.12, 0, 0.42], [-0.12, 0, 0.428], 0.22, 0.22, 10, t, true).quti(0.31, 0, 0.424, 0.1, 0.42, 0.01, [0.42, 0.42, 0.40]).quti(-0.3, -0.31, 0.2, 0.04, 0.06, 0.4, t).quti(0.3, -0.31, 0.2, 0.04, 0.06, 0.4, t).nay([0.36, -0.2, 0.1], [0.36, -1.5, 0.04], 0.018, 0.018, 4, o).qur();
}
function kirish() {           // ko'p qavatli uyning kirish joyi: temir eshik va beton ayvoncha
  const t = lin('#8f8a80');
  return new Shakl().quti(0, 1.15, 0.05, 1.5, 2.3, 0.07, B(0.8)).quti(0, 1.15, 0.09, 0.03, 2.2, 0.02, ROM).quti(0.36, 1.62, 0.09, 0.5, 0.6, 0.02, OYNA).quti(-0.36, 1.62, 0.09, 0.5, 0.6, 0.02, OYNA)
    .quti(-0.86, 1.25, 0.06, 0.2, 2.5, 0.12, t).quti(0.86, 1.25, 0.06, 0.2, 2.5, 0.12, t).quti(0, 2.62, 0.62, 2.7, 0.16, 1.24, t).quti(0, 2.55, 0.62, 2.5, 0.02, 1.1, [0.12, 0.115, 0.105]).qur();
}

// ---------- joylash ----------
export function binoQur({ env, city, sites, kesmalar, binoda }) {
  const { S, atrof } = kesmalar, yaqin = [], J = {}; for (const k of ['darvoza', 'eshik', 'quvur', 'tushish', 'hisoblagich', 'v0', 'v1', 'v2', 'soyabon', 'kond', 'kirish']) J[k] = { n: 0, M: [], C: [] };
  // Devor o'rtasidan (x, y) tashqariga (nx, ny) qaraganda R metr ichidagi eng yaqin yo'l: [yo'l chetigacha masofa, sinfi]
  const yolga = (x, y, nx, ny, R) => {
    let eng = R, sinf = -1; atrof(x, y, x, y, R, -1, yaqin);
    for (let k = 0; k < yaqin.length; k++) {
      const o = yaqin[k] * 8; if (S[o + 7] > 5) continue;
      const w = S[o + 5], t = clamp((x - S[o]) * S[o + 2] + (y - S[o + 1]) * S[o + 3], 0, S[o + 4]), qx = S[o] + S[o + 2] * t - x, qy = S[o + 1] + S[o + 3] * t - y, d2 = qx * qx + qy * qy;
      if (d2 < 0.01 || d2 > (eng + w) * (eng + w)) continue;
      const d = Math.sqrt(d2); if ((qx * nx + qy * ny) / d < 0.72) continue;
      const m = d - w; if (m < eng) { eng = m; sinf = S[o + 7]; }
    }
    return [eng, sinf];
  };
  // devordagi joy: a + d * s nuqtada, h balandlikda; sx, sy: eni va bo'yi masshtabi
  const qoy = (kim, a, d, n, s, h, sx, sy, rang) => { const x = a[0] + d[0] * s, y = a[1] + d[1] * s, j = J[kim]; j.n++; j.M.push(d[0] * sx, 0, -d[1] * sx, 0, 0, sy, 0, 0, n[0], 0, -n[1], 0, x + n[0] * 0.012, h, -(y + n[1] * 0.012), 1); if (rang) j.C.push(rang[0], rang[1], rang[2]); };

  for (const q of binolar(city, sites)) {
    if (q.sacred) continue;
    const pts = q.b.pts, r = rng(q.idx * 104729 + 7), n0 = pts.length, rang = DARVOZA_RANG[r() * DARVOZA_RANG.length | 0], qb = q.H / q.qavat; let darvozaBor = false;
    for (let i = 0; i < n0; i++) {
      const a = pts[i], c = pts[(i + 1) % n0], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < (q.old ? 3.4 : 5)) continue;
      const d = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], n = [d[1], -d[0]], mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2;
      const [masofa, sinf] = yolga(mx, my, n[0], n[1], q.old ? 11 : 30); if (sinf < 0) continue;
      const boshmi = s => !binoda(a[0] + d[0] * s + n[0] * 0.9, a[1] + d[1] * s + n[1] * 0.9);
      if (q.old) {
        const nb = Math.max(1, Math.round(L / 8)), sy = clamp((qb - 0.12) / 2.75, 0.78, 1.06);
        for (let k = 0; k < nb; k++) {                                         // teksturadagi eshik har 8 metrning o'rtasida
          const s = (k + 0.5) * L / nb; if (L < 4.2 && r() < 0.5) continue;
          if (!boshmi(s)) continue;
          const h = heightAt(a[0] + d[0] * s + n[0] * 0.3, a[1] + d[1] * s + n[1] * 0.3);
          if (!darvozaBor && L > 4.4 && r() < 0.78) { darvozaBor = true; qoy('darvoza', a, d, n, s, h, 1, sy, rang); } else qoy('eshik', a, d, n, s, h, 1, sy, rang);
        }
        if (sinf >= 3 && q.H > 3.0 && L > 4) {                                 // gaz quvuri: darvoza tepasidan, butun devor bo'ylab
          const h = q.yer + Math.min(qb - 0.16, 2.93), s = r() < 0.5 ? 0.3 : L - 0.3;
          qoy('quvur', a, d, n, L / 2, h, L - 0.3, 1); if (r() < 0.55) { qoy('tushish', a, d, n, s, q.yer - 0.05, 1, h - q.yer + 0.05); qoy('hisoblagich', a, d, n, s, q.yer, 1, 1); }
        }
        continue;
      }
      const nb = Math.round(L / 3.2); if (nb < 1) continue;
      const en = L / nb, sx = en / 3.2, sy = clamp(qb / 3.1, 0.85, 1.25), katta = sinf <= 2 || sinf === 5;
      if (katta && q.b.t !== 3 && q.b.t !== 6) {                               // ko'chaga qaragan devor: ketma-ket do'konlar, orasida ochiq qoldirilgan oraliqlar
        let k = r() * 2 | 0;
        while (k < nb) {
          const uz = 1 + (r() * 4 | 0), rg = PESHTOQ_RANG[r() * PESHTOQ_RANG.length | 0], yopiq = r() < 0.13, soya = r() < 0.4, eshikda = r() * uz | 0;
          for (let e = 0; e < uz && k < nb; e++, k++) { const s = (k + 0.5) * en; if (!boshmi(s)) continue; qoy(yopiq ? 'v2' : e === eshikda ? 'v1' : 'v0', a, d, n, s, q.yer, sx, sy, rg); if (soya && !yopiq) qoy('soyabon', a, d, n, s, q.yer, sx, sy, rg); }
          k += r() < 0.45 ? 1 + (r() * 2 | 0) : 0;
        }
      } else if (q.b.t === 1 && nb >= 4) for (let k = 2; k < nb; k += 6) if (boshmi((k + 0.5) * en)) qoy('kirish', a, d, n, (k + 0.5) * en, q.yer, 1, 1, rang);
      if (masofa < 28 && q.qavat > 1) for (let f = 1; f < Math.min(q.qavat, 6); f++) for (let k = 0; k <= nb; k++) if (r() < 0.10) { const s = clamp(k * en, 0.6, L - 0.6); qoy('kond', a, d, n, s, q.yer + (f + 0.42) * qb, 1, 1); }
    }
  }

  // Bitta material: 4-rang < 1 yaltiroq oyna (tunda ichidan yoritilgan), 2 nusxaning o'z rangi
  const mat = env.reg(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }), 'bino3', sh => {
    sh.uniforms.uTun = env.U.night;
    sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color.rgb, min(color.a, 1.0));\n#ifdef USE_INSTANCING_COLOR\n  if (color.a > 1.5) vColor.rgb *= instanceColor;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTun;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.10, roughnessFactor, clamp(vColor.a, 0.0, 1.0));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (vec3(0.55, 0.40, 0.22) + vColor.rgb * 5.0) * (1.0 - clamp(vColor.a, 0.0, 1.0)) * uTun;');
  });
  const guruh = new THREE.Group(); guruh.name = 'bino3';
  const Q = [['darvoza', darvoza(), 230, true, 420], ['eshik', eshik(), 200, false, 500], ['quvur', quvur(), 190, false, 700], ['tushish', tushish(), 150, false, 300], ['hisoblagich', hisoblagich(), 120, false, 200],
    ['v0', vitrina(0), 330, false, 500], ['v1', vitrina(1), 330, false, 300], ['v2', vitrina(2), 330, false, 160], ['soyabon', soyabon(), 300, true, 260], ['kond', konditsioner(), 210, false, 420], ['kirish', kirish(), 260, true, 80]]
    .filter(x => J[x[0]].n).map(([nom, geo, radius, soya, engKop]) => new Yaqin(geo, mat, J[nom], { radius, soya, engKop, nom: 'bino3-' + nom }));
  for (const y of Q) guruh.add(y.tor);
  const son = {}; for (const k in J) son[k] = J[k].n;
  return { guruh, son, yangila: (x, z) => { for (const y of Q) y.yangila(x, z); } };
}
