(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _muted = false;
  var _paused = false;
  var _ctx = null;
  var _isKwai = typeof ks !== 'undefined';

  var SFX_PATHS = {
    chop: 'res/Audio/chop-clean.wav',
    perfect: 'res/Audio/chop-perfect.wav',
    gravy: 'res/Audio/gravy-pour.wav',
    coin: 'res/Audio/coin-burst.wav',
    upgrade: 'res/Audio/tier-upgrade.wav',
    combo: 'res/Audio/combo-bell.wav',
    tap: 'res/Audio/button-tap.wav'
  };

  function getAudioCtx() {
    if (_isKwai) return null;
    if (_ctx) {
      if (_ctx.state === 'suspended' && typeof _ctx.resume === 'function') {
        try { _ctx.resume(); } catch (e) {}
      }
      return _ctx;
    }
    try {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      _ctx = new Ctor();
      return _ctx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freq, endFreq, duration, volume, waveType, delay) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = waveType || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {}
  }

  function playNoiseBurst(duration, volume, filterFreq, delay) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime + (delay || 0);
      var sampleRate = ctx.sampleRate || 44100;
      var frameCount = Math.max(128, Math.floor(sampleRate * duration));
      var buf = ctx.createBuffer(1, frameCount, sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < frameCount; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 1200, now);
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (e) {}
  }

  function playSfx(name) {
    if (_muted || _paused) return;
    if (_isKwai && typeof KwaiMedia !== 'undefined' && KwaiMedia && KwaiMedia.Audio && SFX_PATHS[name]) {
      try {
        KwaiMedia.Audio.playSfx(SFX_PATHS[name]);
        return;
      } catch (e) {}
    }

    if (name === 'chop') {
      playNoiseBurst(0.065, 0.22, 1600, 0);
      playTone(220, 82, 0.09, 0.22, 'triangle', 0);
    } else if (name === 'perfect') {
      playNoiseBurst(0.06, 0.2, 2200, 0);
      playTone(280, 96, 0.08, 0.2, 'triangle', 0);
      playTone(880, 1320, 0.14, 0.16, 'sine', 0.04);
      playTone(1320, 1760, 0.22, 0.15, 'sine', 0.11);
    } else if (name === 'gravy') {
      playNoiseBurst(0.18, 0.14, 900, 0);
      playTone(340, 520, 0.16, 0.11, 'sine', 0.02);
    } else if (name === 'coin') {
      playTone(1046, 1568, 0.09, 0.13, 'sine', 0);
      playTone(1318, 2093, 0.12, 0.12, 'sine', 0.06);
      playTone(1568, 2349, 0.14, 0.1, 'triangle', 0.12);
    } else if (name === 'combo') {
      playTone(659, 988, 0.12, 0.13, 'triangle', 0);
      playTone(988, 1318, 0.16, 0.13, 'sine', 0.07);
    } else if (name === 'upgrade') {
      playTone(523, 659, 0.12, 0.15, 'triangle', 0);
      playTone(659, 784, 0.12, 0.15, 'triangle', 0.09);
      playTone(784, 1046, 0.22, 0.17, 'sine', 0.18);
      playTone(1046, 1568, 0.3, 0.14, 'sine', 0.28);
    } else if (name === 'tap') {
      playTone(520, 680, 0.055, 0.09, 'sine', 0);
    }
  }

  function setMuted(m) {
    _muted = !!m;
  }

  function isMuted() {
    return _muted;
  }

  function setPaused(p) {
    _paused = !!p;
    if (_ctx) {
      try {
        if (_paused && _ctx.state === 'running') _ctx.suspend();
        else if (!_paused && _ctx.state === 'suspended') _ctx.resume();
      } catch (e) {}
    }
  }

  AIGCUtils.Audio = {
    play: playSfx,
    setMuted: setMuted,
    isMuted: isMuted,
    setPaused: setPaused
  };
})();
