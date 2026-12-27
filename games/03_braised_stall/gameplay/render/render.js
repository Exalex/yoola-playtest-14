(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _offCanvas = null;
  var _ctx = null;
  var _gl = null;
  var _prog = null;
  var _tex = null;
  var _vbo = null;
  var _lastTime = 0;
  var _started = false;
  var _hitZones = [];

  AIGCUtils.HitZones = {
    clear: function () { _hitZones.length = 0; },
    add: function (zone) { _hitZones.push(zone); },
    list: function () { return _hitZones; }
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 8, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth) {
    roundRectPath(ctx, x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1.5;
      ctx.stroke();
    }
  }

  function drawText(ctx, text, x, y, font, color, align, baseline) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = baseline || 'middle';
    ctx.fillText(String(text === undefined || text === null ? '' : text), x, y);
  }

  function wrapLines(ctx, text, maxW, font) {
    if (font) ctx.font = font;
    var chars = String(text || '').split('');
    var lines = [];
    var line = '';
    for (var i = 0; i < chars.length; i++) {
      if (chars[i] === '\n') {
        lines.push(line);
        line = '';
        continue;
      }
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line.length > 0) {
        lines.push(line);
        line = chars[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawButton(ctx, id, x, y, w, h, opts) {
    opts = opts || {};
    var sc = AIGCUtils.Game ? AIGCUtils.Game.getBtnScale(id) : 1.0;
    ctx.save();
    if (sc !== 1.0) {
      ctx.translate(x + w * 0.5, y + h * 0.5);
      ctx.scale(sc, 1 + (1 - sc) * 0.5);
      ctx.translate(-(x + w * 0.5), -(y + h * 0.5));
    }
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    if (opts.shadow) {
      fillRoundRect(ctx, x, y + 2.5, w, h, opts.r || 10, 'rgba(0,0,0,0.34)');
    }
    var fill = opts.bg || '#C86D1F';
    if (opts.gradTop && opts.gradBot) {
      var g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, opts.gradTop);
      g.addColorStop(1, opts.gradBot);
      fill = g;
    }
    fillRoundRect(ctx, x, y, w, h, opts.r || 10, fill, opts.border || null, opts.borderWidth || 1.3);
    if (opts.gloss) {
      fillRoundRect(ctx, x + 2, y + 2, w - 4, h * 0.40, Math.max(2, (opts.r || 10) - 2), 'rgba(255,255,255,0.14)');
    }
    if (opts.label) {
      drawText(
        ctx,
        opts.label,
        x + w * 0.5,
        y + h * (opts.subLabel ? 0.37 : 0.52),
        opts.font || 'bold 13px "Microsoft YaHei", sans-serif',
        opts.color || '#FFF6E5',
        'center',
        'middle'
      );
    }
    if (opts.subLabel) {
      drawText(
        ctx,
        opts.subLabel,
        x + w * 0.5,
        y + h * 0.74,
        opts.subFont || '10px "Microsoft YaHei", sans-serif',
        opts.subColor || '#FFE5B4',
        'center',
        'middle'
      );
    }
    ctx.restore();

    if (opts.onTap && !opts.disabled) {
      AIGCUtils.HitZones.add({
        id: id,
        x: x,
        y: y,
        w: w,
        h: h,
        onTap: opts.onTap,
        modal: !!opts.modal
      });
    }
  }

  // ── 程序化人物情绪头像绘制（支持 res/art/char-<key>.png 热替换） ──────────
  function drawCharacterPortrait(ctx, speakerKey, mood, cx, cy, r) {
    var artKey = 'char-' + (speakerKey || 'self');
    if (AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.has(artKey)) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(AIGCUtils.ArtSlots.get(artKey), cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFD25A';
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    }

    var chars = (AIGCUtils.StoryData && AIGCUtils.StoryData.CHARACTERS) || {};
    var ch = chars[speakerKey] || chars.self || { skin: '#F2C5A0', hair: '#2D1B12', outfit: '#B8391E', accessory: 'bandana' };

    ctx.save();
    // 圆形徽章底色（随情绪变微调光晕）
    var moodBg = '#4E2414';
    if (mood === 'happy' || mood === 'proud') moodBg = '#6D3212';
    else if (mood === 'worried') moodBg = '#2E3A4D';
    else if (mood === 'angry') moodBg = '#6A1E1E';
    else if (mood === 'sly') moodBg = '#332C4A';

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = moodBg;
    ctx.fill();
    ctx.clip();

    // 肩部服饰
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.88, r * 0.78, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fillStyle = ch.outfit;
    ctx.fill();
    // 领口高光
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.22, cy + r * 0.48);
    ctx.lineTo(cx, cy + r * 0.72);
    ctx.lineTo(cx + r * 0.22, cy + r * 0.48);
    ctx.fillStyle = '#FFF4DE';
    ctx.fill();

    // 脸型
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.04, r * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = ch.skin;
    ctx.fill();

    // 头发/头饰
    ctx.fillStyle = ch.hair;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.14, r * 0.45, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();

    if (ch.accessory === 'bandana') {
      fillRoundRect(ctx, cx - r * 0.44, cy - r * 0.36, r * 0.88, r * 0.16, 4, '#CC3520');
    } else if (ch.accessory === 'cap' || ch.accessory === 'badge_cap') {
      fillRoundRect(ctx, cx - r * 0.48, cy - r * 0.44, r * 0.96, r * 0.20, 5, '#25426B');
      if (ch.accessory === 'badge_cap') {
        ctx.fillStyle = '#FFD25A';
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.34, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ch.accessory === 'bun') {
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.52, r * 0.17, 0, Math.PI * 2);
      ctx.fillStyle = ch.hair;
      ctx.fill();
    } else if (ch.accessory === 'beret') {
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.04, cy - r * 0.44, r * 0.46, r * 0.18, -0.15, 0, Math.PI * 2);
      ctx.fillStyle = '#D47B24';
      ctx.fill();
    }

    // 眼镜
    if (ch.accessory === 'glasses_beard' || ch.accessory === 'tie_glasses' || ch.accessory === 'gold_glasses') {
      ctx.strokeStyle = ch.accessory === 'gold_glasses' ? '#FFD25A' : '#3A2A20';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx - r * 0.16, cy - r * 0.04, r * 0.12, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.16, cy - r * 0.04, r * 0.12, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 眼睛 & 眉毛（随情绪动态绘制）
    ctx.fillStyle = '#2B1810';
    ctx.strokeStyle = '#2B1810';
    ctx.lineWidth = 1.5;
    if (mood === 'happy' || mood === 'warm') {
      ctx.beginPath();
      ctx.arc(cx - r * 0.16, cy - r * 0.04, r * 0.07, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + r * 0.16, cy - r * 0.04, r * 0.07, Math.PI, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx - r * 0.16, cy - r * 0.04, r * 0.055, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.16, cy - r * 0.04, r * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }

    // 眉毛角度
    ctx.beginPath();
    if (mood === 'angry') {
      ctx.moveTo(cx - r * 0.26, cy - r * 0.20);
      ctx.lineTo(cx - r * 0.08, cy - r * 0.13);
      ctx.moveTo(cx + r * 0.26, cy - r * 0.20);
      ctx.lineTo(cx + r * 0.08, cy - r * 0.13);
    } else if (mood === 'worried') {
      ctx.moveTo(cx - r * 0.26, cy - r * 0.13);
      ctx.lineTo(cx - r * 0.08, cy - r * 0.20);
      ctx.moveTo(cx + r * 0.26, cy - r * 0.13);
      ctx.lineTo(cx + r * 0.08, cy - r * 0.20);
    } else {
      ctx.moveTo(cx - r * 0.25, cy - r * 0.17);
      ctx.lineTo(cx - r * 0.08, cy - r * 0.17);
      ctx.moveTo(cx + r * 0.08, cy - r * 0.17);
      ctx.lineTo(cx + r * 0.25, cy - r * 0.17);
    }
    ctx.stroke();

    // 胡须（老掌柜专属）
    if (ch.accessory === 'glasses_beard') {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.24, cy + r * 0.16);
      ctx.quadraticCurveTo(cx, cy + r * 0.44, cx + r * 0.24, cy + r * 0.16);
      ctx.fillStyle = '#E5DFD6';
      ctx.fill();
    }

    // 嘴巴表情
    ctx.strokeStyle = '#7A281A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (mood === 'happy' || mood === 'proud' || mood === 'warm') {
      ctx.arc(cx, cy + r * 0.12, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (mood === 'worried' || mood === 'angry') {
      ctx.arc(cx, cy + r * 0.25, r * 0.12, 1.15 * Math.PI, 1.85 * Math.PI);
    } else {
      ctx.moveTo(cx - r * 0.11, cy + r * 0.18);
      ctx.lineTo(cx + r * 0.13, cy + r * 0.14);
    }
    ctx.stroke();

    ctx.restore();

    // 鎏金外框
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFD25A';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ── 6 种卤菜程序化精绘（支持 res/art/dish-*.png 热替换） ───────────────────
  function drawDishIcon(ctx, dishId, cx, cy, r) {
    var artKey = 'dish-' + dishId;
    if (AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.has(artKey)) {
      var img = AIGCUtils.ArtSlots.get(artKey);
      ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#4B2313';
    ctx.fill();
    ctx.strokeStyle = '#D9943B';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    if (dishId === 'duck-neck') {
      for (var i = -1; i <= 1; i++) {
        fillRoundRect(ctx, cx - r * 0.56 + i * r * 0.24, cy - r * 0.28 + Math.abs(i) * 2, r * 0.54, r * 0.32, r * 0.15, '#A63A17', '#5E1B08', 1);
        ctx.fillStyle = '#FFCE73';
        ctx.fillRect(cx - r * 0.40 + i * r * 0.24, cy - r * 0.20 + Math.abs(i) * 2, r * 0.15, r * 0.08);
      }
    } else if (dishId === 'lotus-root') {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = '#DFAA6A';
      ctx.fill();
      ctx.strokeStyle = '#8F4E1E';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = '#582811';
      for (var h = 0; h < 6; h++) {
        var ang = (Math.PI * 2 * h) / 6;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * r * 0.30, cy + Math.sin(ang) * r * 0.30, r * 0.10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (dishId === 'chicken-feet') {
      ctx.strokeStyle = '#D67C2B';
      ctx.lineCap = 'round';
      ctx.lineWidth = r * 0.22;
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.44);
      ctx.lineTo(cx, cy - r * 0.04);
      ctx.moveTo(cx, cy - r * 0.04);
      ctx.lineTo(cx - r * 0.36, cy - r * 0.40);
      ctx.moveTo(cx, cy - r * 0.04);
      ctx.lineTo(cx, cy - r * 0.48);
      ctx.moveTo(cx, cy - r * 0.04);
      ctx.lineTo(cx + r * 0.36, cy - r * 0.38);
      ctx.stroke();
      ctx.fillStyle = '#FFE4A3';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.08, r * 0.10, 0, Math.PI * 2);
      ctx.fill();
    } else if (dishId === 'pork-trotter') {
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.04, cy + r * 0.04, r * 0.56, r * 0.42, -0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#A83814';
      ctx.fill();
      ctx.strokeStyle = '#5F1A08';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + r * 0.36, cy - r * 0.14, r * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = '#F7E7CA';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,232,175,0.65)';
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.16, cy - r * 0.12, r * 0.22, r * 0.09, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (dishId === 'beef-tripe') {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.58, r * 0.44, 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#B87439';
      ctx.fill();
      ctx.fillStyle = '#6D3B16';
      for (var bx = -2; bx <= 2; bx++) {
        for (var by = -1; by <= 1; by++) {
          ctx.beginPath();
          ctx.arc(cx + bx * r * 0.18, cy + by * r * 0.18, r * 0.06, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      for (var k = -1; k <= 1; k++) {
        ctx.save();
        ctx.translate(cx + k * r * 0.16, cy + Math.abs(k) * 2);
        ctx.rotate(k * 0.22);
        fillRoundRect(ctx, -r * 0.30, -r * 0.42, r * 0.58, r * 0.74, r * 0.16, '#7E2412', '#441106', 1.1);
        ctx.strokeStyle = '#E6A05B';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-r * 0.14, -r * 0.24);
        ctx.lineTo(r * 0.12, r * 0.16);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#59C767';
      ctx.beginPath();
      ctx.arc(cx - r * 0.12, cy - r * 0.12, r * 0.08, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.16, cy + r * 0.06, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ── 顶部双排四维 HUD（严格位于 y >= max(safeTop+64, 108)） ─────────────────
  function drawTopHud(ctx, state, L) {
    var hud = L.hud;
    var P = AIGCUtils.C.PALETTE;
    var tierObj = AIGCUtils.Game.getTierObj();
    var aroma = AIGCUtils.Game.computeEffectiveAroma();

    fillRoundRect(ctx, hud.x, hud.y, hud.w, hud.h, 12, 'rgba(36,17,11,0.92)', P.cardBorder, 1.3);

    // 第一排：天数进度 | 阶位徽章 | 老汤香度 | 录屏 & 静音
    var r1y = hud.y + 4;
    var r1h = 26;

    // 天数胶囊 + 倒计时条
    var dayW = 86;
    fillRoundRect(ctx, hud.x + 6, r1y, dayW, r1h, 8, '#4E2212', '#9D5728', 1);
    drawText(ctx, '第' + state.day + '/' + AIGCUtils.C.MAX_DAYS + '天', hud.x + 6 + dayW * 0.5, r1y + 10, 'bold 11px "Microsoft YaHei", sans-serif', '#FFD25A');
    var pct = Math.max(0, Math.min(1, state.dayTimeLeft / AIGCUtils.C.DAY_DURATION_SEC));
    fillRoundRect(ctx, hud.x + 12, r1y + 19, dayW - 12, 4, 2, 'rgba(0,0,0,0.45)');
    fillRoundRect(ctx, hud.x + 12, r1y + 19, Math.max(4, (dayW - 12) * pct), 4, 2, '#F09B2E');

    // 右侧快捷按钮（录屏、静音）
    var btnW = 32;
    var muteX = hud.x + hud.w - btnW - 6;
    var recX = muteX - btnW - 4;
    var isRec = AIGCUtils.Platform && AIGCUtils.Platform.isRecording();
    var isMuted = AIGCUtils.Audio && AIGCUtils.Audio.isMuted();

    drawButton(ctx, 'btn_record', recX, r1y, btnW, r1h, {
      r: 8,
      bg: isRec ? '#CC3520' : '#4A2416',
      border: isRec ? '#FFD25A' : '#854B27',
      label: isRec ? '停' : '录',
      font: 'bold 11px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.toggleRecord(); }
    });
    drawButton(ctx, 'btn_mute', muteX, r1y, btnW, r1h, {
      r: 8,
      bg: isMuted ? '#3B2820' : '#4A2416',
      border: '#854B27',
      label: isMuted ? '静' : '音',
      font: 'bold 11px "Microsoft YaHei", sans-serif',
      color: isMuted ? '#9B7C67' : '#FFF6E5',
      onTap: function () { AIGCUtils.Game.toggleMute(); }
    });

    // 中间阶位 & 老汤倍率
    var midX = hud.x + 6 + dayW + 5;
    var midW = recX - midX - 5;
    fillRoundRect(ctx, midX, r1y, midW, r1h, 8, 'rgba(66,30,15,0.85)', '#8B4E24', 1);
    var midLabel = state.tier + '阶·' + tierObj.plaque + ' | 汤' + aroma.toFixed(1) + 'x';
    drawText(ctx, midLabel, midX + midW * 0.5, r1y + r1h * 0.52, 'bold 11px "Microsoft YaHei", sans-serif', state.aromaBurstToday ? '#FFEA78' : '#FFE7BA');

    // 第二排：四维核心状态条（资金 × 老汤鲜度 × 口碑声誉 × 老板精力）
    var r2y = hud.y + 34;
    var r2h = 28;
    var gap = 4;
    var pillW = (hud.w - 12 - gap * 3) / 4;

    var health = Math.round(state.brothHealth);
    var rep = Math.round(state.reputation);
    var stam = Math.round(state.stamina);

    var healthColor = health < 38 ? '#EE5A3A' : (health < 60 ? '#F09B2E' : '#4CD48B');
    var repColor = rep < 30 ? '#EE5A3A' : (rep >= 75 ? '#FFD25A' : '#FFE4B5');
    var stamColor = stam < 25 ? '#EE5A3A' : (stam < 50 ? '#F09B2E' : '#64B9F2');

    var pills = [
      { label: '银元', val: String(state.funds), sub: '总' + state.totalRevenue, col: '#FFD25A', warn: state.funds < 40 },
      { label: '鲜度', val: health + '%', sub: health < 40 ? '防发酸!' : '清亮', col: healthColor, warn: health < 40 },
      { label: '口碑', val: String(rep), sub: rep >= 75 ? '热捧' : (rep < 30 ? '危急' : '稳健'), col: repColor, warn: rep < 30 },
      { label: '精力', val: String(stam), sub: stam < 25 ? '透支!' : '充沛', col: stamColor, warn: stam < 25 }
    ];

    for (var i = 0; i < 4; i++) {
      var px = hud.x + 6 + i * (pillW + gap);
      var item = pills[i];
      fillRoundRect(ctx, px, r2y, pillW, r2h, 7, item.warn ? 'rgba(135,30,18,0.72)' : 'rgba(25,11,7,0.72)', item.warn ? '#EE5A3A' : '#6B3A1E', 1);
      drawText(ctx, item.label + ' ' + item.val, px + pillW * 0.5, r2y + 10, 'bold 11px "Microsoft YaHei", sans-serif', item.col);
      drawText(ctx, item.sub, px + pillW * 0.5, r2y + 22, '9px "Microsoft YaHei", sans-serif', item.warn ? '#FFCCC0' : '#C9A886');
    }
  }

  // ── 5 阶店铺程序化舞台场景（肉眼可见 5 阶建筑华丽跃升！） ─────────────────
  function drawLantern(ctx, x, y, scale, sway) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway || 0);
    ctx.strokeStyle = '#FFD25A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -10 * scale);
    ctx.lineTo(0, 0);
    ctx.stroke();

    var glow = ctx.createRadialGradient(0, 10 * scale, 2, 0, 10 * scale, 20 * scale);
    glow.addColorStop(0, 'rgba(255,190,70,0.42)');
    glow.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 10 * scale, 20 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 10 * scale, 10 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#D92E1C';
    ctx.fill();
    ctx.strokeStyle = '#FFB74D';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#FFD25A';
    ctx.fillRect(-5 * scale, -1 * scale, 10 * scale, 3 * scale);
    ctx.fillRect(-4 * scale, 20 * scale, 8 * scale, 3 * scale);
    ctx.strokeStyle = '#EE5A3A';
    ctx.beginPath();
    ctx.moveTo(0, 23 * scale);
    ctx.lineTo(0, 31 * scale);
    ctx.stroke();
    ctx.restore();
  }

  function drawStallStage(ctx, state, L) {
    var st = L.stage;
    var tier = state.tier || 1;
    var tierObj = AIGCUtils.Game.getTierObj();
    var now = state.elapsedSec || 0;

    ctx.save();
    roundRectPath(ctx, st.x, st.y, st.w, st.h, 14);
    ctx.clip();

    // 外部素材插槽热替换支持（res/art/stall-tier-1..5.png）
    var artKey = 'stall-tier-' + tier;
    if (AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.has(artKey)) {
      ctx.drawImage(AIGCUtils.ArtSlots.get(artKey), st.x, st.y, st.w, st.h);
    } else {
      // 背景夜色渐变随阶位愈发辉煌温暖
      var bg = ctx.createLinearGradient(st.x, st.y, st.x, st.y + st.h);
      if (tier === 1) {
        bg.addColorStop(0, '#201311');
        bg.addColorStop(1, '#3C1E14');
      } else if (tier === 2) {
        bg.addColorStop(0, '#2C140F');
        bg.addColorStop(1, '#552414');
      } else if (tier === 3) {
        bg.addColorStop(0, '#34150E');
        bg.addColorStop(1, '#632B14');
      } else if (tier === 4) {
        bg.addColorStop(0, '#40180D');
        bg.addColorStop(0.6, '#712F13');
        bg.addColorStop(1, '#4C1E0E');
      } else {
        bg.addColorStop(0, '#4E180A');
        bg.addColorStop(0.55, '#8A3812');
        bg.addColorStop(1, '#521F0B');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(st.x, st.y, st.w, st.h);

      // 远处烟火暖光虚化点
      var bokehCount = tier * 3 + 4;
      for (var bk = 0; bk < bokehCount; bk++) {
        var bx = st.x + ((bk * 73 + 29) % Math.max(10, Math.floor(st.w)));
        var by = st.y + 34 + ((bk * 41) % Math.max(10, Math.floor(st.h * 0.45)));
        ctx.fillStyle = tier >= 4 ? 'rgba(255,210,90,0.12)' : 'rgba(255,165,65,0.08)';
        ctx.beginPath();
        ctx.arc(bx, by, 8 + (bk % 3) * 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // ── 5 阶差异化建筑背景绘制 ──────────────────────────────────────────
      if (tier === 1) {
        // 1阶：三轮小推车蓝白条纹雨棚 + 暖黄钨丝灯泡
        var stripes = 10;
        var sw = st.w / stripes;
        for (var s1 = 0; s1 < stripes; s1++) {
          ctx.fillStyle = s1 % 2 === 0 ? '#2D567D' : '#D9CDBB';
          ctx.fillRect(st.x + s1 * sw, st.y, sw + 1, 24);
        }
        ctx.strokeStyle = '#6A4732';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(st.x + 14, st.y + 24);
        ctx.lineTo(st.x + 14, st.y + st.h);
        ctx.moveTo(st.x + st.w - 14, st.y + 24);
        ctx.lineTo(st.x + st.w - 14, st.y + st.h);
        ctx.stroke();
        // 单盏温暖钨丝灯泡
        var bulbX = st.x + st.w * 0.22;
        var bulbG = ctx.createRadialGradient(bulbX, st.y + 34, 2, bulbX, st.y + 34, 38);
        bulbG.addColorStop(0, 'rgba(255,220,120,0.65)');
        bulbG.addColorStop(1, 'rgba(255,180,60,0)');
        ctx.fillStyle = bulbG;
        ctx.beginPath();
        ctx.arc(bulbX, st.y + 34, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFE89A';
        ctx.beginPath();
        ctx.arc(bulbX, st.y + 34, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (tier === 2) {
        // 2阶：红灯笼夜市大排档朱红折棚 + 双排摇曳红灯笼
        ctx.fillStyle = '#A82616';
        ctx.fillRect(st.x, st.y, st.w, 26);
        for (var s2 = 0; s2 < 12; s2++) {
          ctx.beginPath();
          ctx.arc(st.x + (s2 + 0.5) * (st.w / 12), st.y + 26, st.w / 24, 0, Math.PI);
          ctx.fillStyle = s2 % 2 === 0 ? '#C9341E' : '#F09B2E';
          ctx.fill();
        }
        var sway2 = Math.sin(now * 2.1) * 0.08;
        drawLantern(ctx, st.x + 34, st.y + 28, 0.82, sway2);
        drawLantern(ctx, st.x + st.w - 34, st.y + 28, 0.82, -sway2);
      } else if (tier === 3) {
        // 3阶：复古青砖红木老字号铺 + 木格花窗 + 雕花灯笼
        ctx.fillStyle = 'rgba(92,44,24,0.38)';
        for (var row = 0; row < 6; row++) {
          for (var col = 0; col < 10; col++) {
            var rx = st.x + col * 42 + (row % 2) * 20;
            var ry = st.y + 24 + row * 22;
            ctx.strokeStyle = 'rgba(220,150,80,0.10)';
            ctx.strokeRect(rx, ry, 38, 18);
          }
        }
        ctx.fillStyle = '#5D2312';
        ctx.fillRect(st.x, st.y, st.w, 26);
        ctx.fillStyle = '#D9962B';
        ctx.fillRect(st.x, st.y + 24, st.w, 3);
        ctx.fillStyle = '#6E2A14';
        ctx.fillRect(st.x + 8, st.y + 24, 12, st.h);
        ctx.fillRect(st.x + st.w - 20, st.y + 24, 12, st.h);
        var sway3 = Math.sin(now * 1.9) * 0.07;
        drawLantern(ctx, st.x + 38, st.y + 27, 0.90, sway3);
        drawLantern(ctx, st.x + st.w - 38, st.y + 27, 0.90, -sway3);
      } else if (tier === 4) {
        // 4阶：非遗连锁总店（双层暖阁 + 伴手礼专柜暖灯）
        ctx.fillStyle = '#6A1E10';
        ctx.fillRect(st.x, st.y, st.w, 28);
        ctx.fillStyle = '#FFD25A';
        ctx.fillRect(st.x, st.y + 26, st.w, 3);
        // 两侧暖光伴手礼陈列柜
        fillRoundRect(ctx, st.x + 12, st.y + 42, 46, 72, 6, 'rgba(255,205,110,0.14)', '#D89634', 1.2);
        fillRoundRect(ctx, st.x + st.w - 58, st.y + 42, 46, 72, 6, 'rgba(255,205,110,0.14)', '#D89634', 1.2);
        for (var gb = 0; gb < 3; gb++) {
          fillRoundRect(ctx, st.x + 18, st.y + 49 + gb * 21, 34, 15, 3, '#C93520', '#FFD25A', 0.8);
          fillRoundRect(ctx, st.x + st.w - 52, st.y + 49 + gb * 21, 34, 15, 3, '#C93520', '#FFD25A', 0.8);
        }
        var sway4 = Math.sin(now * 2.0) * 0.06;
        drawLantern(ctx, st.x + 36, st.y + 28, 0.95, sway4);
        drawLantern(ctx, st.x + 76, st.y + 26, 0.72, -sway4);
        drawLantern(ctx, st.x + st.w - 76, st.y + 26, 0.72, sway4);
        drawLantern(ctx, st.x + st.w - 36, st.y + 28, 0.95, -sway4);
      } else {
        // 5阶：百年老汤非遗世家（朱漆飞檐金瓦 + 金光御匾放射辉光）
        var sunG = ctx.createRadialGradient(st.x + st.w * 0.5, st.y + st.h * 0.48, 8, st.x + st.w * 0.5, st.y + st.h * 0.48, st.w * 0.55);
        sunG.addColorStop(0, 'rgba(255,215,95,0.28)');
        sunG.addColorStop(1, 'rgba(255,140,30,0)');
        ctx.fillStyle = sunG;
        ctx.fillRect(st.x, st.y, st.w, st.h);

        // 飞檐金瓦轮廓
        ctx.beginPath();
        ctx.moveTo(st.x, st.y + 30);
        ctx.quadraticCurveTo(st.x + st.w * 0.5, st.y + 16, st.x + st.w, st.y + 30);
        ctx.lineTo(st.x + st.w, st.y);
        ctx.lineTo(st.x, st.y);
        ctx.closePath();
        ctx.fillStyle = '#821D10';
        ctx.fill();
        ctx.strokeStyle = '#FFD25A';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // 朱漆金纹大柱
        fillRoundRect(ctx, st.x + 6, st.y + 26, 16, st.h, 2, '#992214', '#FFD25A', 1.2);
        fillRoundRect(ctx, st.x + st.w - 22, st.y + 26, 16, st.h, 2, '#992214', '#FFD25A', 1.2);
        var sway5 = Math.sin(now * 2.2) * 0.06;
        drawLantern(ctx, st.x + 36, st.y + 27, 1.0, sway5);
        drawLantern(ctx, st.x + 76, st.y + 24, 0.78, -sway5);
        drawLantern(ctx, st.x + st.w - 76, st.y + 24, 0.78, sway5);
        drawLantern(ctx, st.x + st.w - 36, st.y + 27, 1.0, -sway5);
      }

      // 木质操作台面
      var counterY = st.y + st.h * 0.67;
      var counterG = ctx.createLinearGradient(st.x, counterY, st.x, st.y + st.h);
      counterG.addColorStop(0, tier >= 4 ? '#7A3E1D' : '#5E3018');
      counterG.addColorStop(1, '#2D140A');
      ctx.fillStyle = counterG;
      ctx.fillRect(st.x, counterY, st.w, st.y + st.h - counterY);
      ctx.fillStyle = tier >= 4 ? '#FFD25A' : '#B56B2D';
      ctx.fillRect(st.x, counterY, st.w, 2.5);
    }

    // 顶部木质金字匾额
    var plaqueW = Math.min(168, st.w * 0.46);
    var plaqueH = 26;
    var plaqueX = st.x + (st.w - plaqueW) * 0.5;
    var plaqueY = st.y + 5;
    fillRoundRect(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 7, tier >= 4 ? '#7A1B10' : '#3E190C', '#FFD25A', 1.6);
    drawText(ctx, tierObj.plaque, plaqueX + plaqueW * 0.5, plaqueY + plaqueH * 0.52, 'bold 13px "Microsoft YaHei", sans-serif', '#FFD25A');

    // 左下角当前选址胶囊
    var locObj = AIGCUtils.Game.getLocationObj(state.locationId);
    fillRoundRect(ctx, st.x + 8, st.y + st.h - 24, 98, 19, 6, 'rgba(26,12,8,0.78)', '#8E5228', 1);
    drawText(ctx, '📍' + locObj.name, st.x + 57, st.y + st.h - 14, '10px "Microsoft YaHei", sans-serif', '#FFE5B4');

    // 右下角老汤年份与暗线徽章
    var arcsDone = AIGCUtils.EndingsData ? AIGCUtils.EndingsData.countCompletedArcs(state.storyFlags) : 0;
    fillRoundRect(ctx, st.x + st.w - 108, st.y + st.h - 24, 100, 19, 6, 'rgba(26,12,8,0.78)', '#8E5228', 1);
    drawText(ctx, state.brothYears + '年老汤 · 暗线' + arcsDone + '/3', st.x + st.w - 58, st.y + st.h - 14, '10px "Microsoft YaHei", sans-serif', '#FFD25A');

    // ── 排队食客与点单气泡 ──────────────────────────────────────────────────
    drawCustomers(ctx, state, L);

    // ── 沸腾老汤大锅（支持点击搅锅 + 外部 pot-master 替换） ──────────────────
    drawMasterPot(ctx, state, L);

    // 升阶庆祝横幅
    if (state.tierBanner) {
      var tb = state.tierBanner;
      var tAlpha = Math.min(1, tb.life * 2);
      ctx.save();
      ctx.globalAlpha = tAlpha;
      fillRoundRect(ctx, st.x + 18, st.y + 38, st.w - 36, 46, 10, 'rgba(130,28,14,0.94)', '#FFD25A', 2);
      drawText(ctx, '🎉 旺铺跃升第 ' + tb.tier + ' 阶 · ' + tb.name + '！', st.x + st.w * 0.5, st.y + 54, 'bold 13px "Microsoft YaHei", sans-serif', '#FFD25A');
      drawText(ctx, tb.tagline, st.x + st.w * 0.5, st.y + 72, '10px "Microsoft YaHei", sans-serif', '#FFF4DE');
      ctx.restore();
    }

    ctx.restore();
    roundRectPath(ctx, st.x, st.y, st.w, st.h, 14);
    ctx.strokeStyle = tier >= 4 ? '#FFD25A' : '#8A4E25';
    ctx.lineWidth = tier >= 4 ? 1.8 : 1.3;
    ctx.stroke();
  }

  function drawCustomers(ctx, state, L) {
    var slots = L.customerSlots;
    var outfitColors = ['#3B6D8C', '#A64B37', '#4B7D56', '#7A4F8B', '#B87B32', '#4D5C75'];

    for (var i = 0; i < state.customers.length; i++) {
      var c = state.customers[i];
      var pos = slots[c.slot] || slots[0];
      var dish = AIGCUtils.Game.getDishObj(c.dishId);
      var have = state.stock[c.dishId] || 0;
      var sellPrice = AIGCUtils.Game.calcDishSellPrice(c.dishId);
      if (c.isVip) sellPrice = Math.round(sellPrice * 1.38);

      var bounceY = (1 - c.enterAnim) * 18;
      var cx = pos.cx;
      var cy = pos.cy + bounceY;

      // 食客剪影身体与头像
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy + 28, 19, 15, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = c.isVip ? '#8F291A' : outfitColors[c.hue % outfitColors.length];
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy + 6, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#F3C9A4';
      ctx.fill();
      ctx.fillStyle = '#2B1912';
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 12, Math.PI, Math.PI * 2);
      ctx.fill();
      // 笑眼
      ctx.fillStyle = '#2B1912';
      ctx.beginPath();
      ctx.arc(cx - 4, cy + 6, 1.6, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy + 6, 1.6, 0, Math.PI * 2);
      ctx.fill();
      if (c.isVip) {
        drawText(ctx, '👑', cx, cy - 9, '11px sans-serif', '#FFD25A');
      }
      ctx.restore();

      // 点单气泡（点击直接出餐！）
      var bw = 88;
      var bh = 42;
      var bx = Math.max(L.stage.x + 5, Math.min(L.stage.x + L.stage.w - bw - 5, cx - bw * 0.5));
      var by = cy - 48;

      var bgFill = have > 0 ? (c.isVip ? '#5F2312' : '#3C1B0F') : 'rgba(42,24,18,0.86)';
      var borderCol = have > 0 ? (c.isVip ? '#FFD25A' : '#4CD48B') : '#8C6A58';
      fillRoundRect(ctx, bx, by, bw, bh, 9, bgFill, borderCol, have > 0 ? 1.6 : 1.0);

      drawDishIcon(ctx, c.dishId, bx + 17, by + 18, 12);
      drawText(ctx, dish.shortName, bx + 33, by + 13, 'bold 11px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');
      drawText(ctx, have > 0 ? ('+' + sellPrice) : '缺货!', bx + 33, by + 27, 'bold 11px "Microsoft YaHei", sans-serif', have > 0 ? '#FFD25A' : '#EE5A3A', 'left');

      // 耐心条
      var pRatio = Math.max(0, Math.min(1, c.patience / c.maxPatience));
      fillRoundRect(ctx, bx + 6, by + bh - 6, bw - 12, 3.5, 2, 'rgba(0,0,0,0.45)');
      fillRoundRect(ctx, bx + 6, by + bh - 6, (bw - 12) * pRatio, 3.5, 2, pRatio > 0.35 ? '#4CD48B' : '#EE5A3A');

      (function (idx) {
        AIGCUtils.HitZones.add({
          id: 'cust_' + idx,
          x: bx - 4,
          y: by - 4,
          w: bw + 8,
          h: bh + 34,
          onTap: function () { AIGCUtils.Game.serveCustomerByIndex(idx); }
        });
      })(i);
    }
  }

  function drawMasterPot(ctx, state, L) {
    var pot = L.pot;
    var now = state.elapsedSec || 0;
    var aroma = AIGCUtils.Game.computeEffectiveAroma();
    var tier = state.tier || 1;
    var bounce = state.potBounce || 0;
    var sx = 1 + Math.sin(bounce * Math.PI) * 0.11;
    var sy = 1 - Math.sin(bounce * Math.PI) * 0.08;

    ctx.save();
    ctx.translate(pot.cx, pot.cy);
    ctx.scale(sx, sy);

    if (AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.has('pot-master')) {
      var img = AIGCUtils.ArtSlots.get('pot-master');
      var pw = pot.r * 2.6;
      var ph = pot.r * 2.0;
      ctx.drawImage(img, -pw * 0.5, -ph * 0.55, pw, ph);
    } else {
      // 底部阴影与炉火微光
      ctx.beginPath();
      ctx.ellipse(0, pot.r * 0.54, pot.r * 1.12, pot.r * 0.28, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.fill();

      var fireGlow = ctx.createRadialGradient(0, pot.r * 0.56, 4, 0, pot.r * 0.56, pot.r * 0.9);
      fireGlow.addColorStop(0, state.aromaBurstToday ? 'rgba(255,210,70,0.55)' : 'rgba(255,110,30,0.38)');
      fireGlow.addColorStop(1, 'rgba(255,80,10,0)');
      ctx.fillStyle = fireGlow;
      ctx.beginPath();
      ctx.arc(0, pot.r * 0.52, pot.r * 0.9, 0, Math.PI * 2);
      ctx.fill();

      // 双耳（3阶起鎏金铜耳）
      ctx.strokeStyle = tier >= 3 ? '#FFD25A' : '#B57B45';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(-pot.r * 1.02, -pot.r * 0.02, pot.r * 0.24, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pot.r * 1.02, -pot.r * 0.02, pot.r * 0.24, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();

      // 铸铁/铜鼎锅身
      ctx.beginPath();
      ctx.ellipse(0, pot.r * 0.14, pot.r * 1.02, pot.r * 0.54, 0, 0, Math.PI);
      ctx.lineTo(-pot.r * 1.02, -pot.r * 0.14);
      ctx.lineTo(pot.r * 1.02, -pot.r * 0.14);
      ctx.closePath();
      ctx.fillStyle = tier >= 4 ? '#3E1C10' : '#261712';
      ctx.fill();
      ctx.strokeStyle = tier >= 3 ? '#E8A838' : '#7C4B2C';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 锅口外沿
      ctx.beginPath();
      ctx.ellipse(0, -pot.r * 0.14, pot.r * 1.05, pot.r * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = tier >= 3 ? '#E5A235' : '#9E683B';
      ctx.fill();

      // 沸腾焦糖老汤汤面（随香度越来越金亮，鲜度低时泛白沫警示）
      var brothGrad = ctx.createRadialGradient(0, -pot.r * 0.16, 4, 0, -pot.r * 0.14, pot.r * 0.95);
      if (state.brothHealth < 38) {
        brothGrad.addColorStop(0, '#B8894B');
        brothGrad.addColorStop(1, '#5F3B1F');
      } else if (aroma >= 4.0 || state.aromaBurstToday) {
        brothGrad.addColorStop(0, '#FFD45C');
        brothGrad.addColorStop(0.55, '#D45A15');
        brothGrad.addColorStop(1, '#6E1E09');
      } else {
        brothGrad.addColorStop(0, '#EE922A');
        brothGrad.addColorStop(0.6, '#A83B12');
        brothGrad.addColorStop(1, '#5E1A08');
      }
      ctx.beginPath();
      ctx.ellipse(0, -pot.r * 0.14, pot.r * 0.92, pot.r * 0.27, 0, 0, Math.PI * 2);
      ctx.fillStyle = brothGrad;
      ctx.fill();

      // 锅内翻滚气泡与香料浮沉
      for (var b = 0; b < 5; b++) {
        var ph = (now * 2.2 + b * 1.3) % 1;
        var bx = Math.sin(b * 2.7 + now * 0.5) * pot.r * 0.55;
        var by = -pot.r * 0.14 + Math.cos(b * 1.9) * pot.r * 0.10;
        ctx.beginPath();
        ctx.arc(bx, by, 2 + ph * 4.5, 0, Math.PI * 2);
        ctx.strokeStyle = state.brothHealth < 38 ? 'rgba(235,245,215,0.65)' : 'rgba(255,224,135,0.58)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // 锅身香度小铭牌
    fillRoundRect(ctx, -38, pot.r * 0.18, 76, 17, 6, 'rgba(30,12,7,0.88)', '#FFD25A', 1);
    drawText(ctx, '老汤 ' + aroma.toFixed(2) + 'x', 0, pot.r * 0.18 + 9, 'bold 10px "Microsoft YaHei", sans-serif', state.aromaBurstToday ? '#FFEA78' : '#FFD25A');

    ctx.restore();

    AIGCUtils.HitZones.add({
      id: 'pot_stir',
      x: pot.cx - pot.r * 1.1,
      y: pot.cy - pot.r * 0.65,
      w: pot.r * 2.2,
      h: pot.r * 1.35,
      onTap: function () { AIGCUtils.Game.stirPot(); }
    });
  }

  // ── 主操作栏（捞卤出餐 / 搅锅护汤 / 提前打烊） ────────────────────────────
  function drawActionBar(ctx, state, L) {
    var bar = L.actionBar;
    var gap = 6;
    var w1 = Math.round(bar.w * 0.44);
    var w2 = Math.round(bar.w * 0.32);
    var w3 = bar.w - w1 - w2 - gap * 2;

    var comboTxt = state.combo >= 2 ? ('🔥 ' + state.combo + '连击溢价中') : '点此/食客立刻出餐';
    drawButton(ctx, 'btn_serve', bar.x, bar.y, w1, bar.h, {
      r: 11,
      shadow: true,
      gloss: true,
      gradTop: '#E54E2A',
      gradBot: '#A82614',
      border: '#FFD25A',
      label: '🍲 捞卤出餐',
      subLabel: comboTxt,
      font: 'bold 14px "Microsoft YaHei", sans-serif',
      subFont: '10px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.serveNextAvailable(); }
    });

    var needCare = state.brothHealth < 45;
    drawButton(ctx, 'btn_stir', bar.x + w1 + gap, bar.y, w2, bar.h, {
      r: 11,
      shadow: true,
      gloss: true,
      gradTop: needCare ? '#D46A1A' : '#BA6D1C',
      gradBot: needCare ? '#8C3510' : '#7E3D10',
      border: needCare ? '#FF9A68' : '#E8B34A',
      label: needCare ? '⚠ 护汤搅锅' : '🔥 搅锅散香',
      subLabel: needCare ? ('鲜度' + Math.round(state.brothHealth) + '% 速护') : ('蓄香 ' + Math.round(state.stirCharge) + '%'),
      font: 'bold 12px "Microsoft YaHei", sans-serif',
      subFont: '10px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.stirPot(); }
    });

    drawButton(ctx, 'btn_end_day', bar.x + w1 + w2 + gap * 2, bar.y, w3, bar.h, {
      r: 11,
      shadow: true,
      gradTop: '#5B3420',
      gradBot: '#391D12',
      border: '#9E6234',
      label: '🌙 打烊',
      subLabel: Math.max(1, Math.ceil(state.dayTimeLeft)) + '秒',
      font: 'bold 12px "Microsoft YaHei", sans-serif',
      subFont: '10px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.endDayNow(); }
    });
  }

  // ── 底部 4 标签页导航栏 ────────────────────────────────────────────────────
  function drawTabBar(ctx, state, L) {
    var tb = L.tabBar;
    var tabs = [
      { id: 'market', label: '📈 行情' },
      { id: 'spices', label: '🌿 老汤' },
      { id: 'stall', label: '🏮 升铺' },
      { id: 'codex', label: '📖 图鉴' }
    ];
    var gap = 5;
    var tw = (tb.w - gap * 3) / 4;
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      var active = state.activeTab === t.id;
      var tx = tb.x + i * (tw + gap);
      (function (tabId) {
        drawButton(ctx, 'tab_' + tabId, tx, tb.y, tw, tb.h, {
          r: 9,
          gradTop: active ? '#D97B24' : '#3C1E13',
          gradBot: active ? '#9A4312' : '#2A130C',
          border: active ? '#FFD25A' : '#6E3C20',
          label: t.label,
          font: active ? 'bold 12px "Microsoft YaHei", sans-serif' : '12px "Microsoft YaHei", sans-serif',
          color: active ? '#FFF9EB' : '#D4B494',
          onTap: function () { AIGCUtils.Game.setTab(tabId); }
        });
      })(t.id);
    }
  }

  // ── 底部内容抽屉（4 大标签页） ─────────────────────────────────────────────
  function drawDrawer(ctx, state, L) {
    var dr = L.drawer;
    var P = AIGCUtils.C.PALETTE;
    fillRoundRect(ctx, dr.x, dr.y, dr.w, dr.h, 12, 'rgba(34,16,10,0.94)', P.cardBorder, 1.3);

    if (state.activeTab === 'market') drawMarketDrawer(ctx, state, dr);
    else if (state.activeTab === 'spices') drawSpicesDrawer(ctx, state, dr);
    else if (state.activeTab === 'stall') drawStallDrawer(ctx, state, dr);
    else drawCodexDrawer(ctx, state, dr);
  }

  function drawMarketDrawer(ctx, state, dr) {
    var pad = 7;
    var topH = 29;
    var cycle = state.todayCycle || { label: '行情平稳期' };

    // 顶部行情周期 + 激励点2（明日肉价内幕）
    fillRoundRect(ctx, dr.x + pad, dr.y + 6, dr.w * 0.49 - pad, topH, 8, '#462113', '#8B4D25', 1);
    drawText(ctx, '📊 ' + cycle.label, dr.x + pad + (dr.w * 0.49 - pad) * 0.5, dr.y + 6 + topH * 0.52, 'bold 11px "Microsoft YaHei", sans-serif', '#FFE4B5');

    var intelUnlocked = state.intelUnlockedDay === state.day;
    drawButton(ctx, 'rew_market_intel', dr.x + dr.w * 0.50, dr.y + 6, dr.w * 0.50 - pad, topH, {
      r: 8,
      gradTop: intelUnlocked ? '#277E54' : '#CF7B1E',
      gradBot: intelUnlocked ? '#195438' : '#8E4310',
      border: '#FFD25A',
      label: intelUnlocked ? '✓ 查看明日内幕' : '▶ 明日肉价内幕',
      font: 'bold 11px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.triggerMarketIntelReward(); }
    });

    // 6 道卤菜实时行情与快捷买1/买3/抛1
    var dishes = AIGCUtils.C.DISHES;
    var listY = dr.y + 6 + topH + 5;
    var availH = dr.h - (topH + 16);
    var rowGap = 3;
    var rowH = Math.max(24, Math.floor((availH - rowGap * (dishes.length - 1)) / dishes.length));

    for (var i = 0; i < dishes.length; i++) {
      var d = dishes[i];
      var m = state.todayMarket[d.id] || { buyPrice: d.baseCost, wholesalePrice: d.baseCost, label: '平稳', arrow: '—', color: '#C9A26E' };
      var stock = state.stock[d.id] || 0;
      var ry = listY + i * (rowH + rowGap);

      fillRoundRect(ctx, dr.x + pad, ry, dr.w - pad * 2, rowH, 7, 'rgba(54,27,16,0.88)', '#68381E', 1);
      drawDishIcon(ctx, d.id, dr.x + pad + 15, ry + rowH * 0.5, Math.min(11, rowH * 0.40));

      var textX = dr.x + pad + 31;
      drawText(ctx, d.shortName + ' 库:' + stock, textX, ry + rowH * 0.34, 'bold 11px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');
      drawText(ctx, '进' + m.buyPrice + ' · ' + m.arrow + m.label, textX, ry + rowH * 0.72, '10px "Microsoft YaHei", sans-serif', m.color, 'left');

      var bH = Math.min(22, rowH - 5);
      var bY = ry + (rowH - bH) * 0.5;
      var wSell = 44;
      var wBuy3 = 44;
      var wBuy1 = 44;
      var xSell = dr.x + dr.w - pad - wSell - 3;
      var xBuy3 = xSell - wBuy3 - 3;
      var xBuy1 = xBuy3 - wBuy1 - 3;

      (function (dishId, buyP, hasStock) {
        drawButton(ctx, 'buy_' + dishId + '_1', xBuy1, bY, wBuy1, bH, {
          r: 6,
          bg: state.funds >= buyP ? '#2A7F54' : '#3C2720',
          border: state.funds >= buyP ? '#58D68D' : '#6A4D40',
          label: '买1',
          font: 'bold 11px "Microsoft YaHei", sans-serif',
          onTap: function () { AIGCUtils.Game.buyDish(dishId, 1); }
        });
        drawButton(ctx, 'buy_' + dishId + '_3', xBuy3, bY, wBuy3, bH, {
          r: 6,
          bg: state.funds >= buyP * 3 ? '#1F6A47' : '#3C2720',
          border: state.funds >= buyP * 3 ? '#58D68D' : '#6A4D40',
          label: '买3',
          font: 'bold 11px "Microsoft YaHei", sans-serif',
          onTap: function () { AIGCUtils.Game.buyDish(dishId, 3); }
        });
        drawButton(ctx, 'sell_' + dishId, xSell, bY, wSell, bH, {
          r: 6,
          bg: hasStock ? '#B3531C' : '#35221B',
          border: hasStock ? '#F5B53F' : '#5E4032',
          label: '抛1',
          font: 'bold 11px "Microsoft YaHei", sans-serif',
          color: hasStock ? '#FFF6E5' : '#8F7160',
          onTap: function () { AIGCUtils.Game.wholesaleDish(dishId); }
        });
      })(d.id, m.buyPrice, stock > 0);
    }
  }

  function drawSpicesDrawer(ctx, state, dr) {
    var pad = 7;
    var rewH = 28;
    var halfW = (dr.w - pad * 2 - 5) * 0.5;

    // 激励点1（祖传老汤爆香） & 激励点3（免费解锁顶级卤牛肉秘方）
    drawButton(ctx, 'rew_broth_burst', dr.x + pad, dr.y + 6, halfW, rewH, {
      r: 8,
      gradTop: state.aromaBurstToday ? '#267C52' : '#D95322',
      gradBot: state.aromaBurstToday ? '#195438' : '#942810',
      border: '#FFD25A',
      label: state.aromaBurstToday ? '✓ 今日老汤已爆香' : '▶ 祖传老汤爆香',
      font: 'bold 11px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.triggerBrothBurstReward(); }
    });
    drawButton(ctx, 'rew_beef_secret', dr.x + pad + halfW + 5, dr.y + 6, halfW, rewH, {
      r: 8,
      gradTop: state.beefSecretUnlocked ? '#267C52' : '#C77A1C',
      gradBot: state.beefSecretUnlocked ? '#195438' : '#85400F',
      border: '#FFD25A',
      label: state.beefSecretUnlocked ? '✓ 卤牛肉秘方+45%' : '▶ 解锁卤牛肉秘方',
      font: 'bold 11px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.triggerBeefSecretReward(); }
    });

    // 第二条：老汤瓶颈状态 + 翻页切换（君臣8味 / 佐使+护汤）
    var subY = dr.y + 6 + rewH + 5;
    var subH = 24;
    var broken = AIGCUtils.Game.isBottleneckBroken();
    var synergy = AIGCUtils.Game.hasRoleSynergy();
    var infoW = dr.w - pad * 2 - 134;
    fillRoundRect(ctx, dr.x + pad, subY, infoW, subH, 6, '#462113', '#854B27', 1);
    var statusTxt = (broken ? '✨上限6.0x' : '🔒4.2x瓶颈') + (synergy ? ' · 四合汤!' : ' · 凑君臣佐使');
    drawText(ctx, statusTxt, dr.x + pad + infoW * 0.5, subY + subH * 0.52, 'bold 10px "Microsoft YaHei", sans-serif', broken ? '#FFD25A' : '#FFE4B5');

    var p0 = state.spicePage === 0;
    drawButton(ctx, 'sp_page_0', dr.x + pad + infoW + 4, subY, 63, subH, {
      r: 6,
      bg: p0 ? '#C96A1E' : '#3C1E13',
      border: p0 ? '#FFD25A' : '#6E3C20',
      label: '君臣8味',
      font: 'bold 10px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.setSpicePage(0); }
    });
    drawButton(ctx, 'sp_page_1', dr.x + pad + infoW + 71, subY, 63, subH, {
      r: 6,
      bg: !p0 ? '#27826E' : '#3C1E13',
      border: !p0 ? '#FFD25A' : '#6E3C20',
      label: '佐使+护汤',
      font: 'bold 10px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.setSpicePage(1); }
    });

    var gridY = subY + subH + 5;
    var gridH = dr.y + dr.h - gridY - 6;
    var spices = AIGCUtils.C.SPICES;
    var colGap = 5;
    var rowGap = 4;
    var colW = (dr.w - pad * 2 - colGap) * 0.5;

    if (p0) {
      // 君臣 8 味（2列 × 4行）
      var rH = Math.max(24, Math.floor((gridH - rowGap * 3) / 4));
      for (var i = 0; i < 8 && i < spices.length; i++) {
        var sp = spices[i];
        var col = i % 2;
        var row = Math.floor(i / 2);
        drawSpiceCell(ctx, state, sp, dr.x + pad + col * (colW + colGap), gridY + row * (rH + rowGap), colW, rH);
      }
    } else {
      // 佐使 4 味（2列 × 2行） + 2 张防发酸护汤养护卡
      var rH2 = Math.max(28, Math.floor((gridH - rowGap * 2) / 3));
      for (var j = 8; j < 12 && j < spices.length; j++) {
        var sp2 = spices[j];
        var idx = j - 8;
        var c2 = idx % 2;
        var r2 = Math.floor(idx / 2);
        drawSpiceCell(ctx, state, sp2, dr.x + pad + c2 * (colW + colGap), gridY + r2 * (rH2 + rowGap), colW, rH2);
      }
      // 底部防发酸老汤养护卡
      var careY = gridY + 2 * (rH2 + rowGap);
      var careSkim = AIGCUtils.C.BROTH_CARE.skim;
      var careBone = AIGCUtils.C.BROTH_CARE.bone;
      drawButton(ctx, 'care_skim', dr.x + pad, careY, colW, rH2, {
        r: 8,
        gradTop: '#247D6B',
        gradBot: '#165246',
        border: '#76E2C8',
        label: '🥄 ' + careSkim.name,
        subLabel: '-' + careSkim.cost + '元 -' + careSkim.staminaCost + '精 | 鲜+' + careSkim.healthAdd,
        font: 'bold 11px "Microsoft YaHei", sans-serif',
        subFont: '9px "Microsoft YaHei", sans-serif',
        onTap: function () { AIGCUtils.Game.maintainBroth('skim'); }
      });
      drawButton(ctx, 'care_bone', dr.x + pad + colW + colGap, careY, colW, rH2, {
        r: 8,
        gradTop: '#B5631E',
        gradBot: '#7A3810',
        border: '#FFD25A',
        label: '🦴 ' + careBone.name,
        subLabel: '-' + careBone.cost + '元 -' + careBone.staminaCost + '精 | 鲜+' + careBone.healthAdd + ' 香+',
        font: 'bold 11px "Microsoft YaHei", sans-serif',
        subFont: '9px "Microsoft YaHei", sans-serif',
        onTap: function () { AIGCUtils.Game.maintainBroth('bone'); }
      });
    }
  }

  function drawSpiceCell(ctx, state, sp, x, y, w, h) {
    var lv = state.spiceLevels[sp.id] || 0;
    var isMax = lv >= sp.maxLv;
    var cost = AIGCUtils.Game.getSpiceNextCost(sp);
    var canBuy = !isMax && state.funds >= cost;

    var roleCol = sp.role === '君' ? '#CC3520' : (sp.role === '臣' ? '#D97B24' : (sp.role === '佐' ? '#258F86' : '#B5891E'));
    fillRoundRect(ctx, x, y, w, h, 8, lv > 0 ? 'rgba(68,33,17,0.92)' : 'rgba(46,22,13,0.86)', lv > 0 ? '#C98234' : '#6A3A20', 1);

    // 君/臣/佐/使 角色小徽章
    fillRoundRect(ctx, x + 5, y + 5, 16, 16, 4, roleCol);
    drawText(ctx, sp.role, x + 13, y + 13.5, 'bold 10px "Microsoft YaHei", sans-serif', '#FFF6E5');

    drawText(ctx, sp.name, x + 25, y + h * 0.34, 'bold 11px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');
    var stars = '';
    for (var s = 0; s < sp.maxLv; s++) stars += (s < lv ? '★' : '☆');
    drawText(ctx, stars + ' +' + sp.aromaAdd.toFixed(2) + 'x', x + 25, y + h * 0.72, '9px "Microsoft YaHei", sans-serif', '#DFC3A0', 'left');

    var btnW = 46;
    var btnH = Math.min(20, h - 6);
    drawButton(ctx, 'spice_' + sp.id, x + w - btnW - 4, y + (h - btnH) * 0.5, btnW, btnH, {
      r: 6,
      bg: isMax ? '#277D52' : (canBuy ? '#C96E1E' : '#3C241B'),
      border: isMax ? '#58D68D' : (canBuy ? '#FFD25A' : '#664334'),
      label: isMax ? '满级' : (cost + '元'),
      font: 'bold 10px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.upgradeSpice(sp.id); }
    });
  }

  function drawStallDrawer(ctx, state, dr) {
    var pad = 7;
    var tiers = AIGCUtils.C.TIERS;
    var curTier = state.tier || 1;
    var nextObj = curTier < tiers.length ? tiers[curTier] : null;

    // 顶部：5 阶店铺跃升进度条
    var roadH = 34;
    fillRoundRect(ctx, dr.x + pad, dr.y + 6, dr.w - pad * 2, roadH, 8, '#462113', '#9D5728', 1);
    var roadLabel = nextObj
      ? ('当前 ' + curTier + '阶 · 距第' + nextObj.tier + '阶「' + nextObj.name + '」差 ' + Math.max(0, nextObj.threshold - state.totalRevenue) + ' 营业额')
      : '🏆 已登顶 5阶「百年老汤非遗世家」全城最高阶！';
    drawText(ctx, roadLabel, dr.x + dr.w * 0.5, dr.y + 16, 'bold 10px "Microsoft YaHei", sans-serif', '#FFD25A');
    var barW = dr.w - pad * 2 - 16;
    var prog = nextObj ? Math.min(1, state.totalRevenue / Math.max(1, nextObj.threshold)) : 1;
    fillRoundRect(ctx, dr.x + pad + 8, dr.y + 27, barW, 7, 3, 'rgba(0,0,0,0.45)');
    fillRoundRect(ctx, dr.x + pad + 8, dr.y + 27, Math.max(6, barW * prog), 7, 3, '#F09B2E');

    // 中间：3 条回旋镖暗线实时进度
    var arcY = dr.y + 6 + roadH + 5;
    var arcH = 22;
    var flags = state.storyFlags || {};
    var arcs = [
      { name: '①中药老掌柜', done: !!flags.herbalist_complete, active: !!flags.herbalist_respect || !!flags.herbalist_snub },
      { name: '②连锁围剿战', done: !!flags.chain_won, active: !!flags.chain_refused || !!flags.chain_intel },
      { name: '③雨夜护锅险', done: !!flags.pot_saved_community, active: flags.regulars_bond !== undefined }
    ];
    var aw = (dr.w - pad * 2 - 8) / 3;
    for (var a = 0; a < 3; a++) {
      var ax = dr.x + pad + a * (aw + 4);
      var ac = arcs[a];
      fillRoundRect(ctx, ax, arcY, aw, arcH, 6, ac.done ? '#1E5E42' : (ac.active ? '#5A2B16' : '#321810'), ac.done ? '#4CD48B' : '#7D4524', 1);
      var tag = ac.done ? '✓' : (ac.active ? '●' : '○');
      drawText(ctx, tag + ac.name, ax + aw * 0.5, arcY + arcH * 0.52, 'bold 10px "Microsoft YaHei", sans-serif', ac.done ? '#A9F5CB' : '#FFE4B5');
    }

    // 4 大摊位选址卡片
    var locs = AIGCUtils.C.LOCATIONS;
    var locY = arcY + arcH + 5;
    var availH = dr.y + dr.h - locY - 6;
    var lGap = 4;
    var lH = Math.max(26, Math.floor((availH - lGap * (locs.length - 1)) / locs.length));

    for (var i = 0; i < locs.length; i++) {
      var loc = locs[i];
      var isHere = state.locationId === loc.id;
      var locked = state.day < (loc.minDay || 1) || state.reputation < (loc.minRep || 0);
      var ly = locY + i * (lH + lGap);

      fillRoundRect(ctx, dr.x + pad, ly, dr.w - pad * 2, lH, 8, isHere ? 'rgba(84,38,16,0.94)' : 'rgba(48,23,14,0.88)', isHere ? '#FFD25A' : '#6A3A20', isHere ? 1.5 : 1);
      drawText(ctx, loc.name + ' (' + loc.priceMult + 'x客单 · 租' + loc.rent + ')', dr.x + pad + 8, ly + lH * 0.34, 'bold 11px "Microsoft YaHei", sans-serif', isHere ? '#FFD25A' : '#FFF6E5', 'left');
      drawText(ctx, loc.desc, dr.x + pad + 8, ly + lH * 0.72, '9.5px "Microsoft YaHei", sans-serif', '#DFC3A0', 'left');

      var bW = 58;
      var bH = Math.min(22, lH - 6);
      (function (lid, here, isLocked) {
        drawButton(ctx, 'loc_' + lid, dr.x + dr.w - pad - bW - 5, ly + (lH - bH) * 0.5, bW, bH, {
          r: 6,
          bg: here ? '#277D52' : (isLocked ? '#3A251D' : '#C96E1E'),
          border: here ? '#58D68D' : (isLocked ? '#664334' : '#FFD25A'),
          label: here ? '出摊中' : (isLocked ? '未达标' : '迁址'),
          font: 'bold 10px "Microsoft YaHei", sans-serif',
          onTap: function () { AIGCUtils.Game.switchLocation(lid); }
        });
      })(loc.id, isHere, locked);
    }
  }

  function drawCodexDrawer(ctx, state, dr) {
    var pad = 7;
    var prof = AIGCUtils.Game.getProfile() || {};
    var sub = state.codexSubTab || 'spices';

    var tabs = [
      { id: 'spices', label: '12味香料(' + Object.keys(prof.discoveredSpices || {}).length + '/12)' },
      { id: 'dishes', label: '招牌与秘方' },
      { id: 'endings', label: '6大结局墙(' + Object.keys(prof.unlockedEndings || {}).length + '/6)' }
    ];
    var tw = (dr.w - pad * 2 - 8) / 3;
    for (var i = 0; i < 3; i++) {
      var t = tabs[i];
      var act = sub === t.id;
      (function (sid) {
        drawButton(ctx, 'codex_' + sid, dr.x + pad + i * (tw + 4), dr.y + 6, tw, 24, {
          r: 7,
          bg: act ? '#C96E1E' : '#3C1E13',
          border: act ? '#FFD25A' : '#6E3C20',
          label: t.label,
          font: 'bold 10px "Microsoft YaHei", sans-serif',
          onTap: function () { AIGCUtils.Game.setCodexSubTab(sid); }
        });
      })(t.id);
    }

    var bodyY = dr.y + 35;
    var bodyH = dr.y + dr.h - bodyY - 6;

    if (sub === 'spices') {
      var spices = AIGCUtils.C.SPICES;
      var cw = (dr.w - pad * 2 - 8) / 3;
      var rh = Math.max(26, Math.floor((bodyH - 12) / 4));
      for (var s = 0; s < spices.length; s++) {
        var sp = spices[s];
        var discLv = (prof.discoveredSpices && prof.discoveredSpices[sp.id]) || 0;
        var sx = dr.x + pad + (s % 3) * (cw + 4);
        var sy = bodyY + Math.floor(s / 3) * (rh + 4);
        fillRoundRect(ctx, sx, sy, cw, rh, 7, discLv > 0 ? '#4B2414' : '#26140D', discLv > 0 ? '#C98234' : '#53301D', 1);
        drawText(ctx, '[' + sp.role + ']' + sp.name, sx + cw * 0.5, sy + rh * 0.35, 'bold 10px "Microsoft YaHei", sans-serif', discLv > 0 ? '#FFD25A' : '#856554');
        drawText(ctx, discLv > 0 ? ('最高Lv.' + discLv) : '未收录', sx + cw * 0.5, sy + rh * 0.72, '9px "Microsoft YaHei", sans-serif', discLv > 0 ? '#A9F5CB' : '#6A4E40');
      }
    } else if (sub === 'dishes') {
      var dishes = AIGCUtils.C.DISHES;
      var dcw = (dr.w - pad * 2 - 5) * 0.5;
      var drh = Math.max(24, Math.floor((bodyH - 36) / 3));
      for (var d = 0; d < dishes.length; d++) {
        var dish = dishes[d];
        var rec = prof.discoveredDishes && prof.discoveredDishes[dish.id];
        var dx = dr.x + pad + (d % 2) * (dcw + 5);
        var dy = bodyY + Math.floor(d / 2) * (drh + 3);
        fillRoundRect(ctx, dx, dy, dcw, drh, 7, rec ? '#4B2414' : '#26140D', rec ? '#C98234' : '#53301D', 1);
        drawDishIcon(ctx, dish.id, dx + 14, dy + drh * 0.5, 10);
        drawText(ctx, dish.shortName + ' · ' + dish.tag, dx + 28, dy + drh * 0.34, 'bold 10px "Microsoft YaHei", sans-serif', rec ? '#FFF6E5' : '#8D6C5B', 'left');
        drawText(ctx, rec ? ('累计' + rec.count + '份 · 最高' + rec.bestPrice + '元') : '尚未出餐收录', dx + 28, dy + drh * 0.72, '9px "Microsoft YaHei", sans-serif', rec ? '#FFD25A' : '#6A4E40', 'left');
      }
      // 底部3项秘传工艺
      var crafts = (AIGCUtils.EndingsData && AIGCUtils.EndingsData.SECRET_CRAFTS) || [];
      var cy = bodyY + 3 * (drh + 3) + 2;
      var crw = (dr.w - pad * 2 - 8) / 3;
      for (var c = 0; c < crafts.length; c++) {
        var cr = crafts[c];
        var hasC = prof.unlockedCrafts && prof.unlockedCrafts[cr.id];
        var cx = dr.x + pad + c * (crw + 4);
        fillRoundRect(ctx, cx, cy, crw, 26, 6, hasC ? '#1D593F' : '#26140D', hasC ? '#4CD48B' : '#53301D', 1);
        drawText(ctx, (hasC ? '✓' : '🔒') + cr.name.slice(0, 6), cx + crw * 0.5, cy + 13, 'bold 9.5px "Microsoft YaHei", sans-serif', hasC ? '#A9F5CB' : '#8C6C5A');
      }
    } else {
      // 6 大结局成就墙
      var endings = (AIGCUtils.EndingsData && AIGCUtils.EndingsData.ENDINGS) || [];
      var ecw = (dr.w - pad * 2 - 5) * 0.5;
      var erh = Math.max(36, Math.floor((bodyH - 12) / 3));
      for (var e = 0; e < endings.length; e++) {
        var en = endings[e];
        var got = prof.unlockedEndings && prof.unlockedEndings[en.id];
        var ex = dr.x + pad + (e % 2) * (ecw + 5);
        var ey = bodyY + Math.floor(e / 2) * (erh + 4);
        fillRoundRect(ctx, ex, ey, ecw, erh, 8, got ? '#542614' : '#26140D', got ? en.color : '#53301D', got ? 1.4 : 1);
        drawText(ctx, (got ? '🏆 ' : '🔒 ') + en.title, ex + 8, ey + erh * 0.34, 'bold 10.5px "Microsoft YaHei", sans-serif', got ? en.color : '#9A7966', 'left');
        var subLine = got ? (en.rank + ' · 最高' + (got.bestRev || 0)) : en.hint.slice(0, 14) + '…';
        drawText(ctx, subLine, ex + 8, ey + erh * 0.72, '9px "Microsoft YaHei", sans-serif', got ? '#FFE7BA' : '#735748', 'left');
      }
    }
  }

  // ── 粒子、飘字与 Toast ─────────────────────────────────────────────────────
  function drawEffects(ctx, state, L) {
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];
      var a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (p.kind === 'steam' ? (1.6 - a * 0.6) : a), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (var f = 0; f < state.floats.length; f++) {
      var fl = state.floats[f];
      var fa = Math.max(0, Math.min(1, fl.life / fl.maxLife));
      ctx.save();
      ctx.globalAlpha = fa;
      ctx.font = 'bold ' + fl.size + 'px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(32,12,6,0.92)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    if (state.toast) {
      var t = state.toast;
      var ta = Math.min(1, t.life * 2.5);
      ctx.save();
      ctx.globalAlpha = ta;
      ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      var tw = Math.min(L.innerW - 12, ctx.measureText(t.text).width + 26);
      var tx = (L.w - tw) * 0.5;
      var ty = L.stage.y + 8;
      fillRoundRect(ctx, tx, ty, tw, 28, 14, 'rgba(26,11,7,0.94)', t.color || '#FFD25A', 1.3);
      drawText(ctx, t.text, L.w * 0.5, ty + 14.5, 'bold 11.5px "Microsoft YaHei", sans-serif', t.color || '#FFD25A');
      ctx.restore();
    }
  }

  // ── 全类型弹窗系统（剧情/暗线/生死考/日结/VIP/预览激励/人生战报卡） ────────
  function drawModal(ctx, state, L) {
    var m = state.modal;
    if (!m) return;

    ctx.fillStyle = 'rgba(12,5,3,0.78)';
    ctx.fillRect(0, 0, L.w, L.h);

    var safeTop = L.topY + 4;
    var safeBot = L.bottomLimit - 4;
    var maxModalH = safeBot - safeTop;
    var mw = Math.min(L.w - 22, 362);
    var mx = (L.w - mw) * 0.5;

    if (m.type === 'choice_event') {
      drawChoiceEventModal(ctx, state, m, mx, safeTop, mw, maxModalH);
    } else if (m.type === 'daily_ledger') {
      drawDailyLedgerModal(ctx, state, m, mx, safeTop, mw, maxModalH);
    } else if (m.type === 'vip_order') {
      drawVipOrderModal(ctx, state, m, mx, safeTop, mw, maxModalH);
    } else if (m.type === 'market_intel') {
      drawMarketIntelModal(ctx, state, m, mx, safeTop, mw, maxModalH);
    } else if (m.type === 'reward_preview') {
      drawRewardPreviewModal(ctx, state, m, mx, safeTop, mw, maxModalH);
    } else if (m.type === 'hospital') {
      drawSimpleInfoModal(ctx, state, m, mx, safeTop, mw, maxModalH);
    } else if (m.type === 'ending_report') {
      drawEndingReportModal(ctx, state, m, mx, safeTop, mw, maxModalH);
    }
  }

  function drawChoiceEventModal(ctx, state, m, mx, safeTop, mw, maxH) {
    var bodyLines = wrapLines(ctx, m.body, mw - 30, '12.5px "Microsoft YaHei", sans-serif');
    var choices = m.choices || [];
    var choiceH = choices.length >= 3 ? 62 : 68;
    var headerH = 74;
    var bodyH = bodyLines.length * 18 + 14;
    var totalH = Math.min(maxH, headerH + bodyH + choices.length * (choiceH + 8) + 22);
    var my = safeTop + Math.max(0, (maxH - totalH) * 0.45);

    var borderCol = m.isExam ? '#FF7043' : (m.isArc ? '#FFD25A' : '#D48A3B');
    fillRoundRect(ctx, mx, my, mw, totalH, 16, '#2B140C', borderCol, 2);

    // 顶部人物情绪头像 + 分类标签 + 标题
    drawCharacterPortrait(ctx, m.speaker || 'self', m.mood || 'warm', mx + 40, my + 40, 26);

    var badgeBg = m.isExam ? '#A62414' : (m.isArc ? '#9A5A12' : '#4C2816');
    fillRoundRect(ctx, mx + 76, my + 12, mw - 90, 20, 6, badgeBg, borderCol, 1);
    drawText(ctx, m.badge || '市井奇遇', mx + 82, my + 22.5, 'bold 10.5px "Microsoft YaHei", sans-serif', '#FFD25A', 'left');

    var titleLines = wrapLines(ctx, m.title, mw - 92, 'bold 14px "Microsoft YaHei", sans-serif');
    drawText(ctx, titleLines[0] || '', mx + 76, my + 47, 'bold 14px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');
    if (titleLines[1]) {
      drawText(ctx, titleLines[1], mx + 76, my + 63, 'bold 13px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');
    }

    // 剧情正文卡片
    var boxY = my + headerH + 4;
    fillRoundRect(ctx, mx + 12, boxY, mw - 24, bodyH, 10, 'rgba(54,26,15,0.86)', '#6E3C20', 1);
    for (var l = 0; l < bodyLines.length; l++) {
      drawText(ctx, bodyLines[l], mx + 20, boxY + 15 + l * 18, '12.5px "Microsoft YaHei", sans-serif', '#FFF0D6', 'left');
    }

    // 选项按钮（含清晰因果预览标签，不溢出）
    var cy = boxY + bodyH + 10;
    for (var i = 0; i < choices.length; i++) {
      var ch = choices[i];
      var isSpecial = !!ch.requireFlag;
      fillRoundRect(ctx, mx + 12, cy, mw - 24, choiceH, 11, isSpecial ? '#5E3410' : '#442013', isSpecial ? '#FFD25A' : '#B56B2D', isSpecial ? 1.8 : 1.3);

      var optLines = wrapLines(ctx, (i + 1) + '. ' + ch.text, mw - 42, 'bold 12px "Microsoft YaHei", sans-serif');
      drawText(ctx, optLines[0] || '', mx + 20, cy + 16, 'bold 12px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');
      if (optLines[1]) {
        drawText(ctx, optLines[1], mx + 20, cy + 31, 'bold 11.5px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');
      }

      // 因果预览标签条
      var tags = ch.tags || [];
      var tagX = mx + 20;
      var tagY = cy + choiceH - 18;
      for (var t = 0; t < tags.length; t++) {
        var tg = tags[t];
        ctx.font = 'bold 9.5px "Microsoft YaHei", sans-serif';
        var tw = ctx.measureText(tg).width + 10;
        if (tagX + tw > mx + mw - 18) break;
        var isNeg = tg.indexOf('-') >= 0 || tg.indexOf('错失') >= 0;
        var isGood = tg.indexOf('+') >= 0 || tg.indexOf('解锁') >= 0 || tg.indexOf('暗线') >= 0 || tg.indexOf('人情') >= 0 || tg.indexOf('6.0x') >= 0;
        var tBg = isNeg ? 'rgba(170,45,28,0.55)' : (isGood ? 'rgba(35,130,85,0.55)' : 'rgba(160,105,30,0.50)');
        var tCol = isNeg ? '#FFB5A5' : (isGood ? '#B8F7D4' : '#FFE4A8');
        fillRoundRect(ctx, tagX, tagY, tw, 14, 4, tBg);
        drawText(ctx, tg, tagX + tw * 0.5, tagY + 7.5, 'bold 9.5px "Microsoft YaHei", sans-serif', tCol);
        tagX += tw + 4;
      }

      (function (choiceIdx, bx, by, bw, bh) {
        AIGCUtils.HitZones.add({
          id: 'modal_choice_' + choiceIdx,
          x: bx,
          y: by,
          w: bw,
          h: bh,
          modal: true,
          onTap: function () { AIGCUtils.Game.applyStoryChoice(choiceIdx); }
        });
      })(i, mx + 12, cy, mw - 24, choiceH);

      cy += choiceH + 8;
    }
  }

  function drawDailyLedgerModal(ctx, state, m, mx, safeTop, mw, maxH) {
    var mh = Math.min(maxH, 344);
    var my = safeTop + Math.max(0, (maxH - mh) * 0.45);
    fillRoundRect(ctx, mx, my, mw, mh, 16, '#2D150D', '#FFD25A', 2);

    drawText(ctx, '🏮 第 ' + m.day + ' 天 · 打烊账本', mx + mw * 0.5, my + 28, 'bold 17px "Microsoft YaHei", sans-serif', '#FFD25A');
    fillRoundRect(ctx, mx + 14, my + 48, mw - 28, 152, 10, 'rgba(54,26,15,0.88)', '#7D4524', 1);

    var rows = [
      ['今日营业额', '+' + m.dayRevenue + ' 银元（出餐 ' + m.dayServed + ' 份）', '#FFD25A'],
      ['摊位日租结算', m.rentCost > 0 ? ('-' + m.rentCost + ' 银元') : '免租', m.rentCost > 0 ? '#EE8A62' : '#4CD48B'],
      ['老汤鲜度 / 香度', m.brothHealth + '%  |  ' + m.aroma.toFixed(2) + 'x', m.sourWarning ? '#EE5A3A' : '#4CD48B'],
      ['隔夜鲜货损耗', m.spoiledCount > 0 ? ('损 ' + m.spoiledCount + ' 份（记得尾货高抛）') : '零损耗，清仓漂亮！', m.spoiledCount > 0 ? '#F09B2E' : '#4CD48B'],
      ['明日市场风向', m.nextCycleLabel, '#FFE4B5']
    ];
    for (var i = 0; i < rows.length; i++) {
      var ry = my + 66 + i * 26;
      drawText(ctx, rows[i][0], mx + 24, ry, '12px "Microsoft YaHei", sans-serif', '#DFC3A0', 'left');
      drawText(ctx, rows[i][1], mx + mw - 24, ry, 'bold 12px "Microsoft YaHei", sans-serif', rows[i][2], 'right');
    }

    var warnTxt = '';
    if (m.sourWarning) warnTxt = '⚠ 老汤今夜险些发酸，已紧急抢救（口碑-7），明天记得护汤！';
    else if (m.bailout > 0) warnTxt = '💛 街坊预付定金 +' + m.bailout + ' 银元助你明天继续支摊！';
    else warnTxt = '老板睡个好觉，精力已自动恢复 +42 点！';
    drawText(ctx, warnTxt, mx + mw * 0.5, my + 216, '11px "Microsoft YaHei", sans-serif', m.sourWarning ? '#FF9A80' : '#A9F5CB');

    // 快捷入口：明日肉价内幕
    drawButton(ctx, 'ledger_intel', mx + 16, my + 234, mw - 32, 38, {
      r: 10,
      modal: true,
      gradTop: '#C9781E',
      gradBot: '#8A4210',
      border: '#FFD25A',
      label: state.intelUnlockedDay === state.day ? '✓ 查看明日肉价内幕' : '▶ 明日肉价行情早知道',
      font: 'bold 13px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.triggerMarketIntelReward(); }
    });

    drawButton(ctx, 'ledger_next', mx + 16, my + 282, mw - 32, 46, {
      r: 11,
      modal: true,
      shadow: true,
      gloss: true,
      gradTop: '#E54E2A',
      gradBot: '#A82614',
      border: '#FFD25A',
      label: '开启第 ' + Math.min(AIGCUtils.C.MAX_DAYS, m.day + 1) + ' 天出摊 →',
      font: 'bold 15px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.advanceToNextDay(); }
    });
  }

  function drawVipOrderModal(ctx, state, m, mx, safeTop, mw, maxH) {
    var mh = Math.min(maxH, 322);
    var my = safeTop + Math.max(0, (maxH - mh) * 0.45);
    fillRoundRect(ctx, mx, my, mw, mh, 16, '#2E140C', '#FFD25A', 2);

    drawCharacterPortrait(ctx, 'vip', 'happy', mx + 44, my + 42, 26);
    fillRoundRect(ctx, mx + 80, my + 14, 128, 20, 6, '#9A4A12', '#FFD25A', 1);
    drawText(ctx, m.badge || '豪客包锅大单', mx + 144, my + 24.5, 'bold 10.5px "Microsoft YaHei", sans-serif', '#FFD25A');
    drawText(ctx, m.title, mx + 80, my + 52, 'bold 15px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');

    var lines = wrapLines(ctx, m.body, mw - 36, '12.5px "Microsoft YaHei", sans-serif');
    fillRoundRect(ctx, mx + 14, my + 80, mw - 28, 76, 10, 'rgba(54,26,15,0.88)', '#7D4524', 1);
    for (var i = 0; i < lines.length; i++) {
      drawText(ctx, lines[i], mx + 24, my + 98 + i * 19, '12.5px "Microsoft YaHei", sans-serif', '#FFF0D6', 'left');
    }

    drawText(ctx, '双倍结账可得 +' + (m.amount * 2) + ' 银元！', mx + mw * 0.5, my + 174, 'bold 15px "Microsoft YaHei", sans-serif', '#FFEA78');

    drawButton(ctx, 'vip_double', mx + 16, my + 194, mw - 32, 48, {
      r: 11,
      modal: true,
      shadow: true,
      gloss: true,
      gradTop: '#E55C22',
      gradBot: '#A82912',
      border: '#FFD25A',
      label: '▶ 团购大单双倍结账 (+' + (m.amount * 2) + ')',
      font: 'bold 14px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.resolveVipOrder(true); }
    });

    // 非激励免费选项：严格 0.8s 延迟激活防误触
    var elapsed = state.elapsedSec - (m.openedAt || 0);
    var ready = elapsed >= AIGCUtils.C.MODAL_CANCEL_DELAY_SEC;
    drawButton(ctx, 'vip_normal', mx + 16, my + 254, mw - 32, 42, {
      r: 10,
      modal: true,
      alpha: ready ? 1.0 : 0.45,
      disabled: !ready,
      bg: '#4A2416',
      border: '#8E5228',
      label: ready ? ('直接按原价稳妥结账 (+' + m.amount + ')') : '直接按原价结账（稍候激活）',
      font: 'bold 12.5px "Microsoft YaHei", sans-serif',
      color: '#FFE4B5',
      onTap: function () { AIGCUtils.Game.resolveVipOrder(false); }
    });
  }

  function drawMarketIntelModal(ctx, state, m, mx, safeTop, mw, maxH) {
    var mh = Math.min(maxH, 342);
    var my = safeTop + Math.max(0, (maxH - mh) * 0.45);
    fillRoundRect(ctx, mx, my, mw, mh, 16, '#29150E', '#FFD25A', 2);

    drawText(ctx, '📰 ' + m.title, mx + mw * 0.5, my + 26, 'bold 15px "Microsoft YaHei", sans-serif', '#FFD25A');
    fillRoundRect(ctx, mx + 14, my + 44, mw - 28, 38, 8, '#462113', '#8B4D25', 1);
    drawText(ctx, '明日周期：' + m.cycleLabel, mx + mw * 0.5, my + 56, 'bold 11.5px "Microsoft YaHei", sans-serif', '#FFEA78');
    drawText(ctx, m.cycleTip || '', mx + mw * 0.5, my + 72, '10px "Microsoft YaHei", sans-serif', '#DFC3A0');

    var rows = m.rows || [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var ry = my + 90 + i * 30;
      fillRoundRect(ctx, mx + 14, ry, mw - 28, 25, 6, 'rgba(54,26,15,0.88)', '#68381E', 1);
      drawText(ctx, r.name, mx + 26, ry + 12.5, 'bold 12px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');
      drawText(ctx, '明日进价 ' + r.price + '元', mx + mw * 0.52, ry + 12.5, '11.5px "Microsoft YaHei", sans-serif', '#FFE4B5');
      drawText(ctx, r.arrow + r.label, mx + mw - 24, ry + 12.5, 'bold 11.5px "Microsoft YaHei", sans-serif', r.color, 'right');
    }

    drawButton(ctx, 'intel_close', mx + 16, my + mh - 54, mw - 32, 42, {
      r: 10,
      modal: true,
      gradTop: '#D97B24',
      gradBot: '#944312',
      border: '#FFD25A',
      label: '记下内幕，回摊调仓',
      font: 'bold 14px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.closeModal(); }
    });
  }

  function drawRewardPreviewModal(ctx, state, m, mx, safeTop, mw, maxH) {
    var pl = m.placement || { title: '特惠助力', desc: '确认后立即发放权益' };
    var mh = 252;
    var my = safeTop + Math.max(0, (maxH - mh) * 0.45);
    fillRoundRect(ctx, mx, my, mw, mh, 16, '#2A140C', '#FFD25A', 2);

    drawText(ctx, '✨ ' + pl.title, mx + mw * 0.5, my + 30, 'bold 16px "Microsoft YaHei", sans-serif', '#FFD25A');
    var lines = wrapLines(ctx, pl.desc, mw - 36, '12.5px "Microsoft YaHei", sans-serif');
    fillRoundRect(ctx, mx + 14, my + 52, mw - 28, 72, 10, 'rgba(54,26,15,0.88)', '#7D4524', 1);
    for (var i = 0; i < lines.length; i++) {
      drawText(ctx, lines[i], mx + 24, my + 70 + i * 19, '12.5px "Microsoft YaHei", sans-serif', '#FFF0D6', 'left');
    }

    drawButton(ctx, 'rew_confirm', mx + 16, my + 140, mw - 32, 46, {
      r: 11,
      modal: true,
      shadow: true,
      gloss: true,
      gradTop: '#289C62',
      gradBot: '#18663E',
      border: '#76E2B0',
      label: '▶ 确认完成并领取权益',
      font: 'bold 14px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.resolvePreviewReward(true); }
    });

    drawButton(ctx, 'rew_cancel', mx + 16, my + 196, mw - 32, 40, {
      r: 10,
      modal: true,
      bg: '#4A2416',
      border: '#8E5228',
      label: '暂不领取（取消不发奖）',
      font: 'bold 12px "Microsoft YaHei", sans-serif',
      color: '#DFC3A0',
      onTap: function () { AIGCUtils.Game.resolvePreviewReward(false); }
    });
  }

  function drawSimpleInfoModal(ctx, state, m, mx, safeTop, mw, maxH) {
    var lines = wrapLines(ctx, m.body, mw - 36, '12.5px "Microsoft YaHei", sans-serif');
    var mh = Math.min(maxH, 165 + lines.length * 19);
    var my = safeTop + Math.max(0, (maxH - mh) * 0.45);
    fillRoundRect(ctx, mx, my, mw, mh, 16, '#2E140C', '#EE5A3A', 2);

    drawCharacterPortrait(ctx, m.speaker || 'self', m.mood || 'worried', mx + 42, my + 40, 24);
    drawText(ctx, m.badge || '突发状况', mx + 76, my + 24, 'bold 11px "Microsoft YaHei", sans-serif', '#FF9A80', 'left');
    drawText(ctx, m.title, mx + 76, my + 48, 'bold 14.5px "Microsoft YaHei", sans-serif', '#FFF6E5', 'left');

    fillRoundRect(ctx, mx + 14, my + 74, mw - 28, lines.length * 19 + 16, 10, 'rgba(54,26,15,0.88)', '#7D4524', 1);
    for (var i = 0; i < lines.length; i++) {
      drawText(ctx, lines[i], mx + 24, my + 90 + i * 19, '12.5px "Microsoft YaHei", sans-serif', '#FFF0D6', 'left');
    }

    drawButton(ctx, 'info_ok', mx + 16, my + mh - 52, mw - 32, 42, {
      r: 10,
      modal: true,
      gradTop: '#D96E24',
      gradBot: '#943F12',
      border: '#FFD25A',
      label: m.confirmText || '我知道了',
      font: 'bold 14px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.closeModal(); }
    });
  }

  // ── 局末「发家致富人生战报卡」（多维结局 + 暗线因果回顾 + 分享/录屏/桌面/二刷） ─
  function drawEndingReportModal(ctx, state, m, mx, safeTop, mw, maxH) {
    var en = m.ending || { rank: '终局战报', title: '秘制老汤掌勺', beat: 80, color: '#FFD25A', summary: '' };
    var mh = Math.min(maxH, 486);
    var my = safeTop + Math.max(0, (maxH - mh) * 0.5);

    var bg = ctx.createLinearGradient(mx, my, mx, my + mh);
    bg.addColorStop(0, '#3E190C');
    bg.addColorStop(1, '#210D07');
    fillRoundRect(ctx, mx, my, mw, mh, 18, bg, en.color || '#FFD25A', 2.2);

    // 顶部缎带与称号
    fillRoundRect(ctx, mx + mw * 0.5 - 78, my + 12, 156, 22, 11, '#8C2314', '#FFD25A', 1.2);
    drawText(ctx, '🏆 ' + en.rank, mx + mw * 0.5, my + 23.5, 'bold 11px "Microsoft YaHei", sans-serif', '#FFD25A');

    drawText(ctx, en.title, mx + mw * 0.5, my + 52, 'bold 21px "Microsoft YaHei", sans-serif', en.color || '#FFD25A');
    drawText(ctx, '25天卤味世家战报 · 击败全城 ' + en.beat + '% 掌勺！', mx + mw * 0.5, my + 74, 'bold 11.5px "Microsoft YaHei", sans-serif', '#FFE4B5');

    // 4 宫格核心数据
    var gx = mx + 14;
    var gy = my + 90;
    var gw = (mw - 34) * 0.5;
    var gh = 44;
    var metrics = [
      ['累计总营业额', m.totalRevenue + ' 银元', '#FFD25A'],
      ['最终旺铺阶位', m.tier + '阶 · ' + m.tierName, '#FFBA66'],
      ['陈年老汤底蕴', m.brothYears + '年 · ' + m.aroma.toFixed(2) + 'x', '#4CD48B'],
      ['口碑 / 良心度', '口碑' + m.reputation + ' · 良心' + m.conscience, '#82CFFF']
    ];
    for (var i = 0; i < 4; i++) {
      var bx = gx + (i % 2) * (gw + 6);
      var by = gy + Math.floor(i / 2) * (gh + 5);
      fillRoundRect(ctx, bx, by, gw, gh, 9, 'rgba(26,11,7,0.75)', '#7D4524', 1);
      drawText(ctx, metrics[i][0], bx + gw * 0.5, by + 14, '10px "Microsoft YaHei", sans-serif', '#DFC3A0');
      drawText(ctx, metrics[i][1], bx + gw * 0.5, by + 31, 'bold 11px "Microsoft YaHei", sans-serif', metrics[i][2]);
    }

    // 结局判词
    var sumY = gy + gh * 2 + 12;
    var sumLines = wrapLines(ctx, en.summary, mw - 38, '11px "Microsoft YaHei", sans-serif');
    var sumH = Math.min(62, sumLines.length * 15 + 12);
    fillRoundRect(ctx, mx + 14, sumY, mw - 28, sumH, 9, 'rgba(60,28,15,0.85)', '#8B4D25', 1);
    for (var s = 0; s < Math.min(3, sumLines.length); s++) {
      drawText(ctx, sumLines[s], mx + 22, sumY + 14 + s * 16, '11px "Microsoft YaHei", sans-serif', '#FFF0D6', 'left');
    }

    // 3 条回旋镖暗线因果回顾
    var recY = sumY + sumH + 8;
    var recH = 86;
    fillRoundRect(ctx, mx + 14, recY, mw - 28, recH, 9, 'rgba(30,14,8,0.85)', '#7D4524', 1);
    drawText(ctx, '📜 关键暗线因果回顾（完成 ' + m.arcsDone + '/3 条）', mx + 22, recY + 14, 'bold 11px "Microsoft YaHei", sans-serif', '#FFD25A', 'left');
    var recap = m.recap || [];
    for (var r = 0; r < recap.length; r++) {
      var rLine = wrapLines(ctx, recap[r], mw - 44, '10px "Microsoft YaHei", sans-serif')[0] || '';
      drawText(ctx, rLine, mx + 22, recY + 34 + r * 20, '10px "Microsoft YaHei", sans-serif', '#FFE4B5', 'left');
    }

    // 底部 4 个交互按钮（分享 / 录屏晒战绩 / 加桌面 / 二刷）
    var btnY1 = my + mh - 102;
    var bw2 = (mw - 34) * 0.5;
    drawButton(ctx, 'btn_share', mx + 14, btnY1, bw2, 40, {
      r: 10,
      modal: true,
      gradTop: '#E55A24',
      gradBot: '#A82614',
      border: '#FFD25A',
      label: '📤 分享战报给好友',
      font: 'bold 12px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.shareReport(); }
    });
    drawButton(ctx, 'btn_publish', mx + 20 + bw2, btnY1, bw2, 40, {
      r: 10,
      modal: true,
      gradTop: '#2B8574',
      gradBot: '#1A574B',
      border: '#76E2C8',
      label: '🎬 晒高光战绩视频',
      font: 'bold 12px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.publishHighlight(); }
    });

    var btnY2 = btnY1 + 48;
    drawButton(ctx, 'btn_shortcut', mx + 14, btnY2, bw2, 40, {
      r: 10,
      modal: true,
      bg: '#4E2514',
      border: '#C98234',
      label: '📲 添加到桌面领礼',
      font: 'bold 12px "Microsoft YaHei", sans-serif',
      color: '#FFE4B5',
      onTap: function () { AIGCUtils.Game.addDesktopShortcut(); }
    });
    drawButton(ctx, 'btn_restart', mx + 20 + bw2, btnY2, bw2, 40, {
      r: 10,
      modal: true,
      shadow: true,
      gradTop: '#D98C22',
      gradBot: '#944D10',
      border: '#FFD25A',
      label: '🔄 二刷解锁全结局',
      font: 'bold 12.5px "Microsoft YaHei", sans-serif',
      onTap: function () { AIGCUtils.Game.restartRun(); }
    });
  }

  // ── WebGL 2D 纹理提交与官方锁定主循环无侵入挂接 ───────────────────────────
  function initWebGLBlit() {
    var mainCanvas = window.canvas;
    if (!mainCanvas) return;
    try { _gl = mainCanvas.getContext('webgl'); } catch (e) {}
    if (!_gl) return;

    var vsSrc = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); gl_Position = vec4(aPos, 0.0, 1.0); }';
    var fsSrc = 'precision mediump float; varying vec2 vUv; uniform sampler2D uTex; void main(){ gl_FragColor = texture2D(uTex, vUv); }';

    function compile(type, src) {
      var sh = _gl.createShader(type);
      _gl.shaderSource(sh, src);
      _gl.compileShader(sh);
      return sh;
    }

    var vs = compile(_gl.VERTEX_SHADER, vsSrc);
    var fs = compile(_gl.FRAGMENT_SHADER, fsSrc);
    _prog = _gl.createProgram();
    _gl.attachShader(_prog, vs);
    _gl.attachShader(_prog, fs);
    _gl.linkProgram(_prog);

    _vbo = _gl.createBuffer();
    _gl.bindBuffer(_gl.ARRAY_BUFFER, _vbo);
    _gl.bufferData(_gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), _gl.STATIC_DRAW);

    _tex = _gl.createTexture();
    _gl.bindTexture(_gl.TEXTURE_2D, _tex);
    _gl.texParameteri(_gl.TEXTURE_2D, _gl.TEXTURE_WRAP_S, _gl.CLAMP_TO_EDGE);
    _gl.texParameteri(_gl.TEXTURE_2D, _gl.TEXTURE_WRAP_T, _gl.CLAMP_TO_EDGE);
    _gl.texParameteri(_gl.TEXTURE_2D, _gl.TEXTURE_MIN_FILTER, _gl.LINEAR);
    _gl.texParameteri(_gl.TEXTURE_2D, _gl.TEXTURE_MAG_FILTER, _gl.LINEAR);
  }

  function ensureOffscreen(pw, ph) {
    if (!_offCanvas) {
      if (typeof KwaiRender !== 'undefined' && KwaiRender.createOffscreenCanvas) {
        _offCanvas = KwaiRender.createOffscreenCanvas(pw, ph);
      } else {
        return false;
      }
      _ctx = _offCanvas.getContext('2d');
    }
    if (_offCanvas.width !== pw || _offCanvas.height !== ph) {
      _offCanvas.width = pw;
      _offCanvas.height = ph;
    }
    return !!_ctx;
  }

  function renderFrame() {
    var mainCanvas = window.canvas;
    if (!mainCanvas || !AIGCUtils.Game) return;
    var L = AIGCUtils.Layout;
    var w = L.w || 390;
    var h = L.h || 844;
    var pw = mainCanvas.width || Math.round(w * (window.devicePixelRatio || 1));
    var ph = mainCanvas.height || Math.round(h * (window.devicePixelRatio || 1));
    var dprX = pw / Math.max(1, w);
    var dprY = ph / Math.max(1, h);

    if (!ensureOffscreen(pw, ph)) return;
    L.calc();

    var ctx = _ctx;
    ctx.setTransform(dprX, 0, 0, dprY, 0, 0);
    AIGCUtils.HitZones.clear();

    var state = AIGCUtils.Game.getState();
    if (!state) return;

    // 整屏深焦糖底色渐变（覆盖刘海与底部安全留白）
    var bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, AIGCUtils.C.PALETTE.bgTop);
    bgGrad.addColorStop(0.5, AIGCUtils.C.PALETTE.bgMid);
    bgGrad.addColorStop(1, AIGCUtils.C.PALETTE.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 底部安全留白区极简底纹（非交互）
    drawText(ctx, '秘制老汤 · 二十五日传承 · 越卤越值钱', w * 0.5, h - 26, '11px "Microsoft YaHei", sans-serif', 'rgba(223,195,160,0.42)');

    // 轻微爽感屏幕震动
    ctx.save();
    if (state.shakeTimer > 0 && state.shakeMag > 0) {
      var ox = (Math.random() - 0.5) * 2 * state.shakeMag;
      var oy = (Math.random() - 0.5) * 2 * state.shakeMag;
      ctx.translate(ox, oy);
    }

    drawTopHud(ctx, state, L);
    drawStallStage(ctx, state, L);
    drawActionBar(ctx, state, L);
    drawTabBar(ctx, state, L);
    drawDrawer(ctx, state, L);
    drawEffects(ctx, state, L);
    ctx.restore();

    drawModal(ctx, state, L);

    if (_gl && _prog && _tex) {
      _gl.viewport(0, 0, pw, ph);
      _gl.useProgram(_prog);
      _gl.bindBuffer(_gl.ARRAY_BUFFER, _vbo);
      var loc = _gl.getAttribLocation(_prog, 'aPos');
      _gl.enableVertexAttribArray(loc);
      _gl.vertexAttribPointer(loc, 2, _gl.FLOAT, false, 0, 0);
      _gl.activeTexture(_gl.TEXTURE0);
      _gl.bindTexture(_gl.TEXTURE_2D, _tex);
      _gl.texImage2D(_gl.TEXTURE_2D, 0, _gl.RGBA, _gl.RGBA, _gl.UNSIGNED_BYTE, _offCanvas);
      _gl.drawArrays(_gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  function tickFrame() {
    var now = AIGCUtils._now();
    var dt = _lastTime ? (now - _lastTime) / 1000 : 0.016;
    _lastTime = now;
    if (AIGCUtils.Game) AIGCUtils.Game.update(dt);
    renderFrame();
  }

  function start() {
    if (_started) return;
    _started = true;
    initWebGLBlit();
    if (AIGCUtils.Game) AIGCUtils.Game.init();
    if (AIGCUtils.Input) AIGCUtils.Input.init();
    _lastTime = AIGCUtils._now();
  }

  (function hookMainLoop() {
    var mainCanvas = window.canvas;
    var gl = null;
    try { gl = mainCanvas && mainCanvas.getContext('webgl'); } catch (e) {}
    if (gl && typeof gl.clear === 'function') {
      var origClear = gl.clear.bind(gl);
      var inRender = false;
      gl.clear = function (mask) {
        origClear(mask);
        if (inRender) return;
        inRender = true;
        try {
          if (!_started) start();
          tickFrame();
        } finally {
          inRender = false;
        }
      };
    } else {
      setTimeout(function () {
        start();
        (function fallbackLoop() {
          tickFrame();
          requestAnimationFrame(fallbackLoop);
        })();
      }, 60);
    }
  })();

  AIGCUtils.Render = {
    start: start,
    renderFrame: renderFrame
  };
})();
