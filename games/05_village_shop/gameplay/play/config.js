(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var IND = AIGCUtils.IndustryData;
  var STO = AIGCUtils.StoryData;
  var END = AIGCUtils.EndingsData;

  AIGCUtils.Config = {
    THEME: IND.THEME,
    ART_SLOTS: IND.ART_SLOTS,
    ITEMS: IND.ITEMS,
    TIERS: IND.TIERS,
    DAYS: IND.DAYS,
    BOSS_EXAMS: IND.BOSS_EXAMS,
    CREDIT_CUSTOMERS: IND.CREDIT_CUSTOMERS,
    EVENTS: IND.INDUSTRY_EVENTS,
    RECIPES_CODEX: IND.RECIPES_CODEX,
    STORY_ARCS: STO.STORY_ARCS,
    ENDINGS: END.ENDINGS,
    TOTAL_DAYS: IND.TOTAL_DAYS,
    INITIAL_CASH: 240,
    INITIAL_FRESHNESS: 96,
    INITIAL_REPUTATION: 55,
    INITIAL_ENERGY: 100,
    INITIAL_CONSCIENCE: 55,
    BASE_CAPACITY: 24,
    SHELF_UPGRADE_STEP: 12,
    SHELF_UPGRADE_COSTS: [180, 360, 620, 980, 1450, 2100],
    getItemById: IND.getItemById,
    getTierForRevenue: IND.getTierForRevenue,
    getNextTier: IND.getNextTier,
    getStoryActForDay: STO.getStoryActForDay,
    evaluateEnding: END.evaluateEnding,
    buildArcRecap: END.buildArcRecap,
    countCompletedArcs: END.countCompletedArcs
  };
})();
