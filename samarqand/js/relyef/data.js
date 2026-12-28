// js/data.js ning o'rinbosari: yo'lning eni va holati samarqand/data/yol-holati.json dan (OpenStreetMap belgilari). Asl fayl va uning roadWidth natijasi o'zgarmaydi.
// loadCity: har yo'lga r.nomer (city.json dagi tartibi) va r.width = yangi eni; city.holat[n] = [turi, pog'ona]; city.nom(n) = ko'cha nomi yoki ''.
// Eni TAXMIN: o'lchanmagan, tasma soni va toifadan chiqarilgan. Sahifa manzilida &eni=0: eski eni (solishtirish uchun).
import * as ASL from '../data.js?asl=1';
export * from '../data.js?asl=1';

export const HOLAT = { bor: false, eniYangi: false, litsenziya: '' };
const J = await fetch(new URL('./yol-holati.json', import.meta.url), { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(x => { console.warn('yol-holati.json yuklanmadi, eski en va qoplama qoladi:', x.message || x); return null; });
const eskiEni = typeof location !== 'undefined' && new URLSearchParams(location.search).get('eni') === '0';

// Yo'l o'qini surish: xaritada yo'l chizig'i bilan uy konturi alohida chizilgan, ba'zi joyda uyning burchagi yo'lning ichiga 0,5-1,8 m kirib qolgan. Shu joylarda yo'l bo'sh tomonga
// silliq suriladi (rekonstruksiya; uylar joyida qoladi). Siljish yo'lga emas, NUQTAga bog'liq: chorrahada uchrashgan hamma yo'l birga suriladi va ulanib turadi.
// [a, b]: siljish to'liq bo'lgan bo'lak; [da, db]: a va b dagi siljish (m); R: undan nari shuncha metrda nolga tushadi. Hozircha faqat Kulolon halqasi.
export const SURISH = [
  { a: [-381, -453.4], b: [-386, -455.3], da: [0.25, -0.66], db: [0.25, -0.66], R: 14 },                 // M. Umarov va Q. Yulduz burchagi
  { a: [-411, -474.2], b: [-419.5, -482.7], da: [-0.54, 0.53], db: [-0.34, 0.33], R: 14 },               // Q. Yulduz
  { a: [-519.2, -651.6], b: [-514, -662.9], da: [-1.10, -0.51], db: [-1.29, -0.60], R: 16 },             // Oqsaroy, birinchi uy
  { a: [-515.2, -699.8], b: [-516.4, -703.5], da: [-1.06, 0.33], db: [-1.06, 0.33], R: 16 },             // Oqsaroy, ikkinchi uy
  { a: [-514.8, -722.9], b: [-510.4, -724.2], da: [-0.18, -0.62], db: [-0.18, -0.62], R: 12 },           // Oqsaroy, ikki uy orasi 5,05 m
  { a: [-332, -381.3], b: [-330.4, -380.1], da: [0.48, -0.58], db: [0.48, -0.58], R: 15 },               // Umarov
  { a: [-231, -290.3], b: [-229.4, -288.7], da: [1.26, -1.23], db: [1.26, -1.23], R: 22 },               // Umarov, to'rt qavatli uyning burchagi
  { a: [-141.2, -215.8], b: [-141.8, -177], da: [-0.35, 0], db: [-1.25, 0], R: 14 },                     // Labi G'or
];
const ENI = { 291: 5 };                                                  // yo'l raqami -> eni (m): ikki uy orasidagi bo'shliqdan keng bo'lmasin
export const SURILDI = { yol: 0, nuqta: 0, eng: 0 };

function surish(roads) {
  const QUTI = SURISH.map(q => ({ ...q, x0: Math.min(q.a[0], q.b[0]) - q.R, x1: Math.max(q.a[0], q.b[0]) + q.R, y0: Math.min(q.a[1], q.b[1]) - q.R, y1: Math.max(q.a[1], q.b[1]) + q.R }));      // uzoqdagi nuqta tez tashlab ketiladi (natijasi bir xil)
  const siljish = (x, y) => {
    let sx = 0, sy = 0;
    for (const q of QUTI) {
      if (x < q.x0 || x > q.x1 || y < q.y0 || y > q.y1) continue;
      const ex = q.b[0] - q.a[0], ey = q.b[1] - q.a[1], t = Math.max(0, Math.min(1, ((x - q.a[0]) * ex + (y - q.a[1]) * ey) / (ex * ex + ey * ey))), d = Math.hypot(q.a[0] + ex * t - x, q.a[1] + ey * t - y); if (d >= q.R) continue;
      const w = (1 + Math.cos(Math.PI * d / q.R)) / 2; sx += (q.da[0] + (q.db[0] - q.da[0]) * t) * w; sy += (q.da[1] + (q.db[1] - q.da[1]) * t) * w;
    }
    return [sx, sy];
  };
  for (const r of roads) {
    const p = r.pts, yangi = []; let bor = false;
    for (let i = 0; i < p.length; i++) {
      const [sx, sy] = siljish(p[i][0], p[i][1]); yangi.push(sx || sy ? [p[i][0] + sx, p[i][1] + sy] : p[i]); if (sx || sy) { bor = true; SURILDI.nuqta++; SURILDI.eng = Math.max(SURILDI.eng, Math.hypot(sx, sy)); }
      if (i + 1 === p.length) break;
      const L = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), n = Math.ceil(L / 3);          // uzun to'g'ri bo'lakka oraliq nuqta: faqat siljiydigan joyida
      for (let k = 1; k < n; k++) { const x = p[i][0] + (p[i + 1][0] - p[i][0]) * k / n, y = p[i][1] + (p[i + 1][1] - p[i][1]) * k / n, [ox, oy] = siljish(x, y); if (ox || oy) { bor = true; yangi.push([x + ox, y + oy]); SURILDI.nuqta++; SURILDI.eng = Math.max(SURILDI.eng, Math.hypot(ox, oy)); } }
    }
    if (bor) { r.pts = yangi; SURILDI.yol++; }
  }
}

// Xaritada ikki marta chizilgan bino (konturi bir xil): ikkovi ustma-ust chizilib, devori miltillardi. Ma'lumoti (qavati yoki balandligi) yo'g'i chizilmaydi. Ro'yxatdan olinmaydi: boshqa
// uylarning tasodifiy rangi va balandligi tartib raqamiga bog'liq. Markazi maketdan tashqariga qo'yiladi, bino chizadigan hamma kod shunday binoni o'tkazib yuboradi. To'qnashuv konturi qoladi.
export const TAKROR = { bino: 0 };
function takrorsiz(B) {
  const kat = new Map(), malum = b => (b.h > 0 ? 2 : 0) + (b.lv > 0 ? 1 : 0);
  for (const b of B) { const k = b.pts.length + '|' + Math.round(b.area) + '|' + Math.round(b.cx) + '|' + Math.round(b.cy), e = kat.get(k); if (!e) { kat.set(k, b); continue; } const ortiq = malum(b) > malum(e) ? e : b; if (ortiq === e) kat.set(k, b); ortiq.cx = ortiq.cy = 1e6; TAKROR.bino++; }
}

export async function loadCity(url) {
  const city = await ASL.loadCity(url); city.roads.forEach((r, n) => { r.nomer = n; }); takrorsiz(city.buildings);
  if (!J) return city;
  if (!eskiEni) surish(city.roads);
  if (J.v !== 1 || J.yol.length !== city.roads.length) { console.warn(`yol-holati.json shu shaharga mos emas: ${J.yol.length} yo'l, city.json da ${city.roads.length}`); return city; }
  city.holat = J.yol.map(q => [J.turlar[q[0]], q[1]]); city.nom = n => J.nomlar[J.yol[n][4]] || '';
  if (!eskiEni) city.roads.forEach((r, n) => { r.width = ENI[n] || J.yol[n][2]; });
  Object.assign(HOLAT, { bor: true, eniYangi: !eskiEni, litsenziya: J.litsenziya });
  return city;
}
export const roadWidth = r => r.width || ASL.roadWidth(r);
