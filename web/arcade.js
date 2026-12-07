// arcade.js — 게임: 테트리스(블록 퍼즐) · 활쏘기 · 총쏘기(장난감 물총 사격장)
// 반투명 카드 안의 캔버스에서 돌아가고, 반려동물은 아래에서 응원해요.
import { t } from './i18n.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const best = (k, v) => { try { const b = +(localStorage.getItem(k) || 0); if (v > b) localStorage.setItem(k, v); return Math.max(b, v); } catch (e) { return v; } };

// ---------- 효과음 ----------
let ac = null;
function beep(type, f0, f1, dur, vol = 0.25, noise = false) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime, g = ac.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); g.connect(ac.destination);
    if (noise) {
      const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = f0;
      s.connect(f).connect(g); s.start(t0); return;
    }
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    o.connect(g); o.start(t0); o.stop(t0 + dur);
  } catch (e) {}
}
export const sfx = {
  move: () => beep('square', 300, 280, 0.04, 0.06), rotate: () => beep('square', 520, 640, 0.06, 0.07),
  drop: () => beep('triangle', 200, 80, 0.12, 0.2), line: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep('square', f, f, 0.1, 0.1), i * 70)); },
  over: () => { [392, 330, 262].forEach((f, i) => setTimeout(() => beep('triangle', f, f * 0.98, 0.25, 0.2), i * 180)); },
  bow: () => beep('triangle', 160, 90, 0.2, 0.25), thunk: () => beep('sine', 180, 60, 0.18, 0.4), whoosh: () => beep('sine', 900, 300, 0.25, 0.05, true),
  pop: () => beep('square', 900, 1400, 0.07, 0.18), squirt: () => beep('sine', 3000, 3000, 0.08, 0.15, true), empty: () => beep('square', 120, 110, 0.05, 0.1),
  snap: () => { beep('sine', 660, 990, 0.12, 0.25); setTimeout(() => beep('sine', 990, 1320, 0.1, 0.18), 80); }, nope: () => beep('square', 220, 180, 0.12, 0.12), turn: () => beep('triangle', 700, 900, 0.05, 0.08),
  jump: () => beep('sine', 400, 900, 0.15, 0.15), bump: () => beep('sine', 160, 70, 0.2, 0.35), splash: () => beep('sine', 1800, 1800, 0.18, 0.12, true),
};

export function createArcade(api) {
  const { root } = api;
  let game = null, raf = 0, last = 0;
  root.innerHTML = '<div class="ar-card"></div>';
  const card = root.querySelector('.ar-card');
  const $ = (s) => card.querySelector(s);

  function open() { root.classList.add('show'); api.onOpen(); menu(); }
  function close() { stop(); root.classList.remove('show'); api.onClose(); }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (game && game.dispose) game.dispose(); game = null; }

  function menu() {
    stop();
    card.innerHTML = `
      <div class="ar-top"><button class="ar-x">✕</button><b>${t('ar_title')}</b><span></span></div>
      <div class="ar-menu">
        ${['tetris', 'shape', 'archery', 'shoot'].map((k) => `<button data-g="${k}" class="g-${k}"><b>${t('ar_' + k)}</b><small>${t('ar_' + k + 'D')}</small></button>`).join('')}
        <button data-g="rps" class="g-rps"><b>✌️✊🖐 ${t('g_rps')}</b><small>${t('ar_rpsD')}</small></button>
      </div>`;
    $('.ar-x').onclick = close;
    card.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => (b.dataset.g === 'rps' ? openRps() : start(b.dataset.g))));
  }

  // 가위바위보는 공부놀이 카드 화면을 빌려 써요 (끝나면 게임 메뉴로 돌아와요)
  function openRps() { stop(); root.classList.remove('show'); api.openRps(); }

  function start(g) {
    stop();
    card.innerHTML = `
      <div class="ar-top"><button class="ar-x">◀</button><b>${t('ar_' + g)}</b><span class="ar-score"></span></div>
      <div class="ar-stage"><canvas></canvas><div class="ar-over"></div></div>
      <div class="ar-ctrl"></div>`;
    $('.ar-x').onclick = menu;
    const cv = $('canvas'), stage = $('.ar-stage');
    const W = stage.clientWidth, H = stage.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    game = { tetris: tetris, shape: shapes, archery: archery, shoot: shoot }[g]({ cv, ctx, W, H, ctrl: $('.ar-ctrl'), score: (s) => ($('.ar-score').textContent = s), over: (txt, label) => gameOver(txt, label, g) });
    last = performance.now();
    const loop = (now) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; game && game.tick(dt); };
    raf = requestAnimationFrame(loop);
  }
  function gameOver(html, label, g) {
    const o = $('.ar-over'); if (!o) return;
    o.innerHTML = `<div><b>${html}</b><button>${label || t('ar_again')}</button></div>`; o.classList.add('show');
    o.querySelector('button').onclick = () => start(g);
  }

  // =====================================================================
  // 🧱 테트리스
  // =====================================================================
  function tetris({ ctx, W, H, cv, ctrl, score, over }) {
    const COLS = 10, ROWS = 20;
    const cell = Math.floor(Math.min((W - 96) / COLS, (H - 8) / ROWS));
    const ox = Math.floor((W - 86 - cell * COLS) / 2), oy = Math.floor((H - cell * ROWS) / 2);
    const SH = { I: [[1, 1, 1, 1]], O: [[1, 1], [1, 1]], T: [[0, 1, 0], [1, 1, 1]], S: [[0, 1, 1], [1, 1, 0]], Z: [[1, 1, 0], [0, 1, 1]], J: [[1, 0, 0], [1, 1, 1]], L: [[0, 0, 1], [1, 1, 1]] };
    const COL = { I: '#4dd0e1', O: '#ffd54f', T: '#ba68c8', S: '#81c784', Z: '#e57373', J: '#64b5f6', L: '#ffb74d' };
    const board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    let bag = [], cur, next, x, y, fall = 0, lines = 0, pts = 0, level = 1, dead = false, flash = 0, clearing = [];
    const newBag = () => shuffle(Object.keys(SH));
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
    const take = () => { if (!bag.length) bag = newBag(); const k = bag.pop(); return { k, m: SH[k].map((r) => r.slice()) }; };
    const fits = (m, px, py) => m.every((r, j) => r.every((v, i) => !v || (px + i >= 0 && px + i < COLS && py + j < ROWS && (py + j < 0 || !board[py + j][px + i]))));
    function spawn() { cur = next || take(); next = take(); x = ((COLS - cur.m[0].length) / 2) | 0; y = -1; if (!fits(cur.m, x, y)) end(); }
    const rotate = (m) => m[0].map((_, i) => m.map((r) => r[i]).reverse());
    function act(a) {
      if (dead || clearing.length) return;
      if (a === 'L' && fits(cur.m, x - 1, y)) { x--; sfx.move(); }
      if (a === 'R' && fits(cur.m, x + 1, y)) { x++; sfx.move(); }
      if (a === 'D') { if (fits(cur.m, x, y + 1)) { y++; pts += 1; } else lock(); }
      if (a === 'X') { const r = rotate(cur.m); for (const k of [0, -1, 1, -2, 2]) if (fits(r, x + k, y)) { cur.m = r; x += k; sfx.rotate(); break; } }
      if (a === 'H') { let n = 0; while (fits(cur.m, x, y + 1)) { y++; n++; } pts += n * 2; sfx.drop(); lock(); }
    }
    function lock() {
      cur.m.forEach((r, j) => r.forEach((v, i) => { if (v && y + j >= 0) board[y + j][x + i] = cur.k; }));
      if (cur.m.some((r, j) => r.some((v) => v && y + j < 0))) return end();
      clearing = board.map((r, j) => (r.every(Boolean) ? j : -1)).filter((j) => j >= 0);
      if (clearing.length) { flash = 0.35; sfx.line(); const n = clearing.length; lines += n; pts += [0, 100, 300, 500, 800][n] * level; level = 1 + Math.floor(lines / 10); api.onGood(t('ar_lineClear', { n }), n >= 2); }
      else spawn();
      score(`${t('st_score')} ${pts}`);
    }
    function end() { dead = true; sfx.over(); const b = best('arTetris', pts); api.onBad(); over(`${t('ar_over')}<br>${t('st_score')} ${pts} · ${t('st_best')} ${b}`); }
    // 버튼 · 스와이프
    ctrl.innerHTML = `<button data-a="L">◀</button><button data-a="X">⟳</button><button data-a="R">▶</button><button data-a="D">▼</button><button data-a="H">⤓</button>`;
    ctrl.querySelectorAll('button').forEach((b) => {
      let rep = 0;
      b.onpointerdown = (e) => { e.preventDefault(); act(b.dataset.a); if ('LRD'.includes(b.dataset.a)) rep = setInterval(() => act(b.dataset.a), 110); };
      b.onpointerup = b.onpointerleave = () => clearInterval(rep);
    });
    let sw = null;
    cv.onpointerdown = (e) => { sw = { x: e.clientX, y: e.clientY, mx: 0, t: performance.now() }; };
    cv.onpointermove = (e) => { if (!sw) return; const dx = e.clientX - sw.x; while (dx - sw.mx > cell) { act('R'); sw.mx += cell; } while (dx - sw.mx < -cell) { act('L'); sw.mx -= cell; } };
    cv.onpointerup = (e) => { if (!sw) return; const dy = e.clientY - sw.y, dx = e.clientX - sw.x; if (dy > 60 && Math.abs(dx) < 40) act('H'); else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) act('X'); sw = null; };
    spawn(); score(`${t('st_score')} 0`);

    function block(px, py, c, s = cell, alpha = 1) {
      ctx.globalAlpha = alpha; ctx.fillStyle = c; ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(px + 1, py + 1, s - 2, 4);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(px + 1, py + s - 5, s - 2, 4); ctx.globalAlpha = 1;
    }
    return {
      tick(dt) {
        if (!dead) {
          if (clearing.length) {
            flash -= dt;
            if (flash <= 0) { clearing.forEach((j) => { board.splice(j, 1); board.unshift(Array(COLS).fill(null)); }); clearing = []; spawn(); }
          } else { fall += dt; const iv = Math.max(0.08, 0.75 - (level - 1) * 0.07); if (fall > iv) { fall = 0; act('D'); pts = Math.max(0, pts - 1); } }
        }
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(20,24,40,.72)'; ctx.fillRect(ox - 4, oy - 4, cell * COLS + 8, cell * ROWS + 8);
        ctx.strokeStyle = 'rgba(255,255,255,.06)';
        for (let i = 0; i <= COLS; i++) { ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + ROWS * cell); ctx.stroke(); }
        board.forEach((r, j) => r.forEach((k, i) => { if (k) block(ox + i * cell, oy + j * cell, clearing.includes(j) && Math.sin(flash * 40) > 0 ? '#fff' : COL[k]); }));
        if (cur && !dead && !clearing.length) {
          let gy = y; while (fits(cur.m, x, gy + 1)) gy++;
          cur.m.forEach((r, j) => r.forEach((v, i) => { if (v && gy + j >= 0) block(ox + (x + i) * cell, oy + (gy + j) * cell, COL[cur.k], cell, 0.22); }));
          cur.m.forEach((r, j) => r.forEach((v, i) => { if (v && y + j >= 0) block(ox + (x + i) * cell, oy + (y + j) * cell, COL[cur.k]); }));
        }
        // 오른쪽 패널
        const px = ox + cell * COLS + 14;
        ctx.fillStyle = '#4a2f1d'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(t('ar_next'), px, oy + 14);
        if (next) next.m.forEach((r, j) => r.forEach((v, i) => v && block(px + i * 16, oy + 22 + j * 16, COL[next.k], 16)));
        ctx.fillStyle = '#4a2f1d';
        ctx.fillText(`${t('ar_lines')} ${lines}`, px, oy + 100); ctx.fillText(`${t('ar_level')} ${level}`, px, oy + 120);
      },
      dispose() {},
    };
  }

  // =====================================================================
  // 🧩 모양 맞추기 — 조각을 끌어서 같은 모양 구멍에 넣어요 (톡 누르면 90° 회전)
  // =====================================================================
  // sym: 몇 번(90°씩) 돌리면 같은 모양이 되는지 — 1이면 어느 방향이든 OK
  const SHAPES = {
    circle: { sym: 1, c: '#ef5350', d(g, r) { g.arc(0, 0, r, 0, Math.PI * 2); } },
    square: { sym: 1, c: '#42a5f5', d(g, r) { const a = r * 0.86; g.rect(-a, -a, a * 2, a * 2); } },
    triangle: { sym: 4, c: '#66bb6a', d(g, r) { g.moveTo(0, -r); g.lineTo(r * 0.95, r * 0.72); g.lineTo(-r * 0.95, r * 0.72); g.closePath(); } },
    star: { sym: 4, c: '#ffca28', d(g, r) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r * 1.05; i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); } },
    heart: { sym: 4, c: '#ec407a', d(g, r) { g.moveTo(0, r * 0.95); g.bezierCurveTo(-r * 1.3, r * 0.1, -r * 0.75, -r * 1.05, 0, -r * 0.4); g.bezierCurveTo(r * 0.75, -r * 1.05, r * 1.3, r * 0.1, 0, r * 0.95); g.closePath(); } },
    hexagon: { sym: 2, c: '#ab47bc', d(g, r) { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(r, 0); } g.closePath(); } },
    diamond: { sym: 2, c: '#26c6da', d(g, r) { g.moveTo(0, -r * 1.05); g.lineTo(r * 0.68, 0); g.lineTo(0, r * 1.05); g.lineTo(-r * 0.68, 0); g.closePath(); } },
    moon: { sym: 4, c: '#ffa726', d(g, r) { g.arc(0, 0, r, Math.PI * 0.32, Math.PI * 1.68); g.arc(r * 0.42, 0, r * 0.78, Math.PI * 1.55, Math.PI * 0.45, true); g.closePath(); } },
    pentagon: { sym: 4, c: '#26a69a', d(g, r) { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); } },
    cross: { sym: 1, c: '#5c6bc0', d(g, r) { const a = r * 0.34, b = r * 0.95; g.moveTo(-a, -b); g.lineTo(a, -b); g.lineTo(a, -a); g.lineTo(b, -a); g.lineTo(b, a); g.lineTo(a, a); g.lineTo(a, b); g.lineTo(-a, b); g.lineTo(-a, a); g.lineTo(-b, a); g.lineTo(-b, -a); g.lineTo(-a, -a); g.closePath(); } },
    arrow: { sym: 4, c: '#29b6f6', d(g, r) { g.moveTo(r, 0); g.lineTo(0, -r * 0.85); g.lineTo(0, -r * 0.38); g.lineTo(-r, -r * 0.38); g.lineTo(-r, r * 0.38); g.lineTo(0, r * 0.38); g.lineTo(0, r * 0.85); g.closePath(); } },
    oval: { sym: 2, c: '#9ccc65', d(g, r) { g.ellipse(0, 0, r, r * 0.6, 0, 0, Math.PI * 2); } },
    house: { sym: 4, c: '#ff7043', d(g, r) { g.moveTo(0, -r); g.lineTo(r * 0.9, -r * 0.15); g.lineTo(r * 0.9, r * 0.9); g.lineTo(-r * 0.9, r * 0.9); g.lineTo(-r * 0.9, -r * 0.15); g.closePath(); } },
    ell: { sym: 4, c: '#7e57c2', d(g, r) { const a = r * 0.9, b = r * 0.1; g.moveTo(-a, -a); g.lineTo(-b, -a); g.lineTo(-b, b); g.lineTo(a, b); g.lineTo(a, a); g.lineTo(-a, a); g.closePath(); } },
  };
  function shapes({ ctx, W, H, cv, ctrl, score, over }) {
    let level = 1; try { level = Math.max(1, +(localStorage.getItem('shapeLevel') || 1)); } catch (e) {}
    const count = Math.min(8, 2 + level), rotate = level >= 3, keys = Object.keys(SHAPES);
    const pickShapes = shuffle(level < 3 ? keys.filter((k) => SHAPES[k].sym === 1 || ['triangle', 'star', 'heart', 'oval', 'hexagon'].includes(k)) : keys).slice(0, count);
    const cols = count <= 4 ? count : Math.ceil(count / 2), rowsN = count <= 4 ? 1 : 2;
    const r = Math.min(W / cols / 2.6, H * (rowsN === 1 ? 0.15 : 0.11));
    const boardH = H * 0.5;
    const holes = pickShapes.map((k, i) => {
      const row = Math.floor(i / cols), n = Math.min(cols, count - row * cols), col = i % cols;
      return { k, x: W * ((col + 0.5 + (cols - n) / 2) / cols), y: boardH * ((row + 0.5) / rowsN) + 8, rot: rotate && SHAPES[k].sym !== 1 ? ((Math.random() * 4) | 0) : 0, full: false };
    });
    // 조각: 트레이에 섞어서 놓기 (단계 3부터는 방향도 돌아가 있어요)
    const slots = shuffle(holes.map((_, i) => i));
    const pieces = holes.map((h, i) => {
      const s = slots[i], row = Math.floor(s / cols), n = Math.min(cols, count - row * cols), col = s % cols;
      const x = W * ((col + 0.5 + (cols - n) / 2) / cols) + rand(-8, 8), y = boardH + 24 + (H - boardH - 30) * ((row + 0.5) / rowsN);
      let rot = h.rot; if (rotate && SHAPES[h.k].sym !== 1) rot = (h.rot + 1 + ((Math.random() * 3) | 0)) % 4;
      return { k: h.k, x, y, hx: x, hy: y, rot, ang: rot * Math.PI / 2, target: rot * Math.PI / 2, placed: false, scale: 1, wob: 0 };
    });
    let drag = null, t0 = performance.now(), done = false, moves = 0, wrong = 0, msg = '', msgT = 0;
    ctrl.innerHTML = `<span class="ar-hint">${rotate ? t('sh_hint') : t('ar_shapeD')}</span>`;
    const hud = () => score(`${t('ar_level')} ${level} · ⏱ ${Math.floor((performance.now() - t0) / 1000)}`);
    const pt = (e) => { const rc = cv.getBoundingClientRect(); return [e.clientX - rc.left, e.clientY - rc.top]; };
    const fits = (p, h) => (p.rot - h.rot + 4) % SHAPES[p.k].sym === 0 || SHAPES[p.k].sym === 1;
    cv.onpointerdown = (e) => {
      if (done) return;
      const [x, y] = pt(e);
      const p = [...pieces].reverse().find((q) => !q.placed && Math.hypot(q.x - x, q.y - y) < r * 1.15);
      if (!p) return;
      pieces.splice(pieces.indexOf(p), 1); pieces.push(p);         // 맨 위로
      drag = { p, dx: p.x - x, dy: p.y - y, sx: x, sy: y, t: performance.now(), moved: 0 };
      p.scale = 1.12;
    };
    cv.onpointermove = (e) => {
      if (!drag) return; const [x, y] = pt(e);
      drag.moved = Math.max(drag.moved, Math.hypot(x - drag.sx, y - drag.sy));
      drag.p.x = x + drag.dx; drag.p.y = y + drag.dy;
    };
    cv.onpointerup = () => {
      if (!drag) return; const p = drag.p; p.scale = 1;
      if (drag.moved < 10 && performance.now() - drag.t < 400) {   // 톡 → 90° 회전
        if (rotate) { p.rot = (p.rot + 1) % 4; p.target += Math.PI / 2; sfx.turn(); }
        p.x = p.hx; p.y = p.hy; drag = null; return;
      }
      drag = null; moves++;
      const h = holes.find((q) => !q.full && Math.hypot(q.x - p.x, q.y - p.y) < r * 0.85);
      if (h && h.k === p.k && fits(p, h)) {
        h.full = true; p.placed = true; p.x = h.x; p.y = h.y; p.rot = h.rot; p.wob = 0.5; sfx.snap();
        const d = ((h.rot * Math.PI / 2 - p.target) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; p.target += d;   // 모양이 같으니 가까운 방향으로 맞춰요
        api.onSmall();
        if (pieces.every((q) => q.placed)) {
          done = true; const sec = Math.floor((performance.now() - t0) / 1000);
          try { localStorage.setItem('shapeLevel', level + 1); } catch (e) {}
          api.onGood(t('sh_clear', { n: level }), true);
          setTimeout(() => over(`${t('sh_clear', { n: level })}<br>⏱ ${sec}s · ${'⭐'.repeat(wrong === 0 ? 3 : wrong < 3 ? 2 : 1)}`, t('sh_next')), 700);
        }
      } else {
        if (h && h.k === p.k) { msg = t('sh_rotate'); msgT = 1.8; sfx.nope(); }
        else if (h) { wrong++; sfx.nope(); api.onBad(); }
        p.x = p.hx; p.y = p.hy; p.wob = 0.4;
      }
    };
    function path(k, rr) { ctx.beginPath(); SHAPES[k].d(ctx, rr); }
    return {
      dbg: () => ({ holes, pieces, r }),
      tick(dt) {
        if (!done) hud();
        msgT = Math.max(0, msgT - dt);
        // 나무 판
        const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#f3d9b1'); bg.addColorStop(1, '#e8c48f');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#d7b07a'; ctx.fillRect(0, boardH + 10, W, 4);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, boardH + 14, W, H);
        // 구멍
        holes.forEach((h) => {
          ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot * Math.PI / 2);
          path(h.k, r * 1.04); ctx.fillStyle = 'rgba(74,47,29,.55)'; ctx.fill();
          ctx.save(); ctx.clip(); ctx.translate(3, 4); path(h.k, r * 1.04); ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke(); ctx.restore();
          ctx.restore();
        });
        // 조각
        pieces.forEach((p) => {
          p.ang += (p.target - p.ang) * Math.min(1, dt * 14);
          if (!drag || drag.p !== p) { if (!p.placed) { p.x += (p.hx - p.x) * Math.min(1, dt * 10); p.y += (p.hy - p.y) * Math.min(1, dt * 10); } }
          p.wob = Math.max(0, p.wob - dt);
          const s = p.scale * (1 + Math.sin(p.wob * 30) * p.wob * 0.12);
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.scale(s, s);
          if (!p.placed) { ctx.save(); ctx.translate(3, 5); path(p.k, r); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fill(); ctx.restore(); }
          path(p.k, r); ctx.fillStyle = SHAPES[p.k].c; ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke();
          ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 0.9); ctx.restore();
          ctx.restore();
        });
        if (msgT > 0) { ctx.globalAlpha = Math.min(1, msgT * 2); ctx.fillStyle = '#4a2f1d'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(msg, W / 2, boardH + 4); ctx.globalAlpha = 1; }
      },
    };
  }

  // =====================================================================
  // 🏹 활쏘기
  // =====================================================================
  function archery({ ctx, W, H, cv, ctrl, score, over }) {
    const tx = W * 0.84, ty = H * 0.42, R = Math.min(H * 0.17, W * 0.12), bx = W * 0.14, by = H * 0.56;
    let arrows = 5, total = 0, wind = rand(-60, 60), flying = null, aim = null, stuck = [], msg = '', msgT = 0, done = false;
    ctrl.innerHTML = `<span class="ar-hint">${t('ar_pull')}</span>`;
    const upd = () => score(`${t('st_score')} ${total} · 🏹×${arrows}`);
    upd();
    cv.onpointerdown = (e) => { if (flying || done) return; const r = cv.getBoundingClientRect(); aim = { sx: e.clientX - r.left, sy: e.clientY - r.top, dx: 0, dy: 0 }; sfx.bow(); };
    cv.onpointermove = (e) => { if (!aim) return; const r = cv.getBoundingClientRect(); aim.dx = (e.clientX - r.left) - aim.sx; aim.dy = (e.clientY - r.top) - aim.sy; };
    cv.onpointerup = () => {
      if (!aim) return;
      const len = Math.min(130, Math.hypot(aim.dx, aim.dy));
      if (len > 15) {
        const ang = Math.atan2(-aim.dy, -aim.dx), v = 260 + len * 6.2;
        flying = { x: bx, y: by, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v }; sfx.whoosh();
      }
      aim = null;
    };
    function hit(y) {
      const d = Math.abs(y - ty), ring = d < R ? 10 - Math.floor((d / R) * 10) : 0;
      arrows--; total += ring; stuck.push(ring ? { x: tx, y } : null);
      msg = ring === 10 ? t('ar_bull') : ring ? `+${ring}` : t('ar_miss'); msgT = 1.4;
      if (ring) sfx.thunk();
      ring >= 9 ? api.onGood(msg, ring === 10) : ring === 0 ? api.onBad() : api.onSmall();
      wind = rand(-60, 60); upd();
      if (arrows <= 0) { done = true; const b = best('arArchery', total); setTimeout(() => over(`${t('ar_final', { s: total })}<br>${t('st_best')} ${b}`), 900); }
    }
    return {
      tick(dt) {
        if (flying) {
          flying.vy += 520 * dt; flying.vx += wind * dt;
          flying.x += flying.vx * dt; flying.y += flying.vy * dt;
          if (flying.x >= tx) { hit(flying.y); flying = null; } else if (flying.y > H || flying.x < 0 || flying.y < -200) { hit(9e9); flying = null; }
        }
        msgT = Math.max(0, msgT - dt);
        // 배경
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#bfe6ff'); g.addColorStop(0.7, '#e8f7ff'); g.addColorStop(0.7, '#8bc34a'); g.addColorStop(1, '#689f38');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // 바람
        ctx.fillStyle = '#4a2f1d'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${t('ar_wind')} ${wind > 0 ? '→' : '←'} ${Math.abs(wind / 10).toFixed(1)}`, W / 2, 20);
        // 과녁
        ctx.fillStyle = '#8d6e63'; ctx.fillRect(tx - 4, ty, 8, H * 0.7 - ty + 10);
        ['#fff', '#fff', '#222', '#222', '#29b6f6', '#29b6f6', '#ef5350', '#ef5350', '#ffd54f', '#ffd54f'].forEach((c, i) => {
          ctx.beginPath(); ctx.ellipse(tx, ty, R * 0.28 * (1 - i / 10), R * (1 - i / 10), 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke();
        });
        // 꽂힌 화살
        stuck.forEach((s) => { if (!s) return; ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - 34, s.y + 4); ctx.stroke(); ctx.fillStyle = '#e53935'; ctx.fillRect(s.x - 38, s.y, 8, 6); });
        // 활
        const pull = aim ? Math.min(130, Math.hypot(aim.dx, aim.dy)) : 0, ang = aim ? Math.atan2(-aim.dy, -aim.dx) : -0.15;
        ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
        ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 46, -1.2, 1.2); ctx.stroke();
        const sxp = Math.cos(1.2) * 46, syp = Math.sin(1.2) * 46, back = -pull * 0.45;
        ctx.strokeStyle = '#fafafa'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sxp, -syp); ctx.lineTo(back, 0); ctx.lineTo(sxp, syp); ctx.stroke();
        if (!flying && !done) { ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(back, 0); ctx.lineTo(back + 70, 0); ctx.stroke(); ctx.fillStyle = '#9e9e9e'; ctx.beginPath(); ctx.moveTo(back + 78, 0); ctx.lineTo(back + 68, -5); ctx.lineTo(back + 68, 5); ctx.fill(); }
        ctx.restore();
        // 조준 점선
        if (aim && pull > 15) {
          const v = 260 + pull * 6.2; let px = bx, py = by, vx = Math.cos(ang) * v, vy = Math.sin(ang) * v;
          ctx.fillStyle = 'rgba(74,47,29,.45)';
          for (let i = 0; i < 9; i++) { for (let k = 0; k < 4; k++) { vy += 520 * 0.012; vx += wind * 0.012; px += vx * 0.012; py += vy * 0.012; } ctx.beginPath(); ctx.arc(px, py, 2.5, 0, 7); ctx.fill(); }
        }
        // 날아가는 화살
        if (flying) { const a = Math.atan2(flying.vy, flying.vx); ctx.save(); ctx.translate(flying.x, flying.y); ctx.rotate(a); ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(0, 0); ctx.stroke(); ctx.fillStyle = '#9e9e9e'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.fill(); ctx.fillStyle = '#e53935'; ctx.fillRect(-40, -3, 8, 6); ctx.restore(); }
        if (msgT > 0) { ctx.globalAlpha = Math.min(1, msgT * 2); ctx.fillStyle = '#e65100'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(msg, W / 2, H * 0.22); ctx.globalAlpha = 1; }
      },
    };
  }

  // =====================================================================
  // 🔫 총쏘기 — 활쏘기처럼 정면의 사격장을 바라보며 쏴요
  //   끌어서 조준 → 손을 떼면 발사, 과녁 가운데일수록 높은 점수 (멀리 있는 과녁은 점수 ×2)
  // =====================================================================
  function shoot({ ctx, W, H, cv, ctrl, score, over }) {
    const VX = W / 2, VY = H * 0.3;                         // 소실점 (정면 멀리)
    const floorY = (k) => VY + (H * 0.86 - VY) * k;       // 거리 k(0=멀리, 1=가까이) → 바닥 높이
    const LANES = [{ k: 0.42, mul: 2 }, { k: 0.62, mul: 1.5 }, { k: 0.85, mul: 1 }];
    let tgts = LANES.map((l, i) => ({ ...l, x: W * (0.25 + i * 0.25), v: (i % 2 ? -1 : 1) * rand(30, 60) * (1.3 - l.k), holes: [], wob: 0 }));
    let time = 30, pts = 0, ammo = 6, reload = 0, done = false, shots = [], pops = [];
    let aim = null, recoil = 0, flashT = 0, bonus = null, bonusT = rand(5, 9);
    ctrl.innerHTML = `<span class="ar-hint">${t('ar_aimHint')}</span>`;
    const hud = () => score(`⏱ ${Math.ceil(time)} · ${t('st_score')} ${pts}`);
    hud();
    const tg = (o) => { const y = floorY(o.k), r = 52 * o.k; return { cx: o.x, cy: y - r * 2.2, r, y }; };
    const pt = (e) => { const rc = cv.getBoundingClientRect(); return [e.clientX - rc.left, e.clientY - rc.top]; };
    const AIM_UP = 70;                                       // 손가락에 가리지 않게 조준점은 손가락보다 위에
    cv.onpointerdown = (e) => { if (done) return; const [x, y] = pt(e); aim = { x, y: Math.max(10, y - AIM_UP) }; };
    cv.onpointermove = (e) => { if (!aim) return; const [x, y] = pt(e); aim.x = x; aim.y = Math.max(10, y - AIM_UP); };
    cv.onpointerup = () => {
      if (!aim || done) { aim = null; return; }
      const a = { ...aim }; aim = null;
      if (reload > 0 || ammo <= 0) { sfx.empty(); return; }
      ammo--; sfx.squirt(); recoil = 1; flashT = 0.08;
      const g = gunPos(a.x);
      shots.push({ x0: g.mx, y0: g.my, x1: a.x, y1: a.y, t: 0, dur: 0.22 });
      if (ammo <= 0) reload = 1.2;
      hud();
    };
    const gunPos = (ax) => { const gx = W / 2 + ((ax ?? W / 2) - W / 2) * 0.3; return { gx, mx: gx, my: H - 112 + recoil * 10 }; };
    function land(s) {
      // 보너스 풍선 먼저
      if (bonus && Math.hypot(bonus.x - s.x1, bonus.y - s.y1) < 22) {
        pts += 50; sfx.pop(); pops.push({ x: bonus.x, y: bonus.y, txt: '🎈 +50', t: 1 }); api.onGood('🎈 +50!', true); bonus = null; hud(); return;
      }
      // 가까운 과녁이 앞을 가려요 → 가까운 것부터 검사
      for (const o of [...tgts].sort((a, b) => b.k - a.k)) {
        const g = tg(o), d = Math.hypot(s.x1 - g.cx, s.y1 - g.cy);
        if (d < g.r) {
          const ring = 10 - Math.floor((d / g.r) * 10), add = Math.round(ring * o.mul);
          pts += add; o.holes.push([(s.x1 - g.cx) / g.r, (s.y1 - g.cy) / g.r]); o.wob = 0.5; sfx.thunk();
          pops.push({ x: s.x1, y: s.y1 - 10, txt: ring === 10 ? `🎯 +${add}` : `+${add}`, t: 0.9 });
          if (ring === 10) api.onGood(t('ar_bull'), true); else if (ring >= 8) api.onSmall();
          hud(); return;
        }
      }
      pops.push({ x: s.x1, y: s.y1, txt: '💦', t: 0.5 });
    }
    function drawTarget(o) {
      const g = tg(o), wob = Math.sin(o.wob * 30) * o.wob * 0.15;
      // 받침대
      ctx.fillStyle = '#6d4c41'; ctx.fillRect(g.cx - 3 * o.k, g.cy, 6 * o.k, g.y - g.cy);
      ctx.fillRect(g.cx - 18 * o.k, g.y - 4 * o.k, 36 * o.k, 5 * o.k);
      ctx.save(); ctx.translate(g.cx, g.cy); ctx.scale(1 + wob, 1 - wob);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(3, 4, g.r, 0, 7); ctx.fill();
      ['#fff', '#fff', '#222', '#222', '#29b6f6', '#29b6f6', '#ef5350', '#ef5350', '#ffd54f', '#ffd54f'].forEach((c, i) => {
        ctx.beginPath(); ctx.arc(0, 0, g.r * (1 - i / 10), 0, 7); ctx.fillStyle = c; ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.stroke();
      });
      o.holes.forEach(([hx, hy]) => { ctx.fillStyle = 'rgba(2,119,189,.55)'; ctx.beginPath(); ctx.arc(hx * g.r, hy * g.r, Math.max(2.5, g.r * 0.09), 0, 7); ctx.fill(); });   // 물 자국
      ctx.fillStyle = '#4a2f1d'; ctx.font = `bold ${Math.round(11 * o.k + 4)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`×${o.mul}`, 0, g.r + 10 * o.k + 6);
      ctx.restore();
    }
    function drawGun(ax) {
      const { gx, my } = gunPos(ax), tilt = ((ax ?? W / 2) - W / 2) / W * 0.25;
      ctx.save(); ctx.translate(gx, H + 6 + recoil * 10); ctx.rotate(tilt);
      // 손잡이 · 몸통 (뒤에서 본 장난감 물총)
      ctx.fillStyle = '#ff7043';
      ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(-44, -78); ctx.quadraticCurveTo(0, -96, 44, -78); ctx.lineTo(58, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-38, -74); ctx.lineTo(-24, -80); ctx.lineTo(-30, 0); ctx.fill();
      // 물탱크
      ctx.fillStyle = 'rgba(41,182,246,.85)'; ctx.beginPath(); ctx.ellipse(0, -100, 30, 20, 0, 0, 7); ctx.fill();
      const lvl = reload > 0 ? 0 : ammo / 6;
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, -100, 30, 20, 0, 0, 7); ctx.clip();
      ctx.fillStyle = 'rgba(2,119,189,.9)'; ctx.fillRect(-30, -80 - 40 * lvl, 60, 40 * lvl); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(-10, -106, 8, 4, -0.4, 0, 7); ctx.stroke();
      // 총구(앞쪽으로 향해 작아 보이는 원근) + 가늠자
      ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(-16, -84); ctx.lineTo(-9, -118); ctx.lineTo(9, -118); ctx.lineTo(16, -84); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a2f1d'; ctx.beginPath(); ctx.arc(0, -118, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#5d4037'; ctx.fillRect(-14, -126, 8, 10); ctx.fillRect(6, -126, 8, 10);   // 가늠자 홈
      ctx.restore();
      if (flashT > 0) { ctx.fillStyle = 'rgba(179,229,252,.9)'; ctx.beginPath(); ctx.arc(gx, my, 16, 0, 7); ctx.fill(); }
    }
    return {
      tick(dt) {
        if (!done) {
          time -= dt;
          if (reload > 0 && (reload -= dt) <= 0) { ammo = 6; reload = 0; }
          if ((bonusT -= dt) <= 0 && !bonus) { bonus = { x: rand(W * 0.15, W * 0.85), y: H * 0.95, vy: -rand(70, 100), ph: 0 }; bonusT = rand(6, 10); }
          if (time <= 0) { time = 0; done = true; aim = null; sfx.over(); const b = best('arShoot', pts); pts >= 120 ? api.onGood(t('ar_final', { s: pts }), true) : api.onSmall(); over(`${t('ar_final', { s: pts })}<br>${t('st_best')} ${b}`); }
          hud();
        }
        recoil = Math.max(0, recoil - dt * 7); flashT -= dt;
        tgts.forEach((o) => { o.x += o.v * dt; const m = W * (0.5 - 0.42 * o.k) + 20, M = W - m; if (o.x < m || o.x > M) { o.v *= -1; o.x = Math.max(m, Math.min(M, o.x)); } o.wob = Math.max(0, o.wob - dt); });
        if (bonus) { bonus.ph += dt; bonus.y += bonus.vy * dt; bonus.x += Math.sin(bonus.ph * 2) * 20 * dt; if (bonus.y < -30) bonus = null; }
        // 정면 사격장: 하늘 · 뒷벽 · 원근 바닥
        const sky = ctx.createLinearGradient(0, 0, 0, VY); sky.addColorStop(0, '#bfe6ff'); sky.addColorStop(1, '#e8f7ff');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, W, VY);
        ctx.fillStyle = '#a5d6a7'; ctx.fillRect(0, VY - 18, W, 18);                      // 먼 언덕
        const fl = ctx.createLinearGradient(0, VY, 0, H); fl.addColorStop(0, '#c5e1a5'); fl.addColorStop(1, '#8bc34a');
        ctx.fillStyle = fl; ctx.fillRect(0, VY, W, H - VY);
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;                   // 사로(레인) 선이 소실점으로 모여요
        for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(VX + i * 12, VY); ctx.lineTo(VX + i * W * 0.36, H); ctx.stroke(); }
        for (let i = 1; i < 6; i++) { const y = floorY(i / 6); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        // 지붕 차양
        for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#e53935' : '#fff'; ctx.beginPath(); ctx.moveTo((i * W) / 10, 0); ctx.lineTo(((i + 1) * W) / 10, 0); ctx.lineTo(((i + 0.5) * W) / 10, 26); ctx.fill(); }
        [...tgts].sort((a, b) => a.k - b.k).forEach(drawTarget);                         // 먼 과녁부터
        if (bonus) { ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🎈', bonus.x, bonus.y); }
        // 물줄기: 총구에서 앞으로(화면 안쪽) 날아가며 작아져요
        for (const s of shots.slice()) {
          s.t += dt; const u = Math.min(1, s.t / s.dur);
          for (let i = 0; i < 8; i++) {
            const q = Math.max(0, u - i * 0.05); if (q <= 0) continue;
            const x = s.x0 + (s.x1 - s.x0) * q, y = s.y0 + (s.y1 - s.y0) * q - Math.sin(q * Math.PI) * 26;
            ctx.fillStyle = `rgba(41,182,246,${0.85 - i * 0.09})`; ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, 10 * (1 - q * 0.8) - i * 0.5), 0, 7); ctx.fill();
          }
          if (u >= 1 && !s.hit) { s.hit = true; land(s); }
          if (s.t > s.dur + 0.4) shots.splice(shots.indexOf(s), 1);
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        pops.forEach((p) => { p.t -= dt; p.y -= 30 * dt; ctx.globalAlpha = Math.max(0, p.t * 1.6); ctx.font = 'bold 20px sans-serif'; ctx.fillStyle = '#e65100'; ctx.fillText(p.txt, p.x, p.y); ctx.globalAlpha = 1; });
        pops = pops.filter((p) => p.t > 0);
        // 조준점 (조준 중일 때)
        if (aim) {
          ctx.strokeStyle = 'rgba(229,57,53,.9)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(aim.x, aim.y, 14, 0, 7); ctx.moveTo(aim.x - 22, aim.y); ctx.lineTo(aim.x - 6, aim.y); ctx.moveTo(aim.x + 6, aim.y); ctx.lineTo(aim.x + 22, aim.y);
          ctx.moveTo(aim.x, aim.y - 22); ctx.lineTo(aim.x, aim.y - 6); ctx.moveTo(aim.x, aim.y + 6); ctx.lineTo(aim.x, aim.y + 22); ctx.stroke();
          ctx.fillStyle = 'rgba(229,57,53,.9)'; ctx.beginPath(); ctx.arc(aim.x, aim.y, 2, 0, 7); ctx.fill();
        }
        drawGun(aim ? aim.x : W / 2);
        ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#4a2f1d';
        ctx.fillText(reload > 0 ? t('ar_reload') : '💧'.repeat(ammo), 10, H - 16);
        ctx.textBaseline = 'alphabetic';
      },
    };
  }

  return { open, close, get game() { return game; }, get active() { return root.classList.contains('show'); } };
}
