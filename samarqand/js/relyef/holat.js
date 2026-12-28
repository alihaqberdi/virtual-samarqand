// Yo'l holatining ko'rinishi: fizika (relyef.js, qoplama va gadir) qaysi yuzani sezsa, ko'z ham shuni ko'radi. Manba bitta: city.holat (data/yol-holati.json).
// Asl shader (sifat3/yol.js) yo'l sinfiga qaraydi: hamma mahalla ko'chasi bir xil qo'ng'ir asfalt. Bu yerda har bo'lakning kodiga yuza turi (10-13-bitlar) va eskiligi (kasr qismi)
// yoziladi, shaderga shu turlar qo'shiladi: beton (har 6 m da choki, fizikadagi bilan bir joyda), yamalgan asfalt, shag'al, plitka, mayda tosh. &holat=0: eski ko'rinish.
import { hash2 } from '../util.js';
import { TURLAR, CHOK } from './relyef.js';

const TUR = [0, 0, 0, 1, 2, 3, 4, 5, 6];                                 // yo'l sinfi -> shader turi (sifat3/yol.js bilan bir xil)
export const HOLATI = { yoniq: new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('holat') !== '0', bolak: 0, topilmadi: 0, ms: 0 };

// Ulanish: OSM bitta ko'chani bir necha bo'lakka bo'lgan va har birining eskiligi (tusi) boshqa. Tutashgan tugunda ikkalasi o'rtachasini oladi, [to'liq, tugaydi] metr orasida o'z tusiga
// silliq qaytadi: aks holda asfaltda to'g'ri burchakli chok ko'rinadi. Yuzasi boshqa bo'laklar (asfalt va beton) aralashtirilmaydi: u yerda chok haqiqatda ham bor.
const ULANISH = [5, 18];
const yoshi = (h, i) => Math.min(1, (h[1] + hash2(i, 91)) / 5);
function ulanishlar(city) {                                               // yo'l raqami -> [[yo'l bo'ylab metr, shu tugundagi o'rtacha eskilik], ...]
  const tugun = new Map(), kalit = p => `${Math.round(p[0] * 5)}_${Math.round(p[1] * 5)}`, out = new Map();
  city.roads.forEach((rd, i) => { if (!(rd.fl & 2) && city.holat[i]) for (const p of rd.pts) { const k = kalit(p), a = tugun.get(k); if (!a) tugun.set(k, [i]); else if (!a.includes(i)) a.push(i); } });
  city.roads.forEach((rd, i) => { const h = city.holat[i]; if ((rd.fl & 2) || !h) return; let s = 0;
    rd.pts.forEach((p, j) => { if (j) s += Math.hypot(p[0] - rd.pts[j - 1][0], p[1] - rd.pts[j - 1][1]);
      const a = tugun.get(kalit(p)).filter(q => city.holat[q][0] === h[0]); if (a.length < 2) return;
      const o = a.reduce((z, q) => z + yoshi(city.holat[q], q), 0) / a.length; (out.get(i) || out.set(i, []).get(i)).push([s, o]); }); });
  return out;
}

// Bo'lak qaysi yo'lniki ekani kodning kasr qismidan topiladi: u yo'l raqamidan hisoblangan (0,1 + hash / 2). Bir xil chiqqanlaridan sinfi mosi va eng yaqini olinadi.
export function holatYoz(g, city) {
  if (!HOLATI.yoniq || !city.holat) return g;
  const t0 = performance.now(), P = g.attributes.position.array, Y = g.attributes.yol.array, n = Y.length / 16, B = 4096, jadval = new Map(), ulanish = ulanishlar(city);
  city.roads.forEach((rd, i) => { if (rd.fl & 2) return; const f = Math.round((0.1 + hash2(i, 77) * 0.5) * B); for (let k = f - 1; k <= f + 1; k++) { const a = jadval.get(k); if (a) a.push(i); else jadval.set(k, [i]); } });
  const boylab = (rd, x, y) => { let e = Infinity, s = 0, o = 0; for (let i = 0; i + 1 < rd.pts.length; i++) { const a = rd.pts[i], b = rd.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (L * L || 1))), d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); if (d < e) { e = d; o = s + L * t; } s += L; } return o; };
  const uzoq = (rd, x, y) => { let e = Infinity; for (let i = 0; i + 1 < rd.pts.length; i++) { const a = rd.pts[i], b = rd.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); e = Math.min(e, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y)); } return e; };
  let eskiF = -1, eskiTur = -1, qosh = 0, kasr = 0, qaysi = -1, ul = null; HOLATI.bolak = HOLATI.topilmadi = 0;
  for (let k = 0; k < n; k++) {
    const w = Y[k * 16 + 3], butun = Math.floor(w), tur = butun & 7, f = Math.round((w - butun) * B); if (tur === 7) continue;
    if (f !== eskiF || tur !== eskiTur) {                                 // ketma-ket bo'laklar odatda bitta yo'lniki
      let x = 0, y = 0, yaqin = -1, em = Infinity; for (let v = 0; v < 4; v++) { x += P[k * 12 + v * 3] / 4; y -= P[k * 12 + v * 3 + 2] / 4; }
      for (const i of jadval.get(f) || []) if (TUR[city.roads[i].cls] === tur) { const d = uzoq(city.roads[i], x, y); if (d < em) { em = d; yaqin = i; } }
      eskiF = f; eskiTur = tur; const h = yaqin >= 0 && em < 30 ? city.holat[yaqin] : null;
      qaysi = yaqin; ul = h ? ulanish.get(yaqin) : null;
      if (h) { qosh = 1024 * (TURLAR.indexOf(h[0]) + 1); kasr = 0.1 + 0.5 * yoshi(h, yaqin); } else { qosh = 0; kasr = w - butun; HOLATI.topilmadi++; }
    }
    HOLATI.bolak++;
    for (let v = 0; v < 4; v++) {
      let q = kasr;
      if (ul) { const s = boylab(city.roads[qaysi], P[k * 12 + v * 3], -P[k * 12 + v * 3 + 2]); let jw = 0, jo = 0, em = 0; for (const [s0, o] of ul) { const u = Math.max(0, Math.min(1, (Math.abs(s - s0) - ULANISH[0]) / (ULANISH[1] - ULANISH[0]))), w1 = 1 - u * u * (3 - 2 * u); if (w1 > 0) { jw += w1; jo += w1 * o; em = Math.max(em, w1); } } if (jw) q = kasr + (0.1 + 0.5 * jo / jw - kasr) * em; }
      Y[k * 16 + v * 4 + 3] = butun + qosh + q;
    }
  }
  HOLATI.ms = Math.round(performance.now() - t0);
  return g;
}

const JOY = 'diffuseColor.rgb = max(r, vec3(0.004));';
const KOD = `
          int yuz = (kod >> 10) & 15;                                                     // 0 noma'lum, 1 asfalt, 2 yamoq, 3 plitka, 4 tosh, 5 tuproq, 6 maysa, 7 beton, 8 shag'al
          if (yuz != 0 && tur < 5 && !(tur == 0 && yuz <= 2) && !(tur >= 3 && yuz == 3)) {      // qolgani: sinfning o'z ko'rinishi to'g'ri
            float g4 = (abs(yx) - min(0.76, hw * 0.45)) / 0.32, iz4 = exp(-g4 * g4); vec3 q; float yol4 = 0.95;
            if (yuz <= 2) {                                                               // asfalt: yangisi to'q va tekis, eskisi oqargan; yamalgani parcha-parcha
              q = tur >= 3 ? mix(vec3(0.120, 0.119, 0.117), vec3(0.176, 0.168, 0.153), yosh) : mix(vec3(0.098, 0.098, 0.098), vec3(0.158, 0.149, 0.133), yuz == 2 ? 0.55 + 0.45 * yosh : yosh);
              q *= 1.0 + dog * 0.36 + katta * 0.45 - iz4 * 0.12;
              if (yuz == 2) {
                vec2 kt = vec2(2.3, 3.1), s = vec2(yx + 40.0, yy) / kt; s.x += tasodif(vec2(floor(s.y), 3.0)) * 0.7; vec2 id = floor(s), u = (s - id) * kt;
                float bor = step(tasodif(id + 17.0), 0.26 + 0.34 * yosh), yarimE = 0.35 + 0.5 * tasodif(id + 5.0), yarimB = 0.4 + 0.75 * tasodif(id + 9.0);
                vec2 mk = vec2(yarimE + 0.08 + (kt.x - 2.0 * yarimE - 0.16) * tasodif(id + 2.0), yarimB + 0.08 + (kt.y - 2.0 * yarimB - 0.16) * tasodif(id + 7.0)), d = vec2(yarimE, yarimB) - abs(u - mk) + notekis * 0.05;
                float ich = clamp(min(d.x / fx, d.y / fy) + 0.5, 0.0, 1.0) * bor * smoothstep(-0.05, 0.25, e - 0.1), qirra = ich * (1.0 - clamp((min(d.x, d.y) - 0.045) / max(fx, fy) + 0.5, 0.0, 1.0));
                float uzoqda = clamp(1.7 - max(fx / 0.9, fy / 1.2), 0.0, 1.0);             // bir pikselga bir necha yamoq tushsa: o'rtacha rang
                vec3 yangi = tasodif(id + 23.0) < 0.62 ? vec3(0.086, 0.085, 0.084) : vec3(0.180, 0.170, 0.152);
                q = mix(q, yangi * (1.0 + dona * 0.35 + dog * 0.25), ich * 0.82 * uzoqda); q *= 1.0 - qirra * 0.42 * uzoqda;
                float chuqur = smoothstep(0.735 - 0.055 * yosh, 0.80, n2.a + (n1.g - 0.5) * 0.22) * (1.0 - ich);      // o'yilib, tuproq ko'ringan joy
                q = mix(q, tuproq * 0.72, chuqur * 0.75); yol4 = mix(0.95, 0.99, chuqur);
              }
            } else if (yuz == 7) {                                                        // beton plitalar: choki fizikadagi bilan bir joyda
              float pl = floor(yy / ${CHOK.plita.toFixed(1)} + 0.5), dj = yy - pl * ${CHOK.plita.toFixed(1)}, st = tasodif(vec2(floor(yy / ${CHOK.plita.toFixed(1)}), hw > 2.2 ? step(0.0, yx) : 0.0));
              q = vec3(0.330, 0.316, 0.286) * (1.0 + (st - 0.5) * 0.20 * clamp(1.5 - fy / 3.0, 0.0, 1.0) + dona * 0.30 + dog * 0.30 + katta * 0.22) * (1.0 - iz4 * 0.10 - 0.10 * yosh);
              q *= 1.0 - 0.72 * max(chiziqch(dj, 0.022, fy), hw > 2.2 ? chiziqch(yx, 0.014, fx) : 0.0); yol4 = 0.90;
            } else if (yuz == 8 || yuz == 5) {                                            // shag'al va tuproq: donador, g'ildirak izi bosilgan
              q = (yuz == 8 ? vec3(0.325, 0.298, 0.248) : vec3(0.360, 0.284, 0.170)) * (1.0 + dona * 1.5 + dog * 0.45) * (1.0 + iz4 * 0.12); q = mix(q, tuproq, 0.18 * (1.0 - iz4)); yol4 = 1.0;
            } else if (yuz == 4) q = plita(vec2(yx + 60.0, yy), vec2(0.24, 0.14), vec2(fx, fy), vec3(0.372, 0.352, 0.312), 0.34) * (1.0 + dona * 0.4 + dog * 0.35);
            else q = plita(vec2(yx + 60.0, yy), vec2(0.4, 0.4), vec2(fx, fy), vec3(0.470, 0.420, 0.335), 0.24) * (1.0 + dona * 0.4 + dog * 0.4);
            r = mix(q, tuproq, max(kamay(-0.10, yuz >= 7 ? 0.24 : 0.38, e + notekis * 0.40), kamay(0.0, 0.08, e)) * (tur >= 3 ? 1.0 : ochiq)); yolGadir = yol4;
          }
          `;

export function holatYama(m) {
  if (!HOLATI.yoniq) return;
  const eski = m.onBeforeCompile, kalit = m.customProgramCacheKey();
  m.onBeforeCompile = function (sh, r) { eski.call(this, sh, r); if (!sh.fragmentShader.includes(JOY)) { console.warn('yo\'l holati: shaderda joy topilmadi, eski ko\'rinish qoladi'); return; } sh.fragmentShader = sh.fragmentShader.replace(JOY, KOD + JOY); };
  m.customProgramCacheKey = () => `${kalit}-holat`; m.needsUpdate = true;
}
