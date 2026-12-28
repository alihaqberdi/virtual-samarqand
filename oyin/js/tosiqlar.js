// Yo'ldagi to'siqlar. Uch joyda:
//   1) poyga halqasida «ilon izi»: ta'mir konuslari va ikkinchi qatorda turgan mashina. Uzun to'g'ri ko'chada haydovchiga ish beradi: chapga, o'ngga, yana chapga.
//   2) burilishda yopilgan ko'cha: halqa buriladi, lekin ko'cha to'g'riga ham davom etadi. O'sha ko'chaning og'zida panjara, konuslar va uzoqdan ko'rinadigan «<<<» taxtalar:
//      yangi odam qayerga burilishni 80-100 metrdan ko'radi. Xato qilsa panjaralarga uriladi: ular og'ir, lekin qotirilmagan, mashina ularni surib, taraqlatib sekinlashadi va
//      burilib chiqib ketadi (qimirlamaydigan panjarada 12 yurishdan 5 tasi tiralib, S bosishga majbur bo'lgan). Ichkariga surilgani sari ko'proq
//      tiraladi, shuning uchun yopiq ko'chaga chuqur kirib bo'lmaydi. O'yinchi uzoqlashgach, joyiga qaytadi.
//      Yana yakka «<<<» taxtalar: poyga.js bo'sh joy topmay, belgisiz qoldirgan burilishlarga.
//      Himoya: burilishning tashqi chetidagi panjara qatori (ustun, daraxt, uy burchagi oldida): sig'may qolgan mashina unga ishqalanib yo'lda qoladi.
//      Hammasining ro'yxati har halqaning o'zida (js/yolak.js, HALQALAR: tosiqlar, yopiq, belgilar, himoya). Ro'yxat bo'sh yoki manzilda &tosiq=0 bo'lsa, yo'q.
//   3) xarita chetida: kesilgan ko'chalarning uchida panjara, konuslar va «burilib keting» belgisi (&chet=0: ularsiz). To'qnashuv kodi u yerda, xarita chetidan 8 m
//      ichkarida, ko'rinmas devor qo'ygan (toqnashuv.js, chegara): o'yinchi havoga emas, ko'rinib turgan panjaraga uriladi. Joylari ko'cha chiziqlaridan hisoblanadi:
//      xarita kengaysa, to'siqlar ham o'zi ko'chadi.
// Himoya va xarita chetidagi panjara mashinani to'xtatadi, yopiq ko'chaniki suriladi, konus yiqilib uchadi. asosiy.js dagi MODULLAR ro'yxatida 'tosiqlar'. Hodisalar: chiqaradi konus { kuch }, panjara { kuch } (surila boshladi; zarbaning o'zi mashina.js dagi urildi, nima: 'taxta'); eshitadi darvoza,
// qaytdi (surilgan narsalar joyiga qaytadi). Hammasi to'rtta chizish buyrug'i: konus, panjara, belgi, strelka; uzoqdagisi chizilmaydi.
import { heightAt } from '../../samarqand/js/terrain.js';

export const TOSIQ = {
  // konus qatori: yo'l chetidan qiya boshlanib, uchi yo'l o'rtasidan sal o'tadi (haqiqiy ta'mirda ham yo'l shunday toraytiriladi)
  konusBoyi: 0.75,          // m
  konusOraliq: 1.35,        // m: ko'ndalangiga ikki konus orasi. Mashina sig'maydi
  konusQiya: 0.85,          // qator yo'l bo'ylab eniga nisbatan shuncha cho'ziladi (1: 45 gradus)
  konusChet: 0.4,           // m: birinchisi yo'l chetidan shuncha ichkarida
  // turgan mashina: biri yo'l chetida, ikkinchisi yonida, ikkinchi qatorda
  mashinalar: ['matiz', 'nexia1', 'damas', 'nexia2'],   // navbati bilan; o'yinchi haydayotgani o'tkazib yuboriladi
  mashinaChet: 0.3,         // m: birinchisi bilan yo'l cheti orasi
  mashinaOraliq: 0.45,      // m: ikki qator orasida shundan ko'p joy qolsa, oldiga konus qo'yiladi (mashina o'tib ketmasin)
  siljish: 1.1,             // m: ikkinchi qatordagisi birinchisidan shuncha orqada turadi (yonma-yon taxlangandek ko'rinmasin)
  chiroq: 0.42,             // s: ikkinchi qatordagi mashinaning avariya chirog'i yarim davri
  // avariya chirog'ining joyi, model o'qlarida: [old], [orqa], har biri chap tomoniki: x, y, z (m) va yonga burilishi (gradus); o'ngniki oynadagidek. Modellarning chiroq linzalaridan
  // o'qilgan (mashinalar/<kalit>.glb: chiroq_sariq, Nexialarda chiroq_old va chiroq_orqa ning chetki qismi). Ro'yxatda yo'q mashinada: gabaritning to'rt burchagida
  avariya: {
    damas: [[0.5, 0.47, 1.785, 14], [0.615, 0.83, -1.575, 5]], matiz: [[0.34, 0.61, 1.745, 8], [0.645, 0.86, -1.51, 25]],
    nexia1: [[0.69, 0.66, 1.925, 32], [0.68, 0.81, -2.22, 38]], nexia2: [[0.71, 0.66, 1.92, 35], [0.68, 0.84, -2.22, 35]],
  },
  // urilgan konus
  yiqilish: 9,              // rad/s
  sekinlash: 5.5,           // m/s²: sirg'anib to'xtashi
  qaytishUzoq: 45,          // m: o'yinchi shundan uzoqda bo'lsa, surilgan narsalar joyiga qaytadi (ko'z oldida sakramaydi)
  // panjara: yopilgan ko'cha va xarita cheti
  panjara: 2.4,             // m: bitta panjara eni
  strelka: [3.4, 1.15, 1.5],   // «<<<» taxta: eni, bo'yi, yerdan balandligi (poyga.js dagi burilish taxtachasi bilan bir xil)
  kattaStrelka: [15, 1.45],    // eni shundan katta ko'chada taxta shuncha marta kattaroq: keng ko'chada u uzoqroqdan o'qilishi kerak
  // yopiq ko'chaning panjarasi urilganda: har bo'lagi alohida suriladi (to'qnashuv fizikasi toqnashuv.js dagi turgan mashinaniki)
  surilish: {
    ogirlik: 110,           // kg: bitta bo'lak, oyog'idagi qum qoplari bilan. 0: qimirlamaydi
    tiralish: 2.5,          // m: ko'cha ichkarisiga shuncha surilganda qarshiligi ikki baravar, ikki barobar uzoqda besh baravar: mashina chuqur kirib ketmaydi
    yaqin: 9,               // m: mashina shundan yaqin bo'lsa, sekin turtilsa ham suriladi (turgan mashina esa sekin turtkini yutadi: sozlama.TURGAN.ushlash)
    egilish: 0.2,           // rad: surilayotganda orqaga shuncha yotadi
    taxta: 35,              // kg: yakka «<<<» taxta (belgilar) urilganda ag'dariladi va yo'lni to'smaydi: mashina uni bosib o'tadi
  },
  konusOldinda: { yopiq: 2.6, chet: 6 },      // m: konuslar qatori panjaradan shuncha oldinda
  konusQator: 1.7,          // m: shu qatorda ikki konus orasi
  korinish: 450,            // m: shundan yaqindagilargina chiziladi
  qattiq: 120,              // m: shundan yaqin panjaralargina to'qnashuvga qo'shiladi
  chet: {
    sinf: 5,                // yo'l sinfi (samarqand/js/data.js) shundan kattasiga qo'yilmaydi: yo'lka va piyodalar yo'li
    oldinda: 4,             // m: panjara ko'rinmas devordan shuncha oldinda
    yonZaxira: 1,           // m: qiya kelgan ko'chada panjaraning uchi ham devordan shuncha oldinda qoladi
    engUzoq: 60,            // m: devorga deyarli parallel ko'chada ham shundan ichkariga surilmaydi
    halqadan: 30,           // m: poyga yo'liga shundan yaqin to'siq qo'yilmaydi
  },
};

export async function ula(oyin) {
  const { THREE, scene, yolak, T, tosiq, hodisa, mashina, sozlama, shahar } = oyin, R = yolak.tosiqlar || [], K = TOSIQ, C = K.chet;
  const chetsiz = new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('chet') === '0';
  const yer = (x, y) => heightAt(x, y) + (T.qoplama ? T.qoplama(x, y) : 0.14);
  // yo'lak bo'yicha s metrdagi, o'qdan u metr chapdagi nuqta
  const nuqta = (s, u) => { const k = yolak.m(Math.round(s / yolak.qadam)), d = s - Math.round(s / yolak.qadam) * yolak.qadam; return { x: yolak.x[k] + yolak.tx[k] * d - yolak.ty[k] * u, y: yolak.y[k] + yolak.ty[k] * d + yolak.tx[k] * u, yon: Math.atan2(yolak.ty[k], yolak.tx[k]) }; };

  // ---------- 1. Halqadagi «ilon izi»ning joylari ----------
  const konus = [], turgan = []; let navbat = 0;
  const qator = (s, u0, u1, qiya) => { const n = Math.max(2, Math.ceil(Math.abs(u1 - u0) / K.konusOraliq) + 1); for (let i = 0; i < n; i++) { const f = i / (n - 1); konus.push(nuqta(s - (1 - f) * Math.abs(u1 - u0) * qiya, u0 + (u1 - u0) * f)); } };
  for (const t of R) {
    const b = t.tomon === 'chap' ? 1 : -1, chet = yolak.eni[yolak.m(Math.round(t.s / yolak.qadam))] / 2;      // b: to'siq turgan tomon (chapga musbat)
    if (t.turi !== 'mashina') { qator(t.s, b * (chet - K.konusChet), -b * t.otadi, K.konusQiya); continue; }
    const M = sozlama.MASHINALAR, bor = K.mashinalar.filter(k => M[k] && k !== mashina.kalit), k1 = bor[navbat++ % bor.length], k2 = bor[navbat++ % bor.length], S1 = M[k1], S2 = M[k2];
    const u1 = b * (chet - K.mashinaChet - S1.en / 2), u2 = b * (S2.en / 2 - t.otadi), bosh = Math.abs(u1 - u2) - S1.en / 2 - S2.en / 2;
    const joyT = (s, u) => { const q = nuqta(s, u); if (b > 0) q.yon += Math.PI; return q; };      // qatnov o'ng tomonlama: yo'lning chapida turgan mashina qarshi qatorniki, tumshug'i bizga qaragan
    if (bosh > -0.05) turgan.push({ kalit: k1, S: S1, ...joyT(t.s - b * K.siljish, u1), chiroq: false });
    turgan.push({ kalit: k2, S: S2, ...joyT(t.s, u2), chiroq: true });
    if (bosh > K.mashinaOraliq + 0.6) qator(t.s - Math.max(S2.uzunlik / 2, S1.uzunlik / 2 + b * K.siljish), b * (chet - K.konusChet), u2, 0.35);      // ikkala mashinaning ham oldida
  }

  // ---------- 2. Panjarali to'siqlar: { x, y, tx, ty: ko'chaning ketish yo'nalishi, W: eni, tur: 'yopiq', 'belgi' (panjarasiz, faqat taxta), 'himoya' yoki 'chet',
  // tomon: strelka tomoni yoki null, orqa: orqasidan qaraganda strelka tomoni (yozilmasa dunyoda o'sha tomonni ko'rsatadi) } ----------
  const uchlar = [], yangi = u => uchlar.push({ halqadan: 0, tomon: null, ...u, idlar: null, bolak: [], korinadi: false, panjara: null, belgi: null, strelka: null, konus: null });
  const QARSHI = { chap: 'ong', ong: 'chap' }, halqaniki = (t, W, tur) => yangi({ tur, x: t.x, y: t.y, tx: Math.cos(t.yon * Math.PI / 180), ty: Math.sin(t.yon * Math.PI / 180), W, tomon: t.tomon, orqa: t.orqa || QARSHI[t.tomon], konussiz: t.konus === false, devorda: !!t.devorda || !!t.faqatTaxta, bitta: !!t.devorda, faqatTaxta: !!t.faqatTaxta, past: t.past || 0 });
  for (const t of yolak.yopiq || []) halqaniki(t, t.eni, 'yopiq');
  for (const t of yolak.belgilar || []) halqaniki(t, K.strelka[0], 'belgi');
  const ustunBor = ([x, y]) => (T.doiralar || []).some(d => d[6] === 'ustun' && Math.hypot(d[0] - x, d[1] - y) < 1);
  for (const q of (yolak.himoya || []).map(h => Array.isArray(h) ? h : ustunBor(h.agar) ? h.chiziq : [])) for (let i = 1; i < q.length; i++) {      // siniq chiziqning har bo'lagi alohida; tx, ty: yo'ldan tashqariga
    const [ax, ay] = q[i - 1], [bx, by] = q[i], W = Math.hypot(bx - ax, by - ay), x = (ax + bx) / 2, y = (ay + by) / 2, k = yolak.yaqin(x, y); let tx = (by - ay) / W, ty = -(bx - ax) / W;
    if (tx * (x - yolak.x[k]) + ty * (y - yolak.y[k]) < 0) { tx = -tx; ty = -ty; } yangi({ tur: 'himoya', x, y, tx, ty, W });
  }
  // Xarita chetidagi ko'cha uchlari. Har ko'chaning ko'rinmas devorni kesib o'tgan joyidan ichkariga yuriladi: panjaraning o'rtasi devordan C.oldinda, ikki uchi C.yonZaxira metr
  // oldinda qoladigan birinchi nuqta.
  if (!chetsiz) {
    const ch = T.chegara, ich = (x, y) => Math.min(x - ch.minX, ch.maxX - x, y - ch.minY, ch.maxY - y), topilgan = [], bor = [];
    for (const r of shahar.city.roads) {
      if (r.cls > C.sinf || (r.fl & 2)) continue;
      const P = r.pts, W = r.width + 1;
      for (let i = 0; i < P.length - 1; i++) {
        const a = ich(P[i][0], P[i][1]), b = ich(P[i + 1][0], P[i + 1][1]); if (a > 0 === b > 0) continue;
        const f = a / (a - b), Q = [[P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f], ...(a > 0 ? P.slice(0, i + 1).reverse() : P.slice(i + 1))];
        let yaxshi = null, yurdi = 0;
        for (let j = 0; j < Q.length - 1 && yurdi < C.engUzoq && !(yaxshi && yaxshi.tamom); j++) {
          const dx = Q[j + 1][0] - Q[j][0], dy = Q[j + 1][1] - Q[j][1], L = Math.hypot(dx, dy); if (L < 0.01) continue;
          for (let d = 0; d < L && yurdi < C.engUzoq; d += 0.5, yurdi += 0.5) {
            const x = Q[j][0] + dx / L * d, y = Q[j][1] + dy / L * d, tx = -dx / L, ty = -dy / L, orta = ich(x, y), yon = Math.min(ich(x - ty * W / 2, y + tx * W / 2), ich(x + ty * W / 2, y - tx * W / 2)), ball = Math.min(orta / C.oldinda, yon / C.yonZaxira, 1);
            if (!yaxshi || ball > yaxshi.ball) yaxshi = { x, y, tx, ty, W, ball, tamom: ball >= 1 };
            if (yaxshi.tamom) break;
          }
        }
        if (yaxshi && yaxshi.ball > 0.2) topilgan.push(yaxshi);
      }
    }
    // bir joydagi ikki chiziq (magistral va yon yo'li) uchun bitta panjara; poyga yo'liga yaqini qo'yilmaydi
    topilgan.sort((a, b) => b.W - a.W);
    for (const u of topilgan) {
      if (bor.some(o => Math.abs((u.x - o.x) * o.tx + (u.y - o.y) * o.ty) < 3 && Math.abs(-(u.x - o.x) * o.ty + (u.y - o.y) * o.tx) < o.W / 2)) continue;
      let h = Infinity; for (let k = 0; k < yolak.soni; k += 4) h = Math.min(h, Math.hypot(yolak.x[k] - u.x, yolak.y[k] - u.y));
      if (h > C.halqadan) { bor.push(u); yangi({ tur: 'chet', x: u.x, y: u.y, tx: u.tx, ty: u.ty, W: u.W, halqadan: h }); }
    }
  }
  if (!R.length && !uchlar.length) return null;
  const nP = u => u.tur === 'belgi' || u.faqatTaxta ? 0 : Math.max(1, Math.round(u.W / K.panjara)), nB = u => u.tur !== 'chet' ? 0 : u.W >= 10 ? 2 : 1, nS = u => u.tomon ? Math.max(1, Math.min(3, Math.floor(u.W / 4.6))) : 0, nK = u => u.tur === 'belgi' || u.tur === 'himoya' || u.konussiz ? 0 : Math.max(3, Math.round((u.W - 1.2) / K.konusQator) + 1);
  const soni = f => uchlar.reduce((s, u) => s + f(u), 0);

  // ---------- 3. Shakllar ----------
  const guruh = new THREE.Group(); guruh.name = 'tosiqlar'; scene.add(guruh);
  const nomla = (m, nom) => { m.name = nom; if (shahar.env && shahar.env.reg) shahar.env.reg(m); return m; };      // nomsiz materialni shaharning qor kodi oqartiradi; reg: soya kaskadlari
  const kopnusxa = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = 0; m.visible = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; guruh.add(m); return m; };
  // konus: bitta jism, rangi balandligi bo'yicha: qora tag, to'q sariq, ikki oq belbog'
  const kh = K.konusBoyi, KAMAR = [[0, 0.065, 0x2a2a2c], [0.065, 0.28, 0xf2571d], [0.28, 0.4, 0xf4f2ec], [0.4, 0.5, 0xf2571d], [0.5, 0.68, 0xf4f2ec], [0.68, 1, 0xf2571d]], kr = y => (y < 0.05 ? 0.27 : y < 0.065 ? 0.27 - (y - 0.05) / 0.015 * 0.07 : 0.2 - 0.155 * (y - 0.065) / 0.935) * kh / 0.75;
  const prof = [new THREE.Vector2(0, 0)], profR = [0x2a2a2c]; for (const [y0, y1, c] of KAMAR)      /* birinchi nuqta: tagi yopiq. Ochiq edi, yiqilgan konus orqasidan shaffof qora halqa bo'lib ko'rinardi */ for (const y of y0 === 0 ? [0, 0.0499, 0.0649] : [y0 + 1e-4, y1]) { prof.push(new THREE.Vector2(kr(y), y * kh)); profR.push(c); } prof.push(new THREE.Vector2(0, kh)); profR.push(0xf2571d);
  const gK = new THREE.LatheGeometry(prof, 14), rang = new Float32Array(gK.attributes.position.count * 3), c0 = new THREE.Color();
  for (let i = 0; i < rang.length / 3; i++) c0.set(profR[i % prof.length]).toArray(rang, i * 3);
  gK.setAttribute('color', new THREE.BufferAttribute(rang, 3));
  const mKonus = kopnusxa(gK, nomla(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }), 'konus'), konus.length + soni(nK));
  // panjara, belgi va strelka: bitta rasm (512 × 640), uchta jism
  let mPanjara = null, mBelgi = null, mStrelka = null;
  if (uchlar.length) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 640; const g = c.getContext('2d');
    g.fillStyle = '#8b8f94'; g.fillRect(0, 0, 512, 640); g.fillStyle = '#3a3d44'; g.fillRect(256, 560, 256, 80);
    g.fillStyle = '#f5f3ee'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#d32626'; for (let i = -1; i < 6; i++) { const x = i * 102.4; g.beginPath(); g.moveTo(x + 55, 0); g.lineTo(x + 106, 0); g.lineTo(x + 51, 128); g.lineTo(x, 128); g.closePath(); g.fill(); }
    g.fillStyle = '#d32626'; g.fillRect(0, 128, 256, 256); g.strokeStyle = '#f5f3ee'; g.lineWidth = 10; g.beginPath(); g.arc(128, 256, 117, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#f5f3ee'; g.fillRect(42, 230, 172, 52);
    g.save(); g.translate(256, 128); g.fillStyle = '#f2c14e'; g.fillRect(0, 0, 256, 256); g.scale(256 / 110, 256 / 62); g.strokeStyle = g.fillStyle = '#1b1d22'; g.lineWidth = 2.6; g.strokeRect(2.4, 2.4, 105.2, 57.2);      // santimetrda: 110 × 62
    g.lineWidth = 8.5; g.beginPath(); g.moveTo(70, 52); g.lineTo(70, 29); g.arc(55, 29, 15, 0, Math.PI, true); g.lineTo(40, 34); g.stroke(); g.beginPath(); g.moveTo(26, 33); g.lineTo(54, 33); g.lineTo(40, 53); g.closePath(); g.fill(); g.restore();
    g.save(); g.translate(0, 384); g.scale(512 / 384, 172 / 128); g.fillStyle = '#f2c14e'; g.fillRect(0, 0, 384, 128); g.strokeStyle = '#1b1d22'; g.lineWidth = 12; g.strokeRect(6, 6, 372, 116); g.lineWidth = 26; for (let i = 0; i < 3; i++) { const u = 80 + i * 104; g.beginPath(); g.moveTo(u - 26, 24); g.lineTo(u + 26, 64); g.lineTo(u - 26, 104); g.stroke(); } g.restore();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const joyi = (x0, y0, x1, y1) => [(x0 + 2) / 512, 1 - (y1 - 2) / 640, (x1 - 2) / 512, 1 - (y0 + 2) / 640], YOL = joyi(0, 0, 512, 128), DOIRA = joyi(0, 128, 256, 384), QAYT = joyi(256, 128, 512, 384), UCH = joyi(0, 384, 512, 556), TEMIR = joyi(100, 590, 110, 600), QORA = joyi(360, 590, 370, 600);
    const birik = (qismlar, yon) => {                                      // [jism, old yuzining rasmi, orqa yuzining rasmi]: qolgan yuzlari yon rangida
      const P = [], N = [], U = [];
      for (const [q0, old, orqa] of qismlar) { const q = q0.index ? q0.toNonIndexed() : q0, p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { const z = n.getZ(i), r = z > 0.9 ? old || yon : z < -0.9 ? orqa || yon : yon; P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(r[0] + (r[2] - r[0]) * u.getX(i), r[1] + (r[3] - r[1]) * u.getY(i)); } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return G;
    };
    const quti = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), w = K.panjara, [sw, sh, sb] = K.strelka;
    const gP = birik([[quti(w - 0.06, 0.27, 0.035, 0, 0.98, 0), YOL, YOL], [quti(w - 0.06, 0.27, 0.035, 0, 0.5, 0), YOL, YOL], ...[-1, 1].flatMap(s => [[quti(0.06, 1.14, 0.06, s * (w / 2 - 0.28), 0.57, -0.045)], [quti(0.07, 0.05, 0.8, s * (w / 2 - 0.28), 0.03, -0.02)]])], TEMIR);
    const gB = birik([[new THREE.CylinderGeometry(0.035, 0.035, 2.78, 8).translate(0, 1.39, 0)], [new THREE.CircleGeometry(0.45, 28).translate(0, 2.33, 0.05), DOIRA], [new THREE.CircleGeometry(0.45, 28).rotateY(Math.PI).translate(0, 2.33, 0.045)], [quti(1.1, 0.62, 0.025, 0, 1.5, 0.05), QAYT], [quti(0.5, 0.05, 0.5, 0, 0.03, 0)]], TEMIR);
    const gS = birik([[quti(sw, sh, 0.04, 0, sb + sh / 2, 0), UCH], ...[-1, 1].map(s => [quti(0.1, sb, 0.1, s * (sw / 2 - 0.3), sb / 2, -0.03)])], QORA);
    const mat = nomla(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.1 }), 'yol_tosigi');      // sal o'zi yoritadi: qaytargich taxta kechqurun ham ko'rinsin
    const matS = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }); matS.name = 'strelka_taxta';      // poyga.js taxtachalari kabi; ikki tomonlama: chapga burilishda jism ko'zguda (x: -1)
    mPanjara = kopnusxa(gP, mat, soni(nP)); mBelgi = kopnusxa(gB, mat, soni(nB)); mStrelka = kopnusxa(gS, matS, soni(nS) * 2);
  }

  // ---------- 4. Konuslarning holati ----------
  const suriladi = [], suriladigan = u => u.tur === 'yopiq' && K.surilish.ogirlik > 0, yiqiladigan = u => u.tur === 'belgi' && !u.devorda && K.surilish.taxta > 0, XO = new THREE.Vector3(1, 0, 0);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), O = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0), BIR = new THREE.Vector3(1, 1, 1), SX = new THREE.Vector3();
  const yangiKonus = k => ({ x: k.x, y: k.y, x0: k.x, y0: k.y, z: yer(k.x, k.y), vx: 0, vy: 0, a: 0, ux: 1, uy: 0, yotdi: false, i: -1 });      // i: chizilayotgan nusxaning raqami, -1: chizilmaydi
  const halqada = konus.map(yangiKonus); let hol = [];                       // hol: hozir chizilayotgan konuslar
  const chizKonus = k => { O.set(-k.uy, 0, -k.ux).normalize(); Q.setFromAxisAngle(O, k.a); V.set(k.x, k.z + Math.sin(k.a) * 0.2 * kh / 0.75, -k.y); mKonus.setMatrixAt(k.i, M4.compose(V, Q, BIR)); mKonus.instanceMatrix.needsUpdate = true; };

  // ---------- 5. Panjarali to'siqlarni yig'ish: o'yinchi yaqinlashganda ----------
  function tayyorla(u) {
    const { x, y, tx, ty, W } = u, yon = Math.atan2(-tx, ty), joy = (oldin, chap) => [x - tx * oldin - ty * chap, y - ty * oldin + tx * chap];      // oldin: haydovchi tomonga, chap: ketish yo'nalishiga nisbatan chapga
    const n = nP(u), w = W / n; u.panjara = []; u.belgi = []; u.strelka = []; u.konus = [];
    const qiya = (oldin, chap, yarim) => { const [ax, ay] = joy(oldin, chap + yarim), [bx, by] = joy(oldin, chap - yarim), za = yer(ax, ay), zb = yer(bx, by); return [(za + zb) / 2, Math.atan2(zb - za, yarim * 2)]; };      // ikki oyog'i ham yerda tursin
    for (let i = 0; i < n; i++) {
      const chap = W / 2 - w * (i + 0.5), old = (i % 2 ? 0.12 : -0.12) * (u.tur === 'himoya' ? 0.3 : 1), [px, py] = joy(old, chap), [z, og] = qiya(old, chap, w / 2 - 0.3);
      u.panjara.push(new THREE.Matrix4().compose(V.set(px, z, -py), Q.setFromAxisAngle(UP, yon + (i % 2 ? 0.035 : -0.03)).multiply(Q2.setFromAxisAngle(Z, og)), SX.set(w / K.panjara, 1, 1)));
      if (suriladigan(u)) u.bolak.push({ u, x0: px, y0: py, yon0: Math.atan2(tx, -ty), burildi: yon + (i % 2 ? 0.035 : -0.03), w, M: u.panjara[i], uy: u.panjara[i].clone(), taxta: [], id: 0, t: null, i: -1, surildi: false, og: 0, ogT: 0, faza: i });
    }
    if (yiqiladigan(u)) { const [z, og] = qiya(0, 0, K.strelka[0] / 2 - 0.3), M = new THREE.Matrix4().compose(V.set(x, z, -y), Q.setFromAxisAngle(UP, yon).multiply(Q2.setFromAxisAngle(Z, og)), SX.set(K.strelka[0] / K.panjara, 1, 1)); u.bolak.push({ u, x0: x, y0: y, yon0: Math.atan2(tx, -ty), burildi: yon, w: K.strelka[0], M, uy: M.clone(), taxta: [], id: 0, t: null, i: -1, surildi: false, og: 0, ogT: 0, faza: 0, yengil: true, yotdi: 0 }); }
    for (let i = 0, m = nB(u); i < m; i++) { const [px, py] = joy(0.75, m === 1 ? 0 : (i ? -1 : 1) * W / 4); u.belgi.push(new THREE.Matrix4().compose(V.set(px, yer(px, py), -py), Q.setFromAxisAngle(UP, yon), BIR)); }
    const kt = W > K.kattaStrelka[0] ? K.kattaStrelka[1] : 1, old0 = u.tur === 'belgi' ? 0 : -0.55;
    for (let i = 0, m = nS(u); i < m; i++) for (const orqa of u.bitta ? [0] : [0, 1]) {      // orqasi: 6 sm keyinda, teskari qaragan ikkinchi taxta
      const chap = W / m * ((m - 1) / 2 - i), [px, py] = joy(old0 - orqa * 0.06, chap), [z, og] = qiya(old0, chap, kt * (K.strelka[0] / 2 - 0.3));
      u.strelka.push(new THREE.Matrix4().compose(V.set(px, z - (u.past || 0), -py), Q.setFromAxisAngle(UP, yon + orqa * Math.PI).multiply(Q2.setFromAxisAngle(Z, orqa ? -og : og)), SX.set((orqa ? u.orqa : u.tomon) === 'ong' ? kt : -kt, kt, 1)));
      if (u.bolak.length) { const M = u.strelka[u.strelka.length - 1], b = u.bolak.reduce((a, q) => Math.hypot(q.x0 - px, q.y0 - py) < Math.hypot(a.x0 - px, a.y0 - py) ? q : a); b.taxta.push({ M, uy: b.uy.clone().invert().multiply(M), i: -1 }); }      // taxta eng yaqin panjaraga mahkamlangan: u bilan suriladi
    }
    for (let i = 0, m = nK(u), old = u.tomon ? K.konusOldinda.yopiq : K.konusOldinda.chet; i < m; i++) { const chap = (W - 1.2) * (0.5 - i / (m - 1)), [px, py] = joy(old + (u.tomon ? 0 : 1.2 * (1 - Math.abs(chap) / (W / 2))), chap); u.konus.push(yangiKonus({ x: px, y: py })); }
  }
  // Chizilayotganlar ro'yxatini qayta yig'ish: halqadagi konuslar doim, panjaralilar yaqinda bo'lsa
  function yig() {
    hol = halqada.slice(); let p = 0, b = 0, s = 0;
    for (const u of uchlar) { if (!u.korinadi) { if (u.konus) for (const k of u.konus) k.i = -1; continue; } for (const q of u.bolak) { q.i = q.yengil ? -1 : p + u.panjara.indexOf(q.M); for (const o of q.taxta) o.i = s + u.strelka.indexOf(o.M); } for (const m of u.panjara) mPanjara.setMatrixAt(p++, m); for (const m of u.belgi) mBelgi.setMatrixAt(b++, m); for (const m of u.strelka) mStrelka.setMatrixAt(s++, m); hol.push(...u.konus); }
    hol.forEach((k, i) => { k.i = i; chizKonus(k); }); mKonus.count = hol.length; mKonus.visible = hol.length > 0;
    if (mPanjara) for (const [m, n] of [[mPanjara, p], [mBelgi, b], [mStrelka, s]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
  }
  function uchTekshir() {
    const x = mashina.h.x, y = mashina.h.y; let ozgardi = false;
    for (const u of uchlar) {
      const d = Math.hypot(u.x - x, u.y - y), kor = d < K.korinish + (u.korinadi ? 40 : 0), q = d < K.qattiq + (u.idlar ? 30 : 0);      // zaxira: chegarada miltillab turmasin
      if (kor !== u.korinadi) { u.korinadi = kor; ozgardi = true; if (kor && !u.panjara) tayyorla(u); }
      if (q && !u.idlar && !u.devorda) {
        for (const b of u.bolak) { qattiqQil(b); suriladi.push(b); }
        u.idlar = u.bolak.length ? [] : [tosiq.qosh({ x: u.x, y: u.y, yon: Math.atan2(u.ty, u.tx), uzunlik: u.tur === 'belgi' || u.tur === 'himoya' ? 0.24 : 0.5, en: u.W, nima: 'taxta' })];      // massasiz: urilganda qimirlamaydi
      } else if (!q && u.idlar) { for (const b of u.bolak) { uyiga(b); tosiq.ol(b.id); b.id = 0; b.t = null; suriladi.splice(suriladi.indexOf(b), 1); } u.idlar.forEach(i => tosiq.ol(i)); u.idlar = null; }
    }
    for (const b of suriladi) if (b.surildi && uzoqmi(b.t.x, b.t.y) && uzoqmi(b.x0, b.y0)) uyiga(b);
    if (ozgardi) yig();
  }

  // ---------- 5b. Suriladigan panjaralar ----------
  function chizPanjara(b) {                                                 // surilgan bo'lak: joyi va burilishi fizikadan, egilishi bu yerdan; ustidagi taxta u bilan birga
    const t = b.t, c = Math.cos(t.yon) * (b.w / 2 - 0.3), s = Math.sin(t.yon) * (b.w / 2 - 0.3), za = yer(t.x + c, t.y + s), zb = yer(t.x - c, t.y - s);
    b.M.compose(V.set(t.x, (za + zb) / 2 + (b.yotdi ? 0.05 : 0), -t.y), Q.setFromAxisAngle(UP, b.burildi + t.yon - b.yon0).multiply(Q2.setFromAxisAngle(Z, Math.atan2(zb - za, b.w - 0.6))).multiply(Q2.setFromAxisAngle(XO, -b.og)), SX.set(b.w / K.panjara, 1, 1));
    if (b.i >= 0) { mPanjara.setMatrixAt(b.i, b.M); mPanjara.instanceMatrix.needsUpdate = true; }
    for (const o of b.taxta) { o.M.multiplyMatrices(b.M, o.uy); if (o.i >= 0) { mStrelka.setMatrixAt(o.i, o.M); mStrelka.instanceMatrix.needsUpdate = true; } }
  }
  const qattiqQil = b => { b.id = tosiq.qosh({ x: b.x0, y: b.y0, yon: b.yon0, uzunlik: b.w - 0.08, en: b.yengil ? 0.24 : 0.4, massa: b.yengil ? K.surilish.taxta : K.surilish.ogirlik, nima: 'taxta' }); b.t = tosiq.holat(b.id); };
  function uyiga(b) { if (!b.surildi || !b.t) return; if (b.yotdi) { b.yotdi = 0; qattiqQil(b); } else tosiq.joyiga(b.id); b.surildi = false; b.og = b.ogT = 0; b.M.copy(b.uy); chizPanjara(b); }
  function panjaraQadam(dt) {
    const S = K.surilish, m = mashina.h;
    for (const b of suriladi) {
      const t = b.t, v = Math.hypot(t.vx, t.vy);
      if (b.yotdi) { const q = v > 0 ? Math.max(0, 1 - K.sekinlash * dt / v) : 0; t.vx *= q; t.vy *= q; t.w *= q; if (v > 0 && !T.ichidami(t.x + t.vx * dt, t.y + t.vy * dt)) { t.x += t.vx * dt; t.y += t.vy * dt; } t.yon += t.w * dt; continue; }      // yotgan taxta: to'qnashuvda yo'q, sirg'anib to'xtaydi
      if (b.yengil && v > 0.3) { tosiq.ol(b.id); b.id = 0; b.surildi = true; b.yotdi = Math.sign(t.vx * b.u.tx + t.vy * b.u.ty) || 1; t.vx *= 0.8; t.vy *= 0.8; t.w *= 0.4; hodisa.chiq('panjara', { kuch: v }); continue; }
      if (v < 1e-6 && !t.w) { if (Math.hypot(t.x - m.x, t.y - m.y) < S.yaqin) t.vx = 1e-9; continue; }      // «turibdi» deb hisoblanmasin: sekin turtki ham suradi (kuchi yetsa: ishqalanishni toqnashuv.js hisoblaydi)
      const ich = Math.max(0, (t.x - b.x0) * b.u.tx + (t.y - b.y0) * b.u.ty), a = 9.81 * 0.65 * (ich / S.tiralish) ** 2 * dt, k = v > a ? 1 - a / v : 0;
      t.vx *= k; t.vy *= k; t.w *= k; if (!b.surildi && v > 0.05) { b.surildi = true; hodisa.chiq('panjara', { kuch: v }); }
    }
  }
  function panjaraKadr(dt) {
    for (const b of suriladi) {
      if (!b.surildi) continue; if (b.yotdi) { if (Math.abs(b.og) < Math.PI / 2 - 0.03 || b.t.vx || b.t.vy) { b.ogT += 26 * dt; b.og = b.yotdi * Math.min(Math.PI / 2 - 0.02, Math.abs(b.og) + b.ogT * dt); chizPanjara(b); } continue; }
      const v = Math.hypot(b.t.vx, b.t.vy), nishon = Math.min(1, v / 2) * K.surilish.egilish; b.faza += v * dt * 9;
      b.ogT += ((nishon * (1 + 0.45 * Math.sin(b.faza * 2.3)) - b.og) * 160 - b.ogT * 13) * Math.min(dt, 0.03); b.og += b.ogT * Math.min(dt, 0.03);
      if (v > 0.01 || Math.abs(b.og) > 1e-3 || Math.abs(b.ogT) > 1e-2) chizPanjara(b);
    }
  }

  // ---------- 6. Turgan mashinalar ----------
  const mChiroq = new THREE.MeshBasicMaterial({ color: 0xff9a1f }), gChiroq = new THREE.BoxGeometry(0.17, 0.1, 0.05); mChiroq.name = 'avariya_chirogi';
  const qoyT = (q, x, y, yon) => { if (q.mx === x && q.my === y && q.mYon === yon) return; q.mx = x; q.my = y; q.mYon = yon; q.guruh.position.set(x, yer(x, y), -y); q.guruh.rotation.y = yon + Math.PI / 2; };
  for (const q of turgan) {
    q.guruh = oyin.model ? (await oyin.model.korgazma(q.kalit)).guruh : new THREE.Group(); q.chiroqlar = null;
    if (q.chiroq) { q.chiroqlar = new THREE.Group(); for (const [x, y, z, a] of K.avariya[q.kalit] || [1, -1].map(b => [q.S.en / 2 - 0.14, q.S.balandlik * 0.47, b * (q.S.uzunlik / 2 - 0.02), 0])) for (const b of [-1, 1]) { const m = new THREE.Mesh(gChiroq, mChiroq); m.position.set(b * x, y, z); m.rotation.y = b * Math.sign(z) * a * Math.PI / 180; q.chiroqlar.add(m); } q.guruh.add(q.chiroqlar); }
    qoyT(q, q.x, q.y, q.yon); guruh.add(q.guruh);
    q.id = tosiq.qosh({ x: q.x, y: q.y, yon: q.yon, uzunlik: q.S.uzunlik, en: q.S.en, massa: q.S.ogirlik, nima: 'mashina' });
  }
  const uzoqmi = (x, y) => Math.hypot(x - mashina.h.x, y - mashina.h.y) > K.qaytishUzoq;
  uchTekshir(); yig();

  // ---------- 7. Harakat ----------
  let yiqilgan = 0, soat = 0, uchSoat = 0;
  function joyiga(hammasi) {
    const tikla = k => { if (k.yotdi && (hammasi || uzoqmi(k.x, k.y) && uzoqmi(k.x0, k.y0))) { k.x = k.x0; k.y = k.y0; k.z = yer(k.x, k.y); k.vx = k.vy = k.a = 0; k.yotdi = false; if (k.i >= 0) chizKonus(k); } };
    halqada.forEach(tikla); for (const u of uchlar) if (u.konus) u.konus.forEach(tikla);
    for (const b of suriladi) if (hammasi || uzoqmi(b.t.x, b.t.y) && uzoqmi(b.x0, b.y0)) uyiga(b);
    for (const q of turgan) if (hammasi || uzoqmi(q.mx, q.my) && uzoqmi(q.x, q.y)) { tosiq.joyiga(q.id); qoyT(q, q.x, q.y, q.yon); }
  }
  hodisa.on('darvoza', d => { if (d.tur !== 'nazorat') joyiga(false); });
  hodisa.on('qaytdi', () => { uchSoat = 1; joyiga(false); });
  return oyin.tosiqlar = {
    qadam(dt) {
      if ((uchSoat += dt) > 0.4) { uchSoat = 0; if (uchlar.length) uchTekshir(); }
      if (suriladi.length) panjaraQadam(dt);
      const m = mashina.h, S = mashina.S, cf = Math.cos(m.yon), sf = Math.sin(m.yon), R2 = (S.uzunlik / 2 + 1) ** 2;
      for (let i = 0; i < hol.length; i++) {
        const k = hol[i], dx = k.x - m.x, dy = k.y - m.y;
        if (!k.yotdi && dx * dx + dy * dy < R2) {
          const u = dx * cf + dy * sf, w = -dx * sf + dy * cf;
          if (Math.abs(u) < S.uzunlik / 2 + 0.14 && Math.abs(w) < S.en / 2 + 0.14) {
            const v = Math.max(m.tezlik, 1), t = Math.sign(w) || 1; k.yotdi = true; yiqilgan++;
            k.vx = m.vx * 0.9 - sf * t * v * 0.18; k.vy = m.vy * 0.9 + cf * t * v * 0.18; const l = Math.hypot(k.vx, k.vy) || 1; k.ux = k.vx / l; k.uy = k.vy / l; hodisa.chiq('konus', { kuch: v });
          }
        }
        if (k.yotdi && (k.a < Math.PI / 2 || k.vx || k.vy)) {
          k.a = Math.min(Math.PI / 2, k.a + K.yiqilish * dt); const v = Math.hypot(k.vx, k.vy), d = K.sekinlash * dt, q = v > d ? 1 - d / v : 0;
          k.vx *= q; k.vy *= q; k.x += k.vx * dt; k.y += k.vy * dt; if (T.ichidami(k.x, k.y)) { k.x -= k.vx * dt; k.y -= k.vy * dt; k.vx = k.vy = 0; } k.z = yer(k.x, k.y); chizKonus(k);
        }
      }
    },
    kadr(dt) {
      if (suriladi.length) panjaraKadr(dt);
      soat += dt; const yoniq = soat % (2 * K.chiroq) < K.chiroq;
      for (const q of turgan) { const t = tosiq.holat(q.id); if (t) qoyT(q, t.x, t.y, t.yon); if (q.chiroqlar) q.chiroqlar.visible = yoniq; }
    },
    holat: () => ({ konus: hol.length, yiqilgan, turibdi: hol.filter(k => !k.yotdi).length, ...Object.fromEntries(['yopiq', 'belgi', 'himoya', 'chet'].map(q => [q, uchlar.filter(u => u.tur === q).length])), korinadi: uchlar.filter(u => u.korinadi).length, qattiq: uchlar.filter(u => u.idlar).length, surilgan: suriladi.filter(b => b.surildi).length, mashina: turgan.map(q => ({ kalit: q.kalit, x: +q.x.toFixed(1), y: +q.y.toFixed(1), surildi: +Math.hypot(q.mx - q.x, q.my - q.y).toFixed(2) })) }),
    konuslar: () => hol.map(k => [k.x, k.y, k.yotdi]), turgan: () => turgan.map(q => ({ x: q.x, y: q.y, yon: q.yon, uzunlik: q.S.uzunlik, en: q.S.en })),      // sinov uchun
    bolaklar: () => suriladi.filter(b => !b.yotdi).map(b => ({ x: b.t.x, y: b.t.y, yon: b.t.yon, uzunlik: b.w, surildi: Math.hypot(b.t.x - b.x0, b.t.y - b.y0) })),      // sinov uchun
    uchlar, joyiga, guruh, sozlama: K.surilish, mesh: { konus: mKonus, panjara: mPanjara, belgi: mBelgi, strelka: mStrelka },
  };
}
