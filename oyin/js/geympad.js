// Geympad. HAQIQIY PULTDA SINALMAGAN: navigator.getGamepads o'rniga soxta pult berib sinalgan.
// Klaviatura asosiy: pult faqat qo'l tegib turganda boshqaradi, biror klavish bosilsa darrov klaviatura oladi. Pult ulanmagan bo'lsa modul hech narsa qilmaydi.
//   chap richag: rul;  o'ng kurok (RT): gaz;  chap kurok (LT): tormoz, to'xtagach orqaga;  A: qo'l tormozi;  RB: stsepleniye;  Y: qaytish (R)
//   ula(oyin) -> { kadr(dt) };  oyin.belgiTugma: tiqilgandagi belgi shu nomlarni ko'rsatadi (tiqildi.js)
export const PULT = {
  rul: { jim: 0.12, toliq: 0.96, egri: 1.5 },       // o'rtasidagi o'lik joy; shundan narisi to'liq; egri: 1 to'g'ri chiziq, kattasi o'rtada mayinroq
  kurok: { jim: 0.05, toliq: 0.97, egri: 1.2 }, gazBoshi: 0.2,      // gazBoshi: kurok o'lik joydan chiqishi bilan gaz shuncha bo'ladi: bundan kamida stsepleniye ulanmaydi va mashina joyidan qo'zg'almaydi (o'lchangan)
  // Richag to'liq bosilsa klavish bosilgani bilan bir xil. Yarmida: shu tezlikda old shina cho'qqisiga yetadigan burchakning yarmi (tez ketayotganda richag juda o'tkir bo'lmasin).
  tutish: 7.5,                                      // m/s²: shu hisobdagi eng katta yon tezlanish
  teskari: [6, 16],                                 // gradus: dum shuncha chiqqan sari teskari burishda richagga rulning to'liq burchagi beriladi
  qoyib: 0.5,                                       // s: pultga shuncha vaqt tegilmasa klaviaturaga qaytadi
  qolTormoz: 0, stsepleniye: 5, qaytish: 3, gaz: 7, tormoz: 6,      // tugma raqamlari (standart joylashuv)
  belgi: { orqaga: 'LT', oldinga: 'RT', qaytish: 'Y' },
};
const chek = (v, a, b) => Math.min(b, Math.max(a, v)), egri = (v, P) => { const a = Math.abs(v); return a <= P.jim ? 0 : Math.sign(v) * Math.pow(chek((a - P.jim) / (P.toliq - P.jim), 0, 1), P.egri); };

export async function ula(oyin) {
  const B = oyin.boshqaruv, M = oyin.mashina, nav = navigator; if (!nav.getGamepads) return {};
  const kir = { gaz: 0, tormoz: 0, rul: 0, stsepleniye: 0, qolTormoz: 0 };
  let ulangan = [...nav.getGamepads()].some(Boolean), faol = false, jim = 0, yOldin = false;
  window.addEventListener('gamepadconnected', () => { ulangan = true; });
  window.addEventListener('gamepaddisconnected', () => { ulangan = [...nav.getGamepads()].some(Boolean); if (!ulangan) qoyib(); });
  const qoyib = () => { if (faol) { faol = false; B.sensor(null); oyin.belgiTugma = null; } };
  const bosildi = (p, i) => { const t = p.buttons[i]; return t ? t.value || (t.pressed ? 1 : 0) : 0; };      // kurokda pressed yengil bosilgandayoq rost bo'ladi: ulushi value da

  // Richagning k ulushi (-1..1) -> rulning to'liq burchagidagi ulushi
  function rul(k) {
    if (Math.abs(k) > 0.999) return Math.sign(k);
    const S = oyin.sozlama.MASHINA, h = M.h, v = Math.abs(h.vf), kerak = chek((Math.atan(S.baza * PULT.tutish / Math.max(v * v, 1)) + S.shina.old[1] * Math.PI / 180) / S.rulBurchak, 0, 1);
    const dum = Math.abs(h.dumBurchak) * 57.3, t = k * h.aylTezlik > 0 ? chek((dum - PULT.teskari[0]) / (PULT.teskari[1] - PULT.teskari[0]), 0, 1) : 0;      // aylTezlik musbat: chapga burilyapti, k musbat: o'ngga burayapti
    return chek(k * (kerak + (1 - kerak) * t), -0.99, 0.99);
  }

  return {
    kadr(dt) {
      if (!ulangan) return;
      let p = null; for (const g of nav.getGamepads()) if (g && g.connected !== false && g.buttons.length > 7) { p = g; break; } if (!p) { qoyib(); return; }
      const k = egri(p.axes[0] || 0, PULT.rul); const g = egri(bosildi(p, PULT.gaz), PULT.kurok); kir.gaz = g > 0 ? PULT.gazBoshi + (1 - PULT.gazBoshi) * g : 0; kir.tormoz = egri(bosildi(p, PULT.tormoz), PULT.kurok); kir.qolTormoz = bosildi(p, PULT.qolTormoz) > 0.5 ? 1 : 0; kir.stsepleniye = bosildi(p, PULT.stsepleniye) > 0.5 ? 1 : 0;
      const y = bosildi(p, PULT.qaytish) > 0.5; if (y && !yOldin) for (const tur of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(tur, { code: 'KeyR', key: 'r', bubbles: true, cancelable: true })); yOldin = y;
      const tegdi = k !== 0 || kir.gaz > 0 || kir.tormoz > 0 || kir.qolTormoz > 0 || kir.stsepleniye > 0; jim = tegdi ? 0 : jim + dt;
      if (B.bosilganlar().length || (!tegdi && (!faol || jim > PULT.qoyib))) { qoyib(); return; }      // klavish bosiq yoki pultga tegilmayapti
      kir.rul = rul(k); faol = true; B.sensor(kir); oyin.belgiTugma = PULT.belgi;
    },
  };
}
