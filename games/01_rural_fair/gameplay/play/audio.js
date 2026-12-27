(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _suspendedByBg = false;

  function ensureContext() {
    if (_muted || _suspendedByBg) return null;
    if (!_ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        _ctx = new AudioCtx();
      } catch (e) {
        return null;
      }
    }
    if (_ctx && _ctx.state === 'suspended') {
      try { _ctx.resume(); } catch (e) {}
    }
    return _ctx;
  }

  function playTone(freq, endFreq, dur, type, vol, delay) {
    var ctx = ensureContext();
    if (!ctx) return;
    try {
      var t0 = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.14, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  function playClick() {
    playTone(540, 380, 0.055, 'triangle', 0.12, 0);
  }

  function playBuy() {
    playTone(420, 620, 0.07, 'triangle', 0.13, 0);
    playTone(680, 820, 0.08, 'sine', 0.10, 0.05);
  }

  function playCoin(combo) {
    var base = 920 + Math.min(combo || 0, 6) * 70;
    playTone(base, base * 1.28, 0.12, 'sine', 0.16, 0);
    playTone(base * 1.5, base * 1.65, 0.16, 'triangle', 0.12, 0.06);
  }

  function playCashCascade() {
    var notes = [784, 988, 1175, 1568];
    for (var i = 0; i < notes.length; i += 1) {
      playTone(notes[i], notes[i] * 1.04, 0.16, 'triangle', 0.14, i * 0.055);
    }
  }

  function playTierUp() {
    // 喜庆锣鼓五声上行
    var pent = [523, 587, 659, 784, 1046];
    for (var i = 0; i < pent.length; i += 1) {
      playTone(pent[i], pent[i] * 1.03, 0.24, 'triangle', 0.16, i * 0.075);
    }
    playTone(220, 140, 0.38, 'sawtooth', 0.09, 0.02);
  }

  function playAlert() {
    playTone(300, 220, 0.12, 'sine', 0.11, 0);
  }

  function setMuted(m) {
    _muted = Boolean(m);
  }

  function isMuted() {
    return _muted;
  }

  function pauseForBackground() {
    _suspendedByBg = true;
    if (_ctx && _ctx.state === 'running') {
      try { _ctx.suspend(); } catch (e) {}
    }
  }

  function resumeFromBackground() {
    _suspendedByBg = false;
    if (!_muted && _ctx && _ctx.state === 'suspended') {
      try { _ctx.resume(); } catch (e) {}
    }
  }

  AIGCUtils.Audio = {
    unlock: ensureContext,
    playClick: playClick,
    playBuy: playBuy,
    playCoin: playCoin,
    playCashCascade: playCashCascade,
    playTierUp: playTierUp,
    playAlert: playAlert,
    setMuted: setMuted,
    isMuted: isMuted,
    pauseForBackground: pauseForBackground,
    resumeFromBackground: resumeFromBackground
  };
})();
