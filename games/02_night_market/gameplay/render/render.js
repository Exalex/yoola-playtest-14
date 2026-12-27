/* Night Market Offscreen 2D Canvas -> WebGL Fullscreen Presenter (4D HUD, Portraits, Codex & Life Battle Report) */
(function () {
  var NM = window.NM = window.NM || {};

  var _offCanvas = null;
  var _offCtx = null;
  var _glProg = null;
  var _glBuf = null;
  var _glTex = null;
  var _glReady = false;
  var _initedGame = false;

  function ensureOffscreen(pw, ph) {
    if (!_offCanvas) {
      if (typeof KwaiRender !== 'undefined' && KwaiRender.createOffscreenCanvas) {
        _offCanvas = KwaiRender.createOffscreenCanvas(pw, ph);
      }
      if (_offCanvas) _offCtx = _offCanvas.getContext('2d');
    }
    if (_offCanvas && (_offCanvas.width !== pw || _offCanvas.height !== ph)) {
      _offCanvas.width = pw;
      _offCanvas.height = ph;
    }
    return _offCtx;
  }

  function initWebGLBlit(gl) {
    if (_glReady) return true;
    var vsSrc = 'attribute vec2 a_pos; varying vec2 v_uv; void main(){ v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5); gl_Position = vec4(a_pos, 0.0, 1.0); }';
    var fsSrc = 'precision mediump float; uniform sampler2D u_tex; varying vec2 v_uv; void main(){ gl_FragColor = texture2D(u_tex, v_uv); }';

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }

    var vs = compile(gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    _glProg = prog;

    _glBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    _glTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    _glReady = true;
    return true;
  }

  function blitToWebGL(gl) {
    if (!_offCanvas || !initWebGLBlit(gl)) return;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.useProgram(_glProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    var loc = gl.getAttribLocation(_glProg, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, _offCanvas);
    var uTex = gl.getUniformLocation(_glProg, 'u_tex');
    gl.uniform1i(uTex, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    var out = [];
    var cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ctx.measureText(cur + ch).width > maxW && cur.length > 0) {
        out.push(cur);
        cur = ch;
        if (maxLines && out.length >= maxLines) break;
      } else {
        cur += ch;
      }
    }
    if (cur && (!maxLines || out.length < maxLines)) out.push(cur);
    return out;
  }

  function drawWrappedText(ctx, text, x, startY, maxW, lineH, maxLines, align) {
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    var lines = wrapLines(ctx, text, maxW, maxLines);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, startY + i * lineH);
    }
    return lines.length;
  }

  function drawPillButton(ctx, id, x, y, w, h, text, opts) {
    opts = opts || {};
    var state = NM.Game.getState();
    var pressed = state && state.pressedBtnId === id;
    var sc = pressed ? 0.95 : 1.0;

    if (!opts.noRegister) {
      NM.Layout.registerButton(id, x, y, w, h, opts.action, opts.payload, opts.disabled);
    }

    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.5);
    ctx.scale(sc, sc);
    ctx.translate(-w * 0.5, -h * 0.5);

    var r = opts.radius !== undefined ? opts.radius : Math.min(14, h * 0.48);
    NM.Art.roundRectPath(ctx, 0, 0, w, h, r);
    if (opts.gradTop && opts.gradBot) {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, opts.gradTop);
      g.addColorStop(1, opts.gradBot);
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = opts.bg || '#262C5C';
    }
    ctx.globalAlpha = opts.disabled ? 0.45 : 1.0;
    ctx.fill();

    if (opts.border) {
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = opts.borderW || 1.5;
      ctx.stroke();
    }

    ctx.fillStyle = opts.color || '#FFF8EB';
    ctx.font = (opts.bold !== false ? 'bold ' : '') + (opts.fontSize || 13) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (opts.sub) {
      ctx.fillText(text, w * 0.5, h * 0.34, w - 10);
      ctx.fillStyle = opts.subColor || '#FFE5B4';
      ctx.font = (opts.subSize || 9.5) + 'px sans-serif';
      ctx.fillText(opts.sub, w * 0.5, h * 0.72, w - 10);
    } else {
      ctx.fillText(text, w * 0.5, h * 0.52, w - 8);
    }
    ctx.restore();
  }

  /* 顶部四维状态栏（资金/夜数 | 营业额+口碑+精力 | 图鉴+音效+暂停） */
  function drawHud(ctx, lay, state) {
    var r = lay.hud;
    var btnW = lay.w >= 380 ? 38 : 35;
    var gap = 4;
    var rightTotal = btnW * 3 + gap * 2;
    var leftW = r.w - rightTotal - gap;
    var box1W = Math.floor(leftW * 0.44);
    var box2W = leftW - box1W - gap;

    /* Box 1: Silver + Night Progress */
    NM.Art.roundRectPath(ctx, r.x, r.y, box1W, r.h, 12);
    ctx.fillStyle = 'rgba(18, 22, 48, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    NM.Art.drawCoinIcon(ctx, r.x + 15, r.y + 18, 9);
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(state.silver), r.x + 28, r.y + 17, box1W - 32);

    ctx.fillStyle = '#B8C2E6';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('第 ' + state.night + '/' + NM.CONFIG.TOTAL_NIGHTS + ' 晚 · 银元', r.x + 8, r.y + 39, box1W - 14);

    /* Box 2: 4D Stats (Revenue bar + Reputation + Energy) */
    var b2x = r.x + box1W + gap;
    NM.Art.roundRectPath(ctx, b2x, r.y, box2W, r.h, 12);
    ctx.fillStyle = 'rgba(18, 22, 48, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#4E5FA8';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    var nextTier = NM.CONFIG.TIERS[Math.min(state.tier, NM.CONFIG.TIERS.length - 1)];
    var goalVal = state.tier < 5 ? nextTier.threshold : NM.CONFIG.GOAL_REVENUE;
    var pct = Math.min(1, state.totalRevenue / Math.max(1, goalVal));

    ctx.fillStyle = '#FFF8EB';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('营' + state.totalRevenue, b2x + 7, r.y + 12, box2W * 0.56);

    ctx.fillStyle = '#2CE8F5';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(state.tier < 5 ? ('升' + (state.tier + 1) + '阶') : '5阶满', b2x + box2W - 7, r.y + 12);

    var barX = b2x + 7;
    var barY = r.y + 21;
    var barW = box2W - 14;
    NM.Art.roundRectPath(ctx, barX, barY, barW, 6, 3);
    ctx.fillStyle = '#1D2452';
    ctx.fill();
    if (pct > 0.01) {
      NM.Art.roundRectPath(ctx, barX, barY, Math.max(6, barW * pct), 6, 3);
      var pg = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      pg.addColorStop(0, '#FF6B2C');
      pg.addColorStop(1, '#FFD166');
      ctx.fillStyle = pg;
      ctx.fill();
    }

    /* Reputation & Energy row inside Box 2 */
    var repCol = state.reputation >= 75 ? '#2EE59D' : (state.reputation < 30 ? '#FF5C72' : '#FFE066');
    var engCol = state.energy <= 25 ? '#FF5C72' : (state.energy >= 60 ? '#2CE8F5' : '#FFA866');
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = repCol;
    ctx.fillText('碑' + state.reputation, b2x + 7, r.y + 40);
    ctx.textAlign = 'right';
    ctx.fillStyle = engCol;
    ctx.fillText('精' + Math.round(state.energy), b2x + box2W - 7, r.y + 40);

    /* Right 3 persistent utility buttons: 图鉴 / 音效 / 暂停 */
    var cx0 = b2x + box2W + gap;
    drawPillButton(ctx, 'btn_codex', cx0, r.y + 3, btnW, 46, '图鉴', {
      bg: 'rgba(28, 36, 74, 0.94)', border: '#B56BFF', color: '#E2C4FF',
      fontSize: 11, radius: 11, action: 'toggle_codex'
    });

    var mx = cx0 + btnW + gap;
    var muted = NM.Audio && NM.Audio.isMuted();
    drawPillButton(ctx, 'btn_mute', mx, r.y + 3, btnW, 46, muted ? '静音' : '音效', {
      bg: 'rgba(24, 30, 64, 0.94)', border: muted ? '#6C759E' : '#2CE8F5',
      fontSize: 11, radius: 11, action: 'toggle_mute'
    });

    var px = mx + btnW + gap;
    drawPillButton(ctx, 'btn_pause', px, r.y + 3, btnW, 46, '暂停', {
      bg: 'rgba(42, 26, 76, 0.95)', border: '#FFD166', color: '#FFE066',
      fontSize: 11, radius: 11, action: 'toggle_pause'
    });
  }

  function drawTicker(ctx, lay, state) {
    var r = lay.ticker;
    var btnW = state.tomorrowPeeked ? 124 : 112;
    var leftW = r.w - btnW - 5;
    var trend = state.todayTrend;

    NM.Art.roundRectPath(ctx, r.x, r.y, leftW, r.h, 11);
    ctx.fillStyle = 'rgba(22, 24, 58, 0.94)';
    ctx.fill();
    ctx.strokeStyle = trend.badgeColor || '#FF3D8B';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    NM.Art.roundRectPath(ctx, r.x + 5, r.y + 5, 68, 16, 8);
    ctx.fillStyle = trend.badgeColor || '#FF3D8B';
    ctx.fill();
    ctx.fillStyle = '#0B1026';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(trend.weatherLabel, r.x + 39, r.y + 13);

    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 11.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(trend.title, r.x + 78, r.y + 13, leftW - 84);

    ctx.fillStyle = '#D5DEF8';
    ctx.font = '9.5px sans-serif';
    ctx.fillText(trend.tip, r.x + 7, r.y + r.h - 9, leftW - 14);

    var rx = r.x + leftW + 5;
    if (state.tomorrowPeeked) {
      var tm = state.tomorrowTrend;
      var hotKey = Object.keys(tm.hotGoods)[0];
      var hotName = '爆品';
      for (var i = 0; i < NM.CONFIG.GOODS.length; i++) {
        if (NM.CONFIG.GOODS[i].id === hotKey) hotName = NM.CONFIG.GOODS[i].shortName;
      }
      NM.Art.roundRectPath(ctx, rx, r.y, btnW, r.h, 11);
      ctx.fillStyle = 'rgba(18, 56, 52, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#2EE59D';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#2EE59D';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('明晚·' + tm.title, rx + btnW * 0.5, r.y + 12, btnW - 8);
      ctx.fillStyle = '#FFE066';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(hotName + '×' + tm.hotGoods[hotKey], rx + btnW * 0.5, r.y + r.h - 10);
    } else {
      drawPillButton(ctx, 'btn_reward_forecast', rx, r.y, btnW, r.h, '▶ 明日爆品', {
        sub: '偷看3倍风口',
        gradTop: '#FF4F8B', gradBot: '#B81F62', border: '#FFD166',
        fontSize: 11.5, radius: 11, action: 'reward_forecast'
      });
    }
  }

  function drawStagePrepButtons(ctx, lay, state) {
    /* 精力低时在舞台右下角提供「喝老火汤回神」快捷入口 */
    if (state.phase === 'prep' && state.energy < 88 && !state.restedTonight) {
      var st = lay.stage;
      var bw = 96;
      var bh = 22;
      drawPillButton(ctx, 'btn_rest_soup', st.x + st.w - bw - 7, st.y + st.h - bh - 6, bw, bh, '🍲 老火汤+30精', {
        bg: 'rgba(20, 74, 62, 0.92)', border: '#2EE59D', color: '#D8FFF0',
        fontSize: 10, radius: 11, action: 'rest_soup'
      });
    }
  }

  function drawSpotsRow(ctx, lay, state) {
    var r = lay.spots;
    var gap = 5;
    var cw = (r.w - gap * 2) / 3;
    for (var i = 0; i < NM.CONFIG.SPOTS.length; i++) {
      var sp = NM.CONFIG.SPOTS[i];
      var sx = r.x + i * (cw + gap);
      var active = state.selectedSpotIdx === i;
      var rent = NM.Game.getEffectiveRent(sp, state.todayTrend, state.kolActive);
      NM.Layout.registerButton('spot_' + i, sx, r.y, cw, r.h, 'select_spot', i, false);

      NM.Art.roundRectPath(ctx, sx, r.y, cw, r.h, 10);
      ctx.fillStyle = active ? 'rgba(54, 34, 96, 0.96)' : 'rgba(18, 22, 48, 0.9)';
      ctx.fill();
      ctx.strokeStyle = active ? '#FFD166' : '#3E4C8A';
      ctx.lineWidth = active ? 2 : 1.1;
      ctx.stroke();

      ctx.fillStyle = active ? '#FFE066' : '#FFF8EB';
      ctx.font = 'bold 11.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sp.name, sx + cw * 0.5, r.y + 14, cw - 8);

      ctx.fillStyle = rent === 0 ? '#2EE59D' : '#B8C2E6';
      ctx.font = '9.5px sans-serif';
      ctx.fillText((rent === 0 ? '免租' : ('租' + rent)) + ' 客×' + sp.traffic.toFixed(1) + ' 精-' + sp.energyCost, sx + cw * 0.5, r.y + 31, cw - 6);
    }
  }

  function drawGoodsGrid(ctx, lay, state) {
    var r = lay.grid;
    var gap = r.gap;
    var cw = (r.w - gap) / 2;
    var ch = r.cardH;
    var goods = NM.CONFIG.GOODS;

    for (var i = 0; i < goods.length; i++) {
      var g = goods[i];
      var col = i % 2;
      var row = Math.floor(i / 2);
      var gx = r.x + col * (cw + gap);
      var gy = r.y + row * (ch + gap);
      var p = state.prices[g.id];
      var stock = state.inventory[g.id] || 0;

      NM.Art.roundRectPath(ctx, gx, gy, cw, ch, 10);
      ctx.fillStyle = p.isHot ? 'rgba(44, 24, 68, 0.95)' : (p.isFadCrash ? 'rgba(52, 20, 34, 0.95)' : 'rgba(18, 22, 48, 0.92)');
      ctx.fill();
      ctx.strokeStyle = p.isHot ? '#FF6B2C' : (p.isFadCrash ? '#FF5C72' : (stock > 0 ? '#2CE8F5' : '#3E4C8A'));
      ctx.lineWidth = (p.isHot || p.isFadCrash) ? 1.7 : 1.1;
      ctx.stroke();

      NM.Art.drawItemIcon(ctx, g.id, gx + 19, gy + 19, 25);

      ctx.fillStyle = '#FFF8EB';
      ctx.font = 'bold 11.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.shortName, gx + 34, gy + 12, cw - 78);

      if (p.isHot) {
        NM.Art.roundRectPath(ctx, gx + cw - 40, gy + 4, 35, 14, 7);
        ctx.fillStyle = '#FF3D8B';
        ctx.fill();
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('×' + p.trendMul.toFixed(1), gx + cw - 22.5, gy + 11.5);
      } else if (p.isFadCrash) {
        NM.Art.roundRectPath(ctx, gx + cw - 44, gy + 4, 39, 14, 7);
        ctx.fillStyle = '#C92A42';
        ctx.fill();
        ctx.fillStyle = '#FFE680';
        ctx.font = 'bold 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('过气跌', gx + cw - 24.5, gy + 11.5);
      } else if (g.perishable) {
        NM.Art.roundRectPath(ctx, gx + cw - 34, gy + 4, 29, 14, 7);
        ctx.fillStyle = '#244A42';
        ctx.fill();
        ctx.fillStyle = '#2EE59D';
        ctx.font = 'bold 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('鲜货', gx + cw - 19.5, gy + 11.5);
      }

      ctx.fillStyle = '#B8C2E6';
      ctx.font = '9.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('进' + p.cost + '→卖' + p.sell, gx + 34, gy + 25, cw - 40);

      var by = gy + ch - 21;
      var bh = 18;
      drawPillButton(ctx, 'sell_' + g.id, gx + 5, by, 22, bh, '-', {
        bg: '#2A2D54', border: '#5A679C', fontSize: 12, radius: 5,
        action: 'sell_item', payload: { id: g.id, qty: 1 }, disabled: stock <= 0
      });

      ctx.fillStyle = stock > 0 ? '#FFE066' : '#8894BE';
      ctx.font = 'bold 10.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(stock), gx + 40, by + bh * 0.52);

      var btnRightW = Math.floor((cw - 60) * 0.5);
      drawPillButton(ctx, 'buy1_' + g.id, gx + 52, by, btnRightW, bh, '+1', {
        bg: '#224E5B', border: '#2CE8F5', color: '#D6FDFF', fontSize: 10.5, radius: 5,
        action: 'buy_item', payload: { id: g.id, qty: 1 }
      });
      drawPillButton(ctx, 'buy5_' + g.id, gx + 55 + btnRightW, by, cw - 60 - btnRightW, bh, '+5', {
        gradTop: '#FF7E2C', gradBot: '#D64818', border: '#FFD166', color: '#FFF', fontSize: 10.5, radius: 5,
        action: 'buy_item', payload: { id: g.id, qty: 5 }
      });
    }
  }

  function drawUtilAndCta(ctx, lay, state) {
    var u = lay.util;
    var tierCfg = NM.CONFIG.TIERS[state.tier - 1] || NM.CONFIG.TIERS[0];
    var stock = NM.Game.getTotalStock(state.inventory);
    var gap = 5;
    var w1 = Math.floor(u.w * 0.30);
    var w2 = Math.floor(u.w * 0.33);
    var w3 = u.w - w1 - w2 - gap * 2;

    drawPillButton(ctx, 'btn_auto_stock', u.x, u.y, w1, u.h, '一键配爆货', {
      sub: '仓 ' + stock + '/' + tierCfg.capacity,
      bg: '#1E2A58', border: '#2CE8F5', color: '#2CE8F5', subColor: '#D0DCF8',
      fontSize: 10.5, subSize: 9, radius: 9, action: 'auto_stock'
    });

    drawPillButton(ctx, 'btn_reward_vip', u.x + w1 + gap, u.y, w2, u.h, '▶ 团建全包', {
      sub: '1.25倍清仓回血',
      gradTop: '#6B33A8', gradBot: '#431C72', border: '#FFD166', color: '#FFE680',
      fontSize: 10.5, subSize: 9, radius: 9, action: 'reward_vip', disabled: stock <= 0
    });

    if (state.kolActive) {
      drawPillButton(ctx, 'btn_kol_on', u.x + w1 + w2 + gap * 2, u.y, w3, u.h, '✓ 达人直播中', {
        sub: '客流×3免摊费',
        bg: '#164E3D', border: '#2EE59D', color: '#2EE59D', fontSize: 10.5, subSize: 9, radius: 9, noRegister: true
      });
    } else {
      drawPillButton(ctx, 'btn_reward_kol', u.x + w1 + w2 + gap * 2, u.y, w3, u.h, '▶ 达人直播×3', {
        sub: '今晚免摊位费',
        gradTop: '#E83A84', gradBot: '#9E1A58', border: '#FFD166', color: '#FFF',
        fontSize: 10.5, subSize: 9, radius: 9, action: 'reward_kol'
      });
    }

    var c = lay.cta;
    var rent = NM.Game.getEffectiveRent(state.selectedSpot, state.todayTrend, state.kolActive);
    var ctaLabel = '🔥 马上出摊收银（' + state.selectedSpot.shortName + (rent === 0 ? ' · 免租' : (' · 租' + rent)) + '）';
    drawPillButton(ctx, 'btn_open_stall', c.x, c.y, c.w, c.h, ctaLabel, {
      gradTop: '#FF8A2B', gradBot: '#E83E28', border: '#FFE680', borderW: 2.2,
      color: '#FFFDF5', fontSize: 14.5, radius: 15, action: 'open_stall'
    });
  }

  function drawOpenControls(ctx, lay, state, t) {
    var r = lay.openCtrl;
    var barH = 44;
    NM.Art.roundRectPath(ctx, r.x, r.y, r.w, barH, 12);
    ctx.fillStyle = 'rgba(18, 22, 48, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#FF6B2C';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    var leftPct = Math.max(0, state.openTimer / NM.CONFIG.NIGHT_DURATION_SEC);
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 12.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('今晚已收：+' + (state.nightGross + state.nightBonusSilver) + ' 银元', r.x + 12, r.y + 15);

    ctx.fillStyle = '#2CE8F5';
    ctx.textAlign = 'right';
    ctx.fillText('余货 ' + NM.Game.getTotalStock(state.inventory) + ' 件 · ' + Math.ceil(state.openTimer) + '秒', r.x + r.w - 12, r.y + 15);

    NM.Art.roundRectPath(ctx, r.x + 12, r.y + 29, r.w - 24, 8, 4);
    ctx.fillStyle = '#11142E';
    ctx.fill();
    NM.Art.roundRectPath(ctx, r.x + 12, r.y + 29, Math.max(8, (r.w - 24) * leftPct), 8, 4);
    ctx.fillStyle = '#2EE59D';
    ctx.fill();

    var btnY = r.y + barH + 8;
    var btnH = Math.max(56, Math.min(82, r.h - barH - 10));
    var glowPulse = 0.5 + 0.5 * Math.sin(t * 9);
    drawPillButton(ctx, 'btn_callout', r.x, btnY, r.w, btnH, '🔥 狂点吆喝 · 极速出单收银！', {
      sub: '连击叠加最高 ×2.5 溢价（当前 ×' + state.comboMul.toFixed(1) + '）',
      gradTop: glowPulse > 0.5 ? '#FF982E' : '#FF7B28',
      gradBot: '#DF2D46', border: '#FFE680', borderW: 2.4,
      fontSize: 16.5, radius: 16, action: 'tap_callout'
    });

    NM.Layout.registerButton('stage_tap_sell', lay.openStage.x, lay.openStage.y, lay.openStage.w, lay.openStage.h, 'tap_callout', null, false);
  }

  function beginModalPanel(ctx, lay, panelH, borderCol, topOffset) {
    ctx.fillStyle = 'rgba(6, 9, 24, 0.8)';
    ctx.fillRect(0, 0, lay.w, lay.h);

    var pw = Math.min(lay.w - 24, 348);
    var minTop = lay.topY + (topOffset || 4);
    var maxH = lay.bottomLimit - minTop - 4;
    var finalH = Math.min(panelH, maxH);
    var px = (lay.w - pw) * 0.5;
    var py = Math.max(minTop, (minTop + lay.bottomLimit - finalH) * 0.5);

    NM.Art.roundRectPath(ctx, px, py, pw, finalH, 18);
    var g = ctx.createLinearGradient(px, py, px, py + finalH);
    g.addColorStop(0, '#1D1D48');
    g.addColorStop(1, '#121332');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = borderCol || '#FFD166';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    return { x: px, y: py, w: pw, h: finalH };
  }

  /* 剧情暗线 / 行业事件弹窗（含程序化人物情绪头像 + 清晰因果预览标签，绝不溢出） */
  function drawEncounterModal(ctx, lay, state) {
    NM.Layout.resetButtons();
    var m = state.encounterModal;
    var choiceCount = m.choices.length;
    var panelH = choiceCount >= 3 ? 388 : 326;
    var p = beginModalPanel(ctx, lay, panelH, m.isStory ? '#FFD166' : '#2CE8F5');
    var skipReady = (AIGCUtils._now() - state.modalOpenedAt) >= NM.CONFIG.SKIP_DELAY_MS;

    /* Top Arc / Tag Pill */
    var badgeW = Math.min(p.w - 36, 196);
    NM.Art.roundRectPath(ctx, p.x + (p.w - badgeW) * 0.5, p.y + 12, badgeW, 22, 11);
    ctx.fillStyle = m.isStory ? '#FF6B2C' : '#2A4E8C';
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((m.isStory ? '★ 暗线 · ' : '⚡ 行业 · ') + m.arcName, p.x + p.w * 0.5, p.y + 23, badgeW - 12);

    /* Portrait Badge + Speaker + Title */
    NM.Art.drawPortraitBadge(ctx, m.avatarId, m.emotion, p.x + 42, p.y + 68, 24);

    ctx.fillStyle = '#2CE8F5';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.speaker, p.x + 76, p.y + 54, p.w - 92);

    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(m.title, p.x + 76, p.y + 76, p.w - 92);

    /* Narrative Description Box */
    NM.Art.roundRectPath(ctx, p.x + 14, p.y + 100, p.w - 28, 72, 10);
    ctx.fillStyle = 'rgba(10, 14, 34, 0.72)';
    ctx.fill();
    ctx.fillStyle = '#E4ECFF';
    ctx.font = '12px sans-serif';
    drawWrappedText(ctx, m.desc, p.x + 22, p.y + 116, p.w - 44, 18, 4, 'left');

    /* Choice buttons with causal preview tags */
    var startY = p.y + 182;
    var btnH = choiceCount >= 3 ? 54 : 58;
    var gapY = 10;
    for (var i = 0; i < choiceCount; i++) {
      var ch = m.choices[i];
      var by = startY + i * (btnH + gapY);
      var isPrimary = i === 0;
      drawPillButton(ctx, 'enc_' + i, p.x + 14, by, p.w - 28, btnH, ch.label, {
        sub: ch.preview || '',
        subColor: isPrimary ? '#FFF0B8' : '#9FDFFF',
        subSize: 10,
        gradTop: isPrimary ? '#FF7E2C' : null,
        gradBot: isPrimary ? '#D82E52' : null,
        bg: isPrimary ? null : '#222858',
        border: isPrimary ? '#FFE680' : '#5D6EA8',
        borderW: isPrimary ? 1.8 : 1.3,
        fontSize: 12.5,
        radius: 12,
        action: 'encounter_choice',
        payload: i,
        disabled: (i > 0 && !skipReady)
      });
    }
  }

  function drawSummaryModal(ctx, lay, state) {
    NM.Layout.resetButtons();
    var s = state.summaryData;
    var extraH = (s.bossResult ? 46 : 0) + (s.hospitalAlert ? 30 : 0) + (state.shortcutPrompt ? 44 : 0);
    var bannerPad = state.tierUpBanner ? 66 : 4;
    var p = beginModalPanel(ctx, lay, 350 + extraH, '#FFD166', bannerPad);
    var skipReady = state.doubleClaimed || ((AIGCUtils._now() - state.modalOpenedAt) >= NM.CONFIG.SKIP_DELAY_MS);

    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('第 ' + s.night + '/' + NM.CONFIG.TOTAL_NIGHTS + ' 晚收摊对账单', p.x + p.w * 0.5, p.y + 26);

    var curY = p.y + 46;

    if (s.bossResult) {
      var br = s.bossResult;
      NM.Art.roundRectPath(ctx, p.x + 14, curY, p.w - 28, 40, 10);
      ctx.fillStyle = br.passed ? 'rgba(22, 92, 68, 0.92)' : 'rgba(110, 32, 52, 0.9)';
      ctx.fill();
      ctx.strokeStyle = br.passed ? '#2EE59D' : '#FF7A8A';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = br.passed ? '#FFE066' : '#FFD6DC';
      ctx.font = 'bold 11.5px sans-serif';
      ctx.fillText((br.passed ? '🏆 生死考过关！' : '⚔ 生死考未达标 · ') + '实收' + br.actual + '/目标' + br.target, p.x + p.w * 0.5, curY + 14, p.w - 40);
      ctx.fillStyle = '#FFF8EB';
      ctx.font = '10px sans-serif';
      ctx.fillText(br.note, p.x + p.w * 0.5, curY + 30, p.w - 40);
      curY += 46;
    }

    if (s.hospitalAlert) {
      NM.Art.roundRectPath(ctx, p.x + 14, curY, p.w - 28, 24, 8);
      ctx.fillStyle = 'rgba(176, 36, 56, 0.92)';
      ctx.fill();
      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 10.5px sans-serif';
      ctx.fillText('🏥 ' + s.hospitalAlert, p.x + p.w * 0.5, curY + 12, p.w - 36);
      curY += 30;
    }

    var rows = [
      ['今晚成交流水', '+' + s.gross + ' 银元', '#FFE066'],
      ['售出件数 / 进货成本', s.itemsSold + '件 / -' + s.costSold, '#D0DCF8'],
      ['摊位租金 / 隔夜鲜损', (s.rent === 0 ? '免租' : ('-' + s.rent)) + ' / ' + (s.spoiled > 0 ? ('损' + s.spoiled + '件') : '0损'), '#FFA866'],
      ['口碑声誉 / 老板精力', '口碑 ' + state.reputation + ' · 精力 ' + Math.round(state.energy), '#2CE8F5'],
      ['本晚净收益', (s.netProfit >= 0 ? '+' : '') + s.netProfit + ' 银元', s.netProfit >= 0 ? '#2EE59D' : '#FF5C72']
    ];

    NM.Art.roundRectPath(ctx, p.x + 14, curY, p.w - 28, 134, 12);
    ctx.fillStyle = 'rgba(11, 14, 34, 0.72)';
    ctx.fill();
    for (var i = 0; i < rows.length; i++) {
      var ry = curY + 17 + i * 25;
      ctx.fillStyle = '#B8C2E6';
      ctx.font = '11.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(rows[i][0], p.x + 24, ry);
      ctx.fillStyle = rows[i][2];
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(rows[i][1], p.x + p.w - 24, ry);
    }
    curY += 146;

    if (!state.doubleClaimed) {
      drawPillButton(ctx, 'btn_reward_double', p.x + 14, curY, p.w - 28, 50, '▶ 收摊利润双倍领取', {
        sub: '额外再领 +' + Math.max(100, s.netProfit > 0 ? s.netProfit : s.gross) + ' 银元加速盘步行街',
        gradTop: '#FF8E2B', gradBot: '#E63452', border: '#FFE680', borderW: 2,
        fontSize: 14.5, radius: 13, action: 'reward_double'
      });
    } else {
      drawPillButton(ctx, 'btn_double_done', p.x + 14, curY, p.w - 28, 46, '✓ 双倍利润 +' + s.doubleBonus + ' 银元已入账', {
        bg: '#164E3D', border: '#2EE59D', color: '#2EE59D', fontSize: 13.5, radius: 13, noRegister: true
      });
    }
    curY += 60;

    var nextLabel = state.night >= NM.CONFIG.TOTAL_NIGHTS ? '揭晓发家致富人生战报卡' : ('直接进入第 ' + (state.night + 1) + ' 晚');
    drawPillButton(ctx, 'btn_next_night', p.x + 14, curY, p.w - 28, 46, nextLabel, {
      bg: '#262C5C', border: '#5D6EA8', fontSize: 13.5, radius: 13,
      action: 'next_night', disabled: !skipReady
    });
    curY += 54;

    if (state.shortcutPrompt) {
      drawPillButton(ctx, 'btn_shortcut_sum', p.x + 14, curY, p.w - 28, 36, '★ 添加到桌面 · 次日回访领150银元', {
        bg: '#1D3354', border: '#2CE8F5', color: '#2CE8F5', fontSize: 11.5, radius: 10, action: 'add_shortcut'
      });
    }
  }

  /* 局末「发家致富人生战报卡」（多维结局 + 三大回旋镖暗线因果回顾 + 录屏/转发/二周目） */
  function drawReportModal(ctx, lay, state) {
    NM.Layout.resetButtons();
    var stats = NM.Game.getReportStats();
    var p = beginModalPanel(ctx, lay, 540, stats.ending.badgeColor || '#FFD166');

    NM.Art.roundRectPath(ctx, p.x + p.w * 0.5 - 84, p.y + 12, 168, 24, 12);
    ctx.fillStyle = stats.ending.badgeColor || '#FF6B2C';
    ctx.fill();
    ctx.fillStyle = '#0B1026';
    ctx.font = 'bold 11.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏆 ' + stats.rarity, p.x + p.w * 0.5, p.y + 24);

    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(stats.rankTitle, p.x + p.w * 0.5, p.y + 54, p.w - 28);

    ctx.fillStyle = '#2CE8F5';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('击败全城 ' + stats.beatPct + ' 夜市掌柜 · ' + stats.tier + '阶 ' + stats.tierName, p.x + p.w * 0.5, p.y + 76, p.w - 24);

    /* Key 4D Metrics */
    NM.Art.roundRectPath(ctx, p.x + 14, p.y + 92, p.w - 28, 96, 12);
    ctx.fillStyle = 'rgba(10, 14, 34, 0.8)';
    ctx.fill();
    ctx.strokeStyle = '#4E5FA8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    var lines = [
      ['25夜累计总营业额', stats.totalRevenue + ' 银元', '#FFE066'],
      ['最高单晚 / 生死考过关', '+' + stats.bestNightNet + ' / ' + stats.bossCleared + '场', '#2EE59D'],
      ['最终口碑 / 良心度', '口碑 ' + stats.reputation + ' · 良心 ' + stats.conscience, '#2CE8F5'],
      ['步行街收购成就', stats.boughtStreet ? '✓ 圆满盘下黄金步行街' : '积累口碑，二周目冲刺', stats.boughtStreet ? '#2EE59D' : '#FFA866']
    ];
    for (var i = 0; i < lines.length; i++) {
      var ly = p.y + 108 + i * 22;
      ctx.fillStyle = '#B8C2E6';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(lines[i][0], p.x + 24, ly);
      ctx.fillStyle = lines[i][2];
      ctx.font = 'bold 11.5px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(lines[i][1], p.x + p.w - 24, ly);
    }

    /* 3 Boomerang Storyline Recaps */
    NM.Art.roundRectPath(ctx, p.x + 14, p.y + 196, p.w - 28, 122, 12);
    ctx.fillStyle = 'rgba(26, 22, 58, 0.84)';
    ctx.fill();
    ctx.strokeStyle = '#FF6B2C';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 11.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('✦ 25夜江湖因果回旋镖回顾', p.x + 24, p.y + 212);

    ctx.fillStyle = '#D8E3FF';
    ctx.font = '10.5px sans-serif';
    var ry0 = p.y + 232;
    for (var rIdx = 0; rIdx < stats.recaps.length; rIdx++) {
      var used = drawWrappedText(ctx, stats.recaps[rIdx], p.x + 24, ry0, p.w - 48, 14, 2, 'left');
      ry0 += used * 14 + 4;
    }

    var halfW = (p.w - 36) * 0.5;
    var b1y = p.y + 328;
    drawPillButton(ctx, 'btn_rep_clip', p.x + 14, b1y, halfW, 42, '🎬 录屏晒高光', {
      gradTop: '#FF4F8B', gradBot: '#B81F62', border: '#FFD166', fontSize: 12.5, radius: 11, action: 'publish_clip'
    });
    drawPillButton(ctx, 'btn_rep_share', p.x + 22 + halfW, b1y, halfW, 42, '📤 分享战报卡', {
      gradTop: '#24A6D8', gradBot: '#1B6CA8', border: '#9BEFFF', fontSize: 12.5, radius: 11, action: 'share_report'
    });

    drawPillButton(ctx, 'btn_rep_wall', p.x + 14, b1y + 50, halfW, 40, '📖 结局成就墙', {
      bg: '#2A225A', border: '#B56BFF', color: '#E8CCFF', fontSize: 12, radius: 11, action: 'open_endings_wall'
    });
    drawPillButton(ctx, 'btn_rep_shortcut', p.x + 22 + halfW, b1y + 50, halfW, 40, '★ 添加到桌面', {
      bg: '#1E2C58', border: '#2CE8F5', color: '#2CE8F5', fontSize: 12, radius: 11, action: 'add_shortcut'
    });

    var runs = (NM.Game.getMeta() && NM.Game.getMeta().completedRuns) || 1;
    drawPillButton(ctx, 'btn_rep_again', p.x + 14, b1y + 100, p.w - 28, 48, '🔥 开启第' + (runs + 1) + '周目 · 解锁隐藏神话结局', {
      gradTop: '#FF8E2B', gradBot: '#E83E28', border: '#FFE680', borderW: 2, fontSize: 13.5, radius: 13, action: 'play_again'
    });
  }

  /* 行业图鉴 / 秘方 / 6大结局成就墙弹窗 */
  function drawCodexModal(ctx, lay, state) {
    NM.Layout.resetButtons();
    var meta = NM.Game.getMeta() || { unlockedCodex: [], unlockedEndings: [], completedRuns: 0 };
    var p = beginModalPanel(ctx, lay, 486, '#B56BFF');
    var tab = state.codexTab || 'codex';

    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 16.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('夜市图鉴与结局成就墙（已通关 ' + (meta.completedRuns || 0) + ' 周目）', p.x + p.w * 0.5, p.y + 24, p.w - 28);

    var halfW = (p.w - 34) * 0.5;
    drawPillButton(ctx, 'tab_codex', p.x + 14, p.y + 44, halfW, 34, '爆品秘方 (' + meta.unlockedCodex.length + '/' + NM.CONFIG.CODEX.length + ')', {
      bg: tab === 'codex' ? '#FF6B2C' : '#232856', border: '#FFD166', fontSize: 11.5, radius: 10, action: 'codex_tab', payload: 'codex'
    });
    drawPillButton(ctx, 'tab_endings', p.x + 20 + halfW, p.y + 44, halfW, 34, '结局成就 (' + meta.unlockedEndings.length + '/' + NM.CONFIG.ENDINGS.length + ')', {
      bg: tab === 'endings' ? '#B56BFF' : '#232856', border: '#E2C4FF', fontSize: 11.5, radius: 10, action: 'codex_tab', payload: 'endings'
    });

    var listY = p.y + 88;
    if (tab === 'codex') {
      /* 8行×2列紧凑图鉴卡片展示全部16项爆品与秘方 */
      var list = NM.CONFIG.CODEX;
      var cw = (p.w - 34) * 0.5;
      var ch = 38;
      var gy = 5;
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        var unlocked = meta.unlockedCodex.indexOf(it.id) !== -1;
        var col = i % 2;
        var row = Math.floor(i / 2);
        var ix = p.x + 14 + col * (cw + 6);
        var iy = listY + row * (ch + gy);
        NM.Art.roundRectPath(ctx, ix, iy, cw, ch, 8);
        ctx.fillStyle = unlocked ? 'rgba(30, 44, 86, 0.94)' : 'rgba(14, 17, 38, 0.8)';
        ctx.fill();
        ctx.strokeStyle = unlocked ? '#2CE8F5' : '#353C66';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = unlocked ? '#FFE066' : '#7682AD';
        ctx.font = 'bold 10.5px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('[' + it.cat + '] ' + (unlocked ? it.name : '未解锁'), ix + 7, iy + 13, cw - 14);

        ctx.fillStyle = unlocked ? '#C9D7F8' : '#58628A';
        ctx.font = '9px sans-serif';
        ctx.fillText(unlocked ? it.desc : '继续经营或推进暗线解锁', ix + 7, iy + 28, cw - 14);
      }
    } else {
      var ends = NM.CONFIG.ENDINGS;
      var eh = 52;
      var eg = 6;
      for (var e = 0; e < ends.length; e++) {
        var en = ends[e];
        var got = meta.unlockedEndings.indexOf(en.id) !== -1;
        var ey = listY + e * (eh + eg);
        NM.Art.roundRectPath(ctx, p.x + 14, ey, p.w - 28, eh, 10);
        ctx.fillStyle = got ? 'rgba(38, 30, 74, 0.95)' : 'rgba(14, 17, 38, 0.8)';
        ctx.fill();
        ctx.strokeStyle = got ? en.badgeColor : '#353C66';
        ctx.lineWidth = got ? 1.5 : 1;
        ctx.stroke();

        ctx.fillStyle = got ? en.badgeColor : '#7884AE';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText((got ? '✓ ' : '🔒 ') + en.title + '（' + en.rarity + '）', p.x + 24, ey + 17, p.w - 48);

        ctx.fillStyle = got ? '#E2EBFF' : '#6C78A3';
        ctx.font = '10px sans-serif';
        ctx.fillText(got ? en.summary : ('达成条件：' + en.hint), p.x + 24, ey + 37, p.w - 48);
      }
    }

    drawPillButton(ctx, 'btn_codex_close', p.x + 14, p.y + p.h - 48, p.w - 28, 38, '关闭图鉴返回', {
      gradTop: '#FF8A2B', gradBot: '#E83E28', border: '#FFE680', fontSize: 13.5, radius: 11, action: 'codex_close'
    });
  }

  function drawPauseModal(ctx, lay, state) {
    NM.Layout.resetButtons();
    if (state.nightSelectOpen) {
      var p2 = beginModalPanel(ctx, lay, 388, '#2CE8F5');
      ctx.fillStyle = '#FFE066';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('25夜经营行程（选择已解锁夜晚）', p2.x + p2.w * 0.5, p2.y + 26);

      var maxUnlocked = (NM.Game.getMeta() && NM.Game.getMeta().maxNightUnlocked) || 1;
      var cols = 5;
      var gap = 8;
      var cell = Math.floor((p2.w - 36 - gap * (cols - 1)) / cols);
      var cellH = 40;
      for (var n = 1; n <= NM.CONFIG.TOTAL_NIGHTS; n++) {
        var rIdx = Math.floor((n - 1) / cols);
        var cIdx = (n - 1) % cols;
        var nx = p2.x + 18 + cIdx * (cell + gap);
        var ny = p2.y + 52 + rIdx * (cellH + 10);
        var unlocked = n <= maxUnlocked;
        var isBoss = !!(NM.CONFIG.BOSS_EXAMS && NM.CONFIG.BOSS_EXAMS[n]);
        drawPillButton(ctx, 'pick_n_' + n, nx, ny, cell, cellH, (isBoss ? '⚔' : '') + n, {
          bg: n === state.night ? '#FF6B2C' : (unlocked ? '#25356B' : '#171A38'),
          border: isBoss ? '#FFD166' : (unlocked ? '#2CE8F5' : '#333A63'),
          color: unlocked ? '#FFF' : '#656E96',
          fontSize: 12.5, radius: 8, action: 'select_night', payload: n, disabled: !unlocked
        });
      }

      drawPillButton(ctx, 'btn_ns_back', p2.x + 18, p2.y + p2.h - 56, p2.w - 36, 44, '返回暂停菜单', {
        bg: '#262C5C', border: '#5D6EA8', fontSize: 14, radius: 12, action: 'pause_night_select'
      });
      return;
    }

    var p = beginModalPanel(ctx, lay, 340, '#FFD166');
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('暂停一下 · 第 ' + state.night + '/25 晚', p.x + p.w * 0.5, p.y + 30);

    var btns = [
      ['继续经营', 'pause_resume', '#FF8A2B', '#E83E28', '#FFE680'],
      ['重开本晚', 'pause_restart_night', '#253264', '#253264', '#2CE8F5'],
      ['选择夜晚（25夜行程）', 'pause_night_select', '#253264', '#253264', '#5D6EA8'],
      ['回到第1晚重新开局', 'pause_restart_all', '#253264', '#253264', '#5D6EA8'],
      ['分享当前战绩', 'pause_share', '#1E4A5C', '#1E4A5C', '#2EE59D']
    ];
    for (var i = 0; i < btns.length; i++) {
      drawPillButton(ctx, 'pm_' + i, p.x + 20, p.y + 60 + i * 52, p.w - 40, 44, btns[i][0], {
        gradTop: btns[i][2], gradBot: btns[i][3], border: btns[i][4],
        fontSize: 14, radius: 12, action: btns[i][1]
      });
    }
  }

  /* H5 本地预览纯 Canvas 零等待激励确认层（0 违禁词，验证发奖与取消不发奖） */
  function drawRewardPreviewModal(ctx, lay, state) {
    NM.Layout.resetButtons();
    var rp = state.rewardPreview;
    var p = beginModalPanel(ctx, lay, 246, '#2CE8F5');

    drawPillButton(ctx, 'btn_rp_cancel', p.x + p.w - 44, p.y + 12, 32, 32, '×', {
      bg: '#342654', border: '#FF5C72', color: '#FF8FA0', fontSize: 18, radius: 16, action: 'reward_cancel'
    });

    ctx.fillStyle = '#2CE8F5';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('本地预览 · 激励权益确认', p.x + p.w * 0.5, p.y + 30);

    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(rp.title, p.x + p.w * 0.5, p.y + 66);

    ctx.fillStyle = '#D6E0FA';
    ctx.font = '13px sans-serif';
    ctx.fillText(rp.desc, p.x + p.w * 0.5, p.y + 102, p.w - 32);

    ctx.fillStyle = '#8E9CC6';
    ctx.font = '11px sans-serif';
    ctx.fillText('上线快手后将自动调用官方激励视频组件', p.x + p.w * 0.5, p.y + 132);

    drawPillButton(ctx, 'btn_rp_confirm', p.x + 20, p.y + 162, p.w - 40, 52, '▶ 模拟观看完成并领奖', {
      gradTop: '#2EE59D', gradBot: '#149E6E', border: '#D8FFF0', borderW: 2,
      color: '#07241A', fontSize: 15, radius: 14, action: 'reward_confirm'
    });
  }

  function drawTierUpBanner(ctx, lay, state) {
    var b = state.tierUpBanner;
    if (!b) return;
    var alpha = b.t < 0.25 ? (b.t / 0.25) : (b.t > b.dur - 0.4 ? Math.max(0, (b.dur - b.t) / 0.4) : 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    var bw = lay.w - 24;
    var bh = 58;
    var bx = 12;
    var by = lay.topY + 2;
    NM.Art.roundRectPath(ctx, bx, by, bw, bh, 14);
    var g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    g.addColorStop(0, '#FF6B2C');
    g.addColorStop(0.5, '#D92B6B');
    g.addColorStop(1, '#5F25B8');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#FFE680';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#FFE680';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎉 摊位升阶 · ' + b.tier + '阶 ' + b.name + '！', lay.w * 0.5, by + 20, bw - 18);

    ctx.fillStyle = '#FFF8EB';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(b.desc + '（货仓扩容至 ' + b.capacity + ' 件）', lay.w * 0.5, by + 43, bw - 18);
    ctx.restore();
  }

  function drawParticlesAndFloats(ctx, state) {
    for (var i = 0; i < state.particles.length; i++) {
      var pt = state.particles[i];
      if (pt.kind === 'coin') {
        NM.Art.drawCoinIcon(ctx, pt.x, pt.y, 7.5);
      } else {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.size * 0.5, -pt.size * 0.35, pt.size, pt.size * 0.7);
        ctx.restore();
      }
    }

    for (var f = 0; f < state.floatTexts.length; f++) {
      var ft = state.floatTexts[f];
      var a = Math.max(0, 1 - ft.t / ft.dur);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = 'bold ' + ft.size + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#4A1F00';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function drawToast(ctx, lay, state) {
    if (!state.toast) return;
    var a = state.toast.t > state.toast.dur - 0.35 ? Math.max(0, (state.toast.dur - state.toast.t) / 0.35) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = 'bold 11.5px sans-serif';
    var tw = Math.min(lay.w - 28, Math.max(160, ctx.measureText(state.toast.text).width + 28));
    var tx = (lay.w - tw) * 0.5;
    var ty = lay.cta.y - 42;
    NM.Art.roundRectPath(ctx, tx, ty, tw, 30, 15);
    ctx.fillStyle = 'rgba(10, 14, 34, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#2CE8F5';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#FFF8EB';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.toast.text, lay.w * 0.5, ty + 15, tw - 16);
    ctx.restore();
  }

  function renderFrame(gl) {
    if (!_initedGame && NM.Game) {
      NM.Game.init();
      _initedGame = true;
    }
    if (NM.Game) NM.Game.update();
    var state = NM.Game && NM.Game.getState();
    if (!state) return;

    var lay = NM.Layout.compute();
    var dpr = window.devicePixelRatio || 1;
    var pw = Math.max(1, Math.round(lay.w * dpr));
    var ph = Math.max(1, Math.round(lay.h * dpr));
    var ctx = ensureOffscreen(pw, ph);
    if (!ctx) return;

    var t = AIGCUtils._now() / 1000;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    NM.Layout.resetButtons();

    NM.Art.drawFullBackground(ctx, lay.w, lay.h, t);
    drawHud(ctx, lay, state);
    drawTicker(ctx, lay, state);

    var stageRect = state.phase === 'open' ? lay.openStage : lay.stage;
    NM.Art.drawStageScene(ctx, stageRect, state, t);

    if (state.phase === 'prep') {
      drawStagePrepButtons(ctx, lay, state);
      drawSpotsRow(ctx, lay, state);
      drawGoodsGrid(ctx, lay, state);
      drawUtilAndCta(ctx, lay, state);
    } else if (state.phase === 'open') {
      drawOpenControls(ctx, lay, state, t);
    }

    drawParticlesAndFloats(ctx, state);

    if (state.rewardPreview) {
      drawRewardPreviewModal(ctx, lay, state);
    } else if (state.codexOpen) {
      drawCodexModal(ctx, lay, state);
    } else if (state.pauseOpen) {
      drawPauseModal(ctx, lay, state);
    } else if (state.encounterModal) {
      drawEncounterModal(ctx, lay, state);
    } else if (state.phase === 'summary') {
      drawSummaryModal(ctx, lay, state);
    } else if (state.phase === 'report') {
      drawReportModal(ctx, lay, state);
    }

    drawTierUpBanner(ctx, lay, state);
    drawToast(ctx, lay, state);

    ctx.restore();
    blitToWebGL(gl);
  }

  (function installMainClearHook() {
    function tryHook() {
      if (!window.canvas) return false;
      var gl = null;
      try { gl = window.canvas.getContext('webgl'); } catch (e) {}
      if (!gl) return false;
      if (gl.__nmHooked) return true;
      var origClear = gl.clear.bind(gl);
      var rendering = false;
      var hookedClear = function (mask) {
        origClear(mask);
        if (mask !== gl.COLOR_BUFFER_BIT || rendering) return;
        rendering = true;
        try {
          renderFrame(gl);
        } finally {
          rendering = false;
        }
      };
      try { gl.clear = hookedClear; } catch (e) {}
      gl.__nmHooked = true;
      return true;
    }
    if (!tryHook()) {
      var retry = function () {
        if (!tryHook()) requestAnimationFrame(retry);
      };
      requestAnimationFrame(retry);
    }
  })();

  NM.Render = {
    renderFrame: renderFrame
  };
})();
