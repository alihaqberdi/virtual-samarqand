// Ochilish: sahifa qotmasdan ochilishi uchun ikki narsa.
//   nafasKerak()  uzun sikl ichida chaqiriladi: BOLAK ms uzluksiz ishlangan bo'lsa, brauzerga navbat beradi (orada shader navbati ham aylantiriladi).
//   Yigish        shaderlar navbati: materiallar qurilishi bilan so'raladi va shahar qurilguncha fonda (KHR_parallel_shader_compile) yig'iladi. Tayyorligi faqat COMPLETION_STATUS_KHR bilan so'raladi
//                 (program.isReady): LINK_STATUS so'ralsa yoki tayyor bo'lmagani chizilsa, sahifa qotadi.
// Bir vaqtda nechta shader yig'ilishi navbatning kechikishidan tanlanadi: ikki yadroli noutbukda 1-2, kuchlisida 8 gacha.
import * as THREE from 'three';

// yuradi: mashina harakatda (oyin.js har kadrda yozadi); kuchsiz: bitta shader o'rtacha 180 ms dan uzoq yig'ilyapti (ochilishda o'lchanadi)
export const OCHIL = { bolak: 20, kadrli: false, yuradi: false, yurganda: 0, tugma: -1e9, yurgan: -1e9, kuchsiz: false, oraliq: 16, odat: 16, birdan: [2, 8], kech: [3, 14], son: { navbat: 0, engKech: 0, engUzun: 0 } };

const kanal = new MessageChannel(), kutuvchi = []; kanal.port1.onmessage = () => { const h = kutuvchi.shift(); if (h) h(); };
// Navbat: kadr chizilishini kutmaydi (kutsa, har bo'lakka 16 ms qo'shilardi), lekin brauzer kadr, tugma va tovushni shu orada bajarib oladi
// kadrli: parda ochilgandan keyin har bo'lak bitta kadrga to'g'ri keladi (haydash bilan birga)
// Haydash paytida fondagi ish kadrning bo'sh vaqtidan oladi: oldingi kadr odatdagidan cho'zilgan bo'lsa, shu kadrda ish qilinmaydi (ko'pi bilan 0,3 s: videokartasi kuchsiz kompyuterda kadrlar doim notekis, ish to'xtab qolmasin)
const oxirgilar = []; let kuzatuv = false;
// Tugma yoki sichqoncha bosildi: hozir haydash boshlanadi, 2,5 s og'ir ish boshlanmaydi
const bosilgan = new Set();
// oyin.js har kadrda: v = mashina yoki kamera qimirlayaptimi. To'xtagandan keyin ham 1,5 s yuryapti deb olinadi (svetofor, burilish oldi, maydonga qo'nish)
export function yurishYoz(v) { const t = performance.now(); if (v || bosilgan.size) OCHIL.yurgan = t; OCHIL.yuradi = t - OCHIL.yurgan < 1500 || t - OCHIL.tugma < 2500; }
const tugmada = () => { OCHIL.tugma = performance.now(); OCHIL.yuradi = true; };
// Bo'linmaydigan uzun ish oldidan: kuchsiz kompyuterda mashina turguncha kutadi (ko'pi bilan muddat s)
// ogirmi: shaderi sekin yig'iladigan kompyuter yoki kadri 26 ms dan uzun videokarta (noutbukning ichki kartasi): unda yurayotganda qo'shimcha chizish ham kadrni ikki barobar cho'zadi
export const ogirmi = () => OCHIL.kuchsiz || OCHIL.odat > 26;
export async function turganda(muddat) { const t = performance.now(); while (ogirmi() && OCHIL.yuradi && performance.now() - t < muddat * 1000) await kut(120); }
export function kadrKuzat() { if (kuzatuv) return; kuzatuv = true; addEventListener('keydown', e => { bosilgan.add(e.code); tugmada(); }, true); addEventListener('keyup', e => bosilgan.delete(e.code), true); addEventListener('blur', () => bosilgan.clear()); addEventListener('pointerdown', tugmada, true); let o = performance.now(); const f = t => { const d = t - o; o = t; OCHIL.oraliq = d; if (d > 2 && d < 400) { oxirgilar.push(d); if (oxirgilar.length > 31) oxirgilar.shift(); if (oxirgilar.length > 8) OCHIL.odat = oxirgilar.slice().sort((a, b) => a - b)[oxirgilar.length >> 1]; } OCHIL.yurganda = OCHIL.yuradi ? OCHIL.yurganda + d : 0; requestAnimationFrame(f); }; requestAnimationFrame(f); }
const cho_zildi = () => OCHIL.yuradi && OCHIL.oraliq > Math.max(21, OCHIL.odat * 1.3), bolakOl = () => { if (OCHIL.kadrli) OCHIL.bolak = !OCHIL.yuradi ? 12 : OCHIL.odat > 24 ? 3 : 5; };
const navbatBer = async () => { await birNavbat(); if (OCHIL.kadrli) { for (const t = performance.now(); cho_zildi() && performance.now() - t < 300;) await birNavbat(); bolakOl(); } };
const birNavbat = () => new Promise(h => { if (OCHIL.kadrli) { let b = false; const f = () => { if (!b) { b = true; h(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); return; } kutuvchi.push(h); kanal.port2.postMessage(0); });
const kut = ms => new Promise(h => setTimeout(h, ms));
let oxirgi = performance.now(), YIG = null;
export async function nafas() { const b = performance.now(), S = OCHIL.son; S.engUzun = Math.max(S.engUzun, b - oxirgi); if (YIG) YIG.aylan(); const a = performance.now(); await navbatBer(); const d = performance.now() - a; S.navbat++; S.engKech = Math.max(S.engKech, d); if (YIG) YIG.moslash(d); oxirgi = performance.now(); }
// Sikl ichida: await faqat navbat kelganda. Chaqirish: if (kerakmi()) await nafas();
export const kerakmi = () => performance.now() - oxirgi > OCHIL.bolak;
export const nafasKerak = () => kerakmi() ? nafas() : undefined;
export const oxirgiQoy = () => { oxirgi = performance.now(); };

export class Yigish {
  // rt: asosiy chizish rasmi (dastur kaliti qaysi rasmga chizilishiga bog'liq)
  constructor({ renderer, scene, camera, rt }) { Object.assign(this, { r: renderer, scene, camera, rt, asl: renderer.compile, gl: renderer.getContext() }); this.q = []; this.yolda = []; this.korilgan = new Set(); this.birdan = OCHIL.birdan[0]; this.tugadi = 0; this.vaqt = []; this.toxta = false; this.shoshilinch = 0; this.egasi = new Map(); this.zax = new Map(); YIG = this; }
  // Material va narsa turi bir xil bo'lsa, dastur ham bir xil: bir marta so'raladi
  _kalit(o, m) { const g = o.geometry, a = g && g.attributes || {}; return [m.uuid, m.version, !!o.isInstancedMesh, !!o.instanceColor, !!o.isPoints, a.color ? a.color.itemSize : 0, !!a.tangent, !!a.uv1].join('|'); }
  // ildiz ichidagi hamma ko'rinadigan narsa. avval: navbatning boshiga. kechroq belgilisi o'tkazib yuboriladi (hammasi: true bo'lsa, olinadi)
  qosh(ildiz, { avval = false, hammasi = false } = {}) {
    const yangi = [], yur = o => { if (!hammasi && o.userData.kechroq) return; if (o.material && o.geometry) for (const m of [].concat(o.material)) { const k = this._kalit(o, m); if (this.korilgan.has(k)) continue; this.korilgan.add(k); if (!this.egasi.has(m)) this.egasi.set(m, []); this.egasi.get(m).push(o); yangi.push({ o: Array.isArray(o.material) ? Object.create(o, { material: { value: m } }) : o, rt: this.rt, nom: m.name || o.name || m.type }); } for (const c of o.children) yur(c); };
    yur(ildiz); if (avval) this.q.unshift(...yangi); else this.q.push(...yangi); return this;
  }
  // Material narsasidan oldin tayyor: bo'sh shakl bilan so'raladi (nusxa: InstancedMesh da ishlatiladi)
  mat(m, nusxa = false) { const g = this.g0 || (this.g0 = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3))); return this.qosh(nusxa ? new THREE.InstancedMesh(g, m, 1) : new THREE.Mesh(g, m)); }
  // Zaxira: X ning og'ir shaderi parda ochilgandan keyin yig'iladi, ungacha X shu xil A ning shaderi bilan chiziladi (rasmi, rangi va shakli o'ziniki). A bilan X bir xil attribut o'qishi shart
  zaxira(X, A) { if (X === A || this.zax.has(X) || !A) return; this.zax.set(X, { f: X.onBeforeCompile, k: X.customProgramCacheKey, d: X.defines }); X.onBeforeCompile = A.onBeforeCompile; X.customProgramCacheKey = A.customProgramCacheKey; X.defines = { ...A.defines }; X.needsUpdate = true; }
  // X ning haqiqiy shaderi nusxasida yig'iladi (kutib), keyin X unga o'tadi: dastur tayyor turgani uchun kadr to'xtamaydi
  async qaytar(X) {
    const a = this.zax.get(X), E = (this.egasi.get(X) || []).slice(); if (!a) return; this.scene.traverse(o => { if (o.material === X) E.push(o); }); const C = X.clone(); C.onBeforeCompile = a.f; C.customProgramCacheKey = a.k; C.defines = { ...a.d }; const tur = new Set(), R = [];
    for (const o of E) { const t = this._kalit(o, C); if (tur.has(t)) continue; tur.add(t); const x = { o: Object.create(o, { material: { value: C } }), rt: this.rt, nom: X.name + ' (asli)' }; this.q.push(x); R.push(x); }
    await this.kut(R, 20); X.onBeforeCompile = a.f; X.customProgramCacheKey = a.k; X.defines = a.d; X.needsUpdate = true; this.zax.delete(X); this.saqla = this.saqla || []; this.saqla.push(C);
  }
  // Ekran bosqichi yoki soya materiali: chiroqsiz bo'sh sahnada, o'z rasmiga
  ekran(o, rt, avval = false, sahna = null) { const x = { o, rt, bosh: true, sahna, nom: o.material.name || 'ekran' }; if (avval) this.q.unshift(x); else this.q.push(x); return x; }
  _sora(x) {
    const r = this.r, P = r.info.programs, n = P.length, s = this.scene, e = r.getRenderTarget(), v = { traverse: f => f(x.o), traverseVisible() {} };
    r.setRenderTarget(x.rt); if (!x.bosh) { const C = this.chiroq || (this.chiroq = s.children.filter(o => o.isLight)); s.traverseVisible = f => C.forEach(f); }      // three chiroqlarni topish uchun har safar butun sahnani aylanadi: ro'yxati bir marta olinadi
    try { this.asl.call(r, v, this.camera, x.sahna || (x.bosh ? (this.bosh || (this.bosh = new THREE.Scene())) : s)); } finally { if (!x.bosh) delete s.traverseVisible; r.setRenderTarget(e); }
    x.P = P.slice(n); x.t = performance.now(); if (x.P.length) this.yolda.push(x); else x.tayyor = true; return x.P.length;
  }
  // Tayyor bo'lganlarini oladi, bo'sh joyga keyingisini so'raydi. Bir chaqirishda ko'pi bilan 8 ms
  aylan() {
    if (this.toxta || this.gl.isContextLost()) return; const b = performance.now();
    for (let i = this.yolda.length; i--;) { const x = this.yolda[i]; if (x.P.every(p => p.isReady())) { x.tayyor = true; this.tugadi += x.P.length; this.vaqt.push([x.nom, Math.round(x.t), Math.round(performance.now() - x.t)]); this.yolda.splice(i, 1); } }
    if (this.vaqt.length > 5) { const v = this.vaqt.slice(-40).map(q => q[2]).sort((a, b) => a - b); OCHIL.kuchsiz = v[v.length >> 1] > 180; if (OCHIL.kuchsiz) this.birdan = Math.min(this.birdan, this.kutyapti && !OCHIL.kadrli ? 2 : 1); }      // kuchsizda bittadan: ikkitasi birga yig'ilsa, ikkala yadro band bo'lib, sahifa 3 s javob bermay qolardi
    // Kuchsiz kompyuterda yig'ilayotgan shader haydashni to'xtatadi: mashina turganda yig'iladi. Bitta shader ikki yadroda 1 s gacha to'xtatadi (o'lchangan), shuning uchun yurayotganda umuman boshlanmaydi: ungacha zaxirasi turadi. Yaqinlashgan joy va yodgorlik (shoshilinch) kutmaydi
    if (OCHIL.kadrli && OCHIL.yuradi && !this.shoshilinch && (OCHIL.kuchsiz || ogirmi() && performance.now() - (this.soraldi || 0) < 500)) return;
    while (this.q.length && this.yolda.length < Math.floor(this.birdan) && performance.now() - b < 8) { this.soraldi = performance.now(); this._sora(this.q.shift()); if (OCHIL.kadrli && OCHIL.yuradi && ogirmi()) break; }
  }
  moslash(d) { const [kam, kop] = OCHIL.birdan; if (d > OCHIL.kech[1]) this.birdan = Math.max(1, this.birdan - 0.5); else if (d < OCHIL.kech[0]) this.birdan = Math.min(kop, this.birdan + (this.birdan < kam ? 0.05 : 0.02)); }
  // Hammasi (yoki shart: berilgan yozuvlar) tayyor bo'lguncha kutadi. muddat s: bundan uzoqqa cho'zilsa, kutilmaydi
  async kut(royxat = null, muddat = 40) { const t0 = performance.now(), bor = () => royxat ? royxat.some(x => !x.tayyor) : this.q.length || this.yolda.length; this.kutyapti = true; if (OCHIL.kuchsiz && !OCHIL.kadrli) this.birdan = 2; this.aylan(); while (bor() && performance.now() - t0 < muddat * (OCHIL.kadrli ? 1e5 : 1000) && !this.gl.isContextLost()) { const a = performance.now(); await kut(4); const d = performance.now() - a - 4; this.moslash(Math.max(0, d - 1)); if (d < 2) this.birdan = Math.min(OCHIL.birdan[1], this.birdan + 0.03); this.aylan(); } this.kutyapti = false; oxirgi = performance.now(); }
  get foiz() { const j = this.tugadi + this.q.length + this.yolda.length; return j ? this.tugadi / j : 1; }
}
