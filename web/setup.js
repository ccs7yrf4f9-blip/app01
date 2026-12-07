import * as THREE from './three.module.min.js';
import { createPet, BREEDS, OUTFITS, COLORS, DEFAULT_OUTFIT, setupEnvironment } from './animal.js';
import { LANGS, t, setLang, getLang, detectLang, applyI18n, breedLabel, breedDesc, outfitName } from './i18n.js';

const $ = (s) => document.querySelector(s);
const B = window.SetupBridge || {
  // 브라우저 테스트용 대체
  getState: () => { try { return localStorage.getItem('mungState') || '{}'; } catch (e) { return '{}'; } },
  save: (j) => { try { localStorage.setItem('mungState', j); } catch (e) {} },
  getPerms: () => '{}', request: () => {}, start: () => {}, stop: () => {}, isRunning: () => false, close: () => history.back(),
};

const state = Object.assign({ breed: 'pomeranian', name: '', size: 1,
  meals: ['08:00', '12:30', '19:00'], outfit: { ...DEFAULT_OUTFIT } }, JSON.parse(B.getState() || '{}'));
state.outfit = { ...DEFAULT_OUTFIT, ...(state.outfit || {}) };
const save = () => B.save(JSON.stringify(state));

// ---------- 언어 ----------
if (!state.lang) state.lang = detectLang();
setLang(state.lang);
// (언어는 펫 화면 아래 메인 메뉴의 🌐 언어 에서 바꿔요 — 처음에는 휴대폰 언어를 따라가요)

// ---------- 위쪽 ✓ 확인 / ✕ 나가기 ----------
const snapshot = JSON.stringify(state);                 // 들어올 때 모습
$('#okBtn').onclick = () => {                           // 그대로 저장하고 닫기 (아직 안 켰으면 펫 켜기)
  save();
  if (!B.isRunning()) $('#go').click(); else B.close && B.close();
};
$('#exitBtn').onclick = () => {                         // 바꾼 것은 되돌리고 닫기
  B.save(snapshot);
  B.close && B.close();
};

// ---------- 3D 미리보기 ----------
const wrap = $('#stageWrap');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
wrap.prepend(renderer.domElement);
const scene = new THREE.Scene();
setupEnvironment(renderer, scene);
const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
cam.position.set(0, 0.85, 3.3); cam.lookAt(0, 0.42, 0);
const turn = new THREE.Group(); scene.add(turn);
const sc = document.createElement('canvas'); sc.width = sc.height = 64;
{ const g = sc.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(90,50,20,.35)'); gr.addColorStop(1, 'rgba(90,50,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

const species = () => BREEDS[state.breed].species;
let model = null, anim = 'happy', animT = 0, spin = 0.5, drag = null;
const list = () => Object.keys(BREEDS).filter((k) => BREEDS[k].species === species());

function show(key) {
  state.breed = key;
  if (model) turn.remove(model.group);
  model = createPet(key, { quality: 'high', outfit: state.outfit });
  turn.add(model.group);
  anim = 'bark'; animT = 0;
  const b = BREEDS[key], ks = list(), i = ks.indexOf(key);
  $('#breedName').textContent = breedLabel(key);
  $('#breedDesc').textContent = breedDesc(key);
  $('#dots').innerHTML = ks.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
  document.querySelectorAll('#species button').forEach((x) => x.classList.toggle('on', x.dataset.s === b.species));
  save();
}
const step = (d) => { const ks = list(); show(ks[(ks.indexOf(state.breed) + d + ks.length) % ks.length]); };
$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);
document.querySelectorAll('#species button').forEach((b) => (b.onclick = () => {
  if (b.dataset.s !== species()) show(Object.keys(BREEDS).find((k) => BREEDS[k].species === b.dataset.s));
}));
wrap.addEventListener('pointerdown', (e) => { if (!e.target.closest('.arrow')) drag = { x: e.clientX, s: spin, moved: 0 }; });
addEventListener('pointermove', (e) => { if (drag) { spin = drag.s + (e.clientX - drag.x) * 0.012; drag.moved = Math.abs(e.clientX - drag.x); } });
addEventListener('pointerup', () => { if (drag && drag.moved < 6) { anim = 'pet'; animT = 0; } drag = null; });

let last = performance.now();
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  const w = wrap.clientWidth, h = wrap.clientHeight;
  if (renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  animT += dt;
  if (animT > 3) {
    const seq = species() === 'cat' ? ['idle', 'sit', 'groom', 'loaf', 'happy', 'walk'] : species() === 'rabbit' ? ['idle', 'happy', 'groom', 'loaf', 'walk', 'eat'] : ['happy', 'sit', 'idle', 'dance', 'sit', 'walk'];
    anim = seq[(Math.random() * seq.length) | 0]; animT = 0;
  }
  if (!drag) spin += (0.5 + Math.sin(now / 2200) * 0.5 - spin) * dt * 1.2;
  turn.rotation.y = spin;
  model && model.update(dt, anim, { beatPhase: (now / 520) % 1 });
  renderer.render(scene, cam);
}

// ---------- 옷장 ----------
const SLOT_LABEL = { hat: 'slotHat', top: 'slotTop', neck: 'slotNeck', face: 'slotFace' };
let slot = 'hat';
function renderWardrobe() {
  $('#slots').innerHTML = Object.keys(OUTFITS).map((s) => `<button data-s="${s}" class="${s === slot ? 'on' : ''}">${t(SLOT_LABEL[s])}</button>`).join('');
  $('#slots').querySelectorAll('button').forEach((b) => (b.onclick = () => { slot = b.dataset.s; renderWardrobe(); }));
  $('#items').innerHTML = OUTFITS[slot].map(([v]) => `<button data-v="${v}" class="${state.outfit[slot] === v ? 'on' : ''}">${outfitName(slot, v)}</button>`).join('');
  $('#items').querySelectorAll('button').forEach((b) => (b.onclick = () => { state.outfit[slot] = b.dataset.v; applyOutfit(); }));
  const ck = slot + 'Color';
  const v = state.outfit[slot];
  const hasColor = slot !== 'face' && v !== 'none' && v !== 'crown' && v !== 'santa';
  $('#swatches').innerHTML = hasColor ? COLORS.map((c) => `<button data-c="${c}" style="background:${c}" class="${state.outfit[ck] === c ? 'on' : ''}"></button>`).join('') : '';
  $('#swatches').querySelectorAll('button').forEach((b) => (b.onclick = () => { state.outfit[ck] = b.dataset.c; applyOutfit(); }));
}
function applyOutfit() { model && model.setOutfit(state.outfit); anim = 'happy'; animT = 0; renderWardrobe(); save(); }

// ---------- 폼 ----------
$('#name').value = state.name;
$('#name').oninput = (e) => { state.name = e.target.value.trim(); save(); };
document.querySelectorAll('#size button').forEach((b) => {
  b.classList.toggle('on', +b.dataset.v === +state.size);
  b.onclick = () => { state.size = +b.dataset.v; document.querySelectorAll('#size button').forEach((x) => x.classList.toggle('on', x === b)); save(); };
});
[0, 1, 2].forEach((i) => { const el = $('#m' + i); el.value = state.meals[i]; el.onchange = () => { state.meals[i] = el.value; save(); }; });
// 필요한 권한은 '다른 앱 위에 표시' 하나뿐이에요 (사용 기록 · 알림 · 마이크는 쓰지 않아요)
const ask = (k) => B.request(k);
const PERMS = [['overlay', 'pOverlay']];
let lastPerms = {};
function renderPerms(p) {
  if (typeof p === 'string') p = JSON.parse(p || '{}');
  lastPerms = p;
  $('#perms').innerHTML = `<h2>${t('perms')}</h2>` + PERMS.map(([k, key]) =>
    `<div class="row perm ${p[k] ? 'ok' : ''}"><div><b>${t(key)}</b><small>${t(key + 'D')}</small></div><button data-k="${k}">${p[k] ? t('allowed') : t('allow')}</button></div>`).join('');
  $('#perms').querySelectorAll('button').forEach((b) => (b.onclick = () => ask(b.dataset.k)));
}
window.onPerms = renderPerms;
let running = false;
function renderRun(r) {
  running = !!r;
  $('#go').textContent = r ? t('stopRun') : t('start');
  $('#go').classList.toggle('stop', !!r);
}
window.onRunning = renderRun;
$('#go').onclick = () => {
  if (B.isRunning()) { B.stop(); renderRun(false); return; }
  if (!state.name) { state.name = (getLang() === 'ko' ? { cat: '나비', rabbit: '토토' }[species()] || '몽이' : { cat: 'Luna', rabbit: 'Coco' }[species()] || 'Max'); $('#name').value = state.name; save(); }
  B.start();
};

function renderAll() {
  applyI18n(document);
  $('#name').placeholder = getLang() === 'ko' ? '예: 몽이' : 'Max';
  show(state.breed); renderWardrobe(); renderPerms(lastPerms); renderRun(running);
}
renderPerms(B.getPerms());
applyI18n(document);
$('#name').placeholder = getLang() === 'ko' ? '예: 몽이' : 'Max';
renderRun(B.isRunning());
renderWardrobe();
show(BREEDS[state.breed] ? state.breed : 'pomeranian');
loop();
