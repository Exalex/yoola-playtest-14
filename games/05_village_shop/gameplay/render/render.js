(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _offCanvas = null;
  var _offCtx = null;
  var _glProg = null;
  var _glTex = null;
  var _glBuf = null;
  var _lastTimeMs = 0;
  var _modalRects = {};

  var FONT = '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif';

  function rrect(ctx, x, y, w, h, r) {
    return AIGCUtils.Art.rrect(ctx, x, y, w, h, r);
  }

  function ensureGlResources(gl) {
    if (_glProg && _glTex && _glBuf) return true;
    var vsSrc =
      'attribute vec2 a_pos;' +
      'varying vec2 v_uv;' +
      'void main(){' +
      '  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);' +
      '  gl_Position = vec4(a_pos, 0.0, 1.0);' +
      '}';
    var fsSrc =
      'precision mediump float;' +
      'uniform sampler2D u_tex;' +
      'varying vec2 v_uv;' +
      'void main(){ gl_FragColor = texture2D(u_tex, v_uv); }';

    var vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSrc);
    gl.compileShader(vs);
    var fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSrc);
    gl.compileShader(fs);

    _glProg = gl.createProgram();
    gl.attachShader(_glProg, vs);
    gl.attachShader(_glProg, fs);
    gl.linkProgram(_glProg);

    _glBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    _glTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return true;
  }

  function ensureOffscreen(physW, physH) {
    if (!_offCanvas) {
      if (typeof KwaiRender !== 'undefined' && KwaiRender && KwaiRender.createOffscreenCanvas) {
        _offCanvas = KwaiRender.createOffscreenCanvas(physW, physH);
      }
      if (_offCanvas) {
        _offCtx = _offCanvas.getContext('2d');
      }
    }
    if (!_offCanvas || !_offCtx) return false;
    if (_offCanvas.width !== physW || _offCanvas.height !== physH) {
      _offCanvas.width = physW;
      _offCanvas.height = physH;
    }
    return true;
  }

  function getBounceScale(st, key) {
    var v = st.btnBounce[key] || 0;
    if (v <= 0) return { sx: 1, sy: 1 };
    var wave = Math.sin(v * Math.PI);
    return {
      sx: 1 + wave * 0.08,
      sy: 1 - wave * 0.07
    };
  }

  function drawButton(ctx, rect, opts, st, bounceKey) {
    var sc = bounceKey ? getBounceScale(st, bounceKey) : { sx: 1, sy: 1 };
    var cx = rect.x + rect.w * 0.5;
    var cy = rect.y + rect.h * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc.sx, sc.sy);
    ctx.translate(-cx, -cy);

    var r = opts.radius || 9;
    if (!opts.flat) {
      rrect(ctx, rect.x, rect.y + 2.2, rect.w, rect.h, r);
      ctx.fillStyle = opts.shadowColor || 'rgba(45, 28, 18, 0.28)';
      ctx.fill();
    }

    rrect(ctx, rect.x, rect.y, rect.w, rect.h, r);
    var grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    grad.addColorStop(0, opts.bgTop || '#2E6F56');
    grad.addColorStop(1, opts.bgBot || '#1E4D3B');
    ctx.fillStyle = grad;
    ctx.fill();

    if (opts.borderColor) {
      ctx.strokeStyle = opts.borderColor;
      ctx.lineWidth = opts.borderWidth || 1.2;
      ctx.stroke();
    }

    rrect(ctx, rect.x + 2, rect.y + 1.5, rect.w - 4, rect.h * 0.32, Math.max(2, r - 2));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();

    ctx.fillStyle = opts.textColor || '#FFFDF5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (opts.subText) {
      ctx.font = 'bold ' + (opts.fontSize || 12.5) + 'px ' + FONT;
      ctx.fillText(opts.text, cx, cy - 6.5, rect.w - 10);
      ctx.font = 'bold ' + (opts.subSize || 9.2) + 'px ' + FONT;
      ctx.fillStyle = opts.subColor || 'rgba(255,248,225,0.92)';
      ctx.fillText(opts.subText, cx, cy + 8.0, rect.w - 10);
    } else {
      ctx.font = 'bold ' + (opts.fontSize || 12.5) + 'px ' + FONT;
      ctx.fillText(opts.text, cx, cy + 0.5, rect.w - 8);
    }

    ctx.restore();
  }

  function wrapLines(ctx, text, maxW) {
    var chars = String(text || '').split('');
    var lines = [];
    var line = '';
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch === '\n') {
        lines.push(line);
        line = '';
        continue;
      }
      var test = line + ch;
      if (ctx.measureText(test).width > maxW && line.length > 0) {
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines) {
    var lines = wrapLines(ctx, text, maxW);
    var limit = maxLines ? Math.min(lines.length, maxLines) : lines.length;
    for (var i = 0; i < limit; i++) {
      var str = lines[i];
      if (i === limit - 1 && lines.length > limit && str.length > 2) {
        str = str.slice(0, str.length - 1) + '…';
      }
      ctx.fillText(str, x, y + i * lineH, maxW);
    }
    return y + Math.max(0, limit - 1) * lineH;
  }

  function drawMiniStatBar(ctx, rect, label, val, color, warnLow) {
    rrect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fillStyle = (warnLow && val < 35) ? '#5A1B14' : '#261A13';
    ctx.fill();
    ctx.strokeStyle = (warnLow && val < 35) ? '#FF6B57' : '#8C6A47';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // 底部细进度条
    var barX = rect.x + 5;
    var barY = rect.y + rect.h - 5;
    var barW = rect.w - 10;
    rrect(ctx, barX, barY, barW, 3, 1.5);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    var ratio = Math.max(0, Math.min(1, val / 100));
    if (ratio > 0.01) {
      rrect(ctx, barX, barY, Math.max(3, barW * ratio), 3, 1.5);
      ctx.fillStyle = color;
      ctx.fill();
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E8D5B7';
    ctx.font = 'bold 9.5px ' + FONT;
    ctx.fillText(label, rect.x + 6, rect.y + 10.5);

    ctx.textAlign = 'right';
    ctx.fillStyle = (warnLow && val < 35) ? '#FF8B7A' : color;
    ctx.font = 'bold 10.5px ' + FONT;
    ctx.fillText(String(val), rect.x + rect.w - 6, rect.y + 10.5);
  }

  function drawTopHud(ctx, ui, st) {
    var cfg = AIGCUtils.Config;
    var dayInfo = cfg.DAYS[Math.max(0, Math.min(cfg.TOTAL_DAYS - 1, st.day - 1))];

    // 1. 天数与节点胶囊
    rrect(ctx, ui.dayPill.x, ui.dayPill.y, ui.dayPill.w, ui.dayPill.h, 10);
    ctx.fillStyle = dayInfo.isBoss ? '#9E1F16' : (dayInfo.isFestival ? '#B8291E' : '#1E4D3B');
    ctx.fill();
    ctx.strokeStyle = (dayInfo.isBoss || dayInfo.isFestival) ? '#FFD447' : '#D9B675';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFD447';
    ctx.font = 'bold 10.5px ' + FONT;
    ctx.fillText('第 ' + st.day + '/' + cfg.TOTAL_DAYS + ' 天' + (dayInfo.isBoss ? '·考' : ''), ui.dayPill.x + 8, ui.dayPill.y + 12);
    ctx.fillStyle = '#FFFDF5';
    ctx.font = 'bold 10px ' + FONT;
    ctx.fillText(dayInfo.label, ui.dayPill.x + 8, ui.dayPill.y + 26.5, ui.dayPill.w - 14);

    // 2. 资金与营业额钱箱胶囊
    var cb = st.cashBoxBounce || 0;
    var cScale = 1 + Math.sin(cb * Math.PI) * 0.06;
    var ccx = ui.cashPill.x + ui.cashPill.w * 0.5;
    var ccy = ui.cashPill.y + ui.cashPill.h * 0.5;
    ctx.save();
    ctx.translate(ccx, ccy);
    ctx.scale(cScale, cScale);
    ctx.translate(-ccx, -ccy);

    rrect(ctx, ui.cashPill.x, ui.cashPill.y, ui.cashPill.w, ui.cashPill.h, 10);
    ctx.fillStyle = '#2B1D14';
    ctx.fill();
    ctx.strokeStyle = '#FFD447';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#FFD447';
    ctx.beginPath();
    ctx.arc(ui.cashPill.x + 13, ui.cashPill.y + 12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9E5808';
    ctx.font = 'bold 8px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('¥', ui.cashPill.x + 13, ui.cashPill.y + 12.5);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFD447';
    ctx.font = 'bold 12.5px ' + FONT;
    ctx.fillText(String(st.cash), ui.cashPill.x + 22, ui.cashPill.y + 12.5, ui.cashPill.w - 26);

    ctx.fillStyle = '#E8D5B7';
    ctx.font = 'bold 9.2px ' + FONT;
    ctx.fillText('营业额 ¥' + st.totalRevenue, ui.cashPill.x + 8, ui.cashPill.y + 27, ui.cashPill.w - 12);
    ctx.restore();

    // 3. 音效与暂停
    var muted = AIGCUtils.Audio ? AIGCUtils.Audio.isMuted() : false;
    drawButton(ctx, ui.muteBtn, {
      bgTop: muted ? '#6B5B50' : '#2C6A52',
      bgBot: muted ? '#4B3E36' : '#1A4232',
      borderColor: '#E8C584',
      text: muted ? '静音' : '音效',
      fontSize: 10.5,
      radius: 10
    }, st, 'muteBtn');

    drawButton(ctx, ui.pauseBtn, {
      bgTop: '#C94432',
      bgBot: '#94281B',
      borderColor: '#FFD447',
      text: '暂停',
      fontSize: 10.5,
      radius: 10
    }, st, 'pauseBtn');

    // 4. 第二行：四维状态条（鲜度 / 口碑 / 精力） + 赊账本 / 图鉴按钮
    var fCol = st.freshness >= 75 ? '#3AD287' : (st.freshness >= 45 ? '#FFD447' : '#FF6B57');
    var rCol = st.reputation >= 75 ? '#5EC8FF' : (st.reputation >= 45 ? '#FFD447' : '#FF6B57');
    var eCol = st.energy >= 50 ? '#FFB84D' : (st.energy >= 25 ? '#FF8A3D' : '#FF5A4E');
    drawMiniStatBar(ctx, ui.statFreshRect, '鲜度', st.freshness, fCol, true);
    drawMiniStatBar(ctx, ui.statRepRect, '口碑', st.reputation, rCol, true);
    drawMiniStatBar(ctx, ui.statEnergyRect, '精力', st.energy, eCol, true);

    drawButton(ctx, ui.ledgerBtn, {
      bgTop: st.pendingCreditOffer ? '#2E66A8' : '#2C507A',
      bgBot: '#1B3554',
      borderColor: st.pendingCreditOffer ? '#FFD447' : '#8DB3D9',
      text: '账本',
      fontSize: 10.5,
      radius: 8,
      flat: true
    }, st, 'ledgerBtn');

    // 赊账本红点跳动提醒
    if (st.pendingCreditOffer) {
      var dotR = 3.8 + Math.sin(st.time * 7) * 0.8;
      ctx.fillStyle = '#FF4238';
      ctx.beginPath();
      ctx.arc(ui.ledgerBtn.x + ui.ledgerBtn.w - 3, ui.ledgerBtn.y + 3, dotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFDF5';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    drawButton(ctx, ui.codexBtn, {
      bgTop: '#965A28',
      bgBot: '#633716',
      borderColor: '#E8C584',
      text: '图鉴',
      fontSize: 10.5,
      radius: 8,
      flat: true
    }, st, 'codexBtn');
  }

  function drawStageOverlays(ctx, ui, st) {
    // 连击浮标
    if (st.comboCount >= 2) {
      var mult = (1 + Math.min(0.35, (st.comboCount - 1) * 0.06)).toFixed(2);
      var bx = ui.stageRect.x + 8;
      var by = ui.stageRect.y + 5;
      rrect(ctx, bx, by, 78, 20, 10);
      ctx.fillStyle = '#D93829';
      ctx.fill();
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 10px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('连击 x' + mult, bx + 39, by + 10.5);
    } else if (st.rushBuffActive || st.permPriceBonus > 0) {
      var bx2 = ui.stageRect.x + 8;
      var by2 = ui.stageRect.y + 5;
      var txt = st.rushBuffActive ? '客流x3 +45%' : ('口碑加成+' + Math.round(st.permPriceBonus * 100) + '%');
      rrect(ctx, bx2, by2, 86, 20, 10);
      ctx.fillStyle = st.rushBuffActive ? '#D93829' : '#1E4D3B';
      ctx.fill();
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = '#FFE88A';
      ctx.font = 'bold 9.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx2 + 43, by2 + 10.5, 78);
    }

    // 右上角：暗线剧情 / 邻里奇遇信封快捷入口
    if (st.pendingEvent && st.screen === 'playing') {
      var isStory = st.pendingEvent.kind === 'story';
      var pulse = Math.sin(st.time * 5.5) * 1.4;
      var er = {
        x: ui.envBtn.x,
        y: ui.envBtn.y + pulse,
        w: ui.envBtn.w,
        h: ui.envBtn.h
      };
      drawButton(ctx, er, {
        bgTop: isStory ? '#D93829' : '#2E7D5B',
        bgBot: isStory ? '#941E15' : '#194A35',
        borderColor: '#FFD447',
        borderWidth: 1.5,
        text: isStory ? '★ 暗线剧情' : '✉ 邻里奇遇',
        fontSize: 10.2,
        radius: 13
      }, st);
    }
  }

  function drawBroadcastBar(ctx, ui, st) {
    var cfg = AIGCUtils.Config;
    var dayInfo = cfg.DAYS[Math.max(0, Math.min(cfg.TOTAL_DAYS - 1, st.day - 1))];
    var br = ui.broadcastRect;

    rrect(ctx, br.x, br.y, br.w, br.h, 9);
    ctx.fillStyle = '#193E2F';
    ctx.fill();
    ctx.strokeStyle = '#D9B675';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    var textMaxW = ui.radioBtn.x - br.x - 16;
    var msg = dayInfo.broadcast;
    if (st.tomorrowBoomId) {
      var it = cfg.getItemById(st.tomorrowBoomId);
      msg = '明日内幕已锁：「' + it.shortName + '」暴涨3倍，趁低囤满！';
    }
    ctx.fillStyle = st.tomorrowBoomId ? '#FFD447' : '#FFF4D6';
    ctx.font = 'bold 10.2px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('📢 ' + msg, br.x + 8, br.y + br.h * 0.5 + 0.5, textMaxW);

    var rUsed = !!st.tomorrowBoomId || st.radioUsedToday || st.day >= cfg.TOTAL_DAYS;
    drawButton(ctx, ui.radioBtn, {
      bgTop: rUsed ? '#546E63' : '#E04B2D',
      bgBot: rUsed ? '#3A4F46' : '#A62816',
      borderColor: rUsed ? '#9CB0A6' : '#FFD447',
      text: st.tomorrowBoomId ? '明日x3已锁' : '▶ 偷看明日紧俏',
      fontSize: 9.8,
      radius: 7,
      flat: true
    }, st, 'radioBtn');
  }

  function drawGoodsGrid(ctx, ui, st) {
    var cfg = AIGCUtils.Config;
    var G = AIGCUtils.Game;
    var items = cfg.ITEMS;

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var layout = ui.cards[i];
      var card = layout.card;
      var slot = st.inv[item.id] || { qty: 0, avgCost: 0 };
      var buyPrice = st.prices[item.id];
      var sellPrice = G.getSellPrice(item.id);
      var trend = st.trends[item.id] || { code: 'flat', label: '平稳行情' };
      var isHot = trend.code === 'boom' || trend.code === 'hot';
      var isLow = trend.code === 'low';

      // 卡片主体
      rrect(ctx, card.x, card.y + 2, card.w, card.h, 11);
      ctx.fillStyle = 'rgba(72, 42, 20, 0.14)';
      ctx.fill();

      rrect(ctx, card.x, card.y, card.w, card.h, 11);
      ctx.fillStyle = '#FFFDF5';
      ctx.fill();
      ctx.strokeStyle = isHot ? '#E03A2B' : (isLow ? '#1E9E63' : '#D8B98A');
      ctx.lineWidth = (isHot || isLow) ? 1.7 : 1.2;
      ctx.stroke();

      // 商品图标
      var iconSize = Math.max(34, Math.min(42, Math.round(card.h * 0.37)));
      AIGCUtils.Art.drawItemIcon(ctx, item.id, card.x + 6, card.y + 6, iconSize);

      var infoX = card.x + iconSize + 11;
      var rightX = card.x + card.w - 7;

      // 商品名 + 价格
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#2D1C12';
      ctx.font = 'bold 12.2px ' + FONT;
      ctx.fillText(item.shortName, infoX, card.y + 15, card.w - iconSize - 52);

      ctx.textAlign = 'right';
      ctx.fillStyle = isHot ? '#D93829' : (isLow ? '#1A8C56' : '#B86214');
      ctx.font = 'bold 13.5px ' + FONT;
      ctx.fillText('¥' + buyPrice, rightX, card.y + 15);

      // 行情标签胶囊
      var tagBg = isHot ? '#E03A2B' : (trend.code === 'up' ? '#E68A1E' : (isLow ? '#1E9E63' : '#8C7A68'));
      var tagW = Math.min(72, card.w - iconSize - 18);
      rrect(ctx, infoX, card.y + 24, tagW, 15, 7);
      ctx.fillStyle = tagBg;
      ctx.fill();
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 8.8px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(trend.label, infoX + tagW * 0.5, card.y + 32, tagW - 6);

      // 中部库存 / 卖点信息行
      var midY = layout.btnLeft.y - 10;
      ctx.textAlign = 'left';
      if (slot.qty > 0) {
        var diffPct = slot.avgCost > 0 ? Math.round(((sellPrice - slot.avgCost) / slot.avgCost) * 100) : 0;
        ctx.fillStyle = '#2D1C12';
        ctx.font = 'bold 9.8px ' + FONT;
        ctx.fillText('存:' + slot.qty + ' 均¥' + slot.avgCost, card.x + 7, midY, card.w - 46);
        ctx.textAlign = 'right';
        ctx.fillStyle = diffPct >= 0 ? '#D93829' : '#1E9E63';
        ctx.font = 'bold 10px ' + FONT;
        ctx.fillText((diffPct >= 0 ? '+' : '') + diffPct + '%', rightX, midY);
      } else {
        ctx.fillStyle = '#7A5B47';
        ctx.font = 'bold 9.5px ' + FONT;
        ctx.fillText(item.tag, card.x + 7, midY, card.w - 14);
      }

      // 左右操作按钮
      drawButton(ctx, layout.btnLeft, {
        bgTop: '#EFE0BE',
        bgBot: '#DEC492',
        borderColor: '#C5A064',
        textColor: '#4A2C18',
        text: slot.qty > 0 ? '再囤1' : '囤1件',
        fontSize: 10.8,
        radius: 7,
        flat: true
      }, st, 'cardL_' + i);

      if (slot.qty > 0) {
        var estTotal = sellPrice * slot.qty;
        drawButton(ctx, layout.btnRight, {
          bgTop: '#E84A2E',
          bgBot: '#B82616',
          borderColor: '#FFD447',
          textColor: '#FFFDF5',
          text: '全卖+' + estTotal,
          fontSize: 10.2,
          radius: 7,
          flat: true
        }, st, 'cardR_' + i);
      } else {
        drawButton(ctx, layout.btnRight, {
          bgTop: isLow ? '#259B62' : '#2C6A52',
          bgBot: isLow ? '#176E44' : '#1B4736',
          borderColor: isLow ? '#9CF0C4' : '#589C80',
          textColor: '#FFFDF5',
          text: '一键囤满',
          fontSize: 10.5,
          radius: 7,
          flat: true
        }, st, 'cardR_' + i);
      }
    }
  }

  function drawUtilityAndCta(ctx, ui, st) {
    var cfg = AIGCUtils.Config;
    var G = AIGCUtils.Game;
    var stock = G.getTotalStock();
    var cap = G.getCapacity();

    // 实用条：货架扩容 / 免息补货车 / 放学客流x3
    var nextShelfCost = st.shelfLevel < cfg.SHELF_UPGRADE_COSTS.length ? cfg.SHELF_UPGRADE_COSTS[st.shelfLevel] : 0;
    drawButton(ctx, ui.shelfBtn, {
      bgTop: '#7D4E2E',
      bgBot: '#57331B',
      borderColor: '#D8B27A',
      text: '货架 ' + stock + '/' + cap,
      subText: nextShelfCost ? ('扩容 ¥' + nextShelfCost) : '已满级',
      fontSize: 10.5,
      subSize: 9,
      radius: 9
    }, st, 'shelfBtn');

    drawButton(ctx, ui.truckBtn, {
      bgTop: st.truckUsedToday ? '#566A62' : '#287D5E',
      bgBot: st.truckUsedToday ? '#3B4A44' : '#18543E',
      borderColor: st.truckUsedToday ? '#9AAEA6' : '#8CE8BE',
      text: st.truckUsedToday ? '补货车已用' : '▶ 免息补货车',
      subText: st.truckUsedToday ? '明日可再领' : '10货+160币+精力',
      fontSize: 10.2,
      subSize: 8.6,
      radius: 9
    }, st, 'truckBtn');

    drawButton(ctx, ui.rushBtn, {
      bgTop: st.rushBuffActive ? '#A83226' : '#D95B2B',
      bgBot: st.rushBuffActive ? '#751D15' : '#9E3412',
      borderColor: '#FFD447',
      text: st.rushBuffActive ? '客流x3热卖中' : '▶ 放学客流x3',
      subText: st.rushBuffActive ? '全场售价+45%' : '今日售价+45%',
      fontSize: 10.2,
      subSize: 8.6,
      radius: 9
    }, st, 'rushBtn');

    // 底部 CTA：一键全卖/抄底 + 打烊进入下一天
    var estAll = 0;
    if (stock > 0) {
      for (var i = 0; i < cfg.ITEMS.length; i++) {
        var it = cfg.ITEMS[i];
        var q = st.inv[it.id] ? st.inv[it.id].qty : 0;
        if (q > 0) estAll += q * G.getSellPrice(it.id);
      }
    }

    // 首屏未卖出时脉动高光，确保前 15 秒瞬爽体验零阻塞
    var pulseFirst = (!st.firstSaleDone && stock > 0);
    if (pulseFirst) {
      var glow = 0.5 + Math.sin(st.time * 7) * 0.5;
      rrect(ctx, ui.quickBtn.x - 3, ui.quickBtn.y - 3, ui.quickBtn.w + 6, ui.quickBtn.h + 6, 13);
      ctx.strokeStyle = 'rgba(255, 212, 71, ' + (0.45 + glow * 0.55).toFixed(2) + ')';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    drawButton(ctx, ui.quickBtn, {
      bgTop: stock > 0 ? '#FF8B2E' : '#2E7D5B',
      bgBot: stock > 0 ? '#D45212' : '#1B523B',
      borderColor: '#FFD447',
      text: stock > 0 ? '一键全卖' : '智能抄底',
      subText: stock > 0 ? ('立收 +¥' + estAll) : '自动囤最便宜爆品',
      fontSize: 13.5,
      subSize: 9.5,
      radius: 12
    }, st, 'quickBtn');

    var curDayInfo = cfg.DAYS[Math.max(0, Math.min(cfg.TOTAL_DAYS - 1, st.day - 1))];
    var nextDayInfo = st.day < cfg.TOTAL_DAYS ? cfg.DAYS[st.day] : null;
    var hasBossNow = curDayInfo.isBoss && !st.bossDoneDays[st.day];
    var hasStoryNow = st.pendingEvent && st.pendingEvent.kind === 'story';

    var nextTitle = '';
    var nextSub = '';
    if (hasStoryNow) {
      nextTitle = '触发今日暗线 ▶';
      nextSub = st.pendingEvent.arc.shortName;
    } else if (hasBossNow) {
      nextTitle = '迎战第' + st.day + '天生死考 ▶';
      nextSub = cfg.BOSS_EXAMS[st.day].badge;
    } else if (st.day >= cfg.TOTAL_DAYS) {
      nextTitle = '除夕封账结算 ▶';
      nextSub = '揭晓专属结局战报';
    } else {
      nextTitle = '打烊 · 进入第' + (st.day + 1) + '天 ▶';
      nextSub = '明日：' + (nextDayInfo ? nextDayInfo.label : '');
    }

    drawButton(ctx, ui.nextDayBtn, {
      bgTop: (hasBossNow || hasStoryNow) ? '#E03A2B' : '#C93224',
      bgBot: (hasBossNow || hasStoryNow) ? '#8C150E' : '#8F1C14',
      borderColor: '#FFD447',
      borderWidth: 1.5,
      text: nextTitle,
      subText: nextSub,
      fontSize: 13,
      subSize: 9.5,
      radius: 12
    }, st, 'nextDayBtn');

    // 底部极简纪录脚标（非交互信息区，y > h - 60）
    var save = G.getSaveData();
    ctx.fillStyle = '#E8D5B7';
    ctx.font = 'bold 10.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var foot = st.tier.name + ' · 最高营业额 ¥' + (save ? save.bestRevenue : st.totalRevenue) + ' · 良心 ' + st.conscience;
    ctx.fillText(foot, ui.w * 0.5, ui.h - 34, ui.w - 24);
  }

  function drawEffects(ctx, ui, st) {
    // 飞入钱箱金币
    for (var i = 0; i < st.coins.length; i++) {
      var c = st.coins[i];
      if (c.t < 0) continue;
      var u = Math.min(1, c.t / c.dur);
      var inv = 1 - u;
      var x = inv * inv * c.sx + 2 * inv * u * c.cx + u * u * c.tx;
      var y = inv * inv * c.sy + 2 * inv * u * c.cy + u * u * c.ty;
      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.arc(x, y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B86E08';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 彩色纸屑粒子
    for (var p = 0; p < st.particles.length; p++) {
      var pt = st.particles[p];
      var alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.3, pt.size, pt.size * 0.6);
      ctx.restore();
    }

    // 飘字反馈
    for (var f = 0; f < st.floats.length; f++) {
      var fl = st.floats[f];
      var fa = Math.max(0, Math.min(1, fl.life / fl.maxLife * 1.4));
      ctx.save();
      ctx.globalAlpha = fa;
      ctx.font = 'bold ' + fl.size + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#3D1E0E';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    // 5 阶店铺跃升横幅
    if (st.upgradeBanner && st.screen === 'playing') {
      var bw = Math.min(ui.w - 30, 324);
      var bh = 58;
      var bx = (ui.w - bw) * 0.5;
      var by = ui.stageRect.y + 8;
      rrect(ctx, bx, by, bw, bh, 14);
      var g = ctx.createLinearGradient(bx, by, bx, by + bh);
      g.addColorStop(0, '#D93829');
      g.addColorStop(1, '#8C1810');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFD447';
      ctx.font = 'bold 13.5px ' + FONT;
      ctx.fillText('🎉 店铺跃升 · ' + st.upgradeBanner.tier.name + '！', bx + bw * 0.5, by + 20, bw - 18);
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 10.2px ' + FONT;
      ctx.fillText(st.upgradeBanner.tier.desc, bx + bw * 0.5, by + 40, bw - 20);
    }

    // 轻提示 Toast（置于顶部安全区内但避开右上胶囊）
    if (st.toast) {
      var tw = Math.min(ui.w - 32, 336);
      var th = 30;
      var tx = (ui.w - tw) * 0.5;
      var ty = Math.max(66, ui.topY - 36);
      rrect(ctx, tx, ty, tw, th, 15);
      ctx.fillStyle = 'rgba(26, 56, 43, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.toast.text, ui.w * 0.5, ty + th * 0.5 + 0.5, tw - 18);
    }
  }

  function drawTagPills(ctx, tags, x, y, maxW) {
    if (!tags || !tags.length) return;
    var curX = x;
    ctx.font = 'bold 9.2px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < tags.length; i++) {
      var t = String(tags[i]);
      var pw = Math.min(96, Math.ceil(ctx.measureText(t).width) + 12);
      if (curX + pw > x + maxW) break;
      var isNeg = t.indexOf('-') >= 0 || t.indexOf('↓') >= 0 || t.indexOf('坏账') >= 0;
      var isGold = t.indexOf('暗线') >= 0 || t.indexOf('x3') >= 0 || t.indexOf('✓') >= 0 || t.indexOf('检定') >= 0;
      rrect(ctx, curX, y, pw, 16, 8);
      ctx.fillStyle = isGold ? '#B86E08' : (isNeg ? 'rgba(130, 30, 22, 0.85)' : 'rgba(20, 78, 56, 0.88)');
      ctx.fill();
      ctx.strokeStyle = isGold ? '#FFD447' : 'rgba(255,248,225,0.45)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.fillText(t, curX + pw * 0.5, y + 8.5, pw - 6);
      curX += pw + 5;
    }
  }

  function drawModalCardShell(ctx, w, h, cardW, cardH, headerText, headerColor) {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.68)';
    ctx.fillRect(0, 0, w, h);

    var safeTop = AIGCUtils.Layout.ui ? AIGCUtils.Layout.ui.topY : 108;
    var safeBot = AIGCUtils.Layout.ui ? AIGCUtils.Layout.ui.bottomLimit : (h - 68);
    var availH = safeBot - safeTop;
    var finalH = Math.min(cardH, availH - 8);
    var cx = (w - cardW) * 0.5;
    var cy = safeTop + Math.max(4, (availH - finalH) * 0.5);

    rrect(ctx, cx, cy, cardW, finalH, 16);
    ctx.fillStyle = '#FFF8E7';
    ctx.fill();
    ctx.strokeStyle = '#C9985A';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 顶部标题栏
    rrect(ctx, cx + 8, cy + 8, cardW - 16, 36, 10);
    ctx.fillStyle = headerColor || '#1E4D3B';
    ctx.fill();
    ctx.strokeStyle = '#FFD447';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#FFD447';
    ctx.font = 'bold 14px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(headerText, cx + cardW * 0.5, cy + 26.5, cardW - 30);

    return { x: cx, y: cy, w: cardW, h: finalH };
  }

  function drawModalScreens(ctx, w, h, ui, st) {
    _modalRects = {};
    var cfg = AIGCUtils.Config;
    var G = AIGCUtils.Game;
    var cardW = Math.min(w - 24, 344);

    // ── 1. 剧情 / 奇遇 / 生死考弹窗（含程序化人物情绪头像 + 因果预览标签）──
    if (st.screen === 'event' && st.activeModal) {
      var modal = st.activeModal;
      var ev = modal.data;
      var isBoss = modal.kind === 'boss';
      var isStory = modal.kind === 'story';
      var hdrColor = isBoss ? '#9E1F16' : (isStory ? '#7A281A' : '#1E4D3B');
      var hdrTitle = isBoss ? ('⚡ ' + ev.badge) : (isStory ? ('★ ' + ev.badge) : ('邻里奇遇 · ' + (ev.category || '村口见闻')));

      var box = drawModalCardShell(ctx, w, h, cardW, 438, hdrTitle, hdrColor);

      // 人物头像徽章 + 标题区
      var avSize = 54;
      var avX = box.x + 14;
      var avY = box.y + 52;
      AIGCUtils.Art.drawCharacterAvatar(ctx, ev.avatarId || 'grandpa', ev.emotion || 'happy', avX, avY, avSize);

      var tx = avX + avSize + 12;
      var tMaxW = box.w - avSize - 38;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#B83224';
      ctx.font = 'bold 14.5px ' + FONT;
      ctx.fillText(ev.title, tx, avY + 16, tMaxW);

      ctx.fillStyle = '#6B4E3B';
      ctx.font = 'bold 11.2px ' + FONT;
      ctx.fillText(ev.npc, tx, avY + 38, tMaxW);

      // 剧情正文框
      var descY = avY + avSize + 10;
      var descH = 98;
      rrect(ctx, box.x + 14, descY, box.w - 28, descH, 10);
      ctx.fillStyle = '#FFFDF7';
      ctx.fill();
      ctx.strokeStyle = '#DFC49B';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#332015';
      ctx.font = '12.5px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawWrappedText(ctx, ev.desc, box.x + 24, descY + 10, box.w - 48, 19.5, 4);

      // 两个实质分化选项（每个含清晰因果预览标签！）
      var optH = 82;
      var optAY = descY + descH + 12;
      var optBY = optAY + optH + 10;

      var btnA = { x: box.x + 14, y: optAY, w: box.w - 28, h: optH };
      var btnB = { x: box.x + 14, y: optBY, w: box.w - 28, h: optH };

      drawChoiceCard(ctx, btnA, ev.optA, '#D94B2B', '#A62816', '#FFD447');
      drawChoiceCard(ctx, btnB, ev.optB, '#2A7357', '#194A36', '#9CE0C0');

      _modalRects.event_a = btnA;
      _modalRects.event_b = btnB;
      return;
    }

    // ── 2. 泛黄蓝皮赊账本弹窗 ───────────────────────────────────────────────
    if (st.screen === 'ledger') {
      var lBox = drawModalCardShell(ctx, w, h, cardW, 470, '泛黄蓝皮赊账本 · 识人重情', '#1E436E');
      var curY = lBox.y + 52;

      // 顶部汇总条
      rrect(ctx, lBox.x + 14, curY, lBox.w - 28, 28, 8);
      ctx.fillStyle = '#EBF3FA';
      ctx.fill();
      ctx.strokeStyle = '#9BB8D9';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#1E3C5C';
      ctx.font = 'bold 10.8px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        '暖心接济 ' + st.ledgerKindness + ' 次 · 已还账 ' + st.goodCreditsRepaid + ' 笔 · 识破老赖 ' + st.scammersRejected + ' 人',
        lBox.x + lBox.w * 0.5, curY + 14.5, lBox.w - 36
      );
      curY += 36;

      // 今日赊账请求区
      if (st.pendingCreditOffer) {
        var ofr = st.pendingCreditOffer;
        var reqH = 166;
        rrect(ctx, lBox.x + 14, curY, lBox.w - 28, reqH, 11);
        ctx.fillStyle = '#FFFDF5';
        ctx.fill();
        ctx.strokeStyle = '#C9985A';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        AIGCUtils.Art.drawCharacterAvatar(ctx, ofr.avatarId, ofr.emotion, lBox.x + 22, curY + 10, 46);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#2D1C12';
        ctx.font = 'bold 13px ' + FONT;
        ctx.fillText(ofr.name + ' · 求赊 ¥' + ofr.amount, lBox.x + 76, curY + 22, lBox.w - 102);
        ctx.fillStyle = '#B85A14';
        ctx.font = 'bold 10px ' + FONT;
        ctx.fillText('承诺 ' + ofr.repayDays + ' 天后结清', lBox.x + 76, curY + 42);

        ctx.fillStyle = '#3B281B';
        ctx.font = '11px ' + FONT;
        ctx.textBaseline = 'top';
        drawWrappedText(ctx, ofr.quote, lBox.x + 22, curY + 62, lBox.w - 44, 15.5, 2);

        ctx.fillStyle = '#1E5B8A';
        ctx.font = 'bold 10px ' + FONT;
        drawWrappedText(ctx, ofr.clue, lBox.x + 22, curY + 96, lBox.w - 44, 14, 2);

        var half = Math.floor((lBox.w - 50) / 2);
        var approveBtn = { x: lBox.x + 22, y: curY + reqH - 36, w: half, h: 30 };
        var rejectBtn = { x: lBox.x + 28 + half, y: curY + reqH - 36, w: lBox.w - 50 - half, h: 30 };
        drawButton(ctx, approveBtn, {
          bgTop: '#2B7D59', bgBot: '#1B543B', borderColor: '#9CE0C0',
          text: '爽快记账(-¥' + ofr.amount + ')', fontSize: 10.5, radius: 8, flat: true
        }, st);
        drawButton(ctx, rejectBtn, {
          bgTop: '#C94432', bgBot: '#8F2316', borderColor: '#FFD447',
          text: '火眼婉拒现结', fontSize: 10.5, radius: 8, flat: true
        }, st);
        _modalRects.ledger_approve = approveBtn;
        _modalRects.ledger_reject = rejectBtn;
        curY += reqH + 10;
      } else {
        rrect(ctx, lBox.x + 14, curY, lBox.w - 28, 52, 10);
        ctx.fillStyle = '#FFFDF5';
        ctx.fill();
        ctx.strokeStyle = '#DFC49B';
        ctx.stroke();
        ctx.fillStyle = '#7A5B47';
        ctx.font = 'bold 11.5px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('今日暂无新的赊账请求 · 留意乡亲上门', lBox.x + lBox.w * 0.5, curY + 26);
        curY += 62;
      }

      // 账目记录列表
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#2D1C12';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText('蓝皮本近期记录（厚道乡亲除夕还会登门报恩）：', lBox.x + 16, curY + 6);
      curY += 18;

      var listH = lBox.y + lBox.h - curY - 52;
      rrect(ctx, lBox.x + 14, curY, lBox.w - 28, Math.max(54, listH), 10);
      ctx.fillStyle = '#FFFDF5';
      ctx.fill();
      ctx.strokeStyle = '#DFC49B';
      ctx.stroke();

      var entries = st.creditLedger || [];
      if (entries.length === 0) {
        ctx.fillStyle = '#8C7460';
        ctx.font = '11px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('账页尚空，遇到厚道乡亲可酌情记账结缘', lBox.x + lBox.w * 0.5, curY + 32);
      } else {
        var maxShow = Math.min(entries.length, Math.max(2, Math.floor((listH - 8) / 26)));
        for (var ei = 0; ei < maxShow; ei++) {
          var rec = entries[entries.length - 1 - ei];
          var ry = curY + 15 + ei * 25;
          ctx.textAlign = 'left';
          ctx.fillStyle = '#2D1C12';
          ctx.font = 'bold 10.8px ' + FONT;
          ctx.fillText(rec.name + ' · 赊¥' + rec.amount, lBox.x + 24, ry);

          ctx.textAlign = 'right';
          var stTxt = rec.status === 'repaid' ? ('已还 +¥' + rec.repayAmount + ' ✓') : (rec.status === 'defaulted' ? '赖账呆账 ✗' : ('第' + rec.dueDay + '天到期'));
          ctx.fillStyle = rec.status === 'repaid' ? '#1E9E63' : (rec.status === 'defaulted' ? '#D93829' : '#B86214');
          ctx.font = 'bold 10.5px ' + FONT;
          ctx.fillText(stTxt, lBox.x + lBox.w - 24, ry);
        }
      }

      var closeL = { x: lBox.x + 16, y: lBox.y + lBox.h - 44, w: lBox.w - 32, h: 34 };
      drawButton(ctx, closeL, {
        bgTop: '#2E6F56', bgBot: '#1B4736', borderColor: '#D8B98A',
        text: '合上赊账本', fontSize: 12.5, radius: 10
      }, st);
      _modalRects.ledger_close = closeL;
      return;
    }

    // ── 3. 图鉴 / 秘方 / 6大结局墙弹窗（跨局持久化）─────────────────────────
    if (st.screen === 'codex') {
      var cBox = drawModalCardShell(ctx, w, h, cardW, 480, '怀旧图鉴 · 秘方与结局墙', '#6E3C1A');
      var save = G.getSaveData() || {};
      var tabY = cBox.y + 52;
      var tabW = Math.floor((cBox.w - 36) / 3);
      var tabs = [
        { id: 'snacks', label: '零食图鉴' },
        { id: 'recipes', label: '掌柜秘方' },
        { id: 'endings', label: '结局墙' }
      ];
      for (var ti = 0; ti < tabs.length; ti++) {
        var tr = { x: cBox.x + 14 + ti * (tabW + 4), y: tabY, w: tabW, h: 30 };
        var active = st.codexTab === tabs[ti].id;
        drawButton(ctx, tr, {
          bgTop: active ? '#D94B2B' : '#DFC79C',
          bgBot: active ? '#A62816' : '#C9AC79',
          borderColor: active ? '#FFD447' : '#B3905A',
          textColor: active ? '#FFFDF5' : '#4A2C18',
          text: tabs[ti].label,
          fontSize: 11.2,
          radius: 8,
          flat: true
        }, st);
        _modalRects['codex_tab_' + tabs[ti].id] = tr;
      }

      var bodyY = tabY + 38;
      var bodyH = cBox.y + cBox.h - bodyY - 50;

      if (st.codexTab === 'snacks') {
        var items = cfg.ITEMS;
        var rowH = Math.floor(bodyH / 6);
        for (var si = 0; si < items.length; si++) {
          var it = items[si];
          var ry2 = bodyY + si * rowH;
          var stat = (save.itemStats && save.itemStats[it.id]) ? save.itemStats[it.id] : { sold: 0, maxPrice: 0 };
          rrect(ctx, cBox.x + 14, ry2, cBox.w - 28, rowH - 5, 8);
          ctx.fillStyle = '#FFFDF5';
          ctx.fill();
          ctx.strokeStyle = '#DFC49B';
          ctx.stroke();

          var icS = Math.min(34, rowH - 12);
          AIGCUtils.Art.drawItemIcon(ctx, it.id, cBox.x + 20, ry2 + (rowH - 5 - icS) * 0.5, icS);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#2D1C12';
          ctx.font = 'bold 11.2px ' + FONT;
          ctx.fillText(it.name, cBox.x + 26 + icS, ry2 + 13);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#B84A39';
          ctx.font = 'bold 10px ' + FONT;
          ctx.fillText('累计卖' + stat.sold + ' · 最高¥' + stat.maxPrice, cBox.x + cBox.w - 22, ry2 + 13);

          ctx.textAlign = 'left';
          ctx.fillStyle = '#7A5B47';
          ctx.font = '9.5px ' + FONT;
          ctx.fillText(it.insiderTip, cBox.x + 26 + icS, ry2 + rowH - 15, cBox.w - 52 - icS);
        }
      } else if (st.codexTab === 'recipes') {
        var recs = cfg.RECIPES_CODEX || [];
        var rRowH = Math.floor(bodyH / 8);
        for (var ri = 0; ri < recs.length; ri++) {
          var rObj = recs[ri];
          var unlocked = !!(save.unlockedRecipes && save.unlockedRecipes[rObj.id]);
          var ry3 = bodyY + ri * rRowH;
          rrect(ctx, cBox.x + 14, ry3, cBox.w - 28, rRowH - 4, 7);
          ctx.fillStyle = unlocked ? '#F1FAF4' : '#F2ECE1';
          ctx.fill();
          ctx.strokeStyle = unlocked ? '#5CB88A' : '#D5C4AC';
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = unlocked ? '#1E4D3B' : '#8C7A68';
          ctx.font = 'bold 10.5px ' + FONT;
          ctx.fillText((unlocked ? '✓ ' : '🔒 ') + rObj.name, cBox.x + 22, ry3 + 12, 130);

          ctx.fillStyle = unlocked ? '#3B281B' : '#9B8B7A';
          ctx.font = '9.3px ' + FONT;
          ctx.fillText(unlocked ? rObj.desc : '在经营奇遇或行情操作中解锁', cBox.x + 22, ry3 + rRowH - 13, cBox.w - 44);
        }
      } else {
        var ends = cfg.ENDINGS || [];
        var eRowH = Math.floor(bodyH / 6);
        for (var ei2 = 0; ei2 < ends.length; ei2++) {
          var en = ends[ei2];
          var got = !!(save.unlockedEndings && save.unlockedEndings[en.id]);
          var ry4 = bodyY + ei2 * eRowH;
          rrect(ctx, cBox.x + 14, ry4, cBox.w - 28, eRowH - 5, 8);
          ctx.fillStyle = got ? '#FFF8DC' : '#F2ECE1';
          ctx.fill();
          ctx.strokeStyle = got ? '#D48806' : '#D5C4AC';
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = got ? '#A62816' : '#7A6B5D';
          ctx.font = 'bold 11px ' + FONT;
          ctx.fillText((got ? '★ ' : '🔒 ') + en.name + '（' + en.rank + '）', cBox.x + 22, ry4 + 14, cBox.w - 46);
          ctx.fillStyle = got ? '#4A2C18' : '#8C7A68';
          ctx.font = '9.4px ' + FONT;
          ctx.fillText(got ? en.title + ' · ' + en.badge : ('条件：' + en.unlockHint), cBox.x + 22, ry4 + eRowH - 16, cBox.w - 46);
        }
      }

      var closeC = { x: cBox.x + 16, y: cBox.y + cBox.h - 42, w: cBox.w - 32, h: 34 };
      drawButton(ctx, closeC, {
        bgTop: '#2E6F56', bgBot: '#1B4736', borderColor: '#D8B98A',
        text: '返回柜台', fontSize: 12.5, radius: 10
      }, st);
      _modalRects.codex_close = closeC;
      return;
    }

    // ── 4. 节日大卖日结算（激励点位4 + 延迟0.8s继续按钮）───────────────────
    if (st.screen === 'festival_settle') {
      var dayInfo = cfg.DAYS[Math.max(0, Math.min(cfg.TOTAL_DAYS - 1, st.day - 1))];
      var fBox = drawModalCardShell(ctx, w, h, cardW, 290, '🎉 ' + dayInfo.label + ' · 爆单结算', '#B8291E');

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#5A331E';
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText('今日大卖日实收营业额', fBox.x + fBox.w * 0.5, fBox.y + 78);

      ctx.fillStyle = '#D93829';
      ctx.font = 'bold 34px ' + FONT;
      ctx.fillText('+¥' + st.dayRevenue, fBox.x + fBox.w * 0.5, fBox.y + 116);

      var doubleBtn = { x: fBox.x + 18, y: fBox.y + 158, w: fBox.w - 36, h: 52 };
      drawButton(ctx, doubleBtn, {
        bgTop: '#FF8A2B', bgBot: '#D44812', borderColor: '#FFD447', borderWidth: 1.8,
        text: '▶ 营业额双倍领取',
        subText: '再领 +¥' + Math.max(180, st.dayRevenue) + '，加速冲刺高阶门面！',
        fontSize: 13.5, subSize: 9.8, radius: 11
      }, st);

      var ready = st.modalElapsed >= 0.8;
      var skipBtn = { x: fBox.x + 36, y: fBox.y + 224, w: fBox.w - 72, h: 38 };
      drawButton(ctx, skipBtn, {
        bgTop: ready ? '#E5D3B3' : '#DCD4C8',
        bgBot: ready ? '#D2BA90' : '#CBC2B4',
        borderColor: '#B89B6E',
        textColor: ready ? '#4A2C18' : '#968A7B',
        text: ready ? '直接进入下一天' : '请稍候…',
        fontSize: 12, radius: 10, flat: true
      }, st);

      _modalRects.fest_double = doubleBtn;
      _modalRects.fest_skip = skipBtn;
      return;
    }

    // ── 5. 资金见底急救弹窗（激励点位2 + 延迟0.8s免费周转）──────────────────
    if (st.screen === 'low_funds') {
      var lfBox = drawModalCardShell(ctx, w, h, cardW, 290, '流动金见底 · 邻里救急通道', '#8C3B1A');
      ctx.fillStyle = '#3B2518';
      ctx.font = '12.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawWrappedText(ctx, '柜台空了、流动金也见底啦！可以叫镇批发部免息补货车直接装满货，或先向老街坊借 80 币周转。', lfBox.x + 22, lfBox.y + 62, lfBox.w - 44, 20, 3);

      var trkBtn = { x: lfBox.x + 18, y: lfBox.y + 150, w: lfBox.w - 36, h: 52 };
      drawButton(ctx, trkBtn, {
        bgTop: '#288563', bgBot: '#18543E', borderColor: '#FFD447', borderWidth: 1.6,
        text: '▶ 呼叫免息救急补货车',
        subText: '送 10 件热门爆品 + 160 流动金 + 25 精力',
        fontSize: 13, subSize: 9.8, radius: 11
      }, st);

      var readyLf = st.modalElapsed >= 0.8;
      var freeBtn = { x: lfBox.x + 30, y: lfBox.y + 218, w: lfBox.w - 60, h: 38 };
      drawButton(ctx, freeBtn, {
        bgTop: readyLf ? '#E5D3B3' : '#DCD4C8',
        bgBot: readyLf ? '#D2BA90' : '#CBC2B4',
        borderColor: '#B89B6E',
        textColor: readyLf ? '#4A2C18' : '#968A7B',
        text: readyLf ? '免费领老街坊周转 ¥80' : '请稍候…',
        fontSize: 11.8, radius: 10, flat: true
      }, st);

      _modalRects.lf_truck = trkBtn;
      _modalRects.lf_skip = freeBtn;
      return;
    }

    // ── 6. 老板精力耗尽进村卫生室弹窗 ──────────────────────────────────────
    if (st.screen === 'clinic') {
      var clBox = drawModalCardShell(ctx, w, h, cardW, 294, '精力见底 · 村卫生室休整', '#A62816');
      ctx.fillStyle = '#3B2518';
      ctx.font = '12.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawWrappedText(ctx, '连轴转搬货把腰累直不起啦！村卫生室赤脚医生劝你歇一歇，挂瓶葡萄糖马上生龙活虎。', clBox.x + 22, clBox.y + 62, clBox.w - 44, 20, 3);

      var clTruck = { x: clBox.x + 18, y: clBox.y + 150, w: clBox.w - 36, h: 52 };
      drawButton(ctx, clTruck, {
        bgTop: '#288563', bgBot: '#18543E', borderColor: '#FFD447',
        text: '▶ 叫补货车顺带歇息回精力',
        subText: '免诊费！恢复精力+25 并送 10 件热门货+160币',
        fontSize: 12.5, subSize: 9.5, radius: 11
      }, st);

      var readyCl = st.modalElapsed >= 0.8;
      var clSkip = { x: clBox.x + 26, y: clBox.y + 218, w: clBox.w - 52, h: 38 };
      drawButton(ctx, clSkip, {
        bgTop: readyCl ? '#E5D3B3' : '#DCD4C8',
        bgBot: readyCl ? '#D2BA90' : '#CBC2B4',
        borderColor: '#B89B6E',
        textColor: readyCl ? '#4A2C18' : '#968A7B',
        text: readyCl ? '花 ¥120 挂盐水回满精力' : '请稍候…',
        fontSize: 11.8, radius: 10, flat: true
      }, st);

      _modalRects.clinic_truck = clTruck;
      _modalRects.clinic_skip = clSkip;
      return;
    }

    // ── 7. 除夕发家致富人生战报卡（高传播度结局 + 3条暗线因果回顾）──────────
    if (st.screen === 'final_report') {
      var en = st.evaluatedEnding || cfg.ENDINGS[cfg.ENDINGS.length - 1];
      var rBox = drawModalCardShell(ctx, w, h, cardW, 520, '🎊 除夕发家致富人生战报卡', '#9E1F16');

      // 结局荣誉横幅
      var banY = rBox.y + 50;
      rrect(ctx, rBox.x + 12, banY, rBox.w - 24, 82, 12);
      var bgG = ctx.createLinearGradient(rBox.x, banY, rBox.x, banY + 82);
      bgG.addColorStop(0, en.bgTop || '#7A2018');
      bgG.addColorStop(1, en.bgBot || '#2D0D09');
      ctx.fillStyle = bgG;
      ctx.fill();
      ctx.strokeStyle = en.accent || '#FFD447';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = en.accent || '#FFD447';
      ctx.font = 'bold 10.5px ' + FONT;
      ctx.fillText(en.rank + ' · 击败全城 ' + en.beat + '% 掌柜', rBox.x + rBox.w * 0.5, banY + 17);

      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 19px ' + FONT;
      ctx.fillText('【' + en.name + '】', rBox.x + rBox.w * 0.5, banY + 42, rBox.w - 40);

      ctx.fillStyle = '#FFE49E';
      ctx.font = 'bold 11px ' + FONT;
      ctx.fillText('专属称号：' + en.title + ' · ' + st.tier.name, rBox.x + rBox.w * 0.5, banY + 66, rBox.w - 36);

      // 四维总评卡片
      var stY = banY + 90;
      var colW = Math.floor((rBox.w - 36) / 4);
      var metrics = [
        { k: '总营业额', v: '¥' + st.totalRevenue, c: '#D93829' },
        { k: '店铺阶位', v: st.tier.level + '阶', c: '#B86214' },
        { k: '口碑声誉', v: String(st.reputation), c: '#1E6CA8' },
        { k: '良心人情', v: String(st.conscience), c: '#1E8A56' }
      ];
      for (var mi = 0; mi < 4; mi++) {
        var mx = rBox.x + 12 + mi * (colW + 4);
        rrect(ctx, mx, stY, colW, 46, 8);
        ctx.fillStyle = '#FFFDF5';
        ctx.fill();
        ctx.strokeStyle = '#DFC49B';
        ctx.stroke();
        ctx.fillStyle = '#7A5B47';
        ctx.font = 'bold 9.5px ' + FONT;
        ctx.fillText(metrics[mi].k, mx + colW * 0.5, stY + 14);
        ctx.fillStyle = metrics[mi].c;
        ctx.font = 'bold 12.5px ' + FONT;
        ctx.fillText(metrics[mi].v, mx + colW * 0.5, stY + 33, colW - 6);
      }

      // 3 条回旋镖暗线因果回顾框
      var arcY = stY + 54;
      var arcH = 96;
      rrect(ctx, rBox.x + 12, arcY, rBox.w - 24, arcH, 10);
      ctx.fillStyle = '#FFFDF5';
      ctx.fill();
      ctx.strokeStyle = '#DFC49B';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#5A331E';
      ctx.font = 'bold 10.5px ' + FONT;
      ctx.fillText('回旋镖暗线因果回顾：', rBox.x + 20, arcY + 15);

      var recap = st.finalArcRecap || [];
      for (var ri2 = 0; ri2 < Math.min(3, recap.length); ri2++) {
        ctx.fillStyle = recap[ri2].ok ? '#1A7A4C' : '#8A7360';
        ctx.font = (recap[ri2].ok ? 'bold ' : '') + '10px ' + FONT;
        ctx.fillText((ri2 + 1) + '. ' + recap[ri2].text, rBox.x + 20, arcY + 36 + ri2 * 22, rBox.w - 40);
      }

      // 结局感言（完整展示不截断）
      var sumY = arcY + arcH + 8;
      ctx.fillStyle = '#4A2C18';
      ctx.font = '10.5px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawWrappedText(ctx, en.summary, rBox.x + 16, sumY, rBox.w - 32, 15.5, 3);

      // 底部按钮群
      var btnY1 = rBox.y + rBox.h - 142;
      var doubleFinal = { x: rBox.x + 14, y: btnY1, w: rBox.w - 28, h: 42 };
      drawButton(ctx, doubleFinal, {
        bgTop: st.doubleClaimedFinal ? '#6A7B73' : '#FF8A2B',
        bgBot: st.doubleClaimedFinal ? '#4C5B54' : '#D44812',
        borderColor: '#FFD447',
        text: st.doubleClaimedFinal ? '终局双倍营业额已领取 ✓' : '▶ 除夕营业额双倍领取',
        fontSize: 12.5, radius: 10
      }, st);

      var btnY2 = btnY1 + 48;
      var halfW = Math.floor((rBox.w - 34) / 2);
      var recBtn = { x: rBox.x + 14, y: btnY2, w: halfW, h: 36 };
      var shrBtn = { x: rBox.x + 20 + halfW, y: btnY2, w: rBox.w - 34 - halfW, h: 36 };
      drawButton(ctx, recBtn, { bgTop: '#2E7D5B', bgBot: '#1B523B', borderColor: '#9CE0C0', text: '晒高光视频', fontSize: 11.5, radius: 9 }, st);
      drawButton(ctx, shrBtn, { bgTop: '#D94B2B', bgBot: '#9E2616', borderColor: '#FFD447', text: '转发战报', fontSize: 11.5, radius: 9 }, st);

      var btnY3 = btnY2 + 44;
      var scBtn = { x: rBox.x + 14, y: btnY3, w: halfW, h: 36 };
      var agBtn = { x: rBox.x + 20 + halfW, y: btnY3, w: rBox.w - 34 - halfW, h: 36 };
      drawButton(ctx, scBtn, { bgTop: '#2B629E', bgBot: '#1B3F6B', borderColor: '#9AC6F0', text: '加桌面领礼包', fontSize: 11.2, radius: 9 }, st);
      drawButton(ctx, agBtn, { bgTop: '#B87616', bgBot: '#7A4A08', borderColor: '#FFD447', text: '二刷冲神话', fontSize: 11.5, radius: 9 }, st);

      _modalRects.rep_double = doubleFinal;
      _modalRects.rep_record = recBtn;
      _modalRects.rep_share = shrBtn;
      _modalRects.rep_shortcut = scBtn;
      _modalRects.rep_again = agBtn;
      return;
    }

    // ── 8. 暂停菜单 ────────────────────────────────────────────────────────
    if (st.screen === 'paused') {
      var pBox = drawModalCardShell(ctx, w, h, cardW, 338, '暂停一下 · 盘盘货架', '#1E4D3B');
      var bW = pBox.w - 40;
      var bx = pBox.x + 20;
      var by0 = pBox.y + 60;
      var itemsP = [
        { k: 'pause_resume', t: '继续经营', top: '#2E7D5B', bot: '#1B523B' },
        { k: 'pause_levels', t: '25天节点日历', top: '#2B629E', bot: '#1B3F6B' },
        { k: 'pause_share', t: '分享战绩给好友', top: '#D95B2B', bot: '#9E3412' },
        { k: 'pause_restart', t: '重新开张（保留图鉴）', top: '#8A5230', bot: '#5A331E' },
        { k: 'pause_home', t: '回到店门口首页', top: '#6B5B50', bot: '#4A3E36' }
      ];
      for (var pi = 0; pi < itemsP.length; pi++) {
        var r = { x: bx, y: by0 + pi * 52, w: bW, h: 42 };
        drawButton(ctx, r, { bgTop: itemsP[pi].top, bgBot: itemsP[pi].bot, borderColor: '#FFD447', text: itemsP[pi].t, fontSize: 13, radius: 10 }, st);
        _modalRects[itemsP[pi].k] = r;
      }
      return;
    }

    // ── 9. 25天节点日历选关 ────────────────────────────────────────────────
    if (st.screen === 'levels') {
      var lvBox = drawModalCardShell(ctx, w, h, cardW, 404, '25天乡镇经营节点日历', '#1E4D3B');
      var save2 = G.getSaveData() || { unlockedDay: 1 };
      var cols = 5;
      var gap = 6;
      var cellW = Math.floor((lvBox.w - 28 - gap * (cols - 1)) / cols);
      var cellH = 48;
      var startY = lvBox.y + 56;

      for (var d = 1; d <= cfg.TOTAL_DAYS; d++) {
        var col = (d - 1) % cols;
        var row = Math.floor((d - 1) / cols);
        var cr = { x: lvBox.x + 14 + col * (cellW + gap), y: startY + row * (cellH + gap), w: cellW, h: cellH };
        var unlocked2 = d <= (save2.unlockedDay || 1);
        var dInfo = cfg.DAYS[d - 1];
        drawButton(ctx, cr, {
          bgTop: !unlocked2 ? '#C9BFB0' : (dInfo.isBoss ? '#B8291E' : (dInfo.isFestival ? '#E06B26' : '#2E6F56')),
          bgBot: !unlocked2 ? '#A89D8D' : (dInfo.isBoss ? '#7A1610' : (dInfo.isFestival ? '#A84212' : '#1A4535')),
          borderColor: d === st.day ? '#FFD447' : '#D8B98A',
          textColor: unlocked2 ? '#FFFDF5' : '#6B6257',
          text: 'D' + d,
          subText: dInfo.isBoss ? '生死考' : (dInfo.isFestival ? '大卖' : '平常'),
          fontSize: 12, subSize: 8.5, radius: 8, flat: true
        }, st);
        _modalRects['day_' + d] = cr;
      }

      var backR = { x: lvBox.x + 20, y: lvBox.y + lvBox.h - 46, w: lvBox.w - 40, h: 36 };
      drawButton(ctx, backR, { bgTop: '#8A5230', bgBot: '#5A331E', borderColor: '#FFD447', text: '返回暂停菜单', fontSize: 12.5, radius: 10 }, st);
      _modalRects.levels_back = backR;
      return;
    }

    // ── 10. 首页弹窗 ───────────────────────────────────────────────────────
    if (st.screen === 'home') {
      var hBox = drawModalCardShell(ctx, w, h, cardW, 380, '村口小卖部：怀旧老板梦', '#1E4D3B');
      var saveH = G.getSaveData() || {};
      var endCnt = Object.keys(saveH.unlockedEndings || {}).length;
      var recCnt = Object.keys(saveH.unlockedRecipes || {}).length;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#5A331E';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText('25天90年代怀旧经营 · 3条回旋镖暗线 · 5阶店铺', hBox.x + hBox.w * 0.5, hBox.y + 68, hBox.w - 24);
      ctx.fillStyle = '#B84A39';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText('最高营业额 ¥' + (saveH.bestRevenue || 0) + ' · 结局 ' + endCnt + '/6 · 秘方 ' + recCnt + '/8', hBox.x + hBox.w * 0.5, hBox.y + 94);

      var b1 = { x: hBox.x + 20, y: hBox.y + 122, w: hBox.w - 40, h: 48 };
      var b2 = { x: hBox.x + 20, y: hBox.y + 182, w: hBox.w - 40, h: 42 };
      var b3 = { x: hBox.x + 20, y: hBox.y + 234, w: hBox.w - 40, h: 42 };
      var b4 = { x: hBox.x + 20, y: hBox.y + 286, w: hBox.w - 40, h: 42 };
      drawButton(ctx, b1, { bgTop: '#E04B2D', bgBot: '#A62816', borderColor: '#FFD447', text: '继续开店经营', fontSize: 14.5, radius: 11 }, st);
      drawButton(ctx, b2, { bgTop: '#2E7D5B', bgBot: '#1B523B', borderColor: '#9CE0C0', text: '全新一局（保留图鉴）', fontSize: 12.5, radius: 10 }, st);
      drawButton(ctx, b3, { bgTop: '#2B629E', bgBot: '#1B3F6B', borderColor: '#9AC6F0', text: '添加到桌面（回访领礼包）', fontSize: 12, radius: 10 }, st);
      drawButton(ctx, b4, { bgTop: '#B87616', bgBot: '#7A4A08', borderColor: '#FFD447', text: '分享小店给好友', fontSize: 12, radius: 10 }, st);
      _modalRects.home_play = b1;
      _modalRects.home_restart = b2;
      _modalRects.home_shortcut = b3;
      _modalRects.home_share = b4;
      return;
    }

    // ── 11. 本地 H5 激励预览确认层（右上 × 取消严格不发奖）───────────────────
    if (st.screen === 'reward_preview') {
      var rCtx = G.getRewardCtx();
      var rpBox = drawModalCardShell(ctx, w, h, cardW, 260, '▶ ' + (rCtx ? rCtx.title : '专属助力'), '#1E4D3B');

      // 右上角 × 取消按钮
      var xBtn = { x: rpBox.x + rpBox.w - 38, y: rpBox.y + 10, w: 28, h: 28 };
      rrect(ctx, xBtn.x, xBtn.y, xBtn.w, xBtn.h, 14);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fill();
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×', xBtn.x + 14, xBtn.y + 14.5);

      ctx.fillStyle = '#3B2518';
      ctx.font = '13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawWrappedText(ctx, rCtx ? rCtx.desc : '', rpBox.x + 22, rpBox.y + 66, rpBox.w - 44, 21, 3);

      var okBtn = { x: rpBox.x + 22, y: rpBox.y + 148, w: rpBox.w - 44, h: 46 };
      var noBtn = { x: rpBox.x + 48, y: rpBox.y + 206, w: rpBox.w - 96, h: 36 };
      drawButton(ctx, okBtn, { bgTop: '#FF8A2B', bgBot: '#D44812', borderColor: '#FFD447', text: '▶ 立即领取本项助力', fontSize: 13.5, radius: 10 }, st);
      drawButton(ctx, noBtn, { bgTop: '#E5D3B3', bgBot: '#D2BA90', borderColor: '#B89B6E', textColor: '#5A331E', text: '暂不领取（取消）', fontSize: 11.5, radius: 9, flat: true }, st);

      _modalRects.rp_confirm = okBtn;
      _modalRects.rp_cancel = noBtn;
      _modalRects.rp_close_x = xBtn;
      return;
    }

    // ── 12. 沉浸式启动画面预览（底部 ≥25% 纯净墨绿留白，0 进度条 0 禁词）────
    if (st.screen === 'splash') {
      var spSky = ctx.createLinearGradient(0, 0, 0, h);
      spSky.addColorStop(0, '#F0B660');
      spSky.addColorStop(0.55, '#FDEAC1');
      spSky.addColorStop(0.72, '#1E4D3B');
      spSky.addColorStop(1, '#102B21');
      ctx.fillStyle = spSky;
      ctx.fillRect(0, 0, w, h);

      var plW = Math.min(w - 56, 300);
      var plX = (w - plW) * 0.5;
      rrect(ctx, plX, h * 0.13, plW, 82, 16);
      ctx.fillStyle = '#194534';
      ctx.fill();
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFD447';
      ctx.font = 'bold 28px ' + FONT;
      ctx.fillText('村口小卖部', w * 0.5, h * 0.13 + 31);
      ctx.fillStyle = '#FFF8E7';
      ctx.font = 'bold 14px ' + FONT;
      ctx.fillText('— 怀 旧 老 板 梦 —', w * 0.5, h * 0.13 + 61);

      var cabW = Math.min(w - 64, 290);
      var cabH = 220;
      var cabX = (w - cabW) * 0.5;
      var cabY = h * 0.28;
      rrect(ctx, cabX, cabY, cabW, cabH, 16);
      ctx.fillStyle = '#FFFDF5';
      ctx.fill();
      ctx.strokeStyle = '#8A5230';
      ctx.lineWidth = 4;
      ctx.stroke();

      // 红白雨棚顶部
      var stC = 8;
      var swC = cabW / stC;
      for (var c = 0; c < stC; c++) {
        ctx.fillStyle = c % 2 === 0 ? '#D93829' : '#FFF8E7';
        ctx.fillRect(cabX + c * swC, cabY - 12, swC + 0.5, 22);
      }

      var ic = 62;
      var gx = (cabW - ic * 3) / 4;
      for (var n = 0; n < 6; n++) {
        var col2 = n % 3;
        var row2 = Math.floor(n / 3);
        AIGCUtils.Art.drawItemIcon(ctx, cfg.ITEMS[n].id, cabX + gx + col2 * (ic + gx), cabY + 34 + row2 * (ic + 20), ic);
      }
      // 底部 25% 纯净深绿渐变留白，无任何进度条或文案
      _modalRects.splash_enter = { x: 0, y: 0, w: w, h: h };
    }
  }

  function drawChoiceCard(ctx, rect, opt, bgTop, bgBot, borderCol) {
    rrect(ctx, rect.x, rect.y + 2, rect.w, rect.h, 11);
    ctx.fillStyle = 'rgba(45, 28, 18, 0.25)';
    ctx.fill();

    rrect(ctx, rect.x, rect.y, rect.w, rect.h, 11);
    var g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    g.addColorStop(0, bgTop);
    g.addColorStop(1, bgBot);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFDF5';
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.fillText(opt.label, rect.x + 12, rect.y + 20, rect.w - 24);

    ctx.fillStyle = 'rgba(255, 248, 225, 0.9)';
    ctx.font = '10.8px ' + FONT;
    ctx.fillText(opt.sub || '', rect.x + 12, rect.y + 40, rect.w - 24);

    drawTagPills(ctx, opt.tags, rect.x + 12, rect.y + 56, rect.w - 24);
  }

  function draw2DScene(ctx, w, h, st) {
    var ui = AIGCUtils.Layout.ui;
    if (st.screen === 'splash') {
      drawModalScreens(ctx, w, h, ui, st);
      return;
    }

    ctx.save();
    if (st.shakeTimer > 0 && st.screen === 'playing') {
      var mag = (st.shakeIntensity || 3) * (st.shakeTimer / 0.16);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    AIGCUtils.Art.drawShopBackdrop(ctx, w, h, st, ui.stageRect);
    drawTopHud(ctx, ui, st);
    drawStageOverlays(ctx, ui, st);
    drawBroadcastBar(ctx, ui, st);
    drawGoodsGrid(ctx, ui, st);
    drawUtilityAndCta(ctx, ui, st);
    drawEffects(ctx, ui, st);
    ctx.restore();

    drawModalScreens(ctx, w, h, ui, st);
  }

  function renderFrame(gl) {
    var canvas = window.canvas;
    if (!canvas) return;
    var physW = canvas.width || 1;
    var physH = canvas.height || 1;
    var logW = AIGCUtils.Layout.w || physW;
    var logH = AIGCUtils.Layout.h || physH;
    var dpr = physW / Math.max(1, logW);

    AIGCUtils.Layout.compute();

    var nowMs = AIGCUtils._now ? AIGCUtils._now() : Date.now();
    var dt = _lastTimeMs ? (nowMs - _lastTimeMs) / 1000 : 0.016;
    _lastTimeMs = nowMs;

    AIGCUtils.Game.update(dt);

    if (!ensureOffscreen(physW, physH)) return;
    if (!ensureGlResources(gl)) return;

    _offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    _offCtx.clearRect(0, 0, logW, logH);
    draw2DScene(_offCtx, logW, logH, AIGCUtils.Game.getState());

    gl.viewport(0, 0, physW, physH);
    gl.useProgram(_glProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    var posLoc = gl.getAttribLocation(_glProg, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, _offCanvas);
    var texLoc = gl.getUniformLocation(_glProg, 'u_tex');
    gl.uniform1i(texLoc, 0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function installMainClearHook() {
    function tryHook() {
      if (!window.canvas) return false;
      var gl = null;
      try { gl = window.canvas.getContext('webgl'); } catch (e) {}
      if (!gl) return false;
      if (gl.__villageShopHooked) return true;
      var origClear = gl.clear.bind(gl);
      var rendering = false;
      var hookedClear = function (mask) {
        origClear(mask);
        if (mask !== gl.COLOR_BUFFER_BIT || rendering) return;
        rendering = true;
        try { renderFrame(gl); } finally { rendering = false; }
      };
      try { gl.clear = hookedClear; } catch (e) {}
      if (gl.clear !== hookedClear) {
        console.error('[Render] 主画布清屏挂接失败');
        return true;
      }
      gl.__villageShopHooked = true;
      return true;
    }

    if (!tryHook()) {
      var retry = function () {
        if (!tryHook()) requestAnimationFrame(retry);
      };
      requestAnimationFrame(retry);
    }
  }

  AIGCUtils.Render = {
    getModalRects: function () { return _modalRects; }
  };

  AIGCUtils.Game.init();
  installMainClearHook();
})();
