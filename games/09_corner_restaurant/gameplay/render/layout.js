(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function compute() {
    var L = AIGCUtils.Layout || { w: 414, h: 896, safeTop: 0 };
    var w = Math.max(320, L.w || 414);
    var h = Math.max(560, L.h || 896);
    var safeTop = L.safeTop || 0;

    // 严格遵守安全区红线：顶部交互起于 max(safeTop + 64, 108)，底部热区位于 h - 68 之上
    var topY = Math.max(safeTop + 64, 108);
    var bottomY = h - 68;
    var pad = Math.round(Math.max(12, Math.min(18, w * 0.04)));
    var contentW = w - pad * 2;
    var availH = bottomY - topY;

    // 顶部 HUD 第1行：资金营业额 + 图鉴 + 升后厨 + 静音（高 40px）
    var hudY = topY;
    var hudH = 40;
    var muteW = 36;
    var upgW = 56;
    var codexW = 48;
    var gapBtn = 5;
    var muteBtn = { x: w - pad - muteW, y: hudY + 1, w: muteW, h: 38 };
    var upgTopBtn = { x: muteBtn.x - upgW - gapBtn, y: hudY + 1, w: upgW, h: 38 };
    var codexTopBtn = { x: upgTopBtn.x - codexW - gapBtn, y: hudY + 1, w: codexW, h: 38 };
    var walletBox = { x: pad, y: hudY + 1, w: Math.max(118, codexTopBtn.x - pad - 6), h: 38 };

    // 顶部 HUD 第2行：四维状态条（鲜度 / 口碑 / 精力 / 良心锅气，高 28px）
    var statY = hudY + hudH + 4;
    var statH = 28;
    var statGap = 5;
    var statW = (contentW - statGap * 3) / 4;
    var statPills = [];
    for (var s = 0; s < 4; s += 1) {
      statPills.push({
        x: pad + s * (statW + statGap),
        y: statY,
        w: statW,
        h: statH
      });
    }

    // 主场景区（5阶店铺外观 + 客流 + 阶位进度）
    var stageY = statY + statH + 6;
    var stageH = Math.round(Math.min(216, Math.max(148, availH * 0.295)));
    var stageRect = { x: pad, y: stageY, w: contentW, h: stageH };

    // 交互区（位于主场景下方至 bottomY）
    var actionY = stageY + stageH + 8;
    var actionH = bottomY - actionY;
    var actionRect = { x: pad, y: actionY, w: contentW, h: actionH };

    // 菜场抄底 3 张卡片布局
    var cardGap = 8;
    var cardW = Math.floor((contentW - cardGap * 2) / 3);
    var marketHeaderH = 26;
    var marketBtnRowH = 46;
    var marketCardsY = actionY + marketHeaderH + 4;
    var marketCardsH = Math.max(122, Math.min(182, actionH - marketHeaderH - marketBtnRowH - 16));
    var marketCards = [];
    for (var i = 0; i < 3; i += 1) {
      marketCards.push({
        x: pad + i * (cardW + cardGap),
        y: marketCardsY,
        w: cardW,
        h: marketCardsH
      });
    }
    var mBtnY = Math.min(bottomY - marketBtnRowH, marketCardsY + marketCardsH + 10);
    var mBtnGap = 10;
    var mBtnLeftW = Math.round(contentW * 0.52);
    var marketDoubleBtn = { x: pad, y: mBtnY, w: mBtnLeftW, h: marketBtnRowH };
    var marketStartBtn = { x: pad + mBtnLeftW + mBtnGap, y: mBtnY, w: contentW - mBtnLeftW - mBtnGap, h: marketBtnRowH };

    // 猛火颠勺操作区布局
    var orderBarH = 42;
    var orderBar = { x: pad, y: actionY, w: contentW, h: orderBarH };

    var subBtnH = 40;
    var subBtnY = bottomY - subBtnH;
    var subGap = 10;
    var chefBtnW = Math.round(contentW * 0.56);
    var chefBtn = { x: pad, y: subBtnY, w: chefBtnW, h: subBtnH };
    var upgradeBtn = { x: pad + chefBtnW + subGap, y: subBtnY, w: contentW - chefBtnW - subGap, h: subBtnH };

    var holdBtnH = Math.min(58, Math.max(48, Math.round(actionH * 0.175)));
    var holdBtnY = subBtnY - holdBtnH - 8;
    var holdBtn = { x: pad, y: holdBtnY, w: contentW, h: holdBtnH };

    var gaugeH = 26;
    var gaugeY = holdBtnY - gaugeH - 8;
    var heatGauge = { x: pad + 4, y: gaugeY, w: contentW - 8, h: gaugeH };

    var wokTop = orderBar.y + orderBar.h + 4;
    var wokBottom = heatGauge.y - 6;
    var wokH = Math.max(70, wokBottom - wokTop);
    var wokArea = {
      x: pad,
      y: wokTop,
      w: contentW,
      h: wokH,
      cx: w * 0.5,
      cy: wokTop + wokH * 0.55
    };

    // 开屏按钮布局（严格位于安全区内）
    var titleCardW = Math.min(354, contentW);
    var titleCardX = Math.round((w - titleCardW) * 0.5);
    var titleStartBtn = {
      x: titleCardX + 12,
      y: Math.min(bottomY - 114, Math.round(h * 0.65)),
      w: titleCardW - 24,
      h: 56
    };
    var titleSubY = titleStartBtn.y + titleStartBtn.h + 12;
    var titleGap = 8;
    var titleSubW = Math.floor((titleCardW - 24 - titleGap * 2) / 3);
    var titleCodexBtn = { x: titleCardX + 12, y: titleSubY, w: titleSubW, h: 40 };
    var titleShortcutBtn = { x: titleCardX + 12 + titleSubW + titleGap, y: titleSubY, w: titleSubW, h: 40 };
    var titleShareBtn = { x: titleCardX + 12 + (titleSubW + titleGap) * 2, y: titleSubY, w: titleCardW - 24 - (titleSubW + titleGap) * 2, h: 40 };

    // 居中弹窗通用盒子（确保不越过 topY 与 bottomY）
    var modalW = Math.min(364, contentW);
    var modalX = Math.round((w - modalW) * 0.5);
    var maxModalH = bottomY - topY - 8;

    return {
      w: w,
      h: h,
      safeTop: safeTop,
      topY: topY,
      bottomY: bottomY,
      pad: pad,
      contentW: contentW,
      walletBox: walletBox,
      codexTopBtn: codexTopBtn,
      upgTopBtn: upgTopBtn,
      muteBtn: muteBtn,
      statPills: statPills,
      stageRect: stageRect,
      actionRect: actionRect,
      marketCards: marketCards,
      marketDoubleBtn: marketDoubleBtn,
      marketStartBtn: marketStartBtn,
      orderBar: orderBar,
      wokArea: wokArea,
      heatGauge: heatGauge,
      holdBtn: holdBtn,
      chefBtn: chefBtn,
      upgradeBtn: upgradeBtn,
      titleStartBtn: titleStartBtn,
      titleCodexBtn: titleCodexBtn,
      titleShortcutBtn: titleShortcutBtn,
      titleShareBtn: titleShareBtn,
      modalX: modalX,
      modalW: modalW,
      maxModalH: maxModalH
    };
  }

  AIGCUtils.ScreenLayout = {
    compute: compute
  };
})();
