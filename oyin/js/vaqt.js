// Kecha-kunduz: T tugmasi haydab ketayotganda vaqtni almashtiradi: kunduz, shom, tun, yana kunduz. Tanlov brauzerda eslab qolinadi.
// Birinchi ochilishda Samarqanddagi haqiqiy quyoshga qaraladi (samarqand/js/kocha/vaqt.js, boshVaqt): quyosh 6 gradusdan baland bo'lsa kunduz, -6 va 6 orasida shom, pastda tun.
// Manzildagi ?vaqt=kun|shom|tun (yoki soat, ?vaqt=21) hammasidan ustun, eslab ham qolinmaydi. Sinov: &soat=T19:00 (Samarqand vaqti).
// Yangi ko'chada almashish silliq, shaharning o'zi qiladi: shahar.kocha.vaqt.qoy(nom).
// Yengil ko'rinish (&kocha=0, eski ko'cha) doim kunduz: tuni hali yaroqsiz. Modul ulanmaydi: tugmasi ham, ko'rsatmadagi qatori ham chiqmaydi (vaqt-bor), eslab qolingan tanlov hisobga olinmaydi. T bosilsa yoki ?vaqt=tun|shom bo'lsa: to'liq ko'rinish taklifi.
const NOM = { kun: 'Kunduz', shom: 'Shom', tun: 'Tun', oltin: 'Quyosh botishi' }, SOAT = { kun: 15, shom: 18.4, tun: 21.5 }, YOZUV = 1.4;      // SOAT: eski ko'cha uchun; YOZUV: s, nomi ekranda turadigan vaqt
// Yulduzcha o'rniga rasm: quyosh, ufqdagi quyosh, oy
const RASM = { kun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M4 20l3-3M17 7l3-3"/>', shom: '<path d="M5 16a7 7 0 0 1 14 0M1 16h22M6 20h12M12 3v3M3 8l2.4 2M21 8l-2.4 2"/>', tun: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>' };

export async function ula(oyin) {
  const S = oyin.shahar; if (!S || typeof S.vaqtQoy !== 'function') return null;
  if (!S.kocha) {      // yengil ko'rinish: T bosilsa yoki manzilda ?vaqt=tun|shom bo'lsa, to'liq ko'rinish taklif qilinadi (oynachasi index.html da)
    S.vaqtQoy(SOAT.kun); const taklif = () => { const T = window.__tekshiruv; if (T && T.taklif) T.taklif("Tun va shom to'liq ko'rinishda"); };
    window.addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && !oyin.pauzada) taklif(); });
    if (/^(tun|shom|oltin)$/.test(new URLSearchParams(location.search).get('vaqt') || '')) taklif(); return null;
  }
  const KV = S.kocha && S.kocha.vaqt, Y = KV ? KV.modul : await import('../../samarqand/js/kocha/vaqt.js'), par = new URLSearchParams(location.search); if (!Y.boshVaqt || (S.kocha && !KV)) return null;      // shahar hali eski nusxada: T ishlamaydi, o'yin ochilaveradi
  let nom = KV ? KV.nom() : Y.boshVaqt(par); if (!KV && !(par.has('vaqt') && isFinite(parseFloat(par.get('vaqt')))) && SOAT[nom]) S.vaqtQoy(SOAT[nom]);

  const uslub = document.createElement('style'); uslub.textContent = `
    #vaqt-tugma { position: fixed; left: 16px; top: 68px; display: flex; align-items: center; gap: 6px; min-height: 44px; margin: 0; padding: 0 10px; border-radius: 12px; border: 1px solid var(--line); background: var(--glass); color: var(--ink); cursor: pointer; opacity: 0.8; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
    #vaqt-tugma.yoq { opacity: 0; pointer-events: none; transition: opacity 0.4s; } #vaqt-tugma kbd { min-width: 0; height: 26px; font-size: 13px; }
    #vaqt-tugma button { display: none; align-items: center; justify-content: center; gap: 7px; min-height: 42px; margin: 0; padding: 0; border: 0; border-radius: 9px; background: none; color: inherit; font: 600 16px/1 var(--ui); cursor: pointer; } @media (max-width: 700px) { #vaqt-tugma { top: 76px; } }
    #vaqt-tugma button.hozir { display: flex; } #vaqt-tugma svg { width: 22px; height: 22px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; } #vaqt-tugma button span { display: none; }
    body.tanlash #vaqt-tugma { opacity: 1; gap: 4px; padding: 3px 4px 3px 10px; background: rgba(9, 17, 38, 0.72); } body.tanlash #vaqt-tugma.yoq { opacity: 0; } body.tanlash #vaqt-tugma kbd { margin-right: 4px; }
    body.tanlash #vaqt-tugma button { display: flex; min-height: 44px; min-width: 44px; padding: 0 11px; } body.tanlash #vaqt-tugma button span { display: inline; }
    body.tanlash #vaqt-tugma button:hover { background: rgba(255, 255, 255, 0.12); } body.tanlash #vaqt-tugma button.hozir { background: var(--gold); color: #1b1d22; text-shadow: none; }
    #vaqt-belgi { position: fixed; left: 50%; top: 24%; transform: translateX(-50%); display: flex; align-items: center; gap: 12px; padding: 9px 22px 11px; border-radius: 16px; background: rgba(9, 17, 38, 0.72); border: 1px solid rgba(232, 192, 110, 0.6); color: #fff; font: 600 23px/1.3 var(--ui); opacity: 0; transition: opacity 0.35s; pointer-events: none; z-index: 5; }
    #vaqt-belgi.bor { opacity: 1; } #vaqt-belgi svg { width: 26px; height: 26px; fill: none; stroke: #e8c06e; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }`;
  const el = document.createElement('div'); el.id = 'vaqt-belgi'; el.setAttribute('role', 'status'); document.head.append(uslub); document.body.append(el); let qoldi = 0;
  const korsat = n => { el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${RASM[n] || RASM.shom}</svg><span>${NOM[n]}</span>`; el.classList.add('bor'); qoldi = YOZUV; };
  const qoy = (n, esla = true) => { if (!NOM[n] || (!KV && !SOAT[n])) return nom; nom = n; if (KV) KV.qoy(n); else S.vaqtQoy(SOAT[n]); if (esla) try { localStorage.setItem(Y.XOTIRA, n); } catch (x) { } belgila(); korsat(n); return n; };
  // Tugma: chap yuqorida, radioning tagida. Boshlanish ekranida ochiq: uch tanlov nomi bilan, hozirgisi oltin. Haydashda yig'iq: hozirgi vaqtning rasmi, bosilsa keyingisi
  const T3 = ['kun', 'shom', 'tun'], tg = document.createElement('div'); tg.id = 'vaqt-tugma'; tg.className = 'soya'; tg.setAttribute('role', 'group'); tg.setAttribute('aria-label', 'Kun vaqti');
  tg.innerHTML = '<kbd>T</kbd>' + T3.map(n => `<button type="button" tabindex="-1" data-vaqt="${n}" aria-label="${NOM[n]}"><svg viewBox="0 0 24 24" aria-hidden="true">${RASM[n]}</svg><span>${NOM[n]}</span></button>`).join(''); document.body.insertBefore(tg, document.getElementById('yuklash'));
  const belgila = () => { const h = T3.includes(nom) ? nom : nom === 'oltin' ? 'shom' : 'kun'; for (const b of tg.querySelectorAll('button')) { b.classList.toggle('hozir', b.dataset.vaqt === h); b.setAttribute('aria-pressed', b.dataset.vaqt === h); } };
  tg.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); const b = e.target.closest('button'); if (!document.body.classList.contains('tanlash')) qoy(Y.keyingisi(nom)); else if (b) qoy(b.dataset.vaqt); else if (e.target.closest('kbd')) qoy(Y.keyingisi(nom)); });
  belgila();
  window.addEventListener('keydown', e => {
    if (e.code !== 'KeyT' || e.repeat || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    qoy(Y.keyingisi(nom));
  });
  oyin.vaqt = { nom: () => nom, qoy, band: () => !!(KV && KV.band()), quyosh: (d = new Date()) => +Y.quyoshBalandligi(d).toFixed(2) };
  // Eski ko'chada birinchi T da videokarta 0,7-1,2 s qotardi: birinchi kadrda (yuklanish pardasi ortida) qolgan ikki vaqt bir martadan chizib qo'yiladi
  let isitildi = !!KV; const isit = () => { isitildi = true; for (const n in SOAT) if (n !== nom) { S.vaqtQoy(SOAT[n]); S.kadrOldi(0); S.chiz(); } S.vaqtQoy(SOAT[nom] || parseFloat(par.get('vaqt')) || 15); };
  return { kadr(dt) { tg.classList.toggle('yoq', !!oyin.pauzada); if (!isitildi) isit(); if (qoldi > 0 && (qoldi -= dt) <= 0) el.classList.remove('bor'); } };
}
