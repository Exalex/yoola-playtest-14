(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var SAVE_KEY = 'old_street_beef_offal_save_v2';
  var _memoryFallback = null;

  function defaultRun() {
    return {
      active: false,
      day: 1,
      funds: 240,
      totalRevenue: 0,
      stock: 56,
      stockQuality: 'fresh',
      reputation: 58,
      stamina: 95,
      conscience: 68,
      brothAge: 1,
      highCombo: 0,
      totalBowlsServed: 0,
      bestRunDayRevenue: 0,
      upgrades: { pot: 0, auntie: 0, speaker: 0, broth: 0 },
      storyFlags: {},
      usedEventIds: [],
      bossResults: {}
    };
  }

  function defaultData() {
    return {
      version: 2,
      muted: false,
      shortcutGiftDate: '',
      bestTotalRevenue: 0,
      bestDayRevenue: 0,
      maxShopTier: 1,
      runsCompleted: 0,
      unlockedEndings: [],
      unlockedRecipes: [],
      run: defaultRun()
    };
  }

  function clampNum(v, lo, hi, fallback) {
    if (typeof v !== 'number' || !isFinite(v)) return fallback;
    return Math.max(lo, Math.min(hi, Math.floor(v)));
  }

  function uniqueStrArray(arr, limit) {
    if (!Array.isArray(arr)) return [];
    var out = [];
    var seen = {};
    for (var i = 0; i < arr.length; i++) {
      var s = arr[i];
      if (typeof s === 'string' && s && !seen[s]) {
        seen[s] = true;
        out.push(s);
        if (limit && out.length >= limit) break;
      }
    }
    return out;
  }

  function mergeRun(raw) {
    var base = defaultRun();
    if (!raw || typeof raw !== 'object') return base;
    base.active = !!raw.active;
    base.day = clampNum(raw.day, 1, 25, 1);
    base.funds = clampNum(raw.funds, 0, 9999999, 240);
    base.totalRevenue = clampNum(raw.totalRevenue, 0, 9999999, 0);
    base.stock = clampNum(raw.stock, 0, 120, 56);
    if (raw.stockQuality === 'fresh' || raw.stockQuality === 'mixed' || raw.stockQuality === 'frozen') {
      base.stockQuality = raw.stockQuality;
    }
    base.reputation = clampNum(raw.reputation, 0, 100, 58);
    base.stamina = clampNum(raw.stamina, 0, 100, 95);
    base.conscience = clampNum(raw.conscience, 0, 100, 68);
    base.brothAge = clampNum(raw.brothAge, 1, 50, 1);
    base.highCombo = clampNum(raw.highCombo, 0, 999, 0);
    base.totalBowlsServed = clampNum(raw.totalBowlsServed, 0, 99999, 0);
    base.bestRunDayRevenue = clampNum(raw.bestRunDayRevenue, 0, 999999, 0);
    if (raw.upgrades && typeof raw.upgrades === 'object') {
      var keys = ['pot', 'auntie', 'speaker', 'broth'];
      for (var i = 0; i < keys.length; i++) {
        base.upgrades[keys[i]] = clampNum(raw.upgrades[keys[i]], 0, 6, 0);
      }
    }
    if (raw.storyFlags && typeof raw.storyFlags === 'object') {
      var sf = {};
      var fk = Object.keys(raw.storyFlags);
      for (var j = 0; j < fk.length; j++) {
        var val = raw.storyFlags[fk[j]];
        if (typeof val === 'boolean' || typeof val === 'number' || typeof val === 'string') {
          sf[fk[j]] = val;
        }
      }
      base.storyFlags = sf;
    }
    base.usedEventIds = uniqueStrArray(raw.usedEventIds, 64);
    if (raw.bossResults && typeof raw.bossResults === 'object') {
      var br = {};
      var bk = Object.keys(raw.bossResults);
      for (var m = 0; m < bk.length; m++) {
        br[bk[m]] = !!raw.bossResults[bk[m]];
      }
      base.bossResults = br;
    }
    return base;
  }

  function mergeSave(raw) {
    var base = defaultData();
    if (!raw || typeof raw !== 'object') return base;
    if (typeof raw.muted === 'boolean') base.muted = raw.muted;
    if (typeof raw.shortcutGiftDate === 'string') base.shortcutGiftDate = raw.shortcutGiftDate;
    base.bestTotalRevenue = clampNum(raw.bestTotalRevenue, 0, 9999999, 0);
    base.bestDayRevenue = clampNum(raw.bestDayRevenue, 0, 999999, 0);
    base.maxShopTier = clampNum(raw.maxShopTier, 1, 5, 1);
    base.runsCompleted = clampNum(raw.runsCompleted, 0, 9999, 0);
    base.unlockedEndings = uniqueStrArray(raw.unlockedEndings, 16);
    base.unlockedRecipes = uniqueStrArray(raw.unlockedRecipes, 32);
    base.run = mergeRun(raw.run);
    return base;
  }

  function load() {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.getSync) {
        var loaded = KwaiStorage.getSync(SAVE_KEY);
        if (loaded) {
          var parsed = typeof loaded === 'string' ? JSON.parse(loaded) : loaded;
          _memoryFallback = mergeSave(parsed);
          return _memoryFallback;
        }
      }
    } catch (e) {}
    if (!_memoryFallback) _memoryFallback = defaultData();
    return _memoryFallback;
  }

  function save(data) {
    var clean = mergeSave(data);
    _memoryFallback = clean;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.setSync) {
        KwaiStorage.setSync(SAVE_KEY, clean);
      }
    } catch (e) {}
    return clean;
  }

  AIGCUtils.Storage = {
    load: load,
    save: save,
    defaultData: defaultData,
    defaultRun: defaultRun
  };
})();
