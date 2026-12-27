(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 6大差异化多维结局（绝不只看资金，结合总营业额、口碑、良心度、暗线完成度多维判定）
  var ENDINGS = [
    {
      id: 'ten_mile_legend',
      rarity: 'SSR',
      title: '十里红妆传奇 · 县城百宴总舵主',
      badge: '隐藏神话结局',
      color: '#FFD875',
      summary: '二十五天风雪兼程，你既打破了霸道酒店的垄断黑幕，又以一颗赤诚红娘之心化解彩礼心结、托举返乡小情侣圆梦。腊月廿五鸣锣声起，十里红妆绵延全县，你的名字成了方圆百里最响亮的喜事金招牌！',
      beatPct: 99.6
    },
    {
      id: 'wedding_tycoon',
      rarity: 'SR',
      title: '国潮喜宴大王 · 百城婚庆连锁',
      badge: '商业巅峰结局',
      color: '#F4A63A',
      summary: '你精准拿捏每一个黄道吉日的档期溢价，从红绸三轮摊一路做到重檐喜宴大礼堂。八大碗流水席与国潮花车红遍全城，邻县同行纷纷上门求加盟，真正白手起家打下县城婚庆半壁江山！',
      beatPct: 93.8
    },
    {
      id: 'golden_matchmaker',
      rarity: 'SR',
      title: '口碑封神红娘 · 万家灯火见证人',
      badge: '仁义口碑结局',
      color: '#289A72',
      summary: '虽然你从不漫天要价，但全县媒婆与乡亲都把你当亲人。每逢年节喜糖喜蛋塞满门厅，金字锦旗挂满整面墙——在县城熟人社会里，这份沉甸甸的好口碑比金山银山更值钱！',
      beatPct: 88.4
    },
    {
      id: 'ruthless_mogul',
      rarity: 'R',
      title: '红顶婚庆枭雄 · 争议档期霸主',
      badge: '争议枭雄结局',
      color: '#E85C7A',
      summary: '你的账本确实厚得吓人，黄道吉日的档期溢价被你吃干抹净。只是偶尔缩水食材、冷对穷亲戚的风声也在街坊间悄悄流传——下一次重开，或许可以试试兼顾体面与人心。',
      beatPct: 76.2
    },
    {
      id: 'steady_steward',
      rarity: 'N',
      title: '县城体面大总管 · 岁岁喜事稳当',
      badge: '稳健立业结局',
      color: '#6BB8FF',
      summary: '二十五天腊月旺季平稳度过，虽然错过了几波百桌豪门大考的泼天行情，但班底安稳、门面红火、小有盈余。摸透黄历吉日与冷链节奏后，来年再冲十里红妆传奇！',
      beatPct: 62.5
    },
    {
      id: 'ledger_shortfall',
      rarity: 'N',
      title: '账本亏空收摊 · 来年重振旗鼓',
      badge: '重整旗鼓结局',
      color: '#B59B9D',
      summary: '淡季养班底吃紧、鲜货隔夜损耗加上突发状况让人手忙脚乱，这一季没能顶住腊月硬仗。不过全部喜宴图鉴与行当成就已为你留存，摸清吉日规律再战一局，定能逆风翻盘！',
      beatPct: 35.0
    }
  ];

  // 8大喜宴名场面图鉴（随游玩过程真实解锁，跨局持久保存）
  var CODEX_SCENES = [
    { id: 'scene_first_gong', name: '鸣锣开张急单', tag: '首单喜兆', icon: '🧧', desc: '开局15秒内火速接下村东头吉时急单，敲响腊月第一声喜锣。' },
    { id: 'scene_eight_bowls', name: '热气八大碗流水席', tag: '乡厨绝活', icon: '🍲', desc: '安排流水席大厨掌勺，端出油亮梅菜扣肉与酥肉丸子压阵全场。' },
    { id: 'scene_suona_bird', name: '唢呐百鸟朝凤', tag: '非遗气场', icon: '🎺', desc: '特吉黄道日配齐唢呐乐队，喜乐震天让十里八村闻声喝彩。' },
    { id: 'scene_red_fleet', name: '国潮红绸迎亲阵', tag: '排面拉满', icon: '🚘', desc: '集齐红绸婚车队承接县城体面花车宴，迎亲长龙回头率拉满。' },
    { id: 'scene_rescue_god', name: '临危救场定乾坤', tag: '微操封神', icon: '⚡', desc: '婚礼现场单场连续化解多起突发闹婚/断电危机，零失误收满打赏。' },
    { id: 'scene_couple_viral', name: '暖心村宴同城爆火', tag: '暗线一因果', icon: '💐', desc: '帮扶返乡小情侣办出感人村宴，触发20对新人抢单大回旋镖。' },
    { id: 'scene_break_monopoly', name: '乡村美学反杀垄断', tag: '暗线二因果', icon: '🏮', desc: '面对皇冠婚庆封杀毫不低头，自建美学流水席与网红花车逆袭翻盘。' },
    { id: 'scene_harmony_tea', name: '和气致祥敬茶礼', tag: '暗线三因果', icon: '🍵', desc: '迎亲前夜高情商化解彩礼悔婚风波，获全县媒婆送来金字锦旗。' }
  ];

  // 12项跨局持久行当成就
  var ACHIEVEMENTS = [
    { id: 'ach_first_order', name: '开门红大总管', desc: '完成首场喜宴顺利进账' },
    { id: 'ach_combo_3', name: '救火神手', desc: '单场婚礼连击化解3次以上突发危机' },
    { id: 'ach_tier_3', name: '自建大棚掌柜', desc: '店铺跃升至T3乡村美学流水席大棚' },
    { id: 'ach_tier_5', name: '十里红妆总殿主', desc: '店铺跃升至最高阶T5十里红妆总殿' },
    { id: 'ach_peak_day', name: '黄道溢价猎手', desc: '在特吉黄道日单日进账突破4000元' },
    { id: 'ach_arc1', name: '同城爆火善果', desc: '完成暗线一返乡小情侣完整回旋镖' },
    { id: 'ach_arc2', name: '破局县城霸主', desc: '完成暗线二反杀霸道皇冠婚庆' },
    { id: 'ach_arc3', name: '金牌红娘金匾', desc: '完成暗线三化解彩礼危机获赠锦旗' },
    { id: 'ach_boss_all', name: '五考全胜铁掌柜', desc: '平安闯过全部五重生死大考' },
    { id: 'ach_rep_90', name: '金字招牌九十分', desc: '县城金字口碑达到90以上' },
    { id: 'ach_upgrade_max', name: '硬核婚庆工坊', desc: '累计完成6次以上班底工坊升级' },
    { id: 'ach_ssr_ending', name: '百宴传奇二刷达人', desc: '达成隐藏SSR【十里红妆传奇】结局' }
  ];

  function resolveEnding(st) {
    var turnover = st.totalTurnover || 0;
    var rep = st.reputation || 0;
    var con = st.conscience || 0;
    var flags = st.storyFlags || {};
    var completedArcs = (flags.arc1_complete ? 1 : 0) + (flags.arc2_complete ? 1 : 0) + (flags.arc3_complete ? 1 : 0);

    // 隐藏 SSR：十里红妆传奇
    if (turnover >= 55000 && rep >= 85 && con >= 68 && (flags.betrothal_healed || completedArcs >= 2)) {
      return ENDINGS[0];
    }
    // 商业巅峰：国潮喜宴大王
    if (turnover >= 48000 && rep >= 60 && st.shopTier >= 4) {
      return ENDINGS[1];
    }
    // 口碑封神红娘
    if (rep >= 82 && con >= 65 && turnover >= 24000) {
      return ENDINGS[2];
    }
    // 争议枭雄
    if (turnover >= 32000 && (rep < 60 || con < 45)) {
      return ENDINGS[3];
    }
    // 稳健大总管
    if (turnover >= 12000) {
      return ENDINGS[4];
    }
    // 账本亏空收摊
    return ENDINGS[5];
  }

  AIGCUtils.EndingsData = {
    ENDINGS: ENDINGS,
    CODEX_SCENES: CODEX_SCENES,
    ACHIEVEMENTS: ACHIEVEMENTS,
    resolveEnding: resolveEnding
  };
})();
