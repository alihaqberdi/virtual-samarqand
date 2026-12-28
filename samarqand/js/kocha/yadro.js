// Ko'cha, yadro: hamma materialga umumiy yorug'lik qoidasi.
//   - quyosh soyasi uch xaritadan: yaqin (yumshoqligi to'siqgacha masofaga qarab), uzoq va mashinaniki;
//   - burchak va tirqishlarning qorayishi (tasvir.js dagi AO) faqat osmon yorug'ligiga ta'sir qiladi, quyoshga emas;
//   - havo: uzoqdagi narsa osmonning ufqdagi rangiga eriydi;
//   - rang ekranga siqilgan holda yoziladi (x / (1 + x)): MSAA yorug' osmon oldidagi ingichka shoxni ham silliq chiqaradi. tasvir.js qaytarib ochadi.
// Bor fayllarga tegmaydi: shahar modullari `env.reg` orqali shu qoidaga ulanadi (burchak.js).
import * as THREE from 'three';

const bir = (...v) => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1); t.needsUpdate = true; return t; };
export const OQ = bir(255, 255, 255, 255);

export const U = {
  uQuyosh: { value: new THREE.Vector3(0, 1, 0) },      // quyosh tomonga birlik vektor (sahna o'qlarida)
  uYarim: { value: 0.0056 },                           // quyosh yarim burchagining tangensi (haqiqiysi 0,00465)
  tSoyaY: { value: null }, tSoyaYc: { value: null }, uSoyaY: { value: new THREE.Matrix4() }, uSoyaYp: { value: new THREE.Vector4(0, 0, 1, 0) }, uSoyaYt: { value: 0.03 },
  tSoyaOc: { value: null }, uSoyaO: { value: new THREE.Matrix4() }, uSoyaOp: { value: new THREE.Vector4(0, 0, 1, 0) }, uSoyaOt: { value: 0.03 },
  tSoyaUc: { value: null }, uSoyaU: { value: new THREE.Matrix4() }, uSoyaUp: { value: new THREE.Vector4(0, 0, 1, 0) }, uSoyaUt: { value: 0.15 },
  uSoyaD: { value: new THREE.Vector4(1e5, 1e5 + 1, 1e5, 1e5 + 1) }, uSoyaDu: { value: new THREE.Vector2(1e5, 1e5 + 1) },      // yaqin, o'rta va uzoq xarita kameradan qaysi masofada (m) keyingisiga silliq o'tadi (soya.js, masofa)
  tSoyaMc: { value: null }, uSoyaM: { value: new THREE.Matrix4() }, uSoyaMp: { value: new THREE.Vector4(0, 0, 1, 0) },
  uMash: { value: new THREE.Vector4(0, 0, 1, 0) }, uMashY: { value: -100 }, uMashQ: { value: new THREE.Vector2() },      // mashina: x, z, burilish (cos, sin); g'ildirak tekkan balandlik; yo'lning qiyaligi (sahna x, z bo'yicha, tekis yerda 0)
  uMashO: { value: new THREE.Vector4(0.74, 2.10, 0.70, 1.26) }, uMashS: { value: 0 },      // tagidagi soyaning o'lchami: yarim eni, yarim uzunligi, g'ildirakning yonga va oldinga masofasi; kuzov markazi oldinga necha metr surilgan (mashina-boyoq.js, olcham)
  uMashB: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uMashBO: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0.74, 2.10, 0.70, 1.26)) }, uMashBY: { value: new THREE.Vector4() }, uMashBN: { value: 0 },      // boshlanish ekranida yonma-yon turgan mashinalar: x, z, cos, sin; o'lchamlari; yerning balandligi; nechta
  tAO: { value: OQ }, uEkran: { value: new THREE.Vector2(1920, 1080) },
  uVaqt: { value: 0 },                                 // soniya (shamol)
  uToldir: { value: 1 },                               // osmon yorug'ligining kuchi (soya ichida tafsilot ko'rinsin)
  uEksp: { value: 8 }, uSiq: { value: 1 },             // yorug'lik ko'paytmasi va siqish (aks xaritasi olinayotganda 1 va 0)
  tOsmon: { value: null }, uHavo: { value: new THREE.Vector4(0.0011, 0.012, 1, 0) },   // zichlik (1/m), balandlikka kamayishi (1/m), kuchi
};

export const SHOVQIN_GLSL = `
float xesh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 xesh2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec3 xesh3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float qiymat(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(xesh(i), xesh(i + vec2(1.0, 0.0)), f.x), mix(xesh(i + vec2(0.0, 1.0)), xesh(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * qiymat(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3; a *= 0.5; } return s; }
`;

// Osmon xaritasining yoyilishi: ufq yaqinida zichroq (osmon.js shu bilan chizadi)
export const OSMON_UV_GLSL = `
vec2 osmonUv(vec3 d) { float el = asin(clamp(d.y, -1.0, 1.0)) / 1.5707963; return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, 0.5 + 0.5 * sign(el) * sqrt(abs(el))); }
`;

const YORUG_GLSL = `
uniform highp sampler2D tSoyaY; uniform highp sampler2DShadow tSoyaYc; uniform highp sampler2DShadow tSoyaOc; uniform highp sampler2DShadow tSoyaUc; uniform highp sampler2DShadow tSoyaMc;
uniform mat4 uSoyaY, uSoyaO, uSoyaU, uSoyaM; uniform vec4 uSoyaYp, uSoyaOp, uSoyaUp, uSoyaMp, uSoyaD; uniform vec2 uSoyaDu; uniform float uSoyaYt, uSoyaOt, uSoyaUt;
uniform vec3 uQuyosh; uniform float uYarim, uEksp, uSiq; uniform sampler2D tAO; uniform sampler2D tOsmon; uniform vec2 uEkran; uniform vec4 uHavo, uMash; uniform float uMashY, uToldir; uniform vec2 uMashQ; uniform vec4 uMashO; uniform float uMashS; uniform vec4 uMashB[4], uMashBO[4], uMashBY; uniform float uMashBN;
float bAO = 1.0, bSoya = 1.0, bLak = 1.0, bQop = 1.0; vec3 bOtkaz = vec3(0.0);       // qorayish, soya, lak ulushi, qoplama (ingichka novda), orqadan o'tgan nurning rangi (barg)
${OSMON_UV_GLSL}
vec3 dunyoJoy() { return cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz; }
vec3 bYorugN(vec3 n) {          // barg: soyasi ikkala yuzasi uchun ham hisoblanadi (orqasidan yoritilgani ham ko'rinadi)
  #ifdef BARGLI
    return normalize((viewMatrix * vec4(uQuyosh, 0.0)).xyz);
  #else
    return n;
  #endif
}
// mashina tagi: osmon yorug'ligi kirmaydi, eng qorong'i joy g'ildirak yerga tekkan nuqta
float mashDog(vec2 q, vec2 b, float s, vec4 O) {
  vec2 p = abs(vec2(q.x * b.x - q.y * b.y, q.x * b.y + q.y * b.x - s)), k = p - O.xy, g = max(abs(p - O.zw) - vec2(0.085, 0.075), 0.0);
  float ich = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0);
  return mix(0.13, 1.0, smoothstep(-0.42, 0.28, ich)) * mix(0.10, 1.0, smoothstep(0.0, 0.24, length(g)));
}
float mashOsti(vec3 w) {
  float r = 1.0; if (uMashBN > 0.5) for (int i = 0; i < 4; i++) { vec2 b = w.xz - uMashB[i].xy; if (float(i) < uMashBN && dot(b, b) < 9.0 && abs(w.y - uMashBY[i] - 0.04) < 0.14) r *= mashDog(b, uMashB[i].zw, 0.0, uMashBO[i]); }
  vec2 q = w.xz - uMash.xy; if (dot(q, q) > 9.0 || abs(w.y - uMashY - dot(q, uMashQ) - 0.04) > 0.14) return r;
  return r * mashDog(q, uMash.zw, uMashS, uMashO);
}
float ignShovqin(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 vogel(int i, float n, float phi) { float r = sqrt((float(i) + 0.5) / n), t = float(i) * 2.39996323 + phi; return r * vec2(cos(t), sin(t)); }
float quyoshSoya(vec3 w, vec3 nv) {
  #ifndef ARZON
    // qiya qaralgan yerda bitta piksel bir necha metrni qoplaydi: nuqtalar shu bo'lak bo'ylab ham yoyiladi, aks holda ingichka soya uzuq-uzuq chiqadi
    vec3 wx = dFdx(w), wk = dFdy(w); if (dot(wx, wx) > dot(wk, wk)) wk = wx; wk *= min(1.0, 7.0 / (length(wk) + 1e-4));
  #endif
  vec3 n = inverseTransformDirection(nv, viewMatrix); float dk = distance(w.xz, cameraPosition.xz);
  float nl = dot(n, uQuyosh); if (nl <= 0.0) return 0.0;
  float phi = ignShovqin(gl_FragCoord.xy) * 6.2831853, qiya = sqrt(max(0.0, 1.0 - nl * nl)), s = 1.0;
  #ifdef ARZON
    // mayda narsa (barg, novda, o't): eng yaqin xaritadan 4 nuqta. Donasi ko'rinmaydi: har bargga bir-ikki piksel tushadi, MSAA o'rtalaydi
    { vec3 a = (uSoyaY * vec4(w + n * uSoyaYt * (0.7 + 1.8 * qiya), 1.0)).xyz * 0.5 + 0.5; vec2 c1 = abs(a.xy - 0.5); s = 0.0; a.z = min(a.z, 1.0); float ig = phi * 0.15915494;
      if (uSoyaYp.x > 0.0 && max(c1.x, c1.y) < 0.49 && dk < mix(uSoyaD.x, uSoyaD.y, ig)) { for (int i = 0; i < 4; i++) s += textureLod(tSoyaYc, vec3(a.xy + vogel(i, 4.0, phi) * max(1.5 * uSoyaYt, 0.022) * uSoyaYp.xy, a.z - uSoyaYp.w), 0.0); }
      else { a = (uSoyaO * vec4(w + n * uSoyaOt * (0.8 + 2.0 * qiya), 1.0)).xyz * 0.5 + 0.5; a.z = min(a.z, 1.0); c1 = abs(a.xy - 0.5);
        if (uSoyaOp.x > 0.0 && max(c1.x, c1.y) < 0.49 && dk < mix(uSoyaD.z, uSoyaD.w, ig)) { for (int i = 0; i < 4; i++) s += textureLod(tSoyaOc, vec3(a.xy + vogel(i, 4.0, phi) * max(1.4 * uSoyaOt, 0.045) * uSoyaOp.xy, a.z - uSoyaOp.w), 0.0); }
        else { a = (uSoyaU * vec4(w + n * uSoyaUt * (0.8 + 2.0 * qiya), 1.0)).xyz * 0.5 + 0.5; a.z = min(a.z, 1.0); c1 = abs(a.xy - 0.5); if (uSoyaUp.x > 0.0 && max(c1.x, c1.y) < 0.498 && dk < mix(uSoyaDu.x, uSoyaDu.y, ig)) { for (int i = 0; i < 4; i++) s += textureLod(tSoyaUc, vec3(a.xy + vogel(i, 4.0, phi) * 1.6 * uSoyaUt * uSoyaUp.xy, a.z - uSoyaUp.w), 0.0); } else s = 4.0; } }
      s *= 0.25; if (uSoyaMp.x > 0.0 && s > 0.0) { a = (uSoyaM * vec4(w + n * 0.006, 1.0)).xyz * 0.5 + 0.5; a.z = min(a.z, 1.0); c1 = abs(a.xy - 0.5); if (max(c1.x, c1.y) < 0.498) { float u = 0.0; for (int i = 0; i < 4; i++) u += textureLod(tSoyaMc, vec3(a.xy + vogel(i, 4.0, phi) * 0.02 * uSoyaMp.xy, a.z - uSoyaMp.w), 0.0); s = min(s, u * 0.25); } }
      return s; }
  #else
  vec3 p = (uSoyaY * vec4(w + n * uSoyaYt * (0.7 + 1.8 * qiya), 1.0)).xyz * 0.5 + 0.5; p.z = min(p.z, 1.0);      // xarita tubidan nariroq joy: tubidagi bilan bir xil
  vec2 ch = abs(p.xy - 0.5); float yaq = uSoyaYp.x > 0.0 ? (1.0 - smoothstep(0.46, 0.495, max(ch.x, ch.y))) * (1.0 - smoothstep(uSoyaD.x, uSoyaD.y, dk)) : 0.0;
  if (yaq > 0.0) {
    float R = min(uYarim * 38.0, 0.42), b = 0.0, k = 0.0;
    for (int i = 0; i < 14; i++) { float d = textureLod(tSoyaY, p.xy + vogel(i, 14.0, phi) * R * uSoyaYp.xy, 0.0).r; if (d < p.z - uSoyaYp.w) { b += d; k += 1.0; } }
    if (k > 0.5) {
      float m = (p.z - b / k) * uSoyaYp.z, r = clamp(uYarim * m, 1.05 * uSoyaYt, R); s = 0.0;
      vec3 fk = (uSoyaY * vec4(wk, 0.0)).xyz * 0.5; for (int i = 0; i < 22; i++) { vec3 k3 = fk * (fract(float(i) * 0.61803 + phi * 0.159) - 0.5); s += textureLod(tSoyaYc, vec3(p.xy + k3.xy + vogel(i, 22.0, phi) * r * uSoyaYp.xy, p.z + k3.z - uSoyaYp.w), 0.0); }
      s /= 22.0;
    }
  }
  if (yaq < 1.0) {
    float u = 1.0, or1 = 0.0; vec3 q = (uSoyaO * vec4(w + n * uSoyaOt * (0.8 + 2.0 * qiya), 1.0)).xyz * 0.5 + 0.5; q.z = min(q.z, 1.0); vec2 c2 = abs(q.xy - 0.5);
    or1 = uSoyaOp.x > 0.0 ? (1.0 - smoothstep(0.46, 0.495, max(c2.x, c2.y))) * (1.0 - smoothstep(uSoyaD.z, uSoyaD.w, dk)) : 0.0;
    if (or1 > 0.0) { u = 0.0; vec3 fk = (uSoyaO * vec4(wk, 0.0)).xyz * 0.5; for (int i = 0; i < 12; i++) { vec3 k3 = fk * (fract(float(i) * 0.61803 + phi * 0.159) - 0.5); u += textureLod(tSoyaOc, vec3(q.xy + k3.xy + vogel(i, 12.0, phi) * max(1.4 * uSoyaOt, 0.045) * uSoyaOp.xy, q.z + k3.z - uSoyaOp.w), 0.0); } u /= 12.0; }
    if (or1 < 1.0 && uSoyaUp.x > 0.0) {
      vec3 e = (uSoyaU * vec4(w + n * uSoyaUt * (0.8 + 2.0 * qiya), 1.0)).xyz * 0.5 + 0.5; e.z = min(e.z, 1.0); vec2 c3 = abs(e.xy - 0.5); float v = 1.0;
      if (max(c3.x, c3.y) < 0.498 && dk < uSoyaDu.y) { v = 0.0; vec3 fk = (uSoyaU * vec4(wk, 0.0)).xyz * 0.5; for (int i = 0; i < 9; i++) { vec3 k3 = fk * (fract(float(i) * 0.61803 + phi * 0.159) - 0.5); v += textureLod(tSoyaUc, vec3(e.xy + k3.xy + vogel(i, 9.0, phi) * 1.6 * uSoyaUt * uSoyaUp.xy, e.z + k3.z - uSoyaUp.w), 0.0); } v = mix(v / 9.0, 1.0, smoothstep(uSoyaDu.x, uSoyaDu.y, dk)); }
      u = mix(v, u, or1);
    }
    s = mix(u, s, yaq);
  }
  if (uSoyaMp.x > 0.0 && s > 0.0) {
    vec3 q = (uSoyaM * vec4(w + n * 0.006, 1.0)).xyz * 0.5 + 0.5; q.z = min(q.z, 1.0); vec2 c2 = abs(q.xy - 0.5);
    if (max(c2.x, c2.y) < 0.498) { float u = 0.0; float rm = clamp(dot(vec3(uMash.x, uMashY + 0.9, uMash.y) - w, uQuyosh) * uYarim * 3.2, 0.010, 0.30); for (int i = 0; i < 14; i++) u += textureLod(tSoyaMc, vec3(q.xy + vogel(i, 14.0, phi) * rm * uSoyaMp.xy, q.z - uSoyaMp.w), 0.0); s = min(s, u / 14.0); }
  }
  return s;
  #endif
}
`;

const AO_GLSL = `
#ifdef BARGLI
{ // barg yupqa: quyoshga qaragan yuzi nurni qaytaradi, teskari yuzidan sarg'ish-yashil nur o'tib turadi
  vec3 bG = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (dot(bG, vViewPosition) < 0.0) bG = -bG;
  float gl = dot(bG, normalize((viewMatrix * vec4(uQuyosh, 0.0)).xyz)); vec3 bK = directionalLights[0].color * bSoya * RECIPROCAL_PI;
  reflectedLight.directDiffuse = bK * (gl > 0.0 ? material.diffuseColor * gl : bOtkaz * -gl); reflectedLight.directSpecular *= smoothstep(-0.05, 0.15, gl);
}
#endif
{
  float ao = min(texture2D(tAO, gl_FragCoord.xy / uEkran).r, 1.0) * bAO * mashOsti(dunyoJoy());
  vec3 aa = 2.0404 * material.diffuseColor - 0.3324, ab = -4.7951 * material.diffuseColor + 0.6417, ac = 2.7552 * material.diffuseColor + 0.6903;
  reflectedLight.indirectDiffuse = mix(vec3(dot(reflectedLight.indirectDiffuse, vec3(0.2126, 0.7152, 0.0722))), reflectedLight.indirectDiffuse, 0.50); reflectedLight.indirectSpecular = mix(vec3(dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722))), reflectedLight.indirectSpecular, 0.70); reflectedLight.indirectDiffuse *= uToldir * max(vec3(ao), ((ao * aa + ab) * ao + ac) * ao);      // qorong'i burchakda yorug'lik sirtdan qaytib yuradi (Jimenez 2016)
  float anv = saturate(dot(geometryNormal, geometryViewDir)), aoS = computeSpecularOcclusion(anv, ao, material.roughness);
  reflectedLight.indirectSpecular *= aoS;
  #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect *= computeSpecularOcclusion(anv, ao, material.clearcoatRoughness);
  #endif
}
`;

export const HAVO_GLSL = `
{
  vec3 hw = dunyoJoy(), hv = hw - cameraPosition; float hd = length(hv); hv /= hd;
  float hk = uHavo.y, hy = hv.y * hd * hk, hyo = uHavo.x * exp(-hk * max(cameraPosition.y, 0.0)) * hd * (abs(hy) > 1e-3 ? (1.0 - exp(-hy)) / hy : 1.0);
  vec3 hq = normalize(vec3(hv.x, max(hv.y, 0.0) * 0.6 + 0.045, hv.z));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, textureLod(tOsmon, osmonUv(hq), 4.0).rgb, (1.0 - exp(-hyo)) * uHavo.z);
  gl_FragColor.rgb *= uEksp; gl_FragColor.rgb /= 1.0 + uSiq * max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b); gl_FragColor.a *= bQop;
}
`;

const LFB = THREE.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\( directionalLight, directLight \);/g, 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tbSoya = quyoshSoya( dunyoJoy(), bYorugN( nonPerturbedNormal ) ); directLight.color *= bSoya;');

// Materialni umumiy qoidaga ulash. kalit: shader matni bir xil bo'lgan materiallarga bir xil nom (three.js dasturni shu bilan topadi).
export function ulash(mat, kalit = '', patch = null) {
  if (mat.userData.burchak) return mat;
  mat.userData.burchak = kalit || 'std';
  mat.fog = false;
  mat.onBeforeCompile = sh => {
    if (patch) patch(sh);
    for (const k in U) sh.uniforms[k] = U[k];
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + YORUG_GLSL)
      .replace('#include <lights_fragment_begin>', LFB)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + AO_GLSL)
      .replace('#include <fog_fragment>', HAVO_GLSL);
  };
  mat.customProgramCacheKey = () => 'burchak|' + (kalit || 'std');
  return mat;
}

// Sirt materiali: rang, g'adir-budurlik, metall, normal va mayda qorayish GLSL bo'lagida hisoblanadi.
// `kod` ichida bor: wP (dunyo joyi), S.rang, S.gadir, S.metal, S.N (dunyo normali, uzunligi 1), S.ao, S.em, S.yalt (aksining kuchi, odatda 1). `bosh`: funksiyalar va varying lar.
// arzon: soyasi kam nuqtadan olinadi (barg, novda, o't)
export function sirtMat({ kalit, bosh = '', kod = '', vbosh = '', vkod = '', uniforms = {}, fizik = false, arzon = false, ...soz }) {
  const m = fizik ? new THREE.MeshPhysicalMaterial(soz) : new THREE.MeshStandardMaterial(soz);
  m.name = kalit; if (arzon) m.defines = { ...m.defines, ARZON: '' };
  return ulash(m, 'sirt-' + kalit, sh => {
    Object.assign(sh.uniforms, uniforms);
    if (vbosh) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + vbosh);
    if (vkod) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vkod);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>
        struct Sirt { vec3 rang; float gadir; float metal; vec3 N; float ao; vec3 em; float yalt; };
        ${bosh}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 wP = dunyoJoy(); Sirt S; S.rang = diffuseColor.rgb; S.gadir = roughness; S.metal = metalness; S.ao = 1.0; S.em = vec3(0.0); S.yalt = 1.0;
        S.N = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)); if (!gl_FrontFacing) S.N = -S.N;
        ${kod}
        diffuseColor.rgb = max(S.rang, vec3(0.002)); bAO = S.ao;`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = S.gadir;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = S.metal;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(S.N, 0.0)).xyz);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.specularColor *= S.yalt; material.specularF90 *= S.yalt;\n#ifdef USE_CLEARCOAT\n  material.clearcoat *= bLak;\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += S.em;');
  });
}

// To'liq ekran bosqichi (bitta uchburchak)
const UCH = new THREE.BufferGeometry(); UCH.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const TEKIS = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export class Ekran {
  constructor(frag, uniforms = {}, defines = {}) {
    this.u = uniforms;
    this.mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      vertexShader: 'in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'precision highp float; precision highp int; precision highp sampler2D;\n#define saturate(x) clamp(x, 0.0, 1.0)\nin vec2 vUv; out vec4 C;\n' + frag,
    });
    this.mesh = new THREE.Mesh(UCH, this.mat); this.mesh.frustumCulled = false;
  }
  chiz(renderer, rt) { renderer.setRenderTarget(rt); renderer.render(this.mesh, TEKIS); }
}

// Takrorlanadigan tasodifiy sonlar
export function tasodif(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
