(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var FONT = '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif';

  function rrect(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 8, Math.max(0, w * 0.5), Math.max(0, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawOutlinedText(ctx, text, x, y, fill, stroke, lineW) {
    ctx.lineWidth = lineW || 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke || '#2B1408';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill || '#FFF8EB';
    ctx.fillText(text, x, y);
  }

  function drawCoinIcon(ctx, cx, cy, r) {
    ctx.save();
    ctx.fillStyle = '#D98E16';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C47710';
    var sq = r * 0.34;
    ctx.fillRect(cx - sq, cy - sq, sq * 2, sq * 2);
    ctx.strokeStyle = '#FFF9D6';
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.65, -Math.PI * 0.8, -Math.PI * 0.25);
    ctx.stroke();
    ctx.restore();
  }

  function wrapChineseLines(ctx, text, maxW, maxLines) {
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
        if (maxLines && lines.length >= maxLines) {
          var last = lines[lines.length - 1];
          if (last.length > 1) lines[lines.length - 1] = last.slice(0, last.length - 1) + '…';
          return lines;
        }
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var tail = lines[maxLines - 1];
      if (tail.length > 1) lines[maxLines - 1] = tail.slice(0, tail.length - 1) + '…';
    }
    return lines;
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines) {
    var lines = wrapChineseLines(ctx, text, maxW, maxLines);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * lineH);
    }
    return lines.length * lineH;
  }

  // Procedural Expressive Character Emotional Portrait Badge (with res/art/ hot-swap support)
  function drawCharacterPortrait(ctx, charId, mood, cx, cy, r) {
    var ext = AIGCUtils.ArtSlots ? AIGCUtils.ArtSlots.get('char-' + charId) : null;
    ctx.save();
    // Outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = mood === 'angry' ? '#E74C3C' : (mood === 'proud' ? '#FFD95A' : '#E89B2D');
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    if (ext) {
      ctx.drawImage(ext, cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      return;
    }

    var chars = (AIGCUtils.StoryData && AIGCUtils.StoryData.CHARACTERS) || {};
    var c = chars[charId] || chars.boss || {
      skin: '#F4C7A1', hair: '#2B1D14', outfit: '#C83E2B', accent: '#FFD95A', hat: 'bandana'
    };

    // Portrait backdrop gradient by mood
    var bg = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r * 1.1);
    if (mood === 'angry' || mood === 'shocked') {
      bg.addColorStop(0, '#78281F');
      bg.addColorStop(1, '#2C0E0A');
    } else if (mood === 'proud' || mood === 'happy') {
      bg.addColorStop(0, '#A8621E');
      bg.addColorStop(1, '#3D200C');
    } else {
      bg.addColorStop(0, '#4E395A');
      bg.addColorStop(1, '#201628');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Shoulders & outfit
    ctx.fillStyle = c.outfit;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.92, r * 0.84, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    // Collar accent
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = Math.max(2, r * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.24, cy + r * 0.44);
    ctx.lineTo(cx, cy + r * 0.68);
    ctx.lineTo(cx + r * 0.24, cy + r * 0.44);
    ctx.stroke();

    // Head
    var hr = r * 0.46;
    var hy = cy - r * 0.05;
    ctx.fillStyle = mood === 'angry' ? '#E58A6E' : c.skin;
    ctx.beginPath();
    ctx.arc(cx, hy, hr, 0, Math.PI * 2);
    ctx.fill();

    // Hair / Hat
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(cx, hy - hr * 0.15, hr * 1.04, Math.PI, Math.PI * 2);
    ctx.fill();

    if (c.hat === 'bandana') {
      ctx.fillStyle = '#C83E2B';
      ctx.fillRect(cx - hr * 1.02, hy - hr * 0.65, hr * 2.04, hr * 0.34);
      ctx.fillStyle = '#FFD95A';
      ctx.fillRect(cx - hr * 0.4, hy - hr * 0.56, hr * 0.8, hr * 0.16);
    } else if (c.hat === 'hardhat') {
      ctx.fillStyle = '#FFD23F';
      ctx.beginPath();
      ctx.arc(cx, hy - hr * 0.3, hr * 1.08, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - hr * 1.2, hy - hr * 0.36, hr * 2.4, hr * 0.2);
    } else if (c.hat === 'helmet') {
      ctx.fillStyle = '#F4B41A';
      ctx.beginPath();
      ctx.arc(cx, hy - hr * 0.22, hr * 1.12, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fill();
    } else if (c.hat === 'visor' || c.hat === 'cap') {
      ctx.fillStyle = c.hat === 'visor' ? '#1E4E79' : '#B85A1C';
      ctx.beginPath();
      ctx.arc(cx, hy - hr * 0.26, hr * 1.06, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - hr * 0.2, hy - hr * 0.34, hr * 1.35, hr * 0.18);
    } else if (c.hat === 'bun') {
      ctx.fillStyle = c.hair;
      ctx.beginPath();
      ctx.arc(cx, hy - hr * 1.08, hr * 0.36, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.hat === 'ponytail') {
      ctx.fillStyle = c.hair;
      ctx.beginPath();
      ctx.ellipse(cx + hr * 0.88, hy - hr * 0.1, hr * 0.34, hr * 0.64, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes & Brows by mood
    var eyeY = hy - hr * 0.02;
    var eyeDx = hr * 0.36;
    ctx.strokeStyle = '#24160E';
    ctx.fillStyle = '#24160E';
    ctx.lineWidth = Math.max(1.6, r * 0.065);

    if (mood === 'happy' || mood === 'warm') {
      // Smiling curved eyes
      for (var s = -1; s <= 1; s += 2) {
        ctx.beginPath();
        ctx.arc(cx + s * eyeDx, eyeY + 1, hr * 0.15, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
      // Rosy cheeks
      ctx.fillStyle = 'rgba(231,76,60,0.28)';
      ctx.beginPath();
      ctx.arc(cx - hr * 0.52, eyeY + hr * 0.24, hr * 0.18, 0, Math.PI * 2);
      ctx.arc(cx + hr * 0.52, eyeY + hr * 0.24, hr * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(cx - eyeDx, eyeY, hr * 0.11, 0, Math.PI * 2);
      ctx.arc(cx + eyeDx, eyeY, hr * 0.11, 0, Math.PI * 2);
      ctx.fill();
      if (mood === 'angry') {
        ctx.beginPath();
        ctx.moveTo(cx - eyeDx - 4, eyeY - hr * 0.26);
        ctx.lineTo(cx - eyeDx + 4, eyeY - hr * 0.12);
        ctx.moveTo(cx + eyeDx + 4, eyeY - hr * 0.26);
        ctx.lineTo(cx + eyeDx - 4, eyeY - hr * 0.12);
        ctx.stroke();
      } else if (mood === 'worried' || mood === 'shocked') {
        ctx.beginPath();
        ctx.moveTo(cx - eyeDx - 4, eyeY - hr * 0.16);
        ctx.lineTo(cx - eyeDx + 4, eyeY - hr * 0.26);
        ctx.moveTo(cx + eyeDx + 4, eyeY - hr * 0.16);
        ctx.lineTo(cx + eyeDx - 4, eyeY - hr * 0.26);
        ctx.stroke();
      }
    }

    // Glasses for office manager
    if (c.hat === 'glasses') {
      ctx.strokeStyle = '#1E2749';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - eyeDx - hr * 0.22, eyeY - hr * 0.16, hr * 0.42, hr * 0.3);
      ctx.strokeRect(cx + eyeDx - hr * 0.20, eyeY - hr * 0.16, hr * 0.42, hr * 0.3);
      ctx.beginPath();
      ctx.moveTo(cx - eyeDx + hr * 0.2, eyeY);
      ctx.lineTo(cx + eyeDx - hr * 0.2, eyeY);
      ctx.stroke();
    }

    // Mouth by mood
    var my = hy + hr * 0.38;
    ctx.strokeStyle = '#6D2E1C';
    ctx.lineWidth = Math.max(1.8, r * 0.07);
    ctx.beginPath();
    if (mood === 'happy' || mood === 'proud' || mood === 'warm') {
      ctx.arc(cx, my - hr * 0.08, hr * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (mood === 'shocked') {
      ctx.arc(cx, my + hr * 0.04, hr * 0.14, 0, Math.PI * 2);
    } else {
      ctx.arc(cx, my + hr * 0.2, hr * 0.22, 1.15 * Math.PI, 1.85 * Math.PI);
    }
    ctx.stroke();

    // Sweat drop on worried/shocked
    if (mood === 'worried' || mood === 'shocked') {
      ctx.fillStyle = '#74C0FC';
      ctx.beginPath();
      ctx.arc(cx + hr * 0.72, hy - hr * 0.25, hr * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function tagColor(tag) {
    if (tag.indexOf('↑') >= 0 || tag.indexOf('回旋镖') >= 0 || tag.indexOf('圆满') >= 0 || tag.indexOf('秘方') >= 0 || tag.indexOf('防红温') >= 0) {
      return { bg: 'rgba(46,204,113,0.22)', border: '#2ECC71', text: '#8CFFBA' };
    }
    if (tag.indexOf('↓') >= 0 || tag.indexOf('风险') >= 0 || tag.indexOf('危') >= 0 || tag.indexOf('隐患') >= 0 || tag.indexOf('反噬') >= 0) {
      return { bg: 'rgba(231,76,60,0.24)', border: '#E74C3C', text: '#FFA39B' };
    }
    return { bg: 'rgba(246,194,101,0.22)', border: '#F6C265', text: '#FFE4A3' };
  }

  // 1. Story / Industry Event Choice Modal
  function drawStoryChoiceModal(ctx, w, h, layout, st, hitRects) {
    var ev = st.activeEvent;
    if (!ev) return;

    ctx.fillStyle = 'rgba(12,6,3,0.78)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 22, 368);
    var topSafe = layout.topY + 4;
    var bottomSafe = layout.bottomLimit - 6;
    var maxH = bottomSafe - topSafe;
    var choices = ev.choices || [];
    var choiceH = choices.length >= 3 ? 74 : 84;
    var headerH = 82;
    var bodyH = 114;
    var mh = Math.min(maxH, headerH + bodyH + choices.length * (choiceH + 10) + 34);
    var mx = (w - mw) * 0.5;
    var my = topSafe + Math.max(0, (maxH - mh) * 0.42);

    rrect(ctx, mx, my, mw, mh, 18);
    var cardGrad = ctx.createLinearGradient(mx, my, mx, my + mh);
    cardGrad.addColorStop(0, '#3C2213');
    cardGrad.addColorStop(1, '#231209');
    ctx.fillStyle = cardGrad;
    ctx.fill();
    ctx.strokeStyle = ev.isArc ? '#FFD95A' : '#D98C36';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Top badge pill
    var badgeTxt = ev.isArc ? ('第 ' + st.save.day + ' 天 · 跨天剧情暗线') : ('第 ' + st.save.day + ' 天 · 凌晨3:30 行业抉择');
    rrect(ctx, mx + 14, my + 12, 168, 22, 11);
    ctx.fillStyle = ev.isArc ? '#C83E2B' : '#8C4D1E';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillStyle = '#FFF7E4';
    ctx.fillText(badgeTxt, mx + 14 + 84, my + 23);

    // Character emotional portrait on left
    var pr = 28;
    var px = mx + 18 + pr;
    var py = my + 66;
    drawCharacterPortrait(ctx, ev.character, ev.mood, px, py, pr);

    var chars = (AIGCUtils.StoryData && AIGCUtils.StoryData.CHARACTERS) || {};
    var cInfo = chars[ev.character] || { name: '五点掌柜', role: '早市同行' };

    // Title & character name
    var tx = px + pr + 12;
    var tw = mw - (tx - mx) - 14;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#FFE066';
    drawWrappedText(ctx, ev.title, tx, my + 40, tw, 19, 2);

    ctx.font = 'bold 11px ' + FONT;
    ctx.fillStyle = '#EBC592';
    ctx.fillText(cInfo.name + ' · ' + cInfo.role, tx, my + 82, tw);

    // Narrative body box
    var boxY = my + 104;
    var boxH = Math.min(106, mh - 120 - choices.length * (choiceH + 10));
    rrect(ctx, mx + 14, boxY, mw - 28, boxH, 12);
    ctx.fillStyle = 'rgba(20,10,5,0.65)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,155,45,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '13px ' + FONT;
    ctx.fillStyle = '#FFF4DF';
    drawWrappedText(ctx, ev.body, mx + 24, boxY + 10, mw - 48, 19, 5);

    // Choice cards with causal preview tags
    hitRects.storyChoices = [];
    var cy = boxY + boxH + 12;
    for (var i = 0; i < choices.length; i++) {
      var ch = choices[i];
      var rect = { x: mx + 14, y: cy, w: mw - 28, h: choiceH, index: i };
      hitRects.storyChoices.push(rect);

      rrect(ctx, rect.x, rect.y, rect.w, rect.h, 13);
      var btnG = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
      btnG.addColorStop(0, i === 0 ? '#5C3118' : '#432514');
      btnG.addColorStop(1, i === 0 ? '#3E1E0D' : '#2C170B');
      ctx.fillStyle = btnG;
      ctx.fill();
      ctx.strokeStyle = i === 0 ? '#F6C265' : '#A96D34';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Choice index dot
      ctx.fillStyle = i === 0 ? '#FFD95A' : '#D98C36';
      ctx.beginPath();
      ctx.arc(rect.x + 18, rect.y + 22, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillStyle = '#2B1408';
      ctx.fillText(String(i + 1), rect.x + 18, rect.y + 22.5);

      // Choice label
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillStyle = '#FFF8EB';
      drawWrappedText(ctx, ch.label, rect.x + 34, rect.y + 10, rect.w - 44, 17, 2);

      // Causal preview tags row
      var tags = ch.tags || [];
      var tagX = rect.x + 12;
      var tagY = rect.y + rect.h - 24;
      ctx.font = 'bold 10px ' + FONT;
      for (var t = 0; t < tags.length; t++) {
        var tg = tags[t];
        var tc = tagColor(tg);
        var tgW = Math.min(92, ctx.measureText(tg).width + 12);
        if (tagX + tgW > rect.x + rect.w - 8) break;
        rrect(ctx, tagX, tagY, tgW, 18, 9);
        ctx.fillStyle = tc.bg;
        ctx.fill();
        ctx.strokeStyle = tc.border;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = tc.text;
        ctx.fillText(tg, tagX + tgW * 0.5, tagY + 9.5, tgW - 4);
        tagX += tgW + 5;
      }

      cy += choiceH + 10;
    }
  }

  // 2. Immediate Narrative Choice Result Card
  function drawEventResultModal(ctx, w, h, layout, st, hitRects) {
    var res = st.activeResult;
    if (!res) return;

    ctx.fillStyle = 'rgba(12,6,3,0.78)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 28, 348);
    var mh = res.unlockedRecipeName ? 320 : 284;
    var mx = (w - mw) * 0.5;
    var my = layout.topY + Math.max(24, (layout.bottomLimit - layout.topY - mh) * 0.4);

    rrect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#311B0E';
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    drawCharacterPortrait(ctx, res.character, res.mood, mx + mw * 0.5, my + 48, 30);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText(res.title, mx + mw * 0.5, my + 94, mw - 24);

    // Result narrative text
    rrect(ctx, mx + 16, my + 112, mw - 32, 74, 12);
    ctx.fillStyle = 'rgba(18,9,4,0.68)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = '#FFF5E1';
    drawWrappedText(ctx, res.text, mx + 26, my + 122, mw - 52, 19, 3);

    // Stat delta chips
    var dy = my + 196;
    var deltas = res.deltas || [];
    var chipW = Math.min(80, (mw - 32 - Math.max(0, deltas.length - 1) * 6) / Math.max(1, deltas.length));
    var startX = mx + (mw - (deltas.length * chipW + Math.max(0, deltas.length - 1) * 6)) * 0.5;
    for (var i = 0; i < deltas.length; i++) {
      var d = deltas[i];
      var pos = d.val >= 0;
      var cx = startX + i * (chipW + 6);
      rrect(ctx, cx, dy, chipW, 24, 12);
      ctx.fillStyle = pos ? 'rgba(46,204,113,0.22)' : 'rgba(231,76,60,0.24)';
      ctx.fill();
      ctx.strokeStyle = pos ? '#2ECC71' : '#E74C3C';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 11px ' + FONT;
      ctx.fillStyle = pos ? '#9CFFBE' : '#FFA69E';
      ctx.fillText(d.label + (pos ? '+' : '') + d.val, cx + chipW * 0.5, dy + 12.5, chipW - 4);
    }

    if (res.unlockedRecipeName) {
      rrect(ctx, mx + 20, dy + 32, mw - 40, 26, 10);
      ctx.fillStyle = 'rgba(255,217,90,0.2)';
      ctx.fill();
      ctx.strokeStyle = '#FFD95A';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillStyle = '#FFE066';
      ctx.fillText('新秘方收录：' + res.unlockedRecipeName, mx + mw * 0.5, dy + 45.5, mw - 50);
    }

    var okBtn = { x: mx + 24, y: my + mh - 56, w: mw - 48, h: 42 };
    hitRects.eventResultOk = okBtn;
    rrect(ctx, okBtn.x, okBtn.y, okBtn.w, okBtn.h, 21);
    var g = ctx.createLinearGradient(okBtn.x, okBtn.y, okBtn.x, okBtn.y + okBtn.h);
    g.addColorStop(0, '#E89B2D');
    g.addColorStop(1, '#C83E2B');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#FFFDF5';
    ctx.fillText('点此起锅开摊 (05:00)', okBtn.x + okBtn.w * 0.5, okBtn.y + okBtn.h * 0.5);
  }

  // 3. Every-5-Day Boss Exam Intro Modal
  function drawBossIntroModal(ctx, w, h, layout, st, hitRects) {
    var boss = st.activeBossExam;
    if (!boss) return;

    ctx.fillStyle = 'rgba(14,5,3,0.82)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 26, 356);
    var mh = 340;
    var mx = (w - mw) * 0.5;
    var my = layout.topY + Math.max(20, (layout.bottomLimit - layout.topY - mh) * 0.4);

    rrect(ctx, mx, my, mw, mh, 18);
    var grad = ctx.createLinearGradient(mx, my, mx, my + mh);
    grad.addColorStop(0, '#5C1912');
    grad.addColorStop(1, '#230D09');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Red-Gold Stamp Ribbon
    rrect(ctx, mx + mw * 0.5 - 84, my - 13, 168, 28, 14);
    ctx.fillStyle = '#D63826';
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('每5天高潮 · 生死大考', mx + mw * 0.5, my + 1);

    drawCharacterPortrait(ctx, boss.character, boss.mood, mx + mw * 0.5, my + 56, 30);

    ctx.font = 'bold 16px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText(boss.title, mx + mw * 0.5, my + 104, mw - 24);

    ctx.font = 'bold 12px ' + FONT;
    ctx.fillStyle = '#FFB59E';
    ctx.fillText(boss.subtitle, mx + mw * 0.5, my + 125);

    rrect(ctx, mx + 16, my + 140, mw - 32, 74, 12);
    ctx.fillStyle = 'rgba(20,8,5,0.68)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = '#FFF4DF';
    drawWrappedText(ctx, boss.desc, mx + 26, my + 150, mw - 52, 19, 3);

    // Objective pills
    var py = my + 224;
    var halfW = (mw - 42) * 0.5;
    rrect(ctx, mx + 16, py, halfW, 42, 10);
    ctx.fillStyle = 'rgba(255,217,90,0.16)';
    ctx.fill();
    ctx.strokeStyle = '#F6C265';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillStyle = '#F7C986';
    ctx.fillText('本日冲刺目标', mx + 16 + halfW * 0.5, py + 14);
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('营收 ' + boss.targetRevenue, mx + 16 + halfW * 0.5, py + 31);

    rrect(ctx, mx + 26 + halfW, py, halfW, 42, 10);
    ctx.fillStyle = 'rgba(231,76,60,0.2)';
    ctx.fill();
    ctx.strokeStyle = '#E74C3C';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillStyle = '#FFB5A8';
    ctx.fillText('收摊需结费用', mx + 26 + halfW * 1.5, py + 14);
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#FFF5E1';
    ctx.fillText(boss.fee > 0 ? ('-' + boss.fee + ' 资金') : '终局荣誉战', mx + 26 + halfW * 1.5, py + 31);

    var goBtn = { x: mx + 24, y: my + mh - 56, w: mw - 48, h: 42 };
    hitRects.bossStart = goBtn;
    rrect(ctx, goBtn.x, goBtn.y, goBtn.w, goBtn.h, 21);
    var bg = ctx.createLinearGradient(goBtn.x, goBtn.y, goBtn.x, goBtn.y + goBtn.h);
    bg.addColorStop(0, '#F5B335');
    bg.addColorStop(1, '#C83E2B');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#FFF2C2';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillStyle = '#FFFDF5';
    ctx.fillText('拉响早市铃 · 起锅迎考!', goBtn.x + goBtn.w * 0.5, goBtn.y + goBtn.h * 0.5);
  }

  // 4. Daily Settlement Card (09:00 收摊)
  function drawSettlementModal(ctx, w, h, layout, st, hitRects) {
    ctx.fillStyle = 'rgba(14,7,4,0.82)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 22, 366);
    var hasBoss = Boolean(st.lastBossOutcome);
    var mh = Math.min(layout.bottomLimit - layout.topY - 10, hasBoss ? 474 : 422);
    var mx = (w - mw) * 0.5;
    var my = layout.topY + Math.max(4, (layout.bottomLimit - layout.topY - mh) * 0.45);

    rrect(ctx, mx, my, mw, mh, 18);
    var grad = ctx.createLinearGradient(mx, my, mx, my + mh);
    grad.addColorStop(0, '#442412');
    grad.addColorStop(1, '#241209');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    var tierCfg = AIGCUtils.Game.getTierConfig(st.save.shopTier);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('09:00 收摊账单 · 第 ' + st.save.day + '/25 天', mx + mw * 0.5, my + 24);
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillStyle = '#F7C986';
    ctx.fillText(st.dayCfg.title + ' · ' + tierCfg.name, mx + mw * 0.5, my + 44, mw - 24);

    // Big day revenue card
    var revY = my + 60;
    rrect(ctx, mx + 14, revY, mw - 28, 72, 13);
    ctx.fillStyle = 'rgba(20,10,5,0.72)';
    ctx.fill();
    ctx.strokeStyle = '#E89B2D';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = 'bold 12px ' + FONT;
    ctx.fillStyle = '#F7C986';
    ctx.fillText('本日早市营业额', mx + mw * 0.5, revY + 18);
    ctx.font = 'bold 30px ' + FONT;
    drawOutlinedText(ctx, '+' + st.dayRevenue, mx + mw * 0.5, revY + 48, '#FFE066', '#3B1907', 4);

    // 4-stat snapshot & overnight notes
    var statY = revY + 80;
    var ov = st.lastOvernightSummary || { freshLoss: 10, energyDrain: 10 };
    var stats = [
      { label: '手头资金', val: String(st.save.bankRevenue), color: '#FFE066' },
      { label: '鲜度(-' + ov.freshLoss + ')', val: Math.round(st.freshness) + '%', color: st.freshness < 35 ? '#FF7B7B' : '#8CFFBA' },
      { label: '口碑', val: String(Math.round(st.reputation)), color: '#FFD95A' },
      { label: '精力(-' + ov.energyDrain + ')', val: String(Math.round(st.energy)), color: st.energy < 30 ? '#FF7B7B' : '#74C0FC' }
    ];
    var sw = (mw - 28 - 18) / 4;
    for (var s = 0; s < 4; s++) {
      var sx = mx + 14 + s * (sw + 6);
      rrect(ctx, sx, statY, sw, 44, 9);
      ctx.fillStyle = 'rgba(255,248,235,0.08)';
      ctx.fill();
      ctx.font = 'bold 10px ' + FONT;
      ctx.fillStyle = '#DEC09A';
      ctx.fillText(stats[s].label, sx + sw * 0.5, statY + 14, sw - 4);
      ctx.font = 'bold 14px ' + FONT;
      ctx.fillStyle = stats[s].color;
      ctx.fillText(stats[s].val, sx + sw * 0.5, statY + 32, sw - 4);
    }

    var cursorY = statY + 52;

    // Boss exam result stamp if Boss day
    if (hasBoss) {
      var bo = st.lastBossOutcome;
      rrect(ctx, mx + 14, cursorY, mw - 28, 52, 10);
      ctx.fillStyle = bo.passed ? 'rgba(46,204,113,0.18)' : 'rgba(231,76,60,0.22)';
      ctx.fill();
      ctx.strokeStyle = bo.passed ? '#2ECC71' : '#E74C3C';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillStyle = bo.passed ? '#8CFFBA' : '#FFA39B';
      ctx.fillText(bo.passed ? '【生死考通过!】' : '【惊险渡劫】', mx + 22, cursorY + 7);
      ctx.font = '11px ' + FONT;
      ctx.fillStyle = '#FFF5E1';
      drawWrappedText(ctx, bo.text, mx + 22, cursorY + 24, mw - 44, 14, 2);
      cursorY += 60;
    }

    // 4th Rewarded Button: Double Day Revenue
    var dblBtn = { x: mx + 16, y: cursorY, w: mw - 32, h: 44 };
    hitRects.settleDouble = dblBtn;
    rrect(ctx, dblBtn.x, dblBtn.y, dblBtn.w, dblBtn.h, 22);
    var dg = ctx.createLinearGradient(dblBtn.x, dblBtn.y, dblBtn.x, dblBtn.y + dblBtn.h);
    dg.addColorStop(0, st.dayDoubleClaimed ? '#5E4B3B' : '#F6B93B');
    dg.addColorStop(1, st.dayDoubleClaimed ? '#423328' : '#D46B1E');
    ctx.fillStyle = dg;
    ctx.fill();
    ctx.strokeStyle = st.dayDoubleClaimed ? '#8A735E' : '#FFF1B8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillStyle = st.dayDoubleClaimed ? '#BCA68E' : '#2E1405';
    ctx.fillText(st.dayDoubleClaimed ? '本日双倍营收已入账' : '▶ 早市收摊营业额双倍领取', dblBtn.x + dblBtn.w * 0.5, dblBtn.y + dblBtn.h * 0.5);

    // Mid Action Row: Upgrade | Codex | Share | Record
    var midY = dblBtn.y + dblBtn.h + 10;
    var actGap = 6;
    var actW = (mw - 32 - actGap * 3) / 4;
    var actions = [
      { key: 'settleUpgrade', label: '扩店/休整', fill: '#3A6B5C' },
      { key: 'settleCodex', label: '图鉴档案', fill: '#5B4578' },
      { key: 'settleShare', label: '炫耀战报', fill: '#8A4A28' },
      { key: 'settleRecord', label: '晒高光', fill: '#4E3727' }
    ];
    for (var a = 0; a < actions.length; a++) {
      var ab = { x: mx + 16 + a * (actW + actGap), y: midY, w: actW, h: 34 };
      hitRects[actions[a].key] = ab;
      rrect(ctx, ab.x, ab.y, ab.w, ab.h, 10);
      ctx.fillStyle = actions[a].fill;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,224,102,0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = 'bold 11px ' + FONT;
      ctx.fillStyle = '#FFF7E4';
      ctx.fillText(actions[a].label, ab.x + ab.w * 0.5, ab.y + ab.h * 0.5, ab.w - 4);
    }

    // Secondary non-rewarded Next Day button (0.8s delay)
    var canNext = AIGCUtils.Game.canActivateSecondaryBtn();
    var nextBtn = { x: mx + 16, y: my + mh - 50, w: mw - 32, h: 40 };
    hitRects.settleNext = nextBtn;
    rrect(ctx, nextBtn.x, nextBtn.y, nextBtn.w, nextBtn.h, 20);
    ctx.fillStyle = canNext ? '#C83E2B' : 'rgba(130,65,45,0.45)';
    ctx.fill();
    ctx.strokeStyle = canNext ? '#FFD95A' : 'rgba(255,217,90,0.3)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillStyle = canNext ? '#FFFDF5' : '#C8A88A';
    var nextTxt = st.save.day >= 25 ? '查看终局 · 发家致富人生战报' : ('直接收摊 · 备料第 ' + (st.save.day + 1) + ' 天');
    ctx.fillText(nextTxt, nextBtn.x + nextBtn.w * 0.5, nextBtn.y + nextBtn.h * 0.5);
  }

  // 5. Final Ending Report Card (25天终局 · 发家致富人生战报卡)
  function drawEndingReportModal(ctx, w, h, layout, st, hitRects) {
    var rep = st.lastEndReport;
    if (!rep) return;
    var end = rep.ending;

    ctx.fillStyle = 'rgba(10,5,3,0.88)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 20, 372);
    var topSafe = layout.topY + 2;
    var availH = layout.bottomLimit - topSafe - 4;
    var mh = Math.min(availH, 558);
    var mx = (w - mw) * 0.5;
    var my = topSafe + Math.max(0, (availH - mh) * 0.5);

    rrect(ctx, mx, my, mw, mh, 18);
    var bg = ctx.createLinearGradient(mx, my, mx, my + mh);
    bg.addColorStop(0, '#4F2411');
    bg.addColorStop(0.5, '#2E160B');
    bg.addColorStop(1, '#1C0D06');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = end.badgeColor || '#FFD95A';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner gold hairline frame
    rrect(ctx, mx + 6, my + 6, mw - 12, mh - 12, 13);
    ctx.strokeStyle = 'rgba(255,217,90,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Header ribbon
    rrect(ctx, mx + mw * 0.5 - 98, my + 12, 196, 24, 12);
    ctx.fillStyle = '#C83E2B';
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('25天发家致富人生战报 · ' + end.tier, mx + mw * 0.5, my + 24.5, 188);

    // Final Title
    ctx.font = 'bold 18px ' + FONT;
    drawOutlinedText(ctx, end.title, mx + mw * 0.5, my + 54, '#FFE066', '#2B1206', 3.5);
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillStyle = '#F7C986';
    ctx.fillText(end.subtitle, mx + mw * 0.5, my + 74, mw - 28);

    // Big KPI Row: Lifetime Revenue + Beat %
    var kpiY = my + 88;
    var kw = (mw - 34) * 0.5;
    rrect(ctx, mx + 14, kpiY, kw, 52, 11);
    ctx.fillStyle = 'rgba(255,217,90,0.14)';
    ctx.fill();
    ctx.strokeStyle = '#E89B2D';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = 'bold 10px ' + FONT;
    ctx.fillStyle = '#F7C986';
    ctx.fillText('25天总营业额', mx + 14 + kw * 0.5, kpiY + 15);
    ctx.font = 'bold 21px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText(String(st.save.lifetimeRevenue), mx + 14 + kw * 0.5, kpiY + 37);

    rrect(ctx, mx + 20 + kw, kpiY, kw, 52, 11);
    ctx.fillStyle = 'rgba(46,204,113,0.16)';
    ctx.fill();
    ctx.strokeStyle = '#2ECC71';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = 'bold 10px ' + FONT;
    ctx.fillStyle = '#A8F5C8';
    ctx.fillText('全城创业击败率', mx + 20 + kw * 1.5, kpiY + 15);
    ctx.font = 'bold 21px ' + FONT;
    ctx.fillStyle = '#8CFFBA';
    ctx.fillText('击败 ' + rep.beatPct + '%', mx + 20 + kw * 1.5, kpiY + 37);

    // 4-Stat mini pills
    var spY = kpiY + 58;
    var tierCfg = AIGCUtils.Game.getTierConfig(st.save.shopTier);
    var pills = [
      '店铺 ' + tierCfg.shortName,
      '口碑 ' + Math.round(st.reputation),
      '良心 ' + Math.round(st.conscience),
      '结局 ' + st.save.meta.unlockedEndings.length + '/6'
    ];
    var pw = (mw - 28 - 15) / 4;
    for (var p = 0; p < 4; p++) {
      var px = mx + 14 + p * (pw + 5);
      rrect(ctx, px, spY, pw, 24, 8);
      ctx.fillStyle = 'rgba(255,248,235,0.09)';
      ctx.fill();
      ctx.font = 'bold 10px ' + FONT;
      ctx.fillStyle = '#FFE4A3';
      ctx.fillText(pills[p], px + pw * 0.5, spY + 12.5, pw - 4);
    }

    // Ending Summary
    var sumY = spY + 30;
    rrect(ctx, mx + 14, sumY, mw - 28, 72, 10);
    ctx.fillStyle = 'rgba(18,9,4,0.68)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = '#FFF5E1';
    drawWrappedText(ctx, end.summary, mx + 22, sumY + 8, mw - 44, 16, 4);

    // 3-Arc Boomerang Causal Recap Box + Career Stamps + Replay Hint
    var arcY = sumY + 78;
    var arcH = Math.max(100, mh - (arcY - my) - 106);
    rrect(ctx, mx + 14, arcY, mw - 28, arcH, 10);
    ctx.fillStyle = 'rgba(255,217,90,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,90,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = 'bold 11px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('关键暗线回旋镖因果回顾：', mx + 22, arcY + 8);

    ctx.font = '11px ' + FONT;
    ctx.fillStyle = '#F7DEC0';
    var recaps = rep.recaps || [];
    for (var r = 0; r < recaps.length; r++) {
      ctx.fillText('• ' + recaps[r], mx + 22, arcY + 26 + r * 18, mw - 44);
    }

    // Divider + Career Stats Row inside Recap Box
    var divY = arcY + 84;
    if (arcH >= 136) {
      ctx.strokeStyle = 'rgba(255,217,90,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mx + 22, divY);
      ctx.lineTo(mx + mw - 22, divY);
      ctx.stroke();

      var metaChips = [
        '服务 ' + (st.save.totalServed || 0) + ' 位食客',
        '大考 ' + (st.bossPassedCount || 0) + '/5 通过',
        '秘方 ' + st.save.meta.unlockedRecipes.length + '/10 收录'
      ];
      var mcw = (mw - 44 - 10) / 3;
      for (var mc = 0; mc < 3; mc++) {
        var mcx = mx + 22 + mc * (mcw + 5);
        rrect(ctx, mcx, divY + 8, mcw, 22, 7);
        ctx.fillStyle = 'rgba(255,248,235,0.08)';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 10px ' + FONT;
        ctx.fillStyle = '#FFE4A3';
        ctx.fillText(metaChips[mc], mcx + mcw * 0.5, divY + 19.5, mcw - 4);
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '10px ' + FONT;
      ctx.fillStyle = '#D7B996';
      drawWrappedText(ctx, end.replayHint || '', mx + 22, divY + 36, mw - 44, 14, 2);
    }

    // Social Row: Share | Record | Shortcut | Codex
    var rowY = my + mh - 98;
    var rgap = 6;
    var rbw = (mw - 28 - rgap * 3) / 4;
    var socialBtns = [
      { key: 'endShare', label: '转发战报', fill: '#C83E2B' },
      { key: 'endRecord', label: '高光录屏', fill: '#8A4A28' },
      { key: 'endShortcut', label: '加桌面', fill: '#2E6B5E' },
      { key: 'endCodex', label: '成就图鉴', fill: '#5B4578' }
    ];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var sb = 0; sb < socialBtns.length; sb++) {
      var rect = { x: mx + 14 + sb * (rbw + rgap), y: rowY, w: rbw, h: 36 };
      hitRects[socialBtns[sb].key] = rect;
      rrect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fillStyle = socialBtns[sb].fill;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,224,102,0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = 'bold 11px ' + FONT;
      ctx.fillStyle = '#FFF8EB';
      ctx.fillText(socialBtns[sb].label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5, rect.w - 4);
    }

    // Big Replay Button (New Run keeping Codex & Endings!)
    var repBtn = { x: mx + 14, y: my + mh - 52, w: mw - 28, h: 40 };
    hitRects.endReplay = repBtn;
    rrect(ctx, repBtn.x, repBtn.y, repBtn.w, repBtn.h, 20);
    var rg = ctx.createLinearGradient(repBtn.x, repBtn.y, repBtn.x, repBtn.y + repBtn.h);
    rg.addColorStop(0, '#F5B335');
    rg.addColorStop(1, '#D46B1E');
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = '#FFF4C2';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#2B1205';
    ctx.fillText('开启二刷传奇（保留图鉴与结局）', repBtn.x + repBtn.w * 0.5, repBtn.y + repBtn.h * 0.5);
  }

  // 6. Upgrade + 5-Tier Roadmap + Prep Boost Modal
  function drawUpgradeModal(ctx, w, h, layout, st, hitRects) {
    ctx.fillStyle = 'rgba(12,6,3,0.8)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 20, 368);
    var topSafe = layout.topY + 4;
    var availH = layout.bottomLimit - topSafe - 4;
    var mh = Math.min(availH, 540);
    var mx = (w - mw) * 0.5;
    var my = topSafe + Math.max(0, (availH - mh) * 0.45);

    rrect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#2E190E';
    ctx.fill();
    ctx.strokeStyle = '#E89B2D';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Header
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('扩店设备 & 每日整备', mx + 16, my + 24);
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillStyle = '#F7C986';
    ctx.fillText('手头资金：' + st.save.bankRevenue + ' · 累计：' + st.save.lifetimeRevenue, mx + 16, my + 44);

    // Close button
    var closeBtn = { x: mx + mw - 42, y: my + 12, w: 30, h: 30 };
    hitRects.modalClose = closeBtn;
    rrect(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 15);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillStyle = '#FFF7E4';
    ctx.fillText('×', closeBtn.x + 15, closeBtn.y + 15.5);

    // 5-Tier visual progress strip
    var tierY = my + 60;
    var tiers = AIGCUtils.Config.SHOP_TIERS;
    var tw = (mw - 28 - 16) / 5;
    for (var ti = 0; ti < tiers.length; ti++) {
      var tcfg = tiers[ti];
      var unlocked = st.save.shopTier >= tcfg.tier;
      var tx = mx + 14 + ti * (tw + 4);
      rrect(ctx, tx, tierY, tw, 34, 8);
      ctx.fillStyle = unlocked ? 'rgba(246,194,101,0.24)' : 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = unlocked ? '#FFD95A' : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = 'bold 10px ' + FONT;
      ctx.fillStyle = unlocked ? '#FFE066' : '#A68E7A';
      ctx.fillText(tcfg.shortName, tx + tw * 0.5, tierY + 12, tw - 4);
      ctx.font = '9px ' + FONT;
      ctx.fillStyle = unlocked ? '#8CFFBA' : '#8A7362';
      ctx.fillText(unlocked ? '已达' : String(tcfg.unlockRevenue), tx + tw * 0.5, tierY + 25, tw - 4);
    }

    // 6 Equipment Upgrade Rows
    var listY = tierY + 42;
    var prepH = 44;
    var ups = AIGCUtils.Config.UPGRADES;
    var rowGap = 6;
    var rowH = Math.floor((mh - (listY - my) - prepH - 22 - rowGap * (ups.length - 1)) / ups.length);
    rowH = Math.max(46, Math.min(58, rowH));
    hitRects.upgradeBtns = [];

    for (var i = 0; i < ups.length; i++) {
      var u = ups[i];
      var lv = st.save.upgrades[u.id] || 0;
      var isMax = lv >= u.maxLevel;
      var cost = isMax ? 0 : u.costs[lv];
      var canBuy = !isMax && st.save.bankRevenue >= cost;
      var ry = listY + i * (rowH + rowGap);

      rrect(ctx, mx + 14, ry, mw - 28, rowH, 10);
      ctx.fillStyle = 'rgba(20,10,5,0.68)';
      ctx.fill();
      ctx.strokeStyle = canBuy ? '#F6C265' : 'rgba(216,141,52,0.32)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillStyle = '#FFF5E1';
      ctx.fillText(u.name + '  Lv.' + lv + '/' + u.maxLevel, mx + 22, ry + rowH * 0.34, mw - 122);

      ctx.font = '10px ' + FONT;
      ctx.fillStyle = '#D7B996';
      ctx.fillText(u.desc, mx + 22, ry + rowH * 0.72, mw - 122);

      var btn = { id: u.id, x: mx + mw - 94, y: ry + (rowH - 32) * 0.5, w: 72, h: 32 };
      hitRects.upgradeBtns.push(btn);
      rrect(ctx, btn.x, btn.y, btn.w, btn.h, 16);
      ctx.fillStyle = isMax ? '#3E5C45' : (canBuy ? '#E89B2D' : '#4C3629');
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillStyle = isMax ? '#A8F5C8' : (canBuy ? '#2B1205' : '#9E8570');
      ctx.fillText(isMax ? '已满级' : ('升级 ' + cost), btn.x + btn.w * 0.5, btn.y + btn.h * 0.5);
    }

    // Bottom 2 Quick Prep Actions: Buy Fresh Stock / Rest Energy
    var prepY = my + mh - prepH - 10;
    var halfW = (mw - 34) * 0.5;
    var freshBtn = { x: mx + 14, y: prepY, w: halfW, h: prepH - 4 };
    var restBtn = { x: mx + 20 + halfW, y: prepY, w: halfW, h: prepH - 4 };
    hitRects.prepFresh = freshBtn;
    hitRects.prepRest = restBtn;

    rrect(ctx, freshBtn.x, freshBtn.y, freshBtn.w, freshBtn.h, 11);
    ctx.fillStyle = st.save.bankRevenue >= 60 ? '#276B53' : '#3C2E26';
    ctx.fill();
    ctx.strokeStyle = '#5EE2A0';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillStyle = '#FFF8EB';
    ctx.fillText('采头锅鲜货 (-60)', freshBtn.x + freshBtn.w * 0.5, freshBtn.y + 13);
    ctx.font = '10px ' + FONT;
    ctx.fillStyle = '#A8F5C8';
    ctx.fillText('鲜度 +28 (当前' + Math.round(st.freshness) + '%)', freshBtn.x + freshBtn.w * 0.5, freshBtn.y + 29);

    rrect(ctx, restBtn.x, restBtn.y, restBtn.w, restBtn.h, 11);
    ctx.fillStyle = st.save.bankRevenue >= 55 ? '#2C567D' : '#3C2E26';
    ctx.fill();
    ctx.strokeStyle = '#74C0FC';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillStyle = '#FFF8EB';
    ctx.fillText('午休理疗 (-55)', restBtn.x + restBtn.w * 0.5, restBtn.y + 13);
    ctx.font = '10px ' + FONT;
    ctx.fillStyle = '#BDE0FE';
    ctx.fillText('精力 +28 (当前' + Math.round(st.energy) + ')', restBtn.x + restBtn.w * 0.5, restBtn.y + 29);
  }

  // 7. 3-Tab Codex / Recipe / Arcs / Endings Achievement Wall Modal
  function drawCodexModal(ctx, w, h, layout, st, hitRects) {
    ctx.fillStyle = 'rgba(12,6,3,0.84)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 20, 370);
    var topSafe = layout.topY + 4;
    var availH = layout.bottomLimit - topSafe - 4;
    var mh = Math.min(availH, 540);
    var mx = (w - mw) * 0.5;
    var my = topSafe + Math.max(0, (availH - mh) * 0.45);

    rrect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#2B170D';
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('早市行业图鉴与成就墙', mx + 16, my + 24);

    var closeBtn = { x: mx + mw - 42, y: my + 10, w: 30, h: 30 };
    hitRects.modalClose = closeBtn;
    rrect(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 15);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillStyle = '#FFF7E4';
    ctx.fillText('×', closeBtn.x + 15, closeBtn.y + 15.5);

    // 3 Tabs
    var tabY = my + 48;
    var tabW = (mw - 28 - 12) / 3;
    var tabs = [
      { id: 'recipes', label: '秘方 ' + st.save.meta.unlockedRecipes.length + '/10' },
      { id: 'arcs', label: '暗线档案 (3)' },
      { id: 'endings', label: '结局墙 ' + st.save.meta.unlockedEndings.length + '/6' }
    ];
    hitRects.codexTabs = [];
    for (var t = 0; t < tabs.length; t++) {
      var tb = { id: tabs[t].id, x: mx + 14 + t * (tabW + 6), y: tabY, w: tabW, h: 30 };
      hitRects.codexTabs.push(tb);
      var active = st.codexTab === tb.id;
      rrect(ctx, tb.x, tb.y, tb.w, tb.h, 10);
      ctx.fillStyle = active ? '#C83E2B' : 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = active ? '#FFD95A' : 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = 'bold 11px ' + FONT;
      ctx.fillStyle = active ? '#FFFDF5' : '#D5BA9E';
      ctx.fillText(tabs[t].label, tb.x + tb.w * 0.5, tb.y + 15.5, tb.w - 6);
    }

    var bodyY = tabY + 38;
    var bodyH = mh - (bodyY - my) - 14;

    if (st.codexTab === 'recipes') {
      var recs = AIGCUtils.IndustryData.RECIPES;
      var colW = (mw - 34) * 0.5;
      var cardH = Math.floor((bodyH - 24) / 5);
      for (var r = 0; r < recs.length; r++) {
        var rc = recs[r];
        var col = r % 2;
        var row = Math.floor(r / 2);
        var rx = mx + 14 + col * (colW + 6);
        var ry = bodyY + row * (cardH + 6);
        var has = st.save.meta.unlockedRecipes.indexOf(rc.id) >= 0;

        rrect(ctx, rx, ry, colW, cardH, 9);
        ctx.fillStyle = has ? 'rgba(246,194,101,0.16)' : 'rgba(20,10,5,0.58)';
        ctx.fill();
        ctx.strokeStyle = has ? '#F6C265' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = 'bold 11px ' + FONT;
        ctx.fillStyle = has ? '#FFE066' : '#8A7463';
        ctx.fillText(has ? rc.name : ('??? · ' + rc.tag), rx + 8, ry + 7, colW - 14);
        ctx.font = '10px ' + FONT;
        ctx.fillStyle = has ? '#F3DFC1' : '#6F5B4C';
        drawWrappedText(ctx, has ? rc.bonus : '在清晨抉择与精进手艺中解锁', rx + 8, ry + 24, colW - 16, 13, 2);
      }
    } else if (st.codexTab === 'arcs') {
      var arcs = AIGCUtils.StoryData.ARCS;
      var flags = st.storyFlags || {};
      var ah = Math.floor((bodyH - 16) / 3);
      for (var a = 0; a < arcs.length; a++) {
        var arc = arcs[a];
        var ay = bodyY + a * (ah + 8);
        rrect(ctx, mx + 14, ay, mw - 28, ah, 11);
        ctx.fillStyle = 'rgba(20,10,5,0.68)';
        ctx.fill();
        ctx.strokeStyle = '#D98C36';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = 'bold 13px ' + FONT;
        ctx.fillStyle = '#FFE066';
        ctx.fillText(arc.name, mx + 24, ay + 10, mw - 48);

        var statusTxt = '尚未触发核心节点，请推进营业天数';
        if (arc.id === 'arc_community') {
          if (flags.community_arc_mastered) statusTxt = '已圆满：获赠「暖胃灯塔」锦旗，全社区力挺上热榜！';
          else if (flags.community_hero) statusTxt = '回旋镖大爆发：老街坊联名击碎食安谣言！';
          else if (flags.helped_neighbors === 'generous') statusTxt = '已埋下大回旋镖：每日留热浆加蛋，第14天将见分晓！';
          else if (flags.helped_neighbors) statusTxt = '已结识高三母女与陈大爷，后续早高峰与风波持续演变。';
        } else if (arc.id === 'arc_corporate') {
          if (flags.corp_channel_won) statusTxt = '已圆满：拿下科创园三栋写字楼长期团餐供应！';
          else if (flags.corp_contract === 'signed') statusTxt = '压账攻坚中：已垫资接 300 份大单，第16天迎涨价与回款考验！';
          else if (flags.corp_contract === 'negotiated') statusTxt = '稳健签约：已谈成五成预付，静待面粉涨价潮回款！';
          else if (flags.corp_trial) statusTxt = '已接洽周经理，第9天将开启日供300份大单博弈！';
        } else if (arc.id === 'arc_family') {
          if (flags.family_dream_won) statusTxt = '已圆满：设备解放双手、父母体检安康搬进电梯新房！';
          else if (flags.parents_checkup === 'done') statusTxt = '已完成父母全套深度体检，冲刺第23天新房心愿！';
          else if (flags.family_protected) statusTxt = '已渡过连轴转腰伤预警，请继续关注父母体检心愿！';
          else if (flags.family_promise) statusTxt = '母亲送来艾草护腰，请尽早升级自动蒸箱与收银大姨防透支！';
        }

        ctx.font = '11px ' + FONT;
        ctx.fillStyle = '#F7DEC0';
        drawWrappedText(ctx, statusTxt, mx + 24, ay + 32, mw - 48, 16, 3);

        // Node day timeline chips
        var chipY = ay + ah - 24;
        for (var n = 0; n < arc.nodes.length; n++) {
          var nd = arc.nodes[n];
          var passed = st.save.day >= nd.day;
          var cx = mx + 24 + n * 74;
          rrect(ctx, cx, chipY, 66, 17, 8);
          ctx.fillStyle = passed ? 'rgba(46,204,113,0.22)' : 'rgba(255,255,255,0.08)';
          ctx.fill();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 10px ' + FONT;
          ctx.fillStyle = passed ? '#8CFFBA' : '#9C8574';
          ctx.fillText('第' + nd.day + '天·' + (n + 1) + '幕', cx + 33, chipY + 9);
        }
      }
    } else {
      var ends = AIGCUtils.EndingsData.ENDINGS;
      var eh = Math.floor((bodyH - 25) / 6);
      for (var e = 0; e < ends.length; e++) {
        var ed = ends[e];
        var ey = bodyY + e * (eh + 5);
        var got = st.save.meta.unlockedEndings.indexOf(ed.id) >= 0;

        rrect(ctx, mx + 14, ey, mw - 28, eh, 10);
        ctx.fillStyle = got ? 'rgba(255,217,90,0.16)' : 'rgba(20,10,5,0.6)';
        ctx.fill();
        ctx.strokeStyle = got ? ed.badgeColor : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 12px ' + FONT;
        ctx.fillStyle = got ? '#FFE066' : '#8D7766';
        ctx.fillText((got ? '★ ' : '○ ') + (got ? ed.title : ('未解锁 · ' + ed.tier)), mx + 24, ey + eh * 0.34, mw - 48);

        ctx.font = '10px ' + FONT;
        ctx.fillStyle = got ? '#F5DFC0' : '#735F50';
        ctx.fillText(got ? ed.subtitle : ed.replayHint, mx + 24, ey + eh * 0.72, mw - 48);
      }
    }
  }

  // 8. Group Order Urgent Rescue Event Modal
  function drawGroupEventModal(ctx, w, h, layout, st, hitRects) {
    ctx.fillStyle = 'rgba(12,6,3,0.78)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 28, 344);
    var mh = 290;
    var mx = (w - mw) * 0.5;
    var my = layout.topY + Math.max(24, (layout.bottomLimit - layout.topY - mh) * 0.42);

    rrect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#361B0E';
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    drawCharacterPortrait(ctx, 'foreman', 'happy', mx + mw * 0.5, my + 48, 28);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('地铁工地急单 · 现结救场!', mx + mw * 0.5, my + 92);

    ctx.font = '12px ' + FONT;
    ctx.fillStyle = '#FFF4DF';
    drawWrappedText(ctx, '工地老刘带大队师傅急订现炸早餐，当场现结 +' + st.dayCfg.groupReward + ' 营业额并直接点燃 10 秒早高峰暴走金币雨！', mx + 22, my + 114, mw - 44, 18, 3);

    var accBtn = { x: mx + 20, y: my + 178, w: mw - 40, h: 44 };
    hitRects.groupAccept = accBtn;
    rrect(ctx, accBtn.x, accBtn.y, accBtn.w, accBtn.h, 22);
    var g = ctx.createLinearGradient(accBtn.x, accBtn.y, accBtn.x, accBtn.y + accBtn.h);
    g.addColorStop(0, '#F6B93B');
    g.addColorStop(1, '#D46B1E');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#FFF2C2';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillStyle = '#2C1205';
    ctx.fillText('▶ 接下工地急单（现结+' + st.dayCfg.groupReward + '）', accBtn.x + accBtn.w * 0.5, accBtn.y + 22.5);

    var canSkip = AIGCUtils.Game.canActivateSecondaryBtn();
    var skipBtn = { x: mx + 44, y: my + 234, w: mw - 88, h: 36 };
    hitRects.groupSkip = skipBtn;
    rrect(ctx, skipBtn.x, skipBtn.y, skipBtn.w, skipBtn.h, 18);
    ctx.fillStyle = canSkip ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillStyle = canSkip ? '#E6CAA6' : '#8A735E';
    ctx.fillText('暂不接单，继续零散出餐', skipBtn.x + skipBtn.w * 0.5, skipBtn.y + 18.5);
  }

  // 9. H5 Preview Reward Confirmation Sheet (strictly tests Confirm=Reward vs Cancel=0 Reward)
  function drawRewardPreviewModal(ctx, w, h, layout, rp, hitRects) {
    ctx.fillStyle = 'rgba(10,5,3,0.82)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 32, 332);
    var mh = 226;
    var mx = (w - mw) * 0.5;
    var my = layout.topY + Math.max(30, (layout.bottomLimit - layout.topY - mh) * 0.45);

    rrect(ctx, mx, my, mw, mh, 16);
    ctx.fillStyle = '#2E180D';
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText(rp.title, mx + mw * 0.5, my + 32, mw - 24);

    ctx.font = '12px ' + FONT;
    ctx.fillStyle = '#FFF4DF';
    drawWrappedText(ctx, rp.desc, mx + 22, my + 56, mw - 44, 18, 3);

    var okBtn = { x: mx + 22, y: my + 120, w: mw - 44, h: 42 };
    hitRects.rewardConfirm = okBtn;
    rrect(ctx, okBtn.x, okBtn.y, okBtn.w, okBtn.h, 21);
    ctx.fillStyle = '#2ECC71';
    ctx.fill();
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillStyle = '#112E1D';
    ctx.fillText('▶ 完整观看并领取权益', okBtn.x + okBtn.w * 0.5, okBtn.y + 21.5);

    var canCancel = (AIGCUtils._now() - rp.openedAt) >= 800;
    var cancelBtn = { x: mx + 44, y: my + 174, w: mw - 88, h: 34 };
    hitRects.rewardCancel = cancelBtn;
    rrect(ctx, cancelBtn.x, cancelBtn.y, cancelBtn.w, cancelBtn.h, 17);
    ctx.fillStyle = canCancel ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillStyle = canCancel ? '#E6CAA6' : '#8A735E';
    ctx.fillText('中途退出（不领权益）', cancelBtn.x + cancelBtn.w * 0.5, cancelBtn.y + 17.5);
  }

  // 10. Pause Menu Modal
  function drawPauseModal(ctx, w, h, layout, st, hitRects) {
    ctx.fillStyle = 'rgba(12,6,3,0.78)';
    ctx.fillRect(0, 0, w, h);

    var mw = Math.min(w - 36, 316);
    var mh = 320;
    var mx = (w - mw) * 0.5;
    var my = layout.topY + Math.max(24, (layout.bottomLimit - layout.topY - mh) * 0.42);

    rrect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#2F190D';
    ctx.fill();
    ctx.strokeStyle = '#E89B2D';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('后厨歇脚 · 第 ' + st.save.day + '/25 天', mx + mw * 0.5, my + 28);

    var btns = [
      { key: 'pauseResume', label: '继续早高峰出餐', fill: '#C83E2B' },
      { key: 'pauseCodex', label: '查看秘方图鉴与暗线档案', fill: '#5B4578' },
      { key: 'pauseReplay', label: '重开本日早市', fill: '#7A4A28' },
      { key: 'pauseShare', label: '转发战绩给好友', fill: '#3A6B5C' },
      { key: 'pauseShortcut', label: '添加到桌面（回访领礼包）', fill: '#3C5473' }
    ];
    for (var i = 0; i < btns.length; i++) {
      var rect = { x: mx + 22, y: my + 56 + i * 48, w: mw - 44, h: 38 };
      hitRects[btns[i].key] = rect;
      rrect(ctx, rect.x, rect.y, rect.w, rect.h, 19);
      ctx.fillStyle = btns[i].fill;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,224,102,0.5)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillStyle = '#FFF8EB';
      ctx.fillText(btns[i].label, rect.x + rect.w * 0.5, rect.y + 19.5);
    }
  }

  // 11. Vertical Cover Splash Screen (bottom >= 25% pure clean negative space, zero progress bar)
  function drawSplashScreen(ctx, w, h, drawDishIcon) {
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1D2547');
    bg.addColorStop(0.28, '#5C3B66');
    bg.addColorStop(0.54, '#D97B3A');
    bg.addColorStop(0.73, '#2D160B');
    bg.addColorStop(1, '#1A0C06');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Sunburst halo
    var sun = ctx.createRadialGradient(w * 0.5, h * 0.34, 16, w * 0.5, h * 0.34, w * 0.45);
    sun.addColorStop(0, 'rgba(255,235,160,0.65)');
    sun.addColorStop(0.55, 'rgba(244,166,42,0.22)');
    sun.addColorStop(1, 'rgba(244,166,42,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.34, w * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Title Banner in upper area
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px ' + FONT;
    drawOutlinedText(ctx, '烟火早餐铺', w * 0.5, h * 0.17, '#FFF7E4', '#3B1907', 6);

    rrect(ctx, w * 0.5 - 88, h * 0.225, 176, 32, 16);
    ctx.fillStyle = '#C83E2B';
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('五 点 当 老 板', w * 0.5, h * 0.225 + 16.5);

    // Stall Visual in middle (strictly above h * 0.72 so bottom >= 28% is pure negative space!)
    var sw = Math.min(w - 48, 320);
    var sx = (w - sw) * 0.5;
    var sy = h * 0.32;
    rrect(ctx, sx + 14, sy + 24, sw - 28, 176, 14);
    ctx.fillStyle = '#4A2613';
    ctx.fill();
    ctx.strokeStyle = '#E89B2D';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Warm interior window
    rrect(ctx, sx + 28, sy + 56, sw - 56, 84, 8);
    ctx.fillStyle = '#F5B553';
    ctx.fill();

    // Striped red-cream awning
    var stripes = 8;
    var stw = sw / stripes;
    for (var i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#C83E2B' : '#FFF4DE';
      ctx.fillRect(sx + i * stw, sy + 24, stw + 0.5, 34);
      ctx.beginPath();
      ctx.arc(sx + i * stw + stw * 0.5, sy + 58, stw * 0.5, 0, Math.PI);
      ctx.fill();
    }

    // Golden plaque
    rrect(ctx, w * 0.5 - 92, sy - 6, 184, 34, 8);
    ctx.fillStyle = '#2B1308';
    ctx.fill();
    ctx.strokeStyle = '#FFD95A';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#FFE066';
    ctx.fillText('25天早市烟火传奇', w * 0.5, sy + 11.5);

    // Hero dishes on counter
    if (drawDishIcon) {
      drawDishIcon(ctx, 'baozi', w * 0.5 - 78, sy + 150, 1.35);
      drawDishIcon(ctx, 'youtiao', w * 0.5, sy + 146, 1.5);
      drawDishIcon(ctx, 'soymilk', w * 0.5 + 78, sy + 150, 1.35);
    }
    drawCoinIcon(ctx, w * 0.5 - 42, sy + 186, 10);
    drawCoinIcon(ctx, w * 0.5, sy + 190, 12);
    drawCoinIcon(ctx, w * 0.5 + 42, sy + 186, 10);
    // Lower 28% (y > h * 0.72) remains 100% pure clean espresso gradient negative space!
  }

  AIGCUtils.RenderModals = {
    FONT: FONT,
    rrect: rrect,
    drawOutlinedText: drawOutlinedText,
    drawCoinIcon: drawCoinIcon,
    wrapChineseLines: wrapChineseLines,
    drawWrappedText: drawWrappedText,
    drawCharacterPortrait: drawCharacterPortrait,
    drawStoryChoiceModal: drawStoryChoiceModal,
    drawEventResultModal: drawEventResultModal,
    drawBossIntroModal: drawBossIntroModal,
    drawSettlementModal: drawSettlementModal,
    drawEndingReportModal: drawEndingReportModal,
    drawUpgradeModal: drawUpgradeModal,
    drawCodexModal: drawCodexModal,
    drawGroupEventModal: drawGroupEventModal,
    drawRewardPreviewModal: drawRewardPreviewModal,
    drawPauseModal: drawPauseModal,
    drawSplashScreen: drawSplashScreen
  };
})();
