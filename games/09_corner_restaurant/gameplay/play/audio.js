(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _suspended = false;

  function ensureContext() {
    if (_muted || _suspended) return null;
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

  function tone(freq, endFreq, dur, type, vol, delay) {
    var ctx = ensureContext();
    if (!ctx) return;
    try {
      var now = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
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

  function noiseBurst(dur, filterFreq, vol) {
    var ctx = ensureContext();
    if (!ctx) return;
    try {
      var sampleRate = ctx.sampleRate || 22050;
      var len = Math.max(1, Math.floor(sampleRate * dur));
      var buf = ctx.createBuffer(1, len, sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i += 1) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = filterFreq || 1600;
      flt.Q.value = 1.2;
      var gain = ctx.createGain();
      var now = ctx.currentTime;
      gain.gain.setValueAtTime(vol || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt);
      flt.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (e) {}
  }

  function setMuted(m) { _muted = Boolean(m); }
  function isMuted() { return _muted; }

  function pauseAll() {
    _suspended = true;
    if (_ctx && _ctx.state === 'running') {
      try { _ctx.suspend(); } catch (e) {}
    }
  }

  function resumeAll() {
    _suspended = false;
    if (!_muted && _ctx && _ctx.state === 'suspended') {
      try { _ctx.resume(); } catch (e) {}
    }
  }

  function playTap() {
    tone(520, 680, 0.06, 'triangle', 0.08, 0);
  }

  function playBuy() {
    tone(480, 720, 0.07, 'sine', 0.1, 0);
    tone(740, 980, 0.09, 'sine', 0.09, 0.055);
  }

  function playSizzle() {
    noiseBurst(0.11, 2100, 0.065);
    tone(190, 260, 0.08, 'sawtooth', 0.03, 0);
  }

  function playServe(isCrit, combo) {
    var lift = Math.min(280, (combo || 0) * 28);
    if (isCrit) {
      noiseBurst(0.14, 2800, 0.08);
      tone(587 + lift, 880 + lift, 0.11, 'triangle', 0.13, 0);
      tone(880 + lift, 1175 + lift, 0.14, 'sine', 0.13, 0.06);
      tone(1318 + lift, 1568 + lift, 0.18, 'sine', 0.11, 0.12);
    } else {
      tone(523 + lift * 0.5, 659 + lift * 0.5, 0.09, 'triangle', 0.1, 0);
      tone(784 + lift * 0.5, 880 + lift * 0.5, 0.11, 'sine', 0.09, 0.055);
    }
  }

  function playScorch() {
    tone(240, 140, 0.14, 'sawtooth', 0.07, 0);
    noiseBurst(0.09, 800, 0.05);
  }

  function playCoin() {
    tone(1046, 1318, 0.07, 'sine', 0.09, 0);
    tone(1318, 1568, 0.09, 'sine', 0.08, 0.045);
  }

  function playTierUp() {
    var notes = [523, 659, 784, 1046, 1318];
    for (var i = 0; i < notes.length; i += 1) {
      tone(notes[i], notes[i] * 1.04, 0.22, 'triangle', 0.13, i * 0.075);
    }
  }

  function playBanquetGong() {
    tone(196, 185, 0.45, 'triangle', 0.15, 0);
    tone(392, 370, 0.38, 'sine', 0.1, 0.02);
    noiseBurst(0.22, 1100, 0.07);
  }

  function playStoryBell() {
    tone(659, 659, 0.14, 'sine', 0.09, 0);
    tone(988, 1046, 0.22, 'triangle', 0.1, 0.08);
  }

  function playBossAlarm() {
    tone(220, 196, 0.35, 'sawtooth', 0.08, 0);
    tone(330, 294, 0.32, 'triangle', 0.11, 0.12);
    noiseBurst(0.18, 950, 0.06);
  }

  function playEndingFanfare() {
    var notes = [523, 659, 784, 988, 1046, 1318];
    for (var i = 0; i < notes.length; i += 1) {
      tone(notes[i], notes[i] * 1.02, 0.28, 'triangle', 0.12, i * 0.09);
    }
  }

  AIGCUtils.Audio = {
    setMuted: setMuted,
    isMuted: isMuted,
    pauseAll: pauseAll,
    resumeAll: resumeAll,
    playTap: playTap,
    playBuy: playBuy,
    playSizzle: playSizzle,
    playServe: playServe,
    playScorch: playScorch,
    playCoin: playCoin,
    playTierUp: playTierUp,
    playBanquetGong: playBanquetGong,
    playStoryBell: playStoryBell,
    playBossAlarm: playBossAlarm,
    playEndingFanfare: playEndingFanfare
  };
})();
