// Tiqilib qolganda chiqish yo'li. O'yinchi gaz bosib turibdi, mashina esa 2 soniyadan beri joyidan qo'zg'almayapti (devor, daraxt), yoki mashina
// yonboshida to'xtab yotibdi (1 soniya): ekranda klavish rasmi va kichik rasmcha chiqadi, gap yo'q. Mashina qo'zg'alishi bilan yo'qoladi.
//   tumshug'i tiralgan: S (orqaga) va R (qaytarish);  orqasi tiralgan: W (oldinga) va R;  yonboshida yoki narigi tomoni ham yopiq bo'lsa: faqat R
// Narigi tomoni ochiqligi fizikaning o'z to'siq tekshiruvi bilan o'lchanadi (bosh()): S ko'rsatilsa, u chindan chiqaradi.
// Chiqmaydi: gaz bosilmagan bo'lsa (o'zi to'xtagan odam), stsepleniye yoki qo'l tormozi bosiq bo'lsa (joyida gaz berish), motor o'chgan va starter ishlayotganda,
// tanlash sahnasida, pauzada, startdan oldingi sanoqda (oyin.sanoq rost bo'lsa).
// Ulanishi: modullar ro'yxatiga 'tiqildi' (asosiy.js: MODULLAR, maydon.js: model, effekt, tovush yoniga). Shahardagi eski «R ↺» belgisi (0,7 soniyada chiqadi)
// shu belgi turgan paytda yashirinadi: bir vaqtda bitta belgi.
// O'yinchi strelkalar bilan haydasa, S o'rnida ↓ chiqadi; pult bilan haydasa geympad.js bergan tugma nomi (oyin.belgiTugma).
// Boshlanishdagi klavishlar qatoriga C «qo'l tormozi» ham shu yerdan qo'shiladi: sinovda yangi odam bu klavishni topolmagan.
export const TIQILDI = {
  soniya: 2,          // s: gaz bosilgan holda shuncha vaqt joyida tursa
  yotgan: 1,          // s: yonboshida to'xtaganidan keyin (ko'r sinovchi ag'angach nima qilishni bilmagan)
  joyida: 0.5,        // m: shu doiradan chiqmasa joyida turibdi (g'ildiragi aylanib, sal surilib tursa ham)
  qozgaldi: 1.2,      // m/s: bundan tez yursa qo'zg'algan (g'ildirak joyida aylanayotgani hisobga kirmaydi: mashinaning o'z tezligi)
  joy: 2.4,           // m: narigi tomonda shuncha bo'sh joy bo'lsa S (yoki W) ham ko'rsatiladi
  gaz: 0.3,           // pedal (0..1) shundan ko'p bosilsa gaz bosilgan
  turadi: 5,          // s: belgi chiqqach gaz qo'yib yuborilsa, yana shuncha turadi (o'yinchi qarab, klavishni topib ulgursin)
};
const RASM = {        // tepadan ko'ringan mashina (tumshug'i tepada) va strelka
  orqaga: '<svg viewBox="0 0 30 40" aria-hidden="true"><rect x="8" y="2" width="14" height="22" rx="4.5"/><path d="M11 9.5h8M15 28v9M10.5 32.8L15 37.4L19.5 32.8"/></svg>',
  oldinga: '<svg viewBox="0 0 30 40" aria-hidden="true"><rect x="8" y="16" width="14" height="22" rx="4.5"/><path d="M11 23.5h8M15 12V3M10.5 7.2L15 2.6L19.5 7.2"/></svg>',
  qaytish: '<svg viewBox="0 0 30 40" aria-hidden="true"><path d="M5.6 15.5A11.2 11.2 0 1 0 12.5 9.4M13.8 3.2L8.4 10.4L16.6 14.2"/></svg>',
};

// Boshlanish ekranidagi bitta gap: tanlangan mashinaning o'z hunari (joyi va shrifti index.html dagi, matni shu yerdan). [W]: klavish. Ro'yxatda yo'q mashinada (Nexia 1) index.html dagi gapning o'zi turadi
export const GAP = {
  matiz: "Burilishda [W] ni qo'yib yuboring: burilish torayadi",
  nexia2: "Burilishda [W] ni qo'yib yuboring: burilish torayadi",
  damas: "Tez burilsa ikki g'ildirakda ko'tariladi: rulni qo'yib yuboring, qaytadi",
};

export async function ula(oyin) {
  const { mashina, hodisa } = oyin, T = TIQILDI, lang = { x: NaN, y: NaN };
  const uslub = document.createElement('style');
  uslub.textContent = `#tiqildi { position: fixed; left: 50%; top: 92px; transform: translateX(-50%); display: flex; align-items: center; gap: 22px; padding: 9px 18px; border-radius: 16px; background: rgba(60, 20, 10, 0.72); border: 1px solid rgba(232, 192, 110, 0.7); color: var(--gold); transition: opacity 0.25s; pointer-events: none; z-index: 3; }
    #tiqildi.yoq { opacity: 0; } #tiqildi span { display: flex; align-items: center; gap: 8px; } #tiqildi span[hidden] { display: none; }
    #tiqildi kbd { min-width: 44px; height: 44px; font-size: 24px; background: rgba(255, 255, 255, 0.16); border-width: 2px; }
    #tiqildi svg { width: 33px; height: 44px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
    #qaytish-belgi.tiqildi { opacity: 0; transition: none; }
    @media (max-width: 1399px), (max-height: 860px) { #klavish:not(.yoq) ~ #tiqildi { top: 212px; } }
    @media (max-width: 700px) { #tiqildi { top: 78px; padding: 6px 12px; gap: 14px; } #tiqildi kbd { min-width: 34px; height: 34px; font-size: 18px; } #tiqildi svg { width: 26px; height: 34px; } #klavish:not(.yoq) ~ #tiqildi { top: 340px; } }`;
  document.head.appendChild(uslub);
  const el = document.createElement('div'); el.id = 'tiqildi'; el.className = 'yoq soya'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<span class="yur"><kbd></kbd><i style="display:contents"></i></span><span class="qayt"><kbd></kbd>${RASM.qaytish}</span>`;
  const eski = document.getElementById('qaytish-belgi'), taxta = document.getElementById('raqam'); if (eski) eski.before(el); else document.body.appendChild(el);
  const yur = el.querySelector('.yur'), yurK = yur.querySelector('kbd'), yurR = yur.querySelector('i'), qaytK = el.querySelector('.qayt kbd');

  // Klavishlar qatori: C «R» dan oldin. Oraliqlar sal zichlashadi, qator 842 pikselli oynada ham bitta bo'lib qoladi
  const qator = document.querySelector('#klavish .royxat'), rK = qator && [...qator.children].find(q => { const k = q.querySelector('kbd'); return k && k.textContent === 'R'; });
  if (rK && !qator.querySelector('.qol-tormozi')) {
    const q = document.createElement('span'), k = document.createElement('kbd'); k.textContent = 'C'; q.className = 'qol-tormozi'; q.append(k, " qo'l tormozi"); qator.insertBefore(q, rK);
    uslub.textContent += ' @media (max-width: 1399px) { #klavish .royxat { gap: 6px 9px; padding: 6px 10px; } }';
  }
  const gap = document.querySelector('#klavish .gap'), gapAsl = gap && [...gap.childNodes];
  if (gap) {
    const almashtir = () => { const m = GAP[mashina.kalit]; gap.replaceChildren(...(m ? m.split(/\[(.+?)\]/).map((q, i) => { if (i % 2 === 0) return q; const k = document.createElement('kbd'); k.textContent = q; return k; }) : gapAsl)); };
    almashtir(); hodisa.on('mashina', almashtir);
  }

  // O'yinchi qaysi klavishlar bilan haydayapti: belgida o'shalar ko'rinadi
  let strelka = false;
  window.addEventListener('keydown', e => { if (/^Arrow/.test(e.code)) strelka = true; else if (/^Key[WASD]$/.test(e.code)) strelka = false; }, true);
  const tugma = () => oyin.belgiTugma || (strelka ? { orqaga: '↓', oldinga: '↑', qaytish: 'R' } : { orqaga: 'S', oldinga: 'W', qaytish: 'R' });

  // Mashina shu turishidan to'g'ri orqaga (yo = -1) yoki oldinga (1) necha metr yura oladi: chetidagi uch doira va kuzovning o'zi 0,2 m dan surib ko'riladi
  const teg = {};
  function bosh(yo) {
    const M = oyin.T, h = mashina.h, S = mashina.S; if (!M || !M.doiraTek) return T.joy;
    const c = Math.cos(h.yon), s = Math.sin(h.yon), L = S.uzunlik / 2, E = S.en / 2, r = 0.35, o = yo * (L - r);
    for (let d = 0.4; d < T.joy + 0.01; d += 0.2) {
      const x = h.x + c * yo * d, y = h.y + s * yo * d;
      for (let n = -1; n < 2; n++) { const px = x + c * o - s * n * (E - r), py = y + s * o + c * n * (E - r); if (M.ichidami(px, py) || (M.doiraTek(px, py, r, teg) && teg.chuqur > 0.06)) return d - 0.2; }
      if (M.qutiTek && M.qutiTek(x, y, c, s, L, E, teg) && teg.chuqur > 0.06) return d - 0.2;
    }
    return T.joy;
  }

  // tur: null, 'old' (tumshug'i tiralgan), 'orqa' yoki 'faqat' (faqat R); t: joyida turgan vaqt; qol: gaz qo'yib yuborilgach belgi yana qancha turadi
  let tur = null, t = 0, qol = 0, tomon = 1, band = true, hal = false;
  const tozala = () => { tur = null; t = 0; hal = false; };
  function qadam(dt) {
    if (band) { tozala(); return; }
    const h = mashina.h, mt = mashina.ichki.mt, yot = h.agdarilgan;
    if (h.tezlik > T.qozgaldi || !(Math.hypot(h.x - lang.x, h.y - lang.y) < T.joyida)) { lang.x = h.x; lang.y = h.y; tozala(); return; }
    const y = h.uzatma < 0 ? -1 : 1; if (y !== tomon) { tomon = y; t = 0; hal = false; }                                    // S bosildi: belgi qo'zg'alguncha turadi, yangisi noldan sanaladi
    const gaz = !yot && h.gazPedal > T.gaz && !mt.pedal && h.qolTormoz < 0.3;
    if (yot || gaz) { if (!h.ochgan || yot) t += dt; } else { t = 0; hal = false; if (tur && (qol -= dt) <= 0) tur = null; }
    if (t < (yot ? T.yotgan : T.soniya)) return;
    qol = T.turadi; if (!hal) { hal = true; tur = yot || bosh(-y) < T.joy - 0.01 ? 'faqat' : y < 0 ? 'orqa' : 'old'; }
  }
  let korindi = null, eskiYoq = false, yozildi = '';
  function kadr() {
    band = document.body.classList.contains('tanlash') || !!oyin.pauzada || !!oyin.sanoq; if (band && tur) tozala();
    if (tur) {
      const k = tugma(), yozuv = `${tur} ${k.orqaga} ${k.oldinga} ${k.qaytish}`;
      if (yozuv !== yozildi) { yozildi = yozuv; yur.hidden = tur === 'faqat'; if (tur !== 'faqat') { yurK.textContent = tur === 'old' ? k.orqaga : k.oldinga; yurR.innerHTML = tur === 'old' ? RASM.orqaga : RASM.oldinga; } qaytK.textContent = k.qaytish; }
    }
    const e = tur !== null || mashina.h.agdarilgan; if (eski && e !== eskiYoq) { eskiYoq = e; eski.classList.toggle('tiqildi', e); }      // yonboshida eskisi umuman chiqmaydi: bitta belgi
    if ((tur !== null) === korindi) return; korindi = tur !== null;
    if (korindi) {                                                                                              // sinov maydonidagi raqamlar taxtasini yopmasin
      const r = taxta && getComputedStyle(taxta).display !== 'none' ? taxta.getBoundingClientRect() : null, b = el.getBoundingClientRect();
      el.style.left = r && r.right > (innerWidth - b.width) / 2 && r.bottom > b.top ? `${Math.round((r.right + innerWidth) / 2)}px` : '';
    }
    el.classList.toggle('yoq', !korindi);
  }
  hodisa.on('qaytdi', () => { lang.x = NaN; tozala(); });
  const modul = { qadam, kadr, bosh, tozala, holat: () => ({ tur, t, tomon, band }) }; oyin.tiqildi = modul;
  return modul;
}
