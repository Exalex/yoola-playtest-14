(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // ── 5 阶店铺肉眼可见跃升 ────────────────────────────────────────────────
  var TIERS = [
    {
      tier: 1,
      name: '三轮卤味小推车',
      plaque: '老街卤摊',
      threshold: 0,
      artKey: 'stall-tier-1',
      tagline: '蓝白雨棚煤球炉，巷口飘香第一步'
    },
    {
      tier: 2,
      name: '红灯笼夜市大排档',
      plaque: '秘制老卤摊',
      threshold: 3200,
      artKey: 'stall-tier-2',
      tagline: '朱红折棚双排灯，半条夜市排长队'
    },
    {
      tier: 3,
      name: '复古红砖老字号铺',
      plaque: '传世老卤坊',
      threshold: 11000,
      artKey: 'stall-tier-3',
      tagline: '青砖木梁铜老鼎，十里老饕慕名来'
    },
    {
      tier: 4,
      name: '非遗卤味连锁总店',
      plaque: '百味老卤堂',
      threshold: 28000,
      artKey: 'stall-tier-4',
      tagline: '双层暖阁伴手礼，金龙双耳老汤锅'
    },
    {
      tier: 5,
      name: '百年老汤非遗世家',
      plaque: '天下第一卤',
      threshold: 62000,
      artKey: 'stall-tier-5',
      tagline: '朱漆飞檐九鼎香，非遗金匾全城扬'
    }
  ];

  // ── 6 种核心招牌卤味（含肉类周期分组与鲜度损耗特性） ─────────────────────
  var DISHES = [
    {
      id: 'duck-neck',
      name: '绝味鸭脖',
      shortName: '鸭脖',
      artKey: 'dish-duck-neck',
      group: 'duck',
      groupName: '鸭货类',
      baseCost: 18,
      baseSell: 44,
      startStock: 5,
      spoilRate: 0.14,
      brothDrain: 0.8,
      color: '#B5451C',
      accent: '#E88A38',
      tag: '夜市快销',
      lore: '卤透骨缝、微麻回甜，夜市人手一根的回头客引流硬通货。'
    },
    {
      id: 'lotus-root',
      name: '脆爽卤藕片',
      shortName: '藕片',
      artKey: 'dish-lotus-root',
      group: 'veg',
      groupName: '素菜类',
      baseCost: 12,
      baseSell: 32,
      startStock: 4,
      spoilRate: 0.08,
      brothDrain: 0.4,
      color: '#D29250',
      accent: '#F5CCA0',
      tag: '高利走量',
      lore: '七孔粉藕挂满琥珀卤汁，损耗极低，最考验老汤底香。'
    },
    {
      id: 'chicken-feet',
      name: '虎皮脱骨鸡爪',
      shortName: '鸡爪',
      artKey: 'dish-chicken-feet',
      group: 'duck',
      groupName: '禽爪类',
      baseCost: 23,
      baseSell: 56,
      startStock: 3,
      spoilRate: 0.14,
      brothDrain: 0.9,
      color: '#C96A26',
      accent: '#F4B85B',
      tag: '追剧爆款',
      lore: '先炸起虎皮再泡冰水入老汤，一抿脱骨、胶质黏唇。'
    },
    {
      id: 'pork-trotter',
      name: '软糯大猪蹄',
      shortName: '猪蹄',
      artKey: 'dish-pork-trotter',
      group: 'pork',
      groupName: '猪肉类',
      baseCost: 42,
      baseSell: 102,
      startStock: 1,
      spoilRate: 0.16,
      brothDrain: -0.6,
      color: '#A93A16',
      accent: '#F09A43',
      tag: '反哺老汤',
      lore: '满锅胶原反哺老汤越卤越醇，踩准猪价周期利润惊人。'
    },
    {
      id: 'beef-tripe',
      name: '弹牙金钱肚',
      shortName: '金钱肚',
      artKey: 'dish-beef-tripe',
      group: 'beef',
      groupName: '牛杂类',
      baseCost: 58,
      baseSell: 142,
      startStock: 0,
      spoilRate: 0.22,
      brothDrain: 1.2,
      color: '#9C5525',
      accent: '#E5B26E',
      tag: '老饕硬菜',
      lore: '蜂窝纹理吸足陈汤，隔夜最怕走鲜，宜快进快出。'
    },
    {
      id: 'braised-beef',
      name: '秘制酱卤牛肉',
      shortName: '卤牛肉',
      artKey: 'dish-braised-beef',
      group: 'beef',
      groupName: '牛肉类',
      baseCost: 84,
      baseSell: 215,
      startStock: 0,
      spoilRate: 0.18,
      brothDrain: 1.1,
      color: '#7A2714',
      accent: '#D46A38',
      tag: '镇店之宝',
      premium: true,
      lore: '牛腱子冷浸切片，筋络如玛瑙，礼盒与宴席最认这道硬招牌。'
    }
  ];

  // ── 12 味传统香料（君臣佐使配比养 1.0x → 6.0x 陈年老汤） ────────────────
  var SPICES = [
    { id: 'star-anise', name: '广西八角', role: '君', baseCost: 110, aromaAdd: 0.22, yearsAdd: 1, maxLv: 3, color: '#8C3B17', desc: '主香定调，立老汤筋骨' },
    { id: 'cinnamon', name: '古树桂皮', role: '君', baseCost: 160, aromaAdd: 0.26, yearsAdd: 1, maxLv: 3, color: '#A85224', desc: '厚重辛甜，压肉腥聚醇香' },
    { id: 'tsaoko', name: '云南草果', role: '君', baseCost: 240, aromaAdd: 0.30, yearsAdd: 2, maxLv: 3, color: '#7D4A2B', desc: '去籽拍裂，直透牛腱深筋' },
    { id: 'angelica', name: '川产白芷片', role: '君', baseCost: 320, aromaAdd: 0.32, yearsAdd: 2, maxLv: 3, color: '#C9A46B', desc: '去禽类土腥，久煮不发苦' },

    { id: 'peppercorn', name: '汉源花椒', role: '臣', baseCost: 390, aromaAdd: 0.34, yearsAdd: 2, maxLv: 3, color: '#B53828', desc: '青红双椒配比，微麻引津' },
    { id: 'bay-leaf', name: '岭南香叶', role: '臣', baseCost: 460, aromaAdd: 0.34, yearsAdd: 2, maxLv: 3, color: '#4E8244', desc: '清香托底，解大肉肥腻' },
    { id: 'fennel', name: '甘肃小茴香', role: '臣', baseCost: 560, aromaAdd: 0.38, yearsAdd: 2, maxLv: 3, color: '#7B8A35', desc: '尾香飘半条街，专勾路人魂' },
    { id: 'clove', name: '公丁香芯', role: '臣', baseCost: 700, aromaAdd: 0.44, yearsAdd: 3, maxLv: 3, color: '#6E2E1C', desc: '用量克克计较，透骨留芳' },

    { id: 'amomum', name: '阳春砂仁籽', role: '佐', baseCost: 880, aromaAdd: 0.46, yearsAdd: 3, maxLv: 3, color: '#8A633C', desc: '温润化浊，保老汤久熬不燥' },
    { id: 'chenpi', name: '十年老陈皮', role: '佐', baseCost: 1080, aromaAdd: 0.50, yearsAdd: 4, maxLv: 3, color: '#C46F1D', desc: '果香回甘，连吃三块不腻口' },

    { id: 'gardenia', name: '天然黄栀子', role: '使', baseCost: 1280, aromaAdd: 0.52, yearsAdd: 4, maxLv: 3, color: '#D9961E', desc: '纯植物上色，琥珀油润不发黑' },
    { id: 'rock-sugar', name: '陈年黄冰糖引', role: '使', baseCost: 1550, aromaAdd: 0.62, yearsAdd: 5, maxLv: 3, color: '#E8B138', desc: '古法炒糖色，挂亮封香成绝品' }
  ];

  // ── 4 大摊位选址 ──────────────────────────────────────────────────────────
  var LOCATIONS = [
    {
      id: 'market',
      name: '菜场早市口',
      rent: 0,
      priceMult: 1.0,
      spawnInterval: 2.7,
      minDay: 1,
      minRep: 0,
      prefer: ['lotus-root', 'duck-neck', 'chicken-feet'],
      desc: '免摊位费，街坊稳健走量，适合起步养汤'
    },
    {
      id: 'nightmarket',
      name: '夜市烟火街',
      rent: 180,
      priceMult: 1.30,
      spawnInterval: 1.95,
      minDay: 1,
      minRep: 0,
      prefer: ['duck-neck', 'pork-trotter', 'chicken-feet'],
      desc: '客流翻涌连击爽，鸭脖猪蹄抢着买'
    },
    {
      id: 'community',
      name: '高档小区门口',
      rent: 420,
      priceMult: 1.65,
      spawnInterval: 2.15,
      minDay: 1,
      minRep: 50,
      prefer: ['braised-beef', 'beef-tripe', 'pork-trotter'],
      desc: '口碑≥50入驻，熟客豪气，易出伴手礼与团购大单'
    },
    {
      id: 'heritage',
      name: '非遗文旅老街',
      rent: 760,
      priceMult: 1.98,
      spawnInterval: 1.80,
      minDay: 8,
      minRep: 72,
      prefer: ['braised-beef', 'pork-trotter', 'beef-tripe'],
      desc: '第8天且口碑≥72开放，全城游客爆买礼盒'
    }
  ];

  // ── 肉价宏观周期波动（25 天轮动） ──────────────────────────────────────────
  var MARKET_CYCLES = [
    { id: 'normal', label: '行情平稳期', bias: {}, tip: '各品类进价平稳，可留意单品抄底机会。' },
    { id: 'pork_drop', label: '生猪出栏低谷', bias: { pork: -2, duck: 0, beef: 1 }, tip: '猪蹄进价腰斩，抄底入锅还能反哺老汤胶质！' },
    { id: 'duck_panic', label: '鸭货产地丰产', bias: { duck: -2, veg: -1, beef: 1 }, tip: '鸭脖鸡爪批发大跌，夜市走量黄金窗口。' },
    { id: 'beef_surge', label: '寒潮牛肉紧俏', bias: { beef: 2, pork: 1, veg: -1 }, tip: '冷链受阻牛肉暴涨，手里有现货快高抛或切大盘！' },
    { id: 'festival_boom', label: '节前宴席旺季', bias: { pork: 2, beef: 2, duck: 1 }, tip: '全线肉价看涨，老汤香度越高溢价越惊人。' },
    { id: 'veg_harvest', label: '鲜藕丰收上市', bias: { veg: -2, duck: 1, pork: 0 }, tip: '新塘脆藕极便宜，适合低成本稳住流动资金。' }
  ];

  // ── 老汤养护配方（防发酸坏锅） ─────────────────────────────────────────────
  var BROTH_CARE = {
    skim: {
      id: 'skim',
      name: '撇油烧开护汤',
      cost: 35,
      staminaCost: 10,
      healthAdd: 28,
      aromaAdd: 0.04,
      desc: '撇净浮沫再滚沸封锅，杜绝隔夜发酸起泡'
    },
    bone: {
      id: 'bone',
      name: '添筒骨高汤引',
      cost: 120,
      staminaCost: 14,
      healthAdd: 42,
      aromaAdd: 0.12,
      desc: '补足蒸发卤汁与胶质，老汤醇度鲜度双升'
    }
  };

  // ── 每 5 天高潮生死考（Day 5 / 10 / 15 / 20 / 25） ─────────────────────────
  var SURVIVAL_EXAMS = {
    5: {
      id: 'exam_day5',
      day: 5,
      badge: '第5天生死考 · 夜市抢位战',
      title: '首期摊位续约与暴雨冷清夜',
      speaker: 'auntie',
      mood: 'worried',
      body: '头五天试水刚过，夜市管理处来收首期摊位押金 260 银元，偏偏今晚下起连绵冷雨，街上行人稀疏。你是硬扛保位、拉熟客拼单，还是收摊避雨？',
      choices: [
        {
          text: '咬牙缴齐押金，冒雨挂灯熬满一锅热汤',
          tags: ['资金-260', '精力-16', '口碑+12', '老汤鲜度+10'],
          effect: { funds: -260, stamina: -16, reputation: 12, brothHealth: 10, conscience: 8 },
          result: '雨夜路过的食客记住你家那盏暖灯，街坊夸你真靠谱，口碑大涨！'
        },
        {
          text: '微信邻里群发雨夜热卤拼单，预收定金抵押金',
          tags: ['资金-90', '精力-12', '口碑+8'],
          effect: { funds: -90, stamina: -12, reputation: 8, conscience: 4 },
          result: '十几户街坊火速拼单自提，既凑齐摊位费又清掉了易损鲜货！'
        },
        {
          text: '暂退偏僻巷口避租金，明天晴天再战',
          tags: ['精力+14', '口碑-8'],
          effect: { stamina: 14, reputation: -8 },
          result: '保住了手里银元和体力，但老顾客扑空两趟，人气略有回落。'
        }
      ]
    },
    10: {
      id: 'exam_day10',
      day: 10,
      badge: '第10天生死考 · 连锁围剿战',
      title: '隔壁开出「十元一斤连锁鸭脖」砸盘',
      speaker: 'chain_mgr',
      mood: 'sly',
      body: '霓虹大灯一夜亮起，加盟连锁品牌直接把摊摆在你斜对面，喇叭狂喊「鸭脖十元一斤开业大酬宾」！队尾一半路人被勾了过去，今天就是守江山的关键一役！',
      choices: [
        {
          text: '当街现切真材实料试吃 + 上架真空锁鲜伴手礼',
          tags: ['资金-320', '精力-18', '口碑+16', '解锁伴手礼'],
          effect: { funds: -320, stamina: -18, reputation: 16, conscience: 12, setFlag: { chain_counter: 'quality', vacuum_gift: true } },
          result: '食客一口尝出冻肉香精与十年老汤的天壤之别！真空礼盒大卖，单价永久再涨 15%！'
        },
        {
          text: '放血降价硬拼价格战，誓死守住走量盘子',
          tags: ['资金-180', '精力-20', '口碑+5'],
          effect: { funds: -180, stamina: -20, reputation: 5, setFlag: { chain_counter: 'pricewar' } },
          result: '保住了部分客流，但连轴忙活一天利润薄如纸，元气消耗颇重。'
        },
        {
          text: '【情报妙招】错峰主推猪蹄牛肉礼盒，避开鸭脖红海',
          requireFlag: 'chain_intel',
          tags: ['资金+480', '口碑+18', '解锁伴手礼', '暗线奇谋'],
          effect: { funds: 480, reputation: 18, conscience: 10, setFlag: { chain_counter: 'masterstroke', vacuum_gift: true } },
          result: '提前摸清对手只靠低价鸭脖引流！你主打高毛利猪蹄与真空卤牛肉礼盒，反手净赚满钵！'
        }
      ]
    },
    15: {
      id: 'exam_day15',
      day: 15,
      badge: '第15天生死考 · 食安飞检与拆锅验汤',
      title: '市场督导突击飞检 + 美食达人直播验老汤',
      speaker: 'inspector',
      mood: 'proud',
      body: '市监抽检组与本地百万粉丝美食达人同时来到摊前，当场测验老汤酸度、检视香料真伪与鲜肉进货凭证。底气够不够，全看你前 15 天的真功夫！',
      choices: [
        {
          text: '坦荡掀盖亮出12味料包与进货台账，邀达人先尝头汤',
          tags: ['老汤鲜度要求≥55', '口碑大涨', '良心+12'],
          dynamicCheck: 'exam15_audit',
          effect: { stamina: -12, conscience: 12 },
          result: ''
        },
        {
          text: '临时加猛料重油遮味，快步应付检查',
          tags: ['资金-200', '良心-18', '口碑-10'],
          effect: { funds: -200, conscience: -18, reputation: -10, brothHealth: -12 },
          result: '勉强过关但达人皱眉指出香料失衡、回口发腻，直播间弹幕一片质疑。'
        }
      ]
    },
    20: {
      id: 'exam_day20',
      day: 20,
      badge: '第20天生死考 · 百桌宴席豪搏',
      title: '五星酒店婚宴急求 200 份秘制拼盘',
      speaker: 'vip',
      mood: 'happy',
      body: '宴席李总火急火燎找上门：原定供应商卤锅出岔子，明日百桌婚宴缺 200 份硬菜卤拼盘！接全单回报丰厚但极其耗神耗汤，接半单则稳扎稳打。',
      choices: [
        {
          text: '通宵双炉加火接下全单，立下全城宴席金字招牌',
          tags: ['资金+2200', '精力-32', '鲜度-22', '口碑+16'],
          effect: { funds: 2200, revenue: 2200, stamina: -32, brothHealth: -22, reputation: 16, conscience: 8 },
          result: '宾客赞不绝口，李总当场多付 2200 银元赏钱，你家老卤名动半座城！'
        },
        {
          text: '量力只接主桌 80 份精品牛肉猪蹄，保老汤不伤元气',
          tags: ['资金+980', '精力-12', '口碑+10'],
          effect: { funds: 980, revenue: 980, stamina: -12, reputation: 10, conscience: 6 },
          result: '出品份份油亮入味，既稳住老汤鲜度又结交了高端宴席人脉。'
        },
        {
          text: '用冻肉拼凑接全单省成本，先拿大额回款再说',
          tags: ['资金+2600', '良心-28', '口碑-16'],
          effect: { funds: 2600, revenue: 2600, conscience: -28, reputation: -16 },
          result: '厚厚一沓银元落袋，但婚宴上有老饕吃出肉柴，回头客悄然流失。'
        }
      ]
    },
    25: {
      id: 'exam_day25',
      day: 25,
      badge: '第25天终局大考 · 十佳卤味王总评',
      title: '全城老汤评鉴盛典 · 终局封神之战',
      speaker: 'blogger',
      mood: 'proud',
      body: '25 天风雨兼程终于迎来全城「市井非遗卤味王」终极评比！评委团、街坊老客与暗线故人齐聚摊前，请献出你压箱底的终极一锅！',
      choices: [
        {
          text: '献上「二十五日陈年母汤」全席卤拼，以真味定乾坤',
          tags: ['总评加分', '触发最终命运战报'],
          effect: { reputation: 8, conscience: 6, triggerEnding: true },
          result: '锅盖掀开那一刻，满街琥珀醇香直冲云霄——你的卤味传奇正式载入全城史册！'
        },
        {
          text: '高调联动媒体办「全城免费尝头汤」感恩回馈宴',
          tags: ['资金-600', '口碑+16', '良心+12', '触发最终命运战报'],
          effect: { funds: -600, reputation: 16, conscience: 12, triggerEnding: true },
          result: '数百位街坊排起长龙为你投票欢呼，烟火气化作最耀眼的金字招牌！'
        }
      ]
    }
  };

  // ── 32 个本作专属市井卤味行业事件（真实行话 + 四维权衡） ──────────────────
  var INDUSTRY_EVENTS = [
    {
      id: 'ev_sugar_scorch',
      title: '炒糖色火候险些发苦',
      speaker: 'self',
      mood: 'worried',
      minDay: 1, maxDay: 25,
      body: '今早换了新灶头，黄冰糖炒出鱼眼泡时火旺了半分，糖色微苦。若直接冲入老汤恐坏整锅风味。',
      choices: [
        { text: '倒掉重炒，宁亏原料不坏母汤', tags: ['资金-75', '精力-8', '鲜度+10', '良心+6'], effect: { funds: -75, stamina: -8, brothHealth: 10, conscience: 6 }, result: '重炒出完美枣红琥珀糖色，卤出的猪蹄油亮诱人！' },
        { text: '加点甘草冰糖勉强压苦继续卤', tags: ['资金+0', '鲜度-12', '口碑-5', '良心-8'], effect: { brothHealth: -12, reputation: -5, conscience: -8 }, result: '老饕一口尝出尾韵带焦苦，回头率略微下滑。' }
      ]
    },
    {
      id: 'ev_sulfur_anise',
      title: '批发商推销「硫熏大八角」',
      speaker: 'butcher',
      mood: 'sly',
      minDay: 2, maxDay: 25,
      body: '香料市场贩子神秘兮兮拉住你：「这批硫熏八角颜色贼亮，比广西原货便宜六成，下锅谁吃得出来？」',
      choices: [
        { text: '当面戳穿拒收，高价拿足广西原晒八角', tags: ['资金-110', '口碑+7', '良心+10', '香度+0.12x'], effect: { funds: -110, reputation: 7, conscience: 10, bonusAroma: 0.12 }, result: '真材实料香气厚重清正，老客闻香就知道你用料考究！' },
        { text: '贪便宜掺进三成降降料本', tags: ['资金+160', '良心-16', '鲜度-14', '口碑-8'], effect: { funds: 160, conscience: -16, brothHealth: -14, reputation: -8 }, result: '省下一笔料钱，但锅里飘出一股呛鼻酸味，差点把老汤带偏。' }
      ]
    },
    {
      id: 'ev_frozen_meat_dealer',
      title: '凌晨冷库贩子兜售临期冻肉',
      speaker: 'butcher',
      mood: 'sly',
      minDay: 2, maxDay: 24,
      body: '凌晨四点采买时，冷库贩子推来两箱临期进口冻猪蹄和冻鸭脖，开价只有鲜肉的三分之一。',
      choices: [
        { text: '坚守现宰冷鲜肉底线，多花钱买个踏实', tags: ['资金-120', '口碑+6', '良心+10', '猪蹄+2'], effect: { funds: -120, reputation: 6, conscience: 10, addStock: { 'pork-trotter': 2 } }, result: '鲜肉下锅浮沫少、肉香浓，老汤越卤越透亮！' },
        { text: '收下两箱重料猛卤掩盖冻腥味', tags: ['鸭脖+5', '猪蹄+3', '良心-18', '口碑-9'], effect: { addStock: { 'duck-neck': 5, 'pork-trotter': 3 }, conscience: -18, reputation: -9, brothHealth: -10 }, result: '库存暴涨一截，但好几桌熟客抱怨肉质发柴没嚼劲。' }
      ]
    },
    {
      id: 'ev_broth_foam',
      title: '闷热回南天 · 老汤表面起白沫',
      speaker: 'auntie',
      mood: 'worried',
      minDay: 3, maxDay: 24,
      body: '天气闷湿，午后掀锅发现锅边浮起一圈细密白沫——老行家都知道，这是老汤发酸坏锅的前兆！',
      choices: [
        { text: '立刻停售半小时，细网捞渣猛火滚沸20分钟', tags: ['精力-14', '鲜度+26', '口碑+5'], effect: { stamina: -14, brothHealth: 26, reputation: 5, conscience: 5 }, result: '及时救回一锅老汤！沸滚后的汤面重现清亮红油光泽。' },
        { text: '舍不得耽误客流，先撇两勺拖到晚上再说', tags: ['资金+140', '鲜度-22', '口碑-8'], effect: { funds: 140, brothHealth: -22, reputation: -8, conscience: -8 }, result: '傍晚卤出的藕片隐约泛酸，赶忙退了三单才平息怨气。' }
      ]
    },
    {
      id: 'ev_chengguan_zone',
      title: '夜市规范划区与摊位升级',
      speaker: 'inspector',
      mood: 'warm',
      minDay: 2, maxDay: 18,
      body: '街道办统一规划「烟火美食示范街」，配备防油地垫和统一电源，需自购防尘玻璃罩与不锈钢夹具。',
      choices: [
        { text: '爽快购置全套玻璃防尘展柜，干干净净做生意', tags: ['资金-220', '口碑+11', '良心+8'], effect: { funds: -220, reputation: 11, conscience: 8 }, result: '明厨亮灶摆上街，带娃宝妈和白领纷纷放心下单！' },
        { text: '只买最便宜塑料盖先凑合应付', tags: ['资金-45', '口碑-3'], effect: { funds: -45, reputation: -3 }, result: '省下不少开支，但摊面卖相略逊隔壁整洁摊位一筹。' }
      ]
    },
    {
      id: 'ev_pork_cycle_tip',
      title: '屠宰场老赵透露猪价大跌内幕',
      speaker: 'butcher',
      mood: 'happy',
      minDay: 2, maxDay: 22,
      body: '屠宰场老赵来买二两猪耳下酒，顺口透风：「这两天周边大场集中出栏，鲜猪蹄压仓，我给你留四只头批好货！」',
      choices: [
        { text: '当场掏银元吃下 4 只鲜猪蹄顺带送老赵半份卤藕', tags: ['资金-115', '猪蹄+4', '口碑+4'], effect: { funds: -115, addStock: { 'pork-trotter': 4 }, reputation: 4 }, result: '抄底拿下超靓前蹄，下锅胶质满满，老汤都稠了两分！' },
        { text: '手头紧先拿 2 只试水，留足流动资金', tags: ['资金-60', '猪蹄+2'], effect: { funds: -60, addStock: { 'pork-trotter': 2 } }, result: '稳健进货不压仓，进退自如。' }
      ]
    },
    {
      id: 'ev_blogger_undercover',
      title: '探店美食博主暗访拍特写',
      speaker: 'blogger',
      mood: 'happy',
      minDay: 4, maxDay: 24,
      body: '一位举着微单的年轻人悄悄排在队尾，点了一份拼盘边吃边录：「老板，你这老汤真没加科技增香膏吧？」',
      choices: [
        { text: '大大方方拉近镜头拍料袋，请他免费尝一勺原味老汤', tags: ['资金-30', '口碑+12', '客流暴涨'], effect: { funds: -30, reputation: 12, conscience: 6, spawnBurst: true }, result: '视频当晚同城爆火，第二批食客循着定位排到巷口！' },
        { text: '怕惹麻烦摆手婉拒拍摄，低调出餐', tags: ['精力+6', '口碑+2'], effect: { stamina: 6, reputation: 2 }, result: '少了波爆发流量，但稳稳守住了自己的节奏。' }
      ]
    },
    {
      id: 'ev_vacuum_gift_req',
      title: '返乡游子求做真空抽气伴手礼',
      speaker: 'auntie',
      mood: 'happy',
      minDay: 4, maxDay: 24,
      body: '老客王婶的儿子回省城上班，想带六斤卤牛肉和鸭脖给同事尝鲜，问你能不能买台小型真空封口机锁鲜打包。',
      choices: [
        { text: '立购真空封口机，开创「老卤伴手礼」新业务', tags: ['资金-240', '资金+520', '口碑+9'], effect: { funds: 280, revenue: 520, reputation: 9, setFlag: { vacuum_gift: true } }, result: '现场抽真空配冰袋！不仅赚回机器钱，还打开了高溢价礼盒销路！' },
        { text: '用普通打包盒套两层袋凑合装上', tags: ['资金+180', '口碑-2'], effect: { funds: 180, revenue: 180, reputation: -2 }, result: '勉强接下小单，错失拓展伴手礼的良机。' }
      ]
    },
    {
      id: 'ev_soy_sauce_hike',
      title: '酿造老抽厂全线提价 25%',
      speaker: 'butcher',
      mood: 'worried',
      minDay: 4, maxDay: 23,
      body: '常年合作的纯粮酿造老抽厂因大豆涨价全线调价，代理商问你要不要换便宜一半的勾兑焦糖色酱油。',
      choices: [
        { text: '坚持纯粮头道老抽，老汤底色绝不妥协', tags: ['资金-140', '鲜度+8', '良心+8', '香度+0.10x'], effect: { funds: -140, brothHealth: 8, conscience: 8, bonusAroma: 0.10 }, result: '卤色红润透亮不发黑，回口酱香绵长。' },
        { text: '换勾兑酱油顶过这波涨价潮', tags: ['资金+90', '良心-12', '口碑-6'], effect: { funds: 90, conscience: -12, reputation: -6 }, result: '账面省了些成本，可卤出来的鸡爪颜色发乌，食客起疑。' }
      ]
    },
    {
      id: 'ev_coal_to_gas',
      title: '环保巡查要求「煤球炉改猛火燃气灶」',
      speaker: 'inspector',
      mood: 'warm',
      minDay: 3, maxDay: 20,
      body: '老煤球炉烟大呛人，街区要求改用节能双环文武火燃气灶：大火烧开撇沫快，小火保温卤制更均匀。',
      choices: [
        { text: '升级双环文武火灶具，从此控火得心应手', tags: ['资金-280', '鲜度+18', '口碑+8', '精力上限稳'], effect: { funds: -280, brothHealth: 18, reputation: 8, stamina: 10 }, result: '文武火切换丝滑！卤汁蒸发减半，再也不呛眼了。' },
        { text: '加装简易抽烟管继续用旧炉撑着', tags: ['资金-70', '精力-10'], effect: { funds: -70, stamina: -10 }, result: '少花点钱，但每天生火换煤球耗费不少体力。' }
      ]
    },
    {
      id: 'ev_foodie_challenge',
      title: '老饕陈叔带徒弟上门「踢馆尝汤」',
      speaker: 'herbalist',
      mood: 'proud',
      minDay: 5, maxDay: 24,
      body: '城里出了名的挑嘴老饕陈叔夹起一片卤牛肉对着灯光细看：「筋络挂卤不错，但我考考你，牛肉发柴该怎么泡卤？」',
      choices: [
        { text: '从容作答：「七分熟关火焖泡四小时，靠余温吸满陈汤！」', tags: ['口碑+12', '香度+0.15x', '牛肉+2'], effect: { reputation: 12, bonusAroma: 0.15, addStock: { 'braised-beef': 2 } }, result: '陈叔拍案叫绝，当场包圆两斤并把你推荐进老饕美食圈！' },
        { text: '谦虚递上热卤拼盘请陈叔指点一二', tags: ['精力-6', '口碑+7'], effect: { stamina: -6, reputation: 7 }, result: '陈叔吃得眉开眼笑，顺手点拨了你两句切肉逆纹刀法。' }
      ]
    },
    {
      id: 'ev_wedding_trotter',
      title: '街坊急订 12 只「双喜大猪蹄」',
      speaker: 'auntie',
      mood: 'happy',
      minDay: 5, maxDay: 23,
      body: '老街张家明早嫁闺女，按风俗要 12 只红亮完整的大猪蹄当回门礼，开价爽快但要求连夜慢卤入味。',
      choices: [
        { text: '加班慢火精卤，每只系红绳包油纸', tags: ['资金+580', '精力-18', '口碑+10'], effect: { funds: 580, revenue: 580, stamina: -18, reputation: 10, conscience: 5 }, result: '张家满脸喜气夸你手艺吉利，半个小区都来问婚宴订货！' },
        { text: '精力有限只接 6 只，保证质量不硬撑', tags: ['资金+280', '精力-8', '口碑+4'], effect: { funds: 280, revenue: 280, stamina: -8, reputation: 4 }, result: '稳妥交货，留足睡眠备战明天行情。' }
      ]
    },
    {
      id: 'ev_salty_complaint',
      title: '大爷嫌卤鸭脖偏咸当众退货',
      speaker: 'auntie',
      mood: 'angry',
      minDay: 2, maxDay: 24,
      body: '老汤收汁久了盐度偏高，一位大爷咬了一口当众大喊「咸得发苦，退钱！」，排队食客纷纷侧目。',
      choices: [
        { text: '立鞠躬全额退账再赠一份清爽卤藕，当场兑高汤调咸淡', tags: ['资金-65', '口碑+9', '鲜度+14', '良心+8'], effect: { funds: -65, reputation: 9, brothHealth: 14, conscience: 8 }, result: '围观食客赞你大气讲信用，大爷不好意思反而买走两份藕片！' },
        { text: '硬顶一句「老卤本就重口，爱吃不吃」', tags: ['口碑-14', '良心-8'], effect: { reputation: -14, conscience: -8 }, result: '大爷气呼呼离开，队里三个犹豫的路人也跟着散了。' }
      ]
    },
    {
      id: 'ev_fake_tsaoko',
      title: '香料市场惊现染色陈草果',
      speaker: 'herbalist',
      mood: 'worried',
      minDay: 5, maxDay: 23,
      body: '刚拿回一袋草果掰开一看，里头籽粒发霉泛灰，外皮却油光发亮——遇上黑心商贩翻新陈料了！',
      choices: [
        { text: '全部退回换购云南新季烘烤草果，绝不入锅', tags: ['资金-95', '鲜度+12', '良心+8'], effect: { funds: -95, brothHealth: 12, conscience: 8 }, result: '宁损小利护一锅十年老汤，清亮香气让行家点头。' },
        { text: '挑出看着还行的洗洗照用', tags: ['鲜度-18', '良心-12', '口碑-6'], effect: { brothHealth: -18, conscience: -12, reputation: -6 }, result: '霉味混进汤底，不得不额外花银元重撇滤渣。' }
      ]
    },
    {
      id: 'ev_grad_season',
      title: '大学城毕业夜宵狂扫鸭脖鸡爪',
      speaker: 'blogger',
      mood: 'happy',
      minDay: 4, maxDay: 24,
      body: '附近高校毕业聚餐散场，二十几个学生拎着冰啤酒冲到摊前：「老板，鸭脖鸡爪来三大盆，辣度拉满！」',
      choices: [
        { text: '现泼一勺秘制花椒红油，满锅热捞送两份卤藕祝毕业快乐', tags: ['资金+520', '精力-14', '口碑+10'], effect: { funds: 520, revenue: 520, stamina: -14, reputation: 10, conscience: 6 }, result: '学生们发朋友圈刷屏安利，摊位成了校外必吃打卡点！' },
        { text: '按标价快手打包走量，一分不少算', tags: ['资金+440', '精力-10', '口碑+4'], effect: { funds: 440, revenue: 440, stamina: -10, reputation: 4 }, result: '干脆利落收进满满一盒银元。' }
      ]
    },
    {
      id: 'ev_community_group_buy',
      title: '社区团购团长谈 15% 返点合作',
      speaker: 'chain_mgr',
      mood: 'sly',
      minDay: 6, maxDay: 23,
      body: '隔壁三个大社区的团购团长找上门：能每天给你带 30 单稳客，但要求抽 15% 返点，还希望你把分量减一两保利润。',
      choices: [
        { text: '同意给 10% 透明推广费，但分量分毫不减坚持足秤', tags: ['资金+460', '口碑+10', '良心+8'], effect: { funds: 460, revenue: 460, reputation: 10, conscience: 8 }, result: '团长服了你的口碑原则，复购率冲到全片区第一！' },
        { text: '答允暗中减秤凑返点，先冲一波高流水', tags: ['资金+680', '口碑-12', '良心-18'], effect: { funds: 680, revenue: 680, reputation: -12, conscience: -18 }, result: '当天流水漂亮，可业主群很快曝光缺斤少两，差评如潮。' }
      ]
    },
    {
      id: 'ev_local_tv',
      title: '本地美食栏目《巷子深》上门采风',
      speaker: 'blogger',
      mood: 'proud',
      minDay: 9, maxDay: 24,
      body: '电视台编导听说你守着一口越卤越香的陈年老汤，想拍三分钟市井纪录片，不收费用但要配合半天跟拍。',
      choices: [
        { text: '热情配合从凌晨熬汤拍到夜市开锅，讲述老卤匠心', tags: ['精力-18', '口碑+16', '香度+0.15x'], effect: { stamina: -18, reputation: 16, bonusAroma: 0.15, conscience: 8 }, result: '节目播出后全城轰动，周末专程跨区来买卤菜的食客络绎不绝！' },
        { text: '忙着出餐只接受五分钟快访', tags: ['精力-5', '口碑+6'], effect: { stamina: -5, reputation: 6 }, result: '露了个脸小涨一波名气，也不耽误当天营收。' }
      ]
    },
    {
      id: 'ev_midnight_driver',
      title: '深夜代驾兄弟避雨买热卤',
      speaker: 'driver',
      mood: 'warm',
      minDay: 3, maxDay: 22,
      body: '收摊前三位淋湿的代驾小哥在棚檐下避雨，掏出零钱想买两份最便宜的卤藕垫肚子。',
      choices: [
        { text: '多抓两根鸭脖再添三大碗热卤汤免费暖身', tags: ['资金-35', '口碑+9', '良心+12'], effect: { funds: -35, reputation: 9, conscience: 12 }, result: '小哥们感动得直道谢，此后把你的摊位当成全队深夜固定夜宵点！' },
        { text: '照常称重收钱，客气递几张纸巾', tags: ['资金+65', '良心+2'], effect: { funds: 65, revenue: 65, conscience: 2 }, result: '平平安安做成一单生意。' }
      ]
    },
    {
      id: 'ev_freezer_power_out',
      title: '老小区电路跳闸 · 冰柜断电 3 小时',
      speaker: 'self',
      mood: 'worried',
      minDay: 6, maxDay: 24,
      body: '午后老街线路检修突然停电，冰柜里囤着的牛杂和鸡爪眼看要回温走鲜！',
      choices: [
        { text: '火速买干冰冰块镇鲜，优先卤制高价金钱肚保品质', tags: ['资金-110', '精力-12', '鲜度+12'], effect: { funds: -110, stamina: -12, brothHealth: 12, conscience: 6 }, result: '抢鲜成功！一块肉都没浪费，保住了金字口碑。' },
        { text: '不管回温直接下锅猛煮，省下冰块钱', tags: ['鲜度-16', '口碑-9', '良心-10'], effect: { brothHealth: -16, reputation: -9, conscience: -10 }, result: '有几份金钱肚口感发面，老客摇摇头没再复购。' }
      ]
    },
    {
      id: 'ev_pot_bottom_burn',
      title: '大火走神 · 锅底料渣险些粘糊',
      speaker: 'self',
      mood: 'worried',
      minDay: 4, maxDay: 23,
      body: '连击出餐太忙忘了搅锅，忽闻一丝焦味从锅底冒出——垫锅竹箅子移位，碎肉粘底了！',
      choices: [
        { text: '立刻熄火换备锅倒汤过滤，弃掉锅底糊渣', tags: ['精力-16', '资金-90', '鲜度+15'], effect: { stamina: -16, funds: -90, brothHealth: 15, conscience: 6 }, result: '行家教科书式急救！换锅绝不搅动糊底，整锅老汤安然无恙！' },
        { text: '拿长勺狠狠刮锅底搅散继续卖', tags: ['鲜度-24', '口碑-12', '香度-0.20x'], effect: { brothHealth: -24, reputation: -12, bonusAroma: -0.20 }, result: '大忌！一刮锅底糊味散满整锅，损失了一大截老汤底蕴。' }
      ]
    },
    {
      id: 'ev_apprentice_poach',
      title: '外地连锁重金挖角你的帮工小伙',
      speaker: 'chain_mgr',
      mood: 'sly',
      minDay: 8, maxDay: 24,
      body: '帮你切菜打下手的阿明偷偷说，外面连锁店开高薪想挖他去，还旁敲侧击打听你家老汤料单。',
      choices: [
        { text: '给阿明涨工钱加提成，同时把核心香料称量攥在自己手里', tags: ['资金-180', '精力+18', '口碑+6'], effect: { funds: -180, stamina: 18, reputation: 6, conscience: 6 }, result: '阿明死心塌地留下帮你分担杂活，你精力大增且秘方万无一失！' },
        { text: '干脆辞退自己单干，省工钱防泄密', tags: ['资金+120', '精力-20'], effect: { funds: 120, stamina: -20 }, result: '秘方守住了，但备菜洗锅全压在自己肩上，累得腰酸背痛。' }
      ]
    },
    {
      id: 'ev_midautumn_gift',
      title: '节前企事业单位团订卤味礼盒',
      speaker: 'vip',
      mood: 'happy',
      minDay: 10, maxDay: 24,
      body: '工业园采购部看中你家口碑，要订 40 盒招牌卤牛肉+猪蹄礼盒发福利，要求明天中午交货。',
      choices: [
        { text: '严选头等牛腱熬夜慢卤，附赠老汤复热说明书', tags: ['资金+1150', '精力-22', '口碑+12'], effect: { funds: 1150, revenue: 1150, stamina: -22, reputation: 12, conscience: 8 }, result: '员工们吃完全部加你微信回购，大单小单滚滚而来！' },
        { text: '先接 20 盒保质保量，不透支身体', tags: ['资金+580', '精力-10', '口碑+6'], effect: { funds: 580, revenue: 580, stamina: -10, reputation: 6 }, result: '轻松交付，既挣了实钱又留足体力。' }
      ]
    },
    {
      id: 'ev_milktea_collab',
      title: '隔壁手作柠檬茶店邀请联名套餐',
      speaker: 'blogger',
      mood: 'happy',
      minDay: 5, maxDay: 23,
      body: '隔壁火爆的柠檬茶老板提议：「买你家卤鸭脖送我店 3 元抵扣券，买我茶送你家卤藕试吃，年轻人肯定疯抢！」',
      choices: [
        { text: '一拍即合！「冰柠配热卤」联名立牌摆上街口', tags: ['资金-60', '口碑+10', '客流暴涨', '藕片+3'], effect: { funds: -60, reputation: 10, spawnBurst: true, addStock: { 'lotus-root': 3 } }, result: '年轻人左手柠檬茶右手卤鸭脖，两家店排队双双破纪录！' },
        { text: '担心分流客单，婉言谢绝各做各的', tags: ['精力+8'], effect: { stamina: 8 }, result: '少折腾省心，照常稳步出摊。' }
      ]
    },
    {
      id: 'ev_duck_coldchain_break',
      title: '暴雨冲断冷链 · 鸭货市场一夜断档',
      speaker: 'butcher',
      mood: 'worried',
      minDay: 6, maxDay: 23,
      body: '主产区暴雨高速封路，全城批发市场的鲜鸭脖鸡爪暴涨，不少小摊干脆歇业。',
      choices: [
        { text: '趁势高抛部分库存鸭货，同时推脆藕与猪蹄撑场面', tags: ['资金+420', '口碑+5', '藕片+4'], effect: { funds: 420, revenue: 420, reputation: 5, addStock: { 'lotus-root': 4 } }, result: '灵活调仓大赚一波周期差价，食客还夸你菜品丰富不断档！' },
        { text: '咬牙高价追进鲜鸭货满足铁粉', tags: ['资金-210', '鸭脖+4', '口碑+9'], effect: { funds: -210, addStock: { 'duck-neck': 4 }, reputation: 9, conscience: 6 }, result: '全街就你家还有热乎鸭脖卖，铁粉感动得直呼良心摊主！' }
      ]
    },
    {
      id: 'ev_caramel_epiphany',
      title: '古法「油水双炒糖色」顿悟时刻',
      speaker: 'self',
      mood: 'proud',
      minDay: 7, maxDay: 24,
      body: '收摊后复盘老汤颜色，你突然摸清了「冷水化糖、微油起泡、冲入滚骨汤」的古法绝技，能让卤色透亮如玛瑙！',
      choices: [
        { text: '连夜试锅三轮练熟手法，永久提升老汤底蕴', tags: ['精力-15', '香度+0.25x', '老汤年份+2'], effect: { stamina: -15, bonusAroma: 0.25, addYears: 2 }, result: '成了！每一块出锅卤味都泛着天然焦糖金光，食客隔着十米咽口水！' },
        { text: '先记进秘方本，早点睡觉养精蓄锐', tags: ['精力+16', '香度+0.08x'], effect: { stamina: 16, bonusAroma: 0.08 }, result: '养足精神，老汤品质也稳稳进了一小步。' }
      ]
    },
    {
      id: 'ev_spice_spicy_north',
      title: '川渝老乡团点名要「重麻重辣魂」',
      speaker: 'driver',
      mood: 'happy',
      minDay: 4, maxDay: 24,
      body: '一群来出差的川渝工程师围住摊位：「老板，你这老汤香得很，就是不够麻辣，敢不敢单起一勺现泼二荆条？」',
      choices: [
        { text: '另备「现泼糊辣椒红油碟」分碗蘸食，既护原汤又过辣瘾', tags: ['资金-55', '资金+360', '口碑+9'], effect: { funds: 305, revenue: 360, reputation: 9 }, result: '聪明！绝不把重辣直接倒进母汤破坏平衡，老乡吃得满头大汗狂点赞！' },
        { text: '直接往大卤锅里倒半斤辣椒粉省事', tags: ['资金+220', '鲜度-14', '口碑-7'], effect: { funds: 220, revenue: 220, brothHealth: -14, reputation: -7 }, result: '老乡爽了，可后面来买清香卤藕的老人小孩全被辣跑了。' }
      ]
    },
    {
      id: 'ev_early_market_bargain',
      title: '凌晨农贸市场偶遇现宰黄牛腱尾单',
      speaker: 'butcher',
      mood: 'happy',
      minDay: 6, maxDay: 24,
      body: '肉铺老板急着收摊回老家喝喜酒，案板上最后 3 份带筋黄牛腱子六折出清，品质极佳！',
      choices: [
        { text: '当机立断全包，趁鲜焯水入老汤慢浸', tags: ['资金-145', '卤牛肉+3', '精力-6'], effect: { funds: -145, addStock: { 'braised-beef': 3 }, stamina: -6 }, result: '捡到大漏！三份顶级牛腱卤好后直接卖出超高溢价！' },
        { text: '只要 1 份，稳控资金安全垫', tags: ['资金-50', '卤牛肉+1'], effect: { funds: -50, addStock: { 'braised-beef': 1 } }, result: '小赚一笔，心态稳如泰山。' }
      ]
    },
    {
      id: 'ev_rainy_mold_spice',
      title: '连绵梅雨 · 香料仓返潮危机',
      speaker: 'self',
      mood: 'worried',
      minDay: 7, maxDay: 24,
      body: '连下三天雨，存放在木箱里的桂皮、小茴香与陈皮摸着微微发潮，再不处理整箱好料都要长毛！',
      choices: [
        { text: '小火铁锅干焙去湿，换装密封陶瓷罐', tags: ['资金-85', '精力-12', '香度+0.12x', '鲜度+10'], effect: { funds: -85, stamina: -12, bonusAroma: 0.12, brothHealth: 10 }, result: '干焙反而把香料油脂逼了出来，开罐香得惊人！' },
        { text: '摊在屋檐下吹风听天由命', tags: ['香度-0.12x', '鲜度-8'], effect: { bonusAroma: -0.12, brothHealth: -8 }, result: '几味贵料走了香，熬出的汤少了点透骨劲。' }
      ]
    },
    {
      id: 'ev_old_street_rumor',
      title: '老街改造风声 · 房东试探涨租',
      speaker: 'chain_mgr',
      mood: 'worried',
      minDay: 11, maxDay: 23,
      body: '听说老街明年要评文旅示范街，隔壁房东提前放出风声想抬高铺面租金。',
      choices: [
        { text: '联合整条街餐饮商户集体谈长约，以高人气换稳定租价', tags: ['精力-12', '口碑+10', '资金+180'], effect: { stamina: -12, reputation: 10, funds: 180 }, result: '房东看中你家摊位自带整条街的排队长龙，主动给你免了半月杂费！' },
        { text: '单打独斗花钱买安心，提前塞一笔定金', tags: ['资金-260', '精力+5'], effect: { funds: -260, stamina: 5 }, result: '暂时稳住了摊位，但流动资金缩水一截。' }
      ]
    },
    {
      id: 'ev_office_lunch_box',
      title: '写字楼白领团求做「卤味盖浇饭」',
      speaker: 'blogger',
      mood: 'happy',
      minDay: 6, maxDay: 24,
      body: '午市一群白领围着锅叹气：「光吃卤肉太顶了，要是浇一勺你家老卤汤配米饭和半颗卤蛋，我天天吃！」',
      choices: [
        { text: '午间限时推出「老汤浇头卤蛋饭」，巧用老汤余香创收', tags: ['资金+440', '精力-14', '口碑+8', '鲜度-8'], effect: { funds: 440, revenue: 440, stamina: -14, reputation: 8, brothHealth: -8 }, result: '午市一小时狂卖五十盒！老卤汤汁变废为宝赚得盆满钵满！' },
        { text: '专注夜宵卤味主业，不分散火力', tags: ['精力+10', '鲜度+8'], effect: { stamina: 10, brothHealth: 8 }, result: '保住了精力与老汤鲜度，晚高峰连击出餐更从容。' }
      ]
    },
    {
      id: 'ev_grandma_secret_tip',
      title: '挑菜阿婆传授「鲜姜葱结压异味」土法',
      speaker: 'auntie',
      mood: 'warm',
      minDay: 1, maxDay: 19,
      body: '常来买藕片的阿婆看你卤鸡爪起浮沫，笑眯眯教你：「焯水后拍一块老黄姜加葱结垫锅底，保你汤清味正！」',
      choices: [
        { text: '虚心采纳并回赠阿婆两根刚出锅的卤鸡爪', tags: ['资金-25', '鲜度+18', '口碑+7', '良心+6'], effect: { funds: -25, brothHealth: 18, reputation: 7, conscience: 6 }, result: '土法真管用！鸡爪清爽脱骨，老汤丝毫不浑浊。' },
        { text: '嘴上答应，心里觉得老法子太麻烦', tags: ['精力+4'], effect: { stamina: 4 }, result: '省了点备料功夫，平平无奇度过一天。' }
      ]
    },
    {
      id: 'ev_late_night_feast',
      title: '球赛之夜 · 烧烤摊老板紧急来调货',
      speaker: 'driver',
      mood: 'happy',
      minDay: 8, maxDay: 24,
      body: '今晚重大球赛开踢，隔壁大排档爆满断货，老板急匆匆跑来愿按 1.3 倍溢价端走你半锅现成卤味拼盘！',
      choices: [
        { text: '热火朝天配齐豪华球赛卤拼，顺手塞上自家名片', tags: ['资金+620', '精力-14', '口碑+8'], effect: { funds: 620, revenue: 620, stamina: -14, reputation: 8 }, result: '球赛桌桌叫好，散场后一半球迷摸着名片来找你打包宵夜！' },
        { text: '只匀出一小部分，留足现货照顾自己摊前熟客', tags: ['资金+280', '口碑+10'], effect: { funds: 280, revenue: 280, reputation: 10, conscience: 5 }, result: '自家老客没扑空，两头都落了好名声！' }
      ]
    }
  ];

  AIGCUtils.IndustryData = {
    TIERS: TIERS,
    DISHES: DISHES,
    SPICES: SPICES,
    LOCATIONS: LOCATIONS,
    MARKET_CYCLES: MARKET_CYCLES,
    BROTH_CARE: BROTH_CARE,
    SURVIVAL_EXAMS: SURVIVAL_EXAMS,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS
  };
})();
