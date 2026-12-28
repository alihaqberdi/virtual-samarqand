// Virtual Samarqand: tovush. Hammasi brauzerda hisoblab chiqariladi (WebAudio): tayyor yozuv yo'q.
// main.js shu modulni yuklaydi va ula(oyin) ni chaqiradi; ula() { kadr(dt) } qaytaradi.
// - Tovush birinchi klavish (yoki sichqoncha) bosilganda yoqiladi: brauzer undan oldin ovoz chiqarishga ruxsat bermaydi.
// - «N» tugmasi ovozni o'chirib-yoqadi. Varaq ko'rinmay qolsa yoki boshqa oynaga o'tilsa, tovush to'xtab turadi.
// - Sinov nusxasi (?yangi=..., ?sinov=...) jim ochiladi: ilovaning orqa varaqlari ham "ko'rinib turibdi" deydi, foydalanuvchi begona motor
//   ovozini eshitib qolmasin. Sinov nusxasida ovoz kerak bo'lsa manzilga &ovoz=1 yoziladi (yoki «N»).
// - Bu fayldagi tembr sonlari taxmin. O'lchov sinov() da: OfflineAudioContext, o'yindagi grafning o'zi.
//   Sinash (istalgan varaqda):  const t = await import('/oyin/js/tovush.js'); const natija = await t.sinov();
// Mashina holati mashina.h dan o'qiladi (aylanish, uzatma, stsepleniye, sirpanish, qo'shadi). Ular hali bo'lmasa,
// aylanish tezlikdan taxminan hisoblanadi (pastda holatOqi).
// shina chegarani oldindan aytadi. Har o'qning o'z ovozi bor (old: baland ohang, orqa: past ohang), uch bosqichda: cho'qqining 55-60 % idan
// g'ijirlaydi (tezlashib boradi), 85-100 % ida chiyillaydi, undan o'tsa bo'g'iq ishqalanadi. Qulflangan tormoz va bo'sh aylangan g'ildirak alohida ovoz.
// Motor gazda va gaz qo'yilganda ikki xil to'lqin bilan ishlaydi.

import { xavf } from './xavf.js';
import { yuzaQur } from './yuza.js';

const chek = (v, a, b) => Math.min(b, Math.max(a, v));
const aralash = (a, b, t) => a + (b - a) * t;
const dB = x => x > 0 ? 20 * Math.log10(x) : -Infinity;

export const NUSXA = 'O-058';

// ---------- sozlama: umumiy ----------
export const TOVUSH = {
  umumiy: 0.8,             // hamma tovushning balandligi (ko'paytiruvchi). Butun o'yin baland yoki past bo'lsa: shu son
  shiftDb: -1,             // dBFS: chiqishdagi cho'qqi shundan oshmaydi (oxirgi tugun qirqadi)
  siqish: { chegara: -16, tizza: 8, nisbat: 10, hujum: 0.004, qaytish: 0.2 },   // cheklovchi: baland joyni bosadi
  motor: {
    baland: 0.34,          // motor qatlamining balandligi
    saltDaraja: 0.5,       // eng past aylanishdagi balandlik ulushi (eng yuqori aylanishda 1)
    gazsiz: 0.48,          // gaz qo'yib yuborilgandagi balandlik ulushi (to'liq gazda 1): farqi "gaz berdi" bo'lib eshitiladi
    boshYuk: 0.6,          // stsepleniye bosilgan (motor bo'sh aylanayotgan) paytda gazning "yuk" ulushi
    silliq: 0.035,         // s: tovush aylanish va gazga shuncha kechikib ergashadi (uzatma almashganda "chirs" bo'lmasin)
    titroq: 8,             // sent: ohangning tasodifiy titrashi (bir tekis "arra" bo'lib qolmasin)
    garmonika: 160,        // to'lqindagi garmonikalar soni
    otOlish: 0.4,          // o't olgan zahoti motor shuncha ulushga balandroq "ushlab ketadi" va tinadi
    yuksiz: { notekis: 3.4, tushish: 0.3, baland: 1.05 },      // gaz qo'yilganda boshqa to'lqin: yonishlari notekisroq (guldurab sekinlatadi), yuqori ohanglari kamroq
  },
  // Shina. s: o'qning birlashgan sirpanishi, cho'qqisiga nisbatan (1 = eng kuchli tutadigan joyi), fizikadagi formulaning o'zi: yonga va bo'ylama birga (mashina.js, yonKuch).
  // Balandligi o'qdagi yukka, ohangi qaysi o'q ekaniga bog'liq.
  shina: {
    baland: 1,                                    // hammasining balandligi
    asos: 1150,                                   // Hz: chiyillash ohangi (mashinaning shinaTon soniga ko'paytiriladi)
    old: 1, orqa: 0.7,                            // ohang: old o'q asos da, orqa o'q shuncha marta past ("qaysi tomoni ketyapti" shundan bilinadi)
    yuk: 0.8,                                     // o'qdagi yukning shu darajasi balandlikka ko'paytiriladi (yengillagan o'q sekin, bosilgan o'q qattiq chiyillaydi)
    tezlik: [2.2, 6],                             // m/s: shu oraliqda paydo bo'ladi (hovlida sekin burilganda jim)
    boy: 0.68,                                    // gaz yoki tormoz tutishning hammasini olsa, shuncha sirpanishdek eshitiladi (kuchli tormoz g'ijirlaydi, burilishda tormoz esa chiyillaydi)
    sekinda: [0.6, 14],                           // chiyillash va ishqalanish sekin yurganda shu ulushgacha pasayadi, m/s da to'liq
    turi: [0.7, 1.6],                             // bo'ylama sirpanish (nisbiy) shu oraliqda o'z ovoziga o'tadi: qulflangan yoki bo'sh aylangan. Undan kami faqat s ni oshiradi
    // 1-bosqich: past g'ijirlash, "chegara yaqin". zarb: sekundiga nechta g'ijir [boshida, cho'qqida]: chegaraga yaqinlashgan sari tezlashadi. hz: rezonanslari [Hz, keskinlik, ulush]
    gijir: { baland: 1.2, boshi: 0.5, toliq: 0.72, pasay: [0.95, 1.25], qoladi: 0.3, zarb: [24, 72], hz: [[430, 5, 1], [905, 6, 0.8], [1520, 5, 0.35]] },
    // 2-bosqich: chiyillash. boshi..toliq da kuchayadi, pasay oralig'ida qoladi ulushigacha kamayadi; boshlanish: ohang shu ulushdan ko'tariladi ("chiyq"); kotariladi, tushadi: cho'qqida eng baland ohang, undan oldin va keyin shuncha past
    chiyil: { baland: 0.78, boshi: 0.8, toliq: 1.03, pasay: [1.25, 2.2], qoladi: 0.35, boshlanish: 0.8, titroq: 0.05, kotariladi: 0.12, tushadi: 0.16 },
    // 3-bosqich: bo'g'iq ishqalanish: chegaradan o'tib ketdi, ushlamayapti. hz, keskin: filtri (hz: chiyillash ohangining ulushi), past: bundan yuqorisi kesiladi (o'sha hz ning karrasi)
    ishqal: { baland: 4.2, boshi: 1.05, toliq: 1.9, hz: 0.42, keskin: 1.1, past: 1.5 },
    // qulflangan g'ildirak: tekis, titramaydigan qattiq ohang va past guldurash. tezlikda: ohang [turganda qoladigan ulushi, m/s da to'liq]: to'xtagan sari pasayadi
    qulf: { baland: 0.95, hz: 0.84, tezlikda: [0.72, 16], titroq: 0.004, guldur: 1.3 },
    // bo'sh aylangan g'ildirak: uzuq-uzuq, balandroq ohang va shuvillash. hz: [boshida, g'ildirak yerdan har 1 m/s tez aylanganda]; am: uzilish chuqurligi, amHz: [boshida, har m/s ga]; tez: m/s da to'liq baland
    bosh: { baland: 1, hz: [1.02, 0.035], titroq: 0.02, am: 0.45, amHz: [9, 0.9], tez: 2.5, shuv: 0.5 },
    tashqarida: { chiyil: 0.2, gijir: 0.35, ishqal: 1.1 },      // qoplamadan tashqarida: chiyillamaydi, ishqalanadi
  },
  // Tezlik shovqini, ikki qatlam. u: tezlikning shu mashina eng katta tezligiga (sozlama engTez) nisbati: Damas 100 da Nexia 160 dagidek shovqin qiladi.
  // baland: u = 1 dagi balandligi; egri: u bilan qanday o'sadi; hz: [turgandagi, u = 1 da qo'shiladigan] chastota. engTez: mashinaning o'z soni bo'lmasa (m/s)
  yol: {
    engTez: 45,
    gildirak: { baland: 0.34, egri: 0.55, hz: [260, 900], aylana: 1.76, puls: 0.16 },      // shinaning yo'ldagi guvillashi; aylana: g'ildirak aylanasi (m), puls: har aylanishdagi to'lqini (ulush)
    shamol: { baland: 0.23, egri: 1.1, hz: [420, 800] },
    boshi: 2.5,                                                                            // m/s: shovqin turgan joydan shu tezlikkacha asta kiradi
    tuproq: 1.5,                                                                           // qoplamadan tashqarida guvillash shuncha baravar baland va pastroq ohangda
    // Qoplamalar: faqat relyefli sahifada (yuza.js). Balandligi fizikaning o'z notekisligidan: titr (m/s²) toliqda jadvaldagi balandlik, egri: orada qanday o'sadi.
    // guv: shina guvillashi [eng tekis, eng g'adir yo'lda], hz: uning ohangi; guldur: kuzovga o'tadigan past guldurash; taram: terilgan toshning «trrr» i: uzun (m) da bir uriladi, hz ohangi;
    // mayda: shina otadigan qum va tosh [balandligi, ohangi Hz, donasi]; duk: chok yoki chuqurning zarbasi (eng: eng yengilining ulushi)
    yuza: {
      toliq: 3, egri: 0.7, guldur: 1.5, taram: 0.5, mayda: 0.2, duk: { baland: 0.42, eng: 0.4 },
      turlar: {
        asfalt: { guv: [0.8, 1.4], hz: 1.1, guldur: 0.7 },
        yamoq: { guv: [1.1, 1.5], hz: 0.6, guldur: 1.1 },
        tosh: { guv: [0.7, 0.9], hz: 1, guldur: 0.6, taram: { baland: 1.6, uzun: 0.3, hz: 780 } },
        tuproq: { guv: [0.7, 0.9], hz: 0.3, guldur: 0.5, mayda: [1.5, 2300, 0.13] },
      },
    },
  },
  // Qor (oyin.qor bor bo'lsa, qor.js): shina guvillamaydi va chiyillamaydi, tagida qor g'ichirlaydi; sirpanganda qor sidirilib «shuv»laydi.
  // gichir: boshi (m/s) dan eshitiladi, toliq (m/s) da eng baland, egri: orada qanday o'sadi; tez: donalarning tezligi [sekinda, toliq da]; puls: g'ildirak aylanishidagi to'lqini
  qor: {
    guvillash: 0.2,                                                                        // shina guvillashidan shuncha ulushi qoladi
    gichir: { baland: 0.24, boshi: 0.8, toliq: 14, egri: 0.3, tez: [0.6, 1.25], hz: [620, 480], past: 2800, puls: 0.2 },
    shuv: { baland: 0.32, tezlik: 6, hz: [420, 480], past: 2200 },
  },
  zarba: { baland: 0.85, toliqKuch: 12, egri: 1.4, hujum: 0.006, oraliq: 0.07,      // "gup": kuch (m/s) toliqKuch da eng baland, undan sekinda egri bo'yicha pasayadi (katta egri: yengil tegish yumshoqroq); hujum: "gursillash" shovqini shuncha soniyada ko'tariladi (kichikroq bo'lsa cho'qqisi qirqiladi); ikki zarba orasi kamida oraliq s
    pas: { nisbat: 0.4, ushla: 0.2, qayt: 0.07 } },         // urilganda motor va shina nisbat ulushigacha pasayib, ushla soniyadan keyin qaytadi: zarba ularning tagida qolib ketmasin
  // Bordyur: zarba tezlikdan (son.v) va urilish kuchidan (hodisa: kuch, qirraga tik tezlik). tez: [km/soat, km/soat]: bo'g'iq va to'liq zarba; baland: [past tezlikda, to'liq]; kuchPast: qirraga yotiq tekkanda shuncha ulushi;
  // gup: past «duk» [Hz dan, Hz ga, s] sekinda va tezda; shovqin: bo'g'iq zarba; qars: gardish va shinaning qattiq «qars» i [Hz, keskinlik, s, ulush], faqat tezda; pas: zarba paytida motor va shina shuncha ulushga pasayadi
  bordyur: { baland: [1.1, 1.5], toliqKuch: 1, tez: [8, 50], kuchPast: 0.6, gup: [[78, 46, 0.12], [118, 52, 0.15]], shovqin: { hz: [260, 1100], davom: [0.08, 0.11], ulush: [1.6, 3.2] }, qars: [[1700, 1.4, 0.05, 1.5], [3400, 2, 0.03, 0.8]], pas: { nisbat: [0.75, 0.42], ushla: 0.12, qayt: 0.06 }, orqasi: 0.7 },
  // Ag'anish (mashina.js: kotarildi, turdi, agandi). Har tovush to'liq gazdagi motordan kamida 3 dB baland
  agan: {
    chiyil: { sirpanish: 1.15, baland: 1, tezlik: 4 },                        // ikki g'ildirakda: shina kamida shuncha sirpangandek (1 = cho'qqi; tezlik m/s dan), shuncha baravar baland chiyillaydi
    // Qutqarsa bo'ladigan lahza. daraja (xavf.js): 0,1 ichki g'ildiraklar uzildi, 1 qaytmas nuqta. Hammasi u bilan bir tekis o'zgaradi: odam qancha vaqti qolganini eshitib bilsin.
    xavf: {
      // kuzov g'ijirlashi. boshiDb: ichki tomon endi yengillashganda shuncha past; zarb: sekundiga nechta uzilish [boshida, qaytmas nuqtada]; hz: rezonanslari [Hz, keskinlik, ulush]
      gijir: { baland: 1.5, boshiDb: -10, zarb: [14, 50], hz: [[250, 6, 0.5], [720, 9, 0.9], [1520, 11, 1], [2400, 10, 0.9], [3650, 8, 0.6]] },
      // ichidagi buyumlar: daraja har pog'onadan o'tganda bittasi surilib taqillaydi, ya'ni ritmi tezlashgani vaqt kamayganini bildiradi. ohang: oxirgisi birinchisidan shuncha baland; qayta: shuncha qaytsa pog'ona yana kutadi
      // ichki g'ildiraklar yerdan uzilgan lahza: osmasi oxirigacha tushib «tuq-tuq» uriladi (oldi, keyin orqasi) va kuzov bir g'iqillaydi. Odam rulni 0,3 s ichida qo'yib ulgursin,
      // shuning uchun og'ish daraja gradusga yetishi bilan, chiyillash ustidan eshitiladi. oraliq: old va orqa orasi, s; gijir: g'ijirlash shu lahzada to'liq kuchining shuncha ulushiga ko'tariladi va sonish s da qaytadi
      kotar: { daraja: 1.5, baland: 1.15, oraliq: 0.06, gijir: 0.75, sonish: 0.3 },
      taq: { baland: 0.62, boshiDb: -7, joy: [0.1, 0.2, 0.3, 0.41, 0.52, 0.62, 0.71, 0.79, 0.86, 0.92, 0.97, 1], ohang: 1.4, qayta: 0.12, oraliq: 0.045 },
      shina: { ohang: 0.7, kes: [9000, 620], baland: 0.5 },      // tashqi shina bo'g'iladi: qaytmas nuqtadagi ohangi, filtri (Hz) va balandligi
      atrof: 0.6,                                                // motor va yo'l shovqini qaytmas nuqtada shu ulushgacha pasayadi
    },
    gup: { baland: 1.9, toliqKuch: 3.2, eng: 0.35, gumbur: 0.45, chiy: 0.5 },   // qaytib tushganda «gup»: kuch (m/s) toliqKuch da eng baland; eng: yengil tushganda ham shuncha ulushi; gumbur: kuzovning past gumburlashi; chiy: shinaning bir «chiyq»i
    tunuka: { baland: 1.5, toliqKuch: 4.5, eng: 0.6, qayta: [0.17, 0.4] },    // yonboshiga yiqilganda tunuka zarbasi; qayta: shuncha soniyadan keyin shuncha ulushda yana bir tegadi
    // yonboshlab sirpanganda metall qirilishi: engTez (m/s) da eng baland, sekinlashgan sari so'nadi (egri), tinch dan sekinda jimlik; tuproq: qoplamadan tashqarida. taraq: tunuka taraqlashining ulushi, zarb: sekundiga [asosi, har m/s ga] marta; kirish: yiqilgandan shuncha soniyada to'liq kuchga kiradi (zarba uning ichida yo'qolmasin)
    ishqal: { baland: 3, engTez: 12, egri: 0.6, tinch: 0.25, tuproq: 0.6, taraq: 1.6, zarb: [6, 7], kirish: 0.45 },
    toxtadi: { baland: 1.3, qayta: [0.21, 0.35] },             // sirpanib to'xtagan lahzadagi oxirgi «taq»; qayta: shuncha soniyadan keyin shuncha ulushda bo'sh qolgan bir narsa tushadi
  },
  starter: { baland: 0.2, engKop: 3 },                     // engKop: «tugadi» kelmasa ham shuncha soniyada to'xtaydi
  ochish: { baland: 0.5, oraliq: 0.15 },                   // o'chib qolish: ikki "tuq", orasi oraliq soniya
  uzatma: { baland: 0.1 },                                 // richagning "tiq"i
  suv: { baland: 0.36, tomchi: 0.06, oqim: 0.5 },          // sachrash; chiqqandan keyingi tomchilar; suv ichida yurgandagi shovullash
  signal: { baland: 0.16 },
  darvoza: { baland: 0.075, hz: 1320, davom: 0.42 },       // nazorat darvozasidan o'tilganda qisqa «ting»: motor va chiyillashdan past tursin
  soqovVaqt: 0.04,         // s: «N» bosilganda ovoz shuncha vaqtda so'nadi yoki qaytadi
  // A ning dvigatel modeli hali kelmagan bo'lsa (mashina.h.aylanish yo'q), aylanish tezlikdan taxminan hisoblanadi.
  // Bu sonlar hech bir mashinaning haqiqiy soni emas: faqat o'rinbosar. uzatma: har uzatmaning eng katta tezligi (engTez ulushi).
  orinbosar: { salt: 850, yuqori: 6000, uzatma: [0.24, 0.42, 0.62, 0.82, 1.02], yonBosh: 0.7, yonToliq: 4.2 },
};

// ---------- sozlama: har mashinaning ovozi ----------
// silindr manbadan: Damas va Matiz 3, Nexia 4. Yonish chastotasi = aylanish / 60 × silindr / 2.
// Qolgan sonlar tembr: taxmin, quloq bilan sozlanadi ("Ovozi" qatori bo'yicha).
//   tushish   yuqori garmonikalar qanchalik tez so'nadi (kichik: o'tkir va ingichka; katta: yumshoq va past)
//   notekis   yonishlar orasidagi notekislik (katta: "trr"; kichik: tekis)
//   notekisYuksiz  o'shaning o'zi gaz kam yoki qo'yilganda. 40 km/soatdan sekinda asosan shu eshitiladi: hammasi umumiy qoidaga (motor.yuksiz) tiralib, to'rt mashina bir xil chiqardi
//   formant   kuzov va egzozning o'zgarmas rezonanslari: [Hz, keskinlik, ulush]
//   togri     rezonanssiz to'g'ri signal ulushi (past ohangning asosi)
//   past      yuqori chastota kesimi, Hz: [gazsiz va past aylanishda, to'liq gaz va yuqori aylanishda]
//   pastki    yonishdan bir oktava pastdagi ohangning ulushi (to'rt silindrda: tirsakli val aylanishi)
//   chinq     yuqori aylanishda ingichka chinqirash: tartib: tsikl chastotasining shuncha karrasi, egri: aylanish oshgan sari qanchalik kech kuchayadi
//   dag       gaz bosilganda to'qlashish (0: o'zgarmaydi)
//   shovqin   havo so'rish va egzoz shovqini;  shaqir: kuzov shaqirlashi
//   baland    shu mashinaning balandligi (to'rttasi bir xil balandlikda eshitilishi uchun o'lchab qo'yiladi)
//   shinaTon  chiyillash ohangi (yengil mashina: balandroq);  starter: [g'irillash Hz, aylantirish zarbi Hz];  signal: [Hz, Hz, soniya]
export const MOTORLAR = {
  // Sekin yurganda (yengil gaz, 40 km/soatdan past) to'rttasining yonish chastotasi deyarli bir xil: farqni faqat tembr beradi. Yorqinligi, Hz: Damas 600, Matiz 340, Nexia 1 165, Nexia 2 120.
  // Bittasini o'zgartirsang, qolganlariga farqini o'lcha: eng yaqin juftlik hech bir holatda 6 dB dan kam bo'lmasin.
  // Damas: motori o'rindiq tagida, ingichka va tirishqoq, ichi shaqirlaydi, yuqori aylanishda chinqiradi
  damas:  { silindr: 3, tushish: 0.8, notekis: 0.26, notekisYuksiz: 0.45, formant: [[600, 1.8, 0.75], [1450, 2.2, 1.05], [3000, 2.0, 0.7]], togri: 0.07, past: [1500, 6900], dag: 2.6, shovqin: 0.2, shaqir: 0.18, chinq: { baland: 0.16, tartib: [48, 33], egri: 2.4 }, baland: 1.84, shinaTon: 1.12, starter: [340, 8.5], signal: [470, 0, 0.16] },
  // Matiz: uch silindr, mayda va tez «trr», yengil
  matiz:  { silindr: 3, tushish: 0.9, notekis: 1, notekisYuksiz: 1.8, formant: [[380, 3.0, 1.3], [1050, 3.0, 0.7]], togri: 0.02, past: [600, 3600], dag: 1.8, shovqin: 0.13, shaqir: 0.02, baland: 1.93, shinaTon: 1.2, starter: [380, 9.5], signal: [540, 0, 0.13] },
  // Nexia 1: eski sakkiz klapanli motor: pastda guvillaydi, ustidan o'rta ohangda xirillaydi
  nexia1: { silindr: 4, tushish: 1.05, notekis: 0.14, notekisYuksiz: 0.2, formant: [[150, 1.7, 0.72], [660, 2.6, 1.6], [1600, 2.0, 1.0]], togri: 0.025, past: [760, 3400], dag: 2.1, shovqin: 0.14, shaqir: 0, baland: 1.05, shinaTon: 1, starter: [290, 7], signal: [405, 505, 0.2] },
  // Nexia 2: past, to'q va tekis; o'n olti klapani yuqori aylanishda ochilib kuylaydi (chinq: yonishning 3 va 4-karrasi). pastki: yonishdan bir oktava pastdagi ohang (tirsakli valning aylanishi)
  nexia2: { silindr: 4, tushish: 1.3, notekis: 0.05, notekisYuksiz: 0.08, pastki: 0.95, formant: [[95, 1.3, 0.95], [200, 1.6, 0.9], [430, 1.8, 0.5]], togri: 0.3, past: [560, 2300], dag: 1.3, shovqin: 0.05, shaqir: 0, chinq: { baland: 1.1, tartib: [16, 12], egri: 2.8 }, baland: 0.55, shinaTon: 1.04, starter: [310, 7.5], signal: [435, 545, 0.2] },};
const T_SOQOV = 'KeyN';      // ovozni o'chirish tugmasi («M» xaritani ochadi: xarita.js)
const ODATIY = 'nexia1';     // jadvalda yo'q kalit (masalan «quti») shu ovoz bilan chalinadi

// Zarba turlari. zarb: past "gup" [boshi Hz, oxiri Hz, davomi s]; shovqin: [filtr, Hz, keskinlik, davomi s, ulush];
// jarang: metall jarangi [[Hz, davomi s, ulush], ...]; shitir: barg shitirlashi [Hz dan yuqori, davomi s, ulush]
const ZARBA = {
  bino:   { zarb: [90, 40, 0.22], shovqin: ['lowpass', 900, 0, 0.16, 5.5], jarang: [] },
  daraxt: { zarb: [110, 55, 0.18], shovqin: ['bandpass', 520, 1.2, 0.09, 7.4], jarang: [], shitir: [5200, 0.55, 0.22] },
  ustun:  { zarb: [100, 50, 0.16], shovqin: ['bandpass', 1500, 1.5, 0.05, 0.5], jarang: [[620, 0.45, 0.35], [1480, 0.3, 0.2]] },
  taxta:  { zarb: [140, 70, 0.12], shovqin: ['bandpass', 1900, 1.2, 0.06, 0.8], jarang: [[380, 0.28, 0.3]] },
};

// Ag'anish: yupqa tunukaning ohanglari [Hz, davomi s, ulush] (bir-biriga karrali emas: qo'ng'iroq emas, tunuka) va ishqalanish filtrlari [Hz, keskinlik, ulush]
const TUNUKA = [[148, 0.34, 0.55], [233, 0.4, 0.5], [391, 0.42, 0.42], [637, 0.32, 0.34], [1085, 0.24, 0.26], [1730, 0.16, 0.18]];
const GIJIR = [[560, 3, 1], [1320, 5, 0.9], [2450, 6, 0.7], [3900, 4, 0.35]];

// ---------- yordamchilar ----------
// Bir xil urug'li tasodifiy sonlar: o'yinda ham, o'lchovda ham tovush bir xil chiqadi.
function tasodif(urug) { let s = urug >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
function shovqinBufer(ctx) {
  const n = Math.round(ctx.sampleRate * 2), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = tasodif(7);
  for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  return b;
}
// Sekin tasodifiy egri chiziq (-1..1): har 40 ms da yangi nuqta, orasi silliq. Ohangni titratish uchun.
function titroqBufer(ctx) {
  const sr = ctx.sampleRate, qadam = Math.round(sr * 0.04), m = 100, n = qadam * m, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = tasodif(11), nuqta = [];
  for (let i = 0; i < m; i++) nuqta.push(r() * 2 - 1);
  for (let i = 0; i < n; i++) { const k = Math.floor(i / qadam), t = (i % qadam) / qadam, a = nuqta[k], c = nuqta[(k + 1) % m]; d[i] = a + (c - a) * t * t * (3 - 2 * t); }
  return b;
}
// Qor g'ichirlashi: bosilgan qor mayda-mayda sinadi. Har sinish bir necha millisekundlik so'nuvchi shovqin, kuchi har xil. O'rtacha kuchi bir xil qilib qo'yiladi.
function gichirBufer(ctx) {
  const sr = ctx.sampleRate, n = Math.round(sr * 3), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = tasodif(59);
  for (let i = 0; i < n; i += Math.max(1, Math.round(-Math.log(1 - r() * 0.9999) * sr / 330))) {
    const a = Math.pow(r(), 2.2), m = sr * (0.0015 + 0.0055 * r()); let p = 0;
    for (let k = 0; k < m * 4; k++) { p += (r() * 2 - 1 - p) * 0.55; d[(i + k) % n] += a * p * Math.exp(-k / m); }
  }
  let s = 0; for (let i = 0; i < n; i++) s += d[i] * d[i]; const q = 0.25 / Math.sqrt(s / n); for (let i = 0; i < n; i++) d[i] *= q;
  return b;
}
// Shina g'ijirlashi: rezina yerga yopishib-uzilib turadi. Asl tezligida sekundiga GIJIR_SONI ta mayda uzilish, oralig'i va kuchi har xil (rezonanslari grafda).
const GIJIR_SONI = 48;
function shinaGijirBufer(ctx, soni = GIJIR_SONI, uz = [0.0005, 0.0008], urug = 77) {
  const sr = ctx.sampleRate, n = Math.round(sr * 2), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = tasodif(urug), jami = soni * 2;
  for (let i = 0; i < jami; i++) {
    const p = Math.floor((i + 0.5 + (r() - 0.5) * 0.7) / jami * n), k = 0.35 + 0.65 * r(), m = Math.round(sr * (uz[0] + uz[1] * r()));
    for (let j = 0; j < m; j++) d[(p + j) % n] += k * Math.sin(Math.PI * j / m);
  }
  let s = 0; for (let i = 0; i < n; i++) s += d[i] * d[i]; const q = 0.25 / Math.sqrt(s / n); for (let i = 0; i < n; i++) d[i] *= q;
  return b;
}
const KUZOV_SONI = 24;      // kuzov g'ijirlashi va tunuka taraqlashi: asl tezligida sekundiga shuncha qisqa uzilish
const yumshoqEgri = (k, n = 1025) => { const c = new Float32Array(n), t = Math.tanh(k); for (let i = 0; i < n; i++) c[i] = Math.tanh(k * (i / (n - 1) * 2 - 1)) / t; return c; };
// Chiqish shifti: past signal o'zgarmay o'tadi, baland signal silliq egilib, hech qachon shiftDb dan oshmaydi.
function shiftEgri(db, n = 2049) {
  const L = Math.pow(10, db / 20), a = 0.6 * L, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, m = Math.abs(x), y = m <= a ? m : a + (L - a) * Math.tanh((m - a) / (L - a)); c[i] = x < 0 ? -y : y; }
  return c;
}
// Motor to'lqini: bitta to'liq ish tsikli (ikki aylanish) davriga teng. Tsiklning silindr-karrali garmonikalari yonish ohangini,
// qolganlari yonishlar orasidagi notekislikni beradi.
function tolqin(ctx, M, K, yuksiz = null) {
  const re = new Float32Array(K + 1), im = new Float32Array(K + 1), r = tasodif(101 + M.silindr);
  for (let k = 1; k <= K; k++) {
    const m = k / M.silindr, yonish = k % M.silindr === 0, a = (yonish ? 1 : M.pastki && k % M.silindr === M.silindr / 2 ? M.pastki : yuksiz ? M.notekisYuksiz || Math.min(0.9, Math.max(M.notekis, 0.12) * yuksiz.notekis) : M.notekis) / Math.pow(Math.max(1, m), M.tushish + (yuksiz ? yuksiz.tushish : 0)), faza = yonish ? 0 : r() * 2 * Math.PI;
    re[k] = a * Math.sin(faza); im[k] = a * Math.cos(faza);
  }
  return ctx.createPeriodicWave(re, im);
}

// ---------- tovush grafi: jonli AudioContext da ham, o'lchovdagi OfflineAudioContext da ham shu ----------
function grafQur(ctx, kalit) {
  const T = TOVUSH, bufer = { shovqin: shovqinBufer(ctx), titroq: titroqBufer(ctx), gijir: shinaGijirBufer(ctx), kuzov: shinaGijirBufer(ctx, KUZOV_SONI, [0.00018, 0.0004], 131) };
  const son = { v: 0, baza: 2.5, tugun: 0 };
  const tugun = n => { son.tugun++; return n; };
  const G = (v = 1) => { const g = tugun(ctx.createGain()); g.gain.value = v; return g; };
  const F = (tur, hz, q) => { const f = tugun(ctx.createBiquadFilter()); f.type = tur; f.frequency.value = hz; f.Q.value = tur === 'bandpass' ? q : -3; return f; };
  const manbaShovqin = (tez = 1) => { const s = tugun(ctx.createBufferSource()); s.buffer = bufer.shovqin; s.loop = true; s.playbackRate.value = tez; return s; };
  const manbaTitroq = (tez = 1) => { const s = tugun(ctx.createBufferSource()); s.buffer = bufer.titroq; s.loop = true; s.playbackRate.value = tez; return s; };
  const hozir = () => ctx.currentTime;

  // chiqish zanjiri: qatlamlar → asosiy → past kesim → cheklovchi → shift → karnay
  const asosiy = G(T.umumiy), pastKes = F('highpass', 22), siq = tugun(ctx.createDynamicsCompressor()), shift = tugun(ctx.createWaveShaper());
  siq.threshold.value = T.siqish.chegara; siq.knee.value = T.siqish.tizza; siq.ratio.value = T.siqish.nisbat; siq.attack.value = T.siqish.hujum; siq.release.value = T.siqish.qaytish;
  shift.curve = shiftEgri(T.shiftDb);
  asosiy.connect(pastKes).connect(siq).connect(shift).connect(ctx.destination);
  const qatlam = {};
  const atrofG = G(1); atrofG.connect(asosiy);      // motor, shina va yo'l: mashina ag'anayotganda birga pasayadi
  const pas = G(1); pas.connect(atrofG);            // motor va shina shu orqali o'tadi: urilganda bir lahza pasayadi
  const bogF = F('lowpass', 20000), bogG = G(1); bogF.connect(bogG).connect(pas);      // shina: ikki g'ildirakda bo'g'iladi
  for (const n of ['motor', 'shina', 'yol', 'zarb', 'xavf']) { qatlam[n] = G(1); qatlam[n].connect({ motor: pas, shina: bogF, yol: atrofG }[n] || asosiy); }

  // Parametrni silliq o'zgartirish. Qiymat deyarli o'zgarmagan bo'lsa, brauzerga yangi buyruq yuborilmaydi.
  const oxirgi = new Map();
  const qoy = (p, v, tau) => { const o = oxirgi.get(p); if (o !== undefined && Math.abs(v - o) <= 1e-4 * (Math.abs(o) + 1e-3)) return; oxirgi.set(p, v); p.setTargetAtTime(v, ctx.currentTime, tau); };

  const xavfQ = h => chek(((h.xavf || 0) - 0.1) / 0.9, 0, 1);      // 0: ichki g'ildiraklar endi uzildi, 1: qaytmas nuqta

  // ---------- motor ----------
  let otVaqt = -9;
  function motorQur(M) {
    const O = T.motor, chiq = G(0), f0 = T.orinbosar.salt / 120;
    chiq.connect(qatlam.motor);
    const manba = tugun(ctx.createOscillator()); manba.setPeriodicWave(tolqin(ctx, M, O.garmonika)); manba.frequency.value = f0;
    const haydash = G(1), shakl = tugun(ctx.createWaveShaper()), yig = G(1), togri = G(M.togri), past = F('lowpass', M.past[0]);
    shakl.curve = yumshoqEgri(1.5); shakl.oversample = '2x';
    // gazda va gaz qo'yilganda boshqa to'lqin: ikkalasi bir ohangda birga aylanadi, yukka qarab biridan ikkinchisiga o'tadi
    const manba2 = tugun(ctx.createOscillator()), gazda = G(0.5), gazsiz = G(0.5); manba2.setPeriodicWave(tolqin(ctx, M, O.garmonika, O.yuksiz)); manba2.frequency.value = f0;
    manba.connect(gazda).connect(haydash); manba2.connect(gazsiz).connect(haydash); haydash.connect(shakl); shakl.connect(togri).connect(yig);
    for (const [hz, q, u] of M.formant) shakl.connect(F('bandpass', hz, q)).connect(G(u)).connect(yig);
    yig.connect(past).connect(chiq);
    // havo so'rish va egzoz shovqini: yonish chastotasida "nafas oladi"
    const sh = manbaShovqin(1), shF = F('bandpass', 600, 0.9), nafas = G(0.5), nafasOsc = tugun(ctx.createOscillator()), shG = G(0);
    nafasOsc.frequency.value = f0 * M.silindr; nafasOsc.connect(G(0.5)).connect(nafas.gain);
    sh.connect(shF).connect(nafas).connect(shG).connect(chiq);
    // ohangning titrashi
    const tit = manbaTitroq(1), titG = G(O.titroq);
    tit.connect(titG); titG.connect(manba.detune); titG.connect(manba2.detune); titG.connect(nafasOsc.detune);
    const manbalar = [manba, manba2, sh, nafasOsc, tit];
    // kuzov shaqirlashi (faqat shaqir > 0 bo'lgan mashinada)
    let shqG = null;
    if (M.shaqir > 0) {
      const s2 = manbaShovqin(0.83), am = G(0), t2 = manbaTitroq(7);
      shqG = G(0); t2.connect(am.gain); s2.connect(F('bandpass', 3300, 1.1)).connect(am).connect(shqG).connect(chiq);
      manbalar.push(s2, t2);
    }
    // chinqirash: yonishning yuqori karrasi, faqat yuqori aylanishda
    const chq = M.chinq ? { g: G(0), o: M.chinq.tartib.map(k => { const o = tugun(ctx.createOscillator()); o.type = 'triangle'; o.frequency.value = f0 * k; titG.connect(o.detune); manbalar.push(o); return o; }) } : null;
    if (chq) { chq.o.forEach((o, i) => o.connect(G(i ? 0.6 : 1)).connect(chq.g)); chq.g.connect(chiq); }
    for (const m of manbalar) m.start();
    return {
      M,
      yangila(h) {
        const tau = O.silliq, fc = Math.max(h.ayl, 150) / 120, n = chek(h.nisbat, 0, 1);
        const yuk = chek(h.gaz, 0, 1) * aralash(O.boshYuk, 1, chek(h.ulangan, 0, 1));
        qoy(manba.frequency, fc, tau); qoy(manba2.frequency, fc, tau); qoy(nafasOsc.frequency, fc * M.silindr, tau); qoy(gazda.gain, yuk, tau); qoy(gazsiz.gain, (1 - yuk) * O.yuksiz.baland, tau);
        let dar = O.baland * M.baland * aralash(O.saltDaraja, 1, n) * aralash(O.gazsiz, 1, yuk);
        const o = ctx.currentTime - otVaqt; if (o >= 0 && o < 0.7) dar *= 1 + O.otOlish * Math.exp(-o / 0.12);
        qoy(chiq.gain, h.yoniq ? dar : 0, h.yoniq ? tau : 0.025);
        qoy(haydash.gain, 1 + M.dag * yuk, tau);
        qoy(past.frequency, aralash(M.past[0], M.past[1], aralash(0.3, 1, n) * aralash(0.35, 1, yuk)), tau);
        qoy(shF.frequency, 500 + 2200 * n, tau);
        qoy(shG.gain, M.shovqin * aralash(0.12, 1, yuk) * aralash(0.3, 1, n), tau);
        if (chq) { qoy(chq.g.gain, M.chinq.baland * Math.pow(n, M.chinq.egri) * aralash(0.35, 1, yuk), tau); chq.o.forEach((o, i) => qoy(o.frequency, fc * M.chinq.tartib[i], tau)); }
        if (shqG) qoy(shqG.gain, M.shaqir * aralash(0.25, 1, n), 0.08);
      },
      toxta() {
        const t = hozir();
        chiq.gain.cancelScheduledValues(t); chiq.gain.setTargetAtTime(0, t, 0.02);
        for (const m of manbalar) { try { m.stop(t + 0.3); } catch (x) { /* allaqachon to'xtagan */ } }
        for (const p of [chiq.gain, manba.frequency, manba2.frequency, gazda.gain, gazsiz.gain, nafasOsc.frequency, haydash.gain, past.frequency, shF.frequency, shG.gain, ...(chq ? [chq.g.gain, ...chq.o.map(o => o.frequency)] : [])]) oxirgi.delete(p);
      },
    };
  }
  let motor = motorQur(MOTORLAR[kalit] || MOTORLAR[ODATIY]);

  // ---------- shina: har o'qning o'z ovozi. Uch bosqich (g'ijirlash, chiyillash, ishqalanish), ustiga qulflangan va bo'sh aylangan g'ildirak ----------
  // Bitta o'qda bitta ohang bor: yonga sirpansa titraydi, qulflansa tekis turib pasayadi, bo'sh aylansa uzuq-uzuq bo'ladi. Aralash holatda kuchlisi yengadi.
  const shina = (() => {
    const S = T.shina, J = S.gijir, C = S.chiyil, I = S.ishqal, L = S.qulf, B = S.bosh, jim = p => qoy(p, 0, 0.06);
    const pog = (x, a, b) => { const t = chek((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const sh = manbaShovqin(1.13), sh2 = manbaShovqin(0.87), guldG = G(0), shuvG = G(0);
    sh2.connect(F('lowpass', 210)).connect(guldG).connect(qatlam.shina); sh.connect(F('bandpass', 2700, 0.8)).connect(shuvG).connect(qatlam.shina); sh.start(); sh2.start();
    const oq = (ton, titTez, gijBosh) => {
      const a0 = S.asos * ton, o1 = tugun(ctx.createOscillator()), o2 = tugun(ctx.createOscillator()), tG = G(0.35), bp1 = F('bandpass', a0, 4), bp2 = F('bandpass', a0 * 1.18, 7), shG = G(2.2), yuq = F('highpass', 450 * ton), uz = G(1), cG = G(0);
      o1.type = o2.type = 'sawtooth'; o1.frequency.value = a0; o2.frequency.value = a0 * 1.31;
      o1.connect(tG); o2.connect(tG); tG.connect(bp1).connect(yuq); sh.connect(bp2).connect(shG).connect(yuq); yuq.connect(uz).connect(cG).connect(qatlam.shina);
      const tit = manbaTitroq(titTez), titG = G(0), am = tugun(ctx.createOscillator()), amG = G(0);
      tit.connect(titG); for (const n of [o1, o2, bp2]) titG.connect(n.detune); am.frequency.value = B.amHz[0]; am.connect(amG).connect(uz.gain);
      const gj = tugun(ctx.createBufferSource()), gG = G(0), iF = F('bandpass', a0 * I.hz, I.keskin), iP = F('lowpass', a0 * I.hz * I.past), iG = G(0);
      gj.buffer = bufer.gijir; gj.loop = true; for (const [hz, q, u] of J.hz) gj.connect(F('bandpass', hz * ton, q)).connect(G(u)).connect(gG); gG.connect(qatlam.shina);
      sh2.connect(iF).connect(iP).connect(iG).connect(qatlam.shina);
      for (const m of [o1, o2, tit, am]) m.start(); gj.start(0, gijBosh);
      let jarang = false;
      // yon, boyN: yonga va bo'ylama sirpanish (1 = cho'qqi); boy: g'ildirak yerdan necha m/s tez (musbat, bo'sh aylanyapti) yoki sekin (manfiy, qulflanyapti); ush: gaz yoki tormoz
      // egallagan tutish ulushi; yuk: o'q yuki (1 = turgandagi); eng: s shundan kam emas (ikki g'ildirakda)
      return (h, M, yon, boyN, boy, ush, yuk, eng) => {
        const m = h.qor > 0 || h.yotgan ? 0 : S.baland * Math.pow(chek(yuk, 0, 2.5), S.yuk) * (h.tegib ?? 1), tv = m > 0 ? pog(h.v, S.tezlik[0], S.tezlik[1]) : 0, P = h.yolda === false ? S.tashqarida : null, pc = P ? P.chiyil : 1;
        const kX = pog(boyN, S.turi[0], S.turi[1]), kL = boy < 0 ? kX * chek(h.v / 2, 0, 1) : 0, kB = boy > 0 ? kX * Math.pow(chek(boy / B.tez, 0, 1), 0.7) : 0, yonda = tv * (1 - 0.8 * Math.max(kL, 0.6 * kB)), sek = aralash(S.sekinda[0], 1, chek(h.v / S.sekinda[1], 0, 1));
        const s = Math.max(Math.hypot(yon, boyN), Math.hypot(yon, S.boy * ush * ush), eng);
        const kG = yonda * pog(s, J.boshi, J.toliq) * aralash(1, J.qoladi, pog(s, J.pasay[0], J.pasay[1])) * (P ? P.gijir : 1);
        const kI = tv * sek * pog(s, I.boshi, I.toliq) * (1 - 0.85 * kL) * (1 - 0.6 * kB) * (P ? P.ishqal : 1);
        const a = yonda * sek * pog(s, C.boshi, C.toliq) * aralash(1, C.qoladi, pog(s, C.pasay[0], C.pasay[1])) * C.baland * pc, b = kL * L.baland * pc, c = kB * B.baland * pc, jami = Math.hypot(a, b, c), bor = m > 0 && jami > 0.004;
        if (bor) {
          const z = 1 / (jami * jami), wa = a * a * z, wb = b * b * z, wc = c * c * z, f0 = S.asos * ton * M.shinaTon * aralash(1, T.agan.xavf.shina.ohang, xavfQ(h));
          const fa = s < 1 ? 1 - C.kotariladi * (1 - pog(s, C.boshi, 1)) : 1 - C.tushadi * chek((s - 1) / 1.5, 0, 1), fb = L.hz * aralash(L.tezlikda[0], 1, chek(h.v / L.tezlikda[1], 0, 1)), fc = B.hz[0] + B.hz[1] * chek(boy, 0, 12), f = f0 * (wa * fa + wb * fb + wc * fc);
          if (!jarang) { const t = hozir(); o1.frequency.setValueAtTime(f * C.boshlanish, t); o2.frequency.setValueAtTime(f * 1.31 * C.boshlanish, t); oxirgi.delete(o1.frequency); oxirgi.delete(o2.frequency); }
          qoy(o1.frequency, f, 0.05); qoy(o2.frequency, f * 1.31, 0.05); qoy(bp1.frequency, f * 1.05, 0.05); qoy(bp2.frequency, f * 1.18, 0.05);
          qoy(titG.gain, 1200 * Math.log2(1 + wa * C.titroq + wb * L.titroq + wc * B.titroq), 0.05);
          qoy(uz.gain, 1 - B.am * wc, 0.05); qoy(amG.gain, B.am * wc, 0.05); if (wc > 0.02) qoy(am.frequency, B.amHz[0] + B.amHz[1] * chek(boy, 0, 20), 0.08);
        }
        jarang = bor;
        if (bor) qoy(cG.gain, jami * m * (eng > 0 ? T.agan.chiyil.baland : 1), 0.03); else jim(cG.gain);
        if (kG * m > 0.002) { qoy(gG.gain, kG * m * J.baland, 0.04); qoy(gj.playbackRate, aralash(J.zarb[0], J.zarb[1], chek((s - J.boshi) / (1 - J.boshi), 0, 1)) / GIJIR_SONI, 0.05); } else jim(gG.gain);
        if (kI * m > 0.002) { qoy(iG.gain, kI * m * I.baland, 0.05); const fi = S.asos * ton * M.shinaTon * I.hz * aralash(0.8, 1.1, chek(h.v / 20, 0, 1)); qoy(iF.frequency, fi, 0.08); qoy(iP.frequency, fi * I.past, 0.08); } else jim(iG.gain);
        natija[0] = kL * m; natija[1] = kB * m;
      };
    };
    const natija = [0, 0], old = oq(S.old, 3.1, 0), orqa = oq(S.orqa, 2.6, 0.83), yonDan = y => (y > 0 ? 0.62 + 0.9 * y : 0);
    return {
      yangila(h, M) {
        const Q = h.kotarilgan ? T.agan.chiyil : null, eng = Q ? Q.sirpanish * chek(h.v / Q.tezlik, 0, 1) : 0;
        // boyOld berilmagan holat (eski o'lchovlar): sirpOld 0..1 dan. Gazda bo'sh aylanyapti, gazsiz qulflangan
        const tax = s => (h.gaz > 0.3 ? 4.5 * chek(s, 0, 1) : -h.v * chek(s, 0, 1)), nis = d => Math.max(0, Math.abs(d) / (Math.max(h.v, 3) * 0.12) - 0.5), dO = h.boyOld ?? tax(h.sirpOld), dQ = h.boyOrqa ?? tax(h.sirpOrqa);
        old(h, M, h.yonOld ?? yonDan(h.yon), h.boyNOld ?? nis(dO), dO, h.ushOld ?? 0, h.yukOld ?? 1, eng); const l = natija[0], b = natija[1];
        orqa(h, M, h.yonOrqa ?? yonDan(h.yon), h.boyNOrqa ?? nis(dQ), dQ, h.ushOrqa ?? 0, h.yukOrqa ?? 1, eng);
        const kL = Math.max(l, natija[0]) * (h.yolda === false ? 0.6 : 1), kB = Math.max(b, natija[1]);
        qoy(guldG.gain, kL * L.guldur * aralash(0.5, 1, chek(h.v / 12, 0, 1)), 0.04); qoy(shuvG.gain, kB * B.shuv, 0.05);
      },
    };
  })();

  // ---------- yo'l shovqini va suv ichida yurish ----------
  const yolF = F('lowpass', 300, 0.9), yolP = F('highpass', 70), yolG = G(0), yolPuls = G(0), yolOsc = tugun(ctx.createOscillator()), shamF = F('bandpass', 500, 0.55), shamG = G(0), suvG = G(0);
  { const s = manbaShovqin(0.71); s.connect(yolF).connect(yolP).connect(yolG).connect(qatlam.yol); s.start(); }
  { yolOsc.frequency.value = 1; yolOsc.connect(yolPuls).connect(yolG.gain); yolOsc.start(); }      // har aylanishda sal kuchayib-pasayadi: tezlik oshgani ritmidan ham bilinadi
  { const s = manbaShovqin(0.93); s.connect(shamF).connect(shamG).connect(qatlam.yol); s.start(); }
  { const s = manbaShovqin(1.29); s.connect(F('bandpass', 1300, 0.6)).connect(suvG).connect(qatlam.yol); s.start(); }
  let suvda = 0;

  // ---------- yo'l qoplamasi (relyefli sahifa): birinchi marta kerak bo'lganda quriladi ----------
  let yz = null;
  function yuzaTovush() {
    const gul = G(0), tar = G(0), may = G(0), tF = F('bandpass', 500, 1.2), tF2 = F('bandpass', 1200, 1.6), mF = F('bandpass', 2600, 0.8), osc = tugun(ctx.createOscillator()), ochil = G(0.12), N = 48;
    const re = new Float32Array(N + 1), im = new Float32Array(N + 1); for (let k = 1; k <= N; k++) re[k] = 1 / (1 + (k / 20) ** 2); osc.setPeriodicWave(ctx.createPeriodicWave(re, im));      // qisqa turtkilar qatori
    const s1 = manbaShovqin(0.57), s2 = manbaShovqin(1.07), tit = manbaTitroq(1.7), ms = tugun(ctx.createBufferSource()); ms.buffer = bufer.gijir; ms.loop = true;
    s1.connect(F('lowpass', 125, 0.8)).connect(F('highpass', 40)).connect(gul).connect(qatlam.yol);
    tit.connect(G(90)).connect(osc.detune); osc.connect(G(1.4)).connect(ochil.gain); s2.connect(ochil); for (const f of [tF, tF2]) { osc.connect(f); ochil.connect(f); } tF.connect(tar); tF2.connect(G(0.5)).connect(tar); tar.connect(qatlam.yol);
    ms.connect(mF).connect(may).connect(qatlam.yol); for (const s of [s1, s2, tit, ms, osc]) s.start();
    return { gul, tar, may, tF, tF2, mF, osc, ms };
  }
  // Qaytaradi: guvillashning balandligi va ohangi (shu yo'l uchun) yoki null (relyefsiz sahifa: eski hisob)
  function yuzaYangila(h, kir) {
    if (!h.yuza) { if (yz) for (const g of [yz.gul, yz.tar, yz.may]) qoy(g.gain, 0, 0.1); return null; } if (!yz) yz = yuzaTovush();
    const Y = T.yol.yuza, P = Y.turlar[h.yuza] || Y.turlar.asfalt, x = chek((h.titr || 0) / Y.toliq, 0, 2.2), J = P.taram, M = P.mayda, qor = h.qor > 0 ? T.qor.guvillash : 1, V = h.yotgan ? 0 : (h.tegib ?? 1) * kir * Math.pow(x, Y.egri) * qor;
    qoy(yz.gul.gain, Y.guldur * P.guldur * V, 0.1);
    qoy(yz.tar.gain, J ? Y.taram * J.baland * V : 0, 0.08); if (J) { qoy(yz.osc.frequency, Math.max(1, son.v / J.uzun), 0.05); qoy(yz.tF.frequency, J.hz, 0.1); qoy(yz.tF2.frequency, J.hz * 2.3, 0.1); }
    qoy(yz.may.gain, M ? Y.mayda * M[0] * V : 0, 0.1); if (M) { qoy(yz.mF.frequency, M[1], 0.1); qoy(yz.ms.playbackRate, chek(son.v * M[2], 0.6, 7), 0.1); }
    if (h.duk && V > 0) for (let i = 0; i < h.duk.length; i += 2) {
      const t = hozir(), k = Y.duk.baland * aralash(Y.duk.eng, 1, h.duk[i]) * (h.qor > 0 ? 0.5 : 1), q = h.duk[i + 1] ? 0.84 : 1;
      zarb(t, 96 * q, 50 * q, 0.085, k, qatlam.yol); shuv(t, 'lowpass', 640 * q, 0, 0.002, 0.055, k * 1.1, 0, qatlam.yol); if (motor.M.shaqir > 0) shuv(t + 0.012, 'bandpass', 3200, 1.5, 0.005, 0.12, k * motor.M.shaqir * 2.2, 0, qatlam.yol);
    }
    return [aralash(P.guv[0], P.guv[1], chek(x, 0, 1)), P.hz];
  }

  // ---------- ag'anish: yonboshlab sirpanayotgan kuzovning g'ijirlashi (uzluksiz qatlam, faqat h.yotgan da eshitiladi) ----------
  const ishG = G(0), ishAm = G(0.62), ishF = GIJIR.map(([hz, q]) => F('bandpass', hz, q));
  { const s = manbaShovqin(0.9), tit = manbaTitroq(7.3), titG = G(0.38); ishF.forEach((f, i) => s.connect(f).connect(G(GIJIR[i][2])).connect(ishAm)); tit.connect(titG).connect(ishAm.gain); ishAm.connect(ishG).connect(qatlam.zarb); s.start(); tit.start(); }
  // Ustiga tunuka taraqlashi: kuzov asfalt donalaridan sakraydi, tezlik oshgan sari tez-tez. Birinchi ag'anishda quriladi.
  let taraqQ = null, sirgandi = false, yotVaqt = null;
  function taraqQur() {
    const s = tugun(ctx.createBufferSource()), g = G(0); s.buffer = bufer.kuzov; s.loop = true;
    for (const [hz, , u] of TUNUKA) s.connect(F('bandpass', hz * 1.9, 14)).connect(G(u)).connect(g);
    g.connect(qatlam.zarb); s.start(0, 1.1); return { s, g };
  }
  function ishqalYangila(h) {
    const I = T.agan.ishqal, ish = h.yotgan && son.v > I.tinch ? chek(son.v / I.engTez, 0, 1) : 0, t = hozir(); if (!h.yotgan) yotVaqt = null; else if (yotVaqt === null) yotVaqt = t;
    const k = ish > 0 ? I.baland * Math.pow(ish, I.egri) * (h.yolda === false ? I.tuproq : 1) * aralash(0.2, 1, chek((t - yotVaqt) / I.kirish, 0, 1)) : 0;
    if (h.yotgan && !taraqQ) taraqQ = taraqQur();
    qoy(ishG.gain, k, 0.04); if (ish > 0) ishF.forEach((f, i) => qoy(f.frequency, GIJIR[i][0] * (0.62 + 0.5 * ish), 0.08));
    if (taraqQ) { qoy(taraqQ.g.gain, k * I.taraq, 0.04); if (ish > 0) qoy(taraqQ.s.playbackRate, (I.zarb[0] + I.zarb[1] * Math.min(son.v, 20)) / KUZOV_SONI, 0.06); }
    if (!h.yotgan) sirgandi = false; else if (son.v > 1) sirgandi = true; else if (sirgandi && ish === 0) { sirgandi = false; toxtadi(); }
  }

  // ---------- ag'anish xavfi: kuzov g'ijirlaydi, ichidagi buyumlar surilib taqillaydi, shina bo'g'iladi (g'ijirlash qatlami birinchi kerak bo'lganda quriladi) ----------
  let xavfN = null, taqN = 0, taqTur = 0, taqVaqt = 0, kotarVaqt = -9, uzilgan = false; const xavfR = tasodif(193);
  // Ichki g'ildiraklar uzildi. t: hozirgi vaqt
  function kotar(t) {
    const K = T.agan.xavf.kotar, c = qatlam.xavf; kotarVaqt = t;
    for (const [d, u, o] of [[0, 1, 1], [K.oraliq, 0.8, 0.86]]) {
      const w = t + d, k = K.baland * u; zarb(w, 330 * o, 205 * o, 0.075, k, c); zarb(w, 820 * o, 760 * o, 0.05, k * 0.55, c); zarb(w, 1760 * o, 1720 * o, 0.035, k * 0.3, c); shuv(w, 'bandpass', 1450 * o, 0.9, 0.0015, 0.04, k * 5, 0, c);
    }
  }
  function xavfQur() {
    const s = tugun(ctx.createBufferSource()), g = G(0); s.buffer = bufer.kuzov; s.loop = true;
    for (const [hz, q, u] of T.agan.xavf.gijir.hz) s.connect(F('bandpass', hz, q)).connect(G(u)).connect(g);
    g.connect(qatlam.xavf); s.start(0, 0.4); return { s, g };
  }
  // Bitta buyum: avval suriladi, keyin tegadi. Navbat bilan yog'och quti, temir asbob, plastmassa idish. n: 0 birinchisi, 1 oxirgisi
  function taq(t, n) {
    const A = T.agan.xavf.taq, k = A.baland * Math.pow(10, A.boshiDb * (1 - n) / 20), o = aralash(1, A.ohang, n) * aralash(0.93, 1.07, xavfR()), c = qatlam.xavf, w = t + 0.045, tur = taqTur++ % 3;
    shuv(t, 'bandpass', 1300 * o, 0.9, 0.035, 0.09, k * 1.2, 2100 * o, c);
    if (tur === 0) { zarb(w, 250 * o, 135 * o, 0.08, k, c); zarb(w, 640 * o, 580 * o, 0.045, k * 0.5, c); shuv(w, 'bandpass', 1750 * o, 1.1, 0.0015, 0.03, k * 4, 0, c); }
    else if (tur === 1) { for (const [hz, d, ul] of [[1240, 0.11, 0.55], [2150, 0.09, 0.45], [3480, 0.06, 0.35]]) zarb(w, hz * o, hz * o * 0.995, d, k * ul, c); shuv(w, 'bandpass', 3000 * o, 0.9, 0.0015, 0.022, k * 3, 0, c); }
    else for (const [d, ul] of [[0, 1], [0.065, 0.42]]) { zarb(w + d, 410 * o, 300 * o, 0.05, k * 0.8 * ul, c); shuv(w + d, 'bandpass', 1000 * o, 1.6, 0.002, 0.045, k * 5 * ul, 0, c); }
  }
  function xavfYangila(h) {
    const X = T.agan.xavf, J = X.gijir, A = X.taq, S = X.shina, x = h.yotgan ? 0 : h.xavf || 0, q = h.yotgan ? 0 : xavfQ(h), t = hozir();
    qoy(bogF.frequency, q > 0 ? S.kes[0] * Math.pow(S.kes[1] / S.kes[0], q) : 20000, 0.05); qoy(bogG.gain, aralash(1, S.baland, q), 0.05); qoy(atrofG.gain, aralash(1, X.atrof, q), 0.08);
    if (x > 0 && !xavfN) xavfN = xavfQur();
    const K = X.kotar, bur = h.yotgan ? 0 : h.ogish * 57.3; if (!uzilgan && bur > K.daraja && x > 0.09) { uzilgan = true; if (t - kotarVaqt > 0.5) kotar(t); } else if (uzilgan && bur < 0.3) uzilgan = false;
    if (xavfN) {
      const b = x > 0.004 ? J.baland * Math.pow(10, J.boshiDb * (1 - x) / 20) * chek(x / 0.05, 0, 1) * aralash(0.35, 1, h.tegib ?? 1) : 0, b2 = x > 0.004 && t - kotarVaqt < 2 ? J.baland * K.gijir * Math.exp(-(t - kotarVaqt) / K.sonish) : 0;
      qoy(xavfN.g.gain, Math.max(b, b2), b2 > b ? 0.015 : 0.04); if (b > 0) qoy(xavfN.s.playbackRate, aralash(J.zarb[0], J.zarb[1], x) / KUZOV_SONI, 0.05);
    }
    while (taqN > 0 && x < A.joy[taqN - 1] - A.qayta) taqN--;
    for (; taqN < A.joy.length && x >= A.joy[taqN]; taqN++) { taqVaqt = Math.max(t, taqVaqt + A.oraliq); taq(taqVaqt, taqN / (A.joy.length - 1)); }
  }

  // ---------- qor: g'ichirlash va sidirilish (qatlam birinchi kerak bo'lganda quriladi, qorsiz o'yinda yo'q) ----------
  let qorQ = null;
  function qorQur() {
    const K = T.qor, s = tugun(ctx.createBufferSource()), f = F('bandpass', K.gichir.hz[0], 0.55), g = G(0), puls = G(0), sh = manbaShovqin(0.83), shF = F('bandpass', K.shuv.hz[0], 0.55), shG = G(0);
    s.buffer = gichirBufer(ctx); s.loop = true; s.connect(f).connect(F('lowpass', K.gichir.past)).connect(g).connect(qatlam.yol); yolOsc.connect(puls).connect(g.gain);
    sh.connect(shF).connect(F('lowpass', K.shuv.past)).connect(shG).connect(qatlam.yol); s.start(); sh.start();
    return { s, f, g, puls, shF, shG };
  }
  function qorYangila(h) {
    if (!qorQ && !(h.qor > 0)) return; if (!qorQ) qorQ = qorQur();
    const K = T.qor, C = K.gichir, B = K.shuv, bor = h.qor > 0 && !h.yotgan ? h.qor : 0, u = chek(son.v / C.toliq, 0, 1), a = bor * C.baland * chek(son.v / C.boshi, 0, 1) * Math.pow(u, C.egri);
    qoy(qorQ.g.gain, a, 0.08); qoy(qorQ.puls.gain, a * C.puls, 0.08); qoy(qorQ.s.playbackRate, aralash(C.tez[0], C.tez[1], u), 0.1); qoy(qorQ.f.frequency, C.hz[0] + C.hz[1] * u, 0.1);
    const boy = chek(Math.max(h.sirpOld, h.sirpOrqa), 0, 1), sir = Math.max(boy, chek(h.yon, 0, 1)), kuch = Math.pow(sir, 0.7) * chek(Math.max(son.v, boy * 4) / B.tezlik, 0, 1);
    qoy(qorQ.shG.gain, bor * B.baland * kuch, 0.06); qoy(qorQ.shF.frequency, B.hz[0] + B.hz[1] * chek(son.v / 15, 0, 1), 0.1);
  }

  // ---------- bir martalik tovushlar ----------
  let shuvN = 0, oxirgiZarba = -9, starter = null;
  // past "gup" yoki jarang: f0 dan f1 ga siljiydigan sinus, tez boshlanib, davom soniyada so'nadi
  function zarb(t, f0, f1, davom, kuch, chiq = qatlam.zarb) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + davom);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuch, t + 0.004); g.gain.exponentialRampToValueAtTime(1e-4, t + davom); g.gain.setValueAtTime(0, t + davom + 0.001);
    o.connect(g).connect(chiq); o.start(t); o.stop(t + davom + 0.02);
  }
  // filtrlangan shovqin bo'lagi: hujum soniyada ko'tarilib, davom soniyada so'nadi; f1 berilsa filtr o'sha tomonga siljiydi
  function shuv(t, tur, hz, q, hujum, davom, kuch, f1 = 0, chiq = qatlam.zarb) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bufer.shovqin; s.loop = true;
    f.type = tur; f.Q.value = tur === 'bandpass' ? q : -3; f.frequency.setValueAtTime(hz, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + davom);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuch, t + hujum); g.gain.exponentialRampToValueAtTime(1e-4, t + davom); g.gain.setValueAtTime(0, t + davom + 0.001);
    s.connect(f).connect(g).connect(chiq); s.start(t, (shuvN++ * 0.37) % 1.9); s.stop(t + davom + 0.02);
  }
  function urildi(m) {
    const t = hozir(); if (t - oxirgiZarba < T.zarba.oraliq) return; oxirgiZarba = t;
    const Z = ZARBA[m && m.nima] || ZARBA.bino, kuch = Math.pow(chek(((m && m.kuch) || 3) / T.zarba.toliqKuch, 0.03, 1), T.zarba.egri), k = kuch * T.zarba.baland, P = T.zarba.pas;
    pas.gain.cancelScheduledValues(t); pas.gain.setTargetAtTime(P.nisbat, t, 0.005); pas.gain.setTargetAtTime(1, t + P.ushla, P.qayt);
    zarb(t, Z.zarb[0], Z.zarb[1], Z.zarb[2], k);
    shuv(t, Z.shovqin[0], Z.shovqin[1], Z.shovqin[2], T.zarba.hujum, Z.shovqin[3], k * Z.shovqin[4]);
    for (const [hz, d, u] of Z.jarang) zarb(t, hz, hz * 0.99, d, k * u);
    if (Z.shitir) shuv(t + 0.03, 'highpass', Z.shitir[0], 0, 0.04, Z.shitir[1], k * Z.shitir[2]);
  }
  // bordyur: old va orqa o'q ketma-ket o'tadi ("duk-duk"), orasi tezlikka bog'liq
  function bordyur(m) {
    const t = hozir(), B = T.bordyur, q = chek((son.v * 3.6 - B.tez[0]) / (B.tez[1] - B.tez[0]), 0, 1), a = chek(((m && m.kuch) || 0.5) / B.toliqKuch, 0, 1), k = aralash(B.baland[0], B.baland[1], q) * aralash(B.kuchPast, 1, a), ora = chek(son.baza / Math.max(son.v, 2), 0.05, 0.3), P = B.pas, X = B.shovqin;
    pas.gain.cancelScheduledValues(t); pas.gain.setTargetAtTime(aralash(P.nisbat[0], P.nisbat[1], q), t, 0.004); pas.gain.setTargetAtTime(1, t + P.ushla, P.qayt);
    for (const [d, u] of [[0, 1], [ora, B.orqasi]]) {
      zarb(t + d, aralash(B.gup[0][0], B.gup[1][0], q), aralash(B.gup[0][1], B.gup[1][1], q), aralash(B.gup[0][2], B.gup[1][2], q), k * u); shuv(t + d, 'lowpass', aralash(X.hz[0], X.hz[1], q), 0, 0.003, aralash(X.davom[0], X.davom[1], q), k * u * aralash(X.ulush[0], X.ulush[1], q));
      if (q > 0.05) for (const [hz, kes, davom, ul] of B.qars) shuv(t + d, 'bandpass', hz, kes, 0.0015, davom, k * u * ul * q);
    }
    if (motor.M.shaqir > 0) shuv(t + 0.01, 'bandpass', 3200, 1.5, 0.005, 0.18, k * motor.M.shaqir * 1.5);
  }
  const pasay = t => { const P = T.zarba.pas; pas.gain.cancelScheduledValues(t); pas.gain.setTargetAtTime(P.nisbat, t, 0.005); pas.gain.setTargetAtTime(1, t + P.ushla, P.qayt); };
  // qaytib g'ildiraklariga tushdi: bitta «gup», osma siqiladi, kuzov bir shaqirlaydi
  function turdi(m) {
    const t = hozir(), A = T.agan.gup, k = A.baland * aralash(A.eng, 1, chek(((m && m.kuch) || 0) / A.toliqKuch, 0, 1)); pasay(t);
    zarb(t, 92, 40, 0.24, k); shuv(t, 'lowpass', 460, 0, 0.005, 0.16, k * 5); shuv(t + 0.012, 'bandpass', 2600, 1.2, 0.004, 0.16, k * (0.35 + motor.M.shaqir * 4));
    // kuzov ichi gumburlaydi, orqa g'ildiragi sal keyin tegadi, yonlab tushgan shina bir «chiyq» etadi (joyida turganda chiyillamaydi)
    zarb(t + 0.05, 118, 74, 0.32, k * A.gumbur); zarb(t + 0.055, 176, 128, 0.2, k * A.gumbur * 0.5); shuv(t + 0.03, 'bandpass', 210, 1.1, 0.02, 0.3, k * A.gumbur * 3);
    const c = A.chiy * k * chek(son.v / 6, 0, 1), o = motor.M.shinaTon; if (c > 0.01) { zarb(t + 0.02, 1240 * o, 930 * o, 0.17, c * 0.5); zarb(t + 0.02, 2050 * o, 1560 * o, 0.12, c * 0.22); shuv(t + 0.015, 'bandpass', 2300 * o, 3, 0.012, 0.14, c * 3, 1500 * o); }
  }
  // yonboshiga yiqildi: tunuka zarbasi, sal keyin yana bir tegadi
  function agandi(m) {
    const t = hozir(), A = T.agan.tunuka, k = A.baland * aralash(A.eng, 1, chek(((m && m.kuch) || 0) / A.toliqKuch, 0, 1)); pasay(t);
    for (const [d, u] of [[0, 1], A.qayta]) {
      zarb(t + d, 80, 36, 0.28, k * u); shuv(t + d, 'bandpass', 950, 0.7, 0.004, 0.2, k * u * 4);
      for (const [hz, davom, ulush] of TUNUKA) zarb(t + d, hz * (d ? 1.06 : 1), hz * 0.985, davom, k * u * ulush);
    }
  }
  // yonboshida sirpanib to'xtadi: kuzov bir taqillab o'tiradi, keyin bo'shagan bir narsa tushadi
  function toxtadi() {
    const t = hozir(), A = T.agan.toxtadi, k = A.baland, w = t + A.qayta[0], q = k * A.qayta[1];
    zarb(t, 96, 46, 0.2, k); shuv(t, 'bandpass', 1350, 0.9, 0.002, 0.05, k * 4); for (const [hz, davom, ulush] of TUNUKA) zarb(t, hz * 1.12, hz * 1.1, davom * 0.7, k * ulush * 0.7);
    zarb(w, 1980, 1965, 0.13, q * 0.7); zarb(w, 3140, 3120, 0.08, q * 0.45); shuv(w, 'bandpass', 2600, 1, 0.002, 0.025, q * 3);
  }
  function ochdi() {
    const t = hozir(), O = T.ochish;
    for (const d of [0, O.oraliq]) { zarb(t + d, 75, 42, 0.11, O.baland * (d ? 0.75 : 1)); shuv(t + d, 'lowpass', 300, 0, 0.004, 0.06, O.baland * 0.5); }
  }
  function uzatma() { const t = hozir(), k = T.uzatma.baland; shuv(t, 'bandpass', 2300, 2, 0.002, 0.03, k); zarb(t, 190, 120, 0.035, k * 0.8); }
  function starterToxta() {
    if (!starter) return;
    const t = hozir(), s = starter; starter = null;
    if (s.chiq.gain.cancelAndHoldAtTime) s.chiq.gain.cancelAndHoldAtTime(t); else s.chiq.gain.cancelScheduledValues(t);
    s.chiq.gain.setTargetAtTime(0, t, 0.025);
    for (const m of s.manbalar) { try { m.stop(t + 0.3); } catch (x) { /* allaqachon to'xtagan */ } }
  }
  // starter: g'irillash (elektr motor) va motorni aylantirishdagi bir tekis zarblar; «tugadi» kelguncha davom etadi
  function starterBoshla() {
    starterToxta();
    const t = hozir(), [hz, zarbHz] = motor.M.starter, S = T.starter, chiq = ctx.createGain();
    chiq.gain.setValueAtTime(0, t); chiq.gain.linearRampToValueAtTime(S.baland, t + 0.03); chiq.gain.setTargetAtTime(0, t + S.engKop, 0.03);
    chiq.connect(qatlam.zarb);
    const o = ctx.createOscillator(), lfo = ctx.createOscillator(), bp = ctx.createBiquadFilter(), am = ctx.createGain(), lg = ctx.createGain(), lf = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(hz * 0.7, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.22);
    lfo.frequency.value = zarbHz; bp.type = 'bandpass'; bp.frequency.value = hz * 2.6; bp.Q.value = 1.3;
    am.gain.value = 0.62; lg.gain.value = 0.38; lf.gain.value = hz * 0.06;
    lfo.connect(lg).connect(am.gain); lfo.connect(lf).connect(o.frequency);      // har siqishda g'irillash sal pasayadi
    o.connect(bp).connect(am).connect(chiq);
    const sh = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), am2 = ctx.createGain(), lg2 = ctx.createGain();
    sh.buffer = bufer.shovqin; sh.loop = true; lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = -3; am2.gain.value = 0.9; lg2.gain.value = -0.9;
    lfo.connect(lg2).connect(am2.gain); sh.connect(lp).connect(am2).connect(chiq);
    for (const m of [o, lfo, sh]) { m.start(t); m.stop(t + S.engKop + 0.4); }
    starter = { chiq, manbalar: [o, lfo, sh] };
  }
  function signal(k) {
    const [f1, f2, davom] = (MOTORLAR[k] || motor.M).signal, t = hozir(), b = T.signal.baland, chiq = ctx.createGain(), bp = ctx.createBiquadFilter();
    chiq.gain.setValueAtTime(0, t); chiq.gain.linearRampToValueAtTime(b, t + 0.008); chiq.gain.setValueAtTime(b, t + davom); chiq.gain.linearRampToValueAtTime(0, t + davom + 0.03);
    bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.8; bp.connect(chiq).connect(qatlam.zarb);
    for (const hz of [f1, f2]) { if (!hz) continue; const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = hz; o.connect(bp); o.start(t); o.stop(t + davom + 0.05); }
  }
  // darvoza: qo'ng'iroqcha (asosiy ohang va tez so'nadigan yuqori ohang)
  function darvoza() { const t = hozir(), D = T.darvoza; zarb(t, D.hz, D.hz, D.davom, D.baland); zarb(t, D.hz * 2.76, D.hz * 2.76, D.davom * 0.4, D.baland * 0.3); }
  // suv: sachrash ("shaa"), hovuzda pufakchalar, ariqdan chiqqach tomchilar
  function qatorTovush(t, davom, urug, hzDan, hzGacha, kotarilish, uzunlik, kuch, oraDan, oraGacha) {
    const r = tasodif(urug);
    for (let u = t; u < t + davom; u += oraDan + r() * (oraGacha - oraDan)) { const hz = hzDan + r() * (hzGacha - hzDan); zarb(u, hz, hz * kotarilish, uzunlik, kuch * (0.5 + 0.5 * r())); }
  }
  function suv(m) {
    if (!m) return;
    const t = hozir(), S = T.suv, tez = chek(son.v / 20, 0.25, 1);
    if (m.holat === 'kirdi') {
      if (m.tur === 'hovuz') {
        shuv(t, 'bandpass', 900, 0.6, 0.012, 0.9, S.baland, 320); shuv(t, 'highpass', 3500, 0, 0.02, 0.6, S.baland * 0.35); zarb(t, 120, 50, 0.25, S.baland * 0.8);
        qatorTovush(t + 0.25, 2, 31, 260, 680, 1.6, 0.06, S.baland * 0.25, 0.06, 0.2);      // pufakchalar
        suvda = 0;
      } else {
        shuv(t, 'bandpass', 1800, 0.7, 0.008, 0.55, S.baland * tez, 700); shuv(t, 'highpass', 4200, 0, 0.015, 0.8, S.baland * tez * 0.4);
        suvda = 1;
      }
    } else {
      if (suvda) qatorTovush(t + 0.1, 1.5, 47, 1300, 2600, 1.15, 0.025, S.tomchi, 0.08, 0.3);   // tomchilar
      suvda = 0;
    }
  }

  return {
    son, qatlamlar: qatlam, siqish: siq, chiqish: shift,
    get ovoz() { return motor.M; },
    yangila(h) {
      son.v = h.v || 0; if (h.baza) son.baza = h.baza;
      motor.yangila(h); shina.yangila(h, motor.M);
      son.ogish = h.ogish || 0;
      const Y = T.yol, W = Y.gildirak, S = Y.shamol, u = chek(son.v / (h.engTez || Y.engTez), 0, 1.1), kir = chek(son.v / Y.boshi, 0, 1), yu = yuzaYangila(h, kir), qum = yu ? yu[0] : h.yolda === false && !(h.qor > 0) ? Y.tuproq : 1, g = h.yotgan ? 0 : (h.tegib ?? 1) * W.baland * kir * Math.pow(u, W.egri) * qum * (h.qor > 0 ? T.qor.guvillash : 1);
      qoy(yolG.gain, g, 0.1); qoy(yolPuls.gain, g * W.puls, 0.1); qoy(yolOsc.frequency, Math.max(0.2, son.v / W.aylana), 0.1); qoy(yolF.frequency, (W.hz[0] + W.hz[1] * u) * (yu ? yu[1] : 1 / qum), 0.1);
      qoy(shamG.gain, S.baland * kir * Math.pow(u, S.egri), 0.15); qoy(shamF.frequency, S.hz[0] + S.hz[1] * u, 0.15);
      qorYangila(h);
      ishqalYangila(h); xavfYangila(h);
      qoy(suvG.gain, suvda * T.suv.baland * T.suv.oqim * chek(son.v / 15, 0, 1), 0.08);
    },
    hodisa(nom, m) {
      if (nom === 'urildi') urildi(m);
      else if (nom === 'bordyur') bordyur(m);
      else if (nom === 'uzatma') uzatma();
      else if (nom === 'ochdi') { starterToxta(); if (!(son.ogish > 0.5)) ochdi(); }      // ag'anayotganda o'chsa: «tuq-tuq» emas, tunuka zarbasi eshitiladi
      else if (nom === 'turdi') turdi(m);
      else if (nom === 'agandi') agandi(m);
      else if (nom === 'starter') { if (m && m.holat === 'boshlandi') starterBoshla(); else starterToxta(); }
      else if (nom === 'otOldi') { starterToxta(); otVaqt = hozir(); }
      else if (nom === 'suv') suv(m);
      else if (nom === 'tanlandi') signal(m && m.kalit);
      else if (nom === 'darvoza') darvoza();
      else if (nom === 'qaytdi') suvda = 0;
      else if (nom === 'soqov') this.soqov(!!m);
      else if (nom === 'sinovAlmash') this.motorAlmash(m);                                                                   // faqat o'lchov: mashina almashdi
      else if (nom === 'sinovKes') { asosiy.gain.cancelScheduledValues(hozir()); asosiy.gain.setValueAtTime(0, hozir()); }   // faqat o'lchov: ataylab "chirs"
    },
    motorAlmash(k) { const eski = motor; motor = motorQur(MOTORLAR[k] || MOTORLAR[ODATIY]); eski.toxta(); },
    soqov(v, darhol = false) { if (darhol) asosiy.gain.value = v ? 0 : T.umumiy; else asosiy.gain.setTargetAtTime(v ? 0 : T.umumiy, hozir(), T.soqovVaqt / 3); },
    qatlam(nom, k) { if (qatlam[nom]) qatlam[nom].gain.value = k; },
    siqishsiz() { siq.threshold.value = 0; siq.knee.value = 0; siq.ratio.value = 1; },      // faqat o'lchov: qatlamlarning o'zaro nisbati (cheklovchi yakka qatlamni boshqacha bosadi)
  };
}

// ---------- o'yinga ulash ----------
let jonli = null;      // ula() dan keyin: o'yindagi tovush holati (sinov va tekshiruv uchun: holat(), soqov(), yoq())
export function holat() { return jonli ? jonli.holat() : { ulangan: false }; }

export async function ula(oyin) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || !oyin || !oyin.mashina) return null;
  const manzil = new URLSearchParams(location.search), sinovNusxa = manzil.has('yangi') || manzil.has('sinov');
  let ctx = null, graf = null, soqov = sinovNusxa && manzil.get('ovoz') !== '1', oxirgiHolat = null, vUzatma = 0;
  const oldinda = () => !document.hidden && document.hasFocus();
  const kalitTop = () => { const S = oyin.sozlama || {}, M = S.MASHINALAR || {}; for (const k in M) if (M[k] === S.MASHINA) return k; return null; };
  let kalit = kalitTop();

  // Mashina holatini tovush uchun bir xil shaklga keltiradi. A ning maydonlari bo'lmasa: o'rinbosar hisob.
  const xavfNat = {}, yuza = yuzaQur(oyin);
  let uO = 0, uQ = 0, bO = 0, bQ = 0;      // silliqlangan: gaz yoki tormoz egallagan tutish ulushi; bo'ylama sirpanish (1 = cho'qqi)
  function holatOqi(dt = 1 / 60) {
    const h = oyin.mashina.h, S = (oyin.sozlama && oyin.sozlama.MASHINA) || {}, O = TOVUSH.orinbosar, v = Math.abs(h.vf || 0);
    const r = { ayl: 0, nisbat: 0, gaz: 0, ulangan: 1, yoniq: true, sirpOld: 0, sirpOrqa: 0, yon: 0, v: h.tezlik || 0, yolda: h.yolda !== false, baza: S.baza || 2.5, orinbosar: false, engTez: S.engTez || 0, ogish: Math.abs(h.ogish || 0), yotgan: !!h.agdarilgan, kotarilgan: false, qor: oyin.qor ? oyin.qor.kuch : 0 };
    r.kotarilgan = !r.yotgan && r.ogish > 0.035;      // ikki g'ildirakda
    xavf(oyin.mashina, xavfNat); r.xavf = xavfNat.daraja; r.tegib = xavfNat.yerda;      // ag'anish xavfi (0..1) va tashqi shinalar yerni qancha ushlayapti
    if (typeof h.aylanish === 'number') {
      r.ayl = h.aylanish;
      r.nisbat = typeof h.aylanishNisbat === 'number' ? h.aylanishNisbat : chek((h.aylanish - O.salt) / (O.yuqori - O.salt), 0, 1);
      r.gaz = typeof h.gazPedal === 'number' ? h.gazPedal : (h.gaz || 0);
      r.ulangan = typeof h.stsepleniye === 'number' ? h.stsepleniye : 1;
      r.yoniq = !h.ochgan;
      if (h.sirpanish) { r.sirpOld = h.sirpanish.old || 0; r.sirpOrqa = h.sirpanish.orqa || 0; }
      r.yon = h.yonSirpanish || 0;
      // fizika 4: har o'qning yonga va bo'ylama sirpanishi (1 = cho'qqi, formulasi mashina.js dagi yonKuch niki), gaz va tormoz egallagan tutish ulushi, o'q yuki
      const ich = oyin.mashina.ichki, mt = ich && ich.mt, Y = ich && ich.Y, k = 1 - Math.exp(-Math.min(dt, 0.1) / 0.06), orqaTortadi = S.yuritma === 'orqa';
      if (h.sirp) { r.yonOld = Math.abs(h.sirp.old) || 0; r.yonOrqa = Math.abs(h.sirp.orqa) || 0; }
      if (mt && S.gildirak) {
        const FZ = oyin.sozlama.FIZIKA || {}, eng = Math.max(v, FZ.pastTez || 3) * (FZ.choqqiBoy || 0.12), k2 = 1 - Math.exp(-Math.min(dt, 0.1) / 0.035);
        r.boyOld = Math.abs(orqaTortadi ? mt.we : mt.wt) * S.gildirak - v; r.boyOrqa = Math.abs(orqaTortadi ? mt.wt : mt.we) * S.gildirak - v;
        bO += (Math.max(0, Math.abs(r.boyOld) / eng - 0.5) - bO) * k2; bQ += (Math.max(0, Math.abs(r.boyOrqa) / eng - 0.5) - bQ) * k2; r.boyNOld = bO; r.boyNOrqa = bQ;
      }
      if (Y && S.tutishBoy && Y.Nold > 0 && Y.Norqa > 0) {
        const mu = S.tutishBoy * (h.yolda === false ? 0.6 : 1);
        uO += (chek(Math.abs(Y.FxO || 0) / (mu * (Y.kold || 1) * Y.Nold), 0, 1) - uO) * k; uQ += (chek(Math.abs(Y.FxQ || 0) / (mu * (Y.korqa || 1) * Y.Norqa), 0, 1) - uQ) * k;
        r.ushOld = uO; r.ushOrqa = uQ;
      }
      if (h.yuk) { r.yukOld = (h.yuk[0] + h.yuk[1]) / 2; r.yukOrqa = (h.yuk[2] + h.yuk[3]) / 2; }
      if (yuza) yuza.yoz(r);
    } else {
      // o'rinbosar: besh uzatmali xayoliy quti; aylanish shu uzatmadagi tezlik ulushidan
      const eng = S.engTez || 44, U = O.uzatma;
      while (vUzatma < U.length - 1 && v > U[vUzatma] * eng * 0.93) vUzatma++;
      while (vUzatma > 0 && v < U[vUzatma - 1] * eng * 0.6) vUzatma--;
      r.nisbat = chek(v / (U[vUzatma] * eng), 0, 1);
      if (v < 1.5) r.nisbat = Math.max(r.nisbat, 0.5 * (h.gaz || 0) * (1 - v / 1.5));     // joyida gaz: motor ko'tariladi
      r.ayl = aralash(O.salt, O.yuqori, r.nisbat);
      r.gaz = h.gaz || 0;
      r.yon = chek((Math.abs(h.vl || 0) - O.yonBosh) / (O.yonToliq - O.yonBosh), 0, 1);
      r.orinbosar = true;
    }
    return r;
  }

  // Oyna oldinda bo'lmasa tovush to'xtab turadi (ovoz chiqmaydi, hisob ham yo'q), qaytilganda davom etadi.
  function moslash() {
    if (!ctx) return;
    if (oldinda()) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } else if (ctx.state === 'running') ctx.suspend().catch(() => {});
  }

  // Tovushni yoqish: faqat foydalanuvchi biror tugmani chindan bosgandan keyin (brauzer qoidasi).
  function yoq(majbur = false) {
    if (!ctx) {
      if (!majbur && navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;
      ctx = new AC({ latencyHint: 'interactive' });
      graf = grafQur(ctx, kalit);
      if (soqov) graf.soqov(true, true);
    }
    moslash();
    return true;
  }
  for (const nom of ['keydown', 'pointerdown', 'touchstart']) window.addEventListener(nom, () => yoq(), true);
  window.addEventListener('keydown', e => {
    if (e.code !== T_SOQOV || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    soqov = !soqov; if (graf) graf.soqov(soqov);
  });
  document.addEventListener('visibilitychange', moslash);
  for (const nom of ['blur', 'focus']) window.addEventListener(nom, () => setTimeout(moslash, 0));

  const H = oyin.hodisa;
  if (H && H.on) {
    for (const nom of ['urildi', 'bordyur', 'uzatma', 'ochdi', 'starter', 'otOldi', 'qaytdi', 'suv', 'tanlandi', 'darvoza', 'turdi', 'agandi']) {
      H.on(nom, m => { if (graf && ctx.state === 'running') graf.hodisa(nom, m); });      // tovush to'xtab turganda bir martalik tovush yig'ilib qolmaydi
    }
    H.on('mashina', m => { if (m && m.kalit && m.kalit !== kalit) { kalit = m.kalit; if (graf) graf.motorAlmash(kalit); } });
  }

  jonli = {
    zanjir: () => graf ? { ctx, siqish: graf.siqish, chiqish: graf.chiqish, soqov } : null,      // radio.js shu yerga ulanadi
    holat: () => ({ ulangan: true, nusxa: NUSXA, yoqilgan: !!ctx, ctx: ctx ? ctx.state : null, namuna: ctx ? ctx.sampleRate : null, soqov, kalit, ovoz: MOTORLAR[kalit] ? kalit : ODATIY, tugun: graf ? graf.son.tugun : 0, oxirgi: oxirgiHolat }),
    soqov(v) { soqov = !!v; if (graf) graf.soqov(soqov); return soqov; },
    yoq,
    // faqat sinov: grafni holat bilan bir marta yangilaydi (tovush to'xtab turgan bo'lsa ham) va o'qilgan holatni qaytaradi
    yangila() { oxirgiHolat = holatOqi(); if (graf) graf.yangila(oxirgiHolat); return oxirgiHolat; },
    holatOqi,
  };
  oyin.tovush = { TOVUSH, MOTORLAR, holat, sinov, olcha, narx, ...jonli };

  return {
    kadr(dt) {
      if (!graf || ctx.state !== 'running') return;
      oxirgiHolat = holatOqi(dt || 1 / 60);
      graf.yangila(oxirgiHolat);
    },
    ...(yuza ? { qadam: dt => yuza.qadam(dt) } : {}),      // faqat relyefli sahifada: g'ildirak yurgan notekislik har fizika qadamida o'qiladi
  };
}

// ---------- o'lchov: o'yindagi grafning o'zi OfflineAudioContext da (ovoz chiqmaydi) ----------
// holat(t): t soniyadagi mashina holati { ayl, nisbat, gaz, ulangan, yoniq, sirpOld, sirpOrqa, yon, v, yolda }; sekundiga 60 marta so'raladi.
// hodisalar: [[soniya, nom, malumot], ...]; qatlam: { motor, shina, yol, zarb } ko'paytiruvchilari (0: o'chirilgan).
export async function olcha({ kalit = ODATIY, soniya = 2, holat: holatFn, hodisalar = [], qatlam = null, siqishsiz = false }) {
  const sr = 48000, oc = new OfflineAudioContext(1, Math.ceil(sr * soniya), sr), g = grafQur(oc, kalit), qadam = 1 / 60;
  if (siqishsiz) g.siqishsiz();
  if (qatlam) for (const k in qatlam) g.qatlam(k, qatlam[k]);
  const hod = hodisalar.slice().sort((a, b) => a[0] - b[0]);
  let hi = 0;
  const bir = t => { while (hi < hod.length && hod[hi][0] <= t + 1e-6) { g.hodisa(hod[hi][1], hod[hi][2]); hi++; } g.yangila(holatFn(t)); };
  for (let i = 1; i * qadam < soniya - 0.01; i++) oc.suspend(i * qadam).then(() => { bir(i * qadam); oc.resume(); });
  bir(0);
  const buf = await oc.startRendering();
  return { d: buf.getChannelData(0), sr, tugun: g.son.tugun };
}

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), yarim = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < yarim; k++) {
        const a = i + k, b = a + yarim, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
// Spektr (Hann oynasi): m[i] = i × sr / N chastotadagi sinus amplitudasi
export function spektr(d, bosh, N) {
  const re = new Float64Array(N), im = new Float64Array(N); let ws = 0;
  for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)); re[i] = (d[bosh + i] || 0) * w; ws += w; }
  fft(re, im);
  const m = new Float64Array(N / 2);
  for (let i = 0; i < N / 2; i++) m[i] = Math.hypot(re[i], im[i]) * 2 / ws;
  return m;
}
// f0. oralig'idagi eng baland cho'qqi: chastotasi (qo'shni nuqtalar bo'yicha aniqlashtirilgan) va amplitudasi
export function choqqi(m, sr, N, f0, f1) {
  const a = Math.max(1, Math.floor(f0 * N / sr)), b = Math.min(m.length - 2, Math.ceil(f1 * N / sr)); let k = a;
  for (let i = a; i <= b; i++) if (m[i] > m[k]) k = i;
  const l = Math.log(m[k - 1] + 1e-12), c = Math.log(m[k] + 1e-12), r = Math.log(m[k + 1] + 1e-12), den = l - 2 * c + r;
  return { hz: (k + (den < 0 ? chek(0.5 * (l - r) / den, -0.5, 0.5) : 0)) * sr / N, daraja: m[k] };
}
const markaz = (m, sr, N) => { let s = 0, w = 0; for (let i = Math.ceil(20 * N / sr); i < Math.min(m.length, 12000 * N / sr); i++) { s += m[i] * i; w += m[i]; } return w > 0 ? s / w * sr / N : 0; };
const rms = (d, a, b) => { let s = 0; for (let i = a; i < b; i++) s += d[i] * d[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const engKatta = (d, a, b) => { let m = 0; for (let i = a; i < b; i++) { const v = Math.abs(d[i]); if (v > m) m = v; } return m; };
const sakrash = (d, a, b) => { let m = 0; for (let i = Math.max(1, a); i < b; i++) { const v = Math.abs(d[i] - d[i - 1]); if (v > m) m = v; } return m; };
// Balandlik, LUFS: ITU-R BS.1770 K-vazn (48 kHz koeffitsiyentlari), darvozasiz; bir kanalli signal ikkala karnayda bir xil deb olinadi.
function lufs(d, a, b) {
  const b0 = 1.53512485958697, b1 = -2.69169618940638, b2 = 1.19839281085285, a1 = -1.69065929318241, a2 = 0.73248077421585, c1 = -1.99004745483398, c2 = 0.99007225036621;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, v1 = 0, v2 = 0, s = 0;
  for (let i = Math.max(0, a - 4800); i < b; i++) {
    const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y;
    const v = y - 2 * u1 + u2 - c1 * v1 - c2 * v2; u2 = u1; u1 = y; v2 = v1; v1 = v;
    if (i >= a) s += v * v;
  }
  const ms = s / Math.max(1, b - a);
  return ms > 0 ? -0.691 + 10 * Math.log10(2 * ms) : -Infinity;
}

// Bir kadrdagi JS narxi: holat o'zgarib turganda yangila() ning o'rtacha vaqti (mikrosekund). Tovushning o'zi alohida oqimda hisoblanadi.
export function narx(n = 3000) {
  const oc = new OfflineAudioContext(1, 4800, 48000), g = grafQur(oc, 'damas'), t0 = performance.now();
  for (let i = 0; i < n; i++) { const u = (i % 100) / 100; g.yangila({ ayl: 900 + 5000 * u, nisbat: u, gaz: u, ulangan: 1, yoniq: true, sirpOld: 0, sirpOrqa: u, yon: u, v: 40 * u, yolda: true }); }
  return { mks: +((performance.now() - t0) / n * 1000).toFixed(2), chaqiriq: n, tugun: g.son.tugun };
}

// To'liq o'lchov: natijasini __oyin.saqla saqlaydi. Ovoz chiqmaydi, 5-20 soniya ishlaydi.
export async function sinov() {
  const sr = 48000, N = 32768, yax = (x, n = 2) => Number.isFinite(x) ? +x.toFixed(n) : null, k = s => Math.round(s * sr);
  const asos = { ayl: 3000, nisbat: 0.42, gaz: 0, ulangan: 1, yoniq: true, sirpOld: 0, sirpOrqa: 0, yon: 0, v: 0, yolda: true };
  const H = o => Object.assign({}, asos, o), nis = a => chek((a - 800) / 5200, 0, 1);
  const olch = (d, a, b) => ({ rmsDb: yax(dB(rms(d, a, b))), choqqiDb: yax(dB(engKatta(d, a, b))), lufs: yax(lufs(d, a, b)) });
  const faqatMotor = { shina: 0, yol: 0 }, kalitlar = Object.keys(MOTORLAR), boshi = performance.now();
  const natija = {
    nima: 'Tovush o\'lchovi: o\'yindagi graf OfflineAudioContext da (ovoz chiqarilmagan, hech kim eshitmagan)', nusxa: NUSXA, vaqt: new Date().toISOString(),
    sharoit: { namuna: sr, yangilash: 'sekundiga 60 marta (o\'yindagi kadr kabi)', spektrOynasi: N, brauzer: navigator.userAgent, sozlama: JSON.parse(JSON.stringify({ TOVUSH, MOTORLAR })) },
    tarif: {
      chastota: 'har aylanishda 1 s ushlab turiladi (to\'liq gaz, faqat motor qatlami); oxirgi 0,68 s ning spektri. kutilganHz = aylanish / 60 × silindr / 2; olchanganHz: kutilganning ±12 % ichidagi cho\'qqi; engKuchliHz: 12-4000 Hz dagi eng baland cho\'qqi',
      gaz3000: '3000 ayl/daq, faqat motor: 1,5 s to\'liq gaz, keyin 1,5 s gazsiz; har birining oxirgi 0,95 s',
      shina: 'faqat shina qatlami, old o\'q; sirpanish cho\'qqiga nisbatan (1 = cho\'qqi), har qiymati 1 s, oxirgi 0,55 s. To\'liq o\'lchov: sinov/o058-tovush.js',
      daraja: 'hamma qatlam. engBaland: 6000 ayl/daq, to\'liq gaz, to\'liq sirpanish, 40 m/s, uch zarba (25 m/s). oddiy: 3000, yarim gaz, 15 m/s. salt: 850, gazsiz, joyida',
      ustunlik: '5500 ayl/daq, to\'liq gaz, tortuvchi g\'ildirak to\'liq sirpanadi (sirpOrqa = 1), 2 m/s: motor va shina qatlami alohida, cheklovchi o\'chirilgan (aralashmadagi nisbat shu). farq = shina - motor',
      tenglik: 'faqat motor qatlami, 900, 2000, 3500, 5000 ayl/daq, har biri to\'liq gazda va gazsiz (0,57 s dan): sakkizta LUFS ning o\'rtachasi',
      chirs: 'sakrash = qo\'shni ikki namuna farqining eng kattasi. nisbat = ulanish lahzasidagi (1 ms oldin .. 12 ms keyin) / shu tovushning o\'z atrofidagi. 2 dan kichik: ulanishda alohida "chirs" yo\'q. nazorat qatori ataylab buzilgan: o\'lchagich ishlashini ko\'rsatadi',
    },
    mashinalar: {}, daraja: {}, chirs: [],
  };
  for (const kalit of kalitlar) {
    const M = MOTORLAR[kalit], pog = [800, 1500, 2500, 3500, 4500, 6000];
    const r = await olcha({ kalit, soniya: pog.length, holat: t => { const a = pog[Math.min(pog.length - 1, Math.floor(t))]; return H({ ayl: a, nisbat: nis(a), gaz: 1, v: 10 }); }, qatlam: faqatMotor });
    const chastota = pog.map((a, i) => {
      const m = spektr(r.d, k(i + 0.3), N), kut = a / 60 * M.silindr / 2, p = choqqi(m, sr, N, kut * 0.88, kut * 1.12), eng = choqqi(m, sr, N, 12, 4000);
      return { aylanish: a, kutilganHz: yax(kut), olchanganHz: yax(p.hz), farqFoiz: yax((p.hz / kut - 1) * 100), darajaDb: yax(dB(p.daraja)), engKuchliHz: yax(eng.hz), engKuchliDb: yax(dB(eng.daraja)), engKuchliNisbat: yax(eng.hz / kut, 3), markazHz: yax(markaz(m, sr, N), 0), ...olch(r.d, k(i + 0.3), k(i + 0.98)) };
    });
    const g = await olcha({ kalit, soniya: 4.5, holat: t => t < 1.5 ? H({ gaz: 1, v: 15 }) : t < 3 ? H({ gaz: 0, v: 15 }) : H({ ayl: 850, nisbat: nis(850), gaz: 0, v: 0 }), qatlam: faqatMotor });
    const bolak = i => { const a = k(i * 1.5 + 0.5), m = spektr(g.d, a, N); return { ...olch(g.d, a, k(i * 1.5 + 1.45)), markazHz: yax(markaz(m, sr, N), 0) }; };
    const bos = bolak(0), qoyil = bolak(1);
    natija.mashinalar[kalit] = { silindr: M.silindr, chastota, gaz3000: { bosilgan: bos, qoyilgan: qoyil, farqDb: yax(bos.rmsDb - qoyil.rmsDb), farqLufs: yax(bos.lufs - qoyil.lufs) }, salt850: bolak(2) };
    const e = await olcha({ kalit, soniya: 3, holat: () => H({ ayl: 6000, nisbat: 1, gaz: 1, yon: 1, sirpOrqa: 1, v: 40 }), hodisalar: [[1, 'urildi', { kuch: 25, nima: 'bino' }], [1.6, 'bordyur', { kuch: 1 }], [2.1, 'urildi', { kuch: 25, nima: 'ustun' }]] });
    const o = await olcha({ kalit, soniya: 4, holat: t => t < 2 ? H({ gaz: 0.5, v: 15 }) : H({ ayl: 850, nisbat: nis(850), gaz: 0, v: 0 }) });
    natija.daraja[kalit] = { engBaland: olch(e.d, 0, e.d.length), oddiy: olch(o.d, k(0.5), k(2)), salt: olch(o.d, k(2.6), k(4)) };
  }
  // shina: sirpanish 0 da jim, chegaradan keyin sirpanishga qarab balandlashadi
  {
    const sirp = [0, 0.4, 0.65, 0.8, 1, 1.5, 2.5], faqatShina = { motor: 0, yol: 0, zarb: 0 };
    const y = await olcha({ soniya: sirp.length, holat: t => H({ yonOld: sirp[Math.min(sirp.length - 1, Math.floor(t))], yonOrqa: 0, v: 15, gaz: 0.5 }), qatlam: faqatShina });
    const b = await olcha({ soniya: 2, holat: t => H({ sirpOrqa: t < 1 ? 0 : 1, v: 0, gaz: 1 }), qatlam: faqatShina });
    const bir = (d, i, s) => { const m = spektr(d, k(i + 0.3), N); return { sirpanish: s, rms: yax(rms(d, k(i + 0.4), k(i + 0.95)), 6), ...olch(d, k(i + 0.4), k(i + 0.95)), choqqiHz: s > TOVUSH.shina.gijir.boshi ? yax(choqqi(m, sr, N, 200, 6000).hz, 0) : null }; };
    natija.shina = { boshi: TOVUSH.shina.gijir.boshi, yon: sirp.map((s, i) => bir(y.d, i, s)), joyida: [bir(b.d, 0, 0), bir(b.d, 1, 1)] };
  }
  // chiyillash motor ustidan eshitiladimi (bir xil holat, har qatlam alohida, cheklovchisiz) va to'rt mashinaning balandligi tengmi
  natija.ustunlik = {}; natija.tenglik = {};
  for (const kalit of kalitlar) {
    const hol = () => H({ ayl: 5500, nisbat: nis(5500), gaz: 1, sirpOrqa: 1, v: 2 }), p2 = [900, 2000, 3500, 5000];
    const bir = async qatlam => olch((await olcha({ kalit, soniya: 1.5, holat: hol, qatlam, siqishsiz: true })).d, k(0.5), k(1.45));
    const m = await bir({ shina: 0, yol: 0, zarb: 0 }), s = await bir({ motor: 0, yol: 0, zarb: 0 });
    natija.ustunlik[kalit] = { motor: m, shina: s, farqDb: yax(s.rmsDb - m.rmsDb), farqLufs: yax(s.lufs - m.lufs) };
    const t = await olcha({ kalit, soniya: p2.length * 2, qatlam: { shina: 0, yol: 0, zarb: 0 }, holat: x => { const a = p2[Math.floor(x / 2) % p2.length]; return H({ ayl: a, nisbat: nis(a), gaz: x % 2 < 1 ? 1 : 0 }); } });
    const bolaklar = p2.flatMap((a, i) => [0, 1].map(q => ({ aylanish: a, gaz: 1 - q, lufs: yax(lufs(t.d, k(i * 2 + q + 0.4), k(i * 2 + q + 0.97))) })));
    natija.tenglik[kalit] = { ortachaLufs: yax(bolaklar.reduce((q, b) => q + b.lufs, 0) / bolaklar.length), gazda: yax(bolaklar.filter(b => b.gaz).reduce((q, b) => q + b.lufs, 0) / p2.length), gazsiz: yax(bolaklar.filter(b => !b.gaz).reduce((q, b) => q + b.lufs, 0) / p2.length), bolaklar };
  }
  // keskin sakrash ("chirs") yo'qligi
  const chirs = async (nom, soniya, holatFn, hodisalar, lahzalar, atrof, qatlam = { yol: 0, shina: 0 }) => {
    const r = await olcha({ soniya, holat: holatFn, hodisalar, qatlam }), s0 = Math.max(...atrof.map(([a, b]) => sakrash(r.d, k(a), k(b)))), s1 = Math.max(...lahzalar.map(t => sakrash(r.d, k(t - 0.001), k(t + 0.012))));
    natija.chirs.push({ nom, atrofSakrash: yax(s0, 5), lahzaSakrash: yax(s1, 5), nisbat: yax(s1 / s0), lahzalar, atrof, choqqiDb: yax(dB(Math.max(...lahzalar.map(t => engKatta(r.d, k(t - 0.001), k(t + 0.1)))))) });
  };
  const almash = t => t < 1 ? H({ ayl: 5600, nisbat: nis(5600), gaz: 1, v: 14 }) : H({ ayl: 3300, nisbat: nis(3300), gaz: t < 1.12 ? 0 : 1, v: 14 });
  await chirs('uzatma almashdi: 5600 dan 3300 ga, gaz 0,12 s uzildi (richag tiqisiz)', 2, almash, [], [1, 1.133], [[0.4, 0.95], [1.03, 1.12], [1.3, 1.9]]);
  await chirs('uzatma almashdi (richag tiqi bilan)', 2, almash, [[1, 'uzatma', { dan: 1, ga: 2 }]], [1, 1.133], [[0.4, 0.95], [1.03, 1.12], [1.3, 1.9]]);
  await chirs('starter boshlandi va to\'xtadi, motor o\'t oldi', 2.6, t => t < 1 ? H({ yoniq: false, ayl: 0, nisbat: 0 }) : H({ ayl: t < 1.3 ? 1400 : 850, nisbat: nis(t < 1.3 ? 1400 : 850), gaz: t < 1.3 ? 0.4 : 0 }), [[0.3, 'starter', { holat: 'boshlandi' }], [1, 'starter', { holat: 'tugadi' }], [1, 'otOldi']], [0.3, 1], [[0.35, 0.95], [1.05, 1.25]]);
  await chirs('o\'chib qoldi (ikki tuq)', 2, t => t < 1 ? H({ ayl: 850, nisbat: nis(850) }) : H({ yoniq: false, ayl: 0, nisbat: 0 }), [[1, 'ochdi']], [1, 1.15], [[0.4, 0.95], [1.013, 1.14], [1.163, 1.3]]);
  await chirs('M: 1,0 da o\'chirildi, 1,5 da yoqildi', 2.2, () => H({ gaz: 0.6, v: 15 }), [[1, 'soqov', true], [1.5, 'soqov', false]], [1, 1.5], [[0.4, 0.95], [1.6, 2.1]]);
  await chirs('mashina almashdi (nexia1 dan damas ga)', 2, () => H({ gaz: 0.6, v: 15 }), [[1, 'sinovAlmash', 'damas']], [1, 1.3], [[0.4, 0.95], [1.4, 1.9]]);
  await chirs('chiyillash boshlandi va tugadi', 2.4, t => H({ gaz: 1, v: 3, sirpOrqa: t >= 1 && t < 1.6 ? 1 : 0 }), [], [1, 1.6], [[0.4, 0.95], [1.1, 1.55], [1.9, 2.3]], { yol: 0 });
  await chirs('nazorat: ovoz silliqlamasdan uzildi (ataylab)', 2, () => H({ gaz: 0.6, v: 15 }), [[1, 'sinovKes']], [1], [[0.4, 0.95]]);
  // bir martalik tovushlarning o'zi (faqat zarb qatlami): cho'qqi va balandlik
  {
    const hod = [[0.2, 'urildi', { kuch: 3, nima: 'daraxt' }], [1.2, 'urildi', { kuch: 14, nima: 'daraxt' }], [2.2, 'urildi', { kuch: 14, nima: 'taxta' }], [3.2, 'bordyur', { kuch: 0.7 }], [4.2, 'suv', { tur: 'ariq', holat: 'kirdi' }], [5.2, 'suv', { tur: 'ariq', holat: 'chiqdi' }], [7.2, 'suv', { tur: 'hovuz', holat: 'kirdi' }], [10.2, 'tanlandi', { kalit: 'damas' }], [11.2, 'tanlandi', { kalit: 'nexia1' }], [12, 'darvoza', { n: 1, jami: 8 }]];
    const r = await olcha({ soniya: 13, holat: () => H({ yoniq: false, v: 12 }), hodisalar: hod, qatlam: { motor: 0, yol: 0, shina: 0 } });
    natija.birMartalik = hod.map(([t, nom, m], i) => { const oxir = i + 1 < hod.length ? hod[i + 1][0] : 13; return { nom, malumot: m, ...olch(r.d, k(t), k(oxir)), signalHz: nom === 'tanlandi' ? yax(choqqi(spektr(r.d, k(t + 0.01), 4096), sr, 4096, 200, 1200).hz, 0) : undefined }; });
  }
  natija.narx = narx();
  const hammasi = kalitlar.flatMap(q => natija.mashinalar[q].chastota);
  natija.xulosa = {
    chastotaEngKattaFarqFoiz: Math.max(...hammasi.map(c => Math.abs(c.farqFoiz))),
    choqqiEngBalandDb: Math.max(...kalitlar.map(q => natija.daraja[q].engBaland.choqqiDb)), shiftDb: TOVUSH.shiftDb,
    shinaSirpanishsizRms: natija.shina.yon[0].rms, shinaChegaradanPastRms: natija.shina.yon[1].rms,
    gazFarqiDb: Object.fromEntries(kalitlar.map(q => [q, natija.mashinalar[q].gaz3000.farqDb])),
    shinaMotordanDb: Object.fromEntries(kalitlar.map(q => [q, natija.ustunlik[q].farqDb])), shinaMotordanLufs: Object.fromEntries(kalitlar.map(q => [q, natija.ustunlik[q].farqLufs])),
    tenglikLufs: Object.fromEntries(kalitlar.map(q => [q, natija.tenglik[q].ortachaLufs])),
    tenglikFarqLu: yax(Math.max(...kalitlar.map(q => natija.tenglik[q].ortachaLufs)) - Math.min(...kalitlar.map(q => natija.tenglik[q].ortachaLufs))),
    chirsEngKattaNisbat: Math.max(...natija.chirs.filter(c => !c.nom.startsWith('nazorat')).map(c => c.nisbat)),
    hisobSoniya: yax((performance.now() - boshi) / 1000, 1),
  };
  return natija;
}
