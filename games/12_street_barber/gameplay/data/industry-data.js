/**
 * industry-data.js — 《街头理发店：从推子到总监》行业核心数据模块
 * 包含：5阶店铺体系、10款经典发型图鉴、34个专属市井理发行业事件、每5天高潮生死考
 */
(function () {
  var SB = window.StreetBarber = window.StreetBarber || {};

  SB.PALETTE = {
    bgDeep: '#1A120E',
    bgWarm: '#2A1D17',
    paper: '#FBF4E4',
    paperWarm: '#F3E5CA',
    ink: '#2B1B14',
    inkMuted: '#6E5446',
    barberRed: '#D63A2F',
    barberBlue: '#2264B8',
    barberWhite: '#FFFDF8',
    gold: '#F0B43A',
    goldBright: '#FFD972',
    emerald: '#26A46E',
    danger: '#E04338',
    woodDark: '#4A2E1E',
    woodLight: '#8A5A3B',
    tileCream: '#EFE8D8'
  };

  SB.SHOP_TIERS = [
    {
      tier: 1,
      id: 'tier-1-tree-stall',
      name: '老槐树路边理发摊',
      shortName: '老槐树摊',
      basePrice: 15,
      upgradeCost: 0,
      minRep: 0,
      dailyCustomers: 2,
      artSlot: 'tier-1-tree-stall',
      badge: 'Ⅰ阶·草根起步',
      desc: '一把电推子、一面挂树镜、两张折叠凳，15元纯剪凭手艺吃饭'
    },
    {
      tier: 2,
      id: 'tier-2-alley-barber',
      name: '巷口红白蓝灯箱理发室',
      shortName: '巷口灯箱店',
      basePrice: 28,
      upgradeCost: 420,
      minRep: 32,
      dailyCustomers: 3,
      artSlot: 'tier-2-alley-barber',
      badge: 'Ⅱ阶·街坊认牌',
      desc: '红白蓝旋转三色灯柱配热毛巾蒸箱，刮脸修鬓让老街坊赞不绝口'
    },
    {
      tier: 3,
      id: 'tier-3-oldstreet-studio',
      name: '老街精剪造型屋',
      shortName: '精剪造型屋',
      basePrice: 48,
      upgradeCost: 1180,
      minRep: 48,
      dailyCustomers: 3,
      artSlot: 'tier-3-oldstreet-studio',
      badge: 'Ⅲ阶·口碑排号',
      desc: '复古瓷砖墙与独立冲水床，明码标价不推卡，午后排队拐出巷口'
    },
    {
      tier: 4,
      id: 'tier-4-guochao-pomade',
      name: '国潮男士油头馆',
      shortName: '国潮油头馆',
      basePrice: 88,
      upgradeCost: 2800,
      minRep: 64,
      dailyCustomers: 4,
      artSlot: 'tier-4-guochao-pomade',
      badge: 'Ⅳ阶·同城潮标',
      desc: '胡桃木拱镜配黄铜液压椅，渐层推白与手冲咖啡吧，潮人打卡圣地'
    },
    {
      tier: 5,
      id: 'tier-5-chief-salon',
      name: '城市首席美学总监沙龙',
      shortName: '首席总监沙龙',
      basePrice: 158,
      upgradeCost: 5600,
      minRep: 78,
      dailyCustomers: 4,
      artSlot: 'tier-5-chief-salon',
      badge: 'Ⅴ阶·全城首席',
      desc: '全景玻璃旗舰沙龙与金剪刀荣誉墙，从路边推子逆袭城市首席总监'
    }
  ];

  // 10 款经典发型图鉴（跨局保存于 KwaiStorage）
  // targets 数组为 7 束头发的目标长度比例 (0.15~0.85)，越低代表剪得越短
  SB.HAIRSTYLES = [
    {
      id: 'hair_grandpa_crew',
      name: '老大爷清爽寸头',
      minTier: 1,
      bonusPrice: 15,
      hairColor: '#C5C7CC',
      skinTone: '#ECC19C',
      avatar: 'grandpa',
      customerName: '王大爷',
      requestLine: '「师傅，只要剪一点点！鬓角推清爽就行！」',
      tolerance: 0.16,
      startLengths: [0.90, 0.94, 0.96, 0.98, 0.96, 0.94, 0.90],
      targets: [0.42, 0.48, 0.52, 0.54, 0.52, 0.48, 0.42],
      story: '老槐树下第一位熟客，最看重推子不夹毛、耳后利落。'
    },
    {
      id: 'hair_student_bob',
      name: '学生党齐耳波波头',
      minTier: 1,
      bonusPrice: 22,
      hairColor: '#241D1B',
      skinTone: '#F6D3B8',
      avatar: 'student',
      customerName: '初三小琳',
      requestLine: '「教导主任查仪容，刘海齐眉、发尾修齐一点点！」',
      tolerance: 0.15,
      startLengths: [0.95, 0.96, 0.92, 0.90, 0.92, 0.96, 0.95],
      targets: [0.58, 0.54, 0.46, 0.46, 0.46, 0.54, 0.58],
      story: '开学季爆款，下刀一歪就变锅盖头，齐整度见真章。'
    },
    {
      id: 'hair_retro_part',
      name: '复古三七分背头',
      minTier: 1,
      bonusPrice: 32,
      hairColor: '#2A221E',
      skinTone: '#E8BC96',
      avatar: 'office',
      customerName: '银行老周',
      requestLine: '「左边压薄右边留出弧度，千万别把我前额推没了！」',
      tolerance: 0.14,
      startLengths: [0.92, 0.96, 0.98, 0.96, 0.95, 0.92, 0.88],
      targets: [0.36, 0.46, 0.62, 0.68, 0.60, 0.44, 0.34],
      story: '讲究分线自然过渡，梳点发油立马精神十年。'
    },
    {
      id: 'hair_ajie_fringe',
      name: '逆袭韩系微分碎盖',
      minTier: 2,
      bonusPrice: 45,
      hairColor: '#2B2420',
      skinTone: '#F1CBB0',
      avatar: 'ajie',
      customerName: '社恐阿杰',
      requestLine: '「两边收紧、头顶蓬松带纹理，拜托师傅救救我的面试！」',
      tolerance: 0.13,
      startLengths: [0.96, 0.98, 0.98, 0.98, 0.98, 0.98, 0.96],
      targets: [0.34, 0.46, 0.64, 0.66, 0.64, 0.46, 0.34],
      story: '用牙剪挑出空气感，厚重刘海一修，整个人气质翻倍。'
    },
    {
      id: 'hair_auntie_curl',
      name: '街坊大妈显年轻微卷',
      minTier: 2,
      bonusPrice: 38,
      hairColor: '#4A3128',
      skinTone: '#EFBE9B',
      avatar: 'auntie',
      customerName: '广场舞李婶',
      requestLine: '「头顶一定要蓬松显高！后脑勺修圆润，晚上跳舞要压场！」',
      tolerance: 0.14,
      startLengths: [0.94, 0.96, 0.98, 0.98, 0.98, 0.96, 0.94],
      targets: [0.52, 0.64, 0.72, 0.74, 0.72, 0.64, 0.52],
      story: '社区口碑传播机，剪好一位李婶，整支广场舞队都来排号。'
    },
    {
      id: 'hair_fade_pomade',
      name: '潮流渐变美式油头',
      minTier: 3,
      bonusPrice: 68,
      hairColor: '#1E1A18',
      skinTone: '#E5B48C',
      avatar: 'delivery',
      customerName: '潮男大鹏',
      requestLine: '「两侧推白做无痕渐变，顶区保留长度抹水基发油！」',
      tolerance: 0.12,
      startLengths: [0.90, 0.94, 0.98, 0.98, 0.98, 0.94, 0.90],
      targets: [0.24, 0.38, 0.66, 0.72, 0.66, 0.38, 0.24],
      story: '卡尺从 1.5mm 渐进到 6mm，毫厘不差才算纯正推白。'
    },
    {
      id: 'hair_elite_crop',
      name: '职场精英利落短碎',
      minTier: 3,
      bonusPrice: 75,
      hairColor: '#252120',
      skinTone: '#EDBF9C',
      avatar: 'office',
      customerName: '投行陈总',
      requestLine: '「开会前只有十分钟，鬓角如刀切、头顶不炸毛！」',
      tolerance: 0.12,
      startLengths: [0.92, 0.95, 0.96, 0.96, 0.96, 0.95, 0.92],
      targets: [0.30, 0.42, 0.54, 0.56, 0.54, 0.42, 0.30],
      story: '越简单的短发越考验轮廓对称，吹干不用发胶都服帖。'
    },
    {
      id: 'hair_wolf_cut',
      name: '同城爆款高层次狼尾',
      minTier: 4,
      bonusPrice: 98,
      hairColor: '#3B2838',
      skinTone: '#F7D7BE',
      avatar: 'blogger',
      customerName: '探店达人小橘',
      requestLine: '「前短后长打出高层次！剪好了今晚给你发同城推荐！」',
      tolerance: 0.11,
      startLengths: [0.96, 0.98, 0.98, 0.98, 0.98, 0.98, 0.96],
      targets: [0.68, 0.50, 0.42, 0.46, 0.42, 0.50, 0.68],
      story: '飞剪滑剪结合，动感十足，短视频同城最火改造款。'
    },
    {
      id: 'hair_french_wave',
      name: '摩登复古法式慵懒卷',
      minTier: 4,
      bonusPrice: 118,
      hairColor: '#5B3926',
      skinTone: '#F8D9C2',
      avatar: 'blogger',
      customerName: '画廊苏小姐',
      requestLine: '「颧骨两侧留八字刘海修饰脸型，千万别剪成齐刘海！」',
      tolerance: 0.11,
      startLengths: [0.96, 0.98, 0.96, 0.96, 0.96, 0.98, 0.96],
      targets: [0.74, 0.62, 0.44, 0.38, 0.44, 0.62, 0.74],
      story: '随性却暗藏精准弧度，吹风定型全凭手腕柔劲。'
    },
    {
      id: 'hair_chief_master',
      name: '首席高定骨相大师剪',
      minTier: 5,
      bonusPrice: 188,
      hairColor: '#211D1C',
      skinTone: '#F2C9A8',
      avatar: 'chief_guest',
      customerName: '金剪刀评委',
      requestLine: '「按头骨黄金比例全手工精剪，每毫米都要经得起特写！」',
      tolerance: 0.10,
      startLengths: [0.96, 0.98, 0.98, 0.98, 0.98, 0.98, 0.96],
      targets: [0.32, 0.50, 0.68, 0.62, 0.68, 0.50, 0.32],
      story: '理发师最高勋章，一剪定乾坤，不靠滤镜惊艳全城。'
    }
  ];

  // 每 5 天一次高潮生死考（Day 5 / 10 / 15 / 20 / 25）
  SB.MILESTONE_EXAMS = {
    5: {
      day: 5,
      title: '第5天生死考 · 首月摊位费与街坊验货',
      subtitle: '老槐树街道办收摊位水电费 ¥220，顺带大爷大妈集中评理！',
      avatar: 'grandpa',
      mood: 'serious',
      rentCost: 220,
      repTarget: 35,
      desc: '开张头五天，物业张叔揣着收据上门收摊位费与电费 ¥220。旁边围着七八位老街坊议论你这小伙子手艺到底实不实在、推不推卡。',
      choices: [
        {
          label: '爽快结清 ¥220 + 送围观大爷免费修鬓角',
          tags: ['资金-220', '口碑+10', '良心+8', '精力-12'],
          effect: { money: -220, rep: 10, conscience: 8, energy: -12 },
          resultText: '你一分不少交齐摊位费，还顺手给两位老人修齐耳边碎发，整条巷子都知道你手艺实在不坑人！'
        },
        {
          label: '交齐 ¥220，顺便向街坊推销「十次优惠卡」回血',
          tags: ['资金+60', '口碑-7', '办卡+14'],
          effect: { money: 60, rep: -7, cardPush: 14, conscience: -6 },
          resultText: '结完 ¥220 摊位费后你顺势卖出去三张次卡，手里宽裕了不少，但两位老街坊嘀咕你开始变味了。'
        }
      ]
    },
    10: {
      day: 10,
      title: '第10天生死考 · 暴雨停水与隔壁9.9砸盘',
      subtitle: '暴雨浇凉生意，房租水电到期 ¥520，隔壁还在狂发 9.9 传单！',
      avatar: 'kevin',
      mood: 'smug',
      rentCost: 520,
      repTarget: 46,
      desc: '窗外暴雨倾盆，房东催缴 ¥520 房租。偏偏隔壁凯文雇人在雨棚下大喊「洗剪吹只要9块9」，好几个生客被拉走，今天怎么顶住？',
      choices: [
        {
          label: '烧大壶姜茶迎客 + 交清 ¥520 坚持原价精剪',
          tags: ['资金-520', '口碑+14', '良心+10', '耗材-12'],
          effect: { money: -520, rep: 14, conscience: 10, supply: -12, energy: -10 },
          resultText: '冒雨进店的客人喝上一口滚烫姜茶，再配上热毛巾敷面，纷纷发朋友圈夸你这店有人情味！'
        },
        {
          label: '交清 ¥520 并限时推「充值立减」硬扛客流',
          tags: ['资金-240', '口碑-8', '办卡+16'],
          effect: { money: -240, rep: -8, cardPush: 16, conscience: -8 },
          resultText: '靠储值折扣勉强填补了半截房租缺口，但老客们明显察觉到店里推销味重了。'
        }
      ]
    },
    15: {
      day: 15,
      title: '第15天生死考 · 同城探店大V突袭盲测',
      subtitle: '百万粉探店博主伪装普通顾客进店暗拍，同时面临 ¥1100 房租大关！',
      avatar: 'blogger',
      mood: 'excited',
      rentCost: 1100,
      repTarget: 58,
      desc: '房租与水电合账 ¥1100 刚到账单日，门铃一响，一位戴渔夫帽的博主架着隐藏镜头坐上理发椅，故意试探你「听说你们这儿剪发便宜，是不是要办卡才给好好剪？」',
      choices: [
        {
          label: '交租 ¥1100 + 亮出明码标价牌，只靠盲剪绝活说话',
          tags: ['资金-1100', '口碑+18', '良心+12', '爆单+680'],
          effect: { money: -420, rep: 18, conscience: 12, energy: -15 },
          resultText: '你三下五除二剪出教科书级轮廓，全程没提半个办卡字！视频当晚破十万赞，次日预约爆单回血 ¥680！'
        },
        {
          label: '交租 ¥1100 + 给博主塞红包求发好评推广',
          tags: ['资金-1350', '口碑+4', '办卡+12', '良心-10'],
          effect: { money: -1350, rep: 4, cardPush: 12, conscience: -10 },
          resultText: '博主勉强发了条平淡视频，评论区却有人看出端倪，花出去的公关费差点没收回来。'
        }
      ]
    },
    20: {
      day: 20,
      title: '第20天生死考 · 大单搏杀与旗舰冲刺',
      subtitle: '商铺季度续租与人工核算 ¥2200，同时连锁资本上门谈并购！',
      avatar: 'office',
      mood: 'serious',
      rentCost: 2200,
      repTarget: 70,
      desc: '走到第20天，你已是片区响当当的理发招牌。物业续租与耗材大单要付 ¥2200，这时某连锁美业总监递来合同：愿意出资入股，条件是全店改推高价储值卡。',
      choices: [
        {
          label: '硬气拒签！交清 ¥2200 自己打造手艺旗舰店',
          tags: ['资金-2200', '口碑+20', '良心+15', '客单大涨'],
          effect: { money: -2200, rep: 20, conscience: 15, energy: -12 },
          resultText: '你拍板守住独立招牌，老街坊和企业老客纷纷提前预存剪发券力挺你，口碑声望直冲全城前列！'
        },
        {
          label: '引入资本分成，抵扣房租并全面升级会员卡体系',
          tags: ['资金+900', '口碑-16', '办卡+28', '良心-18'],
          effect: { money: 900, rep: -16, cardPush: 28, conscience: -18 },
          resultText: '账户瞬间充盈起来，但店里贴满充值海报，不少老街坊叹着气转身去了别的巷子。'
        }
      ]
    },
    25: {
      day: 25,
      title: '第25天终局大考 · 全城金剪刀巅峰盛典',
      subtitle: '25天市井创业收官之战！全城美发协会与街坊评审齐聚一堂！',
      avatar: 'chief_guest',
      mood: 'excited',
      rentCost: 0,
      repTarget: 80,
      desc: '从老槐树下第一把推子走到今天，25天风雨沧桑历历在目。金剪刀盛典聚光灯已亮起，你决定以什么姿态走上终局领奖台？',
      choices: [
        {
          label: '拎起最初那把老推子，用极致手艺收官登台',
          tags: ['口碑+12', '良心+10', '揭晓结局'],
          effect: { rep: 12, conscience: 10, triggerEnding: true },
          resultText: '聚光灯打在磨得发亮的老推子上，全场老街坊起立鼓掌——属于你的传奇战报就此定格！'
        },
        {
          label: '亮出整月营收账本与连锁蓝图，霸气登台',
          tags: ['资金+500', '办卡+8', '揭晓结局'],
          effect: { money: 500, cardPush: 8, triggerEnding: true },
          resultText: '闪光灯此起彼伏，你用实打实的生意成绩写下收官一笔——终局人生战报即刻揭晓！'
        }
      ]
    }
  };

  // 34 个本作专属行业事件（真实理发江湖门道 + 高情商选答 + 四维权衡）
  SB.INDUSTRY_EVENTS = [
    {
      id: 'ev_just_a_little',
      minDay: 1,
      avatar: 'office',
      mood: 'anxious',
      speaker: '纠结小伙',
      title: '千古难题：「只要剪一点点」',
      text: '刚坐下他就比划出两毫米：「师傅我发际线高，只要剪一点点，显蓬松但不能太短，留住刘海但别遮眼！」',
      choices: [
        {
          label: '拿梳子比出刻度让他照镜子确认再下剪',
          tags: ['精力-8', '口碑+7', '良心+4', '资金+35'],
          effect: { energy: -8, rep: 7, conscience: 4, money: 35 },
          feedback: '小伙连夸你懂行：「全城只有你听懂啥叫一点点！」还多转了小费。'
        },
        {
          label: '凭经验三下五除二推完省时间',
          tags: ['精力-3', '资金+20', '口碑-4'],
          effect: { energy: -3, money: 20, rep: -4 },
          feedback: '小伙对着镜子沉默三秒：「行吧……过两周应该能长回来。」'
        }
      ]
    },
    {
      id: 'ev_celebrity_photo',
      minDay: 1,
      avatar: 'student',
      mood: 'excited',
      speaker: '大二男生',
      title: '经典名场面：照着顶流明星剪',
      text: '小伙掏出手机举到你面前，是某顶流男星的精修剧照：「师傅，照这个剪，能一模一样不？」可他头型偏圆、发质又硬又炸。',
      choices: [
        {
          label: '高情商实话实说：按你头骨微调出更帅的同款',
          tags: ['精力-7', '口碑+8', '良心+5', '资金+42'],
          effect: { energy: -7, rep: 8, conscience: 5, money: 42 },
          feedback: '你把两侧压贴、头顶留出纹理，他照镜子乐开花：「比照片还适合我！」'
        },
        {
          label: '顺口忽悠「想跟明星一样得先办卡做软化」',
          tags: ['资金+140', '口碑-8', '办卡+12', '良心-8'],
          effect: { money: 140, rep: -8, cardPush: 12, conscience: -8 },
          feedback: '小伙迷糊着刷了卡，回家一洗头炸成刺猬，在寝室群把你吐槽了个遍。'
        }
      ]
    },
    {
      id: 'ev_gossip_auntie',
      minDay: 1,
      avatar: 'auntie',
      mood: 'smug',
      speaker: '八卦李婶',
      title: '理发椅上的街坊八卦陷阱',
      text: '剪到一半，李婶压低声音凑向镜子：「诶师傅，听说三单元老王家闺女吹了对象，你天天听人聊天，知道内幕不？」旁边正坐着老王的表姐！',
      choices: [
        {
          label: '高情商打圆场：「我只顾着看您这发质好，八卦一概左耳进右耳出！」',
          tags: ['口碑+9', '良心+4', '精力-4', '资金+25'],
          effect: { rep: 9, conscience: 4, energy: -4, money: 25 },
          feedback: '老王表姐暗暗冲你竖大拇指，李婶也被夸得眉开眼笑，两人双双办了预约！'
        },
        {
          label: '顺嘴接茬聊了几句道听途说的传闻',
          tags: ['精力+4', '口碑-9', '良心-5'],
          effect: { energy: 4, rep: -9, conscience: -5 },
          feedback: '话音刚落老王表姐黑着脸摔门走了，整栋楼都说你嘴碎不靠谱！'
        }
      ]
    },
    {
      id: 'ev_card_or_craft',
      minDay: 2,
      avatar: 'office',
      mood: 'neutral',
      speaker: '路过白领',
      title: '灵魂拷问：15元纯剪还是推999年卡',
      text: '结账时新客一脸警惕地捂紧手机：「剪得真不错！说吧，是不是要推销 999 充值卡了？我先说好我不办啊。」',
      choices: [
        {
          label: '笑指价目牌：「咱家只卖手艺不卖卡，扫码付原价就行！」',
          tags: ['口碑+10', '良心+8', '资金+28'],
          effect: { rep: 10, conscience: 8, money: 28 },
          feedback: '白领愣了两秒直接拉了三个同事群推荐你：「终于找到不劝办卡的神仙店！」'
        },
        {
          label: '趁热打铁「今天周年庆充 500 送 300，错过真亏」',
          tags: ['资金+220', '口碑-9', '办卡+15', '良心-9'],
          effect: { money: 220, rep: -9, cardPush: 15, conscience: -9 },
          feedback: '对方架不住软磨硬泡充了值，但出门立马把你的店拉进了「社恐慎入清单」。'
        }
      ]
    },
    {
      id: 'ev_crying_kid',
      minDay: 2,
      avatar: 'auntie',
      mood: 'anxious',
      speaker: '年轻宝妈',
      title: '熊娃剪发嚎啕大哭',
      text: '四岁小男孩一听电推子嗡嗡响就哭得惊天动地，宝妈急得满头大汗：「去了三家店都剪不成，师傅您有办法不？」',
      choices: [
        {
          label: '换静音剪刀 + 掏出棒棒糖讲奥特曼变身故事',
          tags: ['精力-12', '口碑+11', '良心+7', '资金+45'],
          effect: { energy: -12, rep: 11, conscience: 7, money: 45 },
          feedback: '小家伙破涕为笑乖乖坐完，宝妈感动坏了，直接把你推给整个幼儿园妈妈群！'
        },
        {
          label: '婉拒：「哭太凶容易划伤耳朵，还是等大点再来吧」',
          tags: ['精力+2', '口碑-2'],
          effect: { energy: 2, rep: -2 },
          feedback: '宝妈叹口气抱着孩子离开，虽没出事，也错过了一波大好亲子口碑。'
        }
      ]
    },
    {
      id: 'ev_balding_dignity',
      minDay: 2,
      avatar: 'office',
      mood: 'anxious',
      speaker: '程序员老赵',
      title: '保卫最后三千烦恼丝',
      text: '头顶稀疏的程序员小声拜托：「师傅，前面这几缕是我最后的尊严，千万别一推子给我铲成地中海啊……」',
      choices: [
        {
          label: '用轻柔打薄 + 蓬松吹法把发量视觉拉满',
          tags: ['精力-10', '口碑+9', '资金+55', '良心+6'],
          effect: { energy: -10, rep: 9, money: 55, conscience: 6 },
          feedback: '老赵照完镜子眼眶发红：「这手艺值回十张防脱液！」以后每月雷打不动找你。'
        },
        {
          label: '顺势推销高价「草本育发头皮护理套餐」',
          tags: ['资金+180', '口碑-7', '办卡+12', '良心-8'],
          effect: { money: 180, rep: -7, cardPush: 12, conscience: -8 },
          feedback: '虽然多收了一笔护理费，老赵回家发现只是普通薄荷膏，再也没踏进店门。'
        }
      ]
    },
    {
      id: 'ev_own_shampoo',
      minDay: 3,
      avatar: 'auntie',
      mood: 'serious',
      speaker: '精打细算张姨',
      title: '自带洗发水要求砍价',
      text: '张姨拎着半瓶家庭装洗发水进门：「我自己带了洗发水，洗剪吹少算我十块钱呗，反正你也没用你的料！」',
      choices: [
        {
          label: '笑着应下减五块，照样认真热敷按摩五分钟',
          tags: ['资金+18', '口碑+7', '良心+5', '精力-6'],
          effect: { money: 18, rep: 7, conscience: 5, energy: -6 },
          feedback: '张姨本来准备吵一架，结果舒坦得直夸你大气，出门顺手帮你介绍仨邻居！'
        },
        {
          label: '板着脸拒绝：「明码标价不还价，自带洗发水也收原价」',
          tags: ['资金+25', '口碑-4'],
          effect: { money: 25, rep: -4 },
          feedback: '原则守住了，但张姨一边吹头发一边嘟囔你太死板。'
        }
      ]
    },
    {
      id: 'ev_delivery_rain',
      minDay: 3,
      avatar: 'delivery',
      mood: 'anxious',
      speaker: '外卖小哥小马',
      title: '淋雨跑单的外卖小哥',
      text: '午高峰刚过，外卖小哥浑身湿透冲进来：「师傅，头盔压得头发糊眼睛，能十块钱快剪一下不？我两点半还得抢单。」',
      choices: [
        {
          label: '递上热毛巾擦头 + 只收十块还免费帮吹干衣领',
          tags: ['资金+10', '耗材-6', '口碑+10', '良心+9'],
          effect: { money: 10, supply: -6, rep: 10, conscience: 9, energy: -5 },
          feedback: '小马感激得合不拢嘴，次日带了整个骑手站十几个兄弟来你这儿定点理发！'
        },
        {
          label: '按原价收费，公事公办快速推完',
          tags: ['资金+22', '精力-4'],
          effect: { money: 22, energy: -4 },
          feedback: '小马掏钱时略显局促，匆匆道谢骑上电驴奔进雨幕。'
        }
      ]
    },
    {
      id: 'ev_fake_dye_supplier',
      minDay: 4,
      avatar: 'kevin',
      mood: 'smug',
      speaker: '水货推销员',
      title: '三无低价染膏诱惑',
      text: '一个背大包的批发商压低声音：「哥们，我这批无标染发膏和洗发水一折清仓，掺水用客人根本闻不出来，能省一半耗材成本！」',
      choices: [
        {
          label: '当场轰走：「伤客人头皮的昧心货，白送我都不要！」',
          tags: ['资金-45', '耗材+26', '口碑+8', '良心+12'],
          effect: { money: -45, supply: 26, rep: 8, conscience: 12 },
          feedback: '你转头采购了正规大牌耗材，老客一闻香味就知道你用料实在！'
        },
        {
          label: '贪便宜囤一批掺着用，省下耗材费',
          tags: ['耗材+35', '资金-10', '口碑-12', '良心-15'],
          effect: { supply: 35, money: -10, rep: -12, conscience: -15 },
          feedback: '没过两天就有客人反映洗完头皮发痒起屑，街坊议论纷纷！'
        }
      ]
    },
    {
      id: 'ev_power_outage',
      minDay: 4,
      avatar: 'grandpa',
      mood: 'anxious',
      speaker: '修剪到一半的刘叔',
      title: '夏日跳闸！阴阳头危机',
      text: '轰隆一声，整条老街突然停电！电推子戛然而止，刘叔左半边刚推白、右半边还毛茸茸，急得直拍扶手：「这让我咋出门见人啊！」',
      choices: [
        {
          label: '掏出压箱底的老式手动轧推 + 剪刀精修完右半边',
          tags: ['精力-14', '口碑+12', '良心+8', '资金+45'],
          effect: { energy: -14, rep: 12, conscience: 8, money: 45 },
          feedback: '满头大汗纯手工剪得比电推还匀称！围观街坊集体鼓掌：「老师傅真功夫！」'
        },
        {
          label: '摊手致歉送顶鸭舌帽，让刘叔来电再回来补',
          tags: ['资金-20', '口碑-5'],
          effect: { money: -20, rep: -5 },
          feedback: '刘叔戴着鸭舌帽憋屈地走了，念叨着差点成全街笑柄。'
        }
      ]
    },
    {
      id: 'ev_elderly_home_cut',
      minDay: 5,
      avatar: 'grandpa',
      mood: 'neutral',
      speaker: '老街坊陈奶奶',
      title: '拄拐老伴下不了楼',
      text: '八十岁的陈奶奶颤巍巍摸到门口：「孩子，我家老头子腿脚不便下不了四楼，能不能抽空上门帮他剪一下，我多给你加十块钱……」',
      choices: [
        {
          label: '趁午休背上工具包上门义剪，一分钱不收',
          tags: ['精力-14', '口碑+14', '良心+14'],
          effect: { energy: -14, rep: 14, conscience: 14 },
          feedback: '老两口硬塞给你一袋自家晒的红枣，整栋家属院都把你夸成了活雷锋！'
        },
        {
          label: '店里太忙脱不开身，帮她联系社区义工队',
          tags: ['精力-3', '口碑+3', '良心+3'],
          effect: { energy: -3, rep: 3, conscience: 3 },
          feedback: '虽没亲自跑一趟，但热心帮忙牵线也让陈奶奶连声道谢。'
        }
      ]
    },
    {
      id: 'ev_groom_emergency',
      minDay: 6,
      avatar: 'office',
      mood: 'anxious',
      speaker: '准新郎阿斌',
      title: '婚礼前夜紧急救场',
      text: '晚上九点刚要拉卷帘门，准新郎冲进来快哭了：「明早六点接亲，刚在别家被剪成狗啃刘海，师傅求你连夜救救我！」',
      choices: [
        {
          label: '重开灯牌加班一小时，用纹理层次化腐朽为神奇',
          tags: ['精力-16', '资金+160', '口碑+13', '良心+8'],
          effect: { energy: -16, money: 160, rep: 13, conscience: 8 },
          feedback: '新郎照镜子差点给你鞠躬，直接塞来喜糖和 ¥160 大红包，婚礼当天全伴郎团都夸！'
        },
        {
          label: '精疲力竭实在撑不住，婉言劝他明早再来',
          tags: ['精力+8', '口碑-3'],
          effect: { energy: 8, rep: -3 },
          feedback: '你保住了今晚的睡眠，但看着新郎失魂落魄的背影心里多少有些过意不去。'
        }
      ]
    },
    {
      id: 'ev_gaokao_luck',
      minDay: 6,
      avatar: 'student',
      mood: 'excited',
      speaker: '高三备考生',
      title: '考前「从头开始」鸿运头',
      text: '还有三天模拟考，几个高三男生结伴来剃精神短发，笑着说：「师傅，听说你这儿手艺旺人，帮我们剪个金榜题名头！」',
      choices: [
        {
          label: '每人打八折精剪 + 附赠手写「稳过」红纸签',
          tags: ['资金+65', '精力-12', '口碑+10', '良心+7'],
          effect: { money: 65, energy: -12, rep: 10, conscience: 7 },
          feedback: '少年们精神抖擞地合了影，你这小店瞬间成了附近中学的「考前祈福理发圣地」！'
        },
        {
          label: '趁机推出高价「状元定型造型套餐」',
          tags: ['资金+130', '口碑-5', '办卡+8', '良心-5'],
          effect: { money: 130, rep: -5, cardPush: 8, conscience: -5 },
          feedback: '学生家长觉得收得有点贵，虽没明说，下次却没再带娃光顾。'
        }
      ]
    },
    {
      id: 'ev_sanitation_morning',
      minDay: 7,
      avatar: 'grandpa',
      mood: 'happy',
      speaker: '环卫李大叔',
      title: '清晨六点的扫街人',
      text: '清早刚开店，门口扫了五年大街的环卫李大叔站在门外搓手犹豫，怕身上灰大弄脏你的椅子。',
      choices: [
        {
          label: '热情拉进店：「每周二环卫师傅一律免费理发喝热茶！」',
          tags: ['精力-8', '耗材-5', '口碑+13', '良心+14'],
          effect: { energy: -8, supply: -5, rep: 13, conscience: 14 },
          feedback: '路过买早点的年轻人拍下暖心一幕发到同城，你的小店好评刷爆评论区！'
        },
        {
          label: '客气招呼入座，按正常半价收费',
          tags: ['资金+10', '口碑+4', '良心+4'],
          effect: { money: 10, rep: 4, conscience: 4 },
          feedback: '大叔连声道谢，走前还帮你把门口落叶扫得一干二净。'
        }
      ]
    },
    {
      id: 'ev_water_too_hot',
      minDay: 7,
      avatar: 'auntie',
      mood: 'angry',
      speaker: '急性子顾客',
      title: '洗头水温突变风波',
      text: '热水器水压忽高忽低，冲水时突然烫了一下客人后颈，对方猛地坐起来发火：「搞什么呢！存心烫人是不是！」',
      choices: [
        {
          label: '立刻冷毛巾冰敷致歉 + 本单全免并检修恒温阀',
          tags: ['资金-45', '口碑+7', '良心+8', '精力-6'],
          effect: { money: -45, rep: 7, conscience: 8, energy: -6 },
          feedback: '态度诚恳处理利落，客人消了气反而不好意思：「小店遇到事不推诿，我认你！」'
        },
        {
          label: '辩解「是老小区水压问题不是我故意的」',
          tags: ['口碑-11', '良心-6'],
          effect: { rep: -11, conscience: -6 },
          feedback: '双方吵得面红耳赤，旁边排队的两个顾客默默起身走了。'
        }
      ]
    },
    {
      id: 'ev_breakup_haircut',
      minDay: 8,
      avatar: 'blogger',
      mood: 'anxious',
      speaker: '失恋姑娘',
      title: '冲动剪短发的深夜姑娘',
      text: '姑娘眼眶通红冲进店里，一把抓起及腰长发：「跟前任掰了，师傅一刀给我剪到耳根，全剪掉！」',
      choices: [
        {
          label: '先递温水聊五分钟，帮她改成干练减龄的锁骨发留余地',
          tags: ['精力-10', '资金+78', '口碑+11', '良心+8'],
          effect: { energy: -10, money: 78, rep: 11, conscience: 8 },
          feedback: '她照镜子露出释怀的笑：「谢谢师傅没让我冲动后悔，新发型超飒！」'
        },
        {
          label: '不废话直接咔嚓一刀推成超短寸',
          tags: ['精力-3', '资金+35', '口碑-5'],
          effect: { energy: -3, money: 35, rep: -5 },
          feedback: '第二天姑娘冷静下来看着短寸直抹眼泪，发动态劝闺蜜剪头前先冷静。'
        }
      ]
    },
    {
      id: 'ev_groupon_trap',
      minDay: 8,
      avatar: 'kevin',
      mood: 'smug',
      speaker: '团购业务员',
      title: '低价引流券刷单诱惑',
      text: '平台地推劝你上线「9.9元洗剪吹」引流券：「先用低价骗进店，坐下再加收造型费和精华费，隔壁都这么干，流量涨得飞快！」',
      choices: [
        {
          label: '拒绝套路券，只挂真实透明的明码套餐',
          tags: ['口碑+9', '良心+9', '资金+30'],
          effect: { rep: 9, conscience: 9, money: 30 },
          feedback: '虽然少了噱头点击，但点进来的全是高转化回头客，评价清一色「绝无隐形消费」！'
        },
        {
          label: '上线低价引流券，进店再找理由加项目',
          tags: ['资金+240', '口碑-13', '办卡+16', '良心-14'],
          effect: { money: 240, rep: -13, cardPush: 16, conscience: -14 },
          feedback: '短期流水猛增，但平台差评瞬间涌出「9.9进来199出去，纯纯避雷」！'
        }
      ]
    },
    {
      id: 'ev_natural_curl_onecut',
      minDay: 9,
      avatar: 'blogger',
      mood: 'excited',
      speaker: '时髦白领',
      title: '沙发自来卷强求「一刀切」',
      text: '客人拿着网红直发「一刀切」图指名要剪，可你一摸发现她是严重自然卷，硬剪一刀切回家一睡立马炸成三角形！',
      choices: [
        {
          label: '耐心拆解发质原理，设计修饰脸型的层次纹理剪',
          tags: ['精力-11', '资金+85', '口碑+10', '良心+6'],
          effect: { energy: -11, money: 85, rep: 10, conscience: 6 },
          feedback: '吹干后自然垂顺又有型，客人惊叹：「以前五家店都没告诉我真相，你太专业了！」'
        },
        {
          label: '顺着客人要求一刀切完，顺手推销昂贵蛋白矫正卡',
          tags: ['资金+210', '口碑-7', '办卡+14', '良心-7'],
          effect: { money: 210, rep: -7, cardPush: 14, conscience: -7 },
          feedback: '多收了一笔护理卡钱，但客人总觉得被套路了。'
        }
      ]
    },
    {
      id: 'ev_signboard_inspect',
      minDay: 10,
      avatar: 'office',
      mood: 'serious',
      speaker: '街区管理员',
      title: '老街门头规范整治',
      text: '老街统一规范市容，管理员提醒你门口外摆的旧灯箱有点占盲道，需要花钱收进门廊并重刷门头。',
      choices: [
        {
          label: '主动花 ¥120 收进门廊，顺手把三色灯柱擦得锃亮',
          tags: ['资金-120', '口碑+8', '良心+5'],
          effect: { money: -120, rep: 8, conscience: 5 },
          feedback: '门面立马干净透亮，盲道通畅，连管理员都夸你是整条街最规矩的老板！'
        },
        {
          label: '先挪一挪应付检查，等晚上再摆出来拉客',
          tags: ['口碑-6', '良心-5', '资金-60'],
          effect: { rep: -6, conscience: -5, money: -60 },
          feedback: '隔天复查被开了整改单，既赔了罚款又丢了体面。'
        }
      ]
    },
    {
      id: 'ev_hot_clipper_complaint',
      minDay: 11,
      avatar: 'grandpa',
      mood: 'angry',
      speaker: '讲究的马大爷',
      title: '推子发烫夹头发！',
      text: '连剪五位客人没给刀头滴润滑油，马大爷一缩脖子：「哎哟！你这推子发烫还扯毛，老家伙该换刀头了吧！」',
      choices: [
        {
          label: '立刻停手致歉，花 ¥90 换上全新陶瓷静音刀头并彻底消毒',
          tags: ['资金-90', '耗材+18', '口碑+9', '良心+6'],
          effect: { money: -90, supply: 18, rep: 9, conscience: 6 },
          feedback: '新刀头冰凉顺滑不夹毛，马大爷满意点头：「工欲善其事，这钱花得值！」'
        },
        {
          label: '喷点冷水凑合继续推完',
          tags: ['精力-4', '口碑-8', '良心-5'],
          effect: { energy: -4, rep: -8, conscience: -5 },
          feedback: '刀头越推越涩，马大爷剪完揉着后脑勺直摇头。'
        }
      ]
    },
    {
      id: 'ev_forgot_phone_credit',
      minDay: 11,
      avatar: 'grandpa',
      mood: 'anxious',
      speaker: '老街坊孙叔',
      title: '剪完发现忘带手机',
      text: '剪完清爽寸头，孙叔浑身摸兜一脸尴尬：「糟了，出门遛弯忘带手机和零钱，我把钥匙押这儿回家拿行不？」',
      choices: [
        {
          label: '摆手笑道：「老街坊押啥钥匙，下次路过顺手给就行！」',
          tags: ['口碑+9', '良心+8', '人情回馈+60'],
          effect: { rep: 9, conscience: 8, money: 60 },
          feedback: '不到十分钟孙叔不仅送来双倍理发钱，还顺手提来两斤刚摘的新鲜橘子！'
        },
        {
          label: '坚持让孙叔写欠条留手机号才放行',
          tags: ['资金+25', '口碑-6'],
          effect: { money: 25, rep: -6 },
          feedback: '钱是没丢，但老街坊之间那股热乎劲儿顿时冷了一截。'
        }
      ]
    },
    {
      id: 'ev_holiday_price_hike',
      minDay: 12,
      avatar: 'auntie',
      mood: 'serious',
      speaker: '排队长龙',
      title: '节前涨价风波：跟风翻倍还是稳价？',
      text: '小长假前夕全城理发店集体贴出「节前涨价 50%」告示，门口排起长队，街坊们探头问你：「老板，你家今天涨不涨？」',
      choices: [
        {
          label: '挂出大红牌：「老街坊一律不涨价，辛苦点多剪两小时！」',
          tags: ['精力-16', '资金+145', '口碑+14', '良心+12'],
          effect: { energy: -16, money: 145, rep: 14, conscience: 12 },
          feedback: '队排到巷口却人人笑脸相迎，全街都说你做生意厚道，客流口碑双丰收！'
        },
        {
          label: '随行就市涨价 50%，趁旺季狠收一波',
          tags: ['资金+260', '口碑-10', '良心-8', '精力-10'],
          effect: { money: 260, rep: -10, conscience: -8, energy: -10 },
          feedback: '当天营业额漂亮极了，但老客们嘟囔着「果然做大了就开始割街坊」。'
        }
      ]
    },
    {
      id: 'ev_retired_cadre_story',
      minDay: 12,
      avatar: 'grandpa',
      mood: 'happy',
      speaker: '退休老赵头',
      title: '老理发椅上的岁月故事',
      text: '退休老工程师每次来都要用老式热毛巾敷脸、听你慢慢修剪，聊起八十年代国营理发馆的讲究，问你还记不记得「双面刀片刮胡子」的老规矩。',
      choices: [
        {
          label: '认真奉上三遍热敷 + 细腻修面，陪他唠完这半小时',
          tags: ['精力-10', '耗材-8', '口碑+11', '资金+80', '良心+7'],
          effect: { energy: -10, supply: -8, rep: 11, money: 80, conscience: 7 },
          feedback: '老工程师感动不已，不仅多付了茶水费，还把老干部活动中心二十多位老伙计全介绍过来！'
        },
        {
          label: '笑说现在都讲效率，快刀斩乱麻十分钟搞定',
          tags: ['资金+35', '精力-3', '口碑-3'],
          effect: { money: 35, energy: -3, rep: -3 },
          feedback: '老人默默起身结账，眼神里闪过一丝落寞。'
        }
      ]
    },
    {
      id: 'ev_hygiene_check',
      minDay: 13,
      avatar: 'office',
      mood: 'serious',
      speaker: '卫生巡查员',
      title: '毛巾消毒与卫生评级突检',
      text: '卫生部门突击抽查理发工具紫外线消毒柜、一客一换围布和毛巾清洁度，评级牌直接挂在店门口！',
      choices: [
        {
          label: '自信敞开消毒柜与耗材账本接受全项检查',
          tags: ['耗材-10', '资金-60', '口碑+12', '良心+8'],
          effect: { supply: -10, money: -60, rep: 12, conscience: 8 },
          feedback: '顺利拿下「A级微笑卫生示范店」金牌！顾客进门第一眼就放心！'
        },
        {
          label: '临时手忙脚乱把旧毛巾藏进储物柜',
          tags: ['口碑-10', '资金-120', '良心-8'],
          effect: { rep: -10, money: -120, conscience: -8 },
          feedback: '巡查员一眼看出端倪，当场开具整改警告，门口围观客人直摇头。'
        }
      ]
    },
    {
      id: 'ev_naughty_kid_wax',
      minDay: 14,
      avatar: 'auntie',
      mood: 'anxious',
      speaker: '尴尬的家长',
      title: '熊孩子打翻整排发蜡柜',
      text: '一位妈妈剪发时没看住孩子，小孩把展示架上三盒进口发油摔得粉碎，妈妈面露窘迫：「这……多少钱我赔吧。」',
      choices: [
        {
          label: '先蹲下检查孩子有没有划伤手，只象征性收个进货成本',
          tags: ['资金-45', '耗材-12', '口碑+11', '良心+10'],
          effect: { money: -45, supply: -12, rep: 11, conscience: 10 },
          feedback: '妈妈眼眶一热，不仅按原价偷偷扫了款，还逢人便夸你是这条街最有格局的老板！'
        },
        {
          label: '按三倍零售标价索赔，一分不让',
          tags: ['资金+140', '口碑-9', '良心-7'],
          effect: { money: 140, rep: -9, conscience: -7 },
          feedback: '对方咬牙付了钱，但一出门就把争执视频发到了小区业主群。'
        }
      ]
    },
    {
      id: 'ev_snowstorm_open',
      minDay: 14,
      avatar: 'delivery',
      mood: 'anxious',
      speaker: '风雪中的熟客',
      title: '寒潮大雪：开门还是歇业？',
      text: '气温骤降零下八度，整条商业街闭门谢客，但你的预约簿上还有四位明天要出差赶早班机的老客。',
      choices: [
        {
          label: '踩雪开暖气照常营业，门口多煮一锅红糖姜水',
          tags: ['精力-15', '资金+180', '口碑+13', '良心+9'],
          effect: { energy: -15, money: 180, rep: 13, conscience: 9 },
          feedback: '四位老客踏雪而来感动坏了，直说「以后哪怕搬去城西也要开车找你剪头」！'
        },
        {
          label: '发消息改约后天，关门在家踏实睡个回笼觉',
          tags: ['精力+26', '口碑-3'],
          effect: { energy: 26, rep: -3 },
          feedback: '养足了精神头，虽少收一天营业额，但浑身疲惫一扫而空。'
        }
      ]
    },
    {
      id: 'ev_viral_checkin',
      minDay: 15,
      avatar: 'blogger',
      mood: 'excited',
      speaker: '同城穿搭博主',
      title: '同城热搜！素人爆改挑战',
      text: '一位本地小有名气的博主带着不修边幅的宅男摄影师登门：「老板，敢不敢接『30分钟素人变男神』挑战？全程一镜到底不切画面！」',
      choices: [
        {
          label: '接下挑战！亮出剪刀推子组合技，零滤镜原地爆改',
          tags: ['精力-15', '资金+260', '口碑+15', '良心+6'],
          effect: { energy: -15, money: 260, rep: 15, conscience: 6 },
          feedback: '改造前后判若两人，同城播放量直冲榜首，第二天预约电话被打爆！'
        },
        {
          label: '趁镜头顺便植入自家「限时大额充值卡」口播',
          tags: ['资金+320', '口碑-10', '办卡+18', '良心-10'],
          effect: { money: 320, rep: -10, cardPush: 18, conscience: -10 },
          feedback: '弹幕瞬间刷屏「原本冲着纯手艺来的，怎么又推卡了」，路人缘掉了一截。'
        }
      ]
    },
    {
      id: 'ev_utility_hike',
      minDay: 16,
      avatar: 'office',
      mood: 'serious',
      speaker: '物业经理',
      title: '商业水电临时调价',
      text: '物业发来通知，老旧商铺线路改造需要每户分摊一笔增容费，同时水电单价略有上调。',
      choices: [
        {
          label: '爽快配合改造并顺手升级店里节能暖光射灯',
          tags: ['资金-180', '口碑+7', '耗材+10'],
          effect: { money: -180, rep: 7, supply: 10 },
          feedback: '升级后的暖光打在镜前质感飙升，客人自拍个个显白显高级！'
        },
        {
          label: '联合街坊商户据理力争谈下透明分摊方案',
          tags: ['精力-10', '资金-70', '口碑+8', '良心+6'],
          effect: { energy: -10, money: -70, rep: 8, conscience: 6 },
          feedback: '你代表整条街把虚高费用砍掉一半，左右邻居全都对你服气得不行！'
        }
      ]
    },
    {
      id: 'ev_nursing_home_invite',
      minDay: 17,
      avatar: 'grandpa',
      mood: 'happy',
      speaker: '敬老院院长',
      title: '敬老院重阳义剪邀请',
      text: '街道敬老院发来邀请，希望你带工具去给二十多位失能老人义务理发，代价是歇业半天少接散客。',
      choices: [
        {
          label: '挂出歇业牌带队义剪，让老人们清清爽爽过节',
          tags: ['精力-16', '耗材-12', '口碑+18', '良心+16'],
          effect: { energy: -16, supply: -12, rep: 18, conscience: 16 },
          feedback: '本地晚报拍下你弯腰细心剪发的照片登上头版，全城都知道你的金字招牌！'
        },
        {
          label: '店里预约已满，捐出一箱优质洗护用品表心意',
          tags: ['资金-150', '口碑+7', '良心+6'],
          effect: { money: -150, rep: 7, conscience: 6 },
          feedback: '既没耽误老客预约，又把温暖送进了敬老院，两头周全。'
        }
      ]
    },
    {
      id: 'ev_franchise_pie',
      minDay: 18,
      avatar: 'kevin',
      mood: 'smug',
      speaker: '快招加盟顾问',
      title: '连锁品牌画大饼招商',
      text: '西装革履的招商总监来访：「你的店现在人气这么旺，不如挂我们『快剪星云』牌子收加盟费，一套模式复制十家，躺着数钱！」',
      choices: [
        {
          label: '清醒婉拒：「理发拼的是手艺人心，挂牌割加盟商的事我不干」',
          tags: ['口碑+10', '良心+12', '精力+4'],
          effect: { rep: 10, conscience: 12, energy: 4 },
          feedback: '你把心沉回剪刀与顾客身上，真正扎实的好手艺才是最硬的护城河。'
        },
        {
          label: '先收一笔品牌授权顾问费试试水',
          tags: ['资金+520', '口碑-12', '办卡+15', '良心-14'],
          effect: { money: 520, rep: -12, cardPush: 15, conscience: -14 },
          feedback: '账上进了一大笔钱，可贴牌加盟店手艺参差不齐，连累你总店挨了不少骂。'
        }
      ]
    },
    {
      id: 'ev_mystery_judge',
      minDay: 19,
      avatar: 'chief_guest',
      mood: 'neutral',
      speaker: '低调中年人',
      title: '神秘暗访评委：无推销盲测',
      text: '一位穿着朴素的中年人静静坐上理发椅，只说「按你觉得最适合我的来」，却全程不动声色观察你的手法、卫生与服务细节。',
      choices: [
        {
          label: '拿出十二分专注，修剪吹风零推销、收尾细致清碎发',
          tags: ['精力-14', '资金+220', '口碑+16', '良心+10'],
          effect: { energy: -14, money: 220, rep: 16, conscience: 10 },
          feedback: '结账时他亮出「市美发协会金剪刀评审」名片，破格给你签发决赛直通卡！'
        },
        {
          label: '看他穿得普通，随手快推完顺嘴问句要不要充卡',
          tags: ['资金+45', '口碑-12', '办卡+10', '良心-8'],
          effect: { money: 45, rep: -12, cardPush: 10, conscience: -8 },
          feedback: '对方礼貌微笑离开，你在评委暗访表上被画了个醒目的减分叉。'
        }
      ]
    },
    {
      id: 'ev_sideburn_crisis',
      minDay: 19,
      avatar: 'office',
      mood: 'angry',
      speaker: '挑剔客户',
      title: '危机公关：鬓角手抖差两毫米',
      text: '门口突然一声刺耳鸣笛，你手腕一抖，客人左鬓角多推上去了两毫米！镜子里的他眼神瞬间锐利起来。',
      choices: [
        {
          label: '主动坦白不隐瞒，顺势将两侧微调成利落渐变并免单致歉',
          tags: ['资金-60', '口碑+8', '良心+10', '精力-8'],
          effect: { money: -60, rep: 8, conscience: 10, energy: -8 },
          feedback: '调整后的渐变反而更精神！客人佩服你的坦荡与手艺，坚持按原价扫了码！'
        },
        {
          label: '硬撑说「本来就是流行不对称潮流款」糊弄过去',
          tags: ['资金+65', '口碑-13', '良心-10'],
          effect: { money: 65, rep: -13, conscience: -10 },
          feedback: '客人回家越看越气，发了长图帖挂你「把翻车说成潮流」，口碑大跌！'
        }
      ]
    },
    {
      id: 'ev_wedding_crew_booking',
      minDay: 21,
      avatar: 'blogger',
      mood: 'excited',
      speaker: '伴郎团代表',
      title: '全套伴郎团高定造型单',
      text: '八位帅气伴郎组团找上门，明天早上要拍高端接亲大片，点名要全员定制美式油头与碎盖，预算充足但要求极高！',
      choices: [
        {
          label: '全力接单！按每人脸型逐一精修定型',
          tags: ['精力-20', '耗材-18', '资金+680', '口碑+14'],
          effect: { energy: -20, supply: -18, money: 680, rep: 14, conscience: 6 },
          feedback: '八位伴郎一字排开帅出大片感，摄影师现场求合作，这一单直接让你名扬半座城！'
        },
        {
          label: '精力有限只接最核心的伴郎与新郎，保证个个精品',
          tags: ['精力-10', '耗材-8', '资金+320', '口碑+8'],
          effect: { energy: -10, supply: -8, money: 320, rep: 8, conscience: 5 },
          feedback: '量力而行把每一颗头都剪成作品，客户对你专业克制的态度赞赏有加。'
        }
      ]
    },
    {
      id: 'ev_local_tv_interview',
      minDay: 24,
      avatar: 'blogger',
      mood: 'excited',
      speaker: '民生频道记者',
      title: '城市民生频道专访邀约',
      text: '本地民生栏目《烟火手艺人》扛着摄像机找上门，想把你从老槐树一把推子做到如今的故事拍成专题片，明晚黄金档播出！',
      choices: [
        {
          label: '请来王大爷和老街坊一起出镜，把功劳归给街坊信任',
          tags: ['精力-10', '口碑+18', '良心+12', '资金+420'],
          effect: { energy: -10, rep: 18, conscience: 12, money: 420 },
          feedback: '节目播出当晚全城热议，老槐树理发店成了这座城市最有温度的匠心符号！'
        },
        {
          label: '重点展示高档装潢与总监头衔，打造奢华形象',
          tags: ['资金+580', '口碑+4', '办卡+10'],
          effect: { money: 580, rep: 4, cardPush: 10 },
          feedback: '吸引了一批高客单潮客预约，但老街坊看着电视笑说你现在越来越洋气了。'
        }
      ]
    }
  ];
})();
