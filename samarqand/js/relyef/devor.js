// js/sifat3/devor.js ning relyefli o'rinbosari: osmondagi eshiklar yo'qoladi. Asl fayl o'zgarmaydi.
// Eski uy devorining rasmida (textures.js, wallOldCanvas, 8 m x 1 qavat) bitta eshik chizilgan va u har qavatda takrorlanadi: ikkinchi qavatda ham eshik chiqib, havoda osilib turardi.
// Shader shu ustunni yonidagi kichik derazaning ustuni bilan almashtiradi: a) birinchi qavatdan tepada; b) relyef/city.js belgilagan devorda (u ga BELGI qo'shilgan): poydevori yerdan baland,
// chizilgan eshikka zinasiz chiqib bo'lmaydi. Haqiqiy (3D) eshik va darvoza ko'cha balandligida turadi, ularga tegilmaydi.
import * as ASL from '../sifat3/devor.js?asl=1';

export const BELGI = 64;                                                 // butun son: rasm o'rnidan siljimaydi

export function devorQur(q) {
  const r = ASL.devorQur(q); r.qavat = 0;
  for (const m of q.env.windowMats) {
    const rasm = m.map && m.map.image; if (!rasm || rasm.height !== 256 || rasm.width !== 512) continue;
    const eski = m.onBeforeCompile, kalit = m.customProgramCacheKey(), joy = '#include <map_fragment>';
    m.onBeforeCompile = function (sh, x) {
      eski.call(this, sh, x);
      if (!sh.fragmentShader.includes(joy)) { console.warn('relyef/devor.js: devor shaderi kutilganidek emas, eshiklar almashtirilmadi'); return; }
      sh.fragmentShader = sh.fragmentShader.replace(joy, `
      vec2 uvE = vMapUv; float uE = fract(vMapUv.x);
      if ((vMapUv.y > 1.0 || vMapUv.x > ${(BELGI * 0.75).toFixed(1)}) && uE > 0.396 && uE < 0.584) uvE.x -= 0.2168;                 // eshik o'rtasi 0,490, kichik deraza o'rtasi 0,273
      vec4 sampledDiffuseColor = textureGrad(map, uvE, dFdx(vMapUv), dFdy(vMapUv)); diffuseColor *= sampledDiffuseColor;`);
    };
    m.customProgramCacheKey = () => kalit + '-qavat'; m.needsUpdate = true; r.qavat++;
  }
  return r;
}
