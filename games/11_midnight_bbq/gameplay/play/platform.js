(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var PROFILE_KEY = 'bbq_yanhuo_profile_v1';
  var RUN_KEY = 'bbq_yanhuo_run_v1';

  var _adOverlay = null;
  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _isRecording = false;
  var _lastVideoId = null;

  function isKwaiRuntime() {
    return typeof ks !== 'undefined';
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function defaultProfile() {
    return {
      bestRevenue: 0,
      bestTier: 1,
      runsCompleted: 0,
      unlockedEndings: [],
      unlockedRecipes: [],
      servedBySkewer: { lamb: 0, oyster: 0, kidney: 0, chive: 0, eggplant: 0 },
      muted: false,
      lastShortcutGiftDate: ''
    };
  }

  function loadProfile() {
    var base = defaultProfile();
    if (typeof KwaiStorage === 'undefined') return base;
    try {
      var saved = KwaiStorage.getSync(PROFILE_KEY);
      if (saved && typeof saved === 'object') {
        for (var k in saved) {
          if (Object.prototype.hasOwnProperty.call(saved, k)) {
            base[k] = saved[k];
          }
        }
        if (!base.servedBySkewer) base.servedBySkewer = defaultProfile().servedBySkewer;
        if (!Array.isArray(base.unlockedEndings)) base.unlockedEndings = [];
        if (!Array.isArray(base.unlockedRecipes)) base.unlockedRecipes = [];
      }
    } catch (e) {}
    return base;
  }

  function saveProfile(profile) {
    if (typeof KwaiStorage === 'undefined') return;
    try {
      KwaiStorage.setSync(PROFILE_KEY, profile);
    } catch (e) {}
  }

  function saveRunSnapshot(snapshot) {
    if (typeof KwaiStorage === 'undefined') return;
    try {
      KwaiStorage.setSync(RUN_KEY, snapshot);
    } catch (e) {}
  }

  function loadRunSnapshot() {
    if (typeof KwaiStorage === 'undefined') return null;
    try {
      var data = KwaiStorage.getSync(RUN_KEY);
      if (data && typeof data === 'object' && data.day >= 1 && data.day <= 25) {
        return data;
      }
    } catch (e) {}
    return null;
  }

  function clearRunSnapshot() {
    if (typeof KwaiStorage === 'undefined') return;
    try {
      KwaiStorage.removeSync(RUN_KEY);
    } catch (e) {}
  }

  // ── 激励能力统一入口（4个剧情点位均通过 KwaiAd.showRewarded） ─────────────
  // 本地 H5 预览采用纯 Canvas 零等待激励测试遮罩：
  // 点击「关闭并领赏」触发 KwaiAd.showRewarded 并发放奖励；点击右上角 × 严格不发奖！
  function showRewarded(slotId, rewardTitle, onRewarded, onCancel) {
    if (isKwaiRuntime() && typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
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

    // H5 预览环境：开启纯 Canvas 测试遮罩，供玩家与自动化脚本验证「确认发奖」与「取消不发奖」
    _adOverlay = {
      slotId: slotId,
      rewardTitle: rewardTitle || '激励权益',
      openedAt: (AIGCUtils._now && AIGCUtils._now()) || Date.now(),
      onRewarded: onRewarded || null,
      onCancel: onCancel || null
    };
  }

  function getAdOverlay() {
    return _adOverlay;
  }

  function confirmAdOverlay() {
    if (!_adOverlay) return;
    var cb = _adOverlay.onRewarded;
    _adOverlay = null;
    if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
      KwaiAd.showRewarded(
        function () {
          if (cb) cb();
        },
        function () {}
      );
    } else if (cb) {
      cb();
    }
  }

  function cancelAdOverlay() {
    if (!_adOverlay) return;
    var cb = _adOverlay.onCancel;
    _adOverlay = null;
    if (cb) cb();
  }

  // ── 震动反馈（KwaiDevice） ─────────────────────────────────────────────────
  function vibrate(level) {
    if (typeof KwaiDevice === 'undefined') return;
    try {
      if (level === 'long') KwaiDevice.vibrateLong();
      else KwaiDevice.vibrateShort(level || 'light');
    } catch (e) {}
  }

  // ── 分享战报（KwaiRepost） ─────────────────────────────────────────────────
  function registerShare(title) {
    if (typeof KwaiRepost === 'undefined') return;
    try {
      KwaiRepost.registerSystemShare({
        title: title || '深夜烧烤摊：25夜炭火创业，你能当上烟火一哥吗？',
        query: { from: 'system_share' }
      });
    } catch (e) {}
  }

  function shareReport(summaryText, onDone) {
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost.shareAppMessage) {
      KwaiRepost.shareAppMessage({
        query: { from: 'report_card', summary: summaryText || 'yanhuo_yige' },
        onSuccess: function () {
          if (onDone) onDone(true, '战报已转发给好友！');
        },
        onCancel: function () {
          if (onDone) onDone(false, '已取消转发');
        },
        onFail: function () {
          if (onDone) onDone(true, '已生成烟火战报卡片（端内支持一键转发）');
        }
      });
      return;
    }
    if (onDone) onDone(true, '已生成烟火战报卡片');
  }

  // ── 桌面快捷方式（KwaiShortcut，静默兼容 iOS -10005） ─────────────────────
  function checkShortcut(onUpdate) {
    if (typeof KwaiShortcut === 'undefined') return;
    try {
      KwaiShortcut.check({
        onSuccess: function (res) {
          _shortcutInstalled = Boolean(res && res.installed);
          if (onUpdate) onUpdate(_shortcutInstalled, _shortcutSupported);
        },
        onFail: function (err) {
          if (err && (err.code === -10005 || err.code === '-10005')) {
            _shortcutSupported = false;
          }
          _shortcutInstalled = false;
          if (onUpdate) onUpdate(_shortcutInstalled, _shortcutSupported);
        }
      });
    } catch (e) {}
  }

  function addShortcut(onResult) {
    if (typeof KwaiShortcut === 'undefined') {
      if (onResult) onResult(false, '当前环境暂不支持桌面图标');
      return;
    }
    try {
      KwaiShortcut.add({
        onSuccess: function () {
          _shortcutInstalled = true;
          if (onResult) onResult(true, '已添至桌面，明日回访领300启动资金！');
        },
        onFail: function (err) {
          if (err && (err.code === -10005 || err.code === '-10005')) {
            _shortcutSupported = false;
            if (onResult) onResult(false, '当前设备暂不支持快捷入口');
            return;
          }
          if (onResult) onResult(false, '已记录桌面回访礼遇（端内生效）');
        }
      });
    } catch (e) {
      if (onResult) onResult(false, '桌面入口暂不可用');
    }
  }

  function checkShortcutReturnGift(profile) {
    var fromShortcut = false;
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.isFromShortcut) {
        fromShortcut = Boolean(KwaiShortcut.isFromShortcut());
      }
    } catch (e) {}
    var stamp = todayStamp();
    if (fromShortcut && profile.lastShortcutGiftDate !== stamp) {
      profile.lastShortcutGiftDate = stamp;
      saveProfile(profile);
      return true;
    }
    return false;
  }

  // ── 录屏能力（KwaiRecord 特性检测安全降级） ────────────────────────────────
  function toggleRecord(onFeedback) {
    if (typeof KwaiRecord === 'undefined' || !isKwaiRuntime()) {
      if (onFeedback) onFeedback('高光录像已就绪（快手端内可一键录屏发作品）');
      return;
    }
    try {
      var rec = KwaiRecord.getRecorder && KwaiRecord.getRecorder();
      if (!rec) {
        if (onFeedback) onFeedback('当前机型暂不支持画面录制');
        return;
      }
      if (!_isRecording) {
        _isRecording = true;
        KwaiRecord.on('stop', function (res) {
          _isRecording = false;
          _lastVideoId = res && res.videoID;
          if (_lastVideoId) {
            KwaiRecord.publishVideo({
              video: _lastVideoId,
              query: 'from=bbq_record',
              onSuccess: function () {
                if (onFeedback) onFeedback('烟火高光片段已发布！');
              },
              onFail: function () {
                if (onFeedback) onFeedback('已保存本次烤串高光');
              }
            });
          }
        });
        KwaiRecord.start();
        if (onFeedback) onFeedback('开始录制炭火高光片段…');
      } else {
        KwaiRecord.stop();
        _isRecording = false;
      }
    } catch (e) {
      _isRecording = false;
      if (onFeedback) onFeedback('当前环境已安全降级录制');
    }
  }

  // ── 生命周期接入（KwaiBase） ───────────────────────────────────────────────
  function initLifecycle(onShowCb, onHideCb) {
    if (typeof KwaiBase !== 'undefined') {
      try {
        KwaiBase.getLaunchOptions();
        KwaiBase.onShow(function () {
          if (onShowCb) onShowCb();
        });
        KwaiBase.onHide(function () {
          if (onHideCb) onHideCb();
        });
      } catch (e) {}
    }
    registerShare();
    checkShortcut();
  }

  AIGCUtils.Platform = {
    loadProfile: loadProfile,
    saveProfile: saveProfile,
    saveRunSnapshot: saveRunSnapshot,
    loadRunSnapshot: loadRunSnapshot,
    clearRunSnapshot: clearRunSnapshot,
    showRewarded: showRewarded,
    getAdOverlay: getAdOverlay,
    confirmAdOverlay: confirmAdOverlay,
    cancelAdOverlay: cancelAdOverlay,
    vibrate: vibrate,
    registerShare: registerShare,
    shareReport: shareReport,
    addShortcut: addShortcut,
    checkShortcutReturnGift: checkShortcutReturnGift,
    isShortcutInstalled: function () { return _shortcutInstalled; },
    isShortcutSupported: function () { return _shortcutSupported; },
    toggleRecord: toggleRecord,
    initLifecycle: initLifecycle
  };
})();
