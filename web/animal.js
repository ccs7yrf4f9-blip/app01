// animal.js — 실사풍 3D 강아지·고양이 (three.js)
// 메타볼로 만든 하나로 이어진 몸통·머리 + 털 셸(fur shells) + 유리알 같은 눈 + PBR 조명 + 옷입히기
import * as THREE from './three.module.min.js';
import { MarchingCubes } from './MarchingCubes.js';
import { RoomEnvironment } from './RoomEnvironment.js';

// ====================================================================================
// 견종 · 묘종
// ====================================================================================
export const BREEDS = {
  // ----- 강아지 (사진 기준) -----
  pomeranian: { species: 'dog', label: '포메라니안', desc: '활발하고 애교 많음', base: 0xeab878, light: 0xfaeedb, pattern: 'fade',
    fur: 0.095, ear: 'prick', earSize: 0.78, tail: 'plume', legLen: 0.17, bodyLen: 0.66, bodyW: 1.08, head: 1.1, muzzle: 0.42, eye: 0x1e1209, smile: true },
  toypoodle: { species: 'dog', label: '토이푸들', desc: '똑똑하고 친근함', base: 0xa6582c, light: 0xbd7342, pattern: 'solid',
    fur: 0.032, density: 30, curly: true, ear: 'floppy', earSize: 1.25, tail: 'pom', legLen: 0.3, bodyLen: 0.74, bodyW: 0.9, head: 1.0, muzzle: 0.75,
    eye: 0x1a0f08, nose: 0x2b1a14, topknot: true, legFur: 1.2 },
  corgi: { species: 'dog', label: '웰시코기', desc: '활발하고 장난기 많음', base: 0xd98a3d, light: 0xfdf7ef, pattern: 'corgi',
    fur: 0.04, ear: 'prick', earSize: 1.3, tail: 'stub', legLen: 0.12, bodyLen: 1.2, bodyW: 1.12, head: 1.02, muzzle: 0.8, eye: 0x2b170c, smile: true },
  golden: { species: 'dog', label: '골든 리트리버', desc: '온순하고 다정함', base: 0xd69a52, light: 0xeec58a, pattern: 'fade', headFur: 0.45, earTone: 0.78,
    fur: 0.055, ear: 'floppy', earSize: 1.0, tail: 'feather', legLen: 0.33, bodyLen: 1.12, bodyW: 1.08, head: 1.02, muzzle: 1.15, eye: 0x2f1a0b, smile: true },
  husky: { species: 'dog', label: '시베리안 허스키', desc: '활동적이고 에너지 넘침', base: 0x2c2d32, headFur: 0.5, light: 0xf7f7f5, pattern: 'husky',
    fur: 0.055, ear: 'prick', earSize: 0.95, tail: 'plume', legLen: 0.33, bodyLen: 1.02, bodyW: 1.0, head: 1.0, muzzle: 0.9, eye: 0x8cc8f0, smile: true },

  // ----- 고양이 (사진 기준) -----
  scottish: { species: 'cat', label: '스코티시 폴드', desc: '온순하고 애교 많음', base: 0x8f9197, light: 0xb3b5ba, dark: 0x6c6e74, pattern: 'tabby', stripe: 0.4,
    fur: 0.045, ear: 'fold', earSize: 0.85, tail: 'cat', legLen: 0.2, bodyLen: 0.95, bodyW: 1.08, head: 1.12, muzzle: 0.26, eye: 0xd29a2c, nose: 0xb98680 },
  ragdoll: { species: 'cat', label: '랙돌', desc: '얌전하고 사람을 잘 따름', base: 0xf2ede6, light: 0xffffff, dark: 0x4e4743, pattern: 'ragdoll',
    fur: 0.1, ear: 'cat', earSize: 1.0, tail: 'fluffy', legLen: 0.24, bodyLen: 1.1, bodyW: 1.05, head: 1.02, muzzle: 0.32, eye: 0x4f97e3, nose: 0xe6a0a6 },
  bengal: { species: 'cat', label: '벵갈', desc: '활발하고 호기심 많음', base: 0xcd8a3e, light: 0xf3e0c4, dark: 0x281a10, pattern: 'rosette',
    fur: 0.02, ear: 'cat', earSize: 0.95, tail: 'cat', legLen: 0.3, bodyLen: 1.08, bodyW: 0.86, head: 0.9, muzzle: 0.4, eye: 0xbdb23a, nose: 0xb4614e },
  mainecoon: { species: 'cat', label: '메인쿤', desc: '크고 온화함', base: 0x7b6650, light: 0xd2c0a4, dark: 0x2e251d, pattern: 'tabby', stripe: 0.8,
    fur: 0.11, ear: 'cat', earSize: 1.2, tufts: true, ruff: true, tail: 'fluffy', legLen: 0.28, bodyLen: 1.2, bodyW: 1.12, head: 1.02, muzzle: 0.45,
    eye: 0xb5a84a, nose: 0x7a4a3e },
  siamese: { species: 'cat', label: '샴', desc: '영리하고 호기심 많음', base: 0xefe1ca, light: 0xf8efe0, dark: 0x4a3428, pattern: 'points',
    fur: 0.022, ear: 'cat', earSize: 1.25, tail: 'cat', legLen: 0.3, bodyLen: 1.08, bodyW: 0.84, head: 0.9, muzzle: 0.4, eye: 0x4d8fdc, nose: 0x4a3830 },

  // ----- 토끼 -----
  whitebunny: { species: 'rabbit', label: '흰 토끼', desc: '하얗고 보송보송, 깡총깡총', base: 0xf6f3ee, light: 0xffffff, pattern: 'solid',
    fur: 0.045, ear: 'bunny', earSize: 1.15, tail: 'bun', legLen: 0.1, bodyLen: 0.78, bodyW: 1.08, head: 1.12, muzzle: 0.2, eye: 0x2a1510, nose: 0xe9a3ab },
  lop: { species: 'rabbit', label: '롭이어', desc: '축 늘어진 귀, 순둥순둥', base: 0xc9a27a, light: 0xf1e3cf, pattern: 'fade',
    fur: 0.055, ear: 'lop', earSize: 1.15, tail: 'bun', legLen: 0.1, bodyLen: 0.8, bodyW: 1.12, head: 1.15, muzzle: 0.2, eye: 0x24140c, nose: 0xc98c84 },
  dutch: { species: 'rabbit', label: '더치 토끼', desc: '흑백 무늬 꼬마 신사', base: 0x2b2624, light: 0xfdfcfa, pattern: 'dutch',
    fur: 0.035, ear: 'bunny', earSize: 1.0, tail: 'bun', legLen: 0.1, bodyLen: 0.76, bodyW: 1.05, head: 1.1, muzzle: 0.2, eye: 0x1e120c, nose: 0x9b6f6a },
  lionhead: { species: 'rabbit', label: '라이언헤드', desc: '사자 같은 갈기 털', base: 0xa87b52, light: 0xdcbf9a, pattern: 'fade',
    fur: 0.05, headFur: 1.7, ruff: true, ear: 'bunny', earSize: 0.75, tail: 'bun', legLen: 0.1, bodyLen: 0.72, bodyW: 1.1, head: 1.12, muzzle: 0.18, eye: 0x24140c, nose: 0xb07e74 },
};

// ====================================================================================
// 옷장
// ====================================================================================
export const OUTFITS = {
  hat: [['none', '없음'], ['headband', '운동 머리띠'], ['flowers', '꽃 화관'], ['headphones', '헤드폰'], ['cap', '야구모자'], ['beret', '베레모'], ['crown', '왕관'], ['party', '고깔'],
    ['straw', '밀짚모자'], ['beanie', '털모자'], ['santa', '산타모자'], ['ribbon', '리본']],
  top: [['none', '없음'], ['cape', '히어로 망토'], ['wings', '천사 날개'], ['hoodie', '후드티'], ['tee', '줄무늬 티'], ['sweater', '니트'], ['puffer', '패딩'], ['santa', '산타옷'], ['dobok', '태권도 도복']],
  neck: [['none', '없음'], ['nametag', '하트 이름표'], ['pearl', '진주 목걸이'], ['collar', '방울 목걸이'], ['bowtie', '나비넥타이'], ['bandana', '반다나'], ['scarf', '목도리']],
  face: [['none', '없음'], ['goggles', '수경'], ['hearts', '하트 안경'], ['glasses', '동그란 안경'], ['shades', '선글라스']],
};
export const COLORS = ['#e8505b', '#f9a03f', '#f6d55c', '#3caea3', '#4a90d9', '#8e6cc8', '#f48fb1', '#3d3d3d', '#f4f1ea'];
export const DEFAULT_OUTFIT = { hat: 'none', top: 'none', neck: 'none', face: 'none', hatColor: '#e8505b', topColor: '#4a90d9', neckColor: '#e8505b' };

// ====================================================================================
// 환경광 (실사 느낌의 반사)
// ====================================================================================
export function setupEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const key = new THREE.DirectionalLight(0xfff4e6, 2.2); key.position.set(-1, 2, 1.5);
  const rim = new THREE.DirectionalLight(0xdfe9ff, 1.1); rim.position.set(1.5, 1, -1.5);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0xd9c2a8, 0.6));
}

// ====================================================================================
// 🧵 옷감 질감: 높이맵을 그려서 노멀맵으로 바꿔요 (실사 같은 올 · 니트 코 · 보풀)
// ====================================================================================
const FAB = {};
function fabricMaps(kind) {
  if (FAB[kind]) return FAB[kind];
  if (typeof document === 'undefined') return (FAB[kind] = {});
  const N = 128, h = new Float32Array(N * N);
  const rnd = (() => { let x = 1234567 + kind.length * 99; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    if (kind === 'knit') {                       // 니트: V자 코가 줄지어 있어요
      const cx = (x % 16) - 8, cy = (y % 16);
      const leg = Math.abs(Math.abs(cx) - (cy * 0.45 + 1)) ;
      v = Math.max(0, 1 - leg / 3.2) * (0.6 + 0.4 * Math.sin((cy / 16) * Math.PI));
      if (Math.abs(cx) < 0.8) v *= 0.3;          // 코 사이 골
    } else if (kind === 'fleece') {              // 보풀 · 털실 방울
      v = 0;
    } else {                                     // 면 · 저지: 촘촘한 능직(twill)
      const a = Math.sin(((x + y * 0.5) / N) * Math.PI * 2 * 24), b = Math.sin((y / N) * Math.PI * 2 * 32);
      v = 0.5 + 0.32 * a * (b > 0 ? 1 : 0.4) + 0.18 * b;
    }
    h[y * N + x] = v + (rnd() - 0.5) * (kind === 'fleece' ? 1 : 0.12);
  }
  if (kind === 'fleece') for (let k = 0; k < 2; k++) {   // 보풀은 부드럽게 뭉개기
    const t = h.slice();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += t[((y + j + N) % N) * N + ((x + i + N) % N)];
      h[y * N + x] = s / 9;
    }
  }
  const nc = document.createElement('canvas'); nc.width = nc.height = N;
  const rc = document.createElement('canvas'); rc.width = rc.height = N;
  const ng = nc.getContext('2d'), rg = rc.getContext('2d');
  const nd = ng.createImageData(N, N), rd = rg.createImageData(N, N);
  const H = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  const str = kind === 'knit' ? 2.2 : kind === 'fleece' ? 3 : 1.4;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * str, dy = (H(x, y + 1) - H(x, y - 1)) * str;
    const l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    nd.data[i] = (-dx / l * 0.5 + 0.5) * 255; nd.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; nd.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; nd.data[i + 3] = 255;
    const r = 200 + 55 * (1 - Math.min(1, Math.max(0, H(x, y))));        // 골은 더 거칠고, 올은 살짝 반짝
    rd.data[i] = rd.data[i + 1] = rd.data[i + 2] = r; rd.data[i + 3] = 255;
  }
  ng.putImageData(nd, 0, 0); rg.putImageData(rd, 0, 0);
  const mk = (cv) => { const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; };
  return (FAB[kind] = { normal: mk(nc), rough: mk(rc) });
}

// ====================================================================================
// 유틸
// ====================================================================================
const C = (h) => new THREE.Color(h);
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 메타볼들을 하나의 매끄러운 메쉬로 */
function blob(balls, box, res = 40) {
  const mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, 60000);
  mc.isolation = 80;
  mc.reset();
  const S = box.half * 2;
  for (const b of balls) {
    const [x, y, z, r, sub = 40, neg] = b;
    const nx = (x - box.cx) / S + 0.5, ny = (y - box.cy) / S + 0.5, nz = (z - box.cz) / S + 0.5;
    const rn = r / S; // 정규화 반지름: strength/rn² - sub = isolation(80)
    mc.addBall(nx, ny, nz, (neg ? -1 : 1) * (80 + sub) * rn * rn, sub);
  }
  mc.update();
  const n = mc.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const P = mc.geometry.attributes.position.array, N = mc.geometry.attributes.normal.array;
  for (let i = 0; i < n * 3; i += 3) {
    pos[i] = P[i] * box.half + box.cx; pos[i + 1] = P[i + 1] * box.half + box.cy; pos[i + 2] = P[i + 2] * box.half + box.cz;
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; // MarchingCubes 법선은 정규화되어 있지 않음
    nor[i] = N[i] / l; nor[i + 1] = N[i + 1] / l; nor[i + 2] = N[i + 2] / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  mc.geometry.dispose();
  return g;
}

function paint(geo, fn) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    fn(v, c);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// ---------------- 털 셸 셰이더 ----------------
let curlMode = 0;
function furOnBeforeCompile(shader) {
  const u = this.userData.u;
  Object.assign(shader.uniforms, u);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      uniform float uShell, uLen, uGrav, uDensity; varying vec3 vFurPos; varying vec3 vObj;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vObj = position; vFurPos = position * uDensity;
      transformed += normal * uShell * uLen;
      transformed.y -= uGrav * uShell * uShell * uLen;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform float uShell, uClothZ, uClothY, uHoleR, uHoleRC, uCurl; uniform vec3 uHoleA, uHoleB, uHoleC, uNeckO; varying vec3 vFurPos; varying vec3 vObj;
      float fhash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uShell > 0.0) {
        if (vObj.z > uClothZ && distance(vObj, uNeckO) > uClothY) discard;   // 옷 속 털은 숨기고, 목 구멍만 털이 보여요
        if (min(distance(vObj, uHoleA), distance(vObj, uHoleB)) < uHoleR * (1.0 + uShell) || distance(vObj, uHoleC) < uHoleRC * (1.0 + uShell)) discard;
        vec3 cell = floor(vFurPos); vec3 f = fract(vFurPos) - 0.5; float h = fhash(cell);
        if (uCurl > 0.5) {                       // 곱슬털: 동글동글 뭉친 털뭉치
          float rad = sqrt(max(0.0, 1.0 - uShell * uShell)) * (0.52 + 0.12 * h);   // 반구 모양 → 곱슬 방울
          if (length(f) > rad) discard;
        } else {
          float rad = (1.0 - uShell) * (0.42 + 0.3 * h);
          if (length(f) > rad || h < uShell * 0.55) discard;
        }
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(0.62, 1.06, uShell) * (uCurl > 0.5 ? 0.82 + 0.32 * fhash(floor(vFurPos)) : 0.92 + 0.16 * fhash(floor(vFurPos)));`);
}
function furMaterial(shell, len, density, grav = 0.6, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...extra });
  m.userData.u = { uShell: { value: shell }, uLen: { value: len }, uGrav: { value: grav }, uDensity: { value: density },
    uClothZ: { value: 99 }, uClothY: { value: 99 }, uHoleR: { value: 0 }, uHoleRC: { value: 0 }, uCurl: { value: curlMode },
    uNeckO: { value: new THREE.Vector3(0, 99, 0) }, uHoleA: { value: new THREE.Vector3(99, 99, 99) }, uHoleB: { value: new THREE.Vector3(99, 99, 99) }, uHoleC: { value: new THREE.Vector3(99, 99, 99) } };
  m.onBeforeCompile = furOnBeforeCompile;
  m.customProgramCacheKey = () => 'fur-v4';
  return m;
}
/** 메쉬 + 털 층 */
function furry(geo, len, density, shells, grav) {
  const base = new THREE.Mesh(geo, furMaterial(0, len, density, grav));
  const mats = [base.material];
  for (let i = 1; i <= shells; i++) {
    const m = new THREE.Mesh(geo, furMaterial(i / shells, len, density, grav));
    m.renderOrder = i;
    base.add(m);
    mats.push(m.material);
  }
  base.userData.furMats = mats;
  return base;
}

// ---------------- 눈 텍스처 ----------------
function eyeTexture(iris, cat, round) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d');
  const ic = C(iris);
  g.fillStyle = cat ? '#d9ccb0' : '#1c120b'; g.fillRect(0, 0, 256, 128);
  const R = cat ? 44 : 42, cx = 64, cy = 64;
  const grad = g.createRadialGradient(cx, cy, 2, cx, cy, R);
  const lighter = ic.clone().lerp(C(0xffffff), 0.35), darker = ic.clone().multiplyScalar(0.45);
  grad.addColorStop(0, '#' + darker.getHexString());
  grad.addColorStop(0.35, '#' + ic.getHexString());
  grad.addColorStop(0.8, '#' + lighter.getHexString());
  grad.addColorStop(1, '#' + darker.getHexString());
  g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
  // 홍채 결
  g.globalAlpha = 0.25; g.strokeStyle = '#' + darker.getHexString();
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10); g.lineTo(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = '#050403';
  g.beginPath();
  if (cat && !round) g.ellipse(cx, cy, 5, R * 0.85, 0, 0, Math.PI * 2);
  else g.arc(cx, cy, cat ? R * 0.62 : R * 0.55, 0, Math.PI * 2);
  g.fill();
  // 반짝임
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(cx - R * 0.3, cy - R * 0.32, 4, 3, 0, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---------------- 털 무늬 ----------------
function coat(B) {
  const base = C(B.base), light = C(B.light), dark = C(B.dark ?? new THREE.Color(B.base).multiplyScalar(0.55).getHex());
  const stripe = B.stripe ?? 0.85;
  const hash2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  // 벵갈 로제트: 몸통 둘레 좌표에서 지터 격자 → 가장 가까운 점 거리
  const rosette = (u, v) => {
    const fu = Math.floor(u), fv = Math.floor(v); let best = 9;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const cu = fu + i + 0.2 + 0.6 * hash2(fu + i, fv + j), cv = fv + j + 0.2 + 0.6 * hash2(fv + j + 7, fu + i + 3);
      best = Math.min(best, Math.hypot(u - cu, (v - cv) * 0.9));
    }
    return best;
  };
  const mix = (out, a, b, t) => out.copy(a).lerp(b, Math.min(1, Math.max(0, t)));
  return {
    base, light, dark,
    torso(p, out, L) {
      const belly = ss(-0.04, -0.24, p.y), chest = ss(L * 0.25, L * 0.85, p.z) * ss(0.16, -0.08, p.y);
      const back = ss(0.1, 0.3, p.y);
      switch (B.pattern) {
        case 'fade': mix(out, base, light, Math.max(belly, chest) * 0.9); break;
        case 'corgi': mix(out, base, light, ss(0.35, 0.6, Math.max(belly * 1.1, chest * 1.3))); break;
        case 'urajiro': mix(out, base, light, ss(0.3, 0.7, Math.max(belly, chest * 1.2))); break;
        case 'tricolor': {
          const saddle = ss(0.0, 0.14, p.y) * ss(L * 0.7, L * 0.25, p.z) * ss(-L * 1.1, -L * 0.55, p.z);
          mix(out, base, dark, saddle); mix(out, out, light, ss(0.3, 0.6, Math.max(belly, chest))); break;
        }
        case 'tabby': {
          const s = Math.sin(p.z * 26 + Math.abs(p.x) * 7 + Math.sin(p.x * 9) * 0.8);
          mix(out, base, dark, ss(0.35, 0.75, s) * ss(-0.12, 0.05, p.y) * stripe);
          mix(out, out, light, belly * 0.8 + chest * 0.4); break;
        }
        case 'points': mix(out, base, dark, ss(-L * 0.2, -L * 1.0, p.z) * 0.25 + back * 0.08); break;
        case 'tuxedo': mix(out, base, light, ss(0.35, 0.55, Math.max(belly * 1.1, chest * 1.4))); break;
        case 'husky': {
          mix(out, light, base, ss(-0.06, 0.1, p.y));
          mix(out, out, base.clone().lerp(light, 0.45), ss(0.05, -0.05, p.y) * 0.6);
          mix(out, out, light, ss(0.3, 0.6, Math.max(belly * 1.2, chest * 1.4))); break;
        }
        case 'rosette': {
          const d = rosette(p.z * 15, Math.atan2(p.y, p.x) * 2.6);
          mix(out, base, base.clone().multiplyScalar(0.62), ss(0.26, 0.14, d));
          mix(out, out, dark, Math.min(1, ss(0.13, 0.2, d) * ss(0.42, 0.3, d) * 1.2 + ss(0.13, 0.04, d) * 0.45));
          mix(out, out, light, ss(0.55, 0.9, Math.max(belly, chest * 0.7))); break;
        }
        case 'dutch': mix(out, base, light, ss(L * 0.05, L * 0.3, p.z)); break;     // 앞쪽 흰색, 뒤쪽 검정
        case 'ragdoll': {
          mix(out, base, dark, back * 0.35 + ss(-L * 0.3, -L * 1.0, p.z) * 0.2);
          mix(out, out, light, ss(0.25, 0.6, Math.max(belly, chest * 1.3))); break;
        }
        default: mix(out, base, light, belly * 0.4);
      }
      out.multiplyScalar(1 - back * 0.08);
    },
    head(p, out, hs) {
      const x = p.x / hs, y = p.y / hs, z = p.z / hs;
      const muzzle = ss(0.1, 0.22, z) * ss(0.04, -0.08, y);
      const cheek = ss(0.08, 0.16, Math.abs(x)) * ss(0.0, -0.08, y) * ss(-0.02, 0.1, z);
      const blaze = ss(0.035, 0.015, Math.abs(x)) * ss(0.0, 0.1, y) * ss(0.1, 0.2, z);
      const chin = ss(-0.1, -0.18, y);
      switch (B.pattern) {
        case 'fade': mix(out, base, light, Math.max(muzzle, cheek * 0.8, chin) * 0.8); break;
        case 'corgi': mix(out, base, light, ss(0.3, 0.6, Math.max(muzzle * 1.2, blaze * 1.5, chin))); break;
        case 'urajiro': {
          const brow = Math.max(ss(0.025, 0.01, Math.hypot(x - 0.075, y - 0.11)), ss(0.025, 0.01, Math.hypot(x + 0.075, y - 0.11))) * ss(0.12, 0.2, z);
          mix(out, base, light, ss(0.3, 0.6, Math.max(muzzle * 1.2, cheek * 1.3, chin, brow * 1.5))); break;
        }
        case 'tricolor': mix(out, base, light, ss(0.3, 0.6, Math.max(muzzle * 1.3, blaze * 1.6, chin))); break;
        case 'tabby': {
          const m = Math.sin(x * 70) * ss(0.04, 0.16, y) * ss(0.05, 0.18, z);
          mix(out, base, dark, ss(0.4, 0.8, m) * stripe);
          const ch = Math.sin((y + Math.abs(x) * 0.6) * 60) * cheek;
          mix(out, out, dark, ss(0.5, 0.9, ch) * 0.7 * stripe);
          mix(out, out, light, Math.max(muzzle * 0.8, chin)); break;
        }
        case 'points': mix(out, base, dark, ss(0.17, 0.08, Math.hypot(x, (y + 0.03) * 1.2, (z - 0.22) * 1.3))); break;
        case 'tuxedo': mix(out, base, light, ss(0.3, 0.6, Math.max(muzzle * ss(0.0, -0.06, y) * 1.4, chin, blaze * 0.0))); break;
        case 'husky': {
          const top = ss(-0.01, 0.06, y), eyeW = ss(0.06, 0.03, Math.hypot(Math.abs(x) - 0.08, y - 0.035)) * ss(0.08, 0.15, z);
          const strip = ss(0.032, 0.014, Math.abs(x)) * ss(-0.02, 0.05, y) * ss(0.27, 0.17, z);
          const back = ss(0.04, -0.06, z) * ss(-0.08, 0.02, y);
          mix(out, light, base, Math.max(top * (1 - eyeW), strip, back)); break;
        }
        case 'rosette': {
          const m = Math.sin(x * 70) * ss(0.04, 0.16, y) * ss(0.05, 0.18, z);
          mix(out, base, dark, ss(0.4, 0.8, m) * 0.9);
          const ch = Math.sin((y + Math.abs(x) * 0.6) * 60) * cheek;
          mix(out, out, dark, ss(0.5, 0.9, ch) * 0.8);
          mix(out, out, light, Math.max(muzzle * 0.9, chin, ss(0.05, 0.03, Math.hypot(Math.abs(x) - 0.075, y - 0.0)) * 0.7)); break;
        }
        case 'dutch': {
          const blaze = ss(0.05 + (0.1 - y) * 0.25, 0.02, Math.abs(x)) * ss(0.2, 0.05, y);
          mix(out, base, light, Math.max(blaze, muzzle * 1.2, chin)); break;
        }
        case 'ragdoll': {
          const mask = Math.max(ss(0.2, 0.1, Math.hypot(x, (y - 0.02) * 1.1, (z - 0.2) * 1.2)), ss(0.05, 0.13, y) * 0.75);
          const vee = ss(0.0, -0.035, y + Math.abs(x) * 1.5 - 0.035);       // 하얀 역V 무늬
          mix(out, base, dark, mask * (1 - vee));
          mix(out, out, light, Math.max(chin, vee * muzzle) * 0.8); break;
        }
        default: mix(out, base, light, muzzle * 0.35);
      }
    },
    leg(t, front, out) {
      switch (B.pattern) {
        case 'corgi': case 'tricolor': case 'tuxedo': mix(out, base, light, ss(0.45, 0.7, t)); break;
        case 'urajiro': mix(out, base, light, ss(0.55, 0.85, t)); break;
        case 'points': mix(out, base, dark, ss(0.1, 0.6, t)); break;
        case 'tabby': mix(out, base, dark, ss(0.6, 0.9, Math.sin(t * 26)) * 0.8); break;
        case 'fade': mix(out, base, light, 0.35 + t * 0.3); break;
        case 'husky': mix(out, base, light, ss(0.1, 0.4, t)); break;
        case 'rosette': mix(out, base, dark, ss(0.6, 0.9, Math.sin(t * 22)) * 0.6); mix(out, out, light, ss(0.85, 1, t) * 0.4); break;
        case 'ragdoll': mix(out, base, light, 0.7); break;
        case 'dutch': if (front) out.copy(light); else mix(out, base, light, ss(0.75, 0.9, t)); break;
        default: out.copy(base);
      }
    },
    tail(t, out) {
      switch (B.pattern) {
        case 'tricolor': mix(out, dark, light, ss(0.7, 0.85, t)); break;
        case 'points': mix(out, base, dark, ss(0.0, 0.3, t)); break;
        case 'tabby': mix(out, base, dark, ss(0.4, 0.8, Math.sin(t * 30)) * 0.85); mix(out, out, dark, ss(0.85, 0.95, t)); break;
        case 'urajiro': case 'fade': mix(out, base, light, 0.35); break;
        case 'husky': mix(out, base, light, ss(0.75, 0.9, t) + 0.15); break;
        case 'rosette': mix(out, base, dark, ss(0.5, 0.85, Math.sin(t * 28)) * 0.85); mix(out, out, dark, ss(0.85, 0.95, t)); break;
        case 'ragdoll': mix(out, base, dark, 0.8); break;
        case 'dutch': out.copy(light); break;
        default: out.copy(base);
      }
    },
    ear(out) {
      if (B.pattern === 'points' || B.pattern === 'ragdoll') out.copy(dark);
      else if (B.pattern === 'husky') out.copy(base);
      else if (B.pattern === 'tricolor') mix(out, base, dark, 0.5);
      else if (B.pattern === 'fade') mix(out, base, light, 0.15);
      else out.copy(base);
    },
  };
}

// ====================================================================================
// 메인: 동물 만들기
// ====================================================================================
export function createPet(breedKey = 'pomeranian', opts = {}) {
  const B = BREEDS[breedKey] || BREEDS.pomeranian;
  const bun = B.species === 'rabbit';
  const cat = B.species === 'cat' || bun;        // 얼굴·수염·코 모양은 고양이와 비슷해요
  const K = coat(B);
  const party = opts.quality === 'party';           // 댄스파티: 여럿이 함께 나오니 가볍게
  const Q = opts.quality === 'high' ? 1 : 0.6;     // 털 층 수
  const shellsMain = party ? 2 : Math.max(3, Math.round((B.fur > 0.07 ? 12 : B.fur > 0.04 ? 9 : 6) * Q));
  const HI = opts.quality === 'high';
  const RES = party ? 0.6 : HI ? 1.45 : 1;          // 메쉬 해상도 (선명하게: 메인 펫은 1.45배)
  const CS = HI ? [10, 24] : [6, 14];               // 다리 · 귀 캡슐 분할 수
  const density = B.density ?? (B.fur > 0.07 ? 88 : 128);
  curlMode = B.curly ? 1 : 0;

  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(inner);

  const L = 0.5 * B.bodyLen, W = B.bodyW, legLen = B.legLen;
  const bodyY = legLen + (bun ? 0.24 : 0.27);

  // ---------- 몸통 ----------
  const tb = cat
    ? [[0, 0.02, L * 0.55, 0.2 * W], [0, -0.01, L * 0.05, 0.2 * W], [0, 0.02, -L * 0.6, 0.21 * W], [0, 0.07, L * 0.4, 0.17 * W], [0, 0.07, -L * 0.45, 0.17 * W],
       [0, 0.17, L * 0.95, 0.13 * W], [0, 0.1, L * 0.8, 0.15 * W],
       [0.08 * W, -0.1, L * 0.55, 0.1], [-0.08 * W, -0.1, L * 0.55, 0.1], [0.09 * W, -0.06, -L * 0.6, 0.13], [-0.09 * W, -0.06, -L * 0.6, 0.13]]
    : [[0, 0.02, L * 0.55, 0.25 * W], [0, -0.02, L * 0.02, 0.23 * W], [0, 0.03, -L * 0.6, 0.23 * W], [0, 0.1, L * 0.42, 0.2 * W], [0, 0.09, -L * 0.5, 0.2 * W],
       [0, 0.2, L * 0.95, 0.15 * W], [0, 0.11, L * 0.82, 0.18 * W], [0, -0.07, L * 0.7, 0.16 * W],
       [0.1 * W, -0.12, L * 0.55, 0.12], [-0.1 * W, -0.12, L * 0.55, 0.12], [0.11 * W, -0.08, -L * 0.6, 0.15], [-0.11 * W, -0.08, -L * 0.6, 0.15]];
  if (bun) {   // 토끼: 앞은 작고 엉덩이는 동그랗고 큰 달걀형
    tb.length = 0;
    tb.push([0, 0.0, L * 0.5, 0.19 * W], [0, 0.02, 0, 0.24 * W], [0, 0.04, -L * 0.45, 0.29 * W], [0, 0.12, -L * 0.2, 0.22 * W],
      [0, 0.12, L * 0.82, 0.12 * W], [0.13 * W, -0.04, -L * 0.45, 0.17], [-0.13 * W, -0.04, -L * 0.45, 0.17]);
  }
  if (B.ruff) tb.push([0, 0.1, L * 0.78, 0.21 * W], [0, -0.02, L * 0.85, 0.17 * W]);
  const torsoGeo = paint(blob(tb, { cx: 0, cy: 0.05, cz: 0, half: L + 0.42 }, Math.round(44 * RES)), (p, c) => K.torso(p, c, L));
  const torso = furry(torsoGeo, B.fur, density, shellsMain, 0.9);
  const torsoG = new THREE.Group(); torsoG.position.y = bodyY; torsoG.add(torso);
  inner.add(torsoG);

  // ---------- 다리 ----------
  const legs = [];
  const capsule = (r, len, colorFn) => {
    const g = new THREE.CapsuleGeometry(r, len, CS[0], CS[1]);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { colorFn((len / 2 + r - p.getY(i)) / (len + 2 * r), c); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  const legTotal = bodyY - 0.04;
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
    const front = sz > 0;
    const hip = new THREE.Group();
    hip.position.set(sx * 0.12 * W, bodyY - (front ? 0.04 : 0.0), sz * L * (front ? 0.55 : 0.58));
    const upLen = legTotal * 0.5, loLen = legTotal * 0.5 - 0.05;
    let rU = front ? (cat ? 0.058 : 0.066) : (cat ? 0.085 : 0.095), rL = cat ? 0.04 : 0.045;
    if (bun) { rU = front ? 0.04 : 0.1; rL = front ? 0.032 : 0.045; if (!front) hip.position.x = sx * 0.15 * W; }
    const upper = furry(capsule(rU, upLen, (t, c) => K.leg(t * 0.5, front, c)), B.fur * 0.7 * (B.legFur ?? 1), density, Math.max(2, shellsMain - 3), 0.3);
    upper.position.y = -upLen / 2;
    const knee = new THREE.Group(); knee.position.y = -upLen;
    const lower = furry(capsule(rL, loLen, (t, c) => K.leg(0.5 + t * 0.5, front, c)), B.fur * 0.4 * (B.legFur ?? 1), density, 3, 0.2);
    lower.position.y = -loLen / 2;
    const pawG = new THREE.SphereGeometry(1, HI ? 28 : 16, HI ? 18 : 10);
    const pc = new THREE.Color(); K.leg(1, front, pc);
    paint(pawG, (p, c) => c.copy(pc));
    const paw = furry(pawG, B.fur * 0.3, density, 2, 0);
    paw.scale.set(rL * 1.15, rL * 0.72, rL * (bun && !front ? 3.2 : 1.45));   // 토끼 뒷발은 길쭉
    paw.position.set(0, -loLen - 0.015, rL * (bun && !front ? 1.6 : 0.5));
    knee.add(lower, paw);
    hip.add(upper, knee);
    inner.add(hip);
    legs.push({ hip, knee, front, side: sx, rU, upLen });
  });

  // ---------- 꼬리 ----------
  const tailCfg = {
    curl: { n: 6, r0: 0.07, r1: 0.05, seg: 0.07, fur: 1.6 }, plume: { n: 6, r0: 0.06, r1: 0.05, seg: 0.065, fur: 1.9 },
    stub: { n: 1, r0: 0.07, r1: 0.06, seg: 0.03, fur: 1 }, whip: { n: 6, r0: 0.04, r1: 0.022, seg: 0.07, fur: 0.6 },
    feather: { n: 7, r0: 0.055, r1: 0.03, seg: 0.075, fur: 1.6 }, cat: { n: 10, r0: 0.042, r1: 0.032, seg: 0.062, fur: 0.9 },
    fluffy: { n: 9, r0: 0.05, r1: 0.045, seg: 0.06, fur: 1.4 }, pom: { n: 2, r0: 0.035, r1: 0.03, seg: 0.07, fur: 0.5 },
    bun: { n: 1, r0: 0.03, r1: 0.03, seg: 0.01, fur: 0.5 },
  }[B.tail];
  const tailBase = new THREE.Group();
  tailBase.position.set(0, bodyY + (bun ? 0.06 : 0.07), -L * (bun ? 1.05 : 0.85));
  inner.add(tailBase);
  const tailSegs = [];
  let parent = tailBase;
  for (let i = 0; i < tailCfg.n; i++) {
    const t0 = i / tailCfg.n, r = lerp(tailCfg.r0, tailCfg.r1, t0);
    const g = new THREE.Group(); if (i > 0) g.position.y = tailCfg.seg;
    const m = furry(capsule(r, tailCfg.seg, (t, c) => K.tail(t0 + t / tailCfg.n, c)), B.fur * tailCfg.fur, density, Math.max(2, shellsMain - 2), 0.4);
    m.position.y = tailCfg.seg / 2;
    g.add(m); parent.add(g); parent = g; tailSegs.push(g);
  }
  if (B.tail === 'pom' || B.tail === 'bun') {   // 푸들 방울 꼬리 · 토끼 솜꼬리
    const pg = new THREE.SphereGeometry(bun ? 0.07 : 0.075, 16, 12); paint(pg, (p, c) => (bun ? c.copy(K.light) : K.tail(1, c)));
    const pom = furry(pg, B.fur * 0.9, density, shellsMain, 0.2); pom.position.y = tailCfg.seg + 0.05; parent.add(pom);
  }

  // ---------- 머리 ----------
  const hs = B.head * (bun ? 0.95 : cat ? 0.9 : 0.82);   // 실제 비율: 머리를 몸에 비해 작게
  const headPivot = new THREE.Group();
  headPivot.position.set(0, bodyY + (cat ? 0.2 : 0.24), L * 0.95);
  inner.add(headPivot);
  const head = new THREE.Group();
  head.position.set(0, cat ? 0.09 : 0.1, cat ? 0.08 : 0.12);
  headPivot.add(head);
  const mz = B.muzzle * (cat ? 1 : 1.25);
  const hb = bun
    ? [[0, 0.02, -0.02, 0.16], [0.07, -0.04, 0.05, 0.12], [-0.07, -0.04, 0.05, 0.12], [0, -0.03, 0.1, 0.09],
       [0.025, -0.06, 0.15, 0.045], [-0.025, -0.06, 0.15, 0.045], [0, -0.09, 0.08, 0.05]]
    : cat
    ? [[0, 0.01, 0, 0.17], [0.075, -0.035, 0.05, 0.11], [-0.075, -0.035, 0.05, 0.11], [0, -0.04, 0.12 + mz * 0.05, 0.075],
       [0.03, -0.055, 0.15 + mz * 0.05, 0.05], [-0.03, -0.055, 0.15 + mz * 0.05, 0.05], [0, -0.09, 0.11, 0.05]]
    : [[0, 0.02, 0, 0.19], [0.08, -0.04, 0.05, 0.12], [-0.08, -0.04, 0.05, 0.12], [0, -0.04, 0.12 + mz * 0.05, 0.1],
       [0, -0.05, 0.16 + mz * 0.11, 0.078], [0, -0.09, 0.13 + mz * 0.06, 0.06], [0, 0.07, 0.1, 0.12]];
  const headGeo = paint(blob(hb.map(([x, y, z, r]) => [x * hs, y * hs, z * hs, r * hs, cat ? 38 : 40]), { cx: 0, cy: 0, cz: 0.1 * hs, half: 0.36 * hs }, Math.round(40 * RES)),
    (p, c) => K.head(p, c, hs));
  const headMesh = furry(headGeo, B.fur * (B.headFur ?? 0.75), density, Math.max(3, shellsMain - 2), 0.3);
  head.add(headMesh);

  // 머리 표면 찾기 (눈·코·입을 표면에 정확히 붙이기 위해)
  const probe = new THREE.Mesh(headGeo, new THREE.MeshBasicMaterial());
  const ray = new THREE.Raycaster();
  const center = new THREE.Vector3(0, 0, 0.04 * hs);
  function surface(dir) {
    dir.normalize();
    ray.set(center.clone().addScaledVector(dir, 1), dir.clone().negate());
    const h = ray.intersectObject(probe, false)[0];
    return h ? h.point : center.clone().addScaledVector(dir, 0.2 * hs);
  }

  // 눈
  const eyeR = (bun ? 0.048 : cat ? 0.04 : 0.03) * hs;
  const catEye = cat && !bun;                         // 토끼 눈은 동그랗고 까만 눈
  const eyeTexDay = eyeTexture(B.eye, catEye, false), eyeTexRound = catEye ? eyeTexture(B.eye, true, true) : eyeTexDay;
  const eyeMat = new THREE.MeshPhysicalMaterial({ map: eyeTexDay, roughness: 0.2, clearcoat: cat ? 1 : 0.6, clearcoatRoughness: 0.08, envMapIntensity: cat ? 1.0 : 0.55 });
  const lidColor = new THREE.Color(); K.head(new THREE.Vector3(0.08 * hs, 0.06 * hs, 0.15 * hs), lidColor, hs);
  const lidMat = new THREE.MeshStandardMaterial({ color: lidColor.multiplyScalar(0.85), roughness: 0.9 });
  const eyes = [];
  [-1, 1].forEach((s) => {
    const g = new THREE.Group();
    const dir = bun ? new THREE.Vector3(s * 0.9, 0.3, 0.75).normalize() : new THREE.Vector3(s * (cat ? 0.46 : 0.4), cat ? 0.2 : 0.3, 1).normalize();
    const hit = surface(dir.clone());
    g.position.copy(hit).addScaledVector(dir, -eyeR * 0.72);
    g.scale.y = bun ? 1 : cat ? 0.9 : 0.8;   // 아몬드형 눈 (토끼는 동그란 눈)
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dir.x * 0.75, dir.y * 0.3, dir.z).normalize());
    const ball = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 24, 16), eyeMat);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
    const lidLow = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
    lidLow.rotation.x = Math.PI + 1.25;
    // 눈가 테두리 (실제 개·고양이의 짙은 아이라인)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 0.97, eyeR * 0.16, 8, 28), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.6 }));
    rim.position.z = eyeR * 0.42;
    g.add(ball, lid, lidLow, rim);
    head.add(g);
    eyes.push({ g, lid });
  });

  // 눈·코 주변 털 비우기
  headMesh.userData.furMats.forEach((m) => {
    m.userData.u.uHoleA.value.copy(eyes[0].g.position); m.userData.u.uHoleB.value.copy(eyes[1].g.position);
    m.userData.u.uHoleR.value = eyeR * 1.15;
  });

  // 코 · 입
  const noseMat = new THREE.MeshPhysicalMaterial({ color: B.nose ?? (cat ? 0xe8919a : 0x1a1311),
    roughness: cat ? 0.5 : 0.28, clearcoat: cat ? 0.2 : 0.8, clearcoatRoughness: 0.3 });
  const noseHit = surface(new THREE.Vector3(0, bun ? -0.15 : cat ? -0.25 : -0.12, 1));
  const noseZ = noseHit.z + (cat ? 0.002 : 0.008) * hs;
  const noseY = noseHit.y + (cat ? 0.006 : 0.006) * hs;
  let nose;
  if (cat) {
    nose = new THREE.Mesh(new THREE.ConeGeometry(0.022 * hs, 0.022 * hs, 3), noseMat);
    nose.rotation.set(Math.PI / 2 + 0.3, 0, Math.PI); nose.scale.set(1.3, 1, 0.5);
  } else {
    nose = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), noseMat);
    nose.scale.set(0.042 * hs, 0.03 * hs, 0.032 * hs);
    const nostrilMat = new THREE.MeshBasicMaterial({ color: 0x050303 });
    [-1, 1].forEach((s) => { const n = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), nostrilMat); n.position.set(s * 0.4, -0.2, 0.85); nose.add(n); });
  }
  nose.position.set(0, noseY, noseZ);
  head.add(nose);
  const mouthHit = surface(new THREE.Vector3(0, cat ? -0.7 : -0.55, 1));
  const mouthPos = mouthHit.clone().add(new THREE.Vector3(0, 0, -0.012 * hs));
  headMesh.userData.furMats.forEach((m) => {
    m.userData.u.uHoleC.value.set(0, (noseY + mouthPos.y) / 2, (noseZ + mouthPos.z) / 2 - 0.01 * hs);
    m.userData.u.uHoleRC.value = (bun ? 0.042 : cat ? 0.03 : 0.05) * hs;
  });

  // 웃는 입 (사진 속 강아지처럼 입을 벌리고 혀를 내밀어요)
  const mouth = new THREE.Group();
  mouth.position.copy(mouthPos);
  const mouthIn = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: 0x3a1517, roughness: 0.6 }));
  mouthIn.scale.set((cat ? 0.03 : 0.05) * hs, (cat ? 0.02 : 0.026) * hs, 0.022 * hs);
  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry((cat ? 0.014 : 0.024) * hs, (cat ? 0.02 : 0.05) * hs, 4, 12), new THREE.MeshPhysicalMaterial({ color: 0xee7088, roughness: 0.3, clearcoat: 0.7 }));
  tongue.scale.set(1.35, 1, 0.45); tongue.position.set(0, (cat ? -0.012 : -0.03) * hs, 0.014 * hs);
  mouth.add(mouthIn, tongue); mouth.visible = false;
  head.add(mouth);

  // 🐰 토끼 앞니: 하얗고 큼직한 두 개, 항상 살짝 보여요
  if (bun) {
    const toothMat = new THREE.MeshPhysicalMaterial({ color: 0xfffdf6, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 });
    const tg = new THREE.BoxGeometry(0.024 * hs, 0.046 * hs, 0.011 * hs, 2, 3, 1);
    { const pa = tg.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y < 0) pa.setX(i, pa.getX(i) * 0.9); pa.setZ(i, pa.getZ(i) + (y < 0 ? -0.002 * hs : 0)); } tg.computeVertexNormals(); }
    [-1, 1].forEach((sd) => {
      const th = new THREE.Mesh(tg, toothMat);
      th.position.set(sd * 0.0128 * hs, mouthPos.y - 0.01 * hs, mouthPos.z + 0.008 * hs); th.rotation.x = -0.12;
      head.add(th);
    });
    const gap = new THREE.Mesh(new THREE.BoxGeometry(0.0018 * hs, 0.044 * hs, 0.004 * hs), new THREE.MeshBasicMaterial({ color: 0xd8cfc0 }));
    gap.position.set(0, mouthPos.y - 0.01 * hs, mouthPos.z + 0.014 * hs); head.add(gap);
  }

  // 수염 (고양이)
  if (cat) {
    const pts = [];
    [-1, 1].forEach((s) => {
      for (let i = 0; i < 4; i++) {
        const y = (-0.045 - i * 0.008) * hs, z = (0.17 + mz * 0.05) * hs;
        pts.push(s * 0.035 * hs, y, z, s * 0.2 * hs, y + (0.02 - i * 0.02) * hs, z - 0.04 * hs);
      }
    });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    head.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })));
  }

  // 귀
  const ears = [];
  const earCol = new THREE.Color(); K.ear(earCol);
  const innerEarMat = new THREE.MeshStandardMaterial({ color: B.pattern === 'points' ? 0x6a4c40 : 0xe9a5a5, roughness: 0.7 });
  [-1, 1].forEach((s) => {
    const pivot = new THREE.Group();
    const es = B.earSize * hs;
    if (B.ear === 'bunny' || B.ear === 'lop') {          // 토끼 귀: 길쭉한 귀 (쫑긋 / 축 처진 롭이어)
      const lop = B.ear === 'lop', len = (lop ? 0.4 : 0.44) * es, r = (lop ? 0.068 : 0.064) * es;   // 토끼 귀를 크고 길게
      const g = new THREE.CapsuleGeometry(r, len, CS[0], CS[1]); g.translate(0, len / 2 + r, 0);
      paint(g, (p, c) => c.copy(earCol));
      const outer = furry(g, B.fur * 0.4, density, 2, 0); outer.scale.z = 0.35;
      const ig = new THREE.CapsuleGeometry(r * 0.62, len * 0.85, 4, 10); ig.translate(0, len / 2 + r, 0);
      const inn = new THREE.Mesh(ig, innerEarMat); inn.scale.z = 0.18; inn.position.z = r * 0.16;
      const earG = new THREE.Group(); earG.add(outer, inn);
      if (lop) { pivot.position.set(s * 0.15 * hs, 0.1 * hs, -0.04 * hs); earG.rotation.z = -s * 2.85; earG.rotation.x = 0.2; }   // 축 처진 귀가 얼굴 양옆으로
      else { pivot.position.set(s * 0.055 * hs, 0.13 * hs, -0.04 * hs); earG.rotation.z = -s * 0.12; earG.rotation.x = -0.25; }
      pivot.add(earG);
    } else if (B.ear === 'floppy') {
      pivot.position.set(s * 0.175 * hs, 0.09 * hs, -0.01 * hs);
      const g = new THREE.CapsuleGeometry(0.065 * es, 0.14 * es, CS[0], CS[1]);
      paint(g, (p, c) => c.copy(earCol).multiplyScalar(B.earTone ?? 0.92));
      const m = furry(g, B.fur * (B.curly ? 1.1 : 0.9), density, Math.max(2, shellsMain - (B.curly ? 0 : 3)), 0.8);
      m.scale.set(1, 1, 0.42); m.position.set(s * 0.045, -0.1 * es, 0.01); m.rotation.z = s * 0.2;
      pivot.add(m);
    } else {
      const catEar = B.ear === 'cat' || B.ear === 'fold';
      pivot.position.set(s * (catEar ? 0.1 : 0.1) * hs, (catEar ? 0.13 : 0.15) * hs, -0.01 * hs);
      const w = (catEar ? 0.065 : 0.06) * es, h = (catEar ? 0.13 : 0.15) * es;
      const g = new THREE.ConeGeometry(w, h, 18, 1); g.translate(0, h / 2, 0);
      paint(g, (p, c) => c.copy(earCol));
      const outer = furry(g, B.fur * 0.35, density, 2, 0);
      outer.scale.z = 0.42;
      const ig = new THREE.ConeGeometry(w * 0.68, h * 0.8, 14, 1); ig.translate(0, h * 0.4, 0);
      const inn = new THREE.Mesh(ig, innerEarMat); inn.scale.z = 0.22; inn.position.z = w * 0.22;
      const earG = new THREE.Group(); earG.add(outer, inn);
      if (B.tufts) {                                // 메인쿤 귀 끝 링크스 털
        const tf = new THREE.Mesh(new THREE.ConeGeometry(w * 0.22, h * 0.5, 6), new THREE.MeshStandardMaterial({ color: K.dark, roughness: 1 }));
        tf.position.y = h * 1.15; earG.add(tf);
      }
      earG.rotation.z = -s * (catEar ? 0.32 : 0.22);
      if (B.ear === 'fold') { earG.rotation.x = 1.35; earG.position.z = 0.02 * hs; earG.scale.setScalar(0.85); }
      pivot.add(earG);
    }
    head.add(pivot);
    ears.push(pivot);
  });
  if (B.topknot) {                                  // 푸들 정수리 곱슬 털뭉치
    const tg = new THREE.SphereGeometry(0.12 * hs, 20, 14); paint(tg, (p, c) => c.copy(K.base));
    const tk = furry(tg, B.fur, density, shellsMain, 0.1); tk.scale.set(1.1, 0.85, 1); tk.position.set(0, 0.12 * hs, -0.01 * hs); head.add(tk);
  }

  // ====================================================================================
  // 옷 · 소품
  // ====================================================================================
  const anchors = {
    hat: new THREE.Group(), face: new THREE.Group(), neck: new THREE.Group(),
  };
  anchors.hat.position.set(0, (cat ? 0.165 : 0.2) * hs, -0.01 * hs); head.add(anchors.hat);
  anchors.face.position.set(0, (cat ? 0.02 : 0.035) * hs, (cat ? 0.16 : 0.175) * hs); head.add(anchors.face);
  // 목 앞쪽(가슴 위) 표면 찾기 → 목걸이·나비넥타이가 털에 묻히지 않게
  const neckR = (cat ? 0.11 : 0.14) * W + B.fur * 0.5;
  let throat;
  {
    const probeT = new THREE.Mesh(torsoGeo, new THREE.MeshBasicMaterial());
    const r2 = new THREE.Raycaster(new THREE.Vector3(0, 0.13, 3), new THREE.Vector3(0, 0, -1));
    const h = r2.intersectObject(probeT, false)[0];
    throat = h ? h.point : new THREE.Vector3(0, 0.13, L);
  }
  anchors.neck.position.set(0, bodyY + throat.y - 0.05, throat.z + B.fur * 0.9 + 0.015 - neckR);
  anchors.neck.scale.setScalar(1.1);
  anchors.neck.rotation.x = -0.35;
  inner.add(anchors.neck);
  const throatHole = new THREE.Vector3(0, throat.y - 0.02, throat.z);

  // ---------- 목에 꼭 맞는 띠 (실사형 목걸이 · 목도리) ----------
  // 몸통 표면을 목 방향에 수직인 기울어진 평면으로 잘라 그 둘레를 따라 띠를 만들어요 → 털 위에 착 감겨요
  const NECK_TILT = 0.62;
  const neckN = new THREE.Vector3(0, Math.sin(NECK_TILT), Math.cos(NECK_TILT));   // 목 방향 (앞 · 위)
  const neckP0 = new THREE.Vector3(0, throat.y - 0.015, throat.z - 0.012);
  anchors.neck.updateMatrix();
  const toNeckLocal = anchors.neck.matrix.clone().invert();
  // 몸통 안쪽 중심에서 바깥으로 광선을 쏴서 표면을 찾고, 그 점들로 매끈한 띠(리본)를 만들어요
  const bandProbe = new THREE.Mesh(torsoGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const bandRay = new THREE.Raycaster();
  let ringCen = null;
  const ringE1 = new THREE.Vector3(1, 0, 0), ringE2 = new THREE.Vector3().crossVectors(neckN, ringE1).normalize();
  function ringCenter() {
    if (ringCen) return ringCen;
    const src = torsoGeo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(); let n = 0;
    for (let i = 0; i < src.count; i++) { v.fromBufferAttribute(src, i); if (Math.abs(v.clone().sub(neckP0).dot(neckN)) < 0.01 && v.z > throat.z - 0.55) { c.add(v); n++; } }
    return (ringCen = n ? c.multiplyScalar(1 / n) : neckP0.clone().addScaledVector(ringE2, 0.1));
  }
  function ringPoint(ang, off) {                 // ang: 0 = 앞 아래(목 밑), off: 목 방향으로 얼마나 위/아래
    const o = ringCenter().clone().addScaledVector(neckN, off);
    const dir = ringE1.clone().multiplyScalar(Math.sin(ang)).addScaledVector(ringE2, -Math.cos(ang)).normalize();
    bandRay.set(o, dir); bandRay.far = 2;
    const hits = bandRay.intersectObject(bandProbe, false);
    const h = hits[hits.length - 1] || hits[0];
    if (!h) return null;
    const n = h.face.normal.clone(); if (n.dot(dir) < 0) n.negate();
    return [h.point, n];
  }
  function neckBand(w, inflate, mat, colorFn) {
    const SEG = 56, ROWS = 5, pos = [], nor = [], col = [], uv = [], idx = [];
    const c = new THREE.Color();
    for (let r = 0; r < ROWS; r++) {
      const o2 = (r / (ROWS - 1)) * 2 - 1, off = o2 * w / 2;
      for (let i = 0; i <= SEG; i++) {
        const ang = (i / SEG) * Math.PI * 2, hit = ringPoint(ang, off) || ringPoint(ang, 0);
        const [p, n] = hit || [ringCenter().clone(), new THREE.Vector3(0, 0, 1)];
        const inf = inflate + 0.007 * Math.sqrt(Math.max(0, 1 - o2 * o2)) - (Math.abs(o2) > 0.99 ? 0.004 : 0);   // 가운데 도톰, 가장자리 둥글게
        pos.push(p.x + n.x * inf, p.y + n.y * inf + bodyY, p.z + n.z * inf); nor.push(n.x, n.y, n.z);
        c.set(0xffffff); colorFn && colorFn(p, c, o2);
        c.multiplyScalar(0.82 + 0.18 * (n.y * 0.5 + 0.5)); col.push(c.r, c.g, c.b);
        uv.push(i / SEG * 8, o2 * 0.5 + 0.5);
      }
    }
    for (let r = 0; r < ROWS - 1; r++) for (let i = 0; i < SEG; i++) {
      const a = r * (SEG + 1) + i, b = a + SEG + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    g.applyMatrix4(toNeckLocal);                       // 목 장식 기준 좌표로 (장식과 같이 움직여요)
    mat.vertexColors = true; mat.side = THREE.DoubleSide;
    return new THREE.Mesh(g, mat);
  }
  // 띠의 맨 앞(목 아래) 지점과 둘레 점들 — 방울 · 이름표 · 진주를 여기에 달아요
  const neckRing = {
    at(ang, inflate) {                               // 고리 위 점(각도 0 = 앞 아래) → 목 장식 좌표
      const h = ringPoint(ang, 0);
      if (!h) return new THREE.Vector3(0, 0, neckR);
      return h[0].clone().addScaledVector(h[1], inflate).add(new THREE.Vector3(0, bodyY, 0)).applyMatrix4(toNeckLocal);
    },
  };

  // 실사 옷감: 올 무늬 노멀맵 + 거칠기맵 + 벨벳 같은 sheen(가장자리 빛)
  const fabric = (color, rough = 0.85, extra = {}) => {
    const { kind = 'weave', rep = 6, ...rest } = extra;
    const m = fabricMaps(kind), col = new THREE.Color(color);
    const mat = new THREE.MeshPhysicalMaterial({ color: col, roughness: Math.min(1, rough + 0.05), sheen: 0.45, sheenRoughness: kind === 'weave' ? 0.6 : 0.9,
      sheenColor: col.clone().lerp(new THREE.Color(0xffffff), 0.2), ...rest });
    if (m.normal) {
      const n = m.normal.clone(), r = m.rough.clone(); n.repeat.set(rep, rep); r.repeat.set(rep, rep); n.needsUpdate = r.needsUpdate = true;
      mat.normalMap = n; mat.roughnessMap = r; mat.normalScale = new THREE.Vector2(kind === 'knit' ? 1.1 : 0.7, kind === 'knit' ? 1.1 : 0.7);
    }
    return mat;
  };
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 1, roughness: 0.25 });
  const heartShape = (sz) => {
    const h = new THREE.Shape();
    h.moveTo(0, -sz * 0.9);
    h.bezierCurveTo(-sz * 1.1, -sz * 0.1, -sz * 0.9, sz * 0.9, 0, sz * 0.35);
    h.bezierCurveTo(sz * 0.9, sz * 0.9, sz * 1.1, -sz * 0.1, 0, -sz * 0.9);
    return h;
  };

  /** 몸통 모양을 그대로 따라 만든 옷 */
  function garment(zMin, inflate, colorFn, mat, ridges = 0) {
    const src = torsoGeo.attributes.position, nrm = torsoGeo.attributes.normal;
    const out = [], on = [], oc = [], ouv = [];
    const c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let t = 0; t < src.count; t += 3) {
      let cz = 0, cy = 0;
      for (let k = 0; k < 3; k++) { cz += src.getZ(t + k); cy += src.getY(t + k); }
      cz /= 3; cy /= 3;
      let cx = 0; for (let k = 0; k < 3; k++) cx += src.getX(t + k); cx /= 3;
      if (cz < zMin || Math.hypot(cx - NECK_O.x, cy - NECK_O.y, cz - NECK_O.z) < NECK_R) continue;   // 등까지 빈틈없이, 목 구멍만 뚫어요
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(src, t + k); n.fromBufferAttribute(nrm, t + k);
        // 옷 주름: 배 · 옆구리에 부드럽게 접힌 골
        const fold = Math.sin(v.z * 26 + Math.sin(v.x * 9) * 1.6) * Math.max(0, -n.y * 0.6 + 0.4);
        const hem = v.z - zMin, collarD = v.distanceTo(NECK_O) - NECK_R;   // 밑단 · 목둘레까지 거리
        const taper = Math.min(1, 0.25 + Math.max(0, hem) / 0.03 * 0.75);   // 밑단은 몸에 착 붙게 (안쪽이 들여다보이지 않게)
        const inf = (inflate + ridges * Math.max(0, Math.sin(v.z * 38)) + fold * 0.004 + (hem < 0.03 || collarD < 0.025 ? 0.004 : 0)) * taper;
        out.push(v.x + n.x * inf, v.y + n.y * inf, v.z + n.z * inf); on.push(n.x, n.y, n.z);
        colorFn(v, c, zMin);
        // 빛 가림(아래 · 겨드랑이는 어둡게) + 주름 그늘 + 밑단 시보리 + 등 가운데 솔기
        let ao = 0.8 + 0.2 * (n.y * 0.5 + 0.5);
        ao *= 0.95 + 0.05 * fold;
        if (hem < 0.03) ao *= 0.86 + 0.08 * Math.sin(Math.atan2(v.x, v.y) * 90);
        if (collarD < 0.025) ao *= 0.84 + 0.08 * Math.sin(Math.atan2(v.x, v.z - NECK_O.z) * 60);   // 목둘레 시보리
        if (Math.abs(v.x) < 0.005 && v.y > 0.1) ao *= 0.8;
        c.multiplyScalar(ao); oc.push(c.r, c.g, c.b);
        ouv.push((Math.atan2(v.x, v.y) / Math.PI + 1) * 3.2, v.z * 6.4);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(on, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(oc, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(ouv, 2));
    mat.vertexColors = true; mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat);
    m.userData.zMin = zMin;
    return m;
  }
  const inflateBase = 0.018 + B.fur * 0.25;
  // 목 구멍: 머리가 붙는 자리 (몸통 좌표)
  const NECK_O = new THREE.Vector3(0, (cat ? 0.2 : 0.24) - 0.03, L * 0.95 + 0.02);
  const NECK_R = (cat ? 0.13 : 0.16) * W + B.fur * 0.3;
  // 소매: 앞다리 윗부분을 감싸는 짧은 통 (다리와 같이 움직여요)
  function sleeves(color, kind = 'weave', cuff = null) {
    return legs.filter((l) => l.front).map((l) => {
      const g = new THREE.Group();
      const r = l.rU + B.fur * 0.7 * (B.legFur ?? 1) + 0.012, len = l.upLen * 0.55;
      const mat = kind === 'gloss' ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.4, side: THREE.DoubleSide }) : fabric(color, 0.9, { kind, rep: 2 });
      mat.side = THREE.DoubleSide;
      const top = 0.02, len2 = Math.max(0.09, l.upLen * 0.85);   // 몸통 아래로 드러난 윗다리까지 덮어요
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r, len2, 28, 4, true), mat);
      tube.position.y = top - len2 / 2;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, 0.009, 8, 28), cuff ? fabric(cuff, 1, { kind: 'fleece' }) : mat);
      rim.rotation.x = Math.PI / 2; rim.position.y = top - len2;
      if (cuff) rim.scale.set(1, 1, 2.2);
      g.add(tube, rim); g.userData.leg = l;
      return g;
    });
  }

  function makeTop(kind, color) {
    const col = C(color), white = C(0xf7f5f0), g = new THREE.Group();
    let m;
    switch (kind) {
      case 'hoodie':
        m = garment(-L * 0.35, inflateBase, (v, c) => c.copy(col), fabric(0xffffff, 0.9));
        g.add(m);
        { const hood = new THREE.Mesh(new THREE.SphereGeometry(0.11 * W, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), fabric(col, 0.9));
          hood.position.set(0, 0.25, L * 0.62); hood.rotation.x = -1.9; hood.scale.set(1.3, 1, 0.7); g.add(hood); }
        break;
      case 'tee':
        { const mt = fabric(0xffffff, 0.9);                    // 줄무늬는 텍스처로 그려서 경계가 반듯하게
          const cv = document.createElement('canvas'); cv.width = 8; cv.height = 64; const g2 = cv.getContext('2d');
          g2.fillStyle = '#' + white.getHexString(); g2.fillRect(0, 0, 8, 64); g2.fillStyle = '#' + col.getHexString(); g2.fillRect(0, 0, 8, 32);
          const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.repeat.set(1, 1.2); mt.map = tx;
          m = garment(-L * 0.3, inflateBase, (v, c) => c.set(0xffffff), mt); }
        g.add(m); break;
      case 'sweater':
        m = garment(-L * 0.45, inflateBase + 0.006, (v, c) => {
          c.copy(col);
          const band = Math.abs(v.z - L * 0.15);                 // 가슴에 두 줄 흰 니트 라인 (부드러운 경계)
          const ln = Math.max(0, 1 - Math.abs(band - 0.035) / 0.012);
          c.lerp(white, ln * 0.9);
        }, fabric(0xffffff, 0.98, { kind: 'knit', rep: 2 }));
        g.add(m); break;
      case 'puffer':
        m = garment(-L * 0.3, inflateBase + 0.02, (v, c) => c.copy(col), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.4 }), 0.018);
        g.add(m); break;
      case 'santa':
        m = garment(-L * 0.5, inflateBase, (v, c, z0) => {
          c.copy(C(0xd42a2a));
          if (v.z < z0 + 0.06 || v.y < -0.2) c.copy(white);
          if (Math.abs(v.z + L * 0.05) < 0.025) c.copy(C(0x222222));
        }, fabric(0xffffff, 0.95));
        g.add(m); break;
      case 'cape': {                               // 등에 걸친 히어로 망토
        const r = 0.27 * W + B.fur * 0.8, len = L * 1.5;
        const pg = new THREE.PlaneGeometry(1, 1, 12, 10), p = pg.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i), v = p.getY(i) + 0.5;          // v: 0(목) → 1(꼬리 쪽)
          const ang = u * (2.7 + v * 0.6);
          p.setXYZ(i, Math.sin(ang) * r * (1 + v * 0.15), Math.cos(ang) * r * (1 + v * 0.15) - v * 0.08, L * 0.75 - v * len);
        }
        pg.computeVertexNormals();
        const cm = new THREE.Mesh(pg, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.5, sheen: 0.3, sheenColor: col, side: THREE.DoubleSide }));
        cm.position.y = 0.04;
        const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), gold); clasp.position.set(0, 0.05, L * 0.98);
        g.add(cm, clasp); g.userData.cape = cm; break;
      }
      case 'wings': {                              // 하얀 천사 날개 (살랑살랑 퍼덕여요)
        [-1, 1].forEach((sd) => {
          const wing = new THREE.Group();
          for (let i = 0; i < 4; i++) {
            const fg = new THREE.SphereGeometry(1, 16, 10); paint(fg, (p, c) => c.set(0xffffff));
            const f = furry(fg, 0.01, 140, 2, 0);
            f.scale.set(0.035, 0.07 + i * 0.03, 0.13 - i * 0.015);
            f.position.set(sd * (0.03 + i * 0.045), 0.05 + i * 0.035, -i * 0.02);
            f.rotation.z = -sd * (0.5 + i * 0.25);
            wing.add(f);
          }
          wing.position.set(sd * 0.1 * W, 0.2 + B.fur * 0.6, L * 0.25);
          wing.userData.side = sd;
          g.add(wing);
        });
        g.userData.wings = g.children.slice(); break;
      }
      case 'raincoat':
        m = garment(-L * 0.8, inflateBase + 0.01, (v, c) => c.copy(C(0xffcd1c)), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.18, clearcoat: 1 }));
        g.add(m); break;
      case 'dobok': {                              // 🥋 태권도 도복: 하얀 도복 + V넥 검은 깃 + 띠
        const belt = C(color || 0x222222), black = C(0x1b1b1b);
        m = garment(-L * 0.45, inflateBase + 0.004, (v, c) => {
          c.copy(white);
          const sm = (d, w, e) => Math.min(1, Math.max(0, (w - d) / e));                                    // 부드러운 경계
          if (v.y < 0.2 && v.z > L * 0.55) c.lerp(black, sm(Math.abs(Math.abs(v.x) - (0.2 - v.y) * 0.55), 0.02, 0.012) * 0.95);   // V자 깃
          c.lerp(belt, sm(Math.abs(v.z - (-L * 0.12)), 0.035, 0.01));                                       // 허리띠
        }, fabric(0xffffff, 0.95, { kind: 'weave', rep: 4 }));
        g.add(m);
        { const kn = new THREE.Mesh(new THREE.TorusKnotGeometry(0.022, 0.009, 40, 8), fabric(belt, 0.9)); kn.position.set(0.12 * W, -0.12, -L * 0.12); g.add(kn);   // 띠 매듭
          [-1, 1].forEach((sd) => { const tl = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.008), fabric(belt, 0.9)); tl.position.set(0.12 * W + sd * 0.015, -0.18, -L * 0.12); tl.rotation.z = sd * 0.18; g.add(tl); }); }
        break;
      }
    }
    g.userData.zMin = m ? m.userData.zMin : 99;
    const SLV = { hoodie: [col], tee: [col], sweater: [col, 'knit'], puffer: [col, 'gloss'], santa: [C(0xd42a2a), 'weave', 0xffffff], dobok: [white] };
    if (SLV[kind]) g.userData.sleeves = sleeves(...SLV[kind]);
    return g;
  }

  function makeHat(kind, color) {
    const g = new THREE.Group(), col = C(color);
    switch (kind) {
      case 'beret': {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.12 * hs, 24, 12), fabric(col, 0.95));
        m.scale.set(1.25, 0.38, 1.2); m.rotation.z = 0.25; m.position.set(0.02, 0.01, 0);
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.025), fabric(col)); st.position.set(0.035, 0.05, 0);
        g.add(m, st); break;
      }
      case 'crown': {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * hs, 0.07 * hs, 0.045 * hs, 24, 1, true), gold);
        band.material.side = THREE.DoubleSide; band.position.y = 0.02 * hs; g.add(band);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.016 * hs, 0.045 * hs, 6), gold);
          sp.position.set(Math.sin(a) * 0.072 * hs, 0.06 * hs, Math.cos(a) * 0.072 * hs); g.add(sp);
          const gem = new THREE.Mesh(new THREE.SphereGeometry(0.01 * hs, 10, 8), new THREE.MeshPhysicalMaterial({ color: i % 2 ? 0xe23b5a : 0x3b7be2, roughness: 0.05, transmission: 0.3, clearcoat: 1 }));
          gem.position.set(Math.sin(a) * 0.076 * hs, 0.02 * hs, Math.cos(a) * 0.076 * hs); g.add(gem);
        }
        g.rotation.z = 0.12; break;
      }
      case 'party': {
        const cg = new THREE.ConeGeometry(0.06 * hs, 0.17 * hs, 24, 8); cg.translate(0, 0.085 * hs, 0);
        paint(cg, (p, c) => c.copy(Math.sin((p.y * 90 + Math.atan2(p.x, p.z) * 2)) > 0 ? col : C(0xffffff)));
        const cone = new THREE.Mesh(cg, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.5 }));
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.022 * hs, 12, 8), fabric(0xffe066, 1, { kind: 'fleece' })); pom.position.y = 0.175 * hs;
        g.add(cone, pom); g.rotation.z = 0.25; break;
      }
      case 'straw': {
        const straw = new THREE.MeshStandardMaterial({ color: 0xe8c77e, roughness: 1 });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * hs, 0.2 * hs, 0.008 * hs, 32), straw);
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * hs, 0.085 * hs, 0.07 * hs, 24), straw); crown.position.y = 0.035 * hs;
        const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.086 * hs, 0.087 * hs, 0.02 * hs, 24, 1, true), fabric(col)); ribbon.position.y = 0.012 * hs;
        g.add(brim, crown, ribbon); g.position.y = -0.01 * hs; g.rotation.x = -0.12; break;
      }
      case 'beanie': {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.13 * hs, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), fabric(col, 1, { kind: 'knit', rep: 5 }));
        m.scale.set(1, 0.85, 1);
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.128 * hs, 0.022 * hs, 16, 48), fabric(col.clone().multiplyScalar(0.8), 1, { kind: 'knit', rep: 8 })); cuff.rotation.x = Math.PI / 2;
        const pg = new THREE.SphereGeometry(0.035 * hs, 14, 10); paint(pg, (p, c) => c.set(0xffffff));
        const pom = furry(pg, 0.02, 120, 4, 0); pom.position.y = 0.12 * hs;
        g.add(m, cuff, pom); g.position.y = -0.04 * hs; break;
      }
      case 'santa': {
        const red = fabric(0xd42a2a, 0.95);
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.11 * hs, 0.14 * hs, 24), red); c1.position.y = 0.06 * hs;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.05 * hs, 0.1 * hs, 16), red); c2.position.set(0.05 * hs, 0.14 * hs, 0); c2.rotation.z = -1.0;
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.11 * hs, 0.025 * hs, 10, 32), fabric(0xffffff, 1)); cuff.rotation.x = Math.PI / 2;
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.03 * hs, 12, 8), fabric(0xffffff, 1)); pom.position.set(0.1 * hs, 0.12 * hs, 0);
        g.add(c1, c2, cuff, pom); g.position.y = -0.02 * hs; break;
      }
      case 'headband': {                            // 운동할 때 쓰는 머리띠 (땀받이)
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.15 * hs + B.fur * 0.5, 0.022 * hs, 10, 40), fabric(col, 1));
        band.rotation.x = Math.PI / 2 - 0.25; band.position.set(0, -0.04 * hs, 0.01 * hs);
        const logo = new THREE.Mesh(new THREE.SphereGeometry(0.018 * hs, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
        logo.position.set(0, -0.02 * hs, 0.155 * hs + B.fur * 0.5); logo.scale.z = 0.4;
        g.add(band, logo); break;
      }
      case 'flowers': {                             // 꽃 화관
        const cols = [0xff8fb3, 0xffd166, 0xffffff, 0xc8a2ff, 0xff9f6b];
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2, fl = new THREE.Group();
          const pm = new THREE.MeshPhysicalMaterial({ color: cols[i % cols.length], roughness: 0.6, sheen: 1 });
          for (let k = 0; k < 5; k++) {
            const pe = new THREE.Mesh(new THREE.SphereGeometry(0.018 * hs, 8, 6), pm); const b = (k / 5) * Math.PI * 2;
            pe.position.set(Math.cos(b) * 0.018 * hs, Math.sin(b) * 0.018 * hs, 0); pe.scale.z = 0.4; fl.add(pe);
          }
          fl.add(new THREE.Mesh(new THREE.SphereGeometry(0.01 * hs, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffc83d })));
          fl.position.set(Math.sin(a) * 0.14 * hs, 0.0, Math.cos(a) * 0.14 * hs); fl.lookAt(Math.sin(a) * 2, 0.6, Math.cos(a) * 2);
          g.add(fl);
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.014 * hs, 8, 6), new THREE.MeshStandardMaterial({ color: 0x5aa05a })); leaf.scale.set(1.6, 0.5, 0.8);
          leaf.position.set(Math.sin(a + 0.35) * 0.145 * hs, -0.005, Math.cos(a + 0.35) * 0.145 * hs); g.add(leaf);
        }
        g.position.y = 0.01 * hs + B.fur * 0.4; g.rotation.x = -0.15; break;
      }
      case 'headphones': {                          // 음악 들을 때 딱!
        const pm = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3, clearcoat: 0.8 });
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.17 * hs, 0.014 * hs, 10, 40, Math.PI), pm); band.position.y = -0.06 * hs;
        g.add(band);
        [-1, 1].forEach((sd) => {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * hs, 0.05 * hs, 0.035 * hs, 24), pm);
          cup.rotation.z = Math.PI / 2; cup.position.set(sd * 0.17 * hs, -0.07 * hs, 0);
          const pad = new THREE.Mesh(new THREE.TorusGeometry(0.038 * hs, 0.012 * hs, 8, 20), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 }));
          pad.rotation.y = Math.PI / 2; pad.position.set(sd * 0.15 * hs, -0.07 * hs, 0);
          g.add(cup, pad);
        });
        break;
      }
      case 'cap': {                                 // 야구모자
        const m = fabric(col, 0.85);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.15 * hs, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); crown.scale.set(1, 0.72, 1.05);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * hs, 0.13 * hs, 0.01 * hs, 24, 1, false, -Math.PI / 2, Math.PI), m);
        brim.position.set(0, 0.0, 0.1 * hs); brim.scale.set(1, 1, 1.1);
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.014 * hs, 8, 6), m); btn.position.y = 0.108 * hs;
        g.add(crown, brim, btn); g.position.y = -0.02 * hs + B.fur * 0.3; g.rotation.x = -0.1; break;
      }
      case 'ribbon': case 'bow': {
        const m = fabric(col, 0.5, { sheen: 1 });
        const a = new THREE.Mesh(new THREE.SphereGeometry(0.035 * hs, 14, 10), m); a.scale.set(1.2, 0.75, 0.45); a.position.x = -0.035 * hs; a.rotation.z = 0.3;
        const b = a.clone(); b.position.x = 0.035 * hs; b.rotation.z = -0.3;
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.016 * hs, 10, 8), m);
        g.add(a, b, k); g.position.set(0.07 * hs, -0.01, 0.02); g.rotation.z = -0.3; break;
      }
      case 'nightcap': {
        const blue = fabric(0x5568d8, 0.95);
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.1 * hs, 0.2 * hs, 20), blue); c1.position.y = 0.08 * hs; c1.rotation.z = 0.6;
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.025 * hs, 12, 8), fabric(0xffffff, 1)); pom.position.set(-0.1 * hs, 0.15 * hs, 0);
        g.add(c1, pom); break;
      }
      case 'hood': {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.17 * hs, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshPhysicalMaterial({ color: 0xffcd1c, roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide }));
        m.rotation.x = -0.55; m.position.set(0, -0.11 * hs, -0.03 * hs); m.scale.set(1.05, 1, 1.05);
        g.add(m); break;
      }
    }
    return g;
  }

  function makeNeck(kind, color) {
    const g = new THREE.Group(), col = C(color);
    const onFur = B.fur * 0.8 + 0.01;                 // 털 위에 살짝 파묻힌 높이
    const front = (lift = 0) => neckRing.at(0, onFur + lift);
    switch (kind) {
      case 'collar': {                                 // 가죽 목걸이: 띠 + 가장자리 박음질 + 금색 방울
        const leather = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.35, sheen: 0.3, sheenColor: col });
        const lm = fabricMaps('weave'); if (lm.normal) { leather.normalMap = lm.normal.clone(); leather.normalMap.repeat.set(10, 2); leather.normalMap.needsUpdate = true; leather.normalScale.set(0.25, 0.25); }
        g.add(neckBand(0.032, onFur, leather, (v, c, o) => { if (Math.abs(Math.abs(o) - 0.72) < 0.08) c.setScalar(1.35); }));   // 박음질 선
        const f = front(0.01);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 20), gold); ring.position.copy(f).add(new THREE.Vector3(0, -0.012, 0.004));
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), gold); bell.position.copy(f).add(new THREE.Vector3(0, -0.042, 0.012));
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.004, 0.01), new THREE.MeshStandardMaterial({ color: 0x5a4210, metalness: 0.8, roughness: 0.4 }));
        slit.position.copy(bell.position).add(new THREE.Vector3(0, -0.006, 0.026));
        g.add(ring, bell, slit); break;
      }
      case 'bowtie': {
        const m = fabric(col, 0.55);
        g.add(neckBand(0.016, onFur, fabric(col, 0.6)));
        const a = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.06, 4), m); a.rotation.z = Math.PI / 2; a.position.x = 0.032; a.scale.z = 0.5;
        const b = a.clone(); b.rotation.z = -Math.PI / 2; b.position.x = -0.032;
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), m);
        const bw = new THREE.Group(); bw.add(a, b, k); bw.position.copy(front(0.012)); bw.scale.setScalar(1.3);
        g.add(bw); break;
      }
      case 'bandana': {
        const m = fabric(col, 0.9);
        g.add(neckBand(0.03, onFur, fabric(col, 0.9), (v, c) => { if (Math.sin(v.x * 140) * Math.sin(v.z * 140) > 0.6) c.setScalar(1.6); }));
        const tri = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.13, 3), m); tri.scale.z = 0.25;
        tri.position.copy(front(0.004)).add(new THREE.Vector3(0, -0.06, 0)); tri.rotation.x = Math.PI + 0.35;
        g.add(tri); break;
      }
      case 'pearl': {
        const pm = new THREE.MeshPhysicalMaterial({ color: 0xfaf6ef, roughness: 0.12, clearcoat: 1, sheen: 1, sheenColor: 0xffe9f2, iridescence: 0.4 });
        for (let i = 0; i < 30; i++) {
          const a = (i / 30) * Math.PI * 2, p = new THREE.Mesh(new THREE.SphereGeometry(0.013, 14, 10), pm);
          p.position.copy(neckRing.at(a, onFur + 0.008)); g.add(p);
        }
        break;
      }
      case 'nametag': {
        const strap = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.55, clearcoat: 0.4, sheen: 0.4, sheenColor: col });
        g.add(neckBand(0.024, onFur, strap));
        const tag = new THREE.Mesh(new THREE.ExtrudeGeometry(heartShape(0.032), { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2 }), gold);
        tag.position.copy(front(0.012)).add(new THREE.Vector3(0, -0.04, 0));
        g.add(tag); break;
      }
      case 'scarf': {                                   // 니트 목도리: 두툼하게 감고 앞에 한 자락 늘어뜨려요
        const m = fabric(col, 1, { kind: 'knit', rep: 3 });
        g.add(neckBand(0.085, onFur + 0.012, fabric(col, 1, { kind: 'knit', rep: 1.2 }), (v, c, o) => { c.setScalar(0.9 + 0.1 * Math.cos(o * 3.1)); }));
        const f = front(0.03);
        const tailG = new THREE.Group();
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.2, 0.022, 4, 8, 2), m);
        const pa = tail.geometry.attributes.position;            // 아래로 갈수록 살짝 휘고 물결
        for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setZ(i, pa.getZ(i) + (0.1 - y) * (0.1 - y) * 0.9 + Math.sin(pa.getX(i) * 60) * 0.002); }
        tail.geometry.computeVertexNormals(); tail.position.y = -0.1;
        const fr = new THREE.Group();                               // 술 장식
        for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.03, 5), m); q.position.set(-0.03 + i * 0.012, -0.215, 0.11 * 0.1 + 0.012); fr.add(q); }
        tailG.add(tail, fr); tailG.position.copy(f).add(new THREE.Vector3(0.045, -0.01, 0)); tailG.rotation.z = 0.12;
        g.add(tailG); break;
      }
    }
    return g;
  }

  function makeFace(kind) {
    const g = new THREE.Group();
    const ex = (cat ? 0.072 : 0.075) * hs;
    if (kind === 'glasses') {
      [-1, 1].forEach((s) => { const r = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 1.45, 0.005, 8, 24), gold); r.position.set(s * ex, 0, 0.012); r.rotation.y = s * 0.3; g.add(r); });
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, ex * 0.6), gold); br.rotation.z = Math.PI / 2; br.position.set(0, 0.01, 0.025); g.add(br);
    } else if (kind === 'goggles') {                  // 수영 수경
      const fm = new THREE.MeshPhysicalMaterial({ color: 0x1e88e5, roughness: 0.3, clearcoat: 1 });
      const lens = new THREE.MeshPhysicalMaterial({ color: 0x90caf9, roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1 });
      [-1, 1].forEach((sd) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 1.35, eyeR * 0.3, 8, 24), fm); rim.position.set(sd * ex, 0, 0.02); rim.rotation.y = sd * 0.3;
        const l = new THREE.Mesh(new THREE.CircleGeometry(eyeR * 1.35, 20), lens); l.position.set(sd * ex, 0, 0.026); l.rotation.y = sd * 0.3;
        g.add(rim, l);
      });
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.16 * hs + B.fur * 0.4, 0.008 * hs, 6, 40), fm); strap.rotation.x = Math.PI / 2; strap.position.z = -0.1 * hs;
      g.add(strap);
    } else if (kind === 'hearts') {
      const fm = new THREE.MeshPhysicalMaterial({ color: 0xff4f7b, roughness: 0.3, clearcoat: 1 });
      const lens = new THREE.MeshPhysicalMaterial({ color: 0xff8fab, roughness: 0.1, transparent: true, opacity: 0.45 });
      [-1, 1].forEach((sd) => {
        const hgeo = new THREE.ShapeGeometry(heartShape(eyeR * 1.6));
        const l = new THREE.Mesh(hgeo, lens); l.position.set(sd * ex, 0, 0.024); l.rotation.y = sd * 0.3;
        const outline = heartShape(eyeR * 1.85); outline.holes.push(heartShape(eyeR * 1.5));
        const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.005, bevelEnabled: false }), fm);
        fr.position.set(sd * ex, 0, 0.02); fr.rotation.y = sd * 0.3;
        g.add(fr, l);
      });
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, ex * 0.7), fm); br.rotation.z = Math.PI / 2; br.position.set(0, eyeR * 0.6, 0.026); g.add(br);
    } else if (kind === 'shades') {
      const lens = new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: 0.05, metalness: 0.3, clearcoat: 1 });
      [-1, 1].forEach((s) => { const l = new THREE.Mesh(new THREE.CircleGeometry(eyeR * 1.5, 24), lens); l.position.set(s * ex, 0, 0.022); l.rotation.y = s * 0.3; l.scale.y = 0.85; g.add(l); });
      const br = new THREE.Mesh(new THREE.BoxGeometry(ex * 2.4, 0.008, 0.008), new THREE.MeshStandardMaterial({ color: 0x111111 })); br.position.set(0, eyeR * 1.1, 0.02); g.add(br);
    }
    return g;
  }

  // 날씨 자동 소품 (미리 만들어 둠)
  const auto = {
    raincoat: makeTop('raincoat'), hood: makeHat('hood'), scarf: makeNeck('scarf', '#d93b3b'),
    shades: makeFace('shades'), nightcap: makeHat('nightcap'), beanie: makeHat('beanie', '#e8505b'),
  };
  torsoG.add(auto.raincoat); anchors.hat.add(auto.hood, auto.nightcap, auto.beanie); anchors.neck.add(auto.scarf); anchors.face.add(auto.shades);
  Object.values(auto).forEach((o) => (o.visible = false));
  if (B.bow) { const bow = makeHat('ribbon', '#' + C(B.bow).getHexString()); bow.position.set(0.075 * hs, 0.14 * hs, 0); head.add(bow); }

  let user = { hat: null, top: null, neck: null, face: null };
  let outfit = { ...DEFAULT_OUTFIT };
  function setOutfit(o = {}) {
    outfit = { ...DEFAULT_OUTFIT, ...o };
    for (const k of Object.keys(user)) if (user[k]) { user[k].parent && user[k].parent.remove(user[k]); (user[k].userData.sleeves || []).forEach((sl) => sl.parent && sl.parent.remove(sl)); }
    user = {
      hat: outfit.hat !== 'none' ? makeHat(outfit.hat, outfit.hatColor) : null,
      top: outfit.top !== 'none' ? makeTop(outfit.top, outfit.topColor) : null,
      neck: outfit.neck !== 'none' ? makeNeck(outfit.neck, outfit.neckColor) : null,
      face: outfit.face !== 'none' ? makeFace(outfit.face) : null,
    };
    if (user.hat) anchors.hat.add(user.hat);
    if (user.top) { torsoG.add(user.top); (user.top.userData.sleeves || []).forEach((sl) => sl.userData.leg.hip.add(sl)); }
    if (user.neck) anchors.neck.add(user.neck);
    if (user.face) anchors.face.add(user.face);
  }

  // 밥그릇 · 공 · 우산
  const bowl = new THREE.Group();
  const bowlMat = new THREE.MeshPhysicalMaterial({ color: cat ? 0xf1a7b8 : 0x6fb3e8, roughness: 0.25, clearcoat: 1 });
  const bowlG = new THREE.LatheGeometry([new THREE.Vector2(0.0, 0), new THREE.Vector2(0.13, 0), new THREE.Vector2(0.16, 0.07), new THREE.Vector2(0.15, 0.075), new THREE.Vector2(0.12, 0.02), new THREE.Vector2(0, 0.02)], 32);
  const food = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: cat ? 0xb7764b : 0x8a4e24, roughness: 0.9 }));
  food.scale.y = 0.3; food.position.y = 0.03;
  bowl.add(new THREE.Mesh(bowlG, bowlMat), food);
  bowl.position.set(0, 0, L + 0.32); bowl.visible = false; root.add(bowl);

  const ballMat = cat ? new THREE.MeshStandardMaterial({ color: 0xd94a5a, roughness: 1 }) : new THREE.MeshStandardMaterial({ color: 0xcde83a, roughness: 0.9 });
  const mouthBall = new THREE.Mesh(new THREE.SphereGeometry(0.06 * hs, 16, 12), ballMat);
  mouthBall.position.set(0, noseY - 0.06 * hs, noseZ - 0.03 * hs); mouthBall.visible = false; head.add(mouthBall);

  const umbrella = new THREE.Group();
  { const can = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.32, 8), new THREE.MeshPhysicalMaterial({ color: 0x4a90d9, roughness: 0.4, clearcoat: 0.6 }));
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x5a3b22 }));
    h.position.y = -0.17; h.rotation.z = Math.PI;
    umbrella.add(can, h); umbrella.rotation.z = Math.PI / 2 + 0.2; umbrella.position.set(0, noseY - 0.055 * hs, noseZ - 0.05 * hs); umbrella.visible = false; head.add(umbrella); }

  // ====================================================================================
  // 포즈 & 애니메이션
  // ====================================================================================
  const P = {}; // 현재 포즈 (부드럽게 보간)
  const keys = ['y', 'pitch', 'roll', 'z', 'hp', 'hy', 'hr', 'fs', 'fk', 'bs', 'bk', 'swing', 'tailUp', 'tailCurl', 'tailAmp', 'tailSpd', 'earBack', 'lid', 'mouth', 'pawUp', 'breath'];
  keys.forEach((k) => (P[k] = 0));
  P.lid = 0;
  let t = 0, phase = 0, blinkT = 4, blink = 0, earTwitch = 0, earTwitchT = 3;

  const restTail = {
    curl: [-0.35, 0.55], plume: [-0.3, 0.6], pom: [-0.55, 0.1], bun: [-1.0, 0], stub: [-0.9, 0], whip: [-0.5, 0.06], feather: [-2.1, 0.12], cat: [-2.35, 0.14], fluffy: [-2.2, 0.12],
  }[B.tail];

  function target(anim, o) {
    const p = { y: 0, pitch: 0, roll: 0, z: 0, hp: 0, hy: 0, hr: 0, fs: 0, fk: 0, bs: -0.3, bk: 0.55, swing: 0,
      tailUp: restTail[0], tailCurl: restTail[1], tailAmp: cat ? 0.12 : 0.35, tailSpd: cat ? 1.5 : 6, earBack: 0, lid: 0, mouth: 0, pawUp: 0, breath: 1 };
    const sit = () => { p.pitch = -0.5; p.y = -legLen * 0.55 - 0.05; p.z = -0.08; p.fs = 0.5; p.fk = 0; p.bs = -1.45; p.bk = 2.5; p.hp = 0.38; };
    const lie = () => { p.y = -(legLen + 0.2); p.fs = -1.45; p.fk = 0.1; p.bs = -1.5; p.bk = 2.7; p.hp = 0.05; };
    const beat = Math.sin((o.beatPhase || 0) * Math.PI * 2);
    switch (anim) {
      case 'walk': p.swing = 0.55; p.tailAmp = cat ? 0.15 : 0.45; p.tailSpd = cat ? 2 : 8; if (cat) p.tailUp = -0.6; break;
      case 'run': p.swing = 1; p.pitch = 0.05; p.earBack = 0.6; p.tailAmp = cat ? 0.2 : 0.5; p.tailSpd = 12; p.mouth = cat ? 0 : 0.5; if (cat) p.tailUp = -1.4; break;
      case 'sit': sit(); if (cat) { p.tailUp = -2.6; } break;
      case 'happy': sit(); p.hr = Math.sin(t * 4) * 0.12; p.tailAmp = cat ? 0.1 : 0.9; p.tailSpd = cat ? 3 : 20; p.lid = cat ? 0.55 : 0.5; p.mouth = cat ? 0 : 0.7;
        if (cat) { p.tailUp = -0.15; p.tailCurl = 0.35; } break;
      case 'pet': if (cat) { lie(); p.hp = -0.2; p.hr = 0.25 + Math.sin(t * 1.6) * 0.1; p.lid = 0.9; p.tailAmp = 0.05; p.earBack = 0.35; }
        else { sit(); p.hp = 0.1; p.hr = Math.sin(t * 2.2) * 0.22; p.lid = 0.85; p.earBack = 0.8; p.tailAmp = 1; p.tailSpd = 22; p.mouth = 0.4; } break;
      case 'sleep': lie(); p.hp = 0.5; p.hy = cat ? 1.0 : 0.5; p.hr = cat ? 0.4 : 0.2; p.lid = 1; p.tailAmp = 0.03; p.tailSpd = 0.6; p.breath = 1.6; p.earBack = 0.3;
        if (cat) { p.tailUp = -2.9; p.tailCurl = 0.3; } break;
      case 'lie': lie(); p.hy = Math.sin(t * 0.4) * 0.2; p.tailAmp = cat ? 0.08 : 0.2; p.tailSpd = 2; break;
      case 'loaf': lie(); p.fs = 0.4; p.fk = -2.6; p.y = -(legLen + 0.17); p.lid = 0.45; p.tailUp = -2.9; break;
      case 'eat': p.pitch = 0.12; p.hp = 0.75 + Math.abs(Math.sin(t * (cat ? 5 : 9))) * 0.12; p.fs = -0.25; p.bs = -0.35; p.tailAmp = cat ? 0.08 : 0.7; p.tailSpd = cat ? 2 : 14; p.mouth = 0.2; break;
      case 'bark': sit(); p.hp = -0.2; p.mouth = Math.max(0, Math.sin(t * (cat ? 6 : 16))) * 0.9 + 0.1; p.tailAmp = cat ? 0.15 : 0.6; p.tailSpd = 14; break;
      case 'held': p.fs = 0.15 + Math.sin(t * 6) * 0.25; p.bs = 0.1 + Math.sin(t * 6 + 1) * 0.25; p.fk = 0; p.bk = 0.2; p.hp = -0.05; p.earBack = 0.4; p.tailUp = cat ? -2.9 : -1.2; p.tailAmp = 0.4; p.tailSpd = 8; break;
      case 'dance':
        if (cat) { sit(); p.hr = beat * 0.25; p.hp = 0.3 + Math.abs(beat) * 0.15; p.tailUp = -0.4; p.tailAmp = 0.5; p.tailSpd = 6; p.lid = 0.4; p.y += Math.abs(beat) * 0.03; }
        else { sit(); p.pitch = -0.85; p.y = -legLen * 0.4; p.fs = -0.9 - Math.max(0, beat) * 0.4; p.fk = 1.2; p.pawUp = beat; p.roll = beat * 0.15; p.hr = -beat * 0.25; p.y += Math.abs(beat) * 0.06;
          p.mouth = 0.6; p.lid = 0.5; p.tailAmp = 0.9; p.tailSpd = 18; }
        break;
      case 'groom': sit(); p.pawUp = 2; p.hp = 0.55 + Math.sin(t * 7) * 0.08; p.hy = 0.25; p.lid = 0.6; p.mouth = 0.25; p.tailUp = -2.7; break;
      case 'knead': lie(); p.y = -(legLen + 0.12); p.fs = -0.9 + Math.sin(t * 5) * 0.3; p.pawUp = 3; p.lid = 0.7; p.tailUp = -0.4; p.tailAmp = 0.05; break;
      case 'shiver': sit(); p.roll = Math.sin(t * 60) * 0.03; p.hp = 0.5; p.earBack = 0.7; p.tailAmp = 0.02; if (cat) p.tailUp = -2.9; break;
      case 'shake': p.roll = Math.sin(t * 38) * 0.35; p.hr = Math.sin(t * 38 + 0.5) * 0.5; p.earBack = 0.3; break;
      case 'stretch': p.pitch = 0.35; p.y = -0.08; p.fs = -1.2; p.fk = 0; p.bs = -0.15; p.bk = 0.4; p.hp = -0.2; p.lid = 0.8; p.mouth = 0.5; p.tailUp = -0.4; break;
      case 'sniff': p.pitch = 0.12; p.hp = 0.6; p.hy = Math.sin(t * 2.5) * 0.45; p.tailAmp = cat ? 0.1 : 0.5; p.tailSpd = 9; break;
      case 'swim':      // 개헤엄: 몸은 수평, 머리는 물 위로, 다리는 빠르게 젓기
        p.swing = 0.85; p.pitch = -0.12; p.hp = -0.3; p.earBack = 0.45; p.tailAmp = 0.5; p.tailSpd = 9; p.mouth = cat ? 0 : 0.4; if (cat) p.tailUp = -1.4; break;
      case 'jump':      // 허들 넘기: 앞다리 접고 뒷다리 뻗기
        p.fs = -1.25; p.fk = 1.4; p.bs = 0.7; p.bk = 0.1; p.pitch = -0.15; p.earBack = 0.8; p.tailUp = cat ? -1.0 : p.tailUp; p.mouth = cat ? 0 : 0.5; break;
      case 'tailchase': p.pitch = 0.08; p.swing = 0.7; p.hy = 1.25; p.hr = 0.25; p.hp = 0.2; p.tailUp = -1.3; p.tailAmp = 0.7; p.tailSpd = 11; p.earBack = -0.2; p.mouth = 0.35; break;
      case 'bat': lie(); p.y = -(legLen * 0.5 + 0.05); p.bs = -1.4; p.bk = 2.4; p.fs = -0.5; p.hp = 0.2; p.pawUp = 4; p.tailUp = -1.9; p.tailAmp = 0.45; p.tailSpd = 10; p.earBack = -0.2; break;
      case 'roll': lie(); p.y = -(legLen + 0.12); p.roll = 1.25 + Math.sin(t * 1.4) * 0.3; p.fs = -0.7; p.fk = 1.3; p.bs = -0.8; p.bk = 1.4; p.hp = -0.25; p.hr = -0.4; p.lid = 0.5; p.tailAmp = 0.2; p.tailSpd = 3; break;
      case 'hunt': lie(); p.y = -(legLen * 0.5 + 0.05); p.fs = -0.6; p.fk = 0.9; p.hp = 0.15; p.tailUp = -2.0; p.tailAmp = 0.35; p.tailSpd = 9; p.earBack = -0.2; break;
      default: p.hy = Math.sin(t * 0.6) * 0.3; p.hp = Math.sin(t * 0.45) * 0.08; if (cat) { p.tailUp = -1.9; p.tailCurl = 0.22; }
    }
    if (o.panting && !cat && p.mouth < 0.5) { p.mouth = 0.55; }
    if (!cat && B.smile && !['sleep', 'eat', 'held', 'sniff'].includes(anim)) p.mouth = Math.max(p.mouth, 0.55);
    if (bun) {   // 토끼 자세: 뒷다리를 접고 웅크려 앉아요
      p.mouth = 0; p.tailAmp = 0.08; p.tailSpd = 6; p.tailUp = -1.0; p.tailCurl = 0;
      if (anim !== 'held' && anim !== 'roll') { p.bs = -1.6; p.bk = 2.8; }
      if (['idle', 'sniff', 'eat', 'walk', 'run'].includes(anim)) { p.y = -legLen * 0.3 - 0.03; p.pitch = Math.min(p.pitch, 0.05) - 0.08; p.fs = Math.max(-0.3, p.fs); }
      if (anim === 'sit' || anim === 'happy' || anim === 'bark' || anim === 'shiver') { p.pitch = -0.45; p.y = -0.02; p.fs = 0.2; p.hp = 0.3; }
      if (anim === 'happy') { p.y += Math.abs(Math.sin(t * 6)) * 0.16; p.roll = Math.sin(t * 6) * 0.35; p.lid = 0.3; }      // 빙키!
      if (anim === 'dance') { p.pitch = -0.3; p.y = -0.03 + Math.abs(beat) * 0.14; p.fs = -0.2; p.hr = beat * 0.25; p.roll = beat * 0.12; p.hp = 0.15; p.lid = 0.2; p.pawUp = 0; }
      if (anim === 'loaf' || anim === 'lie' || anim === 'sleep') { p.fs = 0.3; p.fk = -2.4; p.y = -(legLen + 0.1); }
      if (anim === 'sleep') { p.hy = 0.15; p.hr = 0.1; }
    }
    return p;
  }

  function update(dt, anim = 'idle', o = {}) {
    t += dt;
    const tp = target(anim, o);
    const k = 1 - Math.pow(0.0006, dt);
    for (const key of keys) P[key] = lerp(P[key], tp[key], k);

    const speed = anim === 'run' ? 15 * (o.runSpeed || 1) : anim === 'swim' ? 11 * (o.runSpeed || 1) : anim === 'walk' ? 9 * (o.runSpeed || 1) : anim === 'held' ? 8 : 9;
    phase += dt * speed;
    const sw = P.swing;
    const gallop = anim === 'run';
    legs.forEach((lg, i) => {
      const ph = gallop ? phase + (lg.front ? 0 : Math.PI * 0.6) + (lg.side > 0 ? 0.3 : 0) : phase + (i === 0 || i === 3 ? 0 : Math.PI);
      const s = Math.sin(ph) * sw, lift = Math.max(0, Math.cos(ph)) * sw;
      if (lg.front) {
        let sh = P.fs + s * 0.55, kn = P.fk + lift * 0.9;
        if (P.pawUp > 1.5 && P.pawUp < 2.5 && lg.side < 0) { sh = -1.9; kn = 2.1; }                // 그루밍: 앞발 들어 핥기
        if (P.pawUp > 2.5 && P.pawUp < 3.5 && lg.side < 0) sh += Math.sin(t * 5 + Math.PI) * 0.35;  // 꾹꾹이
        if (P.pawUp > 3.5 && lg.side < 0) { sh = -1.5 + Math.sin(t * 11) * 0.6; kn = 0.4; }          // 냥냥펀치
        if (anim === 'dance' && !cat) sh += (lg.side < 0 ? Math.max(0, P.pawUp) : Math.max(0, -P.pawUp)) * -0.6;
        lg.hip.rotation.x = sh; lg.knee.rotation.x = kn;
      } else {
        lg.hip.rotation.x = P.bs + s * 0.5; lg.knee.rotation.x = P.bk + lift * 0.6;
      }
    });

    let bob = sw > 0.1 ? Math.abs(Math.sin(phase)) * 0.04 * sw : 0, hopPitch = 0;
    if (bun && sw > 0.1 && anim !== 'swim') {     // 깡총깡총: 뒷다리로 박차고 뛰어요
      const hp = (phase * 0.55) % (Math.PI * 2), air = Math.max(0, Math.sin(hp));
      bob = air * 0.17 * sw; hopPitch = Math.cos(hp) * 0.22 * sw;
      legs.forEach((lg) => {
        if (lg.front) { lg.hip.rotation.x = -0.9 * air - 0.1; lg.knee.rotation.x = 0.3; }
        else { lg.hip.rotation.x = -1.6 + air * 1.5; lg.knee.rotation.x = 2.8 - air * 2.2; }
      });
    }
    inner.position.y = P.y + bob + (gallop && !bun ? Math.sin(phase * 2) * 0.02 : 0);
    inner.position.z = P.z;
    inner.rotation.x = P.pitch + hopPitch + (gallop && !bun ? Math.sin(phase) * 0.06 : 0);
    inner.rotation.z = P.roll;
    // 몸통 중심을 기준으로 굴러요
    inner.position.x = Math.sin(P.roll) * bodyY;
    inner.position.y += bodyY * (1 - Math.cos(P.roll));
    torso.scale.y = 1 + Math.sin(t * 2.4 / P.breath) * 0.012 * P.breath;

    headPivot.rotation.set(P.hp, P.hy, P.hr);
    if (bun) { const tw = Math.sin(t * 22) > 0.3 ? 1.12 : 1; nose.scale.y = tw; }     // 코 씰룩씰룩

    // 꼬리
    tailSegs.forEach((sg, i) => {
      const f = i / tailSegs.length;
      if (i === 0) { sg.rotation.x = P.tailUp; sg.rotation.z = Math.sin(t * P.tailSpd) * P.tailAmp; }
      else {
        sg.rotation.x = P.tailCurl;
        sg.rotation.z = Math.sin(t * P.tailSpd - f * 3) * P.tailAmp * (cat ? 0.9 : 0.4) * (0.5 + f);
      }
    });

    // 귀
    earTwitchT -= dt;
    if (earTwitchT < 0) { earTwitch = 1; earTwitchT = 2 + Math.random() * 5; }
    earTwitch = Math.max(0, earTwitch - dt * 6);
    ears.forEach((e, i) => {
      const s = i ? 1 : -1;
      if (B.ear === 'bunny') { e.rotation.x = -P.earBack * 0.9 + (P.swing > 0.1 ? Math.sin(phase * 0.55) * 0.15 : 0); e.rotation.y = s * 0.25 * Math.sin(t * 0.7 + i) + (i === 0 ? earTwitch * 0.5 : 0); e.rotation.z = (anim === 'dance' ? Math.sin(t * 8 + i) * 0.2 : 0); }
      else if (B.ear === 'lop') { e.rotation.z = s * (Math.abs(Math.sin(phase * 0.55)) * P.swing * 0.3 + (anim === 'dance' ? Math.abs(Math.sin(t * 8)) * 0.3 : 0)); }
      else if (B.ear === 'floppy') { e.rotation.z = s * (0.05 + P.earBack * 0.35 + Math.abs(Math.sin(phase)) * P.swing * 0.25); e.rotation.x = -P.earBack * 0.3; }
      else { e.rotation.x = -P.earBack * 0.7; e.rotation.y = s * (P.earBack * 0.4) + (i === 0 ? earTwitch * 0.4 : 0); }
    });

    // 눈 깜빡임
    blinkT -= dt;
    if (blinkT < 0) { blink = 0.14; blinkT = 2.5 + Math.random() * 3.5; }
    blink = Math.max(0, blink - dt);
    const lid = Math.max(P.lid, blink > 0 ? 1 : 0);
    eyes.forEach((e) => (e.lid.rotation.x = lerp(-1.25, 1.5, lid)));
    if (cat) eyeMat.map = (o.night || anim === 'run' || anim === 'hunt' || anim === 'dance') ? eyeTexRound : eyeTexDay;

    // 입
    mouth.visible = P.mouth > 0.08 && !o.holdingBall;
    mouth.scale.y = 0.4 + P.mouth;
    tongue.visible = (P.mouth > 0.35 && !cat) || (anim === 'groom' && Math.sin(t * 7) > 0);
    if (o.panting) tongue.position.y = -0.03 * hs + Math.sin(t * 14) * 0.004;

    // 소품 표시 (날씨 자동 > 사용자 옷)
    const w = o.wear || {};
    auto.raincoat.visible = !!w.raincoat;
    auto.hood.visible = !!w.raincoat;
    auto.nightcap.visible = !!w.nightcap && !w.raincoat;
    auto.beanie.visible = !!w.beanie && !w.raincoat && !w.nightcap && !user.hat;
    auto.scarf.visible = !!w.scarf && !user.neck;
    auto.shades.visible = !!w.shades && !user.face && anim !== 'sleep';
    if (user.hat) user.hat.visible = !w.raincoat && !w.nightcap;
    if (user.top) { user.top.visible = !w.raincoat; (user.top.userData.sleeves || []).forEach((sl) => (sl.visible = !w.raincoat)); }
    if (user.top && user.top.userData.wings) user.top.userData.wings.forEach((wg) => { wg.rotation.z = wg.userData.side * (0.15 + Math.sin(t * (P.swing > 0.5 ? 14 : 4)) * 0.25); wg.rotation.y = -wg.userData.side * 0.4; });
    if (user.top && user.top.userData.cape) user.top.userData.cape.rotation.x = -P.swing * 0.25 + Math.sin(t * 6) * 0.03 * (0.3 + P.swing);
    // 옷 아래 털은 숨김
    const zc = w.raincoat ? auto.raincoat.userData.zMin : (user.top ? user.top.userData.zMin : 99);
    const neckOn = !!user.neck || auto.scarf.visible;
    torso.userData.furMats.forEach((m) => {
      m.userData.u.uClothZ.value = zc + 0.03; m.userData.u.uClothY.value = NECK_R;   // 밑단 바로 뒤 털이 옷 끝을 살짝 덮어요 m.userData.u.uNeckO.value.copy(NECK_O);
      m.userData.u.uHoleA.value.copy(throatHole); m.userData.u.uHoleR.value = neckOn ? 0.07 : 0;
    });

    bowl.visible = (anim === 'eat' && !o.noBowl) || !!o.showBowl;
    food.scale.y = 0.3 * Math.max(0.1, o.foodLeft ?? 1);
    mouthBall.visible = !!o.holdingBall;
    umbrella.visible = !!o.umbrella && !o.holdingBall && (anim === 'walk' || anim === 'idle' || anim === 'sit');
  }

  setOutfit(opts.outfit);
  // 사람 모양(두 발로 선) 캐릭터를 만들 때 쓰는 부품: 이 동물의 머리 · 털 난 팔다리 · 발
  const parts = {
    head, headPivot, hs,
    limb: (r, len, front) => furry(capsule(r, len, (tt, c) => K.leg(front ? 0.15 + tt * 0.5 : 0.35 + tt * 0.5, front, c)), Math.min(B.fur, 0.05) * 0.6 * (B.legFur ?? 1), density, 3, 0.25),
    paw: (r, front) => { const g = new THREE.SphereGeometry(1, 20, 14), pc = new THREE.Color(); K.leg(1, front, pc); paint(g, (pp, c) => c.copy(pc)); const m = furry(g, Math.min(B.fur, 0.05) * 0.3, density, 2, 0); m.scale.setScalar(r); return m; },
    tail: () => { const tg = new THREE.Group(); return tg; },
  };
  return { group: root, update, setOutfit, breed: B, species: B.species, height: bodyY + 0.45, parts };
}

export const createDog = createPet;


// ====================================================================================
// 🥋 사람처럼 두 발로 선 태권도 캐릭터: 얼굴 · 팔 · 다리는 동물 그대로, 몸은 도복
// ====================================================================================
export function createAnthro(breedKey, opts = {}) {
  const pet = createPet(breedKey, { quality: opts.quality || 'normal' });
  const P = pet.parts, B = pet.breed, cat = B.species !== 'dog';
  const root = new THREE.Group();
  const white = new THREE.MeshPhysicalMaterial({ color: 0xfbfaf6, roughness: 0.9, sheen: 0.45, sheenColor: 0xffffff, sheenRoughness: 0.7 });
  const fm = fabricMaps('weave');
  if (fm.normal) { white.normalMap = fm.normal.clone(); white.normalMap.repeat.set(5, 5); white.normalMap.needsUpdate = true; white.normalScale = new THREE.Vector2(0.6, 0.6); }
  const blackM = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.7 });
  const beltM = new THREE.MeshPhysicalMaterial({ color: opts.belt || 0xf5f5f5, roughness: 0.75, sheen: 0.3 });

  const HIP = 0.62, THIGH = 0.3, SHIN = 0.28, UARM = 0.23, FARM = 0.21;
  const pelvis = new THREE.Group(); pelvis.position.y = HIP; root.add(pelvis);
  const torso = new THREE.Group(); pelvis.add(torso);                     // 허리에서 앞뒤로 숙여요(경례)

  // 도복 상의: 위아래로 살짝 볼록한 몸통 (회전체)
  const prof = [[0.0, -0.02], [0.15, -0.02], [0.165, 0.08], [0.175, 0.24], [0.19, 0.38], [0.17, 0.47], [0.1, 0.52], [0.0, 0.53]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), white); body.scale.z = 0.72; torso.add(body);
  // V넥 깃 (검은 띠 두 줄)
  [-1, 1].forEach((sd) => {
    const lap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.26, 0.012), blackM);
    lap.position.set(sd * 0.05, 0.38, 0.138); lap.rotation.z = sd * 0.42; lap.rotation.x = -0.12; torso.add(lap);
  });
  // 띠 + 매듭 + 늘어진 두 끝
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.024, 10, 40), beltM); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.72; belt.position.y = 0.12; torso.add(belt);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), beltM); knot.scale.set(1.3, 0.9, 0.7); knot.position.set(0, 0.12, 0.122); torso.add(knot);
  [-1, 1].forEach((sd) => { const tl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.17, 0.012), beltM); tl.position.set(sd * 0.03, 0.03, 0.127); tl.rotation.z = sd * 0.22; torso.add(tl); });

  // 머리: 이 동물의 진짜 얼굴을 그대로 목 위에 얹어요
  const neck = new THREE.Group(); neck.position.set(0, 0.53, 0.01); torso.add(neck);
  const headWrap = new THREE.Group(); neck.add(headWrap);
  const head = P.head; head.parent && head.parent.remove(head);
  head.position.set(0, (cat ? 0.13 : 0.12), -0.02); head.rotation.set(0, 0, 0);
  headWrap.scale.setScalar(cat ? 1.15 : 1.25); headWrap.add(head);

  // 팔: 어깨(도복 소매) → 털 난 아래팔 → 동그란 주먹(앞발)
  function arm(sd) {
    const sh = new THREE.Group(); sh.position.set(sd * 0.2, 0.44, 0); torso.add(sh);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, UARM + 0.04, 20), white); sleeve.position.y = -UARM / 2 + 0.01; sh.add(sleeve);
    const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 12), white); sh.add(shCap);
    const el = new THREE.Group(); el.position.y = -UARM; sh.add(el);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.068, 0.06, 20), white); cuff.position.y = -0.02; el.add(cuff);
    const fore = P.limb(0.042, FARM - 0.06, true); fore.position.y = -FARM / 2; el.add(fore);
    const fist = P.paw(0.055, true); fist.position.y = -FARM - 0.01; fist.scale.set(0.055, 0.05, 0.06); el.add(fist);
    return { sh, el };
  }
  // 다리: 도복 바지(허벅지) → 털 난 정강이 → 큼직한 뒷발
  function leg(sd) {
    const hp = new THREE.Group(); hp.position.set(sd * 0.085, 0, 0); pelvis.add(hp);
    const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.078, THIGH + 0.04, 20), white); pant.position.y = -THIGH / 2 + 0.01; hp.add(pant);
    const kn = new THREE.Group(); kn.position.y = -THIGH; hp.add(kn);
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.07, 20), white); hem.position.y = -0.02; kn.add(hem);
    const shin = P.limb(0.05, SHIN - 0.08, false); shin.position.y = -SHIN / 2; kn.add(shin);
    const foot = P.paw(0.06, false); foot.scale.set(0.065, 0.045, 0.11); foot.position.set(0, -SHIN - 0.005, 0.04); kn.add(foot);
    return { hp, kn };
  }
  const A = { L: arm(-1), R: arm(1) }, G = { L: leg(-1), R: leg(1) };

  // ---------- 자세 (라디안) ----------
  // s: 어깨 [x(앞뒤), z(옆)], e: 팔꿈치 x, h: 엉덩이 [x, z], k: 무릎 x, t: 허리 숙이기, y: 몸 높이
  const STAND = { sL: [0, -0.12], eL: -0.1, sR: [0, 0.12], eR: -0.1, hL: [0, -0.05], kL: 0, hR: [0, 0.05], kR: 0, t: 0, y: 0 };
  const chamber = (x = 0.35) => [[x, 0], -2.0];        // 주먹을 허리에 당겨요
  function pose(name, side = 1) {                     // side 1: 오른쪽이 동작하는 팔/발
    const p = JSON.parse(JSON.stringify(STAND));
    const A_ = side > 0 ? 'R' : 'L', O_ = side > 0 ? 'L' : 'R', sz = side > 0 ? 1 : -1;
    const set = (k, v) => (p[k] = v);
    const stance = () => { set('h' + O_, [-0.55, -sz * 0.08]); set('k' + O_, 0.6); set('h' + A_, [0.3, sz * 0.08]); set('k' + A_, 0.1); set('y', -0.05); };   // 앞굽이
    switch (name) {
      case 'bow': set('t', 0.5); set('sL', [0.25, -0.05]); set('sR', [0.25, 0.05]); break;
      case 'ready': set('sL', [-0.45, -0.25]); set('eL', -1.35); set('sR', [-0.45, 0.25]); set('eR', -1.35); set('hL', [0, -0.16]); set('hR', [0, 0.16]); break;
      case 'punch': case 'kihap': {
        stance();
        set('s' + A_, [-1.55, -sz * 0.12]); set('e' + A_, 0);       // 쭉 뻗은 주먹
        const [c, e] = chamber(); set('s' + O_, c); set('e' + O_, e);
        break;
      }
      case 'block': {
        stance();
        set('s' + O_, [-0.55, -sz * -0.35]); set('e' + O_, -0.05);  // 아래막기: 팔을 앞 아래로 쓸어내려요
        const [c, e] = chamber(); set('s' + A_, c); set('e' + A_, e);
        break;
      }
      case 'kick':
        set('h' + A_, [-1.45, sz * 0.05]); set('k' + A_, 0.05);     // 앞차기: 다리를 앞으로 높이
        set('h' + O_, [0.05, -sz * 0.05]); set('k' + O_, 0.15);
        set('sL', [-0.7, -0.2]); set('eL', -1.6); set('sR', [-0.7, 0.2]); set('eR', -1.6); set('t', -0.12); set('y', 0.03);
        break;
      case 'chamberKick':
        set('h' + A_, [-1.3, sz * 0.05]); set('k' + A_, 1.6);       // 무릎 먼저 들어올리기
        set('sL', [-0.7, -0.2]); set('eL', -1.6); set('sR', [-0.7, 0.2]); set('eR', -1.6);
        break;
      case 'walk': set('h' + A_, [-0.4, 0]); set('k' + A_, 0.5); set('sL', [0.2, -0.12]); set('sR', [-0.2, 0.12]); break;
    }
    return p;
  }
  let cur = pose('stand'), tgt = cur, speed = 14, t = 0, petAnim = 'idle';
  function setPose(name, side = 1, spd = 14) { tgt = pose(name, side); speed = spd; petAnim = name === 'kihap' ? 'bark' : 'idle'; }
  const lerpA = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
  function update(dt) {
    t += dt;
    const k = 1 - Math.exp(-speed * dt);
    for (const key of Object.keys(cur)) cur[key] = lerpA(cur[key], tgt[key], k);
    const ap = (o, sk, ek) => { o.sh.rotation.set(cur[sk][0], 0, cur[sk][1]); o.el.rotation.x = cur[ek]; };
    ap(A.L, 'sL', 'eL'); ap(A.R, 'sR', 'eR');
    const lp = (o, hk, kk) => { o.hp.rotation.set(cur[hk][0], 0, cur[hk][1]); o.kn.rotation.x = cur[kk]; };
    lp(G.L, 'hL', 'kL'); lp(G.R, 'hR', 'kR');
    torso.rotation.x = cur.t;
    // 무릎을 굽힌 만큼 몸이 내려가요 (두 발이 바닥에 닿게)
    const legH = (hk, kk) => THIGH * Math.cos(cur[hk][0]) + SHIN * Math.cos(cur[hk][0] + cur[kk]);
    const support = Math.max(legH('hL', 'kL'), legH('hR', 'kR'));
    pelvis.position.y = support + 0.035 + cur.y + Math.sin(t * 2.2) * 0.004;
    neck.rotation.x = -cur.t * 0.6;                    // 숙여도 얼굴은 살짝 앞을 봐요
    pet.update(dt, petAnim, {});                        // 눈 깜빡임 · 귀 · 입 (기합 때 입을 벌려요)
  }
  function setBelt(c) { beltM.color.set(c); }
  update(0.016);
  return { group: root, update, setPose, setBelt, height: 1.25 };
}
