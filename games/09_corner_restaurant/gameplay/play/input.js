(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  function hit(x, y, r) {
    if (!r) return false;
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function toLogical(clientX, clientY) {
    var canvas = window.canvas;
    var L = AIGCUtils.ScreenLayout.compute();
    if (!canvas) return { x: clientX, y: clientY };
    if (typeof canvas.getBoundingClientRect === 'function') {
      var rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: (clientX - rect.left) * (L.w / rect.width),
          y: (clientY - rect.top) * (L.h / rect.height)
        };
      }
    }
    return { x: clientX, y: clientY };
  }

  function onPointerDown(x, y) {
    var G = AIGCUtils.Game;
    var st = G.state;
    var L = AIGCUtils.ScreenLayout.compute();
    var mRects = AIGCUtils.Render ? AIGCUtils.Render.getModalRects() : {};

    // 1. 预览激励确认层
    if (st.modal === 'rewardPreview') {
      if (hit(x, y, mRects.previewConfirm) && st.previewReward) {
        AIGCUtils.Audio.playTap();
        st.previewReward.onConfirm();
      } else if (hit(x, y, mRects.previewCancel) && st.previewReward) {
        AIGCUtils.Audio.playTap();
        st.previewReward.onCancel();
      }
      return;
    }

    // 2. 图鉴 / 暗线 / 成就墙弹窗
    if (st.modal === 'codex') {
      if (hit(x, y, mRects.codex_tab_recipes)) {
        AIGCUtils.Audio.playTap();
        G.setCodexTab('recipes');
      } else if (hit(x, y, mRects.codex_tab_arcs)) {
        AIGCUtils.Audio.playTap();
        G.setCodexTab('arcs');
      } else if (hit(x, y, mRects.codex_tab_endings)) {
        AIGCUtils.Audio.playTap();
        G.setCodexTab('endings');
      } else if (hit(x, y, mRects.closeModal)) {
        AIGCUtils.Audio.playTap();
        G.closeModal();
      }
      return;
    }

    // 3. 行业事件 / 跨天暗线剧情弹窗
    if (st.modal === 'story' && st.activeStory) {
      var sChoices = st.activeStory.choices || [];
      for (var sc = 0; sc < sChoices.length; sc += 1) {
        if (hit(x, y, mRects['story_choice_' + sc])) {
          G.chooseStoryOption(sc);
          return;
        }
      }
      return;
    }

    // 4. 每5天高潮生死考弹窗
    if (st.modal === 'boss' && st.activeBoss) {
      var bChoices = st.activeBoss.choices || [];
      for (var bc = 0; bc < bChoices.length; bc += 1) {
        if (hit(x, y, mRects['boss_choice_' + bc])) {
          G.chooseBossOption(bc);
          return;
        }
      }
      return;
    }

    // 5. 婚宴大单弹窗
    if (st.modal === 'banquet') {
      if (hit(x, y, mRects.banquetAccept)) {
        AIGCUtils.Audio.playTap();
        G.triggerBanquetOrder();
      } else if (hit(x, y, mRects.banquetDecline)) {
        if (G.isDeclineReady()) {
          AIGCUtils.Audio.playTap();
          G.closeModal();
          G.showToast('已婉拒大单，继续服务街坊散客');
        }
      }
      return;
    }

    // 6. 后厨升级弹窗
    if (st.modal === 'upgrade') {
      var upgs = AIGCUtils.Config.UPGRADES;
      for (var u = 0; u < upgs.length; u += 1) {
        if (hit(x, y, mRects['upg_' + upgs[u].id])) {
          G.buyUpgrade(upgs[u].id);
          return;
        }
      }
      if (hit(x, y, mRects.closeModal)) {
        AIGCUtils.Audio.playTap();
        G.closeModal();
      }
      return;
    }

    // 7. 25天终局人生战报页
    if (st.phase === 'ending') {
      if (hit(x, y, mRects.endingRestart)) {
        AIGCUtils.Audio.playTap();
        G.startNewCareer();
      } else if (hit(x, y, mRects.endingRecord)) {
        AIGCUtils.Audio.playTap();
        AIGCUtils.Platform.publishHighlight(G.getCareerStats());
      } else if (hit(x, y, mRects.endingShare)) {
        AIGCUtils.Audio.playTap();
        var s = G.getCareerStats();
        if (st.endingResult && st.endingResult.ending) {
          s.title = st.endingResult.ending.title;
        }
        AIGCUtils.Platform.shareReport(s);
      } else if (hit(x, y, mRects.endingCodex)) {
        AIGCUtils.Audio.playTap();
        G.setCodexTab('endings');
        G.openModal('codex');
      }
      return;
    }

    // 8. 开屏标题态
    if (st.phase === 'title') {
      if (hit(x, y, L.titleStartBtn)) {
        AIGCUtils.Audio.playTap();
        G.startMarketPhase();
      } else if (hit(x, y, L.titleCodexBtn)) {
        AIGCUtils.Audio.playTap();
        G.openModal('codex');
      } else if (hit(x, y, L.titleShortcutBtn)) {
        AIGCUtils.Audio.playTap();
        AIGCUtils.Platform.addShortcut();
      } else if (hit(x, y, L.titleShareBtn)) {
        AIGCUtils.Audio.playTap();
        AIGCUtils.Platform.shareReport(G.getCareerStats());
      }
      return;
    }

    // 9. 今日打烊战报卡
    if (st.phase === 'summary') {
      if (hit(x, y, mRects.herbalTea)) {
        G.drinkHerbalTea();
      } else if (hit(x, y, mRects.doubleSettle)) {
        AIGCUtils.Audio.playTap();
        G.triggerDoubleSettlement();
      } else if (hit(x, y, mRects.nextDay)) {
        if (G.isDeclineReady()) {
          AIGCUtils.Audio.playTap();
          G.nextDay();
        }
      } else if (hit(x, y, mRects.recordBtn)) {
        AIGCUtils.Audio.playTap();
        AIGCUtils.Platform.publishHighlight(G.getCareerStats());
      } else if (hit(x, y, mRects.shareBtn)) {
        AIGCUtils.Audio.playTap();
        AIGCUtils.Platform.shareReport(G.getCareerStats());
      } else if (hit(x, y, mRects.shortcutBtn)) {
        AIGCUtils.Audio.playTap();
        AIGCUtils.Platform.addShortcut();
      }
      return;
    }

    // 10. 公共顶部 HUD 按钮（图鉴 + 升后厨 + 静音）
    if (hit(x, y, L.muteBtn)) {
      G.toggleMute();
      return;
    }
    if (hit(x, y, L.codexTopBtn)) {
      AIGCUtils.Audio.playTap();
      G.openModal('codex');
      return;
    }
    if (hit(x, y, L.upgTopBtn)) {
      AIGCUtils.Audio.playTap();
      G.openModal('upgrade');
      return;
    }

    // 11. 早市抄底阶段
    if (st.phase === 'market') {
      for (var i = 0; i < L.marketCards.length; i += 1) {
        if (hit(x, y, L.marketCards[i])) {
          G.buyIngredient(i);
          return;
        }
      }
      if (hit(x, y, L.marketDoubleBtn)) {
        AIGCUtils.Audio.playTap();
        G.triggerMarketDouble();
        return;
      }
      if (hit(x, y, L.marketStartBtn)) {
        AIGCUtils.Audio.playTap();
        G.startCookingPhase();
        return;
      }
      return;
    }

    // 12. 猛火颠勺阶段
    if (st.phase === 'cooking') {
      if (hit(x, y, L.holdBtn) || hit(x, y, L.wokArea)) {
        G.setHoldingWok(true);
        return;
      }
      if (hit(x, y, L.chefBtn)) {
        AIGCUtils.Audio.playTap();
        G.triggerMasterChef();
        return;
      }
      if (hit(x, y, L.upgradeBtn)) {
        AIGCUtils.Audio.playTap();
        G.openModal('upgrade');
        return;
      }
    }
  }

  function onPointerUp() {
    AIGCUtils.Game.setHoldingWok(false);
  }

  function bindEvents() {
    var target = window.canvas || window;
    if (typeof target.addEventListener !== 'function') return;

    var touching = false;

    target.addEventListener('touchstart', function (e) {
      touching = true;
      var t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var pt = toLogical(t.clientX, t.clientY);
      onPointerDown(pt.x, pt.y);
    }, { passive: true });

    target.addEventListener('touchend', function () {
      onPointerUp();
      setTimeout(function () { touching = false; }, 320);
    }, { passive: true });

    target.addEventListener('touchcancel', function () {
      onPointerUp();
      touching = false;
    }, { passive: true });

    target.addEventListener('mousedown', function (e) {
      if (touching) return;
      var pt = toLogical(e.clientX, e.clientY);
      onPointerDown(pt.x, pt.y);
    });

    if (typeof window.addEventListener === 'function') {
      window.addEventListener('mouseup', function () {
        if (touching) return;
        onPointerUp();
      });
    }
  }

  bindEvents();
})();
