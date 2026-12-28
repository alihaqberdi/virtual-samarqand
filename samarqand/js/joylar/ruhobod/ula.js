// Ruhobod maqbarasi: bino, supasi, pastki maydoni. O'lchamlari suratlar va OpenStreetMap konturidan
export const JOY = { nom: 'ruhobod', markaz: [-644.6, -452], radius: 46, yaqin: 450 };
const OL = { yon: 10, shim: 11, jan: 13, past: 16, maydon: 13 };      // shakl.js dagi O bilan bir xil (ochilishda og'ir fayl o'qilmasin)
let f = null, xe = 0, zn = 0, zs = 0;
const supada = (x, z, k = 0) => Math.abs(x) < xe + k && z > zn - k && z < zs + k, pastda = (x, z, k = 0) => Math.abs(x) < OL.maydon + k && z >= zs - k && z < zs + OL.past + k;

export function iz({ xom }) {
  f = xom.F.rukhobod; xe = f.W / 2 + OL.yon; zn = -f.D / 2 - OL.shim; zs = f.D / 2 + OL.jan; const Q = (x0, x1, z0, z1) => [f.toMap(x0, z0), f.toMap(x1, z0), f.toMap(x1, z1), f.toMap(x0, z1)], z = zs + 4;
  return { devorlar: [Q(-xe, xe, zn, zs), Q(-9.5, -3.6, z, z + 7), Q(3.6, 9.5, z, z + 7)], daraxtsiz(x, y) { const l = f.toLocal(x, y); return supada(l[0], l[1], 1.5) || pastda(l[0], l[1], 1); }, otsiz(x, y) { const l = f.toLocal(x, y); return supada(l[0], l[1], 0.3) || pastda(l[0], l[1], 0.3); } };
}
const YER = { h: 0.16, t: 4 };
export function yer(x, y) { if (!f) return null; const l = f.toLocal(x, y); return pastda(l[0], l[1]) ? YER : null; }
export function eskisi({ yodgor }) { return yodgor.children.filter(o => o.name === 'relyef-maqbara-rukhobod'); }

export async function qur({ renderer, ulash, nafas, heightAt }) {
  const [A, S] = await Promise.all([import('./asos.js'), import('./shakl.js')]), y = n => new URL(`./rasm/${n}.webp`, import.meta.url).href, an = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const [gisht, buyum, tosh, maysa] = await Promise.all([A.rasm(y('gisht'), true, an), A.rasm(y('buyum'), false, an), A.rasm(y('tosh'), true, an), A.rasm(y('maysa'), true, an)]); await nafas();
  const s = await S.yasa(f, heightAt, nafas), led = { u: { value: 0 } }, r = A.guruhla('ruhobod', [[s.G, A.material(ulash, led, gisht, 2.2), 'gisht'], [s.B, A.material(ulash, led, buyum, 1.0), 'buyum'], [s.T, A.material(ulash, led, tosh, 1.6), 'tosh'], [s.M, A.material(ulash, led, maysa, 1.0), 'maysa']]);
  return { guruh: r.guruh, led, son: { uchburchak: r.uchburchak, mesh: r.mesh } };
}
