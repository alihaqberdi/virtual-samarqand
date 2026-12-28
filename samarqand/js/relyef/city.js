// js/city.js ning relyefli o'rinbosari: bino, daraxt, mashina va chiroq haqiqiy balandlikka o'tiradi. Asl fayl `?asl=1` bilan chaqiriladi va o'zgarmaydi.
import * as THREE from 'three';
import * as ASL from '../city.js?asl=1';
import { heightAt, eskiYerda, eskiBalandlik } from './terrain.js';
import { poydevorda } from './poydevor.js';
import { tirgakQur } from './tirgak.js';
import { BELGI } from './devor.js';
import { masjidQur, yashir, daraxtQosh } from './masjid.js';

export const buildCars = ASL.buildCars;                                 // har nuqtada heightAt dan oladi
export const TUN = { nur: null, royxat: [] };                           // kechki nur: ustunlar qo'yilgach chiroq.js uni ustunlarning chirog'iga ko'chiradi
export function buildLamps(lamps, env) { TUN.royxat = lamps; return TUN.nur = ASL.buildLamps(lamps, env); }

// Eski yo'l chizig'i kerak emas: o'yinda uni shahar sifati (sifat3, relyefda relyef/yol.js) almashtiradi. Bo'sh guruh qaytadi, shunda ortiqcha qurilmaydi.
export function buildRoads() { const g = new THREE.Group(); g.name = 'eski-yol-yoq'; return g; }

// Daraxtlar ro'yxati (joyi, turi, bo'yi) aynan eskisi bo'lib qolishi kerak: asl kod tasodifiy sonni eski tepalik balandligiga qarab oladi.
// Shuning uchun eski yerda quriladi, keyin har daraxt ikki yer orasidagi farqqa ko'tariladi.
// Yodgorlik bog'idagi daraxtlar (sites.trees) asl kodda yo'lga qaralmay ekiladi: mashina yo'li ustiga tushgani (o'nta) bu yerda ekilmaydi.
const yolUstida = (city, x, y) => city.roads.some(r => r.cls <= 4 && !(r.fl & 2) && r.pts.some((b, i) => {
  if (!i) return false;
  const a = r.pts[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < r.width / 2 + 0.6;
}));
// Bog' daraxti uyga ham qaralmay ekiladi: Go'ri Amir ortidagi qatorning to'qqiztasi uy tomidan yoki devoridan chiqib turardi (halqaning 888-1024 metri). Ular qurilib bo'lgach olinadi:
// oldindan chiqarilsa, keyingi hamma daraxtning bo'yi va burilishi o'zgarardi (asl kod tasodifiy sonlarni navbat bilan oladi). To'qnashuv ro'yxati chizilgan tanalardan o'qiladi (oyin/js/shahar.js),
// alohida tuzatilmaydi. Boshqa daraxtlar asl kodda devordan kamida 2 m narida ekiladi. Uyning ichki hovlisidagi daraxt qoladi.
const UYDAN = 0.6;                                                       // m: tananing o'qi devorga shundan yaqin bo'lmasin (tana 0,4 m gacha, tomning bo'g'oti 0,35 m)
export const OLINGAN = [];                                               // olingan daraxtlarning joyi (sinov uchun)
const uydami = (city, x, y) => city.buildings.some(b => {
  let ich = false;
  for (const p of [b.pts, ...b.holes]) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[i][0] - x, ay = p[i][1] - y, dx = p[j][0] - x - ax, dy = p[j][1] - y - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(ax + dx * t, ay + dy * t) < UYDAN) return true;
    if ((ay > 0) !== (ay + dy > 0) && ax - ay * dx / dy > 0) ich = !ich;
  }
  return ich;
});
function uydanOl(t, joylar) {
  const G = t.group.children; if (!joylar.length) return;
  for (let c = 0; c + 2 < G.length; c += 3) {                            // uchtadan: yaqin toj, uzoq toj (ikkalasi bitta ro'yxatda), tana
    const [hi, lo, tn] = G.slice(c, c + 3), e = hi.instanceMatrix.array, m = tn.instanceMatrix.array, r = hi.instanceColor.array;
    for (let i = hi.count - 1; i >= 0; i--) {
      const d = joylar.find(q => Math.abs(q.x - m[i * 16 + 12]) < 0.01 && Math.abs(q.y + m[i * 16 + 14]) < 0.01); if (!d) continue;
      const z = hi.count - 1; e.copyWithin(i * 16, z * 16, z * 16 + 16); m.copyWithin(i * 16, z * 16, z * 16 + 16); r.copyWithin(i * 3, z * 3, z * 3 + 3);      // oxirgisi uning o'rniga ko'chadi
      hi.count = lo.count = tn.count = z; t.count--; OLINGAN.push([d.x, d.y]);
    }
  }
}
export function buildTrees(city, sites, env) {
  sites = { ...sites, trees: sites.trees.filter(d => !yolUstida(city, d.x, d.y)) };
  const t = eskiYerda(() => ASL.buildTrees(city, sites, env)), kor = new Set(); uydanOl(t, sites.trees.filter(d => uydami(city, d.x, d.y)));
  for (const m of t.group.children) {
    const a = m.instanceMatrix;
    if (!kor.has(a)) { kor.add(a); const e = a.array; for (let i = 12; i < e.length; i += 16) e[i + 1] += heightAt(e[i], -e[i + 2]) - eskiBalandlik(e[i], -e[i + 2]); a.needsUpdate = true; }      // yaqin va uzoq toj bitta ro'yxatni bo'lishadi
    m.computeBoundingSphere();
  }
  daraxtQosh(t, city, heightAt);                                         // Qo'rg'oncha masjidi hovlisidagi qayrag'och
  return t;
}

// Devor rasmidagi eshik (har 8 metrning o'rtasida) yerdan ESHIK dan baland qolsa, shu devor belgilanadi: relyef/devor.js uning o'rniga deraza ko'rsatadi. Devor bo'lagi to'rt nuqtadan
// (city.js: past a, past c, tepa c, tepa a), v = 0 pol balandligida; uchburchaklar tomning yon tomoni, ularda eshik yo'q.
const ESHIK = 0.35;                                                      // m
export const ESHIKLAR = { devor: 0, belgi: 0 };
function eshikBelgila(g) {
  const P = g.attributes.position.array, U = g.attributes.uv.array, I = g.index.array;
  for (let i = 0; i < I.length;) {
    const v = I[i], tort = I[i + 3] === v; i += tort ? 6 : 3; if (!tort) continue;
    const p = v * 3, q = p + 3, u0 = U[v * 2], u1 = U[v * 2 + 2], vb = U[v * 2 + 1], vt = U[v * 2 + 5], n = Math.round(Math.abs(u1 - u0)); if (n < 1) continue;
    const pol = P[p + 1] + (P[p + 7] - P[p + 1]) * -vb / (vt - vb), dx = P[q] - P[p], dz = P[q + 2] - P[p + 2], L = Math.hypot(dx, dz) || 1, nx = -dz / L * 0.3, nz = dx / L * 0.3; let osilgan = false;      // tashqariga 0,3 m
    for (let k = 0; k < n && !osilgan; k++) { const t = (k + 0.5) / n; osilgan = pol - heightAt(P[p] + dx * t + nx, -(P[p + 2] + dz * t + nz)) > ESHIK; }
    ESHIKLAR.devor++; if (osilgan) { ESHIKLAR.belgi++; for (let k = 0; k < 4; k++) U[(v + k) * 2] += BELGI; }
  }
  g.attributes.uv.needsUpdate = true;
}

// Bino: poydevori qiyalikning yuqori tomonida, devorning tagi eng past joydan 0,8 m chuqurda (poydevor.js). Pastki tomonda ko'ringan poydevorni tosh devor qoplaydi (tirgak.js).
// Tomning osti: asl kodda qiya tom faqat ustidan chiziladi, karnizi va old uchburchagi esa devordan 0,35 m chiqib turadi, ko'chadan qaraganda devor bilan tom orasidan osmon ko'rinardi
// (tekis shaharda ham shunday). Endi tomning osti ham ko'rinadi. Soyasi avvalgidek: soya xaritasiga faqat orqa yuzi chiziladi.
export function buildBuildings(city, sites, tx, env) {
  const b = poydevorda(city, sites, () => ASL.buildBuildings(city, sites, tx, env));
  for (const m of b.group.children) {
    if (!m.material || !m.material.map) continue;
    if (m.material.map === tx.roof) { m.material.side = THREE.DoubleSide; m.material.shadowSide = THREE.BackSide; }
    if (m.material.map === tx.wallOld) eshikBelgila(m.geometry);
  }
  yashir(b.group, city); b.group.add(masjidQur(city, sites, env));       // halqa yaqinidagi to'rtta kichik masjid: soxta gumbazsiz, g'isht (masjid.js)
  b.group.add(tirgakQur(city, sites, env));
  return b;
}
