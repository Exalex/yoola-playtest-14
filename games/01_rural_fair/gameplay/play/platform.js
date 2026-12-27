(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _recording = false;
  var _lastVideoId = '';
  var _rewardBusy = false;
  var _forceCancelNextReward = false;

  function showTip(msg) {
    if (AIGCUtils.Game && AIGCUtils.Game.pushToast) {
      AIGCUtils.Game.pushToast(msg);
      return;
    }
    if (typeof KwaiUI !== 'undefined' && KwaiUI && KwaiUI.showToast) {
      try {
        KwaiUI.showToast({ title: msg, icon: 'none' });
      } catch (e) {}
    }
  }

  function vibrate(level) {
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice) {
        if (level === 'long' && KwaiDevice.vibrateLong) {
          KwaiDevice.vibrateLong();
        } else if (KwaiDevice.vibrateShort) {
          KwaiDevice.vibrateShort(level || 'light');
        }
      }
    } catch (e) {}
  }

  function initLifecycle(onBgPause, onFgResume) {
    try {
      if (typeof KwaiBase !== 'undefined' && KwaiBase) {
        if (KwaiBase.onHide) {
          KwaiBase.onHide(function () {
            if (AIGCUtils.Audio) AIGCUtils.Audio.pauseForBackground();
            if (onBgPause) onBgPause();
          });
        }
        if (KwaiBase.onShow) {
          KwaiBase.onShow(function () {
            if (AIGCUtils.Audio) AIGCUtils.Audio.resumeFromBackground();
            if (onFgResume) onFgResume();
          });
        }
      }
    } catch (e) {}

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          if (AIGCUtils.Audio) AIGCUtils.Audio.pauseForBackground();
          if (onBgPause) onBgPause();
        } else {
          if (AIGCUtils.Audio) AIGCUtils.Audio.resumeFromBackground();
          if (onFgResume) onFgResume();
        }
      });
    }
  }

  function initSocial() {
    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.registerSystemShare) {
        KwaiRepost.registerSystemShare({
          title: '离过年只剩3天，我在农村大集靠手工腊肉冲上百摊首富！',
          imageUrl: 'yoola-assets/share-image.png',
          query: { from: 'rural_fair' }
        });
      }
    } catch (e) {}

    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.check) {
        KwaiShortcut.check({
          onSuccess: function (res) {
            _shortcutInstalled = Boolean(res && res.installed);
          },
          onFail: function (err) {
            if (err && Number(err.code) === -10005) {
              _shortcutSupported = false;
            }
          }
        });
      }
    } catch (e) {}

    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.on) {
        KwaiRecord.on('stop', function (res) {
          _recording = false;
          if (res && res.videoID) {
            _lastVideoId = res.videoID;
          }
        });
        KwaiRecord.on('error', function () {
          _recording = false;
        });
      }
    } catch (e) {}
  }

  function isFromShortcut() {
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.isFromShortcut) {
        return Boolean(KwaiShortcut.isFromShortcut());
      }
    } catch (e) {}
    return false;
  }

  function addShortcut(onDone) {
    if (!_shortcutSupported) {
      showTip('当前设备暂不支持桌面快捷方式');
      if (onDone) onDone(false);
      return;
    }
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.add) {
        KwaiShortcut.add({
          onSuccess: function () {
            _shortcutInstalled = true;
            showTip('已添加到桌面，次日回访领启动银元！');
            if (onDone) onDone(true);
          },
          onFail: function (err) {
            if (err && Number(err.code) === -10005) {
              _shortcutSupported = false;
              showTip('当前系统暂不支持添加桌面');
            } else {
              showTip('桌面快捷入口将在快手端内生效');
            }
            if (onDone) onDone(false);
          }
        });
        return;
      }
    } catch (e) {}
    showTip('桌面快捷入口将在快手端内生效');
    if (onDone) onDone(false);
  }

  function shareReport(turnover, titleName) {
    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.shareAppMessage) {
        KwaiRepost.shareAppMessage({
          query: { from: 'report', turnover: Math.round(turnover || 0), title: titleName || '' },
          onSuccess: function () {
            showTip('战报已分享给好友！');
          },
          onCancel: function () {
            showTip('已取消分享');
          },
          onFail: function () {
            showTip('已生成高光战报，快手端内可一键转发');
          }
        });
        return;
      }
    } catch (e) {}
    showTip('已生成高光战报，快手端内可一键转发');
  }

  function toggleOrPublishRecord(turnover) {
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.getRecorder) {
        var rec = KwaiRecord.getRecorder();
        if (!rec) {
          showTip('快手端内支持一键录屏晒大集高光');
          return false;
        }
        if (_lastVideoId && KwaiRecord.publishVideo) {
          KwaiRecord.publishVideo({
            video: _lastVideoId,
            query: 'from=fair_highlight&turnover=' + Math.round(turnover || 0),
            onSuccess: function () {
              showTip('大集高光视频已准备发布！');
            },
            onFail: function () {
              showTip('请先录满3秒再晒出大集高光');
            }
          });
          return true;
        }
        if (!_recording && KwaiRecord.start) {
          _recording = true;
          KwaiRecord.start();
          showTip('开始记录大集高光时刻');
          return true;
        }
        if (_recording && KwaiRecord.stop) {
          _recording = false;
          KwaiRecord.stop();
          showTip('高光片段已录好，再点即可晒出');
          return true;
        }
      }
    } catch (e) {}
    showTip('快手端内支持一键录屏晒大集高光');
    return false;
  }

  // 统一激励视频入口：严格遵守仅 onRewarded 发奖、onCancel 绝不发奖
  function showRewarded(placementKey, onRewarded, onCancel) {
    if (_rewardBusy) return;
    _rewardBusy = true;

    var settled = false;
    function doneReward() {
      if (settled) return;
      settled = true;
      _rewardBusy = false;
      if (onRewarded) onRewarded();
    }
    function doneCancel() {
      if (settled) return;
      settled = true;
      _rewardBusy = false;
      if (onCancel) onCancel();
    }

    if (_forceCancelNextReward) {
      _forceCancelNextReward = false;
      doneCancel();
      return;
    }

    try {
      if (typeof KwaiAd !== 'undefined' && KwaiAd && KwaiAd.showRewarded) {
        KwaiAd.showRewarded(
          function (res) {
            if (res && res.isEnded === false) {
              doneCancel();
              return;
            }
            doneReward();
          },
          function () {
            doneCancel();
          }
        );
        return;
      }
    } catch (e) {}

    doneCancel();
  }

  function setTestCancelNextReward(flag) {
    _forceCancelNextReward = Boolean(flag);
  }

  AIGCUtils.Platform = {
    showTip: showTip,
    vibrate: vibrate,
    initLifecycle: initLifecycle,
    initSocial: initSocial,
    isFromShortcut: isFromShortcut,
    addShortcut: addShortcut,
    shareReport: shareReport,
    toggleOrPublishRecord: toggleOrPublishRecord,
    showRewarded: showRewarded,
    setTestCancelNextReward: setTestCancelNextReward,
    isShortcutInstalled: function () { return _shortcutInstalled; },
    isShortcutSupported: function () { return _shortcutSupported; },
    isRecording: function () { return _recording; }
  };
})();
