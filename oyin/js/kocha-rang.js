// Yangi ko'cha ko'rinishida (samarqand/js/kocha/) o'yinning o'z narsalari: rangi, nuri, tutuni, izi va joyi.
// (Qattiq narsalar, ya'ni devor va turgan mashinalar kocha.js da.) shahar.kocha bo'lmasa kochaOl(shahar) null qaytaradi va hamma modul eski yo'lidan ketadi: eski sahifa o'zgarmaydi.

// Yangi ko'rinishda rasm avval HDR nishonga chiziladi: material rangini x * uEksp / (1 + uSiq * max(x)) qilib yozadi, tasvir.js uni ochib, kontrast, to'yinganlik va ACES dan o'tkazadi.
// - Yorug'lik oladigan material, chuqurlik va soya bosqichlari: hammasini kocha/oyin.js o'zi topib ulaydi (narsalar(), materialUla()). Qimirlagan narsaning soyasini ham o'zi yangilaydi.
// - Yorug'lik olmaydigani (darvoza, vaqt yozuvi, avariya chirog'i): oyin.js rangini taxminiy songa ko'paytiradi. Bu yerda zanjirning teskarisidan o'tkaziladi, ekranda eski sahifadagi rangi chiqadi;
//   nur qo'shadigani esa atrofini oppoq qilib yubormaydi (qoshiladi).
// - O'z nuri bor material (qaytargich taxta): nuri eski sahifaning birligida yozilgan, yangi ekspozitsiyaga keltiriladi. Mashina chiroqlariga tegilmaydi: mashina-boyoq.js o'zi bo'ladi.
import * as THREE from 'three';
import { heightAt } from '../../samarqand/js/terrain.js';

export const KOCHA = {
  eksp: 0.98,          // eski sahifaning ekspozitsiyasi (samarqand/js/sky.js, 15:00): belgilar o'sha yorqinlikda ko'rinsin
  iz: 0.006,           // m: shina izi yo'l yuzasidan shuncha baland
  izKuch: [1.6, 0.35], // shina izi: eski sahifadagi qoralikning darajasi; quyoshdagi asfaltning yorqinligi (iz siqilgan rangni ko'paytiradi, shu son bilan to'g'rilanadi)
  tutunZich: 0.7,      // tutun va changning quyuqligiga ko'paytma: bu yerda ranglar boshqacha qo'shiladi, och narsa eski sahifadagidan quyuqroq ko'rinadi
  uchqun: 9,           // uchqunning yorqinligi (oq qog'ozga nisbatan): atrofida nuri ham chiqadi
  barg: 0x6f8c3a, bargOlcham: 0.4, bargSoni: 1.8,      // daraxtdan tushgan barg: rangi (yangi daraxtlarda nusxa rangi yo'q); o'lchami va soni eski sahifadagiga nisbatan (u yerda 26-46 sm, haqiqiy barglar yonida yirik ko'rinadi)
  tekshir: 30,         // kadr: yangi qo'shilgan narsa shuncha kadrda bir marta qidiriladi (birinchi shuncha kadrda har safar)
};
// Aslida buyum bo'lgan, lekin yorug'liksiz yozilgan materiallar (nomi bilan): yorug'lik va soya oladigan nusxasi qo'yiladi. Qaytargich taxta soyada ham o'qilsin: ozgina o'z nuri bor (yol_tosigi kabi)
const YUZAGA = { strelka_taxta: { roughness: 0.5, nur: 0.1 } };

// ---------- rang zanjirining teskarisi (tasvir.js, pRang) ----------
const teskari = (a, b, c, d, e, f, g, h, i) => { const D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g); return [e * i - f * h, f * g - d * i, d * h - e * g, c * h - b * i, a * i - c * g, b * g - a * h, b * f - c * e, c * d - a * f, a * e - b * d].map(v => (v / D).toFixed(8)).join(', '); };      // kirishi qator bo'yicha, chiqishi GLSL tartibida (ustun bo'yicha)
const K1 = teskari(0.59719, 0.35458, 0.04823, 0.07600, 0.90834, 0.01566, 0.02840, 0.13383, 0.83777), K2 = teskari(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602);
export const RANG_GLSL = `
uniform vec4 uKo; uniform vec3 uKoIs, uKoSoya; uniform float uKoE, uKoS;         // uKo: kontrast, to'yinganlik, eski sahifaning ekspozitsiyasi / 0,6, asosiy rasmning ekspozitsiyasi. uKoE, uKoS: uEksp va uSiq ning o'zi (oyin.js shu ikki nomni o'zi ham e'lon qiladi)
vec3 koYoz(vec3 c) { return c / (1.0 + uKoS * max(max(c.r, c.g), c.b)); }
vec3 koOld(vec3 v) {                                                             // v: ACES oldidagi rang
  v = pow(max(v, vec3(0.0)) / 0.18, vec3(1.0 / uKo.x)) * 0.18; float y = dot(v, vec3(0.2126, 0.7152, 0.0722));
  return koYoz(max(vec3(0.0), y + (v - y) / uKo.y) / (uKoIs * mix(uKoSoya, vec3(1.0), smoothstep(0.0, 0.42, y))) * uKoE / uKo.w);
}
vec3 koEski(vec3 c) { return koOld(c * uKo.z); }                                 // c: eski sahifada ACES ga kirgan rang
vec3 koChiziq(vec3 d) {                                                          // d: ekranda ko'rinishi kerak bo'lgan rang, chiziqli
  vec3 r = clamp(mat3(${K2}) * d, 0.0, 0.97), a = 1.0 - 0.983729 * r, b = 0.0245786 - 0.4329510 * r;
  return koOld(mat3(${K1}) * ((sqrt(b * b + 4.0 * a * (0.000090537 + 0.238081 * r)) - b) / (2.0 * a)));
}
vec3 koSrgb(vec3 s) { return koChiziq(mix(s / 12.92, pow((max(s, vec3(0.0)) + 0.055) / 1.055, vec3(2.4)), step(0.04045, s))); }      // s: ekrandagi sRGB qiymati
`;
// w ga quyosh tushyaptimi (0..1): yaqin soya xaritasidan r metr doirada 7 namuna, undan narida o'rta xaritadan bitta. Bulutchaning o'rtasi beriladi: butun bulutcha bir xil yorug', ichida barg soyasining chekkasi ko'rinmaydi.
// Faqat bo'yoq (fragment) shaderida: nuqta (vertex) shaderida soya xaritasini o'qish Windows videokarta dasturiga o'girilmaydi va WebGL yiqiladi
export const SOYA_GLSL = `
uniform highp sampler2DShadow tSoyaYc, tSoyaOc; uniform mat4 uSoyaY, uSoyaO; uniform vec4 uSoyaYp, uSoyaOp;
float koQuyosh(vec3 w, float r) {
  vec3 p = (uSoyaY * vec4(w, 1.0)).xyz * 0.5 + 0.5; vec2 c = abs(p.xy - 0.5); if (max(c.x, c.y) < 0.47) {
    float s = 0.0; for (int i = 0; i < 7; i++) { float f = float(i); s += textureLod(tSoyaYc, vec3(p.xy + vec2(cos(f * 2.39996), sin(f * 2.39996)) * sqrt((f + 0.5) / 7.0) * r * uSoyaYp.xy, min(p.z, 1.0) - uSoyaYp.w), 0.0); }
    return s / 7.0; }
  p = (uSoyaO * vec4(w, 1.0)).xyz * 0.5 + 0.5; c = abs(p.xy - 0.5); return max(c.x, c.y) < 0.49 ? textureLod(tSoyaOc, vec3(p.xy, min(p.z, 1.0) - uSoyaOp.w), 0.0) : 0.6;
}
`;

const bor = new WeakMap(); let joriy = null;
export const kochaJoriy = () => joriy;      // shahar obyekti berilmaydigan modullar uchun (kamera): yangi ko'cha ochiq bo'lmasa null
// Yangi ko'cha ochiq bo'lsa moslagich, aks holda null. Birinchi marta poyga.js chaqiradi: sahnada shu paytgacha faqat shaharniki turadi, keyin qo'shilgani o'yinniki
export function kochaOl(shahar) {
  if (!shahar || !shahar.kocha) return null;
  if (!bor.has(shahar)) bor.set(shahar, yasa(shahar));
  return bor.get(shahar);
}

function yasa(shahar) {
  const S = shahar.kocha, { scene } = shahar, U = S.U, shaharniki = new Set(scene.children), korilgan = new WeakSet(), nusxa = new Map(), nurli = []; let nurK = 0;
  const KU = { uKo: { value: new THREE.Vector4(1, 1, KOCHA.eksp / 0.6, 1) }, uKoIs: { value: new THREE.Vector3(1, 1, 1) }, uKoSoya: { value: new THREE.Vector3(1, 1, 1) }, uKoE: U.uEksp, uKoS: U.uSiq };
  const SU = Object.fromEntries(['tSoyaYc', 'tSoyaOc', 'uSoyaY', 'uSoyaO', 'uSoyaYp', 'uSoyaOp'].map(k => [k, U[k]]));
  // Zanjirning sonlari kun vaqti bilan o'zgaradi: har kadrda qaraladi
  function sonlar() {
    const Z = S.SOZ, k = KU.uKo.value; k.set(Z.kontrast, Z.toyinganlik, KOCHA.eksp / 0.6, U.uEksp.value); KU.uKoIs.value.fromArray(Z.isitish); KU.uKoSoya.value.fromArray(Z.soyaRang);
    if (nurK !== k.z / k.w) { nurK = k.z / k.w; for (const q of nurli) q.m.emissiveIntensity = q.asl * nurK; }
  }

  // Yorug'lik qo'shadigan narsa (nur, uchqun): siqilgan rangga to'g'ridan-to'g'ri qo'shilsa 1 dan oshib, atrofi bilan oppoq bo'lib ketadi. Qolgan joyining ulushicha qo'shiladi. Shader rangni o'zi alfaga ko'paytiradi
  const qoshiladi = m => { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneMinusDstColorFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; return m; };
  function material(m) {
    if (korilgan.has(m)) return; korilgan.add(m);
    if (m.isMeshStandardMaterial) { if (!m.mashinaniki && m.emissive && (m.emissive.getHex() || /^chiroq_/.test(m.name))) { nurli.push({ m, asl: m.emissiveIntensity }); m.emissiveIntensity *= nurK; } return; }
    if (m.colorWrite === false || !(m.isMeshBasicMaterial || m.isSpriteMaterial || m.isLineBasicMaterial || m.isPointsMaterial)) return;
    const qosh = m.blending === THREE.AdditiveBlending, xom = m.toneMapped === false, kod = `gl_FragColor.rgb = ${xom ? 'koChiziq' : 'koEski'}(gl_FragColor.rgb);${qosh ? ' gl_FragColor.rgb *= gl_FragColor.a;' : ''}`, kalit = 'kocha|' + (qosh ? 'q' : '') + (xom ? 'c' : 'e');
    if (qosh) qoshiladi(m); m.fog = false;
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, KU); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + RANG_GLSL).replace('#include <tonemapping_fragment>', kod); };
    m.customProgramCacheKey = () => kalit; m.needsUpdate = true;
  }
  function yuzaga(m) {
    if (!nusxa.has(m)) { const Z = YUZAGA[m.name], y = new THREE.MeshStandardMaterial({ map: m.map, color: m.color, side: m.side, metalness: 0, roughness: Z.roughness }); y.name = m.name; if (Z.nur) { y.emissive.set(0xffffff); y.emissiveMap = m.map; y.emissiveIntensity = Z.nur; } nusxa.set(m, shahar.env.reg(y) || y); }
    return nusxa.get(m);
  }
  const qarab = o => { const m = o.material; if (!m) return; if (Array.isArray(m)) m.forEach(material); else { if (YUZAGA[m.name] && !m.isMeshStandardMaterial) o.material = yuzaga(m); material(o.material); } };
  const ildizlar = () => scene.children.filter(o => !shaharniki.has(o)), korilganG = new WeakSet();      // ildizlar: o'yin qo'shgan narsalar
  // Yuradigan odam: soyasi turg'un xaritaga tushsa, har qadamida ikki katta xarita qaytadan chizilardi
  const odammi = g => { if (korilganG.has(g)) return; let suyakli = false; g.traverse(o => { suyakli = suyakli || o.isSkinnedMesh; }); if (suyakli) { korilganG.add(g); S.qosh(g, { qattiq: true, soya: 'jonli' }); } };

  // ---------- har kadrda, shahar chizilishidan oldin ----------
  let n = 0, soni = -1; const asl = shahar.kadrOldi;
  shahar.kadrOldi = dt => {
    sonlar(); if (n++ < KOCHA.tekshir || n % KOCHA.tekshir === 0 || scene.children.length !== soni) { soni = scene.children.length; for (const g of ildizlar()) { g.traverse(qarab); odammi(g); } }
    return asl.call(shahar, dt);
  };
  sonlar();

  // ---------- joylar ----------
  const sirt = (x, y) => S.balandlik(x, y);      // chizilgan yuzaning balandligi, m
  // Darvoza ustunlari o'qdan necha metrda turadi: devor bilan yo'l orasida, devor ichida emas. d: darvoza ({ x, y, tx, ty }), chet: eski joyi
  function darvoza(d, chet) {
    const q = S.yol.yaqin(d.x, d.y); if (!q) return { chap: chet, ong: chet };
    const j = S.yol.joy(q.s), bir = Math.cos(j.yon) * d.tx + Math.sin(j.yon) * d.ty > 0, f = (devor, t) => Math.max(1.5, Math.min(chet, devor - t - 0.5)), a = f(q.chap, q.t), b = f(q.ong, -q.t);
    return bir ? { chap: a, ong: b } : { chap: b, ong: a };
  }
  // (x, y) ga tanasi tegib turgan daraxt: x, y, h: tojining markazi, rx, ry: tojning yarim eni va yarim bo'yi. Ustun bo'lsa null
  function daraxt(x, y) {
    let eng = 0.8, top = null; for (const d of S.daraxtlar) { const m = Math.hypot(d[0] - x, d[1] - y) - d[2]; if (m < eng) { eng = m; top = d; } }
    return top && { x: top[0], y: top[1], h: heightAt(top[0], top[1]) + top[3], rx: top[4], ry: top[5] };
  }
  // Modelga yangi bo'yoq (mashina-boyoq.js). Bo'lmasa modelning o'z materiallari qoladi
  const boya = (kalit, ildiz) => { try { return S.boyoq(kalit, ildiz); } catch (x) { console.warn(`Yangi bo'yoq qo'yilmadi: ${kalit}`, x); return null; } };
  // Modelning nusxasi (Object3D.clone): oynaning soya materiali userData bilan ko'chmaydi, qaytadan qo'yiladi (aks holda oyna soyada umuman ko'rinmaydi)
  const nusxada = g => g.traverse(o => { const s = o.material && o.material.soyaMat; if (s) Object.defineProperty(o.userData, 'soyaMat', { value: s, configurable: true }); });
  // Mashina tagidagi qorong'i joyning o'lchami (oyin.js, mashQoy: mashina.olchamKocha)
  const olcham = kalit => { try { const O = S.boyoqMod && S.boyoqMod.boyoqYasa({ T: S.T, kalit }), o = O && O.olcham; return o ? { osti: o.osti.toArray ? o.osti.toArray() : [...o.osti], siljish: o.siljish || 0 } : null; } catch (x) { return null; } };
  // (x, y) tepasidagi daraxt shoxlarining pastki cheti yerdan necha metrda (tojdan z metr chetda ham); tepasida shox bo'lmasa Infinity. Kamera shundan pastda yuradi
  function tojPasti(x, y, z = 0) {
    let eng = Infinity; const k = S.KATAK, r = 5;
    for (let i = Math.floor((x - r) / k); i <= Math.floor((x + r) / k); i++) for (let j = Math.floor((y - r) / k); j <= Math.floor((y + r) / k); j++) {
      const c = S.kataklar.get(i + '|' + j); if (!c) continue;
      for (const d of c.daraxtlar) { const q = Math.hypot(d[0] - x, d[1] - y) / (d[4] + z); if (q < 1) eng = Math.min(eng, d[3] - (d[5] + z) * Math.sqrt(1 - q * q)); }
    }
    return eng;
  }
  return joriy = { S, U, KU, SU, sirt, tojPasti, qoshiladi, ildizlar, darvoza, daraxt, boya, nusxada, olcham, holat: () => ({ kadr: n, ildiz: ildizlar().map(o => o.name || o.type), nurli: nurli.map(q => [q.m.name, q.asl]), uKo: KU.uKo.value.toArray(), nurK }) };
}
