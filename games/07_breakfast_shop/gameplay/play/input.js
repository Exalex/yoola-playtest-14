(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function hit(rect, x, y) {
    if (!rect) return false;
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function getLogicalPoint(clientX, clientY) {
    var canvas = window.canvas;
    var w = AIGCUtils.Layout.w || 414;
    var h = AIGCUtils.Layout.h || 896;
    if (canvas && canvas.getBoundingClientRect) {
      var br = canvas.getBoundingClientRect();
      if (br.width > 0 && br.height > 0) {
        return {
          x: ((clientX - br.left) / br.width) * w,
          y: ((clientY - br.top) / br.height) * h
        };
      }
    }
    return { x: clientX, y: clientY };
  }

  function handleTap(x, y) {
    if (AIGCUtils.Platform && AIGCUtils.Platform.markUserInteracted) AIGCUtils.Platform.markUserInteracted();
    if (AIGCUtils.Audio) AIGCUtils.Audio.unlock();
    var st = AIGCUtils.Game ? AIGCUtils.Game.getState() : null;
    var rects = AIGCUtils.Render ? AIGCUtils.Render.getHitRects() : {};
    if (!st) return;

    if (st.mode === 'splash') {
      AIGCUtils.Game.dismissSplash();
      return;
    }

    // 1. H5 Reward preview confirmation sheet
    var rp = AIGCUtils.Platform ? AIGCUtils.Platform.getRewardPreview() : null;
    if (rp) {
      if (hit(rects.rewardConfirm, x, y)) {
        AIGCUtils.Platform.confirmRewardPreview();
      } else if (hit(rects.rewardCancel, x, y) && (AIGCUtils._now() - rp.openedAt) >= 800) {
        AIGCUtils.Platform.cancelRewardPreview();
      }
      return;
    }

    // 2. Story / Industry Choice Modal
    if (st.mode === 'story_choice') {
      var sc = rects.storyChoices || [];
      for (var i = 0; i < sc.length; i++) {
        if (hit(sc[i], x, y)) {
          AIGCUtils.Game.selectEventChoice(sc[i].index);
          return;
        }
      }
      return;
    }

    // 3. Choice Result Modal
    if (st.mode === 'event_result') {
      if (hit(rects.eventResultOk, x, y)) {
        AIGCUtils.Game.confirmEventResult();
      }
      return;
    }

    // 4. Every-5-Day Boss Exam Intro Modal
    if (st.mode === 'boss_intro') {
      if (hit(rects.bossStart, x, y)) {
        AIGCUtils.Game.startBossShift();
      }
      return;
    }

    // 5. Upgrade & Prep Modal
    if (st.mode === 'upgrade') {
      if (hit(rects.modalClose, x, y)) {
        AIGCUtils.Game.closeModal();
        return;
      }
      if (hit(rects.prepFresh, x, y)) {
        AIGCUtils.Game.buyPrepBoost('fresh');
        return;
      }
      if (hit(rects.prepRest, x, y)) {
        AIGCUtils.Game.buyPrepBoost('rest');
        return;
      }
      var list = rects.upgradeBtns || [];
      for (var u = 0; u < list.length; u++) {
        if (hit(list[u], x, y)) {
          AIGCUtils.Game.buyUpgrade(list[u].id);
          return;
        }
      }
      return;
    }

    // 6. Codex / Recipe / Arcs / Endings Wall Modal
    if (st.mode === 'codex') {
      if (hit(rects.modalClose, x, y)) {
        AIGCUtils.Game.closeModal();
        return;
      }
      var tabs = rects.codexTabs || [];
      for (var t = 0; t < tabs.length; t++) {
        if (hit(tabs[t], x, y)) {
          AIGCUtils.Game.setCodexTab(tabs[t].id);
          return;
        }
      }
      return;
    }

    // 7. Group Order Urgent Rescue Modal
    if (st.mode === 'group_event') {
      if (hit(rects.groupAccept, x, y)) {
        AIGCUtils.Game.triggerRewardSpot('group_order');
      } else if (hit(rects.groupSkip, x, y) && AIGCUtils.Game.canActivateSecondaryBtn()) {
        AIGCUtils.Game.closeModal();
      }
      return;
    }

    // 8. Daily Settlement Modal
    if (st.mode === 'settlement') {
      if (hit(rects.settleDouble, x, y)) {
        AIGCUtils.Game.triggerRewardSpot('double_settle');
      } else if (hit(rects.settleNext, x, y) && AIGCUtils.Game.canActivateSecondaryBtn()) {
        AIGCUtils.Game.nextDay();
      } else if (hit(rects.settleUpgrade, x, y)) {
        AIGCUtils.Game.openUpgradeModal();
      } else if (hit(rects.settleCodex, x, y)) {
        AIGCUtils.Game.openCodexModal('recipes');
      } else if (hit(rects.settleShare, x, y)) {
        var rank = AIGCUtils.Config.getTitleForRevenue(st.save.lifetimeRevenue);
        if (AIGCUtils.Platform) AIGCUtils.Platform.shareReport(st.dayRevenue, rank.title);
      } else if (hit(rects.settleRecord, x, y)) {
        if (AIGCUtils.Platform) AIGCUtils.Platform.publishHighlightClip('早市收摊战绩');
      }
      return;
    }

    // 9. Final 25-Day Ending Report Card Modal
    if (st.mode === 'ending') {
      var titleName = (st.lastEndReport && st.lastEndReport.ending) ? st.lastEndReport.ending.title : '五点大老板';
      if (hit(rects.endReplay, x, y)) {
        AIGCUtils.Game.startNewRun();
      } else if (hit(rects.endShare, x, y)) {
        if (AIGCUtils.Platform) AIGCUtils.Platform.shareReport(st.save.lifetimeRevenue, titleName);
      } else if (hit(rects.endRecord, x, y)) {
        if (AIGCUtils.Platform) AIGCUtils.Platform.publishHighlightClip(titleName);
      } else if (hit(rects.endShortcut, x, y)) {
        if (AIGCUtils.Platform) AIGCUtils.Platform.addDesktopShortcut();
      } else if (hit(rects.endCodex, x, y)) {
        AIGCUtils.Game.openCodexModal('endings');
      }
      return;
    }

    // 10. Pause Menu
    if (st.mode === 'paused') {
      if (hit(rects.pauseResume, x, y)) {
        AIGCUtils.Game.togglePause();
      } else if (hit(rects.pauseCodex, x, y)) {
        AIGCUtils.Game.openCodexModal('recipes');
      } else if (hit(rects.pauseReplay, x, y)) {
        AIGCUtils.Game.replayDay();
      } else if (hit(rects.pauseShare, x, y)) {
        var r2 = AIGCUtils.Config.getTitleForRevenue(st.save.lifetimeRevenue);
        if (AIGCUtils.Platform) AIGCUtils.Platform.shareReport(st.dayRevenue, r2.title);
      } else if (hit(rects.pauseShortcut, x, y)) {
        if (AIGCUtils.Platform) AIGCUtils.Platform.addDesktopShortcut();
      }
      return;
    }

    // 11. Active Playing Mode
    var layout = rects.layout;
    if (!layout) return;

    if (hit(layout.codexBtn, x, y)) {
      AIGCUtils.Game.openCodexModal('recipes');
      return;
    }
    if (hit(layout.muteBtn, x, y)) {
      AIGCUtils.Game.toggleMute();
      return;
    }
    if (hit(layout.pauseBtn, x, y)) {
      AIGCUtils.Game.togglePause();
      return;
    }

    for (var s = 0; s < layout.stations.length; s++) {
      if (hit(layout.stations[s], x, y)) {
        AIGCUtils.Game.tapStation(s);
        return;
      }
    }

    for (var b = 0; b < layout.dockButtons.length; b++) {
      var db = layout.dockButtons[b];
      if (hit(db, x, y)) {
        if (db.id === 'upgrade') AIGCUtils.Game.openUpgradeModal();
        else if (db.id === 'speed_auntie') AIGCUtils.Game.triggerRewardSpot('speed_auntie');
        else if (db.id === 'gold_steamer') AIGCUtils.Game.triggerRewardSpot('gold_steamer');
        else if (db.id === 'group_order') AIGCUtils.Game.openGroupOrderEvent();
        return;
      }
    }
  }

  function bindEvents() {
    var target = window.canvas || window;
    var lastTouchAt = 0;

    if (typeof target.addEventListener === 'function') {
      target.addEventListener('touchstart', function (e) {
        if (e && e.preventDefault) e.preventDefault();
        lastTouchAt = AIGCUtils._now();
        var t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        var pt = getLogicalPoint(t.clientX, t.clientY);
        handleTap(pt.x, pt.y);
      }, { passive: false });

      target.addEventListener('mousedown', function (e) {
        if (AIGCUtils._now() - lastTouchAt < 350) return;
        var pt = getLogicalPoint(e.clientX, e.clientY);
        handleTap(pt.x, pt.y);
      });
    }
  }

  bindEvents();
  AIGCUtils.Input = {
    handleTap: handleTap
  };
})();
