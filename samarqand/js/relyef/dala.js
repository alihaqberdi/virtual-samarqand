// Bo'sh yer. Xaritada turi yozilmagan ochiq yer bir xil och qum rangida edi, haydovchi ko'zida plyajga o'xshardi. Endi unda siyrak yovvoyi o't, orasida so'qmoq va past yantoq bor.
// REKONSTRUKSIYA: qayerda o't, qayerda yalang'och tuproq ekani ma'lumotdan olinmagan, shovqin bilan taqsimlangan. Xaritada turi yozilgan maydon (park, qabriston, bozor, suv), bino, yo'l va yodgorlik atrofi
// o'zgarmaydi; yangi uy, devor yoki daraxt qo'shilmaydi. O't qattiq narsa emas: mashinani to'xtatmaydi, yerning tutishi ham o'zgarmaydi (qoplama() avvalgidek "tuproq").
import * as THREE from 'three';
import { BOUNDS, WIDTH, DEPTH, smoothstep, hash2, rng, lin } from '../util.js';
import { balandlik } from './relyef.js';

export const DALA = { ulush: 0, boyaMs: 0, uch: 0, katakMs: 0, katak: 0 };

// Shovqin: util.js dagi vnoise bilan bir xil shakl, lekin tasodifiy sonlar 256 x 256 jadvaldan olinadi.
const JAD = new Float32Array(65536); { const r = rng(6151); for (let i = 0; i < 65536; i++) JAD[i] = r(); }
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), x0 = ix & 255, x1 = ix + 1 & 255, y0 = (iy & 255) << 8, y1 = (iy + 1 & 255) << 8;
  const a = JAD[y0 + x0], b = JAD[y0 + x1], c = JAD[y1 + x0], d = JAD[y1 + x1]; return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// ---------- 1. Yer rasmi va zichlik niqobi ----------
const NX = 2048, NS = NX / WIDTH, NY = Math.round(DEPTH * NS);                           // 1,67 m/piksel: o't dog'ining cheti baribir yumshoq
let niqob = null;                                                                          // 0..255: shu joydagi o't zichligi
export const zichlik = (x, y) => { if (!niqob) return 0; const i = Math.floor((x - BOUNDS.minX) * NS), j = Math.floor((BOUNDS.maxY - y) * NS); return i < 0 || j < 0 || i >= NX || j >= NY ? 0 : niqob[j * NX + i] / 255; };
// Rasmning bitta qatoriga shovqin qo'shadi: out[i] += kuch * vnoise(x * f + ox, y * f + oy). Piksel bo'yicha chaqirishdan bir necha barobar tez (yuklanishni cho'zmasin).
const QL = new Float32Array(NX + 8);
function qator(out, y, f, ox, oy, kuch) {
  const yy = y * f + oy, iy = Math.floor(yy), fy = yy - iy, sy = fy * fy * (3 - 2 * fy), y0 = (iy & 255) << 8, y1 = (iy + 1 & 255) << 8, st = f / NS, x0 = (BOUNDS.minX + 0.5 / NS) * f + ox, k0 = Math.floor(x0), n = Math.floor(x0 + st * NX) - k0 + 2;
  for (let k = 0; k <= n; k++) { const s = k0 + k & 255, a = JAD[y0 + s]; QL[k] = (a + (JAD[y1 + s] - a) * sy) * kuch; }
  for (let i = 0, t = x0 - k0; i < NX; i++, t += st) { const k = t | 0, u = t - k; out[i] += QL[k] + (QL[k + 1] - QL[k]) * u * u * (3 - 2 * u); }
}

// Hamma bino bitta yo'lda (yonma-yon uylarning chegarasi ikki marta bo'yalmaydi), lekin yo'l 24 binolik bo'laklardan yig'iladi: closePath() har safar butun yo'lni qayta ko'rib chiqadi, 7,7 ming bino
// birga yozilganda shuning o'zi 0,3 s sahifani qotirardi.
export function* birYol(buildings, X, Y) {
  const hammasi = new Path2D();
  for (let i = 0; i < buildings.length; i += 24) {
    const q = new Path2D(); for (const { pts } of buildings.slice(i, i + 24)) { q.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let k = 1; k < pts.length; k++) q.lineTo(X(pts[k][0]), Y(pts[k][1])); q.closePath(); }
    hammasi.addPath(q); yield;
  }
  return hammasi;
}
// Bo'laklarga bo'lingan (`yield`, relyef.js dagi bolib): natijasi birdan chizilgani bilan bir xil.
export function* dalaBoyaBolib(kanvas, city, sites) {
  const t0 = performance.now(), c = document.createElement('canvas'); c.width = NX; c.height = NY;
  const g = c.getContext('2d', { willReadFrequently: true }), X = x => (x - BOUNDS.minX) * NS, Y = y => (BOUNDS.maxY - y) * NS;
  const iz = (p, yop) => { g.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length; i++) g.lineTo(X(p[i][0]), Y(p[i][1])); if (yop) g.closePath(); };
  // Qizil kanal: o't o'sishi mumkin bo'lgan ochiq yer. Yashil kanal: tuproq rangi tuzatiladigan joy. Xaritada turi yozilgan maydon va yo'lning o'zi: ikkalasi ham 0, bino: faqat qizili 0.
  g.fillStyle = '#ff0'; g.fillRect(0, 0, NX, NY); g.fillStyle = '#0f0'; g.fill(yield* birYol(city.buildings, X, Y)); yield;
  g.fillStyle = g.strokeStyle = '#000'; g.lineJoin = 'round';
  for (const a of city.areas) { g.beginPath(); iz(a.pts, true); for (const h of a.holes) if (h.length > 2) iz(h, true); g.fill('evenodd'); }
  for (const z of sites.zonePolys) { g.beginPath(); iz(z, true); g.fill(); }
  for (const p of sites.pavings) { const a = p.w / 2, b = p.d / 2; g.beginPath(); iz([[-a, -b], [a, -b], [a, b], [-a, b]].map(q => p.frame.toMap(...q)), true); g.fill(); }      // tosh to'shama va yodgorlik maysazori: ustida quruq o't o'smaydi
  for (const r of city.roads) { if (r.fl & 2) continue; g.lineWidth = r.width * NS; g.beginPath(); iz(r.pts); g.stroke(); }
  g.lineWidth = 2 * NS; for (const w of city.waterways) { g.beginPath(); iz(w.pts); g.stroke(); }
  yield; const t1 = performance.now(), d = g.getImageData(0, 0, NX, NY), t2 = performance.now(), q = d.data, n1 = NX * NY; niqob = new Uint8Array(n1);
  // Yo'l, bino va maydon yonidagi bir piksel (1-2,4 m) ham o'tsiz: qizil kanalda har pikselga 3 x 3 qo'shnisining eng kichigi olinadi.
  const e1 = new Uint8Array(n1), e2 = new Uint8Array(n1); yield;
  const yonma = (a0, a1) => { for (let i = a0; i < a1; i++) { const a = q[i * 4 - 4], b = q[i * 4], s = q[i * 4 + 4], m = a < b ? a : b; e1[i] = m < s ? m : s; } }, ustma = (a0, a1) => { for (let i = a0; i < a1; i++) { const a = e1[i - NX], b = e1[i], s = e1[i + NX], m = a < b ? a : b; e2[i] = m < s ? m : s; } };
  for (let i = 1; i < n1 - 1; i += NX * 64) { yonma(i, Math.min(n1 - 1, i + NX * 64)); yield; }
  for (let i = NX; i < n1 - NX; i += NX * 64) { ustma(i, Math.min(n1 - NX, i + NX * 64)); yield; }
  const D = new Float32Array(NX), S = new Float32Array(NX), U = new Float32Array(NX), M = new Float32Array(NX); let ochiq = 0, otli = 0;
  const qatorBoya = j => {
    const y = BOUNDS.maxY - (j + 0.5) / NS; D.fill(0); S.fill(0); U.fill(0); M.fill(0);
    qator(D, y, 0.017, 3.1, -8.4, 0.16); qator(D, y, 0.0345, 6.3, -17.1, 0.08); qator(D, y, 0.082, -5.7, 2.9, 0.43); qator(D, y, 0.166, -11.6, 5.9, 0.215);      // zichlik: 60, 30, 12 va 6 metrli dog'lar
    qator(S, y, 0.019, -11.7, 4.2, 1); qator(U, y, 0.041, 20, -7, 1); qator(M, y, 0.31, 0, 0, 1);
    for (let i = 0; i < NX; i++) {
      const n = j * NX + i, o = n * 4, f = e2[n] / 255, tq = q[o + 1]; if (tq < 8) { q[o + 3] = 0; continue; }
      let k = 0; if (f > 0.03) { k = smoothstep(0.32, 0.55, D[i]) * smoothstep(0.008, 0.034, Math.abs(S[i] - 0.5)) * f; ochiq += f; otli += k; niqob[n] = k * 255; }      // S: so'qmoq, shovqinning o'rta chizig'i (ingichka va egri)
      // Rang: tuproq bir oz to'q va kulrangroq (soz tuproq, plyaj qumi emas), o't qurigan somon rangdan zaytun yashiliga.
      const u = U[i], a0 = (0.34 + 0.26 * M[i]) * (1 - k), a1 = 0.80 * k, a = a0 + a1, v = (0.90 + M[i] * 0.20) * a1;
      q[o] = (150 * a0 + (160 - 34 * u) * v) / a; q[o + 1] = (133 * a0 + (146 - 14 * u) * v) / a; q[o + 2] = (106 * a0 + (97 - 17 * u) * v) / a; q[o + 3] = a * tq;
    }
  };
  for (let j = 0; j < NY; j++) { qatorBoya(j); if ((j & 7) === 7) yield; }
  const t3 = performance.now(); g.putImageData(d, 0, 0); yield;
  const e = kanvas.getContext('2d'); e.imageSmoothingEnabled = true; e.imageSmoothingQuality = 'high'; e.drawImage(c, 0, 0, kanvas.width, kanvas.height);
  DALA.ulush = +(otli / Math.max(1, ochiq)).toFixed(3); DALA.boyaMs = [t1 - t0, t2 - t1, t3 - t2, performance.now() - t3].map(Math.round);      // niqob, o'qish, hisob, ustiga chizish
}

// ---------- 2. Yaqindagi o't: kamera atrofidagi kataklarda, 39 m gacha ----------
// Katak nomeri har doim bir xil o't beradi (tasodif joyning o'zidan hisoblanadi): qaytib kelinsa, o'sha o't o'sha yerda turadi.
const KAT = 10, R = 4, N = 2 * R + 1, OXIR = R * KAT - 1, KADRDA = 3;                       // m; kataklar; bitta kadrda ko'pi bilan shuncha katak yangilanadi
const TUR = [{ nom: 'dala-ot', soni: 230, ulush: 1.5 }, { nom: 'dala-yantoq', soni: 5, ulush: 0.7 }];

// Tig': tagi ikki nuqta, o'rtasi ikki nuqta, uchi bitta. aYon: enining yo'nalishi; uzoqda shader uni kengaytiradi, aks holda bir pikseldan ingichka tig' miltillardi.
class Shakl {
  constructor() { this.p = []; this.y = []; this.n = []; this.c = []; this.i = []; }
  nuqta(p, w, n, c) { this.p.push(...p); this.y.push(...w); this.n.push(...n); this.c.push(...c); return this.p.length / 3 - 1; }
  tig(a, o, u, yon, w, n, c0, c1, c2) {
    const s = k => yon.map(v => v * w * k), t = [this.nuqta(a, s(1), n, c0), this.nuqta(a, s(-1), n, c0), this.nuqta(o, s(0.8), n, c1), this.nuqta(o, s(-0.8), n, c1), this.nuqta(u, [0, 0, 0], n, c2)];
    this.i.push(t[0], t[1], t[3], t[0], t[3], t[2], t[2], t[3], t[4]);
  }
  barg(a, u, yon, w, n, c) { const t = [this.nuqta(a, yon.map(v => v * w), n, c), this.nuqta(a, yon.map(v => -v * w), n, c), this.nuqta(u, [0, 0, 0], n, c.map(v => v * 1.2))]; this.i.push(...t); }
  qur() { const g = new THREE.InstancedBufferGeometry(), at = (k, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(m, 3)); at('position', this.p); at('aYon', this.y); at('normal', this.n); at('color', this.c); g.setIndex(this.i); g.normalizeNormals(); return g; }
}
const qat = (c, k) => c.map(v => v * k);
function otShakli() {
  const s = new Shakl(), r = rng(571), rang = lin('#b7ab72'), T = 9;
  for (let k = 0; k < T; k++) {
    const a = k / T * 6.283 + r() * 0.9, ux = Math.cos(a), uz = Math.sin(a), q = r() * 0.08, L = 0.17 + r() * 0.17, e = 0.18 + r() * 0.62, b = Math.sqrt(1 - e * e * 0.6), o = 0.8 + r() * 0.35;
    s.tig([ux * q, -0.02, uz * q], [ux * (q + L * e * 0.34), L * b * 0.62, uz * (q + L * e * 0.34)], [ux * (q + L * e), L * b, uz * (q + L * e)], [-uz, 0, ux], 0.0065 + r() * 0.004, [ux * 0.4, 1, uz * 0.4], qat(rang, 0.42 * o), qat(rang, 0.86 * o), qat(rang, 1.12 * o));
  }
  return s.qur();
}
function yantoqShakli() {                                                                   // past tikanli buta: ko'p ingichka novda, mayda barg
  const s = new Shakl(), r = rng(907), novda = lin('#8a8a55'), barg = lin('#7f9150'), T = 30;
  for (let k = 0; k < T; k++) {
    const a = k * 2.39996 + r() * 0.5, t = 0.22 + 0.74 * Math.sqrt((k + 0.5) / T), ux = Math.cos(a) * t, uz = Math.sin(a) * t, uy = Math.sqrt(Math.max(0.05, 1 - t * t * 0.86)), L = 0.30 + r() * 0.20, o = 0.82 + r() * 0.3, n = [ux * 0.7, 1, uz * 0.7];
    const P = q => [ux * L * q, uy * L * q * (1 - 0.12 * q), uz * L * q];
    s.tig(P(0.02), P(0.55), P(1), [-Math.sin(a), 0, Math.cos(a)], 0.005, n, qat(novda, 0.45 * o), qat(novda, 0.75 * o), qat(novda, 1.05 * o));
    for (let b = 0; b < 5; b++) { const q = 0.36 + 0.15 * b + r() * 0.05, p = P(q), f = r() * 6.283, l = 0.040 + r() * 0.022, yo = [Math.cos(f), 0.55, Math.sin(f)]; s.barg(p, [p[0] + yo[0] * l, p[1] + yo[1] * l, p[2] + yo[2] * l], [-Math.sin(f), 0.25, Math.cos(f)], 0.011, n, qat(barg, (0.55 + 0.55 * q) * o)); }
  }
  return s.qur();
}

const mod = (a, b) => ((a % b) + b) % b;
export function dalaOt(env) {
  const guruh = new THREE.Group(); guruh.name = 'dala'; if (!niqob) return guruh;
  const uVaqt = { value: 0 }, qatlam = TUR.map((t, k) => {
    const g = k ? yantoqShakli() : otShakli(), jami = N * N * t.soni, joy = new THREE.InstancedBufferAttribute(new Float32Array(jami * 4), 4), tus = new THREE.InstancedBufferAttribute(new Float32Array(jami * 2), 2);
    for (const a of [joy, tus]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aJoy', joy); g.setAttribute('aTus', tus); g.instanceCount = jami;
    const m = env.reg(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), 'dala1', sh => {
      sh.uniforms.uVaqt = uVaqt;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aYon; attribute vec4 aJoy; attribute vec2 aTus; uniform float uVaqt;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          float dq = distance(aJoy.xyz, cameraPosition), ol = aJoy.w * (1.0 - smoothstep(${(OXIR - 14).toFixed(1)}, ${OXIR.toFixed(1)}, dq)), dc = cos(aTus.x), ds = sin(aTus.x);
          vec3 dp = position * ol + aYon * min(ol, 1.0) * (1.0 + dq * 0.085);
          float sh = sin(uVaqt * 1.8 + aJoy.x * 0.55 + aJoy.z * 0.35) * 0.05 * position.y;                                    // yengil shabada, tagi qimirlamaydi
          transformed = aJoy.xyz + vec3(dp.x * dc + dp.z * ds + sh, dp.y, dp.z * dc - dp.x * ds + sh * 0.6);
          vColor.rgb *= mix(vec3(1.10, 1.0, 0.86), vec3(0.72, 0.92, 0.66), aTus.y);
        }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', 'normal = normalize(vNormal);\n#include <lights_physical_fragment>');      // tig' ikki tomonidan ham yerdek yoritiladi
    });
    const o = new THREE.Mesh(g, m); o.name = t.nom; o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; o.matrixAutoUpdate = false; guruh.add(o); DALA.uch += jami * g.index.count / 3;
    return { ...t, joy, tus, o };
  });

  // Kataklar halqa bo'lib aylanadi: kamera yursa faqat yangi chiqqan kataklar hisoblanadi va faqat o'sha bo'lak videokartaga yuboriladi.
  const kim = new Array(N * N).fill(null);
  const toldir = (u, cx, cz) => {
    const t0 = performance.now(); kim[u] = cx * 4096 + cz;
    qatlam.forEach((q, tur) => {
      const J = q.joy.array, T = q.tus.array, b = u * q.soni;
      for (let k = 0; k < q.soni; k++) {
        const i = b + k, a1 = hash2(cx * 131 + k * 7 + tur * 5003, cz * 197 + k * 3), a2 = hash2(cz * 157 + k * 11, cx * 211 + k * 5 + tur * 907), a3 = hash2(cx * 61 + k * 17, cz * 89 + k * 13 + tur * 31), x = (cx + a1) * KAT, z = (cz + a2) * KAT, m = zichlik(x, -z), top = tur ? 1 : smoothstep(0.25, 0.75, vnoise(x * 0.55, z * 0.55));      // o't to'p-to'p o'sadi
        if (a3 < m * top * q.ulush && m > (tur ? 0.45 : 0.10)) {
          const a4 = hash2(k * 37 + cx, cz * 53 + tur), a5 = hash2(cz * 23 + k, cx * 71 + tur);
          J[i * 4] = x; J[i * 4 + 1] = balandlik(x, -z); J[i * 4 + 2] = z; J[i * 4 + 3] = tur ? 1.0 + 1.0 * a4 : (0.62 + 0.75 * a4) * (0.65 + 0.5 * m); T[i * 2] = a5 * 6.283; T[i * 2 + 1] = Math.min(1, Math.max(0, vnoise(x * 0.041 + 20, -z * 0.041 - 7) * 0.85 + (a4 - 0.5) * 0.5));
        } else J[i * 4 + 3] = 0;
      }
      for (const [a, e] of [[q.joy, 4], [q.tus, 2]]) { if (a.addUpdateRange) a.addUpdateRange(b * e, q.soni * e); a.needsUpdate = true; }
    });
    DALA.katak++; DALA.katakMs += performance.now() - t0;
  };
  let ox = NaN, oz = NaN, navbat = [];
  qatlam[0].o.onBeforeRender = (r, s, cam) => {
    const e = cam.matrixWorld.elements, cx = Math.floor(e[12] / KAT), cz = Math.floor(e[14] / KAT); uVaqt.value = performance.now() / 1000 % 3600;
    if (cx !== ox || cz !== oz) {
      const sakrash = !(Math.abs(cx - ox) + Math.abs(cz - oz) < 3); ox = cx; oz = cz; navbat = [];
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const kx = cx + a, kz = cz + b, u = mod(kx, N) * N + mod(kz, N); if (kim[u] !== kx * 4096 + kz) navbat.push([a * a + b * b, u, kx, kz]); }
      navbat.sort((a, b) => b[0] - a[0]);
      if (sakrash) while (navbat.length) { const [, u, kx, kz] = navbat.pop(); toldir(u, kx, kz); }        // yangi joyga qo'yildi: hammasi birdan
    }
    for (let k = 0; k < KADRDA && navbat.length; k++) { const [, u, kx, kz] = navbat.pop(); toldir(u, kx, kz); }
  };
  return guruh;
}
