// Ko'cha: quyosh soyasi xaritalari. Ko'cha qimirlamaydi, shuning uchun uch turgun xarita (yaqin, o'rta, uzoq) faqat quyosh joyi o'zgarganda yoki
// kamera ancha siljiganda qayta chiziladi (bir kadrda ko'pi bilan bittasi). Har kadrda faqat mashinaning o'z xaritasi chiziladi (2048², 7 m ga: har nuqtasi 3-4 mm).
import * as THREE from 'three';
import { U } from './yadro.js';

const CHUQUR = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });

class Xarita {
  constructor(olcham, solishtir) {
    this.olcham = olcham;
    const d = new THREE.DepthTexture(olcham, olcham, THREE.FloatType);
    d.minFilter = d.magFilter = solishtir ? THREE.LinearFilter : THREE.NearestFilter;
    if (solishtir) d.compareFunction = THREE.LessEqualCompare;
    this.rt = new THREE.WebGLRenderTarget(olcham, olcham, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: d, depthBuffer: true, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.chuqur = d;
  }
}

export class Soyalar {
  constructor(renderer, { yaqin = 4096, orta = 4096, uzoq = 2048, mashina = 2048 } = {}) {
    this.r = renderer;
    this.yXom = new Xarita(2048, false); this.y = new Xarita(yaqin, true); this.o = new Xarita(orta, true); this.u = new Xarita(uzoq, true); this.m = new Xarita(mashina, true);
    U.tSoyaY.value = this.yXom.chuqur; U.tSoyaYc.value = this.y.chuqur; U.tSoyaOc.value = this.o.chuqur; U.tSoyaUc.value = this.u.chuqur; U.tSoyaMc.value = this.m.chuqur;
    this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 100);
    this.sahna = new THREE.Scene(); this.sahna.matrixWorldAutoUpdate = false;
    this.qattiq = []; this.barg = [];                      // barg: o'z soya materiali bor (teshikli, ingichka) narsalar, mesh.userData.soyaMat
    this.manba = () => ({ qattiq: [], barg: [] });         // (kam, nom) => shu xaritaga tushadigan daraxt va o't (masofaga qarab tanlanadi)
    this.TUR = { yaqin: { rt: [this.y, this.yXom], M: U.uSoyaY.value, p: U.uSoyaYp.value, t: U.uSoyaYt, zaxira: 220, sil: 0.025 }, orta: { rt: [this.o], M: U.uSoyaO.value, p: U.uSoyaOp.value, t: U.uSoyaOt, zaxira: 260, sil: 0.05 }, uzoq: { rt: [this.u], M: U.uSoyaU.value, p: U.uSoyaUp.value, t: U.uSoyaUt, zaxira: 400, sil: 0.25 } };
  }

  // Kamerani quyosh tomondan nuqtalar to'plamiga moslash. Natija: M (dunyo -> kesim), p = (1/eni, 1/bo'yi, chuqurlik oralig'i, siljish).
  // olcham berilsa, xarita qadami yer ustida butun songa keltiriladi: xarita ko'chganda soya chekkasi titramaydi
  mosla(nuqtalar, tepadanZaxira, M, p, siljish, olcham = 0) {
    const k = this.kam, q = U.uQuyosh.value, o = new THREE.Vector3(), v = new THREE.Vector3();
    for (const n of nuqtalar) o.add(n); o.multiplyScalar(1 / nuqtalar.length);
    k.position.copy(o).addScaledVector(q, 100); k.up.set(0, 1, 0); if (Math.abs(q.y) > 0.99) k.up.set(0, 0, 1);
    k.lookAt(o); k.updateMatrixWorld(true);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const n of nuqtalar) { v.copy(n).applyMatrix4(k.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
    if (olcham) { const e = k.matrixWorld.elements, a = o.x * e[0] + o.y * e[1] + o.z * e[2], b = o.x * e[4] + o.y * e[5] + o.z * e[6], tx = (x1 - x0) / olcham, ty = (y1 - y0) / olcham, dx = (a + x0) - Math.floor((a + x0) / tx) * tx, dy = (b + y0) - Math.floor((b + y0) / ty) * ty; x0 -= dx; x1 -= dx; y0 -= dy; y1 -= dy; }
    k.left = x0; k.right = x1; k.bottom = y0; k.top = y1; k.near = -z1 - tepadanZaxira; k.far = -z0 + 2; k.updateProjectionMatrix();
    M.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse);
    const oraliq = k.far - k.near; p.set(1 / (x1 - x0), 1 / (y1 - y0), oraliq, siljish / oraliq);
    return Math.max(x1 - x0, y1 - y0);
  }

  _chiz(rt, qattiq, barg, texel = 0.01) {
    const r = this.r, s = this.sahna, eski = r.getRenderTarget(), ac = r.autoClear;
    r.autoClear = false; r.setRenderTarget(rt); r.clear(true, true, false);
    if (qattiq.length) { s.children = qattiq; s.overrideMaterial = CHUQUR; r.render(s, this.kam); }
    if (barg.length) {
      s.children = barg; s.overrideMaterial = null;
      const m = barg.map(o => o.material); barg.forEach(o => { o.material = o.userData.soyaMat; if (o.material.uniforms && o.material.uniforms.uTexel) o.material.uniforms.uTexel.value = texel; }); r.render(s, this.kam); barg.forEach((o, i) => { o.material = m[i]; });
    }
    s.children = []; r.setRenderTarget(eski); r.autoClear = ac;
  }

  // Bitta turgun xarita. nom: 'yaqin' | 'orta' | 'uzoq'; quti: {cx, cy, a, e, yx, yy, past, tepa}: markazi (xaritada), yarim uzunligi va yarim eni, yo'nalishi
  xaritaChiz(nom, { cx, cy, a, e, yx = 1, yy = 0, past = 0, tepa }) {
    const T = this.TUR[nom], n = []; for (const i of [-a, a]) for (const j of [-e, e]) for (const h of [past, tepa]) n.push(new THREE.Vector3(cx + yx * i - yy * j, h, -(cy + yy * i + yx * j)));
    const t = this.mosla(n, T.zaxira, T.M, T.p, T.sil, T.rt[0].olcham) / T.rt[0].olcham, q = this.manba(this.kam, nom); T.t.value = t;
    for (const x of T.rt) this._chiz(x.rt, this.qattiq.concat(q.qattiq), this.barg.concat(q.barg), t * T.rt[0].olcham / x.olcham);
  }

  // Xarita mashina bilan ko'chganda uzoqdagi soya birdan almashmasin: yurayotganda xaritalar chegarasi kameradan o'zgarmas masofada turadi (u yer ko'chishdan oldin ham, keyin ham qoplangan),
  // turganda xaritaning chekkasigacha ochiladi. v: tezlik (m/s), uzoq: uzoq xarita ham ko'chadimi
  masofa(dt, v, uzoq = false) {
    const Q = this.Q || (this.Q = { yaqin: { k: 0, yol: 8, tin: [52, 66], yur: [21, 33] }, orta: { k: 0, yol: 27, tin: [120, 150], yur: [50, 72] }, uzoq: { k: 0, yol: 50, tin: [330, 400], yur: [120, 160] } }), f = q => { q.k = dt === null ? 0 : v > 0.3 ? Math.min(1, q.k + v * dt / q.yol) : Math.max(0, q.k - dt / 1.6); const s = q.k * q.k * (3 - 2 * q.k); return q.tin.map((a, i) => a + (q.yur[i] - a) * s); };
    const a = f(Q.yaqin), b = f(Q.orta); U.uSoyaD.value.set(a[0], a[1], b[0], b[1]); if (uzoq) U.uSoyaDu.value.fromArray(f(Q.uzoq));
  }

  // mashina: qattiq bo'laklari (joyi va burilishi yangilangan). Quyosh past bo'lsa ham soyasi shu xaritaga sig'adi: quyosh tomondan qaralganda soya mashinaning orqasida
  mashinaChiz(guruhlar, oyna, markaz, yarim = 2.55, tepa = 1.6) {
    const n = []; for (const x of [-yarim, yarim]) for (const z of [-yarim, yarim]) for (const h of [-0.1, tepa]) n.push(new THREE.Vector3(markaz.x + x, markaz.y + h, markaz.z + z));
    this.mosla(n, 6, U.uSoyaM.value, U.uSoyaMp.value, 0.012);
    this._chiz(this.m.rt, guruhlar, oyna);
  }
}
