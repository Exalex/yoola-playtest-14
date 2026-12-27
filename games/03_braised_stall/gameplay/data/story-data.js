(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // ── 9 位人物程序化情绪头像档案 ─────────────────────────────────────────────
  var CHARACTERS = {
    self: { name: '卤摊掌勺', role: '店主', skin: '#F2C5A0', hair: '#2D1B12', outfit: '#B8391E', accessory: 'bandana' },
    herbalist: { name: '陈老掌柜', role: '隐世中药铺', skin: '#E9C3A3', hair: '#DCD6CE', outfit: '#2F5E56', accessory: 'glasses_beard' },
    chain_mgr: { name: '赵经理', role: '快卤连锁', skin: '#F0C8A8', hair: '#1E1A18', outfit: '#384664', accessory: 'tie_glasses' },
    auntie: { name: '隔壁王婶', role: '热心街坊', skin: '#F4C9A8', hair: '#3B2820', outfit: '#C25A34', accessory: 'bun' },
    driver: { name: '代驾阿强', role: '夜宵铁粉', skin: '#E6B991', hair: '#231C18', outfit: '#2B6E94', accessory: 'cap' },
    inspector: { name: '周督导', role: '市监巡查', skin: '#EFC6A3', hair: '#222228', outfit: '#284B7A', accessory: 'badge_cap' },
    vip: { name: '宴席李总', role: '大客户', skin: '#F1C7A2', hair: '#2A221E', outfit: '#7B341E', accessory: 'gold_glasses' },
    blogger: { name: '探店阿林', role: '美食达人', skin: '#F5CEAF', hair: '#4A2B18', outfit: '#D47B24', accessory: 'beret' },
    butcher: { name: '肉行老赵', role: '批发档口', skin: '#E0AE88', hair: '#2B221E', outfit: '#5E3D2E', accessory: 'apron' }
  };

  // ── 3 条跨天回旋镖深度暗线（共 11 幕，由真实 storyFlags 驱动） ──────────────
  // 暗线 1：隐世中药铺老掌柜（Day 3 -> Day 7 -> Day 12 -> Day 22）
  // 暗线 2：加盟连锁品牌低价围剿（Day 6 -> Day 10生死考联动 -> Day 16 -> Day 21）
  // 暗线 3：老汤锅意外打翻危机（Day 8 -> Day 17 -> Day 23）
  var ARCS_META = [
    {
      id: 'herbalist',
      name: '暗线一 · 隐世中药铺老掌柜',
      shortName: '中药铺老掌柜',
      desc: '请教香料君臣佐使，破除老汤 4.2x 香度瓶颈',
      completeFlag: 'herbalist_complete'
    },
    {
      id: 'chain',
      name: '暗线二 · 连锁低价围剿战',
      shortName: '连锁低价围剿',
      desc: '迎战十元鸭脖倾销，以真材实料与伴手礼反杀',
      completeFlag: 'chain_won'
    },
    {
      id: 'pot_crisis',
      name: '暗线三 · 雨夜老汤翻锅险',
      shortName: '雨夜护锅众筹',
      desc: '平日积攒街坊人情，第17天雨夜危难中绝境翻身',
      completeFlag: 'pot_saved_community'
    }
  ];

  function getStoryNodeForDay(day, flags, state) {
    flags = flags || {};

    // ── 暗线 1 · 第 1 幕（Day 3） ──────────────────────────────────────────
    if (day === 3) {
      return {
        arcId: 'herbalist',
        act: 1,
        badge: '回旋镖暗线① · 第1幕',
        title: '隐世中药铺老掌柜上门品卤',
        speaker: 'herbalist',
        mood: 'warm',
        body: '老街深处同仁堂的陈老掌柜拄拐来买半斤卤藕，抿了一口微微摇头：「小老板，你这锅八角太烈压住了桂皮草果，缺了君臣佐使的章法，日后香度必卡在 4.2x 瓶颈。」',
        choices: [
          {
            text: '立刻搬凳奉上热茶，买一包好料诚心请教「君臣佐使」配比',
            tags: ['资金-80', '精力-12', '口碑+8', '埋下深厚人情'],
            effect: { funds: -80, stamina: -12, reputation: 8, conscience: 10, setFlag: { herbalist_respect: true, arc1_act1: 'respect' } },
            result: '陈掌柜眼中一亮，手绘了一张「君定骨、臣透肉、佐化浊、使封香」的口诀纸条，临走嘱咐过几日再来试汤！'
          },
          {
            text: '笑着打哈哈：「卖个路边卤菜哪讲究那些，能走量就行」',
            tags: ['资金+35', '精力+4', '错失指点'],
            effect: { funds: 35, stamina: 4, setFlag: { herbalist_snub: true, arc1_act1: 'snub' } },
            result: '陈掌柜叹了口气摇摇头转身离去，暗中埋下了日后老汤卡瓶颈的隐患。'
          }
        ]
      };
    }

    // ── 暗线 2 · 第 1 幕（Day 6） ──────────────────────────────────────────
    if (day === 6) {
      return {
        arcId: 'chain',
        act: 1,
        badge: '回旋镖暗线② · 第1幕',
        title: '连锁品牌招商经理上门踩点挖方',
        speaker: 'chain_mgr',
        mood: 'sly',
        body: '西装革履的「快卤连锁」赵经理晃到摊前，掏出一张支票轻笑：「开价 800 银元买你这锅老汤配方。不卖？过几天我们在你隔壁开十元一斤鸭脖店，看你撑几天！」',
        choices: [
          {
            text: '当场拍案拒绝：「老汤是手艺人的命，一文不卖！」',
            tags: ['口碑+10', '良心+12', '正面迎战'],
            effect: { reputation: 10, conscience: 12, setFlag: { chain_refused: true, arc2_act1: 'refused' } },
            result: '围观街坊齐声叫好！赵经理冷哼一声撂下狠话：「第 10 天见真章！」'
          },
          {
            text: '假意泡茶周旋，不动声色套出对手第 10 天开业定价与主打单品',
            tags: ['精力-12', '口碑+4', '埋下关键情报'],
            effect: { stamina: -12, reputation: 4, conscience: 4, setFlag: { chain_intel: true, arc2_act1: 'intel' } },
            result: '套出绝密内幕：对手只靠赔本鸭脖引流，压根不做高端卤猪蹄与卤牛肉！第 10 天围剿战将解锁破局奇招！'
          }
        ]
      };
    }

    // ── 暗线 1 · 第 2 幕（Day 7）回旋镖呼应 ─────────────────────────────────
    if (day === 7) {
      if (flags.herbalist_respect) {
        return {
          arcId: 'herbalist',
          act: 2,
          badge: '回旋镖暗线① · 第2幕（因果兑现）',
          title: '药铺学徒送来陈年白芷与防酸秘录',
          speaker: 'herbalist',
          mood: 'happy',
          body: '【第3天诚心请教回旋镖触发！】陈老掌柜派药童提着一包三年阴干川白芷赶来：「师父夸你踏实肯学，送你这包去腥白芷，再附一张梅雨防酸撇沫法！」',
          choices: [
            {
              text: '欣喜收下回赠两份秘制猪蹄，按秘录调理老汤',
              tags: ['鲜度+28', '香度+0.25x', '口碑+8', '暗线推进'],
              effect: { brothHealth: 28, bonusAroma: 0.25, reputation: 8, conscience: 6, setFlag: { herbalist_stage2: true } },
              result: '陈年白芷入汤刹那异味尽消！老汤透出清雅药香，第 12 天还有更大机缘等着你！'
            }
          ]
        };
      }
      return {
        arcId: 'herbalist',
        act: 2,
        badge: '回旋镖暗线① · 第2幕（因果反噬）',
        title: '香料市场偶遇陈掌柜帮别家挑料',
        speaker: 'herbalist',
        mood: 'worried',
        body: '【第3天敷衍回旋镖触发！】你在药材行撞见陈老掌柜正指点别家卤店挑桂皮，自家老汤近两日总觉燥苦压不住腥味。',
        choices: [
          {
            text: '红着脸拎上两份卤牛肉上前赔礼，恳请掌柜再给一次机会',
            tags: ['资金-220', '精力-12', '挽回暗线'],
            effect: { funds: -220, stamina: -12, conscience: 8, setFlag: { herbalist_respect: true, herbalist_stage2: true, arc1_act1: 'redeemed' } },
            result: '陈掌柜见你知错肯低头，微微颔首收下赔礼，约你第 12 天带头汤去药铺细看。'
          },
          {
            text: '拉不下脸面，自己买包普通混料回去摸索',
            tags: ['资金-90', '鲜度-8'],
            effect: { funds: -90, brothHealth: -8 },
            result: '错失挽回良机，老汤隐隐撞向 4.2x 香度天花板……'
          }
        ]
      };
    }

    // ── 暗线 3 · 第 1 幕（Day 8） ──────────────────────────────────────────
    if (day === 8) {
      return {
        arcId: 'pot_crisis',
        act: 1,
        badge: '回旋镖暗线③ · 第1幕',
        title: '冷雨夜的最后一勺热卤汤',
        speaker: 'driver',
        mood: 'warm',
        body: '深夜冷雨淅沥，平时常来照顾生意的隔壁王婶和三位浑身湿透的代驾小哥缩在棚边，问能不能讨半碗热卤汤泡泡馒头暖暖胃。',
        choices: [
          {
            text: '掀锅每人舀满一大碗浓老汤，再送颗卤蛋建起「老街熟客群」',
            tags: ['资金-45', '精力-8', '口碑+12', '良心+15', '种下救命人情'],
            effect: { funds: -45, stamina: -8, reputation: 12, conscience: 15, setFlag: { regulars_bond: true, arc3_act1: 'bonded' } },
            result: '暖雾腾起，王婶和代驾小哥感动坏了：「老板你这么厚道，以后摊上有事喊一声，全街帮你顶着！」'
          },
          {
            text: '照章每碗收 15 银元，早点收摊回去睡个好觉',
            tags: ['资金+60', '精力+10', '错失人情'],
            effect: { funds: 60, revenue: 60, stamina: 10, setFlag: { regulars_bond: false, arc3_act1: 'cold' } },
            result: '多挣了六十银元，可雨夜里少了那份滚烫的街坊羁绊。'
          }
        ]
      };
    }

    // ── 暗线 1 · 第 3 幕（Day 12）高潮破瓶颈 ────────────────────────────────
    if (day === 12) {
      if (flags.herbalist_respect) {
        return {
          arcId: 'herbalist',
          act: 3,
          badge: '回旋镖暗线① · 第3幕（绝版传承！）',
          title: '陈老掌柜亲赠《古方桂皮草果君臣引》',
          speaker: 'herbalist',
          mood: 'proud',
          body: '【第3天诚心求教终极回旋镖！】陈老掌柜亲临摊前，见你十余日守正不掺假，郑重交出压箱底的绝版手抄方《古方桂皮草果君臣引》：「此方能破 4.2x 老汤死结，直通 6.0x 百年醇境！」',
          choices: [
            {
              text: '郑重行礼拜谢，当场按古方投料破除老汤瓶颈！',
              tags: ['香度上限解锁至6.0x', '香度+0.55x', '老汤年份+5', '解锁古方图鉴'],
              effect: { bonusAroma: 0.55, addYears: 5, reputation: 12, conscience: 10, setFlag: { herbalist_formula: true, herbalist_complete: true } },
              result: '轰然一声醇香爆开！老汤色如琥珀流金，香度上限彻底突破至 6.0x，满街路人驻足惊叹！'
            }
          ]
        };
      }
      return {
        arcId: 'herbalist',
        act: 3,
        badge: '回旋镖暗线① · 第3幕（瓶颈困局）',
        title: '老汤撞上 4.2x 香度死胡同',
        speaker: 'self',
        mood: 'worried',
        body: '【第3天错失指点反噬！】连加几味贵价香料，老汤却越熬越杂、香度死死卡在 4.2x 难进半步，这才想起陈老掌柜当初说过的君臣失衡！',
        choices: [
          {
            text: '花大价钱买齐药材通宵试锅十二次，硬生生自己摸出破局法',
            tags: ['资金-680', '精力-24', '强破上限至6.0x'],
            effect: { funds: -680, stamina: -24, bonusAroma: 0.20, setFlag: { herbalist_formula: true, self_breakthrough: true } },
            result: '熬红双眼烧掉近七百银元，总算靠自己摸索出一丝平衡门道，打破了香度死锁！'
          },
          {
            text: '暂且按兵不动，靠现有 4.2x 老汤稳健经营',
            tags: ['精力+8', '上限维持4.2x'],
            effect: { stamina: 8 },
            result: '保住了手里银元，只是离传说中的 6.0x 百年老汤仍隔着一层窗户纸。'
          }
        ]
      };
    }

    // ── 暗线 2 · 第 3 幕（Day 16）连锁翻车回旋镖 ─────────────────────────────
    if (day === 16) {
      var won = flags.chain_counter === 'quality' || flags.chain_counter === 'masterstroke';
      if (won) {
        return {
          arcId: 'chain',
          act: 3,
          badge: '回旋镖暗线② · 第3幕（全街大反转！）',
          title: '十元连锁鸭脖翻车！全街食客回流排爆你家摊',
          speaker: 'blogger',
          mood: 'happy',
          body: '【第10天真材实料破局回旋镖！】隔壁低价连锁被食客扒出全用廉价冻肉和复合香精，今天门可罗雀；你家门口排起三十米长龙，街坊喊着「还是你家老汤实在」！',
          choices: [
            {
              text: '趁势推出「老客回流感恩满减 + 伴手礼买二送藕片」，锁死全街人气！',
              tags: ['资金+1050', '口碑+16', '暗线二完胜'],
              effect: { funds: 1050, revenue: 1050, reputation: 16, conscience: 8, spawnBurst: true, setFlag: { chain_won: true } },
              result: '单日爆收过千银元！你用真手艺彻底击溃了低价倾销战！'
            }
          ]
        };
      }
      return {
        arcId: 'chain',
        act: 3,
        badge: '回旋镖暗线② · 第3幕（苦战余波）',
        title: '连锁品牌虽翻车，但价格战后元气待复',
        speaker: 'self',
        mood: 'worried',
        body: '隔壁低价连锁因品质翻车惨淡收场，但你第 10 天跟着降价拼杀，导致不少新客只认便宜价，调回原价时客流略有阻力。',
        choices: [
          {
            text: '连送三天现捞热试吃，重新立起「高质老卤」标杆',
            tags: ['资金-150', '精力-14', '口碑+10', '暗线二收复'],
            effect: { funds: -150, stamina: -14, reputation: 10, setFlag: { chain_won: true } },
            result: '一番苦功终于让老客重新认回品质价值，稳住了局势！'
          }
        ]
      };
    }

    // ── 暗线 3 · 第 2 幕（Day 17）暴雨夜老汤翻锅惊魂危机！ ──────────────────
    if (day === 17) {
      var savedByCommunity = !!(flags.regulars_bond && (state && state.reputation >= 58));
      if (savedByCommunity) {
        return {
          arcId: 'pot_crisis',
          act: 2,
          badge: '回旋镖暗线③ · 第2幕（泪目神逆转！）',
          title: '暴雨冲塌棚脚！熟客与代驾小哥飞身保住百年母汤',
          speaker: 'auntie',
          mood: 'happy',
          body: '【第8天寒夜送汤回旋镖爆发！】特大暴雨冲松铁架，滚烫老汤大锅眼看侧翻！千钧一发之际，代驾阿强和王婶冲进雨里死死扶住锅耳保下大半核心母汤，更在社区连夜发起「老汤重启预购卡」众筹挺你！',
          choices: [
            {
              text: '眼眶发热接过街坊众筹款，重铸双层加固炉架，立誓回馈全街！',
              tags: ['资金+1200', '口碑+18', '香度+0.35x', '暗线三完胜'],
              effect: { funds: 1200, revenue: 1200, reputation: 18, conscience: 12, bonusAroma: 0.35, brothHealth: 30, setFlag: { pot_saved_community: true } },
              result: '风雨见人心！经此一役，「风雨同舟老汤」传遍全城，你的声誉直接跃升顶峰！'
            }
          ]
        };
      }
      return {
        arcId: 'pot_crisis',
        act: 2,
        badge: '回旋镖暗线③ · 第2幕（惊魂危难）',
        title: '暴雨夜支架倾倒！老汤锅打翻泼洒大半',
        speaker: 'self',
        mood: 'angry',
        body: '特大暴雨冲塌棚脚，四周无人援手，你孤身扑上去也只抢回不到三分之一锅底母汤！半锅心血顺着雨水流进下水道，损失惨重！',
        choices: [
          {
            text: '咬牙动用应急银元连夜买筒骨香料，靠残存母汤重新熬起',
            tags: ['资金-460', '精力-22', '鲜度-25', '香度-0.40x'],
            effect: { funds: -460, stamina: -22, brothHealth: -25, bonusAroma: -0.40, setFlag: { pot_crisis_survived: true } },
            result: '熬到天亮终于保住老汤不断根，暗暗发誓以后一定把街坊人情和铁架都打牢！'
          }
        ]
      };
    }

    // ── 暗线 2 · 第 4 幕（Day 21）收官扩店 ──────────────────────────────────
    if (day === 21 && flags.chain_won) {
      return {
        arcId: 'chain',
        act: 4,
        badge: '回旋镖暗线② · 终幕收官',
        title: '连锁品牌灰溜溜退租，黄金隔壁铺面低价转让',
        speaker: 'chain_mgr',
        mood: 'worried',
        body: '曾经不可一世的赵经理灰头土脸地摘下霓虹灯牌，房东第一时间跑来问你：愿不愿意底价盘下隔壁这半间当「老卤真空伴手礼专柜」？',
        choices: [
          {
            text: '果断盘下打通门面，礼盒与堂食双翼齐飞！',
            tags: ['资金-500', '口碑+12', '全品售价永久+12%'],
            effect: { funds: -500, reputation: 12, setFlag: { expanded_annex: true } },
            result: '两间门面贯通，气派十足！路过客人都忍不住进来捎两盒伴手礼！'
          },
          {
            text: '保持轻资产稳健银元，专注手头这一锅精品',
            tags: ['精力+15', '口碑+5'],
            effect: { stamina: 15, reputation: 5 },
            result: '手握充沛银元，轻装冲刺最后四天！'
          }
        ]
      };
    }

    // ── 暗线 1 · 第 4 幕（Day 22）终局回声 ──────────────────────────────────
    if (day === 22 && flags.herbalist_complete) {
      return {
        arcId: 'herbalist',
        act: 4,
        badge: '回旋镖暗线① · 终幕回声',
        title: '陈老掌柜携食药同源名家登门品鉴背书',
        speaker: 'herbalist',
        mood: 'proud',
        body: '陈老掌柜带着几位中医养生学会的老友专程来贺喜，连赞你这锅老汤「温而不燥、久卤愈醇」，主动为第 25 天全城评比联名举荐！',
        choices: [
          {
            text: '敬上头锅琥珀酱牛肉，铭记师恩传承古法',
            tags: ['资金+680', '口碑+14', '良心+10', '香度+0.20x'],
            effect: { funds: 680, revenue: 680, reputation: 14, conscience: 10, bonusAroma: 0.20 },
            result: '老名家亲笔题字挂上店堂，你的百年老汤有了真正的非遗底蕴！'
          }
        ]
      };
    }

    // ── 暗线 3 · 第 3 幕（Day 23）众筹熟客团终局力挺 ─────────────────────────
    if (day === 23 && flags.pot_saved_community) {
      return {
        arcId: 'pot_crisis',
        act: 3,
        badge: '回旋镖暗线③ · 终幕余韵',
        title: '「老汤守护团」自发包圆全街应援大单',
        speaker: 'driver',
        mood: 'happy',
        body: '当年雨夜受过你恩惠的代驾车队和王婶街坊群组成百人「老汤守护团」，今天集体下了一笔 1600 银元的应援拼盘大单，助你冲刺第 25 天终局榜首！',
        choices: [
          {
            text: '满怀热泪加量不加价，把最好的卤味端给最亲的街坊！',
            tags: ['资金+1600', '口碑+12', '良心+10', '开启神话结局资格'],
            effect: { funds: 1600, revenue: 1600, reputation: 12, conscience: 10, setFlag: { mythic_ready: true } },
            result: '烟火人间最贵不过人心！你已集齐冲击隐藏神话结局的全部因果！'
          }
        ]
      };
    }

    return null;
  }

  AIGCUtils.StoryData = {
    CHARACTERS: CHARACTERS,
    ARCS_META: ARCS_META,
    getStoryNodeForDay: getStoryNodeForDay
  };
})();
