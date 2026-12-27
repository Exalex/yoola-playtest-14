(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _state = null;
  var _nextUid = 1;

  function uid() {
    _nextUid += 1;
    return _nextUid;
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function getDayConfig(dayNum) {
    var days = AIGCUtils.Config.DAYS;
    var idx = clamp((dayNum || 1) - 1, 0, days.length - 1);
    return days[idx];
  }

  function getTierConfig(tierNum) {
    var tiers = AIGCUtils.Config.SHOP_TIERS;
    var idx = clamp((tierNum || 1) - 1, 0, tiers.length - 1);
    return tiers[idx];
  }

  function createStations(isDayOne) {
    var dishes = AIGCUtils.Config.DISHES;
    var list = [];
    for (var i = 0; i < dishes.length; i++) {
      var d = dishes[i];
      list.push({
        id: d.id,
        dish: d,
        mode: (d.id === 'baozi' || (isDayOne && d.id === 'youtiao')) ? 'cooking' : 'idle',
        progress: d.id === 'baozi' ? 0.78 : ((isDayOne && d.id === 'youtiao') ? 0.72 : 0),
        stock: d.id === 'soymilk' ? 1 : 0,
        squash: 0,
        flash: 0,
        goldenPulse: 0,
        steamTimer: 0
      });
    }
    return list;
  }

  function unlockRecipe(recipeId) {
    if (!recipeId || !_state) return false;
    var list = _state.save.meta.unlockedRecipes;
    if (list.indexOf(recipeId) >= 0) return false;
    list.push(recipeId);
    AIGCUtils.Storage.save(_state.save);
    if (AIGCUtils.Platform) {
      AIGCUtils.Platform.showToast('解锁新图鉴秘方！已永久收入档案', 2400);
    }
    return true;
  }

  function unlockEnding(endingId) {
    if (!endingId || !_state) return;
    var list = _state.save.meta.unlockedEndings;
    if (list.indexOf(endingId) < 0) {
      list.push(endingId);
    }
    _state.save.meta.runsCompleted = (_state.save.meta.runsCompleted || 0) + 1;
    if (_state.save.lifetimeRevenue > (_state.save.meta.bestRunRevenue || 0)) {
      _state.save.meta.bestRunRevenue = _state.save.lifetimeRevenue;
    }
    AIGCUtils.Storage.save(_state.save);
  }

  function syncSaveStats() {
    if (!_state) return;
    _state.save.freshness = Math.round(clamp(_state.freshness, 0, 100));
    _state.save.reputation = Math.round(clamp(_state.reputation, 0, 100));
    _state.save.energy = Math.round(clamp(_state.energy, 0, 100));
    _state.save.conscience = Math.round(clamp(_state.conscience, 0, 100));
    _state.save.hospitalCount = _state.hospitalCount;
    _state.save.bossPassedCount = _state.bossPassedCount;
    _state.save.storyFlags = _state.storyFlags;
    _state.save.usedEventIds = _state.usedEventIds;
    _state.save.arcHistory = _state.arcHistory;
  }

  function persist() {
    syncSaveStats();
    AIGCUtils.Storage.save(_state.save);
  }

  function init() {
    var save = AIGCUtils.Storage.load();
    if (AIGCUtils.Audio) AIGCUtils.Audio.setMuted(save.meta.muted);
    if (AIGCUtils.ArtSlots) AIGCUtils.ArtSlots.init();

    var splashMode = false;
    if (typeof window !== 'undefined' && window.location && window.location.search) {
      if (window.location.search.indexOf('preview=splash') >= 0) {
        splashMode = true;
      }
    }

    _state = {
      save: save,
      mode: splashMode ? 'splash' : 'playing',
      prevModeBeforeOverlay: 'playing',
      modalOpenedAt: 0,
      dayCfg: getDayConfig(save.day),
      elapsed: 0,
      shiftProgress: 0,
      inRushHour: false,
      rushBannerTimer: 0,
      dayRevenue: 0,
      dayServed: 0,
      dayPerfects: 0,
      dayWalkouts: 0,
      dayDoubleClaimed: false,
      freshness: save.freshness,
      reputation: save.reputation,
      energy: save.energy,
      conscience: save.conscience,
      hospitalCount: save.hospitalCount || 0,
      bossPassedCount: save.bossPassedCount || 0,
      storyFlags: save.storyFlags || {},
      usedEventIds: save.usedEventIds || [],
      arcHistory: save.arcHistory || [],
      dayMods: {},
      nextDayMods: {},
      activeEvent: null,
      activeResult: null,
      activeBossExam: null,
      pendingBossExam: null,
      lastBossOutcome: null,
      lastEndReport: null,
      codexTab: 'recipes', // recipes | arcs | endings
      combo: 0,
      bestDayCombo: 0,
      comboTimer: 0,
      feverCharge: 0,
      feverTimer: 0,
      speedAuntieTimer: 0,
      speedAuntieActionCd: 0,
      goldSteamerActive: false,
      groupOrderTriggered: false,
      groupOrderCount: 0,
      hitstopTimer: 0,
      shakeTimer: 0,
      shakeAmp: 0,
      cashboxBounce: 0,
      tierBanner: null,
      guideStep: save.lifetimeRevenue === 0 ? 1 : 0,
      stations: createStations(save.day === 1),
      customers: [null, null, null],
      spawnTimer: 0.12,
      particles: [],
      flyingCoins: [],
      flyingDishes: [],
      floatTexts: [],
      coinRainTimer: 0,
      ambientSteamTimer: 0,
      clockTime: 0,
      weather: 'clear'
    };

    if (AIGCUtils.Platform) {
      AIGCUtils.Platform.initLifecycle(
        function () {
          if (_state && _state.mode === 'playing') _state.mode = 'paused';
        },
        function () {}
      );
      AIGCUtils.Platform.initSocialAndShortcut(function () {
        claimShortcutDailyGift();
      });
    }

    // Day 1 starts directly in playing for <15s zero-friction first order!
    prepareDayShift(save.day, splashMode, true);
  }

  function claimShortcutDailyGift() {
    if (!_state) return;
    var today = new Date();
    var key = today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate();
    if (_state.save.meta.shortcutGiftDate === key) return;
    _state.save.meta.shortcutGiftDate = key;
    var gift = 120;
    _state.save.bankRevenue += gift;
    _state.save.lifetimeRevenue += gift;
    _state.energy = clamp(_state.energy + 15, 0, 100);
    persist();
    if (AIGCUtils.Platform) {
      AIGCUtils.Platform.showToast('桌面回访早市礼包：+' + gift + ' 资金与 +15 精力！', 2800);
    }
  }

  function resetShiftFields(dayNum) {
    var d = clamp(dayNum || 1, 1, 25);
    _state.save.day = d;
    _state.dayCfg = getDayConfig(d);
    _state.elapsed = 0;
    _state.shiftProgress = 0;
    _state.inRushHour = false;
    _state.rushBannerTimer = 0;
    _state.dayRevenue = 0;
    _state.dayServed = 0;
    _state.dayPerfects = 0;
    _state.dayWalkouts = 0;
    _state.dayDoubleClaimed = false;
    _state.combo = 0;
    _state.bestDayCombo = 0;
    _state.comboTimer = 0;
    _state.feverCharge = 0;
    _state.feverTimer = 0;
    _state.speedAuntieTimer = 0;
    _state.speedAuntieActionCd = 0;
    _state.goldSteamerActive = false;
    _state.groupOrderTriggered = false;
    _state.groupOrderCount = 0;
    _state.stations = createStations(d === 1);
    _state.customers = [null, null, null];
    _state.spawnTimer = 0.12;
    _state.particles = [];
    _state.flyingCoins = [];
    _state.flyingDishes = [];
    _state.floatTexts = [];
    _state.lastBossOutcome = null;

    // Apply carryover modifiers
    _state.dayMods = _state.nextDayMods || {};
    _state.nextDayMods = {};

    // Equipment passive morning freshness boost
    var proofLv = _state.save.upgrades.proofer_box || 0;
    var soyLv = _state.save.upgrades.soymilk_pro || 0;
    if (d > 1 && (proofLv > 0 || soyLv > 0)) {
      _state.freshness = clamp(_state.freshness + proofLv * 5 + soyLv * 3, 0, 100);
    }

    var boss = AIGCUtils.IndustryData && AIGCUtils.IndustryData.BOSS_EXAMS ? AIGCUtils.IndustryData.BOSS_EXAMS[d] : null;
    _state.activeBossExam = boss || null;
    _state.weather = (boss && boss.weather) ? boss.weather : 'clear';
    if (boss && boss.shiftMod) {
      var keys = Object.keys(boss.shiftMod);
      for (var i = 0; i < keys.length; i++) {
        _state.dayMods[keys[i]] = boss.shiftMod[keys[i]];
      }
    }
  }

  function spawnInitialCustomerForDay() {
    if (_state.save.day === 1) {
      // Friendly Day 1 first customer wanting pre-stocked soymilk + steaming baozi for instant <5s cash-in!
      var tpl = AIGCUtils.Config.CUSTOMERS[0];
      _state.customers[0] = {
        uid: uid(),
        tpl: tpl,
        items: [
          { dishId: 'soymilk', served: false },
          { dishId: 'baozi', served: false }
        ],
        patience: tpl.patience * 1.35,
        maxPatience: tpl.patience * 1.35,
        enterAnim: 0,
        happyFlash: 0,
        redFace: false
      };
      _state.spawnTimer = 1.6;
    } else {
      spawnCustomer();
      _state.spawnTimer = 1.5;
    }
  }

  function beginShiftNow(keepSplash) {
    _state.mode = keepSplash ? 'splash' : 'playing';
    _state.modalOpenedAt = 0;
    spawnInitialCustomerForDay();
    if (!keepSplash && AIGCUtils.Platform) {
      AIGCUtils.Platform.startShiftRecording();
    }
    persist();
  }

  function pickIndustryEventForDay(dayNum) {
    var all = (AIGCUtils.IndustryData && AIGCUtils.IndustryData.EVENTS) || [];
    var used = _state.usedEventIds || [];
    var candidates = [];
    for (var i = 0; i < all.length; i++) {
      var ev = all[i];
      if (used.indexOf(ev.id) >= 0) continue;
      if (dayNum >= (ev.minDay || 1) && dayNum <= (ev.maxDay || 25)) {
        candidates.push(ev);
      }
    }
    if (candidates.length === 0) {
      for (var j = 0; j < all.length; j++) {
        if (used.indexOf(all[j].id) < 0) candidates.push(all[j]);
      }
    }
    if (candidates.length === 0) return all[dayNum % all.length];
    return candidates[(dayNum * 7 + used.length * 3) % candidates.length];
  }

  function buildEventPayload(raw, isArc) {
    var body = typeof raw.getBody === 'function' ? raw.getBody(_state.storyFlags, _state) : raw.body;
    var choices = typeof raw.getChoices === 'function' ? raw.getChoices(_state.storyFlags, _state) : raw.choices;
    return {
      id: raw.id,
      isArc: Boolean(isArc),
      arcId: raw.arcId || '',
      act: raw.act || 0,
      title: raw.title,
      character: raw.character || 'boss',
      mood: raw.mood || 'warm',
      body: body,
      choices: choices || []
    };
  }

  function triggerHospitalCrisis() {
    _state.hospitalCount += 1;
    _state.activeEvent = {
      id: 'hospital_crisis_' + _state.save.day,
      isArc: true,
      arcId: 'arc_family',
      act: 0,
      title: '【透支警报】凌晨三点半晕倒送急诊',
      character: 'mother',
      mood: 'shocked',
      body: '连续起早熬空了最后一格精力！发面时眼前一黑栽倒在灶台边，母亲连夜陪你在急诊打完点滴。医生严令必须休整，医药费与停摊折损合计 200。',
      choices: [
        {
          label: '老实遵医嘱输液休养，以后早点升自动设备与雇大姨',
          tags: ['资金-200', '精力恢复58', '口碑-4'],
          effects: { funds: -200, energy: 58, reputation: -4, conscience: 2 },
          resultText: '打完点滴缓过神来，记牢教训：早点铺要长久，先护住老板的身子骨！'
        }
      ]
    };
    _state.mode = 'story_choice';
    _state.modalOpenedAt = AIGCUtils._now();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('heavy');
  }

  function prepareDayShift(dayNum, keepSplash, skipDawnEvent) {
    resetShiftFields(dayNum);

    if (keepSplash || skipDawnEvent || dayNum === 1) {
      beginShiftNow(keepSplash);
      return;
    }

    var boss = _state.activeBossExam;
    _state.pendingBossExam = boss || null;

    // 1. Check Hospital Crisis if energy depleted
    if (_state.energy <= 0) {
      triggerHospitalCrisis();
      return;
    }

    // 2. Check scheduled Story Arc Node for this day
    var storyNode = AIGCUtils.StoryData ? AIGCUtils.StoryData.getStoryNodeForDay(dayNum) : null;
    if (storyNode) {
      _state.activeEvent = buildEventPayload(storyNode, true);
      _state.mode = 'story_choice';
      _state.modalOpenedAt = AIGCUtils._now();
      if (AIGCUtils.Audio) AIGCUtils.Audio.playChoice();
      return;
    }

    // 3. Check Boss Exam Day (Day 5, 10, 15, 25; Day 20 had story node first, then boss_intro!)
    if (boss) {
      _state.pendingBossExam = null;
      _state.mode = 'boss_intro';
      _state.modalOpenedAt = AIGCUtils._now();
      if (AIGCUtils.Audio) AIGCUtils.Audio.playBossBell();
      return;
    }

    // 4. Pick authentic industry event for regular days
    var indEv = pickIndustryEventForDay(dayNum);
    if (indEv) {
      if (_state.usedEventIds.indexOf(indEv.id) < 0) {
        _state.usedEventIds.push(indEv.id);
      }
      _state.activeEvent = buildEventPayload(indEv, false);
      _state.mode = 'story_choice';
      _state.modalOpenedAt = AIGCUtils._now();
      if (AIGCUtils.Audio) AIGCUtils.Audio.playChoice();
      return;
    }

    beginShiftNow(false);
  }

  function selectEventChoice(choiceIdx) {
    if (_state.mode !== 'story_choice' || !_state.activeEvent) return;
    var choices = _state.activeEvent.choices || [];
    var ch = choices[choiceIdx];
    if (!ch) return;

    var eff = ch.effects || {};
    var deltas = [];

    if (eff.funds) {
      _state.save.bankRevenue += eff.funds;
      if (eff.funds > 0) _state.save.lifetimeRevenue += eff.funds;
      deltas.push({ label: '资金', val: eff.funds });
    }
    if (eff.freshness) {
      _state.freshness = clamp(_state.freshness + eff.freshness, 0, 100);
      deltas.push({ label: '鲜度', val: eff.freshness });
    }
    if (eff.reputation) {
      _state.reputation = clamp(_state.reputation + eff.reputation, 0, 100);
      deltas.push({ label: '口碑', val: eff.reputation });
    }
    if (eff.energy) {
      _state.energy = clamp(_state.energy + eff.energy, 0, 100);
      deltas.push({ label: '精力', val: eff.energy });
    }
    if (eff.conscience) {
      _state.conscience = clamp(_state.conscience + eff.conscience, 0, 100);
      deltas.push({ label: '良心', val: eff.conscience });
    }

    if (eff.flag && typeof eff.flag === 'object') {
      var fk = Object.keys(eff.flag);
      for (var i = 0; i < fk.length; i++) {
        _state.storyFlags[fk[i]] = eff.flag[fk[i]];
      }
    }

    if (eff.nextDayMod && typeof eff.nextDayMod === 'object') {
      var mk = Object.keys(eff.nextDayMod);
      for (var m = 0; m < mk.length; m++) {
        _state.dayMods[mk[m]] = eff.nextDayMod[mk[m]];
      }
    }

    var unlockedRecipeName = '';
    if (ch.recipeUnlock) {
      if (unlockRecipe(ch.recipeUnlock)) {
        var recs = AIGCUtils.IndustryData.RECIPES;
        for (var r = 0; r < recs.length; r++) {
          if (recs[r].id === ch.recipeUnlock) {
            unlockedRecipeName = recs[r].name;
            break;
          }
        }
      }
    }

    if (_state.activeEvent.isArc && _state.activeEvent.arcId) {
      _state.arcHistory.push({
        day: _state.save.day,
        arcId: _state.activeEvent.arcId,
        title: _state.activeEvent.title,
        choice: ch.label
      });
    }

    checkShopTierUp();
    persist();

    _state.activeResult = {
      title: _state.activeEvent.title,
      character: _state.activeEvent.character,
      mood: (eff.reputation && eff.reputation < 0) ? 'worried' : 'happy',
      text: ch.resultText || '抉择已生效，准备迎战今早早高峰！',
      deltas: deltas,
      unlockedRecipeName: unlockedRecipeName
    };
    _state.activeEvent = null;
    _state.mode = 'event_result';
    _state.modalOpenedAt = AIGCUtils._now();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playCoin(3);
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');
  }

  function confirmEventResult() {
    if (_state.mode !== 'event_result') return;
    _state.activeResult = null;
    if (_state.pendingBossExam) {
      _state.pendingBossExam = null;
      _state.mode = 'boss_intro';
      _state.modalOpenedAt = AIGCUtils._now();
      if (AIGCUtils.Audio) AIGCUtils.Audio.playBossBell();
      return;
    }
    beginShiftNow(false);
  }

  function startBossShift() {
    if (_state.mode !== 'boss_intro') return;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
    beginShiftNow(false);
  }

  function getCookSpeedMult(stationId) {
    var ups = _state.save.upgrades;
    var m = 1.0;
    if (stationId === 'youtiao') m += ups.fryer_gold * 0.24;
    if (stationId === 'baozi') m += ups.steamer_auto * 0.28;
    if (stationId === 'soymilk') m += ups.soymilk_pro * 0.30;
    if (stationId === 'egg') m += ups.griddle_pro * 0.24;
    if (_state.freshness < 30) m *= 0.85;
    if (_state.dayMods.cookSpeed) m *= _state.dayMods.cookSpeed;
    if (_state.goldSteamerActive) m *= 2.0;
    if (_state.feverTimer > 0) m *= 1.45;
    return m;
  }

  function getDishPrice(dishId, isGolden) {
    var dishes = AIGCUtils.Config.DISHES;
    var base = 18;
    for (var i = 0; i < dishes.length; i++) {
      if (dishes[i].id === dishId) {
        base = dishes[i].price;
        break;
      }
    }
    var ups = _state.save.upgrades;
    var tierCfg = getTierConfig(_state.save.shopTier);
    var mult = tierCfg.bonusMult;
    if (dishId === 'youtiao') mult += ups.fryer_gold * 0.18;
    if (dishId === 'baozi') mult += ups.steamer_auto * 0.16;
    if (dishId === 'soymilk') mult += ups.soymilk_pro * 0.18;
    if (dishId === 'egg') mult += ups.griddle_pro * 0.18;
    if (_state.freshness >= 75) mult *= 1.15;
    else if (_state.freshness < 30) mult *= 0.82;
    if (_state.reputation >= 80) mult *= 1.12;
    if (_state.dayMods.priceMult) mult *= _state.dayMods.priceMult;
    if (isGolden) mult *= (1.35 + (_state.dayMods.goldenBonus || 0));
    if (_state.goldSteamerActive) mult *= 2.0;
    if (_state.feverTimer > 0) mult *= 2.0;
    var comboMult = 1 + Math.min(8, _state.combo) * 0.08;
    return Math.max(8, Math.round(base * mult * comboMult));
  }

  function addParticles(x, y, color, count, kind) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (kind === 'steam') ? (20 + Math.random() * 45) : (55 + Math.random() * 140);
      _state.particles.push({
        x: x,
        y: y,
        vx: kind === 'steam' ? (Math.random() - 0.5) * 28 : Math.cos(ang) * spd,
        vy: kind === 'steam' ? (-35 - Math.random() * 45) : (Math.sin(ang) * spd - 45),
        size: kind === 'steam' ? (7 + Math.random() * 9) : (3 + Math.random() * 5),
        color: color,
        kind: kind || 'spark',
        life: 0,
        maxLife: kind === 'steam' ? (0.65 + Math.random() * 0.45) : (0.35 + Math.random() * 0.35)
      });
    }
  }

  function addFloatText(x, y, text, color, size) {
    _state.floatTexts.push({
      x: x,
      y: y,
      vy: -54,
      text: text,
      color: color || '#FFE066',
      size: size || 20,
      life: 0,
      maxLife: 0.95
    });
  }

  function spawnFlyingCoins(fromX, fromY, count) {
    var w = AIGCUtils.Layout.w || 414;
    var h = AIGCUtils.Layout.h || 896;
    var layout = AIGCUtils.GameLayout.compute(w, h, AIGCUtils.Layout.safeTop || 0);
    var tx = layout.cashboxTarget.x;
    var ty = layout.cashboxTarget.y;
    for (var i = 0; i < count; i++) {
      _state.flyingCoins.push({
        sx: fromX + (Math.random() - 0.5) * 22,
        sy: fromY + (Math.random() - 0.5) * 14,
        tx: tx,
        ty: ty,
        t: -i * 0.045,
        dur: 0.42 + Math.random() * 0.14
      });
    }
  }

  function checkShopTierUp() {
    var tiers = AIGCUtils.Config.SHOP_TIERS;
    var rev = _state.save.lifetimeRevenue;
    var targetTier = 1;
    for (var i = 0; i < tiers.length; i++) {
      if (rev >= tiers[i].unlockRevenue) targetTier = tiers[i].tier;
    }
    if (targetTier > _state.save.shopTier) {
      _state.save.shopTier = targetTier;
      var cfg = getTierConfig(targetTier);
      _state.tierBanner = {
        tier: targetTier,
        name: cfg.name,
        timer: 3.4
      };
      _state.reputation = clamp(_state.reputation + 6, 0, 100);
      if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('heavy');
      persist();
    }
  }

  function earnRevenue(amount, fxX, fxY, labelText) {
    var amt = Math.max(1, Math.round(amount));
    _state.dayRevenue += amt;
    _state.save.bankRevenue += amt;
    _state.save.lifetimeRevenue += amt;
    if (_state.dayRevenue > _state.save.bestDayRevenue) {
      _state.save.bestDayRevenue = _state.dayRevenue;
    }
    _state.cashboxBounce = 1.0;
    addFloatText(fxX, fxY, labelText || ('+' + amt), '#FFE066', amt >= 80 ? 25 : 21);
    spawnFlyingCoins(fxX, fxY, Math.min(8, Math.max(2, Math.floor(amt / 18))));
    checkShopTierUp();
    persist();
  }

  function spawnCustomer() {
    var emptySlots = [];
    for (var i = 0; i < 3; i++) {
      if (!_state.customers[i]) emptySlots.push(i);
    }
    if (emptySlots.length === 0) return false;

    var slotIdx = emptySlots[Math.floor(Math.random() * emptySlots.length)];
    var templates = AIGCUtils.Config.CUSTOMERS;
    var tpl = templates[Math.floor(Math.random() * templates.length)];

    var maxItems = _state.dayCfg.maxItems;
    var count = 1;
    if (_state.inRushHour || Math.random() < 0.58) {
      count = Math.min(maxItems, 2 + (Math.random() < 0.34 ? 1 : 0));
    }

    var dishes = AIGCUtils.Config.DISHES;
    var items = [];
    for (var k = 0; k < count; k++) {
      var pickFav = Math.random() < 0.65 && tpl.fav && tpl.fav.length > 0;
      var dishId = pickFav
        ? tpl.fav[Math.floor(Math.random() * tpl.fav.length)]
        : dishes[Math.floor(Math.random() * dishes.length)].id;
      items.push({ dishId: dishId, served: false });
    }

    var patienceMult = _state.dayCfg.patienceScale * (1 + (_state.dayMods.patienceBonus || 0));
    var maxP = tpl.patience * clamp(patienceMult, 0.68, 1.35);

    _state.customers[slotIdx] = {
      uid: uid(),
      tpl: tpl,
      items: items,
      patience: maxP,
      maxPatience: maxP,
      enterAnim: 0,
      happyFlash: 0,
      redFace: false
    };
    return true;
  }

  function findCustomerNeeding(dishId) {
    var bestIdx = -1;
    var lowestPatience = 999;
    for (var i = 0; i < 3; i++) {
      var c = _state.customers[i];
      if (!c) continue;
      for (var j = 0; j < c.items.length; j++) {
        if (!c.items[j].served && c.items[j].dishId === dishId) {
          var ratio = c.patience / c.maxPatience;
          if (ratio < lowestPatience) {
            lowestPatience = ratio;
            bestIdx = i;
          }
          break;
        }
      }
    }
    return bestIdx;
  }

  function deliverDishToCustomer(dishId, isGolden, fromX, fromY) {
    var slotIdx = findCustomerNeeding(dishId);
    if (slotIdx < 0) return false;
    var cust = _state.customers[slotIdx];
    var servedItem = null;
    for (var j = 0; j < cust.items.length; j++) {
      if (!cust.items[j].served && cust.items[j].dishId === dishId) {
        cust.items[j].served = true;
        servedItem = cust.items[j];
        break;
      }
    }
    if (!servedItem) return false;

    var w = AIGCUtils.Layout.w || 414;
    var h = AIGCUtils.Layout.h || 896;
    var layout = AIGCUtils.GameLayout.compute(w, h, AIGCUtils.Layout.safeTop || 0);
    var slot = layout.customerSlots[slotIdx];

    _state.flyingDishes.push({
      dishId: dishId,
      sx: fromX,
      sy: fromY,
      tx: slot.cx,
      ty: slot.cy - 10,
      t: 0,
      dur: 0.24
    });

    var wasRedFace = cust.redFace;
    cust.happyFlash = 1.0;
    cust.patience = Math.min(cust.maxPatience, cust.patience + 2.8);
    cust.redFace = (cust.patience / cust.maxPatience) < 0.32;

    _state.combo += 1;
    _state.comboTimer = 4.6;
    if (_state.combo > _state.bestDayCombo) _state.bestDayCombo = _state.combo;
    if (_state.combo > _state.save.meta.bestCombo) _state.save.meta.bestCombo = _state.combo;

    var price = getDishPrice(dishId, isGolden);
    var allDone = true;
    for (var k = 0; k < cust.items.length; k++) {
      if (!cust.items[k].served) {
        allDone = false;
        break;
      }
    }

    var tip = 0;
    if (allDone) {
      tip = cust.tpl.tipBonus + Math.round((cust.patience / cust.maxPatience) * 10);
      if (wasRedFace) tip += 10;
      _state.dayServed += 1;
      _state.save.totalServed += 1;
      _state.reputation = clamp(_state.reputation + (isGolden ? 1.4 : 0.8), 0, 100);
      if (_state.guideStep > 0) _state.guideStep = 0;
      _state.customers[slotIdx] = null;
      addParticles(slot.cx, slot.cy, '#FFD95A', 14, 'spark');
    }

    var totalGain = price + tip;
    var label = isGolden ? ('金黄 +' + totalGain) : ('+' + totalGain);
    if (wasRedFace && allDone) label = '稳住街坊 +' + totalGain;
    earnRevenue(totalGain, slot.cx, slot.cy - 22, label);

    if (isGolden) {
      _state.dayPerfects += 1;
      _state.hitstopTimer = 0.04;
      _state.shakeTimer = 0.14;
      _state.shakeAmp = 4.2;
      addParticles(fromX, fromY, '#FFD95A', 12, 'spark');
      if (AIGCUtils.Audio) AIGCUtils.Audio.playGoldenCrisp();
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
      if (_state.dayPerfects >= 5) unlockRecipe('gold_double_fry');
    } else {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playCoin(_state.combo);
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');
    }

    // Charge Rush Fever
    if (_state.feverTimer <= 0) {
      var griddleBonus = (_state.save.upgrades.griddle_pro || 0) * 3;
      _state.feverCharge = Math.min(100, _state.feverCharge + (isGolden ? 24 : 15) + griddleBonus);
      if (_state.feverCharge >= 100) {
        activateFever(8.5);
      }
    }
    return true;
  }

  function activateFever(seconds) {
    _state.feverCharge = 100;
    _state.feverTimer = Math.max(_state.feverTimer, seconds || 8.5);
    _state.shakeTimer = 0.24;
    _state.shakeAmp = 6;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playFever();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('heavy');
    var w = AIGCUtils.Layout.w || 414;
    addFloatText(w * 0.5, 290, '早高峰暴走! 营业额翻倍!', '#FFD95A', 24);
  }

  function tapStation(idx) {
    if (!_state || _state.mode !== 'playing') return;
    var st = _state.stations[idx];
    if (!st) return;

    var w = AIGCUtils.Layout.w || 414;
    var h = AIGCUtils.Layout.h || 896;
    var layout = AIGCUtils.GameLayout.compute(w, h, AIGCUtils.Layout.safeTop || 0);
    var rect = layout.stations[idx];
    st.squash = 1.0;

    // 1. Burnt -> clear quickly
    if (st.mode === 'burnt') {
      st.mode = 'idle';
      st.progress = 0;
      addParticles(rect.cx, rect.cy, '#7A6860', 10, 'steam');
      addFloatText(rect.cx, rect.cy - 18, '清理重做', '#FF9F7A', 16);
      if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
      return;
    }

    // 2. If station already has stock, deliver immediately!
    if (st.stock > 0) {
      if (deliverDishToCustomer(st.id, false, rect.cx, rect.cy)) {
        st.stock -= 1;
        st.flash = 1.0;
        return;
      }
    }

    // 3. Idle -> start cooking/pouring
    if (st.mode === 'idle') {
      st.mode = 'cooking';
      st.progress = 0.08;
      if (st.id === 'youtiao' || st.id === 'egg') {
        if (AIGCUtils.Audio) AIGCUtils.Audio.playSizzle();
        addParticles(rect.cx, rect.cy, '#FFD166', 6, 'spark');
      } else if (st.id === 'baozi') {
        if (AIGCUtils.Audio) AIGCUtils.Audio.playSteam();
        addParticles(rect.cx, rect.cy - 10, 'rgba(255,250,240,0.85)', 7, 'steam');
      } else {
        if (AIGCUtils.Audio) AIGCUtils.Audio.playPour();
      }
      return;
    }

    // 4. Cooking -> check golden / ready window, or boost progress by tapping
    if (st.mode === 'cooking') {
      var d = st.dish;
      var inGolden = st.progress >= d.goldenStart && st.progress <= d.goldenEnd;
      var isReady = st.progress >= d.goldenStart;
      if (isReady) {
        var served = deliverDishToCustomer(st.id, inGolden, rect.cx, rect.cy);
        if (served) {
          st.mode = st.id === 'baozi' ? 'cooking' : 'idle';
          st.progress = 0;
          st.flash = 1.0;
        } else if (st.stock < d.maxStock) {
          st.stock += 1;
          st.mode = 'idle';
          st.progress = 0;
          addFloatText(rect.cx, rect.cy - 16, '出锅备餐+1', '#FFF3D6', 16);
          if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
        } else {
          addFloatText(rect.cx, rect.cy - 16, '备餐已满', '#F6C265', 15);
        }
      } else {
        // Fan fire / speed up cooking!
        st.progress = Math.min(d.goldenStart + 0.05, st.progress + 0.24);
        addParticles(rect.cx, rect.cy - 6, '#FFF5E1', 5, 'steam');
        if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
      }
    }
  }

  function runAutoHelpers(dt) {
    var ups = _state.save.upgrades;
    var auntieActive = _state.speedAuntieTimer > 0;
    var cashierLv = ups.cashier_auntie || 0;
    var w = AIGCUtils.Layout.w || 414;
    var h = AIGCUtils.Layout.h || 896;
    var layout = AIGCUtils.GameLayout.compute(w, h, AIGCUtils.Layout.safeTop || 0);

    // Auto-start baozi steamer & soymilk if upgraded
    for (var i = 0; i < _state.stations.length; i++) {
      var st = _state.stations[i];
      if (st.id === 'baozi' && ups.steamer_auto > 0 && st.mode === 'idle' && st.stock < st.dish.maxStock) {
        st.mode = 'cooking';
        st.progress = 0.1;
      }
      if (st.id === 'soymilk' && ups.soymilk_pro > 0 && st.mode === 'idle' && st.stock < st.dish.maxStock) {
        st.mode = 'cooking';
        st.progress = 0.15;
      }
      if (auntieActive && st.mode === 'idle' && st.stock < st.dish.maxStock) {
        st.mode = 'cooking';
        st.progress = 0.22;
      }
    }

    // Auto-deliver from stock or golden window when Speed Auntie or Cashier Auntie is active
    _state.speedAuntieActionCd -= dt;
    var actInterval = auntieActive ? 0.34 : (cashierLv > 0 ? Math.max(0.75, 1.85 - cashierLv * 0.38) : 99);
    if (_state.speedAuntieActionCd <= 0 && (auntieActive || cashierLv > 0)) {
      _state.speedAuntieActionCd = actInterval;
      for (var s = 0; s < _state.stations.length; s++) {
        var station = _state.stations[s];
        var rect = layout.stations[s];
        if (station.mode === 'burnt' && auntieActive) {
          station.mode = 'idle';
          station.progress = 0;
          continue;
        }
        if (station.stock > 0 && findCustomerNeeding(station.id) >= 0) {
          if (deliverDishToCustomer(station.id, auntieActive, rect.cx, rect.cy)) {
            station.stock -= 1;
            station.squash = 0.7;
            break;
          }
        }
        if (station.mode === 'cooking' && station.progress >= station.dish.goldenStart) {
          if (findCustomerNeeding(station.id) >= 0) {
            if (deliverDishToCustomer(station.id, true, rect.cx, rect.cy)) {
              station.mode = 'idle';
              station.progress = 0;
              station.squash = 0.8;
              break;
            }
          } else if (auntieActive && station.progress >= 0.92 && station.stock < station.dish.maxStock) {
            station.stock += 1;
            station.mode = 'idle';
            station.progress = 0;
          }
        }
      }
    }
  }

  function finishShift() {
    if (AIGCUtils.Platform) AIGCUtils.Platform.stopShiftRecording();

    // Overnight freshness loss & owner energy drain (mitigated by automation!)
    var ups = _state.save.upgrades;
    var freshLoss = Math.max(3, 13 - (ups.proofer_box || 0) * 3 - (ups.soymilk_pro || 0) * 2);
    var energyDrain = Math.max(3, 14 - (ups.cashier_auntie || 0) * 4 - (ups.steamer_auto || 0) * 2);

    _state.freshness = clamp(_state.freshness - freshLoss, 0, 100);
    _state.energy = clamp(_state.energy - energyDrain, 0, 100);

    // Boss exam evaluation if today is a Boss Day
    var boss = _state.activeBossExam;
    if (boss) {
      if (boss.fee > 0) {
        _state.save.bankRevenue -= boss.fee;
      }
      var passed = _state.dayRevenue >= boss.targetRevenue || _state.save.bankRevenue >= 0;
      if (passed) {
        _state.bossPassedCount += 1;
        if (boss.passReward) {
          if (boss.passReward.reputation) _state.reputation = clamp(_state.reputation + boss.passReward.reputation, 0, 100);
          if (boss.passReward.freshness) _state.freshness = clamp(_state.freshness + boss.passReward.freshness, 0, 100);
          if (boss.passReward.energy) _state.energy = clamp(_state.energy + boss.passReward.energy, 0, 100);
          if (boss.passReward.funds) {
            _state.save.bankRevenue += boss.passReward.funds;
            _state.save.lifetimeRevenue += boss.passReward.funds;
          }
        }
      } else {
        _state.reputation = clamp(_state.reputation - 6, 0, 100);
      }
      _state.lastBossOutcome = {
        passed: passed,
        title: boss.title,
        fee: boss.fee,
        target: boss.targetRevenue,
        text: passed ? boss.passText : boss.failText
      };
    } else {
      _state.lastBossOutcome = null;
    }

    _state.lastOvernightSummary = {
      freshLoss: freshLoss,
      energyDrain: energyDrain
    };

    checkShopTierUp();
    persist();

    _state.mode = 'settlement';
    _state.modalOpenedAt = AIGCUtils._now();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
  }

  function update(dt) {
    if (!_state) return;
    var safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    _state.clockTime += safeDt;

    if (_state.shakeTimer > 0) _state.shakeTimer = Math.max(0, _state.shakeTimer - safeDt);
    if (_state.cashboxBounce > 0) _state.cashboxBounce = Math.max(0, _state.cashboxBounce - safeDt * 4.5);
    if (_state.tierBanner) {
      _state.tierBanner.timer -= safeDt;
      if (_state.tierBanner.timer <= 0) _state.tierBanner = null;
    }

    // Update particles / flying items / float texts smoothly
    for (var p = _state.particles.length - 1; p >= 0; p--) {
      var pt = _state.particles[p];
      pt.life += safeDt;
      pt.x += pt.vx * safeDt;
      pt.y += pt.vy * safeDt;
      if (pt.kind !== 'steam') pt.vy += 260 * safeDt;
      if (pt.life >= pt.maxLife) _state.particles.splice(p, 1);
    }
    for (var fc = _state.flyingCoins.length - 1; fc >= 0; fc--) {
      var coin = _state.flyingCoins[fc];
      coin.t += safeDt / coin.dur;
      if (coin.t >= 1) {
        _state.cashboxBounce = 0.85;
        _state.flyingCoins.splice(fc, 1);
      }
    }
    for (var fd = _state.flyingDishes.length - 1; fd >= 0; fd--) {
      var fdish = _state.flyingDishes[fd];
      fdish.t += safeDt / fdish.dur;
      if (fdish.t >= 1) _state.flyingDishes.splice(fd, 1);
    }
    for (var ft = _state.floatTexts.length - 1; ft >= 0; ft--) {
      var txt = _state.floatTexts[ft];
      txt.life += safeDt;
      txt.y += txt.vy * safeDt;
      txt.vy *= 0.94;
      if (txt.life >= txt.maxLife) _state.floatTexts.splice(ft, 1);
    }

    if (_state.mode !== 'playing') return;
    if (AIGCUtils.Platform && AIGCUtils.Platform.getRewardPreview()) return;

    if (_state.hitstopTimer > 0) {
      _state.hitstopTimer -= safeDt;
      return;
    }

    _state.elapsed += safeDt;
    _state.shiftProgress = clamp(_state.elapsed / _state.dayCfg.duration, 0, 1);

    // 07:30 AM Rush Hour Trigger
    if (!_state.inRushHour && _state.shiftProgress >= 0.625) {
      _state.inRushHour = true;
      _state.rushBannerTimer = 3.2;
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFever();
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
    }
    if (_state.rushBannerTimer > 0) _state.rushBannerTimer -= safeDt;

    // Fever timer + coin rain
    if (_state.feverTimer > 0) {
      _state.feverTimer = Math.max(0, _state.feverTimer - safeDt);
      _state.feverCharge = (_state.feverTimer / 8.5) * 100;
      _state.coinRainTimer -= safeDt;
      if (_state.coinRainTimer <= 0) {
        _state.coinRainTimer = 0.14;
        var rw = AIGCUtils.Layout.w || 414;
        addParticles(30 + Math.random() * (rw - 60), 150, '#FFD95A', 2, 'spark');
      }
    }

    // Speed Auntie timer
    if (_state.speedAuntieTimer > 0) {
      _state.speedAuntieTimer = Math.max(0, _state.speedAuntieTimer - safeDt);
    }

    // Combo decay
    if (_state.combo > 0) {
      _state.comboTimer -= safeDt;
      if (_state.comboTimer <= 0) _state.combo = 0;
    }

    // Spawn customers (affected by reputation!)
    _state.spawnTimer -= safeDt;
    if (_state.spawnTimer <= 0) {
      spawnCustomer();
      var baseInt = _state.inRushHour ? _state.dayCfg.rushSpawnInterval : _state.dayCfg.spawnInterval;
      if (_state.reputation >= 75) baseInt *= 0.85;
      else if (_state.reputation < 25) baseInt *= 1.38;
      if (_state.dayMods.rushBonus) baseInt /= _state.dayMods.rushBonus;
      _state.spawnTimer = clamp(baseInt, 0.9, 4.5);
    }

    // Update customers & Red-Face rage warning
    for (var ci = 0; ci < 3; ci++) {
      var cust = _state.customers[ci];
      if (!cust) continue;
      cust.enterAnim = Math.min(1, cust.enterAnim + safeDt * 5.2);
      if (cust.happyFlash > 0) cust.happyFlash = Math.max(0, cust.happyFlash - safeDt * 3);
      var drainRate = _state.inRushHour ? 1.15 : 1.0;
      if (_state.feverTimer > 0) drainRate *= 0.65;
      cust.patience -= safeDt * drainRate;
      cust.redFace = (cust.patience / cust.maxPatience) < 0.32;
      if (cust.patience <= 0) {
        _state.customers[ci] = null;
        _state.combo = 0;
        _state.dayWalkouts += 1;
        _state.reputation = clamp(_state.reputation - (cust.tpl.repWeight === 2 ? 4 : 2), 0, 100);
        if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
        var lw = AIGCUtils.Layout.w || 414;
        var lh = AIGCUtils.Layout.h || 896;
        var lout = AIGCUtils.GameLayout.compute(lw, lh, AIGCUtils.Layout.safeTop || 0);
        addFloatText(lout.customerSlots[ci].cx, lout.customerSlots[ci].y + 10, '红温走人! 口碑↓', '#FF6B6B', 15);
      }
    }

    // Update 4 cooking stations
    for (var si = 0; si < _state.stations.length; si++) {
      var st = _state.stations[si];
      if (st.squash > 0) st.squash = Math.max(0, st.squash - safeDt * 6);
      if (st.flash > 0) st.flash = Math.max(0, st.flash - safeDt * 3.5);

      if (st.mode === 'cooking') {
        var speed = getCookSpeedMult(st.id);
        st.progress += (safeDt * speed) / st.dish.cookTime;

        if (st.progress >= st.dish.goldenStart && st.progress <= st.dish.goldenEnd) {
          st.goldenPulse += safeDt * 12;
        }

        // Auto-stock safe items (baozi / soymilk) at 100%
        if (st.dish.burnLimit > 10 && st.progress >= 1.0) {
          if (st.stock < st.dish.maxStock) {
            st.stock += 1;
          }
          st.mode = 'idle';
          st.progress = 0;
        } else if (st.progress >= st.dish.burnLimit) {
          if (_state.speedAuntieTimer > 0) {
            st.progress = st.dish.goldenEnd - 0.04;
          } else {
            st.mode = 'burnt';
            _state.combo = 0;
            _state.freshness = clamp(_state.freshness - 2, 0, 100);
            if (AIGCUtils.Audio) AIGCUtils.Audio.playBurn();
            if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
          }
        }
      }
    }

    runAutoHelpers(safeDt);

    // 09:00 AM Shift Close
    if (_state.shiftProgress >= 1.0) {
      finishShift();
    }
  }

  function nextDay() {
    if (!_state) return;
    if (_state.save.day >= 25) {
      openFinalEnding();
      return;
    }
    var nextD = clamp(_state.save.day + 1, 1, 25);
    prepareDayShift(nextD, false, false);
  }

  function openFinalEnding() {
    var report = AIGCUtils.EndingsData.evaluateEnding(_state);
    _state.lastEndReport = report;
    unlockEnding(report.ending.id);
    _state.mode = 'ending';
    _state.modalOpenedAt = AIGCUtils._now();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playEndingFanfare();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('heavy');
  }

  function startNewRun() {
    var fresh = AIGCUtils.Storage.resetRunKeepMeta(_state.save);
    _state.save = fresh;
    _state.freshness = fresh.freshness;
    _state.reputation = fresh.reputation;
    _state.energy = fresh.energy;
    _state.conscience = fresh.conscience;
    _state.hospitalCount = 0;
    _state.bossPassedCount = 0;
    _state.storyFlags = {};
    _state.usedEventIds = [];
    _state.arcHistory = [];
    _state.dayMods = {};
    _state.nextDayMods = {};
    _state.lastEndReport = null;
    prepareDayShift(1, false, true);
    if (AIGCUtils.Platform) AIGCUtils.Platform.showToast('开启二刷早市传奇！已解锁图鉴与结局已保留', 2400);
  }

  function replayDay() {
    prepareDayShift(_state.save.day, false, true);
  }

  function buyUpgrade(upgradeId) {
    if (!_state) return false;
    var list = AIGCUtils.Config.UPGRADES;
    var cfg = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === upgradeId) {
        cfg = list[i];
        break;
      }
    }
    if (!cfg) return false;
    var lv = _state.save.upgrades[upgradeId] || 0;
    if (lv >= cfg.maxLevel) {
      if (AIGCUtils.Platform) AIGCUtils.Platform.showToast('该设备已达满级！', 1600);
      return false;
    }
    var cost = cfg.costs[lv];
    if (_state.save.bankRevenue < cost) {
      if (AIGCUtils.Platform) AIGCUtils.Platform.showToast('资金不足，需要 ' + cost + ' 营业额', 1600);
      return false;
    }
    _state.save.bankRevenue -= cost;
    _state.save.upgrades[upgradeId] = lv + 1;
    if (upgradeId === 'cashier_auntie' || upgradeId === 'steamer_auto') {
      _state.energy = clamp(_state.energy + 12, 0, 100);
    }
    if (upgradeId === 'proofer_box' || upgradeId === 'soymilk_pro') {
      _state.freshness = clamp(_state.freshness + 12, 0, 100);
    }
    persist();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
    if (AIGCUtils.Platform) {
      AIGCUtils.Platform.vibrate('medium');
      AIGCUtils.Platform.showToast('升级成功：' + cfg.name + ' Lv.' + (lv + 1), 2000);
    }
    return true;
  }

  function buyPrepBoost(kind) {
    if (!_state) return false;
    if (kind === 'fresh') {
      if (_state.save.bankRevenue < 60) {
        if (AIGCUtils.Platform) AIGCUtils.Platform.showToast('资金不足 60，无法采购头锅鲜货', 1600);
        return false;
      }
      _state.save.bankRevenue -= 60;
      _state.freshness = clamp(_state.freshness + 28, 0, 100);
      persist();
      if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
      if (AIGCUtils.Platform) AIGCUtils.Platform.showToast('鲜货补齐！鲜度库存 +28', 1800);
      return true;
    }
    if (kind === 'rest') {
      if (_state.save.bankRevenue < 55) {
        if (AIGCUtils.Platform) AIGCUtils.Platform.showToast('资金不足 55，暂无法理疗回血', 1600);
        return false;
      }
      _state.save.bankRevenue -= 55;
      _state.energy = clamp(_state.energy + 28, 0, 100);
      persist();
      if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
      if (AIGCUtils.Platform) AIGCUtils.Platform.showToast('理疗回血！老板精力 +28', 1800);
      return true;
    }
    return false;
  }

  function triggerRewardSpot(spotId) {
    if (!_state || !AIGCUtils.Platform) return;
    var w = AIGCUtils.Layout.w || 414;

    if (spotId === 'speed_auntie') {
      AIGCUtils.Platform.requestReward(
        'speed_auntie',
        '▶ 雇手速大姨顶班 60 秒',
        '手速大姨零失误自动金黄出餐并帮老板回 12 点精力',
        function () {
          _state.speedAuntieTimer = 60;
          _state.energy = clamp(_state.energy + 12, 0, 100);
          if (_state.mode === 'group_event') _state.mode = 'playing';
          if (AIGCUtils.Audio) AIGCUtils.Audio.playFever();
          AIGCUtils.Platform.showToast('手速大姨已上岗！60秒零失误自动出餐', 2400);
          addFloatText(w * 0.5, 290, '手速大姨顶班 60s!', '#2ECC71', 22);
          persist();
        },
        function () {}
      );
    } else if (spotId === 'gold_steamer') {
      AIGCUtils.Platform.requestReward(
        'gold_steamer',
        '▶ 黄金大蒸箱+现磨机满级体验',
        '本局全厨出餐速度 ×2 且所有早点单价直接翻倍',
        function () {
          _state.goldSteamerActive = true;
          _state.freshness = clamp(_state.freshness + 15, 0, 100);
          if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
          AIGCUtils.Platform.showToast('黄金大蒸箱已启用！速度与单价 ×2', 2400);
          addFloatText(w * 0.5, 290, '黄金蒸箱 速度单价×2!', '#FFD95A', 22);
          persist();
        },
        function () {}
      );
    } else if (spotId === 'group_order') {
      var rewardAmt = _state.dayCfg.groupReward;
      AIGCUtils.Platform.requestReward(
        'group_order',
        '▶ 工地急单现结救场',
        '立刻交付工地大单现结 +' + rewardAmt + ' 资金，并触发 10 秒暴走金币雨',
        function () {
          _state.groupOrderCount += 1;
          if (_state.mode === 'group_event') _state.mode = 'playing';
          earnRevenue(rewardAmt, w * 0.5, 310, '工地现结 +' + rewardAmt);
          activateFever(10.0);
          AIGCUtils.Platform.showToast('工地急单现结入账 +' + rewardAmt + '！', 2400);
        },
        function () {
          if (_state.mode === 'group_event') _state.mode = 'playing';
        }
      );
    } else if (spotId === 'double_settle') {
      if (_state.dayDoubleClaimed) {
        AIGCUtils.Platform.showToast('本日双倍营收已领取', 1600);
        return;
      }
      var bonus = Math.max(80, _state.dayRevenue);
      AIGCUtils.Platform.requestReward(
        'double_settle',
        '▶ 早市收摊营业额双倍',
        '额外再领 +' + bonus + ' 营业额入账，轻松升级自动厨具',
        function () {
          _state.dayDoubleClaimed = true;
          _state.dayRevenue += bonus;
          _state.save.bankRevenue += bonus;
          _state.save.lifetimeRevenue += bonus;
          if (_state.dayRevenue > _state.save.bestDayRevenue) {
            _state.save.bestDayRevenue = _state.dayRevenue;
          }
          checkShopTierUp();
          persist();
          if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
          AIGCUtils.Platform.showToast('收摊营业额双倍入账！+' + bonus, 2400);
        },
        function () {}
      );
    }
  }

  function openUpgradeModal() {
    _state.prevModeBeforeOverlay = (_state.mode === 'settlement' || _state.mode === 'ending') ? _state.mode : 'playing';
    _state.mode = 'upgrade';
    _state.modalOpenedAt = AIGCUtils._now();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function openCodexModal(tab) {
    _state.prevModeBeforeOverlay = (_state.mode === 'settlement' || _state.mode === 'ending' || _state.mode === 'paused') ? _state.mode : 'playing';
    if (tab) _state.codexTab = tab;
    _state.mode = 'codex';
    _state.modalOpenedAt = AIGCUtils._now();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function setCodexTab(tab) {
    _state.codexTab = tab || 'recipes';
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function openGroupOrderEvent() {
    _state.mode = 'group_event';
    _state.modalOpenedAt = AIGCUtils._now();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function closeModal() {
    if (_state.mode === 'upgrade' || _state.mode === 'codex') {
      _state.mode = _state.prevModeBeforeOverlay || 'playing';
    } else if (_state.mode === 'group_event' || _state.mode === 'paused') {
      _state.mode = 'playing';
    }
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function togglePause() {
    if (_state.mode === 'playing') {
      _state.mode = 'paused';
      _state.modalOpenedAt = AIGCUtils._now();
    } else if (_state.mode === 'paused') {
      _state.mode = 'playing';
    }
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function toggleMute() {
    _state.save.meta.muted = !_state.save.meta.muted;
    if (AIGCUtils.Audio) AIGCUtils.Audio.setMuted(_state.save.meta.muted);
    persist();
  }

  function dismissSplash() {
    if (_state && _state.mode === 'splash') {
      beginShiftNow(false);
    }
  }

  function canActivateSecondaryBtn() {
    return (AIGCUtils._now() - _state.modalOpenedAt) >= 800;
  }

  function formatMorningClock(progress) {
    var totalMin = Math.floor(clamp(progress || 0, 0, 1) * 240); // 05:00 -> 09:00
    var hh = 5 + Math.floor(totalMin / 60);
    var mm = totalMin % 60;
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  AIGCUtils.Game = {
    init: init,
    update: update,
    tapStation: tapStation,
    selectEventChoice: selectEventChoice,
    confirmEventResult: confirmEventResult,
    startBossShift: startBossShift,
    nextDay: nextDay,
    openFinalEnding: openFinalEnding,
    startNewRun: startNewRun,
    replayDay: replayDay,
    buyUpgrade: buyUpgrade,
    buyPrepBoost: buyPrepBoost,
    triggerRewardSpot: triggerRewardSpot,
    openUpgradeModal: openUpgradeModal,
    openCodexModal: openCodexModal,
    setCodexTab: setCodexTab,
    openGroupOrderEvent: openGroupOrderEvent,
    closeModal: closeModal,
    togglePause: togglePause,
    toggleMute: toggleMute,
    dismissSplash: dismissSplash,
    canActivateSecondaryBtn: canActivateSecondaryBtn,
    formatMorningClock: formatMorningClock,
    getTierConfig: getTierConfig,
    getState: function () { return _state; }
  };
})();
