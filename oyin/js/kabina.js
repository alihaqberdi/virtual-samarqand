// Haydovchi o'rnidan ko'rinish: V tugmasi (yoki ekrandagi V belgisi) bilan almashadi. yaqin.js chaqiradi.
// Kapot modelning o'zidan ko'rinadi: qolgan qismlari ichkaridan ko'rinmas materialga o'tadi (soyasi yo'lda qoladi). Old oyna ramkasi, panel, rul va
// ko'zgu shu yerda sodda shaklda yasaladi.: tunda qop-qora edi, asboblar (tezlik, aylanish) yonib turadi, rul va panel sal ochroq. Kamera quvish kamerasidan keyin shu kadrda qayta qo'yiladi, js/kamera.js ga tegilmaydi.
import * as THREE from 'three';

export const KABINA = {
  bor: true,               // false: V ishlamaydi, belgisi ham chiqmaydi
  klavish: 'KeyV',
  burchak: 62, yotiqEng: 92, tezlikda: 9, egri: 11,   // gradus: ko'rish burchagi; keng oynada yotig'i shundan oshmaydi; tezlikda qo'shiladi; m/s: shu tezlikda qo'shilganining 63 foizi
  yaqin: 0.07,             // m: yaqin kesish tekisligi (quvish kamerasida KAMERA.yaqin): panel va ramka kesilib qolmasin
  bosh: { orqaga: 0.011, yonga: 0.009, eng: 0.07, vaqt: 0.16, egil: 0.55, buril: 0.22 },   // bosh tezlanishga qarab siljiydi: m har m/s² ga, chegarasi (m), s; kuzov og'ishining shuncha ulushi; rulga qarab burilish ulushi
  aks: 0.5,                // kapotdagi osmon aksi shu ko'rinishda shuncha ulush (past burchakdan qaralganda bo'yoq oqarib ketmasin)
  // Asboblar: oyna pasti bilan rul gardishi orasida turadi (joy: 0 oynaning past cheti, 1 gardish; har mashinada ko'zdan hisoblanadi). eng: shkala oxiri, km/soat; yarim: burchak, gradus
  asbob: { joy: 0.56, radius: 0.034, oraliq: 0.043, eng: 180, yarim: 125, yoz: '#d9e6d2', qizil: '#ff5a3c', mil: 0xff7a35, fon: '#0b0d0c', yuz: '#141816', panel: 1.5, rul: 1.7 },
  yiqilish: { burchak: 0.06, siljish: 0.05, vaqt: 0.14, tebranish: 44, toliqKuch: 4.5 },      // ag'anganda bosh silkinadi: rad, m, so'nishi (s), rad/s; kamera mashina bilan birga yotadi
  // Har mashina: koz [chapga, tepaga, oldinga] m (mashina markazi, yerdan); qiya: pastga qarash, gradus; oyna: old oynaning pastki va yuqori cheti [tepaga, oldinga, yarim eni];
  // panel: [tepaga, orqa cheti oldinga]; rul: [tepaga, oldinga, radius, qiyaligi gradus]. Oynaning pastki cheti GLB dagi kuzov_oyna dan (kapotning orqa chetiga tutashadi).
  // Ko'z haqiqiy haydovchinikidan 5-10 sm baland va 10-30 sm oldinda, tomning cheti ham shuncha surilgan: tor oynada yo'l ko'proq, panel va tom kamroq ko'rinsin.
  mashina: {
    damas: { koz: [0.33, 1.47, 0.66], qiya: 5.5, oyna: { past: [1.07, 1.53, 0.68], tepa: [1.66, 1.02, 0.6] }, panel: [1.02, 1.16], rul: [0.98, 1.0, 0.19, 48] },
    matiz: { koz: [0.33, 1.27, 0.28], qiya: 3, oyna: { past: [1.01, 1.05, 0.7], tepa: [1.44, 0.6, 0.58] }, panel: [0.93, 0.78], rul: [0.84, 0.7, 0.185, 27] },
    nexia1: { koz: [0.36, 1.25, 0.12], qiya: 3, oyna: { past: [0.985, 0.8, 0.74], tepa: [1.41, 0.43, 0.6] }, panel: [0.89, 0.55], rul: [0.8, 0.5, 0.185, 25] },
  },
};
KABINA.mashina.nexia2 = KABINA.mashina.quti = KABINA.mashina.nexia1;

const USLUB = `
#korinish-belgi { position: fixed; right: 122px; top: 16px; display: flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; gap: 8px; margin: 0; padding: 6px 10px; border-radius: 12px; border: 1px solid var(--line); background: var(--glass); color: var(--ink); font: inherit; cursor: pointer; opacity: 0.8; transition: opacity 0.4s; }
#korinish-belgi kbd { min-width: 0; height: 26px; font-size: 13px; }
#korinish-belgi svg { width: 24px; height: 18px; }
#korinish-belgi.yoq { opacity: 0; pointer-events: none; }`;

export function kabinaQur(oyin) {
  const { scene, camera, mashina, hodisa, sozlama, kamera } = oyin, K = sozlama.KABINA = KABINA, ichki = new THREE.Group(), korinmas = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  ichki.name = 'kabina'; ichki.matrixAutoUpdate = false; ichki.visible = false; scene.add(ichki);
  let yoniq = false, faol = false, kalit = null, rulTor = null, millar = null, yuzT = null, milN = 0, almashgan = [], ax = 0, ay = 0, bur = 0, tez = 0, yangi = true, zt = 9, zk = 0;
  const Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), P = new THREE.Vector3(), O = new THREE.Vector3(), KES = new THREE.Plane(), KN = new THREE.Vector3(), AYL = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');

  // ---------- kabina shakli: bitta to'r (rul alohida, aylanadi). Rangi uchlarida, yorug'lik hisoblanmaydi: ichkari doim to'q ----------
  let yuzMat = null, milMat = null;
  function yasa(M) {
    for (const o of [...ichki.children]) { o.geometry.dispose(); ichki.remove(o); }
    const joy = [], rang = [], uch = (p, c) => { joy.push(...p); rang.push(c[0], c[1], c[2]); }, tort = (a, b, c, d, r1, r2 = r1) => { uch(a, r1); uch(b, r1); uch(c, r2); uch(a, r1); uch(c, r2); uch(d, r2); };
    const A = K.asbob, kul = v => { const q = v * 0.42 * A.panel; return [q, q * 1.01, q * 1.06]; }, [pY, pZ, pX] = M.oyna.past, [tY, tZ, tX] = M.oyna.tepa, [nY, nZ] = M.panel, W = pX + 0.34;      // eshik ustigacha: yon tomondan kuzovning tashqi beti ko'rinib qolmasin
    // panel: old oyna tagidan haydovchiga qarab, qirrasi yumaloq, keyin pastga
    const kesim = [[pY - 0.015, pZ + 0.05], [pY + 0.004, pZ - 0.06], [nY + 0.012, (pZ + nZ) / 2], [nY, nZ + 0.03], [nY - 0.03, nZ - 0.015], [nY - 0.13, nZ - 0.03], [nY - 0.45, nZ + 0.02]], yor = [0.05, 0.075, 0.095, 0.1, 0.075, 0.04, 0.02];
    for (let i = 0; i + 1 < kesim.length; i++) { const [y0, z0] = kesim[i], [y1, z1] = kesim[i + 1]; tort([W, y0, z0], [-W, y0, z0], [-W, y1, z1], [W, y1, z1], kul(yor[i]), kul(yor[i + 1])); }
    // asboblar soyaboni: haydovchi oldida yumaloq do'nglik
    const kx = M.koz[0], n = 18, R = 0.118, [rulY, rulZ, rulR, rulQ] = M.rul, q0 = rulQ * Math.PI / 180, aO = Math.atan2(M.koz[1] - pY, pZ - M.koz[2]), aR = Math.atan2(M.koz[1] - rulY - rulR * Math.cos(q0), rulZ + rulR * Math.sin(q0) - M.koz[2]);
    const yA = M.koz[1] - Math.tan(aO + (aR - aO) * A.joy) * (nZ - M.koz[2]), H = Math.max(0.052, yA + A.radius + 0.012 - nY), pas = Math.min(H * 0.6, 0.05);      // yA: asboblarning o'rtasi
    for (let i = 0; i < n; i++) { const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, p = a => [kx + Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.4) * R, nY + 0.002 + Math.pow(Math.sin(a), 0.5) * H], [x0, y0] = p(a0), [x1, y1] = p(a1), s = 0.07 + 0.05 * Math.sin((a0 + a1) / 2); tort([x0, Math.max(nY - 0.02, y0 - pas), nZ + 0.14], [x0, y0, nZ + 0.005], [x1, y1, nZ + 0.005], [x1, Math.max(nY - 0.02, y1 - pas), nZ + 0.14], kul(s)); uch([kx, nY, nZ + 0.02], kul(0.012)); uch([x1, y1, nZ + 0.02], kul(0.012)); uch([x0, y0, nZ + 0.02], kul(0.012)); }
    // old ustunlar: pastdan tepaga torayib, ichki tomoni ochroq
    for (const t of [1, -1]) {
      const e0 = 0.05, e1 = 0.045, a = [t * (pX - 0.01), pY - 0.03, pZ + 0.02], b = [t * (pX + e0 + 0.02), pY - 0.03, pZ - 0.04], c = [t * (tX + e1 + 0.02), tY + 0.05, tZ - 0.05], d = [t * (tX - 0.005), tY + 0.05, tZ];
      const g = [t * (pX + 0.12), pY - 0.03, pZ - 0.12], h = [t * (tX + 0.11), tY + 0.05, tZ - 0.12]; tort(a, b, c, d, kul(0.05), kul(0.085)); tort(b, g, h, c, kul(0.03), kul(0.045));
    }
    // tomning old cheti va quyosh to'siqlari
    const T1 = tX + 0.2; tort([T1, tY - 0.005, tZ + 0.02], [-T1, tY - 0.005, tZ + 0.02], [-T1, tY + 0.02, tZ - 0.12], [T1, tY + 0.02, tZ - 0.12], kul(0.07), kul(0.12)); tort([T1, tY + 0.02, tZ - 0.12], [-T1, tY + 0.02, tZ - 0.12], [-T1, tY + 0.05, tZ - 0.7], [T1, tY + 0.05, tZ - 0.7], kul(0.12), kul(0.16));
    for (const t of [1, -1]) tort([t * 0.1, tY - 0.028, tZ - 0.03], [t * (tX - 0.03), tY - 0.028, tZ - 0.03], [t * (tX - 0.03), tY + 0.01, tZ - 0.14], [t * 0.1, tY + 0.01, tZ - 0.14], kul(0.1), kul(0.14));
    // ko'zgu
    const m0 = tY - 0.075, mz = tZ - 0.02, mw = 0.115, mh = 0.032; tort([mw + 0.008, m0 + mh + 0.008, mz], [-mw - 0.008, m0 + mh + 0.008, mz], [-mw - 0.008, m0 - mh - 0.008, mz], [mw + 0.008, m0 - mh - 0.008, mz], kul(0.03)); tort([mw, m0 + mh, mz - 0.004], [-mw, m0 + mh, mz - 0.004], [-mw, m0 - mh, mz - 0.004], [mw, m0 - mh, mz - 0.004], [0.09, 0.11, 0.15], [0.05, 0.05, 0.055]); tort([0.012, m0 + mh, mz], [-0.012, m0 + mh, mz], [-0.012, tY + 0.01, mz - 0.02], [0.012, tY + 0.01, mz - 0.02], kul(0.03));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(joy, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(rang, 3));
    const tor = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); tor.frustumCulled = false; tor.name = 'kabina_ramka'; ichki.add(tor);
    // rul
    const [rY, rZ, rR, rQ] = M.rul, hal = new THREE.TorusGeometry(rR, 0.0135, 10, 44), kes = [hal]; for (const a of [0, Math.PI, -Math.PI / 2]) { const b = new THREE.BoxGeometry(rR * 0.86, 0.03, 0.012); b.translate(rR * 0.52, 0, 0.012); b.rotateZ(a); kes.push(b); } const gub = new THREE.CylinderGeometry(0.052, 0.06, 0.03, 20); gub.rotateX(Math.PI / 2); gub.translate(0, 0, 0.012); kes.push(gub);
    const rj = [], rc = []; for (const g0 of kes) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i < p.count; i++) { rj.push(p.getX(i), p.getY(i), p.getZ(i)); const v = A.rul * (0.012 + 0.034 * Math.max(0, q.getY(i) * 0.8 - q.getZ(i) * 0.35)); rc.push(v, v, v * 1.04); } g0.dispose(); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rj, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
    rulTor = new THREE.Mesh(rg, tor.material); rulTor.frustumCulled = false; rulTor.name = 'kabina_rul'; rulTor.position.set(M.koz[0], rY, rZ); rulTor.rotation.order = 'XYZ'; rulTor.userData.qiya = rQ * Math.PI / 180; ichki.add(rulTor);
    asbobQoy(kx, yA, nZ + 0.012);
  }

  // ---------- asboblar: chapda motor aylanishi, o'ngda tezlik. O'zi yonadi (yorug'lik hisoblanmaydi), kunduz ham, tunda ham bir xil o'qiladi. Yuzi bitta rasm, ikki mil alohida aylanadi ----------
  const milBurchak = u => (1 - 2 * Math.min(1, Math.max(0, u))) * K.asbob.yarim * Math.PI / 180;      // u: 0..1; musbat burchak chapga
  function asbobQoy(x, y, z) {
    const A = K.asbob, w = A.oraliq * 2 + A.radius * 2, b = A.radius * 2;
    if (!yuzT) { const B = 256, c = document.createElement('canvas'), k = c.getContext('2d'); c.height = B; c.width = Math.round(B * w / b);
      for (const [i, bol, qiz] of [[0, 8, 6.4], [1, 9, 99]]) { const cx = c.width / 2 + (i ? 1 : -1) * A.oraliq / b * B, cy = B / 2, r = B / 2 - 3; k.fillStyle = A.yuz; k.beginPath(); k.arc(cx, cy, r, 0, 7); k.fill(); k.lineWidth = 4; k.strokeStyle = 'rgba(217, 230, 210, 0.35)'; k.stroke();
        for (let j = 0; j <= bol * 2; j++) { const a = -Math.PI / 2 - milBurchak(j / bol / 2), katta = j % 2 === 0, r0 = r - (katta ? 26 : 15); k.strokeStyle = j / 2 >= qiz ? A.qizil : A.yoz; k.lineWidth = katta ? 8 : 4; k.beginPath(); k.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); k.lineTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7)); k.stroke();
          if (katta && (!i || j % 6 === 0)) { k.fillStyle = k.strokeStyle; k.font = '700 ' + (i ? 32 : 28) + 'px "Segoe UI", system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; const rt = r - (i ? 50 : 44); if (i || j % 4 === 0) k.fillText(i ? Math.round(j / 2 * A.eng / bol) : j / 2, cx + Math.cos(a) * rt, cy + Math.sin(a) * rt); } }
        k.fillStyle = 'rgba(217, 230, 210, 0.75)'; k.font = '600 22px "Segoe UI", system-ui, sans-serif'; k.textAlign = 'center'; k.fillText(i ? 'km/h' : 'x1000', cx, cy + r * 0.62); }
      yuzT = new THREE.CanvasTexture(c); yuzT.colorSpace = THREE.SRGBColorSpace; yuzT.anisotropy = 8; }
    const g = new THREE.PlaneGeometry(w, b); g.rotateY(Math.PI); const yuz = new THREE.Mesh(g, yuzMat || (yuzMat = new THREE.MeshBasicMaterial({ map: yuzT, alphaTest: 0.5, toneMapped: false, fog: false }))); yuz.name = 'kabina_asbob'; yuz.frustumCulled = false; yuz.position.set(x, y, z); ichki.add(yuz);
    millar = [1, -1].map(t => { const m = new THREE.PlaneGeometry(0.0034, A.radius * 0.92); m.translate(0, A.radius * 0.32, 0); m.rotateY(Math.PI); const o = new THREE.Mesh(m, milMat || (milMat = new THREE.MeshBasicMaterial({ color: A.mil, toneMapped: false, fog: false }))); o.name = 'kabina_mil'; o.frustumCulled = false; o.position.set(x + t * A.oraliq, y, z - 0.0015); ichki.add(o); return o; });
  }

  // Model ichkaridan: kapot (bo'yoq) faqat old tomoni bilan va old oynadan oldindagi qismi (KES tekisligi), qolgani ko'rinmas. Soya o'zgarmaydi.
  function yashir() {
    qaytar(); mashina.guruh.traverse(o => {
      if (!o.isMesh) return; const nom = o.name || '', kapot = nom === 'kuzov_boyoq' || nom === 'kuzov_tirqish';
      if (kapot) { for (const m of [].concat(o.material)) if (!almashgan.some(a => a.m === m)) if (m.uKes) { almashgan.push({ m, uKes: m.uKes, aks: m.envMapIntensity }); m.envMapIntensity *= K.aks; m.uKes.value = (K.mashina[mashina.kalit] || K.mashina.nexia1).oyna.past[1] - 0.01; } else { oyin.renderer.localClippingEnabled = true; almashgan.push({ m, side: m.side, kes: m.clippingPlanes, aks: m.envMapIntensity }); m.envMapIntensity *= K.aks; m.side = THREE.FrontSide; m.clippingPlanes = [KES]; m.needsUpdate = true; } } else { almashgan.push({ o, material: o.material }); o.material = Array.isArray(o.material) ? o.material.map(() => korinmas) : korinmas; }
    });
  }
  function qaytar() { for (const a of almashgan) if (a.o) a.o.material = a.material; else if (a.uKes) { a.uKes.value = -100; a.m.envMapIntensity = a.aks; } else { a.m.side = a.side; a.m.clippingPlanes = a.kes; a.m.envMapIntensity = a.aks; a.m.needsUpdate = true; } almashgan = []; }

  const uslub = document.createElement('style'); uslub.textContent = USLUB; document.head.appendChild(uslub);
  const belgi = document.createElement('button'); belgi.id = 'korinish-belgi'; belgi.type = 'button'; belgi.tabIndex = -1; belgi.className = 'soya yoq'; belgi.setAttribute('aria-label', 'Ko\'rinishni almashtirish');
  belgi.innerHTML = '<kbd>V</kbd><svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="13" cy="10" r="8"/><circle cx="13" cy="10" r="2.4"/><path d="M5.4 8.4h15.2M13 12.4V18"/></svg>';
  document.body.insertBefore(belgi, document.getElementById('yuklash'));
  const sahnada = () => !!(oyin.tanlash && oyin.tanlash.holat && oyin.tanlash.holat().holat === 'sahna'), bandmi = () => sahnada() || !!oyin.pauzada;      // tanlash qatori yoki xarita ochiq
  const almash = v => { if (!K.bor) return yoniq; yoniq = v === undefined ? !yoniq : !!v; return yoniq; };
  window.addEventListener('keydown', e => { if (e.code !== K.klavish || e.repeat || e.ctrlKey || e.metaKey || e.altKey || bandmi()) return; e.preventDefault(); almash(); });
  belgi.addEventListener('pointerdown', e => { e.preventDefault(); if (!bandmi()) almash(); });
  hodisa.on('mashina', () => { if (faol) { chiq(); } kalit = null; });
  hodisa.on('agandi', m => { zt = 0; zk = Math.min(1, ((m && m.kuch) || 0) / K.yiqilish.toliqKuch); });

  function kir() { faol = true; yangi = true; ichki.visible = true; yashir(); camera.near = K.yaqin; camera.updateProjectionMatrix(); }
  function chiq() { faol = false; ichki.visible = false; qaytar(); camera.near = sozlama.KAMERA.yaqin; camera.updateProjectionMatrix(); kamera.tikla(mashina.kor); }

  function kadr(dt) {
    const sahna = bandmi(); belgi.classList.toggle('yoq', !K.bor || sahna);
    const kerak = yoniq && !sahnada() && mashina.guruh.visible;
    if (kerak !== faol) { if (kerak) kir(); else chiq(); }
    if (!faol) return;
    const nom = mashina.kalit, M = K.mashina[nom] || K.mashina.nexia1, h = mashina.h, B = K.bosh; if (kalit !== nom) { kalit = nom; yasa(M); }
    if (!almashgan.some(a => a.o && a.o.material === korinmas) && mashina.guruh.children.length) yashir();      // model keyinroq yuklangan bo'lsa
    if (dt > 0) {
      const a = Math.min(12, Math.max(-12, h.aBoy)), b = Math.min(10, Math.max(-10, h.aYon)), s = yangi ? 1 : 1 - Math.exp(-dt / B.vaqt);
      ax += ((yangi ? 0 : a) - ax) * s; ay += (b - ay) * s; bur += ((h.burchak || 0) - bur) * s; tez += ((1 - Math.exp(-Math.abs(h.vf) / K.egri)) - tez) * (yangi ? 1 : 1 - Math.exp(-dt * 3)); yangi = false;
    }
    mashina.guruh.updateMatrixWorld(true); ichki.matrix.copy(mashina.kuzov.matrixWorld); ichki.matrixWorldNeedsUpdate = true;
    rulTor.rotation.set(rulTor.userData.qiya, 0, 0); rulTor.rotateZ(bur * 9);      // rul g'ildirakdan ko'proq buriladi; o'ngga burilganda haydovchiga soat mili bo'yicha
    milN += (Math.min(1, (h.aylanishNisbat || 0)) - milN) * (dt > 0 ? 1 - Math.exp(-dt * 14) : 0); millar[0].rotation.z = -milBurchak(milN * 0.82); millar[1].rotation.z = -milBurchak(Math.abs(h.vf) * 3.6 / K.asbob.eng);      // haydovchi mil orqasidan qaraydi (-z tomondan): ishorasi teskari
    KN.set(0, 0, 1).transformDirection(mashina.kuzov.matrixWorld); KES.setFromNormalAndCoplanarPoint(KN, O.set(0, 0, M.oyna.past[1] - 0.01).applyMatrix4(mashina.kuzov.matrixWorld));
    // ko'z: kuzov bilan yuradi, tezlanishda sal orqaga va yonga siljiydi; qarash kuzov og'ishining bir qismini oladi
    const chek = v => Math.min(B.eng, Math.max(-B.eng, v));
    P.set(M.koz[0] + chek(ay * B.yonga), M.koz[1], M.koz[2] - chek(ax * B.orqaga)).applyMatrix4(mashina.kuzov.matrixWorld);
    mashina.guruh.getWorldQuaternion(Q); mashina.kuzov.getWorldQuaternion(Q1); Q.slerp(Q1, B.egil);
    E.set(-M.qiya * Math.PI / 180, Math.PI - bur * B.buril, 0); AYL.setFromEuler(E); camera.quaternion.copy(Q).multiply(AYL); camera.position.copy(P);
    zt += dt; if (zt < K.yiqilish.vaqt * 5) { const Y = K.yiqilish, e = zk * Math.exp(-zt / Y.vaqt); camera.rotateZ(Math.sin(zt * Y.tebranish) * Y.burchak * e); camera.rotateX(Math.sin(zt * Y.tebranish * 0.8 + 0.6) * Y.burchak * 0.6 * e); camera.position.y += Math.abs(Math.sin(zt * Y.tebranish * 0.5)) * Y.siljish * e; }
    const eng = 2 * Math.atan(Math.tan(K.yotiqEng * Math.PI / 360) / camera.aspect) * 180 / Math.PI, f = Math.min(K.burchak, eng) + K.tezlikda * tez;
    if (Math.abs(camera.fov - f) > 0.01 || camera.near !== K.yaqin) { camera.fov = f; camera.near = K.yaqin; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }
  // Salon oldindan, yashirin holda quriladi: shaderlarini ochilish.js fonda yig'adi (yashirin narsalar navbati). Usiz birinchi `V` da yig'ilardi
  kalit = mashina.kalit; yasa(K.mashina[kalit] || K.mashina.nexia1); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); const o = new THREE.Mesh(g, korinmas); o.name = 'kabina_korinmas'; o.frustumCulled = false; ichki.add(o); }

  return { kadr, almash, KABINA: K, holat: () => ({ yoniq, faol, mashina: kalit, burchak: +camera.fov.toFixed(1), ax: +ax.toFixed(2), ay: +ay.toFixed(2), yashirin: almashgan.length }) };
}
