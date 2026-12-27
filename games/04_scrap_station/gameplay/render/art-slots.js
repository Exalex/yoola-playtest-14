(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var _cache = {};

  function getRegistry() {
    var cfg = AIGCUtils.ScrapConfig;
    var base = (cfg && cfg.ART_SLOTS) ? cfg.ART_SLOTS : {};
    var ext = window.SCRAP_ART_OVERRIDE || {};
    var merged = {};
    var k;
    for (k in base) {
      if (Object.prototype.hasOwnProperty.call(base, k) && base[k]) {
        merged[k] = base[k];
      }
    }
    for (k in ext) {
      if (Object.prototype.hasOwnProperty.call(ext, k) && ext[k]) {
        merged[k] = ext[k];
      }
    }
    return merged;
  }

  var ArtSlots = {
    preloadRegistered: function () {
      if (typeof KwaiRender === 'undefined' || !KwaiRender.loadImage) return;
      var reg = getRegistry();
      var keys = Object.keys(reg);
      for (var i = 0; i < keys.length; i++) {
        (function (key, src) {
          if (!src || _cache[key]) return;
          _cache[key] = { ready: false, failed: false, img: null };
          KwaiRender.loadImage({
            src: src,
            onSuccess: function (img) {
              _cache[key].ready = true;
              _cache[key].img = img;
            },
            onFail: function () {
              _cache[key].failed = true;
            }
          });
        })(keys[i], reg[keys[i]]);
      }
    },

    getImage: function (key) {
      var item = _cache[key];
      if (item && item.ready && item.img && item.img.width > 0 && item.img.height > 0) {
        return item.img;
      }
      return null;
    },

    // 按原始宽高比绘制已加载的外部素材（contain 或 cover），返回是否已绘制
    drawSlot: function (ctx, key, x, y, w, h, mode) {
      var img = this.getImage(key);
      if (!img) return false;
      var iw = img.width;
      var ih = img.height;
      var scale = mode === 'cover'
        ? Math.max(w / iw, h / ih)
        : Math.min(w / iw, h / ih);
      var dw = iw * scale;
      var dh = ih * scale;
      var dx = x + (w - dw) * 0.5;
      var dy = y + (h - dh) * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
      return true;
    }
  };

  AIGCUtils.ScrapArtSlots = ArtSlots;
})();
