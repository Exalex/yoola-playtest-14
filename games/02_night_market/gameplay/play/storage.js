/* Night Market Persistent Storage via KwaiStorage (Meta, Codex, Endings Wall, NG+ Counter) */
(function () {
  var NM = window.NM = window.NM || {};

  var KEY_META = 'nm_street_meta_v2';
  var KEY_RUN = 'nm_street_run_v2';

  var _mem = {};

  function safeGet(key) {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.getSync) {
        var v = KwaiStorage.getSync(key);
        if (v !== undefined && v !== null && v !== '') {
          return typeof v === 'string' ? JSON.parse(v) : v;
        }
      }
    } catch (e) {}
    return _mem[key] !== undefined ? _mem[key] : null;
  }

  function safeSet(key, val) {
    _mem[key] = val;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.setSync) {
        KwaiStorage.setSync(key, val);
      }
    } catch (e) {}
  }

  function loadMeta() {
    var d = safeGet(KEY_META);
    if (!d || typeof d !== 'object') {
      d = {
        bestTotalRevenue: 0,
        bestNightIncome: 0,
        highestTier: 1,
        maxNightUnlocked: 1,
        completedRuns: 0,
        unlockedCodex: [],
        unlockedEndings: [],
        muted: false,
        lastShortcutGiftDate: ''
      };
    }
    if (!Array.isArray(d.unlockedCodex)) d.unlockedCodex = [];
    if (!Array.isArray(d.unlockedEndings)) d.unlockedEndings = [];
    if (typeof d.completedRuns !== 'number') d.completedRuns = 0;
    return d;
  }

  function saveMeta(meta) {
    safeSet(KEY_META, meta);
  }

  function loadRun() {
    return safeGet(KEY_RUN);
  }

  function saveRun(runState) {
    safeSet(KEY_RUN, runState);
  }

  function clearRun() {
    _mem[KEY_RUN] = null;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.removeSync) {
        KwaiStorage.removeSync(KEY_RUN);
      }
    } catch (e) {}
  }

  NM.Storage = {
    loadMeta: loadMeta,
    saveMeta: saveMeta,
    loadRun: loadRun,
    saveRun: saveRun,
    clearRun: clearRun
  };
})();
