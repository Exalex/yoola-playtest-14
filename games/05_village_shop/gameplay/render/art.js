(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _imgCache = {};
  var _imgRequested = {};
  var FONT = '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif';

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

  function tryGetExternalImage(key) {
    if (_imgCache[key]) return _imgCache[key];
    var slots = AIGCUtils.Config && AIGCUtils.Config.ART_SLOTS;
    if (!slots || !slots.enabled || !slots.available || !slots.available[key]) {
      return null;
    }
    if (_imgRequested[key]) return null;
    _imgRequested[key] = true;

    if (typeof KwaiRender !== 'undefined' && KwaiRender && KwaiRender.loadImage) {
      var pngPath = (slots.baseDir || 'res/art/') + key + '.png';
      var webpPath = (slots.baseDir || 'res/art/') + key + '.webp';
      KwaiRender.loadImage({
        src: pngPath,
        onSuccess: function (img) {
          _imgCache[key] = img;
        },
        onFail: function () {
          KwaiRender.loadImage({
            src: webpPath,
            onSuccess: function (img2) {
              _imgCache[key] = img2;
            },
            onFail: function () {}
          });
        }
      });
    }
    return null;
  }

  function drawImageContain(ctx, img, x, y, w, h) {
    if (!img || !img.width || !img.height) return false;
    var scale = Math.min(w / img.width, h / img.height);
    var dw = img.width * scale;
    var dh = img.height * scale;
    ctx.drawImage(img, x + (w - dw) * 0.5, y + (h - dh) * 0.5, dw, dh);
    return true;
  }

  function drawImageCover(ctx, img, x, y, w, h) {
    if (!img || !img.width || !img.height) return false;
    var scale = Math.max(w / img.width, h / img.height);
    var dw = img.width * scale;
    var dh = img.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, x + (w - dw) * 0.5, y + (h - dh) * 0.5, dw, dh);
    ctx.restore();
    return true;
  }

  // ── 6 大童年爆品程序化精绘（保留 res/art/ 热替换槽）──────────────────────
  function drawItemIcon(ctx, itemId, x, y, size) {
    var ext = tryGetExternalImage('item-' + itemId);
    if (ext && drawImageContain(ctx, ext, x, y, size, size)) return;

    ctx.save();
    var cx = x + size * 0.5;
    var cy = y + size * 0.5;

    rrect(ctx, x, y, size, size, size * 0.24);
    var bgGrad = ctx.createLinearGradient(x, y, x, y + size);
    bgGrad.addColorStop(0, '#FFFDF7');
    bgGrad.addColorStop(1, '#F6E5C6');
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.strokeStyle = '#D6B37C';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    if (itemId === 'latiao') {
      var pw = size * 0.58;
      var ph = size * 0.72;
      var px = cx - pw * 0.5;
      var py = cy - ph * 0.5;
      rrect(ctx, px, py, pw, ph, 4);
      var g = ctx.createLinearGradient(px, py, px + pw, py + ph);
      g.addColorStop(0, '#FF683B');
      g.addColorStop(0.55, '#D9311E');
      g.addColorStop(1, '#9E1B12');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFD447';
      ctx.fillRect(px + 1, py + 2, pw - 2, 3.2);
      ctx.fillRect(px + 1, py + ph - 5.2, pw - 2, 3.2);
      rrect(ctx, px + 4, py + ph * 0.34, pw - 8, ph * 0.36, 3);
      ctx.fillStyle = '#FFF0D6';
      ctx.fill();
      ctx.fillStyle = '#B83214';
      for (var k = 0; k < 3; k++) {
        ctx.fillRect(px + 5.5 + k * ((pw - 13) / 3), py + ph * 0.39, 3, ph * 0.26);
      }
      ctx.fillStyle = '#FFE46B';
      ctx.beginPath();
      ctx.arc(cx, py + ph * 0.21, size * 0.075, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemId === 'soda') {
      var bw = size * 0.36;
      var bh = size * 0.52;
      var bx = cx - bw * 0.5;
      var by = cy - bh * 0.22;
      ctx.fillStyle = '#D9EFE2';
      ctx.fillRect(cx - bw * 0.28, y + size * 0.14, bw * 0.56, size * 0.22);
      rrect(ctx, cx - bw * 0.34, y + size * 0.10, bw * 0.68, size * 0.09, 2);
      ctx.fillStyle = '#E04225';
      ctx.fill();
      rrect(ctx, bx, by, bw, bh, bw * 0.32);
      var sg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      sg.addColorStop(0, '#FFA33B');
      sg.addColorStop(0.55, '#FF6D1A');
      sg.addColorStop(1, '#CC4408');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = '#73B396';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#FFF8E7';
      ctx.fillRect(bx + 1.5, by + bh * 0.32, bw - 3, bh * 0.26);
      ctx.fillStyle = '#E04225';
      ctx.fillRect(bx + 3.5, by + bh * 0.41, bw - 7, 2.5);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(cx - bw * 0.18, by + bh * 0.18, 1.7, 0, Math.PI * 2);
      ctx.arc(cx + bw * 0.12, by + bh * 0.72, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(bx + 2.5, by + 3, 2, bh - 7);
    } else if (itemId === 'noodle') {
      var nw = size * 0.68;
      var nh = size * 0.64;
      var nx = cx - nw * 0.5;
      var ny = cy - nh * 0.5;
      rrect(ctx, nx, ny, nw, nh, 5);
      var ng = ctx.createLinearGradient(nx, ny, nx + nw, ny + nh);
      ng.addColorStop(0, '#FFE05C');
      ng.addColorStop(1, '#E68A1E');
      ctx.fillStyle = ng;
      ctx.fill();
      ctx.strokeStyle = '#B83A1D';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#D93829';
      ctx.fillRect(nx + 2, cy - size * 0.11, nw - 4, size * 0.16);
      ctx.strokeStyle = '#FFF5CC';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(nx + 6, ny + nh * 0.74);
      ctx.quadraticCurveTo(cx - 4, ny + nh * 0.62, cx, ny + nh * 0.74);
      ctx.quadraticCurveTo(cx + 4, ny + nh * 0.84, nx + nw - 6, ny + nh * 0.72);
      ctx.stroke();
      rrect(ctx, nx + nw - 10, ny - 2, 11, 13, 2);
      ctx.fillStyle = '#2B6CB0';
      ctx.fill();
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (itemId === 'cracker') {
      var cw = size * 0.66;
      var ch = size * 0.58;
      var fx = cx - cw * 0.5;
      var fy = cy - ch * 0.35;
      rrect(ctx, fx, fy, cw, ch, 4);
      var fg = ctx.createLinearGradient(fx, fy, fx + cw, fy + ch);
      fg.addColorStop(0, '#F04A38');
      fg.addColorStop(1, '#A61D14');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.moveTo(cx, fy + ch * 0.2);
      ctx.lineTo(cx + cw * 0.24, fy + ch * 0.52);
      ctx.lineTo(cx, fy + ch * 0.84);
      ctx.lineTo(cx - cw * 0.24, fy + ch * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFAE2B';
      ctx.lineWidth = 1.6;
      for (var s = 0; s < 5; s++) {
        var ang = -Math.PI * 0.85 + s * (Math.PI * 0.18);
        ctx.beginPath();
        ctx.moveTo(cx, fy - 1);
        ctx.lineTo(cx + Math.cos(ang) * size * 0.21, fy - 1 + Math.sin(ang) * size * 0.21);
        ctx.stroke();
      }
    } else if (itemId === 'candy') {
      var tw = size * 0.48;
      var th = size * 0.34;
      var tx = cx - tw * 0.5;
      var ty = cy - th * 0.5;
      ctx.fillStyle = '#EDF5FF';
      ctx.strokeStyle = '#2A6BB0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx, cy);
      ctx.lineTo(tx - size * 0.16, ty - 2);
      ctx.lineTo(tx - size * 0.16, ty + th + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx + tw, cy);
      ctx.lineTo(tx + tw + size * 0.16, ty - 2);
      ctx.lineTo(tx + tw + size * 0.16, ty + th + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      rrect(ctx, tx, ty, tw, th, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#2A6BB0';
      ctx.stroke();
      ctx.fillStyle = '#D93829';
      ctx.fillRect(tx + 2, ty + 2, tw - 4, th * 0.28);
      ctx.fillStyle = '#2A6BB0';
      ctx.fillRect(tx + 2, ty + th - th * 0.28 - 2, tw - 4, th * 0.28);
    } else if (itemId === 'console') {
      var gw = size * 0.54;
      var gh = size * 0.72;
      var gx = cx - gw * 0.5;
      var gy = cy - gh * 0.5;
      rrect(ctx, gx, gy, gw, gh, 5);
      var cg = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
      cg.addColorStop(0, '#EFEBD8');
      cg.addColorStop(1, '#CFC6AE');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = '#6B6254';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      rrect(ctx, gx + 4, gy + 4, gw - 8, gh * 0.42, 3);
      ctx.fillStyle = '#4B5744';
      ctx.fill();
      ctx.fillStyle = '#8FA66B';
      ctx.fillRect(gx + 6, gy + 6, gw - 12, gh * 0.34);
      ctx.fillStyle = '#33302E';
      ctx.fillRect(gx + 6, gy + gh * 0.62, 8, 2.6);
      ctx.fillRect(gx + 8.7, gy + gh * 0.57, 2.6, 8);
      ctx.fillStyle = '#D93829';
      ctx.beginPath();
      ctx.arc(gx + gw - 11, gy + gh * 0.68, 2.6, 0, Math.PI * 2);
      ctx.arc(gx + gw - 6.5, gy + gh * 0.60, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ── 程序化人物情绪头像徽章（支持 res/art/avatar-*.png 热替换）────────────
  function drawCharacterAvatar(ctx, avatarId, emotion, x, y, size) {
    var ext = tryGetExternalImage('avatar-' + avatarId);
    if (ext && drawImageContain(ctx, ext, x, y, size, size)) return;

    ctx.save();
    var cx = x + size * 0.5;
    var cy = y + size * 0.5;
    var r = size * 0.5;

    var palette = {
      stone: { bg: '#FFE8B8', rim: '#E07A2E', shirt: '#2E7D5B', hair: '#2A1D15', skin: '#FFD9B8' },
      grandpa: { bg: '#E3F0E6', rim: '#1E4D3B', shirt: '#3B5C4E', hair: '#D5D8DC', skin: '#F2C79E' },
      grandma: { bg: '#FCE6E0', rim: '#B84A39', shirt: '#9E3A3A', hair: '#D0D3D4', skin: '#F6CCA8' },
      scammer: { bg: '#EAE2F5', rim: '#6B4E8A', shirt: '#4B3E5E', hair: '#221C29', skin: '#ECC29B' },
      rival: { bg: '#DCEBFF', rim: '#2A5A9E', shirt: '#1E3A63', hair: '#1E1E24', skin: '#F4C9A4' },
      wholesaler: { bg: '#FFF0C9', rim: '#C97B18', shirt: '#8A5230', hair: '#2E1E14', skin: '#F1C194' }
    };
    var p = palette[avatarId] || palette.grandpa;

    // 圆形底托与复古描边
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.rim;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2.8, 0, Math.PI * 2);
    ctx.clip();

    // 肩膀衣领
    ctx.fillStyle = p.shirt;
    ctx.beginPath();
    ctx.arc(cx, y + size * 0.96, size * 0.38, Math.PI, Math.PI * 2);
    ctx.fill();
    // 领口细节
    if (avatarId === 'rival') {
      ctx.fillStyle = '#D93829';
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.72);
      ctx.lineTo(cx - 4, y + size * 0.95);
      ctx.lineTo(cx + 4, y + size * 0.95);
      ctx.closePath();
      ctx.fill();
    } else if (avatarId === 'stone') {
      ctx.fillStyle = '#E03A2B';
      ctx.beginPath();
      ctx.moveTo(cx - 8, y + size * 0.73);
      ctx.lineTo(cx + 8, y + size * 0.73);
      ctx.lineTo(cx, y + size * 0.87);
      ctx.closePath();
      ctx.fill();
    }

    // 脸部
    var faceR = size * 0.25;
    var faceY = cy - size * 0.02;
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(cx, faceY, faceR, 0, Math.PI * 2);
    ctx.fill();

    // 发型/帽子特征
    ctx.fillStyle = p.hair;
    if (avatarId === 'grandpa') {
      // 90年代复古棉帽/解放帽
      ctx.fillStyle = '#2E5947';
      ctx.beginPath();
      ctx.arc(cx, faceY - faceR * 0.28, faceR * 1.05, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - faceR * 1.15, faceY - faceR * 0.36, faceR * 2.3, 4);
      // 慈祥白胡须
      ctx.fillStyle = '#EAEAEA';
      ctx.fillRect(cx - 6, faceY + faceR * 0.34, 12, 3);
    } else if (avatarId === 'grandma') {
      // 银发丸子髻
      ctx.beginPath();
      ctx.arc(cx, faceY - faceR * 0.92, faceR * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, faceY - faceR * 0.18, faceR * 1.02, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();
    } else if (avatarId === 'scammer') {
      // 歪斜流海 + 墨镜
      ctx.beginPath();
      ctx.moveTo(cx - faceR, faceY - faceR * 0.2);
      ctx.lineTo(cx - faceR * 0.3, faceY - faceR * 1.15);
      ctx.lineTo(cx + faceR * 1.1, faceY - faceR * 0.55);
      ctx.lineTo(cx + faceR, faceY - faceR * 0.1);
      ctx.closePath();
      ctx.fill();
    } else if (avatarId === 'rival') {
      // 大背头油发
      ctx.beginPath();
      ctx.arc(cx, faceY - faceR * 0.24, faceR * 1.02, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (avatarId === 'wholesaler') {
      // 草帽/遮阳帽檐
      ctx.fillStyle = '#C99848';
      ctx.beginPath();
      ctx.arc(cx, faceY - faceR * 0.32, faceR * 1.05, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - faceR * 1.25, faceY - faceR * 0.35, faceR * 2.5, 4);
    } else {
      // 小石头西瓜头
      ctx.beginPath();
      ctx.arc(cx, faceY - faceR * 0.2, faceR * 1.04, Math.PI * 1.02, Math.PI * 1.98);
      ctx.fill();
    }

    // 眼睛与情绪表情
    var eyeY = faceY - faceR * 0.05;
    var eyeDx = faceR * 0.38;
    if (avatarId === 'scammer') {
      // 墨镜反光
      ctx.fillStyle = '#1E1A26';
      rrect(ctx, cx - faceR * 0.78, eyeY - 3.5, faceR * 0.68, 7, 2);
      ctx.fill();
      rrect(ctx, cx + faceR * 0.1, eyeY - 3.5, faceR * 0.68, 7, 2);
      ctx.fill();
      ctx.fillRect(cx - faceR * 0.1, eyeY - 1, faceR * 0.2, 2);
    } else if (emotion === 'happy' || emotion === 'warm' || emotion === 'proud') {
      ctx.strokeStyle = '#2D1C12';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx - eyeDx, eyeY + 1, 3, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + eyeDx, eyeY + 1, 3, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2D1C12';
      ctx.beginPath();
      ctx.arc(cx - eyeDx, eyeY, 2.1, 0, Math.PI * 2);
      ctx.arc(cx + eyeDx, eyeY, 2.1, 0, Math.PI * 2);
      ctx.fill();
      if (emotion === 'worried' || emotion === 'urgent') {
        ctx.strokeStyle = '#2D1C12';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - eyeDx - 3, eyeY - 3);
        ctx.lineTo(cx - eyeDx + 3, eyeY - 5);
        ctx.moveTo(cx + eyeDx - 3, eyeY - 5);
        ctx.lineTo(cx + eyeDx + 3, eyeY - 3);
        ctx.stroke();
      }
    }

    // 腮红与嘴巴
    if (emotion === 'happy' || emotion === 'warm' || avatarId === 'stone') {
      ctx.fillStyle = 'rgba(235, 110, 90, 0.35)';
      ctx.beginPath();
      ctx.arc(cx - faceR * 0.56, faceY + faceR * 0.18, 2.8, 0, Math.PI * 2);
      ctx.arc(cx + faceR * 0.56, faceY + faceR * 0.18, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#6E2E1E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (emotion === 'worried' || emotion === 'urgent') {
      ctx.arc(cx, faceY + faceR * 0.56, 4.2, Math.PI * 1.18, Math.PI * 1.82);
    } else if (emotion === 'scheming') {
      ctx.moveTo(cx - 4.5, faceY + faceR * 0.42);
      ctx.lineTo(cx + 5.5, faceY + faceR * 0.34);
    } else {
      ctx.arc(cx, faceY + faceR * 0.28, 4.8, Math.PI * 0.15, Math.PI * 0.85);
    }
    ctx.stroke();

    ctx.restore();

    // 右下角情绪小徽标
    var emoMap = {
      happy: { bg: '#22A861', sym: '☺' },
      warm: { bg: '#E6533C', sym: '♥' },
      proud: { bg: '#E69A15', sym: '★' },
      worried: { bg: '#3B78B8', sym: '…' },
      urgent: { bg: '#D93829', sym: '!' },
      scheming: { bg: '#6E4699', sym: '?' }
    };
    var em = emoMap[emotion] || emoMap.happy;
    var bx = x + size - 8;
    var by = y + size - 8;
    ctx.beginPath();
    ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = em.bg;
    ctx.fill();
    ctx.strokeStyle = '#FFFDF5';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFDF5';
    ctx.font = 'bold 9px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(em.sym, bx, by + 0.5);

    ctx.restore();
  }

  // ── 5 阶店铺肉眼可见跃升舞台绘制（保留 res/art/shop-tier-1..5 热替换槽）──
  function drawShopBackdrop(ctx, w, h, st, stageRect) {
    var cfg = AIGCUtils.Config;
    var dayInfo = cfg.DAYS[Math.max(0, Math.min(cfg.TOTAL_DAYS - 1, st.day - 1))];
    var isSnow = dayInfo.weather === 'snow';
    var isFestive = dayInfo.weather === 'festive' || dayInfo.isFestival;

    // 1. 全屏 90 年代怀旧暖阳渐变底（寒潮日微冷暖撞色，节日更喜庆）
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    if (isSnow) {
      sky.addColorStop(0, '#D8E3EC');
      sky.addColorStop(0.28, '#F4EAD7');
      sky.addColorStop(0.65, '#F5DEC0');
      sky.addColorStop(1, '#E8C59B');
    } else if (isFestive) {
      sky.addColorStop(0, '#F5B971');
      sky.addColorStop(0.24, '#FCE4B2');
      sky.addColorStop(0.62, '#F7D59C');
      sky.addColorStop(1, '#EBB473');
    } else {
      sky.addColorStop(0, '#F2BE72');
      sky.addColorStop(0.22, '#FDEAC1');
      sky.addColorStop(0.55, '#F8DFAF');
      sky.addColorStop(1, '#EFC788');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 暖阳光晕与缓慢飘动云朵
    var sunGrad = ctx.createRadialGradient(w * 0.16, 48, 8, w * 0.16, 48, 130);
    sunGrad.addColorStop(0, 'rgba(255, 249, 219, 0.72)');
    sunGrad.addColorStop(1, 'rgba(255, 249, 219, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, 200);

    var cloudShift = (st.time * 9) % (w + 130);
    ctx.fillStyle = 'rgba(255, 250, 236, 0.45)';
    drawCloud(ctx, cloudShift - 65, 38, 36);
    drawCloud(ctx, ((cloudShift + w * 0.56) % (w + 130)) - 65, 68, 28);

    // 底部温暖村口木台托底
    ctx.fillStyle = '#5A331E';
    ctx.fillRect(0, h - 66, w, 66);
    ctx.fillStyle = '#8A5230';
    ctx.fillRect(0, h - 66, w, 5);

    if (!stageRect) return;

    // 2. 店铺可视舞台框
    ctx.save();
    rrect(ctx, stageRect.x, stageRect.y, stageRect.w, stageRect.h, 13);
    ctx.clip();

    var tierLevel = st.tier ? st.tier.level : 1;
    var ext = tryGetExternalImage('shop-tier-' + tierLevel);
    if (!ext || !drawImageCover(ctx, ext, stageRect.x, stageRect.y, stageRect.w, stageRect.h)) {
      drawProceduralShopStage(ctx, stageRect, tierLevel, st, dayInfo);
    }

    // 3. 排队顾客动态与情绪气泡
    drawStageCustomers(ctx, stageRect, st, tierLevel);

    // 4. 天气/热气粒子（雪花 / 煤炉烟雾 / 喜庆金星）
    drawStageAtmosphere(ctx, stageRect, st, tierLevel, isSnow, isFestive);

    ctx.restore();

    // 舞台外框精描
    rrect(ctx, stageRect.x, stageRect.y, stageRect.w, stageRect.h, 13);
    ctx.strokeStyle = tierLevel >= 5 ? '#E6A817' : (tierLevel >= 3 ? '#1E4D3B' : '#B88952');
    ctx.lineWidth = tierLevel >= 5 ? 2.0 : 1.5;
    ctx.stroke();
  }

  function drawCloud(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.48, cy - 4, r * 0.46, 0, Math.PI * 2);
    ctx.arc(cx - r * 0.45, cy + 2, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawProceduralShopStage(ctx, rect, tier, st, dayInfo) {
    var x = rect.x;
    var y = rect.y;
    var w = rect.w;
    var h = rect.h;
    var groundY = y + h - 18;

    // 舞台天幕渐变
    var bg = ctx.createLinearGradient(x, y, x, y + h);
    if (tier === 5) {
      bg.addColorStop(0, '#6B1F1B');
      bg.addColorStop(0.6, '#A83828');
      bg.addColorStop(1, '#4A1E15');
    } else if (dayInfo && dayInfo.weather === 'snow') {
      bg.addColorStop(0, '#BBD0DF');
      bg.addColorStop(0.65, '#E8DCC6');
      bg.addColorStop(1, '#C5AD8C');
    } else {
      bg.addColorStop(0, '#FCE4AE');
      bg.addColorStop(0.68, '#F1CA8C');
      bg.addColorStop(1, '#C79B63');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    // 远景大槐树剪影（左右两侧，烘托村口氛围）
    var sway = Math.sin(st.time * 1.4) * 2;
    ctx.fillStyle = tier >= 5 ? 'rgba(40, 22, 18, 0.35)' : 'rgba(46, 102, 72, 0.32)';
    ctx.beginPath();
    ctx.arc(x + 26 + sway, y + h * 0.42, 24, 0, Math.PI * 2);
    ctx.arc(x + 44 + sway, y + h * 0.34, 18, 0, Math.PI * 2);
    ctx.arc(x + w - 28 - sway, y + h * 0.45, 22, 0, Math.PI * 2);
    ctx.fill();

    // 村口地面石板路
    ctx.fillStyle = tier >= 4 ? '#8A6B52' : '#9E7852';
    ctx.fillRect(x, groundY, w, h - (groundY - y));
    ctx.fillStyle = 'rgba(255,244,214,0.22)';
    ctx.fillRect(x, groundY, w, 2);

    var shopW = Math.min(w * (0.46 + tier * 0.095), w - 26);
    var shopH = h - 22;
    var sx = x + (w - shopW) * 0.5;
    var sy = groundY - shopH + 5;

    if (tier === 1) {
      // 一阶：村口铁皮小亭（蓝白雨棚 + 铁皮绿墙 + 玻璃糖罐 + 挂灯泡）
      ctx.fillStyle = '#2B624B';
      ctx.fillRect(sx, sy + 13, shopW, shopH - 13);
      ctx.fillStyle = '#1E4A38';
      ctx.fillRect(sx, sy + shopH - 14, shopW, 14);
      // 售货小窗与两只玻璃糖罐
      ctx.fillStyle = '#FFF5DC';
      ctx.fillRect(sx + 10, sy + 18, shopW - 20, shopH - 36);
      ctx.fillStyle = '#8A5230';
      ctx.fillRect(sx + 6, sy + shopH - 20, shopW - 12, 5);
      // 糖罐
      for (var j1 = 0; j1 < 4; j1++) {
        var jx = sx + 18 + j1 * ((shopW - 44) / 3);
        rrect(ctx, jx, sy + 24, 12, 14, 3);
        ctx.fillStyle = ['#E04826', '#FF8C2F', '#2A6BB0', '#D99B16'][j1];
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(jx + 2, sy + 26, 2, 9);
      }
      // 蓝白雨棚
      var st1 = 8;
      var sw1 = (shopW + 14) / st1;
      for (var a1 = 0; a1 < st1; a1++) {
        ctx.fillStyle = a1 % 2 === 0 ? '#3C7BA6' : '#FFF8E7';
        ctx.fillRect(sx - 7 + a1 * sw1, sy + 4, sw1 + 0.6, 11);
      }
    } else if (tier === 2) {
      // 二阶：青砖怀旧小卖部（青砖红瓦 + 冰柜 + 红灯笼）
      ctx.fillStyle = '#9C4637';
      ctx.fillRect(sx, sy + 11, shopW, shopH - 11);
      // 青砖纹理线
      ctx.strokeStyle = 'rgba(255,235,210,0.22)';
      ctx.lineWidth = 1;
      for (var br = 0; br < 4; br++) {
        ctx.beginPath();
        ctx.moveTo(sx, sy + 20 + br * 10);
        ctx.lineTo(sx + shopW, sy + 20 + br * 10);
        ctx.stroke();
      }
      // 木质大玻璃窗与暖黄灯
      ctx.fillStyle = '#1E4D3B';
      ctx.fillRect(sx + 8, sy + 16, shopW - 16, shopH - 22);
      ctx.fillStyle = '#FFEAB5';
      ctx.fillRect(sx + 13, sy + 20, shopW - 52, shopH - 30);
      // 门口老式白色冰柜
      rrect(ctx, sx + shopW - 35, sy + shopH - 26, 26, 22, 3);
      ctx.fillStyle = '#F7F9FA';
      ctx.fill();
      ctx.strokeStyle = '#3C7BA6';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // 红瓦檐
      ctx.fillStyle = '#B83929';
      ctx.fillRect(sx - 6, sy + 4, shopW + 12, 9);
      drawLantern(ctx, sx + 4, sy + 18, st.time);
      drawLantern(ctx, sx + shopW - 4, sy + 18, st.time + 1.2);
    } else if (tier === 3) {
      // 三阶：村口便民副食店（代收包裹棚 + 双排货架 + 热茶煤炉）
      ctx.fillStyle = '#255945';
      ctx.fillRect(sx, sy + 11, shopW, shopH - 11);
      // 左侧快递代收侧棚
      ctx.fillStyle = '#D96B2B';
      ctx.fillRect(sx - 18, sy + 22, 22, 6);
      ctx.fillStyle = '#C9985A';
      ctx.fillRect(sx - 15, sy + shopH - 16, 12, 12);
      ctx.fillRect(sx - 12, sy + shopH - 24, 9, 8);
      // 双排货架大橱窗
      ctx.fillStyle = '#FFF3D4';
      ctx.fillRect(sx + 10, sy + 17, shopW - 20, shopH - 24);
      ctx.fillStyle = '#8A5230';
      ctx.fillRect(sx + 10, sy + 32, shopW - 20, 3);
      for (var c3 = 0; c3 < 6; c3++) {
        ctx.fillStyle = ['#E04826', '#FF7A2F', '#D99B16', '#D93829', '#2A6BB0', '#5C5470'][c3];
        ctx.fillRect(sx + 16 + c3 * ((shopW - 36) / 6), sy + 21, 9, 10);
        ctx.fillRect(sx + 18 + c3 * ((shopW - 36) / 6), sy + 38, 8, 9);
      }
      // 红白条纹大雨棚 + 村口小喇叭
      var st3 = 10;
      var sw3 = (shopW + 12) / st3;
      for (var a3 = 0; a3 < st3; a3++) {
        ctx.fillStyle = a3 % 2 === 0 ? '#D93829' : '#FFF8E7';
        ctx.fillRect(sx - 6 + a3 * sw3, sy + 4, sw3 + 0.6, 9);
      }
      drawLantern(ctx, sx + 8, sy + 17, st.time);
      drawLantern(ctx, sx + shopW - 8, sy + 17, st.time + 1.5);
    } else if (tier === 4) {
      // 四阶：乡镇百货供销社（双开玻璃门 + 红白灯箱 + 三角彩旗）
      ctx.fillStyle = '#194534';
      ctx.fillRect(sx, sy + 10, shopW, shopH - 10);
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(sx + 1, sy + 11, shopW - 2, shopH - 12);
      // 宽敞全景橱窗与双开玻璃门
      ctx.fillStyle = '#FFF6DF';
      ctx.fillRect(sx + 8, sy + 18, shopW - 16, shopH - 22);
      // 玻璃门中缝与反光
      ctx.strokeStyle = '#1E4D3B';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + shopW * 0.34, sy + 20, shopW * 0.32, shopH - 24);
      ctx.beginPath();
      ctx.moveTo(sx + shopW * 0.5, sy + 20);
      ctx.lineTo(sx + shopW * 0.5, sy + shopH - 4);
      ctx.stroke();
      // 红白灯箱檐
      ctx.fillStyle = '#C92F22';
      ctx.fillRect(sx - 6, sy + 2, shopW + 12, 11);
      // 三角彩旗
      var flagColors = ['#FFD447', '#E04826', '#2DB874', '#4AA8FF'];
      for (var f = 0; f < 10; f++) {
        var fx = sx - 4 + f * ((shopW + 8) / 10);
        ctx.fillStyle = flagColors[f % flagColors.length];
        ctx.beginPath();
        ctx.moveTo(fx, sy + 13);
        ctx.lineTo(fx + 9, sy + 13);
        ctx.lineTo(fx + 4.5, sy + 20 + Math.sin(st.time * 4 + f) * 1.2);
        ctx.closePath();
        ctx.fill();
      }
      drawLantern(ctx, sx + 4, sy + 19, st.time);
      drawLantern(ctx, sx + shopW - 4, sy + 19, st.time + 1.1);
    } else {
      // 五阶：县城连锁大超市（鎏金拱门 + 跑马灯泡 + 全景霓虹橱窗）
      var archG = ctx.createLinearGradient(sx, sy, sx, sy + shopH);
      archG.addColorStop(0, '#D93829');
      archG.addColorStop(1, '#8C1D14');
      ctx.fillStyle = archG;
      rrect(ctx, sx - 4, sy + 2, shopW + 8, shopH - 2, 8);
      ctx.fill();
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // 鎏金全景橱窗
      var winG = ctx.createLinearGradient(sx, sy + 18, sx, sy + shopH - 4);
      winG.addColorStop(0, '#FFF8DC');
      winG.addColorStop(1, '#FDE3A0');
      ctx.fillStyle = winG;
      rrect(ctx, sx + 10, sy + 18, shopW - 20, shopH - 22, 5);
      ctx.fill();
      // 玻璃自动门立柱
      ctx.fillStyle = '#FFD447';
      ctx.fillRect(sx + shopW * 0.34, sy + 18, 3, shopH - 22);
      ctx.fillRect(sx + shopW * 0.66, sy + 18, 3, shopH - 22);

      // 闪烁跑马灯泡
      var bulbs = 12;
      for (var b = 0; b < bulbs; b++) {
        var bx = sx + 6 + b * ((shopW - 12) / (bulbs - 1));
        var lit = (Math.floor(st.time * 6) + b) % 2 === 0;
        ctx.fillStyle = lit ? '#FFF5A8' : '#E68A1E';
        ctx.beginPath();
        ctx.arc(bx, sy + 8, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      drawLantern(ctx, sx + 5, sy + 20, st.time);
      drawLantern(ctx, sx + shopW - 5, sy + 20, st.time + 1.4);
    }

    // 店铺正中木质牌匾
    var signText = st.tier ? st.tier.name : '村口铁皮小亭';
    var signW = Math.min(shopW - 12, 134);
    var signX = x + (w - signW) * 0.5;
    var signY = sy + 2;
    rrect(ctx, signX, signY, signW, 17, 5);
    ctx.fillStyle = tier >= 5 ? '#7A1610' : (tier >= 3 ? '#133327' : '#B8291E');
    ctx.fill();
    ctx.strokeStyle = '#FFD447';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#FFE88A';
    ctx.font = 'bold 10.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(signText, signX + signW * 0.5, signY + 9, signW - 10);

    // 底部清晰升阶进度条（彻底修复文字重叠，留足右侧间距）
    var nextTier = AIGCUtils.Config.getNextTier(tier);
    var barH = 12;
    var barY = y + h - barH - 3;
    var barX = x + 8;
    var barW = Math.min(w - 16, 210);
    rrect(ctx, barX, barY, barW, barH, 6);
    ctx.fillStyle = 'rgba(28, 18, 12, 0.72)';
    ctx.fill();

    if (nextTier) {
      var prevMin = st.tier ? st.tier.minRevenue : 0;
      var ratio = Math.max(0, Math.min(1, (st.totalRevenue - prevMin) / Math.max(1, nextTier.minRevenue - prevMin)));
      if (ratio > 0.02) {
        rrect(ctx, barX + 1, barY + 1, Math.max(8, (barW - 2) * ratio), barH - 2, 5);
        ctx.fillStyle = '#C96814';
        ctx.fill();
      }
      var remain = Math.max(0, nextTier.minRevenue - st.totalRevenue);
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 8.5px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('距「' + nextTier.badge + '」差 ¥' + remain, barX + 7, barY + barH * 0.5 + 0.5, barW - 14);
    } else {
      rrect(ctx, barX + 1, barY + 1, barW - 2, barH - 2, 5);
      ctx.fillStyle = '#D48806';
      ctx.fill();
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 8.5px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ 已封顶五阶 · 县城连锁大超市', barX + 7, barY + barH * 0.5 + 0.5, barW - 14);
    }
  }

  function drawLantern(ctx, cx, cy, t) {
    var swing = Math.sin(t * 2.6) * 2.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(swing * 0.04);
    ctx.strokeStyle = '#FFD447';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.fillStyle = '#E02E20';
    ctx.beginPath();
    ctx.ellipse(0, 6, 5.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFD447';
    ctx.fillRect(-3.5, 0, 7, 2);
    ctx.fillRect(-3.5, 11, 7, 2);
    ctx.restore();
  }

  function drawStageCustomers(ctx, rect, st, tier) {
    var count = st.rushBuffActive ? 8 : (2 + tier);
    var baseY = rect.y + rect.h - 21;
    var shirtPalette = ['#E04826', '#2A6BB0', '#2E8B57', '#D99B16', '#9B4D96', '#D9534F'];
    for (var i = 0; i < count; i++) {
      var speed = (st.rushBuffActive ? 42 : 20) + (i % 3) * 7;
      var dir = i % 2 === 0 ? 1 : -1;
      var span = rect.w + 30;
      var raw = ((st.time * speed + i * 53) % span);
      var px = dir > 0 ? (rect.x - 15 + raw) : (rect.x + rect.w + 15 - raw);
      var bob = Math.abs(Math.sin(st.time * 7 + i * 2.1)) * 2.2;
      var py = baseY - bob;

      // 小人身体
      ctx.fillStyle = shirtPalette[i % shirtPalette.length];
      rrect(ctx, px - 4, py - 8, 8, 9, 3);
      ctx.fill();
      // 小人头部
      ctx.fillStyle = '#FFD9B8';
      ctx.beginPath();
      ctx.arc(px, py - 11.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2D1C12';
      ctx.beginPath();
      ctx.arc(px, py - 12.6, 3.5, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStageAtmosphere(ctx, rect, st, tier, isSnow, isFestive) {
    // 煤炉热气/温暖水汽（3阶及以上常驻）
    if (tier >= 3) {
      ctx.fillStyle = 'rgba(255, 252, 240, 0.42)';
      for (var s = 0; s < 3; s++) {
        var ph = (st.time * 0.7 + s * 0.33) % 1;
        var sx = rect.x + rect.w * 0.22 + Math.sin(ph * 5 + s) * 4;
        var sy = rect.y + rect.h - 28 - ph * 26;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5 + ph * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // 寒潮飘雪粒子
    if (isSnow) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      for (var k = 0; k < 14; k++) {
        var fx = rect.x + ((k * 37 + st.time * 18) % rect.w);
        var fy = rect.y + ((k * 19 + st.time * 24) % rect.h);
        ctx.beginPath();
        ctx.arc(fx, fy, 1.5 + (k % 2) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // 节日金星闪光
    if (isFestive) {
      ctx.fillStyle = 'rgba(255, 226, 110, 0.75)';
      for (var f = 0; f < 6; f++) {
        var sp = (st.time * 1.8 + f * 1.1) % 3;
        if (sp < 1.2) {
          var gx = rect.x + 22 + ((f * 61) % Math.max(40, rect.w - 44));
          var gy = rect.y + 12 + ((f * 23) % Math.max(20, rect.h - 32));
          ctx.beginPath();
          ctx.arc(gx, gy, 1.8 + Math.sin(sp * 2.5) * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  AIGCUtils.Art = {
    rrect: rrect,
    drawItemIcon: drawItemIcon,
    drawCharacterAvatar: drawCharacterAvatar,
    drawShopBackdrop: drawShopBackdrop
  };
})();
