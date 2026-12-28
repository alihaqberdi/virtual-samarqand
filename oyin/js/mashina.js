// Mashina: qo'lda yozilgan fizika (qat'iy qadam): motor, stsepleniye, besh uzatma, g'ildirak sirpanishi, burilish, to'qnashuv; va quti-ko'rinish.
// Yo'nalish: yon = burchak (rad), oldinga = (cos yon, sin yon) xarita koordinatasida. Rul: musbat = o'ngga.
// FIZIKA 2, 2-bosqich, qo'l tormozi bilan: rul to'liq burchakkacha buriladi (cheklangani qo'lning tezligi); old va orqa o'qning yon kuchi alohida, sirpanish
// burchagidan; burilish inersiyasi bor; to'rt g'ildirakning yuki tezlanishdan ko'chadi; ichki g'ildiraklar yuki tugasa mashina tashqi g'ildiraklari
// ustida ko'tariladi va muvozanatdan o'tsa yonboshiga yiqiladi. Hammasi og'irlik markazi, iz eni va shina sonlaridan chiqadi (sozlama: FIZIKA, MASHINALAR).
// Motor va g'ildirak zanjiri (kuch qayerdan qayerga boradi):
//   gaz -> motor aylanishi (mt.w) -> stsepleniye (ishqalanish, chegarasi bor) -> uzatma qutisi (mt.wq) -> yarim o'q (prujina, mt.buk) -> tortuvchi
//   g'ildirak (mt.wt) -> shina -> mashina. Stsepleniye va shina "tezliklarni tenglashtiradigan, lekin kuchi cheklangan" bog'lanish: chegaradan oshgani
//   sirpanish bo'lib qoladi. Yarim o'q buralgani uchun kuch birdan emas, 0,06-0,08 s da yetib boradi va mashina 3 Hz bilan oldinga-orqaga silkinadi.
// Kim boshqaradi: Shift bosilmagan bo'lsa ko'rinmas yordamchi (yumshoq ulaydi, uzatmani o'zi almashtiradi, motorni o'chirmaydi).
//   Shift bosilsa motor uziladi; qo'yib yuborilsa stsepleniye birdan ulanadi (mt.tash): sirpanish, silkinish va o'chib qolish
//   o'z-o'zidan, kuchlardan chiqadi. Yordamchi u tinmaguncha gazga ham, stsepleniyega ham tegmaydi.
import * as THREE from 'three';
import { heightAt } from '../../samarqand/js/terrain.js';
import { MASHINALAR, MOTOR, ODATIY, FIZIKA as F } from './sozlama.js';
import { yerOl as yerOqi, notekis } from './yer.js';                   // mashina tagidagi yer: yuzasi, qiyaligi, notekisligi

const G = 9.81, AYL = Math.PI / 30;                                       // AYL: 1 ayl/daq necha rad/s
const chek = (v, a, b) => Math.min(b, Math.max(a, v));
const yaqinlash = (v, maqsad, qadam) => v < maqsad ? Math.min(maqsad, v + qadam) : Math.max(maqsad, v - qadam);

// kalit: MASHINALAR dagi nom; hodisa: { chiq(nom, malumot) } yoki null.
export function mashinaQur(kalit0, env, T, hodisa = null) {
  let kalit = MASHINALAR[kalit0] ? kalit0 : ODATIY, S = MASHINALAR[kalit];
  const chiq = (nom, malumot) => { if (hodisa) hodisa.chiq(nom, malumot); };

  // ---------- holat ----------
  const h = {
    x: 0, y: 0, yon: 0, vx: 0, vy: 0,
    vf: 0, vl: 0, tezlik: 0,          // oldinga va o'ngga tezlik, umumiy tezlik (m/s)
    rul: 0, gaz: 0, burchak: 0,       // silliqlangan rul (-1..1), gaz (0..1), g'ildirak burchagi (rad)
    aYon: 0, aBoy: 0,                 // yon (o'ngga musbat) va bo'ylama tezlanish (m/s²)
    zarbaAyl: 0,                      // devorga urilishdan qolgan aylanish (rad/s)
    tegyapti: false,
    yolda: true,                      // mashina markazi chizilgan yo'l qoplamasi ustidami
    aylanish: 0, aylanishNisbat: 0,   // motor: ayl/daq; 0 salt .. 1 eng yuqori
    uzatma: 0,                        // -1 orqaga, 0 bo'sh, 1..5
    qolTormoz: 0,                     // qo'l tormozi: 0 tushirilgan, 1 to'liq tortilgan
    stsepleniye: 0,                   // 0 uzilgan .. 1 ulangan
    ochgan: false,                    // motor o'chgan
    gazPedal: 0, tormozPedal: 0,      // haqiqatda bosilgan pedal (orqaga yurishda S klavishi gaz pedali bo'ladi)
    sirpanish: { old: 0, orqa: 0 },   // g'ildirak sirpanishi, 0..1 (0,2 dan oshsa chiyillaydi)
    yonSirpanish: 0,                  // yonga sirpanish, 0..1
    aylTezlik: 0,                     // burilish tezligi (rad/s, chapga musbat)
    dumBurchak: 0,                    // orqa o'q yo'nalishi bilan harakat orasidagi burchak (rad): dum qancha chiqqan, musbat = dum chapga chiqqan
    sirp: { old: 0, orqa: 0 },        // shinaning yon sirpanish burchagi, cho'qqisiga nisbatan (1 = eng kuchli tutadigan burchak, 1 dan katta: sirpanyapti). Musbat: shina o'ngga sirpanyapti (kuchi chapga)
    harakatYon: 0,                    // mashina ketayotgan yo'nalish tumshug'iga nisbatan (rad, musbat = o'ngga). 1 m/s dan sekinda 0
    kuzovYon: 0, kuzovBoy: 0,         // kuzovning prujinadagi og'ishi (rad): yonga (musbat = o'ngga engashgan) va uzunasiga (musbat = tumshug'i ko'tarilgan)
    ogish: 0,                         // butun mashinaning og'ishi (rad): musbat = o'ngga (chap g'ildiraklari havoda), manfiy = chapga. 1,57: yonboshida
    agdarilgan: false,                // yonboshiga yiqilgan: R turg'azadi
    yuk: [1, 1, 1, 1],                // g'ildirak yuklari, tekis turgandagiga nisbatan: old chap, old o'ng, orqa chap, orqa o'ng (0: havoda)
    yerda: [true, true, true, true],  // qaysi g'ildirak yerga tegib turibdi (shu tartibda)
    ogishTez: 0,                      // og'ish tezligi (rad/s, musbat = o'ngga)
    qaytmas: 0,                       // qaytmas nuqtaga nisbat: 0 to'rt g'ildirakda, 1: yon kuch shu lahzada yo'qolsa ham yiqiladi (og'ish va uning tezligi, energiya hisobida)
  };
  const st = { toqnashuv: 0, engKuchli: 0, zarba: 0, xabar: 0, ichkari: 0, masofa: 0, oxirgiTegish: -1, bordyur: 0, tiqilish: 0, ochish: 0, kotarilish: 0, aganish: 0 };
  const muhit = { qarshilik: 1, tutish: 1, tormoz: 1 };                    // atrof-muhit ko'paytiruvchilari (suv, qum): hammasi 1
  // Motor va g'ildirakning ichki holati. w: motor, wt: tortuvchi o'q, we: ergashuvchi o'q (rad/s); ul: stsepleniye ulanishi;
  // wq: uzatma qutisining g'ildirak tomonidagi aylanishi (rad/s), buk: yarim o'qning buralishi (rad); tash: Shift qo'yib yuborilgan (yordamchi aralashmaydi),
  // tinch: sirpanish tugaganidan beri o'tgan vaqt; ochgV: motor o'chganidan beri o'tgan vaqt; almash: uzatma almashishiga qolgan vaqt; aS: silliqlangan bo'ylama tezlanish.
  const mt = { w: 0, wt: 0, we: 0, wq: 0, buk: 0, ul: 0, tash: false, tashV: 0, ustaV: 0, tinch: 0, ochgV: 9, usta: false, almash: 0, almashJami: 1, almashGa: 0, kesik: false, starter: 0, pedal: false, turish: 9, blok: 0, bosh: 0, gazS: 0, almashV: 9, aS: 0, dum: 0, sirV: 0, teskari: false, siltan: 0, dw: 0, oyoq: 0 };
  let turtki = 0;                     // stsepleniye birdan ulanishidan qolgan turtki: orqasi cho'kadi (osma())
  // o'qlarning yuki va kuchi (N): Nold, Norqa; kold, korqa: yuk sezgirligi va og'ish bilan qolgan tutish ulushi; bold, borqa: yon kuchdan bo'ylama kuchga
  // qolgan ulush; dif: ochiq differensial; gaz: burilishda qolgan gaz ulushi; Lt: yonga ko'chgan yuk (chapga musbat)
  const Y = { Nold: 0, Norqa: 0, kold: 1, korqa: 1, bold: 1, borqa: 1, dif: 1, gaz: 1, Lt: 0, FxO: 0, FxQ: 0, FyO: 0, FyQ: 0, sO: 0, sQ: 0, sOi: 0, kO: 1, kQ: 1, silk: 0 };
  // Kuzov prujinada (osma()): z ko'tarilishi (m), yon o'ngga engashishi, boy tumshug'i tushishi (rad): g'ildiraklar turgan tekislikka nisbatan. zV, yonV, boyV: shu tomonlarga tezligi,
  // yerga nisbatan. Yuk ham, rasm ham shundan. eO: oldingi qadamdagi joyi (chiz() ikki qadam orasini silliq chizadi)
  const egil = { yon: 0, yonV: 0, boy: 0, boyV: 0, z: 0, zV: 0 }, eO = { yon: 0, boy: 0, z: 0 };
  // Yo'l to'rt g'ildirak tagida (yolOl()): o'rtacha balandligi (m), yonga va uzunasiga qiyaligi (rad, ishorasi egil niki), bur: old va orqa o'q yon qiyaligining farqi; V: tezliklari.
  // dY, dB, dZ: amortizatorlarning tezligi; tik: kuzovning tik tezlanishi yukni necha barobar qilgani; motor: joyida gaz berilganda motor chayqatgan burchak
  const yol = { z: 0, yon: 0, boy: 0, bur: 0, zV: 0, yonV: 0, boyV: 0, burV: 0, dY: 0, dB: 0, dZ: 0, tik: 1, motor: 0 };
  const qop = [0.14, 0.14, 0.14, 0.14], qopO = [0.14, 0.14, 0.14, 0.14];      // g'ildirak tagidagi qoplama balandligi (m): old chap, old o'ng, orqa chap, orqa o'ng; hozir va oldingi qadamda
  // Bordyur (faqat T.yuza bor sahifada): har g'ildirak yonidagi qirra. yaqin: qirra topildi; bor: g'ildirak hozir undan o'tyapti; (nx, ny): baland tomonga birlik vektor; b: pog'ona; ab: g'ildirak yoyining yarim eni; uz: shu
  // yoy yerda necha metrga cho'ziladi (qirraga tik); d: yoydagi o'rni (ab dan katta: hali tegmagan, 0: tepada); cu, su: dumalash yo'nalishi; c: u qirraga qancha tik (1: tik, 0: qirra bo'ylab); z: yuzaning o'zi, nf: silliqlangan
  // notekislik. BK: qirralarning mashinaga kuchi (m/s², oldinga va o'ngga; rad/s², chapga), a: og'diradigan yon tezlanish, zax: hali berilmagan turtki (m/s), hod: oxirgi «bordyur» hodisasidan beri (s), silt: rulning siltangani (rad)
  // Faqat rasm uchun, yuk va kuchlarga tegmaydi: fizika shinani 6 sm yarim en bilan hisoblaydi, modelniki 7-9 sm. sur: rasm toshdan shuncha suriladi (m, ko'pi 4 sm), g'ildirakning yoni toshga kirmaydi; qopK: yelkasi past labda turgan g'ildirakning balandligi
  const qopK = [0.14, 0.14, 0.14, 0.14], qopKO = [0.14, 0.14, 0.14, 0.14], sur = { x: 0, y: 0, xO: 0, yO: 0 }, bqK = { qirra: false };
  const bq = [0, 1, 2, 3].map(() => ({ yaqin: false, bor: false, nx: 1, ny: 0, b: 0, d: 0, ab: 1, uz: 1, cu: 1, su: 0, c: 1, z: 0.14, nf: 0 })), BK = { bor: false, f: 0, l: 0, w: 0, a: 0, zax: 0, rul: 0, hod: 9, silt: 0 };
  const ob = { a: 0, v: 0 };          // kuzovning cho'kishi bo'ylama tezlanish birligida (m/s²): old va orqa o'q yuki shu bilan ko'chadi
  const os = { a: 0, v: 0 };          // kuzovning og'ishi yon tezlanish birligida (m/s²): chap va o'ng yuk shu bilan ko'chadi
  const ag = { sil: 0, pO: 0, pC: 0, t: 0, th: 0, w: 0, q: 0, bildi: false, yotdi: false };      // og'ish: t tomoni (1 o'ngga, -1 chapga, 0 yerda), th burchagi, w tezligi, q yer bosimi
  let om = 0;                         // burilish tezligi (rad/s, chapga musbat)
  const oldingi = { x: 0, y: 0, yon: 0, ogish: 0 }, yaxshi = { x: 0, y: 0, yon: 0 };
  const tegish = { nx: 0, ny: 0, chuqur: 0 }, orta = { x: 0, y: 0 };

  // ---------- mashinaga qarab hisoblanadigan sonlar ----------
  // To'qnashuv shakli: o'q bo'ylab uchta katta doira (old, o'rta, orqa) va to'rt burchakda kichik doira.
  // Har doira: [oldinga siljish, chapga siljish, radius]. Burchak doiralari bo'lmasa, qiya urilganda burchak devorga 0,3 m kirib qoladi.
  let R = 0, DOIRA = [], inersiya = 1, D = null, qadamN = 0;
  function hisobla() {
    R = S.en / 2 + 0.05;
    const RB = 0.3, bo = S.uzunlik / 2 - RB, bc = S.en / 2 - RB;
    DOIRA = [[S.uzunlik / 2 - R, 0, R], [0, 0, R], [-(S.uzunlik / 2 - R), 0, R], [bo, bc, RB], [bo, -bc, RB], [-bo, bc, RB], [-bo, -bc, RB]];
    inersiya = (S.uzunlik * S.uzunlik + S.en * S.en) / 12;                 // aylanish radiusi kvadrati (m²)
    const q = MOTOR.quvvatKopaytma * MOTOR.foydali, wP = S.quvvatAyl * AYL;
    D = {
      M: S.ogirlik + MOTOR.haydovchi,
      Tm: S.moment * q, wT: S.momentAyl * AYL, wP, dT: Math.max(0, S.moment - S.quvvat * 1000 / wP) * q,
      wSalt: S.saltAyl * AYL, wMax: S.engYuqoriAyl * AYL, wOch: MOTOR.ochishAyl * AYL, wPast: MOTOR.pastAyl * AYL,
      wA: S.saltAyl * AYL * 1.25, wB: S.ulanishAyl * AYL,
      Jt: 1.4 * S.gildirakOgirlik * S.gildirak * S.gildirak,               // bitta o'qdagi ikki g'ildirak (0,7·m·r² dan)
      a: S.baza * (1 - S.ogirlikOld), b: S.baza * S.ogirlikOld,            // og'irlik markazidan old va orqa o'qqacha (m)
      c: S.baza * (S.ogirlikOld - 0.5),                                    // og'irlik markazi chizilgan markazdan shuncha metr oldinda
      kYon: inersiya * F.burilishInersiya,                                 // burilish inersiyasi / massa (m²)
      hs: S.ogirlikMarkazi * (1 / (1 - F.osma) - 1) / G,                   // yon tezlanishning har 1 m/s² ida og'irlik markazi shuncha metr tashqariga suriladi (osma egiladi)
      kOg: (S.en * S.en + S.balandlik * S.balandlik) / 12 + S.izEni * S.izEni / 4 + S.ogirlikMarkazi * S.ogirlikMarkazi,      // tashqi g'ildiraklar chizig'i atrofidagi inersiya / massa (m²)
      B: Math.tan(Math.PI / (2 * F.shakl)),                                // shina egri chizig'i: cho'qqisi 1 da (qor.js ham shuni almashtiradi)
      cO: Math.tan(S.shina.old[1] * Math.PI / 180), cQ: Math.tan(S.shina.orqa[1] * Math.PI / 180),      // old va orqa shina cho'qqisining sirpanish burchagi (tangensi)
    };
    // kuzov prujinasi yonga, uzunasiga va tik: b qattiqligi (1/s²), k so'nishi (1/s), t = k / b (s)
    const O = S.ogish, prujina = ([f, z]) => { const w = 2 * Math.PI * f; return { b: w * w, k: 2 * z * w, t: 2 * z / w }; };
    D.pYon = prujina([O.chastota, O.sonish]); D.pBoy = prujina(O.boy || [O.chastota, O.sonish]); D.pTik = prujina(O.tik || [O.chastota, O.sonish]);
  }
  hisobla();
  const nisbat = u => u > 0 ? S.uzatmalar[u - 1] * S.asosiy : u < 0 ? -S.orqaUzatma * S.asosiy : 0;
  // To'liq gazdagi moment (N·m): ikki ma'lum nuqta (eng katta moment va eng katta quvvat) orasidan o'tadigan egri chiziq.
  const toliq = w => { const u = w <= D.wT ? (D.wT - w) / D.wT : (w - D.wT) / (D.wP - D.wT); return Math.max(0, D.Tm - (w <= D.wT ? D.Tm * MOTOR.pastMoment : D.dT) * u * u); };
  const uzatmaQoy = ga => { if (ga === h.uzatma) return; const dan = h.uzatma; h.uzatma = ga; chiq('uzatma', { dan, ga }); };

  function motorTikla() {
    Object.assign(mt, { w: D.wSalt, wt: 0, we: 0, wq: 0, buk: 0, ul: 0, tash: false, tashV: 0, tinch: 0, ochgV: 9, usta: false, almash: 0, kesik: false, starter: 0, turish: 9, blok: 0, bosh: 0, gazS: 0, almashV: 9, aS: 0, dum: 0, sirV: 0, teskari: false, siltan: 0, dw: 0, oyoq: 0 });
    h.uzatma = 0; h.ochgan = false; h.stsepleniye = h.qolTormoz = 0; h.gazPedal = h.tormozPedal = 0; h.sirpanish.old = h.sirpanish.orqa = h.yonSirpanish = 0;
    korsat();
  }
  function korsat() {
    h.aylanish = mt.w / AYL; h.aylanishNisbat = chek((mt.w - D.wSalt) / (D.wMax - D.wSalt), 0, 1); h.stsepleniye = mt.ul;
  }
  function qoy(x, y, yon) {
    h.x = oldingi.x = yaxshi.x = x; h.y = oldingi.y = yaxshi.y = y; h.yon = oldingi.yon = yaxshi.yon = yon;
    h.vx = h.vy = h.vf = h.vl = h.tezlik = h.rul = h.gaz = h.burchak = h.aYon = h.aBoy = h.zarbaAyl = 0;
    h.tegyapti = false; turgiz();
    h.yolda = T.yolda ? T.yolda(x, y) : true;
    motorTikla();
  }
  // Boshqa mashinaga o'tish: o'lcham, to'qnashuv shakli, motor. Kamera, avtopilot va T.balandlikQoy 'mashina' hodisasida yangilanadi (main.js).
  function sozla(yangi) {
    if (!MASHINALAR[yangi]) return false;
    kalit = yangi; S = MASHINALAR[yangi];
    hisobla(); motorTikla(); turgiz(); h.vx = h.vy = h.vf = h.vl = h.tezlik = 0;
    if (!modelBor) qutiYasa();
    chiq('mashina', { kalit });
    return true;
  }
  // to'rt g'ildirakda, tinch turgan holat (qoy, boshqa mashina)
  function turgiz() {
    om = turtki = 0; os.a = os.v = ob.a = ob.v = 0; Object.assign(ag, { t: 0, th: 0, w: 0, q: 0, bildi: false, yotdi: false });
    egil.yon = egil.yonV = egil.boy = egil.boyV = egil.z = egil.zV = eO.yon = eO.boy = eO.z = h.kuzovYon = h.kuzovBoy = 0; yol.tik = 1; yol.dY = yol.dB = yol.dZ = yol.motor = 0; yolOl(0); BK.bor = false; BK.f = BK.l = BK.w = BK.a = BK.zax = BK.silt = 0; BK.hod = 9;
    h.aylTezlik = h.dumBurchak = h.ogish = oldingi.ogish = h.sirp.old = h.sirp.orqa = h.harakatYon = 0; h.agdarilgan = false; h.yuk.fill(1); h.yerda.fill(true); h.ogishTez = h.qaytmas = 0; rulV = boshRul = panjaT = bosK = silkT = silkK = Y.silk = 0; ozDum = silkD = false; almT = 9;
    Object.assign(Y, { kold: 1, korqa: 1, bold: 1, borqa: 1, dif: 1, gaz: 1, Lt: 0, FxO: 0, FxQ: 0, FyO: 0, FyQ: 0, sO: 0, sQ: 0, sOi: 0 });
  }
  function ochir() {
    if (h.ochgan) return;
    h.ochgan = true; mt.tash = false; mt.ochgV = 0; mt.starter = 0; mt.bosh = 0.4; mt.siltan = MOTOR.siltanVaqti; st.ochish++;
    chiq('ochdi');
  }

  // ---------- haydovchining oyog'i: pedallar, uzatma, stsepleniye (har fizika qadamida bir marta) ----------
  function yordamchi(dt, kir, vf) {
    const r = S.gildirak, pedal = (kir.stsepleniye || 0) > 0.5, tez = Math.abs(vf);
    mt.turish = tez < 0.3 ? mt.turish + dt : 0;
    // qo'l tormozi: dastani tortishga ham, tushirishga ham vaqt ketadi. Orqasi tortadigan mashinada haydovchi stsepleniyeni ham bosadi, aks holda motor o'chadi
    const qk = kir.qolTormoz || 0; h.qolTormoz = yaqinlash(h.qolTormoz, qk, dt / MOTOR.qolTormozVaqti[qk > h.qolTormoz ? 0 : 1]);
    if (h.qolTormoz > 0.3 && S.yuritma === 'orqa' && !pedal) mt.bosh = Math.max(mt.bosh, 0.15);
    if (mt.usta && !mt.tash && (h.uzatma !== 1 || mt.turish > 0.3)) mt.usta = false;
    // orqaga yurish: to'xtab turib tormoz bosilsa, shu klavish orqaga gaz bo'ladi
    if (mt.teskari) { if (vf > 0.3 || kir.gaz > 0 && vf > -0.3 || kir.tormoz === 0 && tez < 0.3) mt.teskari = false; }
    else if (kir.tormoz > 0 && kir.gaz === 0 && (vf < -0.3 || mt.turish > MOTOR.orqagaKutish)) mt.teskari = true;
    // tormoz pedali bir zumda oxirigacha bosilmaydi: qisqa bosish yengil tormoz bo'ladi (burilishda dumni shu bilan bo'shatsa bo'ladi)
    mt.oyoq = yaqinlash(mt.oyoq, kir.tormoz, dt * F.tormozOyoq[kir.tormoz > mt.oyoq ? 0 : 1]);
    let gaz, tor;
    if (mt.teskari) { gaz = vf > -S.orqaTez ? kir.tormoz * 0.8 : 0; tor = 0; if (kir.gaz > 0) { gaz = 0; tor = kir.gaz; } }
    else if (vf < -0.3) { tor = Math.max(kir.tormoz, kir.gaz); gaz = 0; }
    else { tor = mt.oyoq; gaz = kir.tormoz > 0 && !pedal ? 0 : h.gaz; }          // gaz va tormoz birga: tormoz ustun
    h.gazPedal = Math.min(gaz, Y.gaz); h.tormozPedal = tor;                  // burilishda oyoq pedalni Y.gaz dan ortiq bosmaydi (qadam()): motor, tovush va ekrandagi pedal shu bitta sonni ko'radi
    mt.blok = tor > 0.6 && tez > 3 ? mt.blok + dt : 0;
    mt.gazS += (gaz - mt.gazS) * (1 - Math.exp(-dt / (gaz > mt.gazS ? 0.25 : 1.5)));
    mt.almashV += dt; mt.bosh = Math.max(0, mt.bosh - dt); mt.siltan = Math.max(0, mt.siltan - dt); mt.ochgV += dt;

    // starter: motor o'chgan, haydovchi gaz so'rayapti
    if (h.ochgan && mt.starter <= 0 && gaz > 0.05 && mt.siltan <= 0) { mt.starter = S.starterVaqti; chiq('starter', { holat: 'boshlandi' }); }
    if (mt.starter > 0) {
      mt.starter -= dt;
      if (mt.starter <= 0) { mt.starter = 0; h.ochgan = false; mt.w = D.wSalt * 1.35; mt.kesik = false; chiq('starter', { holat: 'tugadi' }); chiq('otOldi'); }
    }

    // Shift: bosilganda motor uziladi, qo'yib yuborilganda birdan ulanadi
    if (pedal && !mt.pedal) { mt.tash = false; if (mt.almash > 0) { mt.almash = 0; uzatmaQoy(mt.almashGa); } }
    // kir.yumshoq: oyna fokusdan chiqqan (boshqaruv.js), bu tashlash emas: yordamchi yumshoq davom ettiradi
    if (!pedal && mt.pedal && !kir.yumshoq && !h.ochgan && mt.starter <= 0 && h.uzatma !== 0) {
      // usta: shu qo'zg'alish oxirigacha (1-uzatmada) gaz ham haydovchining o'zida, yordamchi kamaytirmaydi
      mt.tash = mt.usta = true; mt.tashV = mt.ustaV = mt.tinch = 0; turtki = 0.4 + 0.6 * h.aylanishNisbat;
    }
    mt.pedal = pedal; if (mt.usta) mt.ustaV += dt;
    if (mt.tash) {
      mt.tashV += dt;
      // Sirpanishni hech kim to'xtatmaydi: motorning yig'ilgan kuchi tugab, shina tutgach o'zi tugaydi. Yordamchi silkinish ham tingach qaytadi
      mt.tinch = Math.abs(mt.w - nisbat(h.uzatma) * mt.wq) < 15 && Math.abs(mt.wt * r - vf) < 0.5 ? mt.tinch + dt : 0;
      if (mt.tinch > MOTOR.tinchish[0] && mt.w > D.wB || mt.tinch > MOTOR.tinchish[1] || tor > 0 && mt.tashV > 0.1) mt.tash = false;
    }

    // uzatma
    const u = h.uzatma, vw = tez / r;                                       // yo'lga nisbatan (sirpanishsiz) g'ildirak aylanishi
    if (mt.teskari) { if (u !== -1 && tez < 1) { mt.almash = 0; uzatmaQoy(-1); } }
    else if (u < 1) { if (vf > -0.3 && (gaz > 0 || pedal || vf > 0.5)) uzatmaQoy(1); }
    else if (mt.almash > 0) {
      const oldin = mt.almash; mt.almash -= dt;
      if (oldin > mt.almashJami * 0.55 && mt.almash <= mt.almashJami * 0.55) uzatmaQoy(mt.almashGa);
      if (mt.almash <= 0) mt.almash = 0;
    } else {
      const tepa = D.wMax * (S.almash[0] + (S.almash[1] - S.almash[0]) * mt.gazS), w1 = vw * nisbat(u);
      if (pedal) { while (h.uzatma > 1 && vw * nisbat(h.uzatma - 1) < D.wMax * 0.5) uzatmaQoy(h.uzatma - 1); }
      else if (u < 5 && w1 > tepa && gaz > 0.05 && Math.abs(mt.wt * r - vf) < 1.5 && mt.almashV > 0.25) { mt.almash = mt.almashJami = S.almashVaqti; mt.almashGa = u + 1; mt.almashV = 0; }
      else if (u > 1 && vw * nisbat(u - 1) < tepa * MOTOR.almashPast && mt.almashV > 0.35) {
        let g2 = u - 1; while (g2 > 1 && vw * nisbat(g2 - 1) < tepa * MOTOR.almashPast) g2--;
        if (tez < 1.5) { uzatmaQoy(g2); } else { mt.almash = mt.almashJami = S.almashVaqti * 0.75; mt.almashGa = g2; mt.almashV = 0; }
      }
    }
    if (mt.turish > 0.6 && gaz === 0 && !pedal && !mt.teskari && tor === 0 && h.uzatma !== 0 && !mt.tash && !(h.ochgan && mt.ochgV < MOTOR.ochganUzatmada)) uzatmaQoy(0);

    // stsepleniye ulanishi: yordamchi markazdan qochma mufta kabi: motor aylanishi oshgan sari qattiqroq ulaydi, past aylanishda uzadi
    if (pedal || h.ochgan && mt.ochgV > MOTOR.ochganUzatmada || mt.starter > 0 || h.uzatma === 0) mt.ul = yaqinlash(mt.ul, 0, dt / MOTOR.bosish);
    else if (h.ochgan) mt.ul = 1;                                            // endi o'chdi: uzatmada qoldi, mashina yarim o'q prujinasida silkinib to'xtaydi
    else if (mt.tash) mt.ul = yaqinlash(mt.ul, 1, dt / MOTOR.tashlash);
    else if (mt.bosh > 0) mt.ul = yaqinlash(mt.ul, 0, dt / MOTOR.bosish);
    else if (mt.almash > 0) mt.ul = mt.almash > mt.almashJami * 0.45 ? yaqinlash(mt.ul, 0, dt / MOTOR.bosish) : yaqinlash(mt.ul, 0.75, dt / (mt.almashJami * 0.45));
    else { const x = chek((mt.w - D.wA) / (D.wB - D.wA), 0, 1); mt.ul = yaqinlash(mt.ul, x * x, dt / 0.12); }
  }

  // Shina tutishi (0..1): sekin sirpanganda to'liq, tez sirpanganda pasayadi. haydash: g'ildirak yerdan tez; aks holda tormozda qulflangan.
  const shina = (sirp, haydash) => { const past = haydash ? S.sirpanishTutish : MOTOR.qulfTutish; return 1 - (1 - past) * chek((sirp - 0.4) / (MOTOR.sirpanishToliq - 0.4), 0, 1); };
  const sirpKor = (vg, v) => {                                             // ko'rinadigan va eshitiladigan sirpanish, 0..1
    const s = v >= 0 ? vg - v : v - vg;
    if (s > 0.25) return Math.min(1, Math.pow((s - 0.25) / MOTOR.sirpanishKor, 0.6));
    return s < -0.15 ? chek(-s / Math.max(Math.abs(v), 2.5), 0, 1) : 0;
  };

  // ---------- motor, stsepleniye, g'ildiraklar va bo'ylama harakat: mayda bo'laklarda. Yangi oldinga tezlikni qaytaradi ----------
  function zanjir(dt, v) {
    const N = MOTOR.bolak, ds = dt / N, r = S.gildirak, M = D.M, Je = S.inersiya, Jt = D.Jt, Jq = MOTOR.qutiInersiya, kQ = MOTOR.oqBikrlik, cQ = MOTOR.oqSonish, u = h.uzatma, ig = nisbat(u);
    const orqaTortadi = S.yuritma === 'orqa', gaz0 = h.gazPedal, tor = h.tormozPedal;
    // o'qlarning yuki yuklar() da hisoblangan; yon kuch band qilgan ulush ayirilgan (umumiy tutish doirasi)
    const mu = S.tutishBoy * muhit.tutish, Fo = mu * Y.Nold * Y.kold * Y.bold, Fq = mu * Y.Norqa * Y.korqa * Y.borqa;
    const Ft = orqaTortadi ? Fq : Fo, Fe = orqaTortadi ? Fo : Fq;
    const tOld = S.tormozOld, tJami = S.tormoz * muhit.tormoz * tor, tT = tJami * (orqaTortadi ? 1 - tOld : tOld), tE = tJami - tT;
    const aS = 1 / Je + ig * ig / Jq, aE = r * r / Jt + 1 / M;                // bog'lanishlarning teskari massasi: stsepleniye, shina
    const almashyapti = mt.almash > 0, wYangi = Math.abs(v) / r * Math.abs(nisbat(almashyapti && u !== mt.almashGa ? mt.almashGa : u));
    const w0 = mt.w, qolB = h.qolTormoz * S.qolTormozKuch * M * G * (1 - S.ogirlikOld) * r * ds / Jt;      // qo'l tormozi: bitta bo'lakda orqa g'ildirakdan oladigan aylanishi
    let w = mt.w, wt = mt.wt, we = mt.we, wq = mt.wq, buk = mt.buk, jt = 0, je = 0;                   // jt, je: tortuvchi va ergashuvchi o'q yerdan olgan bo'ylama turtki (N·s)
    // tormoz kuchi bitta o'q uchun: avval qisqa qulflanish (iz, chiyillash), keyin haydovchi oyog'ini sal bo'shatadi: rul yo'qolmaydi
    // orqa o'q oyoq tormozida qulflanmaydi: zavod sozlamasida avval old g'ildirak qulflanadi, aks holda burilishda tormoz bosgan mashina aylanib ketadi
    // burilayotganda qulflatmaydi: qulflangan old g'ildirak burmaydi (to'g'ri yo'lda birdan bosilsa S.blokVaqti qulflanadi)
    const qulfla = mt.blok > 0 && mt.blok < S.blokVaqti && Y.sO < F.blokRulda;
    const tormoz = (soralgan, kuch, vg, orqa) => {
      if (soralgan <= 0) return 0;
      if (orqa) return Math.min(soralgan, kuch * MOTOR.orqaTormoz);
      const s = (Math.abs(v) - Math.abs(vg)) / Math.max(Math.abs(v), 1);
      if (qulfla) return Math.min(soralgan, kuch * 1.9);
      return Math.min(soralgan, kuch * (s > 0.14 ? 0.3 : 0.95 - F.tormozRulda * Math.min(1, Y.sO)));
    };
    for (let i = 0; i < N; i++) {
      // motor momenti: gaz, ichki ishqalanish, salt aylanishni ushlash, cheklovchi
      let Tm;
      if (h.ochgan) {
        if (mt.starter > 0) { w += (MOTOR.starterAyl * AYL - w) * Math.min(1, ds * 25); Tm = 0; }
        else Tm = -Math.min(w * Je / ds, D.Tm * MOTOR.ochganMoment);
      } else {
        if (w > D.wMax) mt.kesik = true; else if (w < D.wMax * 0.97) mt.kesik = false;
        let gaz = gaz0;
        if (almashyapti) gaz = mt.almash > mt.almashJami * 0.3 ? 0 : gaz;
        else if (!mt.pedal && (!mt.tash && !mt.usta || mt.ustaV > S.tashGaz))                            // yordamchi yumshoq qo'zg'atadi va sirpantirmaydi: bu haydovchining oyog'i, Shift bilan ustalik qilinsa u aralashmaydi
          gaz *= (1 - chek((Math.abs(wt * r - v) - 0.5) / 1.6, 0, 0.9)) * (u === 1 ? S.yumshoq + (1 - S.yumshoq) * chek(Math.abs(v) / 8, 0, 1) : 1);
        if (mt.kesik) gaz = 0;
        Tm = gaz * toliq(w) - (1 - gaz) * D.Tm * (MOTOR.ishqalanish[0] + MOTOR.ishqalanish[1] * w / D.wMax);
        if (w < D.wSalt) Tm += D.Tm * (mt.tash ? MOTOR.saltKuch : 0.6) * Math.min(1, (D.wSalt - w) / (0.2 * D.wSalt));
        if (almashyapti && mt.ul < 0.2) w += (Math.max(wYangi, D.wSalt) - w) * Math.min(1, ds / 0.1);   // yangi uzatmaga aylanish moslanadi
      }
      w = Math.max(0, w + Tm * ds / Je);
      // tormoz g'ildiraklarni to'xtatadi
      if (tor > 0) {
        const b1 = tormoz(tT, Ft, wt * r, orqaTortadi) * r * ds / Jt, b2 = tormoz(tE, Fe, we * r, !orqaTortadi) * r * ds / Jt;
        wt = wt > 0 ? Math.max(0, wt - b1) : Math.min(0, wt + b1); we = we > 0 ? Math.max(0, we - b2) : Math.min(0, we + b2);
      }
      // qo'l tormozining trosi faqat orqa g'ildiraklarga boradi. Yuk rostlagichi yo'q: to'liq tortilsa ular qulflanadi, dumi sirpanadi
      if (qolB > 0) { if (orqaTortadi) wt = yaqinlash(wt, 0, qolB); else we = yaqinlash(we, 0, qolB); }
      // havo va dumalash qarshiligi
      v += yer.gx * ds;                                                      // qiyalik tortadi
      const qar = (S.havo * v * v / M + MOTOR.dumalash * G + yer.qar + (gaz0 === 0 && !mt.tash && Math.abs(v) < 3 ? MOTOR.sekinTinish : 0)) * muhit.qarshilik * ds;
      v = v > 0 ? Math.max(0, v - qar) : Math.min(0, v + qar);
      // yarim o'q: uzatma qutisi bilan g'ildirak orasidagi prujina
      const Mq = kQ * buk + cQ * (wq - wt);
      wq -= Mq * ds / Jq; wt += Mq * ds / Jt;
      // stsepleniye: motor bilan uzatma qutisini tenglashtiradi, o'tkaza oladigan momenti cheklangan
      if (ig !== 0) { const c = MOTOR.mufta * D.Tm * mt.ul * ds, p = chek((w - ig * wq) / aS, -c, c); w = Math.max(0, w - p / Je); wq += ig * p / Jq; }
      // tortuvchi shina
      const sv = wt * r - v, hay = v >= 0 ? sv > 0 : sv < 0, cT = Ft * (hay ? Y.dif : 1) * shina(Math.abs(sv), hay) * ds, p2 = chek(sv / aE, -cT, cT);
      wt -= r * p2 / Jt; v += p2 / M; jt += p2;
      buk += (wq - wt) * ds;                                                 // ikkala bog'lanishdan keyingi tezliklar bilan: aks holda prujina sun'iy so'nadi
      // ergashuvchi o'q
      const se = we * r - v, cE = Fe * shina(Math.abs(se), v >= 0 ? se > 0 : se < 0) * ds, p = chek(se / aE, -cE, cE);
      we -= r * p / Jt; v += p / M; je += p;
      if (!h.ochgan) { if (mt.tash) { if (w < D.wOch) ochir(); } else if (w < D.wPast) w = D.wPast; }
    }
    // tormozda to'liq to'xtash: juda sekinda g'ildirak inersiyasi yetmaydi, mashina ushlab qolinadi
    if (tor > 0 && Math.abs(v) < 1.2) { v = yaqinlash(v, 0, tor * 5 * dt); wt = yaqinlash(wt, v / r, 60 * dt); we = v / r; }
    else if (h.qolTormoz > 0.5 && gaz0 === 0 && Math.abs(v) < 0.6) { v = yaqinlash(v, 0, 2.5 * dt); wt = yaqinlash(wt, v / r, 60 * dt); we = v / r; }      // to'xtagan mashinani qo'l tormozi ushlab turadi
    if (orqaTortadi) { Y.FxQ = jt / dt; Y.FxO = je / dt; } else { Y.FxO = jt / dt; Y.FxQ = je / dt; }
    mt.w = w; mt.wt = wt; mt.we = we; mt.wq = wq; mt.buk = buk; mt.dw += ((w - w0) / dt - mt.dw) * Math.min(1, dt * 20);
    const st1 = sirpKor(wt * r, v), se1 = sirpKor(we * r, v), sil = 1 - Math.exp(-dt / 0.035), H = h.sirpanish;
    const so = orqaTortadi ? se1 : st1, sq = orqaTortadi ? st1 : se1;
    H.old += (so - H.old) * sil; H.orqa += (sq - H.orqa) * sil;
    if (H.old < 0.005) H.old = 0; if (H.orqa < 0.005) H.orqa = 0;
    return v;
  }

  // ---------- uzatma turi ----------
  // oyoq: pedallar va uzatma (har qadamda), zanjir: motordan yergacha bo'ylama kuch (yangi oldinga tezlikni qaytaradi, Y.FxO va Y.FxQ ni yozadi).
  // 'avtomat' va 'elektr' keyin shu yerga o'z juftligi bilan qo'shiladi: qolgan fizika uzatmani bilmaydi.
  const QUTI = { mexanik: { oyoq: yordamchi, zanjir } };
  const quti2 = () => QUTI[S.uzatmaTuri] || QUTI.mexanik;

  // ---------- rul: klavish burchak emas, qo'lning harakati ----------
  // Klavish bosilsa qo'l rulni F.qolTez tezligigacha tezlashib buradi (F.qolTezlan: qisqa bosish kichik to'g'rilash bo'ladi; g'ildirakka S.rulNisbat marta kam yetadi: Matizniki tez, Nexianiki sekin), qo'yib yuborilsa old g'ildirak o'zi yurayotgan tomonga qaytadi (kaster): tekis yo'lda markazga, dum
  // chiqqan bo'lsa o'sha tomonga. Haqiqiy haydovchi shina chegarasini qo'li bilan sezadi, klavishda bu sezgi yo'q: uning o'rniga ikki usul bor (F.rulUsul):
  //   'sezgi' (odatiy): old shina cho'qqi burchagiga yaqinlashgan sari qo'l sekinlashadi (F.rulChegara). To'xtamaydi: uzoq bosilsa cho'qqidan o'tib ketadi. Faqat klavish
  //        sirpanishni oshirayotgan tomonda: teskari burib qutqarishga xalaqit bermaydi. Bu haydovchi sezgisining o'rni, haqiqiy kuch emas (yordam);
  //   'chin' (&rul=chin): shinaning tekislovchi momenti rulni og'irlashtiradi: chegaraning 60-65 foizida eng og'ir, chegarada yengillashadi (haqiqiy rul shunday, lekin
  //        klavishda bu sezilmaydi va mashina chegaradan sakrab o'tib ketadi).
  // Ikkalasida ham rul to'liq burchakkacha boraveradi, boshqa cheklov yo'q.
  const moment = f => Math.min(1, f * (1 - 0.8 * f * f) / 0.43);             // tekislovchi moment: f = yon kuch / chegara; 0,65 da eng katta (1), 1 da 0,47
  // Tez yo'lda W va burilish klavishi birga bosiq turganda qo'l dumni ham sezadi (F.qolDum, S.qolDum): old shinani cho'qqisigacha olib bormay ushlaydi, kuzov yo'ldan tez aylanayotgan
  // paytda rulni shunga yarasha bo'shatib turadi. Usiz ikkala o'q birga to'yinadi: burilish 1,5-2,4 s da yarmigacha so'nib, keyin yana ko'tariladi. O'yinchi boshqa
  // narsa qilsa (gazni qo'ydi, S, qo'l tormozi, teskari yoki qo'yilgan klavish) bu shu zahoti yo'q: dum o'yinchiniki.
  let yurOld = 0, rulV = 0;              // old o'q yurayotgan tomon (rad), oldingi qadamda; g'ildirak hozir qanday tezlikda burilyapti (rad/s, o'ngga musbat)
  let boshRul = 0, ozDum = false;        // qo'l rulni qancha bo'shatib turibdi (rad); dumni o'yinchining o'zi chiqardi
  let silkT = 0, silkD = false, silkK = 0, almT = 9;      // chap-o'ng silkitish (F.qolDum.silkit): qolgan vaqti (s), dum hali qaytmadi, qo'yib berilgani (0-1), oldingi almashtirishdan beri (s)
  let bosK = 0, bosT = 0, qolYurdi = 0, panjaT = 0;      // bosilgan klavish tomoni, necha soniyadan beri, qo'l shundan beri qancha burdi (rad), turtkining hozir qolgani (rad)
  function rulQoli(dt, kir, vf, vrOld) {
    let k = kir.rul; const B = S.rulBurchak, v = Math.abs(vf), yo = Math.atan2(vrOld, Math.max(v, F.pastTez)), dyo = yo - yurOld, b0 = h.burchak; yurOld = yo;
    if (k !== 0 && Math.abs(k) < 0.999) { boshRul = Y.boshRul = panjaT = bosK = silkT = silkK = Y.silk = 0; silkD = false; h.rul = yaqinlash(h.rul, k, F.rulAniq * dt); h.burchak = h.rul * B; rulV = (h.burchak - b0) / dt; return; }      // aniq burchak so'raldi (avtopilot, keyin sensorli ekran)
    const bir = Math.PI / 180 / S.rulNisbat, sek = 1 / (1 + Math.pow(v / F.rulTez, F.rulDaraja)), nis = Math.pow(F.rulAsos / S.rulNisbat, F.rulFarq), qol = (F.qolTez[1] * nis * Math.PI / 180 * (1 - sek) + F.qolTez[0] * bir * sek) * (1 - F.qolYol[2] * chek((v - F.qolYol[0]) / (F.qolYol[1] - F.qolYol[0]), 0, 1)), yurish = chek(v / 5, 0, 1);
    const qayt = F.qolTez[0] * bir * (F.rulErkin[0] + (F.rulErkin[1] - F.rulErkin[0]) * yurish);      // qaytayotgan rul: shina va prujinasi yordam beradi
    // chertish: qo'l boshlagan harakatini F.qolEngKam soniyadan oldin to'xtata olmaydi (odam qo'lining eng qisqa harakati shuncha), narigi klavish bosilsa darrov to'xtaydi
    const Z = F.qolDum, [sl0, sl1, sl2, sl3, sl4] = Z.silkit; silkT = Math.max(0, silkT - dt); almT += dt;
    if (k !== 0 && k !== bosK) { if (om * k > sl0) { if (almT > Z.takror) silkT = sl1; else { silkT = 0; silkD = false; } almT = 0; } bosK = k; bosT = qolYurdi = panjaT = 0; if (Math.abs(h.burchak) < 0.01) rulV = 0; } else if (k === 0 && bosK !== 0) { if (bosT < F.qolEngKam) k = bosK; else bosK = panjaT = 0; }
    if (k !== 0) bosT += dt;
    const faqatGaz = kir.gaz > 0 && !(kir.tormoz > 0) && !(kir.qolTormoz > 0);
    if (k !== 0 && !faqatGaz) ozDum = true; else if (ozDum && Math.abs(h.dumBurchak) < Z.ozi) ozDum = false;
    // chap-o'ng silkitilgan dum ham o'yinchiniki: qo'l kam ushlaydi, oyoq gazni bo'shatadi (gb)
    if (silkT > 0) silkD = true; else if (silkD && Math.abs(h.dumBurchak) < Z.ozi) silkD = false;
    silkK = silkD ? 1 : Math.max(0, silkK - dt / sl2); Y.silk = silkK * (sl3 + (sl4 - sl3) * chek((v - Z.silkitTez[0]) / (Z.silkitTez[1] - Z.silkitTez[0]), 0, 1));
    const sez = faqatGaz && !ozDum && F.rulUsul !== 'chin' ? (1 - Y.silk) * Z.kuch * S.qolDum * chek((v - Z.tez[0]) / (Z.tez[1] - Z.tez[0]), 0, 1) : 0;
    if (k === 0 || h.burchak * k < 0 || boshRul * k < 0) boshRul = 0; h.burchak += boshRul - panjaT;      // shu yerdan burchak: qo'l istagani; bo'shatilgani va turtki oxirida qo'shiladi
    if (k !== 0) {
      const t = k > 0 ? 1 : -1, C = [0, 1].map(i => F.rulChegara[i] + (Z.chegara[i] - F.rulChegara[i]) * sez); C.push(F.rulChegara[2]);
      let tez = qol;
      if (h.burchak * t < 0) tez = Math.max(qayt, qol);                      // rul hali narigi tomonda
      else {
        const chin = F.rulUsul === 'chin', W = chin ? F.rulOgirTez : F.rulYukTez, og = chek((v - W[0]) / (W[1] - W[0]), 0, 1), s = -Y.sOi * t + Math.abs(boshRul) / D.cO, Q = F.rulYuk;      // s: qo'l istagan burchakda old shina qancha yuklangan (1: cho'qqi)
        if (chin) tez *= 1 - F.rulOgir * moment(Math.min(1, Math.abs(Y.FyO) / Math.max(1, Y.kO))) * og;
        else {
          const c = chek((s - C[0]) / (C[1] - C[0]), 0, 1); tez *= (1 - Q[2] * og * chek((s - Q[0]) / (Q[1] - Q[0]), 0, 1)) * (1 - C[2] * c);
          // chegarada rul qo'lda "suzadi": old g'ildirak yurayotgan tomoniga ergashadi (kaster), ya'ni qo'l burchakni emas, shinaning sirpanishini ushlab turadi
          h.burchak += dyo * c * F.rulErgash * yurish; if (h.burchak * t < 0) h.burchak = 0;
        }
      }
      // qo'lning o'zi ham birdan tezlashmaydi. Narigi tomonga burilayotgan mashinada (om * t > 0) klavish sirpanishni kamaytiradi: u yerda qo'l tezroq
      const [Q0, Q1] = F.qolQarshi, A = (F.qolTezlan[1] * nis + (F.qolTezlan[0] - F.qolTezlan[1] * nis) * sek) * Math.PI / 180 * (1 + (Q0 - 1) * chek(om * t * v / (Q1 * G), 0, 1));
      const b1 = h.burchak; rulV = t * Math.min(tez, Math.max(0, rulV * t) + A * dt);
      h.burchak = yaqinlash(h.burchak, t * B, Math.abs(rulV) * dt); qolYurdi += (h.burchak - b1) * t;
      // dq: kuzov yo'ldan qancha tez aylanyapti (rad/s): aylanish tezligi - yon tezlanish / tezlik, ya'ni dum shu tezlikda chiqyapti
      const dq = Math.max(0, -om * t - h.aYon * t / Math.max(v, F.pastTez)), e = Math.abs(boshRul), e1 = Math.min(sez * Z.bosh * dq, Math.max(0, h.burchak * t));
      boshRul = t * yaqinlash(e, e + (e1 - e) * Math.min(1, dt / Z.kech), qol * dt);
      // chertish: panja rulni darrov kichik burchakka turtadi, qo'lning o'zi keyin yetib oladi: qisqa bosish yo'qolmaydi, 0,15 s dan uzuni o'zgarmaydi
      const [tT, t0, t1] = F.qolTurtki; panjaT = t * Math.max(0, Math.min(t0 + (t1 - t0) * chek((v * 3.6 - 40) / 40, 0, 1), tT * bosT) * Math.PI / 180 - qolYurdi);
      h.burchak = chek(h.burchak - boshRul + panjaT, -B, B);
    } else {
      // yo: old o'q yurayotgan tomon. Oddiy burilishda haydovchi rulni markazga oladi, dum chiqqanda bo'shatadi
      const erkin = vf > 1 && yo * om > 0 ? chek(yo * F.rulKaster, -B, B) * yurish : 0;
      h.burchak = yaqinlash(h.burchak, erkin, qayt * dt); rulV = (h.burchak - b0) / dt;
    }
    h.rul = h.burchak / B; Y.boshRul = Math.abs(boshRul);
  }

  // ---------- yo'l: yuzasi (asfalt, plitka, tuproq) va qiyaligi. Har to'rtinchi qadamda o'qiladi ----------
  // o, q: old va orqa o'q tagidagi tutish ulushi; qar: qo'shimcha dumalash qarshiligi (m/s²); gx, gy: og'irlik kuchining oldinga va o'ngga ulushi (m/s²)
  const yer = { o: 1, q: 1, qar: 0, gx: 0, gy: 0 }, R4 = [0, 0, 0, 0], yerB = T.balandlik || heightAt;
  const yerOl = (cf, sf) => yerOqi(yer, h, S, T, cf, sf);
  // G'ildiraklar tagidagi balandlik (har qadamda): kuzov prujinasi shundan turtiladi. Shina va g'ildirakning o'zi qirrani yumshatadi: F.shinaYumshoq [s, m]. dt = 0: mashina joyiga qo'yildi
  function yolOl(dt) {
    const cf = Math.cos(h.yon), sf = Math.sin(h.yon), a = S.baza / 2, c = S.izEni / 2, kf = dt > 0 ? 1 - Math.exp(-dt / (F.shinaYumshoq[0] + F.shinaYumshoq[1] / Math.max(h.tezlik, 0.5))) : 1, r = R4;
    let sx = 0, sy = 0;
    for (let i = 0; i < 4; i++) {
      const p = i < 2 ? a : -a, q = i % 2 ? -c : c, x = h.x + cf * p - sf * q, y = h.y + sf * p + cf * q;      // g'ildirak o'rni: oldinga p, chapga q
      let y0, qk = null;
      if (T.yuza) { const E = bq[i], b1 = E.bor, z = pogona(i, x, y, cf, sf, dt); E.z += (z - E.z) * (E.bor || b1 || dt === 0 ? 1 : 1 - Math.exp(-dt / (0.004 + 0.06 / Math.max(h.tezlik, 0.5)))); E.nf += (notekis(x, y, T) - E.nf) * kf; y0 = E.z + E.nf;
        let K = E; if (!E.qirra) { pogona(i, x, y, cf, sf, dt, bqK, shinaYarim() + 0.01); K = bqK; }
        if (K.qirra) { const s = ustma(K, E.z), k = s + sx * K.nx + sy * K.ny; if (k > 0) { sx -= k * K.nx; sy -= k * K.ny; } }      // shu g'ildirakka yana qancha surilish kerak
        qk = Math.max(y0, labi(i, x, y, E) + E.nf); if (dt > 0) qk = Math.max(qk, Math.min(qopK[i], y0 + (qopK[i] - qop[i]) * Math.exp(-dt / 0.03)));
      }
      else y0 = qop[i] + ((T.qoplama ? T.qoplama(x, y) : 0.14) + notekis(x, y, T) - qop[i]) * kf;
      if (qk === null) qk = y0; qopKO[i] = dt > 0 ? qopK[i] : qk; qopK[i] = qk; qopO[i] = dt > 0 ? qop[i] : y0; qop[i] = y0; r[i] = yerB(x, y) + y0;
    }
    sur.xO = sur.x; sur.yO = sur.y; if (T.yuza) { const k = dt > 0 ? 1 - Math.exp(-dt / (sx * sx + sy * sy > sur.x * sur.x + sur.y * sur.y ? 0.006 : 0.06)) : 1; sur.x += (sx - sur.x) * k; sur.y += (sy - sur.y) * k; if (dt === 0) { sur.xO = sur.x; sur.yO = sur.y; } }
    const z = (r[0] + r[1] + r[2] + r[3]) / 4, yO = (r[0] - r[1]) / S.izEni, yQ = (r[2] - r[3]) / S.izEni, b = (r[2] + r[3] - r[0] - r[1]) / (2 * S.baza), y = (yO + yQ) / 2, bur = yO - yQ, k = dt > 0 ? 1 / dt : 0;
    yol.zV = (z - yol.z) * k; yol.yonV = (y - yol.yon) * k; yol.boyV = (b - yol.boy) * k; yol.burV = (bur - yol.bur) * k; yol.z = z; yol.yon = y; yol.boy = b; yol.bur = bur;
  }

  // ---------- bordyur: g'ildirak tosh qirrasidan yoy bo'lib o'tadi (faqat T.yuza bor sahifada) ----------
  // Gardish qirraga tekkan joyidan boshlab o'qi shu nuqta atrofida ko'tariladi (radiusi r li yoy), nuqtadek sakramaydi: chizilgan g'ildirak toshga botmaydi ham, osilib ham qolmaydi. Yonboshlab kelganda yoy yerda qisqaradi
  // (ko'pi bilan F.bordyur.yonYol gacha), shina yelkasi (F.bordyur.shina) oldinroq tegadi. Qaytaradi: g'ildirak tagidagi balandlik (m)
  const HALQA12 = Array.from({ length: 12 }, (_, k) => [Math.cos(k * Math.PI / 6), Math.sin(k * Math.PI / 6)]), QIYA35 = [[Math.cos(0.61), Math.sin(0.61)], [Math.cos(0.61), -Math.sin(0.61)]];
  const yoyB = (E, r, d) => d >= E.ab ? 0 : d <= 0 ? E.b : E.b - r + Math.sqrt(r * r - d * d);      // yoyning d joyida g'ildirak pastki tekislikdan qancha baland
  // Chizilgan shina: eni modelniki (mashinalar/<kalit>.json, shina_eni), yelkasi yumaloq. YELKA: [yarim enning ulushi, radius shuncha m kichik]
  const SHINA_ENI = { damas: 0.155, matiz: 0.145, nexia1: 0.175, nexia2: 0.185 }, YELKA = [[0.71, 0], [0.9, 0.007], [1, 0.02]], shinaYarim = () => (SHINA_ENI[kalit] || 0.165) / 2, LAB = [0, 0.05, -0.05, 0.1, -0.1];
  // Pastki nuqtasi z balandlikda turgan chizilgan g'ildirak toshga necha metr kiradi (qirraga tik, yerda o'lchangan)
  function ustma(E, z) {
    const r = S.gildirak, H = E.tepa - z; if (H < 0.004) return 0; const s = Math.sqrt(1 - E.c * E.c), w = shinaYarim(), g = H < r ? r - H : 0; let k = 0;
    for (const [u, q] of YELKA) { const R = r - q; if (R > g) k = Math.max(k, w * u * s + E.c * Math.sqrt(R * R - g * g)); }
    return chek(k - E.l1, 0, 0.04);
  }
  // Past zina (chegaradan kichik, masalan bordyur toshining ichki labi, 2 sm): g'ildirakning o'rtasi pastda, yelkasi hali tosh ustida. Qaytaradi: rasmdagi balandligi (m)
  function labi(i, x, y, E) {
    const Q = T.qoplama, w = shinaYarim() * YELKA[0][0], r = S.gildirak, q0 = Q(x, y); let k = 0;
    for (const d of LAB) for (let e = -w; e <= w; e += 2 * w) { const z = Q(x + E.cu * d - E.su * e, y + E.su * d + E.cu * e) - q0; if (z > 0.003 && z < F.bordyur.chegara) k = Math.max(k, z - r + Math.sqrt(r * r - d * d)); }
    return q0 + k;
  }
  // en: shinaning yarim eni (fizikada B.shina). Ikkinchi marta E = bqK, modelning eni bilan: fizika uchun hali uzoq, chizilgan yelka esa tegib turgan qirra (faqat rasm)
  function pogona(i, x, y, cf, sf, dt, E = bq[i], en = F.bordyur.shina) {
    const Q = T.qoplama, B = F.bordyur, r = S.gildirak, q0 = Q(x, y), cb = i < 2 ? Math.cos(h.burchak) : 1, sb = i < 2 ? Math.sin(h.burchak) : 0, cu = E.cu = cf * cb + sf * sb, su = E.su = sf * cb - cf * sb;
    const a = r * 0.92 + Math.abs(h.vx * cu + h.vy * su) * dt, w = en + Math.abs(h.vy * cu - h.vx * su) * dt, R = Math.hypot(a, w) + 0.02;      // keyingi qadamda tegadigan qirra ham ko'rinsin: tez kelgan g'ildirak uni sakrab o'tmaydi
    E.bor = E.yaqin = E.qirra = false; let lo = q0, hi = q0;
    for (let k = 0; k < 4; k++) { const p = k < 2 ? a : -a, q = k % 2 ? -w : w, z = Q(x + cu * p - su * q, y + su * p + cu * q); if (z < lo) lo = z; if (z > hi) hi = z; }
    if (hi - lo < B.chegara) return q0;
    const o = (lo + hi) / 2; let nx = 0, ny = 0;
    for (const [c, s] of HALQA12) if (Q(x + c * R, y + s * R) > o) { nx += c; ny += s; }      // baland tomon: atrofdagi baland nuqtalarning o'rtasi
    let L = Math.hypot(nx, ny); if (L < 0.5) return q0; nx /= L; ny /= L;
    const kes = (ex, ey) => { let l0 = -R, l1 = R; if (Q(x + ex * R, y + ey * R) <= o || Q(x - ex * R, y - ey * R) > o) return null; for (let k = 0; k < 9; k++) { const l = (l0 + l1) / 2; if (Q(x + ex * l, y + ey * l) > o) l1 = l; else l0 = l; } return (l0 + l1) / 2; };
    // qirraning ikki nuqtasi: undan uning aniq yo'nalishi (12 nuqtaniki 7 gradusgacha adashadi)
    const P = QIYA35.map(([c, s]) => { const ex = nx * c - ny * s, ey = ny * c + nx * s, l = kes(ex, ey); return l === null ? null : [ex * l, ey * l]; }); let l1;
    if (P[0] && P[1] && (L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1])) > 0.03) { const tx = (P[1][0] - P[0][0]) / L, ty = (P[1][1] - P[0][1]) / L, k = tx * ny - ty * nx > 0 ? 1 : -1; nx = -ty * k; ny = tx * k; l1 = P[0][0] * nx + P[0][1] * ny; }
    else { l1 = kes(nx, ny); if (l1 === null) return q0; }
    if (l1 < 0) return q0;                                                   // g'ildirakning o'rtasi allaqachon tepada
    const tepa = Q(x + nx * (l1 + 0.04), y + ny * (l1 + 0.04)), b = Math.min(tepa - Q(x + nx * (l1 - 0.04), y + ny * (l1 - 0.04)), r * 0.95); if (b < B.chegara) return q0;
    const c = E.c = Math.min(1, Math.abs(cu * nx + su * ny)), ab = E.ab = Math.sqrt(2 * r * b - b * b), uz = E.uz = Math.max(ab * c, B.yonYol), d = E.d = (l1 - B.shina * Math.sqrt(1 - c * c)) * ab / uz;
    E.qirra = true; E.l1 = l1; E.tepa = tepa;
    E.yaqin = true; E.nx = nx; E.ny = ny; E.b = b; if (d >= ab) return q0;      // yaqinda, hali tegmagan
    E.bor = true; return tepa - b + yoyB(E, r, d);
  }
  // Qirraning kuchi. Ko'tarilishga ketgan ish (yuk × pog'ona) mashinaning qirraga tik tezligidan olinadi: yotiq va sekin kelgan g'ildirak chiqolmaydi, tosh uni yo'lga qaytaradi (10 gradusda ≈20 km/soatdan sekin). Tik kelganda kuch
  // yukning F.bordyur.qiya ulushidan oshmaydi: turgan joyidan ham sekin chiqib oladi. Zarbaning o'zi: tik tezlikning .zarba ulushi, yonboshlab sirpanib urilsa .zarbaYon (gardish toshga taqaladi: Damas qoqilib ag'anishi mumkin).
  // Kuch qirradan o'tilgan yo'lga taqsimlanadi (qadamda necha metr yursa ham ish bir xil). Oldi tekkanda rul siltanadi
  function qirraKuch(dt, cf, sf) {
    BK.bor = false; BK.f = BK.l = BK.w = 0; BK.hod += dt; BK.silt *= Math.exp(-dt / 0.25); let rul = 0; const B = F.bordyur, a = S.baza / 2, e = S.izEni / 2, r = S.gildirak;
    for (let i = 0; i < 4; i++) {
      const E = bq[i]; if (!E.yaqin) continue;
      const p = i < 2 ? a : -a, q = i % 2 ? -e : e, wx = h.vx - om * (sf * p + cf * q), wy = h.vy + om * (cf * p - sf * q), vn = wx * E.nx + wy * E.ny, tush = vn < -0.05;      // vn: g'ildirakning qirraga tik tezligi (musbat: chiqyapti)
      const yur = Math.max(Math.abs(vn) * dt, 0.01), k = yur * E.ab / E.uz, y1 = yoyB(E, r, E.d), dz = tush ? y1 - yoyB(E, r, E.d + k) : yoyB(E, r, E.d - k) - y1; if (dz <= 0) continue;      // shu qadamda qancha ko'tariladi yoki tushadi
      const vy = chek((wy * E.cu - wx * E.su) * (E.cu * E.ny - E.su * E.nx), 0, Math.max(vn, 0)), u = vy / (Math.abs(vn) + 0.3);      // vy: tik tezlikning yonboshlab sirpanishdan kelgani (dumalashdan emas), u: ulushi
      const N = h.yuk[i] * G * (i < 2 ? S.ogirlikOld : 1 - S.ogirlikOld) / 2, eng = B.qiya + (B.yon - B.qiya) * Math.max(u, chek((B.yotiq[0] - E.c) / (B.yotiq[0] - B.yotiq[1]), 0, 1));
      const zarba = tush ? 0 : Math.min(vn * 0.5, dz / E.b * (B.zarba * vn + B.zarbaYon * (vy + B.zarbaTez * u))), K = N * Math.min(dz / yur, eng) * (tush ? B.tushish : 1) + Math.max(0, zarba) / dt;
      if (BK.hod > 0.35 && Math.abs(vn) > 0.4) { BK.hod = 0; st.bordyur++; chiq('bordyur', { kuch: Math.min(1, (tush ? 0.25 : 0.3) + Math.abs(vn) * 0.06) }); }
      const fx = -K * E.nx, fy = -K * E.ny, ff = fx * cf + fy * sf, fr = fx * sf - fy * cf;
      BK.bor = true; BK.f += ff; BK.l += fr; BK.w += (-(p - D.c) * fr - q * ff) / D.kYon; if (i < 2) rul += (E.cu * E.ny - E.su * E.nx) * K / G;
    }
    BK.zax += BK.l * dt; BK.a = BK.zax * (1 - Math.exp(-dt / B.ogdirish)) / dt; BK.zax -= BK.a * dt;      // turtki kuzovni shuncha vaqtda og'diradi (shina va osma yumshatadi)
    const ds = chek(B.rul * rul * dt, -B.rulEng - BK.silt, B.rulEng - BK.silt); BK.silt += ds; BK.rul = ds;
  }

  // ---------- kuzov prujinada: yonga og'ishi, uzunasiga cho'kishi, tik tebranishi (har qadamda) ----------
  // Yonga shina kuchi, uzunasiga gaz va tormoz, tagidan yo'l turtadi; prujina va amortizator qaytaradi. Kuzov tekislikka kechikib yetadi, oshib ketadi va tinadi: har mashinada boshqacha (S.ogish).
  // Ikki g'ildirakda ketayotganda tekislik mashina bilan birga og'adi (ag); g'ildiraklar yerga tushsa u birdan to'xtaydi, kuzov esa tushayotgan tezligi bilan davom etib prujinaga o'tiradi.
  const tirgak = (x, l) => x > l ? x - l : x < -l ? x + l : 0;               // osma yo'li tugagan joydan qancha o'tgani
  function osma(dt) {
    const O = S.ogish, A = F.amortizator, [L, K] = F.tirgak, i2 = S.izEni / 2, b2 = S.baza / 2, s = S.shina.ogishOld - 0.5;
    if (ag.yotdi) { const k = Math.exp(-dt * 6); egil.yon *= k; egil.boy *= k; egil.z *= k; egil.yonV = egil.boyV = egil.zV = yol.dY = yol.dB = yol.dZ = 0; yol.tik = 1; }
    else {
      if (turtki !== 0) { egil.boyV -= turtki * (h.uzatma < 0 ? -1 : 1) * O.zarba; turtki = 0; }      // stsepleniye birdan ulandi: orqasi cho'kadi
      yol.motor = chek(mt.dw * (1 - mt.ul) / 600, -1, 1) * O.motor;          // joyida gaz berilganda motor kuzovni sal chayqatadi
      const c = Math.cos(ag.th), sn = Math.sin(ag.th), gY = yol.yonV + ag.t * ag.w, gZ = yol.zV + ag.w * (i2 * c - S.ogirlikMarkazi * sn);      // g'ildiraklar turgan tekislikning tezligi
      const tezlik = () => { yol.dY = chek(egil.yonV - gY, -A / i2, A / i2); yol.dB = chek(egil.boyV - yol.boyV, -A / b2, A / b2); yol.dZ = chek(egil.zV - gZ, -A, A); };      // amortizator: tez zarbada kuchi bundan oshmaydi
      tezlik();
      egil.yonV += (-D.pYon.b * (egil.yon - yol.motor - s * yol.bur + O.yon * (h.aYon * c - ag.t * G * sn) + K * tirgak(egil.yon, L / i2)) - D.pYon.k * (yol.dY - s * yol.burV)) * dt;
      egil.boyV += (-D.pBoy.b * (egil.boy + O.boylama * mt.aS + K * tirgak(egil.boy, L / b2)) - D.pBoy.k * yol.dB) * dt;
      const az = Math.max(-G, -D.pTik.b * (egil.z + K * Math.min(0, egil.z + L)) - D.pTik.k * yol.dZ);      // -G: g'ildiraklar yerdan uzildi
      egil.zV += az * dt; egil.yon += (egil.yonV - gY) * dt; egil.boy += (egil.boyV - yol.boyV) * dt; egil.z += (egil.zV - gZ) * dt;
      yol.tik = ag.t === 0 ? chek(1 + az / G, 0.1, 2.2) : 1; tezlik();
    }
    os.a = -(egil.yon - yol.motor) / O.yon; os.v = -yol.dY / O.yon; ob.a = -egil.boy / O.boylama; ob.v = -yol.dB / O.boylama;
    h.kuzovYon = egil.yon; h.kuzovBoy = -egil.boy;
  }

  // ---------- to'rt g'ildirakning yuki ----------
  const yukTutish = n => n <= 0 ? 0 : n * Math.min(1.15, Math.pow(n / (D.M * G / 4), F.yukDaraja - 1));      // yuk × tutish: og'irlashgan shina yukiga nisbatan kamroq ushlaydi
  function yuklar() {
    const W = Y.W = D.M * G * yol.tik, st0 = D.M * G * S.ogirlikOld / 2, st1 = D.M * G * (1 - S.ogirlikOld) / 2, hm = S.ogirlikMarkazi;
    // uzunasiga: bir qismi darhol, qolgani kuzov cho'kkani sari (prujina va amortizator): tormoz bosilgach old o'q sekin og'irlashadi, qo'yib yuborilsa qaytib tebranadi
    const aB = F.darholBoy * mt.aS + (1 - F.darholBoy) * (ob.a + D.pBoy.t * ob.v);
    const Nold = chek(W * S.ogirlikOld - D.M * aB * hm / S.baza, W * 0.05, W * 0.95), Norqa = W - Nold, mO = Nold / 2, mQ = Norqa / 2;
    // yonga: har o'qning prujinasi o'z ulushini ko'chiradi (+ kuzov og'ganda og'irlik markazining surilishi); yo'l qiyshiq bo'lsa (bur) ikki o'qda har xil. Musbat: chapga
    const tY = D.pYon.t, aO = os.a + tY * os.v, bu = (yol.bur + tY * yol.burV) / (2 * S.ogish.yon), kM = D.M / S.izEni, k0 = F.darhol * h.aYon * hm, k1 = (1 - F.darhol) * hm + G * D.hs, u = S.shina.ogishOld;
    let lO = u * kM * (k0 + k1 * (aO + bu)), lQ = (1 - u) * kM * (k0 + k1 * (aO - bu)), q = 1;      // q: og'ish paytida yer bosimi (mashina ko'tarilib-tushishidan)
    Y.Lt = lO + lQ;
    if (ag.t !== 0) { lO = -ag.t * mO; lQ = -ag.t * mQ; q = chek(1 + ag.q, 0.5, 1.4); }
    else { let o = lO - chek(lO, -mO, mO); lO -= o; lQ += o; o = lQ - chek(lQ, -mQ, mQ); lQ -= o; lO = chek(lO + o, -mO, mO); }      // bir o'qning ichki g'ildiragi bo'shab qolsa, qolganini ikkinchi o'q ko'taradi
    const oC = (mO + lO) * q, oO = (mO - lO) * q, qC = (mQ + lQ) * q, qO = (mQ - lQ) * q;      // old chap, old o'ng, orqa chap, orqa o'ng
    // og'gan mashina shinaning yelkasida turadi: tutishi birinchi gradusdanoq kamayadi (F.yelka). Shuning uchun ritm bilan chap-o'ngga tebratish o'zidan o'zi o'sib ketmaydi
    const qirra = 1 - F.yelka[1] * chek((ag.th - (S.aganChegara ? F.yelkaBosh : 0)) / F.yelka[0], 0, 1), qirQ = S.aganChegara ? qirra * (1 - F.yelkaDum[0] * ag.sil * h.gaz * chek(ag.th / F.yelkaDum[1], 0, 1)) : qirra;
    Y.Nold = oC + oO; Y.Norqa = qC + qO; Y.kold = (yukTutish(oC) + yukTutish(oO)) / Math.max(Y.Nold, 1) * qirra * yer.o; Y.korqa = (yukTutish(qC) + yukTutish(qO)) / Math.max(Y.Norqa, 1) * qirQ * yer.q;
    const [t1, t2] = S.yuritma === 'orqa' ? [qC, qO] : [oC, oO], i1 = Math.min(t1, t2), i2 = Math.max(t1, t2);
    Y.dif = Math.min(1, (2 * i1 + F.differensial * (i2 - i1)) / Math.max(i1 + i2, 1));
    const y = h.yuk; y[0] = oC / st0; y[1] = oO / st0; y[2] = qC / st1; y[3] = qO / st1;
  }

  // Bitta o'qning yon kuchi (N, o'ngga musbat). w: shinaning yon sirpanish tezligi (o'ngga), u: g'ildirak yo'nalishidagi tezlik, sx: g'ildirak yerdan qancha
  // tez aylanadi, kuch: shu o'q ushlay oladigan eng katta kuch, fx: bo'ylama kuch band qilgan ulush. sNorm: normallashgan yon sirpanish (1: cho'qqi).
  let sNorm = 0;
  function yonKuch(w, u, sx, kuch, fx, ch, tik) {
    const v = Math.max(Math.abs(u), F.pastTez), sa = w / (v * ch), sk = Math.max(0, Math.abs(sx) / (v * F.choqqiBoy) - 0.5), r = Math.hypot(sa, sk);
    sNorm = Math.abs(sa);
    if (r < 1e-9) return 0;
    const q = (tik || F.qiyalik) / F.shakl, E = (q - D.B) / (q - Math.atan(q)), x = q * r;      // boshidagi qiyaligi F.qiyalik (orqa o'qda S.shina.tik), cho'qqisi 1 da: chegaraga yumshoq yetib boradi
    const f = Math.min(kuch * Math.sin(F.shakl * Math.atan(x - E * (x - Math.atan(x)))) * Math.abs(sa) / r, kuch * Math.sqrt(Math.max(0.03, 1 - fx * fx)));
    return w > 0 ? -f : f;
  }

  // ---------- ag'anish ----------
  // Yerda: ichki tomonda yuk qolmasa (og'irlik markazi × yon tezlanish > iz yarmi × og'irlik), mashina tashqi g'ildiraklari ustida ko'tarila boshlaydi.
  // Havoda: yon kuch og'diradi, og'irlik qaytaradi; og'irlik markazi g'ildiraklar chizig'idan o'tsa, o'zi yiqiladi.
  function agan(dt, aY) {
    const hm = S.ogirlikMarkazi, so = Math.exp(-dt / F.silkit[1]); ag.pO = Math.max(ag.pO * so, os.a); ag.pC = Math.max(ag.pC * so, -os.a);
    if (ag.t === 0) ag.sil = chek(((Y.Lt > 0 ? ag.pC : ag.pO) - F.silkit[2]) / (F.silkit[3] - F.silkit[2]), 0, 1);
    const qay = S.aganChegara ? F.qayish * (1 - ag.sil) : 0, i2 = S.izEni / 2 - qay;
    if (ag.t === 0) {
      if (Math.abs(Y.Lt) <= Y.W / 2 * (1 - 2 * qay / S.izEni)) { ag.q = 0; return; }
      ag.t = Y.Lt > 0 ? -1 : 1; ag.th = 0; ag.bildi = false;
      ag.w = Math.max(0, ag.t * yol.dY) * 0.6;                               // kuzovning og'ish tezligi butun mashinaga o'tadi. 0,6: aylanish miqdori saqlanadi (Damas: 0,75 / 1,24 m²); har tomonning o'z prujinasi bilan hisobda ham shu chiqdi
    }
    const yT = F.yelkaTez, sun = S.aganChegara ? Math.max(0, 1 - Math.min(yT[2], yT[0] * Math.pow(S.aganChegara * (1 - F.silkit[0] * ag.sil) / Math.max(h.tezlik, 1), yT[1])) * chek((ag.th - F.yelkaBosh) / F.yelka[0], 0, 1)) : 1;
    const A = -ag.t * (T.yuza ? aY * sun + BK.a * (1 - sun) : aY * sun), ab = ag.th + ag.t * yol.yon, c = Math.cos(ab), s = Math.sin(ab), e = D.hs * Math.max(0, -ag.t * os.a);      // ab: tik chiziqqa nisbatan (yo'lning yon qiyaligi bilan)
    const Dm = (i2 - e) * c - hm * s, Hm = i2 * s + hm * c, [s0, s1] = F.aganSonish, al = (A * Hm - G * Dm) / D.kOg - (s0 + (s1 - s0) * chek((h.tezlik - F.aganTez[0]) / (F.aganTez[1] - F.aganTez[0]), 0, 1)) * ag.w;
    ag.w += al * dt; ag.th += ag.w * dt; ag.q = (al * Dm - ag.w * ag.w * Hm) / G;
    if (!ag.bildi && ag.th > F.kotarilish) { ag.bildi = true; st.kotarilish++; chiq('kotarildi', { tomon: ag.t }); }
    if (ag.th <= 0) {                                                        // g'ildiraklar yerga qaytdi
      const kuch = Math.max(0, -ag.w) * S.izEni;                             // havodagi g'ildiraklar yerga shu tezlik bilan urildi (m/s)
      if (ag.bildi) { chiq('turdi', { kuch }); ag.bildi = false; }
      ag.t = ag.th = ag.w = ag.q = 0;                                        // zarbani prujina yutadi (osma): kuzov tezligini saqlab, narigi tomonga o'tadi
    } else if (ag.th >= Math.PI / 2) {                                       // yonboshiga yiqildi
      const kuch = ag.w * S.balandlik;
      ag.th = Math.PI / 2; ag.w *= -0.2; ag.yotdi = h.agdarilgan = true; st.aganish++;
      ochir(); mt.siltan = 0; h.uzatma = 0; h.rul = h.burchak = 0;
      chiq('agandi', { tomon: ag.t, kuch });
    }
  }
  // Og'ish energiyasi (holat va tezlik) og'irlik markazini g'ildiraklar chizig'idan o'tkazishga kerak energiyaning qancha ulushi
  function qaytmasOl() {
    if (ag.t === 0) return 0;
    const i2 = S.izEni / 2, hm = S.ogirlikMarkazi, w = Math.max(0, ag.w); if (ag.th >= Math.atan2(i2, hm)) return 1;
    return chek((D.kOg * w * w / 2 + G * (i2 * Math.sin(ag.th) + hm * Math.cos(ag.th) - hm)) / (G * (Math.hypot(i2, hm) - hm)), 0, 1);
  }
  // Yonboshida: kuzov yerga ishqalanib sirpanadi va to'xtaydi, motor o'chgan, pedallar ishlamaydi
  function sudral(dt) {
    const v = Math.hypot(h.vx, h.vy), d = F.yotIshqalanish * G * dt, k = v > d ? 1 - d / v : 0;
    h.vx *= k; h.vy *= k; om = yaqinlash(om * Math.exp(-dt * 0.7), 0, d * 0.3); h.yon += om * dt;
    ag.w += G * S.ogirlikMarkazi / D.kOg * dt; ag.th += ag.w * dt;
    if (ag.th >= Math.PI / 2) { ag.th = Math.PI / 2; ag.w = ag.w > 0.5 ? -0.2 * ag.w : 0; }
    mt.w = yaqinlash(mt.w, 0, 350 * dt); mt.wt *= Math.exp(-dt * 0.8); mt.we *= Math.exp(-dt * 0.8); mt.wq = mt.wt; mt.buk = 0; mt.ul = 0; mt.siltan = 0; mt.aS = 0;
    h.gaz = h.gazPedal = h.tormozPedal = h.aYon = h.aBoy = h.yonSirpanish = h.sirpanish.old = h.sirpanish.orqa = h.dumBurchak = h.sirp.old = h.sirp.orqa = h.harakatYon = 0; h.yuk.fill(0);
  }
  // Og'gan mashinaning tomi yoni bilan chiqib turadi: devorga kirib qolmasin, to'qnashuvga tom bo'ylab olti doira qo'shiladi
  const TOM = [0, 1, 2, 3, 4, 5].map(() => [0, 0, 0.34]);
  function doiralar() {
    if (ag.th < 0.2) return DOIRA;
    const s = Math.sin(ag.th);
    TOM.forEach((d, i) => { d[0] = (i % 3 - 1) * (S.uzunlik / 2 - 0.34); d[1] = -ag.t * (S.izEni / 2 + S.balandlik * s * (i < 3 ? 1 : 0.6) - 0.34); });
    return DOIRA.concat(TOM);
  }

  // ---------- bitta fizika qadami ----------
  function qadam(dt, kir, vaqt) {
    oldingi.x = h.x; oldingi.y = h.y; oldingi.yon = h.yon; oldingi.ogish = h.ogish; eO.yon = egil.yon; eO.boy = egil.boy; eO.z = egil.z;
    const massa = D.M;
    let cf = Math.cos(h.yon), sf = Math.sin(h.yon);
    if (ag.yotdi) sudral(dt);
    else {
      // tezlik og'irlik markazida (chizilgan markazdan D.c metr oldinda): kuchlar shu nuqtaga nisbatan hisoblanadi
      let vf = h.vx * cf + h.vy * sf, vl = h.vx * sf - h.vy * cf - om * D.c;                       // oldinga, o'ngga
      h.gaz = yaqinlash(h.gaz, kir.gaz, S.gazTezlik * dt);
      rulQoli(dt, kir, vf, vl - om * D.a);
      if ((qadamN & 3) === 0) yerOl(cf, sf);
      quti2().oyoq(dt, kir, vf);
      yuklar();

      // bo'ylama: motor, uzatma, tormoz, qarshilik
      const vf1 = quti2().zanjir(dt, vf);
      h.aBoy = (vf1 - vf) / dt; mt.aS += (h.aBoy - yer.gx - mt.aS) * Math.min(1, dt * 30);      // aS: g'ildiraklar kuchidan kelgani (qiyalik tortishi kuzovni cho'ktirmaydi)

      // yonga: har o'q o'z sirpanish burchagidan kuch oladi
      const r = S.gildirak, orqaTortadi = S.yuritma === 'orqa', cd = Math.cos(h.burchak), sd = Math.sin(h.burchak);
      const kO = Y.kO = S.shina.old[0] * muhit.tutish * F.oldTutish * Y.kold * Y.Nold, kQ = Y.kQ = (S.shina.orqa[0] + (S.shina.shahar || 0) * chek((F.shaharTez[1] - Math.abs(vf)) / (F.shaharTez[1] - F.shaharTez[0]), 0, 1)) * muhit.tutish * F.orqaTutish * Y.korqa * Y.Norqa, muB = S.tutishBoy * muhit.tutish;
      const wO = vl - om * D.a, uO = vf * cd + wO * sd, sO = wO * cd - vf * sd, sQ = vl + om * D.b;       // yon tezliklar: old g'ildirakka nisbatan, orqa o'qda
      const gO = (orqaTortadi ? mt.we : mt.wt) * r - vf1, gQ = (orqaTortadi ? mt.wt : mt.we) * r - vf1;      // bo'ylama sirpanish
      const fO = Math.min(1, Math.abs(Y.FxO) / Math.max(1, muB * Y.kold * Y.Nold)), fQ = Math.min(1, Math.abs(Y.FxQ) / Math.max(1, muB * Y.korqa * Y.Norqa));
      // W bosiq turganda ham haydovchi burilishda gazni bo'shatadi (Y.gaz: oyog'i pedalni ko'pi bilan shuncha bosadi, yordamchi()): tortuvchi g'ildirak avval buradi, keyin tortadi. Faqat YON sirpanishga qaraydi (sT) va u
      // cho'qqining F.gazRuldaS[0] ulushiga yetmaguncha umuman ta'sir qilmaydi: to'g'ri yo'lda qo'zg'alish va tezlanish o'zgarmaydi. Jim turadi: stsepleniye bosilgan yoki birdan tashlangan (sirpanish tinguncha va 1-uzatma
      // oxirigacha: g'ildirak sirpanadi va mashina burilmaydi yoki dumi chiqadi), tormozda, orqaga yurganda va oldi tortadigan mashinaning dumi chiqqanda (Y.sQ, F.gazRuldaDum): u yerda gaz mashinani to'g'rilaydi
      const yordam = !mt.tash && !mt.pedal && !mt.usta && h.tormozPedal === 0, sT = orqaTortadi ? Y.sQ : Y.sO, kF = yordam ? F.gazUlushi : 1;
      const [gs0, gs1] = F.gazRuldaS, [gd0, gd1] = F.gazRuldaDum; Y.gaz = yordam && vf > 0 ? 1 - F.gazRulda * S.gazRulda * chek((sT - gs0) / (gs1 - gs0), 0, 1) * (orqaTortadi ? 1 : chek((gd1 - Y.sQ) / (gd1 - gd0), 0, 1)) : 1;
      const kz = Math.min(1, dt * Math.max(F.kuchTezligi, Math.abs(vf) / F.kuchMasofa));      // shina kuchi vaqt bilan emas, bosib o'tilgan yo'l bilan yig'iladi
      Y.FyO += (yonKuch(sO, uO, gO, kO, orqaTortadi ? fO : fO * kF, D.cO) - Y.FyO) * kz; Y.sO = sNorm; Y.sOi = sO / (Math.max(Math.abs(uO), F.pastTez) * D.cO);
      Y.FyQ += (yonKuch(sQ, vf, gQ, kQ, orqaTortadi ? fQ * kF : fQ, D.cQ, S.shina.tik) - Y.FyQ) * kz; Y.sQ = sNorm;
      h.sirp.old = Y.sOi; h.sirp.orqa = sQ / (Math.max(Math.abs(vf), F.pastTez) * D.cQ);
      // keyingi qadamda bo'ylama kuchga qoladigan ulush: ushlab turganda doiraning qolgani, sirpanganda sirpanish yo'nalishidagi ulushi
      const qol = (Fy, kuch, sx, sy) => Math.max(Math.sqrt(Math.max(0.05, 1 - Math.min(1, Math.abs(Fy) / Math.max(kuch, 1)) ** 2)), Math.abs(sx) / (Math.hypot(sx, sy) + 0.05));
      // Burilishda tormoz: pedal old shina kuchining S.tormozRul ulushini oladi (ikki son: F.tormozRulTez tezliklarida), yon kuchga qolgani tegadi: S bosib turilsa oldi kam buradi, yo'l kengayadi. Qisqa bosilsa yuk oldinga
      // ko'chadi-yu, old shina yana to'liq buradi: dumi keladi. Orqa o'qqa kam tegadi (F.tormozOrqa: yengillashgan orqa o'qning bosimini rostlagich pasaytiradi)
      const tb = h.tormozPedal, [tr0, tr1] = S.tormozRul, [tv0, tv1] = F.tormozRulTez, tR = tr0 + (tr1 - tr0) * chek((Math.abs(vf) - tv0) / (tv1 - tv0), 0, 1);
      // Burilishda gaz: tortuvchi o'q yon kuchdan ortganini emas, kamida S.gazRul ulushini tortishga beradi (Y.dif: ochiq differensialda yengillashgan ichki g'ildirak o'tkaza oladigani). Oldi tortadigan mashina gaz bosiq
      // turganda sal keng ketadi, gaz qo'yilsa burni ichkariga kiradi
      const [gr0, gr1] = S.gazRul, [gv0, gv1] = F.gazRulTez, [gp0, gp1] = F.gazRulPast, gb = yordam && h.gazPedal > 0 ? F.gazKuch * (1 - Y.silk) * h.gazPedal * (gr0 + (gr1 - gr0) * chek((Math.abs(vf) - gv0) / (gv1 - gv0), 0, 1)) * chek((Math.abs(vf) - gp0) / (gp1 - gp0), 0, 1) / Math.max(Y.dif, 0.3) : 0;
      Y.bold += (Math.max(tb * tR, orqaTortadi ? 0 : gb, qol(Y.FyO, kO, gO, sO)) - Y.bold) * 0.3; Y.borqa += (Math.max(tb * F.tormozOrqa, orqaTortadi ? gb : 0, qol(Y.FyQ, kQ, gQ, sQ)) - Y.borqa) * 0.3;

      const Fo = Y.FyO * cd + Y.FxO * sd;                                    // old o'qdan o'ngga
      h.aYon = (Fo + Y.FyQ) / massa;
      vf = vf1 - (Y.FyO * sd + Y.FxO * (1 - cd)) / massa * dt; vl += (h.aYon + yer.gy) * dt;      // burilgan old g'ildirak mashinani sekinlatadi ham
      // aylanish: old va orqa kuchlar farqi mashinani to'liq inersiyasi bilan buradi
      om += (-Fo * D.a + Y.FyQ * D.b) / (massa * D.kYon) * dt; om = chek(om, -7, 7);
      if (T.yuza) { qirraKuch(dt, cf, sf); if (BK.bor) { vf += BK.f * dt; vl += BK.l * dt; om = chek(om + BK.w * dt, -7, 7); h.burchak = chek(h.burchak + BK.rul, -S.rulBurchak, S.rulBurchak); } h.aYon += BK.a; }
      const gx = cf * vf + sf * vl, gy = sf * vf - cf * vl;
      h.yon += om * dt; cf = Math.cos(h.yon); sf = Math.sin(h.yon);
      h.vx = gx + om * D.c * sf; h.vy = gy - om * D.c * cf;                  // qaytadan chizilgan markazga

      agan(dt, h.aYon);

      const ys = chek((Math.max(Y.sO * D.cO, Y.sQ * D.cQ) - F.chiyil * D.cO) * Math.abs(vf) / 2.2, 0, 1);      // chegara yaqinlashganda ham sekin chiyillaydi: haydovchi uni eshitib biladi
      h.yonSirpanish += (ys - h.yonSirpanish) * (1 - Math.exp(-dt / 0.05)); if (h.yonSirpanish < 0.005) h.yonSirpanish = 0;
      h.dumBurchak = Math.hypot(vf, vl) > 1 ? -Math.atan2(sQ, Math.max(Math.abs(vf), 0.5)) : 0;
      h.harakatYon = Math.hypot(vf, vl) > 1 ? Math.atan2(vl, Math.max(Math.abs(vf), 0.5)) : 0;
    }
    h.ogish = ag.t * ag.th; h.ogishTez = ag.t * ag.w; h.qaytmas = qaytmasOl(); h.aylTezlik = om; for (let i = 0; i < 4; i++) h.yerda[i] = h.yuk[i] > 0.02;
    cf = Math.cos(h.yon); sf = Math.sin(h.yon);

    h.x += h.vx * dt; h.y += h.vy * dt;
    st.masofa += Math.abs(h.vx * cf + h.vy * sf) * dt;

    // to'qnashuv: doiralar ichidan eng chuqur kirganidan boshlab itariladi
    let tegdi = false, tanaTegdi = false, engVn = 0;
    const DO = doiralar();
    for (let urinish = 0; urinish < 4; urinish++) {
      let eng = 0, enx = 0, eny = 0, rx = 0, ry = 0, nima = 'bino', tq = null;      // tq: turgan mashina (toqnashuv.js), u ham surilishi mumkin
      for (const d of DO) {
        const ox = cf * d[0] - sf * d[1], oy = sf * d[0] + cf * d[1];       // doira markazi mashina markaziga nisbatan
        if (T.doiraTek(h.x + ox, h.y + oy, d[2], tegish) && tegish.chuqur > eng) { eng = tegish.chuqur; enx = tegish.nx; eny = tegish.ny; rx = ox - tegish.nx * d[2]; ry = oy - tegish.ny * d[2]; nima = tegish.nima || 'bino'; tq = tegish.tq || null; }
      }
      // daraxt tanasi va ustun: ingichka narsa doiralar orasidan kuzovga kirib qolmasligi uchun qutining o'zi bilan tekshiriladi
      if (T.qutiTek && T.qutiTek(h.x, h.y, cf, sf, S.uzunlik / 2, S.en / 2, tegish) && tegish.chuqur > eng) { eng = tegish.chuqur; enx = tegish.nx; eny = tegish.ny; rx = tegish.rx; ry = tegish.ry; nima = tegish.nima || 'daraxt'; tanaTegdi = true; tq = null; }
      if (eng <= 0) break;
      tegdi = true;
      if (tq && T.tosiq.tegishOrtasi && T.tosiq.tegishOrtasi(h.x, h.y, cf, sf, S.uzunlik / 2, S.en / 2, tq, orta)) { rx = orta.x - h.x; ry = orta.y - h.y; }      // ikki mashina: zarba tekkan yuzaning o'rtasidan
      h.x += enx * eng; h.y += eny * eng;
      // tekkan nuqtaning tezligi (burilish bilan), tekkan narsaga nisbatan
      const tx = tq ? h.x + rx - tq.x : 0, ty = tq ? h.y + ry - tq.y : 0, ux = h.vx - om * ry - (tq ? tq.vx - tq.w * ty : 0), uy = h.vy + om * rx - (tq ? tq.vy + tq.w * tx : 0);
      const vn = ux * enx + uy * eny;
      if (vn < 0) {
        const txx = -eny, tyy = enx, vt = ux * txx + uy * tyy, rn = rx * eny - ry * enx, rt = rx * tyy - ry * txx, Kn = 1 + rn * rn / D.kYon, Kt = 1 + rt * rt / D.kYon;      // burchagi bilan urilsa zarbaning bir qismi mashinani aylantiradi
        st.zarba = vaqt - st.oxirgiTegish > 0.3 ? -vn : Math.max(st.zarba, -vn);      // shu zarbaning eng kuchli tik tezligi: ezilgan burchak zarba tugaguncha (0,3 s tegmaguncha) devorga tiralib boradi
        const [i0, i1, iv0, iv1] = S.devorIshqalanish, iq = chek((st.zarba - iv0) / (iv1 - iv0), 0, 1), ishq = i0 + (i1 - i0) * iq * iq * (3 - 2 * iq);
        const zarba = tq && T.tosiq.turt(tq, tx, ty, enx, eny, vn, vt, Kn / massa, S.devorSakrash, ishq);      // null: devordek qimirlamadi
        const jn = zarba ? zarba.n / massa : -(1 + S.devorSakrash) * vn / Kn, jt = zarba ? zarba.t / massa : chek(-vt / Kt, -ishq * jn, ishq * jn);
        const jx = enx * jn + txx * jt, jy = eny * jn + tyy * jt;
        h.vx += jx; h.vy += jy; om = chek(om + (rx * jy - ry * jx) / D.kYon, -5, 5);
        if (-vn > engVn) engVn = -vn;
        if (-vn > st.engKuchli) st.engKuchli = -vn;
        // bitta zarbada bitta hodisa; lekin sal tegib yoki devorga ilashib borayotganda undan ikki baravar kuchlisi kelsa, bu yangi zarba: tovushi ham, jarimasi ham bo'lsin (st.xabar: shu tegishda aytilgan eng kuchlisi)
        if (vaqt - st.oxirgiTegish > 0.4) st.xabar = 0;
        if (-vn > 1 && -vn > 2 * st.xabar) { if (!st.xabar) st.toqnashuv++; st.xabar = -vn; chiq('urildi', { kuch: -vn, nima, x: h.x + rx, y: h.y + ry }); }
        if (-vn > 0.3) st.oxirgiTegish = vaqt;
      }
    }
    h.tegyapti = tegdi;
    if (engVn > 0.3 && !ag.yotdi) {                                         // urilganda g'ildirak ham to'xtaydi, haydovchi stsepleniyeni bosadi
      const v2 = h.vx * cf + h.vy * sf; mt.wt = mt.we = mt.wq = v2 / S.gildirak; mt.buk = 0; mt.tash = false; mt.almash = 0; if (engVn > 1.5) mt.bosh = 0.25;
    }

    // Daraxt (yoki ustun) bilan devor orasiga tiqilish: itarishlar bir-birini buzadi va mashina devor ichida qolishi mumkin.
    // Shunda qadam bekor qilinadi: mashina oldingi (toza) joyida to'xtaydi. Faqat daraxt yoki ustun qatnashgan qadamda tekshiriladi.
    if (tanaTegdi) {
      let qoldi = T.qutiTek(h.x, h.y, cf, sf, S.uzunlik / 2, S.en / 2, tegish) && tegish.chuqur > 0.02;
      for (let i = 0; i < DOIRA.length && !qoldi; i++) {
        const d = DOIRA[i], px = h.x + cf * d[0] - sf * d[1], py = h.y + sf * d[0] + cf * d[1];
        qoldi = T.ichidami(px, py) || T.doiraTek(px, py, d[2], tegish) && tegish.chuqur > 0.02;
      }
      if (qoldi) { h.x = oldingi.x; h.y = oldingi.y; h.yon = oldingi.yon; h.vx = h.vy = om = 0; cf = Math.cos(h.yon); sf = Math.sin(h.yon); st.tiqilish++; }
    }

    // xavfsizlik: mashina baribir biror bino ichiga kirib qolsa, oxirgi toza joyiga qaytariladi
    if (tegdi || (++qadamN % 12) === 0) {
      let ichida = false;
      for (let i = 0; i < DOIRA.length && !ichida; i++) { const d = DOIRA[i]; ichida = T.ichidami(h.x + cf * d[0] - sf * d[1], h.y + sf * d[0] + cf * d[1]); }
      if (ichida) { st.ichkari++; h.x = yaxshi.x; h.y = yaxshi.y; h.yon = yaxshi.yon; h.vx = h.vy = om = 0; }
      else if (!tegdi) { yaxshi.x = h.x; yaxshi.y = h.y; yaxshi.yon = h.yon; }
    }

    cf = Math.cos(h.yon); sf = Math.sin(h.yon);
    h.vf = h.vx * cf + h.vy * sf; h.vl = h.vx * sf - h.vy * cf;
    h.tezlik = Math.hypot(h.vx, h.vy);
    if (h.tezlik < 0.03 && Math.abs(om) < 0.05 && ag.t === 0 && kir.gaz === 0 && kir.tormoz === 0 && !mt.tash && Math.abs(mt.buk) * MOTOR.oqBikrlik < 40) { h.vx = h.vy = h.vf = h.vl = h.tezlik = om = 0; mt.wt = mt.we = mt.wq = mt.buk = 0; }
    korsat();
    yolOl(dt); osma(dt);

    // bordyur (yo'l qoplamasining cheti): devor emas. Mashina o'tib ketadi, kuzovni g'ildiraklarning tushishi silkitadi (yolOl, osma; tezlik o'zgarmaydi).
    if (T.yolda) {
      const y = T.yolda(h.x, h.y);
      if (y !== h.yolda) { h.yolda = y; if (h.tezlik > 1 && !T.yuza) { const kuch = Math.min(1, 0.4 + h.tezlik * 0.03); st.bordyur++; chiq('bordyur', { kuch }); } }
    }
  }

  // ---------- ko'rinish ----------
  // Mahalliy o'qlar: +Z oldinga, +Y yuqoriga, +X chapga; boshi g'ildiraklar orasida, yer sathida. Model ham shunday qo'yiladi.
  const guruh = new THREE.Group(), kuzov = new THREE.Group();
  guruh.rotation.order = 'YXZ';
  guruh.add(kuzov);
  const mat = o => env.reg(new THREE.MeshStandardMaterial(o));
  const mKuzov = mat({ color: S.rang, roughness: 0.42, metalness: 0.2 }), mOyna = mat({ color: 0x1b2530, roughness: 0.18, metalness: 0.4 });
  const mQora = mat({ color: 0x17181a, roughness: 0.85 }), mOld = mat({ color: 0xfff6dc, roughness: 0.3, emissive: 0xfff0c8, emissiveIntensity: 0.25 }), mOrqa = mat({ color: 0xb01818, roughness: 0.4, emissive: 0xb01010, emissiveIntensity: 0.3 });
  const quti = (w, hh, d, x, y, z, m) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); me.position.set(x, y + hh / 2, z); me.castShadow = true; me.receiveShadow = true; kuzov.add(me); return me; };
  let gildiraklar = [], modelBor = false;
  // Model yuklanmagan paytdagi quti-mashina (o'lchami sozlamadan)
  function qutiYasa() {
    for (const o of kuzov.children) if (o.geometry) o.geometry.dispose();
    kuzov.clear(); mKuzov.color.set(S.rang);
    const pastH = (S.balandlik - S.klirens) * 0.53, tepaH = S.balandlik - S.klirens - pastH;
    quti(S.en, pastH, S.uzunlik, 0, S.klirens, 0, mKuzov);                                   // kuzovning pastki qismi
    quti(S.en * 0.86, tepaH, S.uzunlik * 0.5, 0, S.klirens + pastH, -S.uzunlik * 0.06, mOyna);   // oynali kabina
    quti(S.en * 0.88, 0.05, S.uzunlik * 0.5 + 0.04, 0, S.balandlik - 0.03, -S.uzunlik * 0.06, mKuzov);   // tom
    quti(S.en * 0.94, 0.12, 0.06, 0, S.klirens + pastH * 0.55, S.uzunlik / 2, mOld);         // old chiroqlar
    quti(S.en * 0.94, 0.12, 0.06, 0, S.klirens + pastH * 0.55, -S.uzunlik / 2, mOrqa);       // orqa chiroqlar
    quti(S.en + 0.02, 0.14, S.uzunlik + 0.02, 0, S.klirens, 0, mQora);                       // pastki qora tasma
    for (const g of gildiraklar) { guruh.remove(g.oq); g.g.geometry.dispose(); }
    gildiraklar = [];
    const gGeo = new THREE.CylinderGeometry(S.gildirak, S.gildirak, 0.22, 16); gGeo.rotateZ(Math.PI / 2);
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      // quti-mashinada g'ildirak kuzov yonidan sal chiqib turadi: yon tomondan ham ko'rinsin
      const oq = new THREE.Group(); oq.position.set(sx * (S.en / 2 - 0.07), S.gildirak, sz * S.baza / 2);
      const g = new THREE.Mesh(gGeo, mQora); g.castShadow = true; oq.add(g); guruh.add(oq);
      gildiraklar.push({ oq, g, old: sz > 0 });
    }
  }
  qutiYasa();

  let aylanish = 0;
  const yuza = [0.14, 0.14, 0.14, 0.14];     // har g'ildirak tagidagi qoplama balandligi, kadr paytida (qopK, qopKO orasi)
  const burchakOrasi = (a, b, t) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * t; };
  const surish = new THREE.Vector3(), XO = new THREE.Vector3(1, 0, 0), YO = new THREE.Vector3(0, 1, 0);
  const soyaTop = () => { for (const c of guruh.children) if (c.name === 'kontakt_soyasi') return c; return null; };      // model.js qo'yadigan soya: mashina ko'tarilganda yerdan uziladi, shuning uchun so'nadi
  const kor = { x: 0, y: 0, yon: 0, h: 0, ogish: 0, burama: 0, qop: 0.14 };   // kadrdagi (qadamlar orasidagi) holat: kamera ham shuni oladi. h: yer relyefi, qop: uning ustidagi to'shamaning (yo'l, maydon, zina) to'rt g'ildirak tagidagi o'rtachasi
  motorTikla();

  // Kadr uchun chizish. alfa: oxirgi ikki fizika qadami orasidagi ulush (silliq harakat uchun).
  function chiz(alfa, dt) {
    kor.x = oldingi.x + (h.x - oldingi.x) * alfa; kor.y = oldingi.y + (h.y - oldingi.y) * alfa; kor.yon = burchakOrasi(oldingi.yon, h.yon, alfa);
    if (T.yuza) { kor.x += sur.xO + (sur.x - sur.xO) * alfa; kor.y += sur.yO + (sur.y - sur.yO) * alfa; }      // g'ildirakning yoni bordyur toshiga kirmasin
    const cf = Math.cos(kor.yon), sf = Math.sin(kor.yon), b2 = S.baza / 2, i2 = S.izEni / 2;
    const hO = yerB(kor.x + cf * b2, kor.y + sf * b2), hQ = yerB(kor.x - cf * b2, kor.y - sf * b2);
    const hCh = yerB(kor.x - sf * i2, kor.y + cf * i2), hOn = yerB(kor.x + sf * i2, kor.y - cf * i2);
    kor.h = (hO + hQ + hCh + hOn) / 4; kor.ogish = oldingi.ogish + (h.ogish - oldingi.ogish) * alfa;
    // Yo'l qoplamasi yerdan 0,14 m, maydon to'shamasi 0,07 m baland chizilgan (T.qoplama): g'ildiraklar unga yolOl() da o'tadi, bordyurda avval oldi, keyin orqasi tushadi
    for (let i = 0; i < 4; i++) yuza[i] = qopKO[i] + (qopK[i] - qopKO[i]) * alfa;
    kor.qop = (yuza[0] + yuza[1] + yuza[2] + yuza[3]) / 4;
    // to'rt g'ildirak bitta tekislikda turmasa (bittasi bordyurda), har biri o'z yuzasida qoladi: old chap va orqa o'ng kor.burama ga baland, qolgan ikkitasi past (model.js ham shuni qo'shadi)
    if (T.yuza) kor.burama = (yuza[0] - yuza[1] - yuza[2] + yuza[3]) / 4 * chek(1 - Math.abs(kor.ogish) / 0.12, 0, 1);
    const yO = (yuza[0] + yuza[1]) / 2, yQ = (yuza[2] + yuza[3]) / 2;
    guruh.position.set(kor.x, kor.h + (yO + yQ) / 2, -kor.y);
    guruh.rotation.set(-Math.atan2(hO + yO - hQ - yQ, S.baza), kor.yon + Math.PI / 2, Math.atan2(hCh - hOn + (yuza[0] + yuza[2] - yuza[1] - yuza[3]) / 2, S.izEni));
    // butun mashina tashqi g'ildiraklari ustida og'adi: aylanish o'qi shu ikki g'ildirakning yerga tekkan chizig'i. Kuzov yerga botmasin: yon paneli tegib turadi
    if (kor.ogish !== 0) {
      const o = kor.ogish, th = Math.abs(o), z0 = guruh.rotation.z, px = -Math.sign(o) * i2, ce = Math.cos(th), se = Math.sin(th), u = S.en / 2 - i2;
      surish.set((Math.cos(z0) - Math.cos(z0 + o)) * px, (Math.sin(z0) - Math.sin(z0 + o)) * px, 0).applyAxisAngle(XO, guruh.rotation.x).applyAxisAngle(YO, guruh.rotation.y);
      guruh.position.add(surish); guruh.position.y += Math.max(0, u * se - S.klirens * ce, (u - S.en * 0.03) * se - S.balandlik * ce);
      guruh.rotation.z = z0 + o;
    }
    const soya = soyaTop(); if (soya) { const k = chek(1 - Math.abs(kor.ogish) / 0.12, 0, 1); soya.visible = k > 0; soya.material.opacity = k; }
    // kuzov prujinada: joyini osma() hisoblagan
    const oraliq = n => eO[n] + (egil[n] - eO[n]) * alfa;
    kuzov.position.y = chek(oraliq('z'), -0.09, 0.16);
    kuzov.rotation.set(chek(oraliq('boy'), -0.12, 0.12), 0, chek(oraliq('yon'), -0.15, 0.15));
    aylanish += h.vf * dt / S.gildirak;
    for (const gw of gildiraklar) { gw.oq.rotation.y = gw.old ? -h.burchak : 0; gw.g.rotation.x = aylanish; if (T.yuza) gw.oq.position.y = S.gildirak + (gw.oq.position.x > 0 === gw.old ? kor.burama : -kor.burama); }
  }

  // Tayyor modelni qo'yish: obj mahalliy o'qlari yuqoridagidek (+Z oldinga, boshi yer sathida, o'rtada). Quti olib tashlanadi.
  function modelQoy(obj, { gildirakBilan = true } = {}) {
    modelBor = true;
    kuzov.clear(); kuzov.add(obj);
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; for (const m of [].concat(o.material)) env.reg(m); } });
    if (gildirakBilan) for (const gw of gildiraklar) gw.oq.visible = false;
  }

  return {
    h, st, kor, guruh, kuzov, muhit, qoy, qadam, chiz, modelQoy, sozla, ochir,
    get radius() { return R; }, get kalit() { return kalit; }, get S() { return S; },
    ichki: { mt, egil, yol, Y, os, ob, ag, qop, qopK, sur, bq, BK, D: () => D, toliq: n => toliq(n * AYL), nisbat },                 // sinov va sozlash uchun
  };
}
