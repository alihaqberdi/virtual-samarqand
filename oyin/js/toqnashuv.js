// To'qnashuv: binolar va yodgorliklar izlari (poligonlar) katakli jadvalga solinadi, mashina doiralar bilan tekshiriladi.
// Faqat sahnada chizilgan narsa to'siq bo'ladi: ko'rinmaydigan devor bo'lmasin.
import { BOUNDS, WIDTH, DEPTH, inBounds, pointInRing, signedArea, makeFrame } from '../../samarqand/js/util.js';

const KATAK = 16;                         // jadval katagi, metr
const CHET = 8;                           // maket chetidan shuncha ichkarida ko'rinmas chegara

// qoshimcha (ixtiyoriy): { doiralar: [[x, y, tana radiusi, toj markazi balandligi, toj radiusi, toj yarim bo'yi], ...] daraxtlar;
//   tojShakli(t): toj sirtining t dan pastdagi eng katta gorizontal radiusi (birlik tojda, t = -1..1); balandlik: mashina tomi (m);
//   poligonlar: [[[x, y], ...], ...] burilish taxtachalari;
//   joylar: [{ nom, holat }, ...] yangi joylar (samarqand/js/kocha/joy.js): shaklini almashtirgan joyning eski izi to'siq bo'lmaydi;
//   jonli: [[x, y, r], ...] ko'rinib-yo'qoladigan doiralar (nazorat darvozasining ustunlari): ro'yxatni egasi o'zgartirib turadi }
// Nimaga tegilgani out.nima da qaytadi: 'bino' (bino, yodgorlik, havza qirg'og'i, maket cheti), 'taxta', 'daraxt', 'ustun' yoki qo'shilgan to'siqning nomi ('mashina').
export function toqnashuvQur(city, sites, qoshimcha = {}) {
  const poly = [], polyNima = [], polyUst = [], BALAND = 1e6;      // polyUst: iz ustining balandligi (sahna metri), har nuqtasida; null: baland devor. Faqat kamera uchun (nur): to'qnashuv balandlikka qaramaydi
  const son = { bino: 0, yodgorlik: 0, taxta: 0, havza: 0 };
  // Eski yodgorlikning izi (polyEski: joylar ro'yxatidagi tartib raqami + 1) yangi shakl ko'ringan kadrgacha turadi, keyin o'chadi: aks holda yangi hovlida ko'rinmas devor qolardi.
  // Yangi joy o'chiq yoki xato bergan bo'lsa, ekranda eskisi turibdi: izi ham qoladi.
  const joylar = qoshimcha.joylar || [], polyEski = []; let eskiNom = 0;
  const eskiIz = (nom, fn) => { eskiNom = joylar.findIndex(j => j.nom === nom) + 1; fn(); eskiNom = 0; };
  const qosh = (pts, tur) => {
    if (pts.length < 3) return;
    polyEski.push(eskiNom);
    const tes = signedArea(pts) < 0, ust = pts.ust === undefined ? null : Array.isArray(pts.ust) ? pts.ust.slice() : pts.map(() => pts.ust); if (tes && ust) ust.reverse();
    poly.push(tes ? pts.slice().reverse() : pts); polyUst.push(ust);   // hammasi soat miliga teskari: tashqi normal bir xil hisoblanadi
    polyNima.push(tur === 'taxta' || tur === 'havza' || tur === 'devor' ? tur : 'bino');
    son[tur]++;
  };
  // ramkaning mahalliy koordinatasida to'rtburchak va doira
  const tort = (f, lx, lz, w, d) => { const hw = w / 2, hd = d / 2; qosh([f.toMap(lx - hw, lz - hd), f.toMap(lx + hw, lz - hd), f.toMap(lx + hw, lz + hd), f.toMap(lx - hw, lz + hd)], 'yodgorlik'); };
  const doira = (f, lx, lz, r, n = 10) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push(f.toMap(lx + Math.cos(a) * r, lz + Math.sin(a) * r)); } qosh(p, 'yodgorlik'); };

  // Peshtoqli bino: tashqi devor (yarim eni hw, orqasi z0, old yuzi z1), peshtoq (yarim eni pe, old yuzi old) va uning ravog'i (yarim eni ae,
  // orqa devori ich): ravoq ichiga kirsa bo'ladi. Bitta yaxlit poligon: ichida ortiqcha qirra yo'q, mashina ulangan joyga ilinmaydi.
  const ravoqli = (f, cx, hw, z0, z1, pe, old, ae, ich) => qosh([[-hw, z0], [hw, z0], [hw, z1], [pe, z1], [pe, old], [ae, old], [ae, ich], [-ae, ich], [-ae, old], [-pe, old], [-pe, z1], [-hw, z1]].map(q => f.toMap(cx + q[0], q[1])), 'yodgorlik');

  // ---------- oddiy binolar: buildBuildings qaysilarini chizsa, o'shalar ----------
  for (const b of city.buildings) {
    if (!inBounds(b.cx, b.cy, 3) || sites.zoneHit(b.cx, b.cy)) continue;
    let tashqarida = false;
    for (const p of b.pts) if (!inBounds(p[0], p[1], 0.5)) { tashqarida = true; break; }
    if (!tashqarida) qosh(b.pts, 'bino');
  }

  // ---------- yodgorliklar: monuments.js dagi shakllarning yerdagi izi ----------
  const F = sites.F, C = sites.courts;
  // Registon madrasalari: devor, peshtoq va ravog'i, peshtoq chetidagi ikki ustun, to'rt burchakdagi minoralar. Sonlar monuments.js dan
  // (buildMadrasah, addPortal): pw peshtoq eni, aw ravoq eni, ch ravoq chuqurligi (orqa yuzi 0,12 m beriroq), mr minora radiusi.
  // sites.registonIz: relyefli sahifada (yer.js) madrasalarning haqiqiy izi, nuqtalar ro'yxati: shunda pastdagi eski shakllar kerak emas
  for (const p of sites.registonIz || []) qosh(p, 'yodgorlik');
  for (const [k, pw, aw, ch, mr] of sites.registonIz ? [] : [['ulughbek', 31, 16.5, 7, 2.6], ['sherdor', 31, 16.5, 7, 2.6], ['tillakori', 25, 13, 6.5, 2.3]]) {
    const f = F[k], hw = f.W / 2, hd = f.D / 2, old = hd + 1.4;
    ravoqli(f, 0, hw, -hd, hd, pw / 2, old, aw / 2, old - ch + 0.12);
    for (const sx of [-1, 1]) { doira(f, sx * (pw / 2 - 0.2), hd + 1.5, 1.05); for (const sz of [-1, 1]) doira(f, sx * (hw - mr * 0.75), sz * (hd - mr * 0.75), mr * 1.25); }
  }
  doira(F.chorsu, 0, 0, 14.6, 12);
  eskiIz('guramir', () => {
    // Go'ri Amir: maqbara, ikki galereya, hovli devorlari va darvozaxona (ravog'i bilan)
    const f = F.guramir, c = C.guramir, zS = c.z - c.d / 2, zN = c.z + c.d / 2, mz = zS - 11.5, mx = c.x - 0.5;
    doira(f, mx, mz, 11.9, 12);
    tort(f, mx + 13.5, mz + 1, 9, 19); tort(f, mx - 13, mz + 1, 7, 14);
    ravoqli(f, c.x, c.w / 2 + 1.8, zS - 1.8, zN + 1.8, 6.25, zN + 3.6, 3.5, zN + 3.6 - 4.6 + 0.12);
  });
  eskiIz('ruhobod', () => tort(F.rukhobod, 0, 0, F.rukhobod.W, F.rukhobod.D));
  eskiIz('oqsaroy', () => tort(F.aksaray, 0, 0, F.aksaray.W, F.aksaray.D));
  {
    const f = F.bibikhanym, hw = f.W / 2, hd = f.D / 2;       // Bibixonim: devor bilan o'ralgan hovli butunligicha, darvozaxona ravog'i ochiq
    ravoqli(f, 0, hw, -hd, hd - 1.2, 18, hd - 1, 9, hd - 1 - 9 + 0.12);
    for (const sx of [-1, 1]) { doira(f, sx * 19.6, hd - 4, 3.3, 16); doira(f, sx * (hw - 1.5), -hd + 1.5, 2.8); doira(f, sx * (hw - 1.5), hd - 2, 2.8); }
  }
  tort(F.bibimaus, 0, 0, F.bibimaus.W + 6, F.bibimaus.D + 6);
  tort(F.hazratkhizr, 0, 0, F.hazratkhizr.W + 12, F.hazratkhizr.D + 10);
  tort(F.karimov, 0, 0, 9.5, 9.5);
  // Siyob bozori darvozasi: ravoqlar ochiq, faqat ustunlari to'siq
  for (const [x0, x1] of [[-15, -12.4], [-6.8, -3.8], [3.8, 6.8], [12.4, 15]]) tort(F.siabGate, (x0 + x1) / 2, 0, x1 - x0, 3.2);
  // Amir Temur haykali poydevori
  eskiIz('bulvar', () => doira(makeFrame(-926, -492, 0, 1, 1, 1), 0, 0, 6.5, 12));
  // Shohi Zinda: maqbaralar (qutilar) va alohida turgan gumbaz asoslari, kirish peshtoqining ikki ustuni
  for (const b of city.buildings) {
    if (!pointInRing(b.cx, b.cy, sites.szPoly)) continue;
    const o = b.obb, baraban = b.pts.length >= 8 && Math.abs(o.w - o.d) < 1.6 && o.w < 12.5;
    if (baraban) qosh(b.pts, 'yodgorlik');
    else if (Math.min(o.w, o.d) > 2.4) {
      const ux = o.ux * o.w / 2, uy = o.uy * o.w / 2, vx = -o.uy * o.d / 2, vy = o.ux * o.d / 2;
      qosh([[o.cx - ux - vx, o.cy - uy - vy], [o.cx + ux - vx, o.cy + uy - vy], [o.cx + ux + vx, o.cy + uy + vy], [o.cx - ux + vx, o.cy - uy + vy]], 'yodgorlik');
    }
  }
  { const f = makeFrame(1049, 760, 0.119, -0.993, 13.5, 4.5); for (const sx of [-1, 1]) tort(f, sx * 4.8, -2.25, 3.9, 4.5); }
  // Havzalar: suv ustidan yurib bo'lmaydi, qirg'og'i to'siq (kamera ustidan ko'raveradi). Ustidan chizilgan yo'l (ko'prik) o'tgan havza
  // qo'shilmaydi: ko'rinib turgan yo'lda ko'rinmas devor bo'lmasin. Ariq va kanallar to'siq emas.
  const kesadi = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
  const koprikli = p => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    for (const rd of city.roads) {
      if (rd.fl & 2) continue;                                             // tunnel chizilmaydi
      for (let i = 0; i < rd.pts.length - 1; i++) {
        const a = rd.pts[i], b = rd.pts[i + 1];
        if (Math.max(a[0], b[0]) < x0 || Math.min(a[0], b[0]) > x1 || Math.max(a[1], b[1]) < y0 || Math.min(a[1], b[1]) > y1) continue;
        if (pointInRing(a[0], a[1], p)) return true;
        for (let j = 0; j < p.length; j++) if (kesadi(a, b, p[j], p[(j + 1) % p.length])) return true;
      }
    }
    return false;
  };
  for (const a of city.areas) if (a.kind === 'water' && a.pts.every(p => inBounds(p[0], p[1], 0.5)) && !koprikli(a.pts)) qosh(a.pts, 'havza');
  const havzalar = poly.filter((p, i) => polyNima[i] === 'havza');
  // o'yin qo'shgan qattiq narsalar: keskin burilishdagi sariq taxtachalar (ingichka to'rtburchak)
  for (const p of qoshimcha.poligonlar || []) qosh(p, 'taxta');
  if (qoshimcha.devorlar) { son.devor = 0; for (const p of qoshimcha.devorlar) qosh(p, 'devor'); }      // yangi ko'chaning hovli devorlari va darvozalari (kocha.js, qalinligi 0,5 m)

  // ---------- katakli jadval ----------
  let nE = 0; for (const p of poly) nE += p.length;
  const ax = new Float32Array(nE), ay = new Float32Array(nE), bx = new Float32Array(nE), by = new Float32Array(nE);
  const nx = Math.ceil(WIDTH / KATAK), ny = Math.ceil(DEPTH / KATAK);
  const kx = x => Math.min(nx - 1, Math.max(0, Math.floor((x - BOUNDS.minX) / KATAK)));
  const ky = y => Math.min(ny - 1, Math.max(0, Math.floor((y - BOUNDS.minY) / KATAK)));
  const bosh = new Int32Array(nx * ny + 1);
  const eTur = new Uint8Array(nE), ustA = new Float32Array(nE).fill(BALAND), ustB = new Float32Array(nE).fill(BALAND);          // qirra kimniki: 0 bino yoki yodgorlik, 1 burilish taxtachasi, 2 havza qirg'og'i; ikki uchida ustining balandligi
  { let e = 0; for (let q = 0; q < poly.length; q++) { const p = poly[q], tx = polyNima[q] === 'taxta' ? 1 : polyNima[q] === 'havza' ? 2 : polyNima[q] === 'devor' ? 3 : 0; for (let i = 0; i < p.length; i++, e++) { const a = p[i], b = p[(i + 1) % p.length]; ax[e] = a[0]; ay[e] = a[1]; bx[e] = b[0]; by[e] = b[1]; eTur[e] = tx; if (polyUst[q]) { ustA[e] = polyUst[q][i]; ustB[e] = polyUst[q][(i + 1) % p.length]; } } } }
  const eEski = new Uint8Array(nE), yopiq = new Uint8Array(joylar.length + 1);      // qirra qaysi joyning eski izi (0: hech qaysisi); yopiq: shu joy yangilandi, eski izi hisobga olinmaydi
  { let e = 0; for (let q = 0; q < poly.length; q++) for (let i = 0; i < poly[q].length; i++) eEski[e++] = polyEski[q]; }
  const joyQara = () => { for (let i = 0; i < joylar.length; i++) yopiq[i + 1] = joylar[i].holat === 'tayyor' ? 1 : 0; };
  joyQara();
  const kataklar = (e, fn) => {
    const x0 = kx(Math.min(ax[e], bx[e])), x1 = kx(Math.max(ax[e], bx[e])), y0 = ky(Math.min(ay[e], by[e])), y1 = ky(Math.max(ay[e], by[e]));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(y * nx + x);
  };
  for (let e = 0; e < nE; e++) kataklar(e, c => { bosh[c + 1]++; });
  for (let c = 0; c < nx * ny; c++) bosh[c + 1] += bosh[c];
  const royxat = new Int32Array(bosh[nx * ny]), joy = bosh.slice(0, nx * ny);
  for (let e = 0; e < nE; e++) kataklar(e, c => { royxat[joy[c]++] = e; });
  // Umumiy jadval yasovchi: chegara(i) -> [x0, x1, y0, y1] (i-narsa tegadigan kataklar). Qaytaradi: [bosh, royxat].
  const jadval = (n, chegaraFn) => {
    const b = new Int32Array(nx * ny + 1), ch = new Array(n);
    for (let i = 0; i < n; i++) { const q = ch[i] = chegaraFn(i); for (let y = q[2]; y <= q[3]; y++) for (let x = q[0]; x <= q[1]; x++) b[y * nx + x + 1]++; }
    for (let c = 0; c < nx * ny; c++) b[c + 1] += b[c];
    const r = new Int32Array(b[nx * ny]), j = b.slice(0, nx * ny);
    for (let i = 0; i < n; i++) { const q = ch[i]; for (let y = q[2]; y <= q[3]; y++) for (let x = q[0]; x <= q[1]; x++) r[j[y * nx + x]++] = i; }
    return [b, r];
  };

  // ---------- doira to'siqlar: daraxtlar (har biri markazi tushgan katakda turadi) ----------
  // To'siq faqat tana. Toj (barglar) sozlama.DARAXT.tojTosiq yoqilsagina qo'shiladi: mashina tomidan pastga tushgan joyida (H > 0).
  // O'lchov (chizilgan to'rdan): tik daraxtda (1514 ta) toj yerdan 1,61-2,24 m da boshlanadi, keng bargli daraxtda (8294 ta)
  // 2,11-4,85 m da. Past mashina tojning tagidan o'tadi. Damasning (1,92 m) tomi yonlab tegsa bargga sal kiradi, oldidan urilsa kirmaydi (old oyna yotiq).
  const DL = qoshimcha.doiralar || [], nD = DL.length, tojShakli = qoshimcha.tojShakli || (() => 0);
  const dX = new Float32Array(nD), dY = new Float32Array(nD), dR = new Float32Array(nD);
  let dEng = 0, tomBalandligi = 0;
  for (let i = 0; i < nD; i++) { dX[i] = DL[i][0]; dY[i] = DL[i][1]; }
  // H: mashina tomining yerdan balandligi (m), 0: toj hisobga olinmaydi. Har daraxtning to'siq radiusi = max(tana, tojning H dan pastdagi eng katta radiusi).
  function balandlikQoy(H) {
    tomBalandligi = H; dEng = 0;
    let tojli = 0;
    for (let i = 0; i < nD; i++) {
      const d = DL[i];
      let r = d[2];
      if (d.length > 5 && d[5] > 0 && H > 0) { const rt = d[4] * tojShakli((H - d[3]) / d[5]); if (rt > r) { r = rt; tojli++; } }
      dR[i] = r; if (r > dEng) dEng = r;
    }
    son.tojTosiq = tojli; son.tomBalandligi = H;
    return tojli;
  }
  balandlikQoy(qoshimcha.balandlik || 0);
  const [dBosh, dRoyxat] = jadval(nD, i => { const cx = kx(dX[i]), cy = ky(dY[i]); return [cx, cx, cy, cy]; });
  const jonli = qoshimcha.jonli || [];
  // Mashina qutisi (markazi x, y; oldinga yo'nalishi cf, sf; yarim uzunligi hl, yarim eni hw) va bitta doira (qx, qy, qr).
  // Kesishsa chuqurligini qaytaradi; tn: mashinani itarish yo'nalishi (nx, ny) va tegish nuqtasi markazga nisbatan (rx, ry).
  const tn = { nx: 0, ny: 0, rx: 0, ry: 0 };
  const qutiga = (x, y, cf, sf, hl, hw, qx, qy, qr) => {
    const dx = qx - x, dy = qy - y, lx = dx * cf + dy * sf, ly = dy * cf - dx * sf;      // doira markazi mashina o'qlarida: oldinga, chapga
    const cx = lx < -hl ? -hl : lx > hl ? hl : lx, cy = ly < -hw ? -hw : ly > hw ? hw : ly, ex = lx - cx, ey = ly - cy, d2 = ex * ex + ey * ey;
    let ax, ay, ch;
    if (d2 > 1e-12) {                                                                    // markaz qutidan tashqarida
      if (d2 >= qr * qr) return 0;
      const d = Math.sqrt(d2); ax = -ex / d; ay = -ey / d; ch = qr - d;
    } else {                                                                             // markaz quti ichida: eng yaqin tomondan chiqariladi
      const px = hl - Math.abs(lx), py = hw - Math.abs(ly);
      if (px < py) { ax = lx >= 0 ? -1 : 1; ay = 0; ch = px + qr; } else { ax = 0; ay = ly >= 0 ? -1 : 1; ch = py + qr; }
    }
    tn.nx = ax * cf - ay * sf; tn.ny = ax * sf + ay * cf; tn.rx = cx * cf - cy * sf; tn.ry = cx * sf + cy * cf;
    return ch;
  };
  // Mashina qutisi doira to'siqlarga (daraxt tanasi, ko'rinib turgan darvoza ustuni) tegdimi: eng chuqur kirgani out ga yoziladi.
  function qutiTek(x, y, cf, sf, hl, hw, out) {
    let eng = 0;
    if (nD) {
      const m = Math.hypot(hl, hw) + dEng, a0 = kx(x - m), a1 = kx(x + m), b0 = ky(y - m), b1 = ky(y + m);
      for (let cy = b0; cy <= b1; cy++) for (let cx = a0; cx <= a1; cx++) {
        const c = cy * nx + cx;
        for (let k = dBosh[c]; k < dBosh[c + 1]; k++) {
          const i = dRoyxat[k], ch = qutiga(x, y, cf, sf, hl, hw, dX[i], dY[i], dR[i]);
          if (ch > eng) { eng = ch; out.nx = tn.nx; out.ny = tn.ny; out.rx = tn.rx; out.ry = tn.ry; out.nima = DL[i][6] || 'daraxt'; }
        }
      }
    }
    for (let i = 0; i < jonli.length; i++) {
      const q = jonli[i], ch = qutiga(x, y, cf, sf, hl, hw, q[0], q[1], q[2]);
      if (ch > eng) { eng = ch; out.nx = tn.nx; out.ny = tn.ny; out.rx = tn.rx; out.ry = tn.ry; out.nima = 'ustun'; }
    }
    if (eng <= 0) return false;
    out.chuqur = eng;
    return true;
  }

  // ---------- qo'shiladigan va olinadigan to'siqlar: burilgan to'rtburchak (turgan mashina) ----------
  // qosh({ x, y, yon, uzunlik, en, nima }) -> id; ol(id). yon: mashinadagi kabi burchak (rad), oldinga = (cos yon, sin yon).
  // Soni oz deb hisoblanadi (har doira har to'siq bilan tekshiriladi), jadvalga solinmaydi. Ko'rinishini qo'shgan modul chizadi.
  // Surilishi (sozlama.TURGAN): qosh ga massa (kg) berilsa, urilganda joyidan siljiydi. holat(id): hozirgi { x, y, yon, tezlik } (doim bitta obyekt),
  // joyiga(id): qo'yilgan joyiga qaytadi. turt() ni mashina.js, qadam() ni main.js har fizika qadamida chaqiradi.
  const TQ = [], TG = qoshimcha.turgan || { surilsin: false }, tek2 = { nx: 0, ny: 0, chuqur: 0 }, imp = { n: 0, t: 0 };
  let tqId = 0;
  const qis = (v, a, b) => v < a ? a : v > b ? b : v, turibdi = t => t.vx === 0 && t.vy === 0 && t.w === 0;
  const joylaQ = (t, x, y, yon) => { t.x = x; t.y = y; t.yon = yon; t.cf = Math.cos(yon); t.sf = Math.sin(yon); };
  // Turgan mashinaga (t) markazidan (px, py) nuqtada zarba. (nx, ny): t dan urgan jismga normal; vn < 0: yaqinlashish, vt: (-ny, nx) bo'ylab sirg'alish
  // tezligi (m/s); uMas: urgan jismning shu nuqtadagi teskari massasi (1/kg). Impulsni (N·s) qaytaradi yoki null: qimirlamadi, devordek.
  function turt(t, px, py, nx, ny, vn, vt, uMas, e, ishq) {
    if (!t.massa || !TG.surilsin) return null;
    const m = t.massa, rn = px * ny - py * nx, rt = px * nx + py * ny;
    const Jn = -(1 + e) * vn / (uMas + (1 + rn * rn / t.j) / m), Jt = qis(-vt / (uMas + (1 + rt * rt / t.j) / m), -ishq * Jn, ishq * Jn);
    const dx = -(Jn * nx - Jt * ny) / m, dy = -(Jn * ny + Jt * nx) / m, dw = -(rn * Jn + rt * Jt) / (m * t.j);
    let k = 1;
    if (turibdi(t)) { const v = Math.hypot(dx, dy); if (v <= TG.ushlash) return null; k = 1 - TG.ushlash / v; }      // kuchsiz turtkini bamper, osma va ishqalanish yutadi
    t.vx += dx * k; t.vy += dy * k; t.w = qis(t.w + dw * k, -TG.engAyl, TG.engAyl);
    imp.n = Jn; imp.t = Jt; return imp;
  }
  // Ikki mashina tekkan yuzaning o'rtasi: ikki to'rtburchak kesishmasining og'irlik markazi (xaritada, out.x, out.y). Zarba bitta chuqur doiradan emas,
  // shu nuqtadan beriladi: to'g'ri orqadan urilganda turgan mashina aylanib ketmaydi, burchagidan urilsa buriladi. (x, y, cf, sf, hl, hw): urgan mashina.
  // Kesishma bo'lmasa false (chaqirgan joy doiraning nuqtasida qoladi). 3 va 6 sm: to'qnashuv doiralari qutidan sal chiqib turadi.
  let kesA = new Float64Array(24), kesB = new Float64Array(24);
  function tegishOrtasi(x, y, cf, sf, hl, hw, t, out) {
    let A = kesA, B = kesB, n = 4;
    for (let i = 0; i < 4; i++) {
      const a = (i === 0 || i === 3 ? 1 : -1) * (hl + 0.03), b = (i < 2 ? 1 : -1) * (hw + 0.06), dx = x + cf * a - sf * b - t.x, dy = y + sf * a + cf * b - t.y;
      A[2 * i] = dx * t.cf + dy * t.sf; A[2 * i + 1] = dy * t.cf - dx * t.sf;
    }
    for (let k = 0; k < 4 && n > 2; k++) {                                  // turgan mashinaning to'rt tomoni bilan navbatma-navbat kesiladi
      const o = k >> 1, ish = k & 1 ? -1 : 1, ch = (o ? t.hw : t.hl) + 0.03; let m = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, p = ch - ish * A[2 * i + o], q = ch - ish * A[2 * j + o];
        if (p >= 0) { B[2 * m] = A[2 * i]; B[2 * m + 1] = A[2 * i + 1]; m++; }
        if (p >= 0 !== q >= 0) { const u = p / (p - q); B[2 * m] = A[2 * i] + (A[2 * j] - A[2 * i]) * u; B[2 * m + 1] = A[2 * i + 1] + (A[2 * j + 1] - A[2 * i + 1]) * u; m++; }
      }
      const c = A; A = B; B = c; n = m;
    }
    if (n < 3) return false;
    let S = 0, mx = 0, my = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = A[2 * i] * A[2 * j + 1] - A[2 * j] * A[2 * i + 1]; S += c; mx += (A[2 * i] + A[2 * j]) * c; my += (A[2 * i + 1] + A[2 * j + 1]) * c; }
    if (Math.abs(S) < 1e-6) return false;
    mx /= 3 * S; my /= 3 * S; out.x = t.x + mx * t.cf - my * t.sf; out.y = t.y + mx * t.sf + my * t.cf;
    return true;
  }
  const orta2 = { x: 0, y: 0 };
  // Siljiyotgan mashina bino, daraxt, ustun yoki boshqa turgan mashinaga yetsa: chiqariladi va zarba oladi (shakli o'yinchi mashinasiniki kabi 7 doira va quti).
  function surilganTegsa(t) {
    const R = t.hw + 0.05, a = t.hl - R, bo = t.hl - 0.3, bc = t.hw - 0.3, m = t.massa;
    for (let u = 0; u < 4; u++) {
      let eng = 0, nx = 0, ny = 0, rx = 0, ry = 0, q = null;
      for (let i = 0; i < 7; i++) {
        const la = i < 3 ? a * (1 - i) : i < 5 ? bo : -bo, lb = i < 3 ? 0 : i % 2 ? bc : -bc, r = i < 3 ? R : 0.3, ox = t.cf * la - t.sf * lb, oy = t.sf * la + t.cf * lb;
        if (doiraTek(t.x + ox, t.y + oy, r, tek2, t) && tek2.chuqur > eng) { eng = tek2.chuqur; nx = tek2.nx; ny = tek2.ny; rx = ox - nx * r; ry = oy - ny * r; q = tek2.tq; }
      }
      if (qutiTek(t.x, t.y, t.cf, t.sf, t.hl, t.hw, tek2) && tek2.chuqur > eng) { eng = tek2.chuqur; nx = tek2.nx; ny = tek2.ny; rx = tek2.rx; ry = tek2.ry; q = null; }
      if (eng <= 0) return;
      if (q && tegishOrtasi(t.x, t.y, t.cf, t.sf, t.hl, t.hw, q, orta2)) { rx = orta2.x - t.x; ry = orta2.y - t.y; }
      t.x += nx * eng; t.y += ny * eng;
      const px = q ? t.x + rx - q.x : 0, py = q ? t.y + ry - q.y : 0;
      const ux = t.vx - t.w * ry - (q ? q.vx - q.w * py : 0), uy = t.vy + t.w * rx - (q ? q.vy + q.w * px : 0), vn = ux * nx + uy * ny;
      if (vn >= 0) continue;
      const vt = uy * nx - ux * ny, rn = rx * ny - ry * nx, rt = rx * nx + ry * ny, uM = (1 + rn * rn / t.j) / m;
      const z = q && turt(q, px, py, nx, ny, vn, vt, uM, TG.sakrash, 0.3), Jn = z ? z.n : -(1 + TG.sakrash) * vn / uM, Jt = z ? z.t : qis(-vt * m / (1 + rt * rt / t.j), -0.3 * Jn, 0.3 * Jn);
      t.vx += (Jn * nx - Jt * ny) / m; t.vy += (Jn * ny + Jt * nx) / m; t.w = qis(t.w + (rn * Jn + rt * Jt) / (m * t.j), -TG.engAyl, TG.engAyl);
    }
  }
  const tosiq = {
    havzalar,                                                              // to'siq bo'lgan hovuzlar: [[[x, y], ...], ...], soat miliga teskari (hoshiyasini suv.js chizadi)
    qosh(o) {
      const t = { id: ++tqId, x: +o.x, y: +o.y, yon: o.yon || 0, cf: Math.cos(o.yon || 0), sf: Math.sin(o.yon || 0), hl: o.uzunlik / 2, hw: o.en / 2, nima: o.nima || 'mashina', massa: o.massa > 0 ? +o.massa : 0, vx: 0, vy: 0, w: 0, tezlik: 0 };
      t.j = (o.uzunlik * o.uzunlik + o.en * o.en) / 12; t.bosh = [t.x, t.y, t.yon];      // j: aylanish radiusi kvadrati (m²)
      if (!(t.hl > 0 && t.hw > 0) || !isFinite(t.x + t.y + t.cf)) throw new Error('tosiq.qosh: x, y, yon, uzunlik va en kerak');
      TQ.push(t); son.tosiq = TQ.length;
      return t.id;
    },
    ol(id) { const i = TQ.findIndex(t => t.id === id); if (i < 0) return false; TQ.splice(i, 1); son.tosiq = TQ.length; return true; },
    royxat() { return TQ.map(t => ({ id: t.id, x: t.x, y: t.y, yon: t.yon, uzunlik: t.hl * 2, en: t.hw * 2, nima: t.nima, massa: t.massa, tezlik: t.tezlik })); },
    holat(id) { return TQ.find(t => t.id === id) || null; },
    joyiga(id) { const t = TQ.find(q => q.id === id); if (!t) return false; joylaQ(t, ...t.bosh); t.vx = t.vy = t.w = t.tezlik = 0; return true; },
    turt, tegishOrtasi,
    // Siljiyotganlarning bitta fizika qadami. Ishqalanish har g'ildirakda o'sha joyning tezligiga qarshi: siljish va aylanish birga so'nadi.
    qadam(dt) {
      joyQara();
      if (!TG.surilsin) return;
      for (const t of TQ) {
        if (turibdi(t)) continue;
        const a = t.hl * 0.6, b = t.hw * 0.85, g = TG.ishqalanish * 9.81 * dt / 4;
        let fx = 0, fy = 0, fw = 0;
        for (let i = 0; i < 4; i++) {
          const la = i < 2 ? a : -a, lb = i % 2 ? -b : b, rx = t.cf * la - t.sf * lb, ry = t.sf * la + t.cf * lb, ux = t.vx - t.w * ry, uy = t.vy + t.w * rx, u = Math.hypot(ux, uy);
          if (u > 1e-6) { const k = Math.min(g, u * 0.2) / u; fx -= ux * k; fy -= uy * k; fw += (ry * ux - rx * uy) * k; }
        }
        t.vx += fx; t.vy += fy; t.w += fw / t.j;
        if (Math.hypot(t.vx, t.vy) < 0.04 && Math.abs(t.w) < 0.04) { t.vx = t.vy = t.w = t.tezlik = 0; continue; }
        joylaQ(t, t.x + t.vx * dt, t.y + t.vy * dt, t.yon + t.w * dt);
        surilganTegsa(t); t.tezlik = Math.hypot(t.vx, t.vy);
      }
    },
  };

  // ---------- yo'l qoplamasi: chizilgan yo'l tasmalarining o'q chiziqlari (bordyurdan o'tishni sezish uchun, to'siq emas) ----------
  // city.js dagi buildRoads kabi: tunnel chizilmaydi, maydon (plaza) ichidagi xizmat yo'li va yo'lkalar chizilmaydi.
  const yA = [];
  for (const rd of city.roads) {
    if (rd.fl & 2) continue;
    for (let i = 0; i < rd.pts.length - 1; i++) {
      const a = rd.pts[i], b = rd.pts[i + 1];
      if (rd.cls >= 4 && sites.plazaHit((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
      yA.push(a[0], a[1], b[0], b[1], rd.width / 2);
    }
  }
  const yS = new Float32Array(yA), nY = yS.length / 5;
  const [yBosh, yRoyxat] = jadval(nY, i => {
    const o = i * 5, w = yS[o + 4];
    return [kx(Math.min(yS[o], yS[o + 2]) - w), kx(Math.max(yS[o], yS[o + 2]) + w), ky(Math.min(yS[o + 1], yS[o + 3]) - w), ky(Math.max(yS[o + 1], yS[o + 3]) + w)];
  });
  // Nuqta chizilgan yo'l qoplamasi ustidami.
  function yolda(x, y) {
    const c = ky(y) * nx + kx(x);
    for (let k = yBosh[c]; k < yBosh[c + 1]; k++) {
      const o = yRoyxat[k] * 5, px = yS[o], py = yS[o + 1], dx = yS[o + 2] - px, dy = yS[o + 3] - py, l2 = dx * dx + dy * dy;
      let t = l2 > 0 ? ((x - px) * dx + (y - py) * dy) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - px - dx * t, ey = y - py - dy * t;
      if (ex * ex + ey * ey <= yS[o + 4] * yS[o + 4]) return true;
    }
    return false;
  }

  // Mashina turgan yuzaning yerdan balandligi (m): yo'l tasmasi 0,14 (city.js), maydon va hovli to'shamasi 0,07 (monuments.js), ochiq yer 0.
  const toshama = sites.pavings.filter(p => p.tex);
  function qoplama(x, y) {
    if (yolda(x, y)) return 0.14;
    for (const p of toshama) if (p.frame.contains(x, y, 0)) return 0.07;
    return 0;
  }

  const chegara = { minX: BOUNDS.minX + CHET, maxX: BOUNDS.maxX - CHET, minY: BOUNDS.minY + CHET, maxY: BOUNDS.maxY - CHET };

  // Doira (x, y, r) eng chuqur kirgan qirrani topadi. out.nx, out.ny: devordan tashqariga normal; out.chuqur: kirish chuqurligi; out.tq: turgan mashinaga
  // tekkan bo'lsa uning yozuvi, aks holda null. ozim: shu turgan mashinaning o'zi hisobga olinmaydi.
  function doiraTek(x, y, r, out, ozim) {
    let eng = 0, enx = 0, eny = 0, nima = 'bino', tq = null;
    const x0 = kx(x - r), x1 = kx(x + r), y0 = ky(y - r), y1 = ky(y + r);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const c = cy * nx + cx;
      for (let k = bosh[c]; k < bosh[c + 1]; k++) {
        const e = royxat[k], px = ax[e], py = ay[e], dx = bx[e] - px, dy = by[e] - py, l2 = dx * dx + dy * dy;
        if (l2 < 1e-10 || yopiq[eEski[e]]) continue;
        const t = ((x - px) * dx + (y - py) * dy) / l2;
        if (t > 0 && t < 1) {
          // qirraning ichki qismi: tashqi normal bo'yicha ishorali masofa (markaz sal ichkariga o'tgan bo'lsa ham tashqariga itaradi)
          const il = 1 / Math.sqrt(l2), ox = dy * il, oy = -dx * il, sd = (x - px) * ox + (y - py) * oy;
          if (sd < r && sd > (eTur[e] === 3 ? -0.25 : -r) && r - sd > eng) { eng = r - sd; enx = ox; eny = oy; nima = eTur[e] === 1 ? 'taxta' : 'bino'; }
        } else {
          const qx = t <= 0 ? px : bx[e], qy = t <= 0 ? py : by[e], ex = x - qx, ey = y - qy, d2 = ex * ex + ey * ey;
          if (d2 < r * r && d2 > 1e-8) { const d = Math.sqrt(d2); if (r - d > eng) { eng = r - d; enx = ex / d; eny = ey / d; nima = eTur[e] === 1 ? 'taxta' : 'bino'; } }
        }
      }
    }
    // qo'shilgan to'siqlar (turgan mashina): doira markazi to'rtburchak o'qlarida, eng yaqin nuqtasidan itariladi
    for (let i = 0; i < TQ.length; i++) {
      const q = TQ[i], dx = x - q.x, dy = y - q.y, lx = dx * q.cf + dy * q.sf, ly = dy * q.cf - dx * q.sf;
      if (q === ozim) continue;
      const cx = lx < -q.hl ? -q.hl : lx > q.hl ? q.hl : lx, cy = ly < -q.hw ? -q.hw : ly > q.hw ? q.hw : ly, ex = lx - cx, ey = ly - cy, d2 = ex * ex + ey * ey;
      let ux, uy, ch;
      if (d2 > 1e-12) { if (d2 >= r * r) continue; const d = Math.sqrt(d2); ux = ex / d; uy = ey / d; ch = r - d; }
      else { const px = q.hl - Math.abs(lx), py = q.hw - Math.abs(ly); if (px < py) { ux = lx >= 0 ? 1 : -1; uy = 0; ch = px + r; } else { ux = 0; uy = ly >= 0 ? 1 : -1; ch = py + r; } }
      if (ch > eng) { eng = ch; enx = ux * q.cf - uy * q.sf; eny = ux * q.sf + uy * q.cf; nima = q.nima; tq = q; }
    }
    // maket cheti
    const eng1 = eng;
    if (x - r < chegara.minX && chegara.minX - (x - r) > eng) { eng = chegara.minX - (x - r); enx = 1; eny = 0; nima = 'bino'; }
    if (x + r > chegara.maxX && x + r - chegara.maxX > eng) { eng = x + r - chegara.maxX; enx = -1; eny = 0; nima = 'bino'; }
    if (y - r < chegara.minY && chegara.minY - (y - r) > eng) { eng = chegara.minY - (y - r); enx = 0; eny = 1; nima = 'bino'; }
    if (y + r > chegara.maxY && y + r - chegara.maxY > eng) { eng = y + r - chegara.maxY; enx = 0; eny = -1; nima = 'bino'; }
    if (eng <= 0) return false;
    out.nx = enx; out.ny = eny; out.chuqur = eng; out.nima = nima; out.tq = eng > eng1 ? null : tq;
    return true;
  }

  // Kesma (x0,y0)-(x1,y1) birinchi to'siqqa qayerda tegadi: 0..1, tegmasa 1. Kamera uchun: havza yassi, ko'rishni to'smaydi. past (sahna metri, ixtiyoriy): usti shundan past narsa ham to'smaydi (Registon supasi, zinasi)
  // chiq (ixtiyoriy): shu nur ustidan o'tgan past narsaning eng xalaqit beradigani: chiq.t (0..1), chiq.ust (sahna metri); yo'q bo'lsa t = 1
  function nur(x0, y0, x1, y1, past = -BALAND, chiq = null) {
    let eng = 1, tik = 0; if (chiq) chiq.t = 1;
    const rx = x1 - x0, ry = y1 - y0;
    const cx0 = kx(Math.min(x0, x1)), cx1 = kx(Math.max(x0, x1)), cy0 = ky(Math.min(y0, y1)), cy1 = ky(Math.max(y0, y1));
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const c = cy * nx + cx;
      for (let k = bosh[c]; k < bosh[c + 1]; k++) {
        const e = royxat[k];
        if (eTur[e] === 2 || yopiq[eEski[e]]) continue;
        const sx = bx[e] - ax[e], sy = by[e] - ay[e], den = rx * sy - ry * sx;
        if (den > -1e-9 && den < 1e-9) continue;
        const t = ((ax[e] - x0) * sy - (ay[e] - y0) * sx) / den, u = ((ax[e] - x0) * ry - (ay[e] - y0) * rx) / den;
        if (!(t >= 0 && t < 1 && u >= 0 && u <= 1)) continue;
        const h = ustA[e] + (ustB[e] - ustA[e]) * u; if (h >= past) { if (t < eng) eng = t; } else if (chiq) { const q = (h - chiq.asos) / Math.max(t, 0.05); if (q > tik) { tik = q; chiq.t = t; chiq.ust = h; } }
      }
    }
    return eng;
  }

  // Nuqta biror poligon ichidami (sharqqa ketgan nurning kesishishlari toq bo'lsa ichida). Xavfsizlik tekshiruvi uchun.
  const tamga = new Int32Array(nE); let tamgaN = 0;
  function ichidami(x, y) {
    if (x < BOUNDS.minX || x > BOUNDS.maxX || y < BOUNDS.minY || y > BOUNDS.maxY) return false;
    tamgaN++;
    let n = 0, m = 0;                                                      // m: eski izlar alohida sanaladi, ular yangi joyning izi bilan ustma-ust tushadi
    const cy = ky(y);
    for (let cx = kx(x); cx < nx; cx++) {
      const c = cy * nx + cx;
      for (let k = bosh[c]; k < bosh[c + 1]; k++) {
        const e = royxat[k];
        if (tamga[e] === tamgaN) continue;
        tamga[e] = tamgaN;
        const y0 = ay[e], y1 = by[e];
        if ((y0 > y) !== (y1 > y) && ax[e] + (y - y0) / (y1 - y0) * (bx[e] - ax[e]) > x) { if (!eEski[e]) n++; else if (!yopiq[eEski[e]]) m++; }
      }
    }
    return ((n | m) & 1) === 1;
  }

  Object.assign(son, { poligon: poly.length, qirra: nE, daraxt: nD, yolBolagi: nY, tosiq: 0 });
  return {
    doiraTek, qutiTek, nur, ichidami, yolda, qoplama, chegara, son, poligonlar: poly, doiralar: DL, jonli, tosiq, balandlikQoy,
    // eski yodgorliklarning izi: [{ nom, poligon, yopiq }], faqat yangi joyi yoqilganlari
    eskiIzlar() { joyQara(); return joylar.map((j, i) => ({ nom: j.nom, holat: j.holat, poligon: polyEski.filter(q => q === i + 1).length, yopiq: !!yopiq[i + 1] })).filter(q => q.poligon); },
    eskimi(p) { const i = poly.indexOf(p); return i >= 0 && polyEski[i] ? joylar[polyEski[i] - 1].nom : ''; },
    // i-daraxtning hozirgi to'siq radiusi (sinov va o'lchov uchun)
    daraxtRadiusi(i) { return dR[i]; },
  };
}
