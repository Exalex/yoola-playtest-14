/**
 * render.js — 《街头理发店：从推子到总监》高精程序化 Canvas 2D + WebGL 纹理合批渲染引擎
 * 严禁修改 kwaiStandard/main.js；按官方 render-api.md 规范挂接 gl.clear 同帧绘制，0 DOM 操作。
 */
(function () {
  var SB = window.StreetBarber = window.StreetBarber || {};

  var offCanvas = null;
  var offCtx = null;
  var glTex = null;
  var glProg = null;
  var glBuf = null;
  var lastW = 0;
  var lastH = 0;
  var lastDpr = 0;
  var lastFrameMs = 0;

  // 当前帧注册的所有交互热区（逻辑像素坐标，100% 所见即所点）
  var hitboxes = [];
  // 7 束头发的当前逻辑像素裁剪热区
  var strandRects = [];

  function resetHitboxes() {
    hitboxes.length = 0;
    strandRects.length = 0;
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

  // ── 通用 2D 绘制辅助 ─────────────────────────────────────────────────────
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

  function wrapLines(ctx, text, maxW) {
    var str = String(text || '');
    var lines = [];
    var paragraphs = str.split('\n');
    for (var p = 0; p < paragraphs.length; p++) {
      var line = '';
      var chars = paragraphs[p];
      for (var i = 0; i < chars.length; i++) {
        var test = line + chars[i];
        if (ctx.measureText(test).width > maxW && line.length > 0) {
          lines.push(line);
          line = chars[i];
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  function drawButton(ctx, id, x, y, w, h, label, opts) {
    opts = opts || {};
    var bg = opts.disabled ? '#554A44' : (opts.bg || '#D63A2F');
    var border = opts.disabled ? '#7A6E66' : (opts.border || '#FFD972');
    var textColor = opts.disabled ? '#B8ABA2' : (opts.color || '#FFFDF8');
    var fontSize = opts.fontSize || 14;
    var r = opts.radius || 10;

    // 按钮投影
    if (!opts.flat) {
      fillRoundRect(ctx, x, y + 3, w, h, r, 'rgba(0,0,0,0.32)');
    }
    fillRoundRect(ctx, x, y, w, h, r, bg, border, opts.borderWidth || 1.5);

    // 顶部细微高光
    if (!opts.disabled) {
      fillRoundRect(ctx, x + 3, y + 2, w - 6, Math.max(3, h * 0.22), Math.max(2, r - 2), 'rgba(255,255,255,0.16)');
    }

    ctx.fillStyle = textColor;
    ctx.font = 'bold ' + fontSize + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (opts.subLabel) {
      ctx.fillText(label, x + w * 0.5, y + h * 0.37, w - 10);
      ctx.font = '600 ' + Math.max(10, fontSize - 3) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillStyle = opts.subColor || 'rgba(255,250,235,0.88)';
      ctx.fillText(opts.subLabel, x + w * 0.5, y + h * 0.72, w - 10);
    } else {
      ctx.fillText(label, x + w * 0.5, y + h * 0.52, w - 10);
    }

    if (opts.action) {
      addHitbox(id, x, y, w, h, opts.action, opts.payload, opts.disabled);
    }
  }

  // ── 程序化人物情绪头像徽章 ───────────────────────────────────────────────
  function drawAvatarBadge(ctx, cx, cy, r, avatarKey, mood) {
    var artImg = SB.Art && SB.Art.get('avatar-' + avatarKey);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#33221A';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#F0B43A';
    ctx.stroke();
    ctx.clip();

    if (artImg) {
      ctx.drawImage(artImg, cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      return;
    }

    // 背景光晕
    var bgGrad = ctx.createRadialGradient(cx, cy - r * 0.2, 2, cx, cy, r);
    bgGrad.addColorStop(0, '#593B2C');
    bgGrad.addColorStop(1, '#261812');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    var skin = '#F2C7A2';
    var hair = '#261E1C';
    var shirt = '#2E629E';
    if (avatarKey === 'grandpa') { hair = '#D4D6DC'; shirt = '#6E5A46'; skin = '#EAB991'; }
    else if (avatarKey === 'ajie') { hair = '#282321'; shirt = '#DCE4EF'; skin = '#F5CFB4'; }
    else if (avatarKey === 'kevin') { hair = '#C8693B'; shirt = '#B8336A'; skin = '#F2C6A4'; }
    else if (avatarKey === 'xiaohu') { hair = '#231D1A'; shirt = '#26A46E'; skin = '#EAB88E'; }
    else if (avatarKey === 'auntie') { hair = '#4A2F26'; shirt = '#D64A3E'; skin = '#F1C19C'; }
    else if (avatarKey === 'blogger') { hair = '#5A3452'; shirt = '#F0B43A'; skin = '#F8D7BF'; }
    else if (avatarKey === 'delivery') { hair = '#221C19'; shirt = '#F0B43A'; skin = '#E4B186'; }
    else if (avatarKey === 'chief_guest') { hair = '#3A3A40'; shirt = '#1F2533'; skin = '#ECC29E'; }

    // 衣服领口
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.92, r * 0.68, Math.PI, 0);
    ctx.fill();

    // 脸型
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.08, r * 0.44, r * 0.50, 0, 0, Math.PI * 2);
    ctx.fill();

    // 发型/配饰
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.14, r * 0.46, Math.PI, 0);
    ctx.fill();
    if (avatarKey === 'kevin') {
      // 夸张波浪飞机头
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.1, cy - r * 0.36, r * 0.48, r * 0.24, -0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (avatarKey === 'delivery') {
      // 黄色骑手帽
      ctx.fillStyle = '#F0B43A';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.24, r * 0.47, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(cx - r * 0.48, cy - r * 0.28, r * 0.96, r * 0.12);
    } else if (avatarKey === 'blogger') {
      // 贝雷帽
      ctx.fillStyle = '#D63A2F';
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.06, cy - r * 0.42, r * 0.48, r * 0.18, -0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (avatarKey === 'auntie') {
      // 微卷蓬松顶
      ctx.beginPath();
      ctx.arc(cx - r * 0.26, cy - r * 0.34, r * 0.22, 0, Math.PI * 2);
      ctx.arc(cx, cy - r * 0.44, r * 0.24, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.26, cy - r * 0.34, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    // 眉眼与表情
    ctx.strokeStyle = '#2B1B14';
    ctx.fillStyle = '#2B1B14';
    ctx.lineWidth = 2;
    var eyeY = cy + r * 0.05;
    if (mood === 'happy' || mood === 'excited') {
      ctx.beginPath();
      ctx.arc(cx - r * 0.17, eyeY, r * 0.08, Math.PI, 0);
      ctx.arc(cx + r * 0.17, eyeY, r * 0.08, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx - r * 0.17, eyeY, r * 0.06, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.17, eyeY, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }

    // 眼镜（阿杰 / 白领）
    if (avatarKey === 'ajie' || avatarKey === 'office') {
      ctx.strokeStyle = '#3B2D26';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(cx - r * 0.28, eyeY - r * 0.08, r * 0.21, r * 0.16);
      ctx.strokeRect(cx + r * 0.07, eyeY - r * 0.08, r * 0.21, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.07, eyeY);
      ctx.lineTo(cx + r * 0.07, eyeY);
      ctx.stroke();
    }

    // 嘴巴
    ctx.strokeStyle = '#6A2D24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (mood === 'angry' || mood === 'anxious') {
      ctx.arc(cx, cy + r * 0.36, r * 0.12, Math.PI * 1.15, Math.PI * 1.85);
    } else if (mood === 'happy' || mood === 'excited') {
      ctx.arc(cx, cy + r * 0.22, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (mood === 'smug') {
      ctx.moveTo(cx - r * 0.12, cy + r * 0.28);
      ctx.quadraticCurveTo(cx + r * 0.06, cy + r * 0.32, cx + r * 0.16, cy + r * 0.22);
    } else {
      ctx.moveTo(cx - r * 0.10, cy + r * 0.28);
      ctx.lineTo(cx + r * 0.10, cy + r * 0.28);
    }
    ctx.stroke();

    ctx.restore();
  }

  // ── 绘制旋转红白蓝理发灯柱 ───────────────────────────────────────────────
  function drawBarberPole(ctx, x, y, w, h, timeSec) {
    ctx.save();
    // 顶部底盖
    fillRoundRect(ctx, x - 3, y - 6, w + 6, 8, 4, '#C8D0DC', '#3A4252', 1);
    fillRoundRect(ctx, x - 3, y + h - 2, w + 6, 8, 4, '#C8D0DC', '#3A4252', 1);

    roundRect(ctx, x, y, w, h, w * 0.35);
    ctx.clip();
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(x, y, w, h);

    var stripePeriod = 22;
    var offset = (timeSec * 36) % stripePeriod;
    ctx.lineWidth = 7;
    for (var sy = -h; sy < h * 2; sy += stripePeriod) {
      ctx.strokeStyle = '#D63A2F';
      ctx.beginPath();
      ctx.moveTo(x - 6, y + sy + offset);
      ctx.lineTo(x + w + 6, y + sy + offset - w * 0.9);
      ctx.stroke();

      ctx.strokeStyle = '#2264B8';
      ctx.beginPath();
      ctx.moveTo(x - 6, y + sy + offset + stripePeriod * 0.5);
      ctx.lineTo(x + w + 6, y + sy + offset + stripePeriod * 0.5 - w * 0.9);
      ctx.stroke();
    }
    // 玻璃柱高光
    var grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, 'rgba(0,0,0,0.22)');
    grad.addColorStop(0.32, 'rgba(255,255,255,0.42)');
    grad.addColorStop(0.65, 'rgba(255,255,255,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // ── 5 阶店铺背景场景（肉眼可见阶梯跃升！）────────────────────────────────
  function drawShopBackground(ctx, W, H, state, timeSec) {
    var tier = state.shopTier;
    var tierInfo = SB.Logic.getTierInfo(tier);
    var extBg = SB.Art && SB.Art.get(tierInfo.artSlot);

    // 基础氛围渐变
    var bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    if (tier === 1) {
      bgGrad.addColorStop(0, '#3D2618');
      bgGrad.addColorStop(0.45, '#593A25');
      bgGrad.addColorStop(1, '#1E1410');
    } else if (tier === 2) {
      bgGrad.addColorStop(0, '#2C313A');
      bgGrad.addColorStop(0.48, '#403B34');
      bgGrad.addColorStop(1, '#1C1714');
    } else if (tier === 3) {
      bgGrad.addColorStop(0, '#2B221D');
      bgGrad.addColorStop(0.5, '#4A3426');
      bgGrad.addColorStop(1, '#1C1410');
    } else if (tier === 4) {
      bgGrad.addColorStop(0, '#1C1821');
      bgGrad.addColorStop(0.45, '#3A231B');
      bgGrad.addColorStop(1, '#140E0C');
    } else {
      bgGrad.addColorStop(0, '#101626');
      bgGrad.addColorStop(0.45, '#2A1E18');
      bgGrad.addColorStop(1, '#120D0A');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 如有外部精绘建筑背景图，按等比绘制于场景中上区
    if (extBg) {
      var scale = Math.max(W / extBg.width, (H * 0.55) / extBg.height);
      var dw = extBg.width * scale;
      var dh = extBg.height * scale;
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.drawImage(extBg, (W - dw) * 0.5, 90, dw, dh);
      ctx.restore();
    }

    var stageTop = 152;
    var floorY = H * 0.56;

    // 阶梯专属建筑细部
    if (tier === 1) {
      // 1阶：老槐树路边理发摊（蓝白棚布 + 老槐树枝叶 + 炭炉热气 + 手写15元红牌）
      var stripeW = 28;
      for (var sx = 0; sx < W; sx += stripeW) {
        ctx.fillStyle = (Math.floor(sx / stripeW) % 2 === 0) ? '#2264B8' : '#E9EFF7';
        ctx.fillRect(sx, stageTop, stripeW, 24);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, stageTop + 24, W, 6);

      // 左侧老槐树干与摇曳绿叶
      ctx.fillStyle = '#4A3122';
      ctx.fillRect(10, stageTop + 24, 34, floorY - stageTop);
      var sway = Math.sin(timeSec * 1.6) * 4;
      ctx.fillStyle = '#2E6942';
      ctx.beginPath();
      ctx.arc(34 + sway, stageTop + 44, 34, 0, Math.PI * 2);
      ctx.arc(72 + sway * 0.8, stageTop + 34, 26, 0, Math.PI * 2);
      ctx.fill();

      // 手写红纸牌「理发15元」
      fillRoundRect(ctx, W - 92, stageTop + 38, 76, 36, 4, '#C93026', '#F5D88E', 1.5);
      ctx.fillStyle = '#FFF7DE';
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('理发15元', W - 54, stageTop + 56);
      ctx.font = '10px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('纯剪不推卡', W - 54, stageTop + 69);

      // 右下小炭炉与袅袅蒸汽
      ctx.fillStyle = '#3B3430';
      fillRoundRect(ctx, W - 64, floorY - 34, 34, 30, 5, '#48403C', '#241E1C', 1);
      ctx.strokeStyle = 'rgba(255,248,232,0.36)';
      ctx.lineWidth = 2;
      for (var sm = 0; sm < 3; sm++) {
        var smY = floorY - 40 - ((timeSec * 22 + sm * 18) % 44);
        ctx.beginPath();
        ctx.arc(W - 47 + Math.sin(timeSec * 2 + sm) * 5, smY, 5 + sm, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (tier === 2) {
      // 2阶：巷口红白蓝灯箱理发室（复古瓷砖墙 + 旋转灯柱 + 铁皮招牌）
      ctx.strokeStyle = 'rgba(255,248,232,0.08)';
      ctx.lineWidth = 1;
      for (var ty = stageTop + 10; ty < floorY; ty += 26) {
        ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(W, ty); ctx.stroke();
      }
      for (var tx = 0; tx < W; tx += 44) {
        ctx.beginPath(); ctx.moveTo(tx, stageTop + 10); ctx.lineTo(tx, floorY); ctx.stroke();
      }
      // 铁皮招牌
      fillRoundRect(ctx, W * 0.5 - 98, stageTop + 8, 196, 30, 6, '#1E467A', '#FFD972', 2);
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 14px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('巷口红白蓝理发室', W * 0.5, stageTop + 25);

      drawBarberPole(ctx, 18, stageTop + 34, 22, 84, timeSec);
      drawBarberPole(ctx, W - 40, stageTop + 34, 22, 84, timeSec + 0.5);
    } else if (tier === 3) {
      // 3阶：老街精剪造型屋（暖黄吊灯 + 霓虹灯牌 + 独立洗头床剪影）
      // 暖光吊灯
      for (var li = 0; li < 3; li++) {
        var lx = W * (0.22 + li * 0.28);
        ctx.strokeStyle = '#D6A854';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lx, stageTop); ctx.lineTo(lx, stageTop + 26); ctx.stroke();
        var lgrad = ctx.createRadialGradient(lx, stageTop + 34, 3, lx, stageTop + 42, 62);
        lgrad.addColorStop(0, 'rgba(255,220,130,0.45)');
        lgrad.addColorStop(1, 'rgba(255,220,130,0)');
        ctx.fillStyle = lgrad;
        ctx.beginPath(); ctx.arc(lx, stageTop + 42, 62, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFD972';
        ctx.beginPath(); ctx.arc(lx, stageTop + 30, 7, 0, Math.PI * 2); ctx.fill();
      }
      // 霓虹灯牌
      fillRoundRect(ctx, W * 0.5 - 88, stageTop + 38, 176, 28, 14, 'rgba(30,16,24,0.82)', '#FF6E61', 2);
      ctx.fillStyle = '#FFE3A3';
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ 老街精剪 · 明码不推卡 ✦', W * 0.5, stageTop + 53);
      drawBarberPole(ctx, 16, stageTop + 50, 20, 78, timeSec);
    } else if (tier === 4) {
      // 4阶：国潮男士油头馆（胡桃木拱门镜框 + 咖啡吧 + 暖爵士光束）
      ctx.save();
      var beam = ctx.createLinearGradient(W * 0.5, stageTop, W * 0.5, floorY);
      beam.addColorStop(0, 'rgba(240,180,58,0.22)');
      beam.addColorStop(1, 'rgba(240,180,58,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(W * 0.25, stageTop);
      ctx.lineTo(W * 0.75, stageTop);
      ctx.lineTo(W * 0.92, floorY);
      ctx.lineTo(W * 0.08, floorY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 胡桃木拱形大镜
      fillRoundRect(ctx, W * 0.5 - 110, stageTop + 18, 220, 150, 28, 'rgba(255,244,218,0.08)', '#C79248', 4);
      fillRoundRect(ctx, W * 0.5 - 82, stageTop + 8, 164, 24, 6, '#2D1A12', '#F0B43A', 1.5);
      ctx.fillStyle = '#FFD972';
      ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('国潮油头馆 · BARBER', W * 0.5, stageTop + 21);
      drawBarberPole(ctx, 16, stageTop + 32, 22, 92, timeSec);
      drawBarberPole(ctx, W - 38, stageTop + 32, 22, 92, timeSec);
    } else {
      // 5阶：城市首席美学总监沙龙（夜景落地窗 + 金剪刀奖杯墙 + 璀璨聚光灯）
      // 城市夜景窗格
      ctx.fillStyle = 'rgba(24,42,74,0.55)';
      ctx.fillRect(16, stageTop + 10, W - 32, 130);
      ctx.strokeStyle = '#F0B43A';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, stageTop + 10, W - 32, 130);
      // 远处灯火剪影
      for (var b = 0; b < 9; b++) {
        var bx = 26 + b * ((W - 56) / 9);
        var bh = 32 + ((b * 29) % 58);
        ctx.fillStyle = 'rgba(15,24,44,0.85)';
        ctx.fillRect(bx, stageTop + 140 - bh, 26, bh);
        ctx.fillStyle = (Math.sin(timeSec * 2 + b) > 0) ? 'rgba(255,217,114,0.65)' : 'rgba(140,210,255,0.45)';
        ctx.fillRect(bx + 6, stageTop + 140 - bh + 8, 5, 5);
        ctx.fillRect(bx + 15, stageTop + 140 - bh + 18, 5, 5);
      }
      // 烫金首席牌匾
      fillRoundRect(ctx, W * 0.5 - 114, stageTop + 8, 228, 28, 14, '#1B1410', '#FFD972', 2);
      ctx.fillStyle = '#FFD972';
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ 城市首席美学总监沙龙 ★', W * 0.5, stageTop + 23);
      drawBarberPole(ctx, 18, stageTop + 44, 22, 90, timeSec);
      drawBarberPole(ctx, W - 40, stageTop + 44, 22, 90, timeSec);
    }

    // 地面分隔与红毯/木地板
    ctx.fillStyle = tier >= 5 ? '#4E1A18' : (tier >= 3 ? '#3A251A' : '#2E221C');
    ctx.fillRect(0, floorY, W, H - floorY);
    ctx.fillStyle = 'rgba(240,180,58,0.28)';
    ctx.fillRect(0, floorY, W, 2);

    // 网红爆火引流时的闪光灯与氛围光斑
    if (state.viralBoostToday) {
      var flash = 0.08 + 0.08 * Math.abs(Math.sin(timeSec * 6));
      ctx.fillStyle = 'rgba(255, 225, 130, ' + flash.toFixed(3) + ')';
      ctx.fillRect(0, stageTop, W, floorY - stageTop);
    }
  }

  // ── 顶部四维状态栏 + 严格安全区可点工具栏 ────────────────────────────────
  function drawTopHud(ctx, W, safeTop, state) {
    var tierInfo = SB.Logic.getTierInfo();
    // 1. 纯展示状态条（避开左上返回与右上胶囊，y = max(safeTop + 48, 50)，高 50px -> 到 100px）
    var barY = Math.max(safeTop + 48, 50);
    var barH = 50;
    fillRoundRect(ctx, 10, barY, W - 20, barH, 12, 'rgba(24,16,12,0.88)', 'rgba(240,180,58,0.55)', 1.5);

    var cols = [
      { label: '资金', val: '¥' + state.money, color: state.money < 60 ? '#FF6B5E' : '#FFD972' },
      { label: '耗材鲜度', val: state.supply + '%', color: state.supply < 25 ? '#FF6B5E' : '#7CD9FF' },
      { label: '街坊口碑', val: state.rep + '', color: state.rep < 30 ? '#FF6B5E' : '#5CE09B' },
      { label: '老板精力', val: state.energy + '%', color: state.energy < 25 ? '#FF6B5E' : '#FFB566' }
    ];
    var colW = (W - 28) / 4;
    for (var i = 0; i < 4; i++) {
      var cx = 14 + colW * (i + 0.5);
      ctx.fillStyle = 'rgba(251,244,228,0.68)';
      ctx.font = '600 10px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cols[i].label, cx, barY + 15);
      ctx.fillStyle = cols[i].color;
      ctx.font = 'bold 16px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(cols[i].val, cx, barY + 35);
    }

    // 2. 顶部可点击功能行（严格满足 y >= max(safeTop + 64, 108) px，触控高度 44px！）
    var toolY = Math.max(safeTop + 64, 108);
    var btnH = 44;

    // 左侧天数 & 店铺等阶徽章（点击可看升级面板）
    var leftW = Math.max(136, W - 216);
    drawButton(ctx, 'btn_upgrade_top', 10, toolY, leftW, btnH,
      '第' + state.day + '/25天 · ' + tierInfo.shortName,
      {
        subLabel: state.shopTier < 5 ? ('升' + (state.shopTier + 1) + '阶需¥' + SB.Logic.getTierInfo(state.shopTier + 1).upgradeCost) : '已满阶 · 首席总监',
        bg: '#3B251B',
        border: '#F0B43A',
        fontSize: 12,
        subColor: '#FFD972',
        action: 'open_upgrade'
      }
    );

    // 右侧三个 ≥44x44 按钮：图鉴、音效、暂停（暂停固定右上，清晰可辨！）
    var bW = 54;
    var gap = 6;
    var pauseX = W - 10 - 58;
    var soundX = pauseX - gap - bW;
    var atlasX = soundX - gap - bW;

    drawButton(ctx, 'btn_atlas', atlasX, toolY, bW, btnH, '图鉴', {
      bg: '#2A4E7A',
      border: '#9AC5F4',
      fontSize: 13,
      action: 'open_atlas'
    });

    var muted = SB.Audio && SB.Audio.isMuted();
    drawButton(ctx, 'btn_mute', soundX, toolY, bW, btnH, muted ? '静音' : '音效', {
      bg: muted ? '#4B3E38' : '#2C5E46',
      border: '#B8E0CB',
      fontSize: 13,
      action: 'toggle_mute'
    });

    drawButton(ctx, 'btn_pause', pauseX, toolY, 58, btnH, '暂停', {
      bg: '#9E2B25',
      border: '#FFD972',
      fontSize: 13,
      action: 'toggle_pause'
    });
  }

  // ── 互动理发台特写（「只要剪一点点」精准推子微操核心！）──────────────────
  function drawHaircutStage(ctx, W, H, state, timeSec) {
    var cust = state.currentCustomer;
    if (!cust) return;

    var bounce = Math.sin(state.chairBounce * Math.PI) * 8;
    var cx = W * 0.5;
    var headY = Math.max(296, H * 0.375) - bounce;
    var headR = Math.min(62, W * 0.148);
    var style = cust.style;

    // 顶部进度与 Buff 状态提示条
    var infoY = Math.max(162, H * 0.195);
    var queueText = '今日进度：剩 ' + state.customersLeftToday + '/' + state.customersTotalToday + ' 位街坊';
    if (state.combo >= 2) queueText += '  🔥' + state.combo + '连满分';
    fillRoundRect(ctx, cx - 120, infoY, 240, 24, 12, 'rgba(20,13,10,0.72)', 'rgba(240,180,58,0.45)', 1);
    ctx.fillStyle = '#FBF4E4';
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(queueText, cx, infoY + 12);

    // 活跃 Buff 倒计时小胶囊
    var buffList = [];
    var now = SB.Logic.nowMs();
    if (SB.Logic.hasGoldenScissors()) {
      buffList.push('✨黄金剪刀 ' + Math.ceil((state.goldenScissorsUntil - now) / 1000) + 's');
    }
    if (SB.Logic.hasTonyAssistant()) {
      buffList.push('⚡金牌副手 ' + Math.ceil((state.tonyAssistantUntil - now) / 1000) + 's');
    }
    if (state.viralBoostToday) {
      buffList.push('🔥爆火客单x2');
    }
    if (buffList.length) {
      fillRoundRect(ctx, cx - 135, infoY + 28, 270, 22, 11, 'rgba(214,58,47,0.88)', '#FFD972', 1);
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(buffList.join(' · '), cx, infoY + 39);
    }

    // 理发椅靠背
    fillRoundRect(ctx, cx - headR * 1.48, headY - headR * 0.45, headR * 2.96, headR * 2.35, 22, '#5E241E', '#D4A048', 3);
    fillRoundRect(ctx, cx - headR * 1.32, headY - headR * 0.30, headR * 2.64, headR * 2.05, 16, '#7A3027');

    // 顾客红白条纹理发围布
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - headR * 1.35, headY + headR * 1.85);
    ctx.quadraticCurveTo(cx - headR * 1.1, headY + headR * 0.72, cx - headR * 0.35, headY + headR * 0.72);
    ctx.lineTo(cx + headR * 0.35, headY + headR * 0.72);
    ctx.quadraticCurveTo(cx + headR * 1.1, headY + headR * 0.72, cx + headR * 1.35, headY + headR * 1.85);
    ctx.closePath();
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#D63A2F';
    for (var cs = -120; cs <= 120; cs += 20) {
      ctx.fillRect(cx + cs, headY + headR * 0.65, 8, headR * 1.4);
    }
    ctx.restore();
    // 围布领口白带
    fillRoundRect(ctx, cx - headR * 0.42, headY + headR * 0.66, headR * 0.84, 12, 6, '#FFFDF8', '#D8CEBC', 1);

    // 耳朵
    ctx.fillStyle = style.skinTone;
    ctx.beginPath();
    ctx.ellipse(cx - headR * 0.86, headY + 8, 10, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + headR * 0.86, headY + 8, 10, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 脸部轮廓
    ctx.fillStyle = style.skinTone;
    ctx.beginPath();
    ctx.ellipse(cx, headY + 6, headR * 0.84, headR * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(92,54,36,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 腮红
    ctx.fillStyle = 'rgba(230,110,95,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx - headR * 0.44, headY + 20, 10, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + headR * 0.44, headY + 20, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛与情绪反应
    var eyeY = headY + 4;
    ctx.strokeStyle = '#2B1B14';
    ctx.fillStyle = '#2B1B14';
    ctx.lineWidth = 2.6;
    if (cust.mood === 'amazed') {
      // 星星眼！
      ctx.fillStyle = '#F0B43A';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', cx - 20, eyeY + 2);
      ctx.fillText('★', cx + 20, eyeY + 2);
    } else if (cust.mood === 'happy') {
      ctx.beginPath();
      ctx.arc(cx - 20, eyeY + 2, 7, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 20, eyeY + 2, 7, Math.PI, 0);
      ctx.stroke();
    } else if (cust.mood === 'shocked') {
      ctx.fillStyle = '#FFF';
      ctx.beginPath(); ctx.arc(cx - 20, eyeY, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 20, eyeY, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2B1B14';
      ctx.beginPath(); ctx.arc(cx - 20, eyeY, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 20, eyeY, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(cx - 20, eyeY, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 20, eyeY, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF';
      ctx.beginPath(); ctx.arc(cx - 18.5, eyeY - 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 21.5, eyeY - 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
    }

    // 嘴巴
    ctx.strokeStyle = '#6A2D24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (cust.mood === 'shocked') {
      ctx.ellipse(cx, headY + 34, 9, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (cust.mood === 'amazed' || cust.mood === 'happy') {
      ctx.arc(cx, headY + 24, 13, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.moveTo(cx - 10, headY + 31);
      ctx.quadraticCurveTo(cx, headY + 35, cx + 10, headY + 31);
      ctx.stroke();
    }

    // ── 7 束可独立划屏修剪的立体蓬松发簇 + 黄金目标虚线 ───────────────────────
    var strandCount = cust.strands.length;
    var maxHairH = 66;
    var spreadW = headR * 1.66;
    var stepX = spreadW / (strandCount - 1);
    var startX = cx - spreadW * 0.5;
    var targetPts = [];

    // 底层发际线贴合底发，让发型浑然一体不露白缝
    ctx.save();
    ctx.fillStyle = style.hairColor;
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 0.14, headR * 0.88, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.restore();

    for (var i = 0; i < strandCount; i++) {
      var st = cust.strands[i];
      var sx = startX + i * stepX;
      var norm = (i - (strandCount - 1) * 0.5) / ((strandCount - 1) * 0.5);
      var scalpY = headY - headR * 0.46 + norm * norm * 20;
      var curH = st.len * maxHairH;
      var tarH = st.target * maxHairH;
      var topY = scalpY - curH;
      var targetY = scalpY - tarH;
      targetPts.push({ x: sx, y: targetY });

      // 记录每束头发的滑动裁剪热区
      strandRects.push({
        index: i,
        x: sx - stepX * 0.52,
        y: scalpY - maxHairH - 22,
        w: stepX * 1.04,
        h: maxHairH + 34,
        cx: sx,
        tipY: topY
      });

      // 绘制圆润蓬松发簇（柔和贝塞尔圆弧顶 + 发丝光泽）
      var halfW = stepX * 0.56;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sx - halfW, scalpY + 12);
      ctx.bezierCurveTo(sx - halfW * 1.05, topY + curH * 0.15, sx - halfW * 0.55, topY - 4, sx, topY);
      ctx.bezierCurveTo(sx + halfW * 0.55, topY - 4, sx + halfW * 1.05, topY + curH * 0.15, sx + halfW, scalpY + 12);
      ctx.closePath();

      ctx.fillStyle = st.overcut ? '#B8443A' : style.hairColor;
      ctx.fill();

      // 柔和立体高光与锁定绿边
      ctx.strokeStyle = st.overcut ? '#FF6B5E' : (st.locked ? '#5CE09B' : 'rgba(255,255,255,0.22)');
      ctx.lineWidth = st.locked || st.overcut ? 2.4 : 1.2;
      ctx.stroke();

      // 完美锁绿标记小点
      if (st.locked) {
        ctx.fillStyle = '#5CE09B';
        ctx.beginPath();
        ctx.arc(sx, targetY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 闪烁黄金目标虚线（「只要剪一点点」直观修剪基准！）
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -timeSec * 22;
    ctx.strokeStyle = SB.Logic.hasGoldenScissors() ? '#FFD972' : '#7BF5B6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (var k = 0; k < targetPts.length; k++) {
      if (k === 0) ctx.moveTo(targetPts[k].x - 10, targetPts[k].y);
      else ctx.lineTo(targetPts[k].x, targetPts[k].y);
    }
    ctx.lineTo(targetPts[targetPts.length - 1].x + 10, targetPts[targetPts.length - 1].y);
    ctx.stroke();
    ctx.restore();

    // 目标虚线提示标牌（固定在发顶之上，绝不遮挡发丝！）
    var tipGuideY = headY - headR * 0.46 - maxHairH - 22;
    fillRoundRect(ctx, cx - 86, tipGuideY, 172, 20, 10, 'rgba(20,14,10,0.82)', '#7BF5B6', 1);
    ctx.fillStyle = '#9BFAC8';
    ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✂ 划过发丝修剪至绿虚线', cx, tipGuideY + 10);

    // 随指尖移动的电推子/黄金剪刀
    if (state.clipperPos.active) {
      drawClipperTool(ctx, state.clipperPos.x, state.clipperPos.y, SB.Logic.hasGoldenScissors(), timeSec);
    }

    // ── 顾客点单对话气泡与底部操作台（严格位于 H - 68 之上！）───────────────
    var panelTop = Math.max(headY + headR * 1.42, H * 0.555);
    var safeBottom = H - 72;
    var availH = Math.max(190, safeBottom - panelTop);

    // 顾客气泡卡片
    var bubbleH = 54;
    fillRoundRect(ctx, 14, panelTop, W - 28, bubbleH, 12, '#FBF4E4', '#D4A048', 2);
    drawAvatarBadge(ctx, 42, panelTop + bubbleH * 0.5, 20, style.avatar, cust.mood === 'shocked' ? 'angry' : 'happy');
    ctx.fillStyle = '#8C2D23';
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.customerName + ' · ' + style.name, 70, panelTop + 17);
    ctx.fillStyle = '#2B1B14';
    ctx.font = '600 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(style.requestLine, 70, panelTop + 37, W - 96);

    // 主剪发操作按钮行（高 50px）
    var actY = panelTop + bubbleH + 10;
    var actH = 50;
    var gap = 8;
    var mainBtnW = (W - 28 - gap * 2) / 3;

    drawButton(ctx, 'btn_pulse_trim', 14, actY, mainBtnW, actH, '✂ 推子精修', {
      subLabel: '也可直接划头发',
      bg: '#D63A2F',
      border: '#FFD972',
      fontSize: 14,
      action: 'pulse_trim'
    });

    drawButton(ctx, 'btn_settle_pure', 14 + mainBtnW + gap, actY, mainBtnW, actH, '纯手艺收工', {
      subLabel: '明码收款·口碑↑',
      bg: '#26A46E',
      border: '#A9F2CF',
      fontSize: 13,
      action: 'settle_pure'
    });

    drawButton(ctx, 'btn_settle_card', 14 + (mainBtnW + gap) * 2, actY, mainBtnW, actH, '顺口推办卡', {
      subLabel: '资金大涨·口碑↓',
      bg: '#8C316A',
      border: '#F7A8D4',
      fontSize: 13,
      action: 'settle_card'
    });

    // 底部补给与 3 处常驻剧情激励点位行（全部 ▶ 图标 + 自然收益文案）
    var row2Y = actY + actH + 10;
    var row2H = Math.min(48, Math.max(44, safeBottom - row2Y));
    var subGap = 6;
    var uW = (W - 28 - subGap * 4) / 5;

    drawButton(ctx, 'btn_restock', 14, row2Y, uW, row2H, '补耗材', {
      subLabel: '¥45 +45%',
      bg: '#2E4C6E',
      border: '#89BDF2',
      fontSize: 11,
      action: 'restock'
    });

    drawButton(ctx, 'btn_rest', 14 + (uW + subGap), row2Y, uW, row2H, '热敷歇脚', {
      subLabel: '精力+32',
      bg: '#594230',
      border: '#E3C099',
      fontSize: 11,
      action: 'rest_energy'
    });

    drawButton(ctx, 'btn_reward_golden', 14 + (uW + subGap) * 2, row2Y, uW, row2H, '▶黄金剪', {
      subLabel: '必满分x2',
      bg: '#B87414',
      border: '#FFE082',
      fontSize: 11,
      action: 'reward_slot',
      payload: 'golden_scissors'
    });

    drawButton(ctx, 'btn_reward_tony', 14 + (uW + subGap) * 3, row2Y, uW, row2H, '▶副手剪', {
      subLabel: '代剪60秒',
      bg: '#B87414',
      border: '#FFE082',
      fontSize: 11,
      action: 'reward_slot',
      payload: 'tony_assistant'
    });

    drawButton(ctx, 'btn_reward_viral', 14 + (uW + subGap) * 4, row2Y, uW, row2H, '▶爆火引流', {
      subLabel: state.viralBoostToday ? '已生效' : '客单翻倍',
      bg: state.viralBoostToday ? '#4E443E' : '#B87414',
      border: '#FFE082',
      fontSize: 11,
      disabled: state.viralBoostToday,
      action: 'reward_slot',
      payload: 'viral_video'
    });

    // 底部纯展示「手艺流派 & 江湖暗线风向标」（高屏优雅补白，严格非交互且不越过底安全线）
    var ledgerY = row2Y + row2H + 12;
    var ledgerH = Math.min(118, safeBottom - ledgerY);
    if (ledgerH >= 74) {
      fillRoundRect(ctx, 14, ledgerY, W - 28, ledgerH, 12, 'rgba(26,17,13,0.82)', 'rgba(240,180,58,0.42)', 1.2);
      ctx.fillStyle = '#FFD972';
      ctx.font = 'bold 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('经营流派倾向：纯手艺良心 ' + state.conscience + '  VS  办卡套路 ' + state.cardPush, 24, ledgerY + 18);

      // 流派双色进度条
      var barX = 24;
      var barW = W - 48;
      var ratio = state.conscience / Math.max(1, state.conscience + state.cardPush);
      fillRoundRect(ctx, barX, ledgerY + 30, barW, 10, 5, '#8C316A');
      fillRoundRect(ctx, barX, ledgerY + 30, Math.max(10, barW * ratio), 10, 5, '#26A46E');

      // 三条暗线进度小标牌
      var f = state.storyFlags || {};
      var arcLabels = [
        { name: '社恐阿杰', st: f.arc1_complete ? '已圆满' : (f.ajie_corp_deal ? '获大单' : (f.ajie_helped ? '埋人情' : (f.ajie_scammed ? '结怨' : '待触发'))) },
        { name: '隔壁凯文', st: f.arc2_complete ? '已圆满' : (f.absorbed_clients ? '接老客' : (f.fought_honestly ? '硬刚中' : '待交锋')) },
        { name: '学徒小虎', st: f.arc3_complete ? '已圆满' : (f.xiaohu_partner ? '合伙人' : (f.taught_xiaohu ? '学艺中' : (f.xiaohu_left ? '已离开' : '待拜师'))) }
      ];
      var aW = (W - 48 - 12) / 3;
      for (var ai = 0; ai < 3; ai++) {
        var ax = 24 + ai * (aW + 6);
        var ay = ledgerY + 48;
        var ah = Math.min(34, ledgerH - 54);
        if (ah >= 22) {
          var isDone = arcLabels[ai].st === '已圆满' || arcLabels[ai].st === '获大单' || arcLabels[ai].st === '合伙人' || arcLabels[ai].st === '接老客';
          fillRoundRect(ctx, ax, ay, aW, ah, 7, isDone ? 'rgba(38,164,110,0.28)' : 'rgba(255,244,228,0.08)', isDone ? '#5CE09B' : 'rgba(240,180,58,0.35)', 1);
          ctx.fillStyle = isDone ? '#8BF5BE' : '#E3D5C3';
          ctx.font = 'bold 10.5px "PingFang SC","Microsoft YaHei",sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(arcLabels[ai].name + '·' + arcLabels[ai].st, ax + aW * 0.5, ay + ah * 0.52, aW - 8);
        }
      }
    }
  }

  function drawClipperTool(ctx, x, y, isGolden, timeSec) {
    ctx.save();
    var vib = Math.sin(timeSec * 65) * 1.5;
    ctx.translate(x + vib, y);
    ctx.rotate(-0.45);
    fillRoundRect(ctx, -12, -22, 24, 44, 8, isGolden ? '#F0B43A' : '#2C3847', '#FFFDF8', 1.8);
    fillRoundRect(ctx, -14, -29, 28, 10, 2, '#E5ECF5', '#44505E', 1.2);
    // 刀齿
    ctx.fillStyle = '#333';
    for (var t = -11; t <= 11; t += 4.4) {
      ctx.fillRect(t, -32, 2, 4);
    }
    ctx.restore();
  }

  // ── 统一独立背景板弹窗（剧情事件 / 暗线回旋镖 / 5天生死考）────────────────
  function drawEventOrMilestoneModal(ctx, W, H, state, isMilestone) {
    ctx.fillStyle = 'rgba(12, 8, 6, 0.76)';
    ctx.fillRect(0, 0, W, H);

    var safeTop = (window.AIGCUtils && AIGCUtils.Layout && AIGCUtils.Layout.safeTop) || 0;
    var topMin = Math.max(safeTop + 68, 110);
    var botMax = H - 72;
    var cardW = Math.min(378, W - 24);
    var cardX = (W - cardW) * 0.5;
    var ev = isMilestone ? state.activeMilestone : state.activeEvent.data;
    var isArc = !isMilestone && state.activeEvent.isArc;
    var isFeedback = !isMilestone && !!state.activeEvent.feedback;
    var bodyText = isFeedback ? state.activeEvent.feedback : (ev.desc || ev.text);

    ctx.font = '500 13.5px "PingFang SC","Microsoft YaHei",sans-serif';
    var lines = wrapLines(ctx, bodyText, cardW - 44);
    var boxH = Math.max(76, lines.length * 21 + 22);
    var choices = ev.choices || [];
    var gap = 10;
    var chH = 74;
    var neededH = 56 + 68 + boxH + 16 + (isFeedback ? 64 : (choices.length * chH + Math.max(0, choices.length - 1) * gap + 18));
    var cardH = Math.min(Math.max(300, neededH), botMax - topMin);
    var cardY = topMin + (botMax - topMin - cardH) * 0.42;

    // 弹窗独立复古画风背景板
    fillRoundRect(ctx, cardX, cardY, cardW, cardH, 16, '#FBF4E4', isMilestone ? '#D63A2F' : '#F0B43A', 3);
    // 顶部红金标题栏
    fillRoundRect(ctx, cardX + 2, cardY + 2, cardW - 4, 42, 14, isMilestone ? '#B82921' : '#3A2318');

    var headerTitle = isMilestone
      ? ('⚔ 每5天生死考 · 第' + state.day + '天')
      : (isArc ? ('🪃 ' + ev.arcName + ' · ' + ev.act) : ('💬 街头理发日常 · 第' + state.day + '天'));

    ctx.fillStyle = '#FFD972';
    ctx.font = 'bold 14px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(headerTitle, W * 0.5, cardY + 23, cardW - 24);

    // 人物头像 + 说话人 + 事件标题
    var bodyY = cardY + 56;
    drawAvatarBadge(ctx, cardX + 42, bodyY + 28, 26, ev.avatar || 'grandpa', ev.mood || 'neutral');
    ctx.fillStyle = '#A83226';
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(ev.speaker || (isMilestone ? '街道考核官' : '老街坊'), cardX + 78, bodyY + 14);

    ctx.fillStyle = '#2B1B14';
    ctx.font = 'bold 15px "PingFang SC","Microsoft YaHei",sans-serif';
    var titleLines = wrapLines(ctx, ev.title, cardW - 94);
    for (var tl = 0; tl < Math.min(2, titleLines.length); tl++) {
      ctx.fillText(titleLines[tl], cardX + 78, bodyY + 34 + tl * 20);
    }

    // 剧情正文卡片区
    var descY = bodyY + 68;
    ctx.font = '500 13.5px "PingFang SC","Microsoft YaHei",sans-serif';
    fillRoundRect(ctx, cardX + 14, descY, cardW - 28, boxH, 10, '#F3E5CA', '#D7C09E', 1.2);
    ctx.fillStyle = '#2B1B14';
    ctx.textAlign = 'left';
    for (var li = 0; li < lines.length; li++) {
      ctx.fillText(lines[li], cardX + 24, descY + 18 + li * 21);
    }

    // 选项按钮区（带清晰因果预览标签！）
    var optY = descY + boxH + 14;
    if (isFeedback) {
      drawButton(ctx, 'btn_event_continue', cardX + 24, Math.min(cardY + cardH - 60, optY + 6), cardW - 48, 48, '收好心得 · 继续营业', {
        bg: '#26A46E',
        border: '#FFD972',
        fontSize: 15,
        action: 'event_choice',
        payload: 0
      });
      return;
    }

    var remainH = (cardY + cardH - 14) - optY;
    chH = Math.min(76, Math.max(58, (remainH - gap * (choices.length - 1)) / Math.max(1, choices.length)));

    for (var ci = 0; ci < choices.length; ci++) {
      var ch = choices[ci];
      var by = optY + ci * (chH + gap);
      var btnBg = ci === 0 ? '#352219' : (ci === 1 ? '#293D59' : '#632949');
      fillRoundRect(ctx, cardX + 14, by + 2, cardW - 28, chH, 10, 'rgba(0,0,0,0.2)');
      fillRoundRect(ctx, cardX + 14, by, cardW - 28, chH, 10, btnBg, '#F0B43A', 1.6);

      ctx.fillStyle = '#FFFDF8';
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      var clines = wrapLines(ctx, (ci + 1) + '. ' + ch.label, cardW - 50);
      ctx.fillText(clines[0], cardX + 24, by + 18);
      if (clines[1]) {
        ctx.fillText(clines[1], cardX + 24, by + 35);
      }

      // 因果预览胶囊标签
      var tags = ch.tags || [];
      var tx = cardX + 24;
      var ty = by + chH - 16;
      ctx.font = 'bold 10.5px "PingFang SC","Microsoft YaHei",sans-serif';
      for (var ti = 0; ti < tags.length; ti++) {
        var tg = tags[ti];
        var tw = Math.min(88, ctx.measureText(tg).width + 12);
        if (tx + tw > cardX + cardW - 20) break;
        var isCardTag = tg.indexOf('办卡') >= 0;
        var isBad = !isCardTag && tg.indexOf('-') >= 0;
        var isGood = !isCardTag && !isBad && (tg.indexOf('+') >= 0 || tg.indexOf('人情') >= 0 || tg.indexOf('圆满') >= 0 || tg.indexOf('忠心') >= 0 || tg.indexOf('坚守') >= 0 || tg.indexOf('反击') >= 0 || tg.indexOf('培养') >= 0);
        var tagBg = isCardTag ? '#8C316A' : (isGood ? '#1F6E4A' : (isBad ? '#8E2B25' : '#4C403A'));
        fillRoundRect(ctx, tx, ty - 9, tw, 18, 9, tagBg);
        ctx.fillStyle = '#FFFDF5';
        ctx.textAlign = 'center';
        ctx.fillText(tg, tx + tw * 0.5, ty);
        tx += tw + 5;
      }

      addHitbox((isMilestone ? 'btn_mile_' : 'btn_ev_') + ci, cardX + 14, by, cardW - 28, chH,
        isMilestone ? 'milestone_choice' : 'event_choice', ci, false);
    }
  }

  // ── 打烊日结面板（含第4处激励点位：打烊营收双倍 + 升阶直通）──────────────
  function drawDayEndModal(ctx, W, H, state) {
    ctx.fillStyle = 'rgba(12, 8, 6, 0.78)';
    ctx.fillRect(0, 0, W, H);

    var safeTop = (window.AIGCUtils && AIGCUtils.Layout && AIGCUtils.Layout.safeTop) || 0;
    var topMin = Math.max(safeTop + 68, 110);
    var botMax = H - 72;
    var cardW = Math.min(368, W - 28);
    var cardX = (W - cardW) * 0.5;
    var cardH = Math.min(430, botMax - topMin);
    var cardY = topMin + (botMax - topMin - cardH) * 0.45;

    fillRoundRect(ctx, cardX, cardY, cardW, cardH, 16, '#FBF4E4', '#F0B43A', 3);
    fillRoundRect(ctx, cardX + 2, cardY + 2, cardW - 4, 44, 14, '#2E1E16');
    ctx.fillStyle = '#FFD972';
    ctx.font = 'bold 16px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏮 第 ' + state.day + ' 天打烊账本', W * 0.5, cardY + 24);

    // 账本指标
    var sy = cardY + 62;
    fillRoundRect(ctx, cardX + 16, sy, cardW - 32, 114, 12, '#F3E5CA', '#D7C09E', 1.2);
    var rows = [
      ['今日营业额', '+¥' + state.dayRevenue, '#B83226'],
      ['当前流动资金', '¥' + state.money, '#2B1B14'],
      ['街坊口碑 / 良心手艺', state.rep + ' 分 / ' + state.conscience + ' 分', '#1E7A50'],
      ['距离下次生死考', '还有 ' + (5 - (state.day % 5 || 5)) + ' 天', '#2264B8']
    ];
    for (var i = 0; i < rows.length; i++) {
      var ry = sy + 20 + i * 25;
      ctx.fillStyle = '#6E5446';
      ctx.font = '600 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(rows[i][0], cardX + 28, ry);
      ctx.fillStyle = rows[i][2];
      ctx.font = 'bold 14px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(rows[i][1], cardX + cardW - 28, ry);
    }

    // 店铺升阶提示条
    var upY = sy + 126;
    if (state.shopTier < 5) {
      var nextT = SB.Logic.getTierInfo(state.shopTier + 1);
      var canUp = state.money >= nextT.upgradeCost && state.rep >= nextT.minRep;
      drawButton(ctx, 'btn_dayend_upgrade', cardX + 16, upY, cardW - 32, 48,
        canUp ? ('✨ 立刻升阶：' + nextT.name + ' (¥' + nextT.upgradeCost + ')') : ('下阶「' + nextT.shortName + '」需 ¥' + nextT.upgradeCost + ' & 口碑' + nextT.minRep),
        {
          bg: canUp ? '#26A46E' : '#85776E',
          border: '#FFD972',
          fontSize: 13,
          disabled: !canUp,
          action: 'upgrade_shop'
        }
      );
    } else {
      fillRoundRect(ctx, cardX + 16, upY, cardW - 32, 42, 10, '#2E1E16', '#FFD972', 1.5);
      ctx.fillStyle = '#FFD972';
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ 已达最高 Ⅴ 阶城市首席总监沙龙 ★', W * 0.5, upY + 21);
    }

    // 第 4 处剧情激励点位：打烊营收双倍（非强阻断，底部有明确免费按钮，且免费按钮延迟 0.8s 防误触）
    var doubleY = upY + 58;
    var elapsed = SB.Logic.nowMs() - state.modalOpenedAt;
    var nextReady = elapsed >= 800;

    drawButton(ctx, 'btn_reward_double', cardX + 16, doubleY, cardW - 32, 50,
      state.doubleClaimedToday ? '✓ 今日营业额已双倍入账' : ('▶ 打烊营业额双倍入账 (+¥' + Math.max(45, state.dayRevenue) + ')'),
      {
        bg: state.doubleClaimedToday ? '#6D625A' : '#D68918',
        border: '#FFF0A8',
        fontSize: 14,
        disabled: state.doubleClaimedToday,
        action: 'reward_slot',
        payload: 'double_revenue'
      }
    );

    // 免费进入明天按钮（延迟 0.8s 激活）
    drawButton(ctx, 'btn_next_day', cardX + 16, doubleY + 60, cardW - 32, 48,
      nextReady ? ('收摊休息 · 开启第 ' + (state.day + 1) + ' 天') : '正在核对今日账本…',
      {
        bg: '#D63A2F',
        border: '#FFD972',
        fontSize: 15,
        disabled: !nextReady,
        action: 'next_day'
      }
    );
  }

  // ── 店铺 5 阶升阶与补给面板 ───────────────────────────────────────────────
  function drawUpgradeModal(ctx, W, H, state) {
    ctx.fillStyle = 'rgba(12, 8, 6, 0.78)';
    ctx.fillRect(0, 0, W, H);
    var safeTop = (window.AIGCUtils && AIGCUtils.Layout && AIGCUtils.Layout.safeTop) || 0;
    var topMin = Math.max(safeTop + 68, 110);
    var botMax = H - 72;
    var cardW = Math.min(378, W - 24);
    var cardX = (W - cardW) * 0.5;
    var cardH = Math.min(520, botMax - topMin);
    var cardY = topMin + (botMax - topMin - cardH) * 0.4;

    fillRoundRect(ctx, cardX, cardY, cardW, cardH, 16, '#FBF4E4', '#F0B43A', 3);
    fillRoundRect(ctx, cardX + 2, cardY + 2, cardW - 4, 42, 14, '#2E1E16');
    ctx.fillStyle = '#FFD972';
    ctx.font = 'bold 15px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏪 店铺五阶跃升蓝图', W * 0.5, cardY + 23);

    var tiers = SB.SHOP_TIERS || [];
    var rowY = cardY + 54;
    var rowH = 66;
    for (var i = 0; i < tiers.length; i++) {
      var t = tiers[i];
      var ry = rowY + i * (rowH + 6);
      var owned = state.shopTier >= t.tier;
      var isNext = state.shopTier + 1 === t.tier;
      var canBuy = isNext && state.money >= t.upgradeCost && state.rep >= t.minRep;
      fillRoundRect(ctx, cardX + 14, ry, cardW - 28, rowH, 10,
        owned ? '#E6F5EC' : (isNext ? '#FFF3D4' : '#EFE7D6'),
        owned ? '#26A46E' : (isNext ? '#D68918' : '#CBBAA0'),
        1.5
      );
      ctx.fillStyle = '#2B1B14';
      ctx.font = 'bold 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(t.tier + '阶 · ' + t.name, cardX + 24, ry + 18);

      ctx.fillStyle = '#6E5446';
      ctx.font = '11px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('基础客单 ¥' + t.basePrice + ' · 每日 ' + t.dailyCustomers + ' 位街坊', cardX + 24, ry + 36);
      ctx.fillText(t.desc, cardX + 24, ry + 52, cardW - 125);

      if (owned) {
        fillRoundRect(ctx, cardX + cardW - 86, ry + 18, 62, 28, 8, '#26A46E');
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(state.shopTier === t.tier ? '当前门面' : '已超越', cardX + cardW - 55, ry + 32);
      } else if (isNext) {
        drawButton(ctx, 'btn_buy_tier_' + t.tier, cardX + cardW - 96, ry + 14, 74, 38, '升阶', {
          subLabel: '¥' + t.upgradeCost + '/口' + t.minRep,
          bg: canBuy ? '#D63A2F' : '#85776E',
          border: '#FFD972',
          fontSize: 12,
          disabled: !canBuy,
          action: 'upgrade_shop'
        });
      } else {
        ctx.fillStyle = '#8C7A6B';
        ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('需先升前阶', cardX + cardW - 56, ry + 32);
      }
    }

    drawButton(ctx, 'btn_close_upgrade', cardX + cardW * 0.5 - 70, cardY + cardH - 54, 140, 44, '返回理发台', {
      bg: '#3A2318',
      border: '#F0B43A',
      fontSize: 14,
      action: 'close_overlay'
    });
  }

  // ── 发型图鉴 & 结局成就墙（跨局持久化）────────────────────────────────────
  function drawAtlasModal(ctx, W, H, state, meta) {
    ctx.fillStyle = 'rgba(12, 8, 6, 0.80)';
    ctx.fillRect(0, 0, W, H);
    var safeTop = (window.AIGCUtils && AIGCUtils.Layout && AIGCUtils.Layout.safeTop) || 0;
    var topMin = Math.max(safeTop + 68, 110);
    var botMax = H - 72;
    var cardW = Math.min(380, W - 24);
    var cardX = (W - cardW) * 0.5;
    var cardH = Math.min(540, botMax - topMin);
    var cardY = topMin + (botMax - topMin - cardH) * 0.4;

    fillRoundRect(ctx, cardX, cardY, cardW, cardH, 16, '#FBF4E4', '#F0B43A', 3);
    fillRoundRect(ctx, cardX + 2, cardY + 2, cardW - 4, 42, 14, '#224C7A');
    ctx.fillStyle = '#FFFDF5';
    ctx.font = 'bold 15px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var hairCnt = Object.keys(meta.unlockedHairs || {}).length;
    var endCnt = Object.keys(meta.unlockedEndings || {}).length;
    ctx.fillText('📖 经典发型图鉴 (' + hairCnt + '/10) · 结局墙 (' + endCnt + '/6)', W * 0.5, cardY + 23);

    // 发型网格 2列 x 5行
    var hairs = SB.HAIRSTYLES || [];
    var gx = cardX + 14;
    var gy = cardY + 54;
    var cellW = (cardW - 36) / 2;
    var cellH = 44;
    for (var i = 0; i < hairs.length; i++) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var cx = gx + col * (cellW + 8);
      var cy = gy + row * (cellH + 6);
      var unlocked = !!(meta.unlockedHairs && meta.unlockedHairs[hairs[i].id]);
      fillRoundRect(ctx, cx, cy, cellW, cellH, 8, unlocked ? '#FFF7E2' : '#E8DFCF', unlocked ? '#D68918' : '#C8BCA8', 1.2);
      ctx.fillStyle = unlocked ? '#2B1B14' : '#8A7E74';
      ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(unlocked ? ('✓ ' + hairs[i].name) : ('🔒 ' + hairs[i].name), cx + 8, cy + 16, cellW - 14);
      ctx.fillStyle = unlocked ? '#26A46E' : '#9B8E83';
      ctx.font = '10px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(unlocked ? ('客单加 ¥' + hairs[i].bonusPrice + ' · ' + hairs[i].customerName) : ('第' + hairs[i].minTier + '阶店铺解锁'), cx + 8, cy + 33, cellW - 14);
    }

    // 结局成就墙预览
    var endY = gy + 5 * (cellH + 6) + 8;
    ctx.fillStyle = '#3A2318';
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🏆 跨局结局成就墙（已通关 ' + (meta.playthroughCount || 0) + ' 次 · 最高总营收 ¥' + (meta.bestRevenue || 0) + '）', gx, endY);

    var ends = SB.ENDINGS || [];
    var eW = (cardW - 38) / 3;
    for (var e = 0; e < ends.length; e++) {
      var ec = e % 3;
      var er = Math.floor(e / 3);
      var ex = gx + ec * (eW + 5);
      var ey = endY + 14 + er * 34;
      var eu = !!(meta.unlockedEndings && meta.unlockedEndings[ends[e].id]);
      fillRoundRect(ctx, ex, ey, eW, 28, 7, eu ? '#3A2318' : '#E3DAC8', eu ? '#FFD972' : '#C4B7A3', 1);
      ctx.fillStyle = eu ? '#FFD972' : '#8C8076';
      ctx.font = 'bold 10.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(eu ? ends[e].title : '未解锁结局', ex + eW * 0.5, ey + 14, eW - 8);
    }

    // 桌面快捷方式引导按钮 + 关闭按钮
    var btnRowY = cardY + cardH - 54;
    if (state.shortcutAvailable) {
      drawButton(ctx, 'btn_shortcut', cardX + 16, btnRowY, (cardW - 40) * 0.52, 44, '📌 添加桌面领回访礼', {
        bg: '#26A46E',
        border: '#FFD972',
        fontSize: 12,
        action: 'add_shortcut'
      });
      drawButton(ctx, 'btn_close_atlas', cardX + 24 + (cardW - 40) * 0.52, btnRowY, (cardW - 40) * 0.48, 44, '返回理发台', {
        bg: '#3A2318',
        border: '#F0B43A',
        fontSize: 13,
        action: 'close_overlay'
      });
    } else {
      drawButton(ctx, 'btn_close_atlas', cardX + cardW * 0.5 - 70, btnRowY, 140, 44, '返回理发台', {
        bg: '#3A2318',
        border: '#F0B43A',
        fontSize: 14,
        action: 'close_overlay'
      });
    }
  }

  // ── 暂停菜单弹窗（严格满足继续 / 重新开始 / 章节进度 / 分享 / 回到首页）─
  function drawPauseModal(ctx, W, H, state) {
    ctx.fillStyle = 'rgba(12, 8, 6, 0.78)';
    ctx.fillRect(0, 0, W, H);
    var cardW = Math.min(320, W - 44);
    var cardX = (W - cardW) * 0.5;
    var cardH = 360;
    var cardY = Math.max(120, (H - cardH) * 0.46);

    fillRoundRect(ctx, cardX, cardY, cardW, cardH, 16, '#FBF4E4', '#F0B43A', 3);
    fillRoundRect(ctx, cardX + 2, cardY + 2, cardW - 4, 44, 14, '#3A2318');
    ctx.fillStyle = '#FFD972';
    ctx.font = 'bold 16px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⏸ 暂停一下 · 第 ' + state.day + '/25 天', W * 0.5, cardY + 24);

    var bx = cardX + 24;
    var bw = cardW - 48;
    var items = [
      { id: 'btn_p_resume', label: '继续营业', bg: '#26A46E', action: 'toggle_pause' },
      { id: 'btn_p_restart', label: '重新开张（保留图鉴）', bg: '#D63A2F', action: 'restart_game' },
      { id: 'btn_p_atlas', label: '查看图鉴与成就墙', bg: '#2264B8', action: 'open_atlas' },
      { id: 'btn_p_share', label: '分享当前战绩', bg: '#C77A16', action: 'share_report' },
      { id: 'btn_p_shortcut', label: '添加桌面快捷入口', bg: '#5B4232', action: 'add_shortcut' }
    ];
    for (var i = 0; i < items.length; i++) {
      drawButton(ctx, items[i].id, bx, cardY + 62 + i * 56, bw, 46, items[i].label, {
        bg: items[i].bg,
        border: '#FFD972',
        fontSize: 14,
        action: items[i].action
      });
    }
  }

  // ── 局末「发家致富人生战报卡」（称号 + 总营收 + 暗线因果 + 录屏/分享/二刷）─
  function drawEndingReportModal(ctx, W, H, state) {
    ctx.fillStyle = 'rgba(10, 6, 5, 0.88)';
    ctx.fillRect(0, 0, W, H);
    var safeTop = (window.AIGCUtils && AIGCUtils.Layout && AIGCUtils.Layout.safeTop) || 0;
    var topMin = Math.max(safeTop + 64, 108);
    var botMax = H - 72;
    var cardW = Math.min(380, W - 24);
    var cardX = (W - cardW) * 0.5;
    var cardH = Math.min(580, botMax - topMin);
    var cardY = topMin + (botMax - topMin - cardH) * 0.4;

    var ending = state.activeEnding || SB.ENDINGS[4];

    // 鎏金喜庆人生战报证书边框
    fillRoundRect(ctx, cardX, cardY, cardW, cardH, 18, '#231612', '#FFD972', 3);
    fillRoundRect(ctx, cardX + 8, cardY + 8, cardW - 16, cardH - 16, 13, '#FBF4E4', '#D63A2F', 1.5);

    // 顶部徽章
    fillRoundRect(ctx, cardX + 24, cardY + 18, cardW - 48, 28, 14, ending.accent || '#D63A2F', '#FFD972', 1.2);
    ctx.fillStyle = '#FFFDF5';
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ 25天街头创业人生战报 · ' + ending.badge + ' ★', W * 0.5, cardY + 32);

    // 专属称号
    ctx.fillStyle = '#9E241C';
    ctx.font = 'bold 23px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('「' + ending.title + '」', W * 0.5, cardY + 68, cardW - 36);

    ctx.fillStyle = '#5E463A';
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('击败全城 ' + ending.beatPercent + '% 街头理发创业者 · ' + SB.Logic.getTierInfo().name, W * 0.5, cardY + 92);

    // 核心四格战绩
    var statY = cardY + 108;
    var sW = (cardW - 44) / 4;
    var sCols = [
      ['总营业额', '¥' + state.totalRevenue],
      ['街坊口碑', state.rep + '分'],
      ['良心手艺', state.conscience + '分'],
      ['满分精剪', state.perfectCuts + '次']
    ];
    for (var s = 0; s < 4; s++) {
      var sx = cardX + 16 + s * (sW + 4);
      fillRoundRect(ctx, sx, statY, sW, 48, 8, '#F2E2C4', '#D9BE94', 1);
      ctx.fillStyle = '#755B4C';
      ctx.font = '10px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(sCols[s][0], sx + sW * 0.5, statY + 15);
      ctx.fillStyle = '#B82E22';
      ctx.font = 'bold 14px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(sCols[s][1], sx + sW * 0.5, statY + 34);
    }

    // 结局评语
    var sumY = statY + 58;
    ctx.font = '500 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
    var sumLines = wrapLines(ctx, ending.summary, cardW - 48);
    var sumH = Math.max(66, sumLines.length * 18 + 14);
    fillRoundRect(ctx, cardX + 16, sumY, cardW - 32, sumH, 10, '#FFFDF7', '#E0CEB1', 1);
    ctx.fillStyle = '#2B1B14';
    ctx.textAlign = 'left';
    for (var sl = 0; sl < sumLines.length; sl++) {
      ctx.fillText(sumLines[sl], cardX + 24, sumY + 14 + sl * 18);
    }

    // 三条跨天暗线因果回顾
    var recapY = sumY + sumH + 10;
    ctx.fillStyle = '#8C2D23';
    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('🪃 三条江湖暗线因果回顾：', cardX + 18, recapY + 8);

    var recaps = SB.buildArcRecap ? SB.buildArcRecap(state.storyFlags) : [];
    ctx.fillStyle = '#3C2A21';
    ctx.font = '11.5px "PingFang SC","Microsoft YaHei",sans-serif';
    var curY = recapY + 26;
    for (var r = 0; r < recaps.length; r++) {
      var rLines = wrapLines(ctx, recaps[r], cardW - 44);
      for (var rl = 0; rl < rLines.length; rl++) {
        if (curY < cardY + cardH - 116) {
          ctx.fillText(rLines[rl], cardX + 20, curY);
          curY += 17;
        }
      }
      curY += 3;
    }

    // 底部操作按钮：录屏高光 + 炫耀分享 + 二刷冲神话
    var b1Y = cardY + cardH - 108;
    var halfW = (cardW - 44) * 0.5;
    drawButton(ctx, 'btn_end_record', cardX + 16, b1Y, halfW, 44, state.recordingActive ? '⏹ 结束录屏' : '🎬 录制高光', {
      bg: '#2264B8',
      border: '#9AC5F4',
      fontSize: 13,
      action: 'record_highlight'
    });
    drawButton(ctx, 'btn_end_share', cardX + 28 + halfW, b1Y, halfW, 44, '📤 炫耀人生战报', {
      bg: '#D68918',
      border: '#FFF0A8',
      fontSize: 13,
      action: 'share_report'
    });
    drawButton(ctx, 'btn_end_replay', cardX + 16, b1Y + 52, cardW - 32, 46, '🔥 开启二刷 · 冲击神话宗师结局', {
      bg: '#D63A2F',
      border: '#FFD972',
      fontSize: 14,
      action: 'restart_game'
    });
  }

  // ── 本地 H5 纯 Canvas 激励体验测试遮罩（支持确认发奖与×取消不发奖）──
  function drawAdPreviewOverlay(ctx, W, H, state) {
    var prev = state.adPreview;
    if (!prev) return;
    ctx.fillStyle = 'rgba(8, 6, 5, 0.86)';
    ctx.fillRect(0, 0, W, H);

    var cardW = Math.min(340, W - 36);
    var cardX = (W - cardW) * 0.5;
    var cardH = 264;
    var cardY = Math.max(130, (H - cardH) * 0.45);

    fillRoundRect(ctx, cardX, cardY, cardW, cardH, 16, '#231814', '#FFD972', 2.5);

    // 右上角 × 取消按钮（取消严格不发奖！）
    drawButton(ctx, 'btn_ad_cancel', cardX + cardW - 48, cardY + 10, 38, 38, '×', {
      bg: '#52423B',
      border: '#CBB8A6',
      fontSize: 20,
      action: 'ad_cancel'
    });

    ctx.fillStyle = '#FFD972';
    ctx.font = 'bold 16px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶ ' + prev.title, W * 0.5 - 10, cardY + 34, cardW - 74);

    ctx.fillStyle = '#FBF4E4';
    ctx.font = '13px "PingFang SC","Microsoft YaHei",sans-serif';
    var dLines = wrapLines(ctx, prev.desc, cardW - 44);
    for (var i = 0; i < dLines.length; i++) {
      ctx.fillText(dLines[i], W * 0.5, cardY + 86 + i * 21);
    }

    fillRoundRect(ctx, cardX + 20, cardY + 138, cardW - 40, 42, 8, 'rgba(255,245,220,0.1)', 'rgba(255,217,114,0.35)', 1);
    ctx.fillStyle = '#D9C8B8';
    ctx.font = '11.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('本地预览激励测试：上线后将自动衔接平台激励权益', W * 0.5, cardY + 159, cardW - 52);

    drawButton(ctx, 'btn_ad_confirm', cardX + 24, cardY + 196, cardW - 48, 48, '完成体验 · 立即领取奖励', {
      bg: '#26A46E',
      border: '#FFD972',
      fontSize: 14,
      action: 'ad_confirm'
    });
  }

  // ── 粒子、飘字与 Toast ───────────────────────────────────────────────────
  function drawEffects(ctx, W, H, state, now) {
    // 粒子
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];
      var alpha = Math.max(0, 1 - (now - p.born) / p.life);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === 'hair') {
        ctx.fillRect(-p.size, -1.5, p.size * 2, 3);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 飘字
    for (var j = 0; j < state.floatingTexts.length; j++) {
      var ft = state.floatingTexts[j];
      var t = (now - ft.born) / ft.life;
      var a = Math.max(0, 1 - t * t);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = 'bold ' + ft.size + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(26,14,10,0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 顶部轻提示 Toast（不遮挡底部按钮）
    if (state.toastText && now < state.toastUntil) {
      ctx.save();
      ctx.font = 'bold 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
      var tw = Math.min(W - 32, ctx.measureText(state.toastText).width + 28);
      var tx = (W - tw) * 0.5;
      var ty = H - 56;
      fillRoundRect(ctx, tx, ty, tw, 32, 16, 'rgba(20,13,10,0.9)', '#FFD972', 1.4);
      ctx.fillStyle = '#FFFDF5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.toastText, W * 0.5, ty + 16, tw - 16);
      ctx.restore();
    }
  }

  // ── WebGL 纹理合批管线 ───────────────────────────────────────────────────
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
    var verts = new Float32Array([
      -1, -1, 0, 0,
       1, -1, 1, 0,
      -1,  1, 0, 1,
       1,  1, 1, 1
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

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
    var now = SB.Logic.nowMs();
    var dt = lastFrameMs ? Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000)) : 0.016;
    lastFrameMs = now;

    SB.Logic.tickSimulation(dt, now);

    if (!ensureOffscreen(W, H, dpr)) return;
    if (!ensureWebGLBlit(gl)) return;

    var ctx = offCtx;
    var state = SB.Logic.getState();
    var meta = SB.Logic.getMeta();
    var timeSec = now * 0.001;

    resetHitboxes();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 微震动效果
    if (state.shakePower > 0.2) {
      var sx = (Math.random() - 0.5) * state.shakePower;
      var sy = (Math.random() - 0.5) * state.shakePower;
      ctx.translate(sx, sy);
    }

    // 1. 5阶店铺实景背景
    drawShopBackground(ctx, W, H, state, timeSec);

    // 2. 顶部四维状态栏 + 严格安全区功能栏
    drawTopHud(ctx, W, safeTop, state);

    // 3. 互动理发台主舞台
    drawHaircutStage(ctx, W, H, state, timeSec);

    // 4. 模态面板层（独立背景板）
    if (state.phase === 'event' && state.activeEvent) {
      drawEventOrMilestoneModal(ctx, W, H, state, false);
    } else if (state.phase === 'milestone' && state.activeMilestone) {
      drawEventOrMilestoneModal(ctx, W, H, state, true);
    } else if (state.phase === 'day_end') {
      drawDayEndModal(ctx, W, H, state);
    } else if (state.phase === 'upgrade') {
      drawUpgradeModal(ctx, W, H, state);
    } else if (state.phase === 'atlas') {
      drawAtlasModal(ctx, W, H, state, meta);
    } else if (state.phase === 'paused') {
      drawPauseModal(ctx, W, H, state);
    } else if (state.phase === 'ending') {
      drawEndingReportModal(ctx, W, H, state);
    }

    // 5. 本地预览激励测试遮罩（最顶层）
    if (state.adPreview) {
      drawAdPreviewOverlay(ctx, W, H, state);
    }

    // 6. 粒子 / 金字飘字 / Toast
    drawEffects(ctx, W, H, state, now);

    ctx.restore();

    // 上传离屏 2D 画布至 WebGL 纹理并绘制全屏四边形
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

  // 按 render-api.md 官方推荐方案挂接主画布 gl.clear 同帧触发
  (function installMainClearHook() {
    function tryHook() {
      if (!window.canvas) return false;
      var gl = null;
      try { gl = window.canvas.getContext('webgl'); } catch (e) {}
      if (!gl) return false;
      if (gl.__barberHooked) return true;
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
        console.error('[Render] 无法挂接主画布清屏');
        return true;
      }
      gl.__barberHooked = true;
      return true;
    }
    if (!tryHook()) {
      var retry = function () { if (!tryHook()) requestAnimationFrame(retry); };
      requestAnimationFrame(retry);
    }
  })();

  SB.Render = {
    getHitboxes: function () { return hitboxes; },
    getStrandRects: function () { return strandRects; }
  };
})();
