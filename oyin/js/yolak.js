// Poyga yo'lagi: city.json dagi yo'l bo'laklaridan yopiq halqa yig'adi, nazorat nuqtalari va avtopilot rejasini beradi.
// dan: bir nechta halqa. Manzilda &yolak=<kalit> (HALQALAR), berilmasa ODATIY_HALQA; &tosiq=0: yo'ldagi to'siqlarsiz. «eski» da hammasi yolak.js dagidek.
import { roadWidth } from '../../samarqand/js/data.js';

export const ODATIY_HALQA = 'eski';      // manzilda &yolak= bo'lmasa shu halqa. Oddiy halqani almashtirish: shu bitta so'z

// Har halqa: tayanch (ular orasidan eng qisqa yo'l topiladi), start, nazorat (start chizig'idan tashqari darvozalar), korsatkich (jigarrang yo'l belgilari) va tosiqlar.
// Yozilmagan maydon sozlama.js dagi YOLAK dan olinadi.
// tosiqlar: uzun to'g'ri ko'chadagi «ilon izi». s: start chizig'idan yo'lak bo'yicha metr; tomon: yo'lning qaysi chetidan boshlanadi; turi: 'konus' (ta'mir) yoki
// 'mashina' (ikkinchi qatorda turgan). To'siqning uchi yo'l o'rtasidan otadi metr narigi tomonda (odatda OTADI; manfiy: o'rtaga shuncha yetmaydi).
// Chapga burilishdan keyingi birinchi to'siq chapda tursin: gazni qo'ymagan mashina o'ng chetga chiqib ketadi, u yerda uni turgan mashina emas, konus kutadi.
// yopiq: halqa buriladigan joyda to'g'riga davom etadigan ko'chaning og'zi. x, y: panjaraning o'rtasi, yon: o'sha ko'chaning ketish yo'nalishi (gradus, sharqdan soat
// miliga teskari), eni: panjaraning uzunligi (m), tomon: strelkalar qayerga ko'rsatadi, orqa: orqasidan qaraganda qayerga (yozilmasa dunyoda o'sha tomonga).
// konus: false bo'lsa oldiga konus qo'yilmaydi (tor joy).
// himoya: yo'l chetidagi panjara qatori, siniq chiziq bo'lib ([x, y] nuqtalar): sig'may qolgan mashina ustun, daraxt yoki uy burchagiga emas, unga uriladi va ishqalanib yo'lda
// qoladi. Qator mashinaning yo'nalishiga yaqin bo'lsin (35 gradusdan kam): tikroq qo'yilganiga tumshuq tiralib qoladi va S bosmasdan chiqib bo'lmaydi.
// Uchi yo'ldan chetroqdan boshlansin: aks holda qatorning uchi o'zi ustun bo'lib qoladi. { agar: [x, y], chiziq }: shu joyda ustun turgan bo'lsagina qo'yiladi.
// faqatTaxta: yopiq ko'chaning panjarasi yo'q, faqat «<<<» taxtasi (oldida himoya qatori bor). belgilar: yakka «<<<» taxta, poyga.js joy topmagan burilishga; devorda: uy devoriga yopishgan, past: shuncha metr pastroq (derazani to'smasin). taxtasiz: shu metrdagi burilishga poyga.js
// taxtacha qo'ymasin (yopiq ko'chaning o'z taxtalari yetadi, orqasidagi strelka esa halqaning boshqa joyida adashtiradi). Hamma ro'yxat bo'sh bo'lsa ham halqa butun.
// Hammasini js/tosiqlar.js chizadi va to'qnashuvga qo'shadi.
// ekranStrelka, yolStrelka: false bo'lsa, ekrandagi burilish strelkasi va asfaltdagi ko'k belgilar chizilmaydi (main.js, poyga.js): burilish yo'lning o'zidan bilinadi.
export const HALQALAR = {
  eski: {},
  // Registon ko'chasidan pastga, Ruhobod bog'i va Go'ri Amir yonidan, Kulolon mahallasi orqali Umarov ko'chasidan Registonga qarab qaytadi
  kulolon: {
    nom: 'Kulolon halqasi', ekranStrelka: false, yolStrelka: false,
    tayanch: [[-455, -312], [-379.7, -452.8], [-438.5, -501.1], [-544, -636.8], [-494.3, -728.7], [-318.5, -649.1], [-330, -460.1], [-213.9, -272.8], [-223, -177.1], [-458.1, -272]],
    start: [-172.5, -169.9],
    nazorat: [[-343.7, -220.5], [-458.3, -308.3], [-372.2, -439], [-498.3, -512.6], [-570.3, -596.4], [-547, -635.2], [-461, -734.2], [-406.4, -724.1], [-391.2, -667], [-311.6, -624.5], [-322, -481.3], [-305, -356.9], [-219.8, -279.7]],      // 180, 361, 537, 690, 844, 896, 1068, 1135, 1194, 1333, 1479, 1626, 1742 m (burilishdan keng chiqqan mashina darvoza ustuniga tegmasin: hammasi burilishdan uzoqroqda)
    korsatkich: [],
    tosiqlar: [
      { s: 53, tomon: 'chap', turi: 'konus' }, { s: 73, tomon: 'ong', turi: 'konus' }, { s: 93, tomon: 'chap', turi: 'konus' },                // Registon ko'chasi
      { s: 385, tomon: 'chap', turi: 'mashina', otadi: -0.6 }, { s: 409, tomon: 'ong', turi: 'konus', otadi: 0.8 }, { s: 429, tomon: 'chap', turi: 'konus', otadi: 0.8 },            // Kulolon ko'chasi, tepada, 320 m dagi chap burilishdan keyin: turgan mashina birinchi (uzoqdan ko'rinadi, yonida 7 m bo'sh), keskin burilish konuslarda
      { s: 1365, tomon: 'chap', turi: 'mashina', otadi: -0.6 }, { s: 1389, tomon: 'ong', turi: 'konus', otadi: 0.8 }, { s: 1409, tomon: 'chap', turi: 'konus', otadi: 0.8 },         // Kulolon ko'chasi, mahallada, 1292 m dagi chap burilishdan keyin
      { s: 1652, tomon: 'chap', turi: 'konus' }, { s: 1672, tomon: 'ong', turi: 'konus' }, { s: 1692, tomon: 'chap', turi: 'konus' },          // Umarov ko'chasi (tor)
    ],
    yopiq: [
      { x: -492.8, y: -287.8, yon: -155, eni: 20.5, tomon: 'chap' },      // 320 m: Registon ko'chasi g'arbga davom etadi
      { x: -352.4, y: -428.2, yon: -46, eni: 11.2, tomon: 'ong', orqa: 'ong' },      // 506 m: Kulolon ko'chasining halqaga kirmagan 23 metri (1523 m da orqasidan ko'rinadi)
      { x: -381, y: -461.2, yon: -99, eni: 7, tomon: 'ong' },             // 546 m
      { x: -592.5, y: -531.8, yon: -166, eni: 7, tomon: 'chap' },         // 768 m: tor ko'cha
      { x: -523.2, y: -723.3, yon: -107, eni: 6.9, tomon: 'chap', konus: false, faqatTaxta: true },      // 998 m: oldini himoya qatori yopgan
      { x: -395.3, y: -632.2, yon: 108, eni: 7, tomon: 'ong' },           // 1218 m
      { x: -314.1, y: -660.7, yon: -31, eni: 5.5, tomon: 'chap' },        // 1292 m
      { x: -348.2, y: -385, yon: 92, eni: 8, tomon: 'ong', konus: false, faqatTaxta: true },      // 1560 m: uylar orasidagi hovli, oldini himoya qatori yopgan
    ],
    belgilar: [
      // yakka taxtalar: urilsa ag'dariladi (poyga.js nikilar qotirilgan, adashgan mashinani to'xtatib qo'yardi; joylari o'shaniki)
      { x: -373.3, y: -453.3, yon: -116, tomon: 'ong' }, { x: -376.9, y: -469, yon: -116, tomon: 'ong' }, { x: -430, y: -501.5, yon: -134, tomon: 'ong' }, { x: -436.4, y: -506.3, yon: -134, tomon: 'ong' }, { x: -441.2, y: -519.3, yon: -134, tomon: 'ong' },      // 546, 622 m
      { x: -596.8, y: -528.8, yon: -164, tomon: 'chap' }, { x: -590.9, y: -538.8, yon: -164, tomon: 'chap' }, { x: -579.7, y: -614.3, yon: -97, tomon: 'chap' }, { x: -572.7, y: -625.3, yon: -97, tomon: 'chap' }, { x: -567.5, y: -628.6, yon: -97, tomon: 'chap' },      // 770, 860 m
      { x: -526.1, y: -716.4, yon: -102, tomon: 'chap' }, { x: -525.4, y: -738.6, yon: -102, tomon: 'chap' }, { x: -410.1, y: -745.3, yon: -14, tomon: 'chap' }, { x: -407, y: -738.8, yon: -14, tomon: 'chap' }, { x: -317.3, y: -664.2, yon: -27, tomon: 'chap' }, { x: -310.8, y: -653.9, yon: -27, tomon: 'chap' },      // 998, 1106, 1292 m
      { x: -354.3, y: -396.4, yon: 97, tomon: 'ong' }, { x: -188.7, y: -232.5, yon: 53, tomon: 'ong' }, { x: -183, y: -227.9, yon: 53, tomon: 'ong' }, { x: -175.8, y: -225.5, yon: 53, tomon: 'ong' },      // 1560, 1796 m
      { x: -143.2, y: -228.2, yon: 18, tomon: 'chap' }, { x: -138.7, y: -223, yon: 18, tomon: 'chap' }, { x: -143.1, y: -156.2, yon: 84, tomon: 'chap' }, { x: -149.2, y: -155.1, yon: 84, tomon: 'chap' },      // 1834, 1888 m
      { x: -515.33, y: -650.27, yon: -68, tomon: 'ong', devorda: true, past: 0.8 }, { x: -516.4, y: -652.98, yon: 24, tomon: 'ong', devorda: true, past: 0.8 },      // 924 m: uy burchagining ikki tomonida
      { x: -503.69, y: -682.11, yon: -20, tomon: 'ong', devorda: true, past: 0.6 }, { x: -505.62, y: -687.47, yon: -20, tomon: 'ong', devorda: true, past: 0.6 },      // 950 m: tor ko'cha uy devoriga qarab boradi, eshikning ikki yonida
    ],
    himoya: [
      [[-372.8, -415.6], [-367.9, -419.9], [-365.9, -422.2], [-365.4, -423.7], [-367.9, -425.9], [-370.8, -430], [-374.5, -436.9], [-378.3, -444.1], [-381, -449.9], [-382.8, -452.2]],      // 506-550 m: ikkita simyog'och va uy burchagi
      [[-416.9, -473.6], [-419.3, -476.7], [-425.5, -483.3]],                         // 600 m: simyog'och
      [[-563.1, -608.6], [-564.2, -612], [-564.3, -616.5], [-562.9, -619.9], [-559.4, -622.9]],      // 860 m: ichki burchakdagi ikki simyog'och
      [[-506.6, -670.6], [-505, -675.4], [-504.2, -679.7], [-504.5, -683.5], [-506, -688], [-508.2, -691.7], [-512.1, -697.9], [-513.7, -702.4]],      // 952-986 m: ikki uy orasidagi ichki burchak, uy devori va simyog'och
      [[-515.6, -686.6], [-517.2, -691.2], [-519.1, -696], [-520.3, -700.6], [-521.6, -705.2], [-523, -711], [-523.2, -712.8], [-523.1, -714.6], [-522.7, -716.4], [-522.1, -718.1], [-521.15, -720.15], [-520.2, -721.8], [-519.05, -723.25], [-517.65, -724.5], [-516.1, -725.55], [-514.4, -726.35], [-511.5, -727.4]],      // 974-1018 m: ustun va daraxt, keyin yopiq ko'cha va uy burchagi. 1003 m da sharpa yo'liga tegib turibdi, bundan ichkariga surilmaydi (oraliq)
      [[-413.5, -747.2], [-409.5, -744.6], [-407.3, -740.9], [-405.9, -736.5]],       // 1106 m: uy burchagi
      { agar: [-376.2, -635.5], chiziq: [[-391.9, -631.2], [-389, -629.4], [-385.5, -629], [-381.5, -631.5], [-375.7, -636.4]] },      // 1218 m: simyog'och (u ko'chirilsa kerak emas: u yer ochiq dala, keng chiqqan mashina o'zi qaytadi)
      [[-313.2, -657.4], [-308.7, -642.4]],                                           // 1292 m: daraxt va chiroq ustuni oldidan
      [[-138.85, -216.4], [-139.7, -220.45], [-141.2, -222.6], [-144.2, -224.9], [-148.2, -226.7], [-152.4, -228.1], [-157.5, -229.9]],      // 1834 m: to'g'riga davom etgan ko'chaning og'zi, simyog'och va uy
      [[-188.9, -235.6], [-185.6, -232.2], [-181.9, -229.5], [-177.4, -227.7], [-173.4, -226.7], [-167.6, -225.1], [-161.8, -223.7]],      // 1796 m: yo'l chetidan 2 m dagi daraxt
      [[-138.5, -157.6], [-160.5, -157.9]],                                           // 1888 m: Registon ko'chasining narigi chetidagi daraxtlar oldidan
      [[-355.5, -408], [-352.3, -398.5], [-351.3, -393], [-348.9, -388.9], [-345, -385.6], [-340.6, -382.5]],      // 1560 m: uylar orasidagi hovli
      [[-252, -318.9], [-247.2, -313], [-243.6, -308.2], [-240.9, -304.9], [-238.6, -302.8], [-234.6, -299.9]],      // 1709 m: uylar orasidagi tor joy va simyog'och
      [[-196.4, -259.2], [-194.6, -256], [-190.2, -249.1], [-187.6, -245.3]],         // 1780 m: simyog'och
    ],
    // Yangi ko'cha ko'rinishi (samarqand/js/kocha/, faqat shahar.kocha bor bo'lsa): hovli devori keng chiqqan mashinani o'zi yo'lga qaytaradi, shuning uchun himoya qatori kam. Qatorlar devor uchlarini
    // yopiq og'izning panjarasiga ulaydi: orada tirqish qolsa, mashina devorning orqasiga, hovliga kirib qoladi.
    kocha: {
      yopiq: [
        { x: -492.8, y: -287.8, yon: -155, eni: 20.5, tomon: 'chap' },      // 320 m
        { x: -351.9, y: -431.6, yon: -46, eni: 11.2, tomon: 'ong', orqa: 'ong', konus: false, faqatTaxta: true },      // 506 m: og'izni ikki himoya qatori yopadi
        { x: -380.6, y: -463.4, yon: -107, eni: 7, tomon: 'ong', konus: false, faqatTaxta: true },      // 546 m: og'izni himoya qatori yopadi
        { x: -592.5, y: -531.8, yon: -166, eni: 7, tomon: 'chap' },         // 768 m
        { x: -523.2, y: -723.3, yon: -107, eni: 6.9, tomon: 'chap', konus: false, faqatTaxta: true },      // 998 m
        { x: -395.3, y: -632.2, yon: 108, eni: 7, tomon: 'ong' },           // 1218 m
        { x: -311.6, y: -665.6, yon: -31, eni: 5.5, tomon: 'chap', konus: false, faqatTaxta: true },      // 1292 m: og'izni himoya qatori yopadi
      ],
      belgilar: [
        { x: -373.3, y: -453.3, yon: -116, tomon: 'ong' }, { x: -376.9, y: -469, yon: -116, tomon: 'ong' }, { x: -429.5, y: -501, yon: -134, tomon: 'ong' },      // 546, 622 m
        { x: -596.8, y: -528.8, yon: -164, tomon: 'chap' }, { x: -590.9, y: -538.8, yon: -164, tomon: 'chap' }, { x: -579.7, y: -614.3, yon: -97, tomon: 'chap' }, { x: -572.7, y: -625.3, yon: -97, tomon: 'chap' }, { x: -567.5, y: -628.6, yon: -97, tomon: 'chap' },      // 770, 860 m
        { x: -526.1, y: -716.4, yon: -102, tomon: 'chap' }, { x: -525.4, y: -738.6, yon: -102, tomon: 'chap' }, { x: -410.1, y: -745.3, yon: -14, tomon: 'chap' }, { x: -407, y: -738.8, yon: -14, tomon: 'chap' }, { x: -318.6, y: -668.2, yon: -27, tomon: 'chap' }, { x: -305.6, y: -659.4, yon: -27, tomon: 'chap' },      // 998, 1106, 1292 m
        { x: -349.3, y: -389.3, yon: 97, tomon: 'ong' }, { x: -180, y: -225.65, yon: 112.8, tomon: 'ong', devorda: true, past: 0.6 },      // 1560 m: hovli devori oldida; 1796 m: devorda
        { x: -143.2, y: -228.2, yon: 18, tomon: 'chap' }, { x: -138.7, y: -223, yon: 18, tomon: 'chap' }, { x: -143.1, y: -156.2, yon: 84, tomon: 'chap' }, { x: -149.2, y: -155.1, yon: 84, tomon: 'chap' },      // 1834, 1888 m
        { x: -515.33, y: -650.27, yon: -68, tomon: 'ong', devorda: true, past: 0.8 }, { x: -516.4, y: -652.98, yon: 24, tomon: 'ong', devorda: true, past: 0.8 },      // 924 m: uyda
        { x: -503.69, y: -682.11, yon: -20, tomon: 'ong', devorda: true, past: 0.6 }, { x: -505.62, y: -687.47, yon: -20, tomon: 'ong', devorda: true, past: 0.6 },      // 950 m: uyda
      ],
      himoya: [
        [[-372.8, -415.6], [-367.9, -419.9], [-365.9, -422.2], [-365.4, -423.7], [-367.9, -425.9], [-370.8, -430], [-374.5, -436.9], [-378.3, -444.1], [-381, -449.9], [-382.8, -452.2]],      // 506-550 m: simyog'och va uy burchagi
        [[-351.3, -416.95], [-350, -420.7], [-350, -423.8], [-351.35, -427.3], [-353.9, -430.3], [-357, -432.1], [-359.15, -432.9]],       // 506 m: burilishning tashqarisi, devordan devorgacha
        [[-350.95, -415.8], [-348.9, -420], [-347.8, -426], [-348.6, -432], [-349.8, -438]],      // 1530-1550 m: shu ikki yo'l orasi; ilgari keng chiqqan mashina panjarani orqasidan surib, devor burchagiga kirib qolardi
        [[-372.8, -454.6], [-376.2, -458.4], [-380.8, -461.4], [-386.2, -463.4]],       // 546 m: uy burchagidan devorgacha
        [[-506.6, -670.6], [-505, -675.4], [-504.2, -679.7], [-504.5, -683.5], [-506, -688], [-508.2, -691.7], [-512.1, -697.9], [-513.7, -702.4]],      // 952-986 m
        [[-515.2, -686.8], [-516.8, -691.4], [-518.7, -696.1], [-520, -700.7], [-521.4, -705.2], [-523, -711], [-523.2, -712.8], [-523.1, -714.6], [-522.7, -716.4], [-522.1, -718.1], [-521.15, -720.15], [-520.2, -721.8], [-519.05, -723.25], [-517.65, -724.5], [-516.1, -725.55], [-514.4, -726.35], [-511.5, -727.4]],      // 974-1018 m
        [[-413.5, -747.2], [-409.5, -744.6], [-407.3, -740.9], [-405.9, -736.5]],       // 1106 m
        [[-307.95, -657.2], [-309.5, -660.5], [-313, -663.5], [-317.5, -665.5]],         // 1292 m: devor uchidan
        [[-139, -217], [-139.7, -220.45], [-141.2, -222.6], [-144.2, -224.9], [-148.2, -226.7], [-152.4, -228.1], [-157.5, -229.9]],      // 1834 m
        [[-275.4, -325.1], [-267.8, -318.15], [-264.6, -313.9], [-263.7, -310.7]],         // 1670-1686 m: chapda uylar orasi (mashina uyning burchagiga tiralardi)
        [[-252, -318.9], [-247.2, -313], [-243.6, -308.2], [-240.9, -304.9], [-238.6, -302.8], [-234.6, -299.9]],      // 1709 m
      ],
    },
    taxtasiz: 'hammasi',      // poyga.js ning qotirilgan taxtalari yo'q: hamma burilishning taxtasi yuqoridagi ro'yxatlarda
  },
};
const OTADI = 0.4;                                                        // m: to'siq yo'l o'rtasidan shuncha o'tadi
// Avtopilot ilon izidan qanday o'tadi: to'siq yonida mashina o'rtasi yo'l o'rtasidan yon metr narida, to'siqning uchidan kamida uchi metr (tor ko'chada chetidan cheti metr qoladi), to'siqdan ushla metr
// oldin va keyin shu chiziqda, kirish metrda yo'l o'rtasiga qaytadi. guruh: orasi shundan yaqin to'siqlar bitta ilon izi.
const CHETLAB = { yon: 2.1, uchi: 1.7, cheti: 1.15, ushla: 1.5, kirish: 24, guruh: 45 };

// kocha: yangi ko'cha ko'rinishi (shahar.kocha) yoki yo'q. Bor bo'lsa: yo'lning eni undan olinadi, halqaning ro'yxatlari esa HALQALAR.<halqa>.kocha dagisiga almashadi
// (u yerda hovli devorlari, boshqa daraxt va ustunlar bor). Yo'q bo'lsa hammasi avvalgidek.
export function yolakQur(city, Y, AVTO, kocha = null) {
  const par = new URLSearchParams(typeof location === 'undefined' ? '' : location.search), soralgan = par.get('yolak') || ODATIY_HALQA;
  const kalitH = HALQALAR[soralgan] ? soralgan : ODATIY_HALQA, H0 = HALQALAR[kalitH], HQ = kocha && H0.kocha ? { ...H0, ...H0.kocha } : H0;
  if (kalitH !== soralgan) console.warn(`«${soralgan}» halqasi yo'q, bori: ${Object.keys(HALQALAR).join(', ')}`);
  for (const k of ['nom', 'tayanch', 'start', 'nazorat', 'korsatkich', 'silliq']) if (HQ[k] !== undefined) Y[k] = HQ[k];      // Y (sozlama.YOLAK) ning o'zi: poyga.js ham shundan o'qiydi
  const tosiqsiz = par.get('tosiq') === '0', tosiqlar = tosiqsiz ? [] : (HQ.tosiqlar || []).map(t => ({ otadi: OTADI, ...t })).sort((a, b) => a.s - b.s), yopiq = tosiqsiz ? [] : HQ.yopiq || [], belgilar = tosiqsiz ? [] : HQ.belgilar || [], himoya = tosiqsiz ? [] : HQ.himoya || [];

  // ---------- 1. Yo'l grafi (faqat tayanch nuqtalar atrofida) ----------
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const a of Y.tayanch) { x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); }
  x0 -= 250; y0 -= 250; x1 += 250; y1 += 250;
  const ruxsat = new Set(Y.sinflar), tugun = new Map(), T = [];
  const kalit = p => Math.round(p[0] * 10) * 100000 + Math.round(p[1] * 10);
  const id = p => { const k = kalit(p); let i = tugun.get(k); if (i === undefined) { i = T.length; tugun.set(k, i); T.push({ p, q: [] }); } return i; };
  for (const r of city.roads) {
    if (!ruxsat.has(r.cls) || (r.fl & 2)) continue;                      // tunnel chizilmaydi, undan o'tilmaydi
    const narx = Y.sinfNarxi[r.cls] || 1, eni = r.width || roadWidth(r);
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1];
      if (a[0] < x0 || a[0] > x1 || a[1] < y0 || a[1] > y1 || b[0] < x0 || b[0] > x1 || b[1] < y0 || b[1] > y1) continue;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.01) continue;
      const ia = id(a), ib = id(b);
      T[ia].q.push({ to: ib, L, w: L * narx, eni, sinf: r.cls }); T[ib].q.push({ to: ia, L, w: L * narx, eni, sinf: r.cls });
    }
  }
  const engYaqinTugun = a => { let b = -1, bd = Infinity; for (let i = 0; i < T.length; i++) { const d = Math.hypot(T[i].p[0] - a[0], T[i].p[1] - a[1]); if (d < bd) { bd = d; b = i; } } return b; };
  const yol = (a, b) => {
    const n = T.length, masofa = new Float64Array(n).fill(Infinity), oldin = new Int32Array(n).fill(-1), qirra = new Array(n), tayyor = new Uint8Array(n);
    masofa[a] = 0;
    for (;;) {
      let u = -1, bd = Infinity;
      for (let i = 0; i < n; i++) if (!tayyor[i] && masofa[i] < bd) { bd = masofa[i]; u = i; }
      if (u < 0 || u === b) break;
      tayyor[u] = 1;
      for (const e of T[u].q) if (masofa[u] + e.w < masofa[e.to]) { masofa[e.to] = masofa[u] + e.w; oldin[e.to] = u; qirra[e.to] = e; }
    }
    if (masofa[b] === Infinity) throw new Error(`Yo'lak: ${T[a].p} va ${T[b].p} orasida yo'l topilmadi`);
    const out = [];
    for (let v = b; v !== a; v = oldin[v]) out.push({ v, e: qirra[v] });
    return out.reverse();
  };

  // ---------- 2. Halqa: nuqtalar va har bo'lakning kengligi, sinfi ----------
  const ids = Y.tayanch.map(engYaqinTugun);
  const P = [T[ids[0]].p], segEni = [], segSinf = [];
  for (let i = 0; i < ids.length; i++) {
    for (const s of yol(ids[i], ids[(i + 1) % ids.length])) { P.push(T[s.v].p); segEni.push(s.e.eni); segSinf.push(s.e.sinf); }
  }
  P.pop();                                                               // oxirgi nuqta = birinchi nuqta
  const n = P.length, cum = [0];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const uzunlik = cum[n];

  // ---------- 3. Teng oraliqli namunalar ----------
  const M = Math.round(uzunlik / Y.ornak), ds = uzunlik / M;
  let X = new Float32Array(M), Yy = new Float32Array(M), eni = new Float32Array(M), sinf = new Uint8Array(M);
  for (let k = 0, i = 0; k < M; k++) {
    const s = k * ds;
    while (i < n - 1 && cum[i + 1] <= s) i++;
    const a = P[i], b = P[(i + 1) % n], t = (s - cum[i]) / (cum[i + 1] - cum[i]);
    X[k] = a[0] + (b[0] - a[0]) * t; Yy[k] = a[1] + (b[1] - a[1]) * t; eni[k] = segEni[i]; sinf[k] = segSinf[i];
  }
  // start chizig'i 0-namuna bo'lishi uchun massivlarni aylantiramiz
  let k0 = 0, bd = Infinity;
  for (let k = 0; k < M; k++) { const d = Math.hypot(X[k] - Y.start[0], Yy[k] - Y.start[1]); if (d < bd) { bd = d; k0 = k; } }
  const ayl = (A, Tur) => { const B = new Tur(M); for (let k = 0; k < M; k++) B[k] = A[(k + k0) % M]; return B; };
  X = ayl(X, Float32Array); Yy = ayl(Yy, Float32Array); eni = ayl(eni, Float32Array); sinf = ayl(sinf, Uint8Array);
  if (kocha && kocha.yol) for (let k = 0; k < M; k++) { const q = kocha.yol.yaqin(X[k], Yy[k]); if (q && q.d < 3) eni[k] = q.eni; }
  const m = k => ((k % M) + M) % M;
  const urinma = (AX, AY) => {
    const tx = new Float32Array(M), ty = new Float32Array(M);
    for (let k = 0; k < M; k++) { const dx = AX[m(k + 1)] - AX[m(k - 1)], dy = AY[m(k + 1)] - AY[m(k - 1)], l = Math.hypot(dx, dy) || 1; tx[k] = dx / l; ty[k] = dy / l; }
    return [tx, ty];
  };
  const [tx, ty] = urinma(X, Yy);

  // ---------- 4. Avtopilot chizig'i (burchaklari yumshatilgan) va tezlik rejasi ----------
  const SX = new Float32Array(M), SY = new Float32Array(M), w = Y.silliq;
  for (let k = 0; k < M; k++) { let sx = 0, sy = 0; for (let j = -w; j <= w; j++) { sx += X[m(k + j)]; sy += Yy[m(k + j)]; } SX[k] = sx / (2 * w + 1); SY[k] = sy / (2 * w + 1); }
  const [btx, bty] = urinma(SX, SY);                                      // to'siqlarga qaralmagan yo'nalish: burilish belgilari shundan
  let stx = btx, sty = bty;
  if (tosiqlar.length) {                                                  // ilon izi: tugunlar orasi kosinus bilan silliq. d: yo'l o'rtasidan chapga (m)
    const tg = [];
    tosiqlar.forEach((t, i) => {
      const yon = Math.min(Math.max(CHETLAB.yon, t.otadi + CHETLAB.uchi), eni[m(Math.round(t.s / ds))] / 2 - CHETLAB.cheti), d = t.tomon === 'chap' ? -yon : yon, o = tosiqlar[i - 1], z = tosiqlar[i + 1];
      if (!o || t.s - o.s > CHETLAB.guruh) tg.push([t.s - CHETLAB.kirish, 0]);
      tg.push([t.s - CHETLAB.ushla, d], [t.s + CHETLAB.ushla, d]);
      if (!z || z.s - t.s > CHETLAB.guruh) tg.push([t.s + CHETLAB.kirish, 0]);
    });
    for (let k = 0, i = 0; k < M; k++) {
      const s = k * ds; while (i < tg.length - 2 && tg[i + 1][0] <= s) i++;
      const [s0, d0] = tg[i], [s1, d1] = tg[i + 1]; if (s <= s0 || s >= s1) continue;
      const d = d0 + (d1 - d0) * (1 - Math.cos(Math.PI * (s - s0) / (s1 - s0))) / 2;
      SX[k] -= ty[k] * d; SY[k] += tx[k] * d;
    }
    [stx, sty] = urinma(SX, SY);
  }
  const reja = new Float32Array(M), egrilik = new Float32Array(M);
  for (let k = 0; k < M; k++) {
    const a = m(k - 2), b = m(k + 2);
    const sinA = stx[a] * sty[b] - sty[a] * stx[b], cosA = stx[a] * stx[b] + sty[a] * sty[b];
    egrilik[k] = Math.abs(Math.atan2(sinA, cosA)) / (4 * ds);
  }
  const erkinReja = new Float32Array(M);                                  // faqat egrilikdan chiqqan tezlik (tormoz masofasisiz)
  // Reja mashinaning kuchiga bog'liq: boshqa mashina tanlansa, shu yozuv uning sonlari bilan qayta chaqiriladi (rejaQur).
  function rejaHisobla(A) {
    for (let k = 0; k < M; k++) { let e = 0; for (let j = -1; j <= 1; j++) e = Math.max(e, egrilik[m(k + j)]); erkinReja[k] = reja[k] = Math.min(A.engTez, Math.sqrt(A.yonTezlanish / Math.max(e, 1e-5))); }
    for (let o = 0; o < 2; o++) for (let k = M - 1; k >= 0; k--) reja[k] = Math.min(reja[k], Math.sqrt(reja[m(k + 1)] ** 2 + 2 * A.tormoz * ds));
  }
  rejaHisobla(AVTO);

  // ---------- 4b. Keskin burilishlar (oldindan belgi berish uchun) ----------
  // Yo'nalish ketma-ket Y.burilish.radius dan kichik radius bilan o'zgargan bo'laklar; jami burilish Y.burilish.burchak dan katta bo'lsa, burilish.
  const burilishlar = [];
  {
    const B = Y.burilish, dth = new Float32Array(M);
    for (let k = 0; k < M; k++) { const b = m(k + 1); dth[k] = Math.atan2(btx[k] * bty[b] - bty[k] * btx[b], btx[k] * btx[b] + bty[k] * bty[b]); }   // musbat = chapga
    const keskin = k => Math.abs(dth[m(k)]) / ds >= 1 / B.radius;
    let k = 0;
    while (keskin(k) && k < M) k++;                                       // halqaning o'rtasidan boshlamaslik uchun
    for (let n0 = k; k < n0 + M; k++) {
      if (!keskin(k)) continue;
      const bosh = k; let jami = 0, eng = 0, engK = k, bosh2 = 0;
      for (;;) {
        if (keskin(k)) { jami += dth[m(k)]; if (Math.abs(dth[m(k)]) > eng) { eng = Math.abs(dth[m(k)]); engK = k; } bosh2 = 0; k++; }
        else if (++bosh2 <= 2 && keskin(k + 1) && Math.sign(dth[m(k + 1)]) === Math.sign(jami)) { jami += dth[m(k)]; k++; }
        else break;
        if (k - bosh > M) break;
      }
      if (Math.abs(jami) < B.burchak * Math.PI / 180) continue;
      burilishlar.push({ k: m(bosh), choqqi: m(engK), oxir: m(k), soni: k - bosh, s: m(bosh) * ds, ong: jami < 0, burchak: Math.round(Math.abs(jami) * 180 / Math.PI), tezlik: 0 });
    }
    burilishlar.sort((a, b) => a.k - b.k);
    if (!tosiqsiz) for (const b of burilishlar) if (HQ.taxtasiz === 'hammasi' || (HQ.taxtasiz || []).some(s => Math.abs(b.s - s) < 15)) b.taxtasiz = true;
  }
  // burilishdan o'tish tezligi (ekrandagi strelka va oltin rang uchun) ham mashinaga bog'liq
  const burilishTezligi = () => { for (const b of burilishlar) { let tez = Infinity; for (let j = 0; j < b.soni; j++) tez = Math.min(tez, erkinReja[m(b.k + j)]); b.tezlik = tez * Y.burilish.tezlikKoeff; } };
  burilishTezligi();

  // ---------- 5. Qidiruv ----------
  // (px, py) ga eng yaqin namuna. taxmin >= 0 bo'lsa faqat uning atrofidan qidiradi (yo'lak o'zini kesib o'tgan joyda adashmaslik uchun).
  const yaqin = (px, py, taxmin = -1, oyna = 30) => {
    let b = 0, bd2 = Infinity;
    if (taxmin >= 0) { for (let j = -oyna; j <= oyna; j++) { const k = m(taxmin + j), dx = X[k] - px, dy = Yy[k] - py, d2 = dx * dx + dy * dy; if (d2 < bd2) { bd2 = d2; b = k; } } }
    else for (let k = 0; k < M; k++) { const dx = X[k] - px, dy = Yy[k] - py, d2 = dx * dx + dy * dy; if (d2 < bd2) { bd2 = d2; b = k; } }
    return b;
  };

  // ---------- 6. Nazorat nuqtalari (0 = start chizig'i) ----------
  const darvoza = k => ({ k, s: k * ds, x: X[k], y: Yy[k], tx: tx[k], ty: ty[k], yarim: eni[k] / 2 + Y.darvozaChet, eni: eni[k] });
  const nazorat = [darvoza(0), ...Y.nazorat.map(p => yaqin(p[0], p[1])).sort((a, b) => a - b).map(darvoza)];
  for (let i = 1; i < nazorat.length; i++) if (nazorat[i].k - nazorat[i - 1].k < 10) throw new Error("Yo'lak: nazorat nuqtalari bir-biriga juda yaqin: " + i);

  return {
    kalit: kalitH, tosiqlar, yopiq, belgilar, himoya, ekranStrelka: HQ.ekranStrelka !== false, yolStrelka: HQ.yolStrelka !== false, nom: Y.nom, nuqtalar: P, uzunlik, soni: M, qadam: ds, x: X, y: Yy, tx, ty, eni, sinf, sx: SX, sy: SY, reja, nazorat, burilishlar, yaqin, m,
    // avtopilot rejasi va burilish tezliklarini boshqa mashinaga moslash: A = { yonTezlanish, tormoz, engTez }
    rejaQur(A) { rejaHisobla(A); burilishTezligi(); },
    // yo'lak bo'yicha s metrdagi joy va yo'nalish (yon: yo'nalish burchagi, x o'qidan soat miliga teskari)
    joy(s) { const k = m(Math.round(s / ds)); return { x: X[k], y: Yy[k], yon: Math.atan2(ty[k], tx[k]), k }; },
    // namunaga nisbatan yon siljish: musbat = yo'nalishdan chapda
    yon(px, py, k) { return (px - X[k]) * -ty[k] + (py - Yy[k]) * tx[k]; },
    sinfUzunligi() { const o = {}; for (let k = 0; k < M; k++) o[sinf[k]] = (o[sinf[k]] || 0) + ds; for (const c in o) o[c] = Math.round(o[c]); return o; },
  };
}

// Avtopilot: yo'lak chizig'ini quvib boradi (pure pursuit) va tezlik rejasiga amal qiladi. Boshqaruvni xuddi o'yinchidek beradi.
export function avtoQur(yolak, S, AVTO) {
  let k = 0;
  return {
    tikla(x, y) { k = yolak.yaqin(x, y); },
    sozla(yangi) { S = yangi; },             // boshqa mashina
    boshqar(h, out) {
      k = yolak.yaqin(h.x, h.y, k, 20);
      const v = Math.max(0, h.vf), Ld = Math.min(AVTO.oldinga[2], Math.max(AVTO.oldinga[0], AVTO.oldinga[1] * v + 3));
      const j = yolak.m(k + Math.round(Ld / yolak.qadam));
      const dx = yolak.sx[j] - h.x, dy = yolak.sy[j] - h.y, L = Math.hypot(dx, dy) || 1;
      const cf = Math.cos(h.yon), sf = Math.sin(h.yon);
      const oldinga = dx * cf + dy * sf, ongga = dx * sf - dy * cf;
      const egri = 2 * ongga / (L * L);                                   // musbat = o'ngga
      out.rul = Math.max(-0.99, Math.min(0.99, Math.atan(egri * S.baza) / S.rulBurchak));      // fizika 2: rul to'liq burchakning ulushi. 1 bo'lmasin: 1 klavish deb tushuniladi (mashina.js, rulQoli)
      if (oldinga < 0) out.rul = ongga >= 0 ? 0.99 : -0.99;
      const maqsad = yolak.reja[yolak.m(k + Math.round(v * 0.25 / yolak.qadam))];
      out.gaz = v < maqsad - 0.3 ? Math.min(1, (maqsad - v) * 0.6 + 0.15) : 0;
      out.tormoz = v > maqsad + 0.8 ? Math.min(1, (v - maqsad) * 0.35) : 0;
      out.stsepleniye = 0;
      return out;
    },
    namuna() { return k; },
  };
}
