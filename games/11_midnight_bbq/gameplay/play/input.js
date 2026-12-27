(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _bound = false;
  var _lastTouchEndMs = 0;
  var _spiceHoldTimer = null;

  function nowMs() {
    return (AIGCUtils._now && AIGCUtils._now()) || Date.now();
  }

  function toLogicalPos(canvas, clientX, clientY) {
    var w = (AIGCUtils.Layout && AIGCUtils.Layout.w) || 414;
    var h = (AIGCUtils.Layout && AIGCUtils.Layout.h) || 896;
    if (canvas && canvas.getBoundingClientRect) {
      var r = canvas.getBoundingClientRect();
      if (r && r.width > 0 && r.height > 0) {
        return {
          x: ((clientX - r.left) / r.width) * w,
          y: ((clientY - r.top) / r.height) * h
        };
      }
    }
    return { x: clientX, y: clientY };
  }

  function hitTest(x, y) {
    var rects = (AIGCUtils.UI && AIGCUtils.UI.rects) || {};
    var keys = Object.keys(rects);
    for (var i = keys.length - 1; i >= 0; i--) {
      var k = keys[i];
      var r = rects[k];
      if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return { key: k, rect: r };
      }
    }
    return null;
  }

  function dispatchClick(hit) {
    if (!hit) return;
    var key = hit.key;
    var meta = hit.rect.meta || {};
    var G = AIGCUtils.Game;
    var P = AIGCUtils.Platform;
    G.setPress(key);

    // 1. 测试激励遮罩
    if (key === 'ad_confirm') { P.confirmAdOverlay(); return; }
    if (key === 'ad_cancel') { P.cancelAdOverlay(); return; }

    // 2. 图鉴弹窗
    if (key === 'codex_close') { G.toggleCodex(false); return; }
    if (key === 'codex_tab_skewers') { G.setCodexTab('skewers'); return; }
    if (key === 'codex_tab_recipes') { G.setCodexTab('recipes'); return; }
    if (key === 'codex_tab_endings') { G.setCodexTab('endings'); return; }

    // 3. 暂停弹窗
    if (key === 'pause_resume') { G.setPaused(false); return; }
    if (key === 'pause_codex') { G.setPaused(false); G.toggleCodex(true); return; }
    if (key === 'pause_restart') { G.restartRun(); return; }
    if (key === 'pause_home') { G.goHome(); return; }
    if (key === 'pause_share') {
      P.shareReport('pause_share', function (ok, msg) { G.showToast(msg, 2200); });
      return;
    }

    // 4. 顶部常驻操作
    if (key === 'btn_pause') { G.setPaused(true); return; }
    if (key === 'btn_mute') { G.toggleMute(); return; }
    if (key === 'btn_codex') { G.toggleCodex(true); return; }

    // 5. 首页与终局页按钮
    if (key === 'home_start') { G.startFromHome(); return; }
    if (key === 'home_codex') { G.toggleCodex(true); return; }
    if (key === 'home_shortcut' || key === 'btn_shortcut_float' || key === 'end_shortcut') {
      P.addShortcut(function (ok, msg) { G.showToast(msg, 2400); });
      return;
    }
    if (key === 'end_share') {
      var st = G.getState();
      P.shareReport(st.ending ? st.ending.title : 'yanhuo', function (ok, msg) { G.showToast(msg, 2400); });
      return;
    }
    if (key === 'end_record') {
      P.toggleRecord(function (msg) { G.showToast(msg, 2400); });
      return;
    }
    if (key === 'end_codex') { G.toggleCodex(true); return; }
    if (key === 'end_replay') { G.restartRun(); return; }

    // 6. 事件/暗线/生死考选项
    if (key.indexOf('ev_opt_') === 0) {
      G.chooseEventOption(meta.index);
      return;
    }

    // 7. 收摊结算弹窗
    if (key === 'btn_rew_double') { G.triggerRewardDoubleSettle(); return; }
    if (key === 'btn_settle_ok') { G.confirmSettlement(false); return; }

    // 8. 炭火烤串操作台
    if (key.indexOf('slot_') === 0) { G.tapGrillSlot(meta.index); return; }
    if (key === 'btn_spice') { G.applySpiceAll(); return; }
    if (key === 'btn_fan') { G.fanCharcoal(); return; }
    if (key === 'btn_beer') { G.sellIceBeer(); return; }
    if (key === 'btn_rew_lock') { G.triggerRewardGoldenLock(); return; }
    if (key === 'btn_rew_master') { G.triggerRewardMasterCook(); return; }
    if (key === 'btn_finish_shift') { G.finishGrillShift(); return; }
    if (key.indexOf('pick_') === 0) { G.selectSkewer(meta.id); return; }

    // 9. 备货与升级台
    if (key === 'btn_smart_stock') { G.smartRestock(); return; }
    if (key === 'btn_rew_brother') { G.triggerRewardBrotherClear(); return; }
    if (key.indexOf('buy_') === 0) { G.buySkewerPack(meta.id, 5); return; }
    if (key.indexOf('upg_') === 0) { G.buyUpgrade(meta.id); return; }
    if (key === 'btn_rest') { G.restRecover(); return; }
    if (key === 'btn_next_night') { G.startNextNight(); return; }
  }

  function clearSpiceHold() {
    if (_spiceHoldTimer) {
      clearInterval(_spiceHoldTimer);
      _spiceHoldTimer = null;
    }
  }

  function handlePointerDown(canvas, clientX, clientY) {
    var pos = toLogicalPos(canvas, clientX, clientY);
    var hit = hitTest(pos.x, pos.y);
    if (!hit) return;
    dispatchClick(hit);

    // 支持长按「刷油撒孜然」持续撒料增强手操感
    if (hit.key === 'btn_spice') {
      clearSpiceHold();
      _spiceHoldTimer = setInterval(function () {
        AIGCUtils.Game.applySpiceAll();
      }, 420);
    }
  }

  function bindInput() {
    if (_bound || !window.canvas) return;
    _bound = true;
    var canvas = window.canvas;

    canvas.addEventListener('touchstart', function (e) {
      if (e.preventDefault) e.preventDefault();
      var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
      if (t) handlePointerDown(canvas, t.clientX, t.clientY);
    }, { passive: false });

    canvas.addEventListener('touchmove', function (e) {
      if (e.preventDefault) e.preventDefault();
    }, { passive: false });

    canvas.addEventListener('touchend', function (e) {
      if (e.preventDefault) e.preventDefault();
      _lastTouchEndMs = nowMs();
      clearSpiceHold();
    }, { passive: false });

    canvas.addEventListener('mousedown', function (e) {
      if (nowMs() - _lastTouchEndMs < 400) return;
      handlePointerDown(canvas, e.clientX, e.clientY);
    });

    canvas.addEventListener('mouseup', function () {
      clearSpiceHold();
    });
  }

  function waitBind() {
    if (window.canvas) bindInput();
    else requestAnimationFrame(waitBind);
  }
  waitBind();

  AIGCUtils.Input = {
    hitTest: hitTest
  };
})();
