(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function compute(w, h, safeTop) {
    var topY = Math.max((safeTop || 0) + 64, 108);
    var bottomLimit = h - 68;
    var padX = Math.max(10, Math.round(w * 0.03));
    var innerW = w - padX * 2;
    var availH = Math.max(380, bottomLimit - topY);

    // 1. Top HUD Row (strictly >= topY)
    var hudH = Math.min(48, Math.max(42, Math.round(availH * 0.072)));
    var hud = { x: padX, y: topY, w: innerW, h: hudH };

    var btnSize = Math.min(34, hudH - 8);
    var btnGap = 5;
    var pauseBtn = { x: hud.x + hud.w - btnSize, y: hud.y + (hudH - btnSize) * 0.5, w: btnSize, h: btnSize };
    var muteBtn = { x: pauseBtn.x - btnSize - btnGap, y: pauseBtn.y, w: btnSize, h: btnSize };
    var codexBtn = { x: muteBtn.x - btnSize - btnGap, y: pauseBtn.y, w: btnSize, h: btnSize };

    // 2. 4-Dimension Stats Strip (Freshness / Reputation / Energy — Funds is in HUD left pill)
    var statsY = hud.y + hud.h + 5;
    var statsH = 26;
    var statsRect = { x: padX, y: statsY, w: innerW, h: statsH };

    // 3. 5-Tier Shopfront + 3 Customer Queue Slots
    var shopY = statsY + statsH + 6;
    var shopH = Math.round(availH * 0.275);
    var shopRect = { x: padX, y: shopY, w: innerW, h: shopH };

    var slotGap = 7;
    var slotW = (innerW - slotGap * 2 - 12) / 3;
    var slotH = Math.round(shopH * 0.62);
    var slotY = shopY + shopH - slotH - 5;
    var customerSlots = [];
    for (var c = 0; c < 3; c++) {
      customerSlots.push({
        x: padX + 6 + c * (slotW + slotGap),
        y: slotY,
        w: slotW,
        h: slotH,
        cx: padX + 6 + c * (slotW + slotGap) + slotW * 0.5,
        cy: slotY + slotH * 0.55
      });
    }

    // 4. Rush Fever Bar & Active Modifiers Strip
    var rushY = shopY + shopH + 5;
    var rushH = Math.min(38, Math.max(32, Math.round(availH * 0.056)));
    var rushRect = { x: padX, y: rushY, w: innerW, h: rushH };

    // 5. Bottom 4-Button Action Dock (strictly above h - 68)
    var dockH = Math.min(54, Math.max(46, Math.round(availH * 0.082)));
    var dockY = bottomLimit - dockH;
    var dockGap = 6;
    var dockBtnW = (innerW - dockGap * 3) / 4;
    var dockButtons = [
      { id: 'upgrade', x: padX, y: dockY, w: dockBtnW, h: dockH },
      { id: 'speed_auntie', x: padX + (dockBtnW + dockGap), y: dockY, w: dockBtnW, h: dockH },
      { id: 'gold_steamer', x: padX + (dockBtnW + dockGap) * 2, y: dockY, w: dockBtnW, h: dockH },
      { id: 'group_order', x: padX + (dockBtnW + dockGap) * 3, y: dockY, w: dockBtnW, h: dockH }
    ];

    // 6. 2x2 Interactive Cooking Stations Grid
    var gridY = rushY + rushH + 7;
    var gridH = Math.max(170, dockY - gridY - 7);
    var gapX = 8;
    var gapY = 8;
    var stW = (innerW - gapX) * 0.5;
    var stH = (gridH - gapY) * 0.5;
    var stations = [
      { id: 'youtiao', index: 0, x: padX, y: gridY, w: stW, h: stH, cx: padX + stW * 0.5, cy: gridY + stH * 0.5 },
      { id: 'baozi', index: 1, x: padX + stW + gapX, y: gridY, w: stW, h: stH, cx: padX + stW + gapX + stW * 0.5, cy: gridY + stH * 0.5 },
      { id: 'soymilk', index: 2, x: padX, y: gridY + stH + gapY, w: stW, h: stH, cx: padX + stW * 0.5, cy: gridY + stH + gapY + stH * 0.5 },
      { id: 'egg', index: 3, x: padX + stW + gapX, y: gridY + stH + gapY, w: stW, h: stH, cx: padX + stW + gapX + stW * 0.5, cy: gridY + stH + gapY + stH * 0.5 }
    ];

    var cashboxTarget = { x: hud.x + 22, y: hud.y + hud.h * 0.5 };

    return {
      w: w,
      h: h,
      topY: topY,
      bottomLimit: bottomLimit,
      padX: padX,
      innerW: innerW,
      hud: hud,
      codexBtn: codexBtn,
      muteBtn: muteBtn,
      pauseBtn: pauseBtn,
      statsRect: statsRect,
      cashboxTarget: cashboxTarget,
      shopRect: shopRect,
      customerSlots: customerSlots,
      rushRect: rushRect,
      stations: stations,
      dockY: dockY,
      dockH: dockH,
      dockButtons: dockButtons
    };
  }

  AIGCUtils.GameLayout = {
    compute: compute
  };
})();
