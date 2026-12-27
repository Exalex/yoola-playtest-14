(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _unlocked = false;

  function _ensureCtx() {
    if (_ctx) return _ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      _ctx = new AC();
    } catch (e) {
      _ctx = null;
    }
    return _ctx;
  }

  function unlock() {
    var ctx = _ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try { ctx.resume(); } catch (e) {}
    }
    _unlocked = true;
  }

  function setMuted(flag) {
    _muted = Boolean(flag);
  }

  function isMuted() {
    return _muted;
  }

  function toggleMute() {
    _muted = !_muted;
    return _muted;
  }

  function _tone(freq, dur, type, vol, delay, endFreq) {
    if (_muted) return;
    var ctx = _ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    try {
      var now = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.14, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function _noise(dur, vol, delay, highpass) {
    if (_muted) return;
    var ctx = _ensureCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime + (delay || 0);
      var sampleRate = ctx.sampleRate || 44100;
      var frameCount = Math.max(1, Math.floor(sampleRate * dur));
      var buf = ctx.createBuffer(1, frameCount, sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < frameCount; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (frameCount * 0.35));
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(highpass || 1200, now);
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (e) {}
  }

  // 清脆木鱼点按
  function playTap() {
    _tone(640, 0.055, 'triangle', 0.09, 0, 480);
  }

  // 喜锣开席（铜锣低频+金属泛音）
  function playGong() {
    _tone(185, 0.52, 'sawtooth', 0.12, 0, 142);
    _tone(370, 0.44, 'triangle', 0.10, 0.01, 290);
    _tone(740, 0.32, 'sine', 0.07, 0.02, 580);
    _noise(0.28, 0.07, 0, 1600);
  }

  // 收礼金清脆金铃（支持连击升调）
  function playCoin(combo) {
    var step = Math.min(8, Math.max(0, (combo || 1) - 1));
    var pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5, 1567.98];
    var base = pentatonic[step];
    _tone(base, 0.14, 'triangle', 0.13, 0, base * 1.12);
    _tone(base * 1.5, 0.18, 'sine', 0.10, 0.045, base * 1.55);
  }

  // 救场危机警报鼓点
  function playAlert() {
    _tone(240, 0.11, 'square', 0.08, 0, 180);
    _tone(320, 0.12, 'square', 0.08, 0.10, 260);
  }

  // 救场成功爆爽反馈
  function playRescue(combo) {
    var boost = 1 + Math.min(6, (combo || 1) - 1) * 0.08;
    _tone(587 * boost, 0.09, 'triangle', 0.13, 0, 880 * boost);
    _tone(880 * boost, 0.16, 'sine', 0.12, 0.06, 1174 * boost);
    _noise(0.06, 0.05, 0, 2400);
  }

  // 喜庆唢呐升阶/结局号角
  function playFanfare() {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i += 1) {
      _tone(notes[i], 0.22, 'sawtooth', 0.08, i * 0.095, notes[i] * 1.02);
      _tone(notes[i] * 0.5, 0.24, 'triangle', 0.07, i * 0.095, notes[i] * 0.5);
    }
    _noise(0.18, 0.05, 0.3, 1800);
  }

  // 警告/失败低音
  function playFail() {
    _tone(290, 0.16, 'sawtooth', 0.09, 0, 210);
    _tone(205, 0.24, 'triangle', 0.10, 0.14, 150);
  }

  AIGCUtils.Audio = {
    unlock: unlock,
    setMuted: setMuted,
    isMuted: isMuted,
    toggleMute: toggleMute,
    playTap: playTap,
    playGong: playGong,
    playCoin: playCoin,
    playAlert: playAlert,
    playRescue: playRescue,
    playFanfare: playFanfare,
    playFail: playFail,
    isUnlocked: function () { return _unlocked; }
  };
})();
