// Ko'cha: sirt naqshlari. Hammasi kod bilan, videokartada bir marta chiziladi (yuklab olingan rasm yo'q).
// Bitta plitka: `sirt(uv)` balandlik (m), rang (chiziqli) va g'adir-budurlikni beradi; undan ikki rasm chiqadi:
//   A: ildizdagi rang + balandlik, N: normal (x, y) + g'adir-budurlik + tirqish qorayishi.
import * as THREE from 'three';
import { Ekran, SHOVQIN_GLSL } from './yadro.js';

export const TAKROR_GLSL = SHOVQIN_GLSL + `
float tq(vec2 p, float per, float u) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(xesh(mod(i, per) + u), xesh(mod(i + vec2(1.0, 0.0), per) + u), f.x), mix(xesh(mod(i + vec2(0.0, 1.0), per) + u), xesh(mod(i + vec2(1.0, 1.0), per) + u), f.x), f.y); }
float tfbm(vec2 uv, float per, int n, float k) { float s = 0.0, a = 0.5, t = 0.0, u = per * 0.37; for (int i = 0; i < n; i++) { s += a * tq(uv * per, per, u); t += a; per *= 2.0; a *= k; u += 13.1; } return s / t; }
// Voronoy (takrorlanadi): masofa, chetgacha masofa, ikki tasodifiy son
vec4 tvor(vec2 uv, float per, float u) { vec2 q = uv * per, n = floor(q), f = q - n; float a = 9.0, b = 9.0; vec2 id = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(n + g, per), r = g + xesh2(c + u) * 0.86 + 0.07 - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = c; } else if (d < b) b = d; }
  return vec4(sqrt(a), sqrt(b) - sqrt(a), xesh2(id + u + 91.7)); }
vec4 tvorC(vec2 uv, vec2 per, float u) { vec2 q = uv * per, n = floor(q), f = q - n; float a = 9.0, b = 9.0; vec2 id = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(n + g, per), r = g + xesh2(c + u) * 0.86 + 0.07 - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = c; } else if (d < b) b = d; }
  return vec4(sqrt(a), sqrt(b) - sqrt(a), xesh2(id + u + 91.7)); }
float togri(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
`;

// Chizish navbati: rasm darrov qaytadi, ichi keyin chiziladi. Dasturlar drayverda parallel quriladi (naqshTayyorla), sahna shu paytda yig'ilaveradi, keyin naqshChiz
const ISH = [];
export function naqshTayyorla(r) { const s = new THREE.Scene(), a = ISH.filter(i => i.e); if (!a.length) return Promise.resolve(); s.children = a.map(i => i.e.mesh); r.setRenderTarget(a[0].rt); const v = r.compileAsync(s, new THREE.OrthographicCamera()); r.setRenderTarget(null); return v; }
export function naqshChiz(r) { for (const i of ISH.splice(0)) if (i.e) { i.e.chiz(r, i.rt); i.e.mat.dispose(); } else i.tugat(); r.setRenderTarget(null); }

export function rasm(r, w, h, frag, u = {}, o = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: o.yarim ? THREE.HalfFloatType : THREE.UnsignedByteType, format: o.format || THREE.RGBAFormat, generateMipmaps: o.mip !== false, minFilter: o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    wrapS: o.wrapS || THREE.RepeatWrapping, wrapT: o.wrapT || THREE.RepeatWrapping, depthBuffer: false, anisotropy: o.aniso || 16 });
  ISH.push({ e: new Ekran(frag, u), rt }); rt.texture.userData.rt = rt; rt.texture.name = o.nom || '';
  return rt.texture;
}

export function plitka(r, { olcham = 2048, metr, balandlik, kod, aoKuch = 260, nom = '' }) {
  const bosh = TAKROR_GLSL + kod, px = metr / olcham;
  const H = rasm(r, olcham, olcham, `${bosh} void main() { float h, g; vec3 c; sirt(vUv, h, c, g); C = vec4(h, 0.0, 0.0, 1.0); }`, {}, { yarim: true });
  const A = rasm(r, olcham, olcham, `${bosh} void main() { float h, g; vec3 c; sirt(vUv, h, c, g); C = vec4(sqrt(clamp(c, 0.0, 1.0)), clamp(h / ${balandlik.toFixed(5)}, 0.0, 1.0)); }`, {}, { nom: nom + 'A' });
  const N = rasm(r, olcham, olcham, `${bosh} uniform sampler2D tH; void main() { float h, g; vec3 c; sirt(vUv, h, c, g); const float p = 1.0 / ${olcham.toFixed(1)};
    vec2 s = vec2(textureLod(tH, vUv + vec2(p, 0.0), 0.0).r - textureLod(tH, vUv - vec2(p, 0.0), 0.0).r, textureLod(tH, vUv + vec2(0.0, p), 0.0).r - textureLod(tH, vUv - vec2(0.0, p), 0.0).r) / ${(2 * px).toFixed(7)};
    vec3 n = normalize(vec3(-s, 1.0)); float k = max(0.0, textureLod(tH, vUv, 2.5).r - h) + max(0.0, textureLod(tH, vUv, 4.5).r - h) * 0.7;
    C = vec4(n.xy * 0.5 + 0.5, g, clamp(1.0 - k * ${aoKuch.toFixed(1)}, 0.15, 1.0)); }`, { tH: { value: H } }, { nom: nom + 'N' });
  ISH.push({ tugat: () => H.userData.rt.dispose() });
  return { A, N, metr };
}

// ---------- asfalt: tosh donalari, orasida bitum va chang (3 m) ----------
export const ASFALT = {
  metr: 3, balandlik: 0.005, aoKuch: 420, nom: 'asfalt', kod: `
  vec3 tosh(vec2 r) { vec3 c = mix(vec3(0.122, 0.118, 0.113), vec3(0.315, 0.302, 0.282), r.x * r.x); c = mix(c, c * vec3(1.10, 0.95, 0.84), step(0.80, r.y)); return mix(c, c * vec3(0.92, 0.99, 1.07), step(r.y, 0.16)); }
  void sirt(vec2 uv, out float h, out vec3 rang, out float gadir) {
    vec2 p = uv + (vec2(tfbm(uv, 24.0, 3, 0.5), tfbm(uv + 0.37, 24.0, 3, 0.5)) - 0.5) * 0.003;
    vec4 a = tvor(p, 190.0, 3.0), b = tvor(p, 330.0, 17.0), c = tvor(p, 600.0, 41.0);
    float zich = tfbm(uv, 7.0, 4, 0.55);
    float ka = step(a.z, 0.13 + 0.17 * zich) * smoothstep(0.05, 0.30, a.y), kb = step(b.z, 0.62) * smoothstep(0.05, 0.32, b.y) * (1.0 - smoothstep(0.0, 0.4, ka)); float ab = max(ka, kb);
    float kc = step(c.z, 0.75) * smoothstep(0.05, 0.3, c.y) * (1.0 - smoothstep(0.0, 0.4, ab)), mayda = tfbm(uv, 420.0, 3, 0.7);
    h = 0.0012 + 0.0013 * ka * (0.65 + 0.35 * a.w) + 0.0010 * kb * (0.6 + 0.4 * b.w) + 0.0006 * kc + 0.0006 * mayda + 0.0011 * (tfbm(uv, 11.0, 4, 0.5) - 0.5);
    rang = mix(vec3(0.074, 0.070, 0.066), vec3(0.150, 0.134, 0.112), smoothstep(0.35, 0.8, mayda * 0.6 + zich * 0.4));
    rang = mix(rang, tosh(fract(c.zw * vec2(7.3, 5.1))) * 0.80, kc * 0.85); rang = mix(rang, tosh(fract(b.zw * vec2(9.7, 3.7))), kb * 0.92); rang = mix(rang, tosh(fract(a.zw * vec2(13.1, 4.3))) * 1.06, ka * 0.95);
    rang *= 0.86 + 0.28 * tfbm(uv, 5.0, 5, 0.6);
    gadir = 0.90 - 0.13 * max(ab, kc * 0.6) + 0.05 * (mayda - 0.5);
  }` };

// ---------- lyoss tuproq: kesakcha, mayda tosh, xas (3 m) ----------
export const TUPROQ = {
  metr: 3, balandlik: 0.03, aoKuch: 46, nom: 'tuproq', kod: `
  void sirt(vec2 uv, out float h, out vec3 rang, out float gadir) {
    float katta = tfbm(uv, 6.0, 6, 0.55), orta = tfbm(uv + 0.31, 40.0, 5, 0.6), don = tfbm(uv, 300.0, 3, 0.7);
    vec4 k = tvor(uv + (orta - 0.5) * 0.01, 84.0, 5.0), t = tvor(uv, 150.0, 29.0), t2 = tvor(uv, 47.0, 77.0);
    float kes = smoothstep(0.02, 0.45, k.y) * step(k.z, 0.34 + 0.3 * katta), to = step(t.z, 0.055) * smoothstep(0.08, 0.35, t.y), to2 = step(t2.z, 0.035) * smoothstep(0.35, 0.62, 1.0 - t2.x);
    h = 0.012 * katta + 0.0045 * orta + 0.0016 * don + 0.0046 * kes * (0.4 + 0.6 * k.w) + 0.0040 * to + 0.0100 * to2;
    rang = mix(vec3(0.200, 0.152, 0.104), vec3(0.330, 0.265, 0.190), smoothstep(0.28, 0.72, 0.45 * katta + 0.35 * orta + 0.2 * don));
    rang *= 0.90 + 0.18 * kes; rang = mix(rang, vec3(0.30, 0.285, 0.26) * (0.6 + 0.8 * t.w), to); rang = mix(rang, vec3(0.34, 0.32, 0.29) * (0.6 + 0.7 * t2.w), to2);
    gadir = 0.96 - 0.1 * max(to, to2);
  }` };

// ---------- qishki maysa: yotgan sarg'ish poya, orasida yashil va tuproq (3 m) ----------
export const MAYSA = {
  metr: 3, balandlik: 0.012, aoKuch: 110, nom: 'maysa', kod: `
  float poya(vec2 uv, float per, float bur, float u, out vec2 id) {      // yo'nalishi har xil qisqa chiziqlar
    float eng = 0.0; id = vec2(0.0); vec2 q = uv * per, n = floor(q), f = q - n;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(n + g, per); vec3 r = xesh3(c + u); float a = bur + (r.z - 0.5) * 2.4; vec2 d = f - g - r.xy, t = vec2(cos(a), sin(a)); float l = dot(d, t), w = abs(dot(d, vec2(-t.y, t.x)) + 0.18 * l * l * (r.x - 0.5)), k = (1.0 - smoothstep(0.55, 0.95, abs(l))) * (1.0 - smoothstep(0.015, 0.085, w)) * (0.5 + 0.5 * r.y); if (k > eng) { eng = k; id = r.xy; } }
    return eng; }
  void sirt(vec2 uv, out float h, out vec3 rang, out float gadir) {
    float katta = tfbm(uv, 5.0, 5, 0.55), orta = tfbm(uv + 0.31, 34.0, 4, 0.6), don = tfbm(uv, 280.0, 3, 0.7);
    h = 0.0050 * katta + 0.0014 * don; rang = mix(vec3(0.150, 0.113, 0.076), vec3(0.235, 0.185, 0.128), orta);
    float qalin = smoothstep(0.30, 0.62, katta * 0.65 + orta * 0.35), bur = 6.0 * tfbm(uv, 4.0, 2, 0.5);
    for (int i = 0; i < 6; i++) { vec2 id; float per = 112.0 + float(i) * 27.0, p = poya(uv, per, bur + float(i) * 1.1, 7.0 + float(i) * 31.0, id) * step(xesh(id * 91.0 + float(i)), qalin + 0.16);          // tuk eni 3-4 mm, uzunligi 3-4 sm
      vec3 sariq = mix(vec3(0.355, 0.295, 0.175), vec3(0.225, 0.183, 0.105), id.x), yashil = mix(vec3(0.090, 0.112, 0.042), vec3(0.148, 0.158, 0.064), id.y);
      float k = smoothstep(0.08, 0.40, p); rang = mix(rang * (1.0 - 0.10 * k), mix(sariq, yashil, step(0.50 + 0.6 * (katta - 0.5), fract(id.x * 7.7 + id.y * 3.3))) * (0.62 + 0.48 * p), k); h = max(h, 0.0024 * float(i + 1) / 6.0 + 0.0034 * p * qalin + 0.0035 * katta); }
    gadir = 0.92;
  }` };

// yashil fasl: o'sha naqsh, tuki ko'proq yashil, tuprog'i to'qroq
export const MAYSA_YOZ = { ...MAYSA, kod: MAYSA.kod.replace('step(0.50 + 0.6 * (katta - 0.5)', 'step(0.16 + 0.6 * (katta - 0.5)').replace('vec3(0.150, 0.113, 0.076), vec3(0.235, 0.185, 0.128), orta', 'vec3(0.092, 0.080, 0.045), vec3(0.150, 0.125, 0.075), orta').replace('qalin + 0.16)', 'qalin + 0.34)') };

// ---------- beton (bordyur, ariq): g'ovak, dog', oqma (2 m) ----------
export const BETON = {
  metr: 2, balandlik: 0.004, aoKuch: 300, nom: 'beton', kod: `
  void sirt(vec2 uv, out float h, out vec3 rang, out float gadir) {
    float a = tfbm(uv, 5.0, 6, 0.58), b = tfbm(uv + 0.17, 60.0, 5, 0.62), c = tfbm(uv, 380.0, 2, 0.7); vec4 g = tvor(uv, 120.0, 9.0), g2 = tvor(uv, 46.0, 19.0), t = tvor(uv, 260.0, 33.0);
    float gov = (1.0 - smoothstep(0.10, 0.24, g.x)) * step(g.z, 0.22) + (1.0 - smoothstep(0.08, 0.20, g2.x)) * step(g2.z, 0.16);
    h = 0.0022 + 0.0009 * (b - 0.5) + 0.0005 * (c - 0.5) - 0.0016 * min(gov, 1.0);
    rang = mix(vec3(0.255, 0.242, 0.220), vec3(0.430, 0.412, 0.380), smoothstep(0.25, 0.75, 0.55 * a + 0.45 * b)); rang = mix(rang, rang * mix(vec3(0.72), vec3(1.25, 1.22, 1.15), t.w), 0.45 * step(t.z, 0.5) * smoothstep(0.05, 0.3, t.y));
    rang *= 1.0 - 0.45 * min(gov, 1.0); rang *= 0.92 + 0.16 * c; gadir = 0.90 - 0.06 * b;
  }` };

// ---------- yo'lak plitkasi 20 x 10 sm, g'isht terimi, ikki rang (2 m) ----------
export const PLITKA = {
  metr: 2, balandlik: 0.010, aoKuch: 120, nom: 'plitka', kod: `
  void sirt(vec2 uv, out float h, out vec3 rang, out float gadir) {
    vec2 m = uv * 2.0, c = vec2(m.x / 0.2, m.y / 0.1); float qat = floor(c.y); c.x += 0.5 * mod(qat, 2.0); vec2 id = vec2(mod(floor(c.x), 10.0), mod(qat, 20.0)), f = (fract(c) - 0.5) * vec2(0.2, 0.1); vec3 r = xesh3(id + 5.0);
    f += (r.xy - 0.5) * 0.0022; float d = togri(f, vec2(0.0965, 0.0465) - 0.006) - 0.006, chet = smoothstep(0.0, -0.0055, d), ich = step(d, 0.0);
    float b = tfbm(uv + 0.17, 70.0, 5, 0.62), a = tfbm(uv, 4.0, 5, 0.55), don = tfbm(uv, 400.0, 2, 0.7); vec4 t = tvor(uv, 300.0, 33.0), sin1 = tvor(uv + (b - 0.5) * 0.02, 26.0, 3.0);
    float sinish = step(0.94, r.z) * (1.0 - smoothstep(0.0, 0.05, sin1.y)) * ich;                   // singan plitka
    h = ich * (0.0052 * sqrt(chet) + 0.0014 * (r.z - 0.5) + 0.0022 * dot(f, r.xy - 0.5) / 0.1 + 0.0006 * (b - 0.5) + 0.0004 * don) + 0.0006 * b - 0.003 * sinish;
    vec3 kul = mix(vec3(0.255, 0.245, 0.228), vec3(0.350, 0.335, 0.310), r.x), qiz = mix(vec3(0.270, 0.150, 0.108), vec3(0.330, 0.195, 0.145), r.y);
    float yol = step(0.5, fract(id.y / 10.0)) * step(fract(id.y / 10.0), 0.69); vec3 pl = mix(kul, qiz, yol); pl *= 0.84 + 0.32 * b; pl = mix(pl, pl * mix(0.7, 1.3, t.w), 0.4 * step(t.z, 0.5));
    vec3 qum = mix(vec3(0.200, 0.160, 0.112), vec3(0.290, 0.235, 0.170), don); rang = mix(qum, pl, chet * 0.85 + 0.15 * ich); rang = mix(rang, qum, 0.42 * smoothstep(0.48, 0.75, a)); rang *= 1.0 - 0.5 * sinish; gadir = mix(0.95, 0.84, chet);
  }` };

// ---------- yo'l xaritasi: (bo'ylab 96 m) x (ko'ndalang 9 m). Yamoq, yoriq, chiziq, chang ----------
// A: yosh (0 yangi qora, 1 eski kulrang), yoriqqacha masofa / 0,10 m, chiziq bo'yog'i, chang.  B (yarim aniqlik): balandlik (m), moy dog'i, bitum quyilgan yoriq, tekislangan iz
export const YOL_UZUN = 96, YOL_EN = 9;
const YOL_KOD = `
  uniform vec4 uY[14], uYb[14], uTor[2]; uniform vec2 uSh[8]; uniform vec4 uZebra, uTim, uChok;
  float fb(vec2 p, int n) { float s = 0.0, a = 0.5, t = 0.0; for (int i = 0; i < n; i++) { s += a * qiymat(p); t += a; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 19.1; a *= 0.52; } return s / t; }
  float el(float x, float u, float d) { return (qiymat(vec2(x * d, u)) - 0.5) + 0.5 * (qiymat(vec2(x * d * 2.7, u + 3.0)) - 0.5) + 0.13 * (qiymat(vec2(x * d * 7.3, u + 7.0)) - 0.5) + 0.05 * (qiymat(vec2(x * d * 21.0, u + 11.0)) - 0.5); }
  // uChok: o'rtadagi chokning tebranishi (m), uzilish chegarasi (0: uzluksiz), bitum quyilish chegarasi; w = 1: naqshning oxirgi 8 metri boshiga silliq ulanadi (uzun yo'lda har 96 m da ko'ndalang pog'ona qolmaydi)
  void main() {
    vec4 jami = vec4(0.0); float ulan = uChok.w * smoothstep(${YOL_UZUN - 8}.0, ${YOL_UZUN}.0, vUv.x * ${YOL_UZUN}.0);
    for (int nus = 0; nus < 2; nus++) { float ogir = nus == 0 ? 1.0 - ulan : ulan; if (ogir <= 0.0) continue;
    float s = (vUv.x - float(nus)) * ${YOL_UZUN}.0, t = (vUv.y - 0.5) * ${YOL_EN}.0, at = abs(t); vec2 p = vec2(s, t);
    float f1 = fb(p * vec2(0.21, 0.9), 5), f2 = fb(p * 1.7 + 40.0, 6), f3 = fb(p * vec2(0.09, 3.2) + 80.0, 4), f4 = fb(p * 7.0 + 11.0, 4), f5 = fb(p * vec2(0.55, 0.55) + 23.0, 5);
    float yosh = 0.80 + 0.34 * (f1 - 0.5) + 0.22 * (f3 - 0.5) + 0.16 * (f2 - 0.5), bal = 0.013 * (f1 - 0.5) + 0.004 * (f2 - 0.5), yd = 0.10, quy = 0.0;
    float iz = exp(-pow((at - 1.17) / 0.24, 2.0)) + exp(-pow((at - 2.58) / 0.24, 2.0)), orta = exp(-pow((at - 1.87) / 0.30, 2.0));
    bal -= 0.0055 * iz; yosh -= 0.07 * iz * (0.6 + 0.8 * f3);
    // yamoqlar
    for (int i = 0; i < 14; i++) { if (uY[i].z <= 0.0) continue; float c = cos(uYb[i].x), q = sin(uYb[i].x); vec2 d = p - uY[i].xy; d = vec2(c * d.x + q * d.y, -q * d.x + c * d.y); float yn = abs(uYb[i].z), k = togri(d, uY[i].zw) + (fb(p * 2.3 + yn * 17.0, 4) - 0.5) * 0.07 + (f4 - 0.5) * 0.012;
      float m = smoothstep(0.012, -0.012, k); yosh = mix(yosh, uYb[i].y + 0.25 * (f2 - 0.5) + 0.12 * (f1 - 0.5), m); bal += (uYb[i].w + 0.006 * (fb(p * 1.3 + yn * 5.0, 3) - 0.5)) * smoothstep(0.03, -0.05, k); yd = mix(yd, 0.10, smoothstep(0.0, -0.10, k));
      yd = min(yd, abs(k) + 0.0010 + 0.05 * step(0.0, uYb[i].z) * smoothstep(0.42, 0.62, fb(p * 0.9 + yn * 3.0, 3))); quy = max(quy, step(uYb[i].z, 0.0) * smoothstep(0.16, 0.10, abs(k))); }
    // bo'ylama yoriq: o'rtadagi chok (ko'p joyi bitum bilan quyilgan), chap qator chetida ingichka yoriq
    for (int i = 0; i < 2; i++) { float u = float(i) * 17.3 + 2.0, d = abs(t - (i == 0 ? 0.19 : 2.70) - el(s, u, i == 0 ? 0.16 : 0.33) * (i == 0 ? uChok.x : 0.55)) * 0.95, bor = i == 0 ? (uChok.y > 0.0 ? smoothstep(uChok.y, uChok.y + 0.07, qiymat(vec2(s * 0.075, u + 5.0))) : 1.0) : smoothstep(0.54, 0.59, qiymat(vec2(s * 0.11, u + 5.0)));
      d += (1.0 - bor) * 0.12; yd = min(yd, d); if (i == 0) quy = max(quy, smoothstep(uChok.z, uChok.z + 0.06, qiymat(vec2(s * 0.06, u + 31.0))) * smoothstep(0.16, 0.10, d)); }
    // ko'ndalang yoriq: uSh = (joyi, quyilganmi)
    for (int i = 0; i < 8; i++) { if (uSh[i].x < -10.0) continue; float u = float(i) * 7.9 + 60.0, d = abs(s - uSh[i].x - el(t, u, 0.42) * 0.95) * 0.93, bor = smoothstep(0.30, 0.36, qiymat(vec2(t * 0.33, u)) + 0.4 * uSh[i].y); d += (1.0 - bor) * 0.12; yd = min(yd, d); quy = max(quy, uSh[i].y * smoothstep(0.16, 0.10, d)); }
    // to'rsimon yoriq: faqat bitta joyda, yo'l chetida (uTim: joyi va yarim o'lchami)
    { vec2 q = p + (vec2(fb(p * 3.1, 3), fb(p * 3.1 + 9.0, 3)) - 0.5) * 0.22; q *= 9.5; vec2 n = floor(q), f = q - n; float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + xesh2(n + g + 7.0) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      float d = (sqrt(b) - sqrt(a)) * 0.5 / 9.5, j = smoothstep(1.0, 0.62, length((p - uTim.xy) / uTim.zw) + (fb(p * 1.9 + 131.0, 4) - 0.5) * 0.8); yd = min(yd, d + 0.0010 + 0.004 * smoothstep(0.45, 0.60, f4) + (1.0 - j) * 0.12); yosh -= 0.05 * j; bal -= 0.005 * j; }
    // chiziqlar: o'rtada uzuq chiziq (2 m / 6 m), piyodalar o'tish joyi
    float eyil = fb(p * 1.1 + 57.0, 6) * 0.55 + f4 * 0.45, b0 = 0.0; { float q = mod(s, 8.0) - 3.0; b0 = smoothstep(0.012, -0.012, togri(vec2(q, t), vec2(1.0, 0.055)) + (f4 - 0.5) * 0.012) * smoothstep(0.40, 0.55, eyil + 0.10); }
    { float zs = s - uZebra.x, k = mod(t + 0.4, 0.8) - 0.4, d = max(abs(zs) - uZebra.y, abs(k) - 0.20) ; d = max(d, at - 3.45); b0 = max(b0 * step(uZebra.y + 0.8, abs(zs)), smoothstep(0.014, -0.014, d + (f4 - 0.5) * 0.014) * smoothstep(0.43, 0.60, eyil + 0.16 - 0.17 * iz)); }
    // chetga yig'ilgan lyoss changi
    float ch = at + (f5 - 0.5) * 1.7 + (f4 - 0.5) * 0.35, chang = smoothstep(2.95, 3.95, ch) * 0.95 + 0.32 * smoothstep(0.52, 0.78, f5) * (1.0 - 0.7 * iz) + 0.22 * smoothstep(0.35, 0.0, at) * f2;
    // moy dog'lari: qatorning o'rtasida
    float moy = orta * smoothstep(0.42, 0.85, f3 * 0.6 + f2 * 0.5) * 0.7; { vec2 q = p * vec2(0.42, 0.9), n = floor(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = n + vec2(x, y); vec3 r = xesh3(g + 3.0); vec2 d = (q - g - r.xy) / vec2(0.42, 0.9); moy = max(moy, step(0.66, r.z) * smoothstep(1.0, 0.35, length(d) / (0.07 + 0.20 * fract(r.z * 9.0)) + (f4 - 0.5) * 0.9) * 0.85); } }
    // tormoz izi: qo'sh qora chiziq (uTor: boshi, oxiri, boshidagi va oxiridagi o'rni)
    for (int i = 0; i < 2; i++) { vec4 z = uTor[i]; if (z.y <= z.x) continue; float k = (s - z.x) / (z.y - z.x), tc = mix(z.z, z.w, smoothstep(0.0, 1.0, k)), ko = smoothstep(0.0, 0.3, k) * smoothstep(1.0, 0.8, k);
      for (int j = 0; j < 2; j++) { float d = abs(t - tc - (j == 0 ? 0.71 : -0.71)); moy = max(moy, ko * smoothstep(0.100, 0.055, d + (f4 - 0.5) * 0.03) * (0.26 + 0.34 * qiymat(vec2(s * 2.2, t * 46.0)))); } }
    CHIQ }
    C = jami;
  }`;
// olcham: bo'yi (piksel); chiziq: false bo'lsa bo'yoq chizilmaydi (halqa.js uni shader'da hisoblaydi)
export function yolRasmlari(r, { yamoq, yoriq, zebra, timsoh = [0, 0, 0.01, 0.01], tormoz = [], olcham = 8192, chiziq = true, chok = [0.20, 0, 0.26], davriy = false }) {
  const n = 14, Y = [], Yb = []; for (let i = 0; i < n; i++) { const y = yamoq[i]; Y.push(new THREE.Vector4(...(y ? [y.s, y.t, y.uzun / 2, y.en / 2] : [0, 0, 0, 0]))); Yb.push(new THREE.Vector4(...(y ? [y.bur || 0, y.yosh, (i + 1) * (y.quy ? -1 : 1), y.bal || 0] : [0, 0, 0, 0]))); }
  const sh = [], to = []; for (let i = 0; i < 8; i++) sh.push(new THREE.Vector2(...(yoriq[i] || [-50, 0]))); for (let i = 0; i < 2; i++) to.push(new THREE.Vector4(...(tormoz[i] || [0, 0, 0, 0])));
  const u = { uY: { value: Y }, uYb: { value: Yb }, uSh: { value: sh }, uZebra: { value: new THREE.Vector4(zebra.s, zebra.en / 2, chiziq ? 1 : 0, 0) }, uTim: { value: new THREE.Vector4(...timsoh) }, uTor: { value: to }, uChok: { value: new THREE.Vector4(...chok, davriy ? 1 : 0) } };
  const A = rasm(r, olcham, olcham / 4, TAKROR_GLSL + YOL_KOD.replace('CHIQ', 'jami += ogir * vec4(clamp(yosh, 0.0, 1.0), clamp(yd / 0.10, 0.0, 1.0), clamp(b0 * uZebra.z, 0.0, 1.0), clamp(chang, 0.0, 1.0));'), u, { wrapT: THREE.ClampToEdgeWrapping, nom: 'yolA' });
  const B = rasm(r, olcham / 2, olcham / 16, TAKROR_GLSL + YOL_KOD.replace('CHIQ', 'jami += ogir * vec4(bal, moy, quy, iz);'), u, { wrapT: THREE.ClampToEdgeWrapping, yarim: true, nom: 'yolB' });
  return { A, B };
}
