// Go'ri Amir, suratlar bilan solishtirilgan ikki tuzatish. Asl shakli js/monuments.js da (402-425 qatorlar), u o'zgarmaydi: guruhdan ortiqchasi olinadi.
// Manba: uchta Commons surati (2015, 2016, 2023). 1) minoralarning tepasida gumbazcha yo'q, tepasi tekis gultoj; 2) hovlini o'ragan devor past, orqasidagi maqbara
// ochiq ko'rinadi. TAXMIN: devorning balandligi (1,8 m; suratdan chamasi 1,5-2 m) va uning yon tomonlarda ham shunday ekani. O'rni eski devorniki: to'qnashuv konturi o'zgarmaydi.
import { guruhTop, olib, hamma, Bolak } from './kes.js';

const DEVOR = 1.8, QALIN = 0.9, ESKI = 5.2, H = 26, R = 2.1;                // m. ESKI, H, R: asl koddagi devor va minora balandligi, minora radiusi
export const GURAMIR = { olindi: 0, qoshildi: 0 };

export function guramirTuzat(root, sites, tx) {
  const f = sites.F.guramir, c = sites.courts.guramir, g = guruhTop(root, f); if (!g) return;
  let gisht = null; g.traverse(o => { if (!gisht && o.isMesh && o.material.map === tx.brick && o.material.roughness > 0.92) gisht = o.material; }); if (!gisht) return;
  const zS = c.z - c.d / 2, zN = c.z + c.d / 2, yarim = c.w / 2, darvoza = 6.25, ty = H * 0.96, minora = [-1, 1].map(s => [c.x + s * (yarim - 1), zS + 1.5]);
  // minora tepasidagi fonus va gumbazcha
  GURAMIR.olindi += olib(g, () => (P, i) => Math.max(P[i + 1], P[i + 4], P[i + 7]) > ty + 0.02 && minora.some(m => hamma(P, i, (x, y, z) => y > ty - 0.01 && Math.hypot(x - m[0], z - m[1]) < R * 1.3)));
  // hovli devorlari: yon tomonlar (ichki yuzi c.w / 2 da, qalinligi 1,8 m) va darvozaning ikki yoni
  const yon = (x, y, z) => y < ESKI + 0.02 && Math.abs(x - c.x) > yarim - 0.02 && Math.abs(x - c.x) < yarim + 1.83 && z > zS - 0.93 && z < zN + 0.93, old = (x, y, z) => y < ESKI + 0.02 && z > zN - 0.02 && z < zN + 1.83 && Math.abs(x - c.x) > darvoza - 0.02 && Math.abs(x - c.x) < yarim + 0.02;
  GURAMIR.olindi += olib(g, m => m === gisht || (m.map && m.map !== tx.marble && m.map.image && m.map.image.width <= 256) || m.map === tx.niche ? (P, i) => hamma(P, i, yon) || hamma(P, i, old) : null);

  const b = new Bolak(), k = 0.12;
  for (const s of [-1, 1]) {
    const m = minora[s < 0 ? 0 : 1]; b.aylan(gisht, m[0], m[1], [[R * 0.86, ty - 0.02], [R * 0.80, H], [0.001, H + 0.02]], 16, 4, 3);
    const a = c.x + s * (yarim + QALIN / 2), d = c.x + s * darvoza, e = c.x + s * (yarim + QALIN); for (const [x0, x1, z0, z1] of [[a - QALIN / 2, a + QALIN / 2, zS + 4.2, zN + QALIN], [Math.min(d, e), Math.max(d, e), zN, zN + QALIN]]) { b.quti(gisht, x0, x1, 0, DEVOR - 0.14, z0, z1); b.quti(gisht, x0 - k, x1 + k, DEVOR - 0.14, DEVOR, z0 - k, z1 + k); }
  }
  GURAMIR.qoshildi = b.uchburchak; b.qosh(g, 'relyef-guramir');
}
