// Shahar sahnasi: Mini Samarqand modullaridan (samarqand/js/) qurilish bloklarini olib, mashina balandligidan qarashga moslab yig'adi.
// samarqand/js/main.js dan farqi: tepadan qaraydigan kamera, miniatyura xiraligi, porlash, yorliqlar va mayda mashinalar yo'q;
// soya uch kaskadli va yaqinroq, tuman quyuqroq. Shahar o'lchami va joylashuvi o'zgarmaydi.
import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { smoothstep } from '../../samarqand/js/util.js';
import { buildTextures } from '../../samarqand/js/textures.js';
import { loadCity, computeLamps } from '../../samarqand/js/data.js';
import { paintGround, buildTerrain } from '../../samarqand/js/terrain.js';
import { buildBuildings, buildRoads, buildTrees, buildLamps, buildCars } from '../../samarqand/js/city.js';
import { planSites, buildMonuments } from '../../samarqand/js/monuments.js';
import { createSky, skyState } from '../../samarqand/js/sky.js';

const DEG = Math.PI / 180;
const SHAHAR_FAYLI = new URL('../../samarqand/city.json', import.meta.url).href;

export async function shaharQur({ canvas, SIFAT, KAMERA, kunVaqti, bosqich, shaharSifati = 1, qor = 0 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: SIFAT.silliqlash, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(KAMERA.burchak, 16 / 9, KAMERA.yaqin, KAMERA.uzoq);
  const fog = scene.fog = new THREE.FogExp2(0xcccccc, SIFAT.tuman);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  scene.add(hemi);

  // ---------- soyalar (kaskadli) ----------
  const csm = new CSM({
    maxFar: SIFAT.soyaUzoq, cascades: SIFAT.soyaKaskad, mode: 'custom', parent: scene, camera,
    customSplitsCallback: (n, near, far, breaks) => { for (let i = 0; i < n - 1; i++) breaks.push(SIFAT.soyaBolim[i]); breaks.push(1); },
    shadowMapSize: SIFAT.soyaOlcham, lightDirection: new THREE.Vector3(-0.5, -0.6, -0.5).normalize(), lightIntensity: 3, lightNear: 1, lightFar: 3000, lightMargin: 300,
  });
  csm.fade = true;
  const soyaSozla = () => {
    for (const l of csm.lights) {
      const c = l.shadow.camera, texel = (c.right - c.left) / l.shadow.mapSize.x;
      l.shadow.normalBias = texel * 1.8 + 0.02;
      l.shadow.bias = -(0.03 + texel * 0.5) / (c.far - c.near);
    }
  };

  // ---------- materiallar ro'yxati (soya va tungi yoritish ularga ulanadi) ----------
  const U = { night: { value: 0 }, flood: { value: 0 }, pointScale: { value: 1000 }, fogDensity: { value: SIFAT.tuman } };
  const floodPatch = shader => {
    shader.uniforms.uFlood = U.flood;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWorldY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWorldY = (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uFlood;\nvarying float vWorldY;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uFlood > 0.0) {
          vec3 fwn = inverseTransformDirection(normal, viewMatrix);
          float fl = uFlood * mix(1.0, 0.34, smoothstep(2.0, 46.0, vWorldY)) * mix(1.0, 0.2, clamp(fwn.y, 0.0, 1.0));
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.56) * fl;
        }`);
  };
  let muhitKuchi = 0.4;
  const env = {
    U, windowMats: [], groundMat: null, mats: [],
    reg(mat, key = 'std', patch = null) {
      if (env.mats.includes(mat)) return mat;
      csm.setupMaterial(mat);
      const hook = mat.onBeforeCompile;
      mat.onBeforeCompile = (shader, r) => { hook(shader, r); if (patch) patch(shader); };
      mat.customProgramCacheKey = () => key;
      mat.envMapIntensity = muhitKuchi;
      env.mats.push(mat);
      return mat;
    },
    hero(mat) { return env.reg(mat, 'hero', floodPatch); },
  };

  // ---------- osmon va undan olinadigan atrof yorug'ligi ----------
  const sky = createSky();
  scene.add(sky.mesh);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;
  const muhitYangila = () => {
    const u = sky.uniforms, d = u.uDisk.value, st = u.uStars.value;
    u.uDisk.value = 0; u.uStars.value = 0;
    const rt = pmrem.fromScene(sky.envScene, 0, 1, 200);
    u.uDisk.value = d; u.uStars.value = st;
    scene.environment = rt.texture;
    if (envRT) envRT.dispose();
    envRT = rt;
  };

  // ---------- shaharni qurish (tartib demodagidek) ----------
  await bosqich('Koshin va g\'isht naqshlari chizilmoqda', 0.05);
  const tx = buildTextures();
  await bosqich('Shahar ma\'lumoti o\'qilmoqda', 0.14);
  const city = await loadCity(SHAHAR_FAYLI);
  const sites = planSites(city);
  const lamps = computeLamps(city).concat(sites.lamps);
  await bosqich('Yer va ko\'chalar chizilmoqda', 0.24);
  const ground = paintGround(city, sites, lamps);
  ground.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  scene.add(buildTerrain(ground, tx, env));
  await bosqich('Binolar qurilmoqda', 0.4);
  const bld = buildBuildings(city, sites, tx, env);
  scene.add(bld.group);
  await bosqich('Yo\'llar yotqizilmoqda', 0.55);
  scene.add(buildRoads(city, sites, tx, env));
  await bosqich('Registon va boshqa yodgorliklar tiklanmoqda', 0.66);
  scene.add(buildMonuments(city, sites, tx, env, bld.minor));
  await bosqich('Daraxtlar ekilmoqda', 0.8);
  const trees = buildTrees(city, sites, env);
  scene.add(trees.group);
  // Daraxtlar to'qnashuv uchun: buildTrees ro'yxatni bermaydi, shuning uchun chizilgan tana va tojlarning o'zidan o'qiladi:
  // [x, y, tana radiusi, toj markazining yerdan balandligi, tojning gorizontal masshtabi, tojning tik masshtabi].
  // Tana kesik konus: yerda 0,75 × k, tepada 0,5 × k (k = matritsadagi masshtab); bamper balandligida taxminan 0,7 × k.
  // Toj: hamma daraxtda bitta shakl (birlik toj), faqat masshtabi va joyi boshqa. buildTrees guruhga uchtadan qo'shadi: toj (yaqin),
  // toj (uzoq), tana: bir xil tartibda. Toj topilmasa oxirgi uch son 0 bo'ladi (to'siq faqat tana).
  const daraxtlar = [];
  let tojGeo = null;
  {
    const M4 = new THREE.Matrix4(), bolalar = trees.group.children;
    let tojsiz = 0;
    for (let c = 0; c < bolalar.length; c++) {
      const o = bolalar[c];
      if (!o.isInstancedMesh || o.geometry.type !== 'CylinderGeometry') continue;
      const toj = c >= 2 && bolalar[c - 2].isInstancedMesh && bolalar[c - 2].geometry.type !== 'CylinderGeometry' && bolalar[c - 2].count === o.count ? bolalar[c - 2] : null;
      if (toj && !tojGeo) tojGeo = toj.geometry;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, M4); const e = M4.elements, x = e[12], y = -e[14], yer = e[13] + 0.3, rTana = Math.hypot(e[0], e[1], e[2]) * 0.7;
        if (toj && toj.geometry === tojGeo) { toj.getMatrixAt(i, M4); const t = M4.elements; daraxtlar.push([x, y, rTana, t[13] - yer, Math.hypot(t[0], t[1], t[2]), Math.hypot(t[4], t[5], t[6])]); }
        else { tojsiz++; daraxtlar.push([x, y, rTana, 0, 0, 0]); }
      }
    }
    if (daraxtlar.length !== trees.count) console.warn(`Daraxt tanalari: ${daraxtlar.length} ta o'qildi, sahnada ${trees.count} ta daraxt`);
    if (tojsiz) console.warn(`Daraxt tojlari: ${tojsiz} ta daraxtning toji o'qilmadi (to'siq faqat tana)`);
  }
  // Birlik tojning shakli: t balandlikdan (-1..1) pastdagi sirtning eng katta gorizontal radiusi. Chizilgan to'rning uchburchaklari
  // namunalab o'lchanadi (har uchburchakda 45 nuqta). Toj to'siq bo'lganda (sozlama.DARAXT.tojTosiq, hozir o'chiq) kerak (toqnashuv.js, balandlikQoy).
  const TOJ_N = 200, tojJadval = new Float32Array(TOJ_N + 1);
  if (tojGeo) {
    const p = tojGeo.attributes.position, ix = tojGeo.index, n = ix ? ix.count : p.count, B = 8;
    const qoy = (y, r) => { const k = Math.min(TOJ_N, Math.max(0, Math.ceil((y + 1) / 2 * TOJ_N))); if (r > tojJadval[k]) tojJadval[k] = r; };
    for (let k = 0; k < n; k += 3) {
      const a = ix ? ix.getX(k) : k, b = ix ? ix.getX(k + 1) : k + 1, d = ix ? ix.getX(k + 2) : k + 2;
      for (let u = 0; u <= B; u++) for (let w = 0; w <= B - u; w++) {
        const q = (B - u - w) / B, uu = u / B, ww = w / B;
        qoy(p.getY(a) * q + p.getY(b) * uu + p.getY(d) * ww, Math.hypot(p.getX(a) * q + p.getX(b) * uu + p.getX(d) * ww, p.getZ(a) * q + p.getZ(b) * uu + p.getZ(d) * ww));
      }
    }
    for (let k = 1; k <= TOJ_N; k++) if (tojJadval[k - 1] > tojJadval[k]) tojJadval[k] = tojJadval[k - 1];   // "t dan pastda" bo'lishi uchun yig'ma eng katta
  }
  // t: birlik tojdagi balandlik. Jadval katagi yuqoriga yaxlitlanadi (radius kamaytirib ko'rsatilmaydi).
  const tojShakli = t => t <= -1 ? 0 : tojJadval[Math.min(TOJ_N, Math.ceil((t + 1) / 2 * TOJ_N))];
  const holat = skyState(kunVaqti);
  if (holat.night > 0.01) scene.add(buildLamps(lamps, env));              // chiroqlar faqat tunda ko'rinadi
  let cars = null;
  if (SIFAT.transport) { cars = buildCars(city, env); scene.add(cars.mesh, cars.lights); }

  // ---------- kun vaqti ----------
  const vaqtQoy = t => {
    const s = skyState(t);
    sky.apply(s);
    fog.color.copy(s.fog);
    hemi.color.copy(s.hemiS); hemi.groundColor.copy(s.hemiG); hemi.intensity = s.hemiI;
    csm.lightDirection.copy(s.lightDir).negate();
    for (const l of csm.lights) { l.color.copy(s.lightColor); l.intensity = s.lightI; }
    renderer.toneMappingExposure = s.expo;
    U.night.value = s.night; U.flood.value = smoothstep(0.35, 0.95, s.night) * 0.8;
    if (env.groundMat) env.groundMat.emissiveIntensity = s.night * 1.5;
    for (const m of env.windowMats) m.emissiveIntensity = smoothstep(0.3, 0.9, s.night) * 1.9;
    muhitKuchi = s.envI;
    for (const m of env.mats) m.envMapIntensity = s.envI;
    muhitYangila();
  };

  // ---------- rasm o'lchami ----------
  // Soya kaskadlari eng keng ko'rish burchagi uchun bir marta hisoblanadi: tezlikda burchak o'zgarganda soya titramaydi.
  const engKeng = KAMERA.burchak + KAMERA.tezlikdaBurchak;
  const olcham = (w, h) => {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const f = camera.fov;
    camera.fov = engKeng; camera.updateProjectionMatrix();
    csm.updateFrustums(); soyaSozla();
    camera.fov = f; camera.updateProjectionMatrix();
    U.pointScale.value = h / (2 * Math.tan(f * DEG / 2));
  };

  // Shaharning yangi ko'rinishi (yozadi): 3-daraja samarqand/js/sifat3/sifat.js, u bo'lmasa 2-daraja sifat/. qor: 0..1 (?qor=1), 0 bo'lsa qor
  // fayli yuklanmaydi ham. vaqtQoy() shundan keyin chaqirilishi shart (main.js): bulutli osmonning aksi o'shanda olinadi. Fayli yo'q yoki xato bersa oddiy shahar qoladi.
  if (shaharSifati > 1) {
    const papka = shaharSifati > 2 ? 'sifat3' : null;
    if (papka) {
      try { await (await import('../../samarqand/js/sifat3/sifat.js')).oshir({ renderer, scene, camera, env, city, sites, lamps, daraxtlar }, { sifat: papka === 'sifat3' ? shaharSifati : 2, qor }); }      // chiroq ustunlari daraxtlar ro'yxatiga qo'shiladi: mashinani to'xtatadi
      catch (x) { console.warn('shahar sifati yoqilmadi', x); }
    }
  }
  return {
    renderer, scene, camera, csm, env, city, sites, olcham, vaqtQoy, daraxtlar, tojShakli,
    son: { bino: bld.built, daraxt: trees.count, mashina: cars ? cars.count : 0, chiroq: holat.night > 0.01 ? lamps.length : 0 },
    // Har kadrda chizishdan oldin: daraxt soddaligi, osmon, soya kaskadlari.
    kadrOldi(dt) {
      camera.updateMatrixWorld();
      trees.update(camera.position);
      sky.mesh.position.copy(camera.position);
      if (cars) cars.update(Math.min(0.1, dt));
      csm.update();
    },
    chiz() { renderer.render(scene, camera); },
  };
}
