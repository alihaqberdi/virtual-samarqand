// Virtual Samarqand: shahar xaritasi. `M`: o'yin to'xtaydi, butun shahar yuqoridan ko'rinadi; haydash paytida burchakda dumaloq kichik xarita.
// main.js shu modulni yuklaydi va ula(oyin) ni chaqiradi. Ro'yxatda `tanlash` dan OLDIN turadi: ikkalasi ham `Esc` ni window da capture bilan ushlaydi,
// birinchi qo'yilgan tinglovchi yutadi.
// - Hammasi ikki o'lchamli kanvasda: shahar 3D ikkinchi marta chizilmaydi. Shakllar shahar.city dan, joy nomlari shahar.sites.labels dan (ko'cha nomi
//   ma'lumotda yo'q, shuning uchun yozilmaydi).
// - Katta xarita: tagidagi rasm (asos) oynadan kengroq chiziladi, surishda o'sha rasm siljiydi.
//   Kompyuter ulgursa, u yaqinlashtirish paytida ham har kadrda qayta chiziladi. Yo'lak, yo'l, nishon, nomlar va mashina doim ustidan chiziladi.
// - Kichik xarita: butun shahar bir marta bitta rasmga chizib olinadi (XARITA.kichik.aniqlik), har kadrda shundan mashina atrofi kesib, burib qo'yiladi.
// - Nishon ko'chaga yopishadi. Yo'l: nishondan hamma chorrahagacha masofa bir marta hisoblanadi (Deykstra), mashina qayerda bo'lsa o'sha yerdan o'qiladi.
import { BOUNDS, WIDTH, DEPTH, clamp, lerp, signedArea, pointInRing } from '../../samarqand/js/util.js';

export const NUSXA = 'O-041';

// Sozlanadigan sonlar (jonli: __oyin.sozlama.XARITA; ranglar va "aniqlik" faqat sahifa ochilganda o'qiladi).
export const XARITA = {
  klavish: {
    och: ['KeyM'], yop: ['Escape'], yaqin: ['Equal', 'NumpadAdd'], uzoq: ['Minus', 'NumpadSubtract'], mashinaga: ['Space'], nishon: ['Enter', 'NumpadEnter'],
    chap: ['ArrowLeft', 'KeyA'], ong: ['ArrowRight', 'KeyD'], tepa: ['ArrowUp', 'KeyW'], past: ['ArrowDown', 'KeyS'],
  },
  katta: {
    engYaqin: 5,            // piksel/m: bundan yaqinlashtirib bo'lmaydi (eng uzog'i: butun shahar oynaga sig'gani)
    chet: 0.035,            // butun shahar ko'ringanda chetda qoladigan joy (oynaning ulushi)
    kotarilish: 0.5,        // s: ochilganda mashinadan butun shaharga ko'tarilish
    gildirak: 0.0022,       // g'ildirakning bir tishi (100) masshtabni exp(100 * shu) marta o'zgartiradi
    surish: 950, kattalash: 1.9,   // klavish bosib turilganda: piksel/s; 1/s
    tezlik: 15,             // 1/s: ko'rinish yangi joyiga shu tezlikda silliq boradi
    zaxira: 1.5,            // asos rasmi oynadan shuncha keng: surganda chetidan bo'sh joy chiqmaydi
    sekin: 26, kutish: 90,  // ms: asos har kadrda qayta chiziladi (doim tiniq). Kadr oralig'i to'rt marta sekin dan oshsa, shu ochilishda faqat harakat kutish ms tingach chiziladi
    belgi: 15,              // piksel: joy belgisining radiusi (842 enli oynada; kengida kattaroq)
    yozuv: 16,              // piksel: joy nomi (842 enli oynada)
    izoh: 1.1,              // piksel/m: shundan yaqinda joyning izohi ham ko'rinadi
  },
  kichik: {
    diametr: [120, 230], ulush: [0.2, 0.22],      // piksel: chegaralari; oyna eni va bo'yining ulushi (kichigi olinadi)
    radius: [105, 215], toliqTezlik: 30,          // m: turganda va toliqTezlik (m/s) da atrofdan shuncha joy ko'rinadi
    aniqlik: 0.8,           // piksel/m: tayyor rasmning aniqligi (0,8: 2744 × 2352 piksel)
    burilish: 12, uzoqlash: 1.4,                  // 1/s: xarita mashina ortidan burilishi; tezlikka qarab uzoqlashishi
  },
  nishon: { yetdi: 16, yangila: 0.25, narx: { 4: 1.5, 5: 1.3 } },   // m: shuncha yaqin kelinsa nishon o'chadi; s: yo'l shu oraliqda yangilanadi; xizmat va piyoda ko'chasi "uzunroq" hisoblanadi
  // Yo'l sinfi (samarqand/js/data.js, roadWidth) → ekrandagi eng kichik qalinlik (piksel): katta ko'cha uzoqdan ham qalin turadi
  yolPiksel: { 0: 4.4, 1: 3.2, 2: 2.6, 3: 1.3, 4: 0.7, 5: 1.6, 6: 0.6, 7: 0.8, 8: 0.8 },
  rang: {
    tashqi: '#060b18', yer: '#1a2541', chegara: 'rgba(232,192,110,0.4)',
    hudud: { grass: '#21423f', wood: '#1e4b42', park: '#2a5d4c', orchard: '#23503f', cemetery: '#2a3d4b', pitch: '#33705a', ruins: '#3a4159', market: '#51424a', sand: '#4a4640', plaza: '#6a5449', water: '#2f9db4' },
    suv: '#2f9db4', bino: ['#2f3e69', '#3a4b7d', '#4a5e97'], soya: '#0e162c', binoChet: 'rgba(160,180,230,0.26)', maydon: 'rgba(222,178,136,0.4)', bog: 'rgba(74,140,96,0.45)',
    obida: '#e3b763', obidaChet: '#fff1cc', daraxt: 'rgba(86,158,112,0.5)',
    yol: { 0: '#f6ecd2', 1: '#e2dccb', 2: '#c6c9d0', 3: '#99a4bf', 4: '#65719a', 5: '#a99b95', 6: '#4b5882', 7: '#5c6992', 8: '#706c76' }, yolChet: '#0d152c',
    yolak: '#ffb52e', yolakChet: '#3a2400', nishon: '#b26bff', nishonToq: '#7431cf', nishonYol: '#c08aff', nishonChet: '#250b45', darvoza: '#4fd0d6', yozuv: '#f7f2e6', izoh: '#b9c2d8', hoshiya: 'rgba(6,11,24,0.92)', mashina: '#ffffff',
  },
};

const R = XARITA.rang, SHRIFT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif', AYLANA = Math.PI * 2;
const yarimAylana = a => a - Math.round(a / AYLANA) * AYLANA;
const masofaMatn = m => m >= 995 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m';

const USLUB = `
  #xarita { position: fixed; inset: 0; z-index: 5; background: ${R.tashqi}; opacity: 0; visibility: hidden; transition: opacity 0.15s, visibility 0.15s; user-select: none; -webkit-user-select: none; }
  #xarita.ochiq { opacity: 1; visibility: visible; }
  #xarita canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; cursor: grab; touch-action: none; }
  #xarita.surilyapti canvas { cursor: grabbing; }
  #xarita button { position: absolute; right: 16px; top: 16px; display: flex; align-items: center; gap: 8px; margin: 0; padding: 7px 14px 7px 8px; border-radius: 12px; border: 1px solid var(--line); background: var(--glass); color: var(--ink); font: 600 16px/1 var(--ui); cursor: pointer; }
  #xarita button kbd { height: 28px; min-width: 28px; font-size: 15px; }
  #xarita .shimol { position: absolute; left: 16px; top: 14px; width: 40px; text-align: center; font: 700 15px/1 var(--ui); color: var(--ink); pointer-events: none; }
  #xarita .shimol svg { display: block; width: 22px; height: 24px; margin: 0 auto 3px; }
  #xarita .yordam { position: absolute; left: 50%; bottom: 12px; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; gap: 5px 16px; width: max-content; max-width: calc(100vw - 390px); padding: 7px 16px; border-radius: 13px; background: var(--glass); border: 1px solid var(--line); font-size: 15px; pointer-events: none; }
  #xarita .yordam span { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
  #xarita .yordam kbd { min-width: 24px; height: 24px; padding: 0 6px; font-size: 14px; }
  #xarita .yordam i { width: 12px; height: 12px; border-radius: 50% 50% 50% 0; background: ${R.nishon}; border: 2px solid #fff; transform: rotate(-45deg); }
  #xarita .yordam b { width: 20px; height: 5px; border-radius: 3px; background: ${R.yolak}; box-shadow: 0 0 0 1.5px ${R.yolakChet}; }
  body.erkin #xarita .yordam .poyga { display: none; }
  body.xarita-ochiq #manba { z-index: 6; }
  #kichik-xarita { position: fixed; left: 14px; bottom: 36px; width: var(--d, 168px); height: var(--d, 168px); transition: opacity 0.4s; }
  #kichik-xarita .doira { position: absolute; inset: 0; border-radius: 50%; overflow: hidden; background: ${R.tashqi}; border: 3px solid rgba(9, 17, 38, 0.9); box-shadow: 0 0 0 1.5px rgba(244, 240, 230, 0.42), 0 4px 18px rgba(4, 8, 20, 0.55); cursor: pointer; }
  #kichik-xarita canvas { width: 100%; height: 100%; display: block; }
  #kichik-xarita svg { position: absolute; left: 50%; top: 50%; width: 24px; height: 26px; margin: -14px 0 0 -12px; }
  #kichik-xarita kbd { position: absolute; right: -2px; bottom: 2px; min-width: 26px; height: 26px; padding: 0 6px; font-size: 14px; background: rgba(9, 17, 38, 0.92); pointer-events: none; }
  #kichik-xarita .masofa { position: absolute; left: 50%; top: -11px; transform: translateX(-50%); padding: 2px 9px 3px; border-radius: 10px; background: ${R.nishonToq}; box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.55); color: #fff; font: 700 14px/1.2 var(--ui); white-space: nowrap; font-variant-numeric: tabular-nums; pointer-events: none; }
  #kichik-xarita .masofa:empty { display: none; }
  body.tanlash #kichik-xarita, #qoralama:not(.yoq) ~ #kichik-xarita { opacity: 0; pointer-events: none; }
  body.tanlash #kichik-xarita .doira { cursor: default; pointer-events: none; }
  @media (max-width: 1000px) { #xarita .yordam { left: auto; right: 14px; transform: none; max-width: calc(100vw - 210px); } }      /* tor oynada o'ngda: chapda OpenStreetMap yozuvi va masshtab chizig'i bor */
  @media (max-width: 700px) { #xarita .yordam { bottom: 34px; max-width: calc(100vw - 24px); } }
`;

// ---------- 1. Shahar shakllari: bo'laklarga ajratilgan Path2D lar (ekranda ko'rinmagan bo'lak chizilmaydi) ----------
const BOLAK = 420;                                                                           // m
function toplam() {
  const m = new Map();
  return {
    qosh(halqalar, yop) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const q of halqalar[0]) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
      const k = Math.floor((x0 + x1) / 2 / BOLAK) * 1000 + Math.floor((y0 + y1) / 2 / BOLAK);
      let b = m.get(k); if (!b) m.set(k, b = { p: new Path2D(), x0, y0, x1, y1 });
      b.x0 = Math.min(b.x0, x0); b.y0 = Math.min(b.y0, y0); b.x1 = Math.max(b.x1, x1); b.y1 = Math.max(b.y1, y1);
      for (const h of halqalar) { b.p.moveTo(h[0][0], h[0][1]); for (let i = 1; i < h.length; i++) b.p.lineTo(h[i][0], h[i][1]); if (yop) b.p.closePath(); }
    },
    royxat: () => [...m.values()],
  };
}
function shakllar(city, sites, daraxtlar) {
  const yon = (p, musbat) => signedArea(p) > 0 === musbat ? p : p.slice().reverse();          // tashqi chiziq va teshik qarama-qarshi aylansin: to'ldirishda teshik ochiq qoladi
  const halqa = (tashqi, teshik) => [yon(tashqi, true), ...(teshik || []).filter(h => h.length > 2).map(h => yon(h, false))];
  const hudud = city.areas.slice().sort((a, b) => b.area - a.area).map(a => { const t = toplam(); t.qosh(halqa(a.pts, a.holes), true); return { tur: a.kind, ...t.royxat()[0] }; });
  const bino = [toplam(), toplam(), toplam()], obida = toplam();
  for (const b of city.buildings) {
    if (sites.zoneHit(b.cx, b.cy)) { if (pointInRing(b.cx, b.cy, sites.szPoly)) obida.qosh(halqa(b.pts, b.holes), true); continue; }      // yodgorlik o'rnidagi uylar 3D da ham yo'q; Shohi Zinda maqbaralari yodgorlik rangida
    const h = b.h || b.lv * 3 || 3.4; bino[h > 9.5 ? 2 : h > 5.5 ? 1 : 0].qosh(halqa(b.pts, b.holes), true);
  }
  for (const k in city.heroes) { const H = city.heroes[k]; obida.qosh([...H.outers.map(p => yon(p, true)), ...H.inners.map(p => yon(p, false))], true); }
  const guruh = new Map();                                                                   // yo'llar: sinfi va kengligi bo'yicha
  for (const r of city.roads) {
    if (r.fl & 2 || r.pts.length < 2) continue;                                              // tunnel 3D da ham chizilmaydi
    const en = Math.round(r.width * 2) / 2, k = r.cls + ':' + en; if (!guruh.has(k)) guruh.set(k, { sinf: r.cls, en, t: toplam() });
    guruh.get(k).t.qosh([r.pts], false);
  }
  const TARTIB = [6, 7, 8, 4, 5, 3, 2, 1, 0], yol = [...guruh.values()].map(g => ({ sinf: g.sinf, en: g.en, b: g.t.royxat() })).sort((a, b) => TARTIB.indexOf(a.sinf) - TARTIB.indexOf(b.sinf) || a.en - b.en);
  const ariq = {}; for (const w of city.waterways) if (w.pts.length > 1) (ariq[w.kind] = ariq[w.kind] || toplam()).qosh([w.pts], false);
  const favvora = new Path2D(); for (const f of city.fountains) { favvora.moveTo(f[0] + 3, f[1]); favvora.arc(f[0], f[1], 3, 0, AYLANA); }
  const maydon = (sites.pavings || []).map(p => { const q = new Path2D(), a = p.w / 2, b = p.d / 2; [[-a, -b], [a, -b], [a, b], [-a, b]].forEach((n, i) => { const m = p.frame.toMap(n[0], n[1]); if (i) q.lineTo(m[0], m[1]); else q.moveTo(m[0], m[1]); }); q.closePath(); return { p: q, yashil: !p.tex }; });
  let daraxt = null;
  return {
    hudud, bino: bino.map(b => b.royxat()), obida: obida.royxat(), yol, favvora, maydon, ariq: Object.entries(ariq).map(([tur, t]) => ({ tur, b: t.royxat() })),
    daraxtlar() {                                                                            // birinchi marta yaqinlashtirilganda yig'iladi
      if (daraxt) return daraxt;
      const m = new Map();
      for (const d of daraxtlar || []) {
        const x = d[0], y = d[1], r = clamp(d[4] || 2, 1.3, 3.4), k = Math.floor(x / BOLAK) * 1000 + Math.floor(y / BOLAK);
        let b = m.get(k); if (!b) m.set(k, b = { p: new Path2D(), x0: x - 4, y0: y - 4, x1: x + 4, y1: y + 4 });
        b.x0 = Math.min(b.x0, x - 4); b.y0 = Math.min(b.y0, y - 4); b.x1 = Math.max(b.x1, x + 4); b.y1 = Math.max(b.y1, y + 4);
        b.p.moveTo(x + r, y); b.p.arc(x, y, r, 0, AYLANA);
      }
      return daraxt = [...m.values()];
    },
  };
}

// Tagidagi rasm. k: { x0, y1: chap yuqori burchak (m), z: piksel/m, w, h: piksel }, d: ekranning piksel nisbati, kichik: burchakdagi xarita uchun (soddaroq, yo'li qalinroq)
function asosChiz(c, Q, k, d, kichik) {
  const z = k.z, px = d / z, s = z / d, x1 = k.x0 + k.w / z, y0 = k.y1 - k.h / z, korin = b => b.x1 > k.x0 && b.x0 < x1 && b.y1 > y0 && b.y0 < k.y1;
  const toldir = (r, rang) => { c.fillStyle = rang; for (const b of r) if (korin(b)) c.fill(b.p); };
  const chiz = (r, rang, en) => { c.strokeStyle = rang; c.lineWidth = en; for (const b of r) if (korin(b)) c.stroke(b.p); };
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = R.tashqi; c.fillRect(0, 0, k.w, k.h);
  c.save(); c.setTransform(z, 0, 0, -z, -k.x0 * z, k.y1 * z); c.lineJoin = c.lineCap = 'round';
  c.beginPath(); c.rect(BOUNDS.minX, BOUNDS.minY, WIDTH, DEPTH); c.fillStyle = R.yer; c.fill(); c.save(); c.clip();
  for (const a of Q.hudud) if (a.tur !== 'water' && korin(a)) { c.fillStyle = R.hudud[a.tur] || R.hudud.grass; c.fill(a.p); }
  for (const m of Q.maydon) { c.fillStyle = m.yashil ? R.bog : R.maydon; c.fill(m.p); }
  for (const a of Q.ariq) if (a.tur === 'stream' || s > 0.4 || kichik) chiz(a.b, R.suv, a.tur === 'stream' ? Math.max(4.5, 2.2 * px) : Math.max(2, 1 * px));
  for (const a of Q.hudud) if (a.tur === 'water' && korin(a)) { c.fillStyle = R.suv; c.fill(a.p); c.strokeStyle = R.suv; c.lineWidth = 1.2 * px; c.stroke(a.p); }
  c.fillStyle = R.suv; c.fill(Q.favvora);
  if (s > 0.55 && !kichik) [0.9, 1.7, 3].forEach((m, i) => { c.save(); c.translate(m, -m); toldir(Q.bino[i], R.soya); c.restore(); });
  Q.bino.forEach((b, i) => toldir(b, R.bino[i]));
  if (s > 1 && !kichik) Q.bino.forEach(b => chiz(b, R.binoChet, 0.9 * px));
  if (s > 1.1 && !kichik) toldir(Q.daraxtlar(), R.daraxt);
  const en = y => kichik ? Math.max(y.en * 1.25, 3.4) : Math.max(y.en, XARITA.yolPiksel[y.sinf] * px), bor = y => y.sinf < 6 || !kichik && s > 0.5;
  for (const y of Q.yol) if (y.sinf < 6 && (y.sinf !== 4 || s > 0.5)) chiz(y.b, R.yolChet, en(y) + (kichik ? 3 : Math.min(2.6 * px, 3)));
  for (const y of Q.yol) if (bor(y)) chiz(y.b, R.yol[y.sinf], en(y));
  if (s > 0.55 && !kichik) { c.save(); c.translate(2.4, -2.4); toldir(Q.obida, R.soya); c.restore(); }
  toldir(Q.obida, R.obida); chiz(Q.obida, kichik ? R.obida : R.obidaChet, kichik ? 2 : Math.min(1.1 * px, 1.6));
  c.restore(); c.beginPath(); c.rect(BOUNDS.minX, BOUNDS.minY, WIDTH, DEPTH); c.strokeStyle = R.chegara; c.lineWidth = 2 * px; c.stroke(); c.restore();
}

// ---------- 2. Ko'chalar grafi: nishonni ko'chaga yopishtirish va eng qisqa yo'l ----------
function grafQur(city, sinflar) {
  const tugun = new Map(), X = [], Y = [], A = [], B = [], L = [], S = [], narx = XARITA.nishon.narx, ruxsat = new Set(sinflar), m = 4;
  const ichida = p => p[0] > BOUNDS.minX + m && p[0] < BOUNDS.maxX - m && p[1] > BOUNDS.minY + m && p[1] < BOUNDS.maxY - m;
  const id = p => { const k = Math.round(p[0] * 10) * 100000 + Math.round(p[1] * 10); let i = tugun.get(k); if (i === undefined) { i = X.length; tugun.set(k, i); X.push(p[0]); Y.push(p[1]); } return i; };
  for (const r of city.roads) {
    if (!ruxsat.has(r.cls) || r.fl & 2) continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.01 || !ichida(a) || !ichida(b)) continue;
      A.push(id(a)); B.push(id(b)); L.push(l); S.push(l * (narx[r.cls] || 1));
    }
  }
  const n = X.length, m2 = A.length, bosh = new Int32Array(n + 1), qosh = new Int32Array(m2 * 2);
  for (let e = 0; e < m2; e++) { bosh[A[e] + 1]++; bosh[B[e] + 1]++; }
  for (let i = 0; i < n; i++) bosh[i + 1] += bosh[i];
  { const j = bosh.slice(); for (let e = 0; e < m2; e++) { qosh[j[A[e]]++] = e; qosh[j[B[e]]++] = e; } }
  // Bir-biriga ulangan eng katta bo'lak: nishon ham, mashinaning eng yaqin ko'chasi ham shundan olinadi, shuning uchun yo'l doim topiladi
  const komp = new Int32Array(n).fill(-1), soni = [];
  for (let i = 0; i < n; i++) {
    if (komp[i] >= 0) continue;
    const q = [i], c = soni.length; komp[i] = c; let k = 0;
    while (q.length) { const u = q.pop(); k++; for (let j = bosh[u]; j < bosh[u + 1]; j++) { const e = qosh[j], w = A[e] === u ? B[e] : A[e]; if (komp[w] < 0) { komp[w] = c; q.push(w); } } }
    soni.push(k);
  }
  const asosiy = soni.indexOf(Math.max(...soni));
  const engYaqin = (x, y) => {
    let bd = Infinity, be = -1, bt = 0;
    for (let e = 0; e < m2; e++) {
      const a = A[e]; if (komp[a] !== asosiy) continue;
      const b = B[e], ax = X[a], ay = Y[a], dx = X[b] - ax, dy = Y[b] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1), ex = ax + dx * t - x, ey = ay + dy * t - y, d = ex * ex + ey * ey;
      if (d < bd) { bd = d; be = e; bt = t; }
    }
    return be < 0 ? null : { e: be, t: bt, d: Math.sqrt(bd), x: lerp(X[A[be]], X[B[be]], bt), y: lerp(Y[A[be]], Y[B[be]], bt) };
  };
  // Nishondan hamma tugungacha: M: narx, U: haqiqiy masofa (m), keyin: nishon tomonga keyingi tugun (-1: nishon turgan ko'cha bo'lagi)
  const M = new Float64Array(n), U = new Float64Array(n), keyin = new Int32Array(n), uyum = [];
  let N = null;
  const itar = (k, u) => { let i = uyum.length; uyum.push([k, u]); while (i > 0) { const p = i - 1 >> 1; if (uyum[p][0] <= uyum[i][0]) break; const t = uyum[p]; uyum[p] = uyum[i]; uyum[i] = t; i = p; } };
  const ol = () => { const r = uyum[0], o = uyum.pop(); if (uyum.length) { uyum[0] = o; for (let i = 0; ;) { let j = 2 * i + 1; if (j >= uyum.length) break; if (j + 1 < uyum.length && uyum[j + 1][0] < uyum[j][0]) j++; if (uyum[i][0] <= uyum[j][0]) break; const t = uyum[i]; uyum[i] = uyum[j]; uyum[j] = t; i = j; } } return r; };
  function maydon(q) {
    N = q; M.fill(Infinity); keyin.fill(-1); uyum.length = 0;
    const a = A[q.e], b = B[q.e]; M[a] = S[q.e] * q.t; U[a] = L[q.e] * q.t; M[b] = S[q.e] * (1 - q.t); U[b] = L[q.e] * (1 - q.t); itar(M[a], a); itar(M[b], b);
    while (uyum.length) {
      const [k, u] = ol(); if (k > M[u]) continue;
      for (let j = bosh[u]; j < bosh[u + 1]; j++) { const e = qosh[j], w = A[e] === u ? B[e] : A[e], y = k + S[e]; if (y < M[w]) { M[w] = y; U[w] = U[u] + L[e]; keyin[w] = u; itar(y, w); } }
    }
  }
  // (x, y) dan nishongacha: { nuqtalar, masofa (ko'cha bo'ylab, m) }
  function yol(x, y) {
    const q = engYaqin(x, y); if (!q || !N) return null;
    const p = [[q.x, q.y]];
    if (q.e === N.e) { p.push([N.x, N.y]); return { nuqtalar: p, masofa: Math.abs(q.t - N.t) * L[q.e] }; }
    const a = A[q.e], b = B[q.e], da = M[a] + S[q.e] * q.t, db = M[b] + S[q.e] * (1 - q.t); let u = da <= db ? a : b;
    const masofa = U[u] + L[q.e] * (da <= db ? q.t : 1 - q.t);
    for (let i = 0; u >= 0 && i <= n; i++) { p.push([X[u], Y[u]]); u = keyin[u]; }
    p.push([N.x, N.y]); return { nuqtalar: p, masofa };
  }
  return { engYaqin, maydon, yol, son: { tugun: n, qirra: m2, bolak: soni.length, asosiy: soni[asosiy] } };
}

// ---------- 3. Joy belgilari: 24 × 24 katakda chizilgan kichik rasm (id: shahar.sites.labels dagi) ----------
const DEVOR = '#efd6a2', GUMBAZ = '#3fccd6', TUN = '#0d1631', GISHT = '#c9a877';
const BELGILAR = {
  registon(c, t) {                                                                           // peshtoq va ikki minora
    t(DEVOR, 'M7.4 18.6V6.6h9.2v12z'); t(TUN, 'M9.2 18.6v-6.4c0-2 1.6-3 2.8-4 1.2 1 2.8 2 2.8 4v6.4z');
    t(DEVOR, 'M4 18.6l.35-10.4h1.6l.35 10.4zM17.7 18.6l.35-10.4h1.6l.35 10.4z'); t(GUMBAZ, 'M4 8.4V6.8h2.3v1.6zM17.7 8.4V6.8H20v1.6zM7.4 6.8V5.4h9.2v1.4z');
  },
  bibixonim(c, t) {                                                                          // peshtoq ortida katta gumbaz
    t(GUMBAZ, 'M6.9 11.4C5.6 7.6 9 5.4 12 3.4c3 2 6.4 4.2 5.1 8z'); t(DEVOR, 'M5.4 18.8v-8h13.2v8z'); t(TUN, 'M8.8 18.8v-3.6c0-1.9 1.9-2.6 3.2-3.6 1.3 1 3.2 1.7 3.2 3.6v3.6z');
    t(DEVOR, 'M3.4 18.8v-9.6h1.5v9.6zM19.1 18.8v-9.6h1.5v9.6z');
  },
  guramir(c, t) {                                                                            // baland bo'yinli qovurg'ali gumbaz
    t(DEVOR, 'M8 18.8v-5.4h8v5.4zM5.6 18.8v-2.6h12.8v2.6z'); t(GUMBAZ, 'M7.9 13.6C5 9 8.8 5.6 12 3.2c3.2 2.4 7 5.8 4.1 10.4z');
    c.strokeStyle = TUN; c.lineWidth = 0.75; c.stroke(new Path2D('M12 4.4v9M9.9 13.4C8.3 9.8 9.8 7 11.6 4.6M14.1 13.4c1.6-3.6.1-6.4-1.7-8.8'));
  },
  siyob(c, t) {                                                                              // soyabon tagida nonlar
    t('#f4f0e6', 'M4 10.4L5.8 5.6h12.4L20 10.4z'); t('#e4572e', 'M4 10.4l1.8-4.8h2.1L7.2 10.4zM10.4 10.4l.3-4.8h2.6l.3 4.8zM16.8 10.4l-.7-4.8h2.1L20 10.4z');
    t(DEVOR, 'M4.9 18.8v-8h1.2v8zM17.9 18.8v-8h1.2v8zM4.9 17.4h14.2v1.4H4.9z');
    for (const x of [9.1, 14.9]) { c.fillStyle = '#eeb04f'; c.beginPath(); c.arc(x, 14.4, 2.7, 0, AYLANA); c.fill(); c.fillStyle = '#a8651f'; c.beginPath(); c.arc(x, 14.4, 1.05, 0, AYLANA); c.fill(); }
  },
  shohizinda(c, t) {                                                                         // zinapoya bo'ylab ko'tarilgan maqbaralar
    t(DEVOR, 'M3.4 19v-4.4h5.2V19zM9.4 19v-6.8h5.2V19zM15.4 19V9.8h5.2V19z'); t(GUMBAZ, 'M3.8 14.6c-.4-2.4 1-3.2 2.2-4.2 1.2 1 2.6 1.8 2.2 4.2zM9.8 12.2c-.4-2.4 1-3.2 2.2-4.2 1.2 1 2.6 1.8 2.2 4.2zM15.8 9.8c-.4-2.4 1-3.2 2.2-4.2 1.2 1 2.6 1.8 2.2 4.2z');
    t(TUN, 'M5.1 19v-2.4h1.8V19zM11.1 19v-3.4h1.8V19zM17.1 19v-4.4h1.8V19z');
  },
  xizr(c, t) {                                                                               // tepalikdagi masjid: ayvon ustunlari, minora
    t('#5fa877', 'M3 19.4c2.6-3 5.6-3.8 9-3.8s6.4.8 9 3.8z'); t(DEVOR, 'M5.4 10.2h10v1.5h-10zM5.8 11.4h1.1v4.8H5.8zM8.6 11.4h1.1v4.6H8.6zM11.4 11.4h1.1v4.5h-1.1zM14 11.4h1.1v4.8H14z');
    t(DEVOR, 'M16.6 16.8l.3-9.6h1.6l.3 9.6z'); t(GUMBAZ, 'M16.6 7.4c-.2-1.4.5-2 1.1-2.8.6.8 1.3 1.4 1.1 2.8zM8 10.2c-.2-2 1.2-2.8 2.4-3.6 1.2.8 2.6 1.6 2.4 3.6z');
  },
  ruhobod(c, t) { t(DEVOR, 'M6.2 18.8v-7.4h11.6v7.4z'); t(GISHT, 'M7 11.4C6.8 7.4 9.6 5.8 12 4.6c2.4 1.2 5.2 2.8 5 6.8z'); t(TUN, 'M10 18.8v-3.2c0-1.4 1.1-1.9 2-2.6.9.7 2 1.2 2 2.6v3.2z'); },
  temur(c, t) { t(GISHT, 'M7 19.2v-3h10v3z'); t('#e0b45c', 'M8.4 16.2c-.4-3.4.6-6 2.2-6.8l-.5-1.1a2 2 0 1 1 3.8 0l-.5 1.1c1.6.8 2.6 3.4 2.2 6.8zM9.9 5.9l.5-1.7.8.8.8-1.4.8 1.4.8-.8.5 1.7z'); },
  chorsu(c, t) { t(DEVOR, 'M4 18.6v-5.2h16v5.2z'); t(GISHT, 'M7.4 13.4c-.4-4.2 2.2-6 4.6-7.4 2.4 1.4 5 3.2 4.6 7.4zM4 13.4c0-1.8.9-2.5 1.8-3.1.9.6 1.2 1.3 1.2 3.1zM17 13.4c0-1.8.3-2.5 1.2-3.1.9.6 1.8 1.3 1.8 3.1z'); t(TUN, 'M10 18.6v-2.4c0-1.2 1.1-1.7 2-2.3.9.6 2 1.1 2 2.3v2.4z'); },
};
const rasmlar = new Map();
function belgiRasmi(id, r) {                                                                 // r: radiusi, qurilma pikselida
  const k = id + ':' + r; if (rasmlar.has(k)) return rasmlar.get(k);
  const n = Math.ceil(r * 2 + 4), a = document.createElement('canvas'), c = a.getContext('2d'); a.width = a.height = n;
  c.translate(n / 2, n / 2); c.beginPath(); c.arc(0, 0, r, 0, AYLANA); c.fillStyle = TUN; c.fill(); c.lineWidth = Math.max(1.4, r * 0.1); c.strokeStyle = '#e8c06e'; c.stroke();
  c.scale(r / 13.2, r / 13.2); c.translate(-12, -11.9); if (BELGILAR[id]) BELGILAR[id](c, (rang, yol) => { c.fillStyle = rang; c.fill(new Path2D(yol)); });
  rasmlar.set(k, a); return a;
}
// Mashina: oq strelka, tepaga qaragan (24 × 26 katak, markazi 12; 14)
const STRELKA = 'M12 1.6L21.4 23.2 12 18.6 2.6 23.2z';

let jonli = null;                                                                            // ula() dan keyin: sinov va tekshiruv uchun
export const xarita = () => jonli;

export async function ula(oyin) {
  const poygada = () => oyin.rejim !== 'registon';      // Registonda erkin haydash: xaritada poyga yo'lagi va darvozalar yo'q
  const { mashina, poyga, yolak, shahar, hodisa } = oyin, K = XARITA.katta, KK = XARITA.kichik, KL = XARITA.klavish, vaqt = {};
  if (!shahar || !shahar.city || !shahar.sites) return null;
  oyin.sozlama.XARITA = XARITA;
  if (oyin.tanlash) console.warn('xarita: `tanlash` dan keyin ulandi: haydashda xarita ochiq turganda Esc mashinani qatorga qaytaradi. MODULLAR tartibini almashtiring');
  const olch = (nom, f) => { const t = performance.now(), r = f(); vaqt[nom] = +(performance.now() - t).toFixed(1); return r; };
  const Q = olch('shakllar', () => shakllar(shahar.city, shahar.sites, shahar.daraxtlar)), G = olch('graf', () => grafQur(shahar.city, (oyin.sozlama.YOLAK && oyin.sozlama.YOLAK.sinflar) || [0, 1, 2, 3, 4, 5]));
  const joylar = shahar.sites.labels.map(l => ({ ...l, orin: -1, w: 0, wi: 0 })).sort((a, b) => !!a.minor - !!b.minor);
  const yolakP = new Path2D(); yolak.nuqtalar.forEach((p, i) => i ? yolakP.lineTo(p[0], p[1]) : yolakP.moveTo(p[0], p[1])); yolakP.closePath();

  // ---------- sahifa ----------
  const uslub = document.createElement('style'); uslub.textContent = USLUB; document.head.appendChild(uslub);
  const el = document.createElement('div'); el.id = 'xarita'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Samarqand xaritasi');
  el.innerHTML = `<canvas></canvas><div class="shimol soya"><svg viewBox="0 0 22 24" fill="currentColor" aria-hidden="true"><path d="M11 0l9 22-9-5.4L2 22z"/></svg>Sh</div>
    <div class="yordam"><span><kbd>+</kbd><kbd>−</kbd> yaqin, uzoq</span><span><i></i>bosilgan joyga nishon</span><span class="poyga"><b></b>poyga yo'lagi</span></div><button type="button" tabindex="-1"><kbd>M</kbd> yopish</button>`;
  const ke = document.createElement('div'); ke.id = 'kichik-xarita';
  ke.innerHTML = `<div class="doira" role="button" aria-label="Shahar xaritasini ochish"><canvas></canvas><svg viewBox="0 0 24 26" aria-hidden="true"><path d="${STRELKA}" fill="${R.mashina}" stroke="${TUN}" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"/></svg></div><span class="masofa"></span><kbd>M</kbd>`;
  const parda = document.getElementById('yuklash'); for (const q of [ke, el]) document.body.insertBefore(q, parda);
  const kanvas = el.querySelector('canvas'), c = kanvas.getContext('2d', { alpha: false }), kKanvas = ke.querySelector('canvas'), kc = kKanvas.getContext('2d', { alpha: false }), masofaEl = ke.querySelector('.masofa');

  // ---------- holat ----------
  let W = 1, H = 1, d = 1, ochiq = false, iflos = true, oxirgi = 0, oxirgiHarakat = 0, kotar = null, puls = 0, klavishBilan = false, ustida = null, panel = [], escEski = false, ochildi = 0, tez = true, sekinlar = 0, chizildi = false, jimQildik = false;      // ustida: sichqoncha turgan joy belgisi; panel: ekrandagi yozuv va tugmalar (nomlar ularning tagiga kirmaydi)
  const v = { x: 0, y: 0, s: 1 }, q = { x: 0, y: 0, s: 1, langar: null };                      // v: hozirgi ko'rinish (markazi m, piksel/m), q: borayotgani; langar: g'ildirak tagidagi nuqta joyida turadi
  const asos = { c: document.createElement('canvas'), k: null, ms: 0, n: 0 }; asos.x = asos.c.getContext('2d', { alpha: false });
  let nishon = null, yolP = null, yolMasofa = 0, yolS = 0;
  const kv = { a: null, r: KK.radius[0], d: 0, x: NaN, y: NaN, belgi: '' }, kOlch = { n: 0, jami: 0, eng: 0 };

  const sigdir = () => Math.min(W * (1 - 2 * K.chet) / WIDTH, H * (1 - 2 * K.chet) / DEPTH);
  // Markaz qayergacha surilishi mumkin: xarita cheti oynadan 40 pikseldan ko'p qochmaydi. Butun shahar ko'ringanda (k = 0) xarita doim o'rtada
  const chek = p => {
    const k = clamp((p.s / sigdir() - 1) / 0.25, 0, 1), ox = (BOUNDS.minX + BOUNDS.maxX) / 2, oy = (BOUNDS.minY + BOUNDS.maxY) / 2, rx = (Math.abs(W / p.s - WIDTH) / 2 + 40 / p.s) * k, ry = (Math.abs(H / p.s - DEPTH) / 2 + 40 / p.s) * k;
    p.x = clamp(p.x, ox - rx, ox + rx); p.y = clamp(p.y, oy - ry, oy + ry); return p;
  };
  const ekranga = (x, y) => [W / 2 + (x - v.x) * v.s, H / 2 - (y - v.y) * v.s], yerga = (px, py) => [v.x + (px - W / 2) / v.s, v.y - (py - H / 2) / v.s];
  const kattalik = () => clamp(Math.min(W / 842, H / 720), 0.85, 1.35);                        // belgi va yozuv keng oynada kattaroq
  const harakat = () => { iflos = true; oxirgiHarakat = performance.now(); };

  // ---------- tagidagi rasm ----------
  function asosYangila() {
    const t = performance.now(), w = 2 * Math.ceil(W * d * K.zaxira / 2), h = 2 * Math.ceil(H * d * K.zaxira / 2), z = v.s * d;
    if (asos.c.width !== w || asos.c.height !== h) { asos.c.width = w; asos.c.height = h; }
    asos.k = { x0: v.x - w / 2 / z, y1: v.y + h / 2 / z, z, w, h }; asosChiz(asos.x, Q, asos.k, d, false); asos.ms = performance.now() - t; asos.n++; chizildi = true;
  }
  const qoplaydi = () => {                                                                   // oynada ko'ringan (va xaritaning ichidagi) joy asos rasmiga sig'adimi
    const k = asos.k, x0 = Math.max(v.x - W / 2 / v.s, BOUNDS.minX), x1 = Math.min(v.x + W / 2 / v.s, BOUNDS.maxX), y0 = Math.max(v.y - H / 2 / v.s, BOUNDS.minY), y1 = Math.min(v.y + H / 2 / v.s, BOUNDS.maxY);
    return x0 >= k.x0 - 1 && x1 <= k.x0 + k.w / k.z + 1 && y1 <= k.y1 + 1 && y0 >= k.y1 - k.h / k.z - 1;
  };

  // ---------- katta xarita: ustidagi qatlam ----------
  const xaritaga = () => c.setTransform(v.s * d, 0, 0, -v.s * d, (W / 2 - v.x * v.s) * d, (H / 2 + v.y * v.s) * d);
  const chiziq = (x, p, rang, en, z) => { x.strokeStyle = rang; x.lineWidth = en / z; x.stroke(p); };
  function pin(x, px, py, k) {                                                               // nishon: uchi (px, py) da
    x.save(); x.translate(px, py); x.scale(k, k); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-3, -7, -10, -11, -10, -19); x.arc(0, -19, 10, Math.PI, 0); x.bezierCurveTo(10, -11, 3, -7, 0, 0); x.closePath();
    x.lineWidth = 3.4; x.strokeStyle = '#fff'; x.lineJoin = 'round'; x.stroke(); x.fillStyle = R.nishon; x.fill(); x.beginPath(); x.arc(0, -19, 3.8, 0, AYLANA); x.fillStyle = '#fff'; x.fill(); x.restore();
  }
  function yozuv(matn, x, y, px, rang, qalin = 700) { c.font = `${qalin} ${px}px ${SHRIFT}`; c.lineJoin = 'round'; c.strokeStyle = R.hoshiya; c.lineWidth = Math.max(3.5, px * 0.28); c.strokeText(matn, x, y); c.fillStyle = rang; c.fillText(matn, x, y); }
  let nomlar = [];
  function joylarniChiz(ma) {
    const kt = kattalik(), r = Math.round(K.belgi * kt * d) / d, px = Math.round(K.yozuv * kt), pi = Math.round(px * 0.8), izoh = v.s >= K.izoh, band = [[ma[0] - 17, ma[1] - 17, ma[0] + 17, ma[1] + 17], ...panel];
    if (nishon) { const n = ekranga(nishon.x, nishon.y); band.push([n[0] - 32 * kt, n[1] - 56 * kt, n[0] + 32 * kt, n[1] - 32 * kt], [n[0] - 12 * kt, n[1] - 32 * kt, n[0] + 12 * kt, n[1] + 2]); }
    const tosiq = b => { let s = 0; for (const o of band) s += Math.max(0, Math.min(b[2], o[2]) - Math.max(b[0], o[0])) * Math.max(0, Math.min(b[3], o[3]) - Math.max(b[1], o[1])); return s; };
    nomlar = []; c.textBaseline = 'middle'; c.textAlign = 'left';
    const korin = [];
    for (const minor of [false, true]) for (const j of joylar) {
      if (!!j.minor !== minor) continue;
      const [x, y] = ekranga(j.x, j.y); if (x < -r || x > W + r || y < -r || y > H + r) continue; if (panel.some(o => x > o[0] && x < o[2] && y > o[1] && y < o[3])) continue;      // tugma yoki yozuv tagida qolgan belgi: nomi yarmi kesilib turmasin
      const b = [x - r - 1, y - r - 1, x + r + 1, y + r + 1]; if (minor && korin.some(o => Math.hypot(o.x - x, o.y - y) < 2 * r + 3)) continue;
      band.push(b); korin.push({ j, x, y });
    }
    // Nomning joylari: avval to'rt asosiysi (o'ng, chap, past, tepa), keyin shularning surilganlari. [x, y, matn tekislanishi]; t: tartib raqami. Belgi, mashina, tugma yoki oyna chetiga tegadigani tashlanadi
    const orinlar = o => {
      const { j, x, y, w, h } = o, g = r + 6, k = r * 0.8, u = [[x + g, y - h / 2, 'left'], [x - g - w, y - h / 2, 'right'], [x - w / 2, y + r + 3, 'center'], [x - w / 2, y - r - 3 - h, 'center'], [x - k, y + r + 3, 'left'], [x + k - w, y + r + 3, 'right'], [x - k, y - r - 3 - h, 'left'], [x + k - w, y - r - 3 - h, 'right'], [x + g, y, 'left'], [x + g, y - h, 'left'], [x - g - w, y, 'right'], [x - g - w, y - h, 'right']];
      return u.map((n, t) => { const b = [n[0] - 3, n[1] - 1, n[0] + w + 3, n[1] + h + 1], chet = b[0] < 4 || b[2] > W - 4 || b[1] < 4 || b[3] > H - 4; return { t, n, b, tegadi: tosiq(b) + (chet ? 4000 : 0), narx: (t === j.orin ? 0 : 1 + t) + 12 * korin.filter(q => q !== o && Math.hypot(q.x - clamp(q.x, n[0], n[0] + w), q.y - clamp(q.y, n[1], n[1] + h)) < r + 16 * kt).length }; });      // oldingi joyi eng arzoni: surganda nom sakrab yurmaydi. Begona belgiga yaqin (16 px) joy qimmat: nom o'shaniki bo'lib o'qilmasin
    };
    for (const o of korin) {
      const j = o.j; if (j.px !== px) { j.px = px; c.font = `700 ${px}px ${SHRIFT}`; j.w = c.measureText(j.name).width; c.font = `500 ${pi}px ${SHRIFT}`; j.wi = c.measureText(j.note || '').width; }
      o.izohli = (izoh || ustida === j.id) && j.note; o.w = o.izohli ? Math.max(j.w, j.wi) : j.w; o.h = px * 1.15 + (o.izohli ? pi * 1.25 : 0);
      o.hamma = orinlar(o); o.bosh = o.hamma.filter(q => !q.tegadi).sort((a, b) => a.narx - b.narx); o.yoqNarx = ustida === j.id ? 5000 : j.minor ? 60 : 400;
    }
    // Hamma nom birga joylanadi: hech biri boshqasiga tegmaydi, jami narxi eng kichigi olinadi. Joyi yo'g'ining nomi yozilmaydi (belgisi turadi, ustiga borilsa chiqadi)
    const yechim = { narx: Infinity, q: [] }, hozir = []; let qadam = 0;
    const qidirJoy = (i, narx) => {
      if (narx >= yechim.narx || ++qadam > 3000) return; if (i === korin.length) { yechim.narx = narx; yechim.q = hozir.slice(); return; }
      for (const q of korin[i].bosh) if (!hozir.some(p => p && p.b[0] < q.b[2] && p.b[2] > q.b[0] && p.b[1] < q.b[3] && p.b[3] > q.b[1])) { hozir.push(q); qidirJoy(i + 1, narx + q.narx); hozir.pop(); }
      hozir.push(null); qidirJoy(i + 1, narx + korin[i].yoqNarx); hozir.pop();
    };
    qidirJoy(0, 0);
    korin.forEach((o, i) => { o.q = yechim.q[i] || (ustida === o.j.id ? o.hamma.reduce((a, b) => b.tegadi < a.tegadi ? b : a) : null); });
    for (const o of korin) {
      const { j, x, y } = o, ol = belgiRasmi(j.id, r * d); c.drawImage(ol, x - ol.width / 2 / d, y - ol.height / 2 / d, ol.width / d, ol.height / d);
      if (!o.q) { j.orin = -1; nomlar.push({ id: j.id, x, y, nom: false }); continue; }
      const { izohli, w, h } = o, [n0, n1, ort] = o.q.n, n = [n0, n1], tx = ort === 'right' ? n0 + w : ort === 'center' ? n0 + w / 2 : n0; j.orin = o.q.t;
      c.textAlign = ort; yozuv(j.name, tx, n[1] + px * 0.58, px, R.yozuv); if (izohli) yozuv(j.note, tx, n[1] + px * 1.15 + pi * 0.6, pi, R.izoh, 500);
      nomlar.push({ id: j.id, x: Math.round(x), y: Math.round(y), nom: true, quti: [n[0], n[1], w, h].map(Math.round), ustma: Math.round(o.q.tegadi) });
    }
    c.textAlign = 'left';
  }
  function chiz() {
    const kt = kattalik(), r = v.s * d / asos.k.z, dx = (asos.k.x0 - v.x) * v.s * d + W * d / 2, dy = (v.y - asos.k.y1) * v.s * d + H * d / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = R.tashqi; c.fillRect(0, 0, kanvas.width, kanvas.height);
    if (Math.abs(r - 1) < 1e-4) c.drawImage(asos.c, Math.round(dx), Math.round(dy)); else { c.imageSmoothingQuality = 'medium'; c.drawImage(asos.c, dx, dy, asos.k.w * r, asos.k.h * r); }
    // poyga yo'lagi va nishonga yo'l
    xaritaga(); c.lineJoin = c.lineCap = 'round'; const en = Math.max(4.6 * kt, Math.min(9, 3.2 * v.s));
    if (poygada()) { chiziq(c, yolakP, R.yolakChet, en + 3, v.s); chiziq(c, yolakP, R.yolak, en, v.s); }
    if (yolP) { chiziq(c, yolP, R.nishonChet, en + 4.4, v.s); chiziq(c, yolP, R.nishonYol, en + 0.6, v.s); }
    c.setTransform(d, 0, 0, d, 0, 0);
    if (poygada()) yolak.nazorat.forEach((g, i) => {                                                        // darvozalar: moviy nuqta, start: sariq П (soat yonidagi belgining o'zi)
      const [x, y] = ekranga(g.x, g.y); if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return;
      if (i) { if (v.s < 0.3) return; c.beginPath(); c.arc(x, y, clamp(2.6 * v.s, 3.6, 8) * kt, 0, AYLANA); c.fillStyle = R.darvoza; c.fill(); c.lineWidth = 1.8; c.strokeStyle = TUN; c.stroke(); return; }
      const a = 7 * kt; c.lineJoin = 'miter'; c.lineCap = 'butt'; for (const [rang, e] of [[TUN, 7.5], [R.yolak, 3.6]]) { c.beginPath(); c.moveTo(x - a, y + a * 0.7); c.lineTo(x - a, y - a * 0.7); c.lineTo(x + a, y - a * 0.7); c.lineTo(x + a, y + a * 0.7); c.strokeStyle = rang; c.lineWidth = e; c.stroke(); }
    });
    const m = mashina.kor, ma = ekranga(m.x, m.y);
    joylarniChiz(ma);
    // mashina: oq strelka, ochilganda atrofida halqa bir necha marta yoyiladi
    if (puls > 0) { const t = 1 - puls % 1; c.beginPath(); c.arc(ma[0], ma[1], 12 + 34 * t, 0, AYLANA); c.strokeStyle = `rgba(255,255,255,${(0.85 * (1 - t)).toFixed(3)})`; c.lineWidth = 3; c.stroke(); }
    c.save(); c.translate(ma[0], ma[1]); c.rotate(Math.PI / 2 - m.yon); c.scale(1.12 * kt, 1.12 * kt); c.translate(-12, -14); const s = new Path2D(STRELKA); c.lineJoin = 'round'; c.strokeStyle = TUN; c.lineWidth = 5; c.stroke(s); c.fillStyle = R.mashina; c.fill(s); c.restore();
    if (nishon) {
      const [x, y] = ekranga(nishon.x, nishon.y), px = Math.round(K.yozuv * kt); pin(c, x, y, kt);
      if (yolMasofa) { const m = masofaMatn(yolMasofa); c.font = `700 ${px - 1}px ${SHRIFT}`; const w = c.measureText(m).width + 16 * kt, h = 23 * kt, ty = y - 44 * kt; c.beginPath(); c.roundRect(x - w / 2, ty - h / 2, w, h, h / 2); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = R.nishonToq; c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(m, x, ty + 0.5); }
    }
    // masshtab: chap pastda, "OpenStreetMap" yozuvining ustida
    const uz = [20, 50, 100, 200, 500, 1000].filter(u => u * v.s <= 150).pop() || 20, l = uz * v.s, sy = H - 42;
    c.lineCap = 'butt'; c.lineJoin = 'miter'; for (const [rang, e] of [[R.hoshiya, 6], [R.yozuv, 2.2]]) { c.beginPath(); c.moveTo(17, sy - 6); c.lineTo(17, sy); c.lineTo(17 + l, sy); c.lineTo(17 + l, sy - 6); c.strokeStyle = rang; c.lineWidth = e; c.stroke(); }
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; yozuv(uz >= 1000 ? uz / 1000 + ' km' : uz + ' m', 22, sy - 6, 14, R.yozuv, 600);
    if (klavishBilan) { const x = W / 2, y = H / 2; for (const [rang, e] of [[TUN, 5], ['#fff', 2]]) { c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x - 5, y); c.moveTo(x + 5, y); c.lineTo(x + 14, y); c.moveTo(x, y - 14); c.lineTo(x, y - 5); c.moveTo(x, y + 5); c.lineTo(x, y + 14); c.strokeStyle = rang; c.lineWidth = e; c.stroke(); } }
  }

  // ---------- katta xarita: harakat ----------
  const ushlangan = new Set();                                                                // barmoq ostida turgan klavishlar: xarita yopilganda haydash klavishi hali bosiq bo'lsa, o'yinga qaytariladi
  const bosiq = new Set(), birga = (nom, kod) => KL[nom].includes(kod), bosiqmi = nom => KL[nom].some(k => bosiq.has(k));
  function surish(dt) {
    const o = (bosiqmi('ong') ? 1 : 0) - (bosiqmi('chap') ? 1 : 0), t = (bosiqmi('tepa') ? 1 : 0) - (bosiqmi('past') ? 1 : 0), y = (bosiqmi('yaqin') ? 1 : 0) - (bosiqmi('uzoq') ? 1 : 0);
    if (o || t) { q.langar = null; q.x += o * K.surish * dt / v.s; q.y += t * K.surish * dt / v.s; klavishBilan = true; harakat(); }
    if (y) { q.langar = null; q.s = clamp(q.s * Math.exp(y * K.kattalash * dt), sigdir(), K.engYaqin); klavishBilan = true; harakat(); }
    if (o || t || y) chek(q);
  }
  function yangila(dt) {
    if (kotar) {                                                                             // ochilish: mashina ustidan butun shaharga ko'tarilish
      kotar.t = Math.min(1, kotar.t + dt / K.kotarilish); const e = 1 - (1 - kotar.t) ** 3; v.s = Math.exp(lerp(Math.log(kotar.s0), Math.log(q.s), e));
      const ox = W / 2 + (kotar.x - q.x) * q.s, oy = H / 2 - (kotar.y - q.y) * q.s; v.x = kotar.x - lerp(0, ox - W / 2, e) / v.s; v.y = kotar.y + lerp(0, oy - H / 2, e) / v.s;
      if (kotar.t >= 1) { kotar = null; Object.assign(v, { x: q.x, y: q.y, s: q.s }); } iflos = true;
      if ((tez || !kotar) && Math.abs(v.s * d / asos.k.z - 1) > 1e-4) asosYangila();
    } else {
      surish(dt);
      const ds = Math.log(q.s / v.s), k = 1 - Math.exp(-dt * K.tezlik);
      if (Math.abs(ds) > 1e-4) { v.s = Math.abs(ds) < 4e-3 ? q.s : v.s * Math.exp(ds * k); harakat(); }
      if (q.langar) { const l = q.langar; v.x = l.x - (l.px - W / 2) / v.s; v.y = l.y + (l.py - H / 2) / v.s; chek(v); q.x = v.x; q.y = v.y; if (v.s === q.s) q.langar = null; }
      else { const dx = q.x - v.x, dy = q.y - v.y; if (Math.hypot(dx, dy) * v.s > 0.05) { if (Math.hypot(dx, dy) * v.s < 0.4) { v.x = q.x; v.y = q.y; } else { v.x += dx * k; v.y += dy * k; } harakat(); } }
      const eski = Math.abs(v.s * d / asos.k.z - 1) > 1e-4;
      if (!qoplaydi() || eski && (tez || performance.now() - oxirgiHarakat > K.kutish)) { asosYangila(); iflos = true; }
    }
    if (puls > 0) { puls = Math.max(0, puls - dt * 0.9); iflos = true; }
  }
  function halqa(now) {
    if (!ochiq) return; if (!oyin.sahnaYopiq && performance.now() - ochildi > 220) oyin.sahnaYopiq = true;      // xarita 3D sahnani to'liq yopdi: main.js shu bayroqqa qarab uni chizmasligi mumkin
    if (chizildi) { chizildi = false; if (now - oxirgi > K.sekin && ++sekinlar > 3) tez = false; }
    requestAnimationFrame(halqa); const dt = Math.min(0.05, Math.max(0, (now - oxirgi) / 1000)); oxirgi = now;
    yangila(dt); if (iflos) { iflos = false; chiz(); }
  }
  function olcham() {
    W = window.innerWidth; H = window.innerHeight; d = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(W * d), h = Math.round(H * d); if (kanvas.width !== w || kanvas.height !== h) { kanvas.width = w; kanvas.height = h; }
    const D = Math.round(clamp(Math.min(W * KK.ulush[0], H * KK.ulush[1]), KK.diametr[0], KK.diametr[1])); ke.style.setProperty('--d', D + 'px'); kv.d = Math.round((D - 6) * d); kv.x = NaN; panel = [...el.querySelectorAll('.shimol, .yordam, button'), document.getElementById('manba')].filter(Boolean).map(q => { const b = q.getBoundingClientRect(); return [b.left - 4, b.top - 4, b.right + 4, b.bottom + 4]; }); panel.push([8, H - 74, 190, H - 30]); if (kKanvas.width !== kv.d) kKanvas.width = kKanvas.height = kv.d;
  }
  // Kod bilan ko'rsatish: { x, y, s } (m, piksel/m); berilmagani o'zgarmaydi
  function korsat(p, birdan) { q.langar = null; if (p.s) q.s = clamp(p.s, sigdir(), K.engYaqin); if (p.x !== undefined) { q.x = p.x; q.y = p.y; } chek(q); kotar = null; if (birdan) { Object.assign(v, { x: q.x, y: q.y, s: q.s }); asosYangila(); } harakat(); }

  // ---------- ochish va yopish ----------
  const pauza = v => { if (typeof oyin.pauza === 'function') oyin.pauza(v); else if (window.__oyin && window.__oyin.toxtat) window.__oyin.toxtat(v); };
  // Pauzada motor bir xil g'uvillab turmasin. O'yinchining o'zi jim qilib qo'ygan bo'lsa, tegilmaydi
  const ovoz = bor => { const T = oyin.tovush; if (!T || !T.soqov || !T.holat) return; if (bor) { if (jimQildik) T.soqov(false); jimQildik = false; } else if (!T.holat().soqov) { T.soqov(true); jimQildik = true; } };
  const tayyormi = () => { const p = document.getElementById('yuklash'); return !p || p.classList.contains('tayyor'); };
  function och() {
    if (ochiq || !tayyormi()) return false;
    ochiq = true; ochildi = performance.now(); escEski = !!oyin.escBand; oyin.escBand = true; tez = true; sekinlar = 0; pauza(true); ovoz(false); olcham(); bosiq.clear(); klavishBilan = false; ustida = null; q.langar = null; q.s = sigdir(); q.x = q.y = 0; chek(q); Object.assign(v, { x: q.x, y: q.y, s: q.s }); asosYangila();
    const m = mashina.kor, tinch = window.matchMedia('(prefers-reduced-motion: reduce)').matches; kotar = tinch ? null : { t: 0, x: m.x, y: m.y, s0: Math.min(K.engYaqin, q.s * 3.4) }; puls = tinch ? 0 : 3; if (nishon) yolYangila();
    if (kotar) yangila(0); iflos = false; chiz(); el.classList.add('ochiq'); document.body.classList.add('xarita-ochiq'); hodisa.chiq('xarita', { ochiq: true }); oxirgi = performance.now(); requestAnimationFrame(halqa); return true;
  }
  function yop() {
    if (!ochiq) return false;
    ochiq = false; bosiq.clear(); barmoq.clear(); el.classList.remove('ochiq', 'surilyapti'); document.body.classList.remove('xarita-ochiq'); kv.x = NaN; oyin.escBand = escEski; oyin.sahnaYopiq = false; asos.c.width = asos.c.height = 1; asos.k = null; pauza(false); ovoz(true); hodisa.chiq('xarita', { ochiq: false });
    // Pauza boshqaruvga hamma klavishni unuttiradi, Windows esa faqat oxirgi bosilganini takrorlaydi: gaz bosiq turgan bo'lsa, o'zimiz eslatamiz
    const Y = oyin.sozlama.KLAVISH || {}; for (const k of ushlangan) if (['gaz', 'tormoz', 'chap', 'ong', 'stsepleniye'].some(n => (Y[n] || []).includes(k))) window.dispatchEvent(new KeyboardEvent('keydown', { code: k, bubbles: true }));
    return true;
  }

  // ---------- nishon va yo'l ----------
  function yolYangila() {
    yolS = 0; if (!nishon) { yolP = null; yolMasofa = 0; masofaEl.textContent = ''; return; }
    const y = G.yol(mashina.kor.x, mashina.kor.y); if (!y) return;
    yolP = new Path2D(); y.nuqtalar.forEach((p, i) => i ? yolP.lineTo(p[0], p[1]) : yolP.moveTo(p[0], p[1])); yolMasofa = y.masofa; const t = masofaMatn(y.masofa); if (masofaEl.textContent !== t) masofaEl.textContent = t; kv.x = NaN; iflos = true;
  }
  function nishonQoy(x, y) {
    const t = performance.now(), n = G.engYaqin(x, y); if (!n) return null;
    nishon = { x: n.x, y: n.y }; G.maydon(n); yolYangila(); vaqt.yol = +(performance.now() - t).toFixed(1); hodisa.chiq('nishon', { x: n.x, y: n.y, masofa: yolMasofa }); return { x: n.x, y: n.y, surildi: n.d, masofa: yolMasofa };
  }
  function nishonOch(yetdi = false) { if (!nishon) return false; nishon = null; yolYangila(); kv.x = NaN; iflos = true; hodisa.chiq('nishon', { yoq: true, yetdi }); return true; }
  const nishondami = (px, py) => { if (!nishon) return false; const [x, y] = ekranga(nishon.x, nishon.y), k = kattalik(); return Math.abs(px - x) < 14 * k && py > y - 33 * k && py < y + 7 || Math.abs(px - x) < 32 * k && py > y - 57 * k && py < y - 32 * k; };
  // Ekrandagi nuqta bosildi: nishonning o'zi bo'lsa o'chadi, aks holda eng yaqin ko'chaga qo'yiladi
  function bosildi(px, py) {
    if (nishondami(px, py)) nishonOch(); else nishonQoy(...yerga(px, py));
  }

  // ---------- sichqoncha va barmoq ----------
  const barmoq = new Map(); let yurdi = 0, orasi = 0;
  // Sichqoncha joy belgisi ustida: izohi ko'rinadi; nishon ustida ham kursor o'zgaradi (bosilsa o'chadi)
  function qidir(p) { const r = K.belgi * kattalik() + 3, j = nomlar.find(n => Math.hypot(n.x - p[0], n.y - p[1]) < r), id = j ? j.id : null; kanvas.style.cursor = id || nishondami(p[0], p[1]) ? 'pointer' : ''; if (id !== ustida) { ustida = id; iflos = true; } }
  const joyi = e => { const b = kanvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  kanvas.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); try { kanvas.setPointerCapture(e.pointerId); } catch (x) { /* sun'iy hodisa */ } if (!barmoq.size) yurdi = 0; barmoq.set(e.pointerId, joyi(e)); orasi = 0; klavishBilan = false; });
  kanvas.addEventListener('pointermove', e => {
    const o = barmoq.get(e.pointerId); if (!o) { qidir(joyi(e)); return; } const p = joyi(e), dx = p[0] - o[0], dy = p[1] - o[1]; barmoq.set(e.pointerId, p); yurdi += Math.hypot(dx, dy);
    if (yurdi < 5) return; if (kotar) korsat({}, false); el.classList.add('surilyapti'); q.langar = null;
    if (barmoq.size === 2) { const [a, b] = [...barmoq.values()], r = Math.hypot(a[0] - b[0], a[1] - b[1]), ox = (a[0] + b[0]) / 2, oy = (a[1] + b[1]) / 2; if (orasi) { const m = yerga(ox, oy); v.s = q.s = clamp(v.s * r / orasi, sigdir(), K.engYaqin); v.x = m[0] - (ox - W / 2) / v.s; v.y = m[1] + (oy - H / 2) / v.s; } orasi = r; }
    v.x -= dx / v.s / barmoq.size; v.y += dy / v.s / barmoq.size; chek(v); q.x = v.x; q.y = v.y; q.s = v.s; harakat();
  });
  const qoyib = e => { if (!barmoq.has(e.pointerId)) return; const p = barmoq.get(e.pointerId); barmoq.delete(e.pointerId); orasi = 0; if (barmoq.size) return; el.classList.remove('surilyapti'); if (e.type === 'pointerup' && yurdi < 5) { bosildi(p[0], p[1]); harakat(); } };
  kanvas.addEventListener('pointerup', qoyib); kanvas.addEventListener('pointercancel', qoyib);
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('wheel', e => {
    e.preventDefault(); if (!ochiq) return; if (kotar) korsat({}, false); const [px, py] = joyi(e), [x, y] = yerga(px, py), dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    q.s = clamp(q.s * Math.exp(-clamp(dy, -400, 400) * K.gildirak), sigdir(), K.engYaqin); q.langar = { px, py, x, y }; klavishBilan = false; harakat();
  }, { passive: false });
  el.querySelector('button').addEventListener('click', yop);
  ke.querySelector('.doira').addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); och(); });

  // ---------- klaviatura: xarita ochiq paytda hech bir klavish mashinaga ham, tanlash sahnasiga ham yetmaydi (qo'yib yuborilgani yetadi: gaz tiqilib qolmaydi) ----------
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; ushlangan.add(e.code);
    const k = e.code, och1 = birga('och', k);
    if (!ochiq) { if (och1 && !e.repeat && och()) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
    if (/^F\d+$/.test(k)) return;                                                            // F5, F11, F12 brauzerniki
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;                  // ochishdan oldin bosib turilgan gaz xaritani surib yubormaydi
    if (och1 || birga('yop', k)) { yop(); return; }
    if (kotar) korsat({}, false);
    if (birga('mashinaga', k)) { korsat({ x: mashina.kor.x, y: mashina.kor.y, s: Math.max(v.s, 1.3) }); puls = 3; klavishBilan = false; }
    else if (birga('nishon', k)) {
      // Nishon ko'chaga yopishgani uchun o'rtadagi nishonchadan chetroqda turishi mumkin: shu joyning nishoni allaqachon bor bo'lsa, ikkinchi bosish uni o'chiradi
      const n = nishon && G.engYaqin(...yerga(W / 2, H / 2));
      if (n && Math.hypot(n.x - nishon.x, n.y - nishon.y) < 1) nishonOch(); else bosildi(W / 2, H / 2);
      klavishBilan = true; iflos = true;
    }
    else bosiq.add(k);
  }, true);
  window.addEventListener('keyup', e => { bosiq.delete(e.code); ushlangan.delete(e.code); }, true);
  window.addEventListener('blur', e => { bosiq.clear(); if (e.isTrusted) ushlangan.clear(); });      // pauza ham blur yuboradi (isTrusted emas): u klavishni qo'yib yubormaydi
  window.addEventListener('resize', () => { const toliq = v.s <= sigdir() * 1.001; olcham(); if (!ochiq) return; kotar = null; q.langar = null; q.s = toliq ? sigdir() : clamp(q.s, sigdir(), K.engYaqin); chek(q); Object.assign(v, { x: q.x, y: q.y, s: q.s }); asosYangila(); iflos = true; });

  // ---------- kichik xarita ----------
  const P = KK.aniqlik, butun = document.createElement('canvas'), bx = butun.getContext('2d', { alpha: false }); butun.width = Math.round(WIDTH * P); butun.height = Math.round(DEPTH * P);
  const butunChiz = () => { asosChiz(bx, Q, { x0: BOUNDS.minX, y1: BOUNDS.maxY, z: P, w: butun.width, h: butun.height }, 1, true); };      // poyga yo'lagi rasmda emas, har kadrda ustidan chiziladi: Registonda u yo'q
  olch('kichikRasm', butunChiz);
  // Videoxotira tortib olinsa kanvas bo'shab qoladi: qaytganda qayta chiziladi
  butun.addEventListener('contextrestored', () => { butunChiz(); kv.x = NaN; }); asos.c.addEventListener('contextrestored', () => { if (ochiq && asos.k) { asosYangila(); iflos = true; } });
  function kichikChiz(dt) {
    const m = mashina.kor, D = kv.d, o = D / 2, r1 = lerp(KK.radius[0], KK.radius[1], clamp(Math.abs(mashina.h.tezlik) / KK.toliqTezlik, 0, 1));
    if (kv.a === null) kv.a = m.yon; const da = yarimAylana(m.yon - kv.a), dr = r1 - kv.r, keyingi = poyga.p && poygada() ? poyga.p.keyingi : -1;
    if (m.x === kv.x && m.y === kv.y && Math.abs(da) < 1e-4 && Math.abs(dr) < 0.05 && kv.belgi === keyingi) return false;      // hech narsa o'zgarmagan
    kv.a = yarimAylana(kv.a + (Math.abs(da) > 1.6 ? da : da * (1 - Math.exp(-dt * KK.burilish)))); kv.r += dr * (1 - Math.exp(-dt * KK.uzoqlash)); kv.x = m.x; kv.y = m.y; kv.belgi = keyingi;
    const z = o / kv.r, a = kv.a - Math.PI / 2, co = Math.cos(a), si = Math.sin(a), u = z / P, n = kv.r * P * 1.03, sx = (m.x - BOUNDS.minX) * P, sy = (BOUNDS.maxY - m.y) * P;
    kc.setTransform(1, 0, 0, 1, 0, 0); kc.fillStyle = R.tashqi; kc.fillRect(0, 0, D, D);
    kc.setTransform(co * u, si * u, -si * u, co * u, o, o); kc.drawImage(butun, sx - n, sy - n, 2 * n, 2 * n, -n, -n, 2 * n, 2 * n);
    if (poygada()) { kc.setTransform(co * z, si * z, si * z, -co * z, o - co * z * m.x - si * z * m.y, o - si * z * m.x + co * z * m.y); kc.lineJoin = kc.lineCap = 'round'; chiziq(kc, yolakP, R.yolakChet, 13 * z, z); chiziq(kc, yolakP, R.yolak, 8.5 * z, z); }
    if (yolP) { kc.setTransform(co * z, si * z, si * z, -co * z, o - co * z * m.x - si * z * m.y, o - si * z * m.x + co * z * m.y); kc.lineJoin = kc.lineCap = 'round'; chiziq(kc, yolP, R.nishonChet, 8 * d, z); chiziq(kc, yolP, R.nishonYol, 5 * d, z); }
    kc.setTransform(1, 0, 0, 1, 0, 0);
    const joy = (x, y) => { const e = (x - m.x) * z, f = (y - m.y) * z; return [o + co * e + si * f, o + si * e - co * f]; }, chet = o - 9 * d;
    for (const j of joylar) { const p = joy(j.x, j.y); if (Math.hypot(p[0] - o, p[1] - o) > o + 12 * d) continue; const b = belgiRasmi(j.id, Math.round(11 * d)); kc.drawImage(b, p[0] - b.width / 2, p[1] - b.height / 2); }
    if (keyingi >= 0 && yolak.nazorat[keyingi]) { const g = yolak.nazorat[keyingi], p = joy(g.x, g.y); kc.beginPath(); kc.arc(p[0], p[1], 5 * d, 0, AYLANA); kc.fillStyle = keyingi ? R.darvoza : R.yolak; kc.fill(); kc.lineWidth = 2 * d; kc.strokeStyle = TUN; kc.stroke(); }
    { const l = o - 11 * d, x = o + si * l, y = o - co * l; kc.font = `700 ${Math.round(11 * d)}px ${SHRIFT}`; kc.textAlign = 'center'; kc.textBaseline = 'middle'; kc.beginPath(); kc.arc(x, y, 9.5 * d, 0, AYLANA); kc.fillStyle = TUN; kc.fill(); kc.fillStyle = R.yozuv; kc.fillText('Sh', x, y + 0.5 * d); }
    if (nishon) {
      const p = joy(nishon.x, nishon.y), l = Math.hypot(p[0] - o, p[1] - o);
      if (l <= chet - 6 * d) pin(kc, p[0], p[1], 0.72 * d);
      else { kc.save(); kc.translate(o + (p[0] - o) / l * chet, o + (p[1] - o) / l * chet); kc.rotate(Math.atan2(p[1] - o, p[0] - o)); kc.scale(d, d); kc.beginPath(); kc.moveTo(8, 0); kc.lineTo(-6, -8.5); kc.lineTo(-2.5, 0); kc.lineTo(-6, 8.5); kc.closePath(); kc.lineJoin = 'round'; kc.lineWidth = 4; kc.strokeStyle = '#fff'; kc.stroke(); kc.fillStyle = R.nishon; kc.fill(); kc.restore(); }
    }
    return true;
  }
  function kadr(dt) {
    const t = performance.now(), m = mashina.kor;
    if (nishon && !ochiq) { if (Math.hypot(m.x - nishon.x, m.y - nishon.y) < XARITA.nishon.yetdi) nishonOch(true); else if ((yolS += dt) > XARITA.nishon.yangila) yolYangila(); }
    if (ochiq || document.body.classList.contains('tanlash')) return;
    if (kichikChiz(dt)) { const ms = performance.now() - t; kOlch.n++; kOlch.jami += ms; if (ms > kOlch.eng) kOlch.eng = ms; }
  }

  olcham();
  jonli = {
    och, yop, korsat, nishonQoy, nishonOch, kichikChiz, G, Q, XARITA, ekranga, yerga, kadr,
    holat: () => ({ nusxa: NUSXA, ochiq, korinish: { x: +v.x.toFixed(1), y: +v.y.toFixed(1), s: +v.s.toFixed(4) }, sigdir: +sigdir().toFixed(4), nishon: nishon && { x: +nishon.x.toFixed(1), y: +nishon.y.toFixed(1) }, yolMasofa: Math.round(yolMasofa), nomlar, vaqt: { ...vaqt, asos: +asos.ms.toFixed(1), asosSoni: asos.n }, graf: G.son,
      kichik: { diametr: kv.d, radius: +kv.r.toFixed(1), burchak: kv.a, kadr: kOlch.n, ortachaMs: kOlch.n ? +(kOlch.jami / kOlch.n).toFixed(4) : null, engMs: +kOlch.eng.toFixed(2) } }),
    olchovTikla() { kOlch.n = kOlch.jami = kOlch.eng = 0; },
  };
  oyin.xarita = jonli;
  return { kadr };
}
