(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var STORAGE_META_KEY = 'county_wedding_meta_v1';
  var STORAGE_RUN_KEY = 'county_wedding_run_v1';

  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _recording = false;
  var _lastVideoId = null;

  var PLACEMENTS = {
    peek_calendar: {
      id: 'peek_calendar',
      title: '偷看下周黄道吉日豪门档期',
      rewardText: '解锁未来7日黄历行情秘卷 + 鲜货补给 +8',
      btnLabel: '▶ 偷看下周豪门吉日'
    },
    crisis_vip_crew: {
      id: 'crisis_vip_crew',
      title: '金牌特级司仪+红绸头车助阵',
      rewardText: '免费满编四大班底 + 化解当前危机 + 精力 +25',
      btnLabel: '▶ 特级司仪头车助阵'
    },
    viral_photo_double: {
      id: 'viral_photo_double',
      title: '同城网红跟拍引爆预约',
      rewardText: '今日喜宴订单营业额 ×2 暴涨',
      btnLabel: '▶ 网红跟拍·今日收益×2'
    },
    banquet_double_payout: {
      id: 'banquet_double_payout',
      title: '喜宴圆满收官礼金双倍',
      rewardText: '本场喜宴结算营业额翻倍入账',
      btnLabel: '▶ 圆满收官·营业额双倍'
    }
  };

  function isKwaiRuntime() {
    return typeof ks !== 'undefined';
  }

  function todayStamp() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  function safeStorageGet(key, fallback) {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.getSync) {
        var val = KwaiStorage.getSync(key);
        if (val !== undefined && val !== null && val !== '') {
          if (typeof val === 'string') {
            try { return JSON.parse(val); } catch (e) { return fallback; }
          }
          return val;
        }
      }
    } catch (e) {}
    return fallback;
  }

  function safeStorageSet(key, data) {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.setSync) {
        KwaiStorage.setSync(key, data);
      }
    } catch (e) {}
  }

  function loadMeta() {
    var def = {
      unlockedCodex: [],
      unlockedAchievements: [],
      unlockedEndings: [],
      bestTurnover: 0,
      playCount: 0,
      muted: false,
      shortcutGiftDate: ''
    };
    var saved = safeStorageGet(STORAGE_META_KEY, null);
    if (!saved || typeof saved !== 'object') return def;
    return {
      unlockedCodex: Array.isArray(saved.unlockedCodex) ? saved.unlockedCodex : [],
      unlockedAchievements: Array.isArray(saved.unlockedAchievements) ? saved.unlockedAchievements : [],
      unlockedEndings: Array.isArray(saved.unlockedEndings) ? saved.unlockedEndings : [],
      bestTurnover: typeof saved.bestTurnover === 'number' ? saved.bestTurnover : 0,
      playCount: typeof saved.playCount === 'number' ? saved.playCount : 0,
      muted: Boolean(saved.muted),
      shortcutGiftDate: typeof saved.shortcutGiftDate === 'string' ? saved.shortcutGiftDate : ''
    };
  }

  function saveMeta(meta) {
    safeStorageSet(STORAGE_META_KEY, meta);
  }

  function loadRunState() {
    return safeStorageGet(STORAGE_RUN_KEY, null);
  }

  function saveRunState(state) {
    safeStorageSet(STORAGE_RUN_KEY, state);
  }

  function clearRunState() {
    try {
      if (typeof KwaiStorage !== 'undefined' && KwaiStorage.removeSync) {
        KwaiStorage.removeSync(STORAGE_RUN_KEY);
      }
    } catch (e) {}
  }

  function vibrate(level) {
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice.vibrateShort) {
        KwaiDevice.vibrateShort(level || 'light');
      }
    } catch (e) {}
  }

  function initPlatform(onShowCb, onHideCb) {
    // 1. 生命周期注册
    try {
      if (typeof KwaiBase !== 'undefined') {
        if (KwaiBase.onShow) {
          KwaiBase.onShow(function (res) {
            if (onShowCb) onShowCb(res);
          });
        }
        if (KwaiBase.onHide) {
          KwaiBase.onHide(function () {
            if (onHideCb) onHideCb();
          });
        }
      }
    } catch (e) {}

    // 2. 系统转发文案注册
    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost.registerSystemShare) {
        KwaiRepost.registerSystemShare({
          title: '我从红绸三轮摊干到了十里红妆总殿，快来当县城百宴大总管！',
          query: { from: 'system_share' }
        });
      }
    } catch (e) {}

    // 3. 桌面快捷方式状态探测（静默捕获 iOS -10005）
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.check) {
        KwaiShortcut.check({
          onSuccess: function () {
            _shortcutInstalled = true;
          },
          onFail: function (err) {
            if (err && Number(err.code) === -10005) {
              _shortcutSupported = false;
            }
            _shortcutInstalled = false;
          }
        });
      }
    } catch (e) {}

    // 4. 录制事件安全挂载
    try {
      if (typeof KwaiRecord !== 'undefined' && KwaiRecord.getRecorder) {
        var rec = KwaiRecord.getRecorder();
        if (rec && KwaiRecord.on) {
          KwaiRecord.on('start', function () { _recording = true; });
          KwaiRecord.on('stop', function (res) {
            _recording = false;
            if (res && res.videoID) _lastVideoId = res.videoID;
          });
          KwaiRecord.on('error', function () { _recording = false; });
        }
      }
    } catch (e) {}

    // 5. 优先 60fps
    try {
      if (typeof KwaiRender !== 'undefined' && KwaiRender.setPreferredFramesPerSecond) {
        KwaiRender.setPreferredFramesPerSecond(60);
      }
    } catch (e) {}
  }

  function checkShortcutDailyGift(meta) {
    var fromShortcut = false;
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.isFromShortcut) {
        fromShortcut = Boolean(KwaiShortcut.isFromShortcut());
      }
    } catch (e) {}
    var stamp = todayStamp();
    if (fromShortcut && meta.shortcutGiftDate !== stamp) {
      meta.shortcutGiftDate = stamp;
      saveMeta(meta);
      return true;
    }
    return false;
  }

  function requestShortcut(onResult) {
    if (!_shortcutSupported) {
      if (onResult) onResult(false, '当前设备暂不支持快捷入口');
      return;
    }
    if (!isKwaiRuntime()) {
      _shortcutInstalled = true;
      if (onResult) onResult(true, '已登记桌面快捷入口，每日回访可领喜庆礼金！');
      return;
    }
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut.add) {
        KwaiShortcut.add({
          onSuccess: function () {
            _shortcutInstalled = true;
            if (onResult) onResult(true, '已添加桌面快捷方式！次日从桌面进入立领回访礼！');
          },
          onFail: function (err) {
            if (err && Number(err.code) === -10005) {
              _shortcutSupported = false;
              if (onResult) onResult(false, '当前系统版本暂不支持快捷入口');
            } else {
              if (onResult) onResult(false, '已取消添加桌面快捷方式');
            }
          }
        });
      }
    } catch (e) {
      if (onResult) onResult(false, '快捷入口暂不可用');
    }
  }

  function shareReport(summaryText, onResult) {
    if (!isKwaiRuntime()) {
      if (onResult) onResult(true, '喜报战绩卡已生成，可在快手端一键转发好友！');
      return;
    }
    try {
      if (typeof KwaiRepost !== 'undefined' && KwaiRepost.shareAppMessage) {
        KwaiRepost.shareAppMessage({
          query: { from: 'ending_report', note: summaryText || '百宴红娘' },
          onSuccess: function () {
            if (onResult) onResult(true, '战报已分享给好友！');
          },
          onCancel: function () {
            if (onResult) onResult(false, '已取消分享');
          },
          onFail: function () {
            if (onResult) onResult(false, '分享暂未完成，可稍后再试');
          }
        });
      }
    } catch (e) {
      if (onResult) onResult(false, '分享暂不可用');
    }
  }

  function toggleRecordHighlight(onResult) {
    if (!isKwaiRuntime()) {
      _recording = !_recording;
      if (onResult) {
        onResult(true, _recording ? '已开启高光记录预览（快手端支持实录发布）' : '高光记录已保存，快手端可一键发布喜宴视频！');
      }
      return;
    }
    try {
      if (typeof KwaiRecord === 'undefined' || !KwaiRecord.getRecorder) {
        if (onResult) onResult(false, '当前环境暂不支持录屏发布');
        return;
      }
      var rec = KwaiRecord.getRecorder();
      if (!rec) {
        if (onResult) onResult(false, '当前机型暂不支持录制');
        return;
      }
      if (_lastVideoId && !_recording) {
        KwaiRecord.publishVideo({
          video: _lastVideoId,
          query: 'from=wedding_highlight',
          onSuccess: function () { if (onResult) onResult(true, '高光视频发布成功！'); },
          onFail: function () { if (onResult) onResult(false, '发布未完成，请重试'); }
        });
        return;
      }
      if (!_recording) {
        KwaiRecord.start();
        _recording = true;
        if (onResult) onResult(true, '已开始录制十里红妆高光时刻！');
      } else {
        KwaiRecord.stop();
        _recording = false;
        if (onResult) onResult(true, '录制已停止，再次点击即可发布高光！');
      }
    } catch (e) {
      if (onResult) onResult(false, '录屏功能当前不可用');
    }
  }

  // 统一激励点位触发：快手端直连 KwaiAd.showRewarded；本地 H5 弹 Canvas 零等待体验卡供验证发奖与取消不发奖
  function triggerReward(placementId, onRewarded, onCancel) {
    var info = PLACEMENTS[placementId] || {
      id: placementId,
      title: '专属喜宴助力权益',
      rewardText: '完成后立即发放本次喜宴权益'
    };

    if (isKwaiRuntime()) {
      if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
        KwaiAd.showRewarded(
          function () { if (onRewarded) onRewarded(); },
          function () { if (onCancel) onCancel(); }
        );
      } else if (onCancel) {
        onCancel();
      }
      return;
    }

    // H5 本地预览：交给主状态机用纯 Canvas 绘出激励体验卡（确认走 KwaiAd.showRewarded 发奖；点×严格走 onCancel 不发奖）
    if (AIGCUtils.Game && AIGCUtils.Game.openRewardOverlay) {
      AIGCUtils.Game.openRewardOverlay(info, function () {
        if (typeof KwaiAd !== 'undefined' && KwaiAd.showRewarded) {
          KwaiAd.showRewarded(
            function () { if (onRewarded) onRewarded(); },
            function () { if (onCancel) onCancel(); }
          );
        } else if (onRewarded) {
          onRewarded();
        }
      }, function () {
        if (onCancel) onCancel();
      });
    } else if (onCancel) {
      onCancel();
    }
  }

  AIGCUtils.Platform = {
    PLACEMENTS: PLACEMENTS,
    isKwaiRuntime: isKwaiRuntime,
    loadMeta: loadMeta,
    saveMeta: saveMeta,
    loadRunState: loadRunState,
    saveRunState: saveRunState,
    clearRunState: clearRunState,
    vibrate: vibrate,
    initPlatform: initPlatform,
    checkShortcutDailyGift: checkShortcutDailyGift,
    requestShortcut: requestShortcut,
    shareReport: shareReport,
    toggleRecordHighlight: toggleRecordHighlight,
    triggerReward: triggerReward,
    isShortcutInstalled: function () { return _shortcutInstalled; },
    isShortcutSupported: function () { return _shortcutSupported; },
    isRecording: function () { return _recording; }
  };
})();
