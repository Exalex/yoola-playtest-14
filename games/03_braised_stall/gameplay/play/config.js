(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var IND = AIGCUtils.IndustryData || {};

  var C = {
    TITLE: '秘制卤菜摊：越卤越值钱',
    MAX_DAYS: 25,
    DAY_DURATION_SEC: 28,
    NO_POPUP_GRACE_SEC: 30,
    MODAL_CANCEL_DELAY_SEC: 0.8,
    BOTTLENECK_AROMA_CAP: 4.2,
    MAX_AROMA_MULT: 6.0,
    START_FUNDS: 320,
    START_BROTH_HEALTH: 92,
    START_REPUTATION: 52,
    START_STAMINA: 100,
    START_CONSCIENCE: 65,

    PALETTE: {
      bgTop: '#24110B',
      bgMid: '#3D1C11',
      bgBottom: '#1A0D08',
      brothDeep: '#7A270D',
      brothMid: '#BA4A16',
      brothGlow: '#F09B2E',
      goldBright: '#FFD25A',
      goldMid: '#E59D2E',
      goldDark: '#9A5B1A',
      crimson: '#CC3520',
      crimsonLight: '#EE5A3A',
      parchment: '#FFF4DE',
      parchmentWarm: '#F3DFB8',
      inkDark: '#331A0F',
      inkMuted: '#7A523B',
      profitGreen: '#279B5E',
      surgeRed: '#E0442B',
      spiceTeal: '#258F86',
      staminaBlue: '#3F92D2',
      cardBg: '#2D170E',
      cardBgLight: '#3B1F13',
      cardBorder: '#7B4423',
      textLight: '#FFF6E5',
      textSub: '#DFC3A0'
    },

    TIERS: IND.TIERS || [],
    DISHES: IND.DISHES || [],
    SPICES: IND.SPICES || [],
    LOCATIONS: IND.LOCATIONS || [],
    MARKET_CYCLES: IND.MARKET_CYCLES || [],
    BROTH_CARE: IND.BROTH_CARE || {},

    MARKET_STATES: [
      { key: 'crash', label: '暴跌抄底', factor: 0.62, sellFactor: 0.92, color: '#279B5E', arrow: '↓↓' },
      { key: 'low', label: '偏低划算', factor: 0.82, sellFactor: 0.98, color: '#39B573', arrow: '↓' },
      { key: 'normal', label: '行情平稳', factor: 1.00, sellFactor: 1.04, color: '#C9A26E', arrow: '—' },
      { key: 'high', label: '紧俏看涨', factor: 1.24, sellFactor: 1.20, color: '#E8832A', arrow: '↑' },
      { key: 'surge', label: '暴涨抢手', factor: 1.52, sellFactor: 1.40, color: '#E0442B', arrow: '↑↑' }
    ],

    REWARD_PLACEMENTS: {
      BROTH_BURST: {
        id: 'broth_burst',
        btnText: '▶ 祖传老汤爆香',
        title: '祖传老汤瞬时爆香',
        desc: '今日老汤香度翻倍，焦糖醇香飘满三条街，立刻吸引全街食客排长队！'
      },
      MARKET_INTEL: {
        id: 'market_intel',
        btnText: '▶ 明日肉价内幕',
        title: '明日肉价行情内幕',
        desc: '提前透视明天猪/鸭/牛肉周期与暴涨暴跌菜品，今日抄底囤货明日大丰收！'
      },
      BEEF_SECRET: {
        id: 'beef_secret',
        btnText: '▶ 解锁卤牛肉秘方',
        title: '免费解锁顶级卤牛肉秘方',
        desc: '永久解锁古法冷浸酱牛肉工艺：秘制卤牛肉售价永久 +45%，另赠 3 份现货入锅！'
      },
      VIP_DOUBLE: {
        id: 'vip_double',
        btnText: '▶ 团购大单双倍结账',
        title: '豪客团购大单双倍结账',
        desc: '大客户宴席临时加码下单，立即将本笔团购营业额翻倍收入钱箱！'
      }
    },

    CUSTOMER_NAMES: [
      '隔壁王婶', '夜市小哥', '加班阿杰', '老饕陈叔', '追剧小美',
      '代驾阿强', '胡同大爷', '探店阿林', '团购李总', '巷口阿姨',
      '健身大壮', '返乡游子'
    ]
  };

  AIGCUtils.C = C;
})();
