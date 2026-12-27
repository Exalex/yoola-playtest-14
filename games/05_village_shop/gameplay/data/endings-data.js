(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 6 个差异化结局 + 专属称号（多维判定：总营业额 × 口碑 × 良心 × 暗线完成度 × 店铺阶位，含二刷隐藏神话结局）
  var ENDINGS = [
    {
      id: 'ending_mythic',
      rank: 'SSR · 隐藏神话',
      name: '时代温情首富',
      title: '九零乡土商业传奇',
      badge: '十里八乡传奇掌柜',
      accent: '#FFD447',
      bgTop: '#7A2018',
      bgBot: '#2D0D09',
      beat: 99,
      isHidden: true,
      summary: '你把村口铁皮小亭做成县城连锁大超市，既守住了满柜鲜货，又把七彩玻璃弹珠和泛黄赊账本摆进镇史馆——钱袋滚圆，全村都念你的好！',
      unlockHint: '总营业额≥28000、口碑≥82、良心≥78 且达成≥2条回旋镖暗线（或二刷且3条暗线全达成）'
    },
    {
      id: 'ending_tycoon',
      rank: 'S · 商业大亨',
      name: '县城连锁大掌柜',
      title: '十里八乡百货大亨',
      badge: '五阶超市大掌柜',
      accent: '#FFB830',
      bgTop: '#8A4B08',
      bgBot: '#381E04',
      beat: 95,
      isHidden: false,
      summary: '精准踩中每一次发工资、寒假与小年行情，从村口铁皮亭一路杀进县城黄金地段，鎏金拱门灯火通明，成了全县最能干的民营大掌柜！',
      unlockHint: '总营业额≥24000 或 店铺跃升至五阶县城连锁大超市'
    },
    {
      id: 'ending_saint',
      rank: 'S · 仁商口碑',
      name: '村口活雷锋掌柜',
      title: '暖心烟火老掌柜',
      badge: '全村金口碑',
      accent: '#4DD091',
      bgTop: '#16523C',
      bgBot: '#0B2A1E',
      beat: 92,
      isHidden: false,
      summary: '也许账上数字不是县里最大，但除夕夜排成长队还账送腊肉的乡亲证明了一切：你守着一盏暖黄灯泡，暖了整个村子二十五个日夜。',
      unlockHint: '口碑≥80、良心≥75 且触发暗线三除夕赊账本温暖反转'
    },
    {
      id: 'ending_breakthrough',
      rank: 'A · 逆袭突围',
      name: '供销逆袭领头雁',
      title: '乡镇百货风云人',
      badge: '击退连锁巨头',
      accent: '#5DB7FF',
      bgTop: '#1C486E',
      bgBot: '#0D2338',
      beat: 85,
      isHidden: false,
      summary: '面对镇上折扣超市卡货围剿毫不怯阵，靠代收快递、送货上门与乡土情怀绝地反击，成了十里八乡交口称赞的供销社带头人！',
      unlockHint: '总营业额≥11000 且完成暗线二击退折扣超市，或达成四阶乡镇供销社'
    },
    {
      id: 'ending_steady',
      rank: 'B · 实干红火',
      name: '勤劳致富红火店',
      title: '村口红火当家人',
      badge: '勤劳致富掌柜',
      accent: '#FF8C42',
      bgTop: '#7A3820',
      bgBot: '#36180D',
      beat: 72,
      isHidden: false,
      summary: '二十五天起早贪黑盘货算账，虽没惊天动地，但青砖小卖部越做越红火，年货满满当当，一家老小过上了热腾腾的肥年！',
      unlockHint: '总营业额≥4200 顺利过完25天'
    },
    {
      id: 'ending_starter',
      rank: 'C · 初心起步',
      name: '村口守灯小摊主',
      title: '怀旧小亭守灯人',
      badge: '初心起步掌柜',
      accent: '#D8B98A',
      bgTop: '#4A3A2E',
      bgBot: '#241B15',
      beat: 52,
      isHidden: false,
      summary: '第一年开店交了些学费，也摸透了赶大集、放寒假和赊账本的门道。带着已解锁的掌柜秘方和图鉴，来年开春再战必成大器！',
      unlockHint: '完成25天经营的基础保底结局'
    }
  ];

  function countCompletedArcs(flags) {
    if (!flags) return 0;
    var n = 0;
    if (flags.arc1_complete || flags.stone_factory_deal) n++;
    if (flags.arc2_complete || flags.supermarket_win) n++;
    if (flags.arc3_complete) n++;
    return n;
  }

  function evaluateEnding(st, saveData) {
    var rev = st.totalRevenue || 0;
    var rep = st.reputation || 0;
    var con = st.conscience || 0;
    var tierLv = st.tier ? st.tier.level : 1;
    var flags = st.storyFlags || {};
    var arcsDone = countCompletedArcs(flags);
    var runCount = (saveData && saveData.runCount) ? saveData.runCount : 1;

    // 1. 隐藏神话结局（资产 + 口碑 + 良心 + 暗线多维封神，或二刷满暗线）
    if (
      (rev >= 28000 && rep >= 82 && con >= 78 && arcsDone >= 2) ||
      (runCount >= 2 && arcsDone >= 3 && rev >= 18000 && rep >= 80)
    ) {
      return ENDINGS[0];
    }
    // 2. 商业大亨结局
    if (rev >= 24000 || tierLv >= 5) {
      return ENDINGS[1];
    }
    // 3. 仁商口碑结局
    if (rep >= 80 && con >= 75 && flags.arc3_complete) {
      return ENDINGS[2];
    }
    // 4. 逆袭突围结局
    if ((rev >= 11000 && (flags.arc2_complete || flags.supermarket_win)) || tierLv >= 4) {
      return ENDINGS[3];
    }
    // 5. 实干红火结局
    if (rev >= 4200 || tierLv >= 2) {
      return ENDINGS[4];
    }
    // 6. 初心起步结局
    return ENDINGS[5];
  }

  function buildArcRecap(flags) {
    var f = flags || {};
    var lines = [];
    if (f.arc1_complete) {
      lines.push({ ok: true, text: '小石头线：送辣条拨长途 → 父母办厂定点采购 + 赠七彩弹珠 ✓' });
    } else if (f.stone_factory_deal) {
      lines.push({ ok: true, text: '小石头线：半包辣条结善缘 → 赢得全厂福利定点采购 ✓' });
    } else {
      lines.push({ ok: false, text: '小石头线：未结善缘，服装厂福利单花落别家' });
    }

    if (f.arc2_complete) {
      lines.push({ ok: true, text: '商战线：免费代收+送货上门 → 逆转折扣超市握手联营 ✓' });
    } else if (f.supermarket_win) {
      lines.push({ ok: true, text: '商战线：靠情怀与便民服务击退折扣超市围剿 ✓' });
    } else {
      lines.push({ ok: false, text: '商战线：艰难守摊，未能反制镇上折扣超市' });
    }

    if (f.arc3_complete) {
      lines.push({ ok: true, text: '赊账本线：识老赖、帮厚道人 → 除夕夜乡亲排队双倍还账 ✓' });
    } else {
      lines.push({ ok: false, text: '赊账本线：铁面拒赊账本空白，少了几分除夕烟火气' });
    }
    return lines;
  }

  AIGCUtils.EndingsData = {
    ENDINGS: ENDINGS,
    countCompletedArcs: countCompletedArcs,
    evaluateEnding: evaluateEnding,
    buildArcRecap: buildArcRecap
  };
})();
