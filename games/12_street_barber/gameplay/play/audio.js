/**
 * audio.js — 纯 WebAudio API 程序化理发店拟真音效合成器（零外链、支持静音与暂停）
 */
(function () {
  var SB = window.StreetBarber = window.StreetBarber || {};

  var ctx = null;
  var muted = false;
  var paused = false;
  var lastBgmBeat = 0;
  var bgmStep = 0;
  var BGM_NOTES = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23];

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
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.08, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  function playSnip() {
    tone(190, 0.055, 'sawtooth', 0.045, 130);
    tone(980, 0.035, 'triangle', 0.035, 1520, 0.01);
  }

  function playPerfect() {
    tone(523.25, 0.14, 'triangle', 0.09, 523.25, 0);
    tone(659.25, 0.14, 'triangle', 0.09, 659.25, 0.06);
    tone(783.99, 0.18, 'sine', 0.10, 783.99, 0.12);
    tone(1046.5, 0.24, 'sine', 0.08, 1046.5, 0.18);
  }

  function playCoin() {
    tone(987.77, 0.08, 'sine', 0.08, 987.77, 0);
    tone(1318.5, 0.20, 'sine', 0.09, 1318.5, 0.06);
  }

  function playOops() {
    tone(220, 0.14, 'sawtooth', 0.07, 140, 0);
    tone(160, 0.22, 'sawtooth', 0.07, 95, 0.10);
  }

  function playPop() {
    tone(420, 0.055, 'sine', 0.06, 680, 0);
  }

  function playUpgrade() {
    tone(392.0, 0.12, 'triangle', 0.09, 392.0, 0);
    tone(493.88, 0.12, 'triangle', 0.09, 493.88, 0.08);
    tone(587.33, 0.14, 'triangle', 0.09, 587.33, 0.16);
    tone(783.99, 0.30, 'sine', 0.11, 783.99, 0.24);
  }

  function tickBgm(nowMs) {
    if (muted || paused || !ctx || ctx.state !== 'running') return;
    if (nowMs - lastBgmBeat < 520) return;
    lastBgmBeat = nowMs;
    var n = BGM_NOTES[bgmStep % BGM_NOTES.length];
    bgmStep++;
    tone(n * 0.5, 0.22, 'sine', 0.018, n * 0.5, 0);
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

  SB.Audio = {
    unlock: unlock,
    snip: playSnip,
    perfect: playPerfect,
    coin: playCoin,
    oops: playOops,
    pop: playPop,
    upgrade: playUpgrade,
    tickBgm: tickBgm,
    setMuted: setMuted,
    isMuted: isMuted,
    setPaused: setPaused
  };
})();
