// Virtual Samarqand: o'yinning o'zi. Sahna, mashina, kamera, yo'lak va ko'rsatkichlarni ulaydi, window.__oyin ni beradi. Uni index.html ochadi.

// Manzil parametrlari:
//   ?sinov=1               o'zi yuradigan sinov (avtopilot), natija konsolga va __oyin.sinov.natija ga
//   ?sinov=klavish         xuddi shu, lekin haydovchi faqat klaviatura hodisalarini yuboradi
//   ?olcham=1920x1080      rasm o'lchamini majburlash (oyna o'lchamidan qat'i nazar)
//   ?vaqt=15               kun vaqti (soat)
//   ?sifat=soyaKaskad:2,silliqlash:0   sozlama.js dagi SIFAT qiymatlarini shu ochilish uchun almashtirish (solishtirib o'lchash uchun)
//   ?avto=1                sinovsiz, shunchaki o'zi yuradi
//   ?mashina=matiz         qaysi mashina (sozlama.js, MASHINALAR): damas, matiz, nexia1, nexia2, quti
//   ?fizika=4              o'yinning hozirgi fizikasi, index.html o'zi qo'yadi
//   ?qor=1                 qor kuni: tayyorlanmoqda, modullari hali bu yerda yo'q
//   ?maydon=1               sinov maydoni: shaharsiz tekis asfalt, konuslar, doiralar, raqamlar (js/maydon.js); &nomsiz=7: mashina nomi ko'rinmaydi


import * as THREE from 'three';
import { VERSIYA, QADAM, MASHINALAR, MOTOR, FIZIKA, NOM, ODATIY, BIRINCHI, KAMERA, YOLAK, AVTO, SINOV, BELGI, DARAXT, TURGAN, KUN_VAQTI, SIFAT as SIFAT_ASOSIY, gazKuchOl } from './sozlama.js';
import { boshqaruvQur, KLAVISH } from './boshqaruv.js';
import { shaharQur } from './shahar.js';
import { toqnashuvQur } from './toqnashuv.js';
import { yolakQur, avtoQur } from './yolak.js';
import { mashinaQur } from './mashina.js';
import { kameraQur } from './kamera.js';
import { poygaQur } from './poyga.js';
import { kadrYozuvchi, sinovQur } from './sinov.js';
import { nafas, nafasKerak, gpuNavbat, shaderYig, isit, isitFonda, ravon, kutib } from './ochilish.js';

const $ = id => document.getElementById(id);
const MUZ = 'ochiq';      // modullar ro'yxati sahifadagi xaritadan olinadi (window.__muz)
const bormi = nom => (MUZ ? window.__muz || [] : [...(window.__bor || []), ...(window.__f4 || []), ...(par.get('ish') || '').split(',').map(n => n + '.f4')]).includes(nom);      // qo'shimcha modulning fayli bormi: index.html dagi ro'yxatdan (muz)
const par = new URLSearchParams(location.search);
const yaxlit = (v, n = 2) => +v.toFixed(n);
const SHAHAR_SIFATI = 3;      // shaharning ko'rinishi: shu yerdan shahar.js ga beriladi. 1: eski, 2: samarqand/js/sifat/, 3: sifat3/
const QOR = Math.min(1, Math.max(0, +par.get('qor') || 0));      // 0..1: qor kuni
// Nom va zavod belgisi: ikki alohida kalit. NOM.korinsin: model nomi (sozlama.js, yoniq); NOM.belgi: zavod belgisi (o'chiq). Ekrandagi nom zavod so'zisiz: shu ro'yxat sozlama.js dagi nomTola dan ustun
const EKRAN_NOMI = { damas: 'Damas', matiz: 'Matiz', nexia1: 'Nexia 1', nexia2: 'Nexia 2' }, MUSTAQIL = "Mustaqil o'yin: avtomobil ishlab chiqaruvchilari bilan aloqasi yo'q. Nomlar egalariga tegishli.";
if (NOM.belgi === undefined) NOM.belgi = false;
for (const k in EKRAN_NOMI) if (MASHINALAR[k]) MASHINALAR[k].nomTola = EKRAN_NOMI[k];

// ?sifat=nom:qiymat,... faqat SIFAT da bor nomlarni almashtiradi (son yoki 0/1)
const SIFAT = { ...SIFAT_ASOSIY };
for (const juft of (par.get('sifat') || '').split(',')) {
  const [nom, q] = juft.split(':');
  if (!(nom in SIFAT_ASOSIY) || q === undefined || !isFinite(+q)) continue;
  SIFAT[nom] = typeof SIFAT_ASOSIY[nom] === 'boolean' ? +q !== 0 : +q;
}

async function boshla() {
  if (par.get('rul') === 'chin') FIZIKA.rulUsul = 'chin';      // haqiqiydek og'ir va yengil rul (sozlama: FIZIKA.rulUsul)
  gazKuchOl(par);
  if (par.get('maydon') === '1') {      // shahar qurilmaydi
    const f = new URL(MUZ ? './maydon.js' : './maydon.js', import.meta.url).href;
    return (await import(f)).maydonQur({ par, $, yaxlit, muz: MUZ, bormi });
  }
  const canvas = $('sahna'), belgilar = [];
  // Videokarta uzilsa (xotira yetmadi yoki drayver qayta tushdi) rasm oqarib qoladi. O'yin ham, tovush ham to'xtaydi, nima qilish kerakligi yuklanish pardasida yoziladi. Sinash: __oyin.ichki.renderer.forceContextLoss()
  let uzildi = false, uzilganda = () => {};
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); if (uzildi) return; uzildi = true; console.error('Videokarta uzildi (webglcontextlost)');
    const s = $('yuk-matn'); s.textContent = 'Videokarta uzildi. Sahifani yangilang (F5)'; s.classList.add('xato'); $('yuk-chiziq').parentElement.style.visibility = 'hidden'; $('yuklash').classList.remove('tayyor'); document.documentElement.classList.remove('yuk');
    if (!window.__oyin) window.__oyin = { tayyor: false, xato: 'videokarta uzildi' }; window.__oyin.uzildi = true; uzilganda();
  });
  window.addEventListener('keydown', e => { if (uzildi) e.stopImmediatePropagation(); }, true);      // to'xtagan o'yinda klavish ishlamaydi (F5 brauzerniki)
  // Sinov varag'i belgisi: sahifa ?sinov= yoki ?avto=1 bilan ochilgan yoki mashinani __oyin orqali kod boshqargan bo'lsa,
  // ekranda rangli hoshiya va «sinov» so'zi turadi (sahifa qayta yuklanmaguncha). Oddiy o'yinda hech qachon chiqmaydi.
  let sinovda = false;
  const sinovBelgi = () => { if (!sinovda) { sinovda = true; $('sinov-belgi').classList.remove('yoq'); } };
  if (par.has('sinov') || par.get('avto') === '1' || par.has('yangi')) sinovBelgi();
  // Yuklash ekrani: matn, chiziq (0..1) va mayda son. index.html dagi __yuk bo'lsa, u yuklangan MB bilan birga ko'rsatadi
  let ulush = 0;
  const ekran = (matn, k, son = '') => { ulush = k = Math.max(ulush, k || 0); if (window.__yuk) window.__yuk.bosqich(matn, k, son); else { $('yuk-matn').textContent = matn; $('yuk-chiziq').style.transform = `scaleX(${k})`; } };
  const bosqich = async (matn, k) => { if (uzildi) await new Promise(() => {}); if (!belgilar.length || belgilar[belgilar.length - 1][0] !== matn) belgilar.push([matn, Math.round(performance.now())]); ekran(matn, k); await nafas(); if (uzildi) await new Promise(() => {}); };

  const kunVaqti = par.has('vaqt') ? +par.get('vaqt') : KUN_VAQTI;
  const boshKalit = MASHINALAR[par.get('mashina')] ? par.get('mashina') : ODATIY, S0 = MASHINALAR[boshKalit];
  const shahar = await shaharQur({ canvas, SIFAT, KAMERA, kunVaqti, bosqich, shaharSifati: SHAHAR_SIFATI, qor: QOR, boshMashina: MASHINALAR[par.get('mashina')] ? par.get('mashina') : par.has('sinov') || par.get('avto') === '1' ? ODATIY : BIRINCHI });      // boshMashina: birinchi ko'rinadigan mashina, bo'yog'i va oynasi parda ochilguncha tayyor bo'ladi (kocha/oyin.js)
  await bosqich('Yo\'lak va to\'siqlar belgilanmoqda', 0.9);
  // Shaderlar shu yerdan bittalab tayyorlanadi: yo'lak, to'siqlar va modullar qurilguncha protsessorning bo'sh qismi ular bilan band bo'ladi (ochilish.js)
  const RANG = 'Ranglar va soyalar tayyorlanmoqda'; let rangda = false;
  // Atrof yorug'ligini o'lchaydigan oq yuza (kocha/oyin.js, yorugOlch; eski ko'chada effekt.js): birinchi to'liq kadrda yig'ilib, 0,6 s to'xtatardi
  const olchovShader = () => { const s = new THREE.Scene(), g = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); s.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }))); if (!shahar.kocha) s.add(new THREE.HemisphereLight()); s.environment = shahar.scene.environment; shahar.renderer.compile(s, shahar.camera); };
  const { renderer, scene, camera } = shahar, SH = shaderYig({ renderer, scene, camera, qosh: [olchovShader], bosh: shahar.kocha ? new THREE.Scene() : null, ustki: [new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), new THREE.MeshNormalMaterial({ side: THREE.DoubleSide })], xabar: (n, jami) => { if (rangda) ekran(RANG, 0.93 + 0.04 * n / jami, `${n} / ${jami}`); } }), KOCHA = shahar.kocha ? await import('./kocha.js') : null;      // yangi ko'cha ko'rinishi: devor, darvoza va turgan mashinalar
  // Eski ko'chada ham (kuchsiz kompyuter, &kocha=0) yangi Registon maydoni, yengil darajada: registon-kirish.js. To'qnashuvdan oldin turadi: binolarning izi shahar.sites ga tushadi
  const RQ = !shahar.kocha && par.get('fizika') === '4' && par.get('registon') !== '0' && bormi('registon-kirish') ? await import('./registon-kirish.js').then(m => m.eskiKochaga({ shahar, renderer, nafas: nafasKerak })).catch(x => { console.warn("Registon maydoni eski ko'chaga ulanmadi", x); return null; }) : null;
  const yolak = yolakQur(shahar.city, YOLAK, { ...AVTO, ...S0.avto }, shahar.kocha);
  const poyga = poygaQur(yolak, scene, YOLAK, BELGI, shahar);
  // Ko'rinadigan har qattiq narsa to'siq: bino va yodgorliklar, daraxt tanalari, burilish taxtachalari, ko'rinib turgan darvoza ustunlari.
  // Daraxt toji faqat mashina tomidan pastga tushgan joyida to'siq: tom balandligi = mashina bo'yi + yo'l qoplamasi (0,14 m) + 3 sm zaxira.
  const tomga = S => DARAXT.tojTosiq ? S.balandlik + 0.17 : 0;           // daraxt toji shu balandlikdan pastda to'siq; 0: faqat tana
  await nafasKerak();
  const T = toqnashuvQur(shahar.city, shahar.sites, { doiralar: shahar.daraxtlar, tojShakli: shahar.tojShakli, balandlik: tomga(S0), poligonlar: poyga.toSiq.taxtalar, jonli: poyga.toSiq.jonli, turgan: TURGAN, devorlar: KOCHA && KOCHA.devorPoligon(shahar.kocha), joylar: shahar.kocha && shahar.kocha.son && shahar.kocha.son.joylar });
  if (shahar.kocha) { T.qoplama = shahar.kocha.qoplama; T.yolda = shahar.kocha.yolda; T.yuza = shahar.kocha.yuza; }      // yangi ko'cha ko'rinishi: yer balandligi va yuzasi chizilganidan
  if (RQ) RQ.ula(T);
  await nafasKerak();
  // hodisa: modullar fizikaga va bir-biriga shu orqali quloq soladi. on(nom, fn) quloq qo'yadi, chiq(nom, malumot) chaqiradi.
  // Fizika 2 dan: kotarildi { tomon } (ichki g'ildiraklar yerdan uzildi), turdi { kuch } (qaytib tushdi), agandi { tomon, kuch } (yonboshiga yiqildi).
  // tomon: 1 o'ngga, -1 chapga og'gan. Og'ish burchagi mashina.h.ogish da (rad, o'ngga musbat), yiqilgani mashina.h.agdarilgan da.
  // Fizikadan: urildi { kuch, nima, x, y }, bordyur { kuch }, uzatma { dan, ga }, ochdi, starter { holat }, otOldi, mashina { kalit }; bu yerdan: qaytdi,
  // darvoza { n, jami, tur }: darvozadan o'tildi. n: shu aylanishda o'tilgani (ekrandagi son), jami: hammasi, tur: 'start' (n = 0), 'nazorat', 'aylanish' (marra, n = 0).
  const hodisa = (() => {
    const quloq = new Map();
    return {
      on(nom, fn) { if (!quloq.has(nom)) quloq.set(nom, []); quloq.get(nom).push(fn); },
      chiq(nom, malumot) { const r = quloq.get(nom); if (!r) return; for (const fn of r) { try { fn(malumot); } catch (x) { console.warn(`Hodisa quloqchisi xato berdi (${nom})`, x); } } },
    };
  })();
  const mashina = mashinaQur(boshKalit, shahar.env, T, hodisa);
  scene.add(mashina.guruh); shahar.kocha?.mashina(mashina);
  // Kamera balandligi mashinaga qarab (MASHINALAR dagi kameraBalandlik). Nishon ham shuncha pasayadi: ufq kadrda joyidan qimirlamaydi. KAMERA ning o'zi
  // o'zgaradi: tanlash.js dagi yoy ham shundan o'qiydi.
  const kameraAsl = { balandlik: KAMERA.balandlik, nishon: KAMERA.nishonBalandlik };
  const kameraBoyi = S => { KAMERA.balandlik = S.kameraBalandlik || kameraAsl.balandlik; KAMERA.nishonBalandlik = kameraAsl.nishon + KAMERA.balandlik - kameraAsl.balandlik; };
  kameraBoyi(S0);
  const kamera = kameraQur(camera, T, KAMERA, S0.engTez, { mashina, hodisa });
  const boshqaruv = boshqaruvQur(MOTOR);
  const avto = avtoQur(yolak, S0, AVTO);
  const rekordKaliti = () => yolak.kalit + (QOR ? '-qor' : '') + '.' + mashina.kalit; poyga.rekordOl(rekordKaliti()); poyga.ula?.({ hodisa, mashina });      // Damas o'z rekordi bilan solishtiriladi, Nexianiki bilan emas
  const yozuvchi = kadrYozuvchi();
  shahar.vaqtQoy(kunVaqti);

  // ---------- qo'shimcha modullar: model, tanlash, effekt, tovush, suv ----------
  // Har modul `export async function ula(oyin)` beradi va { kadr(dt), qadam(dt) } (ikkalasi ixtiyoriy) yoki null qaytaradi.
  // kadr har chizilgan kadrda, qadam har fizika qadamida (ilgarila ichida ham) chaqiriladi. Modul yuklanmasa yoki xato bersa,
  // o'yin usiz ochiladi (konsolga bitta ogohlantirish). Holati: __oyin.modullar.
  const sozlama = { MASHINA: S0, MASHINALAR, MOTOR, FIZIKA, NOM, KAMERA, YOLAK, AVTO, SINOV, BELGI, DARAXT, TURGAN, SIFAT, QADAM, KLAVISH };
  // tosiq: qo'shiladigan va olinadigan to'siqlar (turgan mashina): tosiq.qosh({ x, y, yon, uzunlik, en, nima: 'mashina', massa }) -> id, tosiq.ol(id).
  // massa berilsa urilganda suriladi (TURGAN): joyini tosiq.holat(id) dan o'qib chizish qo'shgan modulning ishi, tosiq.joyiga(id) joyiga qaytaradi.
  const oyin = { THREE, scene, camera, renderer, mashina, poyga, T, tosiq: T.tosiq, shahar, sozlama, hodisa, model: null, yolak, kamera, boshqaruv, rejim: 'poyga', registon: shahar.kocha ? shahar.kocha.registon : RQ && RQ.registon };      // boshqaruv.sensor(...): geympad va keyin sensorli ekran
  // Boshqa mashina tanlandi (mashina.sozla): unga bog'liq hamma son yangilanadi. Bu quloq birinchi qo'yiladi: modullar yangi sonlarni ko'radi.
  hodisa.on('mashina', () => {
    const S = sozlama.MASHINA = mashina.S;
    T.balandlikQoy(tomga(S));
    kameraBoyi(S); kamera.sozla(S.engTez);
    yolak.rejaQur({ ...AVTO, ...S.avto }); avto.sozla(S);
    poyga.rekordOl(rekordKaliti());
  });
  // vaqt (kecha-kunduz, T tugmasi) ikkala ko'chada, kocha-qor (qor kuni) faqat yangisida va faqat ?qor= 0 dan katta bo'lsa: fayli bo'lmasa, hech narsa o'zgarmaydi. Nomi qor emas: sahifa uni eski ko'chada ham qor o'rniga ochardi (index.html, F3). xarita (M: butun shahar) va yaqin: fayli bo'lsagina (window.__bor, index.html). yaqin eski ko'chaniki: yangisida haydovchi o'rnidan ko'rinish (V, kabina) o'zi ulanadi. xarita tanlash dan oldin turadi: xarita ochiq paytda Esc ni u ushlaydi.
  const qosh = nom => bormi(nom) ? [nom] : [];
  // Registon maydoni qurilgan bo'lsa, boshlanish ekrani o'sha yerda va ikki yo'l bor: Registon (erkin haydash) va Poyga. oyin.rejim: 'registon' | 'poyga' (ekransiz ochilganda doim 'poyga')
  const REGISTONDA = !!oyin.registon && bormi('tanlash') && bormi('registon-kirish'), TANLASH_NOMI = REGISTONDA ? 'tanlash' : 'tanlash';
  const MODULLAR = [bormi('model') ? 'model' : 'model', ...qosh('tag'), ...qosh('xarita'), TANLASH_NOMI, 'effekt', 'tovush', ...qosh('radio'), ...qosh('qorovul'), 'suv', ...(shahar.kocha ? qosh('kabina') : qosh('yaqin')), ...qosh('piyoda'), ...(shahar.kocha ? QOR ? qosh('kocha-qor.f4') : [] : qosh('qor')), ...(shahar.kocha ? qosh('kocha') : []), ...qosh('vaqt'), ...qosh('tosiqlar'), ...qosh('tiqildi'), ...qosh('geympad'), ...qosh('sharpa'), ...(REGISTONDA ? qosh('registon-kirish') : [])], modullar = [], modulHolati = {};
  // oyin.pauza(true/false): o'yin sinov hoshiyasisiz to'xtab turadi (fizika yurmaydi, kadr chizilaveradi); oyin.escBand = true: Esc tanlash qatoriga qaytarmaydi
  let pauzada = false;
  oyin.escBand = false; oyin.pauza = v => { const y = !!v; if (y === pauzada) return pauzada; pauzada = y; if (y) window.dispatchEvent(new Event('blur')); acc = 0; hodisa.chiq('pauza', { bor: y }); return pauzada; };
  Object.defineProperty(oyin, 'pauzada', { get: () => pauzada });
  const escToski = () => window.addEventListener('keydown', e => { if (oyin.escBand && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  const chaqir = (tur, dt, faqat) => {      // faqat: bitta modul (ochilishda birinchi kadri bittalab)
    for (const m of faqat ? [faqat] : modullar) {
      if (!m[tur]) continue;
      try { m.r[tur](dt); } catch (x) { m[tur] = false; modulHolati[m.nom] = `xato (${tur}): ` + (x && x.message || x); console.warn(`Modul ${m.nom}.${tur} xato berdi va o'chirildi`, x); }
    }
  };
  async function modullarniUla() {
    for (const nom of MODULLAR) {
      if (nom === TANLASH_NOMI) escToski();
      try {
        const m = await import(`./${nom}.js`); if (nom === TANLASH_NOMI && m.TANLASH) { m.TANLASH.birinchi = BIRINCHI; m.TANLASH.tartib = ['damas', 'matiz', 'nexia1', 'nexia2']; }      // baland Damas ekranda eng chapda tursin: W bosilgach kamera yoyi mashinaning ekrandagi o'ng yonidan aylanadi, o'ngida Damas turgan Matiz to'silib qolardi. tanlash.js dagi tartib eski sahifalarniki
        const ula = m.ula || nom === 'kabina' && (o => { const k = m.kabinaQur(o); o.yaqin = { kabina: k }; return k; });      // piyoda.js kabinani oyin.yaqin.kabina dan topadi
        if (typeof ula !== 'function') { modulHolati[nom] = 'ula() yo\'q'; continue; }
        const r = await kutib(ula(oyin));      // fayli kelayotgan bo'lsa kutiladi (sekin internet): faqat hech narsa kelmay qolsa tashlab ketiladi
        if (r === 'kech') { modulHolati[nom] = 'kech'; console.warn(`Modul ${nom}: fayli kelmayapti, kutilmaydi`); continue; }
        if (r && (typeof r.kadr === 'function' || typeof r.qadam === 'function')) modullar.push({ nom, r, kadr: typeof r.kadr === 'function', qadam: typeof r.qadam === 'function' });
        modulHolati[nom] = r ? 'ulandi' : 'bo\'sh';
      } catch (x) { modulHolati[nom] = 'xato: ' + (x && x.message || x); console.warn(`Modul ${nom} yuklanmadi, o'yin usiz ochiladi`, x); }
      await nafasKerak();
    }
  }

  // ---------- rasm o'lchami ----------
  let majburiy = null;
  if (par.has('olcham')) { const m = /^(\d{2,5})x(\d{2,5})$/.exec(par.get('olcham')); if (m) majburiy = [+m[1], +m[2]]; }
  const olchamYangila = () => {
    let w, h;
    if (majburiy) [w, h] = majburiy;
    else { const dpr = Math.min(window.devicePixelRatio || 1, SIFAT.pikselNisbat); w = Math.max(2, Math.round(window.innerWidth * dpr)); h = Math.max(2, Math.round(window.innerHeight * dpr)); }
    shahar.olcham(w, h);
    canvas.classList.toggle('majburiy', !!majburiy);
  };
  window.addEventListener('resize', olchamYangila);
  olchamYangila();

  // ---------- o'yin holati ----------
  const kir = { gaz: 0, tormoz: 0, rul: 0, stsepleniye: 0, qolTormoz: 0 };
  let simVaqt = 0, qadamN = 0, avtoYoq = par.get('avto') === '1', toxtagan = false, yaqinK = 0, chetMasofa = 0, chetS = 0, sekinS = 0, yolakda = false, qayerdan = 0;      // oxirgi ko'chirilgandan beri: yo'lakka kelganmi, undan necha metr naridan boshlagan (kamida YOLAK.chetda)
  // «R ↺» belgisi holati (o'yin vaqtida, fizika qadamida hisoblanadi). tiq.bor: mashina biror narsaga urilgan yoki tiralgan
  // va hali oldinga erkin yurib ketmagan. belgi.otkazildi: navbatdagi darvoza sanalmay ortda qolgan.
  const tiq = { bor: false, zarba: 0, erkin: 0 }, belgi = { qaytish: false, otkazildi: false, yonalish: false };      // yonalish: poyga paytida yo'lakdan uzoqda, faqat darvoza tomonga strelka
  const belgiTikla = () => { tiq.bor = false; tiq.zarba = mashina.st.toqnashuv; tiq.erkin = 0; chetS = sekinS = qayerdan = 0; yolakda = false; belgi.qaytish = belgi.otkazildi = belgi.yonalish = false; };
  const joyga = j => { mashina.qoy(j.x, j.y, j.yon); mashina.chiz(1, 0); kamera.tikla(mashina.kor); avto.tikla(j.x, j.y); yaqinK = j.k === undefined ? yolak.yaqin(j.x, j.y) : j.k; belgiTikla(); };
  const boshidan = () => { poyga.boshidan(); joyga(poyga.startJoyi()); };
  const erkin = () => oyin.rejim === 'registon';      // Registonda erkin haydash: soat ham, darvoza ham sanalmaydi
  const qaytar = () => { joyga(erkin() && oyin.registonJoyi ? oyin.registonJoyi() : poyga.qaytishJoyi()); hodisa.chiq('qaytdi'); };
  oyin.joyga = joyga; oyin.boshidan = boshidan;
  // «qaytdi»: mashina boshqa joyga ko'chirildi (R; Esc: tanlash qatori). Yo'lakdagi o'rni o'sha zahoti yangidan topiladi: eski o'rnidan
  // o'lchansa «uzoqda» soati bekorga yurib, to'g'ri ketayotgan mashinaga «R ↺» chiqarardi.
  hodisa.on('qaytdi', () => { yaqinK = yolak.yaqin(mashina.h.x, mashina.h.y); belgiTikla(); });

  let qadamOldi = null;      // sinov: har fizika qadamidan oldin chaqiriladi (klaviatura haydovchisi shu yerda klavish bosadi)
  function fizika() {
    if (qadamOldi) qadamOldi();
    if (avtoYoq) { avto.boshqar(mashina.h, kir); kir.qolTormoz = 0; } else boshqaruv.oqi(kir, mashina.h.aylanish);
    if (boshqaruv.qaytishSoraldimi()) qaytar();
    if (avtoYoq || qadamOldi || boshqaruv.kodBormi()) poyga.p.yordamli = true;      // kod boshqargan aylanish "eng yaxshi vaqt"ga yozilmaydi
    const h = mashina.h, x0 = h.x, y0 = h.y;
    mashina.qadam(QADAM, kir, simVaqt);
    T.tosiq.qadam(QADAM);                                         // urilgan turgan mashinalar siljiydi
    const otdi = erkin() ? null : poyga.qadam(QADAM, x0, y0, h.x, h.y);            // null, 'start', 'nazorat' yoki 'aylanish'
    if (otdi) {
      if (otdi === 'aylanish') aylanishKorsat = 2.6;
      if (otdi === 'nazorat') hisobS = BELGI.hisobSoniya;
      if (poyga.p.farq !== null) { farqSon = poyga.p.farq; farqS = otdi === 'aylanish' ? aylanishKorsat : BELGI.farqSoniya; }      // marrada natija bilan birga turadi
      hodisa.chiq('darvoza', { n: otilgani(), jami: poyga.soni - 1, tur: otdi });
    }
    // yo'lakning qayerida va undan qancha uzoqda
    yaqinK = yolak.yaqin(h.x, h.y, yaqinK, 40);
    chetMasofa = Math.hypot(h.x - yolak.x[yaqinK], h.y - yolak.y[yaqinK]);
    // yo'lakdan uzoqda: soat uzoqlashgandan yuradi, yo'lakka qaytib kelguncha nolga tushmaydi (belgi bir chiqishda bir marta ko'rinadi)
    // Tanlash qatori yo'lakdan 45 m dan uzoqda: yo'lakka hali kelmagan mashina boshlagan joyidan ham uzoqlashsagina sanaladi, aks holda sahnadan endi chiqqan yoki chorrahada aylanib yurgan odamga bekorga «R ↺» chiqadi
    if (chetMasofa < BELGI.chetQaytdi) yolakda = true; if (!qayerdan) qayerdan = Math.max(YOLAK.chetda, chetMasofa);
    chetS = chetMasofa > (yolakda ? YOLAK.chetda : qayerdan + BELGI.chetQaytdi) || chetS > 0 && chetMasofa > BELGI.chetQaytdi ? chetS + QADAM : 0;
    // urilgan yoki tiralgan: oldinga erkin yurib ketmaguncha eslab qolinadi (tugma bosilgan-bosilmaganiga bog'liq emas)
    if (h.tegyapti || mashina.st.toqnashuv !== tiq.zarba) { tiq.bor = true; tiq.zarba = mashina.st.toqnashuv; tiq.erkin = 0; }
    else if (tiq.bor) { tiq.erkin = h.vf > BELGI.erkinTezlik ? tiq.erkin + QADAM : 0; if (tiq.erkin > BELGI.erkinSoniya) tiq.bor = false; }
    if (h.agdarilgan) { tiq.bor = true; tiq.erkin = 0; }             // yonboshiga yiqilgan: to'xtagach «R ↺» chiqadi
    sekinS = h.tezlik < BELGI.sekin ? sekinS + QADAM : 0;
    // navbatdagi darvoza sanalmay ortda qolgan (yo'lak bo'yicha undan o'tib ketilgan)
    const p = poyga.p, L = yolak.uzunlik, otgan = ((yaqinK * yolak.qadam - yolak.nazorat[p.keyingi].s) % L + L) % L;
    belgi.otkazildi = p.boshlandi && chetMasofa < BELGI.otkazishChet && otgan > BELGI.otkazish && otgan < L / 2;
    belgi.yonalish = !avtoYoq && p.boshlandi && chetMasofa > (belgi.yonalish ? BELGI.chetQaytdi : BELGI.nishonChet);
    if (erkin()) belgi.otkazildi = belgi.yonalish = false;
    const uzoqlashdi = !erkin() && chetS > BELGI.chetSoniya && chetS < BELGI.chetSoniya + BELGI.chetKorinish;
    belgi.qaytish = !avtoYoq && (uzoqlashdi || tiq.bor && sekinS > BELGI.tiqSoniya || belgi.otkazildi);
    simVaqt += QADAM; qadamN++;
    chaqir('qadam', QADAM);
  }

  // ---------- ekrandagi ko'rsatkichlar (haydash paytida gap yo'q, faqat qisqa sonlar) ----------
  // Rekorddan farq: soatning chap yonida, darvozadan o'tgach BELGI.farqSoniya. Ham belgisi, ham rangi aytadi: «−0,4» yashil (oldinda), «+0,7» qizil (orqada). Rekord bo'lmasa chiqmaydi
  const farqBelgi = document.createElement('span'), farqUslub = document.createElement('style'); farqBelgi.id = 'farq';
  farqUslub.textContent = '#farq { position: absolute; right: calc(100% + 8px); top: 50%; transform: translateY(-50%); padding: 3px 12px 5px; border-radius: 12px; background: var(--glass); border: 1px solid var(--line); font-size: 27px; font-weight: 700; white-space: nowrap; color: ' + BELGI.farqRang[1] + '; } #farq.old { color: ' + BELGI.farqRang[0] + '; } #farq:empty { display: none; }';
  document.head.append(farqUslub); $('vaqt-blok').append(farqBelgi);
  const el = { farq: farqBelgi, tezlik: $('tezlik'), vaqt: $('aylanish-vaqti'), nazorat: $('nazorat'), eng: $('eng-yaxshi'), klavish: $('klavish'), qaytish: $('qaytish-belgi'), burilish: $('burilish'), nishon: $('nishon'), qoralama: $('qoralama'), motor: $('motor'), uzatma: $('uzatma') };
  const yoy = $('yoy');
  $('yoy-qizil').setAttribute('stroke-dasharray', `0 ${BELGI.qizil * 100} 100`);
  document.documentElement.style.setProperty('--otdi', BELGI.hisobSoniya + 's');
  // Nusxa holati (holat.json): tekshirilmagan nusxaning boshlanish ekranida «Qoralama: tekshirilmagan» turadi.
  // Fayl bo'lmasa, o'qilmasa yoki boshqa nusxaniki bo'lsa: tekshirilmagan deb hisoblanadi.
  let nusxa = { nusxa: VERSIYA, tekshirilgan: false }, qoralama = true;
  fetch(new URL('./holat.json', import.meta.url), { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => {
    if (j && j.nusxa === VERSIYA) { nusxa = j; qoralama = j.tekshirilgan !== true; }
    $('qoralama-nusxa').textContent = [nusxa.nusxa, nusxa.v].filter(Boolean).join(' · ');
  }).catch(() => {});
  const korsatilgan = {};
  const yoz = (k, matn) => { if (korsatilgan[k] !== matn) { korsatilgan[k] = matn; el[k].textContent = matn; } };
  const sinf = (k, nom, bor) => { const kalit = k + '.' + nom; if (korsatilgan[kalit] !== bor) { korsatilgan[kalit] = bor; el[k].classList.toggle(nom, bor); } };
  const vaqtMatn = t => { const d = Math.floor(t * 10 + 1e-6), m = Math.floor(d / 600); return m + ':' + String(Math.floor(d / 10) % 60).padStart(2, '0') + '.' + d % 10; };
  // shu aylanishda o'tilgan darvozalar soni (start chizig'i sanalmaydi)
  const otilgani = () => { const p = poyga.p; return p.boshlandi ? (p.keyingi === 0 ? poyga.soni - 1 : p.keyingi - 1) : 0; };
  // yurdi: haydash boshlangan (tanlash sahnasiga qaytilsa yana yo'q); royxatS: shundan beri o'tgan vaqt; hisobS: hisoblagich kattalashib turgan vaqt
  let yurdi = false, royxatS = 0, hisobS = 0, farqS = 0, farqSon = 0;      // farqS: rekorddan farq yana shuncha soniya ko'rinadi
  let aylanishKorsat = 0, burilishHolat = 0, tormozBur = null, nishonGrad = null;   // burilishHolat: 0 yo'q, ±1 strelka, ±2 tormoz (musbat = o'ngga)
  function korsatkich(dt) {
    const p = poyga.p, h = mashina.h;
    yoz('tezlik', String(Math.round(h.tezlik * 3.6)));
    // motor: aylanish yoyi va uzatma belgisi. Tanlash sahnasida ham ko'rinadi: stsepleniye bosib gaz berilganda javobi shu
    const ayl = Math.min(1, Math.max(0, h.aylanish / mashina.S.engYuqoriAyl)), foiz = Math.round(ayl * 200) / 2;
    if (foiz !== korsatilgan.foiz) { korsatilgan.foiz = foiz; yoy.setAttribute('stroke-dasharray', foiz + ' 200'); }
    sinf('motor', 'qizil', ayl > BELGI.qizil);
    yoz('uzatma', kir.stsepleniye > 0.5 || h.uzatma === 0 ? 'N' : h.uzatma < 0 ? 'R' : String(h.uzatma));
    // aylanish tugaganda natija bir necha soniya ushlab turiladi, keyin soat yana yuradi
    aylanishKorsat = Math.max(0, aylanishKorsat - dt);
    yoz('vaqt', vaqtMatn(aylanishKorsat > 0 && p.oxirgi !== null ? p.oxirgi : p.vaqt));
    sinf('vaqt', 'yangi', aylanishKorsat > 0);
    farqS = Math.max(0, farqS - dt); const f10 = farqS > 0 ? Math.min(9999, Math.round(Math.abs(farqSon) * 10)) : -1;      // soniyaning o'ndan birida; -1: ko'rinmaydi
    if (f10 >= 0) sinf('farq', 'old', farqSon < 0 || f10 === 0); yoz('farq', f10 < 0 ? '' : (f10 === 0 ? '' : farqSon < 0 ? '−' : '+') + Math.floor(f10 / 10) + ',' + f10 % 10);
    yoz('nazorat', otilgani() + '/' + (poyga.soni - 1));
    sinf('nazorat', 'start', p.keyingi === 0);                 // son oldidagi П navbatdagi darvozaning rangida: start va marra sariq, qolgani moviy
    hisobS = Math.max(0, hisobS - dt); sinf('nazorat', 'otdi', hisobS > 0);
    yoz('eng', p.engYaxshi !== null ? '★ ' + vaqtMatn(p.engYaxshi) : '');
    // Boshlanishdagi gap va tugmalar ro'yxati: tanlash sahnasida va mashina joyidan qo'zg'almaguncha doim turadi, haydash boshlangach yana
    // BELGI.royxatSoniya. «Qoralama: tekshirilmagan» faqat boshlanish ekranida: haydash boshlanishi bilan yo'qoladi.
    const sahnada = document.body.classList.contains('tanlash');
    if (sahnada) yurdi = false; else if (avtoYoq || h.tezlik > BELGI.yurdi) yurdi = true;
    royxatS = yurdi ? royxatS + dt : 0;
    sinf('klavish', 'yoq', avtoYoq || royxatS > BELGI.royxatSoniya);
    sinf('qoralama', 'yoq', !qoralama || yurdi || !sahnada && boshqaruv.tegildimi());
    // «R ↺» so'nganda ham, poyga paytida yo'lakdan uzoqda darvoza tomonga kichik strelka qoladi (yol: faqat strelka)
    const nishonBor = belgi.otkazildi || belgi.yonalish;
    sinf('qaytish', 'yoq', !belgi.qaytish && !belgi.yonalish);
    if (belgi.qaytish || belgi.yonalish) sinf('qaytish', 'yol', !belgi.qaytish);
    // darvoza qaysi tomonda ekanini ko'rsatadigan strelka (mashina yo'nalishiga nisbatan)
    sinf('nishon', 'yoq', !nishonBor);
    if (nishonBor) {
      const d = yolak.nazorat[p.keyingi], a = Math.atan2(d.y - mashina.kor.y, d.x - mashina.kor.x) - mashina.kor.yon;
      const grad = Math.round(-a * 180 / Math.PI / 5) * 5;       // CSS da musbat burchak soat mili bo'yicha
      if (grad !== nishonGrad) { nishonGrad = grad; el.nishon.style.transform = `rotate(${grad}deg)`; }
    }
    // keskin burilishdan oldin strelka (tayyorgarlik); tormozlash vaqti kelganda oltin rangga o'tadi
    const B = YOLAK.burilish, v = mashina.h.vf;
    let bur = null, tormozla = false;
    // Bir lahzada bitta belgi: «R» yoki darvoza strelkasi chiqqanda burilish strelkasi yo'q. Start chizig'idan oldin ham yo'q: tanlash qatori
    // yo'lakning oxirgi burilishi yonida turadi, u yerdan start darvozasigacha yo'l to'g'ri.
    if (yolak.ekranStrelka !== false && p.boshlandi && chetMasofa < 25 && v > 3 && !belgi.qaytish && !belgi.yonalish) {      // Kulolonda belgi yo'lning o'zida: ekran strelkasi yo'q
      const korin = Math.max(B.enKam, v * B.oldindan);
      for (const c of yolak.burilishlar) {
        const ichi = ((c.choqqi - c.k + yolak.soni) % yolak.soni) * yolak.qadam;                    // kirishdan cho'qqigacha
        const kirishgacha = ((c.choqqi - yaqinK + yolak.soni) % yolak.soni) * yolak.qadam - ichi;   // manfiy: burilish ichida
        if (kirishgacha > korin || kirishgacha < -ichi) continue;
        bur = c;
        // oltin rang bir marta yongach, tezlik burilish tezligiga tushmaguncha o'chmaydi (chegarada miltillamasin)
        tormozla = tormozBur === c ? v > c.tezlik + 0.3 : v > c.tezlik + 1 && v * v - c.tezlik * c.tezlik > 2 * B.tormoz * Math.max(kirishgacha - 4, 0);
        break;
      }
    }
    tormozBur = bur && tormozla ? bur : null;
    burilishHolat = bur ? (tormozla ? 2 : 1) * (bur.ong ? 1 : -1) : 0;
    sinf('burilish', 'yoq', !bur);
    if (bur) { sinf('burilish', 'chap', !bur.ong); sinf('burilish', 'tormoz', tormozla); }
  }

  // ---------- kadr ----------
  let oxirgi = performance.now(), acc = 0, kadrN = 0, oxirgiMs = 0, ortachaMs = 16.7, oxirgiManba = 'raf', kodMs = 0, kodOrtachaMs = 0;
  const oyna = new Float32Array(300); let oynaN = 0;
  const kutuvchilar = [];
  // Kamera mashinaning o'rtasiga qaraydi: yonboshiga og'gan mashinaning o'rtasi g'ildiraklar orasidan chetga chiqadi (fizika joyi o'zgarmaydi)
  const kKor = { x: 0, y: 0, yon: 0, h: 0, qop: 0 };
  const kameraKor = () => {
    const k = mashina.kor; if (!k.ogish) return k;
    const S = mashina.S, a = Math.abs(k.ogish), d = Math.sign(k.ogish) * (S.izEni / 2 * (1 - Math.cos(a)) + S.balandlik * 0.45 * Math.sin(a));      // o'ngga musbat
    kKor.x = k.x + Math.sin(k.yon) * d; kKor.y = k.y - Math.cos(k.yon) * d; kKor.yon = k.yon; kKor.h = k.h; kKor.qop = k.qop; return kKor;
  };
  // oraliq: brauzerning oldingi kadridan beri o'tgan vaqt (ms). O'lchovga faqat shu yoziladi: taymer kadri uni bo'lib yubormaydi.
  function kadr(now, manba, oraliq = 0) {
    const ishBoshi = performance.now();
    let xom = (now - oxirgi) / 1000;
    if (xom < 0) xom = 0;
    oxirgi = now;
    const dt = Math.min(xom, 0.25);
    if (!toxtagan && !pauzada) {
      acc += dt;
      let n = 0;
      while (acc >= QADAM && n < 40) { fizika(); acc -= QADAM; n++; }
      if (acc >= QADAM) acc = 0;
    }
    mashina.chiz(toxtagan || pauzada ? 1 : acc / QADAM, pauzada ? 0 : dt);
    kamera.yangila(kameraKor(), mashina.h.vf, dt);
    poyga.kadr(toxtagan || pauzada ? 0 : dt, mashina.kor, mashina.h.vf);
    // yo'lakdan qancha uzoqda (ko'rsatkich va qaytish belgisi uchun)
    yaqinK = chetMasofa > 60 && (kadrN & 31) === 0 ? yolak.yaqin(mashina.h.x, mashina.h.y) : yolak.yaqin(mashina.h.x, mashina.h.y, yaqinK, 40);
    chetMasofa = Math.hypot(mashina.h.x - yolak.x[yaqinK], mashina.h.y - yolak.y[yaqinK]);
    chaqir('kadr', dt);
    shahar.kadrOldi(dt);
    shahar.chiz();
    oxirgiMs = manba === 'raf' ? oraliq : xom * 1000; oxirgiManba = manba;
    if (manba === 'raf' && oraliq > 0) { ortachaMs += (oxirgiMs - ortachaMs) * 0.05; oyna[oynaN++ % oyna.length] = oxirgiMs; }
    korsatkich(toxtagan || pauzada ? 0 : dt);
    kodMs = performance.now() - ishBoshi; kodOrtachaMs += (kodMs - kodOrtachaMs) * 0.05;
    yozuvchi.kadr(oxirgiMs, manba, yaqinK * yolak.qadam); yozuvchi.chizildi(renderer.info.render, kodMs);
    kadrN++;
    for (let i = kutuvchilar.length - 1; i >= 0; i--) if (--kutuvchilar[i].n <= 0) kutuvchilar.splice(i, 1)[0].hal();
  }
  const kadrKut = n => new Promise(hal => kutuvchilar.push({ n, hal }));
  // Tinch holat: mashina turibdi, hech kim boshqarmayapti. Brauzer kadrlari o'tkazib yuboriladi, sahna pastdagi taymer bilan siyrak chiziladi.
  let oxirgiFaollik = performance.now(), tinch = false;
  const uygot = () => { oxirgiFaollik = performance.now(); };
  for (const h of ['keydown', 'pointerdown', 'touchstart']) window.addEventListener(h, uygot, true);
  const tinchmi = now => SIFAT.tinchSoniya > 0 && now - oxirgiFaollik > SIFAT.tinchSoniya * 1000 && mashina.h.tezlik === 0
    && !avtoYoq && !qadamOldi && !boshqaruv.kodBormi() && !kutuvchilar.length;
  let rafOldin = 0;
  uzilganda = () => { toxtagan = true; if (oyin.tovush) oyin.tovush.soqov(true); };
  const raf = now => {
    if (uzildi) return;
    requestAnimationFrame(raf);
    const oraliq = rafOldin ? now - rafOldin : 0; rafOldin = now;
    tinch = tinchmi(performance.now());
    if (!tinch) kadr(now, 'raf', oraliq);
  };
  // Brauzer kadr bermay qo'ysa (varaq oldinda emas), o'yin taymer bilan yuradi: sinov osilib qolmaydi.
  setInterval(() => { const now = performance.now(); if (window.__oyin && window.__oyin.tayyor && now - oxirgi > 250 && !uzildi) kadr(now, 'taymer'); }, 100);      // ochilguncha chizilmaydi: tayyor bo'lmagan shader sahifani 8 s qotirardi

  // ---------- o'lchov va surat ----------
  // Chizish narxi: n kadr ketma-ket chiziladi va videokarta tugatishi kutiladi. Ekran tezligiga bog'liq emas.
  function olchov(n = 20) {
    const gl = renderer.getContext(), px = new Uint8Array(4);
    for (let i = 0; i < 3; i++) { shahar.kadrOldi(0); shahar.chiz(); }      // isitish: birinchi kadrlar o'lchovga kirmaydi
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t0 = performance.now();
    for (let i = 0; i < n; i++) { shahar.kadrOldi(0); shahar.chiz(); }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const ms = (performance.now() - t0) / n, info = renderer.info.render;
    return { ms: yaxlit(ms), kadr: n, w: canvas.width, h: canvas.height, uchburchak: info.triangles, chaqiriq: info.calls };
  }
  // Suratni diskka saqlash: SINOV.suratQabul manzilida mahalliy server ishlab turgan bo'lishi kerak (ixtiyoriy, faqat ishlab chiquvchiga).
  async function surat(nom, manzil = SINOV.suratQabul) {
    shahar.kadrOldi(0); shahar.chiz();
    const blob = await new Promise(hal => canvas.toBlob(hal, 'image/png'));
    const javob = await fetch(manzil + '?name=' + encodeURIComponent(nom), { method: 'POST', body: blob });
    return { ok: javob.ok, holat: javob.status, nom, bayt: blob.size, w: canvas.width, h: canvas.height, javob: await javob.text() };
  }
  // O'lchov natijasini (JSON) shu yo'l bilan diskka saqlash: nom faqat kichik lotin harfi, raqam, chiziqcha va .json
  async function saqla(nom, malumot, manzil = SINOV.suratQabul) {
    const javob = await fetch(manzil + '?name=' + encodeURIComponent(nom), { method: 'POST', body: new Blob([JSON.stringify(malumot, null, 1)], { type: 'application/json' }) });
    return { ok: javob.ok, holat: javob.status, nom, javob: await javob.text() };
  }
  const videokarta = () => { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'noma\'lum'; } catch (x) { return 'noma\'lum'; } };
  const sharoit = () => ({
    rasm: [canvas.width, canvas.height], oyna: [window.innerWidth, window.innerHeight], pikselNisbat: window.devicePixelRatio, majburiyOlcham: !!majburiy,
    mashina: mashina.kalit, korinish: document.visibilityState, fokus: document.hasFocus(), kunVaqti, sifat: { ...SIFAT }, videokarta: videokarta(), brauzer: navigator.userAgent,
    sahna: { ...shahar.son, toqnashuvQirralari: T.son.qirra, toqnashuvPoligonlari: T.son.poligon },
  });

  // «Manbalar» oynasi (samarqand/js/relyef/manba.js yasaydi): mustaqil o'yin ekani
  { const m = $('manbalar'); if (m && !m.textContent.includes('Mustaqil')) { const b = document.createElement('b'), p = document.createElement('p'); b.textContent = 'Mashinalar'; p.textContent = MUSTAQIL; m.append(b, p); } if (m && shahar.kocha && shahar.kocha.son.daraxtManba) { const b = document.createElement('b'), p = document.createElement('p'); b.textContent = 'Daraxtlar'; p.textContent = "Daraxtlarning joyi va bo'yi: Meta va World Resources Institute, CHMv2 (CC BY 4.0)"; m.append(b, p); } }

  // ---------- birinchi kadr ----------
  boshidan();
  await bosqich('Mashina ulanmoqda', 0.91);
  await modullarniUla();
  for (const [nom, sinfi] of [['vaqt', 'vaqt-bor'], ['radio', 'radio-bor']]) document.body.classList.toggle(sinfi, modulHolati[nom] === 'ulandi');      // klavishlar ro'yxatidagi T va K qatorlari faqat moduli ulanganda ko'rinadi (index.html)
  // Shaderlar va birinchi kadr parda ostida, bo'laklarga bo'lib tayyorlanadi (ochilish.js). Parda ochilganda hamma narsa joyida turadi
  const V = gpuNavbat(renderer.getContext()), IC = shahar.kocha && shahar.kocha.ichki;
  rangda = true; await bosqich(RANG, 0.93);
  // Ekrandagi yozuvlar shaderlar tayyorlanayotganda, parda ostida chizib qo'yiladi: parda salgina shaffof (ko'zga bilinmaydi), aks holda brauzer yopiq turgan narsani chizmaydi
  // Haydash ko'rsatkichlari ham (index.html, .isit). Aks holda W bosilgan kadrda birinchi marta chizilib, ikki yadroli kompyuterda ekranni 0,8 s to'xtatardi
  const HT = document.documentElement; HT.classList.remove('yuk'); $('yuklash').style.opacity = 0.99; HT.classList.add('isit');
  if (oyin.xarita && oyin.xarita.kichikChiz) try { for (let i = 0; i < 3; i++) { await nafas(); oyin.xarita.kichikChiz(0.1); } } catch (x) { /* kichik xarita haydash boshlanganda chiziladi */ }      // boshlanish ekranida u chizilmaydi: birinchi chizilishi W bosilgan kadrga to'g'ri kelardi
  shahar.kadrOldi(0);
  const shader = await SH.tugat(), soni = () => renderer.info.programs.length, qadamlar = [['shader', soni()]]; rangda = false; HT.classList.remove('isit'); if (oyin.tovush && oyin.tovush.holatOqi) oyin.tovush.holatOqi();      // tovush birinchi so'rovda yo'l yuzasi jadvallarini quradi: parda ostida o'tsin
  await bosqich('Shahar chizilmoqda', 0.97);
  mashina.chiz(1, 0); kamera.yangila(kameraKor(), mashina.h.vf, 0); shahar.kadrOldi(0); camera.updateMatrixWorld();
  if (IC) { IC.dar.yangila(camera, true); IC.ot.yangila(camera.position); }      // daraxt va o't: chiziladiganlari ro'yxati (kocha/oyin.js da kadr boshida olinadi)
  if (IC) { for (const n of ['y', 'yXom', 'o', 'u', 'm']) { renderer.setRenderTarget(IC.soya[n].rt); renderer.clear(); } renderer.setRenderTarget(null); }      // soya xaritalari bo'sh holda yaratiladi: aks holda birinchi chizishda shader ularni topmaydi. Haqiqiysi pastdagi to'liq kadrda
  const isitildi = await isit({ scene, camera, chiz: () => { if (IC) IC.tasvir.chiz(scene, camera, 0); else shahar.chiz(); }, keyin: () => V.kut() }); qadamlar.push(['isit', soni()]);
  if (oyin.model && oyin.model.aksBolib) await oyin.model.aksBolib(() => V.kut());
  shahar.kadrOldi(0); shahar.chiz(); await V.kut(); qadamlar.push(['toliq', soni()]);
  for (const m of [...modullar]) { chaqir('kadr', 0, m); await nafasKerak(30); }
  await V.kut();
  qadamlar.push(['modul', soni()]);
  kadr(performance.now(), 'taymer'); await V.kut();
  if (oyin.tanlash && oyin.tanlash.isitSalom) { const tikla = oyin.tanlash.isitSalom(); for (let i = 0; i < 6; i++) { oxirgi = performance.now() - 16; kadr(performance.now(), 'taymer'); await nafas(); } tikla(); await V.kut(); }      // birinchi salom (nom, fara) parda ostida bir marta o'tadi
  const ravonligi = await ravon(() => { oxirgi = performance.now(); kadr(oxirgi, 'taymer'); });
  await bosqich('Tayyor', 1);
  belgilar.push(['tayyor', Math.round(performance.now())]);
  const yuklanish = { ms: Math.round(performance.now()), bosqichlar: belgilar, shader, isitildi, ravon: ravonligi, dasturlar: qadamlar, hajm: window.__yuk && window.__yuk.hisob() };
  oxirgi = performance.now();
  requestAnimationFrame(raf);
  $('yuklash').style.opacity = ''; $('yuklash').classList.add('tayyor');

  // ---------- qolgani parda ochilgandan keyin, haydash ustidan ----------
  // Tartibi: ko'chaning kadr tashqarisidagi shakllari (yaqinidan), yashirin effektlar, ko'chaning kech guruhlari (kocha.qolgani). oyin.qolgani.foiz(): 0..1, boshlanish ekrani P (poyga) uchun shuni kutadi
  const fon = { boshi: Math.round(performance.now()), oxiri: 0, qadam: [], iz: SH.kechIz }, belgiF = n => fon.qadam.push([n, Math.round(performance.now()) - fon.boshi]);
  oyin.qolgani = { foiz: () => fon.oxiri ? 1 : shahar.kocha && shahar.kocha.qolganiFoiz ? shahar.kocha.qolganiFoiz() : 1, fon };
  (async () => {
    const birKadr = () => kadrKut(1), joy = () => [mashina.h.x, mashina.h.y], KQ = shahar.kocha && shahar.kocha.qolgani, shaklKadr = async () => { await kadrKut(1); await V.kut(); }; await kadrKut(12);
    belgiF('shakl ' + await isitFonda({ scene, joy, kadr: shaklKadr })); await SH.qolgani(birKadr, KQ ? 600 : 1e9); belgiF('effekt 1');
    if (KQ) { await KQ(joy); belgiF("ko'cha"); await isitFonda({ scene, joy, kadr: shaklKadr }); await SH.qolgani(birKadr); belgiF('effekt 2'); }
    fon.oxiri = Math.round(performance.now());
  })().catch(x => { console.warn('fonda tayyorlash to\'xtadi', x); fon.oxiri = Math.round(performance.now()); });

  const sinov = sinovQur({
    SINOV, VERSIYA, KLAVISH, yolak, mashina, poyga, avto, yozuvchi, yuklanish, sharoit, olchov, kadrKut, boshidan,
    avtoYoq: v => { avtoYoq = !!v; if (v) { sinovBelgi(); avto.tikla(mashina.h.x, mashina.h.y); } },
    qadamOldi: f => { qadamOldi = f; if (f) sinovBelgi(); },
    qoy: s => joyga(yolak.joy(s)),
    simVaqt: () => simVaqt,
    chetda: () => { const k = yolak.yaqin(mashina.h.x, mashina.h.y); return Math.hypot(mashina.h.x - yolak.x[k], mashina.h.y - yolak.y[k]); },
    olchamQoy: (w, h) => { majburiy = [w, h]; olchamYangila(); },
  });

  // ---------- window.__oyin: sinov va tekshiruv shu orqali ishlaydi ----------
  window.__oyin = {
    versiya: VERSIYA, tayyor: true, muz: MUZ, yuklanish,
    // Mashina va poyga holati (birliklar: metr, soniya, m/s; yon: gradus, 0 = sharq, 90 = shimol).
    holat() {
      const h = mashina.h, p = poyga.p;
      return {
        x: yaxlit(h.x), y: yaxlit(h.y), yon: yaxlit(h.yon * 180 / Math.PI, 1), tezlik: yaxlit(h.tezlik), kmh: yaxlit(h.tezlik * 3.6, 1), oldinga: yaxlit(h.vf), yonga: yaxlit(h.vl),
        rul: yaxlit(h.rul), gaz: yaxlit(h.gaz), tegyapti: h.tegyapti,
        // fizika 2: g'ildirak burchagi, aylanish tezligi (o'ngga musbat), dum burchagi, og'ish (gradus, o'ngga musbat), yon va bo'ylama tezlanish (g), g'ildirak yuklari (statik ulush)
        fizika: { rulGradus: yaxlit(h.burchak * 180 / Math.PI, 1), aylTezlik: yaxlit(-(h.aylTezlik || 0) * 180 / Math.PI, 1), dum: yaxlit((h.dumBurchak || 0) * 180 / Math.PI, 1), ogish: yaxlit((h.ogish || 0) * 180 / Math.PI, 1), agdarilgan: !!h.agdarilgan, yonG: yaxlit(h.aYon / 9.81), boyG: yaxlit(h.aBoy / 9.81), yuk: (h.yuk || []).map(v => yaxlit(v)) },
        rejim: oyin.rejim, mashina: mashina.kalit, gazKuch: FIZIKA.gazKuch, oyoq: FIZIKA.gazRulda,
        // motor: ayl/daq, 0..1, -1..5, 0 uzilgan .. 1 ulangan; sirpanish 0..1
        motor: { aylanish: Math.round(h.aylanish), nisbat: yaxlit(h.aylanishNisbat), uzatma: h.uzatma, stsepleniye: yaxlit(h.stsepleniye), ochgan: h.ochgan, gazPedal: yaxlit(h.gazPedal), tormozPedal: yaxlit(h.tormozPedal), sirpanish: { old: yaxlit(h.sirpanish.old), orqa: yaxlit(h.sirpanish.orqa), yon: yaxlit(h.yonSirpanish) }, ochish: mashina.st.ochish },
        yolak: { s: yaxlit(yaqinK * yolak.qadam, 1), chetda: yaxlit(chetMasofa, 1), uzunlik: yaxlit(yolak.uzunlik, 1), burilishBelgisi: burilishHolat },
        nazorat: { keyingi: p.keyingi, otilgan: p.otilgan, soni: poyga.soni },
        aylanish: { boshlandi: p.boshlandi, vaqt: yaxlit(p.vaqt, 3), soni: p.aylanish, oxirgi: p.oxirgi === null ? null : yaxlit(p.oxirgi, 3), engYaxshi: p.engYaxshi === null ? null : yaxlit(p.engYaxshi, 3), farq: p.farq === null ? null : yaxlit(p.farq, 3), farqBelgi: korsatilgan.farq || '', jarima: p.jarima ? { ...p.jarima } : null, oxirgiJarima: p.oxirgiJarima || null },
        toqnashuv: { soni: mashina.st.toqnashuv, engKuchli: yaxlit(mashina.st.engKuchli), ichkariKirish: mashina.st.ichkari, bordyur: mashina.st.bordyur },
        masofa: yaxlit(mashina.st.masofa, 1), oyinVaqti: yaxlit(simVaqt, 3), qadam: qadamN, avto: avtoYoq, toxtagan,
        kirish: { ...kir }, klavishlar: boshqaruv.bosilganlar(), yolda: h.yolda,
        // ekrandagi belgilar: qaytish = «R ↺», otkazildi = darvoza tomonga strelka, urilgan = urilish eslab qolingan, sinov = sinov varag'i hoshiyasi
        belgi: { qaytish: belgi.qaytish, otkazildi: belgi.otkazildi, urilgan: tiq.bor, sinov: sinovda, qoralama,
          // yonalish: faqat darvoza tomonga strelka; royxat: boshlanishdagi gap va tugmalar ro'yxati ko'rinadi; uzatma: ekrandagi belgi (1-5, R, N);
          // yoy: aylanish yoyi, %; darvozaNuri: 0..1
          yonalish: belgi.yonalish, royxat: !korsatilgan['klavish.yoq'], uzatma: korsatilgan.uzatma, yoy: korsatilgan.foiz, darvozaNuri: yaxlit(poyga.nuri()) },
      };
    },
    get nusxa() { return { ...nusxa, qoralama }; },
    // Boshqaruvni kod bilan berish: { gaz: 0..1, tormoz: 0..1, rul: -1..1, stsepleniye: 0..1 (1 = pedal bosilgan), qolTormoz: 0..1 (1 = tortilgan), qaytish: true }. null: klaviaturaga qaytadi.
    boshqar(v) { if (v) sinovBelgi(); boshqaruv.kod(v); },
    avto(v) { avtoYoq = !!v; if (v) { sinovBelgi(); avto.tikla(mashina.h.x, mashina.h.y); } },
    qaytar, boshidan() { sinovBelgi(); boshidan(); },
    // Boshqa mashina: 'damas', 'matiz', 'nexia1', 'nexia2', 'quti'. Mashina joyida turib almashadi. Topilmasa false.
    mashinaTanla(kalit) { sinovBelgi(); return mashina.sozla(kalit); },
    // Mashinani xaritaning istalgan joyiga qo'yish (yon: gradus) yoki yo'lak bo'yicha s metrga.
    qoy(x, y, yonGradus = 0) { sinovBelgi(); mashina.qoy(x, y, yonGradus * Math.PI / 180); mashina.chiz(1, 0); kamera.tikla(mashina.kor); avto.tikla(x, y); yaqinK = yolak.yaqin(x, y); belgiTikla(); },
    qoyS(s) { sinovBelgi(); joyga(yolak.joy(s)); },
    toxtat(v = true) { if (v) sinovBelgi(); toxtagan = !!v; },
    // Sinov uchun: o'yin vaqtini kadr kutmasdan oldinga surish. Haqiqiy fizika qadami ishlaydi (darvoza, belgilar ham hisoblanadi).
    // v berilsa boshqaruv shu bo'ladi ({ gaz, tormoz, rul } yoki null: klaviatura). Oldin toxtat(true) qilinsa, kadrlar aralashmaydi.
    ilgarila(soniya = 1, v) { sinovBelgi(); if (v !== undefined) boshqaruv.kod(v); const n = Math.max(1, Math.round(soniya / QADAM)); for (let i = 0; i < n; i++) fizika(); mashina.chiz(1, 0); poyga.kadr(n * QADAM, mashina.kor, mashina.h.vf); korsatkich(n * QADAM); return n; },
    // Kadr vaqti: oxirgi kadr, sirg'aluvchi o'rtacha va oxirgi 300 tagacha kadr bo'yicha hisob (faqat brauzer kadrlari).
    kadr() {
      const n = Math.min(oynaN, oyna.length); let jami = 0, eng = 0;
      for (let i = 0; i < n; i++) { jami += oyna[i]; if (oyna[i] > eng) eng = oyna[i]; }
      return {
        oxirgiMs: yaxlit(oxirgiMs), ortachaMs: yaxlit(ortachaMs), manba: oxirgiManba, soni: kadrN,
        oyna: { soni: n, ortachaMs: n ? yaxlit(jami / n) : null, engYomonMs: yaxlit(eng) },
        kodMs: yaxlit(kodMs), kodOrtachaMs: yaxlit(kodOrtachaMs),      // o'yin kodi bir kadrda protsessorda qancha ishlaydi
        tinch,                                                          // true: tejash holati (mashina turibdi, klavish bosilmagan), kadr siyrak
        rasm: [canvas.width, canvas.height],
      };
    },
    olchov, surat, saqla, sharoit, sinov,
    olcham(w, h) { majburiy = w && h ? [w, h] : null; olchamYangila(); return [canvas.width, canvas.height]; },
    yolak: {
      nom: yolak.nom, uzunlik: yaxlit(yolak.uzunlik, 1), nuqtalar: yolak.nuqtalar, sinfUzunligi: yolak.sinfUzunligi(),
      nazorat: yolak.nazorat.map(d => ({ s: yaxlit(d.s, 1), x: yaxlit(d.x, 1), y: yaxlit(d.y, 1), yarimEn: yaxlit(d.yarim, 1) })),
      burilishlar: yolak.burilishlar.map(b => ({ s: yaxlit(b.s, 1), x: yaxlit(yolak.x[b.choqqi], 1), y: yaxlit(yolak.y[b.choqqi], 1), tomon: b.ong ? 'ong' : 'chap', burchak: b.burchak, kmh: Math.round(b.tezlik * 3.6) })),
    },
    toqnashuv: T.son,
    sozlama,
    modullar: modulHolati,                 // qo'shimcha modullar holati: 'ulandi', 'bo'sh' (ula() null qaytargan), 'xato: ...', 'kech (8 s)'
    f2: window.__f2 || [],                 // ?fizika=2 da .js nusxasi olingan modullar
    yangi: window.__yangi || [],           // ?yangi= bilan almashtirilgan modullar (sinov nusxasi)
    ichki: { scene, camera, renderer, mashina, poyga, yolak, avto, T, shahar, kamera, belgi, tiq, oyin },
  };

  try { sessionStorage.removeItem('oyin-qayta'); } catch (x) { /* saqlash yopiq bo'lsa ham mayli */ }      // index.html, __qaytaOch: sahifa to'liq ochildi
  if (par.get('sinov') === '1') sinov.boshla();
  else if (par.get('sinov') === 'klavish') sinov.boshla({ rejim: 'klavish' });
}

boshla().catch(xato => {
  console.error(xato);
  if (window.__qaytaOch && window.__qaytaOch()) return;      // index.html: fayl olinmagan bo'lishi mumkin, sahifa bir marta o'zi qayta ochiladi
  const s = $('yuk-matn');
  if (s) { s.textContent = 'Xatolik: ' + (xato && xato.message ? xato.message : xato); s.classList.add('xato'); }
  window.__oyin = { tayyor: false, xato: String(xato && xato.stack || xato) };
});
