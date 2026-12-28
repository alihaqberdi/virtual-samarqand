// Yo'l naqshi (naqsh.js, yolRasmlari) tayyor rasmdan olinadi: uning ikki shaderi kuchsiz kompyuterda 3 s dan yig'ilib, haydashni to'xtatardi. Rasmlari rasm/ da, videokartaning o'zidan olingan.
// Rasmlar shu naqshning tayyor pishirilgani. iz: shader matni va sonlaridan; naqsh o'zgarsa, iz mos kelmaydi: konsolga yoziladi va eskicha shader ishlaydi.
//   yol-1.webp  4096 x 3072, kulrang: tepadan yosh, yoriqqacha masofa, chang (A ning r, g, a; b doim 0)      yol-2.webp  2048 x 768: moy, bitum, iz (B ning g, b, a)      yol-3.png  2048 x 256: balandlik (B ning r), 16 bit: R katta, G kichik bayt
import * as THREE from 'three';
import { Ekran } from './yadro.js';

export const BAL = 0.04;      // balandlik oralig'i: -BAL..BAL m
export function izOl(mat) { const u = {}; for (const k in mat.uniforms) { const v = mat.uniforms[k].value; u[k] = Array.isArray(v) ? v.map(q => q.toArray ? q.toArray() : q) : v && v.toArray ? v.toArray() : 0; } const s = mat.fragmentShader + JSON.stringify(u); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(16); }

// q: [y, bo'yi]: rasmning shu bo'lagi. 48 MB li rasm birdan yuborilsa, kadr 90-130 ms to'xtaydi, shuning uchun uchga bo'lingan
const ol = async (nom, iz, q = null) => { const r = await fetch(`${nom}?v=${iz}`); if (!r.ok) throw new Error(`${nom}: ${r.status}`); const B = await r.blob(), s = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, b = await (q ? createImageBitmap(B, 0, q[0], 4096, q[1], s) : createImageBitmap(B, s)), t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };

// Qaytaradi: [A ni chizadigan bosqich, B niki, tashla()] yoki null (rasm yo'q yoki eskirgan)
// Rasmlar oldindan olinadi (yolOldin, shahar qurilayotganda): yechilishi alohida oqimda, parda ochilishini kechiktirmaydi
let oldin = null;
const R1 = new URL('./rasm-yol-1.webp', import.meta.url), R2 = new URL('./rasm-yol-2.webp', import.meta.url), R3 = new URL('./rasm-yol-3.png', import.meta.url), RASMLAR = [[R1, [0, 1024]], [R1, [1024, 1024]], [R1, [2048, 1024]], [R2], [R3]];
export function yolOldin() { return oldin || (oldin = (async () => { const j = await fetch(new URL('./rasm-yol.json', import.meta.url), { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null); return j ? { j, T: await Promise.all(RASMLAR.map(n => ol(n[0], j.iz, n[1]))) } : { j }; })()); }
export async function yolRasmi(matA, matB) {
  const { j, T } = await yolOldin(), iz = izOl(matA) + '-' + izOl(matB); if (!j || j.iz !== iz) { console.warn(`yo'l naqshining rasmi eskirgan yoki yo'q (${j && j.iz} o'rniga ${iz}): tools/yol-rasm.py`); return null; }
  oldin = null; const bosh = 'uniform highp sampler2D t1, t2; ', u = { t1: { value: T[3] }, t2: { value: T[4] } };
  const A = new Ekran(`uniform highp sampler2D t1, t2, t3; void main() { ivec2 p = ivec2(gl_FragCoord.xy); C = vec4(texelFetch(t1, p, 0).r, texelFetch(t2, p, 0).r, 0.0, texelFetch(t3, p, 0).r); }`, { t1: { value: T[0] }, t2: { value: T[1] }, t3: { value: T[2] } });
  const B = new Ekran(`${bosh}void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec2 b = texelFetch(t2, p, 0).rg * 255.0; C = vec4(((b.x * 256.0 + b.y) / 65535.0 * 2.0 - 1.0) * ${BAL}, texelFetch(t1, p, 0).r, texelFetch(t1, p + ivec2(0, 256), 0).r, texelFetch(t1, p + ivec2(0, 512), 0).r); }`, u);
  return { A, B, rasmlar: T, tashla() { for (const t of T) { const b = t.image; t.dispose(); b.close(); } A.mat.dispose(); B.mat.dispose(); } };
}

// Yozish uchun (ning brauzerdagi yarmi): ikki rasmning nuqtalaridan fayllar, base64
export async function yolYoz(renderer, rtA, rtB, matA, matB) {
  const oq = (rt, T) => { const a = new T(rt.width * rt.height * 4); renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, a); return a; }, a = oq(rtA, Uint8Array), b = oq(rtB, Uint16Array), f = THREE.DataUtils.fromHalfFloat;
  const yoz = async (w, h, turi, q, fn) => { const c = document.createElement('canvas'), g = c.getContext('2d'), I = new ImageData(w, h); c.width = w; c.height = h; for (let i = 0; i < w * h; i++) { fn(i, I.data, i * 4); I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0); const B = new Uint8Array(await (await new Promise(r => c.toBlob(r, turi, q))).arrayBuffer()); let s = ''; for (let i = 0; i < B.length; i += 32768) s += String.fromCharCode(...B.subarray(i, i + 32768)); return btoa(s); };
  const N = 4096 * 1024, M = 2048 * 256, kul = (d, o, v) => { d[o] = d[o + 1] = d[o + 2] = v; }; let eng = 0; for (let i = 0; i < M; i++) eng = Math.max(eng, Math.abs(f(b[i * 4])));
  return { iz: izOl(matA) + '-' + izOl(matB), olcham: [rtA.width, rtA.height, rtB.width, rtB.height], eng, fayl: { 'yol-1.webp': await yoz(4096, 3072, 'image/webp', 0.86, (i, d, o) => { const k = Math.floor(i / N); kul(d, o, a[(i % N) * 4 + [0, 1, 3][k]]); }), 'yol-2.webp': await yoz(2048, 768, 'image/webp', 0.88, (i, d, o) => { const k = Math.floor(i / M); kul(d, o, Math.round(255 * Math.min(1, Math.max(0, f(b[(i % M) * 4 + 1 + k]))))); }), 'yol-3.png': await yoz(2048, 256, 'image/png', 1, (i, d, o) => { const v = Math.round((Math.min(1, Math.max(-1, f(b[i * 4]) / BAL)) * 0.5 + 0.5) * 65535); d[o] = v >> 8; d[o + 1] = v & 255; d[o + 2] = 0; }) } };
}
