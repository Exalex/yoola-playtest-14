(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _images = {};
  var _pending = {};
  var _initialized = false;

  function loadSlot(key, relPath) {
    if (!key || !relPath || _images[key] || _pending[key]) return;
    _pending[key] = true;
    try {
      if (typeof KwaiRender !== 'undefined' && KwaiRender && KwaiRender.loadImage) {
        KwaiRender.loadImage({
          src: relPath,
          onSuccess: function (img) {
            _pending[key] = false;
            if (img && img.width > 0 && img.height > 0) {
              _images[key] = img;
            }
          },
          onFail: function () {
            _pending[key] = false;
          }
        });
      } else {
        _pending[key] = false;
      }
    } catch (e) {
      _pending[key] = false;
    }
  }

  function init() {
    if (_initialized) return;
    _initialized = true;
    var cfg = AIGCUtils.ThemeData && AIGCUtils.ThemeData.ART_SLOTS;
    if (!cfg || !cfg.enabledKeys || !cfg.enabledKeys.length) return;
    var base = cfg.baseDir || 'res/art/';
    var ext = cfg.ext || '.png';
    for (var i = 0; i < cfg.enabledKeys.length; i++) {
      var k = cfg.enabledKeys[i];
      loadSlot(k, base + k + ext);
    }
  }

  function registerExternal(key, relPath) {
    loadSlot(key, relPath);
  }

  function get(key) {
    return _images[key] || null;
  }

  function drawOrFallback(ctx, key, x, y, w, h, fallbackFn) {
    var img = _images[key];
    if (img && img.width > 0 && img.height > 0) {
      try {
        ctx.drawImage(img, x, y, w, h);
        return true;
      } catch (e) {}
    }
    if (typeof fallbackFn === 'function') {
      fallbackFn();
    }
    return false;
  }

  AIGCUtils.ArtLoader = {
    init: init,
    registerExternal: registerExternal,
    get: get,
    drawOrFallback: drawOrFallback
  };
})();
