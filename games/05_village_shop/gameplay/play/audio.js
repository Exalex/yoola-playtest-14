(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _ctx = null;
  var _muted = false;
  var _paused = false;

  function ensureContext() {
    if (_ctx) return _ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) _ctx = new AC();
    } catch (e) {
      _ctx = null;
    }
    return _ctx;
  }

  function unlock() {
    var ctx = ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    } catch (e) {}
  }

  function setMuted(flag) {
    _muted = !!flag;
  }

  function isMuted() {
    return _muted;
  }

  function setPaused(flag) {
    _paused = !!flag;
    if (!_ctx) return;
    try {
      if (_paused && _ctx.state === 'running' && _ctx.suspend) {
        _ctx.suspend();
      } else if (!_paused && _ctx.state === 'suspended' && _ctx.resume) {
        _ctx.resume();
      }
    } catch (e) {}
  }

  function playTone(freq, duration, type, volume, delay, slideTo) {
    if (_muted || _paused) return;
    var ctx = ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      var now = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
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

  function playTap() {
    playTone(540, 0.06, 'triangle', 0.09, 0, 720);
  }

  function playBuy() {
    playTone(260, 0.08, 'triangle', 0.12, 0, 340);
    playTone(390, 0.07, 'sine', 0.08, 0.04, 460);
  }

  function playCash(combo) {
    var boost = Math.min(8, combo || 0) * 35;
    playTone(880 + boost, 0.09, 'sine', 0.14, 0, 1180 + boost);
    playTone(1320 + boost, 0.15, 'triangle', 0.13, 0.055, 1680 + boost);
    playTone(1760 + boost, 0.18, 'sine', 0.08, 0.11, 1980 + boost);
  }

  function playRadio() {
    playTone(660, 0.09, 'square', 0.05, 0, 660);
    playTone(880, 0.12, 'triangle', 0.09, 0.09, 880);
    playTone(1100, 0.16, 'sine', 0.09, 0.19, 1100);
  }

  function playNextDay() {
    playTone(440, 0.09, 'triangle', 0.1, 0, 523);
    playTone(587, 0.11, 'sine', 0.1, 0.07, 659);
  }

  function playEvent() {
    playTone(523, 0.1, 'sine', 0.11, 0, 659);
    playTone(784, 0.16, 'triangle', 0.11, 0.08, 988);
  }

  function playAlert() {
    playTone(420, 0.11, 'sawtooth', 0.06, 0, 340);
    playTone(340, 0.15, 'triangle', 0.09, 0.11, 280);
  }

  function playLedger() {
    playTone(620, 0.06, 'sine', 0.08, 0, 740);
    playTone(840, 0.08, 'triangle', 0.08, 0.05, 920);
  }

  function playUpgrade() {
    var notes = [523, 659, 784, 1046, 1318];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], 0.18, 'triangle', 0.13, i * 0.075, notes[i] * 1.03);
    }
  }

  function playFirework() {
    playTone(320, 0.12, 'sawtooth', 0.05, 0, 920);
    playTone(1240, 0.18, 'triangle', 0.1, 0.11, 620);
    playTone(1580, 0.2, 'sine', 0.09, 0.16, 960);
  }

  AIGCUtils.Audio = {
    unlock: unlock,
    setMuted: setMuted,
    isMuted: isMuted,
    setPaused: setPaused,
    playTap: playTap,
    playBuy: playBuy,
    playCash: playCash,
    playRadio: playRadio,
    playNextDay: playNextDay,
    playEvent: playEvent,
    playAlert: playAlert,
    playLedger: playLedger,
    playUpgrade: playUpgrade,
    playFirework: playFirework
  };
})();
