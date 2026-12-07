// games.js — 아이들을 위한 맞추기 놀이
// 한글 · 숫자 계산 · 영어 단어 · 음악 계이름 · 피아노 · 구구단 · 가위바위보
// 맞추기 문제는 10초 안에 답해요 (시간 막대가 줄어들어요). 가위바위보는 5초.
// 한글 · 영어는 worddb.js 의 문제 은행(각 1000문제)에서 겹치지 않게 차례로 나와요.
// 반려동물이 옆에서 응원하고, 맞히면 기뻐하고 틀리면 고개를 갸웃해요.

import { t, tpick, words, noteNames, getLang } from './i18n.js';
import { VOCAB, KO_Q, EN_Q } from './worddb.js';

const strip = (m) => m.replace(/[^\p{L}\p{M}\p{N}\s!?.,']/gu, '').trim();   // 이모지 빼고 읽어주기
const nm = (i) => noteNames()[i % 7];                                    // 선택한 언어의 계이름

// 계이름 (가온 도 ~ 높은 도)
const NOTES = [
  { i: 0, f: 261.63, step: -2 }, { i: 1, f: 293.66, step: -1 }, { i: 2, f: 329.63, step: 0 }, { i: 3, f: 349.23, step: 1 },
  { i: 4, f: 392.0, step: 2 }, { i: 5, f: 440.0, step: 3 }, { i: 6, f: 493.88, step: 4 }, { i: 7, f: 523.25, step: 5 },
];
const BLACK = [{ f: 277.18, after: 0 }, { f: 311.13, after: 1 }, { f: 369.99, after: 3 }, { f: 415.3, after: 4 }, { f: 466.16, after: 5 }];
// 피아노: 두 옥타브 (가온 도 ~ 두 옥타브 위 도, 흰 건반 15개 · 검은 건반 10개)
const KEYS = Array.from({ length: 15 }, (_, i) => ({ i: i % 7, f: NOTES[i % 7].f * (i >= 14 ? 4 : i >= 7 ? 2 : 1) }));
const BLACKS = [...BLACK, ...BLACK.map((b) => ({ f: b.f * 2, after: b.after + 7 }))];
const SEVEN = NOTES.slice(0, 7);

const rand = (n) => (Math.random() * n) | 0;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickN = (arr, n, not = []) => shuffle(arr.filter((x) => !not.includes(x))).slice(0, n);

// ---------- 피아노 소리 (합성) ----------
let ac = null;
export function playNote(freq, dur = 1.1) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, out = ac.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.5, t + 0.008);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    out.connect(ac.destination);
    [[1, 1], [2, 0.45], [3, 0.22], [4, 0.12], [5, 0.05]].forEach(([h, a]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = freq * h * (1 + (h - 1) * 0.0008);
      g.gain.value = a * 0.6;
      o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
    });
  } catch (e) {}
}

// ---------- 오선지 SVG ----------
function staffSVG(note) {
  const s = 12, W = 230, bottom = 86, x = 140;           // s: 줄 간격
  const lines = Array.from({ length: 5 }, (_, i) => `<line x1="10" x2="${W - 10}" y1="${bottom - i * s}" y2="${bottom - i * s}" />`).join('');
  const y = bottom - note.step * (s / 2);
  const ledger = note.step <= -2 ? `<line x1="${x - 16}" x2="${x + 16}" y1="${bottom + s}" y2="${bottom + s}" />` : '';
  const stemUp = note.step < 4;
  const stem = stemUp ? `<line x1="${x + 8.5}" x2="${x + 8.5}" y1="${y - 2}" y2="${y - 38}" stroke-width="2"/>` : `<line x1="${x - 8.5}" x2="${x - 8.5}" y1="${y + 2}" y2="${y + 38}" stroke-width="2"/>`;
  // 높은음자리표 (단순화한 모양)
  const clef = `<path d="M38 104 C30 104 30 94 38 94 C44 94 44 102 38 104 M40 104 L46 22 C47 12 58 12 56 26 C54 40 26 50 26 70 C26 86 50 90 56 78 C60 68 50 60 42 64 C34 68 36 80 44 80"
    fill="none" stroke="#3a2a1e" stroke-width="2.6" stroke-linecap="round"/>`;
  return `<svg class="qz-staff" viewBox="0 0 ${W} 120" width="${W}" height="120"><g stroke="#3a2a1e" stroke-width="1.6">${lines}${ledger}${stem}</g>${clef}
    <ellipse cx="${x}" cy="${y}" rx="9.5" ry="7" transform="rotate(-20 ${x} ${y})" fill="#3a2a1e"/></svg>`;
}

// ---------- 피아노 건반 ----------
function pianoHTML(showLabels) {
  const kw = 100 / KEYS.length;
  const whites = KEYS.map((k) => `<button class="pk w" data-c="${k.i}" data-f="${k.f}"><span>${showLabels || k.i === 0 ? nm(k.i) : ''}</span></button>`).join('');
  const blacks = BLACKS.map((b) => `<i class="pk b" data-f="${b.f}" style="left:${((b.after + 1) * kw - kw * 0.31).toFixed(2)}%;width:${(kw * 0.62).toFixed(2)}%"></i>`).join('');
  return `<div class="qz-piano">${whites}${blacks}</div>`;
}

export function createGames({ root, speak, onCorrect, onWrong, onFinish, onOpen, onClose, onRps, petName }) {
  let stars = 0;
  try { stars = +(localStorage.getItem('quizStars') || 0); } catch (e) {}
  let game = null, q = null, n = 0, right = 0, streak = 0, level = 0, locked = false, dan = 0;
  let ROUND = 10, timer = null, tLeft = 0, sayTimer = 0;
  const LIMIT = 10;                         // 맞추기 제한 시간 (초)
  const RPS_LIMIT = 5;                      // 가위바위보는 5초
  let curLimit = LIMIT;
  const stopTimer = () => { clearInterval(timer); timer = null; };
  function startTimer(onEnd, limit = LIMIT) {
    stopTimer(); tLeft = curLimit = limit;
    const bar = $('.qz-timer i'), num = $('.qz-timer b');
    timer = setInterval(() => {
      tLeft = Math.max(0, tLeft - 0.1);
      if (bar) { bar.style.width = (tLeft / curLimit) * 100 + '%'; bar.classList.toggle('hurry', tLeft < Math.min(3, curLimit * 0.3)); }
      if (num) num.textContent = Math.ceil(tLeft);
      if (tLeft <= 0) { stopTimer(); onEnd(); }
    }, 100);
  }
  const timerHTML = (limit = LIMIT) => `<div class="qz-timer"><b>${limit}</b><span><i></i></span></div>`;
  const TITLES = { hangul: 'g_letters', math: 'g_math', english: 'g_eng', solfege: 'g_music', piano: 'g_piano', gugu: 'g_gugu', rps: 'g_rps' };
  const ui = getLang;   // 읽어주기 언어 = 선택한 언어

  root.innerHTML = `
    <div class="qz-card">
      <div class="qz-top"><button class="qz-x" aria-label="✕">✕</button><span class="qz-title"></span><span class="qz-stars"></span></div>
      <div class="qz-body"></div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  $('.qz-x').onclick = () => { stopTimer(); game && !solo ? menu() : close(); };
  const setStars = () => { $('.qz-stars').textContent = `⭐ ${stars}`; };

  let solo = false;   // 게임 메뉴에서 바로 연 가위바위보: 끝나면 게임 메뉴로 돌아가요
  function open() { solo = false; root.classList.add('show'); onOpen && onOpen(); menu(); }
  function openGame(g) { solo = true; root.classList.add('show'); root.classList.remove('wide'); onOpen && onOpen(); setStars(); start(g); }
  function close() { stopTimer(); root.classList.remove('show', 'wide'); game = null; const was = solo; solo = false; onClose && onClose(was); }

  function menu() {
    game = null; setStars(); stopTimer(); root.classList.remove('wide');
    $('.qz-title').textContent = t('g_title');
    $('.qz-body').innerHTML = `
      <p class="qz-hello">${t('g_hello', { name: petName() })}</p>
      <div class="qz-menu grid">
        <button data-g="hangul" class="c1"><b>${t('g_lettersBig')}</b><span>${t('g_letters')}</span></button>
        <button data-g="math" class="c2"><b>1+2</b><span>${t('g_math')}</span></button>
        <button data-g="english" class="c3"><b>ABC</b><span>${t('g_eng')}</span></button>
        <button data-g="solfege" class="c4"><b>🎼</b><span>${t('g_music')}</span></button>
        <button data-g="piano" class="c5"><b>🎹</b><span>${t('g_piano')}</span></button>
        <button data-g="gugu" class="c6"><b>2×3</b><span>${t('g_gugu')}</span></button>
      </div>
      <p class="qz-tip">${t('g_tip5')}</p>`;
    root.querySelectorAll('.qz-menu button').forEach((b) => (b.onclick = () => (b.dataset.g === 'gugu' ? pickDan() : start(b.dataset.g))));
    speak(t('g_helloSay', { name: petName() }), ui());
  }

  function pickDan() {
    game = 'gugu';
    $('.qz-title').textContent = t('d_pick');
    $('.qz-body').innerHTML = `<div class="qz-dan">${[2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-d="${d}">${t('d_dan', { d })}</button>`).join('')}<button data-d="0" class="mix">${t('d_mix')}</button></div>
      <div class="qz-table"></div>`;
    root.querySelectorAll('.qz-dan button').forEach((b) => {
      b.onclick = () => { dan = +b.dataset.d; start('gugu'); };
      b.onpointerenter = () => {
        const d = +b.dataset.d;
        $('.qz-table').innerHTML = d ? Array.from({ length: 9 }, (_, i) => `<span>${d} × ${i + 1} = ${d * (i + 1)}</span>`).join('') : '';
      };
    });
    speak(t('d_say'), ui());
  }

  function start(g) {
    game = g; n = 0; right = 0; streak = 0; level = 0; ROUND = g === 'rps' ? 5 : 10;
    $('.qz-title').textContent = t(TITLES[g]) + (g === 'gugu' ? ' · ' + (dan ? t('d_dan', { d: dan }) : t('d_mix')) : '');
    g === 'rps' ? rpsRound() : next();
  }

  // ---------- 가위바위보 ----------
  const HANDS = [['scissors', '✌️', 0], ['rock', '✊', 1], ['paper', '🖐', 2]];
  const handName = (h) => t('r_hands').split('~')[h[2]];
  const BEATS = { scissors: 'paper', rock: 'scissors', paper: 'rock' };
  let rpsW = 0, rpsL = 0;
  function rpsRound() {
    if (n === 0) { rpsW = 0; rpsL = 0; }
    if (n >= ROUND) return rpsFinish();
    n++; locked = false;
    $('.qz-body').innerHTML = `
      <div class="qz-prog"><i style="width:${((n - 1) / ROUND) * 100}%"></i></div>
      <div class="qz-rps-score">${t('r_me')} <b>${rpsW}</b> : <b>${rpsL}</b> ${petName()}</div>
      <div class="qz-rps"><div class="me">❔</div><div class="vs">VS</div><div class="pet shake">✊</div></div>
      <div class="qz-q">${t('r_pick')}</div>
      ${timerHTML(RPS_LIMIT)}
      <div class="qz-choices pics">${HANDS.map(([k, e]) => `<button data-c="${k}">${e}</button>`).join('')}</div>
      <div class="qz-msg"></div>`;
    root.querySelectorAll('.qz-choices button').forEach((b) => (b.onclick = () => rpsPick(b.dataset.c)));
    speak(t('r_chant'), ui());
    startTimer(() => {
      locked = true;
      $('.qz-msg').textContent = t('r_timeUp');
      speak(strip(t('r_timeUp')), ui());
      onWrong && onWrong();
      setTimeout(rpsRound, 1500);
    }, RPS_LIMIT);
  }
  function rpsPick(k) {
    if (locked) return;
    locked = true; stopTimer();
    const pet = HANDS[rand(3)], mine = HANDS.find((h) => h[0] === k);
    $('.qz-rps .me').textContent = mine[1];
    const ph = $('.qz-rps .pet'); ph.classList.remove('shake'); ph.textContent = pet[1]; ph.classList.add('reveal');
    let res = 'draw';
    if (BEATS[k] === pet[0]) res = 'win'; else if (BEATS[pet[0]] === k) res = 'lose';
    if (res === 'win') { rpsW++; stars++; try { localStorage.setItem('quizStars', stars); } catch (e) {} setStars(); }
    if (res === 'lose') rpsL++;
    const msg = { win: t('r_win'), lose: t('r_lose', { name: petName() }), draw: t('r_draw') }[res];
    $('.qz-msg').textContent = `${handName(mine)} vs ${handName(pet)} — ${msg}`;
    $('.qz-rps-score').innerHTML = `${t('r_me')} <b>${rpsW}</b> : <b>${rpsL}</b> ${petName()}`;
    speak(`${handName(pet)}! ${strip(msg)}`, ui());
    onRps && onRps(res);
    if (res === 'draw') n--;                  // 비기면 다시
    setTimeout(rpsRound, 1900);
  }
  function rpsFinish() {
    stopTimer();
    const msg = rpsW > rpsL ? t('r_great') : rpsW < rpsL ? t('r_petWins', { name: petName() }) : t('r_tie');
    $('.qz-body').innerHTML = `
      <div class="qz-big">${rpsW > rpsL ? '🏆' : rpsW < rpsL ? '🐾' : '🤝'}</div>
      <div class="qz-q"><b>${rpsW} : ${rpsL}</b><br>${msg}</div>
      <div class="qz-menu small"><button data-a="again" class="c2"><b>🔁</b><span>${t('b_again')}</span></button><button data-a="menu" class="c3"><b>${solo ? '🎮' : '📚'}</b><span>${t('b_other')}</span></button></div>`;
    $('[data-a=again]').onclick = () => start('rps');
    $('[data-a=menu]').onclick = () => (solo ? close() : menu());
    speak(strip(msg), ui());
    onFinish && onFinish(rpsW >= rpsL ? 9 : 3);
  }

  // ---------- 문제 만들기 ----------
  // ---------- 문제 은행 (한글 · 영어 각 1000문제) ----------
  // 섞은 순서대로 하나씩 꺼내요 → 1000문제를 모두 풀 때까지 같은 문제가 다시 나오지 않아요 (진도는 저장돼요)
  // 순서대로 배열: 한글은 가나다 순, 영어는 ABC 순 (같은 낱말은 그림→낱말 · 낱말→그림 · 첫 글자 · 빈칸 순서)
  const TYPE_ORDER = { p: 0, r: 1, f: 2, m: 3, s: 3 };
  const ORDER = {};
  function orderOf(lang, Q) {
    if (ORDER[lang]) return ORDER[lang];
    const col = lang === 'ko' ? 1 : 2, coll = new Intl.Collator(lang === 'ko' ? 'ko' : 'en');
    return (ORDER[lang] = Q.map((q, i) => i).sort((a, b) =>
      coll.compare(VOCAB[Q[a][1]][col], VOCAB[Q[b][1]][col]) || TYPE_ORDER[Q[a][0]] - TYPE_ORDER[Q[b][0]] || (Q[a][2] ?? 0) - (Q[b][2] ?? 0)));
  }
  // 1000문제를 순서대로 하나씩 (어디까지 풀었는지 저장 → 다음에 이어서)
  function deck(key, lang, Q) {
    const order = orderOf(lang, Q);
    let pos = 0;
    try { pos = +(localStorage.getItem(key) || 0) % Q.length; } catch (e) {}
    try { localStorage.setItem(key, String((pos + 1) % Q.length)); } catch (e) {}
    return { id: order[pos], n: pos };
  }
  const bankTag = (n) => `<div class="qz-bank">${t('q_bank', { n: n + 1 })}</div>`;
  const SAYBTN = ' <button class="qz-say">🔊</button>';
  const V = (i) => VOCAB[i];       // [그림, 한국어, 영어, 분류]

  function makeHangul() {
    if (getLang() !== 'ko') return makeLetters();          // 다른 언어는 그 나라 말 낱말로
    const { id, n } = deck('bankKoOrd', 'ko', KO_Q), qq = KO_Q[id], [type, wi] = qq, w = V(wi), ko = w[1];
    const base = { bank: bankTag(n), praise: ko, word: ko, wordLang: 'ko', replay: () => speak(ko, 'ko') };   // 낱말을 소리로 먼저 읽어줘요
    if (type === 'p') return { ...base, big: w[0], text: t('q_what') + SAYBTN, say: t('q_what'), choices: shuffle([wi, qq[2], qq[3]].map((j) => V(j)[1])), answer: ko };
    if (type === 'r') return { ...base, text: `<div class="qz-word">${ko} <button class="qz-say">🔊</button></div>${t('q_whichPic')}`, say: t('q_whichPic'),
      choices: shuffle([wi, qq[2], qq[3]].map((j) => V(j)[0])), answer: w[0], pics: true };
    const chars = [...ko], pos = type === 'f' ? 0 : qq[2], opts = type === 'f' ? [qq[2], qq[3]] : [qq[3], qq[4]];
    const masked = chars.map((c, i) => (i === pos ? '<span class="qz-blank">□</span>' : c)).join('');
    return { ...base, big: w[0], text: `<b class="qz-masked">${masked}</b>${SAYBTN} — ${type === 'f' ? t('q_first') : t('q_blank')}`,
      say: type === 'f' ? t('q_first') : t('q_blank'), choices: shuffle([chars[pos], ...opts]), answer: chars[pos], letters: true };
  }

  function makeLetters() {
    const WORDS = words();
    const [ans, ...others] = pickN(WORDS, 3);
    if (Math.random() < 0.5) {
      return { big: ans[0], text: t('q_what'), say: t('q_what'), choices: shuffle([ans, ...others].map((w) => w[1])), answer: ans[1], praise: ans[1] };
    }
    const chars = [...ans[1]];
    const firsts = new Set([chars[0]]);
    const opts = [chars[0]];
    for (const w of shuffle(WORDS)) { const f = [...w[1]][0]; if (!firsts.has(f)) { firsts.add(f); opts.push(f); } if (opts.length === 3) break; }
    return { big: ans[0], text: `<b>${'□' + chars.slice(1).join('')}</b> — ${t('q_first')}`, say: t('q_firstSay', { w: ans[1] }), choices: shuffle(opts), answer: chars[0], praise: ans[1], letters: true };
  }

  function numChoices(ans) {
    const set = new Set([ans]);
    while (set.size < 3) { const d = ans + (rand(2) ? 1 : -1) * (1 + rand(3)); if (d >= 0) set.add(d); }
    return shuffle([...set]).map(String);
  }

  function makeMath() {
    let a, b, op;
    const lv = Math.min(level, 4);
    if (lv === 0) { a = 1 + rand(5); b = 1 + rand(5); op = '+'; }
    else if (lv === 1) { a = 2 + rand(8); b = 1 + rand(9); op = '+'; }
    else if (lv === 2) { a = 5 + rand(6); b = 1 + rand(a - 1); op = '−'; }
    else if (lv === 3) { a = 10 + rand(10); b = 1 + rand(9); op = Math.random() < 0.5 ? '+' : '−'; }
    else { a = 2 + rand(8); b = 1 + rand(9); op = '×'; }
    const ans = op === '+' ? a + b : op === '−' ? a - b : a * b;
    const counting = op === '+' && ans <= 10 ? `<div class="qz-count">${'🍎'.repeat(a)} <i>+</i> ${'🍎'.repeat(b)}</div>` : '';
    const sayOp = t({ '+': 'q_plus', '−': 'q_minus', '×': 'q_times' }[op]);
    return { text: `${counting}<div class="qz-eq">${a} ${op} ${b} = ?</div>`, say: t('q_eqSay', { a, op: sayOp, b }), choices: numChoices(ans), answer: String(ans), praise: String(ans) };
  }

  function makeGugu() {
    const a = dan || 2 + rand(8), b = 1 + rand(9), ans = a * b;
    // 같은 단의 다른 답을 보기로 → 단을 외우는 데 도움
    const set = new Set([ans]);
    while (set.size < 3) { const k = 1 + rand(9); set.add(a * k); }
    const dots = a * b <= 30 ? `<div class="qz-dots">${Array.from({ length: b }, () => `<span>${'●'.repeat(a)}</span>`).join('')}</div>` : '';
    return { text: `${dots}<div class="qz-eq">${a} × ${b} = ?</div>`, say: t('q_eqSay', { a, op: t('q_times'), b }), choices: shuffle([...set]).map(String), answer: String(ans), praise: `${a} × ${b} = ${ans}`, praiseSay: String(ans) };
  }

  // 영어 1000문제: 그림 → 영어 · 영어(소리) → 그림 · 첫 알파벳 · 빠진 알파벳
  function makeEnglish() {
    const { id, n } = deck('bankEnOrd', 'en', EN_Q), qq = EN_Q[id], [type, wi] = qq, w = V(wi), en = w[2];
    const local = getLang() === 'ko' ? w[1] : (words().find((x) => x[0] === w[0]) || [])[1];   // 뜻 힌트 (선택한 언어)
    const hint = getLang() !== 'en' && local ? ` <small>(${local})</small>` : '';
    const base = { bank: bankTag(n), praise: en, en: true, word: en, wordLang: 'en', replay: () => speak(en, 'en') };   // 영어 단어를 먼저 읽어줘요
    if (type === 'p') return { ...base, big: w[0], text: `${t('q_inEnglish')}${hint}${SAYBTN}`, say: t('q_inEnglish'), choices: shuffle([wi, qq[2], qq[3]].map((j) => V(j)[2])), answer: en };
    if (type === 'r') return { ...base, text: `<div class="qz-word">${en} <button class="qz-say">🔊</button></div>${t('q_whichPic')}`, say: t('q_whichPic'),
      choices: shuffle([wi, qq[2], qq[3]].map((j) => V(j)[0])), answer: w[0], pics: true };
    const pos = type === 'f' ? 0 : qq[2], opts = type === 'f' ? [qq[2], qq[3]] : [qq[3], qq[4]];
    const masked = [...en].map((c, i) => (i === pos ? '<span class="qz-blank">_</span>' : c)).join('');
    return { ...base, big: w[0], text: `<b class="qz-masked en">${masked}</b> <button class="qz-say">🔊</button><br>${type === 'f' ? t('q_firstLetter') : t('q_missLetter')}${hint}`,
      say: type === 'f' ? t('q_firstLetter') : t('q_missLetter'), choices: shuffle([en[pos], ...opts]), answer: en[pos], letters: true };
  }

  function makeSolfege() {
    const nt = SEVEN[rand(7)];
    const opts = [nt, ...pickN(SEVEN, 2, [nt])];
    if (level < 1 || Math.random() < 0.55) {           // 오선지 보고 맞히기
      return { text: `${staffSVG(nt)}<div>${t('q_note')} <button class="qz-say">🔊</button></div>`, say: t('q_note'),
        replay: () => playNote(nt.f), choices: shuffle(opts.map((o) => nm(o.i))), answer: nm(nt.i), praise: nm(nt.i), notes: true, freq: nt.f };
    }
    // 소리 듣고 맞히기 (처음 '도'를 들려줘서 기준을 잡아줘요)
    const playIt = () => { playNote(261.63, 0.6); setTimeout(() => playNote(nt.f), 700); };
    setTimeout(playIt, 600);
    return { big: '🎵', text: `${t('q_afterDo', { do: nm(0) })} <button class="qz-say">🔁</button>`, say: t('q_afterDo', { do: nm(0) }), replay: playIt,
      choices: shuffle(opts.map((o) => nm(o.i))), answer: nm(nt.i), praise: nm(nt.i), notes: true, freq: nt.f };
  }

  function makePiano() {
    const nt = KEYS[rand(14)];
    if (level < 1) {
      return { piano: true, labels: false, big: '', text: `<div class="qz-eq small">${t('q_press', { n: nm(nt.i) })}</div><small class="qz-tip">${t('q_pressTip', { do: nm(0), n: nm(nt.i) })}</small>`,
        say: t('q_press', { n: nm(nt.i) }), answer: String(nt.i), praise: nm(nt.i), freq: nt.f };
    }
    const playIt = () => playNote(nt.f);
    setTimeout(playIt, 700);
    return { piano: true, labels: true, text: `<div>${t('q_find')} <button class="qz-say">🔁</button></div>`, say: t('q_find'),
      replay: playIt, answer: String(nt.i), praise: nm(nt.i), freq: nt.f };
  }

  function next() {
    locked = false;
    if (n >= ROUND) return finish();
    n++;
    q = { hangul: makeHangul, math: makeMath, english: makeEnglish, solfege: makeSolfege, piano: makePiano, gugu: makeGugu }[game]();
    const body = q.piano
      ? pianoHTML(q.labels)
      : `<div class="qz-choices ${q.pics ? 'pics' : ''} ${q.letters || q.notes ? 'letters' : ''}">${q.choices.map((c) => `<button data-c="${c}">${c}</button>`).join('')}</div>`;
    root.classList.toggle('wide', !!q.piano);
    $('.qz-body').innerHTML = `
      <div class="qz-prog"><i style="width:${((n - 1) / ROUND) * 100}%"></i></div>
      ${q.bank || ''}
      ${q.big ? `<div class="qz-big">${q.big}</div>` : ''}
      <div class="qz-q">${q.text}</div>
      ${timerHTML()}
      ${body}
      <div class="qz-msg"></div>`;
    startTimer(timeUp);
    root.querySelectorAll('.qz-choices button, .qz-piano .w').forEach((b) => (b.onclick = () => answer(b)));
    root.querySelectorAll('.qz-piano .b').forEach((b) => (b.onpointerdown = () => { playNote(+b.dataset.f); b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 200); }));
    const sayBtn = $('.qz-say');
    if (sayBtn) sayBtn.onclick = () => (q.replay ? q.replay() : null);
    clearTimeout(sayTimer);
    if (q.word) {                                    // 🔊 낱말을 먼저 소리로 → 잠시 뒤 문제 읽기
      speak(q.word, q.wordLang);
      const wait = q.wordLang === 'en' ? 700 + q.word.length * 90 : 650 + [...q.word].length * 260;
      const asked = q;
      sayTimer = setTimeout(() => { if (q === asked && !locked) speak(strip(asked.say), ui()); }, wait);
    } else if (q.sayEn) speak(q.sayEn, 'en'); else speak(q.say, ui());
  }

  function timeUp() {
    if (locked) return;
    locked = true; streak = 0;
    const ok = [...root.querySelectorAll('.qz-choices button, .qz-piano .w')].filter((b) => b.dataset.c === q.answer);
    ok.forEach((b) => b.classList.add('ok', 'reveal'));
    if (q.freq) playNote(q.freq);
    $('.qz-msg').textContent = t('q_timeUp', { x: q.praise });
    speak(t('q_timeUpSay', { x: q.praiseSay || q.praise }), ui());
    onWrong && onWrong();
    setTimeout(next, 2200);
  }

  function answer(btn) {
    if (locked) return;
    const c = btn.dataset.c;
    if (btn.dataset.f) playNote(+btn.dataset.f);                         // 피아노 건반 소리
    if (c === q.answer) {
      locked = true; right++; streak++; stars++; stopTimer();
      try { localStorage.setItem('quizStars', stars); } catch (e) {}
      setStars();
      btn.classList.add('ok');
      $('.qz-msg').textContent = tpick('q_cheers');
      if (q.notes && !btn.dataset.f) playNote(q.freq);
      setTimeout(() => (q.en ? speak(`${q.praise}! Great job!`, 'en') : speak(t('q_correct', { x: q.praiseSay || q.praise }), ui())), q.freq ? 500 : 0);
      if ((game === 'math' || game === 'solfege' || game === 'piano') && streak >= 3) { level++; streak = 0; }
      onCorrect && onCorrect();
      setTimeout(next, 1700);
    } else {
      streak = 0;
      btn.classList.add('no');
      if (!btn.dataset.f) btn.disabled = true;
      else setTimeout(() => btn.classList.remove('no'), 400);
      $('.qz-msg').textContent = t('q_again');
      speak(strip(t('q_again')), ui());
      onWrong && onWrong();
    }
  }

  function finish() {
    stopTimer(); root.classList.remove('wide');
    const msg = right >= 9 ? t('f_great') : right >= 6 ? t('f_good') : t('f_ok');
    $('.qz-body').innerHTML = `
      <div class="qz-big">${right >= 9 ? '🏆' : right >= 6 ? '🥇' : '🎈'}</div>
      <div class="qz-q"><b>${t('f_score', { n: ROUND, r: right })}</b><br>${msg}</div>
      <div class="qz-menu small"><button data-a="again" class="c2"><b>🔁</b><span>${t('b_again')}</span></button><button data-a="menu" class="c3"><b>📚</b><span>${t('b_other')}</span></button></div>`;
    $('[data-a=again]').onclick = () => start(game);
    $('[data-a=menu]').onclick = menu;
    if (right >= 6) [0, 1, 2, 3, 4].forEach((i) => setTimeout(() => playNote(NOTES[[0, 2, 4, 7, 7][i]].f, 0.5), i * 160)); // 축하 멜로디
    speak(`${t('f_score', { n: ROUND, r: right })} ${strip(msg)}`, ui());
    onFinish && onFinish(right);
  }

  setStars();
  return { open, openGame, close, get active() { return root.classList.contains('show'); } };
}
