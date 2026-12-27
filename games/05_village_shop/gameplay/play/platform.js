(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _initialized = false;
  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _lastVibrateMs = 0;
  var _isRecording = false;
  var _lastVideoId = '';
  var _recordStartMs = 0;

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
          title: '村口小卖部：怀旧老板梦 · 25天囤辣条橘子汽水逆袭大超市',
          imageUrl: ''
        });
      }
    } catch (e) {}

    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.check) {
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
          });
        }
      }
    } catch (e) {}

    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.on) {
        KwaiRecord.on('stop', function (res) {
          _isRecording = false;
          if (res && res.videoID) {
            _lastVideoId = res.videoID;
          }
        });
        KwaiRecord.on('error', function () {
          _isRecording = false;
        });
      }
    } catch (e) {}
  }

  function isFromShortcut() {
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.isFromShortcut) {
        return !!KwaiShortcut.isFromShortcut();
      }
    } catch (e) {}
    return false;
  }

  function vibrate(level) {
    var now = AIGCUtils._now ? AIGCUtils._now() : Date.now();
    if (now - _lastVibrateMs < 150) return;
    _lastVibrateMs = now;
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice && KwaiDevice.vibrateShort) {
        KwaiDevice.vibrateShort(level || 'light');
      }
    } catch (e) {}
  }

  function invokeKwaiRewarded(onRewarded, onCancel) {
    try {
      if (typeof KwaiAd !== 'undefined' && KwaiAd && KwaiAd.showRewarded) {
        KwaiAd.showRewarded(
          function () {
            if (onRewarded) onRewarded();
          },
          function () {
            if (onCancel) onCancel();
          }
        );
        return;
      }
    } catch (e) {}
    if (onCancel) onCancel();
  }

  function requestReward(placementKey, title, rewardDesc, onRewarded, onCancel) {
    if (typeof ks !== 'undefined') {
      invokeKwaiRewarded(onRewarded, onCancel);
      return;
    }
    if (AIGCUtils.Game && AIGCUtils.Game.openRewardPreview) {
      AIGCUtils.Game.openRewardPreview(
        placementKey,
        title,
        rewardDesc,
        function () {
          invokeKwaiRewarded(onRewarded, onCancel);
        },
        function () {
          if (onCancel) onCancel();
        }
      );
      return;
    }
    invokeKwaiRewarded(onRewarded, onCancel);
  }

  function share(totalRevenue, tierLevel, onDone) {
    var handled = false;
    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.shareAppMessage) {
        handled = true;
        KwaiRepost.shareAppMessage({
          query: { from: 'share', rev: totalRevenue || 0, tier: tierLevel || 1 },
          onSuccess: function () {
            if (onDone) onDone('已分享给好友');
          },
          onCancel: function () {
            if (onDone) onDone('已取消分享');
          },
          onFail: function () {
            if (onDone) onDone('本地预览已触发战报转发');
          }
        });
      }
    } catch (e) {}
    if (!handled && onDone) onDone('战报转发能力已就绪');
  }

  function addShortcut(onDone) {
    if (!_shortcutSupported) {
      if (onDone) onDone('当前设备暂不支持快捷图标');
      return;
    }
    var handled = false;
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.add) {
        handled = true;
        KwaiShortcut.add({
          onSuccess: function () {
            _shortcutInstalled = true;
            if (onDone) onDone('已加到桌面，明日回访领礼包');
          },
          onFail: function (err) {
            if (err && err.code === -10005) {
              _shortcutSupported = false;
              if (onDone) onDone('当前设备暂不支持桌面图标');
            } else {
              if (onDone) onDone('本地预览已触发加桌面引导');
            }
          }
        });
      }
    } catch (e) {}
    if (!handled && onDone) onDone('桌面快捷方式已就绪');
  }

  function isShortcutAvailable() {
    return _shortcutSupported && !_shortcutInstalled;
  }

  function startHighlightRecord() {
    if (_isRecording) return;
    try {
      if (typeof ks !== 'undefined' && typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.start) {
        KwaiRecord.start();
        _isRecording = true;
        _recordStartMs = AIGCUtils._now ? AIGCUtils._now() : Date.now();
      }
    } catch (e) {
      _isRecording = false;
    }
  }

  function publishHighlightVideo(onDone) {
    if (typeof ks === 'undefined') {
      if (onDone) onDone('快手客户端内可一键晒高光视频');
      return;
    }
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord) {
        if (_isRecording && KwaiRecord.stop) {
          KwaiRecord.stop();
          _isRecording = false;
        }
        if (_lastVideoId && KwaiRecord.publishVideo) {
          KwaiRecord.publishVideo({
            video: _lastVideoId,
            query: 'from=record',
            onSuccess: function () {
              if (onDone) onDone('高光视频已打开发布页');
            },
            onFail: function () {
              if (onDone) onDone('暂未生成有效录屏片段');
            }
          });
          return;
        }
      }
    } catch (e) {}
    if (onDone) onDone('录屏时长需满3秒后发布');
  }

  AIGCUtils.Platform = {
    init: init,
    isFromShortcut: isFromShortcut,
    vibrate: vibrate,
    requestReward: requestReward,
    share: share,
    addShortcut: addShortcut,
    isShortcutAvailable: isShortcutAvailable,
    startHighlightRecord: startHighlightRecord,
    publishHighlightVideo: publishHighlightVideo
  };
})();
