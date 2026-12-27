(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  var _bound = false;

  function toLogicalCoords(clientX, clientY) {
    var canvas = window.canvas;
    var L = AIGCUtils.Layout;
    var w = L.w || 390;
    var h = L.h || 844;
    if (canvas && canvas.getBoundingClientRect) {
      var rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: (clientX - rect.left) * (w / rect.width),
          y: (clientY - rect.top) * (h / rect.height)
        };
      }
    }
    return { x: clientX, y: clientY };
  }

  function dispatchTap(x, y) {
    var state = AIGCUtils.Game && AIGCUtils.Game.getState();
    var hasModal = !!(state && state.modal);
    var zones = AIGCUtils.HitZones ? AIGCUtils.HitZones.list() : [];

    // 逆序命中顶层热区；弹窗存在时仅响应 modal 热区
    for (var i = zones.length - 1; i >= 0; i--) {
      var z = zones[i];
      if (hasModal && !z.modal) continue;
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
        if (z.onTap) z.onTap();
        return true;
      }
    }
    return false;
  }

  function init() {
    if (_bound) return;
    _bound = true;
    var target = window.canvas || window;
    var handledTouch = false;

    if (typeof target.addEventListener === 'function') {
      target.addEventListener('touchstart', function (e) {
        if (!e || !e.changedTouches || !e.changedTouches.length) return;
        handledTouch = true;
        var t = e.changedTouches[0];
        var pt = toLogicalCoords(t.clientX, t.clientY);
        dispatchTap(pt.x, pt.y);
      }, { passive: true });

      target.addEventListener('mousedown', function (e) {
        if (handledTouch) {
          handledTouch = false;
          return;
        }
        var pt = toLogicalCoords(e.clientX, e.clientY);
        dispatchTap(pt.x, pt.y);
      });
    }
  }

  AIGCUtils.Input = {
    init: init,
    dispatchTap: dispatchTap
  };
})();
