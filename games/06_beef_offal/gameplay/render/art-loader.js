(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 外置美术无缝替换模块：
  // 若 res/art/<key>.png 或 .webp 已由外部产线放入并在 Config.ART_SLOTS.enabledKeys 中启用，
  // 通过 KwaiRender.loadImage 加载缓存供 render.js 优先绘制；未启用时自动回退精绘 Canvas，避免任何 404 报错。
  var _cache = {};
  var _started = false;

  function init() {
    if (_started) return;
    _started = true;
    var cfg = AIGCUtils.Config && AIGCUtils.Config.ART_SLOTS;
    if (!cfg || !cfg.enabledKeys || !cfg.enabledKeys.length) return;
    var base = cfg.basePath || 'res/art/';
    for (var i = 0; i < cfg.enabledKeys.length; i++) {
      loadSlot(cfg.enabledKeys[i], base);
    }
  }

  function loadSlot(key, base) {
    if (!key || _cache[key]) return;
    if (typeof KwaiRender === 'undefined' || !KwaiRender || !KwaiRender.loadImage) return;
    var pngSrc = base + key + '.png';
    var webpSrc = base + key + '.webp';
    KwaiRender.loadImage({
      src: pngSrc,
      onSuccess: function (img) {
        _cache[key] = img;
      },
      onFail: function () {
        KwaiRender.loadImage({
          src: webpSrc,
          onSuccess: function (img2) {
            _cache[key] = img2;
          },
          onFail: function () {}
        });
      }
    });
  }

  function getImage(key) {
    return _cache[key] || null;
  }

  function drawOrFallback(ctx, key, x, y, w, h, fallbackFn) {
    var img = _cache[key];
    if (img && img.width > 0 && img.height > 0) {
      var scale = Math.min(w / img.width, h / img.height);
      var dw = img.width * scale;
      var dh = img.height * scale;
      var dx = x + (w - dw) * 0.5;
      var dy = y + (h - dh) * 0.5;
      ctx.drawImage(img, dx, dy, dw, dh);
      return true;
    }
    if (fallbackFn) fallbackFn(ctx, x, y, w, h);
    return false;
  }

  AIGCUtils.ArtLoader = {
    init: init,
    getImage: getImage,
    drawOrFallback: drawOrFallback
  };
})();
