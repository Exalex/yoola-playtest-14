/* Night Market Unified Touch & Mouse Input Handler */
(function () {
  var NM = window.NM = window.NM || {};

  var _downBtn = null;
  var _downPos = { x: 0, y: 0 };

  function toLogicalPos(clientX, clientY) {
    var canvas = window.canvas;
    if (!canvas) return { x: clientX, y: clientY };
    var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: canvas.width, height: canvas.height };
    var L = (window.AIGCUtils && window.AIGCUtils.Layout) || { w: rect.width || 390, h: rect.height || 844 };
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * L.w,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * L.h
    };
  }

  function extractClientXY(e) {
    if (e.changedTouches && e.changedTouches.length > 0) {
      return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    }
    if (e.touches && e.touches.length > 0) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    return { x: e.clientX || 0, y: e.clientY || 0 };
  }

  function onStart(e) {
    if (e && e.preventDefault) e.preventDefault();
    var raw = extractClientXY(e);
    var pos = toLogicalPos(raw.x, raw.y);
    _downPos = pos;
    var hit = NM.Layout && NM.Layout.hitTest(pos.x, pos.y);
    _downBtn = (hit && !hit.disabled) ? hit : null;
    var st = NM.Game && NM.Game.getState();
    if (st) st.pressedBtnId = _downBtn ? _downBtn.id : null;
  }

  function onMove(e) {
    if (e && e.preventDefault) e.preventDefault();
  }

  function onEnd(e) {
    if (e && e.preventDefault) e.preventDefault();
    var raw = extractClientXY(e);
    var pos = toLogicalPos(raw.x, raw.y);
    var st = NM.Game && NM.Game.getState();
    if (st) st.pressedBtnId = null;

    var hit = NM.Layout && NM.Layout.hitTest(pos.x, pos.y);
    if (hit && !hit.disabled && _downBtn && hit.id === _downBtn.id) {
      NM.Game.handleAction(hit.action, hit.payload, pos.x, pos.y);
    }
    _downBtn = null;
  }

  function bindInput() {
    var canvas = window.canvas;
    if (!canvas || canvas.__nmInputBound) return false;
    canvas.addEventListener('touchstart', onStart, { passive: false });
    canvas.addEventListener('touchmove', onMove, { passive: false });
    canvas.addEventListener('touchend', onEnd, { passive: false });
    canvas.addEventListener('mousedown', onStart);
    canvas.addEventListener('mouseup', onEnd);
    canvas.__nmInputBound = true;
    return true;
  }

  if (!bindInput()) {
    var retry = function () {
      if (!bindInput()) requestAnimationFrame(retry);
    };
    requestAnimationFrame(retry);
  }
})();
