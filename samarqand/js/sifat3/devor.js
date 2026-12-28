// Devor yuzasi va gumbaz bo'yni naqshi, sifat 3. Shakl qo'shilmaydi, faqat ko'rinish.
// 1) Uy devorining rasmi (textures.js, wallOldCanvas va wallBlockCanvas) mayda to'rtburchaklardan yig'ilgan: tor ko'chada yaqindan kvadrat-kvadrat
//    ko'rinardi. Shader devorning o'zini (deraza, eshik va romga tegmay) tekis suvoqqa aylantiradi: dog', tomchi izi, mayda yoriq, pasti loy sachragan.
// 2) Gumbaz bo'ynidagi harfga o'xshatilgan belgilar (textures.js, drumCanvas) o'rniga geometrik naqsh: arabiy yozuvga o'xshatib soxta xat chizilmaydi.
const f3 = a => `vec3(${a.map(v => v.toFixed(3)).join(', ')})`;

export function devorQur({ env, tYuza }) {
  let soni = 0;
  for (const m of env.windowMats) {
    const r = m.map && m.map.image; if (!r || r.height !== 256 || (r.width !== 512 && r.width !== 256)) continue;
    const eskiUy = r.width === 512, eski = m.onBeforeCompile, kalit = m.customProgramCacheKey();
    const tekis = eskiUy ? [0.80, 0.745, 0.645] : [0.86, 0.835, 0.77], en = eskiUy ? '8.0' : '3.2';                 // devorning o'rtacha rangi (chiziqli); rasmning eni, m
    m.onBeforeCompile = function (sh, q) {
      eski.call(this, sh, q); sh.uniforms.tYuza = { value: tYuza };
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tYuza;').replace('#include <map_fragment>', `#include <map_fragment>
      {
        float dv = fract(vMapUv.y), dl = dot(sampledDiffuseColor.rgb, vec3(0.30, 0.59, 0.11)), dc = ${eskiUy ? 'mix(0.66, 0.54, step(dv, 0.115))' : '0.70'}, dd = smoothstep(dc, dc + 0.09, dl) * 0.92;   // 1: devor, 0: deraza, eshik, rom
        vec2 dm = vMapUv * vec2(${en}, 3.0) + vColor.rg * 37.0;                                      // metr; har uyda boshqa joydan boshlanadi (uyning rangi har xil)
        vec4 d1 = texture2D(tYuza, dm * 0.11), d2 = texture2D(tYuza, dm * 0.80), d3 = texture2D(tYuza, dm * vec2(0.45, 0.035));
        float dn = 1.0 + (d1.g - 0.5) * 0.36 + (d2.a - 0.5) * 0.15 + (d2.r - 0.5) * 0.14 - smoothstep(0.55, 0.85, d3.a) * smoothstep(0.35, 1.0, dv) * 0.12;
        float dp = 1.0 - smoothstep(0.02, 0.25, vMapUv.y + (d1.a - 0.5) * 0.22);                     // yerga yaqin joyi: sachragan loy
        vec3 dt = mix(vec3(1.0), ${f3([0.72, 0.65, 0.56])}, dp * 0.55);
        ${eskiUy ? `dn *= 1.0 - 0.30 * smoothstep(0.35, 0.80, texture2D(tYuza, dm * 0.15 + 0.31).b);      // yoriqlar
        dt *= mix(vec3(1.0), ${f3([0.80, 0.68, 0.52])}, smoothstep(0.69, 0.73, d1.a * 0.7 + d2.a * 0.3) * 0.75);      // suvog'i ko'chgan joy` : ''}
        diffuseColor.rgb *= mix(vec3(1.0), ${f3(tekis)} / max(sampledDiffuseColor.rgb, vec3(0.05)) * dn * dt, dd);
      }`);
    };
    m.customProgramCacheKey = () => `${kalit}-devor3${eskiUy ? 'e' : 'b'}`; m.needsUpdate = true; soni++;
  }
  return { soni, boyin: boyinNaqshi(env) };
}

function boyinNaqshi(env) {
  const m = env.mats.find(q => q.map && q.map.image && q.map.image.width === 1024 && q.map.image.height === 256 && q.map.image.getContext && Math.abs(q.roughness - 0.55) < 1e-6);
  if (!m) return false;
  const g = m.map.image.getContext('2d'), Q = 64, T = 48, P = 208;                                   // naqsh qadami, tepasi va pasti (piksel)
  g.save(); g.globalAlpha = 1; g.lineJoin = 'miter'; g.miterLimit = 6;
  g.fillStyle = '#c9aa78'; g.fillRect(0, 35, 1024, 186);
  g.fillStyle = '#1f3f93'; for (let y = 43, k = 0; y < 221; y += 12, k++) for (let x = (k % 2) * 12 + 6; x < 1024; x += 24) g.fillRect(x - 3, y - 3, 6, 6);          // g'isht orasidagi mayda ko'k koshin
  const siniq = (fazasi, rang, en) => { g.strokeStyle = rang; g.lineWidth = en; g.beginPath(); for (let k = -1; k <= 1024 / Q + 1; k++) { const y = (k + fazasi) % 2 ? P : T; k < 0 ? g.moveTo(k * Q, y) : g.lineTo(k * Q, y); } g.stroke(); };
  for (const f of [2, 3]) { siniq(f, '#14285f', 30); siniq(f, '#efe9da', 19); siniq(f, '#27a9b5', 5); }      // o'zaro kesishgan ikki siniq tasma
  const yulduz = (x, y, R, rang) => { g.fillStyle = rang; for (const b of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(b); g.fillRect(-R * 0.72, -R * 0.72, R * 1.44, R * 1.44); g.restore(); } };
  for (let k = 0; k <= 1024 / Q; k++) { const x = k * Q; yulduz(x, 128, 27, '#14285f'); yulduz(x, 128, 22, '#efe9da'); yulduz(x, 128, 15, '#27a9b5'); g.fillStyle = '#d9aa3e'; g.beginPath(); g.arc(x, 128, 5, 0, 7); g.fill(); }      // har katakda sakkiz qirrali yulduz
  g.restore(); m.map.needsUpdate = true;
  return true;
}
