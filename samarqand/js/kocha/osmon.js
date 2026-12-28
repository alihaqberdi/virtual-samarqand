// Ko'cha: osmon va quyosh. Osmon rangi havodagi yorug'lik sochilishidan hisoblanadi (Reley, chang, ozon), bulutlari shovqindan; hammasi bir marta
// bitta rasmga chiziladi. Quyoshning rangi va kuchi shu hisobning o'zidan chiqadi, shuning uchun quyosh, osmon va soyaning nisbati haqiqiydagidek.
import * as THREE from 'three';
import { VAQTLAR, DAVRA, keyingisi } from './vaqt.js';
import { U, OQ, Ekran, SHOVQIN_GLSL, OSMON_UV_GLSL } from './yadro.js';

// ---------- Tun: ko'cha chiroqlarining yerga va devorga tushadigan nuri, mashinaning oldingi chirog'i ----------
// Haqiqiy yorug'lik manbasi qo'yilmaydi: hamma chiroqning nuri bir marta hisoblanib, osmon rasmining bo'sh turgan alfa qatlamiga yoziladi (chap yarmi: yorug'lik, o'ng yarmi: yerning balandligi).
// Osmon rasmini hamma material shundoq ham o'qiydi, yangi rasm joyi (sampler) ketmaydi. Kod three ning umumiy bo'lagiga (lights_fragment_end) qo'shiladi, U dagi nomlarni ulash() o'zi uzatadi: yadro.js ga tegilmaydi.
// Kunduzi uTun.x ham, uFaro[0].w ham 0: hech narsa hisoblanmaydi. Atrofi o'lchanadigan kichik sahnaning materialida TUNSIZ belgisi turadi (unda tOsmon yo'q).
export const FARO = { rang: [1.0, 0.86, 0.64],      // galogen: sarg'ish
  keng: { ulush: 0.50, ochiladi: [0.15, 3], sonadi: 13, eni: [1.9, 0.55] }, uzoq: { ulush: 1.0, ochiladi: [3, 14], sonadi: 42, eni: [1.0, 0.15] },      // eni: [yarim eni, har metrda qo'shilishi], m; sonadi: shu masofada 2,7 marta kamayadi
  chegara: 150, kesim: [0.03, -0.022], tepasi: 0.07 };      // kesim: dastaning tepasi (balandlik / masofa); tepasi: undan yuqoriga tushadigan ulush (devor va daraxt sal ko'rinsin)
const CHIROQ_RANG = [1.0, 0.81, 0.57], CHIROQ_H = 8.6;
Object.assign(U, { uTun: { value: new THREE.Vector4(0, 0, 0, 0) }, uTunJ: { value: new THREE.Vector4(0, 0, 1, 1) }, uFaro: { value: new Float32Array(12) } });      // uTun.x: chiroq nurining kuchi; uTunJ: xaritaning burchagi va 1/o'lchami. uFaro: [joyi, kuchi], [oldinga, chiroqlar orasining yarmi], [tepaga, -]
{ const f = v => v.toFixed(4), v3 = a => `vec3(${a.map(f).join(', ')})`, C = THREE.ShaderChunk, qat = (n, w) => { const L = FARO[n]; return `${f(L.ulush)} * ${w} * smoothstep(${f(L.ochiladi[0])}, ${f(L.ochiladi[1])}, fz) * exp(-fz / ${f(L.sonadi)})`; }, en = L => `(${f(L.eni[0])} + ${f(L.eni[1])} * fz)`;
  if (!C.lights_pars_begin.includes('uTunJ')) {
    C.lights_pars_begin += '\n#if defined( STANDARD ) && ! defined( TUNSIZ )\nuniform vec4 uTun, uTunJ, uFaro[3];\n#endif\n';
    C.lights_fragment_end += `
#if defined( STANDARD ) && ! defined( TUNSIZ )
if (uTun.x > 0.0 || uFaro[0].w > 0.0) {
  vec3 tW = dunyoJoy(), tN = inverseTransformDirection(normal, viewMatrix), tNur = vec3(0.0); vec2 tu = (vec2(tW.x, -tW.z) - uTunJ.xy) * uTunJ.zw, td = 2.5 * uTunJ.zw;
  if (uTun.x > 0.0 && tu.x > 0.004 && tu.y > 0.004 && tu.x < 0.996 && tu.y < 0.996) {
    float e = textureLod(tOsmon, vec2(tu.x * 0.5, tu.y), 0.0).a, h = tW.y - textureLod(tOsmon, vec2(0.5 + tu.x * 0.5, tu.y), 0.0).a;
    if (e > 0.002) { vec2 g = vec2(textureLod(tOsmon, vec2((tu.x + td.x) * 0.5, tu.y), 0.0).a - textureLod(tOsmon, vec2((tu.x - td.x) * 0.5, tu.y), 0.0).a, textureLod(tOsmon, vec2(tu.x * 0.5, tu.y + td.y), 0.0).a - textureLod(tOsmon, vec2(tu.x * 0.5, tu.y - td.y), 0.0).a) / 5.0 / e * 2.4;      // chiroq qaysi tomonda: nur kuchayadigan yoq
      g *= min(1.0, 3.0 / (length(g) + 1e-4)); vec3 tL = normalize(vec3(g.x, max(0.15, 1.0 - h / ${f(CHIROQ_H)}), -g.y));
      tNur += ${v3(CHIROQ_RANG)} * uTun.x * e * (1.0 - smoothstep(6.5, 10.5, h)) * (0.22 + 0.78 * max(dot(tN, tL), 0.0)) * (1.0 + 0.5 * clamp(h / 6.0, 0.0, 1.0)); }
  }
  if (uFaro[0].w > 0.0) {
    vec3 fq = tW - uFaro[0].xyz; float fz = dot(fq, uFaro[1].xyz);
    if (fz > ${f(FARO.keng.ochiladi[0])} && fz < ${f(FARO.chegara)}) {
      float fx = dot(fq, cross(uFaro[2].xyz, uFaro[1].xyz)), fk = fx / ${en(FARO.keng)}, fa = (fx - uFaro[1].w) / ${en(FARO.uzoq)}, fb = (fx + uFaro[1].w) / ${en(FARO.uzoq)};
      float fe = ${qat('keng', 'exp(-fk * fk)')} + ${qat('uzoq', '0.5 * (exp(-fa * fa) + exp(-fb * fb))')};
      fe *= mix(${f(FARO.tepasi)}, 1.0, 1.0 - smoothstep(${f(FARO.kesim[1])}, ${f(FARO.kesim[0])}, dot(fq, uFaro[2].xyz) / max(fz, 1.0)));
      vec3 fl = normalize(uFaro[0].xyz + uFaro[2].xyz * 1.6 - uFaro[1].xyz - tW);
      tNur += ${v3(FARO.rang)} * uFaro[0].w * fe * (0.25 + 0.75 * max(dot(tN, fl), 0.0));
    }
  }
  tNur *= material.diffuseColor * RECIPROCAL_PI; reflectedLight.indirectDiffuse += (2.0 * tNur - dot(tNur, vec3(0.2126, 0.7152, 0.0722))) / max(uToldir, 0.01);      // yadro.js keyin rangini yarmiga so'ndiradi, uToldir ga va burchak qorayishiga ko'paytiradi: shu hisobga olingan (mashina tagi va burchaklar chiroqda ham qorayadi)
}
#endif
`; } }

// Chiroqlar xaritasi: L: [[x, y, kuchi, radiusi], ...] (xarita metrlarida, radius odatda 9: ko'cha chirog'i), quti: { x, y, en, boy }, bal(x, y): yer balandligi
export function chiroqXarita(L, quti, bal, W = 2048) {
  const H = Math.round(W * quti.boy / quti.en), q = quti.en / W, E = new Float32Array(W * H);
  for (const [x, y, k, R = 9] of L) { const R2 = R * R, Z = Math.max(38, R * 2.2), z = Math.ceil(Z / q), i0 = (x - quti.x) / q - 0.5, j0 = (y - quti.y) / q - 0.5, a = Math.round(i0), b = Math.round(j0);
    for (let j = Math.max(0, b - z); j <= Math.min(H - 1, b + z); j++) for (let i = Math.max(0, a - z); i <= Math.min(W - 1, a + z); i++) { const r2 = ((i - i0) ** 2 + (j - j0) ** 2) * q * q, c = 1 - r2 / (Z * Z); if (c > 0) E[j * W + i] += k * c * c / (1 + r2 / R2) ** 2; } }
  const N = 512, NH = Math.round(N * H / W), B = new Float32Array(N * NH), h = THREE.DataUtils.toHalfFloat; for (let j = 0; j < NH; j++) for (let i = 0; i < N; i++) B[j * N + i] = bal(quti.x + (i + 0.5) / N * quti.en, quti.y + (j + 0.5) / NH * quti.boy);
  const D = new Uint16Array(W * H * 2); for (let j = 0; j < H; j++) { const v = Math.min(NH - 1.001, Math.max(0, (j + 0.5) / H * NH - 0.5)), b = Math.floor(v), fv = v - b; for (let i = 0; i < W; i++) { const u = Math.min(N - 1.001, Math.max(0, (i + 0.5) / W * N - 0.5)), a = Math.floor(u), fu = u - a, s = b * N + a, k = j * W + i;
    D[k * 2] = h(Math.min(8, E[k])); D[k * 2 + 1] = h((B[s] * (1 - fu) + B[s + 1] * fu) * (1 - fv) + (B[s + N] * (1 - fu) + B[s + N + 1] * fu) * fv); } }
  const t = new THREE.DataTexture(D, W, H, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };
  U.uTunJ.value.set(quti.x, quti.y, 1 / quti.en, 1 / quti.boy); return t;
}
const BOSH_XARITA = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); BOSH_XARITA.needsUpdate = true;

// Tungi osmon: qora-ko'k, ufqda shahar nuri, oy atrofida yog'du, oz bulut va yulduzlar. Ekrandagi yorqinlikda yozilgan (uTunO.y = 1 / ekspozitsiya)
const TUN_GLSL = `
vec3 tunOsmon(vec3 d) {
  float y = max(d.y, 0.0); vec3 c = mix(vec3(0.026, 0.044, 0.096), vec3(0.009, 0.016, 0.042), smoothstep(0.0, 0.65, y)); float shah = 0.75 + 0.5 * qiymat(vec2(atan(d.z, d.x) * 2.2, 4.0));
  c += vec3(0.150, 0.098, 0.058) * uTunO.z * shah * exp(-y * 7.5) + vec3(0.024, 0.022, 0.026) * uTunO.z * exp(-y * 2.4);
  float m = max(dot(d, uOyY), 0.0); c += vec3(0.055, 0.066, 0.090) * (pow(m, 14.0) * 0.5 + pow(m, 160.0) * 1.3);
  vec2 p = d.xz / (y + 0.09) * 1.15 + uBulutUrug; p = mat2(0.82, 0.57, -0.57, 0.82) * p; vec2 w = vec2(qat(p * 0.55 + 3.1), qat(p * 0.55 + 9.7)) - 0.5; float tola = qat(vec2(p.x * 0.42, p.y * 1.9) + w * 2.2), yirik = qat(p * 0.33 + w * 0.7 + 21.0);
  float q = smoothstep(0.50, 0.86, tola * 0.62 + yirik * 0.52) * smoothstep(0.44, 0.66, yirik + (uBulut - 0.5) * 0.5) * smoothstep(0.02, 0.17, y);
  float el = asin(clamp(y, 0.0, 1.0)), qa = 0.030, qt = floor(el / qa), n = max(6.0, floor(6.2831853 * cos((qt + 0.5) * qa) / qa)), az = (atan(d.z, d.x) / 6.2831853 + 0.5) * n, st = floor(az); vec3 r = xesh3(vec2(st, qt) + 0.5);
  vec2 f = vec2((az - st - 0.2 - 0.6 * r.x) / n * 6.2831853 * cos(el), el - (qt + 0.2 + 0.6 * r.y) * qa); float k = pow(r.z, 7.0), rs = mix(0.00070, 0.00115, k);
  c += mix(vec3(1.0, 0.86, 0.70), vec3(0.75, 0.86, 1.0), fract(r.x * 7.0)) * (0.08 + 1.0 * k) * step(0.45, r.z) * exp(-dot(f, f) / (rs * rs)) * smoothstep(0.03, 0.22, y) * (1.0 - q);
  return mix(c, vec3(0.040, 0.046, 0.068) + vec3(0.08, 0.062, 0.045) * uTunO.z * exp(-y * 4.0) + vec3(0.10, 0.12, 0.15) * pow(m, 30.0), q * 0.62);
}
`;

const RG = 6360e3, RT = 6440e3, bR = [5.802e-6, 13.558e-6, 33.1e-6], bO = [0.650e-6, 1.881e-6, 0.085e-6], HR = 8500, HM = 1400, bM = 4.44e-6;

const HAVO = `
const float RG = 6360e3, RT = 6440e3; const vec3 bR = vec3(5.802, 13.558, 33.1) * 1e-6, bO = vec3(0.650, 1.881, 0.085) * 1e-6;
uniform vec3 uQ; uniform float uChang, uBulut, uBulutUrug, uYerAks, uToyin;
vec2 shar(vec3 o, vec3 d, float r) { float b = dot(o, d), l = length(o), c = (l - r) * (l + r), D = b * b - c; if (D < 0.0) return vec2(1e9, -1e9); D = sqrt(D); return vec2(-b - D, -b + D); }
vec3 zich(float h) { return vec3(exp(-h / 8500.0), exp(-h / 1400.0), max(0.0, 1.0 - abs(h - 25e3) / 15e3)); }
vec3 sonish(vec3 k) { return bR * k.x + vec3(4.44e-6 * uChang) * k.y + bO * k.z; }
vec3 otkaz(vec3 p, vec3 d) {
  vec2 g = shar(p, d, RG); float yer = g.x > 0.0 && g.x < 1e8 ? 0.0 : 1.0;
  float L = shar(p, d, RT).y; vec3 t = vec3(0.0);
  for (int i = 0; i < 10; i++) { float a = float(i) / 10.0, b = float(i + 1) / 10.0; a = a * a * L; b = b * b * L; t += zich(max(0.0, length(p + d * (a + b) * 0.5) - RG)) * (b - a); }
  return yer * exp(-sonish(t));
}
vec3 osmonNur(vec3 d) {
  d.y = max(d.y, 0.004); d = normalize(d);
  vec3 o = vec3(0.0, RG + 720.0, 0.0), T = vec3(1.0), S = vec3(0.0); float L = shar(o, d, RT).y, mu = dot(d, uQ);
  float fR = 0.0596831 * (1.0 + mu * mu), g = 0.77, fM = 0.1193662 * (1.0 - g * g) * (1.0 + mu * mu) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  vec3 kop = vec3(0.036, 0.040, 0.046) * smoothstep(-0.16, 0.42, uQ.y + 0.02);      // qayta-qayta sochilgan nur (taxminiy)
  for (int i = 0; i < 36; i++) {
    float a = float(i) / 36.0, b = float(i + 1) / 36.0; a = a * a * L; b = b * b * L; float dt = b - a;
    vec3 p = o + d * (a + b) * 0.5, k = zich(max(0.0, length(p) - RG)), sR = bR * k.x; float sM = 4.0e-6 * uChang * k.y;
    vec3 e = sonish(k), Tq = otkaz(p, uQ), s = (sR * fR + sM * fM) * Tq + (sR + sM) * kop, q = exp(-e * dt);
    S += T * s * (1.0 - q) / max(e, vec3(1e-9)); T *= q;
  }
  return S;
}
`;

export function quyoshYonalish(azimut, balandlik) {      // gradus: azimut shimoldan soat mili bo'yicha. Sahna: x sharq, y tepa, z janub
  const a = azimut * Math.PI / 180, e = balandlik * Math.PI / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

// Quyosh nurining yergacha yetib kelgan ulushi (shader dagi bilan bir xil hisob)
export function quyoshRangi(dir, chang) {
  const o = new THREE.Vector3(0, RG + 720, 0), b = o.dot(dir), c = o.lengthSq() - RT * RT, L = -b + Math.sqrt(b * b - c), n = 200, t = [0, 0, 0], p = new THREE.Vector3();
  const g = b * b - (o.lengthSq() - RG * RG); if (g > 0 && -b - Math.sqrt(g) > 0) return [0, 0, 0];
  for (let i = 0; i < n; i++) { const h = Math.max(0, p.copy(o).addScaledVector(dir, (i + 0.5) / n * L).length() - RG); t[0] += Math.exp(-h / HR); t[1] += Math.exp(-h / HM); t[2] += Math.max(0, 1 - Math.abs(h - 25e3) / 15e3); }
  return [0, 1, 2].map(k => Math.exp(-(bR[k] * t[0] + bM * chang * t[1] + bO[k] * t[2]) * L / n));
}

export class Osmon {
  constructor(renderer, olcham = 4096) {
    this.r = renderer;
    this.rt = new THREE.WebGLRenderTarget(olcham, olcham / 2, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.RepeatWrapping });
    U.tOsmon.value = this.rt.texture;
    this.rt2 = null; this.u = { tChiroqX: { value: BOSH_XARITA }, uTunO: { value: new THREE.Vector4(0, 1, 0, 0) }, uOyY: { value: new THREE.Vector3(0, 1, 0) }, uQ: { value: new THREE.Vector3(0, 1, 0) }, uChang: { value: 20 }, uBulut: { value: 0.5 }, uBulutUrug: { value: 3 }, uYerAks: { value: 0.2 }, uToyin: { value: 1 } };
    this.pish = new Ekran(`${HAVO}${SHOVQIN_GLSL}
      float qat(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 7; i++) { s += a * qiymat(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 11.7; a *= 0.52; } return s; }
      uniform sampler2D tChiroqX; uniform vec4 uTunO; uniform vec3 uOyY;      // uTunO: tun (0 yoki 1), osmonning kuchi, ufqdagi shahar nuri
      ${TUN_GLSL}
      void main() {
        float chir = vUv.x < 0.5 ? textureLod(tChiroqX, vec2(vUv.x * 2.0, vUv.y), 0.0).r : textureLod(tChiroqX, vec2(vUv.x * 2.0 - 1.0, vUv.y), 0.0).g;      // alfa: chiroqlar xaritasi (boshidagi izoh)
        float e = vUv.y * 2.0 - 1.0; e = sign(e) * e * e * 1.5707963; float a = (vUv.x - 0.5) * 6.2831853;
        if (uTunO.x > 0.5) { vec3 dt = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e)), ct = tunOsmon(dt); if (dt.y < 0.0) ct = mix(ct, vec3(0.30, 0.255, 0.20) * uYerAks, smoothstep(0.0, -0.06, dt.y)); C = vec4(ct * uTunO.y, chir); return; }
        vec3 d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e)), c = osmonNur(d), tepa = osmonNur(vec3(0.0, 1.0, 0.0)); c = max(vec3(0.0), mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uToyin));
        vec3 Tq = otkaz(vec3(0.0, RG + 8500.0, 0.0), uQ);
        if (d.y > 0.0 && uBulut > 0.0) {
          // baland, patsimon bulut: shamol yo'nalishida cho'zilgan
          vec2 p = d.xz / (d.y + 0.09) * 1.15 + uBulutUrug; p = mat2(0.82, 0.57, -0.57, 0.82) * p;
          vec2 w = vec2(qat(p * 0.55 + 3.1), qat(p * 0.55 + 9.7)) - 0.5;
          float tola = qat(vec2(p.x * 0.42, p.y * 1.9) + w * 2.2), yirik = qat(p * 0.33 + w * 0.7 + 21.0);
          float q = smoothstep(0.50, 0.86, tola * 0.62 + yirik * 0.52) * smoothstep(0.44, 0.66, yirik + (uBulut - 0.5) * 0.5);
          float mayda = smoothstep(0.42, 0.75, qat(p * 3.4 + w * 3.0)); q *= 0.55 + 0.45 * mayda;
          q *= smoothstep(0.02, 0.17, d.y) * 0.80;
          float mu = max(dot(d, uQ), 0.0);
          float past = smoothstep(0.30, 0.03, uQ.y);      // quyosh pastda: qarshi tomondagi bulut oldidan yoritiladi, pushti-tilla rang bo'ladi
          vec3 br = Tq * (0.085 + 0.16 * pow(mu, 6.0) + 0.55 * pow(mu, 60.0) + past * (0.035 + 0.055 * pow(max(-dot(d, uQ), 0.0), 1.5))) + tepa * mix(0.9, 0.62, past);
          c = mix(c, br, q);
        }
        if (uTunO.y != 1.0) { c *= uTunO.y; c += vec3(0.150, 0.098, 0.058) * uTunO.z * exp(-max(d.y, 0.0) * 9.0); }      // quyosh botgan: osmonning kuchi va shahar nuri
        if (d.y < 0.0) c = mix(c, vec3(0.30, 0.255, 0.20) * uYerAks, smoothstep(0.0, -0.06, d.y));       // yer (aks uchun; ko'zga tushmaydi)
        C = vec4(c, chir);
      }`, this.u);
    const mat = new THREE.ShaderMaterial({
      uniforms: { tOsmon: U.tOsmon, uEksp: U.uEksp, uSiq: U.uSiq, uQuyosh: U.uQuyosh, uDisk: { value: new THREE.Color(0, 0, 0) }, uOyK: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `uniform sampler2D tOsmon; uniform float uEksp, uSiq; uniform vec3 uQuyosh, uDisk; uniform float uOyK; varying vec3 vD; ${OSMON_UV_GLSL}${SHOVQIN_GLSL}
        void main() { vec3 d = normalize(vD); vec2 uv = osmonUv(d); vec3 c = textureLod(tOsmon, uv, 0.0).rgb; float m = dot(d, uQuyosh);
          c += uDisk * (smoothstep(0.99996, 0.999985, m) * 40.0 + 0.10 * pow(max(m, 0.0), 3000.0));
          if (uOyK > 0.0) { vec3 ox = normalize(cross(vec3(0.0, 1.0, 0.0), uQuyosh)); vec2 o = vec2(dot(d, ox), dot(d, cross(uQuyosh, ox))) / 0.0105; float r = length(o); if (m > 0.0 && r < 1.1) c = mix(c, vec3(1.0, 0.97, 0.90) * uOyK * (1.0 - 0.42 * smoothstep(0.42, 0.62, fbm(o * 1.7 + 5.0))) * (1.0 - 0.25 * r * r), smoothstep(1.03, 0.95, r)); }      // to'lin oy, dog'lari bilan (haqiqiysidan ikki barobar katta: tanilsin)
          c *= uEksp; c /= 1.0 + uSiq * max(max(c.r, c.g), c.b); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.mat = mat;
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 50; this.mesh.name = 'osmon';
    this.nur = new THREE.DirectionalLight(0xffffff, 1);
    this.pm = new THREE.PMREMGenerator(renderer);
    this.aks = null;
  }

  // Quyosh joyi (gradus), chang (1: tog' havosi, 20: shahar, 45: tumanli), bulut 0..1
  // osmon: [azimut, balandlik] berilsa, osmon shu (botgan) quyoshdan hisoblanadi, azimut va balandlik esa soya beradigan yorug'likniki (tunda oy). nur: o'sha yorug'likning ekrandagi kuchi (eksp ga bo'linadi)
  hisob({ azimut, balandlik, chang = 20, kuch = 1, osmon = null, nur = null, eksp = 1, yerAks }) { const q = quyoshYonalish(azimut, balandlik), T = nur ? nur.map(v => v / eksp) : quyoshRangi(q, chang).map(v => v * kuch); return { q, qO: osmon ? quyoshYonalish(...osmon) : q, T, yer: yerAks !== undefined ? yerAks : (0.2126 * T[0] + 0.7152 * T[1] + 0.0722 * T[2]) * Math.max(0, q.y) * 0.32 + 0.03 }; }
  _sozla(D, h) {
    const { chang = 20, bulut = 0.5, urug = 3, toyin = 1 } = D; this.u.uQ.value.copy(h.qO); this.u.uOyY.value.copy(h.q); this.u.uTunO.value.set(D.tun ? 1 : 0, D.osmonKuch || 1, D.shahar || 0, 0);
    this.u.uChang.value = chang; this.u.uBulut.value = bulut; this.u.uBulutUrug.value = urug; this.u.uToyin.value = toyin; this.u.uYerAks.value = h.yer;
  }
  qoy(D) {
    const h = this.hisob(D), T = h.T; U.uQuyosh.value.copy(h.q); this._sozla(D, h); this.quyosh = T;
    this.pish.chiz(this.r, this.rt); this.r.setRenderTarget(null);
    this.nur.position.copy(U.uQuyosh.value).multiplyScalar(100); this.nur.target.position.set(0, 0, 0); this.nur.updateMatrixWorld(); this.nur.target.updateMatrixWorld();
    this.nur.color.setRGB(T[0], T[1], T[2], THREE.LinearSRGBColorSpace); this.nur.intensity = 1;
    this.mat.uniforms.uDisk.value.setRGB(T[0], T[1], T[2], THREE.LinearSRGBColorSpace);
    return T;
  }

  // ---------- Yurib turganda almashtirish (vaqt.js, almashQur): keyingi osmon ikkinchi rasmga bo'lak-bo'lak chiziladi, keyin birinchisiga silliq aralashadi ----------
  ikkinchi() { if (!this.rt2) { this.rt2 = this.rt.clone(); this.rt2.texture.generateMipmaps = true; } return this.rt2; }
  bolak(D, i, n) {
    const r = this.r, ac = r.autoClear; this.ikkinchi();
    const t = this.rt2, W = t.width, H = t.height, y0 = Math.floor(H * i / n), y1 = Math.floor(H * (i + 1) / n); this._sozla(D, this.hisob(D)); r.autoClear = false; if (i) t.texture.generateMipmaps = i === n - 1; t.scissorTest = true; t.scissor.set(0, y0, W, y1 - y0);
    this.pish.chiz(r, t); t.scissorTest = false; t.texture.generateMipmaps = true; r.setRenderTarget(null); r.autoClear = ac;
  }
  // dst = dst * (1 - a) + src * a, to'rttala qatlam ham
  aralash(dst, src, a) {
    if (!this.pAral) { this.pAral = new Ekran('uniform sampler2D tA; void main() { C = texelFetch(tA, ivec2(gl_FragCoord.xy), 0); }', { tA: { value: null } }); const m = this.pAral.mat; m.transparent = true; m.blending = THREE.CustomBlending; m.blendSrc = THREE.ConstantAlphaFactor; m.blendDst = THREE.OneMinusConstantAlphaFactor; }
    const r = this.r, ac = r.autoClear; r.autoClear = false; this.pAral.mat.blendAlpha = a; this.pAral.u.tA.value = src.texture; this.pAral.chiz(r, dst); r.setRenderTarget(null); r.autoClear = ac;
  }

  // Atrofning aksi: osmonning o'zidan (birinchi qadam)
  aksOsmon(scene) {
    const s = new THREE.Scene(), m = new THREE.Mesh(this.mesh.geometry, this.mat), e = U.uEksp.value, q = U.uSiq.value, dk = this.mat.uniforms.uDisk.value.clone();
    m.frustumCulled = false; s.add(m); U.uEksp.value = 1; U.uSiq.value = 0; this.mat.uniforms.uDisk.value.set(0, 0, 0);
    const k = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }), c = new THREE.CubeCamera(0.1, 100, k); c.updateMatrixWorld(true); c.update(this.r, s);      // o'lchami ko'cha aksiniki bilan bir xil: materiallar ikki marta qurilmaydi
    const rt = this.pm.fromCubemap(k.texture); k.dispose(); this.r.setRenderTarget(null);
    U.uEksp.value = e; U.uSiq.value = q; this.mat.uniforms.uDisk.value.copy(dk);
    this._almash(scene, rt);
  }

  // Atrofning aksi: qurilgan ko'chaning o'zidan, joy (sahnada) nuqtasidan. yashir: shu paytda ko'rinmaydigan narsalar (mashina)
  aksKocha(scene, joy, yashir = [], olcham = 512) {
    const r = this.r, k = new THREE.WebGLCubeRenderTarget(olcham, { type: THREE.HalfFloatType, generateMipmaps: false }), c = new THREE.CubeCamera(0.2, 4000, k);
    const e = U.uEksp.value, q = U.uSiq.value, ao = U.tAO.value, dk = this.mat.uniforms.uDisk.value.clone(), ac = r.autoClear, kor = yashir.map(o => o.visible), fa = U.uFaro.value[3];
    c.position.copy(joy); c.updateMatrixWorld(true);
    U.uEksp.value = 1; U.uSiq.value = 0; U.tAO.value = OQ; U.uFaro.value[3] = 0; this.mat.uniforms.uDisk.value.set(0, 0, 0); r.autoClear = true; yashir.forEach(o => { o.visible = false; });
    c.update(r, scene);
    yashir.forEach((o, i) => { o.visible = kor[i]; }); r.autoClear = ac; U.uEksp.value = e; U.uSiq.value = q; U.tAO.value = ao; U.uFaro.value[3] = fa; this.mat.uniforms.uDisk.value.copy(dk);
    const rt = this.pm.fromCubemap(k.texture); k.dispose(); r.setRenderTarget(null);
    return rt;
  }
  _almash(scene, rt) { scene.environment = rt.texture; if (this.aks) this.aks.dispose(); this.aks = rt; }
}

// ---------- Yurib turganda almashtirish ----------
// Keyingi osmon oldindan ikkinchi rasmga chizib qo'yiladi (ikki kadrda bir bo'lagi). T bosilgach: atrofning aksi yangi yorug'likda, har kadrda kubning bitta yuzi; bir kadrda yumshatiladi; SONISH soniya davomida osmon, aks va hamma son birga silliq o'tadi.
const BOLAK = 32, SONISH = 1.1;
export function almashQur({ renderer, scene, camera, osmon, M, env, SOZ, kub, kk, ak, dar, oyinniki, aksJoyi, yorug, yarimShar, yorugOlch, chiroqlar, quti, bal, son, isitKadr = () => {}, keng = [] }) {
  // chiroqlar: [[x, balandlik, z, kuchi], ...] sahna o'qlarida; keng: [[x, y, kuchi, radiusi], ...] xarita o'qlarida, manbasi ko'rinmaydigan keng nur (Registon maydoniga yoritilgan peshtoqlardan qaytgani)
  { const t0 = performance.now(); osmon.u.tChiroqX.value = chiroqXarita(chiroqlar.map(c => [c[0], -c[2], c[3]]).concat(keng), quti, bal); son.chiroq = chiroqlar.length; son.chiroqMs = Math.round(performance.now() - t0); }
  // chiroq atrofidagi yog'du: hammasi bitta chizish buyrug'i, kunduzi chizilmaydi (birinchi ikki kadrda nol kuch bilan chiziladi: dasturi oldindan tayyor bo'lsin)
  const hU = { uK: { value: 0 }, uPx: { value: 500 }, uSiq: U.uSiq }, hG = new THREE.BufferGeometry(); hG.setAttribute('position', new THREE.Float32BufferAttribute(chiroqlar.flatMap(c => [c[0], c[1], c[2]]), 3)); hG.setAttribute('aK', new THREE.Float32BufferAttribute(chiroqlar.map(c => c[3]), 1));
  const halqa = new THREE.Points(hG, new THREE.ShaderMaterial({ name: 'chiroq_yogdusi', transparent: true, depthWrite: false, uniforms: hU, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'attribute float aK; uniform float uPx, uK; varying float vK; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); float d = length(m.xyz); m.xyz *= 1.0 - 0.35 / max(d, 1.0); gl_Position = projectionMatrix * m; float s = 2.6 * uPx / max(-m.z, 0.1); gl_PointSize = clamp(s, 3.0, 220.0); vK = uK * aK * min(1.0, s / 3.0) * smoothstep(3.0, 9.0, d) * exp(-d / 900.0); }',
    fragmentShader: 'uniform float uSiq; varying float vK; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; vec3 c = vec3(1.0, 0.77, 0.48) * vK * (0.34 * a * a * a + 2.2 * exp(-r * r * 90.0)); c /= 1.0 + uSiq * max(max(c.r, c.g), c.b); gl_FragColor = vec4(c, 1.0); }' }));
  halqa.name = 'chiroq_yogdusi'; halqa.frustumCulled = false; halqa.renderOrder = 60; halqa.onBeforeRender = r => { hU.uPx.value = r.getRenderTarget() ? r.getRenderTarget().height / (2 * Math.tan(camera.fov * Math.PI / 360)) : 500; }; scene.add(halqa);

  // Vaqtning hamma soni. Yorug'liklar ekran yorqinligida aralashtiriladi (yo'lda chaqnash bo'lmasin), qo'yishda eksp ga bo'linadi
  let joriy = null, istak = '', q = null, kadrN = 0, tay = { nom: '', i: 0 }, envB = null; const BORLAR = ['havo', 'toldir', 'chiroq', 'nurlar', 'faro', 'deraza', 'oy', 'halqa'];
  const olib = nom => { const D = VAQTLAR[nom]; return { nom, eksp: D.eksp, havo: D.havo, toldir: D.toldir || 1, chiroq: D.chiroq, T: osmon.hisob(D).T, disk: D.osmon || D.tun ? 0 : 1, nurlar: D.nurlar || 0, faro: D.faro || 0, deraza: D.deraza || 0, oy: D.oy || 0, halqa: D.halqa || 0, rang: { bloom: 0.032, ...D.rang } }; };
  function qoy(h) {
    U.uEksp.value = h.eksp; U.uHavo.value.x = h.havo; U.uToldir.value = h.toldir; Object.assign(SOZ, h.rang); M._u.uLed.value = 9 * h.chiroq / h.eksp; M._u.uIch.value = 0.85 * h.chiroq / h.eksp;
    osmon.nur.color.setRGB(h.T[0], h.T[1], h.T[2], THREE.LinearSRGBColorSpace); osmon.mat.uniforms.uDisk.value.setRGB(h.T[0] * h.disk, h.T[1] * h.disk, h.T[2] * h.disk, THREE.LinearSRGBColorSpace); osmon.mat.uniforms.uOyK.value = h.oy / h.eksp; osmon.quyosh = h.T;
    U.uTun.value.x = h.nurlar / h.eksp; U.uFaro.value[3] = h.faro / h.eksp; for (const m of env.windowMats) m.emissiveIntensity = h.deraza / h.eksp; hU.uK.value = h.halqa; halqa.visible = h.halqa > 0.002 || kadrN < 3;
  }
  const oraliq = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
  function orta(a, b, t) {
    const h = { nom: b.nom, rang: {}, eksp: a.eksp * Math.pow(b.eksp / a.eksp, t) }; for (const k of BORLAR) h[k] = oraliq(a[k], b[k], t); for (const k in b.rang) h.rang[k] = k === 'egri' ? b.rang[k] : oraliq(a.rang[k], b.rang[k], t);
    h.T = a.T.map((v, i) => oraliq(v * a.eksp, b.T[i] * b.eksp, t) / h.eksp); h.disk = Math.min(1, oraliq(a.T[0] * a.eksp * a.disk, b.T[0] * b.eksp * b.disk, t) / Math.max(1e-6, h.T[0] * h.eksp)); return h;
  }

  const UCHTA = ['quyosh', 'osmon', 'yer'], rangOl = () => UCHTA.map(k => yorug[k].clone()), yorugQoy = (a, b, t) => { UCHTA.forEach((k, i) => yorug[k].copy(a[i]).lerp(b[i], t)); yarimShar.color.copy(yorug.osmon); yarimShar.groundColor.copy(yorug.yer); };
  const mosmi = nom => { const a = VAQTLAR[joriy.nom], b = VAQTLAR[nom]; return a.azimut === b.azimut && a.balandlik === b.balandlik; };      // soya yo'nalishi bir xil: yo'lda almashtirsa bo'ladi
  const tayyorla = (nom, n) => { if (tay.nom !== nom) tay = { nom, i: 0 }; for (; n > 0 && tay.i < BOLAK; n--) osmon.bolak(VAQTLAR[nom], tay.i++, BOLAK); return tay.i >= BOLAK; };
  // aksning bitta yuzi yangi vaqtning yorug'ligida (asosiy rasm hali eskisida)
  function yuz(i, h) {
    const r = renderer, ao = U.tAO.value, sq = U.uSiq.value, eskiO = U.tOsmon.value, ac = r.autoClear, yash = oyinniki().concat(halqa), kor = yash.map(o => o.visible); qoy(h); for (const o of yash) o.visible = false;
    U.tOsmon.value = osmon.rt2.texture; U.uEksp.value = 1; U.uSiq.value = 0; U.uFaro.value[3] = 0; U.tAO.value = OQ; osmon.mat.uniforms.uDisk.value.set(0, 0, 0); r.autoClear = true; dar.yangila(camera, true); r.setRenderTarget(kub, i); r.render(scene, kk.children[i]); r.setRenderTarget(null);
    r.autoClear = ac; U.uSiq.value = sq; U.tAO.value = ao; U.tOsmon.value = eskiO; yash.forEach((o, n) => { o.visible = kor[n]; }); qoy(joriy);
  }
  function tugat() { joriy = q.B; qoy(joriy); if (q.yB) yorugQoy(q.yB, q.yB, 1); tay = { nom: '', i: 0 }; ak.qadam = -1; ak.x = q.joy.x; ak.z = q.joy.z; q = null; }
  return {
    halqa, nom: () => joriy.nom, istak: () => istak, band: () => !!q, tayyormi: () => tay.nom === keyingisi(joriy.nom) && tay.i >= BOLAK, holat: () => ({ joriy, istak, bos: q && q.bos, t: q && q.t, tay }), VAQTLAR,
    // darrov: ochilishda (osmon.qoy dan keyin oyin.js chaqiradi)
    boshla(nom) { joriy = olib(nom); istak = nom; q = null; tay = { nom: '', i: 0 }; qoy(joriy); },
    // nom ga silliq o'tish so'raladi. false: yurib turganda bo'lmaydi (soya yo'nalishi boshqa), oyin.js darrov almashtiradi
    sora(nom) { if (nom !== joriy.nom && !mosmi(nom)) return false; istak = nom; return true; },
    // Mashina uzoqqa ko'chirildi (hamma xarita bir kadrda qayta chiziladi): boshlangan almashish darrov tugatiladi yoki boshidan boshlanadi
    uzil() { if (!q) return; if (q.bos === 'aralash') { osmon.aralash(osmon.rt, osmon.rt2, 1); tugat(); } else { q = null; ak.qadam = -1; } },
    // Yuklanish pardasi ortida bir marta: almashishning hamma amali va oraliq holatlari chiziladi. Videokarta dasturlarini birinchi ishlatilganda tayyorlaydi: usiz birinchi T da 0,4-0,7 s lik kadr chiqardi (o'lchangan). Ko'rinadigan hech narsa o'zgarmaydi: aralashtirish kuchi 0
    isit() {
      const t0 = performance.now(), eskiE = scene.environment; envB = osmon.pm.fromCubemap(kub.texture, envB); osmon.aralash(osmon.ikkinchi(), osmon.rt, 1); const H = DAVRA.map(olib), asl = joriy;
      for (let m = 0; m < 2; m++) for (let i = 0; i < 3; i++) for (const t of [0.15, 0.5, 0.85]) { osmon.aralash(osmon.rt, osmon.rt2, 0); osmon.aralash(ak.rt, envB, 0); qoy(orta(H[i], H[(i + 1) % 3], t)); isitKadr(); }
      yuz(0, H[1]); yuz(0, H[2]); qoy(asl); scene.environment = eskiE; const g = renderer.getContext(); renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); son.vaqtIsitMs = Math.round(performance.now() - t0);
      // Haydash ustidan ham yuradi: ikkinchi rasmga hozirgi osmon yozildi, kubning bitta yuzi almashdi, daraxtlar aks uchun soddalashdi. Keyingi osmon va boshlangan aks boshidan chiziladi (aks holda birinchi T da yer almashib, osmon eskisicha qolardi), daraxtlar shu kadrning o'zida joyiga qaytadi
      tay = { nom: '', i: 0 }; if (ak.qadam > 0) ak.qadam = 0; dar.yangila(camera);
    },
    // har kadrda, asosiy chizishdan oldin
    kadr(dt) {
      if (++kadrN === 3) qoy(joriy);
      if (!q) { if (istak !== joriy.nom) { q = { B: olib(istak), bos: 'osmon', i: 0, t: 0 }; ak.qadam = -1; } else { if (kadrN > 60 && !(kadrN & 1) && DAVRA.includes(joriy.nom)) tayyorla(keyingisi(joriy.nom), 1); return; } }
      if (q.bos === 'osmon') { if (tayyorla(q.B.nom, 2)) { q.bos = 'aks'; q.joy = aksJoyi().clone(); kk.position.copy(q.joy); kk.updateMatrixWorld(true); } return; }
      if (q.bos === 'aks') { yuz(q.i++, q.B); if (q.i === 6) q.bos = 'atrof'; return; }
      if (q.bos === 'atrof') { envB = osmon.pm.fromCubemap(kub.texture, envB); renderer.setRenderTarget(null); q.bos = 'olchov'; return; }
      if (q.bos === 'olchov') { q.yA = rangOl(); const e = scene.environment; scene.environment = envB.texture; osmon.quyosh = q.B.T; yorugOlch(); q.yB = rangOl(); scene.environment = e; osmon.quyosh = joriy.T; yorugQoy(q.yA, q.yB, 0); q.bos = 'aralash'; return; }
      const s = v => v * v * (3 - 2 * v), a = s(q.t); q.t = Math.min(1, q.t + dt / SONISH); const b = s(q.t), k = q.t >= 1 ? 1 : (b - a) / (1 - a); if (k <= 0) return;
      osmon.aralash(osmon.rt, osmon.rt2, k); osmon.aralash(ak.rt, envB, k); if (q.t >= 1) tugat(); else { qoy(orta(joriy, q.B, b)); yorugQoy(q.yA, q.yB, b); }
    },
  };
}
