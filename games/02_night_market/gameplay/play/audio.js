/* Night Market Procedural WebAudio Synthesizer */
(function () {
  var NM = window.NM = window.NM || {};

  var _ctx = null;
  var _muted = false;
  var _suspended = false;

  function ensureCtx() {
    if (_muted || _suspended) return null;
    if (_ctx) {
      if (_ctx.state === 'suspended' && _ctx.resume) {
        try { _ctx.resume(); } catch (e) {}
      }
      return _ctx;
    }
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      _ctx = new AudioCtx();
    } catch (e) {
      _ctx = null;
    }
    return _ctx;
  }

  function tone(freq, dur, type, gainVal, delaySec, slideTo) {
    var ctx = ensureCtx();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delaySec || 0);
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal || 0.12, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  function playClick() {
    tone(520, 0.06, 'triangle', 0.09, 0, 680);
  }

  function playBuy() {
    tone(420, 0.07, 'sine', 0.1, 0, 560);
    tone(660, 0.08, 'triangle', 0.08, 0.045, 780);
  }

  function playCoin(combo) {
    var step = Math.min(combo || 1, 10);
    var base = 760 + step * 58;
    tone(base, 0.09, 'sine', 0.11, 0, base * 1.18);
    tone(base * 1.5, 0.13, 'triangle', 0.09, 0.045, base * 1.62);
  }

  function playSizzle() {
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var len = Math.floor(ctx.sampleRate * 0.065);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.35;
      }
      var src = ctx.createBufferSource();
      var filter = ctx.createBiquadFilter();
      var gain = ctx.createGain();
      src.buffer = buf;
      filter.type = 'bandpass';
      filter.frequency.value = 3200;
      gain.gain.value = 0.07;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch (e) {}
  }

  function playTierUp() {
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], 0.22, 'triangle', 0.12, i * 0.075, notes[i] * 1.02);
    }
  }

  function playSummary() {
    tone(587.33, 0.12, 'sine', 0.1, 0);
    tone(783.99, 0.14, 'sine', 0.11, 0.08);
    tone(1046.5, 0.24, 'triangle', 0.12, 0.16);
  }

  function playAlert() {
    tone(660, 0.1, 'sine', 0.09, 0, 880);
    tone(880, 0.14, 'sine', 0.09, 0.09, 990);
  }

  function setMuted(flag) {
    _muted = !!flag;
    if (_muted && _ctx && _ctx.suspend) {
      try { _ctx.suspend(); } catch (e) {}
    } else if (!_muted && !_suspended && _ctx && _ctx.resume) {
      try { _ctx.resume(); } catch (e) {}
    }
  }

  function setSuspended(flag) {
    _suspended = !!flag;
    if (_suspended && _ctx && _ctx.suspend) {
      try { _ctx.suspend(); } catch (e) {}
    } else if (!_suspended && !_muted && _ctx && _ctx.resume) {
      try { _ctx.resume(); } catch (e) {}
    }
  }

  function isMuted() {
    return _muted;
  }

  NM.Audio = {
    unlock: ensureCtx,
    playClick: playClick,
    playBuy: playBuy,
    playCoin: playCoin,
    playSizzle: playSizzle,
    playTierUp: playTierUp,
    playSummary: playSummary,
    playAlert: playAlert,
    setMuted: setMuted,
    setSuspended: setSuspended,
    isMuted: isMuted
  };
})();
