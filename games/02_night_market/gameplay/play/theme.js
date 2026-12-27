/* Night Market Theme & Replaceable Art Slot Loader (5 Tiers + 8 Goods + 7 Portraits) */
(function () {
  var NM = window.NM = window.NM || {};

  NM.THEME = {
    title: '夜市摆摊风云：盘下步行街',
    shortTitle: '夜市摆摊风云',
    subtitle: '25夜风口博弈 · 盘下整条黄金步行街',
    palette: {
      skyTop: '#0B1026',
      skyMid: '#17193B',
      skyBottom: '#26183D',
      streetBase: '#14132B',
      accentOrange: '#FF6B2C',
      accentGold: '#FFD166',
      accentPink: '#FF3D8B',
      accentCyan: '#2CE8F5',
      accentMint: '#2EE59D',
      dangerCoral: '#FF5C72',
      panelBg: 'rgba(18, 22, 48, 0.93)',
      panelDark: 'rgba(11, 15, 36, 0.96)',
      panelBorder: '#4E5FA8',
      textPrimary: '#FFF8EB',
      textSecondary: '#B8C2E6',
      textMuted: '#8894BE',
      goldStroke: '#5C2200'
    },
    /* 外部素材一键替换插槽：将图放入 res/art/ 并在 enabledKeys 登记 key 即可无缝接管渲染 */
    artSlots: {
      baseDir: 'res/art/',
      enabledKeys: [],
      files: {
        stall_tier_1: 'res/art/stall-tier-1.png',
        stall_tier_2: 'res/art/stall-tier-2.png',
        stall_tier_3: 'res/art/stall-tier-3.png',
        stall_tier_4: 'res/art/stall-tier-4.png',
        stall_tier_5: 'res/art/stall-tier-5.png',
        item_sausage: 'res/art/item-sausage.png',
        item_warmer: 'res/art/item-warmer.png',
        item_raincoat: 'res/art/item-raincoat.png',
        item_bobo: 'res/art/item-bobo.png',
        item_lemon: 'res/art/item-lemon.png',
        item_case: 'res/art/item-case.png',
        item_blindbox: 'res/art/item-blindbox.png',
        item_cane: 'res/art/item-cane.png',
        avatar_xuemei: 'res/art/avatar-xuemei.png',
        avatar_landlord: 'res/art/avatar-landlord.png',
        avatar_mom: 'res/art/avatar-mom.png',
        avatar_inspector: 'res/art/avatar-inspector.png',
        avatar_foodie: 'res/art/avatar-foodie.png',
        avatar_vendor: 'res/art/avatar-vendor.png',
        avatar_boss: 'res/art/avatar-boss.png'
      }
    }
  };

  var _loadedImages = {};
  var _pendingKeys = {};

  function tryLoadExternal(key, customSrc) {
    if (!key || _loadedImages[key] || _pendingKeys[key]) return;
    var src = customSrc || NM.THEME.artSlots.files[key];
    if (!src) return;
    if (typeof KwaiRender === 'undefined' || !KwaiRender.loadImage) return;
    _pendingKeys[key] = true;
    KwaiRender.loadImage({
      src: src,
      onSuccess: function (img) {
        _loadedImages[key] = img;
        _pendingKeys[key] = false;
      },
      onFail: function () {
        _pendingKeys[key] = false;
      }
    });
  }

  function initArtSlots() {
    var keys = NM.THEME.artSlots.enabledKeys || [];
    for (var i = 0; i < keys.length; i++) {
      tryLoadExternal(keys[i]);
    }
  }

  function getExternal(key) {
    return _loadedImages[key] || null;
  }

  NM.ArtSlots = {
    init: initArtSlots,
    register: tryLoadExternal,
    get: getExternal
  };
})();
