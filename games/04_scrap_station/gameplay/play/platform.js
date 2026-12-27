(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _previewModal = null;
  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _recording = false;
  var _recordedVideoId = '';
  var _recordReady = false;

  function isKwaiEnv() {
    return typeof window.__kwaiGameEnv !== 'undefined' || (typeof KwaiBase !== 'undefined' && typeof navigator !== 'undefined' && /kwai|kuaishou/i.test(navigator.userAgent || ''));
  }

  function hasLiveKwaiRuntime() {
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord.getRecorder) {
        return Boolean(KwaiRecord.getRecorder());
      }
    } catch (e) {}
    return false;
  }

  var Platform = {
    init: function (hooks) {
      hooks = hooks || {};

      // 注册系统右上角转发
      try {
        if (typeof KwaiRepost !== 'undefined' && KwaiRepost.registerSystemShare) {
          KwaiRepost.registerSystemShare({
            title: '废品站起高楼！我刚从旧木柜里拆出稀罕老物件，快来看能收多少银元',
            query: { from: 'system_share' }
          });
        }
      } catch (e) {}

      // 检查桌面快捷方式状态（静默兼容 iOS -10005）
      try {
        if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.check) {
          KwaiShortcut.check({
            onSuccess: function () {
              _shortcutInstalled = true;
            },
            onFail: function (err) {
              if (err && (err.code === -10005 || err.code === '-10005')) {
                _shortcutSupported = false;
              }
              _shortcutInstalled = false;
            }
          });
        }
      } catch (e) {}

      // 切后台自动暂停音效与计时
      try {
        if (typeof KwaiBase !== 'undefined') {
          if (KwaiBase.onHide) {
            KwaiBase.onHide(function () {
              if (hooks.onHide) hooks.onHide();
            });
          }
          if (KwaiBase.onShow) {
            KwaiBase.onShow(function () {
              if (hooks.onShow) hooks.onShow();
            });
          }
        }
      } catch (e) {}

      if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', function () {
          if (document.hidden) {
            if (hooks.onHide) hooks.onHide();
          } else {
            if (hooks.onShow) hooks.onShow();
          }
        });
      }

      // 录屏能力特性检测
      try {
        if (typeof KwaiRecord !== 'undefined' && KwaiRecord.getRecorder) {
          var rec = KwaiRecord.getRecorder();
          if (rec) {
            _recordReady = true;
            KwaiRecord.on('start', function () {
              _recording = true;
            });
            KwaiRecord.on('stop', function (res) {
              _recording = false;
              if (res && res.videoID) {
                _recordedVideoId = res.videoID;
              }
            });
            KwaiRecord.on('error', function () {
              _recording = false;
            });
          }
        }
      } catch (e) {
        _recordReady = false;
      }

      // 目标帧率 60fps
      try {
        if (typeof KwaiRender !== 'undefined' && KwaiRender.setPreferredFramesPerSecond) {
          KwaiRender.setPreferredFramesPerSecond(60);
        }
      } catch (e) {}
    },

    vibrate: function (style) {
      try {
        if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
          KwaiDevice.vibrateShort(style || 'light');
        }
      } catch (e) {}
    },

    isFromShortcut: function () {
      try {
        if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.isFromShortcut) {
          return Boolean(KwaiShortcut.isFromShortcut());
        }
      } catch (e) {}
      return false;
    },

    isShortcutInstalled: function () {
      return _shortcutInstalled;
    },

    isShortcutSupported: function () {
      return _shortcutSupported;
    },

    addShortcut: function (onDone) {
      onDone = onDone || function () {};
      try {
        if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.add) {
          KwaiShortcut.add({
            onSuccess: function () {
              _shortcutInstalled = true;
              onDone(true, '已放到手机桌面，下次从桌面进站可领回访银元！');
            },
            onFail: function (err) {
              if (err && (err.code === -10005 || err.code === '-10005')) {
                _shortcutSupported = false;
                onDone(false, '当前系统暂不支持快捷图标，已自动记下进度');
              } else {
                onDone(false, '本地预览环境提示：正式上线快手后可一键添加到桌面');
              }
            }
          });
          return;
        }
      } catch (e) {}
      onDone(false, '正式上线后可一键放桌面领每日回访银元');
    },

    shareResult: function (summaryText, turnover, onDone) {
      onDone = onDone || function () {};
      try {
        if (typeof KwaiRepost !== 'undefined' && KwaiRepost.registerSystemShare) {
          KwaiRepost.registerSystemShare({
            title: summaryText || ('我在废品站做到 ' + turnover + ' 营业额，收荒盖起产业大厦！'),
            query: { from: 'report', turnover: String(turnover || 0) }
          });
        }
        if (typeof KwaiRepost !== 'undefined' && KwaiRepost.shareAppMessage) {
          KwaiRepost.shareAppMessage({
            query: { from: 'report', turnover: String(turnover || 0) },
            onSuccess: function () {
              onDone(true, '战报已转发给好友！');
            },
            onCancel: function () {
              onDone(false, '已取消转发');
            },
            onFail: function () {
              onDone(false, '本地预览提示：战报摘要已备好，上线快手即可一键转发');
            }
          });
          return;
        }
      } catch (e) {}
      onDone(false, '上线快手后可一键晒战报给好友');
    },

    startHighlightRecord: function () {
      if (!_recordReady) return false;
      try {
        if (!_recording && typeof KwaiRecord !== 'undefined' && KwaiRecord.start) {
          KwaiRecord.start();
          return true;
        }
      } catch (e) {}
      return false;
    },

    publishHighlightVideo: function (onDone) {
      onDone = onDone || function () {};
      if (!_recordReady) {
        onDone(false, '本地预览暂未接入录屏器，上线快手端可一键晒高光视频');
        return;
      }
      try {
        if (_recording && typeof KwaiRecord !== 'undefined' && KwaiRecord.stop) {
          KwaiRecord.stop();
        }
        if (_recordedVideoId && typeof KwaiRecord !== 'undefined' && KwaiRecord.publishVideo) {
          KwaiRecord.publishVideo({
            video: _recordedVideoId,
            query: 'from=scrap_highlight',
            onSuccess: function () {
              onDone(true, '高光视频发布面板已拉起！');
            },
            onFail: function () {
              onDone(false, '当前录制时长不足或已取消，可继续经营后再录');
            }
          });
          return;
        }
      } catch (e) {}
      onDone(false, '已开启录屏准备，上线快手端可一键发布高光视频');
    },

    // 统一激励入口：4 大刚需点位全部经由 KwaiAd.showRewarded
    requestReward: function (placementKey, title, benefitDesc, onRewarded, onCancel) {
      var safeReward = function () {
        if (onRewarded) onRewarded();
      };
      var safeCancel = function () {
        if (onCancel) onCancel();
      };

      // 快手真机环境直接调官方封装层 KwaiAd.showRewarded
      if (hasLiveKwaiRuntime() || isKwaiEnv()) {
        if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
          KwaiAd.showRewarded(safeReward, safeCancel);
        } else {
          safeCancel();
        }
        return;
      }

      // 本地 H5 预览：纯 Canvas 零等待激励模拟遮罩（可分别验证发奖与右上角取消不发奖）
      _previewModal = {
        placementKey: placementKey,
        title: title || '激励权益确认',
        benefitDesc: benefitDesc || '完成本次激励视频体验即可领取权益',
        openedAt: AIGCUtils._now(),
        onConfirm: function () {
          _previewModal = null;
          if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
            KwaiAd.showRewarded(safeReward, safeCancel);
          } else {
            safeReward();
          }
        },
        onCancel: function () {
          _previewModal = null;
          safeCancel();
        }
      };
    },

    getPreviewModal: function () {
      return _previewModal;
    },

    confirmPreviewModal: function () {
      if (_previewModal && _previewModal.onConfirm) {
        _previewModal.onConfirm();
      }
    },

    cancelPreviewModal: function () {
      if (_previewModal && _previewModal.onCancel) {
        _previewModal.onCancel();
      }
    }
  };

  AIGCUtils.ScrapPlatform = Platform;
})();
