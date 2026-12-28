// Go'ri Amir rejasi: bino ramkasida, metr (x o'ngga, z ko'cha tomonga, bosh nuqta kontur markazida). Kontur xaritadan, balandliklar suratlardan hisoblangan. Shakl ham, to'qnashuv izi ham shu yerdan oladi.
export const OLCHAM = {
  G: { x: 1.9, z: -23.3, sakkiz: 10.26, tom: 12.5, rb: 7.42, tag: 13.4, qov: 22.6, H: 13.05, R: 7.94, uch: 2.05 },      // gumbaz: sakkiz qirraning ichki radiusi, tomi, baraban, qovurg'a tagi, bo'yi, radiusi, tilla uchi
  M: { xl: -14.95, zl: -9.4, xr: 21.4, zr: -9.0, H: 28.4, r: 1.42, rk: 2.08, boyin: 21.35, kosa: 26.6 },                 // minoralar
  Q: { x: 2.35, z: -5.3, w: 5.35, k: 1.077 },                                                                            // hovli peshtoqi: o'qi, old yuzi, yarim eni, balandlik ko'paytmasi (naqsh rasmi 13,5 m ga chizilgan)
  H: { x0: -13.8, x1: 20.5, z: -6.2 },                                                                                   // hovli ichi va maqbara devori
  P: { x: 3.3, w: 4.8, en: 2.72, zf: 33.65, zb: 28.55, k: 1.036 },                                                       // darvozaxona
  ARCHA: [[-3.7, 24.8, 8.6, 1.7], [10.4, 24.8, 8.2, 1.7], [-5.7, 42.5, 4.2, 1.45], [-16.2, 43.2, 3.6, 1.3], [-26, 41, 3.9, 1.35], [12.3, 42.5, 3.9, 1.4], [23, 42.5, 4.5, 1.5], [12.3, 54, 3.5, 1.25], [23, 54, 3.7, 1.35], [-14.2, 53, 3.4, 1.25], [-8.4, 59.4, 4.8, 2.2]],      // x, z, bo'yi, toj radiusi
  GULZOR: [[-5.7, 42.5, 3.6, 3], [-16.2, 43.2, 3.6, 3], [-26, 41, 3.2, 2.6], [12.3, 42.5, 3.6, 3], [23, 42.5, 3.2, 3], [12.3, 54, 3.6, 3], [23, 54, 3.2, 3], [-14.2, 53, 2.4, 2.4]],      // x, z, yarim eni, yarim bo'yi
};
const CHAP = [[29.4, -38], [40, -33], [46, -28], [53, -21], [60, -15], [66, -9]];      // maydonning yo'l tomondagi cheti: [z, x]. Yo'l chetidan kamida 4,9 m
export const chap = z => { for (let i = 1; i < CHAP.length; i++) if (z <= CHAP[i][0]) { const [a, b] = CHAP[i - 1], [c, d] = CHAP[i]; return b + (d - b) * Math.max(0, z - a) / (c - a); } return CHAP[CHAP.length - 1][1]; };
export const PARAPET = [[[-33, 40], [-28, 46]], [[-28, 46], [-21, 53]], [[-21, 53], [-15, 60]], [[-15, 60], [-9, 66]], [[-9, 66], [-1.5, 66]], [[8.1, 66], [27, 66]], [[27, 66], [27, 31]]];
// Madrasa (o'ngda) va xonaqoh (chapda) poydevorlari: [x0, z0, x1, z1, balandligi]. Tashqi chegarasi xaritadan, ichki bo'linishi rekonstruksiya
export const XAROBA = (() => {
  let u = 11; const r = () => (u = u * 16807 % 2147483647) / 2147483647, R = [], q = (x0, z0, x1, z1, h) => R.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), h]);
  const tomon = (a, b, z0, z1, n, m) => { const w = (b - a) / n, l = (z1 - z0) / m, e = 0.45;
    for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const chet = i === 0 || i === n; if (!chet && r() < 0.34) continue; const x = a + w * i, k = chet ? 0 : l * 0.18 * r(); q(x - e, z0 + l * j - e + k, x + e, z0 + l * (j + 1) + e - k, 0.42 + 0.55 * r()); }
    for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const chet = j === 0 || j === m; if (!chet && r() < 0.40) continue; const z = z0 + l * j, k = chet ? 0 : w * 0.2 * r(); q(a + w * i + e + k, z - e, a + w * (i + 1) - e - k, z + e, 0.40 + 0.55 * r()); } };
  tomon(-40.4, -16.4, 3, 27, 5, 4); tomon(23.2, 41.8, 0, 26.6, 4, 5); return R.filter(([x0, z0, x1, z1]) => !(x0 > 37 && z1 < 6) && !(x0 > 42.4));
})();
