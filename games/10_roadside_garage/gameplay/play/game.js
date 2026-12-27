(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var MUD_COLS = 12;
  var MUD_ROWS = 6;
  var MAX_DAYS = 25;

  var S = {
    initialized: false,
    paused: false,
    bgPaused: false,
    elapsedSec: 0,
    hitstopSec: 0,
    shakeSec: 0,
    shakeMag: 0,

    // 四维核心经营状态 + 良心暗值
    money: 0,
    totalRevenue: 0,
    stock: 86,
    reputation: 56,
    energy: 100,
    integrity: 56,

    // 店铺阶位与25天进度
    shopTier: 1,
    day: 1,
    carsFixed: 0,
    hospitalVisits: 0,
    perfectPumps: 0,
    mudClearedCars: 0,
    maxCombo: 0,
    runEnded: false,
    upgrades: { watergun: 0, gantry: 0, lift: 0, apprentice: 0 },

    // 跨局持久图鉴与荣誉墙
    meta: {
      bestRevenue: 0,
      bestDailyRevenue: 0,
      highestTier: 1,
      totalRunsCompleted: 0,
      unlockedCars: {},
      unlockedEndings: {},
      unlockedSecrets: {},
      muted: false,
      shortcutGiftDate: ''
    },

    // 跨天暗线状态机与事件记录
    storyFlags: {},
    triggeredStoryNodes: {},
    triggeredEvents: {},
    completedExams: {},
    dayStoryDone: false,
    dayEventDone: false,

    // 当日进度
    dayOrdersDone: 0,
    dayTargetOrders: 3,
    dayRevenue: 0,
    dayBonusPaid: false,
    combo: 0,
    comboTimer: 0,
    cashPulse: 0,

    // 限时增益（激励点位1 & 3）
    turboSec: 0,
    masterSec: 0,

    // 当前车辆与工序
    car: null,
    carEnterT: 1,
    carExitT: 0,
    carTransitioning: false,
    stepIdx: 0,
    stepName: 'pump',

    // 工序1：补胎打气
    pumpHolding: false,
    pumpValue: 0,
    pumpGreenMin: 0.56,
    pumpGreenMax: 0.84,
    pumpPerfectMin: 0.66,
    pumpPerfectMax: 0.76,
    pumpBurstCooldown: 0,

    // 工序2：高压水枪冲泥
    mudGrid: [],
    mudTotal: 0,
    mudCleaned: 0,
    sprayActive: false,
    sprayX: 0,
    sprayY: 0,
    gantryPhase: 0,

    // 工序3：电动扳手拧螺丝
    bolts: [],
    wrenchAnim: null,

    // 工序4：镜面镀晶抛光
    polishProgress: 0,
    polishSparkleX: 0,
    polishSparkleY: 0,

    // 被动流水累计
    passiveAccum: 0,
    autoAssistAccum: 0,
    ambientAccum: 0,

    // 弹窗状态：none | story_event | hospital | day_report | ending_report | vip_offer | collection | pause
    modal: 'none',
    modalOpenedAt: 0,
    activeEvent: null,
    eventOutcome: null,
    pendingAfterEvent: null, // 'continue' | 'day_report' | 'ending_report'
    hospitalInfo: null,
    collectionTab: 'cars', // 'cars' | 'endings' | 'secrets'

    vipCooldownSec: 28,
    vipReady: false,

    // 升阶庆贺横幅 / Toast / 按钮弹性
    tierBanner: null,
    toast: null,
    btnBounce: {},

    // 视觉特效池
    particles: [],
    ambientSteam: [],
    coins: [],
    floatTexts: [],
    shineSweep: 0,

    // 最近战报与终局战报
    lastReport: null,
    finalReport: null
  };

  function clampStat(v) {
    return Math.max(0, Math.min(100, Math.round(v)));
  }

  function getDayCfg(dayNum) {
    var list = AIGCUtils.C.DAYS;
    var idx = Math.max(0, Math.min(list.length - 1, (dayNum || 1) - 1));
    return list[idx];
  }

  function getShopTierCfg(tier) {
    var tiers = AIGCUtils.C.SHOP_TIERS;
    var idx = Math.max(0, Math.min(tiers.length - 1, (tier || 1) - 1));
    return tiers[idx];
  }

  function getNextShopTierCfg() {
    var tiers = AIGCUtils.C.SHOP_TIERS;
    if (S.shopTier >= tiers.length) return null;
    return tiers[S.shopTier];
  }

  function canUpgradeShopTier() {
    var next = getNextShopTierCfg();
    if (!next) return false;
    return S.money >= next.threshold;
  }

  function getPassivePerSec() {
    var base = S.upgrades.gantry * 5.0 + S.upgrades.apprentice * 8.5;
    if (S.masterSec > 0) base = Math.max(22, base * 4);
    if (S.reputation < 35) base *= 0.65;
    else if (S.reputation >= 80) base *= 1.18;
    return Math.round(base * 10) / 10;
  }

  function checkSecrets() {
    var m = S.meta.unlockedSecrets;
    if (S.perfectPumps >= 5) m.sec_pump = true;
    if (S.mudClearedCars >= 12) m.sec_wash = true;
    if (S.maxCombo >= 6) m.sec_combo = true;
    if (S.storyFlags.arc1_complete) m.sec_arc1 = true;
    if (S.storyFlags.arc2_complete) m.sec_arc2 = true;
    if (S.storyFlags.arc3_complete) m.sec_arc3 = true;
    if (S.shopTier >= 5) m.sec_tier5 = true;
    if (S.runEnded && S.hospitalVisits === 0) m.sec_no_hosp = true;
  }

  function persist() {
    checkSecrets();
    if (S.totalRevenue > S.meta.bestRevenue) S.meta.bestRevenue = Math.round(S.totalRevenue);
    if (S.dayRevenue > S.meta.bestDailyRevenue) S.meta.bestDailyRevenue = Math.round(S.dayRevenue);
    if (S.shopTier > S.meta.highestTier) S.meta.highestTier = S.shopTier;
    S.meta.muted = AIGCUtils.Audio.isMuted();

    AIGCUtils.Storage.save({
      money: S.money,
      totalRevenue: S.totalRevenue,
      stock: S.stock,
      reputation: S.reputation,
      energy: S.energy,
      integrity: S.integrity,
      shopTier: S.shopTier,
      day: S.day,
      carsFixed: S.carsFixed,
      hospitalVisits: S.hospitalVisits,
      perfectPumps: S.perfectPumps,
      mudClearedCars: S.mudClearedCars,
      maxCombo: S.maxCombo,
      runEnded: S.runEnded,
      storyFlags: S.storyFlags,
      triggeredStoryNodes: S.triggeredStoryNodes,
      triggeredEvents: S.triggeredEvents,
      completedExams: S.completedExams,
      upgrades: S.upgrades,
      meta: S.meta
    });
  }

  function showToast(text, color) {
    S.toast = { text: text, color: color || '#FFE082', t: 2.6, maxT: 2.6 };
  }

  function triggerBounce(id) {
    S.btnBounce[id] = 1.0;
  }

  function addFloatText(x, y, text, color, size) {
    S.floatTexts.push({
      x: x,
      y: y,
      vy: -56,
      text: text,
      color: color || '#FFE082',
      size: size || 22,
      t: 1.05,
      maxT: 1.05
    });
  }

  function spawnParticles(x, y, count, color, speed, kind) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (speed || 120) * (0.35 + Math.random() * 0.85);
      S.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'confetti' ? 90 : 35),
        r: kind === 'foam' ? (4 + Math.random() * 5) : (2.5 + Math.random() * 3.5),
        color: color,
        kind: kind || 'spark',
        t: 0.45 + Math.random() * 0.45,
        maxT: 0.9
      });
    }
  }

  function spawnFlyingCoins(fromX, fromY, count) {
    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    var tx = ui.cashBox.x + 24;
    var ty = ui.cashBox.y + ui.cashBox.h * 0.5;
    var n = Math.min(10, Math.max(3, count || 5));
    for (var i = 0; i < n; i++) {
      S.coins.push({
        sx: fromX + (Math.random() - 0.5) * 50,
        sy: fromY + (Math.random() - 0.5) * 26,
        cx: fromX + (Math.random() - 0.5) * 90,
        cy: Math.min(fromY, ty) - 40 - Math.random() * 60,
        tx: tx,
        ty: ty,
        p: -i * 0.055,
        dur: 0.55 + Math.random() * 0.12
      });
    }
  }

  function grantRevenue(amount, fromX, fromY, labelText) {
    var val = Math.max(1, Math.round(amount));
    S.money += val;
    S.totalRevenue += val;
    S.dayRevenue += val;
    S.cashPulse = 1.0;

    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    var fx = fromX !== undefined ? fromX : (ui.carRect.x + ui.carRect.w * 0.5);
    var fy = fromY !== undefined ? fromY : (ui.carRect.y + 18);
    addFloatText(fx, fy, (labelText ? labelText + ' ' : '') + '+¥' + val, '#FFE082', 23);
    spawnFlyingCoins(fx, fy, val >= 150 ? 9 : 5);
    AIGCUtils.Audio.playCoin(S.combo);
    persist();
  }

  // ── 四维快捷维护：备件补货 & 老板小憩 ────────────────────────────────────────
  function quickRestock() {
    triggerBounce('stock');
    if (S.stock >= 96) {
      showToast('备件与镀晶耗材充足，无需补货！', '#4ADE80');
      return false;
    }
    var cost = S.storyFlags.arc2_complete ? 38 : 55;
    if (S.money >= cost) {
      S.money -= cost;
      S.stock = clampStat(S.stock + 42);
      AIGCUtils.Audio.playStepComplete();
      showToast('正品耗材补货 +42%（花销 ¥' + cost + '）', '#38BDF8');
    } else {
      // 零死锁保护：资金不足时赊账小额应急补货
      S.stock = clampStat(S.stock + 24);
      AIGCUtils.Audio.playClick();
      showToast('熟人汽配商先赊一批应急耗材 +24%！', '#FFE082');
    }
    persist();
    return true;
  }

  function quickRest() {
    triggerBounce('energy');
    if (S.energy >= 95) {
      showToast('精力充沛，正是大干一场的时候！', '#4ADE80');
      return false;
    }
    var cost = 30;
    if (S.money >= cost) {
      S.money -= cost;
      S.energy = clampStat(S.energy + 36);
      AIGCUtils.Audio.playStepComplete();
      showToast('喝碗热茶拉伸腰背，精力 +36%！', '#4ADE80');
    } else {
      S.energy = clampStat(S.energy + 22);
      AIGCUtils.Audio.playClick();
      showToast('靠在长椅小憩十分钟，精力 +22%！', '#FFE082');
    }
    persist();
    return true;
  }

  function checkHospitalization() {
    if (S.energy > 0) return false;
    S.hospitalVisits += 1;
    var bill = Math.min(Math.floor(S.money * 0.45), 140);
    S.money = Math.max(0, S.money - bill);
    S.energy = 76;
    S.reputation = clampStat(S.reputation - 3);
    S.hospitalInfo = {
      bill: bill,
      visits: S.hospitalVisits
    };
    S.modal = 'hospital';
    S.modalOpenedAt = AIGCUtils._now();
    AIGCUtils.Audio.playTirePop();
    AIGCUtils.Platform.vibrate('heavy');
    persist();
    return true;
  }

  function closeHospitalModal() {
    S.modal = 'none';
    S.hospitalInfo = null;
    if (!S.car) spawnVehicle(pickNextVehicleId(), false);
  }

  // ── 泥块/螺栓/车辆生成 ──────────────────────────────────────────────────────
  function buildMudGrid(vehicle) {
    var grid = [];
    var total = 0;
    for (var r = 0; r < MUD_ROWS; r++) {
      var row = [];
      for (var c = 0; c < MUD_COLS; c++) {
        var inside = true;
        if (r === 0 && (c === 0 || c === MUD_COLS - 1)) inside = false;
        if (vehicle.bodyKind === 'ebike' && r === 0 && (c <= 2 || c >= MUD_COLS - 3)) inside = false;
        var val = inside ? 1 : 0;
        row.push(val);
        total += val;
      }
      grid.push(row);
    }
    S.mudGrid = grid;
    S.mudTotal = Math.max(1, total);
    S.mudCleaned = 0;
  }

  function buildBolts() {
    S.bolts = [
      { rx: 0.24, ry: 0.72, tight: false, flash: 0 },
      { rx: 0.32, ry: 0.80, tight: false, flash: 0 },
      { rx: 0.68, ry: 0.72, tight: false, flash: 0 },
      { rx: 0.76, ry: 0.80, tight: false, flash: 0 }
    ];
    S.wrenchAnim = null;
  }

  function setupStep(stepName) {
    S.stepName = stepName;
    S.pumpHolding = false;
    S.pumpValue = 0;
    S.pumpBurstCooldown = 0;
    S.sprayActive = false;
    S.polishProgress = 0;
    if (stepName === 'wash') {
      buildMudGrid(S.car);
    } else if (stepName === 'wrench') {
      buildBolts();
    }
  }

  function spawnVehicle(vehicleId, isVip) {
    var tpl = AIGCUtils.C.getVehicleById(vehicleId);
    var tierCfg = getShopTierCfg(S.shopTier);
    var liftMul = 1 + S.upgrades.lift * 0.22;
    var repMul = S.reputation >= 80 ? 1.22 : (S.reputation < 35 ? 0.72 : 1.0);
    var stockMul = S.stock < 12 ? 0.75 : 1.0;
    var payout = Math.round(tpl.basePayout * tierCfg.revenueMul * liftMul * repMul * stockMul * (isVip ? 2.5 : 1));
    S.car = {
      id: tpl.id,
      name: isVip ? ('VIP·' + tpl.name) : tpl.name,
      tag: isVip ? '限量超跑加急大单' : tpl.tag,
      bodyKind: tpl.bodyKind,
      paintMain: tpl.paintMain,
      paintAccent: tpl.paintAccent,
      dirtyKey: tpl.dirtyKey,
      cleanKey: tpl.cleanKey,
      steps: tpl.steps.slice(),
      stockCost: tpl.stockCost || 6,
      energyCost: tpl.energyCost || 4,
      payout: payout,
      isVip: Boolean(isVip),
      wheelUpgraded: false,
      polished: false
    };
    S.stepIdx = 0;
    S.carEnterT = 0;
    S.carExitT = 0;
    S.carTransitioning = false;
    S.shineSweep = 0;
    setupStep(S.car.steps[0]);
  }

  function pickNextVehicleId() {
    var dayCfg = getDayCfg(S.day);
    var pool = dayCfg.pool;
    if (S.day === 1 && S.dayOrdersDone === 0 && S.carsFixed === 0) return 'ebike';
    if (S.day === 1 && S.dayOrdersDone === 1) return 'scooter';
    var idx = S.dayOrdersDone % pool.length;
    return pool[idx];
  }

  function completeCurrentStep(bonusMul, qualityText) {
    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    var cx = ui.carRect.x + ui.carRect.w * 0.5;
    var cy = ui.carRect.y + ui.carRect.h * 0.45;

    if (S.stepName === 'wash') S.mudClearedCars += 1;
    if (S.stepName === 'wrench') S.car.wheelUpgraded = true;
    if (S.stepName === 'polish') S.car.polished = true;
    S.shineSweep = 1.0;

    AIGCUtils.Audio.playStepComplete();
    AIGCUtils.Platform.vibrate('light');
    spawnParticles(cx, cy, 18, '#FFE082', 165, 'spark');

    if (S.stepIdx + 1 < S.car.steps.length) {
      var stepTip = Math.max(5, Math.round(S.car.payout * 0.22 * (bonusMul || 1)));
      grantRevenue(stepTip, cx, cy - 12, qualityText || '工序完成');
      S.stepIdx += 1;
      setupStep(S.car.steps[S.stepIdx]);
      return;
    }

    // 整车交付 + 扣除库存与精力 + 记入名车图鉴
    S.combo += 1;
    if (S.combo > S.maxCombo) S.maxCombo = S.combo;
    S.comboTimer = 18;
    var comboMul = 1 + Math.min(0.6, (S.combo - 1) * 0.12);
    var finalPay = Math.round(S.car.payout * (bonusMul || 1) * comboMul);
    S.carsFixed += 1;
    S.dayOrdersDone += 1;

    var stockUse = Math.max(2, Math.round((S.car.stockCost || 6) * (S.storyFlags.arc2_complete ? 0.72 : 1.0)));
    var energyUse = Math.max(1, Math.round((S.car.energyCost || 4) - S.upgrades.apprentice * 0.45));
    S.stock = clampStat(S.stock - stockUse);
    S.energy = clampStat(S.energy - energyUse);
    if ((bonusMul || 1) >= 1.15) {
      S.reputation = clampStat(S.reputation + 1);
    }

    // 解锁名车图鉴
    var carId = S.car.id;
    S.meta.unlockedCars[carId] = (S.meta.unlockedCars[carId] || 0) + 1;

    S.hitstopSec = 0.04;
    S.shakeSec = 0.16;
    S.shakeMag = 4;

    var tag = qualityText || (S.car.isVip ? '超跑大单丰收' : '翻新交付');
    grantRevenue(finalPay, cx, cy - 16, tag);
    spawnParticles(cx, cy, 28, '#1AD1FF', 210, 'confetti');
    spawnParticles(cx, cy, 20, '#FFB020', 190, 'confetti');
    AIGCUtils.Platform.vibrate('medium');

    S.carTransitioning = true;
    S.carExitT = 0.001;
  }

  // ── 剧情暗线 / 行业事件 / 每5天生死考 调度引擎 ────────────────────────────────
  function pickIndustryEventForDay(day) {
    var list = AIGCUtils.C.INDUSTRY_EVENTS || [];
    var candidates = [];
    for (var i = 0; i < list.length; i++) {
      var ev = list[i];
      if (S.triggeredEvents[ev.id]) continue;
      if (day >= (ev.minDay || 1) && day <= (ev.maxDay || 25)) {
        candidates.push(ev);
      }
    }
    if (candidates.length === 0) return null;
    var pick = candidates[(day * 7 + S.carsFixed) % candidates.length];
    return pick;
  }

  function openStoryOrEventModal(evObj, kind, afterAction) {
    S.activeEvent = {
      id: evObj.id,
      kind: kind, // 'story' | 'exam' | 'industry'
      badge: evObj.badge || (kind === 'industry' ? ('行业事件 · ' + (evObj.tag || '汽修实务')) : '工坊大事件'),
      title: evObj.title,
      speaker: evObj.speaker || '来访车主',
      avatarId: evObj.avatarId || 'customer_m',
      emotion: evObj.emotion || 'neutral',
      desc: evObj.desc,
      choices: evObj.choices || []
    };
    S.eventOutcome = null;
    S.pendingAfterEvent = afterAction || 'continue';
    S.modal = 'story_event';
    S.modalOpenedAt = AIGCUtils._now();
    AIGCUtils.Audio.playClick();
  }

  function canPickChoice(ch) {
    if (!ch) return false;
    if (ch.reqMoney && S.money < ch.reqMoney) return false;
    if (ch.reqRep && S.reputation < ch.reqRep) return false;
    return true;
  }

  function selectEventChoice(choiceIdx) {
    if (S.modal !== 'story_event' || !S.activeEvent || S.eventOutcome) return false;
    var ch = S.activeEvent.choices[choiceIdx];
    if (!ch) return false;
    if (!canPickChoice(ch)) {
      if (ch.reqMoney && S.money < ch.reqMoney) {
        showToast('流动资金不足，需 ¥' + ch.reqMoney, '#FF3B5C');
      } else if (ch.reqRep && S.reputation < ch.reqRep) {
        showToast('口碑声誉不足，需口碑 ≥ ' + ch.reqRep, '#FF3B5C');
      }
      return false;
    }

    var ev = S.activeEvent;
    if (ev.kind === 'story') S.triggeredStoryNodes[ev.id] = true;
    else if (ev.kind === 'exam') S.completedExams[ev.id] = true;
    else S.triggeredEvents[ev.id] = true;

    // 写入跨天暗线 storyFlags
    if (ch.setFlags) {
      var fKeys = Object.keys(ch.setFlags);
      for (var fi = 0; fi < fKeys.length; fi++) {
        S.storyFlags[fKeys[fi]] = ch.setFlags[fKeys[fi]];
      }
    }

    // 应用四维 + 良心数值变化
    var eff = ch.effects || {};
    var deltaParts = [];
    if (eff.money) {
      if (eff.money > 0) {
        S.money += eff.money;
        S.totalRevenue += eff.money;
        S.dayRevenue += eff.money;
        deltaParts.push('资金 +¥' + eff.money);
      } else {
        S.money = Math.max(0, S.money + eff.money);
        deltaParts.push('资金 -¥' + Math.abs(eff.money));
      }
    }
    if (eff.stock) {
      S.stock = clampStat(S.stock + eff.stock);
      deltaParts.push('备件 ' + (eff.stock > 0 ? '+' : '') + eff.stock);
    }
    if (eff.rep) {
      S.reputation = clampStat(S.reputation + eff.rep);
      deltaParts.push('口碑 ' + (eff.rep > 0 ? '+' : '') + eff.rep);
    }
    if (eff.energy) {
      S.energy = clampStat(S.energy + eff.energy);
      deltaParts.push('精力 ' + (eff.energy > 0 ? '+' : '') + eff.energy);
    }
    if (eff.integrity) {
      S.integrity = clampStat(S.integrity + eff.integrity);
      deltaParts.push('良心 ' + (eff.integrity > 0 ? '+' : '') + eff.integrity);
    }

    if (eff.rep > 0 || eff.money > 0) {
      AIGCUtils.Audio.playStepComplete();
    } else {
      AIGCUtils.Audio.playClick();
    }

    S.eventOutcome = {
      chosenLabel: ch.label,
      resultText: ch.resultText || '已妥善处理，工坊继续向前迈进！',
      deltaSummary: deltaParts.length > 0 ? deltaParts.join(' · ') : '经营平稳推进'
    };
    persist();
    return true;
  }

  function confirmEventOutcome() {
    if (S.modal !== 'story_event' || !S.eventOutcome) return;
    var nextAction = S.pendingAfterEvent || 'continue';
    S.activeEvent = null;
    S.eventOutcome = null;
    S.pendingAfterEvent = null;
    S.modal = 'none';

    if (checkHospitalization()) return;

    if (nextAction === 'ending_report') {
      openEndingReportModal();
    } else if (nextAction === 'day_report') {
      openDayReportModal();
    } else {
      spawnVehicle(pickNextVehicleId(), false);
    }
  }

  function finishCarExit() {
    S.carTransitioning = false;
    S.carExitT = 0;

    // 精力归零先进医院（非前30秒保护期内）
    if (S.elapsedSec >= 30 && checkHospitalization()) return;

    // 严格遵守：前30秒绝不弹任何强阻断弹窗
    if (S.elapsedSec < 30 && S.day === 1) {
      if (S.dayOrdersDone >= S.dayTargetOrders) {
        S.dayTargetOrders += 1;
        showToast('手艺爆单！再加一位街坊回头客！', '#4ADE80');
      }
      spawnVehicle(pickNextVehicleId(), false);
      return;
    }

    // 1. 若当日还未达标，在第1单后检查跨天回旋镖暗线，或在非暗线日触发专属行业事件
    if (S.dayOrdersDone < S.dayTargetOrders) {
      if (!S.dayStoryDone && S.dayOrdersDone === 1) {
        var storyNode = AIGCUtils.C.getStoryNodeForDay(S.day, S.storyFlags, S.triggeredStoryNodes);
        if (storyNode) {
          S.dayStoryDone = true;
          openStoryOrEventModal(storyNode, 'story', 'continue');
          return;
        }
      }
      if (!S.dayEventDone && S.dayOrdersDone >= 2) {
        var indEv = pickIndustryEventForDay(S.day);
        if (indEv) {
          S.dayEventDone = true;
          openStoryOrEventModal(indEv, 'industry', 'continue');
          return;
        }
      }
      spawnVehicle(pickNextVehicleId(), false);
      return;
    }

    // 2. 当日订单已达标：检查每5天高潮生死考（第5/10/15/20/25天）
    var dayCfg = getDayCfg(S.day);
    if (dayCfg.examId && !S.completedExams[dayCfg.examId]) {
      var examObj = AIGCUtils.C.EXAMS[dayCfg.examId];
      if (examObj) {
        var afterExam = (S.day >= MAX_DAYS) ? 'ending_report' : 'day_report';
        openStoryOrEventModal(examObj, 'exam', afterExam);
        return;
      }
    }

    // 3. 若当日尚有未触发的暗线节点（兜底确保不错过任何跨天回旋镖）
    var lateStory = AIGCUtils.C.getStoryNodeForDay(S.day, S.storyFlags, S.triggeredStoryNodes);
    if (lateStory) {
      S.dayStoryDone = true;
      var afterLate = (S.day >= MAX_DAYS) ? 'ending_report' : 'day_report';
      openStoryOrEventModal(lateStory, 'story', afterLate);
      return;
    }

    // 4. 第25天完成直达终局战报卡；其余进入每日收工战报卡
    if (S.day >= MAX_DAYS) {
      openEndingReportModal();
    } else {
      openDayReportModal();
    }
  }

  function openDayReportModal() {
    var dayCfg = getDayCfg(S.day);
    var tierCfg = getShopTierCfg(S.shopTier);
    var dayBonus = dayCfg.bonus;
    var rentCost = Math.min(Math.floor(S.money * 0.2), tierCfg.dailyRent || 20);
    if (!S.dayBonusPaid) {
      S.dayBonusPaid = true;
      S.money = Math.max(0, S.money + dayBonus - rentCost);
      S.totalRevenue += dayBonus;
      S.dayRevenue += dayBonus;
      // 隔夜损耗：耗材挥发-6，夜间休息恢复精力+18
      S.stock = clampStat(S.stock - 6);
      S.energy = clampStat(S.energy + 18);
      persist();
    }
    var arcsDone = AIGCUtils.C.countCompletedArcs(S.storyFlags);
    S.lastReport = {
      day: S.day,
      dayTitle: dayCfg.title,
      dayRevenue: Math.round(S.dayRevenue),
      dayBonus: dayBonus,
      rentCost: rentCost,
      totalRevenue: Math.round(S.totalRevenue),
      bestDailyRevenue: Math.round(S.meta.bestDailyRevenue),
      shopTier: S.shopTier,
      shopName: tierCfg.name,
      reputation: S.reputation,
      stock: S.stock,
      energy: S.energy,
      wealthTitle: AIGCUtils.C.getWealthTitle(S.totalRevenue),
      beatPercent: AIGCUtils.C.calcBeatPercent(S.totalRevenue, S.reputation, arcsDone),
      doubled: false
    };
    S.modal = 'day_report';
    S.modalOpenedAt = AIGCUtils._now();
    AIGCUtils.Audio.playTierUp();
  }

  function openEndingReportModal() {
    S.runEnded = true;
    var ending = AIGCUtils.C.evaluateEnding(S);
    var arcsDone = AIGCUtils.C.countCompletedArcs(S.storyFlags);
    var recaps = AIGCUtils.C.buildArcRecap(S.storyFlags);
    var beatPct = AIGCUtils.C.calcBeatPercent(S.totalRevenue, S.reputation, arcsDone);

    // 写入跨局荣誉墙
    S.meta.totalRunsCompleted = (S.meta.totalRunsCompleted || 0) + 1;
    var prevEnd = S.meta.unlockedEndings[ending.id];
    S.meta.unlockedEndings[ending.id] = {
      unlocked: true,
      bestRevenue: Math.max(Math.round(S.totalRevenue), (prevEnd && prevEnd.bestRevenue) || 0)
    };
    persist();

    S.finalReport = {
      ending: ending,
      totalRevenue: Math.round(S.totalRevenue),
      shopTier: S.shopTier,
      shopName: getShopTierCfg(S.shopTier).name,
      reputation: S.reputation,
      integrity: S.integrity,
      carsFixed: S.carsFixed,
      arcsDone: arcsDone,
      recaps: recaps,
      beatPercent: beatPct,
      wealthTitle: ending.title
    };
    S.modal = 'ending_report';
    S.modalOpenedAt = AIGCUtils._now();
    AIGCUtils.Audio.playTierUp();
    AIGCUtils.Platform.vibrate('heavy');
  }

  function advanceNextDay() {
    if (S.day >= MAX_DAYS) {
      openEndingReportModal();
      return;
    }
    S.day += 1;
    var nextDayCfg = getDayCfg(S.day);
    S.dayOrdersDone = 0;
    S.dayTargetOrders = nextDayCfg.targetOrders;
    S.dayRevenue = 0;
    S.dayBonusPaid = false;
    S.dayStoryDone = false;
    S.dayEventDone = false;
    S.modal = 'none';
    persist();
    spawnVehicle(pickNextVehicleId(), false);
    showToast(nextDayCfg.title + ' 开门大吉！', '#FFE082');
  }

  // ── 店铺升阶（5阶可视跃升） ────────────────────────────────────────────────
  function tryUpgradeShopTier() {
    var next = getNextShopTierCfg();
    if (!next) {
      showToast('已登顶5阶霓虹超跑定制殿堂！', '#A855F7');
      return false;
    }
    if (S.money < next.threshold) {
      showToast('升阶需资金 ¥' + next.threshold + '，还差 ¥' + Math.ceil(next.threshold - S.money), '#FFB020');
      return false;
    }
    S.money -= next.threshold;
    S.shopTier = next.tier;
    S.reputation = clampStat(S.reputation + 6);
    S.hitstopSec = 0.04;
    S.shakeSec = 0.25;
    S.shakeMag = 6;
    triggerBounce('tier');
    AIGCUtils.Audio.playTierUp();
    AIGCUtils.Platform.vibrate('heavy');

    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    spawnParticles(ui.w * 0.5, ui.stage.y + ui.stage.h * 0.4, 48, next.accent, 260, 'confetti');
    spawnParticles(ui.w * 0.5, ui.stage.y + ui.stage.h * 0.4, 36, '#FFE082', 240, 'confetti');

    S.tierBanner = {
      tier: next.tier,
      name: next.name,
      desc: next.desc,
      accent: next.accent,
      t: 2.8,
      maxT: 2.8
    };
    persist();
    return true;
  }

  // ── 设备与人力升级 ──────────────────────────────────────────────────────────
  function tryBuyUpgrade(upgId) {
    var list = AIGCUtils.C.UPGRADES;
    var upg = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === upgId) { upg = list[i]; break; }
    }
    if (!upg) return false;
    var lv = S.upgrades[upgId] || 0;
    if (lv >= upg.maxLevel) {
      showToast(upg.name + '已升至满级！', upg.color);
      return false;
    }
    var cost = AIGCUtils.C.getUpgradeCost(upg, lv);
    if (S.money < cost) {
      showToast(upg.name + '升级需 ¥' + cost, '#FFB020');
      return false;
    }
    S.money -= cost;
    S.upgrades[upgId] = lv + 1;
    triggerBounce('upg_' + upgId);
    AIGCUtils.Audio.playStepComplete();
    AIGCUtils.Platform.vibrate('light');
    showToast(upg.name + ' 升级至 Lv.' + (lv + 1) + '！', upg.color);
    persist();
    return true;
  }

  // ── 4大剧情融合激励点位（KwaiAd.showRewarded） ───────────────────────────────
  function triggerTurboBoost() {
    triggerBounce('boost_turbo');
    AIGCUtils.Platform.triggerReward({
      title: '超级涡轮工具 60秒',
      desc: '高压水枪范围翻倍、打气/冲泥/拧螺丝效率x3！',
      onRewarded: function () {
        S.turboSec = 60;
        AIGCUtils.Audio.playTierUp();
        AIGCUtils.Platform.vibrate('medium');
        showToast('超级涡轮工具已激活 60 秒（效率x3）！', '#1AD1FF');
      },
      onCancel: function () {
        showToast('已取消，未激活涡轮工具', '#94A3B8');
      }
    });
  }

  function openVipOfferModal() {
    if (S.elapsedSec < 30) {
      showToast('先完成热身单，稍后开放超跑加急单！', '#FFE082');
      return;
    }
    S.modal = 'vip_offer';
    S.modalOpenedAt = AIGCUtils._now();
  }

  function triggerVipSupercarOrder() {
    AIGCUtils.Platform.triggerReward({
      title: '承接限量超跑加急大单',
      desc: '立即开进暗金赛道神车，翻新报酬2.5倍暴涨！',
      onRewarded: function () {
        S.modal = 'none';
        S.vipReady = false;
        S.vipCooldownSec = 45;
        spawnVehicle('hypercar_gold', true);
        AIGCUtils.Audio.playTierUp();
        AIGCUtils.Platform.vibrate('medium');
        showToast('VIP限量超跑已入位！翻新报酬x2.5！', '#FFE082');
      },
      onCancel: function () {
        showToast('已取消，未承接超跑加急单', '#94A3B8');
      }
    });
  }

  function triggerMasterMechanic() {
    triggerBounce('boost_master');
    AIGCUtils.Platform.triggerReward({
      title: '雇金牌机修大师 60秒',
      desc: '大师自动开工修车，工坊被动流水x4且省精力！',
      onRewarded: function () {
        S.masterSec = 60;
        AIGCUtils.Audio.playTierUp();
        AIGCUtils.Platform.vibrate('medium');
        showToast('金牌机修大师上岗 60 秒，全自动创收！', '#4ADE80');
      },
      onCancel: function () {
        showToast('已取消，金牌大师未上岗', '#94A3B8');
      }
    });
  }

  function triggerDoubleDayRevenue() {
    if (!S.lastReport || S.lastReport.doubled) return;
    AIGCUtils.Platform.triggerReward({
      title: '收工营业额双倍领取',
      desc: '今日收工营业额 ¥' + S.lastReport.dayRevenue + ' 立即翻倍入账！',
      onRewarded: function () {
        if (!S.lastReport || S.lastReport.doubled) return;
        var extra = Math.max(10, S.lastReport.dayRevenue);
        S.lastReport.doubled = true;
        S.lastReport.dayRevenue += extra;
        S.money += extra;
        S.totalRevenue += extra;
        S.dayRevenue += extra;
        var arcsDone = AIGCUtils.C.countCompletedArcs(S.storyFlags);
        persist();
        S.lastReport.totalRevenue = Math.round(S.totalRevenue);
        S.lastReport.bestDailyRevenue = Math.round(S.meta.bestDailyRevenue);
        S.lastReport.wealthTitle = AIGCUtils.C.getWealthTitle(S.totalRevenue);
        S.lastReport.beatPercent = AIGCUtils.C.calcBeatPercent(S.totalRevenue, S.reputation, arcsDone);
        AIGCUtils.Audio.playTierUp();
        showToast('营业额双倍到账 +¥' + extra + '！', '#FFE082');
      },
      onCancel: function () {
        showToast('已取消双倍领取，保留原营业额', '#94A3B8');
      }
    });
  }

  // ── 互动手势：补胎 / 冲泥 / 拧螺丝 / 镀晶 ──────────────────────────────────
  function handleStageDown(x, y) {
    if (S.carTransitioning || !S.car) return;
    if (S.stepName === 'pump') {
      if (S.pumpBurstCooldown <= 0) {
        S.pumpHolding = true;
        triggerBounce('pump');
      }
    } else if (S.stepName === 'wash') {
      S.sprayActive = true;
      S.sprayX = x;
      S.sprayY = y;
      scrubMudAt(x, y);
    } else if (S.stepName === 'wrench') {
      tryTightenBoltAt(x, y, true);
    } else if (S.stepName === 'polish') {
      S.sprayActive = true;
      S.polishSparkleX = x;
      S.polishSparkleY = y;
      polishAt(x, y, 0.09);
    }
  }

  function handleStageMove(x, y) {
    if (S.carTransitioning || !S.car) return;
    if (S.stepName === 'wash' && S.sprayActive) {
      S.sprayX = x;
      S.sprayY = y;
      scrubMudAt(x, y);
    } else if (S.stepName === 'wrench') {
      tryTightenBoltAt(x, y, false);
    } else if (S.stepName === 'polish' && S.sprayActive) {
      S.polishSparkleX = x;
      S.polishSparkleY = y;
      polishAt(x, y, 0.055);
    }
  }

  function handleStageUp() {
    if (S.stepName === 'pump' && S.pumpHolding) {
      S.pumpHolding = false;
      evaluatePumpRelease();
    }
    S.sprayActive = false;
  }

  function evaluatePumpRelease() {
    if (S.carTransitioning || !S.car || S.stepName !== 'pump') return;
    var v = S.pumpValue;
    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    var cx = ui.carRect.x + ui.carRect.w * 0.5;
    var cy = ui.carRect.y + ui.carRect.h * 0.4;

    if (v >= S.pumpPerfectMin && v <= S.pumpPerfectMax) {
      S.perfectPumps += 1;
      completeCurrentStep(1.25, '完美胎压！');
    } else if (v >= S.pumpGreenMin && v <= S.pumpGreenMax) {
      completeCurrentStep(1.0, '补胎成功！');
    } else if (v < S.pumpGreenMin && v > 0.08) {
      addFloatText(cx, cy, '气压不足，再按住一会儿！', '#FFB020', 16);
      S.pumpValue = Math.max(0, v - 0.15);
    } else if (v > S.pumpGreenMax) {
      triggerTireBurst();
    }
  }

  function triggerTireBurst() {
    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    var cx = ui.carRect.x + ui.carRect.w * 0.5;
    var cy = ui.carRect.y + ui.carRect.h * 0.6;
    S.pumpHolding = false;
    S.pumpValue = 0;
    S.pumpBurstCooldown = 0.45;
    S.shakeSec = 0.2;
    S.shakeMag = 6;
    AIGCUtils.Audio.playTirePop();
    AIGCUtils.Platform.vibrate('medium');
    spawnParticles(cx, cy, 18, '#94A3B8', 170, 'foam');
    addFloatText(cx, cy - 16, '充爆啦！停在绿区松手！', '#FF3B5C', 17);
  }

  function scrubMudAt(x, y) {
    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    var cr = ui.carRect;
    var radiusCells = 1.45 + S.upgrades.watergun * 0.22 + (S.turboSec > 0 ? 1.2 : 0);
    var cleanedNow = 0;

    for (var r = 0; r < MUD_ROWS; r++) {
      for (var c = 0; c < MUD_COLS; c++) {
        if (!S.mudGrid[r][c]) continue;
        var cellX = cr.x + ((c + 0.5) / MUD_COLS) * cr.w;
        var cellY = cr.y + ((r + 0.5) / MUD_ROWS) * cr.h;
        var dx = (x - cellX) / (cr.w / MUD_COLS);
        var dy = (y - cellY) / (cr.h / MUD_ROWS);
        if (dx * dx + dy * dy <= radiusCells * radiusCells) {
          S.mudGrid[r][c] = 0;
          S.mudCleaned += 1;
          cleanedNow += 1;
        }
      }
    }

    if (cleanedNow > 0) {
      AIGCUtils.Audio.playSpray();
      spawnParticles(x, y, Math.min(8, cleanedNow * 2), '#1AD1FF', 130, 'foam');
      spawnParticles(x, y, Math.min(4, cleanedNow), '#7C4E29', 95, 'mud');
      if (S.mudCleaned / S.mudTotal >= 0.88) {
        for (var rr = 0; rr < MUD_ROWS; rr++) {
          for (var cc = 0; cc < MUD_COLS; cc++) S.mudGrid[rr][cc] = 0;
        }
        S.mudCleaned = S.mudTotal;
        completeCurrentStep(S.turboSec > 0 ? 1.2 : 1.0, '镜面冲净！');
      }
    }
  }

  function tryTightenBoltAt(x, y, allowFallbackNearest) {
    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    var cr = ui.carRect;
    var hitRadius = S.turboSec > 0 ? 58 : 42;
    var hitAny = false;
    var nearestIdx = -1;
    var nearestDist = 9999;

    for (var i = 0; i < S.bolts.length; i++) {
      var b = S.bolts[i];
      if (b.tight) continue;
      var bx = cr.x + b.rx * cr.w;
      var by = cr.y + b.ry * cr.h;
      var d = Math.sqrt((x - bx) * (x - bx) + (y - by) * (y - by));
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
      if (d <= hitRadius) {
        tightenBolt(i, bx, by);
        hitAny = true;
        if (S.turboSec <= 0) break;
      }
    }

    if (!hitAny && allowFallbackNearest && nearestIdx >= 0 && nearestDist < 140) {
      var nb = S.bolts[nearestIdx];
      tightenBolt(nearestIdx, cr.x + nb.rx * cr.w, cr.y + nb.ry * cr.h);
    }
  }

  function tightenBolt(idx, bx, by) {
    var b = S.bolts[idx];
    if (!b || b.tight) return;
    b.tight = true;
    b.flash = 1.0;
    S.wrenchAnim = { x: bx, y: by, t: 0.26, maxT: 0.26 };
    AIGCUtils.Audio.playWrench();
    AIGCUtils.Platform.vibrate('light');
    spawnParticles(bx, by, 10, '#FFB020', 150, 'spark');

    var done = true;
    for (var i = 0; i < S.bolts.length; i++) {
      if (!S.bolts[i].tight) { done = false; break; }
    }
    if (done) {
      completeCurrentStep(S.turboSec > 0 ? 1.2 : 1.0, '锻造轮毂就位！');
    }
  }

  function polishAt(x, y, delta) {
    var mul = S.turboSec > 0 ? 2.4 : (1 + S.upgrades.watergun * 0.12);
    S.polishProgress = Math.min(1, S.polishProgress + delta * mul);
    AIGCUtils.Audio.playPolish();
    spawnParticles(x, y, 4, '#E879F9', 95, 'spark');
    spawnParticles(x, y, 3, '#FFE082', 80, 'spark');
    if (S.polishProgress >= 1) {
      completeCurrentStep(1.15, '9H镜面镀晶！');
    }
  }

  // ── 每帧主更新 ─────────────────────────────────────────────────────────────
  function update(dt) {
    if (!S.initialized) return;
    if (S.paused || S.bgPaused) return;
    if (AIGCUtils.Platform.getPendingReward()) return;

    if (S.hitstopSec > 0) {
      S.hitstopSec = Math.max(0, S.hitstopSec - dt);
      return;
    }

    S.elapsedSec += dt;
    if (S.shakeSec > 0) S.shakeSec = Math.max(0, S.shakeSec - dt);
    if (S.cashPulse > 0) S.cashPulse = Math.max(0, S.cashPulse - dt * 3.5);
    if (S.shineSweep > 0) S.shineSweep = Math.max(0, S.shineSweep - dt * 1.4);
    if (S.comboTimer > 0) {
      S.comboTimer -= dt;
      if (S.comboTimer <= 0) S.combo = 0;
    }

    if (S.turboSec > 0) S.turboSec = Math.max(0, S.turboSec - dt);
    if (S.masterSec > 0) S.masterSec = Math.max(0, S.masterSec - dt);

    // VIP限量超跑入口冷却（30秒后才点亮）
    if (S.elapsedSec >= 30 && !S.vipReady) {
      S.vipCooldownSec -= dt;
      if (S.vipCooldownSec <= 0) S.vipReady = true;
    }

    if (S.tierBanner) {
      S.tierBanner.t -= dt;
      if (S.tierBanner.t <= 0) S.tierBanner = null;
    }
    if (S.toast) {
      S.toast.t -= dt;
      if (S.toast.t <= 0) S.toast = null;
    }

    var bKeys = Object.keys(S.btnBounce);
    for (var bi = 0; bi < bKeys.length; bi++) {
      var bk = bKeys[bi];
      S.btnBounce[bk] = Math.max(0, S.btnBounce[bk] - dt * 5.2);
    }

    // 氛围水雾/蒸汽粒子
    S.ambientAccum += dt;
    if (S.ambientAccum >= 0.45 && S.ambientSteam.length < 18) {
      S.ambientAccum = 0;
      var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
      S.ambientSteam.push({
        x: ui.stage.x + 24 + Math.random() * (ui.stage.w - 48),
        y: ui.stage.y + ui.stage.h * 0.62,
        vy: -16 - Math.random() * 16,
        r: 4 + Math.random() * 7,
        t: 2.0,
        maxT: 2.0
      });
    }

    if (S.modal !== 'none') {
      updateFx(dt);
      return;
    }

    if (S.carEnterT < 1) {
      S.carEnterT = Math.min(1, S.carEnterT + dt * 3.2);
    }
    if (S.carTransitioning) {
      S.carExitT += dt * 2.6;
      if (S.carExitT >= 1) finishCarExit();
      updateFx(dt);
      return;
    }

    if (S.pumpBurstCooldown > 0) {
      S.pumpBurstCooldown = Math.max(0, S.pumpBurstCooldown - dt);
    }
    if (S.stepName === 'pump' && S.pumpHolding) {
      var speed = S.turboSec > 0 ? 0.92 : 0.62;
      S.pumpValue += dt * speed;
      AIGCUtils.Audio.playPumpTick(S.pumpValue);
      if (S.pumpValue >= 0.96) triggerTireBurst();
    }

    if (S.upgrades.gantry > 0 || S.masterSec > 0) {
      S.gantryPhase = (S.gantryPhase + dt * 1.4) % (Math.PI * 2);
    }

    if (S.wrenchAnim) {
      S.wrenchAnim.t -= dt;
      if (S.wrenchAnim.t <= 0) S.wrenchAnim = null;
    }

    // 被动自动流水
    var passiveRate = getPassivePerSec();
    if (passiveRate > 0) {
      S.passiveAccum += dt;
      if (S.passiveAccum >= 1.5) {
        S.passiveAccum -= 1.5;
        var gain = Math.max(1, Math.round(passiveRate * 1.5));
        S.money += gain;
        S.totalRevenue += gain;
        S.dayRevenue += gain;
        var ui2 = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
        addFloatText(ui2.stage.x + ui2.stage.w * 0.5, ui2.stage.y + 108, '自动流水 +¥' + gain, '#4ADE80', 13);
        persist();
      }
    }

    // 自动协助当前工序
    var hasAutoWash = (S.upgrades.gantry > 0 || S.masterSec > 0) && S.stepName === 'wash';
    var hasAutoWork = (S.upgrades.apprentice > 0 || S.masterSec > 0) && (S.stepName === 'wrench' || S.stepName === 'polish' || S.stepName === 'pump');
    if (hasAutoWash || hasAutoWork) {
      S.autoAssistAccum += dt;
      var interval = S.masterSec > 0 ? 0.36 : 0.95;
      if (S.autoAssistAccum >= interval) {
        S.autoAssistAccum = 0;
        performAutoAssist();
      }
    }

    updateFx(dt);
  }

  function performAutoAssist() {
    if (!S.car || S.carTransitioning) return;
    var ui = AIGCUtils.Layout.ui || AIGCUtils.Layout.calc();
    var cr = ui.carRect;

    if (S.stepName === 'wash') {
      for (var r = 0; r < MUD_ROWS; r++) {
        for (var c = 0; c < MUD_COLS; c++) {
          if (S.mudGrid[r][c]) {
            var cx = cr.x + ((c + 0.5) / MUD_COLS) * cr.w;
            var cy = cr.y + ((r + 0.5) / MUD_ROWS) * cr.h;
            scrubMudAt(cx, cy);
            return;
          }
        }
      }
    } else if (S.stepName === 'wrench') {
      for (var i = 0; i < S.bolts.length; i++) {
        if (!S.bolts[i].tight) {
          tightenBolt(i, cr.x + S.bolts[i].rx * cr.w, cr.y + S.bolts[i].ry * cr.h);
          return;
        }
      }
    } else if (S.stepName === 'polish') {
      polishAt(cr.x + cr.w * (0.25 + Math.random() * 0.5), cr.y + cr.h * 0.45, S.masterSec > 0 ? 0.24 : 0.14);
    } else if (S.stepName === 'pump' && S.masterSec > 0 && !S.pumpHolding) {
      S.pumpValue = Math.min(0.72, S.pumpValue + 0.28);
      if (S.pumpValue >= 0.70) completeCurrentStep(1.15, '金牌大师代补！');
    }
  }

  function updateFx(dt) {
    for (var i = S.particles.length - 1; i >= 0; i--) {
      var p = S.particles[i];
      p.t -= dt;
      if (p.t <= 0) { S.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'foam' ? 110 : 280) * dt;
    }
    for (var s = S.ambientSteam.length - 1; s >= 0; s--) {
      var st = S.ambientSteam[s];
      st.t -= dt;
      if (st.t <= 0) { S.ambientSteam.splice(s, 1); continue; }
      st.y += st.vy * dt;
      st.r += dt * 2.5;
    }
    for (var j = S.coins.length - 1; j >= 0; j--) {
      var c = S.coins[j];
      c.p += dt / c.dur;
      if (c.p >= 1) {
        S.coins.splice(j, 1);
        S.cashPulse = Math.min(1, S.cashPulse + 0.35);
      }
    }
    for (var k = S.floatTexts.length - 1; k >= 0; k--) {
      var f = S.floatTexts[k];
      f.t -= dt;
      f.y += f.vy * dt;
      f.vy *= 0.94;
      if (f.t <= 0) S.floatTexts.splice(k, 1);
    }
  }

  function init() {
    if (S.initialized) return;
    var saved = AIGCUtils.Storage.load();
    S.money = saved.money;
    S.totalRevenue = saved.totalRevenue;
    S.stock = saved.stock;
    S.reputation = saved.reputation;
    S.energy = saved.energy;
    S.integrity = saved.integrity;
    S.shopTier = saved.shopTier;
    S.day = saved.day;
    S.carsFixed = saved.carsFixed;
    S.hospitalVisits = saved.hospitalVisits;
    S.perfectPumps = saved.perfectPumps;
    S.mudClearedCars = saved.mudClearedCars;
    S.maxCombo = saved.maxCombo;
    S.runEnded = saved.runEnded;
    S.storyFlags = saved.storyFlags || {};
    S.triggeredStoryNodes = saved.triggeredStoryNodes || {};
    S.triggeredEvents = saved.triggeredEvents || {};
    S.completedExams = saved.completedExams || {};
    S.upgrades = saved.upgrades;
    S.meta = saved.meta || AIGCUtils.Storage.defaultMeta();
    AIGCUtils.Audio.setMuted(S.meta.muted);

    var dayCfg = getDayCfg(S.day);
    S.dayTargetOrders = dayCfg.targetOrders;
    S.dayOrdersDone = 0;
    S.dayRevenue = 0;
    S.dayBonusPaid = false;

    AIGCUtils.Platform.init({
      onHide: function () {
        S.bgPaused = true;
        AIGCUtils.Audio.setPaused(true);
      },
      onShow: function () {
        S.bgPaused = false;
        AIGCUtils.Audio.setPaused(false);
      }
    });

    // 桌面快捷方式回访每日补贴
    if (AIGCUtils.Platform.isFromShortcut()) {
      var todayStr = new Date().toISOString().slice(0, 10);
      if (S.meta.shortcutGiftDate !== todayStr) {
        S.meta.shortcutGiftDate = todayStr;
        S.money += 88;
        S.totalRevenue += 88;
        persist();
        showToast('桌面回访开业礼包 +¥88！', '#FFE082');
      }
    }

    spawnVehicle(pickNextVehicleId(), false);
    S.initialized = true;
  }

  function restartNewRun() {
    var fresh = AIGCUtils.Storage.resetRunPreserveMeta(S.meta);
    S.money = fresh.money;
    S.totalRevenue = fresh.totalRevenue;
    S.stock = fresh.stock;
    S.reputation = fresh.reputation;
    S.energy = fresh.energy;
    S.integrity = fresh.integrity;
    S.shopTier = 1;
    S.day = 1;
    S.carsFixed = 0;
    S.hospitalVisits = 0;
    S.perfectPumps = 0;
    S.mudClearedCars = 0;
    S.maxCombo = 0;
    S.runEnded = false;
    S.storyFlags = {};
    S.triggeredStoryNodes = {};
    S.triggeredEvents = {};
    S.completedExams = {};
    S.dayStoryDone = false;
    S.dayEventDone = false;
    S.upgrades = { watergun: 0, gantry: 0, lift: 0, apprentice: 0 };
    S.dayOrdersDone = 0;
    S.dayTargetOrders = getDayCfg(1).targetOrders;
    S.dayRevenue = 0;
    S.dayBonusPaid = false;
    S.turboSec = 0;
    S.masterSec = 0;
    S.combo = 0;
    S.activeEvent = null;
    S.eventOutcome = null;
    S.finalReport = null;
    S.modal = 'none';
    S.paused = false;
    spawnVehicle('ebike', false);
    showToast('开启新一轮25天创业！已保留全部图鉴与荣誉墙！', '#FFE082');
  }

  function openCollectionModal(tab) {
    S.collectionTab = tab || 'cars';
    S.modal = 'collection';
    S.modalOpenedAt = AIGCUtils._now();
  }

  function isModalSkipReady() {
    return (AIGCUtils._now() - S.modalOpenedAt) >= 800;
  }

  AIGCUtils.Game = {
    state: S,
    MUD_COLS: MUD_COLS,
    MUD_ROWS: MUD_ROWS,
    MAX_DAYS: MAX_DAYS,
    init: init,
    update: update,
    getDayCfg: getDayCfg,
    getShopTierCfg: getShopTierCfg,
    getNextShopTierCfg: getNextShopTierCfg,
    canUpgradeShopTier: canUpgradeShopTier,
    getPassivePerSec: getPassivePerSec,
    quickRestock: quickRestock,
    quickRest: quickRest,
    closeHospitalModal: closeHospitalModal,
    handleStageDown: handleStageDown,
    handleStageMove: handleStageMove,
    handleStageUp: handleStageUp,
    completeCurrentStep: completeCurrentStep,
    tryUpgradeShopTier: tryUpgradeShopTier,
    tryBuyUpgrade: tryBuyUpgrade,
    selectEventChoice: selectEventChoice,
    confirmEventOutcome: confirmEventOutcome,
    canPickChoice: canPickChoice,
    triggerTurboBoost: triggerTurboBoost,
    openVipOfferModal: openVipOfferModal,
    triggerVipSupercarOrder: triggerVipSupercarOrder,
    triggerMasterMechanic: triggerMasterMechanic,
    triggerDoubleDayRevenue: triggerDoubleDayRevenue,
    openDayReportModal: openDayReportModal,
    openEndingReportModal: openEndingReportModal,
    openCollectionModal: openCollectionModal,
    advanceNextDay: advanceNextDay,
    restartFromScratch: restartNewRun,
    isModalSkipReady: isModalSkipReady,
    showToast: showToast,
    triggerBounce: triggerBounce,
    persist: persist
  };
})();
