// Tayyor yodgorlik guruhini tahrirlash: asl kod (js/monuments.js) o'zgarmaydi, qurilgan guruhidan ortiqcha uchburchaklar olinadi va o'rniga yangi bo'laklar qo'shiladi.
// Guruhning o'zi, joyi va materiallari qoladi, shuning uchun burchak sahifasidagi peshtoqOrqasi() (js/burchak/yodgor.js) ham avvalgidek ishlaydi.
import * as THREE from 'three';

// Yodgorlik guruhi ramkasining joyi bo'yicha topiladi (monuments.js, place()).
export const guruhTop = (root, f) => root.children.find(g => g.isGroup && Math.abs(g.position.x - f.cx) < 0.01 && Math.abs(g.position.z + f.cy) < 0.01);

// qaysi(material) -> null yoki tanla(P, i): P uchburchak uchlari massivi, i shu uchburchakning boshi (9 son: x, y, z uch marta). tanla true qaytarsa, uchburchak olinadi. Nechta olingani qaytadi.
export function olib(guruh, qaysi) {
  let son = 0;
  for (const m of [...guruh.children]) {
    if (!m.isMesh || m.geometry.index) continue; const tanla = qaysi(m.material); if (!tanla) continue;
    const a = m.geometry.attributes, P = a.position.array, n = P.length / 9, qoladi = []; for (let i = 0; i < n; i++) if (!tanla(P, i * 9)) qoladi.push(i);
    if (qoladi.length === n) continue; son += n - qoladi.length; if (!qoladi.length) { guruh.remove(m); continue; }
    const g = new THREE.BufferGeometry();
    for (const k in a) { const s = a[k].itemSize * 3, eski = a[k].array, yangi = new Float32Array(qoladi.length * s); qoladi.forEach((q, i) => yangi.set(eski.subarray(q * s, q * s + s), i * s)); g.setAttribute(k, new THREE.BufferAttribute(yangi, a[k].itemSize)); }
    m.geometry = g;
  }
  return son;
}
// Tanlangan uchburchaklarni gorizontal tekislikda kesadi: Y dan pasti qoladi (ravoqli devorning tepa qavati olinadi, pastkisi butun turadi).
export function qirq(guruh, qaysi, Y) {
  let son = 0;
  for (const m of [...guruh.children]) {
    if (!m.isMesh || m.geometry.index) continue; const tanla = qaysi(m.material); if (!tanla) continue;
    const a = m.geometry.attributes, nom = Object.keys(a), P = a.position.array, n = P.length / 9, Q = Object.fromEntries(nom.map(k => [k, []])); let bor = 0;
    const qoy = (i, j, t) => { for (const k of nom) { const s = a[k].itemSize, A = a[k].array; for (let q = 0; q < s; q++) Q[k].push(j < 0 ? A[i * s + q] : A[i * s + q] + (A[j * s + q] - A[i * s + q]) * t); } };
    for (let u = 0; u < n; u++) {
      const v = [u * 3, u * 3 + 1, u * 3 + 2]; if (!tanla(P, u * 9)) { v.forEach(i => qoy(i, -1)); continue; }
      const y = v.map(i => P[i * 3 + 1]); if (y.every(q => q <= Y + 1e-4)) { v.forEach(i => qoy(i, -1)); continue; } bor++; if (y.every(q => q >= Y - 1e-4)) continue;
      const L = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (y[i] <= Y) L.push([v[i], -1, 0]); if ((y[i] < Y) !== (y[j] < Y) && y[i] !== Y && y[j] !== Y) L.push([v[i], v[j], (Y - y[i]) / (y[j] - y[i])]); }
      for (let i = 1; i + 1 < L.length; i++) for (const q of [L[0], L[i], L[i + 1]]) qoy(...q);
    }
    if (!bor) continue; son += bor; const g = new THREE.BufferGeometry(); for (const k of nom) g.setAttribute(k, new THREE.Float32BufferAttribute(Q[k], a[k].itemSize)); m.geometry = g;
  }
  return son;
}
// Tanlangan uchburchaklarning uchlarini joyida suradi: f(P, k) shu uchning uch sonini o'zgartiradi (k: x ning o'rni).
export function sur(guruh, qaysi, f) {
  let son = 0;
  for (const m of guruh.children) {
    if (!m.isMesh || m.geometry.index) continue; const tanla = qaysi(m.material); if (!tanla) continue; const p = m.geometry.attributes.position, P = p.array; let bor = 0;
    for (let i = 0; i < P.length; i += 9) if (tanla(P, i)) { f(P, i); f(P, i + 3); f(P, i + 6); bor++; }
    if (bor) { p.needsUpdate = true; m.geometry.boundingSphere = m.geometry.boundingBox = null; son += bor; }
  }
  return son;
}
// Uchala uchi ham shartga to'g'ri kelgan uchburchak: hamma(P, i, (x, y, z) => ...)
export const hamma = (P, i, f) => f(P[i], P[i + 1], P[i + 2]) && f(P[i + 3], P[i + 4], P[i + 5]) && f(P[i + 6], P[i + 7], P[i + 8]);

// Yangi bo'laklar yig'uvchisi: burchaklari mahalliy ramkada (x o'ngga, y tepaga, z maydonga), har material uchun bitta to'r.
export class Bolak {
  constructor() { this.R = new Map(); }
  _r(mat) { let r = this.R.get(mat); if (!r) this.R.set(mat, r = { p: [], n: [], t: [] }); return r; }
  // to'rtburchak: burchaklar tashqaridan qaraganda soat miliga teskari (chap past, o'ng past, o'ng tepa, chap tepa), har burchakning uv si bilan
  tort(mat, a, b, c, d, ta, tb, tc, td) {
    const r = this._r(mat), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    for (const [q, t] of [[a, ta], [b, tb], [c, tc], [a, ta], [c, tc], [d, td]]) { r.p.push(...q); r.n.push(nx, ny, nz); r.t.push(...t); }
  }
  // tik devor: (x0, z0) dan (x1, z1) ga, tashqarisi yurish yo'nalishining o'ng tomonida; y0..y1; bir teksturaning kattaligi [eni, bo'yi] m; u0: boshidagi surilish (m), v0: teksturaning tagi (m)
  devor(mat, x0, z0, x1, z1, y0, y1, [tu, tv] = [3, 3], u0 = 0, v0 = 0) { const L = Math.hypot(x1 - x0, z1 - z0), a = u0 / tu, b = (u0 + L) / tu, c = (y0 - v0) / tv, d = (y1 - v0) / tv; this.tort(mat, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [a, c], [b, c], [b, d], [a, d]); }
  // gorizontal yuz (tom): nuqtalar tepadan qaraganda soat miliga teskari (qavariq ko'pburchak)
  tom(mat, N, y, t = 3) { for (let i = 1; i + 1 < N.length; i++) { const r = this._r(mat); for (const q of [N[0], N[i], N[i + 1]]) { r.p.push(q[0], y, q[1]); r.n.push(0, 1, 0); r.t.push(q[0] / t, q[1] / t); } } }
  // to'g'ri quti, ostisiz
  quti(mat, x0, x1, y0, y1, z0, z1, t = 3) { const k = [t, t]; this.devor(mat, x0, z1, x1, z1, y0, y1, k); this.devor(mat, x1, z1, x1, z0, y0, y1, k); this.devor(mat, x1, z0, x0, z0, y0, y1, k); this.devor(mat, x0, z0, x0, z1, y0, y1, k); this.tom(mat, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y1, t); }
  // o'q atrofida aylangan yuz: profil pastdan tepaga [r, y]; rep: aylana bo'ylab nechta tekstura, vt: bir tekstura bo'yi (m); silliq normal
  aylan(mat, cx, cz, prof, seg, rep, vt, v0 = 0) {
    const r = this._r(mat), S = [0]; for (let j = 1; j < prof.length; j++) S.push(S[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
    const N = prof.map((q, j) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], x = b[1] - a[1], y = a[0] - b[0], L = Math.hypot(x, y) || 1; return [x / L, y / L]; });
    const uch = (i, j) => { const a = i / seg * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); r.p.push(cx + prof[j][0] * s, prof[j][1], cz + prof[j][0] * c); r.n.push(N[j][0] * s, N[j][1], N[j][0] * c); r.t.push(i / seg * rep, (S[j] + v0) / vt); };
    for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < seg; i++) for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) uch(a, b);
  }
  // halqa: aylana bo'ylab rep marta takrorlanadigan tasma, rasmning v0..v1 oralig'i
  halqa(mat, cx, cz, r0, r1, y0, y1, seg, rep, v0, v1) {
    const r = this._r(mat), uch = (i, t) => { const a = i / seg * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), q = t ? r1 : r0; r.p.push(cx + q * s, t ? y1 : y0, cz + q * c); r.n.push(s, 0, c); r.t.push(i / seg * rep, t ? v1 : v0); };
    for (let i = 0; i < seg; i++) for (const [a, b] of [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]]) uch(a, b);
  }
  get uchburchak() { let s = 0; for (const r of this.R.values()) s += r.p.length / 9; return s; }
  qosh(guruh, nom) {
    for (const [mat, r] of this.R) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(r.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(r.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(r.t, 2));
      const m = new THREE.Mesh(g, mat); m.name = nom; m.castShadow = m.receiveShadow = true; guruh.add(m);
    }
  }
}
