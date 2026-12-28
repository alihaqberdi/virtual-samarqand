// Mashina chiroqlari: tormoz bosilganda qizil, orqaga yurganda oq yonadi. Qorong'ida yo'lni faro.js yoritadi; old linza yonib, orqasi xira qizil turadi (yangi ko'chada buni samarqand/js/kocha/mashina-boyoq.js o'zi qiladi, eskisida shu yerda). Kamera doim orqada: sekinlashishni o'yinchi shundan ko'radi.
// effekt.js chaqiradi, alohida ulash kerak emas: const c = chiroqQur(oyin); c.kadr(dt).
// Model fayliga tegilmaydi. Modeldagi chiroq_orqa va chiroq_orqaga materiallari hamma nusxaga umumiy (tanlash sahnasidagi mashina ham), shuning uchun faqat o'yinchining
// mashinasidagi bo'laklarga materialning alohida nusxasi qo'yiladi. Chiroq atrofidagi nur halqasi: har chiroqqa bitta to'rtburchak, kuzov bilan birga qimirlaydi.
import * as THREE from 'three';
import { kochaOl, RANG_GLSL } from './kocha-rang.js';
import { faroQur } from './faro.js';

export const CHIROQ = {
  pedal: 0.02,                       // tormoz pedali shundan ko'p bosilsa yonadi (birinchi fizika qadamida pedal 0,0375: shundan katta bo'lsa, chiroq bir kadr kechikadi)
  sonadi: 0.06,                      // s: pedal bo'shagach so'nishi. Pedalning o'zi ham 0,08 s gacha qaytadi: klavish qo'yilgandan 0,1-0,15 s
  yonadi: 0.05,                      // s: oq chiroq yonishi
  tunda: 0.26,                       // eski ko'chada qorong'ida orqa chiroqning doimiy ulushi (1 = tormoz): tormoz bosilgani baribir bir qarashda bilinsin
  oldi: [1.7, 1.5, 1.15],            // eski ko'chada qorong'ida old linzaning o'z yorug'ligi
  // nur: linzaning o'z yorug'ligi (qizili 1,4 dan oshsa ekranda to'q sariqqa og'adi); halqa: linza atrofidagi nur, m; kuch: uning quyuqligi; yopish: tagini shuncha yopadi (oq kuzovda ham qizil bo'lib ko'rinsin)
  tormoz: { nur: [1.35, 0.022, 0.016], rang: [1.25, 0.02, 0.014], ozagi: [1.5, 0.42, 0.3], halqa: 0.2, kuch: 0.85, yopish: 0.75 },
  orqaga: { nur: [1.5, 1.45, 1.3], rang: [1.3, 1.25, 1.12], ozagi: [1.6, 1.56, 1.45], halqa: 0.13, kuch: 0.6, yopish: 0.5 },
};
const NOM = { chiroq_orqa: 'tormoz', chiroq_orqaga: 'orqaga', chiroq_old: 'oldi' }, TUR = ['tormoz', 'orqaga'];

export function chiroqQur(oyin) {
  const { mashina, hodisa, shahar } = oyin, KO = kochaOl(shahar), tayyor = new Map(), kuch = { tormoz: 0, orqaga: 0 }; let joriy = null, nurTor = null, oxirgi = -1; const faro = faroQur(oyin), tundami = () => !KO && faro && faro.kuch() > 0;
  // Quti-mashinada (model yo'q, nomsiz sinov) material nomsiz: qizilligidan taniladi
  const turi = m => m && (NOM[m.name] || (m.emissive && m.emissive.getHex() === 0xb01010 ? 'tormoz' : null));

  // Linzaning alohida bo'laklari: bir-biriga tegib turgan uchburchaklar bitta chiroq. Qaytaradi: [{ x0, x1, y0, y1, z, yuza }] kuzovning o'z o'qlarida
  function bolaklar(o, guruh, teskari) {
    const g = o.geometry, p = g.attributes.position, ix = g.index, a = guruh ? guruh.start : 0, n = guruh ? Math.min(guruh.count, (ix ? ix.count : p.count) - guruh.start) : ix ? ix.count : p.count, M = new THREE.Matrix4().multiplyMatrices(teskari, o.matrixWorld), r = [];
    const V = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], u = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = a; i + 2 < a + n; i += 3) {
      for (let k = 0; k < 3; k++) V[k].fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(M);
      const q = { x0: Math.min(V[0].x, V[1].x, V[2].x), x1: Math.max(V[0].x, V[1].x, V[2].x), y0: Math.min(V[0].y, V[1].y, V[2].y), y1: Math.max(V[0].y, V[1].y, V[2].y), z: Math.min(V[0].z, V[1].z, V[2].z), yuza: u.subVectors(V[1], V[0]).cross(w.subVectors(V[2], V[0])).length() / 2 };
      for (let k = r.length - 1; k >= 0; k--) { const b = r[k]; if (b.x0 < q.x1 + 0.03 && b.x1 > q.x0 - 0.03 && b.y0 < q.y1 + 0.03 && b.y1 > q.y0 - 0.03 && b.x0 * q.x0 > 0) { q.x0 = Math.min(q.x0, b.x0); q.x1 = Math.max(q.x1, b.x1); q.y0 = Math.min(q.y0, b.y0); q.y1 = Math.max(q.y1, b.y1); q.z = Math.min(q.z, b.z); q.yuza += b.yuza; r.splice(k, 1); } }
      r.push(q);
    }
    return r;
  }

  function ula() {
    const ildiz = (oyin.model && oyin.model.obj) || mashina.kuzov; if (!ildiz) return;
    const kalit = (oyin.model && oyin.model.obj && oyin.model.kalit) || 'quti' + mashina.S.uzunlik, kuzov = mashina.kuzov; kuzov.updateMatrixWorld(true);
    const teskari = kuzov.matrixWorld.clone().invert(); let t = tayyor.get(kalit); if (!t) tayyor.set(kalit, t = { mat: {}, joy: [] }); const yangi = !t.joy.length, bol = { tormoz: [], orqaga: [] };
    ildiz.traverse(o => {
      if (!o.isMesh) return; const royxat = [].concat(o.material);
      royxat.forEach((m, i) => {
        const tur = turi(m); if (!tur || m.userData.oyinchiniki || (tur === 'oldi' && (KO || !faro))) return;
        let y = t.mat[tur]; if (!y) { y = m.clone(); y.name = m.name || 'chiroq_orqa'; y.userData = { oyinchiniki: true }; y.userData.asl = y.emissive.clone().multiplyScalar(y.emissiveIntensity); y.emissiveIntensity = 1; shahar.env.reg(y); t.mat[tur] = y; }
        if (Array.isArray(o.material)) o.material[i] = y; else o.material = y;
        if (yangi && bol[tur]) bol[tur].push(...bolaklar(o, Array.isArray(o.material) ? o.geometry.groups.find(g => g.materialIndex === i) : null, teskari));
      });
    });
    // halqa faqat asosiy chiroqqa: bamperdagi qaytargich va mayda bo'laklarga emas
    if (yangi) for (const tur of TUR) { const eng = Math.max(0, ...bol[tur].map(b => b.yuza)); for (const b of bol[tur]) if (b.yuza > eng * 0.4) t.joy.push({ tur, ...b }); }
    joriy = t; torQur(t.joy); oxirgi = -1;
  }

  // ---------- nur halqasi ----------
  const uN = { uKuch: { value: new THREE.Vector2() }, ...(KO && KO.KU) };
  const v3 = r => `vec3(${r.map(x => x.toFixed(4)).join(', ')})`, S = (k, f = x => x.toFixed(4)) => `mix(${f(CHIROQ.tormoz[k])}, ${f(CHIROQ.orqaga[k])}, vTur)`;
  const nurMat = new THREE.ShaderMaterial({
    uniforms: uN, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec3 aJoy; attribute vec4 aQuti; uniform vec2 uKuch; varying vec2 vP; varying vec2 vYarim; varying float vK, vTur;
      void main() {
        vec4 m = modelViewMatrix * vec4(aJoy, 1.0); vec3 kam = normalize(-m.xyz), orqa = normalize(normalMatrix * vec3(0.0, 0.0, -1.0)); vTur = aQuti.w;
        vK = (vTur < 0.5 ? uKuch.x : uKuch.y) * smoothstep(0.05, 0.45, dot(orqa, kam));                 // faqat orqadan qaraganda
        vYarim = aQuti.xy; vP = position.xy * (aQuti.xy + aQuti.z);
        vec2 ox = (normalMatrix * vec3(1.0, 0.0, 0.0)).xy; ox = length(ox) > 0.2 ? normalize(ox) : vec2(1.0, 0.0);          // chiroqning uzun tomoni kuzov bilan birga og'adi
        m.xyz += kam * 0.2; m.xy += ox * vP.x + vec2(-ox.y, ox.x) * vP.y;                                  // kuzov halqani kesmasin: kameraga sal yaqin
        gl_Position = vK > 0.002 ? projectionMatrix * m : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `${KO ? RANG_GLSL : ''}varying vec2 vP; varying vec2 vYarim; varying float vK, vTur;
      void main() {
        float d = length(max(abs(vP) - vYarim * 0.8, 0.0)) / ${S('halqa')}, h = clamp(1.0 - d, 0.0, 1.0), oz = 1.0 - smoothstep(0.0, 1.0, length(vP / max(vYarim, vec2(0.02))));
        gl_FragColor = vec4(mix(mix(${v3(CHIROQ.tormoz.rang)}, ${v3(CHIROQ.orqaga.rang)}, vTur), mix(${v3(CHIROQ.tormoz.ozagi)}, ${v3(CHIROQ.orqaga.ozagi)}, vTur), oz * 0.8), clamp(h * h * ${S('kuch')} * vK, 0.0, 1.0));
        ${KO ? 'gl_FragColor.rgb = koEski(gl_FragColor.rgb);' : '#include <tonemapping_fragment>\n        #include <colorspace_fragment>'}
        gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= ${S('yopish')};
      }`,
  });
  nurMat.name = 'chiroq_nuri';
  function torQur(joy) {
    if (nurTor) { nurTor.removeFromParent(); nurTor.geometry.dispose(); nurTor = null; } if (!joy.length) return;
    const P = [], J = [], Q = [], I = [];
    joy.forEach((b, k) => { const tur = TUR.indexOf(b.tur); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(i, j, 0); J.push((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.z - 0.02); Q.push((b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, CHIROQ[b.tur].halqa, tur); } I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aJoy', new THREE.Float32BufferAttribute(J, 3)); g.setAttribute('aQuti', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I);
    nurTor = new THREE.Mesh(g, nurMat); nurTor.name = 'chiroq_nuri'; nurTor.frustumCulled = false; nurTor.renderOrder = 12; nurTor.visible = false; mashina.kuzov.add(nurTor);
  }

  function kadr(dt) {
    if (faro) faro.kadr(); if (!joriy || (nurTor && nurTor.parent !== mashina.kuzov)) ula(); if (!joriy) return;
    const tun = tundami(), past = tun ? CHIROQ.tunda : 0, h = mashina.h, d = dt > 0 ? dt : 0;
    kuch.tormoz = (h.tormozPedal || 0) > CHIROQ.pedal ? 1 : Math.max(past, kuch.tormoz - d / CHIROQ.sonadi);
    kuch.orqaga = h.uzatma < 0 ? Math.min(1, kuch.orqaga + d / CHIROQ.yonadi) : Math.max(0, kuch.orqaga - d / CHIROQ.sonadi);
    const belgi = kuch.tormoz + kuch.orqaga * 2 + (tun ? 8 : 0); if (belgi === oxirgi) return; oxirgi = belgi;
    for (const tur of TUR) { const m = joriy.mat[tur], k = kuch[tur], N = CHIROQ[tur].nur, A = m && m.userData.asl; if (m) m.emissive.setRGB(A.r + (N[0] - A.r) * k, A.g + (N[1] - A.g) * k, A.b + (N[2] - A.b) * k); }
    if (joriy.mat.oldi) { const O = CHIROQ.oldi, a = joriy.mat.oldi.userData.asl; if (tun) joriy.mat.oldi.emissive.setRGB(O[0], O[1], O[2]); else joriy.mat.oldi.emissive.copy(a); }
    uN.uKuch.value.set(kuch.tormoz, kuch.orqaga); if (nurTor) nurTor.visible = kuch.tormoz + kuch.orqaga > 0;
  }
  if (KO && oyin.model && oyin.model.tayyor) ula();      // nurning dasturi sahifa ochilishida yig'ilsin: birinchi tormozda kadr qotmasin
  hodisa.on('model', ula); hodisa.on('mashina', () => { if (!oyin.model) joriy = null; });
  return { kadr, ula, faro, holat: () => ({ faro: faro ? +faro.kuch().toFixed(3) : 0, tormoz: +kuch.tormoz.toFixed(2), orqaga: +kuch.orqaga.toFixed(2), kalit: [...tayyor.entries()].filter(q => q[1] === joriy).map(q => q[0])[0] || null, joy: joriy ? joriy.joy.map(b => [b.tur, ...[b.x0, b.x1, b.y0, b.y1, b.z].map(v => +v.toFixed(2))].join(' ')) : [] }) };
}
