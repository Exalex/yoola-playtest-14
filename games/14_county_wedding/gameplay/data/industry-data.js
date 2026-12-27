(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 25天县城腊月婚庆黄金历法：真实还原黄道吉日溢价与淡季养队节奏
  var CALENDAR = [
    { day: 1, lunar: '腊月初一', tag: '宜嫁娶', auspicious: 'good', mult: 1.35, note: '开张大吉，村东头急单抢吉时！' },
    { day: 2, lunar: '腊月初二', tag: '平常淡日', auspicious: 'calm', mult: 0.95, note: '淡日适合囤鲜货、谈班底、养精力' },
    { day: 3, lunar: '腊月初三', tag: '宜嫁娶', auspicious: 'good', mult: 1.45, note: '返乡潮初起，温情村宴咨询多' },
    { day: 4, lunar: '腊月初四', tag: '平常淡日', auspicious: 'calm', mult: 0.92, note: '淡季班底保底费照付，精打细算' },
    { day: 5, lunar: '腊月初五', tag: '大考·月结', auspicious: 'exam', mult: 1.60, note: '房租与班底保底结账日！' },
    { day: 6, lunar: '腊月初六', tag: '特吉黄道', auspicious: 'peak', mult: 2.35, note: '六六大顺黄道吉日，档期溢价暴涨！' },
    { day: 7, lunar: '腊月初七', tag: '平常淡日', auspicious: 'calm', mult: 0.90, note: '大吉之后小歇，注意冷链防鲜货损耗' },
    { day: 8, lunar: '腊月初八', tag: '腊八双喜', auspicious: 'peak', mult: 2.50, note: '腊八双喜扎堆，司仪婚车一席难求！' },
    { day: 9, lunar: '腊月初九', tag: '宜嫁娶', auspicious: 'good', mult: 1.40, note: '县城酒店风波暗涌，小心同行封杀' },
    { day: 10, lunar: '腊月初十', tag: '大考·暴雪', auspicious: 'exam', mult: 1.85, note: '寒潮暴雪预警！喜棚婚车迎来硬仗！' },
    { day: 11, lunar: '腊月十一', tag: '平常淡日', auspicious: 'calm', mult: 0.95, note: '雪后清场补鲜货，调和人情好时机' },
    { day: 12, lunar: '腊月十二', tag: '特吉黄道', auspicious: 'peak', mult: 2.65, note: '十二红鸾星动，全县迎亲车队排长龙！' },
    { day: 13, lunar: '腊月十三', tag: '宜嫁娶', auspicious: 'good', mult: 1.50, note: '乡厨流水席口碑扩散，周边村镇来电' },
    { day: 14, lunar: '腊月十四', tag: '宜嫁娶', auspicious: 'good', mult: 1.65, note: '同城短视频风起，好口碑迎来大回响' },
    { day: 15, lunar: '腊月十五', tag: '大考·封杀', auspicious: 'exam', mult: 2.10, note: '月圆大考：皇冠婚庆全城围剿来袭！' },
    { day: 16, lunar: '腊月十六', tag: '特吉黄道', auspicious: 'peak', mult: 2.80, note: '十六满月黄道，婚庆行情飙至高点！' },
    { day: 17, lunar: '腊月十七', tag: '宜嫁娶', auspicious: 'good', mult: 1.55, note: '岁末迎亲密集，亲家礼数最需稳住' },
    { day: 18, lunar: '腊月十八', tag: '特吉黄道', auspicious: 'peak', mult: 2.90, note: '腊月十八发发发，返乡大户扎堆办席！' },
    { day: 19, lunar: '腊月十九', tag: '平常淡日', auspicious: 'calm', mult: 1.00, note: '大战前夕最后喘息，升级礼堂囤足鲜货' },
    { day: 20, lunar: '腊月二十', tag: '大考·百桌', auspicious: 'exam', mult: 2.40, note: '省城回乡百桌豪门双喜大单考验！' },
    { day: 21, lunar: '腊月廿一', tag: '宜嫁娶', auspicious: 'good', mult: 1.65, note: '县城格局初定，各方人脉前来拜会' },
    { day: 22, lunar: '腊月廿二', tag: '特吉黄道', auspicious: 'peak', mult: 2.95, note: '小年前双喜临门，花车流水席爆满！' },
    { day: 23, lunar: '腊月廿三', tag: '小年大吉', auspicious: 'peak', mult: 3.00, note: '小年祭灶喜事巅峰，溢价直冲3倍！' },
    { day: 24, lunar: '腊月廿四', tag: '宜嫁娶', auspicious: 'good', mult: 1.80, note: '决战前夜，全县媒婆与乡亲热议十里红妆' },
    { day: 25, lunar: '腊月廿五', tag: '终局·总决战', auspicious: 'exam', mult: 3.20, note: '腊月廿五全城联姻大典，一战定传奇！' }
  ];

  // 5阶店铺建筑与仪仗肉眼可见跃升
  var SHOP_TIERS = [
    {
      tier: 1,
      key: 'tier-1-stall',
      name: '红绸三轮礼单摊',
      shortName: '三轮礼单摊',
      threshold: 0,
      capacity: 40,
      bonusMult: 1.0,
      desc: '老街口支起红布棚，扎花电动三轮跑遍十里八村'
    },
    {
      tier: 2,
      key: 'tier-2-shop',
      name: '金穗喜庆门市部',
      shortName: '喜庆门市部',
      threshold: 3500,
      capacity: 65,
      bonusMult: 1.22,
      desc: '临街红漆木门面挂金字，气球双喜拱门体面迎客'
    },
    {
      tier: 3,
      key: 'tier-3-pavilion',
      name: '乡村美学流水席大棚',
      shortName: '美学流水席',
      threshold: 14000,
      capacity: 95,
      bonusMult: 1.48,
      desc: '自建国潮红金喜棚与八大碗灶台，唢呐花车响彻全镇'
    },
    {
      tier: 4,
      key: 'tier-4-hall',
      name: '凤凰于飞金匾大礼堂',
      shortName: '金匾大礼堂',
      threshold: 36000,
      capacity: 135,
      bonusMult: 1.82,
      desc: '琉璃飞檐喜宴大楼配LED大屏，八车迎亲仪仗惊艳全县'
    },
    {
      tier: 5,
      key: 'tier-5-palace',
      name: '十里红妆县城婚庆总殿',
      shortName: '十里红妆总殿',
      threshold: 75000,
      capacity: 200,
      bonusMult: 2.30,
      desc: '凤冠霞帔重檐总殿，花轿红毯百车齐发，名震方圆百里'
    }
  ];

  // 四大婚庆核心班底资源（每日排兵布阵勾选，有日薪成本也有强力加成）
  var CREW_ROLES = [
    {
      id: 'mc',
      name: '金牌司仪',
      icon: '🎤',
      dailyFee: 240,
      repBonus: 4,
      incomeBonus: 0.22,
      crisisTag: '控场接梗+防冷场',
      accent: '#E85C7A'
    },
    {
      id: 'suona',
      name: '唢呐乐队',
      icon: '🎺',
      dailyFee: 280,
      repBonus: 3,
      incomeBonus: 0.28,
      crisisTag: '气氛拉满+镇场压噪',
      accent: '#F4C65D'
    },
    {
      id: 'chef',
      name: '流水席大厨',
      icon: '🍲',
      dailyFee: 320,
      repBonus: 5,
      incomeBonus: 0.34,
      crisisTag: '八大碗硬菜+省鲜料',
      accent: '#E68A2E'
    },
    {
      id: 'fleet',
      name: '红绸婚车队',
      icon: '🚘',
      dailyFee: 380,
      repBonus: 4,
      incomeBonus: 0.42,
      crisisTag: '豪门排面+备车防坐地起价',
      accent: '#D92B38'
    }
  ];

  // 4种档次喜宴接单方案
  var WEDDING_TIERS = [
    {
      id: 'village_warm',
      name: '村头温情简宴',
      subtitle: '小巧暖心·零门槛攒口碑',
      baseRevenue: 1180,
      stockNeed: 12,
      energyCost: 14,
      minRep: 0,
      minTier: 1,
      repGain: 5,
      conscienceGain: 3,
      tag: '稳口碑'
    },
    {
      id: 'rural_feast',
      name: '乡村美学流水席',
      subtitle: '八大碗热席·大厨唢呐高溢价',
      baseRevenue: 2350,
      stockNeed: 24,
      energyCost: 20,
      minRep: 20,
      minTier: 1,
      repGain: 6,
      conscienceGain: 2,
      tag: '高人气'
    },
    {
      id: 'county_fleet',
      name: '县城体面花车宴',
      subtitle: '双喜头车方阵·吉日翻倍进账',
      baseRevenue: 4100,
      stockNeed: 36,
      energyCost: 26,
      minRep: 42,
      minTier: 2,
      repGain: 7,
      conscienceGain: 1,
      tag: '吉日暴涨'
    },
    {
      id: 'grand_dowry',
      name: '百桌十里红妆宴',
      subtitle: '全城瞩目豪门大典·封神冲刺',
      baseRevenue: 7400,
      stockNeed: 52,
      energyCost: 34,
      minRep: 64,
      minTier: 3,
      repGain: 10,
      conscienceGain: 2,
      tag: '豪门冲榜'
    }
  ];

  // 6种婚礼现场突发救场危机（微操点击化解）
  var CRISIS_TYPES = [
    { id: 'audio', title: '音响啸叫断电!', action: '速切备用麦', crew: 'mc', tipBonus: 260, repBonus: 3, failRep: -4, color: '#FF6B4A' },
    { id: 'awkward', title: '公婆致辞卡壳!', action: '司仪秒接梗', crew: 'mc', tipBonus: 240, repBonus: 4, failRep: -3, color: '#F4A63A' },
    { id: 'prank', title: '奇葩闹婚起哄!', action: '礼貌拦场护亲', crew: 'suona', tipBonus: 310, repBonus: 5, failRep: -6, color: '#E84A5F' },
    { id: 'car_extort', title: '头车坐地起价!', action: '换备车赶走', crew: 'fleet', tipBonus: 360, repBonus: 5, failRep: -5, color: '#D92B38' },
    { id: 'dish_late', title: '压轴肘子晚出锅!', action: '猛火催灶上硬菜', crew: 'chef', tipBonus: 290, repBonus: 4, failRep: -4, color: '#E68A2E' },
    { id: 'arch_wind', title: '大风吹歪拱门!', action: '紧绳加固门面', crew: 'suona', tipBonus: 250, repBonus: 3, failRep: -4, color: '#45A29E' }
  ];

  // 4条永久工坊升级线（多流派构筑）
  var UPGRADES = [
    {
      id: 'mc_studio',
      name: '金牌司仪话术院',
      icon: '🎤',
      maxLevel: 5,
      baseCost: 900,
      costScale: 1.75,
      desc: '每级延长救场时限+0.8秒，每场喜宴口碑+2'
    },
    {
      id: 'cold_chain',
      name: '保鲜冷链大冰柜',
      icon: '❄️',
      maxLevel: 5,
      baseCost: 850,
      costScale: 1.72,
      desc: '每级大幅降低隔夜鲜货损耗，备货上限+18'
    },
    {
      id: 'red_fleet',
      name: '国潮红绸旗舰车队',
      icon: '🚘',
      maxLevel: 5,
      baseCost: 1200,
      costScale: 1.82,
      desc: '每级提升全喜宴基础礼金+16%，备车抗黑车'
    },
    {
      id: 'aesthetic_hall',
      name: '乡村美学布景工坊',
      icon: '🏮',
      maxLevel: 5,
      baseCost: 1100,
      costScale: 1.78,
      desc: '每级提升救场连击打赏+22%，减少体力消耗'
    }
  ];

  // 每5天一次高潮生死考
  var BOSS_EXAMS = {
    5: {
      id: 'exam_d5',
      day: 5,
      speaker: 'landlord_gu',
      title: '第五天大考 · 房租与班底保底结账',
      desc: '门面老房东和唢呐班头一早堵在门口：「月初淡季没少歇着，今天必须把门面月租和班底保底费 ¥1,600 结清，不然明早摘牌子散伙！」',
      options: [
        {
          label: '爽快全额结清，顺带请班底吃顿暖锅',
          preview: '资金-1600 / 口碑+10 / 良心+6 / 班底稳固',
          effects: { money: -1600, rep: 10, conscience: 6, energy: -6, flag: 'exam_d5_clean' },
          result: '班底弟兄吃着热气腾腾的羊肉暖锅拍胸脯保证：旺季拼了命也给你把场子撑圆！'
        },
        {
          label: '先结一半押金，拿黄道吉日订单合同作保',
          preview: '资金-850 / 口碑+2 / 精力-12',
          effects: { money: -850, rep: 2, conscience: 1, energy: -12 },
          result: '房东盯着你手里厚厚一沓腊月初六预约单点点头，勉强同意宽限半月。'
        }
      ]
    },
    10: {
      id: 'exam_d10',
      day: 10,
      speaker: 'chef_zhao',
      title: '第十天大考 · 腊月暴雪封路与停电危机',
      desc: '鹅毛大雪连下六小时，村口主路结冰，两场同日喜棚突然跳闸停电！大厨老赵急得直跺脚：「冷菜要结油花，接亲头车卡在坡上，大总管快拿主意！」',
      options: [
        {
          label: '紧急租柴油发电机+雇四驱皮卡铲雪开道',
          preview: '资金-2200 / 口碑+14 / 良心+8 / 解锁雪中送炭佳话',
          effects: { money: -2200, rep: 14, conscience: 8, energy: -14, flag: 'exam_d10_hero' },
          result: '灯火重新照亮雪地红棚，热气腾腾的肘子准点上桌，全村拍视频夸你是真靠得住！'
        },
        {
          label: '压缩流程改室内简办，退还部分布景费',
          preview: '资金-900 / 口碑-3 / 鲜度-12 / 精力-6',
          effects: { money: -900, rep: -3, freshness: -12, energy: -6 },
          result: '虽然省下大笔抢险开销，但新娘没走成红毯，亲戚席间还是嘀咕了两句。'
        }
      ]
    },
    15: {
      id: 'exam_d15',
      day: 15,
      speaker: 'boss_wang',
      title: '第十五天大考 · 霸道皇冠婚庆全城封杀',
      desc: '皇冠婚庆王总放话县城三大酒店全面拒接你的团队，还在同城群放出半价甩卖套餐砸盘！「小破棚子也敢跟我抢腊月饭碗？要么交出客源，要么关门！」',
      options: [
        {
          label: '亮出乡村美学流水席+免费试菜开放日正面硬刚',
          preview: '资金-3000 / 口碑+16 / 良心+8 / 打破酒店垄断',
          effects: { money: -3000, rep: 16, conscience: 8, energy: -15, flag: 'exam_d15_win' },
          result: '全县三十多对新人挤爆你的开放日试菜现场，八大碗香气把皇冠酒店的预制菜比得体无完肤！'
        },
        {
          label: '转战乡镇村委大院避其锋芒，低价稳住基本盘',
          preview: '资金-1200 / 口碑+4 / 精力-10',
          effects: { money: -1200, rep: 4, conscience: 2, energy: -10 },
          result: '乡镇熟人圈依然力挺你，虽然暂时丢了几单县城酒店生意，但根基丝毫未动。'
        }
      ]
    },
    20: {
      id: 'exam_d20',
      day: 20,
      speaker: 'matchmaker_gui',
      title: '第二十天大考 · 省城回乡百桌豪门双喜撞期',
      desc: '腊月二十黄道吉日，省城返乡企业家和镇上大户竟同时指定要你办百桌喜宴！桂花姨拉着你的袖子：「接得好一战成名，办砸了半辈子招牌都得砸！」',
      options: [
        {
          label: '双线并进！亲任总调度，动用全部班底与冷链备货',
          preview: '资金+6200 / 鲜货-26 / 精力-22 / 口碑+15',
          effects: { money: 6200, stock: -26, energy: -22, rep: 15, conscience: 5, flag: 'exam_d20_double' },
          result: '两头喜宴踩点精准衔接，一滴油没洒、一句词没卡，两家东家当场多塞了两封厚实喜钱！'
        },
        {
          label: '诚实协商错峰午晚两场，保质保量不贪大求全',
          preview: '资金+3400 / 口碑+10 / 良心+7 / 精力-10',
          effects: { money: 3400, rep: 10, conscience: 7, energy: -10, flag: 'exam_d20_steady' },
          result: '两家被你的实在劲打动，欣然同意午宴配晚宴，宾客吃得从容尽兴，好评如潮！'
        }
      ]
    },
    25: {
      id: 'exam_d25',
      day: 25,
      speaker: 'mc_ma',
      title: '第二十五天终局大考 · 腊月廿五全城联姻十里红妆',
      desc: '腊月最强黄道吉日到来！全县五场喜宴同日鸣锣，十里长街红绸飘舞，摄像机与乡亲目光全都聚焦在你身上。大总管，这收官之战怎么打？',
      options: [
        {
          label: '全城仪仗齐发！高标准投入鲜花冷链与八大碗压轴大席',
          preview: '资金+9800 / 口碑+18 / 良心+10 / 冲击十里红妆传奇',
          effects: { money: 9800, rep: 18, conscience: 10, energy: -18, flag: 'exam_d25_legend' },
          result: '唢呐齐鸣震彻县城，十里红妆绵延三条长街，全县老少齐喊「百宴红娘名不虚传」！'
        },
        {
          label: '严控成本稳妥收官，留足过年结余与班底年终礼',
          preview: '资金+5600 / 口碑+8 / 良心+4 / 精力-8',
          effects: { money: 5600, rep: 8, conscience: 4, energy: -8, flag: 'exam_d25_safe' },
          result: '五场喜宴井井有条顺利落幕，班底人人拿到厚实年终红包，账本飘红圆满收官！'
        }
      ]
    }
  };

  // 16条县城婚庆真实行情风声（每日滚动提示）
  var RUMORS = [
    '黄历通胜：腊月初六、初八、十二、十六、十八、廿二、廿三是今年七大特吉黄道日，档期溢价直冲3倍！',
    '乡厨老赵提醒：鲜肉活鱼隔夜掉鲜很快，没升冷链冰柜前别一次囤爆仓。',
    '媒婆桂花姨传话：县城人最认熟人口碑，口碑上了65，返乡大户主动上门排队订席！',
    '唢呐老孙透露：淡季虽然单价低，但刚好趁机升级车队与布景，等吉日一来直接翻番！',
    '老街坊议论：皇冠婚庆在酒店收高额进场费，年轻人都烦透了，乡村美学流水席正吃香！',
    '司仪老马忠告：婚礼现场遇到闹婚和断电千万别慌，手快点掉危机连击打赏比底薪还高！',
    '大厨经验谈：雇上流水席大厨，不仅八大碗卖得上价，还能把每桌食材损耗压下来。',
    '车队队长提醒：红绸婚车队配齐后，县城花车宴和豪门百桌宴利润直接上一个台阶！',
    '返乡青年群热议：现在小情侣宁愿把钱花在热闹体面的村宴，也不愿给黑心酒店交冤枉钱。',
    '冷链行情：升级保鲜冷链大冰柜后，大吉日前一天提前备足鲜货稳稳吃满暴涨红利！',
    '良心行规：预算紧的新人若真心帮一把，县城人情最讲回响，往后福报大着呢。',
    '养生提醒：大总管精力跌破20很容易连轴累倒进医院，工坊里随时可以喝碗老母鸡汤补精。',
    '吉日预警：逢五必有大考，提前留好流动资金和鲜货储备，心里有底才不慌！',
    '同城热搜：一条真实感人的村宴短视频，顶得上县城主干道挂十条横幅！',
    '亲家学问：彩礼争执多半争的是口气和尊重，懂人情的大总管一句话能抵十桌酒。',
    '收官冲刺：腊月廿三小年与廿五总决战溢价破表，把店铺升上四阶五阶收益直接起飞！'
  ];

  // 34个本作专属县城婚庆深度行业事件（含真实行业行话、四维权衡与实质分化选项，0重复0违禁词）
  var INDUSTRY_EVENTS = [
    {
      id: 'ev_01',
      speaker: 'mc_ma',
      title: '黄道撞期抢金牌司仪',
      desc: '邻镇婚庆店出双倍日薪来撬你定好的金牌司仪老马，老马为难地说只等你一句话。',
      options: [
        { label: '涨薪留人并签旺季长期合作', preview: '资金-480 / 口碑+6 / 良心+3', effects: { money: -480, rep: 6, conscience: 3 } },
        { label: '自己背词兼职上台主持撑场', preview: '资金+220 / 精力-16 / 口碑+2', effects: { money: 220, energy: -16, rep: 2 } }
      ]
    },
    {
      id: 'ev_02',
      speaker: 'suona_sun',
      title: '唢呐手喝高吹跑调',
      desc: '午宴敬酒前，唢呐班有个年轻徒弟被亲戚连灌三杯散白，上台吹《百鸟朝凤》差点破音！',
      options: [
        { label: '立刻让老孙接手主吹并送徒弟喝醒酒汤', preview: '精力-8 / 口碑+5 / 资金-120', effects: { energy: -8, rep: 5, money: -120, conscience: 2 } },
        { label: '顺势把曲子转成欢快扭秧歌带宾客互动', preview: '资金+280 / 口碑+3 / 精力-6', effects: { money: 280, rep: 3, energy: -6 } }
      ]
    },
    {
      id: 'ev_03',
      speaker: 'chef_zhao',
      title: '大厨挑刺鲜货成色',
      desc: '流水席大厨老赵掀开冰筐直皱眉：「这批土鸡放了一宿不够水灵，端上八大碗砸我招牌！」',
      options: [
        { label: '立马去活禽早市现杀换新货', preview: '资金-420 / 鲜度+22 / 口碑+6 / 良心+4', effects: { money: -420, freshness: 22, rep: 6, conscience: 4 } },
        { label: '加料重油红烧压味，勉强凑合上桌', preview: '资金+180 / 口碑-5 / 良心-5', effects: { money: 180, rep: -5, conscience: -5 } }
      ]
    },
    {
      id: 'ev_04',
      speaker: 'groom_dachuan',
      title: '村口窄巷头车拐不过弯',
      desc: '新郎借来的加长礼宾头车卡在老村青石巷口进退两难，迎亲吉时只剩二十分钟！',
      options: [
        { label: '妙招变通！红绸彩车停巷口，抬中式花轿进院迎亲', preview: '资金-200 / 口碑+8 / 精力-8', effects: { money: -200, rep: 8, energy: -8, conscience: 3 } },
        { label: '组织伴郎团下车挪开路边杂物硬挤过去', preview: '精力-14 / 口碑+2 / 资金+150', effects: { energy: -14, rep: 2, money: 150 } }
      ]
    },
    {
      id: 'ev_05',
      speaker: 'bride_xiaoman',
      title: '堵门讨喜烟气氛僵住',
      desc: '伴娘团堵门越要越高，男方接亲队伍脸上挂不住，眼看喜事要变成拌嘴！',
      options: [
        { label: '递上备好的定制喜糖礼盒打圆场，唱顺口溜破冰', preview: '资金-260 / 口碑+7 / 良心+4', effects: { money: -260, rep: 7, conscience: 4 } },
        { label: '严正提醒吉时不等人，催促赶紧开门拜堂', preview: '精力-6 / 口碑+1 / 资金+100', effects: { energy: -6, rep: 1, money: 100 } }
      ]
    },
    {
      id: 'ev_06',
      speaker: 'aunt_li',
      title: '丈母娘临时加开八桌亲戚',
      desc: '开席前半小时，远房表亲呼啦啦来了两中巴车，丈母娘急抓你胳膊：「大总管，务必再加八桌！」',
      options: [
        { label: '动用冷链备用食材加灶现炒，绝不让亲戚饿肚子', preview: '资金+920 / 鲜货-14 / 精力-12 / 口碑+7', effects: { money: 920, stock: -14, energy: -12, rep: 7 } },
        { label: '高价向隔壁卤味熟食店调拼盘应急顶上', preview: '资金+450 / 口碑+2 / 精力-6', effects: { money: 450, rep: 2, energy: -6 } }
      ]
    },
    {
      id: 'ev_07',
      speaker: 'uncle_zhou',
      title: '亲家两头核对礼金账本',
      desc: '记账桌前人声嘈杂，两家亲戚为几笔模糊人情礼单争执起来，账房先生手忙脚乱。',
      options: [
        { label: '拿出自制双联复写喜账本帮两家清晰对账', preview: '精力-9 / 口碑+6 / 良心+4', effects: { energy: -9, rep: 6, conscience: 4 } },
        { label: '派徒弟过去维持秩序，自己专心盯主舞台', preview: '资金+200 / 口碑+1', effects: { money: 200, rep: 1 } }
      ]
    },
    {
      id: 'ev_08',
      speaker: 'boss_wang',
      title: '外雇头车司机半路要油补',
      desc: '接亲车队刚出村口，临时外雇的头车司机停在路边，张口就要多加两盒好烟和五百油补！',
      options: [
        { label: '绝不惯毛病！调自家备用红绸头车顶上，拉黑该司机', preview: '资金-180 / 口碑+8 / 良心+5 / 精力-8', effects: { money: -180, rep: 8, conscience: 5, energy: -8 } },
        { label: '先给三百块息事宁人，确保新娘准点进门', preview: '资金-320 / 口碑+1 / 精力-4', effects: { money: -320, rep: 1, energy: -4 } }
      ]
    },
    {
      id: 'ev_09',
      speaker: 'mc_ma',
      title: '腊月西北风掀翻气球拱门',
      desc: '刚吹好的双喜彩虹拱门被一阵横风吹歪，差点砸到签到桌上的喜糖篮！',
      options: [
        { label: '改架竹木红绸龙门架，既抗风又显国潮气派', preview: '资金-340 / 口碑+7 / 精力-8', effects: { money: -340, rep: 7, energy: -8 } },
        { label: '多压十袋沙包拉钢丝绳临时固定', preview: '资金-100 / 精力-10 / 口碑+2', effects: { money: -100, energy: -10, rep: 2 } }
      ]
    },
    {
      id: 'ev_10',
      speaker: 'chef_zhao',
      title: '寒潮突袭冷盘结油花',
      desc: '室外流水席气温跌破零度，刚端上桌的红烧扣肉三分钟就泛起白油花。',
      options: [
        { label: '全桌配发小酒精炉改热锅暖席，宾客喝彩连连', preview: '资金-360 / 口碑+9 / 良心+4', effects: { money: -360, rep: 9, conscience: 4 } },
        { label: '把上菜节奏加快，提醒大家趁热赶紧动筷', preview: '精力-8 / 口碑+1', effects: { energy: -8, rep: 1 } }
      ]
    },
    {
      id: 'ev_11',
      speaker: 'bride_xiaoman',
      title: '省城摄影师嫌村里布景土',
      desc: '新人从省城请来的跟拍摄影师嫌大红塑料布反光难出片，急得新娘眼圈发红。',
      options: [
        { label: '巧用稻草垛、剪纸灯笼与暖光串灯搭出复古麦田风', preview: '资金-280 / 口碑+9 / 精力-10', effects: { money: -280, rep: 9, energy: -10, conscience: 3 } },
        { label: '借来素色米白纱幔把大红棚子全包起来', preview: '资金-180 / 口碑+4', effects: { money: -180, rep: 4 } }
      ]
    },
    {
      id: 'ev_12',
      speaker: 'boss_wang',
      title: '邻县婚庆团低价砸盘',
      desc: '邻县来了家新公司打着「全场五折一条龙」的旗号在集市发传单，抢走好几拨询价新人。',
      options: [
        { label: '晒出自家明码标价清单与零隐形加价承诺书', preview: '口碑+8 / 良心+5 / 资金-150', effects: { rep: 8, conscience: 5, money: -150 } },
        { label: '顺势推出腊月老带新立减喜钱优惠活动', preview: '资金+520 / 口碑+4 / 精力-8', effects: { money: 520, rep: 4, energy: -8 } }
      ]
    },
    {
      id: 'ev_13',
      speaker: 'matchmaker_gui',
      title: '村支书倡导移风易俗简办新风',
      desc: '镇里推进文明乡风评选，村支书上门问你能不能设计一套「体面不铺张」的新式村宴模板。',
      options: [
        { label: '精心研发「八菜一汤光盘喜宴」样板，获镇里通报表扬', preview: '口碑+10 / 良心+7 / 资金+420', effects: { rep: 10, conscience: 7, money: 420 } },
        { label: '礼貌应下，主打还是按东家要排面的传统大席走', preview: '资金+580 / 口碑+1', effects: { money: 580, rep: 1 } }
      ]
    },
    {
      id: 'ev_14',
      speaker: 'groom_dachuan',
      title: '返乡小伙定制凤冠霞帔中式礼',
      desc: '在沿海打工攒钱回乡的小伙想圆新娘一个凤冠霞帔梦，愿出高价但要求礼仪规矩一丝不苟。',
      options: [
        { label: '请教镇上老礼生，备齐三书六礼、跨火盆、挑盖头全套仪式', preview: '资金+1280 / 精力-14 / 口碑+9', effects: { money: 1280, energy: -14, rep: 9, conscience: 3 } },
        { label: '用现有喜服和现代司仪流程简化操办', preview: '资金+650 / 精力-6 / 口碑+2', effects: { money: 650, energy: -6, rep: 2 } }
      ]
    },
    {
      id: 'ev_15',
      speaker: 'aunt_li',
      title: '婆婆执意凌晨四点抢吉时',
      desc: '东家请算命先生定了凌晨四点零八分放炮迎亲，团队弟兄连轴熬夜苦不堪言。',
      options: [
        { label: '备好热姜茶与熬夜补贴，亲自带队准点守候吉时', preview: '资金+760 / 精力-15 / 口碑+7 / 良心+3', effects: { money: 760, energy: -15, rep: 7, conscience: 3 } },
        { label: '温柔劝说改到天亮六点半，既讨彩头又不扰邻里', preview: '资金+380 / 口碑+4 / 精力-5', effects: { money: 380, rep: 4, energy: -5 } }
      ]
    },
    {
      id: 'ev_16',
      speaker: 'suona_sun',
      title: '充气双喜门坊半夜漏气趴窝',
      desc: '迎亲前两小时，门口六米高的充气拱门突然漏气歪倒在地上，风机直嗡嗡响！',
      options: [
        { label: '亲手缝补破口再加装鲜花竹枝门框，反而更惊艳', preview: '精力-10 / 口碑+6 / 资金-140', effects: { energy: -10, rep: 6, money: -140 } },
        { label: '花急单费向县城庆典仓连夜调运备用拱门', preview: '资金-460 / 口碑+4', effects: { money: -460, rep: 4 } }
      ]
    },
    {
      id: 'ev_17',
      speaker: 'mc_ma',
      title: '老牌司仪连场喊哑嗓子',
      desc: '旺季连轴主持六场，司仪老马嗓子哑得说不出话，下一场一小时后就要开场！',
      options: [
        { label: '送上润喉梨膏让老马歇半场，自己带麦顶前半段仪式', preview: '精力-12 / 口碑+7 / 良心+5', effects: { energy: -12, rep: 7, conscience: 5 } },
        { label: '调音台拉高话筒增益让老马硬扛完', preview: '资金+260 / 口碑-3 / 良心-3', effects: { money: 260, rep: -3, conscience: -3 } }
      ]
    },
    {
      id: 'ev_18',
      speaker: 'matchmaker_gui',
      title: '喜糖批发商掺临期陈货',
      desc: '你拆箱验收喜糖时，摸出底层的酥糖已微微发软，批发商小声说「混着装没人吃得出，返你四百差价」。',
      options: [
        { label: '当场整批退货！现买本地现做花生酥补齐，绝不坑新人', preview: '资金-320 / 口碑+9 / 良心+8', effects: { money: -320, rep: 9, conscience: 8 } },
        { label: '收下返点把陈货塞进外围散糖盘里', preview: '资金+480 / 口碑-7 / 良心-8', effects: { money: 480, rep: -7, conscience: -8 } }
      ]
    },
    {
      id: 'ev_19',
      speaker: 'bride_xiaoman',
      title: '花店头车扎花坐地起价',
      desc: '大吉日清晨花店老板看你赶时间，把原本两百的头车鲜花扎饰涨到八百！',
      options: [
        { label: '用自家备好的真丝牡丹与红绸手作盘花，典雅又省钱', preview: '精力-9 / 口碑+6 / 资金+180', effects: { energy: -9, rep: 6, money: 180 } },
        { label: '忍痛掏钱买鲜花，保证头车按原方案准时出发', preview: '资金-560 / 口碑+4', effects: { money: -560, rep: 4 } }
      ]
    },
    {
      id: 'ev_20',
      speaker: 'chef_zhao',
      title: '乡厨徒弟端错扣肉上错桌',
      desc: '忙乱中传菜徒弟把留给主宾桌的特制梅菜扣肉端去了小孩桌，大厨气得举起锅铲！',
      options: [
        { label: '立马现切一盘秘制酱肘子补给主宾桌，顺带安抚徒弟', preview: '鲜货-6 / 资金-160 / 口碑+6 / 良心+4', effects: { stock: -6, money: -160, rep: 6, conscience: 4 } },
        { label: '把小孩桌还没动筷的扣肉端回来重摆盘', preview: '精力-5 / 口碑-3', effects: { energy: -5, rep: -3 } }
      ]
    },
    {
      id: 'ev_21',
      speaker: 'suona_sun',
      title: '接亲高音喇叭扰民起争执',
      desc: '迎亲车队在县城老小区猛吹高音喇叭，楼上刚下夜班的住户气冲冲跑下来理论。',
      options: [
        { label: '立刻调低音量并双手奉上喜糖致歉，化解邻里火气', preview: '资金-120 / 口碑+6 / 良心+4', effects: { money: -120, rep: 6, conscience: 4 } },
        { label: '赔着笑脸加快迎亲步伐，五分钟内撤出小区', preview: '精力-6 / 口碑+2', effects: { energy: -6, rep: 2 } }
      ]
    },
    {
      id: 'ev_22',
      speaker: 'chef_zhao',
      title: '镇上线路检修突发停电',
      desc: '开席正热闹时整条街突然漆黑一片，音箱熄火，冰柜眼看也要升温！',
      options: [
        { label: '迅速接通自备移动电源，点亮百盏红灯笼变身烛光喜宴', preview: '资金-280 / 口碑+10 / 鲜度+6', effects: { money: -280, rep: 10, freshness: 6, conscience: 3 } },
        { label: '先保冷链冰柜供电，舞台改纯清唱干吼撑完仪式', preview: '精力-12 / 口碑+2', effects: { energy: -12, rep: 2 } }
      ]
    },
    {
      id: 'ev_23',
      speaker: 'bride_xiaoman',
      title: '新娘高跟鞋泥地陷坑',
      desc: '村里刚化完雪，迎亲院子门口一滩泥水，新娘穿着白缎婚鞋急得不敢迈步。',
      options: [
        { label: '秒铺三十米加厚红地毯+木板过桥，新娘感动落泪', preview: '资金-240 / 口碑+8 / 良心+4', effects: { money: -240, rep: 8, conscience: 4 } },
        { label: '招呼新郎一把公主抱直接跨过去，全场欢呼起哄', preview: '资金+260 / 口碑+5 / 精力-4', effects: { money: 260, rep: 5, energy: -4 } }
      ]
    },
    {
      id: 'ev_24',
      speaker: 'mc_ma',
      title: '顽皮小孩撞翻香槟杯塔',
      desc: '敬酒环节几个追逐打闹的小朋友一头撞歪香槟塔，玻璃脆响吓呆全场！',
      options: [
        { label: '老马秒喊「岁岁平安大吉大利」，工作人员10秒清场换红绸合卺酒', preview: '资金-220 / 口碑+9 / 精力-8', effects: { money: -220, rep: 9, energy: -8 } },
        { label: '低调收拾碎片跳过倒酒环节，直接进入吃席', preview: '精力-5 / 口碑-1', effects: { energy: -5, rep: -1 } }
      ]
    },
    {
      id: 'ev_25',
      speaker: 'uncle_zhou',
      title: '表舅酒后抢话筒说胡话',
      desc: '席间喝醉的表舅踉跄冲上台抢过麦，眼看就要揭两家陈年旧短！',
      options: [
        { label: '顺势递上红茶请表舅领唱《好日子》，巧妙把人请下台', preview: '精力-8 / 口碑+7 / 资金+240', effects: { energy: -8, rep: 7, money: 240 } },
        { label: '后台悄悄切掉无线麦电源，装作没电了', preview: '口碑+3 / 精力-4', effects: { rep: 3, energy: -4 } }
      ]
    },
    {
      id: 'ev_26',
      speaker: 'bride_xiaoman',
      title: '冷链鲜花冻蔫急寻替换',
      desc: '外地发来的玫瑰清晨到货竟然被冻蔫了一半，主舞台花墙露出一大块空缺！',
      options: [
        { label: '赶去邻村大棚现采腊梅红果与冬青枝，拼出东方雅韵花墙', preview: '资金-300 / 口碑+9 / 鲜度+14', effects: { money: -300, rep: 9, freshness: 14 } },
        { label: '用丝绸仿真花插进去凑合补洞', preview: '资金-80 / 口碑-2', effects: { money: -80, rep: -2 } }
      ]
    },
    {
      id: 'ev_27',
      speaker: 'matchmaker_gui',
      title: '老红娘牵线富商独子大单',
      desc: '金牌媒婆桂花姨神秘兮兮找上门：「煤矿退休老李头给独子办喜事，只挑全县最有面子的总管！」',
      options: [
        { label: '拿出定制《十里红妆策》方案当场拿下定金大单', preview: '资金+1450 / 精力-12 / 口碑+6', effects: { money: 1450, energy: -12, rep: 6 } },
        { label: '怕要求太苛刻，客气推荐标准花车套餐保稳', preview: '资金+680 / 口碑+3', effects: { money: 680, rep: 3 } }
      ]
    },
    {
      id: 'ev_28',
      speaker: 'aunt_li',
      title: '全村大妈自发来帮忙择菜',
      desc: '见你人手忙不过来，平日受你照应的十来位村口大妈系上围裙主动进后厨择菜洗碗！',
      options: [
        { label: '大喜过望！收席给每位大妈打包一份热乎扣肉带回家', preview: '精力+14 / 鲜货+12 / 资金-180 / 口碑+8 / 良心+5', effects: { energy: 14, stock: 12, money: -180, rep: 8, conscience: 5 } },
        { label: '连声道谢并给大妈们发喜糖喜瓜子作谢礼', preview: '精力+10 / 鲜货+8 / 口碑+4', effects: { energy: 10, stock: 8, rep: 4 } }
      ]
    },
    {
      id: 'ev_29',
      speaker: 'boss_wang',
      title: '同行造谣后厨用隔夜菜',
      desc: '同城贴吧突然冒出匿名帖子，诬陷你家流水席拿昨天剩菜回锅！几个已订席的新人打来电话核实。',
      options: [
        { label: '明厨亮灶！连拍清晨现杀鲜肉与冰柜温度记录坦荡回应', preview: '精力-10 / 口碑+10 / 良心+5 / 鲜度+10', effects: { energy: -10, rep: 10, conscience: 5, freshness: 10 } },
        { label: '请老客户在同城群晒出真实婚宴好评照帮腔澄清', preview: '资金-150 / 口碑+6', effects: { money: -150, rep: 6 } }
      ]
    },
    {
      id: 'ev_30',
      speaker: 'matchmaker_gui',
      title: '镇文化站邀办集体公益婚礼',
      desc: '镇里想为五对返乡青年教师和村医办一场节俭暖心的集体中式婚礼，经费不多但全县媒体会来拍。',
      options: [
        { label: '义不容辞免费出班底赞助，把公益婚礼办成全县佳话', preview: '资金-450 / 口碑+14 / 良心+10 / 精力-12', effects: { money: -450, rep: 14, conscience: 10, energy: -12 } },
        { label: '按成本价提供基础音响和红绸布景支援', preview: '资金+120 / 口碑+5 / 良心+3', effects: { money: 120, rep: 5, conscience: 3 } }
      ]
    },
    {
      id: 'ev_31',
      speaker: 'groom_dachuan',
      title: '返乡大学生想拍土味国潮MV',
      desc: '一对00后返乡新人不想走老套路，想把唢呐电音、拖拉机贴大红花和八大碗拍成爆笑国潮MV！',
      options: [
        { label: '全力配合！找来复古拖拉机扎大红花，现场乐翻全场', preview: '资金+880 / 口碑+8 / 精力-10', effects: { money: 880, rep: 8, energy: -10 } },
        { label: '规劝还是保留传统拜堂为主，拍两段花絮即可', preview: '资金+420 / 口碑+3', effects: { money: 420, rep: 3 } }
      ]
    },
    {
      id: 'ev_32',
      speaker: 'uncle_zhou',
      title: '老丈人偷偷塞私房钱加硬菜',
      desc: '新娘父亲悄悄把你拉到墙角，塞来一叠攒了半年的褶皱纸币：「别让闺女知道，给每桌再加一道清蒸鲈鱼，让她在婆家有底气！」',
      options: [
        { label: '红了眼眶，只收成本价把鲜鲈鱼做得漂漂亮亮端上每桌', preview: '资金+360 / 口碑+8 / 良心+7 / 鲜货-8', effects: { money: 360, rep: 8, conscience: 7, stock: -8 } },
        { label: '按市场价接单，再额外赠送一道长寿莲子甜汤', preview: '资金+680 / 口碑+5 / 良心+3', effects: { money: 680, rep: 5, conscience: 3 } }
      ]
    },
    {
      id: 'ev_33',
      speaker: 'suona_sun',
      title: '道具仓库漏雨泡坏红地毯',
      desc: '夜里下起冻雨，库房角落渗水把三卷压箱底的迎宾红毯和几盏绸灯泡湿了！',
      options: [
        { label: '立刻购入防滑加厚新红毯，并顺手把仓库屋顶修补扎实', preview: '资金-460 / 口碑+5 / 鲜度+8', effects: { money: -460, rep: 5, freshness: 8 } },
        { label: '架起热风机吹干凑合用，把湿角塞在舞台底下', preview: '精力-10 / 口碑-3', effects: { energy: -10, rep: -3 } }
      ]
    },
    {
      id: 'ev_34',
      speaker: 'chef_zhao',
      title: '腊月寒夜熬喜粥暖人心',
      desc: '刚收完晚席寒风刺骨，灶台上还剩半锅上好糯米红枣，老赵问要不要多添把火熬成暖心喜粥分给街坊和赶路人。',
      options: [
        { label: '添柴熬足一大锅！请全街邻里与班底人人喝碗热喜粥', preview: '资金-160 / 精力+12 / 口碑+9 / 良心+6', effects: { money: -160, energy: 12, rep: 9, conscience: 6 } },
        { label: '留给自家班底当宵夜补补体力，早点收工睡觉', preview: '精力+16 / 口碑+2', effects: { energy: 16, rep: 2 } }
      ]
    }
  ];

  AIGCUtils.IndustryData = {
    CALENDAR: CALENDAR,
    SHOP_TIERS: SHOP_TIERS,
    CREW_ROLES: CREW_ROLES,
    WEDDING_TIERS: WEDDING_TIERS,
    CRISIS_TYPES: CRISIS_TYPES,
    UPGRADES: UPGRADES,
    BOSS_EXAMS: BOSS_EXAMS,
    RUMORS: RUMORS,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS
  };
})();
