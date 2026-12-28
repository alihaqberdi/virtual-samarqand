// Virtual Samarqand: mashinaning tagi. mashinalar/<kalit>_tag.glb o'yinchining mashinasiga qo'shiladi: yonboshlaganda motor, kardan, ko'prik, truba ko'rinadi.
// 'model' dan keyin ulanadi. Tag `kuzov` tuguniga tushadi (kuzov bilan birga og'adi), masshtab 1, siljitish va burish yo'q.
// Fayl mashinaning o'zi bilan bir xil tartibda olinadi (model.js, oyin.model.glb): uzilgan so'rov 0,3 va 1 s dan keyin qaytariladi. Baribir kelmasa mashina tagsiz yuraveradi,
// tag esa TAG_KEYIN oralig'ida orqa fonda yana so'raladi.
import { kochaOl } from './kocha-rang.js';

export const TAG = { damas: 'damas_tag.glb' };      // qaysi mashinaning tagi bor
export const TAG_KEYIN = [4, 10, 20, 40];           // s: orqa fondagi urinishlar orasi

export async function ula(oyin) {
  const taglar = new Map(), son = { urinish: 0, qoyildi: 0 };      // taglar: kalit -> yuklanayotgan yoki yuklangan tag. Har mashinaga bitta: mashina almashsa, yangi kuzovga ko'chadi. Yiqilgani saqlanmaydi
  let kutmoqda = null, nechanchi = 0;
  async function ol(kalit) {
    const tag = await oyin.model.glb(TAG[kalit]); tag.name = kalit + '_tag_guruh';
    const KO = kochaOl(oyin.shahar); if (KO) KO.boya(kalit, tag);      // yangi ko'cha ko'rinishi: bo'yog'i mashinaniki bilan bir
    tag.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; oyin.shahar.env.reg(o.material); } });
    return tag;
  }
  function keyinroq(x) {
    if (kutmoqda) return; if ((x && x.yoq) || nechanchi >= TAG_KEYIN.length) { console.warn("Mashinaning tagi qo'yilmadi", x); return; }      // yoq: fayl serverda yo'q, so'rayverishdan foyda yo'q
    kutmoqda = setTimeout(() => { kutmoqda = null; qoy(); }, TAG_KEYIN[nechanchi++] * 1000);
  }
  async function qoy() {
    const { kalit, obj, malumot } = oyin.model;
    if (!TAG[kalit] || !malumot.model) return;      // tagi chizilmagan mashina, yoki model hali kelmay o'rniga quti turibdi (kelganda «model» hodisasi yana chaqiradi)
    if (!taglar.has(kalit)) { son.urinish++; taglar.set(kalit, ol(kalit)); }
    try {
      const tag = await taglar.get(kalit); nechanchi = 0;
      if (oyin.model.obj === obj) { (obj.getObjectByName('kuzov') || obj).add(tag); son.qoyildi++; }      // yuklanguncha mashina almashgan bo'lsa, qo'yilmaydi
    } catch (x) { taglar.delete(kalit); keyinroq(x); }
  }
  oyin.hodisa.on('model', qoy);
  await qoy();
  return { holat: () => ({ ...son, kutmoqda: !!kutmoqda }) };
}