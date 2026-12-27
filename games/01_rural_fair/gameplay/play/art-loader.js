(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 外部精绘素材可替换清单：
  // 默认留空走高审美本地程序化 Canvas2D 精绘（0 404 报错）；
  // 后续生成 PNG/WEBP 放入 res/art/<key>.png 后，只需在 INSTALLED_ART 中登记文件名即可自动优先加载。
  var INSTALLED_ART = {};

  var _images = {};
  var _attempted = {};

  function get(key) {
    return _images[key] || null;
  }

  function loadSlot(key, fileName) {
    if (!key || !fileName || _attempted[key]) return;
    _attempted[key] = true;
    if (typeof KwaiRender === 'undefined' || !KwaiRender || !KwaiRender.loadImage) return;

    var basePath = 'res/art/' + fileName;
    KwaiRender.loadImage({
      src: basePath,
      onSuccess: function (img) {
        if (img && img.width > 0) {
          _images[key] = img;
        }
      },
      onFail: function () {
        if (fileName.slice(-4) === '.png') {
          var webpPath = 'res/art/' + fileName.slice(0, -4) + '.webp';
          KwaiRender.loadImage({
            src: webpPath,
            onSuccess: function (img2) {
              if (img2 && img2.width > 0) {
                _images[key] = img2;
              }
            },
            onFail: function () {}
          });
        }
      }
    });
  }

  function init() {
    var keys = Object.keys(INSTALLED_ART);
    for (var i = 0; i < keys.length; i += 1) {
      var k = keys[i];
      if (INSTALLED_ART[k]) {
        loadSlot(k, INSTALLED_ART[k]);
      }
    }
  }

  function registerExternalArt(map) {
    if (!map) return;
    var keys = Object.keys(map);
    for (var i = 0; i < keys.length; i += 1) {
      var k = keys[i];
      INSTALLED_ART[k] = map[k];
      _attempted[k] = false;
      loadSlot(k, map[k]);
    }
  }

  AIGCUtils.ArtLoader = {
    INSTALLED_ART: INSTALLED_ART,
    init: init,
    get: get,
    loadSlot: loadSlot,
    registerExternalArt: registerExternalArt
  };
})();
