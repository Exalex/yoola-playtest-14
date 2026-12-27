(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _offCanvas = null;
  var _offCtx = null;
  var _glProg = null;
  var _glTex = null;
  var _glBuf = null;
  var _lastMs = 0;
  var _layout = null;

  var FONT = '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif';

  function rrect(ctx, x, y, w, h, r) {
    var rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function formatNum(n) {
    var v = Math.floor(n || 0);
    if (v >= 100000) return (v / 10000).toFixed(1) + '万';
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function bounceScale(st, id) {
    var t = st.pressAnim[id];
    if (!t) return 1;
    var p = t / 0.16;
    return 1 - 0.08 * Math.sin(p * Math.PI);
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

  function drawLantern(ctx, x, y, r, sway, goldTrim) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.strokeStyle = '#D99B32';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, -r * 0.85);
    ctx.stroke();

    var glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
    glow.addColorStop(0, 'rgba(255, 196, 86, 0.42)');
    glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    var body = ctx.createRadialGradient(-r * 0.25, -r * 0.2, r * 0.1, 0, 0, r);
    body.addColorStop(0, '#FF8F4D');
    body.addColorStop(0.55, '#DF301B');
    body.addColorStop(1, '#8C150C');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.12, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = goldTrim ? '#FFE17D' : '#A62010';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.52, r * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#F5C451';
    ctx.fillRect(-r * 0.42, -r * 0.94, r * 0.84, 3.5);
    ctx.fillRect(-r * 0.36, r * 0.82, r * 0.72, 3.5);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.86);
    ctx.lineTo(0, r * 1.4);
    ctx.strokeStyle = '#F5C451';
    ctx.stroke();
    ctx.restore();
  }

  // ── 5 阶店铺背景肉眼可见演进 ──
  function drawBackground(ctx, w, h, st) {
    var tier = AIGCUtils.Config.getTierForTotal(st.totalRevenue);
    var t = st.clock;

    var bg = ctx.createLinearGradient(0, 0, 0, h);
    if (tier.id === 1) {
      bg.addColorStop(0, '#180A07'); bg.addColorStop(0.45, '#2E140D'); bg.addColorStop(1, '#1A0B07');
    } else if (tier.id === 2) {
      bg.addColorStop(0, '#140A19'); bg.addColorStop(0.42, '#361416'); bg.addColorStop(1, '#1C0C08');
    } else if (tier.id === 3) {
      bg.addColorStop(0, '#1B0C08'); bg.addColorStop(0.42, '#471F11'); bg.addColorStop(1, '#200D08');
    } else if (tier.id === 4) {
      bg.addColorStop(0, '#131618'); bg.addColorStop(0.42, '#422211'); bg.addColorStop(1, '#1E0D08');
    } else {
      bg.addColorStop(0, '#221007'); bg.addColorStop(0.38, '#5A2A10'); bg.addColorStop(1, '#240E07');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 顶部暖灯氛围与灯笼
    var lanternCount = tier.id >= 4 ? 5 : (tier.id >= 2 ? 4 : 2);
    for (var i = 0; i < lanternCount; i++) {
      var lx = (w / (lanternCount + 1)) * (i + 1);
      var ly = 44 + (i % 2) * 10;
      drawLantern(ctx, lx, ly, tier.id >= 4 ? 14 : 11, Math.sin(t * 1.4 + i * 1.1) * 0.08, tier.id >= 3);
    }

    // 阶位5专属星光萤火
    if (tier.id >= 5) {
      for (var s = 0; s < 14; s++) {
        var sx = (s * 71 + t * 14) % w;
        var sy = 20 + ((s * 43) % 160);
        ctx.fillStyle = 'rgba(255, 224, 102, ' + (0.25 + 0.35 * Math.sin(t * 2.6 + s)) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawStorefrontArchitecture(ctx, st, stage) {
    var tier = AIGCUtils.Config.getTierForTotal(st.totalRevenue);
    var t = st.clock;

    ctx.save();
    rrect(ctx, stage.x, stage.y, stage.w, stage.h, 14);
    ctx.clip();

    // 优先使用外部美术热替换（shop-tier-1..5）
    var drewArt = AIGCUtils.ArtLoader && AIGCUtils.ArtLoader.drawOrFallback(
      ctx, tier.artKey, stage.x, stage.y, stage.w, stage.h, null
    );
    if (!drewArt) {
      // 程序化绘制 5 阶建筑外立面
      var sg = ctx.createLinearGradient(0, stage.y, 0, stage.y + stage.h);
      sg.addColorStop(0, tier.id >= 4 ? '#4F2411' : (tier.id === 2 ? '#291229' : '#32170F'));
      sg.addColorStop(1, '#1B0C08');
      ctx.fillStyle = sg;
      ctx.fillRect(stage.x, stage.y, stage.w, stage.h);

      if (tier.id === 1) {
        // 阶位1：青砖老墙 + 红白旧布棚 + 吊线白炽灯
        ctx.strokeStyle = 'rgba(180,145,120,0.12)';
        ctx.lineWidth = 1;
        for (var r = 0; r < 5; r++) {
          var by = stage.y + 38 + r * 22;
          ctx.beginPath(); ctx.moveTo(stage.x, by); ctx.lineTo(stage.x + stage.w, by); ctx.stroke();
        }
        var stripeW = stage.w / 10;
        for (var k = 0; k < 10; k++) {
          ctx.fillStyle = k % 2 === 0 ? '#B8321F' : '#EDE0C8';
          ctx.fillRect(stage.x + k * stripeW, stage.y, stripeW, 20);
        }
        // 三轮车把轮廓
        ctx.strokeStyle = 'rgba(220,180,120,0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(stage.x + 22, stage.y + stage.h - 14, 18, Math.PI, Math.PI * 2);
        ctx.stroke();
      } else if (tier.id === 2) {
        // 阶位2：港风红青霓虹灯框 + 串灯
        ctx.strokeStyle = '#FF5B37';
        ctx.lineWidth = 2.4;
        rrect(ctx, stage.x + 10, stage.y + 8, stage.w - 20, 34, 8);
        ctx.stroke();
        ctx.strokeStyle = '#4FD1C5';
        ctx.lineWidth = 1.4;
        rrect(ctx, stage.x + 14, stage.y + 12, stage.w - 28, 26, 6);
        ctx.stroke();
        for (var b = 0; b < 9; b++) {
          var bx = stage.x + 20 + b * ((stage.w - 40) / 8);
          ctx.fillStyle = b % 2 === 0 ? '#FFE066' : '#FF784E';
          ctx.beginPath(); ctx.arc(bx, stage.y + 48 + Math.sin(b + t * 2) * 2, 3, 0, Math.PI * 2); ctx.fill();
        }
      } else if (tier.id === 3) {
        // 阶位3：广式骑楼拱廊 + 红黄绿蓝满洲窗
        var cols = ['#D9381E', '#F8C146', '#2E8555', '#2D5F8B'];
        var winW = (stage.w - 24) / 8;
        for (var wIdx = 0; wIdx < 8; wIdx++) {
          ctx.fillStyle = cols[wIdx % 4];
          ctx.globalAlpha = 0.55;
          ctx.fillRect(stage.x + 12 + wIdx * winW, stage.y + 6, winW - 3, 24);
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#F8C146';
        ctx.lineWidth = 2;
        for (var a = 0; a < 3; a++) {
          var ax = stage.x + stage.w * (a + 0.5) / 3;
          ctx.beginPath(); ctx.arc(ax, stage.y + 52, stage.w * 0.16, Math.PI, Math.PI * 2); ctx.stroke();
        }
      } else if (tier.id === 4) {
        // 阶位4：青瓦飞檐 + 非遗铜鼎纹饰
        ctx.fillStyle = '#1D5E4C';
        ctx.beginPath();
        ctx.moveTo(stage.x - 4, stage.y + 24);
        ctx.quadraticCurveTo(stage.x + stage.w * 0.5, stage.y + 4, stage.x + stage.w + 4, stage.y + 24);
        ctx.lineTo(stage.x + stage.w + 4, stage.y);
        ctx.lineTo(stage.x - 4, stage.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFE066';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // 阶位5：鎏金双层骑楼旗舰 + 金光辐射
        var rad = ctx.createRadialGradient(stage.x + stage.w * 0.5, stage.y + 26, 10, stage.x + stage.w * 0.5, stage.y + 40, stage.w * 0.6);
        rad.addColorStop(0, 'rgba(255, 224, 102, 0.35)');
        rad.addColorStop(1, 'rgba(255, 160, 40, 0)');
        ctx.fillStyle = rad;
        ctx.fillRect(stage.x, stage.y, stage.w, stage.h);
        ctx.fillStyle = '#C88A1E';
        ctx.fillRect(stage.x, stage.y, stage.w, 6);
        ctx.strokeStyle = '#FFE066';
        ctx.lineWidth = 2.2;
        for (var g = 0; g < 4; g++) {
          var gx = stage.x + stage.w * (g + 0.5) / 4;
          ctx.beginPath(); ctx.arc(gx, stage.y + 44, stage.w * 0.12, Math.PI, Math.PI * 2); ctx.stroke();
        }
      }
    }

    // 门店金字招牌条（不遮挡顾客气泡）
    var signW = Math.min(208, stage.w * 0.62);
    var signX = stage.x + (stage.w - signW) * 0.5;
    rrect(ctx, signX, stage.y + 4, signW, 24, 7);
    ctx.fillStyle = 'rgba(28, 10, 6, 0.88)';
    ctx.fill();
    ctx.strokeStyle = tier.accent || '#F8C146';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('【' + tier.id + '阶】' + tier.signText, signX + signW * 0.5, stage.y + 16);

    // 底部摊位木台边
    ctx.fillStyle = '#4B2312';
    ctx.fillRect(stage.x, stage.y + stage.h - 10, stage.w, 10);
    ctx.fillStyle = '#D99B32';
    ctx.fillRect(stage.x, stage.y + stage.h - 10, stage.w, 2);

    ctx.restore();
    rrect(ctx, stage.x, stage.y, stage.w, stage.h, 14);
    ctx.strokeStyle = 'rgba(224,164,67,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // ── 食材程序化高食欲精绘（支持 ArtLoader 外置图热替换） ──
  function drawIngredientIcon(ctx, id, cx, cy, size) {
    var half = size * 0.5;
    var ing = AIGCUtils.Config.INGREDIENT_MAP[id];
    if (ing && AIGCUtils.ArtLoader && AIGCUtils.ArtLoader.drawOrFallback(ctx, ing.artKey, cx - half, cy - half, size, size, null)) {
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    var r = size * 0.36;
    if (id === 'radish') {
      rrect(ctx, -r, -r * 0.85, r * 2, r * 1.7, 6);
      ctx.fillStyle = '#F6E3BC'; ctx.fill();
      ctx.strokeStyle = '#C48436'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-r * 0.6, -r * 0.55, r * 0.8, r * 0.3);
    } else if (id === 'tripe') {
      ctx.fillStyle = '#C98A50';
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 0.82, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6B3A14'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#7A4319';
      for (var gx = -1; gx <= 1; gx++) {
        for (var gy = -1; gy <= 1; gy++) {
          ctx.beginPath(); ctx.arc(gx * r * 0.42, gy * r * 0.32, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (id === 'lung') {
      ctx.fillStyle = '#9C4830';
      ctx.beginPath(); ctx.ellipse(-r * 0.25, 0, r * 0.72, r * 0.76, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.3, 2, r * 0.68, r * 0.7, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4F1E12'; ctx.lineWidth = 1.6; ctx.stroke();
    } else if (id === 'tendon') {
      ctx.fillStyle = '#E09B38';
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.1, r * 0.56, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7A4312'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = 'rgba(255,235,170,0.5)';
      ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.12, r * 0.5, r * 0.18, -0.35, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'chili') {
      ctx.fillStyle = '#E0341A';
      ctx.beginPath(); ctx.arc(0, 2, r * 0.78, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#FF9F43';
      ctx.beginPath(); ctx.arc(-3, -1, 2.2, 0, Math.PI * 2); ctx.arc(4, 3, 2, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'scallion') {
      var pts = [[-5, -2], [5, -3], [0, 5], [-6, 5], [6, 4]];
      for (var p = 0; p < pts.length; p++) {
        ctx.fillStyle = '#38A85A';
        ctx.beginPath(); ctx.arc(pts[p][0], pts[p][1], 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#DDF7E3';
        ctx.beginPath(); ctx.arc(pts[p][0], pts[p][1], 1.7, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ── 顶部 HUD 与四维状态栏 ──
  function drawHud(ctx, st, layout) {
    var wb = layout.walletBox;
    rrect(ctx, wb.x, wb.y, wb.w, wb.h, 12);
    ctx.fillStyle = 'rgba(30, 12, 8, 0.90)';
    ctx.fill();
    ctx.strokeStyle = '#E0A443';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 流动资金
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('¥' + formatNum(st.funds), wb.x + 10, wb.y + wb.h * 0.5);

    // 天数与晚市倒计时
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFF3DF';
    ctx.font = 'bold 12px ' + FONT;
    var rem = Math.max(0, Math.ceil(st.dayDuration - st.elapsed));
    var rightTxt = st.scene === 'playing'
      ? ('第' + st.day + '/25天 · ' + rem + 's')
      : ('第' + st.day + '/25天 · ' + st.dayConfig.name);
    ctx.fillText(rightTxt, wb.x + wb.w - 10, wb.y + wb.h * 0.5);

    // 静音 & 暂停按钮
    var mb = layout.muteBtn;
    rrect(ctx, mb.x, mb.y, mb.w, mb.h, 11);
    ctx.fillStyle = 'rgba(36, 16, 10, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#E0A443';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = st.save.muted ? '#FF8A7A' : '#FFE066';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText(st.save.muted ? '静音' : '音效', mb.x + mb.w * 0.5, mb.y + mb.h * 0.5);

    var pb = layout.pauseBtn;
    rrect(ctx, pb.x, pb.y, pb.w, pb.h, 11);
    ctx.fillStyle = 'rgba(36, 16, 10, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#E0A443';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#FFF7EA';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('❚❚', pb.x + pb.w * 0.5, pb.y + pb.h * 0.5);

    // 四维状态栏：鲜货 × 口碑 × 精力 × 老汤年份
    var sb = layout.statsBar;
    var gap = 5;
    var sw = (sb.w - gap * 3) / 4;
    var qLabel = st.stockQuality === 'fresh' ? '鲜' : (st.stockQuality === 'frozen' ? '冻' : '拼');
    var pills = [
      { label: '鲜货' + Math.floor(st.stock) + '(' + qLabel + ')', col: st.stock <= 10 ? '#FF6B4A' : (st.stockQuality === 'fresh' ? '#5EE08A' : '#F8C146') },
      { label: '口碑 ' + Math.floor(st.reputation), col: st.reputation < 35 ? '#FF6B4A' : '#FFE066' },
      { label: '精力 ' + Math.floor(st.stamina), col: st.stamina < 25 ? '#FF6B4A' : '#74C0FC' },
      { label: '老汤 ' + st.brothAge + '年', col: '#FFB74D' }
    ];
    for (var i = 0; i < 4; i++) {
      var px = sb.x + i * (sw + gap);
      rrect(ctx, px, sb.y, sw, sb.h, 8);
      ctx.fillStyle = 'rgba(28, 12, 8, 0.90)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(224,164,67,0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = pills[i].col;
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pills[i].label, px + sw * 0.5, sb.y + sb.h * 0.5);
    }
  }

  // ── 3 位顾客排队与点单气泡 ──
  function drawCustomersStage(ctx, st, layout) {
    drawStorefrontArchitecture(ctx, st, layout.stage);

    for (var i = 0; i < 3; i++) {
      var c = st.customers[i];
      var slot = layout.custSlots[i];
      if (!c) continue;

      var bob = Math.sin(st.clock * 4 + c.uid) * 2.5;
      var slide = (1 - c.enterAnim) * 26;
      var cx = slot.cx;
      var bodyY = slot.y + slot.h - 24 + slide + bob;

      // 顾客形象
      ctx.save();
      ctx.fillStyle = c.tpl.shirt;
      ctx.beginPath();
      ctx.ellipse(cx, bodyY + 12, 22, 17, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.tpl.skin;
      ctx.beginPath(); ctx.arc(cx, bodyY - 8, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.tpl.hair;
      ctx.beginPath(); ctx.arc(cx, bodyY - 12, 15, Math.PI, Math.PI * 2); ctx.fill();
      if (c.tpl.hat) {
        ctx.fillStyle = c.tpl.hat;
        ctx.beginPath(); ctx.arc(cx, bodyY - 15, 16, Math.PI, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#221410';
      ctx.beginPath(); ctx.arc(cx - 5, bodyY - 8, 1.8, 0, Math.PI * 2); ctx.arc(cx + 5, bodyY - 8, 1.8, 0, Math.PI * 2); ctx.fill();
      if (c.tpl.vip) {
        ctx.fillStyle = '#FFE066';
        ctx.font = 'bold 10px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('★大V', cx, bodyY - 26);
      }
      ctx.restore();

      // 点单气泡（位于招牌下方、人物上方）
      var bubW = slot.w - 6;
      var bubH = 54;
      var bubX = slot.x + 3;
      var bubY = slot.y + 34;
      rrect(ctx, bubX, bubY, bubW, bubH, 10);
      ctx.fillStyle = c.tpl.vip ? '#FFF8DC' : '#FFFDF7';
      ctx.fill();
      ctx.strokeStyle = c.tpl.vip ? '#FF8800' : '#D99B32';
      ctx.lineWidth = c.tpl.vip ? 2 : 1.4;
      ctx.stroke();

      // 气泡内食材图标与文字
      var n = c.order.length;
      var iconStep = Math.min(26, (bubW - 10) / Math.max(1, n));
      var startX = bubX + bubW * 0.5 - ((n - 1) * iconStep) * 0.5;
      for (var k = 0; k < n; k++) {
        drawIngredientIcon(ctx, c.order[k], startX + k * iconStep, bubY + 21, 21);
      }

      // 耐心条
      var pct = Math.max(0, Math.min(1, c.patience / Math.max(1, c.maxPatience)));
      rrect(ctx, bubX + 8, bubY + bubH - 11, bubW - 16, 6, 3);
      ctx.fillStyle = '#E5D3BE';
      ctx.fill();
      rrect(ctx, bubX + 8, bubY + bubH - 11, Math.max(4, (bubW - 16) * pct), 6, 3);
      ctx.fillStyle = pct > 0.45 ? '#44B569' : (pct > 0.22 ? '#F8C146' : '#E0341A');
      ctx.fill();
    }

    // 升阶庆贺非阻断横幅
    if (st.tierBanner) {
      var tb = st.tierBanner;
      var bx = layout.stage.x + 12;
      var bw = layout.stage.w - 24;
      var by = layout.stage.y + layout.stage.h - 42;
      rrect(ctx, bx, by, bw, 32, 10);
      ctx.fillStyle = 'rgba(217,56,30,0.94)';
      ctx.fill();
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFE066';
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText('🎉 门店升阶！解锁【' + tb.tier.name + '】单价提升！', bx + bw * 0.5, by + 16);
    }
  }

  // ── 青花瓷碗配料台 ──
  function drawBowlBar(ctx, st, layout) {
    var ba = layout.bowlArea;
    rrect(ctx, ba.x, ba.y, ba.w, ba.h, 12);
    ctx.fillStyle = 'rgba(36, 15, 9, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#D99B32';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 瓷碗图标
    var bowlCx = ba.x + 28;
    var bowlCy = ba.y + ba.h * 0.5 + 3;
    ctx.fillStyle = '#FBF3E4';
    ctx.beginPath(); ctx.arc(bowlCx, bowlCy, 19, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#2D5F8B'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#B8431B';
    ctx.beginPath(); ctx.ellipse(bowlCx, bowlCy, 19, 6, 0, 0, Math.PI * 2); ctx.fill();

    if (st.bowl.length === 0) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#D9B99B';
      ctx.font = '12px ' + FONT;
      ctx.fillText(st.stock <= 0 ? '鲜货已空，点右侧紧急补货' : '点或滑下方大锅咔嚓剪料！', ba.x + 56, ba.y + ba.h * 0.5);
    } else {
      for (var i = 0; i < st.bowl.length; i++) {
        drawIngredientIcon(ctx, st.bowl[i], ba.x + 64 + i * 26, ba.y + ba.h * 0.5, 24);
      }
    }

    // 递出 / 紧急补货按钮
    var sv = layout.serveBtn;
    rrect(ctx, sv.x, sv.y, sv.w, sv.h, 10);
    ctx.fillStyle = st.stock <= 0 ? '#2E8555' : '#D9381E';
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFDF6';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText(st.stock <= 0 ? '应急补货' : '递出', sv.x + sv.w * 0.5, sv.y + sv.h * 0.5);

    // 清空按钮
    var cl = layout.clearBtn;
    rrect(ctx, cl.x, cl.y, cl.w, cl.h, 10);
    ctx.fillStyle = 'rgba(255,245,230,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,164,67,0.5)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#EBD2B7';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('重装', cl.x + cl.w * 0.5, cl.y + cl.h * 0.5);
  }

  // ── 滚沸黄铜四格大锅 ──
  function drawBrassPot(ctx, st, layout) {
    var pot = layout.pot;
    rrect(ctx, pot.x, pot.y, pot.w, pot.h, 16);
    var brass = ctx.createLinearGradient(pot.x, pot.y, pot.x + pot.w, pot.y + pot.h);
    brass.addColorStop(0, '#E8BA54');
    brass.addColorStop(0.5, '#A66F1D');
    brass.addColorStop(1, '#6B420D');
    ctx.fillStyle = brass;
    ctx.fill();
    ctx.strokeStyle = '#FFE082';
    ctx.lineWidth = 2;
    ctx.stroke();

    rrect(ctx, pot.x + 5, pot.y + 5, pot.w - 10, pot.h - 10, 12);
    ctx.fillStyle = '#4A1F0D';
    ctx.fill();

    // 高亮最紧急顾客还缺少的食材，辅助眼手直觉
    var needed = {};
    var urgent = null;
    for (var c = 0; c < st.customers.length; c++) {
      var cu = st.customers[c];
      if (cu && (!urgent || cu.patience < urgent.patience)) urgent = cu;
    }
    if (urgent) {
      var bowlMap = {};
      for (var b = 0; b < st.bowl.length; b++) bowlMap[st.bowl[b]] = (bowlMap[st.bowl[b]] || 0) + 1;
      for (var o = 0; o < urgent.order.length; o++) {
        var oid = urgent.order[o];
        if (bowlMap[oid] > 0) bowlMap[oid] -= 1;
        else needed[oid] = true;
      }
    }

    for (var i = 0; i < layout.ingRects.length; i++) {
      var ir = layout.ingRects[i];
      var ing = AIGCUtils.Config.INGREDIENT_MAP[ir.id];
      var sc = bounceScale(st, 'ing_' + ir.id);
      var isNeed = !!needed[ir.id];

      ctx.save();
      ctx.translate(ir.x + ir.w * 0.5, ir.y + ir.h * 0.5);
      ctx.scale(sc, sc);
      rrect(ctx, -ir.w * 0.5, -ir.h * 0.5, ir.w, ir.h, 10);
      var cellBg = ctx.createLinearGradient(0, -ir.h * 0.5, 0, ir.h * 0.5);
      if (ing.kind === 'main') {
        cellBg.addColorStop(0, '#8A3C16');
        cellBg.addColorStop(1, '#59220B');
      } else {
        cellBg.addColorStop(0, ing.id === 'chili' ? '#7D1B0F' : '#1E4F2F');
        cellBg.addColorStop(1, ing.id === 'chili' ? '#4A0F08' : '#12301C');
      }
      ctx.fillStyle = cellBg;
      ctx.fill();
      ctx.strokeStyle = isNeed ? '#FFE066' : 'rgba(245, 215, 127, 0.48)';
      ctx.lineWidth = isNeed ? 2.4 : 1.2;
      ctx.stroke();

      if (ing.kind === 'main') {
        drawIngredientIcon(ctx, ir.id, 0, -9, Math.min(44, ir.w * 0.62));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFF7EA';
        ctx.font = 'bold 12px ' + FONT;
        ctx.fillText(ing.short, 0, ir.h * 0.5 - 13);
      } else {
        drawIngredientIcon(ctx, ir.id, -ir.w * 0.24, 0, 28);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFF7EA';
        ctx.font = 'bold 13px ' + FONT;
        ctx.fillText(ing.short, -ir.w * 0.06, 0);
      }
      ctx.restore();
    }

    // 沸腾水泡与蒸汽
    ctx.save();
    for (var bb = 0; bb < st.bubbles.length; bb++) {
      var bu = st.bubbles[bb];
      var bx = pot.x + 12 + bu.x * (pot.w - 24);
      var by = pot.y + 12 + bu.y * (pot.h - 24);
      var br = bu.r * (0.6 + 0.4 * Math.sin(bu.phase));
      ctx.fillStyle = 'rgba(255, 224, 150, 0.16)';
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ── 3 处晚市剧情激励按钮（▶ 图标 + 自然剧情文案） ──
  function drawBoostRow(ctx, st, layout) {
    var defs = [
      { id: 'helper',  label: st.helperTimer > 0 ? ('阿姨 ' + Math.ceil(st.helperTimer) + 's') : '▶ 阿姨顶班60s', active: st.helperTimer > 0 },
      { id: 'broth2x', label: st.broth2xActive ? '老汤沸腾 x2 ✓' : '▶ 老汤沸腾x2', active: st.broth2xActive },
      { id: 'rush',    label: st.rushTimer > 0 ? ('直播 ' + Math.ceil(st.rushTimer) + 's') : '▶ 大V免费直播', active: st.rushTimer > 0 }
    ];
    for (var i = 0; i < layout.boostBtns.length; i++) {
      var b = layout.boostBtns[i];
      var d = defs[i];
      rrect(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = d.active ? 'rgba(68,181,105,0.34)' : 'rgba(217,56,30,0.88)';
      ctx.fill();
      ctx.strokeStyle = d.active ? '#7EE8A2' : '#FFE066';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFDF6';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(d.label, b.x + b.w * 0.5, b.y + b.h * 0.5);
    }
  }

  // ── 4 项永久设备升级卡 ──
  function drawUpgradeRow(ctx, st, layout) {
    var ups = AIGCUtils.Config.UPGRADES;
    for (var i = 0; i < layout.upgradeBtns.length; i++) {
      var ub = layout.upgradeBtns[i];
      var up = ups[i];
      var lv = st.upgrades[up.id] || 0;
      var maxed = lv >= up.maxLevel;
      var cost = AIGCUtils.Config.getUpgradeCost(up.id, lv);
      var afford = !maxed && st.funds >= cost;

      rrect(ctx, ub.x, ub.y, ub.w, ub.h, 10);
      ctx.fillStyle = afford ? 'rgba(62, 29, 14, 0.96)' : 'rgba(26, 12, 8, 0.92)';
      ctx.fill();
      ctx.strokeStyle = afford ? '#FFE066' : 'rgba(224,164,67,0.35)';
      ctx.lineWidth = afford ? 1.8 : 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FFF7EA';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(up.shortName, ub.x + ub.w * 0.5, ub.y + 7);

      ctx.fillStyle = '#D9B99B';
      ctx.font = '10px ' + FONT;
      ctx.fillText('Lv.' + lv + '/' + up.maxLevel, ub.x + ub.w * 0.5, ub.y + 24);

      ctx.fillStyle = maxed ? '#7EE8A2' : (afford ? '#FFE066' : '#9B7D6B');
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(maxed ? '已满级' : ('¥' + formatNum(cost)), ub.x + ub.w * 0.5, ub.y + 42);
    }
  }

  // ── 粒子、剪刀咔嚓、飞金币与飘字 ──
  function drawFx(ctx, st, layout) {
    // 剪刀飞剪动效
    for (var s = 0; s < st.snips.length; s++) {
      var sn = st.snips[s];
      var p = sn.t / sn.dur;
      ctx.save();
      ctx.translate(sn.x, sn.y);
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = sn.isTopping ? '#FF6B4A' : '#FFF7EA';
      ctx.lineWidth = 2.6;
      var ang = 0.55 * (1 - p);
      ctx.beginPath(); ctx.moveTo(-14, -10 * ang); ctx.lineTo(14, 10 * ang); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, 10 * ang); ctx.lineTo(14, -10 * ang); ctx.stroke();
      ctx.restore();
    }

    // 飞金币
    for (var c = 0; c < st.coins.length; c++) {
      var co = st.coins[c];
      if (co.t < 0) continue;
      var cp = Math.min(1, co.t / co.dur);
      var cx = co.sx + (co.tx - co.sx) * cp;
      var cy = co.sy + (co.ty - co.sy) * cp - Math.sin(cp * Math.PI) * 44;
      ctx.fillStyle = '#FFE066';
      ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#B87414'; ctx.lineWidth = 1.4; ctx.stroke();
    }

    // 礼花粒子
    for (var sp = 0; sp < st.sparks.length; sp++) {
      var k = st.sparks[sp];
      ctx.save();
      ctx.globalAlpha = Math.max(0, k.life / k.maxLife);
      ctx.fillStyle = k.color;
      ctx.beginPath(); ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 飘字
    for (var f = 0; f < st.floats.length; f++) {
      var fl = st.floats[f];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life / fl.maxLife * 1.4));
      ctx.font = 'bold ' + Math.round(16 * fl.scale) + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(28,10,5,0.9)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    // 顶部轻提示 Toast
    if (st.toast) {
      var tw = Math.min(layout.w - 36, Math.max(210, st.toast.text.length * 12 + 34));
      var tx = Math.round((layout.w - tw) * 0.5);
      var ty = layout.topY + 48;
      rrect(ctx, tx, ty, tw, 34, 17);
      ctx.fillStyle = 'rgba(20, 8, 5, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFF7EA';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText(st.toast.text, tx + tw * 0.5, ty + 17);
    }
  }

  // ── 主标题首屏 ──
  function drawMenuScene(ctx, st, layout) {
    // 右上静音按钮
    var mb = layout.muteBtn;
    rrect(ctx, mb.x, mb.y, mb.w, mb.h, 11);
    ctx.fillStyle = 'rgba(36, 16, 10, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#E0A443';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = st.save.muted ? '#FF8A7A' : '#FFE066';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText(st.save.muted ? '静音' : '音效', mb.x + mb.w * 0.5, mb.y + mb.h * 0.5);

    // 岭南骑楼招牌匾
    var cw = layout.innerW;
    var bx = layout.padX;
    var by = layout.topY + 52;
    rrect(ctx, bx, by, cw, 134, 18);
    var pg = ctx.createLinearGradient(0, by, 0, by + 134);
    pg.addColorStop(0, 'rgba(54, 21, 13, 0.95)');
    pg.addColorStop(1, 'rgba(28, 11, 7, 0.95)');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 28px ' + FONT;
    ctx.fillText('老街牛杂摊', layout.w * 0.5, by + 18);

    rrect(ctx, layout.w * 0.5 - 98, by + 56, 196, 26, 13);
    ctx.fillStyle = '#D9381E';
    ctx.fill();
    ctx.fillStyle = '#FFFDF6';
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.textBaseline = 'middle';
    ctx.fillText('从三轮到连锁 · 25天创业史', layout.w * 0.5, by + 69);

    ctx.fillStyle = '#EBD2B7';
    ctx.font = '12px ' + FONT;
    ctx.fillText('鲜货老汤博弈 × 三条回旋镖暗线 × 六大结局', layout.w * 0.5, by + 106);

    // 中央滚沸青花瓷大碗主视觉
    var bowlCx = layout.w * 0.5;
    var bowlCy = by + 236;
    var rad = ctx.createRadialGradient(bowlCx, bowlCy - 18, 12, bowlCx, bowlCy, 115);
    rad.addColorStop(0, 'rgba(255, 196, 86, 0.36)');
    rad.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = rad;
    ctx.beginPath(); ctx.arc(bowlCx, bowlCy - 10, 115, 0, Math.PI * 2); ctx.fill();

    // 蒸汽
    for (var s = 0; s < 6; s++) {
      var stY = bowlCy - 45 - ((st.clock * 22 + s * 16) % 68);
      var stX = bowlCx + Math.sin(st.clock * 2 + s) * 24 + (s - 2.5) * 14;
      ctx.fillStyle = 'rgba(255,240,215,0.14)';
      ctx.beginPath(); ctx.arc(stX, stY, 13 + s * 2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#FBF3E4';
    ctx.beginPath(); ctx.arc(bowlCx, bowlCy, 72, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#2D5F8B'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#B83918';
    ctx.beginPath(); ctx.ellipse(bowlCx, bowlCy, 72, 23, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2D5F8B'; ctx.lineWidth = 3; ctx.stroke();

    drawIngredientIcon(ctx, 'radish', bowlCx - 28, bowlCy - 6, 36);
    drawIngredientIcon(ctx, 'tripe', bowlCx + 24, bowlCy - 8, 36);
    drawIngredientIcon(ctx, 'lung', bowlCx - 4, bowlCy + 4, 34);
    drawIngredientIcon(ctx, 'chili', bowlCx + 18, bowlCy + 6, 24);
    drawIngredientIcon(ctx, 'scallion', bowlCx - 10, bowlCy - 4, 24);

    // 历史成就概要
    ctx.fillStyle = '#FFE082';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('最高阶位：' + st.save.maxShopTier + '/5阶  ·  已解锁结局：' + st.save.unlockedEndings.length + '/6  ·  秘方：' + st.save.unlockedRecipes.length + '/8', layout.w * 0.5, layout.menuStartBtn.y - 22);

    // 主按钮（继续 or 开火出摊）
    var hasActive = st.save.run && st.save.run.active && st.day > 1 && st.day <= 25;
    var sb = layout.menuStartBtn;
    var sg = ctx.createLinearGradient(sb.x, sb.y, sb.x, sb.y + sb.h);
    sg.addColorStop(0, '#FF6B3D');
    sg.addColorStop(1, '#C92C14');
    rrect(ctx, sb.x, sb.y, sb.w, sb.h, 16);
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#FFFDF6';
    ctx.font = 'bold 18px ' + FONT;
    ctx.textBaseline = 'middle';
    ctx.fillText(hasActive ? ('继续创业 · 第 ' + st.day + '/25 天') : '开火出摊 · 立即剪第一碗！', sb.x + sb.w * 0.5, sb.y + sb.h * 0.5);

    // 次按钮：全新创业（第1天）
    var nb = layout.menuNewBtn;
    rrect(ctx, nb.x, nb.y, nb.w, nb.h, 12);
    ctx.fillStyle = 'rgba(248,193,70,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#F8C146';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.fillText(hasActive ? '重新从第1天三轮车白手起家' : '零门槛秒剪牛杂 · 真实行业创业记', nb.x + nb.w * 0.5, nb.y + nb.h * 0.5);

    // 底部 3 按钮：秘方图鉴 / 分享战绩 / 添加桌面
    var subs = [
      { rect: layout.menuCodexBtn, label: '秘方图鉴' },
      { rect: layout.menuShareBtn, label: '分享战绩' },
      { rect: layout.menuShortcutBtn, label: '添加桌面' }
    ];
    for (var i = 0; i < subs.length; i++) {
      var r = subs[i].rect;
      rrect(ctx, r.x, r.y, r.w, r.h, 11);
      ctx.fillStyle = 'rgba(36, 16, 10, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(224,164,67,0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFE082';
      ctx.font = 'bold 12.5px ' + FONT;
      ctx.fillText(subs[i].label, r.x + r.w * 0.5, r.y + r.h * 0.5);
    }
  }

  function drawOverlays(ctx, st, layout) {
    var UI = AIGCUtils.UIModals;
    if (UI) {
      if (st.overlay === 'story') UI.drawStoryOverlay(ctx, st, layout);
      else if (st.overlay === 'boss') UI.drawBossOverlay(ctx, st, layout);
      else if (st.overlay === 'codex') UI.drawCodexOverlay(ctx, st, layout);
      else if (st.overlay === 'pause') UI.drawPauseOverlay(ctx, st, layout);
    }
    var adOv = AIGCUtils.Platform && AIGCUtils.Platform.getPreviewOverlay();
    if (adOv && adOv.active && UI) {
      UI.drawAdPreviewOverlay(ctx, adOv, layout);
    }
  }

  function renderFrame(gl) {
    if (!gl || !window.canvas) return;
    var st = AIGCUtils.Game.getState();
    if (AIGCUtils.Input) AIGCUtils.Input.bind();

    var nowMs = AIGCUtils._now ? AIGCUtils._now() : Date.now();
    var dt = _lastMs ? Math.min(0.05, Math.max(0, (nowMs - _lastMs) / 1000)) : 0.016;
    _lastMs = nowMs;

    var w = AIGCUtils.Layout.w || 414;
    var h = AIGCUtils.Layout.h || 896;
    var safeTop = AIGCUtils.Layout.safeTop || 0;
    var physW = window.canvas.width || Math.round(w * (window.devicePixelRatio || 1));
    var physH = window.canvas.height || Math.round(h * (window.devicePixelRatio || 1));
    var dprX = physW / Math.max(1, w);
    var dprY = physH / Math.max(1, h);

    _layout = AIGCUtils.LayoutCalc.compute(w, h, safeTop);
    AIGCUtils.Game.update(dt, _layout);

    if (!ensureOffscreen(physW, physH)) return;
    var ctx = _offCtx;
    ctx.setTransform(dprX, 0, 0, dprY, 0, 0);
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    if (st.screenShake > 0 && st.scene === 'playing' && !st.overlay) {
      ctx.translate((Math.random() - 0.5) * st.screenShake, (Math.random() - 0.5) * st.screenShake);
    }

    drawBackground(ctx, w, h, st);

    if (st.scene === 'menu') {
      drawMenuScene(ctx, st, _layout);
    } else if (st.scene === 'morning') {
      drawHud(ctx, st, _layout);
      if (AIGCUtils.UIModals) AIGCUtils.UIModals.drawMorningScene(ctx, st, _layout);
      drawFx(ctx, st, _layout);
    } else if (st.scene === 'playing') {
      drawHud(ctx, st, _layout);
      drawCustomersStage(ctx, st, _layout);
      drawBowlBar(ctx, st, _layout);
      drawBrassPot(ctx, st, _layout);
      drawBoostRow(ctx, st, _layout);
      drawUpgradeRow(ctx, st, _layout);
      drawFx(ctx, st, _layout);
    } else if (st.scene === 'day_end') {
      drawHud(ctx, st, _layout);
      drawCustomersStage(ctx, st, _layout);
      if (AIGCUtils.UIModals) AIGCUtils.UIModals.drawDayEndScene(ctx, st, _layout);
      drawFx(ctx, st, _layout);
    } else if (st.scene === 'ending') {
      if (AIGCUtils.UIModals) AIGCUtils.UIModals.drawEndingScene(ctx, st, _layout);
      drawFx(ctx, st, _layout);
    }
    ctx.restore();

    drawOverlays(ctx, st, _layout);

    // 上传离屏 Canvas 2D 到主 WebGL 画布
    ensureGl(gl);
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

  function getLayout() {
    return _layout;
  }

  AIGCUtils.Render = {
    renderFrame: renderFrame,
    getLayout: getLayout
  };

  // 挂载到锁定模板 kwaiStandard/main.js 的 gl.clear 同帧触发（零改动锁定文件）
  (function installClearHook() {
    function tryHook() {
      if (!window.canvas) return false;
      var gl = null;
      try { gl = window.canvas.getContext('webgl'); } catch (e) {}
      if (!gl) return false;
      if (gl.__beefOffalHooked) return true;
      var origClear = gl.clear.bind(gl);
      var rendering = false;
      var hooked = function (mask) {
        origClear(mask);
        if (mask !== gl.COLOR_BUFFER_BIT || rendering) return;
        rendering = true;
        try { renderFrame(gl); } finally { rendering = false; }
      };
      try { gl.clear = hooked; } catch (e) {}
      if (gl.clear !== hooked) return false;
      gl.__beefOffalHooked = true;
      return true;
    }
    if (!tryHook()) {
      var retry = function () { if (!tryHook()) requestAnimationFrame(retry); };
      requestAnimationFrame(retry);
    }
  })();
})();
