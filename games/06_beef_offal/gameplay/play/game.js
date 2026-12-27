(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _state = null;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function createState() {
    var save = AIGCUtils.Storage.load();
    if (AIGCUtils.Audio) AIGCUtils.Audio.setMuted(save.muted);

    var r = save.run || AIGCUtils.Storage.defaultRun();
    var tier = AIGCUtils.Config.getTierForTotal(r.totalRevenue || 0);

    return {
      scene: 'menu',        // 'menu' | 'morning' | 'playing' | 'day_end' | 'ending'
      overlay: null,        // null | 'pause' | 'story' | 'boss' | 'codex' | 'event'
      codexTab: 'endings',  // 'endings' | 'recipes'
      save: save,

      // 四维状态 + 深度创业维度
      day: r.day || 1,
      dayConfig: AIGCUtils.Config.getDayConfig(r.day || 1),
      funds: r.funds,
      totalRevenue: r.totalRevenue,
      stock: r.stock,
      stockQuality: r.stockQuality || 'fresh',
      reputation: r.reputation,
      stamina: r.stamina,
      conscience: r.conscience,
      brothAge: r.brothAge,
      shopTier: tier.id,
      upgrades: {
        pot: r.upgrades.pot || 0,
        auntie: r.upgrades.auntie || 0,
        speaker: r.upgrades.speaker || 0,
        broth: r.upgrades.broth || 0
      },
      storyFlags: Object.assign({}, r.storyFlags || {}),
      usedEventIds: (r.usedEventIds || []).slice(),
      bossResults: Object.assign({}, r.bossResults || {}),
      highCombo: r.highCombo || 0,
      totalBowlsServed: r.totalBowlsServed || 0,
      bestRunDayRevenue: r.bestRunDayRevenue || 0,

      // 清晨备货选择
      morningProcId: 'fresh',
      morningBrothId: 'simmer',
      morningApplied: false,

      // 当日营业状态
      elapsed: 0,
      dayDuration: 35,
      dayRevenue: 0,
      dayBowls: 0,
      dayLost: 0,
      dayDoubled: false,
      dayOvernightLoss: 0,
      dayClinicTriggered: false,
      combo: 0,
      comboTimer: 0,
      maxDayCombo: 0,
      customers: [null, null, null],
      nextCustomerUid: 1,
      spawnTimer: 0.25,
      bowl: [],
      hitstopTimer: 0,
      screenShake: 0,
      clock: 0,

      // 激励增益倒计时
      helperTimer: 0,       // 激励1: 金牌切配阿姨60秒
      helperActionCd: 0,
      broth2xActive: false, // 激励2: 祖传老汤瞬时沸腾单价x2
      rushTimer: 0,         // 激励3: 探店大V免费直播客流x3+双倍赏钱
      auntieCd: 1.5,

      // 剧情 / 事件 / 生死考 / 结局状态
      activeStory: null,    // { id, title, body, speaker, mood, choices, arcName, category, isStory }
      activeBoss: null,     // { exam, phase: 'intro'|'result', result }
      currentEvent: null,   // { kind, title, desc, rewardBtn, freeBtn, openedAt }
      eventTriggered: false,
      dayEndOpenedAt: 0,
      endingResult: null,   // { ending, recap, beatPct }
      tierBanner: null,     // { tier, timer, maxTimer }

      // 粒子与动效
      floats: [],
      coins: [],
      snips: [],
      flyingIngs: [],
      sparks: [],
      steam: [],
      bubbles: [],
      toast: null,
      pressAnim: {},
      pausedBySystem: false
    };
  }

  function syncRunToSave() {
    if (!_state) return;
    var tier = AIGCUtils.Config.getTierForTotal(_state.totalRevenue);
    _state.shopTier = tier.id;
    var s = _state.save;
    if (_state.totalRevenue > s.bestTotalRevenue) s.bestTotalRevenue = _state.totalRevenue;
    if (_state.dayRevenue > s.bestDayRevenue) s.bestDayRevenue = _state.dayRevenue;
    if (tier.id > s.maxShopTier) s.maxShopTier = tier.id;
    s.run = {
      active: _state.scene !== 'ending' && _state.scene !== 'menu',
      day: _state.day,
      funds: Math.max(0, Math.floor(_state.funds)),
      totalRevenue: Math.max(0, Math.floor(_state.totalRevenue)),
      stock: clamp(Math.floor(_state.stock), 0, 120),
      stockQuality: _state.stockQuality,
      reputation: clamp(Math.floor(_state.reputation), 0, 100),
      stamina: clamp(Math.floor(_state.stamina), 0, 100),
      conscience: clamp(Math.floor(_state.conscience), 0, 100),
      brothAge: clamp(Math.floor(_state.brothAge), 1, 50),
      highCombo: _state.highCombo,
      totalBowlsServed: _state.totalBowlsServed,
      bestRunDayRevenue: Math.max(_state.bestRunDayRevenue, _state.dayRevenue),
      upgrades: Object.assign({}, _state.upgrades),
      storyFlags: Object.assign({}, _state.storyFlags),
      usedEventIds: _state.usedEventIds.slice(),
      bossResults: Object.assign({}, _state.bossResults)
    };
    AIGCUtils.Storage.save(s);
  }

  function unlockRecipe(recipeId) {
    if (!recipeId || !_state) return;
    var list = _state.save.unlockedRecipes;
    if (list.indexOf(recipeId) === -1) {
      list.push(recipeId);
      AIGCUtils.Storage.save(_state.save);
    }
  }

  function unlockEnding(endingId) {
    if (!endingId || !_state) return;
    var list = _state.save.unlockedEndings;
    if (list.indexOf(endingId) === -1) {
      list.push(endingId);
      AIGCUtils.Storage.save(_state.save);
    }
  }

  function init() {
    if (_state) return _state;
    _state = createState();
    seedAmbientParticles();
    if (AIGCUtils.ArtLoader) AIGCUtils.ArtLoader.init();
    if (AIGCUtils.Platform) {
      AIGCUtils.Platform.init(
        function () {
          if (_state.scene === 'playing' && !_state.overlay) {
            _state.overlay = 'pause';
            _state.pausedBySystem = true;
          }
        },
        function () {}
      );
      checkShortcutReturnGift();
    }
    return _state;
  }

  function checkShortcutReturnGift() {
    try {
      if (!AIGCUtils.Platform || !AIGCUtils.Platform.isFromShortcut()) return;
      var today = new Date().toISOString().slice(0, 10);
      if (_state.save.shortcutGiftDate === today) return;
      _state.save.shortcutGiftDate = today;
      _state.funds += 180;
      _state.totalRevenue += 180;
      syncRunToSave();
      showToast('桌面回访每日礼包 +¥180 流动资金！');
    } catch (e) {}
  }

  function seedAmbientParticles() {
    _state.steam = [];
    for (var i = 0; i < 16; i++) {
      _state.steam.push({
        x: Math.random(),
        y: Math.random(),
        r: 10 + Math.random() * 18,
        speed: 0.16 + Math.random() * 0.22,
        phase: Math.random() * 6.28
      });
    }
    _state.bubbles = [];
    for (var j = 0; j < 20; j++) {
      _state.bubbles.push({
        x: 0.06 + Math.random() * 0.88,
        y: 0.14 + Math.random() * 0.72,
        r: 2.5 + Math.random() * 4.5,
        phase: Math.random() * 6.28,
        speed: 1.8 + Math.random() * 2.2
      });
    }
  }

  function showToast(text) {
    if (!text || !_state) return;
    _state.toast = { text: text, timer: 2.6 };
  }

  function triggerBounce(id) {
    if (!_state) return;
    _state.pressAnim[id] = 0.16;
  }

  function startNewRun() {
    var fresh = AIGCUtils.Storage.defaultRun();
    fresh.active = true;
    _state.day = 1;
    _state.funds = fresh.funds;
    _state.totalRevenue = 0;
    _state.stock = fresh.stock;
    _state.stockQuality = 'fresh';
    _state.reputation = fresh.reputation;
    _state.stamina = fresh.stamina;
    _state.conscience = fresh.conscience;
    _state.brothAge = 1;
    _state.shopTier = 1;
    _state.upgrades = { pot: 0, auntie: 0, speaker: 0, broth: 0 };
    _state.storyFlags = {};
    _state.usedEventIds = [];
    _state.bossResults = {};
    _state.highCombo = 0;
    _state.totalBowlsServed = 0;
    _state.bestRunDayRevenue = 0;
    _state.endingResult = null;
    _state.tierBanner = null;
    syncRunToSave();
    // 第1天直接进入晚市出摊（前15秒零弹窗阻断立刻剪出第一碗收钱！）
    beginNightShift(1);
  }

  function continueOrStart() {
    if (_state.save.run && _state.save.run.active && _state.day > 1 && _state.day <= 25) {
      openMorning(_state.day);
    } else {
      startNewRun();
    }
  }

  function openMorning(dayNum) {
    var d = clamp(dayNum || _state.day || 1, 1, 25);
    _state.day = d;
    _state.dayConfig = AIGCUtils.Config.getDayConfig(d);
    _state.scene = 'morning';
    _state.overlay = null;
    _state.morningApplied = false;

    // 默认推荐最佳可承担方案
    var freshOpt = AIGCUtils.Config.PROCUREMENT_OPTIONS[0];
    var mixedOpt = AIGCUtils.Config.PROCUREMENT_OPTIONS[1];
    var freshCost = AIGCUtils.Config.getProcurementCost(freshOpt, d);
    var mixedCost = AIGCUtils.Config.getProcurementCost(mixedOpt, d);
    if (_state.funds >= freshCost + 55) {
      _state.morningProcId = 'fresh';
    } else if (_state.funds >= mixedCost + 20) {
      _state.morningProcId = 'mixed';
    } else {
      _state.morningProcId = 'frozen';
    }
    _state.morningBrothId = _state.stamina < 35 ? 'rest' : (_state.funds >= 80 ? 'simmer' : 'hold');
    syncRunToSave();
  }

  function selectMorningProc(procId) {
    _state.morningProcId = procId;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
  }

  function selectMorningBroth(brothId) {
    _state.morningBrothId = brothId;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
  }

  function confirmMorningAndOpen() {
    if (_state.morningApplied) return;
    _state.morningApplied = true;

    // 1. 结算采购鲜货/冻货
    var procOpts = AIGCUtils.Config.PROCUREMENT_OPTIONS;
    var proc = procOpts[0];
    for (var i = 0; i < procOpts.length; i++) {
      if (procOpts[i].id === _state.morningProcId) { proc = procOpts[i]; break; }
    }
    var pCost = AIGCUtils.Config.getProcurementCost(proc, _state.day);
    if (_state.funds < pCost) {
      // 资金不足时允许老街坊赊账保底进冻货，绝不死锁
      pCost = Math.min(_state.funds, pCost);
      showToast('资金紧张，屠宰场老梁暂赊部分货款先出摊！');
    }
    _state.funds = Math.max(0, _state.funds - pCost);
    _state.stock = clamp(_state.stock + proc.stockGain, 0, 120);
    _state.stockQuality = proc.id;
    _state.reputation = clamp(_state.reputation + proc.repDelta, 0, 100);
    _state.conscience = clamp(_state.conscience + proc.conscienceDelta, 0, 100);

    // 2. 结算老汤火候与精力
    var brothOpts = AIGCUtils.Config.BROTH_ACTIONS;
    var broth = brothOpts[1];
    for (var j = 0; j < brothOpts.length; j++) {
      if (brothOpts[j].id === _state.morningBrothId) { broth = brothOpts[j]; break; }
    }
    var bCost = Math.min(_state.funds, broth.cost);
    _state.funds = Math.max(0, _state.funds - bCost);
    _state.stamina = clamp(_state.stamina + broth.staminaDelta, 5, 100);
    _state.brothAge = clamp(_state.brothAge + broth.brothAgeDelta, 1, 50);
    _state.reputation = clamp(_state.reputation + broth.repDelta, 0, 100);

    if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
    syncRunToSave();

    // 3. 进入晚市并触发今日剧情暗线或行业深度事件
    beginNightShift(_state.day);
    var storyNode = pickDailyStoryOrEvent(_state.day);
    if (storyNode) {
      _state.activeStory = storyNode;
      _state.overlay = 'story';
    }
  }

  function pickDailyStoryOrEvent(dayNum) {
    if (dayNum <= 1) return null; // Day 1 零弹窗直接爽玩！
    if (AIGCUtils.StoryData) {
      var story = AIGCUtils.StoryData.getStoryNodeForDay(dayNum, _state.storyFlags);
      if (story) return story;
    }
    var pool = (AIGCUtils.IndustryData && AIGCUtils.IndustryData.INDUSTRY_EVENTS) || [];
    var candidates = [];
    for (var i = 0; i < pool.length; i++) {
      var ev = pool[i];
      if (dayNum >= ev.minDay && dayNum <= ev.maxDay && _state.usedEventIds.indexOf(ev.id) === -1) {
        candidates.push(ev);
      }
    }
    if (!candidates.length) {
      for (var j = 0; j < pool.length; j++) {
        if (_state.usedEventIds.indexOf(pool[j].id) === -1) candidates.push(pool[j]);
      }
    }
    if (!candidates.length) return null;
    // 基于天数稳定偏随机抽取，避免重复
    var picked = candidates[(dayNum * 7 + _state.usedEventIds.length * 3) % candidates.length];
    return picked;
  }

  function applyEffects(eff, setFlags, unlockRecipeId) {
    if (eff) {
      if (eff.funds) {
        _state.funds = Math.max(0, _state.funds + eff.funds);
        if (eff.funds > 0) _state.totalRevenue += eff.funds;
      }
      if (eff.totalRevenueBonus) {
        _state.totalRevenue += eff.totalRevenueBonus;
      }
      if (eff.stock) _state.stock = clamp(_state.stock + eff.stock, 0, 120);
      if (eff.stockQuality) _state.stockQuality = eff.stockQuality;
      if (eff.reputation) _state.reputation = clamp(_state.reputation + eff.reputation, 0, 100);
      if (eff.stamina) _state.stamina = clamp(_state.stamina + eff.stamina, 5, 100);
      if (eff.conscience) _state.conscience = clamp(_state.conscience + eff.conscience, 0, 100);
      if (eff.brothAge) _state.brothAge = clamp(_state.brothAge + eff.brothAge, 1, 50);
    }
    if (setFlags) {
      var keys = Object.keys(setFlags);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (k === 'herbsAdd') {
          _state.storyFlags.herbsCount = (_state.storyFlags.herbsCount || 0) + setFlags[k];
        } else {
          _state.storyFlags[k] = setFlags[k];
        }
      }
    }
    if (unlockRecipeId) unlockRecipe(unlockRecipeId);
    checkShopTierUpgrade(null);
    syncRunToSave();
  }

  function chooseStoryOption(choiceIdx) {
    if (!_state.activeStory || _state.overlay !== 'story') return;
    var stNode = _state.activeStory;
    var choice = stNode.choices && stNode.choices[choiceIdx];
    if (!choice) return;

    if (!stNode.isStory && stNode.id && _state.usedEventIds.indexOf(stNode.id) === -1) {
      _state.usedEventIds.push(stNode.id);
    }
    applyEffects(choice.effects, choice.setFlags, choice.unlockRecipe);
    if (choice.toast) showToast(choice.toast);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playStoryChoice();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');

    _state.activeStory = null;
    _state.overlay = null;
  }

  function beginNightShift(dayNum) {
    var d = clamp(dayNum || _state.day || 1, 1, 25);
    _state.day = d;
    _state.dayConfig = AIGCUtils.Config.getDayConfig(d);
    _state.scene = 'playing';
    _state.overlay = null;
    _state.elapsed = 0;
    _state.dayDuration = _state.dayConfig.duration || 35;
    _state.dayRevenue = 0;
    _state.dayBowls = 0;
    _state.dayLost = 0;
    _state.dayDoubled = false;
    _state.dayOvernightLoss = 0;
    _state.dayClinicTriggered = false;
    _state.combo = 0;
    _state.comboTimer = 0;
    _state.maxDayCombo = 0;
    _state.customers = [null, null, null];
    _state.bowl = [];
    _state.spawnTimer = 0.2;
    _state.helperTimer = 0;
    _state.helperActionCd = 0;
    _state.broth2xActive = false;
    _state.rushTimer = 0;
    _state.auntieCd = 1.6;
    _state.eventTriggered = false;
    _state.currentEvent = null;
    _state.hitstopTimer = 0;
    _state.screenShake = 0;
    _state.floats = [];
    _state.coins = [];
    _state.snips = [];
    _state.flyingIngs = [];
    _state.sparks = [];

    if (_state.stock < 12) {
      _state.stock = 24; // 兜底库存防空锅死锁
    }

    // 开局立即站好 2 位食客（第1天第1位固定萝卜+牛肚，3秒即爽爆金字！）
    spawnCustomerInSlot(0, d === 1);
    spawnCustomerInSlot(1, false);
    if (AIGCUtils.Platform) AIGCUtils.Platform.startHighlightRecord();
    syncRunToSave();
  }

  function buildOrder(dayCfg, isTutorialEasy) {
    if (isTutorialEasy) return ['radish', 'tripe'];
    var mains = dayCfg.allowTendon
      ? ['radish', 'tripe', 'lung', 'tendon']
      : ['radish', 'tripe', 'lung'];
    var order = [];
    var targetMainCount = Math.min(dayCfg.maxItems, 2 + (Math.random() < 0.42 ? 1 : 0));
    var pool = mains.slice();
    while (order.length < targetMainCount && pool.length > 0) {
      var pickIdx = Math.floor(Math.random() * pool.length);
      order.push(pool.splice(pickIdx, 1)[0]);
    }
    var r = Math.random();
    if (r < 0.48) {
      order.push('chili');
    } else if (r < 0.80) {
      order.push('scallion');
    } else if (dayCfg.day >= 3) {
      order.push('chili');
      order.push('scallion');
    }
    return order;
  }

  function spawnCustomerInSlot(slotIdx, isFirstEasy) {
    if (_state.customers[slotIdx]) return;
    var cfg = _state.dayConfig;
    var list = AIGCUtils.Config.CUSTOMERS;
    var speakerBonus = _state.upgrades.speaker * 0.04;
    var repBonus = Math.max(0, (_state.reputation - 50) * 0.003);
    var vipChance = cfg.vipRate + speakerBonus + repBonus + (_state.rushTimer > 0 ? 0.35 : 0);
    var tpl;
    if (isFirstEasy) {
      tpl = list[2]; // 慈祥街坊阿婆
    } else if (_state.storyFlags.amingHelped && Math.random() < 0.24) {
      tpl = list[3]; // 夜班骑手兄弟来捧场
    } else if (Math.random() < vipChance) {
      tpl = list[5]; // 探店达人
    } else {
      tpl = list[Math.floor(Math.random() * 5)];
    }

    var order = buildOrder(cfg, isFirstEasy);
    var patienceBase = tpl.patience + Math.min(4, _state.upgrades.pot * 0.6);
    if (_state.rushTimer > 0) patienceBase += 6;

    _state.customers[slotIdx] = {
      uid: _state.nextCustomerUid++,
      slot: slotIdx,
      tpl: tpl,
      order: order,
      patience: patienceBase,
      maxPatience: patienceBase,
      enterAnim: 0,
      happyTimer: 0
    };
  }

  function isOrderSatisfied(order, bowl) {
    if (!order || !bowl || bowl.length < order.length) return false;
    var counts = {};
    for (var i = 0; i < bowl.length; i++) {
      counts[bowl[i]] = (counts[bowl[i]] || 0) + 1;
    }
    for (var j = 0; j < order.length; j++) {
      var id = order[j];
      if (!counts[id]) return false;
      counts[id] -= 1;
    }
    return true;
  }

  function findBestMatchingCustomer(bowl) {
    var bestIdx = -1;
    var lowestPatience = 9999;
    for (var i = 0; i < _state.customers.length; i++) {
      var c = _state.customers[i];
      if (!c) continue;
      if (isOrderSatisfied(c.order, bowl) && c.patience < lowestPatience) {
        lowestPatience = c.patience;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function computeBowlPrice(customer) {
    var map = AIGCUtils.Config.INGREDIENT_MAP;
    var sum = 0;
    for (var i = 0; i < customer.order.length; i++) {
      var ing = map[customer.order[i]];
      if (ing) sum += ing.price;
    }
    var tier = AIGCUtils.Config.getTierForTotal(_state.totalRevenue);
    var brothUpMult = 1 + _state.upgrades.broth * 0.20;
    var brothAgeMult = 1 + Math.min(0.85, (_state.brothAge - 1) * 0.045);
    var qualityMult = _state.stockQuality === 'fresh' ? 1.22 : (_state.stockQuality === 'frozen' ? 0.88 : 1.0);
    var fullRecipeMult = _state.storyFlags.fullRecipe ? 1.30 : 1.0;
    var allianceMult = _state.storyFlags.amingAlliance ? 1.15 : 1.0;
    var repMult = 0.85 + clamp(_state.reputation, 10, 100) * 0.004;
    var potTip = 1 + _state.upgrades.pot * 0.09;
    var comboMult = 1 + Math.min(1.5, _state.combo * 0.14);
    var broth2xMult = _state.broth2xActive ? 2.0 : 1.0;
    var rushMult = _state.rushTimer > 0 ? 2.0 : 1.0;
    var vipMult = customer.tpl.tipMult || 1.0;
    return Math.max(20, Math.round(sum * tier.priceMult * brothUpMult * brothAgeMult * qualityMult * fullRecipeMult * allianceMult * repMult * potTip * comboMult * broth2xMult * rushMult * vipMult));
  }

  function pushFloat(x, y, text, color, scale) {
    _state.floats.push({
      x: x, y: y, vy: -52,
      text: text,
      color: color || '#FFE066',
      scale: scale || 1,
      life: 1.05,
      maxLife: 1.05
    });
  }

  function spawnCoins(fromX, fromY, toX, toY, count) {
    for (var i = 0; i < count; i++) {
      _state.coins.push({
        sx: fromX + (Math.random() - 0.5) * 32,
        sy: fromY + (Math.random() - 0.5) * 18,
        tx: toX, ty: toY,
        t: -i * 0.05, dur: 0.52 + Math.random() * 0.12
      });
    }
  }

  function spawnSparks(cx, cy, count, palette) {
    var cols = palette || ['#FFE066', '#FF6B4A', '#44B569', '#FFF7EA'];
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 70 + Math.random() * 140;
      _state.sparks.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 55,
        r: 2.5 + Math.random() * 3.5,
        color: cols[i % cols.length],
        life: 0.72 + Math.random() * 0.3,
        maxLife: 1.02
      });
    }
  }

  function checkShopTierUpgrade(layout) {
    var newTier = AIGCUtils.Config.getTierForTotal(_state.totalRevenue);
    if (newTier.id > _state.shopTier) {
      _state.shopTier = newTier.id;
      if (newTier.id > _state.save.maxShopTier) _state.save.maxShopTier = newTier.id;
      if (newTier.id >= 5) unlockRecipe('recipe_tier5_flagship');
      _state.tierBanner = { tier: newTier, timer: 3.6, maxTimer: 3.6 };
      if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('heavy');
      if (layout) spawnSparks(layout.w * 0.5, layout.stage.y + 40, 26);
    }
  }

  function serveCustomer(slotIdx, layout, isAuto) {
    var c = _state.customers[slotIdx];
    if (!c) return false;

    _state.combo += 1;
    _state.comboTimer = 5.5;
    if (_state.combo > _state.maxDayCombo) _state.maxDayCombo = _state.combo;
    if (_state.combo > _state.highCombo) _state.highCombo = _state.combo;

    var earned = computeBowlPrice(c);
    _state.dayRevenue += earned;
    _state.dayBowls += 1;
    _state.funds += earned;
    _state.totalRevenue += earned;
    _state.totalBowlsServed += 1;
    _state.stock = Math.max(0, _state.stock - 2);
    if (_state.totalBowlsServed === 1) unlockRecipe('recipe_first_bowl');

    // 老板精力轻微消耗（切配大姨与金牌帮工可免消耗）
    if (!isAuto) {
      var stamDrain = Math.max(0.4, 1.3 - _state.upgrades.auntie * 0.16);
      _state.stamina = Math.max(0, _state.stamina - stamDrain);
    }

    // 鲜货品质小幅滋养口碑
    if (_state.stockQuality === 'fresh' && _state.dayBowls % 4 === 0) {
      _state.reputation = clamp(_state.reputation + 1, 0, 100);
    }

    _state.bowl = [];
    _state.customers[slotIdx] = null;
    _state.hitstopTimer = 0.04; // 40ms 微顿帧爽感
    _state.screenShake = Math.min(7, 2.5 + _state.combo * 0.45);

    if (AIGCUtils.Audio) {
      AIGCUtils.Audio.playServe(_state.combo);
      AIGCUtils.Audio.playCoin();
    }
    if (AIGCUtils.Platform) {
      AIGCUtils.Platform.vibrate(_state.combo >= 4 ? 'medium' : 'light');
    }

    if (layout && layout.custSlots && layout.custSlots[slotIdx]) {
      var slot = layout.custSlots[slotIdx];
      var label = '+¥' + earned + (_state.combo >= 2 ? ' ' + _state.combo + '连击!' : '');
      pushFloat(slot.cx, slot.y + 38, label, _state.combo >= 3 ? '#FFE066' : '#FFF4C2', _state.combo >= 3 ? 1.24 : 1.08);
      if (isAuto) pushFloat(slot.cx, slot.y + 18, '大姨极速出餐', '#FF9F68', 0.88);
      spawnCoins(slot.cx, slot.y + 52, layout.hud.x + 50, layout.hud.y + 18, Math.min(7, 3 + Math.floor(_state.combo / 2)));
      spawnSparks(slot.cx, slot.y + 46, _state.combo >= 3 ? 16 : 9);
    }

    checkShopTierUpgrade(layout);
    syncRunToSave();

    // 鲜货见底时自动给予应急小补提示（不卡死）
    if (_state.stock <= 0) {
      showToast('鲜货售罄！可点「应急补货」或收摊结算');
    }
    if (_state.stamina <= 0 && !_state.dayClinicTriggered) {
      triggerClinicRescue();
    }
    return true;
  }

  function triggerClinicRescue() {
    _state.dayClinicTriggered = true;
    var fee = Math.min(_state.funds, 180);
    _state.funds = Math.max(0, _state.funds - fee);
    _state.stamina = 45;
    showToast('体力耗尽送医挂水！扣诊费 ¥' + fee + '，提前收摊休养');
    finishDay();
  }

  function emergencyRestock() {
    if (_state.scene !== 'playing') return;
    var cost = Math.min(_state.funds, 90);
    _state.funds = Math.max(0, _state.funds - cost);
    _state.stock = clamp(_state.stock + 24, 0, 120);
    showToast('紧急向隔壁鲜肉铺借调 24 份牛杂（¥' + cost + '）！');
    if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
    syncRunToSave();
  }

  function addIngredient(ingId, layout) {
    if (_state.scene !== 'playing' || _state.overlay) return false;
    if (_state.stock <= 0) {
      emergencyRestock();
      return false;
    }
    var ing = AIGCUtils.Config.INGREDIENT_MAP[ingId];
    if (!ing) return false;
    if (_state.bowl.length >= 6) {
      showToast('瓷碗已满，请先递出或清空');
      return false;
    }

    _state.bowl.push(ingId);
    triggerBounce('ing_' + ingId);
    if (AIGCUtils.Audio) {
      if (ing.kind === 'topping') AIGCUtils.Audio.playSeason();
      else AIGCUtils.Audio.playSnip();
    }
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');

    if (layout && layout.ingRects) {
      for (var i = 0; i < layout.ingRects.length; i++) {
        var r = layout.ingRects[i];
        if (r.id === ingId) {
          var sx = r.x + r.w * 0.5;
          var sy = r.y + r.h * 0.5;
          _state.snips.push({ x: sx, y: sy, t: 0, dur: 0.24, isTopping: ing.kind === 'topping' });
          _state.flyingIngs.push({
            id: ingId, sx: sx, sy: sy,
            tx: layout.bowlArea.x + 36, ty: layout.bowlArea.y + layout.bowlArea.h * 0.5,
            t: 0, dur: 0.2
          });
          break;
        }
      }
    }

    var matchIdx = findBestMatchingCustomer(_state.bowl);
    if (matchIdx !== -1) {
      serveCustomer(matchIdx, layout, false);
    }
    return true;
  }

  function clearBowl() {
    if (_state.scene !== 'playing' || _state.overlay) return;
    if (_state.bowl.length === 0) return;
    _state.bowl = [];
    triggerBounce('clear');
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClear();
  }

  function tryServeManual(layout, specificSlot) {
    if (_state.scene !== 'playing' || _state.overlay) return false;
    triggerBounce('serve');
    if (typeof specificSlot === 'number' && _state.customers[specificSlot]) {
      if (isOrderSatisfied(_state.customers[specificSlot].order, _state.bowl)) {
        return serveCustomer(specificSlot, layout, false);
      }
      showToast('配料与该食客点单不符');
      return false;
    }
    var matchIdx = findBestMatchingCustomer(_state.bowl);
    if (matchIdx !== -1) return serveCustomer(matchIdx, layout, false);
    showToast(_state.bowl.length === 0 ? '先点或滑大锅剪入牛杂！' : '还差顾客点的食材或浇头');
    return false;
  }

  function buyUpgrade(upgradeId, layout) {
    if (_state.overlay) return false;
    var ups = AIGCUtils.Config.UPGRADES;
    var target = null;
    for (var i = 0; i < ups.length; i++) {
      if (ups[i].id === upgradeId) { target = ups[i]; break; }
    }
    if (!target) return false;
    var lv = _state.upgrades[upgradeId] || 0;
    if (lv >= target.maxLevel) {
      showToast(target.name + '已升至满级！');
      return false;
    }
    var cost = AIGCUtils.Config.getUpgradeCost(upgradeId, lv);
    if (_state.funds < cost) {
      showToast('资金不足，还差 ¥' + (cost - _state.funds));
      return false;
    }

    _state.funds -= cost;
    _state.upgrades[upgradeId] = lv + 1;
    if (upgradeId === 'broth') _state.brothAge = clamp(_state.brothAge + 1, 1, 50);
    syncRunToSave();
    triggerBounce('up_' + upgradeId);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');

    if (layout && layout.upgradeBtns) {
      for (var k = 0; k < layout.upgradeBtns.length; k++) {
        var ub = layout.upgradeBtns[k];
        if (ub.id === upgradeId) {
          pushFloat(ub.x + ub.w * 0.5, ub.y - 8, target.shortName + ' Lv.' + (lv + 1), '#FFE066', 1.04);
          spawnSparks(ub.x + ub.w * 0.5, ub.y + 10, 10);
          break;
        }
      }
    }
    return true;
  }

  // 3 处晚市激励点位（接入 KwaiAd.showRewarded，取消严格不发奖）
  function triggerRewardedBoost(kind, layout) {
    if (!AIGCUtils.Platform) return;
    var meta = {
      helper: { title: '请金牌切配阿姨顶班60秒', rewardLabel: '60秒全自动极速出餐不断连击' },
      broth2x: { title: '祖传老汤秘方瞬时沸腾', rewardLabel: '本局全部菜品单价瞬间翻倍 x2' },
      rush: { title: '探店大V免费直播带货', rewardLabel: '30秒客流x3、满耐心且全部双倍赏钱' }
    }[kind];
    if (!meta) return;

    AIGCUtils.Platform.showRewarded({
      title: meta.title,
      rewardLabel: meta.rewardLabel,
      onRewarded: function () {
        if (kind === 'helper') {
          _state.helperTimer = Math.max(_state.helperTimer, 60);
          _state.helperActionCd = 0.25;
          showToast('金牌切配阿姨已就位，60秒极速全自动出餐！');
        } else if (kind === 'broth2x') {
          _state.broth2xActive = true;
          showToast('祖传老汤锅沸腾翻滚，本局全菜品单价 x2！');
        } else if (kind === 'rush') {
          _state.rushTimer = Math.max(_state.rushTimer, 30);
          for (var i = 0; i < _state.customers.length; i++) {
            if (_state.customers[i]) _state.customers[i].patience = _state.customers[i].maxPatience;
          }
          showToast('探店大V开启直播！30秒客流狂潮 + 双倍赏钱！');
        }
        if (_state.overlay === 'event') {
          _state.overlay = null;
          _state.currentEvent = null;
        }
        if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
        if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
        if (layout) spawnSparks(layout.w * 0.5, layout.stage.y + 70, 18);
      },
      onCancel: function () {
        // 严格取消不发奖！
        showToast('未完成激励，本次未发放增益');
      }
    });
  }

  // 第 4 处激励点位：爆单收摊营业额双倍领取
  function triggerDoubleDaySettlement(layout) {
    if (_state.scene !== 'day_end' || _state.dayDoubled) return;
    if (!AIGCUtils.Platform) return;
    AIGCUtils.Platform.showRewarded({
      title: '爆单收摊营业额双倍领取',
      rewardLabel: '额外再领 +¥' + _state.dayRevenue + ' 流动资金与店铺升阶进度',
      onRewarded: function () {
        if (_state.dayDoubled) return;
        var bonus = _state.dayRevenue;
        _state.dayDoubled = true;
        _state.dayRevenue += bonus;
        _state.funds += bonus;
        _state.totalRevenue += bonus;
        checkShopTierUpgrade(layout);
        syncRunToSave();
        showToast('收摊营业额已翻倍！额外入账 +¥' + bonus);
        if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
        if (layout) spawnSparks(layout.w * 0.5, layout.h * 0.42, 24);
      },
      onCancel: function () {
        showToast('未完成激励，保留原始营业额');
      }
    });
  }

  function dismissEvent() {
    if (_state.overlay !== 'event' || !_state.currentEvent) return;
    var now = AIGCUtils._now ? AIGCUtils._now() : Date.now();
    if (now - _state.currentEvent.openedAt < 800) return;
    _state.overlay = null;
    _state.currentEvent = null;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
  }

  function finishDay() {
    if (AIGCUtils.Platform) AIGCUtils.Platform.stopHighlightRecord();

    // 隔夜鲜货损耗计算（真实牛杂行当机制）
    var lossRate = _state.stockQuality === 'fresh' ? 0.35 : (_state.stockQuality === 'mixed' ? 0.22 : 0.08);
    var loss = Math.floor(_state.stock * lossRate);
    _state.dayOvernightLoss = loss;
    _state.stock = Math.max(0, _state.stock - loss);

    // 每日收摊轻微恢复夜间睡眠精力 +12
    _state.stamina = clamp(_state.stamina + 12, 10, 100);

    // 检查当日是否有 5 天生死考（D5/D10/D15/D20/D25）
    var bossId = _state.dayConfig && _state.dayConfig.boss;
    if (bossId && AIGCUtils.StoryData) {
      var exam = AIGCUtils.StoryData.getBossExam(bossId);
      if (exam) {
        _state.activeBoss = { exam: exam, phase: 'intro', result: null };
        _state.overlay = 'boss';
        if (AIGCUtils.Audio) AIGCUtils.Audio.playBossAlert();
        syncRunToSave();
        return;
      }
    }

    enterDayEndOrEnding();
  }

  function advanceBossExam() {
    if (_state.overlay !== 'boss' || !_state.activeBoss) return;
    var b = _state.activeBoss;
    if (b.phase === 'intro') {
      var res = b.exam.evaluate(_state);
      b.result = res;
      b.phase = 'result';
      _state.bossResults[b.exam.id] = !!res.passed;
      if (res.passed) {
        applyEffects(res.passEffects, res.setFlags, res.setFlags && res.setFlags.michelinKey ? 'recipe_michelin_star' : null);
        if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
      } else {
        applyEffects(res.failEffects, res.setFlags, null);
        if (AIGCUtils.Audio) AIGCUtils.Audio.playClear();
      }
      return;
    }
    // phase === 'result'
    _state.activeBoss = null;
    _state.overlay = null;
    enterDayEndOrEnding();
  }

  function enterDayEndOrEnding() {
    if (_state.day >= 25) {
      triggerFinalEnding();
      return;
    }
    _state.scene = 'day_end';
    _state.overlay = null;
    _state.dayEndOpenedAt = AIGCUtils._now ? AIGCUtils._now() : Date.now();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playDayEnd();
    syncRunToSave();
  }

  function triggerFinalEnding() {
    var ending = AIGCUtils.EndingsData.evaluateEnding(_state);
    var recap = AIGCUtils.EndingsData.buildBoomerangRecap(_state.storyFlags);
    var beatPct = clamp(Math.round(52 + (_state.totalRevenue / 260) + (_state.reputation * 0.22)), 55, 99);
    _state.endingResult = { ending: ending, recap: recap, beatPct: beatPct };
    _state.scene = 'ending';
    _state.overlay = null;
    _state.save.runsCompleted = (_state.save.runsCompleted || 0) + 1;
    unlockEnding(ending.id);
    if (_state.shopTier >= 5) unlockRecipe('recipe_tier5_flagship');
    syncRunToSave();
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
  }

  function proceedToNextDay() {
    if (_state.scene !== 'day_end') return;
    var now = AIGCUtils._now ? AIGCUtils._now() : Date.now();
    if (now - _state.dayEndOpenedAt < 800) return;
    if (_state.day >= 25) {
      triggerFinalEnding();
    } else {
      openMorning(_state.day + 1);
    }
  }

  function setOverlay(ov) {
    _state.overlay = ov;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
  }

  function setCodexTab(tab) {
    _state.codexTab = tab;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
  }

  function goHome() {
    if (AIGCUtils.Platform) AIGCUtils.Platform.stopHighlightRecord();
    _state.scene = 'menu';
    _state.overlay = null;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
    syncRunToSave();
  }

  function toggleMute() {
    var next = !_state.save.muted;
    _state.save.muted = next;
    if (AIGCUtils.Audio) AIGCUtils.Audio.setMuted(next);
    AIGCUtils.Storage.save(_state.save);
    triggerBounce('mute');
  }

  function update(dt, layout) {
    if (!_state) return;
    var clampedDt = Math.min(0.05, Math.max(0, dt || 0));
    _state.clock += clampedDt;

    var pk = Object.keys(_state.pressAnim);
    for (var p = 0; p < pk.length; p++) {
      _state.pressAnim[pk[p]] -= clampedDt;
      if (_state.pressAnim[pk[p]] <= 0) delete _state.pressAnim[pk[p]];
    }

    if (_state.toast) {
      _state.toast.timer -= clampedDt;
      if (_state.toast.timer <= 0) _state.toast = null;
    }
    if (_state.tierBanner) {
      _state.tierBanner.timer -= clampedDt;
      if (_state.tierBanner.timer <= 0) _state.tierBanner = null;
    }

    for (var s = 0; s < _state.steam.length; s++) {
      var st = _state.steam[s];
      st.y -= st.speed * clampedDt;
      if (st.y < -0.1) { st.y = 1.05; st.x = Math.random(); }
    }
    for (var b = 0; b < _state.bubbles.length; b++) {
      _state.bubbles[b].phase += _state.bubbles[b].speed * clampedDt;
    }
    for (var f = _state.floats.length - 1; f >= 0; f--) {
      var fl = _state.floats[f];
      fl.y += fl.vy * clampedDt;
      fl.vy *= 0.96;
      fl.life -= clampedDt;
      if (fl.life <= 0) _state.floats.splice(f, 1);
    }
    for (var ci = _state.coins.length - 1; ci >= 0; ci--) {
      _state.coins[ci].t += clampedDt;
      if (_state.coins[ci].t >= _state.coins[ci].dur) _state.coins.splice(ci, 1);
    }
    for (var sn = _state.snips.length - 1; sn >= 0; sn--) {
      _state.snips[sn].t += clampedDt;
      if (_state.snips[sn].t >= _state.snips[sn].dur) _state.snips.splice(sn, 1);
    }
    for (var fi = _state.flyingIngs.length - 1; fi >= 0; fi--) {
      _state.flyingIngs[fi].t += clampedDt;
      if (_state.flyingIngs[fi].t >= _state.flyingIngs[fi].dur) _state.flyingIngs.splice(fi, 1);
    }
    for (var sp = _state.sparks.length - 1; sp >= 0; sp--) {
      var k = _state.sparks[sp];
      k.x += k.vx * clampedDt;
      k.y += k.vy * clampedDt;
      k.vy += 260 * clampedDt;
      k.life -= clampedDt;
      if (k.life <= 0) _state.sparks.splice(sp, 1);
    }

    var adOv = AIGCUtils.Platform && AIGCUtils.Platform.getPreviewOverlay();
    if (_state.scene !== 'playing' || _state.overlay || (adOv && adOv.active)) return;

    if (_state.hitstopTimer > 0) {
      _state.hitstopTimer -= clampedDt;
      return;
    }
    if (_state.screenShake > 0) {
      _state.screenShake = Math.max(0, _state.screenShake - clampedDt * 22);
    }

    _state.elapsed += clampedDt;
    if (_state.comboTimer > 0) {
      _state.comboTimer -= clampedDt;
      if (_state.comboTimer <= 0) _state.combo = 0;
    }
    if (_state.helperTimer > 0) _state.helperTimer = Math.max(0, _state.helperTimer - clampedDt);
    if (_state.rushTimer > 0) _state.rushTimer = Math.max(0, _state.rushTimer - clampedDt);

    // 顾客生成（受口碑、大喇叭升级与探店直播影响）
    var repFactor = _state.reputation < 25 ? 1.45 : (_state.reputation > 75 ? 0.85 : 1.0);
    var speakerFactor = Math.max(0.5, 1 - _state.upgrades.speaker * 0.08);
    var rushFactor = _state.rushTimer > 0 ? 0.36 : 1.0;
    _state.spawnTimer -= clampedDt;
    if (_state.spawnTimer <= 0) {
      for (var slotIdx = 0; slotIdx < _state.customers.length; slotIdx++) {
        if (!_state.customers[slotIdx]) {
          spawnCustomerInSlot(slotIdx, false);
          break;
        }
      }
      _state.spawnTimer = Math.max(0.42, _state.dayConfig.spawnInterval * repFactor * speakerFactor * rushFactor);
    }

    // 顾客耐心倒计时
    for (var cIdx = 0; cIdx < _state.customers.length; cIdx++) {
      var cust = _state.customers[cIdx];
      if (!cust) continue;
      cust.enterAnim = Math.min(1, cust.enterAnim + clampedDt * 5.2);
      if (_state.rushTimer <= 0) {
        cust.patience -= clampedDt;
        if (cust.patience <= 0) {
          _state.customers[cIdx] = null;
          _state.combo = 0;
          _state.dayLost += 1;
          _state.reputation = clamp(_state.reputation - 1, 0, 100);
          if (layout && layout.custSlots && layout.custSlots[cIdx]) {
            pushFloat(layout.custSlots[cIdx].cx, layout.custSlots[cIdx].y + 42, '等太久走啦', '#FF8A7A', 0.9);
          }
        }
      }
    }

    // 1. 金牌切配阿姨60秒全自动极速出餐
    if (_state.helperTimer > 0 && _state.stock > 0) {
      _state.helperActionCd -= clampedDt;
      if (_state.helperActionCd <= 0) {
        var uIdx = findUrgentCustomer();
        if (uIdx !== -1) {
          serveCustomer(uIdx, layout, true);
          _state.helperActionCd = 0.72;
        } else {
          _state.helperActionCd = 0.25;
        }
      }
    }

    // 2. 常驻切配大姨自动出餐
    if (_state.upgrades.auntie > 0 && _state.helperTimer <= 0 && _state.stock > 0) {
      _state.auntieCd -= clampedDt;
      if (_state.auntieCd <= 0) {
        var aIdx = findUrgentCustomer();
        if (aIdx !== -1) {
          serveCustomer(aIdx, layout, true);
          _state.auntieCd = Math.max(1.2, 4.4 - _state.upgrades.auntie * 0.52);
        } else {
          _state.auntieCd = 0.5;
        }
      }
    }

    if (_state.elapsed >= _state.dayDuration) {
      finishDay();
    }
  }

  function findUrgentCustomer() {
    var best = -1;
    var minP = 9999;
    for (var i = 0; i < _state.customers.length; i++) {
      var c = _state.customers[i];
      if (c && c.patience < minP) {
        minP = c.patience;
        best = i;
      }
    }
    return best;
  }

  function getState() {
    return _state || init();
  }

  AIGCUtils.Game = {
    init: init,
    getState: getState,
    startNewRun: startNewRun,
    continueOrStart: continueOrStart,
    openMorning: openMorning,
    selectMorningProc: selectMorningProc,
    selectMorningBroth: selectMorningBroth,
    confirmMorningAndOpen: confirmMorningAndOpen,
    chooseStoryOption: chooseStoryOption,
    beginNightShift: beginNightShift,
    addIngredient: addIngredient,
    clearBowl: clearBowl,
    tryServeManual: tryServeManual,
    emergencyRestock: emergencyRestock,
    buyUpgrade: buyUpgrade,
    triggerRewardedBoost: triggerRewardedBoost,
    triggerDoubleDaySettlement: triggerDoubleDaySettlement,
    dismissEvent: dismissEvent,
    advanceBossExam: advanceBossExam,
    proceedToNextDay: proceedToNextDay,
    finishDay: finishDay,
    setOverlay: setOverlay,
    setCodexTab: setCodexTab,
    goHome: goHome,
    toggleMute: toggleMute,
    showToast: showToast,
    triggerBounce: triggerBounce,
    update: update
  };
})();
