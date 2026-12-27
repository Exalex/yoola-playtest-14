/**
 * game-state.js — 《街头理发店：从推子到总监》核心状态机、数值博弈、剪发微操与全量平台能力接入
 */
(function () {
  var SB = window.StreetBarber = window.StreetBarber || {};

  var SAVE_META_KEY = 'street_barber_meta_v1';
  var SAVE_RUN_KEY = 'street_barber_run_v1';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function nowMs() {
    return (window.AIGCUtils && AIGCUtils._now) ? AIGCUtils._now() : Date.now();
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function defaultMeta() {
    return {
      playthroughCount: 0,
      bestRevenue: 0,
      unlockedHairs: {},
      unlockedEndings: {},
      shortcutAdded: false,
      shortcutGiftDate: ''
    };
  }

  function loadMeta() {
    var base = defaultMeta();
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.getSync) {
        var saved = KwaiStorage.getSync(SAVE_META_KEY);
        if (saved && typeof saved === 'object') {
          base.playthroughCount = saved.playthroughCount || 0;
          base.bestRevenue = saved.bestRevenue || 0;
          base.unlockedHairs = saved.unlockedHairs || {};
          base.unlockedEndings = saved.unlockedEndings || {};
          base.shortcutAdded = !!saved.shortcutAdded;
          base.shortcutGiftDate = saved.shortcutGiftDate || '';
        }
      }
    } catch (e) {}
    return base;
  }

  function saveMeta(meta) {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.setSync) {
        KwaiStorage.setSync(SAVE_META_KEY, meta);
      }
    } catch (e) {}
  }

  function createInitialState() {
    return {
      phase: 'playing', // playing | event | milestone | day_end | ending | paused | atlas | upgrade | splash
      prevPhase: 'playing',
      day: 1,
      maxDays: 25,
      money: 180,
      totalRevenue: 0,
      dayRevenue: 0,
      supply: 86,
      rep: 42,
      energy: 92,
      conscience: 55,
      cardPush: 10,
      shopTier: 1,
      combo: 0,
      maxCombo: 0,
      cutsCompleted: 0,
      perfectCuts: 0,
      overcutCount: 0,
      customersLeftToday: 2,
      customersTotalToday: 2,
      eventDoneToday: false,
      milestoneDoneToday: false,
      doubleClaimedToday: false,
      viralBoostToday: false,
      goldenScissorsUntil: 0,
      tonyAssistantUntil: 0,
      tonyAutoTick: 0,
      sessionStartMs: nowMs(),
      modalOpenedAt: 0,
      hitstopUntil: 0,
      shakePower: 0,
      chairBounce: 0,
      bankrupt: false,
      storyFlags: {},
      usedEventIds: {},
      currentCustomer: null,
      activeEvent: null,
      activeMilestone: null,
      activeEnding: null,
      adPreview: null,
      toastText: '',
      toastUntil: 0,
      floatingTexts: [],
      particles: [],
      clipperPos: { x: 0, y: 0, active: false, angle: 0 },
      dayLog: [],
      recordingActive: false,
      recordedVideoId: '',
      shortcutAvailable: true,
      shortcutGiftPending: false
    };
  }

  var meta = loadMeta();
  var state = createInitialState();

  function getTierInfo(tierNum) {
    var list = SB.SHOP_TIERS || [];
    var idx = clamp((tierNum || state.shopTier) - 1, 0, list.length - 1);
    return list[idx];
  }

  function showToast(msg, durMs) {
    state.toastText = msg;
    state.toastUntil = nowMs() + (durMs || 2400);
  }

  function spawnFloat(text, x, y, color, size) {
    state.floatingTexts.push({
      text: text,
      x: x,
      y: y,
      vy: -54,
      color: color || '#FFD972',
      size: size || 22,
      born: nowMs(),
      life: 1150
    });
  }

  function spawnParticles(x, y, color, count, kind) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 45 + Math.random() * 145;
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'hair' ? 35 : 80),
        gravity: kind === 'hair' ? 320 : 240,
        size: kind === 'hair' ? (3 + Math.random() * 4) : (4 + Math.random() * 5),
        color: color,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
        kind: kind || 'spark',
        born: nowMs(),
        life: 620 + Math.random() * 420
      });
    }
  }

  function unlockHair(hairId) {
    if (!hairId) return;
    if (!meta.unlockedHairs[hairId]) {
      meta.unlockedHairs[hairId] = true;
      saveMeta(meta);
    }
  }

  function spawnCustomer(forceFirstGrandpa) {
    var styles = SB.HAIRSTYLES || [];
    var chosen = styles[0];
    if (!forceFirstGrandpa) {
      var eligible = [];
      for (var i = 0; i < styles.length; i++) {
        if (styles[i].minTier <= state.shopTier) eligible.push(styles[i]);
      }
      if (!eligible.length) eligible = [styles[0]];
      var pickIdx = (state.day * 3 + state.cutsCompleted) % eligible.length;
      chosen = eligible[pickIdx];
    }

    var strands = [];
    for (var s = 0; s < chosen.targets.length; s++) {
      strands.push({
        len: chosen.startLengths[s],
        target: chosen.targets[s],
        locked: false,
        overcut: false
      });
    }

    state.currentCustomer = {
      style: chosen,
      strands: strands,
      mood: 'expecting', // expecting | happy | amazed | shocked
      settled: false,
      overcutTriggered: false,
      pushCardMode: false,
      bornMs: nowMs()
    };
    state.chairBounce = 1.0;
  }

  function hasGoldenScissors() {
    return nowMs() < state.goldenScissorsUntil;
  }

  function hasTonyAssistant() {
    return nowMs() < state.tonyAssistantUntil;
  }

  function evaluateStrandStatus(strand, tol) {
    var diff = strand.len - strand.target;
    if (diff < -tol * 0.95) {
      strand.overcut = true;
      strand.locked = false;
    } else if (Math.abs(diff) <= tol) {
      strand.locked = true;
      strand.overcut = false;
    } else {
      strand.locked = false;
      strand.overcut = false;
    }
  }

  function trimStrand(index, delta, fxX, fxY) {
    var cust = state.currentCustomer;
    if (!cust || cust.settled || state.phase !== 'playing') return;
    if (index < 0 || index >= cust.strands.length) return;

    var st = cust.strands[index];
    var tol = cust.style.tolerance;
    var golden = hasGoldenScissors();

    if (golden) {
      // 黄金剪刀自动锁死在完美目标线，绝不剪毁
      if (st.len <= st.target) {
        st.len = st.target;
        st.locked = true;
        st.overcut = false;
        return;
      }
      st.len = Math.max(st.target, st.len - delta * 1.35);
    } else {
      if (st.len <= 0.08) return;
      st.len = Math.max(0.08, st.len - delta);
    }

    var wasOver = st.overcut;
    var wasLocked = st.locked;
    evaluateStrandStatus(st, tol);

    if (SB.Audio) SB.Audio.snip();
    spawnParticles(fxX || 200, fxY || 320, cust.style.hairColor, 4, 'hair');

    if (!wasLocked && st.locked) {
      spawnParticles(fxX || 200, fxY || 320, '#FFD972', 6, 'spark');
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
        try { KwaiDevice.vibrateShort('light'); } catch (e) {}
      }
    }

    if (!wasOver && st.overcut) {
      cust.mood = 'shocked';
      cust.overcutTriggered = true;
      state.shakePower = 9;
      if (SB.Audio) SB.Audio.oops();
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
        try { KwaiDevice.vibrateShort('heavy'); } catch (e) {}
      }
      spawnFloat('哎哟！剪过线啦！', fxX || 207, (fxY || 300) - 24, '#FF6B5E', 18);
    } else {
      cust.mood = 'happy';
    }

    // 检查是否全束都进入完美锁区（自动高光提示，若黄金剪刀/自动副手则流畅结算）
    var allDone = true;
    var allPerfect = true;
    for (var i = 0; i < cust.strands.length; i++) {
      if (cust.strands[i].len > cust.strands[i].target + tol) allDone = false;
      if (!cust.strands[i].locked) allPerfect = false;
    }
    if (allPerfect) {
      cust.mood = 'amazed';
      settleHaircut(false, true);
    } else if (allDone && cust.overcutTriggered) {
      // 已经剪秃过头
      settleHaircut(false, false);
    }
  }

  // 一键精准推剪脉冲（单手点击友好 & 兼顾划屏微操）
  function pulseTrimCustomer() {
    var cust = state.currentCustomer;
    if (!cust || cust.settled || state.phase !== 'playing') return;
    var layoutW = (window.AIGCUtils && AIGCUtils.Layout && AIGCUtils.Layout.w) || 414;
    var golden = hasGoldenScissors();
    var trimmedAny = false;
    for (var i = 0; i < cust.strands.length; i++) {
      var st = cust.strands[i];
      var diff = st.len - st.target;
      if (diff > 0.01) {
        var step = golden ? diff : Math.min(diff, 0.24);
        trimStrand(i, step, layoutW * 0.5 + (i - 3) * 20, 310);
        trimmedAny = true;
        if (cust.settled) break;
      }
    }
    if (!trimmedAny && !cust.settled) {
      settleHaircut(false, false);
    }
  }

  function settleHaircut(pushCard, autoPerfect) {
    var cust = state.currentCustomer;
    if (!cust || cust.settled) return;
    cust.settled = true;

    var tol = cust.style.tolerance;
    var lockedCnt = 0;
    var overCnt = 0;
    var uncutCnt = 0;
    for (var i = 0; i < cust.strands.length; i++) {
      evaluateStrandStatus(cust.strands[i], tol);
      if (cust.strands[i].locked) lockedCnt++;
      else if (cust.strands[i].overcut) overCnt++;
      else uncutCnt++;
    }

    var tier = getTierInfo();
    var baseFee = Math.round((tier.basePrice + cust.style.bonusPrice * 0.45));
    if (state.storyFlags.xiaohu_partner) baseFee = Math.round(baseFee * 1.35);
    if (state.supply < 20) baseFee = Math.round(baseFee * 0.72);

    var layoutW = (window.AIGCUtils && AIGCUtils.Layout && AIGCUtils.Layout.w) || 414;
    var cx = layoutW * 0.5;
    var cy = 285;

    var earned = 0;
    var repDelta = 0;
    var gradeText = '';

    if (overCnt >= 2) {
      // 剪毁翻车！赔礼扣口碑
      earned = -Math.max(15, Math.round(tier.basePrice * 0.6));
      repDelta = -5;
      state.combo = 0;
      state.overcutCount++;
      cust.mood = 'shocked';
      gradeText = '剪毁赔礼 ' + earned + '元';
      if (SB.Audio) SB.Audio.oops();
      state.shakePower = 12;
      spawnFloat(gradeText, cx, cy, '#FF5C52', 24);
      showToast('剪过虚线啦！赔礼道歉口碑 -5', 2200);
    } else if (autoPerfect || (lockedCnt >= 6 && overCnt === 0)) {
      // 惊艳满分！
      state.combo++;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      state.perfectCuts++;
      var mult = 1.45 + Math.min(0.6, (state.combo - 1) * 0.12);
      if (hasGoldenScissors()) mult *= 2;
      if (state.viralBoostToday) mult *= 2;
      earned = Math.round(baseFee * mult);
      repDelta = state.viralBoostToday ? 5 : 3;
      cust.mood = 'amazed';
      unlockHair(cust.style.id);
      gradeText = '+¥' + earned + ' 惊艳满分!';
      state.hitstopUntil = nowMs() + 40; // 40ms 微顿帧爽感
      state.chairBounce = 1.25;
      if (SB.Audio) { SB.Audio.perfect(); SB.Audio.coin(); }
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
        try { KwaiDevice.vibrateShort('medium'); } catch (e) {}
      }
      spawnParticles(cx, cy, '#FFD972', 24, 'spark');
      spawnParticles(cx, cy, '#D63A2F', 10, 'spark');
      spawnFloat(gradeText, cx, cy - 10, '#FFD972', 28);
      if (state.combo >= 2) {
        spawnFloat(state.combo + ' 连精准手艺！', cx, cy - 46, '#6AF2B4', 18);
      }
    } else {
      // 合格满意
      var okMult = state.viralBoostToday ? 2.0 : 1.0;
      if (uncutCnt >= 4) okMult *= 0.65;
      earned = Math.round(baseFee * okMult);
      repDelta = uncutCnt >= 4 ? -1 : 1;
      state.combo = 0;
      unlockHair(cust.style.id);
      cust.mood = 'happy';
      gradeText = '+¥' + earned + ' 街坊满意';
      if (SB.Audio) SB.Audio.coin();
      spawnParticles(cx, cy, '#FFD972', 12, 'spark');
      spawnFloat(gradeText, cx, cy, '#FFF0A8', 23);
    }

    // 办卡推销 vs 15元纯手艺博弈
    if (pushCard && overCnt < 2) {
      var cardBonus = Math.round(baseFee * 1.4 + 45);
      earned += cardBonus;
      repDelta -= 4;
      state.cardPush = clamp(state.cardPush + 7, 0, 100);
      state.conscience = clamp(state.conscience - 5, 0, 100);
      spawnFloat('推卡额外 +¥' + cardBonus + ' (口碑-4)', cx, cy + 28, '#FF9EC7', 16);
    } else if (overCnt < 2) {
      state.conscience = clamp(state.conscience + 2, 0, 100);
    }

    state.money += earned;
    if (earned > 0) {
      state.totalRevenue += earned;
      state.dayRevenue += earned;
    }
    state.rep = clamp(state.rep + repDelta, 0, 100);

    var energyCost = state.storyFlags.xiaohu_partner ? 5 : 9;
    state.energy = clamp(state.energy - energyCost, 0, 100);
    state.supply = clamp(state.supply - 6, 0, 100);
    state.cutsCompleted++;
    state.customersLeftToday = Math.max(0, state.customersLeftToday - 1);

    // 精力归零进医院扣款机制
    if (state.energy <= 0) {
      state.money -= 160;
      state.energy = 45;
      state.customersLeftToday = 0;
      showToast('累倒进医院吊水！花费 ¥160，今日提前歇业休养', 3000);
    }

    // 检查是否口碑清零
    if (state.rep <= 0) {
      triggerEndingNow(true);
      return;
    }

    saveRunSnapshot();

    // 稍作停顿（或立即流转）进入下一位客人 / 今日剧情事件 / 生死考 / 打烊
    setTimeout(function () {
      if (state.phase === 'ending') return;
      advanceDayFlow();
    }, 320);
  }

  function advanceDayFlow() {
    if (state.phase === 'ending') return;

    // 1. 若还有客人未剪完，生成下一位
    if (state.customersLeftToday > 0) {
      spawnCustomer(false);
      state.phase = 'playing';
      return;
    }

    // 2. 每日一次深度事件（优先跨天回旋镖暗线，其次 34 专属行业事件）
    if (!state.eventDoneToday) {
      state.eventDoneToday = true;
      var arcNode = SB.getStoryArcNode ? SB.getStoryArcNode(state.day, state.storyFlags) : null;
      if (arcNode) {
        openEventModal(arcNode, true);
        return;
      }
      var indEvent = pickIndustryEvent();
      if (indEvent) {
        openEventModal(indEvent, false);
        return;
      }
    }

    // 3. 每 5 天高潮生死考（Day 5 / 10 / 15 / 20 / 25）
    if (!state.milestoneDoneToday && SB.MILESTONE_EXAMS && SB.MILESTONE_EXAMS[state.day]) {
      state.milestoneDoneToday = true;
      state.activeMilestone = SB.MILESTONE_EXAMS[state.day];
      state.phase = 'milestone';
      state.modalOpenedAt = nowMs();
      if (SB.Audio) SB.Audio.pop();
      return;
    }

    // 4. 全部完成，进入今日打烊结算板
    if (state.day >= state.maxDays) {
      triggerEndingNow(false);
    } else {
      state.phase = 'day_end';
      state.modalOpenedAt = nowMs();
      if (SB.Audio) SB.Audio.coin();
      saveRunSnapshot();
    }
  }

  function pickIndustryEvent() {
    var list = SB.INDUSTRY_EVENTS || [];
    var pool = [];
    for (var i = 0; i < list.length; i++) {
      var ev = list[i];
      if (!state.usedEventIds[ev.id] && ev.minDay <= state.day) {
        pool.push(ev);
      }
    }
    if (!pool.length) {
      // 若都触发过则重置池
      for (var j = 0; j < list.length; j++) {
        if (list[j].minDay <= state.day) pool.push(list[j]);
      }
    }
    if (!pool.length) return null;
    var chosen = pool[(state.day * 7 + state.cutsCompleted) % pool.length];
    state.usedEventIds[chosen.id] = true;
    return chosen;
  }

  function openEventModal(evObj, isArc) {
    state.activeEvent = {
      data: evObj,
      isArc: !!isArc,
      feedback: null
    };
    state.phase = 'event';
    state.modalOpenedAt = nowMs();
    if (SB.Audio) SB.Audio.pop();
  }

  function applyEffect(eff, setFlags) {
    if (!eff) return;
    if (eff.money) {
      state.money += eff.money;
      if (eff.money > 0) {
        state.totalRevenue += eff.money;
        state.dayRevenue += eff.money;
      }
    }
    if (eff.rep) state.rep = clamp(state.rep + eff.rep, 0, 100);
    if (eff.energy) state.energy = clamp(state.energy + eff.energy, 5, 100);
    if (eff.supply) state.supply = clamp(state.supply + eff.supply, 0, 100);
    if (eff.conscience) state.conscience = clamp(state.conscience + eff.conscience, 0, 100);
    if (eff.cardPush) state.cardPush = clamp(state.cardPush + eff.cardPush, 0, 100);
    if (eff.unlockHair) unlockHair(eff.unlockHair);

    if (setFlags) {
      var keys = Object.keys(setFlags);
      for (var i = 0; i < keys.length; i++) {
        state.storyFlags[keys[i]] = setFlags[keys[i]];
      }
    }
  }

  function resolveEventChoice(choiceIdx) {
    if (state.phase !== 'event' || !state.activeEvent) return;
    if (nowMs() - state.modalOpenedAt < 350) return;
    if (state.activeEvent.feedback) {
      // 已经显示反馈，点击继续流转
      state.activeEvent = null;
      if (state.rep <= 0 || state.money < -600) {
        triggerEndingNow(true);
        return;
      }
      advanceDayFlow();
      return;
    }

    var choices = state.activeEvent.data.choices || [];
    var c = choices[choiceIdx] || choices[0];
    if (!c) return;
    applyEffect(c.effect, c.setFlags);
    if (SB.Audio) SB.Audio.coin();
    if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
      try { KwaiDevice.vibrateShort('light'); } catch (e) {}
    }
    state.activeEvent.feedback = c.feedback || '抉择已生效，街头风云暗流涌动。';
    state.modalOpenedAt = nowMs();
    saveRunSnapshot();
  }

  function resolveMilestoneChoice(choiceIdx) {
    if (state.phase !== 'milestone' || !state.activeMilestone) return;
    if (nowMs() - state.modalOpenedAt < 350) return;
    var choices = state.activeMilestone.choices || [];
    var c = choices[choiceIdx] || choices[0];
    if (!c) return;
    applyEffect(c.effect, null);
    if (SB.Audio) SB.Audio.upgrade();
    showToast(c.resultText || '考核完成！', 2800);
    state.activeMilestone = null;

    if (c.effect && c.effect.triggerEnding) {
      triggerEndingNow(false);
      return;
    }
    if (state.money < -350 || state.rep <= 0) {
      triggerEndingNow(true);
      return;
    }
    advanceDayFlow();
  }

  function restockSupply() {
    var cost = 45;
    if (state.money < cost) {
      showToast('资金不足 ¥45，先剪几单回回血吧！', 1800);
      return false;
    }
    state.money -= cost;
    state.supply = clamp(state.supply + 45, 0, 100);
    if (SB.Audio) SB.Audio.pop();
    showToast('补齐鲜活洗护耗材 +45%（花费 ¥45）', 1800);
    return true;
  }

  function quickRestEnergy() {
    if (state.energy >= 96) {
      showToast('精力充沛，挥推子正带劲！', 1500);
      return false;
    }
    var cost = 20;
    if (state.money >= cost) state.money -= cost;
    state.energy = clamp(state.energy + 32, 0, 100);
    if (SB.Audio) SB.Audio.pop();
    showToast('敷了条热毛巾喝口浓茶，老板精力 +32！', 1800);
    return true;
  }

  function tryUpgradeShop() {
    if (state.shopTier >= 5) {
      showToast('已是最高 Ⅴ 阶首席总监沙龙！', 1800);
      return false;
    }
    var nextTier = getTierInfo(state.shopTier + 1);
    if (state.money < nextTier.upgradeCost) {
      showToast('资金不足，还差 ¥' + (nextTier.upgradeCost - state.money), 2000);
      return false;
    }
    if (state.rep < nextTier.minRep) {
      showToast('口碑需达到 ' + nextTier.minRep + ' 才撑得起新门面！', 2000);
      return false;
    }
    state.money -= nextTier.upgradeCost;
    state.shopTier++;
    state.rep = clamp(state.rep + 8, 0, 100);
    state.chairBounce = 1.4;
    if (SB.Audio) SB.Audio.upgrade();
    if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
      try { KwaiDevice.vibrateShort('medium'); } catch (e) {}
    }
    var layoutW = (window.AIGCUtils && AIGCUtils.Layout && AIGCUtils.Layout.w) || 414;
    spawnParticles(layoutW * 0.5, 220, '#FFD972', 32, 'spark');
    spawnParticles(layoutW * 0.5, 220, '#D63A2F', 18, 'spark');
    showToast('店铺升阶！晋升「' + nextTier.name + '」！', 2600);
    saveRunSnapshot();
    return true;
  }

  function startNextDay() {
    if (state.day >= state.maxDays) {
      triggerEndingNow(false);
      return;
    }
    state.day++;
    state.dayRevenue = 0;
    state.eventDoneToday = false;
    state.milestoneDoneToday = false;
    state.doubleClaimedToday = false;
    state.viralBoostToday = false;
    // 隔夜损耗与睡眠回血
    state.supply = clamp(state.supply - 8, 0, 100);
    state.energy = clamp(state.energy + 38, 0, 100);
    var tier = getTierInfo();
    var count = tier.dailyCustomers;
    if (state.rep < 25) count = Math.max(1, count - 1);
    state.customersTotalToday = count;
    state.customersLeftToday = count;
    state.phase = 'playing';
    spawnCustomer(false);
    if (SB.Audio) SB.Audio.pop();
    showToast('第 ' + state.day + ' 天开门大吉！隔夜耗材微耗，精神满满！', 2000);
    saveRunSnapshot();
  }

  function triggerEndingNow(isBankrupt) {
    state.bankrupt = !!isBankrupt;
    var ending = SB.evaluateEnding ? SB.evaluateEnding(state, meta) : null;
    state.activeEnding = ending;
    state.phase = 'ending';
    state.modalOpenedAt = nowMs();

    meta.playthroughCount = (meta.playthroughCount || 0) + 1;
    if (state.totalRevenue > (meta.bestRevenue || 0)) {
      meta.bestRevenue = state.totalRevenue;
    }
    if (ending && ending.id) {
      meta.unlockedEndings[ending.id] = true;
    }
    saveMeta(meta);
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.removeSync) {
        KwaiStorage.removeSync(SAVE_RUN_KEY);
      }
    } catch (e) {}
    if (SB.Audio) {
      if (isBankrupt) SB.Audio.oops(); else SB.Audio.upgrade();
    }
  }

  function restartGame() {
    state = createInitialState();
    spawnCustomer(true);
    if (SB.Audio) SB.Audio.setPaused(false);
    showToast('老槐树重新开张！滑动或轻点修剪第一位大爷！', 2200);
    saveRunSnapshot();
  }

  // =========================================================================
  // 4 个剧情融合型激励点位（接入 KwaiAd.showRewarded）
  // =========================================================================
  var REWARD_CONFIGS = {
    golden_scissors: {
      id: 'golden_scissors',
      title: '开启黄金剪刀辅助线',
      desc: '60秒内每次理发自动精准锁绿不越线，必出惊艳满分造型且赏金翻倍！',
      apply: function () {
        state.goldenScissorsUntil = nowMs() + 60000;
        if (SB.Audio) SB.Audio.upgrade();
        showToast('黄金剪刀已激活（60秒必出满分双倍赏）！', 2400);
      }
    },
    tony_assistant: {
      id: 'tony_assistant',
      title: '请金牌副手代剪 60 秒',
      desc: '资深副手立即接管剪刀高速出单 60 秒，同时为你恢复 +35 老板精力！',
      apply: function () {
        state.tonyAssistantUntil = nowMs() + 60000;
        state.energy = clamp(state.energy + 35, 0, 100);
        if (SB.Audio) SB.Audio.upgrade();
        showToast('金牌副手已就位！自动代剪 60 秒 + 精力回血！', 2400);
      }
    },
    viral_video: {
      id: 'viral_video',
      title: '网红改造视频同城爆火',
      desc: '今日客流飙升、客单全部翻倍，口碑额外 +10！',
      apply: function () {
        state.viralBoostToday = true;
        state.rep = clamp(state.rep + 10, 0, 100);
        if (SB.Audio) SB.Audio.upgrade();
        showToast('改造视频冲上同城热榜！今日客单全翻倍！', 2400);
      }
    },
    double_revenue: {
      id: 'double_revenue',
      title: '打烊营业额双倍入账',
      desc: '今日辛苦营业额额外翻倍结算，加快店铺升阶步伐！',
      apply: function () {
        if (state.doubleClaimedToday) return;
        state.doubleClaimedToday = true;
        var bonus = Math.max(45, state.dayRevenue);
        state.money += bonus;
        state.totalRevenue += bonus;
        state.dayRevenue += bonus;
        if (SB.Audio) SB.Audio.coin();
        showToast('打烊双倍结算成功！额外入账 +¥' + bonus, 2400);
      }
    }
  };

  function requestRewardedAction(slotId) {
    var cfg = REWARD_CONFIGS[slotId];
    if (!cfg) return;
    if (slotId === 'double_revenue' && state.doubleClaimedToday) {
      showToast('今日打烊双倍已领取过啦！', 1600);
      return;
    }
    if (slotId === 'viral_video' && state.viralBoostToday) {
      showToast('今日同城爆火引流已生效！', 1600);
      return;
    }

    var onRewarded = function () {
      cfg.apply();
      saveRunSnapshot();
    };
    var onCancel = function () {
      showToast('已取消体验，未发放激励奖励', 1800);
    };

    // 真实快手环境直接调 KwaiAd.showRewarded；本地 H5 预览弹纯 Canvas 零等待激励体验遮罩，供确认发奖与右上角×取消不发奖双测
    if (typeof ks !== 'undefined' && typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
      KwaiAd.showRewarded(onRewarded, onCancel);
    } else {
      state.adPreview = {
        slotId: slotId,
        title: cfg.title,
        desc: cfg.desc,
        openedAt: nowMs(),
        onRewarded: onRewarded,
        onCancel: onCancel
      };
    }
  }

  function confirmAdPreview() {
    var prev = state.adPreview;
    if (!prev) return;
    state.adPreview = null;
    if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
      KwaiAd.showRewarded(prev.onRewarded, prev.onCancel);
    } else if (prev.onRewarded) {
      prev.onRewarded();
    }
  }

  function cancelAdPreview() {
    var prev = state.adPreview;
    if (!prev) return;
    state.adPreview = null;
    if (prev.onCancel) prev.onCancel();
  }

  // =========================================================================
  // 暂停、分享、桌面快捷方式、录屏、生命周期
  // =========================================================================
  function togglePause(forcePause) {
    if (state.adPreview) return;
    if (state.phase === 'paused' && forcePause !== true) {
      state.phase = state.prevPhase || 'playing';
      if (SB.Audio) SB.Audio.setPaused(false);
    } else if (state.phase !== 'paused') {
      state.prevPhase = state.phase;
      state.phase = 'paused';
      state.modalOpenedAt = nowMs();
      if (SB.Audio) SB.Audio.setPaused(true);
    }
  }

  function openOverlay(name) {
    if (state.phase !== 'atlas' && state.phase !== 'upgrade' && state.phase !== 'paused') {
      state.prevPhase = state.phase;
    }
    state.phase = name;
    state.modalOpenedAt = nowMs();
    if (SB.Audio) SB.Audio.pop();
  }

  function closeOverlay() {
    state.phase = state.prevPhase || 'playing';
    if (SB.Audio) SB.Audio.setPaused(false);
  }

  function shareReport() {
    var title = '我在《街头理发店》干到第' + state.day + '天，累计营收¥' + state.totalRevenue + '！';
    if (state.activeEnding) {
      title = '从15元路边推子逆袭「' + state.activeEnding.title + '」，你敢来挑战不？';
    }
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost.shareAppMessage) {
      KwaiRepost.shareAppMessage({
        title: title,
        query: { from: 'report', day: state.day, rev: state.totalRevenue },
        onSuccess: function () { showToast('战报已分享给好友！', 2000); },
        onCancel: function () { showToast('已取消分享', 1400); },
        onFail: function () { showToast('本地预览已生成分享战报卡片！', 2000); }
      });
    } else {
      showToast('已复制战报卡片准备分享！', 1800);
    }
  }

  function triggerShortcutAdd() {
    if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.add) {
      KwaiShortcut.add({
        onSuccess: function () {
          meta.shortcutAdded = true;
          saveMeta(meta);
          state.money += 88;
          showToast('已添加到桌面！获赠开张礼金 +¥88', 2200);
        },
        onFail: function (err) {
          // 静默捕获 iOS -10005 或非快手环境
          if (err && err.code === -10005) {
            state.shortcutAvailable = false;
            return;
          }
          showToast('快手客户端内可一键添加桌面领每日回访礼', 2000);
        }
      });
    }
  }

  function toggleRecordHighlight() {
    if (typeof KwaiRecord === 'undefined' || !KwaiRecord.getRecorder) {
      showToast('当前为本地预览环境，快手端将自动开启高光录屏', 2000);
      return;
    }
    var rec = null;
    try { rec = KwaiRecord.getRecorder(); } catch (e) { rec = null; }
    if (!rec) {
      showToast('本地预览已记录本局高光战报，快手端支持一键发视频！', 2200);
      return;
    }
    try {
      if (!state.recordingActive) {
        KwaiRecord.start();
        state.recordingActive = true;
        showToast('高光录屏已开启！', 1800);
      } else {
        KwaiRecord.stop();
        state.recordingActive = false;
        if (state.recordedVideoId) {
          KwaiRecord.publishVideo({
            video: state.recordedVideoId,
            query: 'from=barber_record',
            onSuccess: function () { showToast('高光视频发布成功！', 2000); },
            onFail: function () { showToast('已保存高光片段', 1800); }
          });
        } else {
          showToast('高光片段已录制完成', 1800);
        }
      }
    } catch (e) {
      state.recordingActive = false;
      showToast('设备暂不支持录屏，已自动降级为图文战报', 2000);
    }
  }

  function saveRunSnapshot() {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.setSync) {
        KwaiStorage.setSync(SAVE_RUN_KEY, {
          day: state.day,
          money: state.money,
          totalRevenue: state.totalRevenue,
          supply: state.supply,
          rep: state.rep,
          energy: state.energy,
          conscience: state.conscience,
          cardPush: state.cardPush,
          shopTier: state.shopTier,
          storyFlags: state.storyFlags
        });
      }
    } catch (e) {}
  }

  function initPlatformServices() {
    if (SB.Art && SB.Art.preloadAll) SB.Art.preloadAll();

    if (typeof KwaiRender !== 'undefined' && KwaiRender.setPreferredFramesPerSecond) {
      try { KwaiRender.setPreferredFramesPerSecond(60); } catch (e) {}
    }

    if (typeof KwaiRepost !== 'undefined' && KwaiRepost.registerSystemShare) {
      try {
        KwaiRepost.registerSystemShare({
          title: '街头理发店：从15元老推子逆袭首席总监，你敢挑战不？',
          query: { from: 'system_share' }
        });
      } catch (e) {}
    }

    if (typeof KwaiBase !== 'undefined') {
      try {
        if (KwaiBase.getLaunchOptions) KwaiBase.getLaunchOptions();
        if (KwaiBase.onHide) KwaiBase.onHide(function () { togglePause(true); });
        if (KwaiBase.onShow) KwaiBase.onShow(function () {});
      } catch (e) {}
    }

    if (typeof KwaiShortcut !== 'undefined') {
      try {
        if (KwaiShortcut.isFromShortcut && KwaiShortcut.isFromShortcut()) {
          var stamp = todayStamp();
          if (meta.shortcutGiftDate !== stamp) {
            meta.shortcutGiftDate = stamp;
            saveMeta(meta);
            state.money += 120;
            state.supply = clamp(state.supply + 20, 0, 100);
            showToast('桌面回访每日礼到账：资金 +¥120、耗材 +20%！', 2800);
          }
        }
        if (KwaiShortcut.check) {
          KwaiShortcut.check({
            onSuccess: function () { state.shortcutAvailable = false; },
            onFail: function (err) {
              if (err && err.code === -10005) state.shortcutAvailable = false;
            }
          });
        }
      } catch (e) {}
    }

    if (typeof KwaiRecord !== 'undefined' && KwaiRecord.on) {
      try {
        KwaiRecord.on('stop', function (res) {
          if (res && res.videoID) state.recordedVideoId = res.videoID;
        });
      } catch (e) {}
    }
  }

  function tickSimulation(dtSec, now) {
    if (state.phase === 'paused' || state.adPreview) return;

    if (SB.Audio) SB.Audio.tickBgm(now);

    // 40ms 微顿帧期间冻结粒子与弹性更新，制造爽感顿挫
    if (now < state.hitstopUntil) return;

    if (state.shakePower > 0) {
      state.shakePower = Math.max(0, state.shakePower - dtSec * 36);
    }
    if (state.chairBounce > 0) {
      state.chairBounce = Math.max(0, state.chairBounce - dtSec * 4.5);
    }

    // 金牌副手自动代剪
    if (state.phase === 'playing' && hasTonyAssistant() && state.currentCustomer && !state.currentCustomer.settled) {
      state.tonyAutoTick += dtSec;
      if (state.tonyAutoTick >= 0.22) {
        state.tonyAutoTick = 0;
        pulseTrimCustomer();
      }
    }

    // 更新粒子
    for (var i = state.particles.length - 1; i >= 0; i--) {
      var p = state.particles[i];
      if (now - p.born > p.life) {
        state.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.rot += p.vrot * dtSec;
    }

    // 更新飘字
    for (var j = state.floatingTexts.length - 1; j >= 0; j--) {
      var ft = state.floatingTexts[j];
      if (now - ft.born > ft.life) {
        state.floatingTexts.splice(j, 1);
        continue;
      }
      ft.y += ft.vy * dtSec;
      ft.vy *= 0.96;
    }
  }

  // 启动即刻生成第一位老槐树王大爷（零教程阻断，15秒瞬爽！）
  spawnCustomer(true);
  initPlatformServices();

  SB.State = state;
  SB.Meta = meta;
  SB.Logic = {
    getState: function () { return state; },
    getMeta: function () { return meta; },
    getTierInfo: getTierInfo,
    nowMs: nowMs,
    hasGoldenScissors: hasGoldenScissors,
    hasTonyAssistant: hasTonyAssistant,
    trimStrand: trimStrand,
    pulseTrimCustomer: pulseTrimCustomer,
    settleHaircut: settleHaircut,
    resolveEventChoice: resolveEventChoice,
    resolveMilestoneChoice: resolveMilestoneChoice,
    restockSupply: restockSupply,
    quickRestEnergy: quickRestEnergy,
    tryUpgradeShop: tryUpgradeShop,
    startNextDay: startNextDay,
    restartGame: restartGame,
    togglePause: togglePause,
    openOverlay: openOverlay,
    closeOverlay: closeOverlay,
    requestRewardedAction: requestRewardedAction,
    confirmAdPreview: confirmAdPreview,
    cancelAdPreview: cancelAdPreview,
    shareReport: shareReport,
    triggerShortcutAdd: triggerShortcutAdd,
    toggleRecordHighlight: toggleRecordHighlight,
    showToast: showToast,
    tickSimulation: tickSimulation
  };
})();
