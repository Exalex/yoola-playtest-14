(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var THEME = {
    id: 'breakfast-shop-07',
    title: '烟火早餐铺：五点当老板',
    palette: {
      dawnSkyTop: '#1E2749',
      dawnSkyMid: '#5B3F6B',
      sunriseGlow: '#E58342',
      morningGold: '#F6C265',
      stallVermilion: '#C83E2B',
      crispyGold: '#E89B2D',
      soymilkCream: '#FFF5E1',
      espressoWood: '#3B2314',
      castIronDark: '#24160E',
      scallionGreen: '#2ECC71',
      coinHighlight: '#FFD95A',
      dangerRed: '#E74C3C',
      jadeTeal: '#2B9E8F',
      warmCream: '#FFF8EB',
      cardBg: '#2F1B10',
      cardBorder: '#D88D34'
    },
    artSlots: {
      basePath: 'res/art/',
      active: {}
    }
  };

  var _loadedImages = {};

  function loadArtSlot(key, filename) {
    if (!key || !filename) return;
    if (typeof KwaiRender === 'undefined' || !KwaiRender || !KwaiRender.loadImage) return;
    var fullSrc = filename.indexOf('/') >= 0 ? filename : (THEME.artSlots.basePath + filename);
    KwaiRender.loadImage({
      src: fullSrc,
      onSuccess: function (img) {
        _loadedImages[key] = img;
      },
      onFail: function () {
        _loadedImages[key] = null;
      }
    });
  }

  function initArtSlots() {
    var active = THEME.artSlots.active || {};
    var keys = Object.keys(active);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (active[k]) loadArtSlot(k, active[k]);
    }
  }

  function getArtImage(key) {
    var img = _loadedImages[key];
    if (img && img.width > 0 && img.height > 0) return img;
    return null;
  }

  AIGCUtils.Theme = THEME;
  AIGCUtils.ArtSlots = {
    init: initArtSlots,
    load: loadArtSlot,
    get: getArtImage,
    enableSlot: function (key, filename) {
      THEME.artSlots.active[key] = filename;
      loadArtSlot(key, filename);
    }
  };
})();
