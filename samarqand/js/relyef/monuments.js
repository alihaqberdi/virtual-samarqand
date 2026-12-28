// js/monuments.js ning relyefli o'rinbosari: yodgorliklar va maydon to'shamasi o'z joyining balandligiga ko'tariladi. Asl fayl `?asl=1` bilan chaqiriladi va o'zgarmaydi.
// Yodgorliklar tagi relyef.bin da tekis qilingan (`joy` ro'yxati), shuning uchun butun guruh bitta songa ko'tariladi.
import { planSites as reja, yodgorliklarBolib } from './monuments-bol.js';
import { heightAt } from './terrain.js';
import { gumbazsiz } from './masjid.js';
import { maqbaralar } from './maqbara.js';
import { guramirTuzat } from './guramir.js';
import { registonDevor } from './registon-devor.js';
import { bolib, birdan } from './relyef.js';

export const planSites = reja;

function* qur(city, sites, tx, env, minor) {
  const root = yield* yodgorliklarBolib(city, sites, tx, env, gumbazsiz(minor));      // masjidlarning tasodifiy gumbazi olib tashlangan (masjid.js)
  // Asl kod tekis yer deb qo'yganlari: o'z joyiga surilgan va balandligi 0 (bino) yoki 0,07 (to'shama). Hazrati Xizr, Karimov va Shohi Zinda balandlikni o'zi heightAt dan oladi.
  for (const o of root.children) {
    const p = o.position; if (p.x === 0 && p.z === 0) continue;
    if (p.y === 0 || p.y === 0.07) { p.y += heightAt(p.x, -p.z); o.updateMatrix(); }
  }
  yield; maqbaralar(root, sites, env); yield;                                              // Oqsaroy va Ruhobod suratga qarab qayta chizilgan (maqbara.js)
  guramirTuzat(root, sites, tx); yield;                                             // Go'ri Amir: minoralar tepasi tekis, hovli devori past (guramir.js)
  registonDevor(root, sites, tx, env);                                       // Registon madrasalarining ko'cha tomoni tekis, naqshli (registon-devor.js)
  return root;
}
export function buildMonuments(...a) { return birdan(qur(...a)); }
buildMonuments.bol = (...a) => bolib(qur(...a));      // xuddi shu natija, har binodan keyin brauzerga navbat beriladi (kuchsiz noutbukda 0,45 s qotmasin)
