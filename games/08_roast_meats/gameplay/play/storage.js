(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var STORAGE_KEY = 'roast_meats_gold_shop_v2';
  var _memFallback = null;

  function defaultRun() {
    return {
      cash: 180,
      totalRevenue: 180,
      bestDayRevenue: 0,
      freshness: 82,
      reputation: 52,
      energy: 92,
      conscience: 60,
      dayIndex: 1,
      maxDayUnlocked: 1,
      shopTier: 1,
      ovenLv: 1,
      gravyLv: 1,
      masterLv: 1,
      coldLv: 1,
      perfectTotal: 0,
      servedTotal: 0,
      storyFlags: {},
      triggeredEvents: [],
      arcHistory: [],
      examsPassed: 0,
      endedEarly: false
    };
  }

  function defaultMeta() {
    return {
      runsCompleted: 0,
      unlockedEndings: [],
      unlockedCodex: [],
      bestRevenue: 0,
      totalPerfectCuts: 0,
      muted: false,
      lastShortcutGiftDay: ''
    };
  }

  function defaultData() {
    return {
      run: defaultRun(),
      meta: defaultMeta()
    };
  }

  function sanitizeArr(raw) {
    if (!raw || !Array.isArray(raw)) return [];
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      if (typeof raw[i] === 'string' && raw[i]) out.push(raw[i]);
    }
    return out;
  }

  function sanitizeFlags(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (var k in raw) {
      if (Object.prototype.hasOwnProperty.call(raw, k)) {
        out[k] = !!raw[k];
      }
    }
    return out;
  }

  function sanitize(raw) {
    var base = defaultData();
    if (!raw || typeof raw !== 'object') return base;
    var r = raw.run || {};
    var m = raw.meta || {};

    var numFields = [
      'cash', 'totalRevenue', 'bestDayRevenue', 'freshness', 'reputation',
      'energy', 'conscience', 'dayIndex', 'maxDayUnlocked', 'shopTier',
      'ovenLv', 'gravyLv', 'masterLv', 'coldLv', 'perfectTotal', 'servedTotal',
      'examsPassed'
    ];
    for (var i = 0; i < numFields.length; i++) {
      var nf = numFields[i];
      if (r[nf] !== undefined && r[nf] !== null) {
        var n = Number(r[nf]);
        if (!isNaN(n) && isFinite(n)) base.run[nf] = n;
      }
    }
    base.run.endedEarly = !!r.endedEarly;
    base.run.storyFlags = sanitizeFlags(r.storyFlags);
    base.run.triggeredEvents = sanitizeArr(r.triggeredEvents);
    base.run.arcHistory = sanitizeArr(r.arcHistory);

    if (base.run.shopTier < 1) base.run.shopTier = 1;
    if (base.run.shopTier > 5) base.run.shopTier = 5;
    if (base.run.dayIndex < 1) base.run.dayIndex = 1;
    if (base.run.dayIndex > 25) base.run.dayIndex = 25;
    if (base.run.maxDayUnlocked < base.run.dayIndex) base.run.maxDayUnlocked = base.run.dayIndex;
    if (base.run.freshness < 0) base.run.freshness = 0;
    if (base.run.freshness > 100) base.run.freshness = 100;
    if (base.run.reputation < 0) base.run.reputation = 0;
    if (base.run.reputation > 100) base.run.reputation = 100;
    if (base.run.energy < 0) base.run.energy = 0;
    if (base.run.energy > 100) base.run.energy = 100;
    if (base.run.conscience < 0) base.run.conscience = 0;
    if (base.run.conscience > 100) base.run.conscience = 100;

    if (m.runsCompleted !== undefined) {
      var rc = Number(m.runsCompleted);
      if (!isNaN(rc) && rc >= 0) base.meta.runsCompleted = Math.floor(rc);
    }
    if (m.bestRevenue !== undefined) {
      var br = Number(m.bestRevenue);
      if (!isNaN(br) && br >= 0) base.meta.bestRevenue = Math.round(br);
    }
    if (m.totalPerfectCuts !== undefined) {
      var tp = Number(m.totalPerfectCuts);
      if (!isNaN(tp) && tp >= 0) base.meta.totalPerfectCuts = Math.floor(tp);
    }
    base.meta.muted = !!m.muted;
    base.meta.lastShortcutGiftDay = m.lastShortcutGiftDay ? String(m.lastShortcutGiftDay) : '';
    base.meta.unlockedEndings = sanitizeArr(m.unlockedEndings);
    base.meta.unlockedCodex = sanitizeArr(m.unlockedCodex);
    return base;
  }

  function load() {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.getSync) {
        var val = KwaiStorage.getSync(STORAGE_KEY);
        if (val) {
          var parsed = typeof val === 'string' ? JSON.parse(val) : val;
          _memFallback = sanitize(parsed);
          return _memFallback;
        }
      }
    } catch (e) {}
    if (!_memFallback) _memFallback = defaultData();
    return sanitize(_memFallback);
  }

  function save(data) {
    var clean = sanitize(data);
    _memFallback = clean;
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage && KwaiStorage.setSync) {
        KwaiStorage.setSync(STORAGE_KEY, clean);
      }
    } catch (e) {}
  }

  function resetRunKeepMeta() {
    var cur = load();
    var fresh = {
      run: defaultRun(),
      meta: cur.meta
    };
    save(fresh);
    return fresh;
  }

  AIGCUtils.Storage = {
    defaultRun: defaultRun,
    defaultMeta: defaultMeta,
    load: load,
    save: save,
    resetRunKeepMeta: resetRunKeepMeta
  };
})();
