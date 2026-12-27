(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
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

  function wrapLines(ctx, text, maxW, maxLines) {
    if (!text) return [];
    var lines = [];
    var cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        if (maxLines && lines.length >= maxLines) return lines;
        continue;
      }
      var next = cur + ch;
      if (ctx.measureText(next).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (maxLines && lines.length >= maxLines) {
          lines[lines.length - 1] = lines[lines.length - 1].slice(0, -1) + '…';
          return lines;
        }
      } else {
        cur = next;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawWrapped(ctx, text, x, y, maxW, lineH, maxLines) {
    var lines = wrapLines(ctx, text, maxW, maxLines);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * lineH);
    }
    return lines.length;
  }

  function drawPill(ctx, x, y, w, h, fill, stroke, text, textColor, fontSize) {
    rrect(ctx, x, y, w, h, h * 0.5);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = textColor || '#FFF7EA';
    ctx.font = 'bold ' + (fontSize || 11) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w * 0.5, y + h * 0.5 + 0.5);
  }

  function tagColor(tag) {
    if (tag.indexOf('+') !== -1 || tag.indexOf('人情') !== -1 || tag.indexOf('力挺') !== -1 || tag.indexOf('圆满') !== -1 || tag.indexOf('击败') !== -1 || tag.indexOf('封神') !== -1 || tag.indexOf('秘料') !== -1 || tag.indexOf('伏笔') !== -1) {
      return { bg: 'rgba(68,181,105,0.22)', fg: '#7EE8A2', bd: '#44B569' };
    }
    if (tag.indexOf('-') !== -1 || tag.indexOf('大雷') !== -1) {
      return { bg: 'rgba(224,96,74,0.22)', fg: '#FF9E8A', bd: '#E0604A' };
    }
    return { bg: 'rgba(248,193,70,0.20)', fg: '#FFE082', bd: '#E0A443' };
  }

  // ── 1. 清晨备货与老汤决策界面 ──
  function drawMorningScene(ctx, st, layout) {
    var m = layout.modalRects;
    var pad = layout.padX;
    var y0 = layout.statsBar.y + layout.statsBar.h + 8;
    var w = layout.innerW;
    var maxH = layout.bottomLimit - y0;

    // 卡片容器
    rrect(ctx, pad, y0, w, maxH, 16);
    var bg = ctx.createLinearGradient(0, y0, 0, y0 + maxH);
    bg.addColorStop(0, 'rgba(42,18,12,0.96)');
    bg.addColorStop(1, 'rgba(26,11,8,0.97)');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#E0A443';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    var curY = y0 + 12;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('清晨四点 · 备货与养汤账本', pad + 14, curY);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#D9B99B';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('第 ' + st.day + '/25 天 · ' + st.dayConfig.name, pad + w - 14, curY + 3);
    curY += 26;

    // 1) 鲜货 vs 冻货 采购三选一
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFF7EA';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('① 今日货源采购（鲜货单价高但隔夜损耗35%）', pad + 14, curY);
    curY += 20;

    var procOpts = AIGCUtils.Config.PROCUREMENT_OPTIONS;
    m.morningProcBtns = [];
    var cardH = Math.min(68, Math.floor((maxH - 220) / 3));
    if (cardH < 52) cardH = 52;

    for (var i = 0; i < procOpts.length; i++) {
      var opt = procOpts[i];
      var selected = st.morningProcId === opt.id;
      var cost = AIGCUtils.Config.getProcurementCost(opt, st.day);
      var bx = pad + 12;
      var bw = w - 24;
      rrect(ctx, bx, curY, bw, cardH, 10);
      ctx.fillStyle = selected ? 'rgba(248,193,70,0.18)' : 'rgba(255,245,230,0.05)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#FFE066' : 'rgba(224,164,67,0.35)';
      ctx.lineWidth = selected ? 2.2 : 1.1;
      ctx.stroke();

      m.morningProcBtns.push({ id: opt.id, x: bx, y: curY, w: bw, h: cardH });

      ctx.textAlign = 'left';
      ctx.fillStyle = selected ? '#FFE066' : '#FFF7EA';
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText((selected ? '● ' : '○ ') + opt.name, bx + 10, curY + 7);

      // 价格标签
      ctx.textAlign = 'right';
      ctx.fillStyle = st.funds >= cost ? '#FFCC66' : '#FF8A7A';
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText('¥' + cost + '  鲜货+' + opt.stockGain, bx + bw - 10, curY + 7);

      // 简介
      ctx.textAlign = 'left';
      ctx.fillStyle = '#D9B99B';
      ctx.font = '11px ' + FONT;
      drawWrapped(ctx, opt.desc, bx + 10, curY + 26, bw - 20, 14, 2);
      curY += cardH + 6;
    }

    curY += 4;
    // 2) 老汤火候与精力调配
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFF7EA';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('② 老汤火候维护（当前 ' + st.brothAge + ' 年老汤 · 精力 ' + Math.floor(st.stamina) + '）', pad + 14, curY);
    curY += 20;

    var brothOpts = AIGCUtils.Config.BROTH_ACTIONS;
    m.morningBrothBtns = [];
    var bGap = 6;
    var bW = Math.floor((w - 24 - bGap * 2) / 3);
    var bH = 66;
    for (var j = 0; j < brothOpts.length; j++) {
      var bo = brothOpts[j];
      var bSel = st.morningBrothId === bo.id;
      var rx = pad + 12 + j * (bW + bGap);
      rrect(ctx, rx, curY, bW, bH, 10);
      ctx.fillStyle = bSel ? 'rgba(248,193,70,0.20)' : 'rgba(255,245,230,0.05)';
      ctx.fill();
      ctx.strokeStyle = bSel ? '#FFE066' : 'rgba(224,164,67,0.35)';
      ctx.lineWidth = bSel ? 2.1 : 1.1;
      ctx.stroke();

      m.morningBrothBtns.push({ id: bo.id, x: rx, y: curY, w: bW, h: bH });

      ctx.textAlign = 'center';
      ctx.fillStyle = bSel ? '#FFE066' : '#FFF7EA';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText(bo.shortName, rx + bW * 0.5, curY + 8);

      ctx.fillStyle = '#FFCC66';
      ctx.font = 'bold 11px ' + FONT;
      var line2 = bo.cost > 0 ? ('¥' + bo.cost + ' 老汤+' + bo.brothAgeDelta) : ('精力+' + bo.staminaDelta);
      ctx.fillText(line2, rx + bW * 0.5, curY + 28);

      ctx.fillStyle = bo.brothAgeDelta > 0 ? '#7EE8A2' : '#FF9E8A';
      ctx.font = '10px ' + FONT;
      var line3 = bo.brothAgeDelta > 0 ? ('精力' + bo.staminaDelta) : ('老汤' + bo.brothAgeDelta + '年');
      ctx.fillText(line3, rx + bW * 0.5, curY + 46);
    }

    // 底部确认出摊按钮
    var btnH = 48;
    var btnY = y0 + maxH - btnH - 12;
    var btnX = pad + 18;
    var btnW = w - 36;
    m.morningConfirmBtn = { x: btnX, y: btnY, w: btnW, h: btnH };

    var g = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
    g.addColorStop(0, '#FF7B47');
    g.addColorStop(1, '#C93018');
    rrect(ctx, btnX, btnY, btnW, btnH, 14);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#FFE082';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFDF6';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('开火出摊 · 迎第 ' + st.day + ' 天晚市', btnX + btnW * 0.5, btnY + btnH * 0.5);
  }

  // ── 2. 剧情暗线 / 行业事件弹窗（含程序化人物情绪头像 + 因果预览标签） ──
  function drawStoryOverlay(ctx, st, layout) {
    var node = st.activeStory;
    if (!node) return;
    var m = layout.modalRects;
    ctx.fillStyle = 'rgba(10, 4, 2, 0.78)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var pad = layout.padX + 4;
    var cw = layout.w - pad * 2;
    var maxH = layout.bottomLimit - layout.topY - 8;
    var choices = node.choices || [];
    var choiceH = choices.length >= 3 ? 62 : 70;
    var cardH = Math.min(maxH, 232 + choices.length * (choiceH + 10));
    var cy = Math.max(layout.topY + 4, Math.round(layout.topY + (maxH - cardH) * 0.45));

    rrect(ctx, pad, cy, cw, cardH, 18);
    var bg = ctx.createLinearGradient(0, cy, 0, cy + cardH);
    bg.addColorStop(0, '#33170F');
    bg.addColorStop(1, '#1E0D08');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = node.isStory ? '#FFE066' : '#E0A443';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 顶部角标：暗线 or 行业事件
    var badgeText = node.isStory ? (node.arcName || '跨天暗线剧情') : ('行业风云 · ' + (node.category || '老街日常'));
    drawPill(ctx, pad + 14, cy + 12, Math.min(180, cw - 110), 22,
      node.isStory ? 'rgba(217,56,30,0.85)' : 'rgba(224,164,67,0.22)',
      node.isStory ? '#FFE066' : '#E0A443', badgeText, '#FFF7EA', 11);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#D9B99B';
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillText('第 ' + st.day + ' 天', pad + cw - 14, cy + 23);

    // 人物情绪头像 + 名字 + 事件标题
    var avR = 30;
    var avX = pad + 16 + avR;
    var avY = cy + 72;
    if (AIGCUtils.Portraits) {
      AIGCUtils.Portraits.drawPortrait(ctx, node.speaker || 'boss', node.mood || 'happy', avX, avY, avR);
    }

    var textX = avX + avR + 12;
    var textW = pad + cw - 14 - textX;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 15px ' + FONT;
    drawWrapped(ctx, node.title, textX, cy + 44, textW, 19, 2);

    ctx.fillStyle = '#D9B99B';
    ctx.font = '11px ' + FONT;
    var speakerName = AIGCUtils.Portraits ? AIGCUtils.Portraits.getCharacterName(node.speaker) : '街坊';
    ctx.fillText('人物：' + speakerName, textX, cy + 86);

    // 对白正文
    var bodyY = cy + 114;
    rrect(ctx, pad + 12, bodyY, cw - 24, 82, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fill();
    ctx.fillStyle = '#FFF3DF';
    ctx.font = '12.5px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawWrapped(ctx, node.body, pad + 22, bodyY + 10, cw - 44, 17, 4);

    // 选项按钮（含清晰因果标签）
    m.storyChoiceBtns = [];
    var optY = bodyY + 92;
    for (var i = 0; i < choices.length; i++) {
      var ch = choices[i];
      var bx = pad + 12;
      var bw = cw - 24;
      rrect(ctx, bx, optY, bw, choiceH, 12);
      var cg = ctx.createLinearGradient(bx, optY, bx, optY + choiceH);
      if (i === 0) {
        cg.addColorStop(0, 'rgba(217,56,30,0.34)');
        cg.addColorStop(1, 'rgba(120,30,15,0.42)');
      } else {
        cg.addColorStop(0, 'rgba(255,245,230,0.10)');
        cg.addColorStop(1, 'rgba(255,245,230,0.05)');
      }
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = i === 0 ? '#F8C146' : 'rgba(224,164,67,0.45)';
      ctx.lineWidth = i === 0 ? 1.8 : 1.2;
      ctx.stroke();

      m.storyChoiceBtns.push({ x: bx, y: optY, w: bw, h: choiceH });

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FFF7EA';
      ctx.font = 'bold 13px ' + FONT;
      drawWrapped(ctx, (i + 1) + '. ' + ch.label, bx + 12, optY + 8, bw - 24, 16, 2);

      // 因果预览小标签
      var tags = ch.tags || [];
      var tx = bx + 12;
      var ty = optY + choiceH - 24;
      for (var t = 0; t < tags.length; t++) {
        ctx.font = 'bold 10px ' + FONT;
        var tw = Math.ceil(ctx.measureText(tags[t]).width) + 12;
        if (tx + tw > bx + bw - 10) break;
        var tc = tagColor(tags[t]);
        drawPill(ctx, tx, ty, tw, 18, tc.bg, tc.bd, tags[t], tc.fg, 10);
        tx += tw + 5;
      }
      optY += choiceH + 8;
    }
  }

  // ── 3. 每 5 天高潮生死考弹窗 ──
  function drawBossOverlay(ctx, st, layout) {
    var b = st.activeBoss;
    if (!b || !b.exam) return;
    var m = layout.modalRects;
    ctx.fillStyle = 'rgba(12, 3, 2, 0.84)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var pad = layout.padX + 6;
    var cw = layout.w - pad * 2;
    var cardH = 352;
    var cy = Math.max(layout.topY + 12, Math.round((layout.topY + layout.bottomLimit - cardH) * 0.5));

    rrect(ctx, pad, cy, cw, cardH, 18);
    var bg = ctx.createLinearGradient(0, cy, 0, cy + cardH);
    bg.addColorStop(0, '#3D140E');
    bg.addColorStop(1, '#1F0A07');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#FF6B4A';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    drawPill(ctx, pad + cw * 0.5 - 78, cy + 14, 156, 24, '#D9381E', '#FFE066', '五日高潮生死考', '#FFF7EA', 12);

    var avY = cy + 78;
    if (AIGCUtils.Portraits) {
      AIGCUtils.Portraits.drawPortrait(ctx, b.exam.speaker || 'inspector', b.phase === 'result' && b.result && b.result.passed ? 'happy' : (b.exam.mood || 'angry'), pad + cw * 0.5, avY, 34);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 16px ' + FONT;
    var titleText = b.phase === 'intro' ? b.exam.title : (b.result.passed ? b.result.passTitle : b.result.failTitle);
    drawWrapped(ctx, titleText, pad + cw * 0.5, cy + 122, cw - 28, 20, 2);

    // 描述盒子
    rrect(ctx, pad + 14, cy + 168, cw - 28, 102, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFF3DF';
    ctx.font = '12.5px ' + FONT;
    var descText = b.phase === 'intro' ? b.exam.desc : (b.result.passed ? b.result.passDesc : b.result.failDesc);
    drawWrapped(ctx, descText, pad + 24, cy + 178, cw - 48, 18, 4);

    if (b.phase === 'intro') {
      ctx.fillStyle = '#FFE082';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(b.exam.requirementText, pad + 24, cy + 250);
    } else {
      ctx.fillStyle = b.result.passed ? '#7EE8A2' : '#FF8A7A';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText(b.result.passed ? '考核通过！老街声望再进一步！' : '考核受挫，重整旗鼓继续迎战！', pad + 24, cy + 250);
    }

    var btnY = cy + cardH - 64;
    var btn = { x: pad + 24, y: btnY, w: cw - 48, h: 48 };
    m.bossActionBtn = btn;
    var g = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
    g.addColorStop(0, '#F8C146');
    g.addColorStop(1, '#D97B1E');
    rrect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.fillStyle = '#2A120B';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.phase === 'intro' ? '亮出底气 · 迎战考核！' : (st.day >= 25 ? '揭晓 25 天创业终局战报' : '收下结果 · 进入收摊结算'), btn.x + btn.w * 0.5, btn.y + btn.h * 0.5);
  }

  // ── 4. 每日收摊结算战报卡（含第4处激励点 + 0.8s 延迟免费继续） ──
  function drawDayEndScene(ctx, st, layout) {
    var m = layout.modalRects;
    ctx.fillStyle = 'rgba(12, 4, 2, 0.78)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var pad = layout.padX + 6;
    var cw = layout.w - pad * 2;
    var cardH = Math.min(layout.bottomLimit - layout.topY - 12, 466);
    var cy = Math.max(layout.topY + 6, Math.round((layout.topY + layout.bottomLimit - cardH) * 0.5));

    rrect(ctx, pad, cy, cw, cardH, 18);
    var bg = ctx.createLinearGradient(0, cy, 0, cy + cardH);
    bg.addColorStop(0, '#36180F');
    bg.addColorStop(1, '#1E0C07');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#F8C146';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 19px ' + FONT;
    ctx.fillText('第 ' + st.day + ' 天收摊账本', pad + cw * 0.5, cy + 16);

    var tier = AIGCUtils.Config.getTierForTotal(st.totalRevenue);
    ctx.fillStyle = '#D9B99B';
    ctx.font = '12px ' + FONT;
    ctx.fillText(tier.name + ' · ' + st.brothAge + '年老汤 · 良心 ' + Math.floor(st.conscience), pad + cw * 0.5, cy + 42);

    // 营业额大字
    rrect(ctx, pad + 16, cy + 64, cw - 32, 76, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fill();
    ctx.fillStyle = '#D9B99B';
    ctx.font = '12px ' + FONT;
    ctx.fillText(st.dayDoubled ? '今日营业额（已双倍领取！）' : '今日晚市营业额', pad + cw * 0.5, cy + 74);
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText('¥' + formatNum(st.dayRevenue), pad + cw * 0.5, cy + 94);

    // 4 格经营明细
    var statY = cy + 150;
    var sW = (cw - 40) / 2;
    var items = [
      ['出餐碗数', st.dayBowls + ' 碗（最高' + st.maxDayCombo + '连击）'],
      ['隔夜鲜耗', '-' + st.dayOvernightLoss + ' 份（剩余' + Math.floor(st.stock) + '）'],
      ['当前资金', '¥' + formatNum(st.funds) + '（累计¥' + formatNum(st.totalRevenue) + '）'],
      ['口碑 / 精力', '口碑 ' + Math.floor(st.reputation) + ' · 精力 ' + Math.floor(st.stamina)]
    ];
    for (var i = 0; i < 4; i++) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var bx = pad + 16 + col * (sW + 8);
      var by = statY + row * 48;
      rrect(ctx, bx, by, sW, 42, 8);
      ctx.fillStyle = 'rgba(255,245,230,0.06)';
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#D9B99B';
      ctx.font = '10.5px ' + FONT;
      ctx.fillText(items[i][0], bx + 8, by + 6);
      ctx.fillStyle = '#FFF7EA';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(items[i][1], bx + 8, by + 22);
    }

    // 升阶进度条
    var nextTier = AIGCUtils.Config.getNextTier(tier.id);
    var pY = statY + 104;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE082';
    ctx.font = 'bold 11px ' + FONT;
    ctx.fillText(nextTier ? ('距下一阶【' + nextTier.shortName + '】还差 ¥' + Math.max(0, nextTier.minTotalRevenue - st.totalRevenue)) : '已登顶最高五阶【百年老街连锁总店】！', pad + 16, pY);
    rrect(ctx, pad + 16, pY + 17, cw - 32, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    var pct = nextTier ? Math.min(1, (st.totalRevenue - tier.minTotalRevenue) / Math.max(1, nextTier.minTotalRevenue - tier.minTotalRevenue)) : 1;
    rrect(ctx, pad + 16, pY + 17, Math.max(8, (cw - 32) * pct), 8, 4);
    ctx.fillStyle = '#F8C146';
    ctx.fill();

    // 激励4按钮：▶ 爆单收摊营业额双倍领取
    var dblY = pY + 34;
    var dblBtn = { x: pad + 16, y: dblY, w: cw - 32, h: 46 };
    m.endDouble = dblBtn;
    rrect(ctx, dblBtn.x, dblBtn.y, dblBtn.w, dblBtn.h, 12);
    ctx.fillStyle = st.dayDoubled ? 'rgba(68,181,105,0.35)' : '#E03B1E';
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFDF6';
    ctx.font = 'bold 14.5px ' + FONT;
    ctx.fillText(st.dayDoubled ? '已双倍领取今日营业额 ✓' : ('▶ 爆单翻倍再领 +¥' + formatNum(st.dayRevenue)), dblBtn.x + dblBtn.w * 0.5, dblBtn.y + dblBtn.h * 0.5);

    // 免费继续按钮（延迟 0.8s 激活防误触）
    var now = AIGCUtils._now ? AIGCUtils._now() : Date.now();
    var ready = (now - st.dayEndOpenedAt) >= 800;
    var nxtY = dblY + 54;
    var nxtBtn = { x: pad + 16, y: nxtY, w: cw - 32, h: 42 };
    m.endNext = nxtBtn;
    rrect(ctx, nxtBtn.x, nxtBtn.y, nxtBtn.w, nxtBtn.h, 12);
    ctx.fillStyle = ready ? 'rgba(248,193,70,0.22)' : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = ready ? '#F8C146' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = ready ? '#FFF7EA' : '#9B8575';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText(ready ? ('明日清晨备货（第 ' + (st.day + 1) + ' 天）') : '账本核对中…', nxtBtn.x + nxtBtn.w * 0.5, nxtBtn.y + nxtBtn.h * 0.5);

    // 底部 3 个社交互动按钮：晒高光视频 / 分享战报 / 加桌面领礼
    var subY = nxtY + 50;
    var subGap = 6;
    var subW = Math.floor((cw - 32 - subGap * 2) / 3);
    var subLabels = [
      { key: 'endRecord', text: '晒高光视频' },
      { key: 'endShare', text: '分享战报' },
      { key: 'endShortcut', text: '加桌面领礼' }
    ];
    for (var s = 0; s < 3; s++) {
      var sb = { x: pad + 16 + s * (subW + subGap), y: subY, w: subW, h: 34 };
      m[subLabels[s].key] = sb;
      rrect(ctx, sb.x, sb.y, sb.w, sb.h, 8);
      ctx.fillStyle = 'rgba(255,245,230,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(224,164,67,0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#FFE082';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(subLabels[s].text, sb.x + sb.w * 0.5, sb.y + sb.h * 0.5);
    }
  }

  // ── 5. 终局「发家致富人生战报卡」（6大结局 + 回旋镖因果回顾 + 录屏/转发/图鉴/二刷） ──
  function drawEndingScene(ctx, st, layout) {
    var res = st.endingResult;
    if (!res) return;
    var end = res.ending;
    var m = layout.modalRects;

    ctx.fillStyle = 'rgba(10, 4, 2, 0.88)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var pad = layout.padX + 4;
    var cw = layout.w - pad * 2;
    var maxH = layout.bottomLimit - layout.topY - 6;
    var cy = layout.topY + 3;

    rrect(ctx, pad, cy, cw, maxH, 18);
    var bg = ctx.createLinearGradient(0, cy, 0, cy + maxH);
    bg.addColorStop(0, '#3D180E');
    bg.addColorStop(0.55, '#260E09');
    bg.addColorStop(1, '#190805');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = end.accent || '#FFE066';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    var y = cy + 12;
    drawPill(ctx, pad + cw * 0.5 - 116, y, 232, 24, 'rgba(217,56,30,0.88)', '#FFE066', '发家致富人生战报卡 · ' + end.rank, '#FFF7EA', 11);
    y += 32;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = end.accent || '#FFE066';
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('【' + end.title + '】', pad + cw * 0.5, y);
    y += 28;

    ctx.fillStyle = '#FFF3DF';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('专属称号：' + end.badge + ' · 击败全城 ' + res.beatPct + '% 摊主', pad + cw * 0.5, y);
    y += 20;

    // 结局评语
    ctx.textAlign = 'left';
    ctx.fillStyle = '#EBD2B7';
    ctx.font = '11.5px ' + FONT;
    var sLines = drawWrapped(ctx, end.summary, pad + 14, y, cw - 28, 16, 3);
    y += sLines * 16 + 8;

    // 核心数字条
    rrect(ctx, pad + 12, y, cw - 24, 52, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.fill();
    var cols = [
      ['总营业额', '¥' + formatNum(st.totalRevenue)],
      ['最高阶位', st.shopTier + '/5阶'],
      ['最终口碑', Math.floor(st.reputation) + '分'],
      ['老汤年份', st.brothAge + '年']
    ];
    var colW = (cw - 24) / 4;
    for (var i = 0; i < 4; i++) {
      var cx = pad + 12 + i * colW + colW * 0.5;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#C9A889';
      ctx.font = '10px ' + FONT;
      ctx.fillText(cols[i][0], cx, y + 9);
      ctx.fillStyle = '#FFE066';
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText(cols[i][1], cx, y + 27);
    }
    y += 60;

    // 三条回旋镖暗线因果回顾
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE082';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('二十五天回旋镖因果回顾：', pad + 14, y);
    y += 18;

    var recap = res.recap || [];
    var recapBoxH = Math.max(96, cy + maxH - 134 - y);
    rrect(ctx, pad + 12, y, cw - 24, recapBoxH, 10);
    ctx.fillStyle = 'rgba(255,245,230,0.05)';
    ctx.fill();
    var ry = y + 8;
    ctx.fillStyle = '#FFF3DF';
    ctx.font = '11px ' + FONT;
    for (var r = 0; r < recap.length; r++) {
      var ln = drawWrapped(ctx, recap[r], pad + 20, ry, cw - 40, 16, 2);
      ry += ln * 16 + 7;
    }

    // 下方补充本局关键战绩与秘方收集进度，画面饱满平衡
    var badgeY = Math.max(ry + 6, y + recapBoxH - 64);
    if (badgeY + 54 <= y + recapBoxH) {
      rrect(ctx, pad + 20, badgeY, cw - 40, 50, 8);
      ctx.fillStyle = 'rgba(248,193,70,0.10)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(224,164,67,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText('本局匠心战绩 · 累计剪出 ' + st.totalBowlsServed + ' 碗 · 最高 ' + st.highCombo + ' 连击', pad + 30, badgeY + 9);
      ctx.fillStyle = '#7EE8A2';
      ctx.font = '11px ' + FONT;
      ctx.fillText('图鉴收集：结局 ' + st.save.unlockedEndings.length + '/6 · 行业秘方 ' + st.save.unlockedRecipes.length + '/8 · 良心度 ' + Math.floor(st.conscience), pad + 30, badgeY + 29);
    }

    // 底部按钮区
    var botY = cy + maxH - 122;
    var row1W = Math.floor((cw - 32) / 2);
    m.endingReplay = { x: pad + 12, y: botY, w: row1W, h: 42 };
    m.endingCodex = { x: pad + 20 + row1W, y: botY, w: row1W, h: 42 };

    rrect(ctx, m.endingReplay.x, m.endingReplay.y, m.endingReplay.w, m.endingReplay.h, 12);
    ctx.fillStyle = '#D9381E';
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFDF6';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('二刷新局 · 再闯老街', m.endingReplay.x + row1W * 0.5, botY + 21);

    rrect(ctx, m.endingCodex.x, m.endingCodex.y, m.endingCodex.w, m.endingCodex.h, 12);
    ctx.fillStyle = 'rgba(248,193,70,0.22)';
    ctx.fill();
    ctx.strokeStyle = '#F8C146';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 13.5px ' + FONT;
    ctx.fillText('秘方与结局墙 (' + st.save.unlockedEndings.length + '/6)', m.endingCodex.x + row1W * 0.5, botY + 21);

    // 底部三键：录屏 / 转发 / 主页
    var row2Y = botY + 50;
    var gap2 = 6;
    var w3 = Math.floor((cw - 24 - gap2 * 2) / 3);
    var endSubs = [
      { key: 'endingRecord', label: '晒高光视频' },
      { key: 'endingShare', label: '分享战报卡' },
      { key: 'endingHome', label: '返回主招牌' }
    ];
    for (var k = 0; k < 3; k++) {
      var b3 = { x: pad + 12 + k * (w3 + gap2), y: row2Y, w: w3, h: 36 };
      m[endSubs[k].key] = b3;
      rrect(ctx, b3.x, b3.y, b3.w, b3.h, 9);
      ctx.fillStyle = 'rgba(255,245,230,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(224,164,67,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#FFE082';
      ctx.font = 'bold 11.5px ' + FONT;
      ctx.fillText(endSubs[k].label, b3.x + b3.w * 0.5, b3.y + b3.h * 0.5);
    }
  }

  // ── 6. 行业秘方图鉴 & 6大结局成就墙（跨局持久保存） ──
  function drawCodexOverlay(ctx, st, layout) {
    var m = layout.modalRects;
    ctx.fillStyle = 'rgba(10, 4, 2, 0.86)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var pad = layout.padX + 4;
    var cw = layout.w - pad * 2;
    var ch = layout.bottomLimit - layout.topY - 8;
    var cy = layout.topY + 4;

    rrect(ctx, pad, cy, cw, ch, 16);
    ctx.fillStyle = '#24100A';
    ctx.fill();
    ctx.strokeStyle = '#E0A443';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('老街秘方图鉴 & 结局成就墙', pad + cw * 0.5, cy + 12);

    // 顶部切换 Tab
    var tabY = cy + 38;
    var tabW = Math.floor((cw - 32) / 2);
    m.codexTabEndings = { x: pad + 12, y: tabY, w: tabW, h: 32 };
    m.codexTabRecipes = { x: pad + 20 + tabW, y: tabY, w: tabW, h: 32 };

    var isEnd = st.codexTab !== 'recipes';
    drawPill(ctx, m.codexTabEndings.x, tabY, tabW, 30, isEnd ? '#D9381E' : 'rgba(255,255,255,0.08)', isEnd ? '#FFE066' : 'rgba(224,164,67,0.35)', '6大结局 (' + st.save.unlockedEndings.length + '/6)', '#FFF7EA', 12);
    drawPill(ctx, m.codexTabRecipes.x, tabY, tabW, 30, !isEnd ? '#D9381E' : 'rgba(255,255,255,0.08)', !isEnd ? '#FFE066' : 'rgba(224,164,67,0.35)', '8项秘方 (' + st.save.unlockedRecipes.length + '/8)', '#FFF7EA', 12);

    var listY = tabY + 38;
    var listH = ch - 134;
    var items = isEnd ? AIGCUtils.EndingsData.ENDINGS : AIGCUtils.EndingsData.ENCYCLOPEDIA_ITEMS;
    var unlocked = isEnd ? st.save.unlockedEndings : st.save.unlockedRecipes;
    var rowH = Math.floor(listH / items.length) - 4;
    if (rowH < 44) rowH = 44;

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var ok = unlocked.indexOf(it.id) !== -1;
      var ry = listY + i * (rowH + 4);
      if (ry + rowH > cy + ch - 54) break;
      rrect(ctx, pad + 12, ry, cw - 24, rowH, 9);
      ctx.fillStyle = ok ? 'rgba(248,193,70,0.14)' : 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.strokeStyle = ok ? '#F8C146' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = ok ? '#FFE066' : '#A68E7E';
      ctx.font = 'bold 12px ' + FONT;
      var head = isEnd
        ? ((ok ? '★ ' : '🔒 ') + it.title + ' [' + it.rank + ']')
        : ((ok ? '★ ' : '🔒 ') + it.name + ' · ' + it.category);
      ctx.fillText(head, pad + 20, ry + 6);

      ctx.fillStyle = ok ? '#FFF3DF' : '#8A7364';
      ctx.font = '10.5px ' + FONT;
      var sub = isEnd ? (ok ? it.summary : it.hint) : it.desc;
      drawWrapped(ctx, sub, pad + 20, ry + 23, cw - 40, 14, 2);
    }

    var closeBtn = { x: pad + 32, y: cy + ch - 46, w: cw - 64, h: 36 };
    m.codexClose = closeBtn;
    drawPill(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, '#D9381E', '#FFE066', '关闭图鉴', '#FFF7EA', 13);
  }

  // ── 7. 暂停弹窗与本地 H5 激励模拟层 ──
  function drawPauseOverlay(ctx, st, layout) {
    var m = layout.modalRects;
    ctx.fillStyle = 'rgba(10, 4, 2, 0.78)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var w = Math.min(300, layout.w - 36);
    var h = 328;
    var x = Math.round((layout.w - w) * 0.5);
    var y = Math.max(layout.topY + 12, Math.round((layout.topY + layout.bottomLimit - h) * 0.5));

    rrect(ctx, x, y, w, h, 16);
    ctx.fillStyle = '#2B130C';
    ctx.fill();
    ctx.strokeStyle = '#E0A443';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText('歇火暂休 · 第 ' + st.day + ' 天', x + w * 0.5, y + 16);

    var btns = [
      { key: 'pauseResume', label: '继续出摊', fill: '#D9381E' },
      { key: 'pauseCodex', label: '秘方图鉴与结局墙', fill: 'rgba(248,193,70,0.22)' },
      { key: 'pauseRestart', label: '重开今日晚市', fill: 'rgba(255,245,230,0.10)' },
      { key: 'pauseShare', label: '分享创业战绩', fill: 'rgba(255,245,230,0.10)' },
      { key: 'pauseHome', label: '返回主招牌', fill: 'rgba(255,245,230,0.08)' }
    ];
    for (var i = 0; i < btns.length; i++) {
      var r = { x: x + 20, y: y + 56 + i * 50, w: w - 40, h: 40 };
      m[btns[i].key] = r;
      rrect(ctx, r.x, r.y, r.w, r.h, 11);
      ctx.fillStyle = btns[i].fill;
      ctx.fill();
      ctx.strokeStyle = i === 0 ? '#FFE066' : 'rgba(224,164,67,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#FFF7EA';
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btns[i].label, r.x + r.w * 0.5, r.y + r.h * 0.5);
    }
  }

  function drawAdPreviewOverlay(ctx, adOv, layout) {
    var m = layout.modalRects;
    ctx.fillStyle = 'rgba(8, 3, 2, 0.86)';
    ctx.fillRect(0, 0, layout.w, layout.h);

    var w = Math.min(320, layout.w - 32);
    var h = 236;
    var x = Math.round((layout.w - w) * 0.5);
    var y = Math.max(layout.topY + 20, Math.round((layout.topY + layout.bottomLimit - h) * 0.5));

    rrect(ctx, x, y, w, h, 16);
    ctx.fillStyle = '#2B140C';
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 右上角 × 取消按钮（严格不发奖）
    var closeBtn = { x: x + w - 42, y: y + 10, w: 32, h: 32 };
    m.adCloseBtn = closeBtn;
    rrect(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.fillStyle = '#FFF7EA';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×', closeBtn.x + 16, closeBtn.y + 16);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFE066';
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('▶ ' + adOv.title, x + w * 0.5, y + 48);

    ctx.fillStyle = '#FFF3DF';
    ctx.font = '13px ' + FONT;
    drawWrapped(ctx, adOv.rewardLabel, x + w * 0.5, y + 84, w - 36, 18, 2);

    ctx.fillStyle = '#B89B84';
    ctx.font = '11px ' + FONT;
    ctx.fillText('本地预览模拟层 · 点右上 × 取消不发奖', x + w * 0.5, y + 132);

    var okBtn = { x: x + 22, y: y + h - 62, w: w - 44, h: 44 };
    m.adCompleteBtn = okBtn;
    rrect(ctx, okBtn.x, okBtn.y, okBtn.w, okBtn.h, 12);
    ctx.fillStyle = '#E03B1E';
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#FFFDF6';
    ctx.font = 'bold 14.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('完成体验 · 立即领取权益', okBtn.x + okBtn.w * 0.5, okBtn.y + okBtn.h * 0.5);
  }

  AIGCUtils.UIModals = {
    drawMorningScene: drawMorningScene,
    drawStoryOverlay: drawStoryOverlay,
    drawBossOverlay: drawBossOverlay,
    drawDayEndScene: drawDayEndScene,
    drawEndingScene: drawEndingScene,
    drawCodexOverlay: drawCodexOverlay,
    drawPauseOverlay: drawPauseOverlay,
    drawAdPreviewOverlay: drawAdPreviewOverlay
  };
})();
