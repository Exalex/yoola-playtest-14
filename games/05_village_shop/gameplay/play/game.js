(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _state = null;
  var _saveData = null;
  var _rewardCtx = null;

  function makeSeededRand(seed) {
    var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function createEmptyInventory() {
    var items = AIGCUtils.Config.ITEMS;
    var inv = {};
    for (var i = 0; i < items.length; i++) {
      inv[items[i].id] = { qty: 0, avgCost: 0 };
    }
    return inv;
  }

  function getTotalStock(inv) {
    var total = 0;
    var items = AIGCUtils.Config.ITEMS;
    for (var i = 0; i < items.length; i++) {
      total += (inv[items[i].id] ? inv[items[i].id].qty : 0);
    }
    return total;
  }

  function getCapacity() {
    var cfg = AIGCUtils.Config;
    return cfg.BASE_CAPACITY + _state.tier.capacityBonus + _state.shelfLevel * cfg.SHELF_UPGRADE_STEP + _state.bonusCapacity;
  }

  function computePricesForDay(dayNum, forcedBoomItemId, runSeed) {
    var cfg = AIGCUtils.Config;
    var dayInfo = cfg.DAYS[Math.max(0, Math.min(cfg.TOTAL_DAYS - 1, dayNum - 1))];
    var prices = {};
    var trends = {};
    for (var i = 0; i < cfg.ITEMS.length; i++) {
      var item = cfg.ITEMS[i];
      var mult = (dayInfo.boost && dayInfo.boost[item.id]) ? dayInfo.boost[item.id] : 1.0;
      var jitter = 0.93 + makeSeededRand(runSeed + dayNum * 31 + i * 17) * 0.14;
      var raw = Math.round(item.basePrice * mult * jitter);
      if (forcedBoomItemId && forcedBoomItemId === item.id) {
        raw = Math.round(item.basePrice * 3.08);
      }
      var clamped = Math.max(item.minPrice, Math.min(item.maxPrice, raw));
      prices[item.id] = clamped;
      var ratio = clamped / item.basePrice;
      if (forcedBoomItemId && forcedBoomItemId === item.id) {
        trends[item.id] = { code: 'boom', label: '内幕暴涨x3', ratio: ratio };
      } else if (ratio >= 1.75) {
        trends[item.id] = { code: 'hot', label: '紧俏暴涨', ratio: ratio };
      } else if (ratio >= 1.25) {
        trends[item.id] = { code: 'up', label: '行情看俏', ratio: ratio };
      } else if (ratio <= 0.82) {
        trends[item.id] = { code: 'low', label: '抄底低价', ratio: ratio };
      } else {
        trends[item.id] = { code: 'flat', label: '平稳行情', ratio: ratio };
      }
    }
    return { prices: prices, trends: trends };
  }

  function pickTomorrowHotItem(nextDayNum, runSeed) {
    var cfg = AIGCUtils.Config;
    var idx = Math.floor(makeSeededRand(runSeed + nextDayNum * 97) * cfg.ITEMS.length);
    var dayInfo = cfg.DAYS[Math.max(0, Math.min(cfg.TOTAL_DAYS - 1, nextDayNum - 1))];
    var bestId = cfg.ITEMS[idx].id;
    var bestMult = 0;
    for (var i = 0; i < cfg.ITEMS.length; i++) {
      var id = cfg.ITEMS[i].id;
      var m = (dayInfo.boost && dayInfo.boost[id]) ? dayInfo.boost[id] : 1.0;
      if (m > bestMult) {
        bestMult = m;
        bestId = id;
      }
    }
    return bestId;
  }

  function getSellPrice(itemId) {
    var base = _state.prices[itemId] || 10;
    var mult = _state.tier.priceBonus;
    // 永久暗线/秘方加成
    if (_state.permPriceBonus > 0) mult *= (1 + _state.permPriceBonus);
    // 放学高峰客流x3 激励增益
    if (_state.rushBuffActive) mult *= 1.45;
    if (_state.todaySellBonus > 0) mult *= (1 + _state.todaySellBonus);
    // 四维联动：口碑声誉与鲜度真实影响成交单价
    if (_state.reputation >= 80) mult *= 1.12;
    else if (_state.reputation >= 65) mult *= 1.05;
    else if (_state.reputation < 35) mult *= 0.85;

    if (_state.freshness >= 85) mult *= 1.08;
    else if (_state.freshness < 45) mult *= 0.86;

    // 连击加成
    if (_state.comboCount >= 2) {
      var comboRate = Math.min(0.35, (_state.comboCount - 1) * 0.06);
      mult *= (1 + comboRate);
    }
    return Math.max(1, Math.round(base * mult));
  }

  function unlockRecipe(recipeId) {
    if (!recipeId || !_saveData) return;
    if (!_saveData.unlockedRecipes) _saveData.unlockedRecipes = {};
    if (!_saveData.unlockedRecipes[recipeId]) {
      _saveData.unlockedRecipes[recipeId] = true;
      var list = AIGCUtils.Config.RECIPES_CODEX || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === recipeId) {
          addToast('解锁掌柜秘方：《' + list[i].name + '》');
          break;
        }
      }
    }
  }

  function recordItemSale(itemId, qty, unitPrice) {
    if (!_saveData) return;
    if (!_saveData.itemStats) _saveData.itemStats = {};
    var rec = _saveData.itemStats[itemId] || { sold: 0, maxPrice: 0 };
    rec.sold += qty;
    if (unitPrice > rec.maxPrice) rec.maxPrice = unitPrice;
    _saveData.itemStats[itemId] = rec;
  }

  function addToast(text) {
    _state.toast = { text: text, timer: 2.6 };
  }

  function triggerBounce(btnKey) {
    _state.btnBounce[btnKey] = 1.0;
  }

  function triggerShake(intensity) {
    _state.shakeTimer = Math.max(_state.shakeTimer || 0, 0.16);
    _state.shakeIntensity = Math.max(_state.shakeIntensity || 0, intensity || 4);
  }

  function spawnFloatText(x, y, text, color, size) {
    _state.floats.push({
      x: x,
      y: y,
      vy: -52,
      text: text,
      color: color || '#FFD447',
      size: size || 22,
      life: 1.2,
      maxLife: 1.2
    });
  }

  function spawnCoins(fromX, fromY, count) {
    var ui = AIGCUtils.Layout.ui;
    var tx = ui ? ui.cashTarget.x : 140;
    var ty = ui ? ui.cashTarget.y : 126;
    var n = Math.max(5, Math.min(20, count || 9));
    for (var i = 0; i < n; i++) {
      _state.coins.push({
        sx: fromX + (Math.random() - 0.5) * 28,
        sy: fromY + (Math.random() - 0.5) * 16,
        cx: (fromX + tx) * 0.5 + (Math.random() - 0.5) * 110,
        cy: Math.min(fromY, ty) - 38 - Math.random() * 55,
        tx: tx,
        ty: ty,
        t: -i * 0.03,
        dur: 0.46 + Math.random() * 0.16,
        r: 5.5 + Math.random() * 2.5
      });
    }
  }

  function spawnConfetti(count, originX, originY) {
    var ui = AIGCUtils.Layout.ui;
    var cx = originX || (ui ? ui.w * 0.5 : 195);
    var cy = originY || (ui ? ui.h * 0.30 : 240);
    var colors = ['#FFD447', '#FF5942', '#2DB874', '#FF9F2E', '#FFF6D1', '#4AA8FF'];
    for (var i = 0; i < (count || 42); i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 75 + Math.random() * 195;
      _state.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 95,
        g: 280,
        size: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        rot: Math.random() * 6.28,
        vrot: (Math.random() - 0.5) * 10,
        life: 1.1 + Math.random() * 0.7,
        maxLife: 1.8
      });
    }
  }

  function persistProgress() {
    if (!_saveData || !_state) return;
    if (_state.totalRevenue > _saveData.bestRevenue) _saveData.bestRevenue = _state.totalRevenue;
    if (_state.bestDayIncome > _saveData.bestDayIncome) _saveData.bestDayIncome = _state.bestDayIncome;
    if (_state.tier.level > _saveData.highestTier) _saveData.highestTier = _state.tier.level;
    if (_state.day > _saveData.unlockedDay) _saveData.unlockedDay = _state.day;
    _saveData.muted = AIGCUtils.Audio ? AIGCUtils.Audio.isMuted() : false;
    _saveData.savedRun = {
      day: _state.day,
      cash: _state.cash,
      totalRevenue: _state.totalRevenue,
      bestDayIncome: _state.bestDayIncome,
      dayRevenue: _state.dayRevenue,
      freshness: _state.freshness,
      reputation: _state.reputation,
      energy: _state.energy,
      conscience: _state.conscience,
      permPriceBonus: _state.permPriceBonus,
      permFreshProtect: _state.permFreshProtect,
      shelfLevel: _state.shelfLevel,
      bonusCapacity: _state.bonusCapacity,
      inv: _state.inv,
      runSeed: _state.runSeed,
      tomorrowBoomId: _state.tomorrowBoomId,
      radioUsedToday: _state.radioUsedToday,
      rushBuffActive: _state.rushBuffActive,
      todaySellBonus: _state.todaySellBonus,
      nextDayBonus: _state.nextDayBonus,
      storyFlags: _state.storyFlags,
      usedEvents: _state.usedEvents,
      creditLedger: _state.creditLedger,
      pendingCreditOffer: _state.pendingCreditOffer,
      ledgerKindness: _state.ledgerKindness,
      goodCreditsRepaid: _state.goodCreditsRepaid,
      scammersRejected: _state.scammersRejected,
      bossDoneDays: _state.bossDoneDays
    };
    AIGCUtils.Storage.save(_saveData);
  }

  function checkTierUpgrade() {
    var cfg = AIGCUtils.Config;
    var next = cfg.getTierForRevenue(_state.totalRevenue);
    if (next.level > _state.tier.level) {
      _state.tier = next;
      _state.hitstopTimer = 0.04;
      triggerShake(6);
      _state.upgradeBanner = {
        tier: next,
        timer: 3.6
      };
      if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
      spawnConfetti(60);
      persistProgress();
    }
  }

  function pickCreditOfferForDay(dayNum) {
    var list = AIGCUtils.Config.CREDIT_CUSTOMERS;
    var creditDays = [3, 5, 7, 9, 12, 14, 17, 19, 21];
    var idx = -1;
    for (var i = 0; i < creditDays.length; i++) {
      if (creditDays[i] === dayNum) { idx = i; break; }
    }
    if (idx < 0) return null;
    var c = list[idx % list.length];
    return {
      id: c.id + '_d' + dayNum,
      customerId: c.id,
      name: c.name,
      avatarId: c.avatarId,
      emotion: c.emotion,
      honest: c.honest,
      amount: c.amount,
      repayDays: c.repayDays,
      repayMult: c.repayMult,
      quote: c.quote,
      clue: c.clue,
      repayNote: c.repayNote,
      defaultNote: c.defaultNote,
      repGain: c.repGain || 6,
      conscienceGain: c.conscienceGain || 6,
      rejectRepGain: c.rejectRepGain || 5
    };
  }

  function pickIndustryEventForDay(dayNum) {
    var events = AIGCUtils.Config.EVENTS;
    if (!events || events.length === 0) return null;
    var used = _state.usedEvents || {};
    var start = (dayNum * 5 + _state.runSeed) % events.length;
    for (var offset = 0; offset < events.length; offset++) {
      var ev = events[(start + offset) % events.length];
      if (!used[ev.id]) {
        return ev;
      }
    }
    return events[start];
  }

  function scheduleDayEvent(dayNum) {
    var cfg = AIGCUtils.Config;
    // 优先检查跨天回旋镖暗线节点
    var storyHit = cfg.getStoryActForDay(dayNum, _state.storyFlags, _state);
    if (storyHit) {
      return {
        kind: 'story',
        arc: storyHit.arc,
        data: storyHit.act
      };
    }
    // 其余日期从 32 个专属行业事件中不重复抽取
    var ev = pickIndustryEventForDay(dayNum);
    if (ev) {
      return {
        kind: 'industry',
        data: ev
      };
    }
    return null;
  }

  function startNewRun(startDay) {
    var cfg = AIGCUtils.Config;
    var d = Math.max(1, Math.min(cfg.TOTAL_DAYS, startDay || 1));
    var seed = Math.floor(Date.now() % 99991) + d * 17;
    var inv = createEmptyInventory();

    var initCash = cfg.INITIAL_CASH;
    var initRev = 0;
    if (d === 1) {
      // 开局前 15 秒瞬爽福利：3 包辣条 + 2 瓶橘子汽水，一进首屏立卖爆金字！
      inv.latiao = { qty: 3, avgCost: 10 };
      inv.soda = { qty: 2, avgCost: 14 };
    } else {
      initCash = cfg.INITIAL_CASH + (d - 1) * 180;
      initRev = (d - 1) * 520;
    }

    var tier = cfg.getTierForRevenue(initRev);
    var market = computePricesForDay(d, null, seed);

    _state = {
      screen: 'playing',
      day: d,
      cash: initCash,
      totalRevenue: initRev,
      dayRevenue: 0,
      bestDayIncome: 0,
      freshness: cfg.INITIAL_FRESHNESS,
      reputation: cfg.INITIAL_REPUTATION,
      energy: cfg.INITIAL_ENERGY,
      conscience: cfg.INITIAL_CONSCIENCE,
      permPriceBonus: 0,
      permFreshProtect: 0,
      shelfLevel: 0,
      bonusCapacity: 0,
      tier: tier,
      inv: inv,
      prices: market.prices,
      trends: market.trends,
      runSeed: seed,
      todayBoomId: null,
      tomorrowBoomId: null,
      radioUsedToday: false,
      truckUsedToday: false,
      rushBuffActive: false,
      doubleClaimedFinal: false,
      todaySellBonus: 0,
      nextDayBonus: 0,
      comboCount: 0,
      comboTimer: 0,
      firstSaleDone: d > 1,
      elapsedSec: 0,
      time: 0,
      hitstopTimer: 0,
      shakeTimer: 0,
      shakeIntensity: 0,
      cashBoxBounce: 0,
      btnBounce: {},
      floats: [],
      coins: [],
      particles: [],
      toast: null,
      upgradeBanner: null,
      storyFlags: {},
      usedEvents: {},
      bossDoneDays: {},
      creditLedger: [],
      pendingCreditOffer: pickCreditOfferForDay(d),
      ledgerKindness: 0,
      goodCreditsRepaid: 0,
      scammersRejected: 0,
      pendingEvent: null,
      activeModal: null,
      modalElapsed: 0,
      codexTab: 'snacks',
      evaluatedEnding: null,
      finalArcRecap: []
    };

    _state.pendingEvent = scheduleDayEvent(d);

    // 桌面回访每日老街坊礼包
    if (AIGCUtils.Platform && AIGCUtils.Platform.isFromShortcut()) {
      var todayKey = new Date().toISOString().slice(0, 10);
      if (_saveData && _saveData.shortcutGiftDay !== todayKey) {
        _saveData.shortcutGiftDay = todayKey;
        _state.cash += 120;
        addToast('桌面回访老街坊礼包：流动金 +120！');
      }
    }

    if (AIGCUtils.Platform) AIGCUtils.Platform.startHighlightRecord();
    persistProgress();
  }

  function init() {
    if (_state) return;
    _saveData = AIGCUtils.Storage.load();
    if (AIGCUtils.Audio) AIGCUtils.Audio.setMuted(_saveData.muted);
    if (AIGCUtils.Platform) AIGCUtils.Platform.init();
    startNewRun(1);
  }

  function checkEnergyCollapse() {
    if (_state.energy > 0) return false;
    if (_state.elapsedSec < 30) {
      _state.energy = 10;
      addToast('掌柜别太拼！喝口橘子汽水缓口气！');
      return false;
    }
    _state.energy = 0;
    _state.screen = 'clinic';
    _state.modalElapsed = 0;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
    return true;
  }

  function buyItem(itemIndex, qtyRequested) {
    var cfg = AIGCUtils.Config;
    var item = cfg.ITEMS[itemIndex];
    if (!item) return false;
    var price = _state.prices[item.id];
    var cap = getCapacity();
    var stock = getTotalStock(_state.inv);
    var free = Math.max(0, cap - stock);
    if (free <= 0) {
      addToast('货架已满！请先卖出库存或扩容货架');
      return false;
    }
    var afford = Math.floor(_state.cash / price);
    if (afford <= 0) {
      addToast('流动金不足！先出货或呼叫免息补货车');
      if (_state.elapsedSec >= 30 && stock === 0 && _state.screen === 'playing') {
        _state.screen = 'low_funds';
        _state.modalElapsed = 0;
      }
      return false;
    }

    var qty = Math.min(qtyRequested, free, afford);
    if (qty <= 0) return false;

    var cost = qty * price;
    var slot = _state.inv[item.id];
    var totalVal = slot.qty * slot.avgCost + cost;
    slot.qty += qty;
    slot.avgCost = Math.round(totalVal / slot.qty);
    _state.cash -= cost;
    // 进新鲜货微幅提升货架整体鲜度，搬货耗少量精力
    _state.freshness = clamp(_state.freshness + Math.min(8, Math.ceil(qty * 0.8)), 0, 100);
    _state.energy = clamp(_state.energy - (qty >= 5 ? 3 : 1), 0, 100);

    var ui = AIGCUtils.Layout.ui;
    if (ui && ui.cards[itemIndex]) {
      var c = ui.cards[itemIndex].card;
      spawnFloatText(c.x + c.w * 0.5, c.y + 24, '囤货 +' + qty, '#1E9E63', 17);
    }
    triggerBounce('cardL_' + itemIndex);
    triggerBounce('cardR_' + itemIndex);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playBuy();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');

    checkEnergyCollapse();
    persistProgress();
    return true;
  }

  function sellItem(itemIndex, silentToast) {
    var cfg = AIGCUtils.Config;
    var item = cfg.ITEMS[itemIndex];
    if (!item) return 0;
    var slot = _state.inv[item.id];
    if (!slot || slot.qty <= 0) return 0;

    _state.comboCount = _state.comboTimer > 0 ? Math.min(8, _state.comboCount + 1) : 1;
    _state.comboTimer = 4.2;

    var unitSell = getSellPrice(item.id);
    var qty = slot.qty;
    var revenue = unitSell * qty;
    var profit = revenue - slot.avgCost * qty;

    slot.qty = 0;
    slot.avgCost = 0;
    _state.cash += revenue;
    _state.totalRevenue += revenue;
    _state.dayRevenue += revenue;
    if (_state.dayRevenue > _state.bestDayIncome) _state.bestDayIncome = _state.dayRevenue;
    _state.firstSaleDone = true;
    _state.cashBoxBounce = 1.0;

    // 出货连击手感：40ms 微顿帧 + 轻微震屏 + 粒子 + 金币弧线
    if (revenue >= 80 || _state.comboCount >= 2) {
      _state.hitstopTimer = 0.04;
      triggerShake(revenue >= 300 ? 4.5 : 2.5);
    }

    recordItemSale(item.id, qty, unitSell);

    // 高价卖出解锁特定秘方
    if (item.id === 'latiao' && unitSell >= 22) unlockRecipe('school_rush');
    if (item.id === 'cracker' && unitSell >= 85) unlockRecipe('cold_stock');
    if (item.id === 'console' && unitSell >= 290) unlockRecipe('bus_watch');
    if (_state.day === 25 && revenue >= 200) unlockRecipe('eve_sprint');

    var ui = AIGCUtils.Layout.ui;
    if (ui && ui.cards[itemIndex]) {
      var c = ui.cards[itemIndex].card;
      var label = '+¥' + revenue + (_state.comboCount >= 2 ? ' 连击x' + _state.comboCount : '');
      spawnFloatText(c.x + c.w * 0.5, c.y + 18, label, '#FFD447', _state.comboCount >= 2 ? 23 : 20);
      spawnCoins(c.x + c.w * 0.5, c.y + c.h * 0.45, Math.min(18, 5 + Math.ceil(qty / 2)));
      if (profit > 0 && !silentToast) {
        spawnFloatText(c.x + c.w * 0.5, c.y + 40, '净利 +' + profit, '#FFEFA8', 13);
      }
    }

    triggerBounce('cardR_' + itemIndex);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playCash(_state.comboCount);
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');

    checkTierUpgrade();
    persistProgress();
    return revenue;
  }

  function handleCardLeftBtn(index) {
    buyItem(index, 1);
  }

  function handleCardRightBtn(index) {
    var item = AIGCUtils.Config.ITEMS[index];
    if (!item) return;
    var slot = _state.inv[item.id];
    if (slot && slot.qty > 0) {
      sellItem(index, false);
    } else {
      buyItem(index, 999);
    }
  }

  function handleQuickAction() {
    triggerBounce('quickBtn');
    var stock = getTotalStock(_state.inv);
    if (stock > 0) {
      var sum = 0;
      for (var i = 0; i < AIGCUtils.Config.ITEMS.length; i++) {
        if (_state.inv[AIGCUtils.Config.ITEMS[i].id].qty > 0) {
          sum += sellItem(i, true);
        }
      }
      if (sum > 0) {
        spawnConfetti(28);
        addToast('一键出货爆单！立收 +¥' + sum + ' 营业额！');
      }
      return;
    }

    // 空仓时智能抄底：自动找当前折扣最低的爆品囤满
    var cfg = AIGCUtils.Config;
    var bestIdx = 0;
    var lowestRatio = 99;
    for (var j = 0; j < cfg.ITEMS.length; j++) {
      var it = cfg.ITEMS[j];
      var r = _state.prices[it.id] / it.basePrice;
      if (_state.cash >= _state.prices[it.id] && r < lowestRatio) {
        lowestRatio = r;
        bestIdx = j;
      }
    }
    if (buyItem(bestIdx, 999)) {
      addToast('已智能抄底「' + cfg.ITEMS[bestIdx].shortName + '」！');
    }
  }

  function upgradeShelf() {
    var cfg = AIGCUtils.Config;
    triggerBounce('shelfBtn');
    if (_state.shelfLevel >= cfg.SHELF_UPGRADE_COSTS.length) {
      addToast('货架已扩建至最高级！');
      return;
    }
    var cost = cfg.SHELF_UPGRADE_COSTS[_state.shelfLevel];
    if (_state.cash < cost) {
      addToast('扩建货架需要 ¥' + cost + ' 流动金');
      return;
    }
    _state.cash -= cost;
    _state.shelfLevel += 1;
    _state.freshness = clamp(_state.freshness + 10, 0, 100);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
    spawnConfetti(24);
    addToast('货架扩建成功！总容量达 ' + getCapacity() + ' 格！');
    persistProgress();
  }

  // ── 4 个剧情融合激励点位（统一走 KwaiAd.showRewarded）──────────────────────
  function triggerRadioInsider() {
    triggerBounce('radioBtn');
    if (_state.day >= AIGCUtils.Config.TOTAL_DAYS) {
      addToast('今天已是除夕终局，全力清仓冲刺吧！');
      return;
    }
    if (_state.tomorrowBoomId) {
      var it = AIGCUtils.Config.getItemById(_state.tomorrowBoomId);
      addToast('明日暴涨爆品已锁定：「' + it.shortName + '」x3！');
      return;
    }
    if (_state.radioUsedToday) {
      addToast('今日大喇叭内幕已收听完毕');
      return;
    }
    AIGCUtils.Platform.requestReward(
      'radio_insider',
      '村口大喇叭早知道',
      '提前揭晓并锁定明天某款童年爆品暴涨 3 倍行情！',
      function () {
        var hotId = pickTomorrowHotItem(_state.day + 1, _state.runSeed);
        _state.tomorrowBoomId = hotId;
        _state.radioUsedToday = true;
        var item = AIGCUtils.Config.getItemById(hotId);
        if (AIGCUtils.Audio) AIGCUtils.Audio.playRadio();
        if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');
        spawnConfetti(22);
        addToast('大喇叭内幕：明日「' + item.shortName + '」暴涨 3 倍，快囤！');
        persistProgress();
      },
      function () {
        addToast('已取消收听，未发放内幕提示');
      }
    );
  }

  function triggerSupplyTruck() {
    triggerBounce('truckBtn');
    if (_state.truckUsedToday && _state.screen === 'playing') {
      addToast('今天批发部补货车已经来过啦，明天再来！');
      return;
    }
    AIGCUtils.Platform.requestReward(
      'supply_truck',
      '批发部免息救急补货车',
      '免费获赠 10 件热门爆品 + 160 流动金 + 恢复 25 点精力！',
      function () {
        var cfg = AIGCUtils.Config;
        var cap = getCapacity();
        var stock = getTotalStock(_state.inv);
        var free = Math.max(0, cap - stock);
        var targetId = _state.tomorrowBoomId || cfg.ITEMS[_state.day % 4].id;
        var addQty = Math.min(10, Math.max(free, 0));
        if (addQty > 0) {
          var slot = _state.inv[targetId];
          var totalVal = slot.qty * slot.avgCost;
          slot.qty += addQty;
          slot.avgCost = slot.qty > 0 ? Math.round(totalVal / slot.qty) : 0;
        }
        _state.cash += 160;
        _state.energy = clamp(_state.energy + 25, 0, 100);
        _state.freshness = clamp(_state.freshness + 12, 0, 100);
        _state.truckUsedToday = true;
        if (_state.screen === 'low_funds' || _state.screen === 'clinic') {
          _state.screen = 'playing';
        }
        if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
        if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
        spawnConfetti(32);
        var it = cfg.getItemById(targetId);
        addToast('免息补货车送达：' + it.shortName + '+' + addQty + '、流动金+160、精力+25！');
        persistProgress();
      },
      function () {
        addToast('已取消呼叫补货车，未发放货品');
      }
    );
  }

  function triggerRushHour() {
    triggerBounce('rushBtn');
    if (_state.rushBuffActive) {
      addToast('放学高峰客流 x3 正在热卖中！');
      return;
    }
    AIGCUtils.Platform.requestReward(
      'rush_hour',
      '放学高峰客流翻倍',
      '今日全店客流动画 x3，全部商品卖出成交价叠加 +45%！',
      function () {
        _state.rushBuffActive = true;
        if (AIGCUtils.Audio) AIGCUtils.Audio.playFirework();
        if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
        spawnConfetti(36);
        addToast('放学高峰开启！全场卖出溢价 +45%！');
        persistProgress();
      },
      function () {
        addToast('已取消开启高峰客流');
      }
    );
  }

  function triggerFestivalDouble() {
    if (_state.screen === 'final_report' && _state.doubleClaimedFinal) {
      addToast('除夕终局双倍营业额已领取！');
      return;
    }
    var baseAmt = Math.max(180, _state.dayRevenue);
    AIGCUtils.Platform.requestReward(
      'festival_double',
      '节日大卖营业额双倍',
      '额外再领 +¥' + baseAmt + ' 营业额流动金，加速冲击更高店铺阶位！',
      function () {
        _state.cash += baseAmt;
        _state.totalRevenue += baseAmt;
        _state.dayRevenue += baseAmt;
        if (_state.dayRevenue > _state.bestDayIncome) _state.bestDayIncome = _state.dayRevenue;
        if (_state.screen === 'final_report') {
          _state.doubleClaimedFinal = true;
          _state.evaluatedEnding = AIGCUtils.Config.evaluateEnding(_state, _saveData);
          if (_state.evaluatedEnding && _saveData) {
            _saveData.unlockedEndings[_state.evaluatedEnding.id] = true;
          }
        } else if (_state.screen === 'festival_settle') {
          _state.screen = 'playing';
          advanceToNextDayCore();
        }
        checkTierUpgrade();
        if (AIGCUtils.Audio) AIGCUtils.Audio.playFirework();
        if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
        spawnConfetti(50);
        addToast('双倍营业额到账：+¥' + baseAmt + '！');
        persistProgress();
      },
      function () {
        addToast('已取消双倍领取，保持原营业额');
      }
    );
  }

  // ── 统一效果执行器（供 32 行业事件 + 3 暗线 + 5 场生死考共用）────────────
  function applyEffect(eff, isStoryAct, storyActId) {
    var cfg = AIGCUtils.Config;
    var logs = [];

    if (isStoryAct && storyActId) {
      _state.storyFlags['done_' + storyActId] = true;
    }

    if (!eff) return logs;

    if (eff.setFlags) {
      var keys = Object.keys(eff.setFlags);
      for (var fk = 0; fk < keys.length; fk++) {
        _state.storyFlags[keys[fk]] = eff.setFlags[keys[fk]];
      }
    }

    // 特殊检定逻辑
    if (eff.special === 'exam_day5_rep') {
      if (_state.reputation >= 60) {
        _state.cash = Math.max(0, _state.cash - 130);
        _state.reputation = clamp(_state.reputation + 6, 0, 100);
        logs.push('凭好口碑减半交租 -130，口碑+6！');
      } else {
        _state.cash = Math.max(0, _state.cash - 260);
        _state.reputation = clamp(_state.reputation - 6, 0, 100);
        logs.push('口碑不足 60，仍全额交租 -260 且口碑-6');
      }
    } else if (eff.special === 'exam_day10_service') {
      if (_state.storyFlags.supermarket_service) {
        _state.reputation = clamp(_state.reputation + 12, 0, 100);
        _state.freshness = clamp(_state.freshness + 15, 0, 100);
        _state.permPriceBonus += 0.06;
        _state.storyFlags.supermarket_counter = true;
        logs.push('代收角显神威！老乡司机送货破局，口碑+12、售价+6%！');
      } else {
        _state.cash = Math.max(0, _state.cash - 220);
        _state.energy = clamp(_state.energy - 14, 0, 100);
        logs.push('未建代收角，只能高价找散货苦撑（资金-220，精力-14）');
      }
    } else if (eff.special === 'event_health_check') {
      if (_state.freshness >= 75) {
        _state.cash += 240;
        _state.totalRevenue += 240;
        _state.reputation = clamp(_state.reputation + 12, 0, 100);
        unlockRecipe('icebox_care');
        logs.push('鲜度达标获颁示范店！奖励+240、口碑+12！');
      } else {
        _state.cash = Math.max(0, _state.cash - 120);
        _state.reputation = clamp(_state.reputation - 8, 0, 100);
        logs.push('鲜度低于 75 被责令整改（罚款-120、口碑-8）');
      }
    } else if (eff.special === 'exam_day25_settle') {
      // 终局清算标志
      _state.bossDoneDays[25] = true;
    }

    if (typeof eff.cash === 'number' && eff.cash !== 0) {
      _state.cash = Math.max(0, _state.cash + eff.cash);
      logs.push('资金' + (eff.cash > 0 ? '+' : '') + eff.cash);
    }
    if (typeof eff.revenue === 'number' && eff.revenue > 0) {
      _state.totalRevenue += eff.revenue;
      _state.dayRevenue += eff.revenue;
      if (_state.dayRevenue > _state.bestDayIncome) _state.bestDayIncome = _state.dayRevenue;
    }
    if (typeof eff.rep === 'number' && eff.rep !== 0) {
      _state.reputation = clamp(_state.reputation + eff.rep, 0, 100);
      logs.push('口碑' + (eff.rep > 0 ? '+' : '') + eff.rep);
    }
    if (typeof eff.conscience === 'number' && eff.conscience !== 0) {
      _state.conscience = clamp(_state.conscience + eff.conscience, 0, 100);
    }
    if (typeof eff.energy === 'number' && eff.energy !== 0) {
      _state.energy = clamp(_state.energy + eff.energy, 0, 100);
      logs.push('精力' + (eff.energy > 0 ? '+' : '') + eff.energy);
    }
    if (typeof eff.fresh === 'number' && eff.fresh !== 0) {
      _state.freshness = clamp(_state.freshness + eff.fresh, 0, 100);
      logs.push('鲜度' + (eff.fresh > 0 ? '+' : '') + eff.fresh);
    }
    if (typeof eff.permFreshBonus === 'number') {
      _state.permFreshProtect += eff.permFreshBonus;
    }
    if (typeof eff.permBonus === 'number') {
      _state.permPriceBonus += eff.permBonus;
    }
    if (typeof eff.todayBonus === 'number') {
      _state.todaySellBonus += eff.todayBonus;
    }
    if (typeof eff.nextDayBonus === 'number') {
      _state.nextDayBonus += eff.nextDayBonus;
    }
    if (typeof eff.bonusCap === 'number') {
      _state.bonusCapacity += eff.bonusCap;
      logs.push('货架+' + eff.bonusCap + '格');
    }
    if (typeof eff.ledgerKindness === 'number') {
      _state.ledgerKindness += eff.ledgerKindness;
    }
    if (eff.itemBoost && _state.prices[eff.itemBoost.id]) {
      var itB = cfg.getItemById(eff.itemBoost.id);
      _state.prices[eff.itemBoost.id] = Math.min(itB.maxPrice, Math.round(_state.prices[eff.itemBoost.id] * eff.itemBoost.mult));
      _state.trends[eff.itemBoost.id] = { code: 'hot', label: '奇遇暴涨', ratio: 2.0 };
      logs.push(itB.shortName + '行情暴涨');
    }
    if (eff.grantItems && eff.grantItems.length > 0) {
      for (var gi = 0; gi < eff.grantItems.length; gi++) {
        var g = eff.grantItems[gi];
        var free = Math.max(0, getCapacity() - getTotalStock(_state.inv));
        var addQ = Math.min(g.qty, Math.max(free, 2));
        var sl = _state.inv[g.id];
        if (sl && addQ > 0) {
          var tv = sl.qty * sl.avgCost;
          sl.qty += addQ;
          sl.avgCost = Math.round(tv / sl.qty);
          logs.push(cfg.getItemById(g.id).shortName + '+' + addQ);
        }
      }
    }
    if (eff.revealBoom && _state.day < cfg.TOTAL_DAYS) {
      _state.tomorrowBoomId = pickTomorrowHotItem(_state.day + 1, _state.runSeed);
      var bItem = cfg.getItemById(_state.tomorrowBoomId);
      logs.push('明日「' + bItem.shortName + '」暴涨x3');
    }
    if (eff.recipe) {
      unlockRecipe(eff.recipe);
    }

    return logs;
  }

  // ── 剧情弹窗 / 生死考弹窗 交互 ─────────────────────────────────────────────
  function openPendingEvent() {
    if (!_state.pendingEvent) return;
    _state.activeModal = _state.pendingEvent;
    _state.screen = 'event';
    _state.modalElapsed = 0;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playEvent();
  }

  function resolveEvent(choiceKey) {
    var modal = _state.activeModal;
    if (!modal) {
      _state.screen = 'playing';
      return;
    }
    var opt = choiceKey === 'A' ? modal.data.optA : modal.data.optB;
    var isBoss = modal.kind === 'boss';
    var isStory = modal.kind === 'story';

    var logs = applyEffect(opt.effect, isStory, modal.data.id);

    if (modal.kind === 'industry') {
      _state.usedEvents[modal.data.id] = true;
    }
    if (isBoss) {
      _state.bossDoneDays[modal.data.day] = true;
    } else {
      _state.pendingEvent = null;
    }
    _state.activeModal = null;
    _state.screen = 'playing';

    if (AIGCUtils.Audio) {
      if (isBoss || isStory) AIGCUtils.Audio.playUpgrade();
      else AIGCUtils.Audio.playCash(2);
    }
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');
    spawnConfetti(isBoss || isStory ? 34 : 18);

    if (logs.length > 0) {
      addToast(logs.join(' · '));
    } else {
      addToast('决定已落定！');
    }

    checkTierUpgrade();

    // 若为第 25 天终局生死考，完成后直接进入除夕终局结算
    if (isBoss && modal.data.day === AIGCUtils.Config.TOTAL_DAYS) {
      finishFinalDay();
      return;
    }

    // 若为第 5/10/15/20 天生死考，考完继续推进到下一天
    if (isBoss) {
      continueAfterBossExam();
      return;
    }

    checkEnergyCollapse();
    persistProgress();
  }

  // ── 赊账本弹窗 交互 ────────────────────────────────────────────────────────
  function openLedger() {
    triggerBounce('ledgerBtn');
    _state.screen = 'ledger';
    _state.modalElapsed = 0;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playLedger();
  }

  function closeLedger() {
    _state.screen = 'playing';
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function decideCreditOffer(approve) {
    var offer = _state.pendingCreditOffer;
    if (!offer) return;
    if (approve) {
      if (_state.cash < offer.amount) {
        addToast('流动金不足 ¥' + offer.amount + '，暂无法赊账');
        return;
      }
      _state.cash -= offer.amount;
      _state.creditLedger.push({
        id: offer.id,
        name: offer.name,
        honest: offer.honest,
        amount: offer.amount,
        dueDay: Math.min(AIGCUtils.Config.TOTAL_DAYS, _state.day + offer.repayDays),
        repayAmount: offer.honest ? Math.round(offer.amount * offer.repayMult) : 0,
        status: 'open',
        repayNote: offer.repayNote,
        defaultNote: offer.defaultNote,
        repGain: offer.repGain,
        conscienceGain: offer.conscienceGain
      });
      if (offer.honest) {
        _state.ledgerKindness += 1;
        _state.conscience = clamp(_state.conscience + 4, 0, 100);
        addToast('已记入蓝皮赊账本：' + offer.name + ' 赊 ¥' + offer.amount + '（' + offer.repayDays + '天后还）');
      } else {
        addToast('记账完成：' + offer.name + ' 拿货走人（心里隐约有点悬…）');
      }
      if (AIGCUtils.Audio) AIGCUtils.Audio.playLedger();
    } else {
      if (!offer.honest) {
        _state.scammersRejected += 1;
        _state.reputation = clamp(_state.reputation + offer.rejectRepGain, 0, 100);
        unlockRecipe('credit_eye');
        addToast('火眼金睛识破老赖「' + offer.name + '」！守住本金，口碑+' + offer.rejectRepGain);
        if (AIGCUtils.Audio) AIGCUtils.Audio.playCash(2);
      } else {
        _state.reputation = clamp(_state.reputation - 2, 0, 100);
        addToast('婉拒了 ' + offer.name + ' 的赊账请求');
        if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
      }
    }
    _state.pendingCreditOffer = null;
    persistProgress();
  }

  // ── 图鉴 & 秘方 & 结局墙弹窗 交互 ──────────────────────────────────────────
  function openCodex(tabName) {
    triggerBounce('codexBtn');
    _state.codexTab = tabName || 'snacks';
    _state.screen = 'codex';
    _state.modalElapsed = 0;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function setCodexTab(tabName) {
    _state.codexTab = tabName;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function closeCodex() {
    _state.screen = 'playing';
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  // ── 推进下一天与每 5 天生死考 / 除夕终局 ───────────────────────────────────
  function requestNextDay() {
    triggerBounce('nextDayBtn');
    var cfg = AIGCUtils.Config;

    // 若当日有尚未处理的跨天回旋镖暗线，优先弹窗体验绝不错过！
    if (_state.pendingEvent && _state.pendingEvent.kind === 'story') {
      openPendingEvent();
      return;
    }

    // 检查是否触发每 5 天高潮生死考（Day 5, 10, 15, 20, 25）
    var exam = cfg.BOSS_EXAMS[_state.day];
    if (exam && !_state.bossDoneDays[_state.day]) {
      _state.activeModal = { kind: 'boss', data: exam };
      _state.screen = 'event';
      _state.modalElapsed = 0;
      if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
      return;
    }

    if (_state.day >= cfg.TOTAL_DAYS) {
      finishFinalDay();
      return;
    }

    var dayInfo = cfg.DAYS[_state.day - 1];
    if (dayInfo && dayInfo.isFestival && _state.dayRevenue >= 150) {
      _state.screen = 'festival_settle';
      _state.modalElapsed = 0;
      if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
      return;
    }

    advanceToNextDayCore();
  }

  function continueAfterBossExam() {
    var cfg = AIGCUtils.Config;
    var dayInfo = cfg.DAYS[_state.day - 1];
    if (dayInfo && dayInfo.isFestival && _state.dayRevenue >= 150) {
      _state.screen = 'festival_settle';
      _state.modalElapsed = 0;
      return;
    }
    advanceToNextDayCore();
  }

  function dismissFestivalSettle() {
    if (_state.modalElapsed < 0.8) return;
    _state.screen = 'playing';
    advanceToNextDayCore();
  }

  function settleOvernightCredits(newDay) {
    var msg = '';
    for (var i = 0; i < _state.creditLedger.length; i++) {
      var rec = _state.creditLedger[i];
      if (rec.status !== 'open') continue;
      if (newDay >= rec.dueDay) {
        if (rec.honest) {
          rec.status = 'repaid';
          _state.cash += rec.repayAmount;
          _state.totalRevenue += rec.repayAmount;
          _state.reputation = clamp(_state.reputation + rec.repGain, 0, 100);
          _state.conscience = clamp(_state.conscience + rec.conscienceGain, 0, 100);
          _state.goodCreditsRepaid += 1;
          msg = '暖心还账！' + rec.name + ' 连本带谢意还回 +¥' + rec.repayAmount + '！';
          spawnConfetti(26);
        } else {
          rec.status = 'defaulted';
          msg = '赊账呆账：' + rec.name + ' 躲去邻镇打牌赖账了！';
        }
      }
    }
    return msg;
  }

  function applyOvernightFreshnessDecay() {
    var cfg = AIGCUtils.Config;
    var totalStock = getTotalStock(_state.inv);
    if (totalStock <= 0) {
      // 空仓擦拭货架自然恢复鲜度
      _state.freshness = clamp(_state.freshness + 8, 0, 100);
      return;
    }
    var weightedDecay = 0;
    for (var i = 0; i < cfg.ITEMS.length; i++) {
      var it = cfg.ITEMS[i];
      var qty = _state.inv[it.id] ? _state.inv[it.id].qty : 0;
      if (qty > 0) {
        weightedDecay += qty * it.decayRate;
      }
    }
    var avgDecay = Math.round(weightedDecay / totalStock);
    var protect = (_state.tier.freshProtect || 0) + (_state.permFreshProtect || 0);
    var loss = Math.max(1, avgDecay - protect);
    _state.freshness = clamp(_state.freshness - loss, 18, 100);
  }

  function advanceToNextDayCore() {
    var cfg = AIGCUtils.Config;
    if (_state.day >= cfg.TOTAL_DAYS) {
      finishFinalDay();
      return;
    }

    _state.day += 1;
    _state.todayBoomId = _state.tomorrowBoomId;
    _state.tomorrowBoomId = null;
    _state.radioUsedToday = false;
    _state.truckUsedToday = false;
    _state.rushBuffActive = false;
    _state.dayRevenue = 0;
    _state.todaySellBonus = _state.nextDayBonus;
    _state.nextDayBonus = 0;
    _state.comboCount = 0;
    _state.comboTimer = 0;

    // 隔夜四维结算：休息恢复精力 + 鲜货损耗 + 赊账本到期回款
    _state.energy = clamp(_state.energy + 42, 0, 100);
    applyOvernightFreshnessDecay();
    var creditMsg = settleOvernightCredits(_state.day);

    var market = computePricesForDay(_state.day, _state.todayBoomId, _state.runSeed);
    _state.prices = market.prices;
    _state.trends = market.trends;

    // 刷新今日赊账请求与今日事件/暗线
    _state.pendingCreditOffer = pickCreditOfferForDay(_state.day);
    _state.pendingEvent = scheduleDayEvent(_state.day);

    checkTierUpgrade();

    if (AIGCUtils.Audio) AIGCUtils.Audio.playNextDay();
    if (creditMsg) {
      addToast(creditMsg);
    } else if (_state.todayBoomId) {
      var it = cfg.getItemById(_state.todayBoomId);
      addToast('大喇叭应验！今日「' + it.shortName + '」3 倍暴涨！');
    } else {
      var dInfo = cfg.DAYS[_state.day - 1];
      addToast('第 ' + _state.day + ' 天：' + dInfo.label);
    }

    // 跨天回旋镖暗线自动弹出（开局前30秒过后）
    if (_state.pendingEvent && _state.pendingEvent.kind === 'story' && _state.elapsedSec >= 12) {
      openPendingEvent();
    } else if (_state.elapsedSec >= 30 && _state.cash < 15 && getTotalStock(_state.inv) === 0) {
      _state.screen = 'low_funds';
      _state.modalElapsed = 0;
    }

    persistProgress();
  }

  function finishFinalDay() {
    var cfg = AIGCUtils.Config;
    // 清仓剩余库存并按除夕价变现
    var clearSum = 0;
    for (var i = 0; i < cfg.ITEMS.length; i++) {
      var it = cfg.ITEMS[i];
      var sl = _state.inv[it.id];
      if (sl && sl.qty > 0) {
        var uPrice = getSellPrice(it.id);
        var val = uPrice * sl.qty;
        clearSum += val;
        recordItemSale(it.id, sl.qty, uPrice);
        sl.qty = 0;
        sl.avgCost = 0;
      }
    }
    if (clearSum > 0) {
      _state.cash += clearSum;
      _state.totalRevenue += clearSum;
      _state.dayRevenue += clearSum;
      if (_state.dayRevenue > _state.bestDayIncome) _state.bestDayIncome = _state.dayRevenue;
      checkTierUpgrade();
    }

    if (_saveData) {
      _saveData.runCount = (_saveData.runCount || 0) + 1;
    }

    _state.evaluatedEnding = cfg.evaluateEnding(_state, _saveData);
    _state.finalArcRecap = cfg.buildArcRecap(_state.storyFlags);

    if (_saveData && _state.evaluatedEnding) {
      if (!_saveData.unlockedEndings) _saveData.unlockedEndings = {};
      _saveData.unlockedEndings[_state.evaluatedEnding.id] = true;
    }

    _state.screen = 'final_report';
    _state.modalElapsed = 0;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playFirework();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
    spawnConfetti(75);
    persistProgress();
  }

  // ── 资金见底 / 精力耗尽卫生室 免费保底选项（严格延迟 0.8s 激活）────────────
  function dismissLowFunds() {
    if (_state.modalElapsed < 0.8) return;
    _state.cash += 80;
    _state.screen = 'playing';
    addToast('老街坊凑了 80 流动金帮周转，东山再起！');
    persistProgress();
  }

  function dismissClinic() {
    if (_state.modalElapsed < 0.8) return;
    var fee = Math.min(_state.cash, 120);
    _state.cash -= fee;
    _state.energy = 68;
    _state.screen = 'playing';
    addToast('村卫生室挂完盐水（花费 ¥' + fee + '），精力恢复至 68！');
    persistProgress();
  }

  // ── 暂停 / 选关 / 首页 / 激励本地确认层 ───────────────────────────────────
  function toggleMute() {
    triggerBounce('muteBtn');
    if (!AIGCUtils.Audio) return;
    var next = !AIGCUtils.Audio.isMuted();
    AIGCUtils.Audio.setMuted(next);
    if (!next) AIGCUtils.Audio.playTap();
    addToast(next ? '已静音' : '音效已开启');
    persistProgress();
  }

  function togglePause() {
    triggerBounce('pauseBtn');
    if (_state.screen === 'playing') {
      _state.screen = 'paused';
      _state.modalElapsed = 0;
    } else if (_state.screen === 'paused') {
      _state.screen = 'playing';
    }
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function openDaySelect() {
    _state.screen = 'levels';
    _state.modalElapsed = 0;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function closeDaySelect() {
    _state.screen = 'paused';
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function selectDayNode(dayNum) {
    if (!_saveData) return;
    if (dayNum > (_saveData.unlockedDay || 1)) {
      addToast('第 ' + dayNum + ' 天尚未解锁');
      return;
    }
    startNewRun(dayNum);
    addToast('已切入第 ' + dayNum + ' 天经营节点！');
  }

  function goHome() {
    _state.screen = 'home';
    _state.modalElapsed = 0;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function resumeFromHome() {
    _state.screen = 'playing';
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function restartGame() {
    startNewRun(1);
    addToast('全新开张！带着老掌柜秘方再创传奇！');
  }

  function openRewardPreview(placementKey, title, desc, onConfirm, onCancel) {
    _rewardCtx = {
      prevScreen: _state.screen,
      placementKey: placementKey,
      title: title,
      desc: desc,
      onConfirm: onConfirm,
      onCancel: onCancel
    };
    _state.screen = 'reward_preview';
    _state.modalElapsed = 0;
  }

  function confirmRewardPreview() {
    if (!_rewardCtx) return;
    var ctx = _rewardCtx;
    _rewardCtx = null;
    _state.screen = ctx.prevScreen || 'playing';
    if (ctx.onConfirm) ctx.onConfirm();
  }

  function cancelRewardPreview() {
    if (!_rewardCtx) return;
    var ctx = _rewardCtx;
    _rewardCtx = null;
    _state.screen = ctx.prevScreen || 'playing';
    if (ctx.onCancel) ctx.onCancel();
  }

  function handleShare() {
    AIGCUtils.Platform.share(_state.totalRevenue, _state.tier.level, function (msg) {
      addToast(msg);
    });
  }

  function handleShortcut() {
    AIGCUtils.Platform.addShortcut(function (msg) {
      addToast(msg);
    });
  }

  function handleRecordPublish() {
    AIGCUtils.Platform.publishHighlightVideo(function (msg) {
      addToast(msg);
    });
  }

  function onAppHide() {
    persistProgress();
  }

  function update(dt) {
    if (!_state) return;
    var step = Math.min(0.05, Math.max(0, dt || 0.016));
    _state.time += step;

    if (_state.hitstopTimer > 0) {
      _state.hitstopTimer = Math.max(0, _state.hitstopTimer - step);
      return;
    }

    if (_state.shakeTimer > 0) {
      _state.shakeTimer = Math.max(0, _state.shakeTimer - step);
    }

    if (_state.screen === 'playing') {
      _state.elapsedSec += step;
    } else {
      _state.modalElapsed += step;
    }

    if (_state.comboTimer > 0) {
      _state.comboTimer -= step;
      if (_state.comboTimer <= 0) {
        _state.comboTimer = 0;
        _state.comboCount = 0;
      }
    }

    if (_state.cashBoxBounce > 0) {
      _state.cashBoxBounce = Math.max(0, _state.cashBoxBounce - step * 4.2);
    }

    var bKeys = Object.keys(_state.btnBounce);
    for (var bi = 0; bi < bKeys.length; bi++) {
      var k = bKeys[bi];
      _state.btnBounce[k] = Math.max(0, _state.btnBounce[k] - step * 5.2);
      if (_state.btnBounce[k] <= 0) delete _state.btnBounce[k];
    }

    if (_state.toast) {
      _state.toast.timer -= step;
      if (_state.toast.timer <= 0) _state.toast = null;
    }

    if (_state.upgradeBanner) {
      _state.upgradeBanner.timer -= step;
      if (_state.upgradeBanner.timer <= 0) _state.upgradeBanner = null;
    }

    for (var fi = _state.floats.length - 1; fi >= 0; fi--) {
      var fl = _state.floats[fi];
      fl.y += fl.vy * step;
      fl.vy *= 0.94;
      fl.life -= step;
      if (fl.life <= 0) _state.floats.splice(fi, 1);
    }

    for (var ci = _state.coins.length - 1; ci >= 0; ci--) {
      var c = _state.coins[ci];
      c.t += step;
      if (c.t >= c.dur) {
        _state.cashBoxBounce = 0.7;
        _state.coins.splice(ci, 1);
      }
    }

    for (var pi = _state.particles.length - 1; pi >= 0; pi--) {
      var p = _state.particles[pi];
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.vy += p.g * step;
      p.rot += p.vrot * step;
      p.life -= step;
      if (p.life <= 0) _state.particles.splice(pi, 1);
    }
  }

  AIGCUtils.Game = {
    init: init,
    update: update,
    getState: function () { return _state; },
    getSaveData: function () { return _saveData; },
    getRewardCtx: function () { return _rewardCtx; },
    getTotalStock: function () { return _state ? getTotalStock(_state.inv) : 0; },
    getCapacity: getCapacity,
    getSellPrice: getSellPrice,
    handleCardLeftBtn: handleCardLeftBtn,
    handleCardRightBtn: handleCardRightBtn,
    handleQuickAction: handleQuickAction,
    upgradeShelf: upgradeShelf,
    triggerRadioInsider: triggerRadioInsider,
    triggerSupplyTruck: triggerSupplyTruck,
    triggerRushHour: triggerRushHour,
    triggerFestivalDouble: triggerFestivalDouble,
    openPendingEvent: openPendingEvent,
    resolveEvent: resolveEvent,
    openLedger: openLedger,
    closeLedger: closeLedger,
    decideCreditOffer: decideCreditOffer,
    openCodex: openCodex,
    setCodexTab: setCodexTab,
    closeCodex: closeCodex,
    requestNextDay: requestNextDay,
    dismissFestivalSettle: dismissFestivalSettle,
    dismissLowFunds: dismissLowFunds,
    dismissClinic: dismissClinic,
    toggleMute: toggleMute,
    togglePause: togglePause,
    openDaySelect: openDaySelect,
    closeDaySelect: closeDaySelect,
    selectDayNode: selectDayNode,
    goHome: goHome,
    resumeFromHome: resumeFromHome,
    restartGame: restartGame,
    openRewardPreview: openRewardPreview,
    confirmRewardPreview: confirmRewardPreview,
    cancelRewardPreview: cancelRewardPreview,
    handleShare: handleShare,
    handleShortcut: handleShortcut,
    handleRecordPublish: handleRecordPublish,
    onAppHide: onAppHide
  };
})();
