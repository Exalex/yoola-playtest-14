(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 8 种真实赶集特色年货（含隔夜鲜度损耗、季节周期与行话）
  var GOODS = [
    {
      id: 'chicken',
      name: '散养土鸡',
      shortName: '土鸡',
      unit: '只',
      basePrice: 86,
      minPrice: 44,
      maxPrice: 280,
      decayPerDay: 24,
      category: 'fresh',
      isGiftEligible: false,
      accent: '#D97B29',
      bgTint: '#FFF1DE',
      artKey: 'goods-chicken',
      desc: '走地三黄活鸡，隔夜易掉膘掉鲜，逢三六九大集最俏'
    },
    {
      id: 'bacon',
      name: '手工腊肉',
      shortName: '腊肉',
      unit: '条',
      basePrice: 122,
      minPrice: 64,
      maxPrice: 410,
      decayPerDay: 4,
      category: 'cured',
      isGiftEligible: true,
      accent: '#B02A2A',
      bgTint: '#FDE8E6',
      artKey: 'goods-bacon',
      desc: '柏枝慢熏油亮耐放，小年与百桌流水席必抢硬菜'
    },
    {
      id: 'seeds',
      name: '糖炒瓜子',
      shortName: '瓜子',
      unit: '袋',
      basePrice: 34,
      minPrice: 16,
      maxPrice: 120,
      decayPerDay: 11,
      category: 'snack',
      isGiftEligible: false,
      accent: '#8B5A2B',
      bgTint: '#F7EEDB',
      artKey: 'goods-seeds',
      desc: '铁锅现炒酥香，隔夜易回潮，戏台看戏人人抓一把'
    },
    {
      id: 'lantern',
      name: '大红灯笼',
      shortName: '灯笼',
      unit: '对',
      basePrice: 56,
      minPrice: 28,
      maxPrice: 210,
      decayPerDay: 0,
      category: 'decor',
      isGiftEligible: false,
      accent: '#D92323',
      bgTint: '#FFE6E4',
      artKey: 'goods-lantern',
      desc: '金穗绸面不掉鲜，小年祭灶与除夕前夜行情井喷'
    },
    {
      id: 'pear',
      name: '东北冻梨',
      shortName: '冻梨',
      unit: '斤',
      basePrice: 30,
      minPrice: 14,
      maxPrice: 115,
      decayPerDay: 28,
      category: 'fresh',
      isGiftEligible: false,
      accent: '#3B4252',
      bgTint: '#EAEFF7',
      artKey: 'goods-pear',
      desc: '乌亮冰甜解腻，升温极易化水掉鲜，配冷链可锁鲜'
    },
    {
      id: 'mushroom',
      name: '深山花菇',
      shortName: '花菇',
      unit: '盒',
      basePrice: 158,
      minPrice: 82,
      maxPrice: 520,
      decayPerDay: 3,
      category: 'dry',
      isGiftEligible: true,
      accent: '#6B4C35',
      bgTint: '#F2E7DC',
      artKey: 'goods-mushroom',
      desc: '头茬厚肉裂纹花菇，配礼盒专供城里客与单位年礼'
    },
    {
      id: 'tofu',
      name: '柴火冻豆腐',
      shortName: '冻豆腐',
      unit: '板',
      basePrice: 42,
      minPrice: 20,
      maxPrice: 150,
      decayPerDay: 22,
      category: 'fresh',
      isGiftEligible: false,
      accent: '#A9824F',
      bgTint: '#FBF5E4',
      artKey: 'goods-tofu',
      desc: '蜂窝吸汁炖酸菜一绝，寒潮天疯抢但隔夜易串味'
    },
    {
      id: 'wine',
      name: '散打高粱酒',
      shortName: '高粱酒',
      unit: '坛',
      basePrice: 196,
      minPrice: 110,
      maxPrice: 640,
      decayPerDay: 0,
      category: 'liquor',
      isGiftEligible: true,
      accent: '#7A2E54',
      bgTint: '#F7E7F0',
      artKey: 'goods-wine',
      desc: '泥封老窖纯粮烧酒，零损耗越存越香，高客单硬通货'
    }
  ];

  // 4 个差异化集市摊位
  var SPOTS = [
    {
      id: 'tree',
      name: '村口大槐树',
      fee: 0,
      staminaCost: 14,
      traffic: 1.08,
      sellRate: 0.76,
      favors: ['chicken', 'pear', 'tofu'],
      favorBonus: 0.25,
      repGain: 3,
      unlockTier: 1,
      unlockRep: 0,
      tag: '免摊费·稳口碑',
      color: '#2E7D52',
      desc: '乡亲熟客扎堆，活鸡冻梨冻豆腐走得快，口碑涨得稳'
    },
    {
      id: 'stage',
      name: '乡镇戏台旁',
      fee: 90,
      staminaCost: 18,
      traffic: 1.42,
      sellRate: 0.85,
      favors: ['seeds', 'lantern', 'tofu'],
      favorBonus: 0.36,
      repGain: 2,
      unlockTier: 1,
      unlockRep: 0,
      tag: '大集翻倍·+36%',
      color: '#D96B27',
      desc: '逢三六九大集唱大戏人挤人，瓜子灯笼成串抢光'
    },
    {
      id: 'market',
      name: '县城农贸口',
      fee: 220,
      staminaCost: 22,
      traffic: 1.82,
      sellRate: 0.92,
      favors: ['bacon', 'mushroom', 'wine'],
      favorBonus: 0.46,
      repGain: 1,
      unlockTier: 1,
      unlockRep: 0,
      tag: '高客单·+46%',
      color: '#B82025',
      desc: '县城主干道大单不断，腊肉花菇高粱酒溢价凶猛'
    },
    {
      id: 'highway',
      name: '高速服务区年货棚',
      fee: 380,
      staminaCost: 26,
      traffic: 2.35,
      sellRate: 0.96,
      favors: ['mushroom', 'bacon', 'wine', 'lantern'],
      favorBonus: 0.62,
      repGain: 2,
      unlockTier: 2,
      unlockRep: 55,
      tag: '返乡车队·+62%',
      color: '#8E24AA',
      desc: 'T2车或口碑55解锁，返乡自驾后备箱整箱扫货，礼盒暴赚'
    }
  ];

  // 5 阶店铺肉眼可见跃升
  var TIERS = [
    {
      level: 1,
      name: '破木板三轮车',
      shortName: '木板三轮',
      artKey: 'tier-1-tricycle',
      unlockTurnover: 0,
      capacity: 26,
      priceBonus: 0,
      badgeColor: '#9A6338',
      visualNote: '吱呀木斗+两盏红灯笼'
    },
    {
      level: 2,
      name: '蓝篷布小农卡',
      shortName: '篷布农卡',
      artKey: 'tier-2-pickup',
      unlockTurnover: 2800,
      capacity: 44,
      priceBonus: 0.12,
      badgeColor: '#2D6B8E',
      visualNote: '红车头+防雪蓝篷布+挂灯'
    },
    {
      level: 3,
      name: '红绸双排喜车',
      shortName: '红绸喜车',
      artKey: 'tier-3-truck',
      unlockTurnover: 11000,
      capacity: 70,
      priceBonus: 0.24,
      badgeColor: '#C82829',
      visualNote: '朱红喜车+大红绣球+敞开货架'
    },
    {
      level: 4,
      name: '金匾百摊年货行',
      shortName: '百摊年货行',
      artKey: 'tier-4-hall',
      unlockTurnover: 28000,
      capacity: 110,
      priceBonus: 0.38,
      badgeColor: '#D4921A',
      visualNote: '飞檐牌楼+鎏金大匾+热气灶台'
    },
    {
      level: 5,
      name: '县城年货总仓城',
      shortName: '年货总仓城',
      artKey: 'tier-5-hub',
      unlockTurnover: 58000,
      capacity: 160,
      priceBonus: 0.55,
      badgeColor: '#9C1C1F',
      visualNote: '双层青瓦大殿+冷链月台+迎春灯海'
    }
  ];

  // 4 条实打实经营升级线（帮工 / 冷链 / 礼盒 / 信用赊账本）
  var UPGRADES = [
    {
      id: 'helper',
      name: '摊位帮工团',
      icon: '工',
      accent: '#2E7D52',
      levels: [
        { cost: 520, title: '雇村口小伙', desc: '开摊精力消耗 -4，客流成交 +10%' },
        { cost: 1450, title: '夫妻搭档称重', desc: '开摊精力消耗 -8，客流成交 +22%' },
        { cost: 3400, title: '金牌伙计班底', desc: '开摊精力消耗 -12，客流成交 +35%，每日口碑+1' }
      ]
    },
    {
      id: 'coldchain',
      name: '冷链保鲜槽',
      icon: '冰',
      accent: '#2D6B8E',
      levels: [
        { cost: 480, title: '棉被冰块槽', desc: '鲜活土鸡/冻梨/冻豆腐隔夜损耗减 40%' },
        { cost: 1380, title: '车载小型冷柜', desc: '鲜货隔夜损耗减 70%，寒流防冻损' },
        { cost: 3200, title: '专业冷链保鲜箱', desc: '鲜货隔夜损耗减 92%，品质售价额外 +10%' }
      ]
    },
    {
      id: 'giftbox',
      name: '国潮年礼包装',
      icon: '礼',
      accent: '#C82829',
      levels: [
        { cost: 580, title: '红纸油绳捆扎', desc: '腊肉/花菇/高粱酒礼盒溢价 +16%' },
        { cost: 1650, title: '烫金手提礼盒', desc: '高端年货溢价 +32%，成交额外涨口碑' },
        { cost: 3900, title: '祥云双层年礼箱', desc: '高端年货溢价 +52%，县城与高速服务区疯抢' }
      ]
    },
    {
      id: 'creditbook',
      name: '人情赊账与授信',
      icon: '账',
      accent: '#A96B18',
      levels: [
        { cost: 420, title: '村口人情账本', desc: '收摊后乡亲熟客追加回头单 +12%，口碑涨速翻倍' },
        { cost: 1500, title: '信用社周转额度', desc: '交租与进货可低息应急周转，且每日回笼旧账红利' }
      ]
    }
  ];

  // 25 天腊月赶集历法（腊月初五至除夕前夜）
  var LUNAR_LABELS = [
    '腊月初五', '腊月初六', '腊月初七', '腊月初八', '腊月初九',
    '腊月初十', '腊月十一', '腊月十二', '腊月十三', '腊月十四',
    '腊月十五', '腊月十六', '腊月十七', '腊月十八', '腊月十九',
    '腊月二十', '腊月廿一', '腊月廿二', '腊月廿三', '腊月廿四',
    '腊月廿五', '腊月廿六', '腊月廿七', '腊月廿八', '腊月廿九'
  ];

  // 逢三六九大集（第3/6/9/13/16/19/23天）+ 小年（D19）+ 除夕冲刺（D24-25）
  function getDayMeta(day) {
    var d = Math.max(1, Math.min(25, day || 1));
    var lunar = LUNAR_LABELS[d - 1] || ('腊月第' + d + '日');
    var isBigFair = (d === 3 || d === 6 || d === 9 || d === 13 || d === 16 || d === 19 || d === 23);
    var isLittleYear = (d === 19);
    var isEveRush = (d >= 24);
    var isBossDay = (d % 5 === 0);
    var tag = '';
    var trafficMult = 1.0;
    var priceBoost = 1.0;

    if (d === 25) {
      tag = '除夕收官大冲刺';
      trafficMult = 1.75;
      priceBoost = 1.38;
    } else if (d === 24) {
      tag = '腊月廿八年货井喷';
      trafficMult = 1.55;
      priceBoost = 1.28;
    } else if (isLittleYear) {
      tag = '腊月廿三小年大集';
      trafficMult = 1.62;
      priceBoost = 1.26;
    } else if (isBigFair) {
      tag = '逢三六九大集日';
      trafficMult = 1.42;
      priceBoost = 1.12;
    } else if (d === 4) {
      tag = '腊八喝粥赶早集';
      trafficMult = 1.18;
      priceBoost = 1.06;
    } else if (d === 10) {
      tag = '霸王寒流大雪日';
      trafficMult = 0.92;
      priceBoost = 1.14;
    } else {
      tag = '平日早市调货';
    }

    return {
      day: d,
      lunar: lunar,
      isBigFair: isBigFair,
      isLittleYear: isLittleYear,
      isEveRush: isEveRush,
      isBossDay: isBossDay,
      tag: tag,
      trafficMult: trafficMult,
      priceBoost: priceBoost
    };
  }

  // 20 条集市风声小道消息池（覆盖全部 8 种货品）
  var RUMORS = [
    { speaker: '村口王大妈', text: '东村明天办五十桌流水席，手工腊肉要被抢翻天！', targetId: 'bacon', mult: 2.75, hintTag: '腊肉看涨' },
    { speaker: '镇广播站', text: '明早强寒潮降雪，屋里炖菜的柴火冻豆腐要暴涨！', targetId: 'tofu', mult: 2.70, hintTag: '冻豆腐涨' },
    { speaker: '老支书', text: '祭灶挂彩高峰到了，家家明天集中抢大红灯笼！', targetId: 'lantern', mult: 2.80, hintTag: '灯笼看涨' },
    { speaker: '返乡货车哥', text: '城里自驾团明天进村扫礼，深山花菇高价收！', targetId: 'mushroom', mult: 2.90, hintTag: '花菇看涨' },
    { speaker: '供销社李叔', text: '三六九大集乡亲炖年汤，散养土鸡明天起飞！', targetId: 'chicken', mult: 2.68, hintTag: '土鸡看涨' },
    { speaker: '戏班赵师傅', text: '戏台连演三天，看戏唠嗑的糖炒瓜子明天紧俏！', targetId: 'seeds', mult: 2.72, hintTag: '瓜子看涨' },
    { speaker: '东北表哥', text: '短视频带火化冰吃法，明天东北冻梨全集断货！', targetId: 'pear', mult: 2.85, hintTag: '冻梨看涨' },
    { speaker: '酒坊老吴', text: '十里八乡摆喜酒认准老窖，散打高粱酒要暴涨！', targetId: 'wine', mult: 2.88, hintTag: '高粱酒涨' },
    { speaker: '隔壁二婶', text: '邻镇熏肉作坊停火歇业，手工腊肉明天翻倍不止！', targetId: 'bacon', mult: 2.95, hintTag: '腊肉紧缺' },
    { speaker: '农贸老张', text: '厂里发年礼到处找货，深山花菇明天一盒难求！', targetId: 'mushroom', mult: 3.05, hintTag: '花菇暴涨' },
    { speaker: '养鸡场老陈', text: '大雪封山活禽车进不来，散养土鸡明天价翻番！', targetId: 'chicken', mult: 2.78, hintTag: '土鸡稀缺' },
    { speaker: '豆腐坊孙姨', text: '明早零下十度正好冻出蜂窝，冻豆腐排队抢！', targetId: 'tofu', mult: 2.82, hintTag: '冻豆腐俏' },
    { speaker: '茶馆刘大爷', text: '串门拜年桌桌摆满，糖炒瓜子明天行情猛抬头！', targetId: 'seeds', mult: 2.66, hintTag: '瓜子大热' },
    { speaker: '村委会计', text: '全镇街道统一挂红灯迎春，大红灯笼冲上天！', targetId: 'lantern', mult: 2.95, hintTag: '灯笼疯抢' },
    { speaker: '服务区保安', text: '高速返乡车流翻倍，车主要带散打高粱酒回老家！', targetId: 'wine', mult: 2.96, hintTag: '高粱酒俏' },
    { speaker: '果行小刘', text: '暖气屋吃腻了大鱼大肉，明天冻梨全镇抢空！', targetId: 'pear', mult: 2.88, hintTag: '冻梨暴涨' }
  ];

  // 每 5 天一次高潮生死考（D5 / D10 / D15 / D20 / D25）
  var BOSS_EXAMS = {
    5: {
      id: 'exam_d5_rent',
      day: 5,
      badge: 'D5 生死考 · 摊位费大关',
      title: '镇市管所统一收季租',
      speaker: '市管所老陈',
      avatar: 'chen',
      mood: 'stern',
      desc: '“腊月初九逢大集，镇里重新划好黄金摊位线！想接着在集上安稳摆摊，今儿必须缴齐 580 银元季度占位与保洁费。”',
      options: [
        {
          id: 'pay_full',
          label: '痛快缴齐 580 银元（口碑高可享 420 优待）',
          tags: ['稳保黄金摊', '口碑+8', '精力-4'],
          kind: 'exam_d5_pay'
        },
        {
          id: 'rep_negotiate',
          label: '拉村口乡亲作保，先押 260 银元分期补齐',
          tags: ['口碑>=45可用', '保住流动资金', '人情+'],
          kind: 'exam_d5_defer'
        },
        {
          id: 'edge_stall',
          label: '退到村边风口荒地摆野摊省租费',
          tags: ['零花费', '口碑-10', '精力-12'],
          kind: 'exam_d5_edge'
        }
      ]
    },
    10: {
      id: 'exam_d10_blizzard',
      day: 10,
      badge: 'D10 生死考 · 霸王级寒流',
      title: '暴雪封路 · 鲜货冻损危机',
      speaker: '老支书',
      avatar: 'chief',
      mood: 'worried',
      desc: '“夜里气温骤降零下十八度！没做冷链保温的摊子，土鸡冻梨全砸手里了；可要是扛住暴雪开张，暖身硬货能卖出天价！”',
      options: [
        {
          id: 'cold_guard',
          label: '生炭炉+冷链护货，顶雪抢占早市高价',
          tags: ['有冷链大赚', '无冷链耗银保鲜', '口碑+10'],
          kind: 'exam_d10_guard'
        },
        {
          id: 'soup_promo',
          label: '支锅熬免费姜汤暖乡亲，顺势清仓鲜货',
          tags: ['花180银元', '鲜货保价售出', '口碑+14'],
          kind: 'exam_d10_soup'
        },
        {
          id: 'close_hide',
          label: '收车躲雪保体力，任由鲜货自然损耗',
          tags: ['精力+18', '鲜货大损', '稳妥过关'],
          kind: 'exam_d10_hide'
        }
      ]
    },
    15: {
      id: 'exam_d15_blockade',
      day: 15,
      badge: 'D15 生死考 · 同行联合断货',
      title: '二道贩子串通封锁货源！',
      speaker: '二道贩子胡三',
      avatar: 'broker',
      mood: 'scheming',
      desc: '“县城批发档口全被赵老板打过招呼了！今天起不许给你放平价货，想进货？通通加价八成！”',
      options: [
        {
          id: 'zhou_rescue',
          label: '亮出底牌：盼老周冷链车连夜山货直供！',
          tags: ['需老周人情', '免费进高价货', '口碑+15'],
          kind: 'exam_d15_zhou'
        },
        {
          id: 'village_direct',
          label: '连夜骑车下乡挨家挨户直收农家土货',
          tags: ['精力-22', '绕开中间商', '口碑+10 进货'],
          kind: 'exam_d15_direct'
        },
        {
          id: 'pay_premium',
          label: '咬牙向胡三交 550 银元通道费买通货源',
          tags: ['资金-550', '保住不断货', '良心-5'],
          kind: 'exam_d15_pay'
        }
      ]
    },
    20: {
      id: 'exam_d20_banquet',
      day: 20,
      badge: 'D20 生死考 · 百桌喜宴重单',
      title: '十里八乡百桌喜宴大单！',
      speaker: '喜宴总管',
      avatar: 'banquet',
      mood: 'excited',
      desc: '“腊月廿四全镇最大的一场百桌回门喜宴，指定要正宗腊肉、花菇和高粱酒！敢不敢一口吃下这笔 4200 银元的大单？”',
      options: [
        {
          id: 'take_all',
          label: '立军令状吃下全单！（拼大赚，需备货/高精力）',
          tags: ['精力-24', '达标暴赚+4200', '名震全镇'],
          kind: 'exam_d20_all'
        },
        {
          id: 'take_half',
          label: '量力接下半单精做，保质保鲜绝不砸招牌',
          tags: ['精力-12', '稳赚+1850', '口碑+12'],
          kind: 'exam_d20_half'
        },
        {
          id: 'subcontract',
          label: '联合村口乡亲摊主分包供货，只抽一成茶水费',
          tags: ['零风险', '资金+920', '口碑+16 良心+12'],
          kind: 'exam_d20_share'
        }
      ]
    },
    25: {
      id: 'exam_d25_finale',
      day: 25,
      badge: 'D25 终局大考 · 除夕收官',
      title: '除夕前夜全城年货总决战',
      speaker: '老支书',
      avatar: 'chief',
      mood: 'happy',
      desc: '“腊月廿九最后一天大集！十里八乡的人都赶来置办年夜饭最后一道硬菜。你想怎么打响这收官之战？”',
      options: [
        {
          id: 'charity_sale',
          label: '先给村里孤寡老人免费留十份年礼，再开终局大卖',
          tags: ['资金-360', '口碑+18 良心+20', '冲良心神话'],
          kind: 'exam_d25_charity'
        },
        {
          id: 'all_out_blitz',
          label: '高音喇叭+全员上阵冲刺全城最高营业额！',
          tags: ['精力-18', '终日售价+35%', '冲年货大王'],
          kind: 'exam_d25_blitz'
        },
        {
          id: 'steady_close',
          label: '明码标价童叟无欺，稳稳清仓回家吃团圆饭',
          tags: ['口碑+8', '精力+6', '稳妥收官'],
          kind: 'exam_d25_steady'
        }
      ]
    }
  };

  // =========================================================================
  // 34 个本作专属真实农村大集行业事件（零重复、真行话、四维权衡、实质分化）
  // =========================================================================
  var INDUSTRY_EVENTS = [
    {
      id: 'ev_01_broker_lowball',
      title: '二道贩子天没亮来压价',
      speaker: '二道贩子胡三',
      avatar: 'broker',
      mood: 'scheming',
      minDay: 1,
      maxDay: 24,
      desc: '天刚蒙蒙亮，胡三叼着烟在摊前踢了踢货筐：“这批鲜货再不脱手下午就掉价，按市价六折我给你全包圆，省得你冻脚！”',
      options: [
        {
          label: '硬气拒收，拆箱亮出头茬鲜货自己零售',
          tags: ['精力-8', '口碑+6', '营收+360'],
          effects: { silver: 360, turnover: 360, rep: 6, stamina: -8, conscience: 4 }
        },
        {
          label: '顺水推舟匀他几件次鲜尾货换回周转银',
          tags: ['资金+260', '精力+4', '口碑-2'],
          effects: { silver: 260, turnover: 260, rep: -2, stamina: 4, clearStale: true }
        }
      ]
    },
    {
      id: 'ev_02_credit_auntie',
      title: '熟客三婶想赊一挂腊肉',
      speaker: '村口王大妈',
      avatar: 'auntie',
      mood: 'worried',
      minDay: 2,
      maxDay: 20,
      desc: '三婶攥着菜篮子面露难色：“闺女明儿才从城里打钱回来，先记你人情账上赊两条腊肉行不？过两天连息带礼还你！”',
      options: [
        {
          label: '爽快记上人情账，多送一把糖炒瓜子',
          tags: ['资金-140', '2日后回款+460', '口碑+10 良心+8'],
          effects: { silver: -140, rep: 10, conscience: 8, creditNote: { days: 2, amount: 460, label: '三婶还清人情账并多塞谢礼' } }
        },
        {
          label: '赔笑婉拒：小本生意要进明日新货，现款九折',
          tags: ['资金+180', '保周转', '口碑+1'],
          effects: { silver: 180, turnover: 180, rep: 1 }
        }
      ]
    },
    {
      id: 'ev_03_scale_check',
      title: '镇市管所突击查公平秤',
      speaker: '市管所老陈',
      avatar: 'chen',
      mood: 'stern',
      minDay: 2,
      maxDay: 24,
      desc: '老陈拎着标准砝码挨个摊位抽检！隔壁两家鬼秤当场被贴了封条，围观乡亲全盯着你的电子秤看。',
      options: [
        {
          label: '大大方方亮秤复称，当众承诺少一两赔十两',
          tags: ['口碑+12', '良心+8', '围观买走+390'],
          effects: { silver: 390, turnover: 390, rep: 12, conscience: 8, stamina: -4 }
        },
        {
          label: '主动递杯热茶请老陈把咱摊列为「示范放心秤」',
          tags: ['资金-60', '口碑+15', '明日客流+20%'],
          effects: { silver: -60, rep: 15, conscience: 6, nextTrafficBonus: 0.20 }
        }
      ]
    },
    {
      id: 'ev_04_live_chicken_escape',
      title: '散养土鸡挣脱笼子满集乱飞',
      speaker: '村口王大妈',
      avatar: 'auntie',
      mood: 'surprised',
      minDay: 1,
      maxDay: 22,
      desc: '一只红冠大公鸡咯咯叫着扑腾上屋檐，围观大爷大妈笑成一团，直夸这鸡野性足、肯定是纯山坡走地鸡！',
      options: [
        {
          label: '顺势吆喝现场抓活鸡拍卖，喊出「真走地土鸡」',
          tags: ['精力-10', '口碑+7', '高价成交+440'],
          effects: { silver: 440, turnover: 440, rep: 7, stamina: -10 }
        },
        {
          label: '花 40 银元请俩半大小子帮按回笼，免得惊了邻摊',
          tags: ['资金-40', '省精力', '口碑+5 鲜度+8'],
          effects: { silver: -40, rep: 5, freshnessBoost: 8 }
        }
      ]
    },
    {
      id: 'ev_05_warm_thaw_pear',
      title: '午后出大太阳冻梨冒水珠',
      speaker: '果行小刘',
      avatar: 'zhou',
      mood: 'worried',
      minDay: 3,
      maxDay: 23,
      desc: '正午日头毒，没放冷柜的东北冻梨开始发软化冰！再拖两个钟头品相全塌，就得烂在筐里。',
      options: [
        {
          label: '赶紧买冰碴+稻壳捂住，现场切块试喝清甜梨汁',
          tags: ['资金-90', '鲜度+14', '爆卖+490'],
          effects: { silver: 400, turnover: 490, rep: 6, freshnessBoost: 14, stamina: -7 }
        },
        {
          label: '趁化半冰直接半价喊卖「现吸一口冰沙冻梨」',
          tags: ['零成本清险', '资金+260', '精力-4'],
          effects: { silver: 260, turnover: 260, stamina: -4, clearStale: true }
        }
      ]
    },
    {
      id: 'ev_06_opera_troupe',
      title: '乡镇大戏台加演《穆桂英挂帅》',
      speaker: '老支书',
      avatar: 'chief',
      mood: 'happy',
      minDay: 2,
      maxDay: 24,
      desc: '锣鼓一响，邻镇三个村的戏迷拎着马扎全涌到戏台口！前排看戏的全想抓两袋热瓜子配热茶。',
      options: [
        {
          label: '赞助戏班两包瓜子两盏灯笼，换主持人报咱摊名',
          tags: ['资金-110', '口碑+10', '散客暴买+610'],
          effects: { silver: 500, turnover: 610, rep: 10, stamina: -8 }
        },
        {
          label: '推车堵在散场必经路口，专卖热乎炒货',
          tags: ['零花费', '资金+310', '精力-6'],
          effects: { silver: 310, turnover: 310, stamina: -6 }
        }
      ]
    },
    {
      id: 'ev_07_city_suv_convoy',
      title: '五辆返乡越野车堵在村口扫货',
      speaker: '返乡网红小美',
      avatar: 'influencer',
      mood: 'happy',
      minDay: 4,
      maxDay: 24,
      desc: '车牌全是省城的大哥下车就问：“老乡，你这腊肉和花菇保真不？保真我们就把后备箱塞满！”',
      options: [
        {
          label: '当场火烤一小块腊肉试吃，配红绳礼盒整箱打单',
          tags: ['资金-80', '营收+720', '口碑+8 精力-8'],
          effects: { silver: 640, turnover: 720, rep: 8, stamina: -8 }
        },
        {
          label: '老实报价按散称卖，顺手给指去村里农家乐的路',
          tags: ['口碑+10', '资金+380', '良心+6'],
          effects: { silver: 380, turnover: 380, rep: 10, conscience: 6 }
        }
      ]
    },
    {
      id: 'ev_08_old_farmer_mushroom',
      title: '后山老爷子背来头茬野生花菇',
      speaker: '后山赵叔',
      avatar: 'chief',
      mood: 'worried',
      minDay: 2,
      maxDay: 22,
      desc: '老人走了十二里山路才赶上集，手里三盒厚伞盖野生花菇怕赶不上末班车，问你愿不愿吃下。',
      options: [
        {
          label: '不趁火打劫，按公道产地价 210 银元收下并留他喝热粥',
          tags: ['资金-210', '入库3盒花菇', '良心+12 口碑+8'],
          effects: { silver: -210, addGood: { id: 'mushroom', qty: 3 }, conscience: 12, rep: 8 }
        },
        {
          label: '帮他在咱摊角免费代卖，卖出只收一成茶水费',
          tags: ['零本金', '资金+240', '良心+8 口碑+6'],
          effects: { silver: 240, turnover: 240, conscience: 8, rep: 6 }
        }
      ]
    },
    {
      id: 'ev_09_fake_liquor_rumor',
      title: '有人传集上散酒勾兑工业酒精',
      speaker: '市管所老陈',
      avatar: 'chen',
      mood: 'worried',
      minDay: 5,
      maxDay: 24,
      desc: '西头一家黑摊卖假酒被抓，闹得全集买高粱酒的乡亲都在犯嘀咕，连带你的酒坛也没人敢问价。',
      options: [
        {
          label: '拿出酒坊原厂检疫单+现场点火验酒花，自证清白',
          tags: ['精力-8', '口碑+14', '高粱酒大卖+560'],
          effects: { silver: 560, turnover: 560, rep: 14, stamina: -8, conscience: 6 }
        },
        {
          label: '先盖起酒坛改主推土鸡和冻豆腐避避风头',
          tags: ['省精力+5', '口碑+2', '稳妥无损'],
          effects: { stamina: 5, rep: 2, silver: 120, turnover: 120 }
        }
      ]
    },
    {
      id: 'ev_10_elder_home_order',
      title: '镇敬老院采购腊八年饭食材',
      speaker: '老支书',
      avatar: 'chief',
      mood: 'happy',
      minDay: 3,
      maxDay: 21,
      desc: '老支书笑着递来一张清单：“敬老院三十位老人想吃顿地道腊肉炖冻豆腐，公家经费紧，能按成本价匀一批不？”',
      options: [
        {
          label: '半卖半送贴补 160 银元，亲自送进敬老院灶房',
          tags: ['资金-160', '口碑+18 良心+16', '镇里红榜表扬'],
          effects: { silver: -160, rep: 18, conscience: 16, stamina: -8 }
        },
        {
          label: '按平价微利接单，不亏本也图个好名声',
          tags: ['资金+220', '口碑+6 良心+5'],
          effects: { silver: 220, turnover: 220, rep: 6, conscience: 5 }
        }
      ]
    },
    {
      id: 'ev_11_lantern_wind',
      title: '腊月西北风刮倒一排灯笼架',
      speaker: '货车司机老周',
      avatar: 'zhou',
      mood: 'surprised',
      minDay: 3,
      maxDay: 24,
      desc: '一阵八级妖风卷过集市，竹竿架子眼看要砸向旁边卖糖葫芦的大爷！',
      options: [
        {
          label: '死死顶住竹架护住大爷，自己摔青了胳膊',
          tags: ['精力-14', '口碑+12 良心+10', '邻摊合送+280谢礼'],
          effects: { silver: 280, rep: 12, conscience: 10, stamina: -14 }
        },
        {
          label: '赶紧先抢回自家灯笼，花 120 银元请木匠焊铁架',
          tags: ['资金-120', '保货无损', '精力-4'],
          effects: { silver: -120, stamina: -4, freshnessBoost: 6 }
        }
      ]
    },
    {
      id: 'ev_12_seed_roast_secret',
      title: '炒货老师傅指点「五香焦糖火候」',
      speaker: '村口王大妈',
      avatar: 'auntie',
      mood: 'happy',
      minDay: 2,
      maxDay: 22,
      desc: '退休供销社老师傅闻了闻你的瓜子袋：“火候差半分！加半勺八角冰糖水过铁锅，十步外就能勾住赶集人的魂！”',
      options: [
        {
          label: '虚心奉上 120 银元拜师茶水礼，连夜改炒新锅',
          tags: ['资金-120 精力-8', '营收+580', '口碑+9'],
          effects: { silver: 460, turnover: 580, rep: 9, stamina: -8 }
        },
        {
          label: '记下口诀等大集日再用，顺手送老师傅两袋瓜子',
          tags: ['口碑+6', '精力+4', '明日客流+15%'],
          effects: { rep: 6, stamina: 4, nextTrafficBonus: 0.15 }
        }
      ]
    },
    {
      id: 'ev_13_counterfeit_bill',
      title: '面生阔客递来两张可疑大票',
      speaker: '市管所老陈',
      avatar: 'chen',
      mood: 'stern',
      minDay: 4,
      maxDay: 24,
      desc: '赶集高峰忙得脚不沾地，一个戴墨镜的生面孔急着买走四盒花菇，催着你赶紧找零走人。',
      options: [
        {
          label: '宁慢勿错，掏出紫光手电仔细验清真伪再找零',
          tags: ['精力-5', '识破假票免损', '口碑+7'],
          effects: { silver: 260, turnover: 260, rep: 7, stamina: -5 }
        },
        {
          label: '没顾上细验直接收下换单，晚上对账发现亏了一张',
          tags: ['资金-240', '买个血泪教训', '精力+4'],
          effects: { silver: -240, stamina: 4 }
        }
      ]
    },
    {
      id: 'ev_14_village_loudspeaker',
      title: '大队部高音喇叭故障没人修',
      speaker: '老支书',
      avatar: 'chief',
      mood: 'worried',
      minDay: 3,
      maxDay: 20,
      desc: '全村通知三六九大集全靠大队部那只红喇叭，今早接线烧断，老支书急得直搓手。',
      options: [
        {
          label: '花 90 银元买电烙铁帮修好，顺便请广播顺口播条年货行讯',
          tags: ['资金-90', '口碑+11', '明日客流+25%'],
          effects: { silver: -90, rep: 11, conscience: 6, nextTrafficBonus: 0.25 }
        },
        {
          label: '借出自家手提小喇叭先给村部应急',
          tags: ['零花销', '口碑+7 良心+5'],
          effects: { rep: 7, conscience: 5 }
        }
      ]
    },
    {
      id: 'ev_15_lamb_soup_stall',
      title: '隔壁热气腾腾的羊汤棚子飘来香味',
      speaker: '村口王大妈',
      avatar: 'auntie',
      mood: 'happy',
      minDay: 2,
      maxDay: 24,
      desc: '寒风吹得手脚冰凉，嗓子也吆喝冒烟了。隔壁老马刚掀开奶白羊汤锅：“兄弟，来碗带饼热羊汤暖暖胃不？”',
      options: [
        {
          label: '掏 75 银元吃顿热乎羊汤加烤饼，再给帮工也带一碗',
          tags: ['资金-75', '精力+28', '口碑+4'],
          effects: { silver: -75, stamina: 28, rep: 4 }
        },
        {
          label: '啃两口自带凉馍咬牙接着守摊',
          tags: ['省钱', '资金+180', '精力-8'],
          effects: { silver: 180, turnover: 180, stamina: -8 }
        }
      ]
    },
    {
      id: 'ev_16_factory_welfare',
      title: '镇农机厂工会采购员工年礼',
      speaker: '喜宴总管',
      avatar: 'banquet',
      mood: 'excited',
      minDay: 6,
      maxDay: 23,
      desc: '农机厂工会主任来挑四十份员工年货，要求货真价实还要开手写盖章收据。',
      options: [
        {
          label: '连夜挑最好的腊肉和花菇打包成四十份精礼',
          tags: ['精力-16', '大单进账+1180', '口碑+10'],
          effects: { silver: 1180, turnover: 1180, rep: 10, stamina: -16, conscience: 5 }
        },
        {
          label: '按厂里预算只接二十份小单，留足体力备明日大集',
          tags: ['精力-6', '稳赚+540', '口碑+5'],
          effects: { silver: 540, turnover: 540, rep: 5, stamina: -6 }
        }
      ]
    },
    {
      id: 'ev_17_rain_sleet',
      title: '雨夹雪突袭 · 摊布压塌漏水',
      speaker: '货车司机老周',
      avatar: 'zhou',
      mood: 'worried',
      minDay: 5,
      maxDay: 22,
      desc: '冻雨夹雪砸得塑料布啪啪响，半箱干菌菇和糖炒瓜子眼看就要受潮报废！',
      options: [
        {
          label: '立买厚防雨油布+炭盆烘干，顺手把隔壁大娘的菜筐也遮上',
          tags: ['资金-150', '保鲜+16', '口碑+11 良心+8'],
          effects: { silver: -150, freshnessBoost: 16, rep: 11, conscience: 8, stamina: -6 }
        },
        {
          label: '赶紧收起干货提前打烊躲雨',
          tags: ['零花销', '精力+12', '少卖无损'],
          effects: { stamina: 12, freshnessBoost: 5 }
        }
      ]
    },
    {
      id: 'ev_18_short_video_crew',
      title: '返乡小伙拿手机拍「农村大集烟火气」',
      speaker: '返乡网红小美',
      avatar: 'influencer',
      mood: 'excited',
      minDay: 4,
      maxDay: 24,
      desc: '小美举着稳定器镜头对准你红彤彤的年货摊：“老板，能给我们外地网友介绍下你家柏枝腊肉怎么熏的不？”',
      options: [
        {
          label: '大方切一盘免费品尝，如实讲清柏枝慢熏十二道手艺',
          tags: ['资金-95', '爆火引流+740', '口碑+14'],
          effects: { silver: 645, turnover: 740, rep: 14, stamina: -6, nextTrafficBonus: 0.22 }
        },
        {
          label: '腼腆摆手继续埋头称货，踏实做好眼前老主顾',
          tags: ['精力+4', '口碑+4', '稳进+210'],
          effects: { silver: 210, turnover: 210, rep: 4, stamina: 4 }
        }
      ]
    },
    {
      id: 'ev_19_pig_slaughter_feast',
      title: '邻村杀年猪请全集摊主喝刨猪汤',
      speaker: '村口王大妈',
      avatar: 'auntie',
      mood: 'happy',
      minDay: 6,
      maxDay: 23,
      desc: '杀猪匠喊一嗓子，大铁锅血肠酸菜香飘半里地！去凑个热闹能结识一圈养猪大户和乡厨。',
      options: [
        {
          label: '提两坛高粱酒赴宴，结交十里八乡红白事乡厨',
          tags: ['资金-180', '精力+16', '口碑+10 下单+620'],
          effects: { silver: 440, turnover: 620, rep: 10, stamina: 16 }
        },
        {
          label: '婉谢美意留在集上守午市捡漏客',
          tags: ['精力-6', '资金+330'],
          effects: { silver: 330, turnover: 330, stamina: -6 }
        }
      ]
    },
    {
      id: 'ev_20_parking_jam',
      title: '赶集三轮车堵死镇口十字路',
      speaker: '市管所老陈',
      avatar: 'chen',
      mood: 'angry',
      minDay: 5,
      maxDay: 24,
      desc: '大集早高峰几十辆农用三轮顶牛堵成一锅粥，进不来出不去，耽误全集一上午生意！',
      options: [
        {
          label: '放下自己摊子先帮老陈疏导车流，清出一条单行道',
          tags: ['精力-12', '口碑+14 良心+9', '全集感恩+420'],
          effects: { silver: 420, turnover: 420, rep: 14, conscience: 9, stamina: -12 }
        },
        {
          label: '趁堵车人群下车溜达，拎筐沿路叫卖冻梨和瓜子',
          tags: ['精力-7', '流动爆卖+480'],
          effects: { silver: 480, turnover: 480, stamina: -7 }
        }
      ]
    },
    {
      id: 'ev_21_broker_dump_chicken',
      title: '外地活禽车坏在国道急甩货',
      speaker: '二道贩子胡三',
      avatar: 'broker',
      mood: 'surprised',
      minDay: 4,
      maxDay: 21,
      desc: '一辆拉散养土鸡的卡车爆胎修半天，怕耽误鲜度正按 50 银元一只白菜价清车！',
      options: [
        {
          label: '挑最精神的 4 只土鸡验明健康证后再收下',
          tags: ['资金-200', '入库4只鲜土鸡', '精力-6'],
          effects: { silver: -200, addGood: { id: 'chicken', qty: 4 }, stamina: -6 }
        },
        {
          label: '怕来路不明染病串栏，坚决不贪这口便宜',
          tags: ['口碑+5 良心+5', '稳保鲜度'],
          effects: { rep: 5, conscience: 5, freshnessBoost: 6 }
        }
      ]
    },
    {
      id: 'ev_22_wedding_rush_order',
      title: '新郎官接亲前夜急缺十二对大红灯笼',
      speaker: '喜宴总管',
      avatar: 'banquet',
      mood: 'worried',
      minDay: 6,
      maxDay: 24,
      desc: '明早六点迎亲，网购的灯笼卡在快递站没到！新郎官一家急得满头汗，愿出双倍价求你连夜凑齐。',
      options: [
        {
          label: '不发急难财，按平日价加点跑腿费连夜替他凑齐',
          tags: ['精力-12', '资金+520', '口碑+16 良心+14'],
          effects: { silver: 520, turnover: 520, rep: 16, conscience: 14, stamina: -12 }
        },
        {
          label: '亮出高价加急费，一口价 960 银元打包交付',
          tags: ['精力-10', '资金+960', '口碑-6 良心-10'],
          effects: { silver: 960, turnover: 960, rep: -6, conscience: -10, stamina: -10 }
        }
      ]
    },
    {
      id: 'ev_23_tofu_ice_craft',
      title: '老豆腐坊凌晨现出头锅老卤冻豆腐',
      speaker: '村口王大妈',
      avatar: 'auntie',
      mood: 'happy',
      minDay: 3,
      maxDay: 22,
      desc: '天没亮五点钟，王大妈喊你去抢头锅柴火盐卤冻豆腐：“晚半小时就被县城火锅店全拖走啦！”',
      options: [
        {
          label: '顶着寒星早起抢进 5 板头锅冻豆腐',
          tags: ['资金-135 精力-10', '入库5板冻豆腐'],
          effects: { silver: -135, stamina: -10, addGood: { id: 'tofu', qty: 5 } }
        },
        {
          label: '多睡一小时养足精神，等日出再稳稳开集',
          tags: ['精力+16', '稳妥养生'],
          effects: { stamina: 16 }
        }
      ]
    },
    {
      id: 'ev_24_kids_firecracker',
      title: '熊孩子往摊底丢小摔炮吓翻秤盘',
      speaker: '村口王大妈',
      avatar: 'auntie',
      mood: 'angry',
      minDay: 7,
      maxDay: 24,
      desc: '“啪！”一声脆响，两个调皮娃把摔炮扔进瓜子筐边，撒了一地瓜子，娃爹赶过来脸涨得通红。',
      options: [
        {
          label: '摆摆手让娃别怕，抓把瓜子哄笑化解，顺手叮嘱离火远点',
          tags: ['小损-45', '口碑+11 良心+8', '娃爹买了+360年货'],
          effects: { silver: 315, turnover: 360, rep: 11, conscience: 8 }
        },
        {
          label: '照价让娃爹赔 220 银元清扫与损耗费',
          tags: ['资金+220', '口碑-3'],
          effects: { silver: 220, rep: -3 }
        }
      ]
    },
    {
      id: 'ev_25_rural_coop_subsidy',
      title: '镇助农合作社发「返乡创业贴息券」',
      speaker: '老支书',
      avatar: 'chief',
      mood: 'happy',
      minDay: 8,
      maxDay: 22,
      desc: '镇里鼓励本乡青年把山里土特产卖出大山，只要口碑过关就能申领一笔助农摊位补贴！',
      options: [
        {
          label: '如实填报帮乡亲代销台账，申领正规助农补贴',
          tags: ['口碑>=50加倍', '资金+450~780', '口碑+6'],
          effects: { repScaledSilver: { base: 450, highRep: 50, bonus: 330 }, rep: 6, conscience: 6 }
        },
        {
          label: '把名额让给旁边刚起步的困难户老哥，自己图个敞亮',
          tags: ['良心+16', '口碑+16', '人脉大涨'],
          effects: { conscience: 16, rep: 16 }
        }
      ]
    },
    {
      id: 'ev_26_highway_fog',
      title: '高速大雾临时封道 · 服务区挤满返乡车',
      speaker: '返乡网红小美',
      avatar: 'influencer',
      mood: 'surprised',
      minDay: 9,
      maxDay: 24,
      desc: '一场团雾让上百辆返乡私家车滞留在高速口，车主们下车直喊饿又想顺手捎点家乡土特产！',
      options: [
        {
          label: '烧一壶免费热水送车主暖手，顺势推销年货礼盒',
          tags: ['资金-90 精力-12', '大卖+980', '口碑+12'],
          effects: { silver: 890, turnover: 980, rep: 12, stamina: -12, conscience: 6 }
        },
        {
          label: '趁滞留涨价三成叫卖高粱酒与腊肉',
          tags: ['精力-8', '大赚+1120', '口碑-10 良心-12'],
          effects: { silver: 1120, turnover: 1120, rep: -10, conscience: -12, stamina: -8 }
        }
      ]
    },
    {
      id: 'ev_27_wine_cellar_batch',
      title: '镇东头老酒坊开封五年陈酿窖坛',
      speaker: '酒坊老吴',
      avatar: 'chief',
      mood: 'excited',
      minDay: 8,
      maxDay: 23,
      desc: '泥封刚拍开，半条街都是粮食酱香！老吴看你为人实在，留了三坛纯粮高粱酒按老熟人价给你。',
      options: [
        {
          label: '果断掏 360 银元收下 3 坛陈酿（市价近 600）',
          tags: ['资金-360', '入库3坛高粱酒', '耐放高利'],
          effects: { silver: -360, addGood: { id: 'wine', qty: 3 } }
        },
        {
          label: '手头紧先替他拉一位城里大主顾，赚笔牵线佣金',
          tags: ['零本金', '资金+320', '口碑+4'],
          effects: { silver: 320, turnover: 320, rep: 4 }
        }
      ]
    },
    {
      id: 'ev_28_night_inventory_check',
      title: '腊月深更半夜清仓盘点',
      speaker: '母亲',
      avatar: 'mother',
      mood: 'worried',
      minDay: 6,
      maxDay: 23,
      desc: '夜里十一点母亲端来一碗热鸡蛋面：“别光顾着算账熬坏身子，货箱里几件生鲜再不翻检明早要串味！”',
      options: [
        {
          label: '吃碗热面早点歇息，把精力拉回巅峰再战明早大集',
          tags: ['精力+24', '良心+5', '神清气爽'],
          effects: { stamina: 24, conscience: 5 }
        },
        {
          label: '熬夜逐筐擦霜通风翻检，把满车货鲜度全拉上来',
          tags: ['精力-10', '全车鲜度+22', '减少损耗'],
          effects: { stamina: -10, freshnessBoost: 22 }
        }
      ]
    },
    {
      id: 'ev_29_competitor_poach',
      title: '隔壁新开大摊狂发传单抢客',
      speaker: '二道贩子胡三',
      avatar: 'broker',
      mood: 'scheming',
      minDay: 9,
      maxDay: 24,
      desc: '街对面拉起十米大横幅「全集最低价，买一送一」，瞬间把你摊前一半散客吸了过去！',
      options: [
        {
          label: '不打价格战，摆出试吃长桌靠真材实料把客拉回来',
          tags: ['资金-130 精力-8', '口碑+11', '营收+720'],
          effects: { silver: 590, turnover: 720, rep: 11, stamina: -8 }
        },
        {
          label: '也跟着挂出「清仓亏本甩」硬扛客流',
          tags: ['精力-12', '保销量+460', '口碑-3'],
          effects: { silver: 460, turnover: 460, rep: -3, stamina: -12 }
        }
      ]
    },
    {
      id: 'ev_30_clinic_cold_warning',
      title: '连日吹冷风嗓子哑到说不出话',
      speaker: '母亲',
      avatar: 'mother',
      mood: 'worried',
      minDay: 10,
      maxDay: 24,
      desc: '早晨起床头晕发沉，吆喝一声直咳嗽。镇卫生院大夫说再硬扛要烧成肺炎住院！',
      options: [
        {
          label: '花 140 银元抓副驱寒中药+买只扩音喇叭护嗓',
          tags: ['资金-140', '精力+30', '防进院停业'],
          effects: { silver: -140, stamina: 30 }
        },
        {
          label: '含两片润喉糖继续硬撑着站一天冷风',
          tags: ['省钱', '精力-14', '收入+260'],
          effects: { silver: 260, turnover: 260, stamina: -14 }
        }
      ]
    },
    {
      id: 'ev_31_little_year_kitchen_god',
      title: '小年祭灶糖瓜摊联名搭售',
      speaker: '村口王大妈',
      avatar: 'auntie',
      mood: 'happy',
      minDay: 14,
      maxDay: 22,
      desc: '卖灶糖和春联的老范提议和你拼摊联动：“买你家腊肉花菇送我一对春联，买我春联带你去你摊挑年货！”',
      options: [
        {
          label: '拍板联名！出 110 银元印红福贴，两家客流互导',
          tags: ['资金-110', '营收+820', '口碑+10'],
          effects: { silver: 710, turnover: 820, rep: 10, stamina: -6 }
        },
        {
          label: '各自经营互帮看摊，省心不折腾',
          tags: ['精力+6', '口碑+4', '营收+280'],
          effects: { silver: 280, turnover: 280, rep: 4, stamina: 6 }
        }
      ]
    },
    {
      id: 'ev_32_rich_returning_classmate',
      title: '在南方做外贸的老同学衣锦还乡',
      speaker: '返乡网红小美',
      avatar: 'influencer',
      mood: 'happy',
      minDay: 12,
      maxDay: 24,
      desc: '开着豪车回村的老同学一眼认出你，拍着你肩膀说：“走亲戚正愁买啥土特产，你给我配十套顶配年货大礼盒！”',
      options: [
        {
          label: '拿出压箱底精品花菇与陈酿，做足面子赚口碑大单',
          tags: ['精力-10', '营收+1280', '口碑+10'],
          effects: { silver: 1280, turnover: 1280, rep: 10, stamina: -10 }
        },
        {
          label: '按老同学友情价九折结账，还约好年后对接外地渠道',
          tags: ['营收+860', '口碑+14 良心+8'],
          effects: { silver: 860, turnover: 860, rep: 14, conscience: 8 }
        }
      ]
    },
    {
      id: 'ev_33_smoked_bacon_crisis',
      title: '邻村熏肉房起火 · 腊肉全镇告急',
      speaker: '货车司机老周',
      avatar: 'zhou',
      mood: 'surprised',
      minDay: 11,
      maxDay: 23,
      desc: '镇西熏肉作坊夜里火星窜顶停产整顿，全镇腊肉供应腰斩！不少贩子趁机哄抬三倍天价。',
      options: [
        {
          label: '只适度微涨保本利，优先供乡亲老主顾不断顿',
          tags: ['营收+680', '口碑+16 良心+14', '民心大振'],
          effects: { silver: 680, turnover: 680, rep: 16, conscience: 14 }
        },
        {
          label: '顺应紧俏行情直接挂出高价收割暴利',
          tags: ['营收+1240', '口碑-9 良心-12'],
          effects: { silver: 1240, turnover: 1240, rep: -9, conscience: -12 }
        }
      ]
    },
    {
      id: 'ev_34_new_year_eve_rush',
      title: '腊月廿八县城企业突击补发年货',
      speaker: '喜宴总管',
      avatar: 'banquet',
      mood: 'excited',
      minDay: 18,
      maxDay: 24,
      desc: '县建材市场临时决定给百名工人加发一袋年货，要求三小时内配齐送到，现款立结！',
      options: [
        {
          label: '雇两辆三轮加急装车冲刺，一口气啃下团购大单',
          tags: ['精力-18', '大单+1680', '口碑+10'],
          effects: { silver: 1680, turnover: 1680, rep: 10, stamina: -18 }
        },
        {
          label: '稳接一半配额保证不漏发不错发，余力留给除夕冲刺',
          tags: ['精力-8', '稳赚+840', '口碑+6'],
          effects: { silver: 840, turnover: 840, rep: 6, stamina: -8 }
        }
      ]
    }
  ];

  AIGCUtils.IndustryData = {
    GOODS: GOODS,
    SPOTS: SPOTS,
    TIERS: TIERS,
    UPGRADES: UPGRADES,
    LUNAR_LABELS: LUNAR_LABELS,
    RUMORS: RUMORS,
    BOSS_EXAMS: BOSS_EXAMS,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS,
    getDayMeta: getDayMeta
  };
})();
