(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 外部素材一键无痛替换插槽管理：
  // 当外部 PNG/WebP 放入 res/art/<key>.png|.webp 并在 window.BRAISED_ART_FILES 声明时，
  // 通过 KwaiRender.loadImage 加载；未配置时零 404 自动回退精绘 Canvas 2D 渲染。
  var _cache = {};
  var _failed = {};
  var _basePath = 'res/art/';

  function init() {
    var manifest = window.BRAISED_ART_FILES || {};
    var keys = Object.keys(manifest);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var fileName = manifest[key];
      if (typeof fileName === 'string' && fileName) {
        loadSlot(key, fileName);
      }
    }
  }

  function loadSlot(key, fileName) {
    if (_cache[key] || _failed[key]) return;
    if (typeof KwaiRender === 'undefined' || !KwaiRender.loadImage) return;
    var src = fileName.indexOf('/') >= 0 ? fileName : (_basePath + fileName);
    KwaiRender.loadImage({
      src: src,
      onSuccess: function (img) {
        _cache[key] = img;
      },
      onFail: function () {
        _failed[key] = true;
      }
    });
  }

  function get(key) {
    return _cache[key] || null;
  }

  function has(key) {
    var img = _cache[key];
    return !!(img && img.width > 0 && img.height > 0);
  }

  AIGCUtils.ArtSlots = {
    init: init,
    loadSlot: loadSlot,
    get: get,
    has: has
  };
})();
