// Bulvarning materiali: bitta shader hamma qattiq narsaga (to'shama, ariq, granit, bronza, chiroq). Farqi nuqta ma'lumotida: rasm qatlami, rangi, g'adir-budurligi, turi.
import { sirtMat, U } from '../../kocha/yadro.js';
import { NX, NY } from './umumiy.js';
import { UX, UY } from './malumot.js';

export const TUR = { oddiy: 0, chiroq: 1, haykal: 2, yer: 3, ariq: 4, suv: 5, panjara: 6 };
const f = x => x.toFixed(6), rasmOl = async nom => { const r = await fetch(new URL('./rasm/' + nom, import.meta.url)); if (!r.ok) throw new Error(`bulvar: ${nom}: HTTP ${r.status}`); return createImageBitmap(await r.blob()); };

let tayyor = null;
// Rasm va materiallar to'rttala bo'lakka bitta: ikkinchi bo'lak shader ham, rasm ham qo'shmaydi. led.u: birinchi bo'lakniki, yuklagich hammasiga ko'chaning bitta uniformini beradi
export const materiallar = o => tayyor || (tayyor = qur(o).catch(x => { tayyor = null; throw x; }));

async function qur({ THREE, nafas }) {
  const led = { u: { value: 0 } }, N = 512, [a, p] = await Promise.all([rasmOl('qatlam.webp'), rasmOl('panjara.webp')]), n = a.height / N, B = new Uint8Array(N * N * 4 * n), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < n; i++) { g.drawImage(a, 0, i * N, N, N, 0, 0, N, N); await nafas(); for (let q = 0; q < N; q += 128) { B.set(g.getImageData(0, q, N, 128).data, (i * N + q) * N * 4); await nafas(); } } a.close();
  const t = new THREE.DataArrayTexture(B, N, N, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  const tp = new THREE.Texture(p); tp.wrapS = THREE.RepeatWrapping; tp.anisotropy = 8; tp.generateMipmaps = true; tp.minFilter = THREE.LinearMipmapLinearFilter; tp.flipY = false; tp.needsUpdate = true;
  const uni = q => { Object.defineProperty(q, 'uLed', { enumerable: true, get: () => led.u }); return q; };      // led.u ni yuklagich almashtiradi: qiymati shader yig'ilayotganda olinadi
  const vb = 'attribute vec2 aU; attribute vec2 aK; attribute vec4 aT; attribute vec4 aR; varying vec2 vU; varying vec2 vK; varying vec4 vT; varying vec3 vR;', vk = 'vU = aU; vK = aK; vT = aT; vR = aR.rgb;';
  const m = sirtMat({ kalit: 'joy-bulvar', roughness: 0.9, vbosh: vb, vkod: vk, uniforms: uni({ tBul: { value: t }, tPan: { value: tp } }), bosh: `uniform highp sampler2DArray tBul; uniform sampler2D tPan; uniform float uLed; varying vec2 vU; varying vec2 vK; varying vec4 vT; varying vec3 vR;
#define NUR vec3(1.0, 0.80, 0.57)
float chiroqNuri(vec2 k) { float n = floor((k.x - 6.0) / 24.0), q = 0.0; for (float i = 0.0; i < 2.0; i++) { float j = n + i, d = k.x - 6.0 - j * 24.0, l = k.y - (mod(j, 2.0) > 0.5 ? -3.9 : 3.9); q += 1.0 / pow(1.0 + (d * d + l * l) / 8.0, 1.8); } return q * smoothstep(14.0, 22.0, k.x); }`,
    kod: `vec2 g1 = dFdx(vU), g2 = dFdy(vU); float L = floor(vT.x + 0.5), Q = floor(vT.w + 0.5); vec3 C = vR * vR; if (Q == 6.0) { float pq = textureGrad(tPan, vU, g1, g2).r, pk = clamp(length(abs(g1) + abs(g2)) * 90.0, 0.0, 1.0); if (pq < mix(0.5, 0.12 + 0.55 * ignShovqin(gl_FragCoord.xy), pk)) discard; } S.gadir = vT.y / 255.0; S.metal = vT.z / 255.0;
if (Q == 4.0) { // ariq: tekis yuzaning ichida chuqurlik hisoblanadi (yer to'rida teshik yo'q). vU: o'qdan uzoqligi va bo'ylama masofa; vK: tepadagi yarim eni va chuqurligi
  vec3 V = normalize(wP - cameraPosition); float a = dot(V.xz, vec2(${f(NX)}, ${f(-NY)})), b = dot(V.xz, vec2(${f(UX)}, ${f(-UY)})), e = max(-V.y, 0.015), W = vK.x, D = vK.y, w1 = W * (D < 1.0 ? 0.80 : 0.32), q = (W - w1) / D, sg = a < 0.0 ? -1.0 : 1.0, kb = D / e, ks = (W - sg * vU.x) / (abs(a) + q * e);
  bool tub = kb < ks; float k = tub ? kb : ks, ch = clamp(k * e / D, 0.0, 1.0), y = vU.y + b * k; vec2 u = tub ? vec2(y, vU.x + a * k) * 0.5 : vec2(y, ch * D) * 0.5; C *= textureGrad(tBul, vec3(u, 3.0), vec2(g1.y, g1.x) * 0.6, vec2(g2.y, g2.x) * 0.6).rgb;
  float barg = textureGrad(tBul, vec3(u * 1.7, 6.0), g1, g2).g; C *= mix(1.0, 0.6, ch * ch); S.gadir = 0.85; S.ao = mix(1.0, 0.65, ch);
  if (tub) { float suv = D < 1.0 ? 1.0 : smoothstep(0.55, 0.25, abs(vU.x + a * k) / w1); C = mix(C * (0.55 + 0.7 * barg), vec3(0.030, 0.033, 0.024), suv * 0.88); S.gadir = mix(0.85, 0.45, suv); S.yalt = mix(1.0, D < 1.0 ? 0.45 : 0.12, suv); } else S.N = normalize(vec3(-sg * ${f(NX)}, q, sg * ${f(NY)}));
  S.rang = C; }
else {
  if (L > 0.5) C *= textureGrad(tBul, vec3(vU, L - 1.0), g1, g2).rgb;
  if (Q == 3.0) { C *= 0.80 + 0.36 * textureGrad(tBul, vec3(vU.yx * 0.137, 3.0), g1.yx * 0.137, g2.yx * 0.137).g * 1.0; if (uLed > 0.0) S.em = min(C, vec3(0.55)) * NUR * (uLed * 1.0 * mashOsti(wP) * (vK.x < -500.0 ? vK.y : chiroqNuri(vK))); }
  if (Q == 5.0) { S.gadir = 0.08; S.em = uLed > 0.0 ? C * NUR * uLed * 0.10 : vec3(0.0); }
  if (Q == 1.0) S.em = NUR * uLed * 0.9;
  if (Q == 2.0) { // bronza: pastdan sarg'ish projektor bilan yoritiladi, yelka va bosh ham yorug', yuqoriga qaragan yuz xiraroq
    float yR = dot(C, vec3(0.3, 0.55, 0.15)); if (uLed > 0.0) { float oL = max(0.0, dot(S.N, normalize(vec3(${f(UX + 0.55 * NX)}, -0.30, ${f(-UY - 0.55 * NY)})))); S.em = vec3(1.0, 0.76, 0.20) * (pow(max(yR, 0.001), 0.75) * uLed * (0.05 + 0.55 * oL * oL + 0.12 * oL) * (1.0 - 0.6 * smoothstep(0.3, 0.9, S.N.y))); } }
  S.rang = C; }` });
  // Panjaraning teshigi ham shu shaderda (tur 6): alohida material birinchi kirishda yana 0,3 s to'xtatardi
  const panS = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, map: tp, alphaTest: 0.4 }); panS.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = uv;'); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a = texture2D(map, vMapUv).r;'); };
  // Chiroq tagidagi maysaga tushgan nur: yer materiali shaharniki, shuning uchun ustidan qo'shiladi. Kunduzi (uLed 0) nuqtalari kadrdan tashqariga chiqadi, hech narsa chizilmaydi
  const nur = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: uni({ uEksp: U.uEksp }), vertexShader: 'uniform float uLed; varying vec2 vU; void main() { vU = uv; gl_Position = uLed > 0.0 ? projectionMatrix * modelViewMatrix * vec4(position, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }',
    fragmentShader: 'uniform float uLed, uEksp; varying vec2 vU; void main() { float r = dot(vU, vU); if (r > 1.0) discard; vec3 c = vec3(0.050, 0.052, 0.022) * uLed * uEksp * pow(1.0 - r, 2.0) / (1.0 + 7.0 * r); gl_FragColor = vec4(c / (1.0 + c), 0.0); }' });
  await nafas(); return { m, panS, nur, led };
}
