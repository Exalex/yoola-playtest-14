(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 外部美术热替换插槽登记表：
  // 后续生成素材放入 package/res/art/<file> 后，在此登记 key -> 相对路径即可无缝切换，无需改渲染逻辑。
  var INSTALLED_ART = {};
  var _cache = {};
  var _pending = {};

  function get(artKey) {
    if (!artKey || !INSTALLED_ART[artKey]) return null;
    if (_cache[artKey]) return _cache[artKey];
    if (!_pending[artKey] && typeof KwaiRender !== 'undefined' && KwaiRender.loadImage) {
      _pending[artKey] = true;
      KwaiRender.loadImage({
        src: INSTALLED_ART[artKey],
        onSuccess: function (img) {
          _cache[artKey] = img;
          _pending[artKey] = false;
        },
        onFail: function () {
          _pending[artKey] = false;
        }
      });
    }
    return null;
  }

  function preloadAll() {
    var keys = Object.keys(INSTALLED_ART);
    for (var i = 0; i < keys.length; i++) {
      get(keys[i]);
    }
  }

  AIGCUtils.ArtLoader = {
    INSTALLED_ART: INSTALLED_ART,
    get: get,
    preloadAll: preloadAll
  };
})();
