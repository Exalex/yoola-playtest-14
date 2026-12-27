(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function toLogicalCoords(clientX, clientY) {
    var canvas = window.canvas;
    var w = (AIGCUtils.Layout && AIGCUtils.Layout.w) || 390;
    var h = (AIGCUtils.Layout && AIGCUtils.Layout.h) || 844;
    if (canvas && canvas.getBoundingClientRect) {
      var rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: ((clientX - rect.left) / rect.width) * w,
          y: ((clientY - rect.top) / rect.height) * h
        };
      }
    }
    return { x: clientX, y: clientY };
  }

  function handleTap(x, y) {
    if (AIGCUtils.Audio) AIGCUtils.Audio.unlock();
    var layout = AIGCUtils.Render && AIGCUtils.Render.getLastLayout ? AIGCUtils.Render.getLastLayout() : null;
    var modalRects = AIGCUtils.Render && AIGCUtils.Render.getModalRects ? AIGCUtils.Render.getModalRects() : {};
    var st = AIGCUtils.Game && AIGCUtils.Game.getState ? AIGCUtils.Game.getState() : null;
    if (!layout || !st) return;

    var hit = AIGCUtils.LayoutCalc.hit;

    // 声音开关始终可用
    if (hit(layout.soundBtn, x, y)) {
      AIGCUtils.Game.toggleMute();
      return;
    }

    // Overlay（升级工坊 / 行业图鉴与成就墙）优先拦截
    if (st.overlay === 'upgrades') {
      if (modalRects.overlayClose && hit(modalRects.overlayClose, x, y)) {
        AIGCUtils.Game.closeOverlay();
        return;
      }
      if (modalRects.soupBtn && hit(modalRects.soupBtn, x, y)) {
        AIGCUtils.Game.setPressed('soup_btn');
        AIGCUtils.Game.restWithLambSoup();
        return;
      }
      var upList = modalRects.upgradeBtns || [];
      for (var u = 0; u < upList.length; u += 1) {
        if (hit(upList[u].rect, x, y)) {
          AIGCUtils.Game.setPressed('up_' + upList[u].id);
          AIGCUtils.Game.buyUpgrade(upList[u].id);
          return;
        }
      }
      if (modalRects.overlayCard && !hit(modalRects.overlayCard, x, y)) {
        AIGCUtils.Game.closeOverlay();
      }
      return;
    }

    if (st.overlay === 'codex') {
      if (modalRects.overlayClose && hit(modalRects.overlayClose, x, y)) {
        AIGCUtils.Game.closeOverlay();
        return;
      }
      if (modalRects.tabGoods && hit(modalRects.tabGoods, x, y)) {
        AIGCUtils.Game.setCodexTab('goods');
        return;
      }
      if (modalRects.tabAch && hit(modalRects.tabAch, x, y)) {
        AIGCUtils.Game.setCodexTab('achievements');
        return;
      }
      if (modalRects.tabEndings && hit(modalRects.tabEndings, x, y)) {
        AIGCUtils.Game.setCodexTab('endings');
        return;
      }
      if (modalRects.overlayCard && !hit(modalRects.overlayCard, x, y)) {
        AIGCUtils.Game.closeOverlay();
      }
      return;
    }

    // 顶栏图鉴按钮（非阻断态随时可看）
    if ((st.phase === 'market' || st.phase === 'spot' || st.phase === 'ending') && hit(layout.codexBtn, x, y)) {
      AIGCUtils.Game.openOverlay('codex');
      return;
    }

    // 剧情 / 行业事件 / 5日生死考 弹窗
    if (st.phase === 'event' || st.phase === 'story' || st.phase === 'exam') {
      var opts = modalRects.optionBtns || [];
      for (var o = 0; o < opts.length; o += 1) {
        if (hit(opts[o], x, y)) {
          AIGCUtils.Game.setPressed('opt_' + o);
          AIGCUtils.Game.chooseActiveOption(o);
          return;
        }
      }
      return;
    }

    if (st.phase === 'day_summary') {
      if (modalRects.doubleBtn && hit(modalRects.doubleBtn, x, y)) {
        AIGCUtils.Game.setPressed('double_btn');
        AIGCUtils.Game.triggerDoubleSummary();
      } else if (modalRects.nextDayBtn && hit(modalRects.nextDayBtn, x, y)) {
        AIGCUtils.Game.setPressed('next_day');
        AIGCUtils.Game.advanceToNextDay();
      }
      return;
    }

    if (st.phase === 'ending') {
      if (hit(modalRects.recordBtn, x, y)) {
        AIGCUtils.Game.setPressed('end_record');
        AIGCUtils.Platform.toggleOrPublishRecord(st.totalTurnover);
      } else if (hit(modalRects.shareBtn, x, y)) {
        AIGCUtils.Game.setPressed('end_share');
        var titleStr = (st.endingInfo && st.endingInfo.title) || '百摊首富';
        AIGCUtils.Platform.shareReport(st.totalTurnover, titleStr);
      } else if (hit(modalRects.shortcutBtn, x, y)) {
        AIGCUtils.Game.setPressed('end_shortcut');
        AIGCUtils.Platform.addShortcut();
      } else if (hit(modalRects.endCodexBtn, x, y)) {
        AIGCUtils.Game.openOverlay('codex');
      } else if (hit(modalRects.replayBtn, x, y)) {
        AIGCUtils.Game.setPressed('end_replay');
        AIGCUtils.Game.startNewRun(true);
      }
      return;
    }

    if (st.phase === 'selling') {
      if (hit(layout.ctaRect, x, y)) {
        AIGCUtils.Game.skipSellingToEvent();
        return;
      }
      if (hit(layout.stageRect, x, y) || hit(layout.boardRect, x, y)) {
        AIGCUtils.Game.tapHawkDuringSelling(x, y);
        return;
      }
      return;
    }

    // 升阶后快捷桌面浮条
    if (modalRects.quickShortcutBtn && hit(modalRects.quickShortcutBtn, x, y)) {
      AIGCUtils.Platform.addShortcut();
      return;
    }

    // 进货交易盘
    if (st.phase === 'market') {
      // 首单熟客急买（开局 15 秒瞬爽入口）
      if (modalRects.firstSaleBtn && hit(modalRects.firstSaleBtn, x, y)) {
        AIGCUtils.Game.setPressed('first_sale');
        AIGCUtils.Game.triggerQuickFirstSale(x, y);
        return;
      }
      if (hit(layout.utilTipBtn, x, y)) {
        AIGCUtils.Game.setPressed('insider_tip');
        AIGCUtils.Game.triggerInsiderTip();
        return;
      }
      if (hit(layout.utilClearBtn, x, y)) {
        AIGCUtils.Game.setPressed('banquet_clear');
        AIGCUtils.Game.triggerBanquetClear();
        return;
      }
      if (hit(layout.ctaLeftRect, x, y)) {
        AIGCUtils.Game.setPressed('open_upgrades');
        AIGCUtils.Game.openOverlay('upgrades');
        return;
      }
      if (hit(layout.ctaRightRect, x, y)) {
        AIGCUtils.Game.setPressed('go_spot');
        AIGCUtils.Game.goToSpotPhase();
        return;
      }

      var goods = AIGCUtils.Config.GOODS;
      for (var i = 0; i < goods.length; i += 1) {
        var g = goods[i];
        var c = layout.goodsCards[i];
        if (!c) continue;
        if (hit(c.sellBtn, x, y)) {
          AIGCUtils.Game.setPressed('sell_' + g.id);
          AIGCUtils.Game.sellGood(g.id, c.x + c.w * 0.5, c.y + 20);
          return;
        }
        if (hit(c.buyBtn, x, y)) {
          AIGCUtils.Game.setPressed('buy_' + g.id);
          AIGCUtils.Game.buyGood(g.id, 1, c.x + c.w * 0.5, c.y + 20);
          return;
        }
        if (hit(c.maxBtn, x, y)) {
          AIGCUtils.Game.setPressed('max_' + g.id);
          AIGCUtils.Game.buyGood(g.id, 'max', c.x + c.w * 0.5, c.y + 20);
          return;
        }
        if (hit(c, x, y)) {
          AIGCUtils.Game.setPressed('buy_' + g.id);
          AIGCUtils.Game.buyGood(g.id, 1, c.x + c.w * 0.5, c.y + 20);
          return;
        }
      }
      return;
    }

    // 4 大集市点位选址
    if (st.phase === 'spot') {
      var spots = AIGCUtils.Config.SPOTS;
      for (var s = 0; s < spots.length; s += 1) {
        if (hit(layout.spotCards[s], x, y)) {
          AIGCUtils.Game.setPressed('spot_' + spots[s].id);
          AIGCUtils.Game.selectSpot(spots[s].id);
          return;
        }
      }
      if (hit(layout.influencerBtn, x, y)) {
        AIGCUtils.Game.setPressed('influencer_boost');
        AIGCUtils.Game.triggerInfluencerBoost();
        return;
      }
      if (hit(layout.ctaLeftRect, x, y)) {
        AIGCUtils.Game.setPressed('back_market');
        AIGCUtils.Game.backToMarketPhase();
        return;
      }
      if (hit(layout.ctaRightRect, x, y)) {
        AIGCUtils.Game.setPressed('start_sell');
        AIGCUtils.Game.startSellingRush();
        return;
      }
    }
  }

  var _lastTouchTime = 0;

  function onPointerDown(e) {
    if (e && e.type === 'mousedown' && nowMs() - _lastTouchTime < 450) return;
    var pt;
    if (e && e.changedTouches && e.changedTouches.length > 0) {
      _lastTouchTime = nowMs();
      pt = toLogicalCoords(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    } else if (e && typeof e.clientX === 'number') {
      pt = toLogicalCoords(e.clientX, e.clientY);
    } else {
      return;
    }
    handleTap(pt.x, pt.y);
  }

  function nowMs() {
    return (AIGCUtils._now && AIGCUtils._now()) || Date.now();
  }

  var target = window.canvas || window;
  if (target && target.addEventListener) {
    target.addEventListener('touchstart', onPointerDown, { passive: true });
    target.addEventListener('mousedown', onPointerDown);
  }

  AIGCUtils.Input = {
    handleTap: handleTap
  };
})();
