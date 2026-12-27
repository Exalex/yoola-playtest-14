(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var STORAGE_KEY = 'village_shop_90s_save_v2';
  var _memFallback = null;

  function cloneDefaults() {
    return {
      bestRevenue: 0,
      bestDayIncome: 0,
      highestTier: 1,
      unlockedDay: 1,
      muted: false,
      shortcutGiftDay: '',
      runCount: 0,
      unlockedEndings: {},
      unlockedRecipes: {},
      itemStats: {},
      savedRun: null
    };
  }

  function normalize(raw) {
    var d = cloneDefaults();
    if (!raw || typeof raw !== 'object') return d;
    if (typeof raw.bestRevenue === 'number' && raw.bestRevenue >= 0) d.bestRevenue = Math.floor(raw.bestRevenue);
    if (typeof raw.bestDayIncome === 'number' && raw.bestDayIncome >= 0) d.bestDayIncome = Math.floor(raw.bestDayIncome);
    if (typeof raw.highestTier === 'number' && raw.highestTier >= 1 && raw.highestTier <= 5) d.highestTier = Math.floor(raw.highestTier);
    if (typeof raw.unlockedDay === 'number' && raw.unlockedDay >= 1 && raw.unlockedDay <= 25) d.unlockedDay = Math.floor(raw.unlockedDay);
    d.muted = !!raw.muted;
    if (typeof raw.shortcutGiftDay === 'string') d.shortcutGiftDay = raw.shortcutGiftDay;
    if (typeof raw.runCount === 'number' && raw.runCount >= 0) d.runCount = Math.floor(raw.runCount);
    if (raw.unlockedEndings && typeof raw.unlockedEndings === 'object') d.unlockedEndings = raw.unlockedEndings;
    if (raw.unlockedRecipes && typeof raw.unlockedRecipes === 'object') d.unlockedRecipes = raw.unlockedRecipes;
    if (raw.itemStats && typeof raw.itemStats === 'object') d.itemStats = raw.itemStats;
    if (raw.savedRun && typeof raw.savedRun === 'object' && typeof raw.savedRun.day === 'number') {
      d.savedRun = raw.savedRun;
    }
    return d;
  }

  function load() {
    var raw = null;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.getSync) {
        raw = KwaiStorage.getSync(STORAGE_KEY, null);
      }
    } catch (e) {
      raw = null;
    }
    if (!raw && _memFallback) raw = _memFallback;
    return normalize(raw);
  }

  function save(data) {
    var clean = normalize(data);
    _memFallback = clean;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.setSync) {
        KwaiStorage.setSync(STORAGE_KEY, clean);
      }
    } catch (e) {}
    return clean;
  }

  AIGCUtils.Storage = {
    load: load,
    save: save
  };
})();
