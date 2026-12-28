// js/sifat3/nusxa.js ning relyefli o'rinbosari. Ikki farqi bor, asl kod o'zgarmaydi:
// 1) bino tagidagi narsalar (vitrina, soyabon, kirish joyi, gaz quvurining tushishi, hisoblagich) poydevor balandligida emas, o'z oldidagi yo'lak balandligida turadi: qiyalikda do'konlar
//    ketma-ket zinapoyadek tushadi; 2) yerdan OSILGAN dan baland tosh poydevor (tirgak.js) ustida eshik, darvoza va do'kon bo'lmaydi: u yerga zinasiz chiqib bo'lmaydi.
import * as ASL from '../sifat3/nusxa.js?asl=1';
import { balandlik } from './relyef.js';
export * from '../sifat3/nusxa.js?asl=1';

const PASTGA = 0.8, TEPAGA = 0.3, OSILGAN = 1.15;                       // m. PASTGA, TEPAGA: devordagi derazalar ko'rinib qolmasligi uchun chegara
export const OLINGAN = { son: 0 };                                      // 2-qoida bo'yicha olib tashlangani
export const USTUN = {};                                                // qo'yilgan chiroq ustunlari { n, M, x, z }: katta, fonus, sim (chiroq.js halqadagi bir nechtasini suradi va kechki nurni shularga bog'laydi)
export class Yaqin extends ASL.Yaqin {
  constructor(geo, mat, joylar, q = {}) {
    super(geo, mat, joylar, q);
    if (/^chiroq2-/.test(q.nom || '')) { USTUN[q.nom.slice(8)] = { n: this.n, M: this.M, x: this.x, z: this.z }; return; }
    const t = /^bino3-(v\d|soyabon|kirish|tushish|hisoblagich|eshik|darvoza)$/.exec(q.nom || ''); if (!t) return;
    const M = this.M, eshik = /^(v|s|k|e|d)/.test(t[1]), siljiydi = !/^(e|d)/.test(t[1]), keng = /^(v|s|k)/.test(t[1]) ? 1.3 : 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * 16, x = M[o + 12] + M[o + 8] * 0.35, z = M[o + 14] + M[o + 10] * 0.35, ux = M[o] * keng, uz = M[o + 2] * keng, eski = M[o + 13];      // 8, 10: devordan ko'chaga; 0, 2: devor bo'ylab
      const yer = Math.max(balandlik(x, -z), balandlik(x + ux, -(z + uz)), balandlik(x - ux, -(z - uz)));
      if (eshik && eski - yer > OSILGAN) { for (let k = 0; k < 11; k++) M[o + k] *= 1e-4; OLINGAN.son++; continue; }
      if (!siljiydi) continue;
      const y = Math.min(eski + TEPAGA, Math.max(eski - (keng ? PASTGA : 3), yer - (keng ? 0.02 : 0.05)));
      M[o + 13] = y; if (t[1] === 'tushish') M[o + 5] += eski - y;      // quvurning tepasi joyida qoladi
    }
  }
}
