// Virtual Samarqand: sozlanadigan sonlar. Tezlik, og'irlik, burilish, kamera, yo'lak va sifat shu faylda, nomi bilan.
// Birliklar: metr, soniya, kilogramm, nyuton, radian. Xarita koordinatasi: x sharq, y shimol, boshi Registon markazi.

export const VERSIYA = 'O-078a';

// Fizika qadami (soniya). Kadr tezligiga bog'liq emas: sinovdagi aylanish vaqti har safar bir xil chiqadi.
export const QADAM = 1 / 120;

// ---------- motor, stsepleniye, shina: hamma mashinaga umumiy sonlar ----------
export const MOTOR = {
  quvvatKopaytma: 1,      // hamma mashinaning kuchi shuncha barobar: 1 = haqiqiy son. O'yin sust tuyulsa, faqat shu ko'tariladi
  haydovchi: 75,          // kg, haydovchi bo'sh og'irlikka qo'shiladi
  foydali: 0.92,          // taxmin: motor momentining g'ildirakkacha yetib boradigan ulushi (uzatma isrofi)
  bolak: 6,               // har fizika qadami motor va g'ildirak uchun shuncha mayda bo'lakka bo'linadi
  pastMoment: 0.45,       // taxmin: aylanish nolga tushganda moment eng kattasidan shuncha ulushga kam
  ishqalanish: [0.1, 0.14],   // taxmin: gazsiz motorning tormozlashi, eng katta moment ulushida: salt yaqinida va eng yuqori aylanishda qo'shiladigani
  ochishAyl: 450,         // ayl/daq: stsepleniye birdan qo'yib yuborilganda aylanish shundan pastga tushsa, motor o'chadi (hisoblangan chegara: 450-680, manba 3.2)
  pastAyl: 760,           // ayl/daq: yordamchi ishlayotganda aylanish bundan pastga tushmaydi (u motorni o'chirmaydi)
  starterAyl: 230,        // ayl/daq: starter motorni shu tezlikda aylantiradi
  mufta: 2,               // stsepleniye o'tkaza oladigan eng katta moment = eng katta momentning shuncha barobari (taxmin; 1,5-2,5 da natija deyarli bir xil: kuchni shina cheklaydi, manba 3.5)
  bosish: 0.06,           // s: stsepleniye shuncha vaqtda uziladi
  tashlash: 0.08,         // s: Shift qo'yib yuborilganda pedal shuncha vaqtda to'liq qaytadi (manba 3: 0,04-0,16)
  qutiInersiya: 1,        // kg·m²: uzatma qutisi, kardan va yarim o'qlar, g'ildirak tomonidan qaralganda (taxmin)
  oqBikrlik: 8000,        // N·m/rad: yarim o'qlarning buralish bikrligi (taxmin, manba 3: 5000-12000). Mashina shu prujinada 3 Hz bilan silkinadi
  oqSonish: 60,           // N·m·s/rad: silkinishning so'nishi (taxmin: gazsiz tashlansa 5-6, to'liq gazda 1-2 marta silkinsin, manba 3.2)
  tinchish: [0.4, 2],     // s: sirpanish tugagach yordamchi shuncha vaqtdan keyin qaytadi: aylanish yetarli bo'lsa (S.ulanishAyl), aks holda
  saltKuch: 0.15,         // stsepleniye tashlanganda salt aylanishni ushlaydigan kuch, eng katta moment ulushida (taxmin)
  ochganMoment: 0.35,     // o'chgan motorni aylantirishga ketadigan moment, eng katta moment ulushida (taxmin)
  ochganUzatmada: 2.2,    // s: motor o'chgach mashina shuncha vaqt uzatmada turadi va prujinada silkinib tinadi (gaz bosilsa starter darrov uzadi)
  almashPast: 0.74,       // pastki uzatmada aylanish yuqoridagi chegaraning shu ulushidan kam bo'lsa, pastga almashadi
  orqagaKutish: 0.2,      // s: to'xtagandan keyin S bosib turilsa, shuncha vaqtdan keyin orqaga yuradi
  dumalash: 0.015,        // taxmin: g'ildirak dumalash qarshiligi, og'irlik ulushi
  sekinTinish: 0.05,      // m/s²: 3 m/s dan sekin va gazsiz paytda qo'shimcha sekinlashuv. 0,5 edi: 5 km/soatdan 1,5 m da to'xtab qolardi, haqiqiy Nexia 6 m g'ildiraydi (manba 4.5)
  qolTormozVaqti: [0.15, 0.03],     // s: dastani tortishga va tushirishga (taxmin). Kuchi har mashinada o'ziniki: MASHINALAR dagi qolTormozKuch
  sirpanishToliq: 3,      // m/s: shina yerdan shuncha tez sirpansa, tutishi eng pastga tushadi (S.sirpanishTutish)
  sirpanishKor: 4.5,      // m/s: g'ildirak yerdan shuncha tez aylansa, sirpanish ko'rsatkichi (tovush, tutun, iz) 1 ga yetadi
  qulfTutish: 0.82,       // tormozda qulflangan g'ildirakning tutishi (to'liq tutish ulushi)
  orqaTormoz: 0.65,       // orqa o'q oyoq tormozida o'zi ushlay oladigan kuchning ko'pi bilan shuncha ulushini oladi: avval old g'ildirak qulflanadi (ulushi taxmin)
  fokusAyl: 1500,         // ayl/daq: stsepleniye bosiq turganda oynadan chiqilsa, motor shungacha tushgandan keyin yumshoq qo'yiladi
  siltanVaqti: 0.55,      // s: motor o'chgach starter shuncha vaqtdan keyin aylana boshlaydi
};

// ---------- fizika 2: shina, rul qo'li, og'irlik ko'chishi, ag'anish ----------
// Hamma mashinaga umumiy. «taxmin» deb yozilgani manbada topilmagan, sezgi bilan qo'yilgan. Mashinaning o'z sonlari (og'irlik markazi,
// iz eni, tutish, rul burchagi) MASHINALAR da: kim ag'anadi, kim sirpanadi o'shalardan chiqadi, bu yerda hech bir mashinaning nomi yo'q.
export const FIZIKA = {
  // shinaning yon kuchi: sin(C·atan(...)), cho'qqisidan keyin kamayadi. Cho'qqisi necha gradusda va kuchi qancha: har mashinaning o'zida (shina: old, orqa)
  shakl: 1.45,            // C: cho'qqidan keyin qancha kamayadi: 20 gradusda 92 %, 45 da 82 % (manba 4.1: sirpanganda 83-94 %)
  qiyalik: 2.1,           // boshida qancha tik: cho'qqi burchagining uchdan birida kuchning ≈60 % i (haqiqiy yo'l shinasi; oldin 2 gradusda 69 % edi)
                          // Yengil yuklangan orqa o'q yukiga nisbatan qattiqroq: oldi tortadigan uch mashinada orqasiniki o'ziniki (MASHINALAR, shina.tik: 3, ya'ni 1 g ga ≈3 gradus sirpanadi, 4,5 emas; taxmin). Usiz ketma-ket
                          // A-D bosilganda dum har almashishda yig'ilib, 50 km/soatda ham mashina aylanib ketardi. Cho'qqisi va undan keyingi sirpanish o'zgarmaydi: qo'yish va qo'l tormozi hunari qoladi
  choqqiBoy: 0.12,        // bo'ylama sirpanish shuncha ulushda cho'qqiga yetadi: g'ildirak sirpansa yoki qulflansa yon kuch kamayadi (taxmin)
  oldTutish: 1, orqaTutish: 1,      // hamma mashinaga umumiy ko'paytiruvchi (qor.js kamaytiradi)
  pastTez: 3,             // m/s: shundan sekinda sirpanish burchagi yumshatiladi, mashina rul chizgan aylanadan yuradi
  kuchMasofa: 0.3,        // m: shina kuchi shuncha yo'l bosilguncha yig'iladi (taxmin: 0,3-0,5)
  kuchTezligi: 25,        // 1/s: sekin yurganda ham shundan sekin yig'ilmaydi (aks holda to'xtayotgan mashina chayqaladi)
  yukDaraja: 0.86,        // yuk ikki barobar oshsa kuch 2^0,86 barobar oshadi, ya'ni tutish 9 % kamayadi (manba 4.3: daraja 0,7-0,9, o'lchangan namuna 0,82)
  darholBoy: 0.5,         // gaz va tormozda yukning shuncha ulushi darhol ko'chadi, qolgani kuzov cho'kishi bilan (taxmin)
  tormozOyoq: [4.5, 12],  // 1/s: tormoz pedalini bosish va qo'yib yuborish (0,2 s da oxirigacha): qisqa bosish yengil tormoz (taxmin)
  yuzaTutish: [1, 0.93, 0.8],       // asfalt, plitka maydon, tuproq yoki o't: tutishi asfaltga nisbatan (tuproq: ilmiy o'lchov, qolgani taxmin). Relyefli sahifada yer.js o'zi beradi
  yuzaQarshilik: [0, 0.03, 0.45],   // m/s²: shu yuzalarda qo'shimcha dumalash qarshiligi (taxmin)
  chiyil: 0.62,           // shina cho'qqi burchagining shu ulushidan boshlab eshitiladi
  burilishInersiya: 0.8,  // bir jinsli quti inersiyasining ulushi. Nexia 1,52 m², old va orqa o'q masofalari ko'paytmasi ham 1,52 (yengil mashinada ikkisi teng chiqadi); haqiqiysidan oshirilmaydi
  osma: 0.12,             // osma va shina egilishi ag'anish chegarasini shuncha ulushga pasaytiradi. Damas: qattiq kuzov 0,96 g, bizda 0,85 g (o'lchangan: bo'sh mashina qiya
                          // stolda 0,91 g; ichida odam bilan 0,85-0,87, manbadagi oraliq 0,75-0,91). Kichikroq: Damas qiyinroq ag'anadi
  shaharTez: [75 / 3.6, 95 / 3.6],  // m/s. O'yin uchun, haqiqiy emas: ko'cha tezligida orqa shina shina.shahar ga ko'proq ushlaydi ([0] gacha to'liq, [1] dan tezda yo'q). Klavish qo'ldan qo'polroq: A-D ni almashtirib to'g'rilagan yangi odam
                          // 50 km/soatda (80 yurishdan 40-50 tasi) va 65-72 da (62-74 tasi) aylanib ketardi. 95 dan tezda qo'shilmaydi: siltash hunari (85-95) qoladi. MASHINALAR da shahar: 0 yozilsa o'chadi
  darhol: 0.3,            // yon kuchning shuncha ulushi yukni darhol ko'chiradi, qolgani kuzov prujinada og'ishi bilan (taxmin). Birdan burilganda kuzov muvozanatidan
                          // oshib ketadi, yuk ham: ichki g'ildirak shu lahzada ko'tariladi
  differensial: 0.35,     // ochiq differensial: ichki g'ildirak yengillashsa, tashqisiga shuncha ulush qoladi (taxmin)
  tormozRulda: 0.05,      // burilishda haydovchi old tormozni shuncha ulushga bo'shatadi: tortuvchi old g'ildirakda motor tormoziga ham joy qolsin (aks holda u sirpanib-tutib titraydi)
  tormozOrqa: 0.2,        // burilishda tormoz orqa shina kuchining kamida shuncha ulushini oladi (taxmin). Old o'qniki har mashinada o'ziniki: MASHINALAR, tormozRul
  tormozRulTez: [48 / 3.6, 68 / 3.6],      // m/s: MASHINALAR dagi tormozRul ning birinchi soni shu tezlikkacha, ikkinchisi shundan tezda (orasida bir tekis)
  blokRulda: 0.35,        // old shina cho'qqisining shu ulushidan ortiq burilayotgan bo'lsa, birdan bosilgan tormoz old g'ildirakni qulflatmaydi (to'g'ri yo'lda S.blokVaqti qulflanadi)
  gazRulTez: [63 / 3.6, 72 / 3.6], gazRulPast: [45 / 3.6, 55 / 3.6],         // m/s: MASHINALAR dagi gazRul ning birinchi soni gazRulTez[0] gacha, ikkinchisi gazRulTez[1] dan tezda (orasida bir tekis). gazRulPast dan sekinda ta'sir yo'q, ikkinchisida to'liq
  gazKuch: 1,             // hamma mashinaning gazRul i shuncha barobar (0..1): manzilda &gaz=0.5, bo'lmasa sahifadan oldin yozilgan window.__gaz (gazKuchOl, pastda). Ko'r sinovda solishtirish uchun
  // Burilishda W bosiq tursa ham haydovchining oyog'i gazni bo'shatadi: tortuvchi shinaning yon sirpanishi cho'qqisining gazRuldaS[0] ulushiga yetganda boshlaydi, [1] da pedal shuncha ulushga kam (to'g'ri yo'lda ta'siri yo'q).
  // gazRuldaDum: orqa shina cho'qqisining [0] ulushidan o'tib sirpana boshlasa oyoq qaytadi, [1] da pedal to'liq (oldi tortadigan mashinada). Yashirin emas: ekrandagi pedal ko'tariladi, motor pasayadi. Manzilda &oyoq=0 ... 1
  // (gazKuchOl, pastda). Usiz (0) W + D da 40 km/soatda 90 gradusga yonga 16-18 m ketardi
  gazRulda: 0.5, gazRuldaS: [0.25, 1], gazRuldaDum: [0.8, 1.2],
  gazUlushi: 1,           // tortish yon tutishning shuncha ulushini band qiladi (1: to'liq doira)
  // rul
  qolTez: [1500, 58],     // gradus/s, qo'l rulni ko'pi bilan shunday tez buradi: turganda rul chambaragida (old g'ildirakka S.rulNisbat marta kam yetadi), yo'lda old g'ildirakda. Yo'ldagisi rul
                          // nisbatiga qarab sal o'zgaradi (pastda, rulFarq). Chambarakda 910-1280 (manba 7: favqulodda o'rtacha 262-294, boshlanishida 700-900; klavishda oldindan
                          // tayyorlanish yo'q, shuning uchun tezroq). 110 qilinsa javob deyarli tezlashmaydi, yangi odam esa Matizda 9 aylanadan 6 tasida aylanib ketadi
  rulAsos: 22.5, rulFarq: 0.4,  // yo'lda ham qo'lning tezligi va tezlanishi rul nisbatiga qarab: (rulAsos / S.rulNisbat) ^ rulFarq marta. Nexia 1 da 1,01, Damasda 1,03, Nexia 2 da 1,06, Matizda 1,15. 0: hammasida bir xil, 1: haqiqiy nisbat (unda Matizda bosib turadigan yangi odam aylanib ketadi)
  rulTez: 8,              // m/s: qo'l tezligi va tezlanishi shu tezlikda ikki sonining o'rtasida (taxmin)
  rulDaraja: 4,           // o'tishning tikligi: katta bo'lsa, sekin burchakda qo'l tez, yo'lda oddiy haydovchiniki
  qolTezlan: [640, 330],  // gradus/s², old g'ildirakda: qo'l rulni noldan shunday tezlashtiradi (turganda va tezda): qisqa bosish kichik to'g'rilash, uzun bosish to'liq burilish bo'ladi. Tezdagisi
                          // ham rulFarq bilan mashinaga qarab sal o'zgaradi (taxmin: 0,15 s bosish 0,25-0,32 g bersin)
  qolQarshi: [3, 0.25],   // mashina narigi tomonga burilayotganda (dumni ushlash, ilon izi) qo'l shuncha marta tez tezlashadi; narigi tomonga yon kuch shu g ga yetganda to'liq
  qolYol: [13, 20, 0],    // m/s, ulush: yo'l tezligida qo'l shu oraliqda shuncha ulushga sekinlashadi (0: sekinlashmaydi)
  rulUsul: 'sezgi',       // 'sezgi': qo'l old shina cho'qqisida sekinlashadi; 'chin': rulni shina momenti og'irlashtiradi (manzilda &rul=chin; izohi mashina.js, rulQoli)
  rulChegara: [0.8, 1.1, 0.95],     // 'sezgi': sirpanish burchagi cho'qqining 80 % idan boshlab qo'l sekinlashadi, 110 % ida 95 % sekin
  rulYuk: [0.3, 0.7, 0.2],          // 'sezgi': shina yuklangan sari qo'l sal sekinlashadi: cho'qqining 30 % idan 70 % igacha, shuncha ulushga (taxmin). Oshirilsa rul sust bo'lib qoladi
  rulYukTez: [4, 12],     // 'sezgi', m/s: bu sekinlashish shu oraliqda to'liq kuchga kiradi: ko'cha burchagida qo'l tez, yo'lda vazmin
  rulOgir: 0.8,           // 'chin': rul eng og'ir paytida (old shina chegarasining 0,65 qismi) qo'l shuncha ulushga sekinlashadi (taxmin: "yangi odam" sinovi bilan tanlangan)
  rulOgirTez: [2, 9],     // 'chin', m/s: og'irlik shu oraliqda to'liq seziladi: ko'cha burchagida (10-20 km/soat) qo'l tez aylanadi
  rulErgash: 1,           // 'sezgi': chegarada bosib turilgan rul old g'ildirak yurayotgan tomonga shuncha ulushda ergashadi (0: burchak qotib turadi, 1: sirpanish qotib turadi)
  // 'sezgi', W + burilish klavishi: qo'l dumni sezadi (izohi mashina.js, rulQoli). tez: shu tezliklar orasida kuchga kiradi (m/s): ko'chada yo'q, yo'lda to'liq; chegara: rulChegara ning birinchi ikki
  // soni shunga siljiydi (0,42 dan sekinlashadi, 0,7 da deyarli to'xtaydi); bosh: dum 10 gradus/s bilan chiqsa rul 3 gradus bo'shaydi (s); kech: sezish kechikishi (s). Hammasi taxmin, to'lqin sinovi bilan
  // tanlangan: 60-90 da W + D da rul ko'pi 2,5-4 gradusga, 0,6-1,2 s bo'shaydi; 50 da 0,7; 48 dan sekinda 0
  // kuch: 0 qilinsa hammasi o'chadi (m5 dagi qo'l). ozi: dumni o'yinchi chiqargan bo'lsa (gazni qo'yib, S yoki C bilan), qo'l shu burchakdan (rad) pastga tushguncha aralashmaydi
  // silkit: chap-o'ng silkitish ham o'yinchining harakati. Mashina hali narigi tomonga [0] rad/s dan tez burilayotganda teskari klavish bosilsa, [1] soniya va dum ozi dan pastga tushguncha qo'l dumni
  // ushlamaydi, oyoq ham gazni bo'shatadi (gazRul ham qo'yib beriladi): silkitTez ning birinchi tezligigacha [3] ulushda, ikkinchisidan tezda [4]; keyin [2] soniyada qaytadi. Usiz W bosiq holda silkitilganda
  // dum 4 gradusdan oshmasdi (qo'l uni ham to'lqin deb bosardi). Taxmin
  // takror: oldingi almashtirishdan shuncha soniya o'tmagan bo'lsa bu siltash emas, tuzatish (A-D-A-D): qo'l dumni ushlayveradi. Usiz W ni hech qo'ymay A-D bosgan yangi odam aylanib ketardi (Nexia 1: 80 yurishdan 24 tasi)
  qolDum: { kuch: 1, tez: [48 / 3.6, 62 / 3.6], chegara: [0.42, 0.7], bosh: 0.3, kech: 0.08, ozi: 0.05, silkit: [0.17, 0.6, 0.4, 0.5, 1], takror: 1.5, silkitTez: [65 / 3.6, 80 / 3.6] },
  // qisqa bosish (chertish), sinab tanlangan. qolTurtki: klavish bosilganda panja rulni darrov turtadi: tezligi (gradus/s, old g'ildirakda), 40 va 80 km/soatda necha gradusgacha.
  // Qo'lning o'zi 0,09 s da yetib oladi, shuning uchun uzunroq bosish o'zgarmaydi. qolEngKam: boshlangan harakat shu soniyadan oldin tugamaydi. [0, 0, 0] va 0: o'chiq
  qolTurtki: [60, 1.8, 1.1], qolEngKam: 0,
  rulKaster: 1.1,         // qo'yib yuborilgan rul harakat tomonga shuncha ulushda buriladi: dum chiqsa klavishni qo'yib yuborish yetadi (0,75 da mashina aylanib ketardi)
  rulErkin: [0.5, 1.0],   // qaytish tezligi (qo'yib yuborilgan yoki narigi tomondan qaytayotgan rul): qolTez[0] ning ulushi, turganda va 18 km/soatdan tezda. Tezlikda 0,3 s
  rulAniq: 2.4,           // 1/s: aniq burchak so'ralganda (avtopilot, keyin sensorli ekran) eng katta tezlik, to'liq burchak ulushida
  // osma (mashinaning o'z sonlari: MASHINALAR, ogish)
  shinaYumshoq: [0.015, 0.2],       // s, m: yo'lning qirrasi (bordyur) kuzovga shuncha vaqt va shuncha yo'lda yetadi: shina uni yumshatadi (taxmin)
  // Bordyur (faqat yangi ko'cha sahifasida: T.yuza): mashina.js, pogona() va qirraKuch(). chegara: shundan past pog'ona qirra emas (m); shina: shinaning yerga tegadigan yarim eni (m); yonYol: yonboshlab tekkanda ko'tarilish
  // kamida shuncha yo'lda (m); qiya: tik kelganda qirra g'ildirak yukining ko'pi bilan shuncha barobari bilan qaytaradi (haqiqiy yoyda 2 gacha: turgan joyidan chiqolmasdi, Matizni trotuarga qo'yadigan odam esa chiqadi; taxmin),
  // yon: yotiq yoki yonboshlab tekkanda; yotiq: dumalash yo'nalishining qirraga tikligi shu ikki son orasida qiya dan yon ga o'tadi (0,5: 30 gradus, 0,2: 11 gradus); zarba: har g'ildirak zarbasida qirraga tik tezlikning shuncha
  // ulushi yo'qoladi (30 kg g'ildirak yuqoriga otilsa 0,7-0,8 %, amortizatordagisi bilan 2 %); zarbaYon, zarbaTez (m/s): yonboshlab sirpanib urilganda (tezlik + zarbaTez) ning ulushi, sekin sirpangan mashina toshda to'xtab qoladi;
  // ogdirish: shu turtki kuzovni necha soniyada og'diradi; tushish: toshdan tushganda qaytib tezlashishning ulushi; rul, rulEng: old g'ildirak tekkanda rul siltanishi (1/s) va eng ko'pi (rad)
  bordyur: { chegara: 0.06, shina: 0.06, yonYol: 0.04, qiya: 0.5, yon: 8, yotiq: [0.5, 0.2], zarba: 0.02, zarbaYon: 0.1, zarbaTez: 6, ogdirish: 0.04, tushish: 0.3, rul: 20, rulEng: 0.09 },
  amortizator: 1.2,       // m/s: g'ildirak bundan tez tushsa yoki ko'tarilsa amortizator kuchi oshmaydi (taxmin: klapani ochiladi)
  tirgak: [0.075, 6],     // m, marta: osmaning yo'li har tomonga; undan narida rezina tirgak, prujinadan shuncha marta qattiq (taxmin)
  // ag'anish
  kotarilish: 0.06,       // rad (3,4°): ichki g'ildiraklar shuncha ko'tarilsa «kotarildi» hodisasi (mayda sakrashda ovoz chiqmasin)
  aganSonish: [2.7, 1.6], aganTez: [30 / 3.6, 50 / 3.6],      // 1/s, m/s: og'ish tezligining so'nishi, 30 km/soatdan sekinda va 50 dan tezda. Katta bo'lsa sekinroq
                          // ag'anadi. [1.2, 1.2] sinaldi: shaharda belgiga qaramaydigan haydovchi 38-44 km/soatda ham har aylanada ag'anadi.
                          // Sekinda katta: oddiy ko'cha burilishida Damas ko'tariladi, lekin yotmaydi (haqiqiy Damasning shinasi 0,75-0,85 g ushlaydi). O'yin uchun, haqiqiy emas
  yelka: [0.7, 0.67],     // og'gan mashina shinasining yelkasida turadi: 0,7 radianda (40 gradus) tutishi shuncha ulushga kam, orasida bir tekis: 10 da 17 %, 20 da 33 %, 30 da 50 %
                          // (taxmin: 30 gradusda 30-50 %, eng kattasi olingan). Kichikroq: tezroq ag'anadi, ilon izida chayqalib ag'anishi ham osonlashadi
  // Quyidagilar faqat aganChegara yozilgan mashinada (Damas) ishlaydi. Sun'iy qonun, haqiqiy fizika emas. Sababi: sof fizikada yotish tezligi uzatmaga va bir lahzalik gazga qarab 41 dan 62 gacha sochilardi,
  // haydovchi uni o'rgana olmasdi. aganChegara: 0 yozilsa hammasi birdan o'chadi.
  yelkaTez: [0.57, 6, 6], yelkaBosh: 0.06,      // ikki g'ildirakka ko'tarilgan mashinani ag'daradigan kuch shuncha ulushga kam: [0] × (aganChegara / tezlik)^[1], ko'pi bilan [2], × (og'ish - yelkaBosh) / yelka[0]:
                          // sekinda ko'tariladi-yu qaytadi, tezda yotadi. yelkaBosh (rad): shungacha og'ganda shina tutishi ham kamaymaydi
  qayish: 0.03,           // m: tashqi shinalar yonga qayishib, tayanch nuqtasi ichkariga suriladi (taxmin): ichki g'ildirak 0,85 emas, 0,81 g da uziladi, 45 km/soatdan tezda ko'zga ko'rinib ko'tariladi. Siltashda ishlamaydi
  silkit: [0.2, 1, 1.5, 3.5],      // chap-o'ng siltash: oxirgi [1] soniyada kuzov narigi tomonga [2]..[3] m/s² ga mos og'gan bo'lsa, aganChegara [0] ulushga past olinadi: 6-7 km/soat sekinroqda yotadi
  yelkaDum: [0.07, 0.12], // siltashdan keyin ikki g'ildirakda gaz bosiq tursa, orqa shinaning yon tutishi [0] ulushga kam ([1] radianda to'liq): dumi chiqadi. 0,11 dan katta bo'lsa yangi haydovchi aylanib ketadi
  yotIshqalanish: 0.5,    // yonboshida sirpangan kuzovning ishqalanishi (taxmin)
};
// Burilishda gazning kuchi (&gaz=0 ... 1: FIZIKA.gazKuch) va oyoqning uni bo'shatishi (&oyoq=0 ... 1: FIZIKA.gazRulda), manzilda bo'lmasa window.__gaz, window.__oyoq. Sahifa ochilganda bir marta o'qiladi (asosiy),
// hech qayerga yozilmaydi: faqat __oyin.holat() da gazKuch va oyoq
export function gazKuchOl(par) { for (const [n, k] of [['gaz', 'gazKuch'], ['oyoq', 'gazRulda']]) { const q = par.get(n), g = q ? +q : window['__' + n]; if (Number.isFinite(g)) FIZIKA[k] = Math.min(1, Math.max(0, g)); } }

// ---------- mashinalar ----------
export const ODATIY = 'damas';                 // ?mashina= berilmasa shu mashina
export const BIRINCHI = 'matiz';               // sahifa ochilganda tanlash qatorida shu mashina turadi (birinchi taassurot yengil va chaqqon bo'lsin)
export const NOM = { korinsin: true };         // false: mashinaning nomi va belgisi hech qayerda ko'rinmaydi (nashr oldidan bir joydan o'chiriladi)

// Burilish radiusidan (old tashqi g'ildirak izi, m) g'ildirakning eng katta burilish burchagi (rad)
const burilish = (radius, baza, izEni) => Math.atan(baza / (Math.sqrt(radius * radius - baza * baza / 4) - izEni / 2));

// Har mashinaning o'z yozuvi bor. O'lchamlari mashinalar/<kalit>.json da.
// Izohdagi so'z: (manba) topilgan son; (hisoblangan) topilgan sonlardan chiqarilgan; (taxmin) manbasi yo'q, his uchun tanlangan.
// Marka nomi faqat shu yerda yoziladi (nom, nomTola).
const UMUMIY = {
  uzatmaTuri: 'mexanik',  // 'mexanik', 'avtomat' yoki 'elektr' (keyingi ikkitasi hali yozilmagan: mashina.js, QUTI)
  saltAyl: 850,           // ayl/daq, salt aylanish (taxmin)
  yumshoq: 0.85,          // yordamchi joyidan qo'zg'alayotganda gazning shuncha ulushini beradi (Bo'sh joy bilan ustalik qilgan odam tezroq qo'zg'alsin)
  tashGaz: 9,             // s: Bo'sh joy birdan qo'yilgach haydovchi shuncha vaqt gazni oxirigacha bosib turadi, keyin oyog'i bilan sirpanishni ushlaydi (taxmin). 9: 1-uzatma oxirigacha ushlamaydi
  gazTezlik: 5,           // 1/s, gaz qanchalik tez bosiladi (birdan emas, silliq)
  orqaTez: 8,             // m/s, orqaga eng katta tezlik
  qolTormozKuch: 0.7,     // qo'l tormozining to'liq tortilgandagi kuchi, orqa o'qning turgandagi og'irligi ulushida (taxmin): to'g'rida qulflamaydi, burilishda orqasi yengillashgani sari qulflaydi.
                          // Tanlangani: 45 km/soatda D bosiq turib C 0,15 s bosilsa burilish 11-13 gradus, 0,25 s: 17-22, 0,35 s: 26-31, 0,5 s: 46-64 va o'zi yig'iladi, 0,8 s: to'liq aylanadi (qol).
                          // 0,05 ko'p bo'lsa 0,5 s dayoq aylanib ketadi
  devorSakrash: 0.15,     // devorga urilganda qaytish ulushi
  devorIshqalanish: [0.25, 0.5, 2, 5],      // devorga tiralib sirg'alish ulushi: [sekin urilganda, qattiq urilganda] va chegarasi, devorga tik tezlik, m/s (7 km/soatgacha birinchisi, 18 dan ikkinchisi). Tanlangan, manbasi yo'q (taxmin)
  tormozRul: [0.82, 0.95],        // burilishda oxirigacha bosilgan tormoz old shina kuchining shuncha ulushini oladi: 48 gacha va 68 km/soatdan tezda (izohi Damasda)
  almash: [0.55, 0.96],   // uzatma eng yuqori aylanishning shu ulushida almashadi: yengil va to'liq gazda
  gazRul: [0, 0],         // burilishda gaz bosiq tursa, tortuvchi o'q shina kuchining kamida shuncha ulushini tortishga beradi: sekinda va tezda (F.gazRulTez), 0: yon kuchdan ortganini (taxmin)
  qolDum: 1,              // tez burilishda gaz bosiq turganda qo'l dumni qancha sezadi (F.qolDum ulushi)
  gazRulda: 1,            // burilishda oyoq gazni qancha bo'shatadi (F.gazRulda ulushi)
};
export const MASHINALAR = {
  // Damas: orqa g'ildiragi tortadi, baland va ensiz. Sekin yig'iladi, eng ko'p og'adi, sirpansa dumi siltanadi.
  damas: {
    ...UMUMIY,
    nom: 'Damas', nomTola: 'Damas', model: 'mashinalar/damas.glb', rang: 0xf2f1ec,
    uzunlik: 3.485, en: 1.4, balandlik: 1.92, baza: 1.84, izEni: 1.215, gildirak: 0.276, klirens: 0.16,      // (manba, damas.json)
    yuritma: 'orqa',        // (manba)
    ogirlik: 850,           // kg, bo'sh (manba, zid: 750-850)
    ogirlikOld: 0.5,        // old o'qqa tushadigan ulush (taxmin: motor va haydovchi old o'q yonida)
    ogirlikMarkazi: 0.63,   // m, og'irlik markazining balandligi (o'lchangan: 0,603 haydovchisiz, «За рулём» 1998/5; haydovchi bilan ≈0,63)
    moment: 63, momentAyl: 3000, quvvat: 28, quvvatAyl: 5000,      // N·m, ayl/daq, kVt (38 o.k.), ayl/daq (manba)
    engYuqoriAyl: 5500,     // (hisoblangan: quvvat cho'qqisi × 1,1)
    inersiya: 0.085,        // kg·m², motor va maxovik (taxmin)
    uzatmalar: [3.6, 2.1, 1.4, 1.0, 0.82], asosiy: 5.1, orqaUzatma: 3.6,      // (hisoblangan: eng katta tezlik 4-uzatmada, quvvat cho'qqisi yaqinida)
    gildirakOgirlik: 12,    // kg, bitta g'ildirak shinasi bilan (taxmin)
    havo: 0.78,             // N/(m/s)², havo qarshiligi (hisoblangan: eng katta tezlik 108 km/soat chiqsin; manbada 100-114)
    engTez: 30,             // m/s, manbadagi eng katta tezlik (kamera uchun; fizikada kuchlardan o'zi chiqadi)
    tormoz: 14000, tormozOld: 0.64,     // N, to'liq pedal: shina tutishidan ortiq, g'ildirak qulflanadi; old o'q ulushi (taxmin)
    tutish: 0.95,           // shinaning eng katta yon tutishi, og'irlik ulushida (avtopilot va tovush uchun; fizika 'shina' dan o'qiydi)
    // shina: [eng katta tutish (g), cho'qqisining sirpanish burchagi (gradus)] old va orqada; ogishOld: yonga ko'chgan yukning old o'qqa tushadigan ulushi (taxmin).
    // Damas: old va orqa deyarli teng, orqasi tortadi: gazda dumi chiqadi; chegarasi (0,80-0,86 g) ag'anish chegarasiga (sozlamada osma) yaqin. Qachon yotishi: pastda aganChegara
    shina: { old: [0.93, 11.5], orqa: [0.97, 7.5], ogishOld: 0.55 }, rulNisbat: 21,      // rul nisbati (taxmin)
    aganChegara: 55 / 3.6,  // m/s, 0: o'chiq. Rul bir tomonga bosib turilsa Damas shu tezlikdan boshlab yotadi: gaz bilan 56-58, gazsiz 64 km/soat; avval narigi tomonga siltab bosilsa 50-51 va 56-58 (50 yozilsa 52-55 va 58, 60 yozilsa 60-63 va 69).
                            // Haqiqiy fizika emas, o'yin uchun: ikki g'ildirakka ko'tarilgan mashinani ag'daradigan kuch shu tezlikdan sekinda kamaytiriladi (F.yelkaTez). Sababi: shina chegarasi (0,80-0,86 g) ag'anish
                            // chegarasiga (0,85 g) juda yaqin, shuning uchun uzatma va gazga qarab 41 dan 62 gacha tartibsiz yotardi, gazni qo'yish xavfni oshirardi. To'rt g'ildirakda haydashga tegmaydi
    tutishBoy: 0.8,         // bo'ylama tutish: gaz va tormoz (taxmin). Kichikroq = osonroq chiyillaydi
    qolTormozKuch: 0.5,     // bazasi kalta, orqasi yengil qoladi: kami ham dumini ochadi
    sirpanishTutish: 0.88,  // sirpangan g'ildirakning tutishi, to'liq tutish ulushida (manba 4.1: quruq asfaltda 0,75 / 0,85). 0,42 edi: g'ildirak aylanaverib, mashina qo'zg'almasdi
    rulBurchak: burilish(4.3, 1.84, 1.215),      // (hisoblangan: burilish radiusi 4,3 m, manba)
    ulanishAyl: 2500,       // ayl/daq: yordamchi shu aylanishda stsepleniyeni to'liq ulagan bo'ladi (pastroq = yumshoqroq qo'zg'aladi)
    almashVaqti: 0.5,       // s, uzatma almashtirish (taxmin)
    starterVaqti: 0.75,     // s, motor shuncha vaqtda o't oladi (taxmin)
    blokVaqti: 0.5,         // s, to'liq tormozda g'ildirak shuncha vaqt qulflanib turadi (iz va chiyillash)
    // Kuzov prujinasi: yon, boylama: har 1 m/s² da necha radian og'adi (0,01245: 1 g da 7 gradus); chastota (Hz) va sonish: yonga tebranishi; boy, tik: [Hz, so'nish] uzunasiga va tik.
    // Rasm ham, g'ildiraklar yuki ham shundan (mashina.js, osma). Chastota kichik: sekin suzadi; sonish kichik: uzoq chayqaladi (yangi osma 0,3-0,4, charchagani 0,2-0,25).
    // motor: joyida gaz berilganda chayqalish. zarba: stsepleniye birdan qo'yib yuborilganda orqasi qanday cho'kadi (rad/s). 1 g dagi burchak 6-7° va 1,2-1,7 Hz: manbadan, qolgani taxmin
    ogish: { yon: 0.01245, boylama: 0.0122, chastota: 1.4, sonish: 0.33, boy: [1.5, 0.28], tik: [1.7, 0.36], motor: 0.014, zarba: 0.5 },
    tormozRul: [0.85, 1.04],// burilishda oxirigacha bosilgan tormoz (motor tormozi bilan) old shina kuchining shuncha ulushini oladi, 48 gacha va 68 km/soatdan tezda (F.tormozRulTez): tezda dum osonroq chiqadi,
                            // old o'q ko'proq band bo'lsa mashina to'g'riroq ketadi. Taxmin: S+D da burilish 25-50 % kamaysin, dum 15° dan oshmasin
    almash: [0.62, 0.98],   // uzatma eng yuqori aylanishning shu ulushida almashadi: yengil va to'liq gazda (taxmin). Kuchi kam: oxirigacha tortiladi
    qolDum: 0,              // haydovchi old o'q ustida o'tiradi, dumni sezmaydi (taxmin): W + D da ikkala o'q to'yinadi, shuning uchun 60 dan tezda ikki g'ildirakka ko'tariladi. 1 qilinsa ko'tarilmaydi
    // Oyoq orqa (tortuvchi) shinaga qarasa yo'l toraymaydi (40 km/soatda 18,1 va 18,1 m), old shinaga qarasa torayadi (15,6 m), lekin ag'anish tezligi va ikki g'ildirakdagi oynasi siljiydi
    gazRulda: 0,
    avto: { yonTezlanish: 5.4, tormoz: 4.6, engTez: 28 },      // avtopilot rejasi shu mashinaning kuchiga (AVTO ustidan yoziladi)
  },
  // Matiz: old g'ildiragi tortadi, yengil va kalta. Kuchi yuqori aylanishda: past aylanishda qo'yib yuborilsa birinchi bo'lib o'chadi.
  matiz: {
    ...UMUMIY,
    nom: 'Matiz', nomTola: 'Matiz', model: 'mashinalar/matiz.glb', rang: 0x8fb7c9,
    uzunlik: 3.495, en: 1.495, balandlik: 1.485, baza: 2.34, izEni: 1.3, gildirak: 0.267, klirens: 0.15,      // (manba)
    kameraBalandlik: 2.45,  // m: quvish kamerasi (berilmasa KAMERA.balandlik). Past mashinaga balandroqdan qaralsa orqa g'ildiraklari kuzov tagida qoladi
    yuritma: 'old',
    ogirlik: 832, ogirlikOld: 0.62, ogirlikMarkazi: 0.55,      // (o'lchangan: 832 kg, o'qlarga 517,5 va 314,5), (hisoblangan)
    moment: 69, momentAyl: 4600, quvvat: 38, quvvatAyl: 5900,      // (manba)
    engYuqoriAyl: 6500,     // (taxmin: bitta egasining kuzatuvi; quvvat cho'qqisi × 1,1 ham shuni beradi)
    inersiya: 0.08,         // (taxmin)
    uzatmalar: [3.6, 2.1, 1.39, 1.03, 0.84], asosiy: 4.44, orqaUzatma: 3.6,      // 5-uzatma va asosiy juftlik (manba, ehtimol), qolgani (hisoblangan)
    gildirakOgirlik: 12,
    havo: 0.442,            // (hisoblangan: 144 km/soat)
    engTez: 40,
    tormoz: 13500, tormozOld: 0.68,
    tutish: 0.87,
    // Matiz: yengil va kalta, tez buriladi. Uch mashinada (oldi tortadi) old shina kuchining bir qismini gaz oladi (gazRul): W bosiq turganda yo'l kengayadi. Ilgari 0,28 / 0,40 / 0,40 edi: 60 km/soatda 90 gradusga
    // burilish yonga 3-5 m keng edi, gaz qo'yilsa burun 1 s da 1-2,5 gradus ichkariga kirardi, hozir 0,5-1,6 (45-70 km/soat). 45 km/soatdan sekinda ta'siri yo'q. Orqa tutish 1-2 % kamaysa
    // yangi odam 70 gradusga aylanib ketadi
    shina: { old: [0.893, 11.5], orqa: [0.919, 8], tik: 3, shahar: 0.12, ogishOld: 0.53 }, rulNisbat: 15.7,      // (manba)
    gazRul: [0.2, 0.15],
    tutishBoy: 0.87, sirpanishTutish: 0.88, qolTormozKuch: 0.65,      // sirpanganda 0,77: 100 dan 0 gacha tormoz o'lchovi (ABS siz) shuni bergan
    rulBurchak: burilish(4.5, 2.34, 1.3),      // (hisoblangan: 4,5 m)
    ulanishAyl: 2900, almashVaqti: 0.45, starterVaqti: 0.65, blokVaqti: 0.42,
    ogish: { yon: 0.0107, boylama: 0.0085, chastota: 1.7, sonish: 0.3, boy: [1.8, 0.32], tik: [1.7, 0.32], motor: 0.009, zarba: 0.42 },
    tormozRul: [0.88, 0.9],      // orqasi yengil va bazasi kalta: tormozda orqasi eng ko'p bo'shaydi
    almash: [0.6, 0.97],
    avto: { yonTezlanish: 5.9, tormoz: 5.0, engTez: 34 },
  },
  // Nexia 1 (N100, 1,5 l, 8 klapan): old tortadi, og'irroq va tinchroq. Past aylanishdan tortadi.
  nexia1: {
    ...UMUMIY,
    nom: 'Nexia', nomTola: 'Nexia 1', model: 'mashinalar/nexia1.glb', rang: 0xb9bdc0,
    uzunlik: 4.482, en: 1.662, balandlik: 1.393, baza: 2.52, izEni: 1.403, gildirak: 0.288, klirens: 0.158,      // (manba)
    kameraBalandlik: 2.3,
    yuritma: 'old',
    ogirlik: 969, ogirlikOld: 0.6, ogirlikMarkazi: 0.52,       // (manba), (taxmin), (taxmin)
    moment: 123, momentAyl: 3200, quvvat: 55, quvvatAyl: 5400,      // (manba, zid: 120,2 N·m 3400 da)
    engYuqoriAyl: 5950,     // (hisoblangan: × 1,1)
    inersiya: 0.115,        // (taxmin)
    uzatmalar: [3.4, 1.95, 1.28, 0.89, 0.71], asosiy: 4.04, orqaUzatma: 3.33,      // 2-5 va orqaga (manba, ehtimol); 1 va asosiy juftlik (hisoblangan: 163 km/soat 4-uzatmada 5400 da)
    gildirakOgirlik: 14,
    havo: 0.458,            // (hisoblangan: 163 km/soat)
    engTez: 45.3,
    tormoz: 17000, tormozOld: 0.68,
    tutish: 0.87,
    // Nexia 1: old tomoni og'ir, tinch, keng buriladi: ortiqcha tezlikda tumshug'i tashqariga ketadi
    shina: { old: [0.912, 11.5], orqa: [0.914, 8.7], tik: 3, shahar: 0.14, ogishOld: 0.575 }, rulNisbat: 22,        // (manba)
    gazRul: [0.3, 0.15],
    tutishBoy: 0.87, sirpanishTutish: 0.82,      // eski shina: sirpanganda ko'proq yo'qotadi (taxmin). Bo'sh joy birdan qo'yilsa 1-uzatma oxirigacha chiyillab aylanadi, keyin tortadi
    rulBurchak: burilish(5.4, 2.52, 1.403),      // (hisoblangan: 5,4 m)
    ulanishAyl: 2300, almashVaqti: 0.36, starterVaqti: 0.55, blokVaqti: 0.38,
    ogish: { yon: 0.0116, boylama: 0.0082, chastota: 1.25, sonish: 0.22, boy: [1.4, 0.24], tik: [1.35, 0.26], motor: 0.006, zarba: 0.32 },      // yumshoq, charchagan osma: suzib og'adi
    tormozRul: [0.77, 0.82],
    almash: [0.5, 0.93],
    avto: { yonTezlanish: 6.1, tormoz: 5.4, engTez: 36 },
  },
  // Nexia 2 (N150, 1,6 l, 16 klapan): kuzovi o'sha, kuchi eng katta. Kuchi yuqoriroqda.
  nexia2: {
    ...UMUMIY,
    nom: 'Nexia', nomTola: 'Nexia 2', model: 'mashinalar/nexia2.glb', rang: 0xf2f1ec,
    uzunlik: 4.482, en: 1.662, balandlik: 1.393, baza: 2.52, izEni: 1.403, gildirak: 0.288, klirens: 0.158,      // (manba, N100 niki)
    kameraBalandlik: 2.3,
    yuritma: 'old',
    ogirlik: 1082, ogirlikOld: 0.61, ogirlikMarkazi: 0.52,     // (o'lchangan: 1082 kg, o'qlarga 662 va 420), (hisoblangan)
    moment: 150, momentAyl: 4000, quvvat: 80, quvvatAyl: 5800,      // (manba)
    engYuqoriAyl: 6400,     // (hisoblangan: × 1,1)
    inersiya: 0.14,         // (taxmin)
    uzatmalar: [3.82, 2.16, 1.48, 1.12, 0.89], asosiy: 3.55, orqaUzatma: 3.33,      // (manba: «За рулём» 2010/11): 185 km/soat 5-uzatmada, 5400 ayl/daq da
    gildirakOgirlik: 15,
    havo: 0.468,            // (hisoblangan: 185 km/soat)
    engTez: 51.4,
    tormoz: 18500, tormozOld: 0.68,
    tutish: 0.92,
    // Nexia 2: o'sha kuzov, qattiqroq va yaxshiroq shina, kuchi ko'p: yo'lda qattiq turadi, 1-2 uzatmada gaz tumshug'ini tortadi
    // shahar 0,10 edi: 72-76 km/soatda birinchi burilishga kirayotib A-D almashtirgan yangi odam 400 yurishdan 84 tasida aylanib ketardi
    shina: { old: [0.955, 11], orqa: [0.93, 8], tik: 3, shahar: 0.14, ogishOld: 0.62 }, gazRul: [0.25, 0.15], rulNisbat: 19.4,      // (hisoblangan: gidrokuchaytirgichli reykada rul 3,5 marta aylanadi)
    tutishBoy: 0.87, sirpanishTutish: 0.88, qolTormozKuch: 0.71,      // sirpanganda 0,76: tormoz o'lchovi
    // tashGaz: haydovchisi gazni to'liq beradi, birdan qo'yib yuborilganda shuncha soniyadan keyin oyog'i bilan sirpanishni ushlaydi: chiyillab tortib ketadi (taxmin). 0,6 da 1,2 s chiyillab 2,4 m iz qolardi,
    // 1,5 da 2,1 s va 6,7 m, 0-60 5,0 s. Nexia 1 niki 3,6 s va 18,5 m: ikki Nexia shundan ham ajraladi
    yumshoq: 1, tashGaz: 1.5,
    rulBurchak: burilish(5.4, 2.52, 1.403),
    ulanishAyl: 2500, almashVaqti: 0.34, starterVaqti: 0.5, blokVaqti: 0.36,
    ogish: { yon: 0.009, boylama: 0.0058, chastota: 1.7, sonish: 0.3, boy: [1.7, 0.32], tik: [1.55, 0.34], motor: 0.006, zarba: 0.32 },      // qattiqroq: og'ib darrov tinadi
    tormozRul: [0.8, 0.87],
    almash: [0.42, 0.87],   // momenti pastdan bor: ertaroq almashadi
    avto: { yonTezlanish: 6.3, tormoz: 5.6, engTez: 36 },
  },
};
// Zaxira: belgisiz quti (?mashina=quti). Kuchi Nexia 1 niki.
MASHINALAR.quti = { ...MASHINALAR.nexia1, nom: '', nomTola: '', model: null, rang: 0xf2f1ec, uzunlik: 4.2, en: 1.7, balandlik: 1.45, baza: 2.6, izEni: 1.46, gildirak: 0.3, klirens: 0.17, rulBurchak: 0.58 };

// ---------- daraxt ----------
export const DARAXT = {
  tojTosiq: false,        // false: to'siq faqat tana, bamper tanaga tegib to'xtaydi. true: toj (barglar) mashina tomidan pastga tushgan joyida ham to'sadi:
                          // baland mashina tanadan 0,3-0,6 m berida, hech narsaga tegmay "sababsiz" to'xtagandek ko'ringan (da o'chirildi)
};

// ---------- turgan mashina urilganda ----------
// To'siqqa massa berilgan bo'lsa (T.tosiq.qosh), urilganda suriladi: qo'l tormozida turibdi, to'rt shinasi sirpanadi. Zarba ikki massaga bo'linadi.
export const TURGAN = {
  surilsin: true,         // false: hozirgidek qimirlamaydi, devor kabi
  ishqalanish: 0.65,      // sirpangan shinaning ishqalanishi (sekinlashuvi 6,4 m/s²)
  ushlash: 1.4,           // m/s: shundan kuchsiz turtkini joyida turgan mashina yutadi (o'zi tengi 9 km/soatda urilsa qimirlamaydi)
  sakrash: 0.1,           // devorga yoki boshqa mashinaga urilganda qaytish ulushi
  engAyl: 3,              // rad/s: bundan tez aylanib ketmaydi
};

// ---------- ekrandagi belgilar: «R ↺», boshlanishdagi gap va tugmalar ro'yxati, motor ko'rsatkichi, darvoza ----------
export const BELGI = {
  sekin: 0.6,             // m/s: shundan sekin bo'lsa mashina "to'xtagan" hisoblanadi
  tiqSoniya: 0.7,         // to'siqqa urilib yoki tiralib to'xtagandan shuncha soniya keyin belgi chiqadi (tugma bosilgan-bosilmaganidan qat'i nazar)
  erkinTezlik: 2,         // m/s: urilgandan keyin shu tezlikdan tez oldinga ...
  erkinSoniya: 1,         // ... shuncha soniya hech narsaga tegmasdan yursa, urilish unutiladi
  chetSoniya: 1,          // yo'lakdan YOLAK.chetda metrdan uzoqda shuncha soniya bo'lsa «R ↺» chiqadi ...
  chetKorinish: 4,        // ... va shuncha soniyadan keyin so'nadi: odam maydonga o'zi xohlab kirgan bo'lishi mumkin
  chetQaytdi: 20,         // yo'lakka shundan yaqin qaytib kelgach, keyingi chiqib ketishda yana ko'rsatiladi (m)
  nishonChet: 25,         // poyga paytida yo'lakdan shundan uzoqda navbatdagi darvoza tomonga kichik strelka turadi (m)
  otkazish: 25,           // navbatdagi darvoza sanalmay shuncha metr ortda qolsa: belgi va darvoza tomonga strelka
  otkazishChet: 30,       // darvoza o'tkazilgani faqat yo'lakdan shuncha metrdan yaqinda hisoblanadi
  yurdi: 0.5,             // m/s: mashina shundan tez yursa «haydash boshlandi»
  royxatSoniya: 1.5,      // boshlanishdagi gap va tugmalar ro'yxati: tanlash sahnasida doim, haydash boshlangach yana shuncha soniya
  qizil: 0.9,             // motor ko'rsatkichi: yoyning shu ulushidan yuqorisi qizil (yoyning oxiri: mashinaning engYuqoriAyl soni)
  hisobSoniya: 0.6,       // darvozadan o'tilganda hisoblagich shuncha vaqtda bir marta kattalashib tinadi
  rekordKalit: 'samarqand-poygasi.rekord.f4.',      // brauzer xotirasidagi nomning boshi, davomi: halqa.mashina. Fizika o'zgarib eski vaqtlar yaramay qolsa, shu nom almashtiriladi
  farqSoniya: 1.4,        // rekorddan farq har darvozadan keyin shuncha soniya ko'rinadi (marrada aylanish vaqti bilan birga turadi)
  farqRang: ['#6fe39a', '#ff8d7a'],                 // oldinda (yashil), orqada (qizil)
  darvozaOldin: 22,       // m: mashina shuncha qolganda darvoza yorisha boshlaydi (100 km/soatda taxminan yarim soniya oldin) ...
  darvozaToliq: 6,        // m: ... shu yerda eng yorug': bundan yaqinda darvoza kameraning kadridan chiqib ketadi
  darvozaKeyin: 0.5,      // o'tgach shuncha soniyada so'nadi
  darvozaOq: 0,         // yorishganda o'z rangiga (sariq yoki moviy) qancha oq aralashadi (0..1): 0,8 da oppoq bo'lib ko'zni olardi
  darvozaNur: 0.3,        // atrofidagi nurning kuchi (0..1): orqasidagi osmon va daraxt ko'rinib turadi
};
// Qattiq urilish jarimasi (poyga.js). son: aylana vaqtiga qo'shiladigan soniya (0: o'chiq); tik: devorga tik tezlik shundan (km/soat) oshsa; oraliq: shuncha soniya ichida ikkinchisi qo'shilmaydi
export const URILISH_JARIMA = { son: 1, tik: 18, oraliq: 2 };

// ---------- kamera ----------
export const KAMERA = {
  masofa: 6.0,            // mashina markazidan ortda. Kichikroq = mashina ekranda kattaroq
  balandlik: 2.7,         // yerdan; mashinaning o'z kameraBalandlik soni bo'lsa o'sha (nishon ham shuncha pasayadi, ufq kadrda joyida qoladi). 2,5 da baland Damasning tomi 25 m oldindagi yo'lni to'sib qo'yadi
  nishonOldinga: 4.5,     // kamera mashinadan shuncha oldinga qaraydi
  nishonBalandlik: 1.0,
  kechikish: 0.24,        // s, kamera mashina burilishiga shuncha kechikib ergashadi
  burchak: 57,            // gradus, tik ko'rish burchagi (turgan holatda)
  tezlikdaBurchak: 14,    // eng katta tezlikda shuncha gradus qo'shiladi (tezlik hissi)
  tezlikdaMasofa: 1.0,    // eng katta tezlikda kamera shuncha metr uzoqlashadi
  engYaqin: 1.3,          // devor to'sganda kamera mashina markaziga shunchagacha yaqinlashadi. Eng kalta mashinaning yarim uzunligidan (1,74 m) kichik bo'lsin:
                          // orqasi devorga tiralgan mashinada ham kamera devordan berida qoladi
  yonZaxira: 0.45,        // kamera yo'lining ikki yonida ham shuncha metr bo'sh bo'lsin: yonidagi devor kadr chetida kesilib, bino ichi ko'rinib qolmasin
  yaqindaBalandlik: 1.5,  // shunda kamera shuncha metrgacha ko'tariladi: mashina tomi ekranni to'sib qo'ymasin (kattaroq: tom kichrayadi, lekin faqat yer ko'rinadi)
  yaqin: 0.4, uzoq: 7000, // kesish tekisliklari
};

// ---------- poyga yo'lagi ----------
// Yo'lak city.json dagi yo'l bo'laklaridan yig'iladi: tayanch nuqtalar orasidan eng qisqa yo'l topiladi.
// Tayanch nuqta yo'l ma'lumotidagi tugunga to'g'ri kelishi kerak (eng yaqin tugun olinadi).
export const YOLAK = {
  nom: 'Registon halqasi',
  sinflar: [0, 1, 2, 3, 4, 5],          // qaysi yo'l sinflaridan o'tish mumkin (samarqand/js/data.js, roadWidth)
  sinfNarxi: { 4: 2.5, 5: 1.3 },        // shu sinflar uzunroq hisoblanadi: imkon bo'lsa chetlab o'tiladi
  // soat mili bo'yicha (tepadan qaraganda): janubdagi magistral g'arbga, g'arbiy ko'cha shimolga,
  // Registon ortidagi ko'cha sharqqa, Sherdor sharqidagi piyodalar ko'chasi janubga
  tayanch: [
    [-399.4, 37.3], [29.8, 255.3], [74.7, 261.4], [115, 214.2], [134.1, 128.8], [180.4, -151.9], [-458.1, -272],
  ],
  start: [118, -157],                   // start chizig'i: yo'lakning shu nuqtaga eng yaqin joyi
  startOldin: 14,                       // mashina start chizig'idan shuncha metr oldin turadi
  // nazorat nuqtalari (start chizig'idan tashqari): yo'lakning shu nuqtalarga eng yaqin joylari
  nazorat: [[-150, -168], [-420, -255], [-455, -130], [-330, 37], [-100, 42], [30, 225], [125, 180], [165, -30]],
  darvozaChet: 6,                       // darvoza yo'l chetidan shuncha kengroq hisoblanadi
  ornak: 2,                             // yo'lak shuncha metrda bir nuqtaga bo'linadi
  silliq: 3,                            // avtopilot chizig'i: ikki tomonga shuncha nuqta bo'yicha o'rtacha (burchakni yumshatadi)
  strelkaOraliq: 26,                    // yo'ldagi yo'nalish belgilari orasi
  chetda: 45,                           // yo'lakdan shuncha uzoqlashsa "qaytish" belgisi chiqadi
  // Yo'l chetidagi jigarrang ko'rsatkich (haqiqiy yo'l belgisidek). s: yo'lak bo'yicha joyi (start chizig'idan, m), tomon: 1 o'ng, -1 chap, chet: taxta
  // o'rtasi yo'l chetidan shuncha metr tashqarida, bur: yo'l tomonga burilgani (gradus), strelka: 'ong' yoki 'oldinda-ong' (keyingi burilishda).
  // Matndagi masofa: belgidan maydon markazigacha haydab o'lchangan yo'l: 197 m, chetigacha 142 m.
  korsatkich: [
    { s: 24, tomon: 1, chet: 3.2, bur: 6, matn: 'Registon', masofa: '200 m', strelka: 'oldinda-ong' },
    { s: 84, tomon: 1, chet: 0.8, bur: 6, matn: 'Registon', strelka: 'ong' },             // belgi yonida o'ngga burilsa ikki daraxt orasidan (12 m) o'tiladi. chet kichik: strelkani oldingi daraxtlar to'smasin
  ],
  korsatkichTaxta: [5, 1.9, 2.15],      // eni, bo'yi, yerdan balandligi (m): tagidan mashina o'tadi, faqat ikki ustuni to'siq
  // Keskin burilishdan oldin belgi (tayyorgarlik): ekranda strelka va burilishning tashqi tomonida taxtachalar
  burilish: {
    radius: 45,                         // shundan kichik radiusli bo'lak "keskin" hisoblanadi (m)
    burchak: 30,                        // jami shuncha gradusdan ko'p burilsa, belgi qo'yiladi
    tezlikKoeff: 1.2,                   // burilishdan o'tish tezligi = avtopilot tezligi × shu son
    oldindan: 4,                        // ekrandagi strelka burilishga shuncha soniya qolganda chiqadi
    enKam: 70,                          // lekin kamida shuncha metr oldin
    tormoz: 7,                          // m/s²: shu sekinlashuv bilan ham ulgurmaydigan bo'lsa, strelka "tormoz" rangiga o'tadi
    taxta: [3.4, 1.15, 1.5],            // taxtacha: eni, bo'yi, yerdan balandligi (m)
  },
};

// ---------- o'zi yuradigan sinov ----------
// Asosiy sonlar; har mashinaning `avto` yozuvi (MASHINALAR) ustidan yoziladi.
export const AVTO = {
  yonTezlanish: 6.2,      // m/s², burilishda rejalashtiriladigan yon tezlanish
  tormoz: 5.5,            // m/s², burilishdan oldin rejalashtiriladigan sekinlashuv
  engTez: 36,             // m/s
  oldinga: [5, 0.42, 20], // qarash masofasi: eng kami, tezlikka ko'paytuvchi (s), eng ko'pi
};

export const SINOV = {
  olcham: [1920, 1080],   // sinovda chiziladigan rasm o'lchami (oyna o'lchamidan qat'i nazar)
  enKamSoniya: 10,
  engKopSoniya: 400,      // shuncha o'yin soniyasida aylanish tugamasa, sinov to'xtaydi
  chizishNuqtalari: 24,   // chizish narxi yo'lakning shuncha joyida o'lchanadi
  chizishKadr: 16,        // har joyda shuncha kadr ketma-ket chiziladi (oldidan 3 kadr isitish)
  suratQabul: 'http://127.0.0.1:8772/save',   // faqat ishlab chiquvchiga: suratni saqlaydigan mahalliy server (ixtiyoriy)
  // ?sinov=klavish: birinchi nazorat nuqtasidan shuncha metr keyin haydovchi gaz va o'ngni shuncha soniya bosib, yo'ldan chiqib ketadi
  chetgaChiqish: { nazoratdanKeyin: 40, soniya: 2.4 },
};

// ---------- ko'rinish ----------
export const KUN_VAQTI = 15.0;          // soat. 15:00: quyosh janubi-g'arbda, soyalar aniq, lekin uzun emas

export const SIFAT = {
  silliqlash: true,       // qirralarni silliqlash (MSAA)
  pikselNisbat: 1.5,      // ekran piksel zichligining yuqori chegarasi
  soyaKaskad: 3,
  soyaOlcham: 2048,
  soyaUzoq: 520,          // m, shundan narida soya chizilmaydi
  soyaBolim: [0.075, 0.27],   // kaskad chegaralari (soyaUzoq ulushi)
  tuman: 0.00042,         // uzoqdagi binolar va maket cheti tumanda eriydi
  transport: false,       // demodagi mayda mashinalar: o'yinchi ularning ichidan o'tib ketadi, shuning uchun yashirilgan
  // Videokarta animatsiya renderlari bilan umumiy: mashina turgan va shuncha soniya klavish bosilmagan bo'lsa,
  // o'yin sekundiga 3-4 kadrga tushadi (ochiq qolgan sahifa videokartani band qilmasin). Klavish bosilsa darhol uyg'onadi. 0: o'chirilgan.
  tinchSoniya: 40,
};
