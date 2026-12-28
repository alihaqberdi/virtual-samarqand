// Kamera. Mashina ortidan prujinada ergashadi va mashina KETAYOTGAN tomonga qaraydi, kuzov qaragan tomonga emas: dum chiqsa kuzov
// ekranda burilib ko'rinadi. Burilishda nigoh ichkariga oldinlaydi: yo'lning davomi ochiladi, mashina ekranda tashqi chetga suriladi va burilish tugagach qaytadi.
// Mashina o'z o'qi atrofida aylanib ketsa kamera ergashmay turadi, keyin sekin ortiga qaytadi. Zarba va notekislik kamerani burchak bilan silkitadi, joyini emas.
// Tezlik hissi (TEZLIK) va orqada devor bo'lgandagi xulqi oldingi nusxadagidek. Hamma son shu ikki blokda. Mashina ikki g'ildirakka tursa kamera ham kuzov bilan
// birga og'adi: qaytmas nuqta yaqinlashgan sari dunyo qiyshayadi (xavf.js; tovush ham shu songa qaraydi).
import { heightAt } from '../../samarqand/js/terrain.js';
import { KAMERA, MASHINALAR } from './sozlama.js';
import { xavf } from './xavf.js';
import { yuzaBor } from './yuza.js';
import { kochaJoriy } from './kocha-rang.js';

const GR = 180 / Math.PI;
export const BURILISH = {
  // 1. Kamera qayerda turadi: orqa o'q ketayotgan yo'nalishning ortida, prujinada
  kechikish: 0.3,       // s: kamera shu vaqtga kechikib ergashadi. Kattaroq = kuzov ekranda ko'proq burilib ko'rinadi, lekin burilish ichi kamroq ko'rinadi
  engKech: 12,          // gradus: tik burilishda ham shundan ko'p orqada qolmaydi (ekran tor: yo'l davomi ko'rinib tursin)
  sonish: 0.7,          // prujina so'nishi: 1 = tebranmaydi, kichikroq = burilishdan chiqqanda oshib ketib qaytadi
  engTez: 120,          // gradus/s: kamera bundan tez aylanmaydi (urilganda va aylanib ketgandan keyin ko'z aynimasin)
  sekin: 1.2, tez: 4.5, // m/s: shu oraliqda kuzov yo'nalishidan harakat yo'nalishiga o'tadi (joyida turganda kuzov ortida turadi)
  orqaga: [105, 150],   // gradus: harakat kuzov yo'nalishidan shuncha burilgan bo'lsa mashina orqaga ketyapti: kamera yana kuzov ortiga o'tadi
  qoyib: 90,            // gradus/s: kuzov bundan tez aylansa kamera ergashmay turadi
  qoyibVaqt: 0.1, qaytVaqt: 0.8,      // s: shu vaqtda qo'yib yuboradi va qaytadan ergasha boshlaydi
  // 2. Nigoh burilish ichkarisiga necha gradus oldinlaydi (mashina ekranda shuncha tashqariga suriladi)
  nigohYon: 1.25,       // gradus har 1 m/s² yon tezlanishga: tez va keng burilishda asosiysi shu
  nigohAyl: 0.1,        // s: yo'l yo'nalishi burilish tezligi shu vaqtga ko'paytiriladi: sekin va tik burilishda qo'shiladi
  nigohEng: 16,         // gradus: chegarasi (silliq yetadi: amalda 12-13 dan oshmaydi)
  nigohChet: 0.42,      // mashina o'rtasi oyna yarmining shu ulushidan nari surilmaydi (tor oynada)
  kuzovChet: 1,         // kuzovning tashqi burchagi oyna yarmining shu ulushidan nari chiqmaydi: uzun mashinaning dumi tor oynada kesilmasin (0,93 da yo'l davomi qisman berkiladi, 1,04 da kesiladi)
  nigohTez: 6, nigohSonish: 0.65,     // prujinasi: rad/s va so'nishi (≈0,3 s da yetadi)
  nigohDum: [10, 40],   // gradus: dum shuncha chiqqan sari nigoh ketayotgan tomonga qaytadi: yonboshlab kelgan mashina tor oynada ham butun ko'rinsin
  dumUzoq: 0.7,         // m: mashina 90 gradus ko'ndalang kelganda kamera shuncha uzoqlashadi
  rulUlushi: 0.35,      // nigohning shu ulushi rulga qarab, qolgani haqiqiy yon tezlanishga: burilish boshida nigoh mashinadan oldin yuradi
  rulTutish: 7.5,       // m/s²: rulga qarab kutiladigan yon tezlanishning chegarasi
  // 3. Kameraning o'z og'ishi: burilish ichkarisiga, juda kam. Kuzov tashqariga og'adi: farqi yaqqol ko'rinadi
  ogish: 0.16,          // gradus har 1 m/s² yon tezlanishga
  ogishEng: 1.4,        // gradus
  ogishVaqt: 0.25,      // s
  // 4. Silkinish: faqat burchak. Kuchi zarbaning kvadrati bilan o'sadi, bir tekis so'nadi
  silkin: [1.0, 0.6, 1.3],            // gradus: eng kuchli zarbada tepaga-pastga, yonga, og'ish
  silkinVaqt: 0.4,      // s: eng kuchli zarba shu vaqtda so'nadi
  zarbaEng: 7,          // m/s: tezlik birdan shuncha o'zgarsa (devor) silkinish eng kuchli
  turtkiEng: 1.1,       // m/s: kuzov birdan shu tezlikda sakrasa (bordyur, chuqur) silkinish eng kuchli
  yolTitra: 0.05,       // gradus: tezlikda yo'lning mayda titrashi (30 km/soatda to'liq)
  yerTitra: 0.2,        // gradus: yo'l qoplamasidan tashqarida
  // relyefli sahifada yuqoridagi ikkalasi ishlamaydi: kamera kuzovning o'z sakrashidan qimirlaydi (yo'l notekisligi -> prujina -> kuzov). Mashinalarning farqi ham o'sha yerdan: prujinasi qattiq Damas ko'proq silkinadi
  yolSilkit: [0.3, 0.1],              // gradus har 1 m/s² ga: kuzovning tik tezlanishi (tepaga-pastga), yo'lning yonga turtishi (og'ish)
  yolSilkitEng: 0.5, yolSilkitVaqt: 0.016,      // gradus: chegarasi; s: silliqlash
  // 5. Ag'anish: mashina qaytarib bo'lmaydigan burchakka o'tgach kamera kuzov og'gan tomonga xavfOgish gradusgacha og'adi. Yiqilib bo'lgach yoki g'ildiraklar yerga qaytgach prujinada joyiga keladi
  xavfOgish: 5,         // gradus
  xavfBurchak: [10, 32],              // gradus: mashina shuncha og'ganda boshlanadi va to'liq bo'ladi. Undan oldin (qutqarsa bo'ladigan payt) kamera tekis turadi: kuzovning og'ishi yaqqol ko'rinsin
  xavfTez: 9, xavfSonish: 0.6,        // prujinasi: rad/s va so'nishi
  yiqilish: 0.85,       // yonboshiga tushgan lahzadagi silkinish (1: devorga to'liq urilish)
  sudralTitra: 0.32,    // gradus: yonboshida sirpanganda
  // 6. Yonboshida yotganda: kamera kuzov ortiga aylanib ketmaydi (tagi ko'rinib turadi), to'xtashga yaqin tag tomonga silliq aylanadi. R bosilsa darrov odatiy joyida
  tag: 45,              // gradus: kamera tag qaragan tomondan ko'pi bilan shuncha chetda turadi (0: tagiga tik qaraydi, 90: tagi ensiz tasma bo'lib qoladi)
  tagEng: 85,           // gradus: tomi kameraga qarab qolganda ham bundan ko'p aylanmaydi
  tagJim: [1.5, 4],     // m/s: shundan sekinlashganda aylanishni boshlaydi; yana shundan tez sirpansa ergashishga qaytadi
  tagAyl: [40, 90],     // gradus/s: kuzov yerda shundan tez aylanib turgan paytda kamera kutadi (tag qayerga qarab to'xtashi hali noma'lum); tanlagandan keyin ikkinchisidan tez aylansa, qayta tanlaydi
  tagTez: 3.6,          // 1/s: 1,3 s da yetib boradi
  tagOchiq: 0.8,        // kamera ortidagi bo'sh joy odatiy masofaning kamida shuncha ulushi bo'lgan burchakkacha aylanadi: devor yoki uy orqasiga kirmaydi
  // 7. Ikki g'ildirakdan to'rttasiga tushdi («turdi»): kamera bir marta cho'kib qaytadi (tebranib yurmaydi)
  tushishEng: 3.2,      // m/s: g'ildiraklar yerga shu tezlikda tekkanda eng kuchli
  tushish: [0.4, 2.1],  // gradus: tumshuqqa egilish, [yengil tushganda, tushishEng da]; og'gan tomoniga qaytishi shuning tushishYon ulushi
  tushishYon: 0.7,
  tushishTez: 26, tushishSonish: 0.42,   // prujinasi: rad/s va so'nishi (0,3 s da tinadi)
  // 8. Yangi ko'cha: yo'l chetidagi daraxtning shoxi kamera yo'lida bo'lsa, kamera shox ichidan emas, tagidan o'tadi
  tojZaxira: 0.3,       // m: shoxning pastki chetidan shuncha pastda
  tojTom: 0.45,         // m: lekin mashina tomidan kamida shuncha baland turadi (pastroq bo'lsa tom oldindagi yo'lni to'sadi)
  tojOldin: 0.6,        // s: shuncha oldin pasaya boshlaydi
  tojTez: [7, 3],       // 1/s: pasayish va qaytish (tebranmaydigan prujina)
  // 9. Zamin: kamera chizilgan sirtdan balandlik oladi (maydon, zina, supa), faqat yer relyefidan emas. Hamma son ko'chada, yo'l qoplamasi ustida tanlangan: faqat undan ortig'i (yoki kami) qo'shiladi, ko'chada hech narsa o'zgarmaydi
  yolQoplama: 0.14,     // m: yo'l qoplamasining yerdan balandligi
  zaminSezish: 0.1,     // s: nishabni (zina, qiyalik) shu vaqtda taniydi: undan keyin kamera kechikmasdan ergashadi
  zaminErk: 1.3,        // tanilgan nishabdan shuncha marta tikrog'i ham kechikmasdan o'tadi
  zaminVaqt: 0.12,      // s: birdan bo'lgan sakrash (bordyur, bitta g'ildirak chiqdi) shu vaqtda, silliq boshlanib yetib boradi
  tosiqZaxira: 0.3,     // m: usti kameradan shuncha past narsa (supa, zina, o'rindiq) kamerani to'smaydi (balandligi berilgan izlar: toqnashuv.js, .ust)
  pastKotar: 0.9, pastKorin: 0.75, pastTez: 5,      // orqada past narsa (supa) mashinani to'sib qolsa, kamera ko'pi bilan shuncha metr ko'tariladi; mashina orqasining shu balandlikdan yuqorisi ko'rinsin; 1/s
  yaqindaKotar: 0.7,    // m: devor to'sib kamera mashina tepasiga kelganda ko'pi bilan shuncha ko'tariladi (sozlamadagi 1,5 m da nigoh 27 gradus pastga qarab, ekranda faqat yer qolardi)
  engPast: 14,          // gradus: nigoh gorizontdan bundan ko'p pastga egilmaydi: ufq kadrning yuqori choragida qoladi. Odatdagi haydashda 8-10
};
// Har mashinaning o'z kamerasi: to'rttasi 40 km/soatda ham bir xil tuyulmasin. Jadvalda yo'q kalit (ko'r sinovdagi A, B, C, D) uchun hammasi bir xil.
//   baland, uzoq  m: odatiy joyidan shuncha baland va uzoq;  kechikish: ergashish kechikishiga ko'paytma;  ichga: burilish ichiga og'ishiga ko'paytma. Kamera hech qachon kuzov bilan
//   birga tashqariga og'maydi: aks holda kuzovning og'ishi ekranda ko'rinmay qoladi;  titra: yo'lning mayda titrashiga ko'paytma
export const FEL = {
  damas:  { baland: 0.3, uzoq: 0.3, kechikish: 1.15, ichga: 0, titra: 1.7 },        // baland furgon: yuqoridan ko'rinadi, kamera tekis turadi: kuzovning og'ishi to'liq bilinadi
  matiz:  { baland: -0.12, uzoq: -0.35, kechikish: 0.8, ichga: 0.7, titra: 1.35 },    // kichkina va chaqqon: yaqin, tez ergashadi
  nexia1: { baland: 0, uzoq: 0, kechikish: 1, ichga: 1, titra: 1 },
  nexia2: { baland: -0.05, uzoq: 0.25, kechikish: 1.1, ichga: 1.5, titra: 0.55 },       // og'ir va bosiq: yo'l titrashi kam, burilish ichiga yotadi
};
const ODATIY_FEL = { baland: 0, uzoq: 0, kechikish: 1, ichga: 1, titra: 1 };
// Tezlik hissi. Yer ekranda qancha tez yurishi tan(burchak / 2) / balandlik ga bog'liq: kamera pastroq va burchak kengroq bo'lsa yer tezroq yuguradi.
// O'zgarish shahar tezligida (20-50 km/soat) bo'lib o'tadi: ulushi 1 - exp(-tezlik / egri).
export const TEZLIK = {
  egri: 9,              // m/s: shu tezlikda o'zgarishning 63 foizi bo'ladi (32 km/soat). Kichikroq = past tezlikda ham kuchli
  burchak: 17,          // gradus: ko'rish burchagiga shuncha qo'shiladi
  yotiqEng: 100,        // gradus: keng oynada yotiq burchak shundan oshmaydi (16:9 da qo'shilgani 17 emas, ≈10 gradus bo'ladi: chetlari cho'zilib ketmasin)
  yaqin: 0.8,           // m: kamera shuncha yaqinlashadi (burchak kengayganda mashina ekranda kichrayib qolmasin)
  tomdan: 0.5,          // m: kamera mashina tomidan shuncha baland turguncha pasayadi. Kichikroq: yer tezroq yuguradi, lekin mashina oldidagi yo'lni to'sadi
  yolKorinsin: 23.5,    // m: mashinadan shuncha oldindagi yo'l tom ustidan ko'rinib tursin: baland mashinada (Damas) kamera shu sababli kamroq pasayadi
  egriPast: 4,          // m/s: pasayish shu tezlikda 63 foizga yetadi: burchakdan ertaroq, 10-30 km/soatda ham yer tez yugursin
  ortadi: 3.2, tushadi: 2, // 1/s: o'zgarish shu tezlikda ergashadi (gazda, sekinlashganda)
  tortish: 0.1,         // s²: har 1 m/s² tezlanishga kamera shuncha metr orqada qoladi, tormozda shuncha yaqinlashadi
  tortishEng: [-0.5, 0.7], // m: chegarasi (tormozda, gazda)
  tortishVaqt: 0.28,    // s: shu vaqtda ergashadi (kichikroq = keskinroq)
};
// Soya xaritasi eng keng burchakka hisoblanadi (shahar.js shu sonni o'qiydi)
KAMERA.tezlikdaBurchak = Math.max(KAMERA.tezlikdaBurchak, TEZLIK.burchak);

// ulanma.mashina: fizikaning o'zi (mashinaQur qaytargani). Berilmasa harakat yo'nalishi kadrlar orasidagi siljishdan topiladi.
export function kameraQur(camera, T, K, engTez, ulanma = {}) {
  const B = BURILISH, M = ulanma.mashina || null;
  let yon = 0, yonV = 0, nig = 0, nigV = 0, qiya = 0, erg = 1, zarb = 0, titra = 0, soat = 0;
  let og = 0, ogV = 0, tush = 0, tushV = 0, tushTomon = 1, tushJim = 0, FE = ODATIY_FEL, tagYon = null, tagBor = false, sT = 0, sY = 0; const xavfNat = {};      // ag'anish xavfidagi og'ish (rad) va tezligi; tushgandagi cho'kish (gradus)
  const felOl = () => { FE = (M && FEL[M.kalit]) || ODATIY_FEL; }; felOl();
  const supa = { t: 1, ust: 0, asos: 0 }; let supaK = 0;      // nur ustidan o'tgan past narsa; shu sababli ko'tarilish, m
  let zamin = 0, zamin0 = 0, sakrash = 0, sakrashV = 0, nishab = 0, tagi = -1e9, toj = 0, tojV = 0, masofa = K.masofa, burchak = K.burchak, kotar = 0, tez = 0, pas = 0, tezlanish = 0, vf0 = 0, past = 0, avval = null;
  const farq = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), chek = (v, a, b) => Math.min(b, Math.max(a, v));
  const silliq = (v, a, b) => { const t = chek((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, yumshoq = (v, e) => e * Math.tanh(v / e);
  // Orqada devor bo'lib kamera yaqinlashganda qancha ko'tarilishi kerak (0..1): eng yaqinda 1. Tezlik sababli yaqinlashish bunga kirmaydi.
  const yaqinlik = kerak => Math.min(1, Math.max(0, (kerak - masofa) / (kerak - K.engYaqin)));
  // Shu oynada burchakka ko'pi bilan qancha qo'shiladi
  const keng = () => Math.max(6, Math.min(TEZLIK.burchak, 2 * Math.atan(Math.tan(TEZLIK.yotiqEng * Math.PI / 360) / camera.aspect) * GR - K.burchak));
  // Tezlikda qancha pasayadi: tomi past mashinada ko'proq
  const pastQur = () => { const S = M ? M.S : Object.values(MASHINALAR).find(m => m.engTez === engTez), Y = TEZLIK.yolKorinsin; felOl(); past = S ? Math.max(0, K.balandlik + FE.baland - Math.max(S.balandlik + TEZLIK.tomdan, S.balandlik * (K.masofa + FE.uzoq - TEZLIK.yaqin + Y) / (Y - S.uzunlik / 2))) : 0; };

  // ---------- mashina qayoqqa ketyapti ----------
  // vf: oldinga tezlik; v: umumiy tezlik; sir: orqa o'q harakati kuzov yo'nalishidan necha radian chapda; om: kuzovning burilish tezligi; yolV: harakat
  // yo'nalishining burilish tezligi (rad/s); aY: yon tezlanish; kut: shu rul bilan kutiladigan yon tezlanish. Hammasida chap tomon musbat.
  const Q = { vf: 0, v: 0, sir: 0, om: 0, yolV: 0, aY: 0, kut: 0 };
  function harakat(kor, vf, dt) {
    let u, w, baza = 2.4;
    if (M) {
      const h = M.h, c = Math.cos(h.yon), s = Math.sin(h.yon); baza = M.S.baza;
      u = h.vx * c + h.vy * s; w = h.vy * c - h.vx * s; Q.om = h.aylTezlik; Q.aY = -h.aYon;
      Q.kut = chek(-u * Math.abs(u) * Math.tan(h.burchak) / baza, -B.rulTutish, B.rulTutish);
      const v2 = u * u + w * w, k = silliq(v2, 4, 16); Q.yolV = Q.om * (1 - k) + (u * Q.aY - w * h.aBoy) / Math.max(v2, 4) * k;
    } else if (avval && dt > 0) {
      const c = Math.cos(kor.yon), s = Math.sin(kor.yon), vx = (kor.x - avval.x) / dt, vy = (kor.y - avval.y) / dt;
      u = vx * c + vy * s; w = vy * c - vx * s; Q.om = Q.yolV = farq(avval.yon, kor.yon) / dt; Q.aY = Q.kut = u * Q.om;
    } else { u = vf; w = 0; }
    Q.vf = u; Q.v = Math.hypot(u, w); const wq = w - Q.om * baza / 2;                    // orqa o'qning yonga tezligi
    Q.sir = Q.v > 0.3 ? Math.atan2(wq, u) : 0;
  }

  // ---------- silkinish ----------
  function silkinish(kor, dt) {
    const e = M && M.ichki ? M.ichki.egil : null, yol = e && yuzaBor(T) ? M.ichki.yol : null, yV = yol ? yol.yonV * M.S.izEni / 2 : 0, vx = M ? M.h.vx : 0, vy = M ? M.h.vy : 0, zV = e ? e.zV : 0;
    if (avval && dt > 0) {
      const urildi = Math.hypot(vx - avval.vx, vy - avval.vy) - 14 * dt, sakradi = Math.abs(zV - avval.zV) - 6 * dt;      // gaz, tormoz va burilish bunchalik tez o'zgartira olmaydi
      if (urildi > 0.3) zarb = Math.min(1, zarb + Math.sqrt(urildi / B.zarbaEng));
      if (sakradi > 0.05 && tushJim <= 0) zarb = Math.min(1, zarb + Math.sqrt(sakradi / B.turtkiEng)); tushJim -= dt;
      zarb = Math.max(0, zarb - dt / B.silkinVaqt); soat += dt;
      const maq = M && M.h.agdarilgan ? B.sudralTitra * silliq(Q.v, 0.5, 9) : silliq(Math.abs(Q.vf), 1, 8.3) * (yol ? 0 : T.yolda && !T.yolda(kor.x, kor.y) ? B.yerTitra : B.yolTitra) * FE.titra; titra += (maq - titra) * (1 - Math.exp(-dt * 5));
      const k = 1 - Math.exp(-dt / B.yolSilkitVaqt), J = yol && !M.h.agdarilgan ? 1 : 0; sT += (J * B.yolSilkit[0] * (zV - avval.zV) / dt - sT) * k; sY += (J * B.yolSilkit[1] * (yV - avval.yV) / dt - sY) * k;
    }
    avval = { x: kor.x, y: kor.y, yon: kor.yon, vx, vy, zV, yV };
  }
  if (ulanma.hodisa) ulanma.hodisa.on('agandi', () => { zarb = Math.max(zarb, B.yiqilish); });      // yonboshiga tushish mashina tezligini birdan o'zgartirmaydi: zarbasi hodisadan
  if (ulanma.hodisa) {
    ulanma.hodisa.on('kotarildi', m => { if (m && m.tomon) tushTomon = m.tomon; });
    // to'rt g'ildirakka tushdi: prujinaga bir turtki. 0,591: shu so'nishda cho'qqisi turtki / chastotaning shuncha ulushi
    ulanma.hodisa.on('turdi', m => { const k = chek(((m && m.kuch) || 0) / B.tushishEng, 0, 1); tushV = -(B.tushish[0] + (B.tushish[1] - B.tushish[0]) * k) * B.tushishTez / 0.591; tushJim = 0.15; });
  }
  const shovqin = (f, q) => (Math.sin(soat * f * 6.283 + q) + Math.sin(soat * f * 0.618 * 6.283 + q * 2.7)) / 2;

  // zamin: kamera hisobining boshi, mashina ostidagi chizilgan sirt (kor.qop: to'rt g'ildirak tagidagi to'shamaning o'rtachasi, mashina.js) minus yo'l qoplamasi; tagi: kamera shu joyda bundan past tushmaydi
  const zaminOl = kor => kor.h + (kor.qop === undefined ? 0 : kor.qop - B.yolQoplama);
  const tagiOl = kor => { const x = kor.x - Math.cos(yon) * masofa, y = kor.y - Math.sin(yon) * masofa; return heightAt(x, y) + 0.9 + Math.max(0, (T.qoplama ? T.qoplama(x, y) || 0 : 0) - B.yolQoplama); };

  function zaminYur(kor, vf, dt) {
    if (!(dt > 0)) return; const z = zaminOl(kor), d = z - zamin0, q = Math.exp(-dt / B.zaminVaqt), e = 0.05 * dt, k = nishab * B.zaminErk * dt, w = 2 / B.zaminVaqt, L = Math.abs(vf) * 0.2 + 0.2, n = Math.max(1, Math.ceil(dt * 120)), t = dt / n;
    sakrash -= d - chek(d, Math.min(0, k) - e, Math.max(0, k) + e); nishab += (chek(d / dt, -L, L) - nishab) * (1 - Math.exp(-dt / B.zaminSezish));
    for (let i = 0; i < n; i++) { sakrashV -= (w * w * sakrash + 2 * w * sakrashV) * t; sakrash += sakrashV * t; }
    zamin0 = z; zamin = z + sakrash; tagi += (tagiOl(kor) - tagi) * (1 - q);
  }

  // Mashinadan orqaga m metrgacha yo'l ochiqmi: 1 (ochiq) yoki devorgacha bo'lgan ulush. Uchta parallel nur: o'rtasi va ikki yonda K.yonZaxira metrda.
  function ochiq(kor, m, a = yon) {
    const c = Math.cos(a), s = Math.sin(a), z = K.yonZaxira || 0, H = zamin + K.balandlik + FE.baland - past * pas - B.tosiqZaxira; supa.asos = zamin + B.yolQoplama + B.pastKorin; let t = T.nur(kor.x, kor.y, kor.x - c * m, kor.y - s * m, H, supa);      // H: usti shundan past narsa to'smaydi
    if (z) for (const y of [-z, z]) t = Math.min(t, T.nur(kor.x - s * y, kor.y + c * y, kor.x - s * y - c * m, kor.y + c * y - s * m, H));
    return t;
  }

  // Orqadagi past narsa (supa cheti) mashinaning orqasini to'sadi: chetidan mashina orqasining pastKorin balandligi ko'rinadigan joygacha qancha ko'tarilish kerak. ochiq() dan keyin chaqiriladi
  const supaKerak = m => { if (supa.t >= 1) return 0; const e = supa.t * m, u = supa.ust - zamin, y = supa.asos - zamin; return chek(u + (u - y) * (m - e) / Math.max(0.3, e - (M ? M.S.uzunlik / 2 : 2)) - baland(), 0, B.pastKotar); };

  // Shox ichiga kirmaslik uchun kamera qancha pasayishi kerak, m (yangi ko'chadan boshqa joyda 0). v: tezlik: yo'lning tojOldin soniyalik davomi ham qaraladi
  const baland = () => K.balandlik + FE.baland - past * pas + Math.min(K.yaqindaBalandlik || 0, B.yaqindaKotar) * kotar, tojChek = () => Math.max(0, baland() - (M ? M.S.balandlik : 1.45) - B.tojTom);      // kameraning mashina turgan yerdan balandligi; ko'pi bilan qancha pasaysa bo'ladi
  function tojKerak(kor, v) {
    const KO = kochaJoriy(); if (!KO) return 0;
    const c = Math.cos(yon), s = Math.sin(yon), h = baland(); let kerak = 0;
    for (let i = 0; i < 4; i++) { const m = masofa - i / 3 * v * B.tojOldin, x = kor.x - c * m, y = kor.y - s * m, t = KO.tojPasti(x, y, 0.1); if (t < 99) kerak = Math.max(kerak, zamin + h + B.tojZaxira - heightAt(x, y) - t); }
    return Math.min(kerak, tojChek());
  }

  // Yonboshida yotgan mashinaning tagi ko'rinadigan burchak. Ikki tomonga ham ochiq joy tugaguncha qaraladi, tagi yaxshiroq ko'rinadigani olinadi; farqi kam bo'lsa kamera qimirlamaydi
  function tagBurchak(kor) {
    const d = farq(yon + Math.PI, kor.yon + (M.h.ogish > 0 ? 1 : -1) * Math.PI / 2) * GR, m = K.masofa + FE.uzoq; let eng = Math.abs(d) - 8, joy = yon;      // d: kamera turgan tomondan tag qaragan tomongacha
    for (const s of d < 0 ? [-1, 1] : [1, -1]) {
      const yol = s * d < 0 ? 360 - Math.abs(d) : Math.abs(d), kerak = Math.min(yol - B.tag, B.tagEng); let b = 0;
      while (b < kerak && ochiq(kor, m, yon + s * Math.min(kerak, b + 6) / GR) >= B.tagOchiq) b = Math.min(kerak, b + 6);
      if (b > 0 && Math.min(yol - b, 180) < eng) { eng = yol - b - 8; joy = yon + s * b / GR; }
    }
    return joy;
  }

  // Nigoh ichkariga ko'pi bilan qancha burilishi mumkin (rad): kuzovning tashqi burchagi oyna ichida qolsin. tomon: 1 chapga burilish (mashina ekranda o'ngga suriladi), -1 o'ngga
  function nigohJoyi(kor, tomon) {
    const S = M ? M.S : null, L = (S ? S.uzunlik : 4.4) / 2, W = (S ? S.en : 1.66) / 2, d = farq(yon, kor.yon), c = Math.cos(d), s = Math.sin(d); let eng = 0;
    for (const a of [-L, L]) for (const b of [-W, W]) eng = Math.max(eng, Math.atan2(-tomon * (a * s + b * c), Math.max(0.5, masofa + a * c - b * s)));
    return Math.max(0.03, Math.atan(B.kuzovChet * Math.tan(camera.fov / 2 / GR) * camera.aspect) - eng);
  }

  function qoy(kor) {
    const px = kor.x - Math.cos(yon) * masofa, py = kor.y - Math.sin(yon) * masofa, p = past * pas + Math.min(toj, tojChek()), a = yon + nig, D = masofa + K.nishonOldinga, H = zamin, ky = Math.max(heightAt(px, py) + 0.9, tagi, H + K.balandlik + FE.baland - p + Math.min(K.yaqindaBalandlik || 0, B.yaqindaKotar) * kotar + supaK);
    camera.position.set(px, ky, -py);
    camera.lookAt(px + Math.cos(a) * D, Math.max(H + K.nishonBalandlik - p, ky - Math.tan(B.engPast / GR) * D), -(py + Math.sin(a) * D));      // nishon ham shuncha pasayadi: ufq kadrda joyida qoladi
    const z = zarb * zarb, t = titra, sE = B.yolSilkitEng;
    camera.rotateZ(qiya + og + (tush * B.tushishYon * tushTomon + z * B.silkin[2] * shovqin(11, 1.3) + t * 0.6 * shovqin(9, 4.1) + yumshoq(sY, sE)) / GR);
    camera.rotateX((tush + z * B.silkin[0] * shovqin(14, 0) + t * shovqin(13, 2.2) + yumshoq(sT, sE)) / GR);
    if (z > 0) camera.rotateY(z * B.silkin[1] * shovqin(12, 5.2) / GR);
    if (Math.abs(camera.fov - burchak) > 0.02) { camera.fov = burchak; camera.updateProjectionMatrix(); }
  }

  return {
    // Bir zumda mashina ortiga qo'yish (start, qaytish, sinov).
    tikla(kor) {
      yon = kor.yon; burchak = K.burchak; yonV = nig = nigV = qiya = og = ogV = tush = tushV = zarb = titra = sT = sY = tez = pas = tezlanish = vf0 = 0; erg = 1; avval = tagYon = null; tagBor = false; pastQur(); zamin = zamin0 = zaminOl(kor); sakrash = sakrashV = nishab = 0;
      // orqada devor bo'lsa darhol yaqin va baland holatda boshlanadi (birinchi kadrda devor ichidan ko'rsatmaslik uchun)
      const D0 = K.masofa + FE.uzoq, t = ochiq(kor, D0);
      masofa = t < 1 ? Math.max(K.engYaqin, D0 * t - 0.5) : D0;
      supaK = supaKerak(masofa); kotar = yaqinlik(D0); toj = tojKerak(kor, 0); tojV = 0; tagi = tagiOl(kor);
      qoy(kor);
    },
    // kor: mashinaning kadrdagi holati (x, y, yon, h); vf: oldinga tezlik; dt: kadr vaqti.
    yangila(kor, vf, dt) {
      harakat(kor, vf, dt); silkinish(kor, dt); zaminYur(kor, vf, dt);
      const yotibdi = M && M.h.agdarilgan, ayl = Math.abs(Q.om) * GR;
      if (!yotibdi || Q.v > B.tagJim[1]) { tagYon = null; tagBor = false; }
      else if (Q.v < B.tagJim[0]) { if (ayl > B.tagAyl[1]) tagBor = false; if (!tagBor) { tagBor = ayl < B.tagAyl[0]; tagYon = tagBor ? tagBurchak(kor) : yon; } }
      const yurish = silliq(Q.vf, B.sekin, B.tez), nishon = kor.yon + (yotibdi ? 1 : silliq(Q.v, B.sekin, B.tez)) * (1 - silliq(Math.abs(Q.sir) * GR, B.orqaga[0], B.orqaga[1])) * Q.sir;
      // aylanib ketganda qo'yib yuboradi
      const boshi = 1 - silliq(Math.abs(Q.om) * GR, B.qoyib - 10, B.qoyib + 20); erg += (boshi - erg) * (1 - Math.exp(-dt / (boshi < erg ? B.qoyibVaqt : B.qaytVaqt)));
      // joyi: prujina. Yo'l tik burilsa kamera shu burilishning bir qismini oldindan oladi: engKech dan ko'p orqada qolmaydi
      const kech = B.kechikish * FE.kechikish, w = 2 * B.sonish / kech, x = Math.abs(Q.yolV) * kech / (B.engKech / GR), oldin = (x > 0.001 ? 1 - Math.tanh(x) / x : 0) * Q.yolV * erg, eng = B.engTez / GR;
      // nigoh: burilish ichkarisiga
      const aY = Q.aY * (1 - B.rulUlushi) + Q.kut * B.rulUlushi, chet = Math.atan(B.nigohChet * Math.tan(camera.fov / 2 / GR) * camera.aspect);
      const istak = B.nigohYon / GR * aY + B.nigohAyl * Q.yolV, nMaq = yurish * (1 - silliq(Math.abs(Q.sir) * GR, B.nigohDum[0], B.nigohDum[1])) * yumshoq(istak, Math.min(B.nigohEng / GR, chet, nigohJoyi(kor, istak < 0 ? -1 : 1))), nw = B.nigohTez, ns = B.nigohSonish;
      // ag'anish xavfi: ikki g'ildirakda kuzov og'gan tomonga (chapga og'sa camera chapga: rotateZ musbat)
      const xv = M && M.ichki ? xavf(M, xavfNat) : null, xd = xv && xv.ikkita ? silliq(xv.burchak * GR, B.xavfBurchak[0], B.xavfBurchak[1]) : 0, oMaq = xd > 0 ? -xv.tomon * xd * B.xavfOgish / GR : 0, ow = B.xavfTez;
      const n = Math.max(1, Math.ceil(dt * 120)), d = dt / n, tk = tojKerak(kor, vf), tw = B.tojTez[tk > toj ? 0 : 1];
      for (let i = 0; i < n; i++) {
        yonV += tagYon !== null ? (B.tagTez * B.tagTez * farq(yon, tagYon) - 2 * B.tagTez * yonV) * d : (w * w * farq(yon, nishon) * erg - 2 * B.sonish * w * (yonV - oldin)) * d; yonV = chek(yonV, -eng, eng); yon += yonV * d;
        nigV += (nw * nw * (nMaq - nig) - 2 * ns * nw * nigV) * d; nig += nigV * d;
        ogV += (ow * ow * (oMaq - og) - 2 * B.xavfSonish * ow * ogV) * d; og += ogV * d;
        tushV += (-B.tushishTez * B.tushishTez * tush - 2 * B.tushishSonish * B.tushishTez * tushV) * d; tush += tushV * d;
        tojV += (tw * tw * (tk - toj) - 2 * tw * tojV) * d; toj += tojV * d;
      }
      // kameraning o'z og'ishi: burilish ichiga ozgina, qanchaligi mashinasiga qarab
      qiya += ((1 - xd) * FE.ichga * chek(B.ogish * Q.aY * yurish, -B.ogishEng, B.ogishEng) / GR - qiya) * (1 - Math.exp(-dt / B.ogishVaqt));

      const E = TEZLIK.tortishEng, k = 1 - Math.exp(-Math.abs(vf) / TEZLIK.egri);
      tez += (k - tez) * (1 - Math.exp(-dt * (k > tez ? TEZLIK.ortadi : TEZLIK.tushadi)));
      const kp = 1 - Math.exp(-Math.abs(vf) / TEZLIK.egriPast); pas += (kp - pas) * (1 - Math.exp(-dt * (kp > pas ? TEZLIK.ortadi : TEZLIK.tushadi)));
      if (dt > 0) { const a = Math.min(10, Math.max(-10, (vf - vf0) / dt)); tezlanish += (a - tezlanish) * (1 - Math.exp(-dt / TEZLIK.tortishVaqt)); vf0 = vf; }      // urilganda tezlik bir qadamda yo'qoladi: tezlanish cheklanadi
      const maqsad = K.masofa + FE.uzoq - TEZLIK.yaqin * tez + Math.min(E[1], Math.max(E[0], TEZLIK.tortish * tezlanish)) + B.dumUzoq * silliq(Math.abs(Math.sin(farq(yon, kor.yon))), 0.2, 1);
      burchak = K.burchak + keng() * tez;
      const t = ochiq(kor, maqsad);
      supaK += (supaKerak(maqsad) - supaK) * (1 - Math.exp(-dt * B.pastTez));
      const ruxsat = t < 1 ? Math.max(K.engYaqin, maqsad * t - 0.5) : maqsad;
      masofa = ruxsat < masofa ? ruxsat : masofa + (ruxsat - masofa) * (1 - Math.exp(-dt * (t < 1 || masofa < maqsad - 0.8 ? 3 : 12)));   // devordan tez yaqinlashadi, sekin uzoqlashadi
      kotar += (yaqinlik(maqsad) - kotar) * (1 - Math.exp(-dt * 9));           // ko'tarilish silliq: bir kadrda sakramaydi
      qoy(kor);
    },
    engKeng() { return K.burchak + K.tezlikdaBurchak; },
    sozla(v) { engTez = v; pastQur(); },          // boshqa mashina
    // Sinov uchun: ichki burchaklar (gradus)
    holat: () => ({ zamin, joy: yon * GR, nigoh: nig * GR, qiya: qiya * GR, ogish: og * GR, tush, erg, zarb, masofa, burchak, toj, tag: tagYon === null ? null : farq(yon, tagYon) * GR, yol: [sT, sY] }),
  };
}
