// Ko'cha: bitta kadrning bosqichlari.
//   1. qattiq narsalarning chuqurligi va normali; 2. shundan burchak qorayishi (GTAO) va uni tekislash; 3. asosiy chizish (HDR, MSAA);
//   4. yorug' joyning yoyilishi (bloom); 5. rang (AgX), keyin o'tkirlik, chet qorayishi, mayda dona.
import * as THREE from 'three';
import { U, OQ, Ekran } from './yadro.js';

const NORMAL = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });

export const SOZ = { ao: true, aoRadius: 2.2, aoKuch: 1.25, bloom: 0.032, otkir: 0.32, vinyetka: 0.12, dona: 0.010, kontrast: 1.32, toyinganlik: 1.30, isitish: [1.0, 1.0, 1.0], soyaRang: [1.0, 1.0, 1.0], egri: 1, namuna: 8 };

export class Tasvir {
  constructor(renderer, w, h) { this.r = renderer; this.w = 0; this.px = new THREE.Vector2(); this.sahna = new THREE.Scene(); this.sahna.matrixWorldAutoUpdate = false; this.qattiq = []; this.olcham(w, h); }

  olcham(w, h) {
    if (this.w === w && this.h === h) return;
    this.w = w; this.h = h;
    for (const t of this.hammasi || []) t.dispose();
    const RT = (a, b, o = {}) => new THREE.WebGLRenderTarget(a, b, { type: THREE.UnsignedByteType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
    const ch = new THREE.DepthTexture(w, h, THREE.FloatType); ch.minFilter = ch.magFilter = THREE.NearestFilter;
    this.old = RT(w, h, { depthBuffer: true, depthTexture: ch, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.ao1 = RT(w, h, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.ao2 = RT(w, h, { format: THREE.RedFormat });
    this.hdr = RT(w, h, { type: THREE.HalfFloatType, depthBuffer: true, samples: SOZ.namuna });
    this.ldr = RT(w, h);
    this.b = []; for (let i = 0, a = w, c = h; i < 7; i++) { a = Math.max(2, a >> 1); c = Math.max(2, c >> 1); this.b.push(RT(a, c, { type: THREE.HalfFloatType })); }
    this.b2 = this.b.map(t => RT(t.width, t.height, { type: THREE.HalfFloatType }));
    this.hammasi = [this.old, this.ao1, this.ao2, this.hdr, this.ldr, ...this.b, ...this.b2];
    U.uEkran.value.set(w, h);

    this.px.set(1 / w, 1 / h); if (!this.pAO) this._qur(); const q = this;
    q.pAO.u.tCh.value = q.pTekis.u.tCh.value = ch; q.pAO.u.tN.value = q.old.texture; q.pTekis.u.tA.value = q.ao1.texture; q.pRang.u.tA.value = q.hdr.texture; q.pRang.u.tB.value = q.b2[0].texture; q.pOxir.u.tA.value = q.ldr.texture;
  }

  // ekran bosqichlari: bir marta quriladi, o'lcham o'zgarganda faqat rasmlari almashadi
  _qur() {
    const px = this.px;
    this.pAO = new Ekran(`
      uniform sampler2D tCh, tN; uniform vec2 uPx, uTan; uniform vec3 uNF; uniform float uKuch;                       // uNF: yaqin, uzoq, radius
      float uz(float d) { return uNF.x * uNF.y / (uNF.y - (uNF.y - uNF.x) * d); }
      vec3 joy(vec2 uv) { float z = uz(textureLod(tCh, uv, 0.0).r); return vec3((uv * 2.0 - 1.0) * uTan * z, -z); }
      void main() {
        float d0 = textureLod(tCh, vUv, 0.0).r; if (d0 >= 0.99999) { C = vec4(1.0); return; }
        vec3 P = joy(vUv), N = normalize(textureLod(tN, vUv, 0.0).xyz * 2.0 - 1.0), V = normalize(-P); P += N * 0.0008 * -P.z;
        ivec2 ip = ivec2(gl_FragCoord.xy) & 3; const float B[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
        float n1 = B[ip.y * 4 + ip.x] / 16.0, n2 = B[((ip.x + 1) & 3) * 4 + ((ip.y + 2) & 3)] / 16.0;
        float R = uNF.z, rUv = min(R / (-P.z * 2.0 * uTan.y), 0.28), jami = 0.0;
        for (int s = 0; s < 3; s++) {
          float f = (float(s) + n1) * 1.04719755; vec2 om = vec2(cos(f), sin(f)); vec3 D = vec3(om, 0.0), oD = D - dot(D, V) * V, ax = normalize(cross(D, V));
          vec3 pN = N - ax * dot(N, ax); float lN = length(pN) + 1e-5, cN = clamp(dot(pN, V) / lN, 0.0, 1.0), n = sign(dot(oD, pN)) * acos(cN), v = 0.0;
          for (int t = 0; t < 2; t++) {
            float sg = t == 0 ? -1.0 : 1.0, past = cos(n + sg * 1.5707963), h = past;
            for (int j = 0; j < 6; j++) {
              float q = (float(j) + n2 + 0.15) / 6.0; q = q * q; vec2 uv = vUv + sg * om * vec2(uTan.y / uTan.x, 1.0) * max(q * rUv, (float(j) + 1.0) * 1.3 * uPx.y);
              if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
              vec3 E = joy(uv) - P; float L = length(E), c = dot(E / L, V); h = max(h, mix(past, c, clamp(1.0 - (L / R) * (L / R), 0.0, 1.0)));
            }
            float a = n + clamp(sg * acos(clamp(h, -1.0, 1.0)) - n, -1.5707963, 1.5707963);
            v += (cN + 2.0 * a * sin(n) - cos(2.0 * a - n)) * 0.25;
          }
          jami += lN * v;
        }
        C = vec4(pow(saturate(jami / 3.0), uKuch));
      }`, { tCh: { value: null }, tN: { value: null }, uPx: { value: px }, uTan: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector3() }, uKuch: { value: 1 } });
    this.pTekis = new Ekran(`
      uniform sampler2D tA, tCh; uniform vec2 uPx; uniform vec3 uNF; float uz(float d) { return uNF.x * uNF.y / (uNF.y - (uNF.y - uNF.x) * d); }
      void main() { float z = uz(textureLod(tCh, vUv, 0.0).r), s = 0.0, w = 0.0;
        for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 uv = vUv + (vec2(x, y) + 0.75) * uPx; float k = max(0.0, 1.0 - abs(uz(textureLod(tCh, uv, 0.0).r) - z) / (0.02 * z + 0.02)) + 1e-3; s += textureLod(tA, uv, 0.0).r * k; w += k; }
        C = vec4(s / w); }`, { tA: { value: null }, tCh: { value: null }, uPx: { value: px }, uNF: this.pAO.u.uNF });
    const OCH = 'vec3 och(vec3 c) { c = clamp(c, 0.0, 0.9995); return c / (1.0 - max(max(c.r, c.g), c.b)); }';
    this.pTush = new Ekran(`uniform sampler2D tA; uniform vec2 uPx; uniform float uBosh; ${OCH}
      vec3 o(vec2 d) { vec3 c = textureLod(tA, vUv + d * uPx, 0.0).rgb; if (uBosh > 0.5) { c = min(och(c), vec3(60.0)); } return c; }
      float w(vec3 c) { return uBosh > 0.5 ? 1.0 / (1.0 + max(max(c.r, c.g), c.b)) : 1.0; }
      void main() { vec3 a = o(vec2(-2, 2)), b = o(vec2(0, 2)), c = o(vec2(2, 2)), d = o(vec2(-2, 0)), e = o(vec2(0)), f = o(vec2(2, 0)), g = o(vec2(-2, -2)), h = o(vec2(0, -2)), i = o(vec2(2, -2)), j = o(vec2(-1, 1)), k = o(vec2(1, 1)), l = o(vec2(-1, -1)), m = o(vec2(1, -1));
        vec3 q0 = (j + k + l + m) * 0.25, q1 = (a + b + d + e) * 0.25, q2 = (b + c + e + f) * 0.25, q3 = (d + e + g + h) * 0.25, q4 = (e + f + h + i) * 0.25;
        float w0 = 0.5 * w(q0), w1 = 0.125 * w(q1), w2 = 0.125 * w(q2), w3 = 0.125 * w(q3), w4 = 0.125 * w(q4);
        C = vec4((q0 * w0 + q1 * w1 + q2 * w2 + q3 * w3 + q4 * w4) / (w0 + w1 + w2 + w3 + w4), 1.0); }`, { tA: { value: null }, uPx: { value: new THREE.Vector2() }, uBosh: { value: 0 } });
    this.pChiq = new Ekran(`uniform sampler2D tA, tB; uniform vec2 uPx; uniform float uUl;
      void main() { vec3 s = vec3(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += textureLod(tA, vUv + vec2(x, y) * uPx, 0.0).rgb * float((2 - abs(x)) * (2 - abs(y))); C = vec4(mix(textureLod(tB, vUv, 0.0).rgb, s / 16.0, uUl), 1.0); }`,
      { tA: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uUl: { value: 0.6 } });
    this.pRang = new Ekran(`uniform sampler2D tA, tB; uniform float uBloom, uKon, uToy, uEgri; uniform vec3 uIs, uSoyaR; ${OCH}
      vec3 rrt(vec3 v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
      vec3 cho(vec3 x) { const float a = 1.45, d = 0.977, mx = 14.0, mi = 0.18, mo = 0.24, b = (-pow(mi, a) + pow(mx, a) * mo) / ((pow(mx, a * d) - pow(mi, a * d)) * mo), k = (pow(mx, a * d) * pow(mi, a) - pow(mx, a) * pow(mi, a * d) * mo) / ((pow(mx, a * d) - pow(mi, a * d)) * mo); return pow(x, vec3(a)) / (pow(x, vec3(a * d)) * b + k); }
      vec3 egri(vec3 x) { vec3 a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + 0.4298 * a + 0.1191 * x - 0.00232; }
      void main() {
        vec3 c = mix(och(textureLod(tA, vUv, 0.0).rgb), textureLod(tB, vUv, 0.0).rgb, uBloom) * uIs;
        float y0 = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= mix(uSoyaR, vec3(1.0), smoothstep(0.0, 0.42, y0));      // soya sal ko'kimtir
        if (uEgri > 0.5) {
          c = max(vec3(0.0), y0 + uToy * (c - y0)); c = pow(c / 0.18, vec3(uKon)) * 0.18;
          if (uEgri < 1.5) { c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c; c = rrt(c); c = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c; }
          else { float q = max(max(c.r, c.g), max(c.b, 1e-5)); vec3 n = c / q; float t = cho(vec3(q)).x; n = pow(n, vec3(0.62)); n = mix(n, vec3(1.0), pow(t, 5.0) * 0.55); n = pow(n, vec3(1.0 / 0.62)); c = mix(cho(c), n * t, 0.55); }
          c = clamp(c, 0.0, 1.0); C = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1.0); return;
        }
        c = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104) * c;
        c = clamp((log2(max(c, vec3(1e-7))) + 12.47393) / 16.5, 0.0, 1.0); c = egri(c);
        c = pow(max(c, vec3(0.0)), vec3(uKon)); float y = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = y + uToy * (c - y);
        c = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116) * c;
        C = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`, { tA: { value: null }, tB: { value: null }, uBloom: { value: 0 }, uKon: { value: 1 }, uToy: { value: 1 }, uEgri: { value: 1 }, uSoyaR: { value: new THREE.Vector3(1, 1, 1) }, uIs: { value: new THREE.Vector3(1, 1, 1) } });
    this.pOxir = new Ekran(`uniform sampler2D tA; uniform vec2 uPx; uniform float uOt, uVin, uDona, uVaqt;
      float x(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main() {
        vec3 e = textureLod(tA, vUv, 0.0).rgb, b = textureLod(tA, vUv + vec2(0.0, uPx.y), 0.0).rgb, d = textureLod(tA, vUv - vec2(uPx.x, 0.0), 0.0).rgb, f = textureLod(tA, vUv + vec2(uPx.x, 0.0), 0.0).rgb, h = textureLod(tA, vUv - vec2(0.0, uPx.y), 0.0).rgb;
        vec3 mn = min(e, min(min(b, d), min(f, h))), mx = max(e, max(max(b, d), max(f, h))), a = sqrt(saturate(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)))), w = a * -mix(0.0, 0.2, uOt);
        vec3 c = saturate((b * w + d * w + f * w + h * w + e) / (1.0 + 4.0 * w));
        vec2 q = vUv - 0.5; c *= 1.0 - uVin * smoothstep(0.22, 0.85, length(q * vec2(1.0, 0.72)) * 1.35);
        c += (x(gl_FragCoord.xy + uVaqt) + x(gl_FragCoord.xy + 71.3 + uVaqt) - 1.0) * uDona * (0.35 + 0.65 * (1.0 - dot(c, vec3(0.3333))));
        C = vec4(c, 1.0);
      }`, { tA: { value: null }, uPx: { value: px }, uOt: { value: 0 }, uVin: { value: 0 }, uDona: { value: 0 }, uVaqt: { value: 0 } });
  }

  // oldindan quriladigan bosqichlar: [rasmga chiziladigani, ekranga chiziladigani]
  bosqichlar() { return [[this.pAO, this.pTekis, this.pTush, this.pChiq, this.pRang], [this.pOxir]].map(a => a.map(e => e.mesh)); }

  chiz(scene, camera, vaqt = 0) {
    const r = this.r, S = SOZ, ac = r.autoClear; r.autoClear = false;
    camera.updateMatrixWorld();
    if (S.ao) {
      const s = this.sahna, t = Math.tan(camera.fov * Math.PI / 360); s.children = this.qattiq; s.overrideMaterial = NORMAL;
      r.setRenderTarget(this.old); r.clear(true, true, false); r.render(s, camera); s.children = [];
      const u = this.pAO.u; u.uTan.value.set(t * camera.aspect, t); u.uNF.value.set(camera.near, camera.far, S.aoRadius); u.uKuch.value = S.aoKuch;
      this.pAO.chiz(r, this.ao1); this.pTekis.chiz(r, this.ao2); U.tAO.value = this.ao2.texture;
    } else U.tAO.value = OQ;
    r.setRenderTarget(this.hdr); r.clear(true, true, false); r.render(scene, camera);
    // bloom
    const T = this.pTush.u, B = this.b, Q = this.b2;
    for (let i = 0; i < B.length; i++) { const m = i ? B[i - 1] : this.hdr; T.tA.value = m.texture; T.uPx.value.set(1 / m.width, 1 / m.height); T.uBosh.value = i ? 0 : 1; this.pTush.chiz(r, B[i]); }
    const K = this.pChiq.u; let ost = B[B.length - 1];
    for (let i = B.length - 2; i >= 0; i--) { K.tA.value = ost.texture; K.uPx.value.set(1 / ost.width, 1 / ost.height); K.tB.value = B[i].texture; this.pChiq.chiz(r, Q[i]); ost = Q[i]; }
    const R = this.pRang.u; R.uBloom.value = S.bloom; R.uKon.value = S.kontrast; R.uToy.value = S.toyinganlik; R.uIs.value.fromArray(S.isitish); R.uEgri.value = S.egri; R.uSoyaR.value.fromArray(S.soyaRang); this.pRang.chiz(r, this.ldr);
    const O = this.pOxir.u; O.uOt.value = S.otkir; O.uVin.value = S.vinyetka; O.uDona.value = S.dona; O.uVaqt.value = (vaqt * 61.7) % 97; this.pOxir.chiz(r, null);
    r.autoClear = ac;
  }
}
