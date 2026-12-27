(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _pausedByBg = false;

  function ensureContext() {
    if (_muted || _pausedByBg) return null;
    if (!_ctx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try { _ctx = new Ctx(); } catch (e) { _ctx = null; }
      }
    }
    if (_ctx && _ctx.state === 'suspended') {
      try { _ctx.resume(); } catch (e) {}
    }
    return _ctx;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    var ctx = ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime + (delay || 0);
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.12, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function noiseBurst(dur, filterFreq, vol, delay) {
    var ctx = ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime + (delay || 0);
    try {
      var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 2400, now);
      filter.Q.setValueAtTime(1.4, now);
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (e) {}
  }

  var PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  AIGCUtils.Audio = {
    unlock: function () { ensureContext(); },
    setMuted: function (m) {
      _muted = Boolean(m);
      if (_muted && _ctx && _ctx.state === 'running') {
        try { _ctx.suspend(); } catch (e) {}
      }
    },
    isMuted: function () { return _muted; },
    onBackground: function () {
      _pausedByBg = true;
      if (_ctx && _ctx.state === 'running') {
        try { _ctx.suspend(); } catch (e) {}
      }
    },
    onForeground: function () {
      _pausedByBg = false;
      if (!_muted && _ctx && _ctx.state === 'suspended') {
        try { _ctx.resume(); } catch (e) {}
      }
    },
    playTap: function () {
      tone(340, 0.055, 'triangle', 0.08, 0, 220);
    },
    playChoice: function () {
      tone(440, 0.07, 'triangle', 0.1, 0, 587.33);
      tone(659.25, 0.12, 'sine', 0.1, 0.05);
    },
    playSizzle: function () {
      noiseBurst(0.18, 3200, 0.09, 0);
      tone(220, 0.08, 'sawtooth', 0.03, 0, 160);
    },
    playSteam: function () {
      noiseBurst(0.22, 1600, 0.085, 0);
      tone(480, 0.09, 'sine', 0.05, 0.02, 620);
    },
    playPour: function () {
      tone(320, 0.07, 'sine', 0.07, 0, 520);
      tone(440, 0.08, 'sine', 0.07, 0.06, 680);
    },
    playGoldenCrisp: function () {
      tone(783.99, 0.11, 'triangle', 0.14, 0, 880);
      tone(1046.5, 0.18, 'sine', 0.14, 0.05, 1318.5);
    },
    playCoin: function (combo) {
      var idx = Math.min(PENTATONIC.length - 1, Math.max(0, (combo || 1) - 1));
      var base = PENTATONIC[idx];
      tone(base, 0.09, 'sine', 0.13, 0);
      tone(base * 1.5, 0.16, 'triangle', 0.12, 0.045);
    },
    playBurn: function () {
      tone(150, 0.18, 'sawtooth', 0.09, 0, 85);
    },
    playAlert: function () {
      tone(310, 0.14, 'sawtooth', 0.09, 0, 220);
      tone(240, 0.18, 'sawtooth', 0.09, 0.14, 170);
    },
    playBossBell: function () {
      tone(392, 0.16, 'triangle', 0.13, 0);
      tone(523.25, 0.22, 'triangle', 0.14, 0.12);
      tone(659.25, 0.3, 'sine', 0.15, 0.24);
    },
    playFever: function () {
      tone(523.25, 0.12, 'triangle', 0.14, 0);
      tone(659.25, 0.12, 'triangle', 0.14, 0.07);
      tone(783.99, 0.14, 'triangle', 0.15, 0.14);
      tone(1046.5, 0.28, 'sine', 0.16, 0.21);
    },
    playTierUp: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], 0.22, 'triangle', 0.14, i * 0.08);
      }
    },
    playEndingFanfare: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], 0.28, 'triangle', 0.15, i * 0.09);
      }
    },
    playUpgrade: function () {
      tone(440, 0.09, 'triangle', 0.12, 0);
      tone(659.25, 0.12, 'triangle', 0.12, 0.06);
      tone(880, 0.18, 'sine', 0.13, 0.12);
    }
  };
})();
