// Yangi ko'cha sahifasining ochilishi. Soya va osmon bu yerda three ning o'zidan emas (samarqand/js/kocha/), shuning uchun ularning
// oldindan yig'ilishi yo'q; yashirin narsa ko'rinib turgandek yig'iladi (shaderYig, korsatib); birinchi chizishda kadr tashqarisidagilar ham chiziladi (isit).
// O'yinning ochilishi bo'laklarga bo'linadi: har bo'lakdan keyin brauzerga navbat beriladi, shuning uchun kuchsiz noutbukda ham sahifa qotib qolmaydi.
// Nega: birinchi marta kirgan odamda brauzer 50 ga yaqin shaderni noldan yig'adi. Hammasi birdan so'ralsa yoki tayyor bo'lmagani chizilsa, sahifa 6-8 s muzlaydi (ikki yadroda o'lchangan).
// Tayyor shader ham videokarta jarayonining navbati bo'shashini kutadi (bitta chaqiruv 745 ms ushlagan): shuning uchun birinchi ishlatish navbat bo'sh paytda, bittalab qilinadi.
// Muzlashning o'zi: Windows shaderlarni videokarta jarayonining oqimlarida yig'adi, ularning ustuvorligi sahifanikidan yuqori. Shunday oqimlar soni protsessor
// yadrolari soniga yetsa, sahifaga va ekran chizuvchisiga navbat umuman tegmaydi. Shuning uchun bir vaqtda nechta shader yig'ilishi navbat kechikishiga qarab tanlanadi.
export const OCHILISH = {
  bolak: 60,            // ms: shuncha uzluksiz ishlangach, brauzerga navbat beriladi
  birdan: [1, 2, 8],    // bir vaqtda yig'iladigan shaderlar: qolgan ish bilan yonma-yon; faqat shaderlar qolganda; eng ko'pi. Navbat vaqtida tegsa, bittadan ko'payadi, kech tegsa, shundan oshmaydi
  avval: /^kuzov_oyna/,      // eng og'ir shaderlar (nomi bo'yicha): birinchi bo'lib, yakka-yakka yig'iladi. Yonida boshqasi ham yig'ilsa, ikki yadroli noutbuk 0,5-0,6 s qotardi
  kech: [30, 120],      // ms: navbat shundan kam kechiksa vaqtida, shundan ko'p kechiksa kech
  shaderlar: 94,        // odatda shuncha bo'ladi: ekrandagi «31 / 43» uchun, haqiqiy soni ko'proq chiqsa, o'zi oshadi
  isit: 3,              // birinchi chizishda sahna shuncha guruhga bo'linadi
  shaderKut: 40,        // s: shundan uzoqqa cho'zilsa, kutilmaydi (qolgani chizilgan paytda yig'iladi)
  ravon: [4, 60, 1500], // parda shuncha kadr ketma-ket shu ms dan qisqa bo'lgach ochiladi; ko'pi bilan shuncha ms kutiladi
  jim: 12,              // s: yuklashda shuncha vaqt hech narsa kelmasa, kutilayotgan modul tashlab ketiladi
};

let oxirgi = performance.now();
const kut = ms => new Promise(hal => setTimeout(hal, ms));
// Keyingi kadrni kutish. Varaq oldinda bo'lmasa brauzer kadr bermaydi: shunda ham to'xtab qolmaymiz
export const nafas = () => new Promise(hal => {
  let bitdi = false;
  const f = () => { if (!bitdi) { bitdi = true; oxirgi = performance.now(); hal(); } };
  requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120);
});
export const nafasKerak = async (chegara = OCHILISH.bolak) => { if (performance.now() - oxirgi > chegara) await nafas(); };

// Videokarta jarayoni oldingi buyruqlarni bajarib bo'ldimi. Sahifani ushlab turmaydi: javob keyingi navbatda keladi
export function gpuNavbat(gl) {
  let belgi = null;
  const qoy = () => { if (belgi) gl.deleteSync(belgi); belgi = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); };
  const boshmi = () => { if (!belgi) return true; if (gl.getSyncParameter(belgi, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost()) return false; gl.deleteSync(belgi); belgi = null; return true; };
  return { qoy, boshmi, async kut(engKop = 5) { qoy(); const b = performance.now(); while (!boshmi() && performance.now() - b < engKop * 1000) await kut(4); await nafasKerak(0); } };
}

// Kechroqqa qoldirilgan guruh (userData.kechroq) butunlay tashlab ketiladi: uni egasi parda ochilgandan keyin o'zi yig'adi va ko'rsatadi
const yur = (o, f) => { if (o.userData.kechroq) return; f(o); for (const c of o.children) yur(c, f); };
const korinadimi = (o, scene) => { for (let q = o; q && q !== scene; q = q.parent) if (!q.visible) return false; return true; };

// Hamma shader: bir nechtadan yig'ishga beriladi, tayyor bo'lgani bittalab birinchi ishlatishdan o'tkaziladi. Shahar qurilgan zahoti boshlanadi va qolgan ish (yo'lak, to'siqlar, modullar)
// bilan yonma-yon yuradi. qosh: sahnada yo'q shaderlarni beradigan funksiyalar. boshi: chaqirilguncha berilgan shaderlar (atrof, osmon) tayyor. tugat(): keyin qo'shilgan narsalarni ham olib, oxirigacha kutadi. xabar(tayyor, jami): ekrandagi son
// ustki: hamma narsa ustidan chiziladigan materiallar (soya xaritasi, burchak qorayishi): yangi ko'cha ularni o'zi, chiroqsiz bo'sh sahnada (bosh) chizadi. Narsaning o'z soya materiali (userData.soyaMat) ham shunday. Oldindan yig'ilmasa, yettitasi
// birinchi to'liq kadrda birdan yig'ilib, sahifani 3,7 s to'xtatardi (ikki yadroda o'lchangan)
export function shaderYig({ renderer, scene, camera, qosh = [], ustki = [], bosh = null, xabar = () => {} }) {
  const gl = renderer.getContext(), P = renderer.info.programs, V = gpuNavbat(gl), t0 = performance.now(), navbat = [], rasmlar = [], chiroqlar = [], korilgan = new Set(), bolgan = new Set(), ogirlar = new Set(), kech = [], [yonma, engKam, engKop] = OCHILISH.birdan;
  // Bitta material har xil turdagi narsada (yakka, ko'p nusxali, boshqa ma'lumotli shakl) alohida shader oladi
  const tur = o => [o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.isPoints, o.receiveShadow, Object.keys(o.geometry && o.geometry.attributes || {}).sort()].join('|');
  // Yashirin narsaning (yo'l belgisi, kech effekt) shaderi parda ochilishini kutmaydi: kech ro'yxatiga tushadi, uni qolgani() fonda bittadan yig'adi
  const yangilar = () => {
    // three har compile() da chiroqlarni topish uchun butun sahnani aylanib chiqadi (bu yerda yuz martadan ko'p): ro'yxati bir marta olinadi
    const yangi = []; chiroqlar.length = 0; scene.traverseVisible(o => { if (o.isLight) chiroqlar.push(o); });
    for (const ildiz of scene.children) yur(ildiz, o => {
      const kor = korinadimi(o, scene);
      if (bosh && o.isMesh && (kor || o.userData.soyaMat)) for (const m of o.userData.soyaMat ? [o.userData.soyaMat] : ustki) {
        const k = m.uuid + !!o.isInstancedMesh + !!o.instanceColor; if (korilgan.has(k)) continue; korilgan.add(k);
        const nusxa = Object.create(o, { material: { value: m } }); yangi.push({ o: null, sahna: bosh, traverse: f => f(nusxa), traverseVisible() {} });      // narsaning o'ziga tegilmaydi
      }
      if (!o.material) return; const M = [].concat(o.material), k = M.map(m => m.uuid + ':' + m.version).join() + tur(o); if (korilgan.has(k)) return;
      korilgan.add(k); (kor ? yangi : kech).push({ o, avval: OCHILISH.avval.test(o.name), traverse: f => f(o), traverseVisible() {} }); if (!kor) return;
      for (const m of M) for (const x in m) { const t = m[x]; if (t && t.isTexture && !t.isRenderTargetTexture && t.version > 0 && t.image && !korilgan.has(t)) { korilgan.add(t); rasmlar.push(t); } }
    });
    navbat.push(...yangi.filter(q => q.avval), ...yangi.filter(q => !q.avval));
  };
  // Yangi ko'cha yig'ishdan oldin o'yinning ko'rinib turgan materiallariga o'z yorug'ligini ulaydi (kocha/oyin.js, narsalar). Yashirin turgani (tutun, uchqun, boshqa mashina) ham shu yo'ldan o'tsin:
  // aks holda u ulanmagan holda yig'iladi va haydash paytida birinchi ko'ringanda qaytadan yig'ilib, kadrni to'xtatadi. Chiroqlar ro'yxati oldin olingan: ularning soni o'zgarmaydi
  const korsatib = (o, f) => { const Y = []; for (let q = o; q && q !== scene; q = q.parent) if (!q.visible) { q.visible = true; Y.push(q); } try { f(); } finally { for (const q of Y) q.visible = false; } };
  const yig = q => { if (q.oz) { q.oz(); return; } if (q.sahna) { renderer.compile(q, camera, q.sahna); return; } korsatib(q.o, () => { scene.traverseVisible = f => chiroqlar.forEach(f); try { renderer.compile(q, camera, scene); } finally { delete scene.traverseVisible; } }); };
  const iz = [];      // qaysi shader shu yerda yig'ildi va necha ms da tayyor bo'ldi (yuklanish.shader.iz)
  let i = 0, r = 0, birdan = engKam, chegara = engKop, engKech = 0, tugatildi = false, boshiHal;
  const boshidagi = [...P], boshi = new Promise(hal => { boshiHal = hal; });
  const poyla = async () => {
    const b = performance.now(); await kut(4); const d = performance.now() - b - 4; engKech = Math.max(engKech, d); if (!tugatildi) return;
    if (d > OCHILISH.kech[1]) birdan = chegara = Math.max(engKam, Math.min(chegara, Math.floor(birdan)) - 1); else if (d < OCHILISH.kech[0]) birdan = Math.min(chegara, birdan + 0.04);
  };
  const ish = (async () => {
    yangilar(); navbat.push(...qosh.map(oz => ({ oz })));
    while (performance.now() - t0 < OCHILISH.shaderKut * 1000 && !gl.isContextLost()) {
      let tayyor = null, yolda = 0, ogir = false;
      for (const p of P) if (!bolgan.has(p)) { yolda++; if (!tayyor && p.isReady()) tayyor = p; else if (ogirlar.has(p)) ogir = true; }
      if (!yolda && i >= navbat.length && r >= rasmlar.length && tugatildi) break;
      if (!V.boshmi()) { await poyla(); continue; }
      if (tayyor) { tayyor.getUniforms(); tayyor.getAttributes(); bolgan.add(tayyor); { const z = iz.find(q => q[2] === tayyor); if (z) { z[1] = Math.round(performance.now() - t0) - z[1]; z[2] = null; } } xabar(bolgan.size, Math.max(P.length, OCHILISH.shaderlar)); if (boshiHal && boshidagi.every(p => bolgan.has(p))) { boshiHal(); boshiHal = null; } }
      else if (i < navbat.length && yolda < (tugatildi && !ogir && !navbat[i].avval ? Math.floor(birdan) : yonma)) {
        const n = P.length, b = performance.now();
        while (i < navbat.length && P.length === n && performance.now() - b < OCHILISH.bolak) { const q = navbat[i++]; yig(q); if (q.avval) for (let k = n; k < P.length; k++) ogirlar.add(P[k]); }
        if (P.length > n) { V.qoy(); for (let k = n; k < P.length; k++) iz.push([P[k].name || navbat[i - 1].o && navbat[i - 1].o.name || P[k].type, Math.round(performance.now() - t0), P[k]]); }
      } else if (r < rasmlar.length) { const b = performance.now(); do renderer.initTexture(rasmlar[r++]); while (r < rasmlar.length && performance.now() - b < 10); V.qoy(); }      // shader kutilayotganda rasmlar videokartaga yuboriladi: birinchi kadrda birdan yuborilmaydi
      else { await poyla(); continue; }
      await nafasKerak();
    }
  })().catch(x => console.warn('shaderlar oldindan tayyorlanmadi', x)).finally(() => { if (boshiHal) boshiHal(); });
  const kechIz = [];      // [nomi, so'rash ms, tayyor bo'lguncha ms]
  // Parda ochilgandan keyin: qolgan shaderlar bittadan, haydash ustidan. kadr(): keyingi chizilgan kadr; muddat: ms, shundan keyin to'xtaydi (qolganini keyin yana chaqirsa bo'ladi)
  async function qolgani(kadr, muddat = 1e9) {
    const b = performance.now(); chiroqlar.length = 0; scene.traverseVisible(o => { if (o.isLight) chiroqlar.push(o); });
    while (kech.length && performance.now() - b < muddat && !gl.isContextLost()) {
      const q = kech.shift(), n = P.length; if (!q.o.parent) continue; const a = performance.now(); yig(q); const c = performance.now(); if (P.length === n) continue; const Y = P.slice(n);
      for (const p of Y) { while (!p.isReady() && !gl.isContextLost()) await kadr(); p.getUniforms(); p.getAttributes(); bolgan.add(p); await kadr(); }
      kechIz.push([Y[0].name || q.o.name || Y[0].type, Math.round(c - a), Math.round(performance.now() - c)]);
    }
    return kech.length;
  }
  return { boshi, qolgani, kechIz, async tugat() { yangilar(); tugatildi = true; await ish; return { soni: P.length, ishlatildi: bolgan.size, turlari: navbat.length, rasmlar: r, birdan: +birdan.toFixed(1), engKech: Math.round(engKech), kech: kech.length, iz: iz.map(q => q.slice(0, 2)), ms: Math.round(performance.now() - t0) }; } };
}

// Birinchi chizish ham bo'laklab: har safar sahnaning bir qismi chiziladi, shakllari va soya shaderlari videokartaga oz-ozdan boradi. Hammasi birdan chizilsa, sahifa 0,2-0,4 s ushlanib qolardi.
// Parda ostida ishlaydi, oxirida ko'rinish belgilari joyiga qaytadi. chiz(): bitta kadr, keyin(): videokartani kutish
// Kadr tashqarisida turgan bo'laklar ham chiziladi (frustumCulled o'chirib turiladi): haydab borayotganda yangi ko'cha ochilsa, uning shakli videokartaga shu yerda o'tib bo'lgan bo'ladi
export async function isit({ scene, camera, chiz, keyin }) {
  const B = 1 << 30, eski = camera.layers.mask, narsa = [], chiroq = [], hajm = [], bosh = [];
  const kor = o => { if (!o.visible || o.userData.kechroq) return; f(o); for (const c of o.children) kor(c); };
  const f = o => {
    if (o.isLight) { chiroq.push(o); return; } if (!o.material || !o.geometry) return; if (o.isInstancedMesh && !o.count && o.instanceMatrix.count) { bosh.push(o); o.count = 1; }
    let s = 2000; for (const k in o.geometry.attributes) { const a = o.geometry.attributes[k]; s += a.count * a.itemSize; } narsa.push(o); hajm.push(s);
  };
  for (const o of scene.children) kor(o);
  const ulush = hajm.reduce((a, b) => a + b, 0) / OCHILISH.isit; let i = 0, n = 0;
  camera.layers.mask = B; for (const o of chiroq) o.layers.mask |= B;      // chiroqlar har chizishda hammasi: ularning soni shaderga kiradi
  try {
    while (i < narsa.length) {
      const bosh = i; for (let s = 0; i < narsa.length && s < ulush; i++) { s += hajm[i]; narsa[i].layers.mask |= B; }
      chiz(); n++; for (let k = bosh; k < i; k++) narsa[k].layers.mask &= ~B; await keyin();
    }
  } finally { camera.layers.mask = eski; for (const o of [...chiroq, ...narsa]) o.layers.mask &= ~B; for (const o of bosh) o.count = 0; }
  return n;
}

// Parda ochilgandan keyin: kadr tashqarisidagi bo'laklarning shakli videokartaga oz-ozdan, mashinaga yaqinidan boshlab o'tkaziladi. Har kadrda bir nechtasi kadrda bo'lmasa ham chiziladi (kesilib ketadi, ko'rinmaydi),
// shunda haydab borayotganda yangi ko'cha ochilganda kadr to'xtamaydi. kadr() videokarta oldingisini olib bo'lishini ham kutsin: aks holda hammasi navbatda yig'ilib, 1 s to'xtatadi. joy(): [x, y]; kadr(): keyingi chizilgan kadr; ulush: bir kadrga necha son (float)
export async function isitFonda({ scene, joy, kadr, ulush = 2.5e5 }) {
  const L = []; for (const o of scene.children) (function kor(o) {
    if (!o.visible || o.userData.kechroq) return; const g = o.geometry;
    if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && g && g.boundingSphere) { let s = 0; for (const k in g.attributes) { const a = g.attributes[k]; if (a.array) s += a.count * a.itemSize; } if (s) { const c = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld); L.push([o, c.x, -c.z, g.boundingSphere.radius, s]); } }
    for (const c of o.children) kor(c);
  })(o);
  const p = joy(), uz = q => Math.hypot(q[1] - p[0], q[2] - p[1]) - q[3]; L.sort((a, b) => uz(a) - uz(b)); let n = 0;
  while (L.length) { const Q = []; for (let s = 0; L.length && s < ulush;) { const q = L.shift(); s += q[4]; if (q[0].frustumCulled) { q[0].frustumCulled = false; Q.push(q[0]); } } await kadr(); for (const o of Q) o.frustumCulled = true; n += Q.length; }
  return n;
}

// Parda faqat kadrlar ravon kela boshlagach ochiladi: birinchi kadrlardagi mayda tayyorgarlik (ekrandagi yozuvlarning rasmi, effektlar) uning ostida o'tadi. chiz(): bitta kadr
export async function ravon(chiz) {
  const [ketma, uzun, engKop] = OCHILISH.ravon, t0 = performance.now(); let n = 0, soni = 0;
  while (n < ketma && performance.now() - t0 < engKop && !document.hidden) { const b = performance.now(); chiz(); soni++; await nafas(); n = performance.now() - b < uzun ? n + 1 : 0; }
  return [soni, Math.round(performance.now() - t0)];
}

// Modul faqat haqiqatan kelmay qolsa tashlab ketiladi: fayl kelayotgan bo'lsa yoki sahifaning o'zi band bo'lsa, kutiladi. keldi(): shu paytgacha kelgan hajm (index.html, window.__yuk)
export function kutib(vada, keldi = () => window.__yuk ? window.__yuk.belgi() : 0) {
  let jim = 0, oldin = keldi(), soat = 0;
  const kech = new Promise(hal => { soat = setInterval(() => { const k = keldi(); if (k !== oldin) { oldin = k; jim = 0; } else if ((jim += 0.25) >= OCHILISH.jim) hal('kech'); }, 250); });
  return Promise.race([vada, kech]).finally(() => clearInterval(soat));
}
