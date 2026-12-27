/**
 * input.js — 《菜场猪肉档：一刀准传奇》统一触控与鼠标输入分发（支持划屏落刀 + 拖动瞄准 + 热区精准命中）
 */
(function () {
  var PB = window.PorkButcher = window.PorkButcher || {};
  var draggingOnMeat = false;
  var dragStartX = 0;
  var dragStartY = 0;
  var dragMoved = false;

  function toLogicalPos(clientX, clientY) {
    var canvas = window.canvas;
    if (!canvas) return { x: clientX, y: clientY };
    var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: canvas.width, height: canvas.height };
    var layout = (window.AIGCUtils && AIGCUtils.Layout) || { w: 414, h: 896 };
    var w = rect.width || layout.w || 414;
    var h = rect.height || layout.h || 896;
    return {
      x: ((clientX - rect.left) / w) * (layout.w || 414),
      y: ((clientY - rect.top) / h) * (layout.h || 896)
    };
  }

  function extractPoint(e) {
    if (e.changedTouches && e.changedTouches.length > 0) {
      return toLogicalPos(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }
    if (e.touches && e.touches.length > 0) {
      return toLogicalPos(e.touches[0].clientX, e.touches[0].clientY);
    }
    return toLogicalPos(e.clientX, e.clientY);
  }

  function pointInRect(pt, r) {
    return r && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function ratioFromX(x, r) {
    if (!r || !r.coreW) return 0.5;
    return (x - r.coreX) / r.coreW;
  }

  function dispatchAction(hb) {
    var L = PB.Logic;
    if (!L || !hb || hb.disabled) return;
    if (PB.Audio) PB.Audio.unlock();

    switch (hb.action) {
      case 'chop_now':
        L.executeChop(null, hb.x + hb.w * 0.5, hb.y - 60);
        break;
      case 'quick_soup':
        L.craftSpecialty('soup_combo');
        break;
      case 'quick_rest':
        L.quickRestSoup();
        break;
      case 'open_market':
        L.openOverlay('market');
        break;
      case 'open_sausage':
        L.openOverlay('sausage');
        break;
      case 'open_upgrade':
        L.openOverlay('upgrade');
        break;
      case 'open_atlas':
        L.openOverlay('atlas');
        break;
      case 'close_overlay':
        L.closeOverlay();
        break;
      case 'buy_stock':
        L.buyMarketStock(hb.payload, 6);
        break;
      case 'craft_specialty':
        L.craftSpecialty(hb.payload);
        break;
      case 'upgrade_shop':
        L.tryUpgradeShop();
        break;
      case 'upgrade_gear':
        L.tryUpgradeGear(hb.payload);
        break;
      case 'event_choice':
        L.resolveEventChoice(hb.payload);
        break;
      case 'milestone_choice':
        L.resolveMilestoneChoice(hb.payload);
        break;
      case 'next_day':
        L.startNextDay();
        break;
      case 'reward_slot':
        L.requestRewardedAction(hb.payload);
        break;
      case 'ad_confirm':
        L.confirmAdPreview();
        break;
      case 'ad_cancel':
        L.cancelAdPreview();
        break;
      case 'toggle_pause':
        L.togglePause();
        break;
      case 'toggle_mute':
        if (PB.Audio) {
          PB.Audio.setMuted(!PB.Audio.isMuted());
          L.showToast(PB.Audio.isMuted() ? '已开启静音' : '音效已开启', 1200);
        }
        break;
      case 'add_shortcut':
        L.triggerShortcutAdd();
        break;
      case 'share_report':
        L.shareReport();
        break;
      case 'record_highlight':
        L.toggleRecordHighlight();
        break;
      case 'restart_game':
        L.restartRun();
        break;
    }
  }

  function onStart(e) {
    if (e && e.cancelable && e.preventDefault) e.preventDefault();
    if (PB.Audio) PB.Audio.unlock();
    var pt = extractPoint(e);

    // 优先倒序命中顶层热区（模态按钮优先于主界面按钮）
    var hbs = PB.Render ? PB.Render.getHitboxes() : [];
    for (var i = hbs.length - 1; i >= 0; i--) {
      var hb = hbs[i];
      if (pointInRect(pt, hb)) {
        dispatchAction(hb);
        return;
      }
    }

    // 主界面的猪肉案板区域：拖动瞄准 / 向下划屏即落刀
    var state = PB.Logic.getState();
    if (state.phase === 'playing' && !state.adPreview && !state.splitAnim) {
      var mr = PB.Render ? PB.Render.getMeatRect() : null;
      if (pointInRect(pt, mr)) {
        draggingOnMeat = true;
        dragStartX = pt.x;
        dragStartY = pt.y;
        dragMoved = false;
        PB.Logic.setCleaverRatio(ratioFromX(pt.x, mr));
      }
    }
  }

  function onMove(e) {
    var pt = extractPoint(e);
    var state = PB.Logic.getState();
    var mr = PB.Render ? PB.Render.getMeatRect() : null;
    if (!draggingOnMeat) {
      // 鼠标悬停在肉块上也实时跟随瞄准线，桌面试玩极丝滑
      if (state && state.phase === 'playing' && !state.adPreview && !state.splitAnim && pointInRect(pt, mr)) {
        PB.Logic.setCleaverRatio(ratioFromX(pt.x, mr));
      }
      return;
    }
    if (e && e.cancelable && e.preventDefault) e.preventDefault();
    var dx = Math.abs(pt.x - dragStartX);
    var dy = pt.y - dragStartY;
    if (dx > 5 || Math.abs(dy) > 5) dragMoved = true;

    if (mr) {
      PB.Logic.setCleaverRatio(ratioFromX(pt.x, mr));
    }
    // 向下快速划屏切过猪肉即刻触发「划屏一刀准」！
    if (dy >= 34 && mr) {
      draggingOnMeat = false;
      PB.Logic.executeChop(ratioFromX(pt.x, mr), pt.x, mr.y + mr.h * 0.5);
    }
  }

  function onEnd(e) {
    if (!draggingOnMeat) return;
    draggingOnMeat = false;
    var pt = extractPoint(e);
    var mr = PB.Render ? PB.Render.getMeatRect() : null;
    var state = PB.Logic.getState();
    if (state && state.phase === 'playing' && !state.adPreview && !state.splitAnim && mr) {
      // 松手直接落刀（无论是点按猪肉目标位置，还是拖动瞄准后松手切下，都能丝滑斩肉！）
      PB.Logic.executeChop(ratioFromX(pt.x, mr), pt.x, mr.y + mr.h * 0.5);
    }
  }

  function bindEvents() {
    var canvas = window.canvas;
    if (!canvas || !canvas.addEventListener) return;
    canvas.addEventListener('touchstart', onStart, { passive: false });
    canvas.addEventListener('touchmove', onMove, { passive: false });
    canvas.addEventListener('touchend', onEnd, { passive: false });
    canvas.addEventListener('touchcancel', onEnd, { passive: false });
    canvas.addEventListener('mousedown', onStart);
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseup', onEnd);
  }

  bindEvents();

  // 只读诊断与布局验收钩子（供自动化通关测试读取当前热区与实况状态，零外联零修改）
  window.__BUTCHER_DEBUG__ = {
    getState: function () {
      var s = PB.Logic.getState();
      var m = PB.Logic.getMeta();
      return {
        phase: s.phase,
        day: s.day,
        maxDays: s.maxDays,
        money: s.money,
        totalRevenue: s.totalRevenue,
        dayRevenue: s.dayRevenue,
        stock: s.stock,
        freshness: s.freshness,
        reputation: s.reputation,
        stamina: s.stamina,
        conscience: s.conscience,
        shopTier: s.shopTier,
        upgrades: s.upgrades,
        cutsCompleted: s.cutsCompleted,
        perfectCuts: s.perfectCuts,
        combo: s.combo,
        bestCombo: s.bestCombo,
        sausageBatches: s.sausageBatches,
        customersServedToday: s.customersServedToday,
        customersTotalToday: s.customersTotalToday,
        rulerActive: PB.Logic.hasRulerGuide(),
        insiderCutId: s.insiderCutId,
        insiderClaimedDay: s.insiderClaimedDay,
        sausageOrderClaimedDay: s.sausageOrderClaimedDay,
        doubleClaimedDay: s.doubleClaimedDay,
        adPreview: s.adPreview ? s.adPreview.slotId : null,
        splitAnimating: !!s.splitAnim,
        slab: s.slab ? { slabWeight: s.slab.slabWeight, targetWeight: s.slab.targetWeight, targetRatio: s.slab.targetRatio, cutId: s.slab.cut.id } : null,
        storyFlags: s.storyFlags,
        storyLogCount: s.storyLog.length,
        eventIsArc: s.activeEvent ? !!s.activeEvent.isArc : false,
        eventFeedback: s.activeEvent ? !!s.activeEvent.feedback : false,
        milestoneFeedback: s.activeMilestone ? !!s.activeMilestone.feedback : false,
        dayEndFreeReady: PB.Logic.isDayEndFreeReady(),
        endingId: s.activeEnding ? s.activeEnding.ending.id : null,
        endingTitle: s.activeEnding ? s.activeEnding.ending.title : null,
        arcsDone: s.activeEnding ? s.activeEnding.arcsDone : 0,
        unlockedAtlasCount: Object.keys(m.unlockedAtlas || {}).length,
        unlockedEndingsCount: Object.keys(m.unlockedEndings || {}).length,
        runsCompleted: m.runsCompleted || 0
      };
    },
    getHitboxes: function () {
      return PB.Render ? PB.Render.getHitboxes() : [];
    },
    getMeatRect: function () {
      return PB.Render ? PB.Render.getMeatRect() : null;
    }
  };
})();
