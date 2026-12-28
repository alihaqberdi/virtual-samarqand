// Go'ri Amirning shakli va materiali. Hamma sirt bitta shader bilan chiziladi (material har xil rasm va uniform bilan farqlanadi): kuchsiz kompyuterda shader yig'ish vaqti bitta bo'lib qoladi.
// Nuqta attributlari: color (naqsh ustiga ko'paytma, marmar, ganch, archa va tillaning rangi shundan), ich: x maydondan qaytgan nur, y chuqurlik soyasi, z kechki nur turi (0 devor, 1 minora, 2 gumbaz), w kechki nur kuchi.
import * as THREE from 'three';
import { Yigma, Yuz } from '../../registon/shakl-yigish.js';
import { yol, yopiq, soyali, muqarnas, yarimGumbaz } from '../../registon/shakl-qism.js';
import { OLCHAM as O, XAROBA, PARAPET, chap } from './reja.js';

const { PI, sin, cos, max, min, abs, hypot } = Math, ASOS = 0.42;
// nom: [en, bo'y (m), g'adir-budurlik, yaltirash, 'lavha' bo'lsa takrorlanmaydi, rang ko'paytmasi]
const RASM = { portal: [4.8, 15.4, 0.55, 0.35, 1], ichki: [2.75, 8.05, 0.55, 0.3, 1], peshtoq: [5.35, 13.5, 0.6, 0.35, 1], fasad: [10.4, 9.75, 0.7, 0.3, 1], gumbaz: [6.2, 6.88, 0.38, 0.9], baraban: [5.81, 9, 0.75, 0.3], minora: [2.275, 2.275, 0.75, 0.3], boyin: [1.1375, 5.25, 0.55, 0.35], muqarnas: [1, 1, 0.6, 0.3], tosh: [2.4, 2.4, 0.85, 0.2], tekis: [1, 1, 0.8, 0.25], gisht: [2, 2, 0.92, 0.15] };
const RANG = { marmar: [0.74, 0.72, 0.68], ganch: [0.76, 0.73, 0.67], tunuka: [0.33, 0.36, 0.40], tilla: [0.95, 0.62, 0.16], archa: [0.15, 0.215, 0.10], sarv: [0.11, 0.155, 0.075], tana: [0.20, 0.13, 0.08], maysa: [0.17, 0.30, 0.07], qora: [0.05, 0.045, 0.04], feruza: [0.10, 0.42, 0.40], toshma: [0.95, 0.90, 0.84] };
// Rang ko'paytmalari oftobli suratlardagi nisbatdan: osmon, g'isht, gumbaz va baraban bir xil kamerada solishtirilgan
export const SOZ = { gisht: [1.20, 1.13, 0.86], naqsh: [0.95, 0.95, 0.95], gumbaz: [1.60, 0.62, 0.60], baraban: [0.72, 0.71, 0.72], minora: [0.98, 0.96, 0.94] };

class G extends Yigma {
  constructor(n) { super(n); this.rang = [1, 1, 1]; this.kech = 0; this.tur_ = 0; }
  nuqta(b, x, y, z, nx, ny, nz, u, v) { const k = super.nuqta(b, x, y, z, nx, ny, nz, u, v), R = typeof this.rang === 'function' ? this.rang(u, v, y) : this.rang; (b.q || (b.q = [])).push(R[0], R[1], R[2], this.tur_, typeof this.kech === 'function' ? this.kech(x, y, z, nx, ny, nz) : this.kech); return k; }
  bilan(o, fn) { const e = [this.rang, this.kech, this.tur_, this.ich]; if (o.rang) this.rang = RANG[o.rang] || o.rang; if (o.kech !== undefined) this.kech = o.kech; if (o.tur !== undefined) this.tur_ = o.tur; if (o.ich !== undefined) this.ich = o.ich; fn(); [this.rang, this.kech, this.tur_, this.ich] = e; }
}

const EM = '#include <emissivemap_fragment>', LFE = '#include <lights_fragment_end>', TUMANQ = 'textureLod(tOsmon, osmonUv(hq), 4.0).rgb';
// Binoning ustiga quyosh yog'dusi chizilib ketmasin: tuman yorug'ligi yon tomondagi osmonnikidan ko'p oshmaydi (registon/ula.js dagi bilan bir xil), kuchi 0,65
const tuman = havo => { if (!havo.includes(TUMANQ)) return havo; const Y = 'vec3(0.2126, 0.7152, 0.0722)', yon = 'textureLod(tOsmon, osmonUv(vec3(hq.z, hq.y, -hq.x)), 4.0).rgb'; return havo.replace(TUMANQ, `(${TUMANQ} * min(1.0, mix(1.0, 3.0, smoothstep(0.10, 0.40, uQuyosh.y)) * dot(${yon}, ${Y}) / max(1e-5, dot(${TUMANQ}, ${Y}))))`).replace('uHavo.z)', 'uHavo.z * 0.65)'); };
const patch = (led, yal, havo) => sh => {
  sh.uniforms.uLed = led.u; sh.uniforms.uYal = { value: yal };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ich;\nvarying vec4 vIch;\nvarying float vBal;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvIch = vec4(ich.xy / 255.0, ich.z, ich.w * (1.2 / 255.0)); vBal = position.y - ${ASOS.toFixed(2)};`);
  let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLed;\nuniform float uYal;\nvarying vec4 vIch;\nvarying float vBal;');
  f = f.replace('#include <aomap_fragment>', `#include <aomap_fragment>
  { float iT = mix(1.0, 0.22, smoothstep(0.0, 0.30, uLed)); reflectedLight.directDiffuse *= iT; reflectedLight.directSpecular *= iT; reflectedLight.indirectDiffuse *= iT; reflectedLight.indirectSpecular *= iT;      // kechqurun oy va osmon nuri pasaytiriladi: tungi suratlarda faqat yoritilgan tomoni ko'rinadi
    float iK = mix(1.0, 0.30, vIch.y); reflectedLight.indirectDiffuse *= iK; reflectedLight.indirectSpecular *= iK * mix(0.5, 1.0, uYal); reflectedLight.directSpecular *= uYal;
    float iO = min(1.0, dot(reflectedLight.directDiffuse, vec3(1.0)) / max(1e-4, dot(diffuseColor.rgb, vec3(1.0)) * 0.25)); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.100, 0.092, 0.080) * (vIch.x * (1.0 - 0.85 * iO) * (1.0 - smoothstep(0.0, 0.30, uLed))); }      // o'zgarmas son: kechqurun ekspozitsiya katta, shuning uchun u yerda o'chadi`);
  f = f.replace(LFE, LFE + '\n{ float qN = inverseTransformDirection(normal, viewMatrix).y; reflectedLight.indirectDiffuse += directionalLights[0].color * (uQuyosh.y * 0.110 * (0.5 - 0.5 * qN) * (1.0 - 0.6 * vIch.y)) * vec3(1.0, 0.82, 0.68) * material.diffuseColor * RECIPROCAL_PI; }');
  // Kechqurun: yangi chiroq manbasi yo'q, projektor nuri materialning o'zida. Devor pastdan iliq, 7 m dan yuqorida so'nadi; minora tepasigacha; gumbaz tomdagi yoritgichdan sovuqroq va bir tekis; ravoq ichi eng yorug'
  f = f.replace(EM, EM + `\nif (uLed > 0.0) { vec3 sR = diffuseColor.rgb; float sY = dot(sR, vec3(0.30, 0.55, 0.15)); sR = mix(sR, vec3(sY) * vec3(0.95, 1.0, 1.0), 0.68 * step(1.5, vIch.z)); float sN = clamp(sY * 2.9, 0.20, 0.88), sM = step(0.5, vIch.z) * step(vIch.z, 1.5), sG = step(1.5, vIch.z); sN = max(sN, 0.70 * sG);
    float sD = mix(mix(0.42, 1.0, smoothstep(0.0, 4.0, vBal)) * mix(0.22, 1.0, exp(-max(0.0, vBal - 3.5) / 6.0)), mix(1.0, 0.72, smoothstep(12.0, 28.0, vBal)), max(sM, sG));
    vec3 sC = mix(mix(vec3(1.0, 0.68, 0.38), vec3(1.0, 0.76, 0.48), sM), vec3(0.88, 0.95, 0.86), sG); float sI = vIch.y * (1.0 - max(sM, sG));
    totalEmissiveRadiance += sR * (sN * uLed * vIch.w * (0.46 * sD * (1.0 - sI) * sC + 0.27 * sI * mix(1.0, 0.45, smoothstep(1.0, 12.0, vBal)) * vec3(1.0, 0.76, 0.50))); }`);
  sh.fragmentShader = f.replace('#include <fog_fragment>', tuman(havo));
};

// Muqarnas qavatining o'rtasi chuqurroq va to'qroq, qirralari oftobda
const QAVAT = (u, v) => { const t = ((v * 2) % 1 + 1) % 1, k = 0.50 + 0.62 * abs(2 * t - 1); return [k, k, k]; };
// ---------- darvozaxona ----------
function* darvozaxona(Y) {
  const { x, w, en, zf, zb, k } = O.P, B = 15.4 * k, ye = 9.35 * k, uc = 12.35 * k, CH = 2.6, old = new Yuz(Y, x, zf), ku = 1, kv = 1 / k, OR = zf - zb;
  const R = yol(0, en, 0, ye, uc, 22), c = (R.length - 1) / 2;
  Y.bilan({ kech: 1 }, () => {
    old.kop('portal', [[-w, 0], ...R.slice(0, c + 1), [0, B], [-w, B]], [], 0, { u0: -w, ku, kv }); old.kop('portal', [[w, B], [0, B], ...R.slice(c), [w, 0]], [], 0, { u0: w, ku, kv, koz: true });
    soyali(old, 0, CH, () => {
      Y.bilan({ rang: QAVAT }, () => yarimGumbaz(old, 0, en, ye, uc, -0.02, CH, { qator: 6, N: 12, mat: 'muqarnas', katak: 6, ni: 4 }));
      new Yuz(Y, x - en, zf, PI / 2).tort('ichki', 0, 0, CH, ye, 0, { ku: 0.93, kv: 8.05 / ye }); new Yuz(Y, x + en, zf - CH, -PI / 2).tort('ichki', 0, 0, CH, ye, 0, { u0: CH, ku: 0.93, kv: 8.05 / ye, koz: true });
      const D = yol(0, 1.25, 0, 3.35 * k, 4.95 * k, 12), d = (D.length - 1) / 2, q = { ku: 2.75 / en, kv: 8.05 / ye };
      old.kop('ichki', [[-en, 0], ...D.slice(0, d + 1), [0, ye], [-en, ye]], [], -CH, { u0: -en, ...q }); old.kop('ichki', [[en, ye], [0, ye], ...D.slice(d), [en, 0]], [], -CH, { u0: en, koz: true, ...q });
      const b = Y.qop('tekis'); Y.bilan({ rang: [0.16, 0.26, 0.42] }, () => { for (const s of [-1, 1]) { const m = Y.nuqta(b, x + s * en, ye, zf - CH, 0, -1, 0, 0, 0); let o = -1; for (let i = 0; i <= 8; i++) { const a = PI / 2 * i / 8, p = Y.nuqta(b, x + s * en * cos(a), ye, zf - 0.02 - CH * sin(a), 0, -1, 0, i, 0); if (o >= 0) s > 0 ? b.i.push(m, o, p) : b.i.push(m, p, o); o = p; } } });      // yarim gumbaz doirasi bilan burchak orasidagi tekis joy
    }, 0.6);
    const D = yol(0, 1.25, 0, 3.35 * k, 4.95 * k, 12); Y.bilan({ kech: 0.8 }, () => old.chet('gisht', yopiq(D), -CH, -(OR - 1.4), { silliq: true }));
  });
  yield; Y.bilan({ kech: (X, y, Z) => (Z > zf - 2 ? 0.45 : 0.22) }, () => {      // yon va orqa tomoni: bezaksiz g'isht
    new Yuz(Y, x + w, zf, PI / 2).tort('gisht', 0, 0, OR, B); new Yuz(Y, x - w, zb, -PI / 2).tort('gisht', 0, 0, OR, B); Y.yotiq('gisht', x - w, zb, x + w, zf, B);
    const orqa = new Yuz(Y, x, zb, PI), N = yol(0, 2.7, 0, 7.2, 11.2, 12), E = yol(0, 1.25, 0, 3.35 * k, 4.95 * k, 12); orqa.kop('gisht', [[-w, 0], ...N, [w, 0], [w, B], [-w, B]]); for (const s of [-1, 1]) for (const [a, b] of [[1.2, 5.6], [6.3, 10.2], [10.9, 14.6]]) orqa.ramka('gisht', s * 3.8 - 0.6, a, s * 3.8 + 0.6, b, 0.09, 0.05, 0); orqa.ramka('gisht', -2.9, 11.9, 2.9, 14.6, 0.1, 0.05, 0);
    soyali(orqa, 0, 1.4, () => { orqa.chet('gisht', yopiq(N), 0, -1.4, { silliq: true }); orqa.kop('gisht', [[-2.7, 0], ...E, [2.7, 0], ...N.slice(1, -1).reverse()], [], -1.4); }, 0.7);
  });
  yield; Y.bilan({ rang: 'marmar', kech: 0.4 }, () => { Y.quti('tekis', x - w - 0.09, B, zf - 0.35, x + w + 0.09, B + 0.13, zf + 0.09); Y.quti('tekis', x - w - 0.09, B, zb - 0.09, x - w + 0.3, B + 0.13, zf - 0.35, { yuz: 'bct' }); Y.quti('tekis', x + w - 0.3, B, zb - 0.09, x + w + 0.09, B + 0.13, zf - 0.35, { yuz: 'bot' }); });
  // yon devor qoldiqlari: tashqi cheti yemirilgan g'isht (pog'onalari rekonstruksiya)
  let u = 5; const r = () => (u = u * 16807 % 2147483647) / 2147483647;
  Y.bilan({ kech: 0.3 }, () => { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const h0 = 10.75 * i / 9, h1 = 10.75 * (i + 1) / 9, e = w + 2.35 + 0.32 * r(), a = s > 0 ? x + w : x - e, b = s > 0 ? x + e : x - w; Y.quti('gisht', a, h0, zb - 0.15, b, h1, zb + 1.5, { yuz: 'fbtco' }); } });
}

// ---------- hovli peshtoqi va tokchali devorlar ----------
const UN = [[0.42, 2.55, 1], [3.39, 2.55, 1], [6.36, 1.15, 2], [7.93, 2.47, 3]], KV = O.Q.k, FB = 9.75 * KV;      // tokchalar: naqshdagi boshi, eni, turi (dagi UN bilan bir xil)
function devor(Y, y, s0, q, k, x0, x1, eshik = -1) {      // naqshning x0..x1 bo'lagi, s0 dan q tomonga
  const S = x => s0 + q * (x - x0) * k, T = [], f = (c, en, h0, a, b, ch, tur) => T.push({ L: yol(S(c), en * k, h0 * KV, a * KV, b * KV, 7), ch, tur, c: S(c), en: en * k, h0: h0 * KV });
  UN.forEach(([a, w, t], i) => { if (a < x0 || a + w > x1 + 0.01) return; const c = a + w / 2; if (t === 1) { f(c, w / 2 - 0.12, 0.02, 1.95, 3.35, i === eshik ? 0.9 : 0.28, i === eshik ? 'eshik' : ''); f(c, w / 2 - 0.12, 3.92, 5.85, 7.36, 0.26, ''); } else if (t === 2) { f(c, w / 2 - 0.1, 0.02, 1.55, 2.24, 0.24, ''); f(c, w / 2 - 0.1, 3.92, 6.55, 7.36, 0.24, ''); } else f(c, w / 2 - 0.1, 0.02, 4.75, 6.3, 0.34, i === 3 && eshik >= 0 ? 'darcha' : ''); });
  const a = min(S(x0), S(x1)), b = max(S(x0), S(x1)); Y.bilan({ kech: 1 }, () => {
    y.kop('fasad', [[a, 0], [b, 0], [b, FB], [a, FB]], T.map(t => t.L), 0, { u0: q > 0 ? s0 - x0 * k : s0 + x0 * k, koz: q < 0, ku: 1 / k, kv: 1 / KV });
    for (const t of T) { y.chet('gisht', yopiq(t.L), 0, -t.ch, { silliq: true }); Y.bilan({ rang: [1.42, 1.38, 1.36] }, () => y.kop('gisht', t.L, [], -t.ch));
      if (t.tur === 'eshik') Y.bilan({ rang: 'qora', kech: 0.4 }, () => { y.tort('tekis', t.c - 0.5, t.h0, t.c + 0.5, t.h0 + 2.05, -t.ch + 0.04); });
      if (t.tur === 'darcha') Y.bilan({ rang: 'qora', kech: 0.8 }, () => { y.tort('tekis', t.c + 0.15 * q, 0.1, t.c + 0.15 * q + 0.95, 1.75, -t.ch + 0.03); y.tort('tekis', t.c + 0.2, 2.0, t.c + 0.95, 2.9, -t.ch + 0.03); }); }
  });
}
function* hovli(Y) {
  const { x, z, w, k } = O.Q, B = 13.5 * k, en = 2.7, ye = 6.95 * k, uc = 10.05 * k, y = new Yuz(Y, x, z), R = yol(0, en, 0, ye, uc, 20), c = (R.length - 1) / 2, CH = 4.4, H = O.H, D = new Yuz(Y, 0, H.z);
  Y.bilan({ kech: 1 }, () => {
    y.kop('peshtoq', [[-w, 0], ...R.slice(0, c + 1), [0, B], [-w, B]], [], 0, { u0: -w, kv: 1 / k }); y.kop('peshtoq', [[w, B], [0, B], ...R.slice(c), [w, 0]], [], 0, { u0: w, kv: 1 / k, koz: true });
    for (const s of [-1, 1]) Y.bilan({ kech: 0.6 }, () => (s > 0 ? new Yuz(Y, x + w, z, PI / 2) : new Yuz(Y, x - w, z - 5, -PI / 2)).tort('gisht', 0, 0, 5, B)); Y.yotiq('gisht', x - w, z - 5, x + w, z, B); new Yuz(Y, x, z - 5, PI).tort('gisht', -w, 0, w, B);
    soyali(y, 0, CH, () => Y.bilan({ rang: 'ganch' }, () => {      // ayvon ichi oq ganch
      new Yuz(Y, x - en, z, PI / 2).tort('tekis', 0, 0, CH, ye); new Yuz(Y, x + en, z - CH, -PI / 2).tort('tekis', 0, 0, CH, ye); y.tort('tekis', -en, 0, en, ye, -CH); y.chet('tekis', R.slice(1, -1).reverse(), 0, -1.8, { silliq: true }); yarimGumbaz(y, 0, en, ye, uc, -1.6, CH - 1.6, { qator: 4, N: 8, mat: 'tekis', katak: 4, ni: 3 });
      const b = Y.qop('tekis'); for (const s of [-1, 1]) { const m = Y.nuqta(b, x + s * en, ye, z - CH, 0, -1, 0, 0, 0); let o = -1; for (let i = 0; i <= 6; i++) { const a = PI / 2 * i / 6, p = Y.nuqta(b, x + s * en * cos(a), ye, z - 1.7 - (CH - 1.7) * sin(a), 0, -1, 0, i, 0); if (o >= 0) s > 0 ? b.i.push(m, o, p) : b.i.push(m, p, o); o = p; } }
      Y.bilan({ rang: 'feruza' }, () => { y.tort('tekis', -en, 0, en, 0.95, -CH + 0.05); new Yuz(Y, x - en + 0.05, z - 0.3, PI / 2).tort('tekis', 0, 0, CH - 0.3, 0.95); new Yuz(Y, x + en - 0.05, z - CH, -PI / 2).tort('tekis', 0, 0, CH - 0.3, 0.95); });
      Y.bilan({ rang: 'qora' }, () => { y.tort('tekis', -0.75, 0, 0.75, 2.5, -CH + 0.08); new Yuz(Y, x - en + 0.06, z - 1.6, PI / 2).tort('tekis', 0, 0, 1.3, 2.4); });
    }), 0.75);
  });
  yield; const chapS = x - w, ongS = x + w; devor(Y, D, chapS, -1, (chapS - H.x0) / 10.4, 0, 10.4, 1); yield; const kk = (H.x1 - ongS) / 11.97; devor(Y, D, ongS, 1, kk, 0, 10.4, 1); devor(Y, D, ongS + 10.4 * kk, 1, kk, 5.94, 7.51);
  yield; const sh = new Yuz(Y, H.x1, H.z, -PI / 2); devor(Y, sh, 0, 1, 6.9 / 7.43, 2.97, 10.4);      // o'ng yon devori
  Y.bilan({ kech: 0.25 }, () => { new Yuz(Y, H.x1 + 0.9, 0.7, PI / 2).tort('gisht', 0, 0, 7, FB); new Yuz(Y, H.x1, 0.7).tort('gisht', 0, 0, 0.9, FB); Y.yotiq('gisht', H.x1, H.z, H.x1 + 0.9, 0.7, FB);
    let u = 9; const r = () => (u = u * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 10; i++) Y.quti('gisht', H.x0 - 1.1, 11.4 * i / 10, H.z - 0.3, H.x0, 11.4 * (i + 1) / 10, H.z + 3.0 - (i > 6 ? (i - 6) * 0.35 : 0) + 0.3 * r(), { yuz: 'fcot' }); });      // chap yon devoridan qolgan bo'lak
}

// ---------- maqbara tanasi, baraban, gumbaz ----------
const SILUET = [[0, 0.972], [0.03, 0.978], [0.075, 0.988], [0.164, 0.995], [0.254, 0.999], [0.32, 1], [0.388, 0.988], [0.433, 0.969], [0.478, 0.948], [0.522, 0.92], [0.567, 0.887], [0.612, 0.849], [0.657, 0.803], [0.7, 0.748], [0.746, 0.682], [0.79, 0.606], [0.836, 0.517], [0.88, 0.42], [0.925, 0.300], [0.965, 0.170], [1, 0.035]];      // surat siluetidan o'lchangan: [balandlik, radius] ulushi
function* gumbaz(Y) {
  const { x, z, qov, H, R, rb, tag, uch } = O.G, N = 64, m = 6, nt = SILUET.length - 1, V = [0]; for (let i = 1; i <= nt; i++) V.push(V[i - 1] + hypot((SILUET[i][0] - SILUET[i - 1][0]) * H, (SILUET[i][1] - SILUET[i - 1][1]) * R));
  for (let b = 0; b < 8; b++) { yield; Y.bilan({ kech: 1.15, tur: 2, ich: () => [0.34, 0], rang: u => { const f = ((u / 0.775) % 1 + 1) % 1, k = 0.34 + 0.72 * Math.sqrt(max(0, 1 - (2 * f - 1) ** 2)) ; return [k, k, k]; } }, () => {      // sakkiz bo'lakda: bo'lak chegarasi qovurg'alar orasidagi ariqda
    Y.tur('gumbaz', nt + 2, N * m / 8, (i, jj) => { const j = jj + b * N * m / 8, f = (j % m) / m, d = 0.33 * (1 - Math.sqrt(max(0, 1 - (2 * f - 1) ** 2))), a = 2 * PI * j / (N * m); let h, r, v; if (i < 2) { h = i ? -0.05 : -0.16; r = i ? SILUET[0][1] * R - d - 0.04 : rb; v = 0; } else { const [p, q] = SILUET[i - 2]; h = p * H; r = max(0.03, q * R - d * min(1, q * 1.2)); v = V[i - 2]; } return [x + r * sin(a), qov + h, z + r * cos(a), j / m * 0.775, v]; });
  }); }
  yield;
  Y.bilan({ kech: 0.5, tur: 2 }, () => { Y.aylana('baraban', x, z, [[tag, rb], [tag + 4.5, rb], [tag + 9, rb], [qov - 0.08, rb]], { n: 64, v0: tag, VV: [0, 4.5, 8.98, 8.98] }); });
  Y.bilan({ kech: 0.4, tur: 2, rang: [0.92, 0.94, 0.95] }, () => Y.aylana('gisht', x, z, [[O.G.tom - 0.1, rb + 0.22], [tag - 0.15, rb + 0.22], [tag, rb]], { n: 48 }));
  Y.bilan({ rang: 'qora', kech: 0.3 }, () => { for (let i = 0; i < 4; i++) { const a = PI / 8 + i * PI / 2, y = new Yuz(Y, x + (rb + 0.02) * sin(a), z + (rb + 0.02) * cos(a), a); y.tort('tekis', -0.42, tag + 6.1, 0.42, tag + 7.2, 0.0); y.ramka('gisht', -0.55, tag + 5.97, 0.55, tag + 7.33, 0.13, 0.05, -0.1); } });
  Y.bilan({ rang: 'tilla', kech: 1.1, tur: 2 }, () => { const y = qov + H - 0.08; Y.aylana('tekis', x, z, [[0, 0.16], [0.06, 0.17], [0.10, 0.10], [0.17, 0.20], [0.27, 0.31], [0.36, 0.29], [0.48, 0.13], [0.55, 0.07], [0.60, 0.12], [0.65, 0.07], [0.72, 0.045], [1, 0.012]].map(q => [y + q[0] * uch, q[1] * 1.05]), { n: 14 }); });
}
function* tana(Y) {
  const { x, z, sakkiz: a, tom } = O.G, yon = a * Math.tan(PI / 8), H = O.H;
  Y.bilan({ kech: 0.05 }, () => {
    for (let i = 0; i < 8; i++) new Yuz(Y, x + a * sin(i * PI / 4), z + a * cos(i * PI / 4), i * PI / 4).tort('gisht', -yon, 0, yon, tom); Y.doira('gisht', x, z, tom, a * 1.04, 8);
    Y.quti('gisht', H.x0 - 1.1, 0, -29.6, -7.5, 7.2, -11); Y.quti('gisht', 6.7, 0, -33.9, H.x1 + 0.9, 8.6, -17);                                     // yon galereyalar
    Y.quti('gisht', H.x0 - 1.1, 0, -11, O.Q.x - O.Q.w, FB - 0.12, H.z, { yuz: 'bct' }); Y.quti('gisht', O.Q.x + O.Q.w, 0, -11, H.x1 + 0.9, FB - 0.12, H.z, { yuz: 'bot' });      // naqshli devor orqasi
    Y.quti('gisht', O.Q.x + O.Q.w, FB - 0.2, -17, H.x1 - 0.6, 14.6, -9.2); for (const X of [11.5]) Y.bilan({ rang: 'qora' }, () => new Yuz(Y, X, -9.2).tort('tekis', -0.45, 12.4, 0.45, 13.5, 0.02));      // o'ngdagi baland galereya devori
    Y.quti('gisht', -8.6, FB - 0.2, -13.5, -4.2, 12.0, -10); Y.quti('gisht', -23.3, 0, -6.3, -14.9, 4.3, 1.4);
    Y.bilan({ rang: 'tunuka' }, () => { Y.quti('tekis', -23.6, 4.3, -6.6, -14.7, 4.42, 1.7); Y.aylana('tekis', -19.1, -2.45, [[4.42, 2.9], [4.95, 2.6], [5.4, 1.9], [5.7, 1.0], [5.82, 0.02]], { n: 20 }); });
  });
  Y.bilan({ rang: 'marmar', kech: 0.5 }, () => { Y.quti('tekis', O.Q.x - O.Q.w - 0.06, 13.5 * KV, O.Q.z - 0.4, O.Q.x + O.Q.w + 0.06, 13.5 * KV + 0.1, O.Q.z + 0.07); });
}
function* minoralar(Y, i) {
  const M = O.M, [x, z] = i ? [M.xr, M.zr] : [M.xl, M.zl], r = M.r; Y.bilan({ kech: 0.52, tur: 1 }, () => {
    Y.aylana('minora', x, z, [[0, r + 0.03], [M.boyin / 2, r + 0.01], [M.boyin, r]], { n: 32, v0: 0 }); Y.aylana('boyin', x, z, [[M.boyin, r], [M.kosa, r]], { n: 32, v0: M.boyin, VV: [0, 5.24] });
    Y.bilan({ rang: QAVAT }, () => muqarnas(Y, x, z, M.kosa, M.H - 0.42, r, M.rk - 0.04, { qator: 4, N: 20, mat: 'muqarnas', chek: 0.10, egri: 0.8 }));
    Y.bilan({ rang: [1.12, 1.08, 0.98] }, () => { Y.aylana('gisht', x, z, [[M.H - 0.42, M.rk - 0.12], [M.H - 0.42, M.rk], [M.H, M.rk]], { n: 32 }); Y.doira('gisht', x, z, M.H, M.rk, 32); });
  });
}

// ---------- past devorlar, poydevorlar ----------
function* pastlar(Y, bal) {
  const H = O.H, P = O.P, dev = (x0, z0, x1, z1, h) => { const b = bal((x0 + x1) / 2, (z0 + z1) / 2); Y.quti('gisht', x0, b - 0.7, z0, x1, b + h, z1, { yuz: 'fboct' }); };
  Y.bilan({ kech: 0.07 }, () => {
    for (const [a, b] of [[H.x0 - 1.1, P.x - 7.0], [P.x + 7.0, H.x1 + 0.9]]) { dev(a, 28.5, b, 29.4, 1.55); Y.bilan({ rang: [1.1, 1.06, 1] }, () => dev(a, 28.42, b, 29.48, 1.68)); }
    dev(H.x0 - 1.1, 1.4, H.x0, 28.5, 0.95); dev(H.x1, 0.7, H.x1 + 0.9, 28.5, 0.95); for (const x of [-14.6, 21.2]) { Y.aylana('gisht', x, 29.1, [[-0.6, 1.3], [1.75, 1.3]], { n: 20 }); Y.doira('gisht', x, 29.1, 1.75, 1.3, 20); }
    for (const [a, b, c, d, h] of XAROBA) dev(a, b, c, d, h);
  });
}
// ---------- to'shama, supa, parapet, gulzor ----------
function* maydon(Y, bal) {
  const { x, w, zf, zb } = O.P, H = O.H, nur = (X, y, Z) => 0.30 * Math.exp(-hypot(max(0, abs(X - x) - 5), max(0, Z - zf)) / 7) + (Z < 12 && Z > -6.5 ? 0.34 * Math.exp(-max(0, Z + 5) / 6) : 0);
  const pol = (mat, z0, z1, a, b, nz, nx, d) => Y.tur(mat, nz, nx, (i, j) => { const Z = z1 + (z0 - z1) * i / nz, A = a(Z), X = A + (b(Z) - A) * j / nx; return [X, bal(X, Z) + d, Z, X, -Z]; });
  Y.bilan({ kech: nur, rang: 'toshma', ich: () => 0 }, () => {
    pol('tosh', 29.4, 66, chap, () => 27, 13, 22, 0.12); pol('tosh', -6.3, 28.6, () => H.x0, () => H.x1, 8, 8, 0.12);
    Y.bilan({ rang: 'marmar' }, () => { Y.yotiq('tosh', x - 2.72, zb - 0.2, x + 2.72, zf, 0.18); Y.quti('tosh', x - 7, -0.4, zf, x + 7, 0.18, zf + 5, { yuz: 'fcot' }); });
    Y.bilan({ rang: [1.02, 0.86, 0.72] }, () => { for (const s of [-1, 1]) pol('gisht', zf + 5, 65.5, () => x + s * 4.6 - 0.25, () => x + s * 4.6 + 0.25, 8, 1, 0.14); });
  });
  yield; for (const [X, Z, a, b] of O.GULZOR) { const h = bal(X, Z); Y.bilan({ rang: 'maysa', ich: () => 0 }, () => Y.yotiq('tekis', X - a, Z - b, X + a, Z + b, h + 0.16)); Y.bilan({ rang: [1.05, 0.98, 0.9] }, () => { const e = 0.22; for (const q of [[X - a - e, Z - b - e, X + a + e, Z - b], [X - a - e, Z + b, X + a + e, Z + b + e], [X - a - e, Z - b, X - a, Z + b], [X + a, Z - b, X + a + e, Z + b]]) Y.quti('gisht', q[0], h - 0.3, q[1], q[2], h + 0.22, q[3]); }); }
  for (const [p, q] of PARAPET) { const L = hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[0] - p[0], q[1] - p[1]) - PI / 2, n = Math.ceil(L / 4), y = new Yuz(Y, p[0], p[1], a), o = new Yuz(Y, q[0], q[1], a + PI); Y.bilan({ rang: 'marmar', kech: 0.05 }, () => { for (let i = 0; i < n; i++) { const s0 = L * i / n, s1 = L * (i + 1) / n, m = (s0 + s1) / 2, h = bal(p[0] + (q[0] - p[0]) * m / L, p[1] + (q[1] - p[1]) * m / L);
    y.tort('tekis', s0, h - 0.5, s1, h + 0.62, 0.2); o.tort('tekis', L - s1, h - 0.5, L - s0, h + 0.62, 0.2); y.tasma('tekis', [[s0, h + 0.62], [s1, h + 0.62]], [[s0, h + 0.72], [s1, h + 0.72]], [0.27, 0.27]); o.tasma('tekis', [[L - s1, h + 0.62], [L - s0, h + 0.62]], [[L - s1, h + 0.72], [L - s0, h + 0.72]], [0.27, 0.27]);
    const b = Y.qop('tekis'), k = [[s0, 0.27], [s1, 0.27], [s1, -0.27], [s0, -0.27]].map(([s, d]) => { const v = y.joy(s, h + 0.72, d); return Y.nuqta(b, v[0], v[1], v[2], 0, 1, 0, s, d); }); b.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); } }); }
}
// ---------- archa: ichida to'q tana, ustida tashqariga qaragan mayda tutamlar ----------
function* archa(Y, i, bal) {
  const [x, z, H, R] = O.ARCHA[i], sarv = H > 7, n = sarv ? 1300 : 900, y0 = bal(x, z), b = Y.qop('tekis'); let u = 101 + i * 77; const r = () => (u = u * 16807 % 2147483647) / 2147483647, og = [0.25 * (r() - 0.5), 0.25 * (r() - 0.5)];
  const pr = t => (sarv ? min(1, 0.55 + 2.2 * t) * (1 - t ** 2.4) ** 0.8 : t < 0.12 ? 0.75 + 2 * t : (1 - (t - 0.12) / 0.88) ** 0.85), past = sarv ? 0.5 : 0.35;
  Y.bilan({ rang: 'tana' }, () => Y.aylana('tekis', x, z, [[y0 - 0.2, 0.14], [y0 + H * 0.4, 0.08]], { n: 6 }));
  Y.bilan({ rang: sarv ? [0.055, 0.08, 0.035] : [0.06, 0.09, 0.04], ich: () => 0 }, () => Y.aylana('tekis', x, z, [0.02, 0.15, 0.4, 0.7, 0.97].map(t => [y0 + past + (H - past) * t, R * (sarv ? 0.72 : 0.62) * pr(t) + 0.02]), { n: 8 }));
  for (let q = 0; q < n; q++) {
    if (q % 300 === 299) yield;
    const t = 1 - Math.sqrt(1 - r() * 0.995), a = 2 * PI * r(), nov = sarv ? 0.86 + 0.22 * r() : (0.72 + 0.36 * r()) * (0.88 + 0.16 * cos(t * H * 7 + 2 * a)), q0 = R * pr(t) * nov, h = y0 + past + (H - past) * t, S = sin(a), C = cos(a), l = (sarv ? 0.34 : 0.29) * (0.7 + 0.6 * r()) * (1 - 0.4 * t), e = l * 0.17, up = sarv ? 0.9 : 0.35 + 0.8 * t, kk = 0.65 + 0.75 * r() * (0.5 + 0.5 * nov), T = sarv ? RANG.sarv : RANG.archa;
    const X = x + og[0] * t + (q0 - l * 0.6) * S, Z = z + og[1] * t + (q0 - l * 0.6) * C, N = [S * 0.80, 0.55, C * 0.80];
    Y.bilan({ rang: [T[0] * kk, T[1] * kk, T[2] * kk], ich: () => [0.1, 0.2] }, () => { for (let w = -1; w <= 1; w++) { const g = a + w * 0.75 + 0.5 * (r() - 0.5), s2 = sin(g), c2 = cos(g), L = l * (0.85 + 0.4 * r()), y2 = up * (0.7 + 0.6 * r()), p = [[X - c2 * e, h - 0.03, Z + s2 * e], [X + c2 * e, h + 0.03, Z - s2 * e], [X + s2 * L, h + L * y2, Z + c2 * L]].map(v => Y.nuqta(b, v[0], v[1], v[2], N[0], N[1], N[2], r(), r())); b.i.push(p[0], p[1], p[2]); } });
  }
}

// ---------- yig'ish ----------
async function rasmlar() {
  const T = {}, nomlar = Object.keys(RASM); let iz = ''; try { iz = (await (await fetch(new URL('../../registon/rasm/royxat.json', import.meta.url), { cache: 'no-cache' })).json()).gisht.iz; } catch { /* izsiz ham ochiladi */ }
  await Promise.all(nomlar.map(async n => {
    const manzil = n === 'gisht' ? new URL('../../registon/rasm/gisht.webp' + (iz && '?v=' + iz), import.meta.url) : new URL(`./rasm/${n}.webp`, import.meta.url); let r; for (let i = 0; i < 3; i++) { try { r = await fetch(manzil); if (r.ok) break; } catch (x) { if (i === 2) throw x; } await new Promise(h => setTimeout(h, 300 * (i + 1))); } if (!r || !r.ok) throw new Error(`Go'ri Amir rasmi olinmadi: ${n}`);
    const b = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b), [e, h, , , lav] = RASM[n];
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = lav ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.repeat.set(1 / e, 1 / h); t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.name = 'guramir-' + n; t.onUpdate = () => { t.onUpdate = null; b.close(); }; t.needsUpdate = true; T[n] = t;
  })); return T;
}
export async function guramirQur({ xom, ulash, havo, nafas, heightAt }) {
  const F = xom.F.guramir, led = { u: { value: 0 } }, T = await rasmlar(), M = {}, guruh = new THREE.Group(), son = { uchburchak: 0, chaqiriq: 0, qadam: {} }; guruh.name = 'joy-guramir';
  for (const n in RASM) { const [, , rough, yal] = RASM[n], m = new THREE.MeshStandardMaterial({ map: T[n], roughness: rough, metalness: 0, vertexColors: true }); const q = SOZ[n] || (n === 'tekis' || n === 'tosh' ? [1, 1, 1] : SOZ.naqsh); m.color.setRGB(q[0] * 1.5, q[1] * 1.5, q[2] * 1.5, THREE.LinearSRGBColorSpace); m.name = 'guramir-' + n; ulash(m, 'joy-guramir', patch(led, yal, havo)); M[n] = m; }
  const Y = new G({ olcham: n => { if (!RASM[n]) throw new Error('guramir: naqsh yo\'q: ' + n); return [RASM[n][0], RASM[n][1]]; } }); Y.joy(F, ASOS); Y.bor = () => 'gisht';
  const bal = (x, z) => { const m = F.toMap(x, z); return heightAt(m[0], m[1]) - ASOS; };      // yer bino asosidan qancha baland
  for (const [n, f] of [['darvozaxona', () => darvozaxona(Y)], ['hovli', () => hovli(Y)], ['tana', () => tana(Y)], ['gumbaz', () => gumbaz(Y)], ['minora', () => minoralar(Y, 0)], ['minora2', () => minoralar(Y, 1)], ['pastlar', () => pastlar(Y, bal)], ['maydon', () => maydon(Y, bal)], ...O.ARCHA.map((_, i) => ['archa' + i, () => archa(Y, i, bal)])]) { const G_ = f(); for (;;) { await nafas(); const t = performance.now(), v = G_.next(); son.qadam[n] = max(son.qadam[n] || 0, +(performance.now() - t).toFixed(1)); if (v.done) break; } }
  for (const [mat, b] of Y.B) {
    if (!b.i.length) continue; await nafas(); const g = new THREE.BufferGeometry(), k = b.k, n = new Int8Array(k * 3), c = new Uint8Array(k * 3), ich = new Uint8Array(k * 4), B = q => max(0, min(255, Math.round(q * 255))); for (let i = 0; i < k * 3; i++) n[i] = Math.round(max(-1, min(1, b.n[i])) * 127);
    for (let i = 0; i < k; i++) { if (i % 6000 === 5999) await nafas(); const q = i * 5; c[i * 3] = B(b.q[q] / 1.5); c[i * 3 + 1] = B(b.q[q + 1] / 1.5); c[i * 3 + 2] = B(b.q[q + 2] / 1.5); ich[i * 4] = B(b.c[i * 2]); ich[i * 4 + 1] = B(b.c[i * 2 + 1]); ich[i * 4 + 2] = b.q[q + 3]; ich[i * 4 + 3] = B(b.q[q + 4] / 1.2); }
    await nafas(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.u), 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('ich', new THREE.BufferAttribute(ich, 4, false)); g.setIndex(new THREE.BufferAttribute(k > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const o = new THREE.Mesh(g, M[mat]); o.name = 'joy-guramir-' + mat; o.receiveShadow = true; o.castShadow = mat !== 'tosh'; o.matrixAutoUpdate = false; guruh.add(o); son.uchburchak += b.i.length / 3; son.chaqiriq++; son['u_' + mat] = b.i.length / 3;
  }
  Y.B.clear(); return { guruh, led, son };
}
