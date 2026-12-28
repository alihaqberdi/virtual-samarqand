// Registonda haydash: kirish parvozi, erkin haydash, qaytish joylari, pastdagi maslahat. Boshlanish ekrani tanlash.js da, yo'lni u tanlaydi (hodisa: rejim).
// - Registon birinchi marta tanlanganda kamera maydon ustidan uch peshtoq yonidan o'tib, mashinaning ortiga qo'nadi (shahar.kocha.registon.parvoz nuqtalari). Yangi bosilgan istagan tugma
//   (klavish, sichqoncha, pult) parvozni kesadi, tugmaning o'zi ham ishlaydi. Parvoz tugaguncha mashina qo'l tormozida turadi. Keyingi safar parvozsiz.
// - Erkin haydash (oyin.rejim === 'registon'): soat, darvoza, burilish strelkasi yo'q (body.erkin), poyga.qadam chaqirilmaydi (asosiy.js), darvozalar ko'rinmaydi, xaritada poyga yo'li yo'q (xarita.js).
//   R: qayerdan bosilsa ham boshlash[0] ga, uchala peshtoqqa qaratib qaytaradi. Ko'rinmas devor yo'q: ko'chaga va shaharga chiqib ketsa bo'ladi.
// - Kamera bir joydan ikkinchisiga sakraganda (boshlanish ekrani, start, parvoz boshi) ekran bir lahza qorayib ochiladi: yangi joyning birinchi kadri uzoqroq chizilsa ham ko'rinmaydi.
// - kamera.js ga tegmaydi: u har kadrda haydash joyini to'liq yozadi, bu modul undan keyin ustidan yozadi. Shuning uchun modullar ro'yxatida oxirgi turadi.
// Manzil: &joy=registon to'g'ri maydonga ochadi (ekransiz, parvozsiz; &mashina= bilan ham); &parvoz=0 parvozsiz.
export const REGISTON = {
  davom: 7,               // s: parvoz
  yarimEn: 33,            // gradus: parvozda yotiq ko'rish burchagining yarmi (tor oynada tik burchak kengayadi)
  burchak: [46, 62],      // gradus: tik burchakning chegaralari
  qonish: 0.7,            // davomning shu ulushidan boshlab kamera haydash kamerasining o'ziga o'tadi
  engUzunKadr: 0.05,      // s: kadr kechiksa parvoz sakramaydi, shunga cho'ziladi
  ochilish: 0.35,         // s: parvozdan keyin ko'rsatkichlar, sakrashdan keyin ekran shu vaqtda ochiladi
  yurdi: 1,               // m/s: maslahat yozuvi mashina shundan tez yurgach yo'qoladi
};

const GR = Math.PI / 180, chek = (v, a, b) => Math.min(b, Math.max(a, v)), silliq = x => { const t = chek(x, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const USLUB = `
  body.kirish > :not(canvas):not(#manba):not(#sinov-belgi):not(#registon-parda):not(#yuklash) { opacity: 0 !important; transition: none !important; pointer-events: none !important; }
  body.kirish-tugadi > :not(canvas):not(#manba):not(#sinov-belgi):not(#registon-parda):not(#yuklash) { transition: opacity ${REGISTON.ochilish}s !important; }
  body.erkin #vaqt-blok, body.erkin #klavish, body.erkin #burilish { display: none; }
  #registon-parda { position: fixed; inset: 0; background: #0a1226; opacity: 0; visibility: hidden; pointer-events: none; }
  #registon-maslahat { position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 18px; width: max-content; max-width: calc(100vw - 470px); padding: 9px 16px; border-radius: 14px; background: var(--glass); border: 1px solid var(--line); font-size: 16px; font-weight: 600; transition: opacity 0.5s; pointer-events: none; }
  #registon-maslahat.yoq { opacity: 0; }
  #registon-maslahat span { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
  #registon-maslahat kbd { min-width: 28px; height: 28px; padding: 0 7px; font-size: 15px; }
  @media (max-width: 980px) { #registon-maslahat { max-width: 276px; gap: 6px 13px; padding: 8px 13px; font-size: 15px; } #registon-maslahat span { gap: 5px; } #registon-maslahat kbd { min-width: 25px; height: 25px; padding: 0 6px; font-size: 14px; } }
  @media (max-width: 700px) { #registon-maslahat { left: 50%; bottom: 210px; max-width: calc(100vw - 24px); } }
`;

// Eski ko'chaga (&kocha=0: kuchsiz kompyuterning yengil ko'rinishi) yangi Registon maydonini yengil darajada ulash. Quradigan kod umumiy (samarqand/js/registon/ula.js), bu yerda unga eski shaharning yorug'ligi va to'qnashuvi beriladi.
// Qaytargani { registon: { boshlash, parvoz, parvozVaqt, ichida }, ula(T) } yoki null: unda eski Registon qoladi, «Registon» tugmasi chiqmaydi
export async function eskiKochaga({ shahar, renderer, nafas = async () => {} }) {
  const { scene, env, city, sites } = shahar, F = sites.F, bor = f => o => Math.abs(o.position.x - f.cx) < 0.01 && Math.abs(o.position.z + f.cy) < 0.01, yodgor = scene.children.find(g => g.children.some(bor(F.plaza)) && g.children.some(bor(F.sherdor)));
  if (!yodgor) throw new Error('eski madrasalar guruhi topilmadi');
  const { registonUla } = await import('../../samarqand/js/registon/ula.js'); await nafas();
  // ulash: eski shaharning yorug'ligi va soyasi (env). Naqshning o'z shader qo'shimchasi (ravoq ichi, sir yaltirashi) saqlanadi; yangi ko'chaning yorug'lik formulalari (uchinchi kirish) bu yerda ishlamaydi, olinmaydi
  const ulash = (m, kalit) => { const f = m.onBeforeCompile, k = m.customProgramCacheKey(), bino = kalit.includes('|bino|'); if (bino) env.hero(m); else env.reg(m, 'registon'); const h = m.onBeforeCompile, a = m.customProgramCacheKey(); m.onBeforeCompile = (sh, r) => { h.call(m, sh, r); f.call(m, sh, r); }; m.customProgramCacheKey = () => a + '|' + k; };
  const reg = await registonUla({ asl: city, xom: sites, yodgor, renderer, ulash, par: new URLSearchParams('daraja=yengil'), havo: 'textureLod(tOsmon, osmonUv(hq), 4.0).rgb', son: shahar.son }); if (!reg) return null;
  reg.guruh.traverse(o => { if (o.isMesh) { const m = [].concat(o.material)[0]; o.receiveShadow = true; o.castShadow = !m.transparent; } }); scene.add(reg.guruh);
  for (const [x, y, r] of reg.ustun) shahar.daraxtlar.push([x, y, r, 0, 0, 0, 'ustun', 'chiroq']);
  return { reg, registon: { boshlash: reg.boshlash, parvoz: reg.parvoz, parvozVaqt: reg.parvozVaqt, ichida: reg.ichida },
    ula(T) { const q = T.qoplama, y = T.yolda; T.qoplama = (x, z) => { const a = reg.yer(x, z); return a ? a.h : q(x, z); }; T.yolda = (x, z) => reg.yer(x, z) ? true : y(x, z); } };
}

export async function ula(oyin) {
  const reg = oyin.registon; if (!reg || !oyin.joyga) return null;
  const { THREE, camera, mashina, kamera, boshqaruv, shahar, hodisa, poyga } = oyin, K = REGISTON, par = new URLSearchParams(location.search), sinf = document.body.classList;
  oyin.sozlama.REGISTON = K;
  const uslub = document.createElement('style'); uslub.textContent = USLUB; document.head.appendChild(uslub);
  const parda = document.createElement('div'); parda.id = 'registon-parda'; parda.setAttribute('aria-hidden', 'true');
  const mas = document.createElement('div'); mas.id = 'registon-maslahat'; mas.className = 'soya yoq';
  mas.innerHTML = '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> haydash</span><span><kbd>R</kbd> maydonga qaytish</span><span><kbd>M</kbd> xarita</span><span class="radio-qator"><kbd>K</kbd> radio</span><span class="vaqt-qator"><kbd>T</kbd> kunduz, shom, tun</span>';
  const yuk = document.getElementById('yuklash'); for (const q of [mas, parda]) document.body.insertBefore(q, yuk);

  // ---------- parvoz yo'li: t soniyadagi kamera. ox: haydash kamerasi, har kadrda yangidan o'qiladi: oxirgi kadr aynan u ----------
  const V = () => new THREE.Vector3(), ox = { p: V(), q: new THREE.Quaternion(), fov: 57 }, J = V(), N = V(), Q = reg.parvoz.map(([x, y, h, a, b, c]) => [new THREE.Vector3(x, h, -y), new THREE.Vector3(a, c, -b)]), m = Q.length - 1;
  const oxirOl = () => { ox.p.copy(camera.position); ox.q.copy(camera.quaternion); ox.fov = camera.fov; }, fovQoy = f => { if (Math.abs(camera.fov - f) > 1e-3) { camera.fov = f; camera.updateProjectionMatrix(); } };
  const egri = (chiq, k, s) => { const i = Math.min(m - 1, Math.floor(s)), t = s - i, q = j => Q[chek(j, 0, m)][k], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), f = o => 0.5 * (2 * b[o] + (c[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * c[o] - d[o]) * t * t + (3 * b[o] - a[o] - 3 * c[o] + d[o]) * t * t * t); return chiq.set(f('x'), f('y'), f('z')); };      // Catmull-Rom
  const vaqt = x => { const e = 0.16, s = 1 / (1 - e); return x < e ? s * x * x / (2 * e) : x > 1 - e ? 1 - s * (1 - x) * (1 - x) / (2 * e) : s * (x - e / 2); };      // boshida va oxirida sekin, o'rtasi bir tekis
  function qoy(t) {
    const x = chek(t / K.davom, 0, 1), s = vaqt(x) * m, w = silliq((x - K.qonish) / (1 - K.qonish)), f0 = chek(2 * Math.atan(Math.tan(K.yarimEn * GR) / camera.aspect) / GR, K.burchak[0], K.burchak[1]);
    egri(J, 0, s); egri(N, 1, s); camera.position.copy(J); camera.lookAt(N);
    if (w > 0) { camera.position.lerp(ox.p, w); camera.quaternion.slerp(ox.q, w); } fovQoy(f0 + (ox.fov - f0) * silliq((x - 0.45) / 0.55));
  }

  // ---------- sakrash: qora parda bir kadrda yopiladi, yangi joy chizilgach ochiladi ----------
  let pardaS = 0;
  const yop = () => { parda.style.transition = 'none'; parda.style.opacity = '1'; parda.style.visibility = 'visible'; pardaS = 3; };      // 3 kadr
  const och = () => { parda.style.transition = `opacity ${K.ochilish}s, visibility ${K.ochilish}s`; parda.style.opacity = '0'; parda.style.visibility = 'hidden'; };

  // ---------- holat ----------
  let parvoz = false, t = 0, korildi = par.get('parvoz') === '0' || window.matchMedia('(prefers-reduced-motion: reduce)').matches, kesildi = null, pult = null, maslahat = false, yurdiS = 0;
  const JOYIDA = { gaz: 0, tormoz: 0, rul: 0, stsepleniye: 0, qolTormoz: 0.28 };
  const maslahatQoy = v => { if (maslahat !== v) { maslahat = v; mas.classList.toggle('yoq', !v); } };
  function boshla() { parvoz = korildi = true; t = 0; kesildi = null; pult = oyin.belgiTugma != null; sinf.remove('kirish-tugadi'); sinf.add('kirish'); boshqaruv.sensor(JOYIDA); hodisa.chiq('kirish', { holat: 'boshlandi' }); }
  function tugat(sabab) {
    if (!parvoz) return; parvoz = false; kesildi = sabab || null; boshqaruv.sensor(null);
    sinf.add('kirish-tugadi'); sinf.remove('kirish'); setTimeout(() => sinf.remove('kirish-tugadi'), K.ochilish * 1000 + 50); hodisa.chiq('kirish', { holat: 'tugadi', kesildi: !!sabab });
  }
  // Tovush va media tugmalari hamda yolg'iz Shift, Ctrl, Alt, Win hisobga kirmaydi. Klavish yutilmaydi: boshqaruv uni shu zahoti oladi. t > 0: parvozni ochgan bosishning o'zi kesmaydi
  window.addEventListener('keydown', e => { if (parvoz && t > 0 && !e.repeat && !/^(Shift|Control|Alt|Meta|OS|Audio|Media|Volume)/.test(e.code)) tugat('klavish ' + e.code); }, true);
  window.addEventListener('pointerdown', () => { if (parvoz && t > 0) tugat('bosish'); }, true);
  const rejimga = r => {
    if (poyga.korinsin) poyga.korinsin(r !== 'registon'); yurdiS = 0;
    if (r === 'registon' && !korildi) boshla(); else tugat('rejim');
  };
  hodisa.on('rejim', q => { rejimga(q.rejim || 'registon'); if (!q.kod) yop(); });

  // R: doim birinchi boshlanish joyi, uch peshtoqqa qarab (asosiy.js, qaytar). Eng yaqin joyga qaytarish sinalgan: Tillakori oldida bosilganda mashina bo'sh ko'chaga qarab qolardi
  oyin.registonJoyi = () => { const j = reg.boshlash[0]; return { x: j.x, y: j.y, yon: j.burch * GR, nom: j.nom, uzoq: Math.hypot(j.x - mashina.h.x, j.y - mashina.h.y) }; };

  // Isitish: parvozdan ko'rinadigan joylarning rasmlari videokartaga yuklash pardasi ostida o'tib tursin, parvozning birinchi kadri qotib qolmasin. Hozir chaqirilmaydi: shakllar parda ochilgach fonda o'tadi (asosiy.js, isitFonda). Har ko'rinishdan keyin
  // keyin() kutiladi (ula() ichida, tayyor bo'lmagan shaderlar bilan chizilganda sahifa 2 s qotardi)
  const tan = oyin.tanlash; let isitish = 0;
  async function isitBolib(keyin) {
    if (!tan || korildi) return; const t0 = performance.now(), IC = shahar.kocha && shahar.kocha.ichki, p = camera.position.clone(), q = camera.quaternion.clone(), f = camera.fov; ox.p.copy(p); ox.q.copy(q); ox.fov = f;
    for (const x of [0, 0.3, 0.62]) { qoy(x * K.davom); camera.updateMatrixWorld(); if (IC) IC.tasvir.chiz(shahar.scene, camera, 0); else { shahar.kadrOldi(0); shahar.chiz(); } await keyin(); }
    camera.position.copy(p); camera.quaternion.copy(q); fovQoy(f); camera.updateMatrixWorld(); isitish = Math.round(performance.now() - t0);
  }
  if (par.get('joy') === 'registon') { korildi = true; if (tan) tan.ket('registon'); else { oyin.rejim = 'registon'; const b = reg.boshlash[0]; oyin.joyga({ x: b.x, y: b.y, yon: b.burch * GR }); sinf.add('erkin'); rejimga('registon'); } och(); pardaS = 0; }
  else if (tan) rejimga('registon-ekran');

  oyin.kirish = { isitBolib, holat: () => ({ parvoz, t: +t.toFixed(3), davom: K.davom, korildi, kesildi, isitish, maslahat, rejim: oyin.rejim }), qoy: s => { oxirOl(); qoy(s); }, boshla, tugat, qayta: () => { tugat('sinov'); korildi = false; } };      // sinov uchun
  return {
    kadr(dt) {
      if (pardaS > 0 && --pardaS === 0) och();
      const sahna = sinf.contains('tanlash');
      if (parvoz) {
        if (sahna || oyin.pauzada) tugat('sahna'); else if (pult === false && oyin.belgiTugma != null) tugat('pult');
        else { boshqaruv.sensor(JOYIDA); if (!pardaS) t += Math.min(dt, K.engUzunKadr); if (t >= K.davom) tugat(); else { oxirOl(); qoy(t); } }      // shu kadrdan boshlab ekranda haydash kamerasining o'zi
      }
      if (!sahna && oyin.rejim === 'registon' && !parvoz) { if (mashina.h.tezlik > K.yurdi) yurdiS += dt; maslahatQoy(yurdiS < 0.15); } else maslahatQoy(false);
    },
  };
}
