(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var _bound = false;

  function toLogicalPos(clientX, clientY) {
    var canvas = window.canvas;
    var L = AIGCUtils.Layout;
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

  function handleModalTap(px, py, st) {
    var rects = AIGCUtils.Render.getModalRects();
    var hit = AIGCUtils.Layout.hitRect;
    var G = AIGCUtils.Game;

    if (st.screen === 'splash') {
      if (hit(px, py, rects.splash_enter)) { G.resumeFromHome(); return true; }
      return true;
    }

    if (st.screen === 'event') {
      if (hit(px, py, rects.event_a)) { G.resolveEvent('A'); return true; }
      if (hit(px, py, rects.event_b)) { G.resolveEvent('B'); return true; }
      return true;
    }

    if (st.screen === 'ledger') {
      if (hit(px, py, rects.ledger_approve)) { G.decideCreditOffer(true); return true; }
      if (hit(px, py, rects.ledger_reject)) { G.decideCreditOffer(false); return true; }
      if (hit(px, py, rects.ledger_close)) { G.closeLedger(); return true; }
      return true;
    }

    if (st.screen === 'codex') {
      if (hit(px, py, rects.codex_tab_snacks)) { G.setCodexTab('snacks'); return true; }
      if (hit(px, py, rects.codex_tab_recipes)) { G.setCodexTab('recipes'); return true; }
      if (hit(px, py, rects.codex_tab_endings)) { G.setCodexTab('endings'); return true; }
      if (hit(px, py, rects.codex_close)) { G.closeCodex(); return true; }
      return true;
    }

    if (st.screen === 'festival_settle') {
      if (hit(px, py, rects.fest_double)) { G.triggerFestivalDouble(); return true; }
      if (hit(px, py, rects.fest_skip)) { G.dismissFestivalSettle(); return true; }
      return true;
    }

    if (st.screen === 'low_funds') {
      if (hit(px, py, rects.lf_truck)) { G.triggerSupplyTruck(); return true; }
      if (hit(px, py, rects.lf_skip)) { G.dismissLowFunds(); return true; }
      return true;
    }

    if (st.screen === 'clinic') {
      if (hit(px, py, rects.clinic_truck)) { G.triggerSupplyTruck(); return true; }
      if (hit(px, py, rects.clinic_skip)) { G.dismissClinic(); return true; }
      return true;
    }

    if (st.screen === 'paused') {
      if (hit(px, py, rects.pause_resume)) { G.togglePause(); return true; }
      if (hit(px, py, rects.pause_restart)) { G.restartGame(); return true; }
      if (hit(px, py, rects.pause_levels)) { G.openDaySelect(); return true; }
      if (hit(px, py, rects.pause_home)) { G.goHome(); return true; }
      if (hit(px, py, rects.pause_share)) { G.handleShare(); return true; }
      return true;
    }

    if (st.screen === 'levels') {
      if (hit(px, py, rects.levels_back)) { G.closeDaySelect(); return true; }
      for (var d = 1; d <= AIGCUtils.Config.TOTAL_DAYS; d++) {
        if (hit(px, py, rects['day_' + d])) {
          G.selectDayNode(d);
          return true;
        }
      }
      return true;
    }

    if (st.screen === 'final_report') {
      if (hit(px, py, rects.rep_double)) { G.triggerFestivalDouble(); return true; }
      if (hit(px, py, rects.rep_record)) { G.handleRecordPublish(); return true; }
      if (hit(px, py, rects.rep_share)) { G.handleShare(); return true; }
      if (hit(px, py, rects.rep_shortcut)) { G.handleShortcut(); return true; }
      if (hit(px, py, rects.rep_again)) { G.restartGame(); return true; }
      return true;
    }

    if (st.screen === 'reward_preview') {
      if (hit(px, py, rects.rp_confirm)) { G.confirmRewardPreview(); return true; }
      if (hit(px, py, rects.rp_cancel) || hit(px, py, rects.rp_close_x)) { G.cancelRewardPreview(); return true; }
      return true;
    }

    if (st.screen === 'home') {
      if (hit(px, py, rects.home_play)) { G.resumeFromHome(); return true; }
      if (hit(px, py, rects.home_share)) { G.handleShare(); return true; }
      if (hit(px, py, rects.home_shortcut)) { G.handleShortcut(); return true; }
      if (hit(px, py, rects.home_restart)) { G.restartGame(); return true; }
      return true;
    }

    return false;
  }

  function onTap(clientX, clientY) {
    if (AIGCUtils.Audio) AIGCUtils.Audio.unlock();
    var L = AIGCUtils.Layout;
    if (!L.ui) L.compute();
    var ui = L.ui;
    var pos = toLogicalPos(clientX, clientY);
    var px = pos.x;
    var py = pos.y;
    var G = AIGCUtils.Game;
    var st = G.getState();

    if (st.screen !== 'playing') {
      handleModalTap(px, py, st);
      return;
    }

    if (L.hitRect(px, py, ui.muteBtn)) { G.toggleMute(); return; }
    if (L.hitRect(px, py, ui.pauseBtn)) { G.togglePause(); return; }
    if (L.hitRect(px, py, ui.ledgerBtn)) { G.openLedger(); return; }
    if (L.hitRect(px, py, ui.codexBtn)) { G.openCodex('snacks'); return; }
    if (st.pendingEvent && L.hitRect(px, py, ui.envBtn)) { G.openPendingEvent(); return; }
    if (L.hitRect(px, py, ui.radioBtn)) { G.triggerRadioInsider(); return; }

    for (var i = 0; i < ui.cards.length; i++) {
      if (L.hitRect(px, py, ui.cards[i].btnLeft)) {
        G.handleCardLeftBtn(i);
        return;
      }
      if (L.hitRect(px, py, ui.cards[i].btnRight)) {
        G.handleCardRightBtn(i);
        return;
      }
    }

    if (L.hitRect(px, py, ui.shelfBtn)) { G.upgradeShelf(); return; }
    if (L.hitRect(px, py, ui.truckBtn)) { G.triggerSupplyTruck(); return; }
    if (L.hitRect(px, py, ui.rushBtn)) { G.triggerRushHour(); return; }
    if (L.hitRect(px, py, ui.quickBtn)) { G.handleQuickAction(); return; }
    if (L.hitRect(px, py, ui.nextDayBtn)) { G.requestNextDay(); return; }
  }

  function bindEvents() {
    if (_bound) return;
    _bound = true;

    if (typeof ks !== 'undefined' && typeof KwaiBase !== 'undefined') {
      if (window.canvas && window.canvas.addEventListener) {
        window.canvas.addEventListener('touchstart', function (e) {
          if (e && e.touches && e.touches[0]) {
            onTap(e.touches[0].clientX, e.touches[0].clientY);
          }
        });
      }
      return;
    }

    if (window.canvas && window.canvas.addEventListener) {
      window.canvas.addEventListener('pointerdown', function (e) {
        onTap(e.clientX, e.clientY);
      });
    }
  }

  bindEvents();
})();
