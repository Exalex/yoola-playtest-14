(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function computeLayout(w, h, safeTop) {
    w = Math.max(320, w || 390);
    h = Math.max(640, h || 844);
    // 严格遵守快手竖屏安全区红线：顶部交互 >= max(safeTop + 64, 108)，底部 <= h - 68
    var topY = Math.max((safeTop || 0) + 64, 108);
    var bottomLimit = h - 68;
    var padX = Math.max(9, Math.round(w * 0.028));
    var innerW = w - padX * 2;
    var usableH = Math.max(460, bottomLimit - topY);

    // 1. 顶部 HUD 行（高度 42px，严格位于 topY 之下）
    var hudH = 42;
    var hudY = topY;
    var btnSize = 40;
    var btnGap = 5;
    var pauseRect = { x: w - padX - btnSize, y: hudY + 1, w: btnSize, h: btnSize };
    var muteRect = { x: pauseRect.x - btnSize - btnGap, y: hudY + 1, w: btnSize, h: btnSize };
    var archiveRect = { x: muteRect.x - btnSize - btnGap, y: hudY + 1, w: btnSize, h: btnSize };
    var dayPillW = Math.min(72, Math.round(innerW * 0.205));
    var dayRect = { x: padX, y: hudY + 1, w: dayPillW, h: 40 };
    var cashRect = {
      x: dayRect.x + dayRect.w + 5,
      y: hudY + 1,
      w: Math.max(82, archiveRect.x - (dayRect.x + dayRect.w + 10)),
      h: 40
    };

    // 2. 四维状态栏（鲜度干燥度 / 口碑声誉 / 老板精力 / 整仓回神快捷钮）
    var statsY = hudY + hudH + 5;
    var statsH = 26;
    var restW = Math.min(76, Math.round(innerW * 0.215));
    var statAreaW = innerW - restW - 5;
    var statGap = 4;
    var statPillW = (statAreaW - statGap * 2) / 3;
    var freshPillRect = { x: padX, y: statsY, w: statPillW, h: statsH };
    var repPillRect = { x: padX + statPillW + statGap, y: statsY, w: statPillW, h: statsH };
    var energyPillRect = { x: padX + (statPillW + statGap) * 2, y: statsY, w: statPillW, h: statsH };
    var restBtnRect = { x: padX + innerW - restW, y: statsY, w: restW, h: statsH };

    // 3. 5 阶实景废品站场景 + 每日快讯条
    var dioramaY = statsY + statsH + 5;
    var dioramaH = Math.max(106, Math.min(134, Math.round(usableH * 0.195)));
    var dioramaRect = { x: padX, y: dioramaY, w: innerW, h: dioramaH };

    // 4. 模式切换 Tab 行（大盘行情 / 盲收拆解防骗）
    var tabY = dioramaY + dioramaH + 6;
    var tabH = 36;
    var tabGap = 7;
    var tabW = (innerW - tabGap) * 0.5;
    var tabMarketRect = { x: padX, y: tabY, w: tabW, h: tabH };
    var tabSalvageRect = { x: padX + tabW + tabGap, y: tabY, w: tabW, h: tabH };

    // 5. 底部操作栏（严格位于 bottomLimit = h - 68 之上）
    var dockH = 48;
    var dockY = bottomLimit - dockH - 3;
    var dockGap = 7;
    var boostW = Math.round(innerW * 0.55);
    var nextW = innerW - boostW - dockGap;
    var dockBoostRect = { x: padX, y: dockY, w: boostW, h: dockH };
    var dockNextRect = { x: padX + boostW + dockGap, y: dockY, w: nextW, h: dockH };

    // 6. 主经营内容区（位于 Tab 与底部操作栏之间）
    var contentY = tabY + tabH + 6;
    var contentH = Math.max(246, dockY - contentY - 6);
    var contentRect = { x: padX, y: contentY, w: innerW, h: contentH };

    // 6A. 6 种废品行情行矩形
    var rowGap = 4;
    var rowCount = 6;
    var rowH = Math.floor((contentH - rowGap * (rowCount - 1)) / rowCount);
    var marketRows = [];
    for (var i = 0; i < rowCount; i++) {
      var ry = contentY + i * (rowH + rowGap);
      var btnH = Math.min(34, Math.max(28, rowH - 10));
      var btnY = ry + Math.round((rowH - btnH) * 0.5);
      var sellW = Math.round(innerW * 0.158);
      var buyMaxW = Math.round(innerW * 0.138);
      var buyOneW = Math.round(innerW * 0.145);
      var sellX = padX + innerW - sellW - 5;
      var buyMaxX = sellX - buyMaxW - 4;
      var buyOneX = buyMaxX - buyOneW - 4;
      marketRows.push({
        index: i,
        rect: { x: padX, y: ry, w: innerW, h: rowH },
        buyOne: { x: buyOneX, y: btnY, w: buyOneW, h: btnH },
        buyMax: { x: buyMaxX, y: btnY, w: buyMaxW, h: btnH },
        sellAll: { x: sellX, y: btnY, w: sellW, h: btnH }
      });
    }

    // 6B. 盲收旧货堆 3 卡片（含免费验货 + 拆堆双钮） + 火眼金睛透视横条 + 图鉴捷径条
    var pileBannerH = 40;
    var colBookH = Math.max(48, Math.min(62, Math.round(contentH * 0.19)));
    var pileCardH = Math.max(146, contentH - pileBannerH - colBookH - 14);
    var pileGap = 6;
    var pileW = (innerW - pileGap * 2) / 3;
    var pileCards = [];
    for (var p = 0; p < 3; p++) {
      var px = padX + p * (pileW + pileGap);
      var actH = 29;
      var insH = 24;
      pileCards.push({
        index: p,
        rect: { x: px, y: contentY, w: pileW, h: pileCardH },
        inspectBtn: { x: px + 5, y: contentY + pileCardH - actH - insH - 9, w: pileW - 10, h: insH },
        actionBtn: { x: px + 5, y: contentY + pileCardH - actH - 5, w: pileW - 10, h: actH }
      });
    }
    var xrayBannerRect = {
      x: padX,
      y: contentY + pileCardH + 7,
      w: innerW,
      h: pileBannerH
    };
    var museumRect = {
      x: padX,
      y: xrayBannerRect.y + xrayBannerRect.h + 7,
      w: innerW,
      h: Math.max(42, contentY + contentH - (xrayBannerRect.y + xrayBannerRect.h + 7))
    };

    // 7. 弹窗通用居中卡片
    var modalW = Math.min(innerW - 8, 356);
    var modalX = (w - modalW) * 0.5;

    return {
      w: w,
      h: h,
      safeTop: safeTop || 0,
      topY: topY,
      bottomLimit: bottomLimit,
      padX: padX,
      innerW: innerW,
      hudY: hudY,
      dayRect: dayRect,
      cashRect: cashRect,
      archiveRect: archiveRect,
      muteRect: muteRect,
      pauseRect: pauseRect,
      freshPillRect: freshPillRect,
      repPillRect: repPillRect,
      energyPillRect: energyPillRect,
      restBtnRect: restBtnRect,
      dioramaRect: dioramaRect,
      tabMarketRect: tabMarketRect,
      tabSalvageRect: tabSalvageRect,
      contentRect: contentRect,
      marketRows: marketRows,
      pileCards: pileCards,
      xrayBannerRect: xrayBannerRect,
      museumRect: museumRect,
      dockBoostRect: dockBoostRect,
      dockNextRect: dockNextRect,
      modalW: modalW,
      modalX: modalX
    };
  }

  function hitRect(px, py, r) {
    return r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  AIGCUtils.ScrapLayout = {
    compute: computeLayout,
    hitRect: hitRect
  };
})();
