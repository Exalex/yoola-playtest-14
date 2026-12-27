(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var MAX_DAYS = 25;
  var SHIFT_DURATION = 18.0; // 每夜炭火微操营业时长（秒）

  var _state = null;
  var _profile = null;
  var _sessionStartMs = 0;

  function nowMs() {
    return (AIGCUtils._now && AIGCUtils._now()) || Date.now();
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function getSkewerDef(id) {
    var list = AIGCUtils.Data.SKEWERS;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function getTierDef(level) {
    var list = AIGCUtils.Data.SHOP_TIERS;
    var idx = clamp((level || 1) - 1, 0, list.length - 1);
    return list[idx];
  }

  function computeTierForRevenue(totalRev) {
    var list = AIGCUtils.Data.SHOP_TIERS;
    var lv = 1;
    for (var i = 0; i < list.length; i++) {
      if (totalRev >= list[i].threshold) lv = list[i].level;
    }
    return lv;
  }

  function createEmptySlots(count) {
    var arr = [];
    for (var i = 0; i < count; i++) {
      arr.push({
        index: i,
        skewerId: null,
        progress: 0,
        flipped: false,
        spiced: false,
        burned: false,
        bounce: 0,
        pulse: 0
      });
    }
    return arr;
  }

  function createInitialState(fromRestart) {
    if (!_profile) {
      _profile = AIGCUtils.Platform.loadProfile();
      AIGCUtils.Audio.setMuted(_profile.muted);
    }

    var startMoney = 480;
    var shortcutGift = false;
    if (!fromRestart && AIGCUtils.Platform.checkShortcutReturnGift(_profile)) {
      startMoney += 300;
      shortcutGift = true;
    }

    var st = {
      screen: 'play',        // 'home' | 'play' | 'ending'
      phase: 'grill',        // 'grill' | 'event' | 'settle' | 'prep'
      paused: false,
      showCodex: false,
      codexTab: 'skewers',   // 'skewers' | 'recipes' | 'endings'
      day: 1,
      maxDays: MAX_DAYS,
      money: startMoney,
      totalRevenue: 0,
      dayRevenue: 0,
      dayServed: 0,
      dayBurned: 0,
      dayBeerSold: 0,
      daySpoilageLoss: 0,
      freshness: 94,
      reputation: 54,
      stamina: 90,
      conscience: 52,
      tierLevel: 1,
      passiveBonus: 0,
      spiceTipBonus: 0,
      bossCleared: 0,

      // 库存
      stock: {
        lamb: 12,
        oyster: 6,
        kidney: 5,
        chive: 9,
        eggplant: 6
      },
      selectedSkewer: 'lamb',

      // 升级等级
      upgrades: {
        beer_cooler: 0,
        helper_cook: 0,
        smokeless_grill: 0,
        spice_blend: 0
      },

      // 炭火微操状态
      shiftTimer: SHIFT_DURATION,
      charcoalHeat: 74,
      slots: createEmptySlots(3),
      combo: 0,
      maxCombo: 0,
      beerCooldown: 0,
      goldenLockTimer: 0,
      masterGrillerTimer: 0,
      helperCooldown: 0,
      spicePressing: false,
      firstHintVisible: true,

      // 剧情与事件状态机
      storyFlags: {},
      usedEventIds: [],
      activeEvent: null,
      eventResultToast: '',
      tierUpgradeBanner: null,
      hospitalNotice: null,

      // 收摊弹窗（含0.8s放弃按钮保护）
      settleOpenedAt: 0,
      settleDoubled: false,
      dayBrotherUsed: false,

      // 视觉动效状态
      particles: [],
      floats: [],
      smoke: [],
      customers: [
        { name: '老饕王哥', want: 'oyster', mood: 'eager', x: 0.22, bob: 0, bubble: '老板！先来把蒜蓉烤生蚝！' },
        { name: '加班小李', want: 'lamb', mood: 'hungry', x: 0.52, bob: 1.4, bubble: '羊肉串多撒孜然！' },
        { name: '夜宵阿珍', want: 'kidney', mood: 'happy', x: 0.80, bob: 2.7, bubble: '再来一打冰啤解暑！' }
      ],
      shakeTime: 0,
      shakeAmp: 0,
      hitStopUntil: 0,
      pressKey: '',
      pressTime: 0,
      toastText: shortcutGift ? '桌面回访礼：额外获得 +¥300 启动资金！' : '炭火已旺！点击烤架上黄金串，15秒内端出第一单！',
      toastUntil: nowMs() + 3600,

      // 结局战报
      ending: null
    };

    // 开局瞬爽布置：3根串已在旺火上滋滋作响，第2槽烤生蚝正处于黄金起串区，点一下立刻暴击进账！
    st.slots[0].skewerId = 'lamb';
    st.slots[0].progress = 0.48;
    st.slots[0].flipped = false;

    st.slots[1].skewerId = 'oyster';
    st.slots[1].progress = 0.78;
    st.slots[1].flipped = true;
    st.slots[1].spiced = true;

    st.slots[2].skewerId = 'kidney';
    st.slots[2].progress = 0.26;
    st.slots[2].flipped = false;

    return st;
  }

  function showToast(text, ms) {
    if (!_state) return;
    _state.toastText = text;
    _state.toastUntil = nowMs() + (ms || 2400);
  }

  function addFloat(text, xRatio, yRatio, color, size) {
    if (!_state) return;
    _state.floats.push({
      text: text,
      xRatio: xRatio,
      yRatio: yRatio,
      vy: -42,
      life: 1.15,
      maxLife: 1.15,
      color: color || '#FFD166',
      size: size || 20
    });
  }

  function spawnParticles(xRatio, yRatio, color, count) {
    if (!_state) return;
    for (var i = 0; i < (count || 12); i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 35 + Math.random() * 115;
      _state.particles.push({
        xRatio: xRatio,
        yRatio: yRatio,
        dx: 0,
        dy: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 2.5 + Math.random() * 4,
        color: color || '#FFD166',
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0
      });
    }
  }

  function triggerShake(amp, sec) {
    if (!_state) return;
    _state.shakeAmp = Math.max(_state.shakeAmp, amp || 4);
    _state.shakeTime = Math.max(_state.shakeTime, sec || 0.14);
  }

  function unlockRecipe(recipeId) {
    if (!_profile || !recipeId) return;
    if (_profile.unlockedRecipes.indexOf(recipeId) === -1) {
      _profile.unlockedRecipes.push(recipeId);
      AIGCUtils.Platform.saveProfile(_profile);
      showToast('解锁新烤串秘方图鉴！', 2600);
    }
  }

  function getTotalStock(st) {
    var s = st.stock;
    return (s.lamb || 0) + (s.oyster || 0) + (s.kidney || 0) + (s.chive || 0) + (s.eggplant || 0);
  }

  function ensureTierProgression() {
    if (!_state) return;
    var nextLv = computeTierForRevenue(_state.totalRevenue);
    if (nextLv > _state.tierLevel) {
      _state.tierLevel = nextLv;
      var td = getTierDef(nextLv);
      while (_state.slots.length < td.grillSlots) {
        _state.slots.push({
          index: _state.slots.length,
          skewerId: null,
          progress: 0,
          flipped: false,
          spiced: false,
          burned: false,
          bounce: 0,
          pulse: 0
        });
      }
      _state.tierUpgradeBanner = {
        level: nextLv,
        name: td.name,
        desc: td.desc,
        until: nowMs() + 3600
      };
      if (nextLv > _profile.bestTier) {
        _profile.bestTier = nextLv;
        AIGCUtils.Platform.saveProfile(_profile);
      }
      AIGCUtils.Audio.playUpgrade();
      AIGCUtils.Platform.vibrate('medium');
      spawnParticles(0.5, 0.30, '#FFD166', 24);
      showToast('店铺升阶！解锁【' + td.name + '】！', 3200);
    }
  }

  function getGoldenBounds(def) {
    var bonus = (_state.upgrades.smokeless_grill || 0) * 0.035;
    return {
      start: Math.max(0.58, def.goldenStart - bonus),
      end: Math.min(0.96, def.goldenEnd + bonus * 0.6)
    };
  }

  // ── 核心微操：放置串 / 翻面 / 黄金起串 ────────────────────────────────────
  function loadSkewerIntoSlot(slotIdx, skewerId) {
    if (!_state || _state.phase !== 'grill' || _state.paused) return false;
    var slot = _state.slots[slotIdx];
    if (!slot || slot.skewerId) return false;
    var id = skewerId || _state.selectedSkewer;
    if ((_state.stock[id] || 0) <= 0) {
      // 自动切换有库存的品类
      var list = AIGCUtils.Data.SKEWERS;
      var found = null;
      for (var i = 0; i < list.length; i++) {
        if ((_state.stock[list[i].id] || 0) > 0) {
          found = list[i].id;
          break;
        }
      }
      if (!found) {
        showToast('今晚鲜串已烤完，可直接点收摊结账！', 2000);
        return false;
      }
      id = found;
      _state.selectedSkewer = id;
    }
    _state.stock[id] -= 1;
    slot.skewerId = id;
    slot.progress = 0.04;
    slot.flipped = false;
    slot.spiced = false;
    slot.burned = false;
    slot.bounce = 1.0;
    AIGCUtils.Audio.playSizzle();
    AIGCUtils.Platform.vibrate('light');
    return true;
  }

  function tapGrillSlot(slotIdx) {
    if (!_state || _state.phase !== 'grill' || _state.paused) return;
    AIGCUtils.Audio.startBgm();
    var slot = _state.slots[slotIdx];
    if (!slot) return;

    var slotX = (slotIdx + 0.5) / _state.slots.length;
    if (!slot.skewerId) {
      loadSkewerIntoSlot(slotIdx, _state.selectedSkewer);
      return;
    }

    var def = getSkewerDef(slot.skewerId);
    var bounds = getGoldenBounds(def);

    // 1. 黄金火候起串（或黄金火候锁激活时任意熟度起串必暴击）
    var inGolden = (slot.progress >= bounds.start && slot.progress <= bounds.end) ||
      (_state.goldenLockTimer > 0 && slot.progress >= 0.42);
    if (inGolden && !slot.burned) {
      serveSkewer(slot, def, true, slotX);
      return;
    }

    // 2. 已烤焦：清理焦串
    if (slot.burned) {
      slot.skewerId = null;
      slot.progress = 0;
      slot.burned = false;
      slot.flipped = false;
      slot.spiced = false;
      showToast('已清掉焦串，注意控制炭火节奏！', 1600);
      AIGCUtils.Audio.playClick();
      return;
    }

    // 3. 半熟区翻面
    if (!slot.flipped && slot.progress >= 0.25 && slot.progress < bounds.start) {
      slot.flipped = true;
      slot.bounce = 1.0;
      _state.firstHintVisible = false;
      AIGCUtils.Audio.playFlip();
      AIGCUtils.Platform.vibrate('light');
      spawnParticles(slotX, 0.56, '#FF8C2B', 8);
      addFloat('滋滋翻面!', slotX, 0.52, '#FFB347', 16);
      return;
    }

    // 4. 提前起串（偏生或过熟但未全焦）
    if (slot.progress >= 0.52) {
      serveSkewer(slot, def, false, slotX);
    } else {
      // 还没熟透，扇一下加速
      slot.progress = Math.min(bounds.start - 0.04, slot.progress + 0.12);
      slot.bounce = 0.7;
      AIGCUtils.Audio.playSizzle();
      addFloat('加火烤香', slotX, 0.54, '#FFD166', 14);
    }
  }

  function serveSkewer(slot, def, isGolden, slotX) {
    var tier = getTierDef(_state.tierLevel);
    var heatBonus = (_state.charcoalHeat >= 58 && _state.charcoalHeat <= 90) ? 1.18 : 1.0;
    var freshFactor = 0.72 + (_state.freshness / 100) * 0.42;
    var repFactor = 0.85 + (_state.reputation / 100) * 0.40;
    var spiceBonus = slot.spiced ? (1.35 + (_state.upgrades.spice_blend || 0) * 0.18 + (_state.spiceTipBonus || 0)) : 1.0;
    var lockBonus = _state.goldenLockTimer > 0 ? 2.0 : 1.0;

    var earn = def.price * tier.priceBonus * heatBonus * freshFactor * repFactor * spiceBonus;
    if (isGolden) {
      _state.combo += 1;
      if (_state.combo > _state.maxCombo) _state.maxCombo = _state.combo;
      var comboMult = 1 + Math.min(0.85, (_state.combo - 1) * 0.12);
      earn = Math.round(earn * 1.48 * comboMult * lockBonus);
      _state.reputation = clamp(_state.reputation + 1, 0, 100);
      _state.hitStopUntil = nowMs() + 40; // 40ms 微顿帧手感
      triggerShake(4.5, 0.14);
      AIGCUtils.Audio.playPerfect(_state.combo);
      AIGCUtils.Platform.vibrate('medium');
      spawnParticles(slotX, 0.54, '#FFD166', 18);
      spawnParticles(slotX, 0.54, '#FF5A1F', 10);
      addFloat('+¥' + earn + ' 爆油暴击!', slotX, 0.46, '#FFD166', 23);
      if (_state.combo >= 2) {
        addFloat(_state.combo + ' 连击!', slotX, 0.40, '#38E8C6', 17);
      }
      unlockRecipe('first_sizzle');
      if (_state.combo >= 6) unlockRecipe('combo_master');
    } else {
      _state.combo = 0;
      earn = Math.round(earn * 0.78);
      AIGCUtils.Audio.playClick();
      spawnParticles(slotX, 0.54, '#FFB347', 7);
      addFloat('+¥' + earn + ' 出串', slotX, 0.48, '#FFF6E8', 18);
    }

    _state.money += earn;
    _state.dayRevenue += earn;
    _state.totalRevenue += earn;
    _state.dayServed += 1;
    _state.stamina = clamp(_state.stamina - 0.55, 0, 100);
    _state.firstHintVisible = false;

    if (_profile && _profile.servedBySkewer) {
      _profile.servedBySkewer[def.id] = (_profile.servedBySkewer[def.id] || 0) + 1;
    }

    // 清空烤位，并微调顾客互动气泡
    slot.skewerId = null;
    slot.progress = 0;
    slot.flipped = false;
    slot.spiced = false;
    slot.burned = false;
    slot.bounce = 0.8;

    refreshCustomerBubble(isGolden, def.shortName);
    ensureTierProgression();

    // 自动在空槽补放一根串提升节奏感（若还有存货）
    if (getTotalStock(_state) > 0) {
      loadSkewerIntoSlot(slot.index, _state.selectedSkewer);
    }
  }

  function refreshCustomerBubble(isGolden, itemName) {
    if (!_state || !_state.customers.length) return;
    var c = _state.customers[_state.dayServed % _state.customers.length];
    var praise = [
      '这' + itemName + '滋滋冒油太绝了！',
      '老板手艺神了，再来两串！',
      '满巷子就你家炭火最香！',
      '配冰啤一口入魂，回头必带朋友！'
    ];
    c.bubble = isGolden ? praise[_state.dayServed % praise.length] : ('不错，' + itemName + '火候稳！');
  }

  function applySpiceAll() {
    if (!_state || _state.phase !== 'grill' || _state.paused) return;
    AIGCUtils.Audio.startBgm();
    var count = 0;
    for (var i = 0; i < _state.slots.length; i++) {
      var s = _state.slots[i];
      if (s.skewerId && !s.burned) {
        s.spiced = true;
        s.bounce = 0.85;
        count += 1;
        spawnParticles((i + 0.5) / _state.slots.length, 0.56, '#FF5A1F', 8);
      }
    }
    if (count > 0) {
      AIGCUtils.Audio.playSpice();
      AIGCUtils.Platform.vibrate('light');
      addFloat('刷油撒孜然! 小费↑', 0.5, 0.44, '#FF8C2B', 19);
    } else {
      showToast('先放串上炉再刷油撒孜然！', 1400);
    }
  }

  function fanCharcoal() {
    if (!_state || _state.phase !== 'grill' || _state.paused) return;
    AIGCUtils.Audio.startBgm();
    _state.charcoalHeat = clamp(_state.charcoalHeat + 20, 20, 100);
    _state.stamina = clamp(_state.stamina - 0.8, 0, 100);
    AIGCUtils.Audio.playSizzle();
    AIGCUtils.Platform.vibrate('light');
    spawnParticles(0.5, 0.64, '#FF5A1F', 14);
    addFloat('炭火旺起来!', 0.5, 0.60, '#FF5A1F', 17);
  }

  function sellIceBeer() {
    if (!_state || _state.phase !== 'grill' || _state.paused) return;
    AIGCUtils.Audio.startBgm();
    if (_state.beerCooldown > 0) {
      showToast('冰啤正在起盖镇冰，稍等片刻…', 1200);
      return;
    }
    var tier = getTierDef(_state.tierLevel);
    var earn = Math.round((26 + (_state.upgrades.beer_cooler || 0) * 16) * tier.priceBonus);
    _state.money += earn;
    _state.dayRevenue += earn;
    _state.totalRevenue += earn;
    _state.dayBeerSold += 1;
    _state.beerCooldown = 3.2;
    AIGCUtils.Audio.playBeer();
    AIGCUtils.Platform.vibrate('light');
    spawnParticles(0.82, 0.50, '#38E8C6', 14);
    addFloat('+¥' + earn + ' 冰啤搭售!', 0.78, 0.44, '#38E8C6', 20);
    ensureTierProgression();
  }

  function selectSkewer(id) {
    if (!_state) return;
    _state.selectedSkewer = id;
    AIGCUtils.Audio.playClick();
    // 如果在烤串期且有空槽，顺手直接上架一根串！
    if (_state.phase === 'grill') {
      for (var i = 0; i < _state.slots.length; i++) {
        if (!_state.slots[i].skewerId) {
          loadSkewerIntoSlot(i, id);
          break;
        }
      }
    }
  }

  // ── 4个剧情融合型激励点位（全部接入 KwaiAd.showRewarded） ──────────────────
  function triggerRewardGoldenLock() {
    if (!_state || _state.phase !== 'grill') return;
    AIGCUtils.Platform.showRewarded(
      'golden_lock',
      '黄金火候锁（60秒绝不烤焦且必出爆油双倍小费）',
      function () {
        _state.goldenLockTimer = 60;
        AIGCUtils.Audio.playUpgrade();
        AIGCUtils.Platform.vibrate('medium');
        spawnParticles(0.5, 0.52, '#FFD166', 22);
        showToast('黄金火候锁已开启！60秒不烤焦且双倍小费！', 2800);
      },
      function () {
        showToast('已取消，未开启黄金火候锁', 1800);
      }
    );
  }

  function triggerRewardMasterCook() {
    if (!_state || _state.phase !== 'grill') return;
    AIGCUtils.Platform.showRewarded(
      'master_cook',
      '雇金牌烤串师傅代烤60秒（全自动黄金起串）',
      function () {
        _state.masterGrillerTimer = 60;
        AIGCUtils.Audio.playUpgrade();
        AIGCUtils.Platform.vibrate('medium');
        spawnParticles(0.5, 0.52, '#38E8C6', 22);
        showToast('金牌师傅上岗！60秒全自动极速爆油起串！', 2800);
      },
      function () {
        showToast('已取消，未雇佣金牌烤串师傅', 1800);
      }
    );
  }

  function triggerRewardBrotherClear() {
    if (!_state || _state.phase !== 'prep') return;
    if (_state.dayBrotherUsed) {
      showToast('江湖大哥今晚已经包场请过客啦！', 1800);
      return;
    }
    AIGCUtils.Platform.showRewarded(
      'brother_clear',
      '江湖大哥包场请客（高价清空存货或加赠大额包场定金）',
      function () {
        var total = 0;
        var list = AIGCUtils.Data.SKEWERS;
        for (var i = 0; i < list.length; i++) {
          var s = list[i];
          var qty = _state.stock[s.id] || 0;
          if (qty > 0) {
            total += Math.round(qty * s.price * 1.85);
            _state.stock[s.id] = 0;
          }
        }
        var gain = Math.max(420, total);
        _state.money += gain;
        _state.totalRevenue += gain;
        _state.reputation = clamp(_state.reputation + 4, 0, 100);
        _state.dayBrotherUsed = true;
        ensureTierProgression();
        AIGCUtils.Audio.playUpgrade();
        AIGCUtils.Platform.vibrate('medium');
        addFloat('+¥' + gain + ' 大哥包场!', 0.5, 0.36, '#FFD166', 24);
        showToast('江湖大哥豪气包场！立收 ¥' + gain + '！', 2800);
      },
      function () {
        showToast('已取消，江湖大哥暂未包场', 1800);
      }
    );
  }

  function triggerRewardDoubleSettle() {
    if (!_state || _state.phase !== 'settle' || _state.settleDoubled) return;
    AIGCUtils.Platform.showRewarded(
      'double_settle',
      '凌晨收摊营业额双倍入账',
      function () {
        var bonus = Math.max(120, _state.dayRevenue);
        _state.money += bonus;
        _state.totalRevenue += bonus;
        _state.dayRevenue += bonus;
        _state.settleDoubled = true;
        ensureTierProgression();
        AIGCUtils.Audio.playUpgrade();
        AIGCUtils.Platform.vibrate('medium');
        addFloat('+¥' + bonus + ' 双倍营收!', 0.5, 0.36, '#FFD166', 24);
        showToast('凌晨收摊营业额双倍入账！', 2400);
        confirmSettlement(true);
      },
      function () {
        showToast('已取消双倍领取，可按原额收摊', 1800);
      }
    );
  }

  // ── 结束当前夜烤串期 -> 进入事件/暗线/生死考 -> 收摊结算 -> 备货 ──────────
  function finishGrillShift() {
    if (!_state || _state.phase !== 'grill') return;

    // 每日工地团餐等被动分成
    if (_state.passiveBonus > 0) {
      _state.money += _state.passiveBonus;
      _state.dayRevenue += _state.passiveBonus;
      _state.totalRevenue += _state.passiveBonus;
    }

    // 决定今晚触发的事件：1. 每5夜生死考  2. 3条跨天回旋镖暗线节点  3. 32个行业事件池
    var ev = pickNightEvent(_state.day);
    if (ev) {
      _state.activeEvent = ev;
      _state.phase = 'event';
      return;
    }
    enterSettlementPhase();
  }

  function pickNightEvent(day) {
    // 1. 每5夜生死考
    var boss = AIGCUtils.Data.BOSS_TRIALS[day];
    if (boss) {
      return {
        kind: 'boss',
        id: boss.id,
        title: boss.title,
        speaker: boss.speaker,
        role: boss.role,
        mood: boss.mood,
        body: boss.body,
        choices: boss.choices
      };
    }

    // 2. 跨天回旋镖暗线节点
    var nodes = AIGCUtils.Data.STORY_NODES;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].day === day) {
        var n = nodes[i];
        return {
          kind: 'story',
          arcId: n.arcId,
          act: n.act,
          id: n.id,
          title: n.title,
          speaker: n.speaker,
          role: n.role,
          mood: n.mood,
          body: n.getBody(_state.storyFlags),
          choices: n.getChoices(_state.storyFlags)
        };
      }
    }

    // 3. 32个专属行业事件（不重复抽取）
    var pool = AIGCUtils.Data.INDUSTRY_EVENTS;
    var candidates = [];
    for (var j = 0; j < pool.length; j++) {
      if (_state.usedEventIds.indexOf(pool[j].id) === -1) {
        candidates.push(pool[j]);
      }
    }
    if (!candidates.length) candidates = pool;
    var pick = candidates[(day * 7 + _state.dayServed) % candidates.length];
    _state.usedEventIds.push(pick.id);
    return {
      kind: 'industry',
      id: pick.id,
      title: pick.title,
      speaker: pick.speaker,
      role: pick.role,
      mood: pick.mood,
      body: pick.body,
      choices: pick.choices
    };
  }

  function chooseEventOption(optIdx) {
    if (!_state || _state.phase !== 'event' || !_state.activeEvent) return;
    var choice = _state.activeEvent.choices[optIdx];
    if (!choice) return;

    var fx = choice.fx || {};
    if (fx.money) {
      _state.money = Math.max(0, _state.money + fx.money);
      if (fx.money > 0) {
        _state.dayRevenue += fx.money;
        _state.totalRevenue += fx.money;
      }
    }
    if (fx.revBonus) {
      _state.money += fx.revBonus;
      _state.dayRevenue += fx.revBonus;
      _state.totalRevenue += fx.revBonus;
    }
    if (fx.freshness) _state.freshness = clamp(_state.freshness + fx.freshness, 15, 100);
    if (fx.rep) _state.reputation = clamp(_state.reputation + fx.rep, 0, 100);
    if (fx.stamina) _state.stamina = clamp(_state.stamina + fx.stamina, 0, 100);
    if (fx.conscience) _state.conscience = clamp(_state.conscience + fx.conscience, 0, 100);
    if (fx.passiveBonus) _state.passiveBonus += fx.passiveBonus;
    if (fx.spiceTipBonus) _state.spiceTipBonus += fx.spiceTipBonus;
    if (fx.bossCleared) _state.bossCleared = Math.max(_state.bossCleared, fx.bossCleared);
    if (fx.stockBonus) {
      _state.stock.chive += Math.floor(fx.stockBonus / 2);
      _state.stock.eggplant += Math.ceil(fx.stockBonus / 2);
    }
    if (fx.unlockRecipe) unlockRecipe(fx.unlockRecipe);

    if (choice.setFlags) {
      for (var k in choice.setFlags) {
        if (Object.prototype.hasOwnProperty.call(choice.setFlags, k)) {
          _state.storyFlags[k] = choice.setFlags[k];
        }
      }
      if (_state.storyFlags.zhengBoomerangWin && _state.storyFlags.axianViralSuccess && _state.storyFlags.chuanPartner) {
        unlockRecipe('all_arcs_good');
      }
    }

    AIGCUtils.Audio.playClick();
    AIGCUtils.Platform.vibrate('light');
    ensureTierProgression();
    _state.activeEvent = null;

    // 检查精力归零 -> 进医院扣款停业休整
    if (_state.stamina <= 0) {
      var fee = Math.min(_state.money, 260);
      _state.money -= fee;
      _state.stamina = 56;
      _state.hospitalNotice = '连夜过劳精力见底！被送急诊挂水休整，扣除医药费 ¥' + fee + '，精力恢复至 56。';
      showToast(_state.hospitalNotice, 3200);
    } else {
      _state.hospitalNotice = null;
    }

    enterSettlementPhase();
  }

  function enterSettlementPhase() {
    // 隔夜鲜货损耗计算
    var spoilageCount = 0;
    var list = AIGCUtils.Data.SKEWERS;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var qty = _state.stock[s.id] || 0;
      if (qty > 4) {
        var lost = Math.floor(qty * s.spoilRate * 0.5);
        if (lost > 0) {
          _state.stock[s.id] = Math.max(0, qty - lost);
          spoilageCount += lost;
        }
      }
    }
    _state.daySpoilageLoss = spoilageCount;
    _state.freshness = clamp(_state.freshness - (spoilageCount > 0 ? 7 : 3), 25, 100);
    _state.settleOpenedAt = nowMs();
    _state.settleDoubled = false;
    _state.phase = 'settle';
    saveProgress();
  }

  function canDismissSettle() {
    if (!_state || _state.phase !== 'settle') return false;
    // 放弃按钮延迟 0.8s 激活防误触
    return (nowMs() - _state.settleOpenedAt) >= 800;
  }

  function confirmSettlement(forceImmediate) {
    if (!_state || _state.phase !== 'settle') return;
    if (!forceImmediate && !canDismissSettle()) return;
    AIGCUtils.Audio.playClick();

    // 若已完成第 25 夜，直接进入终局人生战报卡！
    if (_state.day >= _state.maxDays) {
      enterEndingScreen();
      return;
    }

    _state.phase = 'prep';
    _state.dayBrotherUsed = false;
    saveProgress();
  }

  // ── 备货、升级与开启下一夜 ────────────────────────────────────────────────
  function buySkewerPack(skewerId, qty) {
    if (!_state || _state.phase !== 'prep') return false;
    var def = getSkewerDef(skewerId);
    var amount = qty || 5;
    var cost = def.cost * amount;
    if (_state.money < cost) {
      showToast('流动资金不足，可先轻仓备货或找大哥包场！', 1800);
      return false;
    }
    _state.money -= cost;
    _state.stock[skewerId] = (_state.stock[skewerId] || 0) + amount;
    _state.freshness = clamp(_state.freshness + 4, 20, 100);
    AIGCUtils.Audio.playClick();
    AIGCUtils.Platform.vibrate('light');
    return true;
  }

  function smartRestock() {
    if (!_state || _state.phase !== 'prep') return;
    var list = AIGCUtils.Data.SKEWERS;
    var bought = 0;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var need = Math.max(0, 8 - (_state.stock[s.id] || 0));
      if (need > 0) {
        var affordable = Math.min(need, Math.floor(_state.money / s.cost));
        if (affordable > 0) {
          _state.money -= affordable * s.cost;
          _state.stock[s.id] = (_state.stock[s.id] || 0) + affordable;
          bought += affordable;
        }
      }
    }
    if (bought > 0) {
      _state.freshness = clamp(_state.freshness + 14, 20, 100);
      AIGCUtils.Audio.playUpgrade();
      showToast('智能穿串补货 +' + bought + ' 串，鲜度回升！', 2000);
    } else {
      showToast('当前鲜串充足或资金紧张，可直接出摊！', 1600);
    }
  }

  function buyUpgrade(upgradeId) {
    if (!_state || _state.phase !== 'prep') return false;
    var list = AIGCUtils.Data.UPGRADES;
    var up = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === upgradeId) { up = list[i]; break; }
    }
    if (!up) return false;
    var cur = _state.upgrades[upgradeId] || 0;
    if (cur >= up.maxLv) {
      showToast(up.name + '已升至满级！', 1600);
      return false;
    }
    var cost = up.costs[cur];
    if (_state.money < cost) {
      showToast('需要 ¥' + cost + ' 才能升级' + up.name, 1600);
      return false;
    }
    _state.money -= cost;
    _state.upgrades[upgradeId] = cur + 1;
    AIGCUtils.Audio.playUpgrade();
    AIGCUtils.Platform.vibrate('medium');
    showToast(up.name + '升至 Lv.' + (cur + 1) + '！', 2200);
    saveProgress();
    return true;
  }

  function restRecover() {
    if (!_state || _state.phase !== 'prep') return;
    if (_state.stamina >= 96) {
      showToast('精力充沛，直接出摊大干一场！', 1500);
      return;
    }
    var cost = 60;
    if (_state.money >= cost) {
      _state.money -= cost;
    }
    _state.stamina = clamp(_state.stamina + 28, 0, 100);
    AIGCUtils.Audio.playClick();
    showToast('喝碗老鸭汤补觉回血，精力 +28！', 1800);
  }

  function startNextNight() {
    if (!_state || _state.phase !== 'prep') return;
    // 若玩家完全没货，赠送保底6串羊肉防死锁
    if (getTotalStock(_state) <= 0) {
      _state.stock.lamb = 6;
      showToast('老马赊给你6串鲜羊肉应急出摊！', 2000);
    }
    _state.day += 1;
    _state.phase = 'grill';
    _state.shiftTimer = SHIFT_DURATION;
    _state.dayRevenue = 0;
    _state.dayServed = 0;
    _state.dayBurned = 0;
    _state.dayBeerSold = 0;
    _state.charcoalHeat = 76;
    _state.combo = 0;
    _state.stamina = clamp(_state.stamina + 6, 10, 100);

    for (var i = 0; i < _state.slots.length; i++) {
      var s = _state.slots[i];
      s.skewerId = null;
      s.progress = 0;
      s.flipped = false;
      s.spiced = false;
      s.burned = false;
    }
    // 预放2串上烤炉，开场直接开烤！
    loadSkewerIntoSlot(0, 'lamb');
    if (getTotalStock(_state) > 0) loadSkewerIntoSlot(1, _state.selectedSkewer);
    AIGCUtils.Audio.playSizzle();
    showToast('第 ' + _state.day + ' 夜开摊！炭火已就位！', 2000);
    saveProgress();
  }

  function enterEndingScreen() {
    var ending = AIGCUtils.Data.evaluateEnding(_state);
    _state.ending = ending;
    _state.screen = 'ending';
    _state.phase = 'ending';

    if (_profile) {
      _profile.runsCompleted = (_profile.runsCompleted || 0) + 1;
      if (_state.totalRevenue > _profile.bestRevenue) _profile.bestRevenue = _state.totalRevenue;
      if (_state.tierLevel > _profile.bestTier) _profile.bestTier = _state.tierLevel;
      if (_profile.unlockedEndings.indexOf(ending.id) === -1) {
        _profile.unlockedEndings.push(ending.id);
      }
      AIGCUtils.Platform.saveProfile(_profile);
    }
    AIGCUtils.Platform.clearRunSnapshot();
    AIGCUtils.Platform.registerShare('我在《深夜烧烤摊：烟火一哥》达成【' + ending.title + '】，总营业额 ¥' + _state.totalRevenue + '！');
    AIGCUtils.Audio.playUpgrade();
    spawnParticles(0.5, 0.25, '#FFD166', 32);
  }

  function saveProgress() {
    if (!_state || _state.screen === 'ending') return;
    AIGCUtils.Platform.saveRunSnapshot({
      day: _state.day,
      money: _state.money,
      totalRevenue: _state.totalRevenue,
      freshness: _state.freshness,
      reputation: _state.reputation,
      stamina: _state.stamina,
      conscience: _state.conscience,
      tierLevel: _state.tierLevel,
      stock: _state.stock,
      upgrades: _state.upgrades,
      storyFlags: _state.storyFlags,
      usedEventIds: _state.usedEventIds,
      passiveBonus: _state.passiveBonus,
      spiceTipBonus: _state.spiceTipBonus,
      bossCleared: _state.bossCleared
    });
  }

  // ── 暂停、首页、重开与图鉴 ────────────────────────────────────────────────
  function setPaused(flag) {
    if (!_state) return;
    _state.paused = Boolean(flag);
    if (_state.paused) {
      AIGCUtils.Audio.pauseBgm();
    } else {
      AIGCUtils.Audio.resumeBgm();
    }
  }

  function toggleMute() {
    if (!_profile) return;
    _profile.muted = !_profile.muted;
    AIGCUtils.Audio.setMuted(_profile.muted);
    AIGCUtils.Platform.saveProfile(_profile);
    showToast(_profile.muted ? '已静音' : '音效已开启', 1200);
  }

  function restartRun() {
    AIGCUtils.Platform.clearRunSnapshot();
    _state = createInitialState(true);
    AIGCUtils.Audio.resumeBgm();
  }

  function goHome() {
    if (!_state) return;
    _state.paused = false;
    _state.showCodex = false;
    _state.screen = 'home';
  }

  function startFromHome() {
    if (!_state) _state = createInitialState(false);
    if (_state.screen === 'ending') {
      restartRun();
    } else {
      _state.screen = 'play';
      _state.paused = false;
    }
    AIGCUtils.Audio.startBgm();
  }

  function toggleCodex(flag) {
    if (!_state) return;
    _state.showCodex = (typeof flag === 'boolean') ? flag : !_state.showCodex;
    AIGCUtils.Audio.playClick();
  }

  function setCodexTab(tab) {
    if (!_state) return;
    _state.codexTab = tab;
    AIGCUtils.Audio.playClick();
  }

  // ── 每帧更新（基于 AIGCUtils._now()，含 40ms 顿帧与自动代烤逻辑） ─────────
  function update(dt) {
    if (!_state) return;
    if (dt > 0.1) dt = 0.1;

    // 40ms 微顿帧手感
    if (_state.hitStopUntil && nowMs() < _state.hitStopUntil) {
      return;
    }

    // 更新粒子与飘字（即使在弹窗下也能柔和收尾）
    for (var p = _state.particles.length - 1; p >= 0; p--) {
      var pt = _state.particles[p];
      pt.life -= dt;
      pt.dx += pt.vx * dt;
      pt.dy += pt.vy * dt;
      pt.vy += 180 * dt;
      if (pt.life <= 0) _state.particles.splice(p, 1);
    }
    for (var f = _state.floats.length - 1; f >= 0; f--) {
      var fl = _state.floats[f];
      fl.life -= dt;
      fl.yRatio += (fl.vy * dt) / 760;
      if (fl.life <= 0) _state.floats.splice(f, 1);
    }

    // 烟雾粒子持续生成
    if (Math.random() < dt * 7 && _state.smoke.length < 24) {
      _state.smoke.push({
        x: 0.25 + Math.random() * 0.5,
        y: 0.36 + Math.random() * 0.04,
        r: 6 + Math.random() * 10,
        vy: 18 + Math.random() * 20,
        vx: (Math.random() - 0.5) * 14,
        life: 1.8 + Math.random() * 1.1,
        maxLife: 2.8
      });
    }
    for (var sm = _state.smoke.length - 1; sm >= 0; sm--) {
      var s = _state.smoke[sm];
      s.life -= dt;
      s.y -= (s.vy * dt) / 800;
      s.x += (s.vx * dt) / 420;
      s.r += dt * 7;
      if (s.life <= 0) _state.smoke.splice(sm, 1);
    }

    if (_state.shakeTime > 0) {
      _state.shakeTime = Math.max(0, _state.shakeTime - dt);
      if (_state.shakeTime === 0) _state.shakeAmp = 0;
    }

    for (var c = 0; c < _state.customers.length; c++) {
      _state.customers[c].bob += dt * 2.6;
    }

    // 暂停、打开图鉴、展示测试激励层时冻结核心玩法倒计时与烧烤进度
    if (_state.paused || _state.showCodex || AIGCUtils.Platform.getAdOverlay()) return;
    if (_state.screen !== 'play' || _state.phase !== 'grill') return;

    // 计时器与增益衰减
    if (_state.beerCooldown > 0) _state.beerCooldown = Math.max(0, _state.beerCooldown - dt);
    if (_state.goldenLockTimer > 0) _state.goldenLockTimer = Math.max(0, _state.goldenLockTimer - dt);
    if (_state.masterGrillerTimer > 0) _state.masterGrillerTimer = Math.max(0, _state.masterGrillerTimer - dt);
    _state.charcoalHeat = clamp(_state.charcoalHeat - dt * 2.1, 25, 100);

    // 烤位火候演进
    var heatRate = 0.65 + (_state.charcoalHeat / 100) * 0.65;
    for (var i = 0; i < _state.slots.length; i++) {
      var slot = _state.slots[i];
      if (slot.bounce > 0) slot.bounce = Math.max(0, slot.bounce - dt * 4);
      if (!slot.skewerId || slot.burned) continue;

      var def = getSkewerDef(slot.skewerId);
      var bounds = getGoldenBounds(def);
      slot.progress += (dt / def.cookTime) * heatRate;

      // 黄金火候锁激活时永不烤焦
      if (_state.goldenLockTimer > 0 && slot.progress > bounds.end - 0.02) {
        slot.progress = (bounds.start + bounds.end) * 0.5;
        slot.flipped = true;
        slot.spiced = true;
      }

      if (slot.progress >= 1.0 && _state.goldenLockTimer <= 0) {
        slot.progress = 1.0;
        slot.burned = true;
        _state.combo = 0;
        _state.dayBurned += 1;
        _state.reputation = clamp(_state.reputation - 2, 0, 100);
        AIGCUtils.Audio.playBurn();
        AIGCUtils.Platform.vibrate('medium');
        triggerShake(5, 0.16);
        addFloat('烤焦赔本! 口碑-2', (i + 0.5) / _state.slots.length, 0.48, '#FF4D5A', 17);
      }
    }

    // 雇佣烤串小哥 / 金牌师傅自动微操
    var helperLv = _state.upgrades.helper_cook || 0;
    var hasAuto = _state.masterGrillerTimer > 0 || helperLv > 0;
    if (hasAuto) {
      _state.helperCooldown -= dt;
      var interval = _state.masterGrillerTimer > 0 ? 0.35 : Math.max(0.7, 2.0 - helperLv * 0.42);
      if (_state.helperCooldown <= 0) {
        _state.helperCooldown = interval;
        for (var h = 0; h < _state.slots.length; h++) {
          var hs = _state.slots[h];
          if (!hs.skewerId) {
            if (getTotalStock(_state) > 0) {
              loadSkewerIntoSlot(h, _state.selectedSkewer);
              break;
            }
          } else if (!hs.burned) {
            var hdef = getSkewerDef(hs.skewerId);
            var hbounds = getGoldenBounds(hdef);
            if (!hs.flipped && hs.progress >= hdef.flipAt) {
              hs.flipped = true;
              hs.spiced = true;
              AIGCUtils.Audio.playFlip();
              break;
            }
            if (hs.progress >= hbounds.start) {
              serveSkewer(hs, hdef, true, (h + 0.5) / _state.slots.length);
              break;
            }
          }
        }
      }
    }

    // 夜班营业倒计时
    _state.shiftTimer -= dt;
    if (_state.shiftTimer <= 0) {
      _state.shiftTimer = 0;
      // 遵循前 30 秒绝不弹强阻断弹窗红线：第 1 夜若未满 30 秒且玩家还没主动点收摊，则保持炉火延续直到玩家点击收摊或满30秒
      if (_state.day === 1 && (nowMs() - _sessionStartMs) < 30000 && _state.dayServed < 5) {
        _state.shiftTimer = 4.0;
      } else {
        finishGrillShift();
      }
    }
  }

  function init() {
    _sessionStartMs = nowMs();
    _profile = AIGCUtils.Platform.loadProfile();
    AIGCUtils.Audio.setMuted(_profile.muted);
    _state = createInitialState(false);
    AIGCUtils.ArtLoader.preloadAll();
    AIGCUtils.Platform.initLifecycle(
      function () { if (_state && !_state.paused) AIGCUtils.Audio.resumeBgm(); },
      function () { AIGCUtils.Audio.pauseBgm(); saveProgress(); }
    );
  }

  AIGCUtils.Game = {
    init: init,
    update: update,
    getState: function () { return _state; },
    getProfile: function () { return _profile; },
    getSkewerDef: getSkewerDef,
    getTierDef: getTierDef,
    getGoldenBounds: getGoldenBounds,
    getTotalStock: getTotalStock,
    tapGrillSlot: tapGrillSlot,
    applySpiceAll: applySpiceAll,
    fanCharcoal: fanCharcoal,
    sellIceBeer: sellIceBeer,
    selectSkewer: selectSkewer,
    finishGrillShift: finishGrillShift,
    chooseEventOption: chooseEventOption,
    canDismissSettle: canDismissSettle,
    confirmSettlement: confirmSettlement,
    buySkewerPack: buySkewerPack,
    smartRestock: smartRestock,
    buyUpgrade: buyUpgrade,
    restRecover: restRecover,
    startNextNight: startNextNight,
    triggerRewardGoldenLock: triggerRewardGoldenLock,
    triggerRewardMasterCook: triggerRewardMasterCook,
    triggerRewardBrotherClear: triggerRewardBrotherClear,
    triggerRewardDoubleSettle: triggerRewardDoubleSettle,
    setPaused: setPaused,
    toggleMute: toggleMute,
    restartRun: restartRun,
    goHome: goHome,
    startFromHome: startFromHome,
    toggleCodex: toggleCodex,
    setCodexTab: setCodexTab,
    showToast: showToast,
    setPress: function (key) {
      if (!_state) return;
      _state.pressKey = key;
      _state.pressTime = nowMs();
    }
  };

  init();
})();
