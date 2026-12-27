(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _recording = false;
  var _lastVideoId = '';
  var _previewModalHandler = null;

  function isKwaiRuntime() {
    return typeof ks !== 'undefined';
  }

  function init(callbacks) {
    callbacks = callbacks || {};
    _previewModalHandler = callbacks.onPreviewRewarded || null;

    if (typeof KwaiRepost !== 'undefined' && KwaiRepost.registerSystemShare) {
      KwaiRepost.registerSystemShare({
        title: '一口十年老汤，秘制卤菜摊越卤越香，来比比谁营业额更高！',
        query: { from: 'system_share' }
      });
    }

    if (typeof KwaiBase !== 'undefined') {
      if (KwaiBase.onHide) {
        KwaiBase.onHide(function () {
          if (AIGCUtils.Audio) AIGCUtils.Audio.pauseAll();
          if (callbacks.onHide) callbacks.onHide();
        });
      }
      if (KwaiBase.onShow) {
        KwaiBase.onShow(function () {
          if (AIGCUtils.Audio) AIGCUtils.Audio.resumeAll();
          if (callbacks.onShow) callbacks.onShow();
        });
      }
    }

    checkShortcut();
    initRecorder();
  }

  function initRecorder() {
    if (typeof KwaiRecord === 'undefined' || !isKwaiRuntime()) return;
    try {
      KwaiRecord.on('start', function () { _recording = true; });
      KwaiRecord.on('stop', function (res) {
        _recording = false;
        if (res && res.videoID) _lastVideoId = res.videoID;
      });
      KwaiRecord.on('abort', function () { _recording = false; });
      KwaiRecord.on('error', function () { _recording = false; });
    } catch (e) {}
  }

  function checkShortcut(cb) {
    if (typeof KwaiShortcut === 'undefined' || !KwaiShortcut.check) {
      if (cb) cb(false);
      return;
    }
    if (!isKwaiRuntime()) {
      _shortcutInstalled = false;
      if (cb) cb(false);
      return;
    }
    KwaiShortcut.check({
      onSuccess: function () {
        _shortcutInstalled = true;
        if (cb) cb(true);
      },
      onFail: function (err) {
        _shortcutInstalled = false;
        if (err && err.code === -10005) {
          _shortcutSupported = false;
        }
        if (cb) cb(false);
      }
    });
  }

  function isFromShortcut() {
    if (typeof KwaiShortcut === 'undefined' || !KwaiShortcut.isFromShortcut) return false;
    try {
      return !!KwaiShortcut.isFromShortcut();
    } catch (e) {
      return false;
    }
  }

  function addShortcut(onDone) {
    onDone = onDone || function () {};
    if (typeof KwaiShortcut === 'undefined' || !KwaiShortcut.add) {
      onDone(false, '当前环境暂不支持桌面入口');
      return;
    }
    if (!isKwaiRuntime()) {
      _shortcutInstalled = true;
      onDone(true, '本地预览：桌面入口已就绪，回访领老汤礼包');
      return;
    }
    KwaiShortcut.add({
      onSuccess: function () {
        _shortcutInstalled = true;
        onDone(true, '已添加桌面快捷入口，明日回访领礼包');
      },
      onFail: function (err) {
        if (err && err.code === -10005) {
          _shortcutSupported = false;
          onDone(false, '当前设备已自动兼容静默跳过');
        } else {
          onDone(false, '暂未添加，稍后可再试');
        }
      }
    });
  }

  function share(summary, onDone) {
    onDone = onDone || function () {};
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost.registerSystemShare && summary) {
      KwaiRepost.registerSystemShare({
        title: summary.title || '秘制卤菜摊：越卤越值钱',
        query: { from: 'report_share', rev: summary.revenue || 0 }
      });
    }
    if (typeof KwaiRepost === 'undefined' || !KwaiRepost.shareAppMessage) {
      onDone(false, '分享卡片已准备好');
      return;
    }
    if (!isKwaiRuntime()) {
      onDone(true, '本地预览：已生成战报分享卡，快手端可直发好友');
      return;
    }
    KwaiRepost.shareAppMessage({
      query: { from: 'report_share', rev: (summary && summary.revenue) || 0 },
      onSuccess: function () { onDone(true, '战报分享成功！'); },
      onCancel: function () { onDone(false, '已取消分享'); },
      onFail: function () { onDone(false, '暂无法调起分享'); }
    });
  }

  function toggleRecord(onStatus) {
    onStatus = onStatus || function () {};
    if (typeof KwaiRecord === 'undefined') {
      onStatus(false, '当前环境不支持录屏');
      return;
    }
    if (!isKwaiRuntime()) {
      _recording = !_recording;
      if (_recording) {
        onStatus(true, '本地预览：高光录屏已开启，战报页可一键晒快手');
      } else {
        _lastVideoId = 'preview_clip';
        onStatus(true, '本地预览：高光片段已保存，快手端可直接发布');
      }
      return;
    }
    try {
      if (!_recording) {
        KwaiRecord.start();
        _recording = true;
        onStatus(true, '正在录制高光时刻...');
      } else {
        KwaiRecord.stop();
        _recording = false;
        onStatus(true, '录屏已保存，可去战报一键发布');
      }
    } catch (e) {
      onStatus(false, '录屏能力当前设备暂不支持');
    }
  }

  function publishRecord(onDone) {
    onDone = onDone || function () {};
    if (!isKwaiRuntime()) {
      onDone(true, '本地预览：已生成高光战报视频，上线快手端可一键发布晒战绩');
      return;
    }
    if (typeof KwaiRecord === 'undefined' || !KwaiRecord.publishVideo) {
      onDone(false, '当前环境暂不支持发布视频');
      return;
    }
    if (_recording) {
      try { KwaiRecord.stop(); } catch (e) {}
      _recording = false;
    }
    if (!_lastVideoId) {
      onDone(false, '请先点击顶部录屏键录制 3 秒以上高光画面');
      return;
    }
    KwaiRecord.publishVideo({
      video: _lastVideoId,
      query: 'from=record_share',
      onSuccess: function () { onDone(true, '高光视频已拉起快手发布！'); },
      onFail: function () { onDone(false, '录屏发布未完成，请稍后重试'); }
    });
  }

  function showRewarded(placement, onRewarded, onCancel) {
    var safeRewarded = function () {
      if (onRewarded) onRewarded();
    };
    var safeCancel = function () {
      if (onCancel) onCancel();
    };

    if (isKwaiRuntime() && typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
      KwaiAd.showRewarded(safeRewarded, safeCancel);
      return;
    }

    // 本地 H5 预览：展示零等待 Canvas 模拟确认层，确保完整验收「看完发奖」与「取消不发奖」两条路径
    if (_previewModalHandler) {
      _previewModalHandler(
        placement,
        function confirmPreview() {
          if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
            KwaiAd.showRewarded(safeRewarded, safeCancel);
          } else {
            safeRewarded();
          }
        },
        function cancelPreview() {
          safeCancel();
        }
      );
      return;
    }

    if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
      KwaiAd.showRewarded(safeRewarded, safeCancel);
    } else {
      safeRewarded();
    }
  }

  function vibrate(type) {
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
        KwaiDevice.vibrateShort(type || 'light');
      }
    } catch (e) {}
  }

  AIGCUtils.Platform = {
    init: init,
    showRewarded: showRewarded,
    share: share,
    checkShortcut: checkShortcut,
    addShortcut: addShortcut,
    isFromShortcut: isFromShortcut,
    toggleRecord: toggleRecord,
    publishRecord: publishRecord,
    vibrate: vibrate,
    isRecording: function () { return _recording; },
    isShortcutInstalled: function () { return _shortcutInstalled; },
    isShortcutSupported: function () { return _shortcutSupported; }
  };
})();
