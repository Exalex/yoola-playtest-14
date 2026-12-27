/**
 * game-state.js — 《菜场猪肉档：一刀准传奇》核心数值状态机、凌晨行情、划屏一刀准微操、
 * 3条跨天回旋镖暗线、32个行业事件、每5天生死考、4处主动激励与全量快手平台能力接入。
 */
(function () {
  var PB = window.PorkButcher = window.PorkButcher || {};

  var STORAGE_META_KEY = 'pb_meta_v1';
  var STORAGE_RUN_KEY = 'pb_run_v1';
  var MAX_DAYS = 25;

  // 4处剧情融合型激励点位配置（零违禁词，全走 KwaiAd.showRewarded）
  var REWARD_SLOTS = {
    ruler_guide: {
      id: 'ruler_guide',
      title: '开启神刀斤两标尺线',
      btnLabel: '▶ 神刀标尺',
      desc: '60秒内案板亮起黄金斤两标尺与精准微吸，刀刀足秤触发双倍神刀赏！',
      benefitTag: '60秒标尺 + 双倍神刀赏'
    },
    sausage_order: {
      id: 'sausage_order',
      title: '接年底500斤灌香肠翻身大单',
      btnLabel: '▶ 500斤灌肠单',
      desc: '社区与园区加急代灌500斤广式/川味腊肠，无需耗精力立收高额毛利并涨口碑！',
      benefitTag: '暴赚加工费 + 口碑+6 + 腊味图鉴'
    },
    slaughter_tip: {
      id: 'slaughter_tip',
      title: '凌晨屠宰场老陈内幕行情',
      btnLabel: '▶ 屠宰场内幕',
      desc: '提前锁定今日暴涨抢手部位（全天该部位售价+45%），老陈再直送8斤头批鲜肉！',
      benefitTag: '热销部位+45% + 送8斤鲜肉'
    },
    double_revenue: {
      id: 'double_revenue',
      title: '今日收档营业额双倍领取',
      btnLabel: '▶ 双倍收档款',
      desc: '把今天辛苦斩肉与灌肠的全部营业额再额外领取一份，助你加速升阶新铺面！',
      benefitTag: '当日营业额 ×2 入账'
    }
  };

  function nowMs() {
    if (window.AIGCUtils && typeof AIGCUtils._now === 'function') {
      return AIGCUtils._now();
    }
    return Date.now();
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function todayDateKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  // ── 持久化跨局图鉴与成就（KwaiStorage） ──────────────────────────────────
  var meta = {
    runsCompleted: 0,
    bestRevenue: 0,
    bestPerfectCuts: 0,
    unlockedAtlas: {},
    unlockedEndings: {},
    shortcutClaimedDate: '',
    shortcutAdded: false
  };

  function loadMeta() {
    if (typeof KwaiStorage === 'undefined' || !KwaiStorage.getSync) return;
    try {
      var saved = KwaiStorage.getSync(STORAGE_META_KEY);
      if (saved && typeof saved === 'object') {
        meta.runsCompleted = saved.runsCompleted || 0;
        meta.bestRevenue = saved.bestRevenue || 0;
        meta.bestPerfectCuts = saved.bestPerfectCuts || 0;
        meta.unlockedAtlas = saved.unlockedAtlas || {};
        meta.unlockedEndings = saved.unlockedEndings || {};
        meta.shortcutClaimedDate = saved.shortcutClaimedDate || '';
        meta.shortcutAdded = !!saved.shortcutAdded;
      }
    } catch (e) {}
  }

  function saveMeta() {
    if (typeof KwaiStorage === 'undefined' || !KwaiStorage.setSync) return;
    try {
      KwaiStorage.setSync(STORAGE_META_KEY, meta);
    } catch (e) {}
  }

  // ── 当前局状态 ────────────────────────────────────────────────────────────
  var state = null;

  function createFreshState() {
    var startMs = nowMs();
    var s = {
      phase: 'playing', // playing | market | sausage | event | milestone | day_end | upgrade | atlas | paused | ending
      prevPhase: 'playing',
      day: 1,
      maxDays: MAX_DAYS,
      sessionStartMs: startMs,

      // 四维核心数值 + 隐藏良心度
      money: 680,
      totalRevenue: 0,
      dayRevenue: 0,
      stock: 18,
      freshness: 96,
      reputation: 54,
      stamina: 92,
      conscience: 56,

      // 铺面与装备流派
      shopTier: 1,
      upgrades: { cleaver: 0, cooler: 0, stuffer: 0, helper: 0 },
      dailyPassiveBonus: 0,

      // 统计指标
      cutsCompleted: 0,
      perfectCuts: 0,
      combo: 0,
      bestCombo: 0,
      sausageBatches: 0,
      sausageToday: 0,
      soupClearToday: false,
      customersTotalToday: 3,
      customersServedToday: 0,
      eventDoneToday: false,
      milestoneDoneToday: false,
      usedEventIds: {},
      triggeredStoryIds: {},

      // 暗线状态机
      storyFlags: {},
      storyLog: [],
      atlasUnlocked: {},

      // 凌晨行情（每日刷新）
      marketPrices: {},
      insiderCutId: null,
      insiderClaimedDay: 0,
      sausageOrderClaimedDay: 0,
      doubleClaimedDay: 0,
      rulerUntilMs: 0,

      // 当前顾客与一刀准案板微操状态
      customer: null,
      slab: null,
      cleaverPos: { ratio: 0.5, active: false, chopping: false, chopAnim: 0 },
      splitAnim: null, // { cutRatio, cutWeight, targetWeight, grade, earned, timer, maxTimer }
      dayEndOpenMs: 0,

      // 模态面板
      activeEvent: null,
      activeMilestone: null,
      activeEnding: null,
      adPreview: null,
      earlyExitReason: null,

      // 动效与反馈
      hitstopMs: 0,
      shakePower: 0,
      particles: [],
      floatTexts: [],
      toastText: '',
      toastUntilMs: 0,
      cheerBubble: null,
      hospitalFlash: 0,

      // 平台能力运行态
      shortcutAvailable: true,
      recordingActive: false,
      recordedVideoId: null
    };

    // 继承跨局已解锁图鉴用于展示
    var ak = Object.keys(meta.unlockedAtlas || {});
    for (var i = 0; i < ak.length; i++) {
      s.atlasUnlocked[ak[i]] = true;
    }

    rollDailyMarket(s, true);
    spawnNextCustomer(s, true);
    return s;
  }

  function saveRunSnapshot() {
    if (!state || typeof KwaiStorage === 'undefined' || !KwaiStorage.setSync) return;
    try {
      var snap = {
        day: state.day,
        money: state.money,
        totalRevenue: state.totalRevenue,
        stock: state.stock,
        freshness: state.freshness,
        reputation: state.reputation,
        stamina: state.stamina,
        conscience: state.conscience,
        shopTier: state.shopTier,
        upgrades: state.upgrades,
        dailyPassiveBonus: state.dailyPassiveBonus,
        cutsCompleted: state.cutsCompleted,
        perfectCuts: state.perfectCuts,
        bestCombo: state.bestCombo,
        sausageBatches: state.sausageBatches,
        storyFlags: state.storyFlags,
        storyLog: state.storyLog,
        usedEventIds: state.usedEventIds,
        triggeredStoryIds: state.triggeredStoryIds
      };
      KwaiStorage.setSync(STORAGE_RUN_KEY, snap);
    } catch (e) {}
  }

  function clearRunSnapshot() {
    if (typeof KwaiStorage === 'undefined' || !KwaiStorage.removeSync) return;
    try { KwaiStorage.removeSync(STORAGE_RUN_KEY); } catch (e) {}
  }

  // ── 音效 / 震动 / 飘字 / 粒子辅助 ────────────────────────────────────────
  function vibrate(level) {
    if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
      try { KwaiDevice.vibrateShort(level || 'medium'); } catch (e) {}
    }
  }

  function showToast(text, durMs) {
    if (!state) return;
    state.toastText = String(text || '');
    state.toastUntilMs = nowMs() + (durMs || 2000);
  }

  function addFloatText(x, y, text, color, size, vy) {
    if (!state) return;
    state.floatTexts.push({
      x: x,
      y: y,
      text: text,
      color: color || '#FFE28A',
      size: size || 20,
      vy: vy || -56,
      life: 1.15,
      maxLife: 1.15
    });
  }

  function spawnParticles(x, y, color, count, speed) {
    if (!state) return;
    var n = count || 12;
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
      var sp = (speed || 120) * (0.55 + Math.random() * 0.75);
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 45,
        size: 3 + Math.random() * 4.5,
        color: color || '#FFD866',
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9
      });
    }
  }

  function unlockAtlas(id) {
    if (!id || !state) return;
    var isNew = !meta.unlockedAtlas[id];
    state.atlasUnlocked[id] = true;
    meta.unlockedAtlas[id] = true;
    if (isNew) {
      saveMeta();
      var items = PB.IndustryData ? PB.IndustryData.ATLAS_ITEMS : [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === id) {
          showToast('图鉴解锁：' + items[i].name + '！', 2200);
          break;
        }
      }
    }
  }

  // ── 凌晨屠宰场行情生成 ────────────────────────────────────────────────────
  function rollDailyMarket(s, isFirstDay) {
    var cuts = PB.IndustryData.PORK_CUTS;
    var trends = [
      { key: 'surge', label: '抢手暴涨', wMult: 1.12, rMult: 1.32, color: '#FF6B4A' },
      { key: 'tight', label: '早市紧俏', wMult: 1.05, rMult: 1.16, color: '#F3BC3E' },
      { key: 'normal', label: '行情平稳', wMult: 1.0, rMult: 1.0, color: '#9AD4FF' },
      { key: 'deal', label: '头批特惠', wMult: 0.76, rMult: 1.05, color: '#5EE2A8' }
    ];
    // 确定性结合随机，保证每天至少有一个暴涨和一个特惠
    var order = [0, 1, 2, 3];
    if (!isFirstDay) {
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = order[i]; order[i] = order[j]; order[j] = t;
      }
    }
    s.marketPrices = {};
    for (var k = 0; k < cuts.length; k++) {
      var cut = cuts[k];
      var tr = trends[order[k]];
      var dayBoost = 1 + (s.day - 1) * 0.014;
      s.marketPrices[cut.id] = {
        cutId: cut.id,
        wholesale: Math.max(8, Math.round(cut.baseWholesale * tr.wMult)),
        retail: Math.round(cut.baseRetail * tr.rMult * dayBoost),
        trendKey: tr.key,
        trendLabel: tr.label,
        trendColor: tr.color,
        insiderHot: false
      };
    }
    s.insiderCutId = null;
  }

  function getShopTierInfo(tier) {
    var list = PB.IndustryData.SHOP_TIERS;
    return list[clamp((tier || 1) - 1, 0, list.length - 1)];
  }

  function hasRulerGuide() {
    return !!(state && state.rulerUntilMs > nowMs());
  }

  function getRulerRemainSec() {
    if (!state) return 0;
    return Math.max(0, Math.ceil((state.rulerUntilMs - nowMs()) / 1000));
  }

  // ── 顾客与案板鲜肉生成 ────────────────────────────────────────────────────
  function spawnNextCustomer(s, isFirstEver) {
    var cuts = PB.IndustryData.PORK_CUTS;
    var custs = PB.IndustryData.CUSTOMER_TEMPLATES;
    var tpl;
    var cut;
    var targetWeight;
    var slabWeight;

    if (isFirstEver) {
      // 首单固定：买菜大妈李婶要 1.20 斤土黑猪五花，整块 2.40 斤（正中一刀即神刀！）
      tpl = custs[0];
      cut = cuts[0];
      targetWeight = 1.20;
      slabWeight = 2.40;
    } else {
      tpl = custs[Math.floor(Math.random() * custs.length)];
      // 若有屠宰场内幕暴涨部位，高概率来买该部位让玩家大赚
      if (s.insiderCutId && Math.random() < 0.65) {
        for (var i = 0; i < cuts.length; i++) {
          if (cuts[i].id === s.insiderCutId) { cut = cuts[i]; break; }
        }
      }
      if (!cut) {
        if (Math.random() < 0.65) {
          for (var c = 0; c < cuts.length; c++) {
            if (cuts[c].id === tpl.cutBias) { cut = cuts[c]; break; }
          }
        }
        if (!cut) cut = cuts[Math.floor(Math.random() * cuts.length)];
      }
      var wList = tpl.weights || [1.0, 1.2, 1.5];
      targetWeight = wList[Math.floor(Math.random() * wList.length)];
      // 整块肉重量在 targetWeight 的 1.45x ~ 2.45x 之间，保证目标切线在 0.36 ~ 0.72 黄金交互区
      var ratioTarget = 0.36 + Math.random() * 0.36;
      slabWeight = Math.round((targetWeight / ratioTarget) * 10) / 10;
      if (slabWeight < targetWeight + 0.5) slabWeight = Math.round((targetWeight + 0.6) * 10) / 10;
    }

    var lineTpl = tpl.lines[Math.floor(Math.random() * tpl.lines.length)];
    var line = lineTpl.replace('{w}', targetWeight.toFixed(1));
    var charInfo = (PB.StoryData && PB.StoryData.CHARACTERS[tpl.id]) || { name: tpl.name, role: '菜场街坊', badge: '客' };

    s.customer = {
      id: tpl.id,
      name: tpl.name,
      role: charInfo.role || '早市老客',
      cutId: cut.id,
      cutName: cut.name,
      cutShort: cut.shortName,
      targetWeight: targetWeight,
      line: line,
      emotion: 'happy',
      enterAnim: 1.0
    };
    s.slab = {
      cut: cut,
      slabWeight: slabWeight,
      targetWeight: targetWeight,
      targetRatio: clamp(targetWeight / slabWeight, 0.14, 0.88),
      squash: 1.0
    };
    s.cleaverPos.ratio = 0.5;
    s.cleaverPos.chopping = false;
    s.cleaverPos.chopAnim = 0;
    s.splitAnim = null;
  }

  // ── 核心微操：划屏 / 落刀一刀准切肉 ────────────────────────────────────────
  function setCleaverRatio(r) {
    if (!state || state.phase !== 'playing' || state.splitAnim || state.adPreview) return;
    var ratio = clamp(r, 0.12, 0.90);
    // 若开启「神刀斤两标尺线」，接近目标线 ±0.08 时温和微吸准星
    if (hasRulerGuide() && state.slab) {
      var diff = Math.abs(ratio - state.slab.targetRatio);
      if (diff <= 0.085) {
        ratio = state.slab.targetRatio + (ratio - state.slab.targetRatio) * 0.12;
      }
    }
    state.cleaverPos.ratio = ratio;
  }

  function executeChop(overrideRatio, fxX, fxY) {
    if (!state || state.phase !== 'playing' || state.splitAnim || state.adPreview || !state.slab) return null;

    // 检查库存不足自动提示快速补货（不死锁）
    if (state.stock < 1) {
      showToast('案板鲜肉告急！快去凌晨行情补货或应急拆鲜！', 1800);
      openOverlay('market');
      return null;
    }

    var ratio = typeof overrideRatio === 'number' ? clamp(overrideRatio, 0.12, 0.90) : state.cleaverPos.ratio;
    // 神刀标尺线开启时自动微吸精准
    var rulerOn = hasRulerGuide();
    if (rulerOn) {
      var rd = Math.abs(ratio - state.slab.targetRatio);
      if (rd <= 0.12) {
        ratio = state.slab.targetRatio;
      }
    }

    var cutWeight = Math.round(state.slab.slabWeight * ratio * 100) / 100;
    var targetWeight = state.slab.targetWeight;
    var err = Math.round(Math.abs(cutWeight - targetWeight) * 100) / 100;

    var cleaverLv = state.upgrades.cleaver || 0;
    var tolBonus = cleaverLv * 0.015;
    var perfectTol = 0.05 + tolBonus;
    var goodTol = 0.14 + tolBonus;
    var okTol = 0.28 + tolBonus;

    var cut = state.slab.cut;
    var tierInfo = getShopTierInfo(state.shopTier);
    var mInfo = state.marketPrices[cut.id] || { retail: cut.baseRetail, insiderHot: false };
    var unitPrice = mInfo.retail * tierInfo.priceMult;
    if (mInfo.insiderHot) unitPrice *= 1.45;
    if ((state.upgrades.cooler || 0) >= 3) unitPrice *= 1.12;
    if ((state.upgrades.helper || 0) >= 2) unitPrice *= 1.10;
    // 鲜度与口碑系数
    var freshFactor = 0.72 + clamp(state.freshness, 20, 100) * 0.0038;
    var repFactor = 0.85 + clamp(state.reputation, 10, 100) * 0.0035;
    var baseSale = Math.round(targetWeight * unitPrice * freshFactor * repFactor);

    var grade = 'ok';
    var gradeLabel = '手稳足秤';
    var tip = 0;
    var repDelta = 0;
    var consDelta = 0;
    var cheerMsg = '';

    if (err <= perfectTol) {
      grade = 'perfect';
      state.combo++;
      if (state.combo > state.bestCombo) state.bestCombo = state.combo;
      state.perfectCuts++;
      var tipRate = 0.42 + cleaverLv * 0.15 + Math.min(0.45, state.combo * 0.07);
      if (rulerOn) tipRate *= 2.0; // 神刀标尺线双倍赏
      tip = Math.round(baseSale * tipRate) + 18;
      gradeLabel = rulerOn ? '神刀标尺 · 双倍赏！' : '神刀一刀准！';
      repDelta = 2;
      consDelta = 1;
      cheerMsg = state.combo >= 3
        ? ('菜场大妈齐喝彩：「连准' + state.combo + '刀！神刀手！」')
        : '菜场大妈喝彩：「分毫不差！真神刀！」';
      state.hitstopMs = 40; // 40ms 顿帧手感
      state.shakePower = 7.5;
      if (PB.Audio) PB.Audio.perfect();
      vibrate('heavy');
    } else if (err <= goodTol) {
      grade = 'good';
      state.combo++;
      if (state.combo > state.bestCombo) state.bestCombo = state.combo;
      tip = Math.round(baseSale * 0.18) + 8;
      gradeLabel = '手稳足秤！';
      repDelta = 1;
      consDelta = 1;
      cheerMsg = '街坊点头：「秤准肉鲜，下回还来！」';
      state.shakePower = 3.5;
      if (PB.Audio) PB.Audio.coin();
      vibrate('medium');
    } else if (err <= okTol) {
      grade = 'ok';
      state.combo = 0;
      gradeLabel = '略偏补称';
      repDelta = 0;
      cheerMsg = '街坊念叨：「稍微偏了点，凑合装袋吧」';
      state.shakePower = 2.0;
      if (PB.Audio) PB.Audio.chop();
      vibrate('light');
    } else {
      grade = 'miss';
      state.combo = 0;
      baseSale = Math.round(baseSale * 0.74);
      gradeLabel = '切歪折价！';
      repDelta = -2;
      cheerMsg = '街坊摇头：「差太远了，得少算几块钱！」';
      state.shakePower = 5.5;
      if (PB.Audio) PB.Audio.oops();
      vibrate('medium');
    }

    var earned = Math.max(15, baseSale + tip);
    state.money += earned;
    state.dayRevenue += earned;
    state.totalRevenue += earned;
    state.reputation = clamp(state.reputation + repDelta, 0, 100);
    state.conscience = clamp(state.conscience + consDelta, 0, 100);
    state.stock = Math.max(0, Math.round((state.stock - Math.min(state.stock, targetWeight)) * 10) / 10);
    var stamCost = Math.max(3, 7 - (state.upgrades.helper || 0));
    state.stamina = clamp(state.stamina - stamCost, 0, 100);
    state.cutsCompleted++;
    state.customersServedToday++;

    // 解锁该肉品部位图鉴
    unlockAtlas(cut.id);

    // 视觉特效与飘字
    var px = fxX || 207;
    var py = fxY || 440;
    if (grade === 'perfect') {
      spawnParticles(px, py, '#FFE28A', 22, 165);
      spawnParticles(px, py, '#FF6B4A', 12, 120);
      addFloatText(px, py - 24, gradeLabel, '#FFE28A', 24, -68);
      addFloatText(px, py + 6, '+¥' + earned + '（误差 ' + err.toFixed(2) + ' 斤）', '#7AE5B8', 18, -50);
    } else if (grade === 'good') {
      spawnParticles(px, py, '#FFD866', 12, 115);
      addFloatText(px, py - 18, gradeLabel + ' +¥' + earned, '#FFD866', 20, -56);
    } else if (grade === 'ok') {
      spawnParticles(px, py, '#F6F0E4', 8, 85);
      addFloatText(px, py - 12, gradeLabel + ' +¥' + earned, '#F6F0E4', 17, -48);
    } else {
      spawnParticles(px, py, '#E0483E', 10, 95);
      addFloatText(px, py - 14, gradeLabel + ' +¥' + earned, '#FF8076', 18, -48);
    }

    state.cheerBubble = { text: cheerMsg, timer: 2.0, grade: grade };
    state.cleaverPos.ratio = ratio;
    state.cleaverPos.chopping = true;
    state.cleaverPos.chopAnim = 1.0;
    state.splitAnim = {
      cutRatio: ratio,
      cutWeight: cutWeight,
      targetWeight: targetWeight,
      err: err,
      grade: grade,
      gradeLabel: gradeLabel,
      earned: earned,
      timer: 0,
      maxTimer: 0.72
    };

    // 检查老板精力是否归零（进诊所挂水扣款惩罚）
    checkStaminaCollapse();

    saveRunSnapshot();
    return {
      grade: grade,
      cutWeight: cutWeight,
      targetWeight: targetWeight,
      err: err,
      earned: earned
    };
  }

  function checkStaminaCollapse() {
    if (!state || state.stamina > 0) return;
    state.money -= 220;
    state.stamina = 46;
    state.reputation = clamp(state.reputation - 3, 0, 100);
    state.hospitalFlash = 1.6;
    showToast('体力透支送诊所挂水！扣费 ¥220，恢复精力至 46', 2600);
    if (PB.Audio) PB.Audio.oops();
  }

  // ── 切完当前顾客后的节奏推进 ──────────────────────────────────────────────
  function advanceAfterCustomer() {
    if (!state) return;

    // 1. 若当天还没触发剧情/行业事件，且已服务 >= 1 位顾客（首日确保第1刀无阻断瞬爽后第2刀前/或第2刀后触发）
    var triggerAfterCount = state.day === 1 ? 2 : 1;
    if (!state.eventDoneToday && state.customersServedToday >= triggerAfterCount) {
      if (tryTriggerDailyStoryOrEvent()) {
        return;
      }
    }

    // 2. 若今天顾客全部接待完毕
    if (state.customersServedToday >= state.customersTotalToday) {
      // 若还没触发当天事件先补触发
      if (!state.eventDoneToday && tryTriggerDailyStoryOrEvent()) {
        return;
      }
      // 每5天生死考（Day 5/10/15/20/25）
      if (state.day % 5 === 0 && !state.milestoneDoneToday) {
        if (tryTriggerMilestone()) {
          return;
        }
      }
      // 第25天直接结算终局，否则进入收档账本
      if (state.day >= state.maxDays) {
        finishRun();
      } else {
        openDayEnd();
      }
      return;
    }

    // 3. 迎接下一位早市顾客
    spawnNextCustomer(state, false);
  }

  function tryTriggerDailyStoryOrEvent() {
    var nodes = (PB.StoryData && PB.StoryData.STORY_NODES) || [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.triggerDay === state.day && !state.triggeredStoryIds[n.id]) {
        var ok = typeof n.condition === 'function' ? n.condition(state) : true;
        if (ok) {
          state.triggeredStoryIds[n.id] = true;
          state.eventDoneToday = true;
          var descText = typeof n.desc === 'function' ? n.desc(state) : n.desc;
          state.activeEvent = {
            id: n.id,
            isArc: true,
            arcId: n.arcId,
            arcStep: n.arcStep,
            title: n.title,
            speaker: n.speaker,
            speakerName: n.speakerName,
            emotion: n.emotion || 'serious',
            desc: descText,
            options: n.options,
            feedback: null
          };
          state.phase = 'event';
          if (PB.Audio) PB.Audio.pop();
          return true;
        }
      }
    }

    // 从32个专属行业事件中抽取未发生过的事件
    var pool = (PB.IndustryData && PB.IndustryData.INDUSTRY_EVENTS) || [];
    var candidates = [];
    for (var j = 0; j < pool.length; j++) {
      if (!state.usedEventIds[pool[j].id]) candidates.push(pool[j]);
    }
    if (!candidates.length) candidates = pool;
    var picked = candidates[(state.day * 7 + state.cutsCompleted) % candidates.length];
    state.usedEventIds[picked.id] = true;
    state.eventDoneToday = true;
    state.activeEvent = {
      id: picked.id,
      isArc: false,
      title: picked.title,
      speaker: picked.speaker,
      speakerName: picked.speakerName,
      emotion: picked.emotion || 'happy',
      desc: picked.desc,
      options: picked.options,
      feedback: null
    };
    state.phase = 'event';
    if (PB.Audio) PB.Audio.pop();
    return true;
  }

  function resolveEventChoice(idx) {
    if (!state || state.phase !== 'event' || !state.activeEvent) return;
    var ev = state.activeEvent;
    if (ev.feedback) {
      // 点击确认关闭事件回到经营
      state.activeEvent = null;
      state.phase = 'playing';
      if (PB.Audio) PB.Audio.pop();
      advanceAfterCustomer();
      return;
    }

    var opt = ev.options[idx] || ev.options[0];
    if (!opt) return;

    var fbText = '';
    if (typeof opt.apply === 'function') {
      var prevMoney = state.money;
      fbText = opt.apply(state) || '已拍板处理！';
      if (state.money > prevMoney) {
        var diffM = state.money - prevMoney;
        state.dayRevenue += diffM;
        state.totalRevenue += diffM;
      }
    } else if (opt.effect) {
      var ef = opt.effect;
      if (ef.money) {
        state.money += ef.money;
        if (ef.money > 0) {
          state.dayRevenue += ef.money;
          state.totalRevenue += ef.money;
        }
      }
      if (ef.stock) state.stock = Math.max(0, Math.round((state.stock + ef.stock) * 10) / 10);
      if (ef.freshness) state.freshness = clamp(state.freshness + ef.freshness, 0, 100);
      if (ef.reputation) state.reputation = clamp(state.reputation + ef.reputation, 0, 100);
      if (ef.stamina) state.stamina = clamp(state.stamina + ef.stamina, 0, 100);
      if (ef.conscience) state.conscience = clamp(state.conscience + ef.conscience, 0, 100);
      if (ef.unlockAtlas) unlockAtlas(ef.unlockAtlas);
      fbText = '已执行「' + opt.label + '」！（' + opt.preview + '）';
    }

    // 同步本局解锁的图鉴到持久存档
    var ak = Object.keys(state.atlasUnlocked);
    for (var k = 0; k < ak.length; k++) {
      if (state.atlasUnlocked[ak[k]]) unlockAtlas(ak[k]);
    }

    state.freshness = clamp(state.freshness, 0, 100);
    state.reputation = clamp(state.reputation, 0, 100);
    state.stamina = clamp(state.stamina, 0, 100);
    state.conscience = clamp(state.conscience, 0, 100);
    checkStaminaCollapse();

    ev.feedback = fbText;
    if (PB.Audio) PB.Audio.coin();
    vibrate('light');
    saveRunSnapshot();
  }

  function tryTriggerMilestone() {
    var list = (PB.IndustryData && PB.IndustryData.MILESTONES) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].day === state.day) {
        state.milestoneDoneToday = true;
        state.activeMilestone = {
          data: list[i],
          feedback: null
        };
        state.phase = 'milestone';
        if (PB.Audio) PB.Audio.upgrade();
        return true;
      }
    }
    return false;
  }

  function resolveMilestoneChoice(idx) {
    if (!state || state.phase !== 'milestone' || !state.activeMilestone) return;
    var ms = state.activeMilestone;
    if (ms.feedback) {
      state.activeMilestone = null;
      if (PB.Audio) PB.Audio.pop();
      if (state.day >= state.maxDays) {
        finishRun();
      } else {
        openDayEnd();
      }
      return;
    }

    var opt = ms.data.options[idx] || ms.data.options[0];
    var prevMoney = state.money;
    var fb = typeof opt.apply === 'function' ? opt.apply(state) : '顺利通过节点大考！';
    if (state.money > prevMoney) {
      var gain = state.money - prevMoney;
      state.dayRevenue += gain;
      state.totalRevenue += gain;
    }
    state.freshness = clamp(state.freshness, 0, 100);
    state.reputation = clamp(state.reputation, 0, 100);
    state.stamina = clamp(state.stamina, 0, 100);
    state.conscience = clamp(state.conscience, 0, 100);

    var ak = Object.keys(state.atlasUnlocked);
    for (var k = 0; k < ak.length; k++) {
      if (state.atlasUnlocked[ak[k]]) unlockAtlas(ak[k]);
    }
    checkStaminaCollapse();

    ms.feedback = fb;
    if (PB.Audio) PB.Audio.upgrade();
    vibrate('medium');
    saveRunSnapshot();
  }

  // ── 每日收档结算与跨天推进 ────────────────────────────────────────────────
  function openDayEnd() {
    if (!state) return;
    // 发放被动长约/双连档红利
    if (state.dailyPassiveBonus > 0) {
      state.money += state.dailyPassiveBonus;
      state.dayRevenue += state.dailyPassiveBonus;
      state.totalRevenue += state.dailyPassiveBonus;
    }
    // 检查提前崩盘
    if (state.reputation <= 0) {
      state.earlyExitReason = 'reputation_collapse';
      finishRun();
      return;
    }
    if (state.money < -650) {
      state.earlyExitReason = 'bankrupt';
      finishRun();
      return;
    }
    state.phase = 'day_end';
    state.dayEndOpenMs = nowMs();
    if (PB.Audio) PB.Audio.coin();
    saveRunSnapshot();
  }

  function isDayEndFreeReady() {
    if (!state || state.phase !== 'day_end') return false;
    return (nowMs() - state.dayEndOpenMs) >= 800; // 放弃按钮严格 0.8s 延迟激活
  }

  function startNextDay() {
    if (!state) return;
    if (state.phase === 'day_end' && !isDayEndFreeReady()) return;

    // 扣减日租金
    var tierInfo = getShopTierInfo(state.shopTier);
    state.money -= tierInfo.dailyRent;

    // 隔夜鲜度损耗（冷柜与铺面等级大幅减免）
    var coolerLv = state.upgrades.cooler || 0;
    var baseDecay = state.stock > 0 ? 16 : 6;
    if (coolerLv === 1) baseDecay = Math.round(baseDecay * 0.65);
    else if (coolerLv >= 2) baseDecay = Math.round(baseDecay * 0.30);
    baseDecay = Math.max(2, baseDecay - Math.floor(tierInfo.freshHold * 0.35));
    state.freshness = clamp(state.freshness - baseDecay, 28, 100);

    // 隔夜回精力（帮工额外恢复）
    var helperLv = state.upgrades.helper || 0;
    var stamRegen = 28 + helperLv * 11;
    state.stamina = clamp(state.stamina + stamRegen, 0, 100);
    if (helperLv >= 1) {
      state.reputation = clamp(state.reputation + 1, 0, 100);
    }

    // 推进天数
    state.day++;
    if (state.day > state.maxDays) {
      finishRun();
      return;
    }

    state.dayRevenue = 0;
    state.customersServedToday = 0;
    state.customersTotalToday = state.day >= 8 ? 4 : 3;
    state.eventDoneToday = false;
    state.milestoneDoneToday = false;
    state.sausageToday = 0;
    state.soupClearToday = false;

    // 若库存太低，凌晨自动帮进一笔基础保底白条防止空档卡死
    if (state.stock < 6) {
      var autoQty = 10;
      var autoCost = 110;
      if (state.money >= autoCost) {
        state.money -= autoCost;
        state.stock += autoQty;
        state.freshness = clamp(state.freshness + 14, 0, 100);
      } else {
        state.stock += 8;
        state.freshness = clamp(state.freshness + 10, 0, 100);
      }
    }

    rollDailyMarket(state, false);
    spawnNextCustomer(state, false);
    state.phase = 'playing';

    if (PB.Audio) PB.Audio.pop();
    showToast('第 ' + state.day + ' 天早市开档！凌晨行情已更新', 1800);
    saveRunSnapshot();
  }

  // ── 凌晨抢货、午后清库、灌香肠、铺面与装备升级 ────────────────────────────
  function buyMarketStock(cutId, jinQty) {
    if (!state) return false;
    var qty = jinQty || 6;
    var mInfo = state.marketPrices[cutId];
    if (!mInfo) return false;
    var cost = Math.round(mInfo.wholesale * qty * 0.72);
    if (state.money < cost) {
      showToast('流动资金不足 ¥' + cost + '，先切几刀回款！', 1600);
      if (PB.Audio) PB.Audio.oops();
      return false;
    }
    state.money -= cost;
    state.stock = Math.round((state.stock + qty) * 10) / 10;
    state.freshness = clamp(state.freshness + 18, 0, 100);
    unlockAtlas(cutId);
    if (PB.Audio) PB.Audio.coin();
    vibrate('light');
    showToast('凌晨抢进 ' + qty + ' 斤头批鲜货！鲜度升至 ' + state.freshness + '%', 1600);
    saveRunSnapshot();
    return true;
  }

  function craftSpecialty(specId) {
    if (!state) return false;
    var list = PB.IndustryData.SPECIALTY_ITEMS;
    var item = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === specId) { item = list[i]; break; }
    }
    if (!item) return false;
    if (state.day < item.unlockDay) {
      showToast('需经营至第 ' + item.unlockDay + ' 天解锁该秘方！', 1600);
      return false;
    }
    if (state.stock < item.costStock) {
      showToast('鲜肉库存不足 ' + item.costStock + ' 斤，先去凌晨抢货！', 1600);
      if (PB.Audio) PB.Audio.oops();
      return false;
    }
    var stufferLv = state.upgrades.stuffer || 0;
    var stamNeed = Math.max(3, item.staminaCost - (specId.indexOf('sausage') >= 0 ? stufferLv : 0));
    if (state.stamina < stamNeed + 4) {
      showToast('老板精力吃紧，先歇口气喝碗骨汤再灌！', 1600);
      return false;
    }

    state.stock = Math.max(0, Math.round((state.stock - item.costStock) * 10) / 10);
    state.stamina = clamp(state.stamina - stamNeed, 0, 100);

    var tierInfo = getShopTierInfo(state.shopTier);
    var stufferMult = specId.indexOf('sausage') >= 0 ? (1 + stufferLv * 0.30) : 1.0;
    var profit = Math.round(item.baseProfit * tierInfo.priceMult * stufferMult);

    state.money += profit;
    state.dayRevenue += profit;
    state.totalRevenue += profit;
    state.reputation = clamp(state.reputation + item.repGain, 0, 100);
    state.conscience = clamp(state.conscience + 2, 0, 100);
    if (specId === 'soup_combo') {
      state.freshness = clamp(state.freshness + 16, 0, 100);
      state.soupClearToday = true;
    } else {
      state.sausageBatches++;
      state.sausageToday++;
    }
    unlockAtlas(specId);

    if (PB.Audio) PB.Audio.sausage();
    vibrate('medium');
    addFloatText(207, 360, item.name + ' +¥' + profit, '#FFE28A', 21, -54);
    showToast('制成「' + item.name + '」净收 ¥' + profit + '，口碑+' + item.repGain, 1800);
    saveRunSnapshot();
    return true;
  }

  function quickRestSoup() {
    if (!state) return false;
    if (state.stamina >= 96) {
      showToast('精力充沛，挥刀正顺手！', 1200);
      return false;
    }
    var cost = 45;
    if (state.money < cost) {
      state.stamina = clamp(state.stamina + 18, 0, 100);
      showToast('歇脚喝口热茶，精力恢复 +18', 1400);
    } else {
      state.money -= cost;
      state.stamina = clamp(state.stamina + 34, 0, 100);
      showToast('喝碗热乎筒子骨汤，精力大涨 +34！', 1500);
    }
    if (PB.Audio) PB.Audio.pop();
    saveRunSnapshot();
    return true;
  }

  function tryUpgradeShop() {
    if (!state) return false;
    var tiers = PB.IndustryData.SHOP_TIERS;
    if (state.shopTier >= tiers.length) {
      showToast('已达满阶「城南鲜肉金字旗舰馆」！', 1500);
      return false;
    }
    var next = tiers[state.shopTier];
    if (state.money < next.upgradeCost) {
      showToast('升阶需资金 ¥' + next.upgradeCost + '，继续多切几单！', 1600);
      if (PB.Audio) PB.Audio.oops();
      return false;
    }
    if (state.reputation < next.reqRep) {
      showToast('升阶需街坊口碑达到 ' + next.reqRep + '！', 1600);
      if (PB.Audio) PB.Audio.oops();
      return false;
    }
    state.money -= next.upgradeCost;
    state.shopTier++;
    state.reputation = clamp(state.reputation + 5, 0, 100);
    state.freshness = clamp(state.freshness + 12, 0, 100);
    if (PB.Audio) PB.Audio.upgrade();
    vibrate('heavy');
    spawnParticles(207, 260, '#FFE28A', 28, 175);
    addFloatText(207, 250, '铺面跃升：' + next.name + '！', '#FFE28A', 20, -45);
    showToast('恭喜乔迁「' + next.name + '」！全品售价跃升', 2200);
    saveRunSnapshot();
    return true;
  }

  function tryUpgradeGear(upgradeId) {
    if (!state) return false;
    var list = PB.IndustryData.UPGRADES;
    var cfg = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === upgradeId) { cfg = list[i]; break; }
    }
    if (!cfg) return false;
    var lv = state.upgrades[upgradeId] || 0;
    if (lv >= cfg.maxLevel) {
      showToast(cfg.name + ' 已升至满级！', 1400);
      return false;
    }
    var cost = cfg.costs[lv];
    if (state.money < cost) {
      showToast('资金不足 ¥' + cost + '！', 1500);
      if (PB.Audio) PB.Audio.oops();
      return false;
    }
    state.money -= cost;
    state.upgrades[upgradeId] = lv + 1;
    if (PB.Audio) PB.Audio.upgrade();
    vibrate('medium');
    showToast(cfg.name + ' 升至 Lv.' + (lv + 1) + '！', 1800);
    saveRunSnapshot();
    return true;
  }

  // ── 4处主动激励（严格通过 KwaiAd.showRewarded，取消严不发奖） ────────────
  function grantRewardSlot(slotId) {
    if (!state) return;
    if (slotId === 'ruler_guide') {
      state.rulerUntilMs = nowMs() + 60000;
      showToast('神刀斤两标尺线已开启 60 秒！刀刀双倍赏！', 2200);
      addFloatText(207, 360, '神刀标尺 60s 开启！', '#FFE28A', 22, -52);
    } else if (slotId === 'sausage_order') {
      state.sausageOrderClaimedDay = state.day;
      var stufferLv = state.upgrades.stuffer || 0;
      var gain = 880 + stufferLv * 220 + state.day * 22;
      state.money += gain;
      state.dayRevenue += gain;
      state.totalRevenue += gain;
      state.reputation = clamp(state.reputation + 6, 0, 100);
      state.sausageBatches += 5;
      unlockAtlas('canton_sausage');
      if (state.day >= 6) unlockAtlas('sichuan_sausage');
      showToast('500斤灌肠翻身大单交付！狂收 ¥' + gain + '，口碑+6！', 2400);
      addFloatText(207, 350, '500斤灌肠单 +¥' + gain, '#FFE28A', 22, -55);
    } else if (slotId === 'slaughter_tip') {
      state.insiderClaimedDay = state.day;
      var cuts = PB.IndustryData.PORK_CUTS;
      var hot = cuts[(state.day + 1) % cuts.length];
      state.insiderCutId = hot.id;
      if (state.marketPrices[hot.id]) {
        state.marketPrices[hot.id].insiderHot = true;
        state.marketPrices[hot.id].trendLabel = '内幕暴涨+45%';
        state.marketPrices[hot.id].trendColor = '#FFE28A';
      }
      state.stock = Math.round((state.stock + 8) * 10) / 10;
      state.freshness = clamp(state.freshness + 18, 0, 100);
      unlockAtlas(hot.id);
      showToast('内幕揭晓：「' + hot.name + '」今日售价+45%！另赠8斤头批鲜肉！', 2500);
      addFloatText(207, 350, hot.shortName + ' 暴涨+45% · 鲜肉+8斤', '#7AE5B8', 19, -52);
    } else if (slotId === 'double_revenue') {
      if (state.doubleClaimedDay === state.day) return;
      state.doubleClaimedDay = state.day;
      var extra = Math.max(120, state.dayRevenue);
      state.money += extra;
      state.totalRevenue += extra;
      showToast('收档双倍到账！额外入账 ¥' + extra + '！', 2200);
      addFloatText(207, 340, '收档双倍 +¥' + extra, '#FFE28A', 22, -55);
    }
    if (PB.Audio) PB.Audio.upgrade();
    vibrate('heavy');
    spawnParticles(207, 360, '#FFE28A', 24, 155);
    saveRunSnapshot();
  }

  function requestRewardedAction(slotId) {
    if (!state || state.adPreview) return;
    var slot = REWARD_SLOTS[slotId];
    if (!slot) return;

    if (slotId === 'sausage_order' && state.sausageOrderClaimedDay === state.day) {
      showToast('今日 500 斤灌肠大单已完成，明日可再接！', 1600);
      return;
    }
    if (slotId === 'slaughter_tip' && state.insiderClaimedDay === state.day) {
      showToast('今日屠宰场内幕已揭晓，明日再看新行情！', 1600);
      return;
    }
    if (slotId === 'double_revenue' && state.doubleClaimedDay === state.day) {
      showToast('今日收档营业额已双倍领取！', 1500);
      return;
    }

    // 快手原生环境直接调 KwaiAd.showRewarded；本地 H5 预览先弹纯 Canvas 确认/取消测试遮罩（取消严不发奖）
    if (typeof ks !== 'undefined' && typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
      KwaiAd.showRewarded(
        function () { grantRewardSlot(slotId); },
        function () { showToast('已取消领取，未发放额外奖励', 1500); }
      );
      return;
    }

    state.adPreview = {
      slotId: slotId,
      title: slot.title,
      desc: slot.desc,
      benefitTag: slot.benefitTag,
      openedAt: nowMs()
    };
    if (PB.Audio) PB.Audio.pop();
  }

  function confirmAdPreview() {
    if (!state || !state.adPreview) return;
    var slotId = state.adPreview.slotId;
    state.adPreview = null;
    if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
      KwaiAd.showRewarded(
        function () { grantRewardSlot(slotId); },
        function () { showToast('已取消领取，未发放额外奖励', 1500); }
      );
    } else {
      grantRewardSlot(slotId);
    }
  }

  function cancelAdPreview() {
    if (!state || !state.adPreview) return;
    state.adPreview = null;
    showToast('已放弃本次增益，未发放奖励', 1500);
    if (PB.Audio) PB.Audio.pop();
  }

  // ── 终局评价与战报卡 ──────────────────────────────────────────────────────
  function finishRun() {
    if (!state) return;
    var res = PB.EndingsData.evaluateEnding(state, meta);
    state.activeEnding = res;
    state.phase = 'ending';

    meta.runsCompleted = (meta.runsCompleted || 0) + 1;
    if (state.totalRevenue > (meta.bestRevenue || 0)) meta.bestRevenue = state.totalRevenue;
    if (state.perfectCuts > (meta.bestPerfectCuts || 0)) meta.bestPerfectCuts = state.perfectCuts;
    meta.unlockedEndings[res.ending.id] = {
      title: res.ending.title,
      rank: res.ending.rank,
      revenue: state.totalRevenue
    };
    var ak = Object.keys(state.atlasUnlocked);
    for (var i = 0; i < ak.length; i++) {
      if (state.atlasUnlocked[ak[i]]) meta.unlockedAtlas[ak[i]] = true;
    }
    saveMeta();
    clearRunSnapshot();

    if (PB.Audio) PB.Audio.upgrade();
    vibrate('heavy');
    spawnParticles(207, 260, '#FFE28A', 32, 185);
  }

  // ── 弹窗与暂停管理 ────────────────────────────────────────────────────────
  function openOverlay(name) {
    if (!state || state.adPreview) return;
    if (state.phase === 'ending' && name !== 'atlas') return;
    if (state.phase !== 'upgrade' && state.phase !== 'atlas' && state.phase !== 'market' && state.phase !== 'sausage' && state.phase !== 'paused') {
      state.prevPhase = state.phase;
    }
    state.phase = name;
    if (PB.Audio) PB.Audio.pop();
  }

  function closeOverlay() {
    if (!state) return;
    if (state.phase === 'paused') {
      if (PB.Audio) PB.Audio.setPaused(false);
    }
    state.phase = state.prevPhase || 'playing';
    if (PB.Audio) PB.Audio.pop();
  }

  function togglePause() {
    if (!state || state.adPreview) return;
    if (state.phase === 'paused') {
      if (PB.Audio) PB.Audio.setPaused(false);
      state.phase = state.prevPhase || 'playing';
    } else if (state.phase !== 'ending') {
      state.prevPhase = state.phase;
      state.phase = 'paused';
      if (PB.Audio) PB.Audio.setPaused(true);
    }
  }

  function restartRun() {
    clearRunSnapshot();
    state = createFreshState();
    if (PB.Audio) {
      PB.Audio.setPaused(false);
      PB.Audio.pop();
    }
    showToast('新开肉档！祝你一刀封神！', 1600);
  }

  // ── 全量平台能力：KwaiBase / KwaiShortcut / KwaiRepost / KwaiRecord ───────
  function initPlatformCapabilities() {
    // 1. KwaiBase 安全读取系统信息
    if (typeof KwaiBase !== 'undefined' && KwaiBase.getSystemInfoSync) {
      try { KwaiBase.getSystemInfoSync(); } catch (e) {}
    }

    // 2. KwaiRepost 注册系统转发卡片
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost.registerSystemShare) {
      try {
        KwaiRepost.registerSystemShare({
          title: '一刀准切出百坊鲜肉传奇！来菜场猪肉档挑战误差半两内！',
          imageUrl: 'yoola-assets/share-image.png',
          query: { from: 'share', work: '13_pork_butcher' }
        });
      } catch (e) {}
    }

    // 3. KwaiShortcut 检查桌面快捷方式与回访每日礼（iOS -10005 静默兼容）
    if (typeof KwaiShortcut !== 'undefined') {
      try {
        if (KwaiShortcut.isFromShortcut && KwaiShortcut.isFromShortcut()) {
          var today = todayDateKey();
          if (meta.shortcutClaimedDate !== today && state) {
            meta.shortcutClaimedDate = today;
            saveMeta();
            state.money += 180;
            state.stock += 6;
            showToast('桌面回访每日礼：流动资金 +¥180、头批鲜肉 +6斤！', 2600);
          }
        }
        if (KwaiShortcut.check) {
          KwaiShortcut.check({
            onSuccess: function () {
              meta.shortcutAdded = true;
              if (state) state.shortcutAvailable = false;
            },
            onFail: function (err) {
              if (err && err.code === -10005 && state) {
                state.shortcutAvailable = false; // iOS 静默降级
              }
            }
          });
        }
      } catch (e) {}
    }

    // 4. KwaiRecord 安全特性监听
    if (typeof KwaiRecord !== 'undefined' && KwaiRecord.on) {
      try {
        KwaiRecord.on('stop', function (res) {
          if (state) {
            state.recordingActive = false;
            state.recordedVideoId = res && res.videoID ? res.videoID : null;
          }
        });
        KwaiRecord.on('error', function () {
          if (state) state.recordingActive = false;
        });
      } catch (e) {}
    }
  }

  function triggerShortcutAdd() {
    if (typeof KwaiShortcut === 'undefined' || !KwaiShortcut.add) {
      showToast('桌面快捷入口在快手端支持一键添加', 1800);
      return;
    }
    KwaiShortcut.add({
      onSuccess: function () {
        meta.shortcutAdded = true;
        saveMeta();
        if (state) {
          state.shortcutAvailable = false;
          state.money += 120;
        }
        showToast('已添至桌面！送上老客开张礼 +¥120！', 2200);
      },
      onFail: function (err) {
        if (err && err.code === -10005) {
          if (state) state.shortcutAvailable = false;
          return; // 静默捕获 iOS -10005
        }
        showToast('已记录桌面回访礼遇（快手端可一键添加）', 1800);
      }
    });
  }

  function shareReport() {
    var titleText = '我在《菜场猪肉档：一刀准传奇》干出了 ¥' + (state ? state.totalRevenue : 0) + ' 总营收！';
    if (state && state.activeEnding) {
      titleText = '荣获「' + state.activeEnding.ending.title + '」，击败全城 ' + state.activeEnding.beatPercent + '% 档主！';
    }
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost.shareAppMessage) {
      KwaiRepost.shareAppMessage({
        title: titleText,
        query: { from: 'report', rev: state ? state.totalRevenue : 0 },
        onSuccess: function () { showToast('战报已转发给街坊好友！', 1800); },
        onCancel: function () { showToast('已取消转发', 1200); },
        onFail: function () { showToast('战报已生成，在快手端可一键转发给好友！', 1800); }
      });
    } else {
      showToast('战报已就绪，快手端一键转发给好友！', 1800);
    }
  }

  function toggleRecordHighlight() {
    if (!state) return;
    if (typeof KwaiRecord === 'undefined' || !KwaiRecord.getRecorder || !KwaiRecord.getRecorder()) {
      showToast('高光录屏将在快手客户端内自动开启', 1800);
      return;
    }
    try {
      if (!state.recordingActive) {
        KwaiRecord.start();
        state.recordingActive = true;
        showToast('开始录制神刀高光片段！', 1600);
      } else {
        KwaiRecord.stop();
        state.recordingActive = false;
        if (state.recordedVideoId && KwaiRecord.publishVideo) {
          KwaiRecord.publishVideo({
            video: state.recordedVideoId,
            query: 'from=record',
            onSuccess: function () { showToast('高光视频已准备发布！', 1800); },
            onFail: function () { showToast('录屏已保存', 1500); }
          });
        } else {
          showToast('已停止录制高光片段', 1500);
        }
      }
    } catch (e) {
      state.recordingActive = false;
      showToast('当前环境不支持录屏，已安全降级', 1600);
    }
  }

  // ── 帧步进（含 40ms 顿帧、震动衰减、粒子/飘字、切肉拆半衔接） ───────────
  function tickSimulation(dt, now) {
    if (!state) return;
    if (PB.Audio) PB.Audio.tickBgm(now);

    if (state.hitstopMs > 0) {
      state.hitstopMs = Math.max(0, state.hitstopMs - dt * 1000);
      return; // 40ms 微顿帧定格张力
    }

    if (state.shakePower > 0) {
      state.shakePower = Math.max(0, state.shakePower - dt * 28);
    }
    if (state.hospitalFlash > 0) {
      state.hospitalFlash = Math.max(0, state.hospitalFlash - dt);
    }
    if (state.customer && state.customer.enterAnim > 0) {
      state.customer.enterAnim = Math.max(0, state.customer.enterAnim - dt * 3.8);
    }
    if (state.cleaverPos.chopAnim > 0) {
      state.cleaverPos.chopAnim = Math.max(0, state.cleaverPos.chopAnim - dt * 3.2);
    }
    if (state.cheerBubble) {
      state.cheerBubble.timer -= dt;
      if (state.cheerBubble.timer <= 0) state.cheerBubble = null;
    }

    // 切肉分裂动画走完后平滑进入下一顾客 / 事件 / 大考
    if (state.splitAnim) {
      state.splitAnim.timer += dt;
      if (state.splitAnim.timer >= state.splitAnim.maxTimer) {
        state.splitAnim = null;
        if (state.phase === 'playing') {
          advanceAfterCustomer();
        }
      }
    }

    // 粒子更新
    for (var i = state.particles.length - 1; i >= 0; i--) {
      var p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // 飘字更新
    for (var j = state.floatTexts.length - 1; j >= 0; j--) {
      var ft = state.floatTexts[j];
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
      ft.life -= dt;
      if (ft.life <= 0) state.floatTexts.splice(j, 1);
    }
  }

  // 启动初始化
  loadMeta();
  state = createFreshState();
  if (PB.Art && PB.Art.preloadAll) PB.Art.preloadAll();
  initPlatformCapabilities();

  PB.Logic = {
    REWARD_SLOTS: REWARD_SLOTS,
    nowMs: nowMs,
    getState: function () { return state; },
    getMeta: function () { return meta; },
    getShopTierInfo: getShopTierInfo,
    hasRulerGuide: hasRulerGuide,
    getRulerRemainSec: getRulerRemainSec,
    isDayEndFreeReady: isDayEndFreeReady,
    setCleaverRatio: setCleaverRatio,
    executeChop: executeChop,
    buyMarketStock: buyMarketStock,
    craftSpecialty: craftSpecialty,
    quickRestSoup: quickRestSoup,
    tryUpgradeShop: tryUpgradeShop,
    tryUpgradeGear: tryUpgradeGear,
    resolveEventChoice: resolveEventChoice,
    resolveMilestoneChoice: resolveMilestoneChoice,
    startNextDay: startNextDay,
    requestRewardedAction: requestRewardedAction,
    confirmAdPreview: confirmAdPreview,
    cancelAdPreview: cancelAdPreview,
    openOverlay: openOverlay,
    closeOverlay: closeOverlay,
    togglePause: togglePause,
    restartRun: restartRun,
    triggerShortcutAdd: triggerShortcutAdd,
    shareReport: shareReport,
    toggleRecordHighlight: toggleRecordHighlight,
    showToast: showToast,
    tickSimulation: tickSimulation
  };
})();
