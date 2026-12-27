(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _save = null;
  var _state = null;

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function getTierInfo(tierNum) {
    var tiers = AIGCUtils.IndustryData.SHOP_TIERS;
    var idx = clamp((tierNum || 1) - 1, 0, tiers.length - 1);
    return tiers[idx];
  }

  function getDayInfo(dayNum) {
    var days = AIGCUtils.IndustryData.DAYS;
    var idx = clamp((dayNum || 1) - 1, 0, days.length - 1);
    return days[idx];
  }

  function getUpgradeCost(itemId) {
    var items = AIGCUtils.IndustryData.UPGRADE_ITEMS;
    var item = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === itemId) { item = items[i]; break; }
    }
    if (!item || !_state) return 999999;
    var lv = itemId === 'oven' ? _state.ovenLv :
      (itemId === 'gravy' ? _state.gravyLv :
        (itemId === 'master' ? _state.masterLv : _state.coldLv));
    if (lv >= item.maxLv) return -1;
    return Math.round(item.baseCost * Math.pow(item.costMul, lv - 1));
  }

  function canAffordAnyUpgrade() {
    if (!_state) return false;
    var tiers = AIGCUtils.IndustryData.SHOP_TIERS;
    if (_state.shopTier < tiers.length) {
      var nextTier = tiers[_state.shopTier];
      if (_state.cash >= nextTier.upgradeCost) return true;
    }
    var ids = ['oven', 'gravy', 'master', 'cold'];
    for (var i = 0; i < ids.length; i++) {
      var c = getUpgradeCost(ids[i]);
      if (c > 0 && _state.cash >= c) return true;
    }
    return false;
  }

  function unlockCodex(codexId) {
    if (!codexId || !_save || !_save.meta) return false;
    var list = _save.meta.unlockedCodex;
    for (var i = 0; i < list.length; i++) {
      if (list[i] === codexId) return false;
    }
    list.push(codexId);
    if (_state) {
      _state.unlockedCodex = list.slice();
      var items = AIGCUtils.IndustryData.CODEX_ITEMS;
      for (var j = 0; j < items.length; j++) {
        if (items[j].id === codexId) {
          pushToast('解锁新图鉴：「' + items[j].name + '」');
          break;
        }
      }
    }
    syncSave();
    return true;
  }

  function unlockEnding(endingId) {
    if (!endingId || !_save || !_save.meta) return false;
    var list = _save.meta.unlockedEndings;
    for (var i = 0; i < list.length; i++) {
      if (list[i] === endingId) return false;
    }
    list.push(endingId);
    if (_state) _state.unlockedEndings = list.slice();
    return true;
  }

  function pushToast(text) {
    if (!_state) return;
    _state.toastText = text;
    _state.toastTimer = 2.6;
  }

  function spawnFloatText(x, y, text, color, scale) {
    _state.floats.push({
      x: x,
      y: y,
      vy: -54,
      text: text,
      color: color || '#FFD85E',
      scale: scale || 1.0,
      life: 1.25,
      maxLife: 1.25
    });
  }

  function spawnParticles(x, y, color, count, speed) {
    var n = count || 16;
    var spd = speed || 140;
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var mag = spd * (0.35 + Math.random() * 0.85);
      _state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * mag,
        vy: Math.sin(ang) * mag - 45,
        r: 2.5 + Math.random() * 4,
        color: color,
        life: 0.55 + Math.random() * 0.4,
        maxLife: 0.95
      });
    }
  }

  function spawnFlyingCoins(fromX, fromY, count) {
    var L = AIGCUtils.ViewLayout.get();
    var targetX = L.hud && L.hud.cashBox ? L.hud.cashBox.x + 26 : 44;
    var targetY = L.hud && L.hud.cashBox ? L.hud.cashBox.y + 20 : 126;
    var n = Math.min(14, Math.max(5, count || 8));
    for (var i = 0; i < n; i++) {
      _state.flyingCoins.push({
        sx: fromX + (Math.random() - 0.5) * 48,
        sy: fromY + (Math.random() - 0.5) * 22,
        cx: fromX + (Math.random() - 0.5) * 140,
        cy: Math.min(fromY, targetY) - 40 - Math.random() * 60,
        tx: targetX,
        ty: targetY,
        t: -i * 0.045,
        dur: 0.55 + Math.random() * 0.14
      });
    }
  }

  function triggerBounce(btnKey) {
    if (!_state) return;
    _state.btnBounce[btnKey] = 1.0;
  }

  function applyStatEffects(effects) {
    if (!effects || !_state) return;
    if (effects.cash) {
      _state.cash = Math.max(0, Math.round(_state.cash + effects.cash));
      if (effects.cash > 0) {
        _state.totalRevenue = Math.round(_state.totalRevenue + effects.cash);
        _state.dayRevenue = Math.round(_state.dayRevenue + effects.cash);
      }
    }
    if (effects.cashPercent) {
      var delta = Math.round(_state.cash * effects.cashPercent);
      _state.cash = Math.max(0, _state.cash + delta);
    }
    if (effects.freshness) {
      _state.freshness = clamp(Math.round(_state.freshness + effects.freshness), 0, 100);
    }
    if (effects.reputation) {
      _state.reputation = clamp(Math.round(_state.reputation + effects.reputation), 0, 100);
    }
    if (effects.energy) {
      _state.energy = clamp(Math.round(_state.energy + effects.energy), 0, 100);
    }
    if (effects.conscience) {
      _state.conscience = clamp(Math.round(_state.conscience + effects.conscience), 0, 100);
    }
    checkEnergyCollapse();
  }

  function checkEnergyCollapse() {
    if (!_state || _state.energy > 0) return;
    var bill = Math.min(_state.cash, 180);
    _state.cash = Math.max(0, _state.cash - bill);
    _state.energy = 58;
    _state.reputation = clamp(_state.reputation - 3, 0, 100);
    pushToast('过劳晕倒进急诊！扣诊费 ¥' + bill + '，已调理恢复精力');
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('heavy');
  }

  function pickOrder(forceVip) {
    var ID = AIGCUtils.IndustryData;
    var meat;
    var customer;
    var targetWeight;
    var customSpeech = '';

    if (forceVip) {
      meat = ID.VIP_GOOSE_MEAT;
      customer = ID.VIP_CUSTOMER;
      targetWeight = 4.0;
    } else if (_state.dayIndex === 2 && _state.ordersDone === 0) {
      // Iconic Arc 1 Chen Bo challenge: 1.80 liang half-fat-lean Meitou Char Siu!
      meat = ID.MEATS[0];
      customer = {
        charId: 'chen_bo',
        name: '老厨神陈伯',
        tag: '挑剔泰斗',
        shirt: '#235E4E',
        skin: '#ECC19C',
        hair: '#DCDCDC',
        glasses: true,
        lines: ['试下你刀法！斩']
      };
      targetWeight = 1.8;
      customSpeech = '试下你刀法！精准斩 1.80两 半肥瘦梅头叉烧！';
    } else {
      var available = [];
      for (var i = 0; i < ID.MEATS.length; i++) {
        if (ID.MEATS[i].unlockTier <= _state.shopTier) {
          available.push(ID.MEATS[i]);
        }
      }
      if (!available.length) available.push(ID.MEATS[0]);
      if (_state.servedTotal === 0 && _state.ordersDone === 0) {
        meat = ID.MEATS[0];
        customer = ID.CUSTOMERS[0];
        targetWeight = 2.0;
      } else {
        meat = available[Math.floor(Math.random() * available.length)];
        customer = ID.CUSTOMERS[Math.floor(Math.random() * ID.CUSTOMERS.length)];
        var span = meat.maxTarget - meat.minTarget;
        var steps = Math.round(span / 0.25);
        targetWeight = round2(meat.minTarget + Math.floor(Math.random() * (steps + 1)) * 0.25);
      }
    }

    var speech = customSpeech;
    if (!speech) {
      var linePrefix = customer.lines[Math.floor(Math.random() * customer.lines.length)];
      speech = linePrefix + ' ' + targetWeight.toFixed(2) + '两 ' + meat.name + '！';
    }

    _state.order = {
      meat: meat,
      customer: customer,
      targetWeight: targetWeight,
      targetRatio: clamp(targetWeight / meat.totalWeight, 0.16, 0.84),
      speech: speech,
      isVip: !!forceVip,
      phase: 'aim',
      cutRatio: 0.5,
      actualWeight: 0,
      errorWeight: 0,
      grade: '',
      gradeColor: '#FFD85E',
      earnedAmount: 0,
      splitSep: 0,
      bladeAnim: 0,
      gravyAnim: 0,
      poured: false
    };
    _state.customerEnterAnim = 1.0;
    _state.isAiming = false;
    _state.aimRatio = 0.5;
  }

  function hydrateFromSave(saved) {
    var r = saved.run;
    var m = saved.meta;
    var dayInfo = getDayInfo(r.dayIndex);
    _state = {
      // playing | upgrade | story_event | boss_exam | vip_event | day_end | ending_report | codex | paused | days | reward_preview
      screen: 'playing',
      prevScreen: 'playing',
      upgradeTab: 'shop', // shop | supply
      codexTab: 'codex',  // codex | endings
      time: 0,
      sessionSec: 0,
      hitStopTimer: 0,
      shakeTimer: 0,
      shakeMag: 0,

      // Core 4 Dimensions + Moral Compass
      cash: r.cash,
      totalRevenue: r.totalRevenue,
      bestDayRevenue: r.bestDayRevenue,
      freshness: r.freshness,
      reputation: r.reputation,
      energy: r.energy,
      conscience: r.conscience,

      dayIndex: r.dayIndex,
      maxDayUnlocked: r.maxDayUnlocked,
      shopTier: r.shopTier,
      ovenLv: r.ovenLv,
      gravyLv: r.gravyLv,
      masterLv: r.masterLv,
      coldLv: r.coldLv,
      perfectTotal: r.perfectTotal,
      servedTotal: r.servedTotal,
      examsPassed: r.examsPassed,
      endedEarly: r.endedEarly,

      storyFlags: JSON.parse(JSON.stringify(r.storyFlags || {})),
      triggeredEvents: (r.triggeredEvents || []).slice(),
      arcHistory: (r.arcHistory || []).slice(),

      runsCompleted: m.runsCompleted,
      unlockedEndings: (m.unlockedEndings || []).slice(),
      unlockedCodex: (m.unlockedCodex || []).slice(),
      bestRevenue: m.bestRevenue,
      muted: m.muted,

      dayOrdersTarget: dayInfo.orders,
      dayTargetRev: dayInfo.targetRev,
      dayTitle: dayInfo.title,
      ordersDone: 0,
      dayRevenue: 0,
      dayPerfectCount: 0,
      dayDoubled: false,
      dayClearedStock: false,
      dayEventTriggered: false,
      dayExamDone: false,

      activeEvent: null,
      activeExam: null,
      endingResult: null,

      combo: 0,
      maxCombo: 0,
      goldenKnifeTimer: 0,
      masterChefTimer: 0,
      masterChefCooldown: 0,

      vipAvailable: false,
      vipTriggeredThisDay: false,
      modalOpenSec: 0,

      order: null,
      isAiming: false,
      aimRatio: 0.5,
      swipeTrail: [],
      customerEnterAnim: 0,
      upgradeBannerTimer: 0,
      upgradeBannerText: '',
      upgradeBannerSub: '',
      toastText: '',
      toastTimer: 0,

      particles: [],
      floats: [],
      flyingCoins: [],
      btnBounce: {},
      rewardPreview: null
    };
  }

  function init() {
    _save = AIGCUtils.Storage.load();
    if (AIGCUtils.Audio) {
      AIGCUtils.Audio.setMuted(_save.meta.muted);
    }
    if (AIGCUtils.Platform) {
      AIGCUtils.Platform.init();
    }
    if (AIGCUtils.ArtLoader) {
      AIGCUtils.ArtLoader.init();
    }

    hydrateFromSave(_save);

    // Desktop shortcut return daily bonus (only if launched from shortcut and not yet claimed today)
    if (AIGCUtils.Platform && AIGCUtils.Platform.isFromShortcut && AIGCUtils.Platform.isFromShortcut()) {
      var todayStr = new Date().toISOString().slice(0, 10);
      if (_save.meta.lastShortcutGiftDay !== todayStr) {
        _save.meta.lastShortcutGiftDay = todayStr;
        _state.cash += 168;
        _state.totalRevenue += 168;
        syncSave();
        pushToast('桌面回访每日礼包 +¥168 营业额！');
      }
    }

    pickOrder(false);
  }

  function syncSave() {
    if (!_save || !_state) return;
    var r = _save.run;
    var m = _save.meta;
    r.cash = Math.round(_state.cash);
    r.totalRevenue = Math.round(_state.totalRevenue);
    r.bestDayRevenue = Math.round(_state.bestDayRevenue);
    r.freshness = Math.round(_state.freshness);
    r.reputation = Math.round(_state.reputation);
    r.energy = Math.round(_state.energy);
    r.conscience = Math.round(_state.conscience);
    r.dayIndex = _state.dayIndex;
    r.maxDayUnlocked = _state.maxDayUnlocked;
    r.shopTier = _state.shopTier;
    r.ovenLv = _state.ovenLv;
    r.gravyLv = _state.gravyLv;
    r.masterLv = _state.masterLv;
    r.coldLv = _state.coldLv;
    r.perfectTotal = _state.perfectTotal;
    r.servedTotal = _state.servedTotal;
    r.examsPassed = _state.examsPassed;
    r.endedEarly = !!_state.endedEarly;
    r.storyFlags = JSON.parse(JSON.stringify(_state.storyFlags || {}));
    r.triggeredEvents = (_state.triggeredEvents || []).slice();
    r.arcHistory = (_state.arcHistory || []).slice();

    m.muted = !!_state.muted;
    if (r.totalRevenue > m.bestRevenue) m.bestRevenue = r.totalRevenue;
    if (r.perfectTotal > m.totalPerfectCuts) m.totalPerfectCuts = r.perfectTotal;
    m.runsCompleted = _state.runsCompleted;
    m.unlockedEndings = (_state.unlockedEndings || []).slice();
    m.unlockedCodex = (_state.unlockedCodex || []).slice();
    AIGCUtils.Storage.save(_save);
  }

  function performSlice(cutRatio) {
    var o = _state.order;
    if (!o || o.phase !== 'aim') return;

    var ratio = clamp(cutRatio, 0.08, 0.92);
    // Golden Precise Knife buff locks onto exact target weight
    if (_state.goldenKnifeTimer > 0) {
      ratio = clamp(o.targetRatio + (Math.random() - 0.5) * 0.005, 0.12, 0.88);
    }

    var actual = round2(ratio * o.meat.totalWeight);
    var err = round2(Math.abs(actual - o.targetWeight));

    // Master knife widens precision tolerance slightly
    var masterBonus = (_state.masterLv - 1) * 0.015;
    var godThresh = 0.08 + masterBonus;
    var greatThresh = 0.25 + masterBonus * 1.5;
    var okThresh = 0.62;

    var tierInfo = getTierInfo(_state.shopTier);
    var ovenMul = 1 + (_state.ovenLv - 1) * 0.22;
    var gravyMul = 1 + (_state.gravyLv - 1) * 0.20;
    var recipeMul = _state.storyFlags.chen_secret_recipe ? 1.30 : 1.0;
    var repMul = _state.reputation < 20 ? 0.72 : (0.82 + (_state.reputation / 100) * 0.45);
    var freshMul = _state.freshness >= 70 ? 1.12 : (_state.freshness < 25 ? 0.80 : 1.0);

    var grade = '';
    var gradeColor = '#FFD85E';
    var cutMul = 1.0;
    var isPerfect = false;

    if (err <= godThresh) {
      isPerfect = true;
      _state.combo += 1;
      if (_state.combo > _state.maxCombo) _state.maxCombo = _state.combo;
      _state.dayPerfectCount += 1;
      _state.perfectTotal += 1;
      _state.reputation = clamp(_state.reputation + 2, 0, 100);
      cutMul = 2.0;
      grade = err <= 0.05 ? '一刀封神! 双倍赏' : '神级刀法! 双倍赏';
      gradeColor = '#FFD85E';
      _state.hitStopTimer = 0.042; // 40ms micro hit-stop
      _state.shakeTimer = 0.22;
      _state.shakeMag = 7;
      if (err <= 0.05) unlockCodex('codex_god_cut');
      if (_state.combo >= 5) unlockCodex('codex_combo_5');
      if (AIGCUtils.Audio) AIGCUtils.Audio.play('perfect');
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('medium');
    } else if (err <= greatThresh) {
      _state.combo += 1;
      if (_state.combo > _state.maxCombo) _state.maxCombo = _state.combo;
      _state.reputation = clamp(_state.reputation + 1, 0, 100);
      cutMul = 1.35;
      grade = '好刀法! 准头稳';
      gradeColor = '#5CE6A8';
      _state.shakeTimer = 0.12;
      _state.shakeMag = 3.5;
      if (_state.combo >= 5) unlockCodex('codex_combo_5');
      if (AIGCUtils.Audio) AIGCUtils.Audio.play('chop');
      if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');
    } else if (err <= okThresh) {
      _state.combo = 0;
      cutMul = 1.0;
      grade = actual > o.targetWeight ? '略重 ' + err.toFixed(2) + '两' : '略轻 ' + err.toFixed(2) + '两';
      gradeColor = '#FFE4A8';
      if (AIGCUtils.Audio) AIGCUtils.Audio.play('chop');
    } else {
      _state.combo = 0;
      _state.reputation = clamp(_state.reputation - 2, 0, 100);
      cutMul = 0.65;
      grade = actual > o.targetWeight ? '切多了 ' + err.toFixed(2) + '两' : '切少了 ' + err.toFixed(2) + '两';
      gradeColor = '#FF8A65';
      if (AIGCUtils.Audio) AIGCUtils.Audio.play('chop');
    }

    // Energy & Freshness consumption (Master Chef saves energy!)
    if (_state.masterChefTimer <= 0) {
      var eCost = Math.max(2, 5 - Math.floor((_state.masterLv - 1) * 0.7));
      _state.energy = clamp(_state.energy - eCost, 0, 100);
    }
    var fCost = _state.coldLv >= 3 ? 2 : 3;
    _state.freshness = clamp(_state.freshness - fCost, 0, 100);

    var comboMul = 1 + Math.min(1.8, Math.max(0, _state.combo - 1) * 0.22);
    var goldenMul = _state.goldenKnifeTimer > 0 ? 1.25 : 1.0;
    var earned = Math.max(
      24,
      Math.round(o.meat.basePrice * tierInfo.priceMul * ovenMul * gravyMul * recipeMul * repMul * freshMul * cutMul * comboMul * goldenMul)
    );

    o.cutRatio = ratio;
    o.actualWeight = actual;
    o.errorWeight = err;
    o.grade = grade;
    o.gradeColor = gradeColor;
    o.earnedAmount = earned;
    o.phase = 'sliced';
    o.splitSep = 0;
    o.bladeAnim = 1.0;
    _state.isAiming = false;

    var L = AIGCUtils.ViewLayout.get();
    var cutX = L.meat.x + L.meat.w * ratio;
    var cutY = L.meat.y + L.meat.h * 0.5;
    spawnParticles(cutX, cutY, o.meat.juiceColor, isPerfect ? 26 : 12, isPerfect ? 185 : 115);
    if (isPerfect) {
      spawnParticles(cutX, cutY, '#FFD85E', 18, 210);
      spawnFloatText(cutX, L.meat.y - 36, grade, '#FFD85E', 1.18);
      if (_state.combo >= 2 && AIGCUtils.Audio) {
        AIGCUtils.Audio.play('combo');
      }
    } else {
      spawnFloatText(cutX, L.meat.y - 32, grade, gradeColor, 1.0);
    }

    checkEnergyCollapse();
  }

  function pourGravyAndServe() {
    var o = _state.order;
    if (!o || o.phase !== 'sliced') return;

    o.phase = 'pouring';
    o.gravyAnim = 1.0;
    o.poured = true;
    triggerBounce('pour');

    var earned = o.earnedAmount;
    _state.cash += earned;
    _state.totalRevenue += earned;
    _state.dayRevenue += earned;
    if (_state.dayRevenue > _state.bestDayRevenue) {
      _state.bestDayRevenue = _state.dayRevenue;
    }
    _state.ordersDone += 1;
    _state.servedTotal += 1;
    syncSave();

    var L = AIGCUtils.ViewLayout.get();
    var midX = L.meat.x + L.meat.w * 0.5;
    var midY = L.meat.y + L.meat.h * 0.5;
    spawnParticles(midX, midY, '#F5A623', 18, 130);
    spawnFlyingCoins(midX, midY, o.isVip ? 14 : 8);
    spawnFloatText(midX, L.meat.y - 24, '+¥' + earned + ' 营业额', '#FFD85E', o.isVip ? 1.35 : 1.15);

    if (AIGCUtils.Audio) {
      AIGCUtils.Audio.play('gravy');
      AIGCUtils.Audio.play('coin');
    }
    if (AIGCUtils.Platform) {
      AIGCUtils.Platform.vibrate('light');
    }

    // Unlock VIP big order badge after 30s and >= 2 orders (strictly non-blocking!)
    if (_state.sessionSec >= 30 && !_state.vipTriggeredThisDay && !o.isVip && _state.ordersDone >= 2 && _state.ordersDone < _state.dayOrdersTarget) {
      _state.vipAvailable = true;
    }
  }

  function pickDailyEventOrStory() {
    // 1) Priority: Boomerang story arc scheduled for this exact day
    var storyNode = AIGCUtils.StoryData.getStoryForDay(_state.dayIndex, _state.storyFlags);
    if (storyNode) {
      return storyNode;
    }
    // 2) Pick an unseen industry event from the 34-event pool
    var pool = AIGCUtils.IndustryData.INDUSTRY_EVENTS;
    var candidates = [];
    for (var i = 0; i < pool.length; i++) {
      var ev = pool[i];
      if (_state.dayIndex >= ev.minDay && _state.dayIndex <= ev.maxDay) {
        var seen = false;
        for (var j = 0; j < _state.triggeredEvents.length; j++) {
          if (_state.triggeredEvents[j] === ev.id) { seen = true; break; }
        }
        if (!seen) candidates.push(ev);
      }
    }
    if (!candidates.length) {
      // Fallback if all seen
      candidates = pool;
    }
    var picked = candidates[Math.floor(Math.random() * candidates.length)];
    return {
      id: picked.id,
      arcId: null,
      arcName: '广式烧腊 · 市井行规',
      act: 0,
      day: _state.dayIndex,
      charId: picked.charId,
      emotion: picked.emotion,
      title: picked.title,
      desc: picked.desc,
      choices: picked.choices,
      isStoryArc: false
    };
  }

  function openStoryOrEventModal() {
    var ev = pickDailyEventOrStory();
    if (!ev) return false;
    _state.dayEventTriggered = true;
    _state.activeEvent = ev;
    _state.screen = 'story_event';
    _state.modalOpenSec = 0;
    if (!ev.isStoryArc && ev.id) {
      _state.triggeredEvents.push(ev.id);
    }
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('combo');
    syncSave();
    return true;
  }

  function resolveStoryChoice(choiceIdx) {
    var ev = _state.activeEvent;
    if (!ev || !ev.choices || !ev.choices[choiceIdx]) return;
    var ch = ev.choices[choiceIdx];
    applyStatEffects(ch.effects);

    if (ch.setFlags) {
      for (var fk in ch.setFlags) {
        if (Object.prototype.hasOwnProperty.call(ch.setFlags, fk)) {
          _state.storyFlags[fk] = !!ch.setFlags[fk];
        }
      }
    }
    if (ch.codex) {
      unlockCodex(ch.codex);
    }
    if (ch.arcSummary) {
      _state.arcHistory.push(ch.arcSummary);
    }

    _state.activeEvent = null;
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    pushToast(ch.resultText || '抉择已落定，江湖因果悄然流转');
    syncSave();

    // Resume or proceed to exam/day end
    if (_state.ordersDone >= _state.dayOrdersTarget) {
      proceedToDayClose();
    } else {
      _state.screen = 'playing';
      pickOrder(false);
    }
  }

  function openBossExam(examId) {
    var exam = AIGCUtils.StoryData.getExamById(examId);
    if (!exam) return false;
    _state.activeExam = exam;
    _state.screen = 'boss_exam';
    _state.modalOpenSec = 0;
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('upgrade');
    return true;
  }

  function resolveBossExamChoice(choiceIdx) {
    var exam = _state.activeExam;
    if (!exam || !exam.choices || !exam.choices[choiceIdx]) return;
    var ch = exam.choices[choiceIdx];
    if (ch.requireCheck && !exam.checkPass(_state)) {
      pushToast('尚未满足达标条件，可先扩店备货或选兜底方案');
      return;
    }

    applyStatEffects(ch.effects);
    if (ch.setFlags) {
      for (var fk in ch.setFlags) {
        if (Object.prototype.hasOwnProperty.call(ch.setFlags, fk)) {
          _state.storyFlags[fk] = !!ch.setFlags[fk];
        }
      }
    }
    if (ch.pass) {
      _state.examsPassed += 1;
    }
    _state.dayExamDone = true;
    _state.activeExam = null;
    pushToast(ch.resultText || '生死考结算完成！');
    syncSave();

    if (ch.isFinal || _state.dayIndex >= AIGCUtils.IndustryData.TOTAL_DAYS) {
      openEndingReport(false);
    } else {
      openDayEnd();
    }
  }

  function proceedToDayClose() {
    var dayInfo = getDayInfo(_state.dayIndex);
    if (dayInfo.examId && !_state.dayExamDone) {
      openBossExam(dayInfo.examId);
      return;
    }
    if (_state.dayIndex >= AIGCUtils.IndustryData.TOTAL_DAYS) {
      openEndingReport(false);
      return;
    }
    openDayEnd();
  }

  function finishCurrentOrder() {
    // Trigger 1 story/industry event per day right after 2nd order (or last order on Day 1+)
    var triggerAt = Math.min(2, _state.dayOrdersTarget);
    if (!_state.dayEventTriggered && _state.ordersDone >= triggerAt) {
      openStoryOrEventModal();
      return;
    }
    if (_state.ordersDone >= _state.dayOrdersTarget) {
      proceedToDayClose();
    } else {
      pickOrder(false);
    }
  }

  function openDayEnd() {
    var dayInfo = getDayInfo(_state.dayIndex);
    var bonus = dayInfo.bonus;
    _state.cash += bonus;
    _state.totalRevenue += bonus;
    _state.dayRevenue += bonus;
    if (_state.dayRevenue > _state.bestDayRevenue) {
      _state.bestDayRevenue = _state.dayRevenue;
    }
    if (_state.dayIndex < AIGCUtils.IndustryData.TOTAL_DAYS && _state.maxDayUnlocked <= _state.dayIndex) {
      _state.maxDayUnlocked = _state.dayIndex + 1;
    }
    _state.dayDoubled = false;
    _state.dayClearedStock = false;
    _state.screen = 'day_end';
    _state.modalOpenSec = 0;
    syncSave();
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('upgrade');
    if (AIGCUtils.Platform) AIGCUtils.Platform.stopHighlightRecord();
  }

  function doEveningClearance() {
    if (_state.dayClearedStock) return;
    if (_state.freshness < 20) {
      pushToast('今日余货已清完，无需折价清货');
      return;
    }
    _state.dayClearedStock = true;
    var gain = Math.round(55 + _state.freshness * 1.4);
    _state.cash += gain;
    _state.totalRevenue += gain;
    _state.dayRevenue += gain;
    _state.freshness = clamp(_state.freshness - 14, 15, 100);
    _state.reputation = clamp(_state.reputation + 2, 0, 100);
    _state.conscience = clamp(_state.conscience + 2, 0, 100);
    syncSave();
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('coin');
    pushToast('收档折价清货入账 +¥' + gain + '，杜绝隔夜柴肉口碑+2！');
  }

  function openEndingReport(earlyStop) {
    _state.endedEarly = !!earlyStop;
    var res = AIGCUtils.EndingsData.evaluateEnding(_state, _save.meta);
    _state.endingResult = res;
    _state.runsCompleted += 1;
    unlockEnding(res.ending.id);
    _state.screen = 'ending_report';
    _state.modalOpenSec = 0;
    syncSave();
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('upgrade');
    if (AIGCUtils.Platform) AIGCUtils.Platform.stopHighlightRecord();
  }

  function startNewRunKeepMeta() {
    var fresh = AIGCUtils.Storage.resetRunKeepMeta();
    _save = fresh;
    hydrateFromSave(fresh);
    // Second-run veteran perk: +¥120 start-up bonus & +5 rep
    if (_state.runsCompleted >= 1) {
      _state.cash += 120;
      _state.totalRevenue += 120;
      _state.reputation = clamp(_state.reputation + 5, 0, 100);
      pushToast('第' + (_state.runsCompleted + 1) + '周目传承启程：获老字号启动金 +¥120！');
    } else {
      pushToast('新档口正式开张，一刀封神！');
    }
    syncSave();
    pickOrder(false);
  }

  function startDay(dayNum) {
    var target = clamp(dayNum || 1, 1, AIGCUtils.IndustryData.TOTAL_DAYS);
    var dayInfo = getDayInfo(target);
    _state.dayIndex = target;
    _state.dayOrdersTarget = dayInfo.orders;
    _state.dayTargetRev = dayInfo.targetRev;
    _state.dayTitle = dayInfo.title;
    _state.ordersDone = 0;
    _state.dayRevenue = 0;
    _state.dayPerfectCount = 0;
    _state.dayDoubled = false;
    _state.dayClearedStock = false;
    _state.dayEventTriggered = false;
    _state.dayExamDone = false;
    _state.vipAvailable = false;
    _state.vipTriggeredThisDay = false;
    _state.activeEvent = null;
    _state.activeExam = null;
    _state.screen = 'playing';
    syncSave();
    pickOrder(false);
    if (AIGCUtils.Platform) AIGCUtils.Platform.startHighlightRecord();
  }

  function nextDay() {
    // Overnight recovery & authentic freshness decay
    var decay = _state.dayClearedStock ? 2 : Math.max(3, 11 - (_state.coldLv - 1) * 2);
    _state.freshness = clamp(_state.freshness - decay + 18, 25, 100); // Morning new roast batch +18
    _state.energy = clamp(_state.energy + 34, 0, 100); // Overnight rest
    if (_state.dayIndex >= AIGCUtils.IndustryData.TOTAL_DAYS) {
      openEndingReport(false);
      return;
    }
    startDay(_state.dayIndex + 1);
  }

  function openUpgradeDrawer(defaultTab) {
    triggerBounce('upgrade');
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    _state.upgradeTab = defaultTab || 'shop';
    _state.screen = 'upgrade';
    _state.modalOpenSec = 0;
  }

  function setUpgradeTab(tabName) {
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    _state.upgradeTab = tabName === 'supply' ? 'supply' : 'shop';
  }

  function openCodexModal(defaultTab) {
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    _state.codexTab = defaultTab || 'codex';
    _state.screen = 'codex';
    _state.modalOpenSec = 0;
  }

  function setCodexTab(tabName) {
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    _state.codexTab = tabName === 'endings' ? 'endings' : 'codex';
  }

  function closeModal() {
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    _state.screen = 'playing';
  }

  function buyShopTierUpgrade() {
    var tiers = AIGCUtils.IndustryData.SHOP_TIERS;
    if (_state.shopTier >= tiers.length) {
      pushToast('已达巅峰五阶翡翠粤菜大酒楼！');
      return;
    }
    var nextTier = tiers[_state.shopTier];
    if (_state.cash < nextTier.upgradeCost) {
      pushToast('流动资金还差 ¥' + (nextTier.upgradeCost - Math.round(_state.cash)));
      return;
    }
    _state.cash -= nextTier.upgradeCost;
    _state.shopTier = nextTier.tier;
    _state.reputation = clamp(_state.reputation + 6, 0, 100);
    if (_state.shopTier >= 5) unlockCodex('codex_tier5_palace');
    _state.screen = 'playing';
    _state.upgradeBannerTimer = 3.2;
    _state.upgradeBannerText = '升阶成功 · ' + nextTier.name;
    _state.upgradeBannerSub = '全部烧腊售价 ×' + nextTier.priceMul.toFixed(2) + ' · 口碑 +6！';
    syncSave();

    var L = AIGCUtils.ViewLayout.get();
    spawnParticles(L.w * 0.5, L.h * 0.35, '#FFD85E', 38, 240);
    spawnParticles(L.w * 0.5, L.h * 0.35, '#FF6F3C', 24, 190);
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('upgrade');
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('heavy');
  }

  function buyFacilityUpgrade(itemId) {
    var cost = getUpgradeCost(itemId);
    if (cost < 0) {
      pushToast('该设施已升至满级');
      return;
    }
    if (_state.cash < cost) {
      pushToast('资金不足，还差 ¥' + (cost - Math.round(_state.cash)));
      return;
    }
    _state.cash -= cost;
    if (itemId === 'oven') _state.ovenLv += 1;
    else if (itemId === 'gravy') _state.gravyLv += 1;
    else if (itemId === 'master') _state.masterLv += 1;
    else if (itemId === 'cold') _state.coldLv += 1;
    syncSave();
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('upgrade');
    if (AIGCUtils.Platform) AIGCUtils.Platform.vibrate('light');
    pushToast('设施升级成功！明档实力大涨');
  }

  function buyStockBatch(batchId) {
    var batches = AIGCUtils.IndustryData.STOCK_BATCHES;
    var batch = null;
    for (var i = 0; i < batches.length; i++) {
      if (batches[i].id === batchId) { batch = batches[i]; break; }
    }
    if (!batch) return;
    if (batch.requiresFlag && !_state.storyFlags[batch.requiresFlag]) {
      pushToast('需在第13天完成清远黑棕鹅基地暗线后解锁直供');
      return;
    }
    if (_state.cash < batch.cost) {
      pushToast('流动资金不足，还差 ¥' + (batch.cost - Math.round(_state.cash)));
      return;
    }
    _state.cash -= batch.cost;
    _state.freshness = clamp(_state.freshness + batch.freshGain, 0, 100);
    _state.reputation = clamp(_state.reputation + batch.repDelta, 0, 100);
    syncSave();
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('coin');
    pushToast('进货「' + batch.name + '」完成！鲜度 +' + batch.freshGain);
  }

  function drinkHerbalTea() {
    var cost = 60;
    if (_state.energy >= 98) {
      pushToast('老板精神抖擞，暂无需喝凉茶');
      return;
    }
    if (_state.cash < cost) {
      pushToast('资金不足 ¥60');
      return;
    }
    _state.cash -= cost;
    _state.energy = clamp(_state.energy + 30, 0, 100);
    syncSave();
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    pushToast('喝下广式老火凉茶，精力 +30！');
  }

  function openVipModal() {
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    _state.screen = 'vip_event';
    _state.modalOpenSec = 0;
  }

  function declineVipOrder() {
    if (_state.modalOpenSec < 0.8) return; // 0.8s anti-misclick delay
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    _state.vipAvailable = false;
    _state.vipTriggeredThisDay = true;
    _state.screen = 'playing';
    pushToast('已先服务普通街坊');
  }

  // ── 4 Core Rewarded Placements (all via KwaiAd.showRewarded, cancel = NO reward) ──
  function triggerRewardGoldenKnife() {
    triggerBounce('golden');
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    AIGCUtils.Platform.requestReward(
      'golden_knife',
      '开启黄金斤两标尺线',
      '开启60秒黄金标尺线，刀刀神级精准双倍赏钱',
      function () {
        _state.goldenKnifeTimer = 60;
        _state.screen = 'playing';
        pushToast('黄金斤两标尺线已开启（60秒）！');
        if (AIGCUtils.Audio) AIGCUtils.Audio.play('upgrade');
      },
      function () {
        pushToast('未完成领取，未开启黄金标尺线');
      }
    );
  }

  function triggerRewardVipGoose() {
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    AIGCUtils.Platform.requestReward(
      'vip_goose',
      '承接礼盒整只烧鹅大单',
      '立即接待周大亨整只礼盒烧鹅大单，暴赚回血',
      function () {
        _state.vipAvailable = false;
        _state.vipTriggeredThisDay = true;
        _state.screen = 'playing';
        pickOrder(true);
        pushToast('土豪礼盒整只烧鹅大单已接下！');
        if (AIGCUtils.Audio) AIGCUtils.Audio.play('upgrade');
      },
      function () {
        pushToast('已取消，未承接礼盒烧鹅大单');
      }
    );
  }

  function triggerRewardMasterChef() {
    triggerBounce('chef');
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    AIGCUtils.Platform.requestReward(
      'master_chef',
      '请金牌斩料师傅代班60秒',
      '金牌老师傅坐镇60秒，自动精准斩料浇汁且零精力消耗',
      function () {
        _state.masterChefTimer = 60;
        _state.masterChefCooldown = 0.7;
        _state.screen = 'playing';
        pushToast('金牌斩料师傅已上岗（60秒自动代班）！');
        if (AIGCUtils.Audio) AIGCUtils.Audio.play('upgrade');
      },
      function () {
        pushToast('未完成领取，师傅暂未代班');
      }
    );
  }

  function triggerRewardDoubleDay() {
    if (_state.dayDoubled) return;
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    var extra = Math.round(_state.dayRevenue);
    AIGCUtils.Platform.requestReward(
      'double_day',
      '打烊营业额双倍领取',
      '额外再领今日营业额 +¥' + extra,
      function () {
        _state.dayDoubled = true;
        _state.cash += extra;
        _state.totalRevenue += extra;
        _state.dayRevenue += extra;
        if (_state.dayRevenue > _state.bestDayRevenue) {
          _state.bestDayRevenue = _state.dayRevenue;
        }
        syncSave();
        pushToast('打烊营业额已双倍入账 +¥' + extra + '！');
        if (AIGCUtils.Audio) AIGCUtils.Audio.play('coin');
      },
      function () {
        pushToast('已取消，按原营业额结算');
      }
    );
  }

  function openRewardPreview(key, label, desc, onConfirm, onCancel) {
    _state.prevScreen = _state.screen;
    _state.rewardPreview = {
      key: key,
      label: label,
      desc: desc,
      onConfirm: onConfirm,
      onCancel: onCancel
    };
    _state.screen = 'reward_preview';
    _state.modalOpenSec = 0;
  }

  function confirmRewardPreview() {
    var rp = _state.rewardPreview;
    if (!rp) return;
    _state.rewardPreview = null;
    _state.screen = _state.prevScreen || 'playing';
    if (rp.onConfirm) rp.onConfirm();
  }

  function cancelRewardPreview() {
    var rp = _state.rewardPreview;
    if (!rp) return;
    _state.rewardPreview = null;
    _state.screen = _state.prevScreen || 'playing';
    if (rp.onCancel) rp.onCancel();
  }

  function toggleMute() {
    _state.muted = !_state.muted;
    if (AIGCUtils.Audio) {
      AIGCUtils.Audio.setMuted(_state.muted);
      if (!_state.muted) AIGCUtils.Audio.play('tap');
    }
    syncSave();
    pushToast(_state.muted ? '已静音' : '音效已开启');
  }

  function togglePause() {
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    if (_state.screen === 'paused') {
      _state.screen = 'playing';
    } else if (_state.screen === 'playing') {
      _state.screen = 'paused';
      _state.modalOpenSec = 0;
    }
  }

  function openDaySelect() {
    if (AIGCUtils.Audio) AIGCUtils.Audio.play('tap');
    _state.screen = 'days';
    _state.modalOpenSec = 0;
  }

  function handleShare() {
    var titleName = _state.endingResult ? _state.endingResult.ending.title : getTierInfo(_state.shopTier).name;
    AIGCUtils.Platform.share(Math.round(_state.totalRevenue), _state.dayIndex, titleName, function (msg) {
      pushToast(msg);
    });
  }

  function handleRecordPublish() {
    AIGCUtils.Platform.publishHighlight(function (msg) {
      pushToast(msg);
    });
  }

  function handleAddShortcut() {
    AIGCUtils.Platform.addShortcut(function (msg) {
      pushToast(msg);
    });
  }

  function onAppHide() {
    if (_state && _state.screen === 'playing') {
      _state.screen = 'paused';
      _state.modalOpenSec = 0;
    }
  }

  function onAppShow() {}

  function update(rawDt) {
    if (!_state) return;
    var dt = clamp(rawDt || 0.016, 0.001, 0.05);
    _state.time += dt;

    if (_state.toastTimer > 0) {
      _state.toastTimer = Math.max(0, _state.toastTimer - dt);
    }

    for (var k in _state.btnBounce) {
      if (Object.prototype.hasOwnProperty.call(_state.btnBounce, k) && _state.btnBounce[k] > 0) {
        _state.btnBounce[k] = Math.max(0, _state.btnBounce[k] - dt * 5.2);
      }
    }

    if (_state.screen !== 'playing') {
      _state.modalOpenSec += dt;
      return;
    }

    // 40ms micro hit-stop
    if (_state.hitStopTimer > 0) {
      _state.hitStopTimer = Math.max(0, _state.hitStopTimer - dt);
      return;
    }

    _state.sessionSec += dt;

    if (_state.shakeTimer > 0) _state.shakeTimer = Math.max(0, _state.shakeTimer - dt);
    if (_state.customerEnterAnim > 0) _state.customerEnterAnim = Math.max(0, _state.customerEnterAnim - dt * 3.4);
    if (_state.upgradeBannerTimer > 0) _state.upgradeBannerTimer = Math.max(0, _state.upgradeBannerTimer - dt);
    if (_state.goldenKnifeTimer > 0) _state.goldenKnifeTimer = Math.max(0, _state.goldenKnifeTimer - dt);

    // Master chef auto-slice & serve buff
    if (_state.masterChefTimer > 0) {
      _state.masterChefTimer = Math.max(0, _state.masterChefTimer - dt);
      _state.masterChefCooldown -= dt;
      if (_state.masterChefCooldown <= 0 && _state.order) {
        if (_state.order.phase === 'aim') {
          performSlice(_state.order.targetRatio + (Math.random() - 0.5) * 0.005);
          _state.masterChefCooldown = 0.62;
        } else if (_state.order.phase === 'sliced') {
          pourGravyAndServe();
          _state.masterChefCooldown = 0.82;
        }
      }
    }

    var o = _state.order;
    if (o) {
      if (o.phase === 'sliced') {
        o.splitSep = Math.min(1, o.splitSep + dt * 5.8);
        if (o.bladeAnim > 0) o.bladeAnim = Math.max(0, o.bladeAnim - dt * 3.8);
      } else if (o.phase === 'pouring') {
        o.gravyAnim = Math.max(0, o.gravyAnim - dt * 1.65);
        if (o.gravyAnim <= 0) {
          finishCurrentOrder();
        }
      }
    }

    for (var s = _state.swipeTrail.length - 1; s >= 0; s--) {
      _state.swipeTrail[s].life -= dt * 4.5;
      if (_state.swipeTrail[s].life <= 0) _state.swipeTrail.splice(s, 1);
    }

    for (var p = _state.particles.length - 1; p >= 0; p--) {
      var pt = _state.particles[p];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
      pt.life -= dt;
      if (pt.life <= 0) _state.particles.splice(p, 1);
    }

    for (var f = _state.floats.length - 1; f >= 0; f--) {
      var fl = _state.floats[f];
      fl.y += fl.vy * dt;
      fl.vy *= 0.94;
      fl.life -= dt;
      if (fl.life <= 0) _state.floats.splice(f, 1);
    }

    for (var c = _state.flyingCoins.length - 1; c >= 0; c--) {
      var fc = _state.flyingCoins[c];
      fc.t += dt / fc.dur;
      if (fc.t >= 1) _state.flyingCoins.splice(c, 1);
    }
  }

  AIGCUtils.Game = {
    init: init,
    update: update,
    getState: function () { return _state; },
    getTierInfo: getTierInfo,
    getDayInfo: getDayInfo,
    getUpgradeCost: getUpgradeCost,
    canAffordAnyUpgrade: canAffordAnyUpgrade,
    performSlice: performSlice,
    pourGravyAndServe: pourGravyAndServe,
    resolveStoryChoice: resolveStoryChoice,
    resolveBossExamChoice: resolveBossExamChoice,
    doEveningClearance: doEveningClearance,
    startDay: startDay,
    nextDay: nextDay,
    startNewRunKeepMeta: startNewRunKeepMeta,
    openEndingReport: openEndingReport,
    openUpgradeDrawer: openUpgradeDrawer,
    setUpgradeTab: setUpgradeTab,
    openCodexModal: openCodexModal,
    setCodexTab: setCodexTab,
    closeModal: closeModal,
    buyShopTierUpgrade: buyShopTierUpgrade,
    buyFacilityUpgrade: buyFacilityUpgrade,
    buyStockBatch: buyStockBatch,
    drinkHerbalTea: drinkHerbalTea,
    openVipModal: openVipModal,
    declineVipOrder: declineVipOrder,
    triggerRewardGoldenKnife: triggerRewardGoldenKnife,
    triggerRewardVipGoose: triggerRewardVipGoose,
    triggerRewardMasterChef: triggerRewardMasterChef,
    triggerRewardDoubleDay: triggerRewardDoubleDay,
    openRewardPreview: openRewardPreview,
    confirmRewardPreview: confirmRewardPreview,
    cancelRewardPreview: cancelRewardPreview,
    toggleMute: toggleMute,
    togglePause: togglePause,
    openDaySelect: openDaySelect,
    handleShare: handleShare,
    handleRecordPublish: handleRecordPublish,
    handleAddShortcut: handleAddShortcut,
    onAppHide: onAppHide,
    onAppShow: onAppShow
  };
})();
