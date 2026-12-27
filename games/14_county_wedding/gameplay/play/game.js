(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var state = null;
  var meta = null;
  var _bootTime = AIGCUtils._now();
  var _lastFrameTime = _bootTime;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function addUnique(arr, val) {
    if (arr.indexOf(val) === -1) {
      arr.push(val);
      return true;
    }
    return false;
  }

  function getTodayCal() {
    var list = AIGCUtils.IndustryData.CALENDAR;
    var idx = clamp((state.day || 1) - 1, 0, list.length - 1);
    return list[idx];
  }

  function getShopTierObj(tierNum) {
    var tiers = AIGCUtils.IndustryData.SHOP_TIERS;
    var idx = clamp((tierNum || 1) - 1, 0, tiers.length - 1);
    return tiers[idx];
  }

  function getStockCapacity() {
    var tierObj = getShopTierObj(state.shopTier);
    var coldLv = (state.upgrades && state.upgrades.cold_chain) || 0;
    return tierObj.capacity + coldLv * 18;
  }

  function getUpgradeCost(upgId) {
    var upgs = AIGCUtils.IndustryData.UPGRADES;
    for (var i = 0; i < upgs.length; i += 1) {
      if (upgs[i].id === upgId) {
        var lv = (state.upgrades && state.upgrades[upgId]) || 0;
        return Math.round(upgs[i].baseCost * Math.pow(upgs[i].costScale, lv));
      }
    }
    return 9999;
  }

  function getCrewDailyCost() {
    if (state.freeCrewToday) return 0;
    var roles = AIGCUtils.IndustryData.CREW_ROLES;
    var total = 0;
    for (var i = 0; i < roles.length; i += 1) {
      if (state.crew[roles[i].id]) total += roles[i].dailyFee;
    }
    return total;
  }

  function getCrewIncomeMult() {
    var roles = AIGCUtils.IndustryData.CREW_ROLES;
    var bonus = 0;
    for (var i = 0; i < roles.length; i += 1) {
      if (state.crew[roles[i].id]) bonus += roles[i].incomeBonus;
    }
    return 1 + bonus;
  }

  function getWeddingTierObj(id) {
    var list = AIGCUtils.IndustryData.WEDDING_TIERS;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function canSelectWedding(wTier) {
    if (!wTier) return false;
    return state.reputation >= wTier.minRep && state.shopTier >= wTier.minTier;
  }

  function calcEstimatedRevenue(wTier) {
    var cal = getTodayCal();
    var tierObj = getShopTierObj(state.shopTier);
    var fleetLv = state.upgrades.red_fleet || 0;
    var crewMult = getCrewIncomeMult();
    var flagMult = 1;
    if (state.storyFlags.couple_embroidery) flagMult += 0.12;
    if (state.storyFlags.rural_aesthetics_built && wTier.id === 'rural_feast') flagMult += 0.20;
    if (state.storyFlags.matchmaker_blessing) flagMult += 0.15;
    if (state.viralDays > 0) flagMult += 0.28;
    if (state.freshness >= 85) flagMult += 0.10;
    else if (state.freshness < 45) flagMult -= 0.12;
    if (state.reputation < 25) flagMult *= 0.80;
    else flagMult += (state.reputation - 25) * 0.004;

    var val = wTier.baseRevenue * Math.pow(cal.mult, 0.78) * tierObj.bonusMult * (0.72 + (crewMult - 1) * 0.55) * (1 + fleetLv * 0.10) * flagMult;
    if (state.todayViralDouble) val *= 2;
    return Math.round(val);
  }

  function pushToast(text, color) {
    state.toasts.push({
      text: text,
      color: color || '#FFE38E',
      born: AIGCUtils._now(),
      duration: 2400
    });
    if (state.toasts.length > 4) state.toasts.shift();
  }

  function spawnFloat(text, x, y, color, size) {
    state.floatingTexts.push({
      text: text,
      x: x,
      y: y,
      vy: -56,
      color: color || '#FFE38E',
      size: size || 22,
      life: 1.15,
      maxLife: 1.15
    });
  }

  function spawnBurst(x, y, count, palette) {
    var colors = palette || ['#FFE38E', '#F4C65D', '#D92B38', '#FFF6E8', '#E85C7A'];
    var n = count || 16;
    for (var i = 0; i < n; i += 1) {
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
      var spd = 70 + Math.random() * 170;
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 3 + Math.random() * 4.5,
        color: colors[i % colors.length],
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.0,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        shape: i % 3 === 0 ? 'petal' : (i % 3 === 1 ? 'coin' : 'spark')
      });
    }
  }

  function triggerHitStop(ms) {
    state.hitStopUntil = AIGCUtils._now() + (ms || 40);
  }

  function triggerShake(intensity, duration) {
    state.shakeIntensity = Math.max(state.shakeIntensity || 0, intensity || 5);
    state.shakeTimer = Math.max(state.shakeTimer || 0, duration || 0.22);
  }

  function unlockCodex(id) {
    if (addUnique(meta.unlockedCodex, id)) {
      AIGCUtils.Platform.saveMeta(meta);
      var scenes = AIGCUtils.EndingsData.CODEX_SCENES;
      for (var i = 0; i < scenes.length; i += 1) {
        if (scenes[i].id === id) {
          pushToast('收录名场面：' + scenes[i].name, '#FFE38E');
          break;
        }
      }
    }
  }

  function unlockAchievement(id) {
    if (addUnique(meta.unlockedAchievements, id)) {
      AIGCUtils.Platform.saveMeta(meta);
      var list = AIGCUtils.EndingsData.ACHIEVEMENTS;
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].id === id) {
          pushToast('达成成就：' + list[i].name, '#7CF2B8');
          break;
        }
      }
    }
  }

  function checkShopTierUpgrade() {
    var tiers = AIGCUtils.IndustryData.SHOP_TIERS;
    var nextTier = 1;
    for (var i = 0; i < tiers.length; i += 1) {
      if (state.totalTurnover >= tiers[i].threshold) {
        nextTier = tiers[i].tier;
      }
    }
    if (nextTier > state.shopTier) {
      state.shopTier = nextTier;
      var tObj = getShopTierObj(nextTier);
      state.tierUpBanner = {
        tier: nextTier,
        name: tObj.name,
        desc: tObj.desc,
        until: AIGCUtils._now() + 3400
      };
      AIGCUtils.Audio.playFanfare();
      AIGCUtils.Platform.vibrate('heavy');
      var w = AIGCUtils.Layout.w || 414;
      spawnBurst(w * 0.5, 290, 32, ['#FFE38E', '#FFD15C', '#D92B38', '#FFF6E8']);
      pushToast('店铺跃升 T' + nextTier + '：' + tObj.name + '！', '#FFE38E');
      if (nextTier >= 3) unlockAchievement('ach_tier_3');
      if (nextTier >= 5) unlockAchievement('ach_tier_5');
    }
  }

  function checkStatAchievements(dayIncome) {
    if (state.reputation >= 90) unlockAchievement('ach_rep_90');
    if (dayIncome && dayIncome >= 4000 && getTodayCal().auspicious === 'peak') {
      unlockAchievement('ach_peak_day');
    }
    var upgSum = (state.upgrades.mc_studio || 0) + (state.upgrades.cold_chain || 0) +
      (state.upgrades.red_fleet || 0) + (state.upgrades.aesthetic_hall || 0);
    if (upgSum >= 6) unlockAchievement('ach_upgrade_max');
    if (state.storyFlags.couple_viral) unlockCodex('scene_couple_viral');
    if (state.storyFlags.wang_defeated) unlockCodex('scene_break_monopoly');
    if (state.storyFlags.betrothal_healed) unlockCodex('scene_harmony_tea');
    if (state.storyFlags.arc1_complete) unlockAchievement('ach_arc1');
    if (state.storyFlags.arc2_complete) unlockAchievement('ach_arc2');
    if (state.storyFlags.arc3_complete) unlockAchievement('ach_arc3');
  }

  function persistRun() {
    if (!state || state.phase === 'ending') return;
    var snap = {
      day: state.day,
      money: state.money,
      totalTurnover: state.totalTurnover,
      stock: state.stock,
      freshness: state.freshness,
      reputation: state.reputation,
      conscience: state.conscience,
      energy: state.energy,
      shopTier: state.shopTier,
      crew: state.crew,
      upgrades: state.upgrades,
      storyFlags: state.storyFlags,
      usedEvents: state.usedEvents,
      bossPassed: state.bossPassed,
      viralDays: state.viralDays,
      selectedWeddingId: state.selectedWeddingId,
      calendarPeekUntilDay: state.calendarPeekUntilDay,
      todayViralDouble: state.todayViralDouble,
      banquetsCompleted: state.banquetsCompleted,
      totalRescues: state.totalRescues,
      placementUsage: state.placementUsage
    };
    AIGCUtils.Platform.saveRunState(snap);
  }

  function createFreshState() {
    return {
      day: 1,
      maxDays: 25,
      phase: 'prep', // 'prep' | 'banquet' | 'ending'
      modal: null,   // null | 'settlement' | 'event' | 'event_result' | 'workshop' | 'calendar' | 'codex' | 'pause' | 'reward_overlay'
      paused: false,
      money: 2200,
      totalTurnover: 0,
      stock: 34,
      freshness: 96,
      reputation: 34,
      conscience: 52,
      energy: 92,
      shopTier: 1,
      crew: {
        mc: true,
        suona: false,
        chef: true,
        fleet: false
      },
      upgrades: {
        mc_studio: 0,
        cold_chain: 0,
        red_fleet: 0,
        aesthetic_hall: 0
      },
      storyFlags: {},
      usedEvents: [],
      bossPassed: 0,
      viralDays: 0,
      selectedWeddingId: 'village_warm',
      banquetsDoneToday: 0,
      banquetsCompleted: 0,
      totalRescues: 0,
      calendarPeekUntilDay: 0,
      todayViralDouble: false,
      freeCrewToday: false,
      rumorIndex: 0,
      codexTab: 'scenes', // 'scenes' | 'achievements' | 'endings'
      // 实时救场微操态
      banquet: null,
      settlement: null,
      activeEvent: null,
      eventResult: null,
      rewardOverlay: null,
      endingObj: null,
      // 动效与反馈态
      tierUpBanner: null,
      toasts: [],
      floatingTexts: [],
      particles: [],
      hitStopUntil: 0,
      shakeTimer: 0,
      shakeIntensity: 0,
      gongSquash: 0,
      pressedId: null,
      placementUsage: {
        peek_calendar: 0,
        crisis_vip_crew: 0,
        viral_photo_double: 0,
        banquet_double_payout: 0
      }
    };
  }

  function init(forceFresh) {
    meta = AIGCUtils.Platform.loadMeta();
    AIGCUtils.Audio.setMuted(meta.muted);
    AIGCUtils.ArtSlots.preloadEnabled();
    AIGCUtils.Platform.initPlatform(
      function () { /* onShow */ },
      function () { persistRun(); }
    );

    state = createFreshState();
    if (!forceFresh) {
      var saved = AIGCUtils.Platform.loadRunState();
      if (saved && typeof saved.day === 'number' && saved.day >= 1 && saved.day <= 25) {
        state.day = saved.day;
        state.money = typeof saved.money === 'number' ? saved.money : state.money;
        state.totalTurnover = typeof saved.totalTurnover === 'number' ? saved.totalTurnover : 0;
        state.stock = typeof saved.stock === 'number' ? saved.stock : state.stock;
        state.freshness = typeof saved.freshness === 'number' ? saved.freshness : state.freshness;
        state.reputation = typeof saved.reputation === 'number' ? saved.reputation : state.reputation;
        state.conscience = typeof saved.conscience === 'number' ? saved.conscience : state.conscience;
        state.energy = typeof saved.energy === 'number' ? saved.energy : state.energy;
        state.shopTier = typeof saved.shopTier === 'number' ? saved.shopTier : 1;
        if (saved.crew) state.crew = saved.crew;
        if (saved.upgrades) state.upgrades = saved.upgrades;
        if (saved.storyFlags) state.storyFlags = saved.storyFlags;
        if (Array.isArray(saved.usedEvents)) state.usedEvents = saved.usedEvents;
        state.bossPassed = saved.bossPassed || 0;
        state.viralDays = saved.viralDays || 0;
        state.selectedWeddingId = saved.selectedWeddingId || 'village_warm';
        state.calendarPeekUntilDay = saved.calendarPeekUntilDay || 0;
        state.todayViralDouble = Boolean(saved.todayViralDouble);
        state.banquetsCompleted = saved.banquetsCompleted || 0;
        state.totalRescues = saved.totalRescues || 0;
        if (saved.placementUsage) state.placementUsage = saved.placementUsage;
        state.rumorIndex = (state.day - 1) % AIGCUtils.IndustryData.RUMORS.length;
      }
    }

    // 桌面快捷方式回访每日礼包
    if (AIGCUtils.Platform.checkShortcutDailyGift(meta)) {
      state.money += 500;
      state.stock = Math.min(getStockCapacity(), state.stock + 10);
      pushToast('桌面回访每日礼包：资金 +¥500 / 鲜货 +10！', '#FFE38E');
    }

    _bootTime = AIGCUtils._now();
    _lastFrameTime = _bootTime;
  }

  function restartGame() {
    AIGCUtils.Platform.clearRunState();
    state = createFreshState();
    _bootTime = AIGCUtils._now();
    pushToast('腊月初一重新开张，再闯十里红妆！', '#FFE38E');
    AIGCUtils.Audio.playGong();
    persistRun();
  }

  // ======================== 备战操作 ========================
  function toggleCrew(roleId) {
    if (state.phase !== 'prep' || state.modal) return;
    state.crew[roleId] = !state.crew[roleId];
    AIGCUtils.Audio.playTap();
    AIGCUtils.Platform.vibrate('light');
    persistRun();
  }

  function selectWeddingTier(tierId) {
    if (state.phase !== 'prep' || state.modal) return;
    var wTier = getWeddingTierObj(tierId);
    if (!canSelectWedding(wTier)) {
      pushToast('需口碑≥' + wTier.minRep + ' 且店铺达到 T' + wTier.minTier, '#FF9E8A');
      AIGCUtils.Audio.playFail();
      return;
    }
    state.selectedWeddingId = tierId;
    AIGCUtils.Audio.playTap();
    AIGCUtils.Platform.vibrate('light');
    persistRun();
  }

  function restockFresh() {
    var cap = getStockCapacity();
    if (state.stock >= cap && state.freshness >= 96) {
      pushToast('冰柜鲜货已满且成色极佳！', '#7CF2B8');
      return;
    }
    var cost = 360;
    if (state.money < cost) {
      pushToast('流动资金不足 ¥360，可先接温情简宴周转！', '#FF9E8A');
      AIGCUtils.Audio.playFail();
      return;
    }
    state.money -= cost;
    state.stock = Math.min(cap, state.stock + 22);
    state.freshness = Math.min(100, state.freshness + 28);
    AIGCUtils.Audio.playCoin(2);
    AIGCUtils.Platform.vibrate('light');
    var w = AIGCUtils.Layout.w || 414;
    spawnFloat('鲜货+22 鲜度拉满!', w * 0.5, 250, '#7CF2B8', 18);
    pushToast('早市采鲜成功：鲜货 +22，鲜度升至 ' + Math.round(state.freshness) + '%', '#7CF2B8');
    persistRun();
  }

  function drinkChickenSoup() {
    if (state.energy >= 95) {
      pushToast('大总管精神抖擞，无需再补！', '#7CF2B8');
      return;
    }
    var cost = 220;
    if (state.money < cost) {
      pushToast('流动资金不足 ¥220', '#FF9E8A');
      AIGCUtils.Audio.playFail();
      return;
    }
    state.money -= cost;
    state.energy = Math.min(100, state.energy + 35);
    AIGCUtils.Audio.playCoin(3);
    pushToast('喝完老母鸡汤，精力恢复至 ' + Math.round(state.energy) + '！', '#7CF2B8');
    persistRun();
  }

  function buyUpgrade(upgId) {
    var upgs = AIGCUtils.IndustryData.UPGRADES;
    var def = null;
    for (var i = 0; i < upgs.length; i += 1) {
      if (upgs[i].id === upgId) { def = upgs[i]; break; }
    }
    if (!def) return;
    var curLv = state.upgrades[upgId] || 0;
    if (curLv >= def.maxLevel) {
      pushToast(def.name + '已升至满级！', '#FFE38E');
      return;
    }
    var cost = getUpgradeCost(upgId);
    if (state.money < cost) {
      pushToast('资金不足，需要 ¥' + cost, '#FF9E8A');
      AIGCUtils.Audio.playFail();
      return;
    }
    state.money -= cost;
    state.upgrades[upgId] = curLv + 1;
    AIGCUtils.Audio.playFanfare();
    AIGCUtils.Platform.vibrate('medium');
    var w = AIGCUtils.Layout.w || 414;
    spawnBurst(w * 0.5, 320, 22);
    pushToast(def.name + ' 升至 Lv.' + (curLv + 1) + '！', '#FFE38E');
    checkStatAchievements(0);
    persistRun();
  }

  // ======================== 4 大激励点位 ========================
  function openRewardOverlay(info, onConfirm, onCancel) {
    state.prevModalBeforeReward = state.modal;
    state.rewardOverlay = {
      info: info,
      onConfirm: onConfirm,
      onCancel: onCancel,
      openedAt: AIGCUtils._now()
    };
    state.modal = 'reward_overlay';
  }

  function confirmRewardOverlay() {
    if (!state.rewardOverlay) return;
    var ov = state.rewardOverlay;
    state.rewardOverlay = null;
    state.modal = state.prevModalBeforeReward || null;
    state.prevModalBeforeReward = null;
    if (ov.onConfirm) ov.onConfirm();
  }

  function cancelRewardOverlay() {
    if (!state.rewardOverlay) return;
    var ov = state.rewardOverlay;
    state.rewardOverlay = null;
    state.modal = state.prevModalBeforeReward || null;
    state.prevModalBeforeReward = null;
    if (ov.onCancel) ov.onCancel();
  }

  // 激励点1：偷看下周黄道吉日豪门档期
  function triggerPeekCalendar() {
    AIGCUtils.Audio.playTap();
    AIGCUtils.Platform.triggerReward('peek_calendar', function () {
      state.placementUsage.peek_calendar += 1;
      state.calendarPeekUntilDay = Math.min(25, state.day + 7);
      state.stock = Math.min(getStockCapacity(), state.stock + 8);
      state.modal = 'calendar';
      AIGCUtils.Audio.playFanfare();
      pushToast('已解锁未来7日黄道豪门行情，并获赠鲜货 +8！', '#FFE38E');
      persistRun();
    }, function () {
      pushToast('已取消查看秘卷，未发放奖励', '#D8B37C');
    });
  }

  // 激励点2：危机救场请金牌特级司仪+头车免费助阵
  function triggerCrisisVipCrew() {
    AIGCUtils.Audio.playTap();
    AIGCUtils.Platform.triggerReward('crisis_vip_crew', function () {
      state.placementUsage.crisis_vip_crew += 1;
      state.freeCrewToday = true;
      state.crew.mc = true;
      state.crew.suona = true;
      state.crew.chef = true;
      state.crew.fleet = true;
      state.energy = Math.min(100, state.energy + 25);
      if (state.phase === 'banquet' && state.banquet) {
        var b = state.banquet;
        b.vipAssisted = true;
        b.crewCost = 0;
        // 立即完美化解当前全部突发危机！
        var w = AIGCUtils.Layout.w || 414;
        for (var i = 0; i < b.activeCrises.length; i += 1) {
          var c = b.activeCrises[i];
          if (!c.resolved) {
            c.resolved = true;
            b.combo += 1;
            b.resolvedCount += 1;
            var tip = Math.round(c.tipBonus * (1 + b.combo * 0.2));
            b.tips += tip;
            b.repDelta += c.repBonus;
            state.totalRescues += 1;
            spawnFloat('特级助阵 +¥' + tip, w * 0.5, 310 - i * 32, '#FFE38E', 22);
          }
        }
        b.activeCrises = [];
        spawnBurst(w * 0.5, 340, 28);
      }
      AIGCUtils.Audio.playFanfare();
      AIGCUtils.Platform.vibrate('medium');
      pushToast('特级司仪+头车已免费助阵！危机全解，精力 +25！', '#FFE38E');
      persistRun();
    }, function () {
      pushToast('已取消助阵，未发放奖励', '#D8B37C');
    });
  }

  // 激励点3：网红跟拍引爆同城预约（今日订单利润x2）
  function triggerViralPhotoDouble() {
    if (state.todayViralDouble) {
      pushToast('今日网红跟拍收益×2已生效！', '#FFE38E');
      return;
    }
    AIGCUtils.Audio.playTap();
    AIGCUtils.Platform.triggerReward('viral_photo_double', function () {
      state.placementUsage.viral_photo_double += 1;
      state.todayViralDouble = true;
      AIGCUtils.Audio.playFanfare();
      AIGCUtils.Platform.vibrate('medium');
      var w = AIGCUtils.Layout.w || 414;
      spawnBurst(w * 0.5, 280, 24);
      pushToast('同城网红跟拍就位！今日喜宴订单收益 ×2！', '#FFE38E');
      persistRun();
    }, function () {
      pushToast('已取消跟拍预约，未发放奖励', '#D8B37C');
    });
  }

  // 激励点4：喜宴圆满收官营业额双倍
  function triggerSettlementDouble() {
    if (!state.settlement || state.settlement.doubled) return;
    AIGCUtils.Audio.playTap();
    AIGCUtils.Platform.triggerReward('banquet_double_payout', function () {
      if (!state.settlement) return;
      state.placementUsage.banquet_double_payout += 1;
      state.settlement.doubled = true;
      var extra = Math.max(400, state.settlement.grossRevenue);
      state.settlement.grossRevenue += extra;
      state.settlement.netProfit += extra;
      AIGCUtils.Audio.playFanfare();
      AIGCUtils.Platform.vibrate('heavy');
      var w = AIGCUtils.Layout.w || 414;
      spawnBurst(w * 0.5, 360, 30);
      spawnFloat('喜宴双倍 +¥' + extra + '!', w * 0.5, 320, '#FFE38E', 26);
      pushToast('圆满收官！本场营业额已翻倍！', '#FFE38E');
    }, function () {
      pushToast('已取消翻倍，按原额结算', '#D8B37C');
    });
  }

  // ======================== 实操喜宴与救场微操 ========================
  function startBanquet() {
    if (state.phase !== 'prep' || state.modal) return;
    var wTier = getWeddingTierObj(state.selectedWeddingId);
    if (!canSelectWedding(wTier)) {
      wTier = AIGCUtils.IndustryData.WEDDING_TIERS[0];
      state.selectedWeddingId = wTier.id;
    }

    var stockNeed = state.crew.chef ? Math.max(8, Math.round(wTier.stockNeed * 0.82)) : wTier.stockNeed;
    if (state.stock < stockNeed) {
      // 自动贴心提示或允许用流动资金应急采鲜
      if (state.money >= 360) {
        restockFresh();
      } else {
        pushToast('鲜货不足，已改用应急简料开席（鲜度小幅下降）', '#FF9E8A');
        state.stock = stockNeed;
        state.freshness = Math.max(30, state.freshness - 15);
      }
    }

    var hallLv = state.upgrades.aesthetic_hall || 0;
    var energyCost = Math.max(8, wTier.energyCost - hallLv * 2);
    if (state.energy < 10) {
      triggerHospitalCollapse();
      return;
    }

    state.stock = Math.max(0, state.stock - stockNeed);
    state.energy = Math.max(0, state.energy - energyCost);

    var cal = getTodayCal();
    var baseEst = calcEstimatedRevenue(wTier);
    var crewCost = getCrewDailyCost();
    var totalCrises = cal.auspicious === 'peak' || cal.auspicious === 'exam' ? 4 : 3;
    var duration = 6.2;

    // 预排突发危机时间点（0.35s 立即出第一个，保证 15 秒内瞬爽救场！）
    var schedule = [];
    var pool = AIGCUtils.IndustryData.CRISIS_TYPES.slice();
    for (var i = 0; i < totalCrises; i += 1) {
      var pickIdx = (state.day * 3 + i * 2 + state.banquetsCompleted) % pool.length;
      var cDef = pool.splice(pickIdx, 1)[0];
      var spawnAt = i === 0 ? 0.35 : (0.35 + i * ((duration - 1.5) / Math.max(1, totalCrises - 1)));
      schedule.push({
        uid: 'cr_' + state.day + '_' + i,
        def: cDef,
        spawnAt: spawnAt,
        spawned: false
      });
    }

    state.phase = 'banquet';
    state.banquet = {
      wedding: wTier,
      elapsed: 0,
      duration: duration,
      baseRevenue: baseEst,
      crewCost: crewCost,
      tips: 0,
      gongTaps: 0,
      combo: 0,
      maxCombo: 0,
      resolvedCount: 0,
      missedCount: 0,
      repDelta: wTier.repGain + (state.upgrades.mc_studio || 0) * 2,
      conscienceDelta: wTier.conscienceGain,
      schedule: schedule,
      activeCrises: [],
      vipAssisted: false,
      finished: false
    };

    AIGCUtils.Audio.playGong();
    AIGCUtils.Platform.vibrate('medium');
    var w = AIGCUtils.Layout.w || 414;
    spawnBurst(w * 0.5, 320, 20);
    spawnFloat('吉时已到·鸣锣开席！', w * 0.5, 260, '#FFE38E', 24);
  }

  function tapGongBoost() {
    if (state.phase !== 'banquet' || !state.banquet || state.modal) return;
    var b = state.banquet;
    b.gongTaps += 1;
    var bonus = b.gongTaps <= 12 ? (18 + state.shopTier * 6 + (state.upgrades.aesthetic_hall || 0) * 5) : 6;
    b.tips += bonus;
    state.gongSquash = 1.0;
    AIGCUtils.Audio.playCoin(Math.min(8, b.gongTaps));
    AIGCUtils.Platform.vibrate('light');
    var w = AIGCUtils.Layout.w || 414;
    var rx = w * (0.32 + Math.random() * 0.36);
    spawnFloat('+¥' + bonus + ' 喜气催菜!', rx, 370, '#FFE38E', 20);
    spawnBurst(rx, 390, 9);
  }

  function resolveCrisis(uid) {
    if (state.phase !== 'banquet' || !state.banquet || state.modal) return;
    var b = state.banquet;
    for (var i = 0; i < b.activeCrises.length; i += 1) {
      var c = b.activeCrises[i];
      if (c.uid === uid && !c.resolved) {
        c.resolved = true;
        b.combo += 1;
        if (b.combo > b.maxCombo) b.maxCombo = b.combo;
        b.resolvedCount += 1;
        state.totalRescues += 1;
        var hallMult = 1 + (state.upgrades.aesthetic_hall || 0) * 0.22;
        var crewMatch = state.crew[c.crew] ? 1.25 : 1.0;
        var tip = Math.round(c.tipBonus * hallMult * crewMatch * (1 + (b.combo - 1) * 0.18));
        b.tips += tip;
        b.repDelta += c.repBonus;
        triggerHitStop(40);
        triggerShake(5.5, 0.18);
        AIGCUtils.Audio.playRescue(b.combo);
        AIGCUtils.Platform.vibrate('medium');
        var w = AIGCUtils.Layout.w || 414;
        var fx = c.anchorX || (w * 0.5);
        var fy = c.anchorY || 330;
        spawnBurst(fx, fy, 20, ['#FFE38E', '#7CF2B8', '#FFF6E8', '#FF6B4A']);
        spawnFloat('救场成功 +¥' + tip + (b.combo >= 2 ? ' 连击x' + b.combo : ''), fx, fy - 18, '#FFE38E', 23);
        b.activeCrises.splice(i, 1);
        return;
      }
    }
  }

  function finishBanquet() {
    var b = state.banquet;
    if (!b || b.finished) return;
    b.finished = true;

    // 结算时如果有未处理的残留危机，轻微扣口碑
    for (var i = 0; i < b.activeCrises.length; i += 1) {
      b.missedCount += 1;
      b.repDelta += b.activeCrises[i].failRep;
    }
    b.activeCrises = [];

    var gross = b.baseRevenue + b.tips;
    var net = gross - b.crewCost;
    var elapsedSec = (AIGCUtils._now() - _bootTime) / 1000;
    // 前 30 秒绝不弹出强阻断激励选项，首日快速收钱；第 2 天起或 30 秒后自然展示双倍选项
    var allowDoubleOffer = (state.day >= 2) || (elapsedSec >= 30);

    state.settlement = {
      weddingName: b.wedding.name,
      calTag: getTodayCal().tag,
      calMult: getTodayCal().mult,
      baseRevenue: b.baseRevenue,
      tips: b.tips,
      crewCost: b.crewCost,
      grossRevenue: gross,
      netProfit: net,
      repDelta: b.repDelta,
      conscienceDelta: b.conscienceDelta,
      resolvedCount: b.resolvedCount,
      missedCount: b.missedCount,
      maxCombo: b.maxCombo,
      allowDoubleOffer: allowDoubleOffer,
      doubled: false,
      openedAt: AIGCUtils._now()
    };

    // 图鉴与成就判定
    unlockCodex('scene_first_gong');
    unlockAchievement('ach_first_order');
    if (state.crew.chef) unlockCodex('scene_eight_bowls');
    if (state.crew.suona && getTodayCal().auspicious === 'peak') unlockCodex('scene_suona_bird');
    if (state.crew.fleet && (b.wedding.id === 'county_fleet' || b.wedding.id === 'grand_dowry')) {
      unlockCodex('scene_red_fleet');
    }
    if (b.resolvedCount >= 3 && b.missedCount === 0) {
      unlockCodex('scene_rescue_god');
    }
    if (b.maxCombo >= 3) {
      unlockAchievement('ach_combo_3');
    }

    state.modal = 'settlement';
    AIGCUtils.Audio.playFanfare();
  }

  function isSettlementSkipReady() {
    if (!state.settlement) return true;
    if (!state.settlement.allowDoubleOffer || state.settlement.doubled) return true;
    return (AIGCUtils._now() - state.settlement.openedAt) >= 800;
  }

  function collectSettlement() {
    if (!state.settlement) return;
    if (!isSettlementSkipReady()) return;

    var s = state.settlement;
    state.money += s.netProfit;
    state.totalTurnover += Math.max(0, s.grossRevenue);
    state.reputation = clamp(state.reputation + s.repDelta, 0, 100);
    state.conscience = clamp(state.conscience + s.conscienceDelta, 0, 100);
    state.banquetsDoneToday += 1;
    state.banquetsCompleted += 1;
    state.settlement = null;
    state.banquet = null;
    state.phase = 'prep';
    state.modal = null;

    var w = AIGCUtils.Layout.w || 414;
    spawnFloat('实收 +¥' + s.netProfit, w * 0.5, 240, '#FFE38E', 26);
    spawnBurst(w * 0.5, 260, 22);
    AIGCUtils.Audio.playCoin(5);

    checkShopTierUpgrade();
    checkStatAchievements(s.grossRevenue);

    // 精力归零则进院提示，否则进入当日剧情/大考/行业事件
    if (state.energy <= 0) {
      triggerHospitalCollapse();
    } else {
      triggerDailyNarrative();
    }
  }

  // 淡日休整直接推进
  function restAndAdvanceDay() {
    if (state.phase !== 'prep' || state.modal) return;
    AIGCUtils.Audio.playTap();
    state.energy = Math.min(100, state.energy + 22);
    pushToast('淡日养精蓄锐，老板精力 +22！', '#7CF2B8');
    triggerDailyNarrative();
  }

  function triggerHospitalCollapse() {
    var fee = 600;
    state.money -= fee;
    state.energy = 55;
    state.activeEvent = {
      id: 'hospital_collapse',
      kind: 'alert',
      speaker: 'mc_ma',
      arcName: '健康警报 · 过劳送医',
      title: '连轴转体力透支送医！',
      desc: '老板精力归零一头栽倒在喜棚后台！班底火速送你去县医院挂水，扣去医药误工费 ¥600。老马劝你：「身体是本钱，千万别硬扛，工坊随时喝碗老母鸡汤！」',
      options: [
        {
          label: '咬牙休养半日，继续迎战腊月旺季',
          preview: '已付医药费 ¥600 / 精力恢复至 55',
          effects: {},
          result: '挂完点滴精神缓过来了，以后接大单一定记得盯紧精力条！'
        }
      ]
    };
    state.modal = 'event';
    AIGCUtils.Audio.playFail();
    AIGCUtils.Platform.vibrate('heavy');
  }

  // ======================== 跨天暗线 / 逢五大考 / 34行业事件 ========================
  function pickUnplayedIndustryEvent() {
    var list = AIGCUtils.IndustryData.INDUSTRY_EVENTS;
    var candidates = [];
    for (var i = 0; i < list.length; i += 1) {
      if (state.usedEvents.indexOf(list[i].id) === -1) {
        candidates.push(list[i]);
      }
    }
    if (candidates.length === 0) {
      state.usedEvents = [];
      candidates = list;
    }
    var idx = (state.day * 7 + state.banquetsCompleted * 3) % candidates.length;
    var ev = candidates[idx];
    state.usedEvents.push(ev.id);
    return {
      id: ev.id,
      kind: 'industry',
      speaker: ev.speaker,
      arcName: '县城行当奇遇',
      title: ev.title,
      desc: ev.desc,
      options: ev.options
    };
  }

  function triggerDailyNarrative() {
    // 1. 每 5 天生死大考（Day 5/10/15/20/25）
    var exam = AIGCUtils.IndustryData.BOSS_EXAMS[state.day];
    if (exam) {
      state.activeEvent = {
        id: exam.id,
        kind: 'boss',
        speaker: exam.speaker,
        arcName: '逢五生死大考 · 第' + state.day + '天',
        title: exam.title,
        desc: exam.desc,
        options: exam.options
      };
      state.modal = 'event';
      AIGCUtils.Audio.playAlert();
      return;
    }

    // 2. 跨天回旋镖暗线（3 条暗线，由 storyFlags 实时驱动）
    var story = AIGCUtils.StoryData.pickStoryForDay(state.day, state.storyFlags);
    if (story) {
      state.activeEvent = {
        id: story.id,
        kind: 'story',
        speaker: story.speaker,
        arcName: story.arcName,
        title: story.title,
        desc: story.desc,
        options: story.options
      };
      state.modal = 'event';
      AIGCUtils.Audio.playGong();
      return;
    }

    // 3. 34 个县城婚庆专属行业事件
    state.activeEvent = pickUnplayedIndustryEvent();
    state.modal = 'event';
    AIGCUtils.Audio.playTap();
  }

  function chooseEventOption(optIdx) {
    if (state.modal !== 'event' || !state.activeEvent) return;
    var ev = state.activeEvent;
    var opt = ev.options[optIdx];
    if (!opt) return;

    if (opt.requireFlag && !state.storyFlags[opt.requireFlag]) {
      pushToast('需前期伏笔达成后方可解锁此神级斡旋选项！', '#FF9E8A');
      AIGCUtils.Audio.playFail();
      return;
    }

    var eff = opt.effects || {};
    var deltas = [];
    if (eff.money) {
      state.money += eff.money;
      if (eff.money > 0) state.totalTurnover += eff.money;
      deltas.push('资金 ' + (eff.money > 0 ? '+' : '') + '¥' + eff.money);
    }
    if (eff.stock) {
      state.stock = clamp(state.stock + eff.stock, 0, getStockCapacity());
      deltas.push('鲜货 ' + (eff.stock > 0 ? '+' : '') + eff.stock);
    }
    if (eff.freshness) {
      state.freshness = clamp(state.freshness + eff.freshness, 15, 100);
      deltas.push('鲜度 ' + (eff.freshness > 0 ? '+' : '') + eff.freshness + '%');
    }
    if (eff.rep) {
      state.reputation = clamp(state.reputation + eff.rep, 0, 100);
      deltas.push('口碑 ' + (eff.rep > 0 ? '+' : '') + eff.rep);
    }
    if (eff.conscience) {
      state.conscience = clamp(state.conscience + eff.conscience, 0, 100);
      deltas.push('良心 ' + (eff.conscience > 0 ? '+' : '') + eff.conscience);
    }
    if (eff.energy) {
      state.energy = clamp(state.energy + eff.energy, 0, 100);
      deltas.push('精力 ' + (eff.energy > 0 ? '+' : '') + eff.energy);
    }
    if (eff.viralDays) {
      state.viralDays = Math.max(state.viralDays, eff.viralDays);
      deltas.push('同城爆单 +' + eff.viralDays + '天');
    }
    if (eff.flag) {
      state.storyFlags[eff.flag] = true;
    }
    if (eff.setFlags) {
      var fk = Object.keys(eff.setFlags);
      for (var i = 0; i < fk.length; i += 1) {
        state.storyFlags[fk[i]] = eff.setFlags[fk[i]];
      }
    }

    if (ev.kind === 'boss') {
      state.bossPassed += 1;
      if (state.bossPassed >= 5) unlockAchievement('ach_boss_all');
    }

    checkShopTierUpgrade();
    checkStatAchievements(eff.money || 0);

    AIGCUtils.Audio.playCoin(4);
    AIGCUtils.Platform.vibrate('light');

    state.eventResult = {
      kind: ev.kind,
      speaker: ev.speaker,
      arcName: ev.arcName,
      title: ev.title,
      chosenLabel: opt.label,
      resultText: opt.result || ('你果断拍板「' + opt.label + '」，稳稳拿下这一局人情世故！'),
      deltas: deltas
    };
    state.activeEvent = null;
    state.modal = 'event_result';
    persistRun();
  }

  function closeEventResultAndNextDay() {
    if (state.modal !== 'event_result') return;
    var wasHospital = state.eventResult && state.eventResult.kind === 'alert';
    state.eventResult = null;
    state.modal = null;

    if (wasHospital && state.day < state.maxDays) {
      // 医院醒来后如果今日还没过事件，直接进入次日
      advanceToNextDay();
      return;
    }

    if (state.day >= state.maxDays) {
      enterEnding();
      return;
    }
    advanceToNextDay();
  }

  function advanceToNextDay() {
    state.day += 1;
    state.banquetsDoneToday = 0;
    state.todayViralDouble = false;
    state.freeCrewToday = false;
    if (state.viralDays > 0) state.viralDays -= 1;

    // 隔夜鲜度损耗（冷链冰柜可大幅减损）
    var coldLv = state.upgrades.cold_chain || 0;
    var freshDrop = Math.max(4, 16 - coldLv * 3);
    state.freshness = clamp(state.freshness - freshDrop, 25, 100);
    if (state.freshness < 55 && state.stock > 0) {
      var spoil = Math.max(1, Math.floor(state.stock * 0.16));
      state.stock = Math.max(0, state.stock - spoil);
      pushToast('隔夜鲜度偏低，损耗鲜货 -' + spoil + '（可升冷链冰柜）', '#FF9E8A');
    }

    // 每晚自然回精
    state.energy = clamp(state.energy + 24, 0, 100);
    state.rumorIndex = (state.day - 1) % AIGCUtils.IndustryData.RUMORS.length;

    // 淡季自动按当前解锁的最高档位给个舒适默认推荐，吉日推荐高溢价档位
    var cal = getTodayCal();
    var tiers = AIGCUtils.IndustryData.WEDDING_TIERS;
    if (cal.auspicious === 'peak' || cal.auspicious === 'exam') {
      for (var i = tiers.length - 1; i >= 0; i -= 1) {
        if (canSelectWedding(tiers[i])) {
          state.selectedWeddingId = tiers[i].id;
          break;
        }
      }
      pushToast(cal.lunar + ' · ' + cal.tag + '！档期溢价 ' + cal.mult.toFixed(1) + 'x！', '#FFE38E');
    }

    persistRun();
  }

  function enterEnding() {
    var ending = AIGCUtils.EndingsData.resolveEnding(state);
    state.endingObj = ending;
    state.phase = 'ending';
    state.modal = null;

    addUnique(meta.unlockedEndings, ending.id);
    if (state.totalTurnover > meta.bestTurnover) {
      meta.bestTurnover = state.totalTurnover;
    }
    meta.playCount += 1;
    if (ending.id === 'ten_mile_legend') {
      unlockAchievement('ach_ssr_ending');
    }
    AIGCUtils.Platform.saveMeta(meta);
    AIGCUtils.Platform.clearRunState();

    AIGCUtils.Audio.playFanfare();
    AIGCUtils.Platform.vibrate('heavy');
    var w = AIGCUtils.Layout.w || 414;
    spawnBurst(w * 0.5, 220, 40, ['#FFE38E', '#FFD15C', '#D92B38', '#E85C7A', '#FFF6E8']);
  }

  // ======================== 弹窗开关 ========================
  function openModal(name) {
    if (state.modal === 'reward_overlay') return;
    AIGCUtils.Audio.playTap();
    state.modal = name;
    if (name === 'pause') state.paused = true;
  }

  function closeModal() {
    if (state.modal === 'reward_overlay') {
      cancelRewardOverlay();
      return;
    }
    if (state.modal === 'event' || state.modal === 'settlement' || state.modal === 'event_result') {
      return; // 必须做选择或领取
    }
    AIGCUtils.Audio.playTap();
    state.modal = null;
    state.paused = false;
  }

  function setCodexTab(tab) {
    AIGCUtils.Audio.playTap();
    state.codexTab = tab;
  }

  function toggleMute() {
    var m = AIGCUtils.Audio.toggleMute();
    meta.muted = m;
    AIGCUtils.Platform.saveMeta(meta);
    pushToast(m ? '已切换静音模式' : '已开启喜庆音效', '#FFE38E');
  }

  // ======================== 每帧更新 ========================
  function update() {
    var now = AIGCUtils._now();
    var dt = Math.min(0.05, Math.max(0, (now - _lastFrameTime) / 1000));
    _lastFrameTime = now;
    if (!state) return;

    // 清理过期 Toast
    for (var t = state.toasts.length - 1; t >= 0; t -= 1) {
      if (now - state.toasts[t].born > state.toasts[t].duration) {
        state.toasts.splice(t, 1);
      }
    }

    if (state.paused || state.modal === 'pause' || state.modal === 'reward_overlay') {
      return;
    }

    // 40ms 微顿帧期间冻结动态逻辑
    if (now < state.hitStopUntil) {
      return;
    }

    // 震动与按压回弹衰减
    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      if (state.shakeTimer === 0) state.shakeIntensity = 0;
    }
    if (state.gongSquash > 0) {
      state.gongSquash = Math.max(0, state.gongSquash - dt * 5.2);
    }

    // 更新粒子
    for (var p = state.particles.length - 1; p >= 0; p -= 1) {
      var pt = state.particles[p];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.rot += pt.vrot * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(p, 1);
    }

    // 更新漂浮金字
    for (var f = state.floatingTexts.length - 1; f >= 0; f -= 1) {
      var ft = state.floatingTexts[f];
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(f, 1);
    }

    // 更新实时喜宴救场微操
    if (state.phase === 'banquet' && state.banquet && !state.modal) {
      var b = state.banquet;
      b.elapsed += dt;
      var w = AIGCUtils.Layout.w || 414;
      var mcExtra = (state.upgrades.mc_studio || 0) * 0.8;

      // 按时间表刷出突发危机
      for (var s = 0; s < b.schedule.length; s += 1) {
        var item = b.schedule[s];
        if (!item.spawned && b.elapsed >= item.spawnAt) {
          item.spawned = true;
          var slot = b.activeCrises.length % 2;
          b.activeCrises.push({
            uid: item.uid,
            id: item.def.id,
            title: item.def.title,
            action: item.def.action,
            crew: item.def.crew,
            tipBonus: item.def.tipBonus,
            repBonus: item.def.repBonus,
            failRep: item.def.failRep,
            color: item.def.color,
            ttl: 2.9 + mcExtra,
            maxTtl: 2.9 + mcExtra,
            resolved: false,
            anchorX: w * 0.5,
            anchorY: 315 + slot * 94
          });
          AIGCUtils.Audio.playAlert();
        }
      }

      // 危机倒计时
      for (var c = b.activeCrises.length - 1; c >= 0; c -= 1) {
        var cr = b.activeCrises[c];
        cr.ttl -= dt;
        if (cr.ttl <= 0) {
          b.missedCount += 1;
          b.combo = 0;
          b.repDelta += cr.failRep;
          AIGCUtils.Audio.playFail();
          spawnFloat('手慢了! 口碑' + cr.failRep, cr.anchorX, cr.anchorY, '#FF8B7B', 19);
          b.activeCrises.splice(c, 1);
        }
      }

      if (b.elapsed >= b.duration) {
        finishBanquet();
      }
    }
  }

  AIGCUtils.Game = {
    init: init,
    update: update,
    getState: function () { return state; },
    getMeta: function () { return meta; },
    getTodayCal: getTodayCal,
    getShopTierObj: getShopTierObj,
    getStockCapacity: getStockCapacity,
    getUpgradeCost: getUpgradeCost,
    getCrewDailyCost: getCrewDailyCost,
    getWeddingTierObj: getWeddingTierObj,
    canSelectWedding: canSelectWedding,
    calcEstimatedRevenue: calcEstimatedRevenue,
    isSettlementSkipReady: isSettlementSkipReady,
    pushToast: pushToast,
    toggleCrew: toggleCrew,
    selectWeddingTier: selectWeddingTier,
    restockFresh: restockFresh,
    drinkChickenSoup: drinkChickenSoup,
    buyUpgrade: buyUpgrade,
    startBanquet: startBanquet,
    tapGongBoost: tapGongBoost,
    resolveCrisis: resolveCrisis,
    collectSettlement: collectSettlement,
    restAndAdvanceDay: restAndAdvanceDay,
    chooseEventOption: chooseEventOption,
    closeEventResultAndNextDay: closeEventResultAndNextDay,
    openModal: openModal,
    closeModal: closeModal,
    setCodexTab: setCodexTab,
    toggleMute: toggleMute,
    restartGame: restartGame,
    openRewardOverlay: openRewardOverlay,
    confirmRewardOverlay: confirmRewardOverlay,
    cancelRewardOverlay: cancelRewardOverlay,
    triggerPeekCalendar: triggerPeekCalendar,
    triggerCrisisVipCrew: triggerCrisisVipCrew,
    triggerViralPhotoDouble: triggerViralPhotoDouble,
    triggerSettlementDouble: triggerSettlementDouble
  };
})();
