(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // ── 6 大多维差异化结局（含隐藏神话结局 + 专属称号 + 图鉴解锁条件） ────────
  var ENDINGS = [
    {
      id: 'ending_mythic_heritage',
      rank: '神话隐藏结局',
      title: '百年老汤一代宗师',
      badge: '非遗宗师',
      beat: 99.9,
      color: '#FFD25A',
      accent: '#FF7B29',
      hint: '二刷或完美局：总营业额≥55000、香度≥5.0x、口碑≥86、良心≥82且集齐3条回旋镖暗线',
      summary: '二十五日风雨熬成一口传世琥珀母汤！陈老掌柜联名举荐、低价连锁败走、全城熟客众筹守护，你从三轮小推车一步步登顶非遗百年老汤宗师，满城烟火因你而香！'
    },
    {
      id: 'ending_tycoon_master',
      rank: '金字招牌结局',
      title: '传世老汤大掌柜',
      badge: '卤味大亨',
      beat: 96,
      color: '#F5B53F',
      accent: '#D4561C',
      hint: '总营业额≥32000、口碑≥72、老汤香度≥3.6x',
      summary: '精准踩中猪肉鸭货牛肉三轮行情，12味香料君臣相济，四方食客排断长街。你的老卤招牌已经开遍全城核心商圈，名利双收！'
    },
    {
      id: 'ending_neighborhood_hero',
      rank: '烟火暖心结局',
      title: '全城最暖卤味铺主',
      badge: '口碑之王',
      beat: 91,
      color: '#4CD48B',
      accent: '#258F86',
      hint: '口碑≥82、良心≥78，且达成雨夜众筹或总营业额≥14000',
      summary: '你或许不是最激进的商贾，却是整条老街最让人安心的那盏暖灯。真材实料、足秤厚道，街头巷尾提起你家老汤无不竖起大拇指！'
    },
    {
      id: 'ending_capital_shark',
      rank: '资本风暴结局',
      title: '冷血卤味资本大鳄',
      badge: '商海枭雄',
      beat: 87,
      color: '#EE5A3A',
      accent: '#8B2635',
      hint: '总营业额≥20000 且良心度低于55（狠压成本、重利轻情）',
      summary: '你不惜一切代价抢占利润高地，低价压仓、重料搏杀，25天堆出惊人账面数字。虽赚得盆满钵满，却也隐隐听见老食客怀念最初那口纯粹老汤。'
    },
    {
      id: 'ending_steady_craftsman',
      rank: '匠心小康结局',
      title: '巷口老汤手艺人',
      badge: '稳健掌勺',
      beat: 74,
      color: '#E5B26E',
      accent: '#A85224',
      hint: '稳健走完25天，总营业额≥7000',
      summary: '踏踏实实挑鲜肉、勤勤恳恳撇浮沫，虽然尚未问鼎全城龙头，但这一锅稳稳当当的老汤已足够让小家衣食无忧、口碑长存。'
    },
    {
      id: 'ending_comeback_apprentice',
      rank: '磨砺起步结局',
      title: '不屈翻锅新掌勺',
      badge: '卷土重来',
      beat: 52,
      color: '#C79B74',
      accent: '#7A4A2E',
      hint: '坚持经营完25天，总营业额低于7000',
      summary: '头一回掌勺交了不少学费：肉价波动、老汤防酸、同行围剿都是实打实的江湖课。带着这一局攒下的秘方图鉴，下回重开必能一飞冲天！'
    }
  ];

  // ── 3 项秘传工艺图鉴 ───────────────────────────────────────────────────────
  var SECRET_CRAFTS = [
    {
      id: 'herbalist_formula',
      name: '古方桂皮草果君臣引',
      source: '暗线一 · 第12天',
      desc: '打破4.2x老汤香度瓶颈，开放直通6.0x百年醇境之路。'
    },
    {
      id: 'beef_secret',
      name: '顶级酱卤牛腱冷浸法',
      source: '老汤页激励秘方',
      desc: '七分熟熄火余温冷浸，秘制卤牛肉售价永久 +45%。'
    },
    {
      id: 'vacuum_gift',
      name: '真空锁鲜伴手礼工艺',
      source: '暗线二 · 第10天或伴手礼奇遇',
      desc: '冰袋抽真空跨城带走，全品客单溢价永久 +15%。'
    }
  ];

  function countCompletedArcs(flags) {
    flags = flags || {};
    var n = 0;
    if (flags.herbalist_complete) n++;
    if (flags.chain_won) n++;
    if (flags.pot_saved_community) n++;
    return n;
  }

  function evaluateEnding(state, effectiveAroma, profile) {
    var rev = state.totalRevenue || 0;
    var rep = state.reputation || 0;
    var con = state.conscience || 50;
    var flags = state.storyFlags || {};
    var arcsDone = countCompletedArcs(flags);
    var aroma = effectiveAroma || 1.0;

    // 1. 神话隐藏结局：多维全满 + 3条暗线全通
    if (rev >= 55000 && aroma >= 5.0 && rep >= 86 && con >= 82 && arcsDone >= 3) {
      return ENDINGS[0];
    }
    // 2. 资本枭雄结局：高营收但低良心
    if (rev >= 20000 && con < 55) {
      return ENDINGS[3];
    }
    // 3. 金字招牌大掌柜
    if (rev >= 32000 && rep >= 72 && aroma >= 3.6) {
      return ENDINGS[1];
    }
    // 4. 烟火暖心口碑王
    if (rep >= 82 && con >= 78 && (flags.pot_saved_community || rev >= 14000)) {
      return ENDINGS[2];
    }
    // 5. 稳健手艺人
    if (rev >= 7000) {
      return ENDINGS[4];
    }
    // 6. 卷土重来学徒
    return ENDINGS[5];
  }

  function buildCausalityRecap(flags) {
    flags = flags || {};
    var list = [];
    if (flags.herbalist_complete) {
      list.push('① 中药铺陈掌柜赠《古方君臣引》，打破 4.2x 瓶颈直通 6.0x');
    } else if (flags.self_breakthrough) {
      list.push('① 错失掌柜指点后通宵试锅十二次，凭硬熬自破香度死锁');
    } else {
      list.push('① 未获古方指点，老汤底蕴受限于 4.2x 瓶颈');
    }

    if (flags.chain_counter === 'masterstroke') {
      list.push('② 提前摸清连锁情报，错峰主推牛肉猪蹄礼盒完胜围剿');
    } else if (flags.chain_won) {
      list.push('② 用真材实料试吃与伴手礼反杀十元连锁鸭脖倾销');
    } else {
      list.push('② 遭遇连锁低价围剿，苦战守住一席之地');
    }

    if (flags.pot_saved_community) {
      list.push('③ 雨夜赠汤结下深情，第17天翻锅危机获街坊众筹力挺翻盘');
    } else if (flags.pot_crisis_survived) {
      list.push('③ 第17天暴雨翻锅孤身抢救母汤，含泪重熬守住根基');
    } else {
      list.push('③ 风雨兼程守住老锅，静待下局解锁全员街坊羁绊');
    }
    return list;
  }

  AIGCUtils.EndingsData = {
    ENDINGS: ENDINGS,
    SECRET_CRAFTS: SECRET_CRAFTS,
    countCompletedArcs: countCompletedArcs,
    evaluateEnding: evaluateEnding,
    buildCausalityRecap: buildCausalityRecap
  };
})();
