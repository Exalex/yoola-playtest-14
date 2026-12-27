(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function compute(w, h, safeTop) {
    var topY = Math.max((safeTop || 0) + 64, 110);
    var bottomLimit = h - 70;
    var padX = Math.max(10, Math.round(w * 0.032));
    var innerW = w - padX * 2;
    var availH = Math.max(480, bottomLimit - topY);

    // 顶栏双行四维 HUD（总高 70px）
    var hudH = 70;
    var hudRect = { x: padX, y: topY, w: innerW, h: hudH };
    var soundBtn = { x: padX + innerW - 34, y: topY + 5, w: 30, h: 26 };
    var codexBtn = { x: padX + innerW - 86, y: topY + 5, w: 48, h: 26 };
    var cashBoxCenter = { x: padX + Math.round(innerW * 0.14), y: topY + 52 };

    // 主舞台 Canvas（5 阶店铺 + 动态集市 + 行情滚动条）
    var stageY = topY + hudH + 6;
    var stageH = Math.round(Math.min(150, Math.max(126, availH * 0.22)));
    var stageRect = { x: padX, y: stageY, w: innerW, h: stageH };

    // 底部双主按钮栏
    var ctaH = 46;
    var ctaY = bottomLimit - ctaH;
    var ctaRect = { x: padX, y: ctaY, w: innerW, h: ctaH };
    var leftW = Math.round(innerW * 0.30);
    var ctaLeftRect = { x: padX, y: ctaY, w: leftW, h: ctaH };
    var ctaRightRect = {
      x: padX + leftW + 8,
      y: ctaY,
      w: innerW - leftW - 8,
      h: ctaH
    };

    // 主操作面板区
    var boardY = stageY + stageH + 6;
    var boardH = Math.max(260, ctaY - 6 - boardY);
    var boardRect = { x: padX, y: boardY, w: innerW, h: boardH };

    // Market: 顶部工具栏（货箱 + 包打听 + 喜宴包场） + 2x4 八种年货网格
    var utilH = 30;
    var utilGap = 6;
    var cargoW = 86;
    var utilBtnW = Math.floor((innerW - cargoW - utilGap * 2) * 0.5);
    var utilCargoRect = { x: padX, y: boardY, w: cargoW, h: utilH };
    var utilTipBtn = { x: padX + cargoW + utilGap, y: boardY, w: utilBtnW, h: utilH };
    var utilClearBtn = {
      x: padX + cargoW + utilGap + utilBtnW + utilGap,
      y: boardY,
      w: innerW - cargoW - utilGap * 2 - utilBtnW,
      h: utilH
    };

    var gridY = boardY + utilH + 5;
    var gridH = boardH - utilH - 5;
    var colGap = 7;
    var rowGap = 5;
    var cardW = Math.floor((innerW - colGap) / 2);
    var cardH = Math.floor((gridH - rowGap * 3) / 4);

    var goodsCards = [];
    for (var i = 0; i < 8; i += 1) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var cx = padX + col * (cardW + colGap);
      var cy = gridY + row * (cardH + rowGap);
      var btnH = Math.min(24, Math.max(20, Math.floor(cardH * 0.30)));
      var btnY = cy + cardH - btnH - 4;
      var innerCardW = cardW - 8;
      var bwGap = 3;
      var sellW = Math.floor(innerCardW * 0.28);
      var buy1W = Math.floor(innerCardW * 0.36);
      var maxW = innerCardW - sellW - buy1W - bwGap * 2;
      goodsCards.push({
        x: cx,
        y: cy,
        w: cardW,
        h: cardH,
        sellBtn: { x: cx + 4, y: btnY, w: sellW, h: btnH },
        buyBtn: { x: cx + 4 + sellW + bwGap, y: btnY, w: buy1W, h: btnH },
        maxBtn: { x: cx + 4 + sellW + bwGap + buy1W + bwGap, y: btnY, w: maxW, h: btnH }
      });
    }

    // Spot selection: 4 个差异化集市点位 + 网红直播激励横幅
    var boosterH = 44;
    var spotsAreaH = boardH - boosterH - 8;
    var spotGap = 6;
    var spotH = Math.floor((spotsAreaH - spotGap * 3) / 4);
    var spotCards = [];
    for (var s = 0; s < 4; s += 1) {
      spotCards.push({
        x: padX,
        y: boardY + s * (spotH + spotGap),
        w: innerW,
        h: spotH
      });
    }
    var influencerBtn = {
      x: padX,
      y: boardY + boardH - boosterH,
      w: innerW,
      h: boosterH
    };

    // 居中安全弹窗尺寸
    var modalW = Math.min(358, innerW - 2);
    var modalX = Math.round((w - modalW) * 0.5);
    var modalCenterY = Math.round((topY + bottomLimit) * 0.5);

    return {
      w: w,
      h: h,
      safeTop: safeTop || 0,
      topY: topY,
      bottomLimit: bottomLimit,
      padX: padX,
      innerW: innerW,
      hudRect: hudRect,
      soundBtn: soundBtn,
      codexBtn: codexBtn,
      cashBoxCenter: cashBoxCenter,
      stageRect: stageRect,
      boardRect: boardRect,
      utilCargoRect: utilCargoRect,
      utilTipBtn: utilTipBtn,
      utilClearBtn: utilClearBtn,
      goodsCards: goodsCards,
      spotCards: spotCards,
      influencerBtn: influencerBtn,
      ctaRect: ctaRect,
      ctaLeftRect: ctaLeftRect,
      ctaRightRect: ctaRightRect,
      modalW: modalW,
      modalX: modalX,
      modalCenterY: modalCenterY
    };
  }

  function hit(rect, x, y) {
    if (!rect) return false;
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  AIGCUtils.LayoutCalc = {
    compute: compute,
    hit: hit
  };
})();
