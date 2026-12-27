(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var state = {
    phase: 'title', // title | market | cooking | summary | ending
    modal: null,    // null | banquet | upgrade | rewardPreview | story | boss | codex
    modalOpenTime: 0,
    codexTab: 'recipes', // recipes | arcs | endings
    paused: false,
    time: 0,
    sessionElapsed: 0,
    hitStop: 0,
    shake: 0,

    // 四维核心 + 持久化对局数据
    wallet: 220,
    totalRevenue: 0,
    bestDayRevenue: 0,
    currentDay: 1,
    maxTier: 1,
    dishesServedTotal: 0,
    reputation: 52, // 口碑 0..100
    freshness: 92,  // 鲜度 0..100
    energy: 95,     // 精力 0..100
    integrity: 65,  // 良心锅气度 0..100
    hospitalCount: 0,
    upgrades: { stove: 0, chef: 0, room: 0, cold: 0 },
    storyFlags: {},
    usedEventIds: [],
    muted: false,
    shortcutClaimDate: '',

    // 跨局图鉴与成就
    meta: {
      unlockedRecipes: ['egg_rice', 'spicy_chicken', 'braised_shrimp', 'dongpo_pork'],
      unlockedEndings: [],
      unlockedAchievements: [],
      runsCompleted: 0,
      bestCareerRevenue: 0
    },

    // 当日状态
    dayTimer: 8,
    dayDuration: 8,
    dayRevenue: 0,
    dayDishes: 0,
    dayCrits: 0,
    dayDoubled: false,
    marketDoubled: false,
    banquetShownToday: false,
    banquetReward: 0,
    activeBanquet: null,
    activeStory: null,     // 当前行业事件或暗线节点
    activeBoss: null,      // 当前5天生死考
    pendingBossAfterStory: false,
    teaRestedToday: false,
    endingResult: null,    // 终局战报对象

    // 备货与早市特价
    stock: { chicken: 2, shrimp: 2, pork: 2 },
    marketDeals: [],

    // 颠勺核心状态
    holdingWok: false,
    heat: 0,
    wokTilt: 0,
    wokBounce: 0,
    sizzleAccum: 0,
    combo: 0,
    maxComboToday: 0,
    masterChefTimer: 0,
    masterChefCookCD: 0,
    currentOrder: null,
    diners: [],

    // 视觉反馈
    particles: [],
    flyingCoins: [],
    floatingTexts: [],
    tierBanner: null,
    toast: null,
    btnPulse: {},

    // 本地 H5 预览激励确认层回调
    previewReward: null
  };

  function cfg() { return AIGCUtils.Config; }
  function indData() { return AIGCUtils.IndustryData; }
  function storyData() { return AIGCUtils.StoryData; }
  function endData() { return AIGCUtils.EndingsData; }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, Math.round(v)));
  }

  function persist() {
    AIGCUtils.Storage.save({
      wallet: state.wallet,
      totalRevenue: state.totalRevenue,
      bestDayRevenue: state.bestDayRevenue,
      currentDay: state.currentDay,
      maxTier: state.maxTier,
      dishesServedTotal: state.dishesServedTotal,
      reputation: state.reputation,
      freshness: state.freshness,
      energy: state.energy,
      integrity: state.integrity,
      hospitalCount: state.hospitalCount,
      stock: state.stock,
      upgrades: state.upgrades,
      storyFlags: state.storyFlags,
      usedEventIds: state.usedEventIds,
      muted: state.muted,
      shortcutClaimDate: state.shortcutClaimDate,
      totalPlaySec: state.sessionElapsed,
      meta: state.meta
    });
  }

  function showToast(msg) {
    state.toast = { text: msg, timer: 2.5, maxTimer: 2.5 };
  }

  function triggerBtnPulse(id) {
    state.btnPulse[id] = 1.0;
  }

  function unlockRecipe(recipeId) {
    if (!recipeId) return;
    if (state.meta.unlockedRecipes.indexOf(recipeId) === -1) {
      state.meta.unlockedRecipes.push(recipeId);
      checkAchievements();
      persist();
    }
  }

  function unlockAchievement(achId) {
    if (!achId) return;
    if (state.meta.unlockedAchievements.indexOf(achId) === -1) {
      state.meta.unlockedAchievements.push(achId);
      var list = endData().ACHIEVEMENTS;
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].id === achId) {
          showToast('达成成就【' + list[i].name + '】！');
          break;
        }
      }
    }
  }

  function checkAchievements() {
    if (state.dayCrits > 0) unlockAchievement('first_crit');
    if (state.maxComboToday >= 8) unlockAchievement('combo_8');
    if (state.maxTier >= 3) unlockAchievement('tier_3');
    if (state.maxTier >= 5) unlockAchievement('tier_5');
    if (state.storyFlags.exam5_passed) unlockAchievement('exam_5');
    if (state.storyFlags.wedding_legend || state.storyFlags.exam10_passed) unlockAchievement('wedding_hero');
    if (state.storyFlags.critic_featured) unlockAchievement('critic_headline');
    if (state.storyFlags.refused_premade && !state.storyFlags.used_premade) unlockAchievement('anti_premade');
    if (state.meta.unlockedRecipes.length >= 8) unlockAchievement('recipe_master');
  }

  function getDayConfig(dayNum) {
    var days = cfg().DAYS;
    var idx = Math.max(0, Math.min(days.length - 1, dayNum - 1));
    return days[idx];
  }

  function getTierForRevenue(rev) {
    var tiers = cfg().TIERS;
    var cur = tiers[0];
    for (var i = 0; i < tiers.length; i += 1) {
      if (rev >= tiers[i].unlockRevenue) cur = tiers[i];
    }
    return cur;
  }

  function getNextTier(tierNum) {
    var tiers = cfg().TIERS;
    for (var i = 0; i < tiers.length; i += 1) {
      if (tiers[i].tier === tierNum + 1) return tiers[i];
    }
    return null;
  }

  function getGoldenZone() {
    var stoveLv = state.upgrades.stove || 0;
    var low = Math.max(0.44, 0.55 - stoveLv * 0.018);
    var high = Math.min(0.89, 0.80 + stoveLv * 0.015);
    return { low: low, high: high };
  }

  function getUpgradeCost(upgId) {
    var list = cfg().UPGRADES;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === upgId) {
        var lv = state.upgrades[upgId] || 0;
        if (lv >= list[i].maxLevel) return -1;
        return Math.round(list[i].baseCost * Math.pow(list[i].costMul, lv));
      }
    }
    return -1;
  }

  function hasAffordableUpgrade() {
    var list = cfg().UPGRADES;
    for (var i = 0; i < list.length; i += 1) {
      var c = getUpgradeCost(list[i].id);
      if (c > 0 && state.wallet >= c) return true;
    }
    return false;
  }

  function spawnFloatText(x, y, text, color, size) {
    var offsetY = 0;
    for (var i = state.floatingTexts.length - 1; i >= 0; i -= 1) {
      var prev = state.floatingTexts[i];
      if (Math.abs(prev.x - x) < 70 && Math.abs(prev.y - (y - offsetY)) < 24) {
        offsetY += 24;
      }
    }
    state.floatingTexts.push({
      x: x, y: y - Math.min(72, offsetY), vy: -52,
      text: text,
      color: color || '#FFE17D',
      size: size || 20,
      life: 1.15, maxLife: 1.15
    });
  }

  function spawnSparks(x, y, count, palette) {
    var cols = palette || ['#FFE382', '#FFB82E', '#FF6B2B', '#FFF5E4'];
    for (var i = 0; i < count; i += 1) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 55 + Math.random() * 145;
      state.particles.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        g: 260,
        r: 2.5 + Math.random() * 4,
        color: cols[i % cols.length],
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85
      });
    }
  }

  function spawnConfetti(count) {
    var L = AIGCUtils.ScreenLayout.compute();
    var cols = ['#FFD95A', '#FF5733', '#2EB872', '#FFF5E4', '#FF9F2E'];
    for (var i = 0; i < count; i += 1) {
      state.particles.push({
        x: L.w * (0.15 + Math.random() * 0.7),
        y: L.stageRect.y + 20 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 190,
        vy: -80 - Math.random() * 160,
        g: 300,
        r: 4 + Math.random() * 4.5,
        color: cols[i % cols.length],
        life: 1.2 + Math.random() * 0.8,
        maxLife: 2.0
      });
    }
  }

  function spawnFlyingCoins(sx, sy, count) {
    var L = AIGCUtils.ScreenLayout.compute();
    var tx = L.walletBox.x + 28;
    var ty = L.walletBox.y + L.walletBox.h * 0.5;
    for (var i = 0; i < count; i += 1) {
      state.flyingCoins.push({
        sx: sx + (Math.random() - 0.5) * 44,
        sy: sy + (Math.random() - 0.5) * 24,
        cx: (sx + tx) * 0.5 + (Math.random() - 0.5) * 140,
        cy: Math.min(sy, ty) - 40 - Math.random() * 70,
        tx: tx, ty: ty,
        t: -i * 0.045,
        dur: 0.52 + Math.random() * 0.14
      });
    }
  }

  function addRevenue(amount, spawnX, spawnY, labelText) {
    var gain = Math.max(1, Math.round(amount));
    state.wallet += gain;
    state.totalRevenue += gain;
    state.dayRevenue += gain;
    if (state.dayRevenue > state.bestDayRevenue) state.bestDayRevenue = state.dayRevenue;
    if (state.totalRevenue > state.meta.bestCareerRevenue) state.meta.bestCareerRevenue = state.totalRevenue;

    var newTierObj = getTierForRevenue(state.totalRevenue);
    if (newTierObj.tier > state.maxTier) {
      state.maxTier = newTierObj.tier;
      state.tierBanner = {
        tier: newTierObj.tier,
        name: newTierObj.name,
        title: newTierObj.title,
        timer: 3.6,
        maxTimer: 3.6
      };
      // 升阶自动解锁对应招牌硬菜
      if (newTierObj.tier >= 2) unlockRecipe('chili_fish');
      if (newTierObj.tier >= 3) unlockRecipe('boiled_fish');
      if (newTierObj.tier >= 4) unlockRecipe('braised_abalone');
      if (newTierObj.tier >= 5) unlockRecipe('imperial_feast');

      AIGCUtils.Audio.playTierUp();
      AIGCUtils.Platform.vibrate('heavy');
      spawnConfetti(38);
      checkAchievements();
    }

    if (typeof spawnX === 'number' && typeof spawnY === 'number') {
      spawnFlyingCoins(spawnX, spawnY, Math.min(10, Math.max(3, Math.floor(gain / 45) + 3)));
      spawnFloatText(spawnX, spawnY - 22, labelText || ('+' + gain + ' 营业额'), '#FFE17D', 21);
    }
    persist();
  }

  function checkEnergyCollapse() {
    if (state.energy > 0) return;
    state.hospitalCount += 1;
    var medFee = Math.min(state.wallet, 120);
    state.wallet = Math.max(0, state.wallet - medFee);
    state.energy = 55;
    state.reputation = clamp(state.reputation - 5, 0, 100);
    state.shake = 10;
    AIGCUtils.Audio.playScorch();
    AIGCUtils.Platform.vibrate('heavy');
    showToast('老板精力透支进院挂水！扣医药费 ' + medFee + '，已休整恢复精力');
    persist();
  }

  function applyStatFx(fx) {
    if (!fx) return;
    if (typeof fx.wallet === 'number') {
      if (fx.wallet > 0) {
        addRevenue(fx.wallet);
      } else {
        state.wallet = Math.max(0, state.wallet + fx.wallet);
      }
    }
    if (typeof fx.revenue === 'number' && fx.revenue > 0) {
      var L = AIGCUtils.ScreenLayout.compute();
      addRevenue(fx.revenue, L.w * 0.5, L.stageRect.y + L.stageRect.h * 0.5, '营业额 +' + fx.revenue);
    }
    if (typeof fx.reputation === 'number') state.reputation = clamp(state.reputation + fx.reputation, 0, 100);
    if (typeof fx.freshness === 'number') state.freshness = clamp(state.freshness + fx.freshness, 0, 100);
    if (typeof fx.energy === 'number') state.energy = clamp(state.energy + fx.energy, 0, 100);
    if (typeof fx.integrity === 'number') state.integrity = clamp(state.integrity + fx.integrity, 0, 100);
    if (fx.stock && typeof fx.stock === 'object') {
      var keys = Object.keys(fx.stock);
      for (var i = 0; i < keys.length; i += 1) {
        var id = keys[i];
        state.stock[id] = Math.max(0, (state.stock[id] || 0) + fx.stock[id]);
      }
    }
    if (fx.setFlags && typeof fx.setFlags === 'object') {
      var fks = Object.keys(fx.setFlags);
      for (var j = 0; j < fks.length; j += 1) {
        state.storyFlags[fks[j]] = Boolean(fx.setFlags[fks[j]]);
      }
    }
    if (fx.unlockRecipe) unlockRecipe(fx.unlockRecipe);
    checkEnergyCollapse();
    checkAchievements();
    persist();
  }

  function generateMarketDeals() {
    var ings = cfg().INGREDIENTS;
    var discounts = [0.45, 0.55, 0.7];
    for (var i = discounts.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = discounts[i]; discounts[i] = discounts[j]; discounts[j] = tmp;
    }
    var labels = { '0.45': '4.5折抄底', '0.55': '5.5折特惠', '0.7': '7折鲜货' };
    state.marketDeals = [];
    for (var k = 0; k < ings.length; k += 1) {
      var ing = ings[k];
      var disc = discounts[k];
      var packCost = Math.max(12, Math.round(ing.baseCost * disc * 2.1));
      state.marketDeals.push({
        id: ing.id,
        name: ing.name,
        dishName: ing.dishName,
        artKey: ing.artKey,
        packQty: 3,
        packCost: packCost,
        sellPrice: ing.sellPrice,
        discountText: labels[String(disc)] || '今日特价',
        color: ing.color,
        accent: ing.accent
      });
    }
  }

  function seedDiners() {
    var tier = getTierForRevenue(state.totalRevenue);
    var repFactor = state.reputation < 25 ? -1 : (state.reputation >= 75 ? 1 : 0);
    var count = Math.max(1, Math.min(6, 2 + tier.tier + repFactor));
    state.diners = [];
    for (var i = 0; i < count; i += 1) {
      state.diners.push({
        slot: i,
        mood: state.reputation >= 50 ? 1.0 : 0.4,
        bobPhase: Math.random() * Math.PI * 2,
        eatTimer: 0,
        hatColor: ['#E06D3B', '#3E8EDE', '#2EB872', '#D94B6A', '#E6A832', '#9B5DE5'][i % 6]
      });
    }
  }

  function pickNextOrder() {
    var ings = cfg().INGREDIENTS;
    var stocked = [];
    for (var i = 0; i < ings.length; i += 1) {
      if ((state.stock[ings[i].id] || 0) > 0) stocked.push(ings[i]);
    }
    var chosen = stocked.length > 0
      ? stocked[Math.floor(Math.random() * stocked.length)]
      : cfg().FALLBACK_DISH;
    var dinerIdx = state.diners.length > 0 ? Math.floor(Math.random() * state.diners.length) : 0;
    state.currentOrder = {
      id: chosen.id,
      name: chosen.name,
      dishName: chosen.dishName,
      artKey: chosen.artKey,
      recipeId: chosen.recipeId,
      sellPrice: chosen.sellPrice,
      color: chosen.color,
      accent: chosen.accent,
      isFallback: stocked.length === 0,
      dinerIdx: dinerIdx
    };
  }

  function startMarketPhase() {
    var dcfg = getDayConfig(state.currentDay);
    state.phase = 'market';
    state.modal = null;
    state.dayDuration = dcfg.marketDuration;
    state.dayTimer = dcfg.marketDuration;
    state.dayRevenue = 0;
    state.dayDishes = 0;
    state.dayCrits = 0;
    state.dayDoubled = false;
    state.marketDoubled = false;
    state.banquetShownToday = false;
    state.teaRestedToday = false;
    state.holdingWok = false;
    state.heat = 0;
    state.combo = 0;
    state.maxComboToday = 0;
    generateMarketDeals();
    seedDiners();
    AIGCUtils.Platform.startHighlightRecord();
  }

  function startCookingPhase() {
    var dcfg = getDayConfig(state.currentDay);
    var totalStock = (state.stock.chicken || 0) + (state.stock.shrimp || 0) + (state.stock.pork || 0);
    if (totalStock === 0 && state.currentDay === 1) {
      state.stock.chicken = 2;
      state.stock.shrimp = 2;
      state.stock.pork = 2;
      showToast('开张赠起手鲜货，长按猛火颠勺开炒！');
    }
    state.phase = 'cooking';
    state.modal = null;
    state.dayDuration = dcfg.shiftDuration;
    state.dayTimer = dcfg.shiftDuration;
    state.holdingWok = false;
    state.heat = 0.08;
    pickNextOrder();
    seedDiners();
    AIGCUtils.Audio.playSizzle();
  }

  function pickIndustryEventForDay(day) {
    var list = indData().INDUSTRY_EVENTS;
    var candidates = [];
    for (var i = 0; i < list.length; i += 1) {
      var ev = list[i];
      if (day >= ev.minDay && day <= ev.maxDay && state.usedEventIds.indexOf(ev.id) === -1) {
        candidates.push(ev);
      }
    }
    if (candidates.length === 0) {
      for (var j = 0; j < list.length; j += 1) {
        if (state.usedEventIds.indexOf(list[j].id) === -1) candidates.push(list[j]);
      }
    }
    if (candidates.length === 0) candidates = list;
    var picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (state.usedEventIds.indexOf(picked.id) === -1) {
      state.usedEventIds.push(picked.id);
    }
    return {
      id: picked.id,
      speaker: picked.speaker,
      mood: picked.mood,
      arcBadge: '第' + day + '天 · 市井奇遇',
      title: picked.title,
      desc: picked.desc,
      choices: picked.choices,
      isArc: false
    };
  }

  function finishCookingShift() {
    state.holdingWok = false;
    state.heat = 0;

    var bossExam = indData().BOSS_EXAMS[state.currentDay] || null;
    var storyNode = storyData().getStoryNodeForDay(state.currentDay, state.storyFlags);

    // Day 10 同时有暗线2第2幕和20桌婚宴大考，先演暗线再衔接大考！
    if (storyNode && bossExam) {
      state.activeStory = storyNode;
      state.activeStory.isArc = true;
      state.pendingBossAfterStory = true;
      AIGCUtils.Audio.playStoryBell();
      openModal('story');
      return;
    }
    if (bossExam) {
      state.activeBoss = bossExam;
      AIGCUtils.Audio.playBossAlarm();
      openModal('boss');
      return;
    }
    if (storyNode) {
      state.activeStory = storyNode;
      state.activeStory.isArc = true;
      state.pendingBossAfterStory = false;
      AIGCUtils.Audio.playStoryBell();
      openModal('story');
      return;
    }

    // 普通营业日：从34个行业事件库抽取一条真实中餐馆奇遇
    state.activeStory = pickIndustryEventForDay(state.currentDay);
    state.pendingBossAfterStory = false;
    AIGCUtils.Audio.playStoryBell();
    openModal('story');
  }

  function chooseStoryOption(index) {
    if (state.modal !== 'story' || !state.activeStory) return;
    var opt = state.activeStory.choices[index];
    if (!opt) return;
    AIGCUtils.Audio.playTap();
    applyStatFx(opt.fx);
    if (opt.toast) showToast(opt.toast);
    var goBoss = state.pendingBossAfterStory;
    state.activeStory = null;
    state.pendingBossAfterStory = false;
    closeModal();

    if (goBoss && indData().BOSS_EXAMS[state.currentDay]) {
      state.activeBoss = indData().BOSS_EXAMS[state.currentDay];
      AIGCUtils.Audio.playBossAlarm();
      openModal('boss');
      return;
    }
    enterSummaryPhase();
  }

  function chooseBossOption(index) {
    if (state.modal !== 'boss' || !state.activeBoss) return;
    var opt = state.activeBoss.choices[index];
    if (!opt) return;
    AIGCUtils.Audio.playTap();
    var res = opt.onApply(state) || {};
    if (res.revenueBonus && res.revenueBonus > 0) {
      var L = AIGCUtils.ScreenLayout.compute();
      addRevenue(res.revenueBonus, L.w * 0.5, L.stageRect.y + L.stageRect.h * 0.5, '大考入账 +' + res.revenueBonus);
    }
    if (res.unlockRecipe) unlockRecipe(res.unlockRecipe);
    if (res.toast) showToast(res.toast);
    checkEnergyCollapse();
    checkAchievements();
    state.activeBoss = null;
    closeModal();

    if (res.finishCareer || state.currentDay >= cfg().TOTAL_DAYS) {
      enterEndingPhase(false);
    } else {
      enterSummaryPhase();
    }
  }

  function enterSummaryPhase() {
    // 若口碑彻底崩盘且资金枯竭，提前进入警醒复盘结局
    if (state.reputation <= 10 && state.wallet < 20 && state.currentDay >= 6) {
      enterEndingPhase(true);
      return;
    }
    state.phase = 'summary';
    state.modal = null;
    state.modalOpenTime = state.time;
    state.holdingWok = false;
    state.heat = 0;
    if (state.dayRevenue > state.bestDayRevenue) state.bestDayRevenue = state.dayRevenue;
    persist();
    AIGCUtils.Audio.playCoin();
  }

  function enterEndingPhase(forcedBankrupt) {
    var ending = endData().evaluateEnding(state, forcedBankrupt);
    state.endingResult = {
      ending: ending,
      recap: endData().buildArcRecap(state.storyFlags),
      stats: getCareerStats()
    };
    if (state.meta.unlockedEndings.indexOf(ending.id) === -1) {
      state.meta.unlockedEndings.push(ending.id);
    }
    if (ending.id === 'mythic_god') {
      unlockAchievement('mythic_clear');
    }
    state.meta.runsCompleted += 1;
    if (state.totalRevenue > state.meta.bestCareerRevenue) {
      state.meta.bestCareerRevenue = state.totalRevenue;
    }
    checkAchievements();
    state.phase = 'ending';
    state.modal = null;
    state.modalOpenTime = state.time;
    persist();
    AIGCUtils.Audio.playEndingFanfare();
    spawnConfetti(50);
  }

  function startNewCareer() {
    var keepMeta = state.meta;
    var keepMuted = state.muted;
    var keepShortcut = state.shortcutClaimDate;
    var fresh = AIGCUtils.Storage.defaultRun();
    state.wallet = fresh.wallet;
    state.totalRevenue = 0;
    state.bestDayRevenue = 0;
    state.currentDay = 1;
    state.maxTier = 1;
    state.dishesServedTotal = 0;
    state.reputation = fresh.reputation;
    state.freshness = fresh.freshness;
    state.energy = fresh.energy;
    state.integrity = fresh.integrity;
    state.hospitalCount = 0;
    state.stock = { chicken: 2, shrimp: 2, pork: 2 };
    state.upgrades = { stove: 0, chef: 0, room: 0, cold: 0 };
    state.storyFlags = {};
    state.usedEventIds = [];
    state.endingResult = null;
    state.meta = keepMeta;
    state.muted = keepMuted;
    state.shortcutClaimDate = keepShortcut;
    persist();
    startMarketPhase();
  }

  function openModal(name) {
    state.modal = name;
    state.modalOpenTime = state.time;
    state.holdingWok = false;
  }

  function closeModal() {
    state.modal = null;
    state.previewReward = null;
  }

  function setCodexTab(tab) {
    state.codexTab = tab;
  }

  function isDeclineReady() {
    return (state.time - state.modalOpenTime) >= cfg().DECLINE_DELAY_SEC;
  }

  function buyIngredient(index) {
    if (state.phase !== 'market' || state.modal) return;
    var deal = state.marketDeals[index];
    if (!deal) return;
    if (state.wallet < deal.packCost) {
      showToast('流动资金不足，可直接开火或特价双倍进货！');
      AIGCUtils.Audio.playScorch();
      return;
    }
    state.wallet -= deal.packCost;
    state.stock[deal.id] = (state.stock[deal.id] || 0) + deal.packQty;
    state.freshness = clamp(state.freshness + 9, 0, 100);
    triggerBtnPulse('market_' + index);
    AIGCUtils.Audio.playBuy();
    AIGCUtils.Platform.vibrate('light');
    var L = AIGCUtils.ScreenLayout.compute();
    var r = L.marketCards[index];
    spawnFloatText(r.x + r.w * 0.5, r.y + 18, '+' + deal.packQty + '份 鲜度↑', '#6CF2A5', 15);
    spawnSparks(r.x + r.w * 0.5, r.y + r.h * 0.4, 8, ['#6CF2A5', '#FFE17D', '#FFF5E4']);
    persist();
  }

  function drinkHerbalTea() {
    if (state.phase !== 'summary' || state.modal) return;
    if (state.teaRestedToday) {
      showToast('今晚已喝过老参茶，养足精神明日再战！');
      return;
    }
    if (state.wallet < 45) {
      showToast('流动资金不足45，自然休整也能回精力！');
      return;
    }
    state.wallet -= 45;
    state.energy = clamp(state.energy + 24, 0, 100);
    state.teaRestedToday = true;
    AIGCUtils.Audio.playBuy();
    showToast('喝了碗老火参茶，老板精力大幅恢复 +24！');
    persist();
  }

  function requestIncentive(placementKey, onGrant, onCancelExtra) {
    var meta = cfg().INCENTIVES[placementKey];
    if (!meta) return;

    var doGrant = function () {
      if (onGrant) onGrant();
      persist();
    };
    var doCancel = function () {
      showToast('已中途取消，未发放本次权益');
      if (onCancelExtra) onCancelExtra();
    };

    if (AIGCUtils.Platform.isKwaiRuntime()) {
      AIGCUtils.Platform.triggerRewarded(doGrant, doCancel);
    } else {
      state.previewReward = {
        placementKey: placementKey,
        title: meta.title,
        desc: meta.desc,
        onConfirm: function () {
          closeModal();
          AIGCUtils.Platform.triggerRewarded(doGrant, doCancel);
        },
        onCancel: function () {
          closeModal();
          doCancel();
        }
      };
      openModal('rewardPreview');
    }
  }

  function triggerMarketDouble() {
    if (state.phase !== 'market' || state.modal) return;
    if (state.marketDoubled) {
      showToast('本场抄底双倍进货已领取！');
      return;
    }
    triggerBtnPulse('marketDouble');
    requestIncentive('market_double', function () {
      state.marketDoubled = true;
      var ings = cfg().INGREDIENTS;
      for (var i = 0; i < ings.length; i += 1) {
        var id = ings[i].id;
        state.stock[id] = Math.max(4, (state.stock[id] || 0) * 2 + 2);
      }
      state.freshness = 100;
      AIGCUtils.Audio.playTierUp();
      AIGCUtils.Platform.vibrate('medium');
      showToast('特价鲜货全线翻倍，鲜度瞬间补满 100%！');
      spawnConfetti(22);
    });
  }

  function triggerMasterChef() {
    if (state.phase !== 'cooking' || state.modal) return;
    triggerBtnPulse('masterChef');
    requestIncentive('master_chef', function () {
      state.masterChefTimer = 60;
      state.masterChefCookCD = 0.25;
      AIGCUtils.Audio.playTierUp();
      AIGCUtils.Platform.vibrate('medium');
      showToast('特级大厨顶班60秒！自动黄金锅气且零耗精力');
      spawnConfetti(20);
    });
  }

  function triggerBanquetOrder() {
    var bq = state.activeBanquet || cfg().BANQUETS[0];
    var reward = state.banquetReward || bq.baseReward;
    triggerBtnPulse('banquetAccept');
    requestIncentive('banquet_order', function () {
      state.modal = null;
      var L = AIGCUtils.ScreenLayout.compute();
      state.reputation = clamp(state.reputation + 6, 0, 100);
      addRevenue(reward, L.w * 0.5, L.stageRect.y + L.stageRect.h * 0.5, '喜宴大单 +' + reward + '!');
      AIGCUtils.Audio.playTierUp();
      AIGCUtils.Platform.vibrate('heavy');
      showToast('20桌硬菜全席交付！营业额 +' + reward + ' 口碑 +6');
      spawnConfetti(34);
    });
  }

  function triggerDoubleSettlement() {
    if (state.phase !== 'summary' || state.modal) return;
    if (state.dayDoubled) {
      showToast('今日流水已双倍结算！');
      return;
    }
    triggerBtnPulse('doubleSettle');
    var bonus = Math.max(150, state.dayRevenue);
    requestIncentive('double_settlement', function () {
      state.dayDoubled = true;
      var L = AIGCUtils.ScreenLayout.compute();
      addRevenue(bonus, L.w * 0.5, L.h * 0.45, '双倍结算 +' + bonus + '!');
      AIGCUtils.Audio.playTierUp();
      AIGCUtils.Platform.vibrate('heavy');
      showToast('今日营业额已完整双倍入账！');
      spawnConfetti(28);
    });
  }

  function buyUpgrade(upgId) {
    var cost = getUpgradeCost(upgId);
    if (cost < 0) {
      showToast('该项设施已升至满级！');
      return;
    }
    if (state.wallet < cost) {
      showToast('流动资金不足，多颠两勺再来升级！');
      AIGCUtils.Audio.playScorch();
      return;
    }
    state.wallet -= cost;
    state.upgrades[upgId] = (state.upgrades[upgId] || 0) + 1;
    if (upgId === 'cold') state.freshness = clamp(state.freshness + 12, 0, 100);
    if (upgId === 'room') state.reputation = clamp(state.reputation + 4, 0, 100);
    triggerBtnPulse('upg_' + upgId);
    AIGCUtils.Audio.playBuy();
    AIGCUtils.Platform.vibrate('medium');
    showToast('后厨升级成功！门店实力与翻台效益提升');
    persist();
  }

  function releaseWokServe(forceGolden) {
    if (state.phase !== 'cooking' || !state.currentOrder) return;
    var order = state.currentOrder;
    var zone = getGoldenZone();
    var isCrit = Boolean(forceGolden) || (state.heat >= zone.low && state.heat <= zone.high);
    var isScorch = !forceGolden && state.heat > zone.high;

    if (!order.isFallback && (state.stock[order.id] || 0) > 0) {
      state.stock[order.id] -= 1;
    }
    if (order.recipeId) unlockRecipe(order.recipeId);

    // 四维数值影响收益与状态
    var chefMul = 1 + (state.upgrades.chef || 0) * 0.20;
    var roomBonus = (state.upgrades.room || 0) * 22;
    var tierMul = getTierForRevenue(state.totalRevenue).tipBonus;
    var repMul = state.reputation < 25 ? 0.72 : (state.reputation >= 80 ? 1.25 : 1.0);
    var freshMul = state.freshness < 30 ? 0.78 : (state.freshness >= 80 ? 1.12 : 1.0);
    var recipeBonus = 1 + Math.min(0.36, state.meta.unlockedRecipes.length * 0.03);
    var qualityMul = isCrit ? 2.0 : (isScorch ? 0.65 : 1.05);

    if (isCrit) {
      state.combo += 1;
      if (state.combo > state.maxComboToday) state.maxComboToday = state.combo;
      state.dayCrits += 1;
      state.reputation = clamp(state.reputation + 1, 0, 100);
    } else if (isScorch) {
      state.combo = 0;
      state.reputation = clamp(state.reputation - 1, 0, 100);
    }

    // 非特级大厨代班时每次颠勺轻耗2点精力
    if (!forceGolden) {
      state.energy = clamp(state.energy - 2, 0, 100);
      checkEnergyCollapse();
    }

    var comboMul = 1 + Math.min(1.25, state.combo * 0.12);
    var payout = Math.round((order.sellPrice * chefMul * tierMul * repMul * freshMul * recipeBonus + roomBonus) * qualityMul * comboMul);

    state.dayDishes += 1;
    state.dishesServedTotal += 1;
    state.wokBounce = 1.0;

    var L = AIGCUtils.ScreenLayout.compute();
    var wx = L.wokArea.cx;
    var wy = L.wokArea.cy - 22;

    if (isCrit) {
      state.hitStop = cfg().HIT_STOP_SEC;
      state.shake = 7;
      AIGCUtils.Audio.playServe(true, state.combo);
      AIGCUtils.Platform.vibrate('medium');
      spawnSparks(wx, wy, 20, ['#FFE382', '#FFB82E', '#FF5733', '#FFF5E4']);
      addRevenue(payout, wx, wy, '爆香暴击 +' + payout + (state.combo >= 2 ? (' ×' + state.combo) : ''));
    } else if (isScorch) {
      state.shake = 3;
      AIGCUtils.Audio.playScorch();
      spawnSparks(wx, wy, 7, ['#A8988E', '#756862', '#FFB82E']);
      addRevenue(payout, wx, wy, '火候偏大 +' + payout);
    } else {
      AIGCUtils.Audio.playServe(false, state.combo);
      AIGCUtils.Platform.vibrate('light');
      spawnSparks(wx, wy, 10, ['#FFE382', '#6CF2A5', '#FFF5E4']);
      addRevenue(payout, wx, wy, order.dishName + ' +' + payout);
    }

    if (state.diners[order.dinerIdx]) state.diners[order.dinerIdx].eatTimer = 1.6;
    checkAchievements();
    state.heat = 0.06;
    pickNextOrder();
  }

  function trySpawnBanquet() {
    if (state.banquetShownToday || state.modal) return;
    // 红线：前30秒绝不弹强阻断弹窗！
    if (state.sessionElapsed < cfg().FIRST_30S_GUARD) return;
    if (state.dayTimer > state.dayDuration * 0.62 || state.dayTimer < 5) return;

    state.banquetShownToday = true;
    var list = cfg().BANQUETS;
    var idx = (state.currentDay - 1) % list.length;
    var bq = list[idx];
    var tier = getTierForRevenue(state.totalRevenue);
    var nextTier = getNextTier(tier.tier);
    var dynamicReward = Math.round(bq.baseReward * (1 + (state.currentDay - 1) * 0.14));
    if (nextTier) {
      var gap = Math.max(0, nextTier.unlockRevenue - state.totalRevenue);
      if (gap > 0 && gap < dynamicReward * 1.35) {
        dynamicReward = Math.max(dynamicReward, gap + 120);
      }
    }
    state.activeBanquet = bq;
    state.banquetReward = dynamicReward;
    AIGCUtils.Audio.playBanquetGong();
    openModal('banquet');
  }

  function getCareerStats() {
    var tierObj = getTierForRevenue(state.totalRevenue);
    var critRate = state.dayDishes > 0 ? Math.round((state.dayCrits / state.dayDishes) * 100) : 0;
    var beatPct = Math.min(99, Math.max(52, Math.round(54 + Math.log(Math.max(10, state.totalRevenue + 50)) * 4.1)));
    return {
      day: state.currentDay,
      dayRevenue: state.dayRevenue,
      totalRevenue: state.totalRevenue,
      bestDayRevenue: state.bestDayRevenue,
      dayDishes: state.dayDishes,
      critRate: critRate,
      tier: tierObj.tier,
      tierName: tierObj.name,
      title: tierObj.title,
      reputation: state.reputation,
      freshness: state.freshness,
      energy: state.energy,
      integrity: state.integrity,
      beatPct: beatPct
    };
  }

  function nextDay() {
    if (state.currentDay >= cfg().TOTAL_DAYS) {
      enterEndingPhase(false);
      return;
    }
    state.currentDay += 1;
    // 隔夜鲜度折损（受冷链柜升级保护）与精力自然恢复（受帮厨升级加成）
    var decay = Math.max(3, 12 - (state.upgrades.cold || 0) * 2);
    state.freshness = clamp(state.freshness - decay, 10, 100);
    if (state.freshness < 32) {
      // 鲜度偏低导致少量隔夜损耗
      if (state.stock.shrimp > 0) state.stock.shrimp -= 1;
      showToast('隔夜鲜度偏低损耗了1份河虾，记得早市补鲜或升冷链！');
    }
    var restGain = 18 + (state.upgrades.chef || 0) * 4;
    state.energy = clamp(state.energy + restGain, 15, 100);
    persist();
    startMarketPhase();
  }

  function toggleMute() {
    state.muted = !state.muted;
    AIGCUtils.Audio.setMuted(state.muted);
    triggerBtnPulse('mute');
    persist();
  }

  function setHoldingWok(holding) {
    if (state.phase !== 'cooking' || state.modal) {
      state.holdingWok = false;
      return;
    }
    if (holding && !state.holdingWok) {
      state.holdingWok = true;
      AIGCUtils.Audio.playSizzle();
      triggerBtnPulse('hold');
    } else if (!holding && state.holdingWok) {
      state.holdingWok = false;
      if (state.heat >= 0.14) {
        releaseWokServe(false);
      }
    }
  }

  function update(dt) {
    if (state.paused) return;
    var clampedDt = Math.min(0.05, Math.max(0.001, dt));
    state.time += clampedDt;

    if (state.phase === 'market' || state.phase === 'cooking') {
      state.sessionElapsed += clampedDt;
    }

    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, state.hitStop - clampedDt);
      return;
    }

    if (state.shake > 0) state.shake = Math.max(0, state.shake - clampedDt * 28);
    if (state.wokBounce > 0) state.wokBounce = Math.max(0, state.wokBounce - clampedDt * 4.5);

    var pulseKeys = Object.keys(state.btnPulse);
    for (var pk = 0; pk < pulseKeys.length; pk += 1) {
      state.btnPulse[pulseKeys[pk]] = Math.max(0, state.btnPulse[pulseKeys[pk]] - clampedDt * 5.2);
    }

    if (state.toast) {
      state.toast.timer -= clampedDt;
      if (state.toast.timer <= 0) state.toast = null;
    }
    if (state.tierBanner) {
      state.tierBanner.timer -= clampedDt;
      if (state.tierBanner.timer <= 0) state.tierBanner = null;
    }

    for (var i = state.particles.length - 1; i >= 0; i -= 1) {
      var p = state.particles[i];
      p.life -= clampedDt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
      } else {
        p.vy += p.g * clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
      }
    }

    for (var c = state.flyingCoins.length - 1; c >= 0; c -= 1) {
      var fc = state.flyingCoins[c];
      fc.t += clampedDt / fc.dur;
      if (fc.t >= 1) {
        state.flyingCoins.splice(c, 1);
        triggerBtnPulse('wallet');
      }
    }

    for (var f = state.floatingTexts.length - 1; f >= 0; f -= 1) {
      var ft = state.floatingTexts[f];
      ft.life -= clampedDt;
      ft.y += ft.vy * clampedDt;
      ft.vy *= 0.96;
      if (ft.life <= 0) state.floatingTexts.splice(f, 1);
    }

    for (var dn = 0; dn < state.diners.length; dn += 1) {
      state.diners[dn].bobPhase += clampedDt * 3.4;
      if (state.diners[dn].eatTimer > 0) {
        state.diners[dn].eatTimer = Math.max(0, state.diners[dn].eatTimer - clampedDt);
      }
    }

    if (state.modal) return;

    if (state.phase === 'market') {
      state.dayTimer -= clampedDt;
      if (state.dayTimer <= 0) startCookingPhase();
      return;
    }

    if (state.phase === 'cooking') {
      state.dayTimer -= clampedDt;
      trySpawnBanquet();

      if (state.masterChefTimer > 0) {
        state.masterChefTimer = Math.max(0, state.masterChefTimer - clampedDt);
        state.masterChefCookCD -= clampedDt;
        var zone = getGoldenZone();
        state.heat = zone.low + (zone.high - zone.low) * (0.5 + 0.35 * Math.sin(state.time * 7));
        state.wokTilt = Math.sin(state.time * 16) * 0.14;
        if (state.masterChefCookCD <= 0) {
          releaseWokServe(true);
          state.masterChefCookCD = Math.max(0.85, 1.3 - (state.upgrades.room || 0) * 0.08);
        }
      } else if (state.holdingWok) {
        var stoveLv = state.upgrades.stove || 0;
        var riseSpeed = Math.max(0.48, 0.66 - stoveLv * 0.028);
        state.heat = Math.min(1.0, state.heat + riseSpeed * clampedDt);
        state.wokTilt = Math.sin(state.time * 22) * 0.15;
        state.sizzleAccum += clampedDt;
        if (state.sizzleAccum >= 0.24) {
          state.sizzleAccum = 0;
          AIGCUtils.Audio.playSizzle();
          var L = AIGCUtils.ScreenLayout.compute();
          spawnSparks(L.wokArea.cx + (Math.random() - 0.5) * 70, L.wokArea.cy - 10, 3, ['#FFE382', '#FF6B2B']);
        }
        if (state.heat >= 1.0) {
          state.holdingWok = false;
          releaseWokServe(false);
        }
      } else {
        state.heat = Math.max(0.05, state.heat - 0.9 * clampedDt);
        state.wokTilt *= 0.85;
      }

      if (state.dayTimer <= 0) {
        finishCookingShift();
      }
    }
  }

  function init() {
    var saved = AIGCUtils.Storage.load();
    state.wallet = saved.wallet;
    state.totalRevenue = saved.totalRevenue;
    state.bestDayRevenue = saved.bestDayRevenue;
    state.currentDay = saved.currentDay;
    state.maxTier = saved.maxTier;
    state.dishesServedTotal = saved.dishesServedTotal;
    state.reputation = saved.reputation;
    state.freshness = saved.freshness;
    state.energy = saved.energy;
    state.integrity = saved.integrity;
    state.hospitalCount = saved.hospitalCount;
    state.stock = saved.stock;
    state.upgrades = saved.upgrades;
    state.storyFlags = saved.storyFlags;
    state.usedEventIds = saved.usedEventIds;
    state.muted = saved.muted;
    state.shortcutClaimDate = saved.shortcutClaimDate;
    state.meta = saved.meta;

    AIGCUtils.Audio.setMuted(state.muted);
    AIGCUtils.Platform.setToastHandler(showToast);
    AIGCUtils.Platform.initPlatform(
      function () {
        state.paused = true;
        state.holdingWok = false;
        AIGCUtils.Audio.pauseAll();
      },
      function () {
        state.paused = false;
        AIGCUtils.Audio.resumeAll();
      }
    );

    if (AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.preload) {
      AIGCUtils.ArtSlots.preload();
    }

    var shortcutGift = AIGCUtils.Platform.checkShortcutDailyBonus(saved);
    if (shortcutGift > 0) {
      state.shortcutClaimDate = saved.shortcutClaimDate;
      state.wallet += shortcutGift;
      persist();
      showToast('桌面回访礼包 +' + shortcutGift + ' 启动资金！');
    }

    seedDiners();

    // 自动化端到端验收句柄（只读状态 + 安全推进接口，不破坏真实游玩）
    window.__CORNER_INSPECT = {
      getState: function () {
        return {
          phase: state.phase,
          modal: state.modal,
          codexTab: state.codexTab,
          day: state.currentDay,
          wallet: state.wallet,
          totalRevenue: state.totalRevenue,
          dayRevenue: state.dayRevenue,
          dayDishes: state.dayDishes,
          dayCrits: state.dayCrits,
          maxTier: state.maxTier,
          reputation: state.reputation,
          freshness: state.freshness,
          energy: state.energy,
          integrity: state.integrity,
          heat: state.heat,
          combo: state.combo,
          masterChefTimer: state.masterChefTimer,
          sessionElapsed: state.sessionElapsed,
          stock: { chicken: state.stock.chicken, shrimp: state.stock.shrimp, pork: state.stock.pork },
          upgrades: { stove: state.upgrades.stove, chef: state.upgrades.chef, room: state.upgrades.room, cold: state.upgrades.cold },
          storyFlags: Object.assign({}, state.storyFlags),
          activeStoryId: state.activeStory ? state.activeStory.id : null,
          activeStoryTitle: state.activeStory ? state.activeStory.title : null,
          activeBossDay: state.activeBoss ? state.activeBoss.day : null,
          endingId: state.endingResult ? state.endingResult.ending.id : null,
          endingTitle: state.endingResult ? state.endingResult.ending.title : null,
          meta: {
            recipes: state.meta.unlockedRecipes.length,
            endings: state.meta.unlockedEndings.length,
            achievements: state.meta.unlockedAchievements.length,
            runsCompleted: state.meta.runsCompleted
          },
          dayDoubled: state.dayDoubled,
          marketDoubled: state.marketDoubled,
          isDeclineReady: isDeclineReady(),
          counts: {
            industryEvents: indData().INDUSTRY_EVENTS.length,
            storyArcs: storyData().STORY_ARCS.length,
            storyNodes: storyData().STORY_NODES.length,
            bossExams: Object.keys(indData().BOSS_EXAMS).length,
            endings: endData().ENDINGS.length,
            recipes: indData().RECIPES.length,
            achievements: endData().ACHIEVEMENTS.length
          }
        };
      },
      getLayout: function () {
        return AIGCUtils.ScreenLayout.compute();
      },
      getModalRects: function () {
        return AIGCUtils.Render ? AIGCUtils.Render.getModalRects() : {};
      },
      advanceSessionTime: function (sec) {
        state.sessionElapsed += sec;
        state.time += sec;
      },
      triggerBanquetTest: function () {
        if (state.sessionElapsed < cfg().FIRST_30S_GUARD) return false;
        state.banquetShownToday = false;
        state.dayTimer = state.dayDuration * 0.45;
        trySpawnBanquet();
        return state.modal === 'banquet';
      },
      finishCookingNow: function () {
        if (state.phase === 'cooking' && !state.modal) finishCookingShift();
      },
      setHeatForTest: function (h) {
        state.heat = h;
      },
      serveGoldenForTest: function () {
        if (state.phase === 'cooking' && !state.modal) releaseWokServe(true);
      },
      resetFreshRun: function () {
        startNewCareer();
      }
    };
  }

  AIGCUtils.Game = {
    state: state,
    init: init,
    update: update,
    startMarketPhase: startMarketPhase,
    startCookingPhase: startCookingPhase,
    finishCookingShift: finishCookingShift,
    chooseStoryOption: chooseStoryOption,
    chooseBossOption: chooseBossOption,
    drinkHerbalTea: drinkHerbalTea,
    nextDay: nextDay,
    startNewCareer: startNewCareer,
    buyIngredient: buyIngredient,
    buyUpgrade: buyUpgrade,
    getUpgradeCost: getUpgradeCost,
    hasAffordableUpgrade: hasAffordableUpgrade,
    getTierForRevenue: getTierForRevenue,
    getNextTier: getNextTier,
    getGoldenZone: getGoldenZone,
    getDayConfig: getDayConfig,
    getCareerStats: getCareerStats,
    setHoldingWok: setHoldingWok,
    triggerMarketDouble: triggerMarketDouble,
    triggerMasterChef: triggerMasterChef,
    triggerBanquetOrder: triggerBanquetOrder,
    triggerDoubleSettlement: triggerDoubleSettlement,
    openModal: openModal,
    closeModal: closeModal,
    setCodexTab: setCodexTab,
    isDeclineReady: isDeclineReady,
    toggleMute: toggleMute,
    showToast: showToast,
    triggerBtnPulse: triggerBtnPulse
  };
})();
