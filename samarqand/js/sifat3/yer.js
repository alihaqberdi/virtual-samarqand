// Yer, sifat 2: terrain.js dagi yer rasmi (84 sm/piksel) o'zgarmaydi, ustiga yaqindan ko'rinadigan dona qo'shiladi (tuproqda tosh, o'tda ko'kat).
import { BOUNDS, WIDTH, DEPTH } from '../util.js';
import { YER_GLSL } from './yuza.js';

const s1 = v => v.toFixed(1);
export function yerYangila(env, tYuza) {
  const m = env.groundMat; if (!m) return false;
  const eski = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    eski.call(m, sh, r);                                   // soya (CSM) va terrain.js ning o'z donasi
    sh.uniforms.tYuza = { value: tYuza };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D tYuza;${YER_GLSL}`)
      .replace('#include <color_fragment>', `{
          vec2 yp = vec2(${s1(BOUNDS.minX)} + vMapUv.x * ${s1(WIDTH)}, -(${s1(BOUNDS.minY)} + vMapUv.y * ${s1(DEPTH)}));      // sahnadagi x, z (yol.js bilan bir xil namuna: chegarada chok bo'lmaydi)
          diffuseColor.rgb = yerDona(diffuseColor.rgb, texture2D(tYuza, yp * 0.41), texture2D(tYuza, yp.yx * 0.0613 + 0.37));
        }
        #include <color_fragment>`);
  };
  m.customProgramCacheKey = () => 'ground2';
  m.needsUpdate = true;
  return true;
}
