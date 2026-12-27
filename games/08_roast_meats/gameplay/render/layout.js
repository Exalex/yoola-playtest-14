(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _state = {
    w: 390,
    h: 844,
    safeTop: 0,
    topY: 108,
    bottomLimit: 776,
    hud: {},
    statsBar: {},
    showcase: {},
    customer: {},
    board: {},
    meat: {},
    pourBtn: {},
    vipBanner: {},
    dock: {}
  };

  function compute() {
    var L = AIGCUtils.Layout || {};
    var w = L.w || 390;
    var h = L.h || 844;
    var safeTop = L.safeTop || 0;

    // Strictly respect Yoola portrait safe areas:
    // Top interactive >= max(safeTop + 64, 108), Bottom interactive <= h - 68
    var topY = Math.max(safeTop + 64, 108);
    var bottomLimit = h - 70;
    var padX = Math.max(10, Math.round(w * 0.032));
    var innerW = w - padX * 2;

    // Top HUD Row 1 (Cash | Day | Codex, Mute, Pause)
    var hudH = 40;
    var iconSize = 34;
    var iconGap = 5;
    var rightTotal = iconSize * 3 + iconGap * 2;
    var cashPillW = Math.min(136, Math.round(innerW * 0.37));
    var dayPillX = padX + cashPillW + 6;
    var dayPillW = Math.max(66, innerW - cashPillW - rightTotal - 12);

    var hud = {
      y: topY,
      h: hudH,
      cashBox: { x: padX, y: topY, w: cashPillW, h: hudH },
      dayBox: { x: dayPillX, y: topY, w: dayPillW, h: hudH },
      codexBtn: { x: w - padX - iconSize * 3 - iconGap * 2, y: topY + 3, w: iconSize, h: iconSize },
      muteBtn: { x: w - padX - iconSize * 2 - iconGap, y: topY + 3, w: iconSize, h: iconSize },
      pauseBtn: { x: w - padX - iconSize, y: topY + 3, w: iconSize, h: iconSize }
    };

    // Row 2: 4-Dimension Status Strip (Freshness / Reputation / Energy / Conscience)
    var statY = topY + hudH + 6;
    var statH = 30;
    var statGap = 5;
    var statW = Math.floor((innerW - statGap * 3) / 4);
    var statsBar = {
      y: statY,
      h: statH,
      freshBox: { x: padX, y: statY, w: statW, h: statH },
      repBox: { x: padX + (statW + statGap), y: statY, w: statW, h: statH },
      energyBox: { x: padX + (statW + statGap) * 2, y: statY, w: statW, h: statH },
      conscienceBox: { x: padX + (statW + statGap) * 3, y: statY, w: innerW - (statW + statGap) * 3, h: statH }
    };

    // Bottom interactive dock (strictly above h - 68)
    var dockH = 50;
    var dockY = bottomLimit - dockH;
    var dockGap = 7;
    var dockBtnW = Math.floor((innerW - dockGap * 2) / 3);
    var dock = {
      y: dockY,
      h: dockH,
      goldenBtn: { x: padX, y: dockY, w: dockBtnW, h: dockH },
      upgradeBtn: { x: padX + dockBtnW + dockGap, y: dockY, w: dockBtnW, h: dockH },
      chefBtn: { x: padX + (dockBtnW + dockGap) * 2, y: dockY, w: innerW - (dockBtnW + dockGap) * 2, h: dockH }
    };

    // Middle playable stage
    var midTop = statY + statH + 6;
    var midBottom = dockY - 8;
    var midH = Math.max(320, midBottom - midTop);

    // Showcase + Customer zone (upper ~35%)
    var showcaseH = Math.min(168, Math.max(134, Math.round(midH * 0.35)));
    var showcase = {
      x: padX,
      y: midTop,
      w: innerW,
      h: showcaseH,
      railY: midTop + 16,
      counterY: midTop + Math.round(showcaseH * 0.62)
    };

    var customer = {
      x: padX + 10,
      y: showcase.counterY - 26,
      r: 24,
      bubbleX: padX + 68,
      bubbleY: showcase.counterY - 34,
      bubbleW: innerW - 78,
      bubbleH: 56
    };

    // Non-blocking VIP big-order ribbon on right edge of showcase
    var vipBanner = {
      x: w - padX - 118,
      y: midTop + 6,
      w: 114,
      h: 32
    };

    // Cutting board zone (lower ~63%)
    var boardTop = midTop + showcaseH + 8;
    var boardH = Math.max(196, midBottom - boardTop);
    var board = {
      x: padX,
      y: boardTop,
      w: innerW,
      h: boardH
    };

    // Meat slab centered on cutting board
    var meatW = Math.round(board.w * 0.78);
    var meatH = Math.min(88, Math.max(60, Math.round(board.h * 0.28)));
    var meatX = Math.round(board.x + (board.w - meatW) * 0.5);
    var meatY = Math.round(board.y + board.h * 0.43 - meatH * 0.5);
    var meat = {
      x: meatX,
      y: meatY,
      w: meatW,
      h: meatH
    };

    // Pour gravy action button below meat on cutting board
    var pourW = Math.min(256, Math.round(board.w * 0.74));
    var pourH = 44;
    var pourBtn = {
      x: Math.round(board.x + (board.w - pourW) * 0.5),
      y: Math.min(board.y + board.h - pourH - 12, meat.y + meat.h + 40),
      w: pourW,
      h: pourH
    };

    _state.w = w;
    _state.h = h;
    _state.safeTop = safeTop;
    _state.topY = topY;
    _state.bottomLimit = bottomLimit;
    _state.hud = hud;
    _state.statsBar = statsBar;
    _state.showcase = showcase;
    _state.customer = customer;
    _state.board = board;
    _state.meat = meat;
    _state.pourBtn = pourBtn;
    _state.vipBanner = vipBanner;
    _state.dock = dock;
    return _state;
  }

  function hitRect(px, py, rect) {
    if (!rect) return false;
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  AIGCUtils.ViewLayout = {
    compute: compute,
    get: function () { return _state; },
    hitRect: hitRect
  };
})();
