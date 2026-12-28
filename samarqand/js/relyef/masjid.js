// Kichik masjidlar. Asl kod (city.js, monuments.js) har kichik masjidga suvalgan oddiy devor va TASODIFIY gumbaz qo'yadi. Halqa yaqinidagi to'rttasi bu yerda qayta chizilgan:
// 1) Qo'rg'oncha masjidi, XIX asr (OSM way/1380040744). Wikimedia Commons dagi suratlarga qarab chizilgan ("Kurgancha Mosque in Samarkand", Akhemen, 2018-09-05), suratning o'zi ishlatilmagan.
//    Yo'l tomoni (janubi-sharq): pishiq g'isht, sal oldinga chiqqan va balandroq ravoqli peshtoq, ichida panjarali deraza va o'yma eshik, ikki yonida sayoz ravoq. Hovli tomoni: ikki eshik, panjarali deraza.
//    Qaysi tomoni ekani: suratning GPS nuqtasi, qibla (240 daraja, unga qaragan devorda eshik bo'lmaydi), tomonlar nisbati va soya bir xil javob beradi.
//    TAXMIN: tomi (yassi), qibla va orqa devori (suratda yo'q), balandligi. Konturi xaritadagidek; surat nisbatidan hisoblaganda haqiqiysi kattaroq bo'lishi mumkin (old tomoni 7-8 m, xaritada 5 m).
// 2) Xo'ja Imom, Ruhobod jome va Naqshin masjidlari: ko'rinishini bilmaymiz, shuning uchun gumbazsiz oddiy g'isht bino (TAXMIN).
// To'qnashuv konturi o'zgarmaydi: hech narsa xaritadagi devor chizig'idan tashqariga chiqmaydi (peshtoq chiziqda, ikki yon devor undan 0,2 m ichkarida). Hovli darvozasi: DARVOZA, pastda.
import * as THREE from 'three';
import { MeshBuilder, lin, rng } from '../util.js';
import { toTexture, archPoints } from '../textures.js';
import { royxat } from './poydevor.js';
import { balandlik } from './relyef.js';

export const MASJID = [
  { nom: "Qo'rg'oncha", x: -271.5, y: -316, H: 4.9, old: 1, hovli: 2 },       // old, hovli: konturning nechanchi tomoni (data.js tartibida)
  { nom: "Xo'ja Imom", x: -423.8, y: -631.3, H: 5.2 },
  { nom: 'Ruhobod jome', x: -659.5, y: -543.8, H: 7.0 },                       // balandligi xaritada yozilgan
  { nom: 'Naqshin', x: -473.2, y: -858.8, H: 5.2 },
];
export const HISOB = { bino: 0, yashirildi: 0, uchburchak: 0, gumbaz: 0 };
const topish = city => MASJID.map(m => ({ m, b: city.buildings.find(b => (b.t === 4 || b.t === 5) && Math.hypot(b.cx - m.x, b.cy - m.y) < 1.5) })).filter(q => q.b);

// Tasodifiy gumbazlar (city.js, `minor`): masjidlarning hech birida qolmaydi, xaritada gumbazi va rangi yozilmagan (halqaning eng baland joyidan 443 m naridagisi ham ko'rinib turardi).
// Ikkita maqbaraniki qoladi: maqbara gumbazli bo'ladi, faqat rangi taxmin, ikkalasi ham halqadan 1 km dan uzoq.
export const gumbazsiz = minor => minor.filter(d => { if (!d.tomb) HISOB.gumbaz++; return d.tomb; });

// Asl devor va tomning uchburchaklari yashiriladi (nuqtaga yig'iladi): o'rniga pastdagi g'isht devor turadi.
export function yashir(guruh, city) {
  const Q = topish(city).map(q => new Set(q.b.pts.map(p => Math.round(p[0] * 10) + '|' + Math.round(-p[1] * 10)))); if (!Q.length) return;
  for (const o of guruh.children) {
    const g = o.geometry; if (!g || !g.index || !o.material || !o.material.map) continue;
    const P = g.attributes.position.array, I = g.index.array, k = i => Math.round(P[i * 3] * 10) + '|' + Math.round(P[i * 3 + 2] * 10); let bor = false;
    const s = g.boundingBox; if (s && !MASJID.some(m => m.x > s.min.x - 20 && m.x < s.max.x + 20 && -m.y > s.min.z - 20 && -m.y < s.max.z + 20)) continue;
    for (let i = 0; i < I.length; i += 3) { const a = k(I[i]), q = Q.find(t => t.has(a)); if (q && q.has(k(I[i + 1])) && q.has(k(I[i + 2]))) { I[i + 1] = I[i + 2] = I[i]; HISOB.yashirildi++; bor = true; } }
    if (bor) g.index.needsUpdate = true;
  }
}

// ---------- rasmlar (kodda chiziladi) ----------
export const GT = 2.5;                                                                 // m: g'isht rasmining tomoni
function gishtRasm(n = 1024) {                                                  // 25 x 5 sm yassi pishiq g'isht, qalin loy qorishma
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rng(1907), Q = 40, h = n / Q, RANG = ['#b3a085', '#a89379', '#bbaa8f', '#a08a70', '#b4987f', '#978370', '#bfb097', '#aa9079', '#a39984'];
  g.fillStyle = '#9a8b74'; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 9000; k++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(70,56,38,${0.10 + r() * 0.16})` : `rgba(214,198,166,${0.08 + r() * 0.14})`; g.fillRect(r() * n, r() * n, 1 + r() * 4, 1 + r() * 2); }
  for (let j = 0; j < Q; j++) {
    const oraliq = n / 10; let x = (j % 2) * oraliq / 2 + (r() - 0.5) * 14; const bosh = x, oxir = x + n;
    while (x < oxir - 4) {
      let w = oraliq * (0.86 + r() * 0.28); if (oxir - x - w < oraliq * 0.55) w = oxir - x;
      const e = 2.6 + r() * 2, t = 2.4 + r() * 1.6, rang = RANG[r() * RANG.length | 0], q = [r() * 2.4, r() * 2.4, r() * 2.4, r() * 2.4], och = r();
      for (const d of [0, -n]) {
        const X = x + d; if (X > n || X + w < 0) continue;
        g.fillStyle = rang; g.beginPath(); g.moveTo(X + e, j * h + t + q[0]); g.lineTo(X + w - e, j * h + t + q[1]); g.lineTo(X + w - e, (j + 1) * h - t - q[2]); g.lineTo(X + e, (j + 1) * h - t - q[3]); g.closePath(); g.fill();
        g.fillStyle = och < 0.5 ? `rgba(50,38,26,${och * 0.36})` : `rgba(255,240,212,${(och - 0.5) * 0.34})`; g.fill();
        g.fillStyle = 'rgba(255,244,220,0.22)'; g.fillRect(X + e, j * h + t + 1, w - 2 * e, 2); g.fillStyle = 'rgba(40,28,16,0.34)'; g.fillRect(X + e, (j + 1) * h - t - 2.6, w - 2 * e, 2.6);      // tepasi yorug', tagi soyada
      }
      x += w;
    }
  }
  return c;
}
let gt = null; export const gishtTex = () => gt || (gt = toTexture(gishtRasm()));      // maqbara.js ham shu rasmni ishlatadi
function buyumRasm() {                                                          // chapdan: o'yma eshik (1 x 2), panjarali deraza (1 x 2), suvoq (2 x 2)
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), r = rng(2018);
  g.fillStyle = '#3f2818'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#6e472a'; g.fillRect(16, 14, 224, 498);
  for (let k = 0; k < 420; k++) { g.fillStyle = r() < 0.5 ? `rgba(40,22,10,${0.10 + r() * 0.16})` : `rgba(190,138,88,${0.05 + r() * 0.12})`; g.fillRect(16 + r() * 222, 14 + r() * 470, 1 + r() * 1.6, 20 + r() * 90); }
  for (const x0 of [24, 134]) {
    for (const [y0, h] of [[26, 104], [146, 190], [352, 138]]) {
      g.fillStyle = '#4c2f1a'; g.fillRect(x0, y0, 98, h); g.fillStyle = '#7d5433'; g.fillRect(x0 + 6, y0 + 6, 86, h - 12); g.strokeStyle = '#4a2d18'; g.lineWidth = 3; g.strokeRect(x0 + 14, y0 + 14, 70, h - 28);
      const n = Math.max(1, Math.round((h - 34) / 62));
      for (let k = 0; k < n; k++) { const cx = x0 + 49, cy = y0 + 17 + (h - 34) * (k + 0.5) / n; g.strokeStyle = '#532f18'; g.lineWidth = 2.4; for (let a = 0; a < 8; a++) { g.save(); g.translate(cx, cy); g.rotate(a * Math.PI / 4); g.beginPath(); g.ellipse(0, -13, 5.4, 12, 0, 0, 7); g.stroke(); g.restore(); } g.fillStyle = '#9a6b41'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); }
    }
  }
  g.fillStyle = 'rgba(20,10,4,0.8)'; g.fillRect(126, 14, 4, 498); g.strokeStyle = '#2a2622'; g.lineWidth = 5; for (const x of [112, 144]) { g.beginPath(); g.arc(x, 268, 9, 0, 7); g.stroke(); }
  // Panjara: olti qirrali katak, ganch. Orqasi qorong'i xona.
  g.save(); g.beginPath(); g.rect(256, 0, 256, 512); g.clip(); g.fillStyle = '#17130f'; g.fillRect(256, 0, 256, 512); g.strokeStyle = '#cfc6b4'; g.lineWidth = 8; const R = 21, dx = R * Math.sqrt(3), dy = R * 1.5;
  for (let j = -1; j < 19; j++) for (let i = -1; i < 9; i++) { const cx = 256 + i * dx + (j & 1) * dx / 2, cy = j * dy; g.beginPath(); for (let a = 0; a <= 6; a++) { const t = Math.PI / 6 + a * Math.PI / 3; g[a ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * R, cy + Math.sin(t) * R); } g.stroke(); }
  g.strokeStyle = '#b9ad98'; g.lineWidth = 34; g.beginPath(); archPoints(256, 512).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](384 + p[0], 512 - p[1])); g.closePath(); g.stroke(); g.restore();
  g.fillStyle = '#bcae96'; g.fillRect(512, 0, 512, 512);
  for (let k = 0; k < 1500; k++) { const v = r(); g.fillStyle = v < 0.55 ? `rgba(96,80,58,${r() * 0.10})` : `rgba(230,218,194,${r() * 0.12})`; g.beginPath(); g.ellipse(512 + r() * 512, r() * 512, 4 + r() * 34, 3 + r() * 20, r() * 3, 0, 7); g.fill(); }
  return c;
}

// ---------- shakl ----------
// Devor tekisligi: x chapdan o'ngga (tashqaridan qaraganda), y poldan balandlik, z tashqariga. Boshi: konturning a nuqtasi.
export class Devor {
  constructor(a, b, pol, G, B) { this.L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.a = a; this.ex = (b[0] - a[0]) / this.L; this.ey = (b[1] - a[1]) / this.L; this.pol = pol; this.G = G; this.B = B; }
  p(x, y, z) { return [this.a[0] + this.ex * x + this.ey * z, this.pol + y, -(this.a[1] + this.ey * x - this.ex * z)]; }
  // g'ishtli to'rtburchak: nuqtalar [x, y, z, u, v], tashqaridan qaraganda soat miliga teskari
  gisht(t, k) { const q = t.map(p => this.p(p[0], p[1], p[2])); this.G.quad4(...q[0], ...q[1], ...q[2], ...q[3], ...t.flatMap(p => [p[3] / GT, p[4] / GT]), k, k, k); }
  // devor (x0..x1, y0..y1) z tekislikda; ravoq: [{ x, y, w, h, d, k }] shu yerda kesiladi, yon yuzi va d chuqurlikdagi orqa yuzi ham chiziladi (k: orqa yuzining yorug'ligi; ochiq: orqa yuzi chizilmaydi; nuqta: o'z shakli)
  yuz(x0, x1, y0, y1, z, ravoq = [], k = 1) {
    const kontur = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => new THREE.Vector2(...p)), R = ravoq.map(r => (r.nuqta || archPoints(r.w, r.h)).map(p => [r.x + p[0], r.y + p[1]])), teshik = R.map(r => r.map(p => new THREE.Vector2(...p)));
    const hammasi = kontur.concat(...teshik), P = i => { const v = hammasi[i], q = this.p(v.x, v.y, z); return [q, [v.x / GT, v.y / GT]]; };
    for (const f of THREE.ShapeUtils.triangulateShape(kontur, teshik)) {
      let [a, b, c] = f; const A = hammasi[a], B = hammasi[b], C = hammasi[c]; if ((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y) < 0) [b, c] = [c, b];
      const q = [P(a), P(b), P(c)]; this.G.tri(...q[0][0], ...q[1][0], ...q[2][0], ...q[0][1], ...q[1][1], ...q[2][1], k, k, k);
    }
    ravoq.forEach((r, n) => {
      const p = R[n], zb = z - r.d; let yo = 0;
      for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); this.gisht([[a[0], a[1], z, 0, yo], [a[0], a[1], zb, r.d, yo], [b[0], b[1], zb, r.d, yo + l], [b[0], b[1], z, 0, yo + l]], k * 0.9); yo += l; }
      if (!r.ochiq) for (let i = 1; i < p.length - 1; i++) { const u = [p[0], p[i + 1], p[i]], q = u.map(v => this.p(v[0], v[1], zb)), t = u.flatMap(v => r.suvoq ? [0.52 + (v[0] - p[0][0]) * 0.18, 0.02 + (v[1] - r.y) * 0.18] : [v[0] / GT, v[1] / GT]); (r.suvoq ? this.B : this.G).tri(...q[0], ...q[1], ...q[2], ...t, r.k, r.k, r.k); }
    });
  }
  eshik(x, w, h, z, k = 1) { const a = this.p(x - w / 2, 0, z), b = this.p(x + w / 2, 0, z), c = this.p(x + w / 2, h, z), d = this.p(x - w / 2, h, z); this.B.quad4(...a, ...b, ...c, ...d, 0.002, 0.004, 0.248, 0.004, 0.248, 0.996, 0.002, 0.996, k, k, k); }
  panjara(x, y, w, z, k = 1) { const h = 2 * w, p = archPoints(w, h); for (let i = 1; i < p.length - 1; i++) { const u = [p[0], p[i + 1], p[i]], q = u.map(v => this.p(x + v[0], y + v[1], z)); this.B.tri(...q[0], ...q[1], ...q[2], ...u.flatMap(v => [0.25 + (v[0] / w + 0.5) * 0.25, v[1] / h]), k, k, k); } }
}

function qurgoncha(q, D, past) {
  const { H, old, hovli } = q.m, n = D.length, Y0 = past - 0.7, ich = 0.2, d = D[old], hp = 1.06, m = d.L / 2, Hp = H + 0.52, T = 0.95;
  D.forEach((w, i) => {
    if (i === old) return;
    const x0 = i === (old + 1) % n ? ich : 0, x1 = w.L - (i === (old + n - 1) % n ? ich : 0);
    w.yuz(x0, x1, Y0, H, 0);
    if (i === hovli) { for (const t of [0.24, 0.76]) w.eshik(w.L * t, 1.04, 1.98, 0.015); w.panjara(w.L * 0.5, 2.55, 0.66, 0.015); }        // hovli tomoni: ikki eshik, tepada panjarali deraza
  });
  for (const [a, b] of [[0, m - hp], [m + hp, d.L]]) d.yuz(a, b, Y0, H, -ich, [{ x: (a + b) / 2, y: 0.45, w: 0.92, h: 3.75, d: 0.11, k: 0.93 }]);      // yon qanotlar: sayoz ravoq
  d.yuz(m - hp, m + hp, Y0, Hp, 0, [{ x: m, y: 0, w: 1.5, h: 4.72, d: 0.8, k: 0.80, suvoq: true }]);                                                        // peshtoq va chuqur ravoq
  d.eshik(m, 1.0, 1.98, -0.77, 0.9); d.panjara(m, 2.62, 0.74, -0.77, 0.95);
  for (const s of [-1, 1]) {                                                    // peshtoqning yon tomonlari: pastda 0,2 m, tomdan tepada butun qalinligi
    const x = m + s * hp, yon = (z0, z1, y0, y1) => s < 0 ? d.gisht([[x, y0, z1, z1, y0], [x, y0, z0, z0, y0], [x, y1, z0, z0, y1], [x, y1, z1, z1, y1]], 0.94) : d.gisht([[x, y0, z0, z0, y0], [x, y0, z1, z1, y0], [x, y1, z1, z1, y1], [x, y1, z0, z0, y1]], 0.94);
    yon(0, -ich, Y0, H); yon(0, -T, H, Hp);
  }
  d.gisht([[m + hp, H, -T, 0, H], [m - hp, H, -T, 2 * hp, H], [m - hp, Hp, -T, 2 * hp, Hp], [m + hp, Hp, -T, 0, Hp]], 0.92);
  d.gisht([[m - hp, Hp, 0, 0, 0], [m + hp, Hp, 0, 2 * hp, 0], [m + hp, Hp, -T, 2 * hp, T], [m - hp, Hp, -T, 0, T]], 0.98);
}
function oddiy(q, D, past, yoldan) {                                            // TAXMIN: har 3-4 metrda sayoz ravoq va kichik panjarali deraza, yo'lga yaqin tomonda eshik
  const { H } = q.m, Y0 = past - 0.7, eshikli = D.map((w, i) => [w.L > 5 ? yoldan(w) : 1e9, i]).sort((a, b) => a[0] - b[0])[0][1];
  D.forEach((w, i) => {
    const n = Math.floor(w.L / 3.3); if (n < 1) { w.yuz(0, w.L, Y0, H, 0); return; }
    const b = w.L / n, en = Math.min(2.0, b - 1.2), orta = Math.floor(n / 2), P = Array.from({ length: n }, (_, k) => ({ x: b * (k + 0.5), y: 0.4, w: en, h: H - 1.35, d: 0.11, k: 0.94 }));
    w.yuz(0, w.L, Y0, H, 0, P); P.forEach((r, k) => { if (i === eshikli && k === orta) w.eshik(r.x, 1.2, 2.2, -0.10); else w.panjara(r.x, H * 0.36, 0.72, -0.10); });
  });
}

// ---------- Qo'rg'oncha hovlisining darvozasi ----------
// O'sha suratda old devorning o'ng burchagidan ko'cha bo'ylab och ko'k quvur ramkali to'siq boshlanadi: oq panjara, o'rtasida gulli halqa, orqasiga och mato tortilgan; hovlidan qaraganda mato kulrang.
// Balandligi suratdan hisoblangan (2 m atrofida). TAXMIN: uzunligi (suratda kamida 6 m), yo'nalishi (bu yerda yo'lga parallel) va qaysi bo'lagi darvoza ekani.
// Ustunlarning joyi masjid burchagidan (m): [old devor bo'ylab o'ngga, ko'chaga qarab]. Qattiq: doira to'siqlar chiroq.js da o'yin ro'yxatiga qo'shiladi ('ustun', metall tovushi).
// Suratda to'siq burchakning o'zidan boshlanadi, bu yerda 0,8 m ichkaridan: modelda yo'l masjidga yaqinroq. Yo'l chetidan 1,3-1,8 m da turganda yangi haydovchi 160 o'tishda 41-50 marta tiqilgan,
// 2,5 m da 13 marta, darvozasiz 14. Ko'chaga yaqinlashtirilsa, o'sha sinov qayta yurgizilsin.
// ODATDA O'CHIQ (&darvoza=1 ko'rsatadi): haydovchi uni faqat oxirgi 24 metrda ko'radi va to'siq ochiq yerda tugaydi, hovlining qolgan devori qanday ekani suratda yo'q (o057-darvoza-1.png).
export const DARVOZA = { yoniq: typeof location !== 'undefined' && /[?&]darvoza=1(&|$)/.test(location.search), ustun: [[0.02, -0.8], [1.43, -1.32], [2.83, -1.84], [5.65, -2.88]], tabaqa: 2, boy: 2.05, r: 0.1, qadam: 0.15, doira: [] };      // oxirgi oraliq: ikki tabaqali darvoza
function darvozaRasm() {                                                       // chapda 440 px: 1,5 x 1,75 m bo'lak; keyin ko'k bo'yoq va matoning orqasi
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(515), W = 440;
  g.fillStyle = '#c4bca9'; g.fillRect(0, 0, W, 512);
  for (let k = 0; k < 60; k++) { const x = r() * W, w = 5 + r() * 26, t = g.createLinearGradient(x, 0, x + w, 0), och = r() < 0.5 ? '255,250,236' : '92,84,70', a = 0.05 + r() * 0.13; t.addColorStop(0, `rgba(${och},0)`); t.addColorStop(0.5, `rgba(${och},${a})`); t.addColorStop(1, `rgba(${och},0)`); g.fillStyle = t; g.fillRect(x, 0, w, 512); }      // mato burmalari
  const kir = g.createLinearGradient(0, 380, 0, 512); kir.addColorStop(0, 'rgba(96,80,56,0)'); kir.addColorStop(1, 'rgba(96,80,56,0.42)'); g.fillStyle = kir; g.fillRect(0, 380, W, 132);
  g.fillStyle = '#34342f'; for (const u of [[[0, 0], [W, 0], [W, 16], [300, 30], [232, 92], [214, 30], [120, 20], [0, 34]]]) { g.beginPath(); u.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); }      // mato osilib qolgan joy: orqasi soya
  const panjara = (rang, dx, dy, w) => {
    g.save(); g.translate(dx, dy); g.strokeStyle = rang; g.lineWidth = w; g.lineCap = 'round'; const ch = (...p) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke(); };
    for (const y of [104, 196, 356, 452]) ch([8, y], [W - 8, y]); for (const x of [44, 88, 132, 308, 352, 396]) ch([x, 104], [x, 500]);
    ch([170, 356], [170, 500]); ch([220, 356], [220, 500]); ch([270, 356], [270, 500]);
    g.beginPath(); g.arc(220, 276, 72, 0, 7); g.stroke(); g.beginPath(); g.arc(220, 276, 13, 0, 7); g.stroke();
    for (let a = 0; a < 8; a++) { g.save(); g.translate(220, 276); g.rotate(a * Math.PI / 4); g.beginPath(); g.ellipse(0, -42, 14, 29, 0, 0, 7); g.stroke(); g.restore(); }
    g.restore();
  };
  panjara('rgba(60,54,44,0.35)', 3, 4, 6); panjara('#eeece4', 0, 0, 5.5);
  g.strokeStyle = '#7fbad0'; g.lineWidth = 9; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(220 + s * 200, 26); g.quadraticCurveTo(220 + s * 96, 26, 220 + s * 62, 48); g.quadraticCurveTo(220 + s * 28, 68, 220, 44); g.stroke(); }      // tepasidagi bukilgan quvur
  g.fillStyle = '#7fbad0'; g.fillRect(W, 0, 36, 512); for (let k = 0; k < 90; k++) { g.fillStyle = r() < 0.6 ? `rgba(255,255,255,${r() * 0.16})` : `rgba(70,60,48,${r() * 0.3})`; g.fillRect(W + r() * 34, r() * 512, 1 + r() * 3, 2 + r() * 16); }
  g.fillStyle = '#8b877d'; g.fillRect(W + 36, 0, 36, 512); g.fillStyle = 'rgba(50,46,40,0.35)'; g.fillRect(W + 36, 430, 36, 82);
  return c;
}
function quvur(M, a, b, r, yon) {                                                // to'rt qirrali quvur; yon: ko'ndalang o'qlaridan biri
  const d = new THREE.Vector3().subVectors(b, a).normalize(), s = new THREE.Vector3().crossVectors(d, yon).normalize().multiplyScalar(r), t = new THREE.Vector3().crossVectors(s, d).normalize().multiplyScalar(r), B = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(q => new THREE.Vector3().addScaledVector(s, q[0]).addScaledVector(t, q[1]));
  for (let i = 0; i < 4; i++) { const p = B[i], q = B[(i + 1) % 4]; M.quad4(...[a, a, b, b].flatMap((o, k) => { const v = k === 0 || k === 3 ? p : q; return [o.x + v.x, o.y + v.y, o.z + v.z]; }), 0.876, 0.02, 0.918, 0.02, 0.918, 0.98, 0.876, 0.98, 1, 1, 1); }
  M.quad4(...[0, 1, 2, 3].flatMap(k => [b.x + B[k].x, b.y + B[k].y, b.z + B[k].z]), 0.88, 0.4, 0.91, 0.4, 0.91, 0.5, 0.88, 0.5, 1, 1, 1);
}
function darvoza(K, f) {                                                         // K: masjidning burchagi, f: old devor yo'nalishi (chapdan o'ngga)
  const M = new MeshBuilder(), { ustun, tabaqa, boy, r, qadam } = DARVOZA, joy = ustun.map(([a, b]) => [K[0] + f[0] * a + f[1] * b, K[1] + f[1] * a - f[0] * b]), nuqta = (x, y, h) => new THREE.Vector3(x, balandlik(x, y) + h, -y), Y = new THREE.Vector3(0, 1, 0); DARVOZA.doira = [];
  joy.forEach((p, i) => {
    const u = joy[i + 1] || joy[i - 1], ex = new THREE.Vector3(u[0] - p[0], 0, p[1] - u[1]).normalize(); quvur(M, nuqta(...p, -0.3), nuqta(...p, boy), 0.038, ex); if (!joy[i + 1]) return;
    const L = Math.hypot(u[0] - p[0], u[1] - p[1]), n = i === joy.length - 2 ? tabaqa : 1, c = t => [p[0] + (u[0] - p[0]) * t / L, p[1] + (u[1] - p[1]) * t / L];
    for (let k = 0; k <= Math.ceil(L / qadam); k++) DARVOZA.doira.push([...c(Math.min(L, k * qadam)), r, 0, 0, 0, 'ustun']);
    for (let k = 0; k < n; k++) {
      const a = c(L * k / n + (k ? 0.02 : 0.05)), b = c(L * (k + 1) / n - (k + 1 < n ? 0.02 : 0.05)), past = 0.14, tepa = boy - 0.12;
      for (const h of [past, tepa]) quvur(M, nuqta(...a, h), nuqta(...b, h), 0.022, Y); if (n > 1) for (const q of [a, b]) quvur(M, nuqta(...q, past - 0.03), nuqta(...q, tepa + 0.03), 0.024, ex);
      const [A, B, C, D] = [nuqta(...a, past), nuqta(...b, past), nuqta(...b, tepa), nuqta(...a, tepa)], q = [A, B, C, D].flatMap(v => [v.x, v.y, v.z]), o = [B, A, D, C].flatMap(v => [v.x, v.y, v.z]);
      M.quad4(...q, 0.004, 0.004, 0.854, 0.004, 0.854, 0.996, 0.004, 0.996, 1, 1, 1); M.quad4(...o, 0.94, 0.01, 0.99, 0.01, 0.99, 0.99, 0.94, 0.99, 1, 1, 1);
    }
  });
  return M.build();
}

export function masjidQur(city, sites, env) {
  const guruh = new THREE.Group(), T = topish(city), tom = lin('#a59680'); guruh.name = 'relyef-masjid'; if (!T.length) return guruh;
  const gisht = env.reg(new THREE.MeshStandardMaterial({ map: gishtTex(), vertexColors: true, roughness: 0.95 })), buyum = env.reg(new THREE.MeshStandardMaterial({ map: toTexture(buyumRasm(), { repeat: false }), vertexColors: true, roughness: 0.9 }));
  const poy = royxat(city, sites), yoldan = w => { const [x, , z] = w.p(w.L / 2, 0, 0), y = -z; let e = 1e9; for (const r of city.roads) if (r.cls <= 5 && !(r.fl & 2)) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); e = Math.min(e, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y)); } return e; };
  for (const q of T) {
    const f = poy.find(p => p.pts === q.b.pts); if (!f) continue;
    const G = new MeshBuilder(), B = new MeshBuilder(), pts = q.b.pts, D = pts.map((a, i) => new Devor(a, pts[(i + 1) % pts.length], f.tag, G, B)), past = f.past - f.tag, H = q.m.H;
    (q.m.old === undefined ? oddiy : qurgoncha)(q, D, past, yoldan);
    // yassi tom (taxmin): kontur bo'yicha, Qo'rg'onchada old qanotlar 0,2 m ichkarida
    const uch = pts.map((p, i) => { if (q.m.old === undefined || (i !== q.m.old && i !== (q.m.old + 1) % pts.length)) return p; const d = D[q.m.old]; return [p[0] - d.ey * 0.2, p[1] + d.ex * 0.2]; }), v = uch.map(p => new THREE.Vector2(p[0], p[1]));
    for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { let [a, b, c] = t; if ((v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[c].x - v[a].x) * (v[b].y - v[a].y) < 0) [b, c] = [c, b]; B.tri(v[a].x, f.tag + H, -v[a].y, v[b].x, f.tag + H, -v[b].y, v[c].x, f.tag + H, -v[c].y, 0.6, 0.2, 0.9, 0.2, 0.9, 0.7, ...tom.map(z => z * 1.6)); }
    const qosh = (g, mat, nom = 'relyef-masjid') => { if (!g) return; const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.name = nom; guruh.add(o); HISOB.uchburchak += g.index.count / 3; };
    qosh(G.build(), gisht); qosh(B.build(), buyum);
    if (DARVOZA.yoniq && q.m.old !== undefined) { const d = D[q.m.old]; qosh(darvoza(pts[(q.m.old + 1) % pts.length], [d.ex, d.ey]), env.reg(new THREE.MeshStandardMaterial({ map: toTexture(darvozaRasm(), { repeat: false }), vertexColors: true, roughness: 0.62 })), 'relyef-darvoza'); }
    HISOB.bino++;
  }
  return guruh;
}

// Qo'rg'oncha hovlisidagi tanasi oqlangan katta qayrag'och (suratda bor). Daraxtlar guruhining o'zi uchtadan (yaqin toj, uzoq toj, tana) qo'shiladi: to'siq, barg va oqlangan tana boshqa daraxtlardagidek ishlaydi.
export const DARAXT = { x: -264.9, y: -312.4, toj: 4.3, boy: 3.7, tana: 4.0 };      // joyi va o'lchami TAXMIN: suratda devordan bir necha metr narida
export function daraxtQosh(t, city, yer) {
  if (!topish(city).some(q => q.m.old !== undefined)) return;
  const [hi, lo, tn] = t.group.children, { x, y, toj, boy, tana } = DARAXT, M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7), yangi = [hi, lo, tn].map(o => { const n = new THREE.InstancedMesh(o.geometry, o.material, 1); n.castShadow = true; n.receiveShadow = o !== tn; return n; }), h = yer(x, y);
  yangi[0].setMatrixAt(0, M.compose(new THREE.Vector3(x, h + tana + boy * 0.72, -y), Q, new THREE.Vector3(toj, boy, toj))); yangi[0].setColorAt(0, new THREE.Color('#557b3d'));
  yangi[1].instanceMatrix = yangi[0].instanceMatrix; yangi[1].instanceColor = yangi[0].instanceColor; yangi[1].visible = false;
  yangi[2].setMatrixAt(0, M.compose(new THREE.Vector3(x, h - 0.3, -y), Q, new THREE.Vector3(toj * 0.1 + 0.12, tana + boy * 0.5, toj * 0.1 + 0.12)));
  for (const o of yangi) { o.computeBoundingSphere(); t.group.add(o); } t.count++;
}
