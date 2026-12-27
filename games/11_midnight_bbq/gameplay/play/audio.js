(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _bgmTimer = null;
  var _bgmPaused = false;
  var _bgmStep = 0;

  function ensureCtx() {
    if (_muted) return null;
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

  function setMuted(flag) {
    _muted = Boolean(flag);
    if (_muted) {
      stopBgm();
    } else if (!_bgmPaused) {
      startBgm();
    }
  }

  function isMuted() {
    return _muted;
  }

  function tone(freq, dur, type, vol, slideTo) {
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.08, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function noiseBurst(dur, highpassHz, vol) {
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var sampleRate = ctx.sampleRate || 44100;
      var len = Math.max(1, Math.floor(sampleRate * dur));
      var buf = ctx.createBuffer(1, len, sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = highpassHz || 2400;
      var gain = ctx.createGain();
      gain.gain.value = vol || 0.06;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch (e) {}
  }

  function playClick() {
    tone(520, 0.055, 'triangle', 0.05, 680);
  }

  function playSizzle() {
    noiseBurst(0.18, 3000, 0.065);
    tone(240, 0.06, 'sine', 0.03, 180);
  }

  function playFlip() {
    noiseBurst(0.14, 3400, 0.06);
    tone(660, 0.07, 'triangle', 0.055, 880);
  }

  function playSpice() {
    noiseBurst(0.22, 4200, 0.075);
    tone(780, 0.06, 'sine', 0.04, 1120);
  }

  function playPerfect(combo) {
    var boost = Math.min(8, combo || 1);
    var base = 523.25 * Math.pow(1.06, boost);
    noiseBurst(0.16, 3600, 0.05);
    tone(base, 0.11, 'triangle', 0.09, base * 1.12);
    setTimeout(function () {
      tone(base * 1.25, 0.14, 'sine', 0.085, base * 1.5);
    }, 55);
  }

  function playBeer() {
    tone(360, 0.07, 'sine', 0.07, 740);
    setTimeout(function () {
      noiseBurst(0.15, 4800, 0.05);
      tone(980, 0.12, 'triangle', 0.065, 1180);
    }, 65);
  }

  function playBurn() {
    tone(190, 0.18, 'sawtooth', 0.06, 95);
    noiseBurst(0.12, 1200, 0.04);
  }

  function playUpgrade() {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      (function (n, idx) {
        setTimeout(function () {
          tone(n, 0.18, 'triangle', 0.085, n * 1.02);
        }, idx * 75);
      })(notes[i], i);
    }
  }

  // 温暖五声音阶深夜街头弹唱氛围循环
  var BGM_NOTES = [261.6, 293.7, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7];

  function startBgm() {
    if (_muted || _bgmTimer) return;
    _bgmPaused = false;
    _bgmTimer = setInterval(function () {
      if (_muted || _bgmPaused) return;
      var n = BGM_NOTES[_bgmStep % BGM_NOTES.length];
      _bgmStep += 1;
      tone(n, 0.34, 'sine', 0.018);
    }, 680);
  }

  function pauseBgm() {
    _bgmPaused = true;
  }

  function resumeBgm() {
    _bgmPaused = false;
    if (!_muted && !_bgmTimer) startBgm();
  }

  function stopBgm() {
    if (_bgmTimer) {
      clearInterval(_bgmTimer);
      _bgmTimer = null;
    }
  }

  AIGCUtils.Audio = {
    setMuted: setMuted,
    isMuted: isMuted,
    playClick: playClick,
    playSizzle: playSizzle,
    playFlip: playFlip,
    playSpice: playSpice,
    playPerfect: playPerfect,
    playBeer: playBeer,
    playBurn: playBurn,
    playUpgrade: playUpgrade,
    startBgm: startBgm,
    pauseBgm: pauseBgm,
    resumeBgm: resumeBgm,
    stopBgm: stopBgm
  };
})();
