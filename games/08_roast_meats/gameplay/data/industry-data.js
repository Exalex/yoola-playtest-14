(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var PALETTE = {
    bgTop: '#240908',
    bgMid: '#3D120C',
    bgBottom: '#1A0605',
    amberGold: '#F5A623',
    honeyGlaze: '#DF6416',
    roastCrisp: '#B23212',
    warmLamp: '#FFE7A6',
    warmGlow: 'rgba(255, 200, 96, 0.34)',
    boardLight: '#DFAA68',
    boardMid: '#BD8244',
    boardDark: '#8B5427',
    boardRim: '#5B3214',
    jade: '#1FA87B',
    jadeDark: '#126E50',
    porcelain: '#FFF7E6',
    porcelainBlue: '#2E5B88',
    signRed: '#CC2420',
    signGold: '#FFD85E',
    textLight: '#FFF5DE',
    textMuted: '#E2BE96',
    inkDark: '#2A120A',
    danger: '#FF6B57',
    good: '#5CE6A8'
  };

  // 5-tier visible shop evolution (from arcade stall to grand Cantonese restaurant)
  var SHOP_TIERS = [
    {
      tier: 1,
      name: '骑楼小烧腊档',
      badge: '一阶 · 骑楼档口',
      upgradeCost: 0,
      priceMul: 1.0,
      signTitle: '老广烧腊档',
      queueCount: 2,
      desc: '绿白铁皮雨棚配老榆木圆砧，暖黄钨丝灯下街坊斩料起步'
    },
    {
      tier: 2,
      name: '旺角明档金铺',
      badge: '二阶 · 旺角明档',
      upgradeCost: 850,
      priceMul: 1.38,
      signTitle: '黄金明档烧腊',
      queueCount: 3,
      desc: '红砖双层玻璃明档与港风灯带，深井烧鹅油光锃亮飘香整街'
    },
    {
      tier: 3,
      name: '明炉炭火烧鹅皇',
      badge: '三阶 · 明炉鹅皇',
      upgradeCost: 2800,
      priceMul: 1.9,
      signTitle: '一刀烧卤王',
      queueCount: 4,
      desc: '雕花红木飞檐配砖砌荔枝木明炉，炭火火星跃动客似云来'
    },
    {
      tier: 4,
      name: '西关百年老字号',
      badge: '四阶 · 西关老号',
      upgradeCost: 8500,
      priceMul: 2.6,
      signTitle: '西关金刀烧腊号',
      queueCount: 5,
      desc: '青砖镬耳配满洲彩玻琉璃窗，铜雕金匾门外排起长龙'
    },
    {
      tier: 5,
      name: '翡翠粤菜大酒楼',
      badge: '五阶 · 翡翠酒楼',
      upgradeCost: 22000,
      priceMul: 3.6,
      signTitle: '黄金烧卤大酒楼',
      queueCount: 6,
      desc: '朱红漆金柱配翡翠雕花玉屏与琉璃宫灯，羊城顶流烧卤金字招牌'
    }
  ];

  var MEATS = [
    {
      id: 'charsiu',
      artKey: 'meat_charsiu',
      name: '蜜汁叉烧',
      shortName: '叉烧',
      cutNote: '半肥瘦梅头肉',
      totalWeight: 4.0,
      minTarget: 1.0,
      maxTarget: 3.0,
      basePrice: 92,
      unlockTier: 1,
      skinTop: '#A52312',
      skinMid: '#D84315',
      skinBot: '#6B1209',
      glaze: '#FFB74D',
      meatInner: '#E57363',
      fatColor: '#FFE0C2',
      crispDots: false,
      juiceColor: '#E65100'
    },
    {
      id: 'roast_pork',
      artKey: 'meat_roast_pork',
      name: '脆皮烧肉',
      shortName: '烧肉',
      cutNote: '五花芝麻化皮',
      totalWeight: 5.0,
      minTarget: 1.2,
      maxTarget: 3.8,
      basePrice: 118,
      unlockTier: 1,
      skinTop: '#F7B731',
      skinMid: '#D97B1E',
      skinBot: '#7A3514',
      glaze: '#FFE599',
      meatInner: '#F3D2BE',
      fatColor: '#FFF3E6',
      crispDots: true,
      juiceColor: '#F5A623'
    },
    {
      id: 'roast_goose',
      artKey: 'meat_roast_goose',
      name: '深井烧鹅',
      shortName: '烧鹅',
      cutNote: '荔枝木明炉烤',
      totalWeight: 6.0,
      minTarget: 1.5,
      maxTarget: 4.5,
      basePrice: 168,
      unlockTier: 2,
      skinTop: '#C44714',
      skinMid: '#8F240A',
      skinBot: '#4E1105',
      glaze: '#FFCA64',
      meatInner: '#C96C52',
      fatColor: '#F5C489',
      crispDots: false,
      juiceColor: '#C84B11'
    },
    {
      id: 'soy_chicken',
      artKey: 'meat_soy_chicken',
      name: '玫瑰豉油鸡',
      shortName: '豉油鸡',
      cutNote: '头抽老卤慢浸',
      totalWeight: 5.0,
      minTarget: 1.3,
      maxTarget: 3.7,
      basePrice: 215,
      unlockTier: 3,
      skinTop: '#B35316',
      skinMid: '#7F3109',
      skinBot: '#451804',
      glaze: '#FFD57A',
      meatInner: '#F4DFC8',
      fatColor: '#FFEBD2',
      crispDots: false,
      juiceColor: '#A9440F'
    },
    {
      id: 'suckling_pig',
      artKey: 'meat_roast_pork',
      name: '明炉化皮乳猪',
      shortName: '乳猪',
      cutNote: '红袍脆壳金猪',
      totalWeight: 6.0,
      minTarget: 1.6,
      maxTarget: 4.4,
      basePrice: 288,
      unlockTier: 4,
      skinTop: '#D94B16',
      skinMid: '#B52B0A',
      skinBot: '#611404',
      glaze: '#FFE082',
      meatInner: '#F5CDB8',
      fatColor: '#FFF1DE',
      crispDots: true,
      juiceColor: '#F06A1A'
    }
  ];

  var VIP_GOOSE_MEAT = {
    id: 'vip_goose',
    artKey: 'meat_roast_goose',
    name: '礼盒整只烧鹅皇',
    shortName: '烧鹅皇',
    cutNote: '宴席定制黑棕鹅',
    totalWeight: 8.0,
    minTarget: 3.5,
    maxTarget: 4.5,
    basePrice: 760,
    unlockTier: 1,
    skinTop: '#E57A19',
    skinMid: '#B8360C',
    skinBot: '#5E1505',
    glaze: '#FFE27A',
    meatInner: '#D67B5A',
    fatColor: '#FFDBA4',
    crispDots: true,
    juiceColor: '#F7A928',
    isVip: true
  };

  // Portrait definitions for procedural character emotion badges
  var CHARACTERS = {
    chen_bo: {
      id: 'chen_bo',
      name: '陈伯',
      role: '退休老厨神',
      skin: '#ECC19C',
      hair: '#DCDCDC',
      shirt: '#235E4E',
      glasses: true,
      beard: true,
      hat: ''
    },
    biao_ge: {
      id: 'biao_ge',
      name: '彪哥',
      role: '前东家领班',
      skin: '#E6B38B',
      hair: '#1E1A18',
      shirt: '#6B1C22',
      glasses: false,
      beard: false,
      scar: true,
      hat: ''
    },
    a_zai: {
      id: 'a_zai',
      name: '阿仔',
      role: '斩料学徒',
      skin: '#F5CBA8',
      hair: '#2E231D',
      shirt: '#346394',
      glasses: false,
      beard: false,
      hat: 'cap'
    },
    a_fa: {
      id: 'a_fa',
      name: '老油条阿发',
      role: '黑市秤贩',
      skin: '#E4B891',
      hair: '#3A312C',
      shirt: '#54463C',
      glasses: true,
      beard: true,
      hat: ''
    },
    goose_uncle: {
      id: 'goose_uncle',
      name: '清远梁叔',
      role: '黑棕鹅基地主',
      skin: '#DFA97E',
      hair: '#4D3C30',
      shirt: '#4A6E2C',
      glasses: false,
      beard: true,
      hat: 'straw'
    },
    zhou_tycoon: {
      id: 'zhou_tycoon',
      name: '周大亨',
      role: '羊城商界豪客',
      skin: '#F4C89E',
      hair: '#241B18',
      shirt: '#C98A1B',
      glasses: true,
      beard: false,
      hat: ''
    },
    critic_lin: {
      id: 'critic_lin',
      name: '林先生',
      role: '羊城美食评委',
      skin: '#F2C7A3',
      hair: '#3D3530',
      shirt: '#2B3E5E',
      glasses: true,
      beard: false,
      hat: ''
    },
    aunt_mei: {
      id: 'aunt_mei',
      name: '靓姨',
      role: '老街坊熟客',
      skin: '#F7CFB0',
      hair: '#3A231B',
      shirt: '#B83D5E',
      glasses: false,
      beard: false,
      hat: ''
    },
    landlady: {
      id: 'landlady',
      name: '包租婆七姑',
      role: '骑楼房东',
      skin: '#F4CAAB',
      hair: '#4A2C22',
      shirt: '#7E368A',
      glasses: false,
      beard: false,
      hat: 'curlers'
    },
    supplier_qiang: {
      id: 'supplier_qiang',
      name: '肉联强哥',
      role: '梅头肉批发行',
      skin: '#E5B289',
      hair: '#241E1C',
      shirt: '#7C4B27',
      glasses: false,
      beard: false,
      hat: ''
    }
  };

  var CUSTOMERS = [
    {
      charId: 'chen_bo',
      name: '陈大爷',
      tag: '老街坊',
      shirt: '#2F6F5E',
      skin: '#F3C8A4',
      hair: '#D6D6D6',
      glasses: true,
      lines: ['靓仔，帮手斩', '今日加餸，足秤斩', '老规矩，唔该斩']
    },
    {
      charId: 'aunt_mei',
      name: '靓姨',
      tag: '买菜达人',
      shirt: '#B83D5E',
      skin: '#F7CFB0',
      hair: '#3A231B',
      glasses: false,
      lines: ['老板，要精准斩', '半肥瘦最靓，斩', '多浇灵魂汁，斩']
    },
    {
      charId: 'a_zai',
      name: '阿强哥',
      tag: '写字楼食客',
      shirt: '#325C99',
      skin: '#ECC09B',
      hair: '#221C1A',
      glasses: true,
      lines: ['赶住返工，快斩', '今日加餐！斩', '慕名试下刀法，斩']
    },
    {
      charId: 'landlady',
      name: '七姑',
      tag: '挑剔食客',
      shirt: '#8E3E99',
      skin: '#F6CEAE',
      hair: '#4A2C22',
      glasses: false,
      lines: ['唔准缺斤少两，斩', '斩到毫厘不差！来', '皮脆唔脆呀，斩']
    },
    {
      charId: 'critic_lin',
      name: '肥佬老板',
      tag: '食神老饕',
      shirt: '#C26C19',
      skin: '#F0C099',
      hair: '#2C221E',
      glasses: false,
      lines: ['斩靓件油亮嘅，要', '一刀准有重赏！斩', '好香荔枝炭味！斩']
    }
  ];

  var VIP_CUSTOMER = {
    charId: 'zhou_tycoon',
    name: '周大亨',
    tag: '礼盒豪客',
    shirt: '#D49A24',
    skin: '#F5CA9F',
    hair: '#241B18',
    glasses: true,
    isVip: true,
    lines: ['今晚宴客！重赏斩']
  };

  var UPGRADE_ITEMS = [
    {
      id: 'oven',
      name: '荔枝木明炉',
      maxLv: 5,
      baseCost: 180,
      costMul: 1.72,
      desc: '全部烧腊单价 +22%/级，烤皮更脆',
      iconType: 'oven'
    },
    {
      id: 'gravy',
      name: '秘制灵魂卤汁',
      maxLv: 5,
      baseCost: 220,
      costMul: 1.78,
      desc: '浇汁赏钱与连击倍率 +20%/级',
      iconType: 'gravy'
    },
    {
      id: 'master',
      name: '精钢斩骨神刀',
      maxLv: 5,
      baseCost: 250,
      costMul: 1.82,
      desc: '神级刀法容差加宽，斩料更省精力',
      iconType: 'knife'
    },
    {
      id: 'cold',
      name: '恒温风干鲜柜',
      maxLv: 5,
      baseCost: 240,
      costMul: 1.76,
      desc: '隔夜鲜度损耗减半，备货更耐放',
      iconType: 'cold'
    }
  ];

  // Restock & Evening Clearance choices (authentic Cantonese roast shop economics)
  var STOCK_BATCHES = [
    {
      id: 'frozen_bulk',
      name: '冷库冻鹅批货',
      cost: 120,
      freshGain: 28,
      repDelta: -2,
      desc: '成本低，但风味略逊鲜宰货（鲜度+28 / 口碑-2）'
    },
    {
      id: 'fresh_meitou',
      name: '鲜宰梅头肉+靓鹅',
      cost: 210,
      freshGain: 45,
      repDelta: 3,
      desc: '半肥瘦梅头肉配鲜鹅，烤完爆汁（鲜度+45 / 口碑+3）'
    },
    {
      id: 'black_goose_direct',
      name: '乡下黑棕鹅直供',
      cost: 160,
      freshGain: 55,
      repDelta: 6,
      requiresFlag: 'black_goose_contract',
      desc: '清远散养黑棕鹅基地直发，价优味绝（鲜度+55 / 口碑+6）'
    }
  ];

  // 25-day Cantonese Roast Legend progression (with milestone exams on D5/D10/D15/D20/D25)
  var DAYS = [
    { day: 1,  title: '骑楼开档',     orders: 3, targetRev: 260,   bonus: 110,  examId: null },
    { day: 2,  title: '老厨试刀',     orders: 3, targetRev: 340,   bonus: 140,  examId: null },
    { day: 3,  title: '梅头抢货',     orders: 4, targetRev: 460,   bonus: 170,  examId: null },
    { day: 4,  title: '旧敌刺探',     orders: 4, targetRev: 580,   bonus: 210,  examId: null },
    { day: 5,  title: '档口续租考',   orders: 4, targetRev: 720,   bonus: 280,  examId: 'exam_d5' },
    { day: 6,  title: '雨夜点拨',     orders: 4, targetRev: 860,   bonus: 320,  examId: null },
    { day: 7,  title: '铅秤诱惑',     orders: 4, targetRev: 1020,  bonus: 360,  examId: null },
    { day: 8,  title: '学徒被挖',     orders: 4, targetRev: 1200,  bonus: 420,  examId: null },
    { day: 9,  title: '孤身顶档',     orders: 4, targetRev: 1420,  bonus: 480,  examId: null },
    { day: 10, title: '断供围剿考',   orders: 5, targetRev: 1700,  bonus: 600,  examId: 'exam_d10' },
    { day: 11, title: '秘方传薪',     orders: 4, targetRev: 1980,  bonus: 660,  examId: null },
    { day: 12, title: '脆皮惊街',     orders: 4, targetRev: 2300,  bonus: 740,  examId: null },
    { day: 13, title: '清远寻鹅',     orders: 4, targetRev: 2680,  bonus: 840,  examId: null },
    { day: 14, title: '八两秤关',     orders: 5, targetRev: 3100,  bonus: 950,  examId: null },
    { day: 15, title: '评委暗访考',   orders: 5, targetRev: 3600,  bonus: 1150, examId: 'exam_d15' },
    { day: 16, title: '西关排龙',     orders: 5, targetRev: 4100,  bonus: 1280, examId: null },
    { day: 17, title: '明炉大火',     orders: 5, targetRev: 4650,  bonus: 1420, examId: null },
    { day: 18, title: '浪子回头',     orders: 5, targetRev: 5250,  bonus: 1600, examId: null },
    { day: 19, title: '暗访复秤',     orders: 5, targetRev: 5900,  bonus: 1800, examId: null },
    { day: 20, title: '百鹅大单考',   orders: 5, targetRev: 6800,  bonus: 2200, examId: 'exam_d20' },
    { day: 21, title: '卤香满城',     orders: 5, targetRev: 7600,  bonus: 2450, examId: null },
    { day: 22, title: '泰斗捧场',     orders: 5, targetRev: 8500,  bonus: 2750, examId: null },
    { day: 23, title: '礼盒抢订',     orders: 5, targetRev: 9500,  bonus: 3100, examId: null },
    { day: 24, title: '街坊授匾',     orders: 5, targetRev: 10800, bonus: 3500, examId: null },
    { day: 25, title: '酒楼盛启考',   orders: 5, targetRev: 12500, bonus: 4600, examId: 'exam_d25' }
  ];

  // 34 Authentic Cantonese Roast Meat Industry Events (>=30 strict quota, zero repetition)
  var INDUSTRY_EVENTS = [
    {
      id: 'ev_01_meitou_rush',
      title: '凌晨四点抢梅头肉',
      charId: 'supplier_qiang',
      emotion: 'strict',
      minDay: 1,
      maxDay: 25,
      desc: '肉联厂今早只到三筐正宗半肥瘦梅头肉，同行都在加价抢货，叉烧香不香全看这一批！',
      choices: [
        {
          label: '加价全包优质梅头肉',
          preview: '资金↓160 / 鲜度↑28 / 口碑↑6',
          effects: { cash: -160, freshness: 28, reputation: 6, energy: -6, conscience: 4 },
          codex: 'codex_meitou',
          resultText: '叉烧肥瘦如大理石纹，出炉香气逼得隔壁街坊排队！'
        },
        {
          label: '改拿普通前腿瘦肉凑数',
          preview: '资金↓60 / 鲜度↑14 / 口碑↓3',
          effects: { cash: -60, freshness: 14, reputation: -3, energy: 0, conscience: -2 },
          resultText: '省下本钱，但熟客咬一口便觉略柴。'
        }
      ]
    },
    {
      id: 'ev_02_lychee_wood',
      title: '荔枝木炭价暴涨',
      charId: 'supplier_qiang',
      emotion: 'worried',
      minDay: 2,
      maxDay: 25,
      desc: '连日阴雨，增城老荔枝木炭紧缺涨价三成。炭贩问你要不要掺一半机制杂木炭降成本。',
      choices: [
        {
          label: '坚持纯荔枝木明炉慢烤',
          preview: '资金↓180 / 口碑↑7 / 良心↑5',
          effects: { cash: -180, reputation: 7, conscience: 5, energy: -4 },
          codex: 'codex_lychee_fire',
          resultText: '果木暗香渗进鹅皮，老饕一闻烟味便知正宗！'
        },
        {
          label: '半荔枝木半杂炭稳住毛利',
          preview: '资金↓70 / 口碑↓2 / 精力↑4',
          effects: { cash: -70, reputation: -2, energy: 4, conscience: -3 },
          resultText: '火候省心不少，但烧鹅少了那股清甜果木香。'
        }
      ]
    },
    {
      id: 'ev_03_evening_clearance',
      title: '收档前半小时余货',
      charId: 'aunt_mei',
      emotion: 'happy',
      minDay: 1,
      maxDay: 25,
      desc: '临近晚八点，明档挂钩上还剩三条叉烧与半只烧鹅，留到明天复烤必定变柴丢招牌。',
      choices: [
        {
          label: '七折清货送街坊卤汁',
          preview: '资金↑150 / 鲜度↓8 / 口碑↑6',
          effects: { cash: 150, freshness: -8, reputation: 6, conscience: 6, energy: -3 },
          resultText: '十分钟抢购一空！街坊赞你绝不卖隔夜柴肉！'
        },
        {
          label: '留进冰柜明早回炉翻烤',
          preview: '鲜度↓16 / 口碑↓5 / 精力↑6',
          effects: { freshness: -16, reputation: -5, energy: 6, conscience: -6 },
          resultText: '省了点货损，可次日早客吃出干柴味连连摇头。'
        }
      ]
    },
    {
      id: 'ev_04_skin_blister',
      title: '烧肉猪皮起泡翻车',
      charId: 'a_zai',
      emotion: 'shocked',
      minDay: 2,
      maxDay: 25,
      desc: '这一炉脆皮烧肉扎针不够密，出炉局部焦黑没起芝麻脆泡，午市马上就要排起长队！',
      choices: [
        {
          label: '刮净焦皮改做特惠斩料饭',
          preview: '资金↑90 / 精力↓10 / 口碑↑4',
          effects: { cash: 90, energy: -10, reputation: 4, conscience: 6 },
          resultText: '诚实标明特价卖，打工仔夸你做生意地道实在！'
        },
        {
          label: '重新插针扫白醋返炉急烤',
          preview: '精力↓14 / 鲜度↓6 / 口碑↑6',
          effects: { energy: -14, freshness: -6, reputation: 6, cash: -40 },
          resultText: '汗流浃背救回一炉金黄芝麻皮，咔嚓作响！'
        }
      ]
    },
    {
      id: 'ev_05_maltose_ratio',
      title: '脆皮水麦芽糖配比',
      charId: 'chen_bo',
      emotion: 'strict',
      minDay: 3,
      maxDay: 25,
      desc: '今日岭南回南天湿气极重，按平日浙醋与麦芽糖比例上皮，鹅皮上炉容易暗黑回软。',
      choices: [
        {
          label: '加大浙醋比例延长风干两小时',
          preview: '精力↓10 / 鲜度↑10 / 口碑↑6',
          effects: { energy: -10, freshness: 10, reputation: 6, conscience: 3 },
          resultText: '顶住潮气吹干鹅身，烤出琥珀玻璃脆皮！'
        },
        {
          label: '照旧配方提前出炉赶早市',
          preview: '资金↑120 / 口碑↓4 / 精力↑4',
          effects: { cash: 120, reputation: -4, energy: 4 },
          resultText: '赶上了早高峰，但皮色发暗被老客念叨了几句。'
        }
      ]
    },
    {
      id: 'ev_06_picky_fat_lean',
      title: '老客挑剔“半肥瘦燶边”',
      charId: 'landlady',
      emotion: 'angry',
      minDay: 1,
      maxDay: 25,
      desc: '七姑敲着玻璃柜喊：“唔要太瘦柴口，唔要全肥腻喉，要带微焦燶边嘅二两半！”',
      choices: [
        {
          label: '精挑头段梅头肉细修燶边',
          preview: '精力↓8 / 资金↑160 / 口碑↑5',
          effects: { energy: -8, cash: 160, reputation: 5 },
          resultText: '七姑夹起一块油光闪亮，当场拍手夸你懂行！'
        },
        {
          label: '顺手切中段并多淋一勺蜂蜜',
          preview: '资金↑110 / 口碑↑1 / 精力↓2',
          effects: { cash: 110, reputation: 1, energy: -2 },
          resultText: '七姑嘀咕两句勉强收货，还好秘制蜜汁救场。'
        }
      ]
    },
    {
      id: 'ev_07_old_master_sauce',
      title: '老卤缸添香续胆',
      charId: 'aunt_mei',
      emotion: 'happy',
      minDay: 3,
      maxDay: 25,
      desc: '用了半年的老卤缸香气开始发淡，需投八角、草果、陈皮、头抽与冰糖慢火吊出新香。',
      choices: [
        {
          label: '下重料配十年新会陈皮吊卤',
          preview: '资金↓190 / 口碑↑8 / 鲜度↑12',
          effects: { cash: -190, reputation: 8, freshness: 12, energy: -6 },
          codex: 'codex_master_sauce',
          resultText: '整条骑楼飘满沉厚陈皮卤香，路过行人纷纷停步！'
        },
        {
          label: '补添基础酱油与糖色过渡',
          preview: '资金↓50 / 口碑↓2 / 精力↑5',
          effects: { cash: -50, reputation: -2, energy: 5 },
          resultText: '卤色够深，但少了一丝回甘余韵。'
        }
      ]
    },
    {
      id: 'ev_08_typhoon_goose',
      title: '台风挂八号风球',
      charId: 'goose_uncle',
      emotion: 'worried',
      minDay: 4,
      maxDay: 25,
      desc: '暴雨倾盆，活鹅运输车堵在高速，街坊躲雨不出门，冷清得只听见雨打雨棚声。',
      choices: [
        {
          label: '免费派热姜茶+现斩加餸打包',
          preview: '资金↓80 / 口碑↑9 / 精力↓8',
          effects: { cash: -80, reputation: 9, energy: -8, conscience: 8 },
          resultText: '雨天一杯热姜茶暖透街坊心，群里全是夸你良心铺！'
        },
        {
          label: '趁雨歇炉磨刀早早养精蓄锐',
          preview: '精力↑26 / 鲜度↓10 / 口碑↑1',
          effects: { energy: 26, freshness: -10, reputation: 1 },
          resultText: '把三把斩骨刀磨得雪亮，精力满血迎明日大旺！'
        }
      ]
    },
    {
      id: 'ev_09_office_lunch_rush',
      title: '写字楼急订四十份双拼饭',
      charId: 'a_zai',
      emotion: 'happy',
      minDay: 3,
      maxDay: 25,
      desc: '隔壁金融大厦物业冲进来，要半小时内出四十盒叉烧烧鹅双拼饭，绝不能少肉缺汁！',
      choices: [
        {
          label: '全速挥刀连斩咬牙接下',
          preview: '资金↑420 / 精力↓18 / 鲜度↓18 / 口碑↑6',
          effects: { cash: 420, energy: -18, freshness: -18, reputation: 6 },
          resultText: '手腕酸到发抖，但四十盒份量十足准时送达，名声大噪！'
        },
        {
          label: '只接二十盒确保每盒现烤水准',
          preview: '资金↑220 / 精力↓8 / 鲜度↓9 / 口碑↑4',
          effects: { cash: 220, energy: -8, freshness: -9, reputation: 4 },
          resultText: '量力而行不砸口碑，客户夸你稳重靠谱。'
        }
      ]
    },
    {
      id: 'ev_10_chopping_block_crack',
      title: '老榆木砧板开裂',
      charId: 'a_zai',
      emotion: 'worried',
      minDay: 5,
      maxDay: 25,
      desc: '日日重刀斩骨，老榆木圆砧边缘裂出细缝，容易藏油污影响明档卫生形象。',
      choices: [
        {
          label: '买铁木新砧并浓盐水浸泡养护',
          preview: '资金↓220 / 口碑↑7 / 良心↑5',
          effects: { cash: -220, reputation: 7, conscience: 5, energy: -4 },
          resultText: '铁木新砧清脆回弹，切骨不掉木屑，看着就卫生！'
        },
        {
          label: '箍一道不锈钢铁圈继续顶用',
          preview: '资金↓55 / 精力↓5 / 口碑↓1',
          effects: { cash: -55, energy: -5, reputation: -1 },
          resultText: '暂时稳住裂缝，但总得留意清洁缝隙。'
        }
      ]
    },
    {
      id: 'ev_11_hygiene_check',
      title: '食安明档突击抽查',
      charId: 'critic_lin',
      emotion: 'strict',
      minDay: 5,
      maxDay: 25,
      desc: '食安专员突访检查防蝇纱网、明档温控灯与生熟刀具分置，要求当场亮证验秤。',
      choices: [
        {
          label: '坦然迎检展示生熟分砧与校秤',
          preview: '口碑↑8 / 良心↑6 / 精力↓6',
          effects: { reputation: 8, conscience: 6, energy: -6, cash: 100 },
          codex: 'codex_clean_stall',
          resultText: '获颁“示范透明明档”红贴纸，街坊买得更放心！'
        },
        {
          label: '临时手忙脚乱擦玻璃补纱网',
          preview: '资金↓120 / 精力↓12 / 口碑↓2',
          effects: { cash: -120, energy: -12, reputation: -2 },
          resultText: '勉强过关并被责令整改，暗下决心以后每日收档刷净。'
        }
      ]
    },
    {
      id: 'ev_12_food_vlogger',
      title: '探店美食博主举麦上门',
      charId: 'aunt_mei',
      emotion: 'happy',
      minDay: 6,
      maxDay: 25,
      desc: '百万粉探店达人架起三脚架，想要你免单送整只烧鹅并配合夸张剧本夸口感。',
      choices: [
        {
          label: '按原价现烤现斩凭真功夫试吃',
          preview: '口碑↑9 / 良心↑5 / 资金↑180',
          effects: { reputation: 9, conscience: 5, cash: 180, energy: -6 },
          resultText: '脆皮咔嚓声原声收麦直接刷屏，全城食客慕名找来！'
        },
        {
          label: '免单送鹅换一段热推口播',
          preview: '鲜度↓14 / 资金↓120 / 口碑↑4',
          effects: { freshness: -14, cash: -120, reputation: 4, conscience: -3 },
          resultText: '短时间人气涨了不少，但也有老街坊嫌排队太吵。'
        }
      ]
    },
    {
      id: 'ev_13_goose_oil_rice',
      title: '鹅油香米饭创意加卖',
      charId: 'a_zai',
      emotion: 'happy',
      minDay: 4,
      maxDay: 25,
      desc: '烤鹅滴下的金黄鹅油香气扑鼻，学徒提议拌入丝苗米做成招牌鹅油捞饭搭着烧腊卖。',
      choices: [
        {
          label: '精选增城丝苗米配鹅油葱姜豉油',
          preview: '资金↑260 / 精力↓8 / 口碑↑6',
          effects: { cash: 260, energy: -8, reputation: 6 },
          codex: 'codex_goose_rice',
          resultText: '一碗鹅油丝苗米饭香掉眉毛，回头客多点一半烧腊！'
        },
        {
          label: '专注斩料本行不折腾米饭',
          preview: '精力↑12 / 口碑↑2',
          effects: { energy: 12, reputation: 2 },
          resultText: '省下洗米蒸饭的工夫，手腕更稳刀法更利落。'
        }
      ]
    },
    {
      id: 'ev_14_plum_sauce',
      title: '酸梅酱断货危机',
      charId: 'aunt_mei',
      emotion: 'worried',
      minDay: 6,
      maxDay: 25,
      desc: '吃烧鹅绝不能少冰花酸梅酱！常用老牌酸梅酱断货，只剩勾兑糖浆酱或现熬青梅。',
      choices: [
        {
          label: '连夜买青梅冰糖亲自熬制秘酱',
          preview: '资金↓140 / 精力↓12 / 口碑↑8',
          effects: { cash: -140, energy: -12, reputation: 8, conscience: 6 },
          resultText: '酸甜解腻带梅果颗粒，食客专门为这碟酱来斩鹅！'
        },
        {
          label: '拿便宜糖浆梅酱顶两天',
          preview: '资金↓30 / 口碑↓5 / 良心↓4',
          effects: { cash: -30, reputation: -5, conscience: -4 },
          resultText: '老饕一蘸就皱眉，提醒你别在蘸酱上砸牌子。'
        }
      ]
    },
    {
      id: 'ev_15_canton_fair_guests',
      title: '广交会外宾寻味老城',
      charId: 'zhou_tycoon',
      emotion: 'happy',
      minDay: 7,
      maxDay: 25,
      desc: '几位客商带着外宾慕名寻来骑楼，想品尝正宗广式烧鹅与脆皮烧肉全席拼盘。',
      choices: [
        {
          label: '现场秀一刀准绝活端出四宝拼盘',
          preview: '资金↑480 / 鲜度↓15 / 精力↓10 / 口碑↑8',
          effects: { cash: 480, freshness: -15, energy: -10, reputation: 8 },
          resultText: '外宾对着银亮刀光惊叹连连，留下高额赏钱与好评！'
        },
        {
          label: '送份小碟蜜汁叉烧先尝后点',
          preview: '资金↑290 / 鲜度↓8 / 口碑↑6',
          effects: { cash: 290, freshness: -8, reputation: 6, conscience: 4 },
          resultText: '以味服人，次日又带了整团客商来打包礼盒！'
        }
      ]
    },
    {
      id: 'ev_16_knife_sharpening',
      title: '三千目天然磨刀石',
      charId: 'chen_bo',
      emotion: 'happy',
      minDay: 4,
      maxDay: 25,
      desc: '老磨刀匠路过骑楼，兜售一块细腻天然青浆磨刀石，说斩烧鹅不碎皮全靠刀刃够薄。',
      choices: [
        {
          label: '买下好石闭店静心精磨半小时',
          preview: '资金↓170 / 精力↓6 / 口碑↑6',
          effects: { cash: -170, energy: -6, reputation: 6 },
          resultText: '刀刃吹毛断发，切脆皮烧肉落刀干脆毫不掉渣！'
        },
        {
          label: '用旧粗砂石凑合蹭两下',
          preview: '精力↑6 / 口碑↓1',
          effects: { energy: 6, reputation: -1 },
          resultText: '省了开销，但斩鹅骨时偶尔稍显吃力。'
        }
      ]
    },
    {
      id: 'ev_17_elderly_discount',
      title: '孤寡老人自带饭盒斩肉',
      charId: 'chen_bo',
      emotion: 'happy',
      minDay: 2,
      maxDay: 25,
      desc: '拄拐阿婆攥着零钱小声问能不能只斩一两叉烧解馋，旁边的熟客都在悄悄看着你。',
      choices: [
        {
          label: '收一两价暗中多切半两浇满卤汁',
          preview: '资金↓40 / 口碑↑10 / 良心↑10',
          effects: { cash: -40, reputation: 10, conscience: 10, energy: -2 },
          resultText: '阿婆笑得眼角起皱，排队的街坊全竖起大拇指！'
        },
        {
          label: '一视同仁精准足秤切一两',
          preview: '资金↑45 / 口碑↑3 / 良心↑2',
          effects: { cash: 45, reputation: 3, conscience: 2 },
          resultText: '足秤不缺份量，阿婆也满意道谢离开。'
        }
      ]
    },
    {
      id: 'ev_18_roast_goose_legs',
      title: '豪客加价单买“全店鹅髀”',
      charId: 'zhou_tycoon',
      emotion: 'smug',
      minDay: 6,
      maxDay: 25,
      desc: '阔气大少甩出高价要把架上六只烧鹅的左鹅髀全单斩走，但留下的鹅身很难单卖给老街坊。',
      choices: [
        {
          label: '立规矩整只或半只起售不单拆',
          preview: '资金↑260 / 口碑↑7 / 良心↑5',
          effects: { cash: 260, reputation: 7, conscience: 5 },
          resultText: '老街坊拍案叫好，豪客反倒佩服你招牌硬气，买了两整只！'
        },
        {
          label: '加价单斩鹅髀赚快差价',
          preview: '资金↑460 / 鲜度↓16 / 口碑↓5',
          effects: { cash: 460, freshness: -16, reputation: -5, conscience: -4 },
          resultText: '账面进项亮眼，但剩下六副无腿鹅身让街坊嘀咕半天。'
        }
      ]
    },
    {
      id: 'ev_19_night_shift_fatigue',
      title: '连轴看炉腰酸背痛',
      charId: 'a_zai',
      emotion: 'worried',
      minDay: 5,
      maxDay: 25,
      desc: '清晨五点吹鹅上皮，中午连斩几十单，你的手腕已经隐隐发酸，再硬扛怕伤筋动骨。',
      choices: [
        {
          label: '歇半小时喝碗老火凉茶敷药酒',
          preview: '资金↓90 / 精力↑32',
          effects: { cash: -90, energy: 32 },
          resultText: '一杯癍痧凉茶下肚，筋骨舒展，下午挥刀更有劲！'
        },
        {
          label: '贴张跌打膏咬牙继续迎客',
          preview: '资金↑210 / 精力↓16 / 口碑↑3',
          effects: { cash: 210, energy: -16, reputation: 3 },
          resultText: '多接了一波晚高峰，但收档时累得几乎抬不起臂。'
        }
      ]
    },
    {
      id: 'ev_20_soy_chicken_brand',
      title: '清远走地鸡试卤',
      charId: 'goose_uncle',
      emotion: 'happy',
      minDay: 8,
      maxDay: 25,
      desc: '农场带来一批足日龄走地清远鸡，皮下金黄骨香浓郁，做玫瑰豉油鸡一绝。',
      choices: [
        {
          label: '用玫瑰露酒配头抽小火浸卤试推',
          preview: '资金↓180 / 鲜度↑24 / 口碑↑8',
          effects: { cash: -180, freshness: 24, reputation: 8, energy: -6 },
          codex: 'codex_rose_chicken',
          resultText: '皮爽肉滑骨都有味，女客们纷纷抢购玫瑰豉油鸡！'
        },
        {
          label: '维持现有白羽鸡稳定利润',
          preview: '资金↓70 / 鲜度↑12 / 口碑↓1',
          effects: { cash: -70, freshness: 12, reputation: -1 },
          resultText: '毛利稳定，但少了惊艳街坊的新鲜感。'
        }
      ]
    },
    {
      id: 'ev_21_neighbor_smoke',
      title: '楼上街坊投诉明炉油烟',
      charId: 'landlady',
      emotion: 'angry',
      minDay: 7,
      maxDay: 25,
      desc: '生意越旺炉火越猛，二楼晒衣服的阿叔下来抱怨油烟味重，气氛一度剑拔弩张。',
      choices: [
        {
          label: '立刻加装静音静电排烟管并送叉烧致歉',
          preview: '资金↓260 / 口碑↑9 / 良心↑8',
          effects: { cash: -260, reputation: 9, conscience: 8, energy: -6 },
          resultText: '油烟彻底净化，阿叔吃着叉烧笑称以后天天帮衬！'
        },
        {
          label: '调小炉火错峰烘烤先应付过去',
          preview: '精力↓10 / 鲜度↓10 / 口碑↓3',
          effects: { energy: -10, freshness: -10, reputation: -3 },
          resultText: '出炉节奏变慢，午市差点断货。'
        }
      ]
    },
    {
      id: 'ev_22_festival_roast_pig',
      title: '清明重阳祭祖金猪预订',
      charId: 'aunt_mei',
      emotion: 'happy',
      minDay: 10,
      maxDay: 25,
      desc: '宗亲会提前来订三头祭祖化皮乳猪，要求皮色大红起麻皮、整猪不破相，赏金极厚！',
      choices: [
        {
          label: '通宵慢火拉炭烤出极品芝麻红袍',
          preview: '资金↑680 / 精力↓22 / 鲜度↓15 / 口碑↑10',
          effects: { cash: 680, energy: -22, freshness: -15, reputation: 10 },
          codex: 'codex_roast_pig',
          resultText: '宗亲会族老竖起大拇指，直接敲定全年宴席订单！'
        },
        {
          label: '只接一头量力保质',
          preview: '资金↑260 / 精力↓8 / 口碑↑4',
          effects: { cash: 260, energy: -8, reputation: 4 },
          resultText: '稳妥交付零失误，口碑稳步上扬。'
        }
      ]
    },
    {
      id: 'ev_23_fake_sauce_pitch',
      title: '化工香精推销员上门',
      charId: 'a_fa',
      emotion: 'smug',
      minDay: 8,
      maxDay: 25,
      desc: '推销员神秘掏出一瓶“一滴香烤鹅精”，吹嘘滴两滴能省一半香料钱，香味飘三百米。',
      choices: [
        {
          label: '当场轰出门坚持天然香料古法烤',
          preview: '口碑↑7 / 良心↑10',
          effects: { reputation: 7, conscience: 10 },
          resultText: '街坊听见你的硬气话，赞你真正对得起吃进嘴的东西！'
        },
        {
          label: '买一瓶稀释在卤汁里省料费',
          preview: '资金↑240 / 口碑↓8 / 良心↓15',
          effects: { cash: 240, reputation: -8, conscience: -15 },
          resultText: '香味刺鼻发甜，懂行的老饕抿一口便再没回头。'
        }
      ]
    },
    {
      id: 'ev_24_apprentice_cut_finger',
      title: '帮工斩骨不小心擦伤手',
      charId: 'a_zai',
      emotion: 'shocked',
      minDay: 6,
      maxDay: 25,
      desc: '高峰期太急，年轻帮工手滑被刀背磕破皮，明档外还排着十来位熟客等着斩料。',
      choices: [
        {
          label: '立刻停刀清创消毒并全额给薪休养',
          preview: '资金↓140 / 精力↓10 / 口碑↑8 / 良心↑10',
          effects: { cash: -140, energy: -10, reputation: 8, conscience: 10 },
          resultText: '帮工眼眶泛红更拼命学艺，顾客也夸你讲卫生重情义！'
        },
        {
          label: '贴张创可贴让他戴手套继续打下手',
          preview: '精力↓4 / 资金↑110 / 口碑↓5 / 良心↓6',
          effects: { energy: -4, cash: 110, reputation: -5, conscience: -6 },
          resultText: '顾客看见绷带心生顾虑，少买了好几单。'
        }
      ]
    },
    {
      id: 'ev_25_power_outage',
      title: '老街线路检修停电两小时',
      charId: 'landlady',
      emotion: 'worried',
      minDay: 9,
      maxDay: 25,
      desc: '午后老骑楼片区突然停电，冷鲜风干柜与暖光灯全熄，挂钩上的鲜鹅急需降温控湿！',
      choices: [
        {
          label: '速买大块冰砖物理保鲜+炭炉明火续烤',
          preview: '资金↓130 / 鲜度↑10 / 口碑↑5 / 精力↓8',
          effects: { cash: -130, freshness: 10, reputation: 5, energy: -8 },
          resultText: '老派明炉不靠电照样飘香，反倒引来一群食客围观！'
        },
        {
          label: '就地折价清掉半成品防变质',
          preview: '资金↑90 / 鲜度↓14 / 精力↑4',
          effects: { cash: 90, freshness: -14, energy: 4 },
          resultText: '及时止损没让鲜货报废，顺利熬过来电。'
        }
      ]
    },
    {
      id: 'ev_26_cantonese_opera_troupe',
      title: '粤剧团夜宵慰劳包单',
      charId: 'chen_bo',
      emotion: 'happy',
      minDay: 11,
      maxDay: 25,
      desc: '老戏院散场，粤剧团大老倌慕名来订二十份叉烧烧鹅拼盘作夜宵，点名要皮脆不油腻。',
      choices: [
        {
          label: '现烤新炉配爽口酸姜奉上礼盒',
          preview: '资金↑520 / 精力↓12 / 鲜度↓12 / 口碑↑9',
          effects: { cash: 520, energy: -12, freshness: -12, reputation: 9 },
          resultText: '戏迷圈口口相传，大老倌亲题“一刀留香”赠铺！'
        },
        {
          label: '用傍晚余温烧腊迅速配齐',
          preview: '资金↑320 / 精力↓4 / 口碑↓3',
          effects: { cash: 320, energy: -4, reputation: -3 },
          resultText: '出餐够快，但大老倌尝出鹅皮不够酥脆。'
        }
      ]
    },
    {
      id: 'ev_27_rival_price_war',
      title: '街尾新开低价烧腊砸盘',
      charId: 'biao_ge',
      emotion: 'smug',
      minDay: 10,
      maxDay: 25,
      desc: '街尾新开连锁烧腊打着“半价叉烧饭”大喇叭揽客，不少贪便宜的路人被吸走。',
      choices: [
        {
          label: '坚守真材实料推出“免费试吃脆皮角”',
          preview: '鲜度↓10 / 口碑↑9 / 资金↑180',
          effects: { freshness: -10, reputation: 9, cash: 180, energy: -6 },
          resultText: '一对比高下立判！吃过你的荔枝木烧鹅，熟客全回流了！'
        },
        {
          label: '跟着降价打价格战硬拼客流',
          preview: '资金↓160 / 精力↓12 / 口碑↑1',
          effects: { cash: -160, energy: -12, reputation: 1 },
          resultText: '留住了部分客流，但白忙一天几乎没留利润。'
        }
      ]
    },
    {
      id: 'ev_28_gift_box_design',
      title: '手信真空礼盒升级',
      charId: 'zhou_tycoon',
      emotion: 'happy',
      minDay: 12,
      maxDay: 25,
      desc: '外地游客总问能不能带走广式烧鹅手信，印刷厂提议定制保温锡纸礼盒配独立酸梅酱包。',
      choices: [
        {
          label: '定制国潮烫金礼盒开拓伴手礼生意',
          preview: '资金↓320 / 口碑↑10 / 后续单价加势',
          effects: { cash: -320, reputation: 10, energy: -6 },
          codex: 'codex_gift_box',
          resultText: '礼盒大气体面，火车站机场游客争相提走两盒！'
        },
        {
          label: '继续用传统油纸盒打包省本钱',
          preview: '资金↑80 / 口碑↑1',
          effects: { cash: 80, reputation: 1 },
          resultText: '老街坊依旧习惯油纸盒，只是少了外地手信大单。'
        }
      ]
    },
    {
      id: 'ev_29_pork_belly_grade',
      title: '五花腩分层验货',
      charId: 'supplier_qiang',
      emotion: 'strict',
      minDay: 9,
      maxDay: 25,
      desc: '今早送来的五花腩肥膘偏厚，若直接烤脆皮烧肉容易腻口，需逐条手挑三层五花。',
      choices: [
        {
          label: '亲自逐条检肥瘦退掉肥膘货',
          preview: '精力↓10 / 鲜度↑18 / 口碑↑7 / 良心↑5',
          effects: { energy: -10, freshness: 18, reputation: 7, conscience: 5 },
          resultText: '烤出来的脆皮烧肉肥瘦相间五层分明，入口即化！'
        },
        {
          label: '照单全收多抹五香粉压腻',
          preview: '资金↑110 / 鲜度↑10 / 口碑↓4',
          effects: { cash: 110, freshness: 10, reputation: -4, conscience: -3 },
          resultText: '省了退货折腾，但不少熟客抱怨今日烧肉偏肥。'
        }
      ]
    },
    {
      id: 'ev_30_midnight_gourmet',
      title: '美食专栏作家深夜访谈',
      charId: 'critic_lin',
      emotion: 'happy',
      minDay: 13,
      maxDay: 25,
      desc: '著名饮食专栏作家收档前登门，想写一篇《骑楼刀光：守住广式明档魂》的深度专访。',
      choices: [
        {
          label: '泡壶单丛茶畅谈火候与足秤初心',
          preview: '精力↓8 / 口碑↑12 / 良心↑6',
          effects: { energy: -8, reputation: 12, conscience: 6 },
          resultText: '专栏见报后全城轰动，周末门前排起百米长队！'
        },
        {
          label: '婉拒采访先送一盒招牌叉烧礼盒',
          preview: '鲜度↓8 / 口碑↑5 / 精力↑6',
          effects: { freshness: -8, reputation: 5, energy: 6 },
          resultText: '作家虽觉遗憾，但尝完叉烧仍在文末力荐了你的铺子。'
        }
      ]
    },
    {
      id: 'ev_31_charcoal_ember_skill',
      title: '明炉回火锁汁绝技',
      charId: 'chen_bo',
      emotion: 'strict',
      minDay: 12,
      maxDay: 25,
      desc: '鹅身出炉前最后一分钟，老派做法会开炉门旺炭猛催三十秒“抢脆皮”，极考掌炉胆识。',
      choices: [
        {
          label: '苦练猛火抢皮绝技把控每一秒',
          preview: '精力↓14 / 口碑↑10 / 资金↑240',
          effects: { energy: -14, reputation: 10, cash: 240 },
          resultText: '出炉一瞬间鹅皮如琉璃般泛起琥珀微泡，满堂喝彩！'
        },
        {
          label: '稳妥中火慢烘求稳不冒风险',
          preview: '精力↓4 / 口碑↑3 / 资金↑120',
          effects: { energy: -4, reputation: 3, cash: 120 },
          resultText: '出品稳定零烤糊，平平安安过完旺市。'
        }
      ]
    },
    {
      id: 'ev_32_wedding_banquet_order',
      title: '祠堂喜宴急订鸿运乳猪',
      charId: 'zhou_tycoon',
      emotion: 'happy',
      minDay: 15,
      maxDay: 25,
      desc: '村里大喜之日，原定酒楼临时缺货，主家急匆匆开出高价请你连夜救场六头鸿运烧猪！',
      choices: [
        {
          label: '连夜开足三炉全力救场喜宴',
          preview: '资金↑960 / 精力↓22 / 鲜度↓18 / 口碑↑11',
          effects: { cash: 960, energy: -22, freshness: -18, reputation: 11, conscience: 6 },
          resultText: '六头金红乳猪抬进祠堂全场沸腾，喜主加塞大红包致谢！'
        },
        {
          label: '诚实告知产能只承接两头精品',
          preview: '资金↑360 / 精力↓8 / 口碑↑5',
          effects: { cash: 360, energy: -8, reputation: 5, conscience: 4 },
          resultText: '不吹牛不误吉时，主家对你人品赞不绝口。'
        }
      ]
    },
    {
      id: 'ev_33_franchise_offer',
      title: '快招连锁商重金买招牌',
      charId: 'a_fa',
      emotion: 'smug',
      minDay: 16,
      maxDay: 25,
      desc: '加盟机构开出重金想买断你的字号做全国贴牌中央厨房预制烧鹅，躺着分红不用看炉。',
      choices: [
        {
          label: '拒绝贴牌死守现烤明档金字招牌',
          preview: '口碑↑12 / 良心↑15',
          effects: { reputation: 12, conscience: 15 },
          resultText: '消息传开，羊城老饕盛赞你是最后一位守艺匠人！'
        },
        {
          label: '授权周边卤汁礼盒赚一笔授权费',
          preview: '资金↑780 / 口碑↓6 / 良心↓8',
          effects: { cash: 780, reputation: -6, conscience: -8 },
          resultText: '资金迅速充裕，但老熟客担心招牌变味略有议论。'
        }
      ]
    },
    {
      id: 'ev_34_community_feast',
      title: '重阳敬老街坊免费加餸',
      charId: 'aunt_mei',
      emotion: 'happy',
      minDay: 18,
      maxDay: 25,
      desc: '居委会举办老街敬老茶话会，问你愿不愿意赞助几盘招牌叉烧烧鹅回馈街坊。',
      choices: [
        {
          label: '现烤十盘招牌烧腊亲手切片送上',
          preview: '资金↓280 / 鲜度↓14 / 口碑↑14 / 良心↑15',
          effects: { cash: -280, freshness: -14, reputation: 14, conscience: 15, energy: -8 },
          resultText: '整条老街喜气洋洋，街坊自发帮你把名声传遍全城！'
        },
        {
          label: '按成本价优惠供应表达心意',
          preview: '资金↑120 / 鲜度↓8 / 口碑↑5 / 良心↑5',
          effects: { cash: 120, freshness: -8, reputation: 5, conscience: 5 },
          resultText: '既表了心意又保住账面，居委会连声道谢。'
        }
      ]
    }
  ];

  // 12 Collectible Roast Master Codex / Secret Recipes (persisted cross-run via KwaiStorage)
  var CODEX_ITEMS = [
    { id: 'codex_god_cut',        name: '一刀封神 · 毫厘不差',  cat: '刀法', desc: '单刀误差 ≤ 0.05两触发微顿帧双倍赏' },
    { id: 'codex_combo_5',        name: '连斩五绝 · 行云流水',  cat: '刀法', desc: '连续达成 5 次精准斩料不失手' },
    { id: 'codex_chen_recipe',    name: '陈伯祖传荔枝脆皮水',  cat: '秘方', desc: '通过老厨神陈伯考验获赠秘方，全品永久+30%' },
    { id: 'codex_black_goose',    name: '清远散养黑棕鹅直供',  cat: '货源', desc: '反杀前东家断供，签下乡下鲜鹅独家基地' },
    { id: 'codex_honest_scale',   name: '称心如秤 · 金字招牌',  cat: '商道', desc: '拒绝八两秤与注水鹅，经受电视台复秤检验' },
    { id: 'codex_meitou',         name: '半肥瘦梅头叉烧诀',    cat: '秘方', desc: '凌晨抢货精挑梅头肉烤出琥珀燶边' },
    { id: 'codex_lychee_fire',    name: '增城荔枝木明炉火候',  cat: '火候', desc: '坚持纯果木炭烤，暗香沁骨皮脆如琉璃' },
    { id: 'codex_master_sauce',   name: '十年陈皮老卤胆',      cat: '秘方', desc: '重料添香老卤缸，一勺浇出整条街排队' },
    { id: 'codex_rose_chicken',   name: '玫瑰露头抽豉油鸡',    cat: '菜品', desc: '清远走地鸡小火慢浸，皮爽肉滑骨留香' },
    { id: 'codex_roast_pig',      name: '芝麻红袍化皮乳猪',    cat: '菜品', desc: '通宵拉炭烤出宗亲喜宴级化皮金猪' },
    { id: 'codex_goose_rice',     name: '丝苗鹅油捞饭绝配',    cat: '商道', desc: '接烤鹅金油拌丝苗米，客单翻倍回味无穷' },
    { id: 'codex_tier5_palace',   name: '翡翠粤菜大酒楼金匾',  cat: '巅峰', desc: '从骑楼小档一路升至五阶翡翠粤菜大酒楼' }
  ];

  // Drop-in external art slot registry (res/art/<key>.png)
  var ART_SLOTS = {
    baseDir: 'res/art/',
    enabledKeys: [],
    ext: '.png'
  };

  AIGCUtils.IndustryData = {
    TITLE: '广式烧卤王：一刀黄金铺',
    TOTAL_DAYS: DAYS.length,
    PALETTE: PALETTE,
    SHOP_TIERS: SHOP_TIERS,
    MEATS: MEATS,
    VIP_GOOSE_MEAT: VIP_GOOSE_MEAT,
    CHARACTERS: CHARACTERS,
    CUSTOMERS: CUSTOMERS,
    VIP_CUSTOMER: VIP_CUSTOMER,
    UPGRADE_ITEMS: UPGRADE_ITEMS,
    STOCK_BATCHES: STOCK_BATCHES,
    DAYS: DAYS,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS,
    CODEX_ITEMS: CODEX_ITEMS,
    ART_SLOTS: ART_SLOTS
  };

  // Backwards-compatible alias for ThemeData
  AIGCUtils.ThemeData = AIGCUtils.IndustryData;
})();
