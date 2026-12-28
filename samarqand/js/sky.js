// Osmon gumbazi va kun vaqti: quyosh/oy yo'nalishi, yorug'lik rangi, tuman, tungi rejim.
import * as THREE from 'three';
import { clamp, smoothstep } from './util.js';

const DEG = Math.PI / 180;
const C = h => new THREE.Color(h);

// Kalitlar quyosh balandligi (gradus) bo'yicha.
const KEYS = [
  { e: -18, zen: C('#03050d'), hor: C('#0a1024'), gnd: C('#04060c'), sun: C('#ff7a3c'), sunI: 0, hemiS: C('#22315f'), hemiG: C('#0b0d16'), hemiI: 0.5, fog: C('#080d1c'), fogD: 0.00010, expo: 1.2, night: 1, glow: 0, envI: 0.5, bloom: 0.5 },
  { e: -8, zen: C('#08102c'), hor: C('#27284e'), gnd: C('#0b0e1c'), sun: C('#ff7a3c'), sunI: 0, hemiS: C('#33427a'), hemiG: C('#15151f'), hemiI: 0.62, fog: C('#191e3c'), fogD: 0.00011, expo: 1.15, night: 0.94, glow: 0.3, envI: 0.5, bloom: 0.48 },
  { e: -2, zen: C('#1a2b5c'), hor: C('#d98360'), gnd: C('#262640'), sun: C('#ff7a3c'), sunI: 0, hemiS: C('#6a7ab0'), hemiG: C('#4a3c40'), hemiI: 0.9, fog: C('#7c6c84'), fogD: 0.00013, expo: 1.08, night: 0.55, glow: 0.95, envI: 0.45, bloom: 0.4 },
  { e: 2, zen: C('#2d4d91'), hor: C('#f4ae72'), gnd: C('#3d3a52'), sun: C('#ff8d4d'), sunI: 1.8, hemiS: C('#8ea4d6'), hemiG: C('#6a5848'), hemiI: 0.95, fog: C('#d6a88c'), fogD: 0.00014, expo: 1.02, night: 0.16, glow: 1, envI: 0.42, bloom: 0.34 },
  { e: 8, zen: C('#3466b3'), hor: C('#f1cc9e'), gnd: C('#4b4a63'), sun: C('#ffb673'), sunI: 3.2, hemiS: C('#9dbaea'), hemiG: C('#7a6a55'), hemiI: 1.0, fog: C('#e0c2a2'), fogD: 0.00013, expo: 1.0, night: 0, glow: 0.9, envI: 0.4, bloom: 0.3 },
  { e: 20, zen: C('#2e6dc6'), hor: C('#d6deea'), gnd: C('#4c5d7c'), sun: C('#ffdcb0'), sunI: 3.6, hemiS: C('#a8c6f3'), hemiG: C('#80705a'), hemiI: 1.08, fog: C('#cdd9e4'), fogD: 0.00011, expo: 0.98, night: 0, glow: 0.6, envI: 0.4, bloom: 0.26 },
  { e: 58, zen: C('#2866cc'), hor: C('#bdd6ee'), gnd: C('#4a6286'), sun: C('#fff3e2'), sunI: 3.8, hemiS: C('#b2cef6'), hemiG: C('#86765e'), hemiI: 1.12, fog: C('#c3d6e8'), fogD: 0.00010, expo: 0.96, night: 0, glow: 0.5, envI: 0.4, bloom: 0.24 },
];
const COLS = ['zen', 'hor', 'gnd', 'sun', 'hemiS', 'hemiG', 'fog'], NUMS = ['sunI', 'hemiI', 'fogD', 'expo', 'night', 'glow', 'envI', 'bloom'];
const MOON = new THREE.Vector3(Math.sin(140 * DEG) * Math.cos(44 * DEG), Math.sin(44 * DEG), -Math.cos(140 * DEG) * Math.cos(44 * DEG));

export function sunAt(t) {
  const az = (90 + (t - 6) * 15) * DEG, el = 58 * Math.sin(Math.PI * (t - 6) / 12) * DEG, ce = Math.cos(el);
  return { dir: new THREE.Vector3(Math.sin(az) * ce, Math.sin(el), -Math.cos(az) * ce), el: el / DEG };
}

// t — soat (0..24). Natija: sahnani sozlash uchun barcha qiymatlar.
export function skyState(t) {
  const { dir, el } = sunAt(t), s = { t, el, sunDir: dir, moonDir: MOON };
  let i = 0; while (i < KEYS.length - 2 && el > KEYS[i + 1].e) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = clamp((el - a.e) / (b.e - a.e), 0, 1);
  for (const c of COLS) s[c] = a[c].clone().lerp(b[c], k);
  for (const n of NUMS) s[n] = a[n] + (b[n] - a[n]) * k;
  const moonK = smoothstep(-5, -13, el);
  if (s.sunI > 0.001) {
    // quyosh ufqqa yaqin bo'lganda yorug'lik pastdan tushmasligi uchun balandlikni cheklaymiz
    const lo = Math.max(el, 1.4) * DEG, az = (90 + (t - 6) * 15) * DEG;
    s.lightDir = new THREE.Vector3(Math.sin(az) * Math.cos(lo), Math.sin(lo), -Math.cos(az) * Math.cos(lo));
    s.lightColor = s.sun; s.lightI = s.sunI;
  }
  else { s.lightDir = MOON; s.lightColor = new THREE.Color(0.56, 0.68, 1.0); s.lightI = 0.62 * moonK; }
  s.stars = smoothstep(-3, -12, el); s.moon = moonK; s.disk = smoothstep(-1.5, 1.5, el);
  return s;
}

const VERT = `varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const FRAG = `
uniform vec3 uZenith, uHorizon, uGround, uSunDir, uSunColor, uMoonDir;
uniform float uGlow, uDisk, uStars, uMoon;
varying vec3 vDir;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.45));
  float cs = max(dot(d, uSunDir), 0.0);
  float azm = pow(max(dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz + 1e-5)), 0.0), 3.0);
  float low = exp(-max(h, 0.0) * 5.0);
  col += uSunColor * uGlow * (0.5 * azm * low + 0.4 * pow(cs, 6.0) + 1.3 * pow(cs, 90.0));
  col += uSunColor * uDisk * smoothstep(0.99955, 0.9998, cs) * 14.0;
  float cm = max(dot(d, uMoonDir), 0.0);
  col += vec3(0.85, 0.9, 1.0) * uMoon * (smoothstep(0.9995, 0.9997, cm) * 2.4 + pow(cm, 180.0) * 0.22);
  if (uStars > 0.001 && h > -0.05) {
    vec3 p = d * 230.0, ip = floor(p), fp = fract(p) - 0.5;
    float rnd = hash(ip);
    float st = step(0.9935, rnd) * smoothstep(0.42, 0.0, length(fp)) * (0.35 + 0.65 * fract(rnd * 173.3));
    col += vec3(0.9, 0.95, 1.0) * st * uStars * smoothstep(-0.02, 0.25, h) * 1.7;
  }
  col = mix(col, uGround, smoothstep(0.02, -0.4, h));
  gl_FragColor = vec4(col, 1.0);
}`;

export function createSky() {
  const uniforms = {
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() }, uMoonDir: { value: MOON.clone() },
    uGlow: { value: 0 }, uDisk: { value: 1 }, uStars: { value: 0 }, uMoon: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
  const geo = new THREE.SphereGeometry(900, 48, 24);
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = -10;
  // atrof-muhit xaritasi (aks ettirish) uchun alohida sahna
  const envScene = new THREE.Scene(), envMesh = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), mat);
  envScene.add(envMesh);
  return {
    mesh, envScene, uniforms,
    apply(s) {
      uniforms.uZenith.value.copy(s.zen); uniforms.uHorizon.value.copy(s.hor); uniforms.uGround.value.copy(s.gnd);
      uniforms.uSunDir.value.copy(s.sunDir); uniforms.uSunColor.value.copy(s.sun);
      uniforms.uGlow.value = s.glow; uniforms.uDisk.value = s.disk; uniforms.uStars.value = s.stars; uniforms.uMoon.value = s.moon;
    },
  };
}
