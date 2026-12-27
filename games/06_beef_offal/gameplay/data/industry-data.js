(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 5 阶店铺肉眼可见跃升（巷口三轮 -> 夜市大排档 -> 骑楼老字号 -> 非遗牛杂坊 -> 百年连锁总店）
  var SHOP_TIERS = [
    {
      id: 1,
      name: '巷口三轮牛杂车',
      shortName: '三轮牛杂车',
      minTotalRevenue: 0,
      badge: '巷口剪刀手',
      priceMult: 1.0,
      accent: '#E89B3C',
      signText: '老街牛杂',
      subSign: '现剪热卤 · 三轮车摊',
      artKey: 'shop-tier-1'
    },
    {
      id: 2,
      name: '夜市霓虹大排档',
      shortName: '霓虹大排档',
      minTotalRevenue: 1100,
      badge: '夜市爆单掌柜',
      priceMult: 1.22,
      accent: '#FF5B37',
      signText: '老街招牌牛杂',
      subSign: '红油老汤 · 宵夜头牌',
      artKey: 'shop-tier-2'
    },
    {
      id: 3,
      name: '广式骑楼老字号',
      shortName: '骑楼老字号',
      minTotalRevenue: 3600,
      badge: '骑楼金勺传人',
      priceMult: 1.48,
      accent: '#F8C146',
      signText: '骑楼广味牛杂馆',
      subSign: '满洲花窗 · 街坊正选',
      artKey: 'shop-tier-3'
    },
    {
      id: 4,
      name: '岭南非遗牛杂坊',
      shortName: '非遗牛杂坊',
      minTotalRevenue: 8200,
      badge: '非遗老汤匠师',
      priceMult: 1.78,
      accent: '#FFB74D',
      signText: '百岁老汤牛杂坊',
      subSign: '炭火文煨 · 全城寻味',
      artKey: 'shop-tier-4'
    },
    {
      id: 5,
      name: '百年老街连锁总店',
      shortName: '百年连锁总店',
      minTotalRevenue: 15500,
      badge: '老街牛杂大亨',
      priceMult: 2.15,
      accent: '#FFE066',
      signText: '老街牛杂 · 连锁总店',
      subSign: '骑楼旗舰 · 十里飘香',
      artKey: 'shop-tier-5'
    }
  ];

  // 清晨备货方案（真实行当权衡：鲜货高成本高口碑但隔夜损耗 vs 冻货省本但掉口碑）
  var PROCUREMENT_OPTIONS = [
    {
      id: 'fresh',
      name: '凌晨现宰鲜货',
      shortName: '现宰鲜货',
      badge: '鲜甜弹牙',
      baseCost: 130,
      costPerDay: 14,
      stockGain: 46,
      repDelta: 3,
      conscienceDelta: 2,
      priceBonus: 1.22,
      overnightLossRate: 0.35,
      accent: '#44B569',
      desc: '四点守屠宰场抢头刀鲜牛肚牛肺，单价+22%，隔夜鲜度损耗35%'
    },
    {
      id: 'mixed',
      name: '七鲜三冻拼配',
      shortName: '七鲜三冻',
      badge: '稳健走量',
      baseCost: 85,
      costPerDay: 9,
      stockGain: 36,
      repDelta: 0,
      conscienceDelta: 0,
      priceBonus: 1.0,
      overnightLossRate: 0.22,
      accent: '#F8C146',
      desc: '牛肚用鲜货撑门面、牛肺萝卜配冻货控本，损耗可控稳扎稳打'
    },
    {
      id: 'frozen',
      name: '冷库冻货走量',
      shortName: '冷库冻货',
      badge: '省本损誉',
      baseCost: 45,
      costPerDay: 5,
      stockGain: 32,
      repDelta: -6,
      conscienceDelta: -5,
      priceBonus: 0.88,
      overnightLossRate: 0.08,
      accent: '#E0604A',
      desc: '冷库压仓货几乎无隔夜损耗，但老广一口吃出柴味，收摊扣口碑'
    }
  ];

  // 老汤火候与老板精力调配
  var BROTH_ACTIONS = [
    {
      id: 'simmer',
      name: '文火加骨续老汤',
      shortName: '文火续老汤',
      cost: 55,
      staminaDelta: -10,
      brothAgeDelta: 2,
      repDelta: 2,
      accent: '#F8C146',
      desc: '牛骨柱侯酱文火煨足三小时，老汤年份+2，整晚单价水涨船高'
    },
    {
      id: 'hold',
      name: '小火保温护老汤',
      shortName: '小火保温',
      cost: 20,
      staminaDelta: -3,
      brothAgeDelta: 1,
      repDelta: 0,
      accent: '#78C2AD',
      desc: '正常续水加卤料维持汤底醇度，老汤年份+1，稳住日常出摊'
    },
    {
      id: 'rest',
      name: '熄火省炭歇一歇',
      shortName: '熄火歇脚',
      cost: 0,
      staminaDelta: 26,
      brothAgeDelta: -2,
      repDelta: -2,
      accent: '#5CA4D6',
      desc: '喝杯癍痧凉茶补足精力+26，但老汤断火冷却降级，单价回落'
    }
  ];

  // 25 天创业日程（含每 5 天生死考）
  var DAYS = [
    { day: 1,  name: '巷口初开火',   duration: 35, target: 180,  spawnInterval: 2.75, maxItems: 2, allowTendon: false, vipRate: 0.08, boss: null },
    { day: 2,  name: '雨夜第一碗',   duration: 35, target: 230,  spawnInterval: 2.60, maxItems: 2, allowTendon: false, vipRate: 0.10, boss: null },
    { day: 3,  name: '街坊回头客',   duration: 35, target: 290,  spawnInterval: 2.45, maxItems: 3, allowTendon: true,  vipRate: 0.12, boss: null },
    { day: 4,  name: '柱侯香满巷',   duration: 35, target: 340,  spawnInterval: 2.35, maxItems: 3, allowTendon: true,  vipRate: 0.14, boss: null },
    { day: 5,  name: '合规摊位大考', duration: 35, target: 420,  spawnInterval: 2.25, maxItems: 3, allowTendon: true,  vipRate: 0.16, boss: 'boss_d5' },
    { day: 6,  name: '夜市初立脚',   duration: 35, target: 480,  spawnInterval: 2.18, maxItems: 3, allowTendon: true,  vipRate: 0.17, boss: null },
    { day: 7,  name: '骑手宵夜潮',   duration: 35, target: 550,  spawnInterval: 2.10, maxItems: 3, allowTendon: true,  vipRate: 0.18, boss: null },
    { day: 8,  name: '旺铺风声起',   duration: 35, target: 620,  spawnInterval: 2.02, maxItems: 4, allowTendon: true,  vipRate: 0.20, boss: null },
    { day: 9,  name: '红油出圈夜',   duration: 35, target: 700,  spawnInterval: 1.96, maxItems: 4, allowTendon: true,  vipRate: 0.21, boss: null },
    { day: 10, name: '房东涨租生死劫', duration: 35, target: 780, spawnInterval: 1.90, maxItems: 4, allowTendon: true, vipRate: 0.22, boss: 'boss_d10' },
    { day: 11, name: '老汤良心关',   duration: 35, target: 860,  spawnInterval: 1.85, maxItems: 4, allowTendon: true,  vipRate: 0.23, boss: null },
    { day: 12, name: '差评逆袭战',   duration: 35, target: 940,  spawnInterval: 1.80, maxItems: 4, allowTendon: true,  vipRate: 0.24, boss: null },
    { day: 13, name: '骑楼排长龙',   duration: 35, target: 1020, spawnInterval: 1.75, maxItems: 4, allowTendon: true,  vipRate: 0.25, boss: null },
    { day: 14, name: '资本砸盘前夜', duration: 35, target: 1120, spawnInterval: 1.70, maxItems: 4, allowTendon: true,  vipRate: 0.26, boss: null },
    { day: 15, name: '连锁商战大考', duration: 35, target: 1220, spawnInterval: 1.65, maxItems: 4, allowTendon: true,  vipRate: 0.27, boss: 'boss_d15' },
    { day: 16, name: '夜宵牛杂煲',   duration: 35, target: 1320, spawnInterval: 1.62, maxItems: 4, allowTendon: true,  vipRate: 0.28, boss: null },
    { day: 17, name: '四味秘料聚',   duration: 35, target: 1420, spawnInterval: 1.58, maxItems: 4, allowTendon: true,  vipRate: 0.29, boss: null },
    { day: 18, name: '满洲窗亮灯',   duration: 35, target: 1540, spawnInterval: 1.54, maxItems: 4, allowTendon: true,  vipRate: 0.30, boss: null },
    { day: 19, name: '老广盲测局',   duration: 35, target: 1660, spawnInterval: 1.50, maxItems: 4, allowTendon: true,  vipRate: 0.31, boss: null },
    { day: 20, name: '纪录片暗访考', duration: 35, target: 1800, spawnInterval: 1.46, maxItems: 4, allowTendon: true,  vipRate: 0.33, boss: 'boss_d20' },
    { day: 21, name: '全城寻味潮',   duration: 35, target: 1950, spawnInterval: 1.42, maxItems: 4, allowTendon: true,  vipRate: 0.34, boss: null },
    { day: 22, name: '深夜专送盟',   duration: 35, target: 2100, spawnInterval: 1.38, maxItems: 4, allowTendon: true,  vipRate: 0.35, boss: null },
    { day: 23, name: '骑楼反客为主', duration: 35, target: 2260, spawnInterval: 1.34, maxItems: 4, allowTendon: true,  vipRate: 0.36, boss: null },
    { day: 24, name: '连锁试营业',   duration: 35, target: 2450, spawnInterval: 1.30, maxItems: 4, allowTendon: true,  vipRate: 0.37, boss: null },
    { day: 25, name: '连锁开业终考', duration: 35, target: 2680, spawnInterval: 1.25, maxItems: 4, allowTendon: true,  vipRate: 0.40, boss: 'boss_d25' }
  ];

  // 32 个本作专属牛杂行业深度事件（严禁重复句，每条含行业行话、真实四维权衡与实质分化选项）
  var INDUSTRY_EVENTS = [
    {
      id: 'evt_slaughter_first_cut',
      category: '货源',
      minDay: 2, maxDay: 14,
      speaker: 'butcher', mood: 'happy',
      title: '凌晨四点头刀鲜牛肚',
      body: '屠宰场老梁压低嗓门拉住你：“今早刚落刀三扇沙河黄牛金钱肚，脆嫩无碱味，酒店采买还在路上，你要不要整批包圆？”',
      choices: [
        {
          label: '咬牙全包头刀鲜肚',
          tags: ['资金-190', '鲜货+24', '口碑+7'],
          effects: { funds: -190, stock: 24, reputation: 7, conscience: 4, stockQuality: 'fresh' },
          toast: '抢下头刀鲜牛肚！今夜爽脆弹牙，老街坊吃一口就竖大拇指！'
        },
        {
          label: '只要半扇搭冻货省本',
          tags: ['资金-85', '鲜货+12', '口碑+1'],
          effects: { funds: -85, stock: 12, reputation: 1 },
          toast: '留足了流动本金，鲜肚留给挑嘴熟客，稳妥度过今晚。'
        }
      ]
    },
    {
      id: 'evt_lung_water_trick',
      category: '货源',
      minDay: 2, maxDay: 18,
      speaker: 'butcher', mood: 'smug',
      title: '黑心贩子兜售灌水牛肺',
      body: '市场角落窜出个生面孔贩子，掀开泡沫箱：“老板，这批牛肺我拿高压管灌洗得雪白蓬松，一斤便宜八块，下锅切碎谁也看不出！”',
      choices: [
        {
          label: '当场轰走，自己灌洗鲜肺',
          tags: ['精力-12', '口碑+6', '良心+10'],
          effects: { stamina: -12, reputation: 6, conscience: 10, stock: 8 },
          toast: '自己拎着水管反复搓洗去血沫，累酸了腰却守住了嫩滑本味！'
        },
        {
          label: '贪便宜收半箱掺着卖',
          tags: ['资金+130', '鲜货+16', '口碑-9'],
          effects: { funds: 130, stock: 16, reputation: -9, conscience: -14 },
          toast: '省下了一笔货款，可牛肺一下锅缩水发柴，好几位熟客皱眉放下筷子。'
        }
      ]
    },
    {
      id: 'evt_alkali_tripe',
      category: '货源',
      minDay: 3, maxDay: 20,
      speaker: 'butcher', mood: 'worried',
      title: '碱水发泡牛肚风波',
      body: '隔壁摊主凑过来传授“捷径”：“鲜牛肚出成率太低，泡点食用碱水能涨三成重，看着肥厚白亮，客人都觉得你给得多！”',
      choices: [
        {
          label: '拒用碱水，原汤慢焖足斤',
          tags: ['资金-70', '口碑+8', '良心+8'],
          effects: { funds: -70, reputation: 8, conscience: 8, brothAge: 1 },
          toast: '虽然缩水率高，但入口满是牛肉脂香，回头客越传越广！'
        },
        {
          label: '试着微泡提一成出成率',
          tags: ['资金+120', '口碑-7', '良心-10'],
          effects: { funds: 120, reputation: -7, conscience: -10 },
          toast: '出碗量确实多了，可细心的老广吃出淡淡涩味，口碑滑了一截。'
        }
      ]
    },
    {
      id: 'evt_radish_frost',
      category: '货源',
      minDay: 3, maxDay: 22,
      speaker: 'granny', mood: 'warm',
      title: '霜打清甜白萝卜上市',
      body: '农贸阿伯拉来一板车刚拔的霜打青头萝卜，皮薄无渣、一咬爆汁。行内人都懂：“牛杂卖得好不好，一半看萝卜吸不吸得住老汤！”',
      choices: [
        {
          label: '高价囤两筐霜打头茬萝卜',
          tags: ['资金-120', '鲜货+20', '口碑+6'],
          effects: { funds: -120, stock: 20, reputation: 6, brothAge: 1 },
          toast: '萝卜焖透成琥珀色，吸满老汤甜汁，连汤带料被客人喝得底朝天！'
        },
        {
          label: '买普通大路萝卜凑合切块',
          tags: ['资金-40', '鲜货+12', '口碑-2'],
          effects: { funds: -40, stock: 12, reputation: -2 },
          toast: '省了八十块货款，不过有几块萝卜起渣带纤维，食客略微挑剔。'
        }
      ]
    },
    {
      id: 'evt_chuhou_sauce',
      category: '老汤',
      minDay: 2, maxDay: 19,
      speaker: 'granny', mood: 'happy',
      title: '老酱园手工柱侯酱开缸',
      body: '佛山古法酱园送来今年头抽酿的头遍柱侯酱，豆香浓得发亮，比普通批发酱贵一倍，却是广式牛杂老汤的魂！',
      choices: [
        {
          label: '豪气抱走两坛古法柱侯酱',
          tags: ['资金-160', '老汤+2年', '口碑+7'],
          effects: { funds: -160, brothAge: 2, reputation: 7, conscience: 5 },
          toast: '柱侯酱下锅一炒，整条骑楼巷子都飘着醇厚酱香！'
        },
        {
          label: '一半古法一半普通酱调和',
          tags: ['资金-75', '老汤+1年', '口碑+2'],
          effects: { funds: -75, brothAge: 1, reputation: 2 },
          toast: '香气比平日醇厚不少，账本也保持轻松。'
        }
      ]
    },
    {
      id: 'evt_broth_scorch',
      category: '老汤',
      minDay: 4, maxDay: 21,
      speaker: 'boss', mood: 'shocked',
      title: '熬汤走神险些糊底',
      body: '连轴转太困，火候没调小，黄铜锅底隐隐飘出一丝焦糊味！老汤若带上焦苦味，整锅几十斤卤料都会毁于一旦！',
      choices: [
        {
          label: '立刻倒锅换底，重吊牛骨汤',
          tags: ['资金-210', '精力-12', '口碑+5'],
          effects: { funds: -210, stamina: -12, reputation: 5, conscience: 10 },
          toast: '狠心倒掉焦底重熬，虽然肉痛又累，但端出去的每碗依旧甘醇清亮！'
        },
        {
          label: '重放八角桂皮和辣椒压焦味',
          tags: ['资金-30', '老汤-2年', '口碑-10'],
          effects: { funds: -30, brothAge: -2, reputation: -10, conscience: -10 },
          toast: '辣油勉强压住了苦味，可懂行的老街坊一喝就察觉老汤变浊了。'
        }
      ]
    },
    {
      id: 'evt_scissors_dull',
      category: '微操',
      minDay: 3, maxDay: 16,
      speaker: 'boss', mood: 'worried',
      title: '牛杂剪刀卷刃卡肉',
      body: '连剪了几百碗牛筋，手里的老不锈钢剪刀刃口钝了，剪牛肚时总拖丝带筋，晚高峰一急很容易手滑掉碗！',
      choices: [
        {
          label: '找巷口磨刀老师傅精磨开刃',
          tags: ['资金-95', '精力+6', '口碑+4'],
          effects: { funds: -95, stamina: 6, reputation: 4 },
          toast: '老师傅细石沾水磨出寒光，“咔嚓咔嚓”声脆得像敲竹板，出餐顺手极了！'
        },
        {
          label: '自己蹭两下灶台边先硬扛',
          tags: ['精力-14', '口碑-2'],
          effects: { stamina: -14, reputation: -2 },
          toast: '省了磨刀费，但一晚上剪得虎口发麻，差点耽误排队长龙。'
        }
      ]
    },
    {
      id: 'evt_garlic_chili_oil',
      category: '老汤',
      minDay: 4, maxDay: 23,
      speaker: 'boss', mood: 'happy',
      title: '蒜蓉辣椒酱配方改良',
      body: '不少外地游客吃完直呼不过瘾，说广式甜辣不够冲；本地街坊却怕太辣盖掉牛骨汤鲜。你要不要另起一小锅秘制蒜蓉辣油？',
      choices: [
        {
          label: '现剥紫皮蒜熬双味秘制辣油',
          tags: ['资金-110', '精力-10', '口碑+9'],
          effects: { funds: -110, stamina: -10, reputation: 9, brothAge: 1 },
          toast: '甜辣酸香与蒜蓉劲辣各立一盅，南北食客统统拍案叫绝！'
        },
        {
          label: '买现成桶装辣椒酱省功夫',
          tags: ['资金-35', '精力+5', '口碑-3'],
          effects: { funds: -35, stamina: 5, reputation: -3 },
          toast: '省出时间喘了口气，但常客吐槽少了点手舂蒜蓉的锅气。'
        }
      ]
    },
    {
      id: 'evt_typhoon_signal3',
      category: '天气',
      minDay: 6, maxDay: 23,
      speaker: 'inspector', mood: 'worried',
      title: '三号风球过境突降暴雨',
      body: '傍晚乌云压顶，气象台挂出三号风球，骑楼外暴雨倾盆，半条夜市街都在慌忙收摊，你的锅里却还热着大半锅鲜货！',
      choices: [
        {
          label: '拉紧防雨布，推入骑楼檐下照常开火',
          tags: ['精力-15', '资金+180', '口碑+8'],
          effects: { stamina: -15, funds: 180, reputation: 8 },
          toast: '全街只剩你一家亮着暖黄灯泡！躲雨路人挤满棚下，滚烫牛杂卖出双倍感动！'
        },
        {
          label: '提前收摊把余料分送附近保安保洁',
          tags: ['鲜货-14', '精力+15', '口碑+10'],
          effects: { stock: -14, stamina: 15, reputation: 10, conscience: 12 },
          toast: '保洁阿姨捧着热碗连声道谢，雨停后全小区都夸你是仁义好摊主！'
        }
      ]
    },
    {
      id: 'evt_old_cantonese_picky',
      category: '食客',
      minDay: 3, maxDay: 20,
      speaker: 'granny', mood: 'angry',
      title: '老广叔伯挑刺“牛筋唔够腍”',
      body: '穿着汗衫摇蒲扇的陈伯夹起一块牛筋抿了抿，皱眉敲碗：“后生仔，这锅火候差半个钟，牛筋唔够软糯，点对得起老街招牌？”',
      choices: [
        {
          label: '虚心赔礼重换一碗焖透的，请教火候',
          tags: ['资金-35', '口碑+9', '老汤+1年'],
          effects: { funds: -35, reputation: 9, brothAge: 1, conscience: 6 },
          toast: '陈伯反倒笑开了花，指点你加两片干陈皮去腥提软，从此天天带茶友来捧场！'
        },
        {
          label: '嘴硬回怼“年轻人就爱吃嚼劲”',
          tags: ['口碑-8', '精力-4'],
          effects: { reputation: -8, stamina: -4 },
          toast: '陈伯哼了一声起身走人，附近几个街坊也跟着嘀咕你脾气太冲。'
        }
      ]
    },
    {
      id: 'evt_late_student_group',
      category: '食客',
      minDay: 2, maxDay: 16,
      speaker: 'aming', mood: 'happy',
      title: '晚自习高中生组团解馋',
      body: '十点半刚放学，七八个背书包的高中生凑零花钱围在锅边眼巴巴吞口水：“老板，能不能拼一大盆萝卜牛肺，多浇两勺汤？”',
      choices: [
        {
          label: '装满大盆再免费送一盘热萝卜',
          tags: ['鲜货-10', '资金+95', '口碑+8'],
          effects: { stock: -10, funds: 95, reputation: 8, conscience: 8 },
          toast: '孩子们欢呼雀跃，发到校园墙后第二天整个年级都知道你家良心大份！'
        },
        {
          label: '按标准小碗单点，绝不破例',
          tags: ['资金+115', '口碑-1'],
          effects: { funds: 115, reputation: -1 },
          toast: '规矩立住了，账面多收二十块，学生们吃得有点意犹未尽。'
        }
      ]
    },
    {
      id: 'evt_drunk_troublemaker',
      category: '食客',
      minDay: 6, maxDay: 22,
      speaker: 'landlord', mood: 'angry',
      title: '醉汉插队掀桌闹事',
      body: '两个喝高了的酒客摇摇晃晃挤到队头，拍着黄铜锅边嚷嚷先剪他们的，后面排了二十分钟的街坊顿时炸了锅！',
      choices: [
        {
          label: '稳住气势端杯热汤劝回队尾，维护秩序',
          tags: ['精力-10', '口碑+10', '资金+60'],
          effects: { stamina: -10, reputation: 10, funds: 60 },
          toast: '你不卑不亢护住老顾客，醉汉反被全队目光盯得不好意思，乖乖排队买单！'
        },
        {
          label: '怕惹事偷偷先给他们装了两碗打发',
          tags: ['资金+70', '口碑-11'],
          effects: { funds: 70, reputation: -11 },
          toast: '排队的熟客气得当场散了一半：“连排队都不讲规矩，以后不来了！”'
        }
      ]
    },
    {
      id: 'evt_food_safety_check',
      category: '监管',
      minDay: 6, maxDay: 24,
      speaker: 'inspector', mood: 'worried',
      title: '市场食安突击抽检',
      body: '两位身穿制服的食安巡查员亮出证件，直奔你的操作台检查生熟分离、进货台账与不锈钢剪刀消毒记录！',
      choices: [
        {
          label: '大大方方亮出屠宰票据与留样盒',
          tags: ['精力-6', '口碑+11', '良心+6'],
          effects: { stamina: -6, reputation: 11, conscience: 6 },
          toast: '巡查员当场贴上“笑脸A级示范档口”贴纸，路人一看放心排起长队！'
        },
        {
          label: '慌忙补填台账并买新消毒柜整改',
          tags: ['资金-220', '口碑+4', '精力-8'],
          effects: { funds: -220, reputation: 4, stamina: -8 },
          toast: '花钱补齐了紫外线消毒柜，总算平稳过关，摊位看着更正规体面。'
        }
      ]
    },
    {
      id: 'evt_gas_tank_empty',
      category: '突发',
      minDay: 4, maxDay: 21,
      speaker: 'boss', mood: 'shocked',
      title: '晚高峰煤气罐突然见底',
      body: '正是人最多的时候，黄铜锅底火苗“噗”地一矮！备用煤气罐还没送到，锅里的汤温眼看就要掉下来！',
      choices: [
        {
          label: '加急出双倍跑腿费十分钟送新罐',
          tags: ['资金-150', '口碑+5', '老汤+1年'],
          effects: { funds: -150, reputation: 5, brothAge: 1 },
          toast: '新罐火速接上，老汤没断滚、食客没等急，稳住了晚高峰黄金半小时！'
        },
        {
          label: '扛起空罐自己蹬三轮去加气站换',
          tags: ['精力-20', '资金-50', '口碑-3'],
          effects: { stamina: -20, funds: -50, reputation: -3 },
          toast: '省了一百块跑腿费，可跑得满头大汗，回来时队尾走掉了几位客人。'
        }
      ]
    },
    {
      id: 'evt_takeout_commission',
      category: '商战',
      minDay: 7, maxDay: 22,
      speaker: 'capital', mood: 'smug',
      title: '外卖平台经理推高抽成推广',
      body: '穿Polo衫的平台运营递来名片：“老板，签独家上线首屏热推，抽成24%再配满减补贴，明天订单立刻翻三倍！”',
      choices: [
        {
          label: '算清毛利拒签高抽成，建老街熟客预留群',
          tags: ['精力-8', '口碑+8', '资金+110'],
          effects: { stamina: -8, reputation: 8, funds: 110 },
          toast: '不给平台白打工！街坊提前报单到店自提，每碗净利实打实留在兜里！'
        },
        {
          label: '咬牙签约换一周爆单曝光',
          tags: ['资金+220', '精力-18', '口碑-4'],
          effects: { funds: 220, stamina: -18, reputation: -4 },
          toast: '单量瞬间冲高，可打包送到家萝卜泡烂了，还累得腰直不起来。'
        }
      ]
    },
    {
      id: 'evt_neighbor_poach_helper',
      category: '同行',
      minDay: 9, maxDay: 23,
      speaker: 'capital', mood: 'smug',
      title: '同行高薪挖角切配大姨',
      body: '帮你切配洗料最麻利的芳姨犹豫地搓着围裙：“老板，街口新开的牛杂店开高五百块挖我过去，我舍不得走，可家里孩子要交学费……”',
      choices: [
        {
          label: '当场给芳姨涨薪加分红，留住核心熟手',
          tags: ['资金-240', '精力+15', '口碑+7'],
          effects: { funds: -240, stamina: 15, reputation: 7, conscience: 10 },
          toast: '芳姨眼眶一红：“老板讲义气，我干到退休！”手速更快，帮你省下大半精力！'
        },
        {
          label: '好聚好散放人，自己咬牙多顶两小时',
          tags: ['资金+60', '精力-18', '口碑-2'],
          effects: { funds: 60, stamina: -18, reputation: -2 },
          toast: '省下了人工开支，但每天洗牛杂剪料全压在自己肩上，累得够呛。'
        }
      ]
    },
    {
      id: 'evt_blogger_extortion',
      category: '食客',
      minDay: 8, maxDay: 24,
      speaker: 'blogger', mood: 'smug',
      title: '探店小网红暗示“免单写好评”',
      body: '举着手机补光灯的小博主架起三脚架：“老板，我两万粉呢！今晚这三大碗牛筋霸王餐给免单再包个两百块车马费，我保你上同城热榜！”',
      choices: [
        {
          label: '硬气拒绝：“好不好吃全凭嘴说，照价买单”',
          tags: ['口碑+10', '良心+10', '资金+90'],
          effects: { reputation: 10, conscience: 10, funds: 90 },
          toast: '旁边真食客拍下你硬刚白嫖的片段发上网，反而冲上同城热议，口碑爆棚！'
        },
        {
          label: '花钱买曝光，免单再塞两百车马费',
          tags: ['资金-200', '口碑+3', '良心-6'],
          effects: { funds: -200, reputation: 3, conscience: -6 },
          toast: '第二天来了些打卡游客，但老街坊私下嘀咕这博主拍啥都吹，水分太大。'
        }
      ]
    },
    {
      id: 'evt_bone_price_hike',
      category: '货源',
      minDay: 7, maxDay: 24,
      speaker: 'butcher', mood: 'worried',
      title: '牛筒骨涨价三成',
      body: '临近节庆牛肉行市大涨，熬老汤必须用的鲜牛筒骨一夜涨价三成。同条街好几家都在悄悄改用猪骨粉勾兑汤底。',
      choices: [
        {
          label: '宁可少赚，坚持每天四十斤真牛筒骨',
          tags: ['资金-200', '老汤+2年', '口碑+9'],
          effects: { funds: -200, brothAge: 2, reputation: 9, conscience: 10 },
          toast: '别的摊汤越来越寡，唯独你家一口下去满嘴胶质回甘，单价涨两块照样排队！'
        },
        {
          label: '减半牛骨，添点便宜骨粉撑浓稠度',
          tags: ['资金+90', '老汤-2年', '口碑-8'],
          effects: { funds: 90, brothAge: -2, reputation: -8, conscience: -12 },
          toast: '短期账面好看了些，但汤面浮起一层怪沫，老熟客喝一口便皱眉摇头。'
        }
      ]
    },
    {
      id: 'evt_herbal_tea_combo',
      category: '经营',
      minDay: 5, maxDay: 22,
      speaker: 'granny', mood: 'happy',
      title: '凉茶铺阿叔提议跨界搭售',
      body: '隔壁老字号凉茶铺阿叔笑眯眯端来两杯竹蔗茅根水：“吃热气牛杂配我家的冰凉茶最解腻！咱们互相放牌子，卖一杯我返你两块！”',
      choices: [
        {
          label: '欣然联名，推出“热牛杂+冰竹蔗”黄金搭档',
          tags: ['资金+180', '口碑+7', '精力+6'],
          effects: { funds: 180, reputation: 7, stamina: 6 },
          toast: '街坊吃得爽口不上火，两家老铺互带客流，成了老街最火宵夜组合！'
        },
        {
          label: '自己进冰柜卖普通罐装饮料赚全利',
          tags: ['资金-110', '精力-6', '口碑+2'],
          effects: { funds: -110, stamina: -6, reputation: 2 },
          toast: '多了份饮品收入，不过冰柜耗电占地方，少了点邻里互助的热乎气。'
        }
      ]
    },
    {
      id: 'evt_secret_beef_tripe_cuts',
      category: '经营',
      minDay: 6, maxDay: 23,
      speaker: 'boss', mood: 'happy',
      title: '推出“隐藏部位”牛欢喜与牛脆骨',
      body: '老梁今天多留出几斤稀罕的牛脆骨和牛百叶边料，行家最馋这口“限量隐藏菜单”，但处理起来极费刀工和火候。',
      choices: [
        {
          label: '每日限量二十份，打出“老饕隐藏菜单”',
          tags: ['资金-130', '精力-10', '口碑+10'],
          effects: { funds: -130, stamina: -10, reputation: 10, brothAge: 1 },
          toast: '食客为了抢隐藏部位提前半小时来蹲点，摊位瞬间有了高端老字号范儿！'
        },
        {
          label: '太费精力，专心做好经典四样主打',
          tags: ['精力+10', '口碑+2'],
          effects: { stamina: 10, reputation: 2 },
          toast: '出品节奏更稳，自己也能早半小时收摊喘口气。'
        }
      ]
    },
    {
      id: 'evt_power_outage',
      category: '突发',
      minDay: 8, maxDay: 24,
      speaker: 'aming', mood: 'worried',
      title: '老街变压器跳闸全巷停电',
      body: '晚九点“砰”的一声，整条骑楼老街黑灯瞎火！其他店全摸黑关门，唯独你的黄铜老汤锅是明火烧着，还冒着滚滚白气！',
      choices: [
        {
          label: '点起应急露营灯和红灯笼，办起“烛光牛杂局”',
          tags: ['资金+210', '口碑+10', '精力-8'],
          effects: { funds: 210, reputation: 10, stamina: -8 },
          toast: '暖红灯火映着漫天热气，食客围坐捧碗直呼像港片名场面，手机拍个不停！'
        },
        {
          label: '趁停电早点收档休息养神',
          tags: ['精力+22', '鲜货-10'],
          effects: { stamina: 22, stock: -10 },
          toast: '难得睡了个早觉，第二天精神抖擞，只是损耗了些鲜货。'
        }
      ]
    },
    {
      id: 'evt_night_shift_nurses',
      category: '食客',
      minDay: 5, maxDay: 24,
      speaker: 'aming', mood: 'warm',
      title: '急诊科医护下晚班打包大单',
      body: '医院急诊科两位护士小跑过来：“老板，科室十个人刚忙完手术饿坏了，还有没有热乎牛杂？我们赶时间！”',
      choices: [
        {
          label: '优先加急现剪十份，每份多送块热萝卜打八折',
          tags: ['鲜货-16', '资金+190', '口碑+12'],
          effects: { stock: -16, funds: 190, reputation: 12, conscience: 12 },
          toast: '医护人员捧着热腾腾的保温袋眼眶发暖，此后整个医院夜班都认准你家！'
        },
        {
          label: '按原价正常排队打包不插队',
          tags: ['鲜货-14', '资金+240', '口碑+2'],
          effects: { stock: -14, funds: 240, reputation: 2 },
          toast: '多收了五十块，大家井然有序，只是护士们多等了一刻钟。'
        }
      ]
    },
    {
      id: 'evt_copper_pot_repair',
      category: '老汤',
      minDay: 10, maxDay: 24,
      speaker: 'boss', mood: 'worried',
      title: '老黄铜汤锅渗汤告急',
      body: '陪你征战多年的手打黄铜大锅底部被炭火烧出细微沙眼，隐隐往外渗卤汁。西关老铜匠说能锡焊修补，也能重打一口厚底双层锅。',
      choices: [
        {
          label: '重金请西关铜匠订制厚底双层传家铜锅',
          tags: ['资金-320', '老汤+3年', '口碑+8'],
          effects: { funds: -320, brothAge: 3, reputation: 8 },
          toast: '新铜锅受热均匀绝不糊底，金灿灿摆在档口宛如镇店之宝！'
        },
        {
          label: '先锡焊补漏凑合用着省本钱',
          tags: ['资金-80', '老汤+0年'],
          effects: { funds: -80 },
          toast: '止住了渗漏，省下两百多块本金，继续稳步积蓄实力。'
        }
      ]
    },
    {
      id: 'evt_street_renovation',
      category: '突发',
      minDay: 11, maxDay: 24,
      speaker: 'inspector', mood: 'worried',
      title: '老街市政修路围挡三天',
      body: '街道办在巷口立起蓝色施工围挡，过路散客瞬间少了一半！隔壁几家摊主都在唉声叹气准备歇业。',
      choices: [
        {
          label: '在围挡拐角立暖光手写指引牌+发试吃小杯',
          tags: ['资金-100', '精力-10', '口碑+9'],
          effects: { funds: -100, stamina: -10, reputation: 9, stock: -6 },
          toast: '路人闻着试吃杯的浓郁牛骨香绕路找进来，生意不降反升！'
        },
        {
          label: '趁人少缩减备货，顺便整理老汤配方',
          tags: ['精力+16', '老汤+1年'],
          effects: { stamina: 16, brothAge: 1 },
          toast: '养精蓄锐把老汤又收浓了一分，静候围挡拆除后大爆发。'
        }
      ]
    },
    {
      id: 'evt_franchise_copycat',
      category: '商战',
      minDay: 12, maxDay: 24,
      speaker: 'capital', mood: 'angry',
      title: '山寨摊抄袭你的招牌与红底金字',
      body: '两条街外冒出个“正宗老街牛杂分号”，连灯笼配色和口号都照搬你的，还用劣质冻货卖九块九，不少外地客人差点走错！',
      choices: [
        {
          label: '当场注册商标印防伪腰封，在店口挂“仅此一家”木匾',
          tags: ['资金-240', '口碑+11', '良心+5'],
          effects: { funds: -240, reputation: 11, conscience: 5 },
          toast: '专业防伪品牌立住脚跟，客人吃完山寨货再对比你的老汤，反而更死心塌地！'
        },
        {
          label: '懒得扯皮，埋头熬汤用味道说话',
          tags: ['老汤+1年', '口碑+3'],
          effects: { brothAge: 1, reputation: 3 },
          toast: '省下二百四注册费，老街坊认脸不认牌，但外地游客偶尔还是会走岔。'
        }
      ]
    },
    {
      id: 'evt_autumn_festival_rush',
      category: '经营',
      minDay: 13, maxDay: 24,
      speaker: 'blogger', mood: 'happy',
      title: '老街庙会花灯夜客流井喷',
      body: '今晚骑楼举办岭南花灯夜游，人潮比平时多出三倍！提前多备鲜货能大干一票，但手脚跟不上容易忙中出错。',
      choices: [
        {
          label: '火力全开加备鲜货，请临时洗碗工拼一夜爆单',
          tags: ['资金-180', '鲜货+30', '精力-14'],
          effects: { funds: -180, stock: 30, stamina: -14, reputation: 8 },
          toast: '满街灯火配滚沸铜锅，这一夜剪得火花四溅，直接冲上全街口碑第一！'
        },
        {
          label: '限量售完即止，保证每一碗都是顶配出品',
          tags: ['口碑+7', '精力+8', '资金+90'],
          effects: { reputation: 7, stamina: 8, funds: 90 },
          toast: '九点半挂出“今日售罄”木牌，饥饿营销反倒让没吃上的游客第二天更早来排队！'
        }
      ]
    },
    {
      id: 'evt_overseas_cantonese',
      category: '食客',
      minDay: 14, maxDay: 24,
      speaker: 'granny', mood: 'warm',
      title: '华侨老先生回乡寻童年牛杂味',
      body: '白发苍苍的归国老华侨柱着拐杖，颤巍巍舀起一勺清亮老汤喝下，突然眼眶湿润：“四十年没回老街，这就是我阿妈牵我吃的味道！”',
      choices: [
        {
          label: '免费打包真空老汤底料赠他带回海外',
          tags: ['资金-60', '口碑+13', '良心+14'],
          effects: { funds: -60, reputation: 13, conscience: 14 },
          toast: '老先生执意留下亲笔题字“岭南真味”，挂在店里镇场，引来无数慕名食客！'
        },
        {
          label: '礼貌收下老先生的高额打赏留作发展本金',
          tags: ['资金+320', '口碑+4'],
          effects: { funds: 320, reputation: 4 },
          toast: '老先生欣慰离去，给你留下一笔厚重的创业助力资金。'
        }
      ]
    },
    {
      id: 'evt_cold_chain_supplier',
      category: '货源',
      minDay: 15, maxDay: 24,
      speaker: 'butcher', mood: 'happy',
      title: '潮汕牧场直供冷鲜专线签约',
      body: '屠宰场老梁牵线潮汕本地黄牛牧场，每天凌晨冷链直达骑楼，鲜牛肚牛筋比市场批发还便宜两成，但需要一次性预付货款。',
      choices: [
        {
          label: '果断签下牧场直供，锁死顶级鲜货源头',
          tags: ['资金-340', '鲜货+36', '口碑+10'],
          effects: { funds: -340, stock: 36, reputation: 10, conscience: 6, stockQuality: 'fresh' },
          toast: '直供鲜货一开箱还带着温热弹性，你家正式掌握连资本连锁都羡慕的上游命脉！'
        },
        {
          label: '资金流为王，暂不签长约按日现结',
          tags: ['资金+50', '鲜货+10'],
          effects: { funds: 50, stock: 10 },
          toast: '手头资金更灵活，从容应对接下来的商战风浪。'
        }
      ]
    },
    {
      id: 'evt_winter_solstice_pot',
      category: '经营',
      minDay: 16, maxDay: 24,
      speaker: 'boss', mood: 'happy',
      title: '寒潮来袭：砂锅炭炉牛杂煲大爆',
      body: '冷空气一夜把岭南吹到十度，街坊们缩着脖子直喊冷。若添置一批土陶砂锅推“炭炉滚烫牛杂煲”，客单价能翻一倍！',
      choices: [
        {
          label: '进货三十口老土砂锅，现炖炭炉牛杂煲',
          tags: ['资金-220', '口碑+10', '老汤+2年'],
          effects: { funds: -220, reputation: 10, brothAge: 2, fundsBonusDay: 160 },
          toast: '寒夜里砂锅咕嘟冒泡，一桌围坐四五人，翻台营业额瞬间创下新高！'
        },
        {
          label: '加大热汤纸碗供应，主打快买快走翻台',
          tags: ['资金+140', '精力-6', '口碑+3'],
          effects: { funds: 140, stamina: -6, reputation: 3 },
          toast: '出餐速度丝毫未降，冻僵的上班族端着滚烫大碗边走边吃直呼过瘾。'
        }
      ]
    },
    {
      id: 'evt_chef_apprentice',
      category: '经营',
      minDay: 17, maxDay: 24,
      speaker: 'aming', mood: 'happy',
      title: '年轻学徒登门拜师学艺',
      body: '二十出头的小伙子连吃七天牛杂后主动递茶：“老板，我不想进厂拧螺丝了，我想跟着学洗牛杂、熬老汤，管饭就行！”',
      choices: [
        {
          label: '收下关门徒弟，倾囊相授洗料熬汤基本功',
          tags: ['资金-90', '精力+18', '口碑+6'],
          effects: { funds: -90, stamina: 18, reputation: 6, conscience: 8 },
          toast: '小徒弟踏实肯干，凌晨替你守汤火，你终于能挺直腰板谋划连锁大局！'
        },
        {
          label: '怕秘方外泄婉拒，只招按小时结算的零工',
          tags: ['资金-60', '精力+8'],
          effects: { funds: -60, stamina: 8 },
          toast: '守住了独家老汤核心，只是少了份衣钵相传的热血。'
        }
      ]
    },
    {
      id: 'evt_charity_elderly',
      category: '街坊',
      minDay: 18, maxDay: 24,
      speaker: 'granny', mood: 'warm',
      title: '社区敬老院重阳暖心宴',
      body: '居委会大姐来商量，街尾敬老院三十位独居老人牙口不好，特别馋炖得烂糊入味的白萝卜和牛肺，想请你帮做一锅暖心餐。',
      choices: [
        {
          label: '义务慢炖三小时烂糊萝卜牛杂免费送去',
          tags: ['鲜货-18', '精力-12', '口碑+14'],
          effects: { stock: -18, stamina: -12, reputation: 14, conscience: 18 },
          toast: '老人们吃得满脸笑纹，街道报和本地号争相点赞，你成了老街最有温度的招牌！'
        },
        {
          label: '按成本价接单，保本不亏献份心意',
          tags: ['鲜货-12', '资金+80', '口碑+6'],
          effects: { stock: -12, funds: 80, reputation: 6, conscience: 6 },
          toast: '既照顾了老街坊，也没让账本吃紧，街坊都夸你实在。'
        }
      ]
    },
    {
      id: 'evt_venture_buyout_offer',
      category: '商战',
      minDay: 19, maxDay: 24,
      speaker: 'capital', mood: 'smug',
      title: '连锁资本密探上门开价收编',
      body: '上次砸盘没压垮你，资本方副总换上笑脸递来合作书：“何必天天凌晨熬汤？把招牌卖给我们做预制包加盟，先打五百块诚意金！”',
      choices: [
        {
          label: '把合同推回去：“老街牛杂绝不做预制料包！”',
          tags: ['口碑+14', '良心+16', '老汤+2年'],
          effects: { reputation: 14, conscience: 16, brothAge: 2 },
          toast: '拒绝贴牌割韭菜！全城食客听闻你的风骨，预约排队排到下个月！'
        },
        {
          label: '签下预制料包授权先拿一笔丰厚授权费',
          tags: ['资金+520', '口碑-16', '良心-25'],
          effects: { funds: 520, reputation: -16, conscience: -25 },
          toast: '账户立刻多出一大笔资金，但阿婆听见风声后长叹一声，转身走进了雨巷。'
        }
      ]
    }
  ];

  // 食材与浇头
  var INGREDIENTS = [
    { id: 'radish',   name: '白萝卜',   short: '萝卜',   kind: 'main',    price: 14, color: '#F3DFB6', stroke: '#B97834', artKey: 'ing-radish' },
    { id: 'tripe',    name: '金钱牛肚', short: '牛肚',   kind: 'main',    price: 20, color: '#C78A52', stroke: '#6B3B16', artKey: 'ing-tripe' },
    { id: 'lung',     name: '软糯牛肺', short: '牛肺',   kind: 'main',    price: 18, color: '#9C4D34', stroke: '#522014', artKey: 'ing-lung' },
    { id: 'tendon',   name: '秘制牛筋', short: '牛筋',   kind: 'main',    price: 25, color: '#D6943B', stroke: '#7A4312', artKey: 'ing-tendon' },
    { id: 'chili',    name: '红亮辣油', short: '淋辣油', kind: 'topping', price: 9,  color: '#E0341A', stroke: '#7D1408', artKey: 'ing-chili' },
    { id: 'scallion', name: '蒜蓉葱花', short: '蒜蓉葱', kind: 'topping', price: 7,  color: '#48B868', stroke: '#1E6134', artKey: 'ing-scallion' }
  ];

  var INGREDIENT_MAP = {};
  for (var i = 0; i < INGREDIENTS.length; i++) {
    INGREDIENT_MAP[INGREDIENTS[i].id] = INGREDIENTS[i];
  }

  // 4 项永久设备与人力升级
  var UPGRADES = [
    { id: 'pot',     name: '双层大铜锅',   shortName: '大铜锅',   desc: '剪配增效+额外小费', baseCost: 140, costGrowth: 1.58, maxLevel: 6, iconColor: '#E5B24C' },
    { id: 'auntie',  name: '手速切配大姨', shortName: '切配大姨', desc: '自动剪肉+省老板精力', baseCost: 180, costGrowth: 1.64, maxLevel: 6, iconColor: '#FF784E' },
    { id: 'speaker', name: '骑楼灯箱招牌', shortName: '骑楼招牌', desc: '客流翻倍+贵客概率', baseCost: 160, costGrowth: 1.60, maxLevel: 6, iconColor: '#4FD1C5' },
    { id: 'broth',   name: '百年老汤秘方', shortName: '老汤秘方', desc: '全菜品单价大幅飙升', baseCost: 190, costGrowth: 1.68, maxLevel: 6, iconColor: '#F6AD55' }
  ];

  var CUSTOMERS = [
    { id: 'worker',  name: '加班白领', shirt: '#3B6E9C', hat: '#263849', hair: '#1E1B18', skin: '#F5C9A6', tipMult: 1.0,  patience: 18, vip: false },
    { id: 'student', name: '放学姑娘', shirt: '#D95E7A', hat: null,      hair: '#2B1B17', skin: '#FAD6B8', tipMult: 1.05, patience: 19, vip: false },
    { id: 'aunt',    name: '街坊阿婆', shirt: '#5B8A5E', hat: null,      hair: '#B8B8C0', skin: '#EBC09D', tipMult: 1.15, patience: 21, vip: false },
    { id: 'rider',   name: '夜班骑手', shirt: '#E5A124', hat: '#E5A124', hair: '#211C19', skin: '#EBB992', tipMult: 1.25, patience: 16, vip: false },
    { id: 'uncle',   name: '老广食客', shirt: '#7C5A3C', hat: '#4B3624', hair: '#3B302A', skin: '#E6B58E', tipMult: 1.32, patience: 18, vip: false },
    { id: 'blogger', name: '探店达人', shirt: '#9A42C8', hat: '#F8C146', hair: '#23172B', skin: '#FBE0C8', tipMult: 1.85, patience: 16, vip: true }
  ];

  AIGCUtils.IndustryData = {
    SHOP_TIERS: SHOP_TIERS,
    PROCUREMENT_OPTIONS: PROCUREMENT_OPTIONS,
    BROTH_ACTIONS: BROTH_ACTIONS,
    DAYS: DAYS,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS,
    INGREDIENTS: INGREDIENTS,
    INGREDIENT_MAP: INGREDIENT_MAP,
    UPGRADES: UPGRADES,
    CUSTOMERS: CUSTOMERS
  };
})();
