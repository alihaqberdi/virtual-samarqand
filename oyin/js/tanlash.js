// Virtual Samarqand, boshlanish ekrani: mashinalar Registon maydonida turadi, orqasida uch peshtoq, pastda ikki yo'l: `W` Registon va `P` Poyga.
// asosiy.js shuni faqat yangi Registon maydoni qurilgan bo'lsa yuklaydi (oyin.registon), aks holda eski tanlash.js (eski sahifalarniki, unga tegilmaydi).
// - Qatorda faqat modeli bor mashinalar turadi. `A` `D`, strelkalar yoki tugmalar qo'shni mashinaga o'tkazadi: fara miltillaydi, kuzov bir cho'kadi, nomi chiqadi, «tanlandi» hodisasi (signal).
// - `W` (Enter, pultda gaz) yoki «Registon»: mashina maydondagi boshlanish joyiga o'tadi, oyin.rejim = 'registon'. `P` yoki «Poyga»: start chizig'iga, oyin.rejim = 'poyga'. Parvoz va maslahat registon-kirish.js da.
//   Stsepleniye (bo'sh joy) bosiq holda `W`: motor joyida guvillaydi, ekran turaveradi.
// - `P` ko'cha hali tayyor bo'lmasa (parda ochilgandan keyingi birinchi soniyalar): «Ko'cha tayyorlanmoqda, 60 %» turadi, tayyor bo'lishi bilan (ko'pi bilan KUT soniyada: qolgan mayda bezak haydash ustidan chiqadi) poyga o'zi boshlanadi. Shu paytda `W` Registonga, `Esc` kutishni bekor qiladi.
// - `Esc` yoki o'ng yuqoridagi tugma: ikkala holatdan ham shu ekranga. Haydash paytida qatordagi mashinalar yo'q (ko'rinmaydi va to'siq emas).
// - ?sinov=, ?avto=1, ?mashina= bilan ochilganda bu ekran yo'q: poyga yo'li, oldingidek. Kod mashinani boshqa joyga qo'ysa (__oyin.qoy, boshidan), ekran o'zi yopiladi, rejim 'poyga'.
// Hodisa: rejim { rejim: 'registon' | 'poyga' | null (shu ekran), marta, kod }.
import * as THREE from 'three';
import { heightAt } from '../../samarqand/js/terrain.js';

export const NUSXA = 'O-094';

// Sozlanadigan sonlar (jonli: __oyin.sozlama.TANLASH; "tartib" va "oraliq" faqat sahifa ochilganda o'qiladi)
export const TANLASH = {
  birinchi: 'matiz',      // sahifa ochilganda shu mashina tanlangan turadi (asosiy.js: sozlama.BIRINCHI)
  tartib: ['damas', 'matiz', 'nexia1', 'nexia2'],   // ekranda chapdan o'ngga; ro'yxatda yo'q, lekin modeli bor mashina oxiriga qo'shiladi
  oraliq: 3.3,            // m: qo'shni mashinalar orasi (markazdan markazgacha)
  ortga: 0.2,             // m: qator birinchi boshlanish joyidan shuncha narida (peshtoqlar tomonda): kameraga joy qolsin, orqasida tomosha maydonchasining devori bor
  qiya: 24,               // gradus: mashina tumshug'i ekranda o'ngga shuncha burilgan: oftob tushgan yon tomoni ham ko'rinadi, kamera esa maydon o'qi bo'ylab to'g'ri qaraydi
  kamera: {
    old: 7,               // m: mashina oldida
    baland: 1.85,         // m: baland Damasning tomi ham ufqdan oshmaydi, peshtoqlar to'silmaydi
    pastga: 3,            // gradus: nigoh shuncha pastga
    yarimEn: 34,          // gradus: yotiq ko'rish burchagining yarmi: uchala peshtoq sig'adi. Tik burchak shundan hisoblanadi, quyidagi chegarada
    burchak: [50, 62],
    chekinish: 0.5,       // m: qo'shniga o'tayotganda kamera ko'pi bilan shuncha orqaga chekinadi
  },
  tez: 12,                // 1/s: qo'shniga o'tish tezligi (12: taxminan yarim soniya)
  boshlanish: 0.9,        // s: sahifa ochilgach birinchi salomgacha (parda ochilib bo'lsin)
  fara: { lahza: [0, 0.27], davom: 0.17, kuch: 4, olcham: 1.15 },     // ikki miltillash: boshlanishi (s), davomi (s), yorug'ligi, shu'la diametri (m)
  chokish: 0.55, ogish: 0.16,   // m/s, rad/s: salomda kuzov shuncha tezlik bilan cho'kadi va haydovchi tomonga og'adi (prujinasi tindiradi)
};

const chek = (v, a, b) => Math.min(b, Math.max(a, v)), yum = t => t * t * (3 - 2 * t), GR = Math.PI / 180;
const OT_KUCHI = 1.35962;                                     // 1 kVt shuncha ot kuchi

const USLUB = `
  body.tanlash #vaqt-blok, body.tanlash #tezlik-blok, body.tanlash #qaytish-belgi, body.tanlash #klavish, body.tanlash #motor, body.tanlash #pedallar, body.tanlash #korinish-belgi, body.tanlash #piyoda-tush, body.tanlash #tiqildi { opacity: 0; pointer-events: none; transition: none; }
  #vaqt-blok, #tezlik-blok { transition: opacity 0.4s; }
  #qoralama { left: auto; right: 16px; top: 16px; bottom: auto; transform: none; padding: 5px 10px 6px; font-size: 13px; text-align: left; } body:not(.tanlash) #qoralama { opacity: 0; transition: none; }      /* o'ng yuqorida: shu ekranda Esc, V va piyoda belgisi yo'q, haydashda ular chiqadi (K-016: pastda uchinchi tugma, chapda T turibdi) */ #qoralama span { font-size: 11px; }
  #tanlash { position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%); display: flex; align-items: center; justify-content: center; gap: 12px 22px; width: max-content; max-width: calc(100vw - 24px); transition: opacity 0.25s; pointer-events: none; }
  #tanlash.yoq { opacity: 0; visibility: hidden; transition: opacity 0.12s, visibility 0.12s; }
  #tanlash .qator, #tanlash .yollar { display: flex; align-items: center; gap: 14px; }
  #tanlash .qator { gap: 8px; padding: 6px 14px 8px; border-radius: 18px; background: rgba(9, 17, 38, 0.66); border: 1px solid var(--line); }
  #tanlash .nom { min-width: 7.4em; text-align: center; font-size: 30px; font-weight: 700; line-height: 1.1; white-space: nowrap; transition: opacity 0.18s, transform 0.28s cubic-bezier(0.2, 0.9, 0.3, 1.2); }
  #tanlash .nom.yoq { opacity: 0; transform: translateY(8px); }
  #tanlash .nom b { display: block; font-weight: 700; }
  #tanlash .nom small { display: block; margin-top: 2px; font-size: 17px; font-weight: 500; opacity: 0.9; }
  #tanlash button { display: flex; align-items: center; gap: 8px; margin: 0; padding: 8px 6px; border: 0; background: none; color: var(--ink); font: inherit; cursor: pointer; pointer-events: auto; touch-action: manipulation; user-select: none; }
  #tanlash button svg { width: 20px; height: 34px; }
  #tanlash.bitta .qator button { display: none; }
  #tanlash .yol { gap: 12px; padding: 11px 24px 11px 14px; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.34); background: rgba(9, 17, 38, 0.72); font-size: 25px; font-weight: 700; line-height: 1; text-shadow: none; transition: transform 0.12s, filter 0.12s; }
  #tanlash .yol:hover { filter: brightness(1.12); transform: translateY(-1px); }
  #tanlash .yol.asosiy { background: var(--gold); border-color: rgba(255, 255, 255, 0.7); color: #1b1d22; box-shadow: 0 3px 18px rgba(4, 8, 20, 0.5); }
  #tanlash .yol.asosiy kbd { background: rgba(27, 29, 34, 0.9); border-color: transparent; color: #fff; }
  /* Ko'rinish tugmasi (K-016, matni va ishi kocha.html dagi tugmaQoy): ikki qatorli */
  #korinish-tugma span { display: grid; gap: 3px; text-align: left; } #korinish-tugma b { display: flex; gap: 4px; font-size: 0.72em; font-weight: 700; } #korinish-tugma i { font-style: normal; padding: 3px 11px 4px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.3); } #korinish-tugma i.bor { background: var(--gold); border-color: transparent; color: #1b1d22; cursor: default; } #korinish-tugma small { font-size: max(13px, 0.52em); font-weight: 500; opacity: 0.85; white-space: nowrap; } #tanlash #korinish-tugma { padding-top: 7px; padding-bottom: 8px; } @media (max-width: 420px) { #tanlash #korinish-tugma { max-width: calc(100vw - 32px); } #korinish-tugma small { white-space: normal; } }
  @keyframes tort { 0% { transform: scale(1); } 40% { transform: scale(1.14); } 72% { transform: scale(0.97); } 100% { transform: scale(1); } } #korinish-tugma.tort { animation: tort 0.9s cubic-bezier(0.35, 0, 0.3, 1); }
  #tanlash-kut { position: fixed; left: 50%; top: 40%; transform: translate(-50%, -50%); width: min(340px, calc(100vw - 32px)); padding: 14px 20px 16px; border-radius: 16px; border: 1px solid rgba(232, 192, 110, 0.6); background: rgba(9, 17, 38, 0.86); text-align: center; font-size: 21px; font-weight: 700; font-variant-numeric: tabular-nums; transition: opacity 0.2s; pointer-events: none; }
  #tanlash-kut.yoq { opacity: 0; } #tanlash-kut i { display: block; height: 5px; margin-top: 11px; border-radius: 3px; background: var(--gold); transform-origin: left; }
  #tanlash-esc { position: fixed; right: 16px; top: 16px; display: flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; gap: 8px; margin: 0; padding: 6px 10px; border-radius: 12px; border: 1px solid var(--line); background: var(--glass); color: var(--ink); font: inherit; cursor: pointer; opacity: 0.8; transition: opacity 0.4s; }
  #tanlash-esc kbd { min-width: 0; height: 26px; font-size: 13px; }
  #tanlash-esc svg { width: 34px; height: 18px; }
  #tanlash-esc.yoq { opacity: 0; pointer-events: none; }
  @media (min-width: 1400px) and (min-height: 861px) { #tanlash { bottom: 34px; gap: 12px 28px; } #tanlash .nom { font-size: 38px; } #tanlash .nom small { font-size: 20px; } #tanlash .yol { padding: 16px 32px 16px 20px; font-size: 33px; } #tanlash .yol kbd { min-width: 44px; height: 44px; font-size: 24px; } }
  @media (max-width: 1199px), (min-width: 1400px) and (max-width: 1599px) and (min-height: 861px) { #tanlash { flex-direction: column; } }
  @media (max-width: 700px) { #tanlash .yollar { flex-wrap: wrap; justify-content: center; gap: 10px; } #tanlash { bottom: 44px; } #tanlash .nom { font-size: 26px; } #tanlash .yol { font-size: 20px; padding: 9px 16px 9px 10px; } }
`;

function shulaRasmi() {
  const N = 64, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), g = x.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  g.addColorStop(0, 'rgba(255,250,232,1)'); g.addColorStop(0.16, 'rgba(255,240,205,0.85)'); g.addColorStop(0.45, 'rgba(255,226,170,0.22)'); g.addColorStop(1, 'rgba(255,220,160,0)');
  x.fillStyle = g; x.fillRect(0, 0, N, N);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function ula(oyin) {
  const par = new URLSearchParams(location.search);
  if (par.has('sinov') || par.get('avto') === '1' || par.has('mashina')) return null;        // o'lchov yoki aniq mashina so'ralgan: ekran yo'q
  const { mashina, hodisa, scene, camera, poyga, tosiq, kamera, T } = oyin, reg = oyin.registon, K = TANLASH, MM = oyin.sozlama.MASHINALAR || {};
  if (!reg || !oyin.model || !mashina.sozla || !tosiq || !oyin.joyga) return null;
  oyin.sozlama.TANLASH = K;

  // ---------- qatorda kim turadi ----------
  const hammasi = K.tartib.filter(k => MM[k]).concat(Object.keys(MM).filter(k => MM[k].model && !K.tartib.includes(k)));
  const bor = (await Promise.all(hammasi.map(async k => [k, await oyin.model.yuklab(k)]))).filter(q => q[1]).map(q => q[0]), n = bor.length;
  if (!n) return null;
  // bosh: maydondagi birinchi boshlanish joyi, peshtoqlarga qaragan. Qator shu yerda, kameraga (janubga) qarab turadi: ekranda chapdagi = g'arbdagi
  const bosh = reg.boshlash[0], bA = bosh.burch * GR, cf = Math.cos(bA), sf = Math.sin(bA), yer = heightAt(bosh.x, bosh.y) + (T.qoplama ? T.qoplama(bosh.x, bosh.y) || 0 : 0);
  const joy = i => { const d = (i - (n - 1) / 2) * K.oraliq; return { x: bosh.x + cf * K.ortga + sf * d, y: bosh.y + sf * K.ortga - cf * d, yon: bA + Math.PI + K.qiya * GR }; };      // i: qatordagi o'rin (kasr ham bo'ladi: kamera o'tayotganda)

  // Turgan mashinaning modeli o'z to'sig'i turgan joyda chiziladi
  const turgiz = (q, x, y, yon) => {
    if (q.mx === x && q.my === y && q.mYon === yon) return;
    q.mx = x; q.my = y; q.mYon = yon;
    q.guruh.position.set(x, heightAt(x, y) + (T.qoplama ? T.qoplama(x, y) : 0.14), -y); q.guruh.rotation.y = yon + Math.PI / 2;
  };
  const qator = [];
  for (let i = 0; i < n; i++) {
    const j = joy(i), q = { kalit: bor[i], S: MM[bor[i]], guruh: (await oyin.model.korgazma(bor[i])).guruh, tosiq: null, ...j };
    turgiz(q, q.x, q.y, q.yon); scene.add(q.guruh); qator.push(q);
  }

  // ---------- holat ----------
  let holat = 'sahna', idx = Math.max(0, bor.indexOf(bor.includes(K.birinchi) ? K.birinchi : mashina.kalit)), u = idx, uv = 0, kutilyapti = null, kutishS = 0, salomBor = false, salomT = -K.boshlanish, faraT = 9, marta = 0;
  const mt = () => (mashina.ichki && mashina.ichki.mt) || null;

  const tur = i => { const q = qator[i]; q.guruh.visible = true; if (q.tosiq === null) { turgiz(q, q.x, q.y, q.yon); q.tosiq = tosiq.qosh({ x: q.x, y: q.y, yon: q.yon, uzunlik: q.S.uzunlik, en: q.S.en, massa: q.S.ogirlik, nima: 'mashina' }); } };
  const yigishtir = q => { q.guruh.visible = false; if (q.tosiq !== null) { tosiq.ol(q.tosiq); q.tosiq = null; } };
  const almashtir = i => { kutilyapti = null; qator[i].guruh.visible = false; mashina.guruh.visible = true; };
  function motorsiz() {                                                                      // qatorda motorlar o'chiq turadi
    const h = mashina.h, m = mt(); h.ochgan = true; h.aylanish = h.aylanishNisbat = 0;
    if (m) { m.w = 0; m.starter = 0; m.siltan = 0; m.tash = false; }
  }
  // i-mashina "bizniki" bo'ladi. Uning modeli qo'yilguncha turgan nusxasi ko'rinib turadi: eski model yangi joyda bir lahza ham ko'rinmaydi.
  function otir(i) {
    const q = qator[i];
    if (q.tosiq !== null) { tosiq.ol(q.tosiq); q.tosiq = null; }
    if (mashina.kalit !== q.kalit) { kutilyapti = i; kutishS = 0; q.guruh.visible = true; mashina.guruh.visible = false; mashina.sozla(q.kalit); } else almashtir(i);
    mashina.qoy(q.x, q.y, q.yon); mashina.chiz(1, 0); kamera.tikla(mashina.kor); motorsiz();
  }
  hodisa.on('model', m => { if (kutilyapti !== null && m && m.kalit === qator[kutilyapti].kalit) almashtir(kutilyapti); });

  // ---------- ekrandagi belgilar ----------
  const uslub = document.createElement('style'); uslub.textContent = USLUB; document.head.appendChild(uslub);
  const oq = chap => `<svg viewBox="0 0 22 38" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="${chap ? 'M17 4L5 19l12 15' : 'M5 4l12 15L5 34'}"/></svg>`;
  const el = document.createElement('div'); el.id = 'tanlash'; el.className = 'soya yoq' + (n === 1 ? ' bitta' : '');
  el.innerHTML = `<div class="qator"><button type="button" tabindex="-1" aria-label="Oldingi mashina"><kbd>A</kbd>${oq(true)}</button><div class="nom yoq" aria-live="polite"><b></b><small></small></div><button type="button" tabindex="-1" aria-label="Keyingi mashina">${oq(false)}<kbd>D</kbd></button></div>
    <div class="yollar"><button type="button" tabindex="-1" class="yol asosiy"><kbd>W</kbd>Registon</button><button type="button" tabindex="-1" class="yol"><kbd>P</kbd>Poyga</button></div>`;
  const esc = document.createElement('button'); esc.id = 'tanlash-esc'; esc.type = 'button'; esc.tabIndex = -1; esc.className = 'soya yoq'; esc.setAttribute('aria-label', 'Boshlanish ekrani');
  esc.innerHTML = '<kbd>Esc</kbd><svg viewBox="0 0 68 36" fill="currentColor" aria-hidden="true"><path d="M4 26v-7c0-2 1-3 3-3l9-2 8-9c1-1 2-2 4-2h16c2 0 3 1 4 2l7 9 8 2c2 0 3 2 3 4v6c0 1-1 2-2 2h-4a7 7 0 0 0-14 0H24a7 7 0 0 0-14 0H6c-1 0-2-1-2-2zM22 14h11V7h-4c-1 0-2 0-2 1zM37 7v7h13l-5-6c-1-1-2-1-3-1z"/><circle cx="17" cy="29" r="5"/><circle cx="53" cy="29" r="5"/></svg>';
  const parda = document.getElementById('yuklash'); const kutEl = document.createElement('div'); kutEl.id = 'tanlash-kut'; kutEl.className = 'soya yoq'; kutEl.setAttribute('role', 'status'); kutEl.innerHTML = '<span></span><i></i>'; for (const q of [el, esc, kutEl]) document.body.insertBefore(q, parda);      // yuklash pardasining ostida
  const nomEl = el.querySelector('.nom'), [nomB, kuchEl] = nomEl.children, tugma = el.querySelectorAll('.qator button'), yollar = el.querySelectorAll('.yol'); { const TK = window.__tekshiruv; if (TK && TK.tugmaQoy) TK.tugmaQoy(el.querySelector('.yollar')); }      // uchinchi tugma: to'liq yoki yengil ko'rinish
  const bos = (e, fn) => e.addEventListener('pointerdown', q => { if (q.button > 0) return; q.preventDefault(); fn(); });
  bos(tugma[0], () => tanla((idx + n - 1) % n)); bos(tugma[1], () => tanla((idx + 1) % n)); bos(yollar[0], () => ket('registon')); bos(yollar[1], poygaga); bos(esc, () => { if (holat !== 'sahna') qayt(); });
  const ekran = () => { const s = holat === 'sahna'; document.body.classList.toggle('tanlash', s); document.body.classList.toggle('erkin', !s && oyin.rejim === 'registon'); el.classList.toggle('yoq', !s); esc.classList.toggle('yoq', s); };

  // ---------- tanlash, ketish, qaytish ----------
  function tanla(i) { if (holat !== 'sahna' || i === idx) return; faraT = 9; fara(0); tur(idx); idx = i; otir(i); salomBor = false; salomT = 0; nomEl.classList.add('yoq'); }
  // Poyga: ko'chaning hammasi tayyor bo'lgach, ko'pi bilan KUT soniya kutiladi (yo'l, uy va to'siqlar boshidanoq bor, kechikadigani o't, daraxtning yaqin ko'rinishi, peshtoq naqshlari)
  const KUT = 15;
  let poygaKut = 0, kutFoiz = -1; const tayyorlik = () => oyin.qolgani ? oyin.qolgani.foiz() : 1, kutYop = () => { poygaKut = 0; kutFoiz = -1; kutEl.classList.add('yoq'); };
  function poygaga() { if (holat !== 'sahna') return; if (tayyorlik() < 0.95) poygaKut = poygaKut || performance.now(); else ket('poyga'); }
  function kutKadr() {
    if (!poygaKut) return; const f = tayyorlik(); const s = (performance.now() - poygaKut) / 1000; if (f >= 0.95 || s > KUT) { kutYop(); ket('poyga'); return; }
    const n = Math.min(99, Math.round(Math.max(f / 0.95, s / KUT) * 100)); if (n !== kutFoiz) { kutFoiz = n; kutEl.firstChild.textContent = `Ko'cha tayyorlanmoqda, ${n} %`; kutEl.lastChild.style.transform = `scaleX(${n / 100})`; kutEl.classList.remove('yoq'); }
  }
  // nom: 'registon', 'poyga'; boshqasi: mashinani kod o'zi qo'ygan, joyida qoladi
  function ket(nom) {
    if (holat !== 'sahna') return; kutYop();
    if (kutilyapti !== null) almashtir(kutilyapti); fara(9); faraT = 9; holat = 'haydash'; marta++;
    for (const q of qator) yigishtir(q);
    mashina.guruh.visible = true; oyin.rejim = nom === 'registon' ? 'registon' : 'poyga';
    if (nom === 'registon') oyin.joyga({ x: bosh.x, y: bosh.y, yon: bA }); else if (nom === 'poyga') oyin.boshidan();
    ekran(); if (nom === 'registon' || nom === 'poyga') hodisa.chiq('qaytdi'); hodisa.chiq('rejim', { rejim: oyin.rejim, marta, kod: nom !== 'registon' && nom !== 'poyga' });
  }
  function qayt() {
    window.dispatchEvent(new Event('blur'));                                                  // boshqaruv.js bosiq turgan klavishlarni unutadi: W bosiq turib Esc bosilsa, darrov yana ketib qolmaydi
    holat = 'sahna'; oyin.rejim = 'registon'; for (let i = 0; i < n; i++) if (i !== idx) tur(i);
    otir(idx); poyga.boshidan(); hodisa.chiq('qaytdi');
    u = idx; uv = 0; salomBor = false; salomT = 0; nomEl.classList.add('yoq');
    ekran(); hodisa.chiq('rejim', { rejim: null, marta, kod: false });
  }
  function nomYoz() {
    const S = qator[idx].S, N = oyin.sozlama.NOM; nomB.textContent = !N || N.korinsin !== false ? S.nomTola || S.nom || '' : '';
    kuchEl.textContent = S.quvvat ? Math.round(S.quvvat * OT_KUCHI) + ' ot kuchi' : '';      // son sozlama.js dagi motordan (kVt): mashinalar farqi tanlashdan oldin bilinsin
    nomEl.classList.remove('yoq');
  }
  // Ochilishda, parda ostida (asosiy.js): nom chiqishi va fara miltillashi bir marta chizib qo'yiladi, birinchi salom kadrni to'xtatmasin. Qaytargani hammasini joyiga qaytaradi: parda ochilgach salom odatdagidek
  function isitSalom() { faraT = 0; faraTop(); nomYoz(); return () => { faraT = 9; fara(0); salomBor = false; salomT = -K.boshlanish; nomEl.classList.add('yoq'); }; }
  function salomBer() {
    salomBor = true; faraT = 0; faraTop();
    const e = mashina.ichki && mashina.ichki.egil; if (e) { e.zV -= K.chokish; e.yonV += K.ogish; }      // kimdir o'tirgandek
    nomYoz();
    hodisa.chiq('tanlandi', { kalit: qator[idx].kalit });
  }

  // Klavishlar boshqaruvdan oldin ushlanadi (capture): bu ekranda A, D mashinani burmaydi, S orqaga yurgizmaydi. W boshqaruvga ham yetadi: bosib turilsa, mashina darrov yuradi
  const KL = oyin.sozlama.KLAVISH || {}, bormi = (nom, c) => (KL[nom] || []).includes(c);
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const c = e.code, uygot = () => { if (oyin.tovush && oyin.tovush.yoq) oyin.tovush.yoq(); }, yut = () => { e.preventDefault(); e.stopImmediatePropagation(); uygot(); };   // tovush moduli yutilgan klavishni ko'rmay qoladi: o'zimiz uyg'otamiz
    if (c === 'Escape') { if (holat !== 'sahna') { yut(); qayt(); } else if (poygaKut) { yut(); kutYop(); } return; }
    if (holat !== 'sahna') return;
    if (e.repeat && Object.keys(KL).some(t => bormi(t, c))) { e.preventDefault(); e.stopImmediatePropagation(); return; }      // shu ekranga kelguncha bosiq turgan klavish: qo'yib yuborib, yangidan bosilsin
    const ong = bormi('ong', c);
    if (ong || bormi('chap', c)) { yut(); if (!e.repeat && n > 1) tanla((idx + (ong ? 1 : n - 1)) % n); }
    else if (c === 'KeyP') { yut(); if (!e.repeat) poygaga(); }
    else if (c === 'Enter' || c === 'NumpadEnter') { yut(); if (!e.repeat) ket('registon'); }
    else if (bormi('gaz', c)) { if (poygaKut) yut(); else if (!oyin.boshqaruv.bosilganlar().some(k => bormi('stsepleniye', k))) { uygot(); ket('registon'); } }
    else if (bormi('tormoz', c) || bormi('qaytish', c)) yut();
  }, true);

  // ---------- fara ----------
  const shula = new THREE.SpriteMaterial({ map: shulaRasmi(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false });
  const shular = [0, 1].map(() => { const s = new THREE.Sprite(shula); s.userData.modelOq = true; s.visible = false; s.renderOrder = 25; mashina.guruh.add(s); return s; });   // modelOq: model.js bu tugunga tegmaydi
  let faraMat = [], faraKalit = null;
  const v3 = new THREE.Vector3();
  // Old chiroqlarning materiali va joyi modelning o'zidan olinadi (materialining nomi chiroq_old): chap va o'ng yarmining o'rtasi
  function faraTop() {
    const obj = oyin.model.obj; if (!obj || faraKalit === oyin.model.kalit) return;
    faraKalit = oyin.model.kalit; faraMat = [];
    const q = [1, -1].map(() => ({ x0: 9, x1: -9, y0: 9, y1: -9, z: -9, n: 0 }));
    mashina.guruh.updateMatrixWorld(true);
    obj.traverse(o => {
      if (!o.isMesh || ![].concat(o.material).some(m => m.name === 'chiroq_old')) return;
      for (const m of [].concat(o.material)) if (m.name === 'chiroq_old' && !faraMat.some(f => f.m === m)) faraMat.push({ m, rang: m.emissive.clone(), kuch: m.emissiveIntensity });
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i); mashina.guruh.worldToLocal(o.localToWorld(v3)); const b = q[v3.x >= 0 ? 0 : 1]; b.x0 = Math.min(b.x0, v3.x); b.x1 = Math.max(b.x1, v3.x); b.y0 = Math.min(b.y0, v3.y); b.y1 = Math.max(b.y1, v3.y); b.z = Math.max(b.z, v3.z); b.n++; }
    });
    q.forEach((b, i) => { shular[i].userData.bor = b.n > 0; if (b.n) shular[i].position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.z + 0.05); });
  }
  let faraYoniq = false;
  function fara(dt) {
    faraT += dt;
    let k = 0; const F = K.fara;
    for (const t0 of F.lahza) { const t = (faraT - t0) / F.davom; if (t >= 0 && t < 1) k = Math.max(k, t < 0.25 ? t / 0.25 : 1 - yum((t - 0.25) / 0.75)); }
    if (k <= 0 && !faraYoniq) return;
    faraYoniq = k > 0;
    for (const f of faraMat) { if (k > 0) { f.m.emissive.setRGB(1, 0.95, 0.82); f.m.emissiveIntensity = Math.max(f.kuch, F.kuch * k); } else { f.m.emissive.copy(f.rang); f.m.emissiveIntensity = f.kuch; } }
    for (const s of shular) { s.visible = k > 0 && !!s.userData.bor; s.scale.setScalar(F.olcham * (0.55 + 0.45 * k)); }
    shula.opacity = k;
  }

  // ---------- kamera: tanlangan mashinaning ro'parasida, maydon o'qi bo'ylab peshtoqlarga qaraydi ----------
  const nishon = new THREE.Vector3();
  function sahnaKamera() {
    const C = K.kamera, d = (u - (n - 1) / 2) * K.oraliq, old = C.old + Math.min(C.chekinish, Math.abs(uv) * 0.07), o = K.ortga - old, x = bosh.x + cf * o + sf * d, y = bosh.y + sf * o - cf * d;
    const f = chek(2 * Math.atan(Math.tan(C.yarimEn * GR) / camera.aspect) / GR, C.burchak[0], C.burchak[1]);
    camera.position.set(x, yer + C.baland, -y); nishon.set(x + cf * 10, yer + C.baland - 10 * Math.tan(C.pastga * GR), -(y + sf * 10)); camera.lookAt(nishon);
    if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
  }

  // Ekran qachon o'zi yopiladi: kod mashinani boshqa joyga qo'ydi; pult bilan gaz berildi (stsepleniye bosilmagan)
  function tekshir() {
    if (holat !== 'sahna') return;
    const h = mashina.h, q = qator[idx], m = mt();
    if (Math.hypot(h.x - q.x, h.y - q.y) > 3) ket('kod'); else if (h.gazPedal > 0.05 && !(m && m.pedal)) ket('registon');
  }
  function kadr(dt) {
    const d = Math.min(dt, 0.25);
    if (kutilyapti !== null && (kutishS += dt) > 1.5) almashtir(kutilyapti);                 // model kechiksa ham mashina ko'rinmay qolmaydi
    tekshir(); fara(dt); if (holat !== 'sahna') return; kutKadr(); if (holat !== 'sahna') return;
    for (let i = 0, m = Math.max(1, Math.ceil(d / 0.02)), e = d / m; i < m; i++) { uv += (K.tez * K.tez * (idx - u) - 2 * K.tez * uv) * e; u += uv * e; }      // silliq boshlanadi va silliq to'xtaydi
    salomT += dt;
    if (!salomBor && salomT > 0 && Math.abs(u - idx) < 0.06 && kutilyapti === null) salomBer();
    sahnaKamera();
  }

  for (let i = 0; i < n; i++) if (i !== idx) tur(i);
  oyin.rejim = 'registon'; otir(idx); ekran();
  const jonli = {
    holat: () => ({ nusxa: NUSXA, holat, rejim: oyin.rejim, qator: [...bor], tanlangan: qator[idx].kalit, orin: +u.toFixed(3), marta, salom: salomBor, tosiq: qator.map(q => q.tosiq !== null), kutilyapti, nom: nomB.textContent, kuch: kuchEl.textContent }),
    tanla: k => { const i = typeof k === 'number' ? k : bor.indexOf(k); if (i >= 0 && i < n) tanla(i); return qator[idx].kalit; },
    isitSalom, qayt, ket, qator, oyin, kadr, kamera: sahnaKamera, fara: () => ({ yoniq: faraYoniq, vaqt: +faraT.toFixed(3), kuch: +shula.opacity.toFixed(2), material: faraMat.map(f => +f.m.emissiveIntensity.toFixed(2)) }),      // kadr, fara: faqat sinov
  };
  oyin.tanlash = jonli;
  return { kadr, qadam: tekshir };
}
