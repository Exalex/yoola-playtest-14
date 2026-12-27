/**
 * art-loader.js — 《菜场猪肉档：一刀准传奇》外部精绘素材热替换插槽加载器
 * 严格使用 KwaiRender.loadImage（严禁 new Image），缺图时无缝回退至高精程序化 Canvas 绘制。
 */
(function () {
  var PB = window.PorkButcher = window.PorkButcher || {};

  // 后续精绘素材放入 package/res/art/ 后，在此登记 assetKey -> 相对路径即可热替换
  // 可用键：tier-1-corner-stall ~ tier-5-flagship-hall、prop-cleaver、prop-pork-slab、
  // prop-sausage-rack、prop-scale、prop-giftbox、avatar-canteen_wang 等
  var INSTALLED_ART = {};

  var cache = {};
  var failed = {};

  function preloadAll() {
    var keys = Object.keys(INSTALLED_ART);
    if (!keys.length || typeof KwaiRender === 'undefined' || !KwaiRender.loadImage) return;
    for (var i = 0; i < keys.length; i++) {
      (function (k) {
        var src = INSTALLED_ART[k];
        if (!src || cache[k] || failed[k]) return;
        KwaiRender.loadImage({
          src: src,
          onSuccess: function (img) {
            cache[k] = img;
          },
          onFail: function () {
            failed[k] = true;
          }
        });
      })(keys[i]);
    }
  }

  function getImage(key) {
    return cache[key] || null;
  }

  PB.Art = {
    INSTALLED_ART: INSTALLED_ART,
    preloadAll: preloadAll,
    get: getImage
  };
})();
