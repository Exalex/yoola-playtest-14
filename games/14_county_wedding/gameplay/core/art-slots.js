(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 热替换美术资源插槽表：
  // 默认 enabled=false，启用精致程序化 Canvas 场景、建筑与头像，零 404 报错；
  // 后续生成外部高清图后放入 res/art/ 对应路径并将对应条目 enabled 设为 true，即可热替换渲染。
  var SLOT_DEFS = {
    // 5 阶店铺建筑主图槽位
    'tier-1-stall': { path: 'res/art/tier-1-stall.png', enabled: false },
    'tier-2-shop': { path: 'res/art/tier-2-shop.png', enabled: false },
    'tier-3-pavilion': { path: 'res/art/tier-3-pavilion.png', enabled: false },
    'tier-4-hall': { path: 'res/art/tier-4-hall.png', enabled: false },
    'tier-5-palace': { path: 'res/art/tier-5-palace.png', enabled: false },
    // 核心氛围背景与物件槽位
    'bg-county-street': { path: 'res/art/bg-county-street.png', enabled: false },
    'prop-wedding-car': { path: 'res/art/prop-wedding-car.png', enabled: false },
    'prop-eight-bowls': { path: 'res/art/prop-eight-bowls.png', enabled: false },
    'prop-suona-band': { path: 'res/art/prop-suona-band.png', enabled: false },
    'prop-double-xi-arch': { path: 'res/art/prop-double-xi-arch.png', enabled: false },
    'prop-bridal-sedan': { path: 'res/art/prop-bridal-sedan.png', enabled: false },
    // 人物情绪头像槽位
    'avatar-boss-self': { path: 'res/art/avatar-boss-self.png', enabled: false },
    'avatar-bride-xiaoman': { path: 'res/art/avatar-bride-xiaoman.png', enabled: false },
    'avatar-groom-dachuan': { path: 'res/art/avatar-groom-dachuan.png', enabled: false },
    'avatar-boss-wang': { path: 'res/art/avatar-boss-wang.png', enabled: false },
    'avatar-mc-ma': { path: 'res/art/avatar-mc-ma.png', enabled: false },
    'avatar-chef-zhao': { path: 'res/art/avatar-chef-zhao.png', enabled: false },
    'avatar-suona-sun': { path: 'res/art/avatar-suona-sun.png', enabled: false },
    'avatar-uncle-zhou': { path: 'res/art/avatar-uncle-zhou.png', enabled: false },
    'avatar-aunt-li': { path: 'res/art/avatar-aunt-li.png', enabled: false },
    'avatar-matchmaker-gui': { path: 'res/art/avatar-matchmaker-gui.png', enabled: false },
    'avatar-landlord-gu': { path: 'res/art/avatar-landlord-gu.png', enabled: false }
  };

  var _images = {};
  var _pending = {};

  function preloadEnabled() {
    if (typeof KwaiRender === 'undefined' || !KwaiRender.loadImage) return;
    var keys = Object.keys(SLOT_DEFS);
    for (var i = 0; i < keys.length; i += 1) {
      var key = keys[i];
      var def = SLOT_DEFS[key];
      if (!def || !def.enabled || _images[key] || _pending[key]) continue;
      _pending[key] = true;
      (function (slotKey, slotPath) {
        KwaiRender.loadImage({
          src: slotPath,
          onSuccess: function (img) {
            _images[slotKey] = img;
            _pending[slotKey] = false;
          },
          onFail: function () {
            _pending[slotKey] = false;
          }
        });
      })(key, def.path);
    }
  }

  function getImage(slotKey) {
    return _images[slotKey] || null;
  }

  function listSlots() {
    return Object.keys(SLOT_DEFS);
  }

  AIGCUtils.ArtSlots = {
    SLOT_DEFS: SLOT_DEFS,
    preloadEnabled: preloadEnabled,
    getImage: getImage,
    listSlots: listSlots
  };
})();
