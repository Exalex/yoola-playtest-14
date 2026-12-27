(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var CONFIG = {
    TITLE: '废品站老板：收荒起大楼',
    TOTAL_DAYS: 25,
    START_FUNDS: 1200,
    START_REPUTATION: 55,
    START_ENERGY: 100,
    START_FRESHNESS: 100,
    START_CONSCIENCE: 55,
    START_FRAUD_SENSE: 25,
    SKIP_BTN_DELAY_MS: 800,
    PROTECT_SECONDS: 30,

    PALETTE: {
      bgTop: '#162030',
      bgMid: '#1C283B',
      bgBot: '#121925',
      panel: '#223044',
      panelDark: '#192434',
      panelBorder: '#3C5373',
      copper: '#E88A3E',
      copperBright: '#F7B35E',
      gold: '#FFD15C',
      goldDeep: '#C98A20',
      jade: '#34C7A2',
      jadeDeep: '#1E896F',
      kraft: '#C99658',
      up: '#FF6B4A',
      down: '#38D39F',
      text: '#F7F3EA',
      muted: '#9FB1C8',
      darkText: '#1D160B'
    },

    // 外部素材热替换注册表：放入 res/art/<key>.png 后在此填写相对路径即可零改动优先渲染
    ART_SLOTS: {
      'tier-1': '',
      'tier-2': '',
      'tier-3': '',
      'tier-4': '',
      'tier-5': '',
      'item-copper': '',
      'item-brass': '',
      'item-aluminum': '',
      'item-cardboard': '',
      'item-appliance': '',
      'item-cabinet': '',
      'treasure-motor': '',
      'treasure-copper-coil': '',
      'treasure-caliper': '',
      'treasure-console': '',
      'treasure-sewing': '',
      'treasure-clock': '',
      'treasure-alloy': '',
      'treasure-bronze': '',
      'treasure-camphor': '',
      'treasure-rosewood': '',
      'portrait-master': '',
      'portrait-rival': '',
      'portrait-granny': '',
      'portrait-neighbor': '',
      'portrait-official': '',
      'portrait-worker': '',
      'portrait-boss': ''
    },

    // 5 阶店铺肉眼可见跃升
    TIERS: [
      {
        level: 1,
        slotKey: 'tier-1',
        name: '巷口脚踏三轮收荒摊',
        shortName: '三轮收荒摊',
        threshold: 0,
        capacity: 28,
        sellBonus: 1.00,
        rareBoost: 0.00,
        fraudBonus: 0,
        desc: '蓝布棚配旧三轮起家，专收街坊紫铜与纸板'
      },
      {
        level: 2,
        slotKey: 'tier-2',
        name: '街坊铁皮废品收购站',
        shortName: '铁皮收购站',
        threshold: 4500,
        capacity: 55,
        sellBonus: 1.06,
        rareBoost: 0.05,
        fraudBonus: 8,
        desc: '铁皮顶棚配电子地磅，卖价+6%，防骗+8%'
      },
      {
        level: 3,
        slotKey: 'tier-3',
        name: '城区废金属拆解大院',
        shortName: '金属拆解大院',
        threshold: 13500,
        capacity: 90,
        sellBonus: 1.12,
        rareBoost: 0.11,
        fraudBonus: 16,
        desc: '剥线机与空调拆解台齐备，卖价+12%，防骗+16%'
      },
      {
        level: 4,
        slotKey: 'tier-4',
        name: '兴旺再生资源分拣中心',
        shortName: '再生分拣中心',
        threshold: 30000,
        capacity: 135,
        sellBonus: 1.18,
        rareBoost: 0.17,
        fraudBonus: 24,
        desc: '钢结构厂房+龙门行车，卖价+18%且高爆老物件'
      },
      {
        level: 5,
        slotKey: 'tier-5',
        name: '宏图循环产业大厦',
        shortName: '循环产业大厦',
        threshold: 60000,
        capacity: 200,
        sellBonus: 1.26,
        rareBoost: 0.25,
        fraudBonus: 35,
        desc: '收荒起大楼巅峰！全品类溢价+26%，防骗+35%'
      }
    ]
  };

  // 将模块化行业数据挂载到 ScrapConfig 兼容接口，便于统一读取
  Object.defineProperty(CONFIG, 'COMMODITIES', {
    get: function () { return (AIGCUtils.ScrapIndustryData && AIGCUtils.ScrapIndustryData.COMMODITIES) || []; }
  });
  Object.defineProperty(CONFIG, 'TREASURES', {
    get: function () { return (AIGCUtils.ScrapIndustryData && AIGCUtils.ScrapIndustryData.TREASURES) || []; }
  });
  Object.defineProperty(CONFIG, 'PILE_TEMPLATES', {
    get: function () { return (AIGCUtils.ScrapIndustryData && AIGCUtils.ScrapIndustryData.PILE_TEMPLATES) || []; }
  });
  Object.defineProperty(CONFIG, 'MARKET_NEWS', {
    get: function () { return (AIGCUtils.ScrapIndustryData && AIGCUtils.ScrapIndustryData.MARKET_NEWS) || []; }
  });

  AIGCUtils.ScrapConfig = CONFIG;
})();
