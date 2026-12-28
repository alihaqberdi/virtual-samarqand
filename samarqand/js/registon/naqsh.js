// Registon naqshlari: yuklovchi. Rasmlar oldindan chizib qo'yilgan (rasm/<nom>.webp), bu yerda hech narsa hisoblanmaydi.
//   const N = await naqshlar({ THREE, daraja: 'yuqori' | 'yengil', aniso: 8 });
//   N.mat('gisht')       MeshStandardMaterial, har nom uchun bitta (umumiy: klon qilinmaydi)
//   N.olcham('gisht')    [en, bo'y] metrda: takrorlanadigan naqshda bitta bo'lak, bir martalik lavhada (timpan) butun lavha
//   N.haqida('timpan-sherdor')  royxat.json dagi qatori (ravoq egri chizig'i ham shu yerda)
// UV metrda beriladi: uv = (metr, metr). Lavhada UV lavhaning chap pastki burchagidan. Rasmi hali yo'q nom o'rtacha rangli tekis material qaytaradi, rasm/ ga tushgach o'zi almashadi.
// Rasmlari: <nom>.webp rang; <nom>-n.webp relyef: R, G normal (x, y), B = 0,5 + g'adir-budurlik / 2 (B shunday yozilganki, ilgak o'chib qolsa ham oddiy normal xaritasidek ishlaydi);
// <nom>-y.webp yengil daraja: yarim o'lcham, relyefsiz.

// nom: [en, bo'y (m), o'rtacha rang, g'adir-budurlik, 'lavha' bo'lsa takrorlanmaydi]. royxat.json dagi qator bundan ustun turadi.
const ASOS = {
  'gisht': [2, 2, '#b8925f', 0.92], 'gisht-eski': [2, 2, '#a5835a', 0.95],
  'bannai-ulugbek': [4, 4, '#a08c6b', 0.72], 'bannai-sherdor': [4, 4, '#988a6e', 0.70], 'bannai-tillakori': [4, 4, '#a68f68', 0.74],
  'hoshiya-keng': [1.6, 1.6, '#2f5080', 0.32], 'hoshiya-tor': [0.5, 0.5, '#3a7f95', 0.32],
  'timpan-ulugbek': [8, 8, '#4a6a86', 0.36, 'lavha'], 'timpan-sherdor': [9, 9, '#33507e', 0.32, 'lavha'], 'timpan-tillakori': [7, 7, '#3b6288', 0.34, 'lavha'],
  'lavha-1': [2, 3, '#3d5f8a', 0.34], 'lavha-2': [2, 3, '#44789a', 0.34], 'lavha-3': [2, 2, '#4d6f84', 0.36], 'lavha-4': [2, 2, '#6a7f7a', 0.42],
  'ravoq-ichi': [4, 4, '#a89a78', 0.6], 'muqarnas': [2, 2, '#b9b39f', 0.6], 'izora': [2, 1.6, '#b7b3a8', 0.38], 'panjara': [1, 1, '#8d8570', 0.7], 'eshik': [2, 3, '#5a3a22', 0.62, 'lavha'],
  'qovurga': [1, 2, '#2f8f9c', 0.26], 'gumbaz-silliq': [2, 2, '#2f8d98', 0.26], 'boyin-sherdor': [4, 2, '#4a6b86', 0.36], 'boyin-tillakori': [4, 2, '#4d7488', 0.36],
  'tilla': [1, 1, '#c8862a', 0.3],      // qubba: rasmsiz, oddiy sariq metall
  'maydon-gisht': [2, 2, '#a98e6c', 0.9], 'maydon-hoshiya': [1, 1, '#8f7e67', 0.86], 'zina': [2, 1, '#aaa294', 0.8],
};

// Ochilish. keyin: true bo'lsa (yangi ko'cha, kocha/halqa.js qo'yadi), rasmlar kutilmaydi: har material darrov to'liq shaderi va 1 x 1 nuqtali o'rtacha rang bilan qaytadi (keyin faqat rasmi almashadi, dasturi emas).
// Parda BIRINCHI ni kutadi (YUKLASH.birinchi: Promise), qolganini YUKLASH.qolgani() parda ochilgandan keyin 4 tadan oladi. renderer berilsa, har rasm videokartaga alohida qadamda ketadi. Odatda (false) hammasi avvalgidek kutib olinadi.
export const YUKLASH = { keyin: false, renderer: null, nafas: null, birdan: 4, birinchi: Promise.resolve(), navbat: [], qolgani: async () => { while (YUKLASH.navbat.length) await hovuz(YUKLASH.navbat.splice(0), f => f()); } };
// Boshlanish ekranida va maydonning kirishida ko'rinadigan naqshlar (qolgan nomlar keyin keladi). Paketlagich ham shundan o'qiydi. Bo'sh bo'lsa, hammasi birinchi
export const BIRINCHI = ['maydon-gisht', 'maydon-marmar', 'maydon-tosh', 'gisht', 'izora', 'bannai-tillakori', 'bannai-ulugbek', 'bannai-siyrak', 'bannai-yon', 'minora-ulugbek', 'minora-tillakori', 'timpan-ulugbek', 'timpan-tillakori', 'timpan-sherdor', 'timpan-hujra', 'ravoq-ulugbek', 'ravoq-tillakori', 'ravoq-ichi', 'ravoq-yon', 'hoshiya-nishon', 'hoshiya-chorsu', 'hoshiya-kufiy-t', 'hoshiya-kufiy', 'hoshiya-kufiy-och', 'hoshiya-zanjir', 'hoshiya-keng', 'hoshiya-tor', 'hoshiya-romb', 'hoshiya-rombcha', 'lavha-6', 'lavha-u1', 'ustun-burama', 'gumbaz-silliq', 'muqarnas-koshin',
  'lavha-1', 'lavha-2', 'lavha-4', 'lavha-u2', 'eshik', 'panjara', 'ustun-gulli', 'qovurga', 'boyin-sherdor', 'boyin-tillakori', 'hoshiya-toqima', 'arqon-koshin', 'arqon-oqqora', 'belbog-oq'];      // shu qator: W dan keyingi uchishda ko'rinadi, fonda kelganda tokchalar kulrang turardi (koringan)
const hovuz = async (royxat, f, n = YUKLASH.birdan) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < royxat.length) await f(royxat[i++]); })); };

const JOY = new URL('./rasm/', import.meta.url), kut = ms => new Promise(h => setTimeout(h, ms));
async function ol(yol, turi) {      // uzilgan ulanish qayta so'raladi; baribir olinmasa, xato yuqorida yoziladi (jim o'tib ketmaydi)
  let x; for (let i = 0; i < 4; i++) { try { const r = await fetch(new URL(yol, JOY), turi === 'json' ? { cache: 'no-cache' } : undefined); if (r.ok) return await r[turi](); x = new Error(`${yol}: ${r.status}`); if (r.status === 404) break; } catch (e) { x = e; } await kut(150 + 350 * i); }
  throw x;
}

// Relyef: B kanalidan g'adir-budurlik, normalning z i x va y dan. Boshqa ilgaklar (yangi ko'chaning yorug'ligi, eski ko'rinishning soyasi) buning ustiga ulanadi.
const RELYEF = sh => {
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * clamp( texture2D( roughnessMap, vRoughnessMapUv ).b * 2.0 - 1.0, 0.04, 1.0 );')
    .replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3( texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( max( 0.05, 1.0 - dot( mapN.xy, mapN.xy ) ) ); mapN.xy *= normalScale; normal = normalize( tbn * mapN );');
};

// Ichkari yuzalar (ravoq ichi, gumbazning soya tomoni). Shakl geometriyaga har nuqtada `ich` (ikki son, 0..1) yozadi: x = maydondan qaytgan nur (N.ichRang.value, oftob to'g'ridan tushgan joyda so'nadi), y = osmon nuri qancha to'silgani (N.ichSoya.value gacha). Yo'q bo'lsa ikkalasi 0: hech narsa o'zgarmaydi. Formulasi va sonlari shakl ijrochisidan, 13-ko'zda haqiqiy suratga solishtirib topilgan.
// Sirli naqshlarda quyoshning yaltirashi kamaytiriladi (uYal): qiya qaraganda ham naqsh o'qilsin; gumbaz, marmar va oltin to'liq yaltiraydi.
const TOLIQ = /^(qovurga|gumbaz|tilla|izora|arqon)/, GISHTLI = /^(gisht|bannai|minora|lavha|ustun|ravoq|burchak|hoshiya-(romb|iks|kufiy|zanjir|belgi|nishon|chorsu|toqima))/;      // g'ishtli naqshda sir bo'lagi mayda va har xil qiyalikda: yaxlit oqarish bo'lmaydi (6-ko'zda o'ng lavhalar oqarib ketardi)
// Tillakorining yalang'och g'ishti suratda qolgan ikkitasinikidan sariqroq (peshtoq tepasi 209,182,151). Rasm uchalasiga bitta, rang joyga qarab ko'paytiriladi: maydondan ILIQ_JOY chizig'idan nariga o'tgan hamma narsa Tillakori (burchaklari  dan; Sherdor va Ulug'bekkacha 11 m zaxira).
// ICHTIL: Tillakori ravog'i va tokchalarining ichi (ich.y): suratda soyasi bizdagidan to'qroq va iliqroq. Faqat soyaga tegadi, oftob tushgan joyga tegmaydi. Bundan kuchlisi (0.60, 0.48, 0.32) sinalgan: 115 m dan surat bilan teng, lekin 25 m dan qoramtir-sariq bo'lib qoladi, chunki uzoqdagi ko'kni havo qo'shadi.
const ICHTIL = 'vec3(0.90, 0.79, 0.66)', ILIQ = [1.09, 0.96, 0.745], ILIQ_JOY = 'vec2(0.205, 0.978)) < -28.0', OQ = [1, 1, 1];
const ICHKI = (ich, soya, yal, relyef, iliq) => sh => {
  sh.uniforms.uIch = ich; sh.uniforms.uYal = { value: yal }; sh.uniforms.uIchSoya = soya; sh.uniforms.uIliq = { value: iliq }; sh.vertexShader = 'attribute vec2 ich;\nvarying vec2 vIch;\nvarying float vIliq;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvIch = ich; vIliq = dot((modelMatrix * vec4(transformed, 1.0)).xz, ' + ILIQ_JOY + ' ? 1.0 : 0.0;');
  sh.fragmentShader = 'uniform vec3 uIch;\nuniform vec3 uIliq;\nuniform float uIchSoya;\nuniform float uYal;\nvarying vec2 vIch;\nvarying float vIliq;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb *= mix(vec3(1.0), uIliq, vIliq);').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n\tfloat ichK = mix(1.0, uIchSoya, vIch.y); reflectedLight.indirectDiffuse *= ichK; reflectedLight.indirectSpecular *= ichK * mix(0.6, 1.0, uYal); reflectedLight.directSpecular *= uYal;\n\tfloat ichOftob = min(1.0, dot(reflectedLight.directDiffuse, vec3(1.0)) / max(1e-4, dot(diffuseColor.rgb, vec3(1.0)) * 0.25)); reflectedLight.indirectDiffuse += diffuseColor.rgb * uIch * vIch.x * (1.0 - 0.85 * ichOftob);\n\tvec3 ichTil = mix(vec3(1.0), ' + ICHTIL + ', vIliq * vIch.y); reflectedLight.indirectDiffuse *= ichTil; reflectedLight.indirectSpecular *= ichTil;'); if (relyef) RELYEF(sh);
};

export async function naqshlar({ THREE, daraja = 'yuqori', aniso = 8 }) {
  const yengil = daraja === 'yengil', M = new Map(), xato = [], son = { rasm: 0, bayt: 0, videoMB: 0 }, ICH = { value: new THREE.Vector3(0.1, 0.092, 0.08) }, SOYA = { value: 0.22 }, ilgak = (m, relyef) => { m.onBeforeCompile = ICHKI(ICH, SOYA, TOLIQ.test(m.name.slice(9)) ? 1 : GISHTLI.test(m.name.slice(9)) ? 0.12 : 0.4, relyef, /^registon-gisht(-eski)?$/.test(m.name) ? ILIQ : OQ); m.customProgramCacheKey = () => relyef ? 'registon-naqsh' : 'registon-tekis'; };
  let R = {}; try { R = await ol('royxat.json', 'json'); } catch (e) { xato.push('royxat.json: ' + e.message); console.error('Registon naqshlari ro\'yxati olinmadi, hamma sirt tekis rangda qoladi:', e); }

  // Solishtirish uchun ikkinchi variant: sahifa manzilida ?naqsh=b bo'lsa, rasm-b/ da bor nomlar o'sha yerdan olinadi (o'yinda ishlatilmaydi)
  const V = globalThis.location ? new URLSearchParams(location.search).get('naqsh') : null; if (V && /^\w+$/.test(V)) { const J = new URL(`./rasm-${V}/`, import.meta.url).href; for (const [k, q] of Object.entries(await ol(J + 'royxat.json', 'json'))) R[k] = { ...q, joy: J }; }

  const soz = nom => { const a = ASOS[nom], r = R[nom]; if (!a && !r) throw new Error(`Registon naqshi yo'q: ${nom}. Bori: ${Object.keys({ ...ASOS, ...R }).join(', ')}`); return { olcham: a && [a[0], a[1]], rang: a && a[2], gadir: a ? a[3] : 0.6, lavha: !!(a && a[4]), ...r }; };
  const nuqta = rang => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 1; g.fillStyle = rang; g.fillRect(0, 0, 1, 1); return c; };
  // Rasmi keyin keladigan tekstura: ungacha bitta nuqta. Obyekti o'zgarmaydi (maydon materiallari undan nusxa olgan)
  const keyinTekstura = (fayl, s, rangli) => {
    const t = new THREE.Texture(nuqta(rangli ? s.rang : `rgb(128,128,${Math.round(255 * (0.5 + 0.5 * s.gadir))})`)); t.flipY = false; t.colorSpace = rangli ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = s.lavha ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.repeat.set(1 / s.olcham[0], 1 / s.olcham[1]);
    t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.name = fayl; t.needsUpdate = true;
    return [t, async () => { const q = await tekstura(fayl, s, rangli); if (YUKLASH.nafas) await YUKLASH.nafas(); const b = q.image; t.dispose(); t.source = q.source; t.onUpdate = () => { t.onUpdate = null; b.close(); }; t.needsUpdate = true; if (YUKLASH.renderer) YUKLASH.renderer.initTexture(t); }];
  };
  const tekstura = async (fayl, s, rangli) => {
    const blob = await ol(`${s.joy || ''}${fayl}?v=${s.iz}`, 'blob'), b = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b);
    t.flipY = false; t.colorSpace = rangli ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = s.lavha ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.repeat.set(1 / s.olcham[0], 1 / s.olcham[1]);
    t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.name = fayl; t.needsUpdate = true;
    son.rasm++; son.bayt += blob.size; son.videoMB += b.width * b.height * 4 * 4 / 3 / 1048576; t.onUpdate = () => { t.onUpdate = null; b.close(); };      // videokartaga o'tgach operativ xotiradagi nusxasi bo'shatiladi
    return t;
  };
  const yasa = nom => {
    let m = M.get(nom); if (m) return m; const s = soz(nom); m = new THREE.MeshStandardMaterial({ color: s.rang, roughness: s.gadir, metalness: nom === 'tilla' ? 0.6 : 0 }); m.name = 'registon-' + nom; ilgak(m, false); M.set(nom, m); return m;
  };
  const yukla = async nom => {
    const s = soz(nom), m = yasa(nom); if (!s.rasm) return;
    if (YUKLASH.keyin && !(yengil && s.yengil)) {
      const [rang, ish1] = keyinTekstura(`${nom}.webp`, s, true), [relyef, ish2] = !yengil && s.relyef ? keyinTekstura(`${nom}-n.webp`, s, false) : [null, null]; m.map = rang; m.color.set(0xffffff);
      if (relyef) { m.normalMap = m.roughnessMap = relyef; m.roughness = 1; m.normalScale.set(1, 1); m.defines = { ...m.defines, REGISTON_NAQSH: '' }; ilgak(m, true); } m.needsUpdate = true;
      const f = async () => { try { await Promise.all([ish1(), ish2 && ish2()]); } catch (e) { xato.push(`${nom}: ${e.message}`); console.error(`Registon naqshi olinmadi, o'rtacha rangda qoladi: ${nom}`, e); } }; f.nom = nom; YUKLASH.navbat.push(f); return;
    }
    try {
      const [rang, relyef] = await Promise.all([tekstura(yengil && s.yengil ? `${nom}-y.webp` : `${nom}.webp`, s, true), !yengil && s.relyef ? tekstura(`${nom}-n.webp`, s, false) : null]);
      m.map = rang; m.color.set(0xffffff);
      if (relyef) { m.normalMap = m.roughnessMap = relyef; m.roughness = 1; m.normalScale.set(1, 1); m.defines = { ...m.defines, REGISTON_NAQSH: '' }; ilgak(m, true); }
      m.needsUpdate = true;
    } catch (e) { xato.push(`${nom}: ${e.message}`); console.error(`Registon naqshi olinmadi, tekis rangda qoladi: ${nom}`, e); }
  };
  // kech: shakl hozir ishlatmaydigan nom (1: ikkala darajada, 'y': faqat yengilda, 'k': faqat yuqorida). Rasmi oldindan olinmaydi, joy ham olmaydi; shakl uni mat() bilan so'rasa, o'sha zahoti yuklanadi
  const kech = s => s.kech === 1 || s.kech === (yengil ? 'y' : 'k'), mat = nom => { const yangi = !M.has(nom), m = yasa(nom); if (yangi) yukla(nom); return m; };
  await hovuz(Object.keys(R).filter(nom => !kech(R[nom])), yukla);
  if (YUKLASH.keyin) { const bir = YUKLASH.navbat.filter(f => !BIRINCHI.length || BIRINCHI.includes(f.nom)); YUKLASH.navbat = YUKLASH.navbat.filter(f => !bir.includes(f)); YUKLASH.birinchi = hovuz(bir, f => f()); }
  son.videoMB = Math.round(son.videoMB * 10) / 10;
  return { mat, olcham: nom => soz(nom).olcham.slice(), haqida: soz, nomlar: () => Object.keys({ ...ASOS, ...R }), ichRang: ICH, ichSoya: SOYA, son, xato };
}
