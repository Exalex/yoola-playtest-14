(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var THEME = {
    title: '农村大集：百摊首富路',
    palette: {
      crimsonPrimary: '#C82829',
      crimsonDeep: '#6F1114',
      nightInkRed: '#23090A',
      goldPrimary: '#F4B942',
      goldBright: '#FFE38A',
      creamPaper: '#FAF3E3',
      creamWarm: '#F2E2C4',
      woodBrown: '#4A2511',
      woodLight: '#7C4523',
      pineGreen: '#2E7D52',
      jadeMint: '#43B577',
      textDark: '#33160A',
      textMuted: '#7A5238',
      dangerRed: '#D93829',
      amberGlow: '#FF9F2E',
      iceBlue: '#3A7CA5',
      plumAccent: '#8E24AA'
    }
  };

  var RULES = {
    totalDays: 25,
    startSilver: 850,
    startReputation: 50,
    startStamina: 100,
    startConscience: 60,
    dailyStaminaRecover: 22,
    hospitalCost: 240,
    hospitalStaminaRecover: 58,
    shortcutDailyGift: 320,
    highlightThreshold: 780,
    banquetClearMult: 1.85,
    influencerTrafficMult: 3.0,
    influencerPriceMult: 1.35,
    modalSecondaryDelayMs: 800,
    noAutoPopupSec: 30,
    soupRestCost: 90,
    soupStaminaGain: 32
  };

  var industry = AIGCUtils.IndustryData || {};

  AIGCUtils.Config = {
    THEME: THEME,
    GOODS: industry.GOODS || [],
    SPOTS: industry.SPOTS || [],
    TIERS: industry.TIERS || [],
    UPGRADES: industry.UPGRADES || [],
    RUMORS: industry.RUMORS || [],
    BOSS_EXAMS: industry.BOSS_EXAMS || {},
    EVENTS: industry.INDUSTRY_EVENTS || [],
    RULES: RULES,
    getDayMeta: industry.getDayMeta || function (d) { return { day: d, lunar: '腊月', tag: '赶大集', trafficMult: 1, priceBoost: 1 }; }
  };
})();
