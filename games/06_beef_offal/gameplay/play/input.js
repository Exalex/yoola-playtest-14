(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _bound = false;
  var _isPointerDown = false;
  var _swipedIngs = {};

  function getPoint(e) {
    var canvas = window.canvas;
    if (!canvas) return null;
    var r = canvas.getBoundingClientRect();
    if (!r || r.width <= 0 || r.height <= 0) return null;
    var src = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
    var cx = src.clientX;
    var cy = src.clientY;
    var lw = AIGCUtils.Layout.w || r.width;
    var lh = AIGCUtils.Layout.h || r.height;
    return {
      x: ((cx - r.left) * lw) / r.width,
      y: ((cy - r.top) * lh) / r.height
    };
  }

  function handleOverlayClick(px, py, st, layout) {
    var hr = AIGCUtils.LayoutCalc.hitRect;
    var m = layout.modalRects || {};

    // 1. 本地 H5 激励预览模拟遮罩（最高优先级，严格取消不发奖）
    var adOv = AIGCUtils.Platform && AIGCUtils.Platform.getPreviewOverlay();
    if (adOv && adOv.active) {
      if (hr(m.adCloseBtn, px, py)) {
        AIGCUtils.Platform.resolvePreviewOverlay(false);
        return true;
      }
      if (hr(m.adCompleteBtn, px, py)) {
        AIGCUtils.Platform.resolvePreviewOverlay(true);
        return true;
      }
      return true;
    }

    // 2. 剧情/行业事件弹窗
    if (st.overlay === 'story' && st.activeStory) {
      if (m.storyChoiceBtns) {
        for (var i = 0; i < m.storyChoiceBtns.length; i++) {
          if (hr(m.storyChoiceBtns[i], px, py)) {
            AIGCUtils.Game.chooseStoryOption(i);
            return true;
          }
        }
      }
      return true;
    }

    // 3. 每5天生死考弹窗
    if (st.overlay === 'boss' && st.activeBoss) {
      if (hr(m.bossActionBtn, px, py)) {
        AIGCUtils.Game.advanceBossExam();
        return true;
      }
      return true;
    }

    // 4. 暂停弹窗
    if (st.overlay === 'pause') {
      if (hr(m.pauseResume, px, py)) { AIGCUtils.Game.setOverlay(null); return true; }
      if (hr(m.pauseCodex, px, py)) { AIGCUtils.Game.setOverlay('codex'); return true; }
      if (hr(m.pauseRestart, px, py)) { AIGCUtils.Game.beginNightShift(st.day); return true; }
      if (hr(m.pauseShare, px, py)) {
        var tier = AIGCUtils.Config.getTierForTotal(st.totalRevenue);
        AIGCUtils.Platform.shareScore({ day: st.day, dayRevenue: st.dayRevenue, tierName: tier.name }, function (ok, msg) {
          AIGCUtils.Game.showToast(msg);
        });
        return true;
      }
      if (hr(m.pauseHome, px, py)) { AIGCUtils.Game.goHome(); return true; }
      return true;
    }

    // 5. 秘方图鉴与结局成就墙
    if (st.overlay === 'codex') {
      if (hr(m.codexTabEndings, px, py)) { AIGCUtils.Game.setCodexTab('endings'); return true; }
      if (hr(m.codexTabRecipes, px, py)) { AIGCUtils.Game.setCodexTab('recipes'); return true; }
      if (hr(m.codexClose, px, py)) {
        AIGCUtils.Game.setOverlay(st.scene === 'playing' ? 'pause' : null);
        return true;
      }
      return true;
    }

    // 6. 晚市奇遇激励弹窗
    if (st.overlay === 'event' && st.currentEvent) {
      if (hr(m.eventReward, px, py)) {
        AIGCUtils.Game.triggerRewardedBoost(st.currentEvent.kind, layout);
        return true;
      }
      if (hr(m.eventFree, px, py)) {
        AIGCUtils.Game.dismissEvent();
        return true;
      }
      return true;
    }

    return false;
  }

  function handleMenuClick(px, py, st, layout) {
    var hr = AIGCUtils.LayoutCalc.hitRect;
    if (hr(layout.muteBtn, px, py)) {
      AIGCUtils.Game.toggleMute();
      return;
    }
    if (hr(layout.menuStartBtn, px, py)) {
      AIGCUtils.Game.triggerBounce('menu_start');
      if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
      AIGCUtils.Game.continueOrStart();
      return;
    }
    if (hr(layout.menuNewBtn, px, py)) {
      AIGCUtils.Game.triggerBounce('menu_new');
      if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
      AIGCUtils.Game.startNewRun();
      return;
    }
    if (hr(layout.menuCodexBtn, px, py)) {
      AIGCUtils.Game.setOverlay('codex');
      return;
    }
    if (hr(layout.menuShareBtn, px, py)) {
      var tier = AIGCUtils.Config.getTierForTotal(st.save.bestTotalRevenue || st.totalRevenue);
      AIGCUtils.Platform.shareScore({ day: st.day, dayRevenue: st.save.bestDayRevenue, tierName: tier.name }, function (ok, msg) {
        AIGCUtils.Game.showToast(msg);
      });
      return;
    }
    if (hr(layout.menuShortcutBtn, px, py)) {
      AIGCUtils.Platform.addShortcut(function (ok, msg) {
        if (msg) AIGCUtils.Game.showToast(msg);
      });
      return;
    }
  }

  function handleMorningClick(px, py, st, layout) {
    var hr = AIGCUtils.LayoutCalc.hitRect;
    var m = layout.modalRects || {};
    if (hr(layout.muteBtn, px, py)) { AIGCUtils.Game.toggleMute(); return; }
    if (hr(layout.pauseBtn, px, py)) { AIGCUtils.Game.setOverlay('pause'); return; }

    if (m.morningProcBtns) {
      for (var i = 0; i < m.morningProcBtns.length; i++) {
        if (hr(m.morningProcBtns[i], px, py)) {
          AIGCUtils.Game.selectMorningProc(m.morningProcBtns[i].id);
          return;
        }
      }
    }
    if (m.morningBrothBtns) {
      for (var j = 0; j < m.morningBrothBtns.length; j++) {
        if (hr(m.morningBrothBtns[j], px, py)) {
          AIGCUtils.Game.selectMorningBroth(m.morningBrothBtns[j].id);
          return;
        }
      }
    }
    if (hr(m.morningConfirmBtn, px, py)) {
      AIGCUtils.Game.triggerBounce('morning_go');
      AIGCUtils.Game.confirmMorningAndOpen();
      return;
    }
  }

  function handleDayEndClick(px, py, st, layout) {
    var hr = AIGCUtils.LayoutCalc.hitRect;
    var m = layout.modalRects || {};
    if (hr(m.endDouble, px, py)) {
      AIGCUtils.Game.triggerDoubleDaySettlement(layout);
      return;
    }
    if (hr(m.endNext, px, py)) {
      AIGCUtils.Game.proceedToNextDay();
      return;
    }
    if (hr(m.endRecord, px, py)) {
      AIGCUtils.Platform.publishHighlightVideo(function (ok, msg) {
        AIGCUtils.Game.showToast(msg);
      });
      return;
    }
    if (hr(m.endShare, px, py)) {
      var tier = AIGCUtils.Config.getTierForTotal(st.totalRevenue);
      AIGCUtils.Platform.shareScore({ day: st.day, dayRevenue: st.dayRevenue, tierName: tier.name }, function (ok, msg) {
        AIGCUtils.Game.showToast(msg);
      });
      return;
    }
    if (hr(m.endShortcut, px, py)) {
      AIGCUtils.Platform.addShortcut(function (ok, msg) {
        if (msg) AIGCUtils.Game.showToast(msg);
      });
      return;
    }
  }

  function handleEndingClick(px, py, st, layout) {
    var hr = AIGCUtils.LayoutCalc.hitRect;
    var m = layout.modalRects || {};
    if (hr(m.endingReplay, px, py)) {
      AIGCUtils.Game.startNewRun();
      return;
    }
    if (hr(m.endingCodex, px, py)) {
      AIGCUtils.Game.setOverlay('codex');
      return;
    }
    if (hr(m.endingRecord, px, py)) {
      AIGCUtils.Platform.publishHighlightVideo(function (ok, msg) {
        AIGCUtils.Game.showToast(msg);
      });
      return;
    }
    if (hr(m.endingShare, px, py)) {
      var tier = AIGCUtils.Config.getTierForTotal(st.totalRevenue);
      AIGCUtils.Platform.shareScore({ day: 25, dayRevenue: st.totalRevenue, tierName: (st.endingResult && st.endingResult.ending.title) || tier.name }, function (ok, msg) {
        AIGCUtils.Game.showToast(msg);
      });
      return;
    }
    if (hr(m.endingHome, px, py)) {
      AIGCUtils.Game.goHome();
      return;
    }
  }

  function handlePlayingTap(px, py, st, layout) {
    var hr = AIGCUtils.LayoutCalc.hitRect;

    if (hr(layout.pauseBtn, px, py)) {
      AIGCUtils.Game.triggerBounce('pause');
      AIGCUtils.Game.setOverlay('pause');
      return;
    }
    if (hr(layout.muteBtn, px, py)) {
      AIGCUtils.Game.toggleMute();
      return;
    }

    // 汤锅 6 格食材/浇头
    for (var i = 0; i < layout.ingRects.length; i++) {
      var ir = layout.ingRects[i];
      if (hr(ir, px, py)) {
        _swipedIngs[ir.id] = true;
        AIGCUtils.Game.addIngredient(ir.id, layout);
        return;
      }
    }

    // 上菜 & 重装 / 应急补货
    if (hr(layout.serveBtn, px, py) || hr(layout.bowlArea, px, py)) {
      if (st.stock <= 0) AIGCUtils.Game.emergencyRestock();
      else AIGCUtils.Game.tryServeManual(layout);
      return;
    }
    if (hr(layout.clearBtn, px, py)) {
      AIGCUtils.Game.clearBowl();
      return;
    }

    // 点击顾客直接上菜
    for (var c = 0; c < layout.custSlots.length; c++) {
      if (hr(layout.custSlots[c], px, py)) {
        AIGCUtils.Game.tryServeManual(layout, c);
        return;
      }
    }

    // 3个晚市激励增益按钮
    for (var b = 0; b < layout.boostBtns.length; b++) {
      var bb = layout.boostBtns[b];
      if (hr(bb, px, py)) {
        AIGCUtils.Game.triggerBounce('boost_' + bb.id);
        AIGCUtils.Game.triggerRewardedBoost(bb.id, layout);
        return;
      }
    }

    // 4个永久设备升级项
    for (var u = 0; u < layout.upgradeBtns.length; u++) {
      var ub = layout.upgradeBtns[u];
      if (hr(ub, px, py)) {
        AIGCUtils.Game.buyUpgrade(ub.id, layout);
        return;
      }
    }
  }

  function onStart(e) {
    if (e && e.cancelable && e.preventDefault) e.preventDefault();
    if (AIGCUtils.Audio) AIGCUtils.Audio.unlock();
    var pt = getPoint(e);
    if (!pt) return;
    var st = AIGCUtils.Game.getState();
    var layout = AIGCUtils.Render && AIGCUtils.Render.getLayout();
    if (!layout) return;

    _isPointerDown = true;
    _swipedIngs = {};

    if (handleOverlayClick(pt.x, pt.y, st, layout)) return;

    if (st.scene === 'menu') {
      handleMenuClick(pt.x, pt.y, st, layout);
    } else if (st.scene === 'morning') {
      handleMorningClick(pt.x, pt.y, st, layout);
    } else if (st.scene === 'day_end') {
      handleDayEndClick(pt.x, pt.y, st, layout);
    } else if (st.scene === 'ending') {
      handleEndingClick(pt.x, pt.y, st, layout);
    } else if (st.scene === 'playing') {
      handlePlayingTap(pt.x, pt.y, st, layout);
    }
  }

  function onMove(e) {
    if (!_isPointerDown) return;
    if (e && e.cancelable && e.preventDefault) e.preventDefault();
    var st = AIGCUtils.Game.getState();
    if (st.scene !== 'playing' || st.overlay) return;
    var adOv = AIGCUtils.Platform && AIGCUtils.Platform.getPreviewOverlay();
    if (adOv && adOv.active) return;

    var pt = getPoint(e);
    var layout = AIGCUtils.Render && AIGCUtils.Render.getLayout();
    if (!pt || !layout) return;
    var hr = AIGCUtils.LayoutCalc.hitRect;
    for (var i = 0; i < layout.ingRects.length; i++) {
      var ir = layout.ingRects[i];
      if (!_swipedIngs[ir.id] && hr(ir, pt.x, pt.y)) {
        _swipedIngs[ir.id] = true;
        AIGCUtils.Game.addIngredient(ir.id, layout);
        return;
      }
    }
  }

  function onEnd() {
    _isPointerDown = false;
    _swipedIngs = {};
  }

  function bind() {
    if (_bound || !window.canvas) return;
    _bound = true;
    var canvas = window.canvas;
    canvas.addEventListener('touchstart', onStart, { passive: false });
    canvas.addEventListener('touchmove', onMove, { passive: false });
    canvas.addEventListener('touchend', onEnd, { passive: false });
    canvas.addEventListener('mousedown', onStart);
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseup', onEnd);
  }

  AIGCUtils.Input = {
    bind: bind
  };
})();
