(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var PALETTE = {
    bgDeep: '#1A0D0A',
    bgWarm: '#2E1510',
    bgCard: '#381B14',
    lanternRed: '#D9381E',
    vermilion: '#FF5733',
    flameGold: '#FFB82E',
    flameBright: '#FFE382',
    creamCard: '#FFF5E4',
    creamBorder: '#E5C68D',
    marketGreen: '#2EB872',
    marketGreenDark: '#1C7C4B',
    wokMetal: '#2B2E36',
    wokHighlight: '#596070',
    inkDark: '#2A150E',
    textWarm: '#FFF2D6',
    textMuted: '#D6B692',
    repBlue: '#4DA6FF',
    energyCyan: '#38D9A9',
    dangerRed: '#FF5A5F'
  };

  var INGREDIENTS = [
    {
      id: 'chicken',
      name: '散养土鸡',
      dishName: '歌乐山辣子土鸡',
      artKey: 'dish_chicken',
      recipeId: 'spicy_chicken',
      baseCost: 26,
      sellPrice: 125,
      color: '#F39C2D',
      accent: '#D9381E',
      tag: '高利招牌'
    },
    {
      id: 'shrimp',
      name: '活蹦河虾',
      dishName: '油焖大河虾',
      artKey: 'dish_shrimp',
      recipeId: 'braised_shrimp',
      baseCost: 34,
      sellPrice: 170,
      color: '#FF7033',
      accent: '#FFD066',
      tag: '镇店硬菜'
    },
    {
      id: 'pork',
      name: '精品五花肉',
      dishName: '秘制东坡红烧肉',
      artKey: 'dish_pork',
      recipeId: 'dongpo_pork',
      baseCost: 20,
      sellPrice: 102,
      color: '#C9442A',
      accent: '#FFBA52',
      tag: '爆款翻台'
    }
  ];

  var FALLBACK_DISH = {
    id: 'homefry',
    name: '家常现炒',
    dishName: '黄金蛋炒饭',
    artKey: 'dish_pork',
    recipeId: 'egg_rice',
    sellPrice: 54,
    color: '#4DC47D',
    accent: '#FFE07D'
  };

  // 5阶店铺肉眼可见跃升
  var TIERS = [
    {
      tier: 1,
      name: '巷口四张塑料桌',
      shortName: '1阶·塑料桌小摊',
      unlockRevenue: 0,
      title: '巷口小掌柜',
      artKey: 'tier_1_stall',
      tables: 4,
      tipBonus: 1.0,
      accent: '#E85D3F'
    },
    {
      tier: 2,
      name: '街角红砖炒菜馆',
      shortName: '2阶·红砖炒菜馆',
      unlockRevenue: 2400,
      title: '红火炒菜王',
      artKey: 'tier_2_diner',
      tables: 6,
      tipBonus: 1.22,
      accent: '#F08C2E'
    },
    {
      tier: 3,
      name: '临街两层大排档',
      shortName: '3阶·两层大排档',
      unlockRevenue: 8500,
      title: '烟火排档王',
      artKey: 'tier_3_pavilion',
      tables: 10,
      tipBonus: 1.48,
      accent: '#F5B82E'
    },
    {
      tier: 4,
      name: '金匾满汉大酒楼',
      shortName: '4阶·满汉大酒楼',
      unlockRevenue: 20000,
      title: '满汉大掌柜',
      artKey: 'tier_4_palace',
      tables: 16,
      tipBonus: 1.82,
      accent: '#FFD95A'
    },
    {
      tier: 5,
      name: '传世御膳中华老字号',
      shortName: '5阶·御膳老字号',
      unlockRevenue: 40000,
      title: '满汉食神',
      artKey: 'tier_5_landmark',
      tables: 24,
      tipBonus: 2.25,
      accent: '#FFF0A0'
    }
  ];

  // 4项后厨升级与雇人成长线
  var UPGRADES = [
    {
      id: 'stove',
      name: '猛火大灶',
      desc: '黄金锅气区扩大，控火更稳更顺手',
      baseCost: 180,
      costMul: 1.62,
      maxLevel: 6,
      badge: '火候'
    },
    {
      id: 'chef',
      name: '雇佣帮厨',
      desc: '单价 +20%，每晚额外回复精力',
      baseCost: 240,
      costMul: 1.68,
      maxLevel: 6,
      badge: '人手'
    },
    {
      id: 'room',
      name: '翻新包厢',
      desc: '每盘额外包厢茶位费 +22，口碑加成',
      baseCost: 300,
      costMul: 1.72,
      maxLevel: 6,
      badge: '排面'
    },
    {
      id: 'cold',
      name: '鲜活冷链柜',
      desc: '隔夜鲜度损耗大幅减缓，进货更保鲜',
      baseCost: 210,
      costMul: 1.64,
      maxLevel: 6,
      badge: '保鲜'
    }
  ];

  var BANQUETS = [
    {
      id: 'wedding_20',
      title: '村里喜事 · 20桌婚宴大单',
      subtitle: '张家大喜包场点名要现炒硬菜！一单直接加速跃升新楼层',
      tables: 20,
      baseReward: 1650
    },
    {
      id: 'company_18',
      title: '镇企团建 · 18桌聚餐包场',
      subtitle: '老主顾带队庆功，全席招牌硬菜现结营业额',
      tables: 18,
      baseReward: 2250
    },
    {
      id: 'fullmoon_24',
      title: '十里八乡 · 24桌满月喜宴',
      subtitle: '街坊口碑爆棚，接下这单立刻跻身大酒楼行列',
      tables: 24,
      baseReward: 3400
    }
  ];

  // 25天酒楼之路
  var DAYS = [];
  var DAY_NAMES = [
    '巷口开张', '烟火初旺', '早市抢鲜', '微服考锅', '房租明厨考',
    '主厨风波', '料理包诱惑', '街口排队', '老饕回访', '婚宴生死战',
    '名声鹊起', '口碑风云', '红火夜市', '城报整版', '暴雨砸盘考',
    '镇楼秘方', '十里飘香', '现炒标杆', '灯火通明', '省台暗访考',
    '百年抉择', '金匾举荐', '吞并旺铺', '满堂彩头', '满汉收官夜'
  ];
  for (var d = 1; d <= 25; d += 1) {
    DAYS.push({
      day: d,
      label: DAY_NAMES[d - 1],
      targetRevenue: Math.round(420 * Math.pow(1.16, d - 1)),
      shiftDuration: d === 1 ? 18 : Math.min(24, 18 + Math.floor(d / 5)),
      marketDuration: 8,
      orderSpeed: 1 + (d - 1) * 0.035,
      isBossDay: d % 5 === 0
    });
  }

  var INCENTIVES = {
    banquet_order: {
      key: 'banquet_order',
      btnText: '▶ 承接20桌喜宴大单',
      title: '承接20桌喜宴翻身大单',
      desc: '立即备齐大桌招牌硬菜交付，收获巨额婚宴营业额与口碑！'
    },
    master_chef: {
      key: 'master_chef',
      btnText: '▶ 请特级大厨60秒',
      title: '聘请特级掌勺大厨顶班',
      desc: '60秒全自动100%黄金锅气暴击出菜，且零消耗老板精力！'
    },
    market_double: {
      key: 'market_double',
      btnText: '▶ 特价双倍进货',
      title: '菜场特价抄底双倍进货',
      desc: '立即将三类招牌鲜货库存翻倍，并将鲜度补满至100%！'
    },
    double_settlement: {
      key: 'double_settlement',
      btnText: '▶ 今日流水双倍结算',
      title: '今日流水双倍结算入账',
      desc: '将本日全部营业额流水完整双倍入账，加速迈向御膳老字号！'
    }
  };

  AIGCUtils.Config = {
    WORK_TITLE: '街角大饭馆：满汉老板梦',
    TOTAL_DAYS: 25,
    PALETTE: PALETTE,
    INGREDIENTS: INGREDIENTS,
    FALLBACK_DISH: FALLBACK_DISH,
    TIERS: TIERS,
    UPGRADES: UPGRADES,
    BANQUETS: BANQUETS,
    DAYS: DAYS,
    INCENTIVES: INCENTIVES,
    FIRST_30S_GUARD: 30,
    DECLINE_DELAY_SEC: 0.8,
    HIT_STOP_SEC: 0.04,
    SHORTCUT_DAILY_BONUS: 388
  };
})();
