/* Night Market Core Constants & Reward Placements (Bridges Modular Data Files) */
(function () {
  var NM = window.NM = window.NM || {};
  var D = NM.DATA || {};

  NM.CONFIG = {
    TOTAL_NIGHTS: 25,
    START_SILVER: 180,
    NIGHT_DURATION_SEC: 9.5,
    GOAL_REVENUE: 75000,
    POPUP_PROTECT_SEC: 30,
    SKIP_DELAY_MS: 800,
    HITSTOP_MS: 40,
    SHORTCUT_DAILY_GIFT: 150,
    REST_SOUP_COST: 50,
    REST_SOUP_GAIN: 30,
    HOSPITAL_FEE: 260,

    TIERS: D.TIERS || [],
    GOODS: D.GOODS || [],
    SPOTS: D.SPOTS || [],
    TRENDS: D.TRENDS || [],
    INDUSTRY_EVENTS: D.INDUSTRY_EVENTS || [],
    STORY_NODES: D.STORY_NODES || [],
    BOSS_EXAMS: D.BOSS_EXAMS || {},
    CODEX: D.CODEX || [],
    ENDINGS: D.ENDINGS || [],

    REWARDS: {
      forecast_peek: {
        id: 'forecast_peek',
        title: '明日热搜风向标',
        btnText: '▶ 明日爆品',
        rewardDesc: '提前偷看明晚精准天气与300%爆品风口'
      },
      vip_buyout: {
        id: 'vip_buyout',
        title: '团建大客户包场清仓',
        btnText: '▶ 团建全包',
        rewardDesc: '按1.25倍溢价一键清仓全部库存回血防压货'
      },
      kol_traffic: {
        id: 'kol_traffic',
        title: '探店达人现场直播',
        btnText: '▶ 达人直播×3',
        rewardDesc: '今晚直播引流客流×3且全额免除摊位费'
      },
      double_profit: {
        id: 'double_profit',
        title: '收摊利润双倍领',
        btnText: '▶ 收摊利润双倍领',
        rewardDesc: '本晚净营业额额外再领一份双倍落袋'
      }
    }
  };
})();
