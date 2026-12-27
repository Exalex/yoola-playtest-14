(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _isRecording = false;
  var _recordedVideoId = '';
  var _toastCb = null;

  function isKwaiRuntime() {
    return typeof ks !== 'undefined';
  }

  function setToastHandler(fn) {
    _toastCb = fn;
  }

  function notify(msg) {
    if (_toastCb) _toastCb(msg);
  }

  function initPlatform(onHideCb, onShowCb) {
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.registerSystemShare) {
      KwaiRepost.registerSystemShare({
        title: '从4张塑料桌干到五阶中华老字号，来帮我颠两勺！',
        imageUrl: '',
        query: { from: 'system_share' }
      });
    }

    if (typeof KwaiBase !== 'undefined' && KwaiBase) {
      if (KwaiBase.onHide) KwaiBase.onHide(function () { if (onHideCb) onHideCb(); });
      if (KwaiBase.onShow) KwaiBase.onShow(function () { if (onShowCb) onShowCb(); });
    }
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('blur', function () { if (onHideCb) onHideCb(); });
      window.addEventListener('focus', function () { if (onShowCb) onShowCb(); });
    }

    if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.check) {
      KwaiShortcut.check({
        onSuccess: function () { _shortcutInstalled = true; },
        onFail: function (err) {
          _shortcutInstalled = false;
          if (err && err.code === -10005) {
            _shortcutSupported = false;
          }
        }
      });
    }

    if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.on && isKwaiRuntime()) {
      try {
        KwaiRecord.on('stop', function (res) {
          _isRecording = false;
          if (res && res.videoID) _recordedVideoId = res.videoID;
        });
        KwaiRecord.on('error', function () {
          _isRecording = false;
        });
      } catch (e) {}
    }
  }

  function checkShortcutDailyBonus(storageData) {
    var fromShortcut = false;
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.isFromShortcut) {
        fromShortcut = Boolean(KwaiShortcut.isFromShortcut());
      }
    } catch (e) {}
    var today = AIGCUtils.Storage.todayStr();
    if (fromShortcut && storageData.shortcutClaimDate !== today) {
      storageData.shortcutClaimDate = today;
      return AIGCUtils.Config.SHORTCUT_DAILY_BONUS;
    }
    return 0;
  }

  function triggerRewarded(onRewarded, onCancel) {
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
    if (onCancel) onCancel();
  }

  function shareReport(stats) {
    var title = '我在《街角大饭馆：满汉老板梦》打出 ' + stats.totalRevenue + ' 营业额，喜提「' + stats.title + '」！';
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.shareAppMessage) {
      KwaiRepost.shareAppMessage({
        templateId: '',
        query: { from: 'report', tier: stats.tier, rev: stats.totalRevenue },
        onSuccess: function () { notify('战报已分享给好友！'); },
        onCancel: function () { notify('已取消分享'); },
        onFail: function () {
          notify('预览模式：战报文案已就绪（' + title.slice(0, 18) + '...）');
        }
      });
      return;
    }
    notify('已生成战报分享卡！');
  }

  function addShortcut(onSuccessCb) {
    if (!_shortcutSupported) {
      notify('当前设备暂不支持快捷方式');
      return;
    }
    if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.add) {
      KwaiShortcut.add({
        onSuccess: function () {
          _shortcutInstalled = true;
          notify('已添加桌面入口，每日回访领启动资金！');
          if (onSuccessCb) onSuccessCb();
        },
        onFail: function (err) {
          if (err && err.code === -10005) {
            _shortcutSupported = false;
            return;
          }
          notify('快手端一键放桌面，回访每日领启动金！');
        }
      });
    }
  }

  function startHighlightRecord() {
    if (!isKwaiRuntime() || typeof KwaiRecord === 'undefined' || !KwaiRecord) return;
    if (_isRecording) return;
    try {
      KwaiRecord.start();
      _isRecording = true;
    } catch (e) {
      _isRecording = false;
    }
  }

  function publishHighlight(stats) {
    if (!isKwaiRuntime() || typeof KwaiRecord === 'undefined' || !KwaiRecord) {
      notify('快手端支持一键录屏晒出猛火颠勺高光！');
      return;
    }
    try {
      if (_isRecording) {
        KwaiRecord.stop();
        _isRecording = false;
      }
      if (_recordedVideoId) {
        KwaiRecord.publishVideo({
          video: _recordedVideoId,
          query: 'tier=' + stats.tier + '&rev=' + stats.totalRevenue,
          onSuccess: function () { notify('高光视频已发布！'); },
          onFail: function () { notify('录屏整理中，再颠两勺即可发布'); }
        });
      } else {
        notify('已开启本场高光录制，满3秒即可晒视频');
        startHighlightRecord();
      }
    } catch (e) {
      notify('当前设备暂不支持录屏发布');
    }
  }

  function vibrate(type) {
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice && KwaiDevice.vibrateShort) {
        KwaiDevice.vibrateShort(type || 'light');
      }
    } catch (e) {}
  }

  AIGCUtils.Platform = {
    isKwaiRuntime: isKwaiRuntime,
    setToastHandler: setToastHandler,
    initPlatform: initPlatform,
    checkShortcutDailyBonus: checkShortcutDailyBonus,
    triggerRewarded: triggerRewarded,
    shareReport: shareReport,
    addShortcut: addShortcut,
    startHighlightRecord: startHighlightRecord,
    publishHighlight: publishHighlight,
    vibrate: vibrate,
    canShowShortcut: function () { return _shortcutSupported && !_shortcutInstalled; }
  };
})();
