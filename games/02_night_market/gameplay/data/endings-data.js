/* Night Market Endings Data: 6 Multi-Dimensional Endings (Assets x Reputation x Conscience x StoryFlags x NG+) */
(function () {
  var NM = window.NM = window.NM || {};
  NM.DATA = NM.DATA || {};

  NM.DATA.ENDINGS = [
    {
      id: 'end_myth_godfather',
      rarity: '神话隐藏结局',
      title: '不夜城烟火教父',
      badgeColor: '#FFD166',
      summary: '二周目王者归来！你不仅盘下整条黄金步行街，更让小满的直播、摊主自治与家人的笑容同频绽放，成为整座城市夜晚最耀眼的精神图腾！',
      hint: '二周目及以上，5阶步行街 + 口碑≥85 + 良心≥80 + 三大暗线全圆满'
    },
    {
      id: 'end_legend_owner',
      rarity: '真结局 · SSR',
      title: '黄金步行街传奇总掌柜',
      badgeColor: '#FF6B2C',
      summary: '25夜从一辆折叠铁板三轮车逆袭盘下整条步行街！你靠精准风口眼光与扎实口碑赢下经营权竞标，灯火不熄，江湖留名。',
      hint: '累计营业额≥75,000（5阶）且口碑≥70、良心≥60'
    },
    {
      id: 'end_warm_partner',
      rarity: '人文结局 · SR',
      title: '全城最暖烟火合伙人',
      badgeColor: '#2EE59D',
      summary: '你不曾为追逐暴利丢掉初心——雨夜借出的充电宝换来百万流量，团结的摊主与热泪盈眶的家人，让你活成了整条夜市最温暖的传奇。',
      hint: '口碑≥80、良心≥75 且达成学妹引流或摊主领袖/家人和解'
    },
    {
      id: 'end_iron_tycoon',
      rarity: '枭雄结局 · SR',
      title: '夜市铁腕资本大亨',
      badgeColor: '#B56BFF',
      summary: '你精通高溢价与快周转，在风雨商战里赚得盆满钵满；只是深夜独坐步行街霓虹下，昔日并肩的小摊主们却少了那声热络的招呼。',
      hint: '累计营业额≥38,000 但良心度<50'
    },
    {
      id: 'end_neon_rising',
      rarity: '逆袭结局 · R',
      title: '霓虹潮摊新贵老板',
      badgeColor: '#2CE8F5',
      summary: '告别写字楼内耗，你在25夜里打造出全城排队的星光潮摊！账单清零、口碑过硬，这只是你商业版图的第一站。',
      hint: '累计营业额≥14,000（达到3阶及以上）'
    },
    {
      id: 'end_street_dreamer',
      rarity: '淬炼结局 · N',
      title: '街头不屈烟火追梦人',
      badgeColor: '#FFA866',
      summary: '25夜历经寒流、暴雨与商战淬炼，虽离盘下整条街还差一步，但你已摸透整套夜市门道——带上解锁的秘方图鉴，下局定能封神！',
      hint: '完成25夜夜市征程'
    }
  ];

  NM.DATA.evaluateEnding = function (state, meta) {
    var rev = state.totalRevenue || 0;
    var rep = state.reputation || 50;
    var con = state.conscience || 50;
    var flags = state.storyFlags || {};
    var runs = (meta && meta.completedRuns) || 0;
    var unlockedEnds = (meta && meta.unlockedEndings && meta.unlockedEndings.length) || 0;

    var allArcsGood = !!(flags.xuemei_viral && flags.won_street_bid && flags.family_proud);

    if ((runs >= 1 || unlockedEnds >= 2) && rev >= 75000 && rep >= 85 && con >= 80 && allArcsGood) {
      return NM.DATA.ENDINGS[0];
    }
    if (rev >= 75000 && rep >= 70 && con >= 60) {
      return NM.DATA.ENDINGS[1];
    }
    if (rep >= 80 && con >= 75 && (flags.xuemei_viral || flags.union_leader || flags.family_proud)) {
      return NM.DATA.ENDINGS[2];
    }
    if (rev >= 38000 && con < 50) {
      return NM.DATA.ENDINGS[3];
    }
    if (rev >= 14000) {
      return NM.DATA.ENDINGS[4];
    }
    return NM.DATA.ENDINGS[5];
  };

  NM.DATA.buildStoryRecaps = function (flags) {
    flags = flags || {};
    var recaps = [];
    if (flags.xuemei_viral) {
      recaps.push('【学妹线】雨夜借电结善缘，百万粉达人林小满免费全网引流');
    } else if (flags.xuemei_collab) {
      recaps.push('【学妹线】与摄影学妹林小满联手拍爆款，收获同城高人气');
    } else if (flags.xuemei_helped) {
      recaps.push('【学妹线】雨夜借电结下善缘，学妹林小满成为忠实探店好友');
    } else {
      recaps.push('【学妹线】错失摄影学妹结缘，全凭自身硬实力抢回客流');
    }

    if (flags.won_street_bid && flags.union_leader) {
      recaps.push('【二房东线】团结摊主赶走二房东，凭联名背书竞标盘下整街');
    } else if (flags.won_street_bid) {
      recaps.push('【二房东线】独立筹资硬核竞标，亲手拿稳步行街经营权');
    } else if (flags.landlord_deal) {
      recaps.push('【二房东线】曾与二房东利益妥协，快步扩张但失了街坊人心');
    } else {
      recaps.push('【二房东线】灵活游击避开二房东压榨，轻资产稳住精品摊');
    }

    if (flags.family_proud && flags.debt_cleared) {
      recaps.push('【初心线】全额还清辞职账单，母亲深夜排队含泪点赞和解');
    } else if (flags.family_proud) {
      recaps.push('【初心线】母亲悄悄现身步行街，看到你眼里有光终于放心');
    } else if (flags.debt_cleared) {
      recaps.push('【初心线】硬核流水提前还清周转账单，彻底告别焦虑');
    } else {
      recaps.push('【初心线】辞职背水一战咬牙前行，用烟火气闯出新路');
    }
    return recaps;
  };
})();
