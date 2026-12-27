(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _paused = false;

  function ensureCtx() {
    if (_muted || _paused) return null;
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!_ctx) _ctx = new AudioCtx();
      if (_ctx.state === 'suspended' && _ctx.resume) {
        _ctx.resume();
      }
      return _ctx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freq, freqEnd, duration, type, volume, delay) {
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'triangle';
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

  var Audio = {
    setMuted: function (muted) {
      _muted = Boolean(muted);
      if (_muted && _ctx && _ctx.suspend) {
        try { _ctx.suspend(); } catch (e) {}
      }
    },

    isMuted: function () {
      return _muted;
    },

    setPaused: function (paused) {
      _paused = Boolean(paused);
      if (_paused && _ctx && _ctx.suspend) {
        try { _ctx.suspend(); } catch (e) {}
      } else if (!_paused && !_muted && _ctx && _ctx.resume) {
        try { _ctx.resume(); } catch (e) {}
      }
    },

    playClick: function () {
      playTone(540, 680, 0.055, 'triangle', 0.09, 0);
    },

    playBuy: function () {
      playTone(420, 560, 0.07, 'triangle', 0.11, 0);
      playTone(620, 720, 0.06, 'sine', 0.08, 0.05);
    },

    playCoin: function (combo) {
      var step = Math.min(8, combo || 0);
      var base = 760 + step * 55;
      playTone(base, base * 1.25, 0.085, 'sine', 0.14, 0);
      playTone(base * 1.5, base * 1.56, 0.11, 'triangle', 0.11, 0.055);
    },

    playCrateOpen: function () {
      playTone(190, 95, 0.12, 'sawtooth', 0.11, 0);
      playTone(320, 480, 0.09, 'triangle', 0.10, 0.09);
    },

    playInspect: function () {
      playTone(620, 880, 0.07, 'sine', 0.10, 0);
      playTone(880, 1120, 0.09, 'triangle', 0.09, 0.06);
    },

    playFraudBust: function () {
      playTone(480, 720, 0.09, 'square', 0.09, 0);
      playTone(720, 960, 0.12, 'triangle', 0.12, 0.08);
      playTone(960, 1280, 0.16, 'sine', 0.13, 0.16);
    },

    playEventPop: function () {
      playTone(360, 520, 0.09, 'triangle', 0.10, 0);
      playTone(540, 660, 0.12, 'sine', 0.09, 0.07);
    },

    playBossAlert: function () {
      playTone(220, 210, 0.18, 'sawtooth', 0.10, 0);
      playTone(293.66, 285, 0.22, 'sawtooth', 0.10, 0.14);
    },

    playHospital: function () {
      playTone(460, 320, 0.16, 'sine', 0.11, 0);
      playTone(320, 220, 0.20, 'sine', 0.11, 0.15);
    },

    playRest: function () {
      playTone(440, 554, 0.12, 'sine', 0.10, 0);
      playTone(554, 659, 0.15, 'sine', 0.10, 0.10);
    },

    playTreasure: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        playTone(notes[i], notes[i] * 1.02, 0.18, 'triangle', 0.14, i * 0.075);
      }
    },

    playTierUp: function () {
      var notes = [440, 554.37, 659.25, 880, 1108.73];
      for (var i = 0; i < notes.length; i++) {
        playTone(notes[i], notes[i] * 1.01, 0.24, 'triangle', 0.15, i * 0.08);
      }
    },

    playTruck: function () {
      playTone(185, 178, 0.22, 'sawtooth', 0.11, 0);
      playTone(233, 226, 0.24, 'sawtooth', 0.11, 0.02);
      playTone(660, 880, 0.12, 'sine', 0.12, 0.24);
      playTone(880, 1174, 0.16, 'sine', 0.12, 0.34);
    },

    playNextDay: function () {
      playTone(392, 523.25, 0.11, 'sine', 0.10, 0);
      playTone(523.25, 659.25, 0.14, 'triangle', 0.09, 0.07);
    },

    playError: function () {
      playTone(240, 170, 0.11, 'sine', 0.09, 0);
    }
  };

  AIGCUtils.ScrapAudio = Audio;
})();
