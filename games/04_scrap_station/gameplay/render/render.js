(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var FONT_SANS = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  var _offCanvas = null;
  var _offCtx = null;
  var _offW = 0;
  var _offH = 0;

  var _glProg = null;
  var _glBuf = null;
  var _glTex = null;
  var _glPosLoc = -1;

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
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
      ctx.lineWidth = lineW || 1.2;
      ctx.stroke();
    }
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    if (!text) return [];
    var str = String(text);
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
        if (maxLines && lines.length >= maxLines - 1) {
          var rest = str.slice(i);
          while (rest.length > 1 && ctx.measureText(rest + '…').width > maxW) {
            rest = rest.slice(0, -1);
          }
          lines.push(rest.length < str.slice(i).length ? rest + '…' : rest);
          return lines;
        }
      } else {
        cur = next;
      }
    }
    if (cur.length > 0) lines.push(cur);
    return lines;
  }

  function pulseScale(state, id) {
    var p = state.pulses && state.pulses[id];
    if (!p || p <= 0) return 1;
    return 1 - Math.sin(p * Math.PI) * 0.08;
  }

  function drawButton(ctx, rect, label, opts) {
    opts = opts || {};
    var sc = opts.scale || 1;
    var cx = rect.x + rect.w * 0.5;
    var cy = rect.y + rect.h * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.translate(-cx, -cy);

    var fill = opts.fill || '#E88A3E';
    if (opts.gradTop && opts.gradBot) {
      var g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
      g.addColorStop(0, opts.gradTop);
      g.addColorStop(1, opts.gradBot);
      fill = g;
    }

    if (!opts.noShadow) {
      fillRoundRect(ctx, rect.x, rect.y + 2, rect.w, rect.h, opts.radius || 9, 'rgba(0,0,0,0.34)');
    }
    fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, opts.radius || 9, fill, opts.stroke || 'rgba(255,255,255,0.22)', opts.strokeW || 1.2);
    fillRoundRect(ctx, rect.x + 2, rect.y + 1.5, rect.w - 4, Math.max(3, rect.h * 0.26), Math.max(3, (opts.radius || 9) - 2), 'rgba(255,255,255,0.13)');

    ctx.fillStyle = opts.textColor || '#FFFDF7';
    ctx.font = (opts.weight || '700') + ' ' + (opts.fontSize || 13) + 'px ' + FONT_SANS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (opts.subLabel) {
      ctx.fillText(label, cx, cy - 6, rect.w - 10);
      ctx.font = '600 ' + (opts.subFontSize || 9.8) + 'px ' + FONT_SANS;
      ctx.fillStyle = opts.subColor || 'rgba(255,255,255,0.88)';
      ctx.fillText(opts.subLabel, cx, cy + 9, rect.w - 10);
    } else {
      ctx.fillText(label, cx, cy + 0.5, rect.w - 8);
    }
    ctx.restore();
  }

  // 程序化人物情绪头像徽章（支持 res/art/portrait-*.png 外部热替换）
  function drawPortraitBadge(ctx, portraitKey, mood, cx, cy, radius) {
    var slotKey = 'portrait-' + (portraitKey || 'neighbor');
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (AIGCUtils.ScrapArtSlots && AIGCUtils.ScrapArtSlots.drawSlot(ctx, slotKey, cx - radius, cy - radius, radius * 2, radius * 2, 'cover')) {
      ctx.restore();
      ctx.strokeStyle = '#FFD15C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    var themes = {
      master: { bg: '#264462', shirt: '#3B6E9C', hat: '#2C4E70', skin: '#ECC09B', hair: '#C8D0D8', rim: '#69C4FF' },
      rival: { bg: '#4B232D', shirt: '#7A2838', hat: '#1E1A22', skin: '#E5B692', hair: '#1B1A20', rim: '#FF6B4A' },
      granny: { bg: '#2A4A43', shirt: '#387A6B', hat: '#DCE4EC', skin: '#F0CBB0', hair: '#E3EAF2', rim: '#34D3A9' },
      neighbor: { bg: '#4B3A26', shirt: '#B5693A', hat: '#D88F4A', skin: '#F2C7A2', hair: '#3B281E', rim: '#F7B35E' },
      official: { bg: '#243C54', shirt: '#2E547A', hat: '#E8A838', skin: '#ECC2A0', hair: '#232830', rim: '#FFD15C' },
      worker: { bg: '#2A3F52', shirt: '#388570', hat: '#E88A3E', skin: '#E9B993', hair: '#222428', rim: '#6CF2CD' },
      boss: { bg: '#4D3716', shirt: '#D97B2C', hat: '#FFD15C', skin: '#F2C69F', hair: '#201C18', rim: '#FFD15C' }
    };
    var th = themes[portraitKey] || themes.neighbor;

    ctx.fillStyle = th.bg;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // 肩膀衣领
    ctx.fillStyle = th.shirt;
    ctx.beginPath();
    ctx.ellipse(cx, cy + radius * 0.88, radius * 0.78, radius * 0.52, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // 刀疤强金链 / 老板领章装饰
    if (portraitKey === 'rival') {
      ctx.strokeStyle = '#FFD15C';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy + radius * 0.45, radius * 0.34, 0.25, Math.PI - 0.25);
      ctx.stroke();
    } else if (portraitKey === 'official') {
      ctx.fillStyle = '#FFD15C';
      ctx.fillRect(cx + radius * 0.18, cy + radius * 0.56, 7, 5);
    }

    // 头部脸型
    ctx.fillStyle = th.skin;
    ctx.beginPath();
    ctx.arc(cx, cy - radius * 0.04, radius * 0.46, 0, Math.PI * 2);
    ctx.fill();

    // 头发 / 帽子
    if (portraitKey === 'granny') {
      ctx.fillStyle = th.hair;
      ctx.beginPath();
      ctx.arc(cx, cy - radius * 0.42, radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy - radius * 0.14, radius * 0.47, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (portraitKey === 'master' || portraitKey === 'worker' || portraitKey === 'boss' || portraitKey === 'official') {
      ctx.fillStyle = th.hat;
      ctx.beginPath();
      ctx.arc(cx, cy - radius * 0.16, radius * 0.50, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - radius * 0.55, cy - radius * 0.24, radius * 1.1, radius * 0.14);
    } else {
      ctx.fillStyle = th.hair;
      ctx.beginPath();
      ctx.arc(cx, cy - radius * 0.14, radius * 0.48, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
    }

    // 眼睛与情绪眉眼
    ctx.fillStyle = '#1B1A20';
    var eyeY = cy - radius * 0.03;
    var eyeDX = radius * 0.16;
    if (portraitKey === 'rival') {
      // 墨镜 + 刀疤
      fillRoundRect(ctx, cx - eyeDX - 8, eyeY - 4, 15, 8, 2, '#151822', '#FFD15C', 1);
      fillRoundRect(ctx, cx + eyeDX - 7, eyeY - 4, 15, 8, 2, '#151822', '#FFD15C', 1);
      ctx.strokeStyle = '#C94A3E';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + eyeDX + 2, eyeY + 6);
      ctx.lineTo(cx + eyeDX + 7, eyeY + 13);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx - eyeDX, eyeY, 2.3, 0, Math.PI * 2);
      ctx.arc(cx + eyeDX, eyeY, 2.3, 0, Math.PI * 2);
      ctx.fill();
      if (portraitKey === 'master') {
        // 老花镜框
        ctx.strokeStyle = '#DCE8F5';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - eyeDX, eyeY, 6, 0, Math.PI * 2);
        ctx.arc(cx + eyeDX, eyeY, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 情绪嘴型
    ctx.strokeStyle = '#5C3022';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (mood === 'happy' || mood === 'proud') {
      ctx.arc(cx, cy + radius * 0.14, radius * 0.14, 0.15, Math.PI - 0.15);
    } else if (mood === 'scheming') {
      ctx.moveTo(cx - radius * 0.12, cy + radius * 0.21);
      ctx.quadraticCurveTo(cx + radius * 0.04, cy + radius * 0.22, cx + radius * 0.16, cy + radius * 0.14);
    } else {
      ctx.arc(cx, cy + radius * 0.26, radius * 0.12, Math.PI + 0.3, Math.PI * 2 - 0.3);
    }
    ctx.stroke();

    ctx.restore();

    // 外圈发光环
    ctx.strokeStyle = th.rim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawCommodityIcon(ctx, id, x, y, size) {
    var slotKey = id === 'ac_unit' ? 'item-appliance' : (id === 'motor_old' ? 'item-cabinet' : ('item-' + id));
    if (AIGCUtils.ScrapArtSlots && AIGCUtils.ScrapArtSlots.drawSlot(ctx, slotKey, x, y, size, size, 'contain')) {
      return;
    }
    var cx = x + size * 0.5;
    var cy = y + size * 0.5;
    var r = size * 0.42;
    ctx.save();
    fillRoundRect(ctx, x, y, size, size, 7, 'rgba(13, 21, 33, 0.76)', 'rgba(255, 214, 130, 0.24)', 1);

    if (id === 'copper') {
      ctx.strokeStyle = '#D97430';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FFB661';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FFF0BE';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, -2.3, -0.7);
      ctx.stroke();
    } else if (id === 'brass') {
      fillRoundRect(ctx, cx - r * 0.75, cy - r * 0.3, r * 1.5, r * 0.6, 3, '#D8A334', '#FFE58F', 1.3);
      fillRoundRect(ctx, cx - r * 0.22, cy - r * 0.75, r * 0.44, r * 0.55, 2, '#E8BA4A', '#FFF2B8', 1.1);
      ctx.strokeStyle = '#FF7A45';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.55, cy - r * 0.72);
      ctx.lineTo(cx + r * 0.55, cy - r * 0.72);
      ctx.stroke();
    } else if (id === 'cardboard') {
      fillRoundRect(ctx, cx - r * 0.82, cy - r * 0.7, r * 1.64, r * 1.4, 3, '#C99455', '#875B2B', 1.3);
      ctx.strokeStyle = '#875B2B';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.82, cy);
      ctx.lineTo(cx + r * 0.82, cy);
      ctx.moveTo(cx, cy - r * 0.7);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.fillStyle = '#F2D29A';
      ctx.fillRect(cx - r * 0.24, cy - r * 0.65, r * 0.48, r * 0.32);
    } else if (id === 'aluminum') {
      ctx.fillStyle = '#8EAAC4';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.74, cy + r * 0.54);
      ctx.lineTo(cx - r * 0.44, cy - r * 0.54);
      ctx.lineTo(cx + r * 0.54, cy - r * 0.54);
      ctx.lineTo(cx + r * 0.8, cy + r * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#DCEBFA';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#D2E4F5';
      ctx.fillRect(cx - r * 0.36, cy - r * 0.2, r * 0.72, r * 0.24);
    } else if (id === 'ac_unit') {
      fillRoundRect(ctx, cx - r * 0.84, cy - r * 0.64, r * 1.68, r * 1.28, 4, '#4B97B8', '#BEEBFF', 1.3);
      ctx.fillStyle = '#183345';
      ctx.beginPath();
      ctx.arc(cx - r * 0.22, cy, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFD15C';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx - r * 0.22, cy, r * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#E88A3E';
      ctx.fillRect(cx + r * 0.36, cy - r * 0.36, r * 0.28, r * 0.72);
    } else {
      fillRoundRect(ctx, cx - r * 0.78, cy - r * 0.72, r * 1.56, r * 1.44, 3, '#9C5229', '#F0B678', 1.3);
      ctx.strokeStyle = '#633015';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.72);
      ctx.lineTo(cx, cy + r * 0.72);
      ctx.stroke();
      ctx.fillStyle = '#FFD15C';
      ctx.beginPath();
      ctx.arc(cx - 3.5, cy, 2, 0, Math.PI * 2);
      ctx.arc(cx + 3.5, cy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5 阶店铺肉眼可见跃升实景 Canvas 绘制（含灯笼、热气/焊花、移动行车与排队顾客动态）
  function drawStationDiorama(ctx, state, L) {
    var r = L.dioramaRect;
    var tier = AIGCUtils.Game.getCurrentTier();
    var t = state.time;

    ctx.save();
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.clip();

    var sky = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    var skyColors = [
      ['#20324B', '#182436'],
      ['#263B58', '#1A273B'],
      ['#243A52', '#172336'],
      ['#1D3C56', '#152436'],
      ['#2F3F68', '#17233A']
    ];
    var sc = skyColors[Math.min(4, tier.level - 1)];
    sky.addColorStop(0, sc[0]);
    sky.addColorStop(1, sc[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    var usedExternal = AIGCUtils.ScrapArtSlots && AIGCUtils.ScrapArtSlots.drawSlot(ctx, tier.slotKey, r.x, r.y, r.w, r.h - 22, 'cover');

    if (!usedExternal) {
      var glow = ctx.createRadialGradient(r.x + r.w * 0.72, r.y + r.h * 0.42, 6, r.x + r.w * 0.72, r.y + r.h * 0.42, r.w * 0.48);
      glow.addColorStop(0, tier.level >= 5 ? 'rgba(255, 214, 102, 0.38)' : 'rgba(238, 140, 66, 0.25)');
      glow.addColorStop(1, 'rgba(238, 140, 66, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      var groundY = r.y + r.h - 28;
      ctx.fillStyle = '#141D2B';
      ctx.fillRect(r.x, groundY, r.w, 28);
      ctx.fillStyle = 'rgba(247, 179, 94, 0.45)';
      ctx.fillRect(r.x, groundY, r.w, 1.5);

      var sx = r.x + r.w * 0.66;
      if (tier.level === 1) {
        // 阶位1：巷口脚踏三轮收荒摊 + 晃动暖灯 + 街坊排队卖纸箱
        ctx.fillStyle = '#2B6D96';
        ctx.beginPath();
        ctx.moveTo(sx - 54, groundY - 44);
        ctx.lineTo(sx + 58, groundY - 53);
        ctx.lineTo(sx + 52, groundY - 36);
        ctx.lineTo(sx - 50, groundY - 30);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#8AD2F5';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.strokeStyle = '#9FB1C8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - 42, groundY - 32);
        ctx.lineTo(sx - 42, groundY);
        ctx.moveTo(sx + 44, groundY - 38);
        ctx.lineTo(sx + 44, groundY);
        ctx.stroke();

        // 暖灯与柔光
        var sway = Math.sin(t * 2.3) * 3;
        ctx.fillStyle = 'rgba(255, 209, 92, 0.25)';
        ctx.beginPath();
        ctx.arc(sx + sway, groundY - 30, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFD15C';
        ctx.beginPath();
        ctx.arc(sx + sway, groundY - 30, 4, 0, Math.PI * 2);
        ctx.fill();

        // 三轮车
        var bob = Math.sin(t * 3.5) * 1;
        fillRoundRect(ctx, sx - 30, groundY - 22 + bob, 42, 16, 3, '#3F7D9E', '#97D4F0', 1.2);
        fillRoundRect(ctx, sx - 26, groundY - 32 + bob, 18, 10, 2, '#C99658', '#875B2B', 1);
        ctx.strokeStyle = '#E88A3E';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sx + 12, groundY - 11 + bob);
        ctx.lineTo(sx + 28, groundY - 11 + bob);
        ctx.lineTo(sx + 34, groundY - 26 + bob);
        ctx.stroke();
        for (var w1 = 0; w1 < 2; w1++) {
          var wx = w1 === 0 ? sx - 12 : sx + 32;
          ctx.fillStyle = '#1E2735';
          ctx.beginPath();
          ctx.arc(wx, groundY - 7, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFD15C';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        // 排队街坊剪影
        var qBob = Math.abs(Math.sin(t * 3.2)) * 2;
        ctx.fillStyle = '#E8A878';
        ctx.beginPath();
        ctx.arc(sx - 60, groundY - 22 - qBob, 4.5, 0, Math.PI * 2);
        ctx.fill();
        fillRoundRect(ctx, sx - 65, groundY - 17 - qBob, 10, 16, 3, '#538E8A');
      } else if (tier.level === 2) {
        // 阶位2：街坊铁皮废品收购站
        fillRoundRect(ctx, sx - 60, groundY - 44, 120, 44, 3, '#6F3C30', '#C47D64', 1.4);
        ctx.fillStyle = '#3C6A8C';
        ctx.beginPath();
        ctx.moveTo(sx - 68, groundY - 42);
        ctx.lineTo(sx + 66, groundY - 55);
        ctx.lineTo(sx + 68, groundY - 44);
        ctx.lineTo(sx - 66, groundY - 34);
        ctx.closePath();
        ctx.fill();
        fillRoundRect(ctx, sx - 42, groundY - 64, 84, 16, 4, '#1B283A', '#FFD15C', 1.3);
        ctx.fillStyle = '#FFD15C';
        ctx.font = '700 9.5px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('旺财铁皮收购站', sx, groundY - 56);
        fillRoundRect(ctx, sx - 48, groundY - 16, 36, 16, 3, '#E88A3E', '#FFD15C', 1.1);
        fillRoundRect(ctx, sx + 4, groundY - 22, 40, 22, 3, '#8EAAC4', '#DCEBFA', 1.1);
      } else if (tier.level === 3) {
        // 阶位3：城区废金属拆解大院（龙门架 + 剥线机 + 飞溅焊花 + 热气）
        fillRoundRect(ctx, sx - 68, groundY - 50, 136, 50, 4, '#2A3F57', '#6BB5E8', 1.4);
        fillRoundRect(ctx, sx - 58, groundY - 26, 42, 26, 3, '#D97B2C', '#FFE196', 1.2);
        fillRoundRect(ctx, sx + 8, groundY - 32, 48, 32, 3, '#347A68', '#8CF5D8', 1.2);
        fillRoundRect(ctx, sx - 46, groundY - 65, 92, 16, 4, '#142336', '#F7B35E', 1.3);
        ctx.fillStyle = '#FFD15C';
        ctx.font = '700 9.5px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('城区金属拆解大院', sx, groundY - 57);
        // 拆解焊花粒子与蒸汽
        for (var sp = 0; sp < 4; sp++) {
          var phase = (t * 2.6 + sp * 0.7) % 1;
          ctx.fillStyle = 'rgba(255, 220, 110,' + (1 - phase) + ')';
          ctx.beginPath();
          ctx.arc(sx - 35 + Math.cos(sp * 2.1) * phase * 18, groundY - 24 - phase * 20, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tier.level === 4) {
        // 阶位4：兴旺再生资源分拣中心（钢结构厂房 + 移动龙门行车）
        fillRoundRect(ctx, sx - 70, groundY - 54, 140, 54, 4, '#243C54', '#5CA5D6', 1.5);
        ctx.fillStyle = '#355B7D';
        ctx.beginPath();
        ctx.moveTo(sx - 76, groundY - 52);
        ctx.lineTo(sx, groundY - 68);
        ctx.lineTo(sx + 76, groundY - 52);
        ctx.closePath();
        ctx.fill();
        var craneX = sx - 32 + Math.sin(t * 1.5) * 30;
        ctx.fillStyle = '#F7B35E';
        ctx.fillRect(sx - 62, groundY - 42, 124, 5);
        ctx.fillStyle = '#FFD15C';
        ctx.fillRect(craneX - 6, groundY - 42, 12, 9);
        ctx.strokeStyle = '#FFD15C';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(craneX, groundY - 33);
        ctx.lineTo(craneX, groundY - 19);
        ctx.stroke();
        fillRoundRect(ctx, craneX - 10, groundY - 21, 20, 11, 2, '#E88A3E', '#FFF0B8', 1);
        fillRoundRect(ctx, sx - 46, groundY - 66, 92, 14, 4, '#132438', '#34C7A2', 1.3);
        ctx.fillStyle = '#6CF2CD';
        ctx.font = '700 9.5px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('兴旺再生分拣中心', sx, groundY - 59);
      } else {
        // 阶位5：宏图循环产业大厦（三座鎏金玻璃幕墙大楼 + 楼顶信标 + 璀璨金粒）
        var towers = [
          { dx: -66, w: 32, h: 52 },
          { dx: -26, w: 54, h: 74 },
          { dx: 34, w: 36, h: 56 }
        ];
        for (var b = 0; b < towers.length; b++) {
          var tw = towers[b];
          fillRoundRect(ctx, sx + tw.dx, groundY - tw.h, tw.w, tw.h, 3, '#1F3654', '#FFD15C', 1.5);
          for (var wy = groundY - tw.h + 7; wy < groundY - 9; wy += 9) {
            for (var wx2 = sx + tw.dx + 5; wx2 < sx + tw.dx + tw.w - 7; wx2 += 9) {
              ctx.fillStyle = ((wx2 + wy) % 3 === 0) ? 'rgba(255, 220, 118, 0.88)' : 'rgba(104, 218, 255, 0.58)';
              ctx.fillRect(wx2, wy, 4.5, 4.5);
            }
          }
        }
        var beacon = 0.5 + 0.5 * Math.sin(t * 4);
        ctx.fillStyle = 'rgba(255, 214, 92,' + (0.45 + beacon * 0.55) + ')';
        ctx.beginPath();
        ctx.arc(sx + 1, groundY - 78, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 钢厂大货车过场动画
      if (state.truckAnim > 0) {
        var prog = 1 - state.truckAnim / 1.6;
        var tx = r.x - 80 + prog * (r.w + 180);
        fillRoundRect(ctx, tx, groundY - 26, 64, 20, 4, '#E88A3E', '#FFF1C2', 1.4);
        fillRoundRect(ctx, tx + 64, groundY - 20, 22, 14, 4, '#34C7A2', '#DFFEF4', 1.2);
        ctx.fillStyle = '#141B26';
        ctx.beginPath();
        ctx.arc(tx + 15, groundY - 5, 5.5, 0, Math.PI * 2);
        ctx.arc(tx + 52, groundY - 5, 5.5, 0, Math.PI * 2);
        ctx.arc(tx + 76, groundY - 5, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 左侧站点阶位与升级进度条
    var infoX = r.x + 10;
    var infoY = r.y + 8;
    fillRoundRect(ctx, infoX, infoY, 44, 17, 8, '#E88A3E');
    ctx.fillStyle = '#FFFDF5';
    ctx.font = '700 9.5px ' + FONT_SANS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('阶位 ' + tier.level + '/5', infoX + 22, infoY + 9);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFD15C';
    ctx.font = '700 13.5px ' + FONT_SANS;
    ctx.fillText(tier.shortName, infoX + 49, infoY + 9);

    var tiers = AIGCUtils.ScrapConfig.TIERS;
    var nextTier = tiers[state.tierIndex + 1];
    ctx.fillStyle = '#E5EEF8';
    ctx.font = '600 10.5px ' + FONT_SANS;
    ctx.fillText('总营业额 ' + state.totalTurnover + ' 银元', infoX, infoY + 29);

    var barW = Math.min(152, r.w * 0.43);
    var barY = infoY + 40;
    fillRoundRect(ctx, infoX, barY, barW, 7, 3.5, 'rgba(10,16,26,0.75)', 'rgba(255,255,255,0.16)', 1);
    var pct = 1;
    var goalText = '已达最高5阶大厦!';
    if (nextTier) {
      var prevThr = tier.threshold;
      pct = Math.max(0.03, Math.min(1, (state.totalTurnover - prevThr) / Math.max(1, nextTier.threshold - prevThr)));
      goalText = '距「' + nextTier.shortName + '」差 ' + Math.max(0, nextTier.threshold - state.totalTurnover);
    }
    fillRoundRect(ctx, infoX + 1, barY + 1, (barW - 2) * pct, 5, 2.5, '#34C7A2');
    ctx.fillStyle = '#A9C0D8';
    ctx.font = '600 9.5px ' + FONT_SANS;
    ctx.fillText(goalText, infoX, barY + 15);

    // 下一场每5天生死考倒计时提示
    var nextBossDay = Math.ceil(state.day / 5) * 5;
    if (nextBossDay <= state.totalDays) {
      var bossTag = state.day === nextBossDay ? '今日大考' : ('第' + nextBossDay + '天大考');
      fillRoundRect(ctx, r.x + r.w - 72, r.y + 7, 64, 18, 9, 'rgba(20, 30, 46, 0.82)', '#F7B35E', 1);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFD15C';
      ctx.font = '700 9.5px ' + FONT_SANS;
      ctx.fillText(bossTag, r.x + r.w - 40, r.y + 16.5);
    }

    if (state.combo >= 2 && state.comboTimer > 0) {
      fillRoundRect(ctx, r.x + r.w - 82, r.y + 29, 74, 20, 10, '#FF6B4A', '#FFE3A8', 1.2);
      ctx.fillStyle = '#FFFDF5';
      ctx.font = '700 10.5px ' + FONT_SANS;
      ctx.textAlign = 'center';
      ctx.fillText('连赚 x' + state.combo + '!', r.x + r.w - 45, r.y + 39.5);
    }

    // 底部每日大盘快讯条
    var tickerY = r.y + r.h - 22;
    ctx.fillStyle = 'rgba(12, 19, 30, 0.90)';
    ctx.fillRect(r.x, tickerY, r.w, 22);
    fillRoundRect(ctx, r.x + 6, tickerY + 3, 34, 16, 4, state.forecastRevealed ? '#FFD15C' : '#34C7A2');
    ctx.fillStyle = '#121A26';
    ctx.font = '700 9.5px ' + FONT_SANS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.forecastRevealed ? '内幕' : '行情', r.x + 23, tickerY + 11.5);

    ctx.textAlign = 'left';
    ctx.fillStyle = state.forecastRevealed ? '#FFD15C' : '#E9F2FA';
    ctx.font = '600 10.5px ' + FONT_SANS;
    var newsLine = state.forecastRevealed
      ? ('明日必涨: ' + state.tomorrowSecretName + ' 预计 +' + state.tomorrowSecretPct + '%，抓紧扫货！')
      : state.newsText;
    ctx.fillText(newsLine, r.x + 45, tickerY + 11.5, r.w - 52);

    ctx.restore();
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.strokeStyle = 'rgba(247, 179, 94, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  function drawHud(ctx, state, L) {
    var tier = AIGCUtils.Game.getCurrentTier();
    var stock = AIGCUtils.Game.getTotalStock();

    // 天数胶囊
    fillRoundRect(ctx, L.dayRect.x, L.dayRect.y, L.dayRect.w, L.dayRect.h, 9, '#223146', '#466287', 1.2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#9FB5CE';
    ctx.font = '600 9px ' + FONT_SANS;
    ctx.fillText('经营周期', L.dayRect.x + L.dayRect.w * 0.5, L.dayRect.y + 11);
    ctx.fillStyle = '#FFD15C';
    ctx.font = '700 13px ' + FONT_SANS;
    ctx.fillText('第' + state.day + '/' + state.totalDays + '天', L.dayRect.x + L.dayRect.w * 0.5, L.dayRect.y + 27);

    // 流动资金(银元) & 仓位胶囊
    fillRoundRect(ctx, L.cashRect.x, L.cashRect.y, L.cashRect.w, L.cashRect.h, 9, '#223146', 'rgba(255, 209, 92, 0.55)', 1.2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFD15C';
    ctx.font = '700 13px ' + FONT_SANS;
    ctx.fillText('银元 ' + state.funds, L.cashRect.x + 8, L.cashRect.y + 13.5, L.cashRect.w - 14);
    ctx.fillStyle = stock >= tier.capacity ? '#FF6B4A' : '#8ADAC4';
    ctx.font = '600 10px ' + FONT_SANS;
    ctx.fillText('仓库 ' + stock + '/' + tier.capacity + '件', L.cashRect.x + 8, L.cashRect.y + 29, L.cashRect.w - 14);

    // 图鉴按钮
    drawButton(ctx, L.archiveRect, '图鉴', {
      gradTop: '#335375',
      gradBot: '#213852',
      stroke: '#69C4FF',
      textColor: '#DDF2FF',
      fontSize: 11,
      radius: 9,
      scale: pulseScale(state, 'archive')
    });

    // 静音按钮
    var muted = AIGCUtils.ScrapAudio.isMuted();
    drawButton(ctx, L.muteRect, muted ? '静音' : '音效', {
      gradTop: muted ? '#394659' : '#2C4966',
      gradBot: muted ? '#273140' : '#1E3349',
      stroke: muted ? '#5C6D85' : '#64A8D6',
      fontSize: 11,
      radius: 9,
      scale: pulseScale(state, 'mute')
    });

    // 暂停按钮
    drawButton(ctx, L.pauseRect, '暂停', {
      gradTop: '#3B4F6B',
      gradBot: '#24344A',
      stroke: '#FFD15C',
      textColor: '#FFD15C',
      fontSize: 11,
      radius: 9,
      scale: pulseScale(state, 'pause')
    });

    // 第二行：四维状态条（鲜度干燥度 × 口碑声誉 × 老板精力 + 快捷整仓回神）
    function drawStatPill(rect, label, valText, col, warn) {
      fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 7, warn ? 'rgba(130, 32, 32, 0.55)' : '#1C283B', warn ? '#FF6B4A' : '#334A69', 1.1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 10.5px ' + FONT_SANS;
      ctx.fillStyle = col;
      ctx.fillText(label + ' ' + valText, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 0.5, rect.w - 6);
    }

    var freshCol = state.freshness >= 70 ? '#6CF2CD' : (state.freshness >= 50 ? '#FFD15C' : '#FF6B4A');
    var repCol = state.reputation >= 75 ? '#FFD15C' : (state.reputation >= 35 ? '#79C9FF' : '#FF6B4A');
    var engCol = state.energy >= 45 ? '#6CF2CD' : (state.energy >= 20 ? '#FFD15C' : '#FF6B4A');

    drawStatPill(L.freshPillRect, '干燥', state.freshness + '%', freshCol, state.freshness < 55);
    drawStatPill(L.repPillRect, '口碑', state.reputation, repCol, state.reputation < 35);
    drawStatPill(L.energyPillRect, '精力', state.energy, engCol, state.energy <= 22);

    drawButton(ctx, L.restBtnRect, state.restedToday ? '整仓60' : '免费回神', {
      gradTop: state.restedToday ? '#324B66' : '#2BAE8C',
      gradBot: state.restedToday ? '#22354A' : '#1E7D64',
      stroke: state.restedToday ? '#6A94BD' : '#9EFFE3',
      fontSize: 10.5,
      radius: 7,
      scale: pulseScale(state, 'rest')
    });
  }

  function drawTabs(ctx, state, L) {
    var mActive = state.activeTab === 'market';
    drawButton(ctx, L.tabMarketRect, '金属大盘行情', {
      gradTop: mActive ? '#E88A3E' : '#233247',
      gradBot: mActive ? '#C46422' : '#1A2536',
      stroke: mActive ? '#FFE099' : '#3C5373',
      textColor: mActive ? '#FFFDF5' : '#A9B8CC',
      fontSize: 12.5,
      radius: 9,
      scale: pulseScale(state, 'tab-market')
    });

    var sActive = state.activeTab === 'salvage';
    var salvageLabel = state.pileOpenedToday ? '盲收拆解防骗 (已拆)' : '盲收拆解防骗 (可拆!)';
    drawButton(ctx, L.tabSalvageRect, salvageLabel, {
      gradTop: sActive ? '#2BAE8C' : '#233247',
      gradBot: sActive ? '#1C7F66' : '#1A2536',
      stroke: sActive ? '#A6FFE7' : (!state.pileOpenedToday ? '#FFD15C' : '#3C5373'),
      textColor: sActive ? '#FFFDF5' : (!state.pileOpenedToday ? '#FFD15C' : '#A9B8CC'),
      fontSize: 12,
      radius: 9,
      scale: pulseScale(state, 'tab-salvage')
    });

    if (!state.pileOpenedToday && !sActive) {
      var dotR = 4.2 + Math.sin(state.time * 6) * 1.1;
      ctx.fillStyle = '#FF6B4A';
      ctx.beginPath();
      ctx.arc(L.tabSalvageRect.x + L.tabSalvageRect.w - 9, L.tabSalvageRect.y + 8, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMarketPanel(ctx, state, L) {
    var list = AIGCUtils.ScrapConfig.COMMODITIES;

    for (var i = 0; i < L.marketRows.length; i++) {
      var row = L.marketRows[i];
      var item = list[i];
      if (!item) continue;
      var price = state.prices[item.id] || item.basePrice;
      var sellUnit = Math.round(price * AIGCUtils.Game.getEffectiveSellMultiplier(item.id));
      var pct = state.priceChanges[item.id] || 0;
      var qty = state.inventory[item.id] || 0;
      var avg = state.avgCost[item.id] || 0;
      var isTomorrowHot = state.forecastRevealed && state.tomorrowSecretId === item.id;
      var isFirstGuide = state.day === 1 && !state.firstActionDone && (item.id === 'copper' || item.id === 'cardboard');

      var rr = row.rect;
      var bg = isTomorrowHot ? '#2B3B4F' : '#1F2C40';
      var border = isTomorrowHot ? '#FFD15C' : (isFirstGuide ? '#F7B35E' : '#324865');
      fillRoundRect(ctx, rr.x, rr.y, rr.w, rr.h, 9, bg, border, isTomorrowHot || isFirstGuide ? 1.6 : 1);

      var iconSize = Math.min(34, rr.h - 8);
      var ix = rr.x + 6;
      var iy = rr.y + (rr.h - iconSize) * 0.5;
      drawCommodityIcon(ctx, item.id, ix, iy, iconSize);

      var tx = ix + iconSize + 6;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F7F3EA';
      ctx.font = '700 12.5px ' + FONT_SANS;
      ctx.fillText(item.name, tx, rr.y + rr.h * 0.33, row.buyOne.x - tx - 26);

      if (isTomorrowHot) {
        fillRoundRect(ctx, tx + 56, rr.y + rr.h * 0.14, 46, 14, 4, '#FFD15C');
        ctx.fillStyle = '#1B1408';
        ctx.font = '700 9px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.fillText('明日暴涨', tx + 79, rr.y + rr.h * 0.14 + 7.5);
        ctx.textAlign = 'left';
      } else if (isFirstGuide && item.id === 'cardboard') {
        fillRoundRect(ctx, tx + 54, rr.y + rr.h * 0.14, 46, 14, 4, '#34C7A2');
        ctx.fillStyle = '#0F221C';
        ctx.font = '700 9px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.fillText('立刻卖出', tx + 77, rr.y + rr.h * 0.14 + 7.5);
        ctx.textAlign = 'left';
      } else if (isFirstGuide && item.id === 'copper') {
        fillRoundRect(ctx, tx + 42, rr.y + rr.h * 0.14, 48, 14, 4, '#FF6B4A');
        ctx.fillStyle = '#FFFDF5';
        ctx.font = '700 9px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.fillText('抄底推荐', tx + 66, rr.y + rr.h * 0.14 + 7.5);
        ctx.textAlign = 'left';
      }

      var pctText = (pct >= 0 ? '▲+' : '▼') + pct + '%';
      ctx.fillStyle = '#FFD15C';
      ctx.font = '700 12px ' + FONT_SANS;
      ctx.fillText(price + '银元', tx, rr.y + rr.h * 0.72);

      ctx.fillStyle = pct >= 0 ? '#FF6B4A' : '#38D39F';
      ctx.font = '700 10px ' + FONT_SANS;
      ctx.fillText(pctText, tx + 50, rr.y + rr.h * 0.72);

      if (qty > 0) {
        var diff = sellUnit - avg;
        ctx.fillStyle = diff >= 0 ? '#6CF2CD' : '#9FB5CE';
        ctx.font = '700 10px ' + FONT_SANS;
        ctx.textAlign = 'right';
        ctx.fillText('存' + qty, row.buyOne.x - 5, rr.y + rr.h * 0.34);
        ctx.textAlign = 'left';
      }

      var canBuy = state.funds >= price && AIGCUtils.Game.getTotalStock() < AIGCUtils.Game.getCurrentTier().capacity;
      drawButton(ctx, row.buyOne, '收1', {
        gradTop: canBuy ? (isFirstGuide && item.id === 'copper' ? '#FF9442' : '#3B7DB5') : '#293445',
        gradBot: canBuy ? (isFirstGuide && item.id === 'copper' ? '#D9651E' : '#285A87') : '#202938',
        stroke: canBuy ? '#7BC2FF' : '#38465C',
        textColor: canBuy ? '#FFFFFF' : '#6A7B92',
        fontSize: 11,
        radius: 6,
        noShadow: !canBuy,
        scale: pulseScale(state, 'buy-' + item.id + '-one')
      });

      drawButton(ctx, row.buyMax, '满收', {
        gradTop: canBuy ? '#2B9A7F' : '#293445',
        gradBot: canBuy ? '#1E705C' : '#202938',
        stroke: canBuy ? '#7CF2D2' : '#38465C',
        textColor: canBuy ? '#FFFFFF' : '#6A7B92',
        fontSize: 11,
        radius: 6,
        noShadow: !canBuy,
        scale: pulseScale(state, 'buy-' + item.id + '-max')
      });

      var canSell = qty > 0;
      drawButton(ctx, row.sellAll, canSell ? ('卖' + qty) : '卖', {
        gradTop: canSell ? '#E88A3E' : '#293445',
        gradBot: canSell ? '#BE601C' : '#202938',
        stroke: canSell ? '#FFE196' : '#38465C',
        textColor: canSell ? '#FFFDF5' : '#6A7B92',
        fontSize: 11,
        radius: 6,
        noShadow: !canSell,
        scale: pulseScale(state, 'sell-' + item.id)
      });
    }
  }

  function drawPileArt(ctx, pile, cx, cy, size, revealed, isFraud) {
    ctx.save();
    ctx.fillStyle = pile.color;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.46, cy + size * 0.28);
    ctx.lineTo(cx - size * 0.30, cy - size * 0.26);
    ctx.lineTo(cx + size * 0.08, cy - size * 0.36);
    ctx.lineTo(cx + size * 0.46, cy + size * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = revealed
      ? (isFraud ? '#FF6B4A' : (pile.outcomeType === 'treasure' ? '#FFD15C' : 'rgba(255,255,255,0.3)'))
      : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = revealed && (pile.outcomeType === 'treasure' || isFraud) ? 2.2 : 1.2;
    ctx.stroke();

    fillRoundRect(ctx, cx - size * 0.23, cy - size * 0.14, size * 0.42, size * 0.32, 4, '#8A4824', '#F0B678', 1.1);
    ctx.fillStyle = isFraud && revealed ? '#FF6B4A' : '#FFD15C';
    ctx.fillRect(cx - 4, cy - 4, 8, 8);

    if (revealed && pile.outcomeType === 'treasure') {
      ctx.fillStyle = 'rgba(255, 218, 102, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy - 3, size * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else if (revealed && isFraud) {
      ctx.fillStyle = 'rgba(255, 86, 70, 0.24)';
      ctx.beginPath();
      ctx.arc(cx, cy - 3, size * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSalvagePanel(ctx, state, L) {
    for (var i = 0; i < L.pileCards.length; i++) {
      var card = L.pileCards[i];
      var pile = state.piles[i];
      if (!pile) continue;
      var rr = card.rect;
      var shakeX = (state.crateShakeIndex === i && state.crateShakeTimer > 0)
        ? Math.sin(state.crateShakeTimer * 55) * 5
        : 0;

      ctx.save();
      ctx.translate(shakeX, 0);

      var revealed = state.xrayActiveToday || (pile.inspected && pile.inspectResult === pile.xrayHint);
      var isRare = revealed && pile.outcomeType === 'treasure';
      var isFraud = revealed && pile.outcomeType === 'fraud';

      var cardBg = pile.opened ? '#17202D' : (isFraud ? '#341D24' : (isRare ? '#2C3748' : '#202E42'));
      var cardStroke = isFraud ? '#FF6B4A' : (isRare ? '#FFD15C' : (pile.opened ? '#2D3C52' : '#405B7E'));
      fillRoundRect(ctx, rr.x, rr.y, rr.w, rr.h, 10, cardBg, cardStroke, (isRare || isFraud) ? 2.1 : 1.1);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isFraud ? '#FF9080' : (isRare ? '#FFD15C' : '#F7F3EA');
      ctx.font = '700 11.5px ' + FONT_SANS;
      ctx.fillText(pile.name, rr.x + rr.w * 0.5, rr.y + 15, rr.w - 8);

      var artSize = Math.min(rr.w * 0.58, rr.h * 0.34);
      drawPileArt(ctx, pile, rr.x + rr.w * 0.5, rr.y + rr.h * 0.36, artSize, revealed, isFraud);

      // 透视/验货结论或常规提示
      var tagY = card.inspectBtn.y - 13;
      if (revealed || pile.inspected) {
        var hintStr = state.xrayActiveToday ? pile.xrayHint : (pile.inspectResult || pile.xrayHint);
        fillRoundRect(
          ctx, rr.x + 4, tagY - 9, rr.w - 8, 18, 4,
          isFraud ? 'rgba(255,107,74,0.22)' : (isRare ? 'rgba(255,209,92,0.22)' : 'rgba(52,199,162,0.16)'),
          isFraud ? '#FF6B4A' : (isRare ? '#FFD15C' : '#34C7A2'),
          1
        );
        ctx.fillStyle = isFraud ? '#FFA090' : (isRare ? '#FFD15C' : '#8FF2D4');
        ctx.font = '700 9.5px ' + FONT_SANS;
        ctx.fillText(hintStr, rr.x + rr.w * 0.5, tagY, rr.w - 12);
      } else {
        ctx.fillStyle = '#9CB3CC';
        ctx.font = '600 9.5px ' + FONT_SANS;
        ctx.fillText(pile.tag, rr.x + rr.w * 0.5, tagY, rr.w - 8);
      }

      // 免费验货按钮（防骗博弈核心操作）
      var insDisabled = state.pileOpenedToday || pile.inspected || state.xrayActiveToday;
      drawButton(ctx, card.inspectBtn, (pile.inspected || state.xrayActiveToday) ? '已验底细' : '验货(-10精力)', {
        gradTop: insDisabled ? '#232E3E' : '#355B82',
        gradBot: insDisabled ? '#1B2432' : '#244160',
        stroke: insDisabled ? '#334257' : '#7BC2FF',
        textColor: insDisabled ? '#6C7D93' : '#E8F4FF',
        fontSize: 9.8,
        radius: 6,
        noShadow: true
      });

      // 拆堆 / 揭穿骗局按钮
      var disabled = state.pileOpenedToday || (!isFraud && state.funds < pile.cost);
      var btnTxt = pile.opened
        ? '已拆解'
        : (state.pileOpenedToday ? '明日再拆' : (isFraud ? '揭穿领赔!' : (pile.cost + '银元拆')));
      drawButton(ctx, card.actionBtn, btnTxt, {
        gradTop: disabled ? '#2C3748' : (isFraud ? '#34C7A2' : (isRare ? '#F2A33C' : '#2BAE8C')),
        gradBot: disabled ? '#212A38' : (isFraud ? '#1D876C' : (isRare ? '#C76F1B' : '#1E7E65')),
        stroke: disabled ? '#3C4A60' : '#FFE4A3',
        textColor: disabled ? '#72839A' : '#FFFDF5',
        fontSize: 11,
        radius: 6,
        noShadow: disabled
      });

      ctx.restore();
    }

    // 激励点位 #1：火眼金睛透视横条
    var xr = L.xrayBannerRect;
    var xrUsed = state.xrayActiveToday || state.pileOpenedToday;
    var xrText = state.xrayActiveToday
      ? '火眼金睛已开：金框锁定尖货，红框直接揭穿骗局！'
      : '▶ 免费火眼金睛透视 · 锁定尖货并识破假货骗局';
    drawButton(ctx, xr, xrText, {
      gradTop: xrUsed ? '#27384D' : '#D97B2C',
      gradBot: xrUsed ? '#1E2B3D' : '#A95216',
      stroke: xrUsed ? '#34C7A2' : '#FFE199',
      textColor: xrUsed ? '#8FF2D4' : '#FFFDF5',
      fontSize: 12,
      radius: 9,
      scale: pulseScale(state, 'xray')
    });

    // 底部图鉴&防骗眼力捷径条（可点击打开完整图鉴）
    var mr = L.museumRect;
    fillRoundRect(ctx, mr.x, mr.y, mr.w, mr.h, 9, '#1B2738', '#3B5478', 1.1);
    var prof = AIGCUtils.Game.getProfile();
    var treasures = AIGCUtils.ScrapConfig.TREASURES;
    var tricks = AIGCUtils.ScrapIndustryData.FRAUD_TRICKS;
    var foundT = 0;
    for (var j = 0; j < treasures.length; j++) if (prof.discoveredTreasures[treasures[j].id]) foundT++;
    var foundK = 0;
    for (var k = 0; k < tricks.length; k++) if (prof.unlockedTricks[tricks[k].id]) foundK++;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFD15C';
    ctx.font = '700 11.5px ' + FONT_SANS;
    ctx.fillText('鉴宝墙 ' + foundT + '/' + treasures.length + ' · 防骗秘笈 ' + foundK + '/' + tricks.length + ' · 眼力 ' + AIGCUtils.Game.getEffectiveFraudSense() + '%', mr.x + 10, mr.y + mr.h * 0.36, mr.w - 76);

    ctx.fillStyle = '#8FA9C7';
    ctx.font = '600 10px ' + FONT_SANS;
    ctx.fillText('点此查看全套老物件图鉴、防骗绝活与 6 大结局成就墙', mr.x + 10, mr.y + mr.h * 0.72, mr.w - 76);

    fillRoundRect(ctx, mr.x + mr.w - 60, mr.y + (mr.h - 24) * 0.5, 52, 24, 6, '#2D4A6B', '#69C4FF', 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#E6F5FF';
    ctx.font = '700 10.5px ' + FONT_SANS;
    ctx.fillText('看图鉴 ▸', mr.x + mr.w - 34, mr.y + mr.h * 0.5 + 0.5);
  }

  function drawBottomDock(ctx, state, L) {
    var stock = AIGCUtils.Game.getTotalStock();
    var cap = AIGCUtils.Game.getCurrentTier().capacity;
    var showTruck = stock > 0 && (stock >= Math.ceil(cap * 0.30) || state.forecastRevealed || state.day >= state.totalDays);

    var boostLabel = showTruck
      ? '▶ 钢厂货车1.35倍包场清仓'
      : (state.forecastRevealed ? ('明日暴涨: ' + state.tomorrowSecretName) : '▶ 免费偷看明日铜价内幕');
    var boostSub = showTruck
      ? ('现仓 ' + stock + ' 件直卖 ' + Math.round(AIGCUtils.Game.getInventoryValue() * 1.35) + ' 银元')
      : (state.forecastRevealed ? ('预计涨幅 +' + state.tomorrowSecretPct + '%，抓紧抄底') : '提前锁定明天必涨核心品类');

    drawButton(ctx, L.dockBoostRect, boostLabel, {
      gradTop: showTruck ? '#2BAE8C' : '#2D5880',
      gradBot: showTruck ? '#1D7D64' : '#1E3C59',
      stroke: showTruck ? '#A6FFE7' : '#7BC2FF',
      fontSize: 11.5,
      subLabel: boostSub,
      subFontSize: 9.5,
      radius: 10,
      scale: pulseScale(state, showTruck ? 'truck' : 'forecast')
    });

    var isLastDay = state.day >= state.totalDays;
    drawButton(ctx, L.dockNextRect, isLastDay ? '终局结算战报' : ('进入第' + (state.day + 1) + '天 ▸'), {
      gradTop: '#F7B35E',
      gradBot: '#D67422',
      stroke: '#FFF0B8',
      textColor: '#1E1408',
      fontSize: 13,
      subLabel: isLastDay ? '清算尾仓揭晓结局' : '刷新行情、货堆与奇遇',
      subColor: '#4A2B0C',
      subFontSize: 9.4,
      radius: 10,
      scale: pulseScale(state, 'next-day')
    });
  }

  function drawEffects(ctx, state, L) {
    if (state.tierBanner) {
      var tb = state.tierBanner;
      var alpha = Math.min(1, tb.ttl * 1.6);
      var by = L.dioramaRect.y + 12;
      ctx.save();
      ctx.globalAlpha = alpha;
      fillRoundRect(ctx, L.padX + 8, by, L.innerW - 16, 68, 13, 'rgba(28, 22, 12, 0.95)', '#FFD15C', 2.2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFD15C';
      ctx.font = '700 15px ' + FONT_SANS;
      ctx.fillText('恭喜升至阶位' + tb.level + '！' + tb.name, L.w * 0.5, by + 23, L.innerW - 32);
      ctx.fillStyle = '#E8F4FF';
      ctx.font = '600 11.5px ' + FONT_SANS;
      ctx.fillText(tb.desc + ' · 仓容 ' + tb.capacity + ' 件', L.w * 0.5, by + 47, L.innerW - 32);
      ctx.restore();
    }

    for (var c = 0; c < state.coins.length; c++) {
      var co = state.coins[c];
      if (co.t < 0 || co.t > 1) continue;
      var u = 1 - co.t;
      var x = u * u * co.sx + 2 * u * co.t * co.cx + co.t * co.t * co.tx;
      var y = u * u * co.sy + 2 * u * co.t * co.cy + co.t * co.t * co.ty;
      ctx.fillStyle = '#FFD15C';
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF6C8';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    for (var p = 0; p < state.particles.length; p++) {
      var pt = state.particles[p];
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.35, pt.size, pt.size * 0.7);
      ctx.restore();
    }

    for (var f = 0; f < state.floats.length; f++) {
      var fl = state.floats[f];
      ctx.save();
      ctx.globalAlpha = Math.min(1, fl.life / (fl.maxLife * 0.55));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 ' + Math.round(15 * fl.scale) + 'px ' + FONT_SANS;
      ctx.strokeStyle = 'rgba(12, 16, 24, 0.88)';
      ctx.lineWidth = 4;
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    if (state.toast) {
      var ts = state.toast;
      ctx.save();
      ctx.globalAlpha = Math.min(1, ts.ttl * 2);
      var tw = Math.min(L.innerW - 8, 344);
      var tx = (L.w - tw) * 0.5;
      var ty = L.dockBoostRect.y - 36;
      fillRoundRect(ctx, tx, ty, tw, 30, 15, 'rgba(12, 19, 30, 0.94)', ts.color, 1.3);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFDF5';
      ctx.font = '600 11px ' + FONT_SANS;
      ctx.fillText(ts.text, L.w * 0.5, ty + 15.5, tw - 18);
      ctx.restore();
    }
  }

  function drawModalBackdrop(ctx, L) {
    ctx.fillStyle = 'rgba(7, 12, 21, 0.82)';
    ctx.fillRect(0, 0, L.w, L.h);
  }

  function drawStoryModal(ctx, m, L) {
    var mw = L.modalW;
    var mx = L.modalX;
    var isBoss = m.kind === 'boss';
    var isArc = m.kind === 'arc';
    var accent = isBoss ? '#FF784E' : (isArc ? '#FFD15C' : '#34C7A2');

    // 先测算正文折行高度，确保绝不溢出或挤成一团
    ctx.font = '600 12.5px ' + FONT_SANS;
    var textMaxW = mw - 36;
    var bodyLines = wrapLines(ctx, m.resolvedOutcome || m.body, textMaxW, 6);
    var bodyH = Math.max(54, bodyLines.length * 19 + 18);

    var choices = m.choices || [];
    var choiceH = 56;
    var choiceGap = 9;
    var choicesAreaH = m.resolvedOutcome ? 54 : (choices.length * choiceH + Math.max(0, choices.length - 1) * choiceGap);
    var totalH = Math.min(L.bottomLimit - L.topY - 12, 108 + bodyH + 16 + choicesAreaH + 18);
    var my = Math.max(L.topY + 4, (L.topY + L.bottomLimit - totalH) * 0.5);

    fillRoundRect(ctx, mx, my, mw, totalH, 16, '#1A2538', accent, 2.2);

    // 顶部类别角标
    fillRoundRect(ctx, mx + 14, my + 12, mw - 28, 22, 11, isBoss ? 'rgba(255,107,74,0.22)' : 'rgba(255,209,92,0.16)', accent, 1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = '700 11px ' + FONT_SANS;
    ctx.fillText(m.badge, L.w * 0.5, my + 23.5, mw - 42);

    // 左侧程序化人物头像徽章 + 右侧说话人/标题
    var pCx = mx + 42;
    var pCy = my + 70;
    drawPortraitBadge(ctx, m.portrait, m.mood, pCx, pCy, 25);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9BB4CF';
    ctx.font = '600 11px ' + FONT_SANS;
    ctx.fillText(m.speaker, mx + 76, my + 56, mw - 90);
    ctx.fillStyle = '#FFFDF5';
    ctx.font = '700 15px ' + FONT_SANS;
    ctx.fillText(m.title, mx + 76, my + 78, mw - 90);

    // 剧情正文卡片
    var boxY = my + 104;
    fillRoundRect(ctx, mx + 14, boxY, mw - 28, bodyH, 10, '#121B29', '#324865', 1);
    ctx.fillStyle = m.resolvedOutcome ? '#9CF5DC' : '#E7F0FA';
    ctx.font = '600 12.5px ' + FONT_SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (var bi = 0; bi < bodyLines.length; bi++) {
      ctx.fillText(bodyLines[bi], mx + 22, boxY + 10 + bi * 19);
    }

    var areaY = boxY + bodyH + 12;
    if (m.resolvedOutcome) {
      var btnContinue = { x: mx + 18, y: areaY + 4, w: mw - 36, h: 46 };
      drawButton(ctx, btnContinue, m.isFinalBoss ? '揭晓 25 天人生战报卡 ▸' : '收好因果，继续经营 ▸', {
        gradTop: '#F7B35E',
        gradBot: '#D6701D',
        stroke: '#FFF0B8',
        textColor: '#1E1408',
        fontSize: 14,
        radius: 10
      });
      L.activeModal = { btnContinue: btnContinue };
      return;
    }

    // 选项按钮群（带清晰因果预览标签）
    var choiceBtns = [];
    for (var ci = 0; ci < choices.length; ci++) {
      var ch = choices[ci];
      var cy2 = areaY + ci * (choiceH + choiceGap);
      var rect = { x: mx + 14, y: cy2, w: mw - 28, h: choiceH };
      choiceBtns.push(rect);

      var primary = ci === 0;
      fillRoundRect(
        ctx, rect.x, rect.y, rect.w, rect.h, 10,
        primary ? '#253C56' : '#1E2D42',
        primary ? accent : '#4A658A',
        primary ? 1.6 : 1.1
      );

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFDF5';
      ctx.font = '700 12px ' + FONT_SANS;
      ctx.fillText((ci + 1) + '. ' + ch.label, rect.x + 11, rect.y + 19, rect.w - 22);

      // 因果预览小标签
      var tags = ch.tags || [];
      var tagX = rect.x + 11;
      var tagY = rect.y + 39;
      ctx.font = '700 9.5px ' + FONT_SANS;
      for (var ti = 0; ti < tags.length; ti++) {
        var tg = tags[ti];
        var tw = Math.min(92, ctx.measureText(tg).width + 12);
        if (tagX + tw > rect.x + rect.w - 8) break;
        var isNeg = tg.indexOf('↓') >= 0 || tg.indexOf('-') >= 0 || tg.indexOf('风险') >= 0 || tg.indexOf('惨') >= 0;
        var isGold = tg.indexOf('人情') >= 0 || tg.indexOf('神话') >= 0 || tg.indexOf('铁证') >= 0 || tg.indexOf('圆满') >= 0 || tg.indexOf('加成') >= 0;
        var tBg = isGold ? 'rgba(255,209,92,0.22)' : (isNeg ? 'rgba(255,107,74,0.20)' : 'rgba(52,199,162,0.20)');
        var tCol = isGold ? '#FFD15C' : (isNeg ? '#FFA08E' : '#8CF5D8');
        fillRoundRect(ctx, tagX, tagY - 8, tw, 16, 4, tBg, tCol, 0.8);
        ctx.textAlign = 'center';
        ctx.fillStyle = tCol;
        ctx.fillText(tg, tagX + tw * 0.5, tagY + 0.5, tw - 4);
        tagX += tw + 5;
      }
    }

    L.activeModal = { choiceBtns: choiceBtns };
  }

  function drawArchiveModal(ctx, state, L) {
    var mw = L.modalW;
    var mx = L.modalX;
    var mh = Math.min(476, L.bottomLimit - L.topY - 12);
    var my = Math.max(L.topY + 4, (L.topY + L.bottomLimit - mh) * 0.5);
    var prof = AIGCUtils.Game.getProfile();
    var tab = state.archiveTab || 'treasures';

    fillRoundRect(ctx, mx, my, mw, mh, 16, '#192435', '#69C4FF', 2);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFD15C';
    ctx.font = '700 16px ' + FONT_SANS;
    ctx.fillText('废品站行家图鉴与成就墙', mx + 16, my + 24);

    var btnClose = { x: mx + mw - 42, y: my + 8, w: 32, h: 32 };
    drawButton(ctx, btnClose, '×', { gradTop: '#33465F', gradBot: '#233247', fontSize: 16, radius: 16, noShadow: true });

    // 3 子页签
    var tGap = 6;
    var tW = (mw - 28 - tGap * 2) / 3;
    var tY = my + 48;
    var tabTreasures = { x: mx + 14, y: tY, w: tW, h: 30 };
    var tabTricks = { x: mx + 14 + tW + tGap, y: tY, w: tW, h: 30 };
    var tabEndings = { x: mx + 14 + (tW + tGap) * 2, y: tY, w: tW, h: 30 };

    drawButton(ctx, tabTreasures, '老物件(10)', {
      gradTop: tab === 'treasures' ? '#E88A3E' : '#24344A',
      gradBot: tab === 'treasures' ? '#BC621B' : '#1B2738',
      fontSize: 11, radius: 7, noShadow: true
    });
    drawButton(ctx, tabTricks, '防骗秘笈(6)', {
      gradTop: tab === 'tricks' ? '#2BAE8C' : '#24344A',
      gradBot: tab === 'tricks' ? '#1D7D64' : '#1B2738',
      fontSize: 11, radius: 7, noShadow: true
    });
    drawButton(ctx, tabEndings, '结局&暗线', {
      gradTop: tab === 'endings' ? '#3B7DB5' : '#24344A',
      gradBot: tab === 'endings' ? '#275A85' : '#1B2738',
      fontSize: 11, radius: 7, noShadow: true
    });

    var bodyY = tY + 38;
    var bodyH = mh - (bodyY - my) - 14;

    if (tab === 'treasures') {
      var list = AIGCUtils.ScrapConfig.TREASURES;
      var colW = (mw - 34) * 0.5;
      var rowH = Math.floor((bodyH - 4 * 6) / 5);
      for (var i = 0; i < list.length; i++) {
        var tr = list[i];
        var owned = Boolean(prof.discoveredTreasures[tr.id]);
        var cx2 = mx + 14 + (i % 2) * (colW + 6);
        var cy2 = bodyY + Math.floor(i / 2) * (rowH + 6);
        fillRoundRect(ctx, cx2, cy2, colW, rowH, 8, owned ? '#24344B' : '#141D2B', owned ? tr.color : '#2D3E57', 1.1);
        ctx.textAlign = 'left';
        ctx.fillStyle = owned ? '#FFD15C' : '#6A7C94';
        ctx.font = '700 11px ' + FONT_SANS;
        ctx.fillText(owned ? tr.name : '？？？(待拆解)', cx2 + 8, cy2 + rowH * 0.35, colW - 14);
        ctx.fillStyle = owned ? '#9FBAD6' : '#506178';
        ctx.font = '600 9.5px ' + FONT_SANS;
        ctx.fillText(owned ? (tr.rarityLabel + ' · 估价' + tr.baseValue) : '盲收旧货堆概率解锁', cx2 + 8, cy2 + rowH * 0.72, colW - 14);
      }
    } else if (tab === 'tricks') {
      var tricks = AIGCUtils.ScrapIndustryData.FRAUD_TRICKS;
      var trH = Math.floor((bodyH - 5 * 5) / 6);
      for (var k = 0; k < tricks.length; k++) {
        var tk = tricks[k];
        var has = Boolean(prof.unlockedTricks[tk.id]);
        var ky = bodyY + k * (trH + 5);
        fillRoundRect(ctx, mx + 14, ky, mw - 28, trH, 8, has ? '#223449' : '#141D2B', has ? '#34C7A2' : '#2D3E57', 1);
        ctx.textAlign = 'left';
        ctx.fillStyle = has ? '#6CF2CD' : '#73859C';
        ctx.font = '700 11.5px ' + FONT_SANS;
        ctx.fillText((has ? '✓ ' : '🔒 ') + tk.name, mx + 22, ky + trH * 0.34, mw - 44);
        ctx.fillStyle = has ? '#DCE8F5' : '#586A82';
        ctx.font = '600 9.8px ' + FONT_SANS;
        ctx.fillText(has ? tk.desc : '在验货识破骗局或行业事件中领悟解锁', mx + 22, ky + trH * 0.72, mw - 44);
      }
    } else {
      var endings = AIGCUtils.ScrapEndingsData.ENDINGS;
      var eh = Math.floor((bodyH - 5 * 5) / 6);
      for (var e = 0; e < endings.length; e++) {
        var ed = endings[e];
        var got = Boolean(prof.unlockedEndings[ed.id]);
        var ey = bodyY + e * (eh + 5);
        fillRoundRect(ctx, mx + 14, ey, mw - 28, eh, 8, got ? '#25354B' : '#141D2B', got ? ed.color : '#2D3E57', 1.1);
        ctx.textAlign = 'left';
        ctx.fillStyle = got ? ed.color : '#7A8CA3';
        ctx.font = '700 11.5px ' + FONT_SANS;
        ctx.fillText((got ? '★ ' : '○ ') + ed.title + '（' + ed.tier + '）', mx + 22, ey + eh * 0.34, mw - 44);
        ctx.fillStyle = got ? '#E2ECF7' : '#657891';
        ctx.font = '600 9.5px ' + FONT_SANS;
        ctx.fillText('条件：' + ed.unlockHint, mx + 22, ey + eh * 0.72, mw - 44);
      }
    }

    L.activeModal = {
      btnClose: btnClose,
      tabTreasures: tabTreasures,
      tabTricks: tabTricks,
      tabEndings: tabEndings
    };
  }

  function drawActiveModal(ctx, state, L) {
    var m = state.modal;
    if (!m) {
      L.activeModal = null;
      return;
    }

    drawModalBackdrop(ctx, L);
    var mw = L.modalW;
    var mx = L.modalX;
    var skipReady = AIGCUtils.Game.isSkipReady(m);

    if (m.type === 'story') {
      drawStoryModal(ctx, m, L);
      return;
    }

    if (m.type === 'archive') {
      drawArchiveModal(ctx, state, L);
      return;
    }

    if (m.type === 'pause') {
      var ph = 316;
      var py = Math.max(L.topY + 12, (L.h - ph) * 0.48);
      fillRoundRect(ctx, mx, py, mw, ph, 16, '#1D2A3D', '#FFD15C', 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFD15C';
      ctx.font = '700 19px ' + FONT_SANS;
      ctx.fillText('暂停经营', L.w * 0.5, py + 30);
      ctx.fillStyle = '#A9B8CC';
      ctx.font = '600 11.5px ' + FONT_SANS;
      ctx.fillText('第 ' + state.day + '/' + state.totalDays + ' 天 · 营业额 ' + state.totalTurnover + ' · 良心 ' + state.conscience + ' · 防骗 ' + AIGCUtils.Game.getEffectiveFraudSense() + '%', L.w * 0.5, py + 56, mw - 24);

      var bx = mx + 22;
      var bw = mw - 44;
      var btnResume = { x: bx, y: py + 82, w: bw, h: 44 };
      var btnRestart = { x: bx, y: py + 136, w: bw, h: 44 };
      var btnShare = { x: bx, y: py + 190, w: bw, h: 44 };
      var btnShortcut = { x: bx, y: py + 244, w: bw, h: 44 };

      drawButton(ctx, btnResume, '继续经营', { gradTop: '#34C7A2', gradBot: '#1F8A70', fontSize: 15, radius: 10 });
      drawButton(ctx, btnRestart, '重新开局（重置25天）', { gradTop: '#3B5170', gradBot: '#273850', fontSize: 13.5, radius: 10 });
      drawButton(ctx, btnShare, '分享当前战绩', { gradTop: '#E88A3E', gradBot: '#BA601D', fontSize: 13.5, radius: 10 });
      drawButton(ctx, btnShortcut, '添加到手机桌面（每日回访礼）', { gradTop: '#2E5880', gradBot: '#1E3C59', fontSize: 12.5, radius: 10 });

      L.activeModal = { btnResume: btnResume, btnRestart: btnRestart, btnShare: btnShare, btnShortcut: btnShortcut };
      return;
    }

    if (m.type === 'treasure') {
      var tr = m.treasure;
      var th = 336;
      var ty = Math.max(L.topY + 12, (L.h - th) * 0.48);
      fillRoundRect(ctx, mx, ty, mw, th, 16, '#1E2A3C', '#FFD15C', 2.4);

      fillRoundRect(ctx, L.w * 0.5 - 68, ty + 16, 136, 24, 12, '#E88A3E', '#FFF0B8', 1.2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFDF5';
      ctx.font = '700 12px ' + FONT_SANS;
      ctx.fillText('捡漏尖货 · ' + tr.rarityLabel, L.w * 0.5, ty + 28.5);

      var boxR = { x: L.w * 0.5 - 50, y: ty + 50, w: 100, h: 76 };
      fillRoundRect(ctx, boxR.x, boxR.y, boxR.w, boxR.h, 12, '#131D2B', tr.color, 2);
      var drewArt = AIGCUtils.ScrapArtSlots && AIGCUtils.ScrapArtSlots.drawSlot(ctx, tr.slotKey, boxR.x + 4, boxR.y + 4, boxR.w - 8, boxR.h - 8, 'contain');
      if (!drewArt) {
        var tcx = L.w * 0.5;
        var tcy = boxR.y + boxR.h * 0.5;
        var tg = ctx.createRadialGradient(tcx, tcy, 4, tcx, tcy, 36);
        tg.addColorStop(0, 'rgba(255, 224, 128, 0.42)');
        tg.addColorStop(1, 'rgba(255, 224, 128, 0)');
        ctx.fillStyle = tg;
        ctx.fillRect(boxR.x + 2, boxR.y + 2, boxR.w - 4, boxR.h - 4);
        if (tr.id === 'motor' || tr.id === 'ac_evap') {
          fillRoundRect(ctx, tcx - 28, tcy - 18, 48, 36, 6, '#3D5570', '#9DC4E8', 1.5);
          fillRoundRect(ctx, tcx + 20, tcy - 6, 12, 12, 2, '#D8E8F8', '#89A6C4', 1);
          for (var mi = -18; mi <= 10; mi += 7) {
            ctx.fillStyle = '#EE8C42';
            ctx.fillRect(tcx + mi, tcy - 13, 4, 26);
          }
        } else if (tr.id === 'bronze' || tr.id === 'alloy_part') {
          ctx.fillStyle = '#2EA887';
          ctx.beginPath();
          ctx.arc(tcx, tcy + 4, 20, 0, Math.PI, false);
          ctx.fill();
          fillRoundRect(ctx, tcx - 22, tcy - 8, 44, 12, 4, '#38C7A0', '#B6FFE9', 1.4);
        } else if (tr.id === 'console') {
          fillRoundRect(ctx, tcx - 28, tcy - 14, 56, 28, 5, '#E8DFCF', '#B53D32', 2);
          fillRoundRect(ctx, tcx - 20, tcy - 7, 16, 14, 2, '#B53D32');
        } else {
          fillRoundRect(ctx, tcx - 26, tcy - 18, 52, 36, 6, '#8F4620', '#FFD15C', 2);
          fillRoundRect(ctx, tcx - 7, tcy - 5, 14, 14, 3, '#FFD15C');
        }
      }

      ctx.fillStyle = '#FFD15C';
      ctx.font = '700 17px ' + FONT_SANS;
      ctx.fillText(tr.name, L.w * 0.5, ty + 146, mw - 24);
      ctx.fillStyle = '#DCE6F2';
      ctx.font = '600 11.5px ' + FONT_SANS;
      ctx.fillText(tr.desc, L.w * 0.5, ty + 170, mw - 28);

      fillRoundRect(ctx, mx + 24, ty + 188, mw - 48, 34, 8, 'rgba(255, 209, 92, 0.14)', 'rgba(255, 209, 92, 0.45)', 1);
      ctx.fillStyle = '#FFD15C';
      ctx.font = '700 14.5px ' + FONT_SANS;
      ctx.fillText('行家初步估价：+' + m.appraised + ' 银元', L.w * 0.5, ty + 205);

      var tbx = mx + 20;
      var tbw = mw - 40;
      var btnDouble = { x: tbx, y: ty + 234, w: tbw, h: 46 };
      var btnNormal = { x: tbx, y: ty + 288, w: tbw, h: 34 };

      drawButton(ctx, btnDouble, '▶ 资深估价翻倍领取 (+' + (m.appraised * 2) + ')', {
        gradTop: '#F7B35E',
        gradBot: '#D6701D',
        stroke: '#FFF2BF',
        textColor: '#1E1408',
        fontSize: 13.5,
        radius: 10
      });
      drawButton(ctx, btnNormal, skipReady ? ('直接按 ' + m.appraised + ' 银元入账') : '直接入账（请稍候...）', {
        gradTop: '#26354B',
        gradBot: '#1D293B',
        stroke: skipReady ? '#4F6C92' : '#2E3D54',
        textColor: skipReady ? '#C8D6E6' : '#6F8096',
        fontSize: 12,
        radius: 8,
        noShadow: true
      });

      L.activeModal = { btnDouble: btnDouble, btnNormal: btnNormal };
      return;
    }

    if (m.type === 'shortcut') {
      var sh = 228;
      var sy = Math.max(L.topY + 24, (L.h - sh) * 0.48);
      fillRoundRect(ctx, mx, sy, mw, sh, 16, '#1E2A3C', '#34C7A2', 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#34C7A2';
      ctx.font = '700 18px ' + FONT_SANS;
      ctx.fillText('恭喜废品站升阶成功！', L.w * 0.5, sy + 36);
      ctx.fillStyle = '#E6EFF8';
      ctx.font = '600 12.5px ' + FONT_SANS;
      ctx.fillText('放到桌面，下次从桌面进站立领 300 银元回访礼', L.w * 0.5, sy + 72, mw - 28);

      var sbx = mx + 22;
      var sbw = mw - 44;
      var btnAdd = { x: sbx, y: sy + 104, w: sbw, h: 46 };
      var btnSkip = { x: sbx, y: sy + 162, w: sbw, h: 38 };
      drawButton(ctx, btnAdd, '一键添加到桌面', { gradTop: '#34C7A2', gradBot: '#1E856B', fontSize: 14.5, radius: 10 });
      drawButton(ctx, btnSkip, skipReady ? '继续经营' : '继续经营（请稍候...）', {
        gradTop: '#26354B',
        gradBot: '#1D293B',
        textColor: skipReady ? '#C8D6E6' : '#6F8096',
        fontSize: 12.5,
        radius: 9,
        noShadow: true
      });
      L.activeModal = { btnAdd: btnAdd, btnSkip: btnSkip };
      return;
    }

    if (m.type === 'report') {
      var maxRh = L.bottomLimit - L.topY - 8;
      var rh = Math.min(542, maxRh);
      var ry = Math.max(L.topY + 4, (L.topY + L.bottomLimit - rh) * 0.5);
      fillRoundRect(ctx, mx, ry, mw, rh, 16, '#1A2434', m.badgeColor || '#FFD15C', 2.4);

      // 战报顶栏（结局称号 + 击败全城百分比）
      fillRoundRect(ctx, mx + 10, ry + 10, mw - 20, 62, 11, '#26344A', m.badgeColor || '#FFD15C', 1.3);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#9FEFD8';
      ctx.font = '700 10.5px ' + FONT_SANS;
      ctx.fillText('发家致富 25 天人生战报 · ' + (m.endingTier || '收荒结局'), L.w * 0.5, ry + 24);
      ctx.fillStyle = m.badgeColor || '#FFD15C';
      ctx.font = '700 19px ' + FONT_SANS;
      ctx.fillText('【' + m.rankTitle + '】', L.w * 0.5, ry + 45);
      ctx.fillStyle = '#E6EFF8';
      ctx.font = '600 10.5px ' + FONT_SANS;
      ctx.fillText('击败全城 ' + m.beatPct + ' 废品站掌柜', L.w * 0.5, ry + 62);

      // 4 格核心数据
      var gridY = ry + 79;
      var cw = (mw - 28) * 0.5;
      var stats = [
        { k: '25天总营业额', v: m.totalTurnover + ' 银元', col: '#FFD15C' },
        { k: '最终站点阶位', v: '阶位' + m.tierLevel + ' · ' + m.tierName.slice(0, 6), col: '#34C7A2' },
        { k: '口碑 / 良心度', v: m.reputation + ' / ' + m.conscience, col: '#79C9FF' },
        { k: '老物件 / 破骗局', v: m.raresFound + '件 / ' + m.fraudBusted + '次', col: '#F7B35E' }
      ];
      for (var s = 0; s < stats.length; s++) {
        var colI = s % 2;
        var rowI = Math.floor(s / 2);
        var sx = mx + 10 + colI * (cw + 8);
        var sy2 = gridY + rowI * 50;
        fillRoundRect(ctx, sx, sy2, cw, 44, 8, '#223146', '#3A5170', 1);
        ctx.fillStyle = '#9FB5CE';
        ctx.font = '600 10px ' + FONT_SANS;
        ctx.fillText(stats[s].k, sx + cw * 0.5, sy2 + 14);
        ctx.fillStyle = stats[s].col;
        ctx.font = '700 13px ' + FONT_SANS;
        ctx.fillText(stats[s].v, sx + cw * 0.5, sy2 + 32, cw - 10);
      }

      // 3 条跨天回旋镖暗线因果回顾卡
      var arcY = gridY + 104;
      var arcH = Math.min(116, Math.max(88, rh - 360));
      fillRoundRect(ctx, mx + 10, arcY, mw - 20, arcH, 9, '#121B29', '#344C6B', 1);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFD15C';
      ctx.font = '700 10.5px ' + FONT_SANS;
      ctx.fillText('三大回旋镖暗线因果回顾：', mx + 18, arcY + 14);
      var recaps = m.arcRecap || [];
      var lineStep = (arcH - 26) / Math.max(1, recaps.length);
      for (var ri = 0; ri < recaps.length; ri++) {
        var rc = recaps[ri];
        var rly = arcY + 28 + ri * lineStep + lineStep * 0.32;
        fillRoundRect(ctx, mx + 16, rly - 8, 34, 16, 4, 'rgba(255,255,255,0.08)', rc.color, 0.9);
        ctx.textAlign = 'center';
        ctx.fillStyle = rc.color;
        ctx.font = '700 9px ' + FONT_SANS;
        ctx.fillText(rc.status, mx + 33, rly + 0.5);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#DCE8F5';
        ctx.font = '600 10px ' + FONT_SANS;
        ctx.fillText(rc.label + '：' + rc.text, mx + 55, rly + 0.5, mw - 72);
      }

      // 底部按钮群
      var btnAreaTop = arcY + arcH + 10;
      var rbx = mx + 12;
      var rbw = mw - 24;
      var halfW = (rbw - 8) * 0.5;
      var btnH1 = 38;
      var btnRecord = { x: rbx, y: btnAreaTop, w: halfW, h: btnH1 };
      var btnShare2 = { x: rbx + halfW + 8, y: btnAreaTop, w: halfW, h: btnH1 };
      var btnShortcut2 = { x: rbx, y: btnAreaTop + btnH1 + 7, w: rbw, h: 36 };
      var btnRestart2 = { x: rbx, y: btnAreaTop + btnH1 + 50, w: rbw, h: 42 };

      drawButton(ctx, btnRecord, '一键晒高光视频', { gradTop: '#E88A3E', gradBot: '#BA5E1B', fontSize: 12, radius: 9 });
      drawButton(ctx, btnShare2, '炫耀战报给好友', { gradTop: '#34C7A2', gradBot: '#1F856B', fontSize: 12, radius: 9 });
      drawButton(ctx, btnShortcut2, '放到手机桌面 · 下次领回访银元', { gradTop: '#2E5880', gradBot: '#1E3C59', fontSize: 11.5, radius: 9 });
      drawButton(ctx, btnRestart2, skipReady ? '再干25天 · 解锁全部 6 大结局！' : '准备新一轮...', {
        gradTop: '#FFD15C',
        gradBot: '#D68A22',
        textColor: '#1D1408',
        fontSize: 13.5,
        radius: 10
      });

      var profEnd = AIGCUtils.Game.getProfile();
      var endCnt = Object.keys(profEnd.unlockedEndings || {}).length;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8FA5BF';
      ctx.font = '600 10px ' + FONT_SANS;
      ctx.fillText('历史最高 ' + profEnd.bestTurnover + ' 银元 · 已解锁结局 ' + endCnt + '/6', L.w * 0.5, btnRestart2.y + btnRestart2.h + 13);

      L.activeModal = {
        btnRecord: btnRecord,
        btnShare: btnShare2,
        btnShortcut: btnShortcut2,
        btnRestart: btnRestart2
      };
    }
  }

  function drawPreviewRewardModal(ctx, L) {
    var pm = AIGCUtils.ScrapPlatform.getPreviewModal();
    if (!pm) {
      L.previewModal = null;
      return;
    }

    drawModalBackdrop(ctx, L);
    var mw = L.modalW;
    var mx = L.modalX;
    var mh = 258;
    var my = Math.max(L.topY + 24, (L.h - mh) * 0.48);

    fillRoundRect(ctx, mx, my, mw, mh, 16, '#1B2739', '#FFD15C', 2.2);

    var closeBtn = { x: mx + mw - 42, y: my + 10, w: 32, h: 32 };
    fillRoundRect(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 16, '#2D3E57', '#7F97B5', 1.2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E6EFF8';
    ctx.font = '700 16px ' + FONT_SANS;
    ctx.fillText('×', closeBtn.x + 16, closeBtn.y + 16.5);

    ctx.fillStyle = '#FFD15C';
    ctx.font = '700 16.5px ' + FONT_SANS;
    ctx.fillText(pm.title, L.w * 0.5, my + 38, mw - 92);

    fillRoundRect(ctx, mx + 20, my + 66, mw - 40, 82, 10, '#131C2A', '#3B5170', 1);
    ctx.fillStyle = '#DCE8F5';
    ctx.font = '600 12px ' + FONT_SANS;
    ctx.fillText('本地预览演示（上线快手将展示激励视频）', L.w * 0.5, my + 88, mw - 56);
    ctx.fillStyle = '#6CF2CD';
    ctx.font = '700 12px ' + FONT_SANS;
    var bLines = wrapLines(ctx, pm.benefitDesc, mw - 60, 2);
    for (var bi = 0; bi < bLines.length; bi++) {
      ctx.fillText(bLines[bi], L.w * 0.5, my + 114 + bi * 18);
    }

    var confirmBtn = { x: mx + 24, y: my + 166, w: mw - 48, h: 46 };
    drawButton(ctx, confirmBtn, '▶ 完成体验并领取权益', {
      gradTop: '#34C7A2',
      gradBot: '#1E856B',
      stroke: '#A6FFE7',
      fontSize: 14,
      radius: 10
    });

    ctx.fillStyle = '#90A5BF';
    ctx.font = '600 10.5px ' + FONT_SANS;
    ctx.fillText('点击右上角 × 关闭则取消领取（不发放权益）', L.w * 0.5, my + 230);

    L.previewModal = { closeBtn: closeBtn, confirmBtn: confirmBtn };
  }

  function ensureOffscreen(physW, physH) {
    if (_offCanvas && _offW === physW && _offH === physH) return;
    _offW = physW;
    _offH = physH;
    if (typeof KwaiRender !== 'undefined' && KwaiRender.createOffscreenCanvas) {
      _offCanvas = KwaiRender.createOffscreenCanvas(physW, physH);
    }
    if (_offCanvas) {
      _offCtx = _offCanvas.getContext('2d');
    }
  }

  function ensureGlQuad(gl) {
    if (_glProg) return;
    var vsSrc = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); gl_Position = vec4(aPos, 0.0, 1.0); }';
    var fsSrc = 'precision mediump float; varying vec2 vUv; uniform sampler2D uTex; void main(){ gl_FragColor = texture2D(uTex, vUv); }';

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }

    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    _glProg = prog;
    _glPosLoc = gl.getAttribLocation(prog, 'aPos');

    _glBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    _glTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function drawScene2D(ctx, state, w, h, safeTop) {
    var L = AIGCUtils.ScrapLayout.compute(w, h, safeTop);
    state.lastLayout = L;

    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#182436');
    bg.addColorStop(0.45, '#1B283C');
    bg.addColorStop(1, '#111824');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    var topGlow = ctx.createRadialGradient(w * 0.5, 42, 10, w * 0.5, 42, w * 0.72);
    topGlow.addColorStop(0, 'rgba(232, 138, 62, 0.22)');
    topGlow.addColorStop(1, 'rgba(232, 138, 62, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, w, 240);

    // 顶部品牌装饰水印（纯装饰不可点击，避开右上角胶囊）
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 214, 120, 0.68)';
    ctx.font = '700 12px ' + FONT_SANS;
    ctx.fillText('废品站老板 · 收荒起大楼', L.padX + 2, Math.max(24, L.topY - 20));

    ctx.save();
    if (state.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    drawHud(ctx, state, L);
    drawStationDiorama(ctx, state, L);
    drawTabs(ctx, state, L);

    if (state.activeTab === 'market') {
      drawMarketPanel(ctx, state, L);
    } else {
      drawSalvagePanel(ctx, state, L);
    }

    drawBottomDock(ctx, state, L);
    ctx.restore();

    // 底部装饰提示（处于 h - 68 之下）
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(0, L.bottomLimit + 6, w, h - L.bottomLimit);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(159, 177, 200, 0.45)';
    ctx.font = '600 10px ' + FONT_SANS;
    ctx.fillText('25天收荒帝国 · 盯紧铜铝行情 · 验货防骗起高楼', w * 0.5, L.bottomLimit + 26);

    drawEffects(ctx, state, L);
    drawActiveModal(ctx, state, L);
    drawPreviewRewardModal(ctx, L);
  }

  function renderFrame(gl) {
    if (!AIGCUtils.Game) return;
    if (!AIGCUtils.Game.getState()) {
      AIGCUtils.Game.init();
      if (AIGCUtils.ScrapInput) AIGCUtils.ScrapInput.install();
    }

    AIGCUtils.Game.update();
    var state = AIGCUtils.Game.getState();
    var w = AIGCUtils.Layout.w || 390;
    var h = AIGCUtils.Layout.h || 844;
    var safeTop = AIGCUtils.Layout.safeTop || 0;
    var physW = Math.max(1, window.canvas.width || Math.round(w));
    var physH = Math.max(1, window.canvas.height || Math.round(h));
    var dprX = physW / w;
    var dprY = physH / h;

    ensureOffscreen(physW, physH);
    if (!_offCtx) return;

    _offCtx.save();
    _offCtx.setTransform(dprX, 0, 0, dprY, 0, 0);
    drawScene2D(_offCtx, state, w, h, safeTop);
    _offCtx.restore();

    ensureGlQuad(gl);
    gl.viewport(0, 0, physW, physH);
    gl.useProgram(_glProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    gl.enableVertexAttribArray(_glPosLoc);
    gl.vertexAttribPointer(_glPosLoc, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, _offCanvas);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // 挂接主画布 gl.clear（零修改锁定模板 kwaiStandard/main.js）
  (function installMainClearHook() {
    function tryHook() {
      if (!window.canvas) return false;
      var gl = null;
      try { gl = window.canvas.getContext('webgl'); } catch (e) {}
      if (!gl) return false;
      if (gl.__scrapHooked) return true;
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
      if (gl.clear !== hookedClear) return true;
      gl.__scrapHooked = true;
      return true;
    }
    if (!tryHook()) {
      var retry = function () {
        if (!tryHook()) requestAnimationFrame(retry);
      };
      requestAnimationFrame(retry);
    }
  })();

  AIGCUtils.Render = {
    draw: renderFrame
  };
})();
