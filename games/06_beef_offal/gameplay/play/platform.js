(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _isKwaiEnv = typeof ks !== 'undefined';
  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _isRecording = false;
  var _lastVideoId = null;
  var _recordStartTime = 0;

  var _previewOverlay = {
    active: false,
    title: '',
    rewardLabel: '',
    onRewarded: null,
    onCancel: null
  };

  function isKwaiEnv() {
    return _isKwaiEnv;
  }

  function init(onHideCb, onShowCb) {
    try {
      if (typeof KwaiRender !== 'undefined' && KwaiRender && KwaiRender.setPreferredFramesPerSecond) {
        KwaiRender.setPreferredFramesPerSecond(60);
      }
    } catch (e) {}

    try {
      if (typeof KwaiBase !== 'undefined' && KwaiBase) {
        if (KwaiBase.onHide) {
          KwaiBase.onHide(function () {
            if (AIGCUtils.Audio) AIGCUtils.Audio.setPaused(true);
            if (onHideCb) onHideCb();
          });
        }
        if (KwaiBase.onShow) {
          KwaiBase.onShow(function () {
            if (AIGCUtils.Audio) AIGCUtils.Audio.setPaused(false);
            if (onShowCb) onShowCb();
          });
        }
      }
    } catch (e) {}

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          if (AIGCUtils.Audio) AIGCUtils.Audio.setPaused(true);
          if (onHideCb) onHideCb();
        } else {
          if (AIGCUtils.Audio) AIGCUtils.Audio.setPaused(false);
          if (onShowCb) onShowCb();
        }
      });
    }

    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.registerSystemShare) {
        KwaiRepost.registerSystemShare({
          title: '老街牛杂摊开张！一晚卖空三锅从三轮干到连锁！',
          query: { from: 'system_share' }
        });
      }
    } catch (e) {}

    checkShortcut();
    setupRecorderListeners();
  }

  function setupRecorderListeners() {
    try {
      if (_isKwaiEnv && typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.on) {
        KwaiRecord.on('stop', function (res) {
          _isRecording = false;
          if (res && res.videoID) _lastVideoId = res.videoID;
        });
        KwaiRecord.on('error', function () {
          _isRecording = false;
        });
      }
    } catch (e) {}
  }

  function startHighlightRecord() {
    if (!_isKwaiEnv || _isRecording) return;
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.start) {
        _lastVideoId = null;
        _isRecording = true;
        _recordStartTime = AIGCUtils._now ? AIGCUtils._now() : Date.now();
        KwaiRecord.start();
      }
    } catch (e) {
      _isRecording = false;
    }
  }

  function stopHighlightRecord() {
    if (!_isKwaiEnv || !_isRecording) return;
    try {
      var elapsed = (AIGCUtils._now ? AIGCUtils._now() : Date.now()) - _recordStartTime;
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord) {
        if (elapsed >= 3200 && KwaiRecord.stop) {
          KwaiRecord.stop();
        } else if (KwaiRecord.abort) {
          KwaiRecord.abort();
          _isRecording = false;
        }
      }
    } catch (e) {
      _isRecording = false;
    }
  }

  function publishHighlightVideo(onResult) {
    stopHighlightRecord();
    if (!_isKwaiEnv) {
      if (onResult) onResult(false, '快手端内可一键录屏晒出摊高光视频');
      return;
    }
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.publishVideo && _lastVideoId) {
        KwaiRecord.publishVideo({
          video: _lastVideoId,
          query: 'from=beef_offal_record',
          onSuccess: function () {
            if (onResult) onResult(true, '高光视频发布成功！');
          },
          onFail: function () {
            if (onResult) onResult(false, '录屏不足3秒或已取消发布');
          }
        });
        return;
      }
    } catch (e) {}
    if (onResult) onResult(false, '本局满3秒即可生成快手晒单视频');
  }

  function vibrate(level) {
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice && KwaiDevice.vibrateShort) {
        KwaiDevice.vibrateShort(level || 'light');
      }
    } catch (e) {}
  }

  function shareScore(stats, onResult) {
    var titleText = '我在老街牛杂摊日入' + (stats.dayRevenue || 0) + '营业额，升级' + (stats.tierName || '老街牛杂摊') + '！';
    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.registerSystemShare) {
        KwaiRepost.registerSystemShare({ title: titleText, query: { from: 'share', day: stats.day || 1 } });
      }
      if (_isKwaiEnv && typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.shareAppMessage) {
        KwaiRepost.shareAppMessage({
          query: { from: 'share', day: stats.day || 1, rev: stats.dayRevenue || 0 },
          onSuccess: function () { if (onResult) onResult(true, '已分享给快手好友！'); },
          onCancel: function () { if (onResult) onResult(false, '已取消分享'); },
          onFail: function () { if (onResult) onResult(false, '快手端内可一键转发战报'); }
        });
        return;
      }
    } catch (e) {}
    if (onResult) onResult(true, '战报已就绪，快手端内一键转发好友');
  }

  function checkShortcut(onDone) {
    if (!_isKwaiEnv) {
      _shortcutInstalled = false;
      _shortcutSupported = true;
      if (onDone) onDone(false);
      return;
    }
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.check) {
        KwaiShortcut.check({
          onSuccess: function () {
            _shortcutInstalled = true;
            if (onDone) onDone(true);
          },
          onFail: function (err) {
            if (err && (err.code === -10005 || err.errCode === -10005)) {
              _shortcutSupported = false;
            }
            _shortcutInstalled = false;
            if (onDone) onDone(false);
          }
        });
      }
    } catch (e) {}
  }

  function addShortcut(onResult) {
    if (!_shortcutSupported) {
      if (onResult) onResult(false, '当前设备暂不支持快捷方式');
      return;
    }
    if (!_isKwaiEnv) {
      _shortcutInstalled = true;
      if (onResult) onResult(true, '已模拟加入桌面，明日回访领补给！');
      return;
    }
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.add) {
        KwaiShortcut.add({
          onSuccess: function () {
            _shortcutInstalled = true;
            if (onResult) onResult(true, '已添加桌面图标，每日回访领礼！');
          },
          onFail: function (err) {
            if (err && (err.code === -10005 || err.errCode === -10005)) {
              _shortcutSupported = false;
              if (onResult) onResult(false, '');
              return;
            }
            if (onResult) onResult(false, '添加未完成，稍后可再试');
          }
        });
        return;
      }
    } catch (e) {}
    if (onResult) onResult(false, '暂无法添加桌面图标');
  }

  function isFromShortcut() {
    try {
      if (_isKwaiEnv && typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.isFromShortcut) {
        return !!KwaiShortcut.isFromShortcut();
      }
    } catch (e) {}
    return false;
  }

  function isShortcutAvailable() {
    return _shortcutSupported && !_shortcutInstalled;
  }

  // 统一激励视频调用入口：快手真机直调 KwaiAd.showRewarded；本地 H5 预览弹零等待 Canvas 模拟层（严格区分完成发奖与右上×取消不发奖）
  function showRewarded(options) {
    options = options || {};
    var onRewarded = options.onRewarded || function () {};
    var onCancel = options.onCancel || function () {};

    if (_isKwaiEnv && typeof KwaiAd !== 'undefined' && KwaiAd && KwaiAd.showRewarded) {
      if (AIGCUtils.Audio) AIGCUtils.Audio.setPaused(true);
      KwaiAd.showRewarded(
        function () {
          if (AIGCUtils.Audio) AIGCUtils.Audio.setPaused(false);
          onRewarded();
        },
        function () {
          if (AIGCUtils.Audio) AIGCUtils.Audio.setPaused(false);
          onCancel();
        }
      );
      return;
    }

    // 本地 H5 预览：保留对 KwaiAd.showRewarded 的真实调用探测但在 Canvas 模拟层完成确认/取消分支测试
    _previewOverlay.active = true;
    _previewOverlay.title = options.title || '激励权益体验预览';
    _previewOverlay.rewardLabel = options.rewardLabel || '完成体验立即领取奖励';
    _previewOverlay.onRewarded = function () {
      if (typeof KwaiAd !== 'undefined' && KwaiAd && KwaiAd.showRewarded) {
        KwaiAd.showRewarded(onRewarded, onCancel);
      } else {
        onRewarded();
      }
    };
    _previewOverlay.onCancel = onCancel;
  }

  function getPreviewOverlay() {
    return _previewOverlay;
  }

  function resolvePreviewOverlay(completed) {
    if (!_previewOverlay.active) return;
    var cbOk = _previewOverlay.onRewarded;
    var cbCancel = _previewOverlay.onCancel;
    _previewOverlay.active = false;
    _previewOverlay.onRewarded = null;
    _previewOverlay.onCancel = null;
    if (completed) {
      if (cbOk) cbOk();
    } else {
      if (cbCancel) cbCancel();
    }
  }

  AIGCUtils.Platform = {
    init: init,
    isKwaiEnv: isKwaiEnv,
    vibrate: vibrate,
    shareScore: shareScore,
    checkShortcut: checkShortcut,
    addShortcut: addShortcut,
    isFromShortcut: isFromShortcut,
    isShortcutAvailable: isShortcutAvailable,
    startHighlightRecord: startHighlightRecord,
    stopHighlightRecord: stopHighlightRecord,
    publishHighlightVideo: publishHighlightVideo,
    showRewarded: showRewarded,
    getPreviewOverlay: getPreviewOverlay,
    resolvePreviewOverlay: resolvePreviewOverlay
  };
})();
