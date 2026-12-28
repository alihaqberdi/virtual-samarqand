// Registon maydonining o'z naqshlari: g'isht, marmar, supa devori, terrakota plitka, mayda tosh, maysa, gulzor, girih lavha. Hammasi shu yerda hisoblab chiziladi, yuklab olingan
// rasm yo'q. Ranglari suratdagidan taxminan 30 % to'q, chunki kunduzgi yorug'likda oqaradi.
// naqsh.js (rasm/) da shu nomdagi tayyor rasm bo'lsa, maydon.js o'shani oladi, bu yerdagisi chizilmaydi.
import * as THREE from 'three';

export function tasodif(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const xesh = (a, b, c = 0) => { let t = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
const sil = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };

// Hisob bo'laklab boradi: 10 ms dan keyin sahifaga navbat beriladi, yuklanish chizig'i qotib turmaydi. Chaqirish: await nafas()
let NAV = 0; export const nafas = () => performance.now() - NAV < 10 ? null : new Promise(ok => { const k = new MessageChannel(); k.port1.onmessage = () => { k.port1.close(); NAV = performance.now(); ok(); }; k.port2.postMessage(0); });

// Takrorlanadigan shovqin, 512 x 512, qiymati 0..1 (o'rtasi 0,5)
const SN = 512;
async function shovqin(urug, per, okt, kam = 0.5) {
  const a = new Float32Array(SN * SN); let amp = 1, jami = 0;
  for (let o = 0; o < okt; o++, per *= 2, amp *= kam) { await nafas();
    const P = Math.min(per, SN), G = new Float32Array(P * P); for (let i = 0; i < G.length; i++) G[i] = xesh(i % P, (i / P) | 0, urug + o * 31); jami += amp;
    const q = SN / P, X0 = new Int32Array(SN), X1 = new Int32Array(SN), F = new Float32Array(SN); for (let x = 0; x < SN; x++) { const f = x / q, i = Math.floor(f), t = f - i; X0[x] = i % P; X1[x] = (i + 1) % P; F[x] = t * t * (3 - 2 * t); }
    for (let y = 0; y < SN; y++) { const r0 = X0[y] * P, r1 = X1[y] * P, fy = F[y], k = y * SN; for (let x = 0; x < SN; x++) { const i = X0[x], j = X1[x], f = F[x], p = G[r0 + i] + (G[r0 + j] - G[r0 + i]) * f, s = G[r1 + i] + (G[r1 + j] - G[r1 + i]) * f; a[k + x] += amp * (p + (s - p) * fy); } }
  }
  for (let i = 0; i < a.length; i++) a[i] /= jami; return a;
}
let KATTA = null, MAYDA = null;
const S = (a, x, y) => a[(y & 511) * 512 + (x & 511)];

// f(x, y, o): o = [r, g, b (0..255), balandlik (piksel), g'adir-budurlik 0..1]. Ikki rasm: rang va relyef (normal x, y; B g'adir-budurlik)
async function pishir(N, f, { kuch = 1, relyef = true } = {}) {
  KATTA = KATTA || await shovqin(11, 4, 7, 0.55); MAYDA = MAYDA || await shovqin(47, 32, 5, 0.65);
  const c = new Uint8Array(N * N * 4), H = relyef ? new Float32Array(N * N) : null, G = relyef ? new Uint8Array(N * N) : null, o = [0, 0, 0, 0, 0.9], ch = v => v < 0 ? 0 : v > 255 ? 255 : v;
  for (let y = 0; y < N; y++) { if ((y & 7) === 0) await nafas(); for (let x = 0; x < N; x++) { const i = y * N + x; f(x, y, o); c[i * 4] = ch(o[0]); c[i * 4 + 1] = ch(o[1]); c[i * 4 + 2] = ch(o[2]); c[i * 4 + 3] = 255; if (H) { H[i] = o[3]; G[i] = ch(o[4] * 255); } } }
  const tex = (a, rangli) => { const t = new THREE.DataTexture(a, N, N); t.colorSpace = rangli ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  let n = null; if (H) { n = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) { if ((y & 15) === 0) await nafas(); for (let x = 0; x < N; x++) { const i = y * N + x, dx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * 0.5 * kuch, dy = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * 0.5 * kuch, l = 1 / Math.sqrt(dx * dx + dy * dy + 1); n[i * 4] = 127.5 - 127.5 * dx * l; n[i * 4 + 1] = 127.5 - 127.5 * dy * l; n[i * 4 + 2] = G[i]; n[i * 4 + 3] = 255; } } n = tex(n, false); }
  return { rang: tex(c, true), relyef: n };
}

// G'isht terimi (qator surilgan): qator soni n x m, choki q piksel
const terim = (N, n, m, chok, rangOl, chokRang, d = 1.2) => (x, y, o) => {
  const w = N / n, h = N / m, qy = y / h, r = Math.floor(qy), X = x + (r & 1) * w / 2, qx = X / w, k = Math.floor(qx) % n, bx = (qx - Math.floor(qx)) * w, by = (qy - r) * h, z = S(MAYDA, x * 3, y * 3), e = Math.min(bx, w - bx, by, h - by) + (z - 0.5) * 1.6 - xesh(k, r, 5) * 0.8;
  const ich = sil(chok * 0.5, chok * 0.5 + d, e), a = xesh(k, r, 1), b = xesh(k, r, 2), g = S(KATTA, x, y), c = rangOl(a, b, g, z, k, r), q = 0.85 + 0.3 * z; for (let i = 0; i < 3; i++) o[i] = chokRang[i] * q + (c[i] - chokRang[i] * q) * ich;
  o[3] = ich * (2.6 + (a - 0.5) * 0.9 + (z - 0.5) * 1.1) + (1 - ich) * z * 0.6; o[4] = 0.94 - 0.10 * ich * b;
};

// Marmar rangi: bo'lakning o'zi (a, b) + tomirlar
const marmarRang = (a, b, g, z, x, y, o) => {
  const T = a < 0.50 ? [176, 177, 175] : a < 0.72 ? [156, 162, 168] : a < 0.86 ? [182, 175, 165] : [165, 166, 166], tom = Math.abs(S(KATTA, x + 900 * b, y * 2 + 700 * a) - 0.5), v = 1 - sil(0.0, 0.045, tom), dog = b > 0.84 ? sil(0.56, 0.74, S(KATTA, x + 300 * a, y + 500 * b)) : 0, k = 0.90 + 0.12 * b + 0.16 * (g - 0.5) + 0.08 * (z - 0.5);
  o[0] = T[0] * k * (1 - 0.075 * v) + 8 * dog; o[1] = T[1] * k * (1 - 0.065 * v) - 8 * dog; o[2] = T[2] * k * (1 - 0.045 * v) - 26 * dog;
};

const CHIZ = {
  // qizg'ish-pushti pishiq g'isht, 25 x 12,5 sm; 2 x 2 m
  'maydon-gisht': { metr: [1.84, 1.84], N: 512, kuch: 0.8, f: N => { const t = terim(N, 8, 16, 2.0, (a, b, g, z) => { const k = 0.92 + 0.15 * a + 0.20 * (g - 0.5) + 0.14 * (z - 0.5), s = b > 0.88 ? 10 : 0; return [(156 + 8 * a - s) * k, (121 + 14 * b - s) * k, (117 + 16 * b - s) * k]; }, [122, 107, 100]); return t; } },
  // marmar plita: qator 0,31 m, bo'yi har xil (suratda 0,3 x 0,6-1,1 m); 4 x 4 m
  'maydon-marmar': { metr: [4, 4], N: 1024, kuch: 0.7, f: N => {
    const Q = 13, h = N / Q, K = []; const r = tasodif(71); for (let q = 0; q < Q; q++) { const n = 4 + (r() < 0.6 ? 1 : 0), w = Array.from({ length: n }, () => 0.6 + 0.8 * r()), s = w.reduce((a, b) => a + b); let x = r() * 0.9; K.push(w.map(v => { const b = x; x += v / s * 4; return [b / 4 * N, x / 4 * N]; })); }
    return (x, y, o) => { const q = Math.floor(y / h), R = K[q]; let X = x; if (X < R[0][0]) X += N; let i = 0; while (i < R.length - 1 && X >= R[i][1]) i++; const [x0, x1] = R[i], by = y - q * h, z = S(MAYDA, x, y), e = Math.min(X - x0, x1 - X, by, h - by), ich = sil(0.5, 2.0, e), a = xesh(i, q, 3), b = xesh(i, q, 4);
      marmarRang(a, b, S(KATTA, x >> 1, y >> 1), z, x, y, o); for (let j = 0; j < 3; j++) o[j] *= 0.74 + 0.26 * ich; o[3] = ich * (2 + (a - 0.5) * 0.5) + (z - 0.5) * 0.25; o[4] = 0.62 + 0.22 * z; }; } },
  // pog'ona, qopqoq va yon devor toshi: choksiz marmar (bo'laklarini to'rning o'zi ajratadi); 3 x 3 m
  'zina-tosh': { metr: [3, 3], N: 512, kuch: 0.5, f: () => (x, y, o) => { const z = S(MAYDA, x, y), g = S(KATTA, x, y); marmarRang(0.2, 0.3, g, z, x, y, o); const k = 1 + 0.30 * (S(KATTA, x + 200, y * 3 + 90) - 0.5); for (let j = 0; j < 3; j++) o[j] *= k; o[3] = 0.8 * z; o[4] = 0.60 + 0.24 * z; } },
  // supa devori: marmar panellar (eni 1 m), tagida plintus; 2 x 1,6 m
  'supa-devor': { metr: [2, 1.6], N: 512, kuch: 1.1, f: N => (x, y, o) => {
    const px = N / 2, m = N / 1.6, k = Math.floor(x / px), bx = (x - k * px) / px, h = y / m, z = S(MAYDA, x, y), a = xesh(k, 1, 9), b = xesh(k, 2, 9); marmarRang(a * 0.7, b * 0.7, S(KATTA, x, y), z, x, y, o);
    const u = bx, pl = h < 0.20, e = Math.min(u, 1 - u), t = h > 1.50 ? 1 : 0, ic = Math.min(u - 0.10, 0.90 - u, h - 0.34, 1.40 - h), ariq = 1 - sil(0.008, 0.020, Math.abs(ic)), chok = (1 - sil(0.002, 0.007, e)) * (pl ? 0 : 1), ichki = sil(0.0, 0.02, ic);
    const s = 1 - 0.42 * ariq - 0.45 * chok - (Math.abs(h - 0.20) < 0.006 ? 0.35 : 0) - (Math.abs(h - 1.50) < 0.006 ? 0.35 : 0) + 0.04 * ichki; for (let j = 0; j < 3; j++) o[j] *= s * (pl ? 0.90 : 1);
    o[3] = (pl ? 6 : 0) + t * 4 - 5 * ariq - 4 * chok - ichki * 1.5 + z * 0.4; o[4] = 0.70 + 0.18 * z; } },
  // terrakota plitka 30 x 30 sm; 2,4 x 2,4 m
  'yolak-plitka': { metr: [2.4, 2.4], N: 512, kuch: 0.9, f: N => (x, y, o) => { const w = N / 8, i = Math.floor(x / w), j = Math.floor(y / w), bx = x - i * w, by = y - j * w, z = S(MAYDA, x * 2, y * 2), e = Math.min(bx, w - bx, by, w - by), ich = sil(0.5, 1.8, e), a = xesh(i, j, 6), b = xesh(i, j, 7), g = S(KATTA, x, y), k = 0.84 + 0.24 * a + 0.34 * (g - 0.5) + 0.22 * (z - 0.5);
    o[0] = (148 * k) * ich + 92 * (1 - ich); o[1] = ((92 + 8 * b) * k) * ich + 84 * (1 - ich); o[2] = ((72 + 8 * b) * k) * ich + 74 * (1 - ich); o[3] = ich * (2 + 2.4 * z); o[4] = 0.88; } },
  // mayda kulrang tosh 20 x 10 sm (tomosha maydonchasi orqasi); 2 x 2 m
  'maydon-tosh': { metr: [2, 2], N: 512, kuch: 1.0, f: N => terim(N, 10, 20, 2.0, (a, b, g, z) => { const k = 0.84 + 0.28 * a + 0.24 * (g - 0.5) + 0.14 * (z - 0.5); return [(146 + 5 * b) * k, 143 * k, (138 - 3 * b) * k]; }, [106, 102, 96]) },
  // qirqilgan maysa; 4 x 4 m
  'maysazor': { metr: [4, 4], N: 512, relyef: false, f: () => (x, y, o) => { const g = S(KATTA, x, y), g2 = S(KATTA, y + 131, x + 77), z = S(MAYDA, x * 2, y * 5 + 40 * g), q = S(MAYDA, x * 5 + 90, y * 2), k = 0.58 + 0.34 * z + 0.34 * q + 0.24 * (g - 0.5), s = 0.25 * sil(0.54, 0.74, g2); o[0] = (84 + 26 * s) * k; o[1] = (106 + 6 * s) * k; o[2] = (47 + 4 * s) * k; } },
  // gulzor: bargli zamin, ustida mayda gullar; 1,5 x 1,5 m
  'gulzor': { metr: [1.5, 1.5], N: 256, relyef: false, f: N => { const G = [], r = tasodif(5); for (let i = 0; i < 150; i++) G.push([r() * N, r() * N, 2.2 + 2.6 * r(), r()]); const J = new Uint8Array(N * N); G.forEach((g, n) => { const R = Math.ceil(g[2]); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (a * a + b * b < g[2] * g[2] * (0.75 + 0.35 * Math.sin(5 * Math.atan2(b, a) + n))) J[((g[1] + b + N) & (N - 1)) * N + ((g[0] + a + N) & (N - 1))] = n + 1; });
    return (x, y, o) => { const z = S(MAYDA, x * 3, y * 3), q = S(MAYDA, x * 7, y * 7), n = J[y * N + x], k = 0.45 + 0.8 * z * q * 1.6; if (n) { const c = G[n - 1][3], t = 0.75 + 0.45 * q; if (c < 0.62) { o[0] = 214 * t; o[1] = 148 * t; o[2] = 26 * t; } else if (c < 0.86) { o[0] = 196 * t; o[1] = 74 * t; o[2] = 24 * t; } else { o[0] = 196 * t; o[1] = 188 * t; o[2] = 170 * t; } } else { o[0] = 62 * k; o[1] = 88 * k; o[2] = 36 * k; } }; } },
};

// Tomosha maydonchasining lavhasi (surat M122): to'q ko'k zamin, oq chiziqli girih, qatorda 19 ta katta gul, markazi sariq-zaytun. Bitta katak = bitta gul (1,163 x 1,12 m), chetda chiziqlar qo'shni gulniki bilan tutashadi
export const LAVHA = [22.1 / 19, 1.12];
function girih(N = 512) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), h = N / 2, KOK = '#16265f', OCH = '#315fae', OQ = '#dcd8ca', QORA = '#0d1537', ZAYTUN = '#97903a', SARIQ = '#d3a02b', JIGAR = '#7d5434';
  g.fillStyle = KOK; g.fillRect(0, 0, N, N);
  const nuq = (x, y, r, a) => [x + r * N * Math.cos(a), y + r * N * Math.sin(a)], kop = (P, rang, chet = 0, cr = OQ) => { g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); if (rang) { g.fillStyle = rang; g.fill(); } if (chet) { g.strokeStyle = cr; g.lineWidth = chet * N; g.lineJoin = 'round'; g.stroke(); } };
  const yulduz = (x, y, R, r, n, bur, rang, chet) => kop(Array.from({ length: 2 * n }, (_, i) => nuq(x, y, i & 1 ? r : R, bur + i * Math.PI / n)), rang, chet);
  // gullar orasidagi mayda bo'laklar: och ko'k yulduz, jigarrang olmos
  for (const [x, y] of [[0, 0], [N, 0], [0, N], [N, N]]) { yulduz(x, y, 0.200, 0.125, 8, 0, OCH, 0.011); yulduz(x, y, 0.10, 0.05, 8, 0, SARIQ, 0.008); }
  for (const [x, y] of [[h, 0], [h, N]]) { yulduz(x, y, 0.105, 0.055, 6, 0, OCH, 0.009); } for (const [x, y] of [[0, h], [N, h]]) yulduz(x, y, 0.085, 0.05, 4, 0, JIGAR, 0.012);
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) * Math.PI / 5; kop([nuq(h, h, 0.40, a - 0.13), nuq(h, h, 0.475, a), nuq(h, h, 0.40, a + 0.13), nuq(h, h, 0.352, a)], i % 2 ? OCH : JIGAR); }
  // tasma: o'n qirrali yulduzning uzaytirilgan tomonlari (avval to'q soya, keyin oq)
  const R = 0.462, tasma = (en, rang) => { g.strokeStyle = rang; g.lineWidth = en * N; g.lineCap = 'butt'; g.beginPath(); for (let i = 0; i < 10; i++) { const p = nuq(h, h, R, i * Math.PI / 5), q = nuq(h, h, R, (i + 3) * Math.PI / 5), d = [q[0] - p[0], q[1] - p[1]], z = 0.42; g.moveTo(p[0] - d[0] * z, p[1] - d[1] * z); g.lineTo(q[0] + d[0] * z, q[1] + d[1] * z); } g.stroke(); };
  tasma(0.036, QORA); tasma(0.0175, OQ);
  // gul: ko'k doira, zaytun yaproqlar, sariq yulduz, oq nuqta
  g.beginPath(); g.arc(h, h, 0.335 * N, 0, 7); g.fillStyle = KOK; g.fill(); g.strokeStyle = OQ; g.lineWidth = 0.012 * N; g.stroke();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; kop([nuq(h, h, 0.135, a - 0.12), nuq(h, h, 0.235, a - 0.235), nuq(h, h, 0.318, a), nuq(h, h, 0.235, a + 0.235), nuq(h, h, 0.135, a + 0.12)], ZAYTUN, 0.009); }
  yulduz(h, h, 0.165, 0.10, 10, Math.PI / 10, KOK, 0.007); yulduz(h, h, 0.115, 0.075, 10, 0, SARIQ, 0); g.beginPath(); g.arc(h, h, 0.052 * N, 0, 7); g.fillStyle = QORA; g.fill(); g.beginPath(); g.arc(h, h, 0.036 * N, 0, 7); g.fillStyle = OQ; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// Relyef: B kanali g'adir-budurlik (naqsh.js dagi bilan bir xil usul: normalning z i x va y dan)
const RELYEF = sh => {
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * texture2D( roughnessMap, vRoughnessMapUv ).b;')
    .replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3( texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( max( 0.05, 1.0 - dot( mapN.xy, mapN.xy ) ) ); mapN.xy *= normalScale; normal = normalize( tbn * mapN );');
};

// Material: shu nomli rasm naqsh.js da tayyor bo'lsa o'sha, bo'lmasa shu yerda chizilgani. Rangi cho'qqi rangiga ko'paytiriladi (katta dog' va soya joylari)
export function maydonMat({ naqsh, daraja }) {
  const M = new Map(), yengil = daraja === 'yengil', son = { rasm: 0, MB: 0, ms: 0 };
  const tayyor = nom => { try { return !!(naqsh && naqsh.haqida && naqsh.haqida(nom).rasm); } catch { return false; } };
  const ol = async (nom, soz = {}) => {
    if (M.has(nom)) return M.get(nom); const t0 = performance.now(), m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, vertexColors: true, ...soz }); m.name = 'registon-' + nom; M.set(nom, m);
    if (tayyor(nom)) { const a = naqsh.mat(nom); m.map = a.map; m.normalMap = a.normalMap; m.roughnessMap = a.roughnessMap; m.roughness = a.roughness; m.defines = { ...m.defines, ...a.defines }; if (a.normalMap) { m.onBeforeCompile = a.onBeforeCompile; m.customProgramCacheKey = a.customProgramCacheKey; } return m; }
    if (nom === 'lavha-girih') { m.map = girih(yengil ? 256 : 512); m.map.repeat.set(1 / LAVHA[0], 1 / LAVHA[1]); m.roughness = 0.35; }
    else if (CHIZ[nom]) { const q = CHIZ[nom], N = yengil ? q.N / 2 : q.N, r = await pishir(N, q.f(N), { kuch: q.kuch || 1, relyef: q.relyef !== false && !yengil }); m.map = r.rang; m.map.repeat.set(1 / q.metr[0], 1 / q.metr[1]); son.rasm++; son.MB += N * N * 4 * 1.333 / 1048576;
      if (r.relyef) { r.relyef.repeat.copy(m.map.repeat); m.normalMap = m.roughnessMap = r.relyef; m.roughness = 1; m.defines = { ...m.defines, REGISTON_MAYDON: '' }; m.onBeforeCompile = RELYEF; m.customProgramCacheKey = () => 'registon-maydon'; son.rasm++; son.MB += N * N * 4 * 1.333 / 1048576; } }
    son.ms += performance.now() - t0; return m;
  };
  return { ol, son };
}
