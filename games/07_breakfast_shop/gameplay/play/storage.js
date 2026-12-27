(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var STORAGE_KEY = 'yhzcp_v2_save_data';
  var _memFallback = null;

  function defaultMeta() {
    return {
      unlockedEndings: [],
      unlockedRecipes: [],
      bestRunRevenue: 0,
      runsCompleted: 0,
      bestCombo: 0,
      muted: false,
      shortcutGiftDate: ''
    };
  }

  function defaultData() {
    return {
      day: 1,
      bankRevenue: 120,
      lifetimeRevenue: 0,
      bestDayRevenue: 0,
      shopTier: 1,
      totalServed: 0,
      freshness: 86,
      reputation: 60,
      energy: 92,
      conscience: 65,
      hospitalCount: 0,
      bossPassedCount: 0,
      storyFlags: {},
      usedEventIds: [],
      arcHistory: [],
      upgrades: {
        steamer_auto: 0,
        soymilk_pro: 0,
        cashier_auntie: 0,
        fryer_gold: 0,
        griddle_pro: 0,
        proofer_box: 0
      },
      meta: defaultMeta()
    };
  }

  function clampInt(v, min, max, fallback) {
    if (typeof v !== 'number' || isNaN(v)) return fallback;
    var n = Math.floor(v);
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function uniqueStrArray(arr) {
    if (!Array.isArray(arr)) return [];
    var seen = {};
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var item = String(arr[i] || '');
      if (item && !seen[item]) {
        seen[item] = true;
        out.push(item);
      }
    }
    return out;
  }

  function mergeSave(raw) {
    var base = defaultData();
    if (!raw || typeof raw !== 'object') return base;

    base.day = clampInt(raw.day, 1, 25, 1);
    base.bankRevenue = clampInt(raw.bankRevenue, -5000, 9999999, 120);
    base.lifetimeRevenue = clampInt(raw.lifetimeRevenue, 0, 9999999, 0);
    base.bestDayRevenue = clampInt(raw.bestDayRevenue, 0, 9999999, 0);
    base.shopTier = clampInt(raw.shopTier, 1, 5, 1);
    base.totalServed = clampInt(raw.totalServed, 0, 999999, 0);
    base.freshness = clampInt(raw.freshness, 0, 100, 86);
    base.reputation = clampInt(raw.reputation, 0, 100, 60);
    base.energy = clampInt(raw.energy, 0, 100, 92);
    base.conscience = clampInt(raw.conscience, 0, 100, 65);
    base.hospitalCount = clampInt(raw.hospitalCount, 0, 99, 0);
    base.bossPassedCount = clampInt(raw.bossPassedCount, 0, 5, 0);

    if (raw.storyFlags && typeof raw.storyFlags === 'object') {
      var fk = Object.keys(raw.storyFlags);
      for (var fi = 0; fi < fk.length; fi++) {
        base.storyFlags[fk[fi]] = raw.storyFlags[fk[fi]];
      }
    }
    base.usedEventIds = uniqueStrArray(raw.usedEventIds);
    if (Array.isArray(raw.arcHistory)) {
      base.arcHistory = raw.arcHistory.slice(0, 30);
    }

    if (raw.upgrades && typeof raw.upgrades === 'object') {
      var keys = Object.keys(base.upgrades);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        base.upgrades[k] = clampInt(raw.upgrades[k], 0, 3, 0);
      }
    }

    if (raw.meta && typeof raw.meta === 'object') {
      base.meta.unlockedEndings = uniqueStrArray(raw.meta.unlockedEndings);
      base.meta.unlockedRecipes = uniqueStrArray(raw.meta.unlockedRecipes);
      base.meta.bestRunRevenue = clampInt(raw.meta.bestRunRevenue, 0, 9999999, 0);
      base.meta.runsCompleted = clampInt(raw.meta.runsCompleted, 0, 9999, 0);
      base.meta.bestCombo = clampInt(raw.meta.bestCombo, 0, 9999, 0);
      base.meta.muted = Boolean(raw.meta.muted);
      if (typeof raw.meta.shortcutGiftDate === 'string') {
        base.meta.shortcutGiftDate = raw.meta.shortcutGiftDate;
      }
    } else if (typeof raw.muted === 'boolean') {
      base.meta.muted = raw.muted;
    }

    return base;
  }

  function load() {
    var raw = null;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.getSync) {
        raw = KwaiStorage.getSync(STORAGE_KEY);
      }
    } catch (e) {
      raw = _memFallback;
    }
    if (!raw && _memFallback) raw = _memFallback;
    var parsed = mergeSave(raw);
    _memFallback = parsed;
    return parsed;
  }

  function save(data) {
    var clean = mergeSave(data);
    _memFallback = clean;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.setSync) {
        KwaiStorage.setSync(STORAGE_KEY, clean);
      }
    } catch (e) {
      // Ignore storage quota or sandbox restrictions safely
    }
    return clean;
  }

  function resetRunKeepMeta(currentSave) {
    var fresh = defaultData();
    if (currentSave && currentSave.meta) {
      fresh.meta = mergeSave({ meta: currentSave.meta }).meta;
    }
    return save(fresh);
  }

  AIGCUtils.Storage = {
    load: load,
    save: save,
    defaultData: defaultData,
    resetRunKeepMeta: resetRunKeepMeta
  };
})();
