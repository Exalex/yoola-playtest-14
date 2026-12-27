(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var state = null;
  var profile = null;
  var _nextCustomerId = 1;
  var _btnPressScales = {};

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function pickMarketCycle(dayIdx) {
    var cycles = AIGCUtils.C.MARKET_CYCLES || [];
    if (!cycles.length) return { id: 'normal', label: '行情平稳期', bias: {}, tip: '各品类平稳' };
    if (dayIdx === 1) return cycles[1]; // 第1天给生猪出栏低谷，开局就有抄底猪蹄爽点
    var idx = ((dayIdx * 3 + randInt(0, cycles.length - 1)) % cycles.length);
    return cycles[idx];
  }

  function rollMarketForDay(dayIdx, cycle) {
    var C = AIGCUtils.C;
    var dishes = C.DISHES;
    var map = {};
    cycle = cycle || pickMarketCycle(dayIdx);
    var bias = cycle.bias || {};
    var crashIdx = randInt(0, dishes.length - 1);
    var surgeIdx = (crashIdx + randInt(1, dishes.length - 1)) % dishes.length;

    for (var i = 0; i < dishes.length; i++) {
      var dish = dishes[i];
      var mIdx;
      if (i === crashIdx) mIdx = 0;
      else if (i === surgeIdx) mIdx = 4;
      else mIdx = randInt(1, 3);
      var b = bias[dish.group] || 0;
      mIdx = clamp(mIdx + b, 0, 4);

      var mState = C.MARKET_STATES[mIdx];
      var jitter = 0.96 + Math.random() * 0.08;
      var buyPrice = Math.max(6, Math.round(dish.baseCost * mState.factor * jitter));
      var wholesalePrice = Math.max(8, Math.round(dish.baseCost * (mState.factor * 1.08 + (mIdx >= 3 ? 0.14 : -0.04))));
      map[dish.id] = {
        stateIdx: mIdx,
        key: mState.key,
        label: mState.label,
        arrow: mState.arrow,
        color: mState.color,
        buyPrice: buyPrice,
        wholesalePrice: wholesalePrice,
        sellFactor: mState.sellFactor
      };
    }
    return map;
  }

  function hasRoleSynergy(s) {
    var spices = AIGCUtils.C.SPICES;
    var roles = { '君': 0, '臣': 0, '佐': 0, '使': 0 };
    for (var i = 0; i < spices.length; i++) {
      if ((s.spiceLevels[spices[i].id] || 0) > 0) {
        roles[spices[i].role] = (roles[spices[i].role] || 0) + 1;
      }
    }
    return roles['君'] > 0 && roles['臣'] > 0 && roles['佐'] > 0 && roles['使'] > 0;
  }

  function countUnlockedSpices(s) {
    var spices = AIGCUtils.C.SPICES;
    var n = 0;
    for (var i = 0; i < spices.length; i++) {
      if ((s.spiceLevels[spices[i].id] || 0) > 0) n++;
    }
    return n;
  }

  function isBottleneckBroken(s) {
    if (!s) return false;
    return !!(s.storyFlags && s.storyFlags.herbalist_formula) || countUnlockedSpices(s) >= 10;
  }

  function computeAromaMult(s) {
    var C = AIGCUtils.C;
    var mult = 1.0 + (s.day - 1) * 0.045 + (s.bonusAroma || 0);
    for (var i = 0; i < C.SPICES.length; i++) {
      var sp = C.SPICES[i];
      var lv = s.spiceLevels[sp.id] || 0;
      if (lv > 0) {
        var lvBonus = lv === 1 ? 1.0 : (lv === 2 ? 1.55 : 2.02);
        mult += sp.aromaAdd * lvBonus * 0.44;
      }
    }
    if (hasRoleSynergy(s)) {
      mult += 0.35;
    }
    // 防老汤发酸惩罚：老汤鲜度 < 30 时香度衰减
    if (s.brothHealth < 30) {
      mult *= 0.72;
    }
    var cap = isBottleneckBroken(s) ? C.MAX_AROMA_MULT : C.BOTTLENECK_AROMA_CAP;
    mult = clamp(mult, 0.8, cap);
    return Math.round(mult * 100) / 100;
  }

  function computeEffectiveAroma(s) {
    var base = computeAromaMult(s);
    if (s.aromaBurstToday) {
      return Math.round(Math.min(12.0, base * 2.0) * 100) / 100;
    }
    return base;
  }

  function getLocationObj(locId) {
    var list = AIGCUtils.C.LOCATIONS;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === locId) return list[i];
    }
    return list[0];
  }

  function getDishObj(dishId) {
    var list = AIGCUtils.C.DISHES;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === dishId) return list[i];
    }
    return list[0];
  }

  function getTierForRevenue(rev) {
    var tiers = AIGCUtils.C.TIERS;
    var current = tiers[0];
    for (var i = 0; i < tiers.length; i++) {
      if (rev >= tiers[i].threshold) current = tiers[i];
    }
    return current;
  }

  function calcDishSellPrice(dishId) {
    var dish = getDishObj(dishId);
    var m = state.todayMarket[dishId];
    var loc = getLocationObj(state.locationId);
    var aroma = computeEffectiveAroma(state);
    var beefMult = (dishId === 'braised-beef' && state.beefSecretUnlocked) ? 1.45 : 1.0;
    var giftMult = (state.storyFlags && state.storyFlags.vacuum_gift) ? 1.15 : 1.0;
    var annexMult = (state.storyFlags && state.storyFlags.expanded_annex) ? 1.12 : 1.0;
    var repMult = 0.85 + clamp(state.reputation, 10, 100) * 0.0045;
    var comboMult = 1 + Math.min(0.55, state.combo * 0.08);
    var price = dish.baseSell * (m ? m.sellFactor : 1) * aroma * loc.priceMult * beefMult * giftMult * annexMult * repMult * comboMult;
    return Math.max(12, Math.round(price));
  }

  function getTotalStockCount() {
    var total = 0;
    var dishes = AIGCUtils.C.DISHES;
    for (var i = 0; i < dishes.length; i++) {
      total += (state.stock[dishes[i].id] || 0);
    }
    return total;
  }

  function createFreshRun() {
    var C = AIGCUtils.C;
    var stock = {};
    for (var i = 0; i < C.DISHES.length; i++) {
      stock[C.DISHES[i].id] = C.DISHES[i].startStock;
    }
    var spiceLevels = {};
    for (var j = 0; j < C.SPICES.length; j++) {
      spiceLevels[C.SPICES[j].id] = 0;
    }
    var c1 = pickMarketCycle(1);
    var c2 = pickMarketCycle(2);

    var s = {
      version: 2,
      day: 1,
      funds: C.START_FUNDS,
      totalRevenue: 0,
      dayRevenue: 0,
      bestDailyRevenue: 0,
      servedCount: 0,
      dayServedCount: 0,
      brothYears: 1,
      bonusAroma: 0,
      brothHealth: C.START_BROTH_HEALTH,
      reputation: C.START_REPUTATION,
      stamina: C.START_STAMINA,
      conscience: C.START_CONSCIENCE,
      tier: 1,
      locationId: 'market',
      stock: stock,
      spiceLevels: spiceLevels,
      storyFlags: {},
      usedEventIds: {},
      todayCycle: c1,
      tomorrowCycle: c2,
      todayMarket: rollMarketForDay(1, c1),
      tomorrowMarket: rollMarketForDay(2, c2),
      aromaBurstToday: false,
      beefSecretUnlocked: false,
      intelUnlockedDay: 0,
      vipOrderDay: 0,
      activeTab: 'market',
      spicePage: 0,
      codexSubTab: 'spices',
      dayTimeLeft: C.DAY_DURATION_SEC,
      elapsedSec: 0,
      combo: 0,
      comboTimer: 0,
      stirCharge: 0,
      potBounce: 0,
      hitStopTimer: 0,
      shakeTimer: 0,
      shakeMag: 0,
      customers: [],
      spawnTimer: 1.0,
      particles: [],
      floats: [],
      toast: null,
      modal: null,
      modalQueue: [],
      tierBanner: null,
      ended: false,
      endingResult: null,
      hospitalCount: 0,
      sourCount: 0
    };
    return s;
  }

  function showToast(text, color) {
    state.toast = {
      text: text,
      color: color || '#FFD25A',
      life: 2.3,
      maxLife: 2.3
    };
  }

  function triggerShake(mag, dur) {
    state.shakeMag = Math.max(state.shakeMag || 0, mag || 4);
    state.shakeTimer = Math.max(state.shakeTimer || 0, dur || 0.14);
  }

  function triggerHitStop(sec) {
    state.hitStopTimer = Math.max(state.hitStopTimer || 0, sec || 0.04);
  }

  function addFloat(x, y, text, color, size) {
    state.floats.push({
      x: x,
      y: y,
      vy: -56 - Math.random() * 18,
      text: text,
      color: color || '#FFD25A',
      size: size || 17,
      life: 1.05,
      maxLife: 1.05
    });
  }

  function spawnBurstParticles(x, y, color, count) {
    var n = count || 12;
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
      var spd = 48 + Math.random() * 96;
      state.particles.push({
        kind: 'spark',
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        r: 2.6 + Math.random() * 3.4,
        color: color || '#FFD25A',
        life: 0.58 + Math.random() * 0.25,
        maxLife: 0.83
      });
    }
  }

  function spawnSteamParticle() {
    var L = AIGCUtils.Layout;
    if (!L || !L.pot) return;
    var isSour = state.brothHealth < 38;
    var isGold = state.aromaBurstToday || computeAromaMult(state) >= 3.2;
    state.particles.push({
      kind: 'steam',
      x: L.pot.cx + (Math.random() - 0.5) * L.pot.r * 1.15,
      y: L.pot.cy - L.pot.r * 0.25,
      vx: (Math.random() - 0.5) * 14,
      vy: -24 - Math.random() * 22,
      r: 7 + Math.random() * 9,
      color: isSour ? 'rgba(205,225,180,0.28)' : (isGold ? 'rgba(255,220,125,0.30)' : 'rgba(255,244,222,0.22)'),
      life: 1.2 + Math.random() * 0.6,
      maxLife: 1.8
    });
  }

  function markBtnPressed(id) {
    _btnPressScales[id] = 0.88;
  }

  function getBtnScale(id) {
    return _btnPressScales[id] || 1.0;
  }

  function recordDishCodex(dishId, price) {
    if (!profile) return;
    profile.discoveredDishes = profile.discoveredDishes || {};
    var prev = profile.discoveredDishes[dishId] || { count: 0, bestPrice: 0 };
    prev.count = (prev.count || 0) + 1;
    if (price > (prev.bestPrice || 0)) prev.bestPrice = price;
    profile.discoveredDishes[dishId] = prev;
  }

  function recordSpiceCodex(spiceId, lv) {
    if (!profile) return;
    profile.discoveredSpices = profile.discoveredSpices || {};
    var prev = profile.discoveredSpices[spiceId] || 0;
    if (lv > prev) profile.discoveredSpices[spiceId] = lv;
  }

  function recordCraftCodex(craftId) {
    if (!profile) return;
    profile.unlockedCrafts = profile.unlockedCrafts || {};
    profile.unlockedCrafts[craftId] = true;
  }

  function persistState() {
    if (!AIGCUtils.Storage || !state || !profile) return;
    var aroma = computeAromaMult(state);
    if (state.totalRevenue > profile.bestRevenue) profile.bestRevenue = state.totalRevenue;
    if (state.bestDailyRevenue > profile.bestDaily) profile.bestDaily = state.bestDailyRevenue;
    if (state.tier > profile.bestTier) profile.bestTier = state.tier;
    if (state.brothYears > profile.bestBrothYears) profile.bestBrothYears = state.brothYears;
    if (aroma > (profile.bestAroma || 1)) profile.bestAroma = aroma;
    AIGCUtils.Storage.saveProfile(profile);

    if (state.ended) {
      AIGCUtils.Storage.clearRun();
      return;
    }

    AIGCUtils.Storage.saveRun({
      version: 2,
      day: state.day,
      funds: state.funds,
      totalRevenue: state.totalRevenue,
      dayRevenue: state.dayRevenue,
      bestDailyRevenue: state.bestDailyRevenue,
      servedCount: state.servedCount,
      dayServedCount: state.dayServedCount,
      brothYears: state.brothYears,
      bonusAroma: state.bonusAroma,
      brothHealth: state.brothHealth,
      reputation: state.reputation,
      stamina: state.stamina,
      conscience: state.conscience,
      tier: state.tier,
      locationId: state.locationId,
      stock: state.stock,
      spiceLevels: state.spiceLevels,
      storyFlags: state.storyFlags,
      usedEventIds: state.usedEventIds,
      todayCycle: state.todayCycle,
      tomorrowCycle: state.tomorrowCycle,
      todayMarket: state.todayMarket,
      tomorrowMarket: state.tomorrowMarket,
      aromaBurstToday: state.aromaBurstToday,
      beefSecretUnlocked: state.beefSecretUnlocked,
      intelUnlockedDay: state.intelUnlockedDay,
      vipOrderDay: state.vipOrderDay,
      hospitalCount: state.hospitalCount,
      sourCount: state.sourCount
    });
  }

  function checkTierUpgrade() {
    var nextTier = getTierForRevenue(state.totalRevenue);
    if (nextTier.tier > state.tier) {
      state.tier = nextTier.tier;
      state.tierBanner = {
        tier: nextTier.tier,
        name: nextTier.name,
        plaque: nextTier.plaque,
        tagline: nextTier.tagline,
        life: 3.4,
        maxLife: 3.4
      };
      if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
      triggerShake(6, 0.24);
      triggerHitStop(0.045);
      var L = AIGCUtils.Layout;
      if (L && L.pot) {
        spawnBurstParticles(L.pot.cx, L.pot.cy - 40, '#FFD25A', 22);
      }
      showToast('旺铺升至第 ' + nextTier.tier + ' 阶：' + nextTier.name + '！', '#FFD25A');
      persistState();
    }
  }

  function chooseDishForCustomer() {
    var dishes = AIGCUtils.C.DISHES;
    var loc = getLocationObj(state.locationId);
    var inStock = [];
    for (var i = 0; i < dishes.length; i++) {
      if ((state.stock[dishes[i].id] || 0) > 0) inStock.push(dishes[i].id);
    }
    if (inStock.length > 0 && Math.random() < 0.80) {
      return inStock[randInt(0, inStock.length - 1)];
    }
    var pref = loc.prefer || ['duck-neck', 'lotus-root'];
    return pref[randInt(0, pref.length - 1)];
  }

  function spawnCustomer(forceSlot) {
    if (state.customers.length >= 3) return false;
    var used = {};
    for (var i = 0; i < state.customers.length; i++) used[state.customers[i].slot] = true;
    var slot = -1;
    if (forceSlot !== undefined && !used[forceSlot]) {
      slot = forceSlot;
    } else {
      for (var s = 0; s < 3; s++) {
        if (!used[s]) { slot = s; break; }
      }
    }
    if (slot < 0) return false;

    var dishId = chooseDishForCustomer();
    var names = AIGCUtils.C.CUSTOMER_NAMES;
    var isVip = Math.random() < (state.locationId === 'heritage' ? 0.30 : (state.locationId === 'community' ? 0.22 : 0.12));
    var maxPatience = isVip ? 19 : 16;
    state.customers.push({
      id: _nextCustomerId++,
      slot: slot,
      name: isVip ? '豪客贵宾' : names[randInt(0, names.length - 1)],
      dishId: dishId,
      isVip: isVip,
      patience: maxPatience,
      maxPatience: maxPatience,
      enterAnim: 0,
      hue: randInt(0, 5)
    });
    return true;
  }

  function openModal(modal) {
    if (state.modal) {
      state.modalQueue.push(modal);
      return;
    }
    modal.openedAt = state.elapsedSec;
    state.modal = modal;
  }

  function closeModal() {
    state.modal = null;
    if (state.modalQueue.length > 0 && !state.ended) {
      var next = state.modalQueue.shift();
      next.openedAt = state.elapsedSec;
      state.modal = next;
    }
  }

  function checkHospitalExhaustion() {
    if (state.stamina > 0 || state.ended) return false;
    state.hospitalCount = (state.hospitalCount || 0) + 1;
    var fee = Math.min(state.funds, 180);
    state.funds = Math.max(0, state.funds - fee);
    state.stamina = 72;
    state.reputation = clamp(state.reputation - 4, 0, 100);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playAlert();
    triggerShake(5, 0.2);
    openModal({
      type: 'hospital',
      speaker: 'self',
      mood: 'worried',
      badge: '精力透支警报 · 进院吊瓶',
      title: '连轴翻锅晕倒在灶前！',
      body: '老板精力彻底归零，街坊急忙把你送去社区诊所输液休养半日。扣除了医药与停摊损失 ' + fee + ' 银元，口碑略降 4 点。现已恢复 72 点精力，记得劳逸结合！',
      confirmText: '咬牙返摊，注意节制精力'
    });
    persistState();
    return true;
  }

  function serveCustomerByIndex(idx) {
    if (state.ended || state.modal) return false;
    if (idx < 0 || idx >= state.customers.length) return false;
    var cust = state.customers[idx];
    var have = state.stock[cust.dishId] || 0;
    var dish = getDishObj(cust.dishId);
    if (have <= 0) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
      state.activeTab = 'market';
      showToast('「' + dish.shortName + '」已售罄，快去行情页进货！', '#EE5A3A');
      return false;
    }

    state.stock[cust.dishId] = have - 1;
    state.combo += 1;
    state.comboTimer = 4.2;
    var payout = calcDishSellPrice(cust.dishId);
    if (cust.isVip) payout = Math.round(payout * 1.38);

    state.funds += payout;
    state.totalRevenue += payout;
    state.dayRevenue += payout;
    if (state.dayRevenue > state.bestDailyRevenue) state.bestDailyRevenue = state.dayRevenue;
    state.servedCount += 1;
    state.dayServedCount += 1;
    state.potBounce = 1.0;

    // 四维联动：出餐耗少量精力与卤汁鲜度（猪蹄胶质反哺鲜度！）
    state.stamina = clamp(state.stamina - 2, 0, 100);
    if (dish.brothDrain < 0) {
      state.brothHealth = clamp(state.brothHealth + 2, 0, 100);
    } else {
      state.brothHealth = clamp(state.brothHealth - dish.brothDrain, 0, 100);
    }
    if (state.combo >= 3) {
      state.reputation = clamp(state.reputation + 1, 0, 100);
    }
    recordDishCodex(cust.dishId, payout);

    var L = AIGCUtils.Layout;
    var slotPos = (L && L.customerSlots && L.customerSlots[cust.slot]) || { cx: 200, cy: 260 };
    var tag = state.combo >= 2 ? (' +' + payout + '  ' + state.combo + '连击!') : ('+' + payout + ' 银元');
    addFloat(slotPos.cx, slotPos.cy - 26, tag, cust.isVip ? '#FFEA78' : '#FFD25A', state.combo >= 3 ? 19 : 16);
    spawnBurstParticles(slotPos.cx, slotPos.cy - 10, cust.isVip ? '#FFEA78' : '#F09B2E', state.combo >= 3 ? 16 : 11);

    if (AIGCUtils.Audio) {
      AIGCUtils.Audio.playSizzle();
      AIGCUtils.Audio.playCoin(state.combo);
    }
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');
    if (state.combo >= 2 || cust.isVip) {
      triggerShake(state.combo >= 4 ? 4.5 : 2.8, 0.12);
      triggerHitStop(0.04); // 40ms 爽感微顿帧
    }

    state.customers.splice(idx, 1);
    checkTierUpgrade();
    checkHospitalExhaustion();
    persistState();
    return true;
  }

  function serveNextAvailable() {
    markBtnPressed('btn_serve');
    if (state.ended || state.modal) return false;
    for (var i = 0; i < state.customers.length; i++) {
      if ((state.stock[state.customers[i].dishId] || 0) > 0) {
        return serveCustomerByIndex(i);
      }
    }
    if (state.customers.length === 0) {
      spawnCustomer();
      showToast('新食客刚到摊前，再点一次立刻捞卤！', '#FFD25A');
      return false;
    }
    state.activeTab = 'market';
    if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
    showToast('当前点单食材缺货，已切到行情页进货！', '#EE5A3A');
    return false;
  }

  function stirPot() {
    markBtnPressed('btn_stir');
    if (state.ended || state.modal) return;
    if (state.stamina < 4) {
      checkHospitalExhaustion();
      return;
    }
    state.potBounce = 1.0;
    state.stirCharge = Math.min(100, state.stirCharge + 34);
    state.stamina = clamp(state.stamina - 3, 0, 100);
    state.brothHealth = clamp(state.brothHealth + 5, 0, 100);

    var L = AIGCUtils.Layout;
    var px = (L && L.pot) ? L.pot.cx : 200;
    var py = (L && L.pot) ? L.pot.cy : 320;
    spawnBurstParticles(px, py - 18, '#F5B53F', 10);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playSizzle();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');

    if (state.stirCharge >= 100) {
      state.stirCharge = 0;
      var bonus = Math.round(32 * computeEffectiveAroma(state));
      state.funds += bonus;
      state.totalRevenue += bonus;
      state.dayRevenue += bonus;
      state.brothHealth = clamp(state.brothHealth + 8, 0, 100);
      addFloat(px, py - 48, '满锅飘香 +' + bonus, '#FFEA78', 18);
      spawnBurstParticles(px, py - 24, '#FFD25A', 18);
      triggerHitStop(0.04);
      if (state.customers.length < 3) spawnCustomer();
      showToast('搅锅爆香！老汤鲜度提升，香气又勾来新食客！', '#FFD25A');
      checkTierUpgrade();
    } else {
      addFloat(px, py - 34, '搅锅散香 · 鲜度+5', '#FFE5B4', 13);
    }
    checkHospitalExhaustion();
    persistState();
  }

  function maintainBroth(careId) {
    markBtnPressed('care_' + careId);
    if (state.ended || state.modal) return false;
    var care = AIGCUtils.C.BROTH_CARE[careId];
    if (!care) return false;
    if (state.funds < care.cost) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
      showToast('银元不足，需要 ' + care.cost + ' 银元养护老汤', '#EE5A3A');
      return false;
    }
    if (state.stamina < care.staminaCost) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
      showToast('老板精力不足，打烊休息一晚再养护吧', '#EE5A3A');
      return false;
    }
    state.funds -= care.cost;
    state.stamina = clamp(state.stamina - care.staminaCost, 0, 100);
    state.brothHealth = clamp(state.brothHealth + care.healthAdd, 0, 100);
    state.bonusAroma = Math.round(((state.bonusAroma || 0) + care.aromaAdd) * 100) / 100;
    state.potBounce = 1.0;

    if (AIGCUtils.Audio) AIGCUtils.Audio.playMaintain();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');
    var L = AIGCUtils.Layout;
    if (L && L.pot) {
      addFloat(L.pot.cx, L.pot.cy - 44, '鲜度+' + care.healthAdd + ' 香度+' + care.aromaAdd.toFixed(2) + 'x', '#4CD48B', 15);
      spawnBurstParticles(L.pot.cx, L.pot.cy - 18, '#4CD48B', 14);
    }
    showToast(care.name + '完成！老汤清亮醇厚，杜绝发酸隐患', '#4CD48B');
    persistState();
    return true;
  }

  function buyDish(dishId, qty) {
    qty = qty || 1;
    markBtnPressed('buy_' + dishId + '_' + qty);
    if (state.ended || state.modal) return false;
    var m = state.todayMarket[dishId];
    var dish = getDishObj(dishId);
    if (!m || !dish) return false;
    var totalCost = m.buyPrice * qty;
    if (state.funds < totalCost) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
      showToast('流动资金不足，还差 ' + (totalCost - state.funds) + ' 银元', '#EE5A3A');
      return false;
    }
    state.funds -= totalCost;
    state.stock[dishId] = (state.stock[dishId] || 0) + qty;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');
    showToast('入锅 ' + dish.shortName + ' ×' + qty + '（-' + totalCost + '银元）', '#4CD48B');
    persistState();
    return true;
  }

  function wholesaleDish(dishId) {
    markBtnPressed('sell_' + dishId);
    if (state.ended || state.modal) return false;
    var have = state.stock[dishId] || 0;
    if (have <= 0) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
      showToast('暂无库存可高抛', '#DFC3A0');
      return false;
    }
    var m = state.todayMarket[dishId];
    var dish = getDishObj(dishId);
    var gain = m ? m.wholesalePrice : dish.baseCost;
    state.stock[dishId] = have - 1;
    state.funds += gain;
    state.totalRevenue += gain;
    state.dayRevenue += gain;
    if (state.dayRevenue > state.bestDailyRevenue) state.bestDailyRevenue = state.dayRevenue;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playCoin(2);
    showToast('高抛 ' + dish.shortName + ' +' + gain + ' 银元（避隔夜损耗）', '#FFD25A');
    checkTierUpgrade();
    persistState();
    return true;
  }

  function getSpiceNextCost(spice) {
    var lv = state.spiceLevels[spice.id] || 0;
    return Math.round(spice.baseCost * Math.pow(1.62, lv));
  }

  function upgradeSpice(spiceId) {
    markBtnPressed('spice_' + spiceId);
    if (state.ended || state.modal) return false;
    var list = AIGCUtils.C.SPICES;
    var sp = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === spiceId) { sp = list[i]; break; }
    }
    if (!sp) return false;
    var lv = state.spiceLevels[spiceId] || 0;
    if (lv >= sp.maxLv) {
      showToast(sp.name + '已炼至满火候！', '#FFD25A');
      return false;
    }
    var cost = getSpiceNextCost(sp);
    if (state.funds < cost) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
      showToast('投料需 ' + cost + ' 银元，先捞几单卤菜吧', '#EE5A3A');
      return false;
    }
    var hadSynergy = hasRoleSynergy(state);
    state.funds -= cost;
    state.spiceLevels[spiceId] = lv + 1;
    state.brothYears += sp.yearsAdd;
    state.brothHealth = clamp(state.brothHealth + 6, 0, 100);
    state.potBounce = 1.0;
    recordSpiceCodex(spiceId, lv + 1);

    if (AIGCUtils.Audio) AIGCUtils.Audio.playSpice();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
    var L = AIGCUtils.Layout;
    if (L && L.pot) {
      spawnBurstParticles(L.pot.cx, L.pot.cy - 20, '#FFD25A', 16);
      addFloat(L.pot.cx, L.pot.cy - 44, '老汤 ' + computeEffectiveAroma(state).toFixed(2) + 'x!', '#FFD25A', 18);
    }
    if (!hadSynergy && hasRoleSynergy(state)) {
      showToast('君臣佐使齐备！「四合君臣汤」激活，香度额外 +0.35x！', '#FFD25A');
    } else {
      showToast('投入' + sp.name + ' Lv.' + (lv + 1) + '，老汤醇香飙至 ' + computeEffectiveAroma(state).toFixed(2) + 'x！', '#FFD25A');
    }
    persistState();
    return true;
  }

  function switchLocation(locId) {
    markBtnPressed('loc_' + locId);
    if (state.ended || state.modal) return false;
    if (state.locationId === locId) {
      showToast('当前已在「' + getLocationObj(locId).name + '」出摊', '#DFC3A0');
      return false;
    }
    var loc = getLocationObj(locId);
    if (state.day < (loc.minDay || 1)) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
      showToast(loc.name + '将于第 ' + loc.minDay + ' 天开放入驻', '#EE5A3A');
      return false;
    }
    if (state.reputation < (loc.minRep || 0)) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
      showToast(loc.name + '需口碑 ≥ ' + loc.minRep + '（当前 ' + Math.round(state.reputation) + '）', '#EE5A3A');
      return false;
    }
    if (loc.rent > 0 && state.funds < loc.rent) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.playFail();
      showToast('迁址需先付摊位费 ' + loc.rent + ' 银元', '#EE5A3A');
      return false;
    }
    if (loc.rent > 0) state.funds -= loc.rent;
    state.locationId = locId;
    state.customers = [];
    spawnCustomer(0);
    spawnCustomer(1);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
    showToast('迁址「' + loc.name + '」成功！客单倍率 ' + loc.priceMult + 'x', '#FFD25A');
    persistState();
    return true;
  }

  // ── 4 处激励点位触发（接入 KwaiAd.showRewarded，取消严格不发奖） ──────────
  function triggerBrothBurstReward() {
    markBtnPressed('rew_broth_burst');
    if (state.ended || state.modal) return;
    if (state.aromaBurstToday) {
      showToast('今日祖传老汤爆香已生效，全街排长队中！', '#FFD25A');
      return;
    }
    AIGCUtils.Platform.showRewarded(
      AIGCUtils.C.REWARD_PLACEMENTS.BROTH_BURST,
      function onRewarded() {
        state.aromaBurstToday = true;
        state.brothHealth = clamp(state.brothHealth + 20, 0, 100);
        state.potBounce = 1.0;
        spawnCustomer();
        spawnCustomer();
        spawnCustomer();
        if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
        var L = AIGCUtils.Layout;
        if (L && L.pot) {
          spawnBurstParticles(L.pot.cx, L.pot.cy - 20, '#FFD25A', 22);
          addFloat(L.pot.cx, L.pot.cy - 48, '爆香翻倍 ' + computeEffectiveAroma(state).toFixed(2) + 'x!', '#FFEA78', 19);
        }
        showToast('祖传老汤瞬间爆香！今日香度翻倍，全街食客排长队！', '#FFD25A');
        persistState();
      },
      function onCancel() {
        showToast('已取消，老汤保持当前香度', '#DFC3A0');
      }
    );
  }

  function triggerMarketIntelReward() {
    markBtnPressed('rew_market_intel');
    if (state.ended) return;
    if (state.intelUnlockedDay === state.day) {
      openMarketIntelModal();
      return;
    }
    AIGCUtils.Platform.showRewarded(
      AIGCUtils.C.REWARD_PLACEMENTS.MARKET_INTEL,
      function onRewarded() {
        state.intelUnlockedDay = state.day;
        if (AIGCUtils.Audio) AIGCUtils.Audio.playSpice();
        openMarketIntelModal();
        persistState();
      },
      function onCancel() {
        showToast('已取消，明日行情内幕未解锁', '#DFC3A0');
      }
    );
  }

  function openMarketIntelModal() {
    var lines = [];
    var dishes = AIGCUtils.C.DISHES;
    for (var i = 0; i < dishes.length; i++) {
      var d = dishes[i];
      var m = state.tomorrowMarket[d.id];
      lines.push({
        name: d.shortName,
        price: m.buyPrice,
        label: m.label,
        arrow: m.arrow,
        color: m.color
      });
    }
    state.modal = {
      type: 'market_intel',
      openedAt: state.elapsedSec,
      title: '明日肉价行情内幕（第 ' + Math.min(AIGCUtils.C.MAX_DAYS, state.day + 1) + ' 天）',
      cycleLabel: state.tomorrowCycle ? state.tomorrowCycle.label : '平稳期',
      cycleTip: state.tomorrowCycle ? state.tomorrowCycle.tip : '',
      rows: lines
    };
  }

  function triggerBeefSecretReward() {
    markBtnPressed('rew_beef_secret');
    if (state.ended || state.modal) return;
    if (state.beefSecretUnlocked) {
      showToast('顶级酱卤牛肉秘方已永久生效（售价 +45%）', '#FFD25A');
      return;
    }
    AIGCUtils.Platform.showRewarded(
      AIGCUtils.C.REWARD_PLACEMENTS.BEEF_SECRET,
      function onRewarded() {
        state.beefSecretUnlocked = true;
        state.stock['braised-beef'] = (state.stock['braised-beef'] || 0) + 3;
        recordCraftCodex('beef_secret');
        if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
        showToast('顶级酱卤牛肉秘方解锁！永久 +45% 售价并赠 3 份现货！', '#FFD25A');
        persistState();
      },
      function onCancel() {
        showToast('已取消，卤牛肉秘方暂未解锁', '#DFC3A0');
      }
    );
  }

  function openVipOrderModal() {
    var baseOrder = Math.round((300 + state.day * 48) * computeEffectiveAroma(state) * 0.68);
    state.vipOrderDay = state.day;
    openModal({
      type: 'vip_order',
      speaker: 'vip',
      mood: 'happy',
      badge: '豪客包锅大单',
      title: '宴席李总包锅团购！',
      body: '宴席李总闻香赶来，现场包圆 12 份老汤招牌卤拼盘，直接奉上团购营业额 ' + baseOrder + ' 银元！是否趁热加码升级双倍结账？',
      amount: baseOrder
    });
  }

  function resolveVipOrder(wantDouble) {
    if (!state.modal || state.modal.type !== 'vip_order') return;
    var amount = state.modal.amount || 300;
    if (!wantDouble) {
      var elapsed = state.elapsedSec - (state.modal.openedAt || 0);
      if (elapsed < AIGCUtils.C.MODAL_CANCEL_DELAY_SEC) return;
      state.funds += amount;
      state.totalRevenue += amount;
      state.dayRevenue += amount;
      if (state.dayRevenue > state.bestDailyRevenue) state.bestDailyRevenue = state.dayRevenue;
      closeModal();
      if (AIGCUtils.Audio) AIGCUtils.Audio.playCoin(4);
      showToast('豪客团购按原价结账 +' + amount + ' 银元！', '#FFD25A');
      checkTierUpgrade();
      persistState();
      return;
    }

    var savedModal = state.modal;
    state.modal = null;
    AIGCUtils.Platform.showRewarded(
      AIGCUtils.C.REWARD_PLACEMENTS.VIP_DOUBLE,
      function onRewarded() {
        var doubled = amount * 2;
        state.funds += doubled;
        state.totalRevenue += doubled;
        state.dayRevenue += doubled;
        if (state.dayRevenue > state.bestDailyRevenue) state.bestDailyRevenue = state.dayRevenue;
        if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
        showToast('团购大单双倍结账！豪收 +' + doubled + ' 银元！', '#FFD25A');
        checkTierUpgrade();
        persistState();
        // 触发队列中后续弹窗
        if (state.modalQueue.length > 0 && !state.ended) {
          var next = state.modalQueue.shift();
          next.openedAt = state.elapsedSec;
          state.modal = next;
        }
      },
      function onCancel() {
        savedModal.openedAt = state.elapsedSec - 1.0;
        state.modal = savedModal;
        showToast('已取消双倍，可按原价稳妥结账', '#DFC3A0');
      }
    );
  }

  // ── 剧情 / 生死考 / 行业事件选项结算引擎 ─────────────────────────────────
  function applyStoryChoice(choiceIdx) {
    if (!state.modal || state.modal.type !== 'choice_event') return;
    var ev = state.modal;
    var choice = ev.choices && ev.choices[choiceIdx];
    if (!choice) return;

    var eff = choice.effect || {};
    var resultMsg = choice.result || '已做出抉择！';

    // 特殊动态检定：第15天食安飞检
    if (choice.dynamicCheck === 'exam15_audit') {
      var passHealth = state.brothHealth >= 55;
      var passCons = state.conscience >= 60;
      if (passHealth && passCons) {
        state.reputation = clamp(state.reputation + 18, 0, 100);
        state.funds += 880;
        state.totalRevenue += 880;
        state.dayRevenue += 880;
        state.bonusAroma = Math.round(((state.bonusAroma || 0) + 0.20) * 100) / 100;
        resultMsg = '飞检满分通榜！督导现场授牌「放心老汤示范摊」，达人直播狂夸，奖补 +880 银元、口碑+18、香度+0.20x！';
      } else {
        state.reputation = clamp(state.reputation - 8, 0, 100);
        state.funds = Math.max(0, state.funds - 220);
        resultMsg = '老汤鲜度或平时用料底子略欠火候，被要求停摊半日整改撇沫，扣费 220 银元、口碑-8。';
      }
    }

    if (eff.funds) {
      if (eff.funds < 0) state.funds = Math.max(0, state.funds + eff.funds);
      else state.funds += eff.funds;
    }
    if (eff.revenue && eff.revenue > 0) {
      state.totalRevenue += eff.revenue;
      state.dayRevenue += eff.revenue;
      if (state.dayRevenue > state.bestDailyRevenue) state.bestDailyRevenue = state.dayRevenue;
    }
    if (eff.stamina) state.stamina = clamp(state.stamina + eff.stamina, 0, 100);
    if (eff.brothHealth) state.brothHealth = clamp(state.brothHealth + eff.brothHealth, 0, 100);
    if (eff.reputation) state.reputation = clamp(state.reputation + eff.reputation, 0, 100);
    if (eff.conscience) state.conscience = clamp(state.conscience + eff.conscience, 0, 100);
    if (eff.bonusAroma) state.bonusAroma = Math.round(((state.bonusAroma || 0) + eff.bonusAroma) * 100) / 100;
    if (eff.addYears) state.brothYears += eff.addYears;

    if (eff.addStock) {
      var ks = Object.keys(eff.addStock);
      for (var i = 0; i < ks.length; i++) {
        state.stock[ks[i]] = (state.stock[ks[i]] || 0) + eff.addStock[ks[i]];
      }
    }
    if (eff.setFlag) {
      var fks = Object.keys(eff.setFlag);
      for (var j = 0; j < fks.length; j++) {
        var fk = fks[j];
        state.storyFlags[fk] = eff.setFlag[fk];
        if (fk === 'herbalist_formula' && eff.setFlag[fk]) recordCraftCodex('herbalist_formula');
        if (fk === 'vacuum_gift' && eff.setFlag[fk]) recordCraftCodex('vacuum_gift');
      }
    }
    if (eff.spawnBurst) {
      spawnCustomer();
      spawnCustomer();
      spawnCustomer();
    }

    if (AIGCUtils.Audio) AIGCUtils.Audio.playStory();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');

    closeModal();
    checkTierUpgrade();

    if (eff.triggerEnding) {
      enterEndingReport();
      return;
    }

    showToast(resultMsg, '#FFD25A');
    checkHospitalExhaustion();
    persistState();
  }

  function pickIndustryEventForDay(day) {
    var pool = (AIGCUtils.IndustryData && AIGCUtils.IndustryData.INDUSTRY_EVENTS) || [];
    var candidates = [];
    for (var i = 0; i < pool.length; i++) {
      var ev = pool[i];
      if (!state.usedEventIds[ev.id] && day >= (ev.minDay || 1) && day <= (ev.maxDay || 25)) {
        candidates.push(ev);
      }
    }
    if (!candidates.length) {
      for (var j = 0; j < pool.length; j++) {
        if (!state.usedEventIds[pool[j].id]) candidates.push(pool[j]);
      }
    }
    if (!candidates.length) return null;
    var chosen = candidates[randInt(0, candidates.length - 1)];
    state.usedEventIds[chosen.id] = true;
    return chosen;
  }

  function buildChoiceModalFromData(src, badgeFallback) {
    var filteredChoices = [];
    for (var i = 0; i < src.choices.length; i++) {
      var c = src.choices[i];
      if (c.requireFlag && !(state.storyFlags && state.storyFlags[c.requireFlag])) continue;
      filteredChoices.push(c);
    }
    return {
      type: 'choice_event',
      badge: src.badge || badgeFallback || '市井行当奇遇',
      title: src.title,
      speaker: src.speaker || 'self',
      mood: src.mood || 'warm',
      body: src.body,
      choices: filteredChoices,
      isArc: !!src.arcId,
      isExam: !!(src.id && src.id.indexOf('exam_') === 0)
    };
  }

  function triggerDailyStoryOrEvent(day) {
    // 1. 优先检查每 5 天高潮生死考（Day 5/10/15/20/25）
    var exams = (AIGCUtils.IndustryData && AIGCUtils.IndustryData.SURVIVAL_EXAMS) || {};
    if (exams[day]) {
      openModal(buildChoiceModalFromData(exams[day], '每5天高潮生死考'));
      return;
    }
    // 2. 检查 3 条跨天回旋镖暗线节点
    if (AIGCUtils.StoryData && AIGCUtils.StoryData.getStoryNodeForDay) {
      var node = AIGCUtils.StoryData.getStoryNodeForDay(day, state.storyFlags, state);
      if (node) {
        openModal(buildChoiceModalFromData(node, '跨天回旋镖暗线'));
        return;
      }
    }
    // 3. 抽取 32 个本作专属行业事件
    var indEv = pickIndustryEventForDay(day);
    if (indEv) {
      openModal(buildChoiceModalFromData(indEv, '市井行当事件'));
    }
    // 4. 固定节奏伴随豪客包锅大单（激励点4，仅在非冲突日且第4/9/14/19/24天）
    if ((day === 4 || day === 9 || day === 14 || day === 19 || day === 24) && state.vipOrderDay !== day) {
      openVipOrderModal();
    }
  }

  // ── 每日打烊与跨天流转 ────────────────────────────────────────────────────
  function finishDay() {
    if (state.ended) return;

    // 1. 隔夜鲜货损耗 + 老汤健康度自然消耗
    var dishes = AIGCUtils.C.DISHES;
    var spoiledCount = 0;
    for (var i = 0; i < dishes.length; i++) {
      var d = dishes[i];
      var cnt = state.stock[d.id] || 0;
      if (cnt >= 3 && Math.random() < d.spoilRate * 1.4) {
        var lost = Math.max(1, Math.floor(cnt * d.spoilRate));
        state.stock[d.id] = Math.max(0, cnt - lost);
        spoiledCount += lost;
      }
    }

    var brothDrop = state.day >= 12 ? 14 : 11;
    state.brothHealth = clamp(state.brothHealth - brothDrop, 0, 100);
    var sourWarning = false;
    if (state.brothHealth <= 15) {
      sourWarning = true;
      state.sourCount = (state.sourCount || 0) + 1;
      state.reputation = clamp(state.reputation - 7, 0, 100);
      state.brothHealth = 38; // 紧急抢救回底线，不死锁
    }

    // 第 25 天打烊直接进入第 25 天终局大考（评比）
    if (state.day >= AIGCUtils.C.MAX_DAYS) {
      var exam25 = AIGCUtils.IndustryData && AIGCUtils.IndustryData.SURVIVAL_EXAMS[25];
      if (exam25) {
        openModal(buildChoiceModalFromData(exam25, '第25天终局大考'));
      } else {
        enterEndingReport();
      }
      return;
    }

    var loc = getLocationObj(state.locationId);
    var rentCost = loc.rent;
    if (rentCost > 0) {
      state.funds = Math.max(0, state.funds - rentCost);
    }

    // 每日自动休息回血精力
    state.stamina = clamp(state.stamina + 42, 0, 100);

    // 零死档保护：银元见底且零库存时热心街坊预付定金
    var bailout = 0;
    if (state.funds < 25 && getTotalStockCount() === 0) {
      bailout = 180;
      state.funds += bailout;
    }

    var ledger = {
      type: 'daily_ledger',
      day: state.day,
      dayRevenue: state.dayRevenue,
      dayServed: state.dayServedCount,
      rentCost: rentCost,
      spoiledCount: spoiledCount,
      sourWarning: sourWarning,
      bailout: bailout,
      brothHealth: Math.round(state.brothHealth),
      aroma: computeAromaMult(state),
      nextCycleLabel: state.tomorrowCycle ? state.tomorrowCycle.label : '平稳期'
    };
    openModal(ledger);
    persistState();
  }

  function advanceToNextDay() {
    closeModal();
    if (state.day >= AIGCUtils.C.MAX_DAYS) {
      enterEndingReport();
      return;
    }
    state.day += 1;
    state.brothYears += 1;
    state.dayRevenue = 0;
    state.dayServedCount = 0;
    state.aromaBurstToday = false;
    state.dayTimeLeft = AIGCUtils.C.DAY_DURATION_SEC;
    state.todayCycle = state.tomorrowCycle;
    state.todayMarket = state.tomorrowMarket;
    state.tomorrowCycle = pickMarketCycle(state.day + 1);
    state.tomorrowMarket = rollMarketForDay(state.day + 1, state.tomorrowCycle);
    state.customers = [];
    spawnCustomer(0);
    spawnCustomer(1);
    if (state.reputation >= 65) spawnCustomer(2);

    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
    triggerDailyStoryOrEvent(state.day);
    persistState();
  }

  function enterEndingReport() {
    state.ended = true;
    var effAroma = computeAromaMult(state);
    var ending = AIGCUtils.EndingsData.evaluateEnding(state, effAroma, profile);
    state.endingResult = ending;

    if (profile) {
      profile.runsCompleted = (profile.runsCompleted || 0) + 1;
      profile.unlockedEndings = profile.unlockedEndings || {};
      profile.unlockedEndings[ending.id] = {
        unlockedAtDay: state.day,
        bestRev: Math.max((profile.unlockedEndings[ending.id] && profile.unlockedEndings[ending.id].bestRev) || 0, state.totalRevenue)
      };
    }
    persistState();

    var tierObj = getTierForRevenue(state.totalRevenue);
    var recap = AIGCUtils.EndingsData.buildCausalityRecap(state.storyFlags);
    state.modalQueue = [];
    state.modal = {
      type: 'ending_report',
      openedAt: state.elapsedSec,
      ending: ending,
      tierName: tierObj.name,
      tier: tierObj.tier,
      totalRevenue: state.totalRevenue,
      bestDaily: state.bestDailyRevenue,
      brothYears: state.brothYears,
      aroma: effAroma,
      reputation: Math.round(state.reputation),
      conscience: Math.round(state.conscience),
      servedCount: state.servedCount,
      arcsDone: AIGCUtils.EndingsData.countCompletedArcs(state.storyFlags),
      recap: recap
    };
    if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
  }

  function restartRun() {
    if (AIGCUtils.Storage) AIGCUtils.Storage.clearRun();
    state = createFreshRun();
    spawnCustomer(0);
    spawnCustomer(1);
    spawnCustomer(2);
    if (AIGCUtils.Audio) AIGCUtils.Audio.playUpgrade();
    showToast('第 ' + ((profile && profile.runsCompleted) ? (profile.runsCompleted + 1) : 1) + ' 局开张！图鉴与成就已保留！', '#FFD25A');
    persistState();
  }

  function setTab(tab) {
    markBtnPressed('tab_' + tab);
    if (state.ended || state.modal) return;
    state.activeTab = tab;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function setSpicePage(p) {
    if (state.ended || state.modal) return;
    state.spicePage = p;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function setCodexSubTab(sub) {
    if (state.ended || state.modal) return;
    state.codexSubTab = sub;
    if (AIGCUtils.Audio) AIGCUtils.Audio.playTap();
  }

  function toggleMute() {
    markBtnPressed('btn_mute');
    var m = !(AIGCUtils.Audio && AIGCUtils.Audio.isMuted());
    if (AIGCUtils.Audio) AIGCUtils.Audio.setMuted(m);
    if (profile) {
      profile.muted = m;
      AIGCUtils.Storage.saveProfile(profile);
    }
    showToast(m ? '已静音' : '音效已开启', '#DFC3A0');
  }

  function toggleRecord() {
    markBtnPressed('btn_record');
    if (!AIGCUtils.Platform) return;
    AIGCUtils.Platform.toggleRecord(function (ok, msg) {
      showToast(msg, ok ? '#FFD25A' : '#DFC3A0');
    });
  }

  function shareReport() {
    markBtnPressed('btn_share');
    if (!AIGCUtils.Platform || !state) return;
    var endTitle = (state.endingResult && state.endingResult.title) || '秘制老汤掌勺';
    AIGCUtils.Platform.share({
      title: '我用25天养出' + computeAromaMult(state).toFixed(1) + 'x百年老汤，荣获「' + endTitle + '」总营业额' + state.totalRevenue + '！',
      revenue: state.totalRevenue
    }, function (ok, msg) {
      showToast(msg, ok ? '#4CD48B' : '#DFC3A0');
    });
  }

  function publishHighlight() {
    markBtnPressed('btn_publish');
    if (!AIGCUtils.Platform) return;
    AIGCUtils.Platform.publishRecord(function (ok, msg) {
      showToast(msg, ok ? '#4CD48B' : '#DFC3A0');
    });
  }

  function addDesktopShortcut() {
    markBtnPressed('btn_shortcut');
    if (!AIGCUtils.Platform) return;
    AIGCUtils.Platform.addShortcut(function (ok, msg) {
      showToast(msg, ok ? '#4CD48B' : '#DFC3A0');
    });
  }

  function endDayNow() {
    markBtnPressed('btn_end_day');
    if (state.ended || state.modal) return;
    finishDay();
  }

  function checkShortcutDailyBonus() {
    if (!AIGCUtils.Platform || !profile) return;
    var stamp = todayStamp();
    if (AIGCUtils.Platform.isFromShortcut() && profile.shortcutBonusDate !== stamp) {
      profile.shortcutBonusDate = stamp;
      state.funds += 220;
      state.brothHealth = clamp(state.brothHealth + 15, 0, 100);
      showToast('桌面快捷回访礼包：+220 银元 · 老汤鲜度+15！', '#FFD25A');
      persistState();
    }
  }

  function init() {
    profile = AIGCUtils.Storage ? AIGCUtils.Storage.loadProfile() : {
      bestRevenue: 0, bestDaily: 0, bestTier: 1, bestBrothYears: 1, bestAroma: 1.0,
      muted: false, shortcutBonusDate: '', runsCompleted: 0,
      discoveredSpices: {}, discoveredDishes: {}, unlockedCrafts: {}, unlockedEndings: {}
    };
    if (AIGCUtils.Audio) AIGCUtils.Audio.setMuted(profile.muted);
    if (AIGCUtils.ArtSlots) AIGCUtils.ArtSlots.init();

    var saved = AIGCUtils.Storage ? AIGCUtils.Storage.loadRun() : null;
    state = createFreshRun();
    if (saved) {
      var copyKeys = [
        'day', 'funds', 'totalRevenue', 'dayRevenue', 'bestDailyRevenue',
        'servedCount', 'dayServedCount', 'brothYears', 'bonusAroma',
        'brothHealth', 'reputation', 'stamina', 'conscience', 'tier',
        'locationId', 'stock', 'spiceLevels', 'storyFlags', 'usedEventIds',
        'todayCycle', 'tomorrowCycle', 'todayMarket', 'tomorrowMarket',
        'aromaBurstToday', 'beefSecretUnlocked', 'intelUnlockedDay',
        'vipOrderDay', 'hospitalCount', 'sourCount'
      ];
      for (var i = 0; i < copyKeys.length; i++) {
        var k = copyKeys[i];
        if (saved[k] !== undefined) state[k] = saved[k];
      }
    }

    // 首屏开局前15秒零阻断弹窗：直接备齐3位馋嘴食客立即可捞卤出餐！
    spawnCustomer(0);
    spawnCustomer(1);
    spawnCustomer(2);

    if (AIGCUtils.Platform) {
      AIGCUtils.Platform.init({
        onPreviewRewarded: function (placement, onConfirm, onCancel) {
          state.modal = {
            type: 'reward_preview',
            openedAt: state.elapsedSec,
            placement: placement,
            onConfirm: onConfirm,
            onCancel: onCancel
          };
        },
        onHide: function () { persistState(); }
      });
    }

    checkShortcutDailyBonus();
  }

  function resolvePreviewReward(confirmed) {
    if (!state.modal || state.modal.type !== 'reward_preview') return;
    var m = state.modal;
    state.modal = null;
    if (confirmed && m.onConfirm) m.onConfirm();
    else if (!confirmed && m.onCancel) m.onCancel();
  }

  function update(dt) {
    if (!state) return;
    dt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    state.elapsedSec += dt;

    // 40ms 爽感微顿帧期间仅更新按键弹性与震动衰减
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      return;
    }

    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      if (state.shakeTimer <= 0) state.shakeMag = 0;
    }

    var bKeys = Object.keys(_btnPressScales);
    for (var bi = 0; bi < bKeys.length; bi++) {
      var bk = bKeys[bi];
      _btnPressScales[bk] += (1.0 - _btnPressScales[bk]) * Math.min(1, dt * 15);
      if (Math.abs(1.0 - _btnPressScales[bk]) < 0.004) delete _btnPressScales[bk];
    }

    if (state.potBounce > 0) {
      state.potBounce = Math.max(0, state.potBounce - dt * 4.5);
    }

    if (state.toast) {
      state.toast.life -= dt;
      if (state.toast.life <= 0) state.toast = null;
    }

    if (state.tierBanner) {
      state.tierBanner.life -= dt;
      if (state.tierBanner.life <= 0) state.tierBanner = null;
    }

    if (Math.random() < (state.aromaBurstToday ? 0.34 : 0.16)) {
      spawnSteamParticle();
    }

    for (var pi = state.particles.length - 1; pi >= 0; pi--) {
      var p = state.particles[pi];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(pi, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 200 * dt;
    }

    for (var fi = state.floats.length - 1; fi >= 0; fi--) {
      var f = state.floats[fi];
      f.life -= dt;
      if (f.life <= 0) {
        state.floats.splice(fi, 1);
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= 0.94;
    }

    if (state.ended || state.modal) return;

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // 日常顾客推进（口碑越高客流越快；口碑崩盘客流锐减）
    var loc = getLocationObj(state.locationId);
    var repSpeedFactor = state.reputation < 25 ? 1.85 : (state.reputation >= 75 ? 0.78 : 1.0);
    var interval = (state.aromaBurstToday ? loc.spawnInterval * 0.52 : loc.spawnInterval) * repSpeedFactor;
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnCustomer();
      state.spawnTimer = interval;
    }

    for (var ci = state.customers.length - 1; ci >= 0; ci--) {
      var c = state.customers[ci];
      c.enterAnim = Math.min(1, c.enterAnim + dt * 5.2);
      c.patience -= dt;
      if (c.patience <= 0) {
        state.customers.splice(ci, 1);
        state.reputation = clamp(state.reputation - 1, 0, 100);
      }
    }

    // 营业计时：前 30 秒绝不自动弹强阻断弹窗
    state.dayTimeLeft -= dt;
    if (state.dayTimeLeft <= 0) {
      if (state.elapsedSec < AIGCUtils.C.NO_POPUP_GRACE_SEC && state.day === 1) {
        state.dayTimeLeft = 6;
      } else {
        finishDay();
      }
    }
  }

  AIGCUtils.Game = {
    init: init,
    update: update,
    getState: function () { return state; },
    getProfile: function () { return profile; },
    computeAromaMult: function () { return state ? computeAromaMult(state) : 1.0; },
    computeEffectiveAroma: function () { return state ? computeEffectiveAroma(state) : 1.0; },
    isBottleneckBroken: function () { return isBottleneckBroken(state); },
    hasRoleSynergy: function () { return state ? hasRoleSynergy(state) : false; },
    getTierObj: function () { return state ? getTierForRevenue(state.totalRevenue) : AIGCUtils.C.TIERS[0]; },
    getLocationObj: getLocationObj,
    getDishObj: getDishObj,
    calcDishSellPrice: calcDishSellPrice,
    getSpiceNextCost: getSpiceNextCost,
    getBtnScale: getBtnScale,
    serveCustomerByIndex: serveCustomerByIndex,
    serveNextAvailable: serveNextAvailable,
    stirPot: stirPot,
    maintainBroth: maintainBroth,
    buyDish: buyDish,
    wholesaleDish: wholesaleDish,
    upgradeSpice: upgradeSpice,
    switchLocation: switchLocation,
    triggerBrothBurstReward: triggerBrothBurstReward,
    triggerMarketIntelReward: triggerMarketIntelReward,
    triggerBeefSecretReward: triggerBeefSecretReward,
    openVipOrderModal: openVipOrderModal,
    resolveVipOrder: resolveVipOrder,
    resolvePreviewReward: resolvePreviewReward,
    applyStoryChoice: applyStoryChoice,
    advanceToNextDay: advanceToNextDay,
    endDayNow: endDayNow,
    closeModal: closeModal,
    setTab: setTab,
    setSpicePage: setSpicePage,
    setCodexSubTab: setCodexSubTab,
    toggleMute: toggleMute,
    toggleRecord: toggleRecord,
    shareReport: shareReport,
    publishHighlight: publishHighlight,
    addDesktopShortcut: addDesktopShortcut,
    restartRun: restartRun,
    showToast: showToast
  };
})();
