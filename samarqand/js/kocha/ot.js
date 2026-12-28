// Ko'cha: yer ustidagi mayda hayot. Yaqinda haqiqiy o't tuplari (har tuki alohida, eni 2-3 mm, uzunligi 2-7 sm), bordyur va ariqda quruq barg.
// Uzoqda o't faqat yer rangi bo'lib qoladi (naqsh.js, MAYSA). Hammasi kod bilan, joyi tasodifiy.
import * as THREE from 'three';
import { sirtMat, tasodif, SHOVQIN_GLSL } from './yadro.js';

const NM = new THREE.Matrix4(), NQ = new THREE.Quaternion(), NE = new THREE.Euler(), NV = new THREE.Vector3(), NS = new THREE.Vector3();

// Bitta tup: son ta tuk, har biri qat bo'g'inli. aO = (yoni -1..1, balandlik ulushi 0..1, yarim eni m), aR = tasodif
function tupYasa(urug, son = 11, qat = 2, yog = 1) {
  const r = tasodif(urug * 97 + 5), p = [], n = [], o = [], q = [], idx = [];
  for (let k = 0; k < son; k++) {
    const f = r() * 6.283, d = Math.sqrt(r()) * 0.034, x0 = Math.cos(f) * d, z0 = Math.sin(f) * d, g = f + (r() - 0.5) * 1.6, eg = 0.25 + r() * 0.85, H = 0.55 + r() * 0.45, en = (0.0010 + r() * 0.0009) * yog, a = r(), sx = -Math.sin(g), sz = Math.cos(g), bosh = p.length / 3;
    for (let i = 0; i <= qat; i++) { const t = i / qat, og = eg * t * t * H, yx = x0 + Math.cos(g) * og * 0.9, yz = z0 + Math.sin(g) * og * 0.9, yy = H * t * (1 - 0.28 * eg * t);
      for (const s of i < qat ? [-1, 1] : [0]) { p.push(yx, yy, yz); n.push(sx, 0, sz); o.push(s, t, en * (1 - 0.45 * t)); q.push(a, r()); } }
    for (let i = 0; i < qat - 1; i++) { const b = bosh + i * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); } idx.push(bosh + qat * 2 - 2, bosh + qat * 2 - 1, bosh + qat * 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(idx);
  return g;
}

// Barg: egilgan to'r (J x K katak), shakli shaderda qirqiladi
function bargYasa(J, K) {
  const p = [], n = [], u = [], idx = []; for (let j = 0; j <= J; j++) for (let i = 0; i <= K; i++) { const x = i / K - 0.5, y = j / J - 0.5; p.push(x * 0.9, 0.16 * (x * x * 3.2 + y * y * 1.1) + 0.03 * Math.sin(y * 7.6 + 3.8), y * 1.35); n.push(-x * 0.9, 1, -y * 0.35); u.push(i / K, j / J); }
  for (let j = 0; j < J; j++) for (let i = 0; i < K; i++) { const w = K + 1, a = j * w + i; idx.push(a, a + w, a + w + 1, a, a + w + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); return g;
}
const BARG_SHAKL = 'float bargShakl(vec2 u) { float y = u.y, x = abs(u.x - 0.5) * 2.0, w = 0.92 * sin(3.14159 * pow(y, 0.78)) * (1.0 - 0.10 * abs(fract(y * 9.0) - 0.5)); w = y < 0.10 ? 0.07 : max(w, 0.05); return w - x; }';

export class Ot {
  constructor(uPiksel, uTexel) {
    this.guruh = new THREE.Group(); this.guruh.name = "o't"; this.kataklar = []; this.uPiksel = uPiksel; this.uTexel = uTexel;
    const eni = 'vec4 mq = modelMatrix * instanceMatrix * vec4(position, 1.0); float hy = length(instanceMatrix[0].xyz), kerak = KERAK, en = max(aO.z, kerak); vQop = clamp(aO.z / en, 0.0, 1.0); transformed += normal * aO.x * en / hy;';
    this.otM = sirtMat({ kalit: 'ot', arzon: true, roughness: 0.8, side: THREE.DoubleSide, uniforms: { uPiksel }, vbosh: 'attribute vec3 aO; attribute vec2 aR; attribute vec3 aRang; varying vec3 vRg; varying vec2 vO2; varying float vQop; uniform float uPiksel, uVaqt;',
      vkod: eni.replace('KERAK', 'distance(mq.xyz, cameraPosition) * uPiksel * 0.40') + ' transformed.xz += aO.y * aO.y * 0.13 * vec2(sin(uVaqt * 2.1 + mq.x * 0.9 + mq.z * 0.7), cos(uVaqt * 1.7 + mq.z * 1.1)); vO2 = vec2(aO.y, aR.x); vRg = aRang;',
      bosh: 'varying vec3 vRg; varying vec2 vO2; varying float vQop;', kod: `vec3 n0 = S.N; float h = vO2.x; S.N = normalize(n0 * 0.45 + vec3(0.0, 1.0, 0.0)); S.rang = vRg * (0.62 + 0.70 * vO2.y) * mix(0.50, 1.18, h); S.gadir = 0.72; S.ao = mix(0.45, 1.0, h); bQop = vQop;` });
    this.otM.alphaToCoverage = true;
    this.otS = new THREE.ShaderMaterial({ uniforms: { uTexel }, side: THREE.DoubleSide, colorWrite: false, vertexShader: `attribute vec3 aO; varying float vQop; uniform float uTexel; void main() { vec3 transformed = position; ${eni.replace('KERAK', 'uTexel * 0.6')} gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(transformed, 1.0); }`,
      fragmentShader: `varying float vQop; ${SHOVQIN_GLSL} void main() { if (xesh(gl_FragCoord.xy + 0.5) > vQop * 1.1) discard; gl_FragColor = vec4(1.0); }` });
    this.bargM = sirtMat({ kalit: 'barg', arzon: true, roughness: 0.75, side: THREE.DoubleSide, vbosh: 'attribute vec2 aO; attribute vec3 aRang; varying vec2 vU; varying vec3 vRg;', vkod: 'vU = aO; vRg = aRang;', bosh: `varying vec2 vU; varying vec3 vRg; ${BARG_SHAKL} ${SHOVQIN_GLSL}`,
      kod: `float d = bargShakl(vU); if (d < 0.0) discard; float t = smoothstep(0.05, 0.0, abs(vU.x - 0.5)), yo = smoothstep(0.35, 0.5, abs(fract((vU.y - abs(vU.x - 0.5) * 0.7) * 7.0) - 0.5)); S.rang = vRg * (0.80 + 0.35 * qiymat(vU * 9.0 + vRg.xy * 90.0)) * (1.0 - 0.18 * yo) * (1.0 + 0.35 * t); S.rang *= mix(0.72, 1.0, smoothstep(0.0, 0.25, d)); S.gadir = 0.70; S.ao = 0.85;` });
    this.bargS = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: 'attribute vec2 aO; varying vec2 vU; void main() { vU = aO; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vU; ${BARG_SHAKL} void main() { if (bargShakl(vU) < 0.0) discard; gl_FragColor = vec4(1.0); }` });
  }

  // Nusxalar 6 x 6 m kataklarga bo'linadi: yaqin katak to'liq, uzoqroqdagisi sodda shakl bilan va siyrakroq chiziladi, chek[1] dan nariroqdagisi chizilmaydi
  async _kataklar(a, yaqin, uzoq, m, sm, nom, chek, r, nafas) {
    const G = new Map(); for (const d of a) { const n = Math.floor(d.x / 6) + '|' + Math.floor(d.y / 6); if (!G.has(n)) G.set(n, []); G.get(n).push(d); }
    for (const q of G.values()) { if (nafas) await nafas();
      for (let i = q.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [q[i], q[j]] = [q[j], q[i]]; }
      const N = q.length, I = new THREE.InstancedBufferAttribute(new Float32Array(N * 16), 16), c = new Float32Array(N * 3); let x = 0, y = 0, h = 0;
      q.forEach((d, i) => { NE.set(d.qx || 0, d.bur, d.qz || 0, 'YXZ'); NM.compose(NV.set(d.x, d.h, -d.y), NQ.setFromEuler(NE), NS.set(d.m, d.my || d.m, d.m)).toArray(I.array, i * 16); c.set(d.rang, i * 3); x += d.x / N; y += d.y / N; h += d.h / N; });
      const R = new THREE.InstancedBufferAttribute(c, 3), shar = new THREE.Sphere(new THREE.Vector3(x, h, -y), 5.2), yasa = g => { const b = new THREE.BufferGeometry(); for (const k in g.attributes) b.setAttribute(k, g.attributes[k]); b.setIndex(g.index); b.setAttribute('aRang', R); const o = new THREE.InstancedMesh(b, m, 1); o.instanceMatrix = I; o.count = N; o.boundingSphere = shar; o.name = nom; o.userData.soyaMat = sm; o.visible = false; this.guruh.add(o); return o; };
      this.kataklar.push({ x, y, N, Y: yasa(yaqin[this.kataklar.length % yaqin.length]), U: yasa(uzoq), chek });
    }
  }
  // osish 0..1: parda ochilgandan keyin qurilgan o't birdan emas, ikki-uch soniyada qalinlashib chiqadi (oyin.js, qolgani)
  yangila(c) {
    const os = this.osish ?? 1; for (const k of this.kataklar) { const D = Math.hypot(k.x - c.x, k.y + c.z) - 3, [a, b] = k.chek; k.Y.count = Math.max(1, Math.ceil(k.N * os)); k.Y.visible = D < a; k.U.visible = D >= a && D < b; if (k.U.visible) k.U.count = Math.max(1, Math.ceil(k.N * Math.min(1, 1.15 * Math.pow(1 - (D - a) / (b - a), 1.3) + 0.03) * os)); }
  }
  // yaqin soya xaritasi uchun: kameradan 26 m ichidagi kataklar (xarita 9 m da ko'chadi: yangi soya 17 m dan narida, ko'zga tashlanmaydigan joyda qo'shiladi)
  soyaRoyxat(c, uzoq = 26) { const a = []; if (!this.guruh.visible) return a; for (const k of this.kataklar) if (Math.hypot(k.x - c.x, k.y + c.z) - 3 < uzoq) { k.U.count = k.N; k.U.visible = true; a.push(k.U); } return a; }

  // joylar: [{x, y, h, k}] (k: 0 sariq .. 1 yashil, bal: balandligi m)
  async otQoy(joylar, urug = 3, nafas = null) {
    const r = tasodif(urug), a = joylar.map(d => { const y = d.k > r() ? 1 : 0, a = r(), rang = y ? [0.082 + 0.075 * a, 0.108 + 0.062 * a, 0.036 + 0.026 * a] : [0.250 + 0.150 * a, 0.200 + 0.128 * a, 0.108 + 0.075 * a], b = d.bal * (0.65 + 0.7 * r()); return { x: d.x, y: d.y, h: d.h - 0.004, bur: r() * 6.283, m: Math.max(b, 0.75 * b + 0.012), my: b, rang }; });
    if (nafas) await nafas(); await this._kataklar(a, [1, 2, 3, 4].map(k => tupYasa(k, 11, 2)), tupYasa(5, 6, 2, 1.5), this.otM, this.otS, "o't", [7, 46], r, nafas);
  }

  // joylar: [{x, y, h, qalin}]
  async bargQoy(joylar, urug = 9, nafas = null) {
    const r = tasodif(urug), RG = [[0.300, 0.165, 0.062], [0.345, 0.225, 0.092], [0.205, 0.112, 0.050], [0.400, 0.290, 0.105], [0.150, 0.088, 0.046], [0.270, 0.190, 0.105]];
    await this._kataklar(joylar.map(d => { const c = RG[r() * RG.length | 0], k = 0.75 + 0.5 * r(); return { x: d.x, y: d.y, h: d.h + 0.002 + r() * 0.010, bur: r() * 6.283, qx: (r() - 0.5) * 0.7, qz: (r() - 0.5) * 0.7, m: 0.034 + 0.038 * r(), rang: c.map(v => v * k) }; }), [bargYasa(4, 2)], bargYasa(1, 1), this.bargM, this.bargS, 'barg', [13, 44], r, nafas);
  }
}
