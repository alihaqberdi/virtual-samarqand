// js/sifat3/bino.js ning relyefli o'rinbosari: do'kon, darvoza va quvurlar binoning haqiqiy poydevoriga qarab turadi (poydevor.js), tagi esa o'z oldidagi yerga tushadi (nusxa.js).
import * as ASL from '../sifat3/bino.js?asl=1';
import { poydevorda } from './poydevor.js';

export const binolar = (city, sites) => poydevorda(city, sites, () => ASL.binolar(city, sites));
// Maktab, shifoxona, mehmonxona va idoraga (OSM turi, kodda t = 2) asl kod ko'chaga qaragan tomonida do'kon oynasi va soyabon qo'yadi: xaritada bunday do'kon yo'q, shuning uchun qo'yilmaydi.
// Buning uchun shu binolar asl kodga "do'kon binosi" (t = 3: vitrina qo'yilmaydigan tur) bo'lib beriladi, balandligi esa avvalgisi bo'lib qoladi.
export const BELGISIZ = { bino: 0 };
export function binoQur(q) {
  const H = new Map(binolar(q.city, q.sites).map(p => [p.b, p.H])), buildings = q.city.buildings.map(b => { if (b.t !== 2 || !H.has(b)) return b; BELGISIZ.bino++; return { ...b, t: 3, h: H.get(b) }; });
  return poydevorda(q.city, q.sites, () => ASL.binoQur({ ...q, city: { ...q.city, buildings } }));
}
