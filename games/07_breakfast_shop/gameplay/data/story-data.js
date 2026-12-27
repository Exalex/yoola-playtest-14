(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // Character portrait visual specs (for procedural Canvas emotional portraits + artSlots override)
  var CHARACTERS = {
    boss: { id: 'boss', name: '五点掌柜', role: '你自己', skin: '#F4C7A1', hair: '#2B1D14', outfit: '#C83E2B', accent: '#FFD95A', hat: 'bandana' },
    auntie: { id: 'auntie', name: '收银李大姨', role: '手速帮工', skin: '#F1C29B', hair: '#4A3832', outfit: '#2B7A78', accent: '#FFE6A7', hat: 'bun' },
    grandpa: { id: 'grandpa', name: '环卫陈大爷', role: '社区老街坊', skin: '#DFAC82', hair: '#D9D9D9', outfit: '#D96B27', accent: '#FFF3B0', hat: 'cap' },
    student: { id: 'student', name: '林小雨母女', role: '高三备考家庭', skin: '#F9D6BC', hair: '#1E1B24', outfit: '#3A6EA5', accent: '#FFCAD4', hat: 'ponytail' },
    manager: { id: 'manager', name: '周行政经理', role: 'CBD写字楼', skin: '#F2C9A8', hair: '#232026', outfit: '#2D3A58', accent: '#E8B84B', hat: 'glasses' },
    supplier: { id: 'supplier', name: '粮油老周', role: '早市批发商', skin: '#DFA77C', hair: '#3B2C24', outfit: '#6B4C35', accent: '#F2B138', hat: 'beanie' },
    inspector: { id: 'inspector', name: '市监陆专员', role: '食安巡查', skin: '#EDC2A0', hair: '#1F242D', outfit: '#1E4E79', accent: '#8CC6FF', hat: 'visor' },
    rider: { id: 'rider', name: '骑手阿凯', role: '早班配送', skin: '#E9B890', hair: '#241B16', outfit: '#F4B41A', accent: '#1F242D', hat: 'helmet' },
    foreman: { id: 'foreman', name: '工地老刘', role: '地铁工程队', skin: '#D49A6A', hair: '#2D221B', outfit: '#546A7B', accent: '#FFD23F', hat: 'hardhat' },
    rival: { id: 'rival', name: '快招连锁赵总', role: '竞争对手', skin: '#EBC2A4', hair: '#1D1D24', outfit: '#5E2B42', accent: '#E85D75', hat: 'slick' },
    mother: { id: 'mother', name: '牵挂的母亲', role: '家里暖灯', skin: '#F0C4A0', hair: '#6A5B56', outfit: '#8E4A49', accent: '#F7D08A', hat: 'bun' }
  };

  // 3 Cross-Day Boomerang Narrative Arcs (4 Acts each = 12 deep story nodes driven by storyFlags)
  var ARCS = [
    {
      id: 'arc_community',
      name: '暗线一 · 高三母女与社区大爷',
      shortTitle: '社区人情回旋镖',
      nodes: [
        {
          id: 'comm_act1',
          arcId: 'arc_community',
          act: 1,
          day: 3,
          title: '【暗线·人情初遇】凌晨五点的热豆浆',
          character: 'student',
          mood: 'worried',
          getBody: function () {
            return '天还没亮透，高三女生林小雨和早班环卫陈大爷缩在路灯下搓手等早饭。小雨妈妈数着零钱想省个鸡蛋，陈大爷刚扫完两公里街肚子咕咕叫。';
          },
          getChoices: function () {
            return [
              {
                label: '定下铺规：每天给早读生与环卫大爷留头锅热浆+免费加蛋',
                tags: ['口碑↑↑', '良心↑↑', '资金↓', '埋下大回旋镖'],
                effects: { funds: -55, reputation: 12, conscience: 15, flag: { helped_neighbors: 'generous' } },
                resultText: '小雨眼睛亮了，陈大爷连推带让最后红着眼喝完热浆：「小老板，你这份厚道老街坊记心里了！」'
              },
              {
                label: '学生打八折、大爷送杯热开水，细水长流',
                tags: ['口碑↑', '良心↑', '稳健'],
                effects: { funds: -15, reputation: 6, conscience: 7, flag: { helped_neighbors: 'moderate' } },
                resultText: '大家连连道谢，铺子透出几分踏实人情味。'
              },
              {
                label: '小本创业不容易，照价收费不破例',
                tags: ['资金↑', '口碑平'],
                effects: { funds: 35, conscience: -3, flag: { helped_neighbors: 'strict' } },
                resultText: '账目一分不差，可清晨的风吹过摊头略显冷清。'
              }
            ];
          }
        },
        {
          id: 'comm_act2',
          arcId: 'arc_community',
          act: 2,
          day: 8,
          title: '【暗线·高峰护航】陈大爷的红温危机',
          character: 'grandpa',
          mood: 'warm',
          getBody: function (flags) {
            if (flags.helped_neighbors === 'generous') {
              return '早七点四十五客流挤爆，两个插队小伙差点跟队伍吵起来！陈大爷二话不说戴着红袖章站出来帮维持秩序，小雨妈妈还顺手帮你递袋子。';
            }
            return '早七点四十五排队堵到马路牙子，陈大爷在后排等急了脸色涨红直拍桌子，几个赶早读的学生差点扭头去对面买面包！';
          },
          getChoices: function (flags) {
            if (flags.helped_neighbors === 'generous') {
              return [
                {
                  label: '笑着接力唱号，给陈大爷和小雨妈妈装双份头锅油条',
                  tags: ['回旋镖生效!', '口碑↑↑', '精力↑', '防红温'],
                  effects: { reputation: 12, energy: 10, conscience: 8, nextDayMod: { patienceBonus: 0.22 }, flag: { community_bond: true } },
                  resultText: '【回旋镖触发】老街坊自发帮你理顺早高峰队形，整条街都夸你家「人暖出餐快」！',
                  recipeUnlock: 'rush_call_order'
                },
                {
                  label: '趁着队列顺畅全力加火冲一波营业额',
                  tags: ['资金↑↑', '口碑↑'],
                  effects: { funds: 120, reputation: 6, energy: -4, flag: { community_bond: true } },
                  resultText: '有街坊帮忙撑场，早高峰一路丝滑爆单！'
                }
              ];
            }
            return [
              {
                label: '连忙赔笑安抚大爷并送杯热浆稳住全场',
                tags: ['资金↓', '口碑↑', '补救人情'],
                effects: { funds: -45, reputation: 7, conscience: 6, flag: { community_bond: true } },
                resultText: '热浆递到手心，陈大爷气顺了大半：「早高峰确实忙，以后喊个号就清楚了。」'
              },
              {
                label: '埋头炸油条不理会争执，能卖几单算几单',
                tags: ['资金↑', '口碑↓↓'],
                effects: { funds: 50, reputation: -10, conscience: -6 },
                resultText: '大爷红温拂袖而去，好几位路人摇摇头转身走了。'
              }
            ];
          }
        },
        {
          id: 'comm_act3',
          arcId: 'arc_community',
          act: 3,
          day: 14,
          title: '【暗线·回旋镖大爆发】恶意食安谣言围剿',
          character: 'grandpa',
          mood: 'proud',
          getBody: function (flags, st) {
            var hasGoodwill = flags.helped_neighbors === 'generous' || (flags.community_bond && st.reputation >= 65 && !flags.used_powder);
            if (hasGoodwill) {
              return '有人在本地百人群发匿名黑帖造谣你用隔夜油和豆浆粉！未等你开口，陈大爷带着十多位环卫大叔和林小雨母女清晨举手机冲进明厨，现场拍下你现磨黄豆清亮新油，全社区老街坊联名力挺！';
            }
            return '本地群突然疯传匿名黑帖，造谣你家豆浆兑粉、油锅发黑！早上摊前冷清了一半，对面竞争对手正幸灾乐祸看你笑话！';
          },
          getChoices: function (flags, st) {
            var hasGoodwill = flags.helped_neighbors === 'generous' || (flags.community_bond && st.reputation >= 65 && !flags.used_powder);
            if (hasGoodwill) {
              return [
                {
                  label: '借街坊实拍顺势开放厨房参观，回馈全巷半价感恩豆浆',
                  tags: ['史诗回旋镖!', '口碑↑↑↑', '资金↑↑', '登上热榜'],
                  effects: { funds: 360, reputation: 22, conscience: 12, freshness: 10, flag: { community_hero: true } },
                  resultText: '【大回旋镖兑现】街坊联名视频直接把你推上本地热榜第一！谣言彻底反噬造谣者，全城慕名排队来吃五点早餐！'
                }
              ];
            }
            return [
              {
                label: '花大钱请权威快检+免费试吃三天自证清白',
                tags: ['资金↓↓', '口碑恢复', '良心↑'],
                effects: { funds: -240, reputation: 10, conscience: 8, freshness: 10, flag: { rumor_survived: true } },
                resultText: '忍痛掏空一截钱箱请来检测报告贴满门口，总算把口碑拉回了安全线。'
              },
              {
                label: '硬扛着不回应，指望风头自己过去',
                tags: ['口碑↓↓', '客流锐减'],
                effects: { reputation: -18, funds: -60, nextDayMod: { rushBonus: 0.78 } },
                resultText: '谣言发酵了整整三天，熟客流失严重，惨痛教训刻骨铭心。'
              }
            ];
          }
        },
        {
          id: 'comm_act4',
          arcId: 'arc_community',
          act: 4,
          day: 21,
          title: '【暗线·暖心终章】金榜题名与「暖胃灯塔」锦旗',
          character: 'student',
          mood: 'happy',
          getBody: function (flags) {
            if (flags.community_hero) {
              return '放榜清晨，林小雨和母亲拉着陈大爷捧来一面金穗红锦旗——「凌晨五点暖胃灯塔」！老家属院整栋楼还集体托你包下日常早点！';
            }
            return '高考放榜了，林小雨考上了心仪大学，临走前来你摊上吃最后一顿早饭，感慨这个清晨五点的油条味儿会记一辈子。';
          },
          getChoices: function (flags) {
            if (flags.community_hero) {
              return [
                {
                  label: '郑重挂起锦旗，把这份街坊厚爱传成百年铺规',
                  tags: ['社区线圆满!', '口碑满格', '神话前置'],
                  effects: { funds: 260, reputation: 15, conscience: 12, energy: 10, flag: { community_arc_mastered: true } },
                  resultText: '锦旗在晨光下熠熠生辉，你的小铺早已不只卖早点，而是整片街区的清晨心跳！'
                }
              ];
            }
            return [
              {
                label: '免单送上一份焦边双蛋祝福小雨前程似锦',
                tags: ['口碑↑', '良心↑'],
                effects: { reputation: 9, conscience: 10, energy: 6 },
                resultText: '小雨深深鞠了一躬，朝阳洒在油锅上，一切辛苦都有了温度。'
              }
            ];
          }
        }
      ]
    },
    {
      id: 'arc_corporate',
      name: '暗线二 · 写字楼行政经理的月结大单',
      shortTitle: '企业团餐渠道博弈',
      nodes: [
        {
          id: 'corp_act1',
          arcId: 'arc_corporate',
          act: 1,
          day: 6,
          title: '【暗线·商机敲门】CBD 试吃单的橄榄枝',
          character: 'manager',
          mood: 'happy',
          getBody: function () {
            return '附近科创大厦行政周经理西装革履来买早饭，咬一口现炸油条眼前一亮：「我们楼里每天有几百号人吃早餐，先订40份现结试吃，过关就谈大合作！」';
          },
          getChoices: function () {
            return [
              {
                label: '头锅现磨+最佳火候精装交付，立住高端口碑',
                tags: ['资金↑', '口碑↑', '鲜度要求高', '埋下商机'],
                effects: { funds: 110, reputation: 8, energy: -8, freshness: -4, conscience: 6, flag: { corp_trial: 'premium' } },
                resultText: '周经理在会议室当场好评如潮，记下你的电话说三天后详谈长期大单！'
              },
              {
                label: '用平价次粉快做交付，先多落点差价',
                tags: ['资金↑↑', '口碑↓', '埋下隐患'],
                effects: { funds: 175, reputation: -6, conscience: -10, flag: { corp_trial: 'cheap' } },
                resultText: '试吃单利润丰厚，可周经理行政助理悄悄记了一句「豆浆偏淡」。'
              },
              {
                label: '精力有限，婉拒写字楼单专心伺候老街坊',
                tags: ['精力↑', '稳守基本盘'],
                effects: { energy: 10, reputation: 4, flag: { corp_trial: 'declined' } },
                resultText: '周经理略感惋惜留下名片：「哪天铺子做大了随时联系我！」'
              }
            ];
          }
        },
        {
          id: 'corp_act2',
          arcId: 'arc_corporate',
          act: 2,
          day: 9,
          title: '【暗线·压账诱惑】日供300份·月结7天大单',
          character: 'manager',
          mood: 'proud',
          getBody: function (flags) {
            if (flags.corp_trial === 'declined') {
              return '周经理还是不死心又找上门：愿意直接给日供300份的企业团餐订单，收益极厚，但按公司财务流程必须压账7天统一结算！';
            }
            return '试吃过关！周经理正式摊开合同：日供300份写字楼早点，结算总额高达 980，但必须你先垫资备料、压账7天对公回款！';
          },
          getChoices: function (flags, st) {
            var choices = [
              {
                label: '咬牙垫资 260 签下7天压账大单，撬动企业渠道！',
                tags: ['资金↓↓', '7天后回款980', '高风险高回报'],
                effects: { funds: -260, energy: -10, flag: { corp_contract: 'signed', corp_receivable: 980, corp_due_day: 16 } },
                resultText: '你拍板签下军令状！钱箱瞬间薄了一大截，接下来一周绝不能让资金链断掉！'
              },
              {
                label: '凭好口碑硬气谈判：要五成预付+三日短结',
                tags: ['稳健折中', '资金↑', '需口碑≥58'],
                effects: st.reputation >= 58
                  ? { funds: 180, reputation: 6, energy: -6, flag: { corp_contract: 'negotiated', corp_receivable: 460, corp_due_day: 16 } }
                  : { funds: 40, reputation: 2, flag: { corp_contract: 'refused' } },
                resultText: st.reputation >= 58
                  ? '周经理认可你的底气，点头同意五成预付！既拿到渠道又守住了周转安全！'
                  : '目前口碑还不足以压价，周经理摇头作罢，但保住了手头资金不冒险。'
              },
              {
                label: '做早点最怕压账断流，果断拒绝压账大单',
                tags: ['资金安全', '精力↑'],
                effects: { energy: 10, reputation: 3, flag: { corp_contract: 'refused' } },
                resultText: '你坚守「现钱现货不压账」铁律，虽少了爆发机会却睡得安稳。'
              }
            ];
            return choices;
          }
        },
        {
          id: 'corp_act3',
          arcId: 'arc_corporate',
          act: 3,
          day: 16,
          title: '【暗线·压账回旋镖】面粉暴涨撞上结算前夜',
          character: 'supplier',
          mood: 'shocked',
          getBody: function (flags) {
            if (flags.corp_contract === 'signed' && flags.corp_trial === 'cheap') {
              return '最怕的事来了！面粉价格一夜暴涨 35%，偏偏周经理派质检抽查出你曾兑过廉价粉，当场扣掉一半尾款！钱箱警报拉响！';
            }
            if (flags.corp_contract === 'signed') {
              return '面粉粮油突涨 35%！你压在写字楼的 980 尾款明天才到账，偏偏老周要求今天现结 220 原料款，手头周转到了最惊险的关头！';
            }
            if (flags.corp_contract === 'negotiated') {
              return '面粉粮油突涨 35%！好在当初你谈下了五成预付，周经理今天准时打入 460 尾款，让你游刃有余吃下涨价潮！';
            }
            return '面粉粮油全线涨价 35%，隔壁接了压账大单的同行全被资金链压垮了！你因未压账手里留着活钱，反而迎来抄底良机。';
          },
          getChoices: function (flags) {
            if (flags.corp_contract === 'signed' && flags.corp_trial === 'cheap') {
              return [
                {
                  label: '认栽补差价换真料重做，挽回最后一点商誉',
                  tags: ['劣质回旋镖!', '资金↓', '口碑回稳'],
                  effects: { funds: 240, reputation: 4, conscience: 6, flag: { corp_settled: 'penalty' } },
                  resultText: '【回旋镖反噬】偷工减料终究藏不住，扣罚后只收回部分尾款，万幸没彻底翻车。'
                }
              ];
            }
            if (flags.corp_contract === 'signed') {
              return [
                {
                  label: '死扛原料账期绝不断供，撑到明日全额回款！',
                  tags: ['搏命守约', '资金↑↑↑', '口碑↑↑', '精力↓'],
                  effects: { funds: 760, reputation: 12, energy: -14, conscience: 8, flag: { corp_settled: 'heroic' } },
                  resultText: '【大回旋镖兑现】老周看你重信守诺破例宽限一天，次日 980 尾款扣除 220 原料款净落 760，彻底在商圈封神！'
                },
                {
                  label: '忍痛向周经理申请提前折价回款止险',
                  tags: ['稳妥回血', '资金↑'],
                  effects: { funds: 440, reputation: 2, flag: { corp_settled: 'discounted' } },
                  resultText: '虽折让了一笔贴息，但第一时间把钱装进钱箱，彻底解除了断流危机。'
                }
              ];
            }
            if (flags.corp_contract === 'negotiated') {
              return [
                {
                  label: '收下 460 尾款顺手屯一车平价好面粉',
                  tags: ['稳健回旋镖!', '资金↑↑', '鲜度↑'],
                  effects: { funds: 380, freshness: 14, reputation: 8, flag: { corp_settled: 'steady' } },
                  resultText: '预付+短结的智慧让你在涨价风暴里稳坐钓鱼台，顺带锁住了低价鲜货！'
                }
              ];
            }
            return [
              {
                label: '趁同行收缩，用活钱接下零散办公室现结单',
                tags: ['资金↑', '口碑↑'],
                effects: { funds: 180, reputation: 8, freshness: 8, flag: { corp_settled: 'independent' } },
                resultText: '活钱在手的稳健策略让你毫发无损，还顺手收编了不少散客白领！'
              }
            ];
          }
        },
        {
          id: 'corp_act4',
          arcId: 'arc_corporate',
          act: 4,
          day: 20,
          title: '【暗线·渠道终章】科技园三栋写字楼年度长约',
          character: 'manager',
          mood: 'proud',
          getBody: function (flags) {
            if (flags.corp_settled === 'heroic' || flags.corp_settled === 'steady') {
              return '经历涨价潮仍零断供、油条酥脆豆浆现磨！周经理亲自把整个科创园三栋楼的早餐直供长约捧到你面前！';
            }
            return '科创园启动季度早餐招标，周经理虽没给你独家，但看在你早点味道地道，仍愿开放午茶与临时会议单合作。';
          },
          getChoices: function (flags) {
            if (flags.corp_settled === 'heroic' || flags.corp_settled === 'steady') {
              return [
                {
                  label: '签下三栋楼现结直供长约，打通企业团餐大动脉！',
                  tags: ['商界线圆满!', '资金↑↑↑', '单价↑'],
                  effects: { funds: 420, reputation: 12, nextDayMod: { priceMult: 1.2 }, flag: { corp_channel_won: true } },
                  resultText: '街边油条车正式迈入全城企业团餐供应链，每一天早晨都满载而归！',
                  recipeUnlock: 'corp_warm_box'
                }
              ];
            }
            return [
              {
                label: '拿下灵活现结会议单，小步快跑稳健增长',
                tags: ['资金↑', '精力稳'],
                effects: { funds: 190, reputation: 6, energy: 6 },
                resultText: '不背重债照样细水长流，把小店经营得红红火火。'
              }
            ];
          }
        }
      ]
    },
    {
      id: 'arc_family',
      name: '暗线三 · 早起透支与家庭暖心线',
      shortTitle: '健康与家人守护',
      nodes: [
        {
          id: 'fam_act1',
          arcId: 'arc_family',
          act: 1,
          day: 4,
          title: '【暗线·母爱护腰】凌晨三点半的门把手',
          character: 'mother',
          mood: 'warm',
          getBody: function () {
            return '凌晨三点半推门准备发面，门把手上挂着母亲悄悄送来的热艾草贴和厚护腰，纸条写着：「别舍不得请人，身子骨垮了钱箱再满也没用。」';
          },
          getChoices: function () {
            return [
              {
                label: '给母亲发语音报平安，计划尽快攒钱买自动蒸箱、雇大姨',
                tags: ['精力↑', '良心↑', '立下健康目标'],
                effects: { energy: 14, conscience: 8, flag: { family_promise: 'balanced' } },
                resultText: '你戴上温热护腰，暗下决心：既要把铺子做大，更要靠好设备解放双手照顾好家人！'
              },
              {
                label: '心想年轻扛得住，先全亲力亲为把本金滚大',
                tags: ['资金↑', '精力↓', '透支风险'],
                effects: { funds: 80, energy: -10, flag: { family_promise: 'overwork' } },
                resultText: '头几天钱箱涨得飞快，可每晚十点沾床都腰背发僵。'
              }
            ];
          }
        },
        {
          id: 'fam_act2',
          arcId: 'arc_family',
          act: 2,
          day: 12,
          title: '【暗线·透支回旋镖】连续起早的身体警报',
          character: 'auntie',
          mood: 'worried',
          getBody: function (flags, st) {
            var hasAuto = (st.save.upgrades.cashier_auntie >= 1 || st.save.upgrades.steamer_auto >= 1);
            if (hasAuto) {
              return '连轴转十二天，今早刚提面袋腰间微微发紧！幸亏你提前雇了收银大姨/装了自动蒸箱，大姨一把接过夹子：「老板快坐下喝碗豆浆，这波早高峰我顶着！」';
            }
            return '连续十二天三点半起早又全靠双手硬扛，刚炸完半锅油条你突然腰肌剧痛直不起身，冷汗顺着鬓角往下淌！';
          },
          getChoices: function (flags, st) {
            var hasAuto = (st.save.upgrades.cashier_auntie >= 1 || st.save.upgrades.steamer_auto >= 1);
            if (hasAuto) {
              return [
                {
                  label: '放心交给自动化设备与帮工，稳稳当上甩手掌柜！',
                  tags: ['设备回旋镖!', '精力↑↑', '体能护航'],
                  effects: { energy: 24, reputation: 6, flag: { family_protected: true } },
                  resultText: '【回旋镖触发】提前升级设备救了你的老腰！效率不降反升，第一次尝到当大老板的从容爽感！'
                }
              ];
            }
            return [
              {
                label: '立刻花钱去理疗馆正骨休整半日，绝不硬熬进急诊',
                tags: ['资金↓', '精力↑↑', '及时止损'],
                effects: { funds: -150, energy: 26, flag: { family_protected: true } },
                resultText: '理疗完舒坦了大半，痛定思痛决定今晚收摊就给铺子上自动设备！'
              },
              {
                label: '贴两片膏药继续硬撑早高峰',
                tags: ['精力↓↓', '进医院高危'],
                effects: { energy: -22, funds: 55 },
                resultText: '咬牙扛完出餐，可精力条已经见红，再不休整怕真要进医院！'
              }
            ];
          }
        },
        {
          id: 'fam_act3',
          arcId: 'arc_family',
          act: 3,
          day: 18,
          title: '【暗线·体检心愿】带父母去做全套深度体检',
          character: 'mother',
          mood: 'warm',
          getBody: function () {
            return '父亲最近夜里总咳嗽，母亲嘴硬说去大医院做全面体检太贵、怕耽误你守早点铺。你算了算，全套专家体检加营养补品要 340。';
          },
          getChoices: function () {
            return [
              {
                label: '毫不犹豫从钱箱划出 340，收摊亲自陪二老做全套体检',
                tags: ['资金↓↓', '良心↑↑', '精力↑', '家庭线核心'],
                effects: { funds: -340, conscience: 18, energy: 14, reputation: 6, flag: { parents_checkup: 'done' } },
                resultText: '检查结果有惊无险、早调理就无碍！父亲嘴上念叨破费，眼里满是藏不住的骄傲。'
              },
              {
                label: '先塞点钱买常规药，等过了第25天大考再去医院',
                tags: ['保资金', '良心↓'],
                effects: { funds: -60, conscience: -10, flag: { parents_checkup: 'delayed' } },
                resultText: '母亲顺着你点头答应，挂完电话你心里却沉甸甸的。'
              }
            ];
          }
        },
        {
          id: 'fam_act4',
          arcId: 'arc_family',
          act: 4,
          day: 23,
          title: '【暗线·灯火可亲】新房首付与红眼眶的微笑',
          character: 'mother',
          mood: 'happy',
          getBody: function (flags, st) {
            if (flags.parents_checkup === 'done' && st.save.lifetimeRevenue >= 2200) {
              return '你把带电梯的暖阳新房户型图递给体检无恙的父母，铺子已实现半自动运转不用再凌晨透支。母亲红着眼眶说：「咱家孩子真靠一锅热油条熬出头了！」';
            }
            return '深夜收完账本，家里桌角始终留着一盏暖灯和温在锅里的排骨汤。无论铺子做到多大，这份烟火背后都是为了家人安稳。';
          },
          getChoices: function (flags, st) {
            if (flags.parents_checkup === 'done' && st.save.lifetimeRevenue >= 2200) {
              return [
                {
                  label: '拥抱父母，迎着曙光冲刺最后两天终局传奇！',
                  tags: ['家庭线圆满!', '精力满血', '神话前置'],
                  effects: { energy: 25, conscience: 14, reputation: 10, flag: { family_dream_won: true } },
                  resultText: '事业与亲情双向奔赴！你的脚步比开摊第一天更有力量！'
                }
              ];
            }
            return [
              {
                label: '喝完热汤补足精力，拼尽全力打好最后两战！',
                tags: ['精力↑↑', '良心↑'],
                effects: { energy: 18, conscience: 6 },
                resultText: '暖汤入腹疲惫消散，明天五点准时拉响终局冲刺！'
              }
            ];
          }
        }
      ]
    }
  ];

  // Lookup helper: find story node scheduled for a specific day
  function getStoryNodeForDay(dayNum) {
    for (var i = 0; i < ARCS.length; i++) {
      var nodes = ARCS[i].nodes;
      for (var j = 0; j < nodes.length; j++) {
        if (nodes[j].day === dayNum) return nodes[j];
      }
    }
    return null;
  }

  AIGCUtils.StoryData = {
    CHARACTERS: CHARACTERS,
    ARCS: ARCS,
    getStoryNodeForDay: getStoryNodeForDay
  };
})();
