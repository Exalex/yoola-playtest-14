/* Night Market 25-Night Deep 4D Simulation & Boomerang Story State Machine */
(function () {
  var NM = window.NM = window.NM || {};

  var _state = null;
  var _meta = null;
  var _launchTs = 0;
  var _lastTickTs = 0;
  var _paused = false;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function findTrendById(id) {
    var list = NM.CONFIG.TRENDS;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function pickTrendForNight(night, avoidId) {
    var boss = NM.CONFIG.BOSS_EXAMS && NM.CONFIG.BOSS_EXAMS[night];
    if (boss && boss.forceTrendId) {
      return findTrendById(boss.forceTrendId);
    }
    var list = NM.CONFIG.TRENDS;
    if (night === 1) return findTrendById('cold_snap');
    if (night === 2) return findTrendById('concert_out');
    if (night === 3) return findTrendById('qixi_night');
    if (night === 4) return findTrendById('drizzle_cool');
    if (night === 5) return findTrendById('market_day');
    var seed = (night * 7 + 5) % (list.length - 1);
    var picked = list[seed];
    if (picked.id === avoidId) {
      picked = list[(seed + 1) % (list.length - 1)];
    }
    return picked;
  }

  function buildMarketPrices(trend, night, prevHotMap) {
    var prices = {};
    var goods = NM.CONFIG.GOODS;
    var infl = 1 + (night - 1) * 0.028;
    prevHotMap = prevHotMap || {};
    for (var i = 0; i < goods.length; i++) {
      var g = goods[i];
      var wave = 0.92 + (((night * 13 + i * 7) % 17) / 100);
      var cost = Math.max(6, Math.round(g.baseCost * wave * (1 + (night - 1) * 0.012)));
      var trendMul = 1.0;
      if (trend.hotGoods && trend.hotGoods[g.id]) {
        trendMul = trend.hotGoods[g.id];
      } else if (trend.coolGoods && trend.coolGoods[g.id]) {
        trendMul = trend.coolGoods[g.id];
      }
      /* 真实夜市门道：网红潮品(波波球/手机壳/盲盒)上一夜热卖但今晚退潮时触发「过气预警」跌至0.65倍 */
      var isFadCrash = false;
      if (g.fadSensitive && prevHotMap[g.id] && trendMul <= 1.05 && night >= 4) {
        trendMul = 0.65;
        isFadCrash = true;
      }
      var sell = Math.round(g.baseSell * infl * trendMul);
      prices[g.id] = {
        cost: cost,
        sell: sell,
        trendMul: trendMul,
        isHot: trendMul >= 2.0,
        isCool: trendMul < 0.85,
        isFadCrash: isFadCrash
      };
    }
    return prices;
  }

  function getTierForRevenue(totalRev) {
    var tiers = NM.CONFIG.TIERS;
    var best = 1;
    for (var i = 0; i < tiers.length; i++) {
      if (totalRev >= tiers[i].threshold) {
        best = tiers[i].tier;
      }
    }
    return best;
  }

  function getTotalStock(inv) {
    var sum = 0;
    for (var k in inv) {
      if (Object.prototype.hasOwnProperty.call(inv, k)) {
        sum += inv[k] || 0;
      }
    }
    return sum;
  }

  function getEffectiveRent(spot, trend, kolActive) {
    if (kolActive) return 0;
    var base = spot.rent;
    if (_state && _state.storyFlags && _state.storyFlags.won_street_bid) {
      base = Math.round(base * 0.35);
    }
    if (trend && trend.rentDiscount) {
      return Math.round(base * trend.rentDiscount);
    }
    return base;
  }

  function unlockCodex(codexId) {
    if (!_meta) return;
    if (_meta.unlockedCodex.indexOf(codexId) === -1) {
      _meta.unlockedCodex.push(codexId);
      NM.Storage.saveMeta(_meta);
    }
  }

  function checkCodexMilestones() {
    if (!_state || !_meta) return;
    if (_state.night >= 3) unlockCodex('cx_tip_weather');
    if (_state.night >= 7) unlockCodex('cx_tip_fad');
    if (_state.night >= 10) unlockCodex('cx_tip_energy');
    if (_state.tier >= 2) unlockCodex('cx_tip_spot');
    if (_state.tier >= 5) unlockCodex('cx_tier_5');
    var f = _state.storyFlags || {};
    if (f.xuemei_viral) unlockCodex('cx_arc_xuemei');
    if (f.won_street_bid) unlockCodex('cx_arc_street');
    if (f.family_proud) unlockCodex('cx_arc_family');
  }

  function makeEmptyInv() {
    var inv = {};
    var goods = NM.CONFIG.GOODS;
    for (var i = 0; i < goods.length; i++) {
      inv[goods[i].id] = 0;
    }
    return inv;
  }

  function makeDefaultAvgCost() {
    var avg = {};
    var goods = NM.CONFIG.GOODS;
    for (var i = 0; i < goods.length; i++) {
      avg[goods[i].id] = goods[i].baseCost;
    }
    return avg;
  }

  function newRun(startNight) {
    var n = startNight || 1;
    var trend = pickTrendForNight(n, '');
    var nextTrend = pickTrendForNight(n + 1, trend.id);
    var initInv = makeEmptyInv();
    var startSilver = NM.CONFIG.START_SILVER;

    /* 第1晚开局预配热销起手货（8根烤淀粉肠 + 6贴寒流暖宝宝），零教程阻塞3秒即出摊爆单！ */
    if (n === 1) {
      initInv.sausage = 8;
      initInv.warmer = 6;
      startSilver = 180;
    } else {
      startSilver = Math.max(400, n * 180);
    }

    _state = {
      night: n,
      phase: 'prep', /* prep | open | summary | report */
      silver: startSilver,
      totalRevenue: 0,
      bestNightNet: 0,
      tier: 1,
      reputation: 58,
      energy: 100,
      conscience: 62,
      inventory: initInv,
      avgCost: makeDefaultAvgCost(),
      prevHotMap: {},
      selectedSpotIdx: 0,
      selectedSpot: NM.CONFIG.SPOTS[0],
      todayTrend: trend,
      tomorrowTrend: nextTrend,
      tomorrowPeeked: false,
      prices: buildMarketPrices(trend, n, {}),
      kolActive: false,
      restedTonight: false,
      noSpoilTonight: false,
      caneSoldAccum: 0,
      /* 剧情与生死考状态机 */
      storyFlags: {},
      triggeredStoryIds: {},
      seenEvents: {},
      eventsTriggeredCount: 0,
      bossExamsCleared: 0,
      todayBoss: (NM.CONFIG.BOSS_EXAMS && NM.CONFIG.BOSS_EXAMS[n]) || null,
      /* 营业实时状态 */
      openTimer: NM.CONFIG.NIGHT_DURATION_SEC,
      openElapsed: 0,
      saleAccum: 0,
      combo: 0,
      comboTimer: 0,
      comboMul: 1.0,
      nightGross: 0,
      nightCostSold: 0,
      nightRentPaid: 0,
      nightItemsSold: 0,
      nightBonusSilver: 0,
      nightPriceBoost: 1.0,
      nightSpeedBoost: 1.0,
      encounterTriggered: false,
      /* 弹窗与反馈 */
      encounterModal: null,
      summaryData: null,
      finalEnding: null,
      doubleClaimed: false,
      tierUpBanner: null,
      pauseOpen: false,
      nightSelectOpen: false,
      codexOpen: false,
      codexTab: 'codex', /* codex | endings */
      rewardPreview: null,
      shortcutPrompt: false,
      /* 动效 */
      particles: [],
      floatTexts: [],
      customers: [],
      toast: null,
      hitStopUntil: 0,
      stallBounce: 1.0,
      pressedBtnId: null,
      modalOpenedAt: 0
    };

    /* 桌面快捷方式回访每日礼包 */
    if (NM.Platform && NM.Platform.checkShortcutRevisit && NM.Platform.checkShortcutRevisit()) {
      var td = todayStr();
      if (_meta && _meta.lastShortcutGiftDate !== td) {
        _meta.lastShortcutGiftDate = td;
        NM.Storage.saveMeta(_meta);
        _state.silver += NM.CONFIG.SHORTCUT_DAILY_GIFT;
        showToast('桌面回访每日礼包 +' + NM.CONFIG.SHORTCUT_DAILY_GIFT + ' 银元！');
      }
    }

    seedIdleCustomers();
    persistProgress();
  }

  function seedIdleCustomers() {
    if (!_state) return;
    var shirts = ['#FF6B8B', '#2CE8F5', '#FFD166', '#8C7BFF', '#2EE59D'];
    var hairs = ['#1E1B3A', '#4A2B1D', '#2D244D', '#663420'];
    _state.customers = [];
    for (var i = 0; i < 5; i++) {
      _state.customers.push({
        x: 0.1 + i * 0.2,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.042 + (i % 3) * 0.015,
        shirt: shirts[i % shirts.length],
        hair: hairs[i % hairs.length],
        seed: i * 1.9,
        wantId: null,
        served: false
      });
    }
  }

  function spawnCoinParticles(fromX, fromY, count) {
    if (!_state) return;
    var lay = NM.Layout.compute();
    var target = lay.cashboxPos;
    var n = Math.min(count || 6, 12);
    for (var i = 0; i < n; i++) {
      _state.particles.push({
        kind: 'coin',
        x: fromX + (Math.random() - 0.5) * 44,
        y: fromY + (Math.random() - 0.5) * 20,
        sx: fromX,
        sy: fromY,
        tx: target.x,
        ty: target.y,
        ctrlX: fromX + (Math.random() - 0.5) * 140,
        ctrlY: Math.min(fromY, target.y) - 45 - Math.random() * 60,
        t: 0,
        dur: 0.45 + Math.random() * 0.25
      });
    }
  }

  function spawnConfetti(cx, cy, count) {
    if (!_state) return;
    var colors = ['#FFD166', '#FF3D8B', '#2CE8F5', '#2EE59D', '#FF6B2C', '#FFFFFF'];
    for (var i = 0; i < (count || 28); i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 70 + Math.random() * 190;
      _state.particles.push({
        kind: 'confetti',
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        color: colors[i % colors.length],
        size: 4 + Math.random() * 5,
        rot: Math.random() * 6.28,
        vrot: (Math.random() - 0.5) * 10,
        t: 0,
        dur: 1.1 + Math.random() * 0.5
      });
    }
  }

  function spawnFloatText(x, y, text, color, size) {
    if (!_state) return;
    _state.floatTexts.push({
      x: x,
      y: y,
      vy: -56,
      text: text,
      color: color || '#FFE066',
      size: size || 20,
      t: 0,
      dur: 0.95
    });
  }

  function showToast(msg) {
    if (!_state) return;
    _state.toast = { text: msg, t: 0, dur: 2.3 };
  }

  function persistProgress() {
    if (!_state || !_meta) return;
    if (_state.totalRevenue > _meta.bestTotalRevenue) _meta.bestTotalRevenue = _state.totalRevenue;
    if (_state.bestNightNet > _meta.bestNightIncome) _meta.bestNightIncome = _state.bestNightNet;
    if (_state.tier > _meta.highestTier) _meta.highestTier = _state.tier;
    if (_state.night > _meta.maxNightUnlocked) _meta.maxNightUnlocked = _state.night;
    checkCodexMilestones();
    NM.Storage.saveMeta(_meta);
    NM.Storage.saveRun({
      night: _state.night,
      silver: _state.silver,
      totalRevenue: _state.totalRevenue,
      tier: _state.tier,
      reputation: _state.reputation,
      energy: _state.energy,
      conscience: _state.conscience,
      storyFlags: _state.storyFlags
    });
  }

  function init() {
    _launchTs = AIGCUtils._now();
    _lastTickTs = _launchTs;
    _meta = NM.Storage.loadMeta();
    if (NM.Audio) NM.Audio.setMuted(!!_meta.muted);
    if (NM.ArtSlots) NM.ArtSlots.init();
    if (NM.Platform) {
      NM.Platform.init({
        onHide: function () {
          if (_state && _state.phase === 'open') _paused = true;
        },
        onShow: function () {
          _lastTickTs = AIGCUtils._now();
        }
      });
    }
    newRun(1);
  }

  /* 买货/退货逻辑 */
  function buyItem(itemId, qty) {
    if (!_state || _state.phase !== 'prep') return;
    var p = _state.prices[itemId];
    if (!p) return;
    var tierCfg = NM.CONFIG.TIERS[_state.tier - 1];
    var curStock = getTotalStock(_state.inventory);
    var freeCap = Math.max(0, tierCfg.capacity - curStock);
    var maxAfford = Math.floor(_state.silver / p.cost);
    var actual = Math.min(qty, freeCap, maxAfford);
    if (actual <= 0) {
      if (freeCap <= 0) showToast('货仓已满！升阶摊位可大幅扩容');
      else showToast('银元不足，先选合适数量出摊吧');
      return;
    }
    var prevQty = _state.inventory[itemId] || 0;
    var prevAvg = _state.avgCost[itemId] || p.cost;
    _state.avgCost[itemId] = Math.round(((prevQty * prevAvg) + (actual * p.cost)) / (prevQty + actual));
    _state.inventory[itemId] = prevQty + actual;
    _state.silver -= actual * p.cost;
    _state.stallBounce = 1.07;
    if (NM.Audio) NM.Audio.playBuy();
    if (NM.Platform) NM.Platform.vibrate('light');
  }

  function sellBackItem(itemId, qty) {
    if (!_state || _state.phase !== 'prep') return;
    var cur = _state.inventory[itemId] || 0;
    if (cur <= 0) return;
    var actual = Math.min(cur, qty || 1);
    var p = _state.prices[itemId];
    _state.inventory[itemId] = cur - actual;
    _state.silver += actual * p.cost;
    if (NM.Audio) NM.Audio.playClick();
  }

  function selectSpot(idx) {
    if (!_state || _state.phase !== 'prep') return;
    if (idx < 0 || idx >= NM.CONFIG.SPOTS.length) return;
    _state.selectedSpotIdx = idx;
    _state.selectedSpot = NM.CONFIG.SPOTS[idx];
    if (NM.Audio) NM.Audio.playClick();
  }

  function restSoup() {
    if (!_state || _state.phase !== 'prep') return;
    if (_state.restedTonight) {
      showToast('今晚已喝过老火汤回神啦');
      return;
    }
    if (_state.energy >= 96) {
      showToast('精力正充沛，无需休整');
      return;
    }
    var cost = NM.CONFIG.REST_SOUP_COST;
    if (_state.silver < cost) {
      /* 没钱也可免费打盹回15点精力，绝不卡死 */
      _state.energy = clamp(_state.energy + 15, 0, 100);
      _state.restedTonight = true;
      showToast('摊前小憩片刻，免费恢复 +15 精力！');
      if (NM.Audio) NM.Audio.playAlert();
      return;
    }
    _state.silver -= cost;
    _state.energy = clamp(_state.energy + NM.CONFIG.REST_SOUP_GAIN, 0, 100);
    _state.restedTonight = true;
    showToast('喝碗老火靓汤，精力恢复 +' + NM.CONFIG.REST_SOUP_GAIN + '！');
    if (NM.Audio) NM.Audio.playAlert();
    if (NM.Platform) NM.Platform.vibrate('light');
  }

  function autoStockRecommended() {
    if (!_state || _state.phase !== 'prep') return;
    var tierCfg = NM.CONFIG.TIERS[_state.tier - 1];
    var rent = getEffectiveRent(_state.selectedSpot, _state.todayTrend, _state.kolActive);
    var budget = Math.max(0, _state.silver - rent);
    var goods = NM.CONFIG.GOODS.slice();
    goods.sort(function (a, b) {
      return (_state.prices[b.id].trendMul || 1) - (_state.prices[a.id].trendMul || 1);
    });
    var bought = 0;
    for (var i = 0; i < goods.length; i++) {
      var g = goods[i];
      var p = _state.prices[g.id];
      if (p.isFadCrash) continue;
      var freeCap = tierCfg.capacity - getTotalStock(_state.inventory);
      if (freeCap <= 0 || budget < p.cost) break;
      var want = Math.min(freeCap, Math.floor(budget / p.cost), i === 0 ? Math.ceil(freeCap * 0.6) : freeCap);
      if (want > 0) {
        buyItem(g.id, want);
        budget -= want * p.cost;
        bought += want;
      }
    }
    if (bought > 0) {
      showToast('已按今晚热搜智能配齐 ' + bought + ' 件爆货！');
    } else {
      showToast('当前货仓已满或银元已备齐');
    }
  }

  /* 激励点位 1：明日热搜风向标 */
  function triggerForecastPeek() {
    if (!_state || _state.tomorrowPeeked) return;
    NM.Platform.requestReward('forecast_peek', function () {
      _state.tomorrowPeeked = true;
      if (NM.Audio) NM.Audio.playAlert();
      showToast('明晚风口锁定：' + _state.tomorrowTrend.title + '！');
    }, function () {
      showToast('未完成体验，明日风向标未解锁');
    });
  }

  /* 激励点位 2：团建大客户包场清仓 */
  function triggerVipBuyout(fromEncounter) {
    if (!_state) return;
    var totalStock = getTotalStock(_state.inventory);
    if (totalStock <= 0) {
      showToast('当前货仓空空，无需清仓');
      if (fromEncounter) _state.encounterModal = null;
      return;
    }
    NM.Platform.requestReward('vip_buyout', function () {
      var payout = 0;
      var soldCount = 0;
      var goods = NM.CONFIG.GOODS;
      for (var i = 0; i < goods.length; i++) {
        var g = goods[i];
        var cnt = _state.inventory[g.id] || 0;
        if (cnt > 0) {
          var unit = Math.round(Math.max(_state.prices[g.id].cost, _state.prices[g.id].sell * 0.78) * 1.25);
          payout += cnt * unit;
          soldCount += cnt;
          _state.inventory[g.id] = 0;
        }
      }
      _state.silver += payout;
      _state.totalRevenue += payout;
      if (_state.phase === 'open') {
        _state.nightGross += payout;
        _state.nightItemsSold += soldCount;
      }
      var lay = NM.Layout.compute();
      spawnCoinParticles(lay.w * 0.5, lay.stage.y + lay.stage.h * 0.5, 10);
      spawnFloatText(lay.w * 0.5, lay.stage.y + 56, '团建全包 +' + payout + ' 银元!', '#FFE066', 22);
      if (NM.Audio) NM.Audio.playTierUp();
      if (NM.Platform) NM.Platform.vibrate('medium');
      checkTierUp();
      if (fromEncounter) _state.encounterModal = null;
      showToast('团建大客户1.25倍全包 ' + soldCount + ' 件，入账 ' + payout + ' 银元！');
    }, function () {
      showToast('已取消召唤，库存保持不变');
    });
  }

  /* 激励点位 3：探店达人现场直播（客流x3且免摊费） */
  function triggerKolTraffic() {
    if (!_state || _state.phase !== 'prep' || _state.kolActive) return;
    NM.Platform.requestReward('kol_traffic', function () {
      _state.kolActive = true;
      _state.reputation = clamp(_state.reputation + 4, 0, 100);
      if (NM.Audio) NM.Audio.playAlert();
      if (NM.Platform) NM.Platform.vibrate('medium');
      showToast('探店达人直播就位！今晚客流×3且免摊费');
    }, function () {
      showToast('未完成体验，达人直播未激活');
    });
  }

  /* 激励点位 4：收摊利润双倍 */
  function triggerDoubleProfit() {
    if (!_state || _state.phase !== 'summary' || _state.doubleClaimed || !_state.summaryData) return;
    var bonus = Math.max(100, _state.summaryData.netProfit > 0 ? _state.summaryData.netProfit : _state.summaryData.gross);
    NM.Platform.requestReward('double_profit', function () {
      _state.doubleClaimed = true;
      _state.silver += bonus;
      _state.totalRevenue += bonus;
      _state.summaryData.doubleBonus = bonus;
      if (_state.summaryData.netProfit + bonus > _state.bestNightNet) {
        _state.bestNightNet = _state.summaryData.netProfit + bonus;
      }
      var lay = NM.Layout.compute();
      spawnCoinParticles(lay.w * 0.5, lay.h * 0.45, 12);
      spawnConfetti(lay.w * 0.5, lay.h * 0.42, 26);
      if (NM.Audio) NM.Audio.playTierUp();
      if (NM.Platform) NM.Platform.vibrate('medium');
      checkTierUp();
      persistProgress();
      showToast('收摊利润双倍落袋！额外 +' + bonus + ' 银元');
    }, function () {
      showToast('未完成体验，双倍收益未发放');
    });
  }

  /* 正式出摊！ */
  function openStall() {
    if (!_state || _state.phase !== 'prep') return;
    var totalStock = getTotalStock(_state.inventory);
    if (totalStock <= 0) {
      if (_state.silver >= 10) {
        autoStockRecommended();
        totalStock = getTotalStock(_state.inventory);
      }
      if (totalStock <= 0) {
        _state.inventory.sausage = 6;
        showToast('街道创业扶持：免费赠6根烤淀粉肠开张！');
      }
    }

    var rent = getEffectiveRent(_state.selectedSpot, _state.todayTrend, _state.kolActive);
    if (_state.silver < rent) {
      if (_state.selectedSpotIdx > 0 && _state.silver >= NM.CONFIG.SPOTS[0].rent) {
        selectSpot(0);
        rent = getEffectiveRent(_state.selectedSpot, _state.todayTrend, _state.kolActive);
        showToast('银元不足高档摊租，已自动切至地铁口开摊');
      } else {
        rent = Math.min(_state.silver, rent);
      }
    }

    _state.silver -= rent;
    _state.energy = clamp(_state.energy - (_state.selectedSpot.energyCost || 14), 0, 100);
    _state.nightRentPaid = rent;
    _state.nightGross = 0;
    _state.nightCostSold = 0;
    _state.nightItemsSold = 0;
    _state.nightBonusSilver = 0;
    _state.nightPriceBoost = 1.0;
    _state.nightSpeedBoost = 1.0;
    _state.openTimer = NM.CONFIG.NIGHT_DURATION_SEC;
    _state.openElapsed = 0;
    _state.saleAccum = 0.65; /* 开摊0.25秒立出首单！ */
    _state.combo = 0;
    _state.comboTimer = 0;
    _state.comboMul = 1.0;
    _state.encounterTriggered = false;
    _state.phase = 'open';

    assignCustomerOrders();
    if (NM.Audio) {
      NM.Audio.unlock();
      NM.Audio.playSizzle();
    }
    if (NM.Platform) {
      NM.Platform.vibrate('light');
      NM.Platform.startHighlightRecord();
    }
  }

  function pickAvailableItemId() {
    var avail = [];
    var goods = NM.CONFIG.GOODS;
    for (var i = 0; i < goods.length; i++) {
      var id = goods[i].id;
      if ((_state.inventory[id] || 0) > 0) {
        var w = (_state.prices[id].trendMul || 1) >= 2.0 ? 3 : 1;
        for (var k = 0; k < w; k++) avail.push(id);
      }
    }
    if (!avail.length) return null;
    return avail[Math.floor(Math.random() * avail.length)];
  }

  function assignCustomerOrders() {
    if (!_state) return;
    for (var i = 0; i < _state.customers.length; i++) {
      _state.customers[i].wantId = pickAvailableItemId();
      _state.customers[i].served = false;
    }
  }

  function getRepMultipliers() {
    var rep = _state ? _state.reputation : 55;
    if (rep >= 80) return { traffic: 1.28, price: 1.18 };
    if (rep >= 65) return { traffic: 1.12, price: 1.08 };
    if (rep < 30) return { traffic: 0.68, price: 0.88 };
    return { traffic: 1.0, price: 1.0 };
  }

  function computeUnitSalePrice(itemId) {
    var p = _state.prices[itemId];
    var tierCfg = NM.CONFIG.TIERS[_state.tier - 1];
    var spot = _state.selectedSpot;
    var spotBonus = (spot.boostGoods.indexOf(itemId) !== -1) ? spot.boostMul : 1.0;
    var repMul = getRepMultipliers().price;
    var comboBonus = 1 + Math.min(_state.combo, 12) * 0.04;
    return Math.round(p.sell * tierCfg.priceBonus * spotBonus * repMul * _state.nightPriceBoost * comboBonus);
  }

  function executeOneSale(isManualTap, tapX, tapY) {
    if (!_state || _state.phase !== 'open') return false;
    var itemId = pickAvailableItemId();
    if (!itemId) return false;

    _state.inventory[itemId] -= 1;
    _state.combo += 1;
    _state.comboTimer = 2.6;
    _state.comboMul = Math.min(2.5, 1.0 + Math.floor(_state.combo / 3) * 0.25);

    /* 图鉴自动解锁 + 热甘蔗汁招牌涨口碑 */
    unlockCodex('cx_' + itemId);
    if (itemId === 'cane') {
      _state.caneSoldAccum += 1;
      if (_state.caneSoldAccum >= 4) {
        _state.caneSoldAccum = 0;
        _state.reputation = clamp(_state.reputation + 1, 0, 100);
      }
    }

    var unitPrice = computeUnitSalePrice(itemId);
    _state.silver += unitPrice;
    _state.totalRevenue += unitPrice;
    _state.nightGross += unitPrice;
    _state.nightCostSold += (_state.avgCost[itemId] || _state.prices[itemId].cost);
    _state.nightItemsSold += 1;

    /* 40ms微顿帧 + 弹性回弹 */
    _state.stallBounce = isManualTap ? 1.13 : 1.06;
    if (isManualTap) {
      _state.hitStopUntil = AIGCUtils._now() + NM.CONFIG.HITSTOP_MS;
      _state.energy = clamp(_state.energy - 0.12, 0, 100);
    }

    for (var i = 0; i < _state.customers.length; i++) {
      if (!_state.customers[i].served) {
        _state.customers[i].served = true;
        _state.customers[i].resetTimer = 0.65;
        break;
      }
    }

    var lay = NM.Layout.compute();
    var fx = tapX || (lay.openStage.x + lay.openStage.w * (0.3 + Math.random() * 0.4));
    var fy = tapY || (lay.openStage.y + lay.openStage.h * 0.52);
    spawnCoinParticles(fx, fy, isManualTap ? 6 : 4);
    spawnFloatText(fx, fy - 18, '+' + unitPrice + ' 银元', '#FFE066', isManualTap ? 21 : 17);

    if (NM.Audio) {
      NM.Audio.playCoin(_state.combo);
      if (isManualTap) NM.Audio.playSizzle();
    }
    if (NM.Platform && isManualTap) NM.Platform.vibrate('light');

    checkTierUp();

    if (getTotalStock(_state.inventory) <= 0) {
      spawnFloatText(lay.w * 0.5, lay.openStage.y + 68, '🔥 全部售罄 · 提前收摊!', '#2EE59D', 21);
      _state.openTimer = Math.min(_state.openTimer, 0.5);
    }
    return true;
  }

  function tapCallout(x, y) {
    if (!_state || _state.phase !== 'open' || _state.encounterModal) return;
    executeOneSale(true, x, y);
  }

  function nodeMatchesFlags(node) {
    var f = _state.storyFlags || {};
    if (node.requireFlag && !f[node.requireFlag]) return false;
    if (node.requireNotFlag && f[node.requireNotFlag]) return false;
    if (node.requireAnyFlags) {
      var anyOk = false;
      for (var i = 0; i < node.requireAnyFlags.length; i++) {
        if (f[node.requireAnyFlags[i]]) anyOk = true;
      }
      if (!anyOk) return false;
    }
    if (node.requireNoneFlags) {
      for (var j = 0; j < node.requireNoneFlags.length; j++) {
        if (f[node.requireNoneFlags[j]]) return false;
      }
    }
    return true;
  }

  function prepareModalChoices(rawModal) {
    var f = _state.storyFlags || {};
    var choices = [];
    for (var i = 0; i < rawModal.choices.length; i++) {
      var c = rawModal.choices[i];
      if (c.requireFlag && !f[c.requireFlag]) continue;
      if (c.requireNotFlag && f[c.requireNotFlag]) continue;
      choices.push(c);
    }
    return {
      id: rawModal.id,
      isStory: !!rawModal.arc,
      arcName: rawModal.arcName || rawModal.tag || '夜市奇遇',
      title: rawModal.title,
      speaker: rawModal.speaker || '夜市见闻',
      avatarId: rawModal.avatarId || 'vendor',
      emotion: rawModal.emotion || 'happy',
      desc: rawModal.desc,
      choices: choices
    };
  }

  function checkPrepStoryNode() {
    if (!_state || _state.encounterModal || _state.night < 3) return;
    var nodes = NM.CONFIG.STORY_NODES || [];
    for (var i = 0; i < nodes.length; i++) {
      var nd = nodes[i];
      if (nd.triggerPhase === 'prep' && nd.night === _state.night && !_state.triggeredStoryIds[nd.id] && nodeMatchesFlags(nd)) {
        _state.triggeredStoryIds[nd.id] = true;
        _state.encounterModal = prepareModalChoices(nd);
        _state.modalOpenedAt = AIGCUtils._now();
        _state.eventsTriggeredCount += 1;
        if (NM.Audio) NM.Audio.playAlert();
        return;
      }
    }
  }

  function maybeTriggerOpenEncounter() {
    if (!_state || _state.encounterTriggered || _state.encounterModal) return;
    var sinceLaunchSec = (AIGCUtils._now() - _launchTs) / 1000;
    /* 前30秒严格零阻断弹窗；第1晚丝滑爽玩不弹窗 */
    if (_state.night < 2) return;
    if (_state.night === 2 && sinceLaunchSec < NM.CONFIG.POPUP_PROTECT_SEC) return;

    _state.encounterTriggered = true;

    /* 1. 优先检查今晚营业期回旋镖剧情暗线节点 */
    var nodes = NM.CONFIG.STORY_NODES || [];
    for (var i = 0; i < nodes.length; i++) {
      var nd = nodes[i];
      if (nd.triggerPhase === 'open' && nd.night === _state.night && !_state.triggeredStoryIds[nd.id] && nodeMatchesFlags(nd)) {
        _state.triggeredStoryIds[nd.id] = true;
        _state.encounterModal = prepareModalChoices(nd);
        _state.modalOpenedAt = AIGCUtils._now();
        _state.eventsTriggeredCount += 1;
        if (NM.Audio) NM.Audio.playAlert();
        return;
      }
    }

    /* 2. 从32个专属行业事件池抽取不重复事件 */
    var pool = NM.CONFIG.INDUSTRY_EVENTS || [];
    if (!pool.length) return;
    var picked = null;
    if (_state.night % 7 === 0 && getTotalStock(_state.inventory) >= 8 && !_state.seenEvents['ind_32_vip_group_buy']) {
      picked = pool[pool.length - 1];
    } else {
      var unseen = [];
      for (var k = 0; k < pool.length - 1; k++) {
        if (!_state.seenEvents[pool[k].id]) unseen.push(pool[k]);
      }
      if (!unseen.length) {
        _state.seenEvents = {};
        unseen = pool.slice(0, pool.length - 1);
      }
      picked = unseen[(_state.night * 5 + _state.eventsTriggeredCount * 3) % unseen.length];
    }
    if (picked) {
      _state.seenEvents[picked.id] = true;
      _state.encounterModal = prepareModalChoices(picked);
      _state.modalOpenedAt = AIGCUtils._now();
      _state.eventsTriggeredCount += 1;
      if (NM.Audio) NM.Audio.playAlert();
    }
  }

  function applyEffect(eff) {
    if (!eff || !_state) return;
    if (eff.silver) {
      if (eff.silver < 0) {
        var spend = Math.min(_state.silver, -eff.silver);
        _state.silver -= spend;
      } else {
        _state.silver += eff.silver;
      }
    }
    if (eff.payDebt) {
      var payD = Math.min(_state.silver, eff.payDebt);
      _state.silver -= payD;
    }
    if (eff.payBid) {
      var payB = Math.min(_state.silver, eff.payBid);
      _state.silver -= payB;
    }
    if (eff.rev) {
      _state.totalRevenue += eff.rev;
      if (_state.phase === 'open') _state.nightBonusSilver += eff.rev;
    }
    if (eff.rep) _state.reputation = clamp(_state.reputation + eff.rep, 0, 100);
    if (eff.conscience) _state.conscience = clamp(_state.conscience + eff.conscience, 0, 100);
    if (eff.energy) _state.energy = clamp(_state.energy + eff.energy, 0, 100);
    if (eff.fullEnergy) _state.energy = 100;
    if (eff.priceBoost) _state.nightPriceBoost *= eff.priceBoost;
    if (eff.speedBoost) _state.nightSpeedBoost *= eff.speedBoost;
    if (eff.noSpoilTonight) _state.noSpoilTonight = true;
    if (eff.refundRent) {
      _state.silver += _state.nightRentPaid;
      _state.nightRentPaid = 0;
    }
    if (eff.addItem) {
      _state.inventory[eff.addItem.id] = (_state.inventory[eff.addItem.id] || 0) + eff.addItem.qty;
    }
    if (eff.addItem2) {
      _state.inventory[eff.addItem2.id] = (_state.inventory[eff.addItem2.id] || 0) + eff.addItem2.qty;
    }
    if (eff.bulkSell) {
      var left = eff.bulkSell;
      var earn = 0;
      var gs = NM.CONFIG.GOODS;
      for (var i = 0; i < gs.length && left > 0; i++) {
        var gid = gs[i].id;
        var take = Math.min(left, _state.inventory[gid] || 0);
        if (take > 0) {
          _state.inventory[gid] -= take;
          earn += Math.round(take * computeUnitSalePrice(gid) * (eff.bulkMul || 1.0));
          _state.nightItemsSold += take;
          left -= take;
        }
      }
      if (earn > 0) {
        _state.silver += earn;
        _state.totalRevenue += earn;
        _state.nightGross += earn;
      }
    }
    if (eff.comboBoost) {
      _state.combo = Math.max(_state.combo + eff.comboBoost, 9);
      _state.comboMul = 2.5;
      _state.comboTimer = 3.2;
    }
    if (typeof eff.clearFadAt === 'number') {
      var goodsF = NM.CONFIG.GOODS;
      var earnF = 0;
      for (var f = 0; f < goodsF.length; f++) {
        if (goodsF[f].fadSensitive && (_state.inventory[goodsF[f].id] || 0) > 0) {
          var cntF = _state.inventory[goodsF[f].id];
          earnF += Math.round(cntF * _state.prices[goodsF[f].id].sell * eff.clearFadAt);
          _state.inventory[goodsF[f].id] = 0;
        }
      }
      if (earnF > 0) {
        _state.silver += earnF;
        _state.totalRevenue += earnF;
        if (_state.phase === 'open') _state.nightGross += earnF;
      }
    }
    if (typeof eff.clearPerishableAt === 'number') {
      var goodsP = NM.CONFIG.GOODS;
      var earnP = 0;
      for (var p = 0; p < goodsP.length; p++) {
        if (goodsP[p].perishable && (_state.inventory[goodsP[p].id] || 0) > 0) {
          var cntP = _state.inventory[goodsP[p].id];
          earnP += Math.round(cntP * _state.prices[goodsP[p].id].sell * eff.clearPerishableAt);
          _state.inventory[goodsP[p].id] = 0;
        }
      }
      if (earnP > 0) {
        _state.silver += earnP;
        _state.totalRevenue += earnP;
        if (_state.phase === 'open') _state.nightGross += earnP;
      }
    }
    if (eff.toast) showToast(eff.toast);
  }

  function resolveEncounter(choiceIdx) {
    if (!_state || !_state.encounterModal) return;
    var ch = _state.encounterModal.choices[choiceIdx];
    if (!ch) return;

    /* 放弃/次选项 0.8s 防误触延迟 */
    if (choiceIdx > 0 && (AIGCUtils._now() - _state.modalOpenedAt) < NM.CONFIG.SKIP_DELAY_MS) {
      return;
    }

    if (ch.isReward && ch.rewardKey === 'vip_buyout') {
      triggerVipBuyout(true);
      return;
    }

    if (ch.setFlags) {
      for (var fk in ch.setFlags) {
        if (Object.prototype.hasOwnProperty.call(ch.setFlags, fk)) {
          _state.storyFlags[fk] = ch.setFlags[fk];
        }
      }
    }

    applyEffect(ch.effect);
    _state.encounterModal = null;
    checkTierUp();
    persistProgress();
    if (NM.Audio) NM.Audio.playCoin(5);
  }

  function finishNight() {
    if (!_state || _state.phase !== 'open') return;
    if (NM.Platform) NM.Platform.stopHighlightRecord();

    /* 生鲜饮品隔夜折损一半（若买了二手冰柜则0折损） */
    var spoiled = 0;
    if (!_state.noSpoilTonight) {
      var goods = NM.CONFIG.GOODS;
      for (var i = 0; i < goods.length; i++) {
        var g = goods[i];
        if (g.perishable && (_state.inventory[g.id] || 0) > 0) {
          var lose = Math.floor(_state.inventory[g.id] * 0.5);
          _state.inventory[g.id] -= lose;
          spoiled += lose;
        }
      }
    }

    var totalGross = _state.nightGross + _state.nightBonusSilver;
    var bossResult = null;
    if (_state.todayBoss) {
      var b = _state.todayBoss;
      var passed = totalGross >= b.targetGross;
      if (passed) {
        _state.bossExamsCleared += 1;
        _state.silver += b.rewardSilver;
        _state.totalRevenue += b.rewardSilver;
        _state.reputation = clamp(_state.reputation + b.rewardRep, 0, 100);
        var lay = NM.Layout.compute();
        spawnConfetti(lay.w * 0.5, lay.h * 0.35, 36);
      }
      bossResult = {
        title: b.title,
        passed: passed,
        target: b.targetGross,
        actual: totalGross,
        note: passed ? b.successNote : b.failNote
      };
    }

    /* 四维约束：精力归零触发「体力透支进急诊」扣款停业休整 */
    var hospitalAlert = null;
    if (_state.energy <= 0) {
      var medFee = Math.min(_state.silver, NM.CONFIG.HOSPITAL_FEE);
      _state.silver -= medFee;
      _state.energy = 68;
      hospitalAlert = '体力透支进急诊！扣 ' + medFee + ' 银元并休整回神至68';
    }

    var net = totalGross - _state.nightCostSold - _state.nightRentPaid;
    if (net > _state.bestNightNet) _state.bestNightNet = net;

    _state.summaryData = {
      night: _state.night,
      gross: totalGross,
      costSold: _state.nightCostSold,
      rent: _state.nightRentPaid,
      netProfit: net,
      itemsSold: _state.nightItemsSold,
      spoiled: spoiled,
      remainingStock: getTotalStock(_state.inventory),
      doubleBonus: 0,
      bossResult: bossResult,
      hospitalAlert: hospitalAlert
    };
    _state.doubleClaimed = false;
    _state.phase = 'summary';
    _state.modalOpenedAt = AIGCUtils._now();

    if (_state.tier >= 2 && NM.Platform && NM.Platform.isShortcutSupported() && !NM.Platform.isShortcutInstalled()) {
      _state.shortcutPrompt = true;
    }

    checkTierUp();
    persistProgress();
    if (NM.Audio) NM.Audio.playSummary();
  }

  function nextNight() {
    if (!_state || _state.phase !== 'summary') return;
    if (!_state.doubleClaimed && (AIGCUtils._now() - _state.modalOpenedAt) < NM.CONFIG.SKIP_DELAY_MS) {
      return;
    }

    if (_state.night >= NM.CONFIG.TOTAL_NIGHTS) {
      enterFinalReport();
      return;
    }

    /* 记录今晚哪些风口品爆火，用于次夜「网红过气预警」判定 */
    var hotMap = {};
    if (_state.todayTrend && _state.todayTrend.hotGoods) {
      for (var hk in _state.todayTrend.hotGoods) {
        if (Object.prototype.hasOwnProperty.call(_state.todayTrend.hotGoods, hk)) {
          hotMap[hk] = true;
        }
      }
    }
    _state.prevHotMap = hotMap;

    _state.night += 1;
    _state.energy = clamp(_state.energy + 14, 0, 100);
    _state.restedTonight = false;
    _state.noSpoilTonight = false;
    _state.todayBoss = (NM.CONFIG.BOSS_EXAMS && NM.CONFIG.BOSS_EXAMS[_state.night]) || null;
    _state.todayTrend = (_state.todayBoss && _state.todayBoss.forceTrendId)
      ? findTrendById(_state.todayBoss.forceTrendId)
      : _state.tomorrowTrend;
    _state.tomorrowTrend = pickTrendForNight(_state.night + 1, _state.todayTrend.id);
    _state.tomorrowPeeked = false;
    _state.prices = buildMarketPrices(_state.todayTrend, _state.night, _state.prevHotMap);
    _state.kolActive = false;
    _state.summaryData = null;
    _state.shortcutPrompt = false;
    _state.phase = 'prep';
    seedIdleCustomers();
    persistProgress();
    if (NM.Audio) NM.Audio.playClick();

    /* 备货期回旋镖剧情触发（第3/6/11/12/19晚） */
    checkPrepStoryNode();
  }

  function enterFinalReport() {
    if (!_state) return;
    var ending = NM.DATA.evaluateEnding(_state, _meta);
    _state.finalEnding = ending;
    _state.phase = 'report';
    _state.summaryData = null;

    if (_meta) {
      _meta.completedRuns = (_meta.completedRuns || 0) + 1;
      if (_meta.unlockedEndings.indexOf(ending.id) === -1) {
        _meta.unlockedEndings.push(ending.id);
      }
    }

    var lay = NM.Layout.compute();
    spawnConfetti(lay.w * 0.5, lay.h * 0.32, 46);
    if (NM.Audio) NM.Audio.playTierUp();
    persistProgress();
  }

  function checkTierUp() {
    if (!_state) return;
    var newTier = getTierForRevenue(_state.totalRevenue);
    if (newTier > _state.tier) {
      _state.tier = newTier;
      var info = NM.CONFIG.TIERS[newTier - 1];
      _state.tierUpBanner = {
        tier: newTier,
        name: info.name,
        desc: info.desc,
        capacity: info.capacity,
        t: 0,
        dur: 3.2
      };
      var lay = NM.Layout.compute();
      spawnConfetti(lay.w * 0.5, lay.h * 0.35, 38);
      if (NM.Audio) NM.Audio.playTierUp();
      if (NM.Platform) NM.Platform.vibrate('medium');
      persistProgress();
    }
  }

  function getReportStats() {
    var rev = _state ? _state.totalRevenue : 0;
    var tier = _state ? _state.tier : 1;
    var tierInfo = NM.CONFIG.TIERS[tier - 1] || NM.CONFIG.TIERS[0];
    var ending = (_state && _state.finalEnding) || NM.DATA.evaluateEnding(_state || {}, _meta);
    var recaps = NM.DATA.buildStoryRecaps(_state ? _state.storyFlags : {});
    var pct = Math.min(99.8, Math.max(52.4, 54 + (rev / NM.CONFIG.GOAL_REVENUE) * 44.8));
    return {
      totalRevenue: rev,
      bestNightNet: _state ? _state.bestNightNet : 0,
      silver: _state ? _state.silver : 0,
      reputation: _state ? _state.reputation : 55,
      conscience: _state ? _state.conscience : 60,
      tier: tier,
      tierName: tierInfo.name,
      ending: ending,
      rankTitle: ending.title,
      rarity: ending.rarity,
      recaps: recaps,
      bossCleared: _state ? _state.bossExamsCleared : 0,
      beatPct: pct.toFixed(1) + '%',
      boughtStreet: rev >= NM.CONFIG.GOAL_REVENUE || !!(_state && _state.storyFlags && _state.storyFlags.won_street_bid)
    };
  }

  function openRewardPreview(info, onRewarded, onCancel) {
    if (!_state) return;
    _state.rewardPreview = {
      title: info.title || '尊享权益',
      desc: info.rewardDesc || '完成体验立即生效',
      onRewarded: onRewarded,
      onCancel: onCancel
    };
  }

  function resolveRewardPreview(confirmed) {
    if (!_state || !_state.rewardPreview) return;
    var cb = confirmed ? _state.rewardPreview.onRewarded : _state.rewardPreview.onCancel;
    _state.rewardPreview = null;
    if (cb) cb();
  }

  function toggleMute() {
    if (!_meta) return;
    _meta.muted = !_meta.muted;
    if (NM.Audio) NM.Audio.setMuted(_meta.muted);
    NM.Storage.saveMeta(_meta);
    showToast(_meta.muted ? '已静音' : '音效已开启');
  }

  function togglePause(forceVal) {
    if (!_state) return;
    _state.pauseOpen = (typeof forceVal === 'boolean') ? forceVal : !_state.pauseOpen;
    if (!_state.pauseOpen) _state.nightSelectOpen = false;
    _paused = _state.pauseOpen || _state.codexOpen;
    if (NM.Audio) NM.Audio.playClick();
  }

  function toggleCodex(forceVal, tab) {
    if (!_state) return;
    _state.codexOpen = (typeof forceVal === 'boolean') ? forceVal : !_state.codexOpen;
    if (tab) _state.codexTab = tab;
    if (_state.codexOpen) _state.pauseOpen = false;
    _paused = _state.pauseOpen || _state.codexOpen;
    if (NM.Audio) NM.Audio.playClick();
  }

  function restartCurrentNight() {
    if (!_state) return;
    var n = _state.night;
    _state.pauseOpen = false;
    _state.nightSelectOpen = false;
    _paused = false;
    newRun(n);
    showToast('已重置第 ' + n + ' 晚经营');
  }

  function restartAll() {
    _paused = false;
    newRun(1);
    var runNum = (_meta && _meta.completedRuns) ? (_meta.completedRuns + 1) : 1;
    showToast('开启第' + runNum + '周目25夜征程，冲刺步行街！');
  }

  function jumpToNight(n) {
    if (!_meta) return;
    if (n > (_meta.maxNightUnlocked || 1)) {
      showToast('第 ' + n + ' 晚尚未解锁，继续经营解锁！');
      return;
    }
    _paused = false;
    newRun(n);
    showToast('已切换至第 ' + n + ' 晚');
  }

  function update() {
    if (!_state) return;
    var now = AIGCUtils._now();
    var rawDt = Math.min(0.05, Math.max(0, (now - _lastTickTs) / 1000));
    _lastTickTs = now;

    var dt = (now < _state.hitStopUntil) ? rawDt * 0.15 : rawDt;

    if (_state.stallBounce > 1.001) {
      _state.stallBounce += (1.0 - _state.stallBounce) * Math.min(1, rawDt * 14);
    } else {
      _state.stallBounce = 1.0;
    }

    if (_state.toast) {
      _state.toast.t += rawDt;
      if (_state.toast.t >= _state.toast.dur) _state.toast = null;
    }

    if (_state.tierUpBanner) {
      _state.tierUpBanner.t += rawDt;
      if (_state.tierUpBanner.t >= _state.tierUpBanner.dur) _state.tierUpBanner = null;
    }

    for (var i = _state.particles.length - 1; i >= 0; i--) {
      var pt = _state.particles[i];
      pt.t += rawDt;
      if (pt.t >= pt.dur) {
        _state.particles.splice(i, 1);
        continue;
      }
      if (pt.kind === 'coin') {
        var u = pt.t / pt.dur;
        var inv = 1 - u;
        pt.x = inv * inv * pt.sx + 2 * inv * u * pt.ctrlX + u * u * pt.tx;
        pt.y = inv * inv * pt.sy + 2 * inv * u * pt.ctrlY + u * u * pt.ty;
      } else {
        pt.x += pt.vx * rawDt;
        pt.y += pt.vy * rawDt;
        pt.vy += 320 * rawDt;
        pt.rot += pt.vrot * rawDt;
      }
    }

    for (var f = _state.floatTexts.length - 1; f >= 0; f--) {
      var ft = _state.floatTexts[f];
      ft.t += rawDt;
      ft.y += ft.vy * rawDt;
      ft.vy *= 0.94;
      if (ft.t >= ft.dur) _state.floatTexts.splice(f, 1);
    }

    if (_paused || _state.pauseOpen || _state.codexOpen || _state.rewardPreview || _state.encounterModal) {
      return;
    }

    for (var c = 0; c < _state.customers.length; c++) {
      var cust = _state.customers[c];
      cust.x += cust.dir * cust.speed * dt * (_state.phase === 'open' ? 1.85 : 0.7);
      if (cust.x < 0.08) { cust.x = 0.08; cust.dir = 1; }
      if (cust.x > 0.92) { cust.x = 0.92; cust.dir = -1; }
      if (cust.served) {
        cust.resetTimer = (cust.resetTimer || 0.6) - dt;
        if (cust.resetTimer <= 0) {
          cust.served = false;
          cust.wantId = _state.phase === 'open' ? pickAvailableItemId() : null;
        }
      }
    }

    if (_state.phase === 'open') {
      _state.openElapsed += dt;
      _state.openTimer -= dt;

      if (_state.comboTimer > 0) {
        _state.comboTimer -= dt;
        if (_state.comboTimer <= 0) {
          _state.combo = 0;
          _state.comboMul = 1.0;
        }
      }

      if (!_state.encounterTriggered && _state.openElapsed >= 1.8) {
        maybeTriggerOpenEncounter();
      }

      var tierCfg = NM.CONFIG.TIERS[_state.tier - 1];
      var spot = _state.selectedSpot;
      var kolMul = _state.kolActive ? 2.5 : 1.0;
      var repTraffic = getRepMultipliers().traffic;
      var trendTraffic = (_state.todayTrend && _state.todayTrend.trafficMul) || 1.0;
      var salesPerSec = 1.45 * tierCfg.speedBonus * spot.traffic * repTraffic * trendTraffic * kolMul * _state.nightSpeedBoost;

      _state.saleAccum += dt * salesPerSec;
      while (_state.saleAccum >= 1.0) {
        _state.saleAccum -= 1.0;
        if (!executeOneSale(false)) break;
      }

      if (_state.openTimer <= 0) {
        finishNight();
      }
    }
  }

  function handleAction(action, payload, tapX, tapY) {
    if (NM.Audio) NM.Audio.unlock();
    if (!_state) return;

    if (action === 'reward_confirm') { resolveRewardPreview(true); return; }
    if (action === 'reward_cancel') { resolveRewardPreview(false); return; }

    if (action === 'toggle_mute') { toggleMute(); return; }
    if (action === 'toggle_pause') { togglePause(); return; }
    if (action === 'toggle_codex') { toggleCodex(); return; }
    if (action === 'codex_tab') { _state.codexTab = payload; return; }
    if (action === 'codex_close') { toggleCodex(false); return; }
    if (action === 'pause_resume') { togglePause(false); return; }
    if (action === 'pause_restart_night') { restartCurrentNight(); return; }
    if (action === 'pause_night_select') { _state.nightSelectOpen = !_state.nightSelectOpen; return; }
    if (action === 'pause_restart_all') { restartAll(); return; }
    if (action === 'pause_share') { NM.Platform.shareReport(getReportStats(), showToast); return; }
    if (action === 'select_night') { jumpToNight(payload); return; }

    if (action === 'buy_item') { buyItem(payload.id, payload.qty); return; }
    if (action === 'sell_item') { sellBackItem(payload.id, payload.qty); return; }
    if (action === 'select_spot') { selectSpot(payload); return; }
    if (action === 'rest_soup') { restSoup(); return; }
    if (action === 'auto_stock') { autoStockRecommended(); return; }
    if (action === 'open_stall') { openStall(); return; }
    if (action === 'tap_callout') { tapCallout(tapX, tapY); return; }

    if (action === 'reward_forecast') { triggerForecastPeek(); return; }
    if (action === 'reward_vip') { triggerVipBuyout(false); return; }
    if (action === 'reward_kol') { triggerKolTraffic(); return; }
    if (action === 'reward_double') { triggerDoubleProfit(); return; }

    if (action === 'encounter_choice') { resolveEncounter(payload); return; }
    if (action === 'next_night') { nextNight(); return; }
    if (action === 'add_shortcut') { NM.Platform.addShortcut(function () { _state.shortcutPrompt = false; }, showToast); return; }
    if (action === 'share_report') { NM.Platform.shareReport(getReportStats(), showToast); return; }
    if (action === 'publish_clip') { NM.Platform.publishHighlight(showToast); return; }
    if (action === 'open_endings_wall') { toggleCodex(true, 'endings'); return; }
    if (action === 'play_again') { restartAll(); return; }
  }

  NM.Game = {
    init: init,
    update: update,
    handleAction: handleAction,
    openRewardPreview: openRewardPreview,
    getState: function () { return _state; },
    getMeta: function () { return _meta; },
    getTotalStock: getTotalStock,
    getEffectiveRent: getEffectiveRent,
    getReportStats: getReportStats,
    getLaunchElapsedSec: function () { return (AIGCUtils._now() - _launchTs) / 1000; },
    _inspect: function () {
      return {
        night: _state ? _state.night : 0,
        phase: _state ? _state.phase : '',
        silver: _state ? _state.silver : 0,
        totalRevenue: _state ? _state.totalRevenue : 0,
        reputation: _state ? _state.reputation : 0,
        energy: _state ? Math.round(_state.energy) : 0,
        conscience: _state ? _state.conscience : 0,
        tier: _state ? _state.tier : 1,
        combo: _state ? _state.combo : 0,
        tomorrowPeeked: _state ? _state.tomorrowPeeked : false,
        kolActive: _state ? _state.kolActive : false,
        doubleClaimed: _state ? _state.doubleClaimed : false,
        hasEncounter: !!(_state && _state.encounterModal),
        encounterTitle: (_state && _state.encounterModal) ? _state.encounterModal.title : '',
        hasRewardPreview: !!(_state && _state.rewardPreview),
        hasTierUpBanner: !!(_state && _state.tierUpBanner),
        codexOpen: !!(_state && _state.codexOpen),
        pauseOpen: !!(_state && _state.pauseOpen),
        stockTotal: _state ? getTotalStock(_state.inventory) : 0,
        storyFlags: _state ? _state.storyFlags : {},
        eventsTriggeredCount: _state ? _state.eventsTriggeredCount : 0,
        bossExamsCleared: _state ? _state.bossExamsCleared : 0,
        endingId: (_state && _state.finalEnding) ? _state.finalEnding.id : '',
        endingTitle: (_state && _state.finalEnding) ? _state.finalEnding.title : '',
        unlockedCodexCount: (_meta && _meta.unlockedCodex) ? _meta.unlockedCodex.length : 0,
        unlockedEndingsCount: (_meta && _meta.unlockedEndings) ? _meta.unlockedEndings.length : 0,
        completedRuns: (_meta && _meta.completedRuns) ? _meta.completedRuns : 0
      };
    }
  };
})();
