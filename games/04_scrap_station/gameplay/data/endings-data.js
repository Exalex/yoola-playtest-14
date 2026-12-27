(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 6 大差异化多维结局（绝不只看金额：综合总营业额、阶位、口碑、良心、三大暗线与防骗/图鉴）
  var ENDINGS = [
    {
      id: 'myth_benevolent',
      tier: '隐藏神话结局',
      title: '厚道循环大亨',
      beat: '99.6%',
      color: '#FFD15C',
      badgeBg: '#7A4608',
      unlockHint: '总营业额≥55000、口碑≥80、良心≥80、归还传家旧匣且完成≥2条暗线',
      summary: '你以一两不短的良心秤起家，帮老机电师扛旧机床、揭穿黑心同行水秤、原物归还林阿婆传家旧匣！如今宏图循环产业大厦巍然矗立，财富与德行双双封神！'
    },
    {
      id: 'industrial_tycoon',
      tier: '巅峰霸业结局',
      title: '再生资源巨擘',
      beat: '97.4%',
      color: '#FF9E57',
      badgeBg: '#5C2C14',
      unlockHint: '总营业额≥48000 或建成5阶宏图循环产业大厦',
      summary: '短短25天，你凭精准金属大盘嗅觉与果断扩张，把巷口三轮摊一路干成千吨级循环产业大楼，稳坐全城废金属定价权头把交椅！'
    },
    {
      id: 'craft_master',
      tier: '行家匠心结局',
      title: '火眼鉴宝宗师',
      beat: '92.8%',
      color: '#34D3A9',
      badgeBg: '#124A3C',
      unlockHint: '拆出≥4件老物件且识破≥2次骗局（或获郑师傅真传）且营业额≥18000',
      summary: '铜包铝逃不过你的强磁锉刀，老宅旧匣在你手里屡屡开出传世珍品！全城行家都尊称你一声“废品堆里的火眼宗师”！'
    },
    {
      id: 'shrewd_merchant',
      tier: '铁腕商枭结局',
      title: '铁腕金属大鳄',
      beat: '88.5%',
      color: '#C78BFF',
      badgeBg: '#3D1E5E',
      unlockHint: '总营业额≥22000 但良心度<48（精明逐利、走灰道翻身）',
      summary: '你算盘打得噼啪响，账面银元堆成山，连刀疤强都甘拜下风。只是午夜数银元时，偶尔也会想起那个曾被转卖的旧木匣与街坊欲言又止的眼神。'
    },
    {
      id: 'honest_boss',
      tier: '烟火稳健结局',
      title: '街坊口碑掌柜',
      beat: '76.2%',
      color: '#64C4FF',
      badgeBg: '#183C5C',
      unlockHint: '口碑≥68 且稳健完赛25天',
      summary: '虽尚未冲上顶级产业大厦，但你站里秤准人厚道，十里八乡卖铜卖纸箱只认你家门牌！小日子红火踏实，二刷更有望问鼎厚道大亨！'
    },
    {
      id: 'rookie_survivor',
      tier: '草根磨砺结局',
      title: '巷口收荒硬汉',
      beat: '54.0%',
      color: '#C9B29B',
      badgeBg: '#3D3125',
      unlockHint: '完成25天收荒历练',
      summary: '二十五天风吹日晒让你彻底摸透了铜铝行情与防骗套路！留住图鉴和秘笈再开一局，低吸高抛守好暗线人情，下一次必起循环高楼！'
    }
  ];

  function countCompletedArcs(flags) {
    flags = flags || {};
    var c = 0;
    if (flags.master_resolved || flags.master_legacy) c++;
    if (flags.rival_defeated || flags.rival_takeover) c++;
    if (flags.box_returned || flags.box_blessing || flags.heirloom_legend) c++;
    return c;
  }

  function evaluateEnding(state) {
    var flags = state.storyFlags || {};
    var turnover = state.totalTurnover || 0;
    var rep = state.reputation || 0;
    var cons = state.conscience || 0;
    var tierLv = (state.tierIndex || 0) + 1;
    var rares = state.raresFoundCount || 0;
    var frauds = state.fraudBustedCount || 0;
    var arcsDone = countCompletedArcs(flags);

    // 1. 隐藏神话结局：厚道循环大亨
    if (
      turnover >= 55000 &&
      rep >= 80 &&
      cons >= 80 &&
      flags.box_returned &&
      (flags.heirloom_legend || arcsDone >= 2)
    ) {
      return ENDINGS[0];
    }

    // 2. 铁腕金属大鳄（高财富但低良心，优先于普通巨擘以彰显多维因果）
    if (turnover >= 22000 && cons < 48) {
      return ENDINGS[3];
    }

    // 3. 再生资源巨擘
    if (turnover >= 48000 || tierLv >= 5) {
      return ENDINGS[1];
    }

    // 4. 火眼鉴宝宗师
    if (turnover >= 18000 && rares >= 4 && (frauds >= 2 || flags.master_taught)) {
      return ENDINGS[2];
    }

    // 5. 街坊口碑掌柜
    if (rep >= 68 || turnover >= 12000) {
      return ENDINGS[4];
    }

    // 6. 巷口收荒硬汉
    return ENDINGS[5];
  }

  function buildArcRecap(flags) {
    flags = flags || {};
    var lines = [];

    // 暗线 1：郑师傅
    if (flags.master_legacy) {
      lines.push({ label: '老厂郑师傅', status: '圆满', color: '#FFD15C', text: '免费帮搬机床 → 获特种合金绝技 → 签下工业区定点回收' });
    } else if (flags.master_taught) {
      lines.push({ label: '老厂郑师傅', status: '授艺', color: '#34C7A2', text: '习得辨合金与拆机绝活，防骗识破大涨' });
    } else {
      lines.push({ label: '老厂郑师傅', status: '擦肩', color: '#9FB5CE', text: '当初按规收搬运费，错失老厂核心铜料大单' });
    }

    // 暗线 2：刀疤强
    if (flags.rival_takeover) {
      lines.push({ label: '黑心刀疤强', status: '逆袭', color: '#FFD15C', text: '拒同流合污 → 揪出注水纸板铁证 → 反杀拿下园区独家并接盘' });
    } else if (flags.rival_defeated) {
      lines.push({ label: '黑心刀疤强', status: '胜出', color: '#34C7A2', text: '亮证力压黑心同行，夺得工业园独家回收权' });
    } else if (flags.rival_colluded) {
      lines.push({ label: '黑心刀疤强', status: '灰道', color: '#C78BFF', text: '曾妥协压价分利，毁誉参半险些坠入圈套' });
    } else {
      lines.push({ label: '黑心刀疤强', status: '拉锯', color: '#9FB5CE', text: '守住底线没被套牢，与同行形成对峙' });
    }

    // 暗线 3：林阿婆旧匣
    if (flags.heirloom_legend) {
      lines.push({ label: '传家老樟匣', status: '神话', color: '#FFD15C', text: '拒卖原物归还 → 免押入驻产业园 → 挂牌诚信示范站' });
    } else if (flags.box_returned) {
      lines.push({ label: '传家老樟匣', status: '厚道', color: '#34C7A2', text: '妥善留存并归还林阿婆家书证件，赢尽人心' });
    } else if (flags.box_sold_away) {
      lines.push({ label: '传家老樟匣', status: '转卖', color: '#FF7A63', text: '高价转卖古玩贩子，林阿婆含泪离去错失贵人' });
    } else {
      lines.push({ label: '传家老樟匣', status: '未遇', color: '#9FB5CE', text: '尚待二刷触发老宅传家旧匣厚道线' });
    }

    return lines;
  }

  AIGCUtils.ScrapEndingsData = {
    ENDINGS: ENDINGS,
    evaluateEnding: evaluateEnding,
    buildArcRecap: buildArcRecap,
    countCompletedArcs: countCompletedArcs
  };
})();
