(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var Ind = AIGCUtils.IndustryData || {};

  var THEME = {
    id: 'old-street-beef-offal',
    title: '老街牛杂摊：从三轮到连锁',
    subtitle: '二十五天骑楼创业史',
    artSlotBasePath: 'res/art/',
    palette: {
      nightTop: '#160906',
      nightMid: '#2A120C',
      nightWarm: '#451E13',
      lanternGold: '#F8C146',
      amberGlow: '#E58E26',
      chiliRed: '#D9381E',
      chiliBright: '#FF5B37',
      brothRich: '#8A3C16',
      brothGold: '#C86D28',
      brassLight: '#F5D77F',
      brassMid: '#C8932B',
      brassDark: '#754E10',
      scallionGreen: '#44B569',
      jadeAccent: '#2E8555',
      ceramicCream: '#FBF3E4',
      ceramicBlue: '#2D5F8B',
      panelBg: '#24110B',
      panelBorder: '#E0A443',
      textLight: '#FFF7EA',
      textMuted: '#D9B99B',
      textDark: '#2A120B'
    }
  };

  // 外置美术热替换插槽：补齐 5 阶店铺、核心物件与 9 位人物情绪头像
  var ART_SLOTS = {
    basePath: 'res/art/',
    enabledKeys: [],
    slots: [
      'shop-tier-1', 'shop-tier-2', 'shop-tier-3', 'shop-tier-4', 'shop-tier-5',
      'pot-brass', 'bowl-ceramic',
      'ing-radish', 'ing-tripe', 'ing-lung', 'ing-tendon', 'ing-chili', 'ing-scallion',
      'portrait-boss', 'portrait-aming', 'portrait-granny', 'portrait-landlord',
      'portrait-capital', 'portrait-critic', 'portrait-inspector', 'portrait-butcher', 'portrait-blogger'
    ]
  };

  function getTierForTotal(totalRevenue) {
    var tiers = Ind.SHOP_TIERS || [];
    var current = tiers[0] || { id: 1, name: '巷口三轮牛杂车', minTotalRevenue: 0, priceMult: 1.0 };
    for (var idx = 0; idx < tiers.length; idx++) {
      if (totalRevenue >= tiers[idx].minTotalRevenue) {
        current = tiers[idx];
      }
    }
    return current;
  }

  function getNextTier(tierId) {
    var tiers = Ind.SHOP_TIERS || [];
    for (var idx = 0; idx < tiers.length; idx++) {
      if (tiers[idx].id === tierId + 1) return tiers[idx];
    }
    return null;
  }

  function getUpgradeCost(upgradeId, level) {
    var ups = Ind.UPGRADES || [];
    for (var idx = 0; idx < ups.length; idx++) {
      if (ups[idx].id === upgradeId) {
        var u = ups[idx];
        return Math.round(u.baseCost * Math.pow(u.costGrowth, level));
      }
    }
    return 9999;
  }

  function getDayConfig(dayNum) {
    var days = Ind.DAYS || [];
    var idx = Math.max(0, Math.min(days.length - 1, (dayNum || 1) - 1));
    return days[idx];
  }

  function getProcurementCost(opt, dayNum) {
    if (!opt) return 0;
    return Math.round(opt.baseCost + Math.max(0, (dayNum || 1) - 1) * opt.costPerDay);
  }

  AIGCUtils.Config = {
    THEME: THEME,
    SHOP_TIERS: Ind.SHOP_TIERS || [],
    PROCUREMENT_OPTIONS: Ind.PROCUREMENT_OPTIONS || [],
    BROTH_ACTIONS: Ind.BROTH_ACTIONS || [],
    INGREDIENTS: Ind.INGREDIENTS || [],
    INGREDIENT_MAP: Ind.INGREDIENT_MAP || {},
    UPGRADES: Ind.UPGRADES || [],
    CUSTOMERS: Ind.CUSTOMERS || [],
    DAYS: Ind.DAYS || [],
    ART_SLOTS: ART_SLOTS,
    getTierForTotal: getTierForTotal,
    getNextTier: getNextTier,
    getUpgradeCost: getUpgradeCost,
    getDayConfig: getDayConfig,
    getProcurementCost: getProcurementCost
  };
})();
