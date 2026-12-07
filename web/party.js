// party.js — 동요 댄스파티 음악
// 저작권이 끝난 전래 멜로디만 연주해요 (가사 없이 멜로디 + 베이스 + 신나는 드럼).
// (leader 값은 예전 고정 리더 — 지금은 파티를 열 때마다 주인공을 랜덤으로 뽑아요)
// 음표: [MIDI 번호(0 = 쉼표), 박자]

export const SONGS = [
  { id: 'star', leader: 'whitebunny', title: '반짝반짝 작은 별', emoji: '⭐', bpm: 116, notes: [
    [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2], [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2],
    [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2], [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2],
    [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2], [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2]] },
  { id: 'plane', leader: 'corgi', title: '떴다 떴다 비행기', emoji: '✈️', bpm: 126, notes: [
    [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [64, 1], [64, 2], [62, 1], [62, 1], [62, 2], [64, 1], [67, 1], [67, 2],
    [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [64, 1], [64, 1], [64, 1], [62, 1], [62, 1], [64, 1], [62, 1], [60, 4]] },
  { id: 'jingle', leader: 'husky', title: '징글벨', emoji: '🔔', bpm: 138, notes: [
    [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
    [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5], [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2],
    [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
    [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5], [67, 1], [67, 1], [65, 1], [62, 1], [60, 4]] },
  { id: 'bridge', leader: 'siamese', title: '런던 다리', emoji: '🌉', bpm: 120, notes: [
    [67, 1.5], [69, 0.5], [67, 1], [65, 1], [64, 1], [65, 1], [67, 2], [62, 1], [64, 1], [65, 2], [64, 1], [65, 1], [67, 2],
    [67, 1.5], [69, 0.5], [67, 1], [65, 1], [64, 1], [65, 1], [67, 2], [62, 2], [67, 2], [64, 1], [60, 3]] },
  { id: 'oldmac', leader: 'golden', title: '올드 맥도널드', emoji: '🐮', bpm: 132, notes: [
    [60, 1], [60, 1], [60, 1], [55, 1], [57, 1], [57, 1], [55, 2], [64, 1], [64, 1], [62, 1], [62, 1], [60, 3], [55, 1],
    [60, 1], [60, 1], [60, 1], [55, 1], [57, 1], [57, 1], [55, 2], [64, 1], [64, 1], [62, 1], [62, 1], [60, 4]] },
  { id: 'row', leader: 'lop', title: '노를 저어라', emoji: '🚣', bpm: 104, notes: [
    [60, 1], [60, 1], [60, 0.75], [62, 0.25], [64, 1], [64, 0.75], [62, 0.25], [64, 0.75], [65, 0.25], [67, 2],
    [72, 0.3333], [72, 0.3333], [72, 0.3333], [67, 0.3333], [67, 0.3333], [67, 0.3333], [64, 0.3333], [64, 0.3333], [64, 0.3333], [60, 0.3333], [60, 0.3333], [60, 0.3333],
    [67, 0.75], [65, 0.25], [64, 0.75], [62, 0.25], [60, 2]] },
  { id: 'ode', leader: 'ragdoll', title: '환희의 송가', emoji: '🎻', bpm: 124, notes: [
    [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [64, 1.5], [62, 0.5], [62, 2],
    [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [62, 1.5], [60, 0.5], [60, 2]] },
  { id: 'frere', leader: 'toypoodle', title: '자크 형제', emoji: '🔔', bpm: 120, notes: [
    [60, 1], [62, 1], [64, 1], [60, 1], [60, 1], [62, 1], [64, 1], [60, 1], [64, 1], [65, 1], [67, 2], [64, 1], [65, 1], [67, 2],
    [67, 0.5], [69, 0.5], [67, 0.5], [65, 0.5], [64, 1], [60, 1], [67, 0.5], [69, 0.5], [67, 0.5], [65, 0.5], [64, 1], [60, 1],
    [60, 1], [55, 1], [60, 2], [60, 1], [55, 1], [60, 2]] },
];
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
// 멜로디 음에 어울리는 간단한 베이스 (C장조 I · IV · V)
const bassFor = (m) => { const pc = m % 12; return [5, 9].includes(pc) ? 41 : [2, 7, 11].includes(pc) ? 43 : 36; };

export function createSongPlayer() {
  let ac = null, master = null, timers = [], playing = false;

  function ctx() {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    if (!master) { master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination); }
    return ac;
  }
  function lead(f, t, d) {
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    o1.type = 'square'; o2.type = 'triangle'; o1.frequency.value = f; o2.frequency.value = f * 2;
    lp.type = 'lowpass'; lp.frequency.value = 2600;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.015);
    g.gain.setValueAtTime(0.13, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d * 0.95);
    o1.connect(lp); o2.connect(lp); lp.connect(g).connect(master);
    o1.start(t); o2.start(t); o1.stop(t + d); o2.stop(t + d);
  }
  function bass(f, t, d) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d * 0.9);
    o.connect(g).connect(master); o.start(t); o.stop(t + d);
  }
  let noiseBuf = null;
  function noise(t, d, freq, vol) {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + d);
  }
  function kick(t) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.25);
  }

  /** 노래 재생: onBeat(박 번호, 한 박 길이), onEnd() */
  function play(song, { loops = 2, onBeat, onEnd } = {}) {
    stop(); ctx(); playing = true;
    const spb = 60 / song.bpm, start = ac.currentTime + 0.15;
    const len = song.notes.reduce((s, n) => s + n[1], 0);
    for (let l = 0; l < loops; l++) {
      let b = l * len;
      for (const [m, d] of song.notes) {
        const t = start + b * spb;
        if (m) lead(midi(m), t, d * spb);
        if (Math.abs(b % 2) < 1e-3 || Math.abs(b % 2 - 2) < 1e-3) bass(midi(bassFor(m || 60)), t, spb * 1.8);
        b += d;
      }
    }
    const total = len * loops;
    for (let b = 0; b < total; b++) {
      const t = start + b * spb;
      kick(t);
      if (b % 2 === 1) noise(t, 0.16, 1500, 0.5);                 // 짝!
      noise(t, 0.04, 7000, 0.15); noise(t + spb / 2, 0.04, 7000, 0.1); // 치키치키
      const delay = (t - ac.currentTime) * 1000;
      timers.push(setTimeout(() => playing && onBeat && onBeat(b, spb), delay));
    }
    timers.push(setTimeout(() => { playing = false; onEnd && onEnd(); }, (start - ac.currentTime + total * spb) * 1000 + 300));
    return total * spb;
  }

  function stop() {
    playing = false;
    timers.forEach(clearTimeout); timers = [];
    if (master) { const old = master; old.gain.setTargetAtTime(0, ac.currentTime, 0.05); setTimeout(() => old.disconnect(), 400); master = null; }
  }

  return { play, stop, get playing() { return playing; } };
}
