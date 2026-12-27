(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function calc() {
    var L = AIGCUtils.Layout;
    var w = L.w || 390;
    var h = L.h || 844;
    var safeTop = L.safeTop || 0;

    // 严格遵守快手 Yoola 竖屏安全区红线：
    // 顶部交互严格位于 y >= max(safeTop + 64, 108) 之下，底部严格位于 h - 68 之上
    var topY = Math.max(safeTop + 64, 108);
    var bottomLimit = h - 68;
    var padX = Math.max(9, Math.round(w * 0.028));
    var innerW = w - padX * 2;
    var usableH = Math.max(480, bottomLimit - topY);

    // 顶部双排四维 HUD（天数/阶位/快捷工具 + 资金/老汤鲜度/口碑/精力）
    var hudH = 66;
    var hud = { x: padX, y: topY, w: innerW, h: hudH };

    var actionH = 42;
    var tabH = 34;
    var gap = 6;

    // 舞台区域动态适配（支持 360x800 与 390x844 与 414x896 均无拥挤）
    var stageH = Math.max(176, Math.min(238, Math.round(usableH * 0.335)));
    var stage = { x: padX, y: hud.y + hud.h + 5, w: innerW, h: stageH };

    var actionBar = { x: padX, y: stage.y + stage.h + gap, w: innerW, h: actionH };
    var tabBar = { x: padX, y: actionBar.y + actionBar.h + gap, w: innerW, h: tabH };

    var drawerY = tabBar.y + tabBar.h + 5;
    var drawerH = Math.max(204, bottomLimit - drawerY);
    var drawer = { x: padX, y: drawerY, w: innerW, h: drawerH };

    var pot = {
      cx: stage.x + stage.w * 0.5,
      cy: stage.y + stage.h * 0.74,
      r: Math.min(stage.w * 0.185, stage.h * 0.30)
    };

    var customerSlots = [
      { cx: stage.x + stage.w * 0.20, cy: stage.y + stage.h * 0.49 },
      { cx: stage.x + stage.w * 0.50, cy: stage.y + stage.h * 0.43 },
      { cx: stage.x + stage.w * 0.80, cy: stage.y + stage.h * 0.49 }
    ];

    L.padX = padX;
    L.topY = topY;
    L.bottomLimit = bottomLimit;
    L.innerW = innerW;
    L.hud = hud;
    L.stage = stage;
    L.actionBar = actionBar;
    L.tabBar = tabBar;
    L.drawer = drawer;
    L.pot = pot;
    L.customerSlots = customerSlots;
    return L;
  }

  AIGCUtils.Layout.calc = calc;
})();
