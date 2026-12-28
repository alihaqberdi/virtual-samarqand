// Ruhobod va Oqsaroy uchun umumiy asos: shakl yig'uvchi, devor tekisligi, rasm yuklash, material. Ikkala papkada bir xil nusxa turadi (joy moduli boshqa joyning papkasidan import qilmaydi).
import * as THREE from 'three';

export const GT = 4;                                                                  // g'isht rasmining tomoni, m
export const TUR = { oddiy: 0, gisht: 1, gumbaz: 2, yer: 3 };                         // aQ.z: shader shunga qarab dog' va kechki nurni qo'yadi

// Uchburchak yig'uvchi. aQ: x kechki nur kuchi, y poldan balandlik (m), z turi
export class Yig {
  constructor(pol, tur) { this.P = []; this.N = []; this.U = []; this.C = []; this.Q = []; this.I = []; this.pol = pol; this.tur = tur; this.rang = [1, 1, 1]; this.nur = 1; }
  nuq(p, n, u, k = 1) { const r = this.rang; this.P.push(...p); this.N.push(...n); this.U.push(u[0], u[1]); this.C.push(r[0] * k, r[1] * k, r[2] * k); this.Q.push(this.nur, p[1] - this.pol, this.tur); return this.P.length / 3 - 1; }
  tort(p, u, k = 1, n = null) { if (!n) n = normal(p[0], p[1], p[2], p[3]); const a = this.nuq(p[0], n, u[0], k); this.nuq(p[1], n, u[1], k); this.nuq(p[2], n, u[2], k); this.nuq(p[3], n, u[3], k); this.I.push(a, a + 1, a + 2, a, a + 2, a + 3); }
  uch(p, u, k = 1) { const n = normal(p[0], p[1], p[2], p[2]), a = this.nuq(p[0], n, u[0], k); this.nuq(p[1], n, u[1], k); this.nuq(p[2], n, u[2], k); this.I.push(a, a + 1, a + 2); }
  shakl() { const g = new THREE.BufferGeometry(), q = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); q('position', this.P, 3); q('normal', this.N, 3); q('uv', this.U, 2); q('color', this.C, 3); q('aQ', this.Q, 3); g.setIndex(this.I); return g; }
}
function normal(a, b, c, d) { const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; let n = d === c ? kes([b[0] - a[0], b[1] - a[1], b[2] - a[2]], u) : kes(u, v); const l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }
const kes = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

// Ravoq: egri chizig'i Oqsaroyning suratidan o'lchangan ([o'qdan uzoqligi, uchidan pastligi], yarim enga nisbatan). q: tikligi. Chap pastdan soat mili bo'yicha
const EGRI = [[1, 0.956], [0.98, 0.82], [0.925, 0.71], [0.87, 0.63], [0.782, 0.524], [0.689, 0.432], [0.534, 0.296], [0.374, 0.189], [0.209, 0.092], [0, 0]];
export const yoy = (w, h, q = 1) => { const a = w / 2, P = EGRI.map(([u, v]) => [-u * a, h - v * a * q]); return [...P, ...P.slice(0, -1).reverse().map(p => [-p[0], p[1]])]; };
export const ravoq = (w, h, q = 1) => [[-w / 2, 0], ...yoy(w, h, q), [w / 2, 0]], tort = (w, h) => [[-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0]], sur = (P, x, y) => P.map(p => [p[0] + x, p[1] + y]);
export const bol = (x0, y0, x1, y1, n = 1024) => ({ u: x0 / n, v: 1 - y1 / n, w: (x1 - x0) / n, h: (y1 - y0) / n });
export const gUV = p => [p[0] / GT, p[1] / GT];
// atlas bo'lagini S = [x, y, en, boy] (m) to'rtburchakka yoyish
export const aUV = (j, S) => p => [j.u + j.w * Math.min(1, Math.max(0, (p[0] - S[0]) / S[2])), j.v + j.h * Math.min(1, Math.max(0, (p[1] - S[1]) / S[3]))];

// Devor tekisligi: x chapdan o'ngga (tashqaridan qaraganda), y poldan balandlik, z tashqariga. a, b: xarita nuqtalari
export class Devor {
  constructor(a, b, pol) { this.L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.a = a; this.ex = (b[0] - a[0]) / this.L; this.ey = (b[1] - a[1]) / this.L; this.pol = pol; }
  p(x, y, z) { return [this.a[0] + this.ex * x + this.ey * z, this.pol + y, -(this.a[1] + this.ey * x - this.ex * z)]; }
  // K kontur (soat mili bo'yicha), T: teshiklar [{ P, d, yon: Yig, yonUV, k }]: yon yuzlari ham chiziladi
  sirt(Y, K, z, T = [], uv = gUV, k = 1) {
    const V = q => new THREE.Vector2(q[0], q[1]), H = [...K, ...T.flatMap(t => t.P)];
    for (const f of THREE.ShapeUtils.triangulateShape(K.map(V), T.map(t => t.P.map(V)))) { let [a, b, c] = f.map(i => H[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) < 0) [b, c] = [c, b]; Y.uch([a, b, c].map(q => this.p(q[0], q[1], z)), [uv(a), uv(b), uv(c)], k); }
    for (const t of T) { const y = t.yon || Y; let l = 0; for (let i = 0; i < t.P.length; i++) { const a = t.P[i], b = t.P[(i + 1) % t.P.length], e = Math.hypot(b[0] - a[0], b[1] - a[1]), w = z - t.d, U = t.yonUV || (q => [q[0] / GT, q[1] / GT]); if (!(t.tagsiz && i === t.P.length - 1)) y.tort([this.p(a[0], a[1], z), this.p(a[0], a[1], w), this.p(b[0], b[1], w), this.p(b[0], b[1], z)], [U([0, l]), U([t.d, l]), U([t.d, l + e]), U([0, l + e])], t.k ?? 0.94); l += e; } }
  }
  yuz(Y, x0, x1, y0, y1, z, T = [], uv = gUV, k = 1) { this.sirt(Y, [[x0, y0], [x0, y1], [x1, y1], [x1, y0]], z, T, uv, k); }
  // devorga yopishgan quti: old, yon, tepa va tag yuzi
  quti(Y, x0, x1, y0, y1, z0, z1, uv = gUV, k = 1) {
    const p = (x, y, z) => this.p(x, y, z), q = (P, U, m) => Y.tort(P, U.map(uv), k * m);
    q([p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 1); const e = z1 - z0;
    q([p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0)], [[x0, y0], [x0 + e, y0], [x0 + e, y1], [x0, y1]], 0.95); q([p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1)], [[x1 - e, y0], [x1, y0], [x1, y1], [x1 - e, y1]], 0.95);
    q([p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0)], [[x0, y1 - e], [x1, y1 - e], [x1, y1], [x0, y1]], 1); q([p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)], [[x0, y0], [x1, y0], [x1, y0 + e], [x0, y0 + e]], 0.8);
  }
  // tishli g'isht qatori: har ikkinchi g'isht oldinga chiqqan
  tish(Y, x0, x1, y, h, z, e = 0.06, q = 0.13) { const n = Math.max(2, Math.round((x1 - x0) / q)), w = (x1 - x0) / n; for (let i = 0; i < n; i += 2) this.quti(Y, x0 + i * w, x0 + (i + 1) * w, y, y + h, z, z + e, p => [p[0] / GT, p[1] / GT], 1.04); }
  // ravoqning ichki qubbasi: old chizig'idan (yoy) to'rtburchak tokchaning orqa chetigacha. pog: pog'onalar soni (muqarnas), 0: silliq
  qubba(Y, x, yB, w, h, q, z, d, pog, j) {
    const F = yoy(w, h, q), n = F.length - 1, yS = F[0][1], a = w / 2, M = pog || 5, l = 2 * d + w, orqa = s => { const t = s * l; return t < d ? [-a, -t] : t > d + w ? [a, -(l - t)] : [-a + t - d, -d]; };
    const old = i => { const k = Math.min(n - 1, Math.floor(i)), e = i - k, A = F[k], B = F[k + 1]; return [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e]; };
    const nuq = (i, t) => { i = Math.min(n, Math.max(0, i)); const f = old(i), o = orqa(i / n), e = 1 - Math.pow(1 - t, 1.7); return [x + f[0] + (o[0] - f[0]) * t, yB + yS + (f[1] - yS) * Math.sqrt(Math.max(0, 1 - e * e)), z + o[1] * e]; };
    const uv = (i, t) => [j.u + j.w * (0.01 + 0.98 * i / n), j.v + j.h * (0.99 - 0.98 * t)], P = q3 => this.p(...q3), U = (a, b) => [j.u + j.w * a, j.v + j.h * b];
    for (let r = 0; r < M; r++) for (let i = 0; i < n + (pog && r % 2 ? 1 : 0); i++) { const t0 = r / M, t1 = (r + 1) / M;
      if (!pog) { Y.tort([P(nuq(i, t1)), P(nuq(i + 1, t1)), P(nuq(i + 1, t0)), P(nuq(i, t0))], [uv(i, t1), uv(i + 1, t1), uv(i + 1, t0), uv(i, t0)], 1 - 0.12 * t0); continue; }
      // muqarnas katagi: rasmida uchli tokcha; har qator yarim katakka surilgan, tagidagi qatordan oldinga chiqqan (tagida soyali tokcha)
      const q = r % 2 / 2, i0 = i - q, i1 = i + 1 - q, e = 0.075, ol = v => [v[0], v[1], v[2] + e], A = nuq(i0, t1), B = nuq(i1, t1), C = nuq(i1, t0), D = nuq(i0, t0), a = ol(A), b = ol(B);
      Y.tort([P(a), P(b), P(C), P(D)], [U(0, 0), U(1, 0), U(1, 1), U(0, 1)], 1 - 0.05 * r / M); Y.tort([P(A), P(B), P(b), P(a)], [U(0.01, 0.005), U(0.02, 0.005), U(0.02, 0.01), U(0.01, 0.01)], 0.5); }
  }
}

// Aylanish jismi: K [[r, balandlik], ...] pastdan tepaga, markazi (x, y) xaritada. uv(i / seg, uzunlik ulushi)
export function aylan(Y, x, y, K, seg, uv, sektor = 1) {
  const n = K.length, L = [0]; for (let j = 1; j < n; j++) L.push(L[j - 1] + Math.hypot(K[j][0] - K[j - 1][0], K[j][1] - K[j - 1][1]));
  for (let s = 0; s < sektor; s++) { let bosh = 0; const m = seg / sektor;
    for (let j = 0; j < n; j++) { const a = K[Math.max(0, j - 1)], b = K[Math.min(n - 1, j + 1)], l = Math.hypot(b[1] - a[1], a[0] - b[0]) || 1, nr = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l;
      for (let i = 0; i <= m; i++) { const t = (s + i / m) / sektor * Math.PI * 2, X = Math.sin(t), Z = Math.cos(t), q = Y.nuq([x + K[j][0] * X, Y.pol + K[j][1], -y + K[j][0] * Z], [nr * X, ny, nr * Z], uv(i / m, L[j] / L[n - 1], L[j])); if (!i && !j) bosh = q; } }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < m; i++) { const a = bosh + j * (m + 1) + i, c = a + m + 1; Y.I.push(a, a + 1, c + 1, a, c + 1, c); } }
}
// ko'pburchak (soat miliga teskari) atrofidagi devorlar uchun: [a, b] juftlari
export const teskari = K => { let s = 0; for (let i = 0; i < K.length; i++) { const a = K[i], b = K[(i + 1) % K.length]; s += a[0] * b[1] - b[0] * a[1]; } return s < 0 ? K.slice().reverse() : K; };
export const sekkiz = (f, lx, lz, yarim, yuz) => { const e = yuz / 2; return teskari([[-e, -yarim], [e, -yarim], [yarim, -e], [yarim, e], [e, yarim], [-e, yarim], [-yarim, e], [-yarim, -e]].map(([a, b]) => f.toMap(lx + a, lz + b))); };
// Yotiq sirt: f ramkada x0..x1, z0..z1, to'r qadami q; h(x, y) xarita nuqtasining balandligi; nur(lx, lz): kechki nur
export function yotiq(Y, f, x0, x1, z0, z1, q, tomon, h, nur, tashqi = null) {
  const n = Math.max(1, Math.ceil((x1 - x0) / q)), m = Math.max(1, Math.ceil((z1 - z0) / q)), X = i => x0 + (x1 - x0) * i / n, Z = j => z0 + (z1 - z0) * j / m, qol = Y.nur;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (tashqi && tashqi((X(i) + X(i + 1)) / 2, (Z(j) + Z(j + 1)) / 2)) continue; const b = Y.P.length / 3;
    for (const [a, c] of [[X(i), Z(j + 1)], [X(i + 1), Z(j + 1)], [X(i + 1), Z(j)], [X(i), Z(j)]]) { const p = f.toMap(a, c); Y.nur = nur(a, c); Y.nuq([p[0], h(p[0], p[1]), -p[1]], [0, 1, 0], [a / tomon, -c / tomon]); }
    Y.I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  Y.nur = qol;
}

export async function rasm(url, takror, aniso) {
  const j = await fetch(url); if (!j.ok) throw new Error(`rasm olinmadi: ${j.status} ${url}`); const b = await createImageBitmap(await j.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b);
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (takror) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}

// Bitta shader hamma sirtga: g'isht, atlas, to'shama, ko'kat. Kechki nur Registondagi SHOM.bino taqsimoti bilan: o'rtasi 5-7 m balandda, tagi va tepasi xiraroq, gumbaz tomdagi yoritgichdan bir tekis
export function material(ulash, led, map, bump) {
  const m = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: bump, vertexColors: true, roughness: 0.94 });
  ulash(m, 'joy-maqbara', sh => {
    sh.uniforms.uLed = led.u; const V = (a, b) => { if (!sh.vertexShader.includes(a)) throw new Error('maqbara: ' + a); sh.vertexShader = sh.vertexShader.replace(a, b); }, F = (a, b) => { if (!sh.fragmentShader.includes(a)) throw new Error('maqbara: ' + a); sh.fragmentShader = sh.fragmentShader.replace(a, b); };
    V('#include <common>', '#include <common>\nattribute vec3 aQ; varying vec3 vQ; varying vec4 vJ;'); V('#include <project_vertex>', '#include <project_vertex>\nvQ = aQ; vJ = vec4((modelMatrix * vec4(transformed, 1.0)).xyz, 1.0 - abs(objectNormal.y));');
    F('#include <common>', `#include <common>
uniform float uLed; varying vec3 vQ; varying vec4 vJ;
float mH(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x * 7.0); }
float mN(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(mH(i), mH(i + vec2(1, 0)), f.x), mix(mH(i + vec2(0, 1)), mH(i + 1.0), f.x), f.y); }`);
    // yirik dog'lar: devorda namlik va ta'mir izi, gumbazda ob-havo izi; to'shama oz
    F('#include <color_fragment>', `#include <color_fragment>
if (vQ.z > 0.5) { vec2 mp = vQ.z > 2.5 ? vJ.xz : vec2(vJ.x + vJ.z * 1.13, vJ.y); float a1 = mN(mp * 0.42), a2 = mN(mp * vec2(1.3, 2.3) + 7.0); diffuseColor.rgb *= 0.89 + 0.15 * a1 + 0.06 * a2;
  if (vQ.z < 1.5) { float nam = (1.0 - smoothstep(0.2, 1.1 + 1.6 * a1, vQ.y)) * smoothstep(0.25, 0.7, a2 + 0.2); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.80, 0.74, 0.68), nam); } }`);
    F('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ vec3 qN = inverseTransformDirection(normal, viewMatrix); reflectedLight.indirectDiffuse += directionalLights[0].color * (uQuyosh.y * 0.11 * (0.5 - 0.5 * qN.y)) * vec3(1.0, 0.82, 0.66) * material.diffuseColor * RECIPROCAL_PI; }`);
    F('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (uLed > 0.0) { vec3 sR = diffuseColor.rgb; float sY = dot(sR, vec3(0.30, 0.55, 0.15)), sN = clamp(sY * 2.9, 0.20, 0.88) * (1.0 - 0.30 * smoothstep(0.42, 0.82, sY)), sH = max(vQ.y, 0.0), sK;
  if (vQ.z > 2.5) sK = 0.62; else if (vQ.z > 1.5) sK = mix(0.30, 1.0, vJ.w) * 0.26; else sK = 0.66 * (0.35 + 0.65 * vJ.w) * (0.86 + 0.14 * cos((vJ.x + vJ.z) * 1.2)) * mix(0.35, 1.0, smoothstep(0.0, 3.5, sH)) * mix(0.12, 1.0, exp(-max(0.0, sH - 4.5) / 6.0));
  totalEmissiveRadiance += sR * vec3(1.0, 0.80, 0.57) * (sN * uLed * sK * vQ.x); }`);
  }); return m;
}
// [nomi, Yig, material] -> guruh; bo'shlari tashlanadi
export function guruhla(nom, L) { const g = new THREE.Group(); let n = 0; g.name = 'joy-' + nom; for (const [Y, m, s] of L) { if (!Y.I.length) continue; const o = new THREE.Mesh(Y.shakl(), m); o.name = g.name + '-' + s; o.castShadow = s !== 'maysa' && s !== 'tosh'; o.receiveShadow = true; g.add(o); n += Y.I.length / 3; } return { guruh: g, uchburchak: n, mesh: g.children.length }; }
