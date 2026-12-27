(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _draggingStage = false;

  function hit(pt, rect) {
    if (!rect) return false;
    return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
  }

  function getLogicalPoint(e) {
    var canvas = window.canvas;
    var L = AIGCUtils.Layout;
    var w = L.w || 390;
    var h = L.h || 844;
    if (!canvas) return { x: 0, y: 0 };

    var clientX = 0;
    var clientY = 0;
    if (e.changedTouches && e.changedTouches.length > 0) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    } else if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX || 0;
      clientY = e.clientY || 0;
    }

    if (typeof canvas.getBoundingClientRect === 'function') {
      var r = canvas.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        return {
          x: ((clientX - r.left) / r.width) * w,
          y: ((clientY - r.top) / r.height) * h
        };
      }
    }
    return { x: clientX, y: clientY };
  }

  function handlePointerDown(pt) {
    AIGCUtils.Audio.unlock();
    var G = AIGCUtils.Game;
    var S = G.state;
    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    var rects = (AIGCUtils.Render && AIGCUtils.Render.getModalRects) ? AIGCUtils.Render.getModalRects() : {};

    // 1. 本地预览激励确认层优先拦截
    if (AIGCUtils.Platform.getPendingReward()) {
      if (hit(pt, rects.rewardConfirm)) {
        AIGCUtils.Audio.playClick();
        AIGCUtils.Platform.resolvePreviewReward(true);
      } else if (hit(pt, rects.rewardCancel)) {
        AIGCUtils.Audio.playClick();
        AIGCUtils.Platform.resolvePreviewReward(false);
      }
      return;
    }

    // 2. 剧情暗线 / 生死考 / 行业事件弹窗
    if (S.modal === 'story_event') {
      if (S.eventOutcome) {
        if (hit(pt, rects.eventContinue)) {
          AIGCUtils.Audio.playClick();
          G.confirmEventOutcome();
        }
        return;
      }
      var choiceRects = rects.eventChoices || [];
      for (var ci = 0; ci < choiceRects.length; ci++) {
        if (hit(pt, choiceRects[ci])) {
          G.selectEventChoice(ci);
          return;
        }
      }
      return;
    }

    // 3. 精力耗尽住院弹窗
    if (S.modal === 'hospital') {
      if (hit(pt, rects.hospitalOk)) {
        AIGCUtils.Audio.playClick();
        G.closeHospitalModal();
      }
      return;
    }

    // 4. 终局发家致富人生战报卡
    if (S.modal === 'ending_report') {
      if (hit(pt, rects.endShare)) {
        AIGCUtils.Audio.playClick();
        AIGCUtils.Platform.shareReport(S.finalReport || {}, G.showToast);
      } else if (hit(pt, rects.endRecord)) {
        AIGCUtils.Audio.playClick();
        AIGCUtils.Platform.toggleRecordOrPublish(G.showToast);
      } else if (hit(pt, rects.endDex)) {
        AIGCUtils.Audio.playClick();
        G.openCollectionModal('endings');
      } else if (hit(pt, rects.endReplay)) {
        AIGCUtils.Audio.playClick();
        G.restartFromScratch();
      }
      return;
    }

    // 5. 名车图鉴 / 结局墙 / 秘方成就墙
    if (S.modal === 'collection') {
      if (hit(pt, rects.colTabCars)) {
        AIGCUtils.Audio.playClick();
        S.collectionTab = 'cars';
      } else if (hit(pt, rects.colTabEndings)) {
        AIGCUtils.Audio.playClick();
        S.collectionTab = 'endings';
      } else if (hit(pt, rects.colTabSecrets)) {
        AIGCUtils.Audio.playClick();
        S.collectionTab = 'secrets';
      } else if (hit(pt, rects.colClose)) {
        AIGCUtils.Audio.playClick();
        S.modal = S.runEnded && S.finalReport ? 'ending_report' : 'none';
      }
      return;
    }

    // 6. 每日收工战报卡
    if (S.modal === 'day_report') {
      if (hit(pt, rects.reportDouble)) {
        AIGCUtils.Audio.playClick();
        G.triggerDoubleDayRevenue();
      } else if (hit(pt, rects.reportNext)) {
        if (!G.isModalSkipReady()) return;
        AIGCUtils.Audio.playClick();
        G.advanceNextDay();
      } else if (hit(pt, rects.reportShare)) {
        AIGCUtils.Audio.playClick();
        AIGCUtils.Platform.shareReport(S.lastReport || {}, G.showToast);
      } else if (hit(pt, rects.reportRecord)) {
        AIGCUtils.Audio.playClick();
        AIGCUtils.Platform.toggleRecordOrPublish(G.showToast);
      } else if (hit(pt, rects.reportShortcut)) {
        AIGCUtils.Audio.playClick();
        AIGCUtils.Platform.addShortcut(null, G.showToast);
      }
      return;
    }

    // 7. VIP超跑加急单确认弹窗
    if (S.modal === 'vip_offer') {
      if (hit(pt, rects.vipAccept)) {
        AIGCUtils.Audio.playClick();
        G.triggerVipSupercarOrder();
      } else if (hit(pt, rects.vipDecline)) {
        if (!G.isModalSkipReady()) return;
        AIGCUtils.Audio.playClick();
        S.modal = 'none';
      }
      return;
    }

    // 8. 暂停菜单弹窗
    if (S.modal === 'pause') {
      if (hit(pt, rects.pauseResume)) {
        AIGCUtils.Audio.playClick();
        S.modal = 'none';
        S.paused = false;
      } else if (hit(pt, rects.pauseDex)) {
        AIGCUtils.Audio.playClick();
        S.paused = false;
        G.openCollectionModal('cars');
      } else if (hit(pt, rects.pauseShare)) {
        AIGCUtils.Audio.playClick();
        AIGCUtils.Platform.shareReport({
          totalRevenue: S.totalRevenue,
          shopTier: S.shopTier,
          wealthTitle: AIGCUtils.C.getWealthTitle(S.totalRevenue)
        }, G.showToast);
      } else if (hit(pt, rects.pauseShortcut)) {
        AIGCUtils.Audio.playClick();
        AIGCUtils.Platform.addShortcut(null, G.showToast);
      } else if (hit(pt, rects.pauseRestart)) {
        AIGCUtils.Audio.playClick();
        G.restartFromScratch();
      }
      return;
    }

    // 9. 顶部 HUD 功能按钮
    if (hit(pt, ui.dexBtn)) {
      AIGCUtils.Audio.playClick();
      G.triggerBounce('dex');
      G.openCollectionModal('cars');
      return;
    }
    if (hit(pt, ui.muteBtn)) {
      var nextMute = !AIGCUtils.Audio.isMuted();
      AIGCUtils.Audio.setMuted(nextMute);
      G.triggerBounce('mute');
      G.showToast(nextMute ? '已静音' : '音效已开启', '#94A3B8');
      G.persist();
      return;
    }
    if (hit(pt, ui.recBtn)) {
      AIGCUtils.Audio.playClick();
      G.triggerBounce('rec');
      AIGCUtils.Platform.toggleRecordOrPublish(G.showToast);
      return;
    }
    if (hit(pt, ui.pauseBtn)) {
      AIGCUtils.Audio.playClick();
      G.triggerBounce('pause');
      S.paused = true;
      S.modal = 'pause';
      S.modalOpenedAt = AIGCUtils._now();
      return;
    }

    // 10. 四维快捷交互（点击备件补货 / 点击精力歇息 / 点击口碑提示）
    if (hit(pt, ui.stockPill)) {
      G.quickRestock();
      return;
    }
    if (hit(pt, ui.energyPill)) {
      G.quickRest();
      return;
    }
    if (hit(pt, ui.repPill)) {
      G.showToast('口碑 ' + S.reputation + ' · 良心度 ' + S.integrity + '（诚信经营享客流溢价）', '#4ADE80');
      return;
    }

    // 11. 5阶店铺升阶按钮
    if (hit(pt, ui.tierBar)) {
      AIGCUtils.Audio.playClick();
      G.tryUpgradeShopTier();
      return;
    }

    // 12. VIP超跑加急单按钮（30秒后点亮）
    if (S.vipReady && hit(pt, ui.vipBtn)) {
      AIGCUtils.Audio.playClick();
      G.openVipOfferModal();
      return;
    }

    // 13. 底部2个激励工具按钮
    if (hit(pt, ui.boostTurboBtn)) {
      AIGCUtils.Audio.playClick();
      G.triggerTurboBoost();
      return;
    }
    if (hit(pt, ui.boostMasterBtn)) {
      AIGCUtils.Audio.playClick();
      G.triggerMasterMechanic();
      return;
    }

    // 14. 4个设备与学徒升级卡
    var upgList = AIGCUtils.C.UPGRADES;
    for (var i = 0; i < ui.upgradeCards.length && i < upgList.length; i++) {
      if (hit(pt, ui.upgradeCards[i])) {
        AIGCUtils.Audio.playClick();
        G.tryBuyUpgrade(upgList[i].id);
        return;
      }
    }

    // 15. 舞台修车交互区
    if (hit(pt, ui.stage)) {
      _draggingStage = true;
      G.handleStageDown(pt.x, pt.y);
    }
  }

  function handlePointerMove(pt) {
    if (!_draggingStage) return;
    AIGCUtils.Game.handleStageMove(pt.x, pt.y);
  }

  function handlePointerUp() {
    if (!_draggingStage) return;
    _draggingStage = false;
    AIGCUtils.Game.handleStageUp();
  }

  function bindEvents() {
    var canvas = window.canvas;
    if (!canvas || !canvas.addEventListener) return;

    var usingTouch = false;

    canvas.addEventListener('touchstart', function (e) {
      usingTouch = true;
      if (e.preventDefault) e.preventDefault();
      handlePointerDown(getLogicalPoint(e));
    }, { passive: false });

    canvas.addEventListener('touchmove', function (e) {
      if (e.preventDefault) e.preventDefault();
      handlePointerMove(getLogicalPoint(e));
    }, { passive: false });

    canvas.addEventListener('touchend', function (e) {
      if (e.preventDefault) e.preventDefault();
      handlePointerUp();
    }, { passive: false });

    canvas.addEventListener('touchcancel', function () {
      handlePointerUp();
    });

    canvas.addEventListener('mousedown', function (e) {
      if (usingTouch) return;
      handlePointerDown(getLogicalPoint(e));
    });

    window.addEventListener('mousemove', function (e) {
      if (usingTouch || !_draggingStage) return;
      handlePointerMove(getLogicalPoint(e));
    });

    window.addEventListener('mouseup', function () {
      if (usingTouch) return;
      handlePointerUp();
    });
  }

  AIGCUtils.Input = {
    bindEvents: bindEvents,
    handlePointerDown: handlePointerDown,
    handlePointerMove: handlePointerMove,
    handlePointerUp: handlePointerUp
  };

  bindEvents();
})();
