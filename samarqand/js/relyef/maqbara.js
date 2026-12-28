// Oqsaroy va Ruhobod maqbaralari: asl kod (monuments.js) ikkalasini oddiy g'isht quti va yarim shar qilib chizadi. Bu yerda suratga qarab qayta chizilgan, suratning o'zi ishlatilmagan.
// OQSAROY. Surat: Wikimedia Commons, "Aksaray Mausoleum in Samarkand 1" va "5" (Akhemen, 2018-05-12 18:57). Tomonlari: kunbotar oldi quyoshi (azimut 288 daraja) tushgan tomon g'arbiy, xaritadagi
//   yo'lka ham g'arbiy devorga, burchakdan 7,7 m narida kiradi. O'lchamlari suratdan HISOBLANGAN: kamera joyi, burchagi va 22 nuqta birga topilgan, masshtabni xaritadagi shimoliy devor (15,8 m) beradi;
//   qoldiq 0,5 piksel, topilgan kamera joyi xaritadagi xizmat yo'lining ustida chiqdi. Devor 7,25 m, peshtoq 8,3 m, gumbaz tagi 12,4 m, uchi 18,4 m (aniqligi taxminan 5 %).
//   TAXMIN: sharqiy va janubiy tomoni (suratda yo'q, sharqiysi g'arbiyning aksi), shimoliy ravoq ichidagi eshik. Aslida hovlisi ko'chadan taxminan 1 m past, bizda teng.
// RUHOBOD. Surat: "Ak Serai Mausoleum, Samarkand (489666)" (nomi xato, ko'rinishi Ruhobodniki) va "Samarcanda, varios 5". Balandliklari old tomonidan olingan bitta suratdan: tanasi 10,5 m, pog'onasi 14,2 m,
//   gumbaz uchi 22,2 m, masshtabi xaritadagi janubiy devor (13,6 m); aniqligi taxminan 10 %. TAXMIN: oq bezakli eshik janubda (xaritada yo'lka shu devorning o'rtasiga kiradi), qolgan uch devori oddiy.
// To'qnashuv konturi o'zgarmaydi: hech narsa xaritadagi devor chizig'idan tashqariga chiqmaydi (tarnovlardan tashqari, ular 6,7 m balandda).
import * as THREE from 'three';
import { MeshBuilder, rng } from '../util.js';
import { toTexture } from '../textures.js';
import { heightAt } from './terrain.js';
import { Devor, GT, gishtTex } from './masjid.js';

export const MAQBARA = { uchburchak: 0, olindi: 0 };

// ---------- rasm: bitta atlas, 1024 x 1024 ----------
// chapda gumbazning 1/6 bo'lagi (512 x 1024), o'ngda panjara (496 x 640, 1,94 x 2,5 m), eshik (192 x 384, 1 x 2 m), oq ganch, to'q yog'och, qora, yashil-qora, och silindrning 1/10 bo'lagi (296 x 280). Bo'laklar orasida 12-16 px zaxira: qo'shnisining rangi sizmasin
const J = (x0, y0, x1, y1) => ({ x0: x0 / 1024, y0: 1 - y1 / 1024, w: (x1 - x0) / 1024, h: (y1 - y0) / 1024 }), YER = { gumbaz: J(0, 0, 512, 1024), panjara: J(528, 0, 1024, 640), eshik: J(512, 640, 704, 1024), oq: J(708, 644, 796, 732), yogoch: J(804, 644, 892, 732), qora: J(900, 644, 956, 732), yashil: J(964, 644, 1020, 732), krem: J(716, 744, 1012, 1024) };
function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), r = rng(1470);
  // gumbaz: pastdan tepaga g'isht qatorlari; pastki yarmida romb to'ri, tepasi ochroq
  const P = [[184, 156, 119], [190, 163, 126], [177, 150, 114], [195, 169, 133], [171, 144, 109]]; g.save(); g.beginPath(); g.rect(0, 0, 528, 1024); g.clip();
  for (let j = 0; j < 128; j++) { const y = 1016 - j * 8, t = j / 127, och = 0.98 + 0.12 * t; for (let x = (j % 2) * -16; x < 528; x += 32) { const q = P[r() * P.length | 0], k = och * (0.93 + r() * 0.14); g.fillStyle = `rgb(${q[0] * k | 0},${q[1] * k | 0},${q[2] * k * (0.96 + 0.08 * t) | 0})`; g.fillRect(x, y, 32, 8); } }
  g.fillStyle = 'rgba(84,62,40,0.28)'; for (let j = 0; j < 128; j++) g.fillRect(0, j * 8 + 6, 528, 2);
  for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) {                      // romb: 85 x 76 px, chetlari to'q g'isht, ichida ochroq kichik romb; tepaga qarab xiralashadi (suratda pastki yarmida)
    const x = (i + (j % 2) / 2) * 512 / 6 + 21, y = 1024 - 78 - j * 38, romb = k => { g.beginPath(); g.moveTo(x, y - 38 * k); g.lineTo(x + 42.7 * k, y); g.lineTo(x, y + 38 * k); g.lineTo(x - 42.7 * k, y); g.closePath(); };
    for (const s of [0, -512, 512]) { g.save(); g.translate(s, 0); const k = 1 - j / 11; g.strokeStyle = `rgba(104,78,52,${0.5 * k})`; g.lineWidth = 6; romb(1); g.stroke(); g.fillStyle = `rgba(214,188,150,${0.42 * k})`; romb(0.42); g.fill(); g.restore(); }
  }
  for (let k = 0; k < 240; k++) { g.fillStyle = r() < 0.6 ? `rgba(70,52,36,${r() * 0.12})` : `rgba(236,220,190,${r() * 0.12})`; g.beginPath(); g.ellipse(r() * 512, r() * 1024, 6 + r() * 40, 4 + r() * 22, 0, 0, 7); g.fill(); }
  g.restore();
  // panjara: pishiq g'isht rangidagi to'siqda dumaloq teshiklar
  g.fillStyle = '#b39a72'; g.fillRect(528, 0, 496, 640); for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(90,70,46,0.16)' : 'rgba(228,210,176,0.16)'; g.fillRect(528 + r() * 490, r() * 640, 2 + r() * 6, 2 + r() * 5); }
  for (let j = 0; j < 24; j++) for (let i = 0; i < 17; i++) { const x = 528 + 8 + i * 32 + (j % 2 ? 16 : 0), y = 10 + j * 27.7; g.fillStyle = '#1a140e'; g.beginPath(); for (let a = 0; a < 6; a++) g[a ? 'lineTo' : 'moveTo'](Math.min(1024, Math.max(530, x + 12.4 * Math.cos(Math.PI / 6 + a * Math.PI / 3))), y + 12.4 * Math.sin(Math.PI / 6 + a * Math.PI / 3)); g.closePath(); g.fill(); }
  // ikki tavaqali yog'och eshik
  g.fillStyle = '#4a2f1a'; g.fillRect(512, 640, 192, 384); for (const x0 of [522, 610]) { g.fillStyle = '#8a5a32'; g.fillRect(x0, 652, 84, 372); for (const [y0, h] of [[664, 92], [768, 120], [900, 112]]) { g.fillStyle = '#5b3a20'; g.fillRect(x0 + 10, y0, 64, h); g.fillStyle = '#96663a'; g.fillRect(x0 + 17, y0 + 7, 50, h - 14); } }
  for (let k = 0; k < 260; k++) { g.fillStyle = r() < 0.5 ? 'rgba(50,28,12,0.16)' : 'rgba(206,154,98,0.10)'; g.fillRect(518 + r() * 178, 650 + r() * 300, 1 + r() * 2, 20 + r() * 70); }
  for (const [x, w, rang] of [[704, 96, '#e8e1d2'], [800, 96, '#4b3524'], [896, 64, '#0d0a08'], [960, 64, '#2f3730']]) { g.fillStyle = rang; g.fillRect(x, 640, w, 100); }
  g.save(); g.beginPath(); g.rect(704, 740, 320, 284); g.clip(); g.fillStyle = '#d8c69c'; g.fillRect(704, 740, 320, 284);      // och g'isht: yupqa qatorlar, farqi kam
  for (let j = 0; j < 46; j++) for (let i = -1; i < 10; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(150,122,80,${v * 0.22})` : `rgba(250,238,208,${(v - 0.5) * 0.3})`; g.fillRect(704 + i * 32 + (j % 2) * 16, 744 + j * 6.1, 31, 5.2); }
  g.fillStyle = 'rgba(128,102,66,0.20)'; for (let j = 0; j < 47; j++) g.fillRect(704, 743 + j * 6.1, 320, 1); g.restore();
  return c;
}

// ---------- shakl ----------
// Ravoq: egri chizig'i Oqsaroyning g'arbiy peshtog'idan o'lchangan ([o'qdan uzoqligi, uchidan pastligi], yarim enga nisbatan). q: tikligi. Chap pastdan soat mili bo'yicha.
const EGRI = [[1, 0.956], [0.98, 0.82], [0.925, 0.71], [0.87, 0.63], [0.782, 0.524], [0.689, 0.432], [0.534, 0.296], [0.374, 0.189], [0.209, 0.092], [0, 0]];
const ravoq = (w, h, q = 1) => { const a = w / 2, P = EGRI.map(([u, v]) => [-u * a, h - v * a * q]); return [[-a, 0], ...P, ...P.slice(0, -1).reverse().map(p => [-p[0], p[1]]), [a, 0]]; };
const tort = (w, h) => [[-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0]];
class Bino {
  constructor(pol) { this.G = new MeshBuilder(); this.B = new MeshBuilder(); this.pol = pol; }
  devor(a, b, pol = this.pol) { return new Devor(a, b, pol, this.G, this.B); }
  // devor tekisligidagi ko'pburchak (soat mili bo'yicha nuqtalar): atlasning j bo'lagi, S: bo'lakning haqiqiy o'lchami (m); berilmasa butun bo'lak cho'ziladi
  yop(d, P, x, y, z, j, S = null, k = 1) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const uv = p => [j.x0 + j.w * (p[0] - x0) / (S ? S[0] : x1 - x0), j.y0 + j.h * (p[1] - y0) / (S ? S[1] : y1 - y0)];
    for (let i = 1; i < P.length - 1; i++) { const q = [P[0], P[i + 1], P[i]], w = q.map(p => d.p(x + p[0], y + p[1], z)); this.B.tri(...w[0], ...w[1], ...w[2], ...q.flatMap(uv), k, k, k); }
  }
  // aylanish jismi (silliq): prof [[r, z], ...] pastdan tepaga, markazi (x, y) xaritada; uv(i, j) => [u, v]
  aylan(mb, x, y, prof, seg, uv, rang) {
    const n = prof.length, bosh = mb.count;
    for (let j = 0; j < n; j++) {
      const a = prof[Math.max(0, j - 1)], b = prof[Math.min(n - 1, j + 1)]; let nr = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, s = Math.sin(t), c = Math.cos(t), q = uv(i, j); mb.vert(x + prof[j][0] * s, this.pol + prof[j][1], -y + prof[j][0] * c, nr * s, ny, nr * c, q[0], q[1], ...rang); }
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = bosh + j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; mb.i.push(a, b, d, a, d, c); }
  }
  // atrofi bo'ylab tik yuzlar va tepa halqa: K ko'pburchak (soat miliga teskari), z0..z1; ichki r radiusgacha yopiladi
  pogona(K, x, y, z0, z1, r, rang) {
    const n = K.length; let u = 0;
    for (let i = 0; i < n; i++) {
      const a = K[i], b = K[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), A = this.pol + z0, C = this.pol + z1; this.G.quad4(a[0], A, -a[1], b[0], A, -b[1], b[0], C, -b[1], a[0], C, -a[1], u / GT, z0 / GT, (u + L) / GT, z0 / GT, (u + L) / GT, z1 / GT, u / GT, z1 / GT, ...rang); u += L;
      const ic = p => { const l = Math.hypot(p[0] - x, p[1] - y) || 1; return [x + (p[0] - x) / l * r, y + (p[1] - y) / l * r]; }, c = ic(b), d = ic(a); this.G.quad4(a[0], C, -a[1], b[0], C, -b[1], c[0], C, -c[1], d[0], C, -d[1], a[0] / GT, a[1] / GT, b[0] / GT, b[1] / GT, c[0] / GT, c[1] / GT, d[0] / GT, d[1] / GT, ...rang);
    }
  }
  tom(K, z, rang) { const a = K.map(p => [p[0], this.pol + z, -p[1]]); this.G.quad4(...a[0], ...a[1], ...a[2], ...a[3], ...K.flatMap(p => [p[0] / GT, p[1] / GT]), ...rang); }
  boya(dan, t) { const c = this.G.c; for (let i = dan; i < c.length; i++) c[i] *= t[i % 3]; }                     // shu paytgacha qo'shilgan devorlarning rangi
}
const sekkiz = (x, y, f, yarim, yuz) => { const e = yuz / 2, P = [[-e, -yarim], [e, -yarim], [yarim, -e], [yarim, e], [e, yarim], [-e, yarim], [-yarim, e], [-yarim, -e]]; return P.map(([a, b]) => { const o = f.toMap(a, b), c = f.toMap(0, 0); return [x + o[0] - c[0], y + o[1] - c[1]]; }); };
// makeFrame da o'ng o'q ko'zguda turishi mumkin: ko'pburchak doim soat miliga teskari bo'lsin
const teskari = K => { let s = 0; for (let i = 0; i < K.length; i++) { const a = K[i], b = K[(i + 1) % K.length]; s += a[0] * b[1] - b[0] * a[1]; } return s < 0 ? K.slice().reverse() : K; };

function oqsaroy(f, pol) {
  const b = new Bino(pol), H = 7.25, Hp = 8.3, NW = f.toMap(f.W / 2, f.D / 2), NE = f.toMap(-f.W / 2, f.D / 2), SE = f.toMap(-f.W / 2, -f.D / 2), SW = f.toMap(f.W / 2, -f.D / 2), Y0 = -0.8;
  // panjarali deraza va eshikcha: devorda chuqurcha, ichida panjara
  const oyna = (x, eshikcha = true) => [{ x, y: 5.38, w: 0.86, h: 1.04, nuqta: ravoq(0.86, 1.04, 0.62), d: 0.14, ochiq: true, j: YER.panjara, S: [1.985, 2.56] }, { x, y: 1.95, w: 0.86, h: 0.97, nuqta: ravoq(0.86, 0.97, 0.62), d: 0.14, ochiq: true, j: YER.panjara, S: [1.985, 2.56] }, ...(eshikcha ? [{ x, y: 0, w: 0.92, h: 1.66, nuqta: tort(0.92, 1.66), d: 0.16, ochiq: true, j: YER.eshik }] : [])];
  const tomon = (a, c, { peshtoq = null, oynalar = [], tarnov = [], oq = true }) => {
    const d = b.devor(a, c), T = oynalar.flatMap(x => oyna(x));
    const R = T.slice(); if (peshtoq !== null) R.push({ x: peshtoq, y: 0, w: 4.08, h: 6.7, nuqta: ravoq(4.08, 6.7), d: 0.94, k: 1.12 });
    d.yuz(0, d.L, Y0, H, 0, R); for (const t of T) b.yop(d, t.nuqta, t.x, t.y, -t.d, t.j, t.S || null, 1);
    for (const x of tarnov) { const o = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3) => { const j = YER.yogoch, q = [d.p(x0, y0, z0), d.p(x1, y1, z1), d.p(x2, y2, z2), d.p(x3, y3, z3)]; b.B.quad4(...q[0], ...q[1], ...q[2], ...q[3], j.x0, j.y0, j.x0 + j.w, j.y0, j.x0 + j.w, j.y0 + j.h, j.x0, j.y0 + j.h, 1, 1, 1); }, l = x - 0.07, r = x + 0.07, p = 6.68, t = 6.84, z = 0.75; o(l, p, z, r, p, z, r, t, z, l, t, z); o(l, p, 0, l, p, z, l, t, z, l, t, 0); o(r, p, z, r, p, 0, r, t, 0, r, t, z); o(l, p, 0, r, p, 0, r, p, z, l, p, z); o(l, t, z, r, t, z, r, t, 0, l, t, 0); }
    if (peshtoq === null) return;
    const m = peshtoq, h = 2.88, q = 0.67;                                    // peshtoq: devor bilan bir tekis, faqat tepasi 1 m baland va 0,67 m qalin
    d.yuz(m - h, m + h, H, Hp, 0); d.gisht([[m - h, H, -q, 0, 0], [m - h, H, 0, q, 0], [m - h, Hp, 0, q, Hp - H], [m - h, Hp, -q, 0, Hp - H]], 0.94); d.gisht([[m + h, H, 0, 0, 0], [m + h, H, -q, q, 0], [m + h, Hp, -q, q, Hp - H], [m + h, Hp, 0, 0, Hp - H]], 0.94);
    d.gisht([[m + h, H, -q, 0, 0], [m - h, H, -q, 2 * h, 0], [m - h, Hp, -q, 2 * h, Hp - H], [m + h, Hp, -q, 0, Hp - H]], 0.92); d.gisht([[m - h, Hp, 0, 0, 0], [m + h, Hp, 0, 2 * h, 0], [m + h, Hp, -q, 2 * h, q], [m - h, Hp, -q, 0, q]], 1);
    const chiziq = (x0, y0, x1, y1) => d.gisht([[x0, y0, 0.03, 0, 0], [x1, y0, 0.03, 0.1, 0], [x1, y1, 0.03, 0.1, 0.1], [x0, y1, 0.03, 0, 0.1]], 0.34); chiziq(m - 2.12, 7.55, m + 2.12, 7.62); for (const s of [-1, 1]) chiziq(m + s * 2.12 - 0.035, 1.0, m + s * 2.12 + 0.035, 7.55);      // ravoq atrofidagi ingichka chiziq
    if (oq) b.yop(d, tort(1.72, 2.24), m, 0, -0.91, YER.oq); b.yop(d, tort(1.44, 2.1), m, 0, -0.87, YER.eshik); b.yop(d, ravoq(1.92, 2.5), m, 3.05, -0.90, YER.panjara, [1.94, 2.5]);
  };
  tomon(NW, SW, { peshtoq: 7.2, oynalar: [2.05, 11.4, 14.8], tarnov: [3.34, 11.0] });                                   // g'arb: suratdagi
  tomon(NE, NW, { peshtoq: f.W - 6.82, oynalar: [f.W - 11.8, f.W - 1.9], tarnov: [f.W - 11.26, f.W - 3.25] });           // shimol: suratdagi
  tomon(SE, NE, { peshtoq: f.D - 7.2, oynalar: [f.D - 14.8, f.D - 11.4, f.D - 2.05], tarnov: [f.D - 11.0, f.D - 3.34] }); // sharq: TAXMIN
  tomon(SW, SE, { oynalar: [4, f.W - 4] });                                                                             // janub: TAXMIN
  b.tom([SW, SE, NE, NW], H - 0.04, [0.9, 0.9, 0.9]); b.boya(0, [1.34, 1.22, 0.92]);
  const [cx, cy] = f.toMap(f.W / 2 - 7.75, f.D / 2 - 7.9), jigar = [1.22, 1.04, 0.76], R = 3.84;
  b.pogona(teskari(sekkiz(cx, cy, f, 4.55, 3.77)), cx, cy, H - 0.1, 9.55, R - 0.1, [1.28, 1.16, 0.87]);
  for (let s = 0; s < 10; s++) for (let i = 0; i < 5; i++) {                                                            // och g'ishtli silindr: atlasning bir bo'lagi o'n marta
    const j = YER.krem, t = k => (s + k / 5) / 10 * Math.PI * 2, bosh = b.B.count;
    for (const [k, z] of [[i, 9.4], [i + 1, 9.4], [i + 1, 12.42], [i, 12.42]]) { const x = Math.sin(t(k)), y = Math.cos(t(k)); b.B.vert(cx + R * x, pol + z, -cy + R * y, x, 0, y, j.x0 + 0.001 + (j.w - 0.002) * k / 5, j.y0 + (z > 10 ? j.h * 0.99 : 0.002), 1, 1, 1); }
    b.B.i.push(bosh, bosh + 1, bosh + 2, bosh, bosh + 2, bosh + 3);
  }
  for (let i = 0; i < 112; i++) {                                                                                       // karniz: tik qo'yilgan g'ishtlar
    const a = i / 112 * Math.PI * 2, e = (i + 1) / 112 * Math.PI * 2, r1 = R + 0.13, p = (t, r, z) => [cx + r * Math.sin(t), pol + z, -cy + r * Math.cos(t)], k = i % 2 ? 1 : 0.62, c = jigar.map(v => v * k), u = 0.02 + (i % 9) * 0.1;
    b.G.quad4(...p(a, r1, 12.42), ...p(e, r1, 12.42), ...p(e, r1, 12.86), ...p(a, r1, 12.86), u, 0, u + 0.08, 0, u + 0.08, 0.18, u, 0.18, ...c); b.G.quad4(...p(a, R, 12.42), ...p(e, R, 12.42), ...p(e, r1, 12.42), ...p(a, r1, 12.42), 0, 0, 0.1, 0, 0.1, 0.05, 0, 0.05, 0.35, 0.3, 0.22);
    b.G.quad4(...p(a, r1, 12.86), ...p(e, r1, 12.86), ...p(e, R - 0.02, 12.9), ...p(a, R - 0.02, 12.9), 0, 0, 0.1, 0, 0.1, 0.05, 0, 0.05, ...jigar);
  }
  const PR = [[3.82, 12.88], [3.88, 13.3], [3.9, 13.75], [3.87, 14.3], [3.77, 14.85], [3.57, 15.45], [3.29, 16.0], [2.92, 16.55], [2.45, 17.05], [1.9, 17.5], [1.32, 17.88], [0.7, 18.2], [0.02, 18.4]], uz = [0]; for (let j = 1; j < PR.length; j++) uz.push(uz[j - 1] + Math.hypot(PR[j][0] - PR[j - 1][0], PR[j][1] - PR[j - 1][1]));
  const g = YER.gumbaz, n = PR.length, l = uz[n - 1];
  for (let s = 0; s < 6; s++) {                                                                                         // gumbaz: atlasning bir bo'lagi olti marta
    const bosh = b.B.count, q = 9;
    for (let j = 0; j < n; j++) { const a = PR[Math.max(0, j - 1)], c = PR[Math.min(n - 1, j + 1)]; let nr = c[1] - a[1], ny = a[0] - c[0]; const z = Math.hypot(nr, ny); nr /= z; ny /= z; for (let i = 0; i <= q; i++) { const t = (s + i / q) / 6 * Math.PI * 2, x = Math.sin(t), y = Math.cos(t); b.B.vert(cx + PR[j][0] * x, pol + PR[j][1], -cy + PR[j][0] * y, nr * x, ny, nr * y, g.x0 + 0.001 + (g.w - 0.002) * i / q, g.y0 + g.h * Math.min(0.995, uz[j] / l), 1, 1, 1); } }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < q; i++) { const a = bosh + j * (q + 1) + i, c = a + q + 1; b.B.i.push(a, a + 1, c + 1, a, c + 1, c); }
  }
  b.aylan(b.G, cx, cy, [[0.16, 18.3], [0.13, 18.72], [0.2, 18.8], [0.13, 18.88], [0.3, 19.08], [0.35, 19.24], [0.27, 19.42], [0.07, 19.62], [0.005, 19.82]], 10, (i, j) => [i * 0.05, j * 0.05], [1.2, 0.82, 0.6]);
  return b;
}

function ruhobod(f, pol) {
  const b = new Bino(pol), H = 10.45, S = 14.2, ich = 0.2, Y0 = -0.8, SW = f.toMap(-f.W / 2, f.D / 2), SE = f.toMap(f.W / 2, f.D / 2), NE = f.toMap(f.W / 2, -f.D / 2), NW = f.toMap(-f.W / 2, -f.D / 2), old = b.devor(SW, SE), m = f.W / 2, hp = 3.25;      // f ning oldi janubga qaragan
  for (const [a, c] of [[SE, NE], [NE, NW], [NW, SW]]) { const d = b.devor(a, c); d.yuz(a === SE ? ich : 0, d.L - (c === SW ? ich : 0), Y0, H, 0); }
  old.yuz(0, m - hp, Y0, H, -ich); old.yuz(m + hp, f.W, Y0, H, -ich); old.yuz(m - hp, m + hp, 8.7, H, -ich);
  old.yuz(m - hp, m + hp, Y0, 8.7, 0, [{ x: m, y: 0, w: 3.3, h: 7.0, nuqta: ravoq(3.3, 7.0, 0.85), d: 1.0, k: 0.95 }]);
  for (const s of [-1, 1]) { const x = m + s * hp; old.gisht(s < 0 ? [[x, Y0, -ich, 0, Y0], [x, Y0, 0, ich, Y0], [x, 8.7, 0, ich, 8.7], [x, 8.7, -ich, 0, 8.7]] : [[x, Y0, 0, 0, Y0], [x, Y0, -ich, ich, Y0], [x, 8.7, -ich, ich, 8.7], [x, 8.7, 0, 0, 8.7]], 0.92); }
  old.gisht([[m - hp, 8.7, 0, 0, 0], [m + hp, 8.7, 0, 2 * hp, 0], [m + hp, 8.7, -ich, 2 * hp, ich], [m - hp, 8.7, -ich, 0, ich]], 1);
  const oq = (x0, y0, x1, y1, z, k = 1) => b.yop(old, tort(x1 - x0, y1 - y0), (x0 + x1) / 2, y0, z, YER.oq, null, k);
  for (const s of [-1, 1]) { const x = m + s * 1.99; oq(x - 0.18, 4.2, x + 0.18, 8.2, 0.03); } oq(m - 1.81, 7.82, m + 1.81, 8.2, 0.03); oq(m - 1.81, 7.36, m + 1.81, 7.6, 0.03);                         // oq bezakli hoshiya
  b.yop(old, ravoq(3.24, 2.9, 0.85), m, 4.05, -0.96, YER.oq, null, 0.92); for (const s of [-1, 1]) oq(m + s * 1.3 - 0.33, 0, m + s * 1.3 + 0.33, 4.05, -0.96, 0.95);                                    // ravoq ichi: tepasi oq muqarnas o'rnida, yonlari oq
  b.yop(old, tort(1.94, 3.7), m, 0, -0.93, YER.qora); b.yop(old, tort(1.94, 0.55), m, 0, -0.9, YER.yogoch);
  // sakkiz qirrali pog'ona: keng tomoni 6,6 m, burchagi 4 m; har yuzida sayoz ravoq, to'rt tomonida kichik deraza
  const [cx, cy] = [f.cx, f.cy], K = teskari(sekkiz(cx, cy, f, 6.15, 6.6));
  for (let i = 0; i < 8; i++) { const a = K[i], c = K[(i + 1) % 8], d = b.devor(a, c, pol + H), keng = d.L > 5, w = keng ? 3.3 : 2.5; d.yuz(0, d.L, -0.1, S - H, 0, [{ x: d.L / 2, y: 0.3, w, h: 2.75, nuqta: ravoq(w, 2.75), d: 0.16, k: 0.93 }]); if (keng) b.yop(d, tort(1.12, 1.95), d.L / 2, 0.32, -0.13, YER.yashil); }
  b.boya(0, [1.24, 1.0, 0.74]);
  const rang = [1.2, 0.97, 0.72]; b.tom([SW, SE, NE, NW], H - 0.03, [1.1, 0.95, 0.75]);
  for (let i = 0; i < 8; i++) { const a = K[i], c = K[(i + 1) % 8], z = pol + S, r = 5.4, q = p => { const l = Math.hypot(p[0] - cx, p[1] - cy); return [cx + (p[0] - cx) / l * r, cy + (p[1] - cy) / l * r]; }, u = q(c), v = q(a); b.G.quad4(a[0], z, -a[1], c[0], z, -c[1], u[0], z + 0.25, -u[1], v[0], z + 0.25, -v[1], a[0] / GT, a[1] / GT, c[0] / GT, c[1] / GT, u[0] / GT, u[1] / GT, v[0] / GT, v[1] / GT, ...rang); }
  b.aylan(b.G, cx, cy, [[5.75, S - 0.05], [5.72, S + 0.45], [5.45, S + 0.95]], 40, (i, j) => [i / 40 * 14, j * 0.2], rang);
  const PR = [[5.42, 15.1], [5.28, 15.8], [4.97, 17.0], [4.4, 18.6], [3.55, 20.0], [2.42, 21.05], [1.1, 21.85], [0.02, 22.2]], uz = [0]; for (let j = 1; j < PR.length; j++) uz.push(uz[j - 1] + Math.hypot(PR[j][0] - PR[j - 1][0], PR[j][1] - PR[j - 1][1]));
  b.aylan(b.G, cx, cy, PR, 48, (i, j) => [i / 48 * 13, uz[j] / GT], [1.13, 0.9, 0.68]);
  b.aylan(b.G, cx, cy, [[0.14, 22.1], [0.12, 22.4], [0.26, 22.6], [0.16, 22.8], [0.005, 23.0]], 8, (i, j) => [i * 0.05, j * 0.05], [1.8, 1.7, 1.5]);
  return b;
}

// Asl ikki maqbara olib tashlanadi, o'rniga yuqoridagilar qo'yiladi. env.hero: kechqurungi nur (floodPatch) boshqa yodgorliklardagidek ishlasin.
export function maqbaralar(root, sites, env) {
  let gisht = null, buyum = null;
  for (const [nom, qur] of [['aksaray', oqsaroy], ['rukhobod', ruhobod]]) {
    const f = sites.F[nom], eski = f && root.children.find(o => Math.abs(o.position.x - f.cx) < 1e-6 && Math.abs(o.position.z + f.cy) < 1e-6); if (!eski) continue;
    if (!gisht) { gisht = env.hero(new THREE.MeshStandardMaterial({ map: gishtTex(), vertexColors: true, roughness: 0.94 })); buyum = env.hero(new THREE.MeshStandardMaterial({ map: toTexture(atlas(), { repeat: false }), vertexColors: true, roughness: 0.9 })); }
    root.remove(eski); eski.traverse(o => { if (o.geometry) o.geometry.dispose(); }); MAQBARA.olindi++;
    const b = qur(f, heightAt(f.cx, f.cy)), guruh = new THREE.Group(); guruh.name = 'relyef-maqbara-' + nom;
    for (const [mb, mat] of [[b.G, gisht], [b.B, buyum]]) { const g = mb.build(); if (!g) continue; const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.name = guruh.name; guruh.add(o); MAQBARA.uchburchak += g.index.count / 3; }
    root.add(guruh);
  }
}
