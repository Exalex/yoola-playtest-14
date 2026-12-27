(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _loaded = {};
  var _failed = {};

  function preloadFromRegistry() {
    var reg = window.CORNER_ART_REGISTRY;
    if (!reg || typeof reg !== 'object') return;
    if (typeof KwaiRender === 'undefined' || !KwaiRender || !KwaiRender.loadImage) return;

    var keys = Object.keys(reg);
    for (var i = 0; i < keys.length; i += 1) {
      (function (key) {
        var file = reg[key];
        if (!file || typeof file !== 'string') return;
        var src = file.indexOf('res/') === 0 ? file : ('res/art/' + file);
        KwaiRender.loadImage({
          src: src,
          onSuccess: function (img) {
            _loaded[key] = img;
          },
          onFail: function () {
            _failed[key] = true;
          }
        });
      })(keys[i]);
    }
  }

  function getImage(key) {
    var img = _loaded[key];
    if (!img || _failed[key]) return null;
    if (img.width && img.height) return img;
    return null;
  }

  AIGCUtils.ArtSlots = {
    preload: preloadFromRegistry,
    getImage: getImage
  };
})();
