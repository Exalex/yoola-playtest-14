(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _paused = false;
  var _lastSprayAt = 0;
  var _lastPumpAt = 0;

  function ensureCtx() {
    if (_muted || _paused) return null;
    if (!_ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try { _ctx = new AudioCtx(); } catch (e) { _ctx = null; }
      }
    }
    if (_ctx && _ctx.state === 'suspended' && _ctx.resume) {
      try { _ctx.resume(); } catch (e) {}
    }
    return _ctx;
  }

  function tone(freq, freqEnd, duration, type, volume, delay) {
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd && freqEnd !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.14, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {}
  }

  function noiseBurst(duration, freqCenter, volume) {
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var sampleRate = ctx.sampleRate || 22050;
      var len = Math.max(64, Math.floor(sampleRate * duration));
      var buf = ctx.createBuffer(1, len, sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freqCenter || 1800;
      filter.Q.value = 1.2;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch (e) {}
  }

  function setMuted(flag) {
    _muted = Boolean(flag);
  }

  function isMuted() {
    return _muted;
  }

  function setPaused(flag) {
    _paused = Boolean(flag);
    if (_ctx) {
      try {
        if (_paused && _ctx.suspend) _ctx.suspend();
        else if (!_paused && !_muted && _ctx.resume) _ctx.resume();
      } catch (e) {}
    }
  }

  function playClick() {
    tone(520, 680, 0.06, 'triangle', 0.1);
  }

  function playPumpTick(progress) {
    var now = AIGCUtils._now();
    if (now - _lastPumpAt < 75) return;
    _lastPumpAt = now;
    var base = 240 + Math.min(1, progress || 0) * 420;
    tone(base, base + 55, 0.065, 'sawtooth', 0.06);
  }

  function playTirePop() {
    noiseBurst(0.18, 420, 0.22);
    tone(190, 55, 0.2, 'sawtooth', 0.16);
  }

  function playSpray() {
    var now = AIGCUtils._now();
    if (now - _lastSprayAt < 90) return;
    _lastSprayAt = now;
    noiseBurst(0.085, 2400, 0.06);
  }

  function playWrench() {
    tone(320, 960, 0.07, 'square', 0.085, 0);
    tone(480, 1180, 0.065, 'square', 0.075, 0.055);
  }

  function playPolish() {
    var now = AIGCUtils._now();
    if (now - _lastSprayAt < 100) return;
    _lastSprayAt = now;
    tone(880, 1320, 0.09, 'sine', 0.065);
  }

  function playStepComplete() {
    tone(523, 659, 0.09, 'triangle', 0.13, 0);
    tone(659, 880, 0.12, 'triangle', 0.14, 0.07);
    tone(1046, 1175, 0.18, 'sine', 0.12, 0.14);
  }

  function playCoin(combo) {
    var shift = Math.min(6, combo || 0) * 45;
    tone(880 + shift, 1320 + shift, 0.08, 'sine', 0.14, 0);
    tone(1320 + shift, 1760 + shift, 0.15, 'triangle', 0.12, 0.06);
  }

  function playTierUp() {
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], notes[i] * 1.02, 0.24, 'triangle', 0.15, i * 0.075);
    }
  }

  AIGCUtils.Audio = {
    unlock: ensureCtx,
    setMuted: setMuted,
    isMuted: isMuted,
    setPaused: setPaused,
    playClick: playClick,
    playPumpTick: playPumpTick,
    playTirePop: playTirePop,
    playSpray: playSpray,
    playWrench: playWrench,
    playPolish: playPolish,
    playStepComplete: playStepComplete,
    playCoin: playCoin,
    playTierUp: playTierUp
  };
})();
