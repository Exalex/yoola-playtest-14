(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function calc() {
    var L = AIGCUtils.Layout;
    var w = L.w || 390;
    var h = L.h || 844;
    var safeTop = L.safeTop || 0;

    // 严格遵守竖屏安全区：顶部交互位于 y >= max(safeTop + 64, 108)
    var topY = Math.max(safeTop + 64, 108);
    // 底部操作热区严格位于 h - 68 之上
    var bottomLimit = h - 72;
    var padX = Math.max(10, Math.round(w * 0.032));
    var innerW = w - padX * 2;

    // Row 1: 流动资金钱箱 + 4个功能按钮（图鉴 / 音效 / 录屏 / 菜单）
    var hudH = 40;
    var iconSize = w < 370 ? 32 : 34;
    var iconGap = 4;
    var pauseBtn = { x: w - padX - iconSize, y: topY + 3, w: iconSize, h: iconSize };
    var recBtn   = { x: pauseBtn.x - iconGap - iconSize, y: topY + 3, w: iconSize, h: iconSize };
    var muteBtn  = { x: recBtn.x - iconGap - iconSize, y: topY + 3, w: iconSize, h: iconSize };
    var dexBtn   = { x: muteBtn.x - iconGap - iconSize, y: topY + 3, w: iconSize, h: iconSize };
    var cashBox  = { x: padX, y: topY, w: Math.max(132, dexBtn.x - padX - 6), h: hudH };

    // Row 2: 四维博弈状态栏（备件库存+补货 / 口碑声誉 / 老板精力+歇息）
    var row2Y = topY + hudH + 6;
    var row2H = 28;
    var statGap = 6;
    var statW = (innerW - statGap * 2) / 3;
    var stockPill  = { x: padX, y: row2Y, w: statW, h: row2H };
    var repPill    = { x: padX + statW + statGap, y: row2Y, w: statW, h: row2H };
    var energyPill = { x: padX + (statW + statGap) * 2, y: row2Y, w: statW, h: row2H };

    // Row 3: 5阶店铺升阶条 + 25天进度胶囊
    var row3Y = row2Y + row2H + 6;
    var row3H = 30;
    var dayPillW = Math.min(126, Math.round(innerW * 0.35));
    var tierBar = { x: padX, y: row3Y, w: innerW - dayPillW - 6, h: row3H };
    var dayPill = { x: padX + tierBar.w + 6, y: row3Y, w: dayPillW, h: row3H };

    // 底部两层功能区（4升级卡 + 2激励工具按钮）
    var dockH = h < 760 ? 74 : (h < 820 ? 80 : 84);
    var dockY = bottomLimit - dockH;
    var boostH = 38;
    var boostY = dockY - 6 - boostH;

    var boostGap = 6;
    var boostW = (innerW - boostGap) * 0.5;
    var boostTurboBtn  = { x: padX, y: boostY, w: boostW, h: boostH };
    var boostMasterBtn = { x: padX + boostW + boostGap, y: boostY, w: boostW, h: boostH };

    var cardGap = 6;
    var cardW = (innerW - cardGap * 3) / 4;
    var upgradeCards = [];
    for (var i = 0; i < 4; i++) {
      upgradeCards.push({
        x: padX + i * (cardW + cardGap),
        y: dockY,
        w: cardW,
        h: dockH
      });
    }

    // 主修车舞台区域
    var stageY = row3Y + row3H + 6;
    var stageH = Math.max(220, boostY - 8 - stageY);
    var stage = { x: padX, y: stageY, w: innerW, h: stageH };

    // 舞台内车辆绘制与交互区域
    var carW = Math.min(stage.w * 0.80, 296);
    var carH = Math.min(stage.h * 0.42, 148);
    var carRect = {
      x: stage.x + (stage.w - carW) * 0.5,
      y: stage.y + stage.h * 0.36,
      w: carW,
      h: carH
    };

    // 补胎长按大按钮
    var pumpBtnW = Math.min(stage.w - 28, 240);
    var pumpBtnH = 40;
    var pumpBtn = {
      x: stage.x + (stage.w - pumpBtnW) * 0.5,
      y: stage.y + stage.h - pumpBtnH - 10,
      w: pumpBtnW,
      h: pumpBtnH
    };

    // VIP限量超跑加急单按钮（位于舞台右上角、招牌下方，无遮挡）
    var vipW = 104;
    var vipH = 28;
    var vipBtn = {
      x: stage.x + stage.w - vipW - 8,
      y: stage.y + 68,
      w: vipW,
      h: vipH
    };

    L.ui = {
      w: w,
      h: h,
      safeTop: safeTop,
      topY: topY,
      bottomLimit: bottomLimit,
      padX: padX,
      innerW: innerW,
      cashBox: cashBox,
      dexBtn: dexBtn,
      muteBtn: muteBtn,
      recBtn: recBtn,
      pauseBtn: pauseBtn,
      stockPill: stockPill,
      repPill: repPill,
      energyPill: energyPill,
      tierBar: tierBar,
      dayPill: dayPill,
      stage: stage,
      carRect: carRect,
      pumpBtn: pumpBtn,
      vipBtn: vipBtn,
      boostTurboBtn: boostTurboBtn,
      boostMasterBtn: boostMasterBtn,
      upgradeCards: upgradeCards
    };
    return L.ui;
  }

  AIGCUtils.Layout.calc = calc;
})();
