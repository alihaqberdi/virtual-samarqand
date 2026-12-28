// Registon: ravoq egri chizig'i. Ikki yoy: pastdagisi yelkada tik boshlanadi, yuqoridagisi deyarli to'g'ri va o'qda o'tkir uch qiladi. Shakli Sherdor peshtog'ining to'g'ridan olingan suratidan
// o'lchangan (yarim eni 8,07 m, yelkadan uchigacha 8,87 m), qolgan ravoqlar shu nisbatda. Hech narsa import qilinmaydi: rasm chizuvchi kod ham shuni o'qiy oladi.

// Yelkadagi (en, 0) nuqtadan uchidagi (0, boy) gacha n + 1 nuqta; x o'qdan, y yelkadan.
export function ravoqYarim(en, boy, n = 28) {
  const nis = boy / en, r1 = en * Math.min(0.96, Math.max(0.5, 0.84 * (nis / 1.1) ** 1.3)), cx = en - r1; let f1 = 50 * Math.PI / 180, r2 = 0, J, u;
  for (let i = 0; i < 60; i++) { J = [cx + r1 * Math.cos(f1), r1 * Math.sin(f1)]; u = [-Math.cos(f1), -Math.sin(f1)]; const ax = -J[0], ay = boy - J[1], d = ax * u[0] + ay * u[1]; r2 = d > 1e-6 ? (ax * ax + ay * ay) / (2 * d) : Infinity; if (r2 > 1.6 * en && r2 < 9 * en) break; f1 += r2 >= 9 * en ? -0.012 : 0.012; }
  const m = [J[0] + u[0] * r2, J[1] + u[1] * r2], b0 = Math.atan2(J[1] - m[1], J[0] - m[0]), b1 = Math.atan2(boy - m[1], -m[0]), l1 = r1 * f1, l2 = r2 * (b1 - b0), n1 = Math.max(2, Math.round(n * Math.min(0.7, 1.5 * l1 / (1.5 * l1 + l2)))), P = [];
  for (let i = 0; i <= n1; i++) { const a = f1 * i / n1; P.push([cx + r1 * Math.cos(a), r1 * Math.sin(a)]); }
  for (let i = 1; i <= n - n1; i++) { const a = b0 + (b1 - b0) * i / (n - n1); P.push([m[0] + r2 * Math.cos(a), m[1] + r2 * Math.sin(a)]); }
  P[P.length - 1] = [0, boy]; return P;
}

// Chiziqni tashqariga (d > 0) yoki ichkariga suradi; uchi o'qda qoladi (x = 0), yelkadagi boshi o'z balandligida.
export function surilgan(P, d) {
  const n = P.length, N = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const O = P.map((p, i) => { const q = N(i); return [p[0] + q[0] * d, p[1] + q[1] * d]; }), q = N(n - 1); O[0] = [P[0][0] + d, P[0][1]];
  O[n - 1] = [0, P[n - 1][1] + d / Math.max(0.3, q[1])]; return O.filter((p, i) => i === n - 1 || p[0] > 1e-3);
}

// Ikkala yarmi, chapdan o'ngga (chap yelka, uch, o'ng yelka).
export function ravoq(en, boy, n = 28) { const P = ravoqYarim(en, boy, n); return [...P.map(p => [-p[0], p[1]]), ...P.slice(0, -1).reverse()]; }

// Peshtoqning asosiy ravog'i: hammasi pol sathidan metrda. en, yelka, uch: arqon ustunning ichki cheti; hoshiya: arqonning ichki chetidan timpan maydonigacha (arqon, yulduzli tasma, gulli tasma).
// timpan: maydonning yarim eni (o'qdan ramkaning ichki chetigacha), tubi (lavhaning pastki cheti) va tepasi.
export const PESHTOQ = {
  sherdor: { en: 8.07, yelka: 13.4, uch: 22.3, hoshiya: 1.52, timpan: { en: 8.73, past: 16.4, tepa: 25.9 } },
  ulugbek: { en: 8.08, yelka: 15.7, uch: 24.74, hoshiya: 1.0, timpan: { en: 8.72, past: 17.9, tepa: 28.45 } },
  tillakori: { en: 6.45, yelka: 12.05, uch: 19.27, hoshiya: 0.5, timpan: { en: 7.06, past: 12.3, tepa: 22.18 } },
};

// Timpan lavhasining pastki chegarasi lavha koordinatasida (chap yarmi: 0 chapda ramka cheti, en o'ngda ravoq o'qi; y lavhaning tubidan): chapdagi tor burchakdan ravoq uchigacha.
export function timpanChegara(nom, n = 40) {
  const p = PESHTOQ[nom], t = p.timpan, C = surilgan(ravoqYarim(p.en, p.uch - p.yelka, n), p.hoshiya).map(q => [t.en - q[0], q[1] + p.yelka - t.past]), O = [];
  for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i]; if (a[0] < 0 && b[0] >= 0) { const k = -a[0] / (b[0] - a[0]); O.push([0, a[1] + (b[1] - a[1]) * k]); } if (b[0] >= 0) O.push(b); }
  return O;
}