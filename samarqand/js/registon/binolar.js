// Registonning uch madrasasi: yangi, haqiqiy hajmli shakl. Naqsh naqsh.js dan (naqsh.mat), joyi va o'lchami sites.F dan.
//   const B = await binolarQur({ sites, city, naqsh, daraja: 'yuqori' | 'yengil', yoqilgan: TAYYOR, supa: SUPA });
//   -> { guruh, iz, doira, son: { uchburchak, chaqiriq } }
import * as THREE from 'three';
import { Yigma } from './shakl-yigish.js';
import { sherdor } from './shakl-sherdor.js';
import { ulugbek } from './shakl-ulugbek.js';
import { tillakori } from './shakl-tillakori.js';

// Tugagan binolar: o'yin faqat shularni yangisidan chizadi, qolgani eski holda turadi
export const TAYYOR = ['sherdor', 'ulugbek', 'tillakori'];
const QUR = { sherdor: [sherdor, 'sherdor'], ulugbek: [ulugbek, 'ulughbek'], tillakori: [tillakori, 'tillakori'] };
// Yengil daraja: material (chizish buyrug'i) kam bo'lsin: uchala binoga 17 ta (maydonga 8, jami chegara 25). Kalit: qoladigan material, ro'yxat: o'rniga shu qo'yiladiganlari
const YENGIL = { 'gisht': ['gisht-eski', 'muqarnas', 'tilla', 'eshik'], 'izora': ['zina', 'maydon-gisht'], 'ravoq-ichi': ['panjara', 'ravoq-tillakori', 'ravoq-ulugbek'], 'gumbaz-silliq': [], 'hoshiya-keng': ['muqarnas-koshin', 'boyin-sherdor', 'boyin-tillakori', 'timpan-hujra', 'belbog-oq'], 'hoshiya-tor': ['hoshiya-yulduz', 'hoshiya-belgi', 'arqon-koshin', 'arqon-oqqora'], 'hoshiya-kufiy-och': ['hoshiya-kufiy', 'hoshiya-zanjir', 'hoshiya-kufiy-t', 'hoshiya-toqima', 'hoshiya-rombcha'], 'lavha-1': ['lavha-3', 'lavha-5', 'lavha-7', 'lavha-u1'], 'lavha-2': ['lavha-4', 'lavha-6', 'lavha-u2', 'ravoq-yon'], 'bannai-minora': ['minora-ulugbek', 'minora-tillakori'], 'bannai-sherdor': ['bannai-ulugbek', 'hoshiya-romb', 'hoshiya-iks', 'ustun-burama', 'bannai-siyrak'], 'bannai-tillakori': ['hoshiya-nishon', 'ustun-gulli', 'hoshiya-chorsu'] };
// Yuqori daraja: ko'rinishi deyarli bir xil, uchburchagi kam naqshlar bitta buyruqqa yig'iladi
const YUQORI = { 'gisht': ['gisht-eski'], 'lavha-2': ['lavha-3'], 'lavha-1': ['lavha-5'], 'hoshiya-rombcha': ['hoshiya-iks'], 'minora-ulugbek': ['bannai-minora'], 'hoshiya-tor': ['hoshiya-yulduz'], 'bannai-ulugbek': ['bannai-sherdor'] };

export async function binolarQur({ sites, naqsh, daraja = 'yuqori', yoqilgan = ['ulugbek', 'sherdor', 'tillakori'], supa = {} }) {
  const guruh = new THREE.Group(), Y = new Yigma(naqsh, daraja), iz = [], doira = []; guruh.name = 'registon-binolar'; const J = daraja === 'yengil' ? YENGIL : YUQORI; for (const m in J) if (Y.nomlar.has(m)) for (const e of J[m]) Y.almash[e] = m;
  for (const nom of yoqilgan) { const q = QUR[nom]; if (!q) continue; const r = q[0](Y, sites.F[q[1]], { supa: supa[nom] || 0 }); iz.push(...r.iz); doira.push(...r.doira); }
  return { guruh, iz, doira, son: Y.chiq(guruh) };
}