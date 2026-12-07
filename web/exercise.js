// exercise.js — 운동시키기: 런닝머신 · 허들 · 수영 · 에어로빅
// pet.js 가 넘겨준 api 로 반려동물을 직접 움직이고, 3D 기구(런닝머신 · 허들)와 수영장을 그려요.
import * as THREE from './three.module.min.js';
import { t } from './i18n.js';
import { SONGS } from './party.js';
import { createAnthro } from './animal.js';

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const TILT = 0.36;

function stripeTexture(c1, c2, n = 8, vertical = false) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const g = cv.getContext('2d');
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c2 : c1; vertical ? g.fillRect(0, (i * 128) / n, 128, 128 / n) : g.fillRect((i * 128) / n, 0, 128 / n, 128); }
  const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

// 🥋 품새 순서 · 띠
const FORM = ['bow', 'ready', 'turnL', 'block', 'punch', 'turnR', 'block', 'punch', 'front', 'kick', 'punch', 'turnB', 'block', 'kick', 'punch', 'kihap', 'front', 'bow'];
const BELTS = [['⬜', '#f5f5f5'], ['🟨', '#f2c94c'], ['🟩', '#3fa34d'], ['🟦', '#2f6fd6'], ['🟥', '#d93b3b'], ['⬛', '#1b1b1b']];

// ---------- 3D 기구 ----------
function makeSkis() {          // 스키 두 짝 + 폴: 앞코가 살짝 들린 빨간 스키
  const g = new THREE.Group();
  const red = new THREE.MeshPhysicalMaterial({ color: 0xe53935, roughness: 0.3, clearcoat: 1 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.8, roughness: 0.3 });
  [-1, 1].forEach((sd) => {
    const geo = new THREE.BoxGeometry(0.09, 0.025, 1.15, 1, 1, 12), pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) { const z = pa.getZ(i); if (z > 0.38) pa.setY(i, pa.getY(i) + (z - 0.38) * (z - 0.38) * 1.6); }
    geo.computeVertexNormals();
    const ski = new THREE.Mesh(geo, red); ski.position.set(sd * 0.11, 0.015, 0.05); g.add(ski);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 8), metal); pole.position.set(sd * 0.34, 0.33, 0.12); pole.rotation.x = -0.35; pole.rotation.z = sd * 0.12; g.add(pole);
    const basket = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 14), new THREE.MeshStandardMaterial({ color: 0x222222 })); basket.rotation.x = Math.PI / 2; basket.position.set(sd * 0.38, 0.0, 0.25); g.add(basket);
  });
  return g;
}
function makeTreadmill() {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x2f3440, roughness: 0.5, metalness: 0.3 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.25, metalness: 0.9 });
  const beltTex = stripeTexture('#22252b', '#3a3f48', 12); beltTex.repeat.set(3, 1);
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 1.05), dark); base.position.y = 0.08;
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.82), new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.9 }));
  belt.rotation.x = -Math.PI / 2; belt.position.y = 0.165;
  g.add(base, belt);
  [-1, 1].forEach((sd) => {   // 손잡이 · 기둥
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 10), metal); post.position.set(1.15, 0.6, sd * 0.5); post.rotation.z = 0.25; g.add(post);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 10), metal); rail.rotation.z = Math.PI / 2; rail.position.set(0.78, 1.05, sd * 0.5); g.add(rail);
  });
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const screenTex = new THREE.CanvasTexture(cv); screenTex.colorSpace = THREE.SRGBColorSpace;
  const con = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.9), dark); con.position.set(1.3, 1.12, 0); con.rotation.z = 0.35;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.36), new THREE.MeshBasicMaterial({ map: screenTex }));
  scr.position.set(1.22, 1.16, 0.2); scr.rotation.set(-0.2, -0.75, 0);
  g.add(con, scr);
  g.userData = { beltTex, screen: { cv, tex: screenTex }, top: 0.165 };
  return g;
}
function makeHurdle() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.6 });
  const barTex = stripeTexture('#e53935', '#ffffff', 6); barTex.repeat.set(1, 1);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.0), new THREE.MeshStandardMaterial({ map: barTex })); bar.position.y = 0.55;
  g.add(bar);
  [-1, 1].forEach((sd) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.58, 0.05), white); post.position.set(0, 0.29, sd * 0.48); g.add(post);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.06), white); foot.position.set(-0.15, 0.02, sd * 0.48); g.add(foot);
  });
  const o = new THREE.Group(); g.rotation.y = 0.75; o.add(g);   // 살짝 비스듬히 → 화면에서 잘 보여요
  return o;
}
function makeTrack(len) {
  const g = new THREE.Group();
  const tx = stripeTexture('#d9573b', '#cf4e33', 20); tx.repeat.set(len / 2, 1);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.4), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 }));
  lane.rotation.x = -Math.PI / 2;
  const lineM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.7, 0.7].forEach((z) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.04), lineM); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.003, z); g.add(l); });
  g.add(lane); g.userData.tex = tx;
  return g;
}

export function createExercise(api) {
  const { scene, root, back, front, pet } = api;
  let kind = null, st = null, props = [], musicOn = false;

  root.innerHTML = '<div class="ex-card"></div>';
  const card = root.querySelector('.ex-card');
  const $ = (s) => card.querySelector(s);

  const holder = (obj) => { const r = new THREE.Group(), tl = new THREE.Group(); tl.rotation.x = TILT; tl.add(obj); r.add(tl); scene.add(r); props.push(r); return r; };
  function clearProps() {
    props.forEach((p) => { scene.remove(p); p.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); });
    props = []; back.innerHTML = ''; front.innerHTML = '';
  }

  // ---------- 메뉴 ----------
  function open() {
    root.classList.add('show'); api.onOpen();
    menu();
  }
  function menu() {
    stopKind();
    card.innerHTML = `
      <div class="ex-top"><button class="ex-x">✕</button><b>${t('ex_title')}</b><span></span></div>
      <div class="ex-menu">
        ${['tread', 'hurdle', 'swim', 'aero', 'ski', 'tkd'].map((k) => `<button data-k="${k}"><b>${t('ex_' + k)}</b><small>${t('ex_' + k + 'D')}</small></button>`).join('')}
      </div>`;
    $('.ex-x').onclick = close;
    card.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => start(b.dataset.k)));
  }
  function close() { stopKind(); root.classList.remove('show'); api.onClose(); }

  function shell(title, controls) {
    card.innerHTML = `
      <div class="ex-top"><button class="ex-x">◀</button><b>${title}</b><button class="ex-fin">${t('btn_finish')}</button></div>
      <div class="ex-stats"></div>
      <div class="ex-ctrl">${controls}</div>`;
    $('.ex-x').onclick = menu;
    $('.ex-fin').onclick = finish;
  }
  function stats(items) { $('.ex-stats').innerHTML = items.map(([k, v]) => `<div><small>${t(k)}</small><b>${v}</b></div>`).join(''); }

  // ---------- 시작 ----------
  function start(k) {
    stopKind();
    kind = k;
    const { W, H } = api.screen();
    st = { t: 0, kcal: 0, tiredT: 0 };
    api.say(t('exStart'), 1.6); api.voice(1);
    if (k === 'tread') {
      shell(t('ex_tread'), `<button data-a="slower">${t('btn_slower')}</button><button data-a="faster">${t('btn_faster')}</button>`);
      st.level = 2; st.dist = 0; st.belt = 0;
      st.x = W / 2; st.y = H * 0.66;
      st.mill = holder(makeTreadmill());
      api.wear({ hat: 'headband' });
      $('[data-a=slower]').onclick = () => { st.level = Math.max(1, st.level - 1); api.vibrate(10); };
      $('[data-a=faster]').onclick = () => { st.level = Math.min(6, st.level + 1); api.vibrate(10); };
    } else if (k === 'hurdle') {
      shell(t('ex_hurdle'), `<span class="ex-hint">${t('ex_hurdleD')}</span>`);
      st.score = 0; st.best = +(localStorage.getItem('exHurdleBest') || 0); st.hurdles = []; st.spawn = 0.5; st.speed = 230;
      st.x = W * 0.28; st.y = H * 0.68; st.vy = 0; st.h = 0; st.stumble = 0;
      st.track = holder(makeTrack(14)); st.track.userData.inner = st.track.children[0].children[0];
      api.wear({ hat: 'headband' });
    } else if (k === 'swim') {
      shell(t('ex_swim'), `<button data-a="paddle" class="big">${t('btn_paddle')}</button>`);
      st.laps = 0; st.speed = 60; st.dir = 1; st.x = W * 0.25;
      st.y0 = H * 0.5; st.y = st.y0 + 48;
      back.innerHTML = `<div class="pool" style="top:${st.y0 - 30}px;height:${170}px"><i class="tiles"></i></div>`;
      front.innerHTML = `<div class="water" style="top:${st.y0 + 2}px;height:${140}px"><i class="wave"></i></div><div class="duck">🦆</div>`;
      api.wear({ face: 'goggles' });
      $('[data-a=paddle]').onpointerdown = () => {
        st.speed = Math.min(260, st.speed + 45); api.vibrate(12);
        const sp = document.createElement('div'); sp.className = 'float yum'; sp.textContent = pick(['💦', t('splash'), '💧']);
        const [vx, vy] = api.toView(pet.x - st.dir * 30, st.y - 10); sp.style.left = vx + 'px'; sp.style.top = vy + 'px';
        api.fx.appendChild(sp); setTimeout(() => sp.remove(), 1800);
        api.splashSound();
      };
    } else if (k === 'ski') {
      shell(t('ex_ski'), `<button data-a="left">${t('btn_left')}</button><button data-a="right">${t('btn_right')}</button>`);
      st.x = W / 2; st.y = H * 0.42; st.tx = st.x; st.steer = 0; st.speed = 170; st.dist = 0; st.gates = 0; st.combo = 0; st.crash = 0; st.objs = []; st.spawn = 0.4; st.trail = [];
      back.innerHTML = '<div class="slope"></div>'; front.innerHTML = '';
      st.skis = holder(makeSkis());
      api.wear({ hat: 'beanie', face: 'goggles' });
      [['left', -1], ['right', 1]].forEach(([a, d]) => {
        const b = $(`[data-a=${a}]`);
        b.onpointerdown = (e) => { e.preventDefault(); st.steer = d; api.vibrate(6); };
        b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (st.steer === d) st.steer = 0; };
      });
    } else if (k === 'tkd') {
      // 🥋 태권도 품새 (태극 1장을 쉽게 줄인 순서) — 도복 띠 색은 승급할수록 바뀌어요
      shell(t('ex_tkd'), `<div class="ex-move"></div><button data-a="kihap" class="big">${t('btn_kihap')}</button>`);
      st.x = W / 2; st.y = H * 0.66; st.si = -1; st.stepT = 0; st.score = 0; st.combo = 0; st.dir = 0; st.rounds = 0;
      st.belt = Math.min(BELTS.length - 1, +(localStorage.getItem('tkBelt') || 0));
      // 사람처럼 두 발로 서서 품새를 해요: 얼굴 · 팔 · 다리는 우리 동물, 몸은 도복
      st.fighter = createAnthro(api.breed(), { belt: BELTS[st.belt][1] });
      st.fHold = holder(st.fighter.group); st.fYaw = 0.25; st.side = 1;
      api.hidePet(true, 1.7 * 1.25);
      $('[data-a=kihap]').onpointerdown = () => {
        const step = FORM[st.si] || '';
        const good = step === 'kihap' ? st.stepT < 0.9 : st.stepT < 0.35;     // 동작이 시작될 때 맞춰 누르면 콤보!
        if (good) { st.combo++; st.score += (step === 'kihap' ? 30 : 10) * Math.min(5, st.combo); api.float(pick(['💥', '⭐', '🔥']), 'heart'); }
        else st.combo = 0;
        api.vibrate(good ? 25 : 6);
      };
    } else if (k === 'aero') {
      shell(t('ex_aero'), `<div class="ex-move"></div><button data-a="cheer" class="big">${t('btn_cheer')}</button>`);
      st.moves = ['armsUp', 'squat', 'jacks', 'side', 'twist']; st.mi = 0; st.count = 0; st.combo = 0; st.score = 0; st.beatN = -1;
      st.x = W / 2; st.y = H * 0.68; st.bx = st.x;
      api.wear({ hat: 'headband' });
      const song = SONGS.find((s) => s.id === 'oldmac');
      musicOn = true;
      api.playMusic(song, (b) => { st.beatN = b; st.lastBeat = performance.now(); onAeroBeat(b); }, () => { if (kind === 'aero') finish(); });
      $('[data-a=cheer]').onpointerdown = () => {
        const ph = api.beatPhase();
        const onBeat = ph < 0.22 || ph > 0.82;          // 박자에 맞춰 누르면 콤보!
        if (onBeat) { st.combo++; st.score += 10 * Math.min(5, st.combo); api.float(pick(['⭐', '💪', '✨']), 'heart'); }
        else st.combo = 0;
        api.vibrate(onBeat ? 18 : 6);
      };
      updMove();
    }
    root.classList.add('active');
  }

  function updMove() {
    const el = $('.ex-move'); if (!el) return;
    el.innerHTML = `<b>${t('mv_' + st.moves[st.mi])}</b><span>${st.count + 1} / 8</span>`;
  }
  function onAeroBeat(b) {
    if (kind !== 'aero') return;
    st.count = b % 8;
    if (b > 0 && b % 8 === 0) { st.mi = (st.mi + 1) % st.moves.length; api.say(t('mv_' + st.moves[st.mi]), 1.2); }
    updMove();
  }

  // 점프 (허들)
  function tap(p) {
    if (kind === 'ski') { if (p) st.tx = p.x; return true; }    // 스키: 누른 쪽으로 방향 틀기
    if (kind !== 'hurdle') return false;
    if (st.h <= 0.5 && st.stumble <= 0) { st.vy = 620; api.vibrate(8); api.jumpSound(); }
    return true;
  }

  // ---------- 매 프레임 ----------
  function update(dt) {
    if (!kind) return false;
    st.t += dt;
    const { W, H } = api.screen();
    const S = api.PX() * api.size();
    pet.runSpeed = 1; pet.hop = 0;

    if (kind === 'tread') {
      const sp = st.level;                                          // 1~6단계
      pet.x = st.x; pet.y = st.y; pet.yawTarget = Math.PI / 2;
      pet.anim = sp <= 2 ? 'walk' : 'run'; pet.runSpeed = sp <= 2 ? 0.7 + sp * 0.25 : 0.6 + sp * 0.14;
      const mill = st.mill.children[0].children[0];
      mill.userData.beltTex.offset.x += dt * sp * 0.55;
      pet.hop = mill.userData.top * S * 0.72 * Math.cos(TILT);
      st.mill.position.set(st.x, -st.y, st.y * 1.2);
      st.mill.scale.setScalar(S * 0.72);
      st.dist += dt * sp * 1.4; st.kcal += dt * (0.4 + sp * 0.35);
      // 콘솔 화면
      if ((st.scrT = (st.scrT || 0) - dt) < 0) {
        st.scrT = 0.25;
        const { cv, tex } = mill.userData.screen, g = cv.getContext('2d');
        g.fillStyle = '#0d1b2a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#4dd0e1'; g.font = 'bold 44px monospace'; g.textAlign = 'center';
        g.fillText(`${(sp * 1.6).toFixed(1)} km/h`, 128, 62); g.font = '28px monospace'; g.fillStyle = '#ffd54f'; g.fillText(`${(st.dist / 1000).toFixed(2)} km`, 128, 106);
        tex.needsUpdate = true;
      }
      if (sp >= 5) { st.tiredT += dt; if (st.tiredT > 12) { st.tiredT = 0; api.say(t('exTired'), 1.6); } }
      stats([['st_time', fmt(st.t)], ['st_speed', `${(sp * 1.6).toFixed(1)}`], ['st_dist', `${Math.round(st.dist)} m`], ['st_kcal', st.kcal.toFixed(1)]]);
    }

    if (kind === 'hurdle') {
      // 점프 물리
      st.vy -= 1700 * dt; st.h = Math.max(0, st.h + st.vy * dt); if (st.h === 0 && st.vy < 0) st.vy = 0;
      st.stumble = Math.max(0, st.stumble - dt);
      pet.x = st.x; pet.y = st.y; pet.yawTarget = Math.PI / 2; pet.hop = st.h;
      pet.anim = st.stumble > 0 ? 'shake' : st.h > 6 ? 'jump' : 'run'; pet.runSpeed = 1 + st.speed / 900;
      // 트랙
      st.track.position.set(W / 2, -st.y, st.y * 1.2 - 2); st.track.scale.setScalar(S * 0.72);
      st.track.children[0].children[0].userData.tex.offset.x += (st.speed / (S * 0.72)) * dt / 2;
      // 허들 생성 · 이동
      st.spawn -= dt;
      if (st.spawn <= 0) { st.spawn = rand(1.15, 1.9) * (230 / st.speed + 0.3); const h = holder(makeHurdle()); h.userData = { x: W + 40, hit: false, done: false, fall: 0 }; st.hurdles.push(h); }
      for (const h of st.hurdles.slice()) {
        const u = h.userData; u.x -= st.speed * dt;
        h.position.set(u.x, -st.y, st.y * 1.2 + 1); h.scale.setScalar(S * 0.72);
        if (u.hit) { u.fall = Math.min(1.4, u.fall + dt * 6); h.children[0].children[0].children[0].rotation.z = -u.fall; }
        if (!u.done && Math.abs(u.x - st.x) < 20) {
          if (st.h < S * 0.42) { u.hit = true; u.done = true; st.stumble = 0.6; st.combo = 0; api.say(t('hurdleHit'), 1.1); api.bumpSound(); st.speed = Math.max(220, st.speed - 40); }
        }
        if (!u.done && u.x < st.x - 24) { u.done = true; st.score++; st.combo = (st.combo || 0) + 1; st.speed += 8; api.float(pick(['⭐', '🎉']), 'heart'); if (st.combo % 5 === 0) api.say(t('hurdleOk'), 1); }
        if (u.x < -60) { scene.remove(h); props.splice(props.indexOf(h), 1); st.hurdles.splice(st.hurdles.indexOf(h), 1); }
      }
      st.kcal += dt * 1.6;
      if (st.score > st.best) { st.best = st.score; try { localStorage.setItem('exHurdleBest', st.best); } catch (e) {} }
      stats([['st_score', st.score], ['st_best', st.best], ['st_combo', st.combo || 0], ['st_kcal', st.kcal.toFixed(1)]]);
    }

    if (kind === 'swim') {
      st.speed = Math.max(55, st.speed - dt * 45);
      pet.x += st.dir * st.speed * dt;
      if (pet.x > W - 50 || pet.x < 50) { st.dir *= -1; pet.x = Math.max(50, Math.min(W - 50, pet.x)); st.laps += 0.5; if (st.laps % 1 === 0) { api.say(t('swimLap'), 1.1); api.float('🏊', 'heart'); } }
      pet.y = st.y; pet.yawTarget = st.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      pet.anim = 'swim'; pet.runSpeed = 0.7 + st.speed / 180;
      pet.hop = Math.sin(st.t * 3.2) * 4 - S * 0.12;                // 물에 둥둥
      const duck = front.querySelector('.duck');
      if (duck) { duck.style.left = (W * 0.5 + Math.sin(st.t * 0.4) * W * 0.35) + 'px'; duck.style.top = (st.y0 - 12 + Math.sin(st.t * 2) * 3) + 'px'; }
      st.kcal += dt * (0.8 + st.speed / 120);
      stats([['st_time', fmt(st.t)], ['st_laps', Math.floor(st.laps)], ['st_speed', Math.round(st.speed / 10)], ['st_kcal', st.kcal.toFixed(1)]]);
    }

    if (kind === 'ski') {
      // 아래로 미끄러져 내려가요: 나무 · 깃발이 아래에서 올라와 지나가요
      st.crash = Math.max(0, st.crash - dt);
      if (st.steer) st.tx = pet.x + st.steer * 140;
      st.tx = Math.max(40, Math.min(W - 40, st.tx));
      const dx = st.tx - pet.x, vx = Math.max(-260, Math.min(260, dx * 4));
      if (st.crash <= 0) pet.x += vx * dt;
      pet.y = st.y;
      if (st.crash > 0) { pet.anim = 'roll'; pet.yawTarget = 0; }
      else { pet.anim = 'idle'; pet.yawTarget = Math.max(-0.7, Math.min(0.7, vx / 300)); pet.hop = Math.abs(Math.sin(st.t * 9)) * 3; st.speed = Math.min(420, st.speed + dt * 6); }
      const v = st.crash > 0 ? 40 : st.speed;
      st.dist += v * dt / 60;
      // 스키
      st.skis.position.set(pet.x, -(st.y), st.y * 1.2 - 1); st.skis.scale.setScalar(S * 0.72);
      st.skis.children[0].children[0].rotation.y = pet.yaw; st.skis.visible = st.crash <= 0;
      // 눈 위 자국 · 배경 이동
      const slope = back.querySelector('.slope'); if (slope) slope.style.backgroundPosition = `0 ${-st.dist * 60}px`;
      if ((st.trT = (st.trT || 0) - dt) < 0 && st.crash <= 0) {
        st.trT = 0.05;
        const tr = document.createElement('i'); tr.className = 'ski-trail'; tr.style.left = pet.x + 'px'; tr.style.top = (st.y + 4) + 'px'; back.appendChild(tr);
        st.trail.push({ el: tr, y: st.y + 4 });
      }
      st.trail = st.trail.filter((o) => { o.y -= v * dt; o.el.style.top = o.y + 'px'; if (o.y < st.y - 400) { o.el.remove(); return false; } return true; });
      // 나무 · 깃발 만들기
      if ((st.spawn -= dt) <= 0) {
        st.spawn = Math.max(0.45, 1.25 - st.speed / 600) * (0.7 + Math.random() * 0.6);
        const make = (txt, cls, x) => { const el = document.createElement('div'); el.className = 'ski-obj ' + cls; el.textContent = txt; front.appendChild(el); return { el, x, y: H + 40 }; };
        if (Math.random() < 0.55) {
          const cx = 70 + Math.random() * (W - 140), gap = Math.max(90, 150 - st.gates * 2);
          const L = make('🚩', 'flag', cx - gap / 2), R = make('🚩', 'flag', cx + gap / 2);
          st.objs.push({ kind: 'gate', cx, gap, l: L, r: R, y: H + 40, done: false });
        } else {
          const n = 1 + (Math.random() * 2 | 0);
          for (let i = 0; i < n; i++) { const o = make(Math.random() < 0.85 ? '🌲' : '⛄', 'tree', 30 + Math.random() * (W - 60)); st.objs.push({ kind: 'tree', o, y: H + 40 + i * 30, hit: false }); }
        }
      }
      for (const ob of st.objs.slice()) {
        ob.y -= v * dt;
        const els = ob.kind === 'gate' ? [[ob.l.el, ob.cx - ob.gap / 2], [ob.r.el, ob.cx + ob.gap / 2]] : [[ob.o.el, ob.o.x]];
        for (const [el, x] of els) {
          el.style.left = x + 'px'; el.style.top = ob.y + 'px';
          const host = ob.y < st.y ? back : front; if (el.parentNode !== host) host.appendChild(el);   // 지나간 건 펫 뒤로
        }
        if (ob.kind === 'gate' && !ob.done && ob.y < st.y) {
          ob.done = true;
          if (Math.abs(pet.x - ob.cx) < ob.gap / 2 - 6) { st.gates++; st.combo++; api.float(pick(['⭐', '🚩', '✨']), 'heart'); if (st.combo % 3 === 0) api.say(t('ski_gate'), 1); api.vibrate(10); }
          else st.combo = 0;
        }
        if (ob.kind === 'tree' && !ob.hit && st.crash <= 0 && Math.abs(ob.y - st.y) < 22 && Math.abs(ob.o.x - pet.x) < 30) {
          ob.hit = true; st.crash = 1.3; st.combo = 0; st.speed = Math.max(150, st.speed * 0.6);
          api.say(t('ski_crash'), 1.4); api.bumpSound(); api.vibrate(40); api.float('❄️', 'snow', 4);
        }
        if (ob.y < -60) { els.forEach(([el]) => el.remove()); st.objs.splice(st.objs.indexOf(ob), 1); }
      }
      st.kcal += dt * (1 + st.speed / 300);
      stats([['st_time', fmt(st.t)], ['st_gates', st.gates], ['st_speed', Math.round(st.speed / 10)], ['st_kcal', st.kcal.toFixed(1)]]);
    }

    if (kind === 'tkd') {
      const STEP = 1.15;
      st.stepT += dt; pet.y = st.y; pet.x += (st.x - pet.x) * Math.min(1, dt * 6);
      if (st.si < 0 || st.stepT >= STEP) {                        // 다음 동작
        st.si++; st.stepT = 0;
        if (st.si >= FORM.length) {
          st.rounds++; st.si = 0;
          if (st.rounds >= 2) {                                    // 품새 두 번 → 승급!
            st.belt = Math.min(BELTS.length - 1, st.belt + 1);
            try { localStorage.setItem('tkBelt', st.belt); } catch (e) {}
            st.fighter.setBelt(BELTS[st.belt][1]);
            api.say(t('tk_promo', { b: BELTS[st.belt][0] }), 2.5); api.float('🥋', 'heart', 3); st.rounds = 0;
          }
        }
        const step = FORM[st.si];
        if (step === 'turnL') st.dir = -Math.PI / 2; if (step === 'turnR') st.dir = Math.PI / 2; if (step === 'turnB') st.dir = Math.PI; if (step === 'front') st.dir = 0;
        const key = { bow: 'tk_bow', ready: 'tk_ready', turnL: 'tk_turn', turnR: 'tk_turn', turnB: 'tk_turn', front: 'tk_turn', block: 'tk_block', punch: 'tk_punch', kick: 'tk_kick', kihap: 'tk_kihap' }[step];
        const el = $('.ex-move'); if (el) el.innerHTML = `<b>${t(key)}</b><span>${st.si + 1} / ${FORM.length}</span>`;
        if (step === 'kihap') { api.say(t('tk_kihap'), 1.2); api.voice(2); api.vibrate(40); }
        else if (step === 'bow' || step === 'ready') api.say(t(key), 1);
        if (step === 'punch') api.float('👊', 'heart');
        if (step === 'kick') api.float('💥', 'heart');
        if (step === 'punch' || step === 'block' || step === 'kick') st.side = -st.side;    // 왼쪽 · 오른쪽 번갈아
        const F = st.fighter;
        if (step === 'bow') F.setPose('bow', 1, 6);
        else if (step === 'ready') F.setPose('ready', 1, 8);
        else if (step.startsWith('turn') || step === 'front') F.setPose('walk', st.side, 10);
        else if (step === 'kick') F.setPose('chamberKick', st.side, 16);
        else F.setPose(step, st.side, 18);                  // 지르기 · 막기 · 기합은 빠르고 힘차게
      }
      const step = FORM[st.si], u = st.stepT / STEP, F = st.fighter;
      if (step === 'kick' && u > 0.3 && !st.kicked) { st.kicked = true; F.setPose('kick', st.side, 20); }
      if (step === 'kick' && u > 0.75) F.setPose('ready', 1, 10);
      if (step !== 'kick') st.kicked = false;
      if ((step.startsWith('turn') || step === 'front') && u > 0.5) F.setPose('ready', 1, 10);
      // 몸 방향 (정면일 때는 살짝 비스듬히 → 입체적으로 보여요)
      const want = st.dir + (st.dir === 0 ? 0.3 : 0);
      st.fYaw += (want - st.fYaw) * Math.min(1, dt * 7);
      F.update(dt);
      F.group.rotation.y = st.fYaw;
      st.fHold.position.set(pet.x, -pet.y, pet.y * 1.2);
      st.fHold.scale.setScalar(S * 1.25);
      pet.anim = 'idle'; pet.hop = 0;
      st.kcal += dt * 2.6;
      stats([['st_time', fmt(st.t)], ['st_score', st.score], ['st_combo', st.combo], ['st_belt', BELTS[st.belt][0]]]);
    }

    if (kind === 'aero') {
      const ph = api.beatPhase(), b = Math.max(0, st.beatN), mv = st.moves[st.mi];
      pet.y = st.y; pet.yawTarget = 0.3;
      let tx = st.x;
      if (mv === 'armsUp') pet.anim = 'dance';
      if (mv === 'squat') pet.anim = b % 2 ? 'sit' : 'idle';
      if (mv === 'jacks') { pet.anim = 'happy'; pet.hop = Math.abs(Math.sin(ph * Math.PI)) * 40; }
      if (mv === 'side') { tx = st.x + Math.sin((b + ph) * Math.PI / 2) * 70; pet.anim = 'walk'; pet.yawTarget = Math.cos((b + ph) * Math.PI / 2) > 0 ? Math.PI / 2 : -Math.PI / 2; }
      if (mv === 'twist') { pet.anim = 'dance'; pet.yawTarget = Math.sin((b + ph) * Math.PI) * 1.1; }
      pet.x += (tx - pet.x) * Math.min(1, dt * 8);
      st.kcal += dt * 2.2;
      stats([['st_time', fmt(st.t)], ['st_score', st.score], ['st_combo', st.combo], ['st_kcal', st.kcal.toFixed(1)]]);
    }
    return true;
  }

  function finish() {
    if (!kind) return;
    const s = { t: st.t, kcal: st.kcal };
    stopKind();
    pet.anim = 'lie';
    api.say(t('exDone'), 2.5);
    card.innerHTML = `
      <div class="ex-top"><button class="ex-x">✕</button><b>${t('ex_title')}</b><span></span></div>
      <div class="ex-sum"><div class="big">💧🏅</div><p><b>${t('ex_summary', { t: fmt(s.t), k: s.kcal.toFixed(1) })}</b><br>${t('exGreat')}</p>
      <button class="again">${t('btn_back')}</button></div>`;
    $('.ex-x').onclick = close;
    $('.again').onclick = menu;
    api.onFinish();
  }

  function stopKind() {
    if (musicOn) { api.stopMusic(); musicOn = false; }
    if (kind === 'tkd') api.hidePet(false);
    if (kind) api.unwear();
    kind = null; clearProps(); root.classList.remove('active');
    pet.runSpeed = 1; pet.hop = 0;
  }

  return { open, close, update, tap, get state() { return st; }, get active() { return root.classList.contains('show'); }, get running() { return !!kind; } };
}
