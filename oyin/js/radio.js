// Virtual Samarqand: radio. Uch kuy kod bilan yozilgan: dutor, do'mbira, nay. Tayyor yozuv yo'q.
// Qolgan modullar kabi ula(oyin) beradi va { kadr(dt) } qaytaradi. asosiy.js: MODULLAR ro'yxatida tovush dan keyin turadi. Kuylari: oyin/kuylar/.
// - Birinchi klavish yoki sichqoncha bosilganda boshlanadi (brauzer undan oldin ovoz chiqarmaydi). K yoki chap yuqoridagi belgi: keyingi kuy, oxirgisidan keyin o'chiq.
// - Tanlov eslab qolinadi (localStorage). Bir kuy RADIO.marta marta aylanib, keyingisiga o'zi o'tadi.
// - tovush.js ning AudioContext ida chalinadi (oyin.tovush.zanjir()): boshqa oynaga o'tilsa motor bilan birga to'xtaydi, N hammasini birga o'chiradi.
//   Cheklovchidan keyin, oxirgi yumshoq qirqish tuguniga ulanadi: shina chiyillaganda kuy «nafas olib» pasayib ketmaydi, yig'indi esa -1 dB dan oshmaydi.
//   Radio yoqiq paytda mashina tovushlari cheklovchidan keyin 4 dB pasayadi, o'chirilsa asl balandligiga qaytadi.
// - Balandligi o'lchov bilan qo'yilgan.

export const RADIO = {
  klavish: 'KeyK',
  baland: 0.85,            // kuyning balandligi (ko'paytiruvchi). Kuylarning o'zi -15 LUFS, demak -16
  tovushlar: 0.65,         // radio yoqiq paytda motor, shina va boshqa tovushlar shu ulushga pasayadi (-4 dB). O'lchanganda motor 40 km/soatda -16, to'liq gazda -10 LUFS edi: 0,3 dagi kuy eshitilmasdi
  marta: 3,                // bitta kuy shuncha marta aylanadi, keyin keyingisi
  bosh: 0.2,               // s: MP3 ichida halqa shu yerdan boshlanadi (ikki chetida 0,25 s dan o'z davomi bor)
  kirish: 0.04, chiqish: 0.3, sonish: 1.6,      // s: kuy boshlanishi; K bosilganda eskisining tinishi; o'zi almashganda oxirgi aylanishning so'nishi
  yozuv: 4,                // s: kuyning nomi shuncha turadi, keyin faqat belgi qoladi
  kuylar: [
    { kalit: 'sayr', nom: 'Sayr', cholgu: 'dutor', davom: 32 },
    { kalit: 'poyga', nom: 'Poyga', cholgu: "do'mbira", davom: 38.4 },
    { kalit: 'tun', nom: 'Tun', cholgu: 'nay', davom: 38.4 },
  ],
};
const XOTIRA = 'samarqand-poygasi.radio';

const USLUB = `
#radio { position: fixed; left: 16px; top: 16px; display: flex; align-items: center; gap: 8px; min-height: 44px; min-width: 44px; margin: 0; padding: 6px 10px; border-radius: 12px; border: 1px solid var(--line); background: var(--glass); color: var(--ink); font: inherit; cursor: pointer; opacity: 0.8; transition: opacity 0.4s; }
#radio kbd { min-width: 0; height: 26px; font-size: 13px; }
#radio svg { width: 20px; height: 20px; flex: none; }
#radio .kuy { display: flex; align-items: baseline; gap: 6px; max-width: 190px; overflow: hidden; white-space: nowrap; transition: max-width 0.45s cubic-bezier(0.35, 0, 0.3, 1), opacity 0.35s; }
#radio .kuy b { font-size: 16px; font-weight: 600; }
#radio .kuy small { font-size: 14px; color: var(--muted); }
#radio.qisqa .kuy { max-width: 0; opacity: 0; margin-left: -8px; }
#radio.ochiq svg { opacity: 0.55; }
#radio:not(.ochiq) .chiziq { display: none; }
#radio.yoq { opacity: 0; pointer-events: none; }
@media (max-width: 1080px) { body.tanlash #radio .kuy { max-width: 0; opacity: 0; margin-left: -8px; } }`;

export async function ula(oyin) {
  const n = RADIO.kuylar.length, bufer = {}, yolda = {};
  let tanlov = 0, chalinyapti = null, navbat = 0, chiq = null, effG = null, effQ = null, zCtx = null, yozuvT = 0, xato = null;
  try { const s = localStorage.getItem(XOTIRA); if (s === 'ochiq') tanlov = -1; else { const i = RADIO.kuylar.findIndex(k => k.kalit === s); if (i >= 0) tanlov = i; } } catch (x) { }
  const esla = () => { try { localStorage.setItem(XOTIRA, tanlov < 0 ? 'ochiq' : RADIO.kuylar[tanlov].kalit); } catch (x) { } };

  // ---------- belgi: chap yuqorida, V va Esc belgilarining shaklida ----------
  const uslub = document.createElement('style'); uslub.textContent = USLUB; document.head.appendChild(uslub);
  const el = document.createElement('button'); el.id = 'radio'; el.type = 'button'; el.tabIndex = -1; el.className = 'soya qisqa';
  el.innerHTML = `<kbd>${RADIO.klavish.replace(/^Key/, '')}</kbd><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 15V4.5L16.5 2.6V13"/><ellipse cx="5.2" cy="15" rx="2.3" ry="1.9" fill="currentColor"/><ellipse cx="14.2" cy="13" rx="2.3" ry="1.9" fill="currentColor"/><path class="chiziq" d="M2 2l16 16"/></svg><span class="kuy" aria-live="off"><b></b><small></small></span>`;
  const nomEl = el.querySelector('b'), choEl = el.querySelector('small');
  document.body.insertBefore(el, document.getElementById('yuklash'));
  function yoz(korsat) {
    const k = RADIO.kuylar[tanlov];
    nomEl.textContent = k ? k.nom : "Radio o'chiq"; choEl.textContent = k ? k.cholgu : '';
    el.classList.toggle('ochiq', !k); el.setAttribute('aria-label', k ? `Radio: ${k.nom}, ${k.cholgu}. Bosilsa keyingi kuy` : "Radio o'chiq. Bosilsa yoqiladi");
    if (korsat) { yozuvT = RADIO.yozuv; el.classList.remove('qisqa'); }
  }

  // ---------- kuy fayli: o'yin ochilgach fonda olinadi, ochilishni sekinlatmaydi ----------
  function ol(i) {
    const k = RADIO.kuylar[i]; if (!k) return null;
    return yolda[k.kalit] ??= fetch(new URL(`kuylar/${k.kalit}.mp3`, document.baseURI)).then(r => { if (!r.ok) throw new Error(`${k.kalit}: ${r.status}`); return r.arrayBuffer(); }).catch(x => { delete yolda[k.kalit]; xato = String(x && x.message || x); return null; });
  }
  async function buferOl(ctx, i) {
    const k = RADIO.kuylar[i]; if (bufer[k.kalit]) return bufer[k.kalit];
    const b = await ol(i); if (!b) return null;
    return bufer[k.kalit] = await ctx.decodeAudioData(b.slice(0));
  }

  // ---------- chalish ----------
  function tinch(q, dan, davom) { q.g.gain.cancelScheduledValues(dan); q.g.gain.setValueAtTime(q.g.gain.value, dan); q.g.gain.linearRampToValueAtTime(0, dan + davom); q.s.stop(dan + davom + 0.05); }
  async function chal(kechik = 0) {
    const men = ++navbat, i = tanlov, eski = chalinyapti, ctx = zCtx; chalinyapti = null;
    if (eski && !eski.tugaydi) tinch(eski, ctx.currentTime, RADIO.chiqish);
    if (i < 0) return;
    const b = await buferOl(ctx, i).catch(x => { xato = String(x && x.message || x); return null; });
    if (men !== navbat || !b) return;
    const k = RADIO.kuylar[i], s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + 0.05 + kechik;
    s.buffer = b; s.loop = true; s.loopStart = RADIO.bosh; s.loopEnd = RADIO.bosh + k.davom;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + RADIO.kirish);
    s.connect(g).connect(chiq); s.start(t, RADIO.bosh);
    chalinyapti = { s, g, i, bosh: t, oxir: t + RADIO.marta * k.davom, tugaydi: false };
    ol((i + 1) % n);
  }
  function keyingi() {
    tanlov = tanlov + 1 >= n ? -1 : tanlov + 1; esla(); yoz(true);
    if (zCtx) chal(chalinyapti ? RADIO.chiqish * 0.7 : 0);
  }

  window.addEventListener('keydown', e => { if (e.code !== RADIO.klavish || e.repeat || e.ctrlKey || e.metaKey || e.altKey || oyin.pauzada) return; e.preventDefault(); keyingi(); });
  el.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); keyingi(); });
  yoz(false);

  let kutish = 0;
  oyin.radio = { RADIO, holat: () => ({ tanlov: tanlov < 0 ? 'ochiq' : RADIO.kuylar[tanlov].kalit, chalinyapti: chalinyapti ? RADIO.kuylar[chalinyapti.i].kalit : null, vaqt: chalinyapti ? zCtx.currentTime - chalinyapti.bosh : 0, baland: chiq ? chiq.gain.value : 0, tovushlar: effG ? effG.gain.value : 1, olingan: Object.keys(yolda), xato }), keyingi, bufer };
  return {
    kadr(dt) {
      if (kutish >= 0 && window.__oyin && window.__oyin.tayyor && (kutish += dt || 0) > 0.5) { kutish = -1; ol(Math.max(0, tanlov)); }
      el.classList.toggle('yoq', !!oyin.pauzada);
      if (yozuvT > 0 && (yozuvT -= dt || 0) <= 0) el.classList.add('qisqa');
      const z = oyin.tovush && oyin.tovush.zanjir && oyin.tovush.zanjir(); if (!z || z.ctx.state !== 'running') return;
      if (!zCtx) { zCtx = z.ctx; chiq = zCtx.createGain(); chiq.gain.value = z.soqov ? 0 : RADIO.baland; chiq.connect(z.chiqish);
        effG = zCtx.createGain(); effG.gain.value = effQ = tanlov < 0 ? 1 : RADIO.tovushlar; z.siqish.disconnect(z.chiqish); z.siqish.connect(effG).connect(z.chiqish);
        yoz(tanlov >= 0); chal(0.25); return;
      }
      const b = z.soqov ? 0 : RADIO.baland; if (Math.abs(chiq.gain.value - b) > 1e-3) chiq.gain.setTargetAtTime(b, zCtx.currentTime, 0.05);
      const e = tanlov < 0 ? 1 : RADIO.tovushlar; if (e !== effQ) { effQ = e; effG.gain.setTargetAtTime(e, zCtx.currentTime, 0.25); }
      const q = chalinyapti, t = zCtx.currentTime;
      if (q && !q.tugaydi && t > q.oxir - RADIO.sonish) {      // oxirgi aylanish so'nadi, keyingisi takt boshida kiradi
        tinch(q, t, q.oxir - t); q.tugaydi = true; tanlov = (q.i + 1) % n; esla(); yoz(true); chal(Math.max(0, q.oxir - t));
      }
    },
  };
}
