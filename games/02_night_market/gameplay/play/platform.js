/* Night Market Platform Wrapper (KwaiAd, KwaiRepost, KwaiShortcut, KwaiRecord, KwaiBase, KwaiDevice) */
(function () {
  var NM = window.NM = window.NM || {};

  var _isKwai = typeof ks !== 'undefined';
  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _recording = false;
  var _lastVideoId = '';
  var _recordStartTs = 0;

  function initPlatform(callbacks) {
    callbacks = callbacks || {};

    if (typeof KwaiRender !== 'undefined' && KwaiRender.setPreferredFramesPerSecond) {
      try { KwaiRender.setPreferredFramesPerSecond(60); } catch (e) {}
    }

    if (typeof KwaiRepost !== 'undefined' && KwaiRepost.registerSystemShare) {
      try {
        KwaiRepost.registerSystemShare({
          title: '25夜风口博弈！你能从三轮车逆袭盘下黄金步行街吗？',
          query: { from: 'system_share' }
        });
      } catch (e) {}
    }

    if (typeof KwaiBase !== 'undefined') {
      try {
        if (KwaiBase.onHide) {
          KwaiBase.onHide(function () {
            if (NM.Audio) NM.Audio.setSuspended(true);
            if (callbacks.onHide) callbacks.onHide();
          });
        }
        if (KwaiBase.onShow) {
          KwaiBase.onShow(function () {
            if (NM.Audio) NM.Audio.setSuspended(false);
            if (callbacks.onShow) callbacks.onShow();
          });
        }
      } catch (e) {}
    }

    if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.check) {
      try {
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
      } catch (e) {}
    }

    if (_isKwai && typeof KwaiRecord !== 'undefined' && KwaiRecord.on) {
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

  function vibrate(type) {
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
        KwaiDevice.vibrateShort(type || 'light');
      }
    } catch (e) {}
  }

  /* 激励权益统一封装：快手容器直调 KwaiAd.showRewarded；H5 预览提供纯 Canvas 确认层并严格校验取消不发奖 */
  function requestReward(placementKey, onRewarded, onCancel) {
    var info = (NM.CONFIG && NM.CONFIG.REWARDS && NM.CONFIG.REWARDS[placementKey]) || {
      title: '尊享助推权益',
      rewardDesc: '完成体验后立即生效'
    };

    if (_isKwai && typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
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

    if (NM.Game && NM.Game.openRewardPreview) {
      NM.Game.openRewardPreview(info, function () {
        if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded && _isKwai) {
          KwaiAd.showRewarded(onRewarded, onCancel);
        } else if (onRewarded) {
          onRewarded();
        }
      }, function () {
        if (onCancel) onCancel();
      });
    } else if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
      KwaiAd.showRewarded(onRewarded, onCancel);
    } else if (onCancel) {
      onCancel();
    }
  }

  function shareReport(stats, onToast) {
    var title = '我在夜市25夜创收 ' + (stats.totalRevenue || 0) + ' 银元，解锁「' + (stats.rankTitle || '黄金步行街总掌柜') + '」！';
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost.shareAppMessage) {
      KwaiRepost.shareAppMessage({
        query: { from: 'night_market', rev: stats.totalRevenue || 0, tier: stats.tier || 1 },
        onSuccess: function () {
          if (onToast) onToast('战报已转发给好友！');
        },
        onCancel: function () {
          if (onToast) onToast('已取消转发');
        },
        onFail: function () {
          if (onToast) onToast('本地预览已生成分享文案：' + title.slice(0, 18) + '…');
        }
      });
      return;
    }
    if (onToast) onToast('分享战报已就绪！');
  }

  function addShortcut(onSuccess, onToast) {
    if (!_shortcutSupported) {
      if (onToast) onToast('当前设备暂不支持快捷方式');
      return;
    }
    if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.add) {
      KwaiShortcut.add({
        onSuccess: function () {
          _shortcutInstalled = true;
          if (onSuccess) onSuccess();
          if (onToast) onToast('已添加到桌面，次日回访领启动金！');
        },
        onFail: function (err) {
          if (err && err.code === -10005) {
            _shortcutSupported = false;
            if (onToast) onToast('当前设备已静默跳过快捷方式');
          } else {
            if (onToast) onToast('本地预览：上线快手后可一键添至桌面');
          }
        }
      });
      return;
    }
    if (onToast) onToast('上线快手后可一键添至桌面');
  }

  function checkShortcutRevisit() {
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.isFromShortcut) {
        return !!KwaiShortcut.isFromShortcut();
      }
    } catch (e) {}
    return false;
  }

  function startHighlightRecord() {
    if (!_isKwai || typeof KwaiRecord === 'undefined' || !KwaiRecord.start) return;
    if (_recording) return;
    try {
      KwaiRecord.start();
      _recording = true;
      _recordStartTs = AIGCUtils._now();
    } catch (e) {}
  }

  function stopHighlightRecord() {
    if (!_isKwai || typeof KwaiRecord === 'undefined' || !KwaiRecord.stop) return;
    if (!_recording) return;
    try {
      var elapsed = (AIGCUtils._now() - _recordStartTs) / 1000;
      if (elapsed >= 3.2) {
        KwaiRecord.stop();
      } else if (KwaiRecord.abort) {
        KwaiRecord.abort();
      }
      _recording = false;
    } catch (e) {
      _recording = false;
    }
  }

  function publishHighlight(onToast) {
    if (!_isKwai || typeof KwaiRecord === 'undefined' || !KwaiRecord.publishVideo) {
      if (onToast) onToast('高光录屏已就绪，快手端可一键发布晒战绩');
      return;
    }
    if (_recording) {
      stopHighlightRecord();
    }
    if (!_lastVideoId) {
      if (onToast) onToast('高光片段准备中，稍后再试晒视频');
      return;
    }
    KwaiRecord.publishVideo({
      video: _lastVideoId,
      query: 'from=night_market_clip',
      onSuccess: function () {
        if (onToast) onToast('高光视频已拉起快手发布页！');
      },
      onFail: function () {
        if (onToast) onToast('高光发布暂未完成，可稍后重试');
      }
    });
  }

  NM.Platform = {
    init: initPlatform,
    vibrate: vibrate,
    requestReward: requestReward,
    shareReport: shareReport,
    addShortcut: addShortcut,
    checkShortcutRevisit: checkShortcutRevisit,
    startHighlightRecord: startHighlightRecord,
    stopHighlightRecord: stopHighlightRecord,
    publishHighlight: publishHighlight,
    isShortcutInstalled: function () { return _shortcutInstalled; },
    isShortcutSupported: function () { return _shortcutSupported; }
  };
})();
