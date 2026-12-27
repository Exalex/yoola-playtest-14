(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _bound = false;
  var _lastTouchTs = 0;

  function toLogicalPos(clientX, clientY) {
    var canvas = window.canvas;
    if (!canvas) return { x: clientX, y: clientY };
    var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: AIGCUtils.Layout.w || 414, height: AIGCUtils.Layout.h || 896 };
    var lw = AIGCUtils.Layout.w || rect.width || 414;
    var lh = AIGCUtils.Layout.h || rect.height || 896;
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * lw,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * lh
    };
  }

  function handlePress(x, y) {
    if (AIGCUtils.Audio) AIGCUtils.Audio.unlock();
    if (!AIGCUtils.Render || !AIGCUtils.Render.getButtons) return;
    var btns = AIGCUtils.Render.getButtons();
    for (var i = btns.length - 1; i >= 0; i -= 1) {
      var b = btns[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (typeof b.onClick === 'function') b.onClick();
        return;
      }
    }
  }

  function onTouchStart(e) {
    if (e && e.preventDefault) e.preventDefault();
    _lastTouchTs = AIGCUtils._now();
    var touch = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
    if (!touch) return;
    var pos = toLogicalPos(touch.clientX, touch.clientY);
    handlePress(pos.x, pos.y);
  }

  function onTouchMove(e) {
    if (e && e.preventDefault) e.preventDefault();
  }

  function onTouchEnd(e) {
    if (e && e.preventDefault) e.preventDefault();
  }

  function onMouseDown(e) {
    // 防止触摸设备重复触发 mouse 合成事件
    if (AIGCUtils._now() - _lastTouchTs < 450) return;
    var pos = toLogicalPos(e.clientX, e.clientY);
    handlePress(pos.x, pos.y);
  }

  function bindInput() {
    if (_bound || !window.canvas) return;
    var canvas = window.canvas;
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    canvas.addEventListener('mousedown', onMouseDown);
    _bound = true;
  }

  bindInput();

  // 只读调试桥（便于自动化真玩验证按钮热区与状态，不修改正式玩法逻辑）
  window.__WEDDING_INSPECT__ = {
    getState: function () {
      return AIGCUtils.Game ? AIGCUtils.Game.getState() : null;
    },
    getMeta: function () {
      return AIGCUtils.Game ? AIGCUtils.Game.getMeta() : null;
    },
    getLayout: function () {
      return AIGCUtils.Layout;
    },
    getButtons: function () {
      var btns = AIGCUtils.Render ? AIGCUtils.Render.getButtons() : [];
      var out = [];
      for (var i = 0; i < btns.length; i += 1) {
        out.push({ id: btns[i].id, x: btns[i].x, y: btns[i].y, w: btns[i].w, h: btns[i].h });
      }
      return out;
    }
  };

  AIGCUtils.Input = {
    bindInput: bindInput
  };
})();
