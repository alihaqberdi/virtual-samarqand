// Yangi ko'cha ko'rinishining (shahar.kocha) qattiq narsalari. Eski ko'rinishda shahar.kocha yo'q: bu fayl yuklanmaydi, o'yin o'zgarmaydi.
//   devorPoligon(kocha): hovli devorlari va darvozalar to'qnashuv jadvaliga. asosiy.js: toqnashuvQur(..., { devorlar: devorPoligon(shahar.kocha) }).
//   ula(oyin): ko'cha chetida turgan 69 mashina. asosiy.js dagi MODULLAR da 'kocha': yaqindagisi to'qnashuvga qo'shiladi, turtilsa suriladi, chizilgani ergashadi, keyin joyiga qaytadi.
// Daraxt va ustunlar bu yerda emas: ular shahar.daraxtlar da keladi, avvalgidek toqnashuv.js o'zi oladi. Uylar ham (city.buildings).
export const KOCHA = {
  devor: {
    qalin: 0.5,             // m: chizilgan devor 0,13 m, orqasida hovli. To'qnashuvda shuncha: tez mashina bir qadamda teshib o'tmasin
    uchi: 0.3,              // m: devorning ikki uchida (burchak ustunchasining ichida) shuncha, uchiBoyi metrda to'la qalinlikka yetadi: yon ko'chadan kelgan mashina havoga urilmasin
    uchiBoyi: 0.8,          // m
    ustuncha: 0.21,         // m: darvoza va burchak ustunchasining yarim eni; devor yuzidan ham shuncha chiqib turadi
    qiya: 1.2,              // m: ustunchaning ikki yonida yuz shu masofada (10 gradus) ko'tariladi: devorga ishqalanib ketayotgan mashina ustunchaga tik urilib qolmaydi, turtilib o'tadi
    aniqlik: 0.02,          // m: siniq chiziq shundan ko'p og'magan holda soddalashtiriladi (qirra kam, choklar kam)
  },
  turgan: {
    yaqin: 120,             // m: shundan yaqin mashinalargina to'qnashuvda (har tekshiruv hammasini aylanib chiqadi)
    zaxira: 30,             // m: chegarada qo'shilib-olinib turmasin
    tekshir: 0.4,           // s
    qaytish: 45,            // m: o'yinchi shundan uzoqda bo'lsagina surilgani joyiga qaytadi (ko'z oldida sakramaydi)
    massa: 950,             // kg: sozlama.MASHINALAR da yo'q mashina uchun
  },
};

// Siniq chiziqni soddalashtirish (Ramer-Douglas-Peucker): kerakli nuqtalarning o'zi
function sodda(P, e) {
  const n = P.length, bor = new Uint8Array(n), uyum = [[0, n - 1]]; bor[0] = bor[n - 1] = 1;
  while (uyum.length) {
    const [a, b] = uyum.pop(), dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1], l = Math.hypot(dx, dy); let eng = e, k = -1;
    for (let i = a + 1; i < b; i++) { const ex = P[i][0] - P[a][0], ey = P[i][1] - P[a][1], u = l > 1e-6 ? Math.max(0, Math.min(1, (ex * dx + ey * dy) / (l * l))) : 0, d = Math.hypot(ex - dx * u, ey - dy * u); if (d > eng) { eng = d; k = i; } }
    if (k > 0) { bor[k] = 1; uyum.push([a, k], [k, b]); }
  }
  return P.filter((p, i) => bor[i]);
}

// Devorlar -> poligonlar. devor.nuqta: yo'lga qaragan yuzi, s ortib boradi; yon: 1 chapda, -1 o'ngda, 0: uyga tik qaytgan kalta bo'lak (qalinligi ikki tomonga)
export function devorPoligon(kocha) {
  const D = KOCHA.devor, out = [];
  for (const q of kocha.devorlar || []) {
    const P = []; for (const p of q.nuqta) { const o = P[P.length - 1]; if (!o || Math.hypot(p[0] - o[0], p[1] - o[1]) > 0.02) P.push([p[0], p[1]]); }
    if (P.length < 2) continue;
    // uzunligi bo'yicha nuqtalar: har 0,3 m da, ustuncha yuzi silliq ko'tarilsin
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = cum[cum.length - 1], joy = s => { let i = 1; while (i < P.length - 1 && cum[i] < s) i++; const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]; };
    const S = [...cum]; for (let s = 0.3; s < L; s += 0.3) S.push(s);
    const U = (q.ustuncha || []).map(([x, y]) => { let e = 1e9, o = 0; for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], l2 = dx * dx + dy * dy, f = Math.max(0, Math.min(1, ((x - P[i - 1][0]) * dx + (y - P[i - 1][1]) * dy) / l2)), d = Math.hypot(x - P[i - 1][0] - dx * f, y - P[i - 1][1] - dy * f); if (d < e) { e = d; o = cum[i - 1] + Math.sqrt(l2) * f; } } return e < 1 ? o : null; }).filter(s => s !== null);
    for (const u of U) for (const d of [-D.ustuncha - D.qiya, -D.ustuncha, D.ustuncha, D.ustuncha + D.qiya]) if (u + d > 0 && u + d < L) S.push(u + d);
    S.sort((a, b) => a - b);
    const kot = s => { let k = 0; for (const u of U) k = Math.max(k, 1 - Math.max(0, Math.abs(s - u) - D.ustuncha) / D.qiya); return k * D.ustuncha; };
    const yon = q.yon || 0, tashqi = yon || 1, old = [], orqa = [];      // tashqi: yo'ldan tashqariga qaragan tomon (chapdagi devorda chapga)
    for (let i = 0; i < S.length; i++) {
      if (i && S[i] - S[i - 1] < 1e-4) continue;
      const s = S[i], p = joy(s), a = joy(Math.max(0, s - 0.15)), b = joy(Math.min(L, s + 0.15)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ex = -dy / l * tashqi, ey = dx / l * tashqi;
      const uch = Math.min(1, Math.min(s, L - s) / D.uchiBoyi), en = D.uchi + (D.qalin - D.uchi) * uch, k = kot(s), t0 = yon ? -k : -en / 2, t1 = yon ? en - k : en / 2;      // qalinligi ustuncha yonida ham o'sha: toqnashuv.js markaz qaysi yuziga yaqinligini yarim qalinlik (0,25) bilan biladi
      old.push([p[0] + ex * t0, p[1] + ey * t0]); orqa.push([p[0] + ex * t1, p[1] + ey * t1]);
    }
    out.push([...sodda(old, D.aniqlik), ...sodda(orqa, D.aniqlik * 2).reverse()]);
  }
  return out;
}

export async function ula(oyin) {
  const K = oyin.shahar.kocha; if (!K) return null;
  const { mashina, tosiq, hodisa, sozlama } = oyin, S = KOCHA.turgan, h = mashina.h;
  const L = (K.mashinalar || []).map(m => ({ m, x: m.x, y: m.y, yon: m.yon, bosh: [m.x, m.y, m.yon], id: 0, t: null }));      // x, y, yon: chizilgan joyi; t: to'qnashuvdagi yozuvi (yaqin bo'lsa)
  const uzoqmi = (x, y, r) => Math.hypot(x - h.x, y - h.y) > r, qosh = q => { q.id = tosiq.qosh({ x: q.x, y: q.y, yon: q.yon, uzunlik: q.m.uzunlik, en: q.m.en, massa: (sozlama.MASHINALAR[q.m.nom] || {}).ogirlik || S.massa, nima: 'mashina' }); q.t = tosiq.holat(q.id); };
  const chiz = q => { if (q.t && (q.t.x !== q.x || q.t.y !== q.y || q.t.yon !== q.yon)) { q.x = q.t.x; q.y = q.t.y; q.yon = q.t.yon; q.m.qoy(q.x, q.y, q.yon); } };
  const ol = q => { chiz(q); tosiq.ol(q.id); q.id = 0; q.t = null; };
  function tekshir() { for (const q of L) { const p = q.t || q; if (!q.id) { if (!uzoqmi(p.x, p.y, S.yaqin)) qosh(q); } else if (uzoqmi(p.x, p.y, S.yaqin + S.zaxira)) ol(q); } }
  function joyiga(hammasi) {      // surilganlari joyiga: ikkala joyi ham o'yinchidan uzoqda bo'lsa
    for (const q of L) { if (q.t) chiz(q); const [x, y, yon] = q.bosh; if (q.x === x && q.y === y && q.yon === yon || !hammasi && !(uzoqmi(q.x, q.y, S.qaytish) && uzoqmi(x, y, S.qaytish))) continue; const bor = q.id; if (bor) ol(q); q.x = x; q.y = y; q.yon = yon; q.m.qoy(x, y, yon); if (bor) qosh(q); }
  }
  let soat = 0; tekshir();
  hodisa.on('darvoza', d => { if (d.tur !== 'nazorat') joyiga(false); });
  hodisa.on('qaytdi', () => { soat = S.tekshir; joyiga(false); });
  return oyin.kochaTosiq = {
    qadam(dt) { if ((soat += dt) > S.tekshir) { soat = 0; tekshir(); } },
    kadr() { for (const q of L) if (q.t) chiz(q); },
    joyiga, mashinalar: L,
    holat: () => ({ mashina: L.length, yaqin: L.filter(q => q.id).length, surilgan: L.map(q => { const p = q.t || q; return { nom: q.m.nom, x: +q.bosh[0].toFixed(1), y: +q.bosh[1].toFixed(1), surildi: +Math.hypot(p.x - q.bosh[0], p.y - q.bosh[1]).toFixed(2) }; }).filter(q => q.surildi > 0.02) }),
  };
}
