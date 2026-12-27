(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // =========================================================================
  // 6 Distinct Multi-Dimensional Endings (Assets + Tier + Rep + Conscience + Arcs)
  // =========================================================================
  var ENDINGS = [
    {
      id: 'ending_mythic_god_knife',
      tierLabel: '神话隐藏结局 · S++',
      title: '岭南御膳刀神 · 一脉传香',
      badgeColor: '#FFD85E',
      bgAccent: '#1F6E52',
      summary: '承陈伯荔枝木脆皮真传、签清远黑棕鹅反杀旧敌、守“称心如秤”金字招牌！二十五载刀光炉火，终成岭南烧腊一代宗师！',
      unlockHint: '获陈伯秘方 + 反杀断供 + 守足秤金字招牌，且口碑≥80、良心≥75（二刷更易达成）'
    },
    {
      id: 'ending_jade_tycoon',
      tierLabel: '巅峰商业结局 · S+',
      title: '羊城烧卤大王 · 翡翠酒楼',
      badgeColor: '#F5A623',
      bgAccent: '#7C1E12',
      summary: '从骑楼一把斩骨刀扩建为翡翠粤菜大酒楼！财源滚滚、门庭若市，礼盒烧鹅畅销全城，成为羊城商界传奇掌门！',
      unlockHint: '总营业额 ≥ ¥26000 且铺面达 4~5 阶、口碑 ≥ 70、良心 ≥ 50'
    },
    {
      id: 'ending_honest_century',
      tierLabel: '口碑匠人结局 · S',
      title: '称心如秤 · 百年老字号',
      badgeColor: '#5CE6A8',
      bgAccent: '#185947',
      summary: '拒绝八两秤与注水诱惑，以一杆公平秤与一手好火候赢得全街锦旗！虽非首富，却是羊城老饕心中无可替代的百年金字招牌。',
      unlockHint: '守住足秤金字招牌且良心 ≥ 75、口碑 ≥ 68'
    },
    {
      id: 'ending_dark_scale_fall',
      tierLabel: '因果反噬结局 · B',
      title: '八两秤浮华 · 昙花一现',
      badgeColor: '#FF8A65',
      bgAccent: '#4B1D1D',
      summary: '一时贪图八两秤与注水偏门换来账面浮华，终在暗访镜头前口碑崩塌。纵有银钱在手，骑楼烟火却已散尽，唯有来日痛改前非。',
      unlockHint: '使用八两秤/注水鹅或最终良心 < 35'
    },
    {
      id: 'ending_steady_boss',
      tierLabel: '实干安稳结局 · A',
      title: '旺角明档掌柜 · 烟火长存',
      badgeColor: '#FFE082',
      bgAccent: '#5C3116',
      summary: '稳扎稳打熬过档口续租与商战风雨，明档炉火日日红旺。老街坊准点来斩二两叉烧，衣食丰足、细水长流，亦是人间好光景。',
      unlockHint: '稳健走完 25 天营业日且口碑与良心平稳'
    },
    {
      id: 'ending_comeback_soon',
      tierLabel: '卷土重来结局 · C',
      title: '磨刀再出发 · 江湖未远',
      badgeColor: '#B8C4D4',
      bgAccent: '#2B2B36',
      summary: '初入烧腊江湖难免风浪折戟，炉火暂歇不代表终结。收好已解锁的刀法图鉴与暗线记忆，二刷重启必能一刀封神！',
      unlockHint: '资金/口碑陷入困境或提前歇业结算'
    }
  ];

  function evaluateEnding(st, meta) {
    var f = st.storyFlags || {};
    var rev = Math.round(st.totalRevenue || 0);
    var rep = Math.round(st.reputation || 0);
    var con = Math.round(st.conscience || 0);
    var tier = st.shopTier || 1;
    var isBankrupt = !!st.endedEarly;

    var positiveArcs = 0;
    if (f.chen_secret_recipe) positiveArcs += 1;
    if (f.black_goose_contract) positiveArcs += 1;
    if (f.honest_gold_sign || f.tv_praised) positiveArcs += 1;

    var chosen = ENDINGS[4]; // default steady boss

    if (isBankrupt) {
      chosen = ENDINGS[5];
    } else if (f.dark_scale_used || con < 35) {
      chosen = ENDINGS[3];
    } else if (positiveArcs >= 3 && rep >= 78 && con >= 75 && (tier >= 4 || rev >= 16000 || (meta && meta.runsCompleted >= 1))) {
      chosen = ENDINGS[0];
    } else if (positiveArcs >= 2 && rep >= 82 && con >= 80 && tier >= 4) {
      chosen = ENDINGS[0];
    } else if (rev >= 22000 && tier >= 4 && rep >= 68 && con >= 50) {
      chosen = ENDINGS[1];
    } else if ((f.honest_gold_sign || f.tv_praised) && con >= 72 && rep >= 65) {
      chosen = ENDINGS[2];
    } else if (rev < 4500 && rep < 40) {
      chosen = ENDINGS[5];
    } else {
      chosen = ENDINGS[4];
    }

    // Compute beat percentage (realistic 46.5% ~ 99.6% scaled across all dimensions)
    var score = Math.min(100, (rev / 32000) * 42 + (rep / 100) * 24 + (con / 100) * 16 + positiveArcs * 6);
    var beatPct = Math.max(46.5, Math.min(99.6, Math.round((45 + score * 0.546) * 10) / 10));

    // Build key boomerang arc recap lines (3 arcs)
    var recaps = [];
    if (f.chen_secret_recipe) {
      recaps.push('陈伯暗线：获赠祖传荔枝木脆皮水秘方' + (f.chen_master_endorsed ? '，泰斗赠匾' : ''));
    } else if (f.chen_met) {
      recaps.push('陈伯暗线：未能通过老厨神考验，错失祖传秘方');
    } else {
      recaps.push('陈伯暗线：尚未结识老厨神');
    }

    if (f.black_goose_contract) {
      recaps.push('前东家暗线：签下清远黑棕鹅基地反杀断供' + (f.apprentice_returned ? '，阿仔归队' : ''));
    } else if (f.rival_compromise) {
      recaps.push('前东家暗线：向冻鹅封杀妥协，商战略处下风');
    } else {
      recaps.push('前东家暗线：平稳化解街坊竞争');
    }

    if (f.tv_praised || f.honest_gold_sign) {
      recaps.push('诚信暗线：拒八两秤迎暗访复秤封神，获全街锦旗');
    } else if (f.dark_scale_used || f.tv_exposed) {
      recaps.push('诚信暗线：触碰八两秤注水偏门，遭电视台暗访曝光');
    } else {
      recaps.push('诚信暗线：平平稳稳守住街坊本分');
    }

    return {
      ending: chosen,
      beatPct: beatPct,
      positiveArcs: positiveArcs,
      recaps: recaps,
      isSecondRunBonus: !!(meta && meta.runsCompleted >= 1 && chosen.id === 'ending_mythic_god_knife')
    };
  }

  AIGCUtils.EndingsData = {
    ENDINGS: ENDINGS,
    evaluateEnding: evaluateEnding
  };
})();
