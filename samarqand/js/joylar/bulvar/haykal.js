// O'tirgan Amir Temur haykali: taxt, to'n, yopinchiq, dastasiga ikki qo'li qo'yilgan qilich, toj. O'lchamlar suratlardan nisbat bilan olingan (yonida turgan odam 1,7 m), taxminiy. Shakl kod bilan yasalgan.
// Mahalliy o'qlar: X haykalning chap qo'li tomonga, Y tepaga, Z oldinga; pastki toshi Y = 0 da. joy(x, y, z) sahna nuqtasiga aylantiradi.
export async function haykalQur(Q, nafas, joy, BRONZA) {
  const P = (x, y, z) => joy(x, y, z), lerp = (a, b, k) => a + (b - a) * k, halqa = (n, f) => Array.from({ length: n }, (_, j) => { const a = -j / n * Math.PI * 2, q = f(a, j); return P(...q); });
  // kesimlar ketma-ketligi: [x, y, z, yarim eni, yarim chuqurligi, burma kuchi, burma soni]
  const tana = (K, n = 16, m = 3) => { const H = []; for (let i = 0; i < K.length - 1; i++) for (let k = 0; k < (i === K.length - 2 ? m + 1 : m); k++) { const t = k / m, a = K[i], b = K[i + 1], q = a.map((v, j) => lerp(v, b[j], t)); H.push(halqa(n, t2 => { const bur = 1 + q[5] * Math.sin(t2 * q[6] + q[1] * 1.3); return [q[0] + q[3] * Math.cos(t2) * bur, q[1], q[2] + q[4] * Math.sin(t2) * bur]; })); } Q.sirt(H); };
  const quti = (x, y, z, a, b, h, o = {}) => { const A = P(x, y, z), B = P(x + 1, y, z); Q.quti(A, [B[0] - A[0], B[2] - A[2]], a, b, h, o); };
  const quvur = (a, b, r, s, n = 8) => Q.quvur(P(...a), P(...b), r, s, n), shar = (x, y, z, r, n = 10, m = 7) => Q.shar(P(x, y, z), [Math.max(r[0], 0), r[1], r[2]], n, m);
    await nafas(); // ---------- taxt ----------
  Q.soz({ ...BRONZA, rang: 0x41362f }); quti(0, 0, 0.0, 2.75, 2.55, 0.32);
  Q.soz({ ...BRONZA, qat: 6, rang: 0x7a6456, m: 1.0 }); quti(0, 0.32, -0.75, 2.20, 1.55, 1.05); quti(0, 1.48, -0.75, 2.38, 1.70, 0.92);
  Q.soz({ ...BRONZA, rang: 0x4e4038 }); quti(0, 1.36, -0.75, 2.48, 1.80, 0.13); quti(0, 2.40, -0.75, 2.48, 1.80, 0.13); quti(0, 2.53, -2.38, 1.9, 0.10, 0.42);
  for (const sx of [-1, 1]) for (const z of [-2.35, 0.86]) { Q.aylan(P(sx * 2.32, 2.53, z), [[0.17, 0], [0.10, 0.08], [0.09, 0.30], [0.19, 0.40], [0.22, 0.52], [0.17, 0.64], [0.01, 0.72]], 8); quti(sx * 2.32, 0.32, z, 0.17, 0.17, 2.1); }
  await nafas(); // ---------- to'n: ikki tizza, orasidagi mato, etagi ----------
  Q.soz({ ...BRONZA, rang: 0x54443b });
  for (const sx of [-1, 1]) { const H = [], Y = [[0.52, 2.95, -0.55, 0.74, 0.62], [0.70, 3.00, 0.45, 0.72, 0.58], [0.90, 2.97, 1.30, 0.66, 0.54], [0.98, 2.80, 1.86, 0.58, 0.52], [1.00, 2.42, 2.10, 0.54, 0.50], [1.00, 1.80, 2.10, 0.56, 0.48], [1.01, 1.15, 2.14, 0.62, 0.52], [1.02, 0.72, 2.18, 0.67, 0.55], [1.03, 0.44, 2.22, 0.71, 0.58]];
    // o'q bo'ylab egilgan oyoq: kesim tekisligi oldin tik, tizzadan pastda yotiq
    Y.forEach((q, i) => { const e = Y[Math.min(Y.length - 1, i + 1)], b = Y[Math.max(0, i - 1)], dy = e[1] - b[1], dz = e[2] - b[2], L = Math.hypot(dy, dz), ty = dy / L, tz = dz / L; H.push(halqa(24, (a, j) => { const pas = i >= 4 ? 0.026 * (i - 3) * Math.sin(a * 6 + sx * 1.3) : 0.02 * Math.sin(a * 5 + i), u = Math.cos(a) * q[3] * (1 + pas), v = Math.sin(a) * q[4] * (1 + pas); return [sx * q[0] + u, q[1] - v * tz, q[2] + v * ty]; })); });
    Q.sirt(H); await nafas(); Q.soz({ ...BRONZA, rang: 0x7a6455 }); Q.sirt([[0.62, 1.035], [0.56, 1.075], [0.50, 1.075], [0.43, 1.05]].map(([y, k]) => halqa(24, a => { const m = 1 + 0.12 * Math.sin(a * 6 + sx * 1.3), z = 2.18 + (0.62 - y) * 0.2; return [sx * 1.03 + Math.cos(a) * 0.68 * k * m, y, z - Math.sin(a) * 0.56 * k * m]; }))); Q.soz({ ...BRONZA, rang: 0x54443b }); shar(sx * 0.98, 0.46, 2.92, [0.27, 0.20, 0.52]); }
  tana([[0, 0.45, 2.0, 0.55, 0.50, 0.10, 5], [0, 1.6, 1.95, 0.50, 0.42, 0.10, 5], [0, 2.75, 1.35, 0.62, 0.45, 0.04, 5]], 14, 3);
  await nafas(); // ---------- gavda va kamar ----------
  tana([[0, 2.65, -0.25, 1.10, 0.85, 0.02, 4], [0, 3.30, -0.25, 0.92, 0.68, 0.015, 7], [0, 3.95, -0.20, 1.02, 0.72, 0.02, 7], [0, 4.55, -0.20, 1.08, 0.66, 0, 7], [0, 4.92, -0.20, 0.72, 0.46, 0, 7], [0, 5.12, -0.12, 0.34, 0.33, 0, 7], [0, 5.40, -0.05, 0.29, 0.30, 0, 7]], 18, 2);
  Q.soz({ ...BRONZA, rang: 0x5e4d43 }); tana([[0, 3.32, -0.25, 0.98, 0.74, 0, 1], [0, 3.36, -0.25, 1.00, 0.76, 0, 1], [0, 3.58, -0.24, 1.00, 0.76, 0, 1], [0, 3.62, -0.24, 0.95, 0.72, 0, 1]], 18, 1); shar(0, 3.47, 0.55, [0.24, 0.20, 0.10]);
  await nafas(); // ---------- yopinchiq: yelkadan taxtga tushgan, oldi ochiq ----------
  Q.soz({ ...BRONZA, rang: 0x44372f }); const YQ = [[5.22, 0.52, 0.46, -0.14, 1.15], [5.08, 1.10, 0.66, -0.12, 1.10], [4.80, 1.58, 0.82, -0.12, 1.05], [4.30, 1.76, 0.94, -0.14, 0.95], [3.70, 1.82, 1.04, -0.20, 0.70], [3.10, 1.84, 1.16, -0.34, 0.42], [2.50, 1.96, 1.34, -0.50, 0.30]], m = 22;
  for (const tash of [0, 1]) Q.sirt(YQ.map(([y, a, b, z, och], i) => Array.from({ length: m }, (_, j) => { const t = -och + j / (m - 1) * (Math.PI + 2 * och), q = 1 + 0.018 * i * Math.sin(t * 9 + i * 0.3) - tash * 0.035; return P(-a * q * Math.cos(t), y - tash * 0.02, z - b * q * Math.sin(t)); })), { yopiq: false, teskari: !!tash });
  await nafas(); // ---------- qo'llar va qilich ----------
  Q.soz({ ...BRONZA, rang: 0x54443b });
  for (const sx of [-1, 1]) { shar(sx * 1.12, 4.58, -0.12, [0.46, 0.44, 0.50]); quvur([sx * 1.18, 4.55, -0.08], [sx * 1.36, 3.72, 0.55], 0.40, 0.34, 10); shar(sx * 1.36, 3.72, 0.55, [0.35, 0.34, 0.36]); quvur([sx * 1.36, 3.72, 0.55], [0.34 + sx * 0.20, 4.10, 1.42], 0.33, 0.20, 10); }
  Q.soz({ ...BRONZA, rang: 0x64534a }); shar(0.20, 4.16, 1.52, [0.27, 0.19, 0.24]); shar(0.46, 4.20, 1.52, [0.27, 0.20, 0.24]); shar(0.34, 4.34, 1.52, [0.13, 0.13, 0.13]);
  quvur([0.34, 4.20, 1.52], [0.34, 3.55, 1.72], 0.09, 0.09); quti(0.34, 3.86, 1.62, 0.17, 0.09, 0.09); Q.soz({ ...BRONZA, rang: 0x3e322c }); quvur([0.34, 3.88, 1.62], [0.36, 0.42, 2.78], 0.15, 0.10, 8);
  await nafas(); // ---------- bosh, soqol, toj ----------
  Q.soz({ ...BRONZA, rang: 0x5e4d43 }); shar(0, 5.72, 0.0, [0.37, 0.50, 0.43], 14, 10); shar(0, 5.68, 0.43, [0.075, 0.15, 0.10], 6, 5); for (const sx of [-1, 1]) { shar(sx * 0.15, 5.83, 0.34, [0.15, 0.05, 0.10], 6, 4); shar(sx * 0.37, 5.70, 0, [0.06, 0.13, 0.09], 6, 5); }
  Q.soz({ ...BRONZA, rang: 0x3e322c }); shar(0, 5.40, 0.27, [0.26, 0.26, 0.22], 10, 7); shar(0, 5.19, 0.33, [0.15, 0.24, 0.14], 8, 6); shar(0, 5.55, 0.42, [0.19, 0.045, 0.06], 8, 4);
  Q.soz({ ...BRONZA, rang: 0x6e5b4e }); Q.sirt([[5.96, 0.40, 0.46], [6.02, 0.44, 0.50], [6.20, 0.47, 0.53], [6.24, 0.43, 0.49], [6.30, 0.05, 0.06]].map(([y, a, b]) => halqa(16, t => [a * Math.cos(t), y, -0.02 + b * Math.sin(t)])));
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + Math.PI / 2, x = 0.46 * Math.cos(a), z = -0.02 + 0.52 * Math.sin(a), h = i ? 0.30 : 0.44, w = 0.13; const tx = -Math.sin(a) * w, tz = Math.cos(a) * w; quvur([x, 6.16, z], [x * 1.10, 6.20 + h, z * 1.10], 0.115, 0.012, 4); }
}
