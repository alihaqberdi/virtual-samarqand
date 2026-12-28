// Ko'cha chiroqlari va simyog'ochlar, sifat 2. Kunduzi ko'chada ustun umuman yo'q edi (buildLamps faqat tungi nurni chizadi).
// Joyi: katta ko'cha, ikkinchi darajali va piyodalar ko'chasida data.js dagi computeLamps bilan bir xil (tungi nur shu ustunlarning ustiga tushadi);
// mahalla ko'chasida bir tomonda qator turgan elektr simyog'ochlari, orasida sim.
// Ustun qattiq narsa: `daraxtlar` ro'yxati berilsa, unga [x, y, r, 0, 0, 0, 'ustun'] bo'lib qo'shiladi va o'yin fizikasida mashinani to'xtatadi.
import * as THREE from 'three';
import { inBounds, hash2, lin, pointInRing, ringBounds } from '../util.js';
import { heightAt } from '../terrain.js';
import { Shakl, Yaqin } from './nusxa.js';

const ORALIQ = { 0: 34, 1: 36, 2: 40, 5: 21 }, MAHALLA = 34;      // m: ustunlar orasi (0, 1, 2, 5: computeLamps dagi sonlar)

// Mahalliy o'qlar: +X yo'lga qarab, +Y tepaga, +Z yo'l bo'ylab.
function kattaChiroq() {
  const p = lin('#8d9391'), t = lin('#5f6664'), f = lin('#e9ecec');
  return new Shakl().nay([0, -0.2, 0], [0, 1.15, 0], 0.125, 0.11, 8, t).nay([0, 1.15, 0], [0, 8.25, 0], 0.085, 0.05, 8, p)
    .nay([0, 8.2, 0], [0.55, 8.62, 0], 0.045, 0.038, 6, p).nay([0.55, 8.62, 0], [1.35, 8.78, 0], 0.038, 0.032, 6, p)
    .quti(1.66, 8.80, 0, 0.74, 0.11, 0.27, t).quti(1.70, 8.735, 0, 0.52, 0.03, 0.2, f).qur();
}
function fonus() {       // piyodalar ko'chasi: past, fonusli
  const p = lin('#2f3a36'), f = lin('#f1ead8');
  return new Shakl().nay([0, -0.1, 0], [0, 0.5, 0], 0.12, 0.085, 8, p).nay([0, 0.5, 0], [0, 3.15, 0], 0.048, 0.04, 8, p).nay([0, 3.15, 0], [0, 3.24, 0], 0.13, 0.15, 6, p, true)
    .nay([0, 3.24, 0], [0, 3.68, 0], 0.115, 0.185, 6, f).nay([0, 3.68, 0], [0, 3.9, 0], 0.23, 0.03, 6, p, true).nay([0, 3.9, 0], [0, 4.05, 0], 0.02, 0.012, 5, p, true).qur();
}
const SIM_Y = [7.62, 7.62, 7.62, 6.95], SIM_X = [-0.52, 0, 0.52, 0.12];     // simlar bog'langan joylar (X: yo'lga ko'ndalang)
function simyogoch() {   // mahalla: beton ustun, ko'ndalang yog'och, oq izolyator, kichik chiroq
  const b = lin('#a8a398'), y = lin('#5b4a38'), i = lin('#e6e2d8'), t = lin('#6a6f6d');
  const s = new Shakl().nay([0, -0.3, 0], [0, 7.95, 0], 0.17, 0.105, 4, b, true, Math.PI / 4).quti(0, 7.45, 0, 1.25, 0.09, 0.09, y);
  for (let k = 0; k < 3; k++) s.nay([SIM_X[k], 7.49, 0], [SIM_X[k], 7.62, 0], 0.035, 0.03, 5, i, true);
  return s.nay([0.1, 6.3, 0], [0.85, 6.62, 0], 0.028, 0.024, 5, t).quti(1.02, 6.62, 0, 0.42, 0.09, 0.2, t).quti(1.04, 6.565, 0, 0.3, 0.03, 0.15, i).qur();
}

export function chiroqQur({ env, city, sites, kesmalar, binoda, daraxtlar }) {
  const { S, atrof } = kesmalar, yaqin = [], JOY = { katta: [], fonus: [], sim: [] }, son = { katta: 0, fonus: 0, sim: 0, simOraliq: 0, tashlandi: 0 };
  // nuqta yo'l qoplamasida yoki chetiga z metrdan yaqinmi (o'yin fizikasidagi yolda() qoidasi)
  const yolda = (x, y, z) => { atrof(x, y, x, y, z + 0.1, -1, yaqin); for (const j of yaqin) { const o = j * 8, rx = x - S[o], ry = y - S[o + 1], t = Math.max(0, Math.min(S[o + 4], rx * S[o + 2] + ry * S[o + 3])), ex = rx - S[o + 2] * t, ey = ry - S[o + 3] * t, w = S[o + 5] + (S[o + 7] >= 6 ? 0.05 : z); if (ex * ex + ey * ey < w * w) return true; } return false; };
  const tanaKat = new Map(), kalit = (x, y) => Math.floor(x / 6) * 100003 + Math.floor(y / 6);
  for (const d of daraxtlar || []) { const k = kalit(d[0], d[1]); let l = tanaKat.get(k); if (!l) tanaKat.set(k, l = []); l.push(d); }
  const daraxtda = (x, y, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = tanaKat.get(kalit(x + a * 6, y + b * 6)); if (l) for (const d of l) if (Math.hypot(d[0] - x, d[1] - y) < d[2] + z) return true; } return false; };
  const suv = city.areas.filter(a => a.kind === 'water'), suvQ = suv.map(a => ringBounds(a.pts)), suvda = (x, y) => suv.some((a, k) => { const q = suvQ[k]; return x >= q[0] && y >= q[1] && x <= q[2] && y <= q[3] && pointInRing(x, y, a.pts); });
  const bosh = (x, y) => inBounds(x, y, 6) && !yolda(x, y, 0.35) && !binoda(x, y, 0.45) && !sites.zoneHit(x, y) && !daraxtda(x, y, 0.7) && !suvda(x, y);
  // ustunni qo'yish; joy band bo'lsa yo'l bo'ylab 1,8-4 m suriladi, bo'lmasa tashlab ketiladi
  const qoy = (tur, x, y, dx, dy, tx, ty, r, masshtab = 1, qiya = 0) => {
    for (const s of [0, 1.8, -1.8, 4, -4]) {
      const px = x + dx * s, py = y + dy * s; if (!bosh(px, py)) continue;
      const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, -ty), new THREE.Vector3(0, 1, 0), new THREE.Vector3(ty, 0, tx));
      if (qiya) m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((hash2(px * 10 | 0, 3) - 0.5) * qiya, 0, (hash2(py * 10 | 0, 4) - 0.5) * qiya)));
      if (masshtab !== 1) m.scale(new THREE.Vector3(masshtab, masshtab, masshtab));
      m.setPosition(px, heightAt(px, py), -py); JOY[tur].push({ m: m.elements, x: px, y: py }); son[tur]++;
      if (daraxtlar) daraxtlar.push([px, py, r, 0, 0, 0, 'ustun']);
      return m;
    }
    son.tashlandi++; return null;
  };

  const simlar = [], V = new THREE.Vector3(), W = new THREE.Vector3();
  const simTort = (a, b) => {                 // ikki ustun orasida osilib turgan simlar: har biri 7 bo'lak
    son.simOraliq++;
    for (let k = 0; k < 4; k++) {
      V.set(SIM_X[k], SIM_Y[k], 0).applyMatrix4(a); W.set(SIM_X[k], SIM_Y[k], 0).applyMatrix4(b);
      const L = V.distanceTo(W), osil = L * L * (k === 3 ? 0.00075 : 0.0005), N = 7;
      let px = V.x, py = V.y, pz = V.z;
      for (let i = 1; i <= N; i++) { const t = i / N, x = V.x + (W.x - V.x) * t, y = V.y + (W.y - V.y) * t - osil * 4 * t * (1 - t), z = V.z + (W.z - V.z) * t; simlar.push(px, py, pz, x, y, z); px = x; py = y; pz = z; }
    }
  };

  city.roads.forEach((r, nomer) => {
    if (r.fl & 2 || !(r.cls <= 3 || r.cls === 5)) return;
    const mah = r.cls === 3, orol = mah ? MAHALLA : ORALIQ[r.cls], off = r.width / 2 + (mah ? 0.75 : 1.3);
    let acc = orol * 0.5, yon = mah ? (hash2(nomer, 9) < 0.5 ? 1 : -1) : 1, oldingi = null;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
      const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      while (acc < L) {
        const x = a[0] + dx * acc - dy * off * yon, y = a[1] + dy * acc + dx * off * yon, tx = dy * yon, ty = -dx * yon;      // tx, ty: ustundan yo'lga
        if (mah) { const m = qoy('sim', x, y, dx, dy, tx, ty, 0.16, 1, 0.05); if (m && oldingi && oldingi.distanceTo) simTort(oldingi.m, m); oldingi = m ? { m, distanceTo: true } : null; }
        else if (r.cls === 5) qoy('fonus', x, y, dx, dy, tx, ty, 0.1);
        else qoy('katta', x, y, dx, dy, tx, ty, 0.12, r.cls === 2 ? 0.86 : 1);
        if (!mah) yon = -yon; acc += orol;
      }
      acc -= L;
    }
  });

  const mat = env.reg(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.15 })), guruh = new THREE.Group(); guruh.name = 'chiroq2';
  const qatlam = [
    new Yaqin(kattaChiroq(), mat, JOY.katta, { radius: 300, nom: 'chiroq2-katta', engKop: 500 }),
    new Yaqin(fonus(), mat, JOY.fonus, { radius: 170, nom: 'chiroq2-fonus', engKop: 300 }),
    new Yaqin(simyogoch(), mat, JOY.sim, { radius: 230, nom: 'chiroq2-sim', engKop: 400 }),
  ];
  for (const q of qatlam) guruh.add(q.tor);
  // Sim: 1 piksellik chiziq, uzoqda haqiqiy qalinligiga (2 sm) mos xiralashadi: miltillamaydi
  if (simlar.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(simlar, 3));
    const sm = new THREE.ShaderMaterial({
      uniforms: { uFog: env.U.fogDensity }, transparent: true, depthWrite: false,
      vertexShader: 'varying float vA; uniform float uFog; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); float d = -q.z; vA = clamp(13.0 / max(d, 1.0), 0.0, 0.85) * (1.0 - smoothstep(120.0, 190.0, d)); gl_Position = vA < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * q; }',
      fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(0.10, 0.10, 0.11, vA); }',
    });
    const s = new THREE.LineSegments(g, sm); s.name = 'chiroq2-simlar'; s.frustumCulled = false; s.matrixAutoUpdate = false; s.renderOrder = 12; guruh.add(s);
  }
  return { guruh, son, yangila: (x, z) => { for (const q of qatlam) q.yangila(x, z); } };
}
