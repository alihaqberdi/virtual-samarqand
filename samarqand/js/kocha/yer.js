// Ko'cha: yo'l sirti, bordyur, ariq, yo'lak va yer. Ko'cha o'qi va kengligi shahar ma'lumotidan (OSM, R1112, 7,5 m), qolgan qismi (bordyur, ariq,
// daraxt qatori, yo'lak kengligi) rekonstruksiya: Samarqandning oddiy ko'chasidagi odatiy tartib.
import * as THREE from 'three';
import { sirtMat, tasodif } from './yadro.js';
import { YOL_UZUN, YOL_EN } from './naqsh.js';

// Ko'ndalang kesim (m): o'qdan masofa va balandlik. Chap musbat (shimol)
export const KESIM = { yarim: 3.75, orta: 0.14, qiya: 0.015, bordyurEn: 0.15, bordyurBal: 0.15, yer: 0.215, ariq: [4.48, 5.24], daraxt: 5.95, yolakYarim: 1.0, ongDaraxt: -5.5, ongChet: -8.3 };
export const yolBal = t => KESIM.orta - KESIM.qiya * Math.min(Math.abs(t), KESIM.yarim);
const chetBal = yolBal(3.75);
// Yo'lakning o'rtasi (o'qdan m): OSM dagi piyodalar yo'li, s: ko'cha bo'ylab metr
const YOLAK = [[0, 10.6], [44.9, 10.8], [76, 9.65], [96, 8.25], [107, 7.95], [127, 7.3], [240, 7.3]];
export function yolakM(s) { let i = 0; while (i < YOLAK.length - 2 && s > YOLAK[i + 1][0]) i++; const [a, b] = [YOLAK[i], YOLAK[i + 1]], k = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))), e = k * k * (3 - 2 * k); return a[1] + (b[1] - a[1]) * (0.5 * k + 0.5 * e); }

export class Yol {
  constructor(nuq, qadam = 0.5, silliq = 90) {
    let p = [nuq[0].slice()], q = 0;
    for (let i = 1; i < nuq.length; i++) { const [ax, ay] = nuq[i - 1], [bx, by] = nuq[i], L = Math.hypot(bx - ax, by - ay); for (let d = qadam - q; d <= L; d += qadam) p.push([ax + (bx - ax) * d / L, ay + (by - ay) * d / L]); q = (q + L) % qadam; }
    for (let k = 0; k < silliq; k++) p = p.map((v, i) => i === 0 || i === p.length - 1 ? v : [(p[i - 1][0] + 2 * v[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * v[1] + p[i + 1][1]) / 4]);
    this.p = p; this.s = [0]; for (let i = 1; i < p.length; i++) this.s.push(this.s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    this.uzun = this.s[p.length - 1];
    this.t = p.map((v, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; });
  }
  joy(s, t = 0) {
    s = Math.max(0, Math.min(this.uzun - 1e-6, s)); let a = 0, b = this.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.s[m] <= s) a = m; else b = m; }
    const k = (s - this.s[a]) / (this.s[b] - this.s[a]), T = this.t; let tx = T[a][0] + (T[b][0] - T[a][0]) * k, ty = T[a][1] + (T[b][1] - T[a][1]) * k; const L = Math.hypot(tx, ty); tx /= L; ty /= L;
    return { x: this.p[a][0] + (this.p[b][0] - this.p[a][0]) * k - ty * t, y: this.p[a][1] + (this.p[b][1] - this.p[a][1]) * k + tx * t, tx, ty };
  }
  yaqin(x, y) { let e = 1e9, n = 0; for (let i = 0; i < this.p.length; i++) { const d = (this.p[i][0] - x) ** 2 + (this.p[i][1] - y) ** 2; if (d < e) { e = d; n = i; } } const [tx, ty] = this.t[n], dx = x - this.p[n][0], dy = y - this.p[n][1]; return { s: this.s[n] + dx * tx + dy * ty, t: -dx * ty + dy * tx }; }
}

// Tasma: s qatorlari va t ustunlari bo'yicha to'r. bal(s, t): balandlik
export function tasma(yol, sL, tL, bal, stT = null) {
  const n = tL.length, pos = [], st = [], tan = [], idx = [];
  for (const s of sL) for (const t of tL) { const tt = typeof t === 'function' ? t(s) : t, j = yol.joy(s, tt); pos.push(j.x, bal(s, tt), -j.y); st.push(s, stT ? stT(s, tt) : tt); tan.push(j.tx, j.ty); }
  for (let i = 0; i < sL.length - 1; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = a + n; idx.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aST', new THREE.Float32BufferAttribute(st, 2)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(tan, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export const oraliq = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)), r = []; for (let i = 0; i <= n; i++) r.push(a + (b - a) * i / n); return r; };

export const ST_V = { vbosh: 'attribute vec2 aST, aTan; varying vec2 vST, vTan;', vkod: 'vST = aST; vTan = aTan;' };
export const KUZATUV = `
varying vec2 vST, vTan;
vec2 aylantir(vec2 g) { return mat2(0.8, 0.6, -0.6, 0.8) * g; }
// ikki xil burilgan nusxa aralashmasi: takror ko'zga tashlanmaydi. Natija: rang (chiziqli) + balandlik; normal (xarita o'qlarida) + g'adir + qorayish
void qatlam(sampler2D A, sampler2D N, vec2 g, float m, out vec4 a, out vec4 n) {
  vec2 u = g / m, v = aylantir(g) / (m * 1.13) + 0.37; float k = texture2D(A, g / (m * 9.7) + 0.21).a; vec4 a1 = texture2D(A, u), a2 = texture2D(A, v), n1 = texture2D(N, u), n2 = texture2D(N, v);
  float w = smoothstep(-0.12, 0.12, (a1.a - a2.a) * 0.6 + (k - 0.5) * 1.6 + 0.04); n1.xy = n1.xy * 2.0 - 1.0; n2.xy = (n2.xy * 2.0 - 1.0) * mat2(0.8, 0.6, -0.6, 0.8);
  a = mix(a2, a1, w); a.rgb *= a.rgb; n = mix(n2, n1, w);
}
vec3 dunyoN(vec2 q) { return normalize(vec3(q.x, 1.0, -q.y)); }          // q: qiyalikning teskarisi (xarita x, y)
`;

// bitum: quyilgan bitumning g'adirligi (asosi, chang ulushi) va normali (asfaltdan qolgani, cheti). Odatiysi yaltiroq; quyoshga qarab ham haydaladigan uzun yo'lda xira olinadi: oq chiziq bo'lib yonmasin
export function yolMat(T, { bitum = [0.34, 0.35, 0.14, 0.16] } = {}) {
  const uBitum = { value: 1 }, [B0, B1, B2, B3] = bitum.map(v => v.toFixed(3)), m = sirtMat({
    kalit: 'yol', ...ST_V, roughness: 1, uniforms: { tYolA: { value: T.yol.A }, tYolB: { value: T.yol.B }, tAsfA: { value: T.asfalt.A }, tAsfN: { value: T.asfalt.N }, uKol: { value: T.kolmak }, uBitum },
    bosh: `${KUZATUV} uniform sampler2D tYolA, tYolB, tAsfA, tAsfN; uniform vec4 uKol[4]; uniform float uBitum;`,
    kod: `
      vec2 g = vec2(wP.x, -wP.z), ms = vec2(vST.x / ${YOL_UZUN}.0, vST.y / ${YOL_EN}.0 + 0.5); vec4 mA = texture2D(tYolA, ms), mB = texture2D(tYolB, ms), a, n; qatlam(tAsfA, tAsfN, g, 3.0, a, n);
      float keng = texture2D(tAsfA, g / 31.0).a, kb = a.a - 0.36;
      vec2 e = vec2(0.03 / ${YOL_UZUN}.0, 0.02 / ${YOL_EN}.0), L = vec2(-vTan.y, vTan.x);
      vec2 qh = vec2(texture2D(tYolB, ms + vec2(e.x, 0.0)).r - texture2D(tYolB, ms - vec2(e.x, 0.0)).r, texture2D(tYolB, ms + vec2(0.0, e.y)).r - texture2D(tYolB, ms - vec2(0.0, e.y)).r) / vec2(0.06, 0.04);
      vec2 qy = vec2(texture2D(tYolA, ms + vec2(e.x * 0.5, 0.0)).g - texture2D(tYolA, ms - vec2(e.x * 0.5, 0.0)).g, texture2D(tYolA, ms + vec2(0.0, e.y * 0.5)).g - texture2D(tYolA, ms - vec2(0.0, e.y * 0.5)).g) * 0.10 / vec2(0.03, 0.02);
      vec3 rang = mix(vec3(0.020) + a.rgb * 0.27, a.rgb * 0.92, mA.r); rang *= 0.90 + 0.28 * keng; float gadir = n.b - 0.07 * mB.a - 0.08 * (1.0 - mA.r), ao = mix(1.0, n.a, 0.85); vec2 q = n.xy * mix(0.75, 1.0, mA.r);
      // bo'yoq: tosh uchlarida avval yeyiladi
      float boy = smoothstep(0.30, 0.62, mA.b * 1.22 - kb * 0.75); rang = mix(rang, vec3(0.50, 0.49, 0.455) * (0.78 + 0.5 * a.a), boy * 0.93); gadir = mix(gadir, 0.74, boy); q *= 1.0 - 0.45 * boy;
      // g'ildirak izi: bitumi chiqib silliqlangan, sal qoraroq va yaltiroqroq
      float izi = mB.a * smoothstep(0.15, 0.55, mA.r) * (0.75 + 0.5 * keng); rang *= 1.0 - 0.20 * izi; gadir -= 0.16 * izi; q *= 1.0 - 0.45 * izi;
      // moy va tormoz izi, keyin yoriq va quyilgan bitum
      rang *= 1.0 - 0.68 * mB.g; gadir -= 0.24 * mB.g; q *= 1.0 - 0.3 * mB.g;
      float yd = mA.g * 0.10, yop = smoothstep(0.30, 0.60, mB.b), px = length(fwidth(vST)), kn = 0.0006 + 0.0026 * smoothstep(0.30, 0.75, keng), yum = max(0.0028, px * 0.6), eni = 2.0 * kn + 0.0028;
      float yo = (1.0 - smoothstep(kn, kn + yum, yd + kb * 0.007)) * (1.0 - yop) * min(1.0, eni / max(px * 0.8, 1e-5)), lab = smoothstep(kn + 0.010, kn + 0.002, yd + kb * 0.006) * (1.0 - yo) * (1.0 - yop);
      vec2 yq = qy.x * vTan + qy.y * L; q -= yq * lab * 0.20; rang *= 1.0 - 0.10 * lab; rang = mix(rang, mix(vec3(0.014), vec3(0.150, 0.118, 0.082), 0.20 + 0.6 * mA.a), yo * 0.92); ao *= 1.0 - 0.5 * yo; gadir = mix(gadir, 0.97, yo);
      float bit = uBitum * yop * (1.0 - smoothstep(0.0115 - yum * 0.4, 0.0130 + yum * 0.4, yd + kb * 0.004 + (keng - 0.5) * 0.012)) * min(1.0, 0.026 / max(px * 0.9, 1e-5)) * (1.0 - 0.45 * smoothstep(0.45, 0.70, a.a) * mB.a); rang = mix(rang, vec3(0.0170, 0.0165, 0.0170) + 0.05 * mA.a * vec3(1.0, 0.8, 0.55), bit * 0.96); gadir = mix(gadir, ${B0} + ${B1} * mA.a, bit); q = mix(q, q * ${B2} + yq * ${B3} * smoothstep(0.010, 0.019, yd), bit); ao = mix(ao, 1.0, bit);
      // chang: avval chuqurchalarga to'ladi
      float ch = smoothstep(0.04, 0.95, mA.a * 1.28 - kb * 0.55); rang = mix(rang, vec3(0.285, 0.232, 0.165) * (0.82 + 0.5 * a.a), ch * 0.90); gadir = mix(gadir, 0.96, ch); q *= 1.0 - 0.45 * ch; ao = mix(ao, 1.0, ch * 0.5);
      // namlik va ko'lmak: chuqur joyda suv
      float kl = -9.0; for (int i = 0; i < 4; i++) kl = max(kl, uKol[i].z > 0.0 ? 1.0 - length((vST - uKol[i].xy) / uKol[i].zw) : -9.0); kl += (0.5 - keng) * 0.9 - mB.r * 26.0;
      float nam = smoothstep(-0.38, 0.05, kl), suv = smoothstep(0.10, 0.17, kl - kb * 0.10); rang *= 1.0 - 0.52 * nam; gadir = mix(gadir, 0.42, nam * 0.85); gadir = mix(gadir, 0.045, suv); q *= 1.0 - 0.35 * nam; q *= 1.0 - 0.985 * suv; ao = mix(ao, 1.0, suv);
      vec2 qm = qh.x * vTan + qh.y * L; q -= qm * (1.0 - suv);
      vec2 qiya = S.N.xz / S.N.y; S.N = normalize(vec3(q.x + qiya.x, 1.0, -q.y + qiya.y)); S.rang = rang; S.gadir = clamp(gadir, 0.04, 1.0); S.ao = ao;`,
  });
  m.userData.uBitum = uBitum; return m;      // sinov: 0 bo'lsa bitum chizilmaydi
}

// Uchburchakning aylanish yo'nalishi normalga mosmi
const burma = (A, B, C, n) => { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; return (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] > 0; };

// Beton bo'laklar qatori (bordyur, yo'lak cheti). t: old yuzasining o'qdan masofasi; yon: bo'lak qaysi tomonga qalin (+1 chapga, -1 o'ngga)
export function bloklar(yol, { t, yon, en, past, tepa, uzun = 1, faska = 0.018, s0, s1, urug = 1, teshik = null, notekis = 0.004, pastga = null }) {
  const r = tasodif(urug), pos = [], nor = [], st = [], bl = [], idx = [];
  const f = faska, kes = [[0, past], [0, tepa - f], [f, tepa], [en - f * 0.6, tepa], [en, tepa - f * 0.6], [en, past]];        // (ichkariga, balandlik)
  for (let s = s0; s < s1 - 0.05; s += uzun) {
    if (teshik && teshik(s + uzun / 2)) continue;
    const F = typeof t === 'function', j = yol.joy(s + uzun / 2, F ? t(s + uzun / 2) : t), dh = (r() - 0.5) * 2 * notekis - (pastga ? pastga(s + uzun / 2) : 0), dt = (r() - 0.5) * 2 * notekis, ya = (r() - 0.5) * notekis * 2.4 + (F ? Math.atan((t(s + uzun) - t(s)) / uzun) : 0), eg = (r() - 0.5) * notekis * 2.4, id = r();
    const c = Math.cos(ya), q = Math.sin(ya), tx = j.tx * c - j.ty * q, ty = j.tx * q + j.ty * c, nx = -ty * yon, ny = tx * yon, u0 = yol.joy(s, F ? t(s) : t), u1 = yol.joy(s + uzun, F ? t(s + uzun) : t), h = Math.hypot(u1.x - u0.x, u1.y - u0.y) / 2 - 0.004;
    const nuq = (l, i, b) => { const x = j.x + tx * l + nx * (i + dt), y = j.y + ty * l + ny * (i + dt); return [x, b + dh + l * eg, -y]; };
    const yuz = (A, B, C, D, n, sa, sb, k) => { const b = pos.length / 3; for (const v of [A, B, C, D]) pos.push(...v); for (let i = 0; i < 4; i++) { nor.push(...n); bl.push(id, k); } st.push(...sa[0], ...sa[1], ...sb[1], ...sb[0]); burma(A, B, C, n) ? idx.push(b, b + 1, b + 2, b, b + 2, b + 3) : idx.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    let L = 0;
    for (let i = 0; i < kes.length - 1; i++) {
      const [i0, h0] = kes[i], [i1, h1] = kes[i + 1], dl = Math.hypot(i1 - i0, h1 - h0), ni = -(h1 - h0) / dl, nh = (i1 - i0) / dl; // tashqariga normal: (ichkari o'qi, balandlik)
      const n = [nx * ni, nh, -ny * ni], A = nuq(-h, i0, h0), B = nuq(h, i0, h0), C = nuq(h, i1, h1), D = nuq(-h, i1, h1);
      const P = [[s, L], [s + uzun, L]], Q = [[s, L + dl], [s + uzun, L + dl]]; L += dl;
      yuz(A, B, C, D, n, [P[0], P[1]], [Q[0], Q[1]], i);
    }
    for (const u of [-1, 1]) { const b = pos.length / 3; for (const [i0, h0] of kes) { pos.push(...nuq(h * u, i0, h0)); nor.push(tx * u, 0, -ty * u); st.push(s + i0, h0); bl.push(id, 6); } const V3 = k => pos.slice((b + k) * 3, (b + k) * 3 + 3), old = burma(V3(0), V3(1), V3(2), [tx * u, 0, -ty * u]); for (let i = 1; i < kes.length - 1; i++) old ? idx.push(b, b + i, b + i + 1) : idx.push(b, b + i + 1, b + i); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aST', new THREE.Float32BufferAttribute(st, 2)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(bl, 2)); g.setIndex(idx);
  return g;
}

// Beton bo'lak: vST = (bo'ylab, kesim bo'ylab), vTan = (tasodif, qaysi yuzasi)
export function betonMat(T, { kalit = 'beton', oqlangan = 0, past = chetBal } = {}) {
  return sirtMat({
    kalit, ...ST_V, side: THREE.DoubleSide, roughness: 1, uniforms: { tA: { value: T.beton.A }, tN: { value: T.beton.N }, uOq: { value: oqlangan }, uPast: { value: past } },
    bosh: 'varying vec2 vST, vTan; uniform sampler2D tA, tN; uniform float uOq, uPast;',
    kod: `
      vec2 uv = vec2(vST.x + vTan.x * 7.31, vST.y + vTan.x * 3.7) / 2.0; vec4 a = texture2D(tA, uv), n = texture2D(tN, uv), k = texture2D(tA, vec2(vST.x, vST.y) / 11.0 + vTan.x); a.rgb *= a.rgb; n.xy = n.xy * 2.0 - 1.0;
      float b = fract(vST.x), chet = min(b, 1.0 - b), bal = wP.y - uPast, uch = smoothstep(0.028, 0.004, chet - (a.a - 0.45) * 0.05);
      vec3 rang = a.rgb * (0.80 + 0.36 * vTan.x) * (0.82 + 0.4 * k.a); rang = mix(rang, vec3(0.62, 0.61, 0.58) * (0.7 + 0.6 * a.a), uOq * smoothstep(0.36, 0.52, k.a + (a.a - 0.45) * 0.5 + 0.02));
      rang *= 1.0 - 0.45 * uch; float ax = smoothstep(0.085, 0.0, bal + (k.a - 0.5) * 0.09 + (a.a - 0.45) * 0.04); rang = mix(rang, vec3(0.215, 0.172, 0.120) * (0.7 + 0.6 * a.a), ax * 0.78);
      float qora = smoothstep(0.60, 0.78, k.a + 0.25 * a.a) * step(vTan.y, 1.5) * 0.6; rang *= 1.0 - qora * 0.6;                                   // shina ishqalangan joy
      vec3 T0 = normalize(cross(S.N, abs(S.N.y) > 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0))), B0 = cross(S.N, T0); S.N = normalize(S.N + (T0 * n.x + B0 * n.y) * 0.9);
      S.rang = rang; S.gadir = mix(n.b, 0.96, ax); S.ao = n.a * (1.0 - 0.4 * uch) * mix(1.0, 0.62, smoothstep(0.05, 0.0, bal));`,
  });
}

// Tuproq, maysa va yo'lak aralash yer. uTur: chap va o'ng tomon chegaralari
export function yerMat(T) {
  return sirtMat({
    kalit: 'yer', ...ST_V, side: THREE.DoubleSide, roughness: 1, uniforms: { tTA: { value: T.tuproq.A }, tTN: { value: T.tuproq.N }, tMA: { value: T.maysa.A }, tMN: { value: T.maysa.N }, uMay: { value: T.maysaZona } },
    bosh: `${KUZATUV} uniform sampler2D tTA, tTN, tMA, tMN; uniform vec4 uMay;`,
    kod: `
      vec2 g = vec2(wP.x, -wP.z); vec4 a, n, ma, mn; qatlam(tTA, tTN, g, 3.0, a, n); qatlam(tMA, tMN, g + 1.7, 2.6, ma, mn); float k1 = texture2D(tTA, g / 23.0).a, k2 = texture2D(tTA, g / 7.3 + 0.4).a;
      float may = smoothstep(uMay.x, uMay.x + 0.5, vST.y) * smoothstep(uMay.y, uMay.y - 0.6, vST.y) + smoothstep(uMay.z, uMay.z - 0.5, vST.y) * smoothstep(uMay.w, uMay.w + 0.6, vST.y); may *= smoothstep(0.34, 0.60, k1 * 0.55 + k2 * 0.45 + 0.16);
      may = smoothstep(0.32, 0.68, may + (ma.a - a.a) * 0.55); a = mix(a, ma, may); n = mix(n, mn, may);
      vec3 rang = a.rgb * (0.70 + 0.62 * k1) * (0.86 + 0.3 * k2); float nam = smoothstep(0.60, 0.36, k1) * 0.32; rang *= 1.0 - nam;
      vec2 qiya = S.N.xz / S.N.y; S.N = normalize(vec3(n.x + qiya.x, 1.0, -n.y + qiya.y)); S.rang = rang; S.gadir = n.b; S.ao = n.a;`,
  });
}

export function plitkaMat(T) {
  return sirtMat({
    kalit: 'plitka', ...ST_V, side: THREE.DoubleSide, roughness: 1, uniforms: { tA: { value: T.plitka.A }, tN: { value: T.plitka.N }, tTA: { value: T.tuproq.A }, uChet: { value: new THREE.Vector2(-KESIM.yolakYarim, KESIM.yolakYarim) } },
    bosh: 'varying vec2 vST, vTan; uniform sampler2D tA, tN, tTA; uniform vec2 uChet;',
    kod: `
      vec4 a = texture2D(tA, vST / 2.0), n = texture2D(tN, vST / 2.0), t = texture2D(tTA, vec2(wP.x, -wP.z) / 3.0); a.rgb *= a.rgb; t.rgb *= t.rgb; float k = texture2D(tTA, vec2(wP.x, -wP.z) / 17.0).a, k2 = texture2D(tTA, vec2(wP.x, -wP.z) / 5.3).a;
      n.xy = n.xy * 2.0 - 1.0; vec2 L = vec2(-vTan.y, vTan.x), q = n.x * vTan + n.y * L; float chet = min(vST.y - uChet.x, uChet.y - vST.y), ch = smoothstep(0.42, 0.0, chet + (k2 - 0.5) * 0.7) + 0.55 * smoothstep(0.52, 0.74, k); ch = smoothstep(0.25, 0.85, ch + (0.55 - a.a) * 0.7);
      vec3 rang = a.rgb * (0.74 + 0.5 * k); rang = mix(rang, t.rgb, ch * 0.9); q *= 1.0 - 0.7 * ch; vec2 qiya = S.N.xz / S.N.y; S.N = normalize(vec3(q.x + qiya.x, 1.0, -q.y + qiya.y)); S.rang = rang; S.gadir = mix(n.b, 0.95, ch); S.ao = mix(n.a, 1.0, ch * 0.6);`,
  });
}

// Hamma yer qismlari bitta guruhda
// kirish: [[boshi, oxiri], ...] darvoza yoki o'tish joyi (s bo'yicha): bordyur pasaygan, ariq ustida beton plita
// ongChet(s): o'ng tomondagi yerning eni (m): boshqa yo'l yaqinlashgan joyda torayadi
export function yerQur(yol, T, { s0, s1, kirish = [], ongChet = () => 10.4 }) {
  const G = new THREE.Group(), K = KESIM, qosh = (g, m, nom) => { const o = new THREE.Mesh(g, m); o.name = nom; G.add(o); return o; }, Y0 = s => yolakM(s) - K.yolakYarim, Y1 = s => yolakM(s) + K.yolakYarim, kir = s => kirish.some(([a, b]) => s > a && s < b);
  const sL = oraliq(s0, s1, 0.5), shov = (s, t) => 0.018 * Math.sin(s * 0.83 + t * 1.7) + 0.012 * Math.sin(s * 2.1 - t * 2.9) + 0.008 * Math.sin(s * 4.3 + t * 0.7);
  qosh(tasma(yol, sL, oraliq(-3.77, 3.77, 0.47), (s, t) => yolBal(t)), yolMat(T), 'yol');
  const bm = betonMat(T);
  for (const yon of [1, -1]) qosh(bloklar(yol, { t: yon * K.yarim, yon, en: K.bordyurEn, past: chetBal - 0.1, tepa: chetBal + K.bordyurBal, s0, s1, urug: 11 + yon, pastga: s => yon > 0 && kir(s) ? K.bordyurBal - 0.035 : 0 }), bm, 'bordyur');
  // chap tomon: tuproq, ariq, tuproq (daraxt qatori), yo'lak, tuproq
  const ym = yerMat(T), H = K.yer, [a0, a1] = K.ariq;
  qosh(tasma(yol, sL, [3.86, 4.1, 4.3, a0 + 0.02], (s, t) => H + shov(s, t) * 0.5), ym, 'tuproq');
  qosh(tasma(yol, sL, [0, 0.07, 0.15, 0.24, 0.34, 0.48, 0.64, 0.82, 1].map(k => s => a1 - 0.02 + (Y0(s) - a1) * k), (s, t) => H + shov(s, t) * Math.min(1, (Y0(s) - t) * 3) + 0.02 * Math.exp(-((t - 5.95) ** 2) / 0.1)), ym, 'tuproq');
  qosh(tasma(yol, sL, [0.02, 0.3, 0.8, 1.5, 2.4, 3.6, 5.2, 7.2, 9.6, 12].map(d => s => Y1(s) + d), (s, t) => t > Y1(s) + 11 ? -0.05 : t > Y1(s) + 9 ? 0.12 : H + shov(s, t)), ym, 'tuproq');
  qosh(tasma(yol, sL, oraliq(-0.96, 0.96, 0.5).map(d => s => yolakM(s) + d), (s, t) => H + 0.028 + shov(s * 0.6, t) * 0.25, (s, t) => t - yolakM(s)), plitkaMat(T), 'yolak');
  const cm = betonMat(T, { kalit: 'beton2', past: H });
  for (const [t, yon, u] of [[Y0, 1, 31], [Y1, -1, 37]]) qosh(bloklar(yol, { t, yon: yon, en: 0.07, past: H - 0.12, tepa: H + 0.042, s0, s1, urug: u, faska: 0.01, notekis: 0.006 }), cm, 'yolakCheti');
  // ariq: beton novcha
  const am = betonMat(T, { kalit: 'beton3', past: 0.02 }), nov = [[a0, H - 0.02], [a0, H + 0.016], [a0 + 0.012, H + 0.026], [a0 + 0.088, H + 0.026], [a0 + 0.108, H + 0.012], [a0 + 0.150, 0.075], [a0 + 0.215, 0.034], [a1 - 0.215, 0.034], [a1 - 0.150, 0.075], [a1 - 0.108, H + 0.012], [a1 - 0.088, H + 0.026], [a1 - 0.012, H + 0.026], [a1, H + 0.016], [a1, H - 0.02]];
  { const pos = [], st = [], bl = [], idx = []; for (const s of oraliq(s0, s1, 1)) { const j = yol.joy(s); let L = 0; nov.forEach(([t, h], i) => { if (i) L += Math.hypot(t - nov[i - 1][0], h - nov[i - 1][1]); pos.push(j.x - j.ty * t, h, -(j.y + j.tx * t)); st.push(s, L); bl.push(0.4, 3); }); }
    const n = nov.length, m = pos.length / 3 / n; for (let i = 0; i < m - 1; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = a + n; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aST', new THREE.Float32BufferAttribute(st, 2)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(bl, 2)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); qosh(g, am, 'ariq'); }
  // o'ng tomon: maysa va tuproq, xizmat yo'ligacha
  { const k = s => (ongChet(s) - 3.86) / 6.54, asl = (s, t) => -3.86 + (t + 3.86) / k(s); qosh(tasma(yol, sL, [-10.4, -9.6, -8.6, -7.4, -6.2, -5.4, -4.6, -4.1, -3.86].map(t => s => -3.86 + (t + 3.86) * k(s)), (s, t) => { const a = asl(s, t); return a < -10 ? -0.05 : a < -9 ? 0.09 : H + shov(s, t) - (a < -8 ? 0.06 : 0); }, asl), ym, 'tuproq'); }
  // darvoza oldi: ariq ustidagi beton plita, yo'lakkacha beton yo'lka
  if (kirish.length) { const pm = betonMat(T, { kalit: 'beton4', past: H - 0.1 });
    for (const [a, b] of kirish) { qosh(tasma(yol, oraliq(a, b, 0.5), [3.90, 4.4, 5.3, 5.31].concat([0.2, 0.5, 0.8, 1].map(k => s => 5.31 + (Y0(s) - 0.01 - 5.31) * k)), (s, t) => t < 4.0 ? chetBal + 0.03 : t < Y0(s) - 0.5 ? H + 0.060 : H + 0.046), pm, 'plita');
      // plitaning ikki yon qirrasi: qalinligi 12 sm (ariq ustida ko'rinib turadi)
      for (const [s, y] of [[a, -1], [b, 1]]) { const tL = [4.02, 4.4, 5.3, 6.5, 8.0, Y0(s) - 0.02].filter((t, i, m) => i === 0 || t > m[i - 1]), pos = [], nor = [], st = [], tb = [], ix = []; for (const t of tL) { const j = yol.joy(s, t), h = H + (t < Y0(s) - 0.5 ? 0.060 : 0.046); for (const q of [h, h - 0.12]) { pos.push(j.x, q, -j.y); nor.push(j.tx * y, 0, -j.ty * y); st.push(t, q); tb.push(0.4, 3); } } for (let i = 0; i < tL.length - 1; i++) { const k = i * 2; ix.push(k, k + 1, k + 3, k, k + 3, k + 2); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aST', new THREE.Float32BufferAttribute(st, 2)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(tb, 2)); g.setIndex(ix); qosh(g, pm, 'plitaYoni'); } } }
  return G;
}
