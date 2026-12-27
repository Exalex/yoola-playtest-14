(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var STORAGE_KEY = 'corner_restaurant_save_v2';

  var _memFallback = null;

  function defaultRun() {
    return {
      wallet: 220,
      totalRevenue: 0,
      bestDayRevenue: 0,
      currentDay: 1,
      maxTier: 1,
      dishesServedTotal: 0,
      reputation: 52,
      freshness: 92,
      energy: 95,
      integrity: 65,
      hospitalCount: 0,
      stock: { chicken: 2, shrimp: 2, pork: 2 },
      upgrades: { stove: 0, chef: 0, room: 0, cold: 0 },
      storyFlags: {},
      usedEventIds: [],
      muted: false,
      shortcutClaimDate: '',
      totalPlaySec: 0,
      // 跨局持久化图鉴与成就
      meta: {
        unlockedRecipes: ['egg_rice', 'spicy_chicken', 'braised_shrimp', 'dongpo_pork'],
        unlockedEndings: [],
        unlockedAchievements: [],
        runsCompleted: 0,
        bestCareerRevenue: 0
      }
    };
  }

  function uniqStrings(arr) {
    if (!Array.isArray(arr)) return [];
    var seen = {};
    var out = [];
    for (var i = 0; i < arr.length; i += 1) {
      var v = arr[i];
      if (typeof v === 'string' && v && !seen[v]) {
        seen[v] = true;
        out.push(v);
      }
    }
    return out;
  }

  function clampNum(val, min, max, fallback) {
    if (typeof val !== 'number' || !isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, Math.round(val)));
  }

  function sanitize(raw) {
    var base = defaultRun();
    if (!raw || typeof raw !== 'object') return base;
    base.wallet = clampNum(raw.wallet, 0, 99999999, base.wallet);
    base.totalRevenue = clampNum(raw.totalRevenue, 0, 99999999, 0);
    base.bestDayRevenue = clampNum(raw.bestDayRevenue, 0, 99999999, 0);
    base.currentDay = clampNum(raw.currentDay, 1, 25, 1);
    base.maxTier = clampNum(raw.maxTier, 1, 5, 1);
    base.dishesServedTotal = clampNum(raw.dishesServedTotal, 0, 9999999, 0);
    base.reputation = clampNum(raw.reputation, 0, 100, base.reputation);
    base.freshness = clampNum(raw.freshness, 0, 100, base.freshness);
    base.energy = clampNum(raw.energy, 0, 100, base.energy);
    base.integrity = clampNum(raw.integrity, 0, 100, base.integrity);
    base.hospitalCount = clampNum(raw.hospitalCount, 0, 99, 0);

    if (raw.stock && typeof raw.stock === 'object') {
      base.stock.chicken = clampNum(raw.stock.chicken, 0, 999, 2);
      base.stock.shrimp = clampNum(raw.stock.shrimp, 0, 999, 2);
      base.stock.pork = clampNum(raw.stock.pork, 0, 999, 2);
    }
    if (raw.upgrades && typeof raw.upgrades === 'object') {
      base.upgrades.stove = clampNum(raw.upgrades.stove, 0, 6, 0);
      base.upgrades.chef = clampNum(raw.upgrades.chef, 0, 6, 0);
      base.upgrades.room = clampNum(raw.upgrades.room, 0, 6, 0);
      base.upgrades.cold = clampNum(raw.upgrades.cold, 0, 6, 0);
    }
    if (raw.storyFlags && typeof raw.storyFlags === 'object') {
      var fKeys = Object.keys(raw.storyFlags);
      for (var i = 0; i < fKeys.length; i += 1) {
        if (typeof raw.storyFlags[fKeys[i]] === 'boolean') {
          base.storyFlags[fKeys[i]] = raw.storyFlags[fKeys[i]];
        }
      }
    }
    base.usedEventIds = uniqStrings(raw.usedEventIds);
    base.muted = Boolean(raw.muted);
    base.shortcutClaimDate = typeof raw.shortcutClaimDate === 'string' ? raw.shortcutClaimDate : '';
    base.totalPlaySec = typeof raw.totalPlaySec === 'number' && isFinite(raw.totalPlaySec) ? Math.max(0, raw.totalPlaySec) : 0;

    if (raw.meta && typeof raw.meta === 'object') {
      base.meta.unlockedRecipes = uniqStrings(['egg_rice'].concat(raw.meta.unlockedRecipes || []));
      base.meta.unlockedEndings = uniqStrings(raw.meta.unlockedEndings || []);
      base.meta.unlockedAchievements = uniqStrings(raw.meta.unlockedAchievements || []);
      base.meta.runsCompleted = clampNum(raw.meta.runsCompleted, 0, 9999, 0);
      base.meta.bestCareerRevenue = clampNum(raw.meta.bestCareerRevenue, 0, 99999999, 0);
    }
    return base;
  }

  function load() {
    var data = null;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.getSync) {
        data = KwaiStorage.getSync(STORAGE_KEY);
      }
    } catch (e) {}
    if (!data && _memFallback) data = _memFallback;
    return sanitize(data);
  }

  function save(data) {
    var clean = sanitize(data);
    _memFallback = clean;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.setSync) {
        KwaiStorage.setSync(STORAGE_KEY, clean);
      }
    } catch (e) {}
    return clean;
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  AIGCUtils.Storage = {
    defaultRun: defaultRun,
    load: load,
    save: save,
    todayStr: todayStr
  };
})();
