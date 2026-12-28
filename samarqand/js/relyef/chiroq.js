// js/sifat3/chiroq.js ning relyefli o'rinbosari. Ustunlar asl koddagidek qo'yiladi; farqi ikkita: halqaning tor burilishlaridagi to'qqiztasi suriladi (SURILDI) va kechki nur tuzatiladi.
// Asl shaharda nur (city.js, buildLamps) data.js dagi ro'yxat nuqtasida turadi. Ustun esa joyi band bo'lsa 1,8-4 m suriladi yoki umuman qo'yilmaydi, mahallada oraliqlari ham har xil
// (nur 58 m, simyog'och 34 m): kechqurun nur havoda ustunsiz osilib turardi. Endi har nur haqiqatda qo'yilgan ustunning chirog'ida turadi, yerdagi yorug' dog' ham o'sha chiroqning tagida.
// Mahallada har ikkinchi simyog'och yonadi (TAXMIN: qaysi biri yonishini bilmaymiz, soni asl shahardagiga yaqin). Kunduzi nur qurilmaydi, bu yerda ham hech narsa qilinmaydi.
import * as THREE from 'three';
import { BOUNDS, WIDTH } from '../util.js';
import { chiroqQur as ASL } from '../sifat3/chiroq.js?asl=1';
import { USTUN } from './nusxa.js';
import { TUN } from './city.js';
import { heightAt } from './terrain.js';
import { DARVOZA } from './masjid.js';

// Chiroqning ustundagi joyi (sifat3/chiroq.js dagi shaklning o'z o'qida: x yo'lga qarab, y tepaga), nurning kattaligi, yerdagi dog'ning radiusi (m) va kuchi.
const CHIROQ = { katta: [1.68, 8.68, 4.2, 18, 0.8], ikkinchi: [1.68, 8.68, 3.6, 13, 0.75], fonus: [0, 3.46, 2.6, 9, 0.7], sim: [1.04, 6.50, 2.8, 10, 0.45] };
const ORALIQ = 50;                                                      // m: mahallada shundan yaqin simyog'och yonmaydi (qatorda 34 m, demak har ikkinchisi)
export const NUR = { ustun: 0, nur: 0, oldin: 0 };

// ---------- halqadagi ustunlar ----------
// Ustunning joyi xaritadan emas, asl koddagi qoidadan (yo'l chetidan 0,75-1,3 m, har 34 m da), shuning uchun surilsa bo'ladi. Kulolon halqasining tor burilishlarida (radiusi 12 m dan kam)
// tashqi tomonda, yo'l chetiga 2 m dan yaqin turgani burilishning ichki tomoniga o'tkazilgan: burilishdan keng chiqqan mashina chetdan 10 m gacha chiqib ketadi (E ning o'lchovi, 80 yurish).
// Burilishdan oldin turgan ikkitasi o'z tomonida 2,75 m ga chekingan. [eski x, y, yangi x, y, ustundan yo'lga yo'nalish]; yangisi yo'q: olib tashlanadi (yonidagidan 2,7 m da turgan takror).
// Jadval oldindan hisoblangan: halqa o'zgarsa, qaytadan hisoblanadi.
const SURILDI = [
  [-139.41, -220.59, -144.00, -225.59, -0.451, 0.893], [-420.28, -746.18, -420.53, -747.19, 0.245, 0.969], [-308.75, -644.32, -323.57, -638.83, 0.955, -0.295],
  [-470.69, -305.43, -459.05, -294.69, -0.776, -0.631], [-468.58, -307.11], [-376.22, -635.54, -376.55, -643.79, 0.072, 0.997],
  [-576.86, -524.38, -577.41, -522.46, 0.274, -0.962], [-511.20, -696.39, -518.59, -692.71, 0.888, -0.460], [-511.16, -663.28, -512.66, -677.48, 0.993, 0.121]];
const SIM_X = [-0.52, 0, 0.52, 0.12], SIM_Y = [7.62, 7.62, 7.62, 6.95], BOLAK = 7;      // simlarning ustundagi joyi, bir oraliqdagi bo'laklar soni: sifat3/chiroq.js dagidek
export const KOCHDI = { ustun: 0, oraliq: 0, topilmadi: [] };
const uchi = (m, k, v = new THREE.Vector3()) => v.set(SIM_X[k], SIM_Y[k], 0).applyMatrix4(m);

function ustunSur(c, daraxtlar) {
  const sim = [];
  for (const [ex, ey, x, y, tx, ty] of SURILDI) {
    let u = null, i = -1; for (const tur in USTUN) { const q = USTUN[tur]; for (let k = 0; k < q.n && !u; k++) if (Math.hypot(q.M[k * 16 + 12] - ex, q.M[k * 16 + 14] + ey) < 0.1) { u = q; i = k; } if (u) { u.tur = tur; break; } }
    const o = daraxtlar.findIndex(q => q[6] === 'ustun' && Math.hypot(q[0] - ex, q[1] - ey) < 0.1); if (!u || o < 0) { KOCHDI.topilmadi.push([ex, ey]); continue; }
    const M = u.M.subarray(i * 16, i * 16 + 16), eski = new THREE.Matrix4().fromArray(M); KOCHDI.ustun++;
    if (x === undefined) { for (let k = 0; k < 11; k++) M[k] *= 1e-4; daraxtlar.splice(o, 1); continue; }
    const asos = (a, b) => { const n = Math.hypot(a, b); a /= n; b /= n; return new THREE.Matrix4().makeBasis(new THREE.Vector3(a, 0, -b), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b, 0, a)); };
    const yangi = asos(tx, ty).multiply(asos(M[0], -M[2]).invert()).multiply(eski.clone().setPosition(0, 0, 0)).setPosition(x, heightAt(x, y), -y);      // egilishi va kattaligi o'zida qoladi
    yangi.toArray(M); u.x[i] = x; u.z[i] = -y; daraxtlar[o][0] = x; daraxtlar[o][1] = y; if (u.tur === 'sim') sim.push({ bosh: uchi(eski, 1), yangi });
  }
  // simlar: surilgan ustunga bog'langan oraliqlar qaytadan tortiladi (chetdagi ikki sim chalishsa, uchlari almashadi)
  const s = c.guruh.children.find(q => q.name === 'chiroq2-simlar'); if (!s) return; const A = s.geometry.attributes.position, V = (k, uch) => new THREE.Vector3().fromBufferAttribute(A, k * BOLAK * 2 + (uch ? BOLAK * 2 - 1 : 0));
  for (let k = 0; k < A.count / (BOLAK * 2); k += 4) {
    const a = sim.find(q => q.bosh.distanceTo(V(k + 1, 0)) < 0.05), b = sim.find(q => q.bosh.distanceTo(V(k + 1, 1)) < 0.05); if (!a && !b) continue; KOCHDI.oraliq++;
    const P = [0, 1, 2, 3].map(j => a ? uchi(a.yangi, j) : V(k + j, 0)), Q = [0, 1, 2, 3].map(j => b ? uchi(b.yangi, j) : V(k + j, 1));
    if (P[0].distanceTo(Q[2]) + P[2].distanceTo(Q[0]) < P[0].distanceTo(Q[0]) + P[2].distanceTo(Q[2])) [Q[0], Q[2]] = [Q[2], Q[0]];
    for (let j = 0; j < 4; j++) {
      const L = P[j].distanceTo(Q[j]), osil = L * L * (j === 3 ? 0.00075 : 0.0005);
      for (let i = 0; i < BOLAK * 2; i++) { const t = (i + 1 >> 1) / BOLAK; A.setXYZ((k + j) * BOLAK * 2 + i, P[j].x + (Q[j].x - P[j].x) * t, P[j].y + (Q[j].y - P[j].y) * t - osil * 4 * t * (1 - t), P[j].z + (Q[j].z - P[j].z) * t); }
    }
  }
  A.needsUpdate = true;
}

export function chiroqQur(p) {
  const c = ASL(p); if (p.daraxtlar && !/[?&]ustun=0/.test(location.search)) ustunSur(c, p.daraxtlar);      // &ustun=0: surilmagan holati (solishtirish va jadvalni qayta hisoblash uchun)
  if (p.daraxtlar) p.daraxtlar.push(...DARVOZA.doira);                    // masjid hovlisining darvozasi ham mashinani to'xtatadi (masjid.js); ustunlar qo'yilgandan keyin qo'shiladi, joyiga ta'sir qilmaydi
  if (!TUN.nur) return c;
  const L = []; let ox = 1e9, oz = 1e9;
  for (const tur of ['katta', 'fonus', 'sim']) {
    const u = USTUN[tur]; if (!u) continue;
    for (let i = 0; i < u.n; i++) {
      const M = u.M.subarray(i * 16, i * 16 + 16), T = CHIROQ[tur === 'katta' && Math.hypot(M[4], M[5], M[6]) < 0.95 ? 'ikkinchi' : tur]; NUR.ustun++;
      if (tur === 'sim') { if (Math.hypot(M[12] - ox, M[14] - oz) < ORALIQ) continue; ox = M[12]; oz = M[14]; }
      L.push([M[0] * T[0] + M[4] * T[1] + M[12], M[1] * T[0] + M[5] * T[1] + M[13], M[2] * T[0] + M[6] * T[1] + M[14], T]);
    }
  }
  const g = TUN.nur.geometry; NUR.oldin = g.attributes.position.count; NUR.nur = L.length;
  g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(q => q.slice(0, 3)), 3)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(L.map(q => q[3][2]), 1));
  // yerdagi iliq dog'lar: terrain.js dagi rasm qaytadan chiziladi, yodgorliklarning yoritgichlari (k = 3) joyida qoladi
  const t = p.env.groundMat && p.env.groundMat.emissiveMap; if (!t || !t.image || !t.image.getContext) return c;
  const w = t.image.width, es = w / WIDTH, x = t.image.getContext('2d'), sp = document.createElement('canvas'), n = sp.width = sp.height = 64, sx = sp.getContext('2d'), sg = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
  sg.addColorStop(0, 'rgba(255,198,124,1)'); sg.addColorStop(0.35, 'rgba(255,180,100,0.5)'); sg.addColorStop(1, 'rgba(255,160,80,0)'); sx.fillStyle = sg; sx.fillRect(0, 0, n, n);
  const dog = (X, Y, r, kuch) => { x.globalAlpha = kuch; x.drawImage(sp, (X - BOUNDS.minX - r) * es, (BOUNDS.maxY - Y - r) * es, r * 2 * es, r * 2 * es); };
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, w, t.image.height); x.globalCompositeOperation = 'lighter';
  for (const l of TUN.royxat) if (l.k === 3) dog(l.x, l.y, 44, 0.6);
  for (const q of L) dog(q[0], -q[2], q[3][3], q[3][4]);
  x.restore(); t.needsUpdate = true;
  return c;
}
