// Kun vaqtlari va yer rasmining tusi (burchak.js dan ajratilgan, o'yin burchakning o'zini yuklamaydi).
// chiroq: ko'cha chirog'i, deraza va orqa chiroqlar yorqinligi (ekrandagi kuchi, eksp ga bo'linadi: kun qorong'ilashsa ham bir xil ko'rinadi)
const RANG_KUN = { egri: 1, kontrast: 1.05, toyinganlik: 1.25, isitish: [1.05, 1.0, 0.92], soyaRang: [0.92, 0.985, 1.09] };
const RANG_SHOM = { egri: 1, kontrast: 1.05, toyinganlik: 1.26, isitish: [1.03, 1.0, 0.95], soyaRang: [0.95, 0.985, 1.07] };
const RANG_QISH = { egri: 1, kontrast: 1.06, toyinganlik: 1.16, isitish: [1.04, 1.0, 0.94], soyaRang: [0.94, 0.985, 1.07] };
export const FASL = {
  yoz: { kun: { azimut: 197, balandlik: 37.4, chang: 8, bulut: 0.44, urug: 3.7, eksp: 18, havo: 0.0006, toyin: 1.30, toldir: 1.30, chiroq: 0, rang: RANG_KUN },
    shom: { azimut: 252.4, balandlik: 3.2, chang: 13, bulut: 0.70, urug: 3.7, eksp: 50, havo: 0.0009, toyin: 1.35, toldir: 1.75, chiroq: 1, rang: RANG_SHOM } },
  qish: { kun: { azimut: 212, balandlik: 20.5, chang: 12, bulut: 0.52, urug: 3.7, eksp: 23, havo: 0.0009, toyin: 1.25, toldir: 1.35, chiroq: 0, rang: RANG_QISH },
    shom: { azimut: 234.5, balandlik: 4.6, chang: 16, bulut: 0.60, urug: 3.7, eksp: 46, havo: 0.0013, toyin: 1.2, toldir: 1.35, chiroq: 1, rang: RANG_SHOM } },
};
// O'yindagi kun vaqtlari. Kunduz: quyosh o'yinning eski ko'rinishidagi soat 15:00 niki bilan bir xil (sky.js, sunAt(15): azimut 225, balandlik 41)
// Shom va tun. azimut va balandlik soya beradigan yorug'likniki: uchala vaqtda bir xil (tunda oy shu yerda turadi), shuning uchun T bosilganda soya xaritalari qayta chizilmaydi. Osmon esa `osmon` dagi haqiqiy (botgan) quyoshdan.
// Kuchlar ekrandagi yorqinlikda yozilgan, eksp ga almashQur bo'ladi. osmonKuch: osmonning ko'paytmasi; shahar: ufqdagi shahar nuri; nur: oy yorug'ligi; nurlar: ko'cha chirog'ining yer va devordagi nuri; faro: mashinaning oldingi chirog'i;
// deraza: uzoqdagi eski uylarning derazasi; oy: oyning o'zi; halqa: chiroq atrofidagi yog'du. oltin: quyosh botayotgan eski shom (T davrasiga kirmaydi, faqat ?vaqt=oltin)
const JOY = { azimut: 225, balandlik: 41 };
const RANG_KOK = { egri: 1, kontrast: 1.06, toyinganlik: 1.22, isitish: [1.0, 1.0, 1.0], soyaRang: [0.94, 0.985, 1.08], bloom: 0.045 };
const RANG_TUN = { egri: 1, kontrast: 1.06, toyinganlik: 1.16, isitish: [1.0, 1.0, 1.0], soyaRang: [0.95, 0.99, 1.07], bloom: 0.060 };
export const VAQTLAR = {
  kun: { ...FASL.yoz.kun, ...JOY, toldir: 1.75 },
  shom: { ...JOY, osmon: [262, -4], osmonKuch: 3.8, shahar: 0, yerAks: 0.0010, chang: 10, bulut: 0.55, urug: 3.7, eksp: 50, havo: 0.0006, toyin: 1.8, toldir: 3.2, chiroq: 0.8, nur: [0, 0, 0], nurlar: 9, faro: 22, deraza: 1.0, oy: 0, halqa: 0.8, rang: RANG_KOK },
  tun: { ...JOY, tun: 1, osmonKuch: 1 / 50, shahar: 1, yerAks: 0.0020, chang: 10, bulut: 0.55, urug: 3.7, eksp: 50, havo: 0.0010, toyin: 1, toldir: 3.0, chiroq: 0.8, nur: [0.52, 0.68, 0.98], nurlar: 13, faro: 48, deraza: 1.3, oy: 2.2, halqa: 1, rang: RANG_TUN },
  oltin: FASL.yoz.shom,
};
export const DAVRA = ['kun', 'shom', 'tun'], keyingisi = n => DAVRA[(DAVRA.indexOf(n) + 1) % DAVRA.length];

// ---------- Samarqanddagi haqiqiy quyosh: balandligi, gradus (39,65 shimoliy, 66,97 sharqiy). Hisob dunyo vaqtida: kompyuterning soat mintaqasi ta'sir qilmaydi ----------
export function quyoshBalandligi(sana) {
  const r = Math.PI / 180, n = sana.getTime() / 864e5 + 2440587.5 - 2451545, g = (357.529 + 0.98560028 * n) * r, l = (280.459 + 0.98564736 * n + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * r, e = (23.439 - 3.6e-7 * n) * r;
  const og = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), soat = (280.46061837 + 360.98564736629 * n + 66.97) * r - ra, k = 39.65 * r;
  return Math.asin(Math.sin(k) * Math.sin(og) + Math.cos(k) * Math.cos(og) * Math.cos(soat)) / r;
}
export const osmondagi = sana => { const b = quyoshBalandligi(sana); return b > 6 ? 'kun' : b > -6 ? 'shom' : 'tun'; };
// Soat (son) dan: sinov skriptlari vaqtQoy(11), vaqtQoy(18), vaqtQoy(21.5) deb chaqiradi
export const soatdan = t => t >= 7 && t < 17 ? 'kun' : t >= 20 || t < 5 ? 'tun' : 'shom';
export const XOTIRA = 'oyin.vaqt';
// Ochilishdagi vaqt: 1) manzil (?vaqt=kun|shom|tun|oltin yoki soat), 2) &soat=T19:00 (Samarqand vaqti, sinov uchun), 3) brauzerda eslab qolingan tanlov (T tugmasi), 4) Samarqanddagi quyosh
export function boshVaqt(par) {
  const v = par.get('vaqt'); if (VAQTLAR[v]) return v; if (v !== null && v !== '' && isFinite(+v)) return soatdan(+v);
  const s = par.get('soat'); if (s) { const d = new Date(/([Zz]|[+-]\d\d:?\d\d)$/.test(s) ? s : s + '+05:00'); if (isFinite(d)) return osmondagi(d); console.warn('soat= tushunarsiz: ' + s); }
  let e = null; try { e = localStorage.getItem(XOTIRA); } catch (x) { } return DAVRA.includes(e) ? e : osmondagi(new Date());
}
// Eski yer rasmidagi yashil maydonlarning tusi (uYoz: 1 yozgi, 0 qishki)
export const QISH = `{ vec3 eW = dunyoJoy(); vec2 eg = vec2(eW.x, -eW.z), eb = mat2(0.8, 0.6, -0.6, 0.8) * eg; vec4 k1 = texture2D(tTA, eg / 23.0), k2 = texture2D(tTA, eb / 7.3 + 0.4), k3 = texture2D(tTA, eb / 2.1 + 0.2); vec2 sil = (vec2(k1.a, k2.a) - 0.42) * 5.0 + (vec2(k2.a, k3.a) - 0.42) * 2.2;      // chegara: eski rasmning 0,84 m li pog'onasi ko'rinmasin
  vec3 c = diffuse * texture2D(map, vMapUv + sil * vec2(1.0 / 3430.0, 1.0 / 2940.0)).rgb; float y = smoothstep(0.004, 0.055, c.g - max(c.r, c.b)), l = dot(c, vec3(0.30, 0.59, 0.11)); vec2 g = vMapUv * 900.0; float n = texture2D(tDetail, vMapUv * 260.0).r;
  vec3 q = mix(vec3(0.215, 0.180, 0.098), vec3(0.098, 0.112, 0.044), smoothstep(0.35, 0.7, n)), z = mix(vec3(0.135, 0.140, 0.052), vec3(0.074, 0.104, 0.031), smoothstep(0.30, 0.65, n));
  vec4 t1 = texture2D(tTA, eg / 3.0), t2 = texture2D(tTA, eb / 3.4 + 0.37), m1 = texture2D(tMA, eg / 2.6 + 0.65); t1 = mix(t1, t2, smoothstep(0.4, 0.6, k1.a * 0.6 + k2.a * 0.4)); t1.rgb *= t1.rgb; m1.rgb *= m1.rgb;
  float kt = (eg.x - uKoc.x) * -uKoc.w + (eg.y - uKoc.y) * uKoc.z; y = max(y, uYoz * step(kt, -9.0) * smoothstep(-62.0, -50.0, kt) * step(-226.0, eg.x) * step(eg.x, -92.0) * smoothstep(0.20, 0.40, k1.a * 0.6 + k2.a * 0.4) * 0.95);      // o'ng tomondagi ochiq yer: yozda siyrak maysa
  vec3 tO = textureLod(tTA, vec2(0.5), 11.0).rgb, mO = textureLod(tMA, vec2(0.5), 11.0).rgb; tO *= tO; mO *= mO;
  // maysa qalinligi sekin o'zgaradi, chegarasi tuklar orasidan ko'ringan tuproq bilan eriydi; uzoqda (naqsh piksel ichida) o'tish kengroq: dog' chizig'i qolmaydi
  float uz = clamp(length(fwidth(eg)) * 9.0, 0.0, 1.0), qal = y + (k2.a - 0.5) * 0.42 + (k1.a - 0.5) * 0.62 + (k3.a - 0.5) * 0.22 * (1.0 - uz), ch = smoothstep(0.5 - mix(0.16, 0.46, uz), 0.5 + mix(0.16, 0.40, uz), qal + (m1.a - t1.a) * 1.15);
  vec3 tup = mix(c, vec3(0.330, 0.268, 0.190), 0.55) * 0.86 * mix(vec3(1.0), t1.rgb / tO, 0.85) * (0.72 + 0.56 * k1.a), may = mix(q, z, uYoz) * (0.60 + 1.2 * l) * mix(vec3(1.0), m1.rgb / mO, 0.80) * (0.70 + 0.60 * k2.a);
  may = mix(may, may * vec3(1.34, 1.10, 0.86) + vec3(0.012, 0.009, 0.0), smoothstep(0.42, 0.66, k1.a * 0.5 + k3.a * 0.2 + k2.a * 0.3) * 0.55);      // qurigan joylari sarg'ishroq
  tup = mix(tup, may * 1.25, 0.34 * uYoz * smoothstep(0.02, 0.35, qal));                                                               // siyrak joyda ham quruq o't bor
  diffuseColor.rgb = mix(tup, may, ch * mix(1.0, 0.94, uz)); }
#include <color_fragment>`;
