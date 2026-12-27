/* Night Market Unified Responsive Layout & Hit-Box Registry (8 Goods 4x2 + 4D HUD + Safe Area) */
(function () {
  var NM = window.NM = window.NM || {};

  var _buttons = [];

  function compute() {
    var L = (window.AIGCUtils && window.AIGCUtils.Layout) || { w: 390, h: 844, safeTop: 0 };
    var w = Math.max(320, L.w || 390);
    var h = Math.max(568, L.h || 844);
    var safeTop = L.safeTop || 0;

    /* 顶部所有可交互 HUD 严格位于 max(safeTop + 64, 108) 之下，底部操作严格位于 h - 68 之上 */
    var topY = Math.max(safeTop + 64, 108);
    var bottomLimit = h - 68;
    var usableH = Math.max(460, bottomLimit - topY);
    var padX = w >= 380 ? 10 : 8;
    var innerW = w - padX * 2;
    var compact = usableH < 640;

    var hudH = 52;
    var tickerY = topY + hudH + 5;
    var tickerH = compact ? 38 : 40;

    var stageY = tickerY + tickerH + 5;
    var ctaH = compact ? 44 : 46;
    var ctaY = bottomLimit - ctaH;

    var utilH = 34;
    var utilY = ctaY - utilH - 5;

    var spotH = compact ? 42 : 44;
    var gridGap = 5;
    var cardH = compact ? 52 : 57;
    var gridH = cardH * 4 + gridGap * 3;

    var gridY = utilY - gridH - 5;
    var spotY = gridY - spotH - 5;
    var stageH = Math.max(114, spotY - stageY - 5);

    var openStageH = Math.min(usableH - hudH - tickerH - 168, Math.max(stageH + 115, 250));
    var openCtrlY = stageY + openStageH + 8;
    var openCtrlH = bottomLimit - openCtrlY;

    return {
      w: w,
      h: h,
      safeTop: safeTop,
      topY: topY,
      bottomLimit: bottomLimit,
      usableH: usableH,
      padX: padX,
      innerW: innerW,
      compact: compact,
      hud: { x: padX, y: topY, w: innerW, h: hudH },
      ticker: { x: padX, y: tickerY, w: innerW, h: tickerH },
      stage: { x: padX, y: stageY, w: innerW, h: stageH },
      openStage: { x: padX, y: stageY, w: innerW, h: openStageH },
      openCtrl: { x: padX, y: openCtrlY, w: innerW, h: openCtrlH },
      spots: { x: padX, y: spotY, w: innerW, h: spotH },
      grid: { x: padX, y: gridY, w: innerW, h: gridH, cardH: cardH, gap: gridGap },
      util: { x: padX, y: utilY, w: innerW, h: utilH },
      cta: { x: padX, y: ctaY, w: innerW, h: ctaH },
      cashboxPos: { x: padX + 54, y: topY + 26 }
    };
  }

  function resetButtons() {
    _buttons.length = 0;
  }

  function registerButton(id, x, y, w, h, action, payload, disabled) {
    _buttons.push({
      id: id,
      x: x,
      y: y,
      w: w,
      h: h,
      action: action,
      payload: payload,
      disabled: !!disabled
    });
  }

  function hitTest(x, y) {
    for (var i = _buttons.length - 1; i >= 0; i--) {
      var b = _buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  function getButtons() {
    return _buttons;
  }

  NM.Layout = {
    compute: compute,
    resetButtons: resetButtons,
    registerButton: registerButton,
    hitTest: hitTest,
    getButtons: getButtons
  };
})();
