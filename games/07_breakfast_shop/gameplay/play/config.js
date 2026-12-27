(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var DISHES = [
    {
      id: 'youtiao',
      name: '金黄油条',
      stationTitle: '金黄油锅',
      price: 20,
      cookTime: 2.35,
      goldenStart: 0.64,
      goldenEnd: 0.98,
      burnLimit: 1.38,
      maxStock: 2,
      actionHint: '下锅炸',
      readyHint: '金黄起锅!',
      color: '#F4A62A'
    },
    {
      id: 'baozi',
      name: '鲜汁肉包',
      stationTitle: '竹编蒸笼',
      price: 22,
      cookTime: 2.55,
      goldenStart: 0.72,
      goldenEnd: 1.0,
      burnLimit: 99,
      maxStock: 3,
      actionHint: '扇火蒸',
      readyHint: '掀笼出包!',
      color: '#FFF2DC'
    },
    {
      id: 'soymilk',
      name: '现磨豆浆',
      stationTitle: '石磨豆浆机',
      price: 16,
      cookTime: 1.45,
      goldenStart: 0.85,
      goldenEnd: 1.0,
      burnLimit: 99,
      maxStock: 3,
      actionHint: '拉龙头',
      readyHint: '热浆出杯!',
      color: '#FFF9E8'
    },
    {
      id: 'egg',
      name: '溏心双蛋',
      stationTitle: '铸铁煎板',
      price: 24,
      cookTime: 2.25,
      goldenStart: 0.66,
      goldenEnd: 0.98,
      burnLimit: 1.40,
      maxStock: 2,
      actionHint: '打双蛋',
      readyHint: '焦边起锅!',
      color: '#FF9F1C'
    }
  ];

  // 5 Visible Shop Tiers
  var SHOP_TIERS = [
    {
      tier: 1,
      name: '街角手推油条车',
      shortName: '1阶·推车',
      signText: '五点油条摊',
      unlockRevenue: 0,
      artKey: 'shop-tier-1',
      bonusMult: 1.0,
      badgeColor: '#C87D4B'
    },
    {
      tier: 2,
      name: '巷口红棚早餐摊',
      shortName: '2阶·红棚',
      signText: '烟火红棚早点',
      unlockRevenue: 320,
      artKey: 'shop-tier-2',
      bonusMult: 1.12,
      badgeColor: '#D64933'
    },
    {
      tier: 3,
      name: '烟火旺铺临街店',
      shortName: '3阶·旺铺',
      signText: '老街烟火旺铺',
      unlockRevenue: 1100,
      artKey: 'shop-tier-3',
      bonusMult: 1.25,
      badgeColor: '#E89B2D'
    },
    {
      tier: 4,
      name: '晨光老字号旗舰铺',
      shortName: '4阶·旗舰',
      signText: '晨光老字号旗舰',
      unlockRevenue: 2600,
      artKey: 'shop-tier-4',
      bonusMult: 1.40,
      badgeColor: '#F6C265'
    },
    {
      tier: 5,
      name: '全城烟火连锁总部',
      shortName: '5阶·总部',
      signText: '百年晨光·烟火总部',
      unlockRevenue: 5200,
      artKey: 'shop-tier-5',
      bonusMult: 1.58,
      badgeColor: '#FFD95A'
    }
  ];

  // 6 Equipment & Staff Upgrades (directly tied to automation & protecting owner energy/freshness!)
  var UPGRADES = [
    {
      id: 'steamer_auto',
      name: '自动双排蒸箱',
      desc: '自动恒温蒸肉包并减轻凌晨守灶精力消耗',
      costs: [110, 260, 480],
      maxLevel: 3,
      tag: '省力+自动'
    },
    {
      id: 'soymilk_pro',
      name: '恒温石磨豆浆机',
      desc: '极速现磨头道豆浆，每日开摊鲜度与单价双升',
      costs: [95, 230, 440],
      maxLevel: 3,
      tag: '鲜度+口碑'
    },
    {
      id: 'cashier_auntie',
      name: '收银手速大姨',
      desc: '帮收银装袋自动出餐，大幅降低早起透支风险',
      costs: [150, 340, 620],
      maxLevel: 3,
      tag: '护腰神技'
    },
    {
      id: 'fryer_gold',
      name: '双槽黄金油锅',
      desc: '精准控温防炸焦，黄金油条单价与脆度大涨',
      costs: [130, 300, 540],
      maxLevel: 3,
      tag: '高额营收'
    },
    {
      id: 'griddle_pro',
      name: '精铸双蛋铁板',
      desc: '焦边溏心双蛋极速出锅，连击暴走蓄能更快',
      costs: [120, 280, 500],
      maxLevel: 3,
      tag: '暴走提速'
    },
    {
      id: 'proofer_box',
      name: '智能醒面发酵箱',
      desc: '凌晨三点半自动恒温醒面，冬寒雨天照样鲜度拉满',
      costs: [140, 310, 560],
      maxLevel: 3,
      tag: '防损耗'
    }
  ];

  var CUSTOMERS = [
    {
      id: 'grandpa',
      name: '晨练大爷',
      hat: 'cap',
      shirt: '#D96B27',
      skin: '#DFAC82',
      hair: '#DCDCDC',
      patience: 15.5,
      tipBonus: 8,
      repWeight: 2,
      fav: ['youtiao', 'soymilk']
    },
    {
      id: 'office',
      name: '赶早白领',
      hat: 'glasses',
      shirt: '#325A8A',
      skin: '#F2C9A8',
      hair: '#241E1C',
      patience: 14.2,
      tipBonus: 12,
      repWeight: 1,
      fav: ['soymilk', 'egg', 'baozi']
    },
    {
      id: 'student',
      name: '高三学生',
      hat: 'ponytail',
      shirt: '#3E8E7E',
      skin: '#F8D4B8',
      hair: '#1D1A21',
      patience: 17.5,
      tipBonus: 7,
      repWeight: 2,
      fav: ['baozi', 'soymilk', 'egg']
    },
    {
      id: 'rider',
      name: '外卖骑手',
      hat: 'helmet',
      shirt: '#F4B41A',
      skin: '#E8B890',
      hair: '#2B201A',
      patience: 13.5,
      tipBonus: 15,
      repWeight: 1,
      fav: ['youtiao', 'baozi', 'egg']
    },
    {
      id: 'worker',
      name: '工地大哥',
      hat: 'hardhat',
      shirt: '#546A7B',
      skin: '#D69E70',
      hair: '#261C15',
      patience: 18.0,
      tipBonus: 18,
      repWeight: 1,
      fav: ['youtiao', 'baozi', 'egg', 'soymilk']
    }
  ];

  // 25-Day Early Market Legend schedule
  var DAY_TITLES = [
    '巷口首锅试营业', '初探早市客流', '凌晨五点热豆浆', '母爱艾草护腰带', '生死考·头期摊位费',
    'CBD试吃橄榄枝', '油锅控温见真章', '早高峰红温护航', '300份压账抉择', '生死考·寒潮冻雨',
    '老面酵头精进日', '连轴转腰伤预警', '新豆石磨飘满街', '食安谣言大反转', '生死考·同行砸盘',
    '面粉涨价压账关', '街坊口碑传全城', '父母体检暖心愿', '明厨亮灶立招牌', '生死考·渠道决胜',
    '高考放榜赠锦旗', '双排蒸箱全开火', '灯火可亲新房梦', '终局前夜备头锅', '终局大考·晨光争霸'
  ];

  var DAYS = [];
  for (var i = 0; i < 25; i++) {
    var d = i + 1;
    var isBoss = (d % 5 === 0);
    DAYS.push({
      day: d,
      title: DAY_TITLES[i] || ('第' + d + '天早市'),
      isBoss: isBoss,
      duration: d === 1 ? 26 : (isBoss ? 30 : Math.min(28, 24 + Math.floor(d / 6))),
      targetRevenue: Math.round(110 + d * 26 + (isBoss ? 50 : 0)),
      spawnInterval: Math.max(1.75, 3.6 - d * 0.08),
      rushSpawnInterval: Math.max(1.05, 2.05 - d * 0.045),
      maxItems: d <= 2 ? 2 : (d <= 8 ? 3 : 4),
      patienceScale: Math.max(0.76, 1.04 - d * 0.01),
      groupReward: Math.round(190 + d * 22)
    });
  }

  function getTitleForRevenue(rev) {
    if (rev >= 5200) return { title: '全城烟火连锁掌门', badge: '5阶传奇' };
    if (rev >= 2600) return { title: '晨光老字号大老板', badge: '4阶旗舰' };
    if (rev >= 1100) return { title: '老街旺铺金牌摊主', badge: '3阶旺铺' };
    if (rev >= 320) return { title: '巷口红棚人气老板', badge: '2阶红棚' };
    return { title: '五点出摊热血新手', badge: '1阶推车' };
  }

  AIGCUtils.Config = {
    DISHES: DISHES,
    SHOP_TIERS: SHOP_TIERS,
    UPGRADES: UPGRADES,
    CUSTOMERS: CUSTOMERS,
    DAYS: DAYS,
    getTitleForRevenue: getTitleForRevenue
  };
})();
