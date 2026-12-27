(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var L = AIGCUtils.Layout = AIGCUtils.Layout || {};

  function rect(x, y, w, h) {
    return { x: x, y: y, w: w, h: h };
  }

  function hitRect(px, py, r) {
    if (!r) return false;
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function compute() {
    var w = L.w || 390;
    var h = L.h || 844;
    var safeTop = L.safeTop || 0;

    // 严格遵守安全区规范：顶部交互起于 max(safeTop + 64, 108)，底部止于 h - 68
    var topY = Math.max(safeTop + 64, 108);
    var bottomLimit = h - 68;
    var padX = Math.max(10, Math.round(w * 0.03));
    var innerW = w - padX * 2;

    // 1. 顶部 HUD 第一行（高度 40，右侧音效与暂停保持舒适可点区）
    var hudY = topY;
    var hudH = 40;
    var btnSize = 40;
    var pauseBtn = rect(w - padX - btnSize, hudY, btnSize, btnSize);
    var muteBtn = rect(pauseBtn.x - 5 - btnSize, hudY, btnSize, btnSize);
    var leftHudW = muteBtn.x - padX - 5;
    var dayW = Math.round(leftHudW * 0.46);
    var cashW = leftHudW - dayW - 5;
    var dayPill = rect(padX, hudY + 1, dayW, hudH - 2);
    var cashPill = rect(dayPill.x + dayPill.w + 5, hudY + 1, cashW, hudH - 2);

    // 2. 四维状态条 + 赊账本/图鉴快捷胶囊（高度 26）
    var statY = hudY + hudH + 5;
    var statH = 26;
    var miniBtnW = Math.max(46, Math.round(innerW * 0.13));
    var codexBtn = rect(w - padX - miniBtnW, statY, miniBtnW, statH);
    var ledgerBtn = rect(codexBtn.x - 4 - miniBtnW, statY, miniBtnW, statH);
    var statsSpanW = ledgerBtn.x - padX - 5;
    var statGap = 4;
    var oneStatW = Math.floor((statsSpanW - statGap * 2) / 3);
    var statFreshRect = rect(padX, statY, oneStatW, statH);
    var statRepRect = rect(statFreshRect.x + oneStatW + statGap, statY, oneStatW, statH);
    var statEnergyRect = rect(statRepRect.x + oneStatW + statGap, statY, statsSpanW - oneStatW * 2 - statGap * 2, statH);

    // 3. 底部固定功能条高度（严格位于 bottomLimit = h - 68 之上）
    var ctaH = 50;
    var ctaY = bottomLimit - ctaH - 4;
    var utilH = 38;
    var utilY = ctaY - utilH - 6;
    var broadcastH = 34;

    // 4. 剩余空间分配给 5 阶店铺可视舞台与 2x3 货架区
    var midStart = statY + statH + 5;
    var midSpan = utilY - midStart - 6;
    var stageH = Math.max(70, Math.min(96, Math.round(midSpan * 0.195)));
    var stageRect = rect(padX, midStart, innerW, stageH);

    var broadcastY = stageRect.y + stageRect.h + 5;
    var broadcastRect = rect(padX, broadcastY, innerW, broadcastH);
    var radioBtnW = Math.min(122, Math.round(innerW * 0.34));
    var radioBtn = rect(
      broadcastRect.x + broadcastRect.w - radioBtnW - 3,
      broadcastRect.y + 3,
      radioBtnW,
      broadcastH - 6
    );

    var gridY = broadcastRect.y + broadcastRect.h + 6;
    var gridH = utilY - gridY - 6;
    var colGap = 7;
    var rowGap = 6;
    var cardW = Math.floor((innerW - colGap) / 2);
    var cardH = Math.floor((gridH - rowGap * 2) / 3);

    var cards = [];
    for (var i = 0; i < 6; i++) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var cx = padX + col * (cardW + colGap);
      var cy = gridY + row * (cardH + rowGap);
      var actH = Math.max(26, Math.min(31, Math.round(cardH * 0.30)));
      var actY = cy + cardH - actH - 5;
      var halfW = Math.floor((cardW - 16) / 2);
      var btnLeft = rect(cx + 5, actY, halfW, actH);
      var btnRight = rect(cx + 5 + halfW + 6, actY, cardW - 10 - halfW - 6, actH);
      cards.push({
        card: rect(cx, cy, cardW, cardH),
        btnLeft: btnLeft,
        btnRight: btnRight
      });
    }

    // 5. 实用功能条（扩货架 / 免息补货车 / 放学客流x3）
    var utilGap = 6;
    var shelfW = Math.round(innerW * 0.30);
    var truckW = Math.round(innerW * 0.34);
    var rushW = innerW - shelfW - truckW - utilGap * 2;
    var shelfBtn = rect(padX, utilY, shelfW, utilH);
    var truckBtn = rect(shelfBtn.x + shelfBtn.w + utilGap, utilY, truckW, utilH);
    var rushBtn = rect(truckBtn.x + truckBtn.w + utilGap, utilY, rushW, utilH);

    // 6. 底部核心操作条（一键全卖/抄底 + 打烊进入下一天）
    var quickW = Math.round(innerW * 0.40);
    var nextW = innerW - quickW - 8;
    var quickBtn = rect(padX, ctaY, quickW, ctaH);
    var nextDayBtn = rect(quickBtn.x + quickBtn.w + 8, ctaY, nextW, ctaH);

    // 7. 舞台右上奇遇/暗线信封快捷按钮
    var envBtn = rect(stageRect.x + stageRect.w - 86, stageRect.y + 4, 82, 26);

    // 8. 钱箱目标坐标（用于金币粒子飞入终点）
    var cashTarget = {
      x: cashPill.x + 24,
      y: cashPill.y + cashPill.h * 0.5
    };

    L.ui = {
      w: w,
      h: h,
      safeTop: safeTop,
      topY: topY,
      bottomLimit: bottomLimit,
      padX: padX,
      innerW: innerW,
      dayPill: dayPill,
      cashPill: cashPill,
      muteBtn: muteBtn,
      pauseBtn: pauseBtn,
      statFreshRect: statFreshRect,
      statRepRect: statRepRect,
      statEnergyRect: statEnergyRect,
      ledgerBtn: ledgerBtn,
      codexBtn: codexBtn,
      stageRect: stageRect,
      envBtn: envBtn,
      broadcastRect: broadcastRect,
      radioBtn: radioBtn,
      cards: cards,
      shelfBtn: shelfBtn,
      truckBtn: truckBtn,
      rushBtn: rushBtn,
      quickBtn: quickBtn,
      nextDayBtn: nextDayBtn,
      cashTarget: cashTarget
    };

    return L.ui;
  }

  L.rect = rect;
  L.hitRect = hitRect;
  L.compute = compute;
})();
