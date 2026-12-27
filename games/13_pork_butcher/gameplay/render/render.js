/**
 * render.js — 《菜场猪肉档：一刀准传奇》高精程序化 Canvas 2D + WebGL 纹理合批渲染引擎
 * 严禁修改 kwaiStandard/main.js；按官方规范挂接 gl.clear 同帧绘制，0 DOM 操作，全视口安全区自适应。
 */
(function () {
  var PB = window.PorkButcher = window.PorkButcher || {};

  var offCanvas = null;
  var offCtx = null;
  var glTex = null;
  var glProg = null;
  var glBuf = null;
  var lastW = 0;
  var lastH = 0;
  var lastDpr = 0;
  var lastFrameMs = 0;

  var hitboxes = [];
  var meatRect = null;

  var PAL = {
    bgDeep: '#221410',
    bgWarm: '#361F18',
    lampRed: '#D63228',
    lampGlow: '#FF6B4A',
    woodDark: '#4A2C1D',
    woodMid: '#6E4229',
    woodLight: '#D9A86C',
    porkLean: '#D84D52',
    porkMarbled: '#F39694',
    porkFat: '#FFF3E4',
    brassGold: '#F3BC3E',
    goldBright: '#FFE28A',
    tileIvory: '#F6F0E4',
    jadeFresh: '#2D9B74',
    coldBlue: '#4AA8D8',
    dangerCrimson: '#C82D2D',
    inkDark: '#2A1812',
    inkMuted: '#8A6D5E'
  };

  function resetHitboxes() {
    hitboxes.length = 0;
    meatRect = null;
  }

  function addHitbox(id, x, y, w, h, action, payload, disabled) {
    hitboxes.push({
      id: id,
      x: x,
      y: y,
      w: w,
      h: h,
      action: action,
      payload: payload,
      disabled: !!disabled
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 8, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lineW) {
    roundRect(ctx, x, y, w, h, r);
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

  function wrapLines(ctx, text, maxW, maxLines) {
    var str = String(text || '');
    var lines = [];
    var paras = str.split('\n');
    for (var p = 0; p < paras.length; p++) {
      var line = '';
      var s = paras[p];
      for (var i = 0; i < s.length; i++) {
        var test = line + s[i];
        if (ctx.measureText(test).width > maxW && line.length > 0) {
          lines.push(line);
          line = s[i];
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
    }
    if (maxLines && lines.length > maxLines) {
      var trimmed = lines.slice(0, maxLines);
      var last = trimmed[maxLines - 1];
      if (last.length > 2) trimmed[maxLines - 1] = last.slice(0, last.length - 1) + '…';
      return trimmed;
    }
    return lines;
  }

  function drawButton(ctx, id, x, y, w, h, label, opts) {
    opts = opts || {};
    var disabled = !!opts.disabled;
    var bg = disabled ? '#51443D' : (opts.bg || PAL.lampRed);
    var border = disabled ? '#78685E' : (opts.border || PAL.goldBright);
    var textColor = disabled ? '#B6A89E' : (opts.color || '#FFFDF8');
    var fontSize = opts.fontSize || 13;
    var r = opts.radius || 10;

    if (!opts.flat) {
      fillRoundRect(ctx, x, y + 2.5, w, h, r, 'rgba(0,0,0,0.34)');
    }
    fillRoundRect(ctx, x, y, w, h, r, bg, border, opts.borderWidth || 1.5);
    if (!disabled) {
      fillRoundRect(ctx, x + 3, y + 2, w - 6, Math.max(3, h * 0.22), Math.max(2, r - 2), 'rgba(255,255,255,0.16)');
    }

    ctx.fillStyle = textColor;
    ctx.font = 'bold ' + fontSize + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (opts.subLabel) {
      ctx.fillText(label, x + w * 0.5, y + h * 0.36, w - 10);
      ctx.font = '600 ' + Math.max(9, fontSize - 3) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillStyle = opts.subColor || 'rgba(255,248,230,0.88)';
      ctx.fillText(opts.subLabel, x + w * 0.5, y + h * 0.72, w - 10);
    } else {
      ctx.fillText(label, x + w * 0.5, y + h * 0.52, w - 10);
    }

    if (opts.action) {
      addHitbox(id, x, y, w, h, opts.action, opts.payload, disabled);
    }
  }

  // ── 程序化人物情绪头像徽章（支持外部 res/art 热替换） ─────────────────────
  function drawPortrait(ctx, speakerId, emotion, cx, cy, r) {
    var chars = (PB.StoryData && PB.StoryData.CHARACTERS) || {};
    var ch = chars[speakerId] || {
      name: '街坊', skin: '#F2C5A0', hair: '#2B211E', outfit: '#8A3832', accent: '#F3BC3E', badge: '客', hairStyle: 'short'
    };

    ctx.save();
    // 外环金边背景
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = emotion === 'urgent' ? '#E0483E' : (emotion === 'excited' ? '#F3BC3E' : '#D9A86C');
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#332019';
    ctx.fill();
    ctx.clip();

    // 优先检查外部热替换头像
    var extImg = PB.Art ? PB.Art.get('avatar-' + speakerId) : null;
    if (extImg) {
      ctx.drawImage(extImg, cx - r, cy - r, r * 2, r * 2);
    } else {
      // 肩膀衣领
      ctx.fillStyle = ch.outfit || '#6B342E';
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.92, r * 0.82, r * 0.56, 0, Math.PI, 0, false);
      ctx.fill();

      // 脖子与脸部
      ctx.fillStyle = ch.skin || '#F2C5A0';
      ctx.fillRect(cx - r * 0.18, cy + r * 0.28, r * 0.36, r * 0.3);
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.04, r * 0.48, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      // 发型绘制
      ctx.fillStyle = ch.hair || '#2A2220';
      if (ch.hairStyle === 'bun') {
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.62, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.16, r * 0.48, Math.PI, 0);
        ctx.fill();
      } else if (ch.hairStyle === 'perm') {
        for (var a = -3; a <= 3; a++) {
          ctx.beginPath();
          ctx.arc(cx + a * r * 0.14, cy - r * 0.42 + Math.abs(a) * r * 0.05, r * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (ch.hairStyle === 'cap') {
        ctx.fillStyle = ch.outfit || '#2E5B4E';
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.2, r * 0.52, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(cx - r * 0.55, cy - r * 0.24, r * 1.1, r * 0.12);
      } else if (ch.hairStyle === 'long') {
        ctx.beginPath();
        ctx.ellipse(cx, cy - r * 0.1, r * 0.54, r * 0.58, 0, Math.PI * 0.85, Math.PI * 2.15);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.16, r * 0.5, Math.PI * 0.95, Math.PI * 2.05);
        ctx.fill();
      }

      // 眼睛与情绪神态
      var eyeY = cy - r * 0.05;
      ctx.strokeStyle = '#241815';
      ctx.fillStyle = '#241815';
      ctx.lineWidth = 1.6;
      if (emotion === 'happy' || emotion === 'excited') {
        ctx.beginPath();
        ctx.arc(cx - r * 0.18, eyeY, r * 0.08, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + r * 0.18, eyeY, r * 0.08, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx - r * 0.18, eyeY, r * 0.06, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.18, eyeY, r * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      // 眉毛
      if (emotion === 'serious' || emotion === 'urgent' || emotion === 'smug') {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.28, eyeY - r * 0.14);
        ctx.lineTo(cx - r * 0.08, eyeY - (emotion === 'smug' ? r * 0.16 : r * 0.09));
        ctx.moveTo(cx + r * 0.28, eyeY - r * 0.14);
        ctx.lineTo(cx + r * 0.08, eyeY - r * 0.09);
        ctx.stroke();
      }
      // 眼镜
      if (ch.glasses) {
        ctx.strokeStyle = '#E8C56E';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(cx - r * 0.30, eyeY - r * 0.09, r * 0.23, r * 0.18);
        ctx.strokeRect(cx + r * 0.07, eyeY - r * 0.09, r * 0.23, r * 0.18);
      }
      // 嘴巴
      ctx.strokeStyle = '#7A2B26';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (emotion === 'happy' || emotion === 'excited') {
        ctx.arc(cx, cy + r * 0.16, r * 0.15, 0.12 * Math.PI, 0.88 * Math.PI);
      } else if (emotion === 'worried' || emotion === 'tired') {
        ctx.arc(cx, cy + r * 0.30, r * 0.12, 1.15 * Math.PI, 1.85 * Math.PI);
      } else if (emotion === 'smug') {
        ctx.moveTo(cx - r * 0.10, cy + r * 0.22);
        ctx.quadraticCurveTo(cx + r * 0.06, cy + r * 0.26, cx + r * 0.16, cy + r * 0.15);
      } else {
        ctx.moveTo(cx - r * 0.12, cy + r * 0.20);
        ctx.lineTo(cx + r * 0.12, cy + r * 0.20);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 右下角身份小徽章
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + r * 0.72, cy + r * 0.72, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = ch.accent || PAL.brassGold;
    ctx.fill();
    ctx.strokeStyle = '#2A1812';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#2A1812';
    ctx.font = 'bold ' + Math.max(9, Math.round(r * 0.42)) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.badge || '客', cx + r * 0.72, cy + r * 0.73);
    ctx.restore();
  }

  // ── 5阶猪肉档程序化场景背景 ──────────────────────────────────────────────
  function drawShopBackground(ctx, W, H, state, timeSec) {
    // 温暖市井深木底色渐变
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#2B1611');
    grad.addColorStop(0.42, '#3C2118');
    grad.addColorStop(1, '#1E110D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    var tier = state.shopTier || 1;
    var tierKeys = [
      'tier-1-corner-stall',
      'tier-2-tile-booth',
      'tier-3-cold-shop',
      'tier-4-blackpork-store',
      'tier-5-flagship-hall'
    ];
    var extBg = PB.Art ? PB.Art.get(tierKeys[Math.min(4, tier - 1)]) : null;
    var topY = Math.max((window.AIGCUtils && AIGCUtils.Layout.safeTop || 0) + 148, 152);
    var stageH = Math.min(205, Math.max(115, H * 0.23));

    if (extBg) {
      ctx.drawImage(extBg, 10, topY, W - 20, stageH);
      return { topY: topY, stageH: stageH };
    }

    // 绘制不同阶级的店铺背景墙与标志建筑
    var sx = 12;
    var sw = W - 24;
    fillRoundRect(ctx, sx, topY, sw, stageH, 14, tier >= 2 ? '#EFE6D5' : '#3E261C', PAL.woodLight, 2);

    ctx.save();
    roundRect(ctx, sx, topY, sw, stageH, 14);
    ctx.clip();

    if (tier === 1) {
      // 1阶：菜场角木砧肉摊 — 斑驳砖墙 + 红白条遮阳雨棚 + 单个经典红罩灯
      ctx.fillStyle = '#4B2F22';
      ctx.fillRect(sx, topY, sw, stageH);
      for (var row = 0; row < 5; row++) {
        ctx.strokeStyle = 'rgba(20,10,6,0.28)';
        ctx.beginPath();
        ctx.moveTo(sx, topY + 28 + row * 28);
        ctx.lineTo(sx + sw, topY + 28 + row * 28);
        ctx.stroke();
      }
      // 遮阳雨棚条纹
      var stripeW = 24;
      for (var i = 0; i < Math.ceil(sw / stripeW); i++) {
        ctx.fillStyle = i % 2 === 0 ? '#C9382E' : '#F4E5CE';
        ctx.fillRect(sx + i * stripeW, topY, stripeW, 24);
      }
    } else if (tier === 2) {
      // 2阶：红灯白砖老肉档 — 经典菜场白瓷砖格纹 + 双红灯 + 不锈钢挂钩
      ctx.fillStyle = '#F3ECE0';
      ctx.fillRect(sx, topY, sw, stageH);
      ctx.strokeStyle = 'rgba(150,130,110,0.28)';
      ctx.lineWidth = 1;
      for (var gx = sx; gx < sx + sw; gx += 26) {
        ctx.beginPath(); ctx.moveTo(gx, topY); ctx.lineTo(gx, topY + stageH); ctx.stroke();
      }
      for (var gy = topY; gy < topY + stageH; gy += 22) {
        ctx.beginPath(); ctx.moveTo(sx, gy); ctx.lineTo(sx + sw, gy); ctx.stroke();
      }
      // 红底金字门头
      ctx.fillStyle = '#B82822';
      ctx.fillRect(sx, topY, sw, 28);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ 红灯白砖老肉档 · 现宰鲜肉 ★', W * 0.5, topY + 18);
    } else if (tier === 3) {
      // 3阶：冷鲜精分割肉铺 — 淡青瓷砖 + 玻璃冷鲜风幕柜 + 部位分割牌
      var g3 = ctx.createLinearGradient(sx, topY, sx, topY + stageH);
      g3.addColorStop(0, '#EBF4F8');
      g3.addColorStop(1, '#CFE5EE');
      ctx.fillStyle = g3;
      ctx.fillRect(sx, topY, sw, stageH);
      // 玻璃冷鲜柜轮廓
      fillRoundRect(ctx, sx + 14, topY + 34, sw - 28, stageH - 46, 10, 'rgba(74,168,216,0.16)', '#4AA8D8', 1.8);
      ctx.fillStyle = '#1D5B7A';
      ctx.fillRect(sx, topY, sw, 28);
      ctx.fillStyle = '#FFF7DF';
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('❄ 冷鲜精分割肉铺 · 全程冷链保鲜 ❄', W * 0.5, topY + 18);
    } else if (tier === 4) {
      // 4阶：土黑猪品牌专卖店 — 红木金匾 + 暖射灯 + 年货礼盒架
      var g4 = ctx.createLinearGradient(sx, topY, sx, topY + stageH);
      g4.addColorStop(0, '#4E231B');
      g4.addColorStop(1, '#2D1410');
      ctx.fillStyle = g4;
      ctx.fillRect(sx, topY, sw, stageH);
      // 金框牌匾
      fillRoundRect(ctx, W * 0.5 - 110, topY + 5, 220, 26, 6, '#9F1F1B', PAL.goldBright, 2);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('土黑猪品牌专卖 · 鲜肉礼盒', W * 0.5, topY + 22);
      // 两侧年货礼盒堆叠
      for (var b = 0; b < 3; b++) {
        fillRoundRect(ctx, sx + 12 + b * 20, topY + stageH - 36, 16, 26, 3, '#C9302C', PAL.goldBright, 1);
        fillRoundRect(ctx, sx + sw - 28 - b * 20, topY + stageH - 36, 16, 26, 3, '#C9302C', PAL.goldBright, 1);
      }
    } else {
      // 5阶：城南鲜肉金字旗舰馆 — 双层国潮鎏金厅堂 + 红灯笼 + 闪耀金星
      var g5 = ctx.createLinearGradient(sx, topY, sx, topY + stageH);
      g5.addColorStop(0, '#5A1B16');
      g5.addColorStop(0.55, '#3A1511');
      g5.addColorStop(1, '#220E0B');
      ctx.fillStyle = g5;
      ctx.fillRect(sx, topY, sw, stageH);
      // 鎏金拱门光环
      ctx.strokeStyle = 'rgba(255,226,138,0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W * 0.5, topY + stageH * 0.9, sw * 0.44, Math.PI, 0);
      ctx.stroke();
      fillRoundRect(ctx, W * 0.5 - 125, topY + 4, 250, 28, 7, '#8E1614', PAL.goldBright, 2.2);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 14px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('👑 城南鲜肉金字旗舰馆 👑', W * 0.5, topY + 22);
    }

    // 挂肉横杆 + 悬挂白条与风干腊肠（随天数/灌肠批数渐丰富）
    var railY = topY + 44;
    ctx.strokeStyle = '#9EA8B0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + 16, railY);
    ctx.lineTo(sx + sw - 16, railY);
    ctx.stroke();

    // 悬挂红罩灯（随阶数 1→3 盏，带暖红呼吸光晕）
    var lampCount = tier === 1 ? 1 : (tier <= 3 ? 2 : 3);
    for (var l = 0; l < lampCount; l++) {
      var lx = sx + sw * ((l + 1) / (lampCount + 1));
      var ly = topY + 34;
      var glowR = 46 + Math.sin(timeSec * 3.2 + l) * 5;
      var lg = ctx.createRadialGradient(lx, ly + 12, 3, lx, ly + 18, glowR);
      lg.addColorStop(0, tier >= 3 ? 'rgba(255,244,214,0.48)' : 'rgba(255,107,74,0.44)');
      lg.addColorStop(1, 'rgba(255,107,74,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly + 18, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 灯罩
      ctx.fillStyle = tier >= 3 ? '#F3BC3E' : '#D63228';
      ctx.beginPath();
      ctx.moveTo(lx - 11, ly + 8);
      ctx.lineTo(lx + 11, ly + 8);
      ctx.lineTo(lx + 5, ly - 3);
      ctx.lineTo(lx - 5, ly - 3);
      ctx.closePath();
      ctx.fill();
    }

    // 悬挂腊肠串（展示广式/川味烟火气）
    var sausagePairs = Math.min(5, 2 + Math.floor((state.sausageBatches || 0) / 2) + (tier >= 3 ? 1 : 0));
    for (var sIdx = 0; sIdx < sausagePairs; sIdx++) {
      var rx = sx + 28 + sIdx * 24;
      var sway = Math.sin(timeSec * 2.1 + sIdx * 0.9) * 2.5;
      ctx.strokeStyle = '#6D3520';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rx, railY);
      ctx.lineTo(rx + sway, railY + 9);
      ctx.stroke();
      ctx.fillStyle = sIdx % 2 === 0 ? '#A93226' : '#C0482A';
      fillRoundRect(ctx, rx - 4 + sway, railY + 9, 7, 24, 3.5, sIdx % 2 === 0 ? '#A93226' : '#C84E2C', '#5C1C14', 1);
    }

    // 右侧悬挂半扇鲜猪肉剪影
    var hangX = sx + sw - 46;
    ctx.strokeStyle = '#D5DBE0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hangX, railY);
    ctx.lineTo(hangX, railY + 11);
    ctx.stroke();
    fillRoundRect(ctx, hangX - 13, railY + 10, 26, 36, 8, '#E0686B', '#FFF0DC', 2);
    ctx.fillStyle = '#FFF0DC';
    ctx.fillRect(hangX - 9, railY + 20, 18, 4);
    ctx.fillRect(hangX - 9, railY + 30, 18, 4);

    // 柔和上升烟火热气（煲汤锅/腊肠试吃锅）
    for (var st = 0; st < 3; st++) {
      var phase = (timeSec * 0.45 + st * 0.33) % 1;
      var stx = sx + sw * 0.25 + st * 18 + Math.sin(timeSec * 2 + st) * 5;
      var sty = topY + stageH - 12 - phase * 48;
      ctx.fillStyle = 'rgba(255,248,236,' + ((1 - phase) * 0.28).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(stx, sty, 5 + phase * 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return { topY: topY, stageH: stageH };
  }

  // ── 顶部四维状态栏 + 严格安全区操作栏（交互严格 y >= max(safeTop+64, 108)） ──
  function drawTopHud(ctx, W, safeTop, state) {
    var tierInfo = PB.Logic.getShopTierInfo(state.shopTier);
    var headerY = safeTop + 10;

    // 顶部非交互状态牌（左侧避让 H5 旋转钮，右侧避让快手胶囊）
    var badgeX = (typeof ks !== 'undefined') ? 12 : 76;
    var badgeW = Math.min(W - badgeX - 142, 224);
    fillRoundRect(ctx, badgeX, headerY, badgeW, 34, 10, 'rgba(34,20,16,0.88)', PAL.brassGold, 1.4);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('第 ' + state.day + '/' + state.maxDays + ' 天 · ' + tierInfo.shortName, badgeX + badgeW * 0.5, headerY + 17, badgeW - 12);

    // 四维数值条（非交互显示：y = safeTop + 50 .. 98）
    var barY = Math.max(safeTop + 50, 54);
    var barH = 44;
    var gap = 6;
    var cardW = (W - 24 - gap * 3) / 4;
    var cards = [
      { label: '流动资金', val: '¥' + Math.round(state.money), color: state.money < 120 ? '#FF6B5A' : PAL.goldBright },
      { label: '鲜度·库存', val: Math.round(state.freshness) + '%·' + Math.round(state.stock) + '斤', color: state.freshness < 55 ? '#FF8A5B' : '#5EE2A8' },
      { label: '街坊口碑', val: String(Math.round(state.reputation)), color: state.reputation < 35 ? '#FF6B5A' : '#FFB36B' },
      { label: '老板精力', val: Math.round(state.stamina) + '/100', color: state.stamina < 28 ? '#FF6B5A' : '#7AC8F5' }
    ];
    for (var i = 0; i < 4; i++) {
      var cx = 12 + i * (cardW + gap);
      fillRoundRect(ctx, cx, barY, cardW, barH, 9, 'rgba(42,24,18,0.92)', 'rgba(217,168,108,0.55)', 1.2);
      ctx.fillStyle = '#C9B3A3';
      ctx.font = '600 10px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cards[i].label, cx + cardW * 0.5, barY + 13, cardW - 6);
      ctx.fillStyle = cards[i].color;
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(cards[i].val, cx + cardW * 0.5, barY + 31, cardW - 6);
    }

    // 严格安全区功能栏（全部交互按钮 y >= Math.max(safeTop + 64, 108)）
    var navY = Math.max(safeTop + 64, 108);
    var navH = 34;
    var rightBtnsW = 84;
    var leftAreaW = W - 24 - rightBtnsW - 6;
    var tabGap = 5;
    var tabW = (leftAreaW - tabGap * 3) / 4;

    var hasUpgradeReady = state.shopTier < 5 && state.money >= PB.IndustryData.SHOP_TIERS[state.shopTier].upgradeCost && state.reputation >= PB.IndustryData.SHOP_TIERS[state.shopTier].reqRep;
    drawButton(ctx, 'btn_market', 12, navY, tabW, navH, '凌晨行情', {
      bg: state.stock < 6 ? '#C9382E' : '#5B3222', border: PAL.woodLight, fontSize: 11, radius: 8, action: 'open_market'
    });
    drawButton(ctx, 'btn_sausage', 12 + (tabW + tabGap), navY, tabW, navH, '灌肠清库', {
      bg: '#6E351F', border: PAL.woodLight, fontSize: 11, radius: 8, action: 'open_sausage'
    });
    drawButton(ctx, 'btn_upgrade', 12 + (tabW + tabGap) * 2, navY, tabW, navH, hasUpgradeReady ? '升档★' : '升档装备', {
      bg: hasUpgradeReady ? '#B86A1A' : '#5B3222', border: hasUpgradeReady ? PAL.goldBright : PAL.woodLight, fontSize: 11, radius: 8, action: 'open_upgrade'
    });
    drawButton(ctx, 'btn_atlas', 12 + (tabW + tabGap) * 3, navY, tabW, navH, '图鉴墙', {
      bg: '#4A3128', border: PAL.woodLight, fontSize: 11, radius: 8, action: 'open_atlas'
    });

    // 右侧常驻暂停与静音按钮（严格位于 y >= 108，绝不侵入胶囊区）
    var muteX = W - 12 - 39;
    var pauseX = muteX - 6 - 39;
    drawButton(ctx, 'btn_pause', pauseX, navY, 39, navH, '⏸', {
      bg: '#3D261E', border: PAL.woodLight, fontSize: 13, radius: 8, action: 'toggle_pause'
    });
    var muted = PB.Audio && PB.Audio.isMuted();
    drawButton(ctx, 'btn_mute', muteX, navY, 39, navH, muted ? '🔇' : '🔊', {
      bg: '#3D261E', border: PAL.woodLight, fontSize: 13, radius: 8, action: 'toggle_mute'
    });

    return navY + navH;
  }

  // ── 互动主舞台：顾客叫单 + 铁木大圆墩 + 多层五花/肋排划屏一刀准 ───────────
  function drawButcherStage(ctx, W, H, state, shopBox, timeSec) {
    var safeBottom = H - 68; // 底部交互硬边界
    var boostBarH = H < 660 ? 40 : 48;
    var boostBarY = safeBottom - boostBarH - 6;

    // 1. 顾客对话需求卡（压在铺面下方边缘，层次感强）
    var cust = state.customer;
    var slab = state.slab;
    var custY = shopBox.topY + shopBox.stageH - (H < 660 ? 44 : 58);
    var custH = H < 660 ? 64 : 78;
    fillRoundRect(ctx, 12, custY, W - 24, custH, 12, 'rgba(34,20,16,0.94)', PAL.brassGold, 1.6);

    if (cust) {
      var pr = H < 660 ? 22 : 26;
      drawPortrait(ctx, cust.id, cust.emotion, 12 + pr + 12, custY + custH * 0.5, pr);
      var tx = 12 + pr * 2 + 24;
      var tw = W - 24 - pr * 2 - 32;

      // 顾客名 + 目标斤两醒目徽章
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cust.name + ' · 今日第 ' + (state.customersServedToday + 1) + '/' + state.customersTotalToday + ' 单', tx, custY + 18, tw - 96);

      // 目标斤两角标
      var pillW = 94;
      fillRoundRect(ctx, W - 20 - pillW, custY + 7, pillW, 22, 6, PAL.lampRed, PAL.goldBright, 1.2);
      ctx.fillStyle = '#FFFDF8';
      ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('目标 ' + cust.targetWeight.toFixed(2) + ' 斤', W - 20 - pillW * 0.5, custY + 18);

      // 顾客叫单口播词
      ctx.fillStyle = '#FFF3E4';
      ctx.font = '600 ' + (H < 660 ? 11 : 12.5) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      var lines = wrapLines(ctx, cust.line, tw, 2);
      for (var li = 0; li < lines.length; li++) {
        ctx.fillText(lines[li], tx, custY + (H < 660 ? 38 : 44) + li * 16, tw);
      }
    }

    // 2. 铁木大圆墩案板主区域
    var actionRowH = H < 660 ? 38 : 46;
    var actionRowY = boostBarY - actionRowH - 8;
    var boardTop = custY + custH + 8;
    var boardBot = actionRowY - 8;
    var boardH = Math.max(118, boardBot - boardTop);
    var boardY = boardTop;

    // 案板木台底盘
    fillRoundRect(ctx, 12, boardY, W - 24, boardH, 16, '#3D2216', '#8C593B', 2);

    // 铁木大圆墩椭圆透视
    var blockCx = W * 0.5;
    var blockCy = boardY + boardH * 0.56;
    var blockRx = Math.min((W - 44) * 0.48, 178);
    var blockRy = Math.min(boardH * 0.40, 74);

    // 铁木墩厚边与黄铜箍圈
    ctx.save();
    ctx.fillStyle = '#5B3420';
    ctx.beginPath();
    ctx.ellipse(blockCx, blockCy + 10, blockRx, blockRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B88946';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 铁木墩台面
    var woodG = ctx.createRadialGradient(blockCx - 20, blockCy - 12, 10, blockCx, blockCy, blockRx);
    woodG.addColorStop(0, '#E8C28B');
    woodG.addColorStop(0.7, '#C69052');
    woodG.addColorStop(1, '#9E6833');
    ctx.fillStyle = woodG;
    ctx.beginPath();
    ctx.ellipse(blockCx, blockCy, blockRx, blockRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6E4121';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 年轮纹路
    ctx.strokeStyle = 'rgba(110,65,33,0.18)';
    ctx.lineWidth = 1.2;
    for (var ring = 1; ring <= 3; ring++) {
      ctx.beginPath();
      ctx.ellipse(blockCx, blockCy, blockRx * (0.28 * ring), blockRy * (0.28 * ring), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 案板顶部行情/连击/标尺提示条
    var rulerOn = PB.Logic.hasRulerGuide();
    var mInfo = slab && state.marketPrices[slab.cut.id];
    var topHint = rulerOn
      ? ('★ 神刀标尺线生效中（剩 ' + PB.Logic.getRulerRemainSec() + 's）· 刀刀双倍神刀赏！')
      : ('整块 ' + (slab ? slab.slabWeight.toFixed(2) : '2.40') + ' 斤' + (slab ? slab.cut.name : '') + (mInfo ? (' · ' + mInfo.trendLabel) : '') + ' · 划屏或点按落刀');
    ctx.fillStyle = rulerOn ? PAL.goldBright : '#FFE8C7';
    ctx.font = 'bold ' + (H < 660 ? 11 : 12) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(topHint, W * 0.5, boardY + 15, W - 40);

    // 3. 鲜猪肉主体与划屏切线（核心微操！）
    if (slab) {
      var mw = Math.min(blockRx * 1.48, 252);
      var mh = Math.min(blockRy * 1.15, 76);
      var mx = blockCx - mw * 0.5;
      var my = blockCy - mh * 0.52;
      meatRect = { x: mx - 14, y: my - 22, w: mw + 28, h: mh + 44, coreX: mx, coreW: mw };

      // 案板底部四等分刻度参照（让玩家凭眼力与手感能练出真·一刀准！）
      for (var q = 1; q <= 3; q++) {
        var qx = mx + mw * (q * 0.25);
        ctx.strokeStyle = 'rgba(74,44,29,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(qx, my + mh + 5);
        ctx.lineTo(qx, my + mh + 12);
        ctx.stroke();
        ctx.fillStyle = '#4A2C1D';
        ctx.font = 'bold 9px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((slab.slabWeight * q * 0.25).toFixed(1) + '斤', qx, my + mh + 20);
      }

      // 绘制猪肉块（正常状态 vs 切开弹跳分裂状态）
      if (state.splitAnim) {
        var sa = state.splitAnim;
        var prog = Math.min(1, sa.timer / sa.maxTimer);
        var sep = Math.sin(Math.min(1, prog * 2.2) * Math.PI * 0.5) * 26;
        var bounce = 1 + Math.sin(prog * Math.PI) * 0.08;
        var cutPx = mw * sa.cutRatio;

        // 左半块（切下装袋）
        drawPorkPiece(ctx, mx - sep, my - (bounce - 1) * 14, cutPx, mh * bounce, slab.cut, 'left');
        // 右半块（留案板）
        drawPorkPiece(ctx, mx + cutPx + sep * 0.55, my, mw - cutPx, mh, slab.cut, 'right');

        // 实时电子秤结果牌
        var badgeBg = sa.grade === 'perfect' ? '#B87614' : (sa.grade === 'miss' ? '#8E2420' : '#235A43');
        fillRoundRect(ctx, blockCx - 108, boardY + boardH - 32, 216, 26, 8, badgeBg, PAL.goldBright, 1.5);
        ctx.fillStyle = '#FFFDF8';
        ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('实称 ' + sa.cutWeight.toFixed(2) + '斤（误差' + sa.err.toFixed(2) + '）· ' + sa.gradeLabel, blockCx, boardY + boardH - 19, 206);
      } else {
        drawPorkPiece(ctx, mx, my, mw, mh, slab.cut, 'whole');

        // 首单新手无阻断柔和绿光提示 OR 神刀标尺线（60s）
        var showTargetBand = rulerOn || (state.cutsCompleted === 0);
        if (showTargetBand) {
          var targetX = mx + mw * slab.targetRatio;
          var bandW = Math.max(10, mw * (0.08 / slab.slabWeight));
          ctx.save();
          ctx.fillStyle = rulerOn ? 'rgba(255,226,138,0.42)' : 'rgba(94,226,168,0.34)';
          ctx.fillRect(targetX - bandW * 0.5, my - 6, bandW, mh + 12);
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = rulerOn ? '#FFE28A' : '#5EE2A8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(targetX, my - 10);
          ctx.lineTo(targetX, my + mh + 10);
          ctx.stroke();
          ctx.restore();

          if (state.cutsCompleted === 0 && !rulerOn) {
            var hintY = Math.max(boardY + 28, my - 56);
            fillRoundRect(ctx, targetX - 58, hintY, 116, 20, 6, 'rgba(34,110,78,0.95)', '#9BF2C8', 1.2);
            ctx.fillStyle = '#FFFDF8';
            ctx.font = 'bold 10.5px "PingFang SC","Microsoft YaHei",sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('👇 沿绿线划屏一刀准', targetX, hintY + 10);
          }
        }

        // 当前菜刀瞄准线与阳江片肉神刀
        var aimX = mx + mw * state.cleaverPos.ratio;
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(aimX, my - 8);
        ctx.lineTo(aimX, my + mh + 6);
        ctx.stroke();

        // 绘制片肉钢刀（悬停在切线上方）
        var knifeY = my - 16 + Math.sin(timeSec * 5) * 2.5;
        drawCleaver(ctx, aimX, knifeY, state.upgrades.cleaver || 0);
        ctx.restore();

        // 若开启标尺线，实时显示精确预估斤两
        if (rulerOn) {
          var estW = (slab.slabWeight * state.cleaverPos.ratio).toFixed(2);
          fillRoundRect(ctx, aimX - 36, my + mh + 2, 72, 18, 5, 'rgba(34,20,16,0.92)', PAL.goldBright, 1);
          ctx.fillStyle = PAL.goldBright;
          ctx.font = 'bold 10px "PingFang SC","Microsoft YaHei",sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(estW + ' 斤', aimX, my + mh + 11);
        }
      }

      // 菜场大妈喝彩气泡
      if (state.cheerBubble) {
        var cb = state.cheerBubble;
        var bw = Math.min(W - 48, 290);
        var by = boardY + 28;
        fillRoundRect(ctx, blockCx - bw * 0.5, by, bw, 24, 12,
          cb.grade === 'perfect' ? 'rgba(196,120,18,0.95)' : 'rgba(42,24,18,0.92)',
          PAL.goldBright, 1.3);
        ctx.fillStyle = '#FFFDF5';
        ctx.font = 'bold 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(cb.text, blockCx, by + 12, bw - 14);
      }

      // 连击徽章
      if (state.combo >= 2) {
        fillRoundRect(ctx, 20, boardY + 30, 74, 24, 12, '#C82D2D', PAL.goldBright, 1.5);
        ctx.fillStyle = PAL.goldBright;
        ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('神刀 ' + state.combo + '连', 57, boardY + 42);
      }
    }

    // 4. 快捷实操按钮行（一刀落斩 + 午后清库煲汤 + 喝骨汤回精力）
    var mainBtnW = (W - 24 - 12) * 0.46;
    var sideBtnW = (W - 24 - 12 - mainBtnW) * 0.5;
    drawButton(ctx, 'btn_chop_now', 12, actionRowY, mainBtnW, actionRowH, '🔪 一刀落斩！', {
      bg: PAL.lampRed, border: PAL.goldBright, fontSize: 15, radius: 11,
      subLabel: rulerOn ? '标尺锁准 · 双倍赏' : '拖肉瞄准 / 点击直切',
      action: 'chop_now', disabled: !!state.splitAnim
    });
    drawButton(ctx, 'btn_soup_clear', 12 + mainBtnW + 6, actionRowY, sideBtnW, actionRowH, '午后煲汤清库', {
      bg: '#2A6A53', border: '#8AE5C0', fontSize: 11, radius: 10,
      subLabel: '耗3斤鲜肉 +鲜度',
      action: 'quick_soup'
    });
    drawButton(ctx, 'btn_rest_soup', 12 + mainBtnW + 6 + sideBtnW + 6, actionRowY, sideBtnW, actionRowH, '喝骨汤歇歇', {
      bg: '#34587A', border: '#9AD4FF', fontSize: 11, radius: 10,
      subLabel: '¥45 · 精力+34',
      action: 'quick_rest'
    });

    // 5. 底部 3 处剧情融合激励增益条（严格 y + h <= H - 68）
    var bGap = 7;
    var bW = (W - 24 - bGap * 2) / 3;
    drawButton(ctx, 'btn_reward_ruler', 12, boostBarY, bW, boostBarH,
      rulerOn ? ('标尺 ' + PB.Logic.getRulerRemainSec() + 's') : '▶ 神刀标尺', {
        bg: rulerOn ? '#9E6E14' : '#7E2E1C',
        border: PAL.goldBright,
        fontSize: 11.5,
        radius: 10,
        subLabel: rulerOn ? '双倍神刀赏生效' : '60s准星+双倍赏',
        action: 'reward_slot',
        payload: 'ruler_guide'
      });

    var sausageDone = state.sausageOrderClaimedDay === state.day;
    drawButton(ctx, 'btn_reward_sausage', 12 + bW + bGap, boostBarY, bW, boostBarH,
      sausageDone ? '大单已交付' : '▶ 500斤灌肠单', {
        bg: '#8C3B18',
        border: PAL.goldBright,
        fontSize: 11.5,
        radius: 10,
        subLabel: sausageDone ? '明日可再接' : '年底高毛利翻身',
        action: 'reward_slot',
        payload: 'sausage_order',
        disabled: sausageDone
      });

    var tipDone = state.insiderClaimedDay === state.day;
    drawButton(ctx, 'btn_reward_tip', 12 + (bW + bGap) * 2, boostBarY, bW, boostBarH,
      tipDone ? '内幕已揭晓' : '▶ 屠宰场内幕', {
        bg: '#5C3058',
        border: PAL.goldBright,
        fontSize: 11.5,
        radius: 10,
        subLabel: tipDone ? '今日暴涨+45%' : '偷看暴涨+送8斤',
        action: 'reward_slot',
        payload: 'slaughter_tip',
        disabled: tipDone
      });
  }

  function drawPorkPiece(ctx, x, y, w, h, cut, part) {
    if (w <= 4) return;
    ctx.save();
    // 肉块阴影
    fillRoundRect(ctx, x + 2, y + 5, w, h, 10, 'rgba(0,0,0,0.32)');
    // 肉块基体（瘦肉红）
    fillRoundRect(ctx, x, y, w, h, 10, cut.colorLean || '#D84D52', '#7E2025', 1.8);

    // 裁剪内部绘五花肥瘦纹理与猪皮
    roundRect(ctx, x, y, w, h, 10);
    ctx.clip();

    // 底部金润猪皮层
    ctx.fillStyle = '#F0C794';
    ctx.fillRect(x, y + h - 9, w, 9);

    // 肥瘦层次白膘条纹
    var layers = cut.layers || 4;
    ctx.fillStyle = cut.colorFat || '#FFF3E4';
    for (var l = 0; l < layers; l++) {
      var ly = y + 8 + l * ((h - 20) / layers);
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.quadraticCurveTo(x + w * 0.5, ly + (l % 2 === 0 ? 4 : -4), x + w, ly + 1);
      ctx.lineTo(x + w, ly + 6);
      ctx.quadraticCurveTo(x + w * 0.5, ly + (l % 2 === 0 ? 10 : 2), x, ly + 5);
      ctx.closePath();
      ctx.fill();
    }

    // 排骨/棒骨白色骨段点缀
    if (cut.hasBone) {
      ctx.fillStyle = '#FFFDF5';
      var bones = Math.max(1, Math.floor(w / 34));
      for (var b = 0; b < bones; b++) {
        var bx = x + 16 + b * 32;
        ctx.beginPath();
        ctx.ellipse(bx, y + h * 0.45, 5.5, 8, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#CBB8A6';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // 鲜亮光泽高光
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x + 6, y + 4, Math.max(0, w - 12), 5);
    ctx.restore();
  }

  function drawCleaver(ctx, x, y, cleaverLv) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.18);
    // 刀身（随锻打等级越亮越金边）
    var bladeG = ctx.createLinearGradient(-16, -24, 16, 4);
    bladeG.addColorStop(0, cleaverLv >= 2 ? '#FFF3D0' : '#E6EEF2');
    bladeG.addColorStop(0.65, '#B8C6CE');
    bladeG.addColorStop(1, '#7C8A94');
    fillRoundRect(ctx, -20, -20, 40, 22, 3, bladeG, cleaverLv >= 1 ? PAL.goldBright : '#3B444A', 1.4);
    // 刀背小圆孔
    ctx.fillStyle = '#3B251B';
    ctx.beginPath();
    ctx.arc(-12, -13, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // 刀刃银光线
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-18, -1, 36, 2.5);
    // 木刀柄
    fillRoundRect(ctx, 18, -17, 18, 8, 3, '#6B341E', '#33170D', 1.2);
    ctx.restore();
  }

  // ── 通用模态框容器（严格安全区 y >= max(safeTop+66, 110) 至 H - 72） ───────
  function getModalBox(W, H, safeTop, maxW, prefH) {
    var topLim = Math.max(safeTop + 66, 110);
    var botLim = H - 72;
    var availH = Math.max(260, botLim - topLim);
    var cw = Math.min(W - 24, maxW || 384);
    var ch = Math.min(availH, prefH || 540);
    var cx = (W - cw) * 0.5;
    var cy = topLim + (availH - ch) * 0.5;
    return { x: cx, y: cy, w: cw, h: ch };
  }

  function drawBackdrop(ctx, W, H) {
    ctx.fillStyle = 'rgba(14,7,5,0.74)';
    ctx.fillRect(0, 0, W, H);
  }

  // ── 剧情暗线 / 行业事件 / 每5天生死考模态框 ─────────────────────────────────
  function drawEventOrMilestoneModal(ctx, W, H, safeTop, state, isMilestone) {
    drawBackdrop(ctx, W, H);
    var box = getModalBox(W, H, safeTop, 386, 510);
    var ev = isMilestone ? state.activeMilestone.data : state.activeEvent;
    var feedback = isMilestone ? state.activeMilestone.feedback : state.activeEvent.feedback;
    var isArc = !isMilestone && ev.isArc;

    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 16, '#2D1913', isMilestone ? '#FF7D59' : PAL.brassGold, 2.2);

    // 顶部缎带头
    var hdrColor = isMilestone ? '#A9221E' : (isArc ? '#8C4E12' : '#5E2B1E');
    fillRoundRect(ctx, box.x + 8, box.y + 8, box.w - 16, 36, 10, hdrColor, PAL.goldBright, 1.3);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 14px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var tagText = isMilestone ? '🔥 每五日高潮生死考' : (isArc ? '⚡ 跨天回旋镖暗线剧情' : '📢 菜场行业突发抉择');
    ctx.fillText(tagText, box.x + box.w * 0.5, box.y + 26);

    // 人物头像 + 标题区
    var headY = box.y + 58;
    var pr = 26;
    drawPortrait(ctx, ev.speaker, ev.emotion || 'serious', box.x + 18 + pr, headY + pr, pr);

    var tx = box.x + 28 + pr * 2;
    var tw = box.w - (tx - box.x) - 14;
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 14px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left';
    var titleLines = wrapLines(ctx, ev.title, tw, 2);
    for (var tl = 0; tl < titleLines.length; tl++) {
      ctx.fillText(titleLines[tl], tx, headY + 14 + tl * 18, tw);
    }
    ctx.fillStyle = '#D9B99F';
    ctx.font = '600 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(ev.speakerName || '菜场人物', tx, headY + 14 + titleLines.length * 18 + 2, tw);

    // 剧情正文卡片
    var descY = headY + pr * 2 + 12;
    var descH = feedback ? 128 : Math.min(138, box.h - 278);
    fillRoundRect(ctx, box.x + 14, descY, box.w - 28, descH, 10, '#21120E', 'rgba(217,168,108,0.4)', 1.2);
    ctx.fillStyle = '#FFF5E6';
    ctx.font = '500 13px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left';
    var bodyLines = wrapLines(ctx, feedback || ev.desc, box.w - 50, Math.max(4, Math.floor((descH - 16) / 20)));
    for (var bl = 0; bl < bodyLines.length; bl++) {
      ctx.fillText(bodyLines[bl], box.x + 25, descY + 20 + bl * 20, box.w - 50);
    }

    if (feedback) {
      // 展示因果结果后的确认继续按钮
      drawButton(ctx, 'btn_ev_continue', box.x + 24, box.y + box.h - 60, box.w - 48, 46,
        isMilestone ? '收下考评，继续前行' : '明白！回到肉案继续干', {
          bg: PAL.jadeFresh, border: '#A4F5D2', fontSize: 15, radius: 11,
          action: isMilestone ? 'milestone_choice' : 'event_choice', payload: 0
        });
      return;
    }

    // 选项按钮（清晰展示选项文本 + 因果预览标签）
    var optStartY = descY + descH + 12;
    var opts = ev.options || [];
    var optGap = 10;
    var availOptH = box.y + box.h - 14 - optStartY;
    var optH = Math.min(82, Math.floor((availOptH - optGap * (opts.length - 1)) / Math.max(1, opts.length)));

    for (var i = 0; i < opts.length; i++) {
      var oy = optStartY + i * (optH + optGap);
      var obg = i === 0 ? '#6E261B' : '#3C2D28';
      var oborder = i === 0 ? PAL.goldBright : '#B89A84';
      fillRoundRect(ctx, box.x + 14, oy + 2, box.w - 28, optH, 11, 'rgba(0,0,0,0.34)');
      fillRoundRect(ctx, box.x + 14, oy, box.w - 28, optH, 11, obg, oborder, 1.6);

      ctx.fillStyle = '#FFFDF8';
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      var oLines = wrapLines(ctx, (i === 0 ? '① ' : '② ') + opts[i].label, box.w - 52, 2);
      for (var ol = 0; ol < oLines.length; ol++) {
        ctx.fillText(oLines[ol], box.x + 25, oy + 19 + ol * 17, box.w - 52);
      }

      // 因果预览标签条
      fillRoundRect(ctx, box.x + 24, oy + optH - 25, box.w - 48, 19, 5, 'rgba(20,10,7,0.55)');
      ctx.fillStyle = '#FFE28A';
      ctx.font = '600 10.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('因果预览：' + (opts[i].preview || ''), box.x + 30, oy + optH - 15, box.w - 60);

      addHitbox('btn_opt_' + i, box.x + 14, oy, box.w - 28, optH,
        isMilestone ? 'milestone_choice' : 'event_choice', i, false);
    }
  }

  // ── 每日收档账本弹窗（含双倍收档激励 + 0.8s 延迟免费收档） ────────────────
  function drawDayEndModal(ctx, W, H, safeTop, state) {
    drawBackdrop(ctx, W, H);
    var box = getModalBox(W, H, safeTop, 376, 470);
    var tierInfo = PB.Logic.getShopTierInfo(state.shopTier);

    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 16, '#2D1913', PAL.brassGold, 2.2);
    fillRoundRect(ctx, box.x + 8, box.y + 8, box.w - 16, 38, 10, '#8C231D', PAL.goldBright, 1.3);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 16px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📒 第 ' + state.day + ' 天收档红账本', box.x + box.w * 0.5, box.y + 27);

    // 账目明细
    var rows = [
      { k: '今日营业额', v: '+¥' + Math.round(state.dayRevenue), c: PAL.goldBright },
      { k: '长约/双档日分红', v: state.dailyPassiveBonus > 0 ? ('+¥' + state.dailyPassiveBonus) : '暂未签约', c: '#5EE2A8' },
      { k: '明日摊位日租', v: '-¥' + tierInfo.dailyRent, c: '#FF9B71' },
      { k: '当前流动资金', v: '¥' + Math.round(state.money), c: '#FFFDF8' },
      { k: '神刀一刀准累计', v: state.perfectCuts + ' 次（最高 ' + state.bestCombo + ' 连）', c: '#FFE28A' },
      { k: '当前铺面与口碑', v: tierInfo.shortName + ' · 口碑 ' + Math.round(state.reputation), c: '#9AD4FF' }
    ];
    var ry = box.y + 58;
    var rowH = 32;
    fillRoundRect(ctx, box.x + 14, ry, box.w - 28, rows.length * rowH + 12, 10, '#21120E', 'rgba(217,168,108,0.35)', 1.2);
    for (var i = 0; i < rows.length; i++) {
      var y = ry + 20 + i * rowH;
      ctx.fillStyle = '#D7C0AE';
      ctx.font = '600 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(rows[i].k, box.x + 26, y);
      ctx.fillStyle = rows[i].c;
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(rows[i].v, box.x + box.w - 26, y);
    }

    // 激励点 #4：收档营业额双倍领取
    var btnY = ry + rows.length * rowH + 24;
    var doubled = state.doubleClaimedDay === state.day;
    var extra = Math.max(120, Math.round(state.dayRevenue));
    drawButton(ctx, 'btn_day_double', box.x + 18, btnY, box.w - 36, 48,
      doubled ? '✓ 今日双倍收档已入账' : ('▶ 收档营业额双倍领取（+¥' + extra + '）'), {
        bg: '#B85A14', border: PAL.goldBright, fontSize: 14, radius: 11,
        action: 'reward_slot', payload: 'double_revenue', disabled: doubled
      });

    // 非激励免费选项（严格延迟 0.8s 激活）
    var freeReady = PB.Logic.isDayEndFreeReady();
    var remain = Math.max(0, 0.8 - (PB.Logic.nowMs() - state.dayEndOpenMs) / 1000);
    drawButton(ctx, 'btn_next_day', box.x + 18, btnY + 58, (box.w - 44) * 0.62, 44,
      freeReady ? ('直接收档 · 进第 ' + (state.day + 1) + ' 天') : ('核对账本中 (' + remain.toFixed(1) + 's)'), {
        bg: PAL.jadeFresh, border: '#9BF2C8', fontSize: 13.5, radius: 10,
        action: 'next_day', disabled: !freeReady
      });
    drawButton(ctx, 'btn_dayend_upgrade', box.x + 18 + (box.w - 44) * 0.62 + 8, btnY + 58, (box.w - 44) * 0.38, 44,
      '去升档/买装备', {
        bg: '#5B3222', border: PAL.woodLight, fontSize: 12, radius: 10,
        action: 'open_upgrade'
      });
  }

  // ── 凌晨屠宰场行情进货弹窗 ────────────────────────────────────────────────
  function drawMarketModal(ctx, W, H, safeTop, state) {
    drawBackdrop(ctx, W, H);
    var box = getModalBox(W, H, safeTop, 386, 520);
    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 16, '#2D1913', PAL.brassGold, 2.2);
    fillRoundRect(ctx, box.x + 8, box.y + 8, box.w - 16, 36, 10, '#284C42', '#7AE5B8', 1.3);
    ctx.fillStyle = '#FFFDF8';
    ctx.font = 'bold 14.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚛 凌晨三点屠宰场行情（当前库存 ' + Math.round(state.stock) + ' 斤）', box.x + box.w * 0.5, box.y + 26, box.w - 30);

    var cuts = PB.IndustryData.PORK_CUTS;
    var startY = box.y + 54;
    var gap = 8;
    var itemH = Math.min(76, Math.floor((box.h - 172) / 4));

    for (var i = 0; i < cuts.length; i++) {
      var cut = cuts[i];
      var mp = state.marketPrices[cut.id] || { wholesale: cut.baseWholesale, retail: cut.baseRetail, trendLabel: '平稳', trendColor: '#9AD4FF' };
      var iy = startY + i * (itemH + gap);
      var cost6 = Math.round(mp.wholesale * 6 * 0.72);

      fillRoundRect(ctx, box.x + 12, iy, box.w - 24, itemH, 10, '#22130E', mp.insiderHot ? PAL.goldBright : 'rgba(217,168,108,0.45)', mp.insiderHot ? 2 : 1.2);
      // 肉品色块徽标
      fillRoundRect(ctx, box.x + 20, iy + 12, 12, itemH - 24, 5, cut.colorLean, cut.colorFat, 1.5);

      ctx.fillStyle = '#FFFDF8';
      ctx.font = 'bold 13.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(cut.name, box.x + 40, iy + 22);

      ctx.fillStyle = mp.trendColor;
      ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(mp.trendLabel, box.x + 148, iy + 22);

      ctx.fillStyle = '#D7C0AE';
      ctx.font = '500 11px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('批 ¥' + mp.wholesale + '/斤 · 零 ¥' + mp.retail + '/斤', box.x + 40, iy + 46);

      drawButton(ctx, 'btn_buy_' + cut.id, box.x + box.w - 110, iy + (itemH - 42) * 0.5, 92, 42,
        '抢进6斤', {
          bg: state.money >= cost6 ? '#2B7A5B' : '#554740',
          border: PAL.goldBright,
          fontSize: 12,
          subLabel: '¥' + cost6 + ' +鲜度',
          radius: 9,
          action: 'buy_stock',
          payload: cut.id
        });
    }

    var botY = box.y + box.h - 58;
    var tipDone = state.insiderClaimedDay === state.day;
    drawButton(ctx, 'btn_mkt_tip', box.x + 14, botY, (box.w - 36) * 0.62, 44,
      tipDone ? '今日内幕已揭晓' : '▶ 老陈屠宰场内幕（+45%送8斤）', {
        bg: '#683466', border: PAL.goldBright, fontSize: 12, radius: 10,
        action: 'reward_slot', payload: 'slaughter_tip', disabled: tipDone
      });
    drawButton(ctx, 'btn_mkt_close', box.x + 14 + (box.w - 36) * 0.62 + 8, botY, (box.w - 36) * 0.38, 44,
      '回肉案开斩', {
        bg: '#5B3222', border: PAL.woodLight, fontSize: 13, radius: 10,
        action: 'close_overlay'
      });
  }

  // ── 腊月灌香肠与清库增值工坊弹窗 ──────────────────────────────────────────
  function drawSausageModal(ctx, W, H, safeTop, state) {
    drawBackdrop(ctx, W, H);
    var box = getModalBox(W, H, safeTop, 386, 520);
    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 16, '#2D1913', PAL.brassGold, 2.2);
    fillRoundRect(ctx, box.x + 8, box.y + 8, box.w - 16, 36, 10, '#8E351A', PAL.goldBright, 1.3);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 14.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌶 腊月代灌香肠 & 午后清库增值工坊', box.x + box.w * 0.5, box.y + 26);

    var items = PB.IndustryData.SPECIALTY_ITEMS;
    var startY = box.y + 54;
    var gap = 8;
    var itemH = Math.min(76, Math.floor((box.h - 172) / 4));
    var tierInfo = PB.Logic.getShopTierInfo(state.shopTier);
    var stufferLv = state.upgrades.stuffer || 0;

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var iy = startY + i * (itemH + gap);
      var unlocked = state.day >= it.unlockDay;
      var mult = it.id.indexOf('sausage') >= 0 ? (1 + stufferLv * 0.3) : 1;
      var estProfit = Math.round(it.baseProfit * tierInfo.priceMult * mult);

      fillRoundRect(ctx, box.x + 12, iy, box.w - 24, itemH, 10, '#22130E', unlocked ? 'rgba(243,188,62,0.5)' : '#544741', 1.2);
      ctx.fillStyle = unlocked ? '#FFFDF8' : '#9E8C80';
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(it.name + '（' + it.category + '）', box.x + 22, iy + 20, box.w - 134);

      ctx.fillStyle = '#D7C0AE';
      ctx.font = '500 10.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('耗鲜肉 ' + it.costStock + '斤 · 精力-' + it.staminaCost + ' · 净收约 ¥' + estProfit, box.x + 22, iy + 44, box.w - 134);

      drawButton(ctx, 'btn_craft_' + it.id, box.x + box.w - 106, iy + (itemH - 42) * 0.5, 88, 42,
        unlocked ? '现灌/制作' : ('第' + it.unlockDay + '天解锁'), {
          bg: unlocked ? '#B84A1A' : '#51443D',
          border: unlocked ? PAL.goldBright : '#7A6C63',
          fontSize: 11.5,
          subLabel: unlocked ? ('+¥' + estProfit) : '待解锁',
          radius: 9,
          action: 'craft_specialty',
          payload: it.id,
          disabled: !unlocked
        });
    }

    var botY = box.y + box.h - 58;
    var orderDone = state.sausageOrderClaimedDay === state.day;
    drawButton(ctx, 'btn_saus_order', box.x + 14, botY, (box.w - 36) * 0.62, 44,
      orderDone ? '今日500斤大单已完成' : '▶ 接年底500斤灌肠大单', {
        bg: '#A64612', border: PAL.goldBright, fontSize: 12, radius: 10,
        action: 'reward_slot', payload: 'sausage_order', disabled: orderDone
      });
    drawButton(ctx, 'btn_saus_close', box.x + 14 + (box.w - 36) * 0.62 + 8, botY, (box.w - 36) * 0.38, 44,
      '返回案板', {
        bg: '#5B3222', border: PAL.woodLight, fontSize: 13, radius: 10,
        action: 'close_overlay'
      });
  }

  // ── 5阶铺面升阶与4大装备帮工流派弹窗 ──────────────────────────────────────
  function drawUpgradeModal(ctx, W, H, safeTop, state) {
    drawBackdrop(ctx, W, H);
    var box = getModalBox(W, H, safeTop, 386, 540);
    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 16, '#2D1913', PAL.brassGold, 2.2);
    fillRoundRect(ctx, box.x + 8, box.y + 8, box.w - 16, 36, 10, '#8A4E16', PAL.goldBright, 1.3);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 14.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏮 铺面五阶跃升 & 神刀冷柜帮工', box.x + box.w * 0.5, box.y + 26);

    // 铺面升阶主卡
    var tiers = PB.IndustryData.SHOP_TIERS;
    var curTier = tiers[state.shopTier - 1];
    var nextTier = state.shopTier < tiers.length ? tiers[state.shopTier] : null;
    var shopCardY = box.y + 52;
    var shopCardH = 88;
    fillRoundRect(ctx, box.x + 12, shopCardY, box.w - 24, shopCardH, 11, '#3B1E16', PAL.goldBright, 1.6);

    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 13.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('当前 ' + state.shopTier + '阶：' + curTier.name, box.x + 22, shopCardY + 20, box.w - 140);
    ctx.fillStyle = '#F5E4D3';
    ctx.font = '500 11px "PingFang SC","Microsoft YaHei",sans-serif';
    if (nextTier) {
      ctx.fillText('下一阶：' + nextTier.name + '（全品售价×' + nextTier.priceMult.toFixed(2) + '）', box.x + 22, shopCardY + 42, box.w - 134);
      ctx.fillStyle = '#9AD4FF';
      ctx.fillText('需资金 ¥' + nextTier.upgradeCost + ' · 需口碑 ' + nextTier.reqRep + '（现 ' + Math.round(state.reputation) + '）', box.x + 22, shopCardY + 64, box.w - 134);
      var canShop = state.money >= nextTier.upgradeCost && state.reputation >= nextTier.reqRep;
      drawButton(ctx, 'btn_upgrade_shop', box.x + box.w - 108, shopCardY + 22, 88, 46, '乔迁升阶', {
        bg: canShop ? '#C9382E' : '#554740',
        border: PAL.goldBright,
        fontSize: 12.5,
        subLabel: '¥' + nextTier.upgradeCost,
        radius: 10,
        action: 'upgrade_shop',
        disabled: !canShop
      });
    } else {
      ctx.fillText('已封顶全城标杆旗舰馆！全品售价 ×' + curTier.priceMult.toFixed(2), box.x + 22, shopCardY + 50, box.w - 44);
    }

    // 4大装备帮工列表
    var ups = PB.IndustryData.UPGRADES;
    var uStartY = shopCardY + shopCardH + 10;
    var uGap = 7;
    var uH = Math.min(72, Math.floor((box.y + box.h - 62 - uStartY - uGap * 3) / 4));

    for (var i = 0; i < ups.length; i++) {
      var up = ups[i];
      var lv = state.upgrades[up.id] || 0;
      var uy = uStartY + i * (uH + uGap);
      var maxed = lv >= up.maxLevel;
      var cost = maxed ? 0 : up.costs[lv];

      fillRoundRect(ctx, box.x + 12, uy, box.w - 24, uH, 10, '#22130E', 'rgba(217,168,108,0.42)', 1.2);
      ctx.fillStyle = '#FFFDF8';
      ctx.font = 'bold 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(up.name + '  Lv.' + lv + '/' + up.maxLevel, box.x + 22, uy + 20, box.w - 126);

      ctx.fillStyle = '#D7C0AE';
      ctx.font = '500 10.5px "PingFang SC","Microsoft YaHei",sans-serif';
      var effTxt = maxed ? up.effectText[up.maxLevel - 1] : up.effectText[lv];
      ctx.fillText(effTxt, box.x + 22, uy + 44, box.w - 126);

      drawButton(ctx, 'btn_gear_' + up.id, box.x + box.w - 104, uy + (uH - 40) * 0.5, 84, 40,
        maxed ? '已满级' : '升级', {
          bg: (!maxed && state.money >= cost) ? '#2D7E5D' : '#51443D',
          border: (!maxed && state.money >= cost) ? '#9BF2C8' : '#7A6C63',
          fontSize: 12,
          subLabel: maxed ? 'MAX' : ('¥' + cost),
          radius: 9,
          action: 'upgrade_gear',
          payload: up.id,
          disabled: maxed || state.money < cost
        });
    }

    drawButton(ctx, 'btn_upg_close', box.x + 24, box.y + box.h - 52, box.w - 48, 40, '返回肉档', {
      bg: '#5B3222', border: PAL.woodLight, fontSize: 13.5, radius: 10, action: 'close_overlay'
    });
  }

  // ── 行业图鉴与结局成就墙（KwaiStorage 跨局持久保存） ──────────────────────
  function drawAtlasModal(ctx, W, H, safeTop, state, meta) {
    drawBackdrop(ctx, W, H);
    var box = getModalBox(W, H, safeTop, 386, 540);
    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 16, '#2D1913', PAL.brassGold, 2.2);
    fillRoundRect(ctx, box.x + 8, box.y + 8, box.w - 16, 36, 10, '#4E3024', PAL.goldBright, 1.3);

    var atlasList = PB.IndustryData.ATLAS_ITEMS;
    var endingsList = PB.EndingsData.ENDINGS;
    var uAtlasCount = Object.keys(meta.unlockedAtlas || {}).length;
    var uEndCount = Object.keys(meta.unlockedEndings || {}).length;

    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 14px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📖 猪肉部位与腊味图鉴 (' + uAtlasCount + '/' + atlasList.length + ') · 结局墙 (' + uEndCount + '/' + endingsList.length + ')', box.x + box.w * 0.5, box.y + 26, box.w - 28);

    // 8大肉品与腊味图鉴（2列×4行）
    var gridY = box.y + 52;
    var colW = (box.w - 32) * 0.5;
    var cellH = 48;
    for (var i = 0; i < atlasList.length; i++) {
      var it = atlasList[i];
      var unlocked = !!(meta.unlockedAtlas && meta.unlockedAtlas[it.id]);
      var col = i % 2;
      var row = Math.floor(i / 2);
      var cx = box.x + 12 + col * (colW + 8);
      var cy = gridY + row * (cellH + 6);
      fillRoundRect(ctx, cx, cy, colW, cellH, 8, unlocked ? '#3A2118' : '#1E120E', unlocked ? PAL.goldBright : '#52443E', 1.2);
      ctx.fillStyle = unlocked ? '#FFFDF8' : '#7C6D65';
      ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((unlocked ? '★ ' : '🔒 ') + it.name, cx + 10, cy + 17, colW - 18);
      ctx.fillStyle = unlocked ? '#D7C0AE' : '#655851';
      ctx.font = '500 10px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(unlocked ? it.category : '切该部位或灌肠解锁', cx + 10, cy + 35, colW - 18);
    }

    // 6大结局成就墙
    var endTitleY = gridY + 4 * (cellH + 6) + 8;
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🏆 跨局结局荣誉墙（历史最高营收 ¥' + (meta.bestRevenue || 0) + ' · 通关 ' + (meta.runsCompleted || 0) + ' 次）', box.x + 14, endTitleY, box.w - 28);

    var eGridY = endTitleY + 14;
    var eCellH = 40;
    for (var j = 0; j < endingsList.length; j++) {
      var ed = endingsList[j];
      var got = !!(meta.unlockedEndings && meta.unlockedEndings[ed.id]);
      var ec = j % 2;
      var er = Math.floor(j / 2);
      var ex = box.x + 12 + ec * (colW + 8);
      var ey = eGridY + er * (eCellH + 5);
      fillRoundRect(ctx, ex, ey, colW, eCellH, 7, got ? '#3D2618' : '#1D120E', got ? ed.badgeColor : '#4D3F39', 1.2);
      ctx.fillStyle = got ? ed.badgeColor : '#7A6B64';
      ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((got ? '✓ ' : '？ ') + ed.rank, ex + 8, ey + 14, colW - 14);
      ctx.fillStyle = got ? '#FFF5E6' : '#6E6058';
      ctx.font = '500 10px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(got ? ed.title : '继续闯关解锁', ex + 8, ey + 30, colW - 14);
    }

    drawButton(ctx, 'btn_atlas_close', box.x + 24, box.y + box.h - 50, box.w - 48, 40, '关闭图鉴墙', {
      bg: '#5B3222', border: PAL.woodLight, fontSize: 13.5, radius: 10, action: 'close_overlay'
    });
  }

  // ── 暂停菜单 ──────────────────────────────────────────────────────────────
  function drawPauseModal(ctx, W, H, safeTop, state) {
    drawBackdrop(ctx, W, H);
    var box = getModalBox(W, H, safeTop, 336, 400);
    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 16, '#2D1913', PAL.brassGold, 2.2);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 18px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('菜场歇脚 · 档口菜单', box.x + box.w * 0.5, box.y + 34);

    var bx = box.x + 26;
    var bw = box.w - 52;
    drawButton(ctx, 'btn_p_resume', bx, box.y + 62, bw, 44, '继续开档斩肉', {
      bg: PAL.jadeFresh, border: '#9BF2C8', fontSize: 14.5, radius: 10, action: 'close_overlay'
    });
    var muted = PB.Audio && PB.Audio.isMuted();
    drawButton(ctx, 'btn_p_mute', bx, box.y + 116, bw, 42, muted ? '🔇 当前静音 · 点此开启音效' : '🔊 音效开启中 · 点此静音', {
      bg: '#5B3222', border: PAL.woodLight, fontSize: 13, radius: 10, action: 'toggle_mute'
    });
    drawButton(ctx, 'btn_p_shortcut', bx, box.y + 168, bw, 42, '📌 添至桌面（回访每日开张礼）', {
      bg: '#375878', border: '#9AD4FF', fontSize: 13, radius: 10, action: 'add_shortcut'
    });
    drawButton(ctx, 'btn_p_share', bx, box.y + 220, bw, 42, '📤 转发邀请街坊切肉', {
      bg: '#7A3E24', border: PAL.goldBright, fontSize: 13, radius: 10, action: 'share_report'
    });
    drawButton(ctx, 'btn_p_record', bx, box.y + 272, bw, 42, state.recordingActive ? '⏹ 停止录制高光' : '🎬 录制神刀高光片段', {
      bg: '#5E2D4C', border: '#F0A8D6', fontSize: 13, radius: 10, action: 'record_highlight'
    });
    drawButton(ctx, 'btn_p_restart', bx, box.y + 324, bw, 42, '🔄 重开新局（保留图鉴成就）', {
      bg: '#8C231D', border: '#FF9B8C', fontSize: 13, radius: 10, action: 'restart_game'
    });
  }

  // ── 局末高传播度「发家致富人生战报卡」 ────────────────────────────────────
  function drawEndingReportModal(ctx, W, H, safeTop, state) {
    drawBackdrop(ctx, W, H);
    var res = state.activeEnding;
    if (!res) return;
    var ed = res.ending;
    var box = getModalBox(W, H, safeTop, 388, 560);

    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 16, ed.bgTint || '#331A12', ed.badgeColor || PAL.goldBright, 2.6);

    // 顶栏金匾称号
    fillRoundRect(ctx, box.x + 12, box.y + 10, box.w - 24, 62, 11, 'rgba(18,8,5,0.62)', ed.badgeColor, 1.6);
    ctx.fillStyle = ed.badgeColor;
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ 发家致富人生战报 · ' + ed.rank + ' ★', box.x + box.w * 0.5, box.y + 27);
    ctx.fillStyle = '#FFFDF8';
    ctx.font = 'bold 17px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(ed.title, box.x + box.w * 0.5, box.y + 52, box.w - 40);

    // 核心战绩 4 格
    var statsY = box.y + 82;
    var sg = 6;
    var sw = (box.w - 28 - sg * 3) / 4;
    var sCards = [
      { k: '总营业额', v: '¥' + Math.round(state.totalRevenue) },
      { k: '神刀一刀准', v: state.perfectCuts + '次' },
      { k: '击败全城', v: res.beatPercent + '%' },
      { k: '暗线圆满', v: res.arcsDone + '/3条' }
    ];
    for (var i = 0; i < 4; i++) {
      var sx = box.x + 14 + i * (sw + sg);
      fillRoundRect(ctx, sx, statsY, sw, 48, 8, 'rgba(20,10,7,0.68)', 'rgba(255,226,138,0.45)', 1.1);
      ctx.fillStyle = '#D7C0AE';
      ctx.font = '600 10px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(sCards[i].k, sx + sw * 0.5, statsY + 15);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 13.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(sCards[i].v, sx + sw * 0.5, statsY + 35, sw - 6);
    }

    // 结局评语
    var descY = statsY + 58;
    var descH = 92;
    fillRoundRect(ctx, box.x + 14, descY, box.w - 28, descH, 10, 'rgba(20,10,7,0.58)', 'rgba(217,168,108,0.35)', 1.1);
    ctx.fillStyle = '#FFF5E6';
    ctx.font = '500 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left';
    var dLines = wrapLines(ctx, ed.desc, box.w - 48, 4);
    for (var dl = 0; dl < dLines.length; dl++) {
      ctx.fillText(dLines[dl], box.x + 24, descY + 19 + dl * 19, box.w - 48);
    }

    // 关键暗线因果回顾
    var hiY = descY + descH + 10;
    var hiH = Math.max(82, box.y + box.h - 118 - hiY);
    fillRoundRect(ctx, box.x + 14, hiY, box.w - 28, hiH, 10, 'rgba(20,10,7,0.58)', 'rgba(255,226,138,0.4)', 1.1);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('📜 关键暗线因果回顾', box.x + 24, hiY + 18);
    ctx.fillStyle = '#E8F7EE';
    ctx.font = '500 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
    for (var h = 0; h < res.highlights.length; h++) {
      ctx.fillText(res.highlights[h], box.x + 24, hiY + 39 + h * 20, box.w - 48);
    }

    // 底部行动按钮（严格位于 box 内，远高于 H - 68）
    var r1Y = box.y + box.h - 104;
    var r2Y = box.y + box.h - 52;
    var halfW = (box.w - 36) * 0.5;
    drawButton(ctx, 'btn_end_share', box.x + 14, r1Y, halfW, 42, '📤 转发炫耀战报', {
      bg: '#C9382E', border: PAL.goldBright, fontSize: 13, radius: 10, action: 'share_report'
    });
    drawButton(ctx, 'btn_end_record', box.x + 14 + halfW + 8, r1Y, halfW, 42, '🎬 发布高光录屏', {
      bg: '#683466', border: '#F0B6E8', fontSize: 13, radius: 10, action: 'record_highlight'
    });
    drawButton(ctx, 'btn_end_atlas', box.x + 14, r2Y, halfW, 42, '📖 查看图鉴与成就墙', {
      bg: '#4E3024', border: PAL.woodLight, fontSize: 12.5, radius: 10, action: 'open_atlas'
    });
    drawButton(ctx, 'btn_end_restart', box.x + 14 + halfW + 8, r2Y, halfW, 42, '🔄 开启二刷冲神话', {
      bg: PAL.jadeFresh, border: '#9BF2C8', fontSize: 13, radius: 10, action: 'restart_game'
    });
  }

  // ── 本地 H5 预览纯 Canvas 激励测试遮罩（取消严格不发奖） ──────────────────
  function drawAdPreviewOverlay(ctx, W, H, safeTop, state) {
    var ap = state.adPreview;
    if (!ap) return;
    ctx.fillStyle = 'rgba(8,4,3,0.82)';
    ctx.fillRect(0, 0, W, H);

    var box = getModalBox(W, H, safeTop, 344, 274);
    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 16, '#2E1A14', PAL.goldBright, 2.2);

    // 右上角 × 取消按钮（严格不发奖）
    drawButton(ctx, 'btn_ad_cancel', box.x + box.w - 42, box.y + 10, 32, 32, '×', {
      bg: '#5C3028', border: '#D9A86C', fontSize: 18, radius: 16, action: 'ad_cancel'
    });

    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 16px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶ ' + ap.title, box.x + box.w * 0.5 - 10, box.y + 32, box.w - 64);

    fillRoundRect(ctx, box.x + 18, box.y + 56, box.w - 36, 98, 10, '#20110D', 'rgba(255,226,138,0.4)', 1.2);
    ctx.fillStyle = '#FFF5E6';
    ctx.font = '500 13px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left';
    var lines = wrapLines(ctx, ap.desc, box.w - 56, 3);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], box.x + 28, box.y + 78 + i * 21, box.w - 56);
    }

    ctx.fillStyle = '#7AE5B8';
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('本次增益：' + ap.benefitTag, box.x + box.w * 0.5, box.y + 174, box.w - 32);

    drawButton(ctx, 'btn_ad_confirm', box.x + 24, box.y + 196, box.w - 48, 46, '▶ 确认领取本次增益', {
      bg: '#C94B1A', border: PAL.goldBright, fontSize: 15, radius: 11, action: 'ad_confirm'
    });
  }

  // ── 粒子、飘字与 Toast ────────────────────────────────────────────────────
  function drawEffects(ctx, W, H, state, now) {
    // 粒子
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];
      var alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 飘字
    for (var j = 0; j < state.floatTexts.length; j++) {
      var ft = state.floatTexts[j];
      var fa = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.save();
      ctx.globalAlpha = fa;
      ctx.font = 'bold ' + ft.size + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(26,12,8,0.88)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // Toast
    if (state.toastText && state.toastUntilMs > now) {
      var tw = Math.min(W - 36, 356);
      var ty = Math.max(150, H * 0.21);
      ctx.save();
      fillRoundRect(ctx, (W - tw) * 0.5, ty, tw, 34, 17, 'rgba(24,13,9,0.92)', PAL.goldBright, 1.4);
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.toastText, W * 0.5, ty + 17, tw - 22);
      ctx.restore();
    }
  }

  // ── WebGL 纹理合批管线（严禁修改 kwaiStandard/main.js） ───────────────────
  function ensureWebGLBlit(gl) {
    if (glProg) return true;
    var vsSrc =
      'attribute vec2 aPos; attribute vec2 aUv; varying vec2 vUv;' +
      'void main(){ vUv = aUv; gl_Position = vec4(aPos, 0.0, 1.0); }';
    var fsSrc =
      'precision mediump float; varying vec2 vUv; uniform sampler2D uTex;' +
      'void main(){ gl_FragColor = texture2D(uTex, vUv); }';

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }

    var vs = compile(gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    glProg = gl.createProgram();
    gl.attachShader(glProg, vs);
    gl.attachShader(glProg, fs);
    gl.linkProgram(glProg);

    glBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, glBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 0, 0,
       1, -1, 1, 0,
      -1,  1, 0, 1,
       1,  1, 1, 1
    ]), gl.STATIC_DRAW);

    glTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, glTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return true;
  }

  function ensureOffscreen(W, H, dpr) {
    var pw = Math.max(1, Math.round(W * dpr));
    var ph = Math.max(1, Math.round(H * dpr));
    if (!offCanvas) {
      if (typeof KwaiRender !== 'undefined' && KwaiRender.createOffscreenCanvas) {
        offCanvas = KwaiRender.createOffscreenCanvas(pw, ph);
      }
      if (offCanvas) {
        offCtx = offCanvas.getContext('2d');
      }
    }
    if (!offCanvas || !offCtx) return false;
    if (pw !== lastW || ph !== lastH || dpr !== lastDpr) {
      offCanvas.width = pw;
      offCanvas.height = ph;
      lastW = pw;
      lastH = ph;
      lastDpr = dpr;
    }
    return true;
  }

  function renderFrame(gl) {
    var layout = (window.AIGCUtils && AIGCUtils.Layout) || { w: 414, h: 896, safeTop: 0 };
    var W = layout.w || 414;
    var H = layout.h || 896;
    var safeTop = layout.safeTop || 0;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var now = PB.Logic.nowMs();
    var dt = lastFrameMs ? Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000)) : 0.016;
    lastFrameMs = now;

    PB.Logic.tickSimulation(dt, now);

    if (!ensureOffscreen(W, H, dpr)) return;
    if (!ensureWebGLBlit(gl)) return;

    var ctx = offCtx;
    var state = PB.Logic.getState();
    var meta = PB.Logic.getMeta();
    var timeSec = now * 0.001;

    resetHitboxes();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (state.shakePower > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.shakePower, (Math.random() - 0.5) * state.shakePower);
    }

    var shopBox = drawShopBackground(ctx, W, H, state, timeSec);
    drawTopHud(ctx, W, safeTop, state);
    drawButcherStage(ctx, W, H, state, shopBox, timeSec);

    if (state.phase === 'event' && state.activeEvent) {
      drawEventOrMilestoneModal(ctx, W, H, safeTop, state, false);
    } else if (state.phase === 'milestone' && state.activeMilestone) {
      drawEventOrMilestoneModal(ctx, W, H, safeTop, state, true);
    } else if (state.phase === 'day_end') {
      drawDayEndModal(ctx, W, H, safeTop, state);
    } else if (state.phase === 'market') {
      drawMarketModal(ctx, W, H, safeTop, state);
    } else if (state.phase === 'sausage') {
      drawSausageModal(ctx, W, H, safeTop, state);
    } else if (state.phase === 'upgrade') {
      drawUpgradeModal(ctx, W, H, safeTop, state);
    } else if (state.phase === 'atlas') {
      drawAtlasModal(ctx, W, H, safeTop, state, meta);
    } else if (state.phase === 'paused') {
      drawPauseModal(ctx, W, H, safeTop, state);
    } else if (state.phase === 'ending') {
      drawEndingReportModal(ctx, W, H, safeTop, state);
    }

    if (state.adPreview) {
      drawAdPreviewOverlay(ctx, W, H, safeTop, state);
    }

    drawEffects(ctx, W, H, state, now);
    ctx.restore();

    // 上传至 WebGL 纹理合批绘制
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.useProgram(glProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, glBuf);
    var aPos = gl.getAttribLocation(glProg, 'aPos');
    var aUv = gl.getAttribLocation(glProg, 'aUv');
    gl.enableVertexAttribArray(aPos);
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, offCanvas);
    gl.uniform1i(gl.getUniformLocation(glProg, 'uTex'), 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  (function installMainClearHook() {
    function tryHook() {
      if (!window.canvas) return false;
      var gl = null;
      try { gl = window.canvas.getContext('webgl'); } catch (e) {}
      if (!gl) return false;
      if (gl.__butcherHooked) return true;
      var origClear = gl.clear.bind(gl);
      var rendering = false;
      var hookedClear = function (mask) {
        origClear(mask);
        if (mask !== gl.COLOR_BUFFER_BIT || rendering) return;
        rendering = true;
        try { renderFrame(gl); } finally { rendering = false; }
      };
      try { gl.clear = hookedClear; } catch (e) {}
      gl.__butcherHooked = true;
      return true;
    }
    if (!tryHook()) {
      var retry = function () { if (!tryHook()) requestAnimationFrame(retry); };
      requestAnimationFrame(retry);
    }
  })();

  PB.Render = {
    getHitboxes: function () { return hitboxes; },
    getMeatRect: function () { return meatRect; }
  };
})();
