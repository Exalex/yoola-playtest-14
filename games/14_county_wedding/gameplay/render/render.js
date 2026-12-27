(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var PAL = {
    bgDark: '#21090D',
    bgMid: '#3B0D14',
    crimson: '#B21B26',
    crimsonBright: '#D92B38',
    gold: '#F4C65D',
    goldBright: '#FFE38E',
    parchment: '#FFF6E8',
    parchmentDeep: '#F3DFC1',
    ink: '#2D1214',
    inkSoft: '#6B4244',
    jade: '#289A72',
    jadeBright: '#6EE7B7',
    peony: '#E85C7A',
    amber: '#E68A2E'
  };

  var FONT_FAMILY = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';

  var _offCanvas = null;
  var _offCtx = null;
  var _glProgram = null;
  var _glTex = null;
  var _glBuf = null;
  var _glPosLoc = -1;
  var _buttons = [];

  function registerButton(id, x, y, w, h, onClick, meta) {
    _buttons.push({
      id: id,
      x: x,
      y: y,
      w: w,
      h: h,
      onClick: onClick,
      meta: meta || null
    });
  }

  function getButtons() {
    return _buttons;
  }

  function ensureOffscreen(pw, ph) {
    if (!_offCanvas) {
      if (typeof KwaiRender !== 'undefined' && KwaiRender.createOffscreenCanvas) {
        _offCanvas = KwaiRender.createOffscreenCanvas(pw, ph);
      }
      if (_offCanvas) {
        _offCtx = _offCanvas.getContext('2d');
      }
    }
    if (_offCanvas && (_offCanvas.width !== pw || _offCanvas.height !== ph)) {
      _offCanvas.width = pw;
      _offCanvas.height = ph;
    }
    return _offCtx;
  }

  function initWebGLBlit(gl) {
    if (_glProgram) return true;
    var vsSrc = 'attribute vec2 aPos;varying vec2 vUv;void main(){vUv=vec2(aPos.x*0.5+0.5,0.5-aPos.y*0.5);gl_Position=vec4(aPos,0.0,1.0);}';
    var fsSrc = 'precision mediump float;varying vec2 vUv;uniform sampler2D uTex;void main(){gl_FragColor=texture2D(uTex,vUv);}';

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
    _glProgram = prog;
    _glPosLoc = gl.getAttribLocation(prog, 'aPos');

    _glBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1,
      -1, 1, 1, -1, 1, 1
    ]), gl.STATIC_DRAW);

    _glTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return true;
  }

  function blitOffscreenToWebGL(gl) {
    if (!_offCanvas || !initWebGLBlit(gl)) return;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(_glProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, _glBuf);
    gl.enableVertexAttribArray(_glPosLoc);
    gl.vertexAttribPointer(_glPosLoc, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, _glTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, _offCanvas);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  // ======================== 2D 绘图辅助 ========================
  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 8, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function fillRound(ctx, x, y, w, h, r, fill, stroke, lineW) {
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
    var cur = '';
    for (var i = 0; i < str.length; i += 1) {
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
        if (maxLines && lines.length >= maxLines) {
          lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
          return lines;
        }
      } else {
        cur = next;
      }
    }
    if (cur.length > 0) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
    }
    return lines;
  }

  function drawWrapped(ctx, text, x, y, maxW, lineH, maxLines) {
    var lines = wrapLines(ctx, text, maxW, maxLines);
    for (var i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], x, y + i * lineH);
    }
    return lines.length;
  }

  function drawClippedText(ctx, text, x, y, maxW, align) {
    ctx.textAlign = align || 'left';
    var s = String(text || '');
    if (ctx.measureText(s).width <= maxW) {
      ctx.fillText(s, x, y);
      return;
    }
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) {
      s = s.slice(0, -1);
    }
    ctx.fillText(s + '…', x, y);
  }

  function drawLantern(ctx, x, y, scale, swing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(swing);
    ctx.scale(scale, scale);
    // 挂绳
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 0);
    ctx.stroke();
    // 灯笼体
    var grad = ctx.createRadialGradient(-3, 8, 2, 0, 11, 16);
    grad.addColorStop(0, '#FF704D');
    grad.addColorStop(0.65, '#D92B38');
    grad.addColorStop(1, '#7A0D18');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 11, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // 上下金帽
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(-5, 0, 10, 3);
    ctx.fillRect(-5, 20, 10, 3);
    // 囍点缀
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 9px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('喜', 0, 11.5);
    // 金穗流苏
    ctx.strokeStyle = PAL.goldBright;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 23);
    ctx.lineTo(0, 33);
    ctx.stroke();
    ctx.restore();
  }

  // 程序化人物情绪头像徽章
  function drawCharacterPortrait(ctx, speakerId, cx, cy, radius) {
    var chars = AIGCUtils.StoryData.CHARACTERS;
    var ch = chars[speakerId] || chars.boss_self;
    var slotKey = 'avatar-' + String(speakerId || 'boss_self').replace(/_/g, '-');
    var extImg = AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.getImage(slotKey);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = ch.bg;
    ctx.fill();
    ctx.save();
    ctx.clip();

    if (extImg) {
      ctx.drawImage(extImg, cx - radius, cy - radius, radius * 2, radius * 2);
    } else {
      // 光晕背景
      var g = ctx.createRadialGradient(cx, cy - radius * 0.25, 2, cx, cy, radius);
      g.addColorStop(0, 'rgba(255,227,142,0.32)');
      g.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // 肩部喜服
      ctx.fillStyle = ch.outfit;
      ctx.beginPath();
      ctx.ellipse(cx, cy + radius * 0.85, radius * 0.72, radius * 0.55, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      // 领口金边
      ctx.strokeStyle = ch.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - radius * 0.24, cy + radius * 0.42);
      ctx.lineTo(cx, cy + radius * 0.72);
      ctx.lineTo(cx + radius * 0.24, cy + radius * 0.42);
      ctx.stroke();

      // 头部与头发
      ctx.fillStyle = ch.hair;
      ctx.beginPath();
      ctx.arc(cx, cy - radius * 0.1, radius * 0.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ch.skin;
      ctx.beginPath();
      ctx.arc(cx, cy - radius * 0.04, radius * 0.39, 0, Math.PI * 2);
      ctx.fill();

      // 刘海/发饰
      ctx.fillStyle = ch.hair;
      ctx.beginPath();
      ctx.arc(cx, cy - radius * 0.24, radius * 0.4, Math.PI, Math.PI * 2);
      ctx.fill();

      // 情绪五官
      ctx.fillStyle = '#2B1618';
      ctx.beginPath();
      ctx.arc(cx - radius * 0.14, cy - radius * 0.06, 2.3, 0, Math.PI * 2);
      ctx.arc(cx + radius * 0.14, cy - radius * 0.06, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // 腮红
      ctx.fillStyle = 'rgba(232,92,122,0.32)';
      ctx.beginPath();
      ctx.arc(cx - radius * 0.22, cy + radius * 0.05, 4, 0, Math.PI * 2);
      ctx.arc(cx + radius * 0.22, cy + radius * 0.05, 4, 0, Math.PI * 2);
      ctx.fill();

      // 嘴部表情
      ctx.strokeStyle = '#6A2329';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (ch.mood === 'stern' || ch.mood === 'strict' || ch.mood === 'worried') {
        ctx.moveTo(cx - 5, cy + radius * 0.14);
        ctx.quadraticCurveTo(cx, cy + radius * 0.08, cx + 5, cy + radius * 0.14);
      } else {
        ctx.moveTo(cx - 6, cy + radius * 0.10);
        ctx.quadraticCurveTo(cx, cy + radius * 0.22, cx + 6, cy + radius * 0.10);
      }
      ctx.stroke();

      // 角色专属道具
      if (ch.prop === 'glasses') {
        ctx.strokeStyle = PAL.goldBright;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx - radius * 0.26, cy - radius * 0.13, radius * 0.22, radius * 0.14);
        ctx.strokeRect(cx + radius * 0.04, cy - radius * 0.13, radius * 0.22, radius * 0.14);
      } else if (ch.prop === 'flower') {
        ctx.fillStyle = '#FFE38E';
        ctx.beginPath();
        ctx.arc(cx + radius * 0.26, cy - radius * 0.3, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (ch.prop === 'chefhat') {
        ctx.fillStyle = '#FFF9F0';
        ctx.beginPath();
        ctx.ellipse(cx, cy - radius * 0.45, radius * 0.34, radius * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (ch.prop === 'mic') {
        ctx.fillStyle = '#F4C65D';
        ctx.beginPath();
        ctx.arc(cx + radius * 0.32, cy + radius * 0.22, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 金色圆框
    ctx.strokeStyle = PAL.goldBright;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // ======================== 5阶店铺建筑肉眼跃升场景 ========================
  function drawBackgroundAndStage(ctx, w, h, st, topY, stageY, stageH, nowSec) {
    // 1. 全画布国潮喜宴朱红鎏金背景（延展至四边，无黑边）
    var bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#3D0912');
    bgGrad.addColorStop(0.28, '#5C0E1A');
    bgGrad.addColorStop(0.65, '#2A090F');
    bgGrad.addColorStop(1, '#1C060A');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 顶部祥云暗纹与暖光晕
    var glow = ctx.createRadialGradient(w * 0.5, stageY + stageH * 0.45, 16, w * 0.5, stageY + stageH * 0.45, w * 0.72);
    glow.addColorStop(0, 'rgba(244, 198, 93, 0.22)');
    glow.addColorStop(0.55, 'rgba(217, 43, 56, 0.14)');
    glow.addColorStop(1, 'rgba(33, 9, 13, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // 顶部屋檐红绸挂灯笼（纯视觉氛围，位于 safeTop 区域无交互）
    ctx.strokeStyle = 'rgba(244, 198, 93, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.quadraticCurveTo(w * 0.5, 42, w, 22);
    ctx.stroke();

    var lanternXs = [w * 0.12, w * 0.34, w * 0.66, w * 0.88];
    for (var l = 0; l < lanternXs.length; l += 1) {
      drawLantern(ctx, lanternXs[l], 28 + (l === 1 || l === 2 ? 6 : 0), 0.78, Math.sin(nowSec * 1.9 + l) * 0.08);
    }

    // 2. 店铺实景舞台画框
    var padX = 14;
    var sx = padX;
    var sw = w - padX * 2;
    ctx.save();
    roundRect(ctx, sx, stageY, sw, stageH, 16);
    ctx.clip();

    // 舞台内部夜色/夕阳喜庆县城街景
    var cal = AIGCUtils.Game.getTodayCal();
    var skyGrad = ctx.createLinearGradient(0, stageY, 0, stageY + stageH);
    if (cal.auspicious === 'peak') {
      skyGrad.addColorStop(0, '#6B1320');
      skyGrad.addColorStop(0.6, '#A32028');
      skyGrad.addColorStop(1, '#4C1018');
    } else if (cal.day === 10) {
      skyGrad.addColorStop(0, '#273046');
      skyGrad.addColorStop(0.6, '#48344B');
      skyGrad.addColorStop(1, '#32161E');
    } else {
      skyGrad.addColorStop(0, '#4E111B');
      skyGrad.addColorStop(0.6, '#7C1A24');
      skyGrad.addColorStop(1, '#360D13');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(sx, stageY, sw, stageH);

    // 远山与县城飞檐剪影
    ctx.fillStyle = 'rgba(34, 8, 12, 0.45)';
    ctx.beginPath();
    ctx.moveTo(sx, stageY + stageH * 0.72);
    ctx.lineTo(sx + sw * 0.16, stageY + stageH * 0.56);
    ctx.lineTo(sx + sw * 0.34, stageY + stageH * 0.64);
    ctx.lineTo(sx + sw * 0.68, stageY + stageH * 0.54);
    ctx.lineTo(sx + sw * 0.86, stageY + stageH * 0.62);
    ctx.lineTo(sx + sw, stageY + stageH * 0.58);
    ctx.lineTo(sx + sw, stageY + stageH);
    ctx.lineTo(sx, stageY + stageH);
    ctx.closePath();
    ctx.fill();

    // 青石板喜庆街面 + 红地毯
    var groundY = stageY + stageH * 0.74;
    ctx.fillStyle = '#3B181B';
    ctx.fillRect(sx, groundY, sw, stageH - (groundY - stageY));
    ctx.fillStyle = '#9C1723';
    ctx.beginPath();
    ctx.moveTo(sx + sw * 0.32, groundY);
    ctx.lineTo(sx + sw * 0.68, groundY);
    ctx.lineTo(sx + sw * 0.82, stageY + stageH);
    ctx.lineTo(sx + sw * 0.18, stageY + stageH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 检查是否有外部热替换图
    var tierObj = AIGCUtils.Game.getShopTierObj(st.shopTier);
    var extShop = AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.getImage(tierObj.key);
    if (extShop) {
      var ar = extShop.width / Math.max(1, extShop.height);
      var drawH = stageH * 0.82;
      var drawW = drawH * ar;
      ctx.drawImage(extShop, sx + (sw - drawW) * 0.5, groundY - drawH * 0.84, drawW, drawH);
    } else {
      drawShopArchitecture(ctx, sx + sw * 0.5, groundY, sw, stageH, st.shopTier, nowSec, st.phase === 'banquet');
    }

    // 热气烟雾（流水席八大碗蒸汽）
    for (var sm = 0; sm < 5; sm += 1) {
      var phase = (nowSec * 0.65 + sm * 0.21) % 1;
      var smx = sx + sw * 0.22 + sm * 11 + Math.sin(nowSec * 2 + sm) * 5;
      var smy = groundY - 12 - phase * 44;
      ctx.fillStyle = 'rgba(255, 246, 232, ' + ((1 - phase) * 0.26).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(smx, smy, 5 + phase * 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 排队喜气宾客剪影动态（随口碑增加人数）
    var guestCount = Math.min(7, 2 + Math.floor(st.reputation / 16));
    for (var gi = 0; gi < guestCount; gi += 1) {
      var bob = Math.abs(Math.sin(nowSec * 3.5 + gi * 1.1)) * 3;
      var gx = sx + 26 + gi * ((sw - 52) / Math.max(1, guestCount - 1));
      var gy = groundY + 14 - bob;
      ctx.fillStyle = gi % 2 === 0 ? '#E85C7A' : '#F4C65D';
      ctx.beginPath();
      ctx.arc(gx, gy - 11, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = gi % 2 === 0 ? '#C92A38' : '#7A1A26';
      roundRect(ctx, gx - 5, gy - 6, 10, 11, 3);
      ctx.fill();
    }

    // 暴雪日雪花 / 特吉日金粉飘落
    if (cal.day === 10 || cal.auspicious === 'peak' || st.phase === 'banquet') {
      var isSnow = cal.day === 10;
      for (var fl = 0; fl < 18; fl += 1) {
        var fx = sx + ((fl * 47 + nowSec * (isSnow ? 24 : 18)) % sw);
        var fy = stageY + ((fl * 31 + nowSec * (isSnow ? 42 : 28)) % stageH);
        ctx.fillStyle = isSnow ? 'rgba(240,248,255,0.72)' : 'rgba(255,227,142,0.68)';
        ctx.beginPath();
        ctx.arc(fx, fy, isSnow ? 2.2 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 舞台左上角：当前店铺阶位 + 升级进度条
    var nextTier = AIGCUtils.IndustryData.SHOP_TIERS[Math.min(4, st.shopTier)];
    fillRound(ctx, sx + 10, stageY + 8, 178, 26, 13, 'rgba(33,9,13,0.78)', 'rgba(244,198,93,0.7)', 1.2);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 11.5px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawClippedText(ctx, 'T' + st.shopTier + ' ' + tierObj.name, sx + 18, stageY + 21, 162, 'left');

    // 舞台右上角：累计营业额与下一阶目标
    var rightBadgeW = 148;
    fillRound(ctx, sx + sw - rightBadgeW - 10, stageY + 8, rightBadgeW, 26, 13, 'rgba(33,9,13,0.78)', 'rgba(244,198,93,0.55)', 1.2);
    ctx.fillStyle = PAL.parchment;
    ctx.font = '11px ' + FONT_FAMILY;
    ctx.textAlign = 'right';
    var goalTxt = st.shopTier < 5 ? ('距T' + (st.shopTier + 1) + ' ¥' + Math.max(0, nextTier.threshold - st.totalTurnover)) : '已登顶十里红妆!';
    drawClippedText(ctx, goalTxt, sx + sw - 18, stageY + 21, rightBadgeW - 14, 'right');

    // 舞台底部行情风声条
    var rumorH = 26;
    ctx.fillStyle = 'rgba(24, 6, 9, 0.82)';
    ctx.fillRect(sx, stageY + stageH - rumorH, sw, rumorH);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = '11px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var rumorText = AIGCUtils.IndustryData.RUMORS[st.rumorIndex % AIGCUtils.IndustryData.RUMORS.length];
    if (st.viralDays > 0) rumorText = '🔥 同城短视频爆火加成中！剩余 ' + st.viralDays + ' 天全席溢价 +28%！';
    else if (st.todayViralDouble) rumorText = '📸 网红跟拍已就位！今日喜宴订单收益 ×2 翻倍暴涨！';
    drawClippedText(ctx, '📣 ' + rumorText, sx + 10, stageY + stageH - rumorH * 0.5, sw - 20, 'left');

    ctx.restore();

    // 舞台外鎏金边框
    roundRect(ctx, sx, stageY, sw, stageH, 16);
    ctx.strokeStyle = 'rgba(244, 198, 93, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  function drawShopArchitecture(ctx, cx, groundY, sw, stageH, tier, nowSec, isLive) {
    var s = Math.min(1, stageH / 205);
    ctx.save();
    ctx.translate(cx, groundY);
    ctx.scale(s, s);

    if (tier === 1) {
      // T1: 红绸三轮礼单摊
      // 红布棚顶
      ctx.fillStyle = '#C81E2C';
      ctx.beginPath();
      ctx.moveTo(-88, -68);
      ctx.lineTo(88, -68);
      ctx.lineTo(74, -46);
      ctx.lineTo(-74, -46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // 支架
      ctx.strokeStyle = '#6A3828';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-66, -46); ctx.lineTo(-66, 0);
      ctx.moveTo(66, -46); ctx.lineTo(66, 0);
      ctx.stroke();
      // 电动扎花三轮车
      fillRound(ctx, -46, -34, 62, 24, 5, '#B21B26', PAL.gold, 1.5);
      fillRound(ctx, 16, -28, 22, 18, 4, '#2E2628', PAL.gold, 1.2);
      ctx.fillStyle = '#1E1A1C';
      ctx.beginPath();
      ctx.arc(-28, -5, 9, 0, Math.PI * 2);
      ctx.arc(24, -5, 9, 0, Math.PI * 2);
      ctx.fill();
      // 礼单木牌
      fillRound(ctx, -38, -64, 76, 17, 4, '#5A1018', PAL.goldBright, 1.3);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 10.5px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('百宴红娘礼单摊', 0, -55);
    } else if (tier === 2) {
      // T2: 金穗喜庆门市部
      fillRound(ctx, -96, -86, 192, 86, 6, '#7C1420', PAL.gold, 2);
      // 暖光橱窗
      fillRound(ctx, -82, -50, 52, 36, 4, '#FFE29C', '#D92B38', 1.4);
      fillRound(ctx, 30, -50, 52, 36, 4, '#FFE29C', '#D92B38', 1.4);
      // 双喜红漆木门
      fillRound(ctx, -20, -54, 40, 54, 4, '#B21B26', PAL.goldBright, 1.6);
      // 气球双喜拱门
      ctx.strokeStyle = '#E85C7A';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, -14, 34, Math.PI, Math.PI * 2);
      ctx.stroke();
      // 金字匾额
      fillRound(ctx, -64, -100, 128, 22, 5, '#4A0C14', PAL.goldBright, 1.8);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 12px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('金穗喜庆门市部', 0, -89);
    } else if (tier === 3) {
      // T3: 乡村美学流水席大棚 + 八大碗灶台 + 花车
      ctx.fillStyle = '#B21B26';
      ctx.beginPath();
      ctx.moveTo(-124, -84);
      ctx.lineTo(0, -116);
      ctx.lineTo(124, -84);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PAL.goldBright;
      ctx.lineWidth = 2;
      ctx.stroke();
      // 柱子与竹木国潮围栏
      fillRound(ctx, -110, -84, 220, 84, 4, 'rgba(92,16,26,0.9)', PAL.gold, 1.6);
      // 喜宴大圆桌 + 红桌布
      for (var t = -1; t <= 1; t += 1) {
        ctx.fillStyle = '#D92B38';
        ctx.beginPath();
        ctx.ellipse(t * 58, -16, 22, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFE38E';
        ctx.beginPath();
        ctx.arc(t * 58, -20, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // 金牌大匾
      fillRound(ctx, -74, -96, 148, 22, 5, '#4A0C14', PAL.goldBright, 1.8);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 12px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('乡村美学流水席大棚', 0, -85);
    } else if (tier === 4) {
      // T4: 凤凰于飞金匾大礼堂 + 婚车方阵
      fillRound(ctx, -124, -98, 248, 98, 6, '#6E111C', PAL.goldBright, 2);
      // 琉璃飞檐屋顶
      ctx.fillStyle = '#C81E2C';
      ctx.beginPath();
      ctx.moveTo(-140, -96);
      ctx.quadraticCurveTo(0, -134, 140, -96);
      ctx.lineTo(126, -86);
      ctx.lineTo(-126, -86);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PAL.goldBright;
      ctx.lineWidth = 2;
      ctx.stroke();
      // LED 大屏与红毯车队
      fillRound(ctx, -56, -74, 112, 42, 6, '#D92B38', PAL.goldBright, 1.6);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 20px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('囍', 0, -53);
      // 红绸头车剪影
      fillRound(ctx, -112, -22, 44, 16, 5, '#1D181C', PAL.gold, 1.3);
      fillRound(ctx, 68, -22, 44, 16, 5, '#1D181C', PAL.gold, 1.3);
      fillRound(ctx, -76, -114, 152, 22, 5, '#3E0A10', PAL.goldBright, 1.8);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 12px ' + FONT_FAMILY;
      ctx.fillText('凤凰于飞金匾大礼堂', 0, -103);
    } else {
      // T5: 十里红妆县城婚庆总殿
      fillRound(ctx, -134, -104, 268, 104, 8, '#5E0E18', PAL.goldBright, 2.2);
      // 重檐宫殿屋顶
      ctx.fillStyle = '#B81927';
      ctx.beginPath();
      ctx.moveTo(-150, -100);
      ctx.quadraticCurveTo(0, -146, 150, -100);
      ctx.lineTo(132, -88);
      ctx.lineTo(-132, -88);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PAL.goldBright;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // 金色大殿柱与发光双喜徽章
      for (var p = -2; p <= 2; p += 1) {
        ctx.fillStyle = '#9E1420';
        ctx.fillRect(p * 48 - 5, -88, 10, 88);
      }
      ctx.fillStyle = 'rgba(255, 227, 142, 0.28)';
      ctx.beginPath();
      ctx.arc(0, -48, 28 + Math.sin(nowSec * 3) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 28px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('囍', 0, -48);
      // 鎏金总殿匾额
      fillRound(ctx, -84, -124, 168, 24, 6, '#3B080F', PAL.goldBright, 2);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 12.5px ' + FONT_FAMILY;
      ctx.fillText('十里红妆县城婚庆总殿', 0, -112);
    }

    // 现场开席时左右挂喜字摇曳灯笼
    if (isLive) {
      drawLantern(ctx, -105, -72, 0.72, Math.sin(nowSec * 4) * 0.14);
      drawLantern(ctx, 105, -72, 0.72, -Math.sin(nowSec * 4) * 0.14);
    }

    ctx.restore();
  }

  // ======================== 顶部 HUD（严格避让安全区） ========================
  function drawTopHUD(ctx, w, topY, st) {
    var padX = 14;
    var cal = AIGCUtils.Game.getTodayCal();

    // Row A: 农历黄历胶囊 + 工坊/图鉴/暂停按钮（全部位于 topY >= 108 之下）
    var pillW = Math.min(206, w - 186);
    var ausColor = cal.auspicious === 'peak' ? '#D92B38' : (cal.auspicious === 'exam' ? '#E68A2E' : (cal.auspicious === 'good' ? '#9C2434' : '#3C4658'));
    fillRound(ctx, padX, topY, pillW, 36, 18, ausColor, PAL.goldBright, 1.5);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawClippedText(ctx, '第' + st.day + '/25天 ' + cal.lunar + ' · ' + cal.tag, padX + 10, topY + 18, pillW - 52, 'left');
    // 溢价倍率角标
    fillRound(ctx, padX + pillW - 44, topY + 6, 38, 24, 12, 'rgba(33,9,13,0.75)', PAL.gold, 1);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 11px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.fillText(cal.mult.toFixed(1) + 'x', padX + pillW - 25, topY + 18);

    registerButton('open_calendar', padX, topY, pillW, 36, function () {
      AIGCUtils.Game.openModal('calendar');
    });

    // 右侧三个 46×36 功能按钮（触控宽裕，远离右上胶囊）
    var btnW = 48;
    var btnH = 36;
    var gap = 6;
    var rx = w - padX - btnW;

    // 暂停（常驻清晰可辨）
    fillRound(ctx, rx, topY, btnW, btnH, 12, 'rgba(42,10,16,0.9)', PAL.gold, 1.4);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.fillText('暂停', rx + btnW * 0.5, topY + btnH * 0.5);
    registerButton('btn_pause', rx, topY, btnW, btnH, function () {
      AIGCUtils.Game.openModal('pause');
    });

    rx -= (btnW + gap);
    fillRound(ctx, rx, topY, btnW, btnH, 12, 'rgba(42,10,16,0.9)', PAL.gold, 1.4);
    ctx.fillStyle = PAL.goldBright;
    ctx.fillText('图鉴', rx + btnW * 0.5, topY + btnH * 0.5);
    registerButton('btn_codex', rx, topY, btnW, btnH, function () {
      AIGCUtils.Game.openModal('codex');
    });

    rx -= (btnW + gap);
    fillRound(ctx, rx, topY, btnW, btnH, 12, 'rgba(138,26,38,0.95)', PAL.goldBright, 1.5);
    ctx.fillStyle = PAL.goldBright;
    ctx.fillText('工坊', rx + btnW * 0.5, topY + btnH * 0.5);
    registerButton('btn_workshop', rx, topY, btnW, btnH, function () {
      AIGCUtils.Game.openModal('workshop');
    });

    // Row B: 四维核心状态条（资金 / 鲜货鲜度 / 口碑 / 精力）
    var rowY = topY + 42;
    var cardGap = 6;
    var cardW = (w - padX * 2 - cardGap * 3) / 4;
    var cardH = 46;
    var cap = AIGCUtils.Game.getStockCapacity();
    var stats = [
      { label: '流动资金', val: '¥' + Math.round(st.money), sub: '累¥' + Math.round(st.totalTurnover), color: PAL.goldBright, warn: st.money < 400 },
      { label: '鲜货·鲜度', val: Math.round(st.stock) + '/' + cap, sub: '鲜' + Math.round(st.freshness) + '%', color: st.freshness >= 65 ? '#7CF2B8' : '#FF9E8A', warn: st.stock < 12 || st.freshness < 55 },
      { label: '金字口碑', val: Math.round(st.reputation) + '/100', sub: '良心' + Math.round(st.conscience), color: '#FFB8C8', warn: st.reputation < 25 },
      { label: '老板精力', val: Math.round(st.energy) + '/100', sub: st.energy <= 22 ? '快喝鸡汤!' : '状态稳健', color: st.energy > 30 ? '#8BE0FF' : '#FF7B6B', warn: st.energy <= 22 }
    ];

    for (var i = 0; i < stats.length; i += 1) {
      var sx = padX + i * (cardW + cardGap);
      var item = stats[i];
      fillRound(ctx, sx, rowY, cardW, cardH, 10, item.warn ? 'rgba(128,20,30,0.92)' : 'rgba(38,10,15,0.88)', item.warn ? '#FF7B6B' : 'rgba(244,198,93,0.55)', 1.2);
      ctx.fillStyle = 'rgba(255,246,232,0.72)';
      ctx.font = '10px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(item.label, sx + cardW * 0.5, rowY + 4);
      ctx.fillStyle = item.color;
      ctx.font = 'bold 13px ' + FONT_FAMILY;
      drawClippedText(ctx, item.val, sx + cardW * 0.5, rowY + 17, cardW - 6, 'center');
      ctx.fillStyle = 'rgba(255,230,190,0.78)';
      ctx.font = '9.5px ' + FONT_FAMILY;
      drawClippedText(ctx, item.sub, sx + cardW * 0.5, rowY + 33, cardW - 6, 'center');
    }
  }

  // ======================== 备战操作面板 ========================
  function drawPrepDeck(ctx, w, deckY, deckH, st, nowSec) {
    var padX = 14;
    var innerW = w - padX * 2;
    var y = deckY;

    // 1. 排兵布阵：四大班底切换
    var crewLabelH = 18;
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('班底排兵布阵（日薪 ¥' + AIGCUtils.Game.getCrewDailyCost() + '）', padX, y + 9);
    ctx.fillStyle = 'rgba(255,235,200,0.72)';
    ctx.font = '10.5px ' + FONT_FAMILY;
    ctx.textAlign = 'right';
    ctx.fillText('点击切换上场', w - padX, y + 9);
    y += crewLabelH + 4;

    var roles = AIGCUtils.IndustryData.CREW_ROLES;
    var cGap = 6;
    var cW = (innerW - cGap * 3) / 4;
    var compact = deckH < 345;
    var cH = compact ? 42 : Math.max(44, Math.min(52, deckH * 0.14));
    var utilH = compact ? 34 : 38;
    var ctaHTarget = compact ? 44 : 54;
    var stepGap = compact ? 6 : 10;
    for (var i = 0; i < roles.length; i += 1) {
      var role = roles[i];
      var active = Boolean(st.crew[role.id]);
      var cx = padX + i * (cW + cGap);
      fillRound(ctx, cx, y, cW, cH, 10, active ? 'rgba(178,27,38,0.92)' : 'rgba(38,12,17,0.82)', active ? PAL.goldBright : 'rgba(244,198,93,0.3)', active ? 1.8 : 1);
      var shortRoleNames = { mc: '金牌司仪', suona: '唢呐乐队', chef: '乡厨大灶', fleet: '红绸车队' };
      ctx.fillStyle = active ? PAL.goldBright : 'rgba(255,246,232,0.68)';
      ctx.font = 'bold 11px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawClippedText(ctx, role.icon + (shortRoleNames[role.id] || role.name), cx + cW * 0.5, y + cH * 0.36, cW - 4, 'center');
      ctx.fillStyle = active ? '#FFF6E8' : 'rgba(255,220,180,0.52)';
      ctx.font = '10px ' + FONT_FAMILY;
      ctx.fillText(active ? ('+' + Math.round(role.incomeBonus * 100) + '% ¥' + role.dailyFee) : ('未派 ¥' + role.dailyFee), cx + cW * 0.5, y + cH * 0.72);
      (function (rid) {
        registerButton('crew_' + rid, cx, y, cW, cH, function () {
          AIGCUtils.Game.toggleCrew(rid);
        });
      })(role.id);
    }
    y += cH + stepGap;

    // 2. 喜宴档期选择（2×2 网格）
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('选择今日喜宴档期', padX, y + 8);
    y += 18;

    var wTiers = AIGCUtils.IndustryData.WEDDING_TIERS;
    var wGap = compact ? 6 : 8;
    var wCardW = (innerW - wGap) / 2;
    var availForCards = (deckY + deckH) - y - utilH - ctaHTarget - stepGap * 2 - wGap;
    var wCardH = Math.max(48, Math.min(72, availForCards / 2));
    for (var j = 0; j < wTiers.length; j += 1) {
      var wt = wTiers[j];
      var col = j % 2;
      var row = Math.floor(j / 2);
      var wx = padX + col * (wCardW + wGap);
      var wy = y + row * (wCardH + wGap);
      var unlocked = AIGCUtils.Game.canSelectWedding(wt);
      var selected = st.selectedWeddingId === wt.id;
      var est = AIGCUtils.Game.calcEstimatedRevenue(wt);

      var bg = !unlocked ? 'rgba(32,12,16,0.72)' : (selected ? 'rgba(165,24,36,0.96)' : 'rgba(54,14,22,0.88)');
      var bd = !unlocked ? 'rgba(180,140,140,0.28)' : (selected ? PAL.goldBright : 'rgba(244,198,93,0.42)');
      fillRound(ctx, wx, wy, wCardW, wCardH, 12, bg, bd, selected ? 2.2 : 1.2);

      // 标题 + 标签
      ctx.fillStyle = unlocked ? PAL.parchment : 'rgba(220,195,195,0.5)';
      ctx.font = 'bold 12px ' + FONT_FAMILY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawClippedText(ctx, wt.name, wx + 10, wy + 8, wCardW - 64, 'left');

      fillRound(ctx, wx + wCardW - 54, wy + 7, 46, 17, 8, selected ? PAL.goldBright : 'rgba(33,9,13,0.65)', null);
      ctx.fillStyle = selected ? PAL.ink : PAL.goldBright;
      ctx.font = 'bold 9.5px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(wt.tag, wx + wCardW - 31, wy + 15.5);

      if (unlocked) {
        ctx.fillStyle = PAL.goldBright;
        ctx.font = 'bold 14px ' + FONT_FAMILY;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('预估 +¥' + est, wx + 10, wy + wCardH * 0.56);

        ctx.fillStyle = 'rgba(255,235,210,0.78)';
        ctx.font = '10px ' + FONT_FAMILY;
        ctx.fillText('鲜货-' + wt.stockNeed + '  精力-' + wt.energyCost + '  口碑+' + wt.repGain, wx + 10, wy + wCardH - 11);
      } else {
        ctx.fillStyle = '#FF9E8A';
        ctx.font = '11px ' + FONT_FAMILY;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔒 需口碑≥' + wt.minRep + ' 且T' + wt.minTier, wx + 10, wy + wCardH * 0.62);
      }

      (function (wid) {
        registerButton('wedding_' + wid, wx, wy, wCardW, wCardH, function () {
          AIGCUtils.Game.selectWeddingTier(wid);
        });
      })(wt.id);
    }
    y += wCardH * 2 + wGap + stepGap;

    // 3. 快捷采鲜 + 激励助力双点位（点位1：偷看吉日 / 点位3：网红跟拍x2）
    var uGap = 6;
    var u1W = innerW * 0.28;
    var u2W = innerW * 0.36;
    var u3W = innerW - u1W - u2W - uGap * 2;

    fillRound(ctx, padX, y, u1W, utilH, 10, 'rgba(34,116,86,0.9)', '#7CF2B8', 1.3);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11.5px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('早市采鲜 ¥360', padX + u1W * 0.5, y + utilH * 0.5);
    registerButton('btn_restock', padX, y, u1W, utilH, function () {
      AIGCUtils.Game.restockFresh();
    });

    var u2X = padX + u1W + uGap;
    fillRound(ctx, u2X, y, u2W, utilH, 10, 'rgba(116,46,24,0.92)', PAL.gold, 1.3);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 11px ' + FONT_FAMILY;
    drawClippedText(ctx, '▶ 偷看下周豪门吉日', u2X + u2W * 0.5, y + utilH * 0.5, u2W - 8, 'center');
    registerButton('btn_peek_calendar', u2X, y, u2W, utilH, function () {
      AIGCUtils.Game.triggerPeekCalendar();
    });

    var u3X = u2X + u2W + uGap;
    var viralOn = Boolean(st.todayViralDouble);
    fillRound(ctx, u3X, y, u3W, utilH, 10, viralOn ? 'rgba(40,154,114,0.92)' : 'rgba(156,34,62,0.95)', PAL.goldBright, 1.3);
    ctx.fillStyle = viralOn ? '#FFF6E8' : PAL.goldBright;
    ctx.font = 'bold 11px ' + FONT_FAMILY;
    drawClippedText(ctx, viralOn ? '✓ 网红跟拍×2生效' : '▶ 网红跟拍·收益×2', u3X + u3W * 0.5, y + utilH * 0.5, u3W - 8, 'center');
    registerButton('btn_viral_double', u3X, y, u3W, utilH, function () {
      AIGCUtils.Game.triggerViralPhotoDouble();
    });

    y += utilH + stepGap;

    // 4. 底部主 CTA 按钮（严格在 botLimit 之上，绝不越界）
    var ctaH = Math.max(38, Math.min(ctaHTarget, (deckY + deckH) - y));
    var mainW = innerW * 0.72;
    var restW = innerW - mainW - 8;
    var selTier = AIGCUtils.Game.getWeddingTierObj(st.selectedWeddingId);
    var estPay = AIGCUtils.Game.calcEstimatedRevenue(selTier);
    var pulse = st.day === 1 && st.banquetsCompleted === 0 ? (1 + Math.sin(nowSec * 5) * 0.025) : 1;

    ctx.save();
    ctx.translate(padX + mainW * 0.5, y + ctaH * 0.5);
    ctx.scale(pulse, pulse);
    var btnGrad = ctx.createLinearGradient(0, -ctaH * 0.5, 0, ctaH * 0.5);
    btnGrad.addColorStop(0, '#F8D46B');
    btnGrad.addColorStop(0.5, '#E49F2F');
    btnGrad.addColorStop(1, '#B86914');
    fillRound(ctx, -mainW * 0.5, -ctaH * 0.5, mainW, ctaH, 14, btnGrad, '#FFF5C4', 2);
    ctx.fillStyle = '#330A0E';
    ctx.font = 'bold 15px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var ctaLabel = (st.day === 1 && st.banquetsCompleted === 0)
      ? ('村东头急单！敲锣开席 +¥' + estPay)
      : ('敲锣开席 · 预估 +¥' + estPay);
    drawClippedText(ctx, ctaLabel, 0, 0, mainW - 18, 'center');
    ctx.restore();

    registerButton('btn_start_banquet', padX, y, mainW, ctaH, function () {
      AIGCUtils.Game.startBanquet();
    });

    var restX = padX + mainW + 8;
    fillRound(ctx, restX, y, restW, ctaH, 14, 'rgba(56,22,28,0.92)', 'rgba(244,198,93,0.55)', 1.4);
    ctx.fillStyle = PAL.parchment;
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('淡日养精', restX + restW * 0.5, y + ctaH * 0.36);
    ctx.fillStyle = '#7CF2B8';
    ctx.font = '10px ' + FONT_FAMILY;
    ctx.fillText('精力+22', restX + restW * 0.5, y + ctaH * 0.68);
    registerButton('btn_rest_day', restX, y, restW, ctaH, function () {
      AIGCUtils.Game.restAndAdvanceDay();
    });
  }

  // ======================== 实时喜宴救场微操面板 ========================
  function drawBanquetLiveDeck(ctx, w, stageY, stageH, deckY, deckH, st, nowSec) {
    var b = st.banquet;
    if (!b) return;
    var padX = 14;
    var innerW = w - padX * 2;

    // 1. 实时倒计时与进度条
    var prog = Math.min(1, b.elapsed / Math.max(0.1, b.duration));
    var rem = Math.max(0, b.duration - b.elapsed);
    fillRound(ctx, padX, deckY, innerW, 44, 12, 'rgba(42,10,16,0.92)', PAL.gold, 1.4);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 13px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('喜宴进行中 · ' + b.wedding.name, padX + 12, deckY + 15);
    ctx.fillStyle = '#7CF2B8';
    ctx.textAlign = 'right';
    ctx.fillText('剩余 ' + rem.toFixed(1) + 's | 打赏 +¥' + b.tips + (b.combo > 0 ? ' · 连击x' + b.combo : ''), w - padX - 12, deckY + 15);

    // 进度条
    fillRound(ctx, padX + 12, deckY + 29, innerW - 24, 8, 4, 'rgba(255,255,255,0.16)', null);
    fillRound(ctx, padX + 12, deckY + 29, Math.max(8, (innerW - 24) * prog), 8, 4, PAL.goldBright, null);

    // 2. 突发危机救场互动区（大号高亮卡片，点击瞬间化解）
    var crAreaY = deckY + 54;
    var crAreaH = Math.max(150, deckH - 178);
    if (b.activeCrises.length === 0) {
      fillRound(ctx, padX, crAreaY, innerW, crAreaH, 14, 'rgba(48,14,20,0.68)', 'rgba(244,198,93,0.35)', 1.2);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 14px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🎉 宾客满堂欢声笑语 · 盯紧突发状况随时救场！', w * 0.5, crAreaY + crAreaH * 0.42);
      ctx.fillStyle = 'rgba(255,240,210,0.75)';
      ctx.font = '12px ' + FONT_FAMILY;
      ctx.fillText('狂点下方喜锣催菜也可持续收割打赏礼金', w * 0.5, crAreaY + crAreaH * 0.64);
    } else {
      for (var i = 0; i < b.activeCrises.length && i < 2; i += 1) {
        var c = b.activeCrises[i];
        var cy = crAreaY + i * 82;
        var ch = 74;
        c.anchorX = w * 0.5;
        c.anchorY = cy + ch * 0.5;
        var ratio = Math.max(0, c.ttl / Math.max(0.1, c.maxTtl));
        var flash = 0.86 + Math.sin(nowSec * 14) * 0.14;
        fillRound(ctx, padX, cy, innerW, ch, 14, 'rgba(130,22,32,' + flash.toFixed(2) + ')', PAL.goldBright, 2.2);

        ctx.fillStyle = '#FFE38E';
        ctx.font = 'bold 14px ' + FONT_FAMILY;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawClippedText(ctx, '⚡ 突发危机：' + c.title, padX + 12, cy + 10, innerW - 148, 'left');

        ctx.fillStyle = '#FFF6E8';
        ctx.font = '11.5px ' + FONT_FAMILY;
        ctx.fillText('点击化解：+¥' + c.tipBonus + '  口碑+' + c.repBonus, padX + 12, cy + 32);

        // 危机倒计时条
        fillRound(ctx, padX + 12, cy + 54, innerW - 152, 8, 4, 'rgba(0,0,0,0.35)', null);
        fillRound(ctx, padX + 12, cy + 54, Math.max(4, (innerW - 152) * ratio), 8, 4, ratio > 0.35 ? '#7CF2B8' : '#FF7B6B', null);

        // 右侧醒目一键救场按钮
        var abW = 124;
        var abH = 52;
        var abX = w - padX - abW - 8;
        var abY = cy + 11;
        fillRound(ctx, abX, abY, abW, abH, 12, '#FFE38E', '#FFF9E0', 1.6);
        ctx.fillStyle = '#3B080F';
        ctx.font = 'bold 13px ' + FONT_FAMILY;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawClippedText(ctx, c.action, abX + abW * 0.5, abY + abH * 0.5, abW - 10, 'center');

        (function (uid) {
          registerButton('crisis_' + uid, padX, cy, innerW, ch, function () {
            AIGCUtils.Game.resolveCrisis(uid);
          });
        })(c.uid);
      }
    }

    // 3. 敲喜锣催菜按钮（带 Squash & Stretch 弹性形变）
    var gongY = crAreaY + crAreaH + 10;
    var gongH = 56;
    var sq = st.gongSquash || 0;
    var sxScale = 1 + sq * 0.08;
    var syScale = 1 - sq * 0.09;
    ctx.save();
    ctx.translate(w * 0.5, gongY + gongH * 0.5);
    ctx.scale(sxScale, syScale);
    var gGrad = ctx.createLinearGradient(0, -gongH * 0.5, 0, gongH * 0.5);
    gGrad.addColorStop(0, '#FFE38E');
    gGrad.addColorStop(0.55, '#E8A433');
    gGrad.addColorStop(1, '#B86914');
    fillRound(ctx, -innerW * 0.5, -gongH * 0.5, innerW, gongH, 16, gGrad, '#FFF9D6', 2);
    ctx.fillStyle = '#330A0E';
    ctx.font = 'bold 16px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🥁 敲喜锣催硬菜！连点收喜钱（已敲 ' + b.gongTaps + ' 下）', 0, 0);
    ctx.restore();
    registerButton('btn_gong_tap', padX, gongY, innerW, gongH, function () {
      AIGCUtils.Game.tapGongBoost();
    });

    // 4. 激励点位 2：特级司仪+头车免费助阵（不阻断，玩家按需点按）
    var vipY = gongY + gongH + 8;
    var vipH = 42;
    fillRound(ctx, padX, vipY, innerW, vipH, 12, b.vipAssisted ? 'rgba(40,154,114,0.88)' : 'rgba(138,24,48,0.94)', PAL.goldBright, 1.5);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.vipAssisted ? '✓ 特级司仪+红绸头车已全场护航！' : '▶ 危急救场：特级司仪+头车免费助阵（解全危机+回精25）', w * 0.5, vipY + vipH * 0.5);
    if (!b.vipAssisted) {
      registerButton('btn_vip_crew', padX, vipY, innerW, vipH, function () {
        AIGCUtils.Game.triggerCrisisVipCrew();
      });
    }
  }

  // ======================== 统一弹窗面板绘制 ========================
  function drawModalBackdrop(ctx, w, h) {
    ctx.fillStyle = 'rgba(14, 3, 6, 0.78)';
    ctx.fillRect(0, 0, w, h);
  }

  function drawSettlementModal(ctx, w, h, topY, botLimit, st) {
    var s = st.settlement;
    if (!s) return;
    drawModalBackdrop(ctx, w, h);

    var mw = Math.min(372, w - 28);
    var mh = s.allowDoubleOffer && !s.doubled ? 396 : 334;
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 12, Math.min(botLimit - mh - 8, (h - mh) * 0.5));

    fillRound(ctx, mx, my, mw, mh, 18, PAL.parchment, PAL.gold, 2.5);
    // 顶部喜庆红横幅
    fillRound(ctx, mx + 10, my + 10, mw - 20, 44, 12, PAL.crimson, PAL.goldBright, 1.5);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 16px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎊 喜宴圆满收官 · 礼金入账', mx + mw * 0.5, my + 32);

    var y = my + 70;
    var rows = [
      ['承接档期', s.weddingName + '（' + s.calTag + ' ' + s.calMult.toFixed(1) + 'x）'],
      ['基础喜宴礼金', '+¥' + s.baseRevenue],
      ['救场与催菜打赏', '+¥' + s.tips + '（化解' + s.resolvedCount + '场危机）'],
      ['班底当日支出', s.crewCost > 0 ? ('-¥' + s.crewCost) : '¥0（特级助阵免单）'],
      ['口碑与良心变化', '口碑 ' + (s.repDelta >= 0 ? '+' : '') + s.repDelta + ' / 良心 +' + s.conscienceDelta]
    ];
    for (var i = 0; i < rows.length; i += 1) {
      ctx.fillStyle = PAL.inkSoft;
      ctx.font = '12.5px ' + FONT_FAMILY;
      ctx.textAlign = 'left';
      ctx.fillText(rows[i][0], mx + 20, y);
      ctx.fillStyle = PAL.ink;
      ctx.font = 'bold 12.5px ' + FONT_FAMILY;
      ctx.textAlign = 'right';
      drawClippedText(ctx, rows[i][1], mx + mw - 20, y, mw * 0.58, 'right');
      y += 28;
    }

    // 净收总额金框
    fillRound(ctx, mx + 18, y + 2, mw - 36, 48, 12, '#3D0B12', PAL.goldBright, 1.8);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 20px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((s.doubled ? '双倍实收：' : '本场实收：') + '+¥' + s.netProfit, mx + mw * 0.5, y + 26);
    y += 64;

    if (s.allowDoubleOffer && !s.doubled) {
      // 激励点位 4：营业额双倍
      var b1H = 48;
      fillRound(ctx, mx + 18, y, mw - 36, b1H, 12, PAL.crimsonBright, PAL.goldBright, 2);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 14.5px ' + FONT_FAMILY;
      ctx.fillText('▶ 圆满收官 · 营业额双倍（再领 +¥' + s.grossRevenue + '）', mx + mw * 0.5, y + b1H * 0.5);
      registerButton('btn_settle_double', mx + 18, y, mw - 36, b1H, function () {
        AIGCUtils.Game.triggerSettlementDouble();
      });
      y += b1H + 10;

      // 非激励放弃按钮（0.8s 延迟激活，符合合规规范）
      var ready = AIGCUtils.Game.isSettlementSkipReady();
      var b2H = 40;
      fillRound(ctx, mx + 36, y, mw - 72, b2H, 10, ready ? '#E5CCA6' : '#EFE3D0', ready ? '#9E6E3B' : '#CDBAA0', 1.2);
      ctx.fillStyle = ready ? PAL.ink : '#9E8A75';
      ctx.font = 'bold 13px ' + FONT_FAMILY;
      ctx.fillText(ready ? '直接收下原额礼金' : '核对礼单中…', mx + mw * 0.5, y + b2H * 0.5);
      if (ready) {
        registerButton('btn_settle_collect', mx + 36, y, mw - 72, b2H, function () {
          AIGCUtils.Game.collectSettlement();
        });
      }
    } else {
      var cH = 48;
      fillRound(ctx, mx + 24, y, mw - 48, cH, 12, PAL.crimson, PAL.goldBright, 1.8);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 15px ' + FONT_FAMILY;
      ctx.fillText(s.doubled ? '双倍礼金入库 · 推进今日行情' : '喜迎开门红 · 收下礼金', mx + mw * 0.5, y + cH * 0.5);
      registerButton('btn_settle_collect', mx + 24, y, mw - 48, cH, function () {
        AIGCUtils.Game.collectSettlement();
      });
    }
  }

  function drawEventModal(ctx, w, h, topY, botLimit, st) {
    var ev = st.activeEvent;
    if (!ev) return;
    drawModalBackdrop(ctx, w, h);

    var mw = Math.min(380, w - 24);
    var mx = (w - mw) * 0.5;
    var availH = botLimit - topY - 12;

    // 预测量正文行数以动态决定面板高度，绝不溢出截断
    ctx.font = '13px ' + FONT_FAMILY;
    var descLines = wrapLines(ctx, ev.desc, mw - 36, 6);
    var optHeights = [];
    var totalOptH = 0;
    for (var i = 0; i < ev.options.length; i += 1) {
      ctx.font = 'bold 13px ' + FONT_FAMILY;
      var lLines = wrapLines(ctx, ev.options[i].label, mw - 56, 2);
      var oh = 44 + lLines.length * 18;
      optHeights.push(oh);
      totalOptH += oh + 10;
    }

    var mh = Math.min(availH, 118 + descLines.length * 20 + totalOptH + 18);
    var my = Math.max(topY + 6, Math.min(botLimit - mh - 6, (h - mh) * 0.5));

    fillRound(ctx, mx, my, mw, mh, 18, PAL.parchment, PAL.gold, 2.5);

    // 头部：人物情绪头像 + 暗线/大考身份栏
    var headerColor = ev.kind === 'boss' ? '#9C1420' : (ev.kind === 'story' ? '#7A1830' : '#4C1A22');
    fillRound(ctx, mx + 10, my + 10, mw - 20, 74, 14, headerColor, PAL.goldBright, 1.5);
    drawCharacterPortrait(ctx, ev.speaker, mx + 46, my + 47, 27);

    var chars = AIGCUtils.StoryData.CHARACTERS;
    var sp = chars[ev.speaker] || chars.boss_self;
    fillRound(ctx, mx + 82, my + 18, Math.min(186, mw - 102), 20, 10, 'rgba(244,198,93,0.22)', PAL.gold, 1);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 10.5px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawClippedText(ctx, ev.arcName + ' · ' + sp.name, mx + 90, my + 28, mw - 118, 'left');

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px ' + FONT_FAMILY;
    drawClippedText(ctx, ev.title, mx + 82, my + 56, mw - 100, 'left');

    // 正文区
    var y = my + 98;
    ctx.fillStyle = PAL.ink;
    ctx.font = '13px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (var dl = 0; dl < descLines.length; dl += 1) {
      ctx.fillText(descLines[dl], mx + 18, y + dl * 20);
    }
    y += descLines.length * 20 + 14;

    // 选项按钮（含清晰因果预览标签）
    for (var k = 0; k < ev.options.length; k += 1) {
      var opt = ev.options[k];
      var oh = optHeights[k];
      var locked = Boolean(opt.requireFlag && !st.storyFlags[opt.requireFlag]);
      var unlockedSpecial = Boolean(opt.requireFlag && st.storyFlags[opt.requireFlag]);
      var bg = locked ? '#E8DDD0' : (k === 0 ? '#FFFDF8' : '#F7EBD8');
      var bd = locked ? '#B8A692' : (unlockedSpecial ? '#D92B38' : '#C8893A');

      fillRound(ctx, mx + 16, y, mw - 32, oh, 12, bg, bd, unlockedSpecial ? 2.2 : 1.5);
      ctx.fillStyle = locked ? '#8C7A68' : PAL.ink;
      ctx.font = 'bold 13px ' + FONT_FAMILY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      var prefix = unlockedSpecial ? '★ ' : (locked ? '🔒 ' : (k === 0 ? '① ' : '② '));
      drawWrapped(ctx, prefix + opt.label, mx + 26, y + 10, mw - 56, 18, 2);

      // 因果预览胶囊
      var prevTxt = locked ? '需第11天倾听两家心声埋下伏笔方可解锁' : opt.preview;
      fillRound(ctx, mx + 26, y + oh - 25, mw - 52, 18, 9, locked ? 'rgba(140,122,104,0.16)' : 'rgba(178,27,38,0.1)', null);
      ctx.fillStyle = locked ? '#8C7A68' : '#9C1B28';
      ctx.font = 'bold 10.5px ' + FONT_FAMILY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      drawClippedText(ctx, prevTxt, mx + 34, y + oh - 16, mw - 68, 'left');

      (function (idx) {
        registerButton('event_opt_' + idx, mx + 16, y, mw - 32, oh, function () {
          AIGCUtils.Game.chooseEventOption(idx);
        });
      })(k);
      y += oh + 10;
    }
  }

  function drawEventResultModal(ctx, w, h, topY, botLimit, st) {
    var er = st.eventResult;
    if (!er) return;
    drawModalBackdrop(ctx, w, h);

    var mw = Math.min(368, w - 28);
    ctx.font = '13.5px ' + FONT_FAMILY;
    var lines = wrapLines(ctx, er.resultText, mw - 40, 6);
    var mh = 230 + lines.length * 21;
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 12, Math.min(botLimit - mh - 8, (h - mh) * 0.5));

    fillRound(ctx, mx, my, mw, mh, 18, PAL.parchment, PAL.gold, 2.5);
    fillRound(ctx, mx + 10, my + 10, mw - 20, 64, 14, '#4C121B', PAL.goldBright, 1.5);
    drawCharacterPortrait(ctx, er.speaker, mx + 44, my + 42, 24);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 14px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawClippedText(ctx, '因果已定 · ' + er.title, mx + 76, my + 32, mw - 96, 'left');
    ctx.fillStyle = 'rgba(255,240,210,0.82)';
    ctx.font = '11px ' + FONT_FAMILY;
    drawClippedText(ctx, '你的抉择：' + er.chosenLabel, mx + 76, my + 54, mw - 96, 'left');

    var y = my + 88;
    ctx.fillStyle = PAL.ink;
    ctx.font = '13.5px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (var i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], mx + 20, y + i * 21);
    }
    y += lines.length * 21 + 14;

    // 数值变化标签
    var deltaStr = er.deltas.length ? er.deltas.join('  ·  ') : '人情世故已记入账本';
    fillRound(ctx, mx + 18, y, mw - 36, 36, 10, '#3D0B12', PAL.gold, 1.4);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawClippedText(ctx, deltaStr, mx + mw * 0.5, y + 18, mw - 52, 'center');

    var btnY = my + mh - 62;
    fillRound(ctx, mx + 24, btnY, mw - 48, 46, 12, PAL.crimson, PAL.goldBright, 1.8);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 15px ' + FONT_FAMILY;
    ctx.fillText(st.day >= st.maxDays ? '揭晓发家致富终局战报' : '收下因果 · 开启次日经营', mx + mw * 0.5, btnY + 23);
    registerButton('btn_event_next', mx + 24, btnY, mw - 48, 46, function () {
      AIGCUtils.Game.closeEventResultAndNextDay();
    });
  }

  function drawWorkshopModal(ctx, w, h, topY, botLimit, st) {
    drawModalBackdrop(ctx, w, h);
    var mw = Math.min(380, w - 24);
    var mh = Math.min(botLimit - topY - 12, 530);
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 6, (h - mh) * 0.5);

    fillRound(ctx, mx, my, mw, mh, 18, PAL.parchment, PAL.gold, 2.5);
    fillRound(ctx, mx + 10, my + 10, mw - 20, 44, 12, PAL.crimson, PAL.goldBright, 1.5);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 15.5px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏮 婚庆工坊升级 · 资金 ¥' + Math.round(st.money), mx + 24, my + 32);

    // 关闭按钮
    fillRound(ctx, mx + mw - 54, my + 17, 36, 30, 8, 'rgba(33,9,13,0.65)', PAL.goldBright, 1.2);
    ctx.fillStyle = PAL.goldBright;
    ctx.textAlign = 'center';
    ctx.fillText('关闭', mx + mw - 36, my + 32);
    registerButton('btn_close_modal', mx + mw - 54, my + 17, 36, 30, function () {
      AIGCUtils.Game.closeModal();
    });

    // 补给双按钮（采鲜 + 老母鸡汤补精）
    var y = my + 66;
    var halfW = (mw - 38) / 2;
    fillRound(ctx, mx + 14, y, halfW, 46, 10, '#289A72', '#7CF2B8', 1.4);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.fillText('早市采鲜 +22鲜货', mx + 14 + halfW * 0.5, y + 16);
    ctx.font = '10.5px ' + FONT_FAMILY;
    ctx.fillText('¥360 · 鲜度大幅回升', mx + 14 + halfW * 0.5, y + 33);
    registerButton('ws_restock', mx + 14, y, halfW, 46, function () {
      AIGCUtils.Game.restockFresh();
    });

    var rx = mx + 24 + halfW;
    fillRound(ctx, rx, y, halfW, 46, 10, '#C4681E', PAL.goldBright, 1.4);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.fillText('喝老母鸡汤 +35精力', rx + halfW * 0.5, y + 16);
    ctx.font = '10.5px ' + FONT_FAMILY;
    ctx.fillText('¥220 · 防止过劳进院', rx + halfW * 0.5, y + 33);
    registerButton('ws_soup', rx, y, halfW, 46, function () {
      AIGCUtils.Game.drinkChickenSoup();
    });

    y += 58;
    var upgs = AIGCUtils.IndustryData.UPGRADES;
    var rowH = Math.min(88, (mh - 140) / upgs.length - 8);
    for (var i = 0; i < upgs.length; i += 1) {
      var u = upgs[i];
      var lv = st.upgrades[u.id] || 0;
      var maxed = lv >= u.maxLevel;
      var cost = AIGCUtils.Game.getUpgradeCost(u.id);
      var canBuy = !maxed && st.money >= cost;

      fillRound(ctx, mx + 14, y, mw - 28, rowH, 12, '#FFFDF8', '#D8B37C', 1.4);
      ctx.fillStyle = PAL.ink;
      ctx.font = 'bold 13.5px ' + FONT_FAMILY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(u.icon + ' ' + u.name + '  Lv.' + lv + '/' + u.maxLevel, mx + 24, y + 10);

      ctx.fillStyle = PAL.inkSoft;
      ctx.font = '11px ' + FONT_FAMILY;
      drawWrapped(ctx, u.desc, mx + 24, y + 32, mw - 134, 16, 2);

      var bW = 86;
      var bH = 40;
      var bX = mx + mw - 22 - bW;
      var bY = y + (rowH - bH) * 0.5;
      fillRound(ctx, bX, bY, bW, bH, 10, maxed ? '#B8A89A' : (canBuy ? PAL.crimson : '#D6C4AE'), canBuy ? PAL.goldBright : null, 1.5);
      ctx.fillStyle = maxed ? '#FFF' : (canBuy ? PAL.goldBright : '#7E6A58');
      ctx.font = 'bold 12px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(maxed ? '已满级' : ('升级 ¥' + cost), bX + bW * 0.5, bY + bH * 0.5);

      if (!maxed) {
        (function (uid) {
          registerButton('upg_' + uid, bX, bY, bW, bH, function () {
            AIGCUtils.Game.buyUpgrade(uid);
          });
        })(u.id);
      }
      y += rowH + 8;
    }
  }

  function drawCalendarModal(ctx, w, h, topY, botLimit, st) {
    drawModalBackdrop(ctx, w, h);
    var mw = Math.min(378, w - 24);
    var mh = Math.min(botLimit - topY - 12, 488);
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 6, (h - mh) * 0.5);

    fillRound(ctx, mx, my, mw, mh, 18, PAL.parchment, PAL.gold, 2.5);
    fillRound(ctx, mx + 10, my + 10, mw - 20, 44, 12, PAL.crimson, PAL.goldBright, 1.5);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 15px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('📅 腊月黄道吉日档期表', mx + 22, my + 32);

    fillRound(ctx, mx + mw - 54, my + 17, 36, 30, 8, 'rgba(33,9,13,0.65)', PAL.goldBright, 1.2);
    ctx.fillStyle = PAL.goldBright;
    ctx.textAlign = 'center';
    ctx.fillText('关闭', mx + mw - 36, my + 32);
    registerButton('btn_close_modal', mx + mw - 54, my + 17, 36, 30, function () {
      AIGCUtils.Game.closeModal();
    });

    var y = my + 66;
    var calList = AIGCUtils.IndustryData.CALENDAR;
    var visibleLimit = Math.max(st.day + 1, st.calendarPeekUntilDay || 0);
    var startIdx = Math.max(0, st.day - 1);
    var count = Math.min(7, calList.length - startIdx);

    for (var i = 0; i < count; i += 1) {
      var item = calList[startIdx + i];
      var revealed = item.day <= visibleLimit;
      var rowH = 44;
      var bg = item.day === st.day ? '#FFE8B8' : (item.auspicious === 'peak' && revealed ? '#FDE4E4' : '#FFFDF8');
      fillRound(ctx, mx + 14, y, mw - 28, rowH, 10, bg, '#D8B37C', 1.2);

      ctx.fillStyle = PAL.ink;
      ctx.font = 'bold 12.5px ' + FONT_FAMILY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('第' + item.day + '天 ' + item.lunar, mx + 24, y + 15);

      if (revealed) {
        ctx.fillStyle = item.auspicious === 'peak' ? '#C81E2C' : (item.auspicious === 'exam' ? '#C4681E' : PAL.inkSoft);
        ctx.font = 'bold 11.5px ' + FONT_FAMILY;
        ctx.textAlign = 'right';
        ctx.fillText(item.tag + ' · 溢价 ' + item.mult.toFixed(1) + 'x', mx + mw - 24, y + 15);

        ctx.fillStyle = PAL.inkSoft;
        ctx.font = '10.5px ' + FONT_FAMILY;
        ctx.textAlign = 'left';
        drawClippedText(ctx, item.note, mx + 24, y + 33, mw - 48, 'left');
      } else {
        ctx.fillStyle = '#9C6B3B';
        ctx.font = '11px ' + FONT_FAMILY;
        ctx.textAlign = 'right';
        ctx.fillText('🔒 偷看下周黄道档期解锁', mx + mw - 24, y + 22);
      }
      y += rowH + 6;
    }

    // 底部激励点1触发按钮
    var bY = my + mh - 56;
    fillRound(ctx, mx + 18, bY, mw - 36, 44, 12, PAL.crimsonBright, PAL.goldBright, 1.8);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 13.5px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶ 偷看下周豪门黄道吉日（另赠鲜货 +8）', mx + mw * 0.5, bY + 22);
    registerButton('cal_peek_reward', mx + 18, bY, mw - 36, 44, function () {
      AIGCUtils.Game.triggerPeekCalendar();
    });
  }

  function drawCodexModal(ctx, w, h, topY, botLimit, st) {
    drawModalBackdrop(ctx, w, h);
    var meta = AIGCUtils.Game.getMeta();
    var mw = Math.min(382, w - 22);
    var mh = Math.min(botLimit - topY - 12, 548);
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 6, (h - mh) * 0.5);

    fillRound(ctx, mx, my, mw, mh, 18, PAL.parchment, PAL.gold, 2.5);
    fillRound(ctx, mx + 10, my + 10, mw - 20, 44, 12, PAL.crimson, PAL.goldBright, 1.5);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 15px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('📖 百宴图鉴与成就墙', mx + 22, my + 32);

    fillRound(ctx, mx + mw - 54, my + 17, 36, 30, 8, 'rgba(33,9,13,0.65)', PAL.goldBright, 1.2);
    ctx.fillStyle = PAL.goldBright;
    ctx.textAlign = 'center';
    ctx.fillText('关闭', mx + mw - 36, my + 32);
    registerButton('btn_close_modal', mx + mw - 54, my + 17, 36, 30, function () {
      AIGCUtils.Game.closeModal();
    });

    // 3 Tabs
    var tabY = my + 62;
    var tabs = [
      { id: 'scenes', label: '名场面 (' + meta.unlockedCodex.length + '/8)' },
      { id: 'achievements', label: '行当成就 (' + meta.unlockedAchievements.length + '/12)' },
      { id: 'endings', label: '多维结局 (' + meta.unlockedEndings.length + '/6)' }
    ];
    var tW = (mw - 36) / 3;
    for (var t = 0; t < tabs.length; t += 1) {
      var tx = mx + 14 + t * (tW + 4);
      var on = st.codexTab === tabs[t].id;
      fillRound(ctx, tx, tabY, tW, 32, 8, on ? PAL.crimson : '#EAD7B9', on ? PAL.goldBright : '#C6A67B', 1.2);
      ctx.fillStyle = on ? PAL.goldBright : PAL.ink;
      ctx.font = 'bold 11.5px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tabs[t].label, tx + tW * 0.5, tabY + 16);
      (function (tid) {
        registerButton('codex_tab_' + tid, tx, tabY, tW, 32, function () {
          AIGCUtils.Game.setCodexTab(tid);
        });
      })(tabs[t].id);
    }

    var y = tabY + 42;
    var availListH = my + mh - y - 14;
    if (st.codexTab === 'scenes') {
      var scenes = AIGCUtils.EndingsData.CODEX_SCENES;
      var cardW = (mw - 36) / 2;
      var cardH = Math.min(96, (availListH - 24) / 4);
      for (var i = 0; i < scenes.length; i += 1) {
        var sc = scenes[i];
        var got = meta.unlockedCodex.indexOf(sc.id) !== -1;
        var sx = mx + 14 + (i % 2) * (cardW + 8);
        var sy = y + Math.floor(i / 2) * (cardH + 8);
        fillRound(ctx, sx, sy, cardW, cardH, 10, got ? '#FFFDF8' : '#ECE0CE', got ? '#D92B38' : '#C8B59B', 1.3);
        ctx.fillStyle = got ? PAL.ink : '#8C7A68';
        ctx.font = 'bold 12px ' + FONT_FAMILY;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawClippedText(ctx, (got ? sc.icon : '🔒') + ' ' + sc.name, sx + 8, sy + 8, cardW - 16, 'left');
        ctx.fillStyle = got ? PAL.inkSoft : '#9B8976';
        ctx.font = '10px ' + FONT_FAMILY;
        drawWrapped(ctx, got ? sc.desc : ('解锁条件：' + sc.tag), sx + 8, sy + 28, cardW - 16, 14, 3);
      }
    } else if (st.codexTab === 'achievements') {
      var achs = AIGCUtils.EndingsData.ACHIEVEMENTS;
      var aW = (mw - 36) / 2;
      var aH = Math.min(62, (availListH - 30) / 6);
      for (var a = 0; a < achs.length; a += 1) {
        var ac = achs[a];
        var done = meta.unlockedAchievements.indexOf(ac.id) !== -1;
        var ax = mx + 14 + (a % 2) * (aW + 8);
        var ay = y + Math.floor(a / 2) * (aH + 6);
        fillRound(ctx, ax, ay, aW, aH, 9, done ? '#FFF9E8' : '#ECE0CE', done ? '#E68A2E' : '#C8B59B', 1.2);
        ctx.fillStyle = done ? '#B21B26' : '#8C7A68';
        ctx.font = 'bold 11.5px ' + FONT_FAMILY;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawClippedText(ctx, (done ? '★ ' : '○ ') + ac.name, ax + 8, ay + 7, aW - 16, 'left');
        ctx.fillStyle = PAL.inkSoft;
        ctx.font = '9.5px ' + FONT_FAMILY;
        drawWrapped(ctx, ac.desc, ax + 8, ay + 24, aW - 16, 13, 2);
      }
    } else {
      var ends = AIGCUtils.EndingsData.ENDINGS;
      var eH = Math.min(66, (availListH - 30) / 6);
      for (var e = 0; e < ends.length; e += 1) {
        var en = ends[e];
        var unl = meta.unlockedEndings.indexOf(en.id) !== -1;
        var ey = y + e * (eH + 6);
        fillRound(ctx, mx + 14, ey, mw - 28, eH, 10, unl ? '#FFFDF8' : '#ECE0CE', unl ? en.color : '#C8B59B', 1.5);
        ctx.fillStyle = unl ? PAL.ink : '#8C7A68';
        ctx.font = 'bold 12.5px ' + FONT_FAMILY;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawClippedText(ctx, '[' + en.rarity + '] ' + (unl ? en.title : (en.badge + ' · 待解锁')), mx + 24, ey + 9, mw - 48, 'left');
        ctx.fillStyle = PAL.inkSoft;
        ctx.font = '10.5px ' + FONT_FAMILY;
        drawWrapped(ctx, unl ? en.summary : '完成25天腊月经营并根据资产、口碑、良心与暗线解锁', mx + 24, ey + 28, mw - 48, 15, 2);
      }
    }
  }

  function drawPauseModal(ctx, w, h, topY, botLimit) {
    drawModalBackdrop(ctx, w, h);
    var mw = Math.min(324, w - 40);
    var mh = 356;
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 12, Math.min(botLimit - mh - 8, (h - mh) * 0.5));

    fillRound(ctx, mx, my, mw, mh, 18, PAL.parchment, PAL.gold, 2.5);
    fillRound(ctx, mx + 10, my + 10, mw - 20, 44, 12, PAL.crimson, PAL.goldBright, 1.5);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 16px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('暂停一下 · 掌柜歇口气', mx + mw * 0.5, my + 32);

    var muted = AIGCUtils.Audio.isMuted();
    var items = [
      { id: 'pause_resume', label: '继续经营百宴', primary: true, fn: function () { AIGCUtils.Game.closeModal(); } },
      { id: 'pause_restart', label: '重新开局（保留图鉴与成就）', fn: function () { AIGCUtils.Game.closeModal(); AIGCUtils.Game.restartGame(); } },
      { id: 'pause_mute', label: muted ? '音效：已静音（点击开启）' : '音效：已开启（点击静音）', fn: function () { AIGCUtils.Game.toggleMute(); } },
      { id: 'pause_shortcut', label: '添加到桌面 · 领次日回访礼', fn: function () {
        AIGCUtils.Platform.requestShortcut(function (ok, msg) { AIGCUtils.Game.pushToast(msg, ok ? '#7CF2B8' : '#FFE38E'); });
      }},
      { id: 'pause_share', label: '分享给好友一起来当大总管', fn: function () {
        AIGCUtils.Platform.shareReport('百宴红娘', function (ok, msg) { AIGCUtils.Game.pushToast(msg, '#FFE38E'); });
      }}
    ];

    var y = my + 68;
    for (var i = 0; i < items.length; i += 1) {
      var it = items[i];
      fillRound(ctx, mx + 20, y, mw - 40, 46, 12, it.primary ? PAL.crimsonBright : '#FFFDF8', it.primary ? PAL.goldBright : '#D4AF7A', 1.6);
      ctx.fillStyle = it.primary ? PAL.goldBright : PAL.ink;
      ctx.font = 'bold 13.5px ' + FONT_FAMILY;
      ctx.fillText(it.label, mx + mw * 0.5, y + 23);
      registerButton(it.id, mx + 20, y, mw - 40, 46, it.fn);
      y += 54;
    }
  }

  // H5 本地激励权益纯 Canvas 零等待体验卡（确认发奖 / 点×取消不发奖，0 违禁词）
  function drawRewardOverlay(ctx, w, h, topY, botLimit, st) {
    var ov = st.rewardOverlay;
    if (!ov) return;
    drawModalBackdrop(ctx, w, h);

    var mw = Math.min(346, w - 34);
    var mh = 248;
    var mx = (w - mw) * 0.5;
    var my = Math.max(topY + 20, Math.min(botLimit - mh - 12, (h - mh) * 0.5));

    fillRound(ctx, mx, my, mw, mh, 18, '#2E0A12', PAL.goldBright, 2.4);

    // 右上角取消 ×（测试中途取消严格不发奖）
    var cx = mx + mw - 38;
    var cy = my + 12;
    fillRound(ctx, cx, cy, 28, 28, 14, 'rgba(255,255,255,0.14)', 'rgba(255,227,142,0.55)', 1.2);
    ctx.fillStyle = '#FFF6E8';
    ctx.font = 'bold 16px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×', cx + 14, cy + 14);
    registerButton('reward_cancel_x', cx, cy, 28, 28, function () {
      AIGCUtils.Game.cancelRewardOverlay();
    });

    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 16px ' + FONT_FAMILY;
    ctx.fillText('▶ ' + ov.info.title, mx + mw * 0.5, my + 56);

    ctx.fillStyle = '#FFF6E8';
    ctx.font = '13px ' + FONT_FAMILY;
    drawWrapped(ctx, '当前为本地权益演示卡，上线快手平台后将自动对接官方激励权益流程。', mx + 24, my + 84, mw - 48, 20, 2);

    fillRound(ctx, mx + 20, my + 132, mw - 40, 38, 10, 'rgba(244,198,93,0.16)', PAL.gold, 1.2);
    ctx.fillStyle = '#7CF2B8';
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    drawClippedText(ctx, '奖励：' + ov.info.rewardText, mx + mw * 0.5, my + 151, mw - 56, 'center');

    var btnY = my + mh - 62;
    fillRound(ctx, mx + 28, btnY, mw - 56, 46, 12, PAL.goldBright, '#FFF9E0', 1.8);
    ctx.fillStyle = '#3B080F';
    ctx.font = 'bold 15px ' + FONT_FAMILY;
    ctx.fillText('完成领取本次权益', mx + mw * 0.5, btnY + 23);
    registerButton('reward_confirm_btn', mx + 28, btnY, mw - 56, 46, function () {
      AIGCUtils.Game.confirmRewardOverlay();
    });
  }

  // ======================== 终局「发家致富人生战报卡」 ========================
  function drawEndingScreen(ctx, w, h, topY, botLimit, st) {
    var en = st.endingObj || AIGCUtils.EndingsData.ENDINGS[4];
    var bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#4C0A15');
    bgGrad.addColorStop(0.5, '#2A070D');
    bgGrad.addColorStop(1, '#190508');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    var padX = 14;
    var cw = w - padX * 2;
    var cardY = topY;
    var cardH = botLimit - topY;
    fillRound(ctx, padX, cardY, cw, cardH, 18, PAL.parchment, PAL.goldBright, 2.6);

    // 战报红金头
    fillRound(ctx, padX + 10, cardY + 10, cw - 20, 78, 14, PAL.crimson, PAL.goldBright, 1.8);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏆 发家致富人生战报卡 · ' + en.badge + ' [' + en.rarity + ']', padX + cw * 0.5, cardY + 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 17px ' + FONT_FAMILY;
    drawClippedText(ctx, en.title, padX + cw * 0.5, cardY + 56, cw - 36, 'center');

    var y = cardY + 100;
    // 核心四维战绩
    var stats = [
      ['总营业额', '¥' + Math.round(st.totalTurnover)],
      ['最终口碑', Math.round(st.reputation) + '分'],
      ['掌柜良心', Math.round(st.conscience) + '分'],
      ['店铺阶位', 'T' + st.shopTier]
    ];
    var sw = (cw - 38) / 4;
    for (var i = 0; i < stats.length; i += 1) {
      var sx = padX + 12 + i * (sw + 5);
      fillRound(ctx, sx, y, sw, 48, 10, '#3B0A12', PAL.gold, 1.2);
      ctx.fillStyle = 'rgba(255,235,205,0.75)';
      ctx.font = '10px ' + FONT_FAMILY;
      ctx.fillText(stats[i][0], sx + sw * 0.5, y + 14);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 13px ' + FONT_FAMILY;
      ctx.fillText(stats[i][1], sx + sw * 0.5, y + 34);
    }
    y += 58;

    // 击败全城百分比横条
    fillRound(ctx, padX + 12, y, cw - 24, 28, 14, '#F5DEC0', '#D9A75A', 1.2);
    ctx.fillStyle = '#9C1420';
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.fillText('🎉 击败全县 ' + en.beatPct.toFixed(1) + '% 婚庆同行！圆满承接 ' + st.banquetsCompleted + ' 场喜宴', padX + cw * 0.5, y + 14);
    y += 38;

    // 结局评语
    ctx.fillStyle = PAL.ink;
    ctx.font = '12.5px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    var sumLines = drawWrapped(ctx, en.summary, padX + 16, y, cw - 32, 18, 4);
    y += sumLines * 18 + 10;

    // 3 条回旋镖暗线因果回顾
    fillRound(ctx, padX + 12, y, cw - 24, 96, 12, '#FFFDF8', '#D8B37C', 1.2);
    ctx.fillStyle = '#9C1420';
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.fillText('📜 关键暗线因果回响', padX + 22, y + 8);
    var fl = st.storyFlags || {};
    var recaps = [
      '① 返乡小情侣：' + (fl.couple_viral ? '暖心村宴同城爆火，带来20对新人回旋镖!' : (fl.couple_helped ? '热心相助收获全村好评' : '平淡交错，错失同城爆单')),
      '② 皇冠垄断战：' + (fl.wang_defeated ? '乡村美学+网红花车反杀霸主，收编老礼堂!' : (fl.rural_aesthetics_built ? '自建流水席大棚稳住根基' : '暂避锋芒，艰难周旋')),
      '③ 彩礼悔婚劫：' + (fl.betrothal_healed ? '高情商斡旋化干戈，获赠媒婆金字锦旗!' : '礼数勉强走完，尚留遗憾')
    ];
    ctx.fillStyle = PAL.inkSoft;
    ctx.font = '11px ' + FONT_FAMILY;
    for (var r = 0; r < recaps.length; r += 1) {
      drawClippedText(ctx, recaps[r], padX + 22, y + 29 + r * 20, cw - 44, 'left');
    }

    // 底部操作按钮区（安全位于 cardY + cardH 内）
    var bAreaY = cardY + cardH - 110;
    var bW3 = (cw - 36) / 3;
    fillRound(ctx, padX + 12, bAreaY, bW3, 40, 10, '#3B0A12', PAL.gold, 1.3);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 11.5px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(AIGCUtils.Platform.isRecording() ? '停止高光录屏' : '录制喜宴高光', padX + 12 + bW3 * 0.5, bAreaY + 20);
    registerButton('end_record', padX + 12, bAreaY, bW3, 40, function () {
      AIGCUtils.Platform.toggleRecordHighlight(function (ok, msg) { AIGCUtils.Game.pushToast(msg, '#FFE38E'); });
    });

    fillRound(ctx, padX + 18 + bW3, bAreaY, bW3, 40, 10, '#289A72', '#7CF2B8', 1.3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('晒战报给好友', padX + 18 + bW3 * 1.5, bAreaY + 20);
    registerButton('end_share', padX + 18 + bW3, bAreaY, bW3, 40, function () {
      AIGCUtils.Platform.shareReport(en.title, function (ok, msg) { AIGCUtils.Game.pushToast(msg, '#7CF2B8'); });
    });

    fillRound(ctx, padX + 24 + bW3 * 2, bAreaY, bW3, 40, 10, '#A84B1D', PAL.goldBright, 1.3);
    ctx.fillStyle = PAL.goldBright;
    ctx.fillText('桌面回访礼包', padX + 24 + bW3 * 2.5, bAreaY + 20);
    registerButton('end_shortcut', padX + 24 + bW3 * 2, bAreaY, bW3, 40, function () {
      AIGCUtils.Platform.requestShortcut(function (ok, msg) { AIGCUtils.Game.pushToast(msg, '#FFE38E'); });
    });

    var row2Y = bAreaY + 48;
    var codexW = (cw - 32) * 0.36;
    var replayW = (cw - 32) - codexW - 8;
    fillRound(ctx, padX + 12, row2Y, codexW, 48, 12, '#EAD7B9', '#B88446', 1.5);
    ctx.fillStyle = PAL.ink;
    ctx.font = 'bold 13px ' + FONT_FAMILY;
    ctx.fillText('查看图鉴墙', padX + 12 + codexW * 0.5, row2Y + 24);
    registerButton('end_codex', padX + 12, row2Y, codexW, 48, function () {
      AIGCUtils.Game.openModal('codex');
    });

    fillRound(ctx, padX + 20 + codexW, row2Y, replayW, 48, 12, PAL.crimsonBright, PAL.goldBright, 2);
    ctx.fillStyle = PAL.goldBright;
    ctx.font = 'bold 15px ' + FONT_FAMILY;
    ctx.fillText('二刷再闯十里红妆传奇！', padX + 20 + codexW + replayW * 0.5, row2Y + 24);
    registerButton('end_replay', padX + 20 + codexW, row2Y, replayW, 48, function () {
      AIGCUtils.Game.restartGame();
    });
  }

  // ======================== 粒子、飘字、升阶喜报、Toast ========================
  function drawEffectsAndToasts(ctx, w, topY, st, nowMs) {
    // 粒子
    for (var i = 0; i < st.particles.length; i += 1) {
      var pt = st.particles[i];
      var alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.shape === 'coin') {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-pt.size, -pt.size * 0.5, pt.size * 2, pt.size);
      }
      ctx.restore();
    }

    // 飘字
    for (var f = 0; f < st.floatingTexts.length; f += 1) {
      var ft = st.floatingTexts[f];
      var fa = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.save();
      ctx.globalAlpha = fa;
      ctx.font = 'bold ' + ft.size + 'px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(40,6,10,0.88)';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 店铺升阶喜报横幅（弹窗打开时收在顶部 HUD 栏上方，绝不遮挡弹窗标题与头像）
    var hasModal = Boolean(st.modal);
    if (st.tierUpBanner && nowMs < st.tierUpBanner.until) {
      var bw = Math.min(368, w - 24);
      var bx = (w - bw) * 0.5;
      var by = hasModal ? (topY + 2) : (topY + 96);
      var bh = hasModal ? 42 : 56;
      fillRound(ctx, bx, by, bw, bh, 12, 'rgba(178,27,38,0.97)', PAL.goldBright, 2);
      ctx.fillStyle = PAL.goldBright;
      ctx.font = 'bold 13.5px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🎉 店铺跃升 · T' + st.tierUpBanner.tier + ' ' + st.tierUpBanner.name, w * 0.5, by + (hasModal ? 14 : 20));
      ctx.fillStyle = '#FFF6E8';
      ctx.font = '10.5px ' + FONT_FAMILY;
      drawClippedText(ctx, st.tierUpBanner.desc, w * 0.5, by + (hasModal ? 30 : 40), bw - 20, 'center');
    }

    // 轻提示 Toast（弹窗或终局战报页时避开核心卡片内容，绝不遮挡）
    if (st.toasts.length > 0) {
      var last = st.toasts[st.toasts.length - 1];
      var tw = Math.min(w - 36, 360);
      var tx = (w - tw) * 0.5;
      var ty = (hasModal || st.phase === 'ending')
        ? (st.phase === 'ending' ? ((AIGCUtils.Layout.h || 896) - 224) : ((AIGCUtils.Layout.h || 896) - 104))
        : (topY + 92);
      if (!hasModal && st.phase !== 'ending' && st.tierUpBanner && nowMs < st.tierUpBanner.until) ty += 62;
      fillRound(ctx, tx, ty, tw, 32, 16, 'rgba(28, 7, 11, 0.94)', PAL.gold, 1.4);
      ctx.fillStyle = last.color || PAL.goldBright;
      ctx.font = 'bold 11.5px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawClippedText(ctx, last.text, w * 0.5, ty + 16, tw - 20, 'center');
    }
  }

  // ======================== 主帧渲染 ========================
  function renderFrame(gl) {
    if (!AIGCUtils.Game) return;
    if (!AIGCUtils.Game.getState()) AIGCUtils.Game.init(false);
    AIGCUtils.Game.update();

    var st = AIGCUtils.Game.getState();
    var w = AIGCUtils.Layout.w || 414;
    var h = AIGCUtils.Layout.h || 896;
    var dpr = window.devicePixelRatio || 1;
    var pw = Math.max(1, Math.round(w * dpr));
    var ph = Math.max(1, Math.round(h * dpr));

    var ctx = ensureOffscreen(pw, ph);
    if (!ctx) return;

    _buttons = [];
    var nowMs = AIGCUtils._now();
    var nowSec = nowMs / 1000;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 轻微震屏
    if (st.shakeTimer > 0 && st.shakeIntensity > 0) {
      var sx = (Math.random() - 0.5) * st.shakeIntensity * 2;
      var sy = (Math.random() - 0.5) * st.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    // 严格遵守快手竖屏安全区：顶部互动 y >= max(safeTop+64, 108)，底部 <= h - 68
    var topY = Math.max((AIGCUtils.Layout.safeTop || 0) + 64, 108);
    var botLimit = h - 68;

    if (st.phase === 'ending') {
      drawEndingScreen(ctx, w, h, topY, botLimit, st);
    } else {
      var usableH = botLimit - (topY + 94);
      var stageY = topY + 94;
      var stageH = st.phase === 'banquet'
        ? Math.max(122, Math.min(168, usableH * 0.28))
        : Math.max(146, Math.min(212, usableH * 0.34));
      var deckY = stageY + stageH + 10;
      var deckH = botLimit - deckY;

      drawBackgroundAndStage(ctx, w, h, st, topY, stageY, stageH, nowSec);
      drawTopHUD(ctx, w, topY, st);

      if (st.phase === 'banquet') {
        drawBanquetLiveDeck(ctx, w, stageY, stageH, deckY, deckH, st, nowSec);
      } else {
        drawPrepDeck(ctx, w, deckY, deckH, st, nowSec);
      }
    }

    // 模态弹窗（置顶后只响应当前弹窗热区，阻止点穿底层）
    if (st.modal) {
      _buttons = [];
      if (st.modal === 'settlement') drawSettlementModal(ctx, w, h, topY, botLimit, st);
      else if (st.modal === 'event') drawEventModal(ctx, w, h, topY, botLimit, st);
      else if (st.modal === 'event_result') drawEventResultModal(ctx, w, h, topY, botLimit, st);
      else if (st.modal === 'workshop') drawWorkshopModal(ctx, w, h, topY, botLimit, st);
      else if (st.modal === 'calendar') drawCalendarModal(ctx, w, h, topY, botLimit, st);
      else if (st.modal === 'codex') drawCodexModal(ctx, w, h, topY, botLimit, st);
      else if (st.modal === 'pause') drawPauseModal(ctx, w, h, topY, botLimit);
      else if (st.modal === 'reward_overlay') drawRewardOverlay(ctx, w, h, topY, botLimit, st);
    }

    drawEffectsAndToasts(ctx, w, topY, st, nowMs);
    ctx.restore();

    blitOffscreenToWebGL(gl);
  }

  // 挂接主画布 gl.clear（零修改锁定模板 kwaiStandard/main.js）
  (function installMainClearHook() {
    function tryHook() {
      if (!window.canvas) return false;
      var gl = null;
      try { gl = window.canvas.getContext('webgl'); } catch (e) {}
      if (!gl) return false;
      if (gl.__countyWeddingHooked) return true;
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
      gl.__countyWeddingHooked = true;
      return true;
    }
    if (!tryHook()) {
      var retry = function () { if (!tryHook()) requestAnimationFrame(retry); };
      requestAnimationFrame(retry);
    }
  })();

  AIGCUtils.Render = {
    getButtons: getButtons,
    renderFrame: renderFrame
  };
})();
