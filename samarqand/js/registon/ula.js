// Registonning yangi ko'rinishini ko'chaga ulash. Chaqiradi: kocha/halqa.js, eski shahar qurilgandan keyin.
//   const reg = await registonUla({ asl, xom, yodgor, renderer, ulash, par, havo: HAVO_GLSL, son });      // null: o'chirilgan (?registon=0) yoki biror bo'lagi yuklanmadi, unda eski ko'rinish butunligicha qoladi
//   -> { guruh, maydon, tayyor: ['sherdor', ...], yer(x, y) -> { h, t } yoki null, ichida(x, y), daraxt, ustun, chegara,
//        boshlash: [{ nom, tur: 'boshlash' | 'qaytish', x, y, burch }], parvoz: [[x, y, h, qarash x, y, h], ...], parvozVaqt: soniya (izohi maydon.js da), led: { u } kechki yorug'lik uniformi }
// Har bino alohida ulanadi: binolar.js dagi TAYYOR ro'yxatidagisi yangi chiziladi va eskisi olib tashlanadi, qolgani eski holida supasining ustiga ko'tariladi. ?registon=sherdor,ulugbek: ro'yxat qo'lda (sinov uchun).
import * as THREE from 'three';

const KALIT = { ulugbek: 'ulughbek', sherdor: 'sherdor', tillakori: 'tillakori' };

// Kechqurun: yangi chiroq manbasi qo'yilmaydi (kadr vaqti o'zgarmaydi), yorug'ligi materialning o'zida va rangiga ko'paytiriladi (naqshi o'qilsin). led.u: ko'cha chiroqlari bilan bitta uniform (kunduzi 0), halqa.js ulaydi
// led.k: x fasad kuchi, y devor tagi (0..1, eng yorug' joyi 5-7 m balandda), z devor tepasida qoladigani (0..1), w ravoq va hujralar ichi. Osmonga nisbatini vaqt.js dagi `chiroq` qo'yadi, bu yerda faqat devordagi taqsimot. Mo'ljal: tungi suratlar (tun-varaq.png, 48 va 50)
const EM = '#include <emissivemap_fragment>', NUR = 'vec3(1.0, 0.80, 0.57)', qosh = (sh, led, kod, bosh = '') => { sh.uniforms.uLed = led.u; sh.uniforms.uShom = led.k; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLed; uniform vec4 uShom; ' + bosh).replace(EM, EM + '\n' + kod); };
// Kunduzi: oftobdagi g'isht maydondan (va ro'paradagi devordan) qaytgan iliq nur. Ko'chaning muhit nuri ko'chada o'lchanadi, maydonniki unda yo'q: usiz Ulug'bek ayvoni va soyadagi g'isht juda qorong'i chiqardi
// (suratda soyadagi g'isht 91, 88, 92). Quyosh rangi va balandligidan hisoblanadi, shuning uchun shomda o'zi so'nadi. MARKAZ: maydon o'rtasi, sahna o'qlarida
const MARKAZ = 'vec2(6.54, 21.27)', LFE = '#include <lights_fragment_end>', nurQosh = (sh, kod) => { if (!sh.fragmentShader.includes(LFE)) throw new Error('registon: yorug\'lik bo\'lagi topilmadi'); sh.fragmentShader = sh.fragmentShader.replace(LFE, LFE + `\n{ vec3 qW = dunyoJoy(), qN = inverseTransformDirection(normal, viewMatrix); vec2 qy = ${MARKAZ} - qW.xz; float qr = length(qy); ${kod} }`); };
const QAYT = { bino: 'float qk = (0.5 - 0.5 * qN.y) * mix(0.35, 1.0, smoothstep(-0.25, 0.75, dot(qN.xz, qy / max(qr, 1.0)))); reflectedLight.indirectDiffuse += directionalLights[0].color * (uQuyosh.y * 0.150 * qk) * vec3(1.0, 0.80, 0.66) * material.diffuseColor * RECIPROCAL_PI;',
  yer: 'reflectedLight.indirectDiffuse += directionalLights[0].color * (uQuyosh.y * 0.046 * (1.0 - smoothstep(40.0, 75.0, qr))) * vec3(1.0, 0.82, 0.62) * material.diffuseColor * RECIPROCAL_PI;' };
const SHOM = {
  chiroq: (sh, led) => qosh(sh, led, 'totalEmissiveRadiance += vec3(1.0, 0.80, 0.56) * uLed;'),
  soya: (sh, led) => { qosh(sh, led, `totalEmissiveRadiance += min(diffuseColor.rgb, vec3(0.45)) * ${NUR} * (uLed * 0.85 * vColor.a);`); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uLed > 0.0 ? 0.50 : 1.0;'); },
  // vColor.a: chiroqlarning yerdagi nuri (maydon.js, nur). Yashil sirt sariq chiroq tagida so'nikroq ko'rinadi: rangi yarmigacha kulranglashadi
  yer: (sh, led) => qosh(sh, led, `if (uLed > 0.0) { vec3 yR = min(diffuseColor.rgb, vec3(0.55)); float yY = dot(yR, vec3(0.30, 0.55, 0.15)), yK = clamp((yR.g - max(yR.r, yR.b)) / max(yR.g, 0.001) * 3.0, 0.0, 1.0); yR = mix(yR, vec3(yY), 0.12 + 0.43 * yK) * (1.0 - 0.35 * yK); totalEmissiveRadiance += yR * ${NUR} * (uLed * 0.80 * vColor.a * mashOsti(dunyoJoy())); }`),      // mashina tagiga chiroq nuri tushmaydi
  // bino pastdan yoritilgan: projektorning o'rtasi 5-7 m balandda, undan yuqoriga so'nadi (haqiqiy tungi suratda peshtoq tepasi o'rtasidan 0,61 barobar), devor tagi ham xiraroq; har 7 m da izi. Ravoq va hujralarning ichi (naqsh.js, vIch.y)
  // fasaddan ravshan yorqin. Minora nuri oqroq va tepasigacha yetadi, gumbaz tomdagi yoritgichdan bir tekis yoriydi, eshik xira qoladi (yog'och iliq nurda to'q sariq yonib ko'rinardi). Naqshning to'q bo'lagi projektorda ham to'q, oq bo'lagi oqarmagan holda qoladi: sN
  bino: (sh, led, tur) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vShom;').replace('#include <project_vertex>', '#include <project_vertex>\nvShom = vec4((modelMatrix * vec4(transformed, 1.0)).xyz, 1.0 - abs(normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz).y));');
    const ich = sh.fragmentShader.includes('vIch') ? 'vIch.y' : '0.0', TEPA = tur === 'm' ? '20.0' : '8.0';
    qosh(sh, led, `if (uLed > 0.0) { vec3 sR = diffuseColor.rgb; float sY = dot(sR, vec3(0.30, 0.55, 0.15)), sN = clamp(sY * 2.9, 0.20, 0.88) * (1.0 - 0.30 * smoothstep(0.42, 0.82, sY)), sH = vShom.y - 1.0, sT = 0.88 + 0.12 * cos((vShom.x + vShom.z) * 0.8976), sI = ${ich} * (1.0 - smoothstep(22.0, 26.0, sH));
      float sD = ${tur === 'g' ? 'mix(0.30, 1.0, vShom.w) * 0.60' : `vShom.w * sT * mix(uShom.y, 1.0, smoothstep(0.0, 5.0, sH)) * mix(uShom.z, 1.0, exp(-max(0.0, sH - 6.0) / ${TEPA}))`}; ${tur === 'e' ? 'sR = mix(sR, vec3(sY), 0.45); sN = 0.30;' : ''}
      totalEmissiveRadiance += sR * (sN * uLed * (uShom.x * sD * (1.0 - sI) * ${tur === 'm' ? 'vec3(0.95, 0.88, 0.66)' : tur === 'g' ? 'vec3(0.95, 0.92, 0.80)' : NUR} + uShom.w * sI * mix(1.0, 0.55, smoothstep(4.0, 20.0, sH)) * vec3(1.0, 0.83, 0.63))); }`, 'varying vec4 vShom;'); },
};

// G'isht tusi: Ulug'bek va Sherdor g'ishti haqiqiy suratdagidan sovuqroq edi. Faqat g'isht rangidagi nuqta iliqlashadi: oq marmar, ko'k koshin, gumbaz va Sherdorning sheri o'zgarmaydi (TUSSIZ: nomi bo'yicha chetda). Tillakoriniki naqsh.js da (ILIQ).
// led.t: Ulug'bek (qizil, ko'k), Sherdor (qizil, ko'k) ko'paytmasi. Kechqurun projektor nuri o'zi iliq: ko'paytmaning 0,4 qismi qoladi
const TUSSIZ = /izora|zina|timpan|qovurga|gumbaz|boyin|muqarnas-koshin|eshik|tilla|tillakori/, CF = '#include <color_fragment>', TUS = (sh, led, F) => { if (!sh.fragmentShader.includes(CF)) throw new Error('registon: rang bo\'lagi topilmadi'); const a = x => x.toFixed(5); sh.uniforms.uTus = led.t; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uTus;').replace(CF, CF + `
{ vec2 iJ = vShom.xz - vec2(${a(F.cx)}, ${a(-F.cy)}); float iU = iJ.x * ${a(F.rx)} - iJ.y * ${a(F.ry)}, iV = iJ.x * ${a(F.ry)} + iJ.y * ${a(F.rx)}, iR = diffuseColor.r / max(diffuseColor.b, 0.004);
  float iG = step(-50.2, iV) * smoothstep(1.0, 1.18, iR) * (1.0 - smoothstep(2.6, 3.6, iR)) * (1.0 - 0.6 * smoothstep(0.0, 0.05, uLed)); diffuseColor.rgb *= mix(vec3(1.0), iU < 0.0 ? vec3(uTus.x, 1.0, uTus.y) : vec3(uTus.z, 1.0, uTus.w), iG); }`); };

// Havo tumani quyosh tomondagi osmon rangini oladi. Shomda quyosh madrasaning orqasida turganda uning yog'dusi binoning ustiga chizilardi: bu yerda tumanning yorug'ligi shomda yon tomondagi osmonnikidan, kunduzi uning uch barobaridan oshmaydi.
// Yorug'ligi cheklanadi, rangi emas: kanallar alohida kesilganda shafaqning qizili ketib, eshik va maydonning narigi cheti yashil-sariq ko'rinardi
const TUMAN = havo => { const a = 'textureLod(tOsmon, osmonUv(hq), 4.0).rgb'; if (!havo || !havo.includes(a)) throw new Error('registon: tuman bo\'lagi topilmadi'); const Y = 'vec3(0.2126, 0.7152, 0.0722)', yon = 'textureLod(tOsmon, osmonUv(vec3(hq.z, hq.y, -hq.x)), 4.0).rgb'; return havo.replace(a, `(${a} * min(1.0, mix(1.0, 3.0, smoothstep(0.10, 0.40, uQuyosh.y)) * dot(${yon}, ${Y}) / max(1e-5, dot(${a}, ${Y}))))`); };

export async function registonUla({ asl, xom, yodgor, renderer, ulash, par, havo, son = {} }) {
  const p = par.get('registon'); if (p === '0') return null; const t0 = performance.now(), daraja = par.get('daraja') === 'yengil' ? 'yengil' : 'yuqori';
  // Naqsh rasmlari (yuklanishi va videoxotirasi) faqat yangi bino bo'lsa olinadi; maydonning o'z rasmlari kod bilan chiziladi
  let maydon, naqsh = null, SUPA, binolar = null, tayyor = []; const B = await import('./binolar.js').catch(x => { console.error('Registon: binolar.js ochilmadi:', x); return null; }); if (B) tayyor = p && p !== '1' ? p.split(',') : B.TAYYOR || [];
  if (tayyor.length) try { naqsh = await (await import('./naqsh.js')).naqshlar({ THREE, daraja, aniso: 8 }); } catch (x) { console.error('Registon: naqshlar ochilmadi, eski binolar qoladi:', x); tayyor = []; }
  try { const Y = await import('./maydon.js'); SUPA = Y.SUPA; maydon = await Y.maydonQur({ sites: xom, city: asl, naqsh, daraja }); } catch (x) { console.error("Registonning yangi maydoni qurilmadi, eskisi qoladi:", x); return null; }
  if (tayyor.length) try { binolar = await B.binolarQur({ sites: xom, city: asl, naqsh, daraja, yoqilgan: tayyor, supa: SUPA }); } catch (x) { console.error('Registonning yangi binolari qurilmadi, eskisi qoladi:', x); tayyor = []; binolar = null; }

  // ---------- eskisidan olib tashlanadigani ----------
  const led = { u: { value: 0 }, k: { value: new THREE.Vector4(0.50, 0.20, 0.0, 1.15) }, t: { value: new THREE.Vector4(1.08, 0.74, 1.04, 0.88) } }, F = xom.F, joyi = (o, f) => Math.abs(o.position.x - f.cx) < 0.01 && Math.abs(o.position.z + f.cy) < 0.01, tashla = o => { o.traverse(q => { if (q.geometry) q.geometry.dispose(); }); yodgor.remove(o); };
  for (const o of yodgor.children.filter(o => joyi(o, F.plaza))) tashla(o);                              // eski maydon to'shamasi
  for (const nom in KALIT) { const f = F[KALIT[nom]]; for (const o of yodgor.children.filter(o => joyi(o, f))) if (tayyor.includes(nom)) tashla(o); else { o.position.y += SUPA[nom]; o.updateMatrix(); }
    const c = xom.courts[KALIT[nom]], m = f.toMap(c.x, c.z); for (const o of yodgor.children.filter(o => Math.abs(o.position.x - m[0]) < 0.01 && Math.abs(o.position.z + m[1]) < 0.01 && !joyi(o, f))) { o.position.y += SUPA[nom]; o.updateMatrix(); } }      // hovlisining to'shamasi

  // ---------- to'qnashuv izi: yangi binolar, supa devorlari; eski binolarning izi o'z ramkasidan topiladi ----------
  const eskiIz = (xom.registonIz || []).filter(q => { let x = 0, y = 0; for (const a of q) { x += a[0] / q.length; y += a[1] / q.length; } for (const nom in KALIT) if (F[KALIT[nom]].contains(x, y, 6)) return !tayyor.includes(nom); return true; });
  xom.registonIz = [...eskiIz, ...(binolar ? binolar.iz : []), ...maydon.iz];

  // ---------- material: ko'chaning yorug'ligi va soyasi ----------
  // Madrasalarda tuman 0,65: 15-ko'zda (Tillakoridan 115 m) peshtoqning to'yinganligi, qizil-ko'k nisbati va to'q joyi haqiqiy suratniki bilan teng chiqadi
  const tuman = TUMAN(havo), guruh = new THREE.Group(); guruh.name = 'registon'; guruh.add(maydon.guruh); if (binolar) guruh.add(binolar.guruh); const korildi = new Set();
  guruh.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (korildi.has(m) || !m.isMeshStandardMaterial || m.userData.burchak) continue; korildi.add(m); const f = m.onBeforeCompile, k = m.customProgramCacheKey(), tur = m.name === 'registon-chiroq' ? 'chiroq' : m.name === 'registon-zina-yuz' || m.name === 'registon-lavha-girih' ? 'soya' : m.transparent ? '' : maydon.guruh === o.parent ? 'yer' : 'bino'; const naqshi = /minora/.test(m.name) ? 'm' : /eshik/.test(m.name) ? 'e' : /gumbaz|qovurga|boyin|muqarnas-koshin/.test(m.name) ? 'g' : '', tusli = tur === 'bino' && !TUSSIZ.test(m.name.slice(9)); ulash(m, 'registon|' + tur + naqshi + (tusli ? 't' : '') + '|' + k, sh => { f.call(m, sh, renderer); if (tur) SHOM[tur](sh, led, naqshi); if (tusli) TUS(sh, led, F.plaza); if (QAYT[tur]) nurQosh(sh, QAYT[tur]); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', tur === 'bino' ? tuman.replace('uHavo.z)', 'uHavo.z * 0.65)') : tuman); }); } });

  const QY = { h: 0, t: 3 }, yer = (x, y) => { const h = maydon.qoplama(x, y); if (h === null) return null; QY.h = Math.max(0, h); QY.t = maydon.yuza(x, y); return QY; };
  son.registon = { tayyor: tayyor.slice(), maydon: maydon.son, binolar: binolar ? binolar.son : null, naqsh: naqsh && naqsh.son, iz: xom.registonIz.length, ms: Math.round(performance.now() - t0) };
  return { guruh, maydon, binolar, tayyor, yer, led, boshlash: maydon.boshlash, parvoz: maydon.parvoz, parvozVaqt: maydon.parvozVaqt, ichida: maydon.ichida, daraxt: maydon.daraxt.map((d, i) => ({ ...d, k: i % (d.tur === 'tut' ? 4 : 3), m: d.k })), chegara: maydon.chegara, ustun: [...maydon.doira, ...(binolar ? binolar.doira : [])].map(([x, y, r]) => [x, y, r, 'chiroq']) };
}
