// Virtual Samarqand: mashina modeli. Server bitta ulanishni uzsa, fayl qayta so'raladi
// (MODEL.qayta). Shunda ham kelmasa quti chiziladi, fayl orqa fonda so'ralaveradi (MODEL.keyin) va kelgan zahoti quti o'rniga model qo'yiladi. 404 qayta so'ralmaydi: fayl yo'q.
// oyin/mashinalar/<kalit>.glb ni yuklaydi (GLTFLoader, three/addons: Three.js ning o'z qo'shimchasi, versiya o'sha r160) va o'yinga qo'yadi:
//   - kuzov mashina.modelQoy() orqali egiladigan guruhga tushadi (burilishda og'adi, tormozda cho'kadi);
//   - to'rt g'ildirak kuzovdan ajratilib mashina.guruh ga qo'yiladi (yerda qoladi): yurgan masofaga qarab aylanadi, oldingi ikkitasi
//     rulga qarab buriladi, tortuvchi g'ildirak sirpanganda (mashina.h.sirpanish) tezroq aylanadi;
//   - nom va belgi, ikki alohida kalit: dekal_nom_* tekisliklariga sozlamadagi `nom` kanvasga yozib qo'yiladi, NOM.korinsin yolg'on bo'lsa ko'rinmaydi;
//     zavod belgisi (dekal_belgi_*) faqat NOM.korinsin bilan birga NOM.belgi ham rost bo'lsa chiziladi (asosiy.js: o'chiq). Marka nomi bu faylda yozilmaydi.
// Model fayli yo'q bo'lsa (yoki o'qilmasa) shu mashinaning o'lchamida quti chiziladi: o'yin butun qoladi.
// Kelishuv: +Z oldinga, +Y tepaga, +X chapga; boshi yerda, ikki o'q o'rtasida; metr.
// Boshqa modullar uchun: oyin.model = { kalit, obj, gildiraklar[4], gildirak[4], malumot, korgazma(kalit), yuklab(kalit), yangila() }.
import * as THREE from 'three';
import * as SOZ from './sozlama.js';
import { heightAt } from '../../samarqand/js/terrain.js';
import { kochaOl } from './kocha-rang.js';

// Sozlanadigan sonlar (jonli: __oyin.sozlama.MODEL orqali ham o'zgartirsa bo'ladi).
export const MODEL = {
  papka: '../mashinalar/',      // model fayllari, shu faylga nisbatan
  qayta: [300, 1000],           // ms: uzilgan so'rov shuncha kutib yana so'raladi (jami uch urinish)
  keyin: [3, 5, 8, 12, 20, 30, 30, 30],      // s: quti chizilgandan keyin orqa fondagi urinishlar orasi
  // g'ildirak tugunlarining nomi, tartibi o'zgarmaydi: old chap, old o'ng, orqa chap, orqa o'ng
  gildirak: ['gildirak_old_chap', 'gildirak_old_ong', 'gildirak_orqa_chap', 'gildirak_orqa_ong'],
  sirpanishTezligi: 10,         // m/s: g'ildirak to'liq sirpanganda (sirpanish = 1) shina yo'lga nisbatan shuncha tezroq aylanadi (faqat ko'rinish)
  qulflanish: 0.5,              // tormoz pedali shundan ko'p bosilgan bo'lsa, sirpanish qulflangan g'ildirak deb ko'rsatiladi (sekinroq aylanadi)
  nomBoyi: 128,                 // nom teksturasining bo'yi, piksel
  nomShrift: '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',   // tizim shrifti: fayl qo'shilmaydi
  nomVazn: 700,
  nomToq: '#1e2125',            // och kuzov ustidagi yozuv rangi
  nomOch: '#eceef0',            // to'q kuzov ustidagi yozuv rangi
  qutiGildirakEni: 0.22,        // model yo'q paytdagi quti-mashina g'ildiragining eni, m
  // Atrofning aksi: start oldidagi ko'cha parda ostidagi birinchi kadrda bir marta olinadi, kuzov va oynada aks etadi. Undan keyin narxi yo'q.
  aks: {
    bor: true,                  // kalit: yolg'on bo'lsa hammasi eskicha (jonli o'zgartirilsa: __oyin.model.aks.qoy())
    olcham: 256,                // piksel, bitta tomoni. O'zgartirilmasin: osmon xaritasi ham 256, boshqa o'lcham hamma soyalagichni qayta yig'diradi
    balandlik: 5,               // m: qaysi balandlikdan olinadi. Pastroq olinsa atrofni daraxtlar to'sadi, yon oynada osmon ko'rinmay, oyna qop-qora chiqadi
    filtr: 'saturate(0.3)',     // olingan rasmning to'yinganligi pasaytiriladi: aks holda oyna ko'k plyonkadek, qizil bo'yoq pushti bo'lib qoladi
    // Osmonning oqarishi: [ufqdan balandligi gradusda, oqarish 0..1]. Oynadagi va bo'yoqdagi yorug' tasmalar shundan: yon oyna 20-40 gradusni,
    // qiya orqa va old oyna 60-75 gradusni ko'rsatadi. Oradagi to'q joylar oynada ochdan to'qqa o'tish beradi
    tuman: [[0, 0], [8, 0.12], [22, 0.55], [38, 0.45], [47, 0.12], [56, 0.12], [64, 0.6], [71, 0.55], [80, 0.1], [90, 0.06]],
    // material nomi: aks kuchi, g'adir-budurligi, rangi, metalligi (yozilmagani modelnikicha qoladi). Oyna metall deb olinadi: rangi tik qaraganda
    // qancha qaytarishini belgilaydi (0x777a7d: 19 %, 0x8a8d90: 26 %), qiya qaraganda o'zi kuchayadi. Oyna to'qroq bo'lsin: rangini to'qroq qil
    material: {
      kuzov_rang: { kuch: 1.25, gadir: 0.1, metall: 0.2 }, oyna: { kuch: 1.2, gadir: 0.12, rang: 0x8a8d90, metall: 1 },
      chiroq_old: { kuch: 1.2, gadir: 0.12 }, chiroq_orqaga: { kuch: 1.2, gadir: 0.12 }, belgi: { kuch: 1.2 }, disk: { kuch: 1.1 },
    },
  },
  // Mashina tagidagi to'q dog' (kontakt soyasi): kuzov tagi eng qorong'i joy, mashina yerda turgandek ko'rinadi. Yerga yopishgan: kuzov og'sa ham qimirlamaydi
  soya: {
    bor: true,
    kuch: 0.8,                  // kuzov tagining qoraligi: 0 ko'rinmaydi, 1 qop-qora
    gildirak: 0.9,              // g'ildirak ostidagi to'rt dog'niki
    ichkari: 0.25, tashqari: 0.25,      // m: kuzov chetidan shuncha ichkarida to'liq qora, shuncha tashqarida tugaydi
    izi: [0.26, 0.42],          // m: g'ildirak dog'ining yarim eni va yarim uzunligi
    yerdan: 0.018,              // m
    piksel: 64,                 // 1 metrga necha piksel
  },
};
const YUZLAR = [[-1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]];      // qarash va tepa yo'nalishi: CubeTexture yuzlari tartibida (x teskari)

const nomi =o => (o.userData && o.userData.name) || o.name || '';

export async function ula(oyin) {
  const { mashina, hodisa } = oyin, env = oyin.shahar.env, KO = kochaOl(oyin.shahar);      // KO: yangi ko'cha ko'rinishi: bo'yoq, aks va tagidagi soya o'shaniki, bu yerdagilari o'chadi
  oyin.sozlama.MODEL = MODEL;
  const mashinalar = () => oyin.sozlama.MASHINALAR || SOZ.MASHINALAR || {};
  const nomKorinsinmi = () => { const N = oyin.sozlama.NOM || SOZ.NOM; return !N || N.korinsin !== false ? N && N.belgi ? 2 : 1 : 0; };      // 0: hech biri, 1: faqat model nomi, 2: zavod belgisi ham
  const asos = new URL(MODEL.papka, import.meta.url);

  // ---------- faylni olish ----------
  const kut = ms => new Promise(hal => setTimeout(hal, ms)), son = { qayta: 0, keyin: 0, almashdi: 0 };
  async function takror(ish) {
    for (let i = 0; ; i++) {
      try { return await ish(i); } catch (x) { if ((x && x.yoq) || i >= MODEL.qayta.length) throw x; }
      son.qayta++; await kut(MODEL.qayta[i]);
    }
  }
  // Tanasi ham shu urinish ichida o'qiladi: ulanish faylning o'rtasida uzilsa ham qayta so'raladi. no-cache: model yangilansa, eski nusxa ochilmasin
  const olib = (manzil, oqi) => takror(async () => {
    const r = await fetch(manzil, { cache: 'no-cache' });
    if (!r.ok) throw Object.assign(new Error(`${manzil}: ${r.status}`), { yoq: r.status < 500 });
    return oqi(r);
  });

  // ---------- papkada qaysi fayllar bor ----------
  // Yo'q faylni so'rash konsolga 404 xatosini yozadi, shuning uchun avval papka ro'yxati o'qiladi (python http.server uni beradi).
  // Ro'yxat berilmasa (boshqa server), fayl to'g'ridan-to'g'ri so'raladi.
  let royxat = null;
  try {
    const t = 'href="damas.glb" href="damas.json" href="damas_tag.glb" href="matiz.glb" href="matiz.json" href="nexia1.glb" href="nexia1.json" href="nexia2.glb" href="nexia2.json"', topildi = new Set();
    for (const m of t.matchAll(/href="([^"?#]+\.(?:glb|json))"/gi)) topildi.add(decodeURIComponent(m[1]).split('/').pop());
    if (topildi.size) royxat = topildi;
  } catch (x) { /* ro'yxatsiz ham ishlaydi */ }
  const bormi = fayl => royxat ? royxat.has(fayl) : true;

  // GLTFLoader ham tarmoqdan keladi. Olinmagan modulni brauzer o'sha manzildan qayta so'ramasligi mumkin, shuning uchun keyingi urinishda manzilga belgi qo'shiladi
  const YUKLAGICH = 'three/addons/loaders/GLTFLoader.js'; let yuklagich = null;
  const yuklagichOl = () => yuklagich || (yuklagich = takror(async i => (await import(i && import.meta.resolve ? `${import.meta.resolve(YUKLAGICH)}?n=${i}` : YUKLAGICH)).GLTFLoader).catch(x => { yuklagich = null; throw x; }));
  async function glbOqi(fayl) {
    const [bufer, L] = await Promise.all([olib(new URL(fayl, asos), r => r.arrayBuffer()), yuklagichOl()]);
    return (await new L().parseAsync(bufer, asos.href)).scene;
  }
  const jsonOqi = fayl => olib(new URL(fayl, asos), r => r.json()).catch(() => null);
  const modelOl = (fayl, jfayl) => Promise.all([glbOqi(fayl), bormi(jfayl) ? jsonOqi(jfayl) : null]);

  // ---------- model yo'q paytdagi quti: shu mashinaning o'lchamida, model bilan bir xil tuzilishda ----------
  function qutiYasa(S) {
    const ildiz = new THREE.Group(), kuzov = new THREE.Group();
    ildiz.name = 'quti'; kuzov.name = 'kuzov'; ildiz.add(kuzov);
    const mat = (nom, o) => { const m = new THREE.MeshStandardMaterial(o); m.name = nom; return m; };
    const mKuzov = mat('kuzov_rang', { color: S.rang === undefined ? 0xf2f1ec : S.rang, roughness: 0.42, metalness: 0.2 }), mOyna = mat('oyna', { color: 0x1b2530, roughness: 0.18, metalness: 0.4 });
    const mQora = mat('qora', { color: 0x17181a, roughness: 0.85 }), mOld = mat('chiroq_old', { color: 0xfff6dc, roughness: 0.3, emissive: 0xfff0c8, emissiveIntensity: 0.25 });
    const mOrqa = mat('chiroq_orqa', { color: 0xb01818, roughness: 0.4, emissive: 0xb01010, emissiveIntensity: 0.3 });
    const quti = (w, hh, d, x, y, z, m) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); me.position.set(x, y + hh / 2, z); kuzov.add(me); };
    const pastH = (S.balandlik - S.klirens) * 0.53, tepaH = S.balandlik - S.klirens - pastH;
    quti(S.en, pastH, S.uzunlik, 0, S.klirens, 0, mKuzov);                                       // kuzovning pastki qismi
    quti(S.en * 0.86, tepaH, S.uzunlik * 0.5, 0, S.klirens + pastH, -S.uzunlik * 0.06, mOyna);     // oynali kabina
    quti(S.en * 0.88, 0.05, S.uzunlik * 0.5 + 0.04, 0, S.balandlik - 0.03, -S.uzunlik * 0.06, mKuzov);   // tom
    quti(S.en * 0.94, 0.12, 0.06, 0, S.klirens + pastH * 0.55, S.uzunlik / 2, mOld);             // old chiroqlar
    quti(S.en * 0.94, 0.12, 0.06, 0, S.klirens + pastH * 0.55, -S.uzunlik / 2, mOrqa);           // orqa chiroqlar
    quti(S.en + 0.02, 0.14, S.uzunlik + 0.02, 0, S.klirens, 0, mQora);                           // pastki qora tasma
    const gGeo = new THREE.CylinderGeometry(S.gildirak, S.gildirak, MODEL.qutiGildirakEni, 16); gGeo.rotateZ(Math.PI / 2);
    MODEL.gildirak.forEach((nom, i) => {
      const g = new THREE.Mesh(gGeo, mQora); g.name = nom;
      g.position.set((i % 2 === 0 ? 1 : -1) * (S.en / 2 - 0.07), S.gildirak, (i < 2 ? 1 : -1) * S.baza / 2);
      ildiz.add(g);
    });
    return ildiz;
  }

  // ---------- nom yozuvi (kanvas tekstura) ----------
  const nomMat = new Map();
  function nomMateriali(matn, nisbat, och) {
    const kalit = `${matn}|${nisbat.toFixed(2)}|${och ? 1 : 0}`;
    if (nomMat.has(kalit)) return nomMat.get(kalit);
    const H = MODEL.nomBoyi, W = Math.max(H, Math.round(H * nisbat));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    let px = Math.round(H * 0.86);
    const shrift = p => `${MODEL.nomVazn} ${p}px ${MODEL.nomShrift}`;
    x.font = shrift(px);
    const en = x.measureText(matn).width;
    if (en > W * 0.94) { px = Math.max(8, Math.floor(px * W * 0.94 / en)); x.font = shrift(px); }
    const o = x.measureText(matn), tepa = o.actualBoundingBoxAscent || px * 0.72, past = o.actualBoundingBoxDescent || 0;
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = och ? MODEL.nomOch : MODEL.nomToq;
    x.fillText(matn, W / 2, H / 2 + (tepa - past) / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.flipY = false;                       // glTF qoidasi: V = 0 tepada
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.35, metalness: 0.55, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.name = 'dekal_nom';
    nomMat.set(kalit, m);
    return m;
  }

  // ---------- atrofning aksi ----------
  const aksMat = new Map(), aksOchiq = new URLSearchParams(location.search).get('aks') === '0';      // ?aks=0: solishtirish uchun akssiz ochiladi
  let aksXarita = null;
  function aksBitta(m, a) {                                              // a: materialning asl qiymatlari
    const s = MODEL.aks.bor && aksXarita ? MODEL.aks.material[m.name] || {} : {}, ol = (x, asl) => x === undefined ? asl : x;
    m.envMap = s.kuch === undefined ? null : aksXarita.texture;
    m.envMapIntensity = ol(s.kuch, a.kuch); m.roughness = ol(s.gadir, a.gadir); m.metalness = ol(s.metall, a.metall); if (s.rang === undefined) m.color.copy(a.rang); else m.color.set(s.rang);
  }
  const aksRoyxat = m => { if (MODEL.aks.material[m.name] && !aksMat.has(m)) { const a = { kuch: m.envMapIntensity, gadir: m.roughness, metall: m.metalness, rang: m.color.clone() }; aksMat.set(m, a); aksBitta(m, a); } };
  const aksQoy = () => { for (const [m, a] of aksMat) aksBitta(m, a); };
  // Rasm shaharning o'z chizuvchisi bilan, ekranning bir burchagida olinadi (alohida nishonga chizilsa hamma soyalagich qayta yig'ilardi).
  // main.js pardani ochishdan oldin bitta kadr chizadi: hammasi shu kadrda bajariladi. Undan oldin olinmaydi: soyalagichlar hali birga yig'ilmagan bo'ladi
  // (ula() ichida olinganda ochilish 1,7 s uzaygan). Soya birinchi yuzda hisoblanadi.
  const pm = MODEL.aks.bor && !aksOchiq && !KO ? new THREE.PMREMGenerator(oyin.renderer) : null;
  let aksIsh = null, aksMs = [];
  const aksBoshla = (j = oyin.poyga.startJoyi()) => { aksIsh = { j, rasm: [] }; aksMs = []; };
  function aksYuz() {
    const { camera, renderer, shahar } = oyin, n = MODEL.aks.olcham, W = renderer.domElement, { j, rasm } = aksIsh, [dx, dy, dz, ux, uy, uz] = YUZLAR[rasm.length];
    const c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false }); c.width = c.height = n;
    if (dy < 0) { x.drawImage(rasm[0], 0, n * 0.9, n, n * 0.1, 0, 0, n, n); rasm.push(c); return; }      // tagi chizilmaydi: yon rasmning pastidagi asfalt yetadi
    const X = j.x, Y = heightAt(j.x, j.y) + MODEL.aks.balandlik, Z = -j.y, m = n / renderer.getPixelRatio();
    const p = camera.position.clone(), q = camera.quaternion.clone(), tepa = camera.up.clone(), fov = camera.fov, nisbat = camera.aspect, soya = renderer.shadowMap.autoUpdate;
    const v0 = renderer.getViewport(new THREE.Vector4()), s0 = renderer.getScissor(new THREE.Vector4()), sT = renderer.getScissorTest(), yashirin = [mashina.guruh, oyin.poyga.guruh].map(g => [g, g.visible]);
    try {
      for (const [g] of yashirin) g.visible = false;
      renderer.shadowMap.autoUpdate = soya && !rasm.length; renderer.setViewport(0, 0, m, m); renderer.setScissor(0, 0, m, m); renderer.setScissorTest(true);
      camera.fov = 90; camera.aspect = 1; camera.updateProjectionMatrix(); camera.position.set(X, Y, Z); camera.up.set(ux, uy, uz); camera.lookAt(X + dx, Y + dy, Z + dz);
      shahar.kadrOldi(0); shahar.chiz();
      x.filter = MODEL.aks.filtr; x.drawImage(W, 0, W.height - n, n, n, 0, 0, n, n); rasm.push(c);
      // osmonning oqarishi: yon rasmda pastdan tepaga, tepa rasmda chetdan markazga
      const g = dy > 0 ? x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n * Math.SQRT1_2) : x.createLinearGradient(0, n / 2, 0, 0), RAD = Math.PI / 180;
      for (const [e, a] of MODEL.aks.tuman) { const o = dy > 0 ? Math.tan((90 - e) * RAD) * Math.SQRT1_2 : Math.tan(e * RAD); if (o <= 1.0001) g.addColorStop(Math.min(1, o), `rgba(255,255,255,${a})`); }
      x.filter = 'none'; x.globalCompositeOperation = 'screen'; x.fillStyle = g; x.fillRect(0, 0, n, dy > 0 ? n : n / 2);
    } finally {
      for (const [g, v] of yashirin) g.visible = v;
      renderer.shadowMap.autoUpdate = soya; renderer.setViewport(v0); renderer.setScissor(s0); renderer.setScissorTest(sT);
      camera.up.copy(tepa); camera.fov = fov; camera.aspect = nisbat; camera.position.copy(p); camera.quaternion.copy(q); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
  }
  function aksQadam() {
    const t0 = performance.now();
    try {
      if (aksIsh.rasm.length < 6) aksYuz();
      else {
        const kub = new THREE.CubeTexture(aksIsh.rasm), eski = aksXarita; kub.colorSpace = THREE.SRGBColorSpace; kub.generateMipmaps = false; kub.minFilter = THREE.LinearFilter; kub.needsUpdate = true;
        aksIsh = null; aksXarita = pm.fromCubemap(kub); kub.dispose(); aksQoy(); if (eski) eski.dispose();
      }
    } catch (x) { aksIsh = null; console.warn('Atrofning aksi olinmadi, mashina akssiz chiziladi', x); }
    aksMs.push(+(performance.now() - t0).toFixed(1));
  }
  const aksHammasi = () => { const W = oyin.renderer.domElement; if (Math.min(W.width, W.height) >= MODEL.aks.olcham) while (aksIsh) aksQadam(); };      // oyna juda kichik bo'lsa keyinroq

  // ---------- mashina tagidagi to'q dog': yumaloq burchakli to'rtburchak va to'rt g'ildirak dog'i, qoraligi teksturaning shaffofligida ----------
  function soyaYasa(S, ildiz, gildirak) {
    const O = MODEL.soya, q = new THREE.Box3().setFromObject(ildiz), hx = S.en / 2, hz = (q.max.z - q.min.z) / 2, oz = (q.max.z + q.min.z) / 2, X = hx + O.tashqari, Z = hz + O.tashqari, R = 0.3;
    const c = document.createElement('canvas'), w = c.width = Math.round(X * 2 * O.piksel), b = c.height = Math.round(Z * 2 * O.piksel), x = c.getContext('2d'), d = x.createImageData(w, b);
    const silliq = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    for (let j = 0, i = 3; j < b; j++) for (let k = 0; k < w; k++, i += 4) {
      const px = ((k + 0.5) / w * 2 - 1) * X, pz = ((j + 0.5) / b * 2 - 1) * Z, ax = Math.abs(px) - hx + R, az = Math.abs(pz) - hz + R;
      const chet = Math.hypot(Math.max(ax, 0), Math.max(az, 0)) + Math.min(Math.max(ax, az), 0) - R;      // kuzov chetigacha masofa, ichkarida manfiy
      let ochiq = 1 - O.kuch * silliq((O.tashqari - chet) / (O.tashqari + O.ichkari));
      for (const [gx, gz] of gildirak) ochiq *= 1 - O.gildirak * silliq(1.25 * (1 - Math.hypot((px - gx) / O.izi[0], (pz + oz - gz) / O.izi[1])));
      d.data[i] = Math.round(255 * (1 - ochiq));
    }
    x.putImageData(d, 0, 0);
    const geo = new THREE.PlaneGeometry(X * 2, Z * 2); geo.rotateX(-Math.PI / 2);
    // chuqurlikka yozmaydi va shina izi (20) bilan tutundan (30) oldin chiziladi: ular bilan chaqnashmaydi
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x000000, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.name = 'kontakt_soyasi'; m.renderOrder = 10; m.userData.modelOq = true; m.position.set(0, O.yerdan, oz);
    return m;
  }

  // ---------- andoza: har mashina bir marta yuklanadi, keyin nusxa olinadi (geometriya va material umumiy) ----------
  const andozalar = new Map();
  const andozaOl = kalit => { if (!andozalar.has(kalit)) andozalar.set(kalit, andozaBosh(kalit)); return andozalar.get(kalit); };
  // Birinchi yuklash. Fayl papkada bor-u olinmagan bo'lsa (kech): quti beriladi, model orqa fonda kutiladi
  async function andozaBosh(kalit) {
    const S = mashinalar()[kalit] || oyin.sozlama.MASHINA;
    const fayl = typeof S.model === 'string' && S.model ? S.model.split('/').pop() : kalit + '.glb', jfayl = fayl.replace(/\.glb$/i, '.json');
    let kelgan = [null, null], kech = false;
    if (bormi(fayl)) {
      try { kelgan = await modelOl(fayl, jfayl); }
      catch (x) { kech = !(x && x.yoq); console.warn(`Model ${fayl} o'qilmadi: ${kech ? 'kelguncha' : "o'rniga"} quti chiziladi`, x); }
    }
    if (kech) keyinroq(kalit, S, fayl, jfayl).catch(x => console.warn(`Model ${fayl} kech keldi, lekin almashmadi`, x));
    return andozaYasa(kalit, S, kelgan[0], kelgan[1], kech);
  }
  async function keyinroq(kalit, S, fayl, jfayl) {
    for (const s of MODEL.keyin) {
      await kut(s * 1000); son.keyin++;
      let kelgan = null; try { kelgan = await modelOl(fayl, jfayl); } catch (x) { if (x && x.yoq) return; }
      if (kelgan) { await almashtir(kalit, andozaYasa(kalit, S, kelgan[0], kelgan[1])); return; }
    }
  }
  function andozaYasa(kalit, S, ildiz, json, kech = false) {
    const model = !!ildiz;
    if (!ildiz) ildiz = qutiYasa(S);
    ildiz.updateMatrixWorld(true);
    const olcham = (json && json.olcham) || {}, radius = [], quti3 = new THREE.Box3(), joylar = [], orta = new THREE.Vector3();
    let shina = +olcham.shina_eni || 0;
    for (const n of MODEL.gildirak) {
      let g = null;
      ildiz.traverse(o => { if (!g && nomi(o) === n) g = o; });
      if (!g) { radius.length = 0; break; }
      quti3.setFromObject(g); quti3.getCenter(orta); joylar.push([orta.x, orta.z]);
      radius.push(+olcham.gildirak_radius || (quti3.max.y - quti3.min.y) / 2 || S.gildirak);
      if (!shina) shina = quti3.max.x - quti3.min.x;
    }
    if (KO && model) KO.boya(kalit, ildiz);
    // soya, yoritish (soya kaskadlari materialga ulanadi), dekallar
    ildiz.traverse(o => {
      if (!o.isMesh) return;
      const n = nomi(o), dekal = n.startsWith('dekal_');
      o.castShadow = !dekal; o.receiveShadow = true;
      if (n.startsWith('dekal_nom')) {
        if (S.nom) {
          o.geometry.computeBoundingBox();
          const q = o.geometry.boundingBox, eni = Math.max(q.max.x - q.min.x, q.max.z - q.min.z), boyi = q.max.y - q.min.y || 1;
          const rang = [].concat(o.material)[0].color, yorugligi = rang ? 0.2126 * rang.r + 0.7152 * rang.g + 0.0722 * rang.b : 1;
          o.material = nomMateriali(String(S.nom), eni / boyi, yorugligi < 0.35);
          o.userData.yozilgan = true;
        }
      }
      // bo'sh belgi tekisligi (hali chizmagan): materiali ostidagi sirtniki, cheti xira chiziq bo'lib ko'rinadi, shuning uchun yashiriladi
      if (n.startsWith('dekal_belgi')) { const m = [].concat(o.material)[0]; o.userData.yozilgan = !!(o.children.length || m.map || !['kuzov_rang', 'qora'].includes(m.name)); }
      for (const m of [].concat(o.material)) { env.reg(m); if (!KO) aksRoyxat(m); }
    });
    return { kalit, ildiz, model, kech, radius, shina: shina || 0.18, nom: S.nom || '', soya: MODEL.soya.bor && !KO ? soyaYasa(S, ildiz, joylar) : null };
  }

  // ---------- nusxa: kuzov va undan ajratilgan to'rt g'ildirak ----------
  const dekallar = [];                       // sahnadagi hamma nusxalarning dekal tugunlari (NOM.korinsin o'zgarsa yangilanadi)
  let nomHolati = nomKorinsinmi();
  const dekalQoy = o => { o.visible = nomHolati >= (nomi(o).startsWith('dekal_belgi') ? 2 : 1) && !!o.userData.yozilgan; };
  function nusxaYasa(a) {
    const obj = a.ildiz.clone(true); if (KO) KO.nusxada(obj);
    obj.updateMatrixWorld(true);
    const tugun = MODEL.gildirak.map(n => { let g = null; obj.traverse(o => { if (!g && nomi(o) === n) g = o; }); return g; });
    const gildirak = [];
    if (a.radius.length === 4 && tugun.every(Boolean)) {
      tugun.forEach((g, i) => {
        // oq: rul (Y atrofida), ayl: aylanish (X atrofida). Tugunning o'z burilishi va masshtabi (bo'lsa) ichkarida saqlanadi.
        const oq = new THREE.Group(), ayl = new THREE.Group(), m = g.matrixWorld.clone();
        oq.name = MODEL.gildirak[i] + '_oq'; oq.userData.modelOq = true;
        oq.position.setFromMatrixPosition(m);
        m.setPosition(0, 0, 0);
        g.removeFromParent();
        m.decompose(g.position, g.quaternion, g.scale);
        ayl.add(g); oq.add(ayl);
        gildirak.push({ oq, ayl, old: i < 2, chap: i % 2 === 0, r: a.radius[i], joy: oq.position.clone(), burchak: 0 });
      });
    }
    obj.traverse(o => { if (o.isMesh && nomi(o).startsWith('dekal_')) { dekallar.push(o); dekalQoy(o); } });
    return { kalit: a.kalit, obj, gildirak, soya: a.soya && a.soya.clone(), malumot: { model: a.model, radius: a.radius.slice(), shinaEni: a.shina, nom: a.nom } };
  }
  function dekalYangila() {
    nomHolati = nomKorinsinmi();
    for (const o of dekallar) dekalQoy(o);
  }

  // ---------- o'yinchining mashinasi ----------
  let joriy = { kalit: null, obj: null, gildirak: [], malumot: null }, navbat = 0;
  const M = oyin.model = { kalit: null, obj: null, gildiraklar: [], gildirak: [], malumot: null, tayyor: false };
  async function qoy(kalit) {
    const n = ++navbat, nus = nusxaYasa(await andozaOl(kalit));
    if (n !== navbat) return false;                                      // orada boshqa mashina so'ralgan: oxirgisi qo'yiladi
    for (const g of joriy.gildirak) mashina.guruh.remove(g.oq);
    if (joriy.soya) mashina.guruh.remove(joriy.soya);
    const ozGildiragi = nus.gildirak.length === 4;                       // modelda to'rt g'ildirak topilmasa, o'yinning o'z g'ildiraklari qoladi
    mashina.modelQoy(nus.obj, { gildirakBilan: ozGildiragi });
    for (const c of mashina.guruh.children) if (c !== mashina.kuzov && !c.userData.modelOq) c.visible = !ozGildiragi;
    for (const g of nus.gildirak) mashina.guruh.add(g.oq);
    if (nus.soya) mashina.guruh.add(nus.soya);                           // egiladigan kuzovga emas, yerga ergashadigan guruhga
    joriy = nus; if (KO) mashina.olchamKocha = KO.olcham(kalit);
    M.kalit = kalit; M.obj = nus.obj; M.gildirak = nus.gildirak; M.gildiraklar = nus.gildirak.map(g => g.ayl); M.malumot = nus.malumot; M.tayyor = true;
    kadr(0);
    hodisa.chiq('model', { kalit, model: nus.malumot.model });
    return true;
  }
  // Ko'rgazma nusxasi (mashina tanlash uchun): kuzov va g'ildiraklari bitta guruhda, sahnaga qo'yilmagan.
  const korgazmalar = [];                                                // qutisi modelni kutayotgan nusxalar
  function toldir(q, nus) {
    for (const o of q.qismlar) q.guruh.remove(o);                        // faqat o'zimiz qo'yganlari: boshqa modul qo'shgani (avariya chirog'i) joyida qoladi
    q.qismlar = [nus.obj, ...nus.gildirak.map(g => g.oq), nus.soya].filter(Boolean);
    q.guruh.add(...q.qismlar);
    return Object.assign(q, nus);
  }
  M.korgazma = async kalit => {
    const a = await andozaOl(kalit), q = toldir({ guruh: new THREE.Group(), qismlar: [] }, nusxaYasa(a));
    q.guruh.name = 'korgazma_' + kalit; if (a.kech) korgazmalar.push(q);
    return q;
  };
  // Kech kelgan model: sahnadagi hamma qutisi joyida almashadi, keyingi nusxalar ham modeldan olinadi
  async function almashtir(kalit, a) {
    andozalar.set(kalit, Promise.resolve(a)); son.almashdi++;
    for (let i = korgazmalar.length - 1; i >= 0; i--) if (korgazmalar[i].kalit === kalit) toldir(korgazmalar.splice(i, 1)[0], nusxaYasa(a));
    if (joriy.kalit === kalit) await qoy(kalit);
  }
  M.yuklab = kalit => andozaOl(kalit).then(a => a.model || a.kech);      // oldindan yuklab qo'yish; true: modeli bor (kech kelayotgani ham), false: quti
  M.olib = fayl => olib(new URL(fayl, asos), r => r.arrayBuffer());      // mashinalar/ dagi boshqa fayl ham (masalan tagi) shu tartibda so'raladi: uzilsa qayta
  M.glb = fayl => glbOqi(fayl);                                          // xuddi shu fayl ochilgan holda (sahna): tag.js shundan oladi
  M.yuklash = () => ({ ...son });                                        // sinov uchun: qayta so'rovlar, orqa fondagi urinishlar va kech almashganlar soni
  M.yangila = () => { dekalYangila(); kadr(0); };
  M.kadr = dt => kadr(dt);                                               // sinov uchun: kadrni qo'lda yurgizish
  M.fayllar = () => (royxat ? [...royxat] : null);
  M.aks = { ol: j => { aksBoshla(j); aksHammasi(); }, qoy: aksQoy, holat: () => ({ bor: MODEL.aks.bor && !!aksXarita, ms: [...aksMs], material: aksMat.size }) };      // ol: boshqa joydan qayta olish (sinov, kun vaqti almashsa)

  // Ochilishda atrofning aksi (faqat eski ko'chada) bo'laklab olinadi: har yuzdan keyin keyin() kutiladi (asosiy.js). Oyna juda kichik bo'lsa, eskicha, birinchi katta kadrda birdan olinadi
  M.aksBolib = async keyin => { const W = oyin.renderer.domElement; if (Math.min(W.width, W.height) >= MODEL.aks.olcham) while (aksIsh) { aksQadam(); await keyin(); } };

  // Har kadr: g'ildiraklar aylanadi va buriladi (faqat ko'rinish).
  function kadr(dt) {
    if (aksIsh && dt > 0) aksHammasi();
    if (nomKorinsinmi() !== nomHolati) dekalYangila();
    const h = mashina.h, s = h.sirpanish, qulf = (h.tormozPedal || 0) > MODEL.qulflanish;
    for (const g of joriy.gildirak) {
      let v = h.vf;
      const sl = s ? Math.min(1, Math.max(0, +(g.old ? s.old : s.orqa) || 0)) : 0;
      if (sl > 0) v = qulf ? v * (1 - sl) : v + sl * MODEL.sirpanishTezligi * (v < -0.5 ? -1 : 1);
      g.burchak += v * dt / g.r;
      g.ayl.rotation.x = g.burchak;
      g.oq.rotation.y = g.old ? -(h.burchak || 0) : 0;
      if (KO) g.oq.position.y = g.joy.y + (g.chap === g.old ? 1 : -1) * (mashina.kor.burama || 0);      // bitta g'ildirak bordyurda: to'rttasi bir tekislikda yotmaydi (mashina.js, burama)
    }
  }

  hodisa.on('mashina', m => { if (m && m.kalit) qoy(m.kalit).catch(x => console.warn('Model almashmadi', x)); });

  const K = mashinalar();
  const boshKalit = mashina.kalit || Object.keys(K).find(k => K[k] === oyin.sozlama.MASHINA) || Object.keys(K)[0];
  if (pm) {
    // xarita yig'adigan dastur oldindan, orqa fonda yig'iladi. Nishon qo'yilgan holda: aks holda three.js uni ekran uchun yig'adi va keyin yana qaytadan yig'adi
    const r = oyin.renderer, nishon = new THREE.WebGLRenderTarget(1, 1), eskiNishon = r.getRenderTarget();
    r.setRenderTarget(nishon); pm.compileCubemapShader(); r.setRenderTarget(eskiNishon); nishon.dispose(); aksBoshla();
  }
  await qoy(boshKalit);
  return { kadr };
}
