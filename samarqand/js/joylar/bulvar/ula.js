// Universitet bulvarining bir bo'lagi (bulvar). Umumiy kodi: joylar/bulvar/ (umumiy.js: izi va yeri, shakl.js: ko'rinishi). To'rttasi ham ro'yxatda birga turadi.
import { joyi, izi, yeri } from './umumiy.js';

export const JOY = joyi('bulvar');
export const iz = o => izi('bulvar', o), yer = (x, y) => yeri('bulvar', x, y);
export function eskisi(o) { return eskilar ? eskilar(o) : []; }
let eskilar = null;
export async function qur(o) { const { bulvarQur } = await import('./shakl.js'), r = await bulvarQur('bulvar', o); eskilar = r.eskisi; return r; }
