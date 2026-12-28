// Shahar daraxtlari tayyor fayldan: daraxtlar.bin. Manbasi MANBALAR.md da. Ko'cha qatori ham shundan: halqa.js uni yo'l chetidagi bo'sh joyga moslaydi.
// Tuzilishi (little-endian): 'DRX1', uint32 n, float32 x[n], float32 y[n] (xarita metri), uint16 boy[n] (sm), uint16 toj[n] (toj radiusi, sm), uint16 bur[n] (65536 = to'liq aylana), uint8 tur[n], uint8 variant[n]
export const TURLAR = ['tut', 'chinor', 'baland', 'katta', 'terak', 'archa'];      // yangi tur oxiriga qo'shiladi (da ham), andozasi daraxt.js, daraxtYasa da
const VARIANT = { tut: 3, chinor: 3, baland: 2, katta: 3, terak: 1, archa: 1 };      // nechta andoza ishlatiladi: har biri ochilishda yasaladi
export async function daraxtFayl(manzil) {
  const r = await fetch(manzil); if (!r.ok) throw new Error('daraxtlar.bin: HTTP ' + r.status); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(4, true); if (new DataView(b).getUint32(0, true) !== 0x31585244 || b.byteLength < 8 + n * 16) throw new Error('daraxtlar.bin: tuzilishi boshqa');
  let o = 8; const ol = (T, k) => { const a = new T(b, o, n); o += n * k; return a; }; return { n, x: ol(Float32Array, 4), y: ol(Float32Array, 4), boy: ol(Uint16Array, 2), toj: ol(Uint16Array, 2), bur: ol(Uint16Array, 2), tur: ol(Uint8Array, 1), variant: ol(Uint8Array, 1) };
}
// i-daraxt halqa.js ro'yxatining shaklida. toj: andozaning o'lchami [o'rtasi, yarim eni, yarim bo'yi] (halqa.js, TOJ). m: yotiq masshtab, my: bo'yining unga nisbati
export function daraxtBiri(F, i, TOJ, heightAt) {
  const tur = TURLAR[F.tur[i]] || 'chinor', k = F.variant[i] % VARIANT[tur], T = TOJ[tur + k], m = F.toj[i] / 100 / T[1], my = F.boy[i] / 100 / (T[0] + T[2]) / m, x = F.x[i], y = F.y[i]; return { x, y, h: heightAt(x, y), tur, k, bur: F.bur[i] / 65536 * Math.PI * 2, m, my: Math.abs(my - 1) < 0.02 ? 1 : my };
}
