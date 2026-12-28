// Virtual Samarqand: shina izi, tutun, chang va egzoz. Rasm fayli yo'q: bulutcha kanvasda chiziladi.
// main.js shu modulni yuklaydi va ula(oyin) ni chaqiradi; ula() { kadr(dt), qadam(dt) } qaytaradi.
// - Iz: g'ildirak yo'l qoplamasida sirpanganda (joyida aylanish, qulflangan tormoz, yonga surilish) tegib turgan joyidan qora tasma.
//   Bitta umumiy geometriya, halqa tartibida: yangisi eng eskisining o'rniga yoziladi, eskirgani oldindan asta o'chadi.
// - Tutun: sirpanayotgan g'ildirak ostidan bulutchalar. Qoplamadan tashqarida iz o'rniga chang ko'tariladi.
// - Egzoz: motor o't olganda («otOldi») bir tutam tutun.
// - Uch pedal belgisi (stsepleniye, tormoz, gaz): faqat mashina turganda, bosilgani pastga tushadi.
// Holat mashina.h dan o'qiladi: sirpanish {old, orqa}, yonSirpanish, tormozPedal, uzatma. Ular bo'lmasa, yon sirpanish yon tezlikdan olinadi.
// Hisob fizika qadamida (qadam), videokartaga yuborish kadrda (kadr): shuning uchun natija kadr tezligiga bog'liq emas.
// iz shina chegarasidan o'tgandagina chiqadi va o'z kuchini ko'rsatadi: sal o'tganda och va ingichka (shina cheti), qattiq sirpanganda to'q va keng. Har
// g'ildirakniki alohida: birlashgan sirpanishidan (yonga h.sirp, bo'ylama g'ildirak tezligidan; 1 = cho'qqi, formulasi mashina.js dagi yonKuch niki) va h.yuk dan. Tutun ham shu
// kuchdan. Urilishda kamera bu yerda siltanmaydi: kamera.js qiladi. Iz yuzani qoraytiradi (o'z rangi yo'q), bulutchaning yorug'ligi sahnadan o'lchanadi: kechqurun ham joyiga yarashadi.
// Mashina ag'anayotganda shina yerni qo'yib yuborgan sari iz va tutun so'nadi (xavf.js, yerda), yonboshida sirpanganda kuzov temiridan uchqun chiqadi.
import * as THREE from 'three';
import { heightAt } from '../../samarqand/js/terrain.js';
import { xavf } from './xavf.js';
import { chiroqQur } from './chiroq.js';
import { kochaOl, KOCHA, SOYA_GLSL } from './kocha-rang.js';

export const NUSXA = 'O-058';

// Sozlanadigan sonlar (jonli: __oyin.sozlama.EFFEKT orqali ham o'zgartirsa bo'ladi; "bolak" va "zarra" faqat sahifa ochilganda o'qiladi).
export const EFFEKT = {
  iz: {
    bolak: 3000,          // ko'pi bilan shuncha bo'lak turadi (to'lgach eng eskisi o'chadi)
    uzunlik: 0.24,        // m: bitta bo'lakning uzunligi (3000 bo'lak ≈ 720 m bitta g'ildirak izi)
    sirp: [1.02, 2.6],    // birlashgan sirpanish (1 = shina eng kuchli tutadigan joyi): shu oraliqda iz ochdan to'qqa o'tadi, undan kamida iz yo'q
    yuk: 0.6,             // g'ildirakdagi yukning shu darajasi: burilishda bosilgan tashqi g'ildirak to'qroq, yengillagani ochroq chizadi
    toq: [0.1, 0.7],      // izning to'qligi: [endi boshlanganda, to'liq sirpanishda]
    tezlik: [1.5, 6], sekin: 0.4,      // m/s: shina yerda sekin sirpansa (shahar tezligidagi burilish: 2-3 m/s) iz shu ulushgacha och qoladi, shunchada to'liq. Qulflangan g'ildirakka tegishli emas
    eni: [0.7, 1.4],      // shina eniga ko'paytma: [och iz, to'q iz] (to'lig'i haqiqiysidan kengroq: kameradan ko'rinsin)
    balandlik: 0.149,     // m: yerdan (yo'l qoplamasi 0,14 m da chiziladi)
    sonish: 0.12,         // halqaning eng eski shuncha ulushi asta o'chadi
    qora: 0.62,           // eng to'q iz tagidagi yuzani shuncha ulushga qoraytiradi (o'z rangi yo'q: qorong'ida ham yuzadan och bo'lib qolmaydi)
    sakrash: 2.5,         // m: bitta qadamda bundan uzoqqa siljigan bo'lsa (qaytish), iz ulanmaydi
  },
  tutun: {
    zarra: 250,           // ko'pi bilan shuncha bulutcha (tutun, chang va egzoz birga)
    // Tutun sirpanish quvvatidan (sirpanish tezligi × yuk) va eng oxirida chiqadi: avval chiyillash, keyin iz, keyin tutun. Shahar tezligidagi oddiy burilishda (2-4 m/s) umuman yo'q.
    sirpanish: [4.5, 11], // m/s: shina yerda shundan tez sirpansa tutun boshlanadi, shunchada to'liq (bosilgan g'ildirakda ko'proq, yengillaganida kamroq)
    qizish: [0.22, 0.14], // s: shina shuncha vaqtda qizib tutaydi, sirpanish tugagach shuncha vaqtda tinadi
    changda: 0.22,        // qoplamadan tashqarida sirpanish (0..1) shundan oshsa chang ko'tariladi
    tezlik: 70,           // to'liq sirpanishda bitta g'ildirakdan sekundiga shuncha bulutcha
    jami: 165,            // hamma g'ildirak birga sekundiga ko'pi bilan
    qulfda: 0.45,         // qulflangan tormozda tutun shuncha ulushga kam
    umr: [0.95, 1.6],     // s
    olcham: [0.36, 2.1],  // m: chiqqan paytdagi va oxiridagi eni
    yassi: 0.55,          // bo'yi / eni: tutun yer bo'ylab yoyiladi, bamperdan baland ko'tarilmaydi (raqam va chiroqlar ochiq qolsin)
    zichlik: 0.66,        // bitta bulutchaning eng katta quyuqligi
    otilish: 2.2,         // m/s: joyida aylanayotgan g'ildirak tutunni orqaga shuncha tez otadi
    kotarilish: [0.02, 0.3],    // m/s
    chetdan: [0.1, 0.24], // m: g'ildirak o'rtasidan shuncha tashqarida chiqadi
    yonga: [0.5, 3.1],    // m/s: tashqariga, ikki yonga (mashina o'rtasi ochiq qoladi)
    yoyilish: 1.1,        // m/s: yonga surilishda va tormozda ikki tomonga
    ergashish: 0.22,      // mashina tezligining shuncha ulushi bilan ketadi
    ishqalanish: 1.7,     // 1/s: havoda sekinlashishi
    rang: [0.86, 0.86, 0.88],
  },
  chang: { tezlik: 34, umr: [0.7, 1.2], olcham: [0.35, 1.6], zichlik: 0.5, rang: [0.56, 0.45, 0.31] },
  egzoz: { soni: 16, vaqt: 0.45, umr: [0.8, 1.4], olcham: [0.1, 0.75], zichlik: 0.34, rang: [0.6, 0.63, 0.68], yon: -0.3, balandlik: 0.3, tezlik: 1.7 },   // yon: mashina eni ulushi (manfiy: o'ngda). Quvur joyi taxmin
  suv: { umr: [0.6, 1.05], olcham: [0.13, 0.4], zichlik: 0.72, rang: [0.74, 0.88, 0.94], ogirlik: 9.8, xilma: [0.35, 2.4] },       // ariqdan sachragan tomchilar (suv.js chaqiradi)
  // Urilish: daraxtdan barg tushadi va toji silkinadi, devor va ustundan chang chiqadi, kamera bir siltanadi. Juft sonlar: [sekin urilganda, toliqKuch da]
  urilish: {
    toliqKuch: 14,        // m/s (≈50 km/soat): shu kuchda hammasi eng kuchli
    barg: { soni: [15, 40], joy: 90, vaqt: [1.4, 2.4], olcham: [0.26, 0.46], balandlik: [1.6, 4.6], sochilish: [0.4, 1.8], tebranish: 0.35, yotadi: 0.8, yaqin: [1.5, 5], rang: 0xb4c455, och: [0.15, 0.6] },      // joy: bir vaqtda ko'pi bilan; vaqt: yerga yetguncha (s); balandlik: qayerdan tushadi (m); yotadi: yerda so'nguncha (s); yaqin: kameraga bundan yaqini (m) chizilmaydi, ikkinchisidan narida to'liq (842x889 da kamera oldidan o'tgan bitta barg 726 pikselgacha chiqqan, endi ko'pi bilan 103); och: toj rangiga shuncha och rang qo'shiladi (soyada ham ko'rinsin)
    silkinish: { burchak: [0.03, 0.1], tezlik: 2.6, sonish: 0.32, davom: 1.2 },      // toj: og'ish (rad), tebranish (marta/s), so'nish va davomi (s)
    siltanish: { chegara: 5, davom: 0, oldinga: [0.12, 0.42], egilish: [0.007, 0.028] },      // kamera: davomi 0, ya'ni o'chirilgan (kamera.js o'zi silkitadi); eskisi 0,25 s edi
    chang: { soni: [10, 34], umr: [0.8, 1.5], olcham: [0.45, 2.2], zichlik: 0.7 },
  },
  // Ag'anish (mashina.js: kotarildi, turdi, agandi): qaytib tushganda g'ildirak tagidan, yiqilganda yon bo'ylab bir to'lqin, sirpanayotganda uzluksiz chang. Juft sonlar: [yengil, toliqKuch da]
  agan: {
    turdi: { soni: [5, 26], toliqKuch: 3.2, otilish: 2.6 }, tushdi: { soni: [30, 56], toliqKuch: 4.5, siltanish: 0.6 },
    sudral: { tezlik: 95, engTez: 7, sekin: 0.4 },      // sekundiga shuncha bulutcha engTez (m/s) da; sekin dan sekinda chiqmaydi
    och: [0.85, 0.5], ergashish: 0.8, chetdan: 0.22,    // och kulrang bulutchalar ulushi [qoplamada, tuproqda], qolgani qum rangida; mashina tezligining shuncha ulushi bilan ketadi; kuzov chetidan shuncha metr tashqarida chiqadi
    umr: [0.8, 1.6], olcham: [0.5, 2.5], zichlik: 0.6,
  },
  // Uchqun: faqat qoplamada (asfalt, plitka). ergashish: mashina tezligining shuncha ulushi bilan ketadi (kichigi ortda qoladi, kamera tomonga uchadi); chiziq: ekranda shuncha soniyalik yo'li cho'zilib ko'rinadi
  uchqun: { soni: 220, tezlik: 330, engTez: 13, sekin: 2.2, zarbada: 46, umr: [0.22, 0.75], ergashish: [0.25, 0.95], yonga: 2.1, tepaga: [0.5, 4.2], eni: 1.5, chiziq: 0.03 },      // tezlik: engTez (m/s) da sekundiga; sekin dan sekinda chiqmaydi; zarbada: yiqilgan lahzada; tepaga: m/s; eni: piksel (yarmi)
  yaqinda: [0.9, 3.2],    // m: kameraga shundan yaqin bulutcha asta yo'qoladi (ekranni to'sib qo'ymasin)
  yerdan: 0.32,           // m: bulutcha yerga kirgan joyi shu balandlikkacha yumshoq so'nadi
  pedal: { yoqol: 8, qayt: 1.5, kechik: 0.6 },     // km/soat: shundan tez yursa uch pedal belgisi yo'qoladi; shundan sekinda `kechik` soniya tursa yana chiqadi
};

// Uch pedal belgisi: mashina turganda, tezlik soni ustida. Bosilgan pedal pastga tushadi va oltin rangga kiradi.
// Bitta yozuv bor: chap pedalning klavishi (sozlama.KLAVISH.stsepleniye ning birinchisi). Ranglar index.html dagi o'zgaruvchilardan.
const PEDAL_USLUB = `
  #pedallar { position: fixed; right: 14px; bottom: 136px; display: grid; grid-template-columns: 70px 42px 36px; justify-items: center; align-items: start; gap: 6px 0; transition: opacity 0.4s; pointer-events: none; }
  #pedallar.yoq { opacity: 0; }
  #pedallar svg { width: 44px; height: 62px; overflow: visible; filter: drop-shadow(0 1px 5px rgba(4, 8, 20, 0.7)); }
  #pedallar .dasta { stroke: rgba(244, 240, 230, 0.55); stroke-width: 4; stroke-linecap: round; }
  #pedallar .taxta { transition: transform 0.07s linear; transform: translateY(calc(var(--b, 0) * 10px)) scaleY(calc(1 - var(--b, 0) * 0.2)); transform-origin: 22px 24px; }
  #pedallar .taxta rect { fill: rgba(14, 23, 48, 0.94); stroke: var(--ink); stroke-width: 2.5; transition: fill 0.1s, stroke 0.1s; }
  #pedallar .taxta path { stroke: rgba(244, 240, 230, 0.6); stroke-width: 2.5; stroke-linecap: round; transition: stroke 0.1s; }
  #pedallar .bosiq .taxta rect { fill: var(--gold); stroke: #fff4d8; }
  #pedallar .bosiq .taxta path { stroke: rgba(27, 29, 34, 0.65); }
  #pedallar kbd { grid-column: 1; min-width: 0; height: 26px; padding: 0 8px; font-size: 13px; white-space: nowrap; }
  @media (max-width: 700px) { #pedallar { bottom: auto; top: 78px; right: 10px; } }
`;
const TUGMA_NOMI = { Space: 'Bo\'sh joy', ShiftLeft: 'Shift', ShiftRight: 'Shift' };
function pedalBelgi(klavish) {
  const uslub = document.createElement('style'); uslub.textContent = PEDAL_USLUB; document.head.appendChild(uslub);
  const el = document.createElement('div'); el.id = 'pedallar'; el.className = 'soya yoq'; el.setAttribute('aria-hidden', 'true');
  const keng = '<rect x="4" y="24" width="36" height="28" rx="6"/><path d="M12 32h20M12 38h20M12 44h20"/>', tor = '<rect x="10" y="14" width="24" height="46" rx="7"/><path d="M17 24h10M17 32h10M17 40h10M17 48h10"/>';
  el.innerHTML = [keng, keng, tor].map(t => `<svg viewBox="0 0 44 62" fill="none"><path class="dasta" d="M22 2V36"/><g class="taxta">${t}</g></svg>`).join('') + '<kbd></kbd>';
  const c = klavish && klavish[0]; el.querySelector('kbd').textContent = c ? TUGMA_NOMI[c] || c.replace(/^(Key|Digit)/, '') : '';
  document.body.insertBefore(el, document.getElementById('yuklash'));      // yuklash pardasining ostida
  const p = el.querySelectorAll('svg'), oldin = [-1, -1, -1]; let korin = false, turdi = 9;
  return {
    // DOM ga faqat o'zgarganda yoziladi
    kadr(dt, kmh, bosilish) {
      const P = EFFEKT.pedal;
      turdi = kmh < P.qayt ? turdi + dt : 0;
      const k = korin ? kmh < P.yoqol : turdi >= P.kechik;
      if (k !== korin) { korin = k; el.classList.toggle('yoq', !k); }
      if (!korin) return;
      for (let i = 0; i < 3; i++) { const b = Math.round(chek(bosilish[i], 0, 1) * 20) / 20; if (b !== oldin[i]) { oldin[i] = b; p[i].style.setProperty('--b', b); p[i].classList.toggle('bosiq', b > 0.3); } }
    },
    holat: () => ({ korin, bosilish: [...oldin], yozuv: el.querySelector('kbd').textContent }),
  };
}

const chek = (v, a, b) => Math.min(b, Math.max(a, v));
const aralash = (a, b, t) => a + (b - a) * t;
const yum = t => t * t * (3 - 2 * t);
// Bir xil urug'li tasodifiy sonlar: sinovda tutun har safar bir xil chiqadi.
function tasodif(urug) { let s = urug >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }

// Bulutcha rasmi: bir necha yumshoq dog'. RGB: yorug'roq va to'qroq joylari, A: quyuqligi.
function bulutRasmi() {
  const N = 128, c = document.createElement('canvas'), r = tasodif(23); c.width = c.height = N;
  const x = c.getContext('2d');
  for (let i = 0; i < 30; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * N * 0.25, R = N * (0.11 + r() * 0.13), px = N / 2 + Math.cos(a) * d, py = N / 2 + Math.sin(a) * d, l = Math.round(135 + r() * 120);
    const g = x.createRadialGradient(px, py, 0, px, py, R);
    g.addColorStop(0, `rgba(${l},${l},${l},0.36)`); g.addColorStop(0.5, `rgba(${l},${l},${l},0.17)`); g.addColorStop(1, `rgba(${l},${l},${l},0)`);
    x.fillStyle = g; x.fillRect(0, 0, N, N);
  }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

let jonli = null;         // ula() dan keyin: sinov va tekshiruv uchun (holat, tozala, korinsin, narx)
export const effekt = () => jonli;

export async function ula(oyin) {
  const { scene, camera, mashina, T, hodisa, shahar } = oyin, r = tasodif(5), KO = oyin.kochaRang = kochaOl(shahar);      // KO: yangi ko'cha ko'rinishi yoki null
  oyin.sozlama.EFFEKT = EFFEKT;
  const yoldami = (x, y) => T.yolda ? T.yolda(x, y) : true;

  // ---------- iz: halqa bo'lib yoziladigan to'rtburchaklar ----------
  const N = EFFEKT.iz.bolak, joyA = new Float32Array(N * 12), izA = new Float32Array(N * 8), enA = new Int8Array(N * 4), ix = new Uint16Array(N * 6);
  for (let i = 0; i < N; i++) { enA.set([-127, 127, -127, 127], i * 4); ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); }
  const izGeo = new THREE.BufferGeometry(), aJoy = new THREE.BufferAttribute(joyA, 3), aIz = new THREE.BufferAttribute(izA, 2);
  aJoy.setUsage(THREE.DynamicDrawUsage); aIz.setUsage(THREE.DynamicDrawUsage);
  izGeo.setAttribute('position', aJoy); izGeo.setAttribute('aIz', aIz); izGeo.setAttribute('aEn', new THREE.BufferAttribute(enA, 1, true)); izGeo.setIndex(new THREE.BufferAttribute(ix, 1)); izGeo.setDrawRange(0, 0);
  const uTuman = { value: 0 };
  const izMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uHozir: { value: 0 }, uSoni: { value: N }, uSonish: { value: EFFEKT.iz.sonish }, uQora: { value: EFFEKT.iz.qora }, uTuman, ...(KO && { uIzKo: { value: new THREE.Vector2(...KOCHA.izKuch) } }) },
    vertexShader: `attribute vec2 aIz; attribute float aEn; uniform float uHozir, uSoni, uSonish; varying float vA, vEn, vD;
      void main() {
        float yosh = (uHozir - aIz.y) / uSoni;                                   // 0: endi yozilgan, 1: halqadagi eng eskisi
        vA = aIz.x * (1.0 - smoothstep(1.0 - uSonish, 1.0, yosh)); vEn = aEn;
        vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `${KO ? 'uniform vec2 uIzKo; ' : ''}uniform float uTuman, uQora; varying float vA, vEn, vD;
      void main() {
        float e = abs(vEn), q = smoothstep(0.12, 0.5, vA);                       // q: 0 och iz, 1 to'q iz
        float ariq = mix(0.78 + 0.22 * cos(vEn * 15.7), 0.93 + 0.07 * cos(vEn * 15.7), q), chet = mix(0.4 + 0.75 * smoothstep(0.15, 0.7, e), 1.0, q);
        float a = vA * (1.0 - smoothstep(0.8, 1.0, e)) * ariq * chet * exp(-uTuman * uTuman * vD * vD);
        if (a < 0.004) discard;
        ${KO ? 'float k = pow(1.0 - a * uQora, uIzKo.x); gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - k * (1.0 + uIzKo.y) / (1.0 + k * uIzKo.y));' : 'gl_FragColor = vec4(0.0, 0.0, 0.0, a * uQora);'}
      }`,
  });
  izMat.name = 'shina_izi'; const izTor = new THREE.Mesh(izGeo, izMat); izTor.name = 'shina_izi'; izTor.frustumCulled = false; izTor.renderOrder = 20;
  scene.add(izTor);
  let izSon = 0, yozilgan = 0;                  // jami yozilgan bo'laklar; videokartaga yuborilgani
  const g4 = [0, 1, 2, 3].map(() => ({ faol: false, x: 0, y: 0, a: 0, lx: 0, ly: 0, rx: 0, ry: 0, chetBor: false, qoldiq: 0 }));

  const izH = KO ? (x, y) => KO.sirt(x, y) + KOCHA.iz : (x, y) => heightAt(x, y) + EFFEKT.iz.balandlik;
  function bolakYoz(g, wx, wy, a, yarim) {
    const dx = wx - g.x, dy = wy - g.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d * yarim, ny = dx / d * yarim;
    if (!g.chetBor) { g.lx = g.x + nx; g.ly = g.y + ny; g.rx = g.x - nx; g.ry = g.y - ny; g.chetBor = true; }
    const lx = wx + nx, ly = wy + ny, rx = wx - nx, ry = wy - ny, i = izSon % N, p = i * 12, q = i * 8;
    joyA[p] = g.lx; joyA[p + 1] = izH(g.lx, g.ly); joyA[p + 2] = -g.ly;
    joyA[p + 3] = g.rx; joyA[p + 4] = izH(g.rx, g.ry); joyA[p + 5] = -g.ry;
    joyA[p + 6] = lx; joyA[p + 7] = izH(lx, ly); joyA[p + 8] = -ly;
    joyA[p + 9] = rx; joyA[p + 10] = izH(rx, ry); joyA[p + 11] = -ry;
    izA[q] = izA[q + 2] = g.a; izA[q + 4] = izA[q + 6] = a; izA[q + 1] = izA[q + 3] = izA[q + 5] = izA[q + 7] = izSon;
    izSon++;
    g.x = wx; g.y = wy; g.a = a; g.lx = lx; g.ly = ly; g.rx = rx; g.ry = ry;
  }
  function izQadam(g, wx, wy, a, yarim) {
    const S = EFFEKT.iz, d = Math.hypot(wx - g.x, wy - g.y);
    if (g.faol && d > S.sakrash) g.faol = false;                        // qaytarilgan: eski iz yangi joyga ulanmaydi
    if (a <= 0) { if (g.faol) { if (d > 0.02) bolakYoz(g, wx, wy, 0, yarim); g.faol = false; } return; }
    if (!g.faol) { g.faol = true; g.chetBor = false; g.x = wx; g.y = wy; g.a = a * 0.4; return; }
    if (d >= S.uzunlik) bolakYoz(g, wx, wy, a, yarim);
  }

  // ---------- bulutchalar: tutun, chang, egzoz ----------
  const Z = EFFEKT.tutun.zarra, F = () => new Float32Array(Z);
  const z = { x: F(), h: F(), y: F(), vx: F(), vh: F(), vy: F(), t: F(), T: F(), r0: F(), r1: F(), a: F(), bur: F(), burV: F(), tur: F(), yer: F() };
  let keyingi = 0, tirik = 0, egzozQoldi = 0, egzozAcc = 0;
  const iJoy = new THREE.InstancedBufferAttribute(new Float32Array(Z * 4), 4), iHol = new THREE.InstancedBufferAttribute(new Float32Array(Z * 4), 4);
  iJoy.setUsage(THREE.DynamicDrawUsage); iHol.setUsage(THREE.DynamicDrawUsage);
  const tGeo = new THREE.InstancedBufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0]), 3)); tGeo.setIndex([0, 1, 2, 2, 1, 3]);
  tGeo.setAttribute('iJoy', iJoy); tGeo.setAttribute('iHol', iHol); tGeo.instanceCount = 0;
  const V3 = () => ({ value: new THREE.Vector3() });
  const uT = { uRasm: { value: bulutRasmi() }, uKamera: { value: new THREE.Matrix4() }, uYorug: V3(), uSoya: V3(), uTutun: V3(), uChang: V3(), uEgzoz: V3(), uSuv: V3(), uYaqinda: { value: new THREE.Vector2(...EFFEKT.yaqinda) }, uYerdan: { value: EFFEKT.yerdan }, uYassi: { value: EFFEKT.tutun.yassi }, uTuman };
  if (KO) Object.assign(uT, KO.SU, { uQ: V3(), uO: V3(), uZich: { value: KOCHA.tutunZich }, uEksp: KO.U.uEksp, uSiq: KO.U.uSiq });      // uQ, uO: oq xira yuza quyoshdan va osmondan oladigan yorug'lik
  const tMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: uT,
    vertexShader: `${KO ? 'varying vec4 vO; ' : ''}attribute vec4 iJoy, iHol; uniform mat4 uKamera; uniform vec2 uYaqinda; uniform float uTuman, uYassi; varying vec2 vUv; varying float vA, vB, vY, vTur;
      void main() {
        vec4 mv = modelViewMatrix * vec4(iJoy.xyz, 1.0); mv.xy += position.xy * vec2(iJoy.w, iJoy.w * (iHol.z < 1.5 ? uYassi : 1.0));       // doim kameraga qaraydi; tutun va chang yassi
        float c = cos(iHol.y), s = sin(iHol.y), d = -mv.z;
        vUv = mat2(c, s, -s, c) * position.xy + 0.5; vB = position.y + 0.5; vTur = iHol.z;        // rasm buriladi, kvadrat tik turadi
        vA = iHol.x * smoothstep(uYaqinda.x, uYaqinda.y, d) * exp(-uTuman * uTuman * d * d);
        ${KO ? 'vO = vec4(iJoy.xyz, iJoy.w * 0.4); ' : ''}vY = (uKamera * mv).y - iHol.w;                                                         // yerdan balandligi
        gl_Position = projectionMatrix * mv;
        vec4 yaq = projectionMatrix * vec4(mv.xy, mv.z + min(iJoy.w * (fract(iHol.z) > 0.1 ? 0.4 : 0.1), d * 0.5), 1.0); gl_Position.z = yaq.z / yaq.w * gl_Position.w;      // chuqurligi biroz oldinda: kuzov bulutchani tekis chiziq bilan kesib qo'ymasin (yonboshida yotgan mashinada ko'proq)
      }`,
    fragmentShader: `${KO ? SOYA_GLSL + 'uniform vec3 uQ, uO; uniform float uEksp, uSiq, uZich; varying vec4 vO; ' : ''}uniform sampler2D uRasm; uniform vec3 uYorug, uSoya, uTutun, uChang, uEgzoz, uSuv; uniform float uYerdan; varying vec2 vUv; varying float vA, vB, vY, vTur;
      void main() {
        vec4 t = texture2D(uRasm, vUv);
        float a = vA * t.a * smoothstep(0.0, uYerdan, vY);
        if (a < 0.004) discard;
        vec3 asl = vTur < 0.5 ? uTutun : (vTur < 1.5 ? uChang : (vTur < 2.5 ? uEgzoz : uSuv));
        ${KO ? `float vS = koQuyosh(vO.xyz, vO.w); vec3 c = asl * mix(uQ * (0.2 * vS) + uO * 0.75, uQ * (0.62 * vS) + uO * 0.95, clamp(vB * 0.55 + (t.r - 0.62) * 2.6, 0.0, 1.0)) * uEksp;      // vS: bulutcha quyoshdami yoki devor, daraxt soyasidami
        gl_FragColor = vec4(c / (1.0 + uSiq * max(max(c.r, c.g), c.b)), a * uZich);` : `gl_FragColor = vec4(asl * mix(uSoya, uYorug, clamp(vB * 0.55 + (t.r - 0.62) * 2.6, 0.0, 1.0)), a);      // tepasi yorug', tagi soyada
        #include <tonemapping_fragment>
        #include <colorspace_fragment>`}
      }`,
  });
  const tTor = new THREE.Mesh(tGeo, tMat); tTor.name = 'tutun'; tTor.onBeforeRender = (rr, ss, kam) => uT.uKamera.value.copy(kam.matrixWorld); tTor.frustumCulled = false; tTor.renderOrder = 30;
  scene.add(tTor);

  // tur: 0 tutun, 1 chang, 2 egzoz, 3 suv tomchisi (og'irligi bor, yerga tushganda yo'qoladi); 0,25 va 1,25: yotgan kuzov yonidagi tutun va chang (kuzov ustidan yumshoq chiziladi). kuch 0..1: katta va quyuqroq bo'ladi.
  function qosh(tur, x, y, balandlik, vx, vy, vh, kuch, S) {
    const j = keyingi; keyingi = (keyingi + 1) % Z;
    z.x[j] = x; z.y[j] = y; z.yer[j] = KO ? KO.sirt(x, y) : heightAt(x, y) + (tur === 1 || tur === 3 ? 0 : 0.14); z.h[j] = z.yer[j] + balandlik;
    z.vx[j] = vx; z.vy[j] = vy; z.vh[j] = vh; z.t[j] = 1e-4; z.T[j] = aralash(S.umr[0], S.umr[1], r()) * aralash(0.8, 1, kuch);
    z.r0[j] = S.olcham[0] * aralash(0.75, 1.2, r()); z.r1[j] = S.olcham[1] * aralash(0.75, 1.2, r()) * aralash(0.6, 1.1, kuch);
    if (tur === 3) { const u = r(), q = aralash(S.xilma[0], S.xilma[1], u * u * u); z.r0[j] *= q; z.r1[j] *= q; }      // tomchilar: ko'pi mayda, bir nechtasi yirik
    z.a[j] = S.zichlik * aralash(0.4, 1, kuch); z.bur[j] = r() * 6.283; z.burV[j] = (r() - 0.5) * 1.6; z.tur[j] = tur;
  }

  // ---------- urilish: barg, tojning silkinishi, chang, kameraning siltanishi ----------
  const UR = EFFEKT.urilish, BN = UR.barg.joy, BF = () => new Float32Array(BN);
  const bg = { bor: new Uint8Array(BN), x: BF(), y: BF(), h: BF(), yer: BF(), vx: BF(), vy: BF(), t: BF(), T: BF(), w: BF(), ph: BF(), o: BF() };
  let bargN = 0, bargTirik = 0, bargYangi = false;
  const M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), E1 = new THREE.Euler(), C1 = new THREE.Color(), C2 = new THREE.Color(), C3 = new THREE.Color();
  const bargGeo = new THREE.BufferGeometry();                                   // o'rtasidan sal buklangan barg, ikki uchburchak
  bargGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.5, 0.3, 0.07, 0.03, 0, 0, 0.5, -0.3, 0.07, 0.03]), 3)); bargGeo.setIndex([0, 2, 1, 0, 3, 2]); bargGeo.computeVertexNormals();
  const barg = new THREE.InstancedMesh(bargGeo, shahar.env.reg(new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide })), BN);
  barg.name = 'barg'; barg.frustumCulled = false; barg.receiveShadow = true; barg.visible = false; barg.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  M4.makeScale(0, 0, 0); for (let j = 0; j < BN; j++) { barg.setMatrixAt(j, M4); barg.setColorAt(j, C1.set(0x5d8a43)); }
  scene.add(barg);

  // Shahar daraxtlari uchtadan turadi (samarqand/js/city.js, buildTrees): yaqin toj, uzoq toj, tana. Ikkala tojning matritsasi bitta ro'yxat.
  const daraxtlar = (scene.children.find(g => g.isGroup && g.children.length > 2 && g.children[2].isInstancedMesh && g.children[2].geometry.type === 'CylinderGeometry' && g.children[0].isInstancedMesh && g.children[0].instanceMatrix === g.children[1].instanceMatrix) || { children: [] }).children;
  const silkinlar = [], silt = { t: 9, k: 0, yon: 1 };
  function daraxtTop(x, y) {
    if (KO) return KO.daraxt(x, y);
    let eng = 9, top = null;                                                    // tegish nuqtasidan 3 m ichidagi eng yaqin tana
    for (let c = 0; c + 2 < daraxtlar.length; c += 3) {
      const a = daraxtlar[c].instanceMatrix.array, n = daraxtlar[c].count;
      for (let i = 0, p = 12; i < n; i++, p += 16) { const dx = a[p] - x, dy = -a[p + 2] - y, d = dx * dx + dy * dy; if (d < eng) { eng = d; top = { toj: daraxtlar[c], i, x: a[p], y: -a[p + 2], h: a[p + 1] }; } }
    }
    return top;
  }
  function bargToki(top, ux, uy, k) {                                           // ux, uy: daraxtdan mashina tomonga
    const a = KO ? null : top.toj.instanceMatrix.array, p = KO ? 0 : top.i * 16, rx = KO ? top.rx : Math.hypot(a[p], a[p + 1], a[p + 2]), ry = KO ? top.ry : Math.hypot(a[p + 4], a[p + 5], a[p + 6]);
    const G = UR.barg, bosh = Math.atan2(uy, ux), yer = KO ? KO.sirt(top.x, top.y) + 0.03 : heightAt(top.x, top.y) + 0.17;
    if (KO) C1.set(KOCHA.barg); else top.toj.getColorAt(top.i, C1); C3.set(G.rang);
    const eng = Math.max(1, Math.min(rx * 0.95, 3.6));                          // m: tanadan ko'pi bilan shuncha uzoqda (kamera ko'radigan joyda)
    for (let i = 0, n = Math.round(aralash(G.soni[0], G.soni[1], k) * (KO ? KOCHA.bargSoni : 1)); i < n; i++) {
      const j = bargN++ % BN, f = bosh + (r() * 2 - 1) * 1.7, m = eng * aralash(0.3, 1, Math.sqrt(r())), sp = aralash(G.sochilish[0], G.sochilish[1], r()) * (0.5 + 0.5 * k);
      const past = Math.max(G.balandlik[0], Math.min(G.balandlik[1] - 1, top.h - ry * 0.8 - yer));      // tojning tagi
      bg.bor[j] = 1; bg.x[j] = top.x + Math.cos(f) * m; bg.y[j] = top.y + Math.sin(f) * m; bg.yer[j] = yer; bg.h[j] = yer + aralash(past, G.balandlik[1], r());
      bg.vx[j] = Math.cos(f) * sp; bg.vy[j] = Math.sin(f) * sp; bg.t[j] = -r() * 0.18;
      bg.T[j] = aralash(G.vaqt[0], G.vaqt[1], chek((bg.h[j] - yer) / G.balandlik[1], 0, 1) * 0.6 + r() * 0.4); bg.w[j] = aralash(5, 10, r()) * (r() < 0.5 ? -1 : 1); bg.ph[j] = r() * 6.283; bg.o[j] = aralash(G.olcham[0], G.olcham[1], r()) * (KO ? KOCHA.bargOlcham : 1);
      if (KO) { const e = (1 - Math.exp(-2.2 * bg.T[j])) / 2.2; bg.yer[j] = KO.sirt(bg.x[j] + bg.vx[j] * e, bg.y[j] + bg.vy[j] * e) + 0.015; }      // yo'lga ham, bordyurga ham tushadi: har bargning o'z yeri
      barg.setColorAt(j, C2.copy(C1).lerp(C3, aralash(G.och[0], G.och[1], r())).multiplyScalar(aralash(1.1, 1.6, r())));
    }
    barg.instanceColor.needsUpdate = true;
  }
  function silkit(top, ux, uy, k) {                                             // ux, uy: mashinadan daraxt tomonga (toj avval shu tomonga og'adi)
    if (KO) { if (KO.S.silkit) KO.S.silkit(top.x, top.y, k); return; }
    const a = top.toj.instanceMatrix, S = UR.silkinish; let s = silkinlar.find(q => q.a === a && q.i === top.i);
    if (!s) { const m0 = a.array.slice(top.i * 16, top.i * 16 + 16); s = { a, i: top.i, m0, bx: m0[12], bz: m0[14], bh: heightAt(m0[12], -m0[14]) }; silkinlar.push(s); }      // m0: aniq shu holiga qaytariladi
    s.t = 0; s.A = aralash(S.burchak[0], S.burchak[1], k); s.ox = -uy; s.oz = -ux;
  }
  function zarbaChangi(x, y, k) {
    const G = UR.chang, h = mashina.h, d = Math.hypot(h.x - x, h.y - y) || 1, nx = (h.x - x) / d, ny = (h.y - y) / d;
    for (let i = 0, n = Math.round(aralash(G.soni[0], G.soni[1], k)); i < n; i++) {
      const yn = r() * 2 - 1, orq = aralash(0.1, 1.3, r());
      qosh(1, x + nx * 0.15 - ny * yn * 0.7, y + ny * 0.15 + nx * yn * 0.7, aralash(0.15, 1, r()), nx * orq - ny * yn * 2.4, ny * orq + nx * yn * 2.4, aralash(0.2, 1.3, r()), aralash(0.5, 1, k), G);
    }
  }
  function urildi(m) {
    if (!m || !(m.kuch > 0)) return;
    const S = UR.siltanish, k = chek((m.kuch - 1) / (UR.toliqKuch - 1), 0, 1), h = mashina.h;
    if (m.nima === 'daraxt') {
      const top = daraxtTop(m.x, m.y);
      if (top) { const d = Math.hypot(top.x - h.x, top.y - h.y) || 1, ux = (top.x - h.x) / d, uy = (top.y - h.y) / d; bargToki(top, -ux, -uy, k); silkit(top, ux, uy, k); }
      else if (KO) zarbaChangi(m.x, m.y, k);      // simyog'och va chiroq ustuni ham «daraxt» bo'lib keladi: bargi yo'q
    } else if (m.nima !== 'mashina') zarbaChangi(m.x, m.y, k);
    if (m.kuch >= S.chegara) { silt.t = 0; silt.k = chek((m.kuch - S.chegara) / (UR.toliqKuch - S.chegara), 0, 1); silt.yon = r() < 0.5 ? -1 : 1; }
  }
  // ---------- ag'anish: chang ----------
  let aganTomon = 1, sudralAcc = 0;
  // yerdagi nuqta: f oldinga, o'ngga q (m)
  const yerda = (h, f, q) => { const cf = Math.cos(h.yon), sf = Math.sin(h.yon); return [h.x + cf * f + sf * q, h.y + sf * f - cf * q]; };
  function turdiChang(m) {
    const h = mashina.h, C = oyin.sozlama.MASHINA, G = EFFEKT.agan, k = chek(((m && m.kuch) || 0) / G.turdi.toliqKuch, 0, 1), n = Math.round(aralash(G.turdi.soni[0], G.turdi.soni[1], k)), q = -aganTomon * C.izEni / 2, ox = Math.sin(h.yon), oy = -Math.cos(h.yon);
    for (let i = 0; i < n; i++) { const [x, y] = yerda(h, (i % 2 ? 0.5 : -0.5) * C.baza + (r() - 0.5) * 0.3, q), v = aralash(0.3, 1, r()) * G.turdi.otilish * (0.4 + 0.6 * k) * (i % 3 ? -aganTomon : aganTomon); qosh(r() < G.och[yoldami(x, y) ? 0 : 1] ? 0 : 1, x, y, 0.12, h.vx * 0.3 + ox * v, h.vy * 0.3 + oy * v, aralash(0.1, 0.6, r()), aralash(0.4, 1, k), G); }
  }
  // Yonboshida yotgan kuzov yerda to'rtburchak joyni egallaydi: chang shu to'rtburchakning cheti bo'ylab, harakatning orqa tomonidan chiqadi (oldida chiqqani kuzov ichidan o'tib, kesilib ko'rinardi)
  function yonChet(h, C) {
    const cf = Math.cos(h.yon), sf = Math.sin(h.yon), u = h.vx * cf + h.vy * sf, w = (h.vx * sf - h.vy * cf) * aganTomon, L = C.uzunlik, B = C.balandlik, z = EFFEKT.agan.chetdan; let f = 0, q = 0;
    for (let k = 0; k < 8; k++) {
      if (r() < L / (L + B)) { f = (r() - 0.5) * L; q = r() < 0.5 ? -z : B + z; } else { f = (r() < 0.5 ? -1 : 1) * (L / 2 + z); q = r() * B; }
      if (f * u + (q - B / 2) * w <= 0) break;
    }
    return [f, aganTomon * (C.izEni / 2 + q), q < B / 2 ? -1 : 1];      // oldinga, o'ngga (m), tashqariga qaysi tomon
  }
  function yonChang(n, kuch, otilish) {
    const h = mashina.h, C = oyin.sozlama.MASHINA, G = EFFEKT.agan, ox = Math.sin(h.yon) * aganTomon, oy = -Math.cos(h.yon) * aganTomon;
    for (let i = 0; i < n; i++) {
      const [f, q, chet] = yonChet(h, C), [x, y] = yerda(h, f, q), v = otilish * aralash(0.2, 1, r()) * (chet > 0 ? 1 : -0.5);
      qosh(r() < G.och[yoldami(x, y) ? 0 : 1] ? 0.25 : 1.25, x, y, aralash(0.1, 0.45, r()), h.vx * G.ergashish + ox * v + (r() - 0.5) * 1.2, h.vy * G.ergashish + oy * v + (r() - 0.5) * 1.2, aralash(0.2, 1.3, r()) * (0.5 + 0.5 * kuch), aralash(0.6, 1, kuch * r()), G);
    }
  }
  function agandi(m) {
    const G = EFFEKT.agan.tushdi, k = chek(((m && m.kuch) || 0) / G.toliqKuch, 0, 1); if (m && m.tomon) aganTomon = m.tomon;
    yonChang(Math.round(aralash(G.soni[0], G.soni[1], k)), k, 3.2); silt.t = 0; silt.k = G.siltanish * k; silt.yon = aganTomon; uchqunQosh(Math.round(UC.zarbada * (0.5 + 0.5 * k)), 1);
  }
  function sudralQadam(dt) {
    const h = mashina.h, G = EFFEKT.agan.sudral; if (!h.agdarilgan) { sudralAcc = 0; return; }
    const v = Math.hypot(h.vx, h.vy); if (v < G.sekin) return;
    sudralAcc += G.tezlik * Math.min(1, v / G.engTez) * dt; const n = Math.floor(sudralAcc); if (n) { sudralAcc -= n; yonChang(n, Math.min(1, v / G.engTez), 1.4); }
  }
  // ---------- uchqun: yonboshida sirpanayotgan kuzovning temiri asfaltga tegib turgan bir necha joyidan otiladi ----------
  // Har uchqun ekranda tezligi bo'ylab cho'zilgan ingichka chiziq (eni pikselda): boshi yorug', dumi so'nadi. Yerga urilsa sakraydi.
  const UC = EFFEKT.uchqun, UN = UC.soni, UF = () => new Float32Array(UN), uq = { x: UF(), y: UF(), h: UF(), vx: UF(), vy: UF(), vh: UF(), t: UF(), T: UF(), k: UF(), yer: UF() };
  // kuzov yerga tegadigan joylar: [oldinga (uzunlik ulushi), g'ildiraklar chizig'idan (0) tom chetigacha (1)]
  const TEGISH = [[0.4, 0.3], [0.27, 0.62], [0.1, 0.97], [-0.14, 1], [-0.38, 0.98], [-0.46, 0.5]], tegQ = [2, 4];
  let uchN = 0, uchTirik = 0, uchAcc = 0, uchVaqt = 0;
  const uA = new THREE.InstancedBufferAttribute(new Float32Array(UN * 4), 4), uB = new THREE.InstancedBufferAttribute(new Float32Array(UN * 4), 4), uGeo = new THREE.InstancedBufferGeometry();
  uA.setUsage(THREE.DynamicDrawUsage); uB.setUsage(THREE.DynamicDrawUsage);
  uGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); uGeo.setIndex([0, 1, 2, 2, 1, 3]); uGeo.setAttribute('iA', uA); uGeo.setAttribute('iB', uB); uGeo.instanceCount = 0;
  const uMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uOyna: { value: new THREE.Vector2(500, 500) }, uKamV: { value: new THREE.Vector3() }, uEn: { value: UC.eni }, uIz: { value: UC.chiziq } },
    vertexShader: `attribute vec4 iA, iB; uniform vec2 uOyna; uniform vec3 uKamV; uniform float uEn, uIz; varying float vK, vU, vE, vA;
      void main() {
        vec4 a = projectionMatrix * modelViewMatrix * vec4(iA.xyz, 1.0), b = projectionMatrix * modelViewMatrix * vec4(iA.xyz - (iB.xyz - uKamV) * uIz, 1.0);
        vK = iA.w; vA = iB.w; vU = position.y; vE = position.x;
        if (a.w < 0.4 || b.w < 0.4) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec2 d = (a.xy / a.w - b.xy / b.w) * uOyna; float L = max(length(d), 0.01); d /= L;            // pikselda
        float en = uEn * clamp(7.0 / a.w, 0.6, 1.8);
        vec2 p = mix(b.xy / b.w, a.xy / a.w, position.y) + (vec2(-d.y, d.x) * position.x * en + d * (position.y * 2.0 - 1.0) * max(0.0, en * 1.5 - L * 0.5)) / uOyna;
        gl_Position = vec4(p * a.w, mix(b.z / b.w, a.z / a.w, position.y) * a.w, a.w);
      }`,
    fragmentShader: `varying float vK, vU, vE, vA;
      void main() {
        float a = vA * vU * smoothstep(1.0, 0.35, abs(vE)); if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(1.0, 0.15, 0.015), vec3(1.0, 0.55, 0.14), vK), a);
        #include <colorspace_fragment>
      }`,
  });
  if (KO) {
    KO.qoshiladi(uMat); Object.assign(uMat.uniforms, { uUch: { value: KOCHA.uchqun }, uKo: KO.KU.uKo, uEksp: KO.U.uEksp, uSiq: KO.U.uSiq });
    uMat.fragmentShader = `uniform vec4 uKo; uniform float uEksp, uSiq, uUch; varying float vK, vU, vE, vA;
      void main() {
        float a = vA * vU * smoothstep(1.0, 0.35, abs(vE)); if (a < 0.01) discard;
        vec3 c = mix(vec3(1.0, 0.15, 0.015), vec3(1.0, 0.55, 0.14), vK) * uUch * uEksp / uKo.w; gl_FragColor = vec4(c / (1.0 + uSiq * max(max(c.r, c.g), c.b)) * a, a);
      }`;
  }
  uMat.name = 'uchqun'; const uTor = new THREE.Mesh(uGeo, uMat); uTor.name = 'uchqun'; uTor.frustumCulled = false; uTor.renderOrder = 31; uTor.visible = false; scene.add(uTor);
  uTor.onBeforeRender = R => { R.getDrawingBufferSize(uMat.uniforms.uOyna.value).multiplyScalar(0.5); };
  function uchqunQosh(n, kuch) {
    const h = mashina.h, C = oyin.sozlama.MASHINA, ox = Math.sin(h.yon) * aganTomon, oy = -Math.cos(h.yon) * aganTomon;
    for (let i = 0; i < n; i++) {
      const [f, o] = TEGISH[tegQ[r() < 0.6 ? 0 : 1]], [x, y] = yerda(h, (f + (r() - 0.5) * 0.03) * C.uzunlik, aganTomon * (C.izEni / 2 + (o + (r() - 0.5) * 0.04) * C.balandlik)); if (!yoldami(x, y)) continue;
      const j = uchN++ % UN, e = aralash(UC.ergashish[0], UC.ergashish[1], r()), v = Math.hypot(h.vx, h.vy), yn = (r() * 2 - 1) * UC.yonga * (0.4 + 0.6 * kuch) + (o > 0.5 ? 1 : -0.4) * r() * 1.2;
      uq.x[j] = x; uq.y[j] = y; uq.yer[j] = KO ? KO.sirt(x, y) + 0.01 : heightAt(x, y) + 0.15; uq.h[j] = uq.yer[j] + 0.02; uq.t[j] = 1e-4; uq.T[j] = aralash(UC.umr[0], UC.umr[1], r()); uq.k[j] = aralash(0.55, 1, r());
      uq.vx[j] = h.vx * e + ox * yn + (r() - 0.5) * v * 0.12; uq.vy[j] = h.vy * e + oy * yn + (r() - 0.5) * v * 0.12; uq.vh[j] = aralash(UC.tepaga[0], UC.tepaga[1], r() * r()) * (0.5 + 0.5 * kuch);
    }
  }
  function uchqunQadam(dt) {
    const h = mashina.h;
    if (h.agdarilgan) {
      const v = Math.hypot(h.vx, h.vy);
      if (v > UC.sekin) {
        uchVaqt -= dt; if (uchVaqt <= 0) { uchVaqt = aralash(0.05, 0.22, r()); tegQ[r() < 0.5 ? 0 : 1] = Math.floor(r() * TEGISH.length); }      // tegib turgan joyi o'zgarib turadi: kuzov asfaltda sakrab-sakrab sirpanadi
        uchAcc += UC.tezlik * Math.pow(Math.min(1.4, v / UC.engTez), 1.4) * (0.35 + 1.3 * r()) * dt; const n = Math.floor(uchAcc); if (n) { uchAcc -= n; uchqunQosh(n, Math.min(1, v / UC.engTez)); }
      }
    }
    if (!uchTirik && uchN === 0) return; uchTirik = 0;
    for (let j = 0; j < UN; j++) {
      if (uq.t[j] <= 0) continue; uq.t[j] += dt; if (uq.t[j] >= uq.T[j]) { uq.t[j] = 0; continue; }
      uchTirik++; uq.vh[j] -= 9.8 * dt; uq.x[j] += uq.vx[j] * dt; uq.y[j] += uq.vy[j] * dt; uq.h[j] += uq.vh[j] * dt;
      if (uq.h[j] < uq.yer[j]) { uq.h[j] = uq.yer[j]; uq.vh[j] = Math.abs(uq.vh[j]) * 0.4; uq.vx[j] *= 0.75; uq.vy[j] *= 0.75; }
    }
  }
  function uchqunChiz() {
    let k = 0; const A = uA.array, B = uB.array;
    if (uchTirik) for (let j = 0; j < UN; j++) {
      if (uq.t[j] <= 0) continue; const u = uq.t[j] / uq.T[j], p = k++ * 4;
      A[p] = uq.x[j]; A[p + 1] = uq.h[j]; A[p + 2] = -uq.y[j]; A[p + 3] = uq.k[j] * (1 - u); B[p] = uq.vx[j]; B[p + 1] = uq.vh[j]; B[p + 2] = -uq.vy[j]; B[p + 3] = Math.min(1, (1 - u) * 2.2);
    }
    if (k) { yangila(uA, 0, k, 4); yangila(uB, 0, k, 4); uMat.uniforms.uKamV.value.set(mashina.h.vx, 0, -mashina.h.vy).multiplyScalar(0.92); uMat.uniforms.uEn.value = UC.eni; uMat.uniforms.uIz.value = UC.chiziq; }
    uGeo.instanceCount = k; uTor.visible = k > 0 && korinadi;
  }

  function urilishQadam(dt) {
    bargTirik = 0;
    for (let j = 0; j < BN; j++) if (bg.bor[j]) { bg.t[j] += dt; if (bg.t[j] > bg.T[j] + UR.barg.yotadi) bg.bor[j] = 0; else bargTirik++; }
    for (const s of silkinlar) s.t += dt;
  }
  function bargChiz() {
    const h = mashina.h, S = oyin.sozlama.MASHINA, cf = Math.cos(h.yon), sf = Math.sin(h.yon), G = UR.barg, kj = camera.position;
    for (let j = 0; j < BN; j++) {
      const t = bg.t[j];
      if (!bg.bor[j] || t < 0) { barg.setMatrixAt(j, M4.makeScale(0, 0, 0)); continue; }
      const T1 = bg.T[j], u = Math.min(1, t / T1), tt = Math.min(t, T1), e = (1 - Math.exp(-2.2 * tt)) / 2.2, sw = G.tebranish * Math.min(1, tt * 3) * (1 - u * u * u * u) * Math.sin(bg.w[j] * 0.8 * tt), q = yum(chek((u - 0.86) / 0.14, 0, 1));
      const x = bg.x[j] + bg.vx[j] * e + Math.cos(bg.ph[j]) * sw, y = bg.y[j] + bg.vy[j] * e + Math.sin(bg.ph[j]) * sw, hh = bg.h[j] + (bg.yer[j] - bg.h[j]) * u * (0.65 + 0.35 * u);
      if (u < 1) {                                                              // mashina ustiga tushgani o'sha yerda yotib so'nadi (kapot tomdan past)
        const dx = x - h.x, dy = y - h.y, f = dx * cf + dy * sf, l = -dx * sf + dy * cf;
        if (Math.abs(f) < S.uzunlik / 2 && Math.abs(l) < S.en / 2 && hh < mashina.kor.h + S.balandlik * (f > S.uzunlik * 0.22 ? 0.62 : 1)) { bg.x[j] = x; bg.y[j] = y; bg.yer[j] = hh; bg.vx[j] = bg.vy[j] = 0; bg.T[j] = t; }
      }
      const yot = t > bg.T[j] ? 1 - yum(chek((t - bg.T[j] - 0.25) / (G.yotadi - 0.25), 0, 1)) : 1, o = bg.o[j] * Math.min(1, t / 0.1) * yot * yum(chek((Math.hypot(x - kj.x, hh - kj.y, y + kj.z) - G.yaqin[0]) / (G.yaqin[1] - G.yaqin[0]), 0, 1)), w = bg.w[j] * tt;
      Q1.setFromEuler(E1.set((bg.ph[j] + w * 0.9) * (1 - q), bg.ph[j] * 3 + w * 0.4, Math.sin(w) * 0.9 * (1 - q)));
      barg.setMatrixAt(j, M4.compose(P1.set(x, hh, -y), Q1, P2.set(o, o, o)));
    }
    barg.instanceMatrix.needsUpdate = true;
  }
  function silkinChiz() {
    const S = UR.silkinish;
    for (let n = silkinlar.length - 1; n >= 0; n--) {
      const s = silkinlar[n];
      if (s.t >= S.davom) { s.a.array.set(s.m0, s.i * 16); silkinlar.splice(n, 1); }
      else {                                                                    // toj tana tagi atrofida og'adi: T(b) · R · T(-b) · m0
        Q1.setFromAxisAngle(P1.set(s.ox, 0, s.oz), s.A * Math.exp(-s.t / S.sonish) * Math.sin(2 * Math.PI * S.tezlik * s.t));
        P1.set(-s.bx, -s.bh, -s.bz).applyQuaternion(Q1); M4.makeRotationFromQuaternion(Q1).setPosition(P1.x + s.bx, P1.y + s.bh, P1.z + s.bz);
        M4.multiply(M5.fromArray(s.m0)).toArray(s.a.array, s.i * 16);
      }
      yangila(s.a, s.i, 1, 16);
    }
  }
  // Kamera (kamera.js joyini har kadrda qaytadan qo'yadi, shuning uchun siltanish to'planib qolmaydi): oldinga siltanib, sal o'tib qaytadi
  function siltan(dt) {
    const S = UR.siltanish; if (!(dt > 0) || silt.t >= S.davom) return;
    silt.t += dt; const u = silt.t / S.davom; if (u >= 1) return;
    const v = (u - 0.18) / 0.82, e = u < 0.18 ? yum(u / 0.18) : (1 - v) * (1 - v) * Math.cos(v * Math.PI * 1.4);
    const uz = Math.hypot(camera.position.x - mashina.kor.x, camera.position.z + mashina.kor.y), A = Math.min(aralash(S.oldinga[0], S.oldinga[1], silt.k), uz * 0.12), b = aralash(S.egilish[0], S.egilish[1], silt.k);
    camera.getWorldDirection(P1); P1.y = 0; P1.normalize(); camera.position.addScaledVector(P1, A * e); camera.position.y -= A * 0.3 * e;
    camera.rotateX(-b * e); camera.rotateZ(silt.yon * b * 0.5 * e);
  }

  // ---------- har fizika qadamida ----------
  // har g'ildirak: S4 iz kuchi (0..1), C4 tutun yoki chang kuchi (0..1), T4 shina qancha qizigan (tutun shundan), U4 qanday sirpanyapti, V4 sirpanish tezligi, X4 va Y4 yerga tekkan joyi, Q4 qoplama ustida; har o'q: D2, B2
  const S4 = new Float32Array(4), C4 = new Float32Array(4), U4 = new Float32Array(4), V4 = new Float32Array(4), T4 = new Float32Array(4), D2 = [0, 0], B2 = [0, 0], X4 = new Float32Array(4), Y4 = new Float32Array(4), Q4 = [true, true, true, true], xavfNat = {};
  function qadam(dt) {
    const h = mashina.h, C = oyin.sozlama.MASHINA, M = oyin.model, G = M && M.gildirak && M.gildirak.length === 4 ? M.gildirak : null;
    const cf = Math.cos(h.yon), sf = Math.sin(h.yon), sp = h.sirpanish, TT = EFFEKT.tutun, CH = EFFEKT.chang;
    const yon = typeof h.yonSirpanish === 'number' ? h.yonSirpanish : sp ? 0 : chek((Math.abs(h.vl) - 0.7) / 3.5, 0, 1), I = EFFEKT.iz, eni = (M && M.malumot && M.malumot.shinaEni || 0.18) / 2;
    const mt = mashina.ichki && mashina.ichki.mt, orqaTortadi = C.yuritma === 'orqa', tez = Math.abs(h.vf || 0), sekin = chek((h.tezlik - 0.6) / 1.6, 0, 1), sirp = h.sirp, FZ = oyin.sozlama.FIZIKA || {}, vP = Math.max(tez, FZ.pastTez || 3), kB = 1 - Math.exp(-dt / 0.035);
    // bo'ylama sirpanish, har o'q uchun: g'ildirak yerdan necha m/s tez (+) yoki sekin (-), va uning cho'qqiga nisbati
    for (let o = 0; o < 2; o++) {
      D2[o] = mt && C.gildirak ? Math.abs((o === 0) === orqaTortadi ? mt.we : mt.wt) * C.gildirak - tez : ((h.tormozPedal || 0) > 0.5 ? -tez : 4.5) * (sp ? +(o ? sp.orqa : sp.old) || 0 : 0);
      B2[o] += (Math.max(0, Math.abs(D2[o]) / (vP * (FZ.choqqiBoy || 0.12)) - 0.5) - B2[o]) * kB;
    }
    let tutunli = 0; sudralQadam(dt); uchqunQadam(dt); const tegib = xavf(mashina, xavfNat).yerda;      // tegib: 1 shina yerda, 0 mashina yonboshlab, shina yerni qo'yib yuborgan
    for (let i = 0; i < 4; i++) {
      const old = i < 2, o = old ? 0 : 1, f = G ? G[i].joy.z : (old ? 0.5 : -0.5) * C.baza, c = G ? G[i].joy.x : (i % 2 === 0 ? 0.5 : -0.5) * C.izEni;
      const yuk = h.yuk ? h.yuk[i] : 1, havoda = yuk < 0.02;                       // ko'tarilgan g'ildirak iz ham, tutun ham qoldirmaydi
      const nis = havoda ? 0 : (sirp ? Math.abs(old ? sirp.old : sirp.orqa) : yon > 0 ? 0.62 + 0.9 * yon : 0) * sekin, boyN = havoda ? 0 : B2[o], boy = chek(sp ? +(old ? sp.old : sp.orqa) || 0 : 0, 0, 1);
      const s0 = tegib * Math.pow(yum(chek((Math.hypot(nis, boyN) - I.sirp[0]) / (I.sirp[1] - I.sirp[0]), 0, 1)), 0.7);
      // U4: 1 bo'sh aylanyapti (tutunni orqaga otadi), -1 qulflangan, 0 yonga surilyapti. V4: shina yerda necha m/s sirpanyapti (tutun shundan)
      U4[i] = boyN > nis ? Math.sign(D2[o]) : 0; V4[i] = Math.hypot(nis * 0.13 * vP, D2[o]);
      const s = s0 * (U4[i] < 0 ? 1 : aralash(I.sekin, 1, chek((V4[i] - I.tezlik[0]) / (I.tezlik[1] - I.tezlik[0]), 0, 1))); S4[i] = s; X4[i] = h.x + cf * f - sf * c; Y4[i] = h.y + sf * f + cf * c;
      const cho = havoda ? 0 : tegib * Math.max(boy, yon);
      Q4[i] = s > 0.01 || cho > TT.changda ? yoldami(X4[i], Y4[i]) : true;
      const issiq = s > 0.01 && Q4[i] ? tegib * chek((V4[i] - TT.sirpanish[0]) / (TT.sirpanish[1] - TT.sirpanish[0]), 0, 1) * chek(yuk, 0, 1.4) : 0; T4[i] += (issiq - T4[i]) * (1 - Math.exp(-dt / TT.qizish[issiq > T4[i] ? 0 : 1]));
      C4[i] = Q4[i] ? (T4[i] > 0.02 ? Math.min(1, T4[i]) : 0) : chek((cho - TT.changda) / (1 - TT.changda), 0, 1);
      const bor = s > 0.01 && Q4[i];
      if (g4[i].faol || bor) izQadam(g4[i], X4[i], Y4[i], bor ? aralash(I.toq[0], I.toq[1], s) * Math.pow(chek(yuk, 0.2, 1.8), I.yuk) : 0, eni * aralash(I.eni[0], I.eni[1], Math.min(1, s * 1.4)));
      if (C4[i] > 0) tutunli++;
    }
    if (tutunli) {
      const orqaga = h.uzatma === -1 ? 1 : -1;
      for (let i = 0; i < 4; i++) {
        const k = C4[i]; if (!(k > 0)) continue;
        const yolda = Q4[i], A = yolda ? TT : CH, g = g4[i], aylan = U4[i] === 1;
        g.qoldiq += Math.min(A.tezlik, TT.jami / tutunli) * Math.pow(k, 0.8) * (U4[i] < 0 ? TT.qulfda : 1) * dt;
        while (g.qoldiq >= 1) {
          g.qoldiq -= 1;
          // joyida aylanayotgan g'ildirak: tashqi yonidan chiqib, tashqariga va orqaga ketadi; tormoz va yonga surilishda ortida qoladi
          const tash = i % 2 === 0 ? 1 : -1, ch = tash * aralash(TT.chetdan[0], TT.chetdan[1], r()), bo = (r() - 0.5) * 0.24;
          const boy = aylan ? TT.otilish * k * orqaga * aralash(0.4, 1.15, r()) : 0, yn = aylan ? tash * aralash(TT.yonga[0], TT.yonga[1], r()) * aralash(0.6, 1, k) : (r() - 0.5) * 2 * TT.yoyilish;
          qosh(yolda ? 0 : 1, X4[i] + cf * bo - sf * ch, Y4[i] + sf * bo + cf * ch, 0.1 + r() * 0.08,
            h.vx * TT.ergashish + cf * boy - sf * yn, h.vy * TT.ergashish + sf * boy + cf * yn, aralash(TT.kotarilish[0], TT.kotarilish[1], r()) * (yolda ? 1 : 0.8), k, A);
        }
      }
    }
    // o't olgandagi tutam: quvurdan ketma-ket chiqadi, boshida ko'proq
    if (egzozQoldi > 0) {
      const E = EFFEKT.egzoz;
      egzozAcc += E.soni / E.vaqt * dt * 1.6 * (egzozQoldi / E.soni);
      if (egzozAcc >= 1 || egzozQoldi < 1) {
        egzozAcc = 0; egzozQoldi -= 1;
        const f = -C.uzunlik / 2 - 0.05, c = -E.yon * -1 * C.en;       // yon manfiy: o'ngda (chapga musbat)
        qosh(2, h.x + cf * f - sf * c, h.y + sf * f + cf * c, E.balandlik - 0.14, h.vx * 0.6 - cf * E.tezlik * aralash(0.6, 1.2, r()) - sf * (r() - 0.5) * 0.4, h.vy * 0.6 - sf * E.tezlik * aralash(0.6, 1.2, r()) + cf * (r() - 0.5) * 0.4, 0.15 + r() * 0.35, 0.8, E);
      }
    }
    if (bargTirik || silkinlar.length || bargYangi) { bargYangi = false; urilishQadam(dt); }
    // bulutchalar harakati
    const so =Math.exp(-TT.ishqalanish * dt);
    tirik = 0;
    for (let j = 0; j < Z; j++) {
      if (z.t[j] <= 0) continue;
      z.t[j] += dt;
      if (z.t[j] >= z.T[j]) { z.t[j] = 0; continue; }
      tirik++;
      if (z.tur[j] === 3) {
        z.vh[j] -= EFFEKT.suv.ogirlik * dt; z.x[j] += z.vx[j] * dt; z.y[j] += z.vy[j] * dt; z.h[j] += z.vh[j] * dt; z.bur[j] += z.burV[j] * dt;
        if (z.h[j] < z.yer[j]) z.t[j] = 0;
        continue;
      }
      z.vx[j] *= so; z.vy[j] *= so; z.vh[j] = z.vh[j] * so + (z.tur[j] < 1.5 ? 0.08 : 0.3) * dt;
      z.x[j] += z.vx[j] * dt; z.y[j] += z.vy[j] * dt; z.h[j] += z.vh[j] * dt; z.bur[j] += z.burV[j] * dt;
    }
  }

  // ---------- har kadrda: videokartaga yuborish ----------
  const yangila = (a, bosh, soni, h) => { if (a.addUpdateRange) a.addUpdateRange(bosh * h, soni * h); a.needsUpdate = true; };
  let kadrN = 0;
  const pedal = pedalBelgi((oyin.sozlama.KLAVISH || {}).stsepleniye), bosilish = [0, 0, 0];
  function kadr(dt = 0) {
    const ph = mashina.h, mt = mashina.ichki && mashina.ichki.mt;
    bosilish[0] = mt && mt.pedal ? 1 : 0; bosilish[1] = ph.tormozPedal || 0; bosilish[2] = ph.gazPedal || 0;
    pedal.kadr(dt, ph.tezlik * 3.6, bosilish);
    if (izSon !== yozilgan) {
      const yangi = Math.min(N, izSon - yozilgan), b = (izSon - yangi) % N, bir = Math.min(yangi, N - b);
      yangila(aJoy, b, bir, 12); yangila(aIz, b, bir, 8);
      if (yangi > bir) { yangila(aJoy, 0, yangi - bir, 12); yangila(aIz, 0, yangi - bir, 8); }
      yozilgan = izSon; izMat.uniforms.uHozir.value = izSon; izGeo.setDrawRange(0, Math.min(izSon, N) * 6);
    }
    if ((kadrN++ & 31) === 0) yorugOl();
    let k = 0;
    for (let j = 0; j < Z; j++) {
      if (z.t[j] <= 0) continue;
      const u = z.t[j] / z.T[j], p = k * 4, o = aralash(z.r0[j], z.r1[j], 1 - Math.exp(-3.2 * u)) , kirish = Math.min(1, z.t[j] / 0.09);
      iJoy.array[p] = z.x[j]; iJoy.array[p + 1] = z.h[j] + o * (z.tur[j] < 1.5 ? 0.1 : 0.16); iJoy.array[p + 2] = -z.y[j]; iJoy.array[p + 3] = o;
      iHol.array[p] = z.a[j] * kirish * (u < 0.2 ? 1 : 1 - yum((u - 0.2) / 0.8)); iHol.array[p + 1] = z.bur[j]; iHol.array[p + 2] = z.tur[j]; iHol.array[p + 3] = z.yer[j];
      k++;
    }
    if (k) { yangila(iJoy, 0, k, 4); yangila(iHol, 0, k, 4); }
    tGeo.instanceCount = k; tTor.visible = k > 0 && korinadi; izTor.visible = izSon > 0 && korinadi;
    if (bargTirik || barg.visible) bargChiz();
    if (uchTirik || uTor.visible) uchqunChiz();
    barg.visible = bargTirik > 0 && korinadi;
    if (silkinlar.length) silkinChiz();
    siltan(dt); chiroq.kadr(dt);
  }
  // Bulutcha yorug'ligi: shu sahnada oq xira yuza qanday yoritilsa, o'sha. Quyosh chiroqdan olinadi, osmonniki (osmon tasviri va osmon chirog'i birga) bir marta o'lchanadi:
  // tepaga va to'rt yonga qaragan besh nuqta 5x1 nishonga chiziladi va o'qiladi. Kun vaqti o'zgarsagina qayta o'lchanadi.
  const hemi = scene.children.find(o => o.isHemisphereLight) || null, quyosh = shahar.csm && shahar.csm.lights[0];
  let olchov = null, muhit = null, muhitBelgi = '';
  function muhitOlch(E) {
    if (!olchov) {
      const nr = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], geo = new THREE.BufferGeometry(), joy = [], nor = [], idx = [];
      nr.forEach((n, i) => { joy.push(i, 0, 0, i + 1, 0, 0, i, 1, 0, i + 1, 1, 0); for (let k = 0; k < 4; k++) nor.push(...n); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); });
      geo.setAttribute('position', new THREE.Float32BufferAttribute(joy, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
      const s = new THREE.Scene(), h2 = new THREE.HemisphereLight(), m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }), cam = new THREE.OrthographicCamera(0, 5, 1, 0, 0.1, 5); cam.position.z = 2; m.name = 'yorug_olchov'; s.add(new THREE.Mesh(geo, m), h2);
      olchov = { s, h2, m, cam, nishon: new THREE.WebGLRenderTarget(5, 1, { type: THREE.HalfFloatType, depthBuffer: false }), b: new Uint16Array(20) };
    }
    const o = olchov, R = oyin.renderer, eskiN = R.getRenderTarget(), eskiT = R.toneMapping, eskiS = R.shadowMap.autoUpdate;
    o.s.environment = scene.environment; o.m.envMapIntensity = E; o.h2.color.copy(hemi.color); o.h2.groundColor.copy(hemi.groundColor); o.h2.intensity = hemi.intensity;
    try { R.toneMapping = THREE.NoToneMapping; R.shadowMap.autoUpdate = false; R.setRenderTarget(o.nishon); R.render(o.s, o.cam); R.readRenderTargetPixels(o.nishon, 0, 0, 5, 1, o.b); } finally { R.setRenderTarget(eskiN); R.toneMapping = eskiT; R.shadowMap.autoUpdate = eskiS; }
    const v = [0, 1, 2].map(i => { let y = 0; for (let k = 1; k < 5; k++) y += THREE.DataUtils.fromHalfFloat(o.b[k * 4 + i]) / 4; return (THREE.DataUtils.fromHalfFloat(o.b[i]) + y) / 2; });
    return v.every(x => Number.isFinite(x) && x > 0) ? v : null;
  }
  function yorugOl() {
    const q = quyosh ? [quyosh.color.r, quyosh.color.g, quyosh.color.b].map(v => v * quyosh.intensity / Math.PI) : [0.6, 0.6, 0.6], E = (shahar.env.mats[0] && shahar.env.mats[0].envMapIntensity) || 0.4;
    if (hemi) {
      const b = [hemi.intensity, hemi.color.r, hemi.color.b, quyosh ? quyosh.intensity : 0, E, scene.environment ? scene.environment.uuid : ''].join();
      if (b !== muhitBelgi) { muhitBelgi = b; try { muhit = muhitOlch(E); } catch (x) { muhit = null; } }
    }
    const o = muhit || (hemi ? [hemi.color.r, hemi.color.g, hemi.color.b].map(v => v * hemi.intensity * (1 + E) / Math.PI) : [0.3, 0.3, 0.3]);
    uT.uYorug.value.set(...q.map((v, i) => v * 0.62 + o[i] * 0.95)); uT.uSoya.value.set(...q.map((v, i) => v * 0.2 + o[i] * 0.75));
    uT.uTutun.value.set(...EFFEKT.tutun.rang); uT.uChang.value.set(...EFFEKT.chang.rang); uT.uEgzoz.value.set(...EFFEKT.egzoz.rang); uT.uSuv.value.set(...EFFEKT.suv.rang);
    uT.uYaqinda.value.set(...EFFEKT.yaqinda); uT.uYerdan.value = EFFEKT.yerdan; uT.uYassi.value = EFFEKT.tutun.yassi; uTuman.value = scene.fog ? scene.fog.density || 0 : 0; izMat.uniforms.uQora.value = EFFEKT.iz.qora;
    if (KO) { const { quyosh: a, osmon: b, yer: c } = KO.S.yorug, t = (KO.U.uToldir ? KO.U.uToldir.value : 1) / Math.PI; uT.uQ.value.set(a.r, a.g, a.b).divideScalar(Math.PI); uT.uO.value.set(b.r * 0.75 + c.r * 0.25, b.g * 0.75 + c.g * 0.25, b.b * 0.75 + c.b * 0.25).multiplyScalar(t); }
  }
  let korinadi = true; const chiroq = chiroqQur(oyin);      // tormoz va orqaga yurish chirog'i

  hodisa.on('urildi', m => { urildi(m); bargYangi = true; });
  hodisa.on('kotarildi', m => { if (m && m.tomon) aganTomon = m.tomon; }); hodisa.on('turdi', turdiChang); hodisa.on('agandi', agandi);
  hodisa.on('otOldi', () => { egzozQoldi = EFFEKT.egzoz.soni; egzozAcc = 1; });
  hodisa.on('qaytdi', () => { for (const g of g4) g.faol = false; T4.fill(0); });

  jonli = {
    holat: () => ({ nusxa: NUSXA, tutun: [...C4].map(v => +v.toFixed(2)), sirpanishMs: [...V4].map(v => +v.toFixed(1)), izBolak: Math.min(izSon, N), izJami: izSon, izFaol: g4.map(g => g.faol), zarra: tirik, uchqun: uchTirik, muhit, chizilgan: tGeo.instanceCount, sirpanish: [...S4].map(v => +v.toFixed(2)), yolda: [...Q4], pedal: pedal.holat(), barg: bargTirik, silkinish: silkinlar.length, siltanish: silt.t < UR.siltanish.davom, daraxt: daraxtlar.length / 3, chiroq: chiroq.holat() }),
    sachrat(x, y, vx, vy, vh, kuch) { qosh(3, x, y, 0.05, vx, vy, vh, kuch, EFFEKT.suv); },      // suv.js: bitta tomchi
    tozala() { izSon = yozilgan = 0; izGeo.setDrawRange(0, 0); izA.fill(0); aIz.needsUpdate = true; z.t.fill(0); for (const g of g4) { g.faol = false; g.qoldiq = 0; } egzozQoldi = 0; bg.bor.fill(0); bargTirik = 0; for (const s of silkinlar) s.t = 99; silt.t = 9; uq.t.fill(0); uchTirik = 0; kadr(); },
    urildi, daraxtTop, silkinlar,                         // faqat sinov
    korinsin(v) { korinadi = !!v; kadr(); },
    // JS narxi: n qadam va n kadr (mikrosekund). Holatni o'zgartiradi: faqat sinov uchun.
    narx(n = 600) { let t = performance.now(); for (let i = 0; i < n; i++) qadam(1 / 120); const q = (performance.now() - t) / n * 1000; t = performance.now(); for (let i = 0; i < n; i++) kadr(); return { qadamMks: +q.toFixed(2), kadrMks: +((performance.now() - t) / n * 1000).toFixed(2), n }; },
    qadam, kadr, oyin,                                    // faqat sinov: modulga berilgan o'yin obyekti (hodisa, model, sozlama)
  };
  oyin.effekt = jonli;
  return { kadr, qadam };
}
