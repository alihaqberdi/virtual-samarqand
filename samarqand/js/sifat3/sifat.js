// Shahar sifati 3: tayyor qurilgan Mini Samarqand sahnasini haydovchi ko'ziga yaxshilaydi. Joy, o'lcham va balandlik o'zgarmaydi.
// Bor fayllarga tegmaydi: chaqirilmasa shahar avvalgidek qoladi. Chaqirish (oyin/js/shahar.js, shaharQur ning return idan oldin, birinchi chizishgacha):
//   await (await import('../../samarqand/js/sifat3/sifat.js')).oshir({ renderer, scene, camera, env, city, sites, lamps, daraxtlar }, { sifat: 3 });
// Kerakli maydonlar: scene, env (reg, groundMat, U), city, sites. renderer: tekstura aniqligi undan olinadi. daraxtlar: shaharQur dagi ro'yxat; berilsa
// yangi ustunlar unga qo'shiladi va mashinani to'xtatadi, berilmasa ustunlar chizilmaydi (ko'ringan narsa haqiqiydek ishlashi shart).
// Har bir qism alohida o'chiriladi: oshir(S, { sifat: 3, chiroq: false }). Bitta qism xato bersa, qolganlari baribir ishlaydi (konsolda ogohlantirish).
// Qor: oshir(S, { sifat: 3, qor: 1 }). Kun vaqti (vaqtQoy) shundan keyin qo'yilishi kerak: bulutli osmonning aksi ham o'shanda olinadi.
import { yuzaTekstura } from './yuza.js';
import { yolQur, kesmalarQur } from './yol.js';
import { yerYangila } from './yer.js';
import { soyaRangi, osmonTuzat } from './yoruglik.js';
import { chiroqQur } from './chiroq.js';
import { binolarQur } from './nusxa.js';
import { binoQur } from './bino.js';
import { daraxtQur } from './daraxt.js';
import { devorQur } from './devor.js';

export const SOZLAMA = {
  yol: true, yer: true, osmon: true, chiroq: true, bino: true, daraxt: true, devor: true,
  bulut: 0.5,             // 0..1: baland yengil bulutlar
  soyaOqi: 0.55,          // soyadagi ko'k tus shuncha ulushga oqqa yaqinlashadi (0: avvalgidek)
  soyaKuchi: 1.15,        // soyadagi yorug'lik shuncha barobar
  qor: 0,                 // 0..1: qor (qor.js). 0 bo'lsa hech narsa o'zgarmaydi va fayli yuklanmaydi
  qish: false,            // yalang'och daraxtlar (qish.js), faqat qor bilan
  asfaltDona: false,      // asfaltning mayda donasi va yoriqlari: o'yinda `yaqin` moduli chizadi, shuning uchun o'chiq
};

// city.js dagi buildRoads guruhi: hamma bo'lagi yerga yopishgan (depthWrite yo'q) va chizish tartibi 2-9.
const eskiYolmi = o => o.isGroup && o.children.length > 0 && o.children.every(m => m.isMesh && m.renderOrder >= 2 && m.renderOrder <= 9 && m.material.polygonOffset && m.material.depthWrite === false);

// saqla: eski yo'l o'chirilmaydi, faqat yashiriladi (sinovda oldin va keyin solishtirish uchun)
export async function oshir(S, { sifat = 3, saqla = false, ...boshqa } = {}) {
  if (!(sifat >= 2)) return null;
  const soz = { ...SOZLAMA, ...boshqa }, { scene, env, city, sites, renderer, daraxtlar } = S, t0 = performance.now(), R = { sifat, soz, ms: {}, son: {}, xato: {} }, yurgiz = [];
  const qism = (nom, f) => { if (soz[nom] === false) return null; const t = performance.now(); try { return f(); } catch (x) { R.xato[nom] = String(x && x.message || x); console.warn(`shahar sifati: "${nom}" yoqilmadi`, x); return null; } finally { R.ms[nom] = +(performance.now() - t).toFixed(1); } };

  const tYuza = qism('tekstura', () => yuzaTekstura(renderer ? renderer.capabilities.getMaxAnisotropy() : 8));
  const kesmalar = qism('kesmalar', () => kesmalarQur(city, sites));
  qism('yol', () => {
    const eski = scene.children.find(eskiYolmi) || null, y = yolQur({ env, city, sites, tYuza, tYer: env.groundMat.map, asfaltDona: soz.asfaltDona, kesmalar });
    scene.add(y.group); R.yol = y.group; R.eskiYol = eski; R.chorraha = y.chorraha; R.son.yol = y.son;
    if (!eski) return;
    if (saqla) eski.visible = false;
    else { scene.remove(eski); for (const m of eski.children) { m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }
  });
  qism('yer', () => yerYangila(env, tYuza));
  qism('osmon', () => { R.son.osmon = osmonTuzat(scene, tYuza, soz.bulut); soyaRangi(soz.soyaOqi, soz.soyaKuchi); });
  const binoda = qism('binoda', () => binolarQur(city));
  if (daraxtlar) qism('chiroq', () => { const c = chiroqQur({ env, city, sites, kesmalar, binoda, daraxtlar }); scene.add(c.guruh); R.chiroq = c.guruh; R.son.chiroq = c.son; yurgiz.push(c.yangila); });
  qism('bino', () => { const b = binoQur({ env, city, sites, kesmalar, binoda }); scene.add(b.guruh); R.bino = b.guruh; R.son.bino = b.son; yurgiz.push(b.yangila); });

  qism('devor', () => { R.son.devor = devorQur({ env, tYuza }); });
  qism('daraxt', () => { const d = daraxtQur({ scene, env, tYuza, renderer }); if (!d) return; scene.add(d.tor); R.daraxt = d; R.son.daraxt = d.son; yurgiz.push(d.yangila); });

  // Qor oxirida: shu paytgacha qurilgan hamma materialga qo'shiladi. R.qor.qoy(0..1): o'yin ichida o'zgartirish.
  if (soz.qor > 0) { const Q = await import('./qor.js').catch(x => { R.xato.qor = String(x); return null; }); if (Q) qism('qorQism', () => { R.qor = Q.qorQur({ scene, renderer, env, tYuza, yolGuruh: R.yol, tojlar: R.daraxt ? R.daraxt.tojMat : [], kuch: Math.min(1, soz.qor) }); yurgiz.push(R.qor.yurgiz); }); }

  // Qish: qor kunida bargli daraxtlar yalang'och shoxli (qish.js). Faqat qor bilan birga va qish: true berilganda yuklanadi.
  if (soz.qor > 0 && soz.qish) { const W = await import('./qish.js').catch(x => { R.xato.qish = String(x); return null; }); if (W) qism('qishQism', () => { R.qish = W.qishQur({ scene, renderer, env, city, sites, tYuza, R }); if (R.qish && R.qish.yurgiz) yurgiz.push(R.qish.yurgiz); }); }

  // Kameraga yaqin nusxalar har kadr boshida yangilanadi (sahnaning o'z chaqirig'i, o'yin sikliga tegmaydi).
  if (yurgiz.length) {
    const eski = scene.onBeforeRender;
    scene.onBeforeRender = function (r, s, c, ...q) { eski.call(this, r, s, c, ...q); const e = c.matrixWorld.elements; for (const f of yurgiz) f(e[12], e[14]); };
  }
  R.ms.jami = +(performance.now() - t0).toFixed(1);
  scene.userData.sifat = R;
  return R;
}
