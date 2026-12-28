// Bino poydevori qiyalikda. Asl kod (city.js, sifat3/bino.js) binoni burchaklari balandligi farqining 25 % iga qo'yadi: deyarli tekis maketga yetardi, haqiqiy qiyalikda esa
// yuqori tomondagi eshik va derazalar yerga ko'miladi (o'lchangan: 7746 uydan 2217 tasi 0,6 m dan ko'p). Haqiqiy uy qiyalikning yuqori tomoniga tekislab quriladi, pastki tomonida poydevor ko'rinadi.
// Ikkala kod ham heightAt ni bir xil tartibda so'raydi: binoma-bino, burchakma-burchak. Shu paytda heightAt o'rniga pastdagi funksiya turadi va asl formuladan kerakli balandlik chiqadigan javob beradi.
import { inBounds } from '../util.js';
import { yerBilan } from './terrain.js';
import { balandlik, birdan } from './relyef.js';

export const POYDEVOR = { ulush: 0.85, engKom: 0.45, bino: 0, engFarq: 0 };      // ulush: 0 eng past, 1 eng baland burchak; engKom (m): katta binoning yuqori tomoni ham shundan ko'p ko'milmaydi
let kim = null, R = [];

// [{ pts, past: eng past yer, tag: poydevor }]; asl kod o'tkazib yuboradigan binolar bu yerda ham yo'q. Bo'lib hisoblanadi (relyef.js, bolib): paintGround.bol uni oldindan tayyorlab qo'yadi.
export function royxat(city, sites) { if (kim !== city) birdan(royxatBolib(city, sites)); return R; }
export function* royxatBolib(city, sites) {
  const R1 = []; let eng = 0, soni = 0;
  for (const { cx, cy, pts } of city.buildings) {
    if ((++soni & 31) === 0) yield;
    if (!inBounds(cx, cy, 3) || sites.zoneHit(cx, cy) || pts.some(p => !inBounds(p[0], p[1], 0.5))) continue;
    let past = Infinity, bal = -Infinity;                               // devor bo'ylab har 2 m da: burchaklar orasidagi chuqur ham hisobga kiradi
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], c = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2));
      for (let k = 0; k < n; k++) { const h = balandlik(a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n); if (h < past) past = h; if (h > bal) bal = h; }
    }
    R1.push({ pts, past, tag: Math.max(past + (bal - past) * POYDEVOR.ulush, bal - POYDEVOR.engKom) }); eng = Math.max(eng, bal - past);
  }
  kim = city; R = R1; POYDEVOR.bino = R.length; POYDEVOR.engFarq = eng;
}

export function poydevorda(city, sites, f) {
  const r = royxat(city, sites); let k = 0, i = 0;
  return yerBilan((x, y) => {
    if (k < r.length) {
      const q = r[k], p = q.pts[i];
      if (p[0] === x && p[1] === y) { const h = i === 0 ? q.past : i === 1 ? q.past + 4 * (q.tag - q.past) : q.tag; if (++i === q.pts.length) { i = 0; k++; } return h; }      // asl: past + (baland - past) * 0,25
    }
    return balandlik(x, y);
  }, f);
}
