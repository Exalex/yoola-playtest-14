(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 6个差异化多维结局 + 专属称号（按资产、店铺阶位、口碑、良心度、暗线完成度多维判定）
  var ENDINGS = [
    {
      id: 'mythic_artisan',
      rank: 'SSR · 隐藏神话结局',
      title: '隐世车神 · 全城匠心神话',
      accent: '#FFE082',
      badge: '三暗线圆满 · 五阶殿堂',
      summary: '你从5元路边铁皮摊一路修出霓虹超跑殿堂：一颗15元保险丝赢得实业车队、冰柜打假净清全城汽配、免费翻新三十年老爷车感动全网。财富、手艺与人心三丰收，成为行业不朽传说！',
      conditionHint: '达成5阶超跑殿堂 + 累计营收≥12000 + 口碑≥88 + 良心≥80 + 三条暗线全圆满'
    },
    {
      id: 'supercar_tycoon',
      rank: 'S · 顶流传奇结局',
      title: '霓虹超跑定制教父',
      accent: '#1AD1FF',
      badge: '豪车云集 · 财富自由',
      summary: '蜂窝顶灯彻夜通明，全城限量超跑与赛道怪兽排队等你亲手冲泥镀晶！你用硬核手艺与精准眼光把路边小摊做成了顶流超跑定制地标。',
      conditionHint: '达成4阶及以上工坊 + 累计营收≥8500 + 口碑≥70'
    },
    {
      id: 'conscience_pillar',
      rank: 'S · 口碑封神结局',
      title: '十里八乡良心金字招牌',
      accent: '#4ADE80',
      badge: '德艺双馨 · 万人敬仰',
      summary: '你不贪快钱、不坑小白，哪怕小毛病只收20元工本费也绝不昧良心。街坊、网约车队与老司机把你当亲人，工坊门口永远排着最踏实的回头客！',
      conditionHint: '口碑≥82 + 良心≥78 + 至少完成2条跨天暗线'
    },
    {
      id: 'shrewd_magnate',
      rank: 'A · 商海枭雄结局',
      title: '精明汽修连锁大老板',
      accent: '#F59E0B',
      badge: '高额营收 · 初心渐远',
      summary: '二十五天内你靠激进报价与资本扩张赚得盆满钵满，连锁分店开遍全城。只是深夜站在落地窗前，偶尔也会怀念当年在路边摊用心补好一条电瓶车胎的纯粹快乐。',
      conditionHint: '累计营收≥6500，但良心度<48 或 口碑<55'
    },
    {
      id: 'neighborhood_craftsman',
      rank: 'B · 踏实匠人结局',
      title: '社区铁匠 · 稳健掌柜',
      accent: '#38BDF8',
      badge: '脚踏实地 · 细水长流',
      summary: '你稳稳扛过涨租、暴雨与同行冲击，凭一双沾满机油的巧手养活了铺子与学徒。虽未登顶超跑殿堂，却是社区里最让人放心的修车好掌柜。',
      conditionHint: '稳健走完25天主线，口碑与经营保持平衡'
    },
    {
      id: 'blackshop_warning',
      rank: 'C · 警醒结局',
      title: '口碑崩盘 · 痛定思痛再出发',
      accent: '#FF3B5C',
      badge: '诚信警钟 · 二刷逆袭',
      summary: '因频繁高价忽悠或放任假油与疏忽，工坊口碑跌入谷底不得不停业整顿。修车先修心——重开一局守住手艺与底线，必能修出真正的超跑殿堂！',
      conditionHint: '终局口碑<35 或 良心度<25'
    }
  ];

  function countCompletedArcs(flags) {
    flags = flags || {};
    var n = 0;
    if (flags.arc1_complete) n++;
    if (flags.arc2_complete) n++;
    if (flags.arc3_complete) n++;
    return n;
  }

  function evaluateEnding(state) {
    var flags = state.storyFlags || {};
    var arcsDone = countCompletedArcs(flags);
    var rev = state.totalRevenue || 0;
    var tier = state.shopTier || 1;
    var rep = state.reputation || 50;
    var integrity = state.integrity || 50;

    if (rep < 35 || integrity < 25) {
      return getEndingById('blackshop_warning');
    }
    if (tier >= 5 && rev >= 12000 && rep >= 88 && integrity >= 80 && arcsDone >= 3) {
      return getEndingById('mythic_artisan');
    }
    if (rev >= 6500 && (integrity < 48 || rep < 55)) {
      return getEndingById('shrewd_magnate');
    }
    if (tier >= 4 && rev >= 8500 && rep >= 70) {
      return getEndingById('supercar_tycoon');
    }
    if (rep >= 82 && integrity >= 78 && arcsDone >= 2) {
      return getEndingById('conscience_pillar');
    }
    return getEndingById('neighborhood_craftsman');
  }

  function getEndingById(id) {
    for (var i = 0; i < ENDINGS.length; i++) {
      if (ENDINGS[i].id === id) return ENDINGS[i];
    }
    return ENDINGS[4];
  }

  function buildArcRecap(flags) {
    flags = flags || {};
    var lines = [];
    if (flags.arc1_complete) {
      lines.push('✓ 暗线一：15元保险丝结缘实业周总，赢得豪车车队定点合约');
    } else if (flags.arc1_scammed) {
      lines.push('✕ 暗线一：高价坑骗旧面包车主，错失实业豪车车队大单');
    } else {
      lines.push('· 暗线一：尚未触发周总车队结局');
    }

    if (flags.arc2_complete) {
      lines.push('✓ 暗线二：现场低温打假击退黑店围攻，获评透明示范工坊');
    } else if (flags.arc2_bought_fake) {
      lines.push('✕ 暗线二：贪便宜误囤高仿假机油，经历口碑爆雷风波');
    } else {
      lines.push('· 暗线二：平稳避开汽配城风波');
    }

    if (flags.arc3_complete) {
      lines.push('✓ 暗线三：免费翻新陈伯30年情怀老车，温情引爆全城口碑');
    } else if (flags.arc3_declined) {
      lines.push('✕ 暗线三：婉拒老司机翻新请求，留下一丝情怀遗憾');
    } else {
      lines.push('· 暗线三：与退休老司机擦肩而过');
    }
    return lines;
  }

  function calcBeatPercent(totalRevenue, rep, arcsDone) {
    var score = (totalRevenue || 0) + (rep || 50) * 35 + (arcsDone || 0) * 1200;
    if (score <= 1500) return '62.4%';
    var pct = 62 + Math.min(37.8, Math.log(1 + score / 180) * 7.6);
    return pct.toFixed(1) + '%';
  }

  AIGCUtils.EndingsData = {
    ENDINGS: ENDINGS,
    countCompletedArcs: countCompletedArcs,
    evaluateEnding: evaluateEnding,
    getEndingById: getEndingById,
    buildArcRecap: buildArcRecap,
    calcBeatPercent: calcBeatPercent
  };
})();
