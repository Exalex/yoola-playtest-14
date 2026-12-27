(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 6 大差异化结局 + 专属称号（综合资产、口碑、良心度、店铺阶位与三条暗线完成度多维判定）
  var ENDINGS = [
    {
      id: 'michelin_legend',
      rank: 'SSR 隐藏神话',
      title: '米其林市井传奇',
      badge: '岭南食神金剪',
      accent: '#FFE066',
      summary: '你拒绝化工香精、集齐阿婆四味失传秘料，熬出震惊美食纪录片的百岁真骨老汤！一碗市井牛杂摘得星级桂冠，成为整座城市永不熄灭的味觉图腾。',
      hint: '解锁提示：集齐阿婆四味秘料 + 拒用增香剂 + 通过第20天纪录片暗访 + 口碑≥78'
    },
    {
      id: 'chain_tycoon',
      rank: 'SR 商业霸主',
      title: '骑楼连锁大亨',
      badge: '老街商业巨擘',
      accent: '#FF9F43',
      summary: '从巷口三轮车一路硬刚涨租房东与资本砸盘，最终反客为主买下双铺开出百年连锁总店！红灯笼与黄铜锅火遍全城，你是实至名归的市井商业传奇。',
      hint: '解锁提示：总营业额≥10,000 + 反客为主击败资本连锁（或升至4阶以上门店）'
    },
    {
      id: 'alley_beacon',
      rank: 'SR 仁义烟火',
      title: '老街深夜灯塔',
      badge: '全城最暖掌柜',
      accent: '#48C78E',
      summary: '雨夜一碗多加的热牛杂，换来三十位骑手兄弟的生死力挺与满街街坊的真心拥护。你不为资本折腰，把牛杂摊守成了无数夜归人心底最暖的一盏灯。',
      hint: '解锁提示：触发阿明骑手逆袭 + 良心≥70 + 口碑≥72'
    },
    {
      id: 'heritage_master',
      rank: 'A 稳健传承',
      title: '金剪老字号掌柜',
      badge: '骑楼口碑老店',
      accent: '#F8C146',
      summary: '二十五天风吹雨打，你靠凌晨现剪鲜货与稳健账本挺过一次次生死考，在骑楼稳稳立住招牌。街坊常来、老汤不绝，日子越过越红火！',
      hint: '解锁提示：顺利完成25天创业史且口碑≥50、守住良心底线'
    },
    {
      id: 'fast_franchise',
      rank: 'B 争议枭雄',
      title: '快招流量大王',
      badge: '逐利连锁枭雄',
      accent: '#E0604A',
      summary: '你用增香剂与低价冻货迅速做大了账面流水，分店招牌挂满夜市，却在纪录片暗访与老街坊口中丢了“真味”二字。若再重来，你会守住那锅真骨汤吗？',
      hint: '触发条件：使用化工增香剂或良心度低于40但营收较高'
    },
    {
      id: 'humble_restart',
      rank: 'C 市井重来',
      title: '三轮风雪未歇',
      badge: '越挫越勇行者',
      accent: '#8FA8BF',
      summary: '骑楼商战凶险，这次虽未能一举登顶，但你已摸透凌晨抢鲜肚、续火养老汤与人情回旋镖的全部门道。保留图鉴经验再闯老街，下一局必成传奇！',
      hint: '触发条件：终局口碑或资产偏低，或资金精力提前耗尽'
    }
  ];

  // 8 项行业图鉴 / 秘方成就（跨局持久保存于 KwaiStorage，支持二刷收集）
  var ENCYCLOPEDIA_ITEMS = [
    {
      id: 'recipe_first_bowl',
      category: '基本功',
      name: '剪刀咔嚓·头锅老汤',
      desc: '开摊剪出第一碗滚烫牛杂。白萝卜吸汁、金钱肚爽脆，热油一浇烟火顿起。'
    },
    {
      id: 'recipe_broth_warmth',
      category: '人情味',
      name: '雨夜热汤·骑手之交',
      desc: '雨夜为外卖小哥阿明多加一勺牛杂与热汤，种下日后全站骑手力挺的善因。'
    },
    {
      id: 'recipe_chenpi',
      category: '秘料 1/4',
      name: '新会十年老陈皮',
      desc: '阿婆残方第一味秘料，微苦回甘、去牛腥提鲜香，老汤久煮不腻的秘密。'
    },
    {
      id: 'recipe_sharen',
      category: '秘料 2-3/4',
      name: '阳春砂仁与紫草果',
      desc: '拒绝化工香精后重金觅得的岭南地道香料，赋予牛骨汤穿透骨髓的层次香气。'
    },
    {
      id: 'recipe_full_master',
      category: '秘料大成',
      name: '百岁真骨古方老汤',
      desc: '集齐陈皮、砂仁、草果、广藿香四味失传秘料，全菜品单价永久跃升的镇店之魂。'
    },
    {
      id: 'recipe_claypot_offal',
      category: '爆品研发',
      name: '骑楼炭炉砂锅牛杂煲',
      desc: '迎战涨租与资本砸盘研发的夜宵王牌，滚沸土锅配秘制蒜蓉辣油翻台翻倍。'
    },
    {
      id: 'recipe_tier5_flagship',
      category: '商业里程碑',
      name: '五阶飞跃·百年连锁总店',
      desc: '见证三轮车一路蜕变为鎏金骑楼连锁总店，成为岭南夜市最耀眼的美食地标。'
    },
    {
      id: 'recipe_michelin_star',
      category: '隐藏神话',
      name: '寻味岭南·市井金剪星',
      desc: '零化工添加通过第20天美食纪录片暗访，解锁隐藏神话结局「米其林市井传奇」。'
    }
  ];

  function evaluateEnding(st) {
    var flags = st.storyFlags || {};
    var rev = st.totalRevenue || 0;
    var rep = st.reputation || 0;
    var con = st.conscience || 0;
    var tier = st.shopTier || 1;

    // 1. 隐藏神话结局
    if (flags.michelinKey && flags.fullRecipe && !flags.usedAdditive && rep >= 75) {
      return ENDINGS[0];
    }
    // 2. 争议快招大王
    if (flags.usedAdditive || con < 38) {
      if (rev >= 3500) return ENDINGS[4];
      return ENDINGS[5];
    }
    // 3. 骑楼连锁大亨
    if ((flags.capitalDefeated && rev >= 8000) || (tier >= 4 && rev >= 12000)) {
      return ENDINGS[1];
    }
    // 4. 老街深夜灯塔
    if (flags.amingLegend && con >= 68 && rep >= 70) {
      return ENDINGS[2];
    }
    // 5. 金剪老字号掌柜
    if (st.day >= 25 && rep >= 50 && rev >= 2800) {
      return ENDINGS[3];
    }
    // 6. 市井重来
    return ENDINGS[5];
  }

  function buildBoomerangRecap(flags) {
    flags = flags || {};
    var lines = [];
    if (flags.amingLegend) {
      lines.push('【阿明暗线】雨夜赠汤结善缘 → 30名骑手排队力挺粉碎差评，结成深夜专送同盟！');
    } else if (flags.amingHelped) {
      lines.push('【阿明暗线】雨夜赠汤种下暖意，收获夜班骑手群的长期捧场。');
    } else {
      lines.push('【阿明暗线】雨夜婉拒加料，差评风波时孤军自救，下局不妨多留一份人情。');
    }

    if (flags.capitalDefeated) {
      lines.push('【骑楼商战】硬刚涨租与半价砸盘 → 资本退场后低价反客为主，打通双骑楼总店！');
    } else if (flags.landlordPath === 'pot_innovation' || flags.landlordPath === 'buyout_plan') {
      lines.push('【骑楼商战】以爆品牛杂煲与老汤品质守住黄金口岸，稳居老街头牌。');
    } else {
      lines.push('【骑楼商战】在涨租与资本夹击中稳守老摊，积攒了宝贵商战经验。');
    }

    if (flags.michelinKey) {
      lines.push('【阿婆秘方】集齐四味草药拒用香精 → 惊艳纪录片暗访，封神市井传奇！');
    } else if (flags.usedAdditive) {
      lines.push('【阿婆秘方】中途掺入化工增香剂 → 第20天暗访露馅反噬，引以为戒！');
    } else if (flags.fullRecipe) {
      lines.push('【阿婆秘方】集齐四味秘料熬成百岁真骨汤，赢得阿婆与老街坊交口称赞。');
    } else {
      lines.push('【阿婆秘方】接过残缺老汤方，四味秘料尚未集齐，欢迎二刷解锁隐藏神话！');
    }
    return lines;
  }

  AIGCUtils.EndingsData = {
    ENDINGS: ENDINGS,
    ENCYCLOPEDIA_ITEMS: ENCYCLOPEDIA_ITEMS,
    evaluateEnding: evaluateEnding,
    buildBoomerangRecap: buildBoomerangRecap
  };
})();
