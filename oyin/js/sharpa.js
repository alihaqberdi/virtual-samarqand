// Sharpa: eng yaxshi aylana o'yinchining yonida shaffof mashina bo'lib yuradi. Odatda yoqiq, manzilda &sharpa=0 bo'lsa ulanmaydi.
// - Yozuv: aylana soatining har 1/hz soniyasida mashinaning joyi va yo'nalishi. Aylana tugagach, o'z turidagi eng yaxshisidan tez bo'lsa brauzer xotirasida qoladi (halqa va mashina bo'yicha alohida).
// - Ikki tur alohida yoziladi: 'turib' (startdan boshlangan aylana) va 'uchib' (marradan to'xtamay o'tib boshlangani). Ko'rinadigani ikkalasidan tezi: panelda ham, sharpa ustida ham bitta rekord tursin. Turning farqi kichik (tayyor aylanalarda 0,1-0,8 s).
// - Nishon: avval tayyor aylana (sharpa-yol.js, haydovchi dastur yurgani, SHARPA.sekin baravar cho'zilgan), o'yinchi undan tez aylangach o'zining rekordi. Ikkisidan tezi ko'rinadi.
// - Soati aylana soatining o'zi, jarimasi bilan: o'yinchi jarima olsa sharpa shuncha oldinga ketadi; yozilgan aylanada jarima bo'lgan bo'lsa, sharpa o'sha joyda kutib turadi.
// - Kuzovi bitta to'r, ikki marta chiziladi: avval faqat chuqurlik (ichi ko'rinmasin), keyin shaffof rang. Soyasi, tovushi va to'qnashuvi yo'q. O'yinchiga va kameraga yaqinlashsa so'nadi.
// - Ustida aylananing vaqti turadi (yorliq): birinchi marta ko'rgan odam shaffof mashina nima ekanini bir qarashda bilsin. Yulduz faqat shu aylana paneldagi rekordning o'zi bo'lsa qo'yiladi (ikkalasida bir xil son); tayyor aylana va yo'li yozilmagan rekorddan sekinrog'i yulduzsiz.
// Yer balandligi yozilmaydi, chizayotganda olinadi (relyef o'zgarsa ham mashina yerda turadi).
import * as THREE from 'three';
import { heightAt } from '../../samarqand/js/terrain.js';      // relyefli sahifada shu nomga relyef/terrain.js keladi
import { kochaOl, RANG_GLSL } from './kocha-rang.js';

export const SHARPA = {
  kalit: 'oyin.sharpa.',                 // localStorage: + halqa[-qor].mashina.tur
  hz: 10, engUzun: 900,                  // yozuvda soniyasiga nechta namuna; s: bundan uzun aylana yozilmaydi (mashina tashlab ketilgan)
  sekin: { damas: 1.15, matiz: 1.15, nexia1: 1.15, nexia2: 1.13 },      // tayyor aylana shuncha baravar sekin yuradi: ≈190 s, yangi odam ko'rib turadi va ikkinchi-uchinchi aylanada yetadi
  oyinchi: [4.5, 7.5], kamera: [5, 8],       // m: o'yinchi mashinasiga (markazdan markazgacha) va kameraga birinchisidan yaqinda ko'rinmaydi, ikkinchisidan narida to'liq
  quyuq: [0.34, 0.5], uzoq: [15, 60],    // quyuqligi 15 m gacha va 60 m dan narida: uzoqda quyuqroq bo'lmasa yo'l rangiga qo'shilib ketadi
  sakrash: 55,                           // m/s: ikki namuna orasi bundan tez bo'lsa R bosilgan, orasi silliqlanmaydi
  yetish: 0.35, sonish: 0.12, tugash: 0.8,      // s: jarimadan keyin yangi joyiga yetishi; ko'rinib-yo'qolishi; marradan o'tgach so'nishi
  ostida: 0.08,                          // s: bordyurda g'ildirak silliq ko'tariladi
  // Kuzov bo'laklari model materialining nomidan taniladi. [qizil, yashil, ko'k (0..2), quyuqlik (0..4 baravar)]
  rang: {
    '': [0.62, 0.82, 1, 1], oyna: [0.2, 0.34, 0.54, 1.7], oyna_ich: [0.2, 0.34, 0.54, 1.7], qora: [0.36, 0.5, 0.66, 1.1], shina: [0.26, 0.38, 0.52, 1.3], tirqish: [0.3, 0.44, 0.6, 1.4],
    chiroq_orqa: [1.9, 0.34, 0.32, 2.7], chiroq_orqaga: [1.5, 1.6, 1.7, 1.7], chiroq_sariq: [1.7, 1, 0.45, 1.7], chiroq_old: [1.8, 1.85, 1.7, 2.2], raqam: [1.4, 1.5, 1.6, 1.7],
  },
  // Ustidagi vaqt. boy: harfining o'lchami oyna balandligining ulushi (889 da 18 piksel, 1080 da 22; uzoqda ham shu), engKam: piksel, tepa: tomidan necha metr yuqorida, soniya: har aylanada o'yinchi uni kadrda shuncha ko'radi (sharpa orqada qolgan payt sanalmaydi), sonish: s
  yorliq: { boy: 0.0203, engKam: 16, tepa: 0.25, soniya: 8, sonish: 1.2, rang: '#eef6ff', hoshiya: 'rgba(8, 16, 34, 0.85)' },
  navbat: 24,                            // renderOrder: darvoza va strelkadan keyin, tutundan (30) oldin
  // Kichik xaritadagi belgisi (o'yinchi strelkasining kichik nusxasi): sharpa ko'zdan qochganda chiqadi. m: oldinda shundan uzoq, orqada shundan uzoq bo'lsa; piksel: eni, doiraning chetidan ichkarida
  belgi: { oldinda: 60, orqada: 25, eni: 16, chet: 10, rang: '#a9d3ff' },
};

const chek = (v, a, b) => Math.min(b, Math.max(a, v)), silliq = v => { const u = chek(v, 0, 1); return u * u * (3 - 2 * u); }, oraliq = (v, [a, b]) => (v - a) / (b - a);

// Yo'lning izi: uzunligi, darvozalari va to'siqlari (metri, tomoni, turi, uchi), yangi ko'chada himoya qatorlari va turgan mashinalari ham. Bittasi o'zgarsa, oldin yozilgan aylana olinmaydi: aks holda
// sharpa turgan mashina va konuslarning ichidan o'tib ketadi. Yangi ko'chada boshi «k»: eski ko'rinishda yozilgan aylana unda olinmaydi. K: shahar.kocha
export const izi = (Y, K) => { const r = v => Math.round(v), jam = (L, f) => L.length + '.' + r(L.reduce((a, q) => a + f(q), 0));
  return (K ? 'k' : '') + [Y.uzunlik, ...Y.nazorat.map(d => d.s)].map(r).join(',') + (Y.tosiqlar || []).map(t => '|' + r(t.s) + t.tomon[0] + t.turi[0] + r(t.otadi * 10)).join('')
    + (K ? '|h' + jam((Y.himoya || []).flatMap(q => q.chiziq || q), q => 3 * q[0] + 7 * q[1]) + '|m' + jam(K.mashinalar || [], q => 3 * q.x + 7 * q.y) : ''); };

// ---------- yozuv: joy santimetrda, burchak milliradianda, har son oldingisidan farqi (160 s: ≈16 KB matn) ----------
export function yop(q, vaqt, hz, iz) {      // q: [x, y, yon, x, y, yon, ...] metr va radian (burchagi uzluksiz)
  const d = new Array(q.length), o = [0, 0, 0]; for (let i = 0; i < q.length; i++) { const k = i % 3, v = Math.round(q[i] * (k < 2 ? 100 : 1000)); d[i] = v - o[k]; o[k] = v; } return { iz, vaqt: +vaqt.toFixed(3), hz, d };
}
// Buzuq yoki boshqa yo'lning yozuvi: null. n: namunalar soni, q: metr va radian
export function och(r, iz) {
  if (!r || r.iz !== iz || !(r.vaqt > 0) || !(r.hz > 0) || !Array.isArray(r.d) || r.d.length < 30 || r.d.length % 3 || !r.d.every(Number.isInteger)) return null;
  const n = r.d.length / 3, q = new Float32Array(r.d.length), o = [0, 0, 0]; if (Math.abs((n - 1) / r.hz - r.vaqt) > 1.5 / r.hz) return null;
  for (let i = 0; i < q.length; i++) { const k = i % 3; o[k] += r.d[i]; q[i] = o[k] / (k < 2 ? 100 : 1000); } return { vaqt: r.vaqt, hz: r.hz, n, q };
}
// Yozuvning t soniyasidagi joyi: namunalar orasi egri chiziq bilan (Catmull-Rom), ikki chetida tezligi davom etadi; turgan yoki sakragan joyda to'g'ri
export function joyOl(Y, t, J) {
  const { q, n, hz } = Y, f = chek(t * hz, 0, n - 1), i = Math.min(Math.floor(f), n - 2), u = f - i, b = i * 3, c = b + 3, eng = SHARPA.sakrash / hz, L = (k, m) => Math.hypot(q[m] - q[k], q[m + 1] - q[k + 1]), l = L(b, c);
  if (l > eng) { const k = u < 1 ? b : c; J.x = q[k]; J.y = q[k + 1]; J.yon = q[k + 2]; return J; }
  const a = i ? b - 3 : b, d = i + 2 < n ? c + 3 : c, egri = l > 0.05 && L(a, b) <= eng && L(c, d) <= eng;
  const v = k => { const p1 = q[b + k], p2 = q[c + k], p0 = i ? q[a + k] : 2 * p1 - p2, p3 = i + 2 < n ? q[d + k] : 2 * p2 - p1; return egri ? p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0))) : p1 + (p2 - p1) * u; };
  J.x = v(0); J.y = v(1); J.yon = v(2); return J;
}

// ---------- ko'rinishi: modelning hamma bo'lagi bitta to'rda, rangi cho'qqilarida ----------
function yig(ildiz) {
  ildiz.updateMatrixWorld(true); const tes = ildiz.matrixWorld.clone().invert(), P = [], N = [], R = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), m = new THREE.Matrix4();
  ildiz.traverse(o => {
    if (!o.isMesh || !o.visible || /^dekal_|soya/.test(o.name || '')) return;
    const g = o.geometry, p = g.attributes.position, nn = g.attributes.normal, ix = g.index, jami = ix ? ix.count : p.count, mat = [].concat(o.material); m.multiplyMatrices(tes, o.matrixWorld); nm.getNormalMatrix(m);
    for (const s of mat.length > 1 && g.groups.length ? g.groups : [{ start: 0, count: jami, materialIndex: 0 }]) {
      const c = SHARPA.rang[(mat[s.materialIndex] || mat[0]).name] || SHARPA.rang[''], rang = [c[0] * 127.5, c[1] * 127.5, c[2] * 127.5, c[3] * 63.75].map(Math.round);
      for (let i = s.start; i < Math.min(jami, s.start + s.count); i++) { const j = ix ? ix.getX(i) : i; v.fromBufferAttribute(p, j).applyMatrix4(m); P.push(v.x, v.y, v.z); if (nn) v.fromBufferAttribute(nn, j).applyMatrix3(nm).normalize(); else v.set(0, 1, 0); N.push(v.x, v.y, v.z); R.push(...rang); }
    }
  });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('rang', new THREE.Uint8BufferAttribute(R, 4, true)); return G;
}

export async function ula(oyin) {
  const par = new URLSearchParams(location.search); if (par.get('sharpa') === '0') return null;
  const { scene, camera, mashina, poyga, yolak, T, hodisa } = oyin, KO = kochaOl(oyin.shahar), qor = +par.get('qor') > 0, iz = izi(yolak, oyin.shahar && oyin.shahar.kocha), uy = () => yolak.kalit + (oyin.shahar && oyin.shahar.kocha ? '-kocha' : '') + (qor ? '-qor' : '') + '.' + mashina.kalit;

  // ---------- saqlangan va tayyor aylanalar ----------
  const xotira = new Map(); let tayyor = null;
  function ozi(tur) {
    const k = SHARPA.kalit + uy() + '.' + tur; if (!xotira.has(k)) { let r = null; try { r = och(JSON.parse(localStorage.getItem(k)), iz); } catch (x) { r = null; } xotira.set(k, r); } return xotira.get(k);
  }
  function saqla(tur, vaqt, q) {
    const k = SHARPA.kalit + uy() + '.' + tur, r = yop(q, vaqt, SHARPA.hz, iz), Y = och(r, iz); if (!Y) return false;
    xotira.set(k, Y); try { localStorage.setItem(k, JSON.stringify(r)); } catch (x) { /* joy yetmadi: shu sahifada baribir ishlaydi */ } return true;
  }
  function unut(mashina = '*') { for (const k of [...xotira.keys(), ...Object.keys(localStorage)]) if (k.startsWith(SHARPA.kalit) && (mashina === '*' || k.split('.').at(-2) === mashina)) { xotira.delete(k); localStorage.removeItem(k); } }      // sinov va tayyor aylana yozish uchun
  const tayyori = tur => { const r = tayyor && !qor && tayyor[uy()]; if (!r || !r[tur]) return null; if (!r[tur].ochiq) r[tur].ochiq = och({ iz: r.iz, ...r[tur] }, iz) || 'buzuq'; return r[tur].ochiq === 'buzuq' ? null : r[tur].ochiq; };
  let hozir = null;      // ko'rinayotgan aylana: { Y, sekin, manba: 'ozi' | 'tayyor', tur, vaqt }
  function tanla(tur) {
    const a = ozi('turib'), b = ozi('uchib'), oTur = !b || a && a.vaqt <= b.vaqt ? 'turib' : 'uchib', o = oTur === 'turib' ? a : b, t = tayyori(tur), s = SHARPA.sekin[mashina.kalit] || 1.15, tv = t ? t.vaqt * s : Infinity;
    hozir = o && o.vaqt < tv ? { Y: o, sekin: 1, manba: 'ozi', tur: oTur, vaqt: o.vaqt } : t ? { Y: t, sekin: s, manba: 'tayyor', tur, vaqt: tv } : null;
  }

  // ---------- yozish: har fizika qadamida ----------
  const yoz = { bor: false, tur: null, yordam: false, q: [], n: 0 }, old = { x: 0, y: 0, yon: 0 };
  let soat = 0, tg = 0, kech = 0, qd = 1 / 120;      // soat: oxirgi qadamdagi aylana soati; tg: kadrning soati (qadamlar orasida silliq); kech: jarimadan keyin sharpa hali yetib olmagan vaqt
  const burchak = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));      // b ning a ga yaqin nusxasi: burchak uzluksiz
  function oqi(c1, x, y, yon) {      // soat soat dan c1 gacha yurdi, mashina old dan (x, y, yon) ga keldi: shu orada to'g'ri kelgan namunalar
    const sakradi = Math.hypot(x - old.x, y - old.y) > 1;      // R: bitta qadamda ko'chdi, oradagi nuqta bo'lmaydi
    while (yoz.n / SHARPA.hz <= c1) { const u = sakradi ? 0 : c1 > soat ? chek((yoz.n / SHARPA.hz - soat) / (c1 - soat), 0, 1) : 1; yoz.q.push(old.x + (x - old.x) * u, old.y + (y - old.y) * u, old.yon + (yon - old.yon) * u); yoz.n++; }
  }
  hodisa.on('darvoza', m => {
    if (m.tur === 'nazorat') return; const p = poyga.p, h = mashina.h, u = chek(1 - p.vaqt / qd, 0, 1), yon = burchak(old.yon, h.yon), x = old.x + (h.x - old.x) * u, y = old.y + (h.y - old.y) * u, b = old.yon + (yon - old.yon) * u;      // chiziq qadamning u ulushida kesildi
    if (m.tur === 'aylanish' && yoz.bor && !yoz.yordam && p.oxirgi - soat < 10) {      // soat ortda qolgan bo'lsa qadam() chaqirilmagan: yo'li yozilmagan aylana saqlanmaydi
      oqi(p.oxirgi, x, y, b); const o = ozi(yoz.tur); if (!o || p.oxirgi < o.vaqt) saqla(yoz.tur, p.oxirgi, yoz.q); }
    yoz.bor = true; yoz.yordam = false; yoz.tur = m.tur === 'start' ? 'turib' : 'uchib'; yoz.q = []; yoz.n = 0; old.x = x; old.y = y; old.yon = b; soat = 0; tg = p.vaqt; kech = masofa = yorliqS = 0; tanla(yoz.tur);
  });
  function qadam(dt) {
    const p = poyga.p, h = mashina.h, yon = burchak(old.yon, h.yon); qd = dt;
    if (!p.boshlandi) { yoz.bor = false; hozir = null; }
    else if (yoz.bor) { if (p.yordamli) yoz.yordam = true; const jar = p.vaqt - soat - dt; if (jar > 0.2) kech += jar; if (p.vaqt > SHARPA.engUzun) yoz.yordam = true; if (!yoz.yordam) oqi(p.vaqt, h.x, h.y, yon); soat = p.vaqt; }
    old.x = h.x; old.y = h.y; old.yon = yon;
  }

  // ---------- chizish ----------
  const chuqur = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }); chuqur.name = 'sharpa_chuqurlik';
  const rang = new THREE.ShaderMaterial({ name: 'sharpa_rang', transparent: true, depthWrite: false, uniforms: { uKuch: { value: 0 }, ...(KO && KO.KU) },
    vertexShader: 'attribute vec4 rang; varying vec4 vRang; varying float vChet; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); vChet = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-q.xyz))); vRang = rang; gl_Position = projectionMatrix * q; }',
    fragmentShader: (KO ? RANG_GLSL : '') + 'uniform float uKuch; varying vec4 vRang; varying float vChet; void main() { gl_FragColor = vec4(' + (KO ? 'koSrgb(min(vec3(1.0), vRang.rgb * 2.0 * (0.55 + 0.6 * vChet)))' : 'vRang.rgb * 2.0 * (0.55 + 0.6 * vChet)') + ', min(0.9, vRang.a * 4.0 * uKuch * (0.55 + 0.9 * vChet))); }' });
  const guruh = new THREE.Group(), bosh = new THREE.BufferGeometry(), torlar = [chuqur, rang].map((m, i) => { const t = new THREE.Mesh(bosh, m); t.renderOrder = SHARPA.navbat + i; t.name = m.name; guruh.add(t); return t; });
  guruh.name = 'sharpa'; guruh.rotation.order = 'YXZ'; guruh.visible = false; scene.add(guruh);
  const L = SHARPA.yorliq, lk = document.createElement('canvas'); lk.width = 320; lk.height = 72; const lt = new THREE.CanvasTexture(lk); lt.colorSpace = THREE.SRGBColorSpace;
  const yorliq = new THREE.Sprite(new THREE.SpriteMaterial({ name: 'sharpa_vaqt', map: lt, transparent: true, depthWrite: false, sizeAttenuation: false, fog: false })); yorliq.name = 'sharpa_vaqt'; yorliq.center.set(0.5, 0); yorliq.renderOrder = SHARPA.navbat + 2; guruh.add(yorliq); let yorliqS = 0, yorliqMatn = ''; const yv = new THREE.Vector3();
  const vaqtMatn = t => { const d = Math.floor(t * 10 + 1e-6); return Math.floor(d / 600) + ':' + String(Math.floor(d / 10) % 60).padStart(2, '0') + '.' + d % 10; };      // asosiy.js dagi bilan bir xil
  function yorliqQoy(dt) {
    const eng = poyga.p.engYaxshi, rekord = hozir.manba === 'ozi' && eng !== null && Math.abs(hozir.vaqt - eng) < 0.002, matn = (rekord ? '★ ' : '') + vaqtMatn(rekord ? eng : hozir.vaqt);      // yozuvda vaqt mingdan birgacha yaxlitlangan: paneldagi son olinadi
    if (matn !== yorliqMatn) { yorliqMatn = matn; const c = lk.getContext('2d'); c.clearRect(0, 0, 320, 72); c.font = '600 46px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = L.hoshiya; c.strokeText(matn, 160, 54); c.fillStyle = L.rang; c.fillText(matn, 160, 54); lt.needsUpdate = true; }
    yv.set(J.x, guruh.position.y + mashina.S.balandlik + L.tepa, -J.y).project(camera); if (quy > 0.5 && yv.z < 1 && Math.abs(yv.x) < 0.92 && Math.abs(yv.y) < 0.92) yorliqS += dt; const k = 1 - chek((yorliqS - L.soniya) / L.sonish, 0, 1); yorliq.visible = k > 0; if (!yorliq.visible) return;
    const b = 2 * Math.max(L.boy, L.engKam / window.innerHeight) * (72 / 46) * Math.tan(camera.fov * Math.PI / 360); yorliq.scale.set(b * 320 / 72, b, 1); yorliq.position.y = mashina.S.balandlik + L.tepa; yorliq.material.opacity = quy * k;
  }
  const tor = new Map(), J = { x: 0, y: 0, yon: 0 }; let bor = null, isit = 0, quy = 0, masofa = 0, yangi = true;      // bor: to'ri qo'yilgan mashina; isit: shader oldindan yig'iladigan kadrlar; yangi: yerga silliqlanmasdan qo'yiladi
  async function torQoy(kalit) {
    if (!tor.has(kalit)) tor.set(kalit, yig((await oyin.model.korgazma(kalit)).guruh)); if (mashina.kalit !== kalit) return;
    for (const t of torlar) t.geometry = tor.get(kalit); bor = kalit; isit = 3;
  }
  const xato = x => console.warn('Sharpa chizilmadi', x);
  hodisa.on('mashina', () => { bor = null; hozir = null; }); hodisa.on('model', m => { if (m.model) torQoy(m.kalit).catch(xato); });
  if (oyin.model && oyin.model.tayyor && oyin.model.malumot.model) await torQoy(mashina.kalit).catch(xato);
  // O'yinchi mashinasidagidek (mashina.js, chiz): yerning o'zi to'rt nuqtadan darrov, yo'l qoplamasi har g'ildirak tagida alohida va silliqlanib
  const yerB = T.balandlik || heightAt, qop = [0, 0, 0, 0];
  function yergaQoy(dt) {
    const c = Math.cos(J.yon), s = Math.sin(J.yon), a = mashina.S.baza / 2, b = mashina.S.izEni / 2, k = yangi ? 1 : 1 - Math.exp(-dt / SHARPA.ostida); yangi = false;
    for (let i = 0; i < 4; i++) { const f = i < 2 ? a : -a, n = i % 2 ? b : -b, q = T.qoplama ? T.qoplama(J.x + c * f + s * n, J.y + s * f - c * n) : 0.14; qop[i] += (q - qop[i]) * k; }      // 0, 1: old chap va o'ng; 2, 3: orqa
    const hO = yerB(J.x + c * a, J.y + s * a), hQ = yerB(J.x - c * a, J.y - s * a), hCh = yerB(J.x - s * b, J.y + c * b), hOn = yerB(J.x + s * b, J.y - c * b), yO = (qop[0] + qop[1]) / 2, yQ = (qop[2] + qop[3]) / 2;
    guruh.position.set(J.x, (hO + hQ + hCh + hOn) / 4 + (yO + yQ) / 2, -J.y); guruh.rotation.set(-Math.atan2(hO + yO - hQ - yQ, 2 * a), J.yon + Math.PI / 2, Math.atan2(hCh - hOn + (qop[0] + qop[2] - qop[1] - qop[3]) / 2, 2 * b));
  }
  function kadr(dt) {
    const p = poyga.p, K = mashina.kor;
    if (!hozir || !p.boshlandi || bor !== mashina.kalit) {
      quy = 0; yangi = true; guruh.visible = false; if (isit > 0 && bor) { isit--; rang.uniforms.uKuch.value = 0; yorliq.visible = true; yorliq.material.opacity = 0; guruh.position.set(K.x, K.h - 4, -K.y); guruh.visible = true; } return;      // isitish: yer ostida chiziladi, birinchi ko'rinishda kadr qotmasin
    }
    tg = chek(tg + dt, p.vaqt - qd, p.vaqt); kech *= Math.exp(-dt / SHARPA.yetish); if (kech < 0.004) kech = 0;      // mashina ham ikki qadam orasida chiziladi: sharpa qadamga yopishsa, yonida titrab ko'rinardi
    const t = Math.max(0, tg - kech) / hozir.sekin, otdi = t - hozir.Y.vaqt; joyOl(hozir.Y, t, J); masofa = Math.hypot(J.x - K.x, J.y - K.y);
    const m = silliq(oraliq(masofa, SHARPA.oyinchi)) * silliq(oraliq(Math.hypot(J.x - camera.position.x, J.y + camera.position.z), SHARPA.kamera)) * (otdi > 0 ? chek(1 - otdi / SHARPA.tugash, 0, 1) : 1);
    quy += (m - quy) * (1 - Math.exp(-dt / SHARPA.sonish)); if (Math.hypot(J.x - guruh.position.x, J.y + guruh.position.z) > 4) yangi = true;
    guruh.visible = quy > 0.02; if (!guruh.visible) { yangi = true; return; }
    rang.uniforms.uKuch.value = quy * (SHARPA.quyuq[0] + (SHARPA.quyuq[1] - SHARPA.quyuq[0]) * silliq(oraliq(masofa, SHARPA.uzoq))); yergaQoy(dt); yorliqQoy(dt);
  }

  // ---------- kichik xaritadagi belgisi ----------
  // js/xarita.js ga tegilmaydi: uning doirasi ustiga qo'yiladi, burilishi va masshtabi oyin.xarita.holat() dan. MODULLAR da sharpa xaritadan keyin tursin: ikkalasi bitta kadrniki bo'ladi
  const B = SHARPA.belgi; let belgi = null, belgiBor = false;
  function belgiYasa() {
    const doira = document.querySelector('#kichik-xarita .doira'), strelka = doira && doira.querySelector('svg'); if (!strelka) return false;
    belgi = strelka.cloneNode(true); belgi.querySelector('path').setAttribute('fill', B.rang); belgi.style.cssText = `width: ${B.eni}px; height: ${B.eni * 26 / 24}px; margin: ${-B.eni * 14 / 24}px 0 0 ${-B.eni / 2}px; opacity: 0; transition: opacity 0.3s`; doira.insertBefore(belgi, strelka); return true;
  }
  // Shahardagi nuqta doiraning markazidan necha piksel: o'yinchi markazda, uning yo'nalishi tepaga qaragan. chet: doiradan tashqariga chiqqani chetida turadi
  function xaritada(x, y) {
    const q = oyin.xarita.holat().kichik, K = mashina.kor, o = q.diametr / Math.min(window.devicePixelRatio || 1, 2) / 2, z = o / q.radius, a = q.burchak - Math.PI / 2, e = (x - K.x) * z, f = (y - K.y) * z, u = Math.cos(a) * e + Math.sin(a) * f, v = Math.sin(a) * e - Math.cos(a) * f, k = Math.min(1, (o - B.chet) / (Math.hypot(u, v) || 1));
    return { x: u * k, y: v * k, burchak: q.burchak };
  }
  function belgiQoy() {
    if (!oyin.xarita || !belgi && !belgiYasa()) return; const K = mashina.kor, kerak = !!hozir && poyga.p.boshlandi && bor === mashina.kalit && tg / hozir.sekin <= hozir.Y.vaqt && masofa > ((J.x - K.x) * Math.cos(K.yon) + (J.y - K.y) * Math.sin(K.yon) > 0 ? B.oldinda : B.orqada);
    if (kerak !== belgiBor) { belgiBor = kerak; belgi.style.opacity = kerak ? 1 : 0; } if (!kerak) return;
    const q = xaritada(J.x, J.y); belgi.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) rotate(${(q.burchak - J.yon).toFixed(3)}rad)`;
  }
  const hammasi = dt => { kadr(dt); belgiQoy(); };

  import('./sharpa-yol.js').then(m => { tayyor = m.YOLLAR; if (poyga.p.boshlandi && yoz.bor && !hozir) tanla(yoz.tur); }).catch(x => console.warn("Sharpaning tayyor aylanalari o'qilmadi: faqat o'yinchining o'z aylanasi ko'rinadi", x));
  // joy(): xarita uchun, sharpa yo'lda bo'lsa hozirgi joyi (ko'rinmayotgan bo'lsa ham). ozi(tur): saqlangan aylana. holat(): sinov uchun
  oyin.sharpa = {
    SHARPA, kadr: hammasi, ozi, unut, tayyori, xaritada, vaqtda: (t, q = {}) => hozir && joyOl(hozir.Y, t / hozir.sekin, q),
    joy: () => hozir && poyga.p.boshlandi && tg / hozir.sekin <= hozir.Y.vaqt ? { x: J.x, y: J.y, yon: J.yon, masofa } : null,
    holat: () => ({ kalit: uy(), hozir: hozir && { manba: hozir.manba, tur: hozir.tur, vaqt: +hozir.vaqt.toFixed(3), sekin: hozir.sekin }, soat: tg, kech, quyuq: quy, korinadi: guruh.visible, kuch: rang.uniforms.uKuch.value, masofa, joy: { ...J }, tor: bor, yozuv: { bor: yoz.bor, tur: yoz.tur, n: yoz.n, yordam: yoz.yordam }, tayyor: tayyor ? Object.keys(tayyor).length : 0 }),
  };
  return { kadr: hammasi, qadam };
}
