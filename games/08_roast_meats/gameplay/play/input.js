(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _bound = false;
  var _pointerDown = false;
  var _slicingBoard = false;

  function toLogicalPos(clientX, clientY) {
    var canvas = window.canvas;
    var L = AIGCUtils.Layout || {};
    if (!canvas) return { x: clientX, y: clientY };
    var rect = null;
    try {
      if (typeof canvas.getBoundingClientRect === 'function') {
        rect = canvas.getBoundingClientRect();
      }
    } catch (e) {
      rect = null;
    }
    if (rect && rect.width > 0 && rect.height > 0) {
      var logW = L.w || rect.width;
      var logH = L.h || rect.height;
      return {
        x: (clientX - rect.left) * (logW / rect.width),
        y: (clientY - rect.top) * (logH / rect.height)
      };
    }
    return { x: clientX, y: clientY };
  }

  function handleModalClick(px, py, st) {
    var rects = AIGCUtils.Render.getModalRects();
    var hit = AIGCUtils.ViewLayout.hitRect;
    var G = AIGCUtils.Game;

    if (st.screen === 'reward_preview') {
      if (hit(px, py, rects.rp_confirm)) { G.confirmRewardPreview(); return true; }
      if (hit(px, py, rects.rp_cancel)) { G.cancelRewardPreview(); return true; }
      return true;
    }

    if (st.screen === 'story_event') {
      var ev = st.activeEvent;
      if (ev && ev.choices) {
        for (var i = 0; i < ev.choices.length; i++) {
          if (hit(px, py, rects['story_choice_' + i])) {
            G.resolveStoryChoice(i);
            return true;
          }
        }
      }
      return true;
    }

    if (st.screen === 'boss_exam') {
      var ex = st.activeExam;
      if (ex && ex.choices) {
        for (var j = 0; j < ex.choices.length; j++) {
          if (hit(px, py, rects['exam_choice_' + j])) {
            G.resolveBossExamChoice(j);
            return true;
          }
        }
      }
      return true;
    }

    if (st.screen === 'upgrade') {
      if (hit(px, py, rects.close)) { G.closeModal(); return true; }
      if (hit(px, py, rects.tab_shop)) { G.setUpgradeTab('shop'); return true; }
      if (hit(px, py, rects.tab_supply)) { G.setUpgradeTab('supply'); return true; }
      if (st.upgradeTab === 'shop') {
        if (hit(px, py, rects.buy_tier)) { G.buyShopTierUpgrade(); return true; }
        if (hit(px, py, rects.upg_oven)) { G.buyFacilityUpgrade('oven'); return true; }
        if (hit(px, py, rects.upg_gravy)) { G.buyFacilityUpgrade('gravy'); return true; }
        if (hit(px, py, rects.upg_master)) { G.buyFacilityUpgrade('master'); return true; }
        if (hit(px, py, rects.upg_cold)) { G.buyFacilityUpgrade('cold'); return true; }
      } else {
        if (hit(px, py, rects.stock_frozen_bulk)) { G.buyStockBatch('frozen_bulk'); return true; }
        if (hit(px, py, rects.stock_fresh_meitou)) { G.buyStockBatch('fresh_meitou'); return true; }
        if (hit(px, py, rects.stock_black_goose_direct)) { G.buyStockBatch('black_goose_direct'); return true; }
        if (hit(px, py, rects.drink_tea)) { G.drinkHerbalTea(); return true; }
      }
      return true;
    }

    if (st.screen === 'codex') {
      if (hit(px, py, rects.close)) { G.closeModal(); return true; }
      if (hit(px, py, rects.tab_codex)) { G.setCodexTab('codex'); return true; }
      if (hit(px, py, rects.tab_endings)) { G.setCodexTab('endings'); return true; }
      return true;
    }

    if (st.screen === 'vip_event') {
      if (hit(px, py, rects.vip_accept)) { G.triggerRewardVipGoose(); return true; }
      if (hit(px, py, rects.vip_decline)) { G.declineVipOrder(); return true; }
      return true;
    }

    if (st.screen === 'day_end') {
      if (hit(px, py, rects.day_clear_stock)) { G.doEveningClearance(); return true; }
      if (hit(px, py, rects.day_double)) { G.triggerRewardDoubleDay(); return true; }
      if (hit(px, py, rects.day_next) && st.modalOpenSec >= 0.8) { G.nextDay(); return true; }
      if (hit(px, py, rects.day_record)) { G.handleRecordPublish(); return true; }
      if (hit(px, py, rects.day_share)) { G.handleShare(); return true; }
      if (hit(px, py, rects.day_shortcut)) { G.handleAddShortcut(); return true; }
      return true;
    }

    if (st.screen === 'ending_report') {
      if (hit(px, py, rects.end_new_run) && st.modalOpenSec >= 0.8) { G.startNewRunKeepMeta(); return true; }
      if (hit(px, py, rects.end_codex)) { G.openCodexModal('endings'); return true; }
      if (hit(px, py, rects.end_record)) { G.handleRecordPublish(); return true; }
      if (hit(px, py, rects.end_share)) { G.handleShare(); return true; }
      if (hit(px, py, rects.end_shortcut)) { G.handleAddShortcut(); return true; }
      return true;
    }

    if (st.screen === 'paused') {
      if (hit(px, py, rects.pause_resume)) { G.togglePause(); return true; }
      if (hit(px, py, rects.pause_days)) { G.openDaySelect(); return true; }
      if (hit(px, py, rects.pause_codex)) { G.openCodexModal('codex'); return true; }
      if (hit(px, py, rects.pause_restart)) { G.startDay(st.dayIndex); return true; }
      if (hit(px, py, rects.pause_new_run)) { G.startNewRunKeepMeta(); return true; }
      if (hit(px, py, rects.pause_share)) { G.handleShare(); return true; }
      if (hit(px, py, rects.pause_shortcut)) { G.handleAddShortcut(); return true; }
      return true;
    }

    if (st.screen === 'days') {
      if (hit(px, py, rects.days_back)) { G.closeModal(); return true; }
      for (var d = 1; d <= 25; d++) {
        if (hit(px, py, rects['day_pick_' + d])) {
          if (d <= st.maxDayUnlocked) {
            G.startDay(d);
          }
          return true;
        }
      }
      return true;
    }

    return false;
  }

  function updateAimFromX(px, L, st) {
    var m = L.meat;
    var ratio = (px - m.x) / m.w;
    if (ratio < 0.08) ratio = 0.08;
    if (ratio > 0.92) ratio = 0.92;
    st.aimRatio = ratio;
  }

  function onDown(px, py) {
    var st = AIGCUtils.Game.getState();
    if (!st) return;
    _pointerDown = true;
    _slicingBoard = false;

    if (st.screen !== 'playing') {
      handleModalClick(px, py, st);
      return;
    }

    var L = AIGCUtils.ViewLayout.get();
    var hit = AIGCUtils.ViewLayout.hitRect;
    var G = AIGCUtils.Game;

    // Top HUD buttons
    if (hit(px, py, L.hud.codexBtn)) { G.openCodexModal('codex'); return; }
    if (hit(px, py, L.hud.muteBtn)) { G.toggleMute(); return; }
    if (hit(px, py, L.hud.pauseBtn)) { G.togglePause(); return; }

    // 4-Dimension quick interactive pills (Freshness -> Supply, Energy -> Supply/Tea)
    if (hit(px, py, L.statsBar.freshBox) || hit(px, py, L.statsBar.energyBox)) {
      G.openUpgradeDrawer('supply');
      return;
    }

    // VIP floating badge
    if (st.vipAvailable && hit(px, py, L.vipBanner)) {
      G.openVipModal();
      return;
    }

    // Bottom Dock buttons
    if (hit(px, py, L.dock.goldenBtn)) {
      if (st.goldenKnifeTimer <= 0) G.triggerRewardGoldenKnife();
      return;
    }
    if (hit(px, py, L.dock.upgradeBtn)) { G.openUpgradeDrawer('shop'); return; }
    if (hit(px, py, L.dock.chefBtn)) {
      if (st.masterChefTimer <= 0) G.triggerRewardMasterChef();
      return;
    }

    // Cutting board interaction
    var o = st.order;
    if (!o) return;

    if (o.phase === 'sliced') {
      if (hit(px, py, L.pourBtn) || hit(px, py, L.board)) {
        G.pourGravyAndServe();
        return;
      }
    }

    if (o.phase === 'aim' && hit(px, py, L.board)) {
      _slicingBoard = true;
      st.isAiming = true;
      updateAimFromX(px, L, st);
      st.swipeTrail.push({ x: px, y: py, life: 1.0 });
    }
  }

  function onMove(px, py) {
    if (!_pointerDown || !_slicingBoard) return;
    var st = AIGCUtils.Game.getState();
    if (!st || st.screen !== 'playing') return;
    var L = AIGCUtils.ViewLayout.get();
    updateAimFromX(px, L, st);
    st.swipeTrail.push({ x: px, y: py, life: 1.0 });
    if (st.swipeTrail.length > 22) st.swipeTrail.shift();
  }

  function onUp(px, py) {
    if (!_pointerDown) return;
    _pointerDown = false;
    if (_slicingBoard) {
      _slicingBoard = false;
      var st = AIGCUtils.Game.getState();
      if (st && st.screen === 'playing' && st.order && st.order.phase === 'aim') {
        var L = AIGCUtils.ViewLayout.get();
        updateAimFromX(px, L, st);
        AIGCUtils.Game.performSlice(st.aimRatio);
      }
    }
  }

  function bindEvents() {
    if (_bound) return;
    _bound = true;

    if (typeof KwaiBase !== 'undefined' && KwaiBase && KwaiBase.onTouchStart) {
      try {
        KwaiBase.onTouchStart(function (res) {
          var t = res && res.touches && res.touches[0];
          if (!t) return;
          var pos = toLogicalPos(t.clientX, t.clientY);
          onDown(pos.x, pos.y);
        });
        KwaiBase.onTouchMove(function (res) {
          var t = res && res.touches && res.touches[0];
          if (!t) return;
          var pos = toLogicalPos(t.clientX, t.clientY);
          onMove(pos.x, pos.y);
        });
        KwaiBase.onTouchEnd(function (res) {
          var t = res && res.changedTouches && res.changedTouches[0];
          if (!t) return;
          var pos = toLogicalPos(t.clientX, t.clientY);
          onUp(pos.x, pos.y);
        });
      } catch (e) {}
    }

    if (typeof ks === 'undefined' && window.canvas && typeof window.canvas.addEventListener === 'function') {
      window.canvas.addEventListener('pointerdown', function (e) {
        var pos = toLogicalPos(e.clientX, e.clientY);
        onDown(pos.x, pos.y);
      });
      window.addEventListener('pointermove', function (e) {
        if (!_pointerDown) return;
        var pos = toLogicalPos(e.clientX, e.clientY);
        onMove(pos.x, pos.y);
      });
      window.addEventListener('pointerup', function (e) {
        if (!_pointerDown) return;
        var pos = toLogicalPos(e.clientX, e.clientY);
        onUp(pos.x, pos.y);
      });
    }
  }

  AIGCUtils.Input = {
    bindEvents: bindEvents
  };

  bindEvents();
})();
