// Registon binolari: shakl yig'uvchi. Hamma yuzalar material nomi bo'yicha bitta to'rga yig'iladi (chizish buyrug'i kam bo'lsin), UV metrda.
//   Yigma: uchburchaklar omboriga yozadi. joy(ramka, balandlik) dan keyingi hamma narsa shu bino ramkasida (x o'ngga, y tepaga, z maydonga) beriladi.
//   Yuz: devor yuzasi. s o'ngga (yuzaga tashqaridan qaraganda), h tepaga, d tashqariga (manfiy: ichkariga botgan).
import * as THREE from 'three';

// Tashqi yuzalar (Y.ich qo'yilmagan joy): soyada turgan devorga oftobli maydondan qaytgan nur, tepaga qarab kamayadi, tomga yo'q. Oftob tushgan devorda materialning o'zi so'ndiradi
export const TASHQI = (x, y, z, nx, ny) => [ny > 0.6 ? (y < 2 ? 0.2 : 0) : 0.28 * (1 - 0.4 * Math.min(1, Math.max(0, y) / 30)), 0];

export class Yigma {
  constructor(naqsh, daraja = 'yuqori') { this.naqsh = naqsh; this.yengil = daraja === 'yengil'; this.B = new Map(); this.m = { c: 1, s: 0, x: 0, y: 0, z: 0 }; this.almash = {}; this.ich = null; this.nomlar = new Set(naqsh.nomlar ? naqsh.nomlar() : []); }
  bor(...L) { return L.find(q => this.nomlar.has(q)) || L[L.length - 1]; }      // naqshchi chizgan birinchi nom, bo'lmasa oxirgisi (zaxira)
  joy(f, y = 0) { this.m = { c: Math.cos(f.rotY), s: Math.sin(f.rotY), x: f.cx, y, z: -f.cy }; return this; }
  qop(mat) { mat = this.almash[mat] || mat; let b = this.B.get(mat); if (!b) this.B.set(mat, b = { p: [], n: [], u: [], c: [], i: [], k: 0 }); return b; }
  nuqta(b, x, y, z, nx, ny, nz, u, v) { const m = this.m; b.p.push(m.x + x * m.c + z * m.s, m.y + y, m.z - x * m.s + z * m.c); b.n.push(nx * m.c + nz * m.s, ny, nz * m.c - nx * m.s); b.u.push(u, v); const q = (this.ich || TASHQI)(x, y, z, nx, ny, nz); if (typeof q === 'number') b.c.push(q, Math.min(1, q * 12)); else b.c.push(q[0], q[1]); return b.k++; }

  // ich: (x, y, z, nx, ny, nz) -> [nur, soya], ikkalasi 0..1. nur: maydondan qaytgan iliq yorug'lik ulushi (oftob to'g'ridan tushgan joyda materialning o'zi so'ndiradi); soya: osmon nuri qancha to'silgani.
  // Bitta son ham bo'ladi: soya undan olinadi (son * 12, ko'pi bilan 1). Qo'yilmasa TASHQI. Geometriyada ikki sonli 'ich' attributi, materialda naqsh.js qo'shadi.

  // To'r yuza: f(i, j) -> [x, y, z, u, v]; i: 0..ni, j: 0..nj. Normali qo'shni nuqtalardan. ag: normal teskari tomonga. halqa: j bo'yicha yopiq (birinchi va oxirgi ustunning normali bir xil).
  tur(mat, ni, nj, f, { ag = false, halqa = false } = {}) {
    const b = this.qop(mat), w = nj + 1, N = (ni + 1) * w, X = new Float64Array(N * 5); for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) X.set(f(i, j), (i * w + j) * 5);
    const g = (i, j, k) => X[(i * w + j) * 5 + k], k0 = b.k, z = ag ? -1 : 1, NN = new Float32Array(N * 3), dn = (p, q) => NN[p * 3] * NN[q * 3] + NN[p * 3 + 1] * NN[q * 3 + 1] + NN[p * 3 + 2] * NN[q * 3 + 2];
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(ni, i + 1); let j0 = j - 1, j1 = j + 1; if (halqa) { if (j0 < 0) j0 = nj - 1; if (j1 > nj) j1 = 1; } else { j0 = Math.max(0, j0); j1 = Math.min(nj, j1); }
      const ax = g(i1, j, 0) - g(i0, j, 0), ay = g(i1, j, 1) - g(i0, j, 1), az = g(i1, j, 2) - g(i0, j, 2), bx = g(i, j1, 0) - g(i, j0, 0), by = g(i, j1, 1) - g(i, j0, 1), bz = g(i, j1, 2) - g(i, j0, 2);
      let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const l = Math.hypot(nx, ny, nz); if (l > 1e-12) { nx *= z / l; ny *= z / l; nz *= z / l; } else { nx = 0; ny = 1; nz = 0; }
      NN.set([nx, ny, nz], (i * w + j) * 3); this.nuqta(b, g(i, j, 0), g(i, j, 1), g(i, j, 2), nx, ny, nz, g(i, j, 3), g(i, j, 4));
    }
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const p = i * w + j, a = k0 + p, c = a + w, A = a + 1, C = c + 1; if (dn(p + 1, p + w) >= dn(p, p + w + 1)) ag ? b.i.push(a, c, A, A, c, C) : b.i.push(a, A, c, A, C, c); else ag ? b.i.push(a, C, A, a, c, C) : b.i.push(a, A, C, a, C, c); }      // diagonali qirra bo'ylab (arra tishi chiqmasin)
  }
  // Aylanma sirt: K = [[y, r], ...] pastdan tepaga, o'qi (x, z), tepasi (dx, dz) ga og'gan bo'lishi mumkin (Y0..Y1 oralig'ida). Naqsh aylanaga butun marta sig'adi.
  // (en endi hisobga olinmaydi: eni naqshning o'zidan, shunda chok chiqmaydi. VV: har halqaning V qiymati qo'lda)
  aylana(mat, x, z, K, { n = 32, en = 1, r = K[0][1], v0 = K[0][0], ogish = null, kv = 1, bosh = 0, yoy = Math.PI * 2, nU = 0, VV = null } = {}) {
    en = this.naqsh.olcham(this.almash[mat] || mat)[0]; const m = nU || Math.max(1, Math.round(2 * Math.PI * r / en / kv)); let l = 0; const V = K.map((k, i) => (l += i ? Math.hypot(k[0] - K[i - 1][0], k[1] - K[i - 1][1]) : 0));
    this.tur(mat, K.length - 1, n, (i, j) => { const [y, q] = K[i], a = bosh + yoy * j / n, o = ogish ? ogish(y) : [0, 0]; return [x + o[0] + q * Math.sin(a), y, z + o[1] + q * Math.cos(a), a / (2 * Math.PI) * m * en, VV ? VV[i] : (K[0][0] - v0 + V[i]) * kv]; }, { halqa: yoy > 6.28 });
  }
  // Yotiq doira (minora va bo'yin usti)
  doira(mat, x, z, y, r, n = 24, past = false) { const b = this.qop(mat), k = this.nuqta(b, x, y, z, 0, past ? -1 : 1, 0, 0, 0), q = []; for (let j = 0; j <= n; j++) { const a = 2 * Math.PI * j / n; q.push(this.nuqta(b, x + r * Math.sin(a), y, z + r * Math.cos(a), 0, past ? -1 : 1, 0, r * Math.sin(a), r * Math.cos(a))); } for (let j = 0; j < n; j++) past ? b.i.push(k, q[j + 1], q[j]) : b.i.push(k, q[j], q[j + 1]); }
  // Yotiq to'rtburchak: pol, tom
  yotiq(mat, x0, z0, x1, z1, y, past = false) { const b = this.qop(mat), n = past ? -1 : 1, k = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(q => this.nuqta(b, q[0], y, q[1], 0, n, 0, q[0], -q[1])); past ? b.i.push(k[0], k[2], k[1], k[0], k[3], k[2]) : b.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  // Quti: beshta (yoki olti) yuzi, etagi nol sathda. yuzlar: 'fboct' dan keraklisi (f old, b orqa, o o'ng, c chap, t tepa)
  quti(mat, x0, y0, z0, x1, y1, z1, { yuz = 'fboct', tepa = mat } = {}) {
    const w = x1 - x0, l = z1 - z0; if (yuz.includes('f')) new Yuz(this, x0, z1, 0).tort(mat, 0, y0, w, y1, 0, { u0: -x0 }); if (yuz.includes('b')) new Yuz(this, x1, z0, Math.PI).tort(mat, 0, y0, w, y1, 0);
    if (yuz.includes('o')) new Yuz(this, x1, z1, Math.PI / 2).tort(mat, 0, y0, l, y1, 0); if (yuz.includes('c')) new Yuz(this, x0, z0, -Math.PI / 2).tort(mat, 0, y0, l, y1, 0); if (yuz.includes('t')) this.yotiq(tepa, x0, z0, x1, z1, y1);
  }
  chiq(guruh) {
    let uch = 0, chaqiriq = 0; for (const [mat, b] of this.B) {
      if (!b.i.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); const n = new Int8Array(b.n.length); for (let i = 0; i < n.length; i++) n[i] = Math.round(Math.max(-1, Math.min(1, b.n[i])) * 127);
      g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.u), 2)); if (b.c.some(q => q > 0)) g.setAttribute('ich', new THREE.BufferAttribute(Uint8Array.from(b.c, q => Math.round(Math.max(0, Math.min(1, q)) * 255)), 2, true)); g.setIndex(new THREE.BufferAttribute(b.k > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
      const t = new THREE.Mesh(g, this.naqsh.mat(mat)); t.name = 'registon-' + mat; t.castShadow = t.receiveShadow = true; t.matrixAutoUpdate = false; guruh.add(t); uch += b.i.length / 3; chaqiriq++;
    }
    this.B.clear(); return { uchburchak: uch, chaqiriq };
  }
}

const YOLLI = /^hoshiya-(tor|yulduz|zanjir|kufiy|iks|nishon|rombcha|chorsu|toqima)/;      // yo'naltirilgan hoshiya: U yo'l bo'ylab, V butun eniga
// Silindr yuzasi (minora fonusi kabi): s yoy bo'ylab, q = 1 tashqi yuzi, q = -1 ichki yuzi (o'qqa qaraydi). Yuzning hamma chizuvchi amali shunda ham ishlaydi.
export const egri = (Y, x, z, R, a0 = 0, q = 1) => { const W = new Yuz(Y, x, z); W.nuq = (b, s, h, d, ns, nh, nd, u, v) => { const a = a0 + q * s / R, r = R + q * d, S = Math.sin(a), C = Math.cos(a); return Y.nuqta(b, x + r * S, h, z + r * C, q * (ns * C + nd * S), nh, q * (nd * C - ns * S), u, v); }; W.joy = (s, h, d) => { const a = a0 + q * s / R, r = R + q * d; return [x + r * Math.sin(a), h, z + r * Math.cos(a)]; }; return W; };

const YON = P => { const n = P.length, yopiq = n > 2 && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 1e-6; return { n, yopiq }; };

export class Yuz {
  constructor(Y, x, z, a = 0, y = 0) { this.Y = Y; this.x = x; this.y = y; this.z = z; this.c = Math.cos(a); this.k = Math.sin(a); }
  nuq(b, s, h, d, ns, nh, nd, u, v) { return this.Y.nuqta(b, this.x + s * this.c + d * this.k, this.y + h, this.z - s * this.k + d * this.c, ns * this.c + nd * this.k, nh, nd * this.c - ns * this.k, u, v); }
  joy(s, h, d) { return [this.x + s * this.c + d * this.k, this.y + h, this.z - s * this.k + d * this.c]; }
  surma(s, h = 0, d = 0) { const q = this.joy(s, h, d), y = new Yuz(this.Y, q[0], q[2], 0, q[1]); y.c = this.c; y.k = this.k; return y; }      // shu yuzadagi yangi bosh nuqta

  // To'g'ri to'rtburchak. o: u0, v0 (naqshning boshi), ku, kv (cho'zish), sig: naqsh butun marta sig'sin (mayda: shuncha barobar maydaroq), koz: u ko'zgu
  tort(mat, s0, h0, s1, h1, d = 0, o = {}) {
    const b = this.Y.qop(mat); let { u0 = 0, v0 = 0, ku = 1, kv = 1, koz = false } = o; if (o.sig) { const [e, t] = this.Y.naqsh.olcham(this.Y.almash[mat] || mat), W = s1 - s0, H = h1 - h0, z = o.mayda || 1; ku = Math.max(1, Math.round(W * z / e)) * e / W; kv = Math.max(1, Math.round(H * z / t)) * t / H; u0 = s0; v0 = h0; }
    const U = s => (koz ? u0 - s : s - u0) * ku, k = [[s0, h0], [s1, h0], [s1, h1], [s0, h1]].map(q => this.nuq(b, q[0], q[1], d, 0, 0, 1, U(q[0]), (q[1] - v0) * kv)); b.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
  // Ko'pburchak, ichida teshiklari bo'lishi mumkin
  kop(mat, K, T = [], d = 0, o = {}) {
    const b = this.Y.qop(mat); let { u0 = 0, v0 = 0, ku = 1, kv = 1, koz = false } = o; if (o.sig) { const [e, t] = this.Y.naqsh.olcham(this.Y.almash[mat] || mat), S = K.map(q => q[0]), H = K.map(q => q[1]), s0 = Math.min(...S), h0 = Math.min(...H), W = Math.max(...S) - s0, B = Math.max(...H) - h0, z = o.mayda || 1; ku = Math.max(1, Math.round(W * z / e)) * e / W; kv = Math.max(1, Math.round(B * z / t)) * t / B; u0 = s0; v0 = h0; }
    const v2 = L => L.map(q => new THREE.Vector2(q[0], q[1])), A = [...K, ...T.flat()], k = A.map(q => this.nuq(b, q[0], q[1], d, 0, 0, 1, (koz ? u0 - q[0] : q[0] - u0) * ku, (q[1] - v0) * kv));
    for (const [p, q, r] of THREE.ShapeUtils.triangulateShape(v2(K), T.map(v2))) { const s = (A[q][0] - A[p][0]) * (A[r][1] - A[p][1]) - (A[q][1] - A[p][1]) * (A[r][0] - A[p][0]); if (Math.abs(s) < 1e-9) continue; s > 0 ? b.i.push(k[p], k[q], k[r]) : b.i.push(k[p], k[r], k[q]); }
  }
  // Chiziq bo'ylab chuqurlik devori: P yo'lining CHAP tomoniga qaraydi (teshikda soat miliga qarshi, bo'rtiqda soat mili bo'yicha yuriladi). d0 oldi, d1 orqasi.
  chet(mat, P, d0, d1, o = {}) {
    if (d0 < d1) [d0, d1] = [d1, d0]; const b = this.Y.qop(mat), { silliq = false, u0 = 0, ku = 1, kv = 1 } = o, { n, yopiq } = YON(P), T = []; for (let i = 0; i < n - 1; i++) { const x = P[i + 1][0] - P[i][0], y = P[i + 1][1] - P[i][1], l = Math.hypot(x, y) || 1e-9; T.push([-y / l, x / l, l]); } let u = u0;
    const nor = (i, q) => { if (!silliq) return T[q]; const a = T[i - 1] || (yopiq ? T[n - 2] : T[q]), c = T[i] || (yopiq ? T[0] : T[q]); if (a[0] * c[0] + a[1] * c[1] < 0.8) return T[q]; const x = a[0] + c[0], y = a[1] + c[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    for (let i = 0; i < n - 1; i++) { const l = T[i][2]; if (l < 1e-6) continue; const A = nor(i, i), B = nor(i + 1, i), v1 = (d0 - d1) * kv, k = [this.nuq(b, P[i][0], P[i][1], d0, A[0], A[1], 0, u * ku, v1), this.nuq(b, P[i + 1][0], P[i + 1][1], d0, B[0], B[1], 0, (u + l) * ku, v1), this.nuq(b, P[i + 1][0], P[i + 1][1], d1, B[0], B[1], 0, (u + l) * ku, 0), this.nuq(b, P[i][0], P[i][1], d1, A[0], A[1], 0, u * ku, 0)]; u += l; b.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  }
  // Ikki chiziq orasidagi tasma (I yo'lning o'ng tomoni, O chap tomoni). Naqsh yo'l o'rtasidan (ravoq uchidan) ikki tomonga ko'zgudek ketadi.
  tasma(mat, I, O, d = 0, o = {}) {
    const b = this.Y.qop(mat), n = I.length, L = [0], { kv = 1, ku = 1 } = o; for (let i = 1; i < n; i++) L.push(L[i - 1] + (Math.hypot(I[i][0] - I[i - 1][0], I[i][1] - I[i - 1][1]) + Math.hypot(O[i][0] - O[i - 1][0], O[i][1] - O[i - 1][1])) / 2); const m = o.oq ? L[o.oq] : L[n - 1] / 2, w = o.w || Math.hypot(I[0][0] - O[0][0], I[0][1] - O[0][1]); let ko = null;
    const D = typeof d === 'number' ? [d, d] : d, tik = D[0] === D[1] ? null : w / Math.hypot(w, D[1] - D[0]);
    for (let i = 0; i < n; i++) { const u = L[i] - m, k = []; for (const [Q, v, e] of [[I, 0, D[0]], [O, w, D[1]]]) { let ns = 0, nh = 0, nd = 1; if (tik) { const x = O[i][0] - I[i][0], y = O[i][1] - I[i][1], l = Math.hypot(x, y) || 1, q = (D[0] - D[1]) / Math.hypot(w, D[1] - D[0]); ns = x / l * q; nh = y / l * q; nd = tik; } k.push(this.nuq(b, Q[i][0], Q[i][1], e, ns, nh, nd, u * ku, v * kv)); } if (ko) b.i.push(ko[0], k[0], k[1], ko[0], k[1], ko[1]); ko = k; }
  }
  // Rasm ramkasidek chiqiq: tashqi to'rtburchak, eni w, old yuzi dt, tashqi devori dp gacha, ichki devori di gacha
  ramka(mat, s0, h0, s1, h1, w, dt, dp, di = dp, o = {}) {
    const a = s0 + w, b = h0 + (o.tag === undefined ? w : o.tag), c = s1 - w, e = h1 - w, T = (K) => this.kop(mat, K, [], dt); if (YOLLI.test(mat)) {      // yo'lli naqsh: u nuqtaning haqiqiy joyidan (ichki va tashqi burchakka bir xil u berilsa, naqsh butun tomon bo'ylab qiyshayadi), har tomonga butun davr sig'adi, burchakda ko'zgudek uchrashadi
      const [E, V] = this.Y.naqsh.olcham(this.Y.almash[mat] || mat), qp = this.Y.qop(mat), O = [[s0, h0], [s0, h1], [s1, h1], [s1, h0]], I = [[a, b], [a, e], [c, e], [c, b]];
      for (let i = 0; i < (b > h0 ? 4 : 3); i++) {
        const j = (i + 1) % 4, A = O[i], B = O[j], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ku = Math.max(1, Math.round(L * V / w / E)) * E / L, U = P => ((P[0] - A[0]) * (B[0] - A[0]) + (P[1] - A[1]) * (B[1] - A[1])) / L * ku;
        const k = [[I[i], 0], [I[j], 0], [B, V], [A, V]].map(([P, v]) => this.nuq(qp, P[0], P[1], dt, 0, 0, 1, U(P), v)); qp.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
      }
    }
    else { T([[s0, h1], [a, e], [c, e], [s1, h1]]); T([[s0, h0], [a, b], [a, e], [s0, h1]]); T([[s1, h0], [s1, h1], [c, e], [c, b]]); if (b > h0) T([[s0, h0], [s1, h0], [c, b], [a, b]]); }
    if (dp < dt) this.chet(mat, [[s0, h0], [s0, h1], [s1, h1], [s1, h0], ...(b > h0 ? [[s0, h0]] : [])], dt, dp); if (di < dt) this.chet(mat, b > h0 ? [[a, b], [c, b], [c, e], [a, e], [a, b]] : [[c, b], [c, e], [a, e], [a, b]], dt, di);
  }
  // Yuzadagi to'r (arqon, muqarnas): f(i, j) -> [s, h, d, u, v]
  tur(mat, ni, nj, f, o = {}) { this.Y.tur(mat, ni, nj, (i, j) => { const q = f(i, j), p = this.joy(q[0], q[1], q[2]); return [p[0], p[1], p[2], q[3], q[4]]; }, o); }
}