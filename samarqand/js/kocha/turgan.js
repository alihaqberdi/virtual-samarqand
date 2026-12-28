// Ko'cha: ko'cha chetida turgan mashinalar. Shakli oyin/mashinalar/*.glb dan, joyi rekonstruksiya.
// Har mashinaning hamma bo'lagi bitta shaklga qo'shiladi (rangi va sirti nuqtaga yoziladi): bitta mashina = bitta chizish. Nom va ishlab chiqaruvchi belgisi olinmaydi.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sirtMat } from './yadro.js';

// material nomi -> [g'adir, metall, lak]; rangi modeldan olinadi
const SIRT = { kuzov_rang: [0.40, 0, 1], oyna: [0.05, 0, 0], shina: [0.90, 0, 0], disk: [0.42, 0.65, 0], qora: [0.70, 0, 0], tirqish: [0.95, 0, 0], niqob: [0.45, 0.4, 0], tasma: [0.45, 0, 0], raqam: [0.45, 0, 0], kulrang: [0.45, 0, 0], chiroq_old: [0.12, 0.3, 1], chiroq_orqa: [0.25, 0, 1], chiroq_orqaga: [0.25, 0.1, 1], chiroq_sariq: [0.25, 0, 1] };
const RANG = { shina: [0.013, 0.013, 0.013], disk: [0.34, 0.345, 0.355], qora: [0.016, 0.016, 0.017], tirqish: [0.012, 0.012, 0.012], oyna: [0, 0, 0], chiroq_old: [0.42, 0.44, 0.46], chiroq_orqa: [0.21, 0.006, 0.008], chiroq_orqaga: [0.36, 0.36, 0.36] };
// salon: [oyna pasti, ship, yarim eni, suyanchiq o'rtasining balandligi], qator: [old va orqa o'rindiq z, old va orqa oyna z]
const SALON = { damas: [1.13, 1.70, 0.66, 1.33, 0.62, -0.20, 1.30, -1.52], matiz: [0.96, 1.39, 0.66, 1.16, -0.10, -0.92, 0.62, -1.40], nexia1: [0.98, 1.31, 0.68, 1.12, -0.22, -1.32, 0.50, -1.50], nexia2: [0.98, 1.31, 0.68, 1.12, -0.22, -1.32, 0.50, -1.50] };
const xotira = new Map();

async function shakl(nom, bo) {
  const kalit = nom + '|' + bo; if (xotira.has(kalit)) return xotira.get(kalit);
  const g = (await new GLTFLoader().loadAsync('../oyin/mashinalar/' + nom + '.glb')).scene, P = [], N = [], R = [], M = [], I = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); g.updateMatrixWorld(true);
  g.traverse(o => { if (!o.isMesh || o.name.startsWith('dekal') || o.material.name === 'belgi' || o.material.name === 'oyna_ich') return;
    const n = o.material.name, s = SIRT[n] || [0.7, 0, 0], c = n === 'kuzov_rang' && bo ? bo : RANG[n] || o.material.color.toArray().map(x => x * 0.82), a = o.geometry.attributes, b = P.length / 3; nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); R.push(...c); M.push(s[0], s[1], s[2], n === 'oyna' ? 1 : 0); }
    const ix = o.geometry.index; for (let i = 0; i < (ix ? ix.count : a.position.count); i++) I.push(b + (ix ? ix.getX(i) : i)); });
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('aRang', new THREE.Float32BufferAttribute(R, 3)); q.setAttribute('aMat', new THREE.Float32BufferAttribute(M, 4)); q.setIndex(I);
  xotira.set(kalit, q); return q;
}

const mat = (T, S) => sirtMat({ kalit: 'turgan', fizik: true, clearcoat: 1, clearcoatRoughness: 0.04, ior: 1.6, uniforms: { tDog: { value: T.tuproq.A }, uS1: { value: new THREE.Vector4(...S.slice(0, 4)) }, uS2: { value: new THREE.Vector4(...S.slice(4)) } },
  vbosh: 'attribute vec3 aRang; attribute vec4 aMat; varying vec3 vRg, vO, vKo; varying vec4 vMt;', vkod: 'vRg = aRang; vMt = aMat; vO = position; vKo = position - transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);',
  bosh: 'varying vec3 vRg, vO, vKo; varying vec4 vMt; uniform sampler2D tDog; uniform vec4 uS1, uS2;', kod: `
    float a = texture2D(tDog, vO.zy * 0.9 + 0.3).a, k = clamp(mix(0.13, 0.36, smoothstep(0.02, 0.10, vRg.r)) * smoothstep(0.62, 0.15, vO.y + (a - 0.45) * 0.3) + 0.10 * a + 0.10 * smoothstep(0.7, 1.0, S.N.y) * a, 0.0, 1.0);
    S.rang = mix(vRg, vec3(0.30, 0.245, 0.175), k * 0.8); S.gadir = mix(vMt.x, 0.92, k); S.metal = vMt.y * (1.0 - k); bLak = vMt.z * (1.0 - 0.9 * k); S.ao = mix(0.35, 1.0, smoothstep(0.10, 0.55, vO.y));
    #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
    if (vMt.w > 0.5) {      // oyna: ikki qator o'rindiq silueti, ular orasidan narigi tomondagi ko'cha
      vec3 dv = normalize(cameraPosition - wP), d = normalize(vKo), o = vO; float f = 0.05 + 0.95 * pow(1.0 - max(dot(S.N, dv), 0.0), 5.0), ochiq = 1.0;
      for (int i = 0; i < 2; i++) { float z = i == 0 ? uS2.x : uS2.y, t = (z - o.z) / (abs(d.z) < 1e-3 ? 1e-3 : d.z); if (t < 0.0) continue; vec3 p = o + d * t; vec2 q = vec2(abs(abs(p.x) - 0.33), p.y - uS1.w), h = abs(vec2(q.x, q.y)) - vec2(0.085, 0.045); float w = fwidth(p.y) + 0.004;
        ochiq *= smoothstep(-w, w, length(max(h, 0.0)) - 0.045) * max(smoothstep(-w, w, p.y - uS1.w + 0.11), smoothstep(-w, w, q.x - 0.23)); }
      float tx = ((d.x > 0.0 ? uS1.z : -uS1.z) - o.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x), tz = ((d.z > 0.0 ? uS2.z : uS2.w) - o.z) / (abs(d.z) < 1e-3 ? 1e-3 : d.z), t = max(0.0, min(tx, tz)), y = o.y + d.y * t; ochiq *= smoothstep(uS1.x - 0.03, uS1.x + 0.03, y) * smoothstep(uS1.y + 0.01, uS1.y - 0.04, y);
      S.rang = vec3(0.30, 0.245, 0.175) * 0.05; S.gadir = 0.06; S.ao = 1.0; S.em = (textureCubeUV(envMap, -dv, 0.10).rgb * vec3(0.52, 0.56, 0.53) * ochiq + textureCubeUV(envMap, vec3(0.0, 1.0, 0.0), 1.0).rgb * 0.014) * (1.0 - f);
    }
    #endif` });

// royxat: [{ nom, x, y, h, yon, rang }] (yon: yurish yo'nalishi, mashinaniki bilan bir xil o'lchov)
export async function turganlar(royxat, { T }) {
  const G = new THREE.Group(), M = {}; G.name = 'turganlar';
  for (const r of royxat) { const m = M[r.nom] || (M[r.nom] = mat(T, SALON[r.nom])), o = new THREE.Mesh(await shakl(r.nom, r.rang), m); o.position.set(r.x, r.h, -r.y); o.rotation.set(r.qiya || 0, r.yon, 0, 'YXZ'); o.name = 'turgan_' + r.nom; G.add(o); }
  return G;
}
