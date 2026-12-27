(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var PROFILE_KEY = 'rural_fair_profile_v2';
  var RUN_KEY = 'rural_fair_run_v2';

  function defaultProfile() {
    return {
      bestTurnover: 0,
      bestDayRevenue: 0,
      bestTier: 1,
      runCount: 0,
      muted: false,
      shortcutGiftDate: '',
      unlockedEndings: {},
      unlockedAchievements: {},
      goodsCodex: {}
    };
  }

  function safeGet(key) {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.getSync) {
        return KwaiStorage.getSync(key);
      }
    } catch (e) {}
    return undefined;
  }

  function safeSet(key, val) {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.setSync) {
        KwaiStorage.setSync(key, val);
      }
    } catch (e) {}
  }

  function safeRemove(key) {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.removeSync) {
        KwaiStorage.removeSync(key);
      }
    } catch (e) {}
  }

  function loadProfile() {
    var base = defaultProfile();
    var saved = safeGet(PROFILE_KEY);
    if (saved && typeof saved === 'object') {
      base.bestTurnover = Number(saved.bestTurnover) || 0;
      base.bestDayRevenue = Number(saved.bestDayRevenue) || 0;
      base.bestTier = Math.max(1, Number(saved.bestTier) || 1);
      base.runCount = Number(saved.runCount) || 0;
      base.muted = Boolean(saved.muted);
      base.shortcutGiftDate = typeof saved.shortcutGiftDate === 'string' ? saved.shortcutGiftDate : '';
      base.unlockedEndings = (saved.unlockedEndings && typeof saved.unlockedEndings === 'object') ? saved.unlockedEndings : {};
      base.unlockedAchievements = (saved.unlockedAchievements && typeof saved.unlockedAchievements === 'object') ? saved.unlockedAchievements : {};
      base.goodsCodex = (saved.goodsCodex && typeof saved.goodsCodex === 'object') ? saved.goodsCodex : {};
    }
    return base;
  }

  function saveProfile(profile) {
    safeSet(PROFILE_KEY, {
      bestTurnover: Math.round(profile.bestTurnover || 0),
      bestDayRevenue: Math.round(profile.bestDayRevenue || 0),
      bestTier: Math.max(1, profile.bestTier || 1),
      runCount: profile.runCount || 0,
      muted: Boolean(profile.muted),
      shortcutGiftDate: profile.shortcutGiftDate || '',
      unlockedEndings: profile.unlockedEndings || {},
      unlockedAchievements: profile.unlockedAchievements || {},
      goodsCodex: profile.goodsCodex || {}
    });
  }

  function loadRun() {
    var saved = safeGet(RUN_KEY);
    if (saved && typeof saved === 'object' && saved.version === 2 && saved.day >= 1 && saved.day <= 25) {
      return saved;
    }
    return null;
  }

  function saveRun(snapshot) {
    if (!snapshot) return;
    safeSet(RUN_KEY, snapshot);
  }

  function clearRun() {
    safeRemove(RUN_KEY);
  }

  function todayStamp() {
    var d = new Date();
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return y + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  AIGCUtils.Storage = {
    loadProfile: loadProfile,
    saveProfile: saveProfile,
    loadRun: loadRun,
    saveRun: saveRun,
    clearRun: clearRun,
    todayStamp: todayStamp
  };
})();
