(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _state = null;
  var _profile = null;
  var _particles = [];
  var _floats = [];
  var _toasts = [];
  var _paused = false;

  function nowMs() {
    return (AIGCUtils._now && AIGCUtils._now()) || Date.now();
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function randRange(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function getGoodById(id) {
    var goods = AIGCUtils.Config.GOODS;
    for (var i = 0; i < goods.length; i += 1) {
      if (goods[i].id === id) return goods[i];
    }
    return goods[0];
  }

  function getSpotById(id) {
    var spots = AIGCUtils.Config.SPOTS;
    for (var i = 0; i < spots.length; i += 1) {
      if (spots[i].id === id) return spots[i];
    }
    return spots[0];
  }

  function getTierForTurnover(turnover) {
    var tiers = AIGCUtils.Config.TIERS;
    var best = tiers[0];
    for (var i = 0; i < tiers.length; i += 1) {
      if (turnover >= tiers[i].unlockTurnover) best = tiers[i];
    }
    return best;
  }

  function getNextTier(level) {
    var tiers = AIGCUtils.Config.TIERS;
    for (var i = 0; i < tiers.length; i += 1) {
      if (tiers[i].level === level + 1) return tiers[i];
    }
    return null;
  }

  function getMaxCapacity(st) {
    var tier = getTierForTurnover(st ? st.totalTurnover : 0);
    return tier.capacity + ((st && st.extraCapacity) || 0);
  }

  function getInventoryCount(inv) {
    var total = 0;
    var keys = Object.keys(inv || {});
    for (var i = 0; i < keys.length; i += 1) {
      total += inv[keys[i]] || 0;
    }
    return total;
  }

  function getAverageFreshness(st) {
    if (!st) return 100;
    var goods = AIGCUtils.Config.GOODS;
    var totalQty = 0;
    var weighted = 0;
    for (var i = 0; i < goods.length; i += 1) {
      var id = goods[i].id;
      var q = st.inventory[id] || 0;
      if (q > 0) {
        totalQty += q;
        weighted += q * (typeof st.freshness[id] === 'number' ? st.freshness[id] : 100);
      }
    }
    if (totalQty === 0) return 100;
    return Math.round(weighted / totalQty);
  }

  function computeInventoryValue(inv, prices) {
    var total = 0;
    var goods = AIGCUtils.Config.GOODS;
    for (var i = 0; i < goods.length; i += 1) {
      var id = goods[i].id;
      total += (inv[id] || 0) * (prices[id] || goods[i].basePrice);
    }
    return Math.round(total);
  }

  function getBuyPrice(goodId) {
    if (!_state) return 50;
    var base = _state.prices[goodId] || getGoodById(goodId).basePrice;
    if (_state.storyFlags && _state.storyFlags.discountActive) {
      base = Math.max(10, Math.round(base * 0.88));
    }
    return base;
  }

  function isSpotUnlocked(spot, st) {
    if (!spot || !st) return true;
    var tier = getTierForTurnover(st.totalTurnover);
    if (spot.unlockTier <= 1 && spot.unlockRep <= 0) return true;
    return tier.level >= spot.unlockTier || st.reputation >= spot.unlockRep;
  }

  function getColdDecayMult(st) {
    var lv = (st && st.upgrades && st.upgrades.coldchain) || 0;
    if (lv >= 3) return 0.08;
    if (lv === 2) return 0.30;
    if (lv === 1) return 0.60;
    return 1.0;
  }

  function getHelperStaminaSave(st) {
    var lv = (st && st.upgrades && st.upgrades.helper) || 0;
    if (lv >= 3) return 12;
    if (lv === 2) return 8;
    if (lv === 1) return 4;
    return 0;
  }

  function getHelperTrafficBonus(st) {
    var lv = (st && st.upgrades && st.upgrades.helper) || 0;
    if (lv >= 3) return 0.35;
    if (lv === 2) return 0.22;
    if (lv === 1) return 0.10;
    return 0;
  }

  function getGiftboxBonus(st) {
    var lv = (st && st.upgrades && st.upgrades.giftbox) || 0;
    var route = (st && st.storyFlags && st.storyFlags.giftboxRouteBonus) ? 0.15 : 0;
    if (lv >= 3) return 0.52 + route;
    if (lv === 2) return 0.32 + route;
    if (lv === 1) return 0.16 + route;
    return route;
  }

  function pickRumorForDay(day, prevTargetId) {
    var rumors = AIGCUtils.Config.RUMORS;
    if (day === 1) return rumors[0]; // 首日预报腊肉暴涨
    var candidates = [];
    for (var i = 0; i < rumors.length; i += 1) {
      if (rumors[i].targetId !== prevTargetId) candidates.push(rumors[i]);
    }
    return candidates[(day * 3 + Math.floor(Math.random() * candidates.length)) % candidates.length];
  }

  function pickSecondarySurgeId(day, primaryId) {
    var goods = AIGCUtils.Config.GOODS;
    var list = [];
    for (var i = 0; i < goods.length; i += 1) {
      if (goods[i].id !== primaryId) list.push(goods[i].id);
    }
    return list[(day * 5 + 2) % list.length];
  }

  function generatePrices(day, surgeIds, prevPrices) {
    var goods = AIGCUtils.Config.GOODS;
    var meta = AIGCUtils.Config.getDayMeta(day);
    var prices = {};
    var trends = {};
    var lowPickIdx1 = day === 1 ? 1 : (day * 2 + 1) % goods.length;
    var lowPickIdx2 = (day * 3 + 4) % goods.length;

    for (var i = 0; i < goods.length; i += 1) {
      var g = goods[i];
      var p;
      var trend = 'flat';
      var isSurge = surgeIds && surgeIds.indexOf(g.id) >= 0;

      if (isSurge) {
        p = Math.round(g.basePrice * randRange(2.75, 3.05));
        trend = 'surge';
      } else if ((i === lowPickIdx1 || i === lowPickIdx2) && !isSurge) {
        p = Math.round(g.basePrice * randRange(0.55, 0.70));
        trend = 'dip';
      } else {
        var factor = randRange(0.78, 1.24) * (meta.priceBoost || 1.0);
        // 逢小年和除夕前夜，灯笼、腊肉、花菇、高粱酒格外紧俏
        if (day >= 19 && (g.id === 'lantern' || g.id === 'bacon' || g.id === 'mushroom' || g.id === 'wine')) {
          factor *= 1.18;
        }
        p = Math.round(g.basePrice * factor);
        if (prevPrices && prevPrices[g.id]) {
          if (p > prevPrices[g.id] * 1.12) trend = 'up';
          else if (p < prevPrices[g.id] * 0.88) trend = 'down';
        } else if (p < g.basePrice * 0.82) {
          trend = 'dip';
        }
      }
      prices[g.id] = clamp(p, g.minPrice, g.maxPrice);
      trends[g.id] = trend;
    }
    return { prices: prices, trends: trends };
  }

  function pushToast(text) {
    _toasts.push({ text: String(text || ''), born: nowMs(), dur: 2400 });
    if (_toasts.length > 3) _toasts.shift();
  }

  function spawnFloat(text, x, y, color, size) {
    _floats.push({
      text: text,
      x: x,
      y: y,
      vy: -56,
      color: color || '#FFE38A',
      size: size || 22,
      born: nowMs(),
      dur: 1020
    });
  }

  function spawnCoinBurst(fromX, fromY, count, toCashbox) {
    var layout = AIGCUtils.Render && AIGCUtils.Render.getLastLayout ? AIGCUtils.Render.getLastLayout() : null;
    var tx = layout ? layout.cashBoxCenter.x : 110;
    var ty = layout ? layout.cashBoxCenter.y : 155;
    var n = Math.min(count || 10, 26);
    for (var i = 0; i < n; i += 1) {
      var angle = randRange(0, Math.PI * 2);
      var spd = randRange(50, 180);
      _particles.push({
        kind: toCashbox ? 'coin' : (i % 2 === 0 ? 'confetti' : 'coin'),
        x: fromX + randRange(-14, 14),
        y: fromY + randRange(-10, 10),
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 92,
        tx: tx,
        ty: ty,
        homing: Boolean(toCashbox),
        size: randRange(5.5, 9.5),
        color: i % 3 === 0 ? '#FFE38A' : (i % 3 === 1 ? '#F4B942' : '#FF5A4E'),
        born: nowMs(),
        dur: toCashbox ? randRange(540, 800) : randRange(720, 1120)
      });
    }
  }

  function triggerHitStop(ms) {
    if (!_state) return;
    _state.hitStopUntil = Math.max(_state.hitStopUntil || 0, nowMs() + (ms || 40));
  }

  function unlockAchievement(achId) {
    if (!_profile) return;
    if (_profile.unlockedAchievements[achId]) return;
    _profile.unlockedAchievements[achId] = true;
    var list = (AIGCUtils.EndingsData && AIGCUtils.EndingsData.ACHIEVEMENTS) || [];
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === achId) {
        pushToast('成就解锁：' + list[i].name);
        break;
      }
    }
    AIGCUtils.Storage.saveProfile(_profile);
  }

  function recordGoodCodex(goodId, price) {
    if (!_profile) return;
    var entry = _profile.goodsCodex[goodId] || { traded: 0, maxPrice: 0 };
    entry.traded += 1;
    if (price > entry.maxPrice) entry.maxPrice = Math.round(price);
    _profile.goodsCodex[goodId] = entry;
    var keys = Object.keys(_profile.goodsCodex);
    if (keys.length >= 8) unlockAchievement('ach_all_goods');
  }

  function checkAndCelebrateTierUp() {
    if (!_state) return;
    var newTier = getTierForTurnover(_state.totalTurnover);
    if (newTier.level > _state.tier) {
      _state.tier = newTier.level;
      _state.tierUpBanner = {
        level: newTier.level,
        name: newTier.name,
        capacity: getMaxCapacity(_state),
        bonusPct: Math.round(newTier.priceBonus * 100),
        born: nowMs()
      };
      if (!_state.shortcutPromptShown && newTier.level >= 2) {
        _state.shortcutPromptShown = true;
      }
      if (newTier.level >= 5) unlockAchievement('ach_tier5');
      if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
      AIGCUtils.Platform.vibrate('long');
      triggerHitStop(45);
      spawnCoinBurst(200, 240, 24, false);
      pushToast('铺面跃升 T' + newTier.level + '【' + newTier.name + '】！货箱 ' + getMaxCapacity(_state));
    }
  }

  function saveSnapshot() {
    if (!_state || !_profile) return;
    if (_state.totalTurnover > _profile.bestTurnover) _profile.bestTurnover = Math.round(_state.totalTurnover);
    if (_state.tier > _profile.bestTier) _profile.bestTier = _state.tier;
    AIGCUtils.Storage.saveProfile(_profile);

    if (_state.phase === 'ending') {
      AIGCUtils.Storage.clearRun();
      return;
    }

    AIGCUtils.Storage.saveRun({
      version: 2,
      day: _state.day,
      silver: Math.round(_state.silver),
      totalTurnover: Math.round(_state.totalTurnover),
      reputation: Math.round(_state.reputation),
      stamina: Math.round(_state.stamina),
      conscience: Math.round(_state.conscience),
      tier: _state.tier,
      extraCapacity: _state.extraCapacity,
      extraPriceBonus: _state.extraPriceBonus,
      inventory: _state.inventory,
      freshness: _state.freshness,
      upgrades: _state.upgrades,
      storyFlags: _state.storyFlags,
      pendingCredits: _state.pendingCredits,
      usedEvents: _state.usedEvents,
      prices: _state.prices,
      trends: _state.trends,
      rumor: _state.rumor,
      tomorrowSurgeIds: _state.tomorrowSurgeIds,
      insiderRevealed: _state.insiderRevealed,
      selectedSpotId: _state.selectedSpotId,
      influencerBoosted: _state.influencerBoosted,
      nextTrafficBonus: _state.nextTrafficBonus,
      firstSaleDone: _state.firstSaleDone,
      hospitalVisits: _state.hospitalVisits,
      shortcutPromptShown: _state.shortcutPromptShown
    });
  }

  function createFreshState() {
    var rules = AIGCUtils.Config.RULES;
    var rumor = pickRumorForDay(1, null);
    var secSurge = pickSecondarySurgeId(1, rumor.targetId);
    var pricePack = generatePrices(1, [], null);
    var inv = {};
    var fresh = {};
    var goods = AIGCUtils.Config.GOODS;
    for (var i = 0; i < goods.length; i += 1) {
      inv[goods[i].id] = 0;
      fresh[goods[i].id] = 100;
    }
    // 开局直接赠 4 件热销起家货，确保进屏 15 秒内即刻卖货收银爆金字！
    inv.bacon = 2;
    inv.chicken = 2;

    return {
      day: 1,
      phase: 'market', // market | spot | selling | event | story | exam | day_summary | ending
      overlay: null,   // null | upgrades | codex
      codexTab: 'goods', // goods | achievements | endings
      silver: rules.startSilver,
      totalTurnover: 0,
      reputation: rules.startReputation,
      stamina: rules.startStamina,
      conscience: rules.startConscience,
      tier: 1,
      extraCapacity: 0,
      extraPriceBonus: 0,
      inventory: inv,
      freshness: fresh,
      upgrades: { helper: 0, coldchain: 0, giftbox: 0, creditbook: 0 },
      storyFlags: {},
      pendingCredits: [],
      usedEvents: [],
      prices: pricePack.prices,
      trends: pricePack.trends,
      rumor: rumor,
      tomorrowSurgeIds: [rumor.targetId, secSurge],
      insiderRevealed: false,
      banquetUsedToday: false,
      selectedSpotId: 'tree',
      influencerBoosted: false,
      nextTrafficBonus: 0,
      dayBlitzBonus: 0,
      firstSaleDone: false,
      hospitalVisits: 0,
      bankruptEnded: false,
      combo: 0,
      comboTime: 0,
      sessionStartMs: nowMs(),
      hitStopUntil: 0,
      shakeUntil: 0,
      pressKey: '',
      pressTime: 0,
      tierUpBanner: null,
      shortcutPromptShown: false,
      sellingSim: null,
      activeNode: null, // event / story / exam payload
      daySummary: null,
      endingInfo: null
    };
  }

  function restoreStateFromRun(saved) {
    var st = createFreshState();
    st.day = clamp(saved.day || 1, 1, 25);
    st.silver = Math.max(0, Number(saved.silver) || 0);
    st.totalTurnover = Math.max(0, Number(saved.totalTurnover) || 0);
    st.reputation = clamp(Number(saved.reputation) || 50, 0, 100);
    st.stamina = clamp(Number(saved.stamina) || 80, 0, 100);
    st.conscience = clamp(Number(saved.conscience) || 60, 0, 100);
    st.tier = getTierForTurnover(st.totalTurnover).level;
    st.extraCapacity = Number(saved.extraCapacity) || 0;
    st.extraPriceBonus = Number(saved.extraPriceBonus) || 0;
    if (saved.inventory && typeof saved.inventory === 'object') {
      var goods = AIGCUtils.Config.GOODS;
      for (var i = 0; i < goods.length; i += 1) {
        st.inventory[goods[i].id] = Math.max(0, Number(saved.inventory[goods[i].id]) || 0);
      }
    }
    if (saved.freshness && typeof saved.freshness === 'object') {
      var goods2 = AIGCUtils.Config.GOODS;
      for (var j = 0; j < goods2.length; j += 1) {
        var fval = Number(saved.freshness[goods2[j].id]);
        st.freshness[goods2[j].id] = isNaN(fval) ? 100 : clamp(fval, 15, 100);
      }
    }
    if (saved.upgrades && typeof saved.upgrades === 'object') {
      st.upgrades = {
        helper: Number(saved.upgrades.helper) || 0,
        coldchain: Number(saved.upgrades.coldchain) || 0,
        giftbox: Number(saved.upgrades.giftbox) || 0,
        creditbook: Number(saved.upgrades.creditbook) || 0
      };
    }
    st.storyFlags = (saved.storyFlags && typeof saved.storyFlags === 'object') ? saved.storyFlags : {};
    st.pendingCredits = Array.isArray(saved.pendingCredits) ? saved.pendingCredits : [];
    st.usedEvents = Array.isArray(saved.usedEvents) ? saved.usedEvents : [];
    if (saved.prices && typeof saved.prices === 'object') st.prices = saved.prices;
    if (saved.trends && typeof saved.trends === 'object') st.trends = saved.trends;
    if (saved.rumor && saved.rumor.text) st.rumor = saved.rumor;
    if (Array.isArray(saved.tomorrowSurgeIds) && saved.tomorrowSurgeIds.length > 0) {
      st.tomorrowSurgeIds = saved.tomorrowSurgeIds;
    }
    st.insiderRevealed = Boolean(saved.insiderRevealed);
    st.selectedSpotId = saved.selectedSpotId || 'tree';
    st.influencerBoosted = Boolean(saved.influencerBoosted);
    st.nextTrafficBonus = Number(saved.nextTrafficBonus) || 0;
    st.firstSaleDone = Boolean(saved.firstSaleDone);
    st.hospitalVisits = Number(saved.hospitalVisits) || 0;
    st.shortcutPromptShown = Boolean(saved.shortcutPromptShown);
    return st;
  }

  function init() {
    _profile = AIGCUtils.Storage.loadProfile();
    if (AIGCUtils.Audio) AIGCUtils.Audio.setMuted(_profile.muted);
    if (AIGCUtils.ArtLoader) AIGCUtils.ArtLoader.init();

    AIGCUtils.Platform.initSocial();
    AIGCUtils.Platform.initLifecycle(
      function () { _paused = true; saveSnapshot(); },
      function () { _paused = false; }
    );

    var saved = AIGCUtils.Storage.loadRun();
    if (saved) {
      _state = restoreStateFromRun(saved);
      pushToast('已续接第 ' + _state.day + ' 天大集进度');
    } else {
      _state = createFreshState();
    }

    // 桌面快捷方式回访每日启动礼
    var today = AIGCUtils.Storage.todayStamp();
    if (AIGCUtils.Platform.isFromShortcut() && _profile.shortcutGiftDate !== today) {
      _profile.shortcutGiftDate = today;
      var gift = AIGCUtils.Config.RULES.shortcutDailyGift;
      _state.silver += gift;
      pushToast('桌面回访礼：+' + gift + ' 启动银元！');
      AIGCUtils.Storage.saveProfile(_profile);
    }

    saveSnapshot();
  }

  function startNewRun(forceFresh) {
    if (forceFresh) AIGCUtils.Storage.clearRun();
    _state = createFreshState();
    _particles = [];
    _floats = [];
    _profile.runCount = (_profile.runCount || 0) + 1;
    AIGCUtils.Storage.saveProfile(_profile);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
    pushToast('腊月初五新集开锣！先接熟客首单或低买囤货！');
    saveSnapshot();
  }

  function toggleMute() {
    if (!_profile) return;
    _profile.muted = !_profile.muted;
    if (AIGCUtils.Audio) {
      AIGCUtils.Audio.setMuted(_profile.muted);
      if (!_profile.muted) AIGCUtils.Audio.playClick();
    }
    AIGCUtils.Storage.saveProfile(_profile);
    pushToast(_profile.muted ? '已静音' : '音效已开启');
  }

  function setPressed(key) {
    if (!_state) return;
    _state.pressKey = key;
    _state.pressTime = nowMs();
  }

  function openOverlay(name) {
    if (!_state) return;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
    _state.overlay = name;
  }

  function closeOverlay() {
    if (!_state) return;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
    _state.overlay = null;
  }

  function setCodexTab(tab) {
    if (!_state) return;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
    _state.codexTab = tab;
  }

  // 开局 15 秒瞬爽首单（直接把开局礼送的 1 条腊肉以熟客高价秒卖！）
  function triggerQuickFirstSale(x, y) {
    if (!_state || _state.phase !== 'market' || _state.firstSaleDone) return false;
    var soldId = (_state.inventory.bacon > 0) ? 'bacon' : ((_state.inventory.chicken > 0) ? 'chicken' : null);
    if (soldId) {
      _state.inventory[soldId] -= 1;
    }
    _state.firstSaleDone = true;
    var earn = 220;
    _state.silver += earn;
    _state.totalTurnover += earn;
    _state.reputation = clamp(_state.reputation + 3, 0, 100);
    _state.combo = (_state.combo || 0) + 1;
    _state.comboTime = nowMs();
    recordGoodCodex(soldId || 'bacon', earn);
    unlockAchievement('ach_first_sale');

    if (AIGCUtils.Audio) AIGCUtils.Audio.playCashCascade();
    AIGCUtils.Platform.vibrate('medium');
    triggerHitStop(40);
    _state.shakeUntil = nowMs() + 140;
    spawnFloat('头炮开张 +' + earn + ' 银元！', x || 195, y || 245, '#FFE38A', 26);
    spawnCoinBurst(x || 195, y || 245, 18, true);
    checkAndCelebrateTierUp();
    saveSnapshot();
    return true;
  }

  function buyGood(goodId, mode, fx, fy) {
    if (!_state || _state.phase !== 'market' || _state.overlay) return false;
    var g = getGoodById(goodId);
    var price = getBuyPrice(goodId);
    var cap = getMaxCapacity(_state);
    var curCount = getInventoryCount(_state.inventory);
    var freeCap = Math.max(0, cap - curCount);

    if (freeCap <= 0) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
      pushToast('货箱已装满（' + cap + '件），先去摆摊或卖货！');
      return false;
    }
    var maxAfford = Math.floor(_state.silver / price);
    if (maxAfford <= 0) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
      pushToast('银元不足，可点首单开张或卖出部分存货');
      return false;
    }

    var qty = mode === 'max' ? Math.min(freeCap, maxAfford) : Math.min(1, freeCap, maxAfford);
    if (qty <= 0) return false;

    var prevQty = _state.inventory[goodId] || 0;
    var prevFresh = typeof _state.freshness[goodId] === 'number' ? _state.freshness[goodId] : 100;
    var newFresh = Math.round((prevQty * prevFresh + qty * 100) / (prevQty + qty));

    _state.silver -= qty * price;
    _state.inventory[goodId] = prevQty + qty;
    _state.freshness[goodId] = clamp(newFresh, 20, 100);
    _state.combo = (nowMs() - _state.comboTime < 2200) ? (_state.combo + 1) : 1;
    _state.comboTime = nowMs();
    recordGoodCodex(goodId, price);

    if (AIGCUtils.Audio) AIGCUtils.Audio.playBuy();
    AIGCUtils.Platform.vibrate('light');
    var label = '囤入 +' + qty + g.unit + (_state.combo >= 3 ? ' x' + _state.combo : '');
    spawnFloat(label, fx || 195, fy || 420, '#FFE38A', 18);
    spawnCoinBurst(fx || 195, fy || 420, Math.min(14, 4 + qty * 2), false);
    saveSnapshot();
    return true;
  }

  function sellGood(goodId, fx, fy) {
    if (!_state || _state.phase !== 'market' || _state.overlay) return false;
    var qty = _state.inventory[goodId] || 0;
    if (qty <= 0) {
      pushToast('货箱里暂无此年货');
      return false;
    }
    var g = getGoodById(goodId);
    var price = _state.prices[goodId] || g.basePrice;
    var fresh = typeof _state.freshness[goodId] === 'number' ? _state.freshness[goodId] : 100;
    var freshMult = fresh >= 85 ? 1.05 : (fresh >= 55 ? 0.96 : 0.72);
    var revenue = Math.round(qty * price * freshMult);

    _state.inventory[goodId] = 0;
    _state.freshness[goodId] = 100;
    _state.silver += revenue;
    _state.totalTurnover += revenue;
    _state.firstSaleDone = true;
    _state.combo = (nowMs() - _state.comboTime < 2200) ? (_state.combo + 1) : 1;
    _state.comboTime = nowMs();
    recordGoodCodex(goodId, price);
    unlockAchievement('ach_first_sale');

    if (AIGCUtils.Audio) AIGCUtils.Audio.playCoin(_state.combo);
    AIGCUtils.Platform.vibrate('light');
    triggerHitStop(36);
    spawnFloat('+' + revenue + ' 银元' + (_state.combo >= 2 ? ' 连击x' + _state.combo : ''), fx || 195, fy || 420, '#FFE38A', 22);
    spawnCoinBurst(fx || 195, fy || 420, Math.min(20, 8 + qty * 2), true);
    checkAndCelebrateTierUp();
    saveSnapshot();
    return true;
  }

  // 升级帮工 / 冷链 / 礼盒 / 信用赊账本
  function buyUpgrade(upgradeId) {
    if (!_state) return false;
    var list = AIGCUtils.Config.UPGRADES;
    var target = null;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === upgradeId) { target = list[i]; break; }
    }
    if (!target) return false;
    var curLv = _state.upgrades[upgradeId] || 0;
    if (curLv >= target.levels.length) {
      pushToast(target.name + '已升至满级！');
      return false;
    }
    var nextCfg = target.levels[curLv];
    if (_state.silver < nextCfg.cost) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
      pushToast('银元不足，还差 ' + (nextCfg.cost - _state.silver) + ' 银元');
      return false;
    }
    _state.silver -= nextCfg.cost;
    _state.upgrades[upgradeId] = curLv + 1;
    if (upgradeId === 'coldchain' && curLv + 1 >= 3) unlockAchievement('ach_cold_master');
    if (upgradeId === 'giftbox' && curLv + 1 >= 3) unlockAchievement('ach_gift_master');

    if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
    AIGCUtils.Platform.vibrate('medium');
    spawnCoinBurst(195, 360, 16, false);
    pushToast('升级成功：' + nextCfg.title + '！');
    saveSnapshot();
    return true;
  }

  // 喝热羊汤恢复精力
  function restWithLambSoup() {
    if (!_state) return false;
    var rules = AIGCUtils.Config.RULES;
    if (_state.stamina >= 96) {
      pushToast('精力已经很充沛啦，无需调理');
      return false;
    }
    if (_state.silver < rules.soupRestCost) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
      pushToast('银元不足 ' + rules.soupRestCost + '，先卖两件年货再补精力');
      return false;
    }
    _state.silver -= rules.soupRestCost;
    _state.stamina = clamp(_state.stamina + rules.soupStaminaGain, 0, 100);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playBuy();
    spawnFloat('热羊汤 精力+' + rules.soupStaminaGain, 195, 320, '#43B577', 22);
    pushToast('一碗奶白热羊汤下肚，精力恢复 +' + rules.soupStaminaGain + '！');
    saveSnapshot();
    return true;
  }

  // ── 激励点位 1：村口包打听（提前偷看明日哪两样年货暴涨 300%） ─────────
  function triggerInsiderTip() {
    if (!_state || _state.phase !== 'market') return;
    if (_state.insiderRevealed) {
      pushToast('明日双暴涨内幕已标记在卡片上！');
      return;
    }
    AIGCUtils.Platform.showRewarded('insider_tip', function () {
      _state.insiderRevealed = true;
      var names = [];
      for (var i = 0; i < _state.tomorrowSurgeIds.length; i += 1) {
        names.push(getGoodById(_state.tomorrowSurgeIds[i]).name);
      }
      if (AIGCUtils.Audio) AIGCUtils.Audio.playCashCascade();
      AIGCUtils.Platform.vibrate('medium');
      pushToast('包打听密报：明日【' + names.join('、') + '】暴涨300%！');
      saveSnapshot();
    }, function () {
      pushToast('已取消，未获取明日内幕');
    });
  }

  // ── 激励点位 2：喜宴总管连夜包场（1.85x 高价一键清仓救市） ────────────
  function triggerBanquetClear() {
    if (!_state || _state.phase !== 'market') return;
    var count = getInventoryCount(_state.inventory);
    if (count <= 0) {
      pushToast('货箱空空，先低价囤些年货再来包场！');
      return;
    }
    if (_state.banquetUsedToday) {
      pushToast('今日喜宴包场已接过，明日可再用');
      return;
    }
    AIGCUtils.Platform.showRewarded('banquet_clear', function () {
      var baseVal = computeInventoryValue(_state.inventory, _state.prices);
      var gain = Math.round(baseVal * AIGCUtils.Config.RULES.banquetClearMult);
      var goods = AIGCUtils.Config.GOODS;
      for (var i = 0; i < goods.length; i += 1) {
        _state.inventory[goods[i].id] = 0;
        _state.freshness[goods[i].id] = 100;
      }
      _state.banquetUsedToday = true;
      _state.silver += gain;
      _state.totalTurnover += gain;
      _state.firstSaleDone = true;
      unlockAchievement('ach_first_sale');
      if (AIGCUtils.Audio) AIGCUtils.Audio.playCashCascade();
      AIGCUtils.Platform.vibrate('long');
      triggerHitStop(45);
      spawnFloat('喜宴包场 +' + gain + ' 银元！', 195, 320, '#FFE38A', 26);
      spawnCoinBurst(195, 320, 22, true);
      pushToast('喜宴总管高价清仓，回笼 ' + gain + ' 银元！');
      checkAndCelebrateTierUp();
      saveSnapshot();
    }, function () {
      pushToast('已取消，存货原封保留');
    });
  }

  function goToSpotPhase() {
    if (!_state || _state.phase !== 'market') return;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
    _state.overlay = null;
    if (getInventoryCount(_state.inventory) <= 0) {
      pushToast('提示：货箱暂无存货，也可以直接空车跑集遇商机');
    }
    _state.phase = 'spot';
  }

  function backToMarketPhase() {
    if (!_state || _state.phase !== 'spot') return;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
    _state.phase = 'market';
  }

  function selectSpot(spotId) {
    if (!_state || _state.phase !== 'spot') return;
    var spot = getSpotById(spotId);
    if (!isSpotUnlocked(spot, _state)) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
      pushToast('需升至 T' + spot.unlockTier + ' 或口碑达 ' + spot.unlockRep + ' 才可进驻！');
      return;
    }
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
    _state.selectedSpotId = spotId;
  }

  // ── 激励点位 3：返乡网红直播带集（当日客流 x3 且免摊位费） ─────────────
  function triggerInfluencerBoost() {
    if (!_state || _state.phase !== 'spot') return;
    if (_state.influencerBoosted) {
      pushToast('返乡网红已在摊前架好机位啦！');
      return;
    }
    AIGCUtils.Platform.showRewarded('influencer_boost', function () {
      _state.influencerBoosted = true;
      if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
      AIGCUtils.Platform.vibrate('medium');
      spawnFloat('直播带集：客流x3 免摊费！', 195, 340, '#FFE38A', 22);
      pushToast('小美开播带集！今日全摊客流×3、售价+35%且免摊位费！');
      saveSnapshot();
    }, function () {
      pushToast('已取消直播带集');
    });
  }

  // ── 鸣锣开摊：执行叫卖仿真 ─────────────────────────────────────────────
  function startSellingRush() {
    if (!_state || _state.phase !== 'spot') return;
    var spot = getSpotById(_state.selectedSpotId);
    if (!isSpotUnlocked(spot, _state)) {
      spot = getSpotById('tree');
      _state.selectedSpotId = 'tree';
    }

    var fee = _state.influencerBoosted ? 0 : spot.fee;
    var creditAllowed = (_state.upgrades.creditbook || 0) >= 2;
    if (fee > 0 && _state.silver < fee && !creditAllowed) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
      pushToast('银元不足付摊位费（' + fee + '），请改选村口大槐树或用网红免摊费');
      return;
    }

    _state.silver = Math.max(0, _state.silver - fee);
    var stamCost = Math.max(5, spot.staminaCost - getHelperStaminaSave(_state));
    _state.stamina = clamp(_state.stamina - stamCost, 0, 100);
    _state.reputation = clamp(_state.reputation + spot.repGain + ((_state.upgrades.helper >= 3) ? 1 : 0), 0, 100);

    if (spot.id === 'highway') unlockAchievement('ach_highway_unlock');

    var meta = AIGCUtils.Config.getDayMeta(_state.day);
    var tier = getTierForTurnover(_state.totalTurnover);
    var repTraffic = 0.78 + (_state.reputation / 100) * 0.56;
    var totalTraffic = spot.traffic * meta.trafficMult * repTraffic *
      (1 + getHelperTrafficBonus(_state) + (_state.nextTrafficBonus || 0)) *
      (_state.influencerBoosted ? AIGCUtils.Config.RULES.influencerTrafficMult : 1.0);
    _state.nextTrafficBonus = 0;

    var baseSellRate = clamp(spot.sellRate * Math.min(1.45, totalTraffic * 0.72), 0.52, 1.0);
    var goods = AIGCUtils.Config.GOODS;
    var salesLog = [];
    var totalSoldQty = 0;
    var totalRevenue = 0;

    for (var i = 0; i < goods.length; i += 1) {
      var g = goods[i];
      var owned = _state.inventory[g.id] || 0;
      if (owned <= 0) continue;

      var isFav = spot.favors.indexOf(g.id) >= 0;
      var rate = isFav ? Math.min(1.0, baseSellRate + 0.14) : baseSellRate;
      var soldQty = Math.max(1, Math.round(owned * rate));
      soldQty = Math.min(owned, soldQty);

      var fresh = typeof _state.freshness[g.id] === 'number' ? _state.freshness[g.id] : 100;
      var freshMult = fresh >= 85 ? 1.08 : (fresh >= 60 ? 1.0 : (fresh >= 35 ? 0.82 : 0.58));
      var coldQuality = (_state.upgrades.coldchain >= 3 && g.decayPerDay > 0) ? 0.10 : 0;
      var giftBonus = g.isGiftEligible ? getGiftboxBonus(_state) : 0;
      var priceMult = (1 + tier.priceBonus + (_state.extraPriceBonus || 0) + (isFav ? spot.favorBonus : 0) + coldQuality + giftBonus + (_state.dayBlitzBonus || 0)) *
        (_state.influencerBoosted ? AIGCUtils.Config.RULES.influencerPriceMult : 1.0) *
        freshMult;

      var unitPrice = Math.round((_state.prices[g.id] || g.basePrice) * priceMult);
      var subRev = soldQty * unitPrice;

      _state.inventory[g.id] -= soldQty;
      if (_state.inventory[g.id] <= 0) _state.freshness[g.id] = 100;
      totalSoldQty += soldQty;
      totalRevenue += subRev;
      recordGoodCodex(g.id, unitPrice);

      salesLog.push({
        goodId: g.id,
        name: g.name,
        qty: soldQty,
        unit: g.unit,
        unitPrice: unitPrice,
        revenue: subRev,
        isFav: isFav
      });
    }

    // 即使空车也有熟客顺手帮衬/零散跑腿单，绝不死锁
    if (totalSoldQty === 0) {
      var errandGain = Math.round((130 + _state.reputation * 1.4) * (meta.isBigFair ? 1.3 : 1));
      totalRevenue = errandGain;
      salesLog.push({
        goodId: 'seeds',
        name: '顺手代称茶水单',
        qty: 1,
        unit: '单',
        unitPrice: errandGain,
        revenue: errandGain,
        isFav: false
      });
    } else {
      _state.firstSaleDone = true;
      unlockAchievement('ach_first_sale');
    }

    // 人情赊账本回头单加成
    if ((_state.upgrades.creditbook || 0) >= 1 && totalRevenue > 0) {
      var bonusRepeat = Math.round(totalRevenue * (_state.upgrades.creditbook >= 2 ? 0.18 : 0.12));
      totalRevenue += bonusRepeat;
      salesLog.push({
        goodId: 'bacon',
        name: '熟客账本回头单',
        qty: 1,
        unit: '批',
        unitPrice: bonusRepeat,
        revenue: bonusRepeat,
        isFav: true
      });
    }

    _state.dayBlitzBonus = 0;
    _state.phase = 'selling';
    _state.sellingSim = {
      spot: spot,
      fee: fee,
      stamCost: stamCost,
      salesLog: salesLog,
      totalSoldQty: totalSoldQty,
      baseRevenue: totalRevenue,
      hawkBonus: 0,
      hawkClicks: 0,
      startedAt: nowMs(),
      durationMs: 2400,
      shownCount: 0
    };

    if (AIGCUtils.Audio) AIGCUtils.Audio.playCashCascade();
    AIGCUtils.Platform.vibrate('medium');
    spawnCoinBurst(195, 250, 16, true);
  }

  // 叫卖期间点击舞台吆喝拉客（轻微交互增益）
  function tapHawkDuringSelling(x, y) {
    if (!_state || _state.phase !== 'selling' || !_state.sellingSim) return;
    var sim = _state.sellingSim;
    if (sim.hawkClicks >= 6) return;
    sim.hawkClicks += 1;
    var add = Math.max(18, Math.round(sim.baseRevenue * 0.025));
    sim.hawkBonus += add;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playCoin(sim.hawkClicks);
    AIGCUtils.Platform.vibrate('light');
    spawnFloat('吆喝加单 +' + add, x || 195, y || 240, '#FFE38A', 19);
    spawnCoinBurst(x || 195, y || 240, 6, true);
  }

  function skipSellingToEvent() {
    if (!_state || _state.phase !== 'selling' || !_state.sellingSim) return;
    finishSellingSim();
  }

  function finishSellingSim() {
    var sim = _state.sellingSim;
    if (!sim) return;
    var sellRev = sim.baseRevenue + (sim.hawkBonus || 0);
    _state.silver += sellRev;
    _state.totalTurnover += sellRev;

    var meta = AIGCUtils.Config.getDayMeta(_state.day);
    if (meta.isBigFair && sellRev >= 1500) unlockAchievement('ach_big_fair');
    checkAndCelebrateTierUp();

    _state.daySummary = {
      day: _state.day,
      lunar: meta.lunar,
      spotName: sim.spot.name,
      fee: sim.fee,
      sellRevenue: sellRev,
      eventSilverDelta: 0,
      eventTurnoverDelta: 0,
      eventNote: '',
      creditCollected: 0,
      spoilNote: '',
      hospitalTriggered: false,
      doubled: false,
      openedAt: nowMs(),
      isHighlight: sellRev >= AIGCUtils.Config.RULES.highlightThreshold || meta.isBigFair || meta.isBossDay
    };
    _state.sellingSim = null;

    // 严格按优先级触发今日剧情：1. 五日生死考 -> 2. 三大回旋镖暗线 -> 3. 34个行业事件池
    var bossExam = AIGCUtils.Config.BOSS_EXAMS[_state.day];
    if (bossExam) {
      _state.activeNode = bossExam;
      _state.phase = 'exam';
      saveSnapshot();
      return;
    }

    var storyNode = AIGCUtils.StoryData && AIGCUtils.StoryData.getStoryNodeForDay(_state.day, _state.storyFlags);
    if (storyNode) {
      _state.activeNode = storyNode;
      _state.phase = 'story';
      saveSnapshot();
      return;
    }

    var ev = pickIndustryEventForDay(_state.day);
    if (ev) {
      _state.activeNode = ev;
      _state.phase = 'event';
      saveSnapshot();
      return;
    }

    openDaySummary();
  }

  function pickIndustryEventForDay(day) {
    var all = AIGCUtils.Config.EVENTS || [];
    var pool = [];
    for (var i = 0; i < all.length; i += 1) {
      var ev = all[i];
      if (day >= (ev.minDay || 1) && day <= (ev.maxDay || 25) && _state.usedEvents.indexOf(ev.id) < 0) {
        pool.push(ev);
      }
    }
    if (pool.length === 0) {
      for (var j = 0; j < all.length; j += 1) {
        if (_state.usedEvents.indexOf(all[j].id) < 0) pool.push(all[j]);
      }
    }
    if (pool.length === 0) pool = all;
    if (pool.length === 0) return null;
    var chosen = pool[(day * 7 + Math.floor(Math.random() * pool.length)) % pool.length];
    _state.usedEvents.push(chosen.id);
    return chosen;
  }

  function addGoodsToCargo(goodId, qty) {
    var cap = getMaxCapacity(_state);
    var cur = getInventoryCount(_state.inventory);
    var room = Math.max(0, cap - cur);
    var actual = Math.min(room, qty);
    if (actual > 0) {
      _state.inventory[goodId] = (_state.inventory[goodId] || 0) + actual;
      _state.freshness[goodId] = 100;
      recordGoodCodex(goodId, _state.prices[goodId] || getGoodById(goodId).basePrice);
    }
    return actual;
  }

  function applyGenericEffects(eff) {
    if (!eff) return { silver: 0, turnover: 0 };
    var sDelta = 0;
    var tDelta = 0;

    if (eff.silver) {
      _state.silver = Math.max(0, _state.silver + eff.silver);
      sDelta += eff.silver;
    }
    if (eff.turnover) {
      _state.totalTurnover += eff.turnover;
      tDelta += eff.turnover;
    }
    if (eff.repScaledSilver) {
      var bonus = _state.reputation >= eff.repScaledSilver.highRep ? eff.repScaledSilver.bonus : 0;
      var amt = eff.repScaledSilver.base + bonus;
      _state.silver += amt;
      _state.totalTurnover += amt;
      sDelta += amt;
      tDelta += amt;
    }
    if (eff.rep) _state.reputation = clamp(_state.reputation + eff.rep, 0, 100);
    if (eff.stamina) _state.stamina = clamp(_state.stamina + eff.stamina, 0, 100);
    if (eff.conscience) _state.conscience = clamp(_state.conscience + eff.conscience, 0, 100);
    if (eff.nextTrafficBonus) _state.nextTrafficBonus = (_state.nextTrafficBonus || 0) + eff.nextTrafficBonus;
    if (eff.extraCapacity) _state.extraCapacity += eff.extraCapacity;
    if (eff.extraPriceBonus) _state.extraPriceBonus += eff.extraPriceBonus;

    if (eff.freshnessBoost) {
      var goods = AIGCUtils.Config.GOODS;
      for (var i = 0; i < goods.length; i += 1) {
        var gid = goods[i].id;
        if ((_state.inventory[gid] || 0) > 0) {
          _state.freshness[gid] = clamp((_state.freshness[gid] || 100) + eff.freshnessBoost, 20, 100);
        }
      }
    }

    if (eff.clearStale) {
      var goods2 = AIGCUtils.Config.GOODS;
      for (var j = 0; j < goods2.length; j += 1) {
        var gid2 = goods2[j].id;
        if ((_state.inventory[gid2] || 0) > 0 && (_state.freshness[gid2] || 100) < 70) {
          _state.freshness[gid2] = 92;
        }
      }
    }

    if (eff.addGood) {
      addGoodsToCargo(eff.addGood.id, eff.addGood.qty);
    }
    if (Array.isArray(eff.addGoodsBatch)) {
      for (var b = 0; b < eff.addGoodsBatch.length; b += 1) {
        addGoodsToCargo(eff.addGoodsBatch[b].id, eff.addGoodsBatch[b].qty);
      }
    }
    if (eff.creditNote) {
      _state.pendingCredits.push({
        dueDay: _state.day + eff.creditNote.days,
        amount: eff.creditNote.amount,
        label: eff.creditNote.label
      });
    }
    if (eff.acquireWarehouse) {
      var paid = Math.min(_state.silver, eff.acquireWarehouse);
      _state.silver -= paid;
      sDelta -= paid;
      _state.extraCapacity += 30;
      _state.extraPriceBonus += 0.15;
      unlockAchievement('ach_zhao_warehouse');
    }
    if (eff.payDebt) {
      var dPaid = Math.min(_state.silver, eff.payDebt);
      _state.silver -= dPaid;
      sDelta -= dPaid;
    }

    return { silver: sDelta, turnover: tDelta };
  }

  function resolveBossExamOption(opt) {
    var note = '';
    var sDelta = 0;
    var tDelta = 0;

    if (opt.kind === 'exam_d5_pay') {
      var rent = _state.reputation >= 58 ? 420 : 580;
      var paid = Math.min(_state.silver, rent);
      _state.silver -= paid;
      sDelta = -paid;
      _state.reputation = clamp(_state.reputation + 8, 0, 100);
      _state.stamina = clamp(_state.stamina - 4, 0, 100);
      note = '缴清 D5 摊位季租 ' + paid + ' 银元，黄金摊位稳如泰山！';
    } else if (opt.kind === 'exam_d5_defer') {
      if (_state.reputation >= 45) {
        var down = Math.min(_state.silver, 260);
        _state.silver -= down;
        sDelta = -down;
        _state.reputation = clamp(_state.reputation + 5, 0, 100);
        note = '靠乡亲担保分期付 ' + down + ' 银元过关，保住了周转本钱！';
      } else {
        var pen = Math.min(_state.silver, 460);
        _state.silver -= pen;
        sDelta = -pen;
        _state.reputation = clamp(_state.reputation - 4, 0, 100);
        note = '口碑未满45，最终多交了 ' + pen + ' 银元才保住摊位。';
      }
    } else if (opt.kind === 'exam_d5_edge') {
      _state.reputation = clamp(_state.reputation - 10, 0, 100);
      _state.stamina = clamp(_state.stamina - 12, 0, 100);
      note = '省下摊位费退守村口野摊，风大客少口碑微降。';
    } else if (opt.kind === 'exam_d10_guard') {
      if ((_state.upgrades.coldchain || 0) >= 1) {
        sDelta = 1150;
        tDelta = 1150;
        _state.silver += sDelta;
        _state.totalTurnover += tDelta;
        _state.reputation = clamp(_state.reputation + 10, 0, 100);
        note = '冷链保鲜槽发威！暴雪天独门保鲜热卖 +1150 银元！';
      } else {
        var coalCost = Math.min(_state.silver, 220);
        _state.silver = _state.silver - coalCost + 680;
        sDelta = 680 - coalCost;
        tDelta = 680;
        _state.totalTurnover += 680;
        _state.stamina = clamp(_state.stamina - 14, 0, 100);
        _state.reputation = clamp(_state.reputation + 8, 0, 100);
        note = '顶雪烧炭护货净进 ' + sDelta + ' 银元，险渡霸王寒流！';
      }
    } else if (opt.kind === 'exam_d10_soup') {
      var soupFee = Math.min(_state.silver, 180);
      _state.silver = _state.silver - soupFee + 760;
      sDelta = 760 - soupFee;
      tDelta = 760;
      _state.totalTurnover += 760;
      _state.reputation = clamp(_state.reputation + 14, 0, 100);
      _state.conscience = clamp(_state.conscience + 8, 0, 100);
      note = '免费姜汤暖了全集人心，顺势高价清仓进账 +760 银元！';
    } else if (opt.kind === 'exam_d10_hide') {
      _state.stamina = clamp(_state.stamina + 18, 0, 100);
      var goods = AIGCUtils.Config.GOODS;
      for (var i = 0; i < goods.length; i += 1) {
        if (goods[i].decayPerDay >= 15 && (_state.inventory[goods[i].id] || 0) > 0) {
          _state.freshness[goods[i].id] = Math.max(25, (_state.freshness[goods[i].id] || 100) - 35);
        }
      }
      note = '躲雪休养精力回升，但鲜货受冻掉了一截鲜度。';
    } else if (opt.kind === 'exam_d15_zhou') {
      if (_state.storyFlags.zhou_helped || _state.storyFlags.zhou_alliance) {
        addGoodsToCargo('bacon', 3);
        addGoodsToCargo('mushroom', 2);
        addGoodsToCargo('wine', 2);
        sDelta = 820;
        tDelta = 820;
        _state.silver += 820;
        _state.totalTurnover += 820;
        _state.reputation = clamp(_state.reputation + 15, 0, 100);
        note = '【回旋镖发威】老周冷链车再破封锁！直供 7 件硬货+营收 820！';
      } else {
        var extra = Math.min(_state.silver, 480);
        _state.silver -= extra;
        sDelta = -extra;
        addGoodsToCargo('bacon', 2);
        note = '当年未与老周结交，只能自掏 ' + extra + ' 银元高价补货。';
      }
    } else if (opt.kind === 'exam_d15_direct') {
      _state.stamina = clamp(_state.stamina - 22, 0, 100);
      _state.reputation = clamp(_state.reputation + 10, 0, 100);
      addGoodsToCargo('chicken', 3);
      addGoodsToCargo('bacon', 2);
      sDelta = 460;
      tDelta = 460;
      _state.silver += 460;
      _state.totalTurnover += 460;
      note = '连夜下乡直收农家土货绕开二道贩子，硬气破局！';
    } else if (opt.kind === 'exam_d15_pay') {
      var passFee = Math.min(_state.silver, 550);
      _state.silver -= passFee;
      sDelta = -passFee;
      _state.conscience = clamp(_state.conscience - 5, 0, 100);
      addGoodsToCargo('bacon', 3);
      note = '忍痛交了 ' + passFee + ' 银元买通货源，勉强稳住不断货。';
    } else if (opt.kind === 'exam_d20_all') {
      _state.stamina = clamp(_state.stamina - 24, 0, 100);
      if (_state.stamina > 8 || _state.reputation >= 55 || _state.tier >= 3) {
        sDelta = 4200;
        tDelta = 4200;
        _state.silver += 4200;
        _state.totalTurnover += 4200;
        _state.reputation = clamp(_state.reputation + 14, 0, 100);
        unlockAchievement('ach_exam_d20');
        note = '百桌喜宴全单完美交付！豪赚 +4200 银元名震十里八乡！';
      } else {
        sDelta = 1500;
        tDelta = 1500;
        _state.silver += 1500;
        _state.totalTurnover += 1500;
        _state.reputation = clamp(_state.reputation - 8, 0, 100);
        note = '勉强交货略显仓促，仍进账 +1500 银元，口碑微损。';
      }
    } else if (opt.kind === 'exam_d20_half') {
      _state.stamina = clamp(_state.stamina - 12, 0, 100);
      sDelta = 1850;
      tDelta = 1850;
      _state.silver += 1850;
      _state.totalTurnover += 1850;
      _state.reputation = clamp(_state.reputation + 12, 0, 100);
      unlockAchievement('ach_exam_d20');
      note = '半单精做零差评，稳赚 +1850 银元口碑节节高！';
    } else if (opt.kind === 'exam_d20_share') {
      sDelta = 920;
      tDelta = 920;
      _state.silver += 920;
      _state.totalTurnover += 920;
      _state.reputation = clamp(_state.reputation + 16, 0, 100);
      _state.conscience = clamp(_state.conscience + 12, 0, 100);
      unlockAchievement('ach_exam_d20');
      note = '带着村口乡亲一起挣银元，分得 +920 银元口碑炸裂！';
    } else if (opt.kind === 'exam_d25_charity') {
      var cCost = Math.min(_state.silver, 360);
      _state.silver = _state.silver - cCost + 1400;
      sDelta = 1400 - cCost;
      tDelta = 1400;
      _state.totalTurnover += 1400;
      _state.reputation = clamp(_state.reputation + 18, 0, 100);
      _state.conscience = clamp(_state.conscience + 20, 0, 100);
      note = '善举感化全镇，除夕收官抢购一空！良心口碑双巅峰！';
    } else if (opt.kind === 'exam_d25_blitz') {
      _state.stamina = clamp(_state.stamina - 18, 0, 100);
      sDelta = 2600;
      tDelta = 2600;
      _state.silver += 2600;
      _state.totalTurnover += 2600;
      note = '除夕高音喇叭全力冲刺，单波爆发 +2600 银元收官！';
    } else {
      _state.reputation = clamp(_state.reputation + 8, 0, 100);
      _state.stamina = clamp(_state.stamina + 6, 0, 100);
      sDelta = 1100;
      tDelta = 1100;
      _state.silver += 1100;
      _state.totalTurnover += 1100;
      note = '童叟无欺稳稳收官 +1100 银元，平安喜乐迎新年！';
    }

    return { silver: sDelta, turnover: tDelta, note: note };
  }

  function chooseActiveOption(optIndex) {
    if (!_state || !_state.activeNode) return;
    if (_state.phase !== 'event' && _state.phase !== 'story' && _state.phase !== 'exam') return;
    var node = _state.activeNode;
    var opt = node.options[optIndex];
    if (!opt) return;

    var res = { silver: 0, turnover: 0, note: '' };
    if (_state.phase === 'exam') {
      res = resolveBossExamOption(opt);
    } else {
      if (opt.setFlags) {
        var fKeys = Object.keys(opt.setFlags);
        for (var i = 0; i < fKeys.length; i += 1) {
          _state.storyFlags[fKeys[i]] = opt.setFlags[fKeys[i]];
        }
        if (_state.storyFlags.zhou_alliance) unlockAchievement('ach_zhou_ally');
        if (_state.storyFlags.family_glory) unlockAchievement('ach_clean_family');
      }
      var effRes = applyGenericEffects(opt.effects);
      res.silver = effRes.silver;
      res.turnover = effRes.turnover;
      res.note = opt.toast || (node.title + '：' + opt.label);
    }

    if (res.silver > 0) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playCoin(3);
      spawnFloat('+' + res.silver + ' 银元', 195, 340, '#FFE38A', 22);
      spawnCoinBurst(195, 340, 14, true);
    } else {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();
    }

    if (_state.daySummary) {
      _state.daySummary.eventSilverDelta = res.silver;
      _state.daySummary.eventTurnoverDelta = res.turnover;
      _state.daySummary.eventNote = res.note;
    }
    pushToast(res.note);
    checkAndCelebrateTierUp();
    _state.activeNode = null;
    openDaySummary();
  }

  function openDaySummary() {
    if (!_state || !_state.daySummary) return;
    // 检查今日到期的熟客人情账回款
    var collected = 0;
    var remain = [];
    for (var i = 0; i < _state.pendingCredits.length; i += 1) {
      var c = _state.pendingCredits[i];
      if (c.dueDay <= _state.day) {
        collected += c.amount;
        pushToast(c.label + ' +' + c.amount + ' 银元');
      } else {
        remain.push(c);
      }
    }
    _state.pendingCredits = remain;
    if (collected > 0) {
      _state.silver += collected;
      _state.totalTurnover += collected;
      _state.daySummary.creditCollected = collected;
    }

    // 精力归零进镇卫生院惩罚
    if (_state.stamina <= 0) {
      var hCost = Math.min(_state.silver, AIGCUtils.Config.RULES.hospitalCost);
      _state.silver -= hCost;
      _state.stamina = AIGCUtils.Config.RULES.hospitalStaminaRecover;
      _state.hospitalVisits += 1;
      _state.daySummary.hospitalTriggered = true;
      pushToast('劳累过度进卫生院挂水！扣 ' + hCost + ' 银元并休养恢复精力');
    }

    var totalDayRev = (_state.daySummary.sellRevenue || 0) + Math.max(0, _state.daySummary.eventTurnoverDelta || 0) + collected;
    _state.daySummary.totalDayRevenue = totalDayRev;
    if (totalDayRev > (_profile.bestDayRevenue || 0)) {
      _profile.bestDayRevenue = Math.round(totalDayRev);
    }
    _state.daySummary.openedAt = nowMs();
    _state.phase = 'day_summary';
    checkAndCelebrateTierUp();
    saveSnapshot();
  }

  function canDismissSummaryFree() {
    if (!_state || !_state.daySummary) return true;
    return (nowMs() - (_state.daySummary.openedAt || 0)) >= AIGCUtils.Config.RULES.modalSecondaryDelayMs;
  }

  // ── 激励点位 4：爆单日营业额双倍结算 ───────────────────────────────────
  function triggerDoubleSummary() {
    if (!_state || _state.phase !== 'day_summary' || !_state.daySummary) return;
    if (_state.daySummary.doubled) return;
    AIGCUtils.Platform.showRewarded('double_summary', function () {
      var bonus = Math.max(180, _state.daySummary.totalDayRevenue || _state.daySummary.sellRevenue || 200);
      _state.silver += bonus;
      _state.totalTurnover += bonus;
      _state.daySummary.doubled = true;
      _state.daySummary.totalDayRevenue += bonus;
      if (AIGCUtils.Audio) AIGCUtils.Audio.playCashCascade();
      AIGCUtils.Platform.vibrate('long');
      triggerHitStop(45);
      spawnFloat('双倍结算 +' + bonus + ' 银元！', 195, 360, '#FFE38A', 26);
      spawnCoinBurst(195, 360, 22, true);
      checkAndCelebrateTierUp();
      saveSnapshot();
    }, function () {
      pushToast('已取消双倍结算，按原账入袋');
    });
  }

  function advanceToNextDay() {
    if (!_state || _state.phase !== 'day_summary') return;
    if (!canDismissSummaryFree()) {
      pushToast('正在核对今日账本...');
      return;
    }
    if (AIGCUtils.Audio) AIGCUtils.Audio.playClick();

    // 检查是否第 25 天终局收官
    if (_state.day >= AIGCUtils.Config.RULES.totalDays) {
      finalizeEnding(false);
      return;
    }

    // 隔夜鲜度损耗结算
    var coldMult = getColdDecayMult(_state);
    var goods = AIGCUtils.Config.GOODS;
    var spoiledItems = 0;
    for (var i = 0; i < goods.length; i += 1) {
      var g = goods[i];
      var qty = _state.inventory[g.id] || 0;
      if (qty > 0 && g.decayPerDay > 0) {
        var drop = Math.max(1, Math.round(g.decayPerDay * coldMult));
        var nf = clamp((_state.freshness[g.id] || 100) - drop, 10, 100);
        _state.freshness[g.id] = nf;
        if (nf <= 18) {
          var lost = Math.max(1, Math.floor(qty * 0.35));
          _state.inventory[g.id] = Math.max(0, qty - lost);
          spoiledItems += lost;
          if (_state.inventory[g.id] === 0) _state.freshness[g.id] = 100;
        }
      }
    }

    // 信用社每日红利
    if ((_state.upgrades.creditbook || 0) >= 2) {
      _state.silver += 95;
    }

    // 次日推进 + 精力恢复
    _state.day += 1;
    _state.stamina = clamp(_state.stamina + AIGCUtils.Config.RULES.dailyStaminaRecover, 0, 100);

    var surgeIds = _state.tomorrowSurgeIds || [];
    var pricePack = generatePrices(_state.day, surgeIds, _state.prices);
    _state.prices = pricePack.prices;
    _state.trends = pricePack.trends;

    var nextRumor = pickRumorForDay(_state.day, surgeIds[0]);
    var nextSec = pickSecondarySurgeId(_state.day, nextRumor.targetId);
    _state.rumor = nextRumor;
    _state.tomorrowSurgeIds = [nextRumor.targetId, nextSec];
    _state.insiderRevealed = false;
    _state.banquetUsedToday = false;
    _state.influencerBoosted = false;
    _state.daySummary = null;
    _state.phase = 'market';

    var meta = AIGCUtils.Config.getDayMeta(_state.day);
    if (spoiledItems > 0) {
      pushToast('隔夜损耗了 ' + spoiledItems + ' 件鲜货！建议升级冷链保鲜槽');
    } else if (meta.isBigFair || meta.isLittleYear || meta.isEveRush) {
      pushToast(meta.lunar + ' · ' + meta.tag + '！客流暴涨行情大好！');
    }

    saveSnapshot();
  }

  function finalizeEnding(bankrupt) {
    _state.bankruptEnded = Boolean(bankrupt);
    // 终局剩余库存按收官市价折现计入营业额
    var remainVal = computeInventoryValue(_state.inventory, _state.prices);
    if (remainVal > 0) {
      _state.silver += remainVal;
      _state.totalTurnover += remainVal;
    }
    checkAndCelebrateTierUp();

    var ending = AIGCUtils.EndingsData.evaluateEnding(_state);
    _state.endingInfo = ending;
    _state.phase = 'ending';

    if (!_profile.unlockedEndings) _profile.unlockedEndings = {};
    _profile.unlockedEndings[ending.id] = true;
    if (ending.id === 'myth_conscience') unlockAchievement('ach_myth_ending');
    if (_state.totalTurnover > _profile.bestTurnover) _profile.bestTurnover = Math.round(_state.totalTurnover);
    if (_state.tier > _profile.bestTier) _profile.bestTier = _state.tier;
    AIGCUtils.Storage.saveProfile(_profile);
    AIGCUtils.Storage.clearRun();

    if (AIGCUtils.Audio) AIGCUtils.Audio.playTierUp();
    AIGCUtils.Platform.vibrate('long');
    spawnCoinBurst(195, 300, 26, false);
  }

  function update(dt) {
    if (_paused || !_state) return;
    var now = nowMs();
    if (_state.hitStopUntil && now < _state.hitStopUntil) return;

    // 叫卖模拟推进
    if (_state.phase === 'selling' && _state.sellingSim) {
      var sim = _state.sellingSim;
      var elapsed = now - sim.startedAt;
      var pct = clamp(elapsed / sim.durationMs, 0, 1);
      var shouldShow = Math.floor(pct * sim.salesLog.length);
      while (sim.shownCount < shouldShow && sim.shownCount < sim.salesLog.length) {
        var entry = sim.salesLog[sim.shownCount];
        sim.shownCount += 1;
        spawnFloat(entry.name + ' +' + entry.revenue, randRange(90, 290), randRange(195, 270), '#FFE38A', 17);
        spawnCoinBurst(randRange(110, 280), 230, 5, true);
      }
      if (elapsed >= sim.durationMs) {
        finishSellingSim();
      }
    }

    // 升阶横幅自动淡出
    if (_state.tierUpBanner && now - _state.tierUpBanner.born > 3600) {
      _state.tierUpBanner = null;
    }

    // 粒子更新
    for (var i = _particles.length - 1; i >= 0; i -= 1) {
      var p = _particles[i];
      var age = now - p.born;
      if (age >= p.dur) {
        _particles.splice(i, 1);
        continue;
      }
      if (p.homing && age > 160) {
        var k = Math.min(1, dt * 8.5);
        p.x += (p.tx - p.x) * k;
        p.y += (p.ty - p.y) * k;
      } else {
        p.vy += 320 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    // 飘字更新
    for (var j = _floats.length - 1; j >= 0; j -= 1) {
      var fl = _floats[j];
      if (now - fl.born >= fl.dur) {
        _floats.splice(j, 1);
        continue;
      }
      fl.y += fl.vy * dt;
      fl.vy *= 0.96;
    }

    // Toast 清理
    for (var t = _toasts.length - 1; t >= 0; t -= 1) {
      if (now - _toasts[t].born >= _toasts[t].dur) {
        _toasts.splice(t, 1);
      }
    }
  }

  AIGCUtils.Game = {
    init: init,
    update: update,
    getState: function () { return _state; },
    getProfile: function () { return _profile; },
    getParticles: function () { return _particles; },
    getFloats: function () { return _floats; },
    getToasts: function () { return _toasts; },
    getTierForTurnover: getTierForTurnover,
    getNextTier: getNextTier,
    getMaxCapacity: getMaxCapacity,
    getInventoryCount: getInventoryCount,
    getAverageFreshness: getAverageFreshness,
    getBuyPrice: getBuyPrice,
    isSpotUnlocked: isSpotUnlocked,
    canDismissSummaryFree: canDismissSummaryFree,
    startNewRun: startNewRun,
    toggleMute: toggleMute,
    setPressed: setPressed,
    openOverlay: openOverlay,
    closeOverlay: closeOverlay,
    setCodexTab: setCodexTab,
    triggerQuickFirstSale: triggerQuickFirstSale,
    buyGood: buyGood,
    sellGood: sellGood,
    buyUpgrade: buyUpgrade,
    restWithLambSoup: restWithLambSoup,
    triggerInsiderTip: triggerInsiderTip,
    triggerBanquetClear: triggerBanquetClear,
    goToSpotPhase: goToSpotPhase,
    backToMarketPhase: backToMarketPhase,
    selectSpot: selectSpot,
    triggerInfluencerBoost: triggerInfluencerBoost,
    startSellingRush: startSellingRush,
    tapHawkDuringSelling: tapHawkDuringSelling,
    skipSellingToEvent: skipSellingToEvent,
    chooseActiveOption: chooseActiveOption,
    triggerDoubleSummary: triggerDoubleSummary,
    advanceToNextDay: advanceToNextDay,
    pushToast: pushToast
  };
})();
