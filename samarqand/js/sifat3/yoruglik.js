// Yorug'lik va osmon, sifat 2.
import * as THREE from 'three';

// Soyadagi (bevosita quyosh tushmaydigan) yorug'lik ochiq osmondan keladi va juda ko'k edi: oq chiziq ham, devor ham soyada ko'karib ko'rinardi.
// Bu yerda uning rangi oqqa yaqinlashtiriladi (ulush), kuchi sal oshiriladi (kuch: yer va devordan qaytgan yorug'lik o'rniga). Osmonning g'adir-budur
// yuzadagi (asfalt, suvoq, tuproq) aksi ham shunday; silliq yuzada (mashina, oyna, koshin) osmon aksi avvalgidek ko'k qoladi.
// Hamma materialga birdan ta'sir qiladi va deyarli bepul, lekin materiallar tuzilishidan (birinchi chizishdan) OLDIN chaqirilishi kerak.
let qilingan = false;
export function soyaRangi(ulush = 0.55, kuch = 1.15, tus = [1.03, 1.0, 0.95]) {
  if (qilingan || !(ulush > 0)) return false;
  qilingan = true;
  const f = v => v.toFixed(3), r = (x, u, k) => `${x} = mix(${x}, vec3(dot(${x}, vec3(0.2126, 0.7152, 0.0722))) * vec3(${tus.map(f).join(', ')}), ${u}) * ${f(k)};`;
  THREE.ShaderChunk.lights_fragment_end = `#if defined( RE_IndirectDiffuse )\n${r('irradiance', f(ulush), kuch)}\n${r('iblIrradiance', f(ulush), kuch)}\n#endif
#if defined( RE_IndirectSpecular )\n${r('radiance', `${f(Math.min(1, ulush * 1.5))} * smoothstep(0.35, 0.7, material.roughness)`, 1)}\n#endif\n` + THREE.ShaderChunk.lights_fragment_end;
  return true;
}

// Osmon. sky.js rangni chiziqli (linear) ko'rinishda chiqaradi: demoda uni oxirgi bosqich (OutputPass) ekranga moslaydi, o'yin esa to'g'ridan-to'g'ri
// chizadi, shuning uchun osmon juda to'q ko'k chiqardi. Shu yerda moslash qo'shiladi va yengil baland bulutlar chiziladi (kunduzi).
export function osmonTuzat(scene, tYuza, bulut = 0.5) {
  const o = scene.children.find(m => m.isMesh && m.material && m.material.isShaderMaterial && m.material.uniforms && m.material.uniforms.uZenith && m.material.uniforms.uHorizon);
  if (!o) return false;
  const m = o.material, eski = 'gl_FragColor = vec4(col, 1.0);';
  if (!m.fragmentShader.includes(eski)) return false;
  m.uniforms.tYuza = { value: tYuza };
  m.fragmentShader = 'uniform sampler2D tYuza;\n' + m.fragmentShader.replace(eski, `
  {
    vec2 bp = d.xz / (max(h, 0.0) + 0.16);
    float bq = texture2D(tYuza, bp * vec2(0.034, 0.052) + 0.21).g * 0.58 + texture2D(tYuza, bp * vec2(0.09, 0.14) + 0.43).a * 0.27 + texture2D(tYuza, bp * vec2(0.23, 0.31)).a * 0.15;
    float bulut = smoothstep(0.52, 0.80, bq) * smoothstep(0.02, 0.22, h) * uDisk * ${bulut.toFixed(2)};
    col = mix(col, uHorizon * 1.12 + uSunColor * (0.10 + 0.25 * pow(cs, 4.0)), bulut);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`);
  m.needsUpdate = true;
  return true;
}
