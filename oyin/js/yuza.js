// Yo'l yuzasi tovush va kamera uchun. Manba bitta: fizikaning g'ildiraklari yurayotgan notekislik (yer.js -> mashina.ichki.yol). Kuzov, kamera va tovush hammasi shundan
// qimirlaydi, alohida o'ylab topilgan titrash yo'q. Relyefsiz sahifada va tekis sinov maydonida yuzaQur() null qaytaradi: hammasi avvalgi hisobida qoladi.
//   const y = yuzaQur(oyin);  y.qadam(dt) har fizika qadamida;  y.yoz(r) har kadrda r ga yozadi:
//     yuza   'asfalt' | 'yamoq' | 'tosh' | 'tuproq'
//     titr   m/s²: g'ildirak tagidagi yo'lning tik tezlanishi, oxirgi chorak soniyaning kvadratik o'rtachasi (tezlik oshsa ham, yo'l yomonlashsa ham o'sadi; tekis qiyalik qo'shilmaydi)
//     duk    oldingi kadrdan beri urilgan chok va chuqurlar: [kuchi 0..1, o'qi (0 old, 1 orqa), ...] yoki null. Orqa o'q o'sha chokka o'zi keyinroq yetadi: «du-duk» orasi tezlikdan chiqadi
import * as YER from '../../samarqand/js/terrain.js';      // qoplamaning turi: relyefli sahifada shu nomga relyef/terrain.js keladi
import { RELYEF } from './yer.js';

// Quloqqa to'rt xil yo'l, qolgan turlar shulardan biriga qo'shiladi. Noma'lum tur: asfalt
export const XIL = { asfalt: 'asfalt', beton: 'asfalt', yamoq: 'yamoq', plitka: 'tosh', tosh: 'tosh', tuproq: 'tuproq', maysa: 'tuproq', "shag'al": 'tuproq' };
export const YUZA = {
  vaqt: 0.25,                  // s: titr shuncha vaqtda o'rtachalanadi (guldurash sakramasin)
  ostona: [6, 2.6],            // m/s²; barobar: tezlanish shundan ham, titr ning shuncha barobaridan ham oshsa «duk» (g'adir yo'lning o'zi emas, undagi chok yoki chuqur)
  toliq: 40,                   // m/s²: ostonadan shuncha ortiq bo'lsa eng kuchli «duk»
  bordyur: 120,                // m/s²: bundan kattasi bordyur: uning o'z tovushi bor
  oraliq: 0.6,                 // m: bitta o'qda ikki «duk» orasi kamida shuncha (bitta chok bir marta eshitilsin)
  tezlik: 1.5,                 // m/s: bundan sekinda jim
};

export const yuzaBor = T => RELYEF && !!T && !T.balandlik;      // shu sahifada yo'l notekisligi haqiqiymi

export function yuzaQur(oyin) {
  const T = oyin.T, M = oyin.mashina, yol = M && M.ichki && M.ichki.yol; if (!yuzaBor(T) || !yol) return null;
  // Yangi ko'chada (T.yuza) chizilgani ustun, yer.js dagi kochaYuza kabi: 0 asfalt (yamog'i relyefdan), 1 bordyur va 2 yer tasmasi tuproq, 3 ochiq yer relyefdan, 4 to'shama tosh
  const turi = (x, y) => { const k = T.yuza ? T.yuza(x, y) : -1; if (k === 1 || k === 2) return 'tuproq'; if (k === 4) return 'tosh'; const a = XIL[YER.qoplama(x, y).turi] || 'asfalt'; return k === 0 && a === 'tuproq' ? 'asfalt' : a; };
  const Y = YUZA, eF = [0, 0], eY = [0, 0], masofa = [0, 0]; let kv = 0, duk = [];
  return {
    qadam(dt) {
      const h = M.h, S = oyin.sozlama.MASHINA, b2 = S.baza / 2, i2 = S.izEni / 2, v = h.tezlik || 0; let q = 0;
      for (let o = 0; o < 2; o++) {
        const f = yol.zV + (o ? 1 : -1) * yol.boyV * b2, y = (yol.yonV + (o ? -0.5 : 0.5) * yol.burV) * i2, aF = (f - eF[o]) / dt, aY = (y - eY[o]) / dt, a = Math.abs(aF) + Math.abs(aY);      // f: o'qning o'rtasi, y: chap va o'ng g'ildirak farqining yarmi
        eF[o] = f; eY[o] = y; q += (aF * aF + aY * aY) / 2; masofa[o] += v * dt; const ost = Math.max(Y.ostona[0], Y.ostona[1] * Math.sqrt(kv));
        if (a > ost && a < Y.bordyur && masofa[o] > Y.oraliq && v > Y.tezlik && !h.agdarilgan && duk.length < 8) { duk.push(Math.min(1, (a - ost) / Y.toliq), o); masofa[o] = 0; }
      }
      kv += (Math.min(q, 150) - kv) * (1 - Math.exp(-dt / Y.vaqt));      // bordyurdan sakrash guldurashni portlatmasin
    },
    yoz(r) { const h = M.h; r.yuza = turi(h.x, h.y); r.titr = h.agdarilgan ? 0 : Math.sqrt(kv); r.duk = null; if (duk.length) { r.duk = duk; duk = []; } },
  };
}
