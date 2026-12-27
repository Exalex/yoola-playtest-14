(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var SAVE_KEY = 'roadside_garage_v2_save';
  var _memFallback = null;

  function defaultMeta() {
    return {
      bestRevenue: 0,
      bestDailyRevenue: 0,
      highestTier: 1,
      totalRunsCompleted: 0,
      unlockedCars: {},
      unlockedEndings: {},
      unlockedSecrets: {},
      muted: false,
      shortcutGiftDate: ''
    };
  }

  function defaultData() {
    return {
      money: 0,
      totalRevenue: 0,
      stock: 86,
      reputation: 56,
      energy: 100,
      integrity: 56,
      shopTier: 1,
      day: 1,
      carsFixed: 0,
      hospitalVisits: 0,
      perfectPumps: 0,
      mudClearedCars: 0,
      maxCombo: 0,
      runEnded: false,
      storyFlags: {},
      triggeredStoryNodes: {},
      triggeredEvents: {},
      completedExams: {},
      upgrades: {
        watergun: 0,
        gantry: 0,
        lift: 0,
        apprentice: 0
      },
      meta: defaultMeta()
    };
  }

  function cloneMap(obj) {
    var out = {};
    if (!obj || typeof obj !== 'object') return out;
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      out[keys[i]] = obj[keys[i]];
    }
    return out;
  }

  function clamp(v, lo, hi, fallback) {
    if (typeof v !== 'number' || !isFinite(v)) return fallback;
    return Math.max(lo, Math.min(hi, v));
  }

  function mergeSave(raw) {
    var base = defaultData();
    if (!raw || typeof raw !== 'object') return base;
    base.money = clamp(raw.money, 0, 9999999, 0);
    base.totalRevenue = clamp(raw.totalRevenue, 0, 9999999, 0);
    base.stock = clamp(raw.stock, 0, 100, 86);
    base.reputation = clamp(raw.reputation, 0, 100, 56);
    base.energy = clamp(raw.energy, 0, 100, 100);
    base.integrity = clamp(raw.integrity, 0, 100, 56);
    base.shopTier = Math.max(1, Math.min(5, parseInt(raw.shopTier, 10) || 1));
    base.day = Math.max(1, Math.min(25, parseInt(raw.day, 10) || 1));
    base.carsFixed = Math.max(0, parseInt(raw.carsFixed, 10) || 0);
    base.hospitalVisits = Math.max(0, parseInt(raw.hospitalVisits, 10) || 0);
    base.perfectPumps = Math.max(0, parseInt(raw.perfectPumps, 10) || 0);
    base.mudClearedCars = Math.max(0, parseInt(raw.mudClearedCars, 10) || 0);
    base.maxCombo = Math.max(0, parseInt(raw.maxCombo, 10) || 0);
    base.runEnded = Boolean(raw.runEnded);
    base.storyFlags = cloneMap(raw.storyFlags);
    base.triggeredStoryNodes = cloneMap(raw.triggeredStoryNodes);
    base.triggeredEvents = cloneMap(raw.triggeredEvents);
    base.completedExams = cloneMap(raw.completedExams);

    if (raw.upgrades && typeof raw.upgrades === 'object') {
      base.upgrades.watergun = Math.max(0, Math.min(8, parseInt(raw.upgrades.watergun, 10) || 0));
      base.upgrades.gantry = Math.max(0, Math.min(8, parseInt(raw.upgrades.gantry, 10) || 0));
      base.upgrades.lift = Math.max(0, Math.min(8, parseInt(raw.upgrades.lift, 10) || 0));
      base.upgrades.apprentice = Math.max(0, Math.min(8, parseInt(raw.upgrades.apprentice, 10) || 0));
    }

    var rm = (raw.meta && typeof raw.meta === 'object') ? raw.meta : {};
    base.meta.bestRevenue = Math.max(base.totalRevenue, clamp(rm.bestRevenue, 0, 9999999, 0));
    base.meta.bestDailyRevenue = clamp(rm.bestDailyRevenue, 0, 9999999, 0);
    base.meta.highestTier = Math.max(base.shopTier, Math.min(5, parseInt(rm.highestTier, 10) || 1));
    base.meta.totalRunsCompleted = Math.max(0, parseInt(rm.totalRunsCompleted, 10) || 0);
    base.meta.unlockedCars = cloneMap(rm.unlockedCars);
    base.meta.unlockedEndings = cloneMap(rm.unlockedEndings);
    base.meta.unlockedSecrets = cloneMap(rm.unlockedSecrets);
    base.meta.muted = Boolean(rm.muted);
    base.meta.shortcutGiftDate = typeof rm.shortcutGiftDate === 'string' ? rm.shortcutGiftDate : '';
    return base;
  }

  function load() {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.getSync) {
        var val = KwaiStorage.getSync(SAVE_KEY);
        if (val && typeof val === 'string') {
          try { val = JSON.parse(val); } catch (e) {}
        }
        if (val && typeof val === 'object') {
          _memFallback = mergeSave(val);
          return _memFallback;
        }
      }
    } catch (e) {}
    return mergeSave(_memFallback);
  }

  function save(data) {
    var merged = mergeSave(data);
    _memFallback = merged;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.setSync) {
        KwaiStorage.setSync(SAVE_KEY, merged);
      }
    } catch (e) {}
    return merged;
  }

  function resetRunPreserveMeta(currentMeta) {
    var fresh = defaultData();
    if (currentMeta && typeof currentMeta === 'object') {
      fresh.meta = mergeSave({ meta: currentMeta }).meta;
    }
    return save(fresh);
  }

  AIGCUtils.Storage = {
    load: load,
    save: save,
    resetRunPreserveMeta: resetRunPreserveMeta,
    defaultData: defaultData,
    defaultMeta: defaultMeta
  };
})();
