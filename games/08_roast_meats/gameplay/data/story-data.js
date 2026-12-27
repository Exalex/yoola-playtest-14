(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // =========================================================================
  // 3 Multi-Day Boomerang Story Arcs (12 Acts Total) driven by real storyFlags
  //   Arc 1: 挑剔退休老厨神陈伯 (D2 -> D6 -> D11 -> D22)
  //   Arc 2: 前东家酒楼挖角与断供 (D4 -> D8 -> D13 -> D18)
  //   Arc 3: 称心如秤 · 诚信守底线 (D7 -> D14 -> D19 -> D24)
  // =========================================================================
  var STORY_ARCS = [
    // ── ARC 1: 老厨神陈伯 (4 Acts) ──
    {
      id: 'arc1_d2_chen_test',
      arcId: 'arc_chen',
      arcName: '暗线一 · 老厨神陈伯',
      act: 1,
      day: 2,
      charId: 'chen_bo',
      emotion: 'strict',
      title: '退休老厨神刁难试刀',
      getVariant: function () {
        return {
          desc: '白发老伯敲着玻璃柜冷冷点单：“听讲你刀法准？给我斩一两八分半肥瘦梅头叉烧，差半分我转身就走！”街坊低声提醒，这是当年广州酒家退休的烧腊泰斗陈伯！',
          choices: [
            {
              label: '虚心请教刀工并奉上一盅老卤汁',
              preview: '资金↓50 / 精力↓6 / 口碑↑6 / 埋下师徒缘',
              effects: { cash: -50, energy: -6, reputation: 6, conscience: 5 },
              setFlags: { chen_respect: true, chen_met: true },
              arcSummary: '第2天虚心敬重老厨神陈伯，埋下传艺机缘',
              resultText: '陈伯抿一口卤汁眼神一亮：“刀稳心不浮，年轻人有点意思，改日我再来瞧你。”'
            },
            {
              label: '硬气回怼“一视同仁按市价斩”',
              preview: '资金↑130 / 口碑↑1 / 埋下嫌隙',
              effects: { cash: 130, reputation: 1, energy: -2 },
              setFlags: { chen_cold: true, chen_met: true },
              arcSummary: '第2天硬气回怼陈伯，险些错过老厨神指点',
              resultText: '陈伯哼了一声甩袖离去：“年轻人脾气倒比炉火还冲！”'
            }
          ]
        };
      }
    },
    {
      id: 'arc1_d6_chen_rain',
      arcId: 'arc_chen',
      arcName: '暗线一 · 老厨神陈伯',
      act: 2,
      day: 6,
      charId: 'chen_bo',
      emotion: 'strict',
      title: '雨夜回旋镖 · 老厨神再访',
      getVariant: function (flags) {
        if (flags.chen_respect) {
          return {
            emotion: 'happy',
            desc: '收档细雨濛濛，陈伯撑伞站在骑楼下，见你还在擦砧板便开口点拨：“你烤鹅风干差半个钟，麦芽糖多半勺就易黑皮！可愿随我连夜改炉试一窑？”',
            choices: [
              {
                label: '彻夜守炉向陈伯讨教上皮火候',
                preview: '精力↓14 / 鲜度↑18 / 口碑↑9 / 通过考验',
                effects: { energy: -14, freshness: 18, reputation: 9, conscience: 5 },
                setFlags: { chen_trial_pass: true },
                arcSummary: '第6天雨夜诚恳随陈伯守炉改火候，通过师徒考验',
                resultText: '陈伯拍案赞叹：“孺子可教！再过几日，老头子把压箱底的宝贝传给你！”'
              },
              {
                label: '婉言谢绝怕耽误明日早市开档',
                preview: '精力↑10 / 口碑↑2',
                effects: { energy: 10, reputation: 2 },
                setFlags: { chen_trial_skip: true },
                arcSummary: '第6天婉拒雨夜守炉，错失陈伯深度指点',
                resultText: '陈伯轻轻叹气收伞离去：“守艺之人，最忌舍不得熬夜。”'
              }
            ]
          };
        }
        return {
          emotion: 'angry',
          desc: '第2天被你怼走的陈伯带了几位老街坊路过明档，摇着头评点你烤鹅皮色偏暗，引得路人纷纷驻足观望！',
          choices: [
            {
              label: '放下身段诚恳奉茶赔礼请教火候',
              preview: '资金↓120 / 精力↓12 / 口碑↑6 / 挽回师徒缘',
              effects: { cash: -120, energy: -12, reputation: 6, conscience: 8 },
              setFlags: { chen_trial_pass: true, chen_respect: true },
              arcSummary: '第6天诚恳赔礼重获陈伯认可，化嫌隙为师徒情',
              resultText: '陈伯见你知错肯学，脸色缓和下来：“算你肯低头，风干和浙醋比例听好了！”'
            },
            {
              label: '各做各生意不理老前辈数落',
              preview: '资金↑80 / 口碑↓6 / 彻底失缘',
              effects: { cash: 80, reputation: -6 },
              setFlags: { chen_lost: true },
              arcSummary: '第6天无视陈伯忠告，彻底错失祖传脆皮秘方',
              resultText: '老街坊跟着陈伯散去，你暗暗决定靠自己硬闯。'
            }
          ]
        };
      }
    },
    {
      id: 'arc1_d11_chen_secret',
      arcId: 'arc_chen',
      arcName: '暗线一 · 老厨神陈伯',
      act: 3,
      day: 11,
      charId: 'chen_bo',
      emotion: 'happy',
      title: '回旋镖兑现 · 荔枝木脆皮秘方',
      getVariant: function (flags) {
        if (flags.chen_trial_pass) {
          return {
            emotion: 'happy',
            desc: '陈伯郑重递来一本泛黄手抄本：“这是我守了四十年的【祖传荔枝木脆皮水秘方】，三醋一糖配玫瑰露！从今日起，你档口的烧鹅叉烧便是全城独一份！”',
            choices: [
              {
                label: '拜谢收下秘方并立誓绝不偷工减料',
                preview: '全品永久单价+30% / 口碑↑14 / 解锁秘方图鉴',
                effects: { reputation: 14, conscience: 10, freshness: 20 },
                setFlags: { chen_secret_recipe: true },
                codex: 'codex_chen_recipe',
                arcSummary: '第11天获赠陈伯【祖传荔枝木脆皮水秘方】，全品永久+30%！',
                resultText: '秘方一出手，鹅皮薄如蝉翼金红透亮，整条街为之轰动！'
              },
              {
                label: '敬奉束脩拜师金并请陈伯挂名顾问',
                preview: '资金↓220 / 全品永久单价+30% / 口碑↑18',
                effects: { cash: -220, reputation: 18, conscience: 12, freshness: 25 },
                setFlags: { chen_secret_recipe: true, chen_advisor: true },
                codex: 'codex_chen_recipe',
                arcSummary: '第11天行拜师礼迎陈伯任顾问，秘方加身名震全城！',
                resultText: '陈伯笑得合不拢嘴，亲手替你把第一炉秘制烧鹅挂上明档！'
              }
            ]
          };
        }
        return {
          emotion: 'worried',
          desc: '听说陈伯已将祖传脆皮秘方另传别家，对方新推脆皮烧鹅风头正劲。你只得另寻提香之道稳住客流。',
          choices: [
            {
              label: '花钱买市面高阶脆皮料反复试烤',
              preview: '资金↓260 / 精力↓10 / 口碑↑4',
              effects: { cash: -260, energy: -10, reputation: 4 },
              arcSummary: '第11天未能获得陈伯秘方，自费摸索市面脆皮料应对',
              resultText: '虽不及祖传秘方惊艳，但凭扎实刀工依然守住了一批熟客。'
            },
            {
              label: '专攻高性价比街坊叉烧饭避其锋芒',
              preview: '资金↑120 / 口碑↑1 / 精力↑6',
              effects: { cash: 120, reputation: 1, energy: 6 },
              arcSummary: '第11天错过秘方，转走实惠街坊路线稳步求存',
              resultText: '避开高端烧鹅锋芒，档口依旧细水长流。'
            }
          ]
        };
      }
    },
    {
      id: 'arc1_d22_chen_banquet',
      arcId: 'arc_chen',
      arcName: '暗线一 · 老厨神陈伯',
      act: 4,
      day: 22,
      charId: 'chen_bo',
      emotion: 'happy',
      title: '羊城泰斗团登门站台',
      getVariant: function (flags) {
        if (flags.chen_secret_recipe) {
          return {
            emotion: 'happy',
            desc: '陈伯竟请来羊城三位餐饮老泰斗齐聚你门前！老泰斗尝罢荔枝木脆皮烧鹅连声赞叹，当场赠你手书金匾“岭南一刀香”！',
            choices: [
              {
                label: '高悬金匾并宴请老前辈品鉴全席',
                preview: '资金↑880 / 口碑↑16 / 良心↑8 / 奠定御膳格调',
                effects: { cash: 880, reputation: 16, conscience: 8, energy: -8 },
                setFlags: { chen_master_endorsed: true },
                arcSummary: '第22天陈伯携粤菜泰斗团赠匾站台，奠定宗师地位',
                resultText: '全城老饕奔走相告，你已成广式烧腊新一代扛鼎人物！'
              },
              {
                label: '谦辞虚名将金匾收入后堂时刻自省',
                preview: '资金↑520 / 口碑↑12 / 良心↑14',
                effects: { cash: 520, reputation: 12, conscience: 14 },
                setFlags: { chen_master_endorsed: true },
                arcSummary: '第22天谦逊接匾赢得泰斗盛赞，声望登峰造极',
                resultText: '陈伯欣慰点头：“成大器而不骄，这招牌能传百年！”'
              }
            ]
          };
        }
        return {
          emotion: 'strict',
          desc: '陈伯带泰斗团路过你门前，远远望了一眼明档，感慨若当初虚心学艺，如今本可更进一步。',
          choices: [
            {
              label: '送上现斩招牌叉烧以手艺致敬前辈',
              preview: '鲜度↓8 / 口碑↑5 / 良心↑5',
              effects: { freshness: -8, reputation: 5, conscience: 5 },
              arcSummary: '第22天虽无秘方加持，仍以扎实刀工赢得前辈颔首',
              resultText: '陈伯尝完微微颔首：“刀法倒真练出来了。”'
            },
            {
              label: '专注招呼自家排队客人不多寒暄',
              preview: '资金↑220 / 精力↑6',
              effects: { cash: 220, energy: 6 },
              arcSummary: '第22天各走其道，专注自身档口营收',
              resultText: '埋头实干，账面又多一笔稳妥入账。'
            }
          ]
        };
      }
    },

    // ── ARC 2: 前东家酒楼挖角与断供 (4 Acts) ──
    {
      id: 'arc2_d4_rival_scout',
      arcId: 'arc_rival',
      arcName: '暗线二 · 前东家商战',
      act: 1,
      day: 4,
      charId: 'biao_ge',
      emotion: 'smug',
      title: '前东家领班上门刺探',
      getVariant: function () {
        return {
          desc: '你离开金龙大酒楼单干后生意渐旺，前领班彪哥叼着牙签溜达过来冷笑：“就凭这破骑楼小档，也敢抢我们金龙的熟客？看你能撑几天！”',
          choices: [
            {
              label: '笑而不语当场露一手毫厘精准刀法',
              preview: '口碑↑7 / 良心↑4 / 保持警惕',
              effects: { reputation: 7, conscience: 4, energy: -4 },
              setFlags: { rival_alert: true },
              arcSummary: '第4天以神级刀法震慑前东家彪哥，早早留神商战',
              resultText: '彪哥脸色一沉转身离去，暗中记恨在心。'
            },
            {
              label: '趁机喊话前酒楼老熟客来此享八折',
              preview: '资金↑180 / 口碑↑2 / 激怒前东家',
              effects: { cash: 180, reputation: 2 },
              setFlags: { rival_hostile: true },
              arcSummary: '第4天公开抢客彻底激怒前东家金龙酒楼',
              resultText: '拉来不少旧客，但也让前老板对你动了封杀念头。'
            }
          ]
        };
      }
    },
    {
      id: 'arc2_d8_poach_blockade',
      arcId: 'arc_rival',
      arcName: '暗线二 · 前东家商战',
      act: 2,
      day: 8,
      charId: 'biao_ge',
      emotion: 'angry',
      title: '前东家挖角学徒并断供冻鹅！',
      getVariant: function (flags) {
        var extra = flags.rival_hostile ? '前老板怒火中烧，' : '前老板眼红你生意日隆，';
        return {
          desc: extra + '今早双管齐下：高薪把你手把手教出来的斩料学徒阿仔挖走，还联合冻品行老板封杀你的冻鹅渠道！冷柜眼看就要见底！',
          choices: [
            {
              label: '亲自连轴顶岗秀刀法，托人寻清远散养黑棕鹅基地',
              preview: '精力↓18 / 资金↓160 / 口碑↑8 / 埋下反杀线',
              effects: { energy: -18, cash: -160, reputation: 8, conscience: 6 },
              setFlags: { goose_farm_search: true },
              arcSummary: '第8天遭挖角断供，毅然顶岗并寻访乡下散养黑棕鹅基地',
              resultText: '你挥刀如风一人顶俩，老街坊拍手助威！同时打听到清远山脚有散养黑棕鹅！'
            },
            {
              label: '咬牙向二道贩子高价收冻鹅先苟住',
              preview: '资金↓320 / 鲜度↓12 / 陷入被动',
              effects: { cash: -320, freshness: -12, reputation: -3 },
              setFlags: { rival_compromise: true },
              arcSummary: '第8天向断供妥协高价拿冻鹅，暂时度过但受制于人',
              resultText: '勉强没断档，但利润被二道贩子抽走大半，鹅肉也偏柴。'
            }
          ]
        };
      }
    },
    {
      id: 'arc2_d13_black_goose_farm',
      arcId: 'arc_rival',
      arcName: '暗线二 · 前东家商战',
      act: 3,
      day: 13,
      charId: 'goose_uncle',
      emotion: 'happy',
      title: '回旋镖反杀 · 散养黑棕鹅基地',
      getVariant: function (flags) {
        if (flags.goose_farm_search) {
          return {
            emotion: 'happy',
            desc: '你凌晨奔波百里寻访清远山脚，梁叔正愁优质散养黑棕鹅被大酒楼压价！尝了你现调的卤汁后，梁叔拍胸脯愿签独家直供：比冻鹅还鲜嫩，成本直降三成！',
            choices: [
              {
                label: '当场签下独家鲜鹅协议反杀前东家',
                preview: '资金↓220 / 鲜度↑45 / 口碑↑14 / 解锁黑棕鹅直供',
                effects: { cash: -220, freshness: 45, reputation: 14, conscience: 8 },
                setFlags: { black_goose_contract: true },
                codex: 'codex_black_goose',
                arcSummary: '第13天签下清远黑棕鹅基地直供，彻底反杀前东家断供！',
                resultText: '次日鲜宰黑棕鹅上炉，金红爆汁碾压金龙酒楼冻鹅，整城食客倒戈而来！'
              },
              {
                label: '先订半月鲜鹅试销稳扎稳打',
                preview: '资金↓120 / 鲜度↑32 / 口碑↑10 / 解锁黑棕鹅直供',
                effects: { cash: -120, freshness: 32, reputation: 10, conscience: 5 },
                setFlags: { black_goose_contract: true },
                codex: 'codex_black_goose',
                arcSummary: '第13天成功对接黑棕鹅直供，化断供危机为品质王牌！',
                resultText: '鲜鹅一上柜便被抢空，前东家封杀彻底沦为笑话！'
              }
            ]
          };
        }
        return {
          emotion: 'angry',
          charId: 'biao_ge',
          desc: '你之前向二道贩子拿货的消息传回金龙酒楼，彪哥得意洋洋又串通中间商抬价两成，逼你关张！',
          choices: [
            {
              label: '痛定思痛停拿高价冻鹅改找乡下散户收鲜货',
              preview: '资金↓240 / 精力↓14 / 鲜度↑22 / 口碑↑6',
              effects: { cash: -240, energy: -14, freshness: 22, reputation: 6 },
              setFlags: { black_goose_contract: true },
              codex: 'codex_black_goose',
              arcSummary: '第13天被迫醒悟摆脱中间商，曲折打通乡下鲜鹅货源',
              resultText: '虽多花了不少冤枉钱，总算彻底挣脱前东家的渠道锁喉！'
            },
            {
              label: '继续忍痛吃进高价冻鹅保住营业',
              preview: '资金↓340 / 鲜度↑10 / 口碑↓4',
              effects: { cash: -340, freshness: 10, reputation: -4 },
              arcSummary: '第13天持续受制于冻鹅溢价，商战落入下风',
              resultText: '荷包大出血，心里憋着一股翻盘的火气。'
            }
          ]
        };
      }
    },
    {
      id: 'arc2_d18_apprentice_return',
      arcId: 'arc_rival',
      arcName: '暗线二 · 前东家商战',
      act: 4,
      day: 18,
      charId: 'a_zai',
      emotion: 'worried',
      title: '学徒阿仔愧疚归来',
      getVariant: function (flags) {
        var winLine = flags.black_goose_contract
          ? '金龙酒楼用劣质冻鹅被客骂惨，生意腰斩。被挖走的学徒阿仔低着头回到你门前：“师父，那边只教偷工减料不教真手艺，我错了，愿降薪回来打下手！”'
          : '学徒阿仔在金龙酒楼受尽彪哥挤兑，偷偷溜回你门前诉苦，希望能重新跟在你身边学刀法。';
        return {
          desc: winLine,
          choices: [
            {
              label: '宽容收留重振师徒班底',
              preview: '精力↑28 / 口碑↑10 / 良心↑10',
              effects: { energy: 28, reputation: 10, conscience: 10 },
              setFlags: { apprentice_returned: true },
              arcSummary: '第18天大度收留回头学徒阿仔，前东家商战大获全胜',
              resultText: '阿仔含泪磕头重拾斩骨刀，替你分担半数备货，干劲冲天！'
            },
            {
              label: '公事公办凭刀工试工三个月',
              preview: '资金↑260 / 精力↑14 / 口碑↑5',
              effects: { cash: 260, energy: 14, reputation: 5, conscience: 3 },
              setFlags: { apprentice_returned: true },
              arcSummary: '第18天立规矩收编阿仔，师徒恩怨尘埃落定',
              resultText: '阿仔规规矩矩从洗炉磨刀做起，铺子井然有序。'
            }
          ]
        };
      }
    },

    // ── ARC 3: 称心如秤 · 诚信守底线 (4 Acts) ──
    {
      id: 'arc3_d7_lead_scale',
      arcId: 'arc_honesty',
      arcName: '暗线三 · 称心如秤',
      act: 1,
      day: 7,
      charId: 'a_fa',
      emotion: 'smug',
      title: '黑市“加铅压秤盘”试探',
      getVariant: function () {
        return {
          desc: '打烊后，黑市秤贩阿发鬼鬼祟祟递来一只动过手脚的电子秤托盘：“每单悄悄多跳一钱半，客根本吃不出来，一个月白多半套房首付！”',
          choices: [
            {
              label: '当场把鬼秤拍出门外立足秤规矩',
              preview: '口碑↑8 / 良心↑20 / 埋下金字招牌线',
              effects: { reputation: 8, conscience: 20 },
              setFlags: { honesty_path: true },
              arcSummary: '第7天当场拒收加铅鬼秤，坚守足秤第一关',
              resultText: '恰好被晚归街坊撞见，竖着大拇指把你的正直传遍巷尾！'
            },
            {
              label: '先收进抽屉压箱底权当观望',
              preview: '资金↑220 / 良心↓15 / 埋下隐患',
              effects: { cash: 220, conscience: -15, reputation: -2 },
              setFlags: { tempted_scale: true },
              arcSummary: '第7天收下黑市托盘动摇底线，埋下隐患',
              resultText: '虽然还没全用上，但盯着抽屉里的托盘心里总不踏实。'
            }
          ]
        };
      }
    },
    {
      id: 'arc3_d14_eight_liang_scale',
      arcId: 'arc_honesty',
      arcName: '暗线三 · 称心如秤',
      act: 2,
      day: 14,
      charId: 'a_fa',
      emotion: 'smug',
      title: '致命诱惑 · 八两秤与注水鹅',
      getVariant: function (flags) {
        var lead = flags.tempted_scale
          ? '阿发见你上次没轰他走，今日直接拉来整套“八两秤+注水增重鹅”渠道，拍胸脯说干一月抵一年！'
          : '阿发仍不死心，拉来同行密谋：“如今鹅价飞涨，大家都在暗用八两秤配注水增重，你一个人傻傻足秤吃大亏！”';
        return {
          desc: lead,
          choices: [
            {
              label: '严词拒绝并挂出“缺一两赔十两”公平秤！',
              preview: '资金↓180 / 口碑↑16 / 良心↑30 / 铸就金字招牌',
              effects: { cash: -180, reputation: 16, conscience: 30 },
              setFlags: { honest_gold_sign: true, dark_scale_used: false },
              codex: 'codex_honest_scale',
              arcSummary: '第14天怒拒八两秤与注水鹅，悬赏“缺一两赔十两”立金字招牌！',
              resultText: '明档前摆上公开复秤台，老街坊拍红巴掌，全城口碑炸裂！'
            },
            {
              label: '暗中掺半捞一笔偏门暴利',
              preview: '资金↑1180 / 口碑↓10 / 良心↓45 / 埋下致命回旋镖',
              effects: { cash: 1180, reputation: -10, conscience: -45 },
              setFlags: { dark_scale_used: true, honest_gold_sign: false },
              arcSummary: '第14天暗用八两秤与注水鹅牟暴利，埋下口碑爆雷危机！',
              resultText: '钱匣瞬间鼓胀得合不拢盖，可你总不敢直视老街坊的眼睛……'
            }
          ]
        };
      }
    },
    {
      id: 'arc3_d19_tv_inspection',
      arcId: 'arc_honesty',
      arcName: '暗线三 · 称心如秤',
      act: 3,
      day: 19,
      charId: 'critic_lin',
      emotion: 'strict',
      title: '终极回旋镖 · 电视台暗访复秤！',
      getVariant: function (flags) {
        if (flags.dark_scale_used) {
          return {
            emotion: 'angry',
            desc: '《民生直击》记者带着标准砝码突击暗访！当场从刚斩的烧鹅复秤——竟少了整整四钱，切口还渗水！直播镜头怼到脸上，全场哗然！',
            choices: [
              {
                label: '当众认错缴罚款砸毁鬼秤赔付顾客',
                preview: '资金↓980 / 口碑↓26 / 良心↑10 / 惨痛教训',
                effects: { cash: -980, reputation: -26, conscience: 10, energy: -14 },
                setFlags: { tv_exposed: true },
                arcSummary: '第19天遭电视台暗访抓包缺斤少两，巨额罚款口碑重创！',
                resultText: '一天之内从顶流跌入谷底，八两秤的报应来得比想象更快！'
              },
              {
                label: '狡辩推卸给学徒导致舆论彻底炸锅',
                preview: '资金↓1350 / 口碑↓38 / 良心↓20',
                effects: { cash: -1350, reputation: -38, conscience: -20, energy: -10 },
                setFlags: { tv_exposed: true },
                arcSummary: '第19天暗访曝光且拒不认错，全城抵制声名扫地！',
                resultText: '报道登顶全城热榜，门前瞬间冷清如冰窖。'
              }
            ]
          };
        }
        return {
          emotion: 'happy',
          desc: '《民生直击》记者带着标准砝码暗访全城十家烧腊铺，轮到你这里随手抽检三份斩料——复秤读数竟然分毫不差，甚至多出半分卤汁份量！',
          choices: [
            {
              label: '对着镜头展示公平秤与荔枝木明炉',
              preview: '资金↑820 / 口碑↑18 / 良心↑12 / 全城热赞',
              effects: { cash: 820, reputation: 18, conscience: 12 },
              setFlags: { tv_praised: true },
              codex: 'codex_honest_scale',
              arcSummary: '第19天电视台暗访复秤分毫不差，喜提“全城最良心明档”热赞！',
              resultText: '节目一播出，整条骑楼被慕名而来的市民围得水泄不通！'
            },
            {
              label: '低调收下表扬信给排队市民免费加卤蛋',
              preview: '资金↑480 / 口碑↑22 / 良心↑18',
              effects: { cash: 480, reputation: 22, conscience: 18 },
              setFlags: { tv_praised: true },
              codex: 'codex_honest_scale',
              arcSummary: '第19天复秤封神且回馈街坊，铸就不朽诚信金字招牌！',
              resultText: '“称心如秤”四个大字成了你铺子最响亮的金字招牌！'
            }
          ]
        };
      }
    },
    {
      id: 'arc3_d24_street_banner',
      arcId: 'arc_honesty',
      arcName: '暗线三 · 称心如秤',
      act: 4,
      day: 24,
      charId: 'aunt_mei',
      emotion: 'happy',
      title: '收官前夜 · 人心即秤',
      getVariant: function (flags) {
        if (flags.tv_exposed || flags.dark_scale_used) {
          return {
            emotion: 'worried',
            desc: '开业前夜冷风穿巷，曾经热闹的骑楼鲜有熟客停步。只有七姑远远叹了一句：“手艺本来顶好，可惜心偏了一寸。”',
            choices: [
              {
                label: '彻夜静坐自省立誓来日重修商德',
                preview: '精力↑15 / 良心↑10 / 口碑↑4',
                effects: { energy: 15, conscience: 10, reputation: 4 },
                arcSummary: '第24天门前冷落，深刻体会失信之痛',
                resultText: '虽然结局难挽，但心里记牢了“称心如秤”四个字。'
              },
              {
                label: '清点剩余货款准备咬牙收官',
                preview: '资金↑200 / 精力↑6',
                effects: { cash: 200, energy: 6 },
                arcSummary: '第24天清点余财，孤影迎终局',
                resultText: '账上还有数字，只是少了一整条街的烟火人情。'
              }
            ]
          };
        }
        return {
          emotion: 'happy',
          desc: '开业前夜，十多位老街坊敲锣打鼓抬来一面红绒金字锦旗——“称心如秤 · 一刀见人心”！整条骑楼齐声喊你老板！',
          choices: [
            {
              label: '热泪盈眶接下锦旗邀全街共饮糖水',
              preview: '资金↓180 / 口碑↑16 / 精力↑25 / 良心↑15',
              effects: { cash: -180, reputation: 16, energy: 25, conscience: 15 },
              setFlags: { street_banner_won: true },
              arcSummary: '第24天获全街老坊合赠“称心如秤”锦旗，民心所向！',
              resultText: '这一刻比赚多少钱都痛快，明天终局开业底气十足！'
            },
            {
              label: '将锦旗挂在明档正中宣布明日全场回馈',
              preview: '资金↑420 / 口碑↑14 / 良心↑10',
              effects: { cash: 420, reputation: 14, conscience: 10 },
              setFlags: { street_banner_won: true },
              arcSummary: '第24天高挂街坊锦旗，全城聚焦次日酒楼盛启！',
              resultText: '订单瞬间爆满至明晚，一刀黄金铺真正立住了！'
            }
          ]
        };
      }
    }
  ];

  // =========================================================================
  // 5 Milestone Life-or-Death Exams (Every 5 Days: D5 / D10 / D15 / D20 / D25)
  // =========================================================================
  var BOSS_EXAMS = {
    exam_d5: {
      id: 'exam_d5',
      day: 5,
      title: '第5天生死考 · 骑楼档口续租',
      subtitle: '包租婆七姑收租验档',
      charId: 'landlady',
      emotion: 'strict',
      desc: '开档第五天，七姑摇着蒲扇来收第一期骑楼档口费 ¥420！交足租金稳拿黄金转角铺位，若资金吃紧也可凭好口碑赊账周转。',
      checkPass: function (st) { return st.cash >= 420; },
      passReqText: '需流动资金 ≥ ¥420',
      choices: [
        {
          id: 'pay_full',
          label: '爽快缴清 ¥420 续租黄金转角位',
          requireCheck: true,
          preview: '资金↓420 / 口碑↑8 / 精力↑10 / 考评过关',
          effects: { cash: -420, reputation: 8, energy: 10, conscience: 5 },
          pass: true,
          resultText: '七姑眉开眼笑免了水电押金，黄金转角位客流大涨！'
        },
        {
          id: 'fallback_installment',
          label: '押炉具口碑担保分期周转（兜底）',
          requireCheck: false,
          preview: '资金归半 / 精力↓12 / 口碑↓4 / 咬牙续命',
          effects: { cashPercent: -0.45, energy: -12, reputation: -4 },
          pass: false,
          resultText: '七姑看在街坊情面宽限半月，你咬紧牙关誓要后发制人！'
        }
      ]
    },
    exam_d10: {
      id: 'exam_d10',
      day: 10,
      title: '第10天生死考 · 前东家断供围剿',
      subtitle: '金龙酒楼联手冻品行施压',
      charId: 'biao_ge',
      emotion: 'angry',
      desc: '前东家断供进入白热化！今日午市外排满熟客，能否顶住原料封杀与挖角风波，全看你手头口碑、资金与抗压底气！',
      checkPass: function (st) { return st.reputation >= 55 || st.cash >= 950 || !!st.storyFlags.goose_farm_search; },
      passReqText: '需口碑≥55 或 资金≥¥950 或 已寻黑棕鹅线',
      choices: [
        {
          id: 'break_blockade',
          label: '凭硬核口碑与现烤刀工正面破围！',
          requireCheck: true,
          preview: '资金↑520 / 口碑↑12 / 鲜度↑18 / 突围成功',
          effects: { cash: 520, reputation: 12, freshness: 18, energy: -10 },
          pass: true,
          resultText: '熟客们力挺你的手艺，前东家的封杀围剿彻底落空！'
        },
        {
          id: 'fallback_survive',
          label: '忍痛减量限售保住核心老客（兜底）',
          requireCheck: false,
          preview: '资金↓220 / 精力↓15 / 口碑↓5 / 艰难撑过',
          effects: { cash: -220, energy: -15, reputation: -5, freshness: 12 },
          pass: false,
          resultText: '虽然元气受损，但灶火未熄，熬过黑夜便是黎明！'
        }
      ]
    },
    exam_d15: {
      id: 'exam_d15',
      day: 15,
      title: '第15天生死考 · 羊城美食评委暗访',
      subtitle: '权威食评榜星级大考',
      charId: 'critic_lin',
      emotion: 'strict',
      desc: '羊城权威食评人林先生隐姓埋名连点三道烧腊：验脆皮火候、验一刀精准斤两、更验足秤口碑！过关即可荣登羊城必吃榜！',
      checkPass: function (st) { return st.reputation >= 65 && st.freshness >= 35; },
      passReqText: '需口碑 ≥ 65 且 鲜度 ≥ 35',
      choices: [
        {
          id: 'impress_critic',
          label: '端出巅峰脆皮烧鹅+一刀足秤绝活迎考！',
          requireCheck: true,
          preview: '资金↑1150 / 口碑↑15 / 登羊城食评金榜',
          effects: { cash: 1150, reputation: 15, conscience: 8, energy: -8 },
          setFlags: { critic_gold_award: true },
          pass: true,
          resultText: '林先生连叹三声“绝品”！次日羊城食评金榜头条写满你的字号！'
        },
        {
          id: 'fallback_normal',
          label: '稳妥按日常标准出品应考（兜底）',
          requireCheck: false,
          preview: '资金↑260 / 口碑↓3 / 错失金榜头条',
          effects: { cash: 260, reputation: -3, energy: -6 },
          pass: false,
          resultText: '林先生给出中肯平价评价，虽未夺魁，但仍站稳了脚跟。'
        }
      ]
    },
    exam_d20: {
      id: 'exam_d20',
      day: 20,
      title: '第20天生死考 · 年夜饭百鹅礼盒大单',
      subtitle: '周大亨携商会百席重托',
      charId: 'zhou_tycoon',
      emotion: 'happy',
      desc: '商会年会急订一百只礼盒烧鹅与叉烧拼盘，定金丰厚但交付严苛！需要充足鲜货底气或三阶以上炉力方能稳稳吃下这笔超级大单！',
      checkPass: function (st) { return st.shopTier >= 3 || (st.freshness >= 50 && st.energy >= 35); },
      passReqText: '需铺面≥3阶 或 (鲜度≥50且精力≥35)',
      choices: [
        {
          id: 'fulfill_100_geese',
          label: '全炉齐开稳吃百鹅礼盒大单！',
          requireCheck: true,
          preview: '资金↑2400 / 口碑↑16 / 鲜度↓22 / 精力↓18',
          effects: { cash: 2400, reputation: 16, freshness: -22, energy: -18, conscience: 6 },
          setFlags: { hundred_geese_done: true },
          pass: true,
          resultText: '一百只琥珀烧鹅准时齐发，全城商界震动，资金池瞬间飙升！'
        },
        {
          id: 'fallback_half_order',
          label: '联合街坊同业分担一半份量（兜底）',
          requireCheck: false,
          preview: '资金↑780 / 口碑↑4 / 精力↓10',
          effects: { cash: 780, reputation: 4, energy: -10 },
          pass: false,
          resultText: '稳妥交付半数订单，虽少赚一截，却守住了零差评底线。'
        }
      ]
    },
    exam_d25: {
      id: 'exam_d25',
      day: 25,
      title: '第25天终局大考 · 翡翠大酒楼盛启',
      subtitle: '二十五天烧腊传奇最终揭榜',
      charId: 'chen_bo',
      emotion: 'happy',
      desc: '二十五日披星戴月，从骑楼一把斩骨刀打拼至今！全城老街坊、陈伯、商界豪客与食评人齐聚门前，见证你的最终字号落定！',
      checkPass: function (st) { return st.shopTier >= 4 || st.totalRevenue >= 18000; },
      passReqText: '达成四阶以上 或 总营业额≥¥18000享巅峰揭匾',
      choices: [
        {
          id: 'grand_opening',
          label: '鸣炮揭金匾 · 盛大开启烧卤传奇终章！',
          requireCheck: true,
          preview: '资金↑3200 / 口碑↑15 / 进入终局人生战报',
          effects: { cash: 3200, reputation: 15, conscience: 5 },
          pass: true,
          isFinal: true,
          resultText: '红绸落下金匾耀目，一刀黄金铺威震岭南！'
        },
        {
          id: 'steady_closing',
          label: '点香谢街坊 · 汇总廿五日发家战报',
          requireCheck: false,
          preview: '资金↑800 / 口碑↑6 / 进入终局人生战报',
          effects: { cash: 800, reputation: 6 },
          pass: true,
          isFinal: true,
          resultText: '二十五日烟火耕耘，每一刀都化作实打实的江湖口碑！'
        }
      ]
    }
  };

  function getStoryForDay(dayNum, flags) {
    for (var i = 0; i < STORY_ARCS.length; i++) {
      if (STORY_ARCS[i].day === dayNum) {
        var node = STORY_ARCS[i];
        var v = node.getVariant(flags || {});
        return {
          id: node.id,
          arcId: node.arcId,
          arcName: node.arcName,
          act: node.act,
          day: node.day,
          charId: v.charId || node.charId,
          emotion: v.emotion || node.emotion,
          title: node.title,
          desc: v.desc,
          choices: v.choices,
          isStoryArc: true
        };
      }
    }
    return null;
  }

  function getExamById(examId) {
    return examId ? (BOSS_EXAMS[examId] || null) : null;
  }

  AIGCUtils.StoryData = {
    STORY_ARCS: STORY_ARCS,
    BOSS_EXAMS: BOSS_EXAMS,
    getStoryForDay: getStoryForDay,
    getExamById: getExamById
  };
})();
