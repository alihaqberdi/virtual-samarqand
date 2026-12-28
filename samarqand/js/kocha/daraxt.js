// Ko'cha: daraxtlar. Shoxi kod bilan o'sadi (tana, shox, novda), tanasining pasti oqlangan. Fasl: qishda yalang'och, yozda har bargi alohida yaproq.
// Ikki tur: "tut" (boshi kallaklangan, uzun tik novdali: Samarqand ko'chalarining odatiy daraxti) va "qayrag'och" (baland, mayin shoxli).
// Ingichka novda ekranda piksel yarmidan ingichka bo'lsa, qalinlashtirilib shaffofroq chiziladi (MSAA qoplamasi): uzoqda ham uzilib-uzilib ketmaydi.
import * as THREE from 'three';
import { U, sirtMat, tasodif, SHOVQIN_GLSL } from './yadro.js';
import { rasm, plitka } from './naqsh.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const CHEGARA = [19, 58, 104, 182], YOLAK = [3, 4.5, 6, 9]; const POG = 5, UZOQ = 420, SONISH = 40;      // qaysi masofada (m) qaysi aniqlik. YOLAK: chegaraning ikki yonida shuncha metrda ikki ko'rinish birga turadi va nuqta-nuqta almashadi (barg birdan siyraklashmaydi). SONISH: eng uzoqdagi daraxt shuncha metrda paydo bo'ladi
const OT_V = 'attribute float aOt; varying float vOt; ', OT_K = ' vOt = aOt; ', OT_B = 'varying float vOt; ', OT_F = '{ float p = ignShovqin(gl_FragCoord.xy); if (vOt > 0.0 ? p >= vOt : p < -vOt) discard; } ';      // aOt > 0: yaqin ko'rinishning ulushi, < 0: uzog'iniki (bir-birini to'ldiradi)
const MP = new THREE.Matrix4(), FR = new THREE.Frustum(), SH = new THREE.Sphere(), W = new THREE.Vector3();

// Ekranda pikseldan ingichka narsa: kamida ≈0,9 piksel qilib chiziladi, qolganini qoplama (alfa) qaytaradi. aU.z: haqiqiy yarim eni
const kengay = `vec4 mq = modelMatrix * instanceMatrix * vec4(position - normal * aU.z, 1.0); float olch = length(instanceMatrix[1].xyz), kerak = KERAK, kk = max(1.0, kerak / (aU.z * olch)); vQop = 1.0 / kk; transformed += normal * aU.z * (kk - 1.0); vU = aU;`;
export function ingichkaMat(kalit, uPiksel, uTexel, kod, { shamol = false, otish = false, ...soz } = {}) {
  const m = sirtMat({ kalit: kalit + (otish ? '-ot' : ''), roughness: 0.88, arzon: true, ...soz, uniforms: { uPiksel }, vbosh: (otish ? OT_V : '') + 'attribute vec3 aU; varying vec3 vU; varying float vQop; uniform float uPiksel; ' + (shamol ? SHAMOL : ''), vkod: (otish ? OT_K : '') + kengay.replace('KERAK', 'distance(mq.xyz, cameraPosition) * uPiksel * 0.46') + (shamol ? ' transformed += shamol(position, instanceMatrix);' : ''), bosh: (otish ? OT_B : '') + 'varying vec3 vU; varying float vQop;', kod: (otish ? OT_F : '') + kod + ' bQop = vQop;' });
  m.alphaToCoverage = true;
  const s = new THREE.ShaderMaterial({ uniforms: { uTexel }, side: THREE.DoubleSide, colorWrite: false,
    vertexShader: `attribute vec3 aU; varying float vQop; uniform float uTexel; varying vec3 vU; void main() { vec3 transformed = position; ${kengay.replace('KERAK', 'uTexel * 0.75')} gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(transformed, 1.0); }`,
    fragmentShader: `varying float vQop; ${SHOVQIN_GLSL} void main() { if (vQop < 0.15 || xesh(gl_FragCoord.xy + 0.5) > vQop * 1.05) discard; gl_FragColor = vec4(1.0); }` });      // xarita nuqtasidan 7 baravar ingichka novda soya tashlamaydi: aks holda yerda uzuq-uzuq dog' bo'ladi
  return { m, s };
}

// Shamol: shox-shabba sekin chayqaladi, barg va novda mayda titraydi (bitta qoida: barg novdadan uzilmaydi)
const SHAMOL = 'uniform float uVaqt; vec3 shamol(vec3 p, mat4 m) { float f = m[3][0] * 0.13 + m[3][2] * 0.21, h = clamp((p.y - 1.4) * 0.3, 0.0, 2.2), q = sin(uVaqt * 1.25 + f) * 0.6 + sin(uVaqt * 2.3 + f * 2.1) * 0.4; return vec3(0.7, 0.0, 0.5) * q * 0.012 * h + vec3(sin(uVaqt * 3.7 + p.x * 2.1 + p.y * 1.7 + f), 0.5 * sin(uVaqt * 4.3 + p.z * 2.4 + f), cos(uVaqt * 3.3 + p.z * 1.9 + p.y * 2.2)) * 0.0045 * h; } ';

export class Quvur {
  constructor() { this.p = []; this.n = []; this.u = []; this.q = []; this.i = []; }
  // yol: [{p, r}], tomon: nechta yon; u: (aylana bo'yicha, bo'ylab)
  qosh(yol, tomon, sura = 0, uch = false) {
    const N = yol.length; if (N < 2) return; let nor = null, L = 0; const bosh = this.p.length / 3, T = new THREE.Vector3(), B = new THREE.Vector3(), a = new THREE.Vector3();
    for (let k = 0; k < N; k++) {
      T.subVectors(yol[Math.min(N - 1, k + 1)].p, yol[Math.max(0, k - 1)].p).normalize(); if (k) L += yol[k].p.distanceTo(yol[k - 1].p);
      if (!nor) { nor = new THREE.Vector3(Math.abs(T.x) < 0.7 ? 1 : 0, 0, Math.abs(T.x) < 0.7 ? 0 : 1); } nor.addScaledVector(T, -nor.dot(T)).normalize(); B.crossVectors(T, nor);
      const r = yol[k].r;
      for (let j = 0; j <= tomon; j++) { const f = j / tomon * Math.PI * 2, c = Math.cos(f), s = Math.sin(f); a.set(0, 0, 0).addScaledVector(nor, c).addScaledVector(B, s); const rr = r * (yol[k].g ? 1 + yol[k].g(f) : 1);
        this.p.push(yol[k].p.x + a.x * rr, yol[k].p.y + a.y * rr, yol[k].p.z + a.z * rr); this.n.push(a.x, a.y, a.z); this.u.push(j / tomon * Math.max(1, Math.round(yol[0].r * 2 * Math.PI / 0.34)), L + sura, rr); this.q.push(T.x, T.y, T.z); }
    }
    const w = tomon + 1; for (let k = 0; k < N - 1; k++) for (let j = 0; j < tomon; j++) { const a0 = bosh + k * w + j, b0 = a0 + w; this.i.push(a0, a0 + 1, b0 + 1, a0, b0 + 1, b0); }
    if (uch) { const c = this.p.length / 3, e = yol[N - 1]; this.p.push(e.p.x + T.x * e.r * 0.6, e.p.y + T.y * e.r * 0.6, e.p.z + T.z * e.r * 0.6); this.n.push(T.x, T.y, T.z); this.u.push(0.5, L + sura, e.r); this.q.push(nor.x, nor.y, nor.z); const o = bosh + (N - 1) * w; for (let j = 0; j < tomon; j++) this.i.push(o + j, o + j + 1, c); }
  }
  yasa() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(this.u, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(this.q, 3)); g.setIndex(this.i); return g; }
}

function yoq(d, burchak, f) { const a = Math.abs(d.y) < 0.95 ? V(0, 1, 0) : V(1, 0, 0), x = new THREE.Vector3().crossVectors(d, a).normalize(), y = new THREE.Vector3().crossVectors(d, x); return d.clone().multiplyScalar(Math.cos(burchak)).addScaledVector(x, Math.sin(burchak) * Math.cos(f)).addScaledVector(y, Math.sin(burchak) * Math.sin(f)).normalize(); }

// Barglar: har biri o'z joyida turgan yaproq (yaqinda to'rt, uzoqda ikki uchburchak, o'rtasidan sal buklangan). Bo'yi 5-9 sm. Tasodifi alohida, shuning uchun qishki va yashil daraxtning shoxi bir xil
class Yaproq {
  constructor(urug, { L, en, oraliq, qosh = 0.35, har = 1 }, lod = 0) { this.r = tasodif(urug * 131 + 7); this.z = { L, en, oraliq, qosh }; this.har = har; this.son = 0;      // har: nechtadan bitta barg qoldiriladi (uzoq pog'ona)
    this.lod = lod; this.v = lod ? 4 : 5; this.p = []; this.n = []; this.a = []; this.i = []; this.m = []; this.f = 0; }
  novdaga(a, dan = 0.10) {
    const { oraliq, qosh } = this.z, r = this.r; let uz = 0; for (let k = 1; k < a.length; k++) uz += a[k].p.distanceTo(a[k - 1].p); let s = uz * dan + oraliq * r(), o = 0, k = 1, dl = a[1].p.distanceTo(a[0].p);
    while (s < uz) { while (k < a.length - 1 && s > o + dl) { o += dl; k++; dl = a[k].p.distanceTo(a[k - 1].p); } const q = a[k - 1].p.clone().lerp(a[k].p, Math.min(1, (s - o) / dl)), t = new THREE.Vector3().subVectors(a[k].p, a[k - 1].p).normalize(); this.barg(q, t); if (r() < qosh) this.barg(q, t); s += oraliq * (0.6 + 0.8 * r()); }
    this.barg(a[a.length - 1].p, new THREE.Vector3().subVectors(a[a.length - 1].p, a[a.length - 2].p).normalize());
  }
  barg(q, t) {
    if (this.son++ % this.har) return; const r = this.r, z = this.z; this.f += 2.4 + (r() - 0.5) * 0.9; const e = yoq(t, 0.55 + 0.75 * r(), this.f); e.y -= 0.22 + 0.42 * r(); e.normalize();
    const n = V(0, 1, 0).addScaledVector(e, -e.y); if (n.lengthSq() < 0.02) n.set(1, 0, 0).addScaledVector(e, -e.x); n.normalize(); const s = new THREE.Vector3().crossVectors(e, n), bu = (r() - 0.5) * 1.7; n.multiplyScalar(Math.cos(bu)).addScaledVector(s, Math.sin(bu)).normalize(); s.crossVectors(e, n);
    const L = z.L * (0.72 + 0.5 * r()), W = L * z.en * 0.5, B = q.clone().addScaledVector(e, L * 0.16), o = this.p.length / 3, x = r(), nuq = (l, w, h) => { this.p.push(B.x + e.x * l + s.x * w + n.x * h, B.y + e.y * l + s.y * w + n.y * h, B.z + e.z * l + s.z * w + n.z * h); };
    const N = (k) => this.n.push(n.x - s.x * k, n.y - s.y * k, n.z - s.z * k), U = (...a) => { for (const k of a) this.i.push(o + k); };
    if (this.lod === 0) { nuq(0, 0, 0); nuq(L * 0.40, W, L * 0.075); nuq(L * 0.40, -W, L * 0.075); nuq(L * 0.46, 0, -L * 0.03); nuq(L, 0, -L * 0.13); N(0); N(0.42); N(-0.42); N(0); N(0); U(0, 1, 3, 0, 3, 2, 1, 4, 3, 3, 4, 2); }
    else { nuq(0, 0, 0); nuq(L * 0.42, W, L * 0.04); nuq(L * 0.42, -W, L * 0.04); nuq(L, 0, -L * 0.10); N(0); N(0.42); N(-0.42); N(0); U(0, 1, 3, 0, 3, 2); }
    for (let k = 0; k < this.v; k++) this.a.push(x); this.m.push(B.x + e.x * L * 0.5, B.y + e.y * L * 0.5, B.z + e.z * L * 0.5);
  }
  yasa() {
    const v5 = this.v, m = this.m, n = m.length / 3, K = 0.4, q0 = [1e9, 1e9, 1e9], q1 = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const v = m[i * 3 + j]; if (v < q0[j]) q0[j] = v; if (v > q1[j]) q1[j] = v; }
    const D = [0, 1, 2].map(j => Math.ceil((q1[j] - q0[j]) / K) + 1), T = new Float32Array(D[0] * D[1] * D[2]), ix = (x, y, z) => { const a = Math.floor((x - q0[0]) / K), b = Math.floor((y - q0[1]) / K), c = Math.floor((z - q0[2]) / K); return a < 0 || b < 0 || c < 0 || a >= D[0] || b >= D[1] || c >= D[2] ? -1 : (c * D[1] + b) * D[0] + a; }, Ab = this.z.L ** 2 * this.z.en * 0.52 * 0.5 / (K * K);
    for (let i = 0; i < n; i++) T[ix(m[i * 3], m[i * 3 + 1], m[i * 3 + 2])] += Ab;                         // har katakning optik qalinligi
    const c = [0, 1, 2].map(j => (q0[j] + q1[j]) / 2), R = [0, 1, 2].map(j => (q1[j] - q0[j]) / 2 + 0.1), nn = new Int8Array(n * v5 * 4), aa = new Uint16Array(n * v5 * 2), o = V(0, 0, 0), y = V(0, 0, 0), yn = [V(0, 1, 0), V(0, 0, 0), V(0, 0, 0)];
    for (let i = 0; i < n; i++) { const x = m[i * 3], h = m[i * 3 + 1], z = m[i * 3 + 2]; o.set((x - c[0]) / R[0] ** 2, (h - c[1] + R[1] * 0.25) / R[1] ** 2, (z - c[2]) / R[2] ** 2).normalize(); yn[1].copy(o); yn[2].copy(o).add(V(0, 0.8, 0)).normalize(); let ao = 0;
      for (const d of yn) { let t = 0.5 * T[ix(x, h, z)]; for (let k = 1; k <= 6; k++) { const j = ix(x + d.x * K * k, h + d.y * K * k, z + d.z * K * k); if (j < 0) break; t += T[j]; } ao += Math.exp(-0.85 * t) / 3; }
      for (let k = 0; k < v5; k++) { const e = i * v5 + k, j = e * 3; y.set(this.n[j], this.n[j + 1], this.n[j + 2]).multiplyScalar(0.60).addScaledVector(o, 0.62).normalize(); nn[e * 4] = Math.round(y.x * 127); nn[e * 4 + 1] = Math.round(y.y * 127); nn[e * 4 + 2] = Math.round(y.z * 127); aa[e * 2] = Math.round(this.a[e] * 65535); aa[e * 2 + 1] = Math.round(Math.min(1, 0.10 + 0.90 * ao) * 65535); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('aB', new THREE.BufferAttribute(aa, 2, true)); g.setIndex(this.i); g.userData.barg = n; return g;
  }
}

// lod: 0 yaqin (barg mayda va ko'p), 1 o'rta, 2 uzoq, 3 juda uzoq, 4 ufqdagi (barg yirik va kam). Tojning zichligi (barg yuzasi / toj yuzasi) 2-4 pog'onada bir xil: o'tishda daraxt qorayib yoki ochilib ketmaydi
export function daraxtYasa(urug, tur, { yoz = false, lod = 0 } = {}) {
  const yp = yoz ? new Yaproq(urug, tur === 'tut' ? [{ L: 0.074, en: 0.78, oraliq: 0.0225 }, { L: 0.105, en: 0.80, oraliq: 0.043 }, { L: 0.230, en: 0.85, oraliq: 0.185 }, { L: 0.520, en: 0.90, oraliq: 1.50, har: 3 }, { L: 0.900, en: 0.90, oraliq: 1.50, har: 9 }][lod] : tur === 'chinor' ? [{ L: 0.088, en: 0.80, oraliq: 0.0205 }, { L: 0.126, en: 0.84, oraliq: 0.038 }, { L: 0.275, en: 0.92, oraliq: 0.158 }, { L: 0.600, en: 0.95, oraliq: 1.62, har: 2 }, { L: 1.150, en: 0.95, oraliq: 1.62, har: 8 }][lod] : [{ L: 0.060, en: 0.62, oraliq: 0.0190 }, { L: 0.086, en: 0.66, oraliq: 0.036 }, { L: 0.190, en: 0.76, oraliq: 0.150 }, { L: 0.520, en: 0.85, oraliq: 1.62, har: 4 }, { L: 1.000, en: 0.85, oraliq: 1.62, har: 15 }][lod], lod) : null;
  const r = tasodif(urug * 7919 + 13), y = new Quvur(), n = new Quvur(), oral = (a, b) => a + (b - a) * r(), shov = k => V((r() - 0.5) * k, (r() - 0.5) * k, (r() - 0.5) * k); let sanoq = 0;
  // bitta shox: p dan d tomonga, uzunligi L. qiy: har bo'g'inda og'ish, tepa: yuqoriga (yoki pastga) intilish
  const shox = (p, d, L, r0, r1, bogin, qiy, tepa, egri = null) => { const a = [{ p: p.clone(), r: r0 }]; let q = p.clone(), e = d.clone(); for (let k = 1; k <= bogin; k++) { e.add(shov(qiy)); e.y += tepa; e.normalize(); if (egri) egri(e, k / bogin); q = q.clone().addScaledVector(e, L / bogin); a.push({ p: q, r: r0 + (r1 - r0) * Math.pow(k / bogin, 0.85) }); } a.oxir = e; return a; };
  const nuqta = (a, t) => { const x = t * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)), f = x - i; return { p: a[i].p.clone().lerp(a[i + 1].p, f), r: a[i].r + (a[i + 1].r - a[i].r) * f, d: new THREE.Vector3().subVectors(a[i + 1].p, a[i].p).normalize() }; };
  const novda = (p, d, L, r0, shoxcha) => { const a = shox(p, d, L, r0, 0.0016, Math.max(3, Math.round(L / 0.22)), 0.16, 0.035); sanoq++; if (yp ? lod < 2 : lod < 3) n.qosh(a, 3); else if (!yp && sanoq % (lod < 4 ? 3 : 9) === 0) n.qosh(a.map(v => ({ p: v.p, r: v.r * (lod < 4 ? 2.4 : 6) })), 3);      // uzoqda novda siyrak, lekin shuncha qalin: qoplamasi o'zgarmaydi
    if (yp) yp.novdaga(a, tur === 'tut' ? 0.16 : 0.08); for (let k = 0; k < shoxcha; k++) { const q = nuqta(a, oral(0.25, 0.92)), sc = shox(q.p, yoq(q.d, oral(0.45, 0.95), r() * 6.28), L * oral(0.16, 0.34), q.r * 0.7, 0.0013, 2, 0.2, 0.03); if (lod < (yp ? 1 : 2)) n.qosh(sc, 3); if (yp) yp.novdaga(sc); r(); } r(); };
  // tana
  const g1 = r() * 6.28, g2 = r() * 6.28, qov = (f, k) => 0.10 * Math.sin(f * 3 + g1) * k + 0.05 * Math.sin(f * 5 + g2) + 0.025 * Math.sin(f * 9 + g1 * 2);
  const tana = (H, r0, r1, qiy) => { const m = 11, a = []; let q = V(0, -0.08, 0), e = V((r() - 0.5) * 0.10, 1, (r() - 0.5) * 0.10).normalize(); for (let k = 0; k <= m; k++) { const t = k / m, h = t * H, yoy = Math.exp(-h / 0.17); a.push({ p: q.clone(), r: (r0 + (r1 - r0) * t) * (1 + 0.55 * yoy), g: f => qov(f, 1 + 2.2 * yoy) }); e.add(shov(qiy)); e.y += 0.05; e.normalize(); q.addScaledVector(e, H / m); } a.oxir = e; return a; };
  if (tur === 'tut') {
    const H = oral(1.95, 2.45), R = oral(0.15, 0.19), t = tana(H, R, R * 0.86, 0.06); y.qosh(t, lod < 2 ? 16 : lod < 4 ? 7 : 4, 0, true);
    const m = 5 + Math.floor(r() * 2), f0 = r() * 6.28;
    for (let i = 0; i < m; i++) {
      const b = nuqta(t, oral(0.86, 1)), d = yoq(V(0, 1, 0), oral(0.62, 0.98), f0 + i / m * 6.283 + oral(-0.3, 0.3)), L = oral(0.65, 1.15), a = shox(b.p, d, L, R * 0.62, R * 0.40, 5, 0.20, 0.10), o = a[a.length - 1]; o.r *= 1.55; a[a.length - 2].r *= 1.18; a.push({ p: o.p.clone().addScaledVector(a.oxir, 0.10), r: o.r * 0.9 }); a.forEach((v, k) => { v.g = f => 0.07 * Math.sin(f * 3 + k + g1) + 0.05 * Math.sin(f * 7 + k * 2); }); y.qosh(a, lod < 2 ? 10 : lod < 4 ? 5 : 3, 0, lod < 4);
      const k0 = 15 + Math.floor(r() * 9); for (let k = 0; k < k0; k++) { const e = yoq(a.oxir.clone().add(V(0, 0.55, 0)).normalize(), oral(0.12, 1.02), k * 2.4 + r()); novda(o.p.clone().addScaledVector(e, o.r * 0.7), e, oral(0.95, 2.25), oral(0.0065, 0.0125), 1 + Math.floor(r() * 4)); }
      for (let k = 0; k < 4; k++) { const q = nuqta(a, oral(0.3, 0.9)); novda(q.p, yoq(q.d, oral(0.6, 1.1), r() * 6.28), oral(0.4, 1.1), 0.006, 2); }
    }
  } else {
    // chinor: shu qoida, faqat tanasi yo'g'onroq, shoxlari uzunroq va yotiqroq (keng toj)
    const ch = tur === 'chinor', H = ch ? oral(8.0, 9.4) : oral(7.2, 8.8), R = ch ? oral(0.22, 0.27) : oral(0.17, 0.215), t = tana(H * (ch ? 0.33 : 0.36), R, R * 0.80, 0.035), uz = shox(t[t.length - 1].p, t.oxir, H * 0.56, R * 0.80, 0.018, 12, 0.13, 0.05); uz.forEach((v, k) => { v.g = f => qov(f, 1) * (1 - k / 12); }); y.qosh(t.concat(uz.slice(1)), [16, 9, 7, 5, 4][lod]);
    const kichik = (a, son, L0, qat) => { for (let k = 0; k < son; k++) { const q = nuqta(a, oral(0.22, 1)), d = yoq(q.d, oral(0.45, 0.95), k * 2.4 + r() * 1.5); d.y += 0.12; d.normalize(); const L = L0 * oral(0.6, 1.15); if (qat === 0) novda(q.p, d, L, Math.min(q.r * 0.75, 0.0085), 3 + Math.floor(r() * 3)); else { const s = shox(q.p, d, L, Math.min(q.r * 0.7, 0.030), 0.006, 6, 0.24, 0.05); if (lod < 3) y.qosh(s, lod < 2 ? 5 : 3); kichik(s, 6 + Math.floor(r() * 3), L * 0.52, 0); } } };
    const m = 9 + Math.floor(r() * 3), f0 = r() * 6.28;
    for (let i = 0; i < m; i++) { const b = nuqta(uz, 0.02 + 0.80 * Math.pow(i / m, 0.9)), d = yoq(V(0, 1, 0), oral(ch ? 0.86 : 0.75, ch ? 1.22 : 1.08) * (1 - 0.35 * i / m), f0 + i * 2.4 + oral(-0.25, 0.25)), L = H * oral(ch ? 0.36 : 0.27, ch ? 0.47 : 0.40) * (1 - (ch ? 0.45 : 0.55) * i / m), a = shox(b.p, d, L, b.r * oral(0.50, 0.64), 0.011, 9, 0.20, 0.075); if (lod < 4 || !yp) y.qosh(a, lod < 2 ? 7 : 4 - (lod > 2)); kichik(a, Math.round(5 + L * 1.7), Math.max(0.55, L * 0.42), 1); }
    kichik(uz, 7, 0.9, 1);
  }
  return { yogon: y.yasa(), ingichka: n.i.length ? n.yasa() : null, yaproq: yp ? yp.yasa() : null };
}

const POSTLOQ = { olcham: 1024, metr: 1, balandlik: 0.02, aoKuch: 55, nom: 'postloq', kod: `
  void sirt(vec2 uv, out float h, out vec3 rang, out float gadir) {
    float b = tfbm(uv + 0.17, 32.0, 5, 0.6), a = tfbm(uv, 5.0, 4, 0.55), c = tfbm(uv, 180.0, 2, 0.7); vec2 p = uv + vec2(b - 0.5, (a - 0.5) * 0.5) * 0.045;
    vec4 v = tvorC(p, vec2(17.0, 5.0), 3.0), w = tvorC(p, vec2(46.0, 15.0), 9.0); float yir = smoothstep(0.0, 0.34, v.y), may = smoothstep(0.0, 0.4, w.y);
    h = 0.0115 * yir * (0.6 + 0.4 * v.w) + 0.0034 * may + 0.0024 * b + 0.0012 * c;
    rang = mix(vec3(0.062, 0.050, 0.040), mix(vec3(0.165, 0.140, 0.115), vec3(0.235, 0.215, 0.190), v.z), yir * (0.45 + 0.55 * may)) * (0.76 + 0.5 * b); rang = mix(rang, vec3(0.150, 0.155, 0.095), 0.25 * smoothstep(0.62, 0.8, a)); gadir = 0.93;
  }` };

export class Daraxtlar {
  constructor(renderer) {
    this.T = plitka(renderer, POSTLOQ); this.guruh = new THREE.Group(); this.guruh.name = 'daraxtlar'; this.qattiq = []; this.ingichka = [];
    this.uPiksel = { value: 1 / 900 };       // bitta pikselning burchak kattaligi (kamera burchagidan)
    const yM = ot => sirtMat({ kalit: 'postloq' + (ot ? '-ot' : ''), roughness: 1, uniforms: { tA: { value: this.T.A }, tN: { value: this.T.N } },
      vbosh: (ot ? OT_V : '') + 'attribute vec3 aU, aQ; varying vec3 vU, vQ; varying float vH;', vkod: `${ot ? OT_K : ''}vU = aU; vH = position.y; vQ = aQ;
        #ifdef USE_INSTANCING
          vQ = mat3(instanceMatrix) * vQ;
        #endif`,
      bosh: (ot ? OT_B : '') + 'varying vec3 vU, vQ; varying float vH; uniform sampler2D tA, tN;',
      kod: `${ot ? OT_F : ''}vec4 a = texture2D(tA, vU.xy * vec2(0.34, 0.75)), n = texture2D(tN, vU.xy * vec2(0.34, 0.75)); a.rgb *= a.rgb; n.xy = n.xy * 2.0 - 1.0; float k = texture2D(tA, vU.xy * vec2(0.13, 0.21) + 0.4).a, ing = smoothstep(0.018, 0.09, vU.z);
        float oq = smoothstep(1.34, 1.27, vH + (k - 0.5) * 0.22 + (a.a - 0.5) * 0.05) * mix(0.50, 1.0, smoothstep(0.16, 0.42, a.a + (k - 0.35) * 0.9 + 0.14)); vec3 rang = a.rgb * mix(vec3(0.90, 0.80, 0.72), vec3(1.0), ing) * (0.8 + 0.5 * k); rang = mix(rang, vec3(0.70, 0.69, 0.655) * (0.72 + 0.4 * a.a), oq * 0.94);
        rang = mix(rang, vec3(0.22, 0.175, 0.125), 0.75 * smoothstep(0.30, 0.02, vH + (k - 0.5) * 0.25)); vec3 Q = normalize(vQ), Y = cross(Q, S.N); S.N = normalize(S.N + (Y * n.x + Q * n.y) * ing * mix(1.0, 0.72, oq)); S.rang = rang; S.gadir = n.b; S.ao = mix(1.0, n.a, ing);` }); this.yM = yM(false); this.yO = yM(true);
    this.uTexel = { value: 0.012 };
    const nK = 'float k = fract(vU.y * 3.1 + vU.x * 7.7); S.rang = mix(vec3(0.115, 0.080, 0.056), vec3(0.185, 0.145, 0.110), k) * 0.95; S.ao = 0.85;', n = ingichkaMat('novda', this.uPiksel, this.uTexel, nK, { shamol: true }); this.nM = n.m; this.nS = n.s; this.nO = ingichkaMat('novda', this.uPiksel, this.uTexel, nK, { shamol: true, otish: true }).m;
    // barg: ustki yuzi to'q va yaltiroq, osti och; quyosh orqasidan tushsa sarg'ish-yashil nur o'tadi. vB = (tasodif, shox-shabba ichidagi qorong'ilik)
    const bM = ot => { const m = sirtMat({ kalit: 'yaproq' + (ot ? '-ot' : ''), arzon: true, roughness: 0.5, side: THREE.DoubleSide, vbosh: (ot ? OT_V : '') + 'attribute vec2 aB; varying vec2 vB; varying float vTus; ' + SHAMOL, vkod: (ot ? OT_K : '') + 'transformed += shamol(position, instanceMatrix); vB = aB; vTus = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);', bosh: (ot ? OT_B : '') + 'varying vec2 vB; varying float vTus; ' + SHOVQIN_GLSL,
      kod: `${ot ? OT_F : ''}S.N = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)); float x = vB.x, x2 = fract(x * 37.7), sar = smoothstep(0.93 - 0.05 * vTus, 0.985, x); vec3 r1 = mix(vec3(0.034, 0.062, 0.017), vec3(0.074, 0.104, 0.027), x2); r1 *= mix(vec3(0.92, 1.0, 1.05), vec3(1.16, 1.03, 0.85), vTus); r1 = mix(r1, vec3(0.255, 0.190, 0.034), sar);
        bOtkaz = mix(vec3(0.120, 0.185, 0.022), vec3(0.165, 0.205, 0.030), x2) * mix(vec3(1.0), vec3(1.12, 1.0, 0.8), vTus); bOtkaz = mix(bOtkaz, vec3(0.42, 0.29, 0.04), sar); if (!gl_FrontFacing) { r1 = mix(r1, vec3(0.105, 0.128, 0.070), 0.55); S.gadir = 0.70; } else S.gadir = 0.44 + 0.14 * x2; S.rang = r1; S.ao = vB.y; bOtkaz *= 0.55 + 0.45 * vB.y;` });
      m.defines = { ...m.defines, BARGLI: '' }; return m; }; this.bM = bM(false); this.bO = bM(true);
    this.bS = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    this.andoza = new Map(); this.yoz = false; this.royxat = []; this.h0 = new Map(); this.h1 = new Map(); this.h2 = new Map(); this.yogonlar = []; this.yolak = YOLAK.slice(); this.otish = true;      // otish: ko'rinishlar almashganda ikkalasi birga turadi (o'z shaderi bor: tayyor bo'lguncha false)
  }
  andozaOl(tur, k, lod) { const n = tur + k + '-' + lod; if (!this.andoza.has(n)) this.andoza.set(n, daraxtYasa(k * 31 + (tur === 'tut' ? 5 : 77), tur, { yoz: this.yoz, lod })); return this.andoza.get(n); }
  // royxat: [{x, y, h, tur, k, bur, m}] (xarita koordinatasi, h: yer balandligi, k: qaysi andoza, m: masshtab)
  qoy(royxat) {
    for (const d of royxat) { const s = d.m || 1; d.M = new THREE.Matrix4().compose(V(d.x, d.h || 0, -d.y), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, d.bur || 0, 0)), V(s, s * (d.my || 1), s)); d.bal = (d.tur === 'tut' ? 5 : 10) * s * (d.my || 1); d.n = d.tur + '|' + d.k + '|'; this.royxat.push(d); }
  }
  // Hamma andoza oldindan yasaladi: yurish paytida kadr to'xtab qolmasin. h0: ko'rinadigan nusxalar, h1: soya xaritasi uchun, h2: aniqligi almashayotganlar (har nusxaning o'z ulushi bor)
  // bosh: true bo'lsa, andozaning shakli videokartaga ketgach bu yerdagi nusxasi bo'shatiladi
  // lodlar: qaysi pog'onalar yasaladi. Kichigi keyin yasalsa, ungacha eng yaqin daraxt ham lodlar[0] bilan chiziladi (engKichik)
  async tayyorla(ulush = null, bosh = false, lodlar = [0, 1, 2, 3, 4]) {
    let n0 = 0; const son = new Map(), ket = function () { this.array = null; }; for (const d of this.royxat) son.set(d.n, (son.get(d.n) || 0) + 1);
    for (const [n, m] of son) for (const lod of lodlar) { if (ulush) await ulush((n0 += 1) / (son.size * lodlar.length)); if (this.h2.has(n + lod)) continue;
      const [tur, k] = n.split('|'), A = this.andozaOl(tur, +k, lod); if (bosh) for (const g of [A.yogon, A.ingichka, A.yaproq]) if (g) { if (!g.boundingSphere) g.computeBoundingSphere(); for (const x in g.attributes) g.attributes[x].onUpload(ket); if (g.index) g.index.onUpload(ket); }
      for (const [h, soya] of [[this.h0, false], [this.h1, true]]) {
        const I = new THREE.InstancedBufferAttribute(new Float32Array(m * 16), 16), a = [];
        for (const [g, mat, nom, sm] of [[A.yogon, this.yM, 'yogon', null], [A.ingichka, this.nM, 'novda', this.nS], [A.yaproq, this.bM, 'yaproq', this.bS]]) {
          if (!g) continue; const o = new THREE.InstancedMesh(g, mat, 1); o.instanceMatrix = I; o.count = 0; o.visible = false; o.frustumCulled = false; o.name = nom; if (sm) o.userData.soyaMat = sm; if (!soya) { this.guruh.add(o); if (!sm) this.yogonlar.push(o); } a.push(o); }
        h.set(n + lod, { a, I, r: [], iz: '' });
      }
      { const I = new THREE.InstancedBufferAttribute(new Float32Array(m * 16), 16), W = new THREE.InstancedBufferAttribute(new Float32Array(m), 1), a = []; for (const [g, mat, nom] of [[A.yogon, this.yO, 'yogon'], [A.ingichka, this.nO, 'novda'], [A.yaproq, this.bO, 'yaproq']]) { if (!g) continue; const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.setAttribute('aOt', W); q.boundingSphere = g.boundingSphere; const o = new THREE.InstancedMesh(q, mat, 1); o.instanceMatrix = I; o.count = 0; o.visible = false; o.frustumCulled = false; o.name = nom + '-otish'; o.userData.kechroq = !this.otish; this.guruh.add(o); if (mat === this.yO) this.yogonlar.push(o); a.push(o); }
        this.h2.set(n + lod, { a, I, W, w: [], r: [], iz: '' }); }
    }
    this.engKichik = Math.min(this.engKichik ?? POG, ...lodlar);
  }
  _tola(h) {
    const n = h.r.length, iz = h.r.join(); if (iz !== h.iz) { h.iz = iz; for (let j = 0; j < n; j++) this.royxat[h.r[j]].M.toArray(h.I.array, j * 16); h.I.needsUpdate = true; } if (h.W && n) { h.W.array.set(h.w); h.W.needsUpdate = true; }
    for (const o of h.a) { o.count = n; o.visible = n > 0; }
  }
  // Har kadrda: faqat kamera ko'radigan daraxtlar, masofasiga mos aniqlikda
  yangila(camera, hamma = false) {      // hamma: atrof aksi olinayotganda orqadagisi ham kerak, lekin sodda ko'rinishda (aks 512 nuqtali)
    MP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); FR.setFromProjectionMatrix(MP); const c = camera.position, Y = this.yolak; for (const h of this.h0.values()) h.r.length = 0; for (const h of this.h2.values()) h.r.length = h.w.length = 0; const kor = hamma ? null : this.kor, E = this.engKichik || 0;      // kor: shu joydan ko'rinadigan daraxtlar (korinish.js), bo'lmasa hammasi
    this.royxat.forEach((d, i) => { if (kor && !kor[i]) return;
      const u = Math.hypot(d.x - c.x, d.y + c.z); if (u > UZOQ) return; SH.center.set(d.x, (d.h || 0) + d.bal * 0.55, -d.y); SH.radius = d.bal * 0.72; if (!hamma && !FR.intersectsSphere(SH)) return;
      let l = 0; while (l < POG - 1 && u > CHEGARA[l]) l++; if (hamma) { this.h0.get(d.n + Math.max(2, l)).r.push(i); return; } if (l < E) l = E; if (!this.otish) { this.h0.get(d.n + l).r.push(i); return; } const j = l > E && u - CHEGARA[l - 1] < Y[l - 1] ? l - 1 : l < POG - 1 && CHEGARA[l] - u < Y[l] ? l : -1, qosh = (k, w) => { const h = this.h2.get(d.n + k); h.r.push(i); h.w.push(w); };
      if (j >= 0) { const w = Math.min(0.999, Math.max(0.001, (CHEGARA[j] + Y[j] - u) / (2 * Y[j]))); qosh(j, w); qosh(j + 1, -w); } else if (u > UZOQ - SONISH) qosh(l, Math.max(0.001, (UZOQ - u) / SONISH)); else this.h0.get(d.n + l).r.push(i);
    });
    for (const h of this.h0.values()) this._tola(h); for (const h of this.h2.values()) this._tola(h);
  }
  // Soya xaritasi ichiga soyasi tushadigan daraxtlar (kam: quyosh tomondan qaragan kamera)
  soyaRoyxat(kam, lod) {
    const qattiq = [], barg = []; for (const h of this.h1.values()) h.r.length = 0;
    this.royxat.forEach((d, i) => { W.set(d.x, (d.h || 0) + d.bal * 0.5, -d.y).applyMatrix4(kam.matrixWorldInverse); const R = d.bal * 0.72; if (W.x > kam.left - R && W.x < kam.right + R && W.y > kam.bottom - R && W.y < kam.top + R) this.h1.get(d.n + Math.max(lod, this.engKichik || 0)).r.push(i); });
    for (const h of this.h1.values()) { this._tola(h); if (h.r.length) for (const o of h.a) (o.userData.soyaMat ? barg : qattiq).push(o); }
    return { qattiq, barg };
  }
}
