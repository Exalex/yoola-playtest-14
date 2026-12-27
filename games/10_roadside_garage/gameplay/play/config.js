(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var ID = AIGCUtils.IndustryData || {};
  var SD = AIGCUtils.StoryData || {};
  var ED = AIGCUtils.EndingsData || {};

  var WEALTH_TITLES = [
    { minRev: 0,     title: '街头补胎新星' },
    { minRev: 260,   title: '社区精洗能手' },
    { minRev: 1200,  title: '汽修界实力掌柜' },
    { minRev: 3800,  title: '名车定制匠心王' },
    { minRev: 8500,  title: '霓虹超跑殿堂传奇' }
  ];

  function getWealthTitle(totalRevenue) {
    var picked = WEALTH_TITLES[0].title;
    for (var i = 0; i < WEALTH_TITLES.length; i++) {
      if (totalRevenue >= WEALTH_TITLES[i].minRev) picked = WEALTH_TITLES[i].title;
    }
    return picked;
  }

  function calcBeatPercent(totalRevenue, rep, arcsDone) {
    if (ED.calcBeatPercent) return ED.calcBeatPercent(totalRevenue, rep, arcsDone);
    if (totalRevenue <= 20) return '61.2%';
    var pct = 62 + Math.min(37.6, Math.log(1 + totalRevenue / 25) * 7.8);
    return pct.toFixed(1) + '%';
  }

  AIGCUtils.C = {
    THEME: ID.THEME,
    SHOP_TIERS: ID.SHOP_TIERS || [],
    VEHICLES: ID.VEHICLES || [],
    DAYS: ID.DAYS || [],
    UPGRADES: ID.UPGRADES || [],
    EXAMS: ID.EXAMS || {},
    INDUSTRY_EVENTS: ID.INDUSTRY_EVENTS || [],
    STEP_META: ID.STEP_META || {},
    SECRETS: ID.SECRETS || [],
    ART_SLOTS: ID.ART_SLOTS || {},
    AVATARS: SD.AVATARS || {},
    STORY_NODES: SD.STORY_NODES || [],
    ENDINGS: ED.ENDINGS || [],
    getUpgradeCost: ID.getUpgradeCost,
    getVehicleById: ID.getVehicleById,
    getStoryNodeForDay: SD.getStoryNodeForDay,
    getAvatarCfg: SD.getAvatarCfg,
    evaluateEnding: ED.evaluateEnding,
    countCompletedArcs: ED.countCompletedArcs,
    buildArcRecap: ED.buildArcRecap,
    getWealthTitle: getWealthTitle,
    calcBeatPercent: calcBeatPercent
  };
})();
