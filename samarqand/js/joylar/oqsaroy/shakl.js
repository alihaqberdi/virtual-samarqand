// Oqsaroy maqbarasi, bugungi ko'rinishi. O'lchamlari suratlar va OpenStreetMap konturidan, ko'rinmagan tomonlari taxminiy
import { Yig, Devor, TUR, GT, ravoq, tort, sur, bol, aUV, gUV, aylan, sekkiz, yotiq } from './asos.js';
import { HOVLI } from './ula.js';

const J = { gumbaz: bol(0, 0, 512, 1024), panjara: bol(530, 2, 846, 418), eshik: bol(854, 2, 1018, 318), oq: bol(856, 332, 912, 388), tosin: bol(928, 332, 984, 388), temir: bol(856, 400, 912, 456), qora: bol(928, 400, 984, 456), krem: bol(530, 472, 846, 788), hovli: bol(858, 472, 1014, 628) };
const RANG = [0.80, 0.64, 0.50], PR = [[3.82, 12.88], [3.88, 13.3], [3.9, 13.75], [3.87, 14.3], [3.77, 14.85], [3.57, 15.45], [3.29, 16.0], [2.92, 16.55], [2.45, 17.05], [1.9, 17.5], [1.32, 17.88], [0.7, 18.2], [0.02, 18.4]];
const toliq = j => () => [j.u + j.w / 2, j.v + j.h / 2], chozq = (Y, d, j, x0, x1, y0, y1, z, k = 1) => d.yuz(Y, x0, x1, y0, y1, z, [], aUV(j, [x0, y0, x1 - x0, y1 - y0]), k);

export async function yasa(f, heightAt, nafas) {
  const pol = heightAt(f.cx, f.cy) + 0.12, H = 7.25, Hp = 8.3, Y0 = -0.5, W = f.W, D = f.D, G = new Yig(pol, TUR.gisht), B = new Yig(pol, TUR.oddiy), T = new Yig(pol, TUR.yer), S = new Yig(pol, TUR.yer); G.rang = RANG;
  // f ning oldi shimolga qaragan: o'ng (+x) g'arb
  const NW = f.toMap(W / 2, D / 2), NE = f.toMap(-W / 2, D / 2), SE = f.toMap(-W / 2, -D / 2), SW = f.toMap(W / 2, -D / 2), yog = toliq(J.tosin), oq = toliq(J.oq);
  const panj = (x, y, w, h, d = 0.16, q = 0.8) => ({ P: sur(ravoq(w, h, q), x, y), d, panjara: true }), eshikT = (x, w = 0.92, h = 1.72) => ({ P: sur(tort(w, h), x, 0.04), d: 0.2, eshik: true });
  const toldir = (d, T, z) => { for (const t of T) { const x0 = Math.min(...t.P.map(p => p[0])), x1 = Math.max(...t.P.map(p => p[0])), y0 = Math.min(...t.P.map(p => p[1])), y1 = Math.max(...t.P.map(p => p[1])), zi = z - t.d; if (t.panjara) d.sirt(B, t.P, zi + 0.04, [], aUV(J.panjara, [(x0 + x1) / 2 - 1.0, y0, 2.0, 2.63])); if (t.eshik) { B.nur = 0.6; chozq(B, d, J.eshik, x0, x1, y0, y1, zi); B.nur = 1; } } };
  // bitta fasad: deraza ustuni (tepada panjara, pastda panjara va yog'och to'sinli eshikcha), katta peshtoq, ikkinchi kirish
  const fasad = (a, b, { peshtoq = null, ustun = [], yakka = [], kirish = null, tarnov = [] }) => {
    const d = new Devor(a, b, pol), T = [...ustun.flatMap(([x, e]) => [panj(x, 5.3, 0.92, 1.12), panj(x, 2.0, 0.92, 1.05), ...(e ? [eshikT(x)] : [])]), ...yakka.map(x => panj(x, 5.75, 0.95, 1.05))], K = [...T], m = peshtoq;
    if (m !== null) K.push({ P: sur(ravoq(4.08, 6.7), m, 0), d: 0.94, k: 0.96 }); if (kirish) K.push({ P: sur(ravoq(2.9, 4.75), kirish, 0), d: 0.85, k: 0.96 });
    d.yuz(G, 0, d.L, Y0, H, 0, K); toldir(d, T, 0); for (const [x, e] of ustun) if (e) d.quti(B, x - 1.15, x + 0.85, 1.80, 1.93, -0.1, 0.13, yog);
    for (const [x0, x1] of m === null ? [[0, d.L]] : [[0, m - 2.88], [m + 2.88, d.L]]) if (x1 > x0) d.quti(G, x0, x1, H - 0.02, H + 0.12, -0.3, 0.03, p => [p[1] / GT, p[0] / GT], 0.95);
    for (const x of tarnov) { d.quti(B, x - 0.09, x + 0.09, 6.62, 6.74, 0, 0.85, yog, 0.62); }
    const tokcha = (c, w, h, dep, ew, eh, pw, py, ph, qorn) => { const T2 = [panj(c, py, pw, ph, 0.12, 0.9)], P = sur(ravoq(w, h), c, 0); d.sirt(G, P, -dep, T2, gUV, 0.95); toldir(d, T2, -dep); B.nur = 0.8; for (const s of [-1, 1]) d.quti(B, c + s * (ew / 2 + 0.07) - 0.07, c + s * (ew / 2 + 0.07) + 0.07, 0.04 + qorn, eh + qorn + 0.14, -dep, -dep + 0.07, oq); d.quti(B, c - ew / 2, c + ew / 2, eh + qorn, eh + qorn + 0.14, -dep, -dep + 0.07, oq); chozq(B, d, J.eshik, c - ew / 2, c + ew / 2, qorn, eh + qorn, -dep + 0.04); B.nur = 1; };
    if (m !== null) {
      const q = 0.67, h = 2.88; tokcha(m, 4.08, 6.7, 0.94, 1.4, 2.0, 1.92, 3.05, 2.55, 0.36); d.quti(G, m - 1.9, m + 1.9, 0, 0.36, -0.94, -0.35, gUV, 0.95); d.quti(G, m - 0.6, m + 0.6, 0, 0.19, -0.35, -0.02, gUV, 0.95);
      d.quti(G, m - h, m + h, H, Hp, -q, 0); d.quti(G, m - h, m + h, Hp - 0.02, Hp + 0.12, -q, 0.03, p => [p[1] / GT, p[0] / GT], 0.95); G.tort([d.p(m + h, H, -q), d.p(m - h, H, -q), d.p(m - h, Hp, -q), d.p(m + h, Hp, -q)], [[0, 0], [2 * h, 0], [2 * h, 1], [0, 1]].map(gUV), 0.92);
      // ravoq atrofidagi sayoz ramka: ingichka chuqurchaning soyasi
      G.rang = [0.40, 0.30, 0.22]; d.quti(G, m - 2.14, m + 2.14, 7.5, 7.56, -0.01, 0.012); for (const s of [-1, 1]) d.quti(G, m + s * 2.14 - 0.02, m + s * 2.14 + 0.02, 0.9, 7.5, -0.01, 0.01); G.rang = RANG; }
    if (kirish) { const c = kirish; tokcha(c, 2.9, 4.75, 0.85, 1.5, 2.45, 1.05, 2.86, 1.15, 0.04); d.quti(B, c - 1.0, c + 1.0, 2.63, 2.78, -0.85, -0.68, yog); G.rang = [0.40, 0.30, 0.22]; d.quti(G, c - 1.68, c + 1.68, 5.42, 5.48, -0.01, 0.012); for (const s of [-1, 1]) d.quti(G, c + s * 1.68 - 0.02, c + s * 1.68 + 0.02, 2.2, 5.42, -0.01, 0.01); G.rang = RANG; }
  };
  fasad(NW, SW, { peshtoq: 7.2, ustun: [[2.05, true], [11.25, true]], yakka: [14.9], kirish: 14.9, tarnov: [3.34, 11.0, 19.2] }); await nafas();       // g'arb
  fasad(NE, NW, { peshtoq: W - 6.82, ustun: [[W - 11.8, false], [W - 1.9, true]], tarnov: [W - 11.26, W - 3.25] }); await nafas();                    // shimol
  fasad(SE, NE, { peshtoq: D - 7.2, ustun: [[D - 11.25, false], [D - 2.05, false]], tarnov: [D - 11.0] }); await nafas();                              // sharq: taxmin
  fasad(SW, SE, { ustun: [[4, false], [W - 4, false]] }); await nafas();                                                                              // janub: taxmin
  G.tort([SW, SE, NE, NW].map(p => [p[0], pol + H - 0.1, -p[1]]), [SW, SE, NE, NW].map(p => [p[0] / GT, p[1] / GT]), 0.85);
  // ---- sakkiz qirra, och silindr, tishli karniz, gumbaz ----
  const lx = W / 2 - 7.75, lz = D / 2 - 7.9, c = f.toMap(lx, lz), K = sekkiz(f, lx, lz, 4.55, 3.77), R = 3.84; for (let i = 0; i < 8; i++) { const d = new Devor(K[i], K[(i + 1) % 8], pol); d.yuz(G, 0, d.L, H - 0.2, 9.55, 0, [], gUV, 0.95); }
  for (let i = 1; i < 7; i++) G.uch([K[0], K[i], K[i + 1]].map(p => [p[0], pol + 9.55, -p[1]]), [K[0], K[i], K[i + 1]].map(p => [p[0] / GT, p[1] / GT]), 0.9);
  B.tur = TUR.gumbaz; B.rang = [0.94, 0.86, 0.74]; B.nur = 1.5; const k = J.krem; aylan(B, c[0], c[1], [[R, 9.5], [R, 11], [R, 12.42]], 40, (i, v) => [k.u + k.w * (0.003 + 0.994 * i), k.v + k.h * (0.004 + 0.99 * v)], 10);
  const g = J.gumbaz; B.rang = [0.84, 0.66, 0.52]; aylan(B, c[0], c[1], PR, 60, (i, v) => [g.u + g.w * (0.002 + 0.996 * i), g.v + g.h * (0.002 + 0.994 * v)], 6); B.tur = TUR.oddiy; B.rang = [1, 1, 1]; B.nur = 1; await nafas();
  G.rang = [0.42, 0.32, 0.24]; aylan(G, c[0], c[1], [[R - 0.01, 12.4], [R + 0.03, 12.42], [R + 0.03, 12.9], [R - 0.05, 12.92]], 40, (i, v, l) => [i, l / GT]); G.rang = [0.86, 0.66, 0.48];
  for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, e = a + 0.6 / 96 * Math.PI * 2, r = R + 0.13, p = (t, q, z) => [c[0] + q * Math.sin(t), pol + z, -c[1] + q * Math.cos(t)], u = [[0.02, 0.01], [0.08, 0.01], [0.08, 0.1], [0.02, 0.1]].map(v => [v[0] + i * 0.07, v[1] + (i % 5) * 0.1]); G.tort([p(a, r, 12.5), p(e, r, 12.5), p(e, r, 12.82), p(a, r, 12.82)], u); G.tort([p(a, R, 12.5), p(a, r, 12.5), p(a, r, 12.82), p(a, R, 12.82)], u, 0.85); G.tort([p(e, r, 12.5), p(e, R, 12.5), p(e, R, 12.82), p(e, r, 12.82)], u, 0.85); }
  aylan(G, c[0], c[1], [[R, 12.82], [R + 0.17, 12.83], [R + 0.17, 12.92], [R - 0.05, 12.95]], 40, (i, v, l) => [i * 6, l / GT]); aylan(G, c[0], c[1], [[R, 12.40], [R + 0.15, 12.41], [R + 0.15, 12.5], [R, 12.51]], 40, (i, v, l) => [i * 6, l / GT]); G.rang = [0.9, 0.5, 0.33];
  aylan(G, c[0], c[1], [[0.16, 18.3], [0.13, 18.72], [0.2, 18.8], [0.13, 18.88], [0.3, 19.08], [0.35, 19.24], [0.27, 19.42], [0.07, 19.62], [0.005, 19.82]], 10, (i, v) => [i * 0.1, v * 0.1]); G.rang = RANG; await nafas();

  // ---- hovli: to'shama, shag'al, g'isht devor, temir panjara ----
  const h = q => (x, y) => heightAt(x, y) + q, uz = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - W / 2), Math.max(0, Math.abs(z) - D / 2)), nur = (x, z) => 0.95 * Math.exp(-uz(x, z) / 4) + 0.05, [bx, bz, tx, tz] = HOVLI.quti, shag = (x, z) => x > W / 2 + 2.6 && x < W / 2 + 6.4 && z > -6.5 && z < 6;
  const tash = (x, z) => { const p = f.toMap(x, z); return !HOVLI.ichida(p[0], p[1], 0.1); };
  yotiq(T, f, -W / 2 - bx, W / 2 + tx, -D / 2 - bz, D / 2 + tz, 1.0, 2.4, h(0.16), nur, (x, z) => tash(x, z) || (Math.abs(x) < W / 2 - 1.2 && Math.abs(z) < D / 2 - 1.2) || shag(x, z)); yotiq(S, f, W / 2 + 2, W / 2 + 7, -7, 6.6, 1.7, 1.6, h(0.13), nur); await nafas();
  const { devor, panjara } = HOVLI.xarita(f); G.nur = B.nur = 0.22;
  for (const [a, b] of devor) for (const [p, q] of [[a, b], [b, a]]) { const y = heightAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), d = new Devor(p, q, y), n = Math.max(1, Math.round(d.L / 1.6)), j = J.hovli; for (let i = 0; i < n; i++) { const x0 = d.L * i / n, x1 = d.L * (i + 1) / n; d.yuz(B, x0, x1, 0.35, 1.95, 0.14, [], aUV(j, [x0, 0.35, x1 - x0, 1.6]), 0.74); } d.quti(B, -0.02, d.L + 0.02, -0.6, 0.35, 0, 0.18, toliq(J.oq), 0.45); d.quti(B, -0.14, d.L + 0.14, 1.95, 2.1, 0, 0.22, toliq(J.oq), 0.58); if (p === a) for (const x of [0, d.L]) d.quti(B, x - 0.24, x + 0.24, -0.6, 2.2, -0.24, 0.24, aUV(j, [x - 0.24, 0, 1.6, 2.2]), 0.74); await nafas(); }
  { const p = panjara[0][0], q = panjara[1][1], n = 6; for (let i = 0; i < n; i++) { const u = k => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], a = u(i), b = u(i + 1), d = new Devor(b, a, heightAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); d.quti(G, 0, d.L, -0.9, 0.175, -0.85, 0.3, gUV, 0.8); } }      // panjara tagidagi g'isht bordyur
  B.nur = 0.15; const tem = toliq(J.temir), chiviq = (d, x, y0, y1, r) => d.quti(B, x - r, x + r, y0, y1, -r, r, tem);
  for (const [a, b] of panjara) { const d = new Devor(a, b, heightAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + 0.16), n = Math.round(d.L / 0.17); for (const y of [0.18, 1.55]) d.quti(B, 0, d.L, y, y + 0.045, -0.02, 0.02, tem); for (let i = 1; i < n; i++) chiviq(d, d.L * i / n, 0.05, 1.8, 0.011); for (const x of [0, d.L]) { chiviq(d, x, 0, 2.0, 0.045); d.quti(B, x - 0.075, x + 0.075, 2.0, 2.14, -0.075, 0.075, tem); } }
  return { G, B, T, S };
}
