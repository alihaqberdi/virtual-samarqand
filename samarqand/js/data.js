// city.json ni o'qish va tayyorlash (OpenStreetMap ma'lumotlari).
import { decode, signedArea, centroid, obb, inBounds } from './util.js';

export async function loadCity(url) {
  const recs = await (await fetch(url)).json();
  const city = { buildings: [], roads: [], areas: [], waterways: [], heroes: {}, fountains: [] };
  for (const r of recs) {
    switch (r[0]) {
      case 'b': {
        const pts = decode(r[4]);
        if (pts.length < 3) break;
        const a = signedArea(pts);
        if (Math.abs(a) < 6) break;
        if (a < 0) pts.reverse();
        const o = obb(pts);
        if (!o) break;
        const holes = (r[5] || []).map(h => { const q = decode(h); if (signedArea(q) > 0) q.reverse(); return q; }).filter(q => q.length >= 3);
        const c = centroid(pts);
        city.buildings.push({ t: r[1], lv: r[2], h: r[3] / 10, pts, holes, area: Math.abs(a), obb: o, cx: c[0], cy: c[1] });
        break;
      }
      case 'r': city.roads.push({ cls: r[1], lanes: r[2], fl: r[3], pts: decode(r[4]) }); break;
      case 'a': {
        const pts = decode(r[2]);
        if (pts.length < 3) break;
        if (signedArea(pts) < 0) pts.reverse();
        city.areas.push({ kind: r[1], pts, holes: (r[3] || []).map(decode), area: Math.abs(signedArea(pts)) });
        break;
      }
      case 'w': city.waterways.push({ kind: r[1], pts: decode(r[2]) }); break;
      case 'h': city.heroes[r[1]] = { outers: r[2].map(decode), inners: r[3].map(decode) }; break;
      case 'f': city.fountains.push([r[1] / 10, r[2] / 10]); break;
    }
  }
  for (const r of city.roads) r.width = roadWidth(r);
  return city;
}

// Yo'l kengligi (metr): 0 magistral, 1 ikkinchi darajali, 2 uchinchi, 3 mahalla ko'chasi, 4 xizmat, 5 piyodalar ko'chasi, 6 yo'lka, 7 zina, 8 tuproq yo'l
export function roadWidth(r) {
  switch (r.cls) {
    case 0: return r.lanes ? Math.max(7, r.lanes * 3.5) : 14;
    case 1: return r.lanes ? Math.max(6.5, r.lanes * 3.3) : 8.5;
    case 2: return 7.5;
    case 3: return 5;
    case 4: return 3.4;
    case 5: return 8.5;
    case 6: return 2;
    case 7: return 2.6;
    default: return 2.8;
  }
}

// Ko'cha chiroqlari: yo'l bo'ylab ma'lum oraliqda, navbat bilan ikki tomonda.
export function computeLamps(city) {
  const lamps = [];
  const spec = { 0: [34, 0], 1: [36, 0], 2: [40, 1], 3: [58, 2], 5: [21, 1] }; // [oraliq, tur]
  for (const r of city.roads) {
    const sp = spec[r.cls];
    if (!sp || (r.fl & 2)) continue;
    let acc = sp[0] * 0.5, side = 1;
    const off = r.width / 2 + 1.3;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.01) continue;
      const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      while (acc < L) {
        const x = a[0] + dx * acc - dy * off * side, y = a[1] + dy * acc + dx * off * side;
        if (inBounds(x, y, 6)) lamps.push({ x, y, k: sp[1] });
        side = -side; acc += sp[0];
      }
      acc -= L;
    }
  }
  return lamps;
}
