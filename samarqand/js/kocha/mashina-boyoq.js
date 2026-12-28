// Mashina bo'yog'i: to'rt mashinaning yangi ko'cha ko'rinishidagi sirtlari. Shakl oyin/mashinalar/*.glb dan va o'zgartirilmaydi, material GLB dagi nomi bo'yicha almashadi.
// Usul Nexia 1 niki (mashina.js): lak tagida metall zarra, oyna sirtida hisoblangan salon, qirrali chiroq, pastdan ko'tarilgan yo'l changi. Shader hammaga bitta, mashinaning o'z sonlari MASH da.
//   await mashinaQur({ T, kalit, rang, manzil })      mashina.js nikining o'zi: faylni yuklaydi, { guruh, qattiq, oyna, M, uChiroq, uTormoz, uOdam, aks(t, k), olcham } qaytaradi
//   boyoqYasa({ T, kalit }).qoy(ildiz)                o'yin uchun: yuklangan daraxtga (kuzov, g'ildirak, Damasning tagi) bo'yoq qo'yadi, { kalit, qattiq, oyna, uChiroq, uTormoz, uOdam, olcham, aks } qaytaradi. Bir daraxtga qayta chaqirsa ham bo'ladi. Notanish kalit: null.
//                                                     Old va orqa chiroq shomda o'zi yonadi; boshqarish kerak bo'lsa: uChiroq.value = 2.5 * k, uTormoz.value = 0.75 * k (k = chiroq / ekspozitsiya), 0: o'chiq, -1: o'zi
// Nom va belgi alohida qatlamda (dekal_nom_*, dekal_belgi_*): NOM.korinsin = false qilinsa ikkalasi ham chizilmaydi. O'yin nomni o'zi yozadi (model.js), qoy() yozuvga tegmaydi.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sirtMat, ulash, SHOVQIN_GLSL } from './yadro.js';

export const NOM = { korinsin: true };

// ---------- salon (oyna shaderi ichida). O'qlar modelniki: z oldinga, x chapga (haydovchi x > 0 da), metr ----------
// orqa, old, yon: oyna tekisligi (n, d) va oyna shakli (x, y yoki z, y), GLB dan o'lchangan. quti: [turi, x, y, z, yarim x, yarim y, yarim z, yumaloqligi, qiyaligi], |x| bo'yicha simmetrik;
// turi: 1 tokcha, 2 o'rindiq, 3 bosh suyanchig'i, 4 salon oynachasi. O'rindiq va odamning joyi taxminiy: oynadan ko'rinadigan silueti uchun
const NEXIA = {
  belbog: 0.965, pol: 0.950, panel: 0.30, ship: 1.322, kozgu: 0.80, karnay: [0.43, -1.55], yorug: [-1.15, -1.55, 0.0, 0.5],
  orqa: { n: [0, 0.903, -0.430], d: 1.709, p: [[-0.53, 1.112], [0.53, 1.112], [0.53, 1.305], [-0.53, 1.305]] },
  old: { n: [0, 0.855, 0.518], d: 1.214, p: [[-0.655, 0.985], [0.655, 0.985], [0.563, 1.292], [-0.563, 1.292]] },
  yon: { n: [0.892, 0.452], d: 1.112, p: [[[-1.105, 0.985], [-0.362, 0.985], [-0.362, 1.285], [-1.105, 1.285]], [[-0.255, 0.985], [0.538, 0.985], [0.283, 1.285], [-0.255, 1.285]], [[-1.511, 0.985], [-1.145, 0.985], [-1.145, 1.285], [-1.226, 1.285]]] },
  quti: [[1, 0, 1.034, -1.58, 0.66, 0.030, 0.225, 0.012], [2, 0.315, 0.930, -1.30, 0.310, 0.125, 0.060, 0.050, 0.22], [3, 0.330, 1.105, -1.340, 0.120, 0.055, 0.045, 0.036], [2, 0.360, 0.860, -0.17, 0.235, 0.175, 0.065, 0.055, 0.22], [3, 0.360, 1.122, -0.255, 0.126, 0.076, 0.045, 0.042], [4, 0, 1.238, 0.150, 0.112, 0.029, 0.014, 0.014]],
  bosh: [0.360, 1.158, -0.090], yelka: [0.360, 0.945, -0.100], rul: [[0.360, 0.930, 0.270], [0, 0.42, -0.907]], isitgich: { tepa: 1.317, boy: 0.213, soni: 12, yarim: 0.505 },
};
const MATIZ = {
  belbog: 0.946, pol: 0.930, panel: 0.45, ship: 1.405, kozgu: 0.76, karnay: [0.40, -1.25], yorug: [-1.0, -1.42, 0.1, 0.8],
  orqa: { n: [0, 0.583, -0.812], d: 1.796, p: [[-0.48, 1.017], [0.48, 1.017], [0.54, 1.05], [0.54, 1.09], [0.465, 1.35], [0.44, 1.368], [-0.44, 1.368], [-0.465, 1.35], [-0.54, 1.09], [-0.54, 1.05]] },
  old: { n: [0, 0.859, 0.512], d: 1.385, p: [[-0.63, 1.03], [0.63, 1.03], [0.537, 1.35], [0.50, 1.375], [-0.50, 1.375], [-0.537, 1.35]] },
  yon: { n: [0.961, 0.277], d: 0.956, p: [[[-0.255, 0.95], [0.69, 0.95], [0.707, 0.976], [0.654, 1.06], [0.478, 1.209], [0.306, 1.309], [0.11, 1.343], [-0.288, 1.343]], [[-1.071, 0.95], [-0.41, 0.95], [-0.39, 0.97], [-0.435, 1.35], [-0.975, 1.352], [-1.028, 1.303], [-1.081, 0.971]]] },
  quti: [[1, 0, 0.975, -1.245, 0.60, 0.022, 0.200, 0.012], [2, 0.300, 0.905, -0.985, 0.290, 0.130, 0.058, 0.050, 0.24], [3, 0.300, 1.088, -1.035, 0.112, 0.050, 0.040, 0.034], [2, 0.335, 0.900, -0.130, 0.225, 0.190, 0.064, 0.055, 0.22], [3, 0.335, 1.168, -0.212, 0.120, 0.068, 0.042, 0.038], [4, 0, 1.285, 0.420, 0.105, 0.028, 0.014, 0.014]],
  bosh: [0.335, 1.208, -0.045], yelka: [0.335, 0.990, -0.055], rul: [[0.335, 0.985, 0.340], [0, 0.42, -0.907]], isitgich: { tepa: 1.372, boy: 0.357, soni: 11, yarim: 0.445 },
};
const DAMAS = {
  belbog: 1.127, pol: 1.000, panel: 0.90, ship: 1.720, kozgu: 0.71, karnay: null, yorug: [-1.10, -1.52, 0.7, 1.35],
  orqa: { n: [0, 0.283, -0.959], d: 1.837, p: [[-0.49, 1.133], [0.49, 1.133], [0.53, 1.144], [0.558, 1.215], [0.489, 1.608], [0.451, 1.66], [-0.451, 1.66], [-0.489, 1.608], [-0.558, 1.215], [-0.53, 1.144]] },
  old: { n: [0, 0.634, 0.774], d: 1.882, p: [[-0.556, 1.114], [0.556, 1.114], [0.604, 1.17], [0.558, 1.53], [0.51, 1.575], [-0.51, 1.575], [-0.558, 1.53], [-0.604, 1.17]] },
  yon: { n: [0.993, 0.120], d: 0.821, p: [[[0.58, 1.134], [1.301, 1.14], [1.304, 1.189], [1.04, 1.524], [1.013, 1.538], [0.563, 1.533], [0.545, 1.503], [0.55, 1.15]], [[-0.392, 1.127], [0.317, 1.134], [0.345, 1.182], [0.345, 1.494], [0.317, 1.541], [-0.419, 1.541], [-0.447, 1.494], [-0.44, 1.154]], [[-1.261, 1.127], [-0.617, 1.135], [-0.587, 1.187], [-0.587, 1.497], [-0.617, 1.549], [-1.223, 1.551], [-1.255, 1.509], [-1.317, 1.164]]] },
  quti: [[2, 0.300, 1.060, -1.150, 0.285, 0.180, 0.055, 0.050, 0.16], [3, 0.340, 1.318, -1.195, 0.112, 0.050, 0.040, 0.034], [2, 0.320, 1.070, -0.330, 0.270, 0.190, 0.055, 0.050, 0.16], [3, 0.330, 1.342, -0.378, 0.115, 0.055, 0.040, 0.036], [2, 0.345, 1.090, 0.500, 0.225, 0.200, 0.060, 0.052, 0.16], [3, 0.345, 1.378, 0.448, 0.120, 0.064, 0.042, 0.038], [4, 0, 1.490, 1.080, 0.105, 0.028, 0.014, 0.014]],
  bosh: [0.345, 1.442, 0.640], yelka: [0.345, 1.215, 0.610], rul: [[0.345, 1.130, 0.990], [0, 0.74, -0.673]], isitgich: { tepa: 1.666, boy: 0.533, soni: 13, yarim: 0.455 },
};

// ---------- mashinaning o'z sonlari. Rang chiziqli (linear), changdan toza sirtniki ----------
// kir: changning kuchi va qaysi balandlikkacha, chang: rangi (och kuzovda undan to'qroq bo'lmasa ko'rinmaydi). boyoq: metall ulushi, zarraning g'adiri, tus [tik qaraganda, qiyada kamayishi], zarra kuchi. osti: tagidagi qorong'i joy (yarim eni, yarim bo'yi, g'ildirak x, g'ildirak z), siljish: uning o'rtasi oldinga
export const MASH = {
  nexia1: { fayl: 'nexia1.glb', nom: 'Nexia', salon: NEXIA, kir: [0.36, 0.60], chang: [0.215, 0.165, 0.112], olcham: { uzunlik: 4.482, en: 1.662, balandlik: 1.393, osti: [0.74, 2.10, 0.70, 1.26], siljish: 0 }, boyoq: { rang: [0.118, 0.0036, 0.0062], metall: 0.50, gadir: 0.36, tus: [1.40, 0.95], zarra: 0.12 }, tirqish: [0.0015, 0.0015, 0.0015], belgi: [0.66, 0.67, 0.70], och: true, fara: [[0.452, 0.672, 0.170, 0.075]], halqa: 1, tikqirra: 1, quvur: [0.36, 0.4255, 0.030, -2.256] },
  nexia2: { fayl: 'nexia2.glb', nom: 'Nexia', salon: NEXIA, kir: [0.46, 0.68], chang: [0.200, 0.158, 0.110], olcham: { uzunlik: 4.482, en: 1.662, balandlik: 1.393, osti: [0.74, 2.10, 0.70, 1.26], siljish: 0 }, boyoq: { rang: [0.305, 0.319, 0.338], metall: 0.80, gadir: 0.32, tus: [1.15, 0.65], zarra: 0.16 }, tirqish: [0.018, 0.0185, 0.019], belgi: [0.64, 0.40, 0.075], quvur: [0.36, 0.4255, 0.030, -2.256], tiniq: true, fara: [[0.5585, 0.6565, 0.0280, 0.0280], [0.700, 0.667, 0.088, 0.062]], halqa: 1.75, uya: 0.15 },
  matiz: { fayl: 'matiz.glb', nom: 'Matiz', salon: MATIZ, kir: [0.44, 0.66], chang: [0.205, 0.165, 0.118], olcham: { uzunlik: 3.495, en: 1.495, balandlik: 1.485, osti: [0.66, 1.60, 0.65, 1.17], siljish: 0.095 }, boyoq: { rang: [0.150, 0.275, 0.495], metall: 0.62, gadir: 0.32, tus: [1.14, 0.60], zarra: 0.13 }, tirqish: [0.009, 0.016, 0.028], belgi: [0.64, 0.40, 0.075], quvur: [0.43, 0.247, 0.030, -1.43], tiniq: true, fara: [[0.5205, 0.7055, 0.1285, 0.0885]], halqa: 1 },
  damas: { fayl: 'damas.glb', tag: 'damas_tag.glb', nom: 'Damas', salon: DAMAS, kir: [0.66, 0.84], chang: [0.205, 0.160, 0.110], olcham: { uzunlik: 3.485, en: 1.40, balandlik: 1.92, osti: [0.62, 1.60, 0.61, 0.92], siljish: 0.108 }, boyoq: { rang: [0.530, 0.533, 0.522], metall: 0, gadir: 0.52, tus: [1, 0], zarra: 0 }, tirqish: [0.035, 0.035, 0.033], belgi: [0.64, 0.40, 0.075], quvur: null, tiniq: true, fara: [[0.591, 0.7975, 0.0455, 0.0480], [0.406, 0.7975, 0.0365, 0.0390]], uya: 0.52, qirra: [0.6875, 0.455, 0.553], plastik: [0.012, 0.012, 0.0123] },
};

// ---------- GLSL ----------
const f = x => { const s = String(Math.round(x * 1e4) / 1e4); return s.includes('.') ? s : s + '.0'; }, v3 = a => `vec3(${a.map(f).join(', ')})`;
// (u, v) nuqta qavariq ko'pburchakning ichidami (1 yoki 0)
const ichida = (P, u, v) => { const n = P.length, y = Math.sign(P.reduce((s, a, i) => { const b = P[(i + 1) % n]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)); return P.map((a, i) => { const b = P[(i + 1) % n]; return `step(0.0, ${f((b[0] - a[0]) * y)} * (${v} - ${f(a[1])}) - ${f((b[1] - a[1]) * y)} * (${u} - ${f(a[0])}))`; }).join(' * '); };
const V = { vbosh: 'varying vec3 vO, vON, vX;', vkod: 'vO = position; vON = normal; vX = normalize(mat3(modelMatrix) * vec3(1.0, 0.0, 0.0));' };      // o'z joyi va normali, o'z x o'qi sahnada
// chang: pastga borgan sari ko'p, g'ildirak yonida sachragan, tekis tomida yupqa. uKir: kuchi, qaysi balandlikkacha, old va orqa g'ildirakning z si
const B = `varying vec3 vO, vON, vX; uniform sampler2D tDog; uniform vec4 uKir; uniform vec3 uChang;
#define CHANG uChang
  float kir(vec3 o, vec3 n) { float yz = step(0.7, abs(n.z)), a = texture2D(tDog, o.zy * 0.9 + 0.3).a, b = texture2D(tDog, o.xy * 0.7).a, k = mix(a, b, yz); k = mix(k, texture2D(tDog, mix(o.zy, o.xy, yz) * 0.4, 3.0).a, 0.6); vec2 g = vec2(o.z + 0.12, o.y - 0.26); float s = min(length(vec2(g.x - uKir.z, g.y)), length(vec2(g.x - uKir.w, g.y))); return uKir.x * (smoothstep(uKir.y, 0.20, o.y + (k - 0.45) * 0.35) * 0.85 + 0.45 * smoothstep(0.66, 0.34, s + (0.5 - k) * 0.22) * step(abs(n.z), 0.7) + 0.09 * smoothstep(0.42, 0.60, texture2D(tDog, o.xy * 0.31 + o.z * 0.2, 4.0).a) + 0.22 * smoothstep(0.75, 1.0, n.y) * k); }`;
// yadro mashina tagini 18 sm balandlikkacha qoraytiradi va u yerda birdan tugaydi: g'ildirakda chiziq bo'lib ko'rinadi. O'rniga yerdan silliq ochilib boradi
const YERDAN = ' { vec2 yq = wP.xz - uMash.xy; float yh = wP.y - uMashY - dot(yq, uMashQ); if (dot(yq, yq) < 9.0 && abs(yh) < 0.5) S.ao *= mix(0.42, 1.0, smoothstep(0.0, 0.36, yh)) / max(mashOsti(wP), 0.05); }';
// tutun quvuri: modeldagi yopiq trubacha po'lat rangga kiradi, uchi ichi bo'sh ko'rinadi (uQuvur: o'qining x, y si, radiusi, z shundan orqada)
const QUVUR = `uniform vec4 uQuvur; bool quvur(vec3 o) { return uQuvur.z > 0.0 && o.z < uQuvur.w && length(o.xy - uQuvur.xy) < uQuvur.z; }`;
const QUVUR_KOD = 'if (quvur(vO)) { float a = texture2D(tDog, vO.zy * 5.0).a, ich = step(0.6, -vON.z) * step(length(vO.xy - uQuvur.xy), uQuvur.z * 0.66); S.rang = mix(vec3(0.255, 0.245, 0.23) * (0.75 + 0.5 * a), vec3(0.135, 0.092, 0.060), 0.35 + 0.3 * a); S.gadir = 0.45 + 0.25 * a; S.metal = 0.8 - 0.4 * a; if (ich > 0.5) { S.rang = vec3(0.004); S.metal = 0.0; S.gadir = 1.0; S.ao = 0.12; } }';

const salonGLSL = K => `
  varying vec3 vKo, vQn, vPn; varying vec4 vTk; uniform float uOdam;
  float qut(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
  vec2 yaqinroq(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
  vec2 salon(vec3 p) {        // (masofa, turi): 1 tokcha, 2 o'rindiq, 3 bosh suyanchig'i, 4 salon oynachasi, 5 bosh, 6 yelka
    vec3 a = vec3(abs(p.x), p.yz); vec2 d = vec2(9.0, 0.0);
    ${K.quti.map(([t, x, y, z, bx, by, bz, r, q = 0]) => `d = yaqinroq(d, vec2(qut(vec3(a.x - ${f(x)}, a.y - ${f(y)}, a.z - ${f(z)}${q ? ` + (a.y - ${f(y)}) * ${f(q)}` : ''}), ${v3([bx, by, bz])}, ${f(r)}), ${f(t)}));`).join('\n    ')}
    if (uOdam > 0.5) { vec3 h = p - ${v3(K.bosh)}; float hb = length(h) - 0.18; if (hb > 0.04) d = yaqinroq(d, vec2(hb, 5.0)); else {      // bosh suyagi, yuz, burun, bo'yin
      d = yaqinroq(d, vec2((length((h - vec3(0.0, 0.012, -0.004)) / vec3(0.077, 0.100, 0.096)) - 1.0) * 0.077, 5.0)); d = yaqinroq(d, vec2((length((h - vec3(0.0, -0.048, 0.030)) / vec3(0.058, 0.066, 0.062)) - 1.0) * 0.058, 5.0)); d = yaqinroq(d, vec2(length(h - vec3(0.0, -0.020, 0.094)) - 0.013, 5.0));
      vec3 b = vec3(h.x, h.y + clamp(-h.y, 0.0, 0.17), h.z + 0.018); d = yaqinroq(d, vec2(length(b) - 0.054, 5.0)); }
      vec3 g = p - ${v3([K.yelka[0], K.yelka[1] - 0.078, K.yelka[2]])}; g.y += abs(g.x) * 0.30; d = yaqinroq(d, vec2(qut(g, vec3(0.215, 0.175, 0.075), 0.070) * 0.95, 6.0)); }
    { vec3 r = p - ${v3(K.rul[0])}, o = ${v3(K.rul[1])}; float y = dot(r, o); d = yaqinroq(d, vec2(length(vec2(length(r - o * y) - 0.178, y)) - 0.013, 4.0)); }      // rul
    return d;
  }
  vec2 chiqish(vec3 o, vec3 d) {      // nur salondan qayerda chiqadi: (masofa, 1 oyna / 0 qoplama)
    float t = 9.0, sh = 0.0, k, u; vec3 p, n;
    ${[K.orqa, K.old].map(q => `n = ${v3(q.n)}; k = dot(d, n); if (k > 0.0) { u = (${f(q.d)} - dot(o, n)) / k; if (u < t) { t = u; p = o + d * u; sh = ${ichida(q.p, 'p.x', 'p.y')}; } }`).join('\n    ')}
    n = vec3(d.x > 0.0 ? ${f(K.yon.n[0])} : ${f(-K.yon.n[0])}, ${f(K.yon.n[1])}, 0.0); k = dot(d, n);
    if (k > 0.0) { u = (${f(K.yon.d)} - dot(o, n)) / k; if (u < t) { t = u; p = o + d * u; sh = 0.0; ${K.yon.p.map(P => `sh = max(sh, ${ichida(P, 'p.z', 'p.y')});`).join(' ')} } }
    if (d.y > 0.0) { u = (${f(K.ship)} - o.y) / d.y; if (u < t) { t = u; sh = 0.0; } }
    return vec2(max(t, 0.0), sh);
  }
  vec3 ichkari(vec3 o, vec3 d, vec3 dW, vec3 s, float quy) {
    #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
    vec3 osm = textureCubeUV(envMap, vec3(0.0, 1.0, 0.0), 1.0).rgb, kun = directionalLights[0].color * 0.3183 * quy; vec2 c = chiqish(o, d), h; float t = 0.0, tur = 0.0, tp = d.y < -1e-4 ? (${f(K.pol)} - o.y) / d.y : 9.0, tm = min(c.x, tp);
    vec3 ko = textureCubeUV(envMap, dW, 0.02).rgb;
    for (int i = 0; i < 44; i++) { h = salon(o + d * t); if (h.x < 0.0012) { tur = h.y; break; } t += h.x; if (t > tm) break; }
    if (t > tm) tur = 0.0;
    vec3 p = o + d * (tur > 0.5 ? t : tm), n, al; float oc = 1.0;
    if (tur < 0.5) {
      if (c.x < tp && c.y > 0.5) return ko * vec3(0.74, 0.79, 0.75) + osm * 0.025;      // narigi oynadan ko'ringan ko'cha
      if (c.x < tp) { n = vec3(0.0, -1.0, 0.0); al = vec3(0.24, 0.225, 0.20); oc = 0.30; } else { n = vec3(0.0, 1.0, 0.0); al = vec3(0.030); oc = p.z > ${f(K.panel)} ? 1.0 : 0.25; }      // ship va ustun, pastda panel va pol
    } else {
      vec2 e = vec2(0.002, -0.002); n = normalize(e.xyy * salon(p + e.xyy).x + e.yyx * salon(p + e.yyx).x + e.yxy * salon(p + e.yxy).x + e.xxx * salon(p + e.xxx).x);
      al = tur < 1.5 ? vec3(0.095, 0.092, 0.088) : tur < 2.5 ? vec3(0.150, 0.146, 0.142) : tur < 3.5 ? vec3(0.135, 0.131, 0.128) : tur < 4.5 ? vec3(0.018) : tur < 5.5 ? (p.y > ${f(K.bosh[1] - 0.03)} + (p.z - ${f(K.bosh[2])}) * 0.8 ? vec3(0.018, 0.014, 0.012) : vec3(0.30, 0.185, 0.125)) : vec3(0.16, 0.19, 0.25);
      ${K.karnay ? `if (tur < 1.5) { vec2 g = (vec2(abs(p.x), p.z) - vec2(${K.karnay.map(f).join(', ')})) / vec2(0.125, 0.085); float r = dot(g, g); al *= mix(0.30, 1.0, smoothstep(0.92, 1.0, r)) * (0.8 + 0.4 * texture2D(tDog, p.xz * 2.3).a); }      // karnay to'ri` : ''}
      oc = 0.45 + 0.55 * smoothstep(${f(K.belbog + 0.015)}, ${f(K.belbog + 0.235)}, p.y);
    }
    float ko1 = 0.10 + 0.42 * smoothstep(${f(K.yorug[0])}, ${f(K.yorug[1])}, p.z) * max(n.y, 0.0) + 0.10 * max(-n.z, 0.0) + 0.16 * smoothstep(${f(K.yorug[2])}, ${f(K.yorug[3])}, p.z) * max(n.y, 0.0);      // osmondan tushadigani: oynaga yaqin joyda ko'proq
    vec3 L = al * osm * ko1 * oc; float nl = dot(n, s);
    if (nl > 0.0) { vec3 p1 = p + n * 0.006; vec2 e = chiqish(p1, s); float so = e.y; if (so > 0.5) { float u = 0.012; for (int i = 0; i < 14; i++) { float m = salon(p1 + s * u).x; so = min(so, clamp(m * 60.0 + 0.5, 0.0, 1.0)); u += max(m, 0.012); if (u > e.x || so < 0.02) break; } L += al * kun * nl * so * 0.80; } }
    return L;
    #else
    return vec3(0.0);
    #endif
  }`;
// Oyna qaysi tekislikda (yon, orqa, old): uchning normalidan (vertex shader). xyz: tekislik normali, w: boshidan masofasi. Uchlarning hammasida bir xil, shuning uchun ensiz uchburchakda ham buzilmaydi
const oynaTekis = K => `(abs(normal.x) > 0.42 ? vec4(normal.x > 0.0 ? ${f(K.yon.n[0])} : ${f(-K.yon.n[0])}, ${f(K.yon.n[1])}, 0.0, ${f(K.yon.d)}) : normal.z < 0.0 ? vec4(${v3(K.orqa.n)}, ${f(K.orqa.d)}) : vec4(${v3(K.old.n)}, ${f(K.old.d)}))`;
const oynaKod = K => { const I = K.isitgich; return `
  if (abs(vO.x) < ${f(K.kozgu)}) { vec3 tn = normalize(vPn); if (abs(vTk.x) > 0.5 || dot(S.N, tn) < 0.78) S.N = tn; }      // yon oyna tekis: normali tekislikniki. Uchlarniki 12 gradusga farq qiladi va ensiz uchburchakda chetga chiqib, quyoshni uzuq-uzuq oq nuqta qilib qaytarardi
  vec3 dv = normalize(cameraPosition - wP); float f = 0.045 + 0.955 * pow(1.0 - max(dot(S.N, dv), 0.0), 5.0), k = clamp(kir(vO, vON) * 0.28 + 0.012, 0.0, 1.0); S.rang = CHANG * k; S.metal = 0.0; S.gadir = mix(0.03, 0.35, k); diffuseColor.a = 1.0;
  if (abs(vO.x) < ${f(K.kozgu)} && gl_FrontFacing) {
    vec3 q = vec3(0.0), kam = vO - vKo, kx = dFdx(vKo), ky = dFdy(vKo), wx = dFdx(wP), wy = dFdy(wP), sq = normalize(vQn), pn = vTk.xyz; float pd = vTk.w, t = 1.0, qs = quyoshSoya(wP, normalize(vNormal));
    for (int i = 0; i < 4; i++) { vec2 e = i == 0 ? vec2(-0.125, -0.375) : i == 1 ? vec2(0.375, -0.125) : i == 2 ? vec2(0.125, 0.375) : vec2(-0.375, 0.125); vec3 dd = normalize(vKo + kx * e.x + ky * e.y); q += 0.25 * ichkari(kam + dd * ((pd - dot(kam, pn)) / min(dot(dd, pn), -0.02)) - pn * 0.004, dd, normalize(wP + wx * e.x + wy * e.y - cameraPosition), sq, qs); }      // pikselga 4 nur: salon ichidagi qirralar silliq chiqsin. Nur oyna tekisligidan boshlanadi (ensiz uchburchakda vO ning o'zi yetmaydi)
    if (vON.z < -0.2 && abs(vON.x) < 0.6) {       // orqa oyna: isitgich simlari (eni 1 mm) va chetidagi qora hoshiya
      float v = (${f(I.tepa)} - vO.y) / ${f(I.boy)}, l = v * ${f(I.soni)} + 0.5, w = fwidth(l), en = ${f(0.001 * Math.abs(K.orqa.n[2]) / I.boy * I.soni)}, x = abs(vO.x);
      t *= 1.0 - 0.80 * min(1.0, en / w) * smoothstep(max(w, en) * 0.9, max(w, en) * 0.35, abs(fract(l) - 0.5)) * step(x, ${f(I.yarim)}) * step(0.06, v) * step(v, 0.90);
      t *= 1.0 - smoothstep(${f(I.yarim - 0.005)}, ${f(I.yarim - 0.002)}, x) * smoothstep(${f(I.yarim + 0.007)}, ${f(I.yarim + 0.004)}, x) * 0.8 * step(0.06, v) * step(v, 0.90); t *= smoothstep(0.004, 0.045, v) * smoothstep(1.0, 0.95, v);
    }
    S.em = q * vec3(0.78, 0.83, 0.79) * (1.0 - f) * (1.0 - k) * t;
  }`; };
// uKes: haydovchi o'rnidan qaralganda old oynadan orqadagi qismi chizilmaydi (oyin/js/kabina.js). Ilgari clippingPlanes edi: `V` birinchi bosilganda bo'yoq shaderi qaytadan yig'ilib, o'yinni 2,9 s to'xtatardi
const KES_KOD = ' if (vO.z < uKes) discard; ';
const KUZOV_KOD = KES_KOD + `
  vec3 dv = normalize(cameraPosition - wP); float uz = length(cameraPosition - wP), fz = 1.0 - max(dot(S.N, dv), 0.0);
  vec3 q = floor(vO * 1400.0), r = vec3(zx(q), zx(q + 7.1), zx(q + 13.7)) - 0.5; float zar = smoothstep(4.2, 1.2, uz) * uZarra;      // metall zarra faqat yaqindan ko'rinadi, uzoqda dona-dona bo'lib titramasin
  S.N = normalize(S.N + r * zar); S.metal = uB.x; S.rang *= uB.z - uB.w * fz * fz; S.gadir = uB.y;
  float k = clamp(kir(vO, vON), 0.0, 1.0); S.rang = mix(S.rang, CHANG, k * 0.82); S.metal *= 1.0 - k; S.gadir = mix(S.gadir, 0.92, k); bLak = 1.0 - 0.9 * k;
  if (abs(vON.x) < 0.5 && abs(vO.x) > uQirra.x && vO.y > uQirra.y && vO.y < uQirra.z) {      // Damas yonidagi qovurg'aning usti, tagi va uchi (7 mm): yonidagi sirt bilan deyarli bir xil yoritiladi, aks holda oq kuzovda uzuq-uzuq chiziq bo'lib ko'rinadi
    vec3 yn = normalize(vX * vO.x); S.N = normalize(mix(yn, S.N, 0.25));
    S.em = S.rang * directionalLights[0].color * 0.3183 * max(max(dot(yn, uQuyosh), 0.0) * quyoshSoya(wP + yn * 0.02, normalize((viewMatrix * vec4(yn, 0.0)).xyz)) - max(dot(S.N, uQuyosh), 0.0) * quyoshSoya(wP, normalize(vNormal)), 0.0); }
` + YERDAN;
// Chiroq: tashqarisi silliq, ichida qirra-qirra qaytargich. Yonishi ikki yo'ldan: uYon (uChiroq, uTormoz; -1 bo'lsa shomda o'zi yonadi: uAvto) va materialning emissive rangi (o'yin: chiroq.js, tanlash.js). emissive ekrandagi kuch, shuning uchun uEksp ga bo'linadi
const LINZA_KOD = `
  float mz = smoothstep(5.0, 1.8, length(cameraPosition - wP)), yo = step(0.7, abs(vON.x)); vec2 q = vec2(mix(vO.x, vO.z, yo) * uNaqsh.x, vO.y * uNaqsh.y + 0.5 * step(uNaqsh.y, 0.5)), e = (fract(q) - 0.5) * mz, fp = vec2(abs(vO.x), vO.y), fa = (fp - uF1.xy) / max(uF1.zw, 1e-3), fb = (fp - uF2.xy) / max(uF2.zw, 1e-3); if (uF2.z > 0.0 && dot(fb, fb) < dot(fa, fa)) fa = fb; float yor, fr = length(fa), fi = 1.0 - smoothstep(0.94, 1.06, fr), qat = uNaqsh.z > 0.0 ? smoothstep(0.42, 0.5, abs(fract(vO.y * uNaqsh.z) - 0.5)) : 0.0, r = length(e);
  if (uF1.z > 0.0 && uNaqsh.x < 0.5) {      // tiniq fara: ichida metall kosa (tepasida yer, pastida osmon aksi), o'rtasida lampochka. uF1, uF2: o'rtasi |x|, y va yarim o'lchami; uL.x: kosadan tashqarisi qanchalik och
    S.N = normalize(S.N - (vX * (vO.x > 0.0 ? fa.x : -fa.x) + vec3(0.0, 1.0, 0.0) * fa.y) * 0.85 * fi * smoothstep(0.12, 1.0, fr)); float lam = 1.0 - smoothstep(0.15, 0.19, fr), hal = smoothstep(0.30, 0.20, fr) * (1.0 - lam);
    S.rang = mix(vec3(0.96, 0.98, 1.0) * uL.x, vec3(0.78, 0.80, 0.83), fi) * (1.0 - 0.65 * smoothstep(0.80, 1.0, fr) * fi) * (1.0 - 0.6 * hal); S.rang = mix(S.rang, vec3(0.55, 0.53, 0.47), lam); S.metal = 0.92 - 0.65 * lam; S.gadir = mix(0.34, 0.13, fi);
    yor = 0.02 + 0.08 * uL.x + fi * (0.20 + 1.7 * exp(-fr * fr * 7.0));
  } else {
  S.N = normalize(S.N + (vX * e.x * (1.0 - yo) + vec3(0.0, 1.0, 0.0) * e.y) * uNaqsh.w);
  S.gadir = uL.x; S.metal = uL.y; S.rang *= mix(1.0, 0.63 + 1.04 * smoothstep(0.5, 0.1, r), mz * uL.z) * (1.0 - 0.45 * qat); yor = mix(1.65, 0.75 + 2.8 * smoothstep(0.55, 0.0, r), mz * uL.z) * (1.0 - 0.5 * qat); if (uF1.z > 0.0) yor *= 0.16 + 0.9 * exp(-fr * fr * 2.4);
  }
  S.em = uEm * (uYon < 0.0 ? uAvto * smoothstep(28.0, 44.0, uEksp) / uEksp : uYon) * yor; totalEmissiveRadiance *= yor / uEksp;
  float k = clamp(kir(vO, vON) * 0.6, 0.0, 1.0); S.rang = mix(S.rang, CHANG * 0.86, k * 0.6); S.metal *= 1.0 - k; bLak = 1.0 - 0.8 * k;` + YERDAN;

// oyna soyasi: nurning uchdan biri to'siladi, shuning uchun soyada oyna o'rni va ustunchalar ko'rinib turadi
const OYNA_SOYA = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: SHOVQIN_GLSL + 'void main() { if (xesh(gl_FragCoord.xy + 0.5) > 0.22) discard; gl_FragColor = vec4(1.0); }' });
const chiziqli = a => new THREE.Color().setRGB(...a, THREE.LinearSRGBColorSpace);
const gildirakda = o => { for (let p = o; p; p = p.parent) if (p.name.startsWith('gildirak')) return true; return false; };

const tayyor = new Map();      // mashinaning materiallari bitta: o'yinchiniki, to'siqdagisi va tanlash sahnasidagisi umumiy (o'yindagi andoza ham shunday)
export function boyoqYasa({ T, kalit = 'nexia1', rang = null }) {
  const X = MASH[kalit]; if (!X) return { kalit, qoy: () => null }; if (!rang && tayyor.has(kalit)) return tayyor.get(kalit);
  const K = X.salon, uChiroq = { value: -1 }, uTormoz = { value: -1 }, uOdam = { value: 1 }, uKes = { value: -100 }, uU = { uKes, tDog: { value: T.tuproq.A }, uKir: { value: new THREE.Vector4(...X.kir, X.olcham.siljish + X.olcham.osti[3], X.olcham.siljish - X.olcham.osti[3]) }, uChang: { value: new THREE.Vector3(...X.chang) } }, uFara = [0, 1].map(i => ({ value: new THREE.Vector4(...((X.fara || [])[i] || [0, 0, 0, 0])) })), yoqF = { value: new THREE.Vector4() }, uQuvur = { value: new THREE.Vector4(...(X.quvur || [0, 0, 0, 0])) }, M = {}, nusxa = [];
  const sirt = (nom, kal, s, u = {}, bosh = '') => { const m = sirtMat({ kalit: 'mb-' + kal, ...V, ...s, uniforms: { ...uU, ...u }, bosh: 'uniform float uKes; ' + B + bosh }); if ((s.kod || '').includes(KES_KOD)) m.uKes = uKes; m.name = nom; m.mashinaniki = true; return m; };
  const boya = (nom, { rang, metall = 0, gadir = 0.5, tus = [1, 0], zarra = 0, lak = 1 }) => sirt(nom, 'kuzov', { fizik: true, color: chiziqli(rang), metalness: 0, roughness: gadir, clearcoat: lak, clearcoatRoughness: 0.03, kod: KUZOV_KOD }, { uB: { value: new THREE.Vector4(metall, gadir, ...tus) }, uZarra: { value: zarra }, uQirra: { value: new THREE.Vector3(...(X.qirra || [9, 0, 0])) } }, 'uniform vec4 uB; uniform vec3 uQirra; uniform float uZarra; float zx(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }');
  M.kuzov_rang = boya('kuzov_rang', { ...X.boyoq, rang: rang || X.boyoq.rang });
  M.tasma = boya('tasma', { rang: [0.52, 0.15, 0.03] }); M.niqob = boya('niqob', { rang: [0.150, 0.150, 0.154], metall: 0.35, gadir: 0.44, tus: [1.2, 0.5], lak: 0.35 });
  // Oyna: modelda ichkari yo'q, shuning uchun ko'z nuri salon ichida davom ettiriladi. Salon oyna sirtining o'zida hisoblanadi, uchburchak qo'shilmaydi
  M.oyna = sirt('oyna', 'oyna-' + (K === NEXIA ? 'nexia' : kalit), { fizik: true, ior: 1.75, color: 0x000000, metalness: 0, roughness: 0.03, transparent: true, vbosh: V.vbosh + ' varying vec3 vKo, vQn, vPn; varying vec4 vTk; uniform vec3 uQuyosh;',
    vkod: V.vkod + ' { mat3 mm = transpose(mat3(modelMatrix)); float mk = 1.0 / dot(modelMatrix[0].xyz, modelMatrix[0].xyz); vKo = position - mm * (cameraPosition - modelMatrix[3].xyz) * mk; vQn = mm * uQuyosh; vTk = ' + oynaTekis(K) + '; vPn = mat3(modelMatrix) * vTk.xyz; }', kod: oynaKod(K) }, { uOdam }, salonGLSL(K));
  M.oyna.blending = THREE.CustomBlending; M.oyna.blendSrc = THREE.OneFactor; M.oyna.blendDst = THREE.OneMinusSrcAlphaFactor; M.oyna.depthWrite = false; M.oyna.soyaMat = OYNA_SOYA;
  M.qora = sirt('qora', 'qora', { color: chiziqli(X.plastik || [0.0048, 0.0048, 0.0052]), roughness: 0.72, kod: 'float k = clamp(kir(vO, vON) * 0.80, 0.0, 1.0); S.rang = mix(S.rang * (0.8 + 0.5 * texture2D(tDog, vO.yz * 6.0).a), vec3(0.20, 0.165, 0.12), k * 0.42); S.gadir = mix(0.62, 0.95, k); S.metal = 0.70 * (1.0 - k); ' + QUVUR_KOD + YERDAN }, { uQuvur }, QUVUR);      // metall ulushi: qora rezina quyoshda kulrang bo'lib ketmasin
  M.shina = sirt('shina', 'shina', { color: 0x0b0b0b, roughness: 0.9, kod: 'float a = texture2D(tDog, vO.yz * 5.0).a, yon = smoothstep(0.5, 0.9, abs(vON.x)); S.rang = vec3(0.0115, 0.0112, 0.0110) * (0.8 + 0.5 * a); S.rang = mix(S.rang, vec3(0.105, 0.086, 0.062), (0.10 + 0.20 * a) * mix(1.0, 0.6, yon)); S.gadir = 0.88; S.ao = 0.55;' + YERDAN });
  M.disk = sirt('disk', 'disk', { color: chiziqli([0.245, 0.250, 0.260]), metalness: 0.75, roughness: 0.38, kod: 'vec2 fq = (vec2(abs(vO.x), vO.y) - uF1.xy) / max(uF1.zw * uHalqa, 1e-3); bool fara = uHalqa > 0.5 && vO.z > 1.2 && dot(fq, fq) < 1.0; float k = (0.22 + 0.45 * texture2D(tDog, vO.yz * 4.0).a) * (fara ? 0.25 : 1.0); if (fara) { float ye = 0.26; S.rang = vec3(0.66, 0.68, 0.71); S.metal = 0.95; S.gadir = 0.16; if (uTikqirra > 0.5) { float mz = smoothstep(5.0, 1.8, length(cameraPosition - wP)), e = (fract(vO.x * 80.0) - 0.5) * mz; S.N = normalize(S.N + vX * e * 0.8); S.rang = vec3(0.72, 0.74, 0.77) * (1.0 - 2.2 * e * e); S.metal = 0.25; S.gadir = 0.30; k *= 0.4; ye = 1.95 * (0.16 + 0.9 * exp(-dot(fq, fq) * 2.4)); } S.em = vec3(1.0, 0.86, 0.62) * (uYon < 0.0 ? 2.5 * smoothstep(28.0, 44.0, uEksp) / uEksp : uYon) * ye; } S.rang = mix(S.rang, vec3(0.150, 0.122, 0.090), k * 0.85); S.metal *= 1.0 - k; S.gadir = mix(S.gadir, 0.9, k); ' + QUVUR_KOD + YERDAN }, { uQuvur, uF1: uFara[0], uYon: uChiroq, uHalqa: { value: X.halqa || 0 }, uTikqirra: { value: X.tikqirra || 0 } }, QUVUR + ' uniform vec4 uF1; uniform float uYon, uHalqa, uTikqirra;');      // fara: chiroq ichidagi halqa ham shu materialda
  M.tirqish = sirt('tirqish', 'tirqish', { color: chiziqli(X.tirqish), roughness: 0.95, kod: KES_KOD + 'S.ao = 0.35;' });
  M.belgi = sirt('belgi', 'xrom', { color: chiziqli(X.belgi), metalness: X.och ? 1 : 0.45, roughness: X.och ? 0.14 : 0.30 });      // tilla rang to'liq metall bo'lsa, osmonni qaytarib yashilga kiradi
  M.kulrang = sirt('kulrang', 'kulrang', { color: 0x2a2928, roughness: 0.38, kod: 'S.rang *= 0.8 + 0.5 * texture2D(tDog, vO.xy * 2.0).a;' });
  M.raqam = sirt('raqam', 'raqam', { color: 0xcfcfc8, roughness: 0.42, kod: 'S.rang = mix(S.rang, CHANG, clamp(kir(vO, vON) * 0.45, 0.0, 1.0));' });
  M.oyna_ich = sirt('oyna_ich', 'ichkari', { color: 0x14161a, roughness: 0.92, kod: 'S.ao = 0.55;' });
  if (X.tag) for (const [nom, gadir, metall] of [['tag_metall', 0.52, 0.25], ['tag_xira', 0.92, 0]]) M[nom] = sirt(nom, 'tag', { vertexColors: true, metalness: metall, roughness: gadir, kod: 'float a = texture2D(tDog, vO.zx * 1.7).a; S.rang = vColor.rgb * (0.80 + 0.40 * a); float k = (0.16 + 0.34 * a) * smoothstep(0.45, 0.20, vO.y) + 0.10 * a; S.rang = mix(S.rang, vec3(0.165, 0.135, 0.098), k); S.metal *= 1.0 - k; S.gadir = mix(S.gadir, 0.95, k);' });
  // naqsh: [katak x (1/m), katak y, gorizontal qirra (1/m), normalni egishi]. clone(): o'yin tormoz chirog'ini alohida nusxalaydi va userData ni almashtiradi, nusxasi ham shu shaderda qoladi
  const linza = (nom, r, em, uYon, { gadir = 0.34, metall = 0.1, naqsh = [170, 170, 13, 0.45], kon = 1, fara = false, avto = 0 } = {}) => { const m = sirt(nom, 'linza', { fizik: true, color: chiziqli(r), roughness: gadir, metalness: metall, clearcoat: 1, clearcoatRoughness: 0.03, kod: LINZA_KOD }, { uYon, uAvto: { value: avto }, uEm: { value: new THREE.Vector3(...em) }, uNaqsh: { value: new THREE.Vector4(...naqsh) }, uL: { value: new THREE.Vector3(gadir, metall, kon) }, uF1: fara ? uFara[0] : yoqF, uF2: fara ? uFara[1] : yoqF }, 'uniform float uYon, uAvto; uniform vec3 uEm, uL; uniform vec4 uNaqsh, uF1, uF2;');
    let d = m.userData; const b = d.burchak; Object.defineProperty(m, 'userData', { get: () => d, set: v => { d = { ...v, burchak: b }; } });
    m.clone = () => { const y = linza(nom, r, em, uYon, { gadir, metall, naqsh, kon, fara, avto }); y.emissive.copy(m.emissive); y.emissiveIntensity = m.emissiveIntensity; y.envMap = m.envMap; y.envMapIntensity = m.envMapIntensity; nusxa.push(y); return y; }; return m; };
  const tiniq = X.tiniq, FARA = tiniq ? { gadir: X.uya || 0.30, metall: 0.80, naqsh: [0, 0, 0, 0] } : {}, ORQA = tiniq ? { gadir: 0.30, metall: 0.1, naqsh: [110, 110, 0, 0.28], kon: 0.5 } : {};      // kon: kataklarning ajralib turishi
  M.chiroq_old = linza('chiroq_old', tiniq ? [0.60, 0.62, 0.65] : [0.60, 0.62, 0.64], [1.0, 0.86, 0.62], uChiroq, { ...FARA, fara: true, avto: 2.5 });
  M.chiroq_orqa = linza('chiroq_orqa', [0.290, 0.0065, 0.0087], [1.0, 0.022, 0.012], uTormoz, { ...ORQA, avto: 0.75 }); M.chiroq_sariq = linza('chiroq_sariq', [0.80, 0.235, 0.016], [1.0, 0.35, 0.02], { value: 0 }, ORQA); M.chiroq_orqaga = linza('chiroq_orqaga', tiniq ? [0.42, 0.42, 0.42] : [0.218, 0.212, 0.206], [1, 1, 1], { value: 0 }, ORQA);
  const tuman = linza('raqam', [0.55, 0.56, 0.58], [1, 1, 1], { value: 0 }, FARA), eskidan = new Map();      // tuman: Nexia 2 bamperidagi chiroqlar GLB da «raqam» materiali bilan chizilgan
  M._tuman = tuman;

  if (kalit === 'nexia1') M.truba = sirt('truba', 'truba', { color: 0x8a8782, metalness: 0.8, roughness: 0.42, side: THREE.DoubleSide, kod: 'vec2 q = vO.xy - vec2(0.36, 0.408); float a = texture2D(tDog, vO.zy * 5.0).a, ich = max(step(dot(q, vON.xy), -0.001), step(length(q), 0.0185) * step(0.6, abs(vON.z))), kuy = smoothstep(-2.30, -2.39, vO.z); S.rang = mix(S.rang * (0.75 + 0.5 * a), vec3(0.135, 0.092, 0.060), 0.35 + 0.3 * a); S.rang = mix(S.rang, vec3(0.030, 0.026, 0.023), 0.55 * kuy); S.gadir = 0.45 + 0.25 * a; S.metal *= 1.0 - 0.5 * a; if (ich > 0.5) { S.rang = vec3(0.004); S.metal = 0.0; S.gadir = 1.0; S.ao = 0.12; }' });      // glushitel uchi (mashinaQur)

  const olcham = { ...X.olcham }, aks = (t, k = 1) => { for (const m of [...Object.values(M), ...nusxa]) { m.envMap = t; m.envMapIntensity = k; m.needsUpdate = true; } };
  function qoy(ildiz) {
    const qattiq = [], oyna = [];
    ildiz.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material)) return; let e = o.material; const n = e.name; if (o.name.startsWith('dekal_nom')) return;      // nom tekisligi: o'yin harf rangini shu materialning rangidan tanlaydi va yozuvini o'zi qo'yadi
      if (n === 'oyna_ich') { o.visible = false; return; }      // qora taxta o'rniga salon oynaning o'zida hisoblanadi
      if (!e.mashinaniki) {
        let m = n === 'qora' && gildirakda(o) ? M.shina : n === 'raqam' && /^yuz_old/.test(o.name) ? tuman : M[n];
        if (m && e.userData.oyinchiniki) { if (!eskidan.has(e)) { const y = m.clone(); y.emissive = e.emissive; y.userData = e.userData; eskidan.set(e, y); } m = eskidan.get(e); }      // o'yin o'zi yoqadigan nusxa: rangi (emissive) o'sha obyektning o'zi, yoqish ishlayveradi
        if (m) o.material = m; else if (!e.isShaderMaterial && !e.isMeshBasicMaterial) ulash(e, 'std');
      }
      if (o.material.isMeshBasicMaterial || o.material.isShaderMaterial) return;
      if (o.material === M.oyna) { Object.defineProperty(o.userData, 'soyaMat', { value: OYNA_SOYA, configurable: true }); oyna.push(o); } else qattiq.push(o); });      // soyaMat sanalmaydigan: Object3D.clone() userData ni JSON orqali ko'chiradi, material u yerda buziladi. Nusxada o.material.soyaMat bor
    return { kalit, qattiq, oyna, uChiroq, uTormoz, uOdam, olcham, aks };
  }
  const qaytar = { kalit, M, qoy, uChiroq, uTormoz, uOdam, olcham, aks };
  if (!rang) tayyor.set(kalit, qaytar); return qaytar;
}

// Nom yozuvi (faqat ko'cha sahifasi uchun; o'yin o'zinikini yozadi). Och kuzovda to'q, to'q kuzovda och harf
function nomYoz(o, matn, och) {
  o.geometry.computeBoundingBox(); const q = o.geometry.boundingBox, nis = Math.max(q.max.x - q.min.x, q.max.z - q.min.z) / (q.max.y - q.min.y || 1), H = 128, W = Math.round(H * nis), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  let px = H * 0.8; const sh = () => { x.font = `700 ${px}px "Segoe UI", system-ui, sans-serif`; }; sh(); const en = x.measureText(matn).width; if (en > W * 0.94) { px *= W * 0.94 / en; sh(); } const u = x.measureText(matn); x.textAlign = 'center'; x.fillStyle = och ? '#d6d8da' : '#1e2125'; x.fillText(matn, W / 2, H / 2 + (u.actualBoundingBoxAscent - u.actualBoundingBoxDescent) / 2);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return ulash(new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.3, metalness: och ? 0.7 : 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'nom');
}

export async function mashinaQur({ T, kalit = 'nexia1', rang = null, manzil = '../oyin/mashinalar/' + (MASH[kalit] || MASH.nexia1).fayl }) {
  const X = MASH[kalit]; if (!X) throw new Error(`Mashina yo'q: ${kalit}`);
  const L = new GLTFLoader(), [a, tag] = await Promise.all([L.loadAsync(manzil), X.tag ? L.loadAsync(manzil.replace(/[^/]+$/, X.tag)) : null]), g = a.scene, Y = boyoqYasa({ T, kalit, rang }), { M } = Y; if (tag) (g.getObjectByName('kuzov') || g).add(tag.scene);
  const { qattiq, oyna } = Y.qoy(g), yozuv = [];
  g.traverse(o => { if (!o.isMesh) return; if (o.name.startsWith('dekal_nom')) { o.material = nomYoz(o, X.nom, X.och); yozuv.push(o.material); } if (o.name.startsWith('dekal_')) o.visible = NOM.korinsin; });
  if (kalit === 'nexia1') {      // glushitel uchi: modeldagi trubacha o'rniga ichi bo'sh metall truba (orqadan ko'rinib tursin)
    g.traverse(o => { if (!o.isMesh || !/yuz_orqa/.test(o.name) || o.material !== M.qora) return; const p = (o.geometry = o.geometry.clone()).attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0.33 && p.getX(i) < 0.39 && p.getY(i) > 0.385 && p.getY(i) < 0.452 && p.getZ(i) < -2.05) p.setXYZ(i, 0.36, 0.42, -2.0); });
    const t = new THREE.LatheGeometry([[0.0235, 0.42], [0.0235, 0.004], [0.0225, 0], [0.0195, 0], [0.0190, 0.004], [0.0190, 0.09], [0, 0.09]].map(q => new THREE.Vector2(...q)), 20); t.rotateX(Math.PI / 2); t.rotateX(-0.03); t.translate(0.36, 0.408, -2.395); const o = new THREE.Mesh(t, M.truba); o.name = 'truba'; g.add(o); qattiq.push(o);
  }
  g.rotation.order = 'YXZ';
  return { ...Y, guruh: g, qattiq, oyna, aks(t, k = 1) { Y.aks(t, k); for (const m of yozuv) { m.envMap = t; m.envMapIntensity = k; m.needsUpdate = true; } } };
}
