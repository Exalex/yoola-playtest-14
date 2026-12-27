/**
 * endings-data.js — 《菜场猪肉档：一刀准传奇》6大多维差异化结局 + 专属称号 + 人生战报卡生成
 */
(function () {
  var PB = window.PorkButcher = window.PorkButcher || {};

  var ENDINGS = [
    {
      id: 'ending_mythic_butcher_king',
      rank: 'SSR 隐藏神话',
      title: '一刀封神 · 百坊鲜肉传奇',
      badgeColor: '#FFD866',
      bgTint: '#3D1E10',
      subtitle: '神刀绝技 × 三线圆满 × 全城金字口碑',
      beatPercent: 99,
      desc: '二十五天里，你从菜场拐角一只老铁木墩起步，凭「误差不超半两」的神刀绝技与绝不掺冻、绝不注水的铁律，拿下工业园食堂长约、吞并黑心档黄金位，更用精细化黑猪礼盒让所有偏见化作掌声。全城农贸协会授予你「百坊鲜肉传奇」金匾！',
      conditionDesc: '总营业额≥14000、口碑≥85、良心≥78 且达成≥2条完整暗线（或二刷高阶达成）'
    },
    {
      id: 'ending_canteen_tycoon',
      rank: 'S 商业大亨',
      title: '城南鲜肉供应链掌舵人',
      badgeColor: '#FF9B42',
      bgTint: '#361B16',
      subtitle: '渠道称王 · 日供百斤 · 菜场霸主',
      beatPercent: 94,
      desc: '你精准踩中每一次凌晨屠宰场行情与腊月灌肠爆单潮，拿下工业园食堂长约并扩充多档门店。如今你的冷链车每天清晨穿梭全城，成为城南响当当的鲜肉供应链大老板！',
      conditionDesc: '总营业额≥11500 或 流动资金≥7500 且 铺面≥3阶'
    },
    {
      id: 'ending_artisan_master',
      rank: 'S 匠心传奇',
      title: '老街金字招牌 · 神刀匠人',
      badgeColor: '#5EE2A8',
      bgTint: '#163128',
      subtitle: '刀刀足秤 · 童叟无欺 · 街坊挚爱',
      beatPercent: 89,
      desc: '哪怕同行低价砸盘、梅雨停电，你始终守着「真鲜肉不怕白光照」的良心底线。你的「神刀一刀准」成了菜场活招牌，街坊们买肉只认你这把刀，岁月静好又体面富足！',
      conditionDesc: '口碑≥80 且 良心≥75'
    },
    {
      id: 'ending_brand_founder',
      rank: 'A+ 新农人标杆',
      title: '返乡新农人 · 黑猪礼盒主理人',
      badgeColor: '#F57A8C',
      bgTint: '#341A24',
      subtitle: '精细分割 · 礼盒破圈 · 赢得体面',
      beatPercent: 84,
      desc: '你用年轻人的精细化分割图鉴、社区分装盒与年货黑猪礼盒，彻底颠覆了老一辈对菜场猪肉档的刻板印象。曾经冷眼的亲戚如今纷纷点赞求订礼盒，你亲手把烟火气干成了体面大事业！',
      conditionDesc: '完成「返乡大学生破偏见」暗线且总营业额≥7500'
    },
    {
      id: 'ending_steady_butcher',
      rank: 'A 稳健档主',
      title: '菜场常青树 · 安稳小富档主',
      badgeColor: '#7AC8F5',
      bgTint: '#1A2738',
      subtitle: '脚踏实地 · 烟火长存 · 稳扎稳打',
      beatPercent: 72,
      desc: '二十五天风里来雨里去，你熬过了凌晨三点的寒风、稳住了摊位租金与鲜肉损耗，账面攒下了一笔厚实家底，也在街坊邻里间站稳了脚跟。来年再磨快宝刀，定能冲刺更高传奇！',
      conditionDesc: '顺利经营完25天并保持正收益与体面口碑'
    },
    {
      id: 'ending_bankrupt_lesson',
      rank: 'B 东山再起',
      title: '重磨片肉刀 · 蓄势再战',
      badgeColor: '#C4B3A8',
      bgTint: '#2A2220',
      subtitle: '商海沉浮 · 积攒经验 · 二刷翻盘',
      beatPercent: 38,
      desc: '这趟菜场创业路遭遇了资金断流或口碑危机，但二十五天里学到的凌晨看行情、一刀准控误差、午后清库与防砸盘门道都已刻在骨子里。休整片刻重开一局，下一盘必成肉王！',
      conditionDesc: '资金深度透支或口碑崩盘提前退场'
    }
  ];

  function evaluateEnding(state, meta) {
    var arcsDone = 0;
    if (state.storyFlags.arcCanteenComplete) arcsDone++;
    if (state.storyFlags.arcRivalComplete) arcsDone++;
    if (state.storyFlags.arcGradComplete) arcsDone++;

    var isBankrupt = state.earlyExitReason === 'bankrupt' || state.earlyExitReason === 'reputation_collapse';
    var chosen = ENDINGS[4]; // 默认稳健档主

    if (isBankrupt) {
      chosen = ENDINGS[5];
    } else if (
      state.totalRevenue >= 14000 &&
      state.reputation >= 85 &&
      state.conscience >= 78 &&
      (arcsDone >= 2 || (meta && meta.runsCompleted >= 1 && state.perfectCuts >= 15))
    ) {
      chosen = ENDINGS[0];
    } else if (
      (state.totalRevenue >= 11500 || state.money >= 7500) &&
      state.shopTier >= 3
    ) {
      chosen = ENDINGS[1];
    } else if (state.reputation >= 80 && state.conscience >= 75) {
      chosen = ENDINGS[2];
    } else if (state.storyFlags.arcGradComplete && state.totalRevenue >= 7500) {
      chosen = ENDINGS[3];
    } else {
      chosen = ENDINGS[4];
    }

    // 动态微调击败全城百分比
    var scoreFactor = Math.min(9, Math.floor((state.totalRevenue / 2500) + (state.perfectCuts * 0.15)));
    var beatPct = Math.min(99, Math.max(22, chosen.beatPercent - 4 + scoreFactor));

    // 生成关键暗线因果回顾（最多展示3条最有份量的）
    var highlights = [];
    if (state.storyFlags.arcCanteenComplete) {
      highlights.push('★ 食堂长约圆满：坚守鲜肉足秤拿下工业园日供+年货单');
    } else if (state.storyFlags.canteenContract) {
      highlights.push('★ 拿下工业园食堂鲜肉供应长约，每日稳收直供利');
    }
    if (state.storyFlags.arcRivalComplete) {
      highlights.push('★ 破黑心砸盘圆满：贴纸验鲜击垮注水档并吞并黄金位');
    } else if (state.storyFlags.rivalCounteredDay8) {
      highlights.push('★ 菜场当众贴纸验鲜，成功击退隔壁降价砸盘');
    }
    if (state.storyFlags.arcGradComplete) {
      highlights.push('★ 返乡接班破偏见：精细分割+品牌礼盒赢得全家族喝彩');
    } else if (state.storyFlags.gradBrandDay13) {
      highlights.push('★ 推出精细分割分装盒，引爆年轻客群排队打卡');
    }
    if (!highlights.length) {
      highlights.push('★ 累计达成 ' + state.perfectCuts + ' 次「神刀一刀准」，最高连击 ' + state.bestCombo + ' 刀');
    }
    if (highlights.length < 3 && state.sausageBatches > 0) {
      highlights.push('★ 腊月手工灌制 ' + state.sausageBatches + ' 批广式/川味香肠，毛利翻番');
    }

    return {
      ending: chosen,
      beatPercent: beatPct,
      arcsDone: arcsDone,
      highlights: highlights.slice(0, 3)
    };
  }

  PB.EndingsData = {
    ENDINGS: ENDINGS,
    evaluateEnding: evaluateEnding
  };
})();
