(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var KEY_PROFILE = 'scrap_station_profile_v2';
  var KEY_RUN = 'scrap_station_run_v2';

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
    return _mem[key] || null;
  }

  function safeSet(key, obj) {
    _mem[key] = obj;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.setSync) {
        KwaiStorage.setSync(key, obj);
      }
    } catch (e) {}
  }

  function safeRemove(key) {
    delete _mem[key];
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.removeSync) {
        KwaiStorage.removeSync(key);
      }
    } catch (e) {}
  }

  function defaultProfile() {
    return {
      bestTurnover: 0,
      bestDayIncome: 0,
      highestTier: 1,
      runsCompleted: 0,
      totalFraudBusted: 0,
      discoveredTreasures: {},
      unlockedTricks: {},
      unlockedEndings: {},
      muted: false,
      lastShortcutGiftDay: ''
    };
  }

  var Storage = {
    loadProfile: function () {
      var saved = safeGet(KEY_PROFILE);
      var base = defaultProfile();
      if (!saved || typeof saved !== 'object') return base;
      base.bestTurnover = Number(saved.bestTurnover) || 0;
      base.bestDayIncome = Number(saved.bestDayIncome) || 0;
      base.highestTier = Math.max(1, Number(saved.highestTier) || 1);
      base.runsCompleted = Number(saved.runsCompleted) || 0;
      base.totalFraudBusted = Number(saved.totalFraudBusted) || 0;
      base.discoveredTreasures = (saved.discoveredTreasures && typeof saved.discoveredTreasures === 'object') ? saved.discoveredTreasures : {};
      base.unlockedTricks = (saved.unlockedTricks && typeof saved.unlockedTricks === 'object') ? saved.unlockedTricks : {};
      base.unlockedEndings = (saved.unlockedEndings && typeof saved.unlockedEndings === 'object') ? saved.unlockedEndings : {};
      base.muted = Boolean(saved.muted);
      base.lastShortcutGiftDay = typeof saved.lastShortcutGiftDay === 'string' ? saved.lastShortcutGiftDay : '';
      return base;
    },

    saveProfile: function (profile) {
      safeSet(KEY_PROFILE, profile);
    },

    loadRun: function () {
      return safeGet(KEY_RUN);
    },

    saveRun: function (runData) {
      safeSet(KEY_RUN, runData);
    },

    clearRun: function () {
      safeRemove(KEY_RUN);
    }
  };

  AIGCUtils.ScrapStorage = Storage;
})();
