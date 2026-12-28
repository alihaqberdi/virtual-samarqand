// Yangi ko'cha ko'rinishi o'yinda. shaharQur: oyin/js/shahar.js dagi bilan bir xil nom, kirish va ro'yxat, ustiga bitta maydon: kocha (shakli va o'lchov birliklari  da).
// Ko'chaning o'zini halqa.js quradi (turg'un). Bu yerda: osmon, quyosh soyasi, atrof aksi, kadr bosqichlari, o'yinning mashinasi va o'yin qo'shgan narsalar. Kamera o'yinniki.
// Tashqi importlar (kocha/ papkasidan tashqaridagi fayllar) shu ro'yxatda va halqa.js boshida. Eski shahar moduli bu yerda kerak emas.
import * as THREE from 'three';
import { heightAt } from '../terrain.js';
import { BOUNDS, WIDTH, DEPTH } from '../util.js';
// kocha/ ning o'zi
import * as yadro from './yadro.js';
import { Osmon, almashQur } from './osmon.js';
import { Soyalar } from './soya.js';
import { Tasvir, SOZ } from './tasvir.js';
import { naqshChiz } from './naqsh.js';
import { kochaQur } from './halqa.js';
import { Yigish, OCHIL, nafas as navbat, nafasKerak, kerakmi, oxirgiQoy, kadrKuzat, turganda, yurishYoz } from './ochil.js';
import { joyQuruvchi } from './joy.js';
import { yolRasmi, yolOldin } from './naqsh-rasm.js';
import { VAQTLAR, boshVaqt, soatdan } from './vaqt.js'; import * as vaqtModul from './vaqt.js';

const { U, OQ, ulash } = yadro, V3 = (x, y, z) => new THREE.Vector3(x, y, z), KATAK = 128;
// Poyga to'siqlarining o'yin halqasidagi joyi (oyin/js/yolak.js, tosiqlar) va o'sha halqaning uzunligi: yonida turgan mashina qo'yilmaydi
const TOSIQ = [53, 73, 93, 385, 409, 429, 1365, 1389, 1409, 1652, 1672, 1692].map(s => [s, 1927.6]);
// Burilishdan chiqishda tashqi tomon bo'sh turadi (dagi 96 aylana o'lchovi): boshi, oxiri (o'yin halqasining metrida), tomoni (1 chap, -1 o'ng)
const CHIQISH = [[322, 372, -1], [514, 556, 1], [618, 645, 1], [764, 800, -1], [856, 886, -1], [1104, 1130, -1], [1216, 1256, 1], [1224, 1238, -1], [1288, 1322, -1], [1556, 1586, 1], [1690, 1716, -1], [1794, 1828, 1], [1884, 1912, -1]].map(q => [...q, 1927.6]);
// Shu yerda tiralgan joylar (96-192 aylana o'lchovi): daraxt, ustun va turgan mashina qo'yilmaydi. To'rtinchi son: yo'l o'qidan necha metrgacha (berilmasa, yo'l chetidan 3,5 m).
// CHIQISH dan farqi: ro'yxatga joy qo'shilsa, ko'chaning qolgan qismidagi narsalar siljimaydi. DEVORSIZ: hovli devori qurilmaydigan oraliqlar, qolgan devorning uchida ustuncha turadi
const BOSH = [[376, 392, 1, 20], [396, 402, 1], [420, 430, -1], [430, 450, -1], [442, 466, 1], [580, 588, -1], [731, 736, -1], [738, 743, -1], [748, 764, -1], [755, 759, 1], [872, 896, -1], [918, 926, -1], [950, 960, -1], [1012, 1034, -1], [1030, 1044, -1], [1044, 1052, -1], [1052, 1060, 1], [1054, 1060, -1], [1062, 1068, 1], [1088, 1093, -1], [1099, 1105, 1], [1104, 1144, -1], [1158, 1168, -1], [1158, 1168, 1], [1182, 1188, -1], [1196, 1202, -1], [1200, 1218, -1], [1216, 1256, 1, 13], [1238, 1256, -1], [1262, 1268, 1], [1264, 1288, -1], [1284, 1300, 1, 12], [1331, 1337, 1], [1396, 1424, -1], [1562, 1568, 1], [1606, 1620, -1], [1606, 1620, 1], [1640, 1646, -1], [1670, 1680, -1], [1708, 1728, 1], [1734, 1754, -1], [1789, 1793, -1], [1806, 1824, -1], [1824, 1834, -1]].map(q => [q[0], q[1], q[2], q[3] || 0, 1927.6]);
const DEVORSIZ = [[1226, 1284, 1, 0, 1927.6]];
// Yorug'lik olmaydigan material (yozuv, strelka, uchqun): rangi ekrandagi rang deb olinadi, asosiy rasmning siqilgan shkalasiga o'tkaziladi. YOR: oq rang shuncha ekspozitsiya
const BOSH_MASHINA = 'matiz';      // oyin/js/sozlama.js, BIRINCHI (o'yin uni boshMashina bilan beradi): boshqasi bo'lsa ham ishlaydi, faqat uning shaderlari kechroq yig'iladi
const YASSI = k => `{ gl_FragColor.rgb *= ${k}; gl_FragColor.rgb /= 1.0 + uSiq * max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b); }`;

export async function shaharQur({ canvas, SIFAT = {}, KAMERA, kunVaqti = 15, boshMashina = '', bosqich = async () => {} }) {
  const par = new URLSearchParams(location.search), son = {}, belgi = [], t0 = performance.now(), belgila = n => belgi.push([n, Math.round(performance.now() - t0), Math.round((performance.memory ? performance.memory.usedJSHeapSize : 0) / 1048576)]);
  const nafas = (m, u) => bosqich(m.replace('…', ''), u);      // u: 0..1, haqiqiy vaqtga mos (halqa.js)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = false; renderer.info.autoReset = false; renderer.setPixelRatio(1); renderer.debug.checkShaderErrors = par.get('tekshir') === '1';
  // Sahna o'zgarmas (birlik) matritsali: shundagina turg'un ko'cha har kadrda qayta hisoblanmaydi. O'yinning narsalarini chiz() o'zi yangilaydi
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(KAMERA.burchak, 16 / 9, KAMERA.yaqin, KAMERA.uzoq); scene.matrixAutoUpdate = scene.matrixWorldAutoUpdate = false;

  if (par.get('yolrasm') !== '0') yolOldin().catch(() => {});
  // ---------- ochilish (ochil.js): shaderlar shahar qurilguncha fonda yig'iladi ----------
  // Dastur kaliti yorug'lik soniga va atrof aksining bor-yo'qligiga bog'liq: quyosh va (hozircha bo'sh) aks shu yerda, haqiqiysi osmonQoy da. O'lchami bir xil, shuning uchun dastur ikkinchi marta yig'ilmaydi
  const osmon = new Osmon(renderer), soya = new Soyalar(renderer), tasvir = new Tasvir(renderer, 16, 16), yig = new Yigish({ renderer, scene, camera, rt: tasvir.hdr }); scene.add(osmon.mesh, osmon.nur, osmon.nur.target); const osmonIsh = [];
  { const k = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }), rt = osmon.pm.fromCubemap(k.texture); k.dispose(); renderer.setRenderTarget(null); scene.environment = rt.texture; osmon.aks = rt; }
  osmonIsh.push(yig.ekran(osmon.pish.mesh, osmon.rt)); yig.qosh(osmon.mesh); osmonIsh.push(yig.q[yig.q.length - 1]); yig.aylan(); belgila('osmon shaderi');
  // Atrof yorug'ligini o'lchaydigan yuza (yorugOlch) ham oldindan: birinchi kadrda yig'ilsa, 1,8 s to'xtatardi. Boshlang'ich mashinaning bo'yog'i shahar qurilguncha yig'iladi, qolgan mashinalarning oynasi (1,5 s dan) parda ochilgandan keyin
  { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); const om = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }), s = new THREE.Scene(); om.defines.TUNSIZ = ''; s.environment = scene.environment; yig.ekran(new THREE.Mesh(g, om), tasvir.hdr, false, s); }
  const boyoqVada = fetch(new URL('./papka.txt', import.meta.url), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => t.includes('"mashina-boyoq.js"') ? import('./mashina-boyoq.js') : null).catch(x => { console.warn("mashina bo'yog'i yuklanmadi", x); return null; });
  const bosh1 = boshMashina || par.get('mashina') || BOSH_MASHINA, boyoqOldin = (mod, T, kalit) => { const B = mod && mod.boyoqYasa && mod.boyoqYasa({ T, kalit }), M = B && B.M; if (!M) return; const oz = kalit === bosh1; for (const n of ['oyna', 'tirqish', 'kulrang', 'belgi', 'raqam', 'shina']) if (M[n]) yig.zaxira(M[n], M.qora); if (oz) for (const n of ['kuzov_rang', 'chiroq_old', 'qora', 'disk', 'oyna']) if (M[n]) yig.mat(M[n]); };
  const erta = T => { boyoqVada.then(mod => { for (const k of [bosh1, 'damas', 'matiz', 'nexia1', 'nexia2'].filter((v, i, a) => a.indexOf(v) === i)) if (mod && mod.MASH && mod.MASH[k]) boyoqOldin(mod, T, k); }); };

  const Q = await kochaQur({ renderer, scene, par, nafas, yig, erta, bosqich: belgila, son, toSiq: TOSIQ, chiqish: CHIQISH, bosh: BOSH, devorsiz: DEVORSIZ }), { kocha: ko, eski, yer, yol, eni, W_, T, M, env, dar, ot, tikQ, yerQ, qiyalik } = Q;

  // ---------- yorug'lik ----------
  scene.updateMatrixWorld(true); const turgun = new Set(scene.children);      // qurilgan ko'cha va osmon; bundan keyin sahnaga qo'shilgani o'yinniki
  const eskiQ = [], ingichka = []; eski.traverse(q => { if (q.isMesh && !q.material.transparent) (q.userData.soyaMat ? ingichka : eskiQ).push(q); }); ko.traverse(q => { if (q.isMesh && q.userData.soyaMat) ingichka.push(q); });
  const yerdagi = new Set(); yer.traverse(q => yerdagi.add(q));
  let soyaAsos = [], pre = [], preN = 0; const asosYangila = () => { soyaAsos = eskiQ.filter(q => !yerdagi.has(q)).concat(tikQ.filter(q => !(q.name === 'jihoz' && q.material.name === 'boyoq')));      // chiroq kallagining 12 m naridagi yolg'iz soyasi yo'lda dog' bo'lib ko'rinardi (egasi kadrda yo'q)
    pre = eskiQ.concat(yerQ, tikQ, dar.yogonlar); preN = pre.length; }; asosYangila();
  soya.barg = ingichka; soya.manba = (kam, nom) => { const d = dar.soyaRoyxat(kam, { yaqin: 1, orta: 2, uzoq: 3 }[nom]); if (nom === 'yaqin') d.barg.push(...ot.soyaRoyxat(camera.position)); return d; };

  // ---------- o'yinning narsalari: mashina, darvoza, konus, taxta ----------
  // Har kadrda sahnaga o'yin qo'shgan hamma ko'rinadigan narsa aylanib chiqiladi: qattiq (chuqurlik va burchak qorayishi), jonli (soyasi har kadr), turgan (turg'un xaritalarga)
  let mash = null; const SOZL = new WeakMap(), korilgan = new WeakSet(), Mq = [], Mo = [], Oj = [], Ot = []; let otIz = 0;
  const materialUla = m => {
    if (korilgan.has(m)) return; korilgan.add(m); const eskiF = m.onBeforeCompile, eskiK = m.customProgramCacheKey();
    if (m.isMeshStandardMaterial) { if (!m.userData.burchak && !m.userData.boyoqTayyor) { ulash(m, 'oyin|' + eskiK, sh => eskiF.call(m, sh, renderer)); m.needsUpdate = true; } return; }
    const shader = m.isShaderMaterial; if (!shader && !m.isMeshBasicMaterial && !m.isSpriteMaterial && !m.isPointsMaterial && !m.isLineBasicMaterial) return;
    if (shader && (!m.fragmentShader.includes('#include <tonemapping_fragment>') || m.fragmentShader.includes('uSiq'))) return;
    const k = shader ? 'uEksp' : m.blending === THREE.AdditiveBlending ? '0.35' : '1.30';
    m.onBeforeCompile = sh => { eskiF.call(m, sh, renderer); sh.uniforms.uEksp = U.uEksp; sh.uniforms.uSiq = U.uSiq; sh.fragmentShader = 'uniform float uEksp, uSiq;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', YASSI(k)); };
    m.customProgramCacheKey = () => eskiK + '|yassi' + k; m.needsUpdate = true;
  };
  const yurib = (o, S) => { if (!o.visible) return; S = SOZL.get(o) || S;
    if (o.material) { for (const m of Array.isArray(o.material) ? o.material : [o.material]) materialUla(m); const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (o.isMesh && !(o.isInstancedMesh && !o.count)) { const q = !m.transparent && m.depthWrite && m.depthTest && m.colorWrite && !m.isShaderMaterial; if (S ? S.qattiq && q : q) pre.push(o); const s = S ? S.soya : o.castShadow && q ? 'turgan' : false;
        if (s === 'jonli') Oj.push(o); else if (s) { Ot.push(o); const e = o.matrixWorld.elements; otIz = (otIz * 31 + o.id + Math.round(e[12] * 20) * 7 + Math.round(e[13] * 20) * 3 + Math.round(e[14] * 20) * 13 + (o.isInstancedMesh ? o.count * 17 + o.instanceMatrix.version * 101 : 0)) | 0; } } }
    for (const c of o.children) yurib(c, S); };
  const mashOl = o => { if (!o.visible) return; if (o.isMesh) { const m = o.material; materialUla(m); if (o.userData.soyaMat) Mo.push(o); else if (!m.transparent && m.depthWrite && !m.isShaderMaterial) Mq.push(o); } for (const c of o.children) mashOl(c); };
  const narsalar = () => { pre.length = preN; Mq.length = Mo.length = Oj.length = Ot.length = 0; otIz = 0; for (const o of scene.children) { if (turgun.has(o)) continue; o.updateMatrixWorld(); if (mash && o === mash.guruh) mashOl(o); else yurib(o, null); } for (const o of Mq) pre.push(o); for (const o of Mo) pre.push(o); };
  // Mashina kocha.mashina() bilan berilmagan bo'lsa (sinov sahifasi), o'yinning o'zidan olinadi
  const mashinaTop = () => { if (!mash) { const o = window.__oyin; if (o && o.ichki && o.ichki.mashina) mash = o.ichki.mashina; } return mash; };
  // Boshlanish ekranida turgan qolgan mashinalar (tanlash.js, «korgazma_<kalit>»): tagidagi soya
  const korgazmaQoy = () => { let n = 0; for (const o of scene.children) { if (n > 3 || !o.visible || turgun.has(o) || !o.name.startsWith('korgazma_')) continue; const B = boyoqlar.get(o.name.slice(9)), O = B && B.olcham; if (!O || !O.osti) continue; const y = o.rotation.y, c = Math.cos(y), s = Math.sin(y), j = O.siljish || 0;
    U.uMashB.value[n].set(o.position.x + s * j, o.position.z + c * j, c, s); U.uMashBO.value[n].fromArray(O.osti.toArray ? O.osti.toArray() : O.osti); U.uMashBY.value.setComponent(n, o.position.y); n++; } U.uMashBN.value = n; };
  const mashQoy = () => { korgazmaQoy(); const g = mash && mash.guruh; if (!g || !g.visible) { U.uMashY.value = -100; return; }
    const S = mash.S || {}, O = mash.olchamKocha || null, p = g.position, y = g.rotation.y, b = (S.baza || 2.52) / 2, k = (S.izEni || 1.40) / 2, { fx, fy, lx, ly, h, p: bo, k: yo } = qiyalik(p.x, -p.z, y, b, k), havoda = Math.abs(p.y - h) > 0.45 || Math.abs(g.rotation.z) > 0.75;
    U.uMash.value.set(p.x, p.z, Math.cos(y), Math.sin(y)); U.uMashY.value = havoda ? -100 : h; U.uMashQ.value.set(bo * fx + yo * lx, -(bo * fy + yo * ly));
    if (O && O.osti) { U.uMashO.value.fromArray(O.osti); U.uMashS.value = O.siljish || 0; } else { U.uMashO.value.set((S.en || 1.66) / 2 - 0.09, (S.uzunlik || 4.48) / 2 - 0.12, k, b); U.uMashS.value = 0; } };
  const mashSoya = () => { const g = mash && mash.guruh, m = g ? g.position : camera.position, S = mash && mash.S || {}; let q = Mq, r = Math.max(2.55, (S.uzunlik || 4.48) / 2 + 0.35); if (Oj.length) { const a = Oj.filter(o => { const e = o.matrixWorld.elements; return o.isInstancedMesh || Math.hypot(e[12] - m.x, e[14] - m.z) < 6; }); if (a.length) { q = Mq.concat(a); r = 6.5; } } soya.mashinaChiz(q, Mo, m, r, (S.balandlik || 1.4) + 0.25); };

  // ---------- turg'un soya xaritalari: markazi kameradan oldinda (haydash kamerasida mashinadan 15, 40 va 70 m oldinda), yo'nalishi kameraniki ----------
  const SQ = { yaqin: { uz: 21, a: 24.5, e: 13.5, tepa: 3.2, qad: 9 }, orta: { uz: 46, a: 63.5, e: 33.5, tepa: 6, qad: 30 }, uzoq: { uz: 76, a: 185, e: 165, tepa: 30, qad: 55 } }, sj = { yaqin: null, orta: null, uzoq: null }, eskirgan = new Set(), yN = V3(0, 0, 0); let yo = 0;
  const yonOl = () => { camera.getWorldDirection(yN); if (Math.hypot(yN.x, yN.z) > 0.05) { const a = Math.atan2(yN.x, yN.z); yo += Math.atan2(Math.sin(a - yo), Math.cos(a - yo)); } };
  // o: xaritaning o'qi. Kam burilishda eskisi qoladi: xarita nuqtalari yer ustida siljimaydi, soya chekkasi titramaydi
  const soyaChiz = nom => { const q = SQ[nom], m = camera.position, eskisi = sj[nom], o = eskisi && Math.abs(yo - eskisi.y) < 0.3 ? eskisi.y : yo, bur = nom !== 'uzoq', fx = Math.sin(yo), fy = -Math.cos(yo), cx = m.x + fx * q.uz, cy = -m.z + fy * q.uz, ux = bur ? Math.sin(o) : 1, uy = bur ? -Math.cos(o) : 0; let lo = 1e9, hi = -1e9; for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) { const a = i / 4 * q.a, b = j / 3 * q.e, h = heightAt(cx + ux * a - uy * b, cy + uy * a + ux * b); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    sj[nom] = { x: m.x, z: m.z, y: o }; eskirgan.delete(nom); soya.qattiq = Ot.length ? soyaAsos.concat(Ot) : soyaAsos; soya.xaritaChiz(nom, { cx, cy, a: q.a, e: q.e, yx: ux, yy: uy, past: lo - 0.3, tepa: hi + q.tepa }); };
  const soyaKerak = nom => { const j = sj[nom], m = camera.position; return !j || eskirgan.has(nom) || Math.hypot(m.x - j.x, m.z - j.z) > SQ[nom].qad || (nom !== 'uzoq' && Math.abs(yo - j.y) > 0.35); }, soyaYangila = () => { for (const nom of ['yaqin', 'orta', 'uzoq']) if (soyaKerak(nom)) { soyaChiz(nom); return true; } return false; };

  // ---------- atrofning aksi: har 60 m da, har kadrda kubning bitta yuzi, oxirida bir kadrda yumshatiladi. Manzil bitta: materiallar qaytadan qurilmaydi ----------
  const kub = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }), kk = new THREE.CubeCamera(0.2, 900, kub), ak = { rt: null, qadam: -1, x: 1e9, z: 1e9 }; kk.coordinateSystem = renderer.coordinateSystem; kk.updateCoordinateSystem();
  const oyinniki = () => scene.children.filter(o => !turgun.has(o)).concat(ot.guruh), joyA = V3(0, 0, 0), aksJoyi = () => { const g = mash && mash.guruh; if (g) joyA.copy(g.position); else { joyA.copy(camera.position); joyA.y = heightAt(joyA.x, -joyA.z); } joyA.y += 1.25; return joyA; };
  const aksYangila = () => {
    const m = aksJoyi(); if (ak.qadam < 0) { if (!ak.rt || Math.hypot(m.x - ak.x, m.z - ak.z) < 60) return; ak.qadam = 0; ak.x = m.x; ak.z = m.z; kk.position.copy(m); kk.updateMatrixWorld(true); }
    if (ak.qadam < 6) { const r = renderer, e = U.uEksp.value, q = U.uSiq.value, ao = U.tAO.value, dk = osmon.mat.uniforms.uDisk.value.clone(), ac = r.autoClear, yash = oyinniki().concat(almash.halqa), kor = yash.map(o => o.visible), fa = U.uFaro.value[3]; U.uFaro.value[3] = 0; U.uEksp.value = 1; U.uSiq.value = 0; U.tAO.value = OQ; osmon.mat.uniforms.uDisk.value.set(0, 0, 0); r.autoClear = true; for (const o of yash) o.visible = false; dar.yangila(camera, true);
      r.setRenderTarget(kub, ak.qadam); r.render(scene, kk.children[ak.qadam]); r.setRenderTarget(null); yash.forEach((o, i) => { o.visible = kor[i]; }); r.autoClear = ac; U.uEksp.value = e; U.uSiq.value = q; U.tAO.value = ao; U.uFaro.value[3] = fa; osmon.mat.uniforms.uDisk.value.copy(dk); ak.qadam++; return; }
    osmon.pm.fromCubemap(kub.texture, ak.rt); renderer.setRenderTarget(null); ak.qadam = -1; };

  // ---------- atrof yorug'ligining o'lchovi: oq xira yuza tepaga va pastga qarab turganda qancha yorug'lik oladi (tutun va chang uchun) ----------
  const yorug = { quyosh: new THREE.Color(), osmon: new THREE.Color(), yer: new THREE.Color() }, yarimShar = new THREE.HemisphereLight(0xffffff, 0x888888, 1); let olch = null;
  const yorugOlch = () => {
    if (!olch) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 2, 0, 0, 1, 1, 0, 2, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
      const s = new THREE.Scene(), k = new THREE.OrthographicCamera(0, 2, 1, 0, 0.1, 5); k.position.z = 2; const om = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); om.defines.TUNSIZ = ''; s.add(new THREE.Mesh(g, om)); olch = { s, k, rt: new THREE.WebGLRenderTarget(2, 1, { type: THREE.HalfFloatType, depthBuffer: false }), b: new Uint16Array(8) }; }
    const r = renderer, e = r.getRenderTarget(); olch.s.environment = scene.environment; r.setRenderTarget(olch.rt); r.render(olch.s, olch.k); r.readRenderTargetPixels(olch.rt, 0, 0, 2, 1, olch.b); r.setRenderTarget(e); const v = i => Math.PI * THREE.DataUtils.fromHalfFloat(olch.b[i]);
    yorug.quyosh.setRGB(...osmon.quyosh, THREE.LinearSRGBColorSpace); yorug.osmon.setRGB(v(0), v(1), v(2), THREE.LinearSRGBColorSpace); yorug.yer.setRGB(v(4), v(5), v(6), THREE.LinearSRGBColorSpace); yarimShar.color.copy(yorug.osmon); yarimShar.groundColor.copy(yorug.yer); };

  // ---------- kun vaqti ----------
  let nomV = '', D = null, hammasi = true, w0 = 16, h0 = 16, vaqt = 0, kdt = 0; const eskiK = V3(0, 0, 0);
  // Ko'cha chiroqlarining joyi: yangi simyog'ochlarning yoritgichi (halqa.js, kalla) o'z shaklidan, halqadan narida shaharning eski ro'yxatidan (ustuni chizilmaydi, faqat nuri). Shakllarning xotiradagi nusxasi bo'shatilishidan oldin olinadi
  const chiroqlar = []; { const v = V3(0, 0, 0); ko.traverse(o => { if (!o.isMesh || o.material !== M.led || !o.geometry.attributes.position) return; o.updateWorldMatrix(true, false); const p = o.geometry.attributes.position; let s = null;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (!s || Math.abs(v.x - s[0]) > 1.2 || Math.abs(v.z - s[2]) > 1.2) { s = chiroqlar.find(c => Math.abs(v.x - c[0]) < 1 && Math.abs(v.z - c[2]) < 1) || null; if (!s) { s = [v.x, v.y, v.z, 1, 0, 0, 0, 0]; chiroqlar.push(s); } } s[4] += v.x; s[5] += v.y; s[6] += v.z; s[7]++; } });
    for (const c of chiroqlar) { c[0] = c[4] / c[7]; c[1] = c[5] / c[7]; c[2] = c[6] / c[7]; c.length = 4; } son.chiroqYangi = chiroqlar.length;
    for (const l of Q.lamps) if (!yol.yaqin(l.x, l.y, 40) && !(Q.reg && Q.reg.ichida(l.x, l.y))) chiroqlar.push([l.x, heightAt(l.x, l.y) + 8, -l.y, 0.8]); }
  // Manbasi ko'rinmaydigan yumshoq nur (faqat yer va devorda, [x, y, kuchi, radiusi]): Registon maydoniga yoritilgan peshtoqlardan qaytgani va ko'chada eng yaqin chirog'i 27 m dan narida qolgan oraliqlar (hovlilarning nuri): tunda yo'l qop-qora bo'lib qolmasin
  const keng = Q.reg ? [[6.5, -14, 0.34, 42], [6.5, 14, 0.20, 26]] : []; for (let s = 0, oxiri = -99; s < Q.LU; s += 4) { const j = yol.joy(s, 0); if (s - oxiri < 26 || (Q.reg && Q.reg.ichida(j.x, j.y)) || chiroqlar.some(c => Math.hypot(c[0] - j.x, c[2] + j.y) < 27)) continue; oxiri = s; keng.push([j.x, j.y, 0.42, 15]); } son.kengNur = keng.length;
  let isitN = -1, isitK = 0; const isitKut = () => OCHIL.yuradi && !(son.vaqtIsitMs < 16);     // T ning 18 ta oraliq holati: isitN-si chiziladi (-1: hech biri). Bir qadami noutbukning ichki videokartasida 160-200 ms: yurayotganda faqat 16 ms dan qisqa bo'lsa davom etadi, bo'lmasa mashina turganda. 100 ms dan uzun bo'lsa, haydash boshlangach isitilmaydi: foydasidan zarari ko'p
  const almash = almashQur({ renderer, scene, camera, osmon, M, env, SOZ, kub, kk, ak, dar, oyinniki, aksJoyi, yorug, yarimShar, yorugOlch, chiroqlar, quti: { x: BOUNDS.minX, y: BOUNDS.minY, en: WIDTH, boy: DEPTH }, bal: heightAt, son, isitKadr: () => { if (isitN < 0 || isitK++ !== isitN) return; if (pre.length) { tasvir.qattiq = pre; tasvir.chiz(scene, camera, 0); } }, keng }); turgun.add(almash.halqa);
  // t: nom ('kun', 'shom', 'tun', 'oltin') yoki soat. Ochilishdagi vaqtni boshVaqt (vaqt.js) tanlaydi, shuning uchun o'yinning birinchi vaqtQoy(soat) chaqirig'i (asosiy.js) manzilda soat yozilgandagina hisobga olinadi
  let vaqtSoni = 0; const vaqtNomi = t => typeof t === 'string' && VAQTLAR[t] ? t : !isFinite(+t) || (vaqtSoni++ === 0 && !isFinite(parseFloat(par.get('vaqt')))) ? almash.istak() : soatdan(+t);
  function osmonQoy(nom) { nomV = nom; D = VAQTLAR[nom]; osmon.qoy(D); osmon.aksOsmon(scene); almash.boshla(nom); yorug.quyosh.setRGB(...osmon.quyosh, THREE.LinearSRGBColorSpace); hammasi = true; }
  const vaqtQoy = (t, darrov = true) => { const n = vaqtNomi(t); if (n !== almash.istak() || (darrov && almash.band())) { if (darrov || !almash.sora(n)) { osmonQoy(n); hammasi = true; } } if (darrov) hammasi = true; };      // darrov = false: yurib turganda silliq (T tugmasi)
  // hamma turg'un xarita va aks bir kadrda (ochilishda, mashina uzoqqa ko'chirilganda, kun vaqti almashganda)
  // joy: faqat mashina ko'chgan (vaqt o'zgarmagan). Soyalar shu kadrda, aks esa keyingi kadrlarda bittadan yuzi bilan: aks va yorug'lik o'lchovi (videokartani kutadi) bu kadrni 230 ms ga cho'zardi
  function yangilaHamma(joy = false) {
    hammasi = false; almash.uzil(); nomV = almash.nom(); D = VAQTLAR[nomV]; soya.masofa(null, 0, true); for (const nom in SQ) { sj[nom] = null; soyaChiz(nom); } mashSoya(); if (joy && ak.rt) { ak.qadam = -1; ak.x = 1e9; return; } dar.yangila(camera, true); const m = aksJoyi(), rt = osmon.aksKocha(scene, m, oyinniki()); if (ak.rt) ak.rt.dispose(); ak.rt = rt; ak.qadam = -1; ak.x = m.x; ak.z = m.z; scene.environment = rt.texture; if (osmon.aks) { osmon.aks.dispose(); osmon.aks = null; } yorugOlch(); }

  // ---------- kadr ----------
  function olcham(w, h) { const k = par.has('olcham') ? 1 : Math.min(1, Math.sqrt(2.3e6 / Math.max(1, w * h))); w0 = Math.max(16, Math.round(w * k)); h0 = Math.max(16, Math.round(h * k)); renderer.setSize(w0, h0, false); camera.aspect = w0 / h0; camera.updateProjectionMatrix(); tasvir.olcham(w0, h0); }
  const yurJoy = [0, 0]; let yurdi = false, otOldin = 0, otVaqt = 0, isitildi = par.get('isit') === '0';
  function chiz() {
    const dt = kdt; kdt = 0; vaqt += dt; if (mash && mash.guruh && dt > 0) { const p = mash.guruh.position; const yurish = Math.hypot(p.x - yurJoy[0], p.z - yurJoy[1]) / dt > 0.7; if (yurish && qolganV) yurdi = true; yurishYoz(yurish || camera.position.distanceTo(eskiK) / dt > 2.5); yurJoy[0] = p.x; yurJoy[1] = p.z; } renderer.info.reset(); mashinaTop(); camera.updateMatrixWorld(); narsalar(); mashQoy(); yonOl();
    if (otIz !== otOldin && vaqt - otVaqt > 0.12) { otOldin = otIz; otVaqt = vaqt; eskirgan.add('yaqin'); eskirgan.add('orta'); }      // o'yinning turgan narsasi qimirladi (konus urildi, mashina qatori yo'qoldi): soyasi ham
    const y = camera.position.distanceTo(eskiK); eskiK.copy(camera.position);
    if (hammasi || y > 14) yangilaHamma(!hammasi); else { soya.masofa(dt, dt > 0 ? Math.min(70, y / dt) : 0, true); almash.kadr(dt); nomV = almash.nom(); if (!soyaYangila() && !almash.band()) aksYangila(); }
    dar.uPiksel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / h0; dar.yangila(camera); ot.yangila(camera.position); U.uVaqt.value = vaqt; mashSoya();
    if (isitN >= 0 && !almash.band() && !isitKut()) { isitK = 0; almash.isit(); isitN = isitN < 17 && !(yurdi && son.vaqtIsitMs > 100) ? isitN + 1 : -1; if (isitN < 0) isitildi = true; }      // shu kadrning o'zi ustidan chiziladi: ekranda boshqa rang ko'rinmaydi
    tasvir.qattiq = pre; tasvir.chiz(scene, camera, vaqt);
  }

  // ---------- operativ xotira: turg'un shakl videokartaga ketgach, bu yerdagi nusxasi kerak emas. Birinchi chizishdan oldin turishi shart. ?saqla=1: nusxasi qoladi ----------
  { let u = 0, b = 0, m = 0; ko.traverse(o => { if (!o.isMesh) return; m++; const g = o.geometry; u += g.index ? g.index.count / 3 : g.attributes.position.count / 3; for (const k in g.attributes) b += g.attributes[k].array.byteLength; if (g.index) b += g.index.array.byteLength; }); son.uchburchak = Math.round(u); son.mesh = m; son.MB = +(b / 1048576).toFixed(1); son.uzunlik = +Q.LU.toFixed(1); }
  if (par.get('saqla') !== '1') { const bosh = function () { this.array = null; }; for (const g of [ko, eski]) g.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const G = o.geometry; if (!G.boundingSphere) G.computeBoundingSphere(); for (const k in G.attributes) { const a = G.attributes[k]; if (a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) return; } for (const k in G.attributes) G.attributes[k].onUpload(bosh); if (G.index) G.index.onUpload(bosh); }); }
  // ---------- dasturlar (shader) oldindan yig'iladi: qaysi rasmga chizilsa, o'shanga ----------
  await nafas("Yorug'lik hisoblanmoqda…", 0.74); await yig.kut(osmonIsh); belgila('osmon kutildi'); osmonQoy(boshVaqt(par)); belgila('osmon');
  let naqshBoldi = false;
  // Yo'l naqshi pardadan oldin, tayyor rasmdan (ikki yengil shader): birinchi kadrdayoq yo'l silliq jigarrang ko'rinmaydi. Rasmi bo'lmasa, parda ochilgach shader bilan chiziladi
  const NQ = []; let yolBor = false; const naqshRoyxat = () => { if (NQ.length || naqshBoldi || !Q.naqshIsh.length) return; NQ.dis = THREE.Material.prototype.dispose; for (const o of Q.naqshIsh) o.material.dispose = () => {}; naqshChiz({ rt: null, setRenderTarget(t) { this.rt = t; }, render(m, k) { NQ.push([this.rt, m, k]); } }); };
  NQ.chiz = async L => { const G = L.map(i => NQ[i]).filter(Boolean); await yig.kut(G.map(q => yig.ekran(q[1], yig.rt)), 30); for (const [rt, m, k] of G) { renderer.setRenderTarget(rt); renderer.render(m, k); renderer.setRenderTarget(null); await navbat(); } for (const [rt, m] of G) { NQ.dis.call(m.material); if (!rt.texture.name) rt.dispose(); } };
  const yolNaqsh = async () => { naqshRoyxat(); if (!NQ.length || par.get('yolrasm') === '0') return; const yR = await yolRasmi(Q.naqshIsh[15].material, Q.naqshIsh[16].material).catch(x => { console.warn("yo'l naqshining rasmi olinmadi, shader bilan chiziladi:", x); return null; });
    if (yR) { for (const t of yR.rasmlar) { renderer.initTexture(t); await navbat(); } for (const [i, e] of [[15, yR.A], [16, yR.B]]) { const x = yig.ekran(e.mesh, yig.rt); await yig.kut([x], 30); renderer.setRenderTarget(NQ[i][0]); renderer.render(e.mesh, NQ[i][2]); renderer.setRenderTarget(null); NQ.dis.call(NQ[i][1].material); await navbat(); } yR.tashla(); } yolBor = !!yR; };
  const yur = setInterval(() => nafas("Yorug'lik hisoblanmoqda…", 0.74 + 0.15 * yig.foiz), 160);      // chiziqcha tayyor dasturlar ulushidan yuradi
  try { const [a, b] = tasvir.bosqichlar(); for (const o of a) yig.ekran(o, tasvir.ldr); for (const o of b) yig.ekran(o, null); yig.qosh(scene); await yig.kut(); belgila('dasturlar'); await yolNaqsh(); belgila("yo'l naqshi"); if (Q.naqshBirinchi) await Q.naqshBirinchi; belgila('naqsh rasmlari'); } finally { clearInterval(yur); }
  // eski shaharning rasmlari (canvas) videokartaga ko'chiriladi va bu yerdagi nusxasi bo'shatiladi. Bitta canvas dan bir necha rasm olingan bo'lishi mumkin: avval hammasi ko'chadi
  if (par.get('saqla') !== '1') { const C = new Map(), ol = t => { if (t && t.isTexture && t.image && t.image.getContext && t.version > 0) C.set(t, t.image); }; for (const g of [ko, eski]) g.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { for (const k in m) ol(m[k]); const u = renderer.properties.get(m).uniforms; for (const k in u || {}) ol(u[k] && u[k].value); } }); for (const t of C.keys()) { renderer.initTexture(t); await navbat(); } const c = new Set(C.values()); son.rasmMB = Math.round([...c].reduce((a, q) => a + q.width * q.height * 4, 0) / 1048576); for (const q of c) q.width = q.height = 0; belgila('rasmlar'); }
  // o'yin keyin o'zi chaqiradigan compile ham shu rasmga mo'ljallanadi, aks holda hamma dastur ikkinchi marta (ekran uchun) yig'ilardi
  yig.toxta = true; if (window.__kadr) window.__kadr.ochil = [belgi, yig.vaqt]; son.ochil = { ...OCHIL.son, birdan: yig.birdan, vaqt: yig.vaqt };
  { const asl = renderer.compile; renderer.compile = function (s, k, t) { narsalar(); const e = renderer.getRenderTarget(); renderer.setRenderTarget(tasvir.hdr); try { return asl.call(renderer, s, k, t); } finally { renderer.setRenderTarget(e); } }; }

  // ---------- kelishuv ----------
  const kataklar = new Map(), kuzatuvchi = new Set(), kKalit = (x, y) => Math.floor(x / KATAK) + '|' + Math.floor(y / KATAK), kOl = (x, y) => { const k = kKalit(x, y); let c = kataklar.get(k); if (!c) kataklar.set(k, c = { kalit: k, i: Math.floor(x / KATAK), j: Math.floor(y / KATAK), devorlar: [], ustunlar: [], daraxtlar: [], mashinalar: [] }); return c; };
  const OLCH = { damas: [3.485, 1.40, 1.92], matiz: [3.495, 1.495, 1.485], nexia1: [4.482, 1.662, 1.393], nexia2: [4.482, 1.662, 1.393] }, s2 = v => +v.toFixed(2);
  const soyaEski = (x, y) => { const m = camera.position, d = Math.hypot(x - m.x, y + m.z); if (d < 60) eskirgan.add('yaqin'); if (d < 130) eskirgan.add('orta'); if (d < 320) eskirgan.add('uzoq'); };
  const mashinalar = Q.turish.map((t, i) => { const o = Q.turganG.children[i], [uzunlik, en, balandlik] = OLCH[t.nom], q = { nom: t.nom, x: s2(t.x), y: s2(t.y), yon: +(t.yon - Math.PI / 2).toFixed(4), uzunlik, en, balandlik, rang: t.rang,
    qoy(x, y, yon) { soyaEski(q.x, q.y); q.x = x; q.y = y; q.yon = yon; Q.turganQoy(o, x, y, yon + Math.PI / 2); soyaEski(x, y); },
    ol() { const k = mashinalar.indexOf(q); if (k < 0) return; mashinalar.splice(k, 1); for (const c of kataklar.values()) { const j = c.mashinalar.indexOf(q); if (j >= 0) c.mashinalar.splice(j, 1); } Q.turganG.remove(o); const j = tikQ.indexOf(o); if (j >= 0) tikQ.splice(j, 1); asosYangila(); soyaEski(q.x, q.y); } }; return q; });
  for (const d of Q.devorlar) kOl(...d.nuqta[0]).devorlar.push(d); for (const n of ['ustunlar', 'daraxtlar']) for (const d of Q[n]) kOl(d[0], d[1])[n].push(d); for (const d of mashinalar) kOl(d.x, d.y).mashinalar.push(d);
  const boyoqMod = await boyoqVada, boyoqlar = new Map();
  const kocha = {
    // yuza
    qoplama: Q.qoplama, balandlik: Q.sirt, yuza: (x, y) => Q.yuzaOl(x, y).t, yolda: (x, y) => Q.yuzaOl(x, y).t === 0,
    yol: { uzun: Q.LU, nuqta: Q.oq, joy(s, t = 0) { const j = yol.joy(s, t); return { x: j.x, y: j.y, yon: Math.atan2(j.ty, j.tx) }; }, yaqin(x, y) { const e = yol.yaqin(x, y, 60); if (!e) return null; const E = eni(e.s) / 2; return { s: e.s, t: e.t, d: e.d, eni: 2 * E, chap: E + W_[1](e.s), ong: E + W_[-1](e.s) }; } }, ogizlar: Q.ogizlar,
    // qattiq narsalar
    devorlar: Q.devorlar, ustunlar: Q.ustunlar, daraxtlar: Q.daraxtlar, mashinalar, KATAK, kataklar, kuzat(fn) { kuzatuvchi.add(fn); for (const c of kataklar.values()) fn('qoshildi', c); return () => kuzatuvchi.delete(fn); },
    royxat: () => ({ manba: 'samarqand/js/kocha/oyin.js, kocha.royxat()', devorlar: Q.devorlar, ustunlar: Q.ustunlar, daraxtlar: Q.daraxtlar, mashinalar: mashinalar.map(({ nom, x, y, yon, uzunlik, en, balandlik }) => ({ nom, x, y, yon, uzunlik, en, balandlik })), ogizlar: Q.ogizlar, yol: { uzun: s2(Q.LU), nuqta: Q.oq } }),
    // o'yinning narsalari
    mashina(m) { mash = m; hammasi = true; }, qosh(o, { qattiq = true, soya: s = 'jonli' } = {}) { SOZL.set(o, { qattiq, soya: s }); }, olib(o) { SOZL.set(o, { qattiq: false, soya: false }); }, soyaEski, ulash,
    // Registon maydoni (js/registon/): boshlanish va qaytish joylari, kirish parvozi. null: maydon yuklanmadi yoki o'chirilgan (?registon=0)
    registon: Q.reg ? { boshlash: Q.reg.boshlash, parvoz: Q.reg.parvoz, parvozVaqt: Q.reg.parvozVaqt, ichida: Q.reg.ichida } : null,
    boyoq(kalit, ildiz) { if (!boyoqMod || !boyoqMod.boyoqYasa) return null; if (!boyoqlar.has(kalit)) boyoqlar.set(kalit, boyoqMod.boyoqYasa({ T, kalit })); return boyoqlar.get(kalit).qoy(ildiz); }, boyoqMod, silkit() {},
    // yorug'lik
    vaqt: { modul: vaqtModul, nom: () => almash.nom(), istak: () => almash.istak(), band: () => almash.band(), tayyormi: () => almash.tayyormi(), qoy: n => vaqtQoy(n, false) }, almash,      // vaqt.qoy('tun'): yurib turganda silliq almashadi (oyin/js/vaqt.js)
    U, SOZ, yadro, yorug, yarimShar, chuqurlik: () => tasvir.old.depthTexture, T,
    son, yuklanish: belgi, ichki: { Q, osmon, soya, tasvir, dar, ot, sj, ak, eskirgan, pre: () => pre, Ot, Oj, Mq, Mo, holat: () => ({ vaqt: nomV, w: w0, h: h0 }) },
  };
  // ---------- parda ochilgandan keyin: shaderi va shakli bittadan, haydash ustidan. Tartibi: uzoqdagi yodgorlik (to'siq, yo'lda), daraxt, naqsh rasmi, o't, T ning isitilishi ----------
  // ---------- yangi joylar: yaqinlashganda, bo'sh turganda esa eng yaqinidan (joy.js) ----------
  const joyIsh = joyQuruvchi(Q.joylar, { renderer, xom: Q.xom, asl: Q.asl, par, ulash, havo: yadro.HAVO_GLSL, heightAt, yodgor: Q.yodgor, uLed: M._u.uLed, yig, nafas: async majbur => { if (majbur || kerakmi()) await navbat(); },
    qoshYashirin(g) { eski.add(g); }, xotiraBosh(g) { if (par.get('saqla') === '1') return; const b = function () { this.array = null; }; g.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const G = o.geometry; if (!G.boundingSphere) G.computeBoundingSphere(); for (const k in G.attributes) { const a = G.attributes[k]; if (a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.usage !== THREE.StaticDrawUsage) return; } for (const k in G.attributes) G.attributes[k].onUpload(b); if (G.index) G.index.onUpload(b); }); },
    almash(g, eskilar) { for (const e of eskilar) { e.traverse(o => { o.userData.olindi = true; const i = eskiQ.indexOf(o); if (i >= 0) eskiQ.splice(i, 1); const j = ingichka.indexOf(o); if (j >= 0) ingichka.splice(j, 1); }); e.removeFromParent(); e.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      g.visible = true; g.traverse(o => { o.userData.kechroq = false; if (o.isMesh && !o.material.transparent) (o.userData.soyaMat ? ingichka : eskiQ).push(o); }); asosYangila(); for (const n in SQ) eskirgan.add(n); ak.x = 1e9; } });
  const joyKuzat = async joy => { if (!joyIsh.J.length) return; let turgan = 0; while (joyIsh.J.some(j => j.holat === 'kutadi')) { await new Promise(h => setTimeout(h, 400)); turgan = OCHIL.yuradi ? 0 : turgan + 1; if (!await joyIsh.yaqini(joy()) && turgan > 6 && qolganF >= 1) await joyIsh.bosh(joy()); } };
  let qolganV = null, qolganF = Q.kech.length || Q.otQur ? 0 : 1; const qolganIz = [];
  async function qolganIsh(joy) {
    if (window.__kadr && window.__kadr.ochil) window.__kadr.ochil.push(qolganIz); const t0 = performance.now(), belgi2 = n => qolganIz.push([n, Math.round(performance.now() - t0)]); OCHIL.kadrli = true; kadrKuzat(); OCHIL.bolak = 7; OCHIL.birdan = [1, 1]; yig.birdan = 1; yig.toxta = false; yig.chiroq = null; oxirgiQoy();
    // yo'l naqshi birinchi (poygani darrov boshlagan odam uni ko'radi), keyin mashinalarning oynasi, keyin devor va qolgan naqshlar
    // To'sig'i bor yodgorlik ko'rinmay turmasin: 450 m ga yaqinlashsa, navbatdan oldin, haydash ustidan ham yig'iladi. Yangi joylar ham shunday (joyKuzat)
    const yodKuzat = async () => { const qoldi = () => Q.kech.filter(o => o.userData.kechroq && o.userData.joy && !o.userData.olindi); while (qoldi().length) { await new Promise(h => setTimeout(h, 500)); const p = joy(), L = qoldi().filter(o => Math.hypot(o.userData.joy[0] - p[0], o.userData.joy[1] - p[1]) - o.userData.joy[2] < 450); if (!L.length) continue; yig.shoshilinch++; try { const n = yig.q.length; for (const o of L) yig.qosh(o, { hammasi: true, avval: true }); await yig.kut(yig.q.slice(0, yig.q.length - n), 60); } finally { yig.shoshilinch--; } for (const o of L) { o.userData.kechroq = false; o.visible = true; } eskirgan.add('uzoq'); eskirgan.add('orta'); } };
    yodKuzat().catch(x => console.error('yodgorliklar:', x)); joyKuzat(joy).catch(x => console.error('joylar:', x));
    if (!naqshBoldi) { naqshRoyxat(); await NQ.chiz(yolBor ? [0, 1, 2] : [15, 16, 0, 1, 2]); belgi2("yo'l naqshi"); }
    for (const X of [...yig.zax.keys()]) if (X.name === 'oyna') { await yig.qaytar(X); await navbat(); } belgi2('mashina oynalari'); if (!isitildi) { isitN = 0; const t1 = performance.now(); while (isitN >= 0 && performance.now() - t1 < 8000 && !isitKut()) await navbat(); } belgi2('T');      // T ning oraliq holatlari erta isitiladi: ungacha bosilsa, birinchi almashish 0,3-0,5 s to'xtaydi
         // qolgan uch mashina boshlanish ekranida turibdi: birinchi shular
    if (!naqshBoldi) { naqshBoldi = true; for (const L of [[3, 4, 5], [9, 10, 11], [6, 7, 8], [12, 13, 14], NQ.map((q, i) => i).filter(i => i > 16)]) await NQ.chiz(L); } qolganF = 0.1; belgi2('naqshlar');
    for (const X of [...yig.zax.keys()]) { await yig.qaytar(X); await navbat(); } qolganF = 0.2; belgi2('zaxiralar');
    const yigib = async (o, soz) => { yig.qosh(o, { hammasi: true, ...soz }); await yig.kut(null, 20); }, och = o => { o.userData.kechroq = false; };
    const dan = o => { const p = joy(), j = o.userData.joy; return j ? Math.hypot(j[0] - p[0], j[1] - p[1]) - j[2] : 1e9; };
    const K = Q.kech.filter(o => !o.userData.olindi), n0 = K.length; while (K.length) { K.sort((a, b) => dan(a) - dan(b)); const o = K.shift(); if (o.userData.olindi || !o.userData.kechroq) continue; const shosh = dan(o) < 600 ? 1 : 0; yig.shoshilinch += shosh; try { await yigib(o); } finally { yig.shoshilinch -= shosh; } och(o); o.visible = true; qolganF = 0.2 + 0.1 * (1 - K.length / Math.max(1, n0)); if (kerakmi()) await navbat(); } if (n0) { eskirgan.add('uzoq'); eskirgan.add('orta'); } belgi2('yodgorlik');
    // ko'rinishlar almashganda ikkalasi birga turadi: o'z shaderi bor
    for (const m of [dar.yO, dar.nO, dar.bO]) yig.mat(m, true); await yig.kut(null, 20); dar.guruh.traverse(och); dar.otish = true; qolganF = 0.4; belgi2("daraxt o'tishi");
    const lod0 = dar.engKichik; if (lod0 > 0) { const tojA = {}; for (const n of Q.tojlar.keys()) { await dar.andozaBol(n.slice(0, -1), +n.slice(-1), 0, nafasKerak); tojA[n] = Q.tojOl(n.slice(0, -1), +n.slice(-1)); await navbat(); } son.toj = tojA; await dar.tayyorla(nafasKerak, par.get('saqla') !== '1', [1, 0]); asosYangila(); eskirgan.add('yaqin'); for (const n in tojA) { const T0 = Q.TOJ[n]; if (T0 && T0.some((v, i) => Math.abs(v - tojA[n][i]) > 1e-6)) console.warn('halqa.js, TOJ eskirgan: ' + n); } } qolganF = 0.6; belgi2('daraxt yaqini');
    if (Q.naqshQolgani) await Q.naqshQolgani(); qolganF = 0.75; belgi2('naqsh rasmlari');
    if (Q.otQur) { await Q.otQur(); for (const m of [ot.otM, ot.bargM]) yig.mat(m, true); for (const m of [ot.otS, ot.bargS]) yig.ekran(new THREE.InstancedMesh(ot.guruh.children[0] ? ot.guruh.children[0].geometry : new THREE.BufferGeometry(), m, 1), null); await yig.kut(null, 20); ot.osish = 0; och(ot.guruh); ot.guruh.visible = true; const t1 = performance.now(); while (ot.osish < 1) { await navbat(); ot.osish = Math.min(1, (performance.now() - t1) / 2500); } eskirgan.add('yaqin'); } qolganF = 0.95; belgi2("o't");

    son.kuchsiz = OCHIL.kuchsiz;
    son.qolgan = qolganIz; son.ochil.vaqt = yig.vaqt; qolganF = 1;
  }
  Object.assign(kocha, { qolgani(joy = () => { const g = mash && mash.guruh, p = g ? g.position : camera.position; return [p.x, -p.z]; }) { return qolganV || (qolganV = qolganIsh(joy).catch(x => { console.error('kocha.qolgani:', x); qolganF = 1; })); }, qolganiFoiz: () => qolganF });
  // Chaqirilmasa ham (sinov sahifasi, eski asosiy.js) o'yin tayyor bo'lgach 1,5 soniyada o'zi boshlanadi. &kech=0: umuman boshlanmaydi (o'lchov uchun)
  if (par.get('kech') !== '0') { let n = 0; const s = setInterval(() => { if (qolganV) { clearInterval(s); return; } if (window.__oyin && window.__oyin.tayyor && ++n > 3) { clearInterval(s); kocha.qolgani(); } }, 500); }
  belgila('kelishuv');
  return {
    renderer, scene, camera, env, city: Q.asl, sites: Q.xom, olcham, vaqtQoy, kocha,
    csm: { lights: [osmon.nur], lightDirection: V3(0, -1, 0), update() {} },
    daraxtlar: Q.daraxtlar.concat(Q.ustunlar.map(([x, y, r, n]) => [x, y, r, 0, 0, 0, 'ustun', n])), tojShakli: t => t <= -1 ? 0 : t >= 0 ? 1 : Math.sqrt(1 - t * t),
    son: { bino: Q.bld.built, daraxt: Q.daraxtlar.length, mashina: mashinalar.length, chiroq: 0 },
    kadrOldi(dt) { kdt += Math.min(0.1, Math.max(0, dt || 0)); }, chiz,
  };
}
