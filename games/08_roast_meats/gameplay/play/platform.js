(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _initialized = false;
  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _fromShortcut = false;
  var _lastVibrateMs = 0;
  var _recording = false;
  var _lastVideoId = '';

  function init() {
    if (_initialized) return;
    _initialized = true;

    try {
      if (typeof KwaiRender !== 'undefined' && KwaiRender && KwaiRender.setPreferredFramesPerSecond) {
        KwaiRender.setPreferredFramesPerSecond(60);
      }
    } catch (e) {}

    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.registerSystemShare) {
        KwaiRepost.registerSystemShare({
          title: '广式烧卤王：一刀黄金铺 · 精准斩料日进斗金',
          imageUrl: ''
        });
      }
    } catch (e) {}

    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut) {
        if (typeof KwaiShortcut.isFromShortcut === 'function') {
          _fromShortcut = !!KwaiShortcut.isFromShortcut();
        }
        if (typeof KwaiShortcut.check === 'function') {
          KwaiShortcut.check({
            onSuccess: function (res) {
              _shortcutInstalled = !!(res && res.installed);
            },
            onFail: function (err) {
              if (err && err.code === -10005) {
                _shortcutSupported = false;
              }
            }
          });
        }
      }
    } catch (e) {}

    try {
      if (typeof KwaiBase !== 'undefined' && KwaiBase) {
        if (KwaiBase.onHide) {
          KwaiBase.onHide(function () {
            if (AIGCUtils.Audio) AIGCUtils.Audio.setPaused(true);
            if (AIGCUtils.Game && AIGCUtils.Game.onAppHide) AIGCUtils.Game.onAppHide();
          });
        }
        if (KwaiBase.onShow) {
          KwaiBase.onShow(function () {
            if (AIGCUtils.Audio) AIGCUtils.Audio.setPaused(false);
            if (AIGCUtils.Game && AIGCUtils.Game.onAppShow) AIGCUtils.Game.onAppShow();
          });
        }
      }
    } catch (e) {}

    // Safely bind KwaiRecord stop event only inside Kwai runtime
    if (typeof ks !== 'undefined' && typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.on) {
      try {
        KwaiRecord.on('stop', function (res) {
          _recording = false;
          if (res && res.videoID) {
            _lastVideoId = res.videoID;
          }
        });
        KwaiRecord.on('error', function () {
          _recording = false;
        });
      } catch (e) {}
    }
  }

  function vibrate(level) {
    var now = AIGCUtils._now();
    if (now - _lastVibrateMs < 150) return;
    _lastVibrateMs = now;
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice && KwaiDevice.vibrateShort) {
        KwaiDevice.vibrateShort(level || 'light');
      }
    } catch (e) {}
  }

  function invokeRealRewarded(placementLabel, onRewarded, onCancel) {
    try {
      if (typeof KwaiAd !== 'undefined' && KwaiAd && KwaiAd.showRewarded) {
        KwaiAd.showRewarded(
          function () {
            if (onRewarded) onRewarded();
          },
          function () {
            if (onCancel) onCancel();
          },
          { placement: placementLabel }
        );
        return;
      }
    } catch (e) {}
    if (onCancel) onCancel();
  }

  function requestReward(placementKey, placementLabel, rewardDesc, onRewarded, onCancel) {
    if (typeof ks !== 'undefined') {
      invokeRealRewarded(placementLabel, onRewarded, onCancel);
      return;
    }
    // H5 preview: display Canvas confirmation dialog to test both rewarded and cancel paths
    if (AIGCUtils.Game && AIGCUtils.Game.openRewardPreview) {
      AIGCUtils.Game.openRewardPreview(
        placementKey,
        placementLabel,
        rewardDesc,
        function () {
          invokeRealRewarded(placementLabel, onRewarded, onCancel);
        },
        function () {
          if (onCancel) onCancel();
        }
      );
      return;
    }
    invokeRealRewarded(placementLabel, onRewarded, onCancel);
  }

  function share(totalRevenue, dayIndex, titleName, onDone) {
    var handled = false;
    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.shareAppMessage) {
        handled = true;
        KwaiRepost.shareAppMessage({
          title: '我在《广式烧卤王：一刀黄金铺》荣获「' + (titleName || '一刀仙') + '」，营业额破 ' + (totalRevenue || 0) + '！',
          query: { from: 'share', day: dayIndex || 1, rev: totalRevenue || 0 },
          onSuccess: function () {
            if (onDone) onDone('战报已分享给好友');
          },
          onCancel: function () {
            if (onDone) onDone('已取消分享');
          },
          onFail: function () {
            if (onDone) onDone('本地预览已触发战报分享');
          }
        });
      }
    } catch (e) {}
    if (!handled && onDone) onDone('战报分享能力已就绪');
  }

  function addShortcut(onDone) {
    if (!_shortcutSupported) {
      if (onDone) onDone('当前设备暂不支持桌面图标');
      return;
    }
    var handled = false;
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.add) {
        handled = true;
        KwaiShortcut.add({
          onSuccess: function () {
            _shortcutInstalled = true;
            if (onDone) onDone('已添加到桌面，次日回访领黄金大礼');
          },
          onFail: function (err) {
            if (err && err.code === -10005) {
              _shortcutSupported = false;
              if (onDone) onDone('当前设备暂不支持桌面快捷方式');
            } else {
              if (onDone) onDone('本地预览已触发添加到桌面');
            }
          }
        });
      }
    } catch (e) {}
    if (!handled && onDone) onDone('添加到桌面能力已就绪');
  }

  function startHighlightRecord() {
    if (typeof ks === 'undefined') return;
    if (typeof KwaiRecord === 'undefined' || !KwaiRecord || !KwaiRecord.start) return;
    if (_recording) return;
    try {
      _recording = true;
      KwaiRecord.start();
    } catch (e) {
      _recording = false;
    }
  }

  function stopHighlightRecord() {
    if (typeof ks === 'undefined') return;
    if (typeof KwaiRecord === 'undefined' || !KwaiRecord || !KwaiRecord.stop) return;
    if (!_recording) return;
    try {
      KwaiRecord.stop();
    } catch (e) {
      _recording = false;
    }
  }

  function publishHighlight(onDone) {
    if (typeof ks === 'undefined') {
      if (onDone) onDone('高光录屏晒视频需在快手客户端体验');
      return;
    }
    if (typeof KwaiRecord === 'undefined' || !KwaiRecord || !KwaiRecord.publishVideo) {
      if (onDone) onDone('当前容器暂不支持录屏发布');
      return;
    }
    if (!_lastVideoId) {
      if (_recording) stopHighlightRecord();
      if (onDone) onDone('高光片段准备完成，再点一次发布快手视频');
      return;
    }
    try {
      KwaiRecord.publishVideo({
        video: _lastVideoId,
        query: 'from=record',
        onSuccess: function () {
          if (onDone) onDone('高光视频已调起快手发布');
        },
        onFail: function () {
          if (onDone) onDone('录屏发布暂不可用，可改用战报分享');
        }
      });
    } catch (e) {
      if (onDone) onDone('录屏发布已安全降级');
    }
  }

  function isShortcutAvailable() {
    return _shortcutSupported && !_shortcutInstalled;
  }

  function isFromShortcut() {
    return _fromShortcut;
  }

  AIGCUtils.Platform = {
    init: init,
    vibrate: vibrate,
    requestReward: requestReward,
    share: share,
    addShortcut: addShortcut,
    startHighlightRecord: startHighlightRecord,
    stopHighlightRecord: stopHighlightRecord,
    publishHighlight: publishHighlight,
    isShortcutAvailable: isShortcutAvailable,
    isFromShortcut: isFromShortcut
  };
})();
