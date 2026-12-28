// Boshqaruv: hamma manba (klaviatura, kod, keyin sensorli ekran) shu yerda bitta holatga yig'iladi.
// Fizika faqat oqi() ni chaqiradi: gaz 0..1, tormoz 0..1, rul -1 (chap) .. +1 (o'ng), stsepleniye 0..1 (1: pedal bosilgan), qolTormoz 0..1 (1: tortilgan).

export const KLAVISH = {
  gaz: ['ArrowUp', 'KeyW'],
  tormoz: ['ArrowDown', 'KeyS'],
  chap: ['ArrowLeft', 'KeyA'],
  ong: ['ArrowRight', 'KeyD'],
  qaytish: ['KeyR'],
  // Shift ham, Ctrl ham berilmaydi: Windows chap Shift ketma-ket 5 marta bosilsa «yopishqoq klavishlar» oynasini chiqaradi (bu kompyuterda yoqilgan), piyodada
  // u yugurish; Ctrl + W esa brauzer varag'ini yopadi.
  stsepleniye: ['Space'],
  qolTormoz: ['KeyC'],
};

const chek = (v, a, b) => Math.min(b, Math.max(a, +v || 0));

// fokusAyl: oyna fokusdan chiqqan paytda stsepleniye bosiq bo'lsa, motor shu aylanishga (ayl/daq) tushguncha bosiq deb turiladi, keyin yumshoq
// qo'yiladi. Aks holda guvillab turgan motor birdan ulanib, mashina egasiz sakrab ketadi.
export function boshqaruvQur({ fokusAyl = 1500 } = {}) {
  const bosilgan = new Set();
  const band = new Set(Object.values(KLAVISH).flat());
  let kod = null;          // kod bilan berilgan boshqaruv (sinov, avtopilot)
  let sensor = null;       // sensorli ekran uchun joy: { gaz, tormoz, rul, stsepleniye, qolTormoz }
  let qaytish = false, tegildi = false;
  let ushlangan = false, yumshoq = false;
  const qoyib = () => { if (ushlangan) { ushlangan = false; yumshoq = true; } };

  window.addEventListener('keydown', e => {
    if (!band.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (bosilgan.has(e.code)) return;
    bosilgan.add(e.code); qoyib();
    tegildi = true;
    if (KLAVISH.qaytish.includes(e.code)) qaytish = true;
  });
  // Bo'sh joy sahifani pastga surmasin va fokusdagi tugmani bosib yubormasin: brauzer tugmani keyup da bosadi, shuning uchun u yerda ham to'xtatiladi.
  window.addEventListener('keyup', e => { if (band.has(e.code)) e.preventDefault(); bosilgan.delete(e.code); });
  window.addEventListener('blur', () => { ushlangan = bor(KLAVISH.stsepleniye) === 1; bosilgan.clear(); });

  const bor = royxat => { for (const k of royxat) if (bosilgan.has(k)) return 1; return 0; };

  return {
    // aylanish: motorning hozirgi aylanishi. out.yumshoq: stsepleniye shu qadamda birdan tashlanmadi, yumshoq qo'yildi.
    oqi(out, aylanish = 0) {
      const m = kod || sensor;
      if (ushlangan && aylanish <= fokusAyl) qoyib();
      out.yumshoq = yumshoq && !m; yumshoq = false;
      if (m) { out.gaz = m.gaz; out.tormoz = m.tormoz; out.rul = m.rul; out.stsepleniye = m.stsepleniye; out.qolTormoz = m.qolTormoz; }
      else { out.gaz = bor(KLAVISH.gaz); out.tormoz = bor(KLAVISH.tormoz); out.rul = bor(KLAVISH.ong) - bor(KLAVISH.chap); out.stsepleniye = ushlangan ? 1 : bor(KLAVISH.stsepleniye); out.qolTormoz = bor(KLAVISH.qolTormoz); }
      return out;
    },
    // Bir marta bosilgan "qaytish" so'rovi: o'qilgach o'chadi.
    qaytishSoraldimi() { const q = qaytish; qaytish = false; return q; },
    // O'yinchi biror klavishni bosganmi (boshlanishdagi belgini yashirish uchun).
    tegildimi() { return tegildi; },
    // Kod bilan boshqarish: { gaz, tormoz, rul, stsepleniye, qolTormoz, qaytish }. null berilsa klaviaturaga qaytadi.
    kod(v) {
      if (!v) { kod = null; return; }
      kod = { gaz: chek(v.gaz, 0, 1), tormoz: chek(v.tormoz, 0, 1), rul: chek(v.rul, -1, 1), stsepleniye: chek(v.stsepleniye, 0, 1), qolTormoz: chek(v.qolTormoz, 0, 1) };
      if (v.qaytish) qaytish = true;
    },
    kodBormi() { return !!kod; },
    // Sensorli ekran qatlami shu yerga ulanadi: { gaz, tormoz, rul, stsepleniye, qolTormoz } yoki null.
    sensor(v) { sensor = v ? { gaz: chek(v.gaz, 0, 1), tormoz: chek(v.tormoz, 0, 1), rul: chek(v.rul, -1, 1), stsepleniye: chek(v.stsepleniye, 0, 1), qolTormoz: chek(v.qolTormoz, 0, 1) } : null; if (v) tegildi = true; },
    bosilganlar() { return [...bosilgan]; },
  };
}
