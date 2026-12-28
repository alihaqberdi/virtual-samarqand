// Daraxtlar, sifat 3. Toj silliq ko'pburchak edi: haydovchi tepasida osilib turganda "o'yinchoq" ekani bilinardi.
// 1) Hamma tojda bargli yuza va notekis chet (shader, uchburchak qo'shilmaydi). 2) Kamera yaqinidagi tojda barg to'plamlari (kartalar).
// 3) Tananing pasti ohak bilan oqlangan (Samarqand ko'chalarida shunday), po'stlog'i bor. 4) Soyasi dog'-dog': barg orasidan quyosh tushadi.
// Daraxtning joyi, bo'yi, tanasi va to'sig'i o'zgarmaydi. city.js dagi guruh (yaqin toj, uzoq toj, tana) ham o'z holicha: effekt moduli urilganda tojni
// uning matritsasi orqali silkitadi, kartalar har kadrda shu matritsaga ergashadi.
import * as THREE from 'three';
import { rng } from '../util.js';

const YAQIN = 62;          // m: shundan yaqinda kartalar chiziladi, 45 m dan boshlab asta kichrayib tojga singadi
const ENG_KOP = 300;       // bir vaqtda ko'pi bilan shuncha daraxt
const N = 256;

// ---------- barg rasmlari (kodda chiziladi). Qiymati rang emas, ko'paytuvchi: daraxtning o'z yashiliga ko'paytiriladi ----------
function rasm(chiz) {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true }); chiz(g);
  const d = new Uint8Array(g.getImageData(0, 0, N, N).data.buffer), s = [0, 0, 0, 0];
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; s[0] += d[i] * a; s[1] += d[i + 1] * a; s[2] += d[i + 2] * a; s[3] += a; }
  const o = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; }        // shaffof joy ham o'rtacha rangda: uzoqda qora hoshiya chiqmaydi
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return { t, k: 255 / o[1] };                       // k: o'rtacha yorug'likni 1 ga keltiruvchi son
}
function barg(g, x, y, b, uz, en, och, r) {
  const q = 255 * och, c = Math.cos(b), s = Math.sin(b), X = (u, v) => x + u * c - v * s, Y = (u, v) => y + u * s + v * c;
  g.fillStyle = `rgb(${Math.min(255, q * (0.86 + r() * 0.26)) | 0}, ${q | 0}, ${q * (0.70 + r() * 0.25) | 0})`;
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(X(uz * 0.42, en), Y(uz * 0.42, en), X(uz, 0), Y(uz, 0)); g.quadraticCurveTo(X(uz * 0.42, -en), Y(uz * 0.42, -en), x, y); g.fill();
}
const kartaRasmi = () => rasm(g => {                 // bitta to'plam: markazdan tarqalgan barglar, cheti yirtiq
  const r = rng(311); g.lineWidth = 2.2; g.strokeStyle = 'rgb(88, 78, 60)';
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + r(); g.beginPath(); g.moveTo(N / 2, N / 2); g.lineTo(N / 2 + Math.cos(a) * 88, N / 2 + Math.sin(a) * 88); g.stroke(); }
  for (let k = 0; k < 120; k++) { const t = k / 120, a = r() * 6.283, d = Math.sqrt(r()) * 96 * (1 - 0.22 * t); barg(g, N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d, a + (r() - 0.5) * 1.7, 19 + r() * 11, 6 + r() * 3.2, 0.40 + 0.42 * t + r() * 0.18, r); }
});
const sirtRasmi = () => rasm(g => {                  // takrorlanadigan bargli yuza: tagi to'q, ustidagi barglar och
  const r = rng(733); g.fillStyle = 'rgb(60, 66, 50)'; g.fillRect(0, 0, N, N);
  for (let k = 0; k < 760; k++) {
    const t = k / 760, x = r() * N, y = r() * N, a = r() * 6.283, uz = 17 + r() * 11, en = 5.5 + r() * 3, och = 0.32 + 0.48 * t + r() * 0.2, q = rng(k * 7 + 5);
    for (const dx of [0, N, -N]) for (const dy of [0, N, -N]) { if (x + dx < -30 || x + dx > N + 30 || y + dy < -30 || y + dy > N + 30) continue; barg(g, x + dx, y + dy, a, uz, en, och, rng(k * 7 + 5)); }
  }
});

// ---------- kartalar shakli: birlik tojning ustida tarqalgan 104 ta to'rtburchak ----------
const tojF = (x, y, z) => 0.9 + Math.sin(x * 4.6 + y * 2.9 + 0.4) * Math.sin(z * 4.3 - y * 2.2) * 0.17 + Math.sin(x * 9.5 + 1.3) * Math.sin(y * 8.2 + z * 9.1) * 0.08;      // city.js, makeCrown bilan bir xil
function kartalar(soni = 104) {
  const r = rng(97), P = [], C = [], M = [], U = [], R = [], I = [], a = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3();
  for (let k = 0; k < soni; k++) {
    const y = 1 - (k + 0.5) / soni * 1.86, q = Math.sqrt(Math.max(0, 1 - y * y)), f = k * 2.39996 + r() * 0.5; a.set(Math.cos(f) * q, y, Math.sin(f) * q);
    const L = tojF(a.x, a.y, a.z) * (0.80 + r() * 0.17), yy = a.y < -0.25 ? -0.25 + (a.y + 0.25) * 0.55 : a.y;
    n.set(a.x + (r() - 0.5) * 1.3, a.y + (r() - 0.5) * 1.3, a.z + (r() - 0.5) * 1.3).normalize();                      // karta tekisligi: tojga taxminan yotiq, lekin har biri boshqacha
    u.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(); w.crossVectors(n, u);
    const e = 0.82 + r() * 0.42, och = (0.56 + 0.5 * (a.y * 0.5 + 0.5)) * (0.86 + r() * 0.30), b = P.length / 3;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      P.push(a.x * L, yy * L, a.z * L); C.push((u.x * i + w.x * j) * e, (u.y * i + w.y * j) * e, (u.z * i + w.z * j) * e); U.push(i * 0.5 + 0.5, j * 0.5 + 0.5); R.push(och, och, och);
      M.push(a.x + (u.x * i + w.x * j) * 0.35, a.y + 0.15 + (u.y * i + w.y * j) * 0.35, a.z + (u.z * i + w.z * j) * 0.35);
    }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(), at = (nom, m, k) => g.setAttribute(nom, new THREE.Float32BufferAttribute(m, k));
  at('position', P, 3); at('normal', M, 3); at('uv', U, 2); at('color', R, 3); at('aChet', C, 3); g.setIndex(I); g.normalizeNormals();
  return g;
}

const YAQIN_GLSL = `(1.0 - smoothstep(${(YAQIN * 0.72).toFixed(1)}, ${YAQIN.toFixed(1)}, distance(instanceMatrix[3].xyz, cameraPosition)))`;
const f1 = v => v.toFixed(3);

// Tayyor (ro'yxatdan o'tgan) materialga qo'shimcha
function qosh(m, nom, yama) {
  const eski = m.onBeforeCompile, kalit = m.customProgramCacheKey();
  m.onBeforeCompile = function (sh, r) { eski.call(this, sh, r); yama(sh); };
  m.customProgramCacheKey = () => `${kalit}-${nom}`; m.needsUpdate = true;
}
// Teshik va notekis chet MSAA bilan yumshatiladi (alpha to coverage). Alfa ekranga yozilmaydi: aks holda sahifa foni ko'rinib qoladi.
const CHET = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const al = (sh, qayer, kod) => { const f = qayer[0] === 'v' ? 'vertexShader' : 'fragmentShader', b = `#include <${qayer.slice(2)}>`; sh[f] = sh[f].replace(b, kod.includes('@') ? kod.replace('@', b) : `${b}\n${kod}`); };

export function daraxtQur({ scene, env, tYuza, renderer }) {
  const silliq = !!(renderer && renderer.getContextAttributes && (renderer.getContextAttributes() || {}).antialias), kes = silliq ? '0.02' : '0.5';
  const asl = scene.children.find(g => g.isGroup && g.children.length > 2 && g.children[0].isInstancedMesh && g.children[2].isInstancedMesh && g.children[2].geometry.type === 'CylinderGeometry');
  if (!asl) return null;
  const tojMat = asl.children[0].material, tanaMat = asl.children[2].material, sirt = sirtRasmi(), karta = kartaRasmi(), uVaqt = { value: 0 };

  if (silliq) Object.assign(tojMat, CHET);
  // 1) toj yuzasi. Yaqinda toj sal kichrayadi va to'qroq bo'ladi: ustini kartalar yopadi, oralig'idan ichi ko'rinadi.
  qosh(tojMat, 'barg3', sh => {
    sh.uniforms.tSirt = { value: sirt.t };
    al(sh, 'v:common', 'varying float vTojY;');
    al(sh, 'v:begin_vertex', `vTojY = ${YAQIN_GLSL}; transformed *= 1.0 - 0.12 * vTojY;`);
    al(sh, 'f:common', 'uniform sampler2D tSirt;\nvarying float vTojY;');
    al(sh, 'f:lights_physical_fragment', `{
        vec3 bP = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz, bN = inverseTransformDirection(normal, viewMatrix), bw = bN * bN * bN * bN; bw /= bw.x + bw.y + bw.z; bP *= 0.46;
        vec3 b = texture2D(tSirt, bP.zy).rgb * bw.x + texture2D(tSirt, bP.xz).rgb * bw.y + texture2D(tSirt, bP.xy).rgb * bw.z;
        float bq = abs(dot(normal, normalize(vViewPosition)));
        bq += (b.g * ${f1(sirt.k)} - 1.0) * 0.42 - 0.24;                                      // cheti notekis: tekis qirra ko'rinmaydi
        float ba = clamp(bq / max(fwidth(bq), 1e-4) + 0.5, 0.0, 1.0); if (ba < ${kes}) discard; diffuseColor.a = ba;
        diffuseColor.rgb *= mix(vec3(1.0), b * ${f1(sirt.k)}, 0.85) * mix(1.0, 0.62, vTojY);
        normal = normalize(normal + (viewMatrix * vec4((b.r - b.b) * 3.0 - 0.6, b.g * ${f1(sirt.k)} - 1.0, (b.g - b.b) * 3.0 - 0.6, 0.0)).xyz * 0.35);
      }\n@`);
  });

  // 2) kartalar
  const kartaMat = env.reg(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, ...(silliq ? CHET : {}) }), 'karta3', sh => {
    sh.uniforms.tKarta = { value: karta.t }; sh.uniforms.uVaqt = uVaqt;
    al(sh, 'v:common', 'attribute vec3 aChet; uniform float uVaqt; varying vec2 vKarta;');
    al(sh, 'v:begin_vertex', `{
        mat3 im = mat3(instanceMatrix); vec3 k2 = vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])), joy = (instanceMatrix * vec4(position, 1.0)).xyz;
        float ol = (0.42 + 0.17 * sqrt(k2.x)) * ${YAQIN_GLSL} * smoothstep(0.7, 2.4, distance(joy, cameraPosition));           // m; kameraga tegib turgani chizilmaydi
        vec3 sh = vec3(sin(uVaqt * 1.7 + joy.x * 0.6 + joy.y), sin(uVaqt * 2.3 + joy.z * 0.7), cos(uVaqt * 1.9 + joy.z * 0.6 + joy.y)) * 0.035;      // yengil shabada
        transformed = position * mix(0.84, 1.0, ${YAQIN_GLSL}) + ((aChet * ol + sh) * im) / k2; vKarta = uv;                                   // uzoqda toj ichiga kiradi
      }`);
    al(sh, 'f:common', 'uniform sampler2D tKarta; varying vec2 vKarta;');
    al(sh, 'f:map_fragment', `{
        vec4 b = texture2D(tKarta, vKarta); vec2 bx = dFdx(vKarta) * ${f1(N)}, by = dFdy(vKarta) * ${f1(N)};
        float a = b.a * (1.0 + 0.25 * max(0.0, 0.5 * log2(max(dot(bx, bx), dot(by, by)))));                              // uzoqda barg yo'qolib ketmasin
        a = clamp((a - 0.5) / max(fwidth(a), 1e-4) + 0.5, 0.0, 1.0); if (a < ${kes}) discard; diffuseColor.a = a;
        diffuseColor.rgb *= mix(vec3(1.0), b.rgb * ${f1(karta.k)}, 0.9);
      }`);
    al(sh, 'f:lights_physical_fragment', 'normal = normalize(vNormal);\n@');           // karta ikki tomonidan ham toj sirtidek yoritiladi
  });
  const tor = new THREE.InstancedMesh(kartalar(), kartaMat, ENG_KOP);
  tor.name = 'barg3'; tor.count = 0; tor.frustumCulled = false; tor.castShadow = false; tor.receiveShadow = true; tor.matrixAutoUpdate = false; tor.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tor.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ENG_KOP * 3), 3); tor.instanceColor.setUsage(THREE.DynamicDrawUsage);

  // Daraxtlar ro'yxati: matritsa massivi va undagi o'rni
  const massiv = [], rang = [], orin = [], X = [], Z = [];
  for (let c = 0; c + 2 < asl.children.length; c += 3) { const t = asl.children[c], a = t.instanceMatrix.array, q = t.instanceColor.array; for (let i = 0; i < t.count; i++) { massiv.push(a); rang.push(q); orin.push(i); X.push(a[i * 16 + 12]); Z.push(a[i * 16 + 14]); } }
  const n = X.length, kim = new Int32Array(ENG_KOP), R2 = (YAQIN + 14) ** 2; let kx = Infinity, kz = 0;
  const yangila = (cx, cz) => {
    uVaqt.value = performance.now() / 1000 % 3600;
    const A = tor.instanceMatrix.array, C = tor.instanceColor.array;
    if ((cx - kx) ** 2 + (cz - kz) ** 2 > 144) {
      kx = cx; kz = cz; let k = 0;
      for (let i = 0; i < n && k < ENG_KOP; i++) { const a = X[i] - cx, b = Z[i] - cz; if (a * a + b * b < R2) { const o = orin[i], m = massiv[i], q = rang[i]; for (let j = 0; j < 16; j++) A[k * 16 + j] = m[o * 16 + j]; C[k * 3] = q[o * 3]; C[k * 3 + 1] = q[o * 3 + 1]; C[k * 3 + 2] = q[o * 3 + 2]; kim[k++] = i; } }
      tor.count = k; tor.instanceMatrix.needsUpdate = true; tor.instanceColor.needsUpdate = true; return;
    }
    let ozgardi = false;                              // urilgan daraxt silkinyapti: matritsasi o'zgargan nusxalar ergashadi
    for (let k = 0; k < tor.count; k++) { const m = massiv[kim[k]], o = orin[kim[k]] * 16, p = k * 16; if (A[p + 4] !== m[o + 4] || A[p + 6] !== m[o + 6] || A[p + 12] !== m[o + 12]) { for (let j = 0; j < 16; j++) A[p + j] = m[o + j]; ozgardi = true; } }
    if (ozgardi) tor.instanceMatrix.needsUpdate = true;
  };

  // 3) tana: pasti oqlangan, tik po'stloq naqshi
  qosh(tanaMat, 'tana3', sh => {
    sh.uniforms.tYuza = { value: tYuza };
    al(sh, 'v:common', 'varying vec4 vTana;');
    al(sh, 'v:begin_vertex', `{ vec4 tp = instanceMatrix * vec4(transformed, 1.0); float tq = fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(12.99, 78.23))) * 43758.5);
        vTana = vec4(tp.x + tp.z, tp.y - instanceMatrix[3].y - 0.3, length(instanceMatrix[0].xyz) > 0.34 && tq < 0.82 ? 1.0 : 0.0, tq); }`);
    al(sh, 'f:common', 'uniform sampler2D tYuza; varying vec4 vTana;');
    al(sh, 'f:color_fragment', `{
        vec4 t1 = texture2D(tYuza, vec2(vTana.x * 0.9 + vTana.w, vTana.y * 0.11)), t2 = texture2D(tYuza, vec2(vTana.x * 0.35, vTana.y * 0.35 + vTana.w));
        diffuseColor.rgb *= 0.72 + (t1.a - 0.5) * 1.1 + t2.g * 0.62;
        float oq = vTana.z * (1.0 - smoothstep(-0.02, 0.02, vTana.y - 1.18 - vTana.w * 0.22 + (t2.a - 0.5) * 0.10)) * (0.86 + (t1.a - 0.5) * 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.70, 0.69, 0.64) * mix(0.62, 1.0, smoothstep(-0.05, 0.40, vTana.y + (t2.g - 0.5) * 0.3)), clamp(oq, 0.0, 1.0));
      }`);
  });

  // 4) soya: tojning soyasida teshiklar
  const soyaMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  soyaMat.onBeforeCompile = sh => {
    sh.uniforms.tYuza = { value: tYuza };
    al(sh, 'v:common', 'varying vec3 vSoya;'); al(sh, 'v:begin_vertex', '#ifdef USE_INSTANCING\n vSoya = (instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n vSoya = transformed;\n#endif');
    al(sh, 'f:common', 'uniform sampler2D tYuza; varying vec3 vSoya;');
    al(sh, 'f:map_fragment', 'if (texture2D(tYuza, vSoya.xz * 0.043 + vSoya.y * 0.021).a * 0.7 + texture2D(tYuza, vSoya.zx * 0.11 + vSoya.y * 0.05).a * 0.3 > 0.59) discard;');
  };
  soyaMat.customProgramCacheKey = () => 'toj-soya3';
  for (let c = 0; c + 2 < asl.children.length; c += 3) asl.children[c].customDepthMaterial = asl.children[c + 1].customDepthMaterial = soyaMat;

  return { tor, tojMat: [tojMat, kartaMat], yangila, son: { daraxt: n, kartaUch: tor.geometry.index.count / 3 } };
}
