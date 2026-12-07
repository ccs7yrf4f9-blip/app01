// pet.js — 반려동물의 두뇌: 행동, 터치, 공놀이, 날씨/시간/식사/영상/음악 반응, 옷입히기, 고양이 혼자 놀기
import * as THREE from './three.module.min.js';
import { createPet, setupEnvironment, BREEDS, DEFAULT_OUTFIT } from './animal.js';
import { createGames } from './games.js';
import { SONGS, createSongPlayer } from './party.js';
import { createExercise } from './exercise.js';
import { createArcade, sfx } from './arcade.js';
import { t, ts, tpick, setLang, getLang, ttsCode, applyI18n, songTitle, breedLabel, LANGS } from './i18n.js';

const bridge = window.AndroidBridge || window.MockBridge || {};
const call = (fn, ...a) => { try { return bridge[fn] ? bridge[fn](...a) : undefined; } catch (e) { return undefined; } };

const $ = (s) => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

// ---------- 설정 & 상태 ----------
const cfg = {
  breed: 'pomeranian', name: '몽이', screenW: innerWidth, screenH: innerHeight,
  mode: 'compact',            // compact: 작은 창이 동물을 따라다님 / full: 전체 화면 놀이 모드
  sound: true, size: 1, preview: false, outfit: { ...DEFAULT_OUTFIT },
};
const ctx = {
  isDay: true, hour: null, minute: null,
  app: 'other', musicPlaying: false, mealNow: false, mealId: '', mealName: '',
};

const pet = {
  x: 200, y: 400, yaw: 0, yawTarget: 0, anim: 'idle', speed: 0,
  holdingBall: false, foodLeft: 1, scale: 1, opacity: 1, hop: 0, runSpeed: 1,
};
const isCat = () => (BREEDS[cfg.breed] || {}).species === 'cat';
const isBun = () => (BREEDS[cfg.breed] || {}).species === 'rabbit';

// 말투 (선택한 언어 · 동물 종류에 맞춰)
const species = () => (BREEDS[cfg.breed] || {}).species || 'dog';
const sp = (key, vars) => ts(key, species(), { name: cfg.name, ...(vars || {}) });
const spick = (key, vars) => tpick(key, species(), { name: cfg.name, ...(vars || {}) });


let PX = 88;            // 모델 1 유닛 = PX 픽셀
let winX = 0, winY = 0; // compact 모드 창의 화면상 위치
const WIN = { w: innerWidth, h: innerHeight };

// ---------- 렌더러 ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2.75));
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
setupEnvironment(renderer, scene);

const camera = new THREE.OrthographicCamera(0, 1, 0, -1, 0.1, 6000);
camera.position.z = 3000;   // 화면 아래쪽(가까운) 동물이 앞에 그려지도록 z = y × 1.2

const petRoot = new THREE.Group();          // 화면 위치
const tilt = new THREE.Group();             // 살짝 내려다보는 3D 각도
tilt.rotation.x = 0.36;
petRoot.add(tilt);
scene.add(petRoot);

const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
shadow.position.z = -300;
scene.add(shadow);

let model = null;
function buildPet() {
  if (model) tilt.remove(model.group);
  model = createPet(cfg.breed, { outfit: cfg.outfit, quality: 'high' });   // 해상도 높게 (털 층 · 메쉬 · 픽셀)
  tilt.add(model.group);
  ballMat.color.set(isCat() ? 0xffffff : 0xcde83a);
  ballMat.map = isCat() ? yarnTex : null; ballMat.needsUpdate = true;
  ballLine.visible = !isCat();
  yarn.visible = false; yarn.trail.length = 0;
}

// 털실 텍스처
const yarnTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#c8384a'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = ['#e0566a', '#a82a3b', '#ef7083', '#b8303f'][i % 4]; g.lineWidth = 2 + Math.random() * 2;
    g.beginPath(); const y = Math.random() * 128, a = Math.random() * 40 - 20;
    g.moveTo(0, y); g.bezierCurveTo(85, y + a, 170, y - a, 256, y + Math.random() * 10 - 5); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
})();

// 공 (강아지: 테니스공 / 고양이: 털실뭉치)
const ballMat = new THREE.MeshStandardMaterial({ color: 0xcde83a, roughness: 0.95 });
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), ballMat);
const ballLine = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.06, 6, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
ballMesh.add(ballLine);
ballMesh.visible = false;
scene.add(ballMesh);
const ball = { x: 0, y: 0, vx: 0, vy: 0, free: true, visible: false, dragging: false, hist: [] };

// 혼자 노는 실타래 (고양이가 툭툭 치면서 풀어요)
const yarnMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ map: yarnTex, roughness: 1 }));
yarnMesh.visible = false; scene.add(yarnMesh);
const yarn = { x: 0, y: 0, vx: 0, vy: 0, size: 1, visible: false, trail: [], fade: 0 };

// 폭신한 방석 (잘 때 깔고 자요)
const cushion = new THREE.Group();
{
  const fabricM = new THREE.MeshPhysicalMaterial({ color: 0xc9a27e, roughness: 0.95, sheen: 1, sheenColor: 0xfff1dd, sheenRoughness: 0.7 });
  const rimM = new THREE.MeshPhysicalMaterial({ color: 0x8c6a52, roughness: 0.95, sheen: 1, sheenColor: 0xffe7cc });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 40), fabricM); pad.position.y = 0.04;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.13, 16, 48), rimM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.1;
  cushion.add(pad, rim); cushion.scale.set(1, 0.6, 0.8);
}
const cushionRoot = new THREE.Group(); const cushionTilt = new THREE.Group(); cushionTilt.rotation.x = 0.36;
cushionTilt.add(cushion); cushionRoot.add(cushionTilt); cushionRoot.visible = false; scene.add(cushionRoot);

// 간식 · 비눗방울 (화면 위 장난감)
const treats = [], bubbles = [];
let bubblePops = 0;

// ---------- DOM 효과 ----------
const fx = $('#fx');
const fxc = $('#fxcanvas');
const g2 = fxc.getContext('2d');
const bubble = $('#bubble');
let bubbleT = 0;

function toView(sx, sy) { return cfg.mode === 'compact' ? [sx - winX, sy - winY] : [sx, sy]; }
let headH = null;   // 태권도처럼 두 발로 설 때는 머리가 더 높아요
function headPos() { return [pet.x, pet.y - PX * (headH ?? (model ? model.height : 1)) * pet.scale - 4]; }

function say(text, dur = 2.2) {
  if (!text) return;
  bubble.textContent = text;
  bubble.classList.add('show');
  bubbleT = dur;
}
function float(text, cls = 'heart', n = 1) {
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = 'float ' + cls;
    el.textContent = text;
    const [hx, hy] = toView(...headPos());
    el.style.left = hx + rand(-28, 28) + 'px';
    el.style.top = hy + rand(-5, 15) + 'px';
    el.style.animationDelay = i * 0.12 + 's';
    fx.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }
}

// ---------- 소리 (합성: 멍멍 / 야옹 / 골골) ----------
let ac = null;
const audio = () => (ac = ac || new (window.AudioContext || window.webkitAudioContext)());
function bark(times = 1) {
  if (!cfg.sound) return;
  try {
    const a = audio();
    for (let i = 0; i < times; i++) {
      const t0 = a.currentTime + i * 0.22;
      const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(820, t0);
      o.frequency.exponentialRampToValueAtTime(420, t0 + 0.12);
      f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1.2;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      o.connect(f).connect(g).connect(a.destination);
      o.start(t0); o.stop(t0 + 0.18);
    }
  } catch (e) {}
}
function meow(times = 1) {
  if (!cfg.sound) return;
  try {
    const a = audio();
    for (let i = 0; i < times; i++) {
      const t0 = a.currentTime + i * 0.55, d = rand(0.38, 0.55), base = rand(520, 650);
      const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
      o.type = 'sawtooth'; o2.type = 'sine';
      [o, o2].forEach((x, k) => {
        x.frequency.setValueAtTime(base * (k ? 2 : 1), t0);
        x.frequency.linearRampToValueAtTime(base * 1.45 * (k ? 2 : 1), t0 + d * 0.35);
        x.frequency.linearRampToValueAtTime(base * 0.9 * (k ? 2 : 1), t0 + d);
      });
      f.type = 'bandpass'; f.Q.value = 3;
      f.frequency.setValueAtTime(900, t0); f.frequency.linearRampToValueAtTime(1700, t0 + d * 0.4); f.frequency.linearRampToValueAtTime(1100, t0 + d);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(f); o2.connect(f); f.connect(g).connect(a.destination);
      o.start(t0); o2.start(t0); o.stop(t0 + d + 0.02); o2.stop(t0 + d + 0.02);
    }
  } catch (e) {}
}
let purrNode = null;
function purr(on) {
  if (!cfg.sound) return;
  try {
    const a = audio();
    if (on && !purrNode) {
      const buf = a.createBuffer(1, a.sampleRate, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
      const am = a.createGain(); am.gain.value = 0;
      const lfo = a.createOscillator(); lfo.frequency.value = 26; const lg = a.createGain(); lg.gain.value = 0.5;
      lfo.connect(lg).connect(am.gain);
      const out = a.createGain(); out.gain.value = 0.9;
      src.connect(lp).connect(am).connect(out).connect(a.destination);
      src.start(); lfo.start();
      purrNode = { src, lfo, out };
    } else if (!on && purrNode) {
      const p = purrNode; purrNode = null;
      p.out.gain.setTargetAtTime(0, a.currentTime, 0.15);
      setTimeout(() => { try { p.src.stop(); p.lfo.stop(); } catch (e) {} }, 600);
    }
  } catch (e) {}
}
function squeak(times = 1) {   // 토끼: 작고 귀여운 '뿅' 소리 + 발 구르기
  if (!cfg.sound) return;
  try {
    const a = audio();
    for (let i = 0; i < times; i++) {
      const t0 = a.currentTime + i * 0.25, o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(900, t0); o.frequency.exponentialRampToValueAtTime(1600, t0 + 0.09);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + 0.14);
      const th = a.createOscillator(), tg = a.createGain();
      th.frequency.setValueAtTime(110, t0 + 0.12); th.frequency.exponentialRampToValueAtTime(50, t0 + 0.2);
      tg.gain.setValueAtTime(0.0001, t0 + 0.12); tg.gain.exponentialRampToValueAtTime(0.35, t0 + 0.125); tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      th.connect(tg).connect(a.destination); th.start(t0 + 0.12); th.stop(t0 + 0.24);
    }
  } catch (e) {}
}
const voice = (n = 1) => (isBun() ? squeak(n) : isCat() ? meow(n) : bark(n));

// ---------- 화면/모드 ----------
function bounds() {
  const m = 50 * pet.scale;
  return { x0: m, x1: cfg.screenW - m, y0: 140, y1: cfg.screenH - (cfg.mode === 'full' ? 120 : 40) };
}
function ownerPoint() {
  if (cfg.mode === 'full' && lastTouch) return [lastTouch.x, Math.min(lastTouch.y + 60, cfg.screenH - 130)];
  return [cfg.screenW / 2, cfg.screenH - 150];
}
function resize() {
  WIN.w = innerWidth; WIN.h = innerHeight;
  renderer.setSize(WIN.w, WIN.h);
  fxc.width = WIN.w * 2; fxc.height = WIN.h * 2;
  fxc.style.width = WIN.w + 'px'; fxc.style.height = WIN.h + 'px';
  g2.setTransform(2, 0, 0, 2, 0, 0);
  if (cfg.preview) { cfg.screenW = WIN.w; cfg.screenH = WIN.h; }
}
addEventListener('resize', resize);

let playSub = 'follow'; // follow | fetch | tag
function setMode(mode) {
  cfg.mode = mode;
  if (mode === 'full') { busyUntil = 0; if (restOn) { restOn = false; call('setRest', false); } }
  document.body.classList.toggle('full', mode === 'full');
  call('setPlayMode', mode === 'full');
  yarn.visible = false; yarn.trail.length = 0;
  treats.splice(0).forEach((t) => t.el.remove()); bubbles.splice(0).forEach((b) => b.el.remove());
  if (games.active) games.close();
  if (exercise.active) exercise.close();
  if (arcade.active) arcade.close();
  if (party.on && mode !== 'full') endParty(true);
  if (mode === 'full') { setPlay('follow'); say(sp('playHi')); voice(2); }
  else { ball.visible = false; pet.holdingBall = false; activity = null; followTarget = null; winX = winY = NaN; }
  lastInput = now();
}
function setPlay(sub) {
  playSub = sub;
  document.querySelectorAll('#toolbar button[data-sub]').forEach((b) => b.classList.toggle('on', b.dataset.sub === sub));
  pet.holdingBall = false;
  ball.visible = sub === 'fetch';
  if (sub === 'quiz') games.open(); else if (games.active) games.close();
  playSub = sub;
  if (sub === 'exercise') exercise.open(); else if (exercise.active) exercise.close();
  if (sub === 'arcade') arcade.open(); else if (arcade.active) arcade.close();
  if (party.on && sub !== 'party') endParty(true);
  const fetchBtn = document.querySelector('#toolbar button[data-sub=fetch]');
  if (fetchBtn) fetchBtn.textContent = sp('fetch');
  if (sub === 'fetch') {
    const [ox, oy] = ownerPoint();
    Object.assign(ball, { x: ox, y: oy - 40, vx: 0, vy: 0, free: true });
    fetchPhase = 'waiting';
    $('#hint').textContent = t('hintFetch');
    say(sp('wait'));
  } else if (sub === 'tag') {
    $('#hint').textContent = t('hintTag');
    say(sp('tagStart'));
  } else if (sub === 'quiz' || sub === 'exercise' || sub === 'arcade') {
    $('#hint').textContent = t('hintQuiz', { name: cfg.name });
  } else if (sub === 'solo') {
    $('#hint').textContent = t('solo');
    soloNext = 0.3;
  } else {
    $('#hint').textContent = t('hintFollow');
  }
  activity = null;
  if (sub === 'tag') activity = { kind: 'zoomies', n: 1e6, t: 0, speed: 380 };   // 술래잡기: 처음부터 계속 뛰어다녀요
  if (sub !== 'solo') removeButterfly();
}

// ---------- 행동 ----------
const now = () => performance.now() / 1000;
let activity = null;   // { kind, t, ... }
let lastInput = now();
let lastTouch = null;
let ateMeals = new Set();
try { ateMeals = new Set(JSON.parse(localStorage.getItem('ateMeals') || '[]')); } catch (e) {}

function hourNow() { return ctx.hour ?? new Date().getHours(); }
function isNight() { const h = hourNow(); return h >= 22 || h < 6; }
function energy() {
  const h = hourNow();
  let e = h >= 6 && h < 10 ? 1.25 : h >= 10 && h < 18 ? 1.0 : h >= 18 && h < 22 ? 0.8 : 0.35;
  if (isCat()) e *= h >= 22 || h < 2 ? 2.2 : 0.75;          // 고양이: 낮엔 졸리고 밤엔 우다다
  return e;
}
function wear() { return {}; }   // 날씨 연출은 없어요 (사용자가 고른 옷만)

function moveToward(tx, ty, speed, dt) {
  const dx = tx - pet.x, dy = ty - pet.y, d = Math.hypot(dx, dy);
  if (d < 4) { pet.speed = 0; return true; }
  const step = Math.min(d, speed * dt);
  pet.x += (dx / d) * step; pet.y += (dy / d) * step;
  pet.yawTarget = Math.atan2(dx, dy);
  pet.speed = speed;
  pet.anim = speed > 150 ? 'run' : 'walk';
  return false;
}
function faceUser() { pet.yawTarget = 0.45 + Math.sin(now() * 0.3) * 0.3; }

function chooseWander() {
  const e = energy(), b = bounds(), cat = isCat();
  const opts = [];
  const add = (w, a) => opts.push([w, a]);
  add(3, { kind: 'walkTo', x: rand(b.x0, b.x1), y: rand(b.y0 + (b.y1 - b.y0) * 0.35, b.y1), speed: 55 * e + 20 });
  if (e > 0.9) add(1.2 * e, { kind: 'zoomies', n: 3 + (Math.random() * 3 | 0), say: cat && isNight() ? sp('zoomies') : null });
  add(2, { kind: 'pose', anim: 'sit', dur: rand(3, 7) });
  add(1.5, { kind: 'pose', anim: 'sniff', dur: rand(2, 4) });
  add(1.2 / e, { kind: 'pose', anim: 'lie', dur: rand(6, 14) });
  if (isNight() || e < 0.5) add(4, { kind: 'pose', anim: 'sleep', dur: rand(30, 90) });
  if (cat) {
    add(2.5, { kind: 'pose', anim: 'groom', dur: rand(3, 6), say: Math.random() < 0.3 ? sp('groom') : null });
    add(2.5, { kind: 'pose', anim: 'loaf', dur: rand(8, 18), say: Math.random() < 0.3 ? sp('loaf') : null });
    add(2, { kind: 'pose', anim: 'sleep', dur: rand(20, 60) });
    // 쉴 때 혼자 놀기
    add(1.4 * Math.min(1.5, e + 0.4), { kind: 'tailchase', dur: rand(2.8, 4.2) });
    add(1.4 * Math.min(1.5, e + 0.4), { kind: 'yarn', max: 4 + (Math.random() * 3 | 0) });
    add(1.3, { kind: 'pose', anim: 'roll', dur: rand(4, 7), say: Math.random() < 0.4 ? sp('roll') : null });
  } else if (isBun()) {   // 토끼: 깡총깡총, 빙키, 식빵, 세수, 오물오물
    add(2.5, { kind: 'pose', anim: 'loaf', dur: rand(6, 14) });
    add(1.5 * e, { kind: 'pose', anim: 'happy', dur: 1.6, say: Math.random() < 0.5 ? sp('binky') : null });
    add(1.5, { kind: 'pose', anim: 'groom', dur: rand(3, 5), say: Math.random() < 0.3 ? sp('groom') : null });
    add(1.5, { kind: 'pose', anim: 'eat', dur: rand(3, 5), say: Math.random() < 0.4 ? sp('nibble') : null });
  } else {
    add(0.5 * e, { kind: 'tailchase', dur: rand(2, 3) });
  }
  if (hourNow() >= 6 && hourNow() < 10) add(1, { kind: 'pose', anim: 'stretch', dur: 2.2, say: sp('morning') });
  add(0.6, { kind: 'pose', anim: 'shake', dur: 1.2, say: cat ? null : sp('shake') });
  const total = opts.reduce((s, o) => s + o[0], 0);
  let r = Math.random() * total;
  for (const [w, a] of opts) { if ((r -= w) <= 0) return { ...a, t: 0 }; }
  return { ...opts[0][1], t: 0 };
}

// ---------- 🧸 혼자놀기: 스스로 이것저것 하며 놀아요 ----------
let soloNext = 0, bfly = null;
function chooseSolo() {
  const b = bounds();
  const opts = [
    [3, () => ({ kind: 'butterfly', dur: rand(8, 12) })],
    [2.5, () => ({ kind: 'yarn', max: 4 + (Math.random() * 3 | 0), say: isCat() ? null : sp('solo_ball') })],
    [2, () => ({ kind: 'tailchase', dur: rand(2.6, 4) })],
    [2, () => ({ kind: 'zoomies', n: 4 + (Math.random() * 3 | 0), speed: 330 })],
    [1.5, () => ({ kind: 'pose', anim: 'roll', dur: rand(3, 5) })],
    [1.5, () => ({ kind: 'hopJoy', n: 4 })],
    [1, () => ({ kind: 'pose', anim: 'stretch', dur: 2.2 })],
    [1, () => ({ kind: 'pose', anim: 'shake', dur: 1.2 })],
    [1, () => ({ kind: 'pose', anim: 'sniff', dur: rand(2, 3) })],
    [1, () => ({ kind: 'walkTo', x: rand(b.x0, b.x1), y: rand(b.y0 + (b.y1 - b.y0) * 0.35, b.y1), speed: 120 })],
  ];
  const tot = opts.reduce((a, o) => a + o[0], 0);
  let r = Math.random() * tot;
  for (const [w, f] of opts) if ((r -= w) <= 0) return { ...f(), t: 0 };
  return { ...opts[0][1](), t: 0 };
}
function removeButterfly() { if (bfly) { bfly.el.remove(); bfly = null; } }

function runActivity(dt) {
  const a = activity;
  a.t += dt;
  switch (a.kind) {
    case 'walkTo':
      if (moveToward(a.x, a.y, a.speed, dt)) activity = null;
      break;
    case 'zoomies': {
      if (a.say && a.t < dt * 1.5) say(a.say, 1.5);
      if (!a.tx || moveToward(a.tx, a.ty, a.speed || 270, dt)) {
        if (a.n-- <= 0) { activity = { kind: 'pose', anim: 'happy', dur: 1.5, t: 0 }; break; }
        const b = bounds(); a.tx = rand(b.x0, b.x1); a.ty = rand(b.y0 + 150, b.y1);
      }
      break;
    }
    case 'hop':
      pet.anim = 'walk';
      if (!a.tx || moveToward(a.tx, a.ty, 90, dt)) {
        if (a.n-- <= 0) { activity = null; break; }
        a.tx = pet.x + rand(-60, 60); a.ty = clamp(pet.y + rand(-30, 30), bounds().y0, bounds().y1);
        float('❄', 'snow');
      }
      pet.hop = Math.abs(Math.sin(a.t * 8)) * 14;
      break;
    case 'butterfly': {       // 🦋 나비를 쫓아다니며 폴짝!
      const b = bounds();
      if (!bfly) {
        const el = document.createElement('div'); el.className = 'bfly'; el.textContent = '🦋'; fx.appendChild(el);
        bfly = { el, x: clamp(pet.x + rand(-120, 120), b.x0, b.x1), y: pet.y - 160, ph: rand(0, 6), vx: rand(-60, 60) };
        say(sp('solo_bfly'), 1.6);
      }
      bfly.ph += dt; bfly.vx += rand(-120, 120) * dt; bfly.vx = clamp(bfly.vx, -90, 90);
      bfly.x = clamp(bfly.x + bfly.vx * dt, b.x0, b.x1); if (bfly.x <= b.x0 || bfly.x >= b.x1) bfly.vx *= -1;
      const leaving = a.t > a.dur;
      bfly.y = leaving ? bfly.y - 160 * dt : clamp(pet.y - 150 + Math.sin(bfly.ph * 2.2) * 40, b.y0 - 140, b.y1 - 120);
      const [vx, vy] = toView(bfly.x, bfly.y);
      bfly.el.style.left = vx + 'px'; bfly.el.style.top = vy + 'px';
      bfly.el.style.transform = `translate(-50%,-50%) scaleX(${bfly.vx < 0 ? -1 : 1}) rotate(${Math.sin(bfly.ph * 14) * 12}deg)`;
      if (leaving) { pet.anim = 'sit'; faceUser(); if (bfly.y < -60) { removeButterfly(); activity = { kind: 'pose', anim: 'happy', dur: 1.4, t: 0 }; } break; }
      const dx = bfly.x - pet.x;
      if (Math.abs(dx) > 30) { moveToward(bfly.x - Math.sign(dx) * 20, clamp(pet.y + rand(-2, 2), b.y0, b.y1), 230, dt); a.jt = 0; }
      else {                                    // 바로 밑에서 폴짝 뛰어 잡으려고!
        a.jt = (a.jt || 0) + dt; pet.anim = isCat() ? 'bat' : 'happy'; pet.yawTarget = 0;
        pet.hop = Math.sin(Math.min(1, a.jt / 0.45) * Math.PI) * 60;
        if (a.jt > 0.6) { a.jt = 0; bfly.vx = rand(-90, 90); bfly.ph += 1; if (Math.random() < 0.3) float(pick(['✨', '💕']), 'heart'); }
      }
      break;
    }
    case 'hopJoy':            // 제자리에서 신나게 깡충깡충
      pet.anim = 'happy'; faceUser(); pet.hop = Math.abs(Math.sin(a.t * 7)) * 34;
      if (a.t > a.n * 0.45) activity = null;
      break;
    case 'pose':
      pet.anim = a.anim; pet.speed = 0;
      if (a.say && a.t < dt * 1.5) say(a.say, 3);
      if (a.anim === 'sleep' && (a.zt = (a.zt || 0) - dt) < 0) { float('z', 'zzz'); a.zt = 1.4; }
      if (a.anim !== 'sniff') faceUser();
      if (a.t > a.dur) activity = null;
      break;
    case 'called': {
      const [ox, oy] = ownerPoint();
      if (a.ignore) {   // 고양이는 가끔 못 들은 척
        pet.anim = 'loaf'; faceUser();
        if (a.t < dt * 1.5) say(t('ignore'), 2.2);
        if (a.t > 2.5) { activity = { kind: 'called', t: 0 }; say(t('ignoreOk'), 1.2); }
        break;
      }
      if (!a.arrived) {
        if (moveToward(ox, oy, isCat() ? 170 : 280, dt)) { a.arrived = true; a.t = 0; say(sp('arrived')); float('💕', 'heart', 3); }
      } else {
        pet.anim = 'happy'; faceUser();
        if (a.t > 3) activity = { kind: 'pose', anim: 'sit', dur: 4, t: 0 };
      }
      break;
    }
    case 'meal': {
      if (!a.started) { a.started = true; pet.foodLeft = 1; say(sp('meal', { meal: ctx.mealName || t('mealWord') }), 3); voice(2); }
      if (a.t < 3) { pet.anim = 'happy'; faceUser(); break; }
      if (a.t < 45) {
        pet.anim = 'eat'; pet.yawTarget = 0.35;
        pet.foodLeft = 1 - (a.t - 3) / 42;
        if ((a.nt = (a.nt || 0) - dt) < 0) { float(spick('yum'), 'yum'); a.nt = 1.6; }
        break;
      }
      if (a.t < 49) { pet.anim = 'happy'; if (!a.done) { a.done = true; say(sp('full')); } break; }
      activity = { kind: 'pose', anim: isCat() ? 'groom' : 'lie', dur: isCat() ? 8 : 25, t: 0, say: isCat() ? sp('groom') : null };
      break;
    }
    case 'video': {
      // 영상 볼 땐 구석으로 가서 조용히 → 잠
      // 휴대폰 사용 중(busy)엔 화면 옆 가장자리로 가서 몸을 반쯤 숨기고 쉬어요 (아이콘을 가리지 않게)
      const b = bounds();
      if (a.cx == null) {
        const right = pet.x > cfg.screenW / 2;
        if (a.busy) { a.cx = right ? cfg.screenW - 4 : 4; a.cy = clamp(cfg.screenH * 0.42, b.y0, b.y1); }
        else { a.cx = right ? b.x1 - 6 : b.x0 + 6; a.cy = b.y1 - 10; }
      }
      if (!a.arrived) {
        if (moveToward(a.cx, a.cy, a.busy ? 160 : 70, dt)) { a.arrived = true; a.t = 0; }
      } else {
        pet.anim = a.t < 12 ? (isCat() ? 'loaf' : 'lie') : 'sleep'; faceUser();
        if (pet.anim === 'sleep' && (a.zt = (a.zt || 0) - dt) < 0) { float('z', 'zzz'); a.zt = 1.8; }
      }
      break;
    }
    case 'dance':
      pet.anim = 'dance'; pet.speed = 0; faceUser();
      if ((a.nt = (a.nt || 0) - dt) < 0) { float(pick(['♪', '♫', '♬']), 'note'); a.nt = 0.9; }
      break;
    case 'tailchase': {
      // 제자리에서 빙글빙글 꼬리 쫓기
      pet.anim = 'tailchase'; pet.speed = 0;
      pet.yaw += dt * 7.5; pet.yawTarget = pet.yaw;
      if (a.t > a.dur * 0.55 && !a.said) { a.said = true; say(sp('tailGot'), 1.2); }
      if (a.t > a.dur) activity = { kind: 'pose', anim: 'lie', dur: 3, t: 0, say: sp('dizzy') };
      break;
    }
    case 'yarn': {
      const b = bounds();
      if (!a.init) {
        a.init = true; a.bats = 0; a.batT = 0;
        const dir = pet.x > cfg.screenW / 2 ? -1 : 1;
        Object.assign(yarn, { x: clamp(pet.x + dir * 60, b.x0, b.x1), y: clamp(pet.y + 6, b.y0, b.y1), vx: 0, vy: 0, size: 1, visible: true, fade: 0 });
        yarn.trail = [[yarn.x, yarn.y]];
        say(sp('yarnFound'), 1.5);
      }
      const dx = yarn.x - pet.x, dy = yarn.y - pet.y, d = Math.hypot(dx, dy);
      if (a.batT > 0) {                                   // 냥냥펀치!
        a.batT -= dt; pet.anim = 'bat'; pet.speed = 0; pet.yawTarget = Math.atan2(dx, dy);
        if (a.batT <= 0) {
          const ang = Math.atan2(dy, dx) + rand(-0.9, 0.9), sp = rand(150, 240);
          yarn.vx = Math.cos(ang) * sp; yarn.vy = Math.sin(ang) * sp * 0.6;
          yarn.size = Math.max(0.4, yarn.size - 0.1); a.bats++;
          if (Math.random() < 0.5) float(spick('bat'), 'yum');
        }
        break;
      }
      if (a.bats >= a.max) {
        yarn.fade = 0.001;
        activity = { kind: 'pose', anim: 'sit', dur: 3, t: 0, say: sp('yarnDone') };
        break;
      }
      if (d > 34 || Math.hypot(yarn.vx, yarn.vy) > 40) {
        const side = dx >= 0 ? -1 : 1;
        moveToward(yarn.x + side * 26, yarn.y - 2, a.bats ? 210 : 90, dt);
        if (a.t > 30) { yarn.fade = 0.001; activity = null; }
      } else { a.batT = 0.55; }
      break;
    }
    case 'treat': {
      const tr = a.target;
      if (!a.eating) {
        if (moveToward(tr.x, tr.y + 6, 280, dt)) { a.eating = true; a.t = 0; }
      } else {
        pet.anim = 'eat'; pet.noBowl = true;
        if (a.t > 0.8 && tr.el.isConnected) { tr.el.remove(); treats.splice(treats.indexOf(tr), 1); }
        if (a.t > 2.2) { pet.noBowl = false; activity = { kind: 'pose', anim: 'happy', dur: 1.8, t: 0, say: sp('treatYum') }; float('💕', 'heart', 2); }
      }
      break;
    }
    case 'bubbles': {
      const live = bubbles.filter((b) => b.delay <= 0);
      if (!live.length) {
        if (!bubbles.length) activity = { kind: 'pose', anim: 'happy', dur: 2, t: 0, say: sp('popped', { n: bubblePops }) };
        else { pet.anim = 'sit'; faceUser(); }
        break;
      }
      let best = live[0];
      for (const b of live) if (Math.abs(b.x - pet.x) + Math.abs(b.y - pet.y) < Math.abs(best.x - pet.x) + Math.abs(best.y - pet.y)) best = b;
      const headH = PX * model.height * pet.scale;
      const below = best.y + headH - 10;                   // 방울 바로 밑으로
      if (Math.abs(best.x - pet.x) > 18 || Math.abs(below - pet.y) > 70) moveToward(best.x, clamp(below, bounds().y0, bounds().y1), 240, dt);
      else {
        a.jt = (a.jt || 0) + dt; pet.anim = isCat() ? 'bat' : 'happy'; pet.hop = Math.sin(Math.min(1, a.jt / 0.35) * Math.PI) * 46;
        const [hx, hy] = [pet.x, pet.y - headH - pet.hop];
        if (Math.hypot(best.x - hx, best.y - hy) < best.r + 34 || a.jt > 0.5) { popBubble(best); a.jt = 0; }
      }
      break;
    }
    case 'quiz': {
      const tx = cfg.screenW / 2, ty = cfg.screenH - 150;
      if (a.react === 'celebrate') {            // 정답: 깡충깡충 뛰며 축하!
        pet.anim = 'happy'; faceUser(); pet.hop = Math.abs(Math.sin(a.t * 9)) * 46;
        if ((a.ft = (a.ft || 0) - dt) < 0) { float(pick(['⭐', '🎉', '💕', '✨']), 'heart'); a.ft = 0.25; }
      } else if (a.react === 'sulk') {          // 오답: 실망해서 뒤돌아 웅크리고 숨기
        pet.yawTarget = Math.PI; pet.anim = isCat() || isBun() ? 'loaf' : 'lie';
        if (a.hx == null) a.hx = clamp(pet.x + (pet.x > cfg.screenW / 2 ? 70 : -70), bounds().x0, bounds().x1);
        moveToward(a.hx, ty + 8, 90, dt); pet.anim = isCat() || isBun() ? 'loaf' : 'lie'; pet.yawTarget = Math.PI;
      } else if (moveToward(tx, ty, 200, dt)) { pet.anim = a.react || 'sit'; faceUser(); }
      if (a.reactT > 0 && (a.reactT -= dt) <= 0) { a.react = null; a.hx = null; }
      break;
    }
    case 'land':
      pet.anim = a.t < 0.6 ? 'happy' : 'sit';
      if (a.t > 2) activity = null;
      break;
    default: activity = null;
  }
}

// ---------- 놀이 모드 ----------
let fetchPhase = 'waiting', dropT = 0, followTarget = null, huntT = 0;
function playLogic(dt) {
  if (playSub === 'fetch') {
    if (fetchPhase === 'waiting') {
      if (!ball.free) return;
      const tx = ball.x, ty = ball.y + 50;
      if (Math.hypot(tx - pet.x, ty - pet.y) > 30) moveToward(tx, ty, 160, dt);
      else { pet.anim = isCat() ? 'hunt' : 'sit'; pet.yawTarget = Math.PI; }
    } else if (fetchPhase === 'chase') {
      if (isCat() && huntT < 0.5) { huntT += dt; pet.anim = 'hunt'; pet.yawTarget = Math.atan2(ball.x - pet.x, ball.y - pet.y); return; } // 엉덩이 씰룩 → 덮치기
      if (moveToward(ball.x, ball.y + 8, 330, dt) || (Math.hypot(ball.x - pet.x, ball.y - pet.y) < 26 && Math.hypot(ball.vx, ball.vy) < 260)) {
        if (isCat() && Math.random() < 0.45) {
          fetchPhase = 'snub'; dropT = 0; ball.vx = rand(-90, 90); ball.vy = rand(-60, 60);
          say(spick('snub')); meow(1);
        } else { fetchPhase = 'carry'; pet.holdingBall = true; ball.visible = false; ball.free = false; float('✨', 'heart'); }
      }
    } else if (fetchPhase === 'carry') {
      const [ox, oy] = ownerPoint();
      if (moveToward(ox, oy, 260, dt)) {
        fetchPhase = 'drop'; pet.holdingBall = false; ball.visible = true; ball.free = true;
        Object.assign(ball, { x: pet.x, y: pet.y + 26, vx: 0, vy: 0 });
        dropT = 0; say(spick('fetchBack')); voice(1); float('💕', 'heart', 2);
      }
    } else if (fetchPhase === 'drop' || fetchPhase === 'snub') {
      pet.anim = fetchPhase === 'snub' ? 'loaf' : 'happy'; faceUser(); dropT += dt;
      if (dropT > (fetchPhase === 'snub' ? 3 : 1.6)) fetchPhase = 'waiting';
    }
  } else if (playSub === 'exercise' && exercise.update(dt)) {
    activity = null;
  } else if (playSub === 'quiz' || playSub === 'exercise' || playSub === 'arcade') {
    if (activity && activity.kind === 'pose') { runActivity(dt); return; }
    if (!activity || activity.kind !== 'quiz') activity = { kind: 'quiz', t: 0 };
    runActivity(dt);
  } else if (playSub === 'solo') {
    if (activity && activity.kind === 'yarn' && activity.say && activity.t < dt * 1.5) say(activity.say, 1.6);
    if (activity) runActivity(dt);
    else if ((soloNext -= dt) <= 0) { activity = chooseSolo(); soloNext = rand(0.4, 1.2); }
    else { pet.anim = 'sit'; faceUser(); }
  } else if (playSub === 'tag') {
    if (pointerDown && lastTouch) {
      const dx = pet.x - lastTouch.x, dy = pet.y - 30 - lastTouch.y, d = Math.hypot(dx, dy);
      if (d < 260) {                                   // 술래잡기: 더 멀리서 알아채고 더 빨리 도망
        const b = bounds();
        let tx = pet.x + (dx / d) * 220, ty = pet.y + (dy / d) * 220;
        if (tx < b.x0 || tx > b.x1) tx = pet.x - (dx / d) * 40 + (Math.random() - 0.5) * 300;
        if (ty < b.y0 || ty > b.y1) ty = pet.y + (Math.random() - 0.5) * 300;
        moveToward(clamp(tx, b.x0, b.x1), clamp(ty, b.y0, b.y1), 520, dt);
        if (Math.random() < dt * 0.8) say(spick('tease'), 1);
        return;
      }
    }
    // 손가락이 멀어도 멈추지 않고 계속 이리저리 뛰어다녀요 (가끔 뒤돌아 약 올리기)
    if (!activity || activity.kind !== 'zoomies') activity = { kind: 'zoomies', n: 1e6, t: 0, speed: rand(360, 460) };
    if ((activity.tease = (activity.tease || rand(3, 6)) - dt) <= 0) { activity.tease = rand(4, 8); say(spick('tease'), 1); }
    runActivity(dt);
  } else {
    if (activity && (activity.kind === 'treat' || activity.kind === 'bubbles')) { runActivity(dt); return; }
    if (followTarget) {
      if (moveToward(followTarget[0], followTarget[1], 300, dt) && !pointerDown) {
        followTarget = null; activity = { kind: 'pose', anim: 'happy', dur: 1.4, t: 0 }; float('💕', 'heart');
      }
    } else if (activity) runActivity(dt);
    else if (now() - lastInput > 6) activity = chooseWander();
    else { pet.anim = 'sit'; faceUser(); }
  }
}

function updateYarn(dt) {
  if (!yarn.visible) return;
  if (yarn.fade > 0) {
    yarn.fade += dt;
    if (yarn.fade > 6) { yarn.visible = false; yarn.trail.length = 0; }
  }
  if (activity && activity.kind !== 'yarn' && yarn.fade === 0) yarn.fade = 0.001;   // 다른 일 하면 정리
  yarn.x += yarn.vx * dt; yarn.y += yarn.vy * dt;
  const f = Math.pow(0.12, dt); yarn.vx *= f; yarn.vy *= f;
  const b = bounds();
  if (yarn.x < b.x0 || yarn.x > b.x1) { yarn.vx *= -0.6; yarn.x = clamp(yarn.x, b.x0, b.x1); }
  if (yarn.y < b.y0 || yarn.y > b.y1) { yarn.vy *= -0.6; yarn.y = clamp(yarn.y, b.y0, b.y1); }
  const last = yarn.trail[yarn.trail.length - 1];
  if (!last || Math.hypot(yarn.x - last[0], yarn.y - last[1]) > 5) { yarn.trail.push([yarn.x, yarn.y]); if (yarn.trail.length > 260) yarn.trail.shift(); }
}
function drawYarn() {
  if (!yarn.visible || yarn.trail.length < 2) return;
  g2.save();
  g2.globalAlpha = yarn.fade > 0 ? Math.max(0, 1 - yarn.fade / 6) : 1;
  g2.strokeStyle = '#c8384a'; g2.lineWidth = 1.6; g2.lineCap = 'round'; g2.lineJoin = 'round';
  g2.beginPath();
  yarn.trail.forEach(([x, y], i) => {
    const [vx, vy] = toView(x, y + 4);
    const w = Math.sin(i * 0.9) * 3;            // 풀린 실이 구불구불
    i ? g2.lineTo(vx + w, vy + w * 0.5) : g2.moveTo(vx, vy);
  });
  g2.stroke(); g2.restore();
}

function placeEl(el, x, y) { const [vx, vy] = toView(x, y); el.style.left = vx + 'px'; el.style.top = vy + 'px'; }
function giveTreat() {
  const [ox, oy] = ownerPoint(), b = bounds();
  const t = { x: clamp(ox + rand(-90, 90), b.x0, b.x1), y: clamp(oy - rand(0, 80), b.y0, b.y1), el: document.createElement('div') };
  t.el.className = 'toy treat'; t.el.textContent = isBun() ? '🥕' : isCat() ? '🐟' : '🦴';
  fx.appendChild(t.el); treats.push(t);
  activity = { kind: 'treat', t: 0, target: t }; followTarget = null;
  say(sp('treatSee'), 1.4); voice(1);
}
function blowBubbles() {
  const [ox, oy] = ownerPoint();
  // 비눗방울: 더 많이 · 더 오래(약 25초) · 화면 전체로 넓게 퍼져 둥둥 떠다녀요
  for (let i = 0; i < 18; i++) {
    const r = rand(12, 26), el = document.createElement('div');
    el.className = 'toy bubble'; el.style.width = el.style.height = r * 2 + 'px';
    bubbles.push({ x: ox + rand(-40, 40), y: oy - rand(10, 50), vx: rand(-110, 110), vy: rand(-30, -12), r, el, ph: rand(0, 6), delay: i * 0.6, life: rand(11, 17) });
    fx.appendChild(el);
  }
  bubblePops = 0;
  activity = { kind: 'bubbles', t: 0 }; followTarget = null;
  say(sp('bubbleSee'), 1.4);
}
function popBubble(b) {
  b.el.classList.add('pop'); setTimeout(() => b.el.remove(), 250);
  bubbles.splice(bubbles.indexOf(b), 1); bubblePops++;
  const [vx, vy] = toView(b.x, b.y);
  const f = document.createElement('div'); f.className = 'float yum'; f.textContent = t('pop'); f.style.left = vx + 'px'; f.style.top = vy + 'px';
  fx.appendChild(f); setTimeout(() => f.remove(), 2000);
}
function updateToys(dt) {
  treats.forEach((t) => placeEl(t.el, t.x, t.y));
  for (const b of bubbles.slice()) {
    if (b.delay > 0) { b.delay -= dt; b.el.style.opacity = 0; continue; }
    b.el.style.opacity = 1;
    b.ph += dt * 1.6; b.vx *= Math.pow(0.6, dt);                       // 처음엔 넓게 퍼지고 점점 느긋하게
    b.x += (b.vx + Math.sin(b.ph) * 26) * dt; b.y += (b.vy + Math.cos(b.ph * 0.7) * 10) * dt;
    const bd = bounds();
    if (b.x < bd.x0 - 20 || b.x > bd.x1 + 20) { b.vx = -b.vx; b.x = clamp(b.x, bd.x0 - 20, bd.x1 + 20); }
    if (b.y < 110) b.vy = Math.abs(b.vy) * 0.6 + 4;                    // 위에 닿으면 살짝 내려와요
    if (b.y > bd.y1 - 40) b.vy = -Math.abs(b.vy) - 6;
    placeEl(b.el, b.x - b.r, b.y - b.r);
    if ((b.life -= dt) <= 0) { b.el.classList.add('pop'); setTimeout(() => b.el.remove(), 250); bubbles.splice(bubbles.indexOf(b), 1); }
  }
}

function updateBall(dt) {
  if (!ball.visible || !ball.free || ball.dragging) return;
  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  const f = Math.pow(0.35, dt);
  ball.vx *= f; ball.vy *= f;
  const r = 14, W = cfg.screenW, H = cfg.screenH;
  if (ball.x < r) { ball.x = r; ball.vx = Math.abs(ball.vx) * 0.7; }
  if (ball.x > W - r) { ball.x = W - r; ball.vx = -Math.abs(ball.vx) * 0.7; }
  if (ball.y < 120) { ball.y = 120; ball.vy = Math.abs(ball.vy) * 0.7; }
  if (ball.y > H - 130) { ball.y = H - 130; ball.vy = -Math.abs(ball.vy) * 0.7; }
}

// ---------- 휴대폰 사용 중 ----------
// 펫 밖을 누르면(=다른 앱·아이콘을 쓰는 중) 안드로이드가 Pet.userBusy() 를 불러요.
// 그동안 펫은 가장자리에서 쉬고, 창은 터치를 그대로 통과시켜서 아이콘이 먼저 눌려요.
// 펫을 두 번 톡톡 → 메뉴와 함께 깨어나요.
const BUSY_SEC = 20;
let busyUntil = 0, restOn = false, hitX = NaN, hitY = NaN;
function resting() {
  return cfg.mode === 'compact' && !cfg.preview && !party.on && !held &&
    (ctx.app === 'video' || now() < busyUntil);
}
function syncRest(on) {
  if (on !== restOn) { restOn = on; call('setRest', on); hitX = hitY = NaN; }
  if (!on) return;
  // 두 번 톡톡 받을 작은 영역: 화면에 보이는 몸통 위
  const hx = Math.round(clamp(pet.x, 26, cfg.screenW - 26)), hy = Math.round(pet.y - PX * 0.32 * pet.scale);
  if (!(Math.abs(hx - hitX) <= 2 && Math.abs(hy - hitY) <= 2)) { hitX = hx; hitY = hy; call('moveHit', hx, hy); }
}

// ---------- 터치 ----------
let pointerDown = false, press = null, lastTap = 0, held = false, petting = 0, heartT = 0;
function screenPt(e) {
  const raw = call('rawTouch');
  if (raw) { try { const r = JSON.parse(raw); if (r && r.x != null) return r; } catch (er) {} }
  return cfg.mode === 'compact' ? { x: e.clientX + winX, y: e.clientY + winY } : { x: e.clientX, y: e.clientY };
}
function hitPet(p) { return Math.hypot(p.x - pet.x, p.y - (pet.y - PX * 0.45 * pet.scale)) < PX * 0.62 * pet.scale; }

const stage = document.getElementById('touch');
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('#toolbar,#panel')) return;
  const p = screenPt(e);
  pointerDown = true; lastInput = now(); lastTouch = p;
  if (cfg.mode === 'full' && playSub === 'exercise' && exercise.tap(p)) return;   // 허들: 톡 → 점프! · 스키: 누른 쪽으로
  if (cfg.mode === 'full' && playSub === 'fetch' && ball.visible && ball.free && Math.hypot(p.x - ball.x, p.y - ball.y) < 46) {
    ball.dragging = true; ball.hist = [[now(), p.x, p.y]]; ball.vx = ball.vy = 0;
    fetchPhase = 'waiting';
    return;
  }
  if (hitPet(p)) {
    press = { t0: now(), x0: p.x, y0: p.y, lx: p.x, ly: p.y, path: 0, ox: pet.x - p.x, oy: pet.y - p.y };
    press.timer = setTimeout(() => {
      if (press && press.path < 14) { held = true; call('vibrate', 30); say(spick('held'), 1.5); }
    }, 420);
    return;
  }
  if (cfg.mode === 'full' && playSub === 'follow') { followTarget = [p.x, p.y + 30]; activity = null; }
});
stage.addEventListener('pointermove', (e) => {
  if (!pointerDown) return;
  const p = screenPt(e);
  lastTouch = p; lastInput = now();
  if (ball.dragging) {
    ball.x = p.x; ball.y = p.y; ball.hist.push([now(), p.x, p.y]);
    if (ball.hist.length > 6) ball.hist.shift();
    return;
  }
  if (press) {
    press.path += Math.hypot(p.x - press.lx, p.y - press.ly);
    press.lx = p.x; press.ly = p.y;
    if (held) {
      pet.x = clamp(p.x + press.ox, 30, cfg.screenW - 30);
      pet.y = clamp(p.y + press.oy, 100, cfg.screenH - 20);
    } else if (press.path > 40) {
      if (petting <= 0 && isCat()) purr(true);
      petting = 1.2; // 쓰다듬기 지속
    }
    return;
  }
  if (cfg.mode === 'full' && playSub === 'follow') followTarget = [p.x, p.y + 30];
  if (cfg.mode === 'full' && playSub === 'tag' && hitPet(p)) caught();
});
function endPointer() {
  if (!pointerDown) return;
  pointerDown = false;
  if (ball.dragging) {
    ball.dragging = false;
    const h = ball.hist, a = h[0], b = h[h.length - 1], dtt = Math.max(0.016, b[0] - a[0]);
    ball.vx = clamp((b[1] - a[1]) / dtt, -2600, 2600); ball.vy = clamp((b[2] - a[2]) / dtt, -2600, 2600);
    if (Math.hypot(ball.vx, ball.vy) > 250) { fetchPhase = 'chase'; huntT = 0; voice(1); say(sp('chase'), 1.2); }
    return;
  }
  if (press) {
    clearTimeout(press.timer);
    const quick = now() - press.t0 < 0.3 && press.path < 14;
    if (held) {
      held = false; activity = { kind: 'land', t: 0 }; say(sp('land'), 1.2);
    } else if (quick) {
      const t = now();
      if (t - lastTap < 0.35 && !cfg.preview) { setMode(cfg.mode === 'full' ? 'compact' : 'full'); lastTap = 0; }
      else {
        lastTap = t;
        if (cfg.mode === 'full' && playSub === 'tag') caught();
        else { activity = { kind: 'pose', anim: 'bark', dur: isCat() ? 0.9 : 0.8, t: 0 }; voice(1); say(spick('tap'), 1.2); }
      }
    }
    press = null;
  }
}
stage.addEventListener('pointerup', endPointer);
stage.addEventListener('pointercancel', endPointer);

function caught() {
  if (activity && activity.kind === 'pose' && activity.anim === 'happy') return;
  activity = { kind: 'pose', anim: 'happy', dur: 2, t: 0 };
  say(sp('caught')); voice(2); float('⭐', 'heart', 3); call('vibrate', 40);
}

// ---------- 메인 루프 ----------
let lastT = now(), accum = 0;
const beat = { last: 0, interval: 0.52, phase: 0, ext: 0 };

// ---------- 🎶 동요 댄스파티: 모든 펫이 나와서 함께 춤춰요 ----------
const songPlayer = createSongPlayer();
const party = { on: false, ending: false, pets: [], queue: [], song: null, beatN: 0, jump: 0, endT: 0 };
const partyBar = $('#partyBar');

// 노래마다 리더 동물이 맨 앞 가운데서 춤춰요. 내 펫은 리더가 아니면 줄 속에서 함께 춰요.
function partySlots(leader) {
  const keys = Object.keys(BREEDS).filter((k) => k !== leader);
  const W = cfg.screenW, H = cfg.screenH, rows = 3, perRow = Math.ceil(keys.length / rows);
  const y0 = Math.max(170, H * 0.36), y1 = H - 210;
  return keys.map((k, i) => {
    const r = Math.floor(i / perRow), c = i % perRow, n = Math.min(perRow, keys.length - r * perRow);
    const y = y0 + (y1 - y0) * (r / (rows - 1));
    const x = W * (0.5 + (c - (n - 1) / 2) * (0.86 / perRow)) + (r % 2 ? W * 0.03 : 0);
    return { key: k, tx: x, ty: y, s: 0.5 + r * 0.1 };
  }).concat([{ key: leader, tx: W / 2, ty: H - 175, s: 1, leader: true }]);
}
function clearPartyPets() {
  party.pets.forEach((pp) => { disposePet(pp); scene.remove(pp.sh); });
  party.pets = []; party.queue = [];
}
function startParty(song = SONGS[(Math.random() * SONGS.length) | 0]) {
  if (cfg.mode !== 'full') setMode('full');
  if (games.active) games.close();
  playSub = 'party';
  document.querySelectorAll('#toolbar button[data-sub]').forEach((b) => b.classList.remove('on'));
  ball.visible = false; followTarget = null; activity = null;
  // 주인공(리더)은 매번 랜덤! 바로 전 리더와는 다른 동물로 바뀌어요
  const prev = party.leader;
  const leader = pick(Object.keys(BREEDS).filter((k) => k !== prev));
  party.on = true; party.ending = false; party.song = song; party.beatN = 0; party.leader = leader;
  {
    clearPartyPets();
    const slots = partySlots(leader);
    party.mainSlot = slots.find((sl) => sl.key === cfg.breed);          // 내 펫 자리
    party.queue = slots.filter((sl) => sl.key !== cfg.breed).sort((x, y) => (y.leader ? 1 : 0) - (x.leader ? 1 : 0));   // 리더 먼저 등장
  }
  partyBar.classList.add('show');
  partyBar.querySelector('.pt-title').textContent = `${song.emoji} ${songTitle(song.id)}`;
  partyBar.querySelector('.pt-leader').textContent = t('leader', { breed: breedLabel(leader) });
  partyBar.querySelectorAll('[data-song]').forEach((b) => b.classList.toggle('on', b.dataset.song === song.id));
  say(t('partyStart'), 2.5);
  const songLen = song.notes.reduce((acc, n) => acc + n[1], 0);
  songPlayer.play(song, {
    loops: Math.max(3, Math.ceil(96 / songLen)),
    onBeat(b, spb) { party.beatN = b; beat.last = now(); beat.interval = spb; beat.ext = now(); if (b % 8 === 7) party.jump = spb * 0.9; },
    onEnd() { endParty(false); },
  });
}
function endParty(immediate) {
  if (!party.on) return;
  songPlayer.stop();
  party.ending = true; party.endT = immediate ? 1.0 : 3.0;
  partyBar.classList.remove('show');
  if (!immediate) { say(t('partyEnd'), 2.5); voice(2); float('🎉', 'heart', 3); }
}
function disposePet(obj) {
  scene.remove(obj.root);
  obj.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}
function updateParty(dt) {
  if (!party.on) return;
  // 한 프레임에 한 마리씩 등장 (버벅임 방지)
  if (party.queue.length && !party.ending) {
    const sl = party.queue.shift();
    const model2 = createPet(sl.key, { quality: 'party' });
    const root = new THREE.Group(), tl = new THREE.Group(); tl.rotation.x = 0.36; tl.add(model2.group); root.add(tl);
    const sh = new THREE.Mesh(shadow.geometry, shadow.material);
    scene.add(root); scene.add(sh);
    const fromLeft = sl.tx < cfg.screenW / 2;
    party.pets.push({ ...sl, model: model2, root, sh, x: fromLeft ? -50 : cfg.screenW + 50, y: sl.ty, yaw: 0, off: Math.random() * 0.15 });
  }
  if (party.jump > 0) party.jump -= dt;
  const t = now();
  for (const pp of party.pets) {
    let anim = 'dance', tx = pp.tx, ty = pp.ty, hop = 0;
    if (party.ending) {
      party.endT > 1.2 ? (anim = 'sit') : ((tx = pp.tx < cfg.screenW / 2 ? -80 : cfg.screenW + 80), (anim = 'run'));
    }
    const dx = tx - pp.x, dy = ty - pp.y, d = Math.hypot(dx, dy);
    if (d > 4) {
      const st = Math.min(d, 280 * dt); pp.x += (dx / d) * st; pp.y += (dy / d) * st;
      anim = 'run'; pp.yaw = Math.atan2(dx, dy);
    } else if (!party.ending) {
      pp.yaw = 0.35 + Math.sin(party.beatN * Math.PI / 2) * 0.55;          // 박자 맞춰 좌우로 몸 돌리기
      if (party.jump > 0) { hop = Math.sin((party.jump / (beat.interval * 0.9)) * Math.PI) * 26 * pp.s; anim = 'happy'; }
    } else pp.yaw = 0.3;
    pp.model.group.rotation.y = pp.yaw;
    pp.model.update(dt, anim, { beatPhase: (beat.phase + pp.off) % 1, night: false });
    const s = PX * pp.s * cfg.size;
    if (pp.leader && !party.ending && Math.random() < dt * 1.2) { const [vx, vy] = toView(pp.x, pp.y - s * 1.2); const f = document.createElement('div'); f.className = 'float note'; f.textContent = pick(['👑', '♪', '✨']); f.style.left = vx + 'px'; f.style.top = vy + 'px'; fx.appendChild(f); setTimeout(() => f.remove(), 2000); }
    pp.root.position.set(pp.x, -(pp.y - hop), pp.y * 1.2);
    pp.root.scale.setScalar(s);
    pp.sh.position.set(pp.x, -pp.y + 3, -300); pp.sh.scale.set(s * 0.6, s * 0.22, 1);
  }
  if (party.ending) {
    party.endT -= dt;
    if (party.endT <= 0) {
      clearPartyPets(); party.on = false; party.ending = false; party.mainSlot = null; party.song = null;
      if (playSub === 'party') setPlay('follow');
    }
  }
}
function partyMain(dt) {
  const ms = party.mainSlot || { tx: cfg.screenW / 2, ty: cfg.screenH - 175 };
  const tx = ms.tx, ty = ms.ty;
  if (!party.ending && !moveToward(tx, ty, 260, dt)) return;
  if (party.ending) { pet.anim = 'sit'; faceUser(); return; }
  pet.yawTarget = 0.35 + Math.sin(party.beatN * Math.PI / 2) * 0.55;
  if (party.jump > 0) { pet.anim = 'happy'; pet.hop = Math.sin((party.jump / (beat.interval * 0.9)) * Math.PI) * 34; }
  else pet.anim = 'dance';
  if (Math.random() < dt * 1.5) float(pick(['♪', '♫', '🎶']), 'note');
}

function brain(dt) {
  if (held) { pet.anim = 'held'; pet.yawTarget = 0.3; return; }
  if (petting > 0) {
    petting -= dt; pet.anim = 'pet'; pet.yawTarget = 0.3; activity = null;
    if ((heartT -= dt) < 0) { float(isCat() ? pick(['💕', '😽', '🎶']) : pick(['💕', '❤️', '💗']), 'heart'); heartT = 0.4; call('vibrate', 8); }
    if (petting <= 0) {
      purr(false);
      say(spick('pet'));
      activity = isCat() ? { kind: 'pose', anim: 'knead', dur: 2.5, t: 0 } : { kind: 'pose', anim: 'happy', dur: 1.5, t: 0 };
    }
    return;
  }
  if (activity && activity.kind === 'called') { runActivity(dt); return; }
  if (party.on) { partyMain(dt); return; }

  if (cfg.mode === 'full' && !cfg.preview) { playLogic(dt); return; }
  if (cfg.preview && cfg.mode === 'full' && (playSub !== 'follow' || followTarget || now() - lastInput < 6)) { playLogic(dt); return; }

  // 식사 시간
  if (ctx.mealNow && ctx.mealId && !ateMeals.has(ctx.mealId)) {
    if (!activity || activity.kind !== 'meal') activity = { kind: 'meal', t: 0 };
    runActivity(dt);
    if (activity && activity.kind !== 'meal') {
      ateMeals.add(ctx.mealId);
      try { localStorage.setItem('ateMeals', JSON.stringify([...ateMeals].slice(-10))); } catch (e) {}
    }
    return;
  }
  if (activity && activity.kind === 'meal') activity = null;

  // 영상 시청 중 · 휴대폰 사용 중 → 방해 안 되는 곳에서 쉬기
  if (resting()) {
    const busy = ctx.app !== 'video';
    if (!activity || activity.kind !== 'video' || activity.busy !== busy) activity = { kind: 'video', t: 0, busy };
    runActivity(dt); return;
  } else if (activity && activity.kind === 'video') {
    activity = activity.busy ? { kind: 'pose', anim: 'stretch', dur: 2, t: 0 } : { kind: 'pose', anim: 'stretch', dur: 2, t: 0, say: sp('video') };
  }

  // 음악 감상 중 → 춤
  if (ctx.app === 'music' || (ctx.musicPlaying && ctx.app !== 'video')) {
    if (!activity || activity.kind !== 'dance') { activity = { kind: 'dance', t: 0 }; say(sp('dance')); }
    runActivity(dt); return;
  } else if (activity && activity.kind === 'dance') activity = null;

  if (!activity) activity = chooseWander();
  runActivity(dt);
}

function updateBeat(t) {
  if (t - beat.ext > 2) {
    beat.interval = 60 / 115;
    if (t - beat.last > beat.interval) beat.last += beat.interval * Math.floor((t - beat.last) / beat.interval);
  }
  beat.phase = ((t - beat.last) / beat.interval) % 1;
}

function clearFx() { g2.clearRect(0, 0, WIN.w, WIN.h); }

function angleLerp(a, b, k) {
  const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * k;
}

let paused = false;
function frame() {
  requestAnimationFrame(frame);
  if (paused || !model) return;
  const t = now();
  let dt = Math.min(0.05, t - lastT);
  const calm = pet.anim === 'sleep' || pet.anim === 'lie' || pet.anim === 'loaf';
  accum += dt; lastT = t;
  if (calm && accum < 1 / 20) return;            // 배터리 절약
  dt = Math.min(0.1, accum); accum = 0;

  pet.hop = 0;
  brain(dt);
  updateParty(dt);
  updateBall(dt);
  updateYarn(dt);
  updateBeat(t);

  const quiet = resting();
  syncRest(quiet);
  const partyS = party.on && party.mainSlot ? party.mainSlot.s : 1;
  pet.scale += ((quiet ? 0.8 : 1) * cfg.size * partyS - pet.scale) * Math.min(1, dt * 3);
  pet.opacity += ((quiet ? 0.85 : 1) - pet.opacity) * Math.min(1, dt * 3);

  pet.yaw = angleLerp(pet.yaw, pet.yawTarget, 1 - Math.pow(0.002, dt));
  model.group.rotation.y = pet.yaw;
  const bedTime = !held && (pet.anim === 'sleep' || pet.anim === 'loaf' || pet.anim === 'lie');
  cushionRoot.visible = bedTime;
  if (bedTime) { cushionRoot.position.set(pet.x, -pet.y, pet.y * 1.2 - 70); cushionRoot.scale.setScalar(PX * pet.scale * (isCat() ? 0.85 : 1)); }
  model.update(dt, pet.anim, {
    wear: wear(), beatPhase: beat.phase, holdingBall: pet.holdingBall, foodLeft: pet.foodLeft, night: isNight(), runSpeed: pet.runSpeed, noBowl: pet.noBowl || (activity && activity.kind === 'pose'),
  });

  const lift = held ? 26 : pet.hop || 0;
  const s = PX * pet.scale;
  petRoot.position.set(pet.x, -(pet.y - lift), pet.y * 1.2);
  petRoot.scale.setScalar(s);
  shadow.position.set(pet.x, -pet.y + 3, -300);
  shadow.scale.set(s * 0.6 * (held ? 0.6 : 1), s * 0.22 * (held ? 0.6 : 1), 1);
  renderer.domElement.style.opacity = pet.opacity;

  ballMesh.visible = ball.visible;
  yarnMesh.visible = yarn.visible;
  if (yarn.visible) {
    const sz = 11 * yarn.size * (yarn.fade > 0 ? Math.max(0, 1 - yarn.fade / 6) : 1);
    yarnMesh.position.set(yarn.x, -yarn.y + sz * 0.3, yarn.y * 1.2 + 40); yarnMesh.scale.setScalar(Math.max(0.01, sz));
    yarnMesh.rotation.z -= yarn.vx * dt * 0.06; yarnMesh.rotation.x += yarn.vy * dt * 0.06;
  }
  if (ball.visible) {
    ballMesh.position.set(ball.x, -ball.y, ball.y * 1.2 + 60);
    ballMesh.scale.setScalar(isCat() ? 13 : 12);
    ballMesh.rotation.z -= ball.vx * dt * 0.05; ballMesh.rotation.x += ball.vy * dt * 0.05;
  }

  if (cfg.mode === 'compact') {
    const nx = Math.round(pet.x - WIN.w / 2), ny = Math.round(pet.y - WIN.h * 0.78);
    if (nx !== winX || ny !== winY) { winX = nx; winY = ny; call('moveWindow', winX, winY); }
    camera.left = winX; camera.right = winX + WIN.w; camera.top = -winY; camera.bottom = -(winY + WIN.h);
  } else {
    camera.left = 0; camera.right = WIN.w; camera.top = 0; camera.bottom = -WIN.h;
  }
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);

  const [hx, hy] = toView(...headPos());
  bubble.style.left = hx + 'px'; bubble.style.top = hy - 10 + 'px';
  if (bubbleT > 0 && (bubbleT -= dt) <= 0) bubble.classList.remove('show');
  clearFx();
  drawYarn();
  updateToys(dt);
}

// ---------- 목소리 (문제 읽어주기) ----------
function speak(text, lang = 'ko') {
  if (!cfg.sound) return;
  const code = lang === 'en' ? 'en-US' : ttsCode(lang);           // 선택한 언어로 읽어주기 (영어 단어는 영어로)
  if (bridge.speak) { call('speak', text, code); return; }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = code; u.rate = lang === 'en' ? 0.85 : 1.0; u.pitch = 1.15;
    speechSynthesis.speak(u);
  } catch (e) {}
}

// ---------- 공부놀이 ----------
const games = createGames({
  root: $('#quiz'), speak, petName: () => cfg.name,
  onOpen() { document.body.classList.add('quizzing'); },
  onClose(solo) {
    document.body.classList.remove('quizzing');
    if (solo && playSub === 'arcade') arcade.open();             // 가위바위보 끝 → 게임 메뉴로
    else if (playSub === 'quiz') { playSub = 'follow'; setPlay('follow'); }
  },
  onCorrect() { if (activity && activity.kind === 'quiz') { activity.react = 'celebrate'; activity.reactT = 1.6; activity.t = 0; } voice(2); say(spick('cheer'), 1.5); float(pick(['⭐', '🎉', '💕']), 'heart', 3); call('vibrate', 20); },
  onWrong() { if (activity && activity.kind === 'quiz') { activity.react = 'sulk'; activity.reactT = 2.0; activity.hx = null; } say(spick('sulk'), 1.8); },
  onFinish(n) { if (activity && activity.kind === 'quiz') { activity.react = 'dance'; activity.reactT = 4; } voice(2); float('🏆', 'heart', 3); },
  onRps(res) {   // 가위바위보 결과에 따라 반응
    if (activity && activity.kind === 'quiz') { activity.react = res === 'lose' ? 'celebrate' : res === 'win' ? 'sulk' : 'sit'; activity.reactT = res === 'win' ? 1.8 : 1.5; activity.t = 0; activity.hx = null; }
    if (res === 'lose') { voice(2); float('✌️', 'heart'); say(sp('rpsPetWin'), 1.5); }
    else if (res === 'win') { float('💕', 'heart', 2); say(sp('rpsPetLose'), 1.5); }
    else say(t('rpsDraw'), 1.2);
  },
});

// ---------- 🏋️ 운동시키기 · 🎮 게임 ----------
function petReact(kind, dur) {
  if (!activity || activity.kind !== 'quiz') activity = { kind: 'quiz', t: 0 };
  activity.react = kind; activity.reactT = dur; activity.t = 0; activity.hx = null;
}
const exercise = createExercise({
  scene, root: $('#exercise'), back: $('#exBack'), front: $('#exFront'), pet, fx,
  screen: () => ({ W: cfg.screenW, H: cfg.screenH }), PX: () => PX, size: () => pet.scale,
  say, voice, float, toView, vibrate: (ms) => call('vibrate', ms),
  wear(part) { model && model.setOutfit({ ...cfg.outfit, ...part }); },
  breed: () => cfg.breed,
  hidePet(h, height) { if (model) model.group.visible = !h; headH = h ? height : null; },
  unwear() { model && model.setOutfit(cfg.outfit); },
  beatPhase: () => beat.phase,
  playMusic(song, onBeat, onEnd) {
    songPlayer.play(song, { loops: 2, onBeat(b, spb) { beat.last = now(); beat.interval = spb; beat.ext = now(); onBeat(b); }, onEnd });
  },
  stopMusic() { songPlayer.stop(); },
  splashSound: sfx.splash, jumpSound: sfx.jump, bumpSound: sfx.bump,
  onOpen() { document.body.classList.add('quizzing', 'exercising'); },
  onClose() { document.body.classList.remove('quizzing', 'exercising'); pet.runSpeed = 1; if (playSub === 'exercise') setPlay('follow'); },
  onFinish() { activity = { kind: 'pose', anim: 'lie', dur: 4, t: 0 }; voice(2); float('🏅', 'heart', 3); call('vibrate', 30); },
});
const arcade = createArcade({
  root: $('#arcade'),
  openRps() { games.openGame('rps'); },
  onOpen() { document.body.classList.add('quizzing'); },
  onClose() { document.body.classList.remove('quizzing'); if (playSub === 'arcade') setPlay('follow'); },
  onGood(msg, big) { petReact('celebrate', big ? 2 : 1.3); voice(2); say(msg || spick('cheer'), 1.5); float(pick(['⭐', '🎉', '💕']), 'heart', big ? 3 : 1); call('vibrate', 20); },
  onSmall() { float(pick(['👍', '✨']), 'heart'); },
  onBad() { petReact('sulk', 1.8); say(spick('sulk'), 1.6); },
});

// ---------- 외부(안드로이드)에서 부르는 API ----------
window.Pet = {
  init(c) {
    if (typeof c === 'string') c = JSON.parse(c);
    Object.assign(cfg, c);
    Pet.setLang(cfg.lang || getLang());
    cfg.outfit = { ...DEFAULT_OUTFIT, ...(cfg.outfit || {}) };
    pet.scale = cfg.size;
    resize();
    buildPet();
    const b = bounds();
    pet.x = cfg.screenW * 0.7; pet.y = clamp(cfg.screenH * 0.75, b.y0, b.y1);
    document.body.classList.toggle('full', cfg.mode === 'full');
    if (cfg.preview) setPlay('follow');
    renderSoundBtn();
    setTimeout(() => { say(sp('hello'), 3); voice(1); }, 600);
  },
  setContext(c) { if (typeof c === 'string') c = JSON.parse(c); Object.assign(ctx, c); },
  setScreen(w, h) { cfg.screenW = w; cfg.screenH = h; const b = bounds(); pet.x = clamp(pet.x, b.x0, b.x1); pet.y = clamp(pet.y, b.y0, b.y1); },
  setMode, setPlay,
  setBreed(k) { cfg.breed = k; buildPet(); setPlay(playSub); },
  setOutfit(o) { if (typeof o === 'string') o = JSON.parse(o); cfg.outfit = { ...DEFAULT_OUTFIT, ...o }; model && model.setOutfit(cfg.outfit); },
  setName(n) { cfg.name = n; },
  setSize(v) { cfg.size = +v || 1; },   // 성장 단계 (크기는 천천히 바뀌어요)
  mood(kind, text) {                    // 성장 · 스크린 타임 소식 (iOS)
    if (text) say(String(text), 4);
    if (kind === 'happy') { float('💕', 'heart', 3); voice(2); call('vibrate', 30); }
    else if (kind === 'sad') float('💧', 'heart', 1);
    else if (kind === 'sleep') float('💤', 'heart', 2);
  },
  setLang(code) {                       // 메뉴 · 말풍선 · 놀이를 선택한 언어로
    setLang(code); cfg.lang = getLang();
    applyI18n(document, { name: cfg.name });
    if (partyBar) partyBar.querySelector('.pt-songs').innerHTML = SONGS.map((s) => `<button data-song="${s.id}" class="${party.song?.id === s.id ? 'on' : ''}">${s.emoji} ${songTitle(s.id)}</button>`).join('');
    const fetchBtn = document.querySelector('#toolbar button[data-sub=fetch]'); if (fetchBtn) fetchBtn.textContent = sp('fetch');
    if (games.active) games.open();
    if (exercise.active && !exercise.running) exercise.open();
    if (arcade.active) arcade.open();
    $('#hint').textContent = { fetch: t('hintFetch'), tag: t('hintTag'), solo: t('solo') }[playSub] || (['quiz', 'exercise', 'arcade'].includes(playSub) ? t('hintQuiz', { name: cfg.name }) : t('hintFollow'));
    if (party.on && party.song) { partyBar.querySelector('.pt-title').textContent = `${party.song.emoji} ${songTitle(party.song.id)}`; partyBar.querySelector('.pt-leader').textContent = t('leader', { breed: breedLabel(party.leader) }); }
  },
  userBusy() { if (cfg.mode === 'compact') busyUntil = now() + BUSY_SEC; },
  wake() { busyUntil = 0; activity = null; setMode('full'); },
  setSound(on) { cfg.sound = !!on; if (!on) purr(false); renderSoundBtn(); },
  say,
  called() {
    activity = { kind: 'called', t: 0, ignore: isCat() && Math.random() < 0.35 };
    voice(2); if (!activity.ignore) say(sp('called'), 1.6);
  },
  beat() {
    const t = now(), iv = t - beat.last;
    if (iv > 0.25 && iv < 1.2) beat.interval = beat.interval * 0.7 + iv * 0.3;
    beat.last = t; beat.ext = t;
  },
  pause(p) { paused = !!p; lastT = now(); },
  act(kind) {   // 미리보기·테스트용: 혼자 놀기 바로 시키기
    if (kind === 'tailchase') activity = { kind: 'tailchase', t: 0, dur: 3.6 };
    else if (kind === 'yarn') activity = { kind: 'yarn', t: 0, max: 5 };
    else if (kind === 'butterfly') activity = { kind: 'butterfly', t: 0, dur: 10 };
    else activity = { kind: 'pose', anim: kind, dur: 5, t: 0 };
    lastInput = now() - 10; followTarget = null;
  },
  party: { start: (i) => startParty(SONGS[i ?? 0]), stop: () => endParty(true), get count() { return party.pets.length; } },
  get exercise() { return exercise; },
  get arcade() { return arcade; },
  debug() { return { pet: { ...pet }, ctx: { ...ctx }, cfg: { ...cfg }, activity, playSub, fetchPhase, ball: { x: ball.x, y: ball.y, free: ball.free } }; },
};

document.querySelectorAll('#toolbar button[data-sub]').forEach((b) => b.addEventListener('click', () => setPlay(b.dataset.sub)));

// ---------- 🌐 언어: 메인 메뉴에서 바로 바꿔요 ----------
const langBtn = $('#toolbar [data-lang]');
const langPop = document.createElement('div'); langPop.id = 'langPop'; document.body.appendChild(langPop);
function openLangPop() {
  langPop.innerHTML = `<div class="lp-top"><b>${t('language')}</b><button class="lp-x">✕</button></div><div class="lp-list">` +
    LANGS.map(([c, n]) => `<button data-c="${c}" class="${c === getLang() ? 'on' : ''}">${n}</button>`).join('') + '</div>';
  langPop.classList.add('show'); langBtn && langBtn.classList.add('on');
  langPop.querySelector('.lp-x').onclick = closeLangPop;
  langPop.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
    const c = b.dataset.c;
    Pet.setLang(c);
    call('setLang', c);                                         // 앱 설정에도 저장 (알림 · 음성 인식 언어)
    try { localStorage.setItem('pvLang', c); } catch (e) {}
    window.dispatchEvent(new CustomEvent('petlang', { detail: c }));
    closeLangPop();
  }));
}
function closeLangPop() { langPop.classList.remove('show'); langBtn && langBtn.classList.remove('on'); }
if (langBtn) langBtn.onclick = () => (langPop.classList.contains('show') ? closeLangPop() : openLangPop());
const partyBtn = $('#toolbar [data-party]');
if (partyBtn) partyBtn.addEventListener('click', () => startParty());
if (partyBar) {
  const songsEl = partyBar.querySelector('.pt-songs');
  songsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-song]'); if (b) startParty(SONGS.find((s) => s.id === b.dataset.song)); });
  partyBar.querySelector('.pt-x').addEventListener('click', () => endParty(true));
}
document.querySelectorAll('#toolbar button[data-toy]').forEach((b) => b.addEventListener('click', () => {
  if (playSub !== 'follow') setPlay('follow');
  b.dataset.toy === 'treat' ? giveTreat() : blowBubbles();
}));
const setupBtn = $('#openSetup');
if (setupBtn) setupBtn.addEventListener('click', () => { setMode('compact'); call('openSetup'); });
const closeBtn = $('#closePlay');
if (closeBtn) closeBtn.addEventListener('click', () => setMode('compact'));

// ---------- 🔊 소리 켜기/끄기 · ⏻ 종료 (메인 메뉴) ----------
const soundBtn = $('#soundBtn');
function renderSoundBtn() { if (soundBtn) { soundBtn.textContent = (cfg.sound ? '🔊 ' : '🔇 ') + t('sound'); soundBtn.classList.toggle('off', !cfg.sound); } }
if (soundBtn) soundBtn.addEventListener('click', () => {
  Pet.setSound(!cfg.sound);
  call('setSound', cfg.sound);                                  // 앱 설정에도 저장
  if (cfg.sound) voice(1);
});
window.addEventListener('petlang', renderSoundBtn);
const quitBtn = $('#quitApp');
if (quitBtn) quitBtn.addEventListener('click', () => { float('👋', 'heart', 2); setTimeout(() => call('quit'), 300); });
renderSoundBtn();

resize();
requestAnimationFrame(frame);
call('ready');
window.dispatchEvent(new Event('pet-ready'));
