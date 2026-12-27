(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var KEY_PROFILE = 'braised_stall_profile_v2';
  var KEY_RUN = 'braised_stall_run_v2';
  var _mem = {};

  function safeGet(key) {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.getSync) {
        var val = KwaiStorage.getSync(key);
        if (val !== undefined && val !== null && val !== '') {
          return typeof val === 'string' ? JSON.parse(val) : val;
        }
      }
    } catch (e) {}
    return _mem[key];
  }

  function safeSet(key, data) {
    _mem[key] = data;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.setSync) {
        KwaiStorage.setSync(key, data);
      }
    } catch (e) {}
  }

  function createDefaultProfile() {
    return {
      bestRevenue: 0,
      bestDaily: 0,
      bestTier: 1,
      bestBrothYears: 1,
      bestAroma: 1.0,
      muted: false,
      shortcutBonusDate: '',
      runsCompleted: 0,
      discoveredSpices: {},
      discoveredDishes: {},
      unlockedCrafts: {},
      unlockedEndings: {}
    };
  }

  function loadProfile() {
    var p = safeGet(KEY_PROFILE);
    if (!p || typeof p !== 'object') {
      return createDefaultProfile();
    }
    return {
      bestRevenue: Number(p.bestRevenue) || 0,
      bestDaily: Number(p.bestDaily) || 0,
      bestTier: Number(p.bestTier) || 1,
      bestBrothYears: Number(p.bestBrothYears) || 1,
      bestAroma: Number(p.bestAroma) || 1.0,
      muted: !!p.muted,
      shortcutBonusDate: String(p.shortcutBonusDate || ''),
      runsCompleted: Number(p.runsCompleted) || 0,
      discoveredSpices: (p.discoveredSpices && typeof p.discoveredSpices === 'object') ? p.discoveredSpices : {},
      discoveredDishes: (p.discoveredDishes && typeof p.discoveredDishes === 'object') ? p.discoveredDishes : {},
      unlockedCrafts: (p.unlockedCrafts && typeof p.unlockedCrafts === 'object') ? p.unlockedCrafts : {},
      unlockedEndings: (p.unlockedEndings && typeof p.unlockedEndings === 'object') ? p.unlockedEndings : {}
    };
  }

  function saveProfile(profile) {
    safeSet(KEY_PROFILE, profile);
  }

  function saveRun(snapshot) {
    safeSet(KEY_RUN, snapshot);
  }

  function loadRun() {
    var r = safeGet(KEY_RUN);
    return (r && typeof r === 'object' && r.day >= 1 && r.version === 2) ? r : null;
  }

  function clearRun() {
    _mem[KEY_RUN] = null;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.removeSync) {
        KwaiStorage.removeSync(KEY_RUN);
      }
    } catch (e) {}
  }

  AIGCUtils.Storage = {
    loadProfile: loadProfile,
    saveProfile: saveProfile,
    saveRun: saveRun,
    loadRun: loadRun,
    clearRun: clearRun
  };
})();
