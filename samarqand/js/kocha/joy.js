// Joylar yuklagichi. Har joy o'z papkasida: samarqand/js/joylar/<nom>/ula.js, ro'yxati joylar/royxat.js. «Joylar».
// Ochilishda faqat iz (to'qnashuv) va yer olinadi; shakli mashina yaqinlashganda fonda quriladi, shaderlari yig'iladi, videokartaga yuboriladi va bir kadrda eskisining o'rniga ko'rinadi.
// Modul yo'q yoki xato bersa, eski ko'rinish qoladi. &joy=0: hammasi o'chiq; &joy=nom (vergul bilan bir nechta): faqat shular, ro'yxatda hali yo'q bo'lsa ham.
import * as THREE from 'three';

const kut = ms => new Promise(h => setTimeout(h, ms));

export async function joylarOl({ xom, asl, par, heightAt, son = {} }) {
  const p = par.get('joy'); if (p === '0') return null;
  let R = []; try { R = (await import('../joylar/royxat.js')).JOYLAR || []; } catch (x) { console.error("joylar/royxat.js o'qilmadi, joylar eski ko'rinishda qoladi:", x); }
  if (p) R = p.split(',').filter(Boolean);
  const J = (await Promise.all(R.map(async nom => {
    try { const m = await import(`../joylar/${nom}/ula.js`), t = performance.now(), iz = m.iz ? m.iz({ xom, asl, heightAt }) || {} : {}; if (!m.JOY || !m.qur) throw new Error('JOY yoki qur yo\'q'); return { yaqin: 450, radius: 60, ...m.JOY, nom, m, iz, izMs: +(performance.now() - t).toFixed(1), holat: 'kutadi' }; }
    catch (x) { console.error(`Joy ochilmadi, eski ko'rinish qoladi: ${nom}`, x); return null; }
  }))).filter(Boolean); if (!J.length) return null;
  son.joylar = J.map(j => ({ nom: j.nom, izMs: j.izMs, get holat() { return j.holat; }, get ms() { return j.ms; } }));
  const ichida = (j, x, y, k = 0) => Math.abs(x - j.markaz[0]) < j.radius + k && Math.abs(y - j.markaz[1]) < j.radius + k;
  // radiusdan tashqaridagi nuqta uchun modul umuman chaqirilmaydi: joylar soni ko'paysa ham g'ildirak hisobi sekinlashmaydi
  const biri = nom => (x, y) => { for (const j of J) if (j.iz[nom] && ichida(j, x, y) && j.iz[nom](x, y)) return true; return false; };
  return { J,
    devorlar: J.flatMap(j => j.iz.devorlar || []), ustunlar: J.flatMap(j => j.iz.ustunlar || []), daraxtsiz: biri('daraxtsiz'), otsiz: biri('otsiz'),
    yer(x, y) { for (const j of J) if (j.m.yer && j.holat !== 'xato' && ichida(j, x, y)) { const z = j.m.yer(x, y); if (z) return z; } return null; } };
}

// Shaklni videokartaga oldindan yuborish: birinchi ko'ringan kadr cho'zilmasin. 1 x 1 nuqtaga, eng sodda material bilan
const YUB = new THREE.MeshBasicMaterial({ colorWrite: false, depthTest: false, depthWrite: false }); let yubRt = null;
export function shaklYubor(renderer, o) {
  if (!yubRt) { yubRt = [new THREE.Scene(), new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })]; yubRt[0].matrixWorldAutoUpdate = false; }
  const [s, k, rt] = yubRt, e = renderer.getRenderTarget(), f = o.frustumCulled, v = o.visible, ac = renderer.autoClear; s.children = [o]; s.overrideMaterial = YUB; o.frustumCulled = false; o.visible = true; renderer.autoClear = false;
  try { renderer.setRenderTarget(rt); renderer.render(s, k); } finally { s.children = []; o.frustumCulled = f; o.visible = v; renderer.autoClear = ac; renderer.setRenderTarget(e); }
}

// O: { renderer, xom, asl, par, ulash, havo, heightAt, yodgor, uLed, yig, nafas, xotiraBosh, qosh(guruh), ol(eskilar) }. qosh va ol: oyin.js dagi soya va turg'un ro'yxatlar
export function joyQuruvchi(JJ, O) {
  if (!JJ) return { yaqini: async () => false, bosh: async () => false, J: [] };
  const { J } = JJ, uzoq = (j, p) => Math.hypot(j.markaz[0] - p[0], j.markaz[1] - p[1]); let band = null;
  const qur = async j => {
    const t0 = performance.now(); j.holat = 'qurilmoqda';
    try {
      const r = await j.m.qur({ THREE, xom: O.xom, asl: O.asl, renderer: O.renderer, ulash: O.ulash, par: O.par, havo: O.havo, nafas: O.nafas, heightAt: O.heightAt }), g = r.guruh; if (r.led) r.led.u = O.uLed;      // shader yig'ilishidan oldin: chiroq kuchi ko'chaniki bilan bitta son
      g.name = g.name || 'joy_' + j.nom; g.userData.kechroq = true; g.visible = false; g.updateMatrixWorld(true); O.qoshYashirin(g); O.xotiraBosh(g); await O.nafas();
      O.yig.shoshilinch++; try { const n0 = O.yig.q.length; O.yig.qosh(g, { hammasi: true, avval: true }); await O.yig.kut(O.yig.q.slice(0, O.yig.q.length - n0), 90); } finally { O.yig.shoshilinch--; }
      const rasm = new Set(), shakl = []; g.traverse(o => { if (!o.material) return; if (o.geometry) shakl.push(o); for (const m of [].concat(o.material)) for (const k in m) { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture && t.version > 0 && t.image) rasm.add(t); } });
      for (const t of rasm) { O.renderer.initTexture(t); await O.nafas(true); } for (const o of shakl) { shaklYubor(O.renderer, o); await O.nafas(true); }
      const eski = j.m.eskisi ? j.m.eskisi({ yodgor: O.yodgor, xom: O.xom }) || [] : []; O.almash(g, eski, j); j.holat = 'tayyor'; j.son = r.son; j.ms = Math.round(performance.now() - t0);
    } catch (x) { j.holat = 'xato'; console.error(`Joy qurilmadi, eski ko'rinish qoladi: ${j.nom}`, x); }
  };
  const tanla = async (p, shart) => { if (band) return false; const j = J.filter(j => j.holat === 'kutadi' && shart(j)).sort((a, b) => uzoq(a, p) - uzoq(b, p))[0]; if (!j) return false; band = qur(j); try { await band; } finally { band = null; } return true; };
  return { J, yaqini: p => tanla(p, j => uzoq(j, p) < j.yaqin), bosh: p => tanla(p, j => uzoq(j, p) < 1500), kut };
}
