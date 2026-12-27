(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _offCanvas = null;
  var _offCtx = null;
  var _glProg = null;
  var _glTex = null;
  var _glBuf = null;
  var _lastTimeMs = 0;
  var _lastLayout = null;
  var _modalRects = {};

  var FONT_STACK = '"PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif';

  function nowMs() {
    return (AIGCUtils._now && AIGCUtils._now()) || Date.now();
  }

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

  function fillRRect(ctx, x, y, w, h, r, fill, stroke, lineW) {
    rrect(ctx, x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = lineW || 1.5;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function drawTextFit(ctx, text, x, y, maxW, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    if (maxW && maxW > 8) {
      ctx.fillText(String(text), x, y, maxW);
    } else {
      ctx.fillText(String(text), x, y);
    }
  }

  function wrapLines(ctx, text, maxW, font, maxLines) {
    ctx.font = font;
    var chars = String(text || '').split('');
    var lines = [];
    var cur = '';
    for (var i = 0; i < chars.length; i += 1) {
      var ch = chars[i];
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        continue;
      }
      var next = cur + ch;
      if (ctx.measureText(next).width > maxW && cur.length > 0) {
        if ('，。！？、；：”’）】'.indexOf(ch) >= 0) {
          lines.push(cur + ch);
          cur = '';
          if (maxLines && lines.length >= maxLines) break;
          continue;
        }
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
      lines.length = maxLines;
    }
    return lines;
  }

  function getPressScale(key) {
    var st = AIGCUtils.Game.getState();
    if (!st || st.pressKey !== key) return 1;
    var age = nowMs() - (st.pressTime || 0);
    if (age > 170) return 1;
    if (age < 70) return 0.94;
    var t = (age - 70) / 100;
    return 0.94 + Math.sin(t * Math.PI) * 0.08 + t * 0.06;
  }

  function withButtonBounce(ctx, rect, key, drawFn) {
    var sc = getPressScale(key);
    if (sc === 1) {
      drawFn();
      return;
    }
    var cx = rect.x + rect.w * 0.5;
    var cy = rect.y + rect.h * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, 2 - sc);
    ctx.translate(-cx, -cy);
    drawFn();
    ctx.restore();
  }

  // ── 8 种农村大集特色年货图标（支持 res/art/<key>.png 零改码热替换） ──────
  function drawGoodIcon(ctx, good, cx, cy, r) {
    var extImg = AIGCUtils.ArtLoader && AIGCUtils.ArtLoader.get(good.artKey);
    if (extImg) {
      ctx.drawImage(extImg, cx - r, cy - r, r * 2, r * 2);
      return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = good.bgTint;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = good.accent;
    ctx.stroke();

    if (good.id === 'chicken') {
      ctx.fillStyle = '#E58A28';
      ctx.beginPath();
      ctx.ellipse(cx + 1, cy + 3, r * 0.54, r * 0.40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F7B74F';
      ctx.beginPath();
      ctx.arc(cx - r * 0.24, cy - r * 0.16, r * 0.27, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D92626';
      ctx.beginPath();
      ctx.arc(cx - r * 0.27, cy - r * 0.44, r * 0.12, 0, Math.PI * 2);
      ctx.arc(cx - r * 0.13, cy - r * 0.42, r * 0.10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F4B942';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.50, cy - r * 0.16);
      ctx.lineTo(cx - r * 0.68, cy - r * 0.08);
      ctx.lineTo(cx - r * 0.46, cy - r * 0.02);
      ctx.fill();
      ctx.fillStyle = '#2B160C';
      ctx.beginPath();
      ctx.arc(cx - r * 0.30, cy - r * 0.18, 1.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (good.id === 'bacon') {
      fillRRect(ctx, cx - r * 0.46, cy - r * 0.42, r * 0.44, r * 0.88, 4, '#96231C', '#56100C', 1.1);
      fillRRect(ctx, cx + r * 0.04, cy - r * 0.34, r * 0.42, r * 0.80, 4, '#B83227', '#56100C', 1.1);
      ctx.fillStyle = '#F4C675';
      ctx.fillRect(cx - r * 0.36, cy - r * 0.30, r * 0.13, r * 0.66);
      ctx.fillRect(cx + r * 0.15, cy - r * 0.22, r * 0.12, r * 0.58);
      ctx.strokeStyle = '#FFD36B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.24, cy - r * 0.42);
      ctx.quadraticCurveTo(cx, cy - r * 0.72, cx + r * 0.25, cy - r * 0.34);
      ctx.stroke();
    } else if (good.id === 'seeds') {
      fillRRect(ctx, cx - r * 0.44, cy - r * 0.40, r * 0.88, r * 0.88, 5, '#D9A05B', '#7C4523', 1.2);
      fillRRect(ctx, cx - r * 0.30, cy - r * 0.10, r * 0.60, r * 0.36, 3, '#C82829');
      ctx.fillStyle = '#3B2314';
      for (var k = -1; k <= 1; k += 1) {
        ctx.beginPath();
        ctx.ellipse(cx + k * r * 0.20, cy - r * 0.46, r * 0.10, r * 0.17, k * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFE38A';
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.08, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
    } else if (good.id === 'lantern') {
      ctx.fillStyle = '#D91E24';
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.54, r * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFD36B';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.25, r * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
      fillRRect(ctx, cx - r * 0.24, cy - r * 0.54, r * 0.48, r * 0.14, 2, '#F4B942');
      fillRRect(ctx, cx - r * 0.22, cy + r * 0.40, r * 0.44, r * 0.12, 2, '#F4B942');
      ctx.strokeStyle = '#F4B942';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.52);
      ctx.lineTo(cx, cy + r * 0.72);
      ctx.stroke();
    } else if (good.id === 'pear') {
      ctx.fillStyle = '#2B303A';
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.12, cy + r * 0.12, r * 0.36, r * 0.40, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - r * 0.10, cy - r * 0.24, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DDEBF7';
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.22, cy + r * 0.04, r * 0.10, r * 0.18, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6B4C35';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.08, cy - r * 0.45);
      ctx.lineTo(cx + r * 0.08, cy - r * 0.62);
      ctx.stroke();
      ctx.fillStyle = '#A8D8FF';
      ctx.beginPath();
      ctx.arc(cx + r * 0.30, cy - r * 0.10, 2.2, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.24, cy + r * 0.24, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (good.id === 'mushroom') {
      ctx.fillStyle = '#E8D5BA';
      fillRRect(ctx, cx - r * 0.14, cy + r * 0.06, r * 0.28, r * 0.46, 4, '#E8D5BA', '#8C6A4A', 1);
      ctx.fillStyle = '#6B442A';
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.08, r * 0.56, r * 0.36, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F2E2C4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.22, cy - r * 0.28);
      ctx.lineTo(cx, cy - r * 0.18);
      ctx.lineTo(cx + r * 0.20, cy - r * 0.26);
      ctx.stroke();
    } else if (good.id === 'tofu') {
      // 柴火冻豆腐块（暖白微黄+蜂窝冰孔）
      fillRRect(ctx, cx - r * 0.48, cy - r * 0.36, r * 0.96, r * 0.72, 5, '#FFF2C8', '#B88A44', 1.4);
      ctx.fillStyle = '#D4A85B';
      var holes = [[-0.25, -0.12], [0.05, -0.18], [0.26, -0.04], [-0.14, 0.14], [0.16, 0.18], [-0.30, 0.16]];
      for (var h = 0; h < holes.length; h += 1) {
        ctx.beginPath();
        ctx.arc(cx + holes[h][0] * r, cy + holes[h][1] * r, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#E6F4FF';
      ctx.fillRect(cx - r * 0.42, cy - r * 0.32, r * 0.84, 3);
    } else if (good.id === 'wine') {
      // 泥封老窖高粱酒坛+红布封口
      ctx.fillStyle = '#6E3524';
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.12, r * 0.48, r * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      fillRRect(ctx, cx - r * 0.24, cy - r * 0.50, r * 0.48, r * 0.22, 3, '#C82829', '#FFE38A', 1);
      // 菱形酒标
      ctx.fillStyle = '#FAF3E3';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.08);
      ctx.lineTo(cx + r * 0.24, cy + r * 0.14);
      ctx.lineTo(cx, cy + r * 0.36);
      ctx.lineTo(cx - r * 0.24, cy + r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#B82025';
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.14, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ── 程序化人物情绪头像徽章（剧情/事件/生死考弹窗专用） ──────────────────
  function drawAvatarBadge(ctx, avatarKey, mood, cx, cy, r) {
    var extImg = AIGCUtils.ArtLoader && AIGCUtils.ArtLoader.get('avatar-' + avatarKey);
    if (extImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(extImg, cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#F4B942';
      ctx.stroke();
      return;
    }

    var map = (AIGCUtils.StoryData && AIGCUtils.StoryData.AVATARS) || {};
    var av = map[avatarKey] || map.auntie || { bg: '#7A3E2D', skin: '#F0C7A4', hat: 'cap', hatColor: '#333', cloth: '#9E3A36' };

    ctx.save();
    // 圆形底盘
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = av.bg;
    ctx.fill();
    ctx.clip();

    // 肩部衣领
    ctx.fillStyle = av.cloth;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.85, r * 0.78, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    if (av.scarf) {
      ctx.fillStyle = av.scarf;
      ctx.fillRect(cx - r * 0.35, cy + r * 0.36, r * 0.70, r * 0.20);
    }

    // 脸庞
    ctx.fillStyle = av.skin;
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.04, r * 0.44, 0, Math.PI * 2);
    ctx.fill();

    // 帽子/发型辨识度
    ctx.fillStyle = av.hatColor || '#333';
    if (av.hat === 'cap' || av.hat === 'mao' || av.hat === 'brim') {
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.16, r * 0.45, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - r * 0.50, cy - r * 0.22, r * 1.0, r * 0.13);
    } else if (av.hat === 'fedora') {
      fillRRect(ctx, cx - r * 0.38, cy - r * 0.62, r * 0.76, r * 0.34, 4, av.hatColor);
      ctx.fillRect(cx - r * 0.56, cy - r * 0.30, r * 1.12, r * 0.11);
    } else if (av.hat === 'scarf') {
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.06, r * 0.52, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
    } else if (av.hat === 'bun') {
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.22, r * 0.42, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + r * 0.32, cy - r * 0.42, r * 0.17, 0, Math.PI * 2);
      ctx.fill();
    } else if (av.hat === 'chef') {
      ctx.fillStyle = '#FAF3E3';
      ctx.beginPath();
      ctx.arc(cx - r * 0.18, cy - r * 0.44, r * 0.22, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.18, cy - r * 0.44, r * 0.22, 0, Math.PI * 2);
      ctx.arc(cx, cy - r * 0.52, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    } else if (av.hat === 'beret') {
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.06, cy - r * 0.34, r * 0.52, r * 0.24, -0.15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.16, r * 0.46, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    // 眼镜
    if (av.glasses) {
      ctx.strokeStyle = '#2B1B14';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - r * 0.28, cy - r * 0.06, r * 0.22, r * 0.15);
      ctx.strokeRect(cx + r * 0.06, cy - r * 0.06, r * 0.22, r * 0.15);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.06, cy + r * 0.01);
      ctx.lineTo(cx + r * 0.06, cy + r * 0.01);
      ctx.stroke();
    }

    // 眼睛 & 眉毛（随 mood 情绪变化）
    ctx.fillStyle = '#24140E';
    ctx.beginPath();
    ctx.arc(cx - r * 0.16, cy + r * 0.02, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.16, cy + r * 0.02, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#24140E';
    ctx.lineWidth = 1.6;
    if (mood === 'angry' || mood === 'scheming') {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.28, cy - r * 0.12);
      ctx.lineTo(cx - r * 0.06, cy - r * 0.04);
      ctx.moveTo(cx + r * 0.28, cy - r * 0.12);
      ctx.lineTo(cx + r * 0.06, cy - r * 0.04);
      ctx.stroke();
    } else if (mood === 'worried') {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.28, cy - r * 0.05);
      ctx.lineTo(cx - r * 0.06, cy - r * 0.13);
      ctx.moveTo(cx + r * 0.28, cy - r * 0.05);
      ctx.lineTo(cx + r * 0.06, cy - r * 0.13);
      ctx.stroke();
    }

    // 嘴巴
    ctx.strokeStyle = '#7A2820';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (mood === 'happy' || mood === 'excited') {
      ctx.arc(cx, cy + r * 0.16, r * 0.15, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (mood === 'worried' || mood === 'angry') {
      ctx.arc(cx, cy + r * 0.30, r * 0.13, 1.15 * Math.PI, 1.85 * Math.PI);
    } else if (mood === 'surprised') {
      ctx.arc(cx, cy + r * 0.22, r * 0.09, 0, Math.PI * 2);
    } else {
      ctx.moveTo(cx - r * 0.12, cy + r * 0.22);
      ctx.lineTo(cx + r * 0.12, cy + r * 0.22);
    }
    ctx.stroke();

    // 胡须
    if (av.beard) {
      ctx.strokeStyle = '#3B2B22';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.18, cy + r * 0.16);
      ctx.lineTo(cx + r * 0.18, cy + r * 0.16);
      ctx.stroke();
    }

    ctx.restore();
    // 外金圈
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#F4B942';
    ctx.stroke();
  }

  // ── 5 阶店铺肉眼可见跃升（T1 三轮 → T2 农卡 → T3 喜车 → T4 年货行 → T5 总仓城）
  function drawShopTier(ctx, tier, sx, sy, sw, sh, timeSec) {
    var extImg = AIGCUtils.ArtLoader && AIGCUtils.ArtLoader.get(tier.artKey);
    if (extImg) {
      ctx.drawImage(extImg, sx + 12, sy + 16, Math.min(180, sw * 0.48), sh - 44);
      return;
    }

    var cx = sx + sw * 0.33;
    var baseY = sy + sh - 32;
    var bob = Math.sin(timeSec * 3.1) * 1.4;

    ctx.save();
    // 地面阴影
    ctx.fillStyle = 'rgba(35, 9, 10, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, 58 + tier.level * 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (tier.level === 1) {
      // T1: 破木板三轮车
      fillRRect(ctx, cx - 50, baseY - 38 + bob, 66, 26, 4, '#9E6234', '#4A2511', 1.8);
      ctx.strokeStyle = '#6B3D1A';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 50, baseY - 25 + bob);
      ctx.lineTo(cx + 16, baseY - 25 + bob);
      ctx.moveTo(cx - 28, baseY - 38 + bob);
      ctx.lineTo(cx - 28, baseY - 12 + bob);
      ctx.moveTo(cx - 6, baseY - 38 + bob);
      ctx.lineTo(cx - 6, baseY - 12 + bob);
      ctx.stroke();
      // 车上货筐与两盏小灯笼
      fillRRect(ctx, cx - 44, baseY - 52 + bob, 24, 15, 3, '#C82829', '#FFE38A', 1);
      fillRRect(ctx, cx - 16, baseY - 55 + bob, 26, 18, 3, '#F4B942', '#7C4523', 1);
      // 车把
      ctx.strokeStyle = '#33221A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 16, baseY - 16 + bob);
      ctx.lineTo(cx + 42, baseY - 16 + bob);
      ctx.lineTo(cx + 35, baseY - 46 + bob);
      ctx.lineTo(cx + 44, baseY - 48 + bob);
      ctx.stroke();
      // 车轮
      drawWheel(ctx, cx - 34, baseY - 8, 12);
      drawWheel(ctx, cx + 40, baseY - 7, 11);
    } else if (tier.level === 2) {
      // T2: 蓝篷布小农卡
      fillRRect(ctx, cx - 64, baseY - 62 + bob, 82, 46, 7, '#2A6B8F', '#163D54', 1.8);
      fillRRect(ctx, cx - 60, baseY - 30 + bob, 74, 16, 3, '#FAF3E3', '#7C4523', 1.1);
      // 红色车头
      fillRRect(ctx, cx + 16, baseY - 46 + bob, 40, 32, 6, '#C82829', '#6F1114', 1.8);
      fillRRect(ctx, cx + 28, baseY - 40 + bob, 22, 14, 3, '#CDE8F5', '#4A2511', 1);
      // 车灯
      ctx.fillStyle = '#FFE38A';
      ctx.beginPath();
      ctx.arc(cx + 55, baseY - 22 + bob, 4, 0, Math.PI * 2);
      ctx.fill();
      // 篷布下灯笼串
      for (var l = 0; l < 4; l += 1) {
        ctx.fillStyle = '#FF3B30';
        ctx.beginPath();
        ctx.arc(cx - 52 + l * 19, baseY - 56 + bob + Math.sin(timeSec * 4 + l) * 1.2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawWheel(ctx, cx - 42, baseY - 8, 13);
      drawWheel(ctx, cx + 38, baseY - 8, 13);
    } else if (tier.level === 3) {
      // T3: 红绸双排喜车
      fillRRect(ctx, cx - 72, baseY - 68 + bob, 94, 52, 7, '#C82829', '#F4B942', 2);
      // 敞开货架
      fillRRect(ctx, cx - 64, baseY - 58 + bob, 78, 34, 4, '#591614', '#FFE38A', 1.2);
      for (var r = 0; r < 5; r += 1) {
        fillRRect(ctx, cx - 58 + r * 14, baseY - 44 + bob, 11, 16, 2, r % 2 === 0 ? '#F4B942' : '#E56A2B');
      }
      // 双排红车头 + 大红绣球
      fillRRect(ctx, cx + 20, baseY - 54 + bob, 46, 38, 6, '#B81C20', '#F4B942', 1.8);
      fillRRect(ctx, cx + 34, baseY - 48 + bob, 26, 15, 3, '#FFE8B6', '#6F1114', 1);
      ctx.fillStyle = '#FF3838';
      ctx.beginPath();
      ctx.arc(cx + 66, baseY - 30 + bob, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE38A';
      ctx.beginPath();
      ctx.arc(cx + 66, baseY - 30 + bob, 3, 0, Math.PI * 2);
      ctx.fill();
      drawWheel(ctx, cx - 48, baseY - 8, 13);
      drawWheel(ctx, cx - 12, baseY - 8, 13);
      drawWheel(ctx, cx + 44, baseY - 8, 13);
    } else if (tier.level === 4) {
      // T4: 金匾百摊年货行（国潮木牌楼）
      fillRRect(ctx, cx - 74, baseY - 72, 148, 66, 5, '#7A1A1A', '#F4B942', 2);
      // 飞檐黛瓦屋顶
      ctx.fillStyle = '#3B1914';
      ctx.beginPath();
      ctx.moveTo(cx - 86, baseY - 68);
      ctx.lineTo(cx - 66, baseY - 86);
      ctx.lineTo(cx + 66, baseY - 86);
      ctx.lineTo(cx + 86, baseY - 68);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F4B942';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 鎏金大匾
      fillRRect(ctx, cx - 44, baseY - 78, 88, 18, 4, '#23090A', '#F4B942', 1.8);
      drawTextFit(ctx, '百摊年货行', cx, baseY - 69, 80, 'bold 11px ' + FONT_STACK, '#FFE38A', 'center');
      // 琳琅满目货架与热气
      fillRRect(ctx, cx - 58, baseY - 46, 116, 36, 4, '#FAF3E3', '#C82829', 1.4);
      for (var s = 0; s < 6; s += 1) {
        fillRRect(ctx, cx - 52 + s * 18, baseY - 36, 14, 20, 2, s % 2 === 0 ? '#C82829' : '#F4B942');
      }
      for (var dl = 0; dl < 5; dl += 1) {
        ctx.fillStyle = '#FF2E2E';
        ctx.beginPath();
        ctx.arc(cx - 58 + dl * 29, baseY - 54 + Math.sin(timeSec * 3.8 + dl) * 1.4, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // T5: 县城年货总仓城（双层青瓦金檐大殿 + 冷链月台 + 灯海）
      // 底座青石台阶
      fillRRect(ctx, cx - 84, baseY - 12, 168, 10, 3, '#C7B8A5', '#6B5B4B', 1);
      // 一层宏伟主楼
      fillRRect(ctx, cx - 78, baseY - 62, 156, 52, 4, '#8A1618', '#F4B942', 2);
      // 左侧冷链卸货月台（冰蓝高光标识）
      fillRRect(ctx, cx - 72, baseY - 46, 36, 34, 4, '#2A6B8F', '#A8E0FF', 1.5);
      drawTextFit(ctx, '冷链', cx - 54, baseY - 29, 30, 'bold 10px ' + FONT_STACK, '#E6F7FF', 'center');
      // 中央金拱大门与货山
      fillRRect(ctx, cx - 30, baseY - 50, 100, 38, 4, '#FAF3E3', '#F4B942', 1.5);
      for (var m = 0; m < 5; m += 1) {
        fillRRect(ctx, cx - 24 + m * 18, baseY - 38, 14, 22, 2, m % 3 === 0 ? '#C82829' : (m % 3 === 1 ? '#F4B942' : '#2E7D52'));
      }
      // 二层飞檐重楼
      ctx.fillStyle = '#243C4A';
      ctx.beginPath();
      ctx.moveTo(cx - 88, baseY - 60);
      ctx.lineTo(cx - 66, baseY - 74);
      ctx.lineTo(cx + 66, baseY - 74);
      ctx.lineTo(cx + 88, baseY - 60);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F4B942';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      fillRRect(ctx, cx - 50, baseY - 94, 100, 22, 4, '#6F1114', '#F4B942', 1.8);
      ctx.fillStyle = '#243C4A';
      ctx.beginPath();
      ctx.moveTo(cx - 60, baseY - 92);
      ctx.lineTo(cx, baseY - 106);
      ctx.lineTo(cx + 60, baseY - 92);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFE38A';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 鎏金总仓大匾
      fillRRect(ctx, cx - 44, baseY - 89, 88, 16, 3, '#23090A', '#FFE38A', 1.6);
      drawTextFit(ctx, '年货总仓城', cx, baseY - 81, 80, 'bold 11px ' + FONT_STACK, '#FFE38A', 'center');

      // 迎春灯海
      for (var fl = 0; fl < 6; fl += 1) {
        ctx.fillStyle = '#FF3333';
        ctx.beginPath();
        ctx.arc(cx - 66 + fl * 26, baseY - 56 + Math.sin(timeSec * 4.2 + fl) * 1.5, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 升腾的热气蒸汽粒子（腊月烟火感）
    ctx.fillStyle = 'rgba(255, 245, 225, 0.28)';
    for (var stp = 0; stp < 4; stp += 1) {
      var phase = (timeSec * 0.65 + stp * 0.25) % 1;
      var px = cx - 30 + stp * 24 + Math.sin(timeSec * 2 + stp) * 5;
      var py = baseY - 54 - phase * 26;
      ctx.beginPath();
      ctx.arc(px, py, 4 + phase * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawWheel(ctx, x, y, r) {
    ctx.fillStyle = '#241812';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E8D0A8';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C82829';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── 全局国潮背景 ──────────────────────────────────────────────────────────
  function drawBackdrop(ctx, w, h, timeSec) {
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5E1115');
    grad.addColorStop(0.35, '#3E0B0E');
    grad.addColorStop(1, '#1C0607');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 顶部喜庆灯笼绳（位于安全区上方作纯装饰，不可交互）
    ctx.strokeStyle = 'rgba(244, 185, 66, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.quadraticCurveTo(w * 0.5, 76, w, 56);
    ctx.stroke();

    for (var i = 0; i < 5; i += 1) {
      var lx = w * (0.14 + i * 0.18);
      var ly = 66 + Math.sin(i * 0.78) * 6 + Math.sin(timeSec * 2.4 + i) * 1.6;
      ctx.fillStyle = '#E02424';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 8, 8, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F4B942';
      ctx.fillRect(lx - 3, ly + 1, 6, 2);
      ctx.fillRect(lx - 3, ly + 14, 6, 2);
    }

    // 轻雪微粒氛围
    ctx.fillStyle = 'rgba(255, 240, 210, 0.16)';
    for (var s = 0; s < 14; s += 1) {
      var sx = ((s * 73 + timeSec * 12) % (w + 20)) - 10;
      var sy = ((s * 97 + timeSec * (18 + (s % 4) * 6)) % h);
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5 + (s % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ── 顶部双行四维状态 HUD ──────────────────────────────────────────────────
  function drawHud(ctx, layout, st) {
    var r = layout.hudRect;
    fillRRect(ctx, r.x, r.y, r.w, r.h, 12, 'rgba(38, 10, 11, 0.90)', '#F4B942', 1.6);

    var meta = AIGCUtils.Config.getDayMeta(st.day);
    // 第1行：日程 + 特色集日标 + 图鉴 + 声音
    fillRRect(ctx, r.x + 6, r.y + 5, 116, 26, 7, '#B81E22', '#FFE38A', 1);
    drawTextFit(ctx, '第' + st.day + '/25天 · ' + meta.lunar, r.x + 64, r.y + 18, 108, 'bold 11.5px ' + FONT_STACK, '#FFF5DF', 'center');

    var tagBg = meta.isBossDay ? '#D93829' : (meta.isBigFair || meta.isEveRush ? '#D48A18' : '#4A2511');
    var tagW = Math.max(82, layout.codexBtn.x - (r.x + 128) - 6);
    fillRRect(ctx, r.x + 128, r.y + 5, tagW, 26, 7, tagBg, 'rgba(255,227,138,0.55)', 1);
    drawTextFit(ctx, meta.isBossDay ? ('D' + st.day + '生死考·' + meta.tag.slice(0, 4)) : meta.tag, r.x + 128 + tagW * 0.5, r.y + 18, tagW - 8, 'bold 11px ' + FONT_STACK, '#FFE8B0', 'center');

    // 图鉴成就按钮
    fillRRect(ctx, layout.codexBtn.x, layout.codexBtn.y, layout.codexBtn.w, layout.codexBtn.h, 7, '#5B2B17', '#F4B942', 1.2);
    drawTextFit(ctx, '图鉴', layout.codexBtn.x + layout.codexBtn.w * 0.5, layout.codexBtn.y + 13, 42, 'bold 11.5px ' + FONT_STACK, '#FFE38A', 'center');

    // 音效按钮
    var muted = AIGCUtils.Audio && AIGCUtils.Audio.isMuted();
    fillRRect(ctx, layout.soundBtn.x, layout.soundBtn.y, layout.soundBtn.w, layout.soundBtn.h, 7, muted ? '#3A1E1B' : '#5B2B17', '#F4B942', 1.2);
    drawTextFit(ctx, muted ? '静' : '音', layout.soundBtn.x + layout.soundBtn.w * 0.5, layout.soundBtn.y + 13, 24, 'bold 12px ' + FONT_STACK, muted ? '#B99A88' : '#FFE38A', 'center');

    // 第2行：四维核心指标（资金 × 鲜度 × 口碑 × 精力）
    var y2 = r.y + 36;
    var h2 = 28;
    var gap = 5;
    var colW = Math.floor((r.w - 12 - gap * 3) / 4);
    var avgFresh = AIGCUtils.Game.getAverageFreshness(st);

    var metrics = [
      { label: '银元', val: Math.round(st.silver), color: '#FFE38A', warn: st.silver < 150 },
      { label: '鲜度', val: avgFresh + '%', color: avgFresh >= 75 ? '#58D68D' : (avgFresh >= 45 ? '#F4B942' : '#FF5A4E'), warn: avgFresh < 50 },
      { label: '口碑', val: Math.round(st.reputation), color: st.reputation >= 65 ? '#FFB74D' : (st.reputation >= 35 ? '#FAF3E3' : '#FF5A4E'), warn: st.reputation < 30 },
      { label: '精力', val: Math.round(st.stamina), color: st.stamina >= 50 ? '#67D5B5' : (st.stamina >= 25 ? '#F4B942' : '#FF5A4E'), warn: st.stamina < 25 }
    ];

    for (var i = 0; i < 4; i += 1) {
      var mx = r.x + 6 + i * (colW + gap);
      var m = metrics[i];
      fillRRect(ctx, mx, y2, colW, h2, 7, m.warn ? 'rgba(180, 32, 24, 0.52)' : 'rgba(92, 42, 22, 0.56)', m.warn ? '#FF6B5A' : 'rgba(244,185,66,0.35)', 1);
      drawTextFit(ctx, m.label, mx + 6, y2 + 14, colW * 0.42, 'bold 10.5px ' + FONT_STACK, '#E5C69B', 'left');
      drawTextFit(ctx, m.val, mx + colW - 6, y2 + 14, colW * 0.56, 'bold 13px ' + FONT_STACK, m.color, 'right');
    }
  }

  // ── 5 阶店铺主舞台 + 首单快赚按钮 + 风声情报条 ───────────────────────────
  function drawFairStage(ctx, layout, st, timeSec) {
    var sr = layout.stageRect;
    ctx.save();
    rrect(ctx, sr.x, sr.y, sr.w, sr.h, 12);
    ctx.clip();

    // 腊月暖阳渐变背景
    var sky = ctx.createLinearGradient(sr.x, sr.y, sr.x, sr.y + sr.h);
    if (st.day === 10) {
      sky.addColorStop(0, '#5A7B99');
      sky.addColorStop(0.65, '#89A3B8');
      sky.addColorStop(1, '#3D2620');
    } else {
      sky.addColorStop(0, '#F5B55D');
      sky.addColorStop(0.55, '#D46C34');
      sky.addColorStop(1, '#5A2116');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(sr.x, sr.y, sr.w, sr.h);

    // 远山与地平线
    ctx.fillStyle = 'rgba(104, 38, 22, 0.45)';
    ctx.beginPath();
    ctx.moveTo(sr.x, sr.y + sr.h - 24);
    ctx.quadraticCurveTo(sr.x + sr.w * 0.28, sr.y + sr.h - 72, sr.x + sr.w * 0.58, sr.y + sr.h - 38);
    ctx.quadraticCurveTo(sr.x + sr.w * 0.82, sr.y + sr.h - 68, sr.x + sr.w, sr.y + sr.h - 32);
    ctx.lineTo(sr.x + sr.w, sr.y + sr.h);
    ctx.lineTo(sr.x, sr.y + sr.h);
    ctx.closePath();
    ctx.fill();

    // 地面土路
    ctx.fillStyle = '#5C2C18';
    ctx.fillRect(sr.x, sr.y + sr.h - 36, sr.w, 36);

    // 排队赶集小人剪影（随口碑和叫卖状态增加热闹感）
    var crowdCount = st.phase === 'selling' ? 6 : Math.min(5, 2 + Math.floor(st.reputation / 28));
    for (var c = 0; c < crowdCount; c += 1) {
      var walk = st.phase === 'selling' ? Math.sin(timeSec * 8 + c * 1.4) * 5 : Math.sin(timeSec * 2.2 + c) * 2;
      var cxp = sr.x + sr.w * 0.64 + c * 18 + walk;
      var cyp = sr.y + sr.h - 38;
      ctx.fillStyle = c % 2 === 0 ? '#C83E2B' : '#3B6E8C';
      fillRRect(ctx, cxp - 4, cyp - 12, 8, 12, 3, c % 2 === 0 ? '#C83E2B' : '#3B6E8C');
      ctx.fillStyle = '#F5CBA7';
      ctx.beginPath();
      ctx.arc(cxp, cyp - 16, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5 阶店铺建筑/货车
    var tier = AIGCUtils.Game.getTierForTurnover(st.totalTurnover);
    drawShopTier(ctx, tier, sr.x, sr.y, sr.w, sr.h, timeSec);

    // 右上角：阶位牌 + 累计总营业额 + 下一阶进度条
    var badgeW = Math.min(168, Math.round(sr.w * 0.45));
    var bx = sr.x + sr.w - badgeW - 8;
    var by = sr.y + 7;
    fillRRect(ctx, bx, by, badgeW, 22, 6, 'rgba(42, 14, 11, 0.85)', '#F4B942', 1.1);
    drawTextFit(ctx, 'T' + tier.level + ' · ' + tier.name, bx + badgeW * 0.5, by + 11, badgeW - 10, 'bold 11px ' + FONT_STACK, '#FFE38A', 'center');

    var nextTier = AIGCUtils.Game.getNextTier(tier.level);
    var pBarY = by + 26;
    fillRRect(ctx, bx, pBarY, badgeW, 8, 4, 'rgba(35, 9, 10, 0.65)');
    var ratio = nextTier
      ? Math.max(0.05, Math.min(1, (st.totalTurnover - tier.unlockTurnover) / Math.max(1, nextTier.unlockTurnover - tier.unlockTurnover)))
      : 1;
    fillRRect(ctx, bx, pBarY, Math.round(badgeW * ratio), 8, 4, '#F4B942');

    var turnTxt = '流水 ' + Math.round(st.totalTurnover) + (nextTier ? (' / ' + nextTier.unlockTurnover) : ' (满阶)');
    drawTextFit(ctx, turnTxt, bx + badgeW * 0.5, pBarY + 16, badgeW, 'bold 10.5px ' + FONT_STACK, '#FFF5DF', 'center');

    // 开局 15 秒瞬爽首单按钮（第 1 天未完成首单时高亮脉动！）
    if (st.phase === 'market' && !st.firstSaleDone) {
      var pulse = 1 + Math.sin(timeSec * 6.5) * 0.03;
      var fbW = badgeW;
      var fbH = 28;
      var fbX = bx;
      var fbY = pBarY + 26;
      var fbRect = { x: fbX, y: fbY, w: fbW, h: fbH };
      _modalRects.firstSaleBtn = fbRect;
      ctx.save();
      ctx.translate(fbX + fbW * 0.5, fbY + fbH * 0.5);
      ctx.scale(pulse, pulse);
      ctx.translate(-(fbX + fbW * 0.5), -(fbY + fbH * 0.5));
      fillRRect(ctx, fbX, fbY, fbW, fbH, 8, '#D92626', '#FFE38A', 1.8);
      drawTextFit(ctx, '熟客急买! 点此收 +220', fbX + fbW * 0.5, fbY + fbH * 0.5, fbW - 10, 'bold 11.5px ' + FONT_STACK, '#FFE8A3', 'center');
      ctx.restore();
    } else if (st.shortcutPromptShown && !AIGCUtils.Platform.isShortcutInstalled() && st.phase === 'market') {
      // 升阶后桌面快捷浮条
      var sbRect = { x: bx, y: pBarY + 26, w: badgeW, h: 24 };
      _modalRects.quickShortcutBtn = sbRect;
      fillRRect(ctx, sbRect.x, sbRect.y, sbRect.w, sbRect.h, 6, 'rgba(46, 125, 82, 0.92)', '#FFE38A', 1);
      drawTextFit(ctx, '+ 添桌面次日领320银元', sbRect.x + sbRect.w * 0.5, sbRect.y + 12, sbRect.w - 8, 'bold 10.5px ' + FONT_STACK, '#FFF8E8', 'center');
    }

    // 底部情报风声滚动条
    var stripH = 24;
    var stripY = sr.y + sr.h - stripH;
    ctx.fillStyle = 'rgba(28, 7, 8, 0.88)';
    ctx.fillRect(sr.x, stripY, sr.w, stripH);
    var nextExamDay = Math.ceil(st.day / 5) * 5;
    var examHint = nextExamDay === st.day ? ('【今迎D' + st.day + '生死考】') : ('距D' + nextExamDay + '考' + (nextExamDay - st.day) + '天 · ');
    var rumorTxt = examHint + (st.rumor ? (st.rumor.speaker + '：' + st.rumor.text) : '今日行情平稳，低买高卖！');
    drawTextFit(ctx, rumorTxt, sr.x + 8, stripY + 12, sr.w - 16, 'bold 10.8px ' + FONT_STACK, '#FFE38A', 'left');

    ctx.restore();
    rrect(ctx, sr.x, sr.y, sr.w, sr.h, 12);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#F4B942';
    ctx.stroke();

    // 升阶喜报横幅
    if (st.tierUpBanner) {
      var bannerW = sr.w - 24;
      var bannerX = sr.x + 12;
      var bannerY = sr.y + 8;
      fillRRect(ctx, bannerX, bannerY, bannerW, 30, 8, '#C82829', '#FFE38A', 2);
      drawTextFit(ctx, '喜迎升阶 T' + st.tierUpBanner.level + '【' + st.tierUpBanner.name + '】货箱' + st.tierUpBanner.capacity, bannerX + bannerW * 0.5, bannerY + 15, bannerW - 12, 'bold 12px ' + FONT_STACK, '#FFE8A3', 'center');
    }
  }

  // ── 市场交易盘：工具栏 + 2x4 八种特色年货网格 ────────────────────────────
  function drawMarketBoard(ctx, layout, st, timeSec) {
    var cap = AIGCUtils.Game.getMaxCapacity(st);
    var curQty = AIGCUtils.Game.getInventoryCount(st.inventory);

    // 货箱容量牌
    fillRRect(ctx, layout.utilCargoRect.x, layout.utilCargoRect.y, layout.utilCargoRect.w, layout.utilCargoRect.h, 7, '#3D1412', '#F4B942', 1.2);
    drawTextFit(ctx, '货箱 ' + curQty + '/' + cap, layout.utilCargoRect.x + layout.utilCargoRect.w * 0.5, layout.utilCargoRect.y + 15, layout.utilCargoRect.w - 8, 'bold 11.5px ' + FONT_STACK, '#FFE38A', 'center');

    // 激励点 1：包打听内幕
    withButtonBounce(ctx, layout.utilTipBtn, 'insider_tip', function () {
      var revealed = st.insiderRevealed;
      fillRRect(ctx, layout.utilTipBtn.x, layout.utilTipBtn.y, layout.utilTipBtn.w, layout.utilTipBtn.h, 7, revealed ? '#2E7D52' : '#D98E1F', '#FFE38A', 1.2);
      drawTextFit(ctx, revealed ? '已标明日双暴涨' : '▶ 包打听内幕', layout.utilTipBtn.x + layout.utilTipBtn.w * 0.5, layout.utilTipBtn.y + 15, layout.utilTipBtn.w - 8, 'bold 11px ' + FONT_STACK, '#FFF8EB', 'center');
    });

    // 激励点 2：喜宴包场清货
    withButtonBounce(ctx, layout.utilClearBtn, 'banquet_clear', function () {
      var canClear = curQty > 0 && !st.banquetUsedToday;
      fillRRect(ctx, layout.utilClearBtn.x, layout.utilClearBtn.y, layout.utilClearBtn.w, layout.utilClearBtn.h, 7, canClear ? '#C82829' : '#57332C', canClear ? '#FFE38A' : '#8A6356', 1.2);
      drawTextFit(ctx, st.banquetUsedToday ? '今日已包场' : '▶ 喜宴包场清货', layout.utilClearBtn.x + layout.utilClearBtn.w * 0.5, layout.utilClearBtn.y + 15, layout.utilClearBtn.w - 8, 'bold 11px ' + FONT_STACK, canClear ? '#FFF8EB' : '#C9AE9E', 'center');
    });

    // 8 张年货卡片
    var goods = AIGCUtils.Config.GOODS;
    for (var i = 0; i < goods.length; i += 1) {
      var g = goods[i];
      var c = layout.goodsCards[i];
      if (!c) continue;
      var owned = st.inventory[g.id] || 0;
      var buyPrice = AIGCUtils.Game.getBuyPrice(g.id);
      var sellPrice = st.prices[g.id] || g.basePrice;
      var trend = st.trends[g.id] || 'flat';
      var fresh = typeof st.freshness[g.id] === 'number' ? st.freshness[g.id] : 100;
      var isTomorrowSurge = st.insiderRevealed && st.tomorrowSurgeIds && st.tomorrowSurgeIds.indexOf(g.id) >= 0;

      var borderColor = isTomorrowSurge ? '#FF9F2E' : (trend === 'surge' ? '#D92323' : (trend === 'dip' ? '#2E7D52' : '#D4B68C'));
      var borderW = isTomorrowSurge ? 2.2 : (trend === 'surge' || trend === 'dip' ? 1.8 : 1.1);
      fillRRect(ctx, c.x, c.y, c.w, c.h, 9, '#FAF3E3', borderColor, borderW);

      // 左侧年货图标
      var iconR = Math.min(17, Math.floor((c.h - c.buyBtn.h) * 0.36));
      var iconCx = c.x + 6 + iconR;
      var iconCy = c.y + Math.floor((c.buyBtn.y - c.y) * 0.52);
      drawGoodIcon(ctx, g, iconCx, iconCy, iconR);

      // 持有数量角标
      if (owned > 0) {
        fillRRect(ctx, c.x + 3, c.y + 3, 30, 14, 4, '#3B180C', '#F4B942', 0.9);
        drawTextFit(ctx, '存' + owned, c.x + 18, c.y + 10, 26, 'bold 9.5px ' + FONT_STACK, '#FFE38A', 'center');
      }

      // 货名与价格
      var tx = iconCx + iconR + 6;
      var rightW = c.x + c.w - tx - 4;
      drawTextFit(ctx, g.name, tx, c.y + 14, rightW * 0.62, 'bold 12px ' + FONT_STACK, '#33160A', 'left');

      // 行情/明日内幕角标
      if (isTomorrowSurge) {
        var glowA = 0.78 + Math.sin(timeSec * 7) * 0.2;
        fillRRect(ctx, c.x + c.w - 50, c.y + 5, 46, 15, 4, 'rgba(217, 112, 16, ' + glowA.toFixed(2) + ')');
        drawTextFit(ctx, '明涨300%', c.x + c.w - 27, c.y + 12.5, 44, 'bold 9px ' + FONT_STACK, '#FFF', 'center');
      } else if (trend === 'surge') {
        fillRRect(ctx, c.x + c.w - 42, c.y + 5, 38, 15, 4, '#C82829');
        drawTextFit(ctx, '↑暴涨', c.x + c.w - 23, c.y + 12.5, 34, 'bold 9.5px ' + FONT_STACK, '#FFE8A3', 'center');
      } else if (trend === 'dip') {
        fillRRect(ctx, c.x + c.w - 42, c.y + 5, 38, 15, 4, '#2E7D52');
        drawTextFit(ctx, '↓抄底', c.x + c.w - 23, c.y + 12.5, 34, 'bold 9.5px ' + FONT_STACK, '#FFF', 'center');
      } else if (g.decayPerDay >= 15) {
        drawTextFit(ctx, owned > 0 ? ('鲜' + fresh + '%') : '鲜货', c.x + c.w - 5, c.y + 13, 36, 'bold 9.5px ' + FONT_STACK, fresh < 55 ? '#D93829' : '#2E7D52', 'right');
      }

      // 价格（若老周88折生效标绿）
      var priceStr = buyPrice + '银元' + (st.storyFlags && st.storyFlags.discountActive ? '折' : '');
      drawTextFit(ctx, priceStr, tx, c.y + 31, rightW, 'bold 12.5px ' + FONT_STACK, trend === 'surge' ? '#C82829' : '#6F1114', 'left');
      if (owned > 0 && sellPrice !== buyPrice) {
        drawTextFit(ctx, '卖' + sellPrice, c.x + c.w - 5, c.y + 31, 44, 'bold 9.5px ' + FONT_STACK, '#7A5238', 'right');
      }

      // 底部三键：卖 / 买1 / 满仓
      var canSell = owned > 0;
      var canBuy = st.silver >= buyPrice && curQty < cap;

      withButtonBounce(ctx, c.sellBtn, 'sell_' + g.id, function () {
        fillRRect(ctx, c.sellBtn.x, c.sellBtn.y, c.sellBtn.w, c.sellBtn.h, 5, canSell ? '#D96B27' : '#DFD2BE');
        drawTextFit(ctx, '全卖', c.sellBtn.x + c.sellBtn.w * 0.5, c.sellBtn.y + c.sellBtn.h * 0.5, c.sellBtn.w - 4, 'bold 10.5px ' + FONT_STACK, canSell ? '#FFF' : '#9C8B7A', 'center');
      });

      withButtonBounce(ctx, c.buyBtn, 'buy_' + g.id, function () {
        fillRRect(ctx, c.buyBtn.x, c.buyBtn.y, c.buyBtn.w, c.buyBtn.h, 5, canBuy ? '#2E7D52' : '#DFD2BE');
        drawTextFit(ctx, '囤1', c.buyBtn.x + c.buyBtn.w * 0.5, c.buyBtn.y + c.buyBtn.h * 0.5, c.buyBtn.w - 4, 'bold 10.5px ' + FONT_STACK, canBuy ? '#FFF' : '#9C8B7A', 'center');
      });

      withButtonBounce(ctx, c.maxBtn, 'max_' + g.id, function () {
        fillRRect(ctx, c.maxBtn.x, c.maxBtn.y, c.maxBtn.w, c.maxBtn.h, 5, canBuy ? '#C82829' : '#DFD2BE');
        drawTextFit(ctx, '满仓', c.maxBtn.x + c.maxBtn.w * 0.5, c.maxBtn.y + c.maxBtn.h * 0.5, c.maxBtn.w - 4, 'bold 10.5px ' + FONT_STACK, canBuy ? '#FFF' : '#9C8B7A', 'center');
      });
    }
  }

  // ── 选址摆摊界面（4 个差异化集市摊位 + 网红直播带集） ────────────────────
  function drawSpotBoard(ctx, layout, st) {
    var spots = AIGCUtils.Config.SPOTS;
    for (var s = 0; s < spots.length; s += 1) {
      var sp = spots[s];
      var r = layout.spotCards[s];
      var unlocked = AIGCUtils.Game.isSpotUnlocked(sp, st);
      var selected = st.selectedSpotId === sp.id;
      var effFee = st.influencerBoosted ? 0 : sp.fee;

      withButtonBounce(ctx, r, 'spot_' + sp.id, function () {
        fillRRect(
          ctx, r.x, r.y, r.w, r.h, 10,
          !unlocked ? '#E5DAC8' : (selected ? '#FFF7E0' : '#F4E8D2'),
          selected ? '#C82829' : '#B58F68',
          selected ? 2.4 : 1.2
        );
        // 左侧色条
        fillRRect(ctx, r.x + 5, r.y + 7, 5, r.h - 14, 3, unlocked ? sp.color : '#8E8075');

        drawTextFit(ctx, sp.name, r.x + 17, r.y + 18, r.w * 0.48, 'bold 13.5px ' + FONT_STACK, unlocked ? '#33160A' : '#7A6B60', 'left');

        // 右上角标签
        var badgeTxt = !unlocked ? ('需T' + sp.unlockTier + '或口碑' + sp.unlockRep) : sp.tag;
        var bW = !unlocked ? 104 : 88;
        fillRRect(ctx, r.x + r.w - bW - 8, r.y + 7, bW, 20, 6, unlocked ? sp.color : '#7A6B60');
        drawTextFit(ctx, badgeTxt, r.x + r.w - bW * 0.5 - 8, r.y + 17, bW - 6, 'bold 10px ' + FONT_STACK, '#FFF', 'center');

        // 描述 + 摊位费/精力消耗
        drawTextFit(ctx, sp.desc, r.x + 17, r.y + r.h - 27, r.w - 30, '11px ' + FONT_STACK, '#6B4830', 'left');
        var feeTxt = effFee === 0 ? '免摊位费' : ('摊位费 ' + effFee + '银元');
        var infoLine = feeTxt + ' · 精力-' + sp.staminaCost + ' · 客流×' + sp.traffic.toFixed(1);
        drawTextFit(ctx, infoLine, r.x + 17, r.y + r.h - 11, r.w - 92, 'bold 10.5px ' + FONT_STACK, effFee === 0 ? '#2E7D52' : '#A63A1F', 'left');
        if (selected && unlocked) {
          drawTextFit(ctx, '✓ 已选定', r.x + r.w - 10, r.y + r.h - 11, 64, 'bold 11px ' + FONT_STACK, '#C82829', 'right');
        }
      });
    }

    // 激励点 3：返乡网红直播带集
    withButtonBounce(ctx, layout.influencerBtn, 'influencer_boost', function () {
      var b = layout.influencerBtn;
      var active = st.influencerBoosted;
      fillRRect(ctx, b.x, b.y, b.w, b.h, 10, active ? '#2E7D52' : '#B82068', '#FFE38A', 1.8);
      drawTextFit(
        ctx,
        active ? '网红小美已开播：今日客流×3 · 售价+35% · 免摊费！' : '▶ 返乡网红直播带集（今日客流×3 且免摊位费！）',
        b.x + b.w * 0.5,
        b.y + b.h * 0.5,
        b.w - 16,
        'bold 12.5px ' + FONT_STACK,
        '#FFF8EB',
        'center'
      );
    });
  }

  // ── 叫卖成交动态界面 ──────────────────────────────────────────────────────
  function drawSellingBoard(ctx, layout, st, timeSec) {
    var r = layout.boardRect;
    var sim = st.sellingSim;
    fillRRect(ctx, r.x, r.y, r.w, r.h, 12, '#FAF3E3', '#F4B942', 2);
    if (!sim) return;

    drawTextFit(ctx, '【' + sim.spot.name + '】热火朝天开摊叫卖中！', r.x + r.w * 0.5, r.y + 22, r.w - 20, 'bold 15px ' + FONT_STACK, '#B81E22', 'center');

    // 进度条
    var elapsed = nowMs() - sim.startedAt;
    var pct = Math.max(0.05, Math.min(1, elapsed / sim.durationMs));
    fillRRect(ctx, r.x + 18, r.y + 40, r.w - 36, 12, 6, '#E6D4B8');
    fillRRect(ctx, r.x + 18, r.y + 40, Math.round((r.w - 36) * pct), 12, 6, '#C82829');

    // 点击吆喝提示胶囊
    var pulse = 0.88 + Math.sin(timeSec * 8) * 0.12;
    fillRRect(ctx, r.x + 28, r.y + 62, r.w - 56, 30, 8, 'rgba(217, 138, 24, ' + pulse.toFixed(2) + ')', '#7C4523', 1.2);
    drawTextFit(ctx, '点击屏幕大声吆喝拉客！（已吆喝 ' + sim.hawkClicks + '/6  +' + sim.hawkBonus + '银元）', r.x + r.w * 0.5, r.y + 77, r.w - 68, 'bold 11.5px ' + FONT_STACK, '#FFF', 'center');

    // 实时流水明细
    var rowY = r.y + 106;
    var maxShow = Math.min(sim.salesLog.length, 6);
    for (var i = 0; i < maxShow; i += 1) {
      var item = sim.salesLog[i];
      var revealed = i < sim.shownCount;
      fillRRect(ctx, r.x + 14, rowY + i * 32, r.w - 28, 26, 6, revealed ? '#FFF7E5' : '#EDE2CE', revealed ? '#D99F45' : '#D0C0A8', 1);
      drawTextFit(ctx, item.name + ' ×' + item.qty + item.unit + (item.isFav ? ' ★热销' : ''), r.x + 24, rowY + i * 32 + 13, r.w * 0.58, 'bold 12px ' + FONT_STACK, '#33160A', 'left');
      drawTextFit(ctx, revealed ? ('+' + item.revenue + ' 银元') : '称重中...', r.x + r.w - 24, rowY + i * 32 + 13, 100, 'bold 12.5px ' + FONT_STACK, revealed ? '#C82829' : '#9C8A78', 'right');
    }
  }

  // ── 底部主按钮栏 ──────────────────────────────────────────────────────────
  function drawBottomBar(ctx, layout, st) {
    if (st.phase === 'market') {
      withButtonBounce(ctx, layout.ctaLeftRect, 'open_upgrades', function () {
        var r = layout.ctaLeftRect;
        fillRRect(ctx, r.x, r.y, r.w, r.h, 11, '#5A2A15', '#F4B942', 1.6);
        drawTextFit(ctx, '帮工/升级', r.x + r.w * 0.5, r.y + r.h * 0.5, r.w - 8, 'bold 13px ' + FONT_STACK, '#FFE38A', 'center');
      });
      withButtonBounce(ctx, layout.ctaRightRect, 'go_spot', function () {
        var r = layout.ctaRightRect;
        var qty = AIGCUtils.Game.getInventoryCount(st.inventory);
        fillRRect(ctx, r.x, r.y, r.w, r.h, 11, '#C82829', '#FFE38A', 2);
        drawTextFit(ctx, '装车去选址摆摊（已囤 ' + qty + ' 件）→', r.x + r.w * 0.5, r.y + r.h * 0.5, r.w - 14, 'bold 14.5px ' + FONT_STACK, '#FFF8E8', 'center');
      });
    } else if (st.phase === 'spot') {
      withButtonBounce(ctx, layout.ctaLeftRect, 'back_market', function () {
        var r = layout.ctaLeftRect;
        fillRRect(ctx, r.x, r.y, r.w, r.h, 11, '#5A2A15', '#F4B942', 1.5);
        drawTextFit(ctx, '← 回去调货', r.x + r.w * 0.5, r.y + r.h * 0.5, r.w - 10, 'bold 13px ' + FONT_STACK, '#FFE38A', 'center');
      });
      withButtonBounce(ctx, layout.ctaRightRect, 'start_sell', function () {
        var r = layout.ctaRightRect;
        fillRRect(ctx, r.x, r.y, r.w, r.h, 11, '#C82829', '#FFE38A', 2);
        drawTextFit(ctx, '鸣锣开摊 · 收割大集！', r.x + r.w * 0.5, r.y + r.h * 0.5, r.w - 14, 'bold 15px ' + FONT_STACK, '#FFF8E8', 'center');
      });
    } else if (st.phase === 'selling') {
      var cr = layout.ctaRect;
      fillRRect(ctx, cr.x, cr.y, cr.w, cr.h, 11, '#6F1114', '#F4B942', 1.6);
      drawTextFit(ctx, '跳过叫卖动画 · 直接看今日奇遇与账本 →', cr.x + cr.w * 0.5, cr.y + cr.h * 0.5, cr.w - 20, 'bold 13.5px ' + FONT_STACK, '#FFE38A', 'center');
    }
  }

  // ── 剧情暗线 / 行业事件 / 5日生死考 统一高精弹窗（带情绪头像 + 因果标签） ─
  function drawNarrativeModal(ctx, layout, st) {
    var node = st.activeNode;
    if (!node) return;
    ctx.fillStyle = 'rgba(18, 4, 5, 0.74)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var mw = layout.modalW;
    var mx = layout.modalX;
    var opts = node.options || [];
    var isBoss = st.phase === 'exam';
    var isStory = st.phase === 'story';

    var descFont = '12.5px ' + FONT_STACK;
    var descLines = wrapLines(ctx, node.desc, mw - 32, descFont, 5);
    var optH = opts.length >= 3 ? 62 : 70;
    var optGap = 8;
    var mh = 112 + descLines.length * 19 + opts.length * (optH + optGap) + 14;
    var maxAllowedH = layout.bottomLimit - layout.topY - 8;
    mh = Math.min(mh, maxAllowedH);
    var my = Math.max(layout.topY + 4, Math.round(layout.modalCenterY - mh * 0.5));

    // 主卡片
    fillRRect(ctx, mx, my, mw, mh, 14, '#FAF3E3', isBoss ? '#D92626' : '#F4B942', isBoss ? 2.8 : 2.2);

    // 顶部缎带头
    var headerBg = isBoss ? '#B81C20' : (isStory ? '#7A1B32' : '#8C2D19');
    fillRRect(ctx, mx + 2, my + 2, mw - 4, 30, 11, headerBg);
    var badgeText = node.badge || (isBoss ? '五日生死大考' : (isStory ? '跨天回旋镖剧情' : '大集市井奇遇'));
    drawTextFit(ctx, badgeText, mx + mw * 0.5, my + 17, mw - 20, 'bold 12px ' + FONT_STACK, '#FFE8A3', 'center');

    // 人物情绪头像 + 标题 + 说话人
    var avR = 26;
    drawAvatarBadge(ctx, node.avatar || 'auntie', node.mood || 'happy', mx + 16 + avR, my + 40 + avR, avR);
    drawTextFit(ctx, node.title, mx + 76, my + 54, mw - 90, 'bold 14.5px ' + FONT_STACK, '#33160A', 'left');
    drawTextFit(ctx, '【' + (node.speaker || '集市乡亲') + '】', mx + 76, my + 75, mw - 90, 'bold 11.5px ' + FONT_STACK, '#A63A1F', 'left');

    // 正文（严格测宽自动换行）
    var dy = my + 104;
    for (var l = 0; l < descLines.length; l += 1) {
      drawTextFit(ctx, descLines[l], mx + 16, dy + l * 19, mw - 32, descFont, '#3D2011', 'left');
    }

    // 选项按钮（含清晰因果预览标签）
    var oy = dy + descLines.length * 19 + 8;
    _modalRects.optionBtns = [];
    for (var i = 0; i < opts.length; i += 1) {
      var opt = opts[i];
      var rect = { x: mx + 14, y: oy + i * (optH + optGap), w: mw - 28, h: optH };
      _modalRects.optionBtns.push(rect);

      (function (idx, rct, op) {
        withButtonBounce(ctx, rct, 'opt_' + idx, function () {
          var bg = idx === 0 ? '#FFF4D8' : '#F4E8D4';
          var bd = idx === 0 ? '#C82829' : '#B88D5A';
          fillRRect(ctx, rct.x, rct.y, rct.w, rct.h, 10, bg, bd, idx === 0 ? 2 : 1.3);

          var labelLines = wrapLines(ctx, (idx === 0 ? '① ' : (idx === 1 ? '② ' : '③ ')) + op.label, rct.w - 18, 'bold 12px ' + FONT_STACK, 2);
          for (var ll = 0; ll < labelLines.length; ll += 1) {
            drawTextFit(ctx, labelLines[ll], rct.x + 10, rct.y + 15 + ll * 16, rct.w - 18, 'bold 12px ' + FONT_STACK, '#33160A', 'left');
          }

          // 因果预览小徽章
          var tags = op.tags || [];
          var tx = rct.x + 10;
          var ty = rct.y + rct.h - 19;
          for (var t = 0; t < tags.length; t += 1) {
            var tg = tags[t];
            var isNeg = tg.indexOf('-') >= 0 || tg.indexOf('损') >= 0 || tg.indexOf('隐患') >= 0;
            var isStoryTag = tg.indexOf('人情') >= 0 || tg.indexOf('神话') >= 0 || tg.indexOf('线') >= 0 || tg.indexOf('同盟') >= 0 || tg.indexOf('大王') >= 0;
            var tBg = isStoryTag ? '#6F1114' : (isNeg ? '#B8332A' : '#2E7D52');
            ctx.font = 'bold 9.5px ' + FONT_STACK;
            var tw = Math.min(115, Math.ceil(ctx.measureText(tg).width) + 12);
            if (tx + tw > rct.x + rct.w - 6) break;
            fillRRect(ctx, tx, ty, tw, 15, 4, tBg);
            drawTextFit(ctx, tg, tx + tw * 0.5, ty + 7.5, tw - 4, 'bold 9.5px ' + FONT_STACK, '#FFF', 'center');
            tx += tw + 5;
          }
        });
      })(i, rect, opt);
    }
  }

  // ── 日终收摊账本弹窗（含 0.8s 延迟防误触 + 激励点 4 双倍结算） ────────────
  function drawDaySummaryModal(ctx, layout, st) {
    var sum = st.daySummary;
    if (!sum) return;
    ctx.fillStyle = 'rgba(18, 4, 5, 0.74)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var mw = layout.modalW;
    var mx = layout.modalX;
    var showDouble = sum.isHighlight && !sum.doubled;
    var mh = showDouble ? 360 : 308;
    var my = Math.max(layout.topY + 8, Math.round(layout.modalCenterY - mh * 0.5));

    fillRRect(ctx, mx, my, mw, mh, 14, '#FAF3E3', '#F4B942', 2.4);
    fillRRect(ctx, mx + 2, my + 2, mw - 4, 34, 11, '#B81E22');
    drawTextFit(ctx, '第 ' + sum.day + ' 天收摊账本 · ' + sum.lunar, mx + mw * 0.5, my + 19, mw - 20, 'bold 14px ' + FONT_STACK, '#FFE8A3', 'center');

    // 今日总营收大字
    drawTextFit(ctx, '今日进账总计', mx + mw * 0.5, my + 56, mw - 20, 'bold 12px ' + FONT_STACK, '#7A5238', 'center');
    drawTextFit(ctx, '+' + Math.round(sum.totalDayRevenue || sum.sellRevenue || 0) + ' 银元', mx + mw * 0.5, my + 84, mw - 20, 'bold 28px ' + FONT_STACK, '#C82829', 'center');

    // 账目明细盒
    fillRRect(ctx, mx + 16, my + 106, mw - 32, 86, 9, '#F3E5CA', '#D4B082', 1);
    drawTextFit(ctx, '出摊点位：' + sum.spotName + '（摊费 ' + sum.fee + '）', mx + 26, my + 123, mw - 52, 'bold 11.5px ' + FONT_STACK, '#33160A', 'left');
    drawTextFit(ctx, '摆摊售出：+' + Math.round(sum.sellRevenue || 0) + ' 银元' + (sum.creditCollected ? (' · 收回人情账 +' + sum.creditCollected) : ''), mx + 26, my + 144, mw - 52, '11.5px ' + FONT_STACK, '#2E7D52', 'left');

    var noteLines = wrapLines(ctx, sum.eventNote || '平安收摊，静待明日早集！', mw - 52, '11px ' + FONT_STACK, 2);
    for (var n = 0; n < noteLines.length; n += 1) {
      drawTextFit(ctx, noteLines[n], mx + 26, my + 164 + n * 15, mw - 52, '11px ' + FONT_STACK, '#6B4830', 'left');
    }

    // 四维提醒条
    var statusTip = sum.hospitalTriggered
      ? '【劳累警告】精力归零进镇卫生院休养，记得及时吃热羊汤补精力！'
      : ('当前：银元 ' + Math.round(st.silver) + ' · 口碑 ' + Math.round(st.reputation) + ' · 精力 ' + Math.round(st.stamina) + '（明早自动+22）');
    drawTextFit(ctx, statusTip, mx + mw * 0.5, my + 208, mw - 24, 'bold 10.8px ' + FONT_STACK, sum.hospitalTriggered ? '#C82829' : '#7A5238', 'center');

    var btnY = my + 226;
    if (showDouble) {
      var dRect = { x: mx + 16, y: btnY, w: mw - 32, h: 46 };
      _modalRects.doubleBtn = dRect;
      withButtonBounce(ctx, dRect, 'double_btn', function () {
        fillRRect(ctx, dRect.x, dRect.y, dRect.w, dRect.h, 11, '#D98A16', '#FFE38A', 2);
        drawTextFit(ctx, '▶ 爆单日营业额双倍结算', dRect.x + dRect.w * 0.5, dRect.y + 23, dRect.w - 16, 'bold 14.5px ' + FONT_STACK, '#FFF', 'center');
      });
      btnY += 56;
    }

    var canDismiss = AIGCUtils.Game.canDismissSummaryFree();
    var nRect = { x: mx + 16, y: btnY, w: mw - 32, h: 44 };
    _modalRects.nextDayBtn = nRect;
    withButtonBounce(ctx, nRect, 'next_day', function () {
      fillRRect(ctx, nRect.x, nRect.y, nRect.w, nRect.h, 10, canDismiss ? (st.day >= 25 ? '#C82829' : '#2E7D52') : '#B8A896', '#FFE38A', 1.4);
      var lbl = !canDismiss ? '核算账目中...' : (st.day >= 25 ? '揭晓除夕人生战报卡 →' : '稳妥收账，进入第 ' + (st.day + 1) + ' 天 →');
      drawTextFit(ctx, lbl, nRect.x + nRect.w * 0.5, nRect.y + 22, nRect.w - 16, 'bold 13.5px ' + FONT_STACK, '#FFF', 'center');
    });
  }

  // ── 帮工与经营升级工坊 Overlay ────────────────────────────────────────────
  function drawUpgradesOverlay(ctx, layout, st) {
    ctx.fillStyle = 'rgba(18, 4, 5, 0.78)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var mw = layout.modalW;
    var mx = layout.modalX;
    var mh = Math.min(500, layout.bottomLimit - layout.topY - 8);
    var my = Math.max(layout.topY + 4, Math.round(layout.modalCenterY - mh * 0.5));
    _modalRects.overlayCard = { x: mx, y: my, w: mw, h: mh };

    fillRRect(ctx, mx, my, mw, mh, 14, '#FAF3E3', '#F4B942', 2.2);
    fillRRect(ctx, mx + 2, my + 2, mw - 4, 36, 11, '#6F1114');
    drawTextFit(ctx, '大集升级工坊 · 帮工 / 冷链 / 礼盒', mx + 16, my + 20, mw - 70, 'bold 13.5px ' + FONT_STACK, '#FFE8A3', 'left');

    var closeRect = { x: mx + mw - 42, y: my + 7, w: 32, h: 24 };
    _modalRects.overlayClose = closeRect;
    fillRRect(ctx, closeRect.x, closeRect.y, closeRect.w, closeRect.h, 6, '#B81E22', '#FFE38A', 1);
    drawTextFit(ctx, '✕', closeRect.x + 16, closeRect.y + 12, 20, 'bold 13px ' + FONT_STACK, '#FFF', 'center');

    // 热羊汤补精力快捷行
    var soupRect = { x: mx + 12, y: my + 46, w: mw - 24, h: 42 };
    _modalRects.soupBtn = soupRect;
    var canSoup = st.silver >= AIGCUtils.Config.RULES.soupRestCost && st.stamina < 96;
    fillRRect(ctx, soupRect.x, soupRect.y, soupRect.w, soupRect.h, 9, '#FFF2D6', '#D98A16', 1.5);
    drawTextFit(ctx, '喝碗奶白热羊汤（恢复 +32 精力）', soupRect.x + 12, soupRect.y + 15, soupRect.w - 104, 'bold 12px ' + FONT_STACK, '#33160A', 'left');
    drawTextFit(ctx, '精力归零会进卫生院停业扣款！当前精力 ' + Math.round(st.stamina), soupRect.x + 12, soupRect.y + 31, soupRect.w - 104, '10px ' + FONT_STACK, '#7A5238', 'left');
    fillRRect(ctx, soupRect.x + soupRect.w - 86, soupRect.y + 8, 78, 26, 7, canSoup ? '#2E7D52' : '#B8A896');
    drawTextFit(ctx, AIGCUtils.Config.RULES.soupRestCost + ' 银元', soupRect.x + soupRect.w - 47, soupRect.y + 21, 70, 'bold 11.5px ' + FONT_STACK, '#FFF', 'center');

    // 4 条升级线
    var list = AIGCUtils.Config.UPGRADES || [];
    var cardH = Math.floor((mh - 106 - 18) / Math.max(1, list.length));
    _modalRects.upgradeBtns = [];
    for (var i = 0; i < list.length; i += 1) {
      var up = list[i];
      var lv = (st.upgrades && st.upgrades[up.id]) || 0;
      var maxed = lv >= up.levels.length;
      var nextCfg = maxed ? up.levels[up.levels.length - 1] : up.levels[lv];
      var ry = my + 96 + i * (cardH + 5);

      fillRRect(ctx, mx + 12, ry, mw - 24, cardH, 9, '#F4E8D2', '#C9A475', 1.2);
      fillRRect(ctx, mx + 20, ry + Math.floor((cardH - 34) * 0.5), 34, 34, 8, up.accent);
      drawTextFit(ctx, up.icon, mx + 37, ry + Math.floor(cardH * 0.5), 26, 'bold 16px ' + FONT_STACK, '#FFF', 'center');

      drawTextFit(ctx, up.name + '  Lv.' + lv + '/' + up.levels.length, mx + 62, ry + 17, mw - 170, 'bold 12.5px ' + FONT_STACK, '#33160A', 'left');
      drawTextFit(ctx, maxed ? ('满级：' + nextCfg.title) : ('下级：' + nextCfg.title), mx + 62, ry + 34, mw - 170, 'bold 10.5px ' + FONT_STACK, '#A63A1F', 'left');
      drawTextFit(ctx, nextCfg.desc, mx + 62, ry + cardH - 13, mw - 165, '10px ' + FONT_STACK, '#6B4830', 'left');

      var bRect = { x: mx + mw - 96, y: ry + Math.floor((cardH - 32) * 0.5), w: 76, h: 32 };
      _modalRects.upgradeBtns.push({ id: up.id, rect: bRect });
      var afford = !maxed && st.silver >= nextCfg.cost;
      fillRRect(ctx, bRect.x, bRect.y, bRect.w, bRect.h, 8, maxed ? '#6E5B4B' : (afford ? '#C82829' : '#B8A896'));
      drawTextFit(ctx, maxed ? '已满级' : (nextCfg.cost + '银'), bRect.x + 38, bRect.y + 16, 70, 'bold 11.5px ' + FONT_STACK, '#FFF', 'center');
    }
  }

  // ── 行业图鉴 / 成就 / 结局收集墙 Overlay ──────────────────────────────────
  function drawCodexOverlay(ctx, layout, st) {
    ctx.fillStyle = 'rgba(18, 4, 5, 0.78)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var profile = AIGCUtils.Game.getProfile() || {};
    var mw = layout.modalW;
    var mx = layout.modalX;
    var mh = Math.min(520, layout.bottomLimit - layout.topY - 8);
    var my = Math.max(layout.topY + 4, Math.round(layout.modalCenterY - mh * 0.5));
    _modalRects.overlayCard = { x: mx, y: my, w: mw, h: mh };

    fillRRect(ctx, mx, my, mw, mh, 14, '#FAF3E3', '#F4B942', 2.2);
    fillRRect(ctx, mx + 2, my + 2, mw - 4, 36, 11, '#6F1114');
    drawTextFit(ctx, '大集行当图鉴 · 成就与结局墙', mx + 16, my + 20, mw - 70, 'bold 13.5px ' + FONT_STACK, '#FFE8A3', 'left');

    var closeRect = { x: mx + mw - 42, y: my + 7, w: 32, h: 24 };
    _modalRects.overlayClose = closeRect;
    fillRRect(ctx, closeRect.x, closeRect.y, closeRect.w, closeRect.h, 6, '#B81E22', '#FFE38A', 1);
    drawTextFit(ctx, '✕', closeRect.x + 16, closeRect.y + 12, 20, 'bold 13px ' + FONT_STACK, '#FFF', 'center');

    // 三个标签页
    var tabW = Math.floor((mw - 32) / 3);
    var tabY = my + 44;
    var tabs = [
      { key: 'goods', label: '年货图鉴(8)', rectKey: 'tabGoods' },
      { key: 'achievements', label: '行当成就(12)', rectKey: 'tabAch' },
      { key: 'endings', label: '结局墙(6)', rectKey: 'tabEndings' }
    ];
    for (var t = 0; t < tabs.length; t += 1) {
      var tr = { x: mx + 12 + t * (tabW + 4), y: tabY, w: tabW, h: 28 };
      _modalRects[tabs[t].rectKey] = tr;
      var active = st.codexTab === tabs[t].key;
      fillRRect(ctx, tr.x, tr.y, tr.w, tr.h, 7, active ? '#C82829' : '#E7D8BE', active ? '#FFE38A' : '#B89A74', 1.2);
      drawTextFit(ctx, tabs[t].label, tr.x + tr.w * 0.5, tr.y + 14, tr.w - 6, 'bold 11px ' + FONT_STACK, active ? '#FFF' : '#5A3720', 'center');
    }

    var bodyY = tabY + 36;
    var bodyH = mh - (bodyY - my) - 12;

    if (st.codexTab === 'goods') {
      var goods = AIGCUtils.Config.GOODS;
      var gw = Math.floor((mw - 30) / 2);
      var gh = Math.floor((bodyH - 15) / 4);
      for (var i = 0; i < goods.length; i += 1) {
        var g = goods[i];
        var rec = (profile.goodsCodex && profile.goodsCodex[g.id]) || null;
        var gx = mx + 12 + (i % 2) * (gw + 6);
        var gy = bodyY + Math.floor(i / 2) * (gh + 5);
        fillRRect(ctx, gx, gy, gw, gh, 8, rec ? '#FFF7E4' : '#EAE0CE', rec ? '#D49A42' : '#C2B29C', 1.1);
        drawGoodIcon(ctx, g, gx + 20, gy + gh * 0.5, 14);
        drawTextFit(ctx, g.name, gx + 40, gy + 16, gw - 46, 'bold 11.5px ' + FONT_STACK, '#33160A', 'left');
        drawTextFit(ctx, rec ? ('最高成交 ' + rec.maxPrice + '银') : '尚未经手', gx + 40, gy + 33, gw - 46, 'bold 10px ' + FONT_STACK, rec ? '#2E7D52' : '#8A7B6D', 'left');
        drawTextFit(ctx, g.decayPerDay > 0 ? ('隔夜掉鲜-' + g.decayPerDay + '%') : '耐放零损耗', gx + 40, gy + gh - 12, gw - 46, '9.5px ' + FONT_STACK, '#7A5238', 'left');
      }
    } else if (st.codexTab === 'achievements') {
      var achs = (AIGCUtils.EndingsData && AIGCUtils.EndingsData.ACHIEVEMENTS) || [];
      var aw = Math.floor((mw - 30) / 2);
      var ah = Math.floor((bodyH - 25) / 6);
      for (var a = 0; a < achs.length; a += 1) {
        var ac = achs[a];
        var done = Boolean(profile.unlockedAchievements && profile.unlockedAchievements[ac.id]);
        var ax = mx + 12 + (a % 2) * (aw + 6);
        var ay = bodyY + Math.floor(a / 2) * (ah + 4);
        fillRRect(ctx, ax, ay, aw, ah, 7, done ? '#FFF4D4' : '#ECE3D3', done ? '#D48A18' : '#C7B8A3', 1.1);
        drawTextFit(ctx, (done ? '★ ' : '○ ') + ac.name, ax + 8, ay + 15, aw - 14, 'bold 10.8px ' + FONT_STACK, done ? '#B81E22' : '#6B5A4C', 'left');
        drawTextFit(ctx, ac.desc, ax + 8, ay + ah - 12, aw - 14, '9.5px ' + FONT_STACK, '#7A5238', 'left');
      }
    } else {
      var ends = (AIGCUtils.EndingsData && AIGCUtils.EndingsData.ENDINGS) || [];
      var eh = Math.floor((bodyH - 25) / 6);
      for (var e = 0; e < ends.length; e += 1) {
        var ed = ends[e];
        var unl = Boolean(profile.unlockedEndings && profile.unlockedEndings[ed.id]);
        var ey = bodyY + e * (eh + 4);
        fillRRect(ctx, mx + 12, ey, mw - 24, eh, 8, unl ? '#FFF4D8' : '#ECE3D3', unl ? ed.badgeColor : '#C7B8A3', 1.4);
        drawTextFit(ctx, (unl ? '【已达成】' : '【未解锁】') + ed.title, mx + 22, ey + 16, mw - 44, 'bold 11.5px ' + FONT_STACK, unl ? '#B81E22' : '#6B5A4C', 'left');
        drawTextFit(ctx, ed.unlockHint, mx + 22, ey + eh - 13, mw - 44, '9.8px ' + FONT_STACK, '#7A5238', 'left');
      }
    }
  }

  // ── 除夕终局「发家致富人生战报卡」 ───────────────────────────────────────
  function drawEndingModal(ctx, layout, st) {
    ctx.fillStyle = 'rgba(18, 4, 5, 0.84)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var end = st.endingInfo || (AIGCUtils.EndingsData && AIGCUtils.EndingsData.evaluateEnding(st));
    var tier = AIGCUtils.Game.getTierForTurnover(st.totalTurnover);
    var mw = layout.modalW;
    var mx = layout.modalX;
    var mh = Math.min(548, layout.bottomLimit - layout.topY - 4);
    var my = Math.max(layout.topY + 2, Math.round(layout.modalCenterY - mh * 0.5));

    // 金红锦缎战报卡底
    fillRRect(ctx, mx, my, mw, mh, 16, '#FAF3E3', '#F4B942', 2.8);
    fillRRect(ctx, mx + 3, my + 3, mw - 6, 86, 13, end.accentBg || '#6F1114');

    // 结局品级与大称号
    fillRRect(ctx, mx + mw * 0.5 - 64, my + 12, 128, 20, 10, end.badgeColor || '#F4B942');
    drawTextFit(ctx, end.rank + ' · 击败全城 ' + end.beatPct + '%', mx + mw * 0.5, my + 22, 120, 'bold 10.5px ' + FONT_STACK, '#23090A', 'center');
    drawTextFit(ctx, end.title, mx + mw * 0.5, my + 52, mw - 24, 'bold 18px ' + FONT_STACK, '#FFE8A3', 'center');
    drawTextFit(ctx, '总营业额 ' + Math.round(st.totalTurnover) + ' 银元 · 最高阶位 T' + tier.level + '【' + tier.name + '】', mx + mw * 0.5, my + 75, mw - 24, 'bold 11px ' + FONT_STACK, '#FFF3D6', 'center');

    // 结局总评
    var sumLines = wrapLines(ctx, end.summary, mw - 30, '11.5px ' + FONT_STACK, 3);
    for (var sl = 0; sl < sumLines.length; sl += 1) {
      drawTextFit(ctx, sumLines[sl], mx + 15, my + 104 + sl * 17, mw - 30, '11.5px ' + FONT_STACK, '#33160A', 'left');
    }

    // 四维定格条
    var statY = my + 160;
    fillRRect(ctx, mx + 14, statY, mw - 28, 36, 8, '#F2E2C4', '#D4B082', 1.1);
    var statItems = [
      '现存 ' + Math.round(st.silver),
      '口碑 ' + Math.round(st.reputation),
      '良心 ' + Math.round(st.conscience),
      '卫生院 ' + (st.hospitalVisits || 0) + '次'
    ];
    var sw4 = (mw - 28) / 4;
    for (var k = 0; k < 4; k += 1) {
      drawTextFit(ctx, statItems[k], mx + 14 + sw4 * (k + 0.5), statY + 18, sw4 - 4, 'bold 11px ' + FONT_STACK, '#6F1114', 'center');
    }

    // 三大跨天暗线因果回顾盒
    var recapY = statY + 44;
    var recapLines = (AIGCUtils.EndingsData && AIGCUtils.EndingsData.buildStoryRecapLines(st.storyFlags)) || [];
    var prof = AIGCUtils.Game.getProfile() || {};
    var achCnt = Object.keys(prof.unlockedAchievements || {}).length;
    var endCnt = Object.keys(prof.unlockedEndings || {}).length;
    var gdCnt = Object.keys(prof.goodsCodex || {}).length;
    recapLines.push('【图鉴与成就】年货图鉴 ' + gdCnt + '/8 · 行当成就 ' + achCnt + '/12 · 结局收集 ' + endCnt + '/6');
    var recapH = Math.max(114, mh - (recapY - my) - 114);
    fillRRect(ctx, mx + 14, recapY, mw - 28, recapH, 9, '#FFF8EB', '#C82829', 1.3);
    drawTextFit(ctx, '—— 腊月二十五天 · 关键因果回旋镖回顾 ——', mx + mw * 0.5, recapY + 15, mw - 40, 'bold 11px ' + FONT_STACK, '#B81E22', 'center');

    var ry = recapY + 33;
    for (var rl = 0; rl < recapLines.length; rl += 1) {
      var wrapped = wrapLines(ctx, recapLines[rl], mw - 48, '10.8px ' + FONT_STACK, 2);
      for (var wj = 0; wj < wrapped.length; wj += 1) {
        if (ry > recapY + recapH - 8) break;
        drawTextFit(ctx, wrapped[wj], mx + 22, ry, mw - 48, '10.8px ' + FONT_STACK, '#3D2011', 'left');
        ry += 15;
      }
      ry += 4;
    }

    // 底部社交三键（录屏 / 转发 / 添桌面）
    var row1Y = my + mh - 96;
    var b3W = Math.floor((mw - 28 - 12) / 3);
    var recRect = { x: mx + 14, y: row1Y, w: b3W, h: 36 };
    var shrRect = { x: mx + 14 + b3W + 6, y: row1Y, w: b3W, h: 36 };
    var shcRect = { x: mx + 14 + (b3W + 6) * 2, y: row1Y, w: mw - 28 - (b3W + 6) * 2, h: 36 };
    _modalRects.recordBtn = recRect;
    _modalRects.shareBtn = shrRect;
    _modalRects.shortcutBtn = shcRect;

    fillRRect(ctx, recRect.x, recRect.y, recRect.w, recRect.h, 8, '#D96B27');
    drawTextFit(ctx, '录屏晒高光', recRect.x + recRect.w * 0.5, recRect.y + 18, recRect.w - 6, 'bold 11.5px ' + FONT_STACK, '#FFF', 'center');

    fillRRect(ctx, shrRect.x, shrRect.y, shrRect.w, shrRect.h, 8, '#2E7D52');
    drawTextFit(ctx, '转发战报卡', shrRect.x + shrRect.w * 0.5, shrRect.y + 18, shrRect.w - 6, 'bold 11.5px ' + FONT_STACK, '#FFF', 'center');

    fillRRect(ctx, shcRect.x, shcRect.y, shcRect.w, shcRect.h, 8, '#5A2A15', '#F4B942', 1);
    drawTextFit(ctx, '添桌面领礼', shcRect.x + shcRect.w * 0.5, shcRect.y + 18, shcRect.w - 6, 'bold 11.5px ' + FONT_STACK, '#FFE38A', 'center');

    // 底部二刷与图鉴键
    var row2Y = my + mh - 52;
    var codexW = Math.round((mw - 28) * 0.36);
    var ecRect = { x: mx + 14, y: row2Y, w: codexW, h: 40 };
    var rpRect = { x: mx + 14 + codexW + 8, y: row2Y, w: mw - 28 - codexW - 8, h: 40 };
    _modalRects.endCodexBtn = ecRect;
    _modalRects.replayBtn = rpRect;

    fillRRect(ctx, ecRect.x, ecRect.y, ecRect.w, ecRect.h, 10, '#7C4523', '#F4B942', 1.3);
    drawTextFit(ctx, '查看结局墙', ecRect.x + ecRect.w * 0.5, ecRect.y + 20, ecRect.w - 8, 'bold 12.5px ' + FONT_STACK, '#FFE38A', 'center');

    fillRRect(ctx, rpRect.x, rpRect.y, rpRect.w, rpRect.h, 10, '#C82829', '#FFE38A', 2);
    drawTextFit(ctx, '再刷一局 · 冲刺良心神话！', rpRect.x + rpRect.w * 0.5, rpRect.y + 20, rpRect.w - 10, 'bold 13.5px ' + FONT_STACK, '#FFF8E8', 'center');
  }

  // ── 粒子、爆金飘字、Toast 提示 ───────────────────────────────────────────
  function drawEffects(ctx, layout, st, drawParticlesAndFloats, drawToastsOnly) {
    var showPF = drawParticlesAndFloats !== false;
    var showToast = drawToastsOnly !== false;
    var now = nowMs();
    if (showPF) {
      var particles = AIGCUtils.Game.getParticles();
      for (var i = 0; i < particles.length; i += 1) {
        var p = particles[i];
        var alpha = Math.max(0, 1 - (now - p.born) / p.dur);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        if (p.kind === 'coin') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#9C5C0A';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.fillRect(p.x - p.size * 0.4, p.y - p.size * 0.4, p.size * 0.8, p.size * 0.8);
        }
        ctx.restore();
      }

      var floats = AIGCUtils.Game.getFloats();
      for (var j = 0; j < floats.length; j += 1) {
        var fl = floats[j];
        var a2 = Math.max(0, 1 - (now - fl.born) / fl.dur);
        ctx.save();
        ctx.globalAlpha = a2;
        ctx.font = 'bold ' + fl.size + 'px ' + FONT_STACK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#3B0E0A';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }
    }

    if (!showToast) return;
    var toasts = AIGCUtils.Game.getToasts();
    if (toasts.length > 0) {
      var last = toasts[toasts.length - 1];
      var age = now - last.born;
      var ta = age > last.dur - 350 ? Math.max(0, (last.dur - age) / 350) : 1;
      ctx.save();
      ctx.globalAlpha = ta;
      var tw = Math.min(layout.w - 30, 336);
      var tx = (layout.w - tw) * 0.5;
      var ty = Math.max(72, layout.topY - 34);
      fillRRect(ctx, tx, ty, tw, 28, 14, 'rgba(35, 9, 10, 0.94)', '#F4B942', 1.4);
      drawTextFit(ctx, last.text, layout.w * 0.5, ty + 14, tw - 20, 'bold 11.5px ' + FONT_STACK, '#FFE8A3', 'center');
      ctx.restore();
    }
  }

  // ── WebGL 全屏纹理推屏（保持 kwaiStandard/main.js 100% 官方原样锁定） ────
  function ensureGlResources(gl) {
    if (_glProg && _glTex && _glBuf) return true;
    var vsSrc = 'attribute vec2 a_pos; varying vec2 v_uv; void main(){ v_uv = vec2(a_pos.x*0.5+0.5, 0.5-a_pos.y*0.5); gl_Position = vec4(a_pos,0.0,1.0); }';
    var fsSrc = 'precision mediump float; varying vec2 v_uv; uniform sampler2D u_tex; void main(){ gl_FragColor = texture2D(u_tex, v_uv); }';
    var vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSrc);
    gl.compileShader(vs);
    var fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSrc);
    gl.compileShader(fs);
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    _glProg = prog;

    _glBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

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

  function renderFrame(gl) {
    var t = nowMs();
    var dt = _lastTimeMs ? Math.min(0.05, (t - _lastTimeMs) / 1000) : 0.016;
    _lastTimeMs = t;

    AIGCUtils.Game.update(dt);

    var w = (AIGCUtils.Layout && AIGCUtils.Layout.w) || 390;
    var h = (AIGCUtils.Layout && AIGCUtils.Layout.h) || 844;
    var safeTop = (AIGCUtils.Layout && AIGCUtils.Layout.safeTop) || 0;
    var physW = (window.canvas && window.canvas.width) || Math.round(w * (window.devicePixelRatio || 1));
    var physH = (window.canvas && window.canvas.height) || Math.round(h * (window.devicePixelRatio || 1));
    var dprX = physW / Math.max(1, w);
    var dprY = physH / Math.max(1, h);

    if (!ensureOffscreen(physW, physH) || !ensureGlResources(gl)) return;

    _lastLayout = AIGCUtils.LayoutCalc.compute(w, h, safeTop);
    _modalRects = {};

    var ctx = _offCtx;
    ctx.save();
    ctx.setTransform(dprX, 0, 0, dprY, 0, 0);

    var st = AIGCUtils.Game.getState();
    var timeSec = t / 1000;

    // 轻微爽感震屏
    if (st && st.shakeUntil && t < st.shakeUntil) {
      ctx.translate((Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 3.5);
    }

    drawBackdrop(ctx, w, h, timeSec);
    if (st) {
      drawHud(ctx, _lastLayout, st);
      drawFairStage(ctx, _lastLayout, st, timeSec);

      if (st.phase === 'market') {
        drawMarketBoard(ctx, _lastLayout, st, timeSec);
      } else if (st.phase === 'spot') {
        drawSpotBoard(ctx, _lastLayout, st);
      } else if (st.phase === 'selling') {
        drawSellingBoard(ctx, _lastLayout, st, timeSec);
      } else {
        drawMarketBoard(ctx, _lastLayout, st, timeSec);
      }

      drawBottomBar(ctx, _lastLayout, st);

      if (st.phase === 'market' || st.phase === 'spot' || st.phase === 'selling') {
        drawEffects(ctx, _lastLayout, st, true, false);
      }

      if (st.phase === 'event' || st.phase === 'story' || st.phase === 'exam') {
        drawNarrativeModal(ctx, _lastLayout, st);
      } else if (st.phase === 'day_summary') {
        drawDaySummaryModal(ctx, _lastLayout, st);
      } else if (st.phase === 'ending') {
        drawEndingModal(ctx, _lastLayout, st);
      }

      if (st.overlay === 'upgrades') {
        drawUpgradesOverlay(ctx, _lastLayout, st);
      } else if (st.overlay === 'codex') {
        drawCodexOverlay(ctx, _lastLayout, st);
      }

      if (st.phase !== 'market' && st.phase !== 'spot' && st.phase !== 'selling') {
        drawEffects(ctx, _lastLayout, st, false, true);
      } else {
        drawEffects(ctx, _lastLayout, st, false, true);
      }
    }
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
      if (gl.__ruralFairHooked) return true;
      var origClear = gl.clear.bind(gl);
      var rendering = false;
      var hookedClear = function (mask) {
        origClear(mask);
        if (mask !== gl.COLOR_BUFFER_BIT || rendering) return;
        rendering = true;
        try { renderFrame(gl); } finally { rendering = false; }
      };
      try { gl.clear = hookedClear; } catch (e) {}
      gl.__ruralFairHooked = true;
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
    getLastLayout: function () { return _lastLayout; },
    getModalRects: function () { return _modalRects; }
  };

  AIGCUtils.Game.init();
  installMainClearHook();
})();
