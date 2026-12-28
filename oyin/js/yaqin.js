
// Yaqin izlar (tezlik hissi): mashina atrofidagi yo'l qoplamasi. Ikki qatlam, har biri bitta InstancedMesh va alohida o'chiriladi:
// - izlar: yoriq, yamoq, moy dog'i, lyuk, barg, tosh, chang. Joyi va turi katak raqamidan hisoblanadi: qaytib kelinsa o'sha iz o'sha yerda turadi;
// - donador: asfaltning mayda donasi va dog'lari, faqat yaqinda (shahar teksturasi yaqindan xira, unda ko'z ilinadigan narsa yo'q).
// Shahar fayllariga tegilmaydi: yo'l bor-yo'qligi T.yolda() dan, yo'nalishi yo'lakdan olinadi.
// Asfalt izlari (yamoq, smola, moy, yoriq, lyuk, dona) faqat mashina yo'lida, sinfi 0-4 (asfaltQur, pastda). Piyodalar plitkasida faqat barg.
import * as THREE from 'three';
import { heightAt } from '../../samarqand/js/terrain.js';
import { kabinaQur } from './kabina.js';       // haydovchi o'rnidan ko'rinish (V)

export const YAQIN = {
  yoniq: true,            // false: izlar chizilmaydi
  katak: 1.7,             // m: har shunday katakda ko'pi bilan bitta iz
  borligi: 0.8,           // katakda iz bo'lish ehtimoli
  yonda: [4.5, 9, 0.4],   // mashina yo'lining ikki yonida 4,5 m gacha hammasi ko'rinadi, 9 m dan narida shu ulushi: keng yo'lda ham izlar mashinaga yaqin tursin
  radius: 42, oldinga: 12, // m: doira radiusi; markazi mashinadan shuncha oldinda
  sonish: 0.72,           // radiusning shu ulushidan keyin izlar asta so'nadi: chetda birdan paydo bo'lmasin
  balandlik: 0.146,       // m: yerdan (yo'l qoplamasi 0,14)
  kuch: 1,                // hamma izning ko'rinishi (0..1)
  // ulush: tanlanish og'irligi; en, boy: m (eng kichigi, eng kattasi); rasm: atlas kataklari; yol: 1 yo'l bo'ylab, 2 yo'lga ko'ndalang yotadi (faqat yo'lak yonida)
  tur: {
    kesma: { ulush: 7, en: [2.6, 3.6], boy: [0.6, 0.95], rasm: [15], yol: 2 },       // quvur o'tkazib yamalgan ko'ndalang tasma
    chok: { ulush: 12, en: [2.6, 3.8], boy: [0.5, 0.8], rasm: [14], yol: 2 },         // smola quyilgan ko'ndalang yoriq
    yamoq: { ulush: 17, en: [1.0, 2.1], boy: [0.8, 1.5], rasm: [4, 5], yol: 1 },
    yoriq: { ulush: 17, en: [1.2, 2.2], boy: [1.1, 2.0], rasm: [0, 1, 2, 3] },
    moy: { ulush: 15, en: [0.7, 1.5], boy: [0.7, 1.5], rasm: [6, 7] },
    lyuk: { ulush: 0.7, en: [0.78, 0.78], boy: [0.78, 0.78], rasm: [8], yol: 1, orta: 4 },      // qopqog'i 0,62 m (rasmda atrofidagi halqasi bilan 0,78); yo'lak o'rtasidan 4 m gacha: 100 m ko'chaga 1-2 ta
    barg: { ulush: 14, en: [0.8, 1.4], boy: [0.8, 1.4], rasm: [9, 10], plitkada: true },      // plitkada: piyodalar yo'lagida ham chiqadi
    tosh: { ulush: 11, en: [0.7, 1.3], boy: [0.7, 1.3], rasm: [11, 12] },
    chang: { ulush: 4, en: [1.4, 2.4], boy: [0.8, 1.4], rasm: [13], yol: 1 },
  },
  // Donador qatlam: takror: tekstura shuncha metrda qaytadi; radius: shundan narida ko'rinmaydi; sonish: radiusning shu ulushidan so'na boshlaydi
  dona: { yoniq: true, kuch: 0.5, takror: 2.7, radius: 19, sonish: 0.35, katak: 1, oldinga: 4, balandlik: 0.143 },
};

const tasodif = u => () => { u |= 0; u = u + 0x6D2B79F5 | 0; let t = Math.imul(u ^ u >>> 15, 1 | u); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const urug = (i, j) => Math.imul(i * 73856093 ^ j * 19349663, 2654435761) | 0;
let jonli = null;         // ula() dan keyin: sinov va tekshiruv uchun

// ---------- atlas: 4 × 4 katak, hammasi kod bilan chiziladi ----------
const KATAK_PX = 256;
export function atlasChiz() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), P = KATAK_PX, r = tasodif(361); c.width = c.height = P * 4;
  const joy = (n, fn) => { g.save(); g.translate((n % 4) * P, Math.floor(n / 4) * P); g.beginPath(); g.rect(4, 4, P - 8, P - 8); g.clip(); fn(); g.restore(); };
  const or = (a, b) => a + (b - a) * r();
  // Yoriq: sinib-sinib boradigan ingichka chiziq, yonida shoxlari
  const yoriq = (x, y, a, uzun, en, shox) => {
    const n = Math.ceil(uzun / 9); let px = x, py = y;
    for (let i = 0; i < n; i++) {
      a += or(-0.42, 0.42); if (r() < 0.16) a += or(-0.7, 0.7); const qx = px + Math.cos(a) * 9, qy = py + Math.sin(a) * 9; if (qx < 14 || qx > P - 14 || qy < 14 || qy > P - 14) break;
      g.strokeStyle = `rgba(10,9,10,${or(0.7, 0.95)})`; g.lineWidth = en * or(0.5, 1.3) * (1 - 0.35 * i / n); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke();
      g.strokeStyle = 'rgba(190,184,176,0.16)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(px + 1.5, py + 2.5); g.lineTo(qx + 1.5, qy + 2.5); g.stroke();      // sinib ko'tarilgan qirra yorug' tushadi
      if (shox > 0 && r() < 0.09) yoriq(px, py, a + (r() < 0.5 ? -1 : 1) * or(0.9, 1.5), uzun * or(0.2, 0.42), en * 0.7, shox - 1);
      px = qx; py = qy;
    }
  };
  g.lineCap = 'round';
  joy(0, () => yoriq(16, P * 0.45, 0.05, 260, 5.4, 1));
  joy(1, () => { yoriq(24, 34, 0.75, 330, 4.8, 1); yoriq(P * 0.7, 26, 1.9, 150, 3.6, 0); });
  joy(2, () => { yoriq(P / 2, 16, 1.5, 260, 5.8, 1); });
  joy(3, () => {      // to'r yoriq: qoplama charchagan joy
    const n = 8, q = []; for (let i = 0; i < n * n; i++) q.push([34 + (i % n + or(-0.36, 0.36)) * 27, 34 + (Math.floor(i / n) + or(-0.36, 0.36)) * 27]);
    for (let i = 0; i < n * n; i++) for (const j of [i + 1, i + n]) { if (j >= n * n || j === i + 1 && j % n === 0) continue; const o = Math.hypot((q[i][0] + q[j][0]) / 2 - P / 2, (q[i][1] + q[j][1]) / 2 - P / 2) / 108; if (r() < o * o * 0.95) continue; g.strokeStyle = `rgba(12,11,12,${or(0.5, 0.85)})`; g.lineWidth = or(1.5, 3); g.beginPath(); g.moveTo(...q[i]); g.lineTo(...q[j]); g.stroke(); }
  });
  // Yamoq: atrofidagi asfaltdan sal to'q (yarim shaffof: asfalt rangi o'zgarsa u ham ergashadi), burchaklari sal qiyshiq, cheti smola bilan
  const yamoq = shakl => {
    const m = P / 2, q = shakl.map(p => [m + p[0] + or(-9, 9), m + p[1] + or(-9, 9)]), yol = () => { g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
    g.fillStyle = 'rgba(17,16,18,0.46)'; yol(); g.fill(); g.save(); yol(); g.clip();
    for (let i = 0; i < 900; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${or(0.06, 0.24)})` : `rgba(150,146,142,${or(0.06, 0.22)})`; const s = or(1.2, 3.4); g.fillRect(or(20, P - 20), or(20, P - 20), s, s); }
    g.restore(); g.strokeStyle = 'rgba(6,6,7,0.5)'; g.lineWidth = 6; g.lineJoin = 'round'; yol(); g.stroke();
  };
  joy(4, () => yamoq([[-100, -88], [96, -96], [104, 82], [8, 92], [2, 60], [-94, 66]])); joy(5, () => yamoq([[-108, -52], [-30, -74], [98, -66], [108, 40], [60, 74], [-104, 62]]));      // bittasi zinapoyasimon, bittasi olti burchak
  // Moy dog'i: o'rtasi to'q, cheti so'nadi, yonida tomchilari
  const dog = (x, y, q, a) => { const z = g.createRadialGradient(x, y, 0, x, y, q); z.addColorStop(0, `rgba(9,8,10,${a})`); z.addColorStop(0.62, `rgba(9,8,10,${a * 0.86})`); z.addColorStop(1, 'rgba(14,13,15,0)'); g.fillStyle = z; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  joy(6, () => { dog(120, 128, 84, 0.92); dog(172, 98, 46, 0.86); for (let i = 0; i < 11; i++) dog(or(40, 216), or(40, 216), or(4, 12), 0.7); });
  joy(7, () => { for (let i = 0; i < 7; i++) dog(or(80, 176), or(70, 186), or(26, 52), 0.62); for (let i = 0; i < 16; i++) dog(or(30, 226), or(30, 226), or(3, 9), 0.75); });
  // Lyuk: cho'yan qopqoq, halqa va naqsh; atrofidagi yamalgan asfalt
  joy(8, () => {
    const m = P / 2; g.fillStyle = 'rgba(20,19,20,0.5)'; g.beginPath(); g.arc(m, m, 118, 0, 7); g.fill();
    g.fillStyle = 'rgb(66,62,60)'; g.beginPath(); g.arc(m, m, 101, 0, 7); g.fill(); g.strokeStyle = 'rgb(24,22,22)'; g.lineWidth = 7; g.beginPath(); g.arc(m, m, 88, 0, 7); g.stroke();
    g.strokeStyle = 'rgb(104,99,94)'; g.lineWidth = 3; g.beginPath(); g.arc(m, m, 97, 3.3, 5.6); g.stroke();
    g.save(); g.beginPath(); g.arc(m, m, 80, 0, 7); g.clip(); for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { g.fillStyle = (i + j) & 1 ? 'rgb(94,89,85)' : 'rgb(48,45,44)'; g.fillRect(m + i * 14 - 5, m + j * 14 - 5, 10, 10); } g.restore();
  });
  // Barg: quruq, sariq va jigarrang, tagida soyasi
  const BARG = ['#c79a3a', '#b9772c', '#8f5a26', '#a8a03c', '#d3b24c', '#7a4a24'];
  const barg = (x, y, q, a, rang) => {
    const shakl = () => { g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(-q * 0.2, -q * 0.75, q, 0); g.quadraticCurveTo(-q * 0.2, q * 0.75, -q, 0); };
    g.save(); g.translate(x + 2.5, y + 3.5); g.rotate(a); g.fillStyle = 'rgba(0,0,0,0.4)'; shakl(); g.fill(); g.restore();
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = rang; shakl(); g.fill(); g.strokeStyle = 'rgba(60,36,14,0.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-q * 1.25, 0); g.lineTo(q * 0.8, 0); g.stroke(); g.restore();
  };
  joy(9, () => { for (let i = 0; i < 7; i++) barg(or(36, 220), or(36, 220), or(10, 17), or(0, 6.28), BARG[Math.floor(r() * 6)]); });
  joy(10, () => { for (let i = 0; i < 12; i++) barg(or(60, 196) + or(-24, 24), or(60, 196) + or(-24, 24), or(9, 15), or(0, 6.28), BARG[Math.floor(r() * 6)]); });
  // Mayda tosh va shag'al: och kulrang, bir tomoni soyada
  const tosh = (x, y, q) => {
    const n = 6, a0 = or(0, 6), s = Math.floor(or(120, 176)), p = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; p.push([Math.cos(a) * q * or(0.72, 1.1), Math.sin(a) * q * or(0.6, 0.95)]); }
    const yol = (dx, dy) => { g.beginPath(); p.forEach((k, i) => i ? g.lineTo(x + k[0] + dx, y + k[1] + dy) : g.moveTo(x + k[0] + dx, y + k[1] + dy)); g.closePath(); };
    g.fillStyle = 'rgba(0,0,0,0.5)'; yol(q * 0.28, q * 0.42); g.fill(); g.fillStyle = `rgb(${s},${s - 5},${s - 13})`; yol(0, 0); g.fill();
  };
  joy(11, () => { for (let i = 0; i < 16; i++) tosh(or(30, 226), or(30, 226), or(3.5, 9)); });
  joy(12, () => { for (let i = 0; i < 34; i++) { const a = or(0, 6.28), q = or(0, 1) ** 1.6 * 100; tosh(P / 2 + Math.cos(a) * q, P / 2 + Math.sin(a) * q, or(2.5, 6.5)); } });
  // Chang: shamol surgan och tasma
  const chang = n => { for (let i = 0; i < n; i++) { const x = or(50, 206), y = or(84, 172), q = or(24, 48), z = g.createRadialGradient(0, 0, 0, 0, 0, q); z.addColorStop(0, 'rgba(176,160,134,0.13)'); z.addColorStop(1, 'rgba(176,160,134,0)'); g.save(); g.translate(x, y); g.scale(1.6, 0.6); g.fillStyle = z; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); g.restore(); } for (let i = 0; i < n * 9; i++) { g.fillStyle = `rgba(196,182,156,${or(0.25, 0.6)})`; const s = or(1, 2.6); g.fillRect(or(26, 230), or(70, 186), s, s); } };
  joy(13, () => chang(15));
  // Smola quyilgan ko'ndalang yoriq: katak eniga 3,2 m, bo'yiga 0,65 m keladi, shuning uchun chiziq bo'yiga qalin chiziladi
  joy(14, () => { for (const [y0, en, a0] of [[P * 0.5, 30, 0.34], [P * 0.5 + 6, 16, 0.2]]) { let y = y0; for (let x = 6; x < P - 6; x += 5) { y += or(-9, 9) + (y0 - y) * 0.12; const e = en * or(0.55, 1.2); g.fillStyle = `rgba(7,7,8,${a0 * or(0.85, 1)})`; g.beginPath(); g.ellipse(x, y, 5.5, e / 2, 0, 0, 7); g.fill(); } } });
  // Quvur o'tkazib yamalgan tasma: to'q yangi asfalt, ikki cheti smola chiziq
  joy(15, () => {
    const y0 = 40, y1 = P - 40; g.fillStyle = 'rgba(16,15,17,0.44)'; g.beginPath(); g.moveTo(8, y0 + or(-8, 8)); for (let x = 8; x <= P - 8; x += 24) g.lineTo(x, y0 + or(-8, 8)); for (let x = P - 8; x >= 8; x -= 24) g.lineTo(x, y1 + or(-8, 8)); g.closePath(); g.fill();
    for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${or(0.06, 0.26)})` : `rgba(158,152,146,${or(0.06, 0.22)})`; g.fillRect(or(10, P - 12), or(y0 + 8, y1 - 10), or(1, 2), or(4, 9)); }
    for (const y of [y0, y1]) { g.strokeStyle = 'rgba(5,5,6,0.5)'; g.lineWidth = 11; g.beginPath(); for (let x = 6; x <= P - 6; x += 12) { const q = y + or(-5, 5); if (x === 6) g.moveTo(x, q); else g.lineTo(x, q); } g.stroke(); }
  });
  return c;
}

// Asfaltning donasi: qaytariladigan tekstura (chetidan chiqqani narigi chetidan kiradi). Mayda shag'al donalari, siyqalangan va moy singgan joylar.
export function donaChiz() {
  const W = 1024, c = document.createElement('canvas'), g = c.getContext('2d'), r = tasodif(77); c.width = c.height = W;
  const or = (a, b) => a + (b - a) * r(), qayta = (x, y, q, fn) => { const X = x < q ? [0, W] : x > W - q ? [0, -W] : [0], Y = y < q ? [0, W] : y > W - q ? [0, -W] : [0]; for (const dx of X) for (const dy of Y) fn(x + dx, y + dy); };
  const yumshoq = (n, rang, a0, a1, q0, q1) => { for (let i = 0; i < n; i++) { const x = or(0, W), y = or(0, W), q = or(q0, q1), a = or(a0, a1), cho = or(0.5, 1); for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { if (x + dx < -q || x + dx > W + q || y + dy < -q || y + dy > W + q) continue; g.save(); g.translate(x + dx, y + dy); g.rotate(i); g.scale(1, cho); const z = g.createRadialGradient(0, 0, 0, 0, 0, q); z.addColorStop(0, `rgba(${rang},${a})`); z.addColorStop(0.6, `rgba(${rang},${a * 0.7})`); z.addColorStop(1, `rgba(${rang},0)`); g.fillStyle = z; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); g.restore(); } } };
  yumshoq(64, '10,9,11', 0.16, 0.4, 26, 96); yumshoq(40, '188,180,168', 0.08, 0.2, 20, 74);
  const bolak = (n, q0, q1, toq, a0, a1) => { for (let i = 0; i < n; i++) { const q = or(q0, q1), x = or(0, W), y = or(0, W), k = Array.from({ length: 5 }, (_, j) => [Math.cos(j * 1.257 + i) * q * or(0.6, 1.1), Math.sin(j * 1.257 + i) * q * or(0.5, 1)]), s = or(168, 214) | 0, rang = r() < toq ? `rgba(6,6,8,${or(a0, a1)})` : `rgba(${s},${s - 6},${s - 15},${or(a0, a1) * 0.7})`; qayta(x, y, q * 1.2, (px, py) => { g.fillStyle = rang; g.beginPath(); k.forEach((p, j) => j ? g.lineTo(px + p[0], py + p[1]) : g.moveTo(px + p[0], py + p[1])); g.closePath(); g.fill(); }); } };
  bolak(6000, 1.6, 4, 0.55, 0.25, 0.6); bolak(2200, 4, 8, 0.72, 0.2, 0.5); bolak(200, 8, 14, 1, 0.16, 0.4);
  return c;
}

// Nuqta asfalt ustidami: eng tepada chizilgan yo'l mashina yo'limi. Chizilish tartibi (samarqand/js/city.js, buildRoads): 0-2-sinf hammasining ustida, keyin
// piyodalar ko'chasi (5), keyin 3 va 4; yo'lka, zina va tuproq yo'l (6-8) asfalt emas. Tunnel va maydon ichidagi xizmat yo'li chizilmaydi (toqnashuv.js, yolda kabi).
function asfaltQur(city, sites) {
  const K = 16, jadval = new Map(), kalit = (i, j) => i * 4096 + j, kat = v => Math.floor(v / K) + 2048;
  for (const rd of city.roads) {
    if (rd.fl & 2 || rd.cls > 5) continue; const w = rd.width / 2, tur = rd.cls <= 2 ? 0 : rd.cls === 5 ? 1 : 2;
    for (let n = 0; n < rd.pts.length - 1; n++) {
      const [ax, ay] = rd.pts[n], [bx, by] = rd.pts[n + 1]; if (rd.cls >= 4 && sites.plazaHit((ax + bx) / 2, (ay + by) / 2)) continue;
      const q = [ax, ay, bx - ax, by - ay, (bx - ax) ** 2 + (by - ay) ** 2, w * w, tur], i1 = kat(Math.max(ax, bx) + w), j1 = kat(Math.max(ay, by) + w);
      for (let i = kat(Math.min(ax, bx) - w); i <= i1; i++) for (let j = kat(Math.min(ay, by) - w); j <= j1; j++) { const k = kalit(i, j), s = jadval.get(k); if (s) s.push(q); else jadval.set(k, [q]); }
    }
  }
  return (x, y) => {
    const s = jadval.get(kalit(kat(x), kat(y))); if (!s) return false; let past = false, piyoda = false;
    for (const [px, py, dx, dy, l2, w2, tur] of s) {
      let t = l2 > 0 ? ((x - px) * dx + (y - py) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - px - dx * t, ey = y - py - dy * t; if (ex * ex + ey * ey > w2) continue;
      if (tur === 0) return true; if (tur === 1) piyoda = true; else past = true;
    }
    return past && !piyoda;
  };
}

export async function ula(oyin) {
  const { scene, mashina, T, yolak, shahar, renderer } = oyin, Q = oyin.sozlama.YAQIN = YAQIN;
  const boshi = performance.now(), rasm = new THREE.CanvasTexture(atlasChiz());
  rasm.colorSpace = THREE.SRGBColorSpace; rasm.anisotropy = Math.min(8, renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 1); rasm.generateMipmaps = true; rasm.minFilter = THREE.LinearMipmapLinearFilter;
  const yarim = Math.ceil(Q.radius / Q.katak), N = 2 * yarim + 1, SONI = N * N;
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);      // yerda yotadi: x o'ngga, -z oldinga
  const katakA = new THREE.InstancedBufferAttribute(new Float32Array(SONI * 3), 3); katakA.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aKatak', katakA);
  const mat = shahar.env.reg(new THREE.MeshStandardMaterial({ map: rasm, roughness: 0.95, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  // Atlas katagi va masofada so'nish. Shaharning soya kodi (CSM) ham shu yerga yozadi, shuning uchun avval uniki chaqiriladi.
  const uYaqin = { value: new THREE.Vector4(0, 0, Q.radius, Q.sonish) }, uYon = { value: new THREE.Vector4(0, 0, 0, 1) }, uYonda = { value: new THREE.Vector3(...Q.yonda) }, uKuch = { value: Q.kuch }, avvalgi = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'yaqin-iz';      // aks holda three.js bir xil sozlamali boshqa materialning (yo'lning) tayyor dasturini beradi va qo'shilgan kod ishlamaydi
  mat.onBeforeCompile = (s, rr) => {
    avvalgi.call(mat, s, rr); s.uniforms.uYaqin = uYaqin; s.uniforms.uYaqinKuch = uKuch; s.uniforms.uYon = uYon; s.uniforms.uYonda = uYonda;
    s.vertexShader = 'attribute vec3 aKatak; uniform vec4 uYaqin, uYon; uniform vec3 uYonda; varying float vYaqin;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vMapUv = aKatak.xy + uv * 0.25; vec2 yaqinJoy = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      float yonM = abs(dot(yaqinJoy - uYon.xy, uYon.zw)), zich = mix(1.0, uYonda.z, smoothstep(uYonda.x, uYonda.y, yonM));      // aKatak.z: shu izning navbati (0..1), zichlikdan oshgani so'nadi
      vYaqin = (1.0 - smoothstep(uYaqin.z * uYaqin.w, uYaqin.z, distance(yaqinJoy, uYaqin.xy))) * (1.0 - smoothstep(zich, zich + 0.12, aKatak.z * 0.88));`);
    s.fragmentShader = 'uniform float uYaqinKuch; varying float vYaqin;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n      diffuseColor.a *= vYaqin * uYaqinKuch; if (diffuseColor.a < 0.01) discard;');
  };
  const tor = new THREE.InstancedMesh(geo, mat, SONI); tor.name = 'yaqin_izlar'; tor.frustumCulled = false; tor.receiveShadow = true; tor.castShadow = false; tor.renderOrder = 8;      // yo'ldan keyin, tegish soyasi (10) va shina izidan (20) oldin
  tor.instanceMatrix.setUsage(THREE.DynamicDrawUsage); tor.instanceMatrix.array.fill(0); scene.add(tor);

  const TUR = Object.entries(Q.tur), jami = TUR.reduce((s, [, t]) => s + t.ulush, 0);
  const kalit = new Float64Array(SONI).fill(NaN), turi = new Int8Array(SONI).fill(-1), A = tor.instanceMatrix.array, K = katakA.array;
  let tx = NaN, ty = NaN, yk = 0, olchov = { yangilandi: 0, ms: 0, engMs: 0 };
  const asfalt = asfaltQur(shahar.city, shahar.sites), yolmi = (F, x, y, r) => F(x, y) && F(x + r, y) && F(x - r, y) && F(x, y + r) && F(x, y - r);

  const turOl = (i, j) => { const r = tasodif(urug(i, j)); if (r() > Q.borligi) return -1; let z = r() * jami, t = 0; while (t < TUR.length - 1 && (z -= TUR[t][1].ulush) > 0) t++; return t; };
  // Bitta katakning izi: raqamidan hisoblanadi, har safar bir xil
  function yasa(o, i, j) {
    const r = tasodif(urug(i, j)), p = o * 16; turi[o] = -1; for (let k = 0; k < 16; k++) A[p + k] = 0;
    const t = turOl(i, j); if (t < 0) return; r(); r();
    if (TUR[t][1].yol && (turOl(i - 1, j) === t || turOl(i, j - 1) === t || turOl(i - 1, j - 1) === t || turOl(i + 1, j - 1) === t)) return;      // qo'shni katakda ham shunday yirik iz bo'lsa, qo'yilmaydi: yonma-yon ikki bir xil yamoq naqshga o'xshaydi
    const M = TUR[t][1], u = r(), en = M.en[0] + (M.en[1] - M.en[0]) * u, boy = M.boy[0] + (M.boy[1] - M.boy[0]) * (M.en[0] === M.en[1] ? u : r());
    const x = (i + 0.2 + 0.6 * r()) * Q.katak, y = (j + 0.2 + 0.6 * r()) * Q.katak, bur = r(), rasmN = M.rasm[Math.floor(r() * M.rasm.length)];
    let a = bur * Math.PI * 2, uzoq = 0;
    if (M.yol) { yk = yolak.yaqin(x, y, yk, 60); uzoq = Math.hypot(x - yolak.x[yk], y - yolak.y[yk]); if (uzoq > 25) { yk = yolak.yaqin(x, y); uzoq = Math.hypot(x - yolak.x[yk], y - yolak.y[yk]); } a = Math.atan2(yolak.ty[yk], yolak.tx[yk]) + (bur - 0.5) * 0.16 + (M.yol === 2 ? Math.PI / 2 : 0) + (r() < 0.5 ? Math.PI : 0); if (M.orta && uzoq > M.orta) return; }
    // butunligicha qoplama ustida tursin; ko'ndalang tasma faqat yo'nalishi aniq joyda (yo'lak yonida)
    if (M.yol === 2 ? uzoq + en / 2 > yolak.eni[yk] / 2 - 0.35 || !asfalt(x, y) || !asfalt(x + Math.cos(a) * en / 2, y + Math.sin(a) * en / 2) || !asfalt(x - Math.cos(a) * en / 2, y - Math.sin(a) * en / 2) : !yolmi(M.plitkada ? T.yolda : asfalt, x, y, Math.max(en, boy) * 0.55)) return;
    // qoplama qiya bo'lsa iz ham qiya yotadi: oldinga (e) va yonga (n) vektorlar yer balandligidan
    const c = Math.cos(a), s = Math.sin(a), d = 0.6, h = heightAt(x, y), qe = (heightAt(x + c * d, y + s * d) - h) / d, qn = (heightAt(x - s * d, y + c * d) - h) / d;
    // x ustuni: yo'nalish bo'ylab (en), z ustuni: o'ngga (boy) [xarita y si dunyoning -z i], y ustuni: tepaga
    A[p] = c * en; A[p + 1] = qe * en; A[p + 2] = -s * en; A[p + 5] = 1; A[p + 4] = -qe * c + qn * s; A[p + 6] = qe * s + qn * c;
    A[p + 8] = s * boy; A[p + 9] = -qn * boy; A[p + 10] = c * boy; A[p + 12] = x; A[p + 13] = h + Q.balandlik; A[p + 14] = -y; A[p + 15] = 1;
    K[o * 3] = (rasmN % 4) * 0.25; K[o * 3 + 1] = 0.75 - Math.floor(rasmN / 4) * 0.25; K[o * 3 + 2] = r(); turi[o] = t;
  }
  function yangila(majburiy) {
    const kor = mashina.kor, cx = kor.x + Math.cos(kor.yon) * Q.oldinga, cy = kor.y + Math.sin(kor.yon) * Q.oldinga, nx = Math.floor(cx / Q.katak), ny = Math.floor(cy / Q.katak);
    uYaqin.value.set(cx, -cy, Q.radius, Q.sonish); uKuch.value = Q.kuch; uYon.value.set(kor.x, -kor.y, Math.sin(kor.yon), Math.cos(kor.yon)); tor.visible = Q.yoniq;
    if (!Q.yoniq || !majburiy && nx === tx && ny === ty) return 0;
    const t0 = performance.now(), x0 = nx - yarim, y0 = ny - yarim, qol = (a, b) => (a % b + b) % b; tx = nx; ty = ny; let n = 0;
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
      const i = x0 + qol(a - x0, N), j = y0 + qol(b - y0, N), o = b * N + a, k = i * 100003 + j;
      if (kalit[o] === k && !majburiy) continue; kalit[o] = k; yasa(o, i, j); n++;
    }
    if (n) { tor.instanceMatrix.needsUpdate = true; katakA.needsUpdate = true; }
    const ms = performance.now() - t0; olchov.yangilandi++; olchov.ms += ms; olchov.engMs = Math.max(olchov.engMs, ms); return n;
  }
  yangila(true);

  // ---------- donador qatlam ----------
  const D = Q.dona, dYarim = Math.ceil(D.radius / D.katak), M = 2 * dYarim + 1, dSoni = M * M, dKalit = new Float64Array(dSoni).fill(NaN);
  const dRasm = new THREE.CanvasTexture(donaChiz()); dRasm.colorSpace = THREE.SRGBColorSpace; dRasm.wrapS = dRasm.wrapT = THREE.RepeatWrapping; dRasm.anisotropy = rasm.anisotropy;
  const dGeo = new THREE.InstancedBufferGeometry(), asos = new THREE.PlaneGeometry(1, 1); asos.rotateX(-Math.PI / 2);
  dGeo.setIndex(asos.index); for (const n of ['position', 'normal', 'uv']) dGeo.setAttribute(n, asos.attributes[n]); dGeo.instanceCount = dSoni;
  const yangiA = (nom, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(dSoni * n), n); a.setUsage(THREE.DynamicDrawUsage); dGeo.setAttribute(nom, a); return a; }, dJoy = yangiA('aJoy', 2), dBal = yangiA('aBal', 4), dYol = yangiA('aYol', 4);
  const dMat = shahar.env.reg(new THREE.MeshStandardMaterial({ map: dRasm, roughness: 0.95, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3.5, polygonOffsetUnits: -3.5 }));
  const uDona = { value: new THREE.Vector4(0, 0, D.radius, D.sonish) }, uDonaBosh = { value: new THREE.Vector2() }, uDonaKuch = { value: D.kuch }, dAvvalgi = dMat.onBeforeCompile;
  dMat.customProgramCacheKey = () => 'yaqin-dona';
  dMat.onBeforeCompile = (s, rr) => {
    dAvvalgi.call(dMat, s, rr); s.uniforms.uDona = uDona; s.uniforms.uDonaBosh = uDonaBosh; s.uniforms.uDonaKuch = uDonaKuch; const k = D.katak.toFixed(3), t = D.takror.toFixed(3);
    s.vertexShader = 'attribute vec2 aJoy; attribute vec4 aBal, aYol; uniform vec4 uDona; uniform vec2 uDonaBosh; varying float vDona;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vec4 donaU = vec4((1.0 - uv.x) * (1.0 - uv.y), uv.x * (1.0 - uv.y), (1.0 - uv.x) * uv.y, uv.x * uv.y); vec2 donaJoy = aJoy + uv * ${k};
      vMapUv = (donaJoy - uDonaBosh) / ${t}; vDona = dot(aYol, donaU) * (1.0 - smoothstep(uDona.z * uDona.w, uDona.z, distance(donaJoy, uDona.xy)));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(donaJoy.x, dot(aBal, donaU), -donaJoy.y);');
    // ikkinchi, yirik o'lchamdagi o'qish kuchini o'zgartirib turadi: takrori ko'zga tashlanmasin
    s.fragmentShader = 'uniform float uDonaKuch; varying float vDona;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n      diffuseColor.a *= vDona * uDonaKuch * (0.55 + 1.5 * texture2D(map, vMapUv * 0.137 + 0.31).a); if (diffuseColor.a < 0.004) discard;');
  };
  const dTor = new THREE.Mesh(dGeo, dMat); dTor.name = 'yaqin_dona'; dTor.frustumCulled = false; dTor.receiveShadow = true; dTor.renderOrder = 7; scene.add(dTor);
  let dx = NaN, dy = NaN;
  function donaYangila(majburiy) {
    const kor = mashina.kor, cx = kor.x + Math.cos(kor.yon) * D.oldinga, cy = kor.y + Math.sin(kor.yon) * D.oldinga, nx = Math.floor(cx / D.katak), ny = Math.floor(cy / D.katak), T1 = D.takror * 8;
    uDona.value.set(cx, cy, D.radius, D.sonish); uDonaBosh.value.set(Math.floor(cx / T1) * T1, Math.floor(cy / T1) * T1); uDonaKuch.value = D.kuch; dTor.visible = D.yoniq;
    if (!D.yoniq || !majburiy && nx === dx && ny === dy) return 0;
    const t0 = performance.now(), x0 = nx - dYarim, y0 = ny - dYarim, qol = a => (a % M + M) % M, k = D.katak; dx = nx; dy = ny; let n = 0;
    for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) {
      const i = x0 + qol(a - x0), j = y0 + qol(b - y0), o = b * M + a, q = i * 100003 + j; if (dKalit[o] === q && !majburiy) continue; dKalit[o] = q; n++;
      dJoy.array[o * 2] = i * k; dJoy.array[o * 2 + 1] = j * k;
      for (let c = 0; c < 4; c++) { const x = (i + (c & 1)) * k, y = (j + (c >> 1)) * k, y1 = asfalt(x, y) ? 1 : 0; dYol.array[o * 4 + c] = y1; dBal.array[o * 4 + c] = heightAt(x, y) + D.balandlik; }
    }
    if (n) dJoy.needsUpdate = dBal.needsUpdate = dYol.needsUpdate = true;
    const ms = performance.now() - t0; donaOlchov.soni++; donaOlchov.ms += ms; donaOlchov.engMs = Math.max(donaOlchov.engMs, ms); return n;
  }
  const donaOlchov = { soni: 0, ms: 0, engMs: 0 }; donaYangila(true);

  jonli = { tor, mat, rasm, dTor, dMat, yangila, donaYangila, asfalt, tayyorMs: performance.now() - boshi,
    // Hozir atrofda qaysi izdan nechta bor
    holat() { const o = {}; let n = 0; for (let i = 0; i < SONI; i++) if (turi[i] >= 0) { n++; const k = TUR[turi[i]][0]; o[k] = (o[k] || 0) + 1; } return { yoniq: Q.yoniq, iz: n, turlar: o, katak: SONI, uchburchak: SONI * 2, tayyorMs: Math.round(jonli.tayyorMs), yangilash: { soni: olchov.yangilandi, ortachaMs: +(olchov.ms / Math.max(1, olchov.yangilandi)).toFixed(3), engKopMs: +olchov.engMs.toFixed(2) }, dona: { yoniq: D.yoniq, uchburchak: dSoni * 2, yangilash: { soni: donaOlchov.soni, ortachaMs: +(donaOlchov.ms / Math.max(1, donaOlchov.soni)).toFixed(3), engKopMs: +donaOlchov.engMs.toFixed(2) } } }; },
    // Mashinaga yaqin izlar: [tur, x, y] (sinov uchun)
    royxat() { const l = []; for (let i = 0; i < SONI; i++) if (turi[i] >= 0) l.push([TUR[turi[i]][0], A[i * 16 + 12], -A[i * 16 + 14]]); return l; } };
  oyin.yaqin = jonli;
  let kabina = null; try { kabina = jonli.kabina = kabinaQur(oyin); } catch (x) { console.warn('Kabina ko\'rinishi ulanmadi, o\'yin usiz ishlaydi', x); }
  return { kadr(dt) { yangila(false); donaYangila(false); if (kabina) kabina.kadr(dt); } };
}
