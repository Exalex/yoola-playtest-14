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
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function fillRound(ctx, x, y, w, h, r, fill, stroke, lineW) {
    rrect(ctx, x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW || 1.5;
      ctx.stroke();
    }
  }

  function formatMoney(num) {
    var n = Math.floor(num || 0);
    if (n >= 100000) return (n / 10000).toFixed(1) + '万';
    return String(n);
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    var str = String(text || '');
    var lines = [];
    var cur = '';
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        continue;
      }
      var next = cur + ch;
      if (ctx.measureText(next).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (maxLines && lines.length >= maxLines) break;
      } else {
        cur = next;
      }
    }
    if (cur && (!maxLines || lines.length < maxLines)) {
      lines.push(cur);
    }
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
    }
    return lines;
  }

  function fitText(ctx, text, maxW) {
    var str = String(text || '');
    if (ctx.measureText(str).width <= maxW) return str;
    while (str.length > 1 && ctx.measureText(str + '…').width > maxW) {
      str = str.slice(0, -1);
    }
    return str + '…';
  }

  function ensureGl(gl) {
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
      if (_offCanvas) _offCtx = _offCanvas.getContext('2d');
    }
    if (!_offCanvas || !_offCtx) return false;
    if (_offCanvas.width !== physW || _offCanvas.height !== physH) {
      _offCanvas.width = physW;
      _offCanvas.height = physH;
    }
    return true;
  }

  // ── 1. 全局背景（5阶随店铺升级演变） ──────────────────────────────────────────
  function drawPageBg(ctx, w, h, tier) {
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    if (tier === 1) {
      grad.addColorStop(0, '#131924');
      grad.addColorStop(0.55, '#192231');
      grad.addColorStop(1, '#0F141D');
    } else if (tier === 2) {
      grad.addColorStop(0, '#101B2B');
      grad.addColorStop(0.55, '#16253A');
      grad.addColorStop(1, '#0E1520');
    } else if (tier === 3) {
      grad.addColorStop(0, '#0D1E26');
      grad.addColorStop(0.55, '#132B36');
      grad.addColorStop(1, '#0B141A');
    } else if (tier === 4) {
      grad.addColorStop(0, '#1D1812');
      grad.addColorStop(0.55, '#262018');
      grad.addColorStop(1, '#110E0B');
    } else {
      grad.addColorStop(0, '#120D24');
      grad.addColorStop(0.55, '#191438');
      grad.addColorStop(1, '#0B0D18');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.04)';
    ctx.lineWidth = 1;
    var step = 28;
    for (var gx = 0; gx < w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (var gy = 0; gy < h; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }
  }

  // ── 2. 顶部安全区 HUD（流动资金 + 4按钮 + 四维状态条 + 5阶升阶条 + 天数） ────────
  function drawTopHud(ctx, ui, S, nowSec) {
    var G = AIGCUtils.Game;
    var tierCfg = G.getShopTierCfg(S.shopTier);
    var nextCfg = G.getNextShopTierCfg();

    // Row 1: 资金钱箱
    var cb = ui.cashBox;
    var pulse = 1 + S.cashPulse * 0.055;
    ctx.save();
    ctx.translate(cb.x + cb.w * 0.5, cb.y + cb.h * 0.5);
    ctx.scale(pulse, pulse);
    ctx.translate(-(cb.x + cb.w * 0.5), -(cb.y + cb.h * 0.5));
    var cbGrad = ctx.createLinearGradient(cb.x, cb.y, cb.x, cb.y + cb.h);
    cbGrad.addColorStop(0, '#273549');
    cbGrad.addColorStop(1, '#1A2434');
    fillRound(ctx, cb.x, cb.y, cb.w, cb.h, 11, cbGrad, '#FFB020', 1.5);

    var coinX = cb.x + 19;
    var coinY = cb.y + cb.h * 0.5;
    ctx.beginPath();
    ctx.arc(coinX, coinY, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#FFB020';
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¥', coinX, coinY + 0.5);

    ctx.fillStyle = '#FFE082';
    ctx.font = 'bold 17px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(formatMoney(S.money), coinX + 16, cb.y + 15);

    var passive = G.getPassivePerSec();
    ctx.fillStyle = passive > 0 ? '#4ADE80' : '#94A3B8';
    ctx.font = '600 9.5px ' + FONT;
    ctx.fillText(passive > 0 ? ('自动 +' + passive + '/s') : ('总营 ¥' + formatMoney(S.totalRevenue)), coinX + 16, cb.y + 31);
    ctx.restore();

    // 快捷按钮：图鉴 / 音效 / 录屏 / 菜单
    drawIconBtn(ctx, ui.dexBtn, '图鉴', '#FFE082', S.btnBounce.dex || 0);
    drawIconBtn(ctx, ui.muteBtn, AIGCUtils.Audio.isMuted() ? '静音' : '音效', AIGCUtils.Audio.isMuted() ? '#64748B' : '#38BDF8', S.btnBounce.mute || 0);
    var recLabel = AIGCUtils.Platform.isRecording() ? '停录' : (AIGCUtils.Platform.hasRecordedVideo() ? '发布' : '录屏');
    var recCol = AIGCUtils.Platform.isRecording() ? '#FF3B5C' : '#F59E0B';
    drawIconBtn(ctx, ui.recBtn, recLabel, recCol, S.btnBounce.rec || 0);
    drawIconBtn(ctx, ui.pauseBtn, '菜单', '#E2E8F0', S.btnBounce.pause || 0);

    // Row 2: 四维状态胶囊（备件库存+补货 / 口碑声誉 / 老板精力+歇息）
    drawStatPill(ctx, ui.stockPill, '备件', S.stock, S.stock < 22 ? '#FF3B5C' : '#38BDF8', '+补', S.stock < 22, nowSec);
    drawStatPill(ctx, ui.repPill, '口碑', S.reputation, S.reputation < 38 ? '#FF3B5C' : (S.reputation >= 80 ? '#FFE082' : '#4ADE80'), '诚' + S.integrity, S.reputation < 38, nowSec);
    drawStatPill(ctx, ui.energyPill, '精力', S.energy, S.energy < 25 ? '#FF3B5C' : '#F59E0B', '+歇', S.energy < 25, nowSec);

    // Row 3: 5阶店铺升阶进度条
    var tb = ui.tierBar;
    var canUp = G.canUpgradeShopTier();
    var tbGrad = ctx.createLinearGradient(tb.x, tb.y, tb.x + tb.w, tb.y);
    if (canUp) {
      tbGrad.addColorStop(0, '#D97706');
      tbGrad.addColorStop(1, '#F59E0B');
    } else {
      tbGrad.addColorStop(0, '#1E293B');
      tbGrad.addColorStop(1, '#263449');
    }
    fillRound(ctx, tb.x, tb.y, tb.w, tb.h, 9, tbGrad, canUp ? '#FEF082' : tierCfg.accent, canUp ? 2 : 1.2);

    if (nextCfg) {
      var ratio = Math.max(0, Math.min(1, S.money / nextCfg.threshold));
      if (!canUp && ratio > 0.01) {
        ctx.save();
        rrect(ctx, tb.x + 1, tb.y + 1, tb.w - 2, tb.h - 2, 8);
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 176, 32, 0.28)';
        ctx.fillRect(tb.x + 1, tb.y + 1, (tb.w - 2) * ratio, tb.h - 2);
        ctx.restore();
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = canUp ? '#111827' : '#F8FAFC';
      ctx.font = 'bold 11.5px ' + FONT;
      var txt = canUp
        ? ('★ 点此升阶 → ' + nextCfg.name)
        : (tierCfg.badge + ' · 升阶 ¥' + nextCfg.threshold);
      ctx.fillText(fitText(ctx, txt, tb.w - 16), tb.x + 8, tb.y + tb.h * 0.5 + 0.5);
    } else {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#E9D5FF';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText('★ 5阶殿堂 · 霓虹超跑定制殿堂', tb.x + 8, tb.y + tb.h * 0.5 + 0.5);
    }

    // 右侧25天进度胶囊
    var dp = ui.dayPill;
    var isExamDay = (S.day % 5 === 0);
    fillRound(ctx, dp.x, dp.y, dp.w, dp.h, 9, isExamDay ? '#3B1D2A' : '#1E293B', isExamDay ? '#FF3B5C' : '#38BDF8', 1.2);
    ctx.fillStyle = isExamDay ? '#FDA4AF' : '#38BDF8';
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('第' + S.day + '/25天 ' + S.dayOrdersDone + '/' + S.dayTargetOrders, dp.x + dp.w * 0.5, dp.y + dp.h * 0.5 + 0.5);

    // 活跃增益小标
    var badgeX = ui.stage.x + 8;
    var badgeY = ui.stage.y + 40;
    if (S.turboSec > 0) {
      fillRound(ctx, badgeX, badgeY, 88, 20, 10, 'rgba(14,165,233,0.9)', '#BAE6FD', 1);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 9.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('涡轮x3 ' + Math.ceil(S.turboSec) + 's', badgeX + 44, badgeY + 10.5);
      badgeX += 94;
    }
    if (S.masterSec > 0) {
      fillRound(ctx, badgeX, badgeY, 88, 20, 10, 'rgba(34,197,94,0.9)', '#BBF7D0', 1);
      ctx.fillStyle = '#052E16';
      ctx.font = 'bold 9.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('金牌大师 ' + Math.ceil(S.masterSec) + 's', badgeX + 44, badgeY + 10.5);
    }
  }

  function drawStatPill(ctx, rect, label, val, color, actionTag, warn, nowSec) {
    var borderCol = warn && Math.sin(nowSec * 9) > 0 ? '#FF3B5C' : '#334155';
    fillRound(ctx, rect.x, rect.y, rect.w, rect.h, 8, '#162030', borderCol, warn ? 1.6 : 1);

    // 底部微进度条
    var barW = rect.w - 10;
    var ratio = Math.max(0, Math.min(1, (val || 0) / 100));
    fillRound(ctx, rect.x + 5, rect.y + rect.h - 6, barW, 3.5, 2, '#0F172A', null);
    if (ratio > 0.02) {
      fillRound(ctx, rect.x + 5, rect.y + rect.h - 6, Math.max(4, barW * ratio), 3.5, 2, color, null);
    }

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 10.5px ' + FONT;
    ctx.fillText(label + ' ' + Math.round(val), rect.x + 6, rect.y + 11.5);

    if (actionTag) {
      ctx.textAlign = 'right';
      ctx.fillStyle = color;
      ctx.font = 'bold 9.5px ' + FONT;
      ctx.fillText(actionTag, rect.x + rect.w - 5, rect.y + 11.5);
    }
  }

  function drawIconBtn(ctx, rect, label, color, bounce) {
    var sc = 1 - bounce * 0.1;
    ctx.save();
    ctx.translate(rect.x + rect.w * 0.5, rect.y + rect.h * 0.5);
    ctx.scale(sc, sc);
    ctx.translate(-(rect.x + rect.w * 0.5), -(rect.y + rect.h * 0.5));
    fillRound(ctx, rect.x, rect.y, rect.w, rect.h, 9, '#1E293B', color, 1.2);
    ctx.fillStyle = color;
    ctx.font = 'bold 10px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 0.5);
    ctx.restore();
  }

  // ── 3. 主修车舞台（5阶实景店铺 + 排队顾客 + 氛围蒸汽 + 举升机 + 龙门架 + 学徒） ──
  function drawGarageStage(ctx, ui, S, nowSec) {
    var st = ui.stage;
    var tierCfg = AIGCUtils.Game.getShopTierCfg(S.shopTier);

    ctx.save();
    rrect(ctx, st.x, st.y, st.w, st.h, 15);
    ctx.clip();

    var extBg = AIGCUtils.Platform.getArtImage(tierCfg.artKey);
    if (extBg) {
      ctx.drawImage(extBg, st.x, st.y, st.w, st.h);
      ctx.fillStyle = 'rgba(10, 15, 24, 0.25)';
      ctx.fillRect(st.x, st.y, st.w, st.h);
    } else {
      drawProceduralShopBg(ctx, st, S.shopTier, tierCfg, S, nowSec);
    }

    // 排队顾客动态（随口碑变化数量）
    drawQueueCustomers(ctx, st, S.reputation, S.shopTier, nowSec);

    // 氛围水雾/蒸汽粒子
    for (var si = 0; si < S.ambientSteam.length; si++) {
      var sm = S.ambientSteam[si];
      var sa = Math.max(0, Math.min(0.22, (sm.t / sm.maxT) * 0.22));
      ctx.beginPath();
      ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
      ctx.fillStyle = S.shopTier >= 5 ? ('rgba(26,209,255,' + sa + ')') : ('rgba(226,232,240,' + sa + ')');
      ctx.fill();
    }

    if (S.upgrades.lift > 0 || S.shopTier >= 3) {
      drawHydraulicLift(ctx, st, ui.carRect, S.shopTier);
    }
    if (S.upgrades.gantry > 0 || S.masterSec > 0) {
      drawWashGantry(ctx, st, ui.carRect, S.gantryPhase, S.stepName === 'wash');
    }
    if (S.upgrades.apprentice > 0 || S.masterSec > 0) {
      drawMechanicBuddy(ctx, st, S.masterSec > 0, nowSec);
    }
    if (S.car) {
      drawActiveVehicle(ctx, ui, S, nowSec);
    }

    drawStageHeader(ctx, st, S);

    // VIP限量超跑加急单角标（30秒后亮起）
    if (S.vipReady) {
      var vb = ui.vipBtn;
      var pulse = 0.94 + Math.sin(nowSec * 6) * 0.06;
      ctx.save();
      ctx.translate(vb.x + vb.w * 0.5, vb.y + vb.h * 0.5);
      ctx.scale(pulse, pulse);
      ctx.translate(-(vb.x + vb.w * 0.5), -(vb.y + vb.h * 0.5));
      var vGrad = ctx.createLinearGradient(vb.x, vb.y, vb.x + vb.w, vb.y + vb.h);
      vGrad.addColorStop(0, '#FF3B5C');
      vGrad.addColorStop(1, '#F59E0B');
      fillRound(ctx, vb.x, vb.y, vb.w, vb.h, 14, vGrad, '#FEF082', 1.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('▶ 超跑加急单', vb.x + vb.w * 0.5, vb.y + vb.h * 0.5 + 0.5);
      ctx.restore();
    }

    // 连击倍率气泡（避开龙门架导轨，清爽无重叠）
    if (S.combo >= 2) {
      var cx = st.x + 10;
      var cy = st.y + 86;
      fillRound(ctx, cx, cy, 72, 24, 12, 'rgba(245,158,11,0.92)', '#FEF082', 1.3);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('连击 x' + S.combo, cx + 36, cy + 12.5);
    }

    drawStepControls(ctx, ui, S, nowSec);
    ctx.restore();

    rrect(ctx, st.x, st.y, st.w, st.h, 15);
    ctx.strokeStyle = S.turboSec > 0 ? '#1AD1FF' : tierCfg.accent;
    ctx.lineWidth = S.turboSec > 0 ? 2.4 : 1.5;
    ctx.stroke();
  }

  function drawQueueCustomers(ctx, st, rep, tier, nowSec) {
    var count = rep >= 80 ? 3 : (rep >= 45 ? 2 : 1);
    var horizonY = st.y + st.h * 0.60;
    var baseX = st.x + st.w - 30;
    var colors = ['#38BDF8', '#F59E0B', '#EC4899'];
    for (var i = 0; i < count; i++) {
      var x = baseX - i * 24;
      var bob = Math.sin(nowSec * 3.5 + i * 1.4) * 2;
      var y = horizonY - 12 + bob;
      ctx.save();
      ctx.globalAlpha = tier >= 4 ? 0.78 : 0.65;
      ctx.fillStyle = colors[i % colors.length];
      fillRound(ctx, x - 6, y, 12, 16, 4, colors[i % colors.length], null);
      ctx.beginPath();
      ctx.arc(x, y - 6, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FDBA74';
      ctx.fill();
      ctx.restore();
    }
  }

  function drawProceduralShopBg(ctx, st, tier, tierCfg, S, nowSec) {
    var horizonY = st.y + st.h * 0.62;

    if (tier === 1) {
      // 1阶：路边铁皮修车摊
      var sky = ctx.createLinearGradient(st.x, st.y, st.x, horizonY);
      sky.addColorStop(0, '#1E293B');
      sky.addColorStop(1, '#334155');
      ctx.fillStyle = sky;
      ctx.fillRect(st.x, st.y, st.w, horizonY - st.y);

      // 红砖矮墙
      ctx.fillStyle = '#47362D';
      ctx.fillRect(st.x, horizonY - 54, st.w, 54);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (var by = horizonY - 54; by < horizonY; by += 14) {
        ctx.beginPath();
        ctx.moveTo(st.x, by);
        ctx.lineTo(st.x + st.w, by);
        ctx.stroke();
      }

      // 蓝白相间防雨帆布棚
      var stripeW = 28;
      for (var sx = st.x; sx < st.x + st.w; sx += stripeW) {
        var idx = Math.floor((sx - st.x) / stripeW);
        ctx.fillStyle = idx % 2 === 0 ? '#0284C7' : '#E2E8F0';
        ctx.fillRect(sx, st.y + 34, stripeW, 22);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(st.x, st.y + 54, st.w, 5);

      // 木牌
      fillRound(ctx, st.x + 12, st.y + 62, 104, 24, 6, '#991B1B', '#FDE047', 1.4);
      ctx.fillStyle = '#FEF08A';
      ctx.font = 'bold 10.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tierCfg.signText, st.x + 64, st.y + 74.5);

      // 柏油路
      var road = ctx.createLinearGradient(st.x, horizonY, st.x, st.y + st.h);
      road.addColorStop(0, '#2B313B');
      road.addColorStop(1, '#1A1E26');
      ctx.fillStyle = road;
      ctx.fillRect(st.x, horizonY, st.w, st.y + st.h - horizonY);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(st.x, horizonY, st.w, 4);

      // 红色打气筒与旧轮胎
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(st.x + 16, horizonY - 26, 10, 32);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(st.x + 11, horizonY - 30, 20, 4);
    } else if (tier === 2) {
      // 2阶：社区快修洗车铺
      var wall = ctx.createLinearGradient(st.x, st.y, st.x, horizonY);
      wall.addColorStop(0, '#1E2A3B');
      wall.addColorStop(1, '#2B3B52');
      ctx.fillStyle = wall;
      ctx.fillRect(st.x, st.y, st.w, horizonY - st.y);

      ctx.fillStyle = '#334155';
      ctx.fillRect(st.x + 16, st.y + 38, st.w - 32, 32);
      ctx.strokeStyle = '#475569';
      for (var ry = st.y + 44; ry < st.y + 70; ry += 7) {
        ctx.beginPath();
        ctx.moveTo(st.x + 16, ry);
        ctx.lineTo(st.x + st.w - 16, ry);
        ctx.stroke();
      }

      fillRound(ctx, st.x + st.w * 0.5 - 74, st.y + 40, 148, 24, 6, '#B91C1C', '#FDE047', 1.5);
      ctx.fillStyle = '#FEF9C3';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tierCfg.signText, st.x + st.w * 0.5, st.y + 52.5);

      fillRound(ctx, st.x + 16, horizonY - 50, 56, 34, 5, '#0F172A', '#38BDF8', 1);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      for (var ti = 0; ti < 4; ti++) {
        ctx.beginPath();
        ctx.moveTo(st.x + 26 + ti * 12, horizonY - 42);
        ctx.lineTo(st.x + 26 + ti * 12, horizonY - 22);
        ctx.stroke();
      }

      var floor2 = ctx.createLinearGradient(st.x, horizonY, st.x, st.y + st.h);
      floor2.addColorStop(0, '#1E3A5F');
      floor2.addColorStop(1, '#122238');
      ctx.fillStyle = floor2;
      ctx.fillRect(st.x, horizonY, st.w, st.y + st.h - horizonY);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(st.x, horizonY, st.w, 3);
    } else if (tier === 3) {
      // 3阶：专业汽修精洗中心
      var wall3 = ctx.createLinearGradient(st.x, st.y, st.x, horizonY);
      wall3.addColorStop(0, '#0F1D24');
      wall3.addColorStop(1, '#18303B');
      ctx.fillStyle = wall3;
      ctx.fillRect(st.x, st.y, st.w, horizonY - st.y);

      for (var li = 0; li < 3; li++) {
        var lx = st.x + 22 + li * ((st.w - 44) / 3);
        fillRound(ctx, lx, st.y + 40, 70, 6, 3, '#67E8F9', null);
      }

      fillRound(ctx, st.x + st.w * 0.5 - 80, st.y + 52, 160, 23, 6, '#064E3B', '#34D399', 1.5);
      ctx.fillStyle = '#A7F3D0';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tierCfg.signText, st.x + st.w * 0.5, st.y + 64);

      var floor3 = ctx.createLinearGradient(st.x, horizonY, st.x, st.y + st.h);
      floor3.addColorStop(0, '#1F2937');
      floor3.addColorStop(1, '#111827');
      ctx.fillStyle = floor3;
      ctx.fillRect(st.x, horizonY, st.w, st.y + st.h - horizonY);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(st.x, horizonY, st.w, 3);
    } else if (tier === 4) {
      // 4阶：奢华名车美容工坊（全景玻璃幕墙 + 暖金无尘镀晶间）
      var wall4 = ctx.createLinearGradient(st.x, st.y, st.x, horizonY);
      wall4.addColorStop(0, '#1E1B16');
      wall4.addColorStop(1, '#2D261C');
      ctx.fillStyle = wall4;
      ctx.fillRect(st.x, st.y, st.w, horizonY - st.y);

      // 玻璃幕墙与城市远景灯火
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.22)';
      ctx.lineWidth = 1.5;
      for (var gx = st.x + 48; gx < st.x + st.w - 20; gx += 58) {
        ctx.beginPath();
        ctx.moveTo(gx, st.y + 38);
        ctx.lineTo(gx, horizonY);
        ctx.stroke();
      }
      // 顶部暖金射灯锥
      for (var sp = 0; sp < 3; sp++) {
        var sx4 = st.x + st.w * (0.22 + sp * 0.28);
        var cone = ctx.createLinearGradient(sx4, st.y + 42, sx4, horizonY);
        cone.addColorStop(0, 'rgba(255, 224, 130, 0.28)');
        cone.addColorStop(1, 'rgba(255, 224, 130, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(sx4 - 14, st.y + 42);
        ctx.lineTo(sx4 + 14, st.y + 42);
        ctx.lineTo(sx4 + 46, horizonY);
        ctx.lineTo(sx4 - 46, horizonY);
        ctx.closePath();
        ctx.fill();
      }

      fillRound(ctx, st.x + st.w * 0.5 - 82, st.y + 40, 164, 24, 12, 'rgba(28, 22, 14, 0.9)', '#FFB020', 1.6);
      ctx.fillStyle = '#FFE082';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('◆ ' + tierCfg.signText + ' ◆', st.x + st.w * 0.5, st.y + 52.5);

      var floor4 = ctx.createLinearGradient(st.x, horizonY, st.x, st.y + st.h);
      floor4.addColorStop(0, '#27221B');
      floor4.addColorStop(1, '#12100C');
      ctx.fillStyle = floor4;
      ctx.fillRect(st.x, horizonY, st.w, st.y + st.h - horizonY);
      ctx.fillStyle = '#FFB020';
      ctx.fillRect(st.x, horizonY, st.w, 3);
    } else {
      // 5阶：霓虹超跑定制殿堂（蜂窝六边形LED阵列 + 碳纤发光展台）
      var wall5 = ctx.createLinearGradient(st.x, st.y, st.x, horizonY);
      wall5.addColorStop(0, '#120C28');
      wall5.addColorStop(1, '#1D1542');
      ctx.fillStyle = wall5;
      ctx.fillRect(st.x, st.y, st.w, horizonY - st.y);

      ctx.strokeStyle = 'rgba(26, 209, 255, 0.55)';
      ctx.lineWidth = 1.6;
      for (var hi = 0; hi < 5; hi++) {
        drawHex(ctx, st.x + 40 + hi * ((st.w - 80) / 4), st.y + 56, 15);
      }

      fillRound(ctx, st.x + st.w * 0.5 - 88, st.y + 40, 176, 24, 12, 'rgba(15, 23, 42, 0.9)', '#1AD1FF', 1.8);
      ctx.fillStyle = '#67E8F9';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ ' + tierCfg.signText + ' ★', st.x + st.w * 0.5, st.y + 52.5);

      var floor5 = ctx.createLinearGradient(st.x, horizonY, st.x, st.y + st.h);
      floor5.addColorStop(0, '#18142E');
      floor5.addColorStop(1, '#090B14');
      ctx.fillStyle = floor5;
      ctx.fillRect(st.x, horizonY, st.w, st.y + st.h - horizonY);

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(st.x + st.w * 0.5, horizonY + 38, st.w * 0.42, 22, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(26, 209, 255, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(168, 85, 247, ' + (0.58 + Math.sin(nowSec * 3) * 0.22) + ')';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }
    void S;
  }

  function drawHex(ctx, cx, cy, r) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = (Math.PI / 3) * i - Math.PI / 6;
      var px = cx + Math.cos(a) * r;
      var py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  function drawHydraulicLift(ctx, st, cr, tier) {
    var colCol = tier >= 5 ? '#A855F7' : (tier === 4 ? '#F59E0B' : '#0284C7');
    var postW = 11;
    var postTop = st.y + 74;
    var postBot = cr.y + cr.h + 16;
    fillRound(ctx, st.x + 12, postTop, postW, postBot - postTop, 3, colCol, '#E2E8F0', 1);
    fillRound(ctx, st.x + st.w - 12 - postW, postTop, postW, postBot - postTop, 3, colCol, '#E2E8F0', 1);
  }

  function drawWashGantry(ctx, st, cr, phase, isWashing) {
    var gx = cr.x + cr.w * (0.5 + Math.sin(phase) * 0.36);
    var topY = st.y + 68;
    ctx.save();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(cr.x - 10, topY, cr.w + 20, 4.5);
    fillRound(ctx, gx - 13, topY, 26, 13, 4, '#0EA5E9', '#E0F2FE', 1);
    if (isWashing) {
      var jetGrad = ctx.createLinearGradient(gx, topY + 13, gx, cr.y + cr.h * 0.8);
      jetGrad.addColorStop(0, 'rgba(26,209,255,0.65)');
      jetGrad.addColorStop(1, 'rgba(26,209,255,0.0)');
      ctx.fillStyle = jetGrad;
      ctx.beginPath();
      ctx.moveTo(gx - 6, topY + 13);
      ctx.lineTo(gx + 6, topY + 13);
      ctx.lineTo(gx + 22, cr.y + cr.h * 0.8);
      ctx.lineTo(gx - 22, cr.y + cr.h * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMechanicBuddy(ctx, st, isMaster, nowSec) {
    var bx = st.x + 34;
    var by = st.y + st.h * 0.62 + Math.sin(nowSec * 5) * 2.5;
    ctx.save();
    fillRound(ctx, bx - 10, by - 13, 20, 22, 6, isMaster ? '#F59E0B' : '#2563EB', '#F8FAFC', 1.2);
    ctx.beginPath();
    ctx.arc(bx, by - 21, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FDBA74';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by - 24, 9, Math.PI, Math.PI * 2);
    ctx.fillStyle = isMaster ? '#FACC15' : '#0EA5E9';
    ctx.fill();
    fillRound(ctx, bx - 20, by + 11, 40, 13, 6, 'rgba(15,23,42,0.85)', isMaster ? '#FFE082' : '#4ADE80', 1);
    ctx.fillStyle = isMaster ? '#FFE082' : '#4ADE80';
    ctx.font = 'bold 8.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isMaster ? '金牌大师' : '学徒开工', bx, by + 18);
    ctx.restore();
  }

  function drawStageHeader(ctx, st, S) {
    var headerGrad = ctx.createLinearGradient(st.x, st.y, st.x, st.y + 34);
    headerGrad.addColorStop(0, 'rgba(15, 23, 42, 0.92)');
    headerGrad.addColorStop(1, 'rgba(15, 23, 42, 0.55)');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(st.x, st.y, st.w, 34);

    if (!S.car) return;
    var meta = AIGCUtils.C.STEP_META[S.stepName] || AIGCUtils.C.STEP_META.pump;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = S.car.isVip ? '#FFE082' : '#F8FAFC';
    ctx.font = 'bold 12.5px ' + FONT;
    ctx.fillText(fitText(ctx, S.car.name + ' · ' + meta.label, st.w - 110), st.x + 10, st.y + 16);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#4ADE80';
    ctx.font = 'bold 12.5px ' + FONT;
    ctx.fillText('报酬 ¥' + S.car.payout, st.x + st.w - 10, st.y + 16);

    var totalSteps = S.car.steps.length;
    var startDotX = st.x + st.w * 0.5 - ((totalSteps - 1) * 14) * 0.5;
    for (var i = 0; i < totalSteps; i++) {
      ctx.beginPath();
      ctx.arc(startDotX + i * 14, st.y + 30, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i < S.stepIdx ? '#4ADE80' : (i === S.stepIdx ? meta.color : 'rgba(148,163,184,0.35)');
      ctx.fill();
    }
  }

  // ── 4. 车辆精细程序化绘制 + 泥巴层 + 螺栓 + 水流 + 镜面高光 ──────────────────
  function drawActiveVehicle(ctx, ui, S, nowSec) {
    var cr = ui.carRect;
    var car = S.car;
    var enterEase = 1 - Math.pow(1 - S.carEnterT, 3);
    var offsetX = (1 - enterEase) * (-ui.w * 0.65);
    if (S.carTransitioning) {
      offsetX = Math.pow(S.carExitT, 2) * (ui.w * 0.85);
    }
    var pumpBounce = (S.stepName === 'pump' && S.pumpHolding) ? (Math.sin(nowSec * 28) * 1.6) : 0;

    ctx.save();
    ctx.translate(offsetX, pumpBounce);

    ctx.beginPath();
    ctx.ellipse(cr.x + cr.w * 0.5, cr.y + cr.h * 0.92, cr.w * 0.44, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fill();

    var extClean = AIGCUtils.Platform.getArtImage(car.cleanKey);
    if (extClean) {
      ctx.drawImage(extClean, cr.x, cr.y, cr.w, cr.h);
    } else {
      drawProceduralCarBody(ctx, cr, car, S);
    }

    if (S.stepName === 'wash') {
      drawMudOverlay(ctx, cr, S, car);
    }

    if (S.shineSweep > 0 || car.polished || S.stepName === 'polish') {
      var sweepPos = S.shineSweep > 0 ? (1 - S.shineSweep) : ((nowSec * 0.45) % 1.4 - 0.2);
      if (sweepPos >= -0.2 && sweepPos <= 1.2) {
        ctx.save();
        rrect(ctx, cr.x + cr.w * 0.08, cr.y + cr.h * 0.14, cr.w * 0.84, cr.h * 0.64, 24);
        ctx.clip();
        var sx = cr.x + sweepPos * cr.w;
        var shGrad = ctx.createLinearGradient(sx - 28, cr.y, sx + 28, cr.y + cr.h);
        shGrad.addColorStop(0, 'rgba(255,255,255,0)');
        shGrad.addColorStop(0.5, car.polished ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0.34)');
        shGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = shGrad;
        ctx.fillRect(sx - 35, cr.y, 70, cr.h);
        ctx.restore();
      }
    }

    if (S.stepName === 'wrench') {
      drawBoltsOverlay(ctx, cr, S, nowSec);
    }
    if (S.stepName === 'wash' && S.sprayActive) {
      drawWaterJet(ctx, ui.stage, S.sprayX, S.sprayY, S.turboSec > 0, nowSec);
    }
    if (S.stepName === 'polish' && S.sprayActive) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(S.polishSparkleX, S.polishSparkleY, 24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(232, 121, 249, 0.28)';
      ctx.fill();
      ctx.strokeStyle = '#F5D0FE';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawProceduralCarBody(ctx, cr, car, S) {
    var x = cr.x, y = cr.y, w = cr.w, h = cr.h;
    var main = car.paintMain;
    var acc = car.paintAccent;
    var rimCol = car.wheelUpgraded ? '#FFE082' : '#CBD5E1';
    var tireExtra = (S.stepName === 'pump') ? (S.pumpValue * 4.2) : 0;

    var bodyGrad = ctx.createLinearGradient(x, y + h * 0.15, x, y + h * 0.85);
    bodyGrad.addColorStop(0, acc);
    bodyGrad.addColorStop(0.42, main);
    bodyGrad.addColorStop(1, '#0F172A');

    if (car.bodyKind === 'ebike') {
      fillRound(ctx, x + w * 0.14, y + h * 0.18, w * 0.24, h * 0.34, 8, main, '#FFFFFF', 1.5);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.18, y + h * 0.56);
      ctx.lineTo(x + w * 0.42, y + h * 0.56);
      ctx.lineTo(x + w * 0.54, y + h * 0.72);
      ctx.lineTo(x + w * 0.70, y + h * 0.72);
      ctx.lineTo(x + w * 0.78, y + h * 0.34);
      ctx.lineTo(x + w * 0.68, y + h * 0.30);
      ctx.lineTo(x + w * 0.62, y + h * 0.62);
      ctx.lineTo(x + w * 0.44, y + h * 0.62);
      ctx.lineTo(x + w * 0.38, y + h * 0.48);
      ctx.lineTo(x + w * 0.18, y + h * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      fillRound(ctx, x + w * 0.34, y + h * 0.42, w * 0.22, h * 0.1, 6, '#1E293B', '#64748B', 1);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.68, y + h * 0.30);
      ctx.lineTo(x + w * 0.65, y + h * 0.16);
      ctx.lineTo(x + w * 0.75, y + h * 0.16);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + w * 0.79, y + h * 0.34, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#FEF08A';
      ctx.fill();

      drawWheel(ctx, x + w * 0.28, y + h * 0.76, 21 + tireExtra, rimCol, car.wheelUpgraded);
      drawWheel(ctx, x + w * 0.74, y + h * 0.76, 21 + tireExtra, rimCol, car.wheelUpgraded);
      return;
    }

    if (car.bodyKind === 'supercar') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.06, y + h * 0.34);
      ctx.lineTo(x + w * 0.18, y + h * 0.36);
      ctx.lineTo(x + w * 0.16, y + h * 0.48);
      ctx.lineTo(x + w * 0.10, y + h * 0.48);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.08, y + h * 0.72);
      ctx.lineTo(x + w * 0.10, y + h * 0.46);
      ctx.quadraticCurveTo(x + w * 0.32, y + h * 0.20, x + w * 0.58, y + h * 0.26);
      ctx.quadraticCurveTo(x + w * 0.84, y + h * 0.38, x + w * 0.94, y + h * 0.56);
      ctx.lineTo(x + w * 0.93, y + h * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      var glass = ctx.createLinearGradient(x + w * 0.32, y + h * 0.26, x + w * 0.66, y + h * 0.46);
      glass.addColorStop(0, '#0F172A');
      glass.addColorStop(0.5, '#38BDF8');
      glass.addColorStop(1, '#0F172A');
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.28, y + h * 0.45);
      ctx.quadraticCurveTo(x + w * 0.44, y + h * 0.25, x + w * 0.66, y + h * 0.36);
      ctx.lineTo(x + w * 0.62, y + h * 0.46);
      ctx.closePath();
      ctx.fill();

      fillRound(ctx, x + w * 0.42, y + h * 0.55, w * 0.20, h * 0.11, 4, '#0F172A', acc, 1);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.80, y + h * 0.50);
      ctx.lineTo(x + w * 0.92, y + h * 0.55);
      ctx.lineTo(x + w * 0.86, y + h * 0.59);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FF3B5C';
      ctx.fillRect(x + w * 0.08, y + h * 0.50, 10, 6);

      drawWheel(ctx, x + w * 0.26, y + h * 0.74, 23 + tireExtra, car.wheelUpgraded ? '#FFE082' : '#38BDF8', true);
      drawWheel(ctx, x + w * 0.76, y + h * 0.74, 23 + tireExtra, car.wheelUpgraded ? '#FFE082' : '#38BDF8', true);
      return;
    }

    var isVan = car.bodyKind === 'van';
    var isSuv = car.bodyKind === 'suv';
    var topStartX = isVan ? 0.10 : (isSuv ? 0.16 : 0.24);
    var topEndX = isVan ? 0.84 : (isSuv ? 0.68 : 0.66);
    var roofY = isVan ? 0.18 : (isSuv ? 0.20 : 0.24);

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.08, y + h * 0.74);
    ctx.lineTo(x + w * 0.08, y + h * 0.46);
    ctx.lineTo(x + w * topStartX, y + h * roofY);
    ctx.lineTo(x + w * topEndX, y + h * roofY);
    ctx.lineTo(x + w * 0.82, y + h * 0.44);
    ctx.lineTo(x + w * 0.93, y + h * 0.50);
    ctx.lineTo(x + w * 0.93, y + h * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    fillRound(ctx, x + w * (topStartX + 0.04), y + h * (roofY + 0.05), w * (topEndX - topStartX - 0.04), h * 0.20, 6, '#0F172A', '#38BDF8', 1.2);
    fillRound(ctx, x + w * 0.86, y + h * 0.52, w * 0.07, h * 0.11, 3, '#FEF08A', null);
    fillRound(ctx, x + w * 0.08, y + h * 0.52, w * 0.05, h * 0.12, 3, '#EF4444', null);

    drawWheel(ctx, x + w * 0.26, y + h * 0.76, 22 + tireExtra, rimCol, car.wheelUpgraded);
    drawWheel(ctx, x + w * 0.74, y + h * 0.76, 22 + tireExtra, rimCol, car.wheelUpgraded);
  }

  function drawWheel(ctx, cx, cy, r, rimColor, forged) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
    ctx.fillStyle = rimColor;
    ctx.fill();

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = forged ? 2.2 : 1.6;
    var spokes = forged ? 5 : 4;
    for (var i = 0; i < spokes; i++) {
      var a = (Math.PI * 2 / spokes) * i;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r * 0.54, cy + Math.sin(a) * r * 0.54);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = forged ? '#FF3B5C' : '#475569';
    ctx.fill();
    ctx.restore();
  }

  function traceCarClipPath(ctx, cr, car) {
    var x = cr.x, y = cr.y, w = cr.w, h = cr.h;
    ctx.beginPath();
    if (car.bodyKind === 'ebike') {
      ctx.rect(x + w * 0.12, y + h * 0.16, w * 0.72, h * 0.74);
    } else if (car.bodyKind === 'supercar') {
      ctx.moveTo(x + w * 0.07, y + h * 0.75);
      ctx.lineTo(x + w * 0.09, y + h * 0.45);
      ctx.quadraticCurveTo(x + w * 0.32, y + h * 0.19, x + w * 0.58, y + h * 0.25);
      ctx.quadraticCurveTo(x + w * 0.85, y + h * 0.37, x + w * 0.95, y + h * 0.56);
      ctx.lineTo(x + w * 0.94, y + h * 0.76);
      ctx.closePath();
    } else {
      var isVan = car.bodyKind === 'van';
      var isSuv = car.bodyKind === 'suv';
      var topStartX = isVan ? 0.10 : (isSuv ? 0.16 : 0.24);
      var topEndX = isVan ? 0.84 : (isSuv ? 0.68 : 0.66);
      var roofY = isVan ? 0.18 : (isSuv ? 0.20 : 0.24);
      ctx.moveTo(x + w * 0.08, y + h * 0.76);
      ctx.lineTo(x + w * 0.08, y + h * 0.46);
      ctx.lineTo(x + w * topStartX, y + h * roofY);
      ctx.lineTo(x + w * topEndX, y + h * roofY);
      ctx.lineTo(x + w * 0.82, y + h * 0.44);
      ctx.lineTo(x + w * 0.93, y + h * 0.50);
      ctx.lineTo(x + w * 0.93, y + h * 0.76);
      ctx.closePath();
    }
  }

  function drawMudOverlay(ctx, cr, S, car) {
    var rows = AIGCUtils.Game.MUD_ROWS;
    var cols = AIGCUtils.Game.MUD_COLS;
    var cw = cr.w / cols;
    var ch = cr.h / rows;

    ctx.save();
    traceCarClipPath(ctx, cr, car || S.car);
    ctx.clip();
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (!S.mudGrid[r] || !S.mudGrid[r][c]) continue;
        var mx = cr.x + (c + 0.5) * cw;
        var my = cr.y + (r + 0.5) * ch;
        var seed = (r * 13 + c * 7) % 5;
        var rad = Math.max(cw, ch) * (0.64 + seed * 0.05);
        ctx.beginPath();
        ctx.arc(mx, my, rad, 0, Math.PI * 2);
        ctx.fillStyle = seed % 2 === 0 ? 'rgba(104, 63, 30, 0.95)' : 'rgba(126, 80, 40, 0.93)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(mx + 3, my + 2, rad * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(70, 42, 19, 0.78)';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawWaterJet(ctx, st, tx, ty, isTurbo, nowSec) {
    var ox = st.x + st.w * 0.88;
    var oy = st.y + st.h - 22;
    ctx.save();
    ctx.strokeStyle = isTurbo ? '#FFE082' : '#1AD1FF';
    ctx.lineWidth = isTurbo ? 12 : 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = isTurbo ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    var r = (isTurbo ? 30 : 22) + Math.sin(nowSec * 30) * 4;
    ctx.beginPath();
    ctx.arc(tx, ty, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(26, 209, 255, 0.25)';
    ctx.fill();
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawBoltsOverlay(ctx, cr, S, nowSec) {
    for (var i = 0; i < S.bolts.length; i++) {
      var b = S.bolts[i];
      var bx = cr.x + b.rx * cr.w;
      var by = cr.y + b.ry * cr.h;
      ctx.save();
      if (!b.tight) {
        var pulse = 15 + Math.sin(nowSec * 9 + i) * 3;
        ctx.beginPath();
        ctx.arc(bx, by, pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 176, 32, 0.25)';
        ctx.fill();
        ctx.strokeStyle = '#FFB020';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#FFE082';
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#22C55E';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', bx, by + 0.5);
      }
      ctx.restore();
    }

    if (S.wrenchAnim) {
      var wa = S.wrenchAnim;
      var ang = (1 - wa.t / wa.maxT) * 1.4 - 0.7;
      ctx.save();
      ctx.translate(wa.x, wa.y);
      ctx.rotate(ang);
      fillRound(ctx, -6, -26, 12, 32, 4, '#F59E0B', '#FEF082', 1.5);
      fillRound(ctx, -12, -32, 24, 12, 4, '#E2E8F0', '#334155', 1.2);
      ctx.restore();
    }
  }

  // ── 5. 舞台底部工序操控区 ───────────────────────────────────────────────────
  function drawStepControls(ctx, ui, S, nowSec) {
    var st = ui.stage;
    var pb = ui.pumpBtn;
    var meta = AIGCUtils.C.STEP_META[S.stepName] || AIGCUtils.C.STEP_META.pump;

    if (S.stepName === 'pump') {
      var gx = st.x + 16;
      var gw = st.w - 32;
      var gy = pb.y - 24;
      var gh = 14;
      fillRound(ctx, gx, gy, gw, gh, 7, '#0F172A', '#475569', 1.2);

      ctx.fillStyle = 'rgba(34, 197, 94, 0.72)';
      ctx.fillRect(gx + gw * S.pumpGreenMin, gy + 2, gw * (S.pumpGreenMax - S.pumpGreenMin), gh - 4);
      ctx.fillStyle = 'rgba(255, 224, 130, 0.92)';
      ctx.fillRect(gx + gw * S.pumpPerfectMin, gy + 2, gw * (S.pumpPerfectMax - S.pumpPerfectMin), gh - 4);
      ctx.fillStyle = 'rgba(255, 59, 92, 0.75)';
      ctx.fillRect(gx + gw * 0.88, gy + 2, gw * 0.11, gh - 4);

      var px = gx + Math.min(1, S.pumpValue) * gw;
      fillRound(ctx, px - 4, gy - 4, 8, gh + 8, 3, '#FFFFFF', '#0F172A', 1.5);

      var sc = S.pumpHolding ? 0.96 : (1 + Math.sin(nowSec * 5) * 0.02);
      ctx.save();
      ctx.translate(pb.x + pb.w * 0.5, pb.y + pb.h * 0.5);
      ctx.scale(sc, sc);
      ctx.translate(-(pb.x + pb.w * 0.5), -(pb.y + pb.h * 0.5));
      var btnGrad = ctx.createLinearGradient(pb.x, pb.y, pb.x, pb.y + pb.h);
      if (S.pumpHolding) {
        btnGrad.addColorStop(0, '#22C55E');
        btnGrad.addColorStop(1, '#15803D');
      } else {
        btnGrad.addColorStop(0, '#FFB020');
        btnGrad.addColorStop(1, '#D97706');
      }
      fillRound(ctx, pb.x, pb.y, pb.w, pb.h, 20, btnGrad, '#FEF082', 1.7);
      ctx.fillStyle = S.pumpHolding ? '#FFFFFF' : '#111827';
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(S.pumpHolding ? '正在充气！进入绿区立即松手' : '按住打气 · 松手停在绿区！', pb.x + pb.w * 0.5, pb.y + pb.h * 0.5 + 0.5);
      ctx.restore();
      return;
    }

    var pct = 0;
    var label = meta.hint;
    if (S.stepName === 'wash') {
      pct = Math.min(1, S.mudCleaned / Math.max(1, S.mudTotal));
      label = '划屏高压冲泥 · 清洁度 ' + Math.round(pct * 100) + '%';
    } else if (S.stepName === 'wrench') {
      var tightCnt = 0;
      for (var i = 0; i < S.bolts.length; i++) if (S.bolts[i].tight) tightCnt++;
      pct = tightCnt / Math.max(1, S.bolts.length);
      label = '点击发光螺栓 · 换装新轮毂 ' + tightCnt + '/' + S.bolts.length;
    } else if (S.stepName === 'polish') {
      pct = Math.min(1, S.polishProgress);
      label = '左右摩擦镀晶 · 镜面光泽 ' + Math.round(pct * 100) + '%';
    }

    var barX = st.x + 16;
    var barW = st.w - 32;
    var barY = st.y + st.h - 40;
    fillRound(ctx, barX, barY, barW, 28, 14, 'rgba(15, 23, 42, 0.88)', meta.color, 1.5);
    if (pct > 0.02) {
      fillRound(ctx, barX + 2, barY + 2, Math.max(12, (barW - 4) * pct), 24, 12, meta.color, null);
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, barX + barW * 0.5, barY + 14.5);
  }

  // ── 6. 底部激励加速栏 & 4个设备学徒升级卡 ───────────────────────────────────
  function drawBottomDock(ctx, ui, S) {
    drawBoostBtn(
      ctx,
      ui.boostTurboBtn,
      S.turboSec > 0 ? ('涡轮已开 ' + Math.ceil(S.turboSec) + 's') : '▶ 超级涡轮60秒',
      '清泥修车效率 x3',
      '#0284C7',
      '#1AD1FF',
      S.btnBounce.boost_turbo || 0
    );

    drawBoostBtn(
      ctx,
      ui.boostMasterBtn,
      S.masterSec > 0 ? ('大师开工 ' + Math.ceil(S.masterSec) + 's') : '▶ 金牌大师60秒',
      '自动修车·流水 x4',
      '#15803D',
      '#4ADE80',
      S.btnBounce.boost_master || 0
    );

    var upgList = AIGCUtils.C.UPGRADES;
    for (var i = 0; i < upgList.length && i < ui.upgradeCards.length; i++) {
      var upg = upgList[i];
      var card = ui.upgradeCards[i];
      var lv = S.upgrades[upg.id] || 0;
      var maxed = lv >= upg.maxLevel;
      var cost = AIGCUtils.C.getUpgradeCost(upg, lv);
      var afford = !maxed && S.money >= cost;
      var bounce = S.btnBounce['upg_' + upg.id] || 0;
      var sc = 1 - bounce * 0.08;

      ctx.save();
      ctx.translate(card.x + card.w * 0.5, card.y + card.h * 0.5);
      ctx.scale(sc, sc);
      ctx.translate(-(card.x + card.w * 0.5), -(card.y + card.h * 0.5));

      var cGrad = ctx.createLinearGradient(card.x, card.y, card.x, card.y + card.h);
      cGrad.addColorStop(0, afford ? '#263954' : '#1A2434');
      cGrad.addColorStop(1, '#111827');
      fillRound(ctx, card.x, card.y, card.w, card.h, 11, cGrad, afford ? upg.color : '#334155', afford ? 1.8 : 1.1);
      fillRound(ctx, card.x + 8, card.y + 6, card.w - 16, 3.5, 2, upg.color, null);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(upg.shortName, card.x + card.w * 0.5, card.y + 23);

      ctx.fillStyle = upg.color;
      ctx.font = 'bold 10.5px ' + FONT;
      ctx.fillText('Lv.' + lv, card.x + card.w * 0.5, card.y + 39);

      var priceBg = maxed ? '#334155' : (afford ? '#22C55E' : '#1E293B');
      fillRound(ctx, card.x + 5, card.y + card.h - 25, card.w - 10, 20, 7, priceBg, afford ? '#BBF7D0' : '#475569', 1);
      ctx.fillStyle = maxed ? '#94A3B8' : (afford ? '#052E16' : '#94A3B8');
      ctx.font = 'bold 10.5px ' + FONT;
      ctx.fillText(maxed ? '已满级' : ('¥' + cost), card.x + card.w * 0.5, card.y + card.h - 15);
      ctx.restore();
    }
  }

  function drawBoostBtn(ctx, rect, title, sub, colA, colB, bounce) {
    var sc = 1 - bounce * 0.08;
    ctx.save();
    ctx.translate(rect.x + rect.w * 0.5, rect.y + rect.h * 0.5);
    ctx.scale(sc, sc);
    ctx.translate(-(rect.x + rect.w * 0.5), -(rect.y + rect.h * 0.5));
    var g = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
    g.addColorStop(0, colA);
    g.addColorStop(1, colB);
    fillRound(ctx, rect.x, rect.y, rect.w, rect.h, 11, g, '#FFFFFF', 1.1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11.5px ' + FONT;
    ctx.fillText(title, rect.x + rect.w * 0.5, rect.y + 13.5);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 9.5px ' + FONT;
    ctx.fillText(sub, rect.x + rect.w * 0.5, rect.y + 28);
    ctx.restore();
  }

  // ── 7. 程序化人物情绪头像徽章（兼容 res/art 外部头像替换） ──────────────────
  function drawAvatarBadge(ctx, cx, cy, r, avatarId, emotion) {
    var cfg = AIGCUtils.C.getAvatarCfg(avatarId);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = cfg.bg;
    ctx.fill();
    ctx.clip();

    var extImg = AIGCUtils.Platform.getArtImage(cfg.artKey);
    if (extImg) {
      ctx.drawImage(extImg, cx - r, cy - r, r * 2, r * 2);
    } else {
      // 肩部衣服
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.92, r * 0.72, Math.PI, Math.PI * 2);
      ctx.fillStyle = cfg.outfit;
      ctx.fill();

      // 脸部
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.06, r * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = cfg.skin;
      ctx.fill();

      // 发型
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.18, r * 0.49, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fillStyle = cfg.hair;
      ctx.fill();

      // 帽子
      if (cfg.hat === 'cap' || cfg.hat === 'helmet') {
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.22, r * 0.52, Math.PI, Math.PI * 2);
        ctx.fillStyle = cfg.accent;
        ctx.fill();
        ctx.fillRect(cx - r * 0.52, cy - r * 0.24, r * 1.08, r * 0.12);
      } else if (cfg.hat === 'beret') {
        ctx.beginPath();
        ctx.ellipse(cx - r * 0.06, cy - r * 0.46, r * 0.52, r * 0.20, -0.15, 0, Math.PI * 2);
        ctx.fillStyle = cfg.outfit;
        ctx.fill();
      }

      // 眼睛与情绪眉眼
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      var ex = r * 0.18;
      var ey = cy - r * 0.06;
      if (emotion === 'happy') {
        ctx.beginPath(); ctx.arc(cx - ex, ey, 3.2, Math.PI, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + ex, ey, 3.2, Math.PI, Math.PI * 2); ctx.stroke();
      } else if (emotion === 'shocked') {
        ctx.beginPath(); ctx.arc(cx - ex, ey, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + ex, ey, 3.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(cx - ex, ey, 2.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + ex, ey, 2.3, 0, Math.PI * 2); ctx.fill();
      }

      if (emotion === 'angry') {
        ctx.beginPath(); ctx.moveTo(cx - ex - 4, ey - 6); ctx.lineTo(cx - ex + 4, ey - 3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + ex + 4, ey - 6); ctx.lineTo(cx + ex - 4, ey - 3); ctx.stroke();
      } else if (emotion === 'moved') {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.arc(cx + ex + 3, ey + 4, 2.2, 0, Math.PI * 2); ctx.fill();
      }

      // 眼镜
      if (cfg.glasses) {
        ctx.strokeStyle = cfg.accent;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(cx - ex - 5.5, ey - 4, 11, 8);
        ctx.strokeRect(cx + ex - 5.5, ey - 4, 11, 8);
        ctx.beginPath(); ctx.moveTo(cx - ex + 5.5, ey); ctx.lineTo(cx + ex - 5.5, ey); ctx.stroke();
      }

      // 嘴巴
      ctx.strokeStyle = '#7C2D12';
      ctx.lineWidth = 1.6;
      var my = cy + r * 0.18;
      ctx.beginPath();
      if (emotion === 'happy' || emotion === 'moved') {
        ctx.arc(cx, my - 2, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
      } else if (emotion === 'angry') {
        ctx.arc(cx, my + 4, 5, 1.15 * Math.PI, 1.85 * Math.PI);
      } else if (emotion === 'shocked') {
        ctx.arc(cx, my + 1, 3.5, 0, Math.PI * 2);
      } else if (emotion === 'smug') {
        ctx.moveTo(cx - 5, my + 1);
        ctx.quadraticCurveTo(cx + 2, my + 2, cx + 6, my - 3);
      } else {
        ctx.moveTo(cx - 5, my);
        ctx.lineTo(cx + 5, my);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 情绪外环
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = emotion === 'angry' ? '#FF3B5C' : (emotion === 'happy' ? '#4ADE80' : cfg.accent);
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // ── 8. 特效层 ───────────────────────────────────────────────────────────────
  function drawEffects(ctx, ui, S) {
    for (var i = 0; i < S.particles.length; i++) {
      var p = S.particles[i];
      var alpha = Math.max(0, Math.min(1, p.t / p.maxT));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (var j = 0; j < S.coins.length; j++) {
      var c = S.coins[j];
      if (c.p < 0) continue;
      var t = Math.min(1, c.p);
      var inv = 1 - t;
      var x = inv * inv * c.sx + 2 * inv * t * c.cx + t * t * c.tx;
      var y = inv * inv * c.sy + 2 * inv * t * c.cy + t * t * c.ty;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFB020';
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    for (var k = 0; k < S.floatTexts.length; k++) {
      var f = S.floatTexts[k];
      var a = Math.max(0, Math.min(1, f.t / f.maxT));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = 'bold ' + f.size + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    if (S.tierBanner) {
      var b = S.tierBanner;
      var bw = ui.w - 32;
      var bh = 86;
      var bx = 16;
      var by = ui.stage.y + 38;
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.t * 2);
      fillRound(ctx, bx, by, bw, bh, 15, 'rgba(15, 23, 42, 0.96)', b.accent, 2.4);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFE082';
      ctx.font = 'bold 13.5px ' + FONT;
      ctx.fillText('★ 恭喜店铺跃升至 ' + b.tier + ' 阶 ★', ui.w * 0.5, by + 23);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 19px ' + FONT;
      ctx.fillText(b.name, ui.w * 0.5, by + 48);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 11px ' + FONT;
      ctx.fillText(fitText(ctx, b.desc, bw - 24), ui.w * 0.5, by + 70);
      ctx.restore();
    }

    if (S.toast) {
      var tw = Math.min(ui.w - 28, 320);
      var th = 28;
      var tx = (ui.w - tw) * 0.5;
      var ty = ui.stage.y + ui.stage.h - 76;
      ctx.save();
      ctx.globalAlpha = Math.min(1, S.toast.t * 2);
      fillRound(ctx, tx, ty, tw, th, 14, 'rgba(15, 23, 42, 0.94)', S.toast.color, 1.4);
      ctx.fillStyle = S.toast.color;
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fitText(ctx, S.toast.text, tw - 20), ui.w * 0.5, ty + th * 0.5 + 0.5);
      ctx.restore();
    }
  }

  // ── 9. 全套弹窗层 ───────────────────────────────────────────────────────────
  function drawModals(ctx, ui, S) {
    _modalRects = {};
    var w = ui.w;
    var h = ui.h;

    if (S.modal === 'story_event' && S.activeEvent) {
      drawStoryEventModal(ctx, ui, S);
    } else if (S.modal === 'hospital' && S.hospitalInfo) {
      drawHospitalModal(ctx, ui, S);
    } else if (S.modal === 'ending_report' && S.finalReport) {
      drawEndingReportModal(ctx, ui, S);
    } else if (S.modal === 'collection') {
      drawCollectionModal(ctx, ui, S);
    } else if (S.modal === 'day_report' && S.lastReport) {
      drawDayReportModal(ctx, ui, S);
    } else if (S.modal === 'vip_offer') {
      drawVipOfferModal(ctx, ui, S);
    } else if (S.modal === 'pause') {
      drawPauseModal(ctx, ui, S);
    }

    // 本地预览激励确认层（最高优先级）
    var pending = AIGCUtils.Platform.getPendingReward();
    if (pending) {
      ctx.fillStyle = 'rgba(4, 7, 12, 0.84)';
      ctx.fillRect(0, 0, w, h);

      var rw = Math.min(w - 32, 330);
      var rh = 238;
      var rx = (w - rw) * 0.5;
      var ry = (h - rh) * 0.5;
      fillRound(ctx, rx, ry, rw, rh, 18, '#1E293B', '#1AD1FF', 2.2);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1AD1FF';
      ctx.font = 'bold 15px ' + FONT;
      ctx.fillText('本地预览 · 权益回调确认', w * 0.5, ry + 32);

      ctx.fillStyle = '#FFE082';
      ctx.font = 'bold 16px ' + FONT;
      ctx.fillText(pending.title, w * 0.5, ry + 66);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 12px ' + FONT;
      ctx.fillText(fitText(ctx, pending.desc, rw - 28), w * 0.5, ry + 94);

      _modalRects.rewardConfirm = { x: rx + 20, y: ry + 124, w: rw - 40, h: 42 };
      fillRound(ctx, _modalRects.rewardConfirm.x, _modalRects.rewardConfirm.y, rw - 40, 42, 12, '#22C55E', '#BBF7D0', 1.4);
      ctx.fillStyle = '#052E16';
      ctx.font = 'bold 14px ' + FONT;
      ctx.fillText('确认完成并领取权益', w * 0.5, ry + 145.5);

      _modalRects.rewardCancel = { x: rx + 20, y: ry + 176, w: rw - 40, h: 38 };
      fillRound(ctx, _modalRects.rewardCancel.x, _modalRects.rewardCancel.y, rw - 40, 38, 12, '#0F172A', '#64748B', 1.2);
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText('中途放弃（不发奖励）', w * 0.5, ry + 195.5);
    }
  }

  function drawStoryEventModal(ctx, ui, S) {
    var w = ui.w, h = ui.h;
    var ev = S.activeEvent;
    var G = AIGCUtils.Game;
    ctx.fillStyle = 'rgba(6, 10, 18, 0.82)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 24, 356);
    var accent = ev.kind === 'exam' ? '#FF3B5C' : (ev.kind === 'story' ? '#FFB020' : '#1AD1FF');

    ctx.font = '600 12.5px ' + FONT;
    var descLines = wrapLines(ctx, ev.desc, mw - 36, 5);
    var bodyH = descLines.length * 18 + 20;
    var choicesH = S.eventOutcome ? 156 : (ev.choices.length * 64 + 12);
    var mh = Math.min(h - ui.topY - 76, 118 + bodyH + choicesH + 14);
    var mx = (w - mw) * 0.5;
    var my = Math.max(ui.topY + 4, (h - mh) * 0.5 - 10);

    var bgGrad = ctx.createLinearGradient(mx, my, mx, my + mh);
    bgGrad.addColorStop(0, '#1C283B');
    bgGrad.addColorStop(1, '#0F172A');
    fillRound(ctx, mx, my, mw, mh, 18, bgGrad, accent, 2.2);

    // 顶部事件类型徽章
    fillRound(ctx, mx + 14, my + 12, mw - 28, 26, 8, 'rgba(15, 23, 42, 0.85)', accent, 1.1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText(ev.badge, w * 0.5, my + 25.5);

    // 左侧人物情绪头像 + 右侧说话人与标题
    var avX = mx + 44;
    var avY = my + 74;
    drawAvatarBadge(ctx, avX, avY, 26, ev.avatarId, ev.emotion);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillText(ev.speaker, mx + 80, my + 57);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 13.5px ' + FONT;
    var titleLines = wrapLines(ctx, ev.title, mw - 96, 2);
    for (var ti = 0; ti < titleLines.length; ti++) {
      ctx.fillText(titleLines[ti], mx + 80, my + 75 + ti * 17);
    }

    // 剧情正文框
    var descY = my + 110;
    fillRound(ctx, mx + 14, descY, mw - 28, bodyH, 10, 'rgba(15, 23, 42, 0.72)', '#334155', 1);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 12px ' + FONT;
    ctx.textAlign = 'left';
    for (var di = 0; di < descLines.length; di++) {
      ctx.fillText(descLines[di], mx + 22, descY + 16 + di * 18);
    }

    var curY = descY + bodyH + 10;

    if (S.eventOutcome) {
      var out = S.eventOutcome;
      fillRound(ctx, mx + 14, curY, mw - 28, 92, 12, 'rgba(34, 197, 94, 0.12)', '#4ADE80', 1.4);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFE082';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(fitText(ctx, '结果：' + out.deltaSummary, mw - 44), mx + 22, curY + 18);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 12px ' + FONT;
      var resLines = wrapLines(ctx, out.resultText, mw - 44, 3);
      for (var ri = 0; ri < resLines.length; ri++) {
        ctx.fillText(resLines[ri], mx + 22, curY + 38 + ri * 17);
      }

      var okY = curY + 102;
      _modalRects.eventContinue = { x: mx + 14, y: okY, w: mw - 28, h: 42 };
      fillRound(ctx, mx + 14, okY, mw - 28, 42, 12, '#22C55E', '#BBF7D0', 1.5);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#052E16';
      ctx.font = 'bold 14.5px ' + FONT;
      ctx.fillText('继续经营工坊', w * 0.5, okY + 21.5);
      return;
    }

    // 选项按钮列表（附带清晰因果预览标签）
    _modalRects.eventChoices = [];
    for (var ci = 0; ci < ev.choices.length; ci++) {
      var ch = ev.choices[ci];
      var canPick = G.canPickChoice(ch);
      var chH = 58;
      var rect = { x: mx + 14, y: curY + ci * (chH + 6), w: mw - 28, h: chH };
      _modalRects.eventChoices.push(rect);

      fillRound(
        ctx,
        rect.x,
        rect.y,
        rect.w,
        rect.h,
        11,
        canPick ? (ci === 0 ? '#1E3A5F' : '#1E293B') : '#141B26',
        canPick ? (ci === 0 ? accent : '#475569') : '#334155',
        canPick ? 1.5 : 1
      );

      ctx.textAlign = 'left';
      ctx.fillStyle = canPick ? '#F8FAFC' : '#64748B';
      ctx.font = 'bold 12px ' + FONT;
      var lblLines = wrapLines(ctx, (ci + 1) + '. ' + ch.label, rect.w - 20, 2);
      ctx.fillText(lblLines[0] || '', rect.x + 10, rect.y + 15);
      if (lblLines[1]) {
        ctx.fillText(lblLines[1], rect.x + 10, rect.y + 30);
      }

      // 底部因果预览标签
      ctx.fillStyle = canPick ? '#FFE082' : '#FF3B5C';
      ctx.font = '600 10.5px ' + FONT;
      var prevTxt = canPick ? ch.preview : ('条件未达：' + ch.preview);
      ctx.fillText(fitText(ctx, prevTxt, rect.w - 20), rect.x + 10, rect.y + rect.h - 11);
    }
  }

  function drawHospitalModal(ctx, ui, S) {
    var w = ui.w, h = ui.h;
    var info = S.hospitalInfo;
    ctx.fillStyle = 'rgba(6, 10, 18, 0.82)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 34, 330);
    var mh = 248;
    var mx = (w - mw) * 0.5;
    var my = (h - mh) * 0.5;
    fillRound(ctx, mx, my, mw, mh, 18, '#1E293B', '#FF3B5C', 2.2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FF3B5C';
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText('过劳进医院 · 强制休养', w * 0.5, my + 38);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 13px ' + FONT;
    ctx.fillText('老板连轴转把精力耗空，晕倒在工位旁！', w * 0.5, my + 80);
    ctx.fillStyle = '#FFE082';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('支付医药费 ¥' + info.bill + ' · 休养后精力恢复至 76%', w * 0.5, my + 114);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 11.5px ' + FONT;
    ctx.fillText('提示：点击顶部「精力 +歇」可随时喝茶歇息！', w * 0.5, my + 146);

    _modalRects.hospitalOk = { x: mx + 22, y: my + 182, w: mw - 44, h: 44 };
    fillRound(ctx, _modalRects.hospitalOk.x, _modalRects.hospitalOk.y, mw - 44, 44, 12, '#22C55E', '#BBF7D0', 1.4);
    ctx.fillStyle = '#052E16';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('注意作息 · 回到工坊', w * 0.5, my + 204.5);
  }

  function drawDayReportModal(ctx, ui, S) {
    var w = ui.w, h = ui.h;
    var r = S.lastReport;
    ctx.fillStyle = 'rgba(7, 10, 16, 0.78)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 28, 348);
    var mh = 436;
    var mx = (w - mw) * 0.5;
    var my = Math.max(ui.topY + 6, (h - mh) * 0.5 - 6);
    var cardGrad = ctx.createLinearGradient(mx, my, mx, my + mh);
    cardGrad.addColorStop(0, '#1E293B');
    cardGrad.addColorStop(1, '#0F172A');
    fillRound(ctx, mx, my, mw, mh, 18, cardGrad, '#FFB020', 2.2);

    fillRound(ctx, mx + 16, my + 14, mw - 32, 34, 10, 'rgba(255, 176, 32, 0.16)', '#FFB020', 1.2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE082';
    ctx.font = 'bold 15.5px ' + FONT;
    ctx.fillText('日结战报 · ' + r.dayTitle, w * 0.5, my + 31.5);

    ctx.fillStyle = '#1AD1FF';
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText('「' + r.wealthTitle + '」', w * 0.5, my + 68);
    ctx.fillStyle = '#4ADE80';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('口碑 ' + r.reputation + ' · 击败全城 ' + r.beatPercent + ' 同行！（夜损备件-6 / 休息精力+18）', w * 0.5, my + 91);

    var statY = my + 108;
    var boxW = (mw - 40) * 0.5;
    var boxH = 52;
    drawStatBox(ctx, mx + 16, statY, boxW, boxH, '今日营业额', '¥' + r.dayRevenue, '#FFE082');
    drawStatBox(ctx, mx + 24 + boxW, statY, boxW, boxH, '累计总营业额', '¥' + r.totalRevenue, '#4ADE80');
    drawStatBox(ctx, mx + 16, statY + 58, boxW, boxH, '日摊租/补贴', '-¥' + r.rentCost + ' / +¥' + r.dayBonus, '#38BDF8');
    drawStatBox(ctx, mx + 24 + boxW, statY + 58, boxW, boxH, '当前店铺阶位', r.shopTier + '阶 · ' + r.shopName.slice(0, 6), '#E879F9');

    var btnY = statY + 122;
    var btnW = mw - 32;
    _modalRects.reportDouble = { x: mx + 16, y: btnY, w: btnW, h: 46 };
    var dblGrad = ctx.createLinearGradient(mx + 16, btnY, mx + 16 + btnW, btnY);
    dblGrad.addColorStop(0, r.doubled ? '#334155' : '#F59E0B');
    dblGrad.addColorStop(1, r.doubled ? '#475569' : '#FFB020');
    fillRound(ctx, mx + 16, btnY, btnW, 46, 12, dblGrad, '#FEF082', 1.6);
    ctx.fillStyle = r.doubled ? '#94A3B8' : '#111827';
    ctx.font = 'bold 14.5px ' + FONT;
    ctx.fillText(r.doubled ? '今日营业额已双倍入账 ✓' : '▶ 收工营业额双倍领取 (+¥' + r.dayRevenue + ')', w * 0.5, btnY + 23.5);

    var socY = btnY + 56;
    var showSc = AIGCUtils.Platform.canShowShortcutBtn();
    var cols = showSc ? 3 : 2;
    var sGap = 8;
    var sW = (btnW - sGap * (cols - 1)) / cols;
    _modalRects.reportShare = { x: mx + 16, y: socY, w: sW, h: 36 };
    fillRound(ctx, _modalRects.reportShare.x, socY, sW, 36, 10, '#1D4ED8', '#93C5FD', 1.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('转发战报', _modalRects.reportShare.x + sW * 0.5, socY + 18.5);

    _modalRects.reportRecord = { x: mx + 16 + sW + sGap, y: socY, w: sW, h: 36 };
    fillRound(ctx, _modalRects.reportRecord.x, socY, sW, 36, 10, '#7C3AED', '#DDD6FE', 1.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('录屏晒快手', _modalRects.reportRecord.x + sW * 0.5, socY + 18.5);

    if (showSc) {
      _modalRects.reportShortcut = { x: mx + 16 + (sW + sGap) * 2, y: socY, w: sW, h: 36 };
      fillRound(ctx, _modalRects.reportShortcut.x, socY, sW, 36, 10, '#0F766E', '#99F6E4', 1.2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('加桌面领礼', _modalRects.reportShortcut.x + sW * 0.5, socY + 18.5);
    }

    var nextY = socY + 46;
    var ready = AIGCUtils.Game.isModalSkipReady();
    _modalRects.reportNext = { x: mx + 16, y: nextY, w: btnW, h: 40 };
    fillRound(ctx, mx + 16, nextY, btnW, 40, 12, ready ? '#1E293B' : 'rgba(30,41,59,0.45)', ready ? '#64748B' : '#334155', 1.2);
    ctx.fillStyle = ready ? '#E2E8F0' : '#64748B';
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.fillText(ready ? '继续经营 · 进入第 ' + (r.day + 1) + ' 天' : '继续经营（稍候激活）', w * 0.5, nextY + 20.5);
  }

  function drawEndingReportModal(ctx, ui, S) {
    var w = ui.w, h = ui.h;
    var fr = S.finalReport;
    var end = fr.ending;
    ctx.fillStyle = 'rgba(5, 8, 15, 0.88)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 22, 362);
    var mh = Math.min(h - ui.topY - 72, 566);
    var mx = (w - mw) * 0.5;
    var my = Math.max(ui.topY + 2, (h - mh) * 0.5 - 8);

    var grad = ctx.createLinearGradient(mx, my, mx, my + mh);
    grad.addColorStop(0, '#1E293B');
    grad.addColorStop(0.55, '#131C2E');
    grad.addColorStop(1, '#090D16');
    fillRound(ctx, mx, my, mw, mh, 20, grad, end.accent, 2.4);

    // 顶栏战报勋章
    fillRound(ctx, mx + 16, my + 12, mw - 32, 28, 9, 'rgba(255, 224, 130, 0.14)', end.accent, 1.2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = end.accent;
    ctx.font = 'bold 12.5px ' + FONT;
    ctx.fillText('25天发家致富人生战报卡 · ' + end.rank, w * 0.5, my + 26.5);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18.5px ' + FONT;
    ctx.fillText('「' + end.title + '」', w * 0.5, my + 60);

    ctx.fillStyle = '#4ADE80';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText(end.badge + ' · 击败全城 ' + fr.beatPercent + ' 汽修掌柜！', w * 0.5, my + 82);

    // 结局评语
    ctx.font = '600 11px ' + FONT;
    var sumLines = wrapLines(ctx, end.summary, mw - 38, 3);
    fillRound(ctx, mx + 14, my + 98, mw - 28, 60, 10, 'rgba(15, 23, 42, 0.78)', '#334155', 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#CBD5E1';
    for (var si = 0; si < sumLines.length; si++) {
      ctx.fillText(sumLines[si], mx + 22, my + 114 + si * 16);
    }

    // 4格成绩
    var stY = my + 166;
    var bw = (mw - 38) * 0.5;
    drawStatBox(ctx, mx + 14, stY, bw, 46, '累计总营业额', '¥' + fr.totalRevenue, '#FFE082');
    drawStatBox(ctx, mx + 24 + bw, stY, bw, 46, '最终店铺阶位', fr.shopTier + '阶·' + fr.shopName.slice(0, 6), '#1AD1FF');
    drawStatBox(ctx, mx + 14, stY + 52, bw, 46, '口碑 / 良心度', fr.reputation + ' / ' + fr.integrity, '#4ADE80');
    drawStatBox(ctx, mx + 24 + bw, stY + 52, bw, 46, '精修交付 / 暗线', fr.carsFixed + '台 · ' + fr.arcsDone + '/3圆满', '#E879F9');

    // 三条跨天暗线因果回顾
    var arcY = stY + 106;
    fillRound(ctx, mx + 14, arcY, mw - 28, 92, 11, 'rgba(15, 23, 42, 0.82)', '#475569', 1.1);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE082';
    ctx.font = 'bold 11.5px ' + FONT;
    ctx.fillText('关键跨天暗线因果回顾', mx + 22, arcY + 16);
    ctx.font = '600 10.5px ' + FONT;
    for (var ai = 0; ai < fr.recaps.length && ai < 3; ai++) {
      var line = fr.recaps[ai];
      ctx.fillStyle = line.indexOf('✓') === 0 ? '#4ADE80' : (line.indexOf('✕') === 0 ? '#FDA4AF' : '#94A3B8');
      ctx.fillText(fitText(ctx, line, mw - 44), mx + 22, arcY + 37 + ai * 19);
    }

    // 底部按钮区
    var actY = arcY + 102;
    var btnW = mw - 28;
    var halfW = (btnW - 8) * 0.5;
    _modalRects.endShare = { x: mx + 14, y: actY, w: halfW, h: 38 };
    fillRound(ctx, _modalRects.endShare.x, actY, halfW, 38, 10, '#1D4ED8', '#93C5FD', 1.2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12.5px ' + FONT;
    ctx.fillText('转发人生战报', _modalRects.endShare.x + halfW * 0.5, actY + 19.5);

    _modalRects.endRecord = { x: mx + 14 + halfW + 8, y: actY, w: halfW, h: 38 };
    fillRound(ctx, _modalRects.endRecord.x, actY, halfW, 38, 10, '#7C3AED', '#DDD6FE', 1.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('录屏晒快手', _modalRects.endRecord.x + halfW * 0.5, actY + 19.5);

    _modalRects.endDex = { x: mx + 14, y: actY + 46, w: btnW, h: 38 };
    fillRound(ctx, mx + 14, actY + 46, btnW, 38, 10, '#0F766E', '#99F6E4', 1.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('查看名车图鉴 · 结局与秘方荣誉墙', w * 0.5, actY + 65.5);

    _modalRects.endReplay = { x: mx + 14, y: actY + 92, w: btnW, h: 42 };
    fillRound(ctx, mx + 14, actY + 92, btnW, 42, 12, '#F59E0B', '#FEF082', 1.6);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('开启二刷新局 · 保留图鉴冲击隐藏神话', w * 0.5, actY + 113.5);
  }

  function drawCollectionModal(ctx, ui, S) {
    var w = ui.w, h = ui.h;
    ctx.fillStyle = 'rgba(6, 10, 18, 0.85)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 22, 360);
    var mh = Math.min(h - ui.topY - 76, 520);
    var mx = (w - mw) * 0.5;
    var my = Math.max(ui.topY + 4, (h - mh) * 0.5 - 8);
    fillRound(ctx, mx, my, mw, mh, 18, '#162032', '#38BDF8', 2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE082';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('工坊名车图鉴 · 结局与绝活墙', w * 0.5, my + 26);

    // 3个分页Tab
    var tabY = my + 48;
    var tabW = (mw - 36) / 3;
    var tabs = [
      { id: 'cars', label: '名车图鉴(' + Object.keys(S.meta.unlockedCars || {}).length + '/12)', key: 'colTabCars' },
      { id: 'endings', label: '结局墙(' + Object.keys(S.meta.unlockedEndings || {}).length + '/6)', key: 'colTabEndings' },
      { id: 'secrets', label: '绝活秘方(' + Object.keys(S.meta.unlockedSecrets || {}).length + '/8)', key: 'colTabSecrets' }
    ];
    for (var t = 0; t < tabs.length; t++) {
      var tx = mx + 12 + t * (tabW + 6);
      var active = S.collectionTab === tabs[t].id;
      _modalRects[tabs[t].key] = { x: tx, y: tabY, w: tabW, h: 30 };
      fillRound(ctx, tx, tabY, tabW, 30, 8, active ? '#0EA5E9' : '#0F172A', active ? '#BAE6FD' : '#334155', 1.2);
      ctx.fillStyle = active ? '#FFFFFF' : '#94A3B8';
      ctx.font = 'bold 10.5px ' + FONT;
      ctx.fillText(tabs[t].label, tx + tabW * 0.5, tabY + 15.5);
    }

    var listY = tabY + 38;
    var listH = mh - 140;

    if (S.collectionTab === 'cars') {
      var cars = AIGCUtils.C.VEHICLES || [];
      var colW = (mw - 32) * 0.5;
      var rowH = Math.min(54, Math.floor(listH / 6) - 4);
      for (var ci = 0; ci < cars.length && ci < 12; ci++) {
        var car = cars[ci];
        var cnt = (S.meta.unlockedCars && S.meta.unlockedCars[car.id]) || 0;
        var col = ci % 2;
        var row = Math.floor(ci / 2);
        var cx = mx + 12 + col * (colW + 8);
        var cy = listY + row * (rowH + 4);
        fillRound(ctx, cx, cy, colW, rowH, 8, cnt > 0 ? '#1E293B' : '#0F172A', cnt > 0 ? car.paintMain : '#334155', 1.2);
        ctx.textAlign = 'left';
        ctx.fillStyle = cnt > 0 ? '#F8FAFC' : '#64748B';
        ctx.font = 'bold 11px ' + FONT;
        ctx.fillText(fitText(ctx, (cnt > 0 ? '★ ' : '· ') + car.name, colW - 12), cx + 7, cy + 16);
        ctx.fillStyle = cnt > 0 ? '#4ADE80' : '#475569';
        ctx.font = '600 9.5px ' + FONT;
        ctx.fillText(cnt > 0 ? ('已精修 ' + cnt + ' 台 · ' + car.tag) : ('未收录 · ' + car.minTier + '阶解锁'), cx + 7, cy + rowH - 13);
      }
    } else if (S.collectionTab === 'endings') {
      var ends = AIGCUtils.C.ENDINGS || [];
      var eRowH = Math.min(58, Math.floor(listH / 6) - 4);
      for (var ei = 0; ei < ends.length; ei++) {
        var en = ends[ei];
        var unl = Boolean(S.meta.unlockedEndings && S.meta.unlockedEndings[en.id]);
        var ey = listY + ei * (eRowH + 4);
        fillRound(ctx, mx + 12, ey, mw - 24, eRowH, 9, unl ? '#1E293B' : '#0F172A', unl ? en.accent : '#334155', 1.2);
        ctx.textAlign = 'left';
        ctx.fillStyle = unl ? en.accent : '#64748B';
        ctx.font = 'bold 11.5px ' + FONT;
        ctx.fillText(fitText(ctx, (unl ? '✓ ' : '？ ') + en.rank + ' · ' + en.title, mw - 40), mx + 20, ey + 17);
        ctx.fillStyle = unl ? '#CBD5E1' : '#64748B';
        ctx.font = '600 9.5px ' + FONT;
        ctx.fillText(fitText(ctx, unl ? en.badge : ('条件：' + en.conditionHint), mw - 40), mx + 20, ey + eRowH - 14);
      }
    } else {
      var secs = AIGCUtils.C.SECRETS || [];
      var sRowH = Math.min(44, Math.floor(listH / 8) - 3);
      for (var si = 0; si < secs.length; si++) {
        var sc = secs[si];
        var got = Boolean(S.meta.unlockedSecrets && S.meta.unlockedSecrets[sc.id]);
        var sy = listY + si * (sRowH + 3);
        fillRound(ctx, mx + 12, sy, mw - 24, sRowH, 8, got ? '#1E293B' : '#0F172A', got ? '#4ADE80' : '#334155', 1.1);
        ctx.textAlign = 'left';
        ctx.fillStyle = got ? '#FFE082' : '#64748B';
        ctx.font = 'bold 11px ' + FONT;
        ctx.fillText((got ? '★ ' : '○ ') + sc.name, mx + 20, sy + 14);
        ctx.fillStyle = got ? '#CBD5E1' : '#64748B';
        ctx.font = '600 9.5px ' + FONT;
        ctx.fillText(fitText(ctx, sc.desc, mw - 40), mx + 20, sy + sRowH - 11);
      }
    }

    _modalRects.colClose = { x: mx + 16, y: my + mh - 48, w: mw - 32, h: 38 };
    fillRound(ctx, mx + 16, my + mh - 48, mw - 32, 38, 11, '#22C55E', '#BBF7D0', 1.3);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#052E16';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('返回工坊', w * 0.5, my + mh - 28.5);
  }

  function drawVipOfferModal(ctx, ui, S) {
    var w = ui.w, h = ui.h;
    ctx.fillStyle = 'rgba(7, 10, 16, 0.78)';
    ctx.fillRect(0, 0, w, h);

    var vw = Math.min(w - 34, 330);
    var vh = 274;
    var vx = (w - vw) * 0.5;
    var vy = (h - vh) * 0.5;
    fillRound(ctx, vx, vy, vw, vh, 18, '#1E293B', '#FF3B5C', 2.2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE082';
    ctx.font = 'bold 17.5px ' + FONT;
    ctx.fillText('限量超跑加急翻新大单', w * 0.5, vy + 36);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 12.5px ' + FONT;
    ctx.fillText('赛车手急调一辆满身泥巴的暗金赛道神车！', w * 0.5, vy + 74);
    ctx.fillStyle = '#1AD1FF';
    ctx.font = 'bold 14.5px ' + FONT;
    ctx.fillText('完成全套冲泥+换毂+镀晶，报酬暴涨 2.5 倍！', w * 0.5, vy + 102);

    _modalRects.vipAccept = { x: vx + 20, y: vy + 142, w: vw - 40, h: 46 };
    fillRound(ctx, _modalRects.vipAccept.x, _modalRects.vipAccept.y, vw - 40, 46, 12, '#F59E0B', '#FEF082', 1.6);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 14.5px ' + FONT;
    ctx.fillText('▶ 立即承接超跑加急大单', w * 0.5, vy + 165.5);

    var vipReady = AIGCUtils.Game.isModalSkipReady();
    _modalRects.vipDecline = { x: vx + 20, y: vy + 202, w: vw - 40, h: 40 };
    fillRound(ctx, _modalRects.vipDecline.x, _modalRects.vipDecline.y, vw - 40, 40, 12, '#0F172A', '#475569', 1.2);
    ctx.fillStyle = vipReady ? '#CBD5E1' : '#64748B';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText(vipReady ? '暂不接单 · 继续普通经营' : '暂不接单（稍候激活）', w * 0.5, vy + 222.5);
  }

  function drawPauseModal(ctx, ui, S) {
    var w = ui.w, h = ui.h;
    ctx.fillStyle = 'rgba(7, 10, 16, 0.78)';
    ctx.fillRect(0, 0, w, h);

    var pw = Math.min(w - 40, 316);
    var ph = 336;
    var px = (w - pw) * 0.5;
    var py = (h - ph) * 0.5;
    fillRound(ctx, px, py, pw, ph, 18, '#1E293B', '#38BDF8', 2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 17.5px ' + FONT;
    ctx.fillText('工坊经营菜单', w * 0.5, py + 32);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 11.5px ' + FONT;
    ctx.fillText('已修 ' + S.carsFixed + ' 台 · 口碑 ' + S.reputation + ' · 最高 ¥' + Math.round(S.meta.bestRevenue || 0), w * 0.5, py + 58);

    _modalRects.pauseResume = { x: px + 22, y: py + 80, w: pw - 44, h: 40 };
    fillRound(ctx, _modalRects.pauseResume.x, _modalRects.pauseResume.y, pw - 44, 40, 11, '#22C55E', '#BBF7D0', 1.4);
    ctx.fillStyle = '#052E16';
    ctx.font = 'bold 14.5px ' + FONT;
    ctx.fillText('继续修车经营', w * 0.5, py + 100.5);

    _modalRects.pauseDex = { x: px + 22, y: py + 130, w: pw - 44, h: 38 };
    fillRound(ctx, _modalRects.pauseDex.x, _modalRects.pauseDex.y, pw - 44, 38, 11, '#D97706', '#FEF082', 1.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('名车图鉴 · 结局与绝活墙', w * 0.5, py + 149.5);

    _modalRects.pauseShare = { x: px + 22, y: py + 178, w: pw - 44, h: 38 };
    fillRound(ctx, _modalRects.pauseShare.x, _modalRects.pauseShare.y, pw - 44, 38, 11, '#1D4ED8', '#93C5FD', 1.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('分享工坊战绩', w * 0.5, py + 197.5);

    _modalRects.pauseShortcut = { x: px + 22, y: py + 226, w: pw - 44, h: 38 };
    fillRound(ctx, _modalRects.pauseShortcut.x, _modalRects.pauseShortcut.y, pw - 44, 38, 11, '#0F766E', '#99F6E4', 1.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('添加到桌面（每日领开业补贴）', w * 0.5, py + 245.5);

    _modalRects.pauseRestart = { x: px + 22, y: py + 276, w: pw - 44, h: 36 };
    fillRound(ctx, _modalRects.pauseRestart.x, _modalRects.pauseRestart.y, pw - 44, 36, 11, '#0F172A', '#64748B', 1);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 12px ' + FONT;
    ctx.fillText('重开25天新局（保留图鉴）', w * 0.5, py + 294.5);
  }

  function drawStatBox(ctx, x, y, w, h, label, value, valColor) {
    fillRound(ctx, x, y, w, h, 9, '#0F172A', '#334155', 1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 10.5px ' + FONT;
    ctx.fillText(label, x + w * 0.5, y + 15);
    ctx.fillStyle = valColor;
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.fillText(fitText(ctx, value, w - 10), x + w * 0.5, y + h - 14);
  }

  // ── 10. 每帧离屏绘制并上传 WebGL 主画布 ──────────────────────────────────────
  function renderFrame(gl) {
    var canvas = window.canvas;
    if (!canvas || !gl) return;
    var physW = canvas.width || 390;
    var physH = canvas.height || 844;
    if (!ensureGl(gl) || !ensureOffscreen(physW, physH)) return;

    var nowMs = AIGCUtils._now();
    var dt = _lastTimeMs > 0 ? Math.min(0.05, Math.max(0.001, (nowMs - _lastTimeMs) / 1000)) : 0.016;
    _lastTimeMs = nowMs;

    AIGCUtils.Game.update(dt);

    var ui = AIGCUtils.Layout.calc();
    var S = AIGCUtils.Game.state;
    var dprX = physW / Math.max(1, ui.w);
    var dprY = physH / Math.max(1, ui.h);
    var ctx = _offCtx;

    ctx.save();
    ctx.setTransform(dprX, 0, 0, dprY, 0, 0);

    if (S.shakeSec > 0) {
      var sx = (Math.random() - 0.5) * S.shakeMag * 2;
      var sy = (Math.random() - 0.5) * S.shakeMag * 2;
      ctx.translate(sx, sy);
    }

    var nowSec = nowMs / 1000;
    drawPageBg(ctx, ui.w, ui.h, S.shopTier);
    drawTopHud(ctx, ui, S, nowSec);
    drawGarageStage(ctx, ui, S, nowSec);
    drawBottomDock(ctx, ui, S);
    drawEffects(ctx, ui, S);
    drawModals(ctx, ui, S);
    ctx.restore();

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
      if (gl.__roadsideGarageHooked) return true;
      var origClear = gl.clear.bind(gl);
      var rendering = false;
      var hookedClear = function (mask) {
        origClear(mask);
        if (mask !== gl.COLOR_BUFFER_BIT || rendering) return;
        rendering = true;
        try { renderFrame(gl); } finally { rendering = false; }
      };
      try { gl.clear = hookedClear; } catch (e) {}
      if (gl.clear !== hookedClear) return true;
      gl.__roadsideGarageHooked = true;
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

  if (AIGCUtils.Game && AIGCUtils.Game.init) {
    AIGCUtils.Game.init();
  }
  installMainClearHook();
})();
