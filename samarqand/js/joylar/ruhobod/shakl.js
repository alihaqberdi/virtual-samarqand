// Ruhobod maqbarasi, bugungi ko'rinishi (tirgaklari olingan, 2018-2024). O'lchamlari suratlar va OpenStreetMap konturidan, ko'rinmagan tomonlari taxminiy
import { Yig, Devor, TUR, GT, ravoq, tort, sur, bol, aUV, gUV, aylan, sekkiz, yotiq, teskari } from './asos.js';

const J = { gumbaz: bol(0, 0, 512, 1024), koshin: bol(512, 1, 1024, 55), ganch: bol(512, 61, 1024, 131), pushti: bol(514, 138, 766, 390), eshik: bol(778, 138, 950, 424), panjara: bol(512, 401, 640, 559), oqcha: bol(652, 404, 708, 460), qora: bol(720, 404, 760, 460), yogoch: bol(652, 474, 708, 530), krem: bol(720, 474, 760, 530), oq: bol(780, 444, 1020, 1016), muqarnas: bol(514, 570, 766, 814), marmar: bol(513, 821, 711, 1019) };
const RANG = [0.66, 0.54, 0.46];      // g'isht tusi: oq ganchga nisbati suratdagidek (0,45)
export const O = { H: 11.3, S: 15.0, supa: 0.45, yon: 10, shim: 11, jan: 13, past: 16 };      // devor, sakkiz qirra tepasi; supaning balandligi va kengligi; pastki maydon
const PR = [[5.62, 15.75], [5.60, 16.4], [5.42, 17.3], [5.02, 18.4], [4.40, 19.5], [3.55, 20.55], [2.50, 21.4], [1.25, 22.1], [0.02, 22.55]];
const toliq = j => () => [j.u + j.w / 2, j.v + j.h / 2], chozq = (Y, d, j, x0, x1, y0, y1, z, k = 1) => d.yuz(Y, x0, x1, y0, y1, z, [], aUV(j, [x0, y0, x1 - x0, y1 - y0]), k);

// ko'k koshin hoshiyali kirish (g'arb va shimol). oqIchi: hoshiya ichi suvalgan (shimol), aks holda g'isht
function kokKirish(d, G, B, m, oqIchi) {
  const a = 2.35, h = 6.9, e = 0.5, T = { P: sur(tort(2 * (a - e), h - e), m, 0), d: 0.13 }, z = -0.13, w = 2.45, ap = 4.95;
  const lenta = (x0, y0, x1, y1, tik) => { const L = tik ? y1 - y0 : x1 - x0, n = Math.max(1, Math.round(L / 4)), j = J.koshin; for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, P = tik ? [[x0, y0 + L * p], [x1, y0 + L * p], [x1, y0 + L * q], [x0, y0 + L * q]] : [[x0 + L * p, y0], [x0 + L * q, y0], [x0 + L * q, y1], [x0 + L * p, y1]], b = [j.u, j.v], c = [j.u + j.w, j.v], g = [j.u + j.w, j.v + j.h], f = [j.u, j.v + j.h]; B.tort(P.map(t => d.p(t[0], t[1], 0.025)), tik ? [b, f, g, c] : [b, c, g, f]); } };
  lenta(m - a, 0.1, m - a + e, h, true); lenta(m + a - e, 0.1, m + a, h, true); lenta(m - a + e, h - e, m + a - e, h, false);
  for (const s of [-1, 1]) d.quti(G, m + s * (a + 0.05) - 0.05, m + s * (a + 0.05) + 0.05, 0, h + 0.1, 0, 0.05); d.quti(G, m - a, m + a, h, h + 0.1, 0, 0.05);
  const R = { P: sur(ravoq(w, ap - 0.35, 1.0), m, 0.35), d: 0.75, yon: B, yonUV: aUV(J.oqcha, [0, 0, 1, 12]), k: 0.95 }, ich = [[m - a + e, 0], [m - a + e, h - e], [m + a - e, h - e], [m + a - e, 0]];
  if (oqIchi) d.sirt(B, ich, z, [R], aUV(J.krem, [m - 2, 0, 4, 7])); else d.sirt(G, ich, z, [R]); d.tish(G, m - a + e + 0.12, m + a - e - 0.12, h - e - 0.55, 0.1, z);
  d.sirt(B, sur(ravoq(w, ap - 0.35, 1.0), m, 0.35), z - 0.75, [], aUV(J.oq, [m - w / 2, 0, w, 5]), 0.93); chozq(B, d, J.eshik, m - 1.0, m + 1.0, 0.35, 3.45, z - 0.69); d.quti(B, m - 1.12, m + 1.12, 3.45, 3.6, z - 0.75, z - 0.62, toliq(J.yogoch));
  for (const [i, y] of [[0, 0.35], [1, 0.18]]) d.quti(G, m - 1.35, m + 1.35, 0, y, z - 0.75, z + 0.3 + i * 0.36, gUV, 0.95);
}

export async function yasa(f, heightAt, nafas) {
  const { H, S, supa } = O, yerH = heightAt(f.cx, f.cy), pol = yerH + supa, W = f.W, D = f.D, G = new Yig(pol, TUR.gisht), B = new Yig(pol, TUR.oddiy), T = new Yig(pol, TUR.yer), M = new Yig(pol, TUR.yer);
  G.rang = RANG; const SW = f.toMap(-W / 2, D / 2), SE = f.toMap(W / 2, D / 2), NE = f.toMap(W / 2, -D / 2), NW = f.toMap(-W / 2, -D / 2), ich = 0.4, Y0 = -0.3, qosh = (x, y, w, h) => ({ P: sur(tort(w, h), x, y), d: 0.1 });
  const jan = new Devor(SW, SE, pol), shq = new Devor(SE, NE, pol), shm = new Devor(NE, NW, pol), grb = new Devor(NW, SW, pol), karniz = (d, x0, x1, y, z) => { d.quti(G, x0, x1, y - 0.16, y + 0.03, z - 0.25, z + 0.07, p => [p[1] / GT * 1.0, p[0] / GT], 0.93); };

  // ---- janub: oldinga chiqqan peshtoq, oq hoshiya, muqarnasli ravoq ----
  { const d = jan, m = W / 2 - 0.2, hp = 3.5, Hp = 9.2, a = 1.765, y0 = 0.5, w = 3.4, yT = 7.7, qY = 1.35, z1 = -0.12, dz = 1.1;
    const kx = m + hp + 0.62, E = { P: sur(ravoq(0.66, 2.05, 1.1), kx, 0.05), d: 0.16 }; d.yuz(G, 0, m - hp, Y0, H, -ich); d.yuz(G, m + hp, W, Y0, H, -ich, [E]); d.sirt(B, E.P, -ich - 0.16, [], aUV(J.eshik, [kx - 0.33, 0.05, 0.66, 2.05])); d.yuz(G, m - hp, m + hp, Hp, H, -0.28);
    d.yuz(G, m - hp, m + hp, Y0, Hp, 0, [{ P: sur(tort(2 * a, yT - y0), m, y0), d: -z1 }]); d.quti(G, m - hp, m + hp, Hp - 0.08, Hp + 0.04, -0.28, 0.05, p => [p[1] / GT, p[0] / GT], 0.95);
    for (const s of [-1, 1]) { const x = m + s * hp, P = s < 0 ? [[x, Y0, -ich], [x, Y0, 0], [x, Hp, 0], [x, Hp, -ich]] : [[x, Y0, 0], [x, Y0, -ich], [x, Hp, -ich], [x, Hp, 0]], u = [[0, Y0], [ich, Y0], [ich, Hp], [0, Hp]].map(gUV); G.tort(P.map(p => d.p(...p)), u, 0.95); const q = P.map(([X, y, z]) => [X, y < 0 ? Hp : H, z === 0 ? -0.28 : -ich]); G.tort(q.map(p => d.p(...p)), u, 0.95); }
    const oq = toliq(J.oqcha); for (const s of [-1, 1]) { const x = m + s * (a + 0.23); d.quti(B, x - 0.23, x + 0.23, 4.35, 8.45, 0, 0.08, oq); d.quti(B, x - 0.10, x + 0.10, 4.35, 7.75, 0.08, 0.12, oq, 0.93); const v = m + s * (a - 0.05); d.quti(B, v - 0.13, v + 0.13, y0, 4.35, -0.12, 0.05, oq); d.quti(B, v - 0.18, v + 0.18, y0, y0 + 0.45, -0.12, 0.08, oq, 0.96); d.quti(B, v - 0.18, v + 0.18, 4.05, 4.35, -0.12, 0.08, oq, 0.92); }
    chozq(B, d, J.ganch, m - a, m + a, yT, 8.45, 0.05, 0.9); d.quti(B, m - a - 0.46, m + a + 0.46, 8.45, 8.58, 0, 0.12, oq); d.quti(B, m - a, m + a, yT - 0.08, yT, 0, 0.08, oq);
    const ark = sur(ravoq(w, 7.35 - y0, qY), m, y0); d.sirt(B, [[m - a, y0], [m - a, yT], [m + a, yT], [m + a, y0]], z1, [{ P: ark, d: 0.001 }], aUV(J.pushti, [m - a, 4.2, 2 * a, 3.53]));
    await nafas(); B.nur = 1.25; d.qubba(B, m, y0, w, 7.35 - y0, qY, z1, dz, 6, J.muqarnas); const yS = 7.35 - 0.956 * w / 2 * qY, zb = z1 - dz, OQ = aUV(J.oq, [m - w / 2, y0, w, 4.5]);
    d.yuz(B, m - w / 2, m + w / 2, y0, yS, zb, [], OQ, 0.96); for (const s of [-1, 1]) { const x = m + s * w / 2, P = [[x, y0, z1], [x, y0, zb], [x, yS, zb], [x, yS, z1]]; if (s > 0) P.reverse(); B.tort(P.map(p => d.p(...p)), P.map(p => OQ([m - w / 2 + (z1 - p[2]), p[1]])), 0.92); d.quti(B, m + s * 1.36 - 0.2, m + s * 1.36 + 0.2, y0, yS, zb, zb + 0.07, oq, 0.97); }
    d.quti(B, m - w / 2, m + w / 2, yS - 0.1, yS, zb, zb + 0.1, oq); for (let i = 0; i < 7; i++) for (const e of [0, 0.5]) d.quti(B, m - 1.5 + i * 0.44, m - 1.5 + i * 0.44 + 0.36, yS - 0.52 - e, yS - 0.14 - e, zb, zb + 0.04, oq, 0.95); B.nur = 1;
    B.nur = 0.25; chozq(B, d, J.qora, m - 1.0, m + 1.0, y0, 3.95 - 0.2, zb + 0.03); B.nur = 0.7; for (const [x0, x1, u0, u1] of [[-1.16, -0.96, y0, 3.85], [0.96, 1.16, y0, 3.85], [-1.16, 1.16, 3.7, 3.88]]) d.quti(B, m + x0, m + x1, u0, u1, zb, zb + 0.14, toliq(J.yogoch)); B.nur = 1;
    for (let i = 0; i < 3; i++) d.quti(G, m - 1.9, m + 1.9, 0, y0 - i * 0.165, zb, 0.32 + i * 0.36, gUV, 0.95); karniz(d, 0, m - hp, H, -ich); karniz(d, m + hp, W, H, -ich); karniz(d, m - hp, m + hp, H, -0.28);
    d.quti(B, m - hp - 0.17, m - hp - 0.06, 0.25, H - 0.1, -ich, -ich + 0.12, toliq(J.krem)); }
  await nafas();
  // ---- g'arb, shimol: ko'k koshinli kirish; sharq: sodda tokcha ----
  for (const [d, x0, x1, oq] of [[grb, 0, D - ich, false], [shm, 0, W, true]]) { const m = (x0 + x1) / 2; d.yuz(G, x0, x1, Y0, H, 0, [{ P: sur(tort(3.7, 6.4), m, 0), d: 0.13 }]); kokKirish(d, G, B, m, oq); karniz(d, x0, x1, H, 0); await nafas(); }
  grb.quti(B, 2.5, 2.62, 0.25, H - 0.1, 0, 0.12, toliq(J.krem));
  { const d = shq, m = (D + ich) / 2, P = sur(ravoq(2.5, 4.4), m, 0); d.yuz(G, ich, D, Y0, H, 0, [{ P: sur(tort(3.7, 5.9), m, 0), d: 0.12 }]); d.sirt(G, sur(tort(3.7, 5.9), m, 0), -0.12, [{ P, d: 0.45 }]); d.sirt(G, P, -0.57, [], gUV, 0.86); d.tish(G, m - 1.7, m + 1.7, 5.55, 0.1, -0.12); karniz(d, ich, D, H, 0); }
  const tom = (K, h, Y = G, k = 0.92) => { for (let i = 1; i < K.length - 1; i++) { const P = [K[0], K[i], K[i + 1]]; Y.uch(P.map(p => [p[0], pol + h, -p[1]]), P.map(p => [p[0] / GT, p[1] / GT]), k); } }; tom([SW, SE, NE, NW], H - 0.02); await nafas();
  // ---- sakkiz qirra: har yuzida ramka, ravoq, tishli qator; keng yuzida panjarali deraza ----
  const K = sekkiz(f, 0, 0.1, 6.1, 6.6), h = S - H; for (let i = 0; i < 8; i++) {
    const d = new Devor(K[i], K[(i + 1) % 8], pol + H), m = d.L / 2, keng = d.L > 5, w = keng ? 4.6 : 2.9, p = { P: sur(tort(w, 2.75), m, 0.35), d: 0.11 }, r = { P: sur(ravoq(w * 0.72, 2.05, 0.86), m, 0.45), d: 0.13 };
    d.yuz(G, 0, d.L, -0.1, h, 0, [p]); d.sirt(G, p.P, -0.11, [r]); d.sirt(G, r.P, -0.24, [], gUV, 0.95); d.tish(G, m - w / 2 + 0.05, m + w / 2 - 0.05, 2.88, 0.12, -0.11, 0.09);
    if (keng) { chozq(B, d, J.panjara, m - 0.5, m + 0.5, 0.42, 1.72, -0.19); const k = toliq(J.krem); for (const s of [-1, 1]) d.quti(B, m + s * 0.54 - 0.06, m + s * 0.54 + 0.06, 0.36, 1.8, -0.24, -0.12, k); d.quti(B, m - 0.6, m + 0.6, 1.7, 1.82, -0.24, -0.12, k); }
    d.quti(G, -0.03, d.L + 0.03, h - 0.13, h + 0.04, -0.2, 0.09, q => [q[1] / GT, q[0] / GT], 0.95); await nafas(); }
  tom(K, S); const c = f.toMap(0, 0.1);
  aylan(G, c[0], c[1], [[5.98, S - 0.02], [5.95, S + 0.22], [5.80, S + 0.3], [5.76, S + 0.72], [5.6, S + 0.76]], 48, (i, v, l) => [i * 9, l / GT]);
  const g = J.gumbaz; B.tur = TUR.gumbaz; B.rang = [0.66, 0.54, 0.46]; aylan(B, c[0], c[1], PR, 64, (i, v) => [g.u + g.w * (0.002 + 0.996 * i), g.v + g.h * (0.002 + 0.994 * v)], 8); B.tur = TUR.oddiy; B.rang = [1, 1, 1]; aylan(B, c[0], c[1], [[0.26, 22.45], [0.14, 22.7], [0.12, 22.85], [0.25, 23.05], [0.23, 23.25], [0.05, 23.5], [0.01, 23.7]], 10, toliq(J.krem)); await nafas();

  // ---- supa: atrofidan 0,45 m baland; shimol va sharqda yer pasayadi, u yerda marmar qoplangan tayanch devor ----
  const xe = W / 2 + O.yon, zs = D / 2 + O.jan, zn = -D / 2 - O.shim, uzoq = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - W / 2), Math.max(0, Math.abs(z) - D / 2)), nur = (x, z) => 0.95 * Math.exp(-uzoq(x, z) / 5) + 0.05;
  const a = f.toMap(-xe, zs), b = f.toMap(xe, zs), e = f.toMap(xe, zn), k = f.toMap(-xe, zn); yotiq(T, f, -xe, xe, zn, zs, 2.4, 2.4, () => pol, nur, (x, z) => Math.abs(x) < W / 2 - 1.5 && Math.abs(z) < D / 2 - 1.5); await nafas();
  G.nur = 0.35; B.nur = 0.35; const zina = (d, m, w) => { for (let i = 1; i < 3; i++) d.quti(G, m - w / 2, m + w / 2, -0.6, -supa * i / 3, -0.1, i * 0.36, gUV, 1); };
  for (const [p, q, tur, x] of [[a, b, 0, xe], [k, a, 0, D / 2 + O.shim], [b, e, 1], [e, k, 1]]) { const d = new Devor(p, q, pol);
    if (!tur) { d.yuz(G, 0, d.L, -0.9, 0.0, 0); d.quti(G, 0, d.L, -0.09, 0.02, -0.3, 0.05, u => [u[1] / GT, u[0] / GT], 1); zina(d, x, 4.4); continue; }
    const n = Math.round(d.L / 1.7), w = d.L / n; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const y1 = 0.62 - j * 1.55, y0 = y1 - 1.55; B.tort([d.p(i * w, y0, 0), d.p((i + 1) * w, y0, 0), d.p((i + 1) * w, y1, 0), d.p(i * w, y1, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]].map(u => [J.marmar.u + J.marmar.w * u[0], J.marmar.v + J.marmar.h * u[1]]), (i * 7 + j * 3) % 5 ? 0.85 : 0.74); }
    d.quti(B, 0, d.L, 0.55, 0.68, -0.42, 0.06, toliq(J.krem), 0.9); B.tort([d.p(d.L, 0, -0.36), d.p(0, 0, -0.36), d.p(0, 0.6, -0.36), d.p(d.L, 0.6, -0.36)], [[0, 0], [1, 0], [1, 0.4], [0, 0.4]].map(u => [J.marmar.u + J.marmar.w * u[0], J.marmar.v + J.marmar.h * u[1]]), 0.95); await nafas(); }
  // pastki maydon: to'shama, past g'isht devorchalar (gulxona chetlari), maysa
  const yB = q => (x, y) => heightAt(x, y) + q; yotiq(T, f, -13, 13, zs, zs + O.past, 2.4, 2.4, yB(0.16), nur); await nafas(); for (const [x0, x1, z0, z1] of BLOK(f)) { const P = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(p => f.toMap(...p)), Hb = 0.16; for (let i = 0; i < 4; i++) { const d = new Devor(P[i], P[(i + 1) % 4], yerH); d.quti(G, 0, d.L, -0.2, 0.62, -0.3, 0, gUV, 1); } yotiq(M, f, x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3, 2, 3, () => yerH + 0.5 + Hb * 0, () => 0.12); }
  { const P = [f.toMap(-13, zs), f.toMap(-13, zs + O.past), f.toMap(13, zs + O.past), f.toMap(13, zs)]; for (let i = 0; i < 3; i++) for (let s = 0, d = new Devor(P[i], P[i + 1], 0), n = Math.round(d.L / 2); s < n; s++) { const x0 = d.L * s / n, x1 = d.L * (s + 1) / n, q = x => { const p = d.p(x, 0, 0); return heightAt(p[0], -p[2]); }, u = q(x0), v = q(x1); G.tort([d.p(x0, u - 0.3, 0), d.p(x1, v - 0.3, 0), d.p(x1, v + 0.17, 0), d.p(x0, u + 0.17, 0)], [[x0, 0], [x1, 0], [x1, 0.47], [x0, 0.47]].map(gUV)); } }
  const may = () => 0.05; yotiq(M, f, -xe - 9, -xe, zn - 6, zs + 4, 2, 3, yB(0.05), may); yotiq(M, f, -xe, xe, zn - 8, zn, 2, 3, yB(0.05), may); await nafas(); yotiq(M, f, xe, xe + 9, zn - 6, zs + 4, 2, 3, yB(0.05), may); for (const s of [-1, 1]) yotiq(M, f, s < 0 ? -xe : 13, s < 0 ? -13 : xe, zs, zs + O.past, 2, 3, yB(0.05), may);
  return { G, B, T, M };
}
// past devorchali gulxonalar (surat 3, 9, 12): joyi taxminiy. [x0, x1, z0, z1] ramka o'qlarida
export const BLOK = f => { const z = f.D / 2 + O.jan + 4; return [[-9.5, -3.6, z, z + 7], [3.6, 9.5, z, z + 7]]; };
