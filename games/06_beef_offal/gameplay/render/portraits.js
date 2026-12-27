(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 9 位核心角色程序化情绪头像徽章（原生支持 res/art/portrait-<id>.png 热替换）
  var CHARACTER_SPECS = {
    boss:      { name: '牛杂摊主',   bg: '#4E2414', rim: '#F8C146', skin: '#F4C59F', hair: '#231915', coat: '#B53822', hat: 'bandana' },
    aming:     { name: '骑手阿明',   bg: '#3B2D0F', rim: '#F7C948', skin: '#EBB990', hair: '#211B18', coat: '#E5A124', hat: 'helmet' },
    granny:    { name: '巷尾陈阿婆', bg: '#2B3A2E', rim: '#78C2AD', skin: '#ECC4A3', hair: '#CFD4DC', coat: '#3E6E52', hat: 'bun' },
    landlord:  { name: '包租公强叔', bg: '#451E1E', rim: '#FF784E', skin: '#E5B28C', hair: '#1E1A18', coat: '#5C3144', hat: 'glasses_gold' },
    capital:   { name: '连锁总监',   bg: '#1E2A3D', rim: '#6BB8FF', skin: '#F3CBB0', hair: '#1C1F26', coat: '#263954', hat: 'suit' },
    critic:    { name: '纪录片导演', bg: '#2D213B', rim: '#E0A443', skin: '#F2C7A4', hair: '#2D2622', coat: '#4D3C63', hat: 'beret' },
    inspector: { name: '市场巡查员', bg: '#1B3442', rim: '#5CC6D0', skin: '#F0C29E', hair: '#1C1D22', coat: '#2B5B78', hat: 'cap' },
    butcher:   { name: '屠宰场老梁', bg: '#3E1F19', rim: '#E88C54', skin: '#E0A77E', hair: '#251D19', coat: '#6E3B2B', hat: 'apron' },
    blogger:   { name: '探店大V',    bg: '#3D1942', rim: '#FF85C0', skin: '#FCE0C6', hair: '#2A1833', coat: '#9B42C8', hat: 'shades' }
  };

  function getCharacterName(id) {
    return (CHARACTER_SPECS[id] && CHARACTER_SPECS[id].name) || '老街人物';
  }

  function drawPortrait(ctx, speakerId, mood, cx, cy, r) {
    var spec = CHARACTER_SPECS[speakerId] || CHARACTER_SPECS.boss;
    mood = mood || 'happy';

    ctx.save();
    // 圆形底盘与金边
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = spec.bg;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = spec.rim;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    ctx.clip();

    // 若外部素材已放入 res/art/portrait-<id>.png 并启用，则优先绘制外部高清头像
    var artKey = 'portrait-' + speakerId;
    if (AIGCUtils.ArtLoader && AIGCUtils.ArtLoader.getImage(artKey)) {
      AIGCUtils.ArtLoader.drawOrFallback(ctx, artKey, cx - r, cy - r, r * 2, r * 2, null);
      ctx.restore();
      return;
    }

    // 背景径向暖光
    var glow = ctx.createRadialGradient(cx, cy - r * 0.1, r * 0.1, cx, cy, r);
    glow.addColorStop(0, 'rgba(255,220,150,0.22)');
    glow.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // 衣服肩膀
    ctx.fillStyle = spec.coat;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.92, r * 0.72, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // 特色衣领/饰品
    if (spec.hat === 'glasses_gold') {
      // 大金链
      ctx.strokeStyle = '#FFD54F';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.56, r * 0.28, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else if (spec.hat === 'suit') {
      ctx.fillStyle = '#FFF5E6';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.18, cy + r * 0.48);
      ctx.lineTo(cx, cy + r * 0.78);
      ctx.lineTo(cx + r * 0.18, cy + r * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#D9381E';
      ctx.fillRect(cx - 2.2, cy + r * 0.52, 4.4, r * 0.34);
    } else if (spec.hat === 'apron' || spec.hat === 'bandana') {
      ctx.fillStyle = '#FFF3DF';
      ctx.fillRect(cx - r * 0.24, cy + r * 0.54, r * 0.48, r * 0.45);
    }

    // 脖子与头部
    ctx.fillStyle = spec.skin;
    ctx.fillRect(cx - r * 0.14, cy + r * 0.22, r * 0.28, r * 0.3);
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.04, r * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // 头发/头饰
    ctx.fillStyle = spec.hair;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.14, r * 0.43, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();

    if (spec.hat === 'bun') {
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.54, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.hat === 'helmet') {
      ctx.fillStyle = '#F7B928';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.16, r * 0.48, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2A1E12';
      ctx.fillRect(cx - r * 0.46, cy - r * 0.20, r * 0.92, r * 0.10);
    } else if (spec.hat === 'bandana') {
      ctx.fillStyle = '#D9381E';
      ctx.fillRect(cx - r * 0.43, cy - r * 0.30, r * 0.86, r * 0.14);
    } else if (spec.hat === 'beret') {
      ctx.fillStyle = '#3B284F';
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.05, cy - r * 0.42, r * 0.50, r * 0.20, -0.15, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.hat === 'cap') {
      ctx.fillStyle = '#1E4663';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.20, r * 0.45, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8C146';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.34, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }

    // 眼睛与情绪眉毛
    var eyeY = cy - r * 0.03;
    var eyeDx = r * 0.15;
    if (spec.hat === 'shades') {
      ctx.fillStyle = '#191426';
      ctx.fillRect(cx - r * 0.30, eyeY - r * 0.08, r * 0.24, r * 0.15);
      ctx.fillRect(cx + r * 0.06, eyeY - r * 0.08, r * 0.24, r * 0.15);
      ctx.strokeStyle = '#F8C146';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - r * 0.30, eyeY - r * 0.08, r * 0.24, r * 0.15);
      ctx.strokeRect(cx + r * 0.06, eyeY - r * 0.08, r * 0.24, r * 0.15);
    } else {
      ctx.fillStyle = '#241712';
      var eyeR = mood === 'shocked' ? r * 0.065 : r * 0.05;
      ctx.beginPath();
      ctx.arc(cx - eyeDx, eyeY, eyeR, 0, Math.PI * 2);
      ctx.arc(cx + eyeDx, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      if (spec.hat === 'glasses_gold') {
        ctx.strokeStyle = '#FFD54F';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx - eyeDx, eyeY, r * 0.11, 0, Math.PI * 2);
        ctx.arc(cx + eyeDx, eyeY, r * 0.11, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 眉毛根据情绪变化
    ctx.strokeStyle = spec.hair === '#CFD4DC' ? '#8C929B' : '#2D1C16';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'angry') {
      ctx.moveTo(cx - eyeDx - 5, eyeY - 7); ctx.lineTo(cx - eyeDx + 4, eyeY - 4);
      ctx.moveTo(cx + eyeDx + 5, eyeY - 7); ctx.lineTo(cx + eyeDx - 4, eyeY - 4);
    } else if (mood === 'worried') {
      ctx.moveTo(cx - eyeDx - 5, eyeY - 4); ctx.lineTo(cx - eyeDx + 4, eyeY - 8);
      ctx.moveTo(cx + eyeDx + 5, eyeY - 4); ctx.lineTo(cx + eyeDx - 4, eyeY - 8);
    } else if (mood === 'smug') {
      ctx.moveTo(cx - eyeDx - 5, eyeY - 6); ctx.lineTo(cx - eyeDx + 4, eyeY - 6);
      ctx.moveTo(cx + eyeDx - 4, eyeY - 8); ctx.lineTo(cx + eyeDx + 5, eyeY - 5);
    } else {
      ctx.moveTo(cx - eyeDx - 5, eyeY - 7); ctx.lineTo(cx - eyeDx + 4, eyeY - 7);
      ctx.moveTo(cx + eyeDx - 4, eyeY - 7); ctx.lineTo(cx + eyeDx + 5, eyeY - 7);
    }
    ctx.stroke();

    // 嘴巴表情
    var mY = cy + r * 0.16;
    ctx.strokeStyle = '#7A2E20';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (mood === 'happy' || mood === 'warm') {
      ctx.arc(cx, mY - 2, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (mood === 'angry' || mood === 'worried') {
      ctx.arc(cx, mY + 6, r * 0.12, 1.15 * Math.PI, 1.85 * Math.PI);
    } else if (mood === 'shocked') {
      ctx.fillStyle = '#7A2E20';
      ctx.arc(cx, mY + 1, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // smug
      ctx.moveTo(cx - r * 0.10, mY + 2);
      ctx.quadraticCurveTo(cx + r * 0.04, mY + 4, cx + r * 0.14, mY - 3);
    }
    ctx.stroke();

    // 情绪小角标（左下微光）
    ctx.restore();
  }

  AIGCUtils.Portraits = {
    CHARACTER_SPECS: CHARACTER_SPECS,
    getCharacterName: getCharacterName,
    drawPortrait: drawPortrait
  };
})();
