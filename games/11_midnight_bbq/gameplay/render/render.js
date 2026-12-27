(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  AIGCUtils.UI = AIGCUtils.UI || { rects: {} };

  var _offCanvas = null;
  var _offCtx = null;
  var _glProg = null;
  var _glTex = null;
  var _glBuf = null;
  var _lastFrameMs = 0;

  var FONT = '"PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif';

  function nowMs() {
    return (AIGCUtils._now && AIGCUtils._now()) || Date.now();
  }

  function regRect(key, x, y, w, h, meta) {
    AIGCUtils.UI.rects[key] = { x: x, y: y, w: w, h: h, meta: meta || null };
  }

  function rrect(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 8, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function fillRRect(ctx, x, y, w, h, r, fill, stroke, lw) {
    rrect(ctx, x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = lw || 1.5;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function drawText(ctx, txt, x, y, maxW, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    if (maxW && maxW > 8) {
      ctx.fillText(String(txt), x, y, maxW);
    } else {
      ctx.fillText(String(txt), x, y);
    }
  }

  function wrapLines(ctx, text, maxW, font) {
    ctx.font = font;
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

  function getPressScale(key) {
    var st = AIGCUtils.Game && AIGCUtils.Game.getState();
    if (!st || st.pressKey !== key) return 1;
    var age = nowMs() - (st.pressTime || 0);
    if (age > 170) return 1;
    if (age < 70) return 0.93;
    var t = (age - 70) / 100;
    return 0.93 + Math.sin(t * Math.PI) * 0.08 + t * 0.07;
  }

  function drawBtn(ctx, key, x, y, w, h, label, sub, opts) {
    opts = opts || {};
    regRect(key, x, y, w, h, opts.meta);
    var sc = getPressScale(key);
    ctx.save();
    if (sc !== 1) {
      ctx.translate(x + w * 0.5, y + h * 0.5);
      ctx.scale(sc, 2 - sc);
      ctx.translate(-(x + w * 0.5), -(y + h * 0.5));
    }
    var r = opts.radius || 10;
    var bg = opts.disabled ? 'rgba(70,60,84,0.65)' : (opts.fill || '#FF5A1F');
    var stroke = opts.disabled ? 'rgba(150,140,170,0.35)' : (opts.stroke || 'rgba(255,209,102,0.75)');
    if (opts.glow && !opts.disabled) {
      ctx.shadowColor = opts.glow;
      ctx.shadowBlur = 12;
    }
    fillRRect(ctx, x, y, w, h, r, bg, stroke, opts.lw || 1.5);
    ctx.shadowBlur = 0;

    // 顶部高光条
    if (!opts.disabled) {
      rrect(ctx, x + 2, y + 2, w - 4, Math.max(4, h * 0.35), Math.max(4, r - 2));
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
    }

    var textCol = opts.disabled ? '#9C8AA6' : (opts.color || '#FFF6E8');
    if (sub) {
      drawText(ctx, label, x + w * 0.5, y + h * 0.36, w - 12, '700 ' + (opts.fontSize || 13) + 'px ' + FONT, textCol, 'center');
      drawText(ctx, sub, x + w * 0.5, y + h * 0.72, w - 12, '500 ' + (opts.subSize || 10) + 'px ' + FONT, opts.subColor || '#FFE5B4', 'center');
    } else {
      drawText(ctx, label, x + w * 0.5, y + h * 0.52, w - 10, '700 ' + (opts.fontSize || 13) + 'px ' + FONT, textCol, 'center');
    }
    ctx.restore();
  }

  // ── 程序化 5 种烤串高辨识度图标（支持 res/art/ 热替换） ───────────────────
  function drawSkewerArt(ctx, def, cx, cy, r, opts) {
    opts = opts || {};
    var extImg = AIGCUtils.ArtLoader && AIGCUtils.ArtLoader.get(def.artKey);
    if (extImg) {
      ctx.drawImage(extImg, cx - r, cy - r, r * 2, r * 2);
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    if (opts.burned) ctx.filter = 'brightness(0.32) saturate(0.2)';

    // 竹签
    ctx.strokeStyle = '#DFC08E';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, r * 0.65);
    ctx.lineTo(r * 0.78, -r * 0.65);
    ctx.stroke();

    var cookTint = opts.golden ? '#FFD166' : def.accent;
    if (def.id === 'lamb') {
      var pts = [[-0.36, 0.28], [-0.1, 0.08], [0.16, -0.14], [0.42, -0.34]];
      for (var i = 0; i < pts.length; i++) {
        ctx.fillStyle = (i % 2 === 1) ? '#F7D39B' : (opts.burned ? '#2A2022' : def.color);
        fillRRect(ctx, pts[i][0] * r - r * 0.18, pts[i][1] * r - r * 0.16, r * 0.36, r * 0.32, 4, ctx.fillStyle, '#5B2214', 1);
      }
    } else if (def.id === 'oyster') {
      // 牡蛎壳+金银蒜蓉
      ctx.fillStyle = '#536170';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.06, r * 0.68, r * 0.48, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9BB0C1';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FFF0CC';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.02, r * 0.48, r * 0.30, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5B82E';
      ctx.beginPath();
      ctx.arc(-r * 0.1, -r * 0.02, r * 0.16, 0, Math.PI * 2);
      ctx.arc(r * 0.12, r * 0.04, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3DDC97';
      ctx.fillRect(-r * 0.14, -r * 0.08, 4, 4);
      ctx.fillRect(r * 0.08, 0, 4, 4);
    } else if (def.id === 'kidney') {
      // 炭烤大腰子+网油网格纹
      ctx.fillStyle = opts.burned ? '#241B1D' : '#B53841';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.62, r * 0.42, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFD6A5';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.1);
      ctx.lineTo(r * 0.25, r * 0.18);
      ctx.moveTo(-r * 0.18, -r * 0.24);
      ctx.lineTo(r * 0.36, 0);
      ctx.stroke();
    } else if (def.id === 'chive') {
      // 脆嫩烤韭菜排串
      ctx.fillStyle = opts.burned ? '#263026' : '#3EB05C';
      for (var k = -2; k <= 2; k++) {
        fillRRect(ctx, -r * 0.56 + (k + 2) * r * 0.22, -r * 0.35, r * 0.17, r * 0.72, 3, ctx.fillStyle, '#1D5E31', 1);
      }
      ctx.fillStyle = '#FFE08A';
      ctx.fillRect(-r * 0.4, -2, r * 0.8, 3);
    } else {
      // 对剖蒜蓉烤茄子
      ctx.fillStyle = '#6A2E8F';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.72, r * 0.42, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F6D992';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.56, r * 0.28, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF5A1F';
      ctx.fillRect(-r * 0.22, -4, 6, 4);
      ctx.fillRect(r * 0.08, 1, 6, 4);
      ctx.fillStyle = '#48D17E';
      ctx.fillRect(-r * 0.06, -5, 5, 5);
    }

    // 撒孜然红油点缀
    if (opts.spiced && !opts.burned) {
      ctx.fillStyle = '#FF4D2A';
      for (var sp = 0; sp < 6; sp++) {
        var ang = sp * 1.1;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * r * 0.32, Math.sin(ang) * r * 0.22, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(-r * 0.15, -r * 0.12, 2.3, 0, Math.PI * 2);
      ctx.arc(r * 0.2, r * 0.1, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 黄金爆油星芒
    if (opts.golden && !opts.burned) {
      ctx.strokeStyle = cookTint;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ── 程序化角色情绪头像徽章（用于事件与暗线弹窗） ──────────────────────────
  function drawCharacterPortrait(ctx, speaker, mood, cx, cy, r) {
    ctx.save();
    var bgGrad = ctx.createRadialGradient(cx, cy - r * 0.2, 4, cx, cy, r);
    bgGrad.addColorStop(0, '#44305A');
    bgGrad.addColorStop(1, '#1E1529');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = mood === 'angry' ? '#FF4D5A' : (mood === 'excited' || mood === 'happy' ? '#FFD166' : '#38E8C6');
    ctx.stroke();

    // 头部与衣领
    ctx.fillStyle = '#382B47';
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.72, r * 0.56, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#F2C19E';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.04, r * 0.44, 0, Math.PI * 2);
    ctx.fill();

    // 角色特征配饰（安全帽/吉他发带/大厨帽/墨镜）
    var sp = String(speaker || '');
    if (sp.indexOf('老郑') !== -1) {
      // 黄色工地安全帽
      ctx.fillStyle = '#F4B400';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.18, r * 0.46, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(cx - r * 0.54, cy - r * 0.22, r * 1.08, r * 0.1);
    } else if (sp.indexOf('阿弦') !== -1) {
      // 文艺微卷发 + 额带
      ctx.fillStyle = '#251D30';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.16, r * 0.46, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FF3B6B';
      ctx.fillRect(cx - r * 0.44, cy - r * 0.26, r * 0.88, r * 0.1);
    } else if (sp.indexOf('小川') !== -1) {
      // 红色烧烤头巾
      ctx.fillStyle = '#D94336';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.16, r * 0.46, Math.PI, 0);
      ctx.fill();
    } else {
      // 干练深发
      ctx.fillStyle = '#231A2D';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.18, r * 0.45, Math.PI, 0);
      ctx.fill();
    }

    // 眼睛与眉毛（随情绪变化）
    ctx.fillStyle = '#1B1424';
    ctx.beginPath();
    ctx.arc(cx - r * 0.16, cy - r * 0.05, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.16, cy - r * 0.05, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3B2318';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (mood === 'angry' || mood === 'stern') {
      ctx.moveTo(cx - r * 0.26, cy - r * 0.19);
      ctx.lineTo(cx - r * 0.08, cy - r * 0.13);
      ctx.moveTo(cx + r * 0.26, cy - r * 0.19);
      ctx.lineTo(cx + r * 0.08, cy - r * 0.13);
    } else if (mood === 'sad' || mood === 'worried' || mood === 'tired') {
      ctx.moveTo(cx - r * 0.26, cy - r * 0.12);
      ctx.lineTo(cx - r * 0.08, cy - r * 0.20);
      ctx.moveTo(cx + r * 0.26, cy - r * 0.12);
      ctx.lineTo(cx + r * 0.08, cy - r * 0.20);
    } else {
      ctx.moveTo(cx - r * 0.25, cy - r * 0.17);
      ctx.lineTo(cx - r * 0.08, cy - r * 0.17);
      ctx.moveTo(cx + r * 0.08, cy - r * 0.17);
      ctx.lineTo(cx + r * 0.25, cy - r * 0.17);
    }
    ctx.stroke();

    // 嘴巴表情
    ctx.beginPath();
    if (mood === 'happy' || mood === 'excited') {
      ctx.arc(cx, cy + r * 0.08, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (mood === 'sad' || mood === 'angry' || mood === 'worried') {
      ctx.arc(cx, cy + r * 0.24, r * 0.14, 1.15 * Math.PI, 1.85 * Math.PI);
    } else {
      ctx.moveTo(cx - r * 0.12, cy + r * 0.16);
      ctx.lineTo(cx + r * 0.12, cy + r * 0.16);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ── 5阶店铺建筑场景绘制（肉眼可见跃升，支持 res/art/tier-*.png 热替换） ───
  function drawMidnightScene(ctx, st, w, sceneTop, sceneH, tSec) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, sceneTop, w, sceneH);
    ctx.clip();

    // 深夜城市天际线渐变
    var grad = ctx.createLinearGradient(0, sceneTop, 0, sceneTop + sceneH);
    grad.addColorStop(0, '#0C0918');
    grad.addColorStop(0.58, '#1E142D');
    grad.addColorStop(1, '#311A29');
    ctx.fillStyle = grad;
    ctx.fillRect(0, sceneTop, w, sceneH);

    // 远景城市建筑剪影与温暖灯窗
    var bldgs = [
      [0.02, 0.12, 0.42], [0.15, 0.14, 0.56], [0.31, 0.11, 0.36],
      [0.64, 0.13, 0.52], [0.79, 0.11, 0.44], [0.90, 0.10, 0.38]
    ];
    for (var b = 0; b < bldgs.length; b++) {
      var bx = bldgs[b][0] * w;
      var bw = bldgs[b][1] * w;
      var bh = bldgs[b][2] * sceneH;
      var by = sceneTop + sceneH - 32 - bh;
      ctx.fillStyle = '#140E21';
      ctx.fillRect(bx, by, bw, bh + 12);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
      for (var wy = by + 8; wy < sceneTop + sceneH - 44; wy += 12) {
        if (((b + Math.floor(wy)) % 3) !== 0) {
          ctx.fillRect(bx + 5, wy, 5, 5);
          if (bw > 34) ctx.fillRect(bx + bw - 11, wy, 5, 5);
        }
      }
    }

    // 地面与街边炭火反光
    var groundY = sceneTop + sceneH - 30;
    ctx.fillStyle = '#201628';
    ctx.fillRect(0, groundY, w, 32);
    var glow = ctx.createRadialGradient(w * 0.5, groundY, 6, w * 0.5, groundY, w * 0.48);
    glow.addColorStop(0, 'rgba(255, 110, 40, 0.32)');
    glow.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, groundY - 26, w, 56);

    // 炭烟飘升粒子
    for (var sm = 0; sm < st.smoke.length; sm++) {
      var s = st.smoke[sm];
      var alpha = clamp01(s.life / s.maxLife) * 0.22;
      ctx.fillStyle = 'rgba(255, 224, 195, ' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x * w, sceneTop + (s.y - 0.14) * sceneH * 2.2, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 检查外部高精店铺素材热替换插槽
    var tier = AIGCUtils.Game.getTierDef(st.tierLevel);
    var extShop = AIGCUtils.ArtLoader && AIGCUtils.ArtLoader.get(tier.artKey);
    var cx = w * 0.5;
    if (extShop) {
      var imgW = Math.min(w * 0.78, 280);
      var imgH = imgW * 0.56;
      ctx.drawImage(extShop, cx - imgW * 0.5, groundY - imgH + 6, imgW, imgH);
    } else {
      drawProceduralShopTier(ctx, st.tierLevel, cx, groundY, w, tSec);
    }

    // 排队食客与互动气泡
    for (var i = 0; i < st.customers.length; i++) {
      var c = st.customers[i];
      var px = c.x * w;
      var py = groundY + 4 + Math.sin(c.bob) * 2.2;
      ctx.fillStyle = i === 0 ? '#FF6B4A' : (i === 1 ? '#38E8C6' : '#FFD166');
      ctx.beginPath();
      ctx.arc(px, py - 10, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F2C19E';
      ctx.beginPath();
      ctx.arc(px, py - 21, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // 主食客对话气泡（干净不挡店铺招牌）
    var lead = st.customers[0];
    if (lead && lead.bubble && st.phase === 'grill') {
      var bw2 = Math.min(w - 28, 226);
      var bx2 = 12;
      var by2 = sceneTop + 8;
      fillRRect(ctx, bx2, by2, bw2, 24, 12, 'rgba(20, 14, 30, 0.84)', 'rgba(255, 209, 102, 0.5)', 1);
      drawText(ctx, '💬 ' + lead.bubble, bx2 + 10, by2 + 12.5, bw2 - 18, '500 11px ' + FONT, '#FFF6E8', 'left');
    }

    // 店铺升阶进度小条（右上角）
    var nextTier = AIGCUtils.Data.SHOP_TIERS[Math.min(4, st.tierLevel)];
    var pct = st.tierLevel >= 5 ? 1 : clamp01(st.totalRevenue / Math.max(1, nextTier.threshold));
    var pw = 112;
    var px3 = w - pw - 10;
    var py3 = sceneTop + 8;
    fillRRect(ctx, px3, py3, pw, 24, 8, 'rgba(20, 14, 30, 0.85)', 'rgba(255, 140, 43, 0.5)', 1);
    drawText(ctx, 'T' + st.tierLevel + ' ' + tier.shortName, px3 + 6, py3 + 8, pw - 12, '700 10px ' + FONT, tier.badgeColor, 'left');
    fillRRect(ctx, px3 + 6, py3 + 16, pw - 12, 4, 2, 'rgba(255,255,255,0.14)');
    fillRRect(ctx, px3 + 6, py3 + 16, Math.max(4, (pw - 12) * pct), 4, 2, '#FFD166');

    ctx.restore();
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function drawLantern(ctx, x, y, r, swing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(swing);
    ctx.fillStyle = '#FF3B30';
    ctx.beginPath();
    ctx.ellipse(0, r, r * 0.82, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(-r * 0.42, 0, r * 0.84, 3);
    ctx.fillRect(-r * 0.42, r * 1.9, r * 0.84, 3);
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, r * 2.1);
    ctx.lineTo(0, r * 2.9);
    ctx.stroke();
    ctx.restore();
  }

  function drawProceduralShopTier(ctx, lv, cx, groundY, w, tSec) {
    var swing = Math.sin(tSec * 2.2) * 0.08;
    var flicker = 0.82 + Math.sin(tSec * 7.5) * 0.18;

    if (lv === 1) {
      // T1: 城中村手推炭火车
      fillRRect(ctx, cx - 72, groundY - 46, 144, 34, 4, '#5A3A2E', '#B87B52', 1.5);
      // 炭炉红光
      fillRRect(ctx, cx - 58, groundY - 56, 116, 12, 3, '#2D1A18', '#FF5A1F', 1.5);
      ctx.fillStyle = 'rgba(255, 95, 31, ' + flicker.toFixed(2) + ')';
      ctx.fillRect(cx - 50, groundY - 54, 100, 6);
      // 支架与红白条遮雨棚
      ctx.strokeStyle = '#9BA4B5';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 66, groundY - 46);
      ctx.lineTo(cx - 66, groundY - 96);
      ctx.moveTo(cx + 66, groundY - 46);
      ctx.lineTo(cx + 66, groundY - 96);
      ctx.stroke();
      for (var s = 0; s < 6; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#D93B3B' : '#FFF1DC';
        ctx.fillRect(cx - 76 + s * 25.4, groundY - 102, 25.4, 12);
      }
      // 车轮
      ctx.fillStyle = '#18141E';
      ctx.beginPath();
      ctx.arc(cx - 46, groundY - 6, 11, 0, Math.PI * 2);
      ctx.arc(cx + 46, groundY - 6, 11, 0, Math.PI * 2);
      ctx.fill();
      drawLantern(ctx, cx - 58, groundY - 90, 7, swing);
      drawLantern(ctx, cx + 58, groundY - 90, 7, -swing);
      drawText(ctx, '炭火烧烤', cx, groundY - 29, 110, '700 12px ' + FONT, '#FFD166', 'center');
    } else if (lv === 2) {
      // T2: 街角霓虹大排档
      fillRRect(ctx, cx - 108, groundY - 96, 216, 94, 6, '#231C34', '#38E8C6', 1.5);
      // 蓝色大棚顶
      ctx.fillStyle = '#1F5699';
      ctx.beginPath();
      ctx.moveTo(cx - 118, groundY - 94);
      ctx.lineTo(cx + 118, groundY - 94);
      ctx.lineTo(cx + 106, groundY - 112);
      ctx.lineTo(cx - 106, groundY - 112);
      ctx.closePath();
      ctx.fill();
      // 双色霓虹招牌
      fillRRect(ctx, cx - 72, groundY - 108, 144, 24, 6, '#1B0D24', '#FF3B6B', 2);
      drawText(ctx, '街角霓虹大排档', cx, groundY - 96, 134, '700 12px ' + FONT, '#38E8C6', 'center');
      // 明火炭槽与冰啤泡沫箱
      fillRRect(ctx, cx - 78, groundY - 40, 108, 36, 4, '#412824', '#FF8C2B', 1.5);
      fillRRect(ctx, cx + 42, groundY - 34, 52, 30, 4, '#E2F6FA', '#38E8C6', 1.5);
      drawText(ctx, '冰啤', cx + 68, groundY - 19, 44, '700 11px ' + FONT, '#0D5E66', 'center');
      drawLantern(ctx, cx - 96, groundY - 92, 7, swing);
      drawLantern(ctx, cx + 96, groundY - 92, 7, -swing);
    } else if (lv === 3) {
      // T3: 烟火网红炭烤屋
      fillRRect(ctx, cx - 122, groundY - 108, 244, 106, 6, '#3B2326', '#F4A236', 2);
      // 玻璃明档烤串窗
      fillRRect(ctx, cx - 104, groundY - 70, 132, 56, 4, 'rgba(255, 166, 77, 0.22)', '#FFD166', 1.5);
      // 木门与排队凳
      fillRRect(ctx, cx + 42, groundY - 68, 56, 66, 4, '#592E24', '#D99B52', 1.5);
      // 金匾牌楼
      fillRRect(ctx, cx - 92, groundY - 118, 184, 28, 6, '#5E1914', '#FFD166', 2);
      drawText(ctx, '烟火网红炭烤屋', cx, groundY - 104, 170, '700 13px ' + FONT, '#FFD166', 'center');
      for (var d = -2; d <= 2; d++) {
        drawLantern(ctx, cx + d * 46, groundY - 90, 6.5, d % 2 === 0 ? swing : -swing);
      }
    } else if (lv === 4) {
      // T4: 不夜城双层烧烤城
      fillRRect(ctx, cx - 134, groundY - 126, 268, 124, 6, '#231A35', '#38E8C6', 2);
      // 二层露台暖窗
      for (var win = -1; win <= 1; win++) {
        fillRRect(ctx, cx + win * 74 - 24, groundY - 110, 48, 30, 4, 'rgba(255, 209, 102, 0.35)', '#FFD166', 1.5);
      }
      // 一层宏伟门头
      fillRRect(ctx, cx - 116, groundY - 66, 232, 62, 4, '#361B2E', '#FF3B6B', 1.8);
      fillRRect(ctx, cx - 102, groundY - 138, 204, 26, 8, '#1A0B22', '#FF3B6B', 2);
      drawText(ctx, '★ 不夜城双层烧烤城 ★', cx, groundY - 125, 194, '700 12px ' + FONT, '#FFD166', 'center');
      drawLantern(ctx, cx - 118, groundY - 72, 7.5, swing);
      drawLantern(ctx, cx + 118, groundY - 72, 7.5, -swing);
    } else {
      // T5: 深夜灵魂烧烤总店（国潮飞檐地标楼）
      fillRRect(ctx, cx - 144, groundY - 124, 288, 122, 8, '#2C1422', '#FFD166', 2.5);
      // 国潮飞檐屋顶
      ctx.fillStyle = '#7A161F';
      ctx.beginPath();
      ctx.moveTo(cx - 158, groundY - 116);
      ctx.quadraticCurveTo(cx - 130, groundY - 134, cx - 95, groundY - 138);
      ctx.lineTo(cx + 95, groundY - 138);
      ctx.quadraticCurveTo(cx + 130, groundY - 134, cx + 158, groundY - 116);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 流金御匾
      fillRRect(ctx, cx - 96, groundY - 134, 192, 28, 6, '#3B0F14', '#FFD166', 2.2);
      drawText(ctx, '【烟火一哥·灵魂总店】', cx, groundY - 120, 184, '700 13px ' + FONT, '#FFD166', 'center');
      // 满廊红灯笼与二层花窗
      for (var g = -2; g <= 2; g++) {
        fillRRect(ctx, cx + g * 52 - 18, groundY - 96, 36, 26, 4, 'rgba(255, 209, 102, 0.36)', '#FFD166', 1.2);
        drawLantern(ctx, cx + g * 56, groundY - 64, 7.5, g % 2 === 0 ? swing : -swing);
      }
      fillRRect(ctx, cx - 44, groundY - 56, 88, 54, 6, 'rgba(255, 90, 31, 0.3)', '#FFD166', 1.8);
      drawText(ctx, '灯火长明', cx, groundY - 29, 76, '700 12px ' + FONT, '#FFF6E8', 'center');
    }
  }

  // ── 顶部安全区 HUD（严格位于 y >= max(safeTop+64, 110) 之下） ───────────────
  function drawTopHud(ctx, st, w, topY) {
    var pad = 10;
    // Row 1: 天数 + 快捷操作按钮（图鉴 / 静音 / 暂停）
    var btnSize = 36;
    var pauseX = w - pad - btnSize;
    var muteX = pauseX - btnSize - 6;
    var codexX = muteX - 54 - 6;

    // 左侧天数牌
    var dayW = Math.max(106, codexX - pad - 8);
    fillRRect(ctx, pad, topY, dayW, btnSize, 10, 'rgba(28, 20, 42, 0.92)', 'rgba(255, 209, 102, 0.65)', 1.5);
    drawText(ctx, '第 ' + st.day + '/' + st.maxDays + ' 夜', pad + 10, topY + 12, dayW - 16, '700 13px ' + FONT, '#FFD166', 'left');
    var revText = '总营收 ¥' + st.totalRevenue;
    drawText(ctx, revText, pad + 10, topY + 26, dayW - 16, '600 10px ' + FONT, '#D8C7B2', 'left');

    drawBtn(ctx, 'btn_codex', codexX, topY, 54, btnSize, '图鉴', null, {
      fill: '#2E2242', stroke: '#FFD166', fontSize: 12, radius: 9
    });
    drawBtn(ctx, 'btn_mute', muteX, topY, btnSize, btnSize, AIGCUtils.Audio.isMuted() ? '静' : '音', null, {
      fill: '#2E2242', stroke: '#9C8AA6', fontSize: 13, radius: 9
    });
    // 关内常驻暂停入口（40x40视觉+44x44触控热区，严格 y >= 108）
    drawBtn(ctx, 'btn_pause', pauseX, topY, btnSize, btnSize, '暂停', null, {
      fill: '#46263A', stroke: '#FF8C2B', fontSize: 11, radius: 9
    });
    regRect('btn_pause', pauseX - 4, topY, 44, 44);

    // Row 2: 四维博弈数值栏（资金 / 鲜度 / 口碑 / 精力）
    var row2Y = topY + btnSize + 6;
    var row2H = 34;
    var gap = 5;
    var cellW = (w - pad * 2 - gap * 3) / 4;
    var stats = [
      { label: '资金', val: '¥' + st.money, col: '#FFD166', warn: st.money < 100 },
      { label: '鲜度', val: Math.round(st.freshness) + '%', col: '#3DDC97', warn: st.freshness < 45 },
      { label: '口碑', val: Math.round(st.reputation), col: '#FF8C2B', warn: st.reputation < 35 },
      { label: '精力', val: Math.round(st.stamina), col: '#38E8C6', warn: st.stamina < 28 }
    ];
    for (var i = 0; i < stats.length; i++) {
      var sx = pad + i * (cellW + gap);
      var stItem = stats[i];
      fillRRect(ctx, sx, row2Y, cellW, row2H, 8, 'rgba(30, 22, 44, 0.92)', stItem.warn ? '#FF4D5A' : 'rgba(255,255,255,0.14)', stItem.warn ? 1.8 : 1);
      drawText(ctx, stItem.label, sx + cellW * 0.5, row2Y + 10, cellW - 6, '500 10px ' + FONT, '#B8A6C8', 'center');
      drawText(ctx, stItem.val, sx + cellW * 0.5, row2Y + 24, cellW - 6, '700 13px ' + FONT, stItem.warn ? '#FF6B78' : stItem.col, 'center');
    }

    return row2Y + row2H + 6;
  }

  // ── 炭火烤串主操作台（Phase A: 'grill'） ──────────────────────────────────
  function drawGrillWorkbench(ctx, st, w, topY, bottomLimit, tSec) {
    var pad = 10;
    var availH = bottomLimit - topY;

    // 1. 炭火炉温与夜班倒计时条
    var barH = 28;
    fillRRect(ctx, pad, topY, w - pad * 2, barH, 8, '#23182E', 'rgba(255,140,43,0.45)', 1);
    var heatLbl = st.charcoalHeat >= 58 ? '🔥 旺火暴击+18%' : '炭火偏弱·快扇风';
    drawText(ctx, heatLbl, pad + 8, topY + barH * 0.5, 130, '700 11px ' + FONT, st.charcoalHeat >= 58 ? '#FF8C2B' : '#9C8AA6', 'left');
    // 炉温条
    var meterX = pad + 118;
    var meterW = Math.max(54, w - pad * 2 - 224);
    fillRRect(ctx, meterX, topY + 10, meterW, 8, 4, 'rgba(255,255,255,0.12)');
    fillRRect(ctx, meterX, topY + 10, meterW * clamp01(st.charcoalHeat / 100), 8, 4, st.charcoalHeat >= 58 ? '#FF5A1F' : '#8C6E8A');
    // 倒计时与连击
    var rightTxt = (st.combo >= 2 ? ('🔥' + st.combo + '连击 ') : '') + '余 ' + Math.ceil(st.shiftTimer) + 's';
    drawText(ctx, rightTxt, w - pad - 8, topY + barH * 0.5, 110, '700 11px ' + FONT, '#FFD166', 'right');

    // 2. 炭火烤架区（3~4个交互烤位）
    var grillY = topY + barH + 6;
    var grillH = clamp(Math.floor(availH * 0.42), 132, 178);
    fillRRect(ctx, pad, grillY, w - pad * 2, grillH, 12, '#1E131D', '#FF5A1F', 2);

    // 底部红炭火床光晕
    var coalGrad = ctx.createLinearGradient(0, grillY + grillH - 36, 0, grillY + grillH);
    coalGrad.addColorStop(0, 'rgba(255, 90, 31, 0.05)');
    coalGrad.addColorStop(1, 'rgba(255, 70, 20, 0.48)');
    fillRRect(ctx, pad + 2, grillY + grillH - 38, w - pad * 2 - 4, 36, 10, coalGrad);

    // 铁烤网横条
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1.5;
    for (var g = 1; g <= 3; g++) {
      var ly = grillY + g * (grillH * 0.25);
      ctx.beginPath();
      ctx.moveTo(pad + 10, ly);
      ctx.lineTo(w - pad - 10, ly);
      ctx.stroke();
    }

    // 烤位卡片
    var slotCount = st.slots.length;
    var sGap = 7;
    var slotW = (w - pad * 2 - 16 - sGap * (slotCount - 1)) / slotCount;
    var slotH = grillH - 18;
    for (var i = 0; i < slotCount; i++) {
      var slot = st.slots[i];
      var sx = pad + 8 + i * (slotW + sGap);
      var sy = grillY + 9;
      regRect('slot_' + i, sx, sy, slotW, slotH, { index: i });

      var def = slot.skewerId ? AIGCUtils.Game.getSkewerDef(slot.skewerId) : null;
      var bounds = def ? AIGCUtils.Game.getGoldenBounds(def) : null;
      var inGolden = def && !slot.burned && ((slot.progress >= bounds.start && slot.progress <= bounds.end) || (st.goldenLockTimer > 0 && slot.progress >= 0.42));
      var needFlip = def && !slot.burned && !slot.flipped && slot.progress >= 0.25 && slot.progress < bounds.start;

      var borderCol = 'rgba(255,255,255,0.15)';
      var bgCol = 'rgba(34, 24, 42, 0.78)';
      if (inGolden) {
        borderCol = '#FFD166';
        bgCol = 'rgba(84, 52, 22, 0.88)';
      } else if (slot.burned) {
        borderCol = '#FF4D5A';
        bgCol = 'rgba(54, 18, 24, 0.88)';
      } else if (needFlip) {
        borderCol = '#FF8C2B';
      }

      ctx.save();
      if (slot.bounce > 0) {
        var bSc = 1 + Math.sin(slot.bounce * Math.PI) * 0.08;
        ctx.translate(sx + slotW * 0.5, sy + slotH * 0.5);
        ctx.scale(bSc, 2 - bSc);
        ctx.translate(-(sx + slotW * 0.5), -(sy + slotH * 0.5));
      }
      fillRRect(ctx, sx, sy, slotW, slotH, 10, bgCol, borderCol, inGolden ? 2.4 : 1.4);

      if (!def) {
        drawText(ctx, '+', sx + slotW * 0.5, sy + slotH * 0.42, slotW - 8, '700 26px ' + FONT, 'rgba(255,209,102,0.55)', 'center');
        drawText(ctx, '点击上串', sx + slotW * 0.5, sy + slotH * 0.72, slotW - 8, '500 10px ' + FONT, '#9C8AA6', 'center');
      } else {
        drawText(ctx, def.shortName, sx + slotW * 0.5, sy + 14, slotW - 6, '700 11px ' + FONT, '#FFF6E8', 'center');
        drawSkewerArt(ctx, def, sx + slotW * 0.5, sy + slotH * 0.43, Math.min(slotW * 0.30, 26), {
          spiced: slot.spiced,
          golden: inGolden,
          burned: slot.burned
        });

        // 火候进度条（含黄金区间高亮）
        var barX = sx + 7;
        var barW = slotW - 14;
        var barY = sy + slotH - 36;
        fillRRect(ctx, barX, barY, barW, 8, 4, 'rgba(0,0,0,0.55)');
        // 黄金区间底色标记
        ctx.fillStyle = 'rgba(255, 209, 102, 0.45)';
        ctx.fillRect(barX + barW * bounds.start, barY, barW * (bounds.end - bounds.start), 8);
        var pCol = slot.burned ? '#FF4D5A' : (inGolden ? '#FFD166' : (needFlip ? '#FF8C2B' : '#38E8C6'));
        fillRRect(ctx, barX, barY, barW * clamp01(slot.progress), 8, 4, pCol);

        // 状态提示胶囊
        var actTxt = '烤制中';
        var actCol = '#D8C7B2';
        if (slot.burned) { actTxt = '焦了!点清'; actCol = '#FF6B78'; }
        else if (inGolden) { actTxt = '★起串爆油!'; actCol = '#FFD166'; }
        else if (needFlip) { actTxt = '↻ 点击翻面'; actCol = '#FFB347'; }
        else if (slot.spiced) { actTxt = '已撒孜然'; actCol = '#38E8C6'; }
        drawText(ctx, actTxt, sx + slotW * 0.5, sy + slotH - 16, slotW - 6, '700 11px ' + FONT, actCol, 'center');

        // 开局第1秒脉动提示圈
        if (st.firstHintVisible && inGolden) {
          var pulse = 0.55 + Math.sin(tSec * 8) * 0.45;
          ctx.strokeStyle = 'rgba(255, 209, 102, ' + pulse.toFixed(2) + ')';
          ctx.lineWidth = 2.5;
          rrect(ctx, sx - 2, sy - 2, slotW + 4, slotH + 4, 11);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 3. 微操三键（刷油撒孜然 / 扇风旺火 / 搭售冰啤）
    var actY = grillY + grillH + 7;
    var actH = 44;
    var actW = (w - pad * 2 - 12) / 3;
    drawBtn(ctx, 'btn_spice', pad, actY, actW, actH, '🌶️ 刷油撒孜然', '全炉小费暴涨', {
      fill: '#B8331B', stroke: '#FFD166', fontSize: 12, subSize: 9.5, glow: 'rgba(255,90,31,0.35)'
    });
    drawBtn(ctx, 'btn_fan', pad + actW + 6, actY, actW, actH, '🔥 扇风旺火', '炭温 ' + Math.round(st.charcoalHeat) + '°', {
      fill: '#7A2D1F', stroke: '#FF8C2B', fontSize: 12, subSize: 9.5
    });
    var beerReady = st.beerCooldown <= 0;
    drawBtn(ctx, 'btn_beer', pad + (actW + 6) * 2, actY, actW, actH, '🍺 搭售冰啤', beerReady ? '高毛利即收' : (st.beerCooldown.toFixed(1) + 's镇冰'), {
      fill: '#145C63', stroke: '#38E8C6', fontSize: 12, subSize: 9.5, disabled: !beerReady
    });

    // 4. 剧情激励两键（黄金火候锁 / 金牌师傅代烤）
    var rewY = actY + actH + 7;
    var rewH = 38;
    var rewW = (w - pad * 2 - 8) / 2;
    var lockLbl = st.goldenLockTimer > 0 ? ('🔥火候锁 ' + Math.ceil(st.goldenLockTimer) + 's') : '▶ 黄金火候锁';
    var masterLbl = st.masterGrillerTimer > 0 ? ('👨‍🍳代烤中 ' + Math.ceil(st.masterGrillerTimer) + 's') : '▶ 金牌师傅代烤';
    drawBtn(ctx, 'btn_rew_lock', pad, rewY, rewW, rewH, lockLbl, '60s不焦·双倍小费', {
      fill: '#4C2A14', stroke: '#FFD166', fontSize: 11.5, subSize: 9
    });
    drawBtn(ctx, 'btn_rew_master', pad + rewW + 8, rewY, rewW, rewH, masterLbl, '60s自动爆油起串', {
      fill: '#1D334A', stroke: '#38E8C6', fontSize: 11.5, subSize: 9
    });

    // 5. 底部选串备货托盘 + 提前收摊结账
    var trayY = rewY + rewH + 7;
    var trayH = Math.max(46, Math.min(58, bottomLimit - trayY));
    var list = AIGCUtils.Data.SKEWERS;
    var closeW = 64;
    var itemGap = 4;
    var itemW = (w - pad * 2 - closeW - itemGap * 5) / 5;
    for (var k = 0; k < list.length; k++) {
      var sk = list[k];
      var ix = pad + k * (itemW + itemGap);
      var sel = st.selectedSkewer === sk.id;
      var qty = st.stock[sk.id] || 0;
      regRect('pick_' + sk.id, ix, trayY, itemW, trayH, { id: sk.id });
      fillRRect(ctx, ix, trayY, itemW, trayH, 8, sel ? '#422952' : '#21182E', sel ? '#FFD166' : 'rgba(255,255,255,0.16)', sel ? 2 : 1);
      drawText(ctx, sk.shortName, ix + itemW * 0.5, trayY + 15, itemW - 4, '700 10.5px ' + FONT, sel ? '#FFD166' : '#FFF6E8', 'center');
      drawText(ctx, '余' + qty, ix + itemW * 0.5, trayY + 34, itemW - 4, '700 11px ' + FONT, qty > 0 ? '#38E8C6' : '#FF4D5A', 'center');
    }
    drawBtn(ctx, 'btn_finish_shift', w - pad - closeW, trayY, closeW, trayH, '收摊', '结账', {
      fill: '#5B2338', stroke: '#FF3B6B', fontSize: 12, subSize: 9.5, radius: 9
    });
  }

  // ── 备货与升级阶段面板（Phase B: 'prep'） ──────────────────────────────────
  function drawPrepWorkbench(ctx, st, w, topY, bottomLimit) {
    var pad = 10;
    var availH = bottomLimit - topY;

    // 顶行标题 + 智能补货 + 激励点2（江湖大哥包场）
    var h1 = 36;
    var bW = 84;
    var rewW = 122;
    drawText(ctx, '明日穿串备货', pad + 4, topY + h1 * 0.5, w - pad * 2 - bW - rewW - 16, '700 14px ' + FONT, '#FFD166', 'left');
    drawBtn(ctx, 'btn_smart_stock', w - pad - bW - rewW - 6, topY, bW, h1, '一键补货', null, {
      fill: '#2B4236', stroke: '#3DDC97', fontSize: 11.5, radius: 8
    });
    drawBtn(ctx, 'btn_rew_brother', w - pad - rewW, topY, rewW, h1, '▶ 大哥包场清货', null, {
      fill: '#592C14', stroke: '#FFD166', fontSize: 11, radius: 8, disabled: st.dayBrotherUsed
    });

    // 5种烤串进货卡片（一排5张）
    var row1Y = topY + h1 + 7;
    var row1H = Math.min(82, Math.floor(availH * 0.28));
    var list = AIGCUtils.Data.SKEWERS;
    var gap = 5;
    var cardW = (w - pad * 2 - gap * 4) / 5;
    for (var i = 0; i < list.length; i++) {
      var sk = list[i];
      var cx = pad + i * (cardW + gap);
      var cost5 = sk.cost * 5;
      var canBuy = st.money >= cost5;
      regRect('buy_' + sk.id, cx, row1Y, cardW, row1H, { id: sk.id });
      fillRRect(ctx, cx, row1Y, cardW, row1H, 9, '#241A33', canBuy ? 'rgba(255,209,102,0.55)' : 'rgba(255,255,255,0.14)', 1.2);
      drawText(ctx, sk.shortName, cx + cardW * 0.5, row1Y + 14, cardW - 4, '700 10.5px ' + FONT, '#FFF6E8', 'center');
      drawText(ctx, '存 ' + (st.stock[sk.id] || 0), cx + cardW * 0.5, row1Y + 34, cardW - 4, '700 12px ' + FONT, '#38E8C6', 'center');
      fillRRect(ctx, cx + 4, row1Y + row1H - 26, cardW - 8, 21, 6, canBuy ? '#FF5A1F' : '#3C324A');
      drawText(ctx, '+5 ¥' + cost5, cx + cardW * 0.5, row1Y + row1H - 15.5, cardW - 10, '700 10px ' + FONT, canBuy ? '#FFF6E8' : '#8F80A0', 'center');
    }

    // 店铺硬件升级 2x2 网格
    var upTitleY = row1Y + row1H + 14;
    drawText(ctx, '店铺扩建与人手升级', pad + 4, upTitleY, 200, '700 13px ' + FONT, '#FFF6E8', 'left');
    var upY = upTitleY + 12;
    var footH = 48;
    var upGridH = Math.max(96, bottomLimit - upY - footH - 10);
    var upCellH = (upGridH - 6) / 2;
    var upCellW = (w - pad * 2 - 6) / 2;
    var ups = AIGCUtils.Data.UPGRADES;
    for (var u = 0; u < ups.length; u++) {
      var up = ups[u];
      var col = u % 2;
      var row = Math.floor(u / 2);
      var ux = pad + col * (upCellW + 6);
      var uy = upY + row * (upCellH + 6);
      var curLv = st.upgrades[up.id] || 0;
      var isMax = curLv >= up.maxLv;
      var cost = isMax ? 0 : up.costs[curLv];
      var ok = !isMax && st.money >= cost;
      regRect('upg_' + up.id, ux, uy, upCellW, upCellH, { id: up.id });
      fillRRect(ctx, ux, uy, upCellW, upCellH, 10, '#241B35', ok ? '#38E8C6' : 'rgba(255,255,255,0.14)', ok ? 1.5 : 1);
      drawText(ctx, up.name + ' Lv.' + curLv, ux + 8, uy + 14, upCellW - 64, '700 12px ' + FONT, '#FFD166', 'left');
      drawText(ctx, up.effectText(curLv), ux + 8, uy + upCellH - 14, upCellW - 16, '500 10px ' + FONT, '#D8C7B2', 'left');
      var tagTxt = isMax ? '已满级' : ('¥' + cost);
      fillRRect(ctx, ux + upCellW - 56, uy + 6, 48, 20, 6, isMax ? '#364A3E' : (ok ? '#1D6B68' : '#3A2E4B'));
      drawText(ctx, tagTxt, ux + upCellW - 32, uy + 16, 44, '700 10.5px ' + FONT, isMax ? '#8CF09E' : (ok ? '#FFF6E8' : '#9C8AA6'), 'center');
    }

    // 底部：喝汤回血 + 开启下一夜出摊
    var footY = bottomLimit - footH;
    var restW = 108;
    drawBtn(ctx, 'btn_rest', pad, footY, restW, footH, '🍲 喝汤回血', '¥60 · 精力+28', {
      fill: '#2C3A4E', stroke: '#38E8C6', fontSize: 12, subSize: 9.5, radius: 10
    });
    drawBtn(ctx, 'btn_next_night', pad + restW + 8, footY, w - pad * 2 - restW - 8, footH, '🔥 开启第 ' + (st.day + 1) + ' 夜出摊 →', '生炭起炉·迎客开烤', {
      fill: '#E84A1A', stroke: '#FFD166', fontSize: 15, subSize: 10, radius: 10, glow: 'rgba(255,90,31,0.45)'
    });
  }

  // ── 剧情 / 行业事件 / 每5夜生死考统一弹窗（带情绪头像 + 因果标签） ────────
  function drawEventModal(ctx, st, w, h, topY, bottomLimit) {
    var ev = st.activeEvent;
    if (!ev) return;

    ctx.fillStyle = 'rgba(8, 5, 16, 0.76)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 24, 368);
    var mx = (w - mw) * 0.5;
    var bodyFont = '500 13px ' + FONT;
    var lines = wrapLines(ctx, ev.body, mw - 32, bodyFont);
    var choiceCount = ev.choices.length;
    var choiceH = 54;
    var headerH = 82;
    var bodyH = lines.length * 19 + 16;
    var mh = Math.min(bottomLimit - topY - 10, headerH + bodyH + choiceCount * (choiceH + 8) + 22);
    var my = Math.max(topY + 4, (topY + bottomLimit - mh) * 0.5);

    var frameStroke = ev.kind === 'boss' ? '#FF3B6B' : (ev.kind === 'story' ? '#38E8C6' : '#FFD166');
    fillRRect(ctx, mx, my, mw, mh, 16, '#1E152B', frameStroke, 2.2);

    // 顶部角色情绪头像 + 身份标签
    drawCharacterPortrait(ctx, ev.speaker, ev.mood, mx + 36, my + 40, 24);
    var tagText = ev.kind === 'boss' ? '⚡ 生死大考' : (ev.kind === 'story' ? '✦ 回旋镖暗线' : '夜宵江湖奇遇');
    fillRRect(ctx, mx + 68, my + 14, 96, 18, 9, ev.kind === 'boss' ? '#5E182B' : '#2E2346', frameStroke, 1);
    drawText(ctx, tagText, mx + 116, my + 23.5, 90, '700 10px ' + FONT, frameStroke, 'center');
    drawText(ctx, ev.title, mx + 68, my + 44, mw - 80, '700 14px ' + FONT, '#FFF6E8', 'left');
    drawText(ctx, ev.speaker + ' · ' + ev.role, mx + 68, my + 62, mw - 80, '500 11px ' + FONT, '#B8A6C8', 'left');

    // 正文（自动换行绝不溢出）
    var textStartY = my + headerH + 8;
    for (var l = 0; l < lines.length; l++) {
      drawText(ctx, lines[l], mx + 16, textStartY + l * 19, mw - 32, bodyFont, '#F5E8D7', 'left');
    }

    // 选项按钮（含清晰因果预览标签）
    var optStartY = my + mh - choiceCount * (choiceH + 8) - 10;
    for (var c = 0; c < choiceCount; c++) {
      var ch = ev.choices[c];
      var oy = optStartY + c * (choiceH + 8);
      drawBtn(ctx, 'ev_opt_' + c, mx + 14, oy, mw - 28, choiceH, ch.label, '因果：' + ch.preview, {
        fill: c === 0 ? '#4B2436' : '#28203B',
        stroke: c === 0 ? '#FFD166' : 'rgba(184,166,200,0.45)',
        fontSize: 12.5,
        subSize: 10.5,
        subColor: c === 0 ? '#FFD166' : '#38E8C6',
        radius: 11,
        meta: { index: c }
      });
    }
  }

  // ── 凌晨收摊结算弹窗（激励点4：营业额双倍，非激励按钮 0.8s 延迟防误触） ────
  function drawSettleModal(ctx, st, w, h, topY, bottomLimit) {
    ctx.fillStyle = 'rgba(8, 5, 16, 0.78)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 28, 354);
    var mh = 318;
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 8, (topY + bottomLimit - mh) * 0.5);

    fillRRect(ctx, mx, my, mw, mh, 16, '#1E152B', '#FFD166', 2.2);
    drawText(ctx, '第 ' + st.day + ' 夜 · 凌晨收摊账本', mx + mw * 0.5, my + 28, mw - 24, '700 17px ' + FONT, '#FFD166', 'center');

    var rows = [
      ['今夜烧烤营业额', '¥' + st.dayRevenue, '#FFD166'],
      ['成功出串 / 搭售冰啤', st.dayServed + ' 串 / ' + st.dayBeerSold + ' 打', '#38E8C6'],
      ['隔夜鲜货损耗', st.daySpoilageLoss > 0 ? ('-' + st.daySpoilageLoss + ' 串 (鲜度微降)') : '0 串 (保鲜完美)', st.daySpoilageLoss > 0 ? '#FF8C2B' : '#3DDC97'],
      ['当前流动资金 / 口碑', '¥' + st.money + '  |  口碑 ' + Math.round(st.reputation), '#FFF6E8']
    ];
    for (var i = 0; i < rows.length; i++) {
      var ry = my + 60 + i * 30;
      fillRRect(ctx, mx + 16, ry - 12, mw - 32, 26, 7, 'rgba(255,255,255,0.05)');
      drawText(ctx, rows[i][0], mx + 24, ry + 1, mw * 0.5, '500 12px ' + FONT, '#D8C7B2', 'left');
      drawText(ctx, rows[i][1], mx + mw - 24, ry + 1, mw * 0.5, '700 12.5px ' + FONT, rows[i][2], 'right');
    }

    if (st.hospitalNotice) {
      drawText(ctx, '⚠ ' + st.hospitalNotice, mx + mw * 0.5, my + 186, mw - 28, '600 10.5px ' + FONT, '#FF6B78', 'center');
    }

    // 激励按钮：营业额双倍
    drawBtn(ctx, 'btn_rew_double', mx + 18, my + 200, mw - 36, 48, '▶ 凌晨营业额双倍入账', '额外多收 +¥' + Math.max(120, st.dayRevenue), {
      fill: '#D94814', stroke: '#FFD166', fontSize: 14, subSize: 10.5, radius: 11, glow: 'rgba(255,140,43,0.4)'
    });

    // 非激励按钮：延迟 0.8s 激活防误触
    var ready = AIGCUtils.Game.canDismissSettle();
    var btnLbl = st.day >= st.maxDays ? '查看终局人生战报' : (ready ? '直接收下账款' : '核对账本中…');
    drawBtn(ctx, 'btn_settle_ok', mx + 18, my + 258, mw - 36, 42, btnLbl, null, {
      fill: '#2C213E', stroke: 'rgba(216,199,178,0.4)', fontSize: 13, radius: 10, disabled: !ready
    });
  }

  // ── 暂停统一弹窗（继续 / 图鉴 / 重开 / 回首页 / 分享） ───────────────────
  function drawPauseModal(ctx, w, h, topY, bottomLimit) {
    ctx.fillStyle = 'rgba(8, 5, 16, 0.78)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 48, 310);
    var mh = 326;
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 8, (topY + bottomLimit - mh) * 0.5);

    fillRRect(ctx, mx, my, mw, mh, 16, '#1E152B', '#FFD166', 2);
    drawText(ctx, '暂停一下 · 烟火歇脚', mx + mw * 0.5, my + 30, mw - 24, '700 17px ' + FONT, '#FFD166', 'center');

    var items = [
      ['pause_resume', '继续营业', '#E84A1A', '#FFD166'],
      ['pause_codex', '烤串图鉴与秘方', '#2C2342', '#38E8C6'],
      ['pause_restart', '重新开始新局', '#2C2342', '#FF8C2B'],
      ['pause_home', '回到首页看板', '#2C2342', '#B8A6C8'],
      ['pause_share', '分享我的烟火摊', '#1B4B4E', '#38E8C6']
    ];
    for (var i = 0; i < items.length; i++) {
      drawBtn(ctx, items[i][0], mx + 22, my + 58 + i * 50, mw - 44, 42, items[i][1], null, {
        fill: items[i][2], stroke: items[i][3], fontSize: 13.5, radius: 10
      });
    }
  }

  // ── 烤串图鉴 / 秘方 / 6大结局成就墙弹窗 ──────────────────────────────────
  function drawCodexModal(ctx, st, w, h, topY, bottomLimit) {
    var profile = AIGCUtils.Game.getProfile();
    ctx.fillStyle = 'rgba(8, 5, 16, 0.82)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 20, 376);
    var mh = Math.min(bottomLimit - topY - 12, 520);
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 4, (topY + bottomLimit - mh) * 0.5);

    fillRRect(ctx, mx, my, mw, mh, 16, '#1B1328', '#FFD166', 2);
    drawText(ctx, '烟火图鉴与成就墙', mx + 18, my + 24, mw - 72, '700 16px ' + FONT, '#FFD166', 'left');
    drawBtn(ctx, 'codex_close', mx + mw - 52, my + 10, 38, 28, '关闭', null, {
      fill: '#3A233A', stroke: '#FF6B78', fontSize: 11, radius: 7
    });

    // 3个标签页
    var tabs = [
      ['skewers', '5大烤串'],
      ['recipes', '8大秘方(' + profile.unlockedRecipes.length + '/8)'],
      ['endings', '6大结局(' + profile.unlockedEndings.length + '/6)']
    ];
    var tabW = (mw - 32 - 10) / 3;
    for (var t = 0; t < tabs.length; t++) {
      var active = st.codexTab === tabs[t][0];
      drawBtn(ctx, 'codex_tab_' + tabs[t][0], mx + 16 + t * (tabW + 5), my + 46, tabW, 30, tabs[t][1], null, {
        fill: active ? '#FF5A1F' : '#281F3B', stroke: active ? '#FFD166' : 'rgba(255,255,255,0.18)', fontSize: 11, radius: 8
      });
    }

    var listY = my + 86;
    var listH = mh - 98;
    if (st.codexTab === 'skewers') {
      var list = AIGCUtils.Data.SKEWERS;
      var rowH = Math.floor((listH - 20) / 5);
      for (var i = 0; i < list.length; i++) {
        var sk = list[i];
        var ry = listY + i * (rowH + 4);
        fillRRect(ctx, mx + 14, ry, mw - 28, rowH, 10, '#261C38', 'rgba(255,209,102,0.35)', 1);
        drawSkewerArt(ctx, sk, mx + 40, ry + rowH * 0.5, Math.min(20, rowH * 0.36), { spiced: true });
        var cnt = (profile.servedBySkewer && profile.servedBySkewer[sk.id]) || 0;
        drawText(ctx, sk.name + '  (累计烤出 ' + cnt + ' 串)', mx + 68, ry + rowH * 0.32, mw - 92, '700 12px ' + FONT, '#FFD166', 'left');
        drawText(ctx, sk.lore, mx + 68, ry + rowH * 0.70, mw - 92, '500 10.5px ' + FONT, '#D8C7B2', 'left');
      }
    } else if (st.codexTab === 'recipes') {
      var recs = AIGCUtils.Data.CODEX_RECIPES;
      var rH = Math.floor((listH - 28) / 8);
      for (var j = 0; j < recs.length; j++) {
        var rec = recs[j];
        var got = profile.unlockedRecipes.indexOf(rec.id) !== -1;
        var yy = listY + j * (rH + 3.5);
        fillRRect(ctx, mx + 14, yy, mw - 28, rH, 8, got ? '#2E2346' : '#1E182B', got ? '#38E8C6' : 'rgba(255,255,255,0.1)', 1);
        drawText(ctx, (got ? '★ ' : '🔒 ') + rec.name, mx + 22, yy + rH * 0.34, mw - 120, '700 11.5px ' + FONT, got ? '#FFD166' : '#8C7CA0', 'left');
        drawText(ctx, rec.desc, mx + 22, yy + rH * 0.74, mw - 44, '500 9.5px ' + FONT, '#B8A6C8', 'left');
        drawText(ctx, rec.bonus, mx + mw - 22, yy + rH * 0.34, 96, '700 10px ' + FONT, got ? '#38E8C6' : '#6E6182', 'right');
      }
    } else {
      var ends = AIGCUtils.Data.ENDINGS;
      var eH = Math.floor((listH - 22) / 6);
      for (var e = 0; e < ends.length; e++) {
        var ed = ends[e];
        var unl = profile.unlockedEndings.indexOf(ed.id) !== -1;
        var ey = listY + e * (eH + 3.5);
        fillRRect(ctx, mx + 14, ey, mw - 28, eH, 9, unl ? '#32203E' : '#1E182B', unl ? ed.badgeColor : 'rgba(255,255,255,0.12)', 1.2);
        drawText(ctx, (unl ? '🏆 ' : '🔒 ') + ed.title + ' · ' + ed.rank, mx + 22, ey + eH * 0.33, mw - 44, '700 12px ' + FONT, unl ? ed.badgeColor : '#9C8AA6', 'left');
        drawText(ctx, '条件：' + ed.conditionHint, mx + 22, ey + eH * 0.72, mw - 44, '500 10px ' + FONT, '#D8C7B2', 'left');
      }
    }
  }

  // ── 局末高传播度「发家致富人生战报卡」 ────────────────────────────────────
  function drawEndingReport(ctx, st, w, h, topY, bottomLimit) {
    var ed = st.ending || AIGCUtils.Data.ENDINGS[4];
    var tier = AIGCUtils.Game.getTierDef(st.tierLevel);
    var flags = st.storyFlags || {};

    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#120A1E');
    grad.addColorStop(0.5, '#26142C');
    grad.addColorStop(1, '#120A1A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    var pad = 14;
    var cw = w - pad * 2;
    var cardY = topY + 2;
    var btnAreaH = 104;
    var cardH = Math.max(300, bottomLimit - cardY - btnAreaH - 10);

    fillRRect(ctx, pad, cardY, cw, cardH, 16, '#1E142B', ed.badgeColor, 2.4);
    drawText(ctx, '发家致富人生战报卡 · 25夜终局', w * 0.5, cardY + 22, cw - 20, '700 12px ' + FONT, '#D8C7B2', 'center');
    fillRRect(ctx, w * 0.5 - 86, cardY + 36, 172, 22, 11, '#3B1E36', ed.badgeColor, 1);
    drawText(ctx, ed.rank, w * 0.5, cardY + 47.5, 164, '700 11px ' + FONT, ed.badgeColor, 'center');
    drawText(ctx, '【' + ed.title + '】', w * 0.5, cardY + 78, cw - 20, '800 24px ' + FONT, '#FFD166', 'center');
    drawText(ctx, '击败全城 ' + ed.beatPercent + '% 深夜摊主', w * 0.5, cardY + 102, cw - 20, '700 12px ' + FONT, '#38E8C6', 'center');

    // 四格核心战绩
    var mY = cardY + 118;
    var mW = (cw - 28 - 8) / 2;
    var metrics = [
      ['25夜总营业额', '¥' + st.totalRevenue, '#FFD166'],
      ['最终店铺等级', 'T' + st.tierLevel + ' ' + tier.shortName, tier.badgeColor],
      ['最终口碑 / 良心', Math.round(st.reputation) + ' / ' + Math.round(st.conscience), '#38E8C6'],
      ['生死考 / 最高连击', st.bossCleared + '关 / ' + st.maxCombo + '连击', '#FF8C2B']
    ];
    for (var m = 0; m < metrics.length; m++) {
      var mx = pad + 14 + (m % 2) * (mW + 8);
      var my = mY + Math.floor(m / 2) * 44;
      fillRRect(ctx, mx, my, mW, 38, 8, 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.12)', 1);
      drawText(ctx, metrics[m][0], mx + 8, my + 11, mW - 16, '500 10px ' + FONT, '#B8A6C8', 'left');
      drawText(ctx, metrics[m][1], mx + 8, my + 27, mW - 16, '700 12.5px ' + FONT, metrics[m][2], 'left');
    }

    // 三条跨天回旋镖因果回顾
    var arcY = mY + 96;
    drawText(ctx, '关键回旋镖因果回顾', pad + 16, arcY, cw - 32, '700 12px ' + FONT, '#FFD166', 'left');
    var arcLines = [
      '① 老郑：' + (flags.zhengBoomerangWin ? '工地兄弟镇场 + 百人团餐签单' : '擦肩而过，独自扛过街面风波'),
      '② 阿弦：' + (flags.axianViralSuccess ? '百万播放引爆全城，守住现烤口碑' : '错过流量风口，稳守老街熟客'),
      '③ 小川：' + (flags.chuanPartner ? '分干股合伙共赢，开出烟火分店' : (flags.chuanRival ? '师徒分道扬镳，各自为战' : '孤胆熬夜守炉，手艺独攥掌心'))
    ];
    for (var a = 0; a < arcLines.length; a++) {
      drawText(ctx, arcLines[a], pad + 16, arcY + 20 + a * 18, cw - 32, '500 11px ' + FONT, '#F2E5D5', 'left');
    }

    // 结局寄语
    var epiY = arcY + 80;
    var epiLines = wrapLines(ctx, ed.epilogue, cw - 32, '500 11px ' + FONT);
    for (var el = 0; el < Math.min(4, epiLines.length); el++) {
      if (epiY + el * 16 < cardY + cardH - 8) {
        drawText(ctx, epiLines[el], pad + 16, epiY + el * 16, cw - 32, '500 11px ' + FONT, '#C9B8D6', 'left');
      }
    }

    // 底部操作按钮（两排，严格位于 bottomLimit 之上）
    var row1Y = bottomLimit - btnAreaH + 6;
    var w3 = (cw - 12) / 3;
    drawBtn(ctx, 'end_share', pad, row1Y, w3, 42, '📤 炫耀战报', null, {
      fill: '#D94814', stroke: '#FFD166', fontSize: 12, radius: 10
    });
    drawBtn(ctx, 'end_record', pad + w3 + 6, row1Y, w3, 42, '🎬 录制高光', null, {
      fill: '#3A234E', stroke: '#FF3B6B', fontSize: 12, radius: 10
    });
    drawBtn(ctx, 'end_shortcut', pad + (w3 + 6) * 2, row1Y, w3, 42, '📌 添至桌面', null, {
      fill: '#184A52', stroke: '#38E8C6', fontSize: 12, radius: 10
    });

    var row2Y = row1Y + 50;
    var w2 = (cw - 8) / 2;
    drawBtn(ctx, 'end_codex', pad, row2Y, w2, 44, '📖 图鉴与结局墙', null, {
      fill: '#2B2040', stroke: '#FFD166', fontSize: 13, radius: 10
    });
    drawBtn(ctx, 'end_replay', pad + w2 + 8, row2Y, w2, 44, '🔥 二刷冲击隐藏结局', null, {
      fill: '#FF5A1F', stroke: '#FFD166', fontSize: 13, radius: 10, glow: 'rgba(255,90,31,0.45)'
    });
  }

  // ── 首页看板（供暂停点「回到首页」时展示） ────────────────────────────────
  function drawHomeScreen(ctx, st, w, h, topY, bottomLimit, tSec) {
    drawMidnightScene(ctx, st, w, 0, h * 0.56, tSec);
    var grad = ctx.createLinearGradient(0, h * 0.45, 0, h);
    grad.addColorStop(0, 'rgba(14,10,24,0)');
    grad.addColorStop(0.28, '#140E22');
    grad.addColorStop(1, '#0C0816');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.45, w, h * 0.55);

    var profile = AIGCUtils.Game.getProfile();
    drawText(ctx, '深夜烧烤摊', w * 0.5, topY + 34, w - 32, '800 30px ' + FONT, '#FFD166', 'center');
    drawText(ctx, '烟 火 一 哥', w * 0.5, topY + 68, w - 32, '800 22px ' + FONT, '#FF5A1F', 'center');
    drawText(ctx, '25夜炭火微操 · 深夜酒桌众生相', w * 0.5, topY + 96, w - 32, '600 13px ' + FONT, '#FFF6E8', 'center');

    var boxY = bottomLimit - 188;
    fillRRect(ctx, 20, boxY, w - 40, 62, 12, 'rgba(34,24,48,0.9)', 'rgba(255,209,102,0.45)', 1.2);
    drawText(ctx, '历史最高营业额：¥' + (profile.bestRevenue || 0) + '   |   最高店铺：T' + (profile.bestTier || 1), w * 0.5, boxY + 21, w - 56, '700 12px ' + FONT, '#FFD166', 'center');
    drawText(ctx, '已解锁秘方 ' + profile.unlockedRecipes.length + '/8   ·   已达成结局 ' + profile.unlockedEndings.length + '/6', w * 0.5, boxY + 44, w - 56, '500 11px ' + FONT, '#38E8C6', 'center');

    drawBtn(ctx, 'home_start', 20, bottomLimit - 112, w - 40, 52, '🔥 支摊点火·开始体验', null, {
      fill: '#E84A1A', stroke: '#FFD166', fontSize: 16, radius: 12, glow: 'rgba(255,90,31,0.5)'
    });
    var halfW = (w - 48) / 2;
    drawBtn(ctx, 'home_codex', 20, bottomLimit - 48, halfW, 42, '📖 烤串图鉴', null, {
      fill: '#2B2040', stroke: '#38E8C6', fontSize: 13, radius: 10
    });
    drawBtn(ctx, 'home_shortcut', 28 + halfW, bottomLimit - 48, halfW, 42, '📌 添至桌面', null, {
      fill: '#1D444B', stroke: '#FFD166', fontSize: 13, radius: 10
    });
  }

  // ── 纯 Canvas H5 激励视频测试遮罩（0 DOM / 0 违禁词 / 取消严格不发奖） ────
  function drawAdTestOverlay(ctx, overlay, w, h, topY, bottomLimit) {
    ctx.fillStyle = 'rgba(6, 4, 14, 0.88)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 32, 336);
    var mh = 248;
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 12, (topY + bottomLimit - mh) * 0.5);

    fillRRect(ctx, mx, my, mw, mh, 16, '#1E162E', '#FFD166', 2);
    // 右上角 × 取消按钮（严格不发奖）
    drawBtn(ctx, 'ad_cancel', mx + mw - 40, my + 10, 30, 30, '×', null, {
      fill: '#3B2338', stroke: '#FF6B78', fontSize: 16, radius: 15
    });

    drawText(ctx, '▶ 激励体验演示', mx + mw * 0.5, my + 46, mw - 40, '700 18px ' + FONT, '#FFD166', 'center');
    drawText(ctx, '本地预览零等待演示，上线后自动接入官方激励视频', mx + mw * 0.5, my + 82, mw - 30, '500 11.5px ' + FONT, '#D8C7B2', 'center');
    fillRRect(ctx, mx + 18, my + 104, mw - 36, 46, 10, 'rgba(255,209,102,0.1)', 'rgba(255,209,102,0.4)', 1);
    drawText(ctx, '本次权益：' + overlay.rewardTitle, mx + mw * 0.5, my + 127, mw - 48, '700 12px ' + FONT, '#38E8C6', 'center');

    drawBtn(ctx, 'ad_confirm', mx + 22, my + 174, mw - 44, 48, '关闭并领取权益', null, {
      fill: '#E84A1A', stroke: '#FFD166', fontSize: 15, radius: 11, glow: 'rgba(255,90,31,0.45)'
    });
  }

  // ── 粒子、飘字、升阶喜报与 Toast ─────────────────────────────────────────
  function drawEffects(ctx, st, w, h, topY) {
    for (var p = 0; p < st.particles.length; p++) {
      var pt = st.particles[p];
      var a = clamp01(pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.xRatio * w + pt.dx, pt.yRatio * h + pt.dy, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (var f = 0; f < st.floats.length; f++) {
      var fl = st.floats[f];
      var fa = clamp01(fl.life / fl.maxLife);
      ctx.save();
      ctx.globalAlpha = fa;
      ctx.font = '800 ' + fl.size + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(15, 8, 22, 0.9)';
      ctx.strokeText(fl.text, fl.xRatio * w, fl.yRatio * h);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.xRatio * w, fl.yRatio * h);
      ctx.restore();
    }

    // 店铺升阶横幅
    if (st.tierUpgradeBanner && nowMs() < st.tierUpgradeBanner.until) {
      var bw = Math.min(w - 28, 320);
      var bx = (w - bw) * 0.5;
      var by = topY + 86;
      fillRRect(ctx, bx, by, bw, 46, 12, 'rgba(64, 24, 18, 0.95)', '#FFD166', 2);
      drawText(ctx, '🎉 店铺升阶：T' + st.tierUpgradeBanner.level + ' ' + st.tierUpgradeBanner.name, w * 0.5, by + 16, bw - 16, '700 13px ' + FONT, '#FFD166', 'center');
      drawText(ctx, st.tierUpgradeBanner.desc, w * 0.5, by + 34, bw - 16, '500 10.5px ' + FONT, '#FFF6E8', 'center');
    }

    // 非阻塞提示 Toast（位于顶部胶囊与主 HUD 之间的呼吸带，不遮挡店铺与操作台）
    if (st.toastText && nowMs() < st.toastUntil) {
      var tw = Math.min(w - 30, 344);
      var tx = (w - tw) * 0.5;
      var ty = Math.max(58, topY - 36);
      fillRRect(ctx, tx, ty, tw, 28, 14, 'rgba(18, 12, 28, 0.92)', 'rgba(255, 209, 102, 0.65)', 1.2);
      drawText(ctx, st.toastText, w * 0.5, ty + 14.5, tw - 18, '600 11.5px ' + FONT, '#FFF6E8', 'center');
    }
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // ── 主绘制函数（绘制到 2D 离屏画布，再上传至 WebGL 主画布） ───────────────
  function render2D(ctx, w, h, tSec) {
    var st = AIGCUtils.Game && AIGCUtils.Game.getState();
    if (!st) return;

    AIGCUtils.UI.rects = {};

    var safeTop = (AIGCUtils.Layout && AIGCUtils.Layout.safeTop) || 0;
    var topY = Math.max(safeTop + 64, 112);
    var bottomLimit = h - 70;

    // 震屏偏移
    var sx = 0, sy = 0;
    if (st.shakeTime > 0 && st.shakeAmp > 0) {
      sx = (Math.random() - 0.5) * st.shakeAmp * 2;
      sy = (Math.random() - 0.5) * st.shakeAmp * 2;
    }

    ctx.save();
    ctx.translate(sx, sy);

    // 整体深夜底色
    ctx.fillStyle = '#0D0916';
    ctx.fillRect(0, 0, w, h);

    if (st.screen === 'home') {
      drawHomeScreen(ctx, st, w, h, topY, bottomLimit, tSec);
    } else if (st.screen === 'ending') {
      drawEndingReport(ctx, st, w, h, topY, bottomLimit);
    } else {
      // 主玩法屏幕：顶部安全区 HUD -> 5阶动态店铺场景 -> 烤串台/备货台
      var afterHudY = drawTopHud(ctx, st, w, topY);
      var sceneH = clamp(Math.floor((bottomLimit - afterHudY) * 0.33), 146, 206);
      drawMidnightScene(ctx, st, w, afterHudY, sceneH, tSec);

      // 桌面回访礼小浮条（第2夜起且未安装且支持时显示，不挡主操作）
      if (st.day >= 2 && !AIGCUtils.Platform.isShortcutInstalled() && AIGCUtils.Platform.isShortcutSupported() && st.phase === 'prep') {
        drawBtn(ctx, 'btn_shortcut_float', w - 118, afterHudY + sceneH - 30, 108, 24, '📌 添桌面领300', null, {
          fill: 'rgba(22, 68, 74, 0.92)', stroke: '#38E8C6', fontSize: 10, radius: 12
        });
      }

      var workY = afterHudY + sceneH + 6;
      if (st.phase === 'prep') {
        drawPrepWorkbench(ctx, st, w, workY, bottomLimit);
      } else {
        drawGrillWorkbench(ctx, st, w, workY, bottomLimit, tSec);
      }
    }

    // 粒子、飘字与 Toast
    drawEffects(ctx, st, w, h, topY);

    // 模态弹窗层级（保证只激活最顶层按钮热区）
    if (st.phase === 'event' && st.activeEvent && !st.paused && !st.showCodex) {
      AIGCUtils.UI.rects = {};
      drawEventModal(ctx, st, w, h, topY, bottomLimit);
    } else if (st.phase === 'settle' && !st.paused && !st.showCodex) {
      AIGCUtils.UI.rects = {};
      drawSettleModal(ctx, st, w, h, topY, bottomLimit);
    }

    if (st.paused) {
      AIGCUtils.UI.rects = {};
      drawPauseModal(ctx, w, h, topY, bottomLimit);
    }

    if (st.showCodex) {
      AIGCUtils.UI.rects = {};
      drawCodexModal(ctx, st, w, h, topY, bottomLimit);
    }

    var adOverlay = AIGCUtils.Platform.getAdOverlay();
    if (adOverlay) {
      AIGCUtils.UI.rects = {};
      drawAdTestOverlay(ctx, adOverlay, w, h, topY, bottomLimit);
    }

    ctx.restore();
  }

  // ── WebGL 全屏纹理桥接（完全不修改锁定 main.js） ───────────────────────────
  function ensureGlResources(gl) {
    if (_glProg) return true;
    var vsSrc = 'attribute vec2 aPos; attribute vec2 aUv; varying vec2 vUv; void main(){ vUv=aUv; gl_Position=vec4(aPos,0.0,1.0); }';
    var fsSrc = 'precision mediump float; varying vec2 vUv; uniform sampler2D uTex; void main(){ gl_FragColor=texture2D(uTex,vUv); }';

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }

    var vs = compile(gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    _glProg = gl.createProgram();
    gl.attachShader(_glProg, vs);
    gl.attachShader(_glProg, fs);
    gl.linkProgram(_glProg);

    _glBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    var verts = new Float32Array([
      -1, -1, 0, 1,
       1, -1, 1, 1,
      -1,  1, 0, 0,
       1,  1, 1, 0
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    _glTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return true;
  }

  function renderFrame(gl) {
    var now = nowMs();
    var dt = _lastFrameMs ? (now - _lastFrameMs) / 1000 : 0.016;
    _lastFrameMs = now;

    if (AIGCUtils.Game && AIGCUtils.Game.update) {
      AIGCUtils.Game.update(dt);
    }

    var w = (AIGCUtils.Layout && AIGCUtils.Layout.w) || 414;
    var h = (AIGCUtils.Layout && AIGCUtils.Layout.h) || 896;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pw = Math.max(1, Math.round(w * dpr));
    var ph = Math.max(1, Math.round(h * dpr));

    if (!_offCanvas && typeof KwaiRender !== 'undefined' && KwaiRender.createOffscreenCanvas) {
      _offCanvas = KwaiRender.createOffscreenCanvas(pw, ph);
      _offCtx = _offCanvas.getContext('2d');
    }
    if (!_offCanvas || !_offCtx) return;

    if (_offCanvas.width !== pw || _offCanvas.height !== ph) {
      _offCanvas.width = pw;
      _offCanvas.height = ph;
    }

    _offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render2D(_offCtx, w, h, now / 1000);

    ensureGlResources(gl);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.useProgram(_glProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);

    var locPos = gl.getAttribLocation(_glProg, 'aPos');
    var locUv = gl.getAttribLocation(_glProg, 'aUv');
    gl.enableVertexAttribArray(locPos);
    gl.enableVertexAttribArray(locUv);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 16, 0);
    gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 16, 8);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, _offCanvas);
    var locTex = gl.getUniformLocation(_glProg, 'uTex');
    if (locTex) gl.uniform1i(locTex, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // 挂接主画布 gl.clear（官方 render-api.md 标准方式，不改动锁定 main.js）
  (function installClearHook() {
    function tryHook() {
      if (!window.canvas) return false;
      var gl = null;
      try { gl = window.canvas.getContext('webgl'); } catch (e) {}
      if (!gl) return false;
      if (gl.__bbqHooked) return true;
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
      gl.__bbqHooked = true;
      return true;
    }
    if (!tryHook()) {
      var retry = function () { if (!tryHook()) requestAnimationFrame(retry); };
      requestAnimationFrame(retry);
    }
  })();

  AIGCUtils.Render = {
    renderFrame: renderFrame
  };
})();
