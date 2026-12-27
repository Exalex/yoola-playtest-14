(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function compute(w, h, safeTop) {
    // 严格遵守竖屏安全区：顶部交互 >= max(safeTop + 64, 110)，底部 <= h - 70
    var topY = Math.max((safeTop || 0) + 64, 110);
    var bottomLimit = h - 70;
    var padX = Math.max(10, Math.round(w * 0.03));
    var innerW = w - padX * 2;
    var usableH = Math.max(500, bottomLimit - topY);

    var hudH = 42;
    var statsH = 30;
    var bowlH = 58;
    var boostH = 38;
    var upgradeH = 62;
    var gaps = 6 * 5;
    var flexH = Math.max(260, usableH - (hudH + statsH + bowlH + boostH + upgradeH + gaps));
    var stageH = Math.round(flexH * 0.49);
    var potH = flexH - stageH;

    var curY = topY;

    // 1. 顶部 HUD 栏（资金、天数、倒计时 + 静音/暂停按钮）
    var hud = { x: padX, y: curY, w: innerW, h: hudH };
    var btnSize = 40;
    var pauseBtn = { x: padX + innerW - btnSize, y: curY + 1, w: btnSize, h: btnSize };
    var muteBtn = { x: pauseBtn.x - btnSize - 6, y: curY + 1, w: btnSize, h: btnSize };
    var walletBox = { x: padX, y: curY, w: muteBtn.x - padX - 6, h: hudH };
    curY += hudH + 5;

    // 2. 四维经营状态栏（鲜货 × 口碑 × 精力 × 老汤年份）
    var statsBar = { x: padX, y: curY, w: innerW, h: statsH };
    curY += statsH + 5;

    // 3. 5阶店铺建筑外观 + 3位顾客排队舞台
    var stage = { x: padX, y: curY, w: innerW, h: stageH };
    var custSlots = [];
    var slotW = (innerW - 12) / 3;
    for (var i = 0; i < 3; i++) {
      custSlots.push({
        index: i,
        x: padX + i * (slotW + 6),
        y: curY,
        w: slotW,
        h: stageH,
        cx: padX + i * (slotW + 6) + slotW * 0.5,
        cy: curY + stageH * 0.75
      });
    }
    curY += stageH + 5;

    // 4. 青花瓷碗配料台 + 递出 / 清空
    var bowlBar = { x: padX, y: curY, w: innerW, h: bowlH };
    var clearBtnW = Math.max(54, Math.round(innerW * 0.16));
    var serveBtnW = Math.max(76, Math.round(innerW * 0.23));
    var clearBtn = { x: padX + innerW - clearBtnW, y: curY + 7, w: clearBtnW, h: bowlH - 14 };
    var serveBtn = { x: clearBtn.x - serveBtnW - 6, y: curY + 5, w: serveBtnW, h: bowlH - 10 };
    var bowlArea = { x: padX, y: curY, w: serveBtn.x - padX - 6, h: bowlH };
    curY += bowlH + 5;

    // 5. 四格黄铜滚沸老汤大锅 + 双料勺
    var pot = { x: padX, y: curY, w: innerW, h: potH };
    var potPad = 9;
    var potInnerX = pot.x + potPad;
    var potInnerW = pot.w - potPad * 2;
    var topGridY = pot.y + 10;
    var topGridH = Math.round((pot.h - 26) * 0.61);
    var botGridY = topGridY + topGridH + 7;
    var botGridH = Math.max(40, pot.y + pot.h - 9 - botGridY);

    var ingRects = [];
    var mainGap = 6;
    var mainW = (potInnerW - mainGap * 3) / 4;
    var mainIds = ['radish', 'tripe', 'lung', 'tendon'];
    for (var m = 0; m < 4; m++) {
      ingRects.push({
        id: mainIds[m],
        x: potInnerX + m * (mainW + mainGap),
        y: topGridY,
        w: mainW,
        h: topGridH
      });
    }
    var topGap = 8;
    var topW = (potInnerW - topGap) / 2;
    var topIds = ['chili', 'scallion'];
    for (var t = 0; t < 2; t++) {
      ingRects.push({
        id: topIds[t],
        x: potInnerX + t * (topW + topGap),
        y: botGridY,
        w: topW,
        h: botGridH
      });
    }
    curY += potH + 5;

    // 6. 3 处晚市剧情激励按钮（▶ 图标 + 自然剧情文案）
    var boostRow = { x: padX, y: curY, w: innerW, h: boostH };
    var boostBtns = [];
    var bGap = 6;
    var bW = (innerW - bGap * 2) / 3;
    var boostIds = ['helper', 'broth2x', 'rush'];
    for (var b = 0; b < 3; b++) {
      boostBtns.push({
        id: boostIds[b],
        x: padX + b * (bW + bGap),
        y: curY,
        w: bW,
        h: boostH
      });
    }
    curY += boostH + 5;

    // 7. 4 项永久设备升级卡（严格位于 bottomLimit 之上）
    var upgradeRow = { x: padX, y: curY, w: innerW, h: upgradeH };
    var upgradeBtns = [];
    var uGap = 6;
    var uW = (innerW - uGap * 3) / 4;
    var upIds = ['pot', 'auntie', 'speaker', 'broth'];
    for (var u = 0; u < 4; u++) {
      upgradeBtns.push({
        id: upIds[u],
        x: padX + u * (uW + uGap),
        y: curY,
        w: uW,
        h: upgradeH
      });
    }

    // 首页按钮（全部位于 safeTop..bottomLimit 安全区内）
    var menuStartBtn = {
      x: Math.round(w * 0.5 - Math.min(136, innerW * 0.43)),
      y: Math.round(bottomLimit - 168),
      w: Math.round(Math.min(272, innerW * 0.86)),
      h: 54
    };
    var menuNewBtn = {
      x: menuStartBtn.x,
      y: menuStartBtn.y + 62,
      w: menuStartBtn.w,
      h: 40
    };
    var menuSubY = menuNewBtn.y + 50;
    var menuSubGap = 8;
    var menuSubW = Math.floor((innerW - menuSubGap * 2) / 3);
    var menuCodexBtn = { x: padX, y: menuSubY, w: menuSubW, h: 42 };
    var menuShareBtn = { x: padX + menuSubW + menuSubGap, y: menuSubY, w: menuSubW, h: 42 };
    var menuShortcutBtn = { x: padX + (menuSubW + menuSubGap) * 2, y: menuSubY, w: menuSubW, h: 42 };

    return {
      w: w,
      h: h,
      safeTop: safeTop || 0,
      topY: topY,
      bottomLimit: bottomLimit,
      padX: padX,
      innerW: innerW,
      hud: hud,
      walletBox: walletBox,
      muteBtn: muteBtn,
      pauseBtn: pauseBtn,
      statsBar: statsBar,
      stage: stage,
      custSlots: custSlots,
      bowlBar: bowlBar,
      bowlArea: bowlArea,
      serveBtn: serveBtn,
      clearBtn: clearBtn,
      pot: pot,
      ingRects: ingRects,
      boostRow: boostRow,
      boostBtns: boostBtns,
      upgradeRow: upgradeRow,
      upgradeBtns: upgradeBtns,
      menuStartBtn: menuStartBtn,
      menuNewBtn: menuNewBtn,
      menuCodexBtn: menuCodexBtn,
      menuShareBtn: menuShareBtn,
      menuShortcutBtn: menuShortcutBtn,
      modalRects: {}
    };
  }

  function hitRect(r, px, py) {
    if (!r) return false;
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  AIGCUtils.LayoutCalc = {
    compute: compute,
    hitRect: hitRect
  };
})();
