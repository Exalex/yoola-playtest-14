(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _offCanvas = null;
  var _offCtx = null;
  var _glProg = null;
  var _glTex = null;
  var _glBuf = null;
  var _lastMs = 0;
  var _hitRects = {};

  var M = AIGCUtils.RenderModals;
  var FONT = M.FONT;
  var rrect = M.rrect;
  var drawOutlinedText = M.drawOutlinedText;
  var drawCoinIcon = M.drawCoinIcon;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mixRgb(c1, c2, t) {
    var f = t < 0 ? 0 : (t > 1 ? 1 : t);
    var r = Math.round(lerp(c1[0], c2[0], f));
    var g = Math.round(lerp(c1[1], c2[1], f));
    var b = Math.round(lerp(c1[2], c2[2], f));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function drawDishIcon(ctx, dishId, cx, cy, scale) {
    var s = scale || 1;
    var ext = AIGCUtils.ArtSlots ? AIGCUtils.ArtSlots.get('dish-' + dishId) : null;
    if (ext) {
      var sz = 36 * s;
      ctx.drawImage(ext, cx - sz * 0.5, cy - sz * 0.5, sz, sz);
      return;
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    if (dishId === 'youtiao') {
      ctx.rotate(-0.52);
      for (var k = -1; k <= 1; k += 2) {
        rrect(ctx, -16, k * 3.5 - 4.2, 32, 8.4, 4.2);
        ctx.fillStyle = '#C96D15';
        ctx.fill();
        rrect(ctx, -14.5, k * 3.5 - 3, 29, 5.8, 3);
        ctx.fillStyle = '#F7B438';
        ctx.fill();
        ctx.fillStyle = '#FFE28A';
        ctx.fillRect(-11, k * 3.5 - 2, 22, 1.8);
      }
      ctx.strokeStyle = '#9E4E0D';
      ctx.lineWidth = 1.4;
      for (var r = -8; r <= 8; r += 8) {
        ctx.beginPath();
        ctx.moveTo(r, -7);
        ctx.lineTo(r, 7);
        ctx.stroke();
      }
    } else if (dishId === 'baozi') {
      ctx.fillStyle = '#D9C2A3';
      ctx.beginPath();
      ctx.ellipse(0, 4, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF7E8';
      ctx.beginPath();
      ctx.ellipse(0, 1, 13.5, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D2B48C';
      ctx.lineWidth = 1.3;
      for (var a = 0; a < 6; a++) {
        var ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(Math.cos(ang) * 6.5, -4 + Math.sin(ang) * 4.5);
        ctx.stroke();
      }
    } else if (dishId === 'soymilk') {
      rrect(ctx, -11, -7, 22, 19, 5);
      ctx.fillStyle = '#EFE6D5';
      ctx.fill();
      ctx.strokeStyle = '#C83E2B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, 3);
      ctx.lineTo(10, 3);
      ctx.stroke();
      ctx.fillStyle = '#FFF7DE';
      ctx.beginPath();
      ctx.ellipse(0, -7, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D7C4A8';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-3, -12);
      ctx.quadraticCurveTo(-5, -16, -2, -19);
      ctx.moveTo(3, -12);
      ctx.quadraticCurveTo(5, -16, 2, -19);
      ctx.stroke();
    } else if (dishId === 'egg') {
      for (var e = -1; e <= 1; e += 2) {
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.ellipse(e * 6.5, e * 1.5, 9.5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#E0B46C';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#FF9F1C';
        ctx.beginPath();
        ctx.arc(e * 6.5, e * 1.5, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFE08A';
        ctx.beginPath();
        ctx.arc(e * 6.5 - 1.3, e * 1.5 - 1.3, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2ECC71';
      ctx.fillRect(-2, -3, 2.5, 2.5);
      ctx.fillRect(2, 2, 2.5, 2.5);
    }
    ctx.restore();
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

  function drawDawnBackground(ctx, w, h, st) {
    var p = st.shiftProgress || 0;
    var rainy = st.weather === 'rain';
    var skyTop = rainy ? '#1B2838' : (p < 0.5 ? mixRgb([26, 34, 70], [88, 56, 94], p * 2) : mixRgb([88, 56, 94], [218, 122, 66], (p - 0.5) * 2));
    var skyMid = rainy ? '#3B4F63' : (p < 0.5 ? mixRgb([68, 48, 82], [198, 102, 62], p * 2) : mixRgb([198, 102, 62], [244, 184, 96], (p - 0.5) * 2));

    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, skyTop);
    bg.addColorStop(0.28, skyMid);
    bg.addColorStop(0.46, '#482816');
    bg.addColorStop(1, '#201109');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (!rainy) {
      var sunX = w * (0.18 + p * 0.64);
      var sunY = 126 - Math.sin(p * Math.PI) * 30;
      var sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 108);
      sunGrad.addColorStop(0, 'rgba(255,238,168,0.6)');
      sunGrad.addColorStop(0.5, 'rgba(255,176,84,0.22)');
      sunGrad.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 108, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Winter cold rain streaks on Day 10 Boss Exam
      ctx.strokeStyle = 'rgba(180,215,245,0.28)';
      ctx.lineWidth = 1.2;
      for (var r = 0; r < 26; r++) {
        var rx = ((r * 37 + st.clockTime * 120) % (w + 40)) - 20;
        var ry = ((r * 73 + st.clockTime * 360) % (h * 0.55));
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 18);
        ctx.stroke();
      }
    }

    if (st.feverTimer > 0) {
      var pulse = 0.22 + 0.14 * Math.sin(st.clockTime * 10);
      ctx.strokeStyle = 'rgba(255,217,90,' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 9;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    }
  }

  function drawHud(ctx, layout, st) {
    var hud = layout.hud;
    // Left pill: Funds + Shop Tier
    var revW = Math.max(118, Math.min(150, hud.w * 0.39));
    rrect(ctx, hud.x, hud.y, revW, hud.h, 13);
    ctx.fillStyle = 'rgba(38,20,10,0.88)';
    ctx.fill();
    ctx.strokeStyle = st.save.bankRevenue < 0 ? '#E74C3C' : '#E89B2D';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    var cbScale = 1 + st.cashboxBounce * 0.22;
    ctx.save();
    ctx.translate(hud.x + 21, hud.y + hud.h * 0.5);
    ctx.scale(cbScale, cbScale);
    drawCoinIcon(ctx, 0, 0, 12.5);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillStyle = st.save.bankRevenue < 0 ? '#FF7B7B' : '#FFE066';
    ctx.fillText(String(st.save.bankRevenue), hud.x + 39, hud.y + hud.h * 0.36, revW - 44);

    var tierCfg = AIGCUtils.Game.getTierConfig(st.save.shopTier);
    ctx.font = 'bold 10px ' + FONT;
    ctx.fillStyle = '#F7C986';
    ctx.fillText(tierCfg.shortName + ' 今+' + st.dayRevenue, hud.x + 38, hud.y + hud.h * 0.74, revW - 42);

    // Center pill: Clock + Day X/25
    var clkX = hud.x + revW + 5;
    var clkW = Math.max(76, layout.codexBtn.x - clkX - 5);
    rrect(ctx, clkX, hud.y, clkW, hud.h, 13);
    ctx.fillStyle = st.inRushHour ? 'rgba(176,42,26,0.9)' : 'rgba(38,20,10,0.88)';
    ctx.fill();
    ctx.strokeStyle = st.dayCfg.isBoss ? '#FFD95A' : '#B87638';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#FFF8EB';
    ctx.fillText(AIGCUtils.Game.formatMorningClock(st.shiftProgress), clkX + clkW * 0.5, hud.y + hud.h * 0.35);

    ctx.font = 'bold 10px ' + FONT;
    ctx.fillStyle = st.dayCfg.isBoss ? '#FFE066' : '#F3CFA0';
    var dayLabel = st.dayCfg.isBoss ? ('第' + st.save.day + '/25天·大考') : ('第' + st.save.day + '/25天');
    ctx.fillText(dayLabel, clkX + clkW * 0.5, hud.y + hud.h * 0.74, clkW - 6);

    // Right 3 Icon Buttons: Codex | Mute | Pause
    var iconBtns = [
      { rect: layout.codexBtn, label: '图', bg: '#5B3E6B', border: '#E8B84B' },
      { rect: layout.muteBtn, label: (AIGCUtils.Audio && AIGCUtils.Audio.isMuted()) ? '静' : '音', bg: 'rgba(38,20,10,0.88)', border: '#B87638' },
      { rect: layout.pauseBtn, label: '停', bg: 'rgba(38,20,10,0.88)', border: '#B87638' }
    ];
    for (var i = 0; i < iconBtns.length; i++) {
      var ib = iconBtns[i];
      rrect(ctx, ib.rect.x, ib.rect.y, ib.rect.w, ib.rect.h, 10);
      ctx.fillStyle = ib.bg;
      ctx.fill();
      ctx.strokeStyle = ib.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillStyle = '#FFF8EB';
      ctx.fillText(ib.label, ib.rect.x + ib.rect.w * 0.5, ib.rect.y + ib.rect.h * 0.52);
    }

    // 4-Stat Gauge Strip directly below HUD (Freshness / Reputation / Energy)
    var sr = layout.statsRect;
    var gap = 5;
    var sw = (sr.w - gap * 2) / 3;
    var gauges = [
      { label: '鲜度', val: Math.round(st.freshness), color: st.freshness < 35 ? '#E74C3C' : '#2ECC71', warn: st.freshness < 35 },
      { label: '口碑', val: Math.round(st.reputation), color: st.reputation < 35 ? '#E74C3C' : '#F6C265', warn: st.reputation < 35 },
      { label: '精力', val: Math.round(st.energy), color: st.energy < 28 ? '#E74C3C' : '#5BC0EB', warn: st.energy < 28 }
    ];
    for (var g = 0; g < 3; g++) {
      var gg = gauges[g];
      var gx = sr.x + g * (sw + gap);
      rrect(ctx, gx, sr.y, sw, sr.h, 9);
      ctx.fillStyle = gg.warn ? 'rgba(160,30,20,0.82)' : 'rgba(32,17,9,0.86)';
      ctx.fill();
      ctx.strokeStyle = gg.warn ? '#FF7B7B' : 'rgba(216,141,52,0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Bar track inside pill
      var bx = gx + 34;
      var bw = sw - 64;
      var by = sr.y + 9;
      rrect(ctx, bx, by, bw, 8, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      rrect(ctx, bx, by, Math.max(4, bw * (Math.max(0, Math.min(100, gg.val)) / 100)), 8, 4);
      ctx.fillStyle = gg.color;
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.font = 'bold 10px ' + FONT;
      ctx.fillStyle = '#F7DEC0';
      ctx.fillText(gg.label, gx + 7, sr.y + sr.h * 0.52);

      ctx.textAlign = 'right';
      ctx.fillStyle = gg.warn ? '#FFB0A8' : '#FFF8EB';
      ctx.fillText(String(gg.val), gx + sw - 6, sr.y + sr.h * 0.52);
    }
  }

  // 5-Tier Architectural Shopfront Renderer
  function drawShopFront(ctx, layout, st) {
    var sr = layout.shopRect;
    var tier = st.save.shopTier || 1;
    var tierCfg = AIGCUtils.Game.getTierConfig(tier);

    ctx.save();
    rrect(ctx, sr.x, sr.y, sr.w, sr.h, 15);
    ctx.clip();

    // Check optional res/art/shop-tier-X override
    var extShop = AIGCUtils.ArtSlots ? AIGCUtils.ArtSlots.get(tierCfg.artKey) : null;
    if (extShop) {
      ctx.drawImage(extShop, sr.x, sr.y, sr.w, sr.h);
    } else {
      // Rich 5-Tier Procedural Architecture
      var wallGrad = ctx.createLinearGradient(sr.x, sr.y, sr.x, sr.y + sr.h);
      if (tier === 1) {
        wallGrad.addColorStop(0, '#3D2B24');
        wallGrad.addColorStop(1, '#261710');
      } else if (tier === 2) {
        wallGrad.addColorStop(0, '#5A2D1E');
        wallGrad.addColorStop(1, '#2E160D');
      } else if (tier === 3) {
        wallGrad.addColorStop(0, '#6B381B');
        wallGrad.addColorStop(1, '#331A0C');
      } else if (tier === 4) {
        wallGrad.addColorStop(0, '#7D291C');
        wallGrad.addColorStop(1, '#36150B');
      } else {
        wallGrad.addColorStop(0, '#8E3818');
        wallGrad.addColorStop(0.55, '#59230E');
        wallGrad.addColorStop(1, '#2E1208');
      }
      ctx.fillStyle = wallGrad;
      ctx.fillRect(sr.x, sr.y, sr.w, sr.h);

      // Tier 3-5 warm open-kitchen illuminated window glow
      if (tier >= 3) {
        var winW = sr.w - 36;
        var winH = sr.h * 0.44;
        rrect(ctx, sr.x + 18, sr.y + 34, winW, winH, 8);
        var wGlow = ctx.createLinearGradient(0, sr.y + 34, 0, sr.y + 34 + winH);
        wGlow.addColorStop(0, tier === 5 ? '#FFE599' : '#F7C266');
        wGlow.addColorStop(1, '#C96D24');
        ctx.fillStyle = wGlow;
        ctx.fill();
        ctx.strokeStyle = tier >= 4 ? '#FFD95A' : '#5E341A';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Silhouette of double steamers inside open kitchen
        ctx.fillStyle = 'rgba(72,34,14,0.34)';
        ctx.fillRect(sr.x + 34, sr.y + 44, 34, winH - 14);
        ctx.fillRect(sr.x + sr.w - 68, sr.y + 44, 34, winH - 14);
      }

      // Tier 4 & 5 vermilion pillars & golden trim
      if (tier >= 4) {
        ctx.fillStyle = '#B8291E';
        ctx.fillRect(sr.x + 4, sr.y + 24, 12, sr.h - 24);
        ctx.fillRect(sr.x + sr.w - 16, sr.y + 24, 12, sr.h - 24);
        ctx.fillStyle = '#FFD95A';
        ctx.fillRect(sr.x + 15, sr.y + 24, 2.5, sr.h - 24);
        ctx.fillRect(sr.x + sr.w - 17.5, sr.y + 24, 2.5, sr.h - 24);
      }

      // Tier-specific roof / awning
      if (tier === 1) {
        // Humble street pushcart bulb, wooden posts, city dawn skyline & iron cart frame
        ctx.fillStyle = 'rgba(20,24,46,0.45)';
        ctx.fillRect(sr.x + 12, sr.y + 42, 36, sr.h - 62);
        ctx.fillRect(sr.x + 56, sr.y + 54, 28, sr.h - 74);
        ctx.fillRect(sr.x + sr.w - 86, sr.y + 46, 34, sr.h - 66);
        ctx.fillRect(sr.x + sr.w - 44, sr.y + 38, 30, sr.h - 58);
        // Wooden canopy poles
        ctx.fillStyle = '#6E472B';
        ctx.fillRect(sr.x + 10, sr.y + 18, 6, sr.h - 38);
        ctx.fillRect(sr.x + sr.w - 16, sr.y + 18, 6, sr.h - 38);
        ctx.fillStyle = '#593B28';
        ctx.fillRect(sr.x, sr.y, sr.w, 22);
        // Warm tungsten bulb glow + filament bulb
        var bulb = ctx.createRadialGradient(sr.x + sr.w * 0.5, sr.y + 34, 3, sr.x + sr.w * 0.5, sr.y + 34, 62);
        bulb.addColorStop(0, 'rgba(255,238,150,0.88)');
        bulb.addColorStop(0.5, 'rgba(255,190,80,0.28)');
        bulb.addColorStop(1, 'rgba(255,180,70,0)');
        ctx.fillStyle = bulb;
        ctx.beginPath();
        ctx.arc(sr.x + sr.w * 0.5, sr.y + 34, 62, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF5B8';
        ctx.beginPath();
        ctx.arc(sr.x + sr.w * 0.5, sr.y + 32, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (tier === 2) {
        // Red & cream scalloped awning + twin lanterns
        var stripes = 10;
        var stw = sr.w / stripes;
        for (var i = 0; i < stripes; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#C83E2B' : '#FFF3DC';
          ctx.fillRect(sr.x + i * stw, sr.y, stw + 0.5, 22);
          ctx.beginPath();
          ctx.arc(sr.x + i * stw + stw * 0.5, sr.y + 22, stw * 0.5, 0, Math.PI);
          ctx.fill();
        }
      } else {
        // Traditional upturned eaves (Tier 3 green-grey tile, Tier 4 red-gold, Tier 5 double gilded eaves!)
        ctx.fillStyle = tier === 3 ? '#3A4A58' : (tier === 4 ? '#9E2218' : '#D98E16');
        ctx.beginPath();
        ctx.moveTo(sr.x, sr.y + 26);
        ctx.lineTo(sr.x + 16, sr.y + 6);
        ctx.lineTo(sr.x + sr.w - 16, sr.y + 6);
        ctx.lineTo(sr.x + sr.w, sr.y + 26);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFD95A';
        ctx.lineWidth = tier === 5 ? 2.5 : 1.5;
        ctx.stroke();

        // Hanging warm red lanterns
        var lCount = tier === 5 ? 4 : 2;
        for (var l = 0; l < lCount; l++) {
          var lx = lCount === 2
            ? (l === 0 ? sr.x + 28 : sr.x + sr.w - 28)
            : (sr.x + 26 + l * ((sr.w - 52) / 3));
          var sway = Math.sin(st.clockTime * 2.4 + l) * 2;
          ctx.fillStyle = '#D63222';
          ctx.beginPath();
          ctx.ellipse(lx + sway, sr.y + 34, 8, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFD95A';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      // Signboard plaque
      var signW = Math.min(200, sr.w * 0.56);
      var signX = sr.x + (sr.w - signW) * 0.5;
      rrect(ctx, signX, sr.y + 5, signW, 24, 7);
      ctx.fillStyle = tier >= 4 ? '#2E1108' : '#3B2112';
      ctx.fill();
      ctx.strokeStyle = tier >= 4 ? '#FFD95A' : '#D88D34';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillStyle = tier === 5 ? '#FFE066' : '#FFF4DC';
      ctx.fillText(tierCfg.signText, sr.x + sr.w * 0.5, sr.y + 17.5, signW - 10);

      // Wooden counter deck at bottom
      ctx.fillStyle = tier >= 4 ? '#5D3118' : '#4A2815';
      ctx.fillRect(sr.x, sr.y + sr.h - 22, sr.w, 22);
      ctx.fillStyle = '#C98A42';
      ctx.fillRect(sr.x, sr.y + sr.h - 22, sr.w, 3);
    }

    // Rising translucent ambient steam plumes
    ctx.strokeStyle = 'rgba(255,248,235,0.22)';
    ctx.lineWidth = 3;
    for (var stm = 0; stm < 3; stm++) {
      var stx = sr.x + sr.w * (0.22 + stm * 0.28);
      var phase = (st.clockTime * 0.9 + stm * 0.7) % 1;
      var sty = sr.y + sr.h - 24 - phase * 42;
      ctx.beginPath();
      ctx.moveTo(stx, sty + 14);
      ctx.quadraticCurveTo(stx + Math.sin(st.clockTime * 3 + stm) * 6, sty + 4, stx - 2, sty - 8);
      ctx.stroke();
    }

    // Draw 3 Customer Queue Slots
    for (var c = 0; c < 3; c++) {
      var cust = st.customers[c];
      if (!cust) continue;
      var slot = layout.customerSlots[c];
      var pop = Math.min(1, cust.enterAnim);
      var yOff = (1 - pop) * 18;

      ctx.save();
      ctx.translate(0, yOff);

      // Order Bubble (top of slot)
      var bubH = 40;
      var bubY = slot.y + 2;
      rrect(ctx, slot.x + 2, bubY, slot.w - 4, bubH, 10);
      ctx.fillStyle = cust.redFace ? '#FFF0EE' : '#FFF9EC';
      ctx.fill();
      ctx.strokeStyle = cust.redFace ? '#E74C3C' : '#D88D34';
      ctx.lineWidth = cust.redFace ? 2.2 : 1.6;
      ctx.stroke();

      var items = cust.items;
      var stepX = (slot.w - 14) / Math.max(1, items.length);
      for (var k = 0; k < items.length; k++) {
        var ix = slot.x + 7 + stepX * (k + 0.5);
        var iy = bubY + bubH * 0.5;
        if (items[k].served) {
          ctx.fillStyle = '#2ECC71';
          ctx.beginPath();
          ctx.arc(ix, iy, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFF';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ix - 4, iy);
          ctx.lineTo(ix - 1, iy + 3);
          ctx.lineTo(ix + 4.5, iy - 3.5);
          ctx.stroke();
        } else {
          drawDishIcon(ctx, items[k].dishId, ix, iy, items.length >= 3 ? 0.68 : 0.82);
        }
      }

      // Customer Character Avatar below bubble
      var avY = bubY + bubH + 24;
      var avR = 16;
      // Shoulders
      ctx.fillStyle = cust.tpl.shirt;
      ctx.beginPath();
      ctx.ellipse(slot.cx, avY + 18, 20, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Face (turns visibly flushed red when redFace!)
      ctx.fillStyle = cust.redFace ? '#E87461' : cust.tpl.skin;
      ctx.beginPath();
      ctx.arc(slot.cx, avY, avR, 0, Math.PI * 2);
      ctx.fill();
      // Hair / Hat
      ctx.fillStyle = cust.tpl.hat === 'hardhat' ? '#FFD23F' : (cust.tpl.hat === 'helmet' ? '#F4B41A' : cust.tpl.hair);
      ctx.beginPath();
      ctx.arc(slot.cx, avY - 3, avR + 1, Math.PI, Math.PI * 2);
      ctx.fill();
      // Eyes
      ctx.fillStyle = '#24160E';
      ctx.beginPath();
      ctx.arc(slot.cx - 5, avY, 2, 0, Math.PI * 2);
      ctx.arc(slot.cx + 5, avY, 2, 0, Math.PI * 2);
      ctx.fill();

      // Red-Face Rage Warning Tag
      if (cust.redFace) {
        rrect(ctx, slot.cx - 24, avY - 24, 48, 15, 7);
        ctx.fillStyle = '#E74C3C';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 9px ' + FONT;
        ctx.fillStyle = '#FFF';
        ctx.fillText('红温催单!', slot.cx, avY - 16.5);
      }

      // Patience Progress Bar at counter edge
      var pr = Math.max(0, Math.min(1, cust.patience / cust.maxPatience));
      var barY = slot.y + slot.h - 10;
      rrect(ctx, slot.x + 8, barY, slot.w - 16, 7, 3.5);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fill();
      rrect(ctx, slot.x + 8, barY, Math.max(4, (slot.w - 16) * pr), 7, 3.5);
      ctx.fillStyle = pr > 0.5 ? '#2ECC71' : (pr > 0.32 ? '#F6C265' : '#E74C3C');
      ctx.fill();

      ctx.restore();
    }

    // Rush Banner Overlay inside Shopfront
    if (st.rushBannerTimer > 0) {
      rrect(ctx, sr.x + 18, sr.y + sr.h * 0.42, sr.w - 36, 30, 15);
      ctx.fillStyle = 'rgba(196,42,26,0.94)';
      ctx.fill();
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillStyle = '#FFFDF5';
      ctx.fillText('07:30 极致早高峰 · 守住口碑防红温!', sr.x + sr.w * 0.5, sr.y + sr.h * 0.42 + 15.5);
    }

    ctx.restore();
    rrect(ctx, sr.x, sr.y, sr.w, sr.h, 15);
    ctx.strokeStyle = tier >= 4 ? '#FFD95A' : '#B87638';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawRushBar(ctx, layout, st) {
    var rr = layout.rushRect;
    rrect(ctx, rr.x, rr.y, rr.w, rr.h, 11);
    ctx.fillStyle = 'rgba(34,17,9,0.9)';
    ctx.fill();
    ctx.strokeStyle = st.feverTimer > 0 ? '#FFD95A' : '#9E612B';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Fever charge bar
    var pct = Math.max(0, Math.min(1, st.feverCharge / 100));
    var bx = rr.x + 8;
    var bw = rr.w - 16;
    var by = rr.y + rr.h - 11;
    rrect(ctx, bx, by, bw, 6, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    if (pct > 0) {
      rrect(ctx, bx, by, Math.max(6, bw * pct), 6, 3);
      ctx.fillStyle = st.feverTimer > 0 ? '#FFD95A' : '#F39C12';
      ctx.fill();
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillStyle = st.feverTimer > 0 ? '#FFE066' : '#F7D8AA';
    var leftMsg = st.feverTimer > 0
      ? ('早高峰暴走金币雨 ' + st.feverTimer.toFixed(1) + 's (营收×2)')
      : ('连击 x' + st.combo + ' · 暴走蓄能 ' + Math.round(st.feverCharge) + '%');
    ctx.fillText(leftMsg, rr.x + 10, rr.y + 13);

    // Right status badges
    var rightTxt = '';
    if (st.speedAuntieTimer > 0) rightTxt += '大姨' + Math.ceil(st.speedAuntieTimer) + 's ';
    if (st.goldSteamerActive) rightTxt += '金蒸箱×2 ';
    if (!rightTxt) {
      rightTxt = st.freshness >= 75 ? '头锅鲜香+15%' : (st.reputation >= 80 ? '口碑爆棚+12%' : st.dayCfg.title);
    }
    ctx.textAlign = 'right';
    ctx.font = 'bold 10px ' + FONT;
    ctx.fillStyle = (st.speedAuntieTimer > 0 || st.goldSteamerActive) ? '#8CFFBA' : '#F6C265';
    ctx.fillText(rightTxt, rr.x + rr.w - 10, rr.y + 13, rr.w * 0.48);
  }

  function drawStations(ctx, layout, st) {
    for (var i = 0; i < layout.stations.length; i++) {
      var rect = layout.stations[i];
      var station = st.stations[i];
      var d = station.dish;
      var inGolden = station.mode === 'cooking' && station.progress >= d.goldenStart && station.progress <= d.goldenEnd;
      var isBurnt = station.mode === 'burnt';

      // Elastic squash & stretch
      var sx = 1 + station.squash * 0.06;
      var sy = 1 - station.squash * 0.06;

      ctx.save();
      ctx.translate(rect.cx, rect.cy);
      ctx.scale(sx, sy);
      ctx.translate(-rect.cx, -rect.cy);

      rrect(ctx, rect.x, rect.y, rect.w, rect.h, 15);
      var grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
      if (isBurnt) {
        grad.addColorStop(0, '#4A2420');
        grad.addColorStop(1, '#26100E');
      } else if (inGolden) {
        grad.addColorStop(0, '#6B3D12');
        grad.addColorStop(1, '#3B1E08');
      } else {
        grad.addColorStop(0, '#462614');
        grad.addColorStop(1, '#29150B');
      }
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = isBurnt ? '#E74C3C' : (inGolden ? '#FFE066' : (station.stock > 0 ? '#2ECC71' : '#9E612B'));
      ctx.lineWidth = (inGolden || station.stock > 0) ? 2.6 : 1.6;
      ctx.stroke();

      // Station header & price
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillStyle = '#FFF5E1';
      ctx.fillText(d.stationTitle, rect.x + 10, rect.y + 16);

      // Stock badge
      if (station.stock > 0) {
        rrect(ctx, rect.x + rect.w - 50, rect.y + 7, 42, 18, 9);
        ctx.fillStyle = '#2ECC71';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.font = 'bold 10px ' + FONT;
        ctx.fillStyle = '#0D2918';
        ctx.fillText('备餐x' + station.stock, rect.x + rect.w - 29, rect.y + 16.5);
      } else {
        ctx.textAlign = 'right';
        ctx.font = 'bold 10px ' + FONT;
        ctx.fillStyle = '#F6C265';
        ctx.fillText('+' + d.price, rect.x + rect.w - 10, rect.y + 16);
      }

      // Station visual appliance + dish
      var dishY = rect.y + rect.h * 0.49;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(rect.cx, dishY + 12, 34, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isBurnt) {
        ctx.fillStyle = '#2B2220';
        ctx.beginPath();
        ctx.arc(rect.cx, dishY, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.font = 'bold 11px ' + FONT;
        ctx.fillStyle = '#FF8A80';
        ctx.fillText('炸焦了! 点我清理', rect.cx, dishY + 24);
      } else {
        var pulseScale = inGolden ? (1.16 + Math.sin(station.goldenPulse) * 0.08) : (station.stock > 0 ? 1.12 : 1.0);
        drawDishIcon(ctx, d.id, rect.cx, dishY, pulseScale);
      }

      // Progress & Golden Crisp Window Bar
      var barX = rect.x + 10;
      var barW = rect.w - 20;
      var barY = rect.y + rect.h - 26;
      rrect(ctx, barX, barY, barW, 8, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fill();

      // Golden zone highlight band for fry/griddle
      if (d.burnLimit < 10) {
        var gx1 = barX + barW * (d.goldenStart / d.burnLimit);
        var gx2 = barX + barW * (d.goldenEnd / d.burnLimit);
        ctx.fillStyle = 'rgba(255,217,90,0.45)';
        ctx.fillRect(gx1, barY, gx2 - gx1, 8);
      }

      if (station.mode === 'cooking') {
        var maxP = d.burnLimit < 10 ? d.burnLimit : 1.0;
        var ratio = Math.min(1, station.progress / maxP);
        rrect(ctx, barX, barY, Math.max(4, barW * ratio), 8, 4);
        ctx.fillStyle = inGolden ? '#FFE066' : (station.progress > d.goldenEnd ? '#E74C3C' : '#E89B2D');
        ctx.fill();
      }

      // Action Prompt at bottom
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 11px ' + FONT;
      var hint = isBurnt ? '点击清理' : (station.stock > 0 ? '点此极速上餐!' : (inGolden ? d.readyHint : (station.mode === 'cooking' ? '连点旺火提速' : d.actionHint)));
      ctx.fillStyle = inGolden ? '#FFE066' : (station.stock > 0 ? '#8CFFBA' : '#EED1A8');
      ctx.fillText(hint, rect.cx, rect.y + rect.h - 10);

      // Gentle Day 1 first-order pulse cue (zero blocking!)
      if (st.guideStep === 1 && (station.stock > 0 || inGolden)) {
        var glow = 0.45 + 0.45 * Math.sin(st.clockTime * 7);
        rrect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 14);
        ctx.strokeStyle = 'rgba(255,230,102,' + glow.toFixed(2) + ')';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  function drawBottomDock(ctx, layout, st) {
    var labels = {
      upgrade: { top: '扩店升级', sub: '设备/休整', fill: '#3A6B5C', border: '#74E3B0' },
      speed_auntie: { top: '▶ 手速大姨', sub: st.speedAuntieTimer > 0 ? (Math.ceil(st.speedAuntieTimer) + 's') : '顶班60秒', fill: '#8B3E1F', border: '#F6C265' },
      gold_steamer: { top: '▶ 黄金蒸箱', sub: st.goldSteamerActive ? '已启用×2' : '速价翻倍', fill: '#8B5A18', border: '#FFE066' },
      group_order: { top: '▶ 工地现结', sub: st.save.bankRevenue < 80 ? '资金救场!' : ('+' + st.dayCfg.groupReward), fill: '#A83222', border: '#FFD95A' }
    };

    for (var i = 0; i < layout.dockButtons.length; i++) {
      var db = layout.dockButtons[i];
      var cfg = labels[db.id];
      rrect(ctx, db.x, db.y, db.w, db.h, 12);
      ctx.fillStyle = cfg.fill;
      ctx.fill();
      ctx.strokeStyle = cfg.border;
      ctx.lineWidth = (db.id === 'group_order' && st.save.bankRevenue < 80) ? 2.4 : 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 11px ' + FONT;
      ctx.fillStyle = '#FFFDF5';
      ctx.fillText(cfg.top, db.x + db.w * 0.5, db.y + db.h * 0.35, db.w - 6);

      ctx.font = 'bold 10px ' + FONT;
      ctx.fillStyle = '#FFE4A3';
      ctx.fillText(cfg.sub, db.x + db.w * 0.5, db.y + db.h * 0.72, db.w - 6);
    }
  }

  function drawEffects(ctx, st) {
    // Particles
    for (var i = 0; i < st.particles.length; i++) {
      var p = st.particles[i];
      var alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.kind === 'steam' ? (1 + p.life) : alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Flying Dishes
    for (var d = 0; d < st.flyingDishes.length; d++) {
      var fd = st.flyingDishes[d];
      var t = Math.max(0, Math.min(1, fd.t));
      var x = lerp(fd.sx, fd.tx, t);
      var y = lerp(fd.sy, fd.ty, t) - Math.sin(t * Math.PI) * 34;
      drawDishIcon(ctx, fd.dishId, x, y, 0.9);
    }

    // Flying Coins
    for (var c = 0; c < st.flyingCoins.length; c++) {
      var fc = st.flyingCoins[c];
      if (fc.t < 0) continue;
      var ct = Math.min(1, fc.t);
      var cx = lerp(fc.sx, fc.tx, ct);
      var cy = lerp(fc.sy, fc.ty, ct) - Math.sin(ct * Math.PI) * 42;
      drawCoinIcon(ctx, cx, cy, 8);
    }

    // Floating Golden Texts
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var f = 0; f < st.floatTexts.length; f++) {
      var ft = st.floatTexts[f];
      var fa = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = fa;
      ctx.font = 'bold ' + ft.size + 'px ' + FONT;
      drawOutlinedText(ctx, ft.text, ft.x, ft.y, ft.color, '#2B1206', 3.5);
      ctx.restore();
    }

    // Tier Up Celebration Banner
    if (st.tierBanner) {
      var w = AIGCUtils.Layout.w || 414;
      rrect(ctx, w * 0.5 - 126, 200, 252, 46, 23);
      ctx.fillStyle = 'rgba(196,46,24,0.95)';
      ctx.fill();
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.font = 'bold 14px ' + FONT;
      ctx.fillStyle = '#FFE066';
      ctx.fillText('店铺晋升 ' + st.tierBanner.tier + ' 阶!', w * 0.5, 215);
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillStyle = '#FFFDF5';
      ctx.fillText(st.tierBanner.name, w * 0.5, 234);
    }
  }

  function drawToast(ctx, w, h) {
    if (!AIGCUtils.Platform) return;
    var msg = AIGCUtils.Platform.getToast();
    if (!msg) return;
    ctx.save();
    ctx.font = 'bold 12px ' + FONT;
    var tw = Math.min(w - 36, ctx.measureText(msg).width + 28);
    var tx = (w - tw) * 0.5;
    var ty = h - 48;
    rrect(ctx, tx, ty, tw, 32, 16);
    ctx.fillStyle = 'rgba(24,12,6,0.94)';
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF7E4';
    ctx.fillText(msg, w * 0.5, ty + 16.5, tw - 16);
    ctx.restore();
  }

  function renderFrame(gl) {
    var now = AIGCUtils._now();
    var dt = _lastMs ? (now - _lastMs) * 0.001 : 0.016;
    _lastMs = now;

    if (AIGCUtils.Game) AIGCUtils.Game.update(dt);

    var w = AIGCUtils.Layout.w || 414;
    var h = AIGCUtils.Layout.h || 896;
    var physW = window.canvas.width || Math.round(w);
    var physH = window.canvas.height || Math.round(h);
    if (!ensureGl(gl) || !ensureOffscreen(physW, physH)) return;

    var ctx = _offCtx;
    ctx.setTransform(physW / w, 0, 0, physH / h, 0, 0);

    var st = AIGCUtils.Game.getState();
    _hitRects = {};

    if (st.mode === 'splash') {
      M.drawSplashScreen(ctx, w, h, drawDishIcon);
    } else {
      var layout = AIGCUtils.GameLayout.compute(w, h, AIGCUtils.Layout.safeTop || 0);
      _hitRects.layout = layout;

      ctx.save();
      if (st.shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * st.shakeAmp * 2, (Math.random() - 0.5) * st.shakeAmp * 2);
      }
      drawDawnBackground(ctx, w, h, st);
      drawHud(ctx, layout, st);
      drawShopFront(ctx, layout, st);
      drawRushBar(ctx, layout, st);
      drawStations(ctx, layout, st);
      drawBottomDock(ctx, layout, st);
      drawEffects(ctx, st);
      ctx.restore();

      var rp = AIGCUtils.Platform ? AIGCUtils.Platform.getRewardPreview() : null;
      if (rp) {
        M.drawRewardPreviewModal(ctx, w, h, layout, rp, _hitRects);
      } else if (st.mode === 'story_choice') {
        M.drawStoryChoiceModal(ctx, w, h, layout, st, _hitRects);
      } else if (st.mode === 'event_result') {
        M.drawEventResultModal(ctx, w, h, layout, st, _hitRects);
      } else if (st.mode === 'boss_intro') {
        M.drawBossIntroModal(ctx, w, h, layout, st, _hitRects);
      } else if (st.mode === 'upgrade') {
        M.drawUpgradeModal(ctx, w, h, layout, st, _hitRects);
      } else if (st.mode === 'codex') {
        M.drawCodexModal(ctx, w, h, layout, st, _hitRects);
      } else if (st.mode === 'group_event') {
        M.drawGroupEventModal(ctx, w, h, layout, st, _hitRects);
      } else if (st.mode === 'settlement') {
        M.drawSettlementModal(ctx, w, h, layout, st, _hitRects);
      } else if (st.mode === 'ending') {
        M.drawEndingReportModal(ctx, w, h, layout, st, _hitRects);
      } else if (st.mode === 'paused') {
        M.drawPauseModal(ctx, w, h, layout, st, _hitRects);
      }
      drawToast(ctx, w, h);
    }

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
      if (gl.__yhzcpHooked) return true;
      var origClear = gl.clear.bind(gl);
      var rendering = false;
      var hookedClear = function (mask) {
        origClear(mask);
        if (mask !== gl.COLOR_BUFFER_BIT || rendering) return;
        rendering = true;
        try { renderFrame(gl); } finally { rendering = false; }
      };
      try { gl.clear = hookedClear; } catch (e) {}
      gl.__yhzcpHooked = true;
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
    getHitRects: function () { return _hitRects; }
  };

  AIGCUtils.Game.init();
  installMainClearHook();
})();
