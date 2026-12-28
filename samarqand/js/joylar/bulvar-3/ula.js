// Universitet bulvarining bir bo'lagi (bulvar-3). Umumiy kodi: joylar/bulvar/ (umumiy.js: izi va yeri, shakl.js: ko'rinishi). To'rttasi ham ro'yxatda birga turadi.
import { joyi, izi, yeri } from '../bulvar/umumiy.js';

export const JOY = joyi('bulvar-3');
export const iz = o => izi('bulvar-3', o), yer = (x, y) => yeri('bulvar-3', x, y);
export function eskisi(o) { return eskilar ? eskilar(o) : []; }
let eskilar = null;
export async function qur(o) { const { bulvarQur } = await import('../bulvar/shakl.js'), r = await bulvarQur('bulvar-3', o); eskilar = r.eskisi; return r; }
