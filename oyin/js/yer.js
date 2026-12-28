// Mashina tagidagi yer: yuzasi, qiyaligi va notekisligi. Relyefli sahifada haqiqiy ma'lumotdan (samarqand/js/relyef/relyef.js), relyefsiz sahifada va
// sinov maydonida (T.balandlik bor joyda) eski hisobning aynan o'zi. mashina.js ga ulanishi:
//   import { yerOl as yerOqi, notekis } from './yer.js';
//   const yerOl = (cf, sf) => yerOqi(yer, h, S, T, cf, sf);          eski yerOl() ning o'rniga
//   (T.qoplama ? T.qoplama(x, y): 0.14) + notekis(x, y, T)          yolOl() da, g'ildirak tagidagi balandlik: kuzov prujinasi (osma) shundan silkinadi
import * as YER from '../../samarqand/js/terrain.js';                  // relyefli sahifada shu nomga relyef/terrain.js keladi: unda qoplama, qiyalik va gadir ham bor
import { FIZIKA as F } from './sozlama.js';

const G = 9.81, QTEZ = 8, og = [0, 0], yuzaQaysi = z => z > 0.1 ? 0 : z > 0.03 ? 1 : 2;
export const RELYEF = typeof YER.gadir === 'function' && YER.heightAt === YER.balandlik;

// yer: { o, q, qar, gx, gy }. o, q: old va orqa o'q tagidagi tutish ulushi; qar: qo'shimcha dumalash qarshiligi (m/s²); gx, gy: og'irlik kuchining oldinga va o'ngga ulushi (m/s²)
// Yangi ko'chada (T.yuza) chizilgani ustun: asfalt, bordyur, yer tasmasi (tuproq, maysa emas) va to'shama shundan, faqat ochiq yer (3) relyefdan. Sonlari samarqand/js/relyef/relyef.js, YUZA niki
const ASF = { ushlash: 1, qarshilik: 0 }, TUP = { ushlash: 0.8, qarshilik: 0.6 }, PLI = { ushlash: 0.93, qarshilik: 0.02 };
function kochaYuza(x, y, T) {
  const k = T.yuza(x, y); if (k === 1 || k === 2) return TUP; if (k === 4) return PLI;
  const a = RELYEF ? YER.qoplama(x, y) : null; if (k === 3) return a || TUP;
  return a && a.turi !== 'tuproq' && a.turi !== 'maysa' ? a : ASF;          // asfaltning yamog'i, betoni relyefdan
}
export function yerOl(yer, h, S, T, cf, sf) {
  const b2 = S.baza / 2;
  if (T.yuza) {
    const a = kochaYuza(h.x + cf * b2, h.y + sf * b2, T), b = kochaYuza(h.x - cf * b2, h.y - sf * b2, T); yer.o = a.ushlash; yer.q = b.ushlash; yer.qar = (a.qarshilik + b.qarshilik) / 2;
    const t = (a.qarshilikTez || 0) + (b.qarshilikTez || 0); if (t > 0) yer.qar += t / 2 * Math.min(1, Math.abs(h.vf) / QTEZ);
    if (RELYEF && !T.balandlik) { YER.qiyalik(h.x, h.y, og); yer.gx = -G * (og[0] * cf + og[1] * sf); yer.gy = G * (og[1] * cf - og[0] * sf); return; }
    const L = 1.5, x = cf * L, y = sf * L, B = T.balandlik || YER.heightAt; yer.gx = -G * (B(h.x + x, h.y + y) - B(h.x - x, h.y - y)) / (2 * L); yer.gy = G * (B(h.x - y, h.y + x) - B(h.x + y, h.y - x)) / (2 * L);
    return;
  }
  if (RELYEF && !T.balandlik) {
    const a = YER.qoplama(h.x + cf * b2, h.y + sf * b2), b = YER.qoplama(h.x - cf * b2, h.y - sf * b2);
    yer.o = a.ushlash; yer.q = b.ushlash; yer.qar = (a.qarshilik + b.qarshilik) / 2;
    const t = (a.qarshilikTez || 0) + (b.qarshilikTez || 0); if (t > 0) yer.qar += t / 2 * Math.min(1, Math.abs(h.vf) / QTEZ);      // maysa: turgan mashina chiqa oladi, tez ketayotgani sekinlashadi. QTEZ, m/s: shu tezlikdan to'liq
    YER.qiyalik(h.x, h.y, og); yer.gx = -G * (og[0] * cf + og[1] * sf); yer.gy = G * (og[1] * cf - og[0] * sf);
    return;
  }
  const a = T.qoplama ? yuzaQaysi(T.qoplama(h.x + cf * b2, h.y + sf * b2)) : 0, b = T.qoplama ? yuzaQaysi(T.qoplama(h.x - cf * b2, h.y - sf * b2)) : 0;
  yer.o = F.yuzaTutish[a]; yer.q = F.yuzaTutish[b]; yer.qar = (F.yuzaQarshilik[a] + F.yuzaQarshilik[b]) / 2;
  const L = 1.5, x = cf * L, y = sf * L, B = T.balandlik || YER.heightAt;
  yer.gx = -G * (B(h.x + x, h.y + y) - B(h.x - x, h.y - y)) / (2 * L); yer.gy = G * (B(h.x - y, h.y + x) - B(h.x + y, h.y - x)) / (2 * L);
}

// Shu nuqtadagi notekislik (m, o'rtachasi 0; betonda har 6 m dagi chok ham shunda), silliqlanmagan: shinaning yumshatishi yolOl() da. Yo'lga yozilgan: tezlik oshsa zarbalar o'zi
// tezlashadi. Relyefsiz shaharda va maydonda 0. Obyekt yaratmaydi
export const notekis = (x, y, T) => RELYEF && !(T && T.balandlik) ? YER.gadir(x, y) : 0;
