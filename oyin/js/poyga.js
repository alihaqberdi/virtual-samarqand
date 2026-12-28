// Poyga: nazorat nuqtalari, aylanish vaqti, yo'lakka qaytish joyi va sahnadagi belgilar (darvozalar, yo'ldagi strelkalar).
import * as THREE from 'three';
import { heightAt } from '../../samarqand/js/terrain.js';
import { pointInRing } from '../../samarqand/js/util.js';
import * as SOZ from './sozlama.js';
import { kochaOl } from './kocha-rang.js';

const RANG = { keyingi: 0x2fd6e0, start: 0xf0c060, nur: 0xffffff };
// Darvoza yorug'likdan: mashina yaqinlashganda avval ustunlari, keyin to'sini so'nadi. Yaqindan ular xira oynaga o'xshab ko'zni to'sardi. Bamper yetmasdan yo'qoladi va
// ko'rinmagan narsa to'xtatmaydi: darvoza to'siq emas. Uzoqdan ko'rinishi, yorishishi va hisobi o'zgarmagan.
export const SONISH = {
  ustun: [15, 5],      // m: ustunlar mashina darvozaga shuncha qolganda so'na boshlaydi va shu yerda butunlay yo'q (startda mashina 14 m da turadi: deyarli to'liq)
  tosin: [8, 2],       // m: tepadagi to'sin va uning nuri
  ortda: 8,            // m: darvozadan o'tgach kamera ham o'tib ketguncha qaytib chiqmaydi
  yerga: 0.4,          // m: ustunning tagi yerga shuncha kirib turadi (qirrasi ko'rinmasin, qiya yerda osilib qolmasin)
};
// Ekran tepasidagi soat paneli. Darvozadan o'tilganda «5/13» kattalashadi (index.html, @keyframes otdi): oraliq shu kattalashishga ham yetsin, qo'shnisiga kirmasin
export const PANEL = {
  oraliq: 30,          // piksel: vaqt, darvoza hisobi va eng yaxshi vaqt orasi
  katta: 1.5,          // hisob necha baravargacha kattalashadi
};
// Qattiq urilish jarimasi: to'siqqa urilib o'tish tormozdan tez bo'lib qolmasin. Necha soniya, qancha tezlikdan va qancha oraliqda: sozlama.js, URILISH_JARIMA (son 0 bo'lsa butunlay o'chiq).
const JARIMA = SOZ.URILISH_JARIMA || { son: 0, tik: 18, oraliq: 2 };
export const JARIMA_BELGI = { soniya: 1.4, matn: 'urildi' };      // yozuv shuncha soniya turadi: «+1 s, urildi»

// Y: sozlama.YOLAK, B: sozlama.BELGI, shahar: shaharQur natijasi (city va daraxtlar: taxtacha asfaltga, binoga yoki daraxtga tushmasin)
export function poygaQur(yolak, scene, Y, B, shahar = {}) {
  const { city = null, daraxtlar = [] } = shahar, KO = kochaOl(shahar);      // KO: yangi ko'cha ko'rinishi (kocha-rang.js) yoki null
  const D = yolak.nazorat, N = D.length;
  const p = {
    keyingi: 0,            // navbatdagi darvoza (0 = start chizig'i)
    otilgan: -1,           // oxirgi o'tilgan darvoza
    boshlandi: false, vaqt: 0, aylanish: 0, oxirgi: null, engYaxshi: null,
    rekord: null,          // shu halqa va shu mashinaning eng yaxshi aylanasi: { iz, vaqt, oraliq: [har darvozadagi vaqt] } (pastda, rekordOl)
    farq: null,            // oxirgi o'tilgan darvozada (marrada ham) rekorddan necha soniya orqada (+) yoki oldinda (-); rekord yo'q bo'lsa null
    oraliq: [], oxirgiOraliq: [],
    jarima: { soni: 0, jami: 0 }, oxirgiJarima: null,      // shu aylanadagi urilish jarimalari: nechta va hammasi necha soniya (vaqt ga qo'shilgan); oxirgi tugagan aylanadagisi
    yordamli: false,       // shu aylanishda mashinani kod boshqargan (avtopilot, sinov): bunday aylanish "eng yaxshi vaqt"ga yozilmaydi
  };
  // To'qnashuv uchun: ko'rsatkichlarning ustunlari (jonli) va burilish taxtachalari (poligonlar). Darvoza ustunlari bu ro'yxatda yo'q (SONISH)
  const jonli = [], taxtalar = [];

  // ---------- sahnadagi belgilar ----------
  const guruh = new THREE.Group();
  const ustunGeo = new THREE.CylinderGeometry(0.28, 0.32, 1, 16, 1, true); ustunGeo.translate(0, 0.5, 0);
  const darvozalar = D.map((d, i) => {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: RANG.keyingi, transparent: true, opacity: 0.45 }), matU = mat.clone();      // matU: ustunlarniki, alohida so'nadi
    // nur: to'sinning yo'g'onroq, yorug'lik qo'shadigan nusxasi. Darvoza yorishgandagina ko'rinadi
    const nur = new THREE.Group(), nurMat = new THREE.MeshBasicMaterial({ color: i === 0 ? RANG.start : RANG.keyingi, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const chet = d.eni / 2 + 1.4, H = i === 0 ? 7 : 5.6, nx = -d.ty, ny = d.tx, ustunlar = [], q = KO ? KO.darvoza(d, chet) : { chap: chet, ong: chet }, sur = (q.chap - q.ong) / 2;      // q: ustunlar o'qdan necha metrda (yangi ko'chada hovli devorining ichiga tushmaydi)
    for (const s of [-1, 1]) {
      const c = s < 0 ? q.ong : q.chap, x = d.x + nx * c * s, y = d.y + ny * c * s, u = new THREE.Mesh(ustunGeo, matU);
      u.position.set(x, heightAt(x, y) - SONISH.yerga, -y); u.scale.set(i === 0 ? 1.5 : 1, H + SONISH.yerga, i === 0 ? 1.5 : 1); g.add(u); ustunlar.push(u);
    }
    const tosin = new THREE.Mesh(new THREE.BoxGeometry(q.chap + q.ong + 0.6, i === 0 ? 0.9 : 0.55, 0.3), mat);
    tosin.position.set(d.x + nx * sur, heightAt(d.x, d.y) + H, -d.y - ny * sur); tosin.rotation.y = Math.atan2(-d.tx, d.ty); g.add(tosin);
    const tn = new THREE.Mesh(tosin.geometry, nurMat); tn.position.copy(tosin.position); tn.rotation.copy(tosin.rotation); tn.scale.set(1.02, 2.2, 3.2); nur.add(tn);
    nur.visible = false; guruh.add(g, nur);
    return { g, mat, matU, tosin, ustunlar, chet, asos: 0.45, bor: 1, tos: 1, nur, nurMat, k: 0, sonish: 0 };       // asos: uzoqdagi shaffofligi, bor va tos: ustunlar va to'sinning hozirgi ulushi (0..1), k: hozirgi yorug'ligi (0..1), sonish: so'nishiga qolgan vaqt
  });
  // Bir lahzada bitta nishon: faqat navbatdagi darvoza ko'rinadi (va start chizig'i, xiraroq).
  const shaffof = dv => { dv.matU.opacity = dv.asos * dv.bor; for (const u of dv.ustunlar) u.visible = dv.bor > 0.004; dv.mat.opacity = dv.asos * dv.tos; dv.tosin.visible = dv.tos > 0.004; dv.nurMat.opacity = B.darvozaNur * dv.k * dv.tos; dv.nur.visible = dv.k * dv.tos > 0.004; };
  let yashirin = false;      // Registonda erkin haydash: darvozalar ko'rinmaydi
  const belgila = () => {
    darvozalar.forEach((dv, i) => {
      const kel = i === p.keyingi;
      dv.g.visible = !yashirin && (kel || i === 0);
      dv.mat.color.setHex(i === 0 ? RANG.start : RANG.keyingi); dv.matU.color.copy(dv.mat.color);
      dv.asos = kel ? 0.95 : 0.45; shaffof(dv);
    });
  };
  belgila();

  // Darvozaning yorishi, har chizilgan kadrda (main.js). Kamera mashinadan 6 m orqada: mashina chiziqni kesgan lahzada darvoza kadrdan chiqib
  // ketgan bo'ladi, shuning uchun u B.darvozaOldin metr oldin yorisha boshlaydi va o'tilgach B.darvozaKeyin soniyada so'nadi.
  const OQ = new THREE.Color(RANG.nur);
  const ulush = (m, [boshi, oxiri]) => { const u = Math.min(1, Math.max(0, (m - oxiri) / (boshi - oxiri))); return u * u * (3 - 2 * u); };
  function kadr(dt, kor, vf) {
    if (jarS > 0) { jarS -= dt; if (jarS <= 0) jarimaYoz(''); }
    for (let i = 0; i < N; i++) {
      const dv = darvozalar[i], d = D[i];
      if (!dv.g.visible && !dv.k && !(dv.sonish > 0)) continue;
      // a: darvoza chizig'idan o'tgani (oldinda manfiy), yon: o'qdan uzoqligi, m: ikki ustun orasidagi kesmagacha masofa
      const a = (kor.x - d.x) * d.tx + (kor.y - d.y) * d.ty, yon = Math.abs((kor.y - d.y) * d.tx - (kor.x - d.x) * d.ty), m = Math.hypot(a > 0 ? Math.max(0, a - SONISH.ortda) : a, Math.max(0, yon - dv.chet));
      const bor = ulush(m, SONISH.ustun), tos = ulush(m, SONISH.tosin); let k = 0;
      if (dv.sonish > 0) { k = dv.sonish / B.darvozaKeyin; dv.sonish = Math.max(0, dv.sonish - dt); }
      if (i === p.keyingi && vf > 1) {
        const v = vf * (Math.cos(kor.yon) * d.tx + Math.sin(kor.yon) * d.ty);
        if (a < 0 && v > 1 && yon < d.yarim) k = Math.max(k, Math.min(1, (a + B.darvozaOldin) / (B.darvozaOldin - B.darvozaToliq)));
      }
      k = k <= 0 ? 0 : k * k * (3 - 2 * k);
      if (k === dv.k && bor === dv.bor && tos === dv.tos) continue;
      if (k !== dv.k) dv.mat.color.setHex(i === 0 ? RANG.start : RANG.keyingi).lerp(OQ, B.darvozaOq * k);
      dv.k = k; dv.bor = bor; dv.tos = tos; shaffof(dv);
    }
  }

  // yo'ldagi strelkalar: qayerga burilishni so'zsiz ko'rsatadi. Belgisi yo'lning o'zida bo'lgan halqada (Kulolon: yolak.yolStrelka = false) chizilmaydi
  if (yolak.yolStrelka !== false) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.strokeStyle = '#ffffff'; x.lineWidth = 22; x.lineJoin = 'miter'; x.lineCap = 'butt';
    x.beginPath(); x.moveTo(18, 92); x.lineTo(64, 36); x.lineTo(110, 92); x.stroke();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(2.6, 2.6); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x9ff3f7, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const qadam = Math.max(1, Math.round(Y.strelkaOraliq / yolak.qadam)), soni = Math.floor(yolak.soni / qadam);
    const mesh = new THREE.InstancedMesh(geo, mat, soni), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < soni; i++) {
      const k = i * qadam + (qadam >> 1), px = yolak.x[k], py = yolak.y[k];
      Q.setFromAxisAngle(UP, Math.atan2(-yolak.tx[k], yolak.ty[k]));
      M.compose(P.set(px, heightAt(px, py) + 0.2, -py), Q, S); mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; mesh.renderOrder = 12;
    guruh.add(mesh);
  }

  // keskin burilishlarning tashqi tomonidagi taxtachalar: yaqinlashayotgan haydovchiga qarab turadi, strelkasi burilish tomonga. Orqasida ham strelka bor va u
  // dunyoda o'sha tomonni ko'rsatadi: orqasidan kelgan haydovchi (tanlash qatoridan chiqqan ham) qora taxta emas, to'g'ri strelka ko'radi.
  // Joyi: yo'lak chetidan 2,4 m; u yer boshqa ko'chaning asfalti bo'lsa (chorraha), 13 m gacha tashqariga, ko'chaning narigi chetiga suriladi, bo'sh joy topilmasa taxtacha qo'yilmaydi.
  {
    const boshmi = (bx, by) => {                                             // shu burilish atrofidagi yo'l tasmalari, binolar va daraxtlar bo'yicha: nuqta bo'sh yerdami
      const yollar = [], uylar = [];
      if (city) for (const rd of city.roads) if (!(rd.fl & 2)) for (let i = 0; i < rd.pts.length - 1; i++) {
        const a = rd.pts[i], b = rd.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((bx - a[0]) * dx + (by - a[1]) * dy) / l2));
        if (Math.hypot(bx - a[0] - dx * u, by - a[1] - dy * u) < 45 + rd.width / 2) yollar.push([a[0], a[1], dx, dy, l2, rd.width / 2 + 0.4]);
      }
      if (city) for (const b of city.buildings) if (b.pts.some(q => Math.abs(q[0] - bx) < 60 && Math.abs(q[1] - by) < 60)) uylar.push(b.pts);
      const tana = daraxtlar.filter(d => Math.abs(d[0] - bx) < 60 && Math.abs(d[1] - by) < 60);
      return (x, y) => {
        for (const d of tana) if (Math.hypot(x - d[0], y - d[1]) < d[2] + 0.5) return false;
        for (const [ax, ay, dx, dy, l2, w] of yollar) { const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)); if (Math.hypot(x - ax - dx * u, y - ay - dy * u) < w) return false; }
        for (const p of uylar) if (pointInRing(x, y, p)) return false;
        return true;
      };
    };
    const chiz = ong => {
      const c = document.createElement('canvas'); c.width = 384; c.height = 128;
      const x = c.getContext('2d');
      x.fillStyle = '#f2c14e'; x.fillRect(0, 0, 384, 128);
      x.strokeStyle = '#1b1d22'; x.lineWidth = 12; x.strokeRect(6, 6, 372, 116);
      x.lineWidth = 26; x.lineJoin = 'miter'; x.lineCap = 'butt';
      for (let i = 0; i < 3; i++) { const u = 80 + i * 104, d = ong ? 1 : -1; x.beginPath(); x.moveTo(u - 26 * d, 24); x.lineTo(u + 26 * d, 64); x.lineTo(u - 26 * d, 104); x.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
    };
    const [w, hh, baland] = Y.burilish.taxta;
    const mat = { true: new THREE.MeshBasicMaterial({ map: chiz(true) }), false: new THREE.MeshBasicMaterial({ map: chiz(false) }) };
    const orqa = new THREE.MeshBasicMaterial({ color: 0x3a3d44 }), geo = new THREE.PlaneGeometry(w, hh), orqaGeo = new THREE.PlaneGeometry(w, hh);
    orqaGeo.rotateY(Math.PI);
    const oyoqGeo = new THREE.BoxGeometry(0.1, baland, 0.1); oyoqGeo.translate(0, baland / 2, 0);
    for (const b of yolak.burilishlar) {
      if (b.taxtasiz) continue;                                                          // bu burilishning o'z taxtalari bor (tosiqlar.js, yopiq ko'cha)
      const kirish = b.k, yon = Math.atan2(-yolak.tx[kirish], yolak.ty[kirish]);       // taxta yuzi kirish yo'nalishiga qarshi qaraydi
      const bosh = boshmi(yolak.x[b.choqqi], yolak.y[b.choqqi]), cy = Math.cos(yon) * (w / 2 + 0.1), sy = Math.sin(yon) * (w / 2 + 0.1);
      for (const j of [-2, 1, 4]) {
        const k = yolak.m(b.choqqi + j), s = b.ong ? 1 : -1;                         // tashqi tomon: o'ngga burilishda chap
        let px, py, topildi = false;
        for (let d = 0; d <= 13 && !topildi; d += 0.25) {
          const m = yolak.eni[k] / 2 + 2.4 + d; px = yolak.x[k] - yolak.ty[k] * s * m; py = yolak.y[k] + yolak.tx[k] * s * m;
          topildi = [-1, -0.5, 0, 0.5, 1].every(q => bosh(px + cy * q, py + sy * q));
        }
        if (!topildi) continue;
        const g = new THREE.Group(); g.position.set(px, heightAt(px, py), -py); g.rotation.y = yon;
        const old = new THREE.Mesh(geo, mat[b.ong]); old.position.y = baland + hh / 2; g.add(old);
        const ort = new THREE.Mesh(orqaGeo, mat[!b.ong]); ort.position.y = baland + hh / 2; g.add(ort);
        for (const sx of [-1, 1]) { const o = new THREE.Mesh(oyoqGeo, orqa); o.position.x = sx * (w / 2 - 0.3); g.add(o); }
        guruh.add(g);
        // to'qnashuv izi: taxtaning butun eni, qalinligi 0,24 m (taxta tagi mashina tomidan past: ostidan o'tib bo'lmaydi)
        const ux = Math.cos(yon) * w / 2, uy = Math.sin(yon) * w / 2, qx = -Math.sin(yon) * 0.12, qy = Math.cos(yon) * 0.12;
        taxtalar.push([[px - ux - qx, py - uy - qy], [px + ux - qx, py + uy - qy], [px + ux + qx, py + uy + qy], [px - ux + qx, py - uy + qy]]);
      }
    }
  }
  // Yo'l chetidagi jigarrang ko'rsatkichlar («Registon 200 m»): sozlama.YOLAK.korsatkich. Yozuvi kanvasda chiziladi, yuzi kelayotgan haydovchiga qaraydi.
  const korsatkichlar = [];
  {
    const [w, hh, baland] = Y.korsatkichTaxta, E = 1024, B2 = Math.round(E * hh / w), SHRIFT = '"Segoe UI", Arial, sans-serif';
    const chiz = q => {
      const c = document.createElement('canvas'); c.width = E; c.height = B2;
      const x = c.getContext('2d'), kenglik = 700;                       // yozuvga qolgan joy (piksel), o'ngi strelkaniki
      x.fillStyle = '#6b3f1f'; x.fillRect(0, 0, E, B2);
      x.strokeStyle = x.fillStyle = '#ffffff'; x.lineWidth = 12; x.strokeRect(18, 18, E - 36, B2 - 36);
      let k = 210; do { k -= 4; x.font = `700 ${k}px ${SHRIFT}`; } while (x.measureText(q.matn).width > kenglik && k > 60);
      x.textBaseline = 'alphabetic'; x.fillText(q.matn, 58, q.masofa ? B2 * 0.47 : B2 * 0.5 + k * 0.35);
      if (q.masofa) { x.font = `600 ${Math.round(k * 0.86)}px ${SHRIFT}`; x.fillText(q.masofa, 58, B2 * 0.86); }
      x.lineWidth = 34; x.lineJoin = 'miter'; x.lineCap = 'butt'; x.beginPath();
      const y = q.strelka === 'ong' ? B2 / 2 : B2 * 0.4;
      if (q.strelka === 'ong') x.moveTo(795, y); else { x.moveTo(822, B2 * 0.84); x.lineTo(822, y); }
      x.lineTo(915, y); x.stroke();
      x.beginPath(); x.moveTo(972, y); x.lineTo(896, y - 58); x.lineTo(896, y + 58); x.closePath(); x.fill();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
    };
    const orqa = new THREE.MeshBasicMaterial({ color: 0x4a4d52 }), geo = new THREE.PlaneGeometry(w, hh), orqaGeo = new THREE.PlaneGeometry(w, hh); orqaGeo.rotateY(Math.PI);
    const oyoqGeo = new THREE.CylinderGeometry(0.07, 0.07, baland + hh, 8); oyoqGeo.translate(0, (baland + hh) / 2, -0.09);
    for (const q of Y.korsatkich || []) {
      const k = yolak.m(Math.round(q.s / yolak.qadam)), d = q.tomon * (yolak.eni[k] / 2 + q.chet), px = yolak.x[k] + yolak.ty[k] * d, py = yolak.y[k] - yolak.tx[k] * d;
      const g = new THREE.Group(); g.position.set(px, heightAt(px, py), -py);
      g.rotation.y = Math.atan2(-yolak.tx[k], yolak.ty[k]) - q.tomon * q.bur * Math.PI / 180;      // yuzi kelayotganga qaraydi, sal yo'l tomonga burilgan
      const old = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: chiz(q) })); old.position.y = baland + hh / 2; g.add(old);
      const ort = new THREE.Mesh(orqaGeo, orqa); ort.position.y = baland + hh / 2; g.add(ort);
      for (const sx of [-1, 1]) {
        const o = new THREE.Mesh(oyoqGeo, orqa), u = sx * (w / 2 - 0.8); o.position.x = u; g.add(o);
        jonli.push([px + Math.cos(g.rotation.y) * u, py + Math.sin(g.rotation.y) * u, 0.1]);
      }
      guruh.add(g); korsatkichlar.push({ ...q, x: px, y: py, guruh: g });
    }
  }
  scene.add(guruh);

  // ---------- soat panelining oralig'i (index.html dagi 16 pikselda kattalashgan «5/13» ikki qo'shnisiga kirib ketardi) ----------
  if (!document.getElementById('poyga-uslub')) {
    const u = document.createElement('style'); u.id = 'poyga-uslub'; u.textContent = `#vaqt-blok { gap: ${PANEL.oraliq}px; } #nazorat { --k: ${PANEL.katta}; }
      #jarima { position: absolute; right: calc(100% + 8px); top: 50%; transform: translateY(-50%); padding: 3px 12px 5px; border-radius: 12px; background: var(--glass); border: 1px solid var(--line); font-size: 27px; font-weight: 700; white-space: nowrap; color: ${B.farqRang[1]}; }
      #jarima:empty { display: none; } #vaqt-blok.jarima #farq { display: none; } #vaqt-blok.jarima #aylanish-vaqti { color: ${B.farqRang[1]}; }
      @media (max-width: 1180px) { body:has(#vaqt-blok.jarima) #radio .kuy { max-width: 0; opacity: 0; margin-left: -8px; transition: none; } }
      @media (max-width: 1000px) { #jarima { padding: 3px 9px 5px; font-size: 21px; } }
      @media (max-width: 700px) { #jarima { right: auto; left: 18px; top: auto; bottom: 9px; transform: none; padding: 0; border: 0; background: none; font-size: 17px; } }`;      /* telefon enida panelning chapida joy yo'q, yozuv K va T tugmalarini yopardi: panelning ichida, soat tagidagi bo'sh joyda turadi */      /* tor oynada jarima yozuvi radio nomining joyiga chiqadi: nomi shu 1,4 soniyada yig'iladi */ document.head.append(u);
  }

  // ---------- urilish jarimasi ----------
  // Fizikaning «urildi» hodisasidan: kuch = tekkan narsaga tik tezlik (m/s). Soat yurayotgandagina, bitta urilishga bitta. Konus va bordyur boshqa hodisa, barg to'siq emas; yonboshiga yiqilgan mashinaga ham qo'shilmaydi.
  // Yozuv rekord farqining joyida chiqadi: u turganda farq yashirinadi va soat ham qizaradi (soniya qayerga qo'shilgani ko'rinsin). «R» jarimani o'chirmaydi, rekord ham jarima bilan yoziladi (ikkalasi ham p.vaqt dan).
  const jarimaEl = document.createElement('span'), blok = document.getElementById('vaqt-blok'); jarimaEl.id = 'jarima'; if (blok) blok.append(jarimaEl);
  let jarS = 0, jarKut = 0, ulandi = false;      // yozuv yana shuncha soniya turadi; keyingi jarimagacha qolgan vaqt
  const jarimaYoz = matn => { if (jarimaEl.textContent !== matn) { jarimaEl.textContent = matn; if (blok) blok.classList.toggle('jarima', !!matn); } };
  function urildi(kuch) {
    if (!(JARIMA.son > 0) || !p.boshlandi || jarKut > 0 || !(kuch * 3.6 > JARIMA.tik)) return false;
    p.vaqt += JARIMA.son; p.jarima.soni++; p.jarima.jami += JARIMA.son; jarKut = JARIMA.oraliq; jarS = JARIMA_BELGI.soniya;
    jarimaYoz(`+${String(JARIMA.son).replace('.', ',')} s, ${JARIMA_BELGI.matn}`); return true;
  }
  function ula({ hodisa, mashina }) { if (ulandi) return; ulandi = true; hodisa.on('urildi', m => { if (!mashina.h.agdarilgan) urildi(m.kuch); }); }

  // ---------- rekord: har halqaning har mashinasiniki alohida ----------
  // Brauzerning o'z xotirasida turadi: sahifa yangilansa ham qoladi. Xotira yopiq bo'lsa (shaxsiy oyna) sahifa ochiq turguncha ishlaydi, xato chiqmaydi.
  // iz: halqaning uzunligi va darvozalarining joyi. Mos kelmasa eski rekord olinmaydi: boshqa yo'lning vaqti bilan solishtirib bo'lmaydi.
  const iz = [yolak.uzunlik, ...D.map(d => d.s)].map(v => Math.round(v)).join(','), rekordlar = new Map();
  let rekordKalit = null;
  function rekordOl(kalit) {      // kalit: halqa va mashina (asosiy.js beradi); sahifa ochilganda va mashina almashganda
    const k = B.rekordKalit + kalit;
    if (!rekordlar.has(k)) {
      let r = null; try { r = JSON.parse(localStorage.getItem(k)); } catch (x) { r = null; }
      rekordlar.set(k, r && r.iz === iz && r.vaqt > 0 && Array.isArray(r.oraliq) && r.oraliq.length === N - 1 && r.oraliq.every(Number.isFinite) ? r : null);
    }
    if (rekordKalit !== null && k !== rekordKalit && p.boshlandi) p.yordamli = true;      // aylana o'rtasida mashina almashdi: bu aylana hech qaysisiga yozilmaydi
    rekordKalit = k; p.rekord = rekordlar.get(k); p.engYaxshi = p.rekord ? p.rekord.vaqt : null; p.farq = null;
  }
  function rekordYoz() {
    p.rekord = { iz, vaqt: p.oxirgi, oraliq: p.oxirgiOraliq }; p.engYaxshi = p.oxirgi; if (rekordKalit === null) return;
    rekordlar.set(rekordKalit, p.rekord); try { localStorage.setItem(rekordKalit, JSON.stringify(p.rekord)); } catch (x) { /* saqlanmadi: shu sahifada baribir ishlaydi */ }
  }
  function rekordUnut() {      // faqat sinov uchun: hamma mashinaning rekordi o'chadi, sahifa birinchi marta ochilgandek
    rekordlar.clear(); if (rekordKalit !== null) rekordlar.set(rekordKalit, null); p.rekord = p.engYaxshi = p.farq = null;
    try { for (const k of Object.keys(localStorage)) if (k.startsWith(B.rekordKalit)) localStorage.removeItem(k); } catch (x) { /* xotira yopiq */ }
  }

  // Mashina shu qadamda (x0,y0) dan (x1,y1) ga o'tdi. Navbatdagi darvozani oldinga qarab kesgan bo'lsa, hodisa nomini qaytaradi.
  function qadam(dt, x0, y0, x1, y1) {
    if (jarKut > 0) jarKut -= dt;
    const d = D[p.keyingi];
    const a0 = (x0 - d.x) * d.tx + (y0 - d.y) * d.ty, a1 = (x1 - d.x) * d.tx + (y1 - d.y) * d.ty;
    let hodisa = null, u = 1;
    if (a0 < 0 && a1 >= 0) {
      u = a0 / (a0 - a1);
      const lx = x0 + (x1 - x0) * u - d.x, ly = y0 + (y1 - y0) * u - d.y;
      if (Math.abs(lx * -d.ty + ly * d.tx) < d.yarim) hodisa = p.keyingi === 0 ? (p.boshlandi ? 'aylanish' : 'start') : 'nazorat';
    }
    if (!hodisa) { if (p.boshlandi) p.vaqt += dt; return null; }
    // kesish qadam ichida sodir bo'ladi: vaqt shu ulush bilan hisoblanadi
    if (p.boshlandi) p.vaqt += dt * u;
    if (hodisa === 'nazorat') { p.oraliq.push(p.vaqt); p.farq = p.rekord ? p.vaqt - p.rekord.oraliq[p.oraliq.length - 1] : null; p.vaqt += dt * (1 - u); }
    else {
      p.farq = null;
      if (hodisa === 'aylanish') {
        p.oxirgi = p.vaqt; p.oxirgiOraliq = p.oraliq; p.aylanish++; if (p.rekord) p.farq = p.vaqt - p.rekord.vaqt;
        if (!p.yordamli && (!p.rekord || p.vaqt < p.rekord.vaqt)) rekordYoz();
      }
      if (hodisa === 'aylanish') p.oxirgiJarima = p.jarima;
      p.boshlandi = true; p.vaqt = dt * (1 - u); p.oraliq = []; p.yordamli = false; p.jarima = { soni: 0, jami: 0 };
    }
    darvozalar[p.keyingi].sonish = B.darvozaKeyin;
    p.otilgan = p.keyingi; p.keyingi = (p.keyingi + 1) % N;
    belgila();
    return hodisa;
  }

  // Start joyi: start chizig'idan sal oldin, yo'lak yo'nalishida.
  const startJoyi = () => yolak.joy(yolak.uzunlik - Y.startOldin);
  // Qaytish joyi: oxirgi o'tilgan darvoza (hali hech biri o'tilmagan bo'lsa, start joyi).
  const qaytishJoyi = () => p.otilgan < 0 ? startJoyi() : yolak.joy(D[p.otilgan].s);
  function boshidan() { p.keyingi = 0; p.otilgan = -1; p.boshlandi = false; p.vaqt = 0; p.oraliq = []; p.yordamli = false; p.farq = null; p.jarima = { soni: 0, jami: 0 }; p.oxirgiJarima = null; jarS = jarKut = 0; jarimaYoz(''); for (const dv of darvozalar) dv.sonish = 0; belgila(); }

  // Sinov uchun: nuri(): eng yorug' darvozaning yorug'ligi, 0..1; ustun(i), tosin(i): i-darvoza ustunlari va to'sinining ulushi, 0..1
  return { p, soni: N, qadam, kadr, ula, urildi, nuri: () => Math.max(...darvozalar.map(dv => dv.k)), ustun: i => darvozalar[i].bor, tosin: i => darvozalar[i].tos, startJoyi, qaytishJoyi, boshidan, korinsin(v) { yashirin = !v; belgila(); }, rekordOl, rekordUnut, guruh, korsatkichlar, toSiq: { jonli, taxtalar } };
}
