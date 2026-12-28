// Oqsaroy maqbarasi: bino, hovlisi, devori va temir panjarasi. O'lchamlari suratlar va OpenStreetMap konturidan
export const JOY = { nom: 'oqsaroy', markaz: [-490, -769], radius: 30, yaqin: 450 };
// Hovli xaritada: ko'cha boshi (-503, -756), yo'lka shu yerdan kiradi. Panjara ko'chaga qaragan, qolgan uch tomoni g'isht devor (joyi taxminiy). quti: to'shama binodan ko'pi bilan necha metr chiqadi (sharq, janub, g'arb, shimol)
const A = [-498.4, -749.6], E = [-505.2, -765.6], D = [-507.6, -781.6], C = [-480.7, -785.8], B = [-476.6, -752.8], kes = k => [A[0] + (E[0] - A[0]) * k, A[1] + (E[1] - A[1]) * k];
export const HOVLI = { quti: [6, 7, 11, 11], xarita: () => ({ devor: [[A, B], [B, C], [C, D], [D, E]], panjara: [[A, kes(0.36)], [kes(0.55), E]] }) };
let f = null; const K = [A, E, D, C, B], ichida = (x, y, k = 0) => { let ok = true; for (let i = 0; i < 5; i++) { const a = K[i], b = K[(i + 1) % 5], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / l < -k) ok = false; } return ok; };
HOVLI.ichida = ichida;
export function iz({ xom }) {
  f = xom.F.aksaray; const { devor, panjara } = HOVLI.xarita(), tasma = ([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * 0.2, (b[0] - a[0]) / l * 0.2]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; };
  return { devorlar: [...devor, ...panjara].map(tasma), daraxtsiz: (x, y) => ichida(x, y, 1.2), otsiz: (x, y) => ichida(x, y, 0.5) };
}
const YER = { h: 0.16, t: 4 };
export function yer(x, y) { return ichida(x, y) ? YER : null; }
export function eskisi({ yodgor }) { return yodgor.children.filter(o => o.name === 'relyef-maqbara-aksaray'); }

export async function qur({ renderer, ulash, nafas, heightAt }) {
  const [A1, S] = await Promise.all([import('./asos.js'), import('./shakl.js')]), y = n => new URL(`./rasm/${n}.webp`, import.meta.url).href, an = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const [gisht, buyum, tosh, shagal] = await Promise.all([A1.rasm(y('gisht'), true, an), A1.rasm(y('buyum'), false, an), A1.rasm(y('tosh'), true, an), A1.rasm(y('shagal'), true, an)]); await nafas();
  const s = await S.yasa(f, heightAt, nafas), led = { u: { value: 0 } }, r = A1.guruhla('oqsaroy', [[s.G, A1.material(ulash, led, gisht, 2.6), 'gisht'], [s.B, A1.material(ulash, led, buyum, 1.0), 'buyum'], [s.T, A1.material(ulash, led, tosh, 1.6), 'tosh'], [s.S, A1.material(ulash, led, shagal, 2.0), 'maysa']]);
  return { guruh: r.guruh, led, son: { uchburchak: r.uchburchak, mesh: r.mesh } };
}
