// Relyef ma'lumotining majburiy muallif yozuvi. Matnning o'zi relyef2.bin boshida (RELYEF.litsenziya).
// Balandlik fayli ishlatilgan har sahifada o'zi chiqadi: sahifaga hech narsa yozilmaydi, esdan ham chiqmaydi. "© OpenStreetMap hissadorlari" yozuvi joyida qoladi,
// yoniga "Manbalar" qo'shiladi, bosilganda to'liq matn ochiladi. Yozuvi yo'q sahifada (#manba topilmasa) o'zi yasaydi.
import { RELYEF } from './relyef.js';

if (RELYEF.bor && typeof document !== 'undefined' && !document.getElementById('manbalar')) {
  const el = (tur, xos = {}, ...ich) => { const e = document.createElement(tur); for (const k in xos) e.setAttribute(k, xos[k]); e.append(...ich); return e; };
  const osm = () => el('span', {}, '© ', el('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, 'OpenStreetMap'), ' hissadorlari');
  document.head.append(el('style', {}, `
    #manba-tugma { font: inherit; color: inherit; background: none; border: 0; padding: 0; text-decoration: underline; cursor: pointer; }
    #manbalar { position: fixed; left: 14px; bottom: 34px; z-index: 30; width: min(440px, calc(100vw - 28px)); padding: 12px 16px 14px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.16);
      background: #0a1226; color: #f4f0e6; font: 13px/1.45 "Segoe UI", system-ui, sans-serif; }
    #manbalar[hidden] { display: none; }
    #manbalar b { display: block; margin-top: 8px; } #manbalar b:first-child { margin-top: 0; }
    #manbalar p { margin: 2px 0 0; color: rgba(244, 240, 230, 0.8); } #manbalar a { color: inherit; }`));
  let joy = document.getElementById('manba');
  if (!joy) { joy = el('div', { id: 'manba', style: 'position:fixed;left:14px;bottom:10px;font:12px "Segoe UI",system-ui,sans-serif;color:rgba(244,240,230,0.72)' }, osm()); document.body.append(joy); }
  const tugma = el('button', { id: 'manba-tugma', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'manbalar' }, 'Manbalar');
  const oyna = el('div', { id: 'manbalar', role: 'note', hidden: '' },
    el('b', {}, "Ko'chalar, binolar va suvlar"), el('p', {}, osm()),
    el('b', {}, 'Yer balandligi'), el('p', { lang: 'en' }, RELYEF.litsenziya + '.'), el('p', {}, "Ma'lumot o'zgartirilgan: uy va daraxtlar olib tashlangan, ko'chalar tekislangan."));
  joy.append(' · ', tugma); document.body.append(oyna);
  const och = v => { oyna.hidden = !v; tugma.setAttribute('aria-expanded', String(v)); };
  tugma.addEventListener('click', () => { och(oyna.hidden); tugma.blur(); });      // blur: aks holda probel (qo'l tormozi) tugmani qayta bosadi
  document.addEventListener('pointerdown', e => { if (!oyna.hidden && !oyna.contains(e.target) && e.target !== tugma) och(false); });
}
