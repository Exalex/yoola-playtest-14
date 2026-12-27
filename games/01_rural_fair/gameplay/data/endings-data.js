(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 6 个多维差异化结局（绝不只看金钱：综合总营业额、乡里口碑、良心度、暗线完成度）
  var ENDINGS = [
    {
      id: 'myth_conscience',
      rank: 'SSR 隐藏神话',
      title: '良心赶集神话 · 百摊金匾首富',
      badgeColor: '#F4B942',
      accentBg: '#6F1114',
      beatPct: 99,
      summary: '从破木板三轮车到县城年货总仓城，你帮老周破断货、收编赵老板、孝敬老母还清旧债、拒卖黑心次货。十里八乡挂起你的良心金匾，真正做到了名利双收、清白传家！',
      unlockHint: '总营业额≥38000、口碑≥78、良心≥75、零次货且完成至少2条暗线善果'
    },
    {
      id: 'county_king',
      rank: 'S 级传奇',
      title: '县城年货大王 · 商界霸主',
      badgeColor: '#FF9F2E',
      accentBg: '#7A2018',
      beatPct: 96,
      summary: '你凭犀利行情眼光与强悍周转手腕横扫四大集市，把年货生意做进县城总仓与高速服务区，全县提起腊月年货无人不服你这位年货大王！',
      unlockHint: '总营业额≥30000，或盘下赵老板大仓且营业额≥22000'
    },
    {
      id: 'tycoon_black',
      rank: 'A 级分支',
      title: '争议暴发户 · 毁誉参半',
      badgeColor: '#9E4B8A',
      accentBg: '#3D1D36',
      beatPct: 84,
      summary: '你口袋装得盆满钵满，却因为掺次货、赖人情或狠压街坊失了乡里人心。除夕鞭炮响起时门庭冷落，你望着满箱银元暗下决心：下局重来，定要光明正大赢回尊严！',
      unlockHint: '总营业额≥14000 但良心<42 或小年夜掺卖次货被曝光'
    },
    {
      id: 'regional_boss',
      rank: 'A 级荣耀',
      title: '十里八乡大老板',
      badgeColor: '#E57A2E',
      accentBg: '#6B2814',
      beatPct: 86,
      summary: '二十五天风雪无阻，你从村口大槐树一路干到金匾年货行！童叟无欺、账目清白，乡亲们见了你都热情喊一声大老板，来年开春生意必定更红火！',
      unlockHint: '总营业额≥14000 且口碑≥52'
    },
    {
      id: 'small_rich',
      rank: 'B 级安稳',
      title: '小富即安 · 暖冬归家',
      badgeColor: '#43B577',
      accentBg: '#1E4D36',
      beatPct: 62,
      summary: '稳扎稳打跑完二十五天腊月大集，虽未称霸全县，却攒下厚实过年本钱、修好老屋瓦顶。除夕夜围炉吃着热饺子，平平安安就是最大的福气！',
      unlockHint: '顺利完赛 25 天且总营业额≥4500'
    },
    {
      id: 'bankrupt_home',
      rank: 'C 级磨砺',
      title: '破产返乡 · 卷土重来',
      badgeColor: '#8D7B71',
      accentBg: '#3B2822',
      beatPct: 35,
      summary: '腊月商海波诡云谲，一次压错货或透支精力进卫生院让你元气大伤。不过二十五天行当门道已烂熟于心，拍拍土重开一局，定能从三轮车杀上首富榜！',
      unlockHint: '总营业额<4500 或中途资金枯竭/透支停业'
    }
  ];

  // 12 个行当秘方与里程碑成就（KwaiStorage 跨局持久保存）
  var ACHIEVEMENTS = [
    { id: 'ach_first_sale',     name: '头炮开张',     desc: '完成开局第一笔年货成交' },
    { id: 'ach_big_fair',       name: '逢三六九大满贯', desc: '在逢三六九大集单日营收突破 1500 银元' },
    { id: 'ach_zhou_ally',      name: '风雪过命交情', desc: '雪天救助老周并触发第11天冷链救场' },
    { id: 'ach_zhao_warehouse', name: '反向吞并霸主', desc: '第18天反向盘下赵老板县城大仓库' },
    { id: 'ach_clean_family',   name: '清白传家金匾', desc: '孝母还债拒次货，赢得全村良心金匾' },
    { id: 'ach_cold_master',    name: '冷链锁鲜王',   desc: '把冷链保鲜槽升至满级保护鲜货' },
    { id: 'ach_gift_master',    name: '国潮礼盒大亨', desc: '把国潮年礼包装升至满级' },
    { id: 'ach_highway_unlock', name: '进军高速年货棚', desc: '在高速服务区年货棚成功开摊大卖' },
    { id: 'ach_tier5',          name: '五阶年货总仓城', desc: '将破木板三轮车一路跃升至第5阶总仓城' },
    { id: 'ach_exam_d20',       name: '百桌喜宴传说', desc: '顺利啃下第20天百桌喜宴生死大考' },
    { id: 'ach_all_goods',      name: '百货行家',     desc: '累计经手全部8种农村大集特色年货' },
    { id: 'ach_myth_ending',    name: '良心赶集神话', desc: '达成隐藏SSR结局【良心赶集神话】' }
  ];

  function getEndingById(id) {
    for (var i = 0; i < ENDINGS.length; i += 1) {
      if (ENDINGS[i].id === id) return ENDINGS[i];
    }
    return ENDINGS[ENDINGS.length - 1];
  }

  function evaluateEnding(state) {
    var turnover = Math.round((state && state.totalTurnover) || 0);
    var rep = Math.round((state && state.reputation) || 0);
    var con = Math.round((state && state.conscience) || 50);
    var flags = (state && state.storyFlags) || {};
    var bankrupt = Boolean(state && state.bankruptEnded);

    var goodArcs = 0;
    if (flags.zhou_alliance || flags.zhou_complete) goodArcs += 1;
    if (flags.zhao_acquired || flags.zhao_recruited || flags.zhao_complete) goodArcs += 1;
    if (flags.family_glory || (flags.mother_cared && flags.clean_hands)) goodArcs += 1;

    if (bankrupt || turnover < 4500) {
      return getEndingById('bankrupt_home');
    }
    if (
      turnover >= 38000 &&
      rep >= 78 &&
      con >= 75 &&
      !flags.tainted_goods &&
      goodArcs >= 2
    ) {
      return getEndingById('myth_conscience');
    }
    if (turnover >= 14000 && (con < 42 || flags.tainted_goods)) {
      return getEndingById('tycoon_black');
    }
    if (turnover >= 30000 || (flags.zhao_acquired && turnover >= 22000)) {
      return getEndingById('county_king');
    }
    if (turnover >= 14000 && rep >= 52) {
      return getEndingById('regional_boss');
    }
    return getEndingById('small_rich');
  }

  function buildStoryRecapLines(flags) {
    var f = flags || {};
    var lines = [];
    if (f.zhou_complete || f.zhou_alliance) {
      lines.push('【老周线】雪天送热腊肉，换来断货夜冷链救场与县乡合股！');
    } else if (f.zhou_charged) {
      lines.push('【老周线】雪天收了推车费，断货危机时只能孤军高价扛货。');
    } else {
      lines.push('【老周线】雪天擦肩而过，错过了山货产地直供的黄金暗盟。');
    }

    if (f.zhao_acquired) {
      lines.push('【赵老板线】顶住砸盘造谣，第18天反向盘下他的县城大仓库！');
    } else if (f.zhao_recruited) {
      lines.push('【赵老板线】以德服人收编客源，昔日宿敌心服口服为你打工！');
    } else {
      lines.push('【赵老板线】在县城农贸口稳扎稳打，熬到霸主黯然离场。');
    }

    if (f.family_glory) {
      lines.push('【老宅尊严】孝母修屋、还清旧债、拒卖次货，全村敲锣送金匾！');
    } else if (f.tainted_goods) {
      lines.push('【老宅尊严】小年夜一时贪念掺卖次货，除夕前夜惨遭曝光反噬！');
    } else if (f.mother_cared && f.clean_hands) {
      lines.push('【老宅尊严】修好老屋治好娘的腰伤，守住了十里八乡清白底线！');
    } else {
      lines.push('【老宅尊严】腊月奔波辛劳，除夕夜回到暖烘烘的老屋吃团圆饺子。');
    }
    return lines;
  }

  AIGCUtils.EndingsData = {
    ENDINGS: ENDINGS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    getEndingById: getEndingById,
    evaluateEnding: evaluateEnding,
    buildStoryRecapLines: buildStoryRecapLines
  };
})();
