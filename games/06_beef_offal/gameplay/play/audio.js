(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _paused = false;

  function ensureContext() {
    if (_muted || _paused) return null;
    try {
      if (!_ctx) {
        var AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return null;
        _ctx = new AudioCtor();
      }
      if (_ctx && _ctx.state === 'suspended' && _ctx.resume) {
        _ctx.resume();
      }
      return _ctx;
    } catch (e) {
      return null;
    }
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(flag) {
    _muted = !!flag;
    if (_muted && _ctx && _ctx.state === 'running' && _ctx.suspend) {
      try { _ctx.suspend(); } catch (e) {}
    } else if (!_muted && !_paused && _ctx && _ctx.state === 'suspended' && _ctx.resume) {
      try { _ctx.resume(); } catch (e) {}
    }
  }

  function isMuted() {
    return _muted;
  }

  function setPaused(flag) {
    _paused = !!flag;
    if (_paused && _ctx && _ctx.state === 'running' && _ctx.suspend) {
      try { _ctx.suspend(); } catch (e) {}
    } else if (!_paused && !_muted && _ctx && _ctx.state === 'suspended' && _ctx.resume) {
      try { _ctx.resume(); } catch (e) {}
    }
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    var ctx = ensureContext();
    if (!ctx) return;
    try {
      var t0 = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.14, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.015);
    } catch (e) {}
  }

  function noiseBurst(dur, highpassHz, vol, delay) {
    var ctx = ensureContext();
    if (!ctx) return;
    try {
      var t0 = ctx.currentTime + (delay || 0);
      var sampleRate = ctx.sampleRate || 44100;
      var len = Math.max(128, Math.floor(sampleRate * dur));
      var buf = ctx.createBuffer(1, len, sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(highpassHz || 2600, t0);
      filter.Q.setValueAtTime(1.4, t0);
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
    } catch (e) {}
  }

  function playSnip() {
    noiseBurst(0.06, 3600, 0.15, 0);
    tone(1480, 620, 0.055, 'triangle', 0.12, 0);
    tone(320, 480, 0.05, 'sine', 0.07, 0.03);
  }

  function playSeason() {
    noiseBurst(0.09, 4200, 0.14, 0);
    tone(760, 1180, 0.07, 'sine', 0.1, 0.01);
  }

  function playServe(combo) {
    var c = Math.min(8, Math.max(1, combo || 1));
    var scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    var root = scale[c - 1];
    tone(root, root * 1.02, 0.12, 'triangle', 0.18, 0);
    tone(root * 1.5, root * 1.52, 0.18, 'sine', 0.16, 0.055);
    tone(root * 2.0, root * 2.0, 0.22, 'sine', 0.1, 0.105);
  }

  function playCoin() {
    tone(1320, 1760, 0.08, 'sine', 0.12, 0);
    tone(1760, 2093, 0.11, 'sine', 0.1, 0.045);
  }

  function playUpgrade() {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], notes[i] * 1.01, 0.14, 'triangle', 0.15, i * 0.06);
    }
  }

  function playTierUp() {
    var notes = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], notes[i] * 1.02, 0.24, 'triangle', 0.17, i * 0.07);
    }
    tone(196, 146, 0.45, 'sine', 0.18, 0);
  }

  function playStoryChoice() {
    tone(440, 554.37, 0.1, 'triangle', 0.12, 0);
    tone(659.25, 880, 0.14, 'sine', 0.1, 0.06);
  }

  function playBossAlert() {
    tone(220, 196, 0.18, 'sawtooth', 0.1, 0);
    tone(330, 440, 0.22, 'triangle', 0.13, 0.14);
  }

  function playClick() {
    tone(540, 380, 0.04, 'triangle', 0.09, 0);
  }

  function playClear() {
    tone(420, 220, 0.09, 'sine', 0.1, 0);
  }

  function playDayEnd() {
    var notes = [659.25, 783.99, 987.77, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], notes[i], 0.22, 'sine', 0.14, i * 0.09);
    }
  }

  AIGCUtils.Audio = {
    unlock: unlock,
    setMuted: setMuted,
    isMuted: isMuted,
    setPaused: setPaused,
    playSnip: playSnip,
    playSeason: playSeason,
    playServe: playServe,
    playCoin: playCoin,
    playUpgrade: playUpgrade,
    playTierUp: playTierUp,
    playStoryChoice: playStoryChoice,
    playBossAlert: playBossAlert,
    playClick: playClick,
    playClear: playClear,
    playDayEnd: playDayEnd
  };
})();
