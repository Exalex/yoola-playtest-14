/* Night Market High-Craft Procedural Canvas 2D Art (5 Tiers, 8 Goods, 7 Emotion Portraits) + External Slot Bridge */
(function () {
  var NM = window.NM = window.NM || {};

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawExternalIfReady(ctx, key, x, y, w, h) {
    if (!NM.ArtSlots || !NM.ArtSlots.get) return false;
    var img = NM.ArtSlots.get(key);
    if (!img || !img.width || !img.height) return false;
    var scale = Math.min(w / img.width, h / img.height);
    var dw = img.width * scale;
    var dh = img.height * scale;
    ctx.drawImage(img, x + (w - dw) * 0.5, y + (h - dh) * 0.5, dw, dh);
    return true;
  }

  function drawLantern(ctx, cx, cy, r, sway) {
    ctx.save();
    ctx.translate(cx, cy - r * 1.4);
    ctx.rotate(sway || 0);
    ctx.translate(0, r * 1.4);

    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.4);
    ctx.lineTo(0, -r * 0.9);
    ctx.stroke();

    var glow = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 2.2);
    glow.addColorStop(0, 'rgba(255, 130, 52, 0.45)');
    glow.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E83838';
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = Math.max(1.2, r * 0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.1, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 212, 118, 0.58)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 0.15, r * 0.42, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFD166';
    ctx.fillRect(-r * 0.46, -r * 1.05, r * 0.92, r * 0.24);
    ctx.fillRect(-r * 0.46, r * 0.82, r * 0.92, r * 0.24);

    ctx.strokeStyle = '#FFD166';
    ctx.beginPath();
    ctx.moveTo(0, r * 1.05);
    ctx.lineTo(0, r * 1.6);
    ctx.stroke();
    ctx.restore();
  }

  function drawCoinIcon(ctx, cx, cy, r) {
    ctx.save();
    ctx.fillStyle = '#FFC22E';
    ctx.strokeStyle = '#FFF0A8';
    ctx.lineWidth = Math.max(1.2, r * 0.16);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E88C16';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFE680';
    var sq = r * 0.34;
    ctx.fillRect(cx - sq * 0.5, cy - sq * 0.5, sq, sq);
    ctx.restore();
  }

  function drawFullBackground(ctx, w, h, t) {
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#090E23');
    grad.addColorStop(0.45, '#17193B');
    grad.addColorStop(0.82, '#231639');
    grad.addColorStop(1, '#120E24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    var g1 = ctx.createRadialGradient(w * 0.18, 60, 8, w * 0.18, 60, w * 0.45);
    g1.addColorStop(0, 'rgba(44, 232, 245, 0.16)');
    g1.addColorStop(1, 'rgba(44, 232, 245, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, 240);

    var g2 = ctx.createRadialGradient(w * 0.82, 74, 8, w * 0.82, 74, w * 0.48);
    g2.addColorStop(0, 'rgba(255, 61, 139, 0.18)');
    g2.addColorStop(1, 'rgba(255, 61, 139, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, 240);

    for (var i = 0; i < 24; i++) {
      var sx = ((i * 73 + 19) % 100) * 0.01 * w;
      var sy = ((i * 41 + 11) % 92) + 8;
      var tw = 0.45 + 0.55 * Math.sin(t * 2.1 + i * 1.7);
      ctx.fillStyle = 'rgba(255, 244, 200, ' + (tw * 0.72).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3 === 0 ? 1.8 : 1.1), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, 42);
    ctx.quadraticCurveTo(w * 0.5, 82, w + 10, 42);
    ctx.stroke();

    var lanternFracs = [0.12, 0.3, 0.5, 0.7, 0.88];
    for (var k = 0; k < lanternFracs.length; k++) {
      var f = lanternFracs[k];
      var lx = f * w;
      var ly = 42 + 4 * f * (1 - f) * 40 + 10;
      var sway = Math.sin(t * 1.8 + k * 0.9) * 0.08;
      drawLantern(ctx, lx, ly, 8.5, sway);
    }
    ctx.restore();
  }

  /* 程序化人物情绪头像徽章（7位鲜明角色 + 5种情绪表情，支持 res/art/avatar-*.png 热替换） */
  function drawPortraitBadge(ctx, avatarId, emotion, cx, cy, r) {
    ctx.save();
    var ringColor = emotion === 'angry' ? '#FF5C72' : (emotion === 'excited' ? '#FFD166' : (emotion === 'warm' ? '#FF8A3D' : (emotion === 'worried' ? '#4DA6FF' : '#2EE59D')));

    /* Outer glow + circular badge frame */
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(11, 15, 36, 0.95)';
    ctx.fill();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    if (drawExternalIfReady(ctx, 'avatar_' + avatarId, cx - r, cy - r, r * 2, r * 2)) {
      ctx.restore();
      return;
    }

    var styles = {
      xuemei:    { bg: '#321E5A', shirt: '#FF4F8B', hair: '#2A1D3D', skin: '#FFE2C6', acc: 'camera' },
      landlord:  { bg: '#3D172B', shirt: '#2E263D', hair: '#1A1624', skin: '#E9BC94', acc: 'shades' },
      mom:       { bg: '#3B2340', shirt: '#E86A58', hair: '#3B2824', skin: '#FBD8B6', acc: 'scarf' },
      inspector: { bg: '#152F52', shirt: '#2E6BD6', hair: '#1B2236', skin: '#F5CCA8', acc: 'cap' },
      foodie:    { bg: '#1E394A', shirt: '#2CE8F5', hair: '#4A2B1D', skin: '#FFE0BD', acc: 'beret' },
      vendor:    { bg: '#3D2719', shirt: '#FF7E2C', hair: '#2A2220', skin: '#ECC29B', acc: 'apron' },
      boss:      { bg: '#1E2448', shirt: '#3B4878', hair: '#1B1F33', skin: '#F2C9A2', acc: 'tie' }
    };
    var st = styles[avatarId] || styles.vendor;

    /* Background */
    ctx.fillStyle = st.bg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    /* Shoulders */
    ctx.fillStyle = st.shirt;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.92, r * 0.78, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    /* Scarf / Tie / Apron */
    if (st.acc === 'scarf') {
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(cx - r * 0.45, cy + r * 0.4, r * 0.9, r * 0.25);
    } else if (st.acc === 'tie') {
      ctx.fillStyle = '#FF3D8B';
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.46);
      ctx.lineTo(cx - r * 0.14, cy + r * 0.95);
      ctx.lineTo(cx + r * 0.14, cy + r * 0.95);
      ctx.closePath();
      ctx.fill();
    }

    /* Hair back for xuemei */
    if (avatarId === 'xuemei') {
      ctx.fillStyle = st.hair;
      ctx.beginPath();
      ctx.arc(cx + r * 0.48, cy - r * 0.25, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Head */
    ctx.fillStyle = st.skin;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.05, r * 0.48, 0, Math.PI * 2);
    ctx.fill();

    /* Hair top */
    ctx.fillStyle = st.hair;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.18, r * 0.5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();

    /* Cap / Beret */
    if (st.acc === 'cap') {
      ctx.fillStyle = '#1E4EA8';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.3, r * 0.48, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(cx - r * 0.1, cy - r * 0.54, r * 0.2, r * 0.14);
    } else if (st.acc === 'beret') {
      ctx.fillStyle = '#FF3D8B';
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.08, cy - r * 0.48, r * 0.48, r * 0.22, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Eyes & Shades */
    if (st.acc === 'shades') {
      ctx.fillStyle = '#101220';
      ctx.fillRect(cx - r * 0.36, cy - r * 0.18, r * 0.3, r * 0.18);
      ctx.fillRect(cx + r * 0.06, cy - r * 0.18, r * 0.3, r * 0.18);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.06, cy - r * 0.1);
      ctx.lineTo(cx + r * 0.06, cy - r * 0.1);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1B1830';
      ctx.beginPath();
      ctx.arc(cx - r * 0.18, cy - r * 0.08, r * 0.065, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.18, cy - r * 0.08, r * 0.065, 0, Math.PI * 2);
      ctx.fill();
      /* Brows based on emotion */
      ctx.strokeStyle = st.hair;
      ctx.lineWidth = 1.5;
      if (emotion === 'angry') {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.28, cy - r * 0.25);
        ctx.lineTo(cx - r * 0.08, cy - r * 0.18);
        ctx.moveTo(cx + r * 0.28, cy - r * 0.25);
        ctx.lineTo(cx + r * 0.08, cy - r * 0.18);
        ctx.stroke();
      } else if (emotion === 'worried') {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.28, cy - r * 0.18);
        ctx.lineTo(cx - r * 0.08, cy - r * 0.26);
        ctx.moveTo(cx + r * 0.28, cy - r * 0.18);
        ctx.lineTo(cx + r * 0.08, cy - r * 0.26);
        ctx.stroke();
      }
    }

    /* Mouth based on emotion */
    ctx.strokeStyle = '#8F322B';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    if (emotion === 'happy' || emotion === 'excited' || emotion === 'warm') {
      ctx.arc(cx, cy + r * 0.1, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (emotion === 'angry') {
      ctx.arc(cx, cy + r * 0.24, r * 0.14, 1.15 * Math.PI, 1.85 * Math.PI);
    } else {
      ctx.moveTo(cx - r * 0.12, cy + r * 0.18);
      ctx.lineTo(cx + r * 0.12, cy + r * 0.18);
    }
    ctx.stroke();

    /* Cheek blush for warm/excited */
    if (emotion === 'warm' || emotion === 'excited') {
      ctx.fillStyle = 'rgba(255, 92, 114, 0.35)';
      ctx.beginPath();
      ctx.arc(cx - r * 0.28, cy + r * 0.05, r * 0.09, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.28, cy + r * 0.05, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /* 8种夜市爆款商品精绘图标（优先检查 res/art/ 外部替换槽） */
  function drawItemIcon(ctx, itemId, cx, cy, size) {
    var artKey = 'item_' + itemId;
    if (drawExternalIfReady(ctx, artKey, cx - size * 0.5, cy - size * 0.5, size, size)) {
      return;
    }

    ctx.save();
    ctx.translate(cx, cy);
    var r = size * 0.42;

    if (itemId === 'sausage') {
      ctx.strokeStyle = '#F2D29B';
      ctx.lineWidth = Math.max(2, size * 0.08);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, r * 0.85);
      ctx.lineTo(r * 0.78, -r * 0.78);
      ctx.stroke();

      ctx.strokeStyle = '#E04224';
      ctx.lineWidth = Math.max(6, size * 0.28);
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, r * 0.45);
      ctx.lineTo(r * 0.62, -r * 0.62);
      ctx.stroke();

      ctx.strokeStyle = '#FFA866';
      ctx.lineWidth = Math.max(1.8, size * 0.07);
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, r * 0.22);
      ctx.lineTo(r * 0.38, -r * 0.52);
      ctx.stroke();
    } else if (itemId === 'raincoat') {
      /* 透明加厚雨衣 */
      ctx.fillStyle = 'rgba(77, 166, 255, 0.85)';
      ctx.strokeStyle = '#E0F4FF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -r * 0.48, r * 0.36, Math.PI, Math.PI * 2);
      ctx.lineTo(r * 0.78, r * 0.02);
      ctx.lineTo(r * 0.52, r * 0.18);
      ctx.lineTo(r * 0.58, r * 0.88);
      ctx.lineTo(-r * 0.58, r * 0.88);
      ctx.lineTo(-r * 0.52, r * 0.18);
      ctx.lineTo(-r * 0.78, r * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#FFF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.28);
      ctx.lineTo(0, r * 0.84);
      ctx.stroke();
    } else if (itemId === 'cane') {
      /* 热甘蔗马蹄汁 */
      ctx.fillStyle = '#B8E95B';
      ctx.strokeStyle = '#FFF5C4';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.38);
      ctx.lineTo(r * 0.6, -r * 0.38);
      ctx.lineTo(r * 0.45, r * 0.85);
      ctx.lineTo(-r * 0.45, r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Warm steam curls */
      ctx.strokeStyle = '#FFE680';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 0.52);
      ctx.quadraticCurveTo(-r * 0.38, -r * 0.78, -r * 0.14, -r * 0.98);
      ctx.moveTo(r * 0.2, -r * 0.52);
      ctx.quadraticCurveTo(r * 0.04, -r * 0.78, r * 0.28, -r * 0.98);
      ctx.stroke();

      ctx.fillStyle = '#FF9F2C';
      ctx.beginPath();
      ctx.arc(0, r * 0.22, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemId === 'bobo') {
      var g = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, -r * 0.1, r * 0.95);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      g.addColorStop(0.45, 'rgba(255, 86, 210, 0.65)');
      g.addColorStop(1, 'rgba(44, 232, 245, 0.85)');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#FFE3F8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -r * 0.16, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      var dots = [[-0.3, -0.35, '#FFD166'], [0.28, -0.4, '#2CE8F5'], [0.1, 0.05, '#FF3D8B']];
      for (var d = 0; d < dots.length; d++) {
        ctx.fillStyle = dots[d][2];
        ctx.beginPath();
        ctx.arc(dots[d][0] * r, dots[d][1] * r, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.62);
      ctx.lineTo(0, r * 1.05);
      ctx.stroke();
    } else if (itemId === 'warmer') {
      roundRectPath(ctx, -r * 0.82, -r * 0.72, r * 1.64, r * 1.44, r * 0.32);
      ctx.fillStyle = '#FFF0DC';
      ctx.fill();
      ctx.strokeStyle = '#FF6B2C';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FF5526';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.quadraticCurveTo(r * 0.48, r * 0.05, 0, r * 0.46);
      ctx.quadraticCurveTo(-r * 0.48, r * 0.05, 0, -r * 0.45);
      ctx.fill();

      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemId === 'lemon') {
      ctx.fillStyle = '#2EE59D';
      ctx.strokeStyle = '#D8FFF0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, -r * 0.52);
      ctx.lineTo(r * 0.62, -r * 0.52);
      ctx.lineTo(r * 0.46, r * 0.84);
      ctx.lineTo(-r * 0.46, r * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFE14D';
      ctx.beginPath();
      ctx.arc(0, r * 0.12, r * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FF5C8A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 0.18, -r * 0.52);
      ctx.lineTo(r * 0.42, -r * 1.0);
      ctx.stroke();
    } else if (itemId === 'case') {
      roundRectPath(ctx, -r * 0.56, -r * 0.86, r * 1.12, r * 1.72, r * 0.24);
      var cg = ctx.createLinearGradient(-r * 0.5, -r * 0.8, r * 0.5, r * 0.8);
      cg.addColorStop(0, '#2CE8F5');
      cg.addColorStop(1, '#7B61FF');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = '#E6FBFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      roundRectPath(ctx, -r * 0.38, -r * 0.68, r * 0.44, r * 0.44, r * 0.1);
      ctx.fillStyle = '#181C3E';
      ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(r * 0.06, r * 0.22, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      roundRectPath(ctx, -r * 0.78, -r * 0.64, r * 1.56, r * 1.44, r * 0.22);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.strokeStyle = '#FFF5C4';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#FF3D8B';
      ctx.fillRect(-r * 0.16, -r * 0.64, r * 0.32, r * 1.44);
      ctx.fillRect(-r * 0.78, -r * 0.1, r * 1.56, r * 0.28);

      ctx.fillStyle = '#20184C';
      ctx.beginPath();
      ctx.arc(0, r * 0.04, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.font = 'bold ' + Math.round(size * 0.32) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, r * 0.06);
    }

    ctx.restore();
  }

  /* 5阶店铺/步行街主舞台精绘（随 tier 1→5 肉眼可见建筑跃升！） */
  function drawStageScene(ctx, rect, state, t) {
    var x = rect.x;
    var y = rect.y;
    var w = rect.w;
    var h = rect.h;
    var tier = state.tier || 1;
    var trend = state.todayTrend;
    var spot = state.selectedSpot;

    ctx.save();
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.clip();

    var bg = ctx.createLinearGradient(x, y, x, y + h);
    if (tier === 5) {
      bg.addColorStop(0, '#221048');
      bg.addColorStop(0.55, '#4A184E');
      bg.addColorStop(1, '#291234');
    } else if (tier === 4) {
      bg.addColorStop(0, '#101842');
      bg.addColorStop(0.58, '#281A5C');
      bg.addColorStop(1, '#1A163C');
    } else if (tier === 3) {
      bg.addColorStop(0, '#0C1C3E');
      bg.addColorStop(0.6, '#1C2252');
      bg.addColorStop(1, '#161634');
    } else {
      bg.addColorStop(0, '#0D1433');
      bg.addColorStop(0.62, '#1F1B48');
      bg.addColorStop(1, '#171532');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    var groundY = y + h * 0.77;
    ctx.fillStyle = 'rgba(14, 18, 44, 0.85)';
    var bCount = 9;
    var bw = w / bCount;
    for (var i = 0; i < bCount; i++) {
      var bh = 28 + ((i * 29 + tier * 11) % 42);
      var bx = x + i * bw;
      var by = groundY - bh;
      ctx.fillRect(bx + 1, by, bw - 2, bh);
      ctx.fillStyle = (i % 2 === 0) ? 'rgba(255, 210, 110, 0.28)' : 'rgba(44, 232, 245, 0.22)';
      for (var wy = by + 6; wy < groundY - 8; wy += 10) {
        for (var wx = bx + 5; wx < bx + bw - 8; wx += 9) {
          if ((wx + wy + i) % 3 !== 0) ctx.fillRect(wx, wy, 4, 5);
        }
      }
      ctx.fillStyle = 'rgba(14, 18, 44, 0.85)';
    }

    /* Tier 5 festive fireworks in sky */
    if (tier === 5) {
      var fwSpots = [0.22, 0.78];
      for (var fw = 0; fw < fwSpots.length; fw++) {
        var fcx = x + w * fwSpots[fw];
        var fcy = y + h * 0.24;
        var prog = (t * 0.9 + fw * 0.5) % 1;
        ctx.strokeStyle = fw === 0 ? 'rgba(255, 209, 102, ' + (1 - prog).toFixed(2) + ')' : 'rgba(255, 61, 139, ' + (1 - prog).toFixed(2) + ')';
        ctx.lineWidth = 1.6;
        for (var ray = 0; ray < 8; ray++) {
          var a = (ray / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(fcx + Math.cos(a) * prog * 8, fcy + Math.sin(a) * prog * 8);
          ctx.lineTo(fcx + Math.cos(a) * prog * 24, fcy + Math.sin(a) * prog * 24);
          ctx.stroke();
        }
      }
    }

    var st = ctx.createLinearGradient(x, groundY, x, y + h);
    st.addColorStop(0, '#221E48');
    st.addColorStop(1, '#13112B');
    ctx.fillStyle = st;
    ctx.fillRect(x, groundY, w, y + h - groundY);

    ctx.strokeStyle = tier >= 4 ? '#FFD166' : '#5867A8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x + w, groundY);
    ctx.stroke();

    var cx = x + w * 0.5;
    var glowR = tier >= 4 ? w * 0.44 : w * 0.32;
    var lg = ctx.createRadialGradient(cx, groundY - 6, 8, cx, groundY - 6, glowR);
    lg.addColorStop(0, tier === 5 ? 'rgba(255, 209, 102, 0.48)' : 'rgba(255, 116, 44, 0.36)');
    lg.addColorStop(1, 'rgba(255, 116, 44, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(x, y, w, h);

    var stallScale = Math.min(w / 360, h / 160) * (state.stallBounce || 1);
    var externalDrawn = drawExternalIfReady(ctx, 'stall_tier_' + tier, cx - 108 * stallScale, groundY - 124 * stallScale, 216 * stallScale, 132 * stallScale);

    if (!externalDrawn) {
      drawProceduralStall(ctx, cx, groundY + 4, stallScale, tier, t, state);
    }

    /* Sizzling steam above stall */
    for (var s = 0; s < 5; s++) {
      var sp = (t * 0.85 + s * 0.21) % 1;
      var sx = cx - 22 + s * 11 + Math.sin(t * 3 + s) * 5;
      var sy = groundY - 46 * stallScale - sp * 34;
      ctx.fillStyle = 'rgba(255, 244, 224, ' + ((1 - sp) * 0.38).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, 3 + sp * 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawCustomers(ctx, x, groundY + 12, w, state, t);
    drawWeatherFx(ctx, x, y, w, h, trend ? trend.weather : 'clear', t);

    /* Top-left Tier pill */
    var tierInfo = NM.CONFIG.TIERS[tier - 1] || NM.CONFIG.TIERS[0];
    roundRectPath(ctx, x + 7, y + 7, 122, 22, 11);
    ctx.fillStyle = 'rgba(11, 15, 36, 0.84)';
    ctx.fill();
    ctx.strokeStyle = tierInfo.badgeColor;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = tierInfo.badgeColor;
    ctx.font = 'bold 10.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tier + '阶 · ' + tierInfo.shortName, x + 14, y + 18);

    /* Top-right Spot + KOL indicator */
    var spotTxt = (spot ? spot.shortName : '地铁口') + (state.kolActive ? ' · 达人×3' : '');
    var pillW = state.kolActive ? 114 : 72;
    roundRectPath(ctx, x + w - pillW - 7, y + 7, pillW, 22, 11);
    ctx.fillStyle = state.kolActive ? 'rgba(255, 61, 139, 0.88)' : 'rgba(11, 15, 36, 0.84)';
    ctx.fill();
    ctx.strokeStyle = state.kolActive ? '#FFD166' : '#4E5FA8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#FFF8EB';
    ctx.font = 'bold 10.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(spotTxt, x + w - pillW * 0.5 - 7, y + 18);

    /* Boss Exam Indicator (Nights 5/10/15/20/25) */
    if (state.todayBoss) {
      var bTxt = '⚔ 第' + state.night + '夜生死考 · 目标 ' + state.todayBoss.targetGross + '银元';
      var bw2 = 178;
      roundRectPath(ctx, x + 7, y + h - 26, bw2, 20, 10);
      ctx.fillStyle = 'rgba(196, 32, 68, 0.9)';
      ctx.fill();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFF8EB';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(bTxt, x + 7 + bw2 * 0.5, y + h - 16);
    }

    /* Combo meter during live selling */
    if (state.phase === 'open' && state.combo > 1) {
      var pulse = 1 + Math.sin(t * 14) * 0.06;
      ctx.save();
      ctx.translate(x + w * 0.5, y + 19);
      ctx.scale(pulse, pulse);
      roundRectPath(ctx, -60, -12, 120, 24, 12);
      ctx.fillStyle = 'rgba(255, 107, 44, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#FFE680';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#FFFDF0';
      ctx.font = 'bold 11.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔥 ' + state.combo + '连击 ×' + state.comboMul.toFixed(1), 0, 1);
      ctx.restore();
    }

    ctx.restore();
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.strokeStyle = tier === 5 ? '#FFD166' : '#4E5FA8';
    ctx.lineWidth = tier === 5 ? 2 : 1.4;
    ctx.stroke();
  }

  function drawProceduralStall(ctx, cx, baseY, sc, tier, t, state) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(sc, sc);

    if (tier === 5) {
      /* 5阶：不夜城黄金步行街双飞檐大牌坊 */
      ctx.fillStyle = '#A82032';
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2;
      ctx.fillRect(-136, -112, 13, 112);
      ctx.strokeRect(-136, -112, 13, 112);
      ctx.fillRect(123, -112, 13, 112);
      ctx.strokeRect(123, -112, 13, 112);

      /* Upper & lower curved pagoda eaves */
      ctx.fillStyle = '#C92A3E';
      ctx.beginPath();
      ctx.moveTo(-154, -104);
      ctx.lineTo(-110, -128);
      ctx.lineTo(110, -128);
      ctx.lineTo(154, -104);
      ctx.lineTo(140, -94);
      ctx.lineTo(-140, -94);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      roundRectPath(ctx, -68, -121, 136, 22, 6);
      ctx.fillStyle = '#1B1446';
      ctx.fill();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ 黄金步行街总掌柜 ★', 0, -110);

      drawLantern(ctx, -114, -76, 7.5, Math.sin(t * 2) * 0.08);
      drawLantern(ctx, 114, -76, 7.5, Math.sin(t * 2 + 1) * 0.08);
    }

    if (tier === 4) {
      /* 4阶：双层集装箱潮玩市集 */
      roundRectPath(ctx, -104, -104, 208, 52, 8);
      ctx.fillStyle = '#24326E';
      ctx.fill();
      ctx.strokeStyle = '#B56BFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(44, 232, 245, 0.25)';
      ctx.lineWidth = 1.4;
      for (var c = -88; c <= 88; c += 16) {
        ctx.beginPath();
        ctx.moveTo(c, -100);
        ctx.lineTo(c, -56);
        ctx.stroke();
      }

      roundRectPath(ctx, -70, -96, 140, 22, 6);
      ctx.fillStyle = '#141136';
      ctx.fill();
      ctx.strokeStyle = '#FF3D8B';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#2CE8F5';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ 双层集装箱潮玩市集 ★', 0, -85);
    }

    if (tier === 3) {
      /* 3阶：霓虹复古美食餐车 */
      roundRectPath(ctx, -92, -88, 184, 86, 12);
      ctx.fillStyle = '#1F2C63';
      ctx.fill();
      ctx.strokeStyle = '#2CE8F5';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      /* Serving window */
      roundRectPath(ctx, -64, -72, 128, 36, 6);
      ctx.fillStyle = '#121536';
      ctx.fill();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      /* Rooftop neon marquee */
      roundRectPath(ctx, -64, -104, 128, 18, 6);
      ctx.fillStyle = '#191445';
      ctx.fill();
      ctx.strokeStyle = '#2CE8F5';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♪ 霓虹星光美食餐车 ♪', 0, -95);
    }

    var halfW = tier === 1 ? 58 : (tier === 2 ? 74 : (tier === 3 ? 82 : 88));
    var roofTop = tier === 1 ? -76 : (tier === 3 ? -78 : -84);

    if (tier !== 3) {
      ctx.fillStyle = tier >= 2 ? '#FFD166' : '#CBD5F0';
      ctx.fillRect(-halfW + 8, roofTop + 14, 5, 42);
      ctx.fillRect(halfW - 13, roofTop + 14, 5, 42);

      var stripes = tier === 1 ? 4 : 6;
      var awW = halfW * 2 + 16;
      var sw = awW / stripes;
      for (var s = 0; s < stripes; s++) {
        var sx0 = -halfW - 8 + s * sw;
        ctx.fillStyle = (s % 2 === 0) ? (tier >= 4 ? '#FF3D8B' : '#E83B3B') : '#FFF2CC';
        ctx.fillRect(sx0, roofTop, sw + 0.5, 18);
        ctx.beginPath();
        ctx.arc(sx0 + sw * 0.5, roofTop + 18, sw * 0.5, 0, Math.PI);
        ctx.fill();
      }
    }

    if (tier === 2) {
      roundRectPath(ctx, -58, roofTop - 18, 116, 18, 6);
      ctx.fillStyle = '#191445';
      ctx.fill();
      ctx.strokeStyle = '#FF4F8B';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#FFD166';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('灯笼网红爆品摊', 0, roofTop - 9);
      drawLantern(ctx, -halfW + 2, roofTop + 30, 7, Math.sin(t * 2.3) * 0.1);
      drawLantern(ctx, halfW - 2, roofTop + 30, 7, Math.sin(t * 2.3 + 1.2) * 0.1);
    } else if (tier === 1) {
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(0, roofTop + 26, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Counter & Sizzling Griddle */
    roundRectPath(ctx, -halfW - 4, -40, (halfW + 4) * 2, 11, 4);
    ctx.fillStyle = '#4B578C';
    ctx.fill();
    ctx.strokeStyle = '#9FB3E8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#2B2038';
    ctx.fillRect(-34, -44, 68, 7);
    ctx.strokeStyle = '#FF7E2C';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-34, -44, 68, 7);

    var sCount = tier >= 2 ? 4 : 3;
    for (var k = 0; k < sCount; k++) {
      var kx = -22 + k * 15;
      ctx.fillStyle = '#E04224';
      ctx.beginPath();
      ctx.ellipse(kx, -44 + Math.sin(t * 8 + k) * 0.8, 6, 3.2, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Lower Cart Body */
    roundRectPath(ctx, -halfW, -30, halfW * 2, 30, 7);
    ctx.fillStyle = tier === 5 ? '#FF9426' : (tier >= 3 ? '#FF6B2C' : '#D95A2B');
    ctx.fill();
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    roundRectPath(ctx, -halfW + 10, -24, (halfW - 10) * 2, 18, 5);
    ctx.fillStyle = '#1B1646';
    ctx.fill();
    ctx.strokeStyle = tier >= 3 ? '#2CE8F5' : '#FF3D8B';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#FFE680';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var frontLabel = state.phase === 'open' ? '热卖爆单 · 欢迎光临' : '今晚风口 · 现烤现卖';
    ctx.fillText(frontLabel, 0, -15);

    var wheelOff = halfW - 22;
    for (var side = -1; side <= 1; side += 2) {
      ctx.fillStyle = '#1B2038';
      ctx.strokeStyle = '#D0DCF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(side * wheelOff, 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(side * wheelOff, 2, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawCustomers(ctx, stageX, footY, stageW, state, t) {
    var list = state.customers || [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var cx = stageX + c.x * stageW;
      var bob = Math.abs(Math.sin(t * 7 + c.seed)) * 3.5;
      var cy = footY - bob;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(cx, footY + 4, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      roundRectPath(ctx, cx - 8, cy - 22, 16, 18, 7);
      ctx.fillStyle = c.shirt;
      ctx.fill();
      ctx.strokeStyle = '#FFF8EB';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#FFE0BD';
      ctx.beginPath();
      ctx.arc(cx, cy - 29, 8.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c.hair;
      ctx.beginPath();
      ctx.arc(cx, cy - 31.5, 8.5, Math.PI, Math.PI * 2);
      ctx.fill();

      if (c.wantId && !c.served) {
        roundRectPath(ctx, cx - 15, cy - 64, 30, 24, 8);
        ctx.fillStyle = 'rgba(255, 250, 236, 0.96)';
        ctx.fill();
        ctx.strokeStyle = '#FF6B2C';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        drawItemIcon(ctx, c.wantId, cx, cy - 52, 18);
      } else if (c.served) {
        ctx.fillStyle = '#2EE59D';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★真香', cx, cy - 44);
      }
    }
  }

  function drawWeatherFx(ctx, x, y, w, h, weather, t) {
    if (weather === 'snow') {
      ctx.fillStyle = 'rgba(180, 242, 255, 0.72)';
      for (var i = 0; i < 18; i++) {
        var fx = x + ((i * 53 + t * 28) % w);
        var fy = y + ((i * 37 + t * 52) % h);
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (weather === 'rain') {
      ctx.strokeStyle = 'rgba(120, 208, 255, 0.55)';
      ctx.lineWidth = 1.3;
      for (var r = 0; r < 22; r++) {
        var rx = x + ((r * 47 + t * 90) % w);
        var ry = y + ((r * 31 + t * 220) % h);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 12);
        ctx.stroke();
      }
    } else if (weather === 'hearts') {
      for (var p = 0; p < 10; p++) {
        var px = x + ((p * 61 + Math.sin(t + p) * 14) % w);
        var py = y + h - ((p * 29 + t * 24) % h);
        ctx.fillStyle = 'rgba(255, 105, 180, 0.55)';
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (weather === 'spotlight') {
      ctx.save();
      var ang = Math.sin(t * 1.4) * 0.35;
      ctx.fillStyle = 'rgba(44, 232, 245, 0.09)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y + h);
      ctx.lineTo(x + w * (0.2 + ang) - 35, y);
      ctx.lineTo(x + w * (0.2 + ang) + 35, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 61, 139, 0.09)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.8, y + h);
      ctx.lineTo(x + w * (0.8 - ang) - 35, y);
      ctx.lineTo(x + w * (0.8 - ang) + 35, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  NM.Art = {
    roundRectPath: roundRectPath,
    drawLantern: drawLantern,
    drawCoinIcon: drawCoinIcon,
    drawFullBackground: drawFullBackground,
    drawPortraitBadge: drawPortraitBadge,
    drawItemIcon: drawItemIcon,
    drawStageScene: drawStageScene
  };
})();
