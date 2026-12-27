(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _offCanvas = null;
  var _offCtx = null;
  var _glProg = null;
  var _glTex = null;
  var _glBuf = null;
  var _lastTimeMs = 0;
  var _modalRects = {};

  var FONT_FAMILY = '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif';

  function rrect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    if (rad < 0) rad = 0;
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function formatMoney(v) {
    var n = Math.round(v || 0);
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
      var test = cur + ch;
      if (ctx.measureText(test).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (maxLines && lines.length >= maxLines) break;
      } else {
        cur = test;
      }
    }
    if (cur && (!maxLines || lines.length < maxLines)) {
      lines.push(cur);
    }
    return lines;
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines) {
    var lines = wrapLines(ctx, text, maxW, maxLines);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * lineH);
    }
    return lines.length;
  }

  function ensureGlResources(gl) {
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
      if (_offCanvas) {
        _offCtx = _offCanvas.getContext('2d');
      }
    }
    if (!_offCanvas || !_offCtx) return false;
    if (_offCanvas.width !== physW || _offCanvas.height !== physH) {
      _offCanvas.width = physW;
      _offCanvas.height = physH;
    }
    return true;
  }

  function drawPillButton(ctx, rect, label, subLabel, styleObj, bounceAmt) {
    var b = bounceAmt || 0;
    var sx = 1 + Math.sin(b * Math.PI) * 0.06;
    var sy = 1 - Math.sin(b * Math.PI) * 0.06;
    var cx = rect.x + rect.w * 0.5;
    var cy = rect.y + rect.h * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.translate(-cx, -cy);

    ctx.fillStyle = 'rgba(18, 4, 2, 0.45)';
    rrect(ctx, rect.x, rect.y + 3, rect.w, rect.h, styleObj.r || 11);
    ctx.fill();

    var g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    g.addColorStop(0, styleObj.top);
    g.addColorStop(1, styleObj.bot);
    ctx.fillStyle = g;
    rrect(ctx, rect.x, rect.y, rect.w, rect.h, styleObj.r || 11);
    ctx.fill();

    ctx.strokeStyle = styleObj.border || 'rgba(255, 232, 166, 0.65)';
    ctx.lineWidth = styleObj.borderWidth || 1.4;
    rrect(ctx, rect.x + 0.7, rect.y + 0.7, rect.w - 1.4, rect.h - 1.4, styleObj.r || 11);
    ctx.stroke();

    ctx.fillStyle = styleObj.text || '#FFF7E6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (subLabel) {
      ctx.font = 'bold ' + (styleObj.fontSize || 12) + 'px ' + FONT_FAMILY;
      ctx.fillText(label, cx, cy - 7, rect.w - 10);
      ctx.font = '600 10px ' + FONT_FAMILY;
      ctx.fillStyle = styleObj.subText || 'rgba(255, 245, 222, 0.85)';
      ctx.fillText(subLabel, cx, cy + 9, rect.w - 10);
    } else {
      ctx.font = 'bold ' + (styleObj.fontSize || 13) + 'px ' + FONT_FAMILY;
      ctx.fillText(label, cx, cy, rect.w - 10);
    }
    ctx.restore();
  }

  // =========================================================================
  // Procedural Character Emotion Portrait Badge (with res/art/ hot-swap)
  // =========================================================================
  function drawCharacterPortrait(ctx, cx, cy, r, charId, emotion) {
    var chars = AIGCUtils.IndustryData.CHARACTERS;
    var ch = (charId && chars[charId]) ? chars[charId] : chars.chen_bo;
    var emo = emotion || 'happy';

    ctx.save();
    // Outer ring colored by emotion
    var ringColor = '#FFD85E';
    if (emo === 'angry') ringColor = '#FF6B57';
    else if (emo === 'worried' || emo === 'shocked') ringColor = '#F5A623';
    else if (emo === 'smug') ringColor = '#B388FF';
    else if (emo === 'happy') ringColor = '#5CE6A8';

    ctx.beginPath();
    ctx.arc(cx, cy, r + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = ringColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Optional external portrait hot-swap
    var drewImg = AIGCUtils.ArtLoader &&
      AIGCUtils.ArtLoader.drawOrFallback(ctx, 'portrait_' + ch.id, cx - r, cy - r, r * 2, r * 2, null);

    if (!drewImg) {
      var bg = ctx.createRadialGradient(cx, cy - r * 0.25, 2, cx, cy, r);
      bg.addColorStop(0, '#5A2218');
      bg.addColorStop(1, '#240B08');
      ctx.fillStyle = bg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Shoulders / Shirt
      ctx.fillStyle = ch.shirt || '#2F6F5E';
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.92, r * 0.78, r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();

      // Collar
      ctx.fillStyle = 'rgba(255,245,222,0.85)';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.2, cy + r * 0.42);
      ctx.lineTo(cx, cy + r * 0.62);
      ctx.lineTo(cx + r * 0.2, cy + r * 0.42);
      ctx.closePath();
      ctx.fill();

      // Head
      ctx.fillStyle = ch.skin || '#F3C8A4';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.05, r * 0.46, 0, Math.PI * 2);
      ctx.fill();

      // Hair / Hat
      ctx.fillStyle = ch.hair || '#332520';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.14, r * 0.47, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();

      if (ch.hat === 'straw') {
        ctx.fillStyle = '#E0B25A';
        ctx.beginPath();
        ctx.ellipse(cx, cy - r * 0.42, r * 0.68, r * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.44, r * 0.34, Math.PI, Math.PI * 2);
        ctx.fill();
      } else if (ch.hat === 'cap') {
        ctx.fillStyle = '#2B5B8C';
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.25, r * 0.44, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - r * 0.45, cy - r * 0.28, r * 0.98, r * 0.1);
      } else if (ch.hat === 'curlers') {
        ctx.fillStyle = '#D9538F';
        ctx.beginPath();
        ctx.arc(cx - r * 0.32, cy - r * 0.42, r * 0.13, 0, Math.PI * 2);
        ctx.arc(cx, cy - r * 0.50, r * 0.13, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.32, cy - r * 0.42, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eyebrows driven by emotion
      ctx.strokeStyle = ch.hair === '#DCDCDC' ? '#A8A8A8' : '#2C1B14';
      ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.lineCap = 'round';
      if (emo === 'angry' || emo === 'strict') {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.28, cy - r * 0.22);
        ctx.lineTo(cx - r * 0.08, cy - r * 0.14);
        ctx.moveTo(cx + r * 0.28, cy - r * 0.22);
        ctx.lineTo(cx + r * 0.08, cy - r * 0.14);
        ctx.stroke();
      } else if (emo === 'worried' || emo === 'shocked') {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.28, cy - r * 0.16);
        ctx.lineTo(cx - r * 0.08, cy - r * 0.24);
        ctx.moveTo(cx + r * 0.28, cy - r * 0.16);
        ctx.lineTo(cx + r * 0.08, cy - r * 0.24);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.26, cy - r * 0.19);
        ctx.lineTo(cx - r * 0.09, cy - r * 0.21);
        ctx.moveTo(cx + r * 0.09, cy - r * 0.21);
        ctx.lineTo(cx + r * 0.26, cy - r * 0.19);
        ctx.stroke();
      }

      // Eyes
      ctx.fillStyle = '#24140E';
      if (emo === 'happy') {
        ctx.strokeStyle = '#24140E';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx - r * 0.17, cy - r * 0.05, r * 0.08, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + r * 0.17, cy - r * 0.05, r * 0.08, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else if (emo === 'shocked') {
        ctx.beginPath();
        ctx.arc(cx - r * 0.17, cy - r * 0.06, r * 0.075, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.17, cy - r * 0.06, r * 0.075, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(cx - r * 0.17, cy - r * 0.06, r * 0.055, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.17, cy - r * 0.06, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glasses
      if (ch.glasses) {
        ctx.strokeStyle = '#3B2820';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(cx - r * 0.30, cy - r * 0.14, r * 0.24, r * 0.16);
        ctx.strokeRect(cx + r * 0.06, cy - r * 0.14, r * 0.24, r * 0.16);
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.06, cy - r * 0.06);
        ctx.lineTo(cx + r * 0.06, cy - r * 0.06);
        ctx.stroke();
      }

      // Beard
      if (ch.beard) {
        ctx.fillStyle = ch.hair || '#CFCFCF';
        ctx.beginPath();
        ctx.arc(cx, cy + r * 0.24, r * 0.24, 0, Math.PI);
        ctx.fill();
      }

      // Mouth driven by emotion
      ctx.strokeStyle = '#6E221A';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (emo === 'happy') {
        ctx.arc(cx, cy + r * 0.10, r * 0.15, 0.15 * Math.PI, 0.85 * Math.PI);
      } else if (emo === 'angry' || emo === 'worried') {
        ctx.arc(cx, cy + r * 0.26, r * 0.14, 1.15 * Math.PI, 1.85 * Math.PI);
      } else if (emo === 'shocked') {
        ctx.arc(cx, cy + r * 0.18, r * 0.09, 0, Math.PI * 2);
      } else if (emo === 'smug') {
        ctx.moveTo(cx - r * 0.12, cy + r * 0.18);
        ctx.quadraticCurveTo(cx + r * 0.05, cy + r * 0.22, cx + r * 0.18, cy + r * 0.10);
      } else {
        ctx.moveTo(cx - r * 0.14, cy + r * 0.16);
        ctx.lineTo(cx + r * 0.14, cy + r * 0.16);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // 5-Tier Shop Architecture Backdrop (with dynamic flames, lanterns, queues)
  // =========================================================================
  function drawShopBackdrop(ctx, L, st) {
    var w = L.w;
    var h = L.h;
    var tier = st.shopTier;
    var tierInfo = AIGCUtils.Game.getTierInfo(tier);

    var bg = ctx.createLinearGradient(0, 0, 0, h);
    if (tier === 1) {
      bg.addColorStop(0, '#2B0D0A');
      bg.addColorStop(0.5, '#411710');
      bg.addColorStop(1, '#1A0705');
    } else if (tier === 2) {
      bg.addColorStop(0, '#360D0B');
      bg.addColorStop(0.45, '#541910');
      bg.addColorStop(1, '#200806');
    } else if (tier === 3) {
      bg.addColorStop(0, '#3D1009');
      bg.addColorStop(0.42, '#69210D');
      bg.addColorStop(1, '#220704');
    } else if (tier === 4) {
      bg.addColorStop(0, '#23171C');
      bg.addColorStop(0.38, '#4E1D15');
      bg.addColorStop(0.75, '#2E0F0B');
      bg.addColorStop(1, '#180605');
    } else {
      bg.addColorStop(0, '#103025');
      bg.addColorStop(0.35, '#4A120E');
      bg.addColorStop(0.75, '#330B08');
      bg.addColorStop(1, '#190504');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Optional external shop_tier_1..5 hot-swap
    var drewImg = AIGCUtils.ArtLoader &&
      AIGCUtils.ArtLoader.drawOrFallback(ctx, 'shop_tier_' + tier, 0, 0, w, h, null);

    if (!drewImg) {
      ctx.save();
      // Wall architectural texture per tier
      if (tier === 1) {
        ctx.strokeStyle = 'rgba(255, 210, 140, 0.06)';
        ctx.lineWidth = 1;
        for (var gx = 0; gx < w; gx += 26) {
          ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, L.board.y); ctx.stroke();
        }
        for (var gy = 0; gy < L.board.y; gy += 26) {
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
        }
      } else if (tier === 2) {
        // Hong Kong red brick lines
        ctx.strokeStyle = 'rgba(255, 160, 100, 0.08)';
        for (var by = 28; by < L.board.y; by += 18) {
          ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(w, by); ctx.stroke();
        }
      } else if (tier === 3) {
        // Glowing Lychee-wood charcoal oven radiance in background
        var firePulse = 0.5 + 0.5 * Math.sin(st.time * 5.2);
        var fg = ctx.createRadialGradient(w * 0.5, L.showcase.y + 40, 8, w * 0.5, L.showcase.y + 40, w * 0.55);
        fg.addColorStop(0, 'rgba(255, 130, 32, ' + (0.24 + firePulse * 0.08) + ')');
        fg.addColorStop(1, 'rgba(255, 80, 10, 0)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, 40, w, L.board.y);
      } else if (tier === 4) {
        // Xiguan Manchurian colored stained glass top band
        var panes = ['#1FA87B', '#F5A623', '#CC2420', '#2E5B88'];
        var pw = w / 8;
        for (var pi = 0; pi < 8; pi++) {
          ctx.fillStyle = panes[pi % panes.length];
          ctx.globalAlpha = 0.14;
          ctx.fillRect(pi * pw + 2, 34, pw - 4, 38);
        }
        ctx.globalAlpha = 1;
      } else {
        // Tier 5 Imperial Jade Lattice + Crimson Gold Pillars
        ctx.strokeStyle = 'rgba(31, 168, 123, 0.18)';
        ctx.lineWidth = 1.2;
        for (var jx = 0; jx < w; jx += 32) {
          ctx.beginPath(); ctx.moveTo(jx, 32); ctx.lineTo(jx, L.board.y); ctx.stroke();
        }
        ctx.fillStyle = '#6E110E';
        ctx.fillRect(0, 32, 10, L.board.y);
        ctx.fillRect(w - 10, 32, 10, L.board.y);
        ctx.fillStyle = '#FFD85E';
        ctx.fillRect(9, 32, 2, L.board.y);
        ctx.fillRect(w - 11, 32, 2, L.board.y);
      }

      // Top decorative eaves (strictly non-interactive, sits above topY)
      var headerH = Math.min(L.topY - 10, 94);
      if (tier === 1) {
        for (var sx = 0; sx < w + 24; sx += 24) {
          ctx.fillStyle = (Math.floor(sx / 24) % 2 === 0) ? '#1B5E48' : '#E8D5B5';
          ctx.fillRect(sx, 0, 24, 24);
        }
      } else if (tier === 2) {
        var g2 = ctx.createLinearGradient(0, 0, 0, 32);
        g2.addColorStop(0, '#8C1511'); g2.addColorStop(1, '#3D0908');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, w, 32);
        ctx.strokeStyle = '#FFD85E'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 31); ctx.lineTo(w, 31); ctx.stroke();
      } else if (tier === 3) {
        var g3 = ctx.createLinearGradient(0, 0, 0, 36);
        g3.addColorStop(0, '#6B1F0E'); g3.addColorStop(1, '#2D0A05');
        ctx.fillStyle = g3; ctx.fillRect(0, 0, w, 36);
        ctx.fillStyle = '#F5A623';
        for (var bx = 14; bx < w; bx += 24) {
          ctx.beginPath(); ctx.arc(bx, 29, 3, 0, Math.PI * 2); ctx.fill();
        }
      } else if (tier === 4) {
        var g4 = ctx.createLinearGradient(0, 0, 0, 36);
        g4.addColorStop(0, '#30232E'); g4.addColorStop(1, '#1A1118');
        ctx.fillStyle = g4; ctx.fillRect(0, 0, w, 36);
        ctx.strokeStyle = '#DFAA68'; ctx.lineWidth = 2;
        ctx.strokeRect(4, 3, w - 8, 30);
      } else {
        var g5 = ctx.createLinearGradient(0, 0, 0, 38);
        g5.addColorStop(0, '#0E4B37'); g5.addColorStop(1, '#1B2D25');
        ctx.fillStyle = g5; ctx.fillRect(0, 0, w, 38);
        ctx.strokeStyle = '#FFD85E'; ctx.lineWidth = 2.4;
        ctx.strokeRect(5, 3, w - 10, 32);
      }

      // Hanging palace lanterns on Tier 3..5 (shifted away from right capsule)
      if (tier >= 3) {
        var lxList = tier >= 5 ? [28, 72, w * 0.56] : [30, w * 0.55];
        for (var li = 0; li < lxList.length; li++) {
          var lx = lxList[li];
          var sway = Math.sin(st.time * 2.1 + li) * 2.5;
          ctx.strokeStyle = '#FFD85E';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(lx, 34); ctx.lineTo(lx + sway, 50); ctx.stroke();
          ctx.fillStyle = tier >= 5 ? '#E52B20' : '#D9531E';
          ctx.beginPath(); ctx.ellipse(lx + sway, 60, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FFD85E'; ctx.lineWidth = 1.2; ctx.stroke();
        }
      }

      // Signboard plaque (left-aligned to leave space for top-right Kwai capsule)
      var plaqueW = Math.min(206, w * 0.54);
      var plaqueH = 34;
      var plaqueX = Math.max(14, (w - plaqueW) * 0.30);
      var plaqueY = Math.max(30, headerH - plaqueH - 6);
      var pg = ctx.createLinearGradient(plaqueX, plaqueY, plaqueX, plaqueY + plaqueH);
      pg.addColorStop(0, tier >= 5 ? '#156A4E' : (tier === 4 ? '#4F281A' : '#9E1A16'));
      pg.addColorStop(1, tier >= 5 ? '#0B3E2D' : '#5E0C0A');
      ctx.fillStyle = pg;
      rrect(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 8);
      ctx.fill();
      ctx.strokeStyle = '#FFD85E';
      ctx.lineWidth = 2;
      rrect(ctx, plaqueX + 1, plaqueY + 1, plaqueW - 2, plaqueH - 2, 7);
      ctx.stroke();

      ctx.fillStyle = '#FFD85E';
      ctx.font = 'bold 14px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tierInfo.signTitle + ' · ' + tier + '阶', plaqueX + plaqueW * 0.5, plaqueY + plaqueH * 0.5, plaqueW - 14);
      ctx.restore();
    }
  }

  // =========================================================================
  // Top HUD Row 1 + 4-Dimension Status Strip Row 2 (y >= max(safeTop+64, 108))
  // =========================================================================
  function drawTopHud(ctx, L, st) {
    var hud = L.hud;
    var sb = L.statsBar;

    // 1) Cash Pill
    ctx.save();
    ctx.fillStyle = 'rgba(28, 9, 6, 0.88)';
    rrect(ctx, hud.cashBox.x, hud.cashBox.y, hud.cashBox.w, hud.cashBox.h, 11);
    ctx.fill();
    ctx.strokeStyle = '#F5A623';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    var coinX = hud.cashBox.x + 17;
    var coinY = hud.cashBox.y + hud.cashBox.h * 0.5;
    ctx.fillStyle = '#FFD85E';
    ctx.beginPath(); ctx.arc(coinX, coinY, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7A3508';
    ctx.font = 'bold 11px ' + FONT_FAMILY;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('¥', coinX, coinY + 0.5);

    ctx.fillStyle = '#FFE7A6';
    ctx.font = 'bold 15px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.fillText(formatMoney(st.cash), coinX + 15, coinY - 4, hud.cashBox.w - 36);
    ctx.fillStyle = '#E2BE96';
    ctx.font = '600 9px ' + FONT_FAMILY;
    ctx.fillText('总营 ¥' + formatMoney(st.totalRevenue), coinX + 15, coinY + 10, hud.cashBox.w - 36);

    // 2) Day & Progress Pill
    ctx.fillStyle = 'rgba(28, 9, 6, 0.88)';
    rrect(ctx, hud.dayBox.x, hud.dayBox.y, hud.dayBox.w, hud.dayBox.h, 11);
    ctx.fill();
    var isExamDay = (st.dayIndex % 5 === 0);
    ctx.strokeStyle = isExamDay ? '#FF7043' : 'rgba(255, 216, 94, 0.5)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = isExamDay ? '#FFD85E' : '#FFF5DE';
    ctx.font = 'bold 11px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.fillText(
      'D' + st.dayIndex + '/25' + (isExamDay ? '★考' : ''),
      hud.dayBox.x + hud.dayBox.w * 0.5,
      hud.dayBox.y + 13,
      hud.dayBox.w - 8
    );

    // Progress bar inside Day pill
    var pbX = hud.dayBox.x + 8;
    var pbY = hud.dayBox.y + 24;
    var pbW = hud.dayBox.w - 16;
    var pbH = 7;
    var prog = Math.min(1, st.ordersDone / Math.max(1, st.dayOrdersTarget));
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rrect(ctx, pbX, pbY, pbW, pbH, 4); ctx.fill();
    ctx.fillStyle = '#1FA87B';
    rrect(ctx, pbX, pbY, Math.max(4, pbW * prog), pbH, 4); ctx.fill();

    // 3) Codex, Mute, Pause icon buttons
    var btns = [
      { rect: hud.codexBtn, label: '鉴', sub: '', bg: '#2B4C6F' },
      { rect: hud.muteBtn, label: st.muted ? '静' : '音', sub: '', bg: '#4E1D14' },
      { rect: hud.pauseBtn, label: '≡', sub: '', bg: '#4E1D14' }
    ];
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      ctx.fillStyle = b.bg;
      rrect(ctx, b.rect.x, b.rect.y, b.rect.w, b.rect.h, 9);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFF5DE';
      ctx.font = 'bold 14px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.rect.x + b.rect.w * 0.5, b.rect.y + b.rect.h * 0.5);
    }

    // 4) Row 2: 4-Dimension Status Strip
    var stats = [
      {
        rect: sb.freshBox,
        label: '鲜度',
        val: Math.round(st.freshness),
        pct: st.freshness / 100,
        color: st.freshness < 30 ? '#FF6B57' : (st.freshness >= 70 ? '#5CE6A8' : '#F5A623'),
        hint: '+'
      },
      {
        rect: sb.repBox,
        label: '口碑',
        val: Math.round(st.reputation),
        pct: st.reputation / 100,
        color: st.reputation < 25 ? '#FF6B57' : '#FFD85E',
        hint: ''
      },
      {
        rect: sb.energyBox,
        label: '精力',
        val: Math.round(st.energy),
        pct: st.energy / 100,
        color: st.energy < 25 ? '#FF6B57' : '#58D3F7',
        hint: '茶'
      },
      {
        rect: sb.conscienceBox,
        label: st.conscience >= 65 ? '足秤' : (st.conscience < 35 ? '偏门' : '本分'),
        val: Math.round(st.conscience),
        pct: st.conscience / 100,
        color: st.conscience >= 65 ? '#5CE6A8' : (st.conscience < 35 ? '#FF6B57' : '#E2BE96'),
        hint: ''
      }
    ];

    for (var j = 0; j < stats.length; j++) {
      var s = stats[j];
      ctx.fillStyle = 'rgba(24, 8, 5, 0.84)';
      rrect(ctx, s.rect.x, s.rect.y, s.rect.w, s.rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 216, 130, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#FFE7C2';
      ctx.font = 'bold 10px ' + FONT_FAMILY;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.label, s.rect.x + 6, s.rect.y + 10);

      ctx.fillStyle = s.color;
      ctx.textAlign = 'right';
      ctx.fillText(s.val + (s.hint ? ' ' + s.hint : ''), s.rect.x + s.rect.w - 6, s.rect.y + 10);

      var barX = s.rect.x + 6;
      var barY = s.rect.y + 21;
      var barW = s.rect.w - 12;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      rrect(ctx, barX, barY, barW, 4, 2); ctx.fill();
      ctx.fillStyle = s.color;
      rrect(ctx, barX, barY, Math.max(3, barW * Math.max(0, Math.min(1, s.pct))), 4, 2); ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // Showcase Window (Hanging Roast Meats, Rising Steam, Queue, Customer)
  // =========================================================================
  function drawShowcaseAndCustomer(ctx, L, st) {
    var sc = L.showcase;
    var tier = st.shopTier;
    var tierInfo = AIGCUtils.Game.getTierInfo(tier);

    ctx.save();
    // Glass showcase box
    var sg = ctx.createLinearGradient(sc.x, sc.y, sc.x, sc.y + sc.h);
    sg.addColorStop(0, 'rgba(65, 22, 12, 0.90)');
    sg.addColorStop(1, 'rgba(32, 10, 6, 0.94)');
    ctx.fillStyle = sg;
    rrect(ctx, sc.x, sc.y, sc.w, sc.h, 14);
    ctx.fill();
    ctx.strokeStyle = tier >= 4 ? '#FFD85E' : (tier >= 2 ? '#DFAA68' : 'rgba(255, 220, 150, 0.42)');
    ctx.lineWidth = tier >= 3 ? 2 : 1.3;
    ctx.stroke();

    // Warm tungsten light cones
    var lampCount = Math.min(4, tier + 1);
    for (var i = 0; i < lampCount; i++) {
      var lx = sc.x + sc.w * ((i + 0.5) / lampCount);
      var lg = ctx.createRadialGradient(lx, sc.y + 8, 2, lx, sc.y + 38, 66);
      lg.addColorStop(0, 'rgba(255, 232, 150, 0.28)');
      lg.addColorStop(1, 'rgba(255, 190, 80, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(sc.x + 2, sc.y + 2, sc.w - 4, sc.h * 0.65);
    }

    // Steel meat rail
    ctx.strokeStyle = '#C9D2DC';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sc.x + 12, sc.railY);
    ctx.lineTo(sc.x + sc.w - 12, sc.railY);
    ctx.stroke();

    // Hanging glistening roast meats (count grows with tier!)
    var hangCount = Math.min(7, 3 + tier);
    var hangColors = ['#B23212', '#DF6416', '#9B260A', '#D97B1E', '#C44714', '#A52312', '#B35316'];
    for (var m = 0; m < hangCount; m++) {
      var mx = sc.x + 24 + ((sc.w - 48) / Math.max(1, hangCount - 1)) * m;
      var sway = Math.sin(st.time * 1.9 + m * 1.1) * 1.8;
      ctx.strokeStyle = '#D8E0E8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx, sc.railY);
      ctx.lineTo(mx + sway, sc.railY + 12);
      ctx.stroke();

      ctx.fillStyle = hangColors[m % hangColors.length];
      ctx.beginPath();
      ctx.ellipse(mx + sway, sc.railY + 30, 11, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 234, 170, 0.36)';
      ctx.beginPath();
      ctx.ellipse(mx + sway - 3, sc.railY + 24, 3.5, 8, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rising aromatic steam wisps
    for (var sm = 0; sm < 5; sm++) {
      var phase = (st.time * 0.45 + sm * 0.21) % 1;
      var sx = sc.x + 36 + sm * ((sc.w - 72) / 4) + Math.sin(st.time * 2 + sm) * 6;
      var sy = sc.counterY - 8 - phase * 42;
      ctx.fillStyle = 'rgba(255, 240, 210, ' + ((1 - phase) * 0.16).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, 5 + phase * 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle queued customer silhouettes on right counter background
    var qCount = tierInfo.queueCount || 2;
    ctx.fillStyle = 'rgba(255, 224, 176, 0.12)';
    for (var q = 0; q < qCount; q++) {
      var qx = sc.x + sc.w - 22 - q * 16;
      var qy = sc.counterY - 12 + Math.sin(st.time * 3 + q) * 1.2;
      ctx.beginPath(); ctx.arc(qx, qy - 10, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(qx, qy + 3, 8, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
    }

    // Active story buff badges on upper-left of showcase
    var tagX = sc.x + 10;
    var tagY = sc.y + 6;
    if (st.storyFlags.chen_secret_recipe) {
      ctx.fillStyle = 'rgba(31, 168, 123, 0.9)';
      rrect(ctx, tagX, tagY, 92, 18, 9); ctx.fill();
      ctx.fillStyle = '#FFF7E6';
      ctx.font = 'bold 9px ' + FONT_FAMILY;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('陈伯秘方 +30%', tagX + 46, tagY + 9);
      tagX += 98;
    }
    if (st.storyFlags.black_goose_contract) {
      ctx.fillStyle = 'rgba(218, 114, 24, 0.92)';
      rrect(ctx, tagX, tagY, 74, 18, 9); ctx.fill();
      ctx.fillStyle = '#FFF7E6';
      ctx.font = 'bold 9px ' + FONT_FAMILY;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('黑棕鹅直供', tagX + 37, tagY + 9);
    }

    // Non-blocking VIP big-order ribbon on upper-right
    if (st.vipAvailable) {
      var vb = L.vipBanner;
      var pulse = 1 + Math.sin(st.time * 6) * 0.03;
      ctx.save();
      ctx.translate(vb.x + vb.w * 0.5, vb.y + vb.h * 0.5);
      ctx.scale(pulse, pulse);
      ctx.translate(-(vb.x + vb.w * 0.5), -(vb.y + vb.h * 0.5));
      drawPillButton(ctx, vb, '▶ 礼盒鹅单', '5倍暴赚', {
        top: '#F5A623',
        bot: '#C95A0C',
        border: '#FFF0B8',
        text: '#2B0D06',
        subText: '#3E1406',
        fontSize: 11,
        r: 10
      }, 0);
      ctx.restore();
    }

    // Counter ledge divider
    ctx.fillStyle = '#6E3B1D';
    ctx.fillRect(sc.x + 2, sc.counterY, sc.w - 4, 6);

    // Current Customer Portrait & Order Speech Bubble
    var o = st.order;
    if (o && o.customer) {
      var cust = L.customer;
      var enterOff = st.customerEnterAnim * 24;
      var cx = cust.x + cust.r - enterOff;
      var cy = cust.y + cust.r;

      drawCharacterPortrait(ctx, cx, cy, cust.r, o.customer.charId || 'chen_bo', o.phase === 'sliced' ? 'happy' : 'strict');

      // Speech bubble
      var bx = cust.bubbleX;
      var by = cust.bubbleY;
      var bw = cust.bubbleW;
      var bh = cust.bubbleH;
      ctx.fillStyle = o.isVip ? '#FFF2C6' : '#FFF8EA';
      rrect(ctx, bx, by, bw, bh, 12);
      ctx.fill();
      ctx.strokeStyle = o.isVip ? '#F5A623' : '#BD8244';
      ctx.lineWidth = o.isVip ? 2.2 : 1.4;
      ctx.stroke();

      // Customer name & tag
      ctx.fillStyle = '#8C2A10';
      ctx.font = 'bold 11px ' + FONT_FAMILY;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(o.customer.name + ' · ' + o.customer.tag, bx + 10, by + 6, bw - 88);

      // Cut note pill on right of bubble header
      ctx.fillStyle = '#B23212';
      ctx.font = 'bold 10px ' + FONT_FAMILY;
      ctx.textAlign = 'right';
      ctx.fillText(o.meat.cutNote || o.meat.name, bx + bw - 10, by + 7);

      // Order text (bold target weight!)
      ctx.fillStyle = '#2A120A';
      ctx.font = 'bold 13px ' + FONT_FAMILY;
      ctx.textAlign = 'left';
      ctx.fillText(o.speech, bx + 10, by + 26, bw - 20);
    }
    ctx.restore();
  }

  // =========================================================================
  // Elmwood Cutting Board, Glossy Roast Meat & Tactile Slice Interaction
  // =========================================================================
  function drawMeatHalf(ctx, meat, x, y, w, h, side) {
    if (w < 4) return;
    ctx.save();
    ctx.beginPath();
    rrect(ctx, x, y, w, h, side === 'whole' ? 16 : 8);
    ctx.clip();

    var mg = ctx.createLinearGradient(x, y, x, y + h);
    mg.addColorStop(0, meat.skinTop);
    mg.addColorStop(0.55, meat.skinMid);
    mg.addColorStop(1, meat.skinBot);
    ctx.fillStyle = mg;
    ctx.fillRect(x, y, w, h);

    // Specular glaze highlight along upper ridge
    ctx.fillStyle = meat.glaze;
    ctx.globalAlpha = 0.42;
    rrect(ctx, x + 6, y + 6, Math.max(4, w - 12), Math.max(6, h * 0.2), 6);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Crispy pork sesame crackling dots OR char siu grill stripes
    if (meat.crispDots) {
      ctx.fillStyle = 'rgba(255, 240, 180, 0.48)';
      for (var dx = x + 10; dx < x + w - 8; dx += 12) {
        for (var dy = y + 10; dy < y + h * 0.45; dy += 9) {
          ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      ctx.strokeStyle = 'rgba(60, 10, 4, 0.36)';
      ctx.lineWidth = 3;
      for (var gx = x + 16; gx < x + w - 10; gx += 22) {
        ctx.beginPath();
        ctx.moveTo(gx, y + 4);
        ctx.lineTo(gx - 8, y + h - 4);
        ctx.stroke();
      }
    }

    // Marbled fat/meat cross-section edge when sliced
    if (side === 'left') {
      ctx.fillStyle = meat.meatInner;
      ctx.fillRect(x + w - 7, y + 4, 7, h - 8);
      ctx.fillStyle = meat.fatColor;
      ctx.fillRect(x + w - 7, y + h * 0.35, 7, h * 0.18);
    } else if (side === 'right') {
      ctx.fillStyle = meat.meatInner;
      ctx.fillRect(x, y + 4, 7, h - 8);
      ctx.fillStyle = meat.fatColor;
      ctx.fillRect(x, y + h * 0.35, 7, h * 0.18);
    }

    ctx.restore();
    ctx.strokeStyle = 'rgba(42, 12, 5, 0.65)';
    ctx.lineWidth = 1.6;
    rrect(ctx, x, y, w, h, side === 'whole' ? 16 : 8);
    ctx.stroke();
  }

  function drawCuttingBoard(ctx, L, st) {
    var b = L.board;
    var m = L.meat;
    var o = st.order;

    ctx.save();
    // Elmwood chopping board shadow & body
    ctx.fillStyle = 'rgba(12, 3, 2, 0.55)';
    rrect(ctx, b.x, b.y + 5, b.w, b.h, 18);
    ctx.fill();

    var bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    bg.addColorStop(0, '#DFAA68');
    bg.addColorStop(0.5, '#C48A4B');
    bg.addColorStop(1, '#8F5829');
    ctx.fillStyle = bg;
    rrect(ctx, b.x, b.y, b.w, b.h, 18);
    ctx.fill();

    // Subtle wood grain rings
    ctx.strokeStyle = 'rgba(92, 48, 18, 0.18)';
    ctx.lineWidth = 1.4;
    for (var r = 1; r <= 4; r++) {
      ctx.beginPath();
      ctx.ellipse(b.x + b.w * 0.5, b.y + b.h * 0.48, b.w * (0.16 * r), b.h * (0.11 * r), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#5B3214';
    ctx.lineWidth = 2.6;
    rrect(ctx, b.x + 1.3, b.y + 1.3, b.w - 2.6, b.h - 2.6, 17);
    ctx.stroke();

    // Board top info bar: total meat weight + combo pill + active buffs
    if (o) {
      ctx.fillStyle = 'rgba(42, 18, 10, 0.80)';
      rrect(ctx, b.x + 12, b.y + 10, 148, 24, 12);
      ctx.fill();
      ctx.fillStyle = '#FFE7A6';
      ctx.font = 'bold 11px ' + FONT_FAMILY;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('整块 ' + o.meat.totalWeight.toFixed(1) + '两 · 目标 ' + o.targetWeight.toFixed(2) + '两', b.x + 86, b.y + 22);

      if (st.combo >= 2) {
        ctx.fillStyle = '#CC2420';
        rrect(ctx, b.x + b.w - 106, b.y + 10, 94, 24, 12);
        ctx.fill();
        ctx.strokeStyle = '#FFD85E'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#FFD85E';
        ctx.font = 'bold 11px ' + FONT_FAMILY;
        ctx.fillText('连斩 ×' + st.combo, b.x + b.w - 59, b.y + 22);
      } else if (st.goldenKnifeTimer > 0) {
        ctx.fillStyle = '#B8720C';
        rrect(ctx, b.x + b.w - 122, b.y + 10, 110, 24, 12);
        ctx.fill();
        ctx.fillStyle = '#FFF7E6';
        ctx.font = 'bold 10px ' + FONT_FAMILY;
        ctx.fillText('黄金标尺 ' + Math.ceil(st.goldenKnifeTimer) + 's', b.x + b.w - 67, b.y + 22);
      } else if (st.masterChefTimer > 0) {
        ctx.fillStyle = '#147A58';
        rrect(ctx, b.x + b.w - 122, b.y + 10, 110, 24, 12);
        ctx.fill();
        ctx.fillStyle = '#FFF7E6';
        ctx.font = 'bold 10px ' + FONT_FAMILY;
        ctx.fillText('金牌代班 ' + Math.ceil(st.masterChefTimer) + 's', b.x + b.w - 67, b.y + 22);
      }

      // Meat rendering (whole vs split)
      if (o.phase === 'aim') {
        var drewSprite = AIGCUtils.ArtLoader &&
          AIGCUtils.ArtLoader.drawOrFallback(ctx, o.meat.artKey, m.x, m.y, m.w, m.h, null);
        if (!drewSprite) {
          drawMeatHalf(ctx, o.meat, m.x, m.y, m.w, m.h, 'whole');
        }

        // Ruler ticks along bottom of meat
        ctx.strokeStyle = 'rgba(42, 18, 10, 0.45)';
        ctx.lineWidth = 1;
        var totalTicks = Math.round(o.meat.totalWeight * 2);
        for (var tk = 1; tk < totalTicks; tk++) {
          var tx = m.x + m.w * (tk / totalTicks);
          var tall = (tk % 2 === 0);
          ctx.beginPath();
          ctx.moveTo(tx, m.y + m.h + 4);
          ctx.lineTo(tx, m.y + m.h + (tall ? 13 : 8));
          ctx.stroke();
        }

        // Golden Precise Knife target guide line
        if (st.goldenKnifeTimer > 0) {
          var gx = m.x + m.w * o.targetRatio;
          ctx.strokeStyle = '#FFD85E';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(gx, m.y - 16);
          ctx.lineTo(gx, m.y + m.h + 16);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Active aiming cut line & weight preview
        var activeRatio = st.isAiming ? st.aimRatio : 0.5;
        var ax = m.x + m.w * activeRatio;
        ctx.strokeStyle = st.isAiming ? '#FFF5B8' : 'rgba(255, 245, 210, 0.55)';
        ctx.lineWidth = st.isAiming ? 3 : 2;
        ctx.setLineDash(st.isAiming ? [] : [5, 5]);
        ctx.beginPath();
        ctx.moveTo(ax, m.y - 14);
        ctx.lineTo(ax, m.y + m.h + 14);
        ctx.stroke();
        ctx.setLineDash([]);

        // Live weight pill below meat
        var estW = (activeRatio * o.meat.totalWeight).toFixed(2);
        ctx.fillStyle = 'rgba(36, 12, 7, 0.88)';
        rrect(ctx, m.x + m.w * 0.5 - 88, m.y + m.h + 18, 176, 26, 13);
        ctx.fill();
        ctx.fillStyle = '#FFD85E';
        ctx.font = 'bold 12px ' + FONT_FAMILY;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(
          st.isAiming ? ('松手一刀斩下：约 ' + estW + ' 两') : '按住砧板左右瞄准 · 松手一刀斩！',
          m.x + m.w * 0.5,
          m.y + m.h + 31
        );
      } else {
        // Sliced or pouring phase: split halves apart
        var sep = o.splitSep * 14;
        var leftW = Math.max(12, Math.round(m.w * o.cutRatio));
        var rightW = Math.max(12, m.w - leftW);
        drawMeatHalf(ctx, o.meat, m.x - sep, m.y, leftW, m.h, 'left');
        drawMeatHalf(ctx, o.meat, m.x + leftW + sep, m.y, rightW, m.h, 'right');

        // Glossy amber gravy drizzle overlay during pouring
        if (o.phase === 'pouring') {
          var pProg = 1 - o.gravyAnim;
          ctx.fillStyle = 'rgba(245, 166, 35, ' + (0.45 * (1 - pProg * 0.4)).toFixed(2) + ')';
          rrect(ctx, m.x - sep, m.y + 4, leftW, m.h - 8, 8);
          ctx.fill();
        }

        // Blade slash flash
        if (o.bladeAnim > 0) {
          var cutX = m.x + leftW;
          ctx.strokeStyle = 'rgba(255, 245, 180, ' + o.bladeAnim.toFixed(2) + ')';
          ctx.lineWidth = 5 * o.bladeAnim;
          ctx.beginPath();
          ctx.moveTo(cutX, m.y - 24);
          ctx.lineTo(cutX, m.y + m.h + 24);
          ctx.stroke();
        }

        // Precision readout pill
        ctx.fillStyle = 'rgba(36, 12, 7, 0.90)';
        rrect(ctx, m.x + m.w * 0.5 - 110, m.y + m.h + 10, 220, 24, 12);
        ctx.fill();
        ctx.fillStyle = o.gradeColor;
        ctx.font = 'bold 12px ' + FONT_FAMILY;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(
          '实斩 ' + o.actualWeight.toFixed(2) + '两 (差' + o.errorWeight.toFixed(2) + ') · ' + o.grade,
          m.x + m.w * 0.5,
          m.y + m.h + 22,
          208
        );

        // Pour Gravy & Serve Button
        if (o.phase === 'sliced') {
          drawPillButton(ctx, L.pourBtn, '浇灵魂卤汁出餐  +¥' + o.earnedAmount, '', {
            top: '#E86A17',
            bot: '#A8260E',
            border: '#FFD85E',
            text: '#FFF8E8',
            fontSize: 15,
            r: 14
          }, st.btnBounce.pour || 0);
        }
      }
    }

    // Swipe trail
    if (st.swipeTrail.length > 1) {
      ctx.strokeStyle = 'rgba(255, 240, 170, 0.72)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(st.swipeTrail[0].x, st.swipeTrail[0].y);
      for (var t = 1; t < st.swipeTrail.length; t++) {
        ctx.lineTo(st.swipeTrail[t].x, st.swipeTrail[t].y);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================================
  // Bottom Dock (strictly above h - 68)
  // =========================================================================
  function drawBottomDock(ctx, L, st) {
    var d = L.dock;
    var gLabel = st.goldenKnifeTimer > 0 ? ('标尺 ' + Math.ceil(st.goldenKnifeTimer) + 's') : '▶ 黄金标尺';
    drawPillButton(ctx, d.goldenBtn, gLabel, '刀刀双倍赏', {
      top: st.goldenKnifeTimer > 0 ? '#1F8A62' : '#D98614',
      bot: st.goldenKnifeTimer > 0 ? '#11583E' : '#9E4B0A',
      border: '#FFE599',
      text: '#FFF8E6',
      fontSize: 12,
      r: 12
    }, st.btnBounce.golden || 0);

    var canAfford = AIGCUtils.Game.canAffordAnyUpgrade();
    drawPillButton(ctx, d.upgradeBtn, '扩店 / 备货', st.shopTier + '阶 · 鲜货凉茶', {
      top: '#B52B19',
      bot: '#78140C',
      border: canAfford ? '#FFD85E' : 'rgba(255,216,130,0.45)',
      text: '#FFF8E6',
      fontSize: 12,
      r: 12
    }, st.btnBounce.upgrade || 0);

    if (canAfford) {
      ctx.fillStyle = '#FFD85E';
      ctx.beginPath();
      ctx.arc(d.upgradeBtn.x + d.upgradeBtn.w - 9, d.upgradeBtn.y + 9, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    var cLabel = st.masterChefTimer > 0 ? ('代班 ' + Math.ceil(st.masterChefTimer) + 's') : '▶ 请金牌师傅';
    drawPillButton(ctx, d.chefBtn, cLabel, '自动斩料省力', {
      top: st.masterChefTimer > 0 ? '#1F8A62' : '#26699C',
      bot: st.masterChefTimer > 0 ? '#11583E' : '#164369',
      border: '#B8E4FF',
      text: '#FFF8E6',
      fontSize: 12,
      r: 12
    }, st.btnBounce.chef || 0);
  }

  // =========================================================================
  // Particles, Flying Coins, Floating Texts, Upgrade Banner & Toast
  // =========================================================================
  function drawEffects(ctx, L, st) {
    ctx.save();
    for (var p = 0; p < st.particles.length; p++) {
      var pt = st.particles[p];
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (var c = 0; c < st.flyingCoins.length; c++) {
      var fc = st.flyingCoins[c];
      if (fc.t < 0 || fc.t > 1) continue;
      var u = fc.t;
      var omt = 1 - u;
      var x = omt * omt * fc.sx + 2 * omt * u * fc.cx + u * u * fc.tx;
      var y = omt * omt * fc.sy + 2 * omt * u * fc.cy + u * u * fc.ty;
      ctx.fillStyle = '#FFD85E';
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9E5408'; ctx.lineWidth = 1.4; ctx.stroke();
    }

    for (var f = 0; f < st.floats.length; f++) {
      var fl = st.floats[f];
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life / (fl.maxLife * 0.45)));
      ctx.font = 'bold ' + Math.round(16 * fl.scale) + 'px ' + FONT_FAMILY;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(26, 7, 4, 0.88)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;

    // Shop Tier Upgrade celebratory banner
    if (st.upgradeBannerTimer > 0) {
      var bw = Math.min(320, L.w - 32);
      var bx = (L.w - bw) * 0.5;
      var by = L.showcase.y + 10;
      ctx.fillStyle = 'rgba(155, 24, 16, 0.96)';
      rrect(ctx, bx, by, bw, 56, 14); ctx.fill();
      ctx.strokeStyle = '#FFD85E'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#FFD85E';
      ctx.font = 'bold 15px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.fillText(st.upgradeBannerText, L.w * 0.5, by + 20, bw - 16);
      ctx.fillStyle = '#FFF5DE';
      ctx.font = '600 11px ' + FONT_FAMILY;
      ctx.fillText(st.upgradeBannerSub, L.w * 0.5, by + 40, bw - 16);
    }

    // Toast notification pill
    if (st.toastTimer > 0 && st.toastText) {
      var tw = Math.min(L.w - 28, 336);
      var tx = (L.w - tw) * 0.5;
      var ty = L.dock.y - 40;
      ctx.fillStyle = 'rgba(24, 9, 6, 0.92)';
      rrect(ctx, tx, ty, tw, 30, 15); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 216, 94, 0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#FFE7A6';
      ctx.font = '600 11px ' + FONT_FAMILY;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(st.toastText, L.w * 0.5, ty + 15, tw - 18);
    }
    ctx.restore();
  }

  // =========================================================================
  // Modal Overlay Helper
  // =========================================================================
  function drawModalBackdrop(ctx, L) {
    ctx.fillStyle = 'rgba(12, 4, 3, 0.78)';
    ctx.fillRect(0, 0, L.w, L.h);
  }

  function drawModalPanel(ctx, x, y, w, h, borderColor) {
    var g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#3C140E');
    g.addColorStop(1, '#210A07');
    ctx.fillStyle = g;
    rrect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = borderColor || '#F5A623';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // =========================================================================
  // 1) Story Arc / Industry Event Modal (Portrait + Emotion + Preview Tags)
  // =========================================================================
  function drawStoryEventModal(ctx, L, st) {
    var ev = st.activeEvent;
    if (!ev) return;
    _modalRects = {};
    drawModalBackdrop(ctx, L);

    var pw = Math.min(352, L.w - 22);
    var px = (L.w - pw) * 0.5;

    ctx.save();
    ctx.font = '600 12px ' + FONT_FAMILY;
    var descLines = wrapLines(ctx, ev.desc, pw - 32, 6);
    var descH = descLines.length * 18;
    var choiceCount = ev.choices ? ev.choices.length : 0;
    var choiceH = 56;
    var choiceGap = 10;
    var ph = 114 + descH + 18 + choiceCount * (choiceH + choiceGap) + 12;
    var maxH = L.bottomLimit - L.topY;
    if (ph > maxH) ph = maxH;
    var py = Math.max(L.topY + 4, (L.topY + L.bottomLimit - ph) * 0.5);

    drawModalPanel(ctx, px, py, pw, ph, ev.isStoryArc ? '#FFD85E' : '#DF8C38');

    // Arc / Event Header Badge
    ctx.fillStyle = ev.isStoryArc ? '#9E1A16' : '#5E2C12';
    rrect(ctx, px + 14, py + 12, pw - 28, 24, 10); ctx.fill();
    ctx.strokeStyle = ev.isStoryArc ? '#FFD85E' : '#DFAA68'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 11px ' + FONT_FAMILY;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var badgeTxt = ev.isStoryArc
      ? (ev.arcName + ' · 第' + ev.act + '幕（D' + ev.day + '）')
      : ('广式烧腊行业事件 · D' + ev.day);
    ctx.fillText(badgeTxt, px + pw * 0.5, py + 24, pw - 40);

    // Character Portrait + Title
    var chars = AIGCUtils.IndustryData.CHARACTERS;
    var chObj = chars[ev.charId] || chars.chen_bo;
    drawCharacterPortrait(ctx, px + 44, py + 72, 26, ev.charId, ev.emotion);

    ctx.fillStyle = '#FFE7A6';
    ctx.font = 'bold 15px ' + FONT_FAMILY;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(ev.title, px + 80, py + 50, pw - 96);

    ctx.fillStyle = '#E2BE96';
    ctx.font = '600 11px ' + FONT_FAMILY;
    ctx.fillText(chObj.name + ' · ' + chObj.role, px + 80, py + 74, pw - 96);

    // Story description box
    var dy = py + 108;
    ctx.fillStyle = 'rgba(18, 6, 4, 0.55)';
    rrect(ctx, px + 12, dy - 4, pw - 24, descH + 14, 10); ctx.fill();
    ctx.fillStyle = '#FFF5DE';
    ctx.font = '600 12px ' + FONT_FAMILY;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    for (var i = 0; i < descLines.length; i++) {
      ctx.fillText(descLines[i], px + 20, dy + 4 + i * 18);
    }

    // Choice buttons with causal preview tags
    var cy = dy + descH + 20;
    for (var c = 0; c < choiceCount; c++) {
      var ch = ev.choices[c];
      var rect = { x: px + 14, y: cy + c * (choiceH + choiceGap), w: pw - 28, h: choiceH };
      _modalRects['story_choice_' + c] = rect;
      drawPillButton(ctx, rect, ch.label, ch.preview, {
        top: c === 0 ? '#B52B19' : '#3C2820',
        bot: c === 0 ? '#78140C' : '#261712',
        border: c === 0 ? '#FFD85E' : '#C99B66',
        text: '#FFF8EA',
        subText: c === 0 ? '#FFE599' : '#D9C0A3',
        fontSize: 12,
        r: 12
      }, 0);
    }
    ctx.restore();
  }

  // =========================================================================
  // 2) Every-5-Day Boss Exam Modal (D5/D10/D15/D20/D25)
  // =========================================================================
  function drawBossExamModal(ctx, L, st) {
    var ex = st.activeExam;
    if (!ex) return;
    _modalRects = {};
    drawModalBackdrop(ctx, L);

    var pw = Math.min(354, L.w - 20);
    var px = (L.w - pw) * 0.5;
    var passed = ex.checkPass(st);

    ctx.save();
    ctx.font = '600 12px ' + FONT_FAMILY;
    var descLines = wrapLines(ctx, ex.desc, pw - 34, 6);
    var descH = descLines.length * 18;
    var ph = 152 + descH + 144;
    var py = Math.max(L.topY + 4, (L.topY + L.bottomLimit - ph) * 0.5);

    drawModalPanel(ctx, px, py, pw, ph, '#FF7043');

    // Imperial crimson banner
    ctx.fillStyle = '#B81F18';
    rrect(ctx, px + 14, py + 12, pw - 28, 30, 10); ctx.fill();
    ctx.strokeStyle = '#FFD85E'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 14px ' + FONT_FAMILY;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ex.title, px + pw * 0.5, py + 27, pw - 40);

    // Portrait + Subtitle
    drawCharacterPortrait(ctx, px + 46, py + 76, 26, ex.charId, ex.emotion);
    ctx.fillStyle = '#FFE7A6';
    ctx.font = 'bold 13px ' + FONT_FAMILY;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(ex.subtitle, px + 82, py + 56, pw - 96);

    // Pass condition pill
    ctx.fillStyle = passed ? 'rgba(31, 168, 123, 0.25)' : 'rgba(255, 112, 67, 0.25)';
    rrect(ctx, px + 82, py + 78, pw - 96, 24, 8); ctx.fill();
    ctx.strokeStyle = passed ? '#5CE6A8' : '#FF8A65'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = passed ? '#5CE6A8' : '#FFD0A6';
    ctx.font = 'bold 10px ' + FONT_FAMILY;
    ctx.textBaseline = 'middle';
    ctx.fillText((passed ? '✓ 已达标：' : '未达标：') + ex.passReqText, px + 88, py + 90, pw - 108);

    // Description
    var dy = py + 114;
    ctx.fillStyle = 'rgba(18, 6, 4, 0.58)';
    rrect(ctx, px + 14, dy, pw - 28, descH + 14, 10); ctx.fill();
    ctx.fillStyle = '#FFF5DE';
    ctx.font = '600 12px ' + FONT_FAMILY;
    ctx.textBaseline = 'top';
    for (var i = 0; i < descLines.length; i++) {
      ctx.fillText(descLines[i], px + 22, dy + 8 + i * 18);
    }

    var cy = dy + descH + 24;
    for (var j = 0; j < ex.choices.length; j++) {
      var ch = ex.choices[j];
      var locked = ch.requireCheck && !passed;
      var rect = { x: px + 14, y: cy + j * 64, w: pw - 28, h: 54 };
      _modalRects['exam_choice_' + j] = rect;
      drawPillButton(
        ctx,
        rect,
        locked ? ('[未达标] ' + ch.label) : ch.label,
        ch.preview,
        {
          top: locked ? '#4A3A36' : (j === 0 ? '#1F8A62' : '#7A3E18'),
          bot: locked ? '#302421' : (j === 0 ? '#11583E' : '#4D230B'),
          border: locked ? '#7E6B64' : '#FFD85E',
          text: locked ? '#B8A69E' : '#FFF8EA',
          subText: locked ? '#9E8D85' : '#FFE7A6',
          fontSize: 12,
          r: 12
        },
        0
      );
    }
    ctx.restore();
  }

  // =========================================================================
  // 3) Upgrade & Supply Drawer (2 Tabs: 扩店升级 / 鲜货补给)
  // =========================================================================
  function drawUpgradeModal(ctx, L, st) {
    _modalRects = {};
    drawModalBackdrop(ctx, L);

    var pw = Math.min(356, L.w - 20);
    var ph = Math.min(540, L.bottomLimit - L.topY - 8);
    var px = (L.w - pw) * 0.5;
    var py = Math.max(L.topY + 4, (L.topY + L.bottomLimit - ph) * 0.5);

    ctx.save();
    drawModalPanel(ctx, px, py, pw, ph, '#F5A623');

    // Header + Close
    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 16px ' + FONT_FAMILY;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('明档扩建与鲜货补给', px + 16, py + 24);

    ctx.fillStyle = '#FFE7A6';
    ctx.font = 'bold 12px ' + FONT_FAMILY;
    ctx.textAlign = 'right';
    ctx.fillText('资金 ¥' + formatMoney(st.cash), px + pw - 52, py + 24);

    var closeRect = { x: px + pw - 40, y: py + 10, w: 28, h: 28 };
    _modalRects.close = closeRect;
    drawPillButton(ctx, closeRect, '✕', '', { top: '#6E2219', bot: '#42100B', border: '#E2BE96', fontSize: 13, r: 8 }, 0);

    // Tabs
    var tabW = (pw - 34) * 0.5;
    var tabShop = { x: px + 14, y: py + 46, w: tabW, h: 32 };
    var tabSupply = { x: px + 20 + tabW, y: py + 46, w: tabW, h: 32 };
    _modalRects.tab_shop = tabShop;
    _modalRects.tab_supply = tabSupply;

    drawPillButton(ctx, tabShop, '扩店与炉具 (' + st.shopTier + '/5阶)', '', {
      top: st.upgradeTab === 'shop' ? '#D96B14' : '#3C1B14',
      bot: st.upgradeTab === 'shop' ? '#9C3B0A' : '#26100B',
      border: st.upgradeTab === 'shop' ? '#FFD85E' : 'rgba(255,216,130,0.35)',
      fontSize: 12,
      r: 9
    }, 0);
    drawPillButton(ctx, tabSupply, '鲜货进货与凉茶', '', {
      top: st.upgradeTab === 'supply' ? '#1F8A62' : '#3C1B14',
      bot: st.upgradeTab === 'supply' ? '#11583E' : '#26100B',
      border: st.upgradeTab === 'supply' ? '#5CE6A8' : 'rgba(255,216,130,0.35)',
      fontSize: 12,
      r: 9
    }, 0);

    var curY = py + 88;
    if (st.upgradeTab === 'shop') {
      // Hero card: Next of 5 Shop Tiers
      var tiers = AIGCUtils.IndustryData.SHOP_TIERS;
      var isMaxTier = st.shopTier >= tiers.length;
      var nextTier = isMaxTier ? tiers[tiers.length - 1] : tiers[st.shopTier];

      ctx.fillStyle = 'rgba(20, 7, 4, 0.72)';
      rrect(ctx, px + 14, curY, pw - 28, 92, 12); ctx.fill();
      ctx.strokeStyle = '#FFD85E'; ctx.lineWidth = 1.4; ctx.stroke();

      ctx.fillStyle = '#FFD85E';
      ctx.font = 'bold 13px ' + FONT_FAMILY;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(isMaxTier ? ('已达巅峰：' + nextTier.name) : ('升至' + nextTier.tier + '阶 · ' + nextTier.name), px + 24, curY + 10, pw - 130);

      ctx.fillStyle = '#FFE4C2';
      ctx.font = '600 11px ' + FONT_FAMILY;
      drawWrappedText(ctx, nextTier.desc, px + 24, curY + 32, pw - 138, 15, 2);

      ctx.fillStyle = '#5CE6A8';
      ctx.font = 'bold 11px ' + FONT_FAMILY;
      ctx.fillText('烧腊单价 ×' + nextTier.priceMul.toFixed(2) + ' · 升阶口碑+6', px + 24, curY + 68);

      var buyTierRect = { x: px + pw - 108, y: curY + 24, w: 84, h: 44 };
      _modalRects.buy_tier = buyTierRect;
      var affordTier = !isMaxTier && st.cash >= nextTier.upgradeCost;
      drawPillButton(ctx, buyTierRect, isMaxTier ? '已巅峰' : '升阶扩店', isMaxTier ? '五阶满' : ('¥' + nextTier.upgradeCost), {
        top: affordTier ? '#E69217' : '#4E372E',
        bot: affordTier ? '#A84E0A' : '#33221C',
        border: affordTier ? '#FFF0B8' : '#7C655B',
        fontSize: 11,
        r: 10
      }, 0);

      curY += 102;
      // 4 Facilities
      var items = AIGCUtils.IndustryData.UPGRADE_ITEMS;
      var rowH = 74;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var lv = it.id === 'oven' ? st.ovenLv : (it.id === 'gravy' ? st.gravyLv : (it.id === 'master' ? st.masterLv : st.coldLv));
        var cost = AIGCUtils.Game.getUpgradeCost(it.id);
        var ry = curY + i * (rowH + 8);
        if (ry + rowH > py + ph - 8) break;

        ctx.fillStyle = 'rgba(24, 9, 6, 0.72)';
        rrect(ctx, px + 14, ry, pw - 28, rowH, 11); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 216, 130, 0.35)'; ctx.lineWidth = 1; ctx.stroke();

        ctx.fillStyle = '#FFF5DE';
        ctx.font = 'bold 13px ' + FONT_FAMILY;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(it.name + '  Lv.' + lv + '/' + it.maxLv, px + 24, ry + 12, pw - 130);

        ctx.fillStyle = '#D9BE9C';
        ctx.font = '600 11px ' + FONT_FAMILY;
        drawWrappedText(ctx, it.desc, px + 24, ry + 34, pw - 132, 15, 2);

        var btnR = { x: px + pw - 104, y: ry + 16, w: 80, h: 42 };
        _modalRects['upg_' + it.id] = btnR;
        var canBuy = cost > 0 && st.cash >= cost;
        drawPillButton(ctx, btnR, cost < 0 ? '已满级' : '升级', cost < 0 ? 'MAX' : ('¥' + cost), {
          top: canBuy ? '#1F8A62' : '#4A362E',
          bot: canBuy ? '#11583E' : '#30211C',
          border: canBuy ? '#5CE6A8' : '#7C655B',
          fontSize: 12,
          r: 10
        }, 0);
      }
    } else {
      // Supply tab: 3 Stock Batches + Herbal Tea
      var batches = AIGCUtils.IndustryData.STOCK_BATCHES;
      for (var b = 0; b < batches.length; b++) {
        var bt = batches[b];
        var locked = bt.requiresFlag && !st.storyFlags[bt.requiresFlag];
        var by = curY + b * 88;
        ctx.fillStyle = 'rgba(24, 9, 6, 0.75)';
        rrect(ctx, px + 14, by, pw - 28, 78, 11); ctx.fill();
        ctx.strokeStyle = locked ? 'rgba(180,150,130,0.3)' : '#F5A623'; ctx.lineWidth = 1.2; ctx.stroke();

        ctx.fillStyle = locked ? '#B8A090' : '#FFD85E';
        ctx.font = 'bold 13px ' + FONT_FAMILY;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(bt.name + (locked ? ' [暗线解锁]' : ''), px + 24, by + 10, pw - 128);

        ctx.fillStyle = '#E8CEB0';
        ctx.font = '600 11px ' + FONT_FAMILY;
        drawWrappedText(ctx, bt.desc, px + 24, by + 32, pw - 128, 15, 2);

        var sBtn = { x: px + pw - 104, y: by + 18, w: 80, h: 42 };
        _modalRects['stock_' + bt.id] = sBtn;
        var ok = !locked && st.cash >= bt.cost;
        drawPillButton(ctx, sBtn, locked ? '未解锁' : '进货', '¥' + bt.cost, {
          top: ok ? '#D96B14' : '#4A362E',
          bot: ok ? '#9C3B0A' : '#30211C',
          border: ok ? '#FFD85E' : '#7C655B',
          fontSize: 12,
          r: 10
        }, 0);
      }

      // Herbal tea rest card
      var ty = curY + batches.length * 88 + 8;
      ctx.fillStyle = 'rgba(16, 48, 37, 0.80)';
      rrect(ctx, px + 14, ty, pw - 28, 78, 11); ctx.fill();
      ctx.strokeStyle = '#5CE6A8'; ctx.lineWidth = 1.2; ctx.stroke();

      ctx.fillStyle = '#5CE6A8';
      ctx.font = 'bold 13px ' + FONT_FAMILY;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('广式老火癍痧凉茶（回精力）', px + 24, ty + 12);
      ctx.fillStyle = '#E0F5EC';
      ctx.font = '600 11px ' + FONT_FAMILY;
      ctx.fillText('立刻恢复老板精力 +30，防止过劳进急诊', px + 24, ty + 36, pw - 130);

      var teaRect = { x: px + pw - 104, y: ty + 18, w: 80, h: 42 };
      _modalRects.drink_tea = teaRect;
      drawPillButton(ctx, teaRect, '喝一碗', '¥60', {
        top: st.cash >= 60 ? '#1F8A62' : '#4A362E',
        bot: st.cash >= 60 ? '#11583E' : '#30211C',
        border: '#5CE6A8',
        fontSize: 12,
        r: 10
      }, 0);
    }
    ctx.restore();
  }

  // =========================================================================
  // 4) Codex & Endings Achievement Wall (Cross-Run Persisted via KwaiStorage)
  // =========================================================================
  function drawCodexModal(ctx, L, st) {
    _modalRects = {};
    drawModalBackdrop(ctx, L);

    var pw = Math.min(356, L.w - 20);
    var ph = Math.min(548, L.bottomLimit - L.topY - 8);
    var px = (L.w - pw) * 0.5;
    var py = Math.max(L.topY + 4, (L.topY + L.bottomLimit - ph) * 0.5);

    ctx.save();
    drawModalPanel(ctx, px, py, pw, ph, '#FFD85E');

    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 15px ' + FONT_FAMILY;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('烧腊秘籍图鉴与成就墙（第' + (st.runsCompleted + 1) + '周目）', px + 14, py + 24, pw - 62);

    var closeRect = { x: px + pw - 40, y: py + 10, w: 28, h: 28 };
    _modalRects.close = closeRect;
    drawPillButton(ctx, closeRect, '✕', '', { top: '#6E2219', bot: '#42100B', border: '#E2BE96', fontSize: 13, r: 8 }, 0);

    var tabW = (pw - 34) * 0.5;
    var tabC = { x: px + 14, y: py + 46, w: tabW, h: 32 };
    var tabE = { x: px + 20 + tabW, y: py + 46, w: tabW, h: 32 };
    _modalRects.tab_codex = tabC;
    _modalRects.tab_endings = tabE;

    var codexItems = AIGCUtils.IndustryData.CODEX_ITEMS;
    var endings = AIGCUtils.EndingsData.ENDINGS;

    drawPillButton(ctx, tabC, '刀法秘方 (' + st.unlockedCodex.length + '/' + codexItems.length + ')', '', {
      top: st.codexTab === 'codex' ? '#D96B14' : '#3C1B14',
      bot: st.codexTab === 'codex' ? '#9C3B0A' : '#26100B',
      border: st.codexTab === 'codex' ? '#FFD85E' : 'rgba(255,216,130,0.35)',
      fontSize: 11,
      r: 9
    }, 0);
    drawPillButton(ctx, tabE, '结局成就墙 (' + st.unlockedEndings.length + '/' + endings.length + ')', '', {
      top: st.codexTab === 'endings' ? '#1F8A62' : '#3C1B14',
      bot: st.codexTab === 'endings' ? '#11583E' : '#26100B',
      border: st.codexTab === 'endings' ? '#5CE6A8' : 'rgba(255,216,130,0.35)',
      fontSize: 11,
      r: 9
    }, 0);

    var curY = py + 88;
    if (st.codexTab === 'codex') {
      var colW = (pw - 36) * 0.5;
      var cardH = 66;
      for (var i = 0; i < codexItems.length; i++) {
        var ci = codexItems[i];
        var unlocked = st.unlockedCodex.indexOf(ci.id) >= 0;
        var col = i % 2;
        var row = Math.floor(i / 2);
        var cx = px + 14 + col * (colW + 8);
        var cy = curY + row * (cardH + 6);
        if (cy + cardH > py + ph - 6) break;

        ctx.fillStyle = unlocked ? 'rgba(42, 22, 12, 0.90)' : 'rgba(18, 8, 6, 0.65)';
        rrect(ctx, cx, cy, colW, cardH, 9); ctx.fill();
        ctx.strokeStyle = unlocked ? '#FFD85E' : 'rgba(160, 130, 110, 0.25)'; ctx.lineWidth = 1; ctx.stroke();

        ctx.fillStyle = unlocked ? '#FFD85E' : '#8A766B';
        ctx.font = 'bold 11px ' + FONT_FAMILY;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText((unlocked ? '★ ' : '○ ') + ci.name, cx + 8, cy + 8, colW - 14);

        ctx.fillStyle = unlocked ? '#E8D0B0' : '#736157';
        ctx.font = '600 9.5px ' + FONT_FAMILY;
        drawWrappedText(ctx, unlocked ? ci.desc : ('[' + ci.cat + '] 尚未解锁'), cx + 8, cy + 26, colW - 14, 13, 2);
      }
    } else {
      var rowH = 68;
      for (var e = 0; e < endings.length; e++) {
        var ed = endings[e];
        var got = st.unlockedEndings.indexOf(ed.id) >= 0;
        var ey = curY + e * (rowH + 6);
        if (ey + rowH > py + ph - 6) break;

        ctx.fillStyle = got ? 'rgba(32, 24, 14, 0.92)' : 'rgba(18, 8, 6, 0.68)';
        rrect(ctx, px + 14, ey, pw - 28, rowH, 10); ctx.fill();
        ctx.strokeStyle = got ? ed.badgeColor : 'rgba(160, 130, 110, 0.25)'; ctx.lineWidth = 1.2; ctx.stroke();

        ctx.fillStyle = got ? ed.badgeColor : '#948075';
        ctx.font = 'bold 12px ' + FONT_FAMILY;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText((got ? '✓ ' : '？ ') + ed.title + '（' + ed.tierLabel + '）', px + 22, ey + 8, pw - 44);

        ctx.fillStyle = got ? '#FFF0D6' : '#8A786E';
        ctx.font = '600 10px ' + FONT_FAMILY;
        drawWrappedText(ctx, got ? ed.summary : ('达成提示：' + ed.unlockHint), px + 22, ey + 28, pw - 44, 14, 2);
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // 5) Day-End Settlement Card (with Evening Clearance & Double Revenue Reward)
  // =========================================================================
  function drawDayEndModal(ctx, L, st) {
    _modalRects = {};
    drawModalBackdrop(ctx, L);

    var pw = Math.min(346, L.w - 24);
    var ph = 428;
    var px = (L.w - pw) * 0.5;
    var py = Math.max(L.topY + 6, (L.topY + L.bottomLimit - ph) * 0.5);

    ctx.save();
    drawModalPanel(ctx, px, py, pw, ph, '#FFD85E');

    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 18px ' + FONT_FAMILY;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('第 ' + st.dayIndex + ' 天打烊战报 · ' + st.dayTitle, px + pw * 0.5, py + 16, pw - 24);

    // Summary stats card
    ctx.fillStyle = 'rgba(18, 6, 4, 0.65)';
    rrect(ctx, px + 16, py + 48, pw - 32, 92, 12); ctx.fill();
    ctx.fillStyle = '#FFF5DE';
    ctx.font = 'bold 13px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    ctx.fillText('今日营业额：¥' + formatMoney(st.dayRevenue), px + 28, py + 60);
    ctx.fillText('累计总营业：¥' + formatMoney(st.totalRevenue), px + 28, py + 84);
    ctx.fillText('神级精准刀：' + st.dayPerfectCount + ' 刀', px + 28, py + 108);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#5CE6A8';
    ctx.fillText('口碑 ' + Math.round(st.reputation), px + pw - 28, py + 60);
    ctx.fillStyle = '#FFE082';
    ctx.fillText('鲜度 ' + Math.round(st.freshness), px + pw - 28, py + 84);
    ctx.fillStyle = '#58D3F7';
    ctx.fillText('精力 ' + Math.round(st.energy), px + pw - 28, py + 108);

    // Authentic industry choice: Evening Clearance before closing
    var clearRect = { x: px + 16, y: py + 150, w: pw - 32, h: 42 };
    _modalRects.day_clear_stock = clearRect;
    drawPillButton(
      ctx,
      clearRect,
      st.dayClearedStock ? '✓ 已收档折价清货（杜绝隔夜变柴）' : '收档前折价清余货（回笼资金 + 口碑↑2）',
      '',
      {
        top: st.dayClearedStock ? '#3A3A3A' : '#216E55',
        bot: st.dayClearedStock ? '#242424' : '#134736',
        border: st.dayClearedStock ? '#7A7A7A' : '#5CE6A8',
        fontSize: 12,
        r: 11
      },
      0
    );

    // Rewarded Placement #4: Double Day Revenue
    var dblRect = { x: px + 16, y: py + 202, w: pw - 32, h: 48 };
    _modalRects.day_double = dblRect;
    drawPillButton(
      ctx,
      dblRect,
      st.dayDoubled ? '✓ 今日营业额已双倍入账' : ('▶ 打烊营业额双倍领取 (+¥' + Math.round(st.dayRevenue) + ')'),
      st.dayDoubled ? '' : '快速扩建五阶翡翠酒楼',
      {
        top: st.dayDoubled ? '#444' : '#E69017',
        bot: st.dayDoubled ? '#2A2A2A' : '#A84B0A',
        border: '#FFF0B8',
        fontSize: 13,
        r: 12
      },
      0
    );

    // Free Next Day button (0.8s anti-misclick delay)
    var nextReady = st.modalOpenSec >= 0.8;
    var nextRect = { x: px + 16, y: py + 260, w: pw - 32, h: 46 };
    _modalRects.day_next = nextRect;
    drawPillButton(
      ctx,
      nextRect,
      nextReady ? ('继续开档 · 第 ' + Math.min(25, st.dayIndex + 1) + ' 天') : '结算核账中...',
      '',
      {
        top: nextReady ? '#B52B19' : '#4E372E',
        bot: nextReady ? '#78140C' : '#33221C',
        border: nextReady ? '#FFD85E' : '#7C655B',
        fontSize: 14,
        r: 12
      },
      0
    );

    // KwaiRecord / KwaiRepost / KwaiShortcut bar
    var actY = py + 322;
    var actW = Math.floor((pw - 44) / 3);
    var recR = { x: px + 16, y: actY, w: actW, h: 38 };
    var shrR = { x: px + 22 + actW, y: actY, w: actW, h: 38 };
    var shtR = { x: px + 28 + actW * 2, y: actY, w: pw - 44 - actW * 2, h: 38 };
    _modalRects.day_record = recR;
    _modalRects.day_share = shrR;
    _modalRects.day_shortcut = shtR;

    drawPillButton(ctx, recR, '晒高光', '', { top: '#5E2C6E', bot: '#3B1847', border: '#E1B8FF', fontSize: 11, r: 9 }, 0);
    drawPillButton(ctx, shrR, '分享战报', '', { top: '#1E6B52', bot: '#114433', border: '#8CF0C8', fontSize: 11, r: 9 }, 0);
    drawPillButton(ctx, shtR, '添桌面礼', '', { top: '#2B5B8C', bot: '#1A3B5E', border: '#A8D4FF', fontSize: 11, r: 9 }, 0);

    ctx.fillStyle = '#D9B896';
    ctx.font = '600 10px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.fillText('夜间休整自动回精力 +34，次日新烤鲜货补齐', px + pw * 0.5, py + 382);
    ctx.restore();
  }

  // =========================================================================
  // 6) Final Ending Life Report Card (发家致富人生战报卡)
  // =========================================================================
  function drawEndingReportModal(ctx, L, st) {
    var res = st.endingResult;
    if (!res) return;
    _modalRects = {};
    drawModalBackdrop(ctx, L);

    var pw = Math.min(358, L.w - 18);
    var ph = Math.min(568, L.bottomLimit - L.topY - 4);
    var px = (L.w - pw) * 0.5;
    var py = Math.max(L.topY + 2, (L.topY + L.bottomLimit - ph) * 0.5);
    var ed = res.ending;

    ctx.save();
    drawModalPanel(ctx, px, py, pw, ph, ed.badgeColor || '#FFD85E');

    // Grand Header Banner
    ctx.fillStyle = ed.bgAccent || '#7C1E12';
    rrect(ctx, px + 12, py + 12, pw - 24, 66, 12); ctx.fill();
    ctx.strokeStyle = ed.badgeColor; ctx.lineWidth = 1.8; ctx.stroke();

    ctx.fillStyle = ed.badgeColor;
    ctx.font = 'bold 11px ' + FONT_FAMILY;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('发家致富人生战报卡 · ' + ed.tierLabel, px + pw * 0.5, py + 18);

    ctx.fillStyle = '#FFF9E8';
    ctx.font = 'bold 18px ' + FONT_FAMILY;
    ctx.fillText(ed.title, px + pw * 0.5, py + 38, pw - 36);

    // Core KPI strip
    ctx.fillStyle = 'rgba(18, 6, 4, 0.70)';
    rrect(ctx, px + 14, py + 86, pw - 28, 62, 11); ctx.fill();

    var kpiW = (pw - 28) / 3;
    var kpis = [
      { k: '25天总营业额', v: '¥' + formatMoney(st.totalRevenue), c: '#FFD85E' },
      { k: '击败全城同行', v: res.beatPct.toFixed(1) + '%', c: '#5CE6A8' },
      { k: '口碑 / 良心', v: Math.round(st.reputation) + ' / ' + Math.round(st.conscience), c: '#FFE082' }
    ];
    for (var k = 0; k < kpis.length; k++) {
      var kx = px + 14 + kpiW * (k + 0.5);
      ctx.fillStyle = '#D9B896';
      ctx.font = '600 10px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.fillText(kpis[k].k, kx, py + 95);
      ctx.fillStyle = kpis[k].c;
      ctx.font = 'bold 14px ' + FONT_FAMILY;
      ctx.fillText(kpis[k].v, kx, py + 116);
    }

    // Ending summary
    ctx.fillStyle = '#FFF0D6';
    ctx.font = '600 11.5px ' + FONT_FAMILY;
    ctx.textAlign = 'left';
    var sumLines = drawWrappedText(ctx, ed.summary, px + 18, py + 158, pw - 36, 17, 3);

    // 3-Arc Boomerang Causal Recap Box
    var ry = py + 162 + sumLines * 17 + 6;
    ctx.fillStyle = 'rgba(24, 9, 6, 0.78)';
    rrect(ctx, px + 14, ry, pw - 28, 108, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 216, 130, 0.42)'; ctx.lineWidth = 1; ctx.stroke();

    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 11px ' + FONT_FAMILY;
    ctx.fillText('三条跨天暗线因果回顾（已解锁图鉴 ' + st.unlockedCodex.length + '/12 · 结局 ' + st.unlockedEndings.length + '/6）', px + 22, ry + 8, pw - 44);

    ctx.fillStyle = '#FFEAD0';
    ctx.font = '600 10.5px ' + FONT_FAMILY;
    var recY = ry + 28;
    for (var r = 0; r < res.recaps.length; r++) {
      var used = drawWrappedText(ctx, '• ' + res.recaps[r], px + 22, recY, pw - 44, 14, 2);
      recY += used * 14 + 4;
    }

    // Platform social buttons (KwaiRecord / KwaiRepost / KwaiShortcut)
    var actY = py + ph - 118;
    var actW = Math.floor((pw - 40) / 3);
    var recR = { x: px + 14, y: actY, w: actW, h: 38 };
    var shrR = { x: px + 20 + actW, y: actY, w: actW, h: 38 };
    var shtR = { x: px + 26 + actW * 2, y: actY, w: pw - 40 - actW * 2, h: 38 };
    _modalRects.end_record = recR;
    _modalRects.end_share = shrR;
    _modalRects.end_shortcut = shtR;

    drawPillButton(ctx, recR, '晒高光视频', '', { top: '#5E2C6E', bot: '#3B1847', border: '#E1B8FF', fontSize: 11, r: 9 }, 0);
    drawPillButton(ctx, shrR, '分享战报卡', '', { top: '#1E6B52', bot: '#114433', border: '#8CF0C8', fontSize: 11, r: 9 }, 0);
    drawPillButton(ctx, shtR, '添桌面回访', '', { top: '#2B5B8C', bot: '#1A3B5E', border: '#A8D4FF', fontSize: 11, r: 9 }, 0);

    // Bottom primary CTA: Start New Run (Second Run) + Codex Wall
    var botY = py + ph - 66;
    var codexR = { x: px + 14, y: botY, w: 108, h: 46 };
    var newRunR = { x: px + 130, y: botY, w: pw - 144, h: 46 };
    _modalRects.end_codex = codexR;
    _modalRects.end_new_run = newRunR;

    drawPillButton(ctx, codexR, '结局成就墙', '', { top: '#593018', bot: '#361A0B', border: '#DFAA68', fontSize: 12, r: 11 }, 0);
    drawPillButton(ctx, newRunR, '开启第' + (st.runsCompleted + 1) + '周目（保留图鉴）', '传承启动金 + 冲神话结局', {
      top: '#E68A17',
      bot: '#A8380A',
      border: '#FFF0B8',
      fontSize: 12,
      r: 11
    }, 0);
    ctx.restore();
  }

  // =========================================================================
  // 7) VIP Event Modal, Pause Modal, 25-Day Select Modal, Reward Preview Modal
  // =========================================================================
  function drawVipEventModal(ctx, L, st) {
    _modalRects = {};
    drawModalBackdrop(ctx, L);
    var pw = Math.min(336, L.w - 28);
    var ph = 300;
    var px = (L.w - pw) * 0.5;
    var py = Math.max(L.topY + 16, (L.topY + L.bottomLimit - ph) * 0.5);

    ctx.save();
    drawModalPanel(ctx, px, py, pw, ph, '#FFD85E');
    drawCharacterPortrait(ctx, px + pw * 0.5, py + 48, 28, 'zhou_tycoon', 'happy');

    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 16px ' + FONT_FAMILY;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('豪客预订 · 礼盒整只烧鹅皇大单', px + pw * 0.5, py + 84, pw - 24);

    ctx.fillStyle = '#FFF0D6';
    ctx.font = '600 12px ' + FONT_FAMILY;
    drawWrappedText(ctx, '周大亨携商会贵客登门，重金急订整只礼盒烧鹅皇！接下即获 5 倍单笔营业额回血！', px + 22, py + 114, pw - 44, 18, 3);

    var accR = { x: px + 18, y: py + 180, w: pw - 36, h: 48 };
    var decR = { x: px + 18, y: py + 238, w: pw - 36, h: 42 };
    _modalRects.vip_accept = accR;
    _modalRects.vip_decline = decR;

    drawPillButton(ctx, accR, '▶ 承接礼盒烧鹅大单（5倍暴赚）', '', {
      top: '#E69017', bot: '#A84B0A', border: '#FFF0B8', fontSize: 13, r: 12
    }, 0);

    var decReady = st.modalOpenSec >= 0.8;
    drawPillButton(ctx, decR, decReady ? '先服务普通街坊（免费跳过）' : '请稍候...', '', {
      top: decReady ? '#4B2820' : '#35201B',
      bot: decReady ? '#2E1611' : '#241411',
      border: '#B89578',
      fontSize: 12,
      r: 10
    }, 0);
    ctx.restore();
  }

  function drawPauseModal(ctx, L, st) {
    _modalRects = {};
    drawModalBackdrop(ctx, L);
    var pw = Math.min(316, L.w - 36);
    var ph = 398;
    var px = (L.w - pw) * 0.5;
    var py = Math.max(L.topY + 12, (L.topY + L.bottomLimit - ph) * 0.5);

    ctx.save();
    drawModalPanel(ctx, px, py, pw, ph, '#F5A623');
    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 17px ' + FONT_FAMILY;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('明档歇业菜单', px + pw * 0.5, py + 18);

    var items = [
      { key: 'pause_resume', label: '继续开档斩料', top: '#1F8A62', bot: '#11583E' },
      { key: 'pause_days', label: '25天进度与章节选关', top: '#B52B19', bot: '#78140C' },
      { key: 'pause_codex', label: '秘方图鉴与结局成就墙', top: '#C46F14', bot: '#8A440A' },
      { key: 'pause_restart', label: '重开今日营业（D' + st.dayIndex + '）', top: '#593018', bot: '#361A0B' },
      { key: 'pause_new_run', label: '新开周目（保留图鉴与结局）', top: '#593018', bot: '#361A0B' },
      { key: 'pause_share', label: '分享烧腊掌柜战绩', top: '#2B5B8C', bot: '#1A3B5E' },
      { key: 'pause_shortcut', label: '添加到桌面（回访领礼包）', top: '#2B5B8C', bot: '#1A3B5E' }
    ];
    for (var i = 0; i < items.length; i++) {
      var r = { x: px + 20, y: py + 54 + i * 47, w: pw - 40, h: 40 };
      _modalRects[items[i].key] = r;
      drawPillButton(ctx, r, items[i].label, '', {
        top: items[i].top, bot: items[i].bot, border: 'rgba(255,224,150,0.6)', fontSize: 13, r: 10
      }, 0);
    }
    ctx.restore();
  }

  function drawDaysModal(ctx, L, st) {
    _modalRects = {};
    drawModalBackdrop(ctx, L);
    var pw = Math.min(350, L.w - 20);
    var ph = 420;
    var px = (L.w - pw) * 0.5;
    var py = Math.max(L.topY + 10, (L.topY + L.bottomLimit - ph) * 0.5);

    ctx.save();
    drawModalPanel(ctx, px, py, pw, ph, '#FFD85E');
    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 16px ' + FONT_FAMILY;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('25天烧腊传奇 · 进度选关（★生死考）', px + pw * 0.5, py + 16);

    var cols = 5;
    var gap = 7;
    var cellW = Math.floor((pw - 32 - gap * (cols - 1)) / cols);
    var cellH = 54;
    for (var d = 1; d <= 25; d++) {
      var col = (d - 1) % cols;
      var row = Math.floor((d - 1) / cols);
      var rx = px + 16 + col * (cellW + gap);
      var ry = py + 48 + row * (cellH + 6);
      var unlocked = d <= st.maxDayUnlocked;
      var isExam = (d % 5 === 0);
      var rect = { x: rx, y: ry, w: cellW, h: cellH };
      _modalRects['day_pick_' + d] = rect;
      drawPillButton(
        ctx,
        rect,
        'D' + d + (isExam ? '★' : ''),
        unlocked ? (d === st.dayIndex ? '当前' : '可玩') : '待解锁',
        {
          top: !unlocked ? '#36231E' : (d === st.dayIndex ? '#D96B14' : (isExam ? '#8C2318' : '#1E6B52')),
          bot: !unlocked ? '#221512' : (d === st.dayIndex ? '#9C3B0A' : (isExam ? '#59120B' : '#114433')),
          border: unlocked ? '#FFD85E' : 'rgba(180,150,130,0.3)',
          fontSize: 12,
          r: 9
        },
        0
      );
    }

    var backR = { x: px + 24, y: py + ph - 52, w: pw - 48, h: 40 };
    _modalRects.days_back = backR;
    drawPillButton(ctx, backR, '返回明档', '', { top: '#593018', bot: '#361A0B', border: '#DFAA68', fontSize: 13, r: 10 }, 0);
    ctx.restore();
  }

  function drawRewardPreviewModal(ctx, L, st) {
    var rp = st.rewardPreview;
    if (!rp) return;
    _modalRects = {};
    drawModalBackdrop(ctx, L);
    var pw = Math.min(324, L.w - 32);
    var ph = 248;
    var px = (L.w - pw) * 0.5;
    var py = Math.max(L.topY + 20, (L.topY + L.bottomLimit - ph) * 0.5);

    ctx.save();
    drawModalPanel(ctx, px, py, pw, ph, '#FFD85E');
    ctx.fillStyle = '#FFD85E';
    ctx.font = 'bold 16px ' + FONT_FAMILY;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('▶ 权益加持确认', px + pw * 0.5, py + 18);

    ctx.fillStyle = '#FFF5DE';
    ctx.font = 'bold 14px ' + FONT_FAMILY;
    ctx.fillText(rp.label, px + pw * 0.5, py + 52, pw - 28);

    ctx.fillStyle = '#E8CEB0';
    ctx.font = '600 12px ' + FONT_FAMILY;
    drawWrappedText(ctx, rp.desc, px + 22, py + 82, pw - 44, 18, 2);

    var okR = { x: px + 18, y: py + 138, w: pw - 36, h: 44 };
    var noR = { x: px + 18, y: py + 190, w: pw - 36, h: 40 };
    _modalRects.rp_confirm = okR;
    _modalRects.rp_cancel = noR;

    drawPillButton(ctx, okR, '▶ 确认领取权益', '', { top: '#1F8A62', bot: '#11583E', border: '#8CF0C8', fontSize: 13, r: 11 }, 0);
    drawPillButton(ctx, noR, '取消（不发放权益）', '', { top: '#4B2820', bot: '#2E1611', border: '#B89578', fontSize: 12, r: 10 }, 0);
    ctx.restore();
  }

  // =========================================================================
  // Master 2D Scene Compositor -> WebGL Fullscreen Blit
  // =========================================================================
  function draw2DScene(ctx, w, h, st) {
    if (!st) return;
    var L = AIGCUtils.ViewLayout.get();

    ctx.save();
    if (st.shakeTimer > 0 && st.screen === 'playing') {
      var dx = (Math.random() - 0.5) * 2 * st.shakeMag;
      var dy = (Math.random() - 0.5) * 2 * st.shakeMag;
      ctx.translate(dx, dy);
    }

    drawShopBackdrop(ctx, L, st);
    drawTopHud(ctx, L, st);
    drawShowcaseAndCustomer(ctx, L, st);
    drawCuttingBoard(ctx, L, st);
    drawBottomDock(ctx, L, st);
    drawEffects(ctx, L, st);
    ctx.restore();

    if (st.screen === 'story_event') drawStoryEventModal(ctx, L, st);
    else if (st.screen === 'boss_exam') drawBossExamModal(ctx, L, st);
    else if (st.screen === 'upgrade') drawUpgradeModal(ctx, L, st);
    else if (st.screen === 'codex') drawCodexModal(ctx, L, st);
    else if (st.screen === 'vip_event') drawVipEventModal(ctx, L, st);
    else if (st.screen === 'day_end') drawDayEndModal(ctx, L, st);
    else if (st.screen === 'ending_report') drawEndingReportModal(ctx, L, st);
    else if (st.screen === 'paused') drawPauseModal(ctx, L, st);
    else if (st.screen === 'days') drawDaysModal(ctx, L, st);
    else if (st.screen === 'reward_preview') drawRewardPreviewModal(ctx, L, st);
  }

  function renderFrame(gl) {
    var canvas = window.canvas;
    if (!canvas) return;
    var physW = canvas.width;
    var physH = canvas.height;
    if (!physW || !physH) return;

    var logW = (AIGCUtils.Layout && AIGCUtils.Layout.w) || 390;
    var logH = (AIGCUtils.Layout && AIGCUtils.Layout.h) || 844;
    var dpr = physW / logW;

    AIGCUtils.ViewLayout.compute();

    var nowMs = AIGCUtils._now();
    var dt = _lastTimeMs ? (nowMs - _lastTimeMs) / 1000 : 0.016;
    _lastTimeMs = nowMs;

    AIGCUtils.Game.update(dt);

    if (!ensureOffscreen(physW, physH)) return;
    if (!ensureGlResources(gl)) return;

    _offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    _offCtx.clearRect(0, 0, logW, logH);
    draw2DScene(_offCtx, logW, logH, AIGCUtils.Game.getState());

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
      if (gl.__roastMeatsHooked) return true;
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
        console.error('[Render] 主画布清屏挂接失败');
        return true;
      }
      gl.__roastMeatsHooked = true;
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

  AIGCUtils.Game.init();
  installMainClearHook();
})();
