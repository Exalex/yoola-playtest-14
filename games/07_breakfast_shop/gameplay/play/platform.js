(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _recording = false;
  var _lastVideoId = null;
  var _toastText = '';
  var _toastUntil = 0;
  var _rewardPreview = null;
  var _userInteracted = false;

  function markUserInteracted() {
    _userInteracted = true;
  }

  function showToast(msg, durationMs) {
    _toastText = String(msg || '');
    _toastUntil = AIGCUtils._now() + (durationMs || 2400);
  }

  function getToast() {
    if (!_toastText || AIGCUtils._now() > _toastUntil) return '';
    return _toastText;
  }

  function vibrate(level) {
    if (!_userInteracted) return;
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice && KwaiDevice.vibrateShort) {
        KwaiDevice.vibrateShort(level || 'light');
      }
    } catch (e) {}
  }

  function initLifecycle(onPause, onResume) {
    try {
      if (typeof KwaiBase !== 'undefined' && KwaiBase) {
        if (KwaiBase.onHide) {
          KwaiBase.onHide(function () {
            if (AIGCUtils.Audio) AIGCUtils.Audio.onBackground();
            if (onPause) onPause();
          });
        }
        if (KwaiBase.onShow) {
          KwaiBase.onShow(function () {
            if (AIGCUtils.Audio) AIGCUtils.Audio.onForeground();
            if (onResume) onResume();
          });
        }
      }
    } catch (e) {}

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          if (AIGCUtils.Audio) AIGCUtils.Audio.onBackground();
          if (onPause) onPause();
        } else {
          if (AIGCUtils.Audio) AIGCUtils.Audio.onForeground();
          if (onResume) onResume();
        }
      });
    }
  }

  function initSocialAndShortcut(onShortcutGift) {
    // 1. Register system top-right share
    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.registerSystemShare) {
        KwaiRepost.registerSystemShare({
          title: '凌晨五点出摊25天逆袭，你的早点铺能做大到几阶？',
          imageUrl: '',
          query: { from: 'breakfast_shop_share' }
        });
      }
    } catch (e) {}

    // 2. Check shortcut status & daily return gift (silently catch iOS -10005)
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut) {
        if (KwaiShortcut.check) {
          KwaiShortcut.check({
            onSuccess: function (res) {
              _shortcutInstalled = Boolean(res && res.installed);
            },
            onFail: function (err) {
              if (err && err.code === -10005) {
                _shortcutSupported = false;
              }
              _shortcutInstalled = false;
            }
          });
        }
        if (KwaiShortcut.isFromShortcut && KwaiShortcut.isFromShortcut()) {
          if (onShortcutGift) onShortcutGift();
        }
      }
    } catch (e) {}

    // 3. Init recorder listener safely
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.getRecorder) {
        var rec = KwaiRecord.getRecorder();
        if (rec && KwaiRecord.on) {
          KwaiRecord.on('stop', function (res) {
            _recording = false;
            _lastVideoId = (res && res.videoID) ? res.videoID : null;
          });
          KwaiRecord.on('error', function () {
            _recording = false;
          });
        }
      }
    } catch (e) {}
  }

  function startShiftRecording() {
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.getRecorder) {
        var rec = KwaiRecord.getRecorder();
        if (rec) {
          _recording = true;
          KwaiRecord.start();
        }
      }
    } catch (e) {
      _recording = false;
    }
  }

  function stopShiftRecording() {
    if (!_recording) return;
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.stop) {
        KwaiRecord.stop();
      }
    } catch (e) {}
    _recording = false;
  }

  function publishHighlightClip(summaryText) {
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.getRecorder && KwaiRecord.getRecorder()) {
        if (_recording) {
          KwaiRecord.stop();
          _recording = false;
        }
        if (_lastVideoId) {
          KwaiRecord.publishVideo({
            video: _lastVideoId,
            query: 'from=breakfast_highlight',
            onSuccess: function () { showToast('高光录屏已发布，快去晒给街坊看！'); },
            onFail: function () { showToast('录屏发布已取消，战绩已妥善留存'); }
          });
          return;
        }
      }
    } catch (e) {}
    showToast('当前为本地预览，快手端内可一键录屏发布早市高光！', 2500);
  }

  function shareReport(revenue, titleName) {
    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.shareAppMessage) {
        KwaiRepost.shareAppMessage({
          query: { from: 'report', rev: revenue, rank: titleName },
          onSuccess: function () { showToast('人生战报卡已转发给好友！'); },
          onCancel: function () { showToast('已取消转发'); },
          onFail: function () {
            showToast('快手端内可一键炫耀「' + titleName + '」战报！', 2400);
          }
        });
        return;
      }
    } catch (e) {}
    showToast('已生成「' + titleName + '」战报，快手端内可一键转发！', 2400);
  }

  function addDesktopShortcut(onAdded) {
    if (!_shortcutSupported) {
      showToast('当前设备暂不支持快捷入口');
      return;
    }
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.add) {
        KwaiShortcut.add({
          onSuccess: function () {
            _shortcutInstalled = true;
            showToast('已添至桌面，明日回访领早市礼包！');
            if (onAdded) onAdded();
          },
          onFail: function (err) {
            if (err && err.code === -10005) {
              _shortcutSupported = false;
              showToast('当前系统版本暂不支持快捷入口');
            } else {
              showToast('快手端内可一键添加桌面，次日回访领礼包！', 2400);
            }
          }
        });
        return;
      }
    } catch (e) {}
    showToast('快手端内可一键添加到手机桌面！');
  }

  function isKwaiRuntime() {
    return typeof ks !== 'undefined';
  }

  // Four dedicated KwaiAd.showRewarded placement dispatchers
  function invokeSpotAd(spotId, onRewarded, onCancel) {
    var safeReward = function () {
      if (onRewarded) onRewarded();
    };
    var safeCancel = function () {
      if (onCancel) onCancel();
    };

    if (typeof KwaiAd === 'undefined' || !KwaiAd || !KwaiAd.showRewarded) {
      safeCancel();
      return;
    }

    if (spotId === 'speed_auntie') {
      KwaiAd.showRewarded(safeReward, safeCancel);
    } else if (spotId === 'gold_steamer') {
      KwaiAd.showRewarded(safeReward, safeCancel);
    } else if (spotId === 'group_order') {
      KwaiAd.showRewarded(safeReward, safeCancel);
    } else {
      KwaiAd.showRewarded(safeReward, safeCancel);
    }
  }

  function requestReward(spotId, title, desc, onRewarded, onCancel) {
    if (isKwaiRuntime()) {
      invokeSpotAd(spotId, onRewarded, onCancel);
      return;
    }
    // Clean Canvas confirmation sheet in H5 preview to verify rewarded completion & cancel=0 reward
    _rewardPreview = {
      spotId: spotId,
      title: title || '早市权益确认',
      desc: desc || '完整观看后立刻生效，中途退出不发放权益',
      openedAt: AIGCUtils._now(),
      onRewarded: onRewarded || function () {},
      onCancel: onCancel || function () {}
    };
  }

  function confirmRewardPreview() {
    if (!_rewardPreview) return;
    var p = _rewardPreview;
    _rewardPreview = null;
    invokeSpotAd(p.spotId, p.onRewarded, p.onCancel);
  }

  function cancelRewardPreview() {
    if (!_rewardPreview) return;
    var p = _rewardPreview;
    _rewardPreview = null;
    if (p.onCancel) p.onCancel();
    showToast('已中途退出，本次未发放权益', 1800);
  }

  AIGCUtils.Platform = {
    initLifecycle: initLifecycle,
    initSocialAndShortcut: initSocialAndShortcut,
    startShiftRecording: startShiftRecording,
    stopShiftRecording: stopShiftRecording,
    publishHighlightClip: publishHighlightClip,
    shareReport: shareReport,
    addDesktopShortcut: addDesktopShortcut,
    requestReward: requestReward,
    confirmRewardPreview: confirmRewardPreview,
    cancelRewardPreview: cancelRewardPreview,
    getRewardPreview: function () { return _rewardPreview; },
    canShowShortcut: function () { return _shortcutSupported && !_shortcutInstalled; },
    vibrate: vibrate,
    markUserInteracted: markUserInteracted,
    showToast: showToast,
    getToast: getToast
  };
})();
