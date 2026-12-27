(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function getCanvasCoords(clientX, clientY) {
    var canvas = window.canvas;
    if (!canvas) return { x: 0, y: 0 };
    var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: AIGCUtils.Layout.w || 390, height: AIGCUtils.Layout.h || 844 };
    var w = AIGCUtils.Layout.w || rect.width || 390;
    var h = AIGCUtils.Layout.h || rect.height || 844;
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * w,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * h
    };
  }

  function handleTap(x, y) {
    var Game = AIGCUtils.Game;
    var Plat = AIGCUtils.ScrapPlatform;
    var Layout = AIGCUtils.ScrapLayout;
    var state = Game && Game.getState();
    if (!state || !state.lastLayout) return;
    var L = state.lastLayout;

    // 1. 优先处理本地 H5 激励预览确认遮罩
    var preview = Plat.getPreviewModal();
    if (preview && L.previewModal) {
      if (Layout.hitRect(x, y, L.previewModal.closeBtn)) {
        Plat.cancelPreviewModal();
        return;
      }
      if (Layout.hitRect(x, y, L.previewModal.confirmBtn)) {
        Plat.confirmPreviewModal();
        return;
      }
      return;
    }

    // 2. 处理活动弹窗（剧情事件 / 生死考 / 图鉴 / 暂停 / 老物件估价 / 桌面引导 / 25天战报卡）
    var modal = state.modal;
    if (modal && L.activeModal) {
      if (modal.type === 'story') {
        if (modal.resolvedOutcome) {
          if (Layout.hitRect(x, y, L.activeModal.btnContinue)) {
            Game.chooseStoryOption(0);
          }
          return;
        }
        var btns = L.activeModal.choiceBtns || [];
        for (var ci = 0; ci < btns.length; ci++) {
          if (Layout.hitRect(x, y, btns[ci])) {
            Game.chooseStoryOption(ci);
            return;
          }
        }
        return;
      }
      if (modal.type === 'archive') {
        if (Layout.hitRect(x, y, L.activeModal.btnClose)) { Game.closeArchive(); return; }
        if (Layout.hitRect(x, y, L.activeModal.tabTreasures)) { Game.setArchiveTab('treasures'); return; }
        if (Layout.hitRect(x, y, L.activeModal.tabTricks)) { Game.setArchiveTab('tricks'); return; }
        if (Layout.hitRect(x, y, L.activeModal.tabEndings)) { Game.setArchiveTab('endings'); return; }
        return;
      }
      if (modal.type === 'pause') {
        if (Layout.hitRect(x, y, L.activeModal.btnResume)) { Game.closePause(); return; }
        if (Layout.hitRect(x, y, L.activeModal.btnRestart)) { Game.restartRun(); return; }
        if (Layout.hitRect(x, y, L.activeModal.btnShare)) { Game.triggerShare(); return; }
        if (Layout.hitRect(x, y, L.activeModal.btnShortcut)) { Game.triggerAddShortcut(); return; }
        return;
      }
      if (modal.type === 'treasure') {
        if (Layout.hitRect(x, y, L.activeModal.btnDouble)) { Game.claimTreasure(true); return; }
        if (Layout.hitRect(x, y, L.activeModal.btnNormal)) { Game.claimTreasure(false); return; }
        return;
      }
      if (modal.type === 'shortcut') {
        if (Layout.hitRect(x, y, L.activeModal.btnAdd)) { Game.closeShortcutModal(true); return; }
        if (Layout.hitRect(x, y, L.activeModal.btnSkip)) { Game.closeShortcutModal(false); return; }
        return;
      }
      if (modal.type === 'report') {
        if (Layout.hitRect(x, y, L.activeModal.btnRecord)) { Game.triggerRecordHighlight(); return; }
        if (Layout.hitRect(x, y, L.activeModal.btnShare)) { Game.triggerShare(); return; }
        if (Layout.hitRect(x, y, L.activeModal.btnShortcut)) { Game.triggerAddShortcut(); return; }
        if (Layout.hitRect(x, y, L.activeModal.btnRestart)) {
          if (Game.isSkipReady(modal)) Game.restartRun();
          return;
        }
        return;
      }
      return;
    }

    // 3. 顶部 HUD 按钮（严格处于安全区下沿）
    if (Layout.hitRect(x, y, L.pauseRect)) { Game.openPause(); return; }
    if (Layout.hitRect(x, y, L.muteRect)) { Game.toggleMute(); return; }
    if (Layout.hitRect(x, y, L.archiveRect)) { Game.openArchive('treasures'); return; }

    // 3B. 四维状态栏快捷回神/整仓养护
    if (Layout.hitRect(x, y, L.restBtnRect)) { Game.restAndCare(); return; }

    // 4. 模式 Tab 切换
    if (Layout.hitRect(x, y, L.tabMarketRect)) { Game.setTab('market'); return; }
    if (Layout.hitRect(x, y, L.tabSalvageRect)) { Game.setTab('salvage'); return; }

    // 5. 底部操作栏（左侧激励工具 / 右侧进入下一天）
    if (Layout.hitRect(x, y, L.dockNextRect)) { Game.nextDay(); return; }
    if (Layout.hitRect(x, y, L.dockBoostRect)) {
      var stock = Game.getTotalStock();
      var cap = Game.getCurrentTier().capacity;
      if (stock > 0 && (stock >= Math.ceil(cap * 0.30) || state.forecastRevealed || state.day >= state.totalDays)) {
        Game.activateTruckClear();
      } else {
        Game.activateForecast();
      }
      return;
    }

    // 6. 主经营区交互
    if (state.activeTab === 'market') {
      var list = AIGCUtils.ScrapConfig.COMMODITIES;
      for (var i = 0; i < L.marketRows.length; i++) {
        var row = L.marketRows[i];
        var item = list[i];
        if (!item) continue;
        if (Layout.hitRect(x, y, row.buyOne)) { Game.buyCommodity(item.id, 'one', x, y); return; }
        if (Layout.hitRect(x, y, row.buyMax)) { Game.buyCommodity(item.id, 'max', x, y); return; }
        if (Layout.hitRect(x, y, row.sellAll)) { Game.sellCommodity(item.id, x, y); return; }
      }
    } else {
      if (Layout.hitRect(x, y, L.xrayBannerRect)) {
        Game.activateXray();
        return;
      }
      if (Layout.hitRect(x, y, L.museumRect)) {
        Game.openArchive('treasures');
        return;
      }
      for (var p = 0; p < L.pileCards.length; p++) {
        var card = L.pileCards[p];
        if (Layout.hitRect(x, y, card.inspectBtn)) {
          Game.inspectPile(p);
          return;
        }
        if (Layout.hitRect(x, y, card.actionBtn) || Layout.hitRect(x, y, card.rect)) {
          Game.openBlindPile(p, card.rect.x + card.rect.w * 0.5, card.rect.y + card.rect.h * 0.42);
          return;
        }
      }
    }
  }

  function installInput() {
    var canvas = window.canvas;
    if (!canvas || canvas.__scrapInputInstalled) return;
    canvas.__scrapInputInstalled = true;

    var lastTouchTime = 0;

    function onTouchStart(e) {
      if (e && e.preventDefault) e.preventDefault();
      lastTouchTime = AIGCUtils._now();
      var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
      if (!t) return;
      var pos = getCanvasCoords(t.clientX, t.clientY);
      handleTap(pos.x, pos.y);
    }

    function onTouchMove(e) { if (e && e.preventDefault) e.preventDefault(); }
    function onTouchEnd(e) { if (e && e.preventDefault) e.preventDefault(); }

    function onMouseDown(e) {
      if (AIGCUtils._now() - lastTouchTime < 400) return;
      var pos = getCanvasCoords(e.clientX, e.clientY);
      handleTap(pos.x, pos.y);
    }

    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    canvas.addEventListener('mousedown', onMouseDown);
  }

  AIGCUtils.ScrapInput = {
    install: installInput,
    handleTap: handleTap
  };
})();
