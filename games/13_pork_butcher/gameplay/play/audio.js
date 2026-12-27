/**
 * audio.js — 《菜场猪肉档：一刀准传奇》纯 WebAudio API 拟真菜场音效合成器
 * 零外链，支持一键静音与暂停自动静音。
 */
(function () {
  var PB = window.PorkButcher = window.PorkButcher || {};

  var ctx = null;
  var muted = false;
  var paused = false;
  var lastBgmBeat = 0;
  var bgmStep = 0;
  // 热闹明快的市井五声音阶早市小调
  var BGM_NOTES = [293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 220.0];

  function ensureCtx() {
    if (muted || paused) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, freqEnd, delay) {
    var c = ensureCtx();
    if (!c) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(35, freqEnd), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.08, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  // 铁木墩厚重落刀声 + 钢刃破风清脆感
  function playChop() {
    tone(145, 0.085, 'triangle', 0.14, 52, 0);
    tone(95, 0.095, 'sine', 0.13, 42, 0.005);
    tone(1280, 0.04, 'sawtooth', 0.032, 620, 0);
  }

  // 「神刀一刀准」金声玉振 + 喝彩和弦
  function playPerfect() {
    playChop();
    tone(587.33, 0.12, 'triangle', 0.095, 587.33, 0.04);
    tone(739.99, 0.14, 'triangle', 0.095, 739.99, 0.10);
    tone(880.0, 0.18, 'sine', 0.105, 880.0, 0.16);
    tone(1174.66, 0.28, 'sine', 0.09, 1174.66, 0.22);
  }

  // 铜板入账清脆叮当
  function playCoin() {
    tone(1046.5, 0.075, 'sine', 0.08, 1046.5, 0);
    tone(1567.98, 0.18, 'sine', 0.09, 1567.98, 0.055);
  }

  // 灌香肠滋滋丰收音
  function playSausage() {
    tone(330, 0.08, 'triangle', 0.07, 440, 0);
    tone(440, 0.10, 'triangle', 0.08, 660, 0.07);
    tone(660, 0.16, 'sine', 0.09, 880, 0.15);
  }

  // 切歪低沉闷响
  function playOops() {
    tone(210, 0.13, 'sawtooth', 0.065, 130, 0);
    tone(148, 0.20, 'sawtooth', 0.065, 88, 0.09);
  }

  function playPop() {
    tone(460, 0.05, 'sine', 0.055, 720, 0);
  }

  // 升阶/大考捷报鼓乐
  function playUpgrade() {
    tone(392.0, 0.11, 'triangle', 0.09, 392.0, 0);
    tone(493.88, 0.11, 'triangle', 0.09, 493.88, 0.08);
    tone(587.33, 0.14, 'triangle', 0.095, 587.33, 0.16);
    tone(783.99, 0.28, 'sine', 0.11, 783.99, 0.24);
  }

  function tickBgm(nowMs) {
    if (muted || paused || !ctx || ctx.state !== 'running') return;
    if (nowMs - lastBgmBeat < 560) return;
    lastBgmBeat = nowMs;
    var n = BGM_NOTES[bgmStep % BGM_NOTES.length];
    bgmStep++;
    tone(n * 0.5, 0.20, 'sine', 0.015, n * 0.5, 0);
  }

  function setMuted(v) {
    muted = !!v;
  }

  function isMuted() {
    return muted;
  }

  function setPaused(v) {
    paused = !!v;
  }

  function unlock() {
    ensureCtx();
  }

  PB.Audio = {
    unlock: unlock,
    chop: playChop,
    perfect: playPerfect,
    coin: playCoin,
    sausage: playSausage,
    oops: playOops,
    pop: playPop,
    upgrade: playUpgrade,
    tickBgm: tickBgm,
    setMuted: setMuted,
    isMuted: isMuted,
    setPaused: setPaused
  };
})();
