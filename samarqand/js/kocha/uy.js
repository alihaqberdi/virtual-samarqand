// Ko'cha: ko'cha bo'yidagi uylar, devor, darvoza va do'kon oldi. Uylarning tarhi (joyi va o'lchami) shahar ma'lumotidan (OSM), balandligi,
// derazasi, tomi va hovli devori rekonstruksiya: Samarqand mahallasidagi odatiy uy. Yozuv, do'kon nomi va marka yo'q.
// Deraza va eshik devorda chindan o'yilgan (12 sm ichkarida): soyasi va chuqurligi yorug'likdan o'zi chiqadi.
import * as THREE from 'three';
import { sirtMat, tasodif, SHOVQIN_GLSL } from './yadro.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Material bo'yicha yig'iladigan quruvchi. Atributlar: aST (metrda: eni, bo'yi), aTan (tasodif, qo'shimcha), aR (rang)
// O'sib boradigan sonlar qatori: oddiy massiv har songa 8 bayt oladi va yuklanishda yuzlab MB axlat qoldirardi
class Oqim {
  constructor(T, n = 3072) { this.T = T; this.d = new T(n); this.length = 0; }
  push(...v) { const n = this.length + v.length; if (n > this.d.length) { const d = new this.T(Math.max(n, this.d.length * 2)); d.set(this.d); this.d = d; } for (let i = 0; i < v.length; i++) this.d[this.length + i] = v[i]; return this.length = n; }
  ol() { return this.d.slice(0, this.length); }
}

export class Quruvchi {
  constructor() { this.b = {}; }
  _b(k) { return this.b[k] || (this.b[k] = { p: new Oqim(Float32Array), n: new Oqim(Float32Array), s: new Oqim(Float32Array), a: new Oqim(Float32Array), r: new Oqim(Float32Array), i: new Oqim(Uint32Array) }); }
  tort(k, P, st, r = [1, 1, 1], a = [0, 0], nor = null) {
    const B = this._b(k), o = B.p.length / 3, n = nor || new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[3], P[0])).normalize();
    for (let i = 0; i < 4; i++) { B.p.push(P[i].x, P[i].y, P[i].z); B.n.push(n.x, n.y, n.z); B.s.push(st[i][0], st[i][1]); B.a.push(a[0], a[1]); B.r.push(r[0], r[1], r[2]); }
    B.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // Quti: o markaz, X Y Z yarim o'qlari (Vector3, uzunligi yarim o'lcham)
  quti(k, o, X, Y, Z, r, a) {
    const c = (i, j, l) => o.clone().addScaledVector(X, i).addScaledVector(Y, j).addScaledVector(Z, l), lx = X.length() * 2, ly = Y.length() * 2, lz = Z.length() * 2, uv = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
    const q = X.clone().cross(Y).dot(Z) > 0 ? 1 : -1, T = (P, w, h) => this.tort(k, q > 0 ? P : [P[1], P[0], P[3], P[2]], uv(w, h), r, a);
    T([c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)], lx, ly); T([c(1, -1, -1), c(-1, -1, -1), c(-1, 1, -1), c(1, 1, -1)], lx, ly);
    T([c(1, -1, 1), c(1, -1, -1), c(1, 1, -1), c(1, 1, 1)], lz, ly); T([c(-1, -1, -1), c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1)], lz, ly);
    T([c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1), c(-1, 1, -1)], lx, lz); T([c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), c(-1, -1, 1)], lx, lz);
  }
  quvur(k, nuq, r, tomon, rang, a = [0, 0]) {
    const B = this._b(k), N = nuq.length, bosh = B.p.length / 3; let nor = null, L = 0; const T = V(), W = V(), e = V();
    for (let j = 0; j < N; j++) { T.subVectors(nuq[Math.min(N - 1, j + 1)], nuq[Math.max(0, j - 1)]).normalize(); if (j) L += nuq[j].distanceTo(nuq[j - 1]); if (!nor) nor = Math.abs(T.y) < 0.8 ? V(0, 1, 0) : V(1, 0, 0); nor = nor.clone().addScaledVector(T, -nor.dot(T)).normalize(); W.crossVectors(T, nor);
      for (let i = 0; i <= tomon; i++) { const f = i / tomon * 6.2831853; e.set(0, 0, 0).addScaledVector(nor, Math.cos(f)).addScaledVector(W, Math.sin(f)); B.p.push(nuq[j].x + e.x * r, nuq[j].y + e.y * r, nuq[j].z + e.z * r); B.n.push(e.x, e.y, e.z); B.s.push(i / tomon * 6.28 * r, L); B.a.push(a[0], a[1]); B.r.push(...rang); } }
    const w = tomon + 1; for (let j = 0; j < N - 1; j++) for (let i = 0; i < tomon; i++) { const x = bosh + j * w + i, y = x + w; B.i.push(x, x + 1, y + 1, x, y + 1, y); }
  }
  yasa(M) {
    const G = new THREE.Group(); for (const k in this.b) { const q = this.b[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.p.ol(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.n.ol(), 3)); g.setAttribute('aST', new THREE.BufferAttribute(q.s.ol(), 2)); g.setAttribute('aTan', new THREE.BufferAttribute(q.a.ol(), 2)); g.setAttribute('aR', new THREE.BufferAttribute(q.r.ol(), 3)); { const i = q.i.ol(); g.setIndex(new THREE.BufferAttribute(q.p.length > 196600 ? i : new Uint16Array(i), 1)); } const m = new THREE.Mesh(g, M[k]); m.name = k; G.add(m); }
    return G;
  }
}

const UV = { vbosh: 'attribute vec2 aST, aTan; attribute vec3 aR; varying vec2 vST, vTan; varying vec3 vR;', vkod: 'vST = aST; vTan = aTan; vR = aR;' };
const UB = 'varying vec2 vST, vTan; varying vec3 vR; uniform sampler2D tB, tBN;' + SHOVQIN_GLSL + `
  float fb(vec2 p, int n) { float s = 0.0, a = 0.5, t = 0.0; for (int i = 0; i < n; i++) { s += a * qiymat(p); t += a; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 19.1; a *= 0.52; } return s / t; }
  void oqlar(vec3 N, out vec3 T, out vec3 B) { T = abs(N.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), N)); B = cross(N, T); }`;

export function uyMat(T) {
  const u = { tB: { value: T.beton.A }, tBN: { value: T.beton.N }, uIch: { value: 0 } }, M = {};
  // suvoq: eski bo'yoq qatlamlari, ko'chgan joyida loy suvoq va g'isht, pastida nam va sho'r, tomchi izlari
  M.suvoq = sirtMat({ kalit: 'suvoq', ...UV, side: THREE.DoubleSide, roughness: 0.93, uniforms: u, bosh: UB, kod: `
    vec2 p = vST + vTan.x * 37.0; float h = vST.y; vec4 a = texture2D(tB, p * 0.62), n = texture2D(tBN, p * 0.62), a2 = texture2D(tB, p * 0.17 + 0.3); n.xy = n.xy * 2.0 - 1.0; a.rgb *= a.rgb; a2.rgb *= a2.rgb;
    float f1 = fb(p * 0.55, 5), f2 = fb(p * 2.3 + 7.0, 5), f3 = fb(p * 9.0 + 3.0, 4), iz = fb(vec2(p.x * 6.5, p.y * 0.55 + 3.0), 4);
    vec3 rang = vR * (0.80 + 0.30 * a2.g / 0.36) * (0.86 + 0.32 * (f1 - 0.5) + 0.20 * (f2 - 0.5)); rang *= mix(vec3(1.0), a.rgb / 0.34, 0.22);
    float pn = min(vTan.y, 1.0), eski = smoothstep(0.60, 0.64, f2 * 0.55 + f1 * 0.45 + 0.03 * (f3 - 0.5) - 0.05 * pn); rang = mix(rang, mix(vR * 0.80, vec3(0.47, 0.465, 0.43), 0.55) * (0.8 + 0.4 * f3), eski * 0.50);      // ostidan eski bo'yoq
    float pas = smoothstep(1.15, 0.0, h), kk = f1 * 0.42 + f2 * 0.40 + 0.18 * f3 + 0.17 * pas * pas - 0.075 * pn, kochgan = smoothstep(0.655, 0.675, kk), chuqur = smoothstep(0.735, 0.750, kk);
    vec3 loy = mix(vec3(0.255, 0.195, 0.130), vec3(0.345, 0.275, 0.190), f3) * (0.8 + 0.5 * a.a); vec2 gi = vec2(vST.x / 0.26, vST.y / 0.075); gi.x += 0.5 * mod(floor(gi.y), 2.0); vec2 gf = fract(gi), gn = floor(gi); float chok = smoothstep(0.02, 0.05, min(gf.x, 1.0 - gf.x) * 1.0) * smoothstep(0.06, 0.16, min(gf.y, 1.0 - gf.y));
    vec3 gish = mix(vec3(0.36, 0.30, 0.235), mix(vec3(0.41, 0.215, 0.125), vec3(0.50, 0.31, 0.19), xesh(gn + 3.0)) * (0.7 + 0.6 * f3), chok); rang = mix(rang, loy, kochgan); rang = mix(rang, gish, chuqur);
    float lab = smoothstep(0.625, 0.655, kk) * (1.0 - kochgan) + smoothstep(0.715, 0.735, kk) * (1.0 - chuqur) * kochgan; rang *= 1.0 - 0.10 * lab;
    float tom = smoothstep(0.52, 0.78, iz) * smoothstep(0.2, 2.6, h) * (0.30 - 0.16 * pn); rang *= 1.0 - tom * vec3(0.75, 0.9, 1.0);                                             // tomdan oqqan suv izi
    float nam = smoothstep(0.62, 0.05, h + (f2 - 0.5) * 0.9), shor = smoothstep(0.10, 0.0, abs(h + (f2 - 0.5) * 0.8 - 0.62)) * smoothstep(0.45, 0.7, f3); rang *= 1.0 - 0.42 * nam; rang = mix(rang, vec3(0.60, 0.585, 0.55), shor * 0.30); rang = mix(rang, vec3(0.265, 0.212, 0.150), 0.70 * smoothstep(0.26, 0.0, h + (f3 - 0.5) * 0.22));
    float yo = 1.0 - smoothstep(0.004, 0.016, abs(fb(p * 0.9 + 31.0, 5) - 0.5) / (0.6 + f2)); yo *= smoothstep(0.60, 0.70, fb(p * 0.35 + 50.0, 3)) * (0.55 - 0.40 * pn); rang *= 1.0 - 0.55 * yo;                 // ingichka yoriq
    if (vTan.y > 1.5) { // yodgorlik oldidagi kichik bino (kassa, navbatchi xonasi): toza pishiq g'isht, uzoqda g'isht va chok bir tusga qo'shiladi
      vec2 k = vec2(vST.x / 0.26, vST.y / 0.077); k.x += 0.5 * mod(floor(k.y), 2.0); vec2 kf = fract(k); float yq = 1.0 - smoothstep(14.0, 46.0, length(wP - cameraPosition)), ck = smoothstep(0.0, 0.055, min(kf.x, 1.0 - kf.x)) * smoothstep(0.0, 0.17, min(kf.y, 1.0 - kf.y));
      rang = vR * (0.90 + 0.20 * f1) * mix(1.0, 0.80 + 0.40 * xesh(floor(k) + 3.0), yq) * mix(1.0, a.g / 0.36, 0.18); rang = mix(rang, vec3(0.47, 0.42, 0.34), 0.60 * mix(0.22, 1.0 - ck, yq)); rang *= 1.0 - 0.22 * smoothstep(0.75, 0.0, h + (f2 - 0.5) * 0.5); eski = kochgan = chuqur = lab = yo = 0.0; }
    vec3 X, Y; oqlar(S.N, X, Y); vec2 q = n.xy * mix(0.55, 0.9, kochgan); S.N = normalize(S.N + X * q.x + Y * (q.y + 0.35 * lab - 0.25 * chuqur * (1.0 - chok)));
    S.rang = rang; S.gadir = 0.94 - 0.05 * eski; S.ao = mix(1.0, n.a, 0.6) * (1.0 - 0.25 * lab) * (1.0 - 0.6 * yo);` });
  // bo'yalgan yog'och va metall (rom, eshik, darvoza, panjara, quvur). vTan.y: 0 yog'och, 1 metall, 2 rux tunuka
  M.boyoq = sirtMat({ kalit: 'boyoq', ...UV, side: THREE.DoubleSide, roughness: 0.6, uniforms: u, bosh: UB, kod: `
    vec3 X0, Y0; oqlar(S.N, X0, Y0); vec2 p = (abs(S.N.y) > 0.7 ? wP.xz : vec2(dot(wP, X0), wP.y)) + floor(vTan.x * 7.0) * 3.7; vec4 a = texture2D(tB, p * 1.3), n = texture2D(tBN, p * 1.3); float f1 = fb(p * 3.1, 4), f2 = fb(p * vec2(26.0, 5.0), 4), met = step(0.5, vTan.y), rux = step(1.5, vTan.y); n.xy = n.xy * 2.0 - 1.0;
    vec3 rang = vR * (0.78 + 0.45 * f1); float ko = smoothstep(0.675 + 0.03 * met, 0.735 + 0.03 * met, f1 * 0.6 + f2 * 0.4 + 0.10 * smoothstep(0.5, 0.0, wP.y - 0.2)); rang = mix(rang, mix(vec3(0.24, 0.185, 0.13) * (0.7 + 0.6 * f2), vec3(0.105, 0.046, 0.023) * (0.6 + 0.9 * a.a), met), ko * (1.0 - rux) * mix(1.0, 0.8, met));
    rang = mix(rang, vec3(0.30, 0.245, 0.175), 0.28 * smoothstep(0.40, 0.75, S.N.y) + 0.25 * smoothstep(0.55, 0.0, wP.y - 0.2) * a.a); vec3 X, Y; oqlar(S.N, X, Y); S.N = normalize(S.N + (X * n.x + Y * n.y) * mix(0.30, 0.12, met)); S.rang = rang; S.metal = rux * 0.65; S.gadir = mix(mix(0.62, 0.42, met), 0.9, ko) + 0.12 * rux;` });
  // deraza oynasi: ichida qorong'i xona va parda, ustida ko'chaning aksi
  M.oyna = sirtMat({ kalit: 'derazaOyna', ...UV, side: THREE.DoubleSide, roughness: 0.05, uniforms: u, bosh: UB + ' uniform float uIch;', kod: `
    float r = fract(vTan.x * 7.3), bur = sin(vST.x * 38.0 + 3.0 * sin(vST.x * 7.0 + vTan.x * 20.0)) * 0.5 + 0.5, parda = step(0.30, r) * smoothstep(0.02, 0.05, abs(vST.x - vTan.y * 0.5) - 0.18 * step(0.62, r)); vec3 ich = mix(vec3(0.012, 0.011, 0.010), vec3(0.20, 0.19, 0.17) * (0.40 + 0.55 * bur), parda); ich *= 0.45 + 0.55 * smoothstep(0.0, 0.5, vST.y);
    float k = fb(vST * 2.0 + vTan.x * 9.0, 4); S.rang = ich + vec3(0.03, 0.026, 0.02) * smoothstep(0.55, 0.8, k); S.gadir = 0.045 + 0.10 * smoothstep(0.5, 0.8, k); S.N = normalize(S.N + vec3(sin(vST.x * 5.0 + r * 9.0), sin(vST.y * 4.0 + r * 5.0), 0.0) * 0.006); S.ao = 0.9; S.em = vec3(1.0, 0.62, 0.30) * uIch * step(0.42, fract(vTan.x * 3.7)) * (0.35 + 0.65 * bur * parda);` });
  // do'kon oynasi: ichida tokcha va rangli narsalar (yozuvsiz)
  M.vitrina = sirtMat({ kalit: 'vitrina', ...UV, side: THREE.DoubleSide, roughness: 0.05, uniforms: u, bosh: UB + ' uniform float uIch;', kod: `
    vec3 dv = normalize(wP - cameraPosition), X, Y; oqlar(S.N, X, Y); float ch = 0.75; vec2 p = vST + vec2(dot(dv, X), dot(dv, Y)) / max(0.15, -dot(dv, S.N)) * ch; float qat = floor(p.y / 0.36), y = fract(p.y / 0.36) * 0.36; float w = 0.07 + 0.09 * xesh(vec2(qat, 5.0)); float i = floor(p.x / w); vec3 r = xesh3(vec2(i, qat) + 9.0); float x = fract(p.x / w);
    float bor = step(0.035, y) * step(y, 0.12 + 0.17 * r.x) * step(0.06, x) * step(x, 0.94) * step(0.12, r.y); vec3 c = 0.5 + 0.5 * cos(6.2832 * (r.z + vec3(0.0, 0.33, 0.67))); c = mix(c, vec3(0.75, 0.68, 0.56), 0.62) * (0.6 + 0.4 * sin(x * 3.14)); c = mix(c, c * 1.8 + 0.15, step(0.10, y) * step(y, 0.16) * step(0.5, r.y));
    vec3 ich = mix(vec3(0.018, 0.016, 0.014), c * 0.16, bor); ich = mix(ich, vec3(0.10, 0.085, 0.065), step(y, 0.025)); ich *= smoothstep(-0.5, 0.6, p.y) * (0.6 + 0.4 * smoothstep(2.4, 1.4, p.y)); S.rang = ich; S.gadir = 0.045 + 0.08 * smoothstep(0.55, 0.8, fb(vST * 1.6, 4)); S.ao = 0.9; S.em = ich * vec3(1.0, 0.86, 0.66) * uIch * 6.0;` });
  // shifer tom: to'lqinli asbest-sement taxta, chang va mox. vTan.y: 0 shifer, 1 profnastil (vR rangida)
  M.tom = sirtMat({ kalit: 'tom', ...UV, side: THREE.DoubleSide, roughness: 0.92, uniforms: u, bosh: UB, kod: `
    float prof = step(0.5, vTan.y), to = mix(0.15, 0.20, prof), f = vST.x / to * 6.2832, uz = length(wP - cameraPosition), kuch = smoothstep(70.0, 22.0, uz), q = mix(cos(f), clamp(cos(f) * 5.0, -1.0, 1.0) * step(abs(sin(f)), 0.75), prof); vec2 t = vec2(floor(vST.x / 1.05), floor(vST.y / 1.45)); vec3 r = xesh3(t + vTan.x * 13.0); float f1 = fb(vST * 0.8 + vTan.x * 5.0, 5), f2 = fb(vST * vec2(5.0, 1.4) + 9.0, 5);
    vec3 X, Y; oqlar(S.N, X, Y); vec3 TX = normalize(cross(S.N, vec3(0.0, 1.0, 0.0)) + 1e-5); vec3 rang = mix(vec3(0.335, 0.325, 0.305) * (0.70 + 0.42 * r.x), vR * (0.85 + 0.3 * f1), prof); rang *= 0.78 + 0.42 * f2; rang = mix(rang, vec3(0.155, 0.150, 0.090), (1.0 - prof) * 0.55 * smoothstep(0.52, 0.75, f1) * (0.5 + 0.5 * sin(f))); rang *= 1.0 - 0.30 * (0.5 - 0.5 * sin(f)) * kuch;
    float bir = fract(vST.y / 1.45); rang *= 1.0 - 0.45 * smoothstep(0.045, 0.0, bir) * (1.0 - prof); float yon = fract(vST.x / 1.05); rang *= 1.0 - 0.25 * smoothstep(0.02, 0.0, yon) * (1.0 - prof); S.N = normalize(S.N - TX * q * 0.85 * kuch); S.rang = rang; S.gadir = mix(0.95, 0.45, prof); S.metal = 0.0; S.ao = 1.0 - 0.35 * (0.5 - 0.5 * sin(f)) * kuch;` });
  // beton: poydevor, devor usti, simyog'och
  M.beton = sirtMat({ kalit: 'uyBeton', ...UV, side: THREE.DoubleSide, roughness: 0.95, uniforms: u, bosh: UB, kod: `
    vec2 p = vST + vTan.x * 11.0; vec4 a = texture2D(tB, p * 0.5), n = texture2D(tBN, p * 0.5); a.rgb *= a.rgb; n.xy = n.xy * 2.0 - 1.0; float f = fb(p * 0.9, 4), h = wP.y - 0.2; vec3 rang = a.rgb * vR * (0.66 + 0.62 * f); rang *= 1.0 - 0.35 * smoothstep(0.45, 0.0, h) * step(abs(S.N.y), 0.5);
    rang = mix(rang, vec3(0.240, 0.190, 0.135) * (0.7 + 0.6 * a.a), max(0.60 * smoothstep(0.24, 0.0, h + (f - 0.5) * 0.25), 0.30 * smoothstep(0.7, 1.0, S.N.y) * f * 1.6)); rang *= 1.0 - 0.35 * smoothstep(0.55, 0.75, fb(vec2(p.x * 9.0, p.y * 0.8), 3)) * smoothstep(0.5, 0.2, abs(S.N.y)); vec3 X, Y; oqlar(S.N, X, Y); S.N = normalize(S.N + (X * n.x + Y * n.y) * 0.8); S.rang = rang; S.gadir = 0.93; S.ao = n.a;` });
  // meva va mayda mol: oddiy bo'yoq. vTan.y = 1: ustma-ust dumaloq meva
  M.mol = sirtMat({ kalit: 'mol', ...UV, side: THREE.DoubleSide, roughness: 0.55, uniforms: u, bosh: UB, kod: `float f = fb(vST * 30.0 + vTan.x * 40.0, 3); S.rang = vR * (0.75 + 0.5 * f); S.gadir = 0.55; if (vTan.y > 0.5) { vec2 g = vST / 0.068; g.x += 0.5 * mod(floor(g.y), 2.0); vec2 c = fract(g) - 0.5; float d = min(dot(c, c) * 4.0, 1.0); vec3 X, Y; oqlar(S.N, X, Y); S.N = normalize(S.N * sqrt(1.0 - d * 0.92) + (X * c.x + Y * c.y) * 2.0); S.rang *= (0.72 + 0.5 * xesh(floor(g))) * (1.0 - 0.65 * smoothstep(0.7, 1.0, d)); S.gadir = 0.42; S.ao = 1.0 - 0.5 * d; }` });
  M._u = u;
  return M;
}

const T = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const RANG = { sariq: T('#cdb78c'), oq: T('#d9d3c4'), kok: T('#b9c7c6'), pushti: T('#cfae95'), kul: T('#b3aa9a'), romOq: T('#d5d2c8'), romKok: T('#4f7f93'), romJigar: T('#5a3a24'), darKok: T('#2f6685'), darYashil: T('#2f5d49'), darJigar: T('#54301f'), gaz: T('#c99b1d'), rux: T('#a9adb0'), tomQizil: T('#7a3a2c'), tomKok: T('#3c5f7a'), tomYashil: T('#3f5c48') };

// Devor: A dan B ga (xarita, tashqi tomoni o'ngda), balandligi H. teshik: [{u, v, w, h, tur, ...}]
export function devor(Q, A, B, H, { teshik = [], rang = RANG.sariq, id = 0.5, past = 0, qalin = 0.13, usti = null, panel = 0 } = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = V((B[0] - A[0]) / L, 0, -(B[1] - A[1]) / L), n = V(-d.z, 0, d.x), up = V(0, 1, 0);          // tashqariga: yurish yo'nalishining o'ng tomoni
  const N = (u, v, t = 0) => V(A[0] + d.x * u + n.x * t, past + v, -A[1] + d.z * u + n.z * t);
  const us = [...new Set([0, L, ...teshik.flatMap(t => [t.u, t.u + t.w])])].sort((a, b) => a - b), vs = [...new Set([0, H, ...teshik.flatMap(t => [t.v, t.v + t.h])])].sort((a, b) => a - b);
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const u0 = us[i], u1 = us[i + 1], v0 = vs[j], v1 = vs[j + 1], um = (u0 + u1) / 2, vm = (v0 + v1) / 2; if (teshik.some(t => um > t.u && um < t.u + t.w && vm > t.v && vm < t.v + t.h)) continue; Q.tort('suvoq', [N(u0, v0), N(u1, v0), N(u1, v1), N(u0, v1)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], rang, [id, panel], n); }
  const box = (k, u, v, t, w, h, q, r, a) => Q.quti(k, N(u + w / 2, v + h / 2, t + q / 2), d.clone().multiplyScalar(w / 2), up.clone().multiplyScalar(h / 2), n.clone().multiplyScalar(q / 2), r, a);
  teshik.forEach((t, ti) => {
    const q = t.chuqur || qalin, { u, v, w, h } = t, id2 = (id * 7.7 + ti * 0.317 + u * 0.13) % 1, D = (P, s, m) => Q.tort('suvoq', P, s, rang, [id, panel], m), minus = n.clone().negate();
    D([N(u, v), N(u, v, -q), N(u, v + h, -q), N(u, v + h)], [[u, v], [u + q, v], [u + q, v + h], [u, v + h]], d.clone()); D([N(u + w, v, -q), N(u + w, v), N(u + w, v + h), N(u + w, v + h, -q)], [[u, v], [u + q, v], [u + q, v + h], [u, v + h]], d.clone().negate());
    D([N(u, v + h, -q), N(u + w, v + h, -q), N(u + w, v + h), N(u, v + h)], [[u, v + 1], [u + w, v + 1], [u + w, v + q + 1], [u, v + q + 1]], V(0, -1, 0)); D([N(u, v), N(u + w, v), N(u + w, v, -q), N(u, v, -q)], [[u, v + 1], [u + w, v + 1], [u + w, v + q + 1], [u, v + q + 1]], V(0, 1, 0));
    const rom = t.rom || RANG.romOq, a = [id2, 0];
    if (t.sodda) { const f = 0.075, b = -q + 0.045, F = (x, y, e, m) => Q.tort('boyoq', [N(x, y, b), N(x + e, y, b), N(x + e, y + m, b), N(x, y + m, b)], [[0, 0], [e, 0], [e, m], [0, m]], rom, a, n); Q.tort('oyna', [N(u, v, -q), N(u + w, v, -q), N(u + w, v + h, -q), N(u, v + h, -q)], [[0, 0], [w, 0], [w, h], [0, h]], [1, 1, 1], [id2, w], n);      // uzoqdagi deraza: romning faqat old yuzi
      F(u, v, w, f); F(u, v + h - f, w, f); F(u, v, f, h); F(u + (w - f) / 2, v, f, h); F(u + w - f, v, f, h); return; }
    if (t.tur === 'deraza' || t.tur === 'vitrina') {
      const f = t.tur === 'vitrina' ? 0.05 : 0.065, metal = t.tur === 'vitrina' ? 1 : 0, b = -q - 0.005, K = [id2, metal], qat = t.tavaqa || Math.max(1, Math.round(w / 0.62)), ust = t.tur === 'vitrina' ? 0 : h * 0.30;
      Q.tort(t.tur === 'vitrina' ? 'vitrina' : 'oyna', [N(u, v, b), N(u + w, v, b), N(u + w, v + h, b), N(u, v + h, b)], [[0, 0], [w, 0], [w, h], [0, h]], [1, 1, 1], [id2, w], n);
      box('boyoq', u, v, b, w, f, 0.055, rom, K); box('boyoq', u, v + h - f, b, w, f, 0.055, rom, K); for (let i = 0; i <= qat; i++) box('boyoq', u + (w - f) * i / qat, v, b, f, h, i % qat ? 0.045 : 0.06, rom, K); if (ust) box('boyoq', u, v + h - ust, b, w, f * 0.8, 0.045, rom, K);
      if (t.tur === 'deraza') { box('boyoq', u - 0.05, v - 0.035, -0.04, w + 0.10, 0.022, 0.13, RANG.rux, [id2, 2]);                                                    // tunuka tokcha
        if (t.panjara) { const g = t.panjara === 'quyosh', y = 0.006, c = t.panjaraRang || RANG.romOq; box('boyoq', u, v, y, w, 0.018, 0.012, c, [id2, 1]); box('boyoq', u, v + h - 0.018, y, w, 0.018, 0.012, c, [id2, 1]);
          if (g) { const o = [u + w / 2, v], R = 0.16 * w, S = 11, nuq = []; for (let i = 0; i <= S; i++) { const f0 = Math.PI * i / S; nuq.push(N(o[0] + Math.cos(f0) * R, o[1] + Math.sin(f0) * R + 0.02, 0.012)); if (i > 0 && i < S) { const cx = Math.cos(f0), sx = Math.sin(f0), m = Math.min(Math.abs(cx) > 1e-3 ? (w / 2) / Math.abs(cx) : 9, sx > 1e-3 ? (h - 0.02) / sx : 9); Q.quvur('boyoq', [N(o[0] + cx * R, o[1] + sx * R + 0.02, 0.012), N(o[0] + cx * m, o[1] + sx * m, 0.012)], 0.007, 4, c, [id2, 1]); } } Q.quvur('boyoq', nuq, 0.008, 4, c, [id2, 1]); }
          else for (let i = 0; i <= Math.round(w / 0.13); i++) Q.quvur('boyoq', [N(u + w * i / Math.round(w / 0.13), v, 0.012), N(u + w * i / Math.round(w / 0.13), v + h, 0.012)], 0.007, 4, c, [id2, 1]); } }
    } else if (t.tur === 'eshik') {
      const f = 0.07; box('boyoq', u, v, -q, f, h, 0.07, rom, a); box('boyoq', u + w - f, v, -q, f, h, 0.07, rom, a); box('boyoq', u, v + h - f, -q, w, f, 0.07, rom, a); const c = t.rang || rom, k = w > 1.15 ? 2 : 1, ww = (w - 2 * f) / k;
      for (let i = 0; i < k; i++) { const x = u + f + i * ww; box('boyoq', x, v, -q - 0.01, ww - 0.006, h - f, 0.04, c, a); for (let j = 0; j < 3; j++) box('boyoq', x + 0.10, v + 0.14 + j * (h - 0.25) / 3, -q + 0.022, ww - 0.21, (h - 0.25) / 3 - 0.10, 0.016, c, [id2 + 0.1 * j, 0]); } box('boyoq', u + w * 0.5 - 0.10, v + 0.98, -q + 0.03, 0.035, 0.14, 0.04, RANG.rux, [id2, 2]); box('beton', u - 0.12, v - 0.16, -q, w + 0.24, 0.16, 0.42, [1, 1, 1], [id2, 0]);
      if (t.tag !== undefined && t.tag < v - 0.28) { const y0 = t.tag - 0.15; box('beton', u - 0.12, y0, -q, w + 0.24, v - 0.16 - y0, 0.42, [1, 1, 1], [id2, 0]); if (t.keng && v - t.tag > 0.30) box('beton', u - 0.12, y0, -q, w + 0.24, (v - t.tag) / 2 + 0.15, 0.70, [1, 1, 1], [id2, 0]); }      // yer past: zina yergacha
    } else if (t.tur === 'darvoza') {
      const c = t.rang || RANG.darKok, k = 2, ww = w / k, a1 = [id2, 1]; box('boyoq', u, v, -q, 0.07, h, 0.09, c, a1); box('boyoq', u + w - 0.07, v, -q, 0.07, h, 0.09, c, a1); box('boyoq', u, v + h - 0.07, -q, w, 0.07, 0.09, c, a1);
      for (let i = 0; i < k; i++) { const x = u + i * ww + 0.02; box('boyoq', x, v + 0.05, -q, ww - 0.04, h - 0.12, 0.012, c, [id2 + i * 0.2, 1]); for (const y of [0.05, 0.5 * h - 0.03, h - 0.14]) box('boyoq', x, v + y, -q + 0.012, ww - 0.04, 0.055, 0.03, c, a1); for (const z of [0, ww - 0.095]) box('boyoq', x + z, v + 0.05, -q + 0.012, 0.055, h - 0.12, 0.03, c, a1);
        for (const y0 of [0.12, 0.5 * h + 0.05]) { const cx = x + (ww - 0.04) / 2, cy = v + y0 + (0.5 * h - 0.22) / 2, rx = ww * 0.27, ry = (0.5 * h - 0.22) * 0.40; for (const [m, g] of [[1, 0.018], [0.62, 0.032]]) { const P = [[0, -ry * m], [rx * m, 0], [0, ry * m], [-rx * m, 0]], O = N(cx, cy, -q + 0.012 + g + 0.02); for (let e = 0; e < 4; e++) { const [x0, y1] = P[e], [x2, y3] = P[(e + 1) % 4]; const a3 = N(cx + x0, cy + y1, -q + 0.012 + g - 0.018), b3 = N(cx + x2, cy + y3, -q + 0.012 + g - 0.018); Q.tort('boyoq', [a3, b3, O, O], [[0, 0], [0.3, 0], [0.15, 0.3], [0.15, 0.3]], t.rang2 || c, a1, new THREE.Vector3().subVectors(b3, a3).cross(new THREE.Vector3().subVectors(O, a3)).normalize()); } } } }
      box('boyoq', u + w / 2 - 0.012, v + 1.0, -q + 0.03, 0.10, 0.02, 0.05, RANG.rux, [id2, 2]); box('boyoq', u + w / 2 - 0.05, v + 0.05, -q - 0.012, 0.10, h - 0.12, 0.012, c, a1);          // ikki tavaqa orasi yopiq
      if (t.ayvon !== 0) { const y = v + h + 0.10; box('boyoq', u, v + h, -0.05, w, 0.36, 0.04, c, a1); Q.tort('tom', [N(u - 0.25, y, 0.62), N(u + w + 0.25, y, 0.62), N(u + w + 0.25, y + 0.24, -0.02), N(u - 0.25, y + 0.24, -0.02)], [[0, 0], [w + 0.5, 0], [w + 0.5, 0.68], [0, 0.68]], t.tomRang || RANG.tomQizil, [id2, 1]); box('boyoq', u - 0.25, y - 0.03, 0.58, w + 0.5, 0.05, 0.03, c, a1); for (const x of [u - 0.1, u + w / 2, u + w + 0.07]) Q.quvur('boyoq', [N(x, y - 0.35, 0.0), N(x, y + 0.01, 0.56)], 0.011, 5, c, a1); }
    }
  });
  if (usti) { const [ch, hh] = usti; box('beton', 0, H, -0.30 - ch, L, hh, 0.30 + 2 * ch, [1, 1, 1], [id, 0]); }
  return { L, N, d, n, box };
}

// To'rtburchak tarhli uy (nuqtalari soat miliga teskari). panel: 0 oddiy suvoq, 1 panel uy, 2 toza g'isht (kassa). old: ko'chaga qaragan devorlarining teshiklari {qirra: [...]}
export function uy(Q, pts, { H = 3.5, rang = RANG.sariq, id = 0.3, teshik = {}, tom = 'shifer', tomRang = RANG.tomQizil, tomBal = 1.25, past = 0.05, karniz = 0.42, tarnov = true, panel = 0 } = {}) {
  let S = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; S += a[0] * b[1] - b[0] * a[1]; } if (S < 0) throw new Error("uy: tarh teskari");
  const n = pts.length, dev = []; for (let i = 0; i < n; i++) dev.push(devor(Q, pts[i], pts[(i + 1) % n], H, { teshik: teshik[i] || [], rang, id: (id + i * 0.271) % 1, past, panel }));
  dev.forEach(w => { w.box('beton', -0.03, 0, 0, w.L + 0.06, 0.34, 0.035, [0.9, 0.88, 0.84], [id, 0]); });                                                           // poydevor
  if (n !== 4) return dev;
  // tashqariga chiqqan tom cheti va to'rt nishabli tom
  const c = i => pts[(i + 4) % 4], cho = i => { const p = c(i), a = c(i - 1), b = c(i + 1), u1 = [p[0] - a[0], p[1] - a[1]], u2 = [p[0] - b[0], p[1] - b[1]], l1 = Math.hypot(...u1), l2 = Math.hypot(...u2); return [p[0] + (u1[0] / l1 + u2[0] / l2) * karniz, p[1] + (u1[1] / l1 + u2[1] / l2) * karniz]; };
  const E = [0, 1, 2, 3].map(cho), y = past + H, y1 = y + 0.10, y2 = y1 + tomBal, P = (q, h) => V(q[0], h, -q[1]), L01 = Math.hypot(E[1][0] - E[0][0], E[1][1] - E[0][1]), L12 = Math.hypot(E[2][0] - E[1][0], E[2][1] - E[1][1]), k = L01 >= L12 ? 0 : 1, lp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const e = i => E[(i + k) % 4], uz = Math.max(L01, L12), qi = Math.min(L01, L12), m0 = lp(e(3), e(0), 0.5), m1 = lp(e(1), e(2), 0.5), nis = Math.min(0.48, qi * 0.46 / uz), R0 = lp(m0, m1, nis), R1 = lp(m0, m1, 1 - nis), pr = tom === 'shifer' ? 0 : 1, a = [id, pr], qy = Math.hypot(qi / 2, tomBal);
  Q.tort('tom', [P(e(0), y1), P(e(1), y1), P(R1, y2), P(R0, y2)], [[0, 0], [uz, 0], [uz * (1 - nis), qy], [uz * nis, qy]], tomRang, a); Q.tort('tom', [P(e(2), y1), P(e(3), y1), P(R0, y2), P(R1, y2)], [[0, 0], [uz, 0], [uz * (1 - nis), qy], [uz * nis, qy]], tomRang, [id + 0.3, pr]);
  for (const [a0, a1, r] of [[e(1), e(2), R1], [e(3), e(0), R0]]) { const p = P(r, y2), w = qi, B = Q; B.tort('tom', [P(a0, y1), P(a1, y1), p, p], [[0, 0], [w, 0], [w / 2, qy], [w / 2, qy]], tomRang, [id + 0.6, pr], new THREE.Vector3().subVectors(P(a1, y1), P(a0, y1)).cross(new THREE.Vector3().subVectors(p, P(a0, y1))).normalize()); }
  Q.quvur('boyoq', [P(R0, y2 + 0.02), P(R1, y2 + 0.02)], 0.07, 6, RANG.rux, [id, 2]); for (const [q, r] of [[e(0), R0], [e(3), R0], [e(1), R1], [e(2), R1]]) Q.quvur('boyoq', [P(q, y1 + 0.02), P(r, y2 + 0.02)], 0.055, 6, RANG.rux, [id, 2]);
  for (let i = 0; i < 4; i++) { const A = E[i], B = E[(i + 1) % 4], a2 = c(i), b2 = c(i + 1), l = Math.hypot(B[0] - A[0], B[1] - A[1]), nn = V((B[1] - A[1]) / l, 0, (B[0] - A[0]) / l);
    Q.tort('boyoq', [P(A, y1), P(B, y1), P(b2, y - 0.01), P(a2, y - 0.01)].reverse(), [[0, 0], [l, 0], [l, karniz], [0, karniz]], [0.42, 0.33, 0.24], [id, 0], V(0, -1, 0)); Q.tort('boyoq', [P(A, y1 - 0.13), P(B, y1 - 0.13), P(B, y1 + 0.03), P(A, y1 + 0.03)], [[0, 0], [l, 0], [l, 0.16], [0, 0.16]], [0.40, 0.31, 0.22], [id, 0], nn);
    if (tarnov) { const G = [P(A, y1 - 0.03).addScaledVector(nn, 0.07), P(B, y1 - 0.05).addScaledVector(nn, 0.07)]; Q.quvur('boyoq', G, 0.058, 8, RANG.rux, [id, 2]); } }
  if (tarnov) for (const i of [0, 2]) { const p = E[i], q = c(i), dv = V(p[0] - q[0], 0, -(p[1] - q[1])).multiplyScalar(0.18), A0 = P(p, y1 - 0.06), B0 = P(q, y - 0.35).add(dv), C0 = P(q, past + 0.35).add(dv); Q.quvur('boyoq', [A0, A0.clone().add(V(0, -0.12, 0)), B0, B0.clone().add(V(0, -0.2, 0)), C0, C0.clone().add(dv.clone().multiplyScalar(1.6)).add(V(0, -0.14, 0))], 0.045, 8, RANG.rux, [id, 2]); Q.quvur('boyoq', [A0.clone().add(V(0, 0.10, 0)), A0.clone().add(V(0, -0.06, 0))], 0.085, 8, RANG.rux, [id, 2]); }
  return dev;
}
