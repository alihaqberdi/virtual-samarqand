// Ko'cha: Registon binolarining sirti. Shakli va joyi eski moduldan (monuments.js), bu yerda faqat ikki narsa almashadi:
//   1. gumbaz bo'yni va hoshiyadagi yozuvga o'xshash shakllar o'rniga toza geometrik naqsh (soxta yozuv chizilmaydi);
//   2. g'isht va koshinga yosh, suv izi, chang, har koshinning o'z tusi va sal boshqacha qiyaligi (yaltirashi sinib turadi).
import * as THREE from 'three';
import { ulash, SHOVQIN_GLSL } from './yadro.js';

const R = { kobalt: '#1f3f8f', toq: '#152a5e', firuza: '#2fa6a8', oq: '#e9e4d6', gisht: '#c9a877' };
const yulduz = (x, cx, cy, r, ich, n = 8, bur = 0) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = bur + i * Math.PI / n, q = i % 2 ? r * ich : r; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); };

// tx.canvases ichidagi rasmlar joyida qayta chiziladi: peshtoq va hujra naqshlari ham shulardan yig'iladi
export function naqshAlmashtir(tx) {
  const T = tx.canvases;
  // hoshiya: sakkiz qirrali yulduz va romb zanjiri (512 x 128)
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = R.kobalt; x.fillRect(0, 0, 512, 128);
  for (let k = 0; k <= 4; k++) for (const s of [-1, 1]) { const cx = k * 128, cy = 64 + s * 22; x.beginPath(); x.moveTo(cx, cy - 22); x.lineTo(cx + 26, cy); x.lineTo(cx, cy + 22); x.lineTo(cx - 26, cy); x.closePath(); x.fillStyle = R.firuza; x.fill(); x.lineWidth = 4; x.strokeStyle = R.oq; x.stroke(); }
  for (let k = 0; k < 4; k++) { const cx = 64 + k * 128; yulduz(x, cx, 64, 47, 0.765, 8, Math.PI / 8); x.fillStyle = R.toq; x.fill(); x.lineWidth = 5; x.strokeStyle = R.oq; x.stroke(); yulduz(x, cx, 64, 29, 0.765, 8, 0); x.fillStyle = R.firuza; x.fill(); yulduz(x, cx, 64, 13, 0.5, 8, 0); x.fillStyle = R.oq; x.fill(); }
  x.fillStyle = R.firuza; x.fillRect(0, 0, 512, 9); x.fillRect(0, 119, 512, 9); x.fillStyle = R.oq; x.fillRect(0, 11, 512, 3); x.fillRect(0, 114, 512, 3);
  { const k = T.kufic.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.drawImage(c, 0, 0); }
  { const v = T.kuficV.getContext('2d'); v.setTransform(1, 0, 0, 1, 0, 0); v.translate(128, 0); v.rotate(Math.PI / 2); v.drawImage(c, 0, 0); v.setTransform(1, 0, 0, 1, 0, 0); }
  // gumbaz bo'yni: g'isht orasida pog'onali romb to'ri (1024 x 256), har qadami bitta g'isht boshi (8 piksel)
  const d = T.drum.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalAlpha = 1;
  let u = 7; const r = () => { u = (u * 16807) % 2147483647; return u / 2147483647; };
  for (let j = 0; j < 32; j++) for (let i = 0; i < 128; i++) {
    const m = Math.abs(i % 32 - 16) + Math.abs(j - 16), q = m % 16, v = 0.86 + 0.22 * r(); let s = null;
    if (q === 12 || q === 11) s = R.kobalt; else if (q === 8) s = R.firuza; else if (m <= 2 || m === 27 || m === 28) s = R.oq; else if (m === 4) s = R.firuza;
    d.fillStyle = `rgb(${201 * v | 0},${168 * v | 0},${119 * v | 0})`; d.fillRect(i * 8, j * 8, 8, 8); if (s) { d.globalAlpha = 0.88 + 0.12 * r(); d.fillStyle = s; d.fillRect(i * 8, j * 8, 8, 8); d.globalAlpha = 1; } }
  d.strokeStyle = 'rgba(120,92,60,0.30)'; d.lineWidth = 1; for (let j = 0; j <= 32; j++) { d.beginPath(); d.moveTo(0, j * 8); d.lineTo(1024, j * 8); d.stroke(); }
  for (const [y0, h] of [[0, 30], [226, 30]]) { d.fillStyle = R.kobalt; d.fillRect(0, y0, 1024, h); for (let i = 0; i < 32; i++) { const cx = i * 32 + 16, cy = y0 + h / 2; d.beginPath(); d.moveTo(cx, cy - 10); d.lineTo(cx + 13, cy); d.lineTo(cx, cy + 10); d.lineTo(cx - 13, cy); d.closePath(); d.fillStyle = i % 2 ? R.oq : R.firuza; d.fill(); } }
  d.fillStyle = R.firuza; d.fillRect(0, 30, 1024, 5); d.fillRect(0, 221, 1024, 5);
  for (const n of ['kufic', 'drum']) tx[n].needsUpdate = true;
}

const FB = '\nfloat yfb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * qiymat(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 19.1; a *= 0.52; } return s / 0.955; }\n';
const SIRT = `
  vec3 yW = dunyoJoy(), yN = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)); vec2 yP = abs(yN.y) > 0.7 ? yW.xz : vec2(dot(yW, normalize(cross(vec3(0.0, 1.0, 0.0), yN))), yW.y);
  float y1 = yfb(yP * 0.13 + 3.0), y2 = yfb(yP * vec2(1.15, 0.075) + 40.0), y3 = yfb(yP * 1.9 + 11.0), yTik = 1.0 - smoothstep(0.5, 0.8, abs(yN.y)), yTus = 0.0; vec2 yQ = vec2(0.0);
  { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.30, 0.59, 0.11));
    #ifdef SILLIQ
      vec2 kt = vMapUv * vec2(KOSHIN), kf = fwidth(kt); vec3 h = mix(vec3(0.5), xesh3(floor(kt) + 0.5), smoothstep(1.1, 0.30, max(kf.x, kf.y))); yTus = h.x; yQ = (h.yz - 0.5) * 0.085; c *= 0.80 + 0.34 * h.x; c = mix(c, vec3(l) * vec3(0.95, 1.0, 1.02), 0.10 + 0.22 * smoothstep(0.55, 0.85, y1)); c *= 1.0 - 0.20 * smoothstep(0.55, 0.80, y2); c = mix(c, vec3(0.42, 0.34, 0.24), 0.10 * smoothstep(0.5, 0.8, y3));
    #else
      c = mix(c, vec3(l) * vec3(1.06, 1.0, 0.90), 0.26); c *= 0.72 + 0.56 * y1;
      // ta'mirlangan joylar va havoza teshiklari, keyin suv izi va tagidagi chang
      { vec2 b = vec2(yP.x / 2.6 + 0.5 * mod(floor(yP.y / 1.3), 2.0), yP.y / 1.3), t = vec2(yP.x / 1.9, yP.y / 1.55); float tk = xesh(floor(b) + 7.0), te = step(xesh(floor(t) + 3.0), 0.5) * yTik; vec2 tf = abs(fract(t) - 0.5) * vec2(1.9, 1.55); c *= mix(1.0, 0.90 + 0.17 * tk, 0.8 * yTik); c = mix(c, vec3(0.045, 0.036, 0.028), 0.85 * te * (1.0 - smoothstep(0.06, 0.09, max(tf.x, tf.y)))); }
      c *= 0.90 + 0.20 * y3; c *= 1.0 - 0.30 * yTik * smoothstep(0.54, 0.80, y2); c = mix(c, c * vec3(0.80, 0.76, 0.72), yTik * smoothstep(2.6, 0.0, yW.y + (y3 - 0.5) * 2.4)); c = mix(c, vec3(0.265, 0.215, 0.155), 0.45 * yTik * smoothstep(0.55, 0.0, yW.y + (y3 - 0.5) * 0.4));
    #endif
    diffuseColor.rgb = c; }`;

export function yodgorMat(m) {
  if (!m.map) return ulash(m, 'eski');
  const s = m.roughness < 0.5 && !m.metalness, w = m.map.image ? m.map.image.width : 0, k = w === 256 ? '16.0' : w === 64 ? '1.0, 8.0' : '12.0';
  if (s) m.defines = { ...m.defines, SILLIQ: '' };
  return ulash(m, 'yodgor' + (s ? 'S' + w : 'G'), sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SHOVQIN_GLSL + FB).replace('#include <map_fragment>', '#include <map_fragment>\n' + SIRT.replace('KOSHIN', k))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(cross(yN, vec3(0.0, 1.0, 0.0)) * yQ.x + vec3(0.0, yQ.y, 0.0), 0.0)).xyz);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n #ifdef SILLIQ\n roughnessFactor = clamp(roughnessFactor + 0.10 * (yTus - 0.4) + 0.16 * smoothstep(0.5, 0.8, y1), 0.12, 0.9);\n #endif');
  });
}

// Peshtoqning orqa tomoni (eski modulda tekis quti edi). Tuzilishi haqiqiy suratdan (Ulug'bek madrasasi hovlidan, Wikimedia Commons, Patrickringgenberg, 2008): ikki chetida
// tekis g'isht devor, o'rtasida katta ravoqli balandroq bo'lak, ular orasida ravoqli pastroq bo'laklar. O'lchamlari suratdan chamalangan; Tillakoriniki rekonstruksiya.
export function peshtoqOrqasi(yodgor, sites, tx) {
  let gisht = null, bannai = null; yodgor.traverse(o => { if (!o.isMesh || !o.material.map) return; if (o.material.map === tx.brick && o.material.roughness > 0.92) gisht = gisht || o.material; if (o.material.map === tx.bannai) bannai = bannai || o.material; });
  if (!gisht || !bannai) return;
  const ravoq = (y, x, w, h, teskari) => { const s = h - w * 0.62, a = [[x - w / 2, 0], [x - w / 2, s]], n = 10; for (let i = 1; i <= n; i++) { const k = i / n, b = 1 - k; a.push([x + (b * b * b * -0.5 + 3 * b * b * k * -0.5 + 3 * b * k * k * -0.27) * w, s + (3 * b * b * k * 0.50 + 3 * b * k * k * 0.88 + k * k * k) * (h - s)]); } const o = a.slice(0, -1).reverse().map(q => [2 * x - q[0], q[1]]); a.push(...o); if (teskari) a.reverse(); a.forEach((q, i) => y[i || !teskari ? 'lineTo' : 'moveTo'](q[0], q[1])); };
  const uv = (g, k = 3) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / k, u.getY(i) / k); return g; };
  for (const [nom, w, h, wallH, oldi, depth] of [['ulughbek', 31, 34.5, 13.6, 1.4, 7], ['tillakori', 25, 27.5, 14.4, 1.4, 6.5]]) {
    const f = sites.F[nom], z0 = f.D / 2 + oldi - depth, H = h * 0.985, past = wallH - 0.6, G = new THREE.Group(), guruh = yodgor.children.find(g => Math.abs(g.position.x - f.cx) < 0.01 && Math.abs(g.position.z + f.cy) < 0.01); if (!guruh) continue;
    // eski quti devor tepasigacha pasaytiriladi
    guruh.traverse(o => { if (!o.isMesh || o.material !== gisht) return; const p = o.geometry.attributes.position; let bor = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - H) < 0.02 && Math.abs(Math.abs(p.getX(i)) - (w - 0.1) / 2) < 0.02 && p.getZ(i) < z0 + 0.02 && p.getZ(i) > z0 - 3.22) { p.setY(i, past); bor++; } if (bor) { p.needsUpdate = true; o.geometry.computeBoundingSphere(); } });
    const qosh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); G.add(o); return o; }, B = H - past, k = w / 31;
    const quti = (x, y, z, a, b, c, m = gisht) => { const g = new THREE.BoxGeometry(a, b, c), n = g.attributes.normal, u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) { const X = Math.abs(n.getX(i)) > 0.5, Y = Math.abs(n.getY(i)) > 0.5; u.setXY(i, ((X ? p.getZ(i) + z : p.getX(i) + x)) / 3, ((Y ? p.getZ(i) + z : p.getY(i) + y)) / 3); } return qosh(g, m, x, y, z); };
    quti(0, past + B / 2, z0 - 0.15, w - 0.1, B, 0.30);
    // chetdagi tekis devorlar (kichik tuynuklari bilan), o'rta bo'lak, oraliq bo'laklar
    const cw = 6.2 * k, mw = 8.9 * k, ow = (w - 0.1 - 2 * cw - mw) / 2, z1 = z0 - 0.30, q = 2.9;
    const bolak = (x, en, bal, rv, teshik = []) => { const s = new THREE.Shape(); s.moveTo(-en / 2, 0); if (rv) ravoq(s, 0, rv[0], rv[1], false); s.lineTo(en / 2, 0); s.lineTo(en / 2, bal); s.lineTo(-en / 2, bal); for (const [a, b, c, d] of teshik) { const t = new THREE.Path(); t.moveTo(a, b); t.lineTo(a, b + d); t.lineTo(a + c, b + d); t.lineTo(a + c, b); s.holes.push(t); }
      const g = uv(new THREE.ExtrudeGeometry(s, { depth: q, bevelEnabled: false })); qosh(g, gisht, x, past, z1 - q); };
    for (const s of [-1, 1]) {
      const X = s * ((w - 0.1) / 2 - cw / 2); bolak(X, cw, B, null, [[-0.35 + s * 0.9, B * 0.22, 0.7, 1.1], [-0.30 - s * 1.1, B * 0.50, 0.6, 0.9], [-0.30 + s * 0.4, B * 0.76, 0.6, 0.9]]);
      const Y = s * (mw / 2 + ow / 2), hb = B * 0.784, rw = 3.55 * k, rh = B * 0.60; bolak(Y, ow, hb, [rw, rh]);
      for (const e of [-1, 1]) quti(Y + e * (rw / 2 + (ow - rw) / 4), past + hb / 2, z1 - q - 0.04, (ow - rw) / 2 * 0.80, hb - 0.5, 0.08, bannai); quti(Y, past + (rh + hb) / 2 + 0.35, z1 - q - 0.04, rw, 0.9 * k, 0.08, bannai);
      quti(Y, past + hb + 0.12, z1 - q / 2 - 0.08, ow, 0.24, q + 0.16);
    }
    { const hb = B * 0.922, rw = 6.5 * k, rh = B * 0.855; bolak(0, mw, hb, [rw, rh]); for (const e of [-1, 1]) quti(e * (rw / 2 + (mw - rw) / 4), past + hb / 2, z1 - q - 0.04, (mw - rw) / 2 * 0.82, hb - 0.4, 0.08, bannai); quti(0, past + hb + 0.14, z1 - q / 2 - 0.10, mw + 0.2, 0.28, q + 0.20); }
    for (const s of [-1, 1]) quti(s * ((w - 0.1) / 2 - cw / 2), past + B + 0.15, z1 - q / 2 - 0.02, cw + 0.2, 0.30, q + 0.24);
    G.name = 'peshtoq orqasi'; guruh.add(G);
  }
}
