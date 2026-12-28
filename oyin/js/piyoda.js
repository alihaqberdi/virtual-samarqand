// Piyoda yurish. F: mashinadan tushish va unga qayta o'tirish; WASD yoki strelka: yurish; W tez ikki marta (yoki Shift): yugurish;
// bo'sh joy: sakrash; E: yonidagi narsa bilan ish (oyin.piyoda.ish ro'yxati), hech narsa bo'lmasa salom; R: mashinasining yoniga qaytish.
// Faqat ?fizika=3&piyoda=1 da ulanadi (shartsiz ula() null qaytaradi). Boshqa modulga tegmaydi: haydash klavishlarini capture bosqichida ushlab qoladi, kamerani
// kadr oxirida o'zi qo'yadi (kabina.js dagi usul), mashinani boshqaruvning o'z tormoz klavishini sun'iy bosib to'xtatadi.
// Koordinata: xaritada x sharq, y shimol; sahnada (x, balandlik, -y). yon: 0 = sharq, musbat = soat miliga teskari (mashinadagidek).
import { heightAt } from '../../samarqand/js/terrain.js';

export const PIYODA = {
  // ---- qahramon ----
  model: null,                    // fayl (index.html ga nisbatan), masalan '../personaj/yigit.glb': metrda, yuzi +Z ga, bitta skelet. null: koddan yasalgan figura
  vaqtincha: true,                // koddan yasalgan figura do'kon manekenidek: bitta to'q rang, yuzi, sochi va kiyim rangi yo'q. model berilgach ishlatilmaydi
  maneken: { rang: 0x2b3040, xira: 0.62 },    // vaqtincha figuraning rangi va xiraligi (0 oynadek .. 1 butunlay xira)
  boy: 1.75,                      // m: fayldagi odam boshqa bo'yda chiqsa, shunga keltiriladi
  klip: { turish: 'turish', yurish: 'yurish', yugurish: 'yugurish', sakrash: 'sakrash', otirish: 'otirish', salom: 'salom' },      // o'yindagi nomi: fayldagi nomi
  // Klip joyida yuradi va yurish, yugurish tezligiga mos: bitta aylanishida o'tiladigan yo'l = tezlik × davomi. sakrash: 0-10 % depsinish, 10-80 % havoda, 80-100 % qo'nish.
  // ---- yurish ----
  yurish: 1.6, yugurish: 4.8,     // m/s
  tezlanish: 0.18, sekinlash: 0.2, // s: to'liq tezlikka chiqish va to'xtash
  burilish: 0.08, burilishTez: 13, // s: gavda yo'nalishga burilish vaqti; rad/s: bundan tez burilmaydi
  ikkiMarta: 260,                 // ms: W qo'yib yuborilib, shu vaqt ichida qayta bosilsa yuguradi
  radius: 0.27,                   // m: gavda doirasi, to'siqlarga shu uriladi
  sakrash: 3.4, tortish: 11.5,    // m/s va m/s²: sakrash balandligi sakrash² / (2 × tortish) = 0,50 m, havoda 0,59 s
  // ---- mashina ----
  chiqish: 0.47,                  // m: tushganda gavda o'rtasi mashina yonidan qancha narida
  eshik: 2.2, yonida: 1.2,        // m: eshikdan yoki kuzovdan shuncha yaqin bo'lsa F ishlaydi
  toxta: 0.09,                    // m/s: mashina shundan sekinlashganda tushadi
  tushishVaqti: 0.38, otirishVaqti: 0.45,    // s
  chayqal: 0.028,                 // rad: tushganda va o'tirganda kuzov shuncha tebranadi
  // ---- kamera ----
  kamera: {
    masofa: 4.0, yugurganda: 4.7, // m
    boy: 1.42, yelka: 0.32,       // m: qaraydigan nuqta yerdan shuncha baland, qahramondan shuncha o'ngda
    qiya: 0.16, past: -0.35, tepa: 1.05,     // rad: tepadan qarash burchagi (odatiy, eng pasti, eng tepasi)
    burchak: 55, yugurganBurchak: 59,        // gradus
    otish: 0.5,                   // s: mashina kamerasidan piyoda kamerasiga va orqaga
    sichqon: 0.0026,              // rad/piksel
    kutish: 1.2, qaytish: 0.95,   // s: sichqonchaga tegilmasa shuncha kutib, orqasiga qaytadi; rad/s: qaytishning eng katta tezligi
    chet: 0.02, chetTez: 1.9, chetVaqt: 1.6, // sichqoncha qulflanmaganda: oyna chetidagi shu ulushda kamera aylanaveradi (rad/s, s)
    engYaqin: 0.7, devor: 0.28,   // m
    qulf: true,                   // sichqonchani qulflab ko'rish (brauzer rad etsa, qulfsiz ishlayveradi)
  },
  yordam: 8,                      // s: birinchi tushganda klavishlar shuncha turadi
  tugma: { chiq: 'KeyF', ish: 'KeyE', qayt: 'KeyR', sakra: 'Space' },
  rang: { teri: 0xc4916a, soch: 0x17110e, kofta: 0x1f6f86, yoqa: 0x185a6e, shim: 0x283045, poyabzal: 0xe9e5db, taglik: 0x6f6d69, koz: 0x140f0d, lab: 0x9a6350 },
};

const chek = (v, a, b) => v < a ? a : v > b ? b : v, yumsha = (a, b, v) => { const t = chek((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const orala = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
const PI2 = Math.PI * 2, G = Math.PI / 180;

// ====================================================== figura ======================================================
// Oddiy bo'g'inli odam: bitta SkinnedMesh, 17 suyak, ranglari uchlarida. Yuzi +Z ga, chapi +X da. Kliplari shu yerda hisoblanadi: yurganda tayangan oyoq
// tanaga nisbatan aynan yurish tezligida orqaga ketadi (poshna, tag, barmoq uchi yerga navbat bilan tegadi), tizza ikki bo'g'inli hisobdan chiqadi.
const SON = 0.44, BOLDIR = 0.405, TOPIQ = 0.085, YELKA = 0.28, BILAK = 0.245;
const SUYAK = [                   // nomi, onasi, turgan holatdagi joyi
  ['tos', null, 0, 0.98, 0], ['bel', 'tos', 0, 1.07, -0.004], ['kokrak', 'bel', 0, 1.24, -0.008], ['boyin', 'kokrak', 0, 1.475, -0.014], ['bosh', 'boyin', 0, 1.555, -0.004],
  ['yelkaC', 'kokrak', 0.17, 1.425, -0.01], ['bilakC', 'yelkaC', 0.17, 1.145, -0.01], ['qolC', 'bilakC', 0.17, 0.9, -0.01],
  ['yelkaO', 'kokrak', -0.17, 1.425, -0.01], ['bilakO', 'yelkaO', -0.17, 1.145, -0.01], ['qolO', 'bilakO', -0.17, 0.9, -0.01],
  ['sonC', 'tos', 0.092, 0.93, 0], ['boldirC', 'sonC', 0.092, 0.49, 0], ['tovonC', 'boldirC', 0.092, 0.085, 0],
  ['sonO', 'tos', -0.092, 0.93, 0], ['boldirO', 'sonO', -0.092, 0.49, 0], ['tovonO', 'boldirO', -0.092, 0.085, 0],
];
const SI = Object.fromEntries(SUYAK.map((s, i) => [s[0], i])), JOY = Object.fromEntries(SUYAK.map(s => [s[0], [s[2], s[3], s[4]]]));

function tanaGeo(THREE, R, yuz = true) {      // yuz: false bo'lsa maneken (kapyushon, burun, soch, quloq, ko'z, qosh, og'iz yo'q)
  const pos = [], rang = [], si = [], sw = [], idx = [], c = new THREE.Color();
  const uch = (x, y, z, rg, a, b, w) => { pos.push(x, y, z); c.set(rg); rang.push(c.r, c.g, c.b); si.push(SI[a], SI[b || a], 0, 0); sw.push(1 - (w || 0), w || 0, 0, 0); };
  // H: halqalar [o'q bo'yicha joyi, markaz, markaz, yarim en, yarim chuqurlik, rang, suyak, ikkinchi suyak, uning ulushi]; oq 'y' (pastdan tepaga) yoki 'z' (orqadan oldinga)
  function quvur(H, n, oq = 'y', buk = null) {
    const b0 = pos.length / 3;
    H.forEach((h, j) => { for (let i = 0; i < n; i++) {
      const a = i / n * PI2; let x = h[1] + h[3] * Math.cos(a), t = h[2] + h[4] * Math.sin(a), p;
      if (oq === 'y') p = [x, h[0], t]; else p = [x, Math.max(0.002, t), h[0]];
      if (buk) p = buk(p, a, j, h) || p;
      uch(p[0], p[1], p[2], h[5], h[6], h[7], h[8]);
    } });
    for (let j = 0; j < H.length - 1; j++) for (let i = 0; i < n; i++) {
      const p = b0 + j * n + i, q = b0 + j * n + (i + 1) % n, r = p + n, s = q + n;
      if (oq === 'y') idx.push(p, r, q, r, s, q); else idx.push(p, q, r, r, q, s);
    }
    const oxir = b0 + (H.length - 1) * n, u = oq === 'y' ? 1 : 0;                                // ikki uchi yopiladi: poshna va barmoq uchidan narigi yoq ko'rinmasin
    for (let i = 1; i < n - 1; i++) idx.push(b0, b0 + i + 1 - u, b0 + i + u, oxir, oxir + i + u, oxir + i + 1 - u);
  }
  const dona = (x, y, z, rx, ry, rz, rg, suyak, n = 8, m = 6) => quvur(Array.from({ length: m + 1 }, (_, j) => { const a = -Math.PI / 2 + Math.PI * j / m, k = Math.max(0.02, Math.cos(a)); return [y + ry * Math.sin(a), x, z, rx * k, rz * k, rg, suyak]; }), n);

  // gavda: shim beli, keyin kofta (etagi shimning ustiga tushadi)
  quvur([[0.835, 0, -0.004, 0.05, 0.05, R.shim, 'tos'], [0.862, 0, -0.006, 0.135, 0.098, R.shim, 'tos'], [0.93, 0, -0.01, 0.166, 0.118, R.shim, 'tos'], [1.0, 0, -0.004, 0.158, 0.108, R.shim, 'tos'], [1.03, 0, -0.004, 0.12, 0.08, R.shim, 'tos']], 16);
  quvur([[0.945, 0, -0.006, 0.12, 0.085, R.yoqa, 'tos'], [0.945, 0, -0.006, 0.176, 0.126, R.yoqa, 'tos'], [0.975, 0, -0.005, 0.174, 0.125, R.yoqa, 'tos', 'bel', 0.15], [0.975, 0, -0.005, 0.176, 0.128, R.kofta, 'tos', 'bel', 0.15],
    [1.03, 0, -0.004, 0.172, 0.126, R.kofta, 'tos', 'bel', 0.5], [1.1, 0, -0.004, 0.168, 0.122, R.kofta, 'bel'], [1.17, 0, -0.006, 0.172, 0.123, R.kofta, 'bel', 'kokrak', 0.4], [1.25, 0, -0.008, 0.174, 0.128, R.kofta, 'kokrak'],
    [1.33, 0, -0.01, 0.181, 0.128, R.kofta, 'kokrak'], [1.4, 0, -0.014, 0.176, 0.114, R.kofta, 'kokrak'], [1.445, 0, -0.016, 0.142, 0.094, R.kofta, 'kokrak'], [1.475, 0, -0.016, 0.098, 0.078, R.kofta, 'kokrak'], [1.495, 0, -0.014, 0.07, 0.066, R.yoqa, 'kokrak', 'boyin', 0.4], [1.49, 0, -0.012, 0.05, 0.05, R.yoqa, 'kokrak', 'boyin', 0.4]], 18);
  if (yuz) dona(0, 1.468, -0.082, 0.098, 0.052, 0.05, R.yoqa, 'kokrak', 12, 7);                                                   // orqasida kapyushon
  quvur([[1.46, 0, -0.012, 0.053, 0.056, R.teri, 'kokrak', 'boyin', 0.6], [1.51, 0, -0.008, 0.05, 0.054, R.teri, 'boyin'], [1.57, 0, -0.004, 0.052, 0.058, R.teri, 'boyin', 'bosh', 0.7]], 12);

  // bosh: iyakdan tepagacha; burni oldingi o'rta uchni tortib chiqariladi
  const BOSH = [[1.522, 0, 0.034, 0.018, 0.02], [1.53, 0, 0.03, 0.038, 0.044], [1.553, 0, 0.022, 0.055, 0.066], [1.585, 0, 0.013, 0.066, 0.083], [1.615, 0, 0.008, 0.072, 0.09], [1.645, 0, 0.004, 0.0755, 0.095], [1.675, 0, 0, 0.0765, 0.097], [1.705, 0, -0.003, 0.071, 0.09], [1.73, 0, -0.005, 0.055, 0.07], [1.747, 0, -0.006, 0.03, 0.038], [1.752, 0, -0.006, 0.003, 0.004]];
  quvur(BOSH.map(h => [...h, R.teri, 'bosh']), 16, 'y', (p, a, j) => !yuz ? null : j === 4 && Math.abs(a - Math.PI / 2) < 0.01 ? [p[0], p[1] - 0.004, p[2] + 0.02] : j === 5 && Math.abs(a - Math.PI / 2) < 0.01 ? [p[0], p[1], p[2] + 0.009] : null);
  // soch: boshning kattaroq nusxasi; soch chizig'idan pastdagi uchlari terining tagiga yashirinadi (oldida peshona, yonida quloq, orqada gardan)
  if (yuz) quvur(BOSH.slice(2).map((h, j) => [h[0] + (j > 5 ? 0.012 : 0), h[1], h[2] - 0.004, h[3] + 0.011, h[4] + 0.011, R.soch, 'bosh']), 20, 'y', (p, a) => {
    const old = Math.sin(a), chiziq = old > 0 ? 1.632 + 0.066 * Math.pow(old, 0.7) : 1.632 - 0.07 * Math.pow(-old, 0.8);
    return p[1] < chiziq ? [p[0] * 0.8, p[1], p[2] * 0.8] : null;
  });
  for (const s of yuz ? [1, -1] : []) {
    dona(s * 0.077, 1.63, -0.006, 0.011, 0.03, 0.019, R.teri, 'bosh', 7, 5);                                                // quloq
    dona(s * 0.03, 1.648, 0.0905, 0.0115, 0.0065, 0.006, R.koz, 'bosh', 6, 4); dona(s * 0.031, 1.668, 0.092, 0.018, 0.0036, 0.006, R.soch, 'bosh', 6, 4);      // ko'z, qosh
  }
  if (yuz) dona(0, 1.579, 0.0925, 0.021, 0.0042, 0.005, R.lab, 'bosh', 6, 4);

  for (const [q, s] of [['C', 1], ['O', -1]]) {
    const x = s * 0.17, Y = 'yelka' + q, B = 'bilak' + q, Q = 'qol' + q, S = 'son' + q, L = 'boldir' + q, T = 'tovon' + q, h = s * 0.092;
    quvur([[0.886, x, -0.01, 0.026, 0.028, R.yoqa, B], [0.886, x, -0.01, 0.036, 0.039, R.yoqa, B], [0.918, x, -0.01, 0.037, 0.04, R.yoqa, B], [0.918, x, -0.01, 0.041, 0.044, R.kofta, B], [1.0, x, -0.01, 0.043, 0.047, R.kofta, B], [1.095, x, -0.01, 0.047, 0.05, R.kofta, B, Y, 0.12],
      [1.145, x, -0.01, 0.048, 0.051, R.kofta, B, Y, 0.5], [1.195, x, -0.01, 0.05, 0.053, R.kofta, B, Y, 0.88], [1.29, x, -0.01, 0.054, 0.059, R.kofta, Y], [1.37, x - s * 0.004, -0.01, 0.059, 0.066, R.kofta, Y], [1.42, x - s * 0.012, -0.011, 0.058, 0.066, R.kofta, Y, 'kokrak', 0.3],
      [1.452, x - s * 0.03, -0.012, 0.045, 0.054, R.kofta, Y, 'kokrak', 0.6], [1.468, x - s * 0.055, -0.013, 0.012, 0.02, R.kofta, 'kokrak']], 12);
    // qo'l: kaft va yarim bukilgan barmoqlar, bosh barmoq
    quvur([[0.735, x - s * 0.012, 0.012, 0.006, 0.012, R.teri, Q], [0.752, x - s * 0.01, 0.01, 0.014, 0.03, R.teri, Q], [0.79, x - s * 0.004, 0.002, 0.017, 0.039, R.teri, Q], [0.835, x, -0.006, 0.018, 0.041, R.teri, Q], [0.87, x, -0.01, 0.02, 0.031, R.teri, Q], [0.9, x, -0.01, 0.022, 0.026, R.teri, Q, B, 0.5]], 9);
    quvur([[0.785, x - s * 0.006, 0.043, 0.006, 0.007, R.teri, Q], [0.808, x - s * 0.004, 0.041, 0.0105, 0.0115, R.teri, Q], [0.85, x, 0.02, 0.012, 0.015, R.teri, Q]], 6);
    // oyoq: shim pochasidan songacha
    quvur([[0.098, h, -0.004, 0.034, 0.04, R.shim, L], [0.098, h, -0.004, 0.051, 0.062, R.shim, L], [0.16, h, -0.006, 0.05, 0.06, R.shim, L], [0.27, h, -0.012, 0.055, 0.064, R.shim, L], [0.36, h, -0.012, 0.059, 0.069, R.shim, L], [0.44, h, -0.004, 0.058, 0.066, R.shim, L, S, 0.15],
      [0.49, h, 0.002, 0.059, 0.067, R.shim, L, S, 0.5], [0.54, h, 0.002, 0.062, 0.07, R.shim, L, S, 0.85], [0.65, h, 0, 0.071, 0.08, R.shim, S], [0.77, h, -0.002, 0.081, 0.092, R.shim, S], [0.86, h, -0.004, 0.085, 0.1, R.shim, S, 'tos', 0.25], [0.93, h, -0.006, 0.08, 0.1, R.shim, S, 'tos', 0.6], [0.97, h * 0.95, -0.006, 0.05, 0.07, R.shim, 'tos']], 12);
    // poyabzal: tagligi, keyin ustki qismi
    quvur([[-0.082, h, 0.014, 0.012, 0.012, R.taglik, T], [-0.074, h, 0.014, 0.034, 0.017, R.taglik, T], [-0.03, h, 0.014, 0.041, 0.017, R.taglik, T], [0.04, h, 0.013, 0.043, 0.016, R.taglik, T], [0.11, h, 0.013, 0.05, 0.015, R.taglik, T], [0.165, h - s * 0.004, 0.015, 0.041, 0.014, R.taglik, T], [0.197, h - s * 0.008, 0.02, 0.014, 0.01, R.taglik, T]], 12, 'z');
    quvur([[-0.079, h, 0.05, 0.014, 0.02, R.poyabzal, T], [-0.07, h, 0.056, 0.032, 0.044, R.poyabzal, T], [-0.03, h, 0.062, 0.038, 0.052, R.poyabzal, T], [0.025, h, 0.058, 0.04, 0.05, R.poyabzal, T], [0.07, h, 0.044, 0.044, 0.038, R.poyabzal, T], [0.12, h, 0.034, 0.047, 0.029, R.poyabzal, T], [0.165, h - s * 0.004, 0.03, 0.038, 0.022, R.poyabzal, T], [0.194, h - s * 0.008, 0.026, 0.012, 0.01, R.poyabzal, T]], 12, 'z');
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(rang, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Kalitlar orasidan silliq, oshib ketmaydigan egri chiziq (Fritsch-Carlson). K: [[faza, qiymat], ...], davriy: faza 0..1 aylanadi
function egri(K) {
  const X = [], Y = [], n0 = K.length - 1;                       // birinchi va oxirgi kalit bitta nuqta (0 va 1)
  X.push(K[n0 - 1][0] - 1, ...K.map(k => k[0]), K[1][0] + 1); Y.push(K[n0 - 1][1], ...K.map(k => k[1]), K[1][1]);
  const n = X.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return f => { f -= Math.floor(f); let i = 0; while (i < n - 2 && f > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (f - X[i]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * m[i + 1]; };
}

// Tayangan oyoq: poshna, tag o'rtasi va barmoq uchi yerda. a: oyoq kaftining qiyaligi (musbat: uchi tepada), zt: poshnaning yerdagi joyi. To'piqning [z, y] si
const TAG = 0.055, PANJA = 0.125, UCHI = 0.19, UCHB = 0.012, A1 = Math.atan2(UCHB, UCHI - PANJA), UZ = Math.hypot(UCHI - PANJA, UCHB);
function tayanch(a, zt) {
  const c = Math.cos(a), s = Math.sin(a), bur = (z, y) => [z * c - y * s, z * s + y * c];
  if (a >= 0) { const r = bur(TAG, TOPIQ); return [zt + r[0], r[1]]; }
  if (a > -A1) { const r = bur(-PANJA, TOPIQ); return [zt + TAG + PANJA + r[0], r[1]]; }
  const r = bur(-UCHI, TOPIQ - UCHB); return [zt + TAG + PANJA + UZ + r[0], r[1]];
}
// Bitta oyoqning yo'li: q.D gacha tayanadi, keyin havoda oldinga o'tadi. Qaytaradi: faza -> [z, y, qiyalik]
function qadamYoli(q, yol) {
  const qiya = egri(q.qiya), tur = f => tayanch(qiya(f) * G, q.old - yol * f), e = 1e-4;
  const a = tur(q.D), a0 = tur(q.D - e), b = tur(0), b1 = tur(e), W = 1 - q.D, ma = [(a[0] - a0[0]) / e * W, (a[1] - a0[1]) / e * W], mb = [(b1[0] - b[0]) / e * W, (b1[1] - b[1]) / e * W];
  return f => {
    f -= Math.floor(f);
    if (f <= q.D) { const r = tur(f); return [r[0], r[1], qiya(f)]; }
    const t = (f - q.D) / W, t2 = t * t, t3 = t2 * t, h = i => (2 * t3 - 3 * t2 + 1) * a[i] + (t3 - 2 * t2 + t) * ma[i] * q.uchish + (3 * t2 - 2 * t3) * b[i] + (t3 - t2) * mb[i] * q.qonish;
    return [h(0), h(1) + q.kotar * Math.pow(Math.sin(Math.PI * Math.pow(t, q.kotarJoy)), 2), qiya(f)];
  };
}

export const YURISH = {           // bitta aylanish (chap va o'ng qadam). qiya: oyoq kaftining qiyaligi, gradus
  yurish: { T: 0.92, D: 0.6, old: 0.27, qiya: [[0, 17], [0.07, 2], [0.13, 0], [0.33, 0], [0.48, -20], [0.6, -57], [0.7, -50], [0.84, 2], [0.94, 17], [1, 17]], uchish: 1, qonish: 0.6, kotar: 0.015, kotarJoy: 0.9,
    x: 0.078, buk: 0.02, tosB: 6, tosO: 3.2, yon: 0.017, kokB: 5, egil: 3.5, yelka: 23, yelkaO: 2, tirsak: [13, 15], ich: 6, ochiq: 7 },
  yugurish: { T: 0.64, D: 0.29, old: 0.23, qiya: [[0, 7], [0.045, 0], [0.12, 0], [0.2, -22], [0.29, -58], [0.4, -78], [0.58, -52], [0.8, 0], [0.93, 9], [1, 7]], uchish: 0.75, qonish: 0.55, kotar: 0.27, kotarJoy: 0.8,
    x: 0.05, buk: 0.036, tosB: 9, tosO: 4, yon: 0.008, kokB: 9, egil: 11, yelka: 40, yelkaO: -8, tirsak: [84, 22], ich: 24, ochiq: 9 },
};

export function figuraQur(THREE, R = PIYODA.rang) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), EU = new THREE.Euler();
  const burchak = (b, tartib = 'XYZ') => Q().setFromEuler(EU.set((b ? b[0] : 0) * G, (b ? b[1] : 0) * G, (b ? b[2] : 0) * G, tartib)), PAST = V(0, -1, 0), son = { cho: 0 };
  // Ikki bo'g'in: bosh nuqtadan uch nuqtaga, bukilgan joyi qutb tomonga qaraydi. Ikki bo'lakning yo'nalishini beradi
  function ik(b, u, qutb, L1, L2) {
    const e = u.clone().sub(b); let m = e.length(); e.divideScalar(m); const eng = (L1 + L2) * 0.9995;
    if (m > eng) { son.cho = Math.max(son.cho, m - eng); m = eng; }
    const k = qutb.clone().addScaledVector(e, -qutb.dot(e)).normalize(), a = (L1 * L1 - L2 * L2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const t = e.clone().multiplyScalar(a).addScaledVector(k, h), d2 = e.clone().multiplyScalar(m).sub(t).normalize();
    return [Q().setFromUnitVectors(PAST, t.normalize()), Q().setFromUnitVectors(PAST, d2)];
  }
  const joy = n => V(...JOY[n]), farq = (a, b) => joy(a).sub(joy(b));
  // p: tos [x, y, z] (balandligi yerdan), tosB, bel, kokrak, boyin, bosh, yelkaC.., bilakC.., qolC..: mahalliy burilish (gradus); oyoqC, oyoqO: [x, y, z, qiyalik, yon] to'piq;
  // kaftC, kaftO: [x, y, z] bilagining uchi shu joyga boradi, tirsakC, tirsakO: tirsak qaragan tomon
  function holat(p) {
    const o = {}, qT = burchak(p.tosB, 'YXZ'), tP = V(...p.tos), qB = qT.clone().multiply(o.bel = burchak(p.bel)), qK = qB.clone().multiply(o.kokrak = burchak(p.kokrak));
    o.tos = qT; o.boyin = burchak(p.boyin); o.bosh = burchak(p.bosh);
    const kP = tP.clone().add(farq('bel', 'tos').applyQuaternion(qT)).add(farq('kokrak', 'bel').applyQuaternion(qB));
    for (const q of ['C', 'O']) {
      const s = q === 'C' ? 1 : -1;
      if (p['kaft' + q]) {
        const b = kP.clone().add(farq('yelka' + q, 'kokrak').applyQuaternion(qK)), [a1, a2] = ik(b, V(...p['kaft' + q]), V(...(p['tirsak' + q] || [s * 0.5, -1, -0.4])), YELKA, BILAK);
        o['yelka' + q] = qK.clone().invert().multiply(a1); o['bilak' + q] = a1.clone().invert().multiply(a2);
      } else { o['yelka' + q] = burchak(p['yelka' + q]); o['bilak' + q] = burchak(p['bilak' + q]); }
      o['qol' + q] = burchak(p['qol' + q]);
      const f = p['oyoq' + q], b = tP.clone().add(farq('son' + q, 'tos').applyQuaternion(qT)), [a1, a2] = ik(b, V(f[0], f[1], f[2]), V(Math.sin((f[4] || 0) * G) * 0.7, 0.1, 1), SON, BOLDIR);
      o['son' + q] = qT.clone().invert().multiply(a1); o['boldir' + q] = a1.clone().invert().multiply(a2);
      o['tovon' + q] = a2.clone().invert().multiply(Q().setFromEuler(EU.set(-(f[3] || 0) * G, (f[4] || 0) * G, 0, 'YXZ')));
    }
    return { q: o, tos: p.tos };
  }
  function klip(nom, davom, n, f) {
    const vaqt = [], q = {}, t = []; for (const s of SUYAK) q[s[0]] = [];
    for (let i = 0; i <= n; i++) { const h = holat(f(i / n)); vaqt.push(davom * i / n); t.push(...h.tos); for (const s in q) q[s].push(h.q[s].x, h.q[s].y, h.q[s].z, h.q[s].w); }
    return new THREE.AnimationClip(nom, davom, [new THREE.VectorKeyframeTrack('tos.position', vaqt, t), ...Object.keys(q).map(s => new THREE.QuaternionKeyframeTrack(s + '.quaternion', vaqt, q[s]))]);
  }

  // yurish va yugurish: tos balandligi oyoqlar yetadigan qilib o'zi topiladi
  function yuradigan(nom, tezlik) {
    const q = YURISH[nom], yol = qadamYoli(q, tezlik * q.T), orta = q.D / 2, tebr = f => (nom === 'yurish' ? 1 : -1) * q.buk * Math.cos(4 * Math.PI * (f - orta));
    let asos = 0.925;             // son bo'g'inining o'rtacha balandligi
    for (let i = 0; i < 200; i++) { const [z, y] = yol(i / 200); for (const k of [0, 0.5]) { const u = Math.sqrt(Math.max(0, Math.pow((SON + BOLDIR) * 0.992, 2) - z * z - 0.0009)); asos = Math.min(asos, y + u - tebr(i / 200 + k)); } }
    return klip(nom, q.T, 48, f => {
      const c = Math.cos(PI2 * f), qc = Math.cos(PI2 * (f - orta)), L = yol(f), O = yol(f + 0.5), yC = -q.yelka * c + q.yelkaO, yO = q.yelka * c + q.yelkaO, kb = (q.kokB + q.tosB) * c / 2;
      const tir = y => -(q.tirsak[0] + q.tirsak[1] * (0.5 + 0.5 * (y - q.yelkaO) / q.yelka));
      return {
        tos: [q.yon * qc, asos + 0.05 + tebr(f), 0], tosB: [0, -q.tosB * c, q.tosO * qc], bel: [q.egil * 0.45, kb, -q.tosO * qc * 0.7], kokrak: [q.egil * 0.55, kb, -q.tosO * qc * 0.5], boyin: [-q.egil * 0.4, -q.kokB * c * 0.5, 0], bosh: [-q.egil * 0.45, -q.kokB * c * 0.5, q.tosO * qc * 0.2],
        yelkaC: [-yC, 0, q.ochiq], yelkaO: [-yO, 0, -q.ochiq], bilakC: [tir(yC), -q.ich, 0], bilakO: [tir(yO), q.ich, 0], qolC: [-6, 0, 4], qolO: [-6, 0, -4],
        oyoqC: [q.x, L[1], L[0], L[2], 5], oyoqO: [-q.x, O[1], O[0], O[2], -5],
      };
    });
  }
  const TIK = { oyoqC: [0.1, TOPIQ, 0.02, 0, 10], oyoqO: [-0.102, TOPIQ, -0.025, 0, -12] };
  const turgan = (nafas, boshi = 0) => ({ tos: [0.012, 0.973 + 0.003 * nafas, 0], tosB: [0, 2, 1.2], bel: [1 - 0.4 * nafas, -1, -0.8], kokrak: [2.4 - 1.5 * nafas, -1, -0.6], boyin: [-1.6 + 0.8 * nafas, boshi * 0.4, 0], bosh: [-1 + 0.4 * nafas, boshi * 0.6, 0],
    yelkaC: [3 + 0.8 * nafas, 0, 7 + 1.1 * nafas], yelkaO: [1 + 0.8 * nafas, 0, -7.5 - 1.1 * nafas], bilakC: [-13 - 1.5 * nafas, -8, 0], bilakO: [-15 - 1.5 * nafas, 8, 0], qolC: [-5, 0, 3], qolO: [-5, 0, -3], ...TIK });
  const turish = klip('turish', 7.2, 48, t => turgan(Math.sin(PI2 * t * 2), 7 * Math.sin(PI2 * t) + 3 * Math.sin(PI2 * 3 * t)));
  const ora = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], s = yumsha(a[0], b[0], t), r = {}; for (const k in a[1]) r[k] = a[1][k].map((v, j) => v + (b[1][k][j] - v) * s); return r; };
  // sakrash: cho'kib depsinadi, havoda tizzasi yig'iladi, oyog'i yerni izlab uzayadi, qo'nganda cho'kadi. Balandlikni fizika beradi (tos yerga nisbatan emas, gavdaga nisbatan)
  const s0 = turgan(0), havo = (o) => ({ ...s0, ...o });
  const sakrash = klip('sakrash', 0.86, 40, t => ora([
    [0, havo({ tos: [0, 0.89, 0], bel: [8, 0, 0], kokrak: [8, 0, 0], yelkaC: [28, 0, 12], yelkaO: [28, 0, -12], bilakC: [-30, -8, 0], bilakO: [-30, 8, 0] })],
    [0.1, havo({ tos: [0, 0.99, 0.01], bel: [2, 0, 0], kokrak: [2, 0, 0], yelkaC: [-42, 0, 16], yelkaO: [-34, 0, -16], bilakC: [-46, -8, 0], bilakO: [-46, 8, 0], oyoqC: [0.09, 0.15, -0.02, -38, 6], oyoqO: [-0.09, 0.16, -0.06, -42, -6] })],
    [0.42, havo({ tos: [0, 0.98, 0], bel: [8, 0, 0], kokrak: [7, 0, 0], boyin: [-6, 0, 0], bosh: [-6, 0, 0], yelkaC: [-30, 0, 30], yelkaO: [-20, 0, -30], bilakC: [-52, -12, 0], bilakO: [-52, 12, 0], oyoqC: [0.1, 0.34, 0.16, -8, 6], oyoqO: [-0.1, 0.3, -0.1, -34, -6] })],
    [0.8, havo({ tos: [0, 0.975, 0], bel: [4, 0, 0], kokrak: [4, 0, 0], yelkaC: [-8, 0, 26], yelkaO: [-4, 0, -26], bilakC: [-34, -10, 0], bilakO: [-34, 10, 0], oyoqC: [0.1, 0.1, 0.09, 4, 8], oyoqO: [-0.1, 0.1, -0.03, -6, -8] })],
    [0.88, havo({ tos: [0, 0.865, -0.01], bel: [12, 0, 0], kokrak: [10, 0, 0], boyin: [-8, 0, 0], bosh: [-8, 0, 0], yelkaC: [10, 0, 22], yelkaO: [8, 0, -22], bilakC: [-34, -10, 0], bilakO: [-34, 10, 0], oyoqC: [0.1, TOPIQ, 0.08, 0, 9], oyoqO: [-0.1, TOPIQ, -0.03, 0, -9] })],
    [1, s0]], t));
  // otirish: 0,45 m li supaga o'tiradi (oxirgi holatida qoladi); salom: o'ng qo'li ko'ksiga boradi, boshi egiladi
  const otirish = klip('otirish', 0.9, 24, t => ora([[0, s0], [0.45, { ...s0, tos: [0, 0.78, -0.12], bel: [18, 0, 0], kokrak: [14, 0, 0], boyin: [-12, 0, 0], yelkaC: [-22, 0, 12], yelkaO: [-22, 0, -12], bilakC: [-32, -12, 0], bilakO: [-32, 12, 0] }],
    [1, { ...s0, tos: [0, 0.56, -0.2], bel: [4, 0, 0], kokrak: [6, 0, 0], boyin: [-3, 0, 0], yelkaC: [-26, 0, 10], yelkaO: [-26, 0, -10], bilakC: [-48, -16, 0], bilakO: [-48, 16, 0], oyoqC: [0.13, TOPIQ, 0.24, 0, 12], oyoqO: [-0.13, TOPIQ, 0.22, 0, -12] }]], t));
  const salom = klip('salom', 1.75, 42, t => {
    const k = yumsha(0, 0.2, t) * (1 - yumsha(0.74, 1, t)), e = yumsha(0.08, 0.34, t) * (1 - yumsha(0.6, 0.9, t)), p = turgan(Math.sin(PI2 * t) * 0.5), tin = [-0.255, 0.93, 0.03];
    const y = yumsha(0, 1, k); p.bel = [1 + 5 * e, -1, -0.8]; p.kokrak = [2.4 + 6 * e, -1, -0.6]; p.boyin = [-1.6 + 7 * e, 0, 0]; p.bosh = [-1 + 9 * e, 0, 0];
    p.kaftO = [tin[0] + (-0.075 - tin[0]) * y, tin[1] + (1.26 - tin[1]) * y - 0.02 * e, tin[2] + (0.165 - tin[2]) * y + 0.1 * Math.sin(Math.PI * y) + 0.03 * e]; p.tirsakO = [-1, -0.7, -0.35]; p.qolO = [-5 * (1 - y), 0, -3 + 40 * y];
    return p;
  });
  const kliplar = { turish, yurish: yuradigan('yurish', PIYODA.yurish), yugurish: yuradigan('yugurish', PIYODA.yugurish), sakrash, otirish, salom };

  const suyaklar = {}, royxat = SUYAK.map(([nom, ona, x, y, z]) => { const b = new THREE.Bone(); b.name = nom; suyaklar[nom] = b; const o = ona ? JOY[ona] : [0, 0, 0]; b.position.set(x - o[0], y - o[1], z - o[2]); if (ona) suyaklar[ona].add(b); return b; });
  const manek = PIYODA.vaqtincha, geo = tanaGeo(THREE, manek ? Object.fromEntries(Object.keys(R).map(k => [k, PIYODA.maneken.rang])) : R, !manek), obj = new THREE.Group();
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ name: 'qahramon', vertexColors: true, roughness: manek ? PIYODA.maneken.xira : 0.84, metalness: 0 }));      // nomi shart: sifat3/qor.js nomsiz materialni qor rangiga bo'yaydi
  mesh.name = 'odam'; mesh.add(royxat[0]); mesh.bind(new THREE.Skeleton(royxat)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; obj.add(mesh);
  return { obj, mesh, suyaklar, kliplar, uchburchak: geo.index.count / 3, uch: geo.attributes.position.count, chozilish: son.cho };
}

// Fayldan kelgan qahramon: bo'yi keltiriladi, kliplari nomi bo'yicha olinadi, yo'g'i ro'yxatda aytiladi
async function modelOl(THREE, S) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), g = await new GLTFLoader().loadAsync(S.model), obj = new THREE.Group(), kliplar = {};
  const q = new THREE.Box3().setFromObject(g.scene), boy = q.max.y - q.min.y; if (Math.abs(boy - S.boy) > 0.12) g.scene.scale.multiplyScalar(S.boy / boy);
  obj.add(g.scene); let n = 0, mesh = null;
  g.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; mesh = mesh || o; n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  for (const k in S.klip) { const c = g.animations.find(a => a.name === S.klip[k]); if (c) kliplar[k] = c; }
  return { obj, mesh, kliplar, uchburchak: n };
}

// Kliplarni o'ynatish: turish, yurish va yugurish tezlikka qarab aralashadi (yurish va yugurish bitta fazada yuradi: oyoqlari chalkashmaydi), qolgani ustiga qo'yiladi
export function oynatgich(THREE, F, S = PIYODA) {
  const mikser = new THREE.AnimationMixer(F.obj), A = {}, yol = {};
  for (const k in F.kliplar) { const a = A[k] = mikser.clipAction(F.kliplar[k]); a.enabled = true; a.play(); a.setEffectiveWeight(k === 'turish' ? 1 : 0); if (k !== 'turish') a.paused = true; }
  for (const k of ['yurish', 'yugurish']) if (A[k]) yol[k] = S[k] * A[k].getClip().duration;
  let faza = 0, bir = null, birN = null, birV = 0, birO = 0, sak = 0;      // bir: bir martalik klip (salom, otirish); birN: so'nayotgani ham; birV, birO: vaqti va ulushi; sak: sakrash ulushi
  return {
    mikser, A, get faza() { return faza; }, get bir() { return bir; },
    boshla(nom) { if (!A[nom]) return false; if (birN && birN !== nom) A[birN].setEffectiveWeight(0); bir = birN = nom; birV = 0; return true; }, toxtat() { bir = null; },
    // v: haqiqiy tezlik (m/s); havo: null yoki sakrash klipining joyi 0..1; qoladi: bir martalik klip oxirgi holatida qoladi
    yangila(dt, v, havo, qoladi = false) {
      const yug = A.yugurish ? yumsha(2.1, 4.1, v) : 0, tin = 1 - yumsha(0.06, 0.55, v);
      if (v > 0.02 && A.yurish) { const m = yol.yugurish ? yol.yurish + (yol.yugurish - yol.yurish) * yug : yol.yurish; faza = (faza + v * dt / m) % 1; }
      else if (tin >= 1) faza = 0.12;                                                                                       // to'xtadi: keyingi qadam oyoq yerda turgan joyidan boshlanadi
      for (const k of ['yurish', 'yugurish']) if (A[k]) A[k].time = faza * A[k].getClip().duration;
      sak += ((havo === null ? 0 : 1) - sak) * (1 - Math.exp(-dt / (havo === null ? 0.07 : 0.03))); if (havo !== null && A.sakrash) A.sakrash.time = Math.min(havo, 0.999) * A.sakrash.getClip().duration;
      if (bir) { const d = A[bir].getClip().duration; birV += dt; A[bir].time = Math.min(birV, d * 0.999); if (birV >= d - 0.18 && !qoladi || v > 0.5) bir = null; }
      birO += ((bir ? 1 : 0) - birO) * (1 - Math.exp(-dt / 0.07)); if (birO < 0.002 && !bir) { birO = 0; birN = null; }
      const q = (1 - sak) * (1 - birO), w = { turish: tin * q, yurish: (1 - tin) * (1 - yug) * q, yugurish: (1 - tin) * yug * q, sakrash: sak };
      for (const k in A) A[k].setEffectiveWeight(k in w ? w[k] : k === birN ? birO * (1 - sak) : 0);
      mikser.update(dt);
    },
  };
}

function soyaYasa(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,0.62)'); r.addColorStop(0.45, 'rgba(0,0,0,0.34)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ name: 'qahramon_soyasi', map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
  m.name = 'piyoda_soyasi'; m.visible = false; m.renderOrder = 3; return m;
}

// ====================================================== o'yin ======================================================
export async function ula(oyin) {
  if (new URLSearchParams(location.search).get('piyoda') !== '1') return null;      // faqat ?fizika=3&piyoda=1 da: hali sinalmagan
  const { THREE, scene, camera, T, hodisa } = oyin, S = PIYODA, K = S.kamera, M = oyin.mashina, KL = oyin.sozlama.KLAVISH || {};
  oyin.sozlama.PIYODA = S;
  const F = S.model ? await modelOl(THREE, S).catch(x => { console.warn('Qahramon fayli ochilmadi, oddiy figura turadi', x); return figuraQur(THREE); }) : figuraQur(THREE);
  F.obj.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) oyin.shahar.env.reg(m); });
  F.obj.visible = false; scene.add(F.obj);
  const soya = soyaYasa(THREE); scene.add(soya);                          // oyoq tagidagi yumshoq soya: daraxt soyasida ham yerda turgani bilinsin
  const O = oynatgich(THREE, F, S), sahnada = () => !!(oyin.tanlash && oyin.tanlash.holat && oyin.tanlash.holat().holat === 'sahna');

  // ---------- ekrandagi belgilar ----------
  const uslub = document.createElement('style');
  uslub.textContent = `
    body.piyoda :is(#tezlik-blok, #motor, #pedallar, #vaqt-blok, #burilish, #qaytish-belgi, #korinish-belgi, #klavish) { display: none !important; }
    #piyoda-tush { position: fixed; right: 212px; top: 16px; display: flex; align-items: center; gap: 7px; margin: 0; padding: 6px 10px; border-radius: 12px; border: 1px solid var(--line); background: var(--glass); color: var(--ink); font: inherit; cursor: pointer; transition: opacity 0.2s, border-color 0.2s; }
    #piyoda-tush kbd, #piyoda-f kbd { min-width: 0; height: 26px; font-size: 13px; }
    #piyoda-tush svg { width: 18px; height: 20px; }
    #piyoda-tush.yoq { opacity: 0; pointer-events: none; } #piyoda-tush.kut { border-color: var(--gold); } #piyoda-tush.rad { animation: piyoda-rad 0.3s; }
    @keyframes piyoda-rad { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
    .piyoda-harf { position: fixed; left: 0; top: 0; display: flex; align-items: center; padding: 5px; border-radius: 12px; border: 1px solid var(--line); background: var(--glass); color: var(--ink); opacity: 0; pointer-events: none; transition: opacity 0.15s; will-change: transform; }
    .piyoda-harf kbd { min-width: 30px; height: 30px; font-size: 16px; } .piyoda-harf.bor { opacity: 1; }
    #piyoda-klavish { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; width: max-content; max-width: calc(100vw - 500px); padding: 8px 16px; border-radius: 14px; background: var(--glass); border: 1px solid var(--line); opacity: 0; transition: opacity 0.4s; pointer-events: none; }
    #piyoda-klavish.bor { opacity: 1; } #piyoda-klavish span { display: flex; align-items: center; gap: 4px; } #piyoda-klavish kbd { min-width: 26px; height: 26px; padding: 0 6px; font-size: 13px; }`;
  document.head.appendChild(uslub);
  const el = (tur, id, sinf, ichi) => { const e = document.createElement(tur); if (id) e.id = id; e.className = sinf; e.innerHTML = ichi; document.body.appendChild(e); return e; };
  const belgiTush = el('button', 'piyoda-tush', 'soya yoq', '<kbd>F</kbd><svg viewBox="0 0 18 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="3" r="2" fill="currentColor" stroke="none"/><path d="M9.5 7.5 8.5 12l3 2.5.5 4.5M8.5 12 7 15.5 3.5 18M9.5 7.5 5.5 9 5 12M9.5 7.5l3 3 2.5.5"/></svg>');
  belgiTush.type = 'button'; belgiTush.tabIndex = -1; belgiTush.setAttribute('aria-label', 'Mashinadan tushish');
  const harfF = el('div', 'piyoda-f', 'piyoda-harf soya', '<kbd>F</kbd>'), harfE = el('div', 'piyoda-e', 'piyoda-harf soya', '<kbd>E</kbd>');
  const yordam = el('div', 'piyoda-klavish', 'soya', '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> yurish</span><span><kbd>W</kbd><kbd>W</kbd> yugurish</span><span><kbd>bo\'sh joy</kbd> sakrash</span><span><kbd>E</kbd> salom</span>');
  for (const e of [harfF, harfE, yordam]) e.setAttribute('aria-hidden', 'true');

  // ---------- holat ----------
  let holat = 'mashinada', tv = 0, tormozi = null, eslab = false, birinchi = true, yordamV = 0;       // mashinada, toxtayapti, piyoda, otiryapti
  const P = { x: 0, y: 0, z: 0, yon: 0, v: 0, vz: 0, haq: 0, yerda: true, havoV: 0, havoT: 1, qon: 0 }, E = { x: 0, y: 0, z: 0, yon: 0 }, Kr = { x: 0, y: 0, z: 0, yon: 0 };      // hozirgi, oldingi qadam, kadrdagi
  const chiqJoy = { x: 0, y: 0 }, ichki = { x: 0, y: 0 };
  let yugur = false, oldQoydi = -1e9, tinV = 0, lag = 0, nQadam = 0, chayqal = 9, chayqalK = 0, uygot = 0;
  const son = { kadr: 0, ms: 0, eng: 0, tegish: 0, qaytarildi: 0 };

  // ---------- to'siqlar: bino, taxta, havza, boshqa mashinalar (T.doiraTek), daraxt va ustun, darvoza, o'z mashinasi ----------
  const KAT = 6, katak = new Map(), kk = (x, y) => Math.floor(x / KAT) * 4096 + Math.floor(y / KAT);
  function daraxtlarQur() { katak.clear(); for (const d of T.doiralar || []) { const r = d[2] + S.radius + 0.1; for (let i = Math.floor((d[0] - r) / KAT); i <= Math.floor((d[0] + r) / KAT); i++) for (let j = Math.floor((d[1] - r) / KAT); j <= Math.floor((d[1] + r) / KAT); j++) { const k = i * 4096 + j; let l = katak.get(k); if (!l) katak.set(k, l = []); l.push(d); } } }
  const QT = { x: 0, y: 0, c: 1, s: 0, hl: 1, lo: -1, hi: 1, b: 1.5 };                         // o'z mashinasi: oldinga ±hl, chapga lo..hi, balandligi b. Yotgan mashina yoniga cho'zilgan
  function qutiYangila() {
    const k = M.kor, C = M.S, i2 = C.izEni / 2, o = k.ogish || 0;
    QT.x = k.x; QT.y = k.y; QT.c = Math.cos(k.yon); QT.s = Math.sin(k.yon); QT.hl = C.uzunlik / 2; QT.lo = -C.en / 2; QT.hi = C.en / 2; QT.b = C.balandlik;
    if (Math.abs(o) < 0.12) return;
    const t = Math.sign(o), th = Math.abs(o); QT.lo = 9; QT.hi = -9; QT.b = 0;
    for (const u of [i2 - C.en / 2, i2 + C.en / 2]) for (const w of [0, C.balandlik]) { const c = -t * (i2 - u * Math.cos(th) + w * Math.sin(th)); QT.lo = Math.min(QT.lo, c); QT.hi = Math.max(QT.hi, c); QT.b = Math.max(QT.b, u * Math.sin(th) + w * Math.cos(th)); }
  }
  const tq = { nx: 0, ny: 0, chuqur: 0, nima: '', tq: null };
  function qutidan(x, y, r) {      // doira o'z mashinasiga tegdimi
    const dx = x - QT.x, dy = y - QT.y, a = dx * QT.c + dy * QT.s, b = dy * QT.c - dx * QT.s, ca = chek(a, -QT.hl, QT.hl), cb = chek(b, QT.lo, QT.hi), ea = a - ca, eb = b - cb, d2 = ea * ea + eb * eb;
    let ux, uy, ch;
    if (d2 > 1e-10) { if (d2 >= r * r) return false; const d = Math.sqrt(d2); ux = ea / d; uy = eb / d; ch = r - d; }
    else { const p = QT.hl - Math.abs(a), l = b - QT.lo, h = QT.hi - b; if (p < l && p < h) { ux = a >= 0 ? 1 : -1; uy = 0; ch = p + r; } else { ux = 0; uy = h < l ? 1 : -1; ch = Math.min(l, h) + r; } }
    tq.nx = ux * QT.c - uy * QT.s; tq.ny = ux * QT.s + uy * QT.c; tq.chuqur = ch; tq.nima = 'mashinam'; return true;
  }
  function doiradan(x, y, r, d) { const dx = x - d[0], dy = y - d[1], R = r + d[2], d2 = dx * dx + dy * dy; if (d2 >= R * R) return false; const q = Math.sqrt(d2) || 1e-6; tq.nx = dx / q; tq.ny = dy / q; tq.chuqur = R - q; tq.nima = d[6] || 'daraxt'; return true; }
  function tegdi(x, y, r, i) {     // i-to'siq turi bo'yicha: birinchi tekkani tq ga yoziladi
    if (i === 0) return T.doiraTek(x, y, r, tq);
    if (i === 1) return qutidan(x, y, r);
    if (i === 2) { const l = katak.get(kk(x, y)); if (l) for (const d of l) if (doiradan(x, y, r, d)) return true; return false; }
    for (const d of T.jonli || []) if (doiradan(x, y, r, d)) return true;
    return false;
  }
  const boshJoy = (x, y, r = S.radius + 0.03) => { for (let i = 0; i < 4; i++) if (tegdi(x, y, r, i)) return false; return !T.ichidami(x, y); };
  const yer = (x, y) => heightAt(x, y) + (T.qoplama ? T.qoplama(x, y) : 0);

  // ---------- mashinadan tushish ----------
  const eshikOldi = () => { const k = oyin.sozlama.KABINA && oyin.sozlama.KABINA.mashina && oyin.sozlama.KABINA.mashina[M.kalit]; return k && k.koz ? k.koz[2] : 0.25; };
  const nuqta = (a, b) => [QT.x + QT.c * a - QT.s * b, QT.y + QT.s * a + QT.c * b];      // mashina o'qlarida: oldinga a, chapga b
  function joyTop() {
    qutiYangila(); const e = eshikOldi(), q = S.chiqish, J = [[e, QT.hi + q], [e, QT.lo - q], [0, QT.hi + q], [0, QT.lo - q], [-QT.hl - q, (QT.lo + QT.hi) / 2], [QT.hl + q, (QT.lo + QT.hi) / 2]];
    for (const r of [0.9, 1.6, 2.4, 3.4]) for (let i = 0; i < 16; i++) { const a = i / 16 * PI2; J.push([Math.cos(a) * (QT.hl + r), (QT.lo + QT.hi) / 2 + Math.sin(a) * ((QT.hi - QT.lo) / 2 + r)]); }
    for (const [a, b] of J) {
      const [x, y] = nuqta(a, b), [ix, iy] = nuqta(chek(a, -QT.hl + 0.3, QT.hl - 0.3), chek(b, QT.lo + 0.3, QT.hi - 0.3));
      if (boshJoy(x, y) && T.nur(ix, iy, x, y) >= 1) return { x, y, ix, iy };
    }
    return null;
  }
  let ozim = false;                // shu paytda yuborilgan klavish yoki blur o'zimizniki: tutib qolinmaydi
  const yubor = (tur, code) => { ozim = true; try { window.dispatchEvent(new KeyboardEvent(tur, { code, bubbles: true })); } finally { ozim = false; } };
  const tormozKlavishi = () => { const vf = M.h.vf, l = vf < 0 ? KL.gaz || ['KeyW'] : KL.tormoz || ['KeyS']; return M.h.agdarilgan || Math.abs(vf) < 0.06 ? null : l[l.length - 1]; };
  const tormoz = c => { if (c === tormozi) return; if (tormozi) yubor('keyup', tormozi); tormozi = c; if (c) yubor('keydown', c); };
  function toxtat() { holat = 'toxtayapti'; tv = 0; ozim = true; window.dispatchEvent(new Event('blur')); ozim = false; belgiTush.classList.add('kut'); }
  function toxtatma() { tormoz(null); holat = 'mashinada'; belgiTush.classList.remove('kut'); for (const c of bosiq) if (haydash.has(c)) yubor('keydown', c); }
  const suratA = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 57 }, suratOl = () => { suratA.p.copy(camera.position); suratA.q.copy(camera.quaternion); suratA.fov = camera.fov; };
  let aral = 1;                    // 0..1: kamera eski joydan yangisiga o'tishi
  function tush() {
    tormoz(null); belgiTush.classList.remove('kut');
    if (!katak.size) daraxtlarQur();
    const j = joyTop();
    if (!j) { holat = 'mashinada'; belgiTush.classList.remove('rad'); void belgiTush.offsetWidth; belgiTush.classList.add('rad'); return false; }
    suratOl(); aral = 0;
    const kab = oyin.yaqin && oyin.yaqin.kabina; eslab = !!(kab && kab.holat && kab.holat().faol); if (eslab) kab.almash(false);
    joyla(j.x, j.y, M.kor.yon); chiqJoy.x = j.x; chiqJoy.y = j.y; ichki.x = j.ix; ichki.y = j.iy;
    kam.yon = M.kor.yon; kam.qiya = K.qiya; kam.mas = K.masofa; kam.z = P.z; kam.tegdi = -1e9;
    holat = 'piyoda'; tv = 0; chayqal = 0; chayqalK = (QT.x - j.x) * -QT.s + (QT.y - j.y) * QT.c > 0 ? 1 : -1;
    document.body.classList.add('piyoda'); F.obj.visible = true; qulfla();
    if (birinchi) { birinchi = false; yordamV = S.yordam; }
    hodisa.chiq('piyoda', { holat: 'tushdi', x: P.x, y: P.y });
    return true;
  }
  function joyla(x, y, yon) { P.x = E.x = Kr.x = x; P.y = E.y = Kr.y = y; P.z = E.z = Kr.z = yer(x, y); P.yon = E.yon = Kr.yon = yon; P.v = P.vz = P.haq = 0; P.yerda = true; P.qon = 9; yugur = false; }
  // ---------- mashinaga o'tirish ----------
  function mashinaYonida() {
    if (!P.yerda) return null; qutiYangila();
    let eng = 1e9, nq = null; const e = eshikOldi();
    for (const [a, b] of [[e, QT.hi], [e, QT.lo]]) { const [x, y] = nuqta(a, b), d = Math.hypot(P.x - x, P.y - y); if (d < eng) { eng = d; nq = { x, y, a, b, d }; } }
    if (eng <= S.eshik) return nq;
    const dx = P.x - QT.x, dy = P.y - QT.y, a = chek(dx * QT.c + dy * QT.s, -QT.hl, QT.hl), b = chek(dy * QT.c - dx * QT.s, QT.lo, QT.hi), [x, y] = nuqta(a, b), d = Math.hypot(P.x - x, P.y - y);
    return d <= S.yonida ? { x, y, a, b, d } : null;
  }
  function otir() {
    const q = mashinaYonida(); if (!q) return false;
    suratOl(); aral = 0; holat = 'otiryapti'; tv = 0; O.toxtat();
    const [ix, iy] = nuqta(chek(q.a, -QT.hl + 0.35, QT.hl - 0.35), chek(q.b, QT.lo + 0.35, QT.hi - 0.35)); ichki.x = ix; ichki.y = iy; chiqJoy.x = Kr.x; chiqJoy.y = Kr.y;
    if (eslab) oyin.yaqin.kabina.almash(true);
    qulfOch(); harfF.classList.remove('bor'); harfE.classList.remove('bor'); yordam.classList.remove('bor');
    hodisa.chiq('piyoda', { holat: 'otiryapti' });
    return true;
  }
  function yop(birdan) {            // haydashga qaytildi (birdan: R, Esc yoki boshqa mashina: kamera ham o'zi joyida)
    if (holat === 'mashinada') return;
    tormoz(null); belgiTush.classList.remove('kut');
    const oldin = holat; holat = 'mashinada'; F.obj.visible = soya.visible = false; document.body.classList.remove('piyoda'); harfF.classList.remove('bor'); harfE.classList.remove('bor'); yordam.classList.remove('bor'); yordamV = 0;
    qulfOch(); if (birdan) aral = 1;
    if (oldin === 'otiryapti') { chayqal = 0; chayqalK *= -1; }
    tovushQoy(1);
    if (!birdan) for (const c of bosiq) if (haydash.has(c)) yubor('keydown', c);               // o'tirayotganda bosib turgan gazi eslatiladi
    hodisa.chiq('piyoda', { holat: 'haydashda' });
  }

  // ---------- klavishlar ----------
  const YUR = { old: KL.gaz || ['ArrowUp', 'KeyW'], orqa: KL.tormoz || ['ArrowDown', 'KeyS'], chap: KL.chap || ['ArrowLeft', 'KeyA'], ong: KL.ong || ['ArrowRight', 'KeyD'] }, TEZ = ['ShiftLeft', 'ShiftRight'];
  const haydash = new Set([...YUR.old, ...YUR.orqa, ...YUR.chap, ...YUR.ong, ...(KL.stsepleniye || [])]), yutiladi = new Set([...haydash, ...Object.values(KL).flat(), ...TEZ, 'KeyV', 'KeyC', 'KeyQ', ...Object.values(S.tugma)]);
  const bosiq = new Set(), bor = l => { for (const c of l) if (bosiq.has(c)) return 1; return 0; };
  const yut = e => { e.preventDefault(); e.stopImmediatePropagation(); if (oyin.tovush && oyin.tovush.yoq) oyin.tovush.yoq(); };
  window.addEventListener('keydown', e => {
    if (ozim || e.ctrlKey || e.metaKey || e.altKey) return;
    const c = e.code; bosiq.add(c);
    if (sahnada() || oyin.pauzada) return;
    if (c === S.tugma.chiq) {
      if (holat === 'mashinada' && oyin.taxlam) return;                                       // Tomdagi taxlam F ni o'zi ishlatadi
      yut(e); if (!e.repeat) bosildi();
      return;
    }
    if (holat === 'mashinada') return;
    if (holat === 'toxtayapti') { if (YUR.old.includes(c) && !e.repeat) toxtatma(); else if (yutiladi.has(c)) yut(e); return; }
    if (!yutiladi.has(c)) return;
    yut(e); if (e.repeat || holat !== 'piyoda') return;
    if (YUR.old.includes(c)) { if (performance.now() - oldQoydi < S.ikkiMarta) yugur = true; }
    else if (c === S.tugma.sakra) sakra();
    else if (c === S.tugma.ish) ishla();
    else if (c === S.tugma.qayt) yoniga();
  }, true);
  window.addEventListener('keyup', e => {
    if (ozim) return;
    bosiq.delete(e.code); if (YUR.old.includes(e.code)) oldQoydi = performance.now();
    if (holat !== 'mashinada' && yutiladi.has(e.code) && !oyin.pauzada) { e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('blur', e => { if (e.isTrusted) bosiq.clear(); });
  function bosildi() { if (holat === 'mashinada') toxtat(); else if (holat === 'toxtayapti') toxtatma(); else if (holat === 'piyoda') otir(); }
  belgiTush.addEventListener('pointerdown', e => { e.preventDefault(); if (!sahnada() && !oyin.pauzada) bosildi(); });
  function sakra() { if (!P.yerda || P.qon < 0.1) return; P.vz = S.sakrash; P.yerda = false; P.havoV = 0; P.havoT = 2 * S.sakrash / S.tortish; O.toxtat(); }
  function yoniga() { const j = joyTop(); if (!j) return; suratOl(); aral = 0; joyla(j.x, j.y, M.kor.yon); kam.yon = M.kor.yon; kam.z = P.z; }

  // ---------- E: yonidagi narsa bilan ish. Boshqa modul qo'shadi: ol = oyin.piyoda.ish.qosh({ nomi, masofa, joy: () => [x, y, balandlik], bormi: () => bool, bajar() }) ----------
  const ishlar = [], ishlatildi = {};
  const ish = {
    qosh(o) { ishlar.push(o); return () => { const i = ishlar.indexOf(o); if (i >= 0) ishlar.splice(i, 1); }; }, get royxat() { return ishlar.slice(); },
    yaqin() { let eng = null, d0 = 1e9; for (const o of ishlar) { if (o.bormi && !o.bormi()) continue; const j = o.joy(), d = Math.hypot(P.x - j[0], P.y - j[1]); if (d <= (o.masofa || 1.6) && d < d0) { d0 = d; eng = o; } } return eng; },
  };
  function ishla() {
    const o = ish.yaqin();
    if (o) { ishlatildi[o.nomi] = (ishlatildi[o.nomi] || 0) + 1; o.bajar(); return; }
    if (P.yerda && O.boshla('salom')) hodisa.chiq('salom', { x: P.x, y: P.y, yon: P.yon });
  }

  // ---------- sichqoncha: qulflangan, bosib surilgan yoki shunchaki yurgizilgan ----------
  const tuval = oyin.renderer.domElement, kam = { yon: 0, qiya: K.qiya, mas: K.masofa, z: 0, tegdi: -1e9, fov: K.burchak }, sq = { x: -1, y: -1, ichida: false, ushla: false, v: -1e9 };
  const qulfda = () => document.pointerLockElement === tuval, kamFaol = () => holat === 'piyoda' && !oyin.pauzada && !sahnada();
  function qulfla() { if (!K.qulf || !tuval.requestPointerLock || qulfda()) return; try { const r = tuval.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (x) { /* rad etildi: qulfsiz ishlayveradi */ } }
  const qulfOch = () => { if (qulfda()) document.exitPointerLock(); };
  const bur = (dx, dy) => { kam.yon = orala(kam.yon - chek(dx, -260, 260) * K.sichqon); kam.qiya = chek(kam.qiya + chek(dy, -260, 260) * K.sichqon * 0.8, K.past, K.tepa); kam.tegdi = performance.now(); };
  window.addEventListener('pointermove', e => {
    const dx = qulfda() ? e.movementX : sq.x < 0 ? 0 : e.clientX - sq.x, dy = qulfda() ? e.movementY : sq.x < 0 ? 0 : e.clientY - sq.y;
    sq.x = e.clientX; sq.y = e.clientY; sq.ichida = true; sq.v = performance.now();
    if (!kamFaol() || e.pointerType === 'touch' && !sq.ushla) return;
    if (dx || dy) bur(dx, dy);
  });
  document.documentElement.addEventListener('pointerleave', () => { sq.ichida = false; sq.x = -1; });
  tuval.addEventListener('pointerdown', e => { if (!kamFaol()) return; sq.x = e.clientX; sq.y = e.clientY; sq.ushla = true; if (e.pointerType !== 'touch') qulfla(); try { tuval.setPointerCapture(e.pointerId); } catch (x) { /* qulflangan */ } });
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, () => { sq.ushla = false; });
  hodisa.on('xarita', m => { if (holat !== 'piyoda') return; if (m && m.ochiq) qulfOch(); else qulfla(); });

  // ---------- tovush: mashinadan uzoqlashgan sari motor pasayadi (umumiy balandlik orqali; o'yinchi o'zi jim qilgan bo'lsa tegilmaydi) ----------
  let tK = 1; const asl = oyin.tovush && oyin.tovush.TOVUSH ? oyin.tovush.TOVUSH.umumiy : 0;
  function tovushQoy(k) {
    if (!asl || Math.abs(k - tK) < 0.012 && k !== 1 || k === tK) return;
    try { const h = oyin.tovush.holat(); oyin.tovush.TOVUSH.umumiy = asl * k; tK = k; if (h.yoqilgan && !h.soqov) oyin.tovush.soqov(false); } catch (x) { /* tovush moduli boshqacha: motor balandligi o'zgarmaydi */ }
  }

  // ---------- fizika qadami ----------
  function qadam(dt) {
    nQadam++;
    if (holat === 'toxtayapti') {
      tv += dt; tormoz(tormozKlavishi());
      if (M.h.tezlik < S.toxta || M.h.agdarilgan && M.h.tezlik < 0.4 || tv > 12 && M.h.tezlik < 1) tush();
      return;
    }
    if (holat !== 'piyoda') return;
    E.x = P.x; E.y = P.y; E.z = P.z; E.yon = P.yon;
    const f = bor(YUR.old) - bor(YUR.orqa), r = bor(YUR.ong) - bor(YUR.chap), yuradi = f !== 0 || r !== 0;
    if (yuradi) tinV = 0; else if ((tinV += dt) > 0.18) yugur = false;
    let mq = 0;
    if (yuradi) {
      const d = orala(kam.yon - Math.atan2(r, f) - P.yon); mq = (yugur || bor(TEZ) ? S.yugurish : S.yurish) * Math.max(0.3, Math.cos(d));
      P.yon = orala(P.yon + chek(d * (1 - Math.exp(-dt / S.burilish)), -S.burilishTez * dt, S.burilishTez * dt) * (P.yerda ? 1 : 0.35));
    }
    if (P.yerda) P.v += chek(mq - P.v, -Math.max(S.yurish, P.v) / S.sekinlash * dt, Math.max(S.yurish, mq) / S.tezlanish * dt);
    P.x += Math.cos(P.yon) * P.v * dt; P.y += Math.sin(P.yon) * P.v * dt;
    qutiYangila(); itar();
    const sx = P.x - E.x, sy = P.y - E.y, haq = Math.hypot(sx, sy) / dt, oldga = (sx * Math.cos(P.yon) + sy * Math.sin(P.yon)) / dt;
    if (P.v > oldga + 0.9) P.v = Math.max(0, oldga + 0.9);                                      // devorga tiralgan: joyida yugurmaydi
    P.haq += (haq - P.haq) * (1 - Math.exp(-dt / 0.045)); if (P.haq < 0.004) P.haq = 0;
    const g = yer(P.x, P.y); P.qon += dt;
    if (P.yerda) P.z += (g - P.z) * (1 - Math.exp(-dt / 0.05));
    else { P.havoV += dt; P.vz -= S.tortish * dt; P.z += P.vz * dt; if (P.vz < 0 && P.z <= g) { P.z = g; P.vz = 0; P.yerda = true; P.qon = 0; } }
  }
  function itar() {
    let k = 0;
    for (; k < 6; k++) { let t = false; for (let i = 0; i < 4; i++) if (tegdi(P.x, P.y, S.radius, i)) { P.x += tq.nx * (tq.chuqur + 1e-4); P.y += tq.ny * (tq.chuqur + 1e-4); t = true; son.tegish++; } if (!t) break; }
    if (k < 6) return;
    for (let i = 0; i < 4; i++) if (tegdi(P.x, P.y, S.radius - 0.03, i)) { P.x = E.x; P.y = E.y; son.qaytarildi++; return; }      // ikki to'siq orasiga sig'maydi: joyida qoladi
  }

  // ---------- kamera ----------
  const B = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, eu = new THREE.Euler();
  function qutiNur(x0, y0, z0, x1, y1, z1, m) {      // kesma o'z mashinasining (m ga kattalashgan) qutisiga qayerda kiradi: 0..1
    const bur2 = (x, y) => { const dx = x - QT.x, dy = y - QT.y; return [dx * QT.c + dy * QT.s, dy * QT.c - dx * QT.s]; }, a = bur2(x0, y0), b = bur2(x1, y1), t = heightAt(QT.x, QT.y);
    let k0 = 0, k1 = 1;
    for (const [p, q, lo, hi] of [[a[0], b[0], -QT.hl - m, QT.hl + m], [a[1], b[1], QT.lo - m, QT.hi + m], [z0, z1, t - 1, t + QT.b + 0.1 + m]]) {
      const d = q - p; if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return 1; continue; }
      const u = (lo - p) / d, v = (hi - p) / d; k0 = Math.max(k0, Math.min(u, v)); k1 = Math.min(k1, Math.max(u, v)); if (k0 > k1) return 1;
    }
    return k0 > 0.02 ? k0 : 1;
  }
  function kameraQoy(dt) {
    const yug = yumsha(2.2, 4.6, P.haq), hozir = performance.now();
    if (!oyin.pauzada && holat === 'piyoda') {
      if (!qulfda() && sq.ichida && !sq.ushla && hozir - sq.v < K.chetVaqt * 1000 && (sq.x < innerWidth * K.chet || sq.x > innerWidth * (1 - K.chet) - 1)) { kam.yon = orala(kam.yon + (sq.x < innerWidth / 2 ? 1 : -1) * K.chetTez * dt); kam.tegdi = hozir; }
      else if (hozir - kam.tegdi > K.kutish * 1000 && P.haq > 0.3) {                             // orqasiga qaytadi; kameraga qarab yurganda (S) aylanmaydi
        const k = Math.min(1, P.haq / 1.6) * Math.min(1, (hozir - kam.tegdi) / 1000 - K.kutish);
        kam.yon = orala(kam.yon + Math.sin(orala(Kr.yon - kam.yon)) * K.qaytish * k * dt); kam.qiya += (K.qiya - kam.qiya) * (1 - Math.exp(-dt * k / 1.4));
      }
    }
    kam.z += (Kr.z - kam.z) * (1 - Math.exp(-dt / (P.yerda ? 0.09 : 0.16)));
    const c = Math.cos(kam.yon), s = Math.sin(kam.yon), cq = Math.cos(kam.qiya), sq2 = Math.sin(kam.qiya);
    // qaraydigan nuqta yelkaning o'ng tomonida; devor yaqin bo'lsa yelka ham qisqaradi
    const yL = K.yelka + 0.25, yl = chek(T.nur(Kr.x, Kr.y, Kr.x + s * yL, Kr.y - c * yL) * yL - 0.25, 0, K.yelka);
    const x0 = Kr.x + s * yl, y0 = Kr.y - c * yl, z0 = kam.z + K.boy, istak = K.masofa + (K.yugurganda - K.masofa) * yug;
    const ux = -c * cq, uy = -s * cq, uz = sq2, L = istak + K.devor; let k = 1;
    for (const y of [-0.22, 0, 0.22]) k = Math.min(k, T.nur(x0 + s * y, y0 - c * y, x0 + s * y + ux * L, y0 - c * y + uy * L));
    k = Math.min(k, qutiNur(x0, y0, z0, x0 + ux * L, y0 + uy * L, z0 + uz * L, 0.12));
    const mas = Math.max(K.engYaqin, Math.min(istak, k * L - K.devor));
    kam.mas += (mas - kam.mas) * (1 - Math.exp(-dt / (mas < kam.mas ? 0.04 : 0.35)));
    const x = x0 + ux * kam.mas, y = y0 + uy * kam.mas, z = Math.max(z0 + uz * kam.mas, heightAt(x, y) + 0.35);
    B.p.set(x, z, -y); B.q.setFromEuler(eu.set(-Math.asin(chek((z - z0) / kam.mas, -1, 1)), kam.yon - Math.PI / 2, 0, 'YXZ'));
    kam.fov += (K.burchak + (K.yugurganBurchak - K.burchak) * yug - kam.fov) * (1 - Math.exp(-dt / 0.25));
  }
  function kameraYoz(p, q, fov) { camera.position.copy(p); camera.quaternion.copy(q); if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); }

  // ---------- kadr ----------
  const nv = new THREE.Vector3(), oq = new THREE.Vector3();
  function harfQoy(e, x, y, z, bormi) {
    if (bormi) { nv.set(x, z, -y).project(camera); if (nv.z > 1 || Math.abs(nv.x) > 1.05 || Math.abs(nv.y) > 1.05) bormi = false; else e.style.transform = `translate(${((nv.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((0.5 - nv.y * 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -50%)`; }
    if (e.classList.contains('bor') !== bormi) e.classList.toggle('bor', bormi);
  }
  let belgiBor = null, odamOg = 0;
  function kadr(dt) {
    const t0 = performance.now(), haydashda = holat === 'mashinada' || holat === 'toxtayapti', b = haydashda && !sahnada() && !oyin.pauzada && !oyin.taxlam;
    if (b !== belgiBor) { belgiBor = b; belgiTush.classList.toggle('yoq', !b); }
    // tushganda va o'tirganda kuzov bir tebranadi (mashina.chiz kuzovni har kadrda o'zi qo'yadi, shuning uchun ustiga qo'shiladi)
    if (chayqal < 1.4) { chayqal += dt; M.kuzov.rotation.z += chayqalK * S.chayqal * Math.exp(-chayqal / 0.32) * Math.sin(chayqal * PI2 * 1.7); M.kuzov.position.y += 0.012 * Math.exp(-chayqal / 0.3) * Math.sin(chayqal * PI2 * 1.7); }
    if (haydashda) { nQadam = 0; lag = 0; return; }
    const d = oyin.pauzada ? 0 : Math.min(dt, 0.1);
    lag = chek(lag + (oyin.pauzada ? 0 : dt) - nQadam * oyin.sozlama.QADAM, 0, oyin.sozlama.QADAM); nQadam = 0;
    const al = lag / oyin.sozlama.QADAM;
    if (holat === 'piyoda') {
      Kr.x = E.x + (P.x - E.x) * al; Kr.y = E.y + (P.y - E.y) * al; Kr.z = E.z + (P.z - E.z) * al; const yo = Kr.yon; Kr.yon = E.yon + orala(P.yon - E.yon) * al;
      if (d > 0) odamOg += (chek(-orala(Kr.yon - yo) / d * P.haq * 0.012, -0.16, 0.16) - odamOg) * (1 - Math.exp(-d / 0.12));
    }
    tv += d;
    let x = Kr.x, y = Kr.y, z = Kr.z, yon = Kr.yon, v = P.haq, korinadi = true;
    if (holat === 'piyoda' && tv < S.tushishVaqti) { const s = yumsha(0, 1, tv / S.tushishVaqti); x = ichki.x + (x - ichki.x) * s; y = ichki.y + (y - ichki.y) * s; z -= 0.12 * (1 - s); v = Math.max(v, 1.1 * (1 - s)); }
    if (holat === 'otiryapti') {
      const s = yumsha(0, 1, tv / S.otirishVaqti), a = Math.atan2(ichki.y - chiqJoy.y, ichki.x - chiqJoy.x);
      x = chiqJoy.x + (ichki.x - chiqJoy.x) * s; y = chiqJoy.y + (ichki.y - chiqJoy.y) * s; z -= 0.18 * s; yon = Kr.yon = orala(Kr.yon + orala(a - Kr.yon) * (1 - Math.exp(-d / 0.07))); v = 1.4 * (1 - s); korinadi = s < 0.96;
    }
    F.obj.position.set(x, z, -y); F.obj.rotation.set(0, yon + Math.PI / 2, 0); if (Math.abs(odamOg) > 0.002) F.obj.rotateZ(odamOg);
    O.yangila(d, v, P.yerda ? P.qon < 0.17 ? 0.8 + 0.2 * P.qon / 0.17 : null : 0.1 + 0.7 * chek(P.havoV / P.havoT, 0, 1));

    // kamera: tushganda mashina kamerasidan, o'tirganda shu kadrdagi mashina kamerasiga silliq o'tadi
    if (aral < 1) aral = Math.min(1, aral + d / K.otish);
    const s = yumsha(0, 1, aral);
    if (holat === 'otiryapti') {
      B.p.copy(camera.position); B.q.copy(camera.quaternion); const fov = camera.fov;
      kameraYoz(nv.lerpVectors(suratA.p, B.p, s), B.q.copy(suratA.q).slerp(camera.quaternion, s), suratA.fov + (fov - suratA.fov) * s);
      if (tv >= S.otirishVaqti && aral >= 1) { yop(false); return; }
    } else {
      kameraQoy(d);
      if (aral < 1) { B.q.copy(oqK.copy(suratA.q).slerp(B.q, s)); B.p.lerpVectors(suratA.p, B.p, s); }
      kameraYoz(B.p, B.q, aral < 1 ? suratA.fov + (kam.fov - suratA.fov) * s : kam.fov);
      const uz = oq.set(x, z + 1.2, -y).distanceTo(camera.position); if (uz < 0.62) korinadi = false;
    }
    F.obj.visible = korinadi; soya.visible = korinadi;
    if (korinadi) { const h = Math.max(0, z - yer(x, y)); soya.position.set(x, yer(x, y) + 0.008, -y); soya.material.opacity = 1 / (1 + 5 * h); }

    const mq = holat === 'piyoda' && tv > 0.5 && !oyin.pauzada ? mashinaYonida() : null, iy = holat === 'piyoda' && ishlar.length && !oyin.pauzada ? ish.yaqin() : null;
    harfQoy(harfF, mq ? mq.x : 0, mq ? mq.y : 0, mq ? heightAt(mq.x, mq.y) + Math.min(1.25, QT.b * 0.75) : 0, !!mq);
    const ij = iy && (ishlatildi[iy.nomi] || 0) < 3 ? iy.joy() : null; harfQoy(harfE, ij ? ij[0] : 0, ij ? ij[1] : 0, ij ? ij[2] || heightAt(ij[0], ij[1]) + 1.2 : 0, !!ij);
    if (yordamV > 0) { yordamV -= d; const k = yordamV > 0 && !oyin.pauzada && holat === 'piyoda'; if (yordam.classList.contains('bor') !== k) yordam.classList.toggle('bor', k); }
    const uzoq = Math.hypot(P.x - M.kor.x, P.y - M.kor.y); tovushQoy(holat === 'piyoda' ? 0.7 / (1 + Math.pow(uzoq / 9, 2)) : 1);
    // tejash holati (main): 40 s klavish bosilmasa kadr siyraklashadi. Yurayotgan yoki sichqoncha bilan qarayotgan odam uchun uyg'oq tutiladi
    if (!oyin.pauzada && (uygot += dt) > 4 && (P.haq > 0.05 || performance.now() - kam.tegdi < 20000)) { uygot = 0; window.dispatchEvent(new Event('touchstart')); }
    const ms = performance.now() - t0; son.kadr++; son.ms += ms; if (ms > son.eng) son.eng = ms;
  }
  const oqK = new THREE.Quaternion();
  hodisa.on('qaytdi', () => yop(true)); hodisa.on('mashina', () => yop(true));

  oyin.piyoda = {
    S, P, kam, F, O, ish, get faol() { return holat === 'piyoda' || holat === 'otiryapti'; }, get kor() { return Kr; }, get nomi() { return holat; }, tush: () => holat === 'mashinada' && toxtat(), otir, yop, joyla, sakra, joyTop, boshJoy, tegdi, yonida: mashinaYonida, salom: () => O.boshla('salom'),
    holat: () => ({ holat, x: +P.x.toFixed(3), y: +P.y.toFixed(3), z: +P.z.toFixed(3), yon: +(P.yon / G).toFixed(1), v: +P.v.toFixed(3), haq: +P.haq.toFixed(3), yerda: P.yerda, yugur, kamera: { yon: +(kam.yon / G).toFixed(1), qiya: +(kam.qiya / G).toFixed(1), masofa: +kam.mas.toFixed(2), qulf: qulfda() },
      mashinagacha: +Math.hypot(P.x - M.kor.x, P.y - M.kor.y).toFixed(2), uchburchak: F.uchburchak, kliplar: Object.keys(F.kliplar), narx: { kadr: son.kadr, ortacha: +(son.ms / Math.max(1, son.kadr)).toFixed(4), eng: +son.eng.toFixed(2) }, tegish: son.tegish, qaytarildi: son.qaytarildi, bosiq: [...bosiq] }),
    sonTikla() { son.kadr = son.ms = son.eng = son.tegish = son.qaytarildi = 0; },
  };
  return { kadr, qadam };
}
