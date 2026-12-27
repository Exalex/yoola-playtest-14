(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _offCanvas = null;
  var _offCtx = null;
  var _glProg = null;
  var _glTex = null;
  var _glBuf = null;
  var _lastTimeMs = 0;
  var _modalRects = {};

  var FONT = '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif';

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

  function fillRRect(ctx, x, y, w, h, r, fill, stroke, lw) {
    rrect(ctx, x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.5;
      ctx.stroke();
    }
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    if (!text) return [];
    var str = String(text);
    var lines = [];
    var line = '';
    for (var i = 0; i < str.length; i += 1) {
      var ch = str.charAt(i);
      if (ch === '\n') {
        lines.push(line);
        line = '';
        if (maxLines && lines.length >= maxLines) return lines;
        continue;
      }
      var test = line + ch;
      if (ctx.measureText(test).width > maxW && line.length > 0) {
        lines.push(line);
        if (maxLines && lines.length >= maxLines) {
          var last = lines[maxLines - 1];
          while (last.length > 1 && ctx.measureText(last + '…').width > maxW) {
            last = last.slice(0, -1);
          }
          lines[maxLines - 1] = last + '…';
          return lines;
        }
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawWrapped(ctx, text, x, y, maxW, lineH, maxLines, align) {
    var lines = wrapLines(ctx, text, maxW, maxLines);
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    for (var i = 0; i < lines.length; i += 1) {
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

  function drawLantern(ctx, x, y, r, sway) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway || 0);
    var g = ctx.createRadialGradient(0, 6, r * 0.2, 0, 6, r * 2.1);
    g.addColorStop(0, 'rgba(255, 168, 58, 0.42)');
    g.addColorStop(1, 'rgba(255, 100, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 6, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFD27A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -r - 7);
    ctx.lineTo(0, -r);
    ctx.stroke();

    ctx.fillStyle = '#DF2E1B';
    ctx.strokeStyle = '#FFCA63';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, r, r * 1.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 4, r * 0.5, r * 1.1, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 200, 96, 0.52)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#F7BC46';
    ctx.fillRect(-r * 0.44, -r * 1.16 + 2, r * 0.88, 3.6);
    ctx.fillRect(-r * 0.36, r * 1.16 + 2, r * 0.72, 3.6);
    ctx.strokeStyle = '#FFD26A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, r * 1.16 + 5);
    ctx.lineTo(0, r * 1.16 + 12);
    ctx.stroke();
    ctx.restore();
  }

  function drawDishIcon(ctx, dishId, cx, cy, r) {
    var artKey = 'dish_' + dishId;
    var img = AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.getImage(artKey);
    if (img) {
      ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#FFF5E2';
    ctx.strokeStyle = '#D9B67A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4, r, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (dishId === 'shrimp') {
      ctx.lineWidth = Math.max(3, r * 0.24);
      ctx.lineCap = 'round';
      for (var i = -1; i <= 1; i += 1) {
        ctx.strokeStyle = '#F25A1E';
        ctx.beginPath();
        ctx.arc(i * r * 0.34, 1, r * 0.34, Math.PI * 0.9, Math.PI * 2.15);
        ctx.stroke();
        ctx.strokeStyle = '#FFCC66';
        ctx.lineWidth = Math.max(1.5, r * 0.1);
        ctx.beginPath();
        ctx.arc(i * r * 0.34, 1, r * 0.27, Math.PI * 1.0, Math.PI * 2.0);
        ctx.stroke();
        ctx.lineWidth = Math.max(3, r * 0.24);
      }
    } else if (dishId === 'chicken') {
      var pts = [[-0.36, -0.05], [0, -0.22], [0.34, -0.02], [-0.16, 0.18], [0.2, 0.16]];
      for (var c = 0; c < pts.length; c += 1) {
        fillRRect(ctx, pts[c][0] * r - 5, pts[c][1] * r - 4, 10, 8, 3, '#E89524', '#FFE18B', 1);
      }
      ctx.fillStyle = '#D9261C';
      ctx.beginPath();
      ctx.ellipse(-r * 0.2, -r * 0.26, 6, 2.6, 0.4, 0, Math.PI * 2);
      ctx.ellipse(r * 0.26, -r * 0.18, 6, 2.6, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (dishId === 'pork') {
      var cubes = [[-0.32, 0], [0.02, -0.14], [0.3, 0.04], [-0.04, 0.14]];
      for (var p = 0; p < cubes.length; p += 1) {
        fillRRect(ctx, cubes[p][0] * r - 6, cubes[p][1] * r - 5, 12, 10, 3, '#9E2B16', '#F0A44B', 1.2);
        ctx.fillStyle = 'rgba(255, 224, 152, 0.55)';
        ctx.fillRect(cubes[p][0] * r - 4, cubes[p][1] * r - 3, 8, 2.5);
      }
    } else if (dishId === 'banquet') {
      fillRRect(ctx, -r * 0.58, -r * 0.28, r * 1.16, r * 0.72, 6, '#C82918', '#FFE17D', 1.6);
      ctx.fillStyle = '#FFD75A';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.28, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#FFD45E';
      ctx.beginPath();
      ctx.arc(-4, 1, 6.5, 0, Math.PI * 2);
      ctx.arc(4, -1, 6.5, 0, Math.PI * 2);
      ctx.arc(0, 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#52D87A';
    ctx.beginPath();
    ctx.arc(0, -2, 2.3, 0, Math.PI * 2);
    ctx.arc(5, 3, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 程序化人物情绪头像徽章（支持 res/art/char_<id> 热替换）
  function drawCharacterPortrait(ctx, charId, mood, cx, cy, r) {
    var chars = AIGCUtils.IndustryData ? AIGCUtils.IndustryData.CHARACTERS : {};
    var ch = chars[charId] || chars.boss || { name: '掌柜', coat: '#B5301C', hair: '#231815', hat: 'bandana', badge: '掌' };
    var ext = AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.getImage('char_' + charId);

    ctx.save();
    // 情绪底色光环
    var bgCols = {
      happy: ['#6B2A10', '#F5A623'],
      angry: ['#591010', '#E53E3E'],
      shock: ['#5C1814', '#FF6B35'],
      worried: ['#1E2A45', '#5C85B8'],
      smug: ['#331C42', '#B072D1'],
      alert: ['#4D2A10', '#ED8936'],
      serious: ['#253042', '#718096']
    };
    var pair = bgCols[mood] || bgCols.serious;
    var g = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
    g.addColorStop(0, pair[1]);
    g.addColorStop(1, pair[0]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    ctx.clip();

    if (ext) {
      ctx.drawImage(ext, cx - r, cy - r, r * 2, r * 2);
    } else {
      // 肩膀衣领
      ctx.fillStyle = ch.coat;
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.85, r * 0.78, r * 0.55, 0, Math.PI, 0);
      ctx.fill();
      if (ch.hat === 'suit') {
        ctx.fillStyle = '#FFF5E4';
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.2, cy + r * 0.38);
        ctx.lineTo(cx, cy + r * 0.78);
        ctx.lineTo(cx + r * 0.2, cy + r * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#D9381E';
        ctx.fillRect(cx - 2.5, cy + r * 0.45, 5, r * 0.36);
      }

      // 脖颈与头部
      ctx.fillStyle = '#F2C69B';
      ctx.fillRect(cx - r * 0.14, cy + r * 0.18, r * 0.28, r * 0.28);
      ctx.fillStyle = '#FFE0BD';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.04, r * 0.46, 0, Math.PI * 2);
      ctx.fill();

      // 头发与帽饰
      ctx.fillStyle = ch.hair;
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.14, r * 0.47, Math.PI * 1.02, Math.PI * 1.98);
      ctx.fill();

      if (ch.hat === 'toque') {
        ctx.fillStyle = '#FFFBF2';
        ctx.strokeStyle = '#D8C7AE';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.55, r * 0.32, 0, Math.PI * 2);
        ctx.arc(cx - r * 0.2, cy - r * 0.48, r * 0.22, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.2, cy - r * 0.48, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - r * 0.36, cy - r * 0.46, r * 0.72, r * 0.16);
      } else if (ch.hat === 'bandana') {
        ctx.fillStyle = '#D9381E';
        ctx.fillRect(cx - r * 0.45, cy - r * 0.38, r * 0.9, r * 0.15);
      } else if (ch.hat === 'cap') {
        ctx.fillStyle = '#1E4A72';
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.34, r * 0.42, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(cx - r * 0.48, cy - r * 0.36, r * 0.96, r * 0.1);
      } else if (ch.hat === 'scarf') {
        ctx.fillStyle = '#2EB872';
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.22, r * 0.5, Math.PI * 1.05, Math.PI * 1.95);
        ctx.fill();
      } else if (ch.hat === 'bun') {
        ctx.fillStyle = ch.hair;
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.56, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (ch.hat === 'beret') {
        ctx.fillStyle = '#C96A14';
        ctx.beginPath();
        ctx.ellipse(cx + r * 0.06, cy - r * 0.44, r * 0.46, r * 0.2, -0.18, 0, Math.PI * 2);
        ctx.fill();
      }

      // 五官（情绪驱动）
      var eyeY = cy - r * 0.06;
      ctx.fillStyle = '#2B1810';
      if (mood === 'happy') {
        ctx.strokeStyle = '#2B1810';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx - r * 0.16, eyeY + 1, r * 0.08, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + r * 0.16, eyeY + 1, r * 0.08, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        var eyeR = mood === 'shock' ? r * 0.075 : r * 0.055;
        ctx.beginPath();
        ctx.arc(cx - r * 0.16, eyeY, eyeR, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.16, eyeY, eyeR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 眼镜（周老爷子）
      if (ch.hat === 'glasses') {
        ctx.strokeStyle = '#4A3B2C';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx - r * 0.16, eyeY, r * 0.12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + r * 0.16, eyeY, r * 0.12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.04, eyeY);
        ctx.lineTo(cx + r * 0.04, eyeY);
        ctx.stroke();
      }

      // 眉毛
      ctx.strokeStyle = ch.hair;
      ctx.lineWidth = 1.6;
      if (mood === 'angry' || mood === 'alert') {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.26, eyeY - r * 0.16);
        ctx.lineTo(cx - r * 0.07, eyeY - r * 0.09);
        ctx.moveTo(cx + r * 0.26, eyeY - r * 0.16);
        ctx.lineTo(cx + r * 0.07, eyeY - r * 0.09);
        ctx.stroke();
      } else if (mood === 'worried') {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.26, eyeY - r * 0.09);
        ctx.lineTo(cx - r * 0.07, eyeY - r * 0.16);
        ctx.moveTo(cx + r * 0.26, eyeY - r * 0.09);
        ctx.lineTo(cx + r * 0.07, eyeY - r * 0.16);
        ctx.stroke();
      }

      // 嘴巴
      ctx.strokeStyle = '#8F3524';
      ctx.lineWidth = 1.8;
      if (mood === 'happy') {
        ctx.beginPath();
        ctx.arc(cx, cy + r * 0.1, r * 0.14, 0.15, Math.PI - 0.15);
        ctx.stroke();
      } else if (mood === 'shock') {
        ctx.fillStyle = '#8F3524';
        ctx.beginPath();
        ctx.ellipse(cx, cy + r * 0.16, r * 0.08, r * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (mood === 'angry' || mood === 'worried') {
        ctx.beginPath();
        ctx.arc(cx, cy + r * 0.24, r * 0.12, Math.PI + 0.3, Math.PI * 2 - 0.3);
        ctx.stroke();
      } else if (mood === 'smug') {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.1, cy + r * 0.16);
        ctx.quadraticCurveTo(cx + r * 0.04, cy + r * 0.18, cx + r * 0.14, cy + r * 0.1);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.1, cy + r * 0.15);
        ctx.lineTo(cx + r * 0.1, cy + r * 0.15);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 金色外圈
    ctx.strokeStyle = '#FFD266';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // 右下角身份印章
    var br = Math.max(8, r * 0.34);
    ctx.fillStyle = '#C82918';
    ctx.strokeStyle = '#FFE499';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx + r * 0.68, cy + r * 0.68, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF5D0';
    ctx.font = 'bold ' + Math.round(br * 1.15) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.badge || '客', cx + r * 0.68, cy + r * 0.68 + 0.5);

    ctx.restore();
  }

  function drawRestaurantStage(ctx, L, st) {
    var r = L.stageRect;
    var tierObj = AIGCUtils.Game.getTierForRevenue(st.totalRevenue);
    var nextTier = AIGCUtils.Game.getNextTier(tierObj.tier);
    var t = st.time;

    ctx.save();
    rrect(ctx, r.x, r.y, r.w, r.h, 15);
    ctx.clip();

    // 夜景暖红渐变背景
    var bg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    bg.addColorStop(0, tierObj.tier >= 5 ? '#200D16' : '#2B110D');
    bg.addColorStop(0.55, tierObj.tier >= 4 ? '#541E12' : '#4A1B12');
    bg.addColorStop(1, '#26100C');
    ctx.fillStyle = bg;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    var extScene = AIGCUtils.ArtSlots && AIGCUtils.ArtSlots.getImage(tierObj.artKey);
    if (extScene) {
      ctx.drawImage(extScene, r.x, r.y, r.w, r.h);
    } else {
      // 星空与远景暖光
      ctx.fillStyle = 'rgba(255, 224, 140, 0.45)';
      for (var s = 0; s < 14; s += 1) {
        var sx = r.x + ((s * 73 + 19) % Math.max(10, Math.floor(r.w - 16))) + 8;
        var sy = r.y + 10 + ((s * 37) % Math.max(10, Math.floor(r.h * 0.34)));
        ctx.beginPath();
        ctx.arc(sx, sy, 1.2 + (s % 2) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // 地面石板街道
      var floorY = r.y + r.h * 0.72;
      ctx.fillStyle = '#331914';
      ctx.fillRect(r.x, floorY, r.w, r.h - (floorY - r.y));
      ctx.strokeStyle = 'rgba(255, 200, 120, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r.x, floorY);
      ctx.lineTo(r.x + r.w, floorY);
      ctx.stroke();

      var cx = r.x + r.w * 0.5;
      var bw = Math.min(r.w * 0.82, 290);
      var bx = cx - bw * 0.5;

      // 飘动烟火热气（每阶递增）
      for (var sm = 0; sm < 3 + tierObj.tier; sm += 1) {
        var phase = (t * 0.55 + sm * 0.41) % 1;
        var smX = cx - bw * 0.32 + ((sm * 47) % Math.max(40, Math.floor(bw * 0.64))) + Math.sin(t * 2 + sm) * 6;
        var smY = floorY - 26 - phase * (r.h * 0.42);
        ctx.fillStyle = 'rgba(255, 236, 204, ' + (0.18 * (1 - phase)) + ')';
        ctx.beginPath();
        ctx.arc(smX, smY, 5 + phase * 10, 0, Math.PI * 2);
        ctx.fill();
      }

      if (tierObj.tier === 1) {
        // 1阶：巷口四张塑料桌
        var awningY = r.y + r.h * 0.25;
        var awningH = 20;
        var stripes = 10;
        for (var k = 0; k < stripes; k += 1) {
          ctx.fillStyle = k % 2 === 0 ? '#D9381E' : '#FFF4E0';
          ctx.fillRect(bx + k * (bw / stripes), awningY, bw / stripes + 0.6, awningH);
        }
        ctx.fillStyle = '#8B5A34';
        ctx.fillRect(bx + 6, awningY + awningH, 6, floorY - awningY - awningH + 8);
        ctx.fillRect(bx + bw - 12, awningY + awningH, 6, floorY - awningY - awningH + 8);
        for (var m = 0; m < 4; m += 1) {
          ctx.fillStyle = '#C92A1D';
          ctx.fillRect(bx + 26 + m * 20, awningY + awningH + 8, 12, 30);
          ctx.fillStyle = '#FFE499';
          ctx.fillRect(bx + 30 + m * 20, awningY + awningH + 13, 4, 20);
        }
        for (var b = 0; b < 5; b += 1) {
          var lbx = bx + 24 + b * ((bw - 48) / 4);
          ctx.fillStyle = 'rgba(255, 234, 132, 0.34)';
          ctx.beginPath();
          ctx.arc(lbx, awningY + awningH + 6, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFF0A8';
          ctx.beginPath();
          ctx.arc(lbx, awningY + awningH + 6, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        for (var tb = 0; tb < 4; tb += 1) {
          var tx = bx + 28 + tb * ((bw - 56) / 3);
          var ty = floorY - 6 + (tb % 2) * 7;
          fillRRect(ctx, tx - 18, ty - 7, 36, 9, 3, '#2E86DE', '#8AC8FF', 1.2);
          ctx.strokeStyle = '#1E5FA8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(tx - 12, ty + 2);
          ctx.lineTo(tx - 14, ty + 14);
          ctx.moveTo(tx + 12, ty + 2);
          ctx.lineTo(tx + 14, ty + 14);
          ctx.stroke();
          ctx.fillStyle = '#FFD36B';
          ctx.beginPath();
          ctx.ellipse(tx, ty - 9, 7, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tierObj.tier === 2) {
        // 2阶：街角红砖炒菜馆
        var bTop = r.y + r.h * 0.22;
        var bH = floorY - bTop + 4;
        fillRRect(ctx, bx, bTop, bw, bH, 6, '#8F3323', '#D98E4B', 2);
        ctx.strokeStyle = 'rgba(42, 14, 10, 0.32)';
        ctx.lineWidth = 1;
        for (var ry = bTop + 14; ry < floorY; ry += 12) {
          ctx.beginPath();
          ctx.moveTo(bx + 2, ry);
          ctx.lineTo(bx + bw - 2, ry);
          ctx.stroke();
        }
        fillRRect(ctx, cx - 78, bTop - 9, 156, 26, 6, '#5C1810', '#FFD26A', 2);
        ctx.fillStyle = '#FFE499';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('街角红砖炒菜馆', cx, bTop + 4);
        for (var w2 = 0; w2 < 3; w2 += 1) {
          var wx = bx + 18 + w2 * ((bw - 36) / 3);
          fillRRect(ctx, wx, bTop + 26, (bw - 56) / 3, bH - 34, 5, '#FFC76B', '#6A2516', 2);
        }
        drawLantern(ctx, bx + 12, bTop + 24, 8.5, Math.sin(t * 2.4) * 0.08);
        drawLantern(ctx, bx + bw - 12, bTop + 24, 8.5, -Math.sin(t * 2.4) * 0.08);
      } else if (tierObj.tier === 3) {
        // 3阶：临街两层大排档
        var fH = (floorY - (r.y + r.h * 0.16)) / 2;
        for (var fl = 0; fl < 2; fl += 1) {
          var fy = floorY - (fl + 1) * fH;
          var inset = fl * 8;
          fillRRect(ctx, bx + inset, fy, bw - inset * 2, fH, 4, '#7E1E16', '#F0B64D', 1.8);
          ctx.fillStyle = '#381610';
          ctx.beginPath();
          ctx.moveTo(bx + inset - 10, fy + 4);
          ctx.lineTo(bx + inset + 12, fy - 7);
          ctx.lineTo(bx + bw - inset - 12, fy - 7);
          ctx.lineTo(bx + bw - inset + 10, fy + 4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#FFD06A';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          for (var c3 = 0; c3 < 4; c3 += 1) {
            var cw = (bw - inset * 2 - 28) / 4;
            fillRRect(ctx, bx + inset + 10 + c3 * (cw + 2.5), fy + 9, cw - 2, fH - 14, 4, '#FFD57A', '#7A2717', 1.5);
          }
        }
        fillRRect(ctx, cx - 76, floorY - fH - 11, 152, 22, 6, '#3C0E0A', '#FFD76E', 2);
        ctx.fillStyle = '#FFE89E';
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('临街两层大排档', cx, floorY - fH);
        drawLantern(ctx, bx + 8, floorY - fH + 10, 8.5, Math.sin(t * 2.6) * 0.09);
        drawLantern(ctx, bx + bw - 8, floorY - fH + 10, 8.5, -Math.sin(t * 2.6) * 0.09);
      } else if (tierObj.tier === 4) {
        // 4阶：金匾满汉大酒楼（三层飞檐）
        var pH = (floorY - (r.y + r.h * 0.12)) / 3;
        for (var fl4 = 0; fl4 < 3; fl4 += 1) {
          var fy4 = floorY - (fl4 + 1) * pH;
          var ins4 = fl4 * 12;
          fillRRect(ctx, bx + ins4, fy4, bw - ins4 * 2, pH, 3, '#9A1B14', '#FFD86B', 1.8);
          ctx.fillStyle = '#4A1A12';
          ctx.beginPath();
          ctx.moveTo(bx + ins4 - 14, fy4 + 4);
          ctx.lineTo(bx + ins4 + 10, fy4 - 7);
          ctx.lineTo(bx + bw - ins4 - 10, fy4 - 7);
          ctx.lineTo(bx + bw - ins4 + 14, fy4 + 4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#FFE07A';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          var cols4 = 5 - fl4;
          var cw4 = (bw - ins4 * 2 - 24) / cols4;
          for (var c4 = 0; c4 < cols4; c4 += 1) {
            fillRRect(ctx, bx + ins4 + 10 + c4 * cw4 + 2, fy4 + 7, cw4 - 5, pH - 11, 3, '#FFE082', '#9C3316', 1.2);
          }
        }
        fillRRect(ctx, cx - 80, floorY - pH - 10, 160, 22, 6, '#4A0F0A', '#FFE278', 2);
        ctx.fillStyle = '#FFF0B2';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('金匾满汉大酒楼', cx, floorY - pH + 1);
        drawLantern(ctx, bx + 4, floorY - pH * 1.5, 9, Math.sin(t * 2.8) * 0.1);
        drawLantern(ctx, bx + bw - 4, floorY - pH * 1.5, 9, -Math.sin(t * 2.8) * 0.1);
        drawLantern(ctx, bx + 34, floorY - pH * 2.5, 7.5, Math.sin(t * 2.2) * 0.08);
        drawLantern(ctx, bx + bw - 34, floorY - pH * 2.5, 7.5, -Math.sin(t * 2.2) * 0.08);
      } else {
        // 5阶：传世御膳中华老字号（琉璃金顶 + 烟花 + 红毯）
        // 绽放金色夜空烟花
        for (var fw = 0; fw < 2; fw += 1) {
          var fwX = fw === 0 ? (r.x + r.w * 0.16) : (r.x + r.w * 0.84);
          var fwY = r.y + r.h * 0.24;
          var fwP = (t * 0.7 + fw * 0.5) % 1;
          var fwR = 8 + fwP * 22;
          ctx.strokeStyle = 'rgba(255, 224, 110, ' + (0.65 * (1 - fwP)) + ')';
          ctx.lineWidth = 1.6;
          for (var ray = 0; ray < 8; ray += 1) {
            var a = (ray / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(fwX + Math.cos(a) * fwR * 0.35, fwY + Math.sin(a) * fwR * 0.35);
            ctx.lineTo(fwX + Math.cos(a) * fwR, fwY + Math.sin(a) * fwR);
            ctx.stroke();
          }
        }
        // 红毯迎宾
        ctx.fillStyle = '#C81E1E';
        ctx.beginPath();
        ctx.moveTo(cx - 22, floorY);
        ctx.lineTo(cx + 22, floorY);
        ctx.lineTo(cx + 38, r.y + r.h);
        ctx.lineTo(cx - 38, r.y + r.h);
        ctx.closePath();
        ctx.fill();

        var pH5 = (floorY - (r.y + r.h * 0.13)) / 3;
        for (var fl5 = 0; fl5 < 3; fl5 += 1) {
          var fy5 = floorY - (fl5 + 1) * pH5;
          var ins5 = fl5 * 14;
          fillRRect(ctx, bx + ins5 - 6, fy5, bw - ins5 * 2 + 12, pH5, 3, '#A61812', '#FFE888', 2);
          // 琉璃金瓦翘檐
          ctx.fillStyle = '#D9981E';
          ctx.beginPath();
          ctx.moveTo(bx + ins5 - 22, fy5 + 4);
          ctx.lineTo(bx + ins5 + 8, fy5 - 8);
          ctx.lineTo(bx + bw - ins5 - 8, fy5 - 8);
          ctx.lineTo(bx + bw - ins5 + 22, fy5 + 4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#FFF5B8';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          var cols5 = 5 - fl5;
          var cw5 = (bw - ins5 * 2 - 14) / cols5;
          for (var c5 = 0; c5 < cols5; c5 += 1) {
            fillRRect(ctx, bx + ins5 + 6 + c5 * cw5 + 2, fy5 + 6, cw5 - 4, pH5 - 10, 3, '#FFF0A0', '#B53812', 1.2);
          }
        }
        // 顶层金宝顶
        ctx.fillStyle = '#FFE46B';
        ctx.beginPath();
        ctx.arc(cx, floorY - pH5 * 3 - 11, 6, 0, Math.PI * 2);
        ctx.fill();
        // 传世御膳金匾
        fillRRect(ctx, cx - 92, floorY - pH5 - 11, 184, 24, 6, '#3B0A08', '#FFF09E', 2.4);
        ctx.fillStyle = '#FFF5C4';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('中华老字号 · 满汉御膳', cx, floorY - pH5 + 1);
        drawLantern(ctx, bx - 4, floorY - pH5 * 1.3, 9, Math.sin(t * 2.8) * 0.1);
        drawLantern(ctx, bx + bw + 4, floorY - pH5 * 1.3, 9, -Math.sin(t * 2.8) * 0.1);
        drawLantern(ctx, bx + 26, floorY - pH5 * 2.3, 8, Math.sin(t * 2.4) * 0.08);
        drawLantern(ctx, bx + bw - 26, floorY - pH5 * 2.3, 8, -Math.sin(t * 2.4) * 0.08);
      }

      // 热闹食客与需求气泡
      for (var d = 0; d < st.diners.length; d += 1) {
        var diner = st.diners[d];
        var dx = st.diners.length === 1
          ? r.x + r.w * 0.5
          : (r.x + 32 + d * ((r.w - 64) / (st.diners.length - 1)));
        var dy = floorY + 12 + Math.sin(diner.bobPhase) * 2;
        ctx.fillStyle = diner.hatColor;
        ctx.beginPath();
        ctx.arc(dx, dy + 9, 9.5, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#FFE0BD';
        ctx.beginPath();
        ctx.arc(dx, dy - 3, 7, 0, Math.PI * 2);
        ctx.fill();
        if (diner.eatTimer > 0) {
          ctx.fillStyle = '#FFE37D';
          ctx.font = 'bold 11px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('真香!', dx, dy - 15);
        } else if (st.phase === 'cooking' && st.currentOrder && st.currentOrder.dinerIdx === d) {
          var bubW = 72;
          var bubX = Math.max(r.x + 6, Math.min(r.x + r.w - bubW - 6, dx - bubW * 0.5));
          fillRRect(ctx, bubX, dy - 34, bubW, 19, 9, '#FFF6E6', '#FFB82E', 1.4);
          ctx.fillStyle = '#6B1C0E';
          ctx.font = 'bold 10px ' + FONT;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(st.currentOrder.dishName.slice(0, 5), bubX + bubW * 0.5, dy - 24.5);
        }
      }
    }

    // 顶部角标：阶位 + 营业日/倒计时
    var tierBadgeText = tierObj.shortName;
    ctx.font = 'bold 11px ' + FONT;
    var badgeW = Math.min(138, Math.max(114, ctx.measureText(tierBadgeText).width + 20));
    fillRRect(ctx, r.x + 8, r.y + 7, badgeW, 23, 11, 'rgba(28, 11, 8, 0.85)', '#FFB82E', 1.2);
    ctx.fillStyle = '#FFE382';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tierBadgeText, r.x + 8 + badgeW * 0.5, r.y + 18.5);

    var dcfg = AIGCUtils.Game.getDayConfig(st.currentDay);
    if (st.phase === 'market' || st.phase === 'cooking') {
      var timerTxt = (st.phase === 'market' ? '早市 ' : '营业 ') + Math.ceil(Math.max(0, st.dayTimer)) + 's';
      var dayLabel = '第' + st.currentDay + '/25天 ' + timerTxt;
      var tW = Math.max(114, ctx.measureText(dayLabel).width + 18);
      var tCol = st.dayTimer <= 5 ? '#FF5733' : (dcfg.isBossDay ? '#FFD95A' : '#FFE382');
      fillRRect(ctx, r.x + r.w - tW - 8, r.y + 7, tW, 23, 11, 'rgba(28, 11, 8, 0.86)', tCol, 1.3);
      ctx.fillStyle = tCol;
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(dayLabel, r.x + r.w - tW * 0.5 - 8, r.y + 18.5);
    } else if (dcfg.isBossDay && st.phase !== 'ending') {
      fillRRect(ctx, r.x + r.w - 110, r.y + 7, 102, 23, 11, 'rgba(168, 28, 18, 0.9)', '#FFE17D', 1.3);
      ctx.fillStyle = '#FFF5C4';
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('第' + st.currentDay + '天 · 大考日', r.x + r.w - 59, r.y + 18.5);
    }

    // 底部升阶进度条
    var barH = 21;
    var barY = r.y + r.h - barH - 6;
    var barX = r.x + 10;
    var barW = r.w - 20;
    fillRRect(ctx, barX, barY, barW, barH, 10, 'rgba(20, 8, 6, 0.84)', 'rgba(255, 198, 92, 0.45)', 1);
    var prog = 1;
    var progTxt = '已登顶5阶 · 传世御膳老字号（累计 ' + st.totalRevenue + '）';
    if (nextTier) {
      var span = Math.max(1, nextTier.unlockRevenue - tierObj.unlockRevenue);
      prog = Math.max(0, Math.min(1, (st.totalRevenue - tierObj.unlockRevenue) / span));
      var need = Math.max(0, nextTier.unlockRevenue - st.totalRevenue);
      progTxt = '距升阶【' + nextTier.shortName + '】还差 ' + need + ' 营业额';
    }
    if (prog > 0.02) {
      var pg = ctx.createLinearGradient(barX, barY, barX + barW * prog, barY);
      pg.addColorStop(0, '#E85D2E');
      pg.addColorStop(1, '#FFD25A');
      fillRRect(ctx, barX + 2, barY + 2, Math.max(14, (barW - 4) * prog), barH - 4, 8, pg);
    }
    ctx.fillStyle = '#FFF7E4';
    ctx.font = 'bold 10.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(progTxt, barX + barW * 0.5, barY + barH * 0.5 + 0.5);

    ctx.restore();
    rrect(ctx, r.x, r.y, r.w, r.h, 15);
    ctx.strokeStyle = 'rgba(255, 198, 92, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  function drawTopHud(ctx, L, st) {
    // 1. 资金/营业额胶囊
    var wb = L.walletBox;
    var wp = st.btnPulse.wallet || 0;
    ctx.save();
    ctx.translate(wb.x + wb.w * 0.5, wb.y + wb.h * 0.5);
    ctx.scale(1 + wp * 0.06, 1 + wp * 0.06);
    fillRRect(ctx, -wb.w * 0.5, -wb.h * 0.5, wb.w, wb.h, 13, 'rgba(54, 21, 14, 0.94)', '#FFB82E', 1.5);
    ctx.fillStyle = '#FFD24C';
    ctx.beginPath();
    ctx.arc(-wb.w * 0.5 + 18, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7A300A';
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¥', -wb.w * 0.5 + 18, 1);

    ctx.fillStyle = '#FFE89E';
    ctx.font = 'bold 14px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(String(st.wallet), -wb.w * 0.5 + 33, -4);
    ctx.fillStyle = '#D9B68C';
    ctx.font = '10px ' + FONT;
    ctx.fillText('总营业额 ' + st.totalRevenue, -wb.w * 0.5 + 33, 10);
    ctx.restore();

    // 2. 图鉴快捷钮
    var cb = L.codexTopBtn;
    fillRRect(ctx, cb.x, cb.y, cb.w, cb.h, 11, '#582015', '#E5A852', 1.3);
    ctx.fillStyle = '#FFE8A6';
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('图鉴', cb.x + cb.w * 0.5, cb.y + cb.h * 0.5);

    // 3. 后厨升级快捷钮
    var ub = L.upgTopBtn;
    fillRRect(ctx, ub.x, ub.y, ub.w, ub.h, 11, '#6E2114', '#FFB82E', 1.4);
    ctx.fillStyle = '#FFE8A6';
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillText('升后厨', ub.x + ub.w * 0.5, ub.y + ub.h * 0.5);
    if (AIGCUtils.Game.hasAffordableUpgrade()) {
      ctx.fillStyle = '#36D97C';
      ctx.beginPath();
      ctx.arc(ub.x + ub.w - 5, ub.y + 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. 静音按钮
    var mb = L.muteBtn;
    fillRRect(ctx, mb.x, mb.y, mb.w, mb.h, 11, 'rgba(56, 22, 16, 0.92)', '#D99E52', 1.3);
    ctx.fillStyle = st.muted ? '#B88974' : '#FFE382';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText(st.muted ? '静' : '音', mb.x + mb.w * 0.5, mb.y + mb.h * 0.5);

    // 5. 四维状态条（鲜度 / 口碑 / 精力 / 良心锅气）
    var stats = [
      { label: '鲜度', val: st.freshness, suffix: '%', col: st.freshness < 35 ? '#FF5A5F' : '#2EB872' },
      { label: '口碑', val: st.reputation, suffix: '', col: st.reputation < 30 ? '#FF5A5F' : '#4DA6FF' },
      { label: '精力', val: st.energy, suffix: '', col: st.energy < 25 ? '#FF5A5F' : '#38D9A9' },
      { label: '锅气', val: st.integrity, suffix: '', col: st.integrity < 45 ? '#F6AD55' : '#FFB82E' }
    ];
    for (var i = 0; i < 4; i += 1) {
      var pr = L.statPills[i];
      var item = stats[i];
      fillRRect(ctx, pr.x, pr.y, pr.w, pr.h, 9, 'rgba(38, 16, 12, 0.92)', 'rgba(255, 198, 92, 0.35)', 1.1);
      // 底部细进度条
      var pct = Math.max(0.04, Math.min(1, item.val / 100));
      fillRRect(ctx, pr.x + 5, pr.y + pr.h - 5.5, (pr.w - 10) * pct, 3, 1.5, item.col);
      ctx.fillStyle = '#D6B692';
      ctx.font = 'bold 10px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, pr.x + 6, pr.y + 11.5);
      ctx.fillStyle = item.col;
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText(item.val + item.suffix, pr.x + pr.w - 6, pr.y + 11.5);
    }
  }

  function drawMarketPhase(ctx, L, st) {
    var ar = L.actionRect;
    ctx.fillStyle = '#FFE382';
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('早市抄底 · 低价囤鲜货提鲜度', ar.x + 2, ar.y + 13);
    ctx.fillStyle = '#6CF2A5';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(Math.ceil(Math.max(0, st.dayTimer)) + '秒后自动开火', ar.x + ar.w - 2, ar.y + 13);

    for (var i = 0; i < st.marketDeals.length; i += 1) {
      var deal = st.marketDeals[i];
      var r = L.marketCards[i];
      var pulse = st.btnPulse['market_' + i] || 0;
      var canBuy = st.wallet >= deal.packCost;
      var qty = st.stock[deal.id] || 0;

      ctx.save();
      ctx.translate(r.x + r.w * 0.5, r.y + r.h * 0.5);
      var sc = 1 - pulse * 0.05;
      ctx.scale(sc, sc);
      var rx = -r.w * 0.5;
      var ry = -r.h * 0.5;

      fillRRect(ctx, rx, ry, r.w, r.h, 13, '#FFF5E4', canBuy ? '#FFB82E' : '#8C6E58', 2);

      fillRRect(ctx, rx + 6, ry + 6, r.w - 12, 19, 8, '#D9381E');
      ctx.fillStyle = '#FFF5DC';
      ctx.font = 'bold 10px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(deal.discountText, 0, ry + 15.5);

      drawDishIcon(ctx, deal.id, 0, ry + r.h * 0.42, Math.min(22, r.w * 0.22));

      ctx.fillStyle = '#2B140C';
      ctx.font = 'bold 12.5px ' + FONT;
      ctx.fillText(deal.name, 0, ry + r.h * 0.65);

      ctx.fillStyle = '#8C4D27';
      ctx.font = '10px ' + FONT;
      ctx.fillText('存' + qty + '份 · 售' + deal.sellPrice, 0, ry + r.h * 0.77);

      var btnH = 25;
      fillRRect(ctx, rx + 6, ry + r.h - btnH - 6, r.w - 12, btnH, 8, canBuy ? '#2EB872' : '#9B897A');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px ' + FONT;
      ctx.fillText('¥' + deal.packCost + ' 囤+' + deal.packQty + '份', 0, ry + r.h - btnH * 0.5 - 6);

      if (st.currentDay === 1 && i === 0 && qty <= 2) {
        ctx.strokeStyle = 'rgba(255, 214, 72, ' + (0.45 + 0.45 * Math.sin(st.time * 7)) + ')';
        ctx.lineWidth = 3;
        rrect(ctx, rx - 2, ry - 2, r.w + 4, r.h + 4, 15);
        ctx.stroke();
      }
      ctx.restore();
    }

    var db = L.marketDoubleBtn;
    fillRRect(ctx, db.x, db.y, db.w, db.h, 13, st.marketDoubled ? '#5E463B' : '#C9301A', '#FFD266', 1.8);
    ctx.fillStyle = '#FFF5DC';
    ctx.font = 'bold 12.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.marketDoubled ? '✓ 已双倍补满鲜货' : '▶ 特价双倍进货', db.x + db.w * 0.5, db.y + db.h * 0.5);

    var sb = L.marketStartBtn;
    var sg = ctx.createLinearGradient(sb.x, sb.y, sb.x, sb.y + sb.h);
    sg.addColorStop(0, '#FFD45A');
    sg.addColorStop(1, '#F28E1C');
    fillRRect(ctx, sb.x, sb.y, sb.w, sb.h, 13, sg, '#FFF2BF', 1.8);
    ctx.fillStyle = '#3B1408';
    ctx.font = 'bold 14.5px ' + FONT;
    ctx.fillText('立刻猛火开张', sb.x + sb.w * 0.5, sb.y + sb.h * 0.5);
  }

  function drawWokStation(ctx, L, st) {
    var ob = L.orderBar;
    fillRRect(ctx, ob.x, ob.y, ob.w, ob.h, 12, 'rgba(54, 22, 15, 0.92)', 'rgba(255, 198, 92, 0.5)', 1.2);
    var ord = st.currentOrder || AIGCUtils.Config.FALLBACK_DISH;
    drawDishIcon(ctx, ord.id, ob.x + 22, ob.y + ob.h * 0.5, 15);

    ctx.fillStyle = '#FFE8A6';
    ctx.font = 'bold 12.5px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('现炒：' + ord.dishName + '（售¥' + ord.sellPrice + '）', ob.x + 44, ob.y + 14);

    ctx.fillStyle = '#D8B894';
    ctx.font = '10.5px ' + FONT;
    ctx.fillText(
      '鸡:' + (st.stock.chicken || 0) + '  虾:' + (st.stock.shrimp || 0) + '  肉:' + (st.stock.pork || 0),
      ob.x + 44,
      ob.y + 30
    );

    if (st.masterChefTimer > 0) {
      fillRRect(ctx, ob.x + ob.w - 98, ob.y + 6, 90, 30, 10, '#2EB872', '#C2FFE0', 1.4);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('大厨掌勺 ' + Math.ceil(st.masterChefTimer) + 's', ob.x + ob.w - 53, ob.y + 21);
    } else if (st.combo >= 1) {
      fillRRect(ctx, ob.x + ob.w - 82, ob.y + 7, 74, 28, 10, '#D9381E', '#FFE17D', 1.4);
      ctx.fillStyle = '#FFE89E';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(st.combo + '连爆香!', ob.x + ob.w - 45, ob.y + 21);
    }

    // 猛火铁锅核心区
    var wa = L.wokArea;
    var cx = wa.cx;
    var cy = wa.cy;
    var heat = st.heat;
    var wokR = Math.min(68, Math.max(46, wa.h * 0.54));

    ctx.save();
    ctx.translate(cx, cy - st.wokBounce * 11);
    ctx.rotate(st.wokTilt);

    var flameScale = 0.45 + heat * 1.12;
    if (st.holdingWok || st.masterChefTimer > 0 || heat > 0.2) {
      var fg = ctx.createRadialGradient(0, 10, 8, 0, -10, wokR * 1.42 * flameScale);
      fg.addColorStop(0, 'rgba(255, 240, 140, 0.85)');
      fg.addColorStop(0.45, 'rgba(255, 118, 30, 0.62)');
      fg.addColorStop(1, 'rgba(255, 60, 16, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 4, wokR * 1.38 * flameScale, 0, Math.PI * 2);
      ctx.fill();

      for (var fl = -2; fl <= 2; fl += 1) {
        var fx = fl * (wokR * 0.32);
        var fh = (22 + heat * 42) * (1 - Math.abs(fl) * 0.16) + Math.sin(st.time * 24 + fl * 2) * 6;
        ctx.fillStyle = fl === 0 ? '#FFE88A' : (Math.abs(fl) === 1 ? '#FF9D2E' : '#FF4D1F');
        ctx.beginPath();
        ctx.moveTo(fx - 15, 16);
        ctx.quadraticCurveTo(fx - 5, 16 - fh * 0.65, fx, 16 - fh);
        ctx.quadraticCurveTo(fx + 5, 16 - fh * 0.65, fx + 15, 16);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.strokeStyle = '#7F3F1B';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wokR * 0.88, 2);
    ctx.lineTo(wokR * 1.42, -11);
    ctx.stroke();
    ctx.strokeStyle = '#BF743B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(wokR * 0.92, 0);
    ctx.lineTo(wokR * 1.4, -12);
    ctx.stroke();

    ctx.strokeStyle = '#6A7284';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-wokR * 1.02, 2, 9, Math.PI * 0.55, Math.PI * 1.55);
    ctx.stroke();

    ctx.fillStyle = '#252832';
    ctx.strokeStyle = '#6F778A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 2, wokR, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#383D4A';
    ctx.beginPath();
    ctx.ellipse(0, 2, wokR, wokR * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1B1A1F';
    ctx.beginPath();
    ctx.ellipse(0, 2, wokR * 0.91, wokR * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    var jump = (st.holdingWok || st.masterChefTimer > 0) ? (11 + heat * 24) : 3;
    for (var it = 0; it < 5; it += 1) {
      var ix = (it - 2) * (wokR * 0.31);
      var iy = -4 - Math.abs(Math.sin(st.time * 13 + it * 1.3)) * jump;
      ctx.fillStyle = it % 2 === 0 ? ord.color : ord.accent;
      ctx.beginPath();
      ctx.ellipse(ix, iy, 8.5, 5.5, it * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFEFA8';
      ctx.beginPath();
      ctx.arc(ix - 2, iy - 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 黄金锅气火候条
    var hg = L.heatGauge;
    var zone = AIGCUtils.Game.getGoldenZone();
    fillRRect(ctx, hg.x, hg.y, hg.w, hg.h, 13, '#2A120D', '#B87A42', 1.6);

    var innerX = hg.x + 4;
    var innerW = hg.w - 8;
    var innerY = hg.y + 4;
    var innerH = hg.h - 8;

    fillRRect(ctx, innerX, innerY, innerW * zone.low, innerH, 8, '#5A3222');
    var goldX = innerX + innerW * zone.low;
    var goldW = innerW * (zone.high - zone.low);
    var gg = ctx.createLinearGradient(goldX, innerY, goldX + goldW, innerY);
    gg.addColorStop(0, '#FFB224');
    gg.addColorStop(0.5, '#FFF08A');
    gg.addColorStop(1, '#FF9E1F');
    fillRRect(ctx, goldX, innerY, goldW, innerH, 6, gg, '#FFF8CC', 1.4);

    var hotX = innerX + innerW * zone.high;
    fillRRect(ctx, hotX, innerY, innerW * (1 - zone.high), innerH, 6, '#A62319');

    ctx.fillStyle = '#4A1808';
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('黄金锅气×2', goldX + goldW * 0.5, innerY + innerH * 0.5 + 0.5);

    var ptrX = innerX + innerW * Math.max(0, Math.min(1, st.heat));
    fillRRect(ctx, ptrX - 5, hg.y - 3, 10, hg.h + 6, 5, '#FFFFFF', '#591808', 2);

    // 大号长按颠勺主钮
    var hb = L.holdBtn;
    var hp = st.holdingWok ? 0.96 : (1 + (st.btnPulse.hold || 0) * 0.04);
    ctx.save();
    ctx.translate(hb.x + hb.w * 0.5, hb.y + hb.h * 0.5);
    ctx.scale(hp, hp);
    var inGolden = st.heat >= zone.low && st.heat <= zone.high;
    var hbg = ctx.createLinearGradient(0, -hb.h * 0.5, 0, hb.h * 0.5);
    if (inGolden && st.holdingWok) {
      hbg.addColorStop(0, '#FFF08A');
      hbg.addColorStop(1, '#FFB020');
    } else if (st.holdingWok) {
      hbg.addColorStop(0, '#FF7A2E');
      hbg.addColorStop(1, '#D63218');
    } else {
      hbg.addColorStop(0, '#FFAE30');
      hbg.addColorStop(1, '#DF5A18');
    }
    fillRRect(ctx, -hb.w * 0.5, -hb.h * 0.5, hb.w, hb.h, 15, hbg, '#FFF2B8', 2.2);
    ctx.fillStyle = (inGolden && st.holdingWok) ? '#4A1506' : '#FFFDF4';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var mainLabel = st.masterChefTimer > 0
      ? '特级大厨自动出菜中（长按可加速）'
      : (inGolden && st.holdingWok ? '松手爆香出锅！（2倍暴击）' : (st.holdingWok ? '猛火颠勺中...瞄准黄金区松手!' : '长按猛火颠勺 · 松手黄金出锅'));
    ctx.fillText(mainLabel, 0, 1);

    if (st.currentDay === 1 && st.dayDishes === 0 && !st.holdingWok) {
      ctx.strokeStyle = 'rgba(255, 240, 138, ' + (0.45 + 0.5 * Math.sin(st.time * 8)) + ')';
      ctx.lineWidth = 3.2;
      rrect(ctx, -hb.w * 0.5 - 3, -hb.h * 0.5 - 3, hb.w + 6, hb.h + 6, 17);
      ctx.stroke();
    }
    ctx.restore();

    // 底部双功能钮
    var cb = L.chefBtn;
    fillRRect(ctx, cb.x, cb.y, cb.w, cb.h, 12, st.masterChefTimer > 0 ? '#1F7A4D' : '#B82B18', '#FFD266', 1.5);
    ctx.fillStyle = '#FFF5DC';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      st.masterChefTimer > 0 ? ('大厨掌勺中 ' + Math.ceil(st.masterChefTimer) + 's') : '▶ 请特级大厨60秒',
      cb.x + cb.w * 0.5,
      cb.y + cb.h * 0.5
    );

    var ub = L.upgradeBtn;
    fillRRect(ctx, ub.x, ub.y, ub.w, ub.h, 12, '#4E1F14', '#F0B856', 1.5);
    ctx.fillStyle = '#FFE8A6';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('升级炉灶包厢', ub.x + ub.w * 0.5, ub.y + ub.h * 0.5);
    if (AIGCUtils.Game.hasAffordableUpgrade()) {
      ctx.fillStyle = '#36D97C';
      ctx.beginPath();
      ctx.arc(ub.x + ub.w - 7, ub.y + 7, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTitleOverlay(ctx, L, st) {
    var grad = ctx.createLinearGradient(0, L.stageRect.y + L.stageRect.h - 20, 0, L.h);
    grad.addColorStop(0, 'rgba(26, 13, 10, 0)');
    grad.addColorStop(0.32, 'rgba(26, 13, 10, 0.88)');
    grad.addColorStop(1, 'rgba(20, 9, 7, 0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, L.stageRect.y + L.stageRect.h - 20, L.w, L.h);

    var cx = L.w * 0.5;
    var plaqueW = Math.min(344, L.contentW);
    var plaqueH = 110;
    var titleY = Math.min(L.titleStartBtn.y - plaqueH - 16, L.stageRect.y + L.stageRect.h + 14);
    fillRRect(ctx, cx - plaqueW * 0.5, titleY, plaqueW, plaqueH, 18, '#5E1610', '#FFD266', 2.4);
    fillRRect(ctx, cx - plaqueW * 0.5 + 6, titleY + 6, plaqueW - 12, plaqueH - 12, 13, null, 'rgba(255, 196, 86, 0.45)', 1);

    ctx.fillStyle = '#FFE89E';
    ctx.font = 'bold 25px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('街角大饭馆：满汉老板梦', cx, titleY + 32);

    ctx.fillStyle = '#FFC266';
    ctx.font = 'bold 12.5px ' + FONT;
    ctx.fillText('25天酒楼逆袭 · 菜场抄底 × 猛火颠勺 × 商战暗线', cx, titleY + 62);

    ctx.fillStyle = '#E8CAA0';
    ctx.font = '11px ' + FONT;
    ctx.fillText(
      '已收录菜谱 ' + st.meta.unlockedRecipes.length + '/12  ·  已解锁结局 ' + st.meta.unlockedEndings.length + '/6',
      cx,
      titleY + 87
    );

    // 主按钮：开门营业
    var sb = L.titleStartBtn;
    var pulse = 1 + 0.022 * Math.sin(st.time * 5);
    ctx.save();
    ctx.translate(sb.x + sb.w * 0.5, sb.y + sb.h * 0.5);
    ctx.scale(pulse, pulse);
    var sg = ctx.createLinearGradient(0, -sb.h * 0.5, 0, sb.h * 0.5);
    sg.addColorStop(0, '#FFE072');
    sg.addColorStop(1, '#EE7D1A');
    fillRRect(ctx, -sb.w * 0.5, -sb.h * 0.5, sb.w, sb.h, 17, sg, '#FFF4C4', 2.4);
    ctx.fillStyle = '#3D1307';
    ctx.font = 'bold 19px ' + FONT;
    ctx.fillText('开门营业 · 第' + st.currentDay + '/25天', 0, 1);
    ctx.restore();

    // 底部 3 个辅助钮：图鉴成就 / 放桌面领礼 / 分享好友
    var subBtns = [
      { r: L.titleCodexBtn, txt: '图鉴成就' },
      { r: L.titleShortcutBtn, txt: '放桌面领礼' },
      { r: L.titleShareBtn, txt: '分享好友' }
    ];
    for (var i = 0; i < subBtns.length; i += 1) {
      var b = subBtns[i].r;
      fillRRect(ctx, b.x, b.y, b.w, b.h, 12, '#4A1D14', '#E5A852', 1.4);
      ctx.fillStyle = '#FFE7A8';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText(subBtns[i].txt, b.x + b.w * 0.5, b.y + b.h * 0.5);
    }
  }

  function tagColor(tag) {
    if (tag.indexOf('暗线') !== -1 || tag.indexOf('菜谱') !== -1 || tag.indexOf('神话') !== -1 || tag.indexOf('封神') !== -1 || tag.indexOf('加冕') !== -1 || tag.indexOf('省台') !== -1) {
      return { bg: '#6E3B0A', fg: '#FFE88A', bd: '#FFD25A' };
    }
    if (tag.indexOf('-') !== -1) {
      return { bg: '#5E1B16', fg: '#FFB4A2', bd: '#E06050' };
    }
    return { bg: '#164A32', fg: '#9BF6C4', bd: '#2EB872' };
  }

  // 行业事件 & 跨天暗线回旋镖剧情弹窗
  function drawStoryModal(ctx, L, st) {
    _modalRects = {};
    var ev = st.activeStory;
    if (!ev) return;

    ctx.fillStyle = 'rgba(10, 4, 3, 0.84)';
    ctx.fillRect(0, 0, L.w, L.h);

    var mW = L.modalW;
    var choices = ev.choices || [];
    var choiceH = choices.length >= 3 ? 68 : 78;
    var mH = Math.min(L.maxModalH, 256 + choices.length * (choiceH + 8));
    var mX = L.modalX;
    var mY = Math.max(L.topY + 4, Math.round(L.topY + (L.bottomY - L.topY - mH) * 0.5));

    var isArc = Boolean(ev.isArc);
    fillRRect(ctx, mX, mY, mW, mH, 18, isArc ? '#3F1110' : '#35150F', isArc ? '#FFE06B' : '#F0B654', 2.4);

    // 顶部缎带
    fillRRect(ctx, mX + 16, mY + 12, mW - 32, 28, 10, isArc ? '#B81D18' : '#7A2816', '#FFE17D', 1.3);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ev.arcBadge || ('第' + st.currentDay + '天 · 市井事件'), mX + mW * 0.5, mY + 26);

    // 角色头像 + 名称 + 标题
    var chars = AIGCUtils.IndustryData.CHARACTERS;
    var sp = chars[ev.speaker] || chars.boss;
    drawCharacterPortrait(ctx, ev.speaker, ev.mood || 'serious', mX + 46, mY + 78, 28);

    ctx.fillStyle = '#FFD97A';
    ctx.font = 'bold 11.5px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(sp.name + ' · ' + sp.role, mX + 84, mY + 50);

    ctx.fillStyle = '#FFF7E6';
    ctx.font = 'bold 14.5px ' + FONT;
    drawWrapped(ctx, ev.title, mX + 84, mY + 69, mW - 100, 19, 2, 'left');

    // 正文羊皮卡片
    var descY = mY + 114;
    var descH = 92;
    fillRRect(ctx, mX + 14, descY, mW - 28, descH, 12, '#FFF5E4', '#E5C68D', 1.4);
    ctx.fillStyle = '#2B150E';
    ctx.font = '12px ' + FONT;
    drawWrapped(ctx, ev.desc, mX + 24, descY + 10, mW - 48, 17, 4, 'left');

    // 选项按钮（含因果预览标签）
    var optY = descY + descH + 10;
    for (var i = 0; i < choices.length; i += 1) {
      var ch = choices[i];
      var cr = { x: mX + 14, y: optY + i * (choiceH + 8), w: mW - 28, h: choiceH };
      _modalRects['story_choice_' + i] = cr;
      fillRRect(ctx, cr.x, cr.y, cr.w, cr.h, 12, i === 0 ? '#5A1F14' : '#431912', i === 0 ? '#FFD266' : '#C9955A', 1.5);

      ctx.fillStyle = '#FFF6DE';
      ctx.font = 'bold 12.5px ' + FONT;
      drawWrapped(ctx, (i + 1) + '. ' + ch.text, cr.x + 12, cr.y + 8, cr.w - 24, 16.5, 2, 'left');

      // 因果预览标签
      var tags = ch.tags || [];
      var tx = cr.x + 12;
      var ty = cr.y + cr.h - 23;
      ctx.font = 'bold 10px ' + FONT;
      for (var tg = 0; tg < tags.length; tg += 1) {
        var tw = ctx.measureText(tags[tg]).width + 12;
        if (tx + tw > cr.x + cr.w - 8) break;
        var tc = tagColor(tags[tg]);
        fillRRect(ctx, tx, ty, tw, 17, 6, tc.bg, tc.bd, 1);
        ctx.fillStyle = tc.fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tags[tg], tx + tw * 0.5, ty + 8.5);
        tx += tw + 5;
      }
    }
  }

  // 每5天高潮生死考弹窗（Day 5 / 10 / 15 / 20 / 25）
  function drawBossModal(ctx, L, st) {
    _modalRects = {};
    var boss = st.activeBoss;
    if (!boss) return;

    ctx.fillStyle = 'rgba(10, 3, 3, 0.88)';
    ctx.fillRect(0, 0, L.w, L.h);

    var mW = L.modalW;
    var choices = boss.choices || [];
    var choiceH = 74;
    var mH = Math.min(L.maxModalH, 294 + choices.length * (choiceH + 8));
    var mX = L.modalX;
    var mY = Math.max(L.topY + 4, Math.round(L.topY + (L.bottomY - L.topY - mH) * 0.5));

    fillRRect(ctx, mX, mY, mW, mH, 18, '#460E0C', '#FFE17D', 2.8);
    // 警示金红顶栏
    fillRRect(ctx, mX + 14, mY + 12, mW - 28, 32, 10, '#C81E1E', '#FFF0A0', 1.6);
    ctx.fillStyle = '#FFF7D6';
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(boss.title, mX + mW * 0.5, mY + 28);

    // 人物头像 + 副标题
    drawCharacterPortrait(ctx, boss.speaker, boss.mood || 'shock', mX + 46, mY + 84, 28);
    ctx.fillStyle = '#FFE4A6';
    ctx.font = 'bold 12.5px ' + FONT;
    drawWrapped(ctx, boss.subtitle, mX + 84, mY + 56, mW - 100, 18, 3, 'left');

    // 考核条件卡片 + 实时达标状态
    var passed = boss.passCheck ? boss.passCheck(st) : true;
    var boxY = mY + 124;
    var boxH = 114;
    fillRRect(ctx, mX + 14, boxY, mW - 28, boxH, 12, '#FFF5E4', passed ? '#2EB872' : '#E06050', 1.8);

    fillRRect(ctx, mX + 24, boxY + 10, 118, 22, 8, passed ? '#1B7A4B' : '#B82E1E');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(passed ? '✓ 当前条件达标' : '⚠ 指标偏低需权衡', mX + 83, boxY + 21);

    ctx.fillStyle = '#6E2A16';
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('资金¥' + st.wallet + ' 鲜' + st.freshness + ' 碑' + st.reputation + ' 精' + st.energy, mX + mW - 22, boxY + 21);

    ctx.fillStyle = '#2B150E';
    ctx.font = '12px ' + FONT;
    drawWrapped(ctx, boss.checkDesc, mX + 24, boxY + 40, mW - 48, 17, 4, 'left');

    // 应对选项
    var optY = boxY + boxH + 10;
    for (var i = 0; i < choices.length; i += 1) {
      var ch = choices[i];
      var cr = { x: mX + 14, y: optY + i * (choiceH + 8), w: mW - 28, h: choiceH };
      _modalRects['boss_choice_' + i] = cr;
      var bgC = i === 0 ? '#8C2314' : '#4A1E15';
      fillRRect(ctx, cr.x, cr.y, cr.w, cr.h, 12, bgC, i === 0 ? '#FFE17D' : '#C9955A', 1.8);

      ctx.fillStyle = '#FFF7DC';
      ctx.font = 'bold 13px ' + FONT;
      drawWrapped(ctx, ch.text, cr.x + 12, cr.y + 10, cr.w - 24, 17, 2, 'left');

      var tags = ch.tags || [];
      var tx = cr.x + 12;
      var ty = cr.y + cr.h - 24;
      ctx.font = 'bold 10px ' + FONT;
      for (var tg = 0; tg < tags.length; tg += 1) {
        var tw = ctx.measureText(tags[tg]).width + 12;
        if (tx + tw > cr.x + cr.w - 8) break;
        var tc = tagColor(tags[tg]);
        fillRRect(ctx, tx, ty, tw, 17, 6, tc.bg, tc.bd, 1);
        ctx.fillStyle = tc.fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tags[tg], tx + tw * 0.5, ty + 8.5);
        tx += tw + 5;
      }
    }
  }

  // 今日打烊战报卡
  function drawSummaryCard(ctx, L, st) {
    _modalRects = {};
    ctx.fillStyle = 'rgba(12, 5, 4, 0.8)';
    ctx.fillRect(0, 0, L.w, L.h);

    var stats = AIGCUtils.Game.getCareerStats();
    var mW = L.modalW;
    var mH = Math.min(L.maxModalH, 520);
    var mX = L.modalX;
    var mY = Math.max(L.topY + 4, Math.round(L.topY + (L.bottomY - L.topY - mH) * 0.5));

    fillRRect(ctx, mX, mY, mW, mH, 18, '#3C140E', '#FFD266', 2.4);
    fillRRect(ctx, mX + 8, mY + 8, mW - 16, mH - 16, 13, null, 'rgba(255, 206, 98, 0.3)', 1);

    fillRRect(ctx, mX + 20, mY + 14, mW - 40, 32, 11, '#B82516', '#FFE17D', 1.5);
    ctx.fillStyle = '#FFF3C4';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('第' + stats.day + '/25天打烊 · 营业结算单', mX + mW * 0.5, mY + 30);

    var gx = mX + 14;
    var gy = mY + 54;
    var gw = (mW - 36) * 0.5;
    var gh = 54;
    var tiles = [
      { label: '今日营业额', val: '¥' + stats.dayRevenue, col: '#FFE17D' },
      { label: '累计总营业额', val: '¥' + stats.totalRevenue, col: '#6CF2A5' },
      { label: '爆香暴击率', val: stats.critRate + '%', col: '#FF9E44' },
      { label: '四维综合', val: '碑' + stats.reputation + ' 精' + stats.energy + ' 鲜' + stats.freshness, col: '#90CDF4' }
    ];
    for (var i = 0; i < tiles.length; i += 1) {
      var tx = gx + (i % 2) * (gw + 8);
      var ty = gy + Math.floor(i / 2) * (gh + 7);
      fillRRect(ctx, tx, ty, gw, gh, 11, 'rgba(26, 10, 8, 0.74)', 'rgba(255, 198, 92, 0.38)', 1.2);
      ctx.fillStyle = '#D6B692';
      ctx.font = '10.5px ' + FONT;
      ctx.fillText(tiles[i].label, tx + gw * 0.5, ty + 17);
      ctx.fillStyle = tiles[i].col;
      ctx.font = (i === 3 ? 'bold 12.5px ' : 'bold 17px ') + FONT;
      ctx.fillText(tiles[i].val, tx + gw * 0.5, ty + 38);
    }

    var rankY = gy + gh * 2 + 16;
    fillRRect(ctx, gx, rankY, mW - 28, 44, 11, '#FFF5E4', '#FFB82E', 1.5);
    ctx.fillStyle = '#7A1C0E';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('头衔【' + stats.title + '】· ' + stats.tierName, mX + mW * 0.5, rankY + 15);
    ctx.fillStyle = '#B84418';
    ctx.font = 'bold 11.5px ' + FONT;
    ctx.fillText('已超越全城 ' + stats.beatPct + '% 街角饭馆掌柜！', mX + mW * 0.5, rankY + 33);

    // 休整小选项：老火参茶补精力
    var teaY = rankY + 52;
    var teaRect = { x: gx, y: teaY, w: mW - 28, h: 36 };
    _modalRects.herbalTea = teaRect;
    var canTea = !st.teaRestedToday && st.wallet >= 45;
    fillRRect(ctx, teaRect.x, teaRect.y, teaRect.w, teaRect.h, 11, st.teaRestedToday ? '#4A3932' : (canTea ? '#1F6E4A' : '#52342C'), '#6CF2A5', 1.3);
    ctx.fillStyle = '#E8FFF0';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText(
      st.teaRestedToday ? '✓ 今晚已饮老火参茶养神' : '喝碗老火参茶（¥45 · 老板精力 +24）',
      teaRect.x + teaRect.w * 0.5,
      teaRect.y + teaRect.h * 0.5
    );

    // 激励按钮：▶ 今日流水双倍结算
    var dblY = teaY + 44;
    var dblRect = { x: gx, y: dblY, w: mW - 28, h: 44 };
    _modalRects.doubleSettle = dblRect;
    fillRRect(ctx, dblRect.x, dblRect.y, dblRect.w, dblRect.h, 13, st.dayDoubled ? '#5C443A' : '#D43018', '#FFE17D', 1.9);
    ctx.fillStyle = '#FFF6D8';
    ctx.font = 'bold 14.5px ' + FONT;
    ctx.fillText(st.dayDoubled ? '✓ 今日流水已双倍入账' : '▶ 今日流水双倍结算', dblRect.x + dblRect.w * 0.5, dblRect.y + dblRect.h * 0.5);

    // 非激励免费按钮（0.8秒防误触延迟）
    var ready = AIGCUtils.Game.isDeclineReady();
    var nextY = dblY + 52;
    var nextRect = { x: gx, y: nextY, w: mW - 28, h: 42 };
    _modalRects.nextDay = nextRect;
    fillRRect(ctx, nextRect.x, nextRect.y, nextRect.w, nextRect.h, 12, ready ? '#F5A623' : '#6A4E3B', ready ? '#FFF2BD' : '#8C705C', 1.6);
    ctx.fillStyle = ready ? '#3B1408' : '#C9B3A1';
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.fillText(ready ? ('继续经营 · 进入第' + Math.min(25, st.currentDay + 1) + '天') : '继续经营（防误触稍候）', nextRect.x + nextRect.w * 0.5, nextRect.y + nextRect.h * 0.5);

    var rowY = nextY + 50;
    var rowW = mW - 28;
    var gap = 7;
    var colW = Math.floor((rowW - gap * 2) / 3);
    var recRect = { x: gx, y: rowY, w: colW, h: 36 };
    var shrRect = { x: gx + colW + gap, y: rowY, w: colW, h: 36 };
    var scRect = { x: gx + (colW + gap) * 2, y: rowY, w: rowW - (colW + gap) * 2, h: 36 };
    _modalRects.recordBtn = recRect;
    _modalRects.shareBtn = shrRect;
    _modalRects.shortcutBtn = scRect;

    var pills = [
      { r: recRect, label: '晒高光视频' },
      { r: shrRect, label: '分享战报' },
      { r: scRect, label: '放桌面领礼' }
    ];
    for (var p = 0; p < pills.length; p += 1) {
      fillRRect(ctx, pills[p].r.x, pills[p].r.y, pills[p].r.w, pills[p].r.h, 10, '#582015', '#E5A852', 1.2);
      ctx.fillStyle = '#FFE8A6';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(pills[p].label, pills[p].r.x + pills[p].r.w * 0.5, pills[p].r.y + pills[p].r.h * 0.5);
    }
  }

  // 25天终局「发家致富人生战报卡」
  function drawEndingScreen(ctx, L, st) {
    _modalRects = {};
    ctx.fillStyle = 'rgba(10, 4, 3, 0.88)';
    ctx.fillRect(0, 0, L.w, L.h);

    var res = st.endingResult;
    if (!res || !res.ending) return;
    var end = res.ending;
    var stats = res.stats || AIGCUtils.Game.getCareerStats();
    var recap = res.recap || [];

    var mW = L.modalW;
    var mH = Math.min(L.maxModalH, 580);
    var mX = L.modalX;
    var mY = Math.max(L.topY + 2, Math.round(L.topY + (L.bottomY - L.topY - mH) * 0.5));

    fillRRect(ctx, mX, mY, mW, mH, 20, '#3D100C', end.color || '#FFD95A', 2.8);
    fillRRect(ctx, mX + 7, mY + 7, mW - 14, mH - 14, 15, null, 'rgba(255, 224, 128, 0.35)', 1);

    // 顶栏稀有度与战报抬头
    fillRRect(ctx, mX + 20, mY + 14, mW - 40, 28, 10, '#A61E14', '#FFE48A', 1.5);
    ctx.fillStyle = '#FFF5CC';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('发家致富人生战报卡 · ' + end.rarity, mX + mW * 0.5, mY + 28);

    // 结局大称号
    ctx.fillStyle = end.color || '#FFD95A';
    ctx.font = 'bold 19px ' + FONT;
    ctx.fillText(end.title, mX + mW * 0.5, mY + 62);

    // 核心数据横条
    var stY = mY + 82;
    fillRRect(ctx, mX + 14, stY, mW - 28, 54, 12, 'rgba(24, 9, 7, 0.82)', 'rgba(255, 210, 100, 0.5)', 1.3);
    var cols = [
      { k: '总营业额', v: '¥' + stats.totalRevenue, c: '#FFE17D' },
      { k: '超越全城', v: stats.beatPct + '%', c: '#6CF2A5' },
      { k: '店铺阶位', v: stats.tier + '阶', c: '#FFAE42' },
      { k: '口碑/锅气', v: stats.reputation + '/' + stats.integrity, c: '#90CDF4' }
    ];
    var cw = (mW - 28) / 4;
    for (var i = 0; i < 4; i += 1) {
      var cx = mX + 14 + i * cw + cw * 0.5;
      ctx.fillStyle = '#D6B692';
      ctx.font = '10px ' + FONT;
      ctx.fillText(cols[i].k, cx, stY + 16);
      ctx.fillStyle = cols[i].c;
      ctx.font = 'bold 13.5px ' + FONT;
      ctx.fillText(cols[i].v, cx, stY + 37);
    }

    // 结局评语卡片
    var sumY = stY + 62;
    var sumH = 82;
    fillRRect(ctx, mX + 14, sumY, mW - 28, sumH, 12, '#FFF5E4', '#E5C68D', 1.4);
    ctx.fillStyle = '#2B150E';
    ctx.font = '11.5px ' + FONT;
    drawWrapped(ctx, end.summary, mX + 24, sumY + 9, mW - 48, 16, 4, 'left');

    // 三条跨天暗线因果回顾 + 生涯收集速览
    var recY = sumY + sumH + 10;
    var recH = Math.max(150, mH - (recY - mY) - 110);
    fillRRect(ctx, mX + 14, recY, mW - 28, recH, 12, 'rgba(28, 10, 8, 0.8)', 'rgba(255, 200, 96, 0.45)', 1.2);
    ctx.fillStyle = '#FFD97A';
    ctx.font = 'bold 11.5px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('25天三大暗线因果回旋镖回顾：', mX + 24, recY + 10);

    var lineY = recY + 32;
    ctx.fillStyle = '#F7E7CE';
    ctx.font = '11px ' + FONT;
    for (var rIdx = 0; rIdx < recap.length; rIdx += 1) {
      var used = drawWrapped(ctx, recap[rIdx], mX + 24, lineY, mW - 48, 16, 2, 'left');
      lineY += used * 16 + 7;
    }

    // 底部生涯图鉴成就速览条
    var footY = recY + recH - 36;
    fillRRect(ctx, mX + 22, footY, mW - 44, 26, 8, 'rgba(94, 30, 18, 0.9)', 'rgba(255, 210, 102, 0.45)', 1);
    ctx.fillStyle = '#FFE499';
    ctx.font = 'bold 10.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      '招牌菜谱 ' + st.meta.unlockedRecipes.length + '/12  ·  生涯成就 ' + st.meta.unlockedAchievements.length + '/10  ·  结局 ' + st.meta.unlockedEndings.length + '/6',
      mX + mW * 0.5,
      footY + 13
    );

    // 底部按钮：二刷冲神话 + 录屏/分享/图鉴
    var restartY = mY + mH - 100;
    var restartRect = { x: mX + 14, y: restartY, w: mW - 28, h: 46 };
    _modalRects.endingRestart = restartRect;
    var rg = ctx.createLinearGradient(restartRect.x, restartRect.y, restartRect.x, restartRect.y + restartRect.h);
    rg.addColorStop(0, '#FFE06B');
    rg.addColorStop(1, '#EC7E16');
    fillRRect(ctx, restartRect.x, restartRect.y, restartRect.w, restartRect.h, 14, rg, '#FFF6CC', 2);
    ctx.fillStyle = '#3D1307';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('二刷再战 · 保留图鉴冲神话结局', restartRect.x + restartRect.w * 0.5, restartRect.y + restartRect.h * 0.5);

    var rowY = restartY + 54;
    var rowW = mW - 28;
    var gap = 7;
    var colW = Math.floor((rowW - gap * 2) / 3);
    _modalRects.endingRecord = { x: mX + 14, y: rowY, w: colW, h: 36 };
    _modalRects.endingShare = { x: mX + 14 + colW + gap, y: rowY, w: colW, h: 36 };
    _modalRects.endingCodex = { x: mX + 14 + (colW + gap) * 2, y: rowY, w: rowW - (colW + gap) * 2, h: 36 };

    var epills = [
      { r: _modalRects.endingRecord, label: '晒高光视频' },
      { r: _modalRects.endingShare, label: '分享战报卡' },
      { r: _modalRects.endingCodex, label: '结局成就墙' }
    ];
    for (var ep = 0; ep < epills.length; ep += 1) {
      fillRRect(ctx, epills[ep].r.x, epills[ep].r.y, epills[ep].r.w, epills[ep].r.h, 10, '#582015', '#E5A852', 1.3);
      ctx.fillStyle = '#FFE8A6';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(epills[ep].label, epills[ep].r.x + epills[ep].r.w * 0.5, epills[ep].r.y + epills[ep].r.h * 0.5);
    }
  }

  // 行业图鉴 / 暗线进度 / 结局成就墙弹窗
  function drawCodexModal(ctx, L, st) {
    _modalRects = {};
    ctx.fillStyle = 'rgba(10, 4, 3, 0.86)';
    ctx.fillRect(0, 0, L.w, L.h);

    var mW = L.modalW;
    var mH = Math.min(L.maxModalH, 540);
    var mX = L.modalX;
    var mY = Math.max(L.topY + 4, Math.round(L.topY + (L.bottomY - L.topY - mH) * 0.5));

    fillRRect(ctx, mX, mY, mW, mH, 18, '#34130D', '#FFD266', 2.2);

    ctx.fillStyle = '#FFE89E';
    ctx.font = 'bold 15.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('街角名厨图鉴与成就墙（跨局保存）', mX + mW * 0.5, mY + 24);

    // 3个分页签
    var tabY = mY + 42;
    var tabW = Math.floor((mW - 36) / 3);
    var tabs = [
      { id: 'recipes', label: '菜谱 ' + st.meta.unlockedRecipes.length + '/12' },
      { id: 'arcs', label: '三大暗线' },
      { id: 'endings', label: '结局成就' }
    ];
    for (var t = 0; t < 3; t += 1) {
      var tr = { x: mX + 12 + t * (tabW + 6), y: tabY, w: tabW, h: 32 };
      _modalRects['codex_tab_' + tabs[t].id] = tr;
      var active = st.codexTab === tabs[t].id;
      fillRRect(ctx, tr.x, tr.y, tr.w, tr.h, 10, active ? '#D4381E' : '#4E1D14', active ? '#FFE17D' : '#9E6E46', 1.4);
      ctx.fillStyle = active ? '#FFF7D6' : '#D9B996';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(tabs[t].label, tr.x + tr.w * 0.5, tr.y + tr.h * 0.5);
    }

    var bodyY = tabY + 40;
    var bodyH = mH - (bodyY - mY) - 56;
    var innerW = mW - 24;

    if (st.codexTab === 'recipes') {
      var recipes = AIGCUtils.IndustryData.RECIPES;
      var cols = 2;
      var gap = 6;
      var rw = (innerW - gap) * 0.5;
      var rh = Math.floor((bodyH - gap * 5) / 6);
      for (var r = 0; r < recipes.length; r += 1) {
        var rec = recipes[r];
        var unlocked = st.meta.unlockedRecipes.indexOf(rec.id) !== -1;
        var rx = mX + 12 + (r % cols) * (rw + gap);
        var ry = bodyY + Math.floor(r / cols) * (rh + gap);
        fillRRect(ctx, rx, ry, rw, rh, 10, unlocked ? '#FFF5E4' : 'rgba(26, 10, 8, 0.72)', unlocked ? '#FFB82E' : '#6B483A', 1.2);
        if (unlocked) {
          drawDishIcon(ctx, rec.dishArt || 'pork', rx + 20, ry + rh * 0.5, 13);
          ctx.fillStyle = '#2B140C';
          ctx.font = 'bold 11.5px ' + FONT;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(rec.name, rx + 38, ry + rh * 0.34);
          ctx.fillStyle = '#A64618';
          ctx.font = '10px ' + FONT;
          ctx.fillText(rec.bonus, rx + 38, ry + rh * 0.7);
        } else {
          ctx.fillStyle = '#A68874';
          ctx.font = 'bold 11px ' + FONT;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('？ ' + rec.name, rx + 10, ry + rh * 0.34);
          ctx.fillStyle = '#826758';
          ctx.font = '9.5px ' + FONT;
          ctx.fillText(rec.tag + '（经营解锁）', rx + 10, ry + rh * 0.7);
        }
      }
    } else if (st.codexTab === 'arcs') {
      var arcs = AIGCUtils.StoryData.STORY_ARCS;
      var flags = st.storyFlags || {};
      var ah = Math.floor((bodyH - 16) / 3);
      var statusTexts = [
        flags.critic_crown ? '已达终章：获周老举荐传世金匾！' : (flags.critic_featured ? '因果爆发：城报整版推荐引爆客流！' : (flags.critic_wokhei ? '已埋良因：第4天蛋炒饭惊艳周老' : (flags.critic_shortcut ? '已埋隐患：敷衍老编辑待挽回' : '待触发（第4/9/14/22天）'))),
        flags.rival_defeated ? '已达终章：击退金鼎轩独尊街角！' : (flags.master_team ? '黄金回报：共创镇楼佛跳墙秘方！' : (flags.wedding_legend ? '一战封神：成功交付20桌婚宴生死战' : (flags.chef_loyal ? '忠义伏笔：已帮衬阿强稳住军心' : '待触发（第6/10/16/23天）'))),
        flags.pure_artisan ? '已达终章：撕碎加盟合同坚守百年锅气！' : (flags.chain_partner ? '资本分岔：签约快鲜链开启连锁扩张' : (flags.refused_premade ? '正道伏笔：铁骨拒绝3分钟料理包' : (flags.used_premade ? '风险伏笔：暗用料理包面临老饕检验' : '待触发（第7/12/18/21天）')))
      ];
      for (var a = 0; a < arcs.length; a += 1) {
        var arc = arcs[a];
        var ay = bodyY + a * (ah + 8);
        fillRRect(ctx, mX + 12, ay, innerW, ah, 12, '#FFF5E4', '#E5B468', 1.5);
        drawCharacterPortrait(ctx, arc.character, 'happy', mX + 42, ay + ah * 0.5, 22);
        ctx.fillStyle = '#7A1C0E';
        ctx.font = 'bold 12.5px ' + FONT;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(arc.name, mX + 74, ay + 10);
        ctx.fillStyle = '#523224';
        ctx.font = '10.5px ' + FONT;
        drawWrapped(ctx, arc.summary, mX + 74, ay + 29, innerW - 84, 14, 2, 'left');
        fillRRect(ctx, mX + 74, ay + ah - 26, innerW - 84, 20, 6, '#521B12');
        ctx.fillStyle = '#FFE382';
        ctx.font = 'bold 10px ' + FONT;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(statusTexts[a], mX + 80, ay + ah - 16);
      }
    } else {
      // 结局 + 成就墙
      var endings = AIGCUtils.EndingsData.ENDINGS;
      var achs = AIGCUtils.EndingsData.ACHIEVEMENTS;
      var ew = (innerW - 6) * 0.5;
      var eh = 48;
      for (var e = 0; e < endings.length; e += 1) {
        var en = endings[e];
        var eOk = st.meta.unlockedEndings.indexOf(en.id) !== -1;
        var ex = mX + 12 + (e % 2) * (ew + 6);
        var ey = bodyY + Math.floor(e / 2) * (eh + 5);
        fillRRect(ctx, ex, ey, ew, eh, 9, eOk ? '#521912' : 'rgba(24, 10, 8, 0.72)', eOk ? en.color : '#69473A', 1.3);
        ctx.fillStyle = eOk ? en.color : '#9A7D6B';
        ctx.font = 'bold 11px ' + FONT;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText((eOk ? '★ ' : '🔒 ') + en.badge + ' · ' + en.rarity.slice(0, 4), ex + 8, ey + 7);
        ctx.fillStyle = eOk ? '#FFF2D6' : '#7E6456';
        ctx.font = '10px ' + FONT;
        ctx.fillText(eOk ? en.title.slice(0, 12) : '二刷探索解锁', ex + 8, ey + 26);
      }
      var achY = bodyY + 3 * (eh + 5) + 8;
      ctx.fillStyle = '#FFD97A';
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('生涯成就墙（已达成 ' + st.meta.unlockedAchievements.length + '/' + achs.length + ' · 通关 ' + st.meta.runsCompleted + ' 次）', mX + 14, achY);

      var aw = (innerW - 6) * 0.5;
      var ah2 = Math.floor((bodyY + bodyH - (achY + 18) - 16) / 5);
      for (var ac = 0; ac < achs.length; ac += 1) {
        var aItem = achs[ac];
        var aOk = st.meta.unlockedAchievements.indexOf(aItem.id) !== -1;
        var ax = mX + 12 + (ac % 2) * (aw + 6);
        var ay2 = achY + 18 + Math.floor(ac / 2) * (ah2 + 4);
        fillRRect(ctx, ax, ay2, aw, ah2, 7, aOk ? '#23593D' : 'rgba(30, 14, 10, 0.7)', aOk ? '#6CF2A5' : '#5E4236', 1);
        ctx.fillStyle = aOk ? '#E8FFF2' : '#967A68';
        ctx.font = 'bold 10.5px ' + FONT;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText((aOk ? '✓ ' : '· ') + aItem.name, ax + 8, ay2 + ah2 * 0.5);
      }
    }

    var closeRect = { x: mX + 20, y: mY + mH - 46, w: mW - 40, h: 36 };
    _modalRects.closeModal = closeRect;
    fillRRect(ctx, closeRect.x, closeRect.y, closeRect.w, closeRect.h, 12, '#6B2416', '#FFB82E', 1.5);
    ctx.fillStyle = '#FFE8A6';
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('返回继续经营', closeRect.x + closeRect.w * 0.5, closeRect.y + closeRect.h * 0.5);
  }

  function drawBanquetModal(ctx, L, st) {
    _modalRects = {};
    ctx.fillStyle = 'rgba(12, 5, 4, 0.8)';
    ctx.fillRect(0, 0, L.w, L.h);

    var bq = st.activeBanquet || AIGCUtils.Config.BANQUETS[0];
    var mW = L.modalW;
    var mH = Math.min(L.maxModalH, 322);
    var mX = L.modalX;
    var mY = Math.max(L.topY + 8, Math.round(L.topY + (L.bottomY - L.topY - mH) * 0.5));

    fillRRect(ctx, mX, mY, mW, mH, 18, '#4A120C', '#FFD56A', 2.5);
    fillRRect(ctx, mX + 16, mY + 14, mW - 32, 34, 11, '#C82918', '#FFE382', 1.5);

    ctx.fillStyle = '#FFF5D0';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bq.title, mX + mW * 0.5, mY + 31);

    drawDishIcon(ctx, 'shrimp', mX + mW * 0.34, mY + 90, 22);
    drawDishIcon(ctx, 'chicken', mX + mW * 0.5, mY + 86, 24);
    drawDishIcon(ctx, 'pork', mX + mW * 0.66, mY + 90, 22);

    ctx.fillStyle = '#FFE4A6';
    ctx.font = '12px ' + FONT;
    drawWrapped(ctx, bq.subtitle, mX + mW * 0.5, mY + 122, mW - 44, 16, 2, 'center');

    fillRRect(ctx, mX + 24, mY + 156, mW - 48, 42, 11, 'rgba(26, 9, 7, 0.8)', '#FFB82E', 1.5);
    ctx.fillStyle = '#6CF2A5';
    ctx.font = 'bold 18px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('预计入账 +¥' + st.banquetReward + ' 营业额', mX + mW * 0.5, mY + 177);

    var accRect = { x: mX + 18, y: mY + 210, w: mW - 36, h: 46 };
    _modalRects.banquetAccept = accRect;
    var ag = ctx.createLinearGradient(accRect.x, accRect.y, accRect.x, accRect.y + accRect.h);
    ag.addColorStop(0, '#FFE06B');
    ag.addColorStop(1, '#F08518');
    fillRRect(ctx, accRect.x, accRect.y, accRect.w, accRect.h, 13, ag, '#FFF6CC', 2);
    ctx.fillStyle = '#3D1307';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('▶ 承接' + bq.tables + '桌喜宴大单', accRect.x + accRect.w * 0.5, accRect.y + accRect.h * 0.5);

    var ready = AIGCUtils.Game.isDeclineReady();
    var decRect = { x: mX + 18, y: mY + 264, w: mW - 36, h: 40 };
    _modalRects.banquetDecline = decRect;
    fillRRect(ctx, decRect.x, decRect.y, decRect.w, decRect.h, 11, ready ? '#5C261A' : '#3D221B', '#B57A52', 1.2);
    ctx.fillStyle = ready ? '#F2D6B8' : '#967A69';
    ctx.font = 'bold 12.5px ' + FONT;
    ctx.fillText(ready ? '婉拒，专注服务街坊散客' : '婉拒（稍候防误触）', decRect.x + decRect.w * 0.5, decRect.y + decRect.h * 0.5);
  }

  // 4项后厨设施升级弹窗（兼容 4 项紧凑排版零溢出）
  function drawUpgradeModal(ctx, L, st) {
    _modalRects = {};
    ctx.fillStyle = 'rgba(12, 5, 4, 0.8)';
    ctx.fillRect(0, 0, L.w, L.h);

    var list = AIGCUtils.Config.UPGRADES;
    var itemH = 70;
    var itemGap = 8;
    var mW = L.modalW;
    var mH = Math.min(L.maxModalH, 106 + list.length * (itemH + itemGap));
    var mX = L.modalX;
    var mY = Math.max(L.topY + 6, Math.round(L.topY + (L.bottomY - L.topY - mH) * 0.5));

    fillRRect(ctx, mX, mY, mW, mH, 18, '#38150E', '#FFD266', 2.2);
    ctx.fillStyle = '#FFE89E';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('后厨与门店升级 · 流动资金 ¥' + st.wallet, mX + mW * 0.5, mY + 26);

    var itemY = mY + 48;
    for (var i = 0; i < list.length; i += 1) {
      var u = list[i];
      var lv = st.upgrades[u.id] || 0;
      var cost = AIGCUtils.Game.getUpgradeCost(u.id);
      var canBuy = cost > 0 && st.wallet >= cost;
      var iy = itemY + i * (itemH + itemGap);

      fillRRect(ctx, mX + 14, iy, mW - 28, itemH, 12, '#FFF5E4', '#E5B468', 1.5);

      fillRRect(ctx, mX + 22, iy + 10, 42, 20, 7, '#C93018');
      ctx.fillStyle = '#FFF5DC';
      ctx.font = 'bold 10.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(u.badge, mX + 43, iy + 20);

      ctx.fillStyle = '#2B140C';
      ctx.font = 'bold 13.5px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText(u.name + ' Lv.' + lv + '/' + u.maxLevel, mX + 72, iy + 20);

      ctx.fillStyle = '#7D4A2A';
      ctx.font = '11px ' + FONT;
      ctx.fillText(u.desc, mX + 22, iy + 43);

      for (var p = 0; p < u.maxLevel; p += 1) {
        ctx.fillStyle = p < lv ? '#E87A1E' : '#DECBB0';
        ctx.fillRect(mX + 22 + p * 17, iy + 56, 12, 4.5);
      }

      var bRect = { x: mX + mW - 104, y: iy + 16, w: 82, h: 38 };
      _modalRects['upg_' + u.id] = bRect;
      fillRRect(ctx, bRect.x, bRect.y, bRect.w, bRect.h, 10, cost < 0 ? '#8C7A6B' : (canBuy ? '#2EB872' : '#B59E8C'));
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(cost < 0 ? '已满级' : ('¥' + cost + ' 升级'), bRect.x + bRect.w * 0.5, bRect.y + bRect.h * 0.5);
    }

    var closeRect = { x: mX + 20, y: mY + mH - 48, w: mW - 40, h: 38 };
    _modalRects.closeModal = closeRect;
    fillRRect(ctx, closeRect.x, closeRect.y, closeRect.w, closeRect.h, 12, '#6B2416', '#FFB82E', 1.5);
    ctx.fillStyle = '#FFE8A6';
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('返回灶台继续经营', closeRect.x + closeRect.w * 0.5, closeRect.y + closeRect.h * 0.5);
  }

  function drawRewardPreviewModal(ctx, L, st) {
    _modalRects = {};
    ctx.fillStyle = 'rgba(10, 4, 3, 0.86)';
    ctx.fillRect(0, 0, L.w, L.h);

    var pr = st.previewReward;
    if (!pr) return;

    var mW = L.modalW;
    var mH = 256;
    var mX = L.modalX;
    var mY = Math.max(L.topY + 12, Math.round(L.topY + (L.bottomY - L.topY - mH) * 0.5));

    fillRRect(ctx, mX, mY, mW, mH, 18, '#3D150E', '#FFD266', 2.4);
    ctx.fillStyle = '#FFE499';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶ ' + pr.title, mX + mW * 0.5, mY + 34);

    ctx.fillStyle = '#FFF2D6';
    ctx.font = '12.5px ' + FONT;
    drawWrapped(ctx, pr.desc, mX + mW * 0.5, mY + 60, mW - 44, 17, 2, 'center');

    ctx.fillStyle = '#D6B692';
    ctx.font = '11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('本地预览模式：可验证确认发奖或中途取消不发奖', mX + mW * 0.5, mY + 112);

    var okRect = { x: mX + 20, y: mY + 136, w: mW - 40, h: 46 };
    _modalRects.previewConfirm = okRect;
    fillRRect(ctx, okRect.x, okRect.y, okRect.w, okRect.h, 12, '#2EB872', '#C2FFE0', 1.8);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14.5px ' + FONT;
    ctx.fillText('确认完整观看并领取权益', okRect.x + okRect.w * 0.5, okRect.y + okRect.h * 0.5);

    var cancelRect = { x: mX + 20, y: mY + 192, w: mW - 40, h: 40 };
    _modalRects.previewCancel = cancelRect;
    fillRRect(ctx, cancelRect.x, cancelRect.y, cancelRect.w, cancelRect.h, 11, '#5C261A', '#C88D68', 1.3);
    ctx.fillStyle = '#F2D6B8';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('中途关闭（不发放奖励）', cancelRect.x + cancelRect.w * 0.5, cancelRect.y + cancelRect.h * 0.5);
  }

  function drawSceneEffects(ctx, L, st) {
    for (var i = 0; i < st.particles.length; i += 1) {
      var p = st.particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (var c = 0; c < st.flyingCoins.length; c += 1) {
      var fc = st.flyingCoins[c];
      if (fc.t < 0) continue;
      var u = Math.min(1, fc.t);
      var inv = 1 - u;
      var x = inv * inv * fc.sx + 2 * inv * u * fc.cx + u * u * fc.tx;
      var y = inv * inv * fc.sy + 2 * inv * u * fc.cy + u * u * fc.ty;
      ctx.fillStyle = '#FFD64C';
      ctx.strokeStyle = '#9E4C0A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (var f = 0; f < st.floatingTexts.length; f += 1) {
      var ft = st.floatingTexts[f];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.7)));
      ctx.font = 'bold ' + ft.size + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#3B1107';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    if (st.tierBanner) {
      var tb = st.tierBanner;
      var alpha = Math.min(1, tb.timer * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      var bw = Math.min(340, L.contentW);
      var bx = (L.w - bw) * 0.5;
      var by = L.stageRect.y + L.stageRect.h * 0.22;
      fillRRect(ctx, bx, by, bw, 72, 15, '#A81E12', '#FFE17D', 2.4);
      ctx.fillStyle = '#FFF5C4';
      ctx.font = 'bold 17px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('喜提' + tb.tier + '阶 · ' + tb.name + '！', L.w * 0.5, by + 25);
      ctx.fillStyle = '#FFD57A';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText('荣膺头衔「' + tb.title + '」 · 全场客单价暴涨！', L.w * 0.5, by + 51);
      ctx.restore();
    }
  }

  function drawToastOverlay(ctx, L, st) {
    if (!st.toast) return;
    var ta = Math.min(1, st.toast.timer * 2);
    ctx.save();
    ctx.globalAlpha = ta;
    ctx.font = 'bold 11.5px ' + FONT;
    var tw = Math.min(L.contentW - 10, ctx.measureText(st.toast.text).width + 26);
    var tx = (L.w - tw) * 0.5;
    // 置于顶部安全留白带（y=74，位于右上胶囊之下、所有 HUD/弹窗之上，绝不遮挡文字）
    var ty = Math.max(66, L.topY - 34);
    fillRRect(ctx, tx, ty, tw, 26, 13, 'rgba(24, 9, 7, 0.94)', '#FFB82E', 1.3);
    ctx.fillStyle = '#FFF2CF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.toast.text, L.w * 0.5, ty + 13);
    ctx.restore();
  }

  function renderFrame(gl) {
    var nowMs = AIGCUtils._now ? AIGCUtils._now() : Date.now();
    var dt = _lastTimeMs > 0 ? (nowMs - _lastTimeMs) * 0.001 : 0.016;
    _lastTimeMs = nowMs;

    AIGCUtils.Game.update(dt);

    var canvas = window.canvas;
    if (!canvas) return;
    var physW = canvas.width;
    var physH = canvas.height;
    if (!physW || !physH) return;
    if (!ensureOffscreen(physW, physH)) return;
    if (!ensureGlResources(gl)) return;

    var L = AIGCUtils.ScreenLayout.compute();
    var dpr = physW / Math.max(1, L.w);
    var ctx = _offCtx;
    var st = AIGCUtils.Game.state;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (st.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
    }

    var bg = ctx.createLinearGradient(0, 0, 0, L.h);
    bg.addColorStop(0, '#1D0D0A');
    bg.addColorStop(0.5, '#2E140E');
    bg.addColorStop(1, '#180B08');
    ctx.fillStyle = bg;
    ctx.fillRect(-10, -10, L.w + 20, L.h + 20);

    // 顶部安全区上方纯粹装饰灯笼串（无任何交互元素）
    ctx.strokeStyle = 'rgba(255, 200, 96, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.quadraticCurveTo(L.w * 0.5, 46, L.w, 24);
    ctx.stroke();
    drawLantern(ctx, L.w * 0.14, 40, 8, Math.sin(st.time * 2.1) * 0.08);
    drawLantern(ctx, L.w * 0.36, 46, 7, -Math.sin(st.time * 1.9) * 0.08);

    if (st.phase !== 'title' && st.phase !== 'ending') {
      drawTopHud(ctx, L, st);
    }

    drawRestaurantStage(ctx, L, st);

    if (st.phase === 'title') {
      drawTitleOverlay(ctx, L, st);
    } else if (st.phase === 'market') {
      drawMarketPhase(ctx, L, st);
    } else if (st.phase === 'cooking') {
      drawWokStation(ctx, L, st);
    }

    // 场景特效（粒子 / 飞金币 / 飘字 / 升阶横幅）置于弹窗与结算卡底层，永不遮挡阅读
    drawSceneEffects(ctx, L, st);

    if (st.phase === 'summary') {
      drawSummaryCard(ctx, L, st);
    } else if (st.phase === 'ending') {
      drawEndingScreen(ctx, L, st);
    }

    // 弹窗层（最高优先级）
    if (st.modal === 'rewardPreview') {
      drawRewardPreviewModal(ctx, L, st);
    } else if (st.modal === 'codex') {
      drawCodexModal(ctx, L, st);
    } else if (st.modal === 'story') {
      drawStoryModal(ctx, L, st);
    } else if (st.modal === 'boss') {
      drawBossModal(ctx, L, st);
    } else if (st.modal === 'banquet') {
      drawBanquetModal(ctx, L, st);
    } else if (st.modal === 'upgrade') {
      drawUpgradeModal(ctx, L, st);
    } else if (st.phase !== 'summary' && st.phase !== 'ending') {
      _modalRects = {};
    }

    // 轻量提示条置于顶部安全留白带，绝不遮挡任何弹窗或标题
    drawToastOverlay(ctx, L, st);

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
      if (gl.__cornerHooked) return true;
      var origClear = gl.clear.bind(gl);
      var rendering = false;
      var hookedClear = function (mask) {
        origClear(mask);
        if (mask !== gl.COLOR_BUFFER_BIT || rendering) return;
        rendering = true;
        try { renderFrame(gl); } finally { rendering = false; }
      };
      try { gl.clear = hookedClear; } catch (e) {}
      if (gl.clear !== hookedClear) return true;
      gl.__cornerHooked = true;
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
