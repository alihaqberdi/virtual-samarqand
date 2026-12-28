// Shahar sifati 2: yo'l va yer uchun umumiy shovqin teksturasi va shader bo'laklari.
// Hammasi hisoblab chiqariladi (yuklab olinmaydi). Bitta 512 x 512 RGBA rasm turli masshtabda qayta-qayta ishlatiladi: 1,4 MB videoxotira.
import * as THREE from 'three';
import { rng } from '../util.js';

const N = 512;

// Davriy (cheti ulanadigan) silliq shovqin: har oktava uchun kichik tasodifiy katak, oradagisi yumshoq o'tish bilan.
function silliq(r, oktavalar) {
  const out = new Float32Array(N * N);
  for (const [n, kuch] of oktavalar) {
    const kat = new Float32Array(n * n); for (let i = 0; i < kat.length; i++) kat[i] = r() - 0.5;
    const i0 = new Uint16Array(N), i1 = new Uint16Array(N), w = new Float32Array(N), qator = new Float32Array(n);
    for (let x = 0; x < N; x++) { const f = x * n / N, a = Math.floor(f), t = f - a; i0[x] = a; i1[x] = (a + 1) % n; w[x] = t * t * (3 - 2 * t); }
    for (let y = 0; y < N; y++) {
      const a = i0[y] * n, b = i1[y] * n, t = w[y];
      for (let k = 0; k < n; k++) qator[k] = (kat[a + k] + (kat[b + k] - kat[a + k]) * t) * kuch;
      const o = y * N;
      for (let x = 0; x < N; x++) { const p = qator[i0[x]]; out[o + x] += p + (qator[i1[x]] - p) * w[x]; }
    }
  }
  return out;
}

// O'rtachasi 0,5, tarqalishi `yoyiq` bo'lgan 0..255 qatlamga aylantirish.
function qatlam(px, k, a, yoyiq) {
  let s = 0, q = 0; const n = a.length;
  for (let i = 0; i < n; i++) s += a[i]; s /= n;
  for (let i = 0; i < n; i++) q += (a[i] - s) * (a[i] - s);
  const m = yoyiq * 255 / (Math.sqrt(q / n) || 1);
  for (let i = 0; i < n; i++) { const v = 127.5 + (a[i] - s) * m; px[i * 4 + k] = v < 0 ? 0 : v > 255 ? 255 : v; }
}

// R: mayda dona (tosh donalari, faqat mayda: takrori ko'zga tashlanmaydi); G: dog'lar; B: yoriqlar; A: ikkinchi, maydaroq dog' (bo'yoq yeyilishi, chang cheti).
export function yuzaTekstura(aniqlik = 8) {
  const px = new Uint8Array(N * N * 4), r = rng(4207);
  const oq = new Float32Array(N * N), dona = new Float32Array(N * N);
  for (let i = 0; i < oq.length; i++) { const v = r(); oq[i] = v < 0.05 ? -1.5 : v > 0.94 ? 1.7 : (v - 0.5) * 1.3; }
  for (let y = 0; y < N; y++) {
    const o = y * N, p = ((y + 1) % N) * N;
    for (let x = 0; x < N; x++) { const x1 = (x + 1) % N; dona[o + x] = oq[o + x] * 0.55 + (oq[o + x1] + oq[p + x]) * 0.3 + oq[p + x1] * 0.15; }
  }
  qatlam(px, 0, dona, 0.17);
  qatlam(px, 1, silliq(r, [[4, 1], [8, 0.62], [16, 0.42], [32, 0.3], [64, 0.2]]), 0.17);
  qatlam(px, 3, silliq(r, [[9, 0.5], [18, 0.8], [37, 0.9], [74, 0.7], [128, 0.5]]), 0.17);
  // yoriqlar: burilib yuradigan ingichka chiziqlar, ba'zisi shoxlanadi
  const nuqta = (x, y, v) => { const i = (((y | 0) + N * 4) % N * N + ((x | 0) + N * 4) % N) * 4 + 2; if (px[i] < v) px[i] = v; };
  const yur = (x, y, b, uz, kuch, bosqich) => {
    for (let i = 0; i < uz; i++) {
      b += (r() - 0.5) * 0.55; x += Math.cos(b); y += Math.sin(b);
      const k = kuch * (0.55 + 0.45 * r());
      nuqta(x, y, k); if (r() < 0.6) nuqta(x + 1, y, k * 0.6); if (r() < 0.6) nuqta(x, y + 1, k * 0.6);
      if (bosqich < 2 && r() < 0.009) yur(x, y, b + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.7), uz * 0.35, kuch * 0.75, bosqich + 1);
    }
  };
  for (let k = 0; k < 7; k++) yur(r() * N, r() * N, r() * 6.283, 150 + r() * 330, 215 + r() * 40, 0);
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniqlik; t.needsUpdate = true;
  return t;
}

// ---------- shader bo'laklari ----------

// chiziqch: yarim eni w bo'lgan chiziqning f enli pikselga tushgan ulushi. Uzoqda chiziq yo'qolib-paydo bo'lmaydi, asta xiralashadi.
// uzuq: P oraliqda takrorlanadigan L uzunlikdagi bo'lak uchun xuddi shu hisob (uzuq chiziq, piyoda o'tish joyi, plita choki).
export const CHIZIQ_GLSL = `
  float chiziqch(float d, float w, float f) { return clamp((min(d + f * 0.5, w) - max(d - f * 0.5, -w)) / f, 0.0, 1.0); }
  float uzuq(float t, float P, float L, float f) {
    vec2 q = vec2(t - f * 0.5, t + f * 0.5) / P;
    vec2 I = (floor(q) + min(fract(q) * P / L, 1.0)) * L;
    return clamp((I.y - I.x) / f, 0.0, 1.0);
  }
  float tasodif(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

// yerDona: yer rasmining (84 sm/piksel) rangiga yaqindan ko'rinadigan donani qo'shadi. a: 2,7 m li, b: 15 m li namuna. O'rtacha rang o'zgarmaydi.
export const YER_GLSL = `
  vec3 yerDona(vec3 c, vec4 a, vec4 b) {
    float yashil = smoothstep(0.012, 0.06, c.g - max(c.r, c.b));
    float tosh = smoothstep(0.80, 0.93, a.r) * (1.0 - yashil);                  // mayda tosh: och nuqtalar
    float k = (a.r - 0.5) * mix(0.62, 1.05, yashil) + (a.a - 0.5) * mix(0.42, 0.8, yashil) + (b.g - 0.5) * 0.55;
    vec3 q = c * (1.0 + k);
    q = mix(q, q * vec3(1.12, 1.0, 0.80), clamp((b.a - 0.45) * 2.2, 0.0, 1.0) * yashil * 0.7);   // o't orasidagi qurigan joylar
    return q + tosh * vec3(0.10, 0.095, 0.082);
  }
`;
