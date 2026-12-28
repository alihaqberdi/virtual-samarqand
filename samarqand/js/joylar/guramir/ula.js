// Go'ri Amir: maqbara, ikki minora, darvozaxona, hovli, poydevorlar va oldidagi maydon. O'lchamlar suratlardan hisoblangan.
// Bu fayl yengil: ochilishda faqat to'qnashuv izi va yer balandligi. Shakl (shakl.js) va rasmlar qur() da olinadi.
// Bino ramkasi xom.F.guramir: x o'ngga, z oldinga (ko'chaga), maydondan binoga qaraganda.
import { OLCHAM as O, XAROBA, PARAPET, chap } from './reja.js';

export const JOY = { nom: 'guramir', markaz: [-580.5, -633.8], radius: 112, yaqin: 450 };
let F = null; const lok = (x, y) => { const dx = x - F.cx, dy = y - F.cy; return [dx * F.rx + dy * F.ry, dx * F.fx + dy * F.fy]; };

export function iz({ xom }) {
  F = xom.F.guramir; const t = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(q => F.toMap(...q)), d = (x, z, r, n = 10) => Array.from({ length: n }, (_, i) => F.toMap(x + r * Math.cos(2 * Math.PI * i / n), z + r * Math.sin(2 * Math.PI * i / n)));
  const { P, Q, H } = O, D = [
    t(H.x0 - 1.1, -30, Q.x - 2.9, H.z), t(Q.x + 2.9, -33.9, H.x1 + 0.9, H.z), t(Q.x - 2.9, -33, Q.x + 2.9, Q.z - 4.6), t(Q.x - Q.w, H.z - 0.5, Q.x - 2.9, Q.z), t(Q.x + 2.9, H.z - 0.5, Q.x + Q.w, Q.z),      // maqbara; ayvon ichi ochiq
    t(-23.3, -6.3, -14.9, 1.4), t(H.x0 - 1.1, H.z, H.x0, -3.2), t(H.x1, H.z, H.x1 + 0.9, 0.7), d(O.M.xl, O.M.zl, 1.5), d(O.M.xr, O.M.zr, 1.5),
    t(P.x - 7.4, P.zb - 0.2, P.x - P.en, P.zb + 1.6), t(P.x + P.en, P.zb - 0.2, P.x + 7.4, P.zb + 1.6), t(P.x - P.w, P.zb, P.x - 1.25, P.zf - 2.6), t(P.x + 1.25, P.zb, P.x + P.w, P.zf - 2.6), t(P.x - P.w, P.zf - 2.7, P.x - P.en, P.zf), t(P.x + P.en, P.zf - 2.7, P.x + P.w, P.zf),      // darvozaxona, o'tish yo'li ochiq
    t(H.x0 - 1.1, 28.5, P.x - 7.3, 29.4), t(P.x + 7.3, 28.5, H.x1 + 0.9, 29.4), t(H.x0 - 1.1, 1.4, H.x0, 28.5), t(H.x1, 0.7, H.x1 + 0.9, 28.5), d(-14.6, 29.1, 1.3), d(21.2, 29.1, 1.3),
    ...XAROBA.map(q => t(q[0], q[1], q[2], q[3])), ...PARAPET.map(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L * 0.25, nz = -(b[0] - a[0]) / L * 0.25; return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]].map(q => F.toMap(...q)); })];
  const joyi = (x, y) => { const [a, b] = lok(x, y); return (b > -36 && b < 29.6 && a > -42.5 && a < 44.5) || (b >= 29.6 && b < 66.5 && a > chap(b) - 0.4 && a < 27.4); };
  // ko'chadan darvozaxonaga ochiq ko'rinish: yo'lning o'ng tomonidagi ekinlar shu uchburchakda turmaydi (suratlarda ham bo'sh)
  const korinish = (x, y) => { const [a, b] = lok(x, y); return b > 60 && b < 168 && a > chapYol(b) && a < 13 - (b - 33) * 0.25; };
  return { devorlar: D, ustunlar: O.ARCHA.map(([x, z, h]) => [...F.toMap(x, z), h > 7 ? 0.35 : 0.2, 'daraxt']), daraxtsiz: (x, y) => joyi(x, y) || korinish(x, y), otsiz: joyi };
}

const chapYol = z => -20.5 - Math.max(0, z - 98) * 0.105;      // ko'cha o'qi
const JAVOB = { h: 0, t: 4 };
export function yer(x, y) {
  if (!F) return null; const [a, b] = lok(x, y), { P, H } = O;
  if (b < -5.4 || b > 66 || a < -40 || a > 27) return null;
  if (b < 28.5) { if (a < H.x0 || a > H.x1) return null; } else if (b < P.zf) { if (Math.abs(a - P.x) > P.w && b < 29.4) return null; }
  if (b >= 29.4 && a < chap(b)) return null;
  JAVOB.h = b > P.zb - 0.1 && b < P.zf + 5 && Math.abs(a - P.x) < (b < P.zf ? P.en : 7) ? 0.18 : 0.12; return JAVOB;
}

export function eskisi({ yodgor, xom }) {      // eski maqbara guruhi va hovlisi bilan yo'lagining to'shamasi: o'rni bo'yicha
  const f = xom.F.guramir, c = xom.courts.guramir, m = f.toMap(c.x, c.z), k = f.toMap(c.x, c.z + c.d / 2 + 24), joyi = (o, x, y) => Math.abs(o.position.x - x) < 0.01 && Math.abs(o.position.z + y) < 0.01;
  return yodgor.children.filter(o => joyi(o, f.cx, f.cy) || joyi(o, m[0], m[1]) || joyi(o, k[0], k[1]));
}

export async function qur(K) { return (await import('./shakl.js')).guramirQur(K); }
