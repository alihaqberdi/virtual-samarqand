// Sinov rejimi: mashina yo'lakni o'zi bosib o'tadi, kadr vaqti, chizish narxi, to'qnashuvlar va aylanish vaqti o'lchanadi.
// Natija konsolga "SINOV_NATIJA {...}" bo'lib yoziladi va window.__oyin.sinov.natija da turadi.
//   ?sinov=1        avtopilot boshqaruvni kod bilan beradi (o'lchov shu rejimda)
//   ?sinov=klavish  haydovchi faqat klaviatura hodisalarini yuboradi (keydown/keyup): o'yinning klaviatura kodi sinaladi.
//                   Yo'lda bir marta ataylab yo'ldan chiqadi va R bilan qaytadi.

const yaxlit = (v, n = 2) => v == null ? null : +v.toFixed(n);

// Kadr oraliqlarini yozib boruvchi. manba: 'raf' (brauzer kadri) yoki 'taymer' (kadr kelmay qolganda zaxira).
export function kadrYozuvchi(sigim = 120000) {
  const ms = new Float32Array(sigim);
  let n = 0, taymer = 0, yoziladi = false, uch = 0, chaq = 0, uchEng = 0, chaqEng = 0, chizN = 0, sekinlar = [], ishJami = 0, ishEng = 0;
  return {
    boshla() { n = taymer = uch = chaq = uchEng = chaqEng = chizN = ishJami = ishEng = 0; sekinlar = []; yoziladi = true; },
    toxta() { yoziladi = false; },
    // s: shu kadrda mashina yo'lakning qayerida edi (eng sekin kadrlar qayerda ekanini bilish uchun)
    kadr(dtMs, manba, s) {
      if (!yoziladi) return;
      if (manba !== 'raf') { taymer++; return; }
      if (!(dtMs > 0)) return;
      if (n < sigim) ms[n++] = dtMs;
      if (sekinlar.length < 5 || dtMs > sekinlar[sekinlar.length - 1].ms) {
        sekinlar.push({ ms: yaxlit(dtMs), s: Math.round(s), kadr: n });
        sekinlar.sort((a, b) => b.ms - a.ms); if (sekinlar.length > 5) sekinlar.length = 5;
      }
    },
    // ishMs: shu kadrda o'yin kodi (fizika, sahna yangilash, chizish buyruqlari) protsessorda qancha ishladi
    chizildi(info, ishMs) { if (!yoziladi) return; chizN++; uch += info.triangles; chaq += info.calls; if (info.triangles > uchEng) uchEng = info.triangles; if (info.calls > chaqEng) chaqEng = info.calls; ishJami += ishMs; if (ishMs > ishEng) ishEng = ishMs; },
    hisob() {
      const a = Array.from(ms.subarray(0, n)).sort((p, q) => p - q);
      let jami = 0; for (const v of a) jami += v;
      const foiz = p => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null;
      const ortacha = a.length ? jami / a.length : null;
      return {
        soni: n, taymerKadrlari: taymer, soniya: yaxlit(jami / 1000, 1),
        ortachaMs: yaxlit(ortacha), medianaMs: yaxlit(foiz(0.5)), p95Ms: yaxlit(foiz(0.95)), p99Ms: yaxlit(foiz(0.99)), engYomonMs: yaxlit(a.length ? a[a.length - 1] : null),
        fps: ortacha ? yaxlit(1000 / ortacha, 1) : null,
        sekin33: a.filter(v => v > 33.4).length, sekin20: a.filter(v => v > 20).length,
        engSekinKadrlar: sekinlar,
        kodOrtachaMs: chizN ? yaxlit(ishJami / chizN) : null, kodEngYomonMs: yaxlit(ishEng),
        uchburchakOrtacha: chizN ? Math.round(uch / chizN) : null, uchburchakEngKop: uchEng, chaqiriqOrtacha: chizN ? Math.round(chaq / chizN) : null, chaqiriqEngKop: chaqEng,
      };
    },
  };
}

// Klaviatura haydovchisi: avtopilotning qarorini klavish bosish va qo'yib yuborishga aylantiradi.
// Hodisalar window ga yuboriladi, ya'ni o'yinchi klavishi o'tadigan yo'lning o'zidan o'tadi (boshqaruv.js).
// Diqqat: bular dastur yuborgan hodisalar (isTrusted = false), odam qo'li emas.
export function klavishHaydovchi({ avto, mashina, KLAVISH }) {
  const K = { gaz: KLAVISH.gaz[0], tormoz: KLAVISH.tormoz[0], chap: KLAVISH.chap[0], ong: KLAVISH.ong[0], qaytish: KLAVISH.qaytish[0] };
  const bosilgan = new Set(), out = { gaz: 0, tormoz: 0, rul: 0 };
  let hodisa = 0;
  const yubor = (tur, code) => { window.dispatchEvent(new KeyboardEvent(tur, { code, key: code, bubbles: true, cancelable: true })); hodisa++; };
  const qoy = (code, kerak) => {
    if (kerak && !bosilgan.has(code)) { bosilgan.add(code); yubor('keydown', code); }
    else if (!kerak && bosilgan.has(code)) { bosilgan.delete(code); yubor('keyup', code); }
  };
  return {
    K,
    // yo'lak bo'ylab haydash: har fizika qadamida chaqiriladi
    hayda() {
      avto.boshqar(mashina.h, out);
      const bor = mashina.h.rul;
      qoy(K.ong, out.rul > bor + 0.04); qoy(K.chap, out.rul < bor - 0.04);
      qoy(K.gaz, out.gaz > 0.25); qoy(K.tormoz, out.tormoz > 0.25);
    },
    // klavishlarni to'g'ridan-to'g'ri berish: { gaz, tormoz, chap, ong } (bor = bosilgan)
    bos(v) { qoy(K.gaz, !!v.gaz); qoy(K.tormoz, !!v.tormoz); qoy(K.chap, !!v.chap); qoy(K.ong, !!v.ong); },
    bir(nom) { yubor('keydown', K[nom]); yubor('keyup', K[nom]); },
    qoyibYubor() { for (const c of [...bosilgan]) qoy(c, false); },
    hodisalar: () => hodisa,
  };
}

export function sinovQur(o) {
  // o: { SINOV, VERSIYA, KLAVISH, yolak, mashina, poyga, avto, yozuvchi, avtoYoq(bool), qadamOldi(fn|null), boshidan(), qoy(s), olchov(n),
  //      simVaqt(), kadrKut(n), yuklanish, olchamQoy(w,h), sharoit(), chetda() }
  const s = { holat: 'yoq', rejim: null, natija: null, xato: null, boshla };
  let vada = null;

  // sozlama: { rejim: 'avto' | 'klavish', olcham: [w, h] | null }
  function boshla(sozlama = {}) {
    if (vada) return vada;
    vada = ish(sozlama).catch(e => { s.holat = 'xato'; s.xato = String(e && e.stack || e); o.qadamOldi(null); o.avtoYoq(false); console.error('SINOV_XATO ' + s.xato); return null; });
    return vada;
  }

  async function ish(sozlama) {
    const { SINOV, yolak, mashina, poyga, yozuvchi } = o;
    const rejim = s.rejim = sozlama.rejim === 'klavish' ? 'klavish' : 'avto';
    s.holat = 'tayyorlanmoqda';
    const olcham = sozlama.olcham === undefined ? SINOV.olcham : sozlama.olcham;
    if (olcham) o.olchamQoy(olcham[0], olcham[1]);
    o.boshidan();
    await o.kadrKut(20);                                    // shaderlar va birinchi kadrlar o'lchovga kirmasin
    o.boshidan();
    const st0 = { ...mashina.st }, t0 = o.simVaqt(), haqiqiy0 = performance.now();

    // ---------- haydovchi ----------
    let haydovchi = null, chiqish = null;
    if (rejim === 'klavish') {
      haydovchi = klavishHaydovchi({ avto: o.avto, mashina, KLAVISH: o.KLAVISH });
      // Yo'ldan ataylab chiqish: birinchi nazorat nuqtasidan keyin o'ngga burilib ketadi, to'xtaydi va R ni bosadi.
      const joy = yolak.nazorat[1].s + SINOV.chetgaChiqish.nazoratdanKeyin;
      let bosqich = 0, tugash = 0;
      o.qadamOldi(() => {
        const t = o.simVaqt(), sJoy = o.avto.namuna() * yolak.qadam;
        if (bosqich === 0 && poyga.p.otilgan === 1 && sJoy >= joy && sJoy < joy + 60) { bosqich = 1; tugash = t + SINOV.chetgaChiqish.soniya; chiqish = { boshlandi: { s: yaxlit(sJoy, 1), x: yaxlit(mashina.h.x), y: yaxlit(mashina.h.y) }, toq0: mashina.st.toqnashuv }; }
        if (bosqich === 0 || bosqich === 4) { haydovchi.hayda(); return; }
        if (bosqich === 1) {                                 // gaz va o'ng: yo'ldan chiqib ketadi
          haydovchi.bos({ gaz: 1, ong: 1 });
          if (t >= tugash) { bosqich = 2; tugash = t + 1.2; }
        } else if (bosqich === 2) {                          // tormoz: to'xtaydi
          haydovchi.bos({ tormoz: mashina.h.vf > 0.5 });
          if (t >= tugash) {
            bosqich = 3; tugash = t + 0.4;
            haydovchi.qoyibYubor();
            chiqish.qaytishdanOldin = { x: yaxlit(mashina.h.x), y: yaxlit(mashina.h.y), yolakdanM: yaxlit(o.chetda(), 1) };
            chiqish.toqnashuv = mashina.st.toqnashuv - chiqish.toq0; delete chiqish.toq0;
            haydovchi.bir('qaytish');                        // R
          }
        } else if (bosqich === 3 && t >= tugash) {
          chiqish.qaytgandanKeyin = { x: yaxlit(mashina.h.x), y: yaxlit(mashina.h.y), yolakdanM: yaxlit(o.chetda(), 1), nazorat: poyga.p.otilgan };
          o.avto.tikla(mashina.h.x, mashina.h.y);
          bosqich = 4;
        }
      });
    } else o.avtoYoq(true);

    // ---------- aylanish ----------
    yozuvchi.boshla();
    s.holat = 'ketyapti';
    let tugadi = false;
    for (;;) {
      await o.kadrKut(1);
      const sim = o.simVaqt() - t0;
      if (poyga.p.aylanish >= 1 && sim >= SINOV.enKamSoniya) { tugadi = true; break; }
      if (sim > SINOV.engKopSoniya) break;
    }
    yozuvchi.toxta();
    o.qadamOldi(null); o.avtoYoq(false);
    if (haydovchi) haydovchi.qoyibYubor();
    const sim = o.simVaqt() - t0, haqiqiy = (performance.now() - haqiqiy0) / 1000;
    const kadr = yozuvchi.hisob();
    const p = poyga.p, natija = {
      oyin: 'Virtual Samarqand', versiya: o.VERSIYA, sana: new Date().toISOString(), rejim,
      tugadi,
      sharoit: o.sharoit(),
      kadr,
      poyga: {
        yolak: yolak.nom, uzunlikM: yaxlit(yolak.uzunlik, 1),
        aylanishVaqti: yaxlit(p.oxirgi, 3), oraliqVaqtlar: p.oxirgiOraliq.map(v => yaxlit(v, 3)),
        toqnashuv: mashina.st.toqnashuv - st0.toqnashuv, engKuchliZarbaMs: yaxlit(mashina.st.engKuchli),
        ichkariKirish: mashina.st.ichkari - st0.ichkari,
        oyinSoniya: yaxlit(sim, 2), haqiqiySoniya: yaxlit(haqiqiy, 2), masofaM: yaxlit(mashina.st.masofa - st0.masofa, 1),
        ortachaTezlikKmh: p.oxirgi ? yaxlit(yolak.uzunlik / p.oxirgi * 3.6, 1) : null,
      },
      yuklanish: o.yuklanish,
    };
    if (haydovchi) natija.klavish = { hodisalar: haydovchi.hodisalar(), izoh: 'Klavish hodisalari dastur bilan yuborilgan (isTrusted = false).', chetgaChiqish: chiqish };

    // ---------- chizish narxi ----------
    // Yo'lakning bir necha joyida kadrlar ketma-ket chiziladi va videokarta tugatishi kutiladi (ekran tezligiga bog'liq emas).
    s.holat = 'chizish narxi';
    const nuqtalar = [];
    for (let i = 0; i < SINOV.chizishNuqtalari; i++) {
      const ulush = i / SINOV.chizishNuqtalari;
      o.qoy(ulush * yolak.uzunlik);
      await o.kadrKut(2);
      const r = o.olchov(SINOV.chizishKadr);
      nuqtalar.push({ s: Math.round(ulush * yolak.uzunlik), ms: r.ms, uchburchak: r.uchburchak, chaqiriq: r.chaqiriq });
    }
    const msLar = nuqtalar.map(q => q.ms);
    natija.chizish = {
      ortachaMs: yaxlit(msLar.reduce((a, b) => a + b, 0) / msLar.length), engYomonMs: yaxlit(Math.max(...msLar)),
      kadrSoni: SINOV.chizishKadr, nuqtalar,
    };
    // Kadr oralig'i faqat brauzer kadrni to'liq tezlikda berib turganda o'yinning o'z tezligini ko'rsatadi.
    kadr.haqiqiy = kadr.taymerKadrlari === 0 && kadr.soni > 0;
    // 60 kadr/s (16,7 ms) ga yetmagan bo'lsa-yu, chizishning o'zi ancha arzon bo'lsa, sekinlik o'yindan emas.
    kadr.cheklangan = kadr.medianaMs != null && kadr.medianaMs > 20 && kadr.medianaMs > natija.chizish.engYomonMs * 1.5 + 6;
    if (!kadr.haqiqiy) kadr.izoh = "Kadr vaqti haqiqiy emas: brauzer kadr bermay qo'ygan (varaq oldinda emas), o'yin taymer bilan yurgan. Chizish narxiga qarang.";
    else if (kadr.cheklangan) kadr.izoh = "Kadr oralig'i chizish narxidan ancha uzun: kadrni o'yin emas, brauzer cheklagan (panel yashirin, oyna to'silgan yoki ekran chastotasi past). Chizish narxiga qarang.";
    o.boshidan();
    s.natija = natija;
    s.holat = 'tugadi';
    console.log('SINOV_NATIJA ' + JSON.stringify(natija));
    return natija;
  }

  return s;
}
