// Ag'anish xavfi: kamera.js, tovush.js va effekt.js bitta songa qaraydi, uchalasi bir vaqtda va bir xil kuchda gapiradi.
// Fizikani o'zgartirmaydi, faqat o'qiydi: mashina.h (ogish, yuk, aYon, sirp) va mashina.ichki.ag (og'ish burchagi va tezligi).
//   daraja  0      ichki g'ildiraklarda yuk yetarli
//           0..0,1 hamma g'ildirak yerda, lekin ichki tomonda yukning XAVF.yengil dan kami qoldi (tik mashina, Damas)
//           0,1..1 ikki g'ildirakda. 1: rul shu lahzada qo'yib yuborilsa ham o'zi ag'anadi (qaytmas nuqta). Undan keyin ham 1 da turadi
//   yerda   1..0   tashqi shinalar yerni qancha ushlayapti: mashina yonboshlagan sari shina yonboshiga o'tadi va uziladi
//   tomon   1 o'ngga, -1 chapga og'yapti;  burchak  rad;  ikkita  ikki g'ildirakdami
// Hisobi: yig'ilgan energiya va rul qo'yib yuborilgandan keyin ham yon kuch bajarib ulguradigan ish, og'irlik markazini tashqi g'ildiraklar chizig'idan oshirish uchun keragiga nisbatan.
// 1 ga yetgan payti bilan haqiqiy oxirgi qutqarish payti solishtiriladi.
export const XAVF = {
  yengil: 0.3,                // ichki tomonda turgandagi yukning shu ulushidan kami qolsa, belgi boshlanadi
  yengilUlush: 0.1,           // g'ildiraklar yerda turganda daraja shundan oshmaydi
  kechik: [0.36, 0.65, 0.6],  // s: rul qo'yib yuborilgach yon kuch yana shuncha turadi: asosi, orqa o'q sirpangan sari qo'shilgani, shu sirpanishdan boshlab (dumi chiqqan mashina rulga kech javob beradi). Fizikaning ag'anish sonlari o'zgarsa (yelka, aganSonish, osma) shu uchtasi qayta tanlanadi: xavfOlch, farq 0 dan oshmasin
  shina: [35, 50],            // gradus: shu og'ishlar orasida tashqi shina yerni qo'yib yuboradi: iz, tutun va chiyillash so'nadi
  sekin: 2,                   // m/s: bundan sekinda belgi yo'q
};
const G = 9.81, GR = 180 / Math.PI, chek = (v, a, b) => Math.min(b, Math.max(a, v));
const silliq = (v, a, b) => { const t = chek((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// r: qayta ishlatiladigan natija obyekti (har kadrda yangisi yaratilmasin)
export function xavf(mashina, r = {}) {
  const h = mashina.h, S = mashina.S, ich = mashina.ichki, ag = ich && ich.ag, X = XAVF, o = h.ogish || 0;
  r.daraja = 0; r.burchak = Math.abs(o); r.tomon = Math.sign(o); r.ikkita = false; r.yerda = 1;
  if (h.agdarilgan) { r.yerda = 0; return r; }
  if (r.burchak > 0) r.yerda = 1 - silliq(r.burchak * GR, X.shina[0], X.shina[1]);
  if (!ag || !h.yuk || !S || !S.ogirlikMarkazi) return r;
  if (ag.t === 0) {                                                                // hamma g'ildirak yerda
    const chap = (h.yuk[0] + h.yuk[2]) / 2, ong = (h.yuk[1] + h.yuk[3]) / 2; r.tomon = chap > ong ? -1 : 1;
    if (h.tezlik > X.sekin) r.daraja = X.yengilUlush * chek(1 - Math.min(chap, ong) / X.yengil, 0, 1);
    return r;
  }
  r.ikkita = true; r.tomon = ag.t;
  const i2 = S.izEni / 2, hm = S.ogirlikMarkazi, c = Math.cos(ag.th), s = Math.sin(ag.th), kerak = Math.hypot(i2, hm) - hm;      // m: og'irlik markazi shuncha ko'tarilishi kerak
  if (Math.atan2(i2, hm) <= ag.th) { r.daraja = 1; return r; }                      // og'irlik markazi chiziqdan o'tib bo'ldi
  const bor = 0.5 * ich.D().kOg * ag.w * Math.abs(ag.w) / G + i2 * s + hm * c - hm, sQ = h.sirp ? Math.abs(h.sirp.orqa) : 0;
  const vaqt = X.kechik[0] + X.kechik[1] * chek(sQ - X.kechik[2], 0, 3) * h.tezlik / 16.7, ish = Math.max(0, -ag.t * h.aYon) / G * (i2 * s + hm * c) * Math.max(0, ag.w) * vaqt;
  r.daraja = X.yengilUlush + (1 - X.yengilUlush) * chek((bor + ish) / kerak, 0, 1);
  return r;
}
