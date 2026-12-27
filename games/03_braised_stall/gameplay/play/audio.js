(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _paused = false;

  function ensureCtx() {
    if (_muted || _paused) return null;
    if (!_ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { _ctx = new AC(); } catch (e) { return null; }
    }
    if (_ctx && _ctx.state === 'suspended') {
      try { _ctx.resume(); } catch (e) {}
    }
    return _ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var t0 = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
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

  function playTap() {
    tone(430, 0.05, 'triangle', 0.10, 270, 0);
  }

  function playSizzle() {
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var dur = 0.14;
      var bufSize = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1850;
      filter.Q.value = 1.6;
      var gain = ctx.createGain();
      gain.gain.value = 0.085;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch (e) {}
    tone(220, 0.09, 'sine', 0.09, 390, 0.02);
  }

  function playCoin(combo) {
    var scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    var idx = Math.min(scale.length - 1, Math.max(0, (combo || 1) - 1));
    var base = scale[idx];
    tone(base, 0.09, 'sine', 0.14, base * 1.08, 0);
    tone(base * 1.5, 0.15, 'triangle', 0.11, base * 1.54, 0.04);
  }

  function playSpice() {
    tone(523.25, 0.12, 'triangle', 0.13, 540, 0);
    tone(659.25, 0.14, 'triangle', 0.13, 675, 0.06);
    tone(783.99, 0.18, 'sine', 0.14, 810, 0.12);
  }

  function playMaintain() {
    tone(330, 0.12, 'sine', 0.11, 440, 0);
    tone(493.88, 0.16, 'triangle', 0.12, 587.33, 0.07);
  }

  function playUpgrade() {
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], 0.24, 'triangle', 0.15, notes[i] * 1.02, i * 0.07);
    }
    tone(196, 0.42, 'sine', 0.15, 140, 0);
  }

  function playAlert() {
    tone(415, 0.14, 'sawtooth', 0.08, 310, 0);
    tone(310, 0.18, 'sawtooth', 0.08, 220, 0.13);
  }

  function playStory() {
    tone(392, 0.13, 'triangle', 0.11, 440, 0);
    tone(523.25, 0.18, 'sine', 0.12, 587.33, 0.09);
  }

  function playFail() {
    tone(250, 0.11, 'sawtooth', 0.07, 165, 0);
  }

  function setMuted(m) {
    _muted = !!m;
  }

  function isMuted() {
    return _muted;
  }

  function pauseAll() {
    _paused = true;
    if (_ctx && _ctx.state === 'running') {
      try { _ctx.suspend(); } catch (e) {}
    }
  }

  function resumeAll() {
    _paused = false;
    if (!_muted && _ctx && _ctx.state === 'suspended') {
      try { _ctx.resume(); } catch (e) {}
    }
  }

  AIGCUtils.Audio = {
    playTap: playTap,
    playSizzle: playSizzle,
    playCoin: playCoin,
    playSpice: playSpice,
    playMaintain: playMaintain,
    playUpgrade: playUpgrade,
    playAlert: playAlert,
    playStory: playStory,
    playFail: playFail,
    setMuted: setMuted,
    isMuted: isMuted,
    pauseAll: pauseAll,
    resumeAll: resumeAll
  };
})();
