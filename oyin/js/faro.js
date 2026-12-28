// Oldingi chiroq: qorong'ida mashina oldidagi yo'lni yoritadi. chiroq.js chaqiradi: const f = faroQur(oyin); f.kadr().
// Yangi ko'chada nurni shaharning o'zi chizadi (samarqand/js/kocha/osmon.js, FARO): kuchi kun vaqtidan keladi, bu yerdan faqat chiroqning joyi va yo'nalishi beriladi.
// Eski ko'chada (&kocha=0) nur three ning umumiy shader bo'lagiga (lights_fragment_end) qo'shiladi, shuning uchun hamma yuzaga tushadi: asfalt, chiziq, devor, daraxt, boshqa mashina. Kuchi T bilan yo'lda ham o'zgaradi,
// shuning uchun bo'lak kunduzi ham shaderda turadi, lekin kuchi 0 bo'lsa bitta solishtirishdan boshqa hech narsa hisoblanmaydi. Chaqirilishi renderer.compile dan oldin bo'lishi shart.
// SpotLight emas: u dumaloq dog' beradi, chegarasi yo'q va hamma shaderni qimmatlashtiradi. Bu yerda yaqin chiroqning o'z shakli: tepasi kesilgan ikki qatlam. Dasta kuzov
// bilan birga egiladi: tormozda mashinaga yaqinlashadi, gazda uzoqqa ketadi. Kamera orqada: mashina oldidagi 3-10 m ni kuzov yopadi, shuning uchun kengi yonlarga, uzog'i 12 m dan nariga.
import * as THREE from 'three';

export const FARO = {      // eski ko'cha uchun
  qorongi: 0.2,                      // tun (0..1) shundan katta bo'lsa yonadi: taxminan 18:00 dan 6:00 gacha
  kuch: 26, rang: [1.0, 0.85, 0.62], // galogen: sarg'ish
  // har qatlam: ulush; ochiladi: m, shu oraliqda paydo bo'ladi; sonadi: m, shu masofada 2,7 marta kamayadi; eni: [yarim eni, har metrda qo'shilishi]
  keng: { ulush: 0.55, ochiladi: [0.15, 3], sonadi: 13, eni: [1.9, 0.55] },
  uzoq: { ulush: 1.0, ochiladi: [3, 14], sonadi: 40, eni: [1.0, 0.15] },
  chegara: 140,                      // m: bundan narida hisoblanmaydi
  kesim: [0.03, -0.022],             // dastaning tepasi (balandlik / masofa): birinchisidan tepada deyarli qorong'i, ikkinchisidan pastda to'liq
  tepasi: 0.06,                      // kesimdan tepaga tushadigan ulush: devor va daraxt sal ko'rinsin
};
const s4 = v => v.toFixed(4);
function kod() {
  const q = (n, w) => { const L = FARO[n]; return `${s4(L.ulush)} * ${w} * smoothstep(${s4(L.ochiladi[0])}, ${s4(L.ochiladi[1])}, fz) * exp(-max(fz, 0.0) / ${s4(L.sonadi)})`; }, en = L => `(${s4(L.eni[0])} + ${s4(L.eni[1])} * max(fz, 0.0))`;
  return `
  if (uFaro[0].w > 0.0) {
    vec3 fNuqta = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition, fq = fNuqta - uFaro[0].xyz; float fz = dot(fq, uFaro[1].xyz);
    if (fz > ${s4(FARO.keng.ochiladi[0])} && fz < ${s4(FARO.chegara)}) {
      float fx = dot(fq, cross(uFaro[2].xyz, uFaro[1].xyz)), fk = fx / ${en(FARO.keng)}, fa = (fx - uFaro[1].w) / ${en(FARO.uzoq)}, fb = (fx + uFaro[1].w) / ${en(FARO.uzoq)};
      float fe = ${q('keng', 'exp(-fk * fk)')} + ${q('uzoq', '0.5 * (exp(-fa * fa) + exp(-fb * fb))')};
      fe *= mix(${s4(FARO.tepasi)}, 1.0, 1.0 - smoothstep(${s4(FARO.kesim[1])}, ${s4(FARO.kesim[0])}, dot(fq, uFaro[2].xyz) / max(fz, 1.0)));
      vec3 fl = normalize(uFaro[0].xyz + uFaro[2].xyz * 1.6 - uFaro[1].xyz - fNuqta);
      reflectedLight.directDiffuse += uFaro[0].w * fe * (0.25 + 0.75 * max(dot(inverseTransformDirection(normal, viewMatrix), fl), 0.0)) * vec3(${FARO.rang.map(s4).join(', ')}) * BRDF_Lambert(material.diffuseColor);
    }
  }`;
}

// Boshlanish ekrani (mashina tanlash), yangi ko'cha, shom va tun: qatordagi mashinalarga kamera tomondan maydon chirog'i tushadi. Yangi shader yo'q: ekran turganda o'yinchining farasi (uFaro) shu chiroqqa beriladi.
// zich: masofa shuncha barobar «uzaytiriladi» (yo'nalish vektorining uzunligi), shuning uchun nur 150 / zich metrdan narida aynan nol: Registon va osmon o'zgarmaydi. en: tepaga vektorning uzunligi, kichigi dastani kengaytiradi va chetini yumshatadi
export const EKRAN = { yoq: true, kuch: { shom: 50, tun: 52 }, zich: 6, en: 0.23, yarim: 4, joy: [1.6, 1.9, -0.6], egish: 0.24, yonish: 0.5 };      // kuch: ekrandagi yorqinlikda; joy: kameradan o'ngga, tepaga, oldinga, m; egish: pastga qarashi (tangens); yonish: s
function ekranQur(oyin, F) {
  const { scene, camera, shahar } = oyin, U = shahar.kocha.U, V = shahar.kocha.vaqt, E = new Float32Array(12), asl = new Float32Array(12), d = new THREE.Vector3(), o = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3(); let k = 0, fk = 0, vaqt = 0, almashdi = false;
  function kadr() {
    const n = performance.now(), dt = Math.min(0.1, vaqt ? (n - vaqt) / 1000 : 0), ekranda = EKRAN.yoq && document.body.classList.contains('tanlash'); vaqt = n;
    if (ekranda) { fk = Math.max(0, fk - dt / 0.25); if (fk === 0) k = Math.min(1, k + dt / EKRAN.yonish); } else { k = Math.max(0, k - dt / EKRAN.yonish); if (k === 0) fk = Math.min(1, fk + dt / 0.4); }
    if (!ekranda) return;      // so'nayotganda joyida qoladi: kamera uchib ketsa ham
    camera.getWorldDirection(d); d.y = 0; d.normalize(); o.set(-d.z, 0, d.x); const J = EKRAN.joy; p.copy(camera.position).addScaledVector(o, J[0]).addScaledVector(d, J[2]); p.y += J[1]; d.y = -EKRAN.egish; d.normalize(); t.crossVectors(o, d).normalize();
    E.set([p.x, p.y, p.z, 0, d.x * EKRAN.zich, d.y * EKRAN.zich, d.z * EKRAN.zich, EKRAN.yarim, t.x * EKRAN.en, t.y * EKRAN.en, t.z * EKRAN.en, 0]);
  }
  // F[3] (faraning kuchi) kun vaqtiniki, uni shahar yozadi. Asosiy rasm chizilayotgandagina almashtiriladi, keyin qaytariladi: aks xaritalariga tushmaydi
  const oldin = scene.onBeforeRender, keyin = scene.onAfterRender, s = v => v * v * (3 - 2 * v);
  scene.onBeforeRender = function (r, sh, kam, ...q) {
    if (kam === camera && F[3] > 0 && fk < 1) { almashdi = true; asl.set(F); if (k > 0) { const b = Math.min(1, F[3] * U.uEksp.value / 22), h = V.nom(); F.set(E); F[3] = s(k) * b * (EKRAN.kuch[h] || EKRAN.kuch.tun) / U.uEksp.value; } else F[3] = asl[3] * fk; }
    oldin.call(this, r, sh, kam, ...q); };
  scene.onAfterRender = function (r, sh, kam, ...q) { if (almashdi && kam === camera) { F.set(asl); almashdi = false; } keyin.call(this, r, sh, kam, ...q); };
  return { kadr, holat: () => ({ ekran: +k.toFixed(2), fara: +fk.toFixed(2) }) };
}

export function faroQur(oyin) {
  const { mashina, shahar, scene } = oyin; if (!shahar) return null;
  let F, kuchOl, ekran = null;
  if (shahar.kocha) { const u = shahar.kocha.U.uFaro; if (!u) return null; F = u.value; kuchOl = () => F[3]; if (shahar.kocha.vaqt) ekran = ekranQur(oyin, F); }
  else {
    const tun = shahar.env && shahar.env.U && shahar.env.U.night; if (!tun) return null;
    // Umumiy qiymat: Float32Array ni three har materialga nusxalamaydi, havolasini beradi. [0]: joyi va kuchi, [1]: oldinga va chiroqlar orasining yarmi, [2]: tepaga
    F = new Float32Array(12); const C = THREE.ShaderChunk; kuchOl = () => tun.value > FARO.qorongi ? FARO.kuch : 0;
    if (!C.lights_pars_begin.includes('uFaro')) { C.lights_pars_begin += '\nuniform vec4 uFaro[3];\n'; C.lights_fragment_end += kod(); }
    for (const n of ['standard', 'physical', 'phong', 'lambert', 'toon']) if (THREE.ShaderLib[n]) THREE.ShaderLib[n].uniforms.uFaro = { value: F };
    // Shader hamma sahnaga umumiy (effekt.js ning muhit o'lchaydigan kichik sahnasiga ham): nur faqat o'yin sahnasi chizilayotganda yonadi
    const oldin = scene.onBeforeRender, keyin = scene.onAfterRender;
    scene.onBeforeRender = function (...a) { F[3] = kuchOl(); oldin.apply(this, a); }; scene.onAfterRender = function (...a) { F[3] = 0; keyin.apply(this, a); };
  }
  const P = new THREE.Vector3(), E = mashina.kuzov.matrixWorld.elements;
  function kadr() {
    if (ekran) ekran.kadr(); const S = mashina.S; mashina.kuzov.updateWorldMatrix(true, false);
    P.set(0, S.klirens + (S.balandlik - S.klirens) * 0.33, S.uzunlik / 2 - 0.1).applyMatrix4(mashina.kuzov.matrixWorld);
    F[0] = P.x; F[1] = P.y; F[2] = P.z; F[4] = E[8]; F[5] = E[9]; F[6] = E[10]; F[7] = S.en * 0.36; F[8] = E[4]; F[9] = E[5]; F[10] = E[6];
  }
  kadr();
  return { kadr, F, ekran, kuch: () => kuchOl() };
}
