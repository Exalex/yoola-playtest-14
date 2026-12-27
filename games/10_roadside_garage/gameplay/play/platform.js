(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var _isKwai = typeof ks !== 'undefined';
  var _shortcutInstalled = false;
  var _shortcutSupported = true;
  var _recording = false;
  var _recordedVideoId = '';
  var _recordStartMs = 0;
  var _artCache = {};
  var _pendingReward = null;

  // ── 外部素材一键无痛替换加载器（res/art/<key>.png / .webp） ────────────────
  function initArtSlots() {
    var slots = (AIGCUtils.C && AIGCUtils.C.ART_SLOTS) || {};
    var keys = Object.keys(slots);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var file = slots[key];
      if (!file) continue;
      loadArtSlot(key, file.indexOf('res/') === 0 ? file : 'res/art/' + file);
    }
  }

  function loadArtSlot(key, relPath) {
    if (!relPath || typeof KwaiRender === 'undefined' || !KwaiRender || !KwaiRender.loadImage) return;
    _artCache[key] = { ready: false, img: null, src: relPath };
    KwaiRender.loadImage({
      src: relPath,
      onSuccess: function (img) {
        _artCache[key] = { ready: true, img: img, src: relPath };
      },
      onFail: function () {
        _artCache[key] = { ready: false, img: null, src: relPath };
      }
    });
  }

  function getArtImage(key) {
    var entry = _artCache[key];
    return (entry && entry.ready && entry.img) ? entry.img : null;
  }

  // ── 平台初始化（生命周期 / 转发 / 桌面快捷方式 / 录屏） ─────────────────────
  function init(callbacks) {
    callbacks = callbacks || {};
    initArtSlots();

    // 切后台自动暂停音效与计时
    if (typeof KwaiBase !== 'undefined' && KwaiBase) {
      KwaiBase.onHide(function () {
        if (callbacks.onHide) callbacks.onHide();
      });
      KwaiBase.onShow(function () {
        if (callbacks.onShow) callbacks.onShow();
      });
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          if (callbacks.onHide) callbacks.onHide();
        } else {
          if (callbacks.onShow) callbacks.onShow();
        }
      });
    }

    // 注册右上角系统分享
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.registerSystemShare) {
      KwaiRepost.registerSystemShare({
        title: '从5块补胎摊起步，我修出了霓虹超跑工坊！',
        query: { from: 'system_share' }
      });
    }

    // 检测桌面快捷方式状态（静默兼容 iOS -10005）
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

    // 录屏事件监听（特性检测降级）
    if (_isKwai && typeof KwaiRecord !== 'undefined' && KwaiRecord && KwaiRecord.on) {
      try {
        KwaiRecord.on('start', function () {
          _recording = true;
          _recordStartMs = AIGCUtils._now();
        });
        KwaiRecord.on('stop', function (res) {
          _recording = false;
          _recordedVideoId = (res && res.videoID) ? res.videoID : '';
        });
        KwaiRecord.on('error', function () {
          _recording = false;
        });
      } catch (e) {}
    }
  }

  // ── 震动反馈（安全降级） ───────────────────────────────────────────────────
  function vibrate(style) {
    try {
      if (typeof KwaiDevice !== 'undefined' && KwaiDevice && KwaiDevice.vibrateShort) {
        KwaiDevice.vibrateShort(style || 'light');
      }
    } catch (e) {}
  }

  // ── 4大强刚需激励统一入口（取消严格不发奖） ─────────────────────────────────
  function triggerReward(options) {
    options = options || {};
    var title = options.title || '领取专属权益';
    var desc = options.desc || '完成短暂体验即可立即生效';
    var onRewarded = typeof options.onRewarded === 'function' ? options.onRewarded : function () {};
    var onCancel = typeof options.onCancel === 'function' ? options.onCancel : function () {};

    if (_isKwai) {
      if (typeof KwaiAd !== 'undefined' && KwaiAd && KwaiAd.showRewarded) {
        KwaiAd.showRewarded(
          function () { onRewarded(); },
          function () { onCancel(); }
        );
      } else {
        onCancel();
      }
      return;
    }

    // 本地H5预览模式：零等待Canvas确认层，完整验证发奖与取消不发奖双分支
    _pendingReward = {
      title: title,
      desc: desc,
      openedAt: AIGCUtils._now(),
      onRewarded: onRewarded,
      onCancel: onCancel
    };
  }

  function resolvePreviewReward(confirmed) {
    var pending = _pendingReward;
    if (!pending) return;
    _pendingReward = null;
    if (confirmed) {
      if (typeof KwaiAd !== 'undefined' && KwaiAd && KwaiAd.showRewarded) {
        KwaiAd.showRewarded(
          function () { pending.onRewarded(); },
          function () { pending.onCancel(); }
        );
      } else {
        pending.onRewarded();
      }
    } else {
      // 取消严格不发奖
      pending.onCancel();
    }
  }

  function getPendingReward() {
    return _pendingReward;
  }

  // ── 转发分享战绩 ────────────────────────────────────────────────────────────
  function shareReport(stats, onToast) {
    var tip = typeof onToast === 'function' ? onToast : function () {};
    var title = '我的修车工坊总营业额冲到 ¥' + Math.round(stats.totalRevenue || 0) + '，荣获「' + (stats.wealthTitle || '补胎能手') + '」！';
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.registerSystemShare) {
      KwaiRepost.registerSystemShare({ title: title, query: { rev: Math.round(stats.totalRevenue || 0), tier: stats.shopTier || 1 } });
    }
    if (typeof KwaiRepost !== 'undefined' && KwaiRepost && KwaiRepost.shareAppMessage) {
      KwaiRepost.shareAppMessage({
        query: { from: 'wealth_card', rev: Math.round(stats.totalRevenue || 0), tier: stats.shopTier || 1 },
        onSuccess: function () { tip('战绩已转发给快手好友！'); },
        onCancel: function () { tip('已取消转发'); },
        onFail: function () { tip('本地预览已生成战绩卡片文案，快手端可一键转发！'); }
      });
    } else {
      tip('战绩已生成，快手端支持一键转发！');
    }
  }

  // ── 桌面快捷方式引导与回访礼包 ──────────────────────────────────────────────
  function addShortcut(onSuccess, onToast) {
    var tip = typeof onToast === 'function' ? onToast : function () {};
    if (!_shortcutSupported) {
      tip('当前设备暂不支持快捷方式');
      return;
    }
    if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.add) {
      KwaiShortcut.add({
        onSuccess: function () {
          _shortcutInstalled = true;
          tip('已添加到桌面！每日桌面回访可领开业礼包');
          if (onSuccess) onSuccess();
        },
        onFail: function (err) {
          if (err && err.code === -10005) {
            _shortcutSupported = false;
            tip('当前系统暂不支持桌面快捷方式');
          } else {
            tip('快手端支持一键加桌面，桌面回访每日领开业补贴！');
          }
        }
      });
    }
  }

  function isFromShortcut() {
    try {
      if (typeof KwaiShortcut !== 'undefined' && KwaiShortcut && KwaiShortcut.isFromShortcut) {
        return Boolean(KwaiShortcut.isFromShortcut());
      }
    } catch (e) {}
    return false;
  }

  function canShowShortcutBtn() {
    return _shortcutSupported && !_shortcutInstalled;
  }

  // ── 录屏高光晒快手视频（安全特性检测降级） ──────────────────────────────────
  function toggleRecordOrPublish(onToast) {
    var tip = typeof onToast === 'function' ? onToast : function () {};
    if (!_isKwai || typeof KwaiRecord === 'undefined' || !KwaiRecord || !KwaiRecord.getRecorder) {
      tip('高光录屏已就绪：上架快手容器后一键录制冲泥超跑大片！');
      return;
    }
    var rec = KwaiRecord.getRecorder();
    if (!rec) {
      tip('当前设备暂不支持录屏');
      return;
    }
    if (_recordedVideoId) {
      KwaiRecord.publishVideo({
        video: _recordedVideoId,
        query: 'from=record_card',
        onSuccess: function () {
          _recordedVideoId = '';
          tip('翻新超跑高光视频发布成功！');
        },
        onFail: function () {
          tip('发布已取消或暂不可用');
        }
      });
      return;
    }
    if (!_recording) {
      KwaiRecord.start();
      _recording = true;
      _recordStartMs = AIGCUtils._now();
      tip('开始录制修车高光，满3秒可停止并发布！');
    } else {
      var dur = (AIGCUtils._now() - _recordStartMs) / 1000;
      if (dur < 3.1) {
        tip('高光片段需满3秒，再展示一下手艺吧！');
        return;
      }
      KwaiRecord.stop();
      _recording = false;
      tip('录制完成，再次点击即可发布快手视频！');
    }
  }

  function isRecording() {
    return _recording;
  }

  function hasRecordedVideo() {
    return Boolean(_recordedVideoId);
  }

  AIGCUtils.Platform = {
    init: init,
    vibrate: vibrate,
    triggerReward: triggerReward,
    resolvePreviewReward: resolvePreviewReward,
    getPendingReward: getPendingReward,
    shareReport: shareReport,
    addShortcut: addShortcut,
    isFromShortcut: isFromShortcut,
    canShowShortcutBtn: canShowShortcutBtn,
    toggleRecordOrPublish: toggleRecordOrPublish,
    isRecording: isRecording,
    hasRecordedVideo: hasRecordedVideo,
    getArtImage: getArtImage,
    loadArtSlot: loadArtSlot
  };
})();
