(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _state = null;
  var _profile = null;
  var _lastNow = 0;

  function cfg() { return AIGCUtils.ScrapConfig; }
  function ind() { return AIGCUtils.ScrapIndustryData; }
  function sty() { return AIGCUtils.ScrapStoryData; }
  function endg() { return AIGCUtils.ScrapEndingsData; }
  function aud() { return AIGCUtils.ScrapAudio; }
  function plat() { return AIGCUtils.ScrapPlatform; }
  function store() { return AIGCUtils.ScrapStorage; }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function randInt(min, max) {
    return Math.floor(randRange(min, max + 1));
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function getTierForTurnover(turnover) {
    var tiers = cfg().TIERS;
    var idx = 0;
    for (var i = tiers.length - 1; i >= 0; i--) {
      if (turnover >= tiers[i].threshold) {
        idx = i;
        break;
      }
    }
    return idx;
  }

  function getCurrentTier() {
    return cfg().TIERS[_state.tierIndex] || cfg().TIERS[0];
  }

  function getEffectiveFraudSense() {
    var base = _state ? _state.fraudSense : 25;
    var tierBonus = getCurrentTier().fraudBonus || 0;
    return clamp(base + tierBonus, 0, 96);
  }

  function getEffectiveSellMultiplier(commodityId) {
    var mult = getCurrentTier().sellBonus || 1.0;
    // 口碑声誉加成 / 惩罚
    if (_state.reputation >= 80) mult += 0.10;
    else if (_state.reputation >= 68) mult += 0.05;
    else if (_state.reputation < 30) mult -= 0.12;
    else if (_state.reputation < 42) mult -= 0.05;

    // 干燥鲜度影响（湿货降价）
    if (_state.freshness < 50) mult -= 0.12;
    else if (_state.freshness < 70) mult -= 0.06;

    // 暗线永久加成
    if (_state.storyFlags.rival_defeated) mult += 0.10;
    if (_state.storyFlags.box_blessing) mult += 0.10;
    if (_state.storyFlags.master_taught && (commodityId === 'ac_unit' || commodityId === 'motor_old' || commodityId === 'copper')) {
      mult += 0.15;
    }
    return Math.max(0.75, mult);
  }

  function getTotalStock() {
    var total = 0;
    var keys = Object.keys(_state.inventory);
    for (var i = 0; i < keys.length; i++) {
      total += _state.inventory[keys[i]] || 0;
    }
    return total;
  }

  function getInventoryValue() {
    var val = 0;
    var list = cfg().COMMODITIES;
    for (var i = 0; i < list.length; i++) {
      var id = list[i].id;
      var qty = _state.inventory[id] || 0;
      if (qty > 0) {
        var unit = Math.round((_state.prices[id] || list[i].basePrice) * getEffectiveSellMultiplier(id));
        val += unit * qty;
      }
    }
    return val;
  }

  function pushToast(text, color) {
    _state.toast = {
      text: text,
      color: color || '#FFD15C',
      ttl: 3.0,
      maxTtl: 3.0
    };
  }

  function spawnFloatText(x, y, text, color, scale) {
    _state.floats.push({
      x: x,
      y: y,
      vy: -54,
      text: text,
      color: color || '#FFD15C',
      scale: scale || 1.0,
      life: 1.3,
      maxLife: 1.3
    });
  }

  function spawnCoins(fromX, fromY, count) {
    var L = _state.lastLayout;
    var tx = L ? (L.cashRect.x + L.cashRect.w * 0.45) : 160;
    var ty = L ? (L.cashRect.y + L.cashRect.h * 0.5) : 128;
    var n = Math.min(18, Math.max(4, count || 8));
    for (var i = 0; i < n; i++) {
      _state.coins.push({
        sx: fromX + randRange(-26, 26),
        sy: fromY + randRange(-14, 14),
        cx: fromX + randRange(-70, 70),
        cy: fromY - randRange(50, 120),
        tx: tx,
        ty: ty,
        t: -i * 0.035,
        dur: 0.55 + Math.random() * 0.2
      });
    }
  }

  function spawnConfetti(cx, cy, count) {
    var colors = ['#FFD15C', '#FF784E', '#34C7A2', '#64C4FF', '#FFF3B0'];
    for (var i = 0; i < (count || 28); i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = randRange(70, 260);
      _state.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        gravity: 340,
        size: randRange(4, 8),
        color: colors[i % colors.length],
        rot: Math.random() * 6.28,
        vrot: randRange(-8, 8),
        life: randRange(0.75, 1.4),
        maxLife: 1.4
      });
    }
  }

  function triggerPulse(btnId) {
    _state.pulses[btnId] = 1.0;
  }

  function triggerHitStop(ms, shakeAmt) {
    _state.hitStopRemain = Math.max(_state.hitStopRemain, (ms || 40) / 1000);
    _state.shake = Math.max(_state.shake, shakeAmt || 5);
  }

  function unlockTrick(trickId) {
    if (!trickId) return;
    if (!_profile.unlockedTricks[trickId]) {
      _profile.unlockedTricks[trickId] = true;
      store().saveProfile(_profile);
    }
  }

  function checkEnergyExhaustion() {
    if (_state.energy > 0) return false;
    // 老板精力归零：进卫生院挂水，扣诊费并休整恢复至 55，防止死锁
    var clinicFee = Math.min(Math.max(120, Math.round(_state.funds * 0.14)), 360);
    _state.funds = Math.max(0, _state.funds - clinicFee);
    _state.energy = 55;
    _state.reputation = clamp(_state.reputation - 3, 5, 100);
    _state.hospitalVisits += 1;
    aud().playHospital();
    triggerHitStop(45, 7);
    plat().vibrate('medium');
    pushToast('过度劳累进卫生院挂水！扣诊费 ' + clinicFee + ' 银元，精力回升至 55', '#FF6B4A');
    return true;
  }

  function recordIncome(amount, fromX, fromY, label) {
    if (amount <= 0) return;
    _state.funds += amount;
    _state.totalTurnover += amount;
    _state.todayIncome += amount;
    if (_state.todayIncome > _state.bestDayIncome) {
      _state.bestDayIncome = _state.todayIncome;
    }

    var now = AIGCUtils._now();
    if (now - _state.lastEarnTime < 5500) {
      _state.combo = Math.min(9, _state.combo + 1);
    } else {
      _state.combo = 1;
    }
    _state.lastEarnTime = now;
    _state.comboTimer = 4.2;

    var tag = label || ('+' + amount + ' 营业额');
    spawnFloatText(fromX || 195, fromY || 360, tag, '#FFD15C', amount >= 500 ? 1.32 : 1.08);
    spawnCoins(fromX || 195, fromY || 360, amount >= 600 ? 14 : 8);
    aud().playCoin(_state.combo);
    plat().vibrate(amount >= 500 ? 'medium' : 'light');

    checkTierUpgrade();
    saveSnapshot();
  }

  function checkTierUpgrade() {
    var newIdx = getTierForTurnover(_state.totalTurnover);
    if (newIdx > _state.tierIndex) {
      _state.tierIndex = newIdx;
      var tier = cfg().TIERS[newIdx];
      _state.tierBanner = {
        level: tier.level,
        name: tier.name,
        desc: tier.desc,
        capacity: tier.capacity,
        ttl: 3.8,
        maxTtl: 3.8
      };
      if (tier.level > _profile.highestTier) {
        _profile.highestTier = tier.level;
        store().saveProfile(_profile);
      }
      var L = _state.lastLayout;
      spawnConfetti(L ? L.w * 0.5 : 195, L ? L.dioramaRect.y + 50 : 210, 48);
      triggerHitStop(45, 7);
      aud().playTierUp();
      plat().vibrate('medium');

      // 前 30 秒绝不弹强阻断弹窗；升阶且超过 30 秒后引导一次添加桌面
      if (_state.elapsedSec >= cfg().PROTECT_SECONDS && !_state.shortcutPrompted && plat().isShortcutSupported() && !plat().isShortcutInstalled()) {
        _state.shortcutPrompted = true;
        _state.pendingShortcutHint = true;
      }
    }
  }

  function generateDailyPiles(day) {
    var tpls = cfg().PILE_TEMPLATES;
    var treasures = cfg().TREASURES;
    var traps = ind().FRAUD_TRAPS;
    var tier = getCurrentTier();
    var scale = 1 + (day - 1) * 0.08;
    var piles = [];

    // 每天必有 1 堆高价值老物件；从第 2 天起必混入 1 堆真实骗局，强化验货/防骗/火眼金睛博弈
    var guaranteedTreasureIdx = day === 1 ? 1 : randInt(0, 2);
    var fraudIdx = -1;
    if (day >= 2) {
      fraudIdx = (guaranteedTreasureIdx + randInt(1, 2)) % 3;
    }

    for (var i = 0; i < tpls.length; i++) {
      var tp = tpls[i];
      var cost = Math.round((tp.baseCost * scale) / 10) * 10;
      if (day === 1) {
        cost = i === 0 ? 150 : (i === 1 ? 200 : 260);
      }
      var outcomeType = 'scrap';
      var treasure = null;
      var fraudTrap = null;

      if (i === guaranteedTreasureIdx) {
        outcomeType = 'treasure';
        var maxIdx = day <= 3 ? 3 : (day <= 10 ? 6 : treasures.length - 1);
        var minIdx = (i === 2 && day >= 6) ? 3 : 0;
        var tidx = day === 1 ? 0 : randInt(minIdx, maxIdx);
        treasure = treasures[tidx];
      } else if (i === fraudIdx) {
        outcomeType = 'fraud';
        fraudTrap = traps[(day + i) % traps.length];
      } else {
        var roll = Math.random();
        var rareChance = 0.16 + tier.rareBoost;
        if (roll < rareChance) {
          outcomeType = 'treasure';
          var maxI = day <= 5 ? 4 : treasures.length - 1;
          treasure = treasures[randInt(0, maxI)];
        } else {
          outcomeType = roll < 0.65 ? 'rich_scrap' : 'scrap';
        }
      }

      var xrayHint = outcomeType === 'treasure'
        ? ('尖货: ' + treasure.name)
        : (outcomeType === 'fraud'
          ? fraudTrap.shortHint
          : (outcomeType === 'rich_scrap' ? '足料紫铜杂件' : '普通杂项废品'));

      piles.push({
        id: tp.id,
        name: tp.name,
        tag: tp.tag,
        color: tp.color,
        cost: cost,
        outcomeType: outcomeType,
        treasure: treasure,
        fraudTrap: fraudTrap,
        xrayHint: xrayHint,
        inspected: false,
        inspectResult: '',
        opened: false
      });
    }
    return piles;
  }

  function generateMarketForDay(day, forcedSurgeId) {
    var list = cfg().COMMODITIES;
    var newsPool = cfg().MARKET_NEWS;
    var newsItem = null;

    if (day === 1) {
      newsItem = { commodityId: 'copper', dir: -1, text: '开市大抄底：亮紫铜直降 34%，先卖干纸板再扫紫铜、拆老物件！' };
    } else if (forcedSurgeId) {
      for (var n = 0; n < newsPool.length; n++) {
        if (newsPool[n].commodityId === forcedSurgeId && newsPool[n].dir === 1) {
          newsItem = newsPool[n];
          break;
        }
      }
    }
    if (!newsItem) {
      newsItem = newsPool[randInt(0, newsPool.length - 1)];
    }

    var newPrices = {};
    var changes = {};
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var prev = (_state.prices && _state.prices[c.id]) || c.basePrice;
      var price;
      if (day === 1) {
        if (c.id === 'copper') {
          price = Math.round(c.basePrice * 0.66);
        } else if (c.id === 'cardboard') {
          price = Math.round(c.basePrice * 1.18);
        } else {
          price = Math.round(c.basePrice * randRange(0.92, 1.08));
        }
      } else {
        var pull = (c.basePrice - prev) * 0.24;
        var delta = randRange(-c.volatility, c.volatility) * c.basePrice;
        if (newsItem.commodityId === c.id) {
          if (newsItem.dir > 0) {
            delta = Math.max(delta, c.basePrice * randRange(0.32, 0.56));
          } else {
            delta = Math.min(delta, -c.basePrice * randRange(0.24, 0.42));
          }
        }
        price = Math.round(prev + pull + delta);
        price = clamp(price, c.minPrice, c.maxPrice);
      }
      newPrices[c.id] = price;
      var pct = day === 1
        ? (c.id === 'copper' ? -34 : (c.id === 'cardboard' ? 18 : Math.round(((price - c.basePrice) / c.basePrice) * 100)))
        : Math.round(((price - prev) / Math.max(1, prev)) * 100);
      changes[c.id] = pct;
    }

    _state.prices = newPrices;
    _state.priceChanges = changes;
    _state.newsText = newsItem.text;
    _state.newsCommodityId = newsItem.commodityId;
    _state.newsDir = newsItem.dir;

    // 预先决定明日哪项暴涨（供激励点位 #2 精准透漏）
    var nextPick = list[randInt(0, list.length - 1)];
    if (day === 1) nextPick = list[0]; // 第 2 天默认亮紫铜反弹
    _state.tomorrowSecretId = nextPick.id;
    _state.tomorrowSecretName = nextPick.name;
    _state.tomorrowSecretPct = randInt(35, 58);
    _state.forecastRevealed = false;
  }

  function applyChoiceEffects(effects) {
    if (!effects) return;
    var L = _state.lastLayout;
    var cx = L ? L.w * 0.5 : 195;
    var cy = L ? L.dioramaRect.y + 80 : 250;

    if (effects.funds) {
      if (effects.funds > 0) {
        recordIncome(effects.funds, cx, cy, '+' + effects.funds + ' 银元');
      } else {
        _state.funds = Math.max(0, _state.funds + effects.funds);
        spawnFloatText(cx, cy, effects.funds + ' 银元', '#FF7A63', 1.05);
      }
    }
    if (effects.rep) {
      _state.reputation = clamp(_state.reputation + effects.rep, 0, 100);
    }
    if (effects.energy) {
      _state.energy = clamp(_state.energy + effects.energy, 0, 100);
    }
    if (effects.freshness) {
      _state.freshness = clamp(_state.freshness + effects.freshness, 15, 100);
    }
    if (effects.conscience) {
      _state.conscience = clamp(_state.conscience + effects.conscience, 0, 100);
    }
    if (effects.fraudSense) {
      _state.fraudSense = clamp(_state.fraudSense + effects.fraudSense, 0, 95);
    }
    if (effects.unlockTrick) {
      unlockTrick(effects.unlockTrick);
    }
    if (effects.bustFraud) {
      _state.fraudBustedCount += 1;
      _profile.totalFraudBusted += 1;
      store().saveProfile(_profile);
    }
    if (effects.stockAdd && effects.stockAdd.id && effects.stockAdd.qty > 0) {
      var sid = effects.stockAdd.id;
      var free = Math.max(0, getCurrentTier().capacity - getTotalStock());
      var addQty = Math.min(free, effects.stockAdd.qty);
      if (addQty > 0) {
        _state.inventory[sid] = (_state.inventory[sid] || 0) + addQty;
        if (!_state.avgCost[sid]) {
          _state.avgCost[sid] = Math.round((_state.prices[sid] || 100) * 0.75);
        }
      }
    }
    if (effects.priceBoost && effects.priceBoost.id) {
      var bid = effects.priceBoost.id;
      var bpct = effects.priceBoost.pct || 20;
      var list = cfg().COMMODITIES;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === bid) {
          var cur = _state.prices[bid] || list[i].basePrice;
          var boosted = clamp(Math.round(cur * (1 + bpct / 100)), list[i].minPrice, list[i].maxPrice);
          _state.prices[bid] = boosted;
          _state.priceChanges[bid] = Math.max(_state.priceChanges[bid] || 0, bpct);
          break;
        }
      }
    }
    if (effects.setFlags) {
      var fks = Object.keys(effects.setFlags);
      for (var k = 0; k < fks.length; k++) {
        _state.storyFlags[fks[k]] = effects.setFlags[fks[k]];
      }
    }

    checkEnergyExhaustion();
    checkTierUpgrade();
    saveSnapshot();
  }

  function buildEventModalPayload(kind, item) {
    var body = typeof item.getBody === 'function' ? item.getBody(kind === 'boss' ? _state : _state.storyFlags, _state) : item.body;
    var choices = typeof item.getChoices === 'function'
      ? item.getChoices(kind === 'boss' ? _state : _state.storyFlags, _state)
      : (Array.isArray(item.getChoices) ? item.getChoices : item.choices);
    return {
      type: 'story',
      kind: kind, // 'boss' | 'arc' | 'industry'
      id: item.id,
      badge: item.badge || ('行业奇遇 · ' + (item.category || '市井经营')),
      title: item.title,
      speaker: item.speaker || '街坊熟客',
      portrait: item.portrait || 'neighbor',
      mood: item.mood || 'happy',
      body: body,
      choices: choices,
      isFinalBoss: Boolean(item.isFinal),
      resolvedOutcome: null,
      openedAt: AIGCUtils._now()
    };
  }

  function openNextQueuedModal() {
    if (_state.modal) return;
    if (_state.eventQueue && _state.eventQueue.length > 0) {
      var next = _state.eventQueue.shift();
      _state.totalStockCache = getTotalStock();
      _state.modal = buildEventModalPayload(next.kind, next.item);
      if (next.kind === 'boss') {
        aud().playBossAlert();
        plat().vibrate('medium');
      } else {
        aud().playEventPop();
      }
      return;
    }
    if (_state.pendingFinalReport) {
      _state.pendingFinalReport = false;
      openReportCard();
      return;
    }
    if (_state.pendingShortcutHint && _state.elapsedSec >= cfg().PROTECT_SECONDS) {
      _state.pendingShortcutHint = false;
      _state.modal = {
        type: 'shortcut',
        openedAt: AIGCUtils._now()
      };
    }
  }

  function scheduleDailyEvents(day) {
    var queue = [];
    // 1. 每 5 天生死考（Day 5/10/15/20/25）
    var bosses = sty().BOSS_EXAMS;
    for (var b = 0; b < bosses.length; b++) {
      if (bosses[b].day === day) {
        queue.push({ kind: 'boss', item: bosses[b] });
        break;
      }
    }

    // 2. 跨天回旋镖暗线节点（12个节点分布在不同天数）
    var nodes = sty().STORY_NODES;
    var hasArcToday = false;
    for (var s = 0; s < nodes.length; s++) {
      if (nodes[s].day === day) {
        queue.push({ kind: 'arc', item: nodes[s] });
        hasArcToday = true;
        break;
      }
    }

    // 3. 若今天既不是终局验收也不是暗线+生死考双重合，则抽取 1 个未出现过的专属行业事件
    if (day >= 2 && day < _state.totalDays && !hasArcToday && queue.length === 0) {
      var pool = ind().INDUSTRY_EVENTS;
      var candidates = [];
      for (var i = 0; i < pool.length; i++) {
        var ev = pool[i];
        if (!_state.usedEventIds[ev.id] && day >= ev.minDay && day <= ev.maxDay) {
          candidates.push(ev);
        }
      }
      if (candidates.length === 0) {
        for (var j = 0; j < pool.length; j++) {
          if (!_state.usedEventIds[pool[j].id]) candidates.push(pool[j]);
        }
      }
      if (candidates.length > 0) {
        var pick = candidates[randInt(0, candidates.length - 1)];
        _state.usedEventIds[pick.id] = true;
        queue.push({ kind: 'industry', item: pick });
      }
    }

    _state.eventQueue = queue;
    openNextQueuedModal();
  }

  function createFreshRun() {
    var inv = {};
    var avgCost = {};
    var list = cfg().COMMODITIES;
    for (var i = 0; i < list.length; i++) {
      inv[list[i].id] = 0;
      avgCost[list[i].id] = 0;
    }
    // 开局 15 秒瞬爽体验：进院自带早市刚收的 4 摞干废纸板，一键卖出即刻爆大金字与飞金币！
    inv.cardboard = 4;
    avgCost.cardboard = 28;

    _state = {
      day: 1,
      totalDays: cfg().TOTAL_DAYS,
      funds: cfg().START_FUNDS,
      totalTurnover: 0,
      todayIncome: 0,
      bestDayIncome: 0,
      reputation: cfg().START_REPUTATION,
      energy: cfg().START_ENERGY,
      freshness: cfg().START_FRESHNESS,
      conscience: cfg().START_CONSCIENCE,
      fraudSense: cfg().START_FRAUD_SENSE,
      hospitalVisits: 0,
      fraudBustedCount: 0,
      eventsResolvedCount: 0,
      arcsTriggeredCount: 0,
      storyFlags: {},
      usedEventIds: {},
      eventQueue: [],
      pendingFinalReport: false,
      tierIndex: 0,
      inventory: inv,
      avgCost: avgCost,
      prices: {},
      priceChanges: {},
      newsText: '',
      newsCommodityId: 'copper',
      newsDir: -1,
      tomorrowSecretId: 'copper',
      tomorrowSecretName: '亮紫铜',
      tomorrowSecretPct: 44,
      forecastRevealed: false,
      activeTab: 'market', // 'market' | 'salvage'
      piles: [],
      pileOpenedToday: false,
      xrayActiveToday: false,
      truckUsedToday: false,
      restedToday: false,
      raresFoundCount: 0,
      discoveredInRun: {},
      combo: 0,
      comboTimer: 0,
      lastEarnTime: 0,
      elapsedSec: 0,
      paused: false,
      firstActionDone: false,
      firstSalvageDone: false,
      shortcutPrompted: false,
      pendingShortcutHint: false,
      modal: null, // null | { type: 'story'|'treasure'|'archive'|'pause'|'report'|'shortcut', ... }
      archiveTab: 'treasures', // 'treasures' | 'tricks' | 'endings'
      tierBanner: null,
      truckAnim: 0,
      crateShakeIndex: -1,
      crateShakeTimer: 0,
      hitStopRemain: 0,
      shake: 0,
      pulses: {},
      floats: [],
      coins: [],
      particles: [],
      toast: null,
      time: 0,
      totalStockCache: 4,
      lastLayout: null
    };

    generateMarketForDay(1, null);
    _state.piles = generateDailyPiles(1);

    // 桌面回访每日礼包
    if (plat().isFromShortcut()) {
      var td = todayStr();
      if (_profile.lastShortcutGiftDay !== td) {
        _profile.lastShortcutGiftDay = td;
        store().saveProfile(_profile);
        _state.funds += 300;
        pushToast('桌面回访好礼：获赠 300 银元启动金！', '#34C7A2');
      }
    }

    saveSnapshot();
  }

  function saveSnapshot() {
    if (!_state) return;
    if (_state.totalTurnover > _profile.bestTurnover) {
      _profile.bestTurnover = _state.totalTurnover;
    }
    if (_state.bestDayIncome > _profile.bestDayIncome) {
      _profile.bestDayIncome = _state.bestDayIncome;
    }
    store().saveProfile(_profile);
    if (_state.modal && _state.modal.type === 'report') {
      store().clearRun();
      return;
    }
    store().saveRun({
      day: _state.day,
      funds: _state.funds,
      totalTurnover: _state.totalTurnover,
      bestDayIncome: _state.bestDayIncome,
      reputation: _state.reputation,
      energy: _state.energy,
      freshness: _state.freshness,
      conscience: _state.conscience,
      fraudSense: _state.fraudSense,
      tierIndex: _state.tierIndex,
      inventory: _state.inventory,
      avgCost: _state.avgCost,
      storyFlags: _state.storyFlags,
      raresFoundCount: _state.raresFoundCount
    });
  }

  function openReportCard() {
    // 末日自动按当前市价清算剩余仓货，折算进总营业额
    var remainVal = getInventoryValue();
    if (remainVal > 0) {
      var list = cfg().COMMODITIES;
      for (var i = 0; i < list.length; i++) {
        _state.inventory[list[i].id] = 0;
        _state.avgCost[list[i].id] = 0;
      }
      _state.funds += remainVal;
      _state.totalTurnover += remainVal;
      _state.todayIncome += remainVal;
      if (_state.todayIncome > _state.bestDayIncome) {
        _state.bestDayIncome = _state.todayIncome;
      }
      checkTierUpgrade();
    }

    var ending = endg().evaluateEnding(_state);
    var arcRecap = endg().buildArcRecap(_state.storyFlags);

    _profile.runsCompleted += 1;
    _profile.unlockedEndings[ending.id] = true;
    if (_state.totalTurnover > _profile.bestTurnover) {
      _profile.bestTurnover = _state.totalTurnover;
    }
    if (_state.bestDayIncome > _profile.bestDayIncome) {
      _profile.bestDayIncome = _state.bestDayIncome;
    }
    store().saveProfile(_profile);
    store().clearRun();

    _state.modal = {
      type: 'report',
      openedAt: AIGCUtils._now(),
      ending: ending,
      rankTitle: ending.title,
      endingTier: ending.tier,
      beatPct: ending.beat,
      badgeColor: ending.color,
      tierName: getCurrentTier().name,
      tierLevel: getCurrentTier().level,
      totalTurnover: _state.totalTurnover,
      bestDayIncome: _state.bestDayIncome,
      finalFunds: _state.funds,
      reputation: _state.reputation,
      conscience: _state.conscience,
      raresFound: _state.raresFoundCount,
      fraudBusted: _state.fraudBustedCount,
      arcRecap: arcRecap,
      remainCleared: remainVal
    };
    aud().playTierUp();
    spawnConfetti(_state.lastLayout ? _state.lastLayout.w * 0.5 : 195, 240, 56);
  }

  var Game = {
    init: function () {
      _profile = store().loadProfile();
      aud().setMuted(_profile.muted);
      plat().init({
        onHide: function () {
          aud().setPaused(true);
          if (_state && !_state.paused && !_state.modal) {
            _state.paused = true;
          }
        },
        onShow: function () {
          aud().setPaused(false);
        }
      });
      if (AIGCUtils.ScrapArtSlots) {
        AIGCUtils.ScrapArtSlots.preloadRegistered();
      }
      createFreshRun();
      _lastNow = AIGCUtils._now();
    },

    getState: function () { return _state; },
    getProfile: function () { return _profile; },
    getCurrentTier: getCurrentTier,
    getEffectiveFraudSense: getEffectiveFraudSense,
    getEffectiveSellMultiplier: getEffectiveSellMultiplier,
    getTotalStock: getTotalStock,
    getInventoryValue: getInventoryValue,

    isSkipReady: function (modal) {
      if (!modal || !modal.openedAt) return true;
      return (AIGCUtils._now() - modal.openedAt) >= cfg().SKIP_BTN_DELAY_MS;
    },

    toggleMute: function () {
      var next = !aud().isMuted();
      aud().setMuted(next);
      _profile.muted = next;
      store().saveProfile(_profile);
      triggerPulse('mute');
      if (!next) aud().playClick();
      pushToast(next ? '已静音' : '音效已开启', '#A9B8CC');
    },

    openArchive: function (tab) {
      if (!_state || plat().getPreviewModal()) return;
      if (_state.modal && _state.modal.type !== 'archive') return;
      triggerPulse('archive');
      aud().playClick();
      _state.archiveTab = tab || _state.archiveTab || 'treasures';
      _state.modal = {
        type: 'archive',
        openedAt: AIGCUtils._now()
      };
    },

    setArchiveTab: function (tab) {
      if (!_state || !_state.modal || _state.modal.type !== 'archive') return;
      _state.archiveTab = tab;
      aud().playClick();
    },

    closeArchive: function () {
      aud().playClick();
      if (_state && _state.modal && _state.modal.type === 'archive') {
        _state.modal = null;
      }
    },

    openPause: function () {
      if (!_state || plat().getPreviewModal()) return;
      triggerPulse('pause');
      aud().playClick();
      _state.paused = true;
      _state.modal = {
        type: 'pause',
        openedAt: AIGCUtils._now()
      };
    },

    closePause: function () {
      aud().playClick();
      _state.paused = false;
      if (_state.modal && _state.modal.type === 'pause') {
        _state.modal = null;
      }
    },

    restartRun: function () {
      aud().playNextDay();
      createFreshRun();
      pushToast('新 25 天收荒帝国周期开启！', '#FFD15C');
    },

    setTab: function (tab) {
      if (!_state || _state.paused || _state.modal) return;
      _state.activeTab = tab;
      triggerPulse('tab-' + tab);
      aud().playClick();
    },

    // 快捷休整/整仓养护（每日首次免费回神+除湿，二次需 60 银元）
    restAndCare: function () {
      if (!_state || _state.paused || _state.modal) return false;
      triggerPulse('rest');
      if (!_state.restedToday) {
        _state.restedToday = true;
        _state.energy = clamp(_state.energy + 26, 0, 100);
        _state.freshness = clamp(_state.freshness + 22, 0, 100);
        aud().playRest();
        plat().vibrate('light');
        pushToast('整仓通风+喝茶歇脚：精力+26，货场干燥度+22%！', '#34C7A2');
        saveSnapshot();
        return true;
      }
      if (_state.funds < 60) {
        aud().playError();
        pushToast('再雇工整仓需 60 银元，明日可再次免费回神', '#FF6B4A');
        return false;
      }
      _state.funds -= 60;
      _state.energy = clamp(_state.energy + 28, 0, 100);
      _state.freshness = clamp(_state.freshness + 25, 0, 100);
      aud().playRest();
      pushToast('花 60 银元请工翻晒除湿：精力+28，干燥度+25%！', '#34C7A2');
      saveSnapshot();
      return true;
    },

    // 剧情/行业事件/生死考选项决策
    chooseStoryOption: function (idx) {
      var m = _state && _state.modal;
      if (!m || m.type !== 'story') return false;
      if (m.resolvedOutcome) {
        // 已展示结果摘要，点确认继续
        var wasFinal = m.isFinalBoss;
        _state.modal = null;
        if (wasFinal) {
          openReportCard();
        } else {
          openNextQueuedModal();
        }
        return true;
      }
      var choice = m.choices && m.choices[idx];
      if (!choice) return false;

      _state.eventsResolvedCount += 1;
      if (m.kind === 'arc') _state.arcsTriggeredCount += 1;
      aud().playClick();
      applyChoiceEffects(choice.effects);

      // 展示结果因果反馈卡，让玩家看得清清楚楚
      m.resolvedOutcome = choice.outcome || '决策已落实，继续经营！';
      m.chosenLabel = choice.label;
      m.openedAt = AIGCUtils._now();
      return true;
    },

    // 手动触发今日街坊奇遇（若当日尚未有奇遇且想找事干）
    triggerBonusEvent: function () {
      if (!_state || _state.paused || _state.modal) return false;
      var pool = ind().INDUSTRY_EVENTS;
      var candidates = [];
      for (var i = 0; i < pool.length; i++) {
        if (!_state.usedEventIds[pool[i].id]) candidates.push(pool[i]);
      }
      if (candidates.length === 0) return false;
      var pick = candidates[randInt(0, candidates.length - 1)];
      _state.usedEventIds[pick.id] = true;
      _state.modal = buildEventModalPayload('industry', pick);
      aud().playEventPop();
      return true;
    },

    buyCommodity: function (commodityId, mode, clickX, clickY) {
      if (!_state || _state.paused || _state.modal) return false;
      var price = _state.prices[commodityId];
      if (!price) return false;
      var tier = getCurrentTier();
      var freeSpace = tier.capacity - getTotalStock();
      if (freeSpace <= 0) {
        aud().playError();
        pushToast('仓库已满！先卖货或呼叫大货车高价清仓', '#FF6B4A');
        return false;
      }
      var maxAffordable = Math.floor(_state.funds / price);
      if (maxAffordable <= 0) {
        aud().playError();
        pushToast('银元不足，可先卖出仓货或明日开市', '#FF6B4A');
        return false;
      }
      var qty = mode === 'max' ? Math.min(freeSpace, maxAffordable) : 1;
      var cost = qty * price;
      var oldQty = _state.inventory[commodityId] || 0;
      var oldAvg = _state.avgCost[commodityId] || 0;

      _state.funds -= cost;
      _state.inventory[commodityId] = oldQty + qty;
      _state.avgCost[commodityId] = Math.round(((oldAvg * oldQty) + cost) / (oldQty + qty));
      _state.energy = clamp(_state.energy - (mode === 'max' ? 4 : 2), 0, 100);
      _state.firstActionDone = true;

      triggerPulse('buy-' + commodityId + '-' + mode);
      aud().playBuy();
      plat().vibrate('light');
      spawnFloatText(clickX || 260, clickY || 380, '收 ' + qty + ' 件 (-' + cost + ')', '#7CD7FF', 0.96);
      checkEnergyExhaustion();
      saveSnapshot();
      return true;
    },

    sellCommodity: function (commodityId, clickX, clickY) {
      if (!_state || _state.paused || _state.modal) return false;
      var qty = _state.inventory[commodityId] || 0;
      if (qty <= 0) {
        aud().playError();
        pushToast('暂无该项库存可卖', '#A9B8CC');
        return false;
      }
      var unitPrice = Math.round(_state.prices[commodityId] * getEffectiveSellMultiplier(commodityId));
      var revenue = qty * unitPrice;
      var profit = revenue - qty * (_state.avgCost[commodityId] || unitPrice);
      _state.inventory[commodityId] = 0;
      _state.avgCost[commodityId] = 0;
      _state.energy = clamp(_state.energy - 2, 0, 100);
      _state.firstActionDone = true;

      triggerPulse('sell-' + commodityId);
      triggerHitStop(36, 4);
      var tag = profit > 0 ? ('+' + revenue + ' 营业额 (净赚' + profit + ')') : ('+' + revenue + ' 营业额');
      recordIncome(revenue, clickX || 310, clickY || 380, tag);
      checkEnergyExhaustion();
      return true;
    },

    // 免费验货（耗 10 精力，结合防骗眼力看穿铜包铝/注水纸板/空心电机）
    inspectPile: function (pileIndex) {
      if (!_state || _state.paused || _state.modal) return false;
      if (_state.pileOpenedToday) {
        pushToast('今日旧货堆已拆过，明日再来验新货！', '#A9B8CC');
        return false;
      }
      var pile = _state.piles[pileIndex];
      if (!pile || pile.opened) return false;
      if (pile.inspected || _state.xrayActiveToday) {
        pushToast('这堆货底细已经看清啦！', '#34C7A2');
        return false;
      }
      if (_state.energy < 10) {
        aud().playError();
        pushToast('精力不足 10 点！点顶部「整仓回神」歇一口气再验货', '#FF6B4A');
        return false;
      }

      _state.energy = clamp(_state.energy - 10, 0, 100);
      pile.inspected = true;
      var sense = getEffectiveFraudSense();
      var success = (Math.random() * 100) < Math.max(58, sense + 35);
      aud().playInspect();
      plat().vibrate('light');

      if (success || pile.outcomeType === 'fraud') {
        pile.inspectResult = pile.xrayHint;
        if (pile.outcomeType === 'fraud' && pile.fraudTrap) {
          unlockTrick(pile.fraudTrap.trickId);
          pushToast('行家验货识破！这堆暗藏「' + pile.fraudTrap.name + '」，再点可当场揭穿拿赔偿！', '#FF7A63');
        } else if (pile.outcomeType === 'treasure') {
          pushToast('强磁加掂重手感极佳！里头藏着「' + pile.treasure.name + '」！', '#FFD15C');
        } else {
          pushToast('验货完毕：' + pile.xrayHint, '#6CF2CD');
        }
      } else {
        pile.inspectResult = '成色一般，难辨深浅';
        pushToast('帆布裹得太严实没完全看透，提升防骗眼力或用火眼金睛！', '#A9B8CC');
      }
      saveSnapshot();
      return true;
    },

    openBlindPile: function (pileIndex, clickX, clickY) {
      if (!_state || _state.paused || _state.modal) return false;
      if (_state.pileOpenedToday) {
        aud().playError();
        pushToast('今日旧货堆已拆过，点「进入下一天」刷新新货堆！', '#FFD15C');
        return false;
      }
      var pile = _state.piles[pileIndex];
      if (!pile || pile.opened) return false;

      var seenThrough = _state.xrayActiveToday || (pile.inspected && pile.inspectResult === pile.xrayHint);
      // 已识破骗局：免费当场揭穿反赚赔偿，不花本金！
      if (pile.outcomeType === 'fraud' && seenThrough) {
        _state.pileOpenedToday = true;
        _state.firstActionDone = true;
        _state.firstSalvageDone = true;
        pile.opened = true;
        _state.fraudBustedCount += 1;
        _profile.totalFraudBusted += 1;
        _state.fraudSense = clamp(_state.fraudSense + 6, 0, 95);
        _state.reputation = clamp(_state.reputation + 8, 0, 100);
        if (pile.fraudTrap) unlockTrick(pile.fraudTrap.trickId);
        store().saveProfile(_profile);

        var reward = Math.round((pile.cost * 1.45) / 10) * 10;
        aud().playFraudBust();
        triggerHitStop(45, 7);
        spawnConfetti(clickX || 195, clickY || 440, 32);
        recordIncome(reward, clickX || 195, clickY || 440, '识破骗局赔偿 +' + reward);
        pushToast(pile.fraudTrap ? pile.fraudTrap.bustedText : '当场揭穿假货骗局，反赚赔偿还涨口碑！', '#34C7A2');
        return true;
      }

      if (_state.funds < pile.cost) {
        aud().playError();
        pushToast('银元不够收这堆（需 ' + pile.cost + ' 银元），先出货变现！', '#FF6B4A');
        return false;
      }

      _state.funds -= pile.cost;
      _state.energy = clamp(_state.energy - 8, 0, 100);
      _state.pileOpenedToday = true;
      _state.firstActionDone = true;
      _state.firstSalvageDone = true;
      pile.opened = true;
      _state.crateShakeIndex = pileIndex;
      _state.crateShakeTimer = 0.36;

      aud().playCrateOpen();
      triggerHitStop(40, 6);
      plat().vibrate('medium');

      var cx = clickX || 195;
      var cy = clickY || 440;

      // 未验货撞上骗局：按防骗眼力有概率临时警觉，否则吃亏长记性
      if (pile.outcomeType === 'fraud') {
        var instinctSave = (Math.random() * 100) < (getEffectiveFraudSense() * 0.55);
        if (pile.fraudTrap) unlockTrick(pile.fraudTrap.trickId);
        if (instinctSave) {
          _state.fraudBustedCount += 1;
          _profile.totalFraudBusted += 1;
          store().saveProfile(_profile);
          var refund = Math.round((pile.cost * 1.35) / 10) * 10;
          aud().playFraudBust();
          spawnConfetti(cx, cy, 24);
          recordIncome(refund, cx, cy, '眼力警觉反赚 +' + refund);
          pushToast('过秤瞬间眼力警觉！当场识破「' + pile.fraudTrap.name + '」拿回赔偿！', '#34C7A2');
        } else {
          var salvageBack = Math.round((pile.cost * 0.45) / 10) * 10;
          _state.funds += salvageBack;
          _state.fraudSense = clamp(_state.fraudSense + 5, 0, 95);
          aud().playError();
          spawnFloatText(cx, cy, '踩坑仅回 ' + salvageBack, '#FF6B4A', 1.15);
          pushToast(pile.fraudTrap ? pile.fraudTrap.trappedText : '这堆掺了假料，亏了一半本钱！', '#FF6B4A');
        }
        checkEnergyExhaustion();
        saveSnapshot();
        return true;
      }

      spawnConfetti(cx, cy, pile.outcomeType === 'treasure' ? 38 : 18);

      if (pile.outcomeType === 'treasure' && pile.treasure) {
        var tr = pile.treasure;
        var tierMult = 1 + _state.tierIndex * 0.16 + (_state.storyFlags.master_taught ? 0.12 : 0);
        var appraised = Math.round((tr.baseValue * tierMult) / 10) * 10;
        _state.raresFoundCount += 1;
        _state.discoveredInRun[tr.id] = true;
        _profile.discoveredTreasures[tr.id] = true;
        store().saveProfile(_profile);
        aud().playTreasure();
        plat().startHighlightRecord();

        // 拆出尖货/老物件弹窗 + 激励点位 #4（估价翻倍）
        _state.modal = {
          type: 'treasure',
          openedAt: AIGCUtils._now(),
          treasure: tr,
          appraised: appraised,
          doubled: false,
          fromX: cx,
          fromY: cy
        };
        checkEnergyExhaustion();
        return true;
      }

      if (pile.outcomeType === 'rich_scrap') {
        var bonusGain = Math.round((pile.cost * randRange(1.75, 2.35)) / 10) * 10;
        recordIncome(bonusGain, cx, cy, '拆出精铜废料 +' + bonusGain);
        pushToast('手气极佳！拆出满捆亮紫铜与黄铜阀，入账 ' + bonusGain + ' 银元！', '#34C7A2');
        checkEnergyExhaustion();
        return true;
      }

      var normalGain = Math.round((pile.cost * randRange(1.18, 1.55)) / 10) * 10;
      recordIncome(normalGain, cx, cy, '拆出杂项废品 +' + normalGain);
      pushToast('稳健回本，分拣杂项入账 ' + normalGain + ' 银元！', '#FFD15C');
      checkEnergyExhaustion();
      return true;
    },

    // 激励点位 #4：拆出尖货估价双倍
    claimTreasure: function (wantDouble) {
      var m = _state && _state.modal;
      if (!m || m.type !== 'treasure') return;
      if (!wantDouble) {
        if (!this.isSkipReady(m)) return; // 0.8s 防误触
        var amt = m.appraised;
        var fx = m.fromX;
        var fy = m.fromY;
        _state.modal = null;
        recordIncome(amt, fx, fy, '老物件入账 +' + amt);
        return;
      }

      plat().requestReward(
        'double_treasure',
        '资深估价师复核翻倍',
        '完成体验后，本件「' + m.treasure.name + '」估价立即翻倍至 ' + (m.appraised * 2) + ' 银元！',
        function () {
          if (!_state || !_state.modal || _state.modal.type !== 'treasure') return;
          var doubledAmt = _state.modal.appraised * 2;
          var fx2 = _state.modal.fromX;
          var fy2 = _state.modal.fromY;
          _state.modal = null;
          recordIncome(doubledAmt, fx2, fy2, '估价翻倍 +' + doubledAmt + '!');
          pushToast('估价翻倍成功！暴赚 ' + doubledAmt + ' 银元！', '#FFD15C');
        },
        function () {
          // 取消严格不发奖
          pushToast('已取消复核，原价可直接入账', '#A9B8CC');
        }
      );
    },

    // 激励点位 #1：火眼金睛透视（透视3堆旧货哪堆藏尖货并防骗）
    activateXray: function () {
      if (!_state || _state.paused || _state.modal) return;
      if (_state.xrayActiveToday) {
        pushToast('今日旧货堆已全部透视完毕！', '#34C7A2');
        return;
      }
      if (_state.pileOpenedToday) {
        pushToast('今日已拆过货堆，明日开市再透视新货堆！', '#A9B8CC');
        return;
      }
      triggerPulse('xray');
      plat().requestReward(
        'xray',
        '火眼金睛透视旧货堆',
        '100% 透视今日全部 3 堆旧货：金框锁定稀罕尖货，红框直接揪出铜包铝/注水骗局！',
        function () {
          _state.xrayActiveToday = true;
          aud().playTreasure();
          plat().vibrate('medium');
          pushToast('火眼金睛生效！尖货堆与假货骗局已全部标明！', '#34C7A2');
        },
        function () {
          pushToast('未启用透视，可耗精力验货或凭眼力挑选', '#A9B8CC');
        }
      );
    },

    // 激励点位 #2：明日铜价大盘内幕
    activateForecast: function () {
      if (!_state || _state.paused || _state.modal) return;
      if (_state.day >= _state.totalDays) {
        pushToast('今天已是第 25 天收官日，快清仓冲刺总营业额！', '#FFD15C');
        return;
      }
      if (_state.forecastRevealed) {
        pushToast('明日内幕：' + _state.tomorrowSecretName + ' 预计飙升 +' + _state.tomorrowSecretPct + '%！', '#FFD15C');
        return;
      }
      triggerPulse('forecast');
      plat().requestReward(
        'forecast',
        '明日金属大盘内幕',
        '提前获悉明日必涨核心品类与预计涨幅，今天低位满仓扫货明天直接起飞！',
        function () {
          _state.forecastRevealed = true;
          aud().playTreasure();
          plat().vibrate('medium');
          pushToast('大盘内幕解锁：明日「' + _state.tomorrowSecretName + '」预计暴涨 +' + _state.tomorrowSecretPct + '%！', '#FFD15C');
        },
        function () {
          pushToast('未查看明日内幕，按行情快讯稳健经营', '#A9B8CC');
        }
      );
    },

    // 激励点位 #3：钢厂货车包场高价收货
    activateTruckClear: function () {
      if (!_state || _state.paused || _state.modal) return;
      var stock = getTotalStock();
      if (stock <= 0) {
        aud().playError();
        pushToast('当前仓库空空如也，先低价收货再叫钢厂大货车！', '#A9B8CC');
        return;
      }
      triggerPulse('truck');
      var baseVal = getInventoryValue();
      var truckVal = Math.round(baseVal * 1.35);
      plat().requestReward(
        'truck',
        '钢厂货车包场高价收货',
        '钢厂专车直达！按当前溢价市价再乘 1.35 倍打包收走全部 ' + stock + ' 件库存（入账 ' + truckVal + ' 银元）！',
        function () {
          var liveVal = Math.round(getInventoryValue() * 1.35);
          var list = cfg().COMMODITIES;
          for (var i = 0; i < list.length; i++) {
            _state.inventory[list[i].id] = 0;
            _state.avgCost[list[i].id] = 0;
          }
          _state.truckUsedToday = true;
          _state.truckAnim = 1.6;
          aud().playTruck();
          triggerHitStop(45, 7);
          var L = _state.lastLayout;
          recordIncome(liveVal, L ? L.w * 0.5 : 195, L ? L.dioramaRect.y + 70 : 220, '钢厂包场 +' + liveVal + '!');
          pushToast('钢厂货车满载发车！1.35倍高价清仓入账 ' + liveVal + ' 银元！', '#FFD15C');
        },
        function () {
          pushToast('已取消呼叫钢厂货车，库存完好保留', '#A9B8CC');
        }
      );
    },

    nextDay: function () {
      if (!_state || _state.paused || _state.modal) return;
      triggerPulse('next-day');

      if (_state.day >= _state.totalDays) {
        openReportCard();
        return;
      }

      var forced = _state.tomorrowSecretId;
      _state.day += 1;
      _state.todayIncome = 0;
      _state.pileOpenedToday = false;
      _state.xrayActiveToday = false;
      _state.truckUsedToday = false;
      _state.restedToday = false;

      // 隔夜精力自然恢复 +42
      _state.energy = clamp(_state.energy + 42, 0, 100);

      // 隔夜货品鲜度/干燥度损耗（纸板与重货久捂掉干爽度）
      var list = cfg().COMMODITIES;
      var decay = 3;
      for (var i = 0; i < list.length; i++) {
        var q = _state.inventory[list[i].id] || 0;
        if (q > 0) decay += Math.min(8, q * (list[i].decayWeight || 0.4));
      }
      _state.freshness = clamp(Math.round(_state.freshness - Math.min(18, decay)), 25, 100);

      generateMarketForDay(_state.day, forced);
      _state.piles = generateDailyPiles(_state.day);
      aud().playNextDay();
      plat().vibrate('light');
      pushToast('第 ' + _state.day + ' 天开市！行情与 3 堆旧货已刷新，精力恢复', '#64D2FF');

      scheduleDailyEvents(_state.day);
      saveSnapshot();
    },

    closeShortcutModal: function (doAdd) {
      var m = _state && _state.modal;
      if (!m || m.type !== 'shortcut') return;
      if (!doAdd && !this.isSkipReady(m)) return;
      _state.modal = null;
      if (doAdd) {
        plat().addShortcut(function (ok, msg) {
          pushToast(msg, ok ? '#34C7A2' : '#A9B8CC');
        });
      }
    },

    triggerShare: function () {
      var tierName = getCurrentTier().name;
      var msg = '我在《废品站老板》用25天做到 ' + _state.totalTurnover + ' 营业额，建成「' + tierName + '」，你能超越吗？';
      plat().shareResult(msg, _state.totalTurnover, function (ok, tip) {
        pushToast(tip, ok ? '#34C7A2' : '#FFD15C');
      });
    },

    triggerRecordHighlight: function () {
      plat().publishHighlightVideo(function (ok, tip) {
        pushToast(tip, ok ? '#34C7A2' : '#FFD15C');
      });
    },

    triggerAddShortcut: function () {
      plat().addShortcut(function (ok, tip) {
        pushToast(tip, ok ? '#34C7A2' : '#FFD15C');
      });
    },

    update: function () {
      if (!_state) return;
      var now = AIGCUtils._now();
      var dt = Math.min(0.05, Math.max(0, (now - _lastNow) / 1000));
      _lastNow = now;

      if (_state.paused) return;

      _state.time += dt;
      _state.elapsedSec += dt;

      if (_state.hitStopRemain > 0) {
        _state.hitStopRemain = Math.max(0, _state.hitStopRemain - dt);
        return;
      }

      if (_state.shake > 0) {
        _state.shake = Math.max(0, _state.shake - dt * 26);
      }
      if (_state.truckAnim > 0) {
        _state.truckAnim = Math.max(0, _state.truckAnim - dt);
      }
      if (_state.crateShakeTimer > 0) {
        _state.crateShakeTimer = Math.max(0, _state.crateShakeTimer - dt);
        if (_state.crateShakeTimer <= 0) _state.crateShakeIndex = -1;
      }
      if (_state.comboTimer > 0) {
        _state.comboTimer = Math.max(0, _state.comboTimer - dt);
        if (_state.comboTimer <= 0) _state.combo = 0;
      }
      if (_state.toast) {
        _state.toast.ttl -= dt;
        if (_state.toast.ttl <= 0) _state.toast = null;
      }
      if (_state.tierBanner) {
        _state.tierBanner.ttl -= dt;
        if (_state.tierBanner.ttl <= 0) _state.tierBanner = null;
      }

      var pKeys = Object.keys(_state.pulses);
      for (var k = 0; k < pKeys.length; k++) {
        var pk = pKeys[k];
        _state.pulses[pk] -= dt * 5.2;
        if (_state.pulses[pk] <= 0) delete _state.pulses[pk];
      }

      for (var f = _state.floats.length - 1; f >= 0; f--) {
        var fl = _state.floats[f];
        fl.y += fl.vy * dt;
        fl.vy *= 0.96;
        fl.life -= dt;
        if (fl.life <= 0) _state.floats.splice(f, 1);
      }

      for (var c = _state.coins.length - 1; c >= 0; c--) {
        var co = _state.coins[c];
        co.t += dt / co.dur;
        if (co.t >= 1) _state.coins.splice(c, 1);
      }

      for (var i = _state.particles.length - 1; i >= 0; i--) {
        var pt = _state.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.gravity * dt;
        pt.rot += pt.vrot * dt;
        pt.life -= dt;
        if (pt.life <= 0) _state.particles.splice(i, 1);
      }
    }
  };

  AIGCUtils.Game = Game;
})();
