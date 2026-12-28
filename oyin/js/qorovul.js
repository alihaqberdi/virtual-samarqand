// Virtual Samarqand: o'yin ichidagi qorovul: kadr sekinlashsa, sifatni pog'ona-pog'ona pasaytiradi. Yangi ko'chaning o'z pog'onalari (kocha) bor, zichlik haqiqiy rasmdan hisoblanadi.
// Kompyuter tekshiruvi (index.html ichida) ochilishdan oldin chamalaydi, bu fayl haydash paytidagi haqiqiy kadrni o'lchaydi.
// Qolgan modullar kabi ula(oyin) beradi va { kadr(dt) } qaytaradi: asosiy.js dagi MODULLAR ro'yxatida turadi, boshqa joyga tegmaydi.
// - Faqat mashina yurayotgandagi kadrlar sanaladi. Sekundiga QOROVUL.kadr dan kam bo'lsa, sifat bir pog'ona tushadi: rasm zichligi, uzoqdagi soya, ko'rinish masofasi.
// - Yuklash, parda ochilgandan keyingi birinchi QOROVUL.ochilish soniya, varaq ko'rinmagan vaqt, to'xtab turish va bir martalik uzilish sanalmaydi.
// - Tushgan sifat shu ochilishda qaytib ko'tarilmaydi. Natija brauzerda qoladi: keyingi kirishda o'yin shu pog'onadan, ko'rinishni odam o'zi tanlamagan va karta kuchsiz bo'lsa, yengil ko'rinishda ochiladi (tekshiruv.js o'qiydi).

export const QOROVUL = {
  kadr: 25, engKam: 20,           // sekundiga: shundan kam bo'lsa sifat tushadi; eng pastki pog'onada ham engKam dan kam bo'lsa, bitta yozuv chiqadi
  tezlik: 1.5,                    // m/s: mashina shundan tez yurayotganda sanaladi
  ochilish: 3,                    // s: parda ochilgandan keyin shuncha vaqt sanalmaydi (birinchi kadrlarda dastur va rasmlar hali kelayotgan bo'ladi)
  fonda: 60,                      // s: ko'chaning qolgani fonda tayyorlanayotganda shuncha vaqt umuman sanalmaydi. Undan keyin ham tugamagan bo'lsa, sifat tushishi mumkin, lekin natija eslab qolinmaydi: bu kompyuterning haqiqiy tezligi emas
  kutish: 0.3,                    // s: yurib ketgandan va sifat almashgandan keyin shuncha vaqt sanalmaydi
  oyna: 1.3, engKamKadr: 5,       // s, dona: bitta o'lchov; haydashning birinchi `bosh` soniyasida
  bosh: 5, keyin: 8,              // s: undan keyin oyna uzunroq (haydayverib qizigan noutbuk uchun)
  yozuv: 7,                       // s
  // Pog'onalar, har biri oldingisining ustiga. zichlik: rasm zichligi shuncha barobar; soyaHar: uzoqdagi soyalar har nechta kadrda bir yangilanadi; soyaOlcham: soya
  // xaritasining tomoni; soyaUzoq, masofa: m, shundan narida soya (shahar) chizilmaydi, tuman ham shunga moslanadi
  toliq: [{ zichlik: 0.75, soyaHar: 4 }, { zichlik: 0.75, soyaOlcham: 1024, soyaUzoq: 220 }, { zichlik: 0.75, masofa: 1300 }],
  // Yangi ko'cha: three ning soyasi va tumani u yerda yo'q. ao: burchak qorayishi (undan oldingi chuqurlik bosqichi bilan birga: hamma narsa ikki marta chiziladi), o'chsa rasm sal yassiroq, kadr ancha yengil
  kocha: [{ zichlik: 0.8 }, { zichlik: 0.8, ao: false }, { zichlik: 0.8 }],
  yengil: [{ zichlik: 0.8, masofa: 1300 }, { zichlik: 0.8, masofa: 800 }],
  engMayda: 0.42,                 // rasm zichligi shundan pastga tushmaydi: undan narida yo'l ko'rinmay qoladi
};

export async function ula(oyin) {
  const { shahar, sozlama, mashina, renderer } = oyin, SIFAT = sozlama.SIFAT, T = window.__tekshiruv || {}, csm = shahar.csm, nurlar = csm && csm.lights || [];
  const rejim = T.rejim || (SIFAT.soyaKaskad > 1 ? 'toliq' : 'yengil'), pogonalar = QOROVUL[rejim === 'toliq' && shahar.kocha ? 'kocha' : rejim], kun = 864e5;
  const holat = window.__qorovul = { rejim, pogona: 0, kadr: null, oynalar: [], yozuv: false, boshidan: 0, fonda: 0 };      // fonda: ko'cha tayyorlanayotgan paytda tushgan pog'onalar (eslab qolinmaydi)
  const fonda = () => !!(oyin.qolgani && !oyin.qolgani.fon.oxiri);      // asosiy.js: ko'chaning qolgani hali tayyorlanyaptimi (tugaganda yoki xato bo'lganda oxiri qo'yiladi)
  let har = 0, n = 0;

  // ---------- pog'ona ----------
  function tushir() {
    const p = pogonalar[holat.pogona++];
    if (p.soyaHar && nurlar.length > 1) { har = p.soyaHar; for (let i = 1; i < nurlar.length; i++) { nurlar[i].shadow.autoUpdate = false; nurlar[i].shadow.needsUpdate = true; } }
    if (p.soyaOlcham && csm.shadowMapSize > p.soyaOlcham) { csm.shadowMapSize = p.soyaOlcham; for (const l of nurlar) { l.shadow.mapSize.set(p.soyaOlcham, p.soyaOlcham); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } l.shadow.needsUpdate = true; } }
    if (p.soyaUzoq && csm.maxFar > p.soyaUzoq) csm.maxFar = p.soyaUzoq;
    const tuman = shahar.scene.fog;
    if (p.masofa && tuman && tuman.isFogExp2 && shahar.camera.far > p.masofa) { shahar.camera.far = p.masofa; tuman.density = Math.max(tuman.density, 1.9 / p.masofa); const u = shahar.env && shahar.env.U && shahar.env.U.fogDensity; if (u) u.value = tuman.density; }
    if (p.ao === false && shahar.kocha && shahar.kocha.SOZ) shahar.kocha.SOZ.ao = false;
    // Zichlik chizilayotgan rasmning o'zidan olinadi: yangi ko'cha katta oynada rasmni 2,3 million pikselda cheklaydi (kocha/oyin.js), sozlamadagi son undan katta bo'lsa, uni kamaytirish hech narsa qilmasdi
    const c = renderer.domElement, bor = Math.sqrt(c.width * c.height / Math.max(1, window.innerWidth * window.innerHeight));
    SIFAT.pikselNisbat = Math.max(QOROVUL.engMayda, Math.min(window.devicePixelRatio || 1, SIFAT.pikselNisbat, bor) * p.zichlik);
    window.dispatchEvent(new Event('resize'));      // asosiy.js rasm o'lchamini, shahar soya va kamera chegaralarini shu yerda qaytadan hisoblaydi
  }

  // ---------- keyingi kirish uchun ----------
  const oqi = () => { try { return JSON.parse(localStorage.getItem(T.kalit)) || {}; } catch (x) { return {}; } };
  function esla() {
    if (!T.kalit || !T.karta || fonda()) return;
    const s = oqi(); (s.haqiqiy ||= {})[rejim] = { kadr: Math.round(holat.kadr), pogona: Math.max(0, holat.pogona - holat.fonda), kun: Date.now() };
    try { localStorage.setItem(T.kalit, JSON.stringify(s)); } catch (x) { }
  }
  // Odamning tanloviga (s.tanlov) bu fayl tegmaydi, faqat taklif qiladi. Kuchli kartada (T.kuchli, index.html) oldingi past son ishlatilmaydi: o'sha payt karta boshqa dastur bilan band bo'lgan, qaytadan o'lchanadi
  { const h = T.kalit && (oqi().haqiqiy || {})[rejim]; if (h && !(T.kuchli && rejim === 'toliq') && Date.now() - h.kun < (T.SOZ ? T.SOZ.saqlash : 7) * kun) { while (holat.pogona < Math.min(h.pogona, pogonalar.length)) tushir(); holat.boshidan = holat.pogona; } }

  // ---------- yozuv: chap yuqorida, radio belgisining tagida. To'liq ko'rinishda: taklif oynachasi va G tugmasi (index.html) ----------
  function yozuv() {
    if (holat.yozuv) return; holat.yozuv = true;
    if (rejim === 'toliq' && T.taklif) { T.taklif("O'yin sekin yuryapti. Yengil ko'rinish tezroq"); return; }
    const e = document.createElement('div'); e.id = 'sekin-yozuv'; e.setAttribute('role', 'status');
    e.style.cssText = 'position: fixed; left: 16px; top: 72px; z-index: 4; max-width: min(300px, calc(100vw - 32px)); padding: 9px 13px 10px; border-radius: 12px; border: 1px solid rgba(232, 192, 110, 0.6); background: rgba(9, 17, 38, 0.82); color: #f4f0e6; font: 600 16px/1.35 "Segoe UI", system-ui, sans-serif; pointer-events: none; transition: opacity 0.6s;';
    e.textContent = "O'yin sekin yuryapti. Boshqa varaq va dasturlarni yopib ko'ring";
    document.body.appendChild(e); setTimeout(() => { e.style.opacity = 0; setTimeout(() => e.remove(), 700); }, QOROVUL.yozuv * 1000);
  }

  // ---------- o'lchov ----------
  let ochildi = 0, oldin = 0, tinish = QOROVUL.kutish, yurgan = 0, jami = 0, uzun = false, saqlandi = false; const d = [];
  const tozala = () => { oldin = 0; jami = 0; d.length = 0; tinish = QOROVUL.kutish; };
  document.addEventListener('visibilitychange', tozala); window.addEventListener('resize', () => { if (!d.length) return; tozala(); });
  const SEK = /^(\d+)(:0)?$/.exec(new URLSearchParams(location.search).get('sek') || ''), boshRasm = renderer.domElement.width * renderer.domElement.height;      // SINOV: ?sek=60 har kadrni 60 ms ga cho'zadi (rasm maydalashsa kamayadi), ?sek=60:0 maydalashsa ham kamaymaydi
  return {
    kadr() {
      if (SEK) { const t = performance.now() + +SEK[1] * (SEK[2] ? 1 : renderer.domElement.width * renderer.domElement.height / boshRasm); while (performance.now() < t); }      // SINOV
      if (har) { n++; for (let i = 1; i < nurlar.length; i++) if ((n + i) % har === 0) nurlar[i].shadow.needsUpdate = true; }
      if (!ochildi) { if (window.__oyin && window.__oyin.tayyor) ochildi = performance.now(); return; }
      if (performance.now() - ochildi < QOROVUL.ochilish * 1000) return;
      if (fonda() && performance.now() - ochildi < QOROVUL.fonda * 1000) { if (oldin) tozala(); return; }      // ko'chaning qolgani fonda tayyorlanyapti (asosiy.js): shu paytdagi sekinlik kompyuterning haqiqiy tezligi emas
      if (document.hidden || oyin.pauzada || mashina.h.tezlik < QOROVUL.tezlik) { if (oldin) tozala(); return; }
      const t = performance.now(), o = oldin ? t - oldin : 0; oldin = t; if (!o) return;
      yurgan += o / 1000; if (tinish > 0) { tinish -= o / 1000; return; }
      d.push(o); jami += o / 1000;
      if (jami < (uzun ? QOROVUL.keyin : QOROVUL.oyna) || d.length < QOROVUL.engKamKadr) return;
      const jamiN = d.sort((a, b) => a - b).length, orta = d[jamiN >> 1]; while (d.length > jamiN * 0.7 && d[d.length - 1] > orta * 3) d.pop();      // bir martalik uzilishlar tashlanadi: o'rtachasidan uch barobar uzun kadrlar, ko'pi bilan o'ndan uchi
      const kadr = holat.kadr = 1000 * d.length / d.reduce((a, b) => a + b, 0); holat.oynalar.push([+yurgan.toFixed(1), holat.pogona, +kadr.toFixed(1), renderer.domElement.width, renderer.domElement.height]); if (holat.oynalar.length > 40) holat.oynalar.shift();
      tozala(); oldin = performance.now(); if (kadr >= QOROVUL.kadr) tinish = 0;
      if (kadr < QOROVUL.kadr && holat.pogona < pogonalar.length) { if (fonda()) holat.fonda++; tushir(); esla(); uzun = false; }
      else { uzun = yurgan >= QOROVUL.bosh; if (kadr < QOROVUL.engKam) yozuv(); if (!saqlandi && yurgan >= QOROVUL.bosh && !fonda()) { saqlandi = true; esla(); } }
    },
  };
}
