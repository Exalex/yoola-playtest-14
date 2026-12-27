(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var THEME = {
    id: 'village-shop-90s',
    title: '村口小卖部：怀旧老板梦',
    skyTop: '#F8D594',
    skyMid: '#FDEAC1',
    skyBot: '#F4B872',
    retroGreen: '#1E4D3B',
    retroGreenDark: '#133327',
    retroGreenLight: '#2E6F56',
    brickRed: '#B84A39',
    festiveRed: '#D93829',
    sodaOrange: '#FF7A2F',
    warmCream: '#FFF8E7',
    paperCard: '#FFFDF5',
    cardBorder: '#D8B98A',
    woodDark: '#5A331E',
    woodMid: '#8A5230',
    goldBright: '#FFD447',
    goldDeep: '#D48806',
    priceUp: '#E03A2B',
    priceDown: '#1E9E63',
    inkDark: '#2D1C12',
    inkMuted: '#7A5B47'
  };

  var ART_SLOTS = {
    baseDir: 'res/art/',
    enabled: false,
    available: {
      'shop-tier-1': false,
      'shop-tier-2': false,
      'shop-tier-3': false,
      'shop-tier-4': false,
      'shop-tier-5': false,
      'item-latiao': false,
      'item-soda': false,
      'item-noodle': false,
      'item-cracker': false,
      'item-candy': false,
      'item-console': false,
      'avatar-stone': false,
      'avatar-grandpa': false,
      'avatar-grandma': false,
      'avatar-scammer': false,
      'avatar-rival': false,
      'avatar-wholesaler': false
    }
  };

  var ITEMS = [
    {
      id: 'latiao',
      artKey: 'item-latiao',
      name: '香辣大辣条',
      shortName: '辣条',
      tag: '课间硬通货',
      basePrice: 12,
      minPrice: 7,
      maxPrice: 44,
      decayRate: 8,
      color: '#E04826',
      bgTint: '#FFEBE4',
      codexLore: '五毛一包红油面筋，放学铃刚响就被校门口小孩抢空，攥在手心里辣得直哈气也要舔手指。',
      insiderTip: '门道：小学周五放学、放寒假前一天抄底囤满，隔天溢价稳翻倍。'
    },
    {
      id: 'soda',
      artKey: 'item-soda',
      name: '玻璃瓶汽水',
      shortName: '橘子汽水',
      tag: '押瓶冰镇水',
      basePrice: 18,
      minPrice: 10,
      maxPrice: 64,
      decayRate: 11,
      color: '#FF7A2F',
      bgTint: '#FFF1E0',
      codexLore: '厚绿玻璃瓶叮当撞响，撬开锯齿铁盖那声噗嗤最解馋；空瓶记得收两毛押金回退批发部。',
      insiderTip: '门道：寒潮降温跌到冰点价适合抄底，赶大集和大太阳天一口气全出。'
    },
    {
      id: 'noodle',
      artKey: 'item-noodle',
      name: '干脆面集卡',
      shortName: '干脆面',
      tag: '摇粉抽梁山卡',
      basePrice: 15,
      minPrice: 8,
      maxPrice: 54,
      decayRate: 6,
      color: '#D99B16',
      bgTint: '#FFF8DF',
      codexLore: '面饼捏碎倒调料粉摇匀，真正让全班疯狂的是袋底那张闪卡，连面都顾不上吃先拆卡。',
      insiderTip: '门道：小学考完期末试与寒假节点销量暴走，耐存放不易失鲜。'
    },
    {
      id: 'cracker',
      artKey: 'item-cracker',
      name: '摔炮小烟花',
      shortName: '摔炮烟花',
      tag: '腊月爆款王',
      basePrice: 32,
      minPrice: 18,
      maxPrice: 130,
      decayRate: 3,
      color: '#D93829',
      bgTint: '#FFE8E8',
      codexLore: '红纸小盒铺满锯末，抓一颗往水泥地一甩噼啪炸响，是腊月里孩子兜里最气派的家当。',
      insiderTip: '门道：第17天小年备货潮逢低狠囤，小年与除夕夜最高飙破3倍。'
    },
    {
      id: 'candy',
      artKey: 'item-candy',
      name: '大白兔奶糖',
      shortName: '大白兔糖',
      tag: '走亲体面礼',
      basePrice: 48,
      minPrice: 28,
      maxPrice: 170,
      decayRate: 4,
      color: '#2A6BB0',
      bgTint: '#E9F3FF',
      codexLore: '糯米纸入口即化，浓浓奶香黏在牙缝里；发工资和串亲戚提一袋大白兔倍儿有面子。',
      insiderTip: '门道：厂里发工资日、发年终奖日与腊月走亲礼盒刚需，稳健扛周期。'
    },
    {
      id: 'console',
      artKey: 'item-console',
      name: '复古掌机',
      shortName: '复古掌机',
      tag: '镇店压轴件',
      basePrice: 120,
      minPrice: 70,
      maxPrice: 430,
      decayRate: 1,
      color: '#5C5470',
      bgTint: '#EFEBF7',
      codexLore: '装两节五号电池就能亮起墨绿液晶屏，考满分的孩子和返乡大哥眼巴巴盯着的镇店之宝。',
      insiderTip: '门道：零鲜度损耗！发工资、放寒假、年终奖和除夕冲刺的核心利器。'
    }
  ];

  // 5 阶店铺肉眼可见跃升
  var TIERS = [
    {
      level: 1,
      artKey: 'shop-tier-1',
      name: '村口铁皮小亭',
      badge: '一阶小亭',
      minRevenue: 0,
      capacityBonus: 0,
      priceBonus: 1.00,
      freshProtect: 0,
      accent: '#3C7BA6',
      desc: '蓝白雨棚支起铁皮窗，两只玻璃罐敲响第一声收银叮当！'
    },
    {
      level: 2,
      artKey: 'shop-tier-2',
      name: '青砖怀旧小卖部',
      badge: '二阶老店',
      minRevenue: 1800,
      capacityBonus: 16,
      priceBonus: 1.06,
      freshProtect: 2,
      accent: '#B84A39',
      desc: '青砖红瓦配老冰柜，木牌匾挂起小红灯笼，老街坊天天串门！'
    },
    {
      level: 3,
      artKey: 'shop-tier-3',
      name: '村口便民副食店',
      badge: '三阶副食',
      minRevenue: 5800,
      capacityBonus: 34,
      priceBonus: 1.13,
      freshProtect: 4,
      accent: '#2E6F56',
      desc: '支起快递代收棚与煤炉热茶角，双排货架摆满零嘴成了村头客厅！'
    },
    {
      level: 4,
      artKey: 'shop-tier-4',
      name: '乡镇百货供销社',
      badge: '四阶供销',
      minRevenue: 14000,
      capacityBonus: 56,
      priceBonus: 1.21,
      freshProtect: 6,
      accent: '#1E4D3B',
      desc: '双开玻璃推拉门加红白复古灯箱，三角彩旗飘扬，十里八乡来办年货！'
    },
    {
      level: 5,
      artKey: 'shop-tier-5',
      name: '县城连锁大超市',
      badge: '五阶超市',
      minRevenue: 30000,
      capacityBonus: 86,
      priceBonus: 1.32,
      freshProtect: 8,
      accent: '#D48806',
      desc: '鎏金红韵拱门配跑马灯与全景灯火橱窗，从村口摊位逆袭县城大掌柜！'
    }
  ];

  var TOTAL_DAYS = 25;

  var DAYS = [
    { day: 1, label: '开张大吉', isFestival: false, weather: 'sunny', broadcast: '小店红火开张！辣条汽水行情看俏，快点下方一键全卖收第一桶金！', boost: { latiao: 1.48, soda: 1.42, noodle: 0.80, cracker: 0.78, candy: 0.84, console: 0.82 } },
    { day: 2, label: '寻常晴日', isFestival: false, weather: 'sunny', broadcast: '明日小学周五放学！辣条与干脆面现价低洼，赶紧囤货！', boost: { latiao: 0.75, noodle: 0.73, soda: 1.16, cracker: 0.88, candy: 1.04, console: 0.90 } },
    { day: 3, label: '小学周五放学', isFestival: true, weather: 'sunny', broadcast: '放学铃一响！全村娃涌进小卖部疯抢辣条与干脆面！', boost: { latiao: 1.98, noodle: 1.92, soda: 1.34, cracker: 0.92, candy: 0.96, console: 1.08 } },
    { day: 4, label: '周末备货日', isFestival: false, weather: 'cloudy', broadcast: '听说镇上厂子明天发工资，大白兔糖和复古掌机必涨！', boost: { candy: 0.72, console: 0.73, latiao: 0.94, soda: 0.85, noodle: 0.90, cracker: 0.84 } },
    { day: 5, label: '发工资·第一考', isFestival: true, isBoss: true, weather: 'sunny', broadcast: '厂里发饷啦！大白兔与掌机暴涨，今晚迎来首轮摊位费大考！', boost: { candy: 2.15, console: 2.10, soda: 1.28, latiao: 1.12, noodle: 1.05, cracker: 1.02 } },
    { day: 6, label: '村头唠嗑日', isFestival: false, weather: 'sunny', broadcast: '后天十里八乡赶大集，橘子汽水和辣条最解馋，逢低收进！', boost: { soda: 0.72, latiao: 0.77, candy: 0.94, console: 0.88, noodle: 1.18, cracker: 0.82 } },
    { day: 7, label: '大集前夜', isFestival: false, weather: 'cloudy', broadcast: '村口戏台和集市摊位搭好了，明天汽水准卖断货！', boost: { soda: 0.74, latiao: 0.79, noodle: 0.85, cracker: 0.76, candy: 0.90, console: 0.95 } },
    { day: 8, label: '十里八乡赶大集', isFestival: true, weather: 'sunny', broadcast: '赶大集人山人海！冰镇橘子汽水与香辣辣条卖爆全村！', boost: { soda: 2.30, latiao: 2.00, noodle: 1.42, candy: 1.35, cracker: 1.16, console: 1.12 } },
    { day: 9, label: '集后盘点日', isFestival: false, weather: 'cloudy', broadcast: '小学考完期末试了，后天放寒假！抄底干脆面与掌机！', boost: { latiao: 0.74, noodle: 0.71, console: 0.75, soda: 0.90, cracker: 0.85, candy: 0.92 } },
    { day: 10, label: '成绩单·第二考', isFestival: false, isBoss: true, weather: 'cloudy', broadcast: '镇上折扣超市卡货围剿！明日小学放寒假，挺过今晚迎暴涨！', boost: { console: 0.74, noodle: 0.77, latiao: 0.80, cracker: 0.82, soda: 0.88, candy: 1.06 } },
    { day: 11, label: '小学放寒假', isFestival: true, weather: 'sunny', broadcast: '寒假开始啦！辣条、干脆面、复古掌机三连暴涨全村抢疯！', boost: { latiao: 2.25, noodle: 2.35, console: 2.30, soda: 1.38, cracker: 1.30, candy: 1.16 } },
    { day: 12, label: '冬日暖阳', isFestival: false, weather: 'sunny', broadcast: '家家户户晒腊肉，批发部汽水和奶糖回落，小心赊账老赖！', boost: { soda: 0.73, candy: 0.77, cracker: 0.80, latiao: 0.96, noodle: 0.90, console: 0.88 } },
    { day: 13, label: '寒潮预警', isFestival: false, weather: 'snow', broadcast: '明日强寒潮来袭！干脆面和奶糖将成宅家刚需，汽水大跳水！', boost: { noodle: 0.74, candy: 0.75, soda: 0.68, cracker: 0.82, latiao: 0.95, console: 0.90 } },
    { day: 14, label: '寒潮暖心日', isFestival: false, weather: 'snow', broadcast: '北风呼呼吹！汽水跌到冰点可抄底，奶糖干脆面宅家热卖！', boost: { soda: 0.66, noodle: 1.80, candy: 1.78, latiao: 1.42, cracker: 1.06, console: 0.92 } },
    { day: 15, label: '冻雨断路·第三考', isFestival: true, isBoss: true, weather: 'snow', broadcast: '大雪封路进货难！考验鲜度与良心的第三考来临，或有贵人现身！', boost: { soda: 1.72, latiao: 1.58, candy: 1.66, cracker: 0.74, noodle: 1.30, console: 0.88 } },
    { day: 16, label: '村戏开锣日', isFestival: false, weather: 'sunny', broadcast: '晒谷场大戏开锣！看戏嗑零食带动辣条汽水双热卖！', boost: { latiao: 1.72, soda: 1.66, cracker: 0.75, noodle: 1.24, candy: 0.88, console: 0.85 } },
    { day: 17, label: '小年备货潮', isFestival: false, weather: 'cloudy', broadcast: '腊月二十三快到啦！摔炮烟花与大白兔奶糖处于底部快囤！', boost: { cracker: 0.71, candy: 0.75, latiao: 0.86, soda: 0.90, noodle: 0.85, console: 0.84 } },
    { day: 18, label: '贴窗花集市', isFestival: false, weather: 'sunny', broadcast: '家家扫尘贴窗花，年货渐热，摔炮奶糖价格开始起飞！', boost: { cracker: 1.38, candy: 1.45, soda: 1.10, latiao: 1.12, noodle: 0.82, console: 0.80 } },
    { day: 19, label: '小年前夜', isFestival: false, weather: 'snow', broadcast: '明天腊月二十三过小年！摔炮烟花要疯涨近三倍，最后上车！', boost: { cracker: 0.76, candy: 0.80, console: 0.79, latiao: 0.90, soda: 0.92, noodle: 0.88 } },
    { day: 20, label: '腊月小年·第四考', isFestival: true, isBoss: true, weather: 'festive', broadcast: '祭灶过小年！摔炮噼里啪啦飙升，今晚迎战年货大单生死考！', boost: { cracker: 2.85, candy: 2.22, latiao: 1.48, soda: 1.40, noodle: 1.32, console: 1.30 } },
    { day: 21, label: '返乡大巴潮', isFestival: false, weather: 'sunny', broadcast: '长途大巴一趟趟回村，明天发年终奖，掌机和奶糖必断货！', boost: { console: 0.73, candy: 0.75, cracker: 0.88, soda: 0.92, latiao: 0.94, noodle: 0.86 } },
    { day: 22, label: '发年终奖日', isFestival: true, weather: 'festive', broadcast: '返乡大哥揣着年终奖回村！复古掌机与大白兔礼盒全村脱销！', boost: { console: 2.85, candy: 2.42, soda: 1.48, latiao: 1.38, cracker: 1.44, noodle: 1.28 } },
    { day: 23, label: '冲刺备年货', isFestival: false, weather: 'snow', broadcast: '还有两天就除夕！最后一次全品类低价窗口，满仓梭哈迎大集！', boost: { cracker: 0.75, candy: 0.77, console: 0.80, soda: 0.78, latiao: 0.76, noodle: 0.76 } },
    { day: 24, label: '年货大集', isFestival: true, weather: 'festive', broadcast: '年货大集锣鼓喧天！全品类齐涨，记得留足王牌年货冲除夕！', boost: { latiao: 2.15, soda: 2.20, noodle: 2.05, cracker: 2.38, candy: 2.32, console: 2.15 } },
    { day: 25, label: '除夕夜·终局大考', isFestival: true, isBoss: true, weather: 'festive', broadcast: '爆竹声中迎除夕！赊账本温暖总清算，全仓清货定终身结局！', boost: { latiao: 2.40, soda: 2.45, noodle: 2.30, cracker: 3.30, candy: 3.00, console: 3.15 } }
  ];

  // 每 5 天高潮生死考（Day 5 / 10 / 15 / 20 / 25）
  var BOSS_EXAMS = {
    5: {
      day: 5,
      badge: '第一考 · 村口摊位核验',
      title: '首月摊位租与卫生抽查',
      npc: '村委会赵会计',
      avatarId: 'grandpa',
      emotion: 'urgent',
      desc: '“开张满五天啦！村委收第一期摊位水电费 260 币，另外镇上卫生员明天来查玻璃柜鲜度。”',
      optA: {
        label: '足额交租并连夜擦亮玻璃柜',
        sub: '稳妥过关，保住金字招牌',
        tags: ['资金-260', '精力-12', '口碑+8', '鲜度+18'],
        effect: { cash: -260, energy: -12, rep: 8, fresh: 18, conscience: 4 }
      },
      optB: {
        label: '凭街坊好评申请减半缓交',
        sub: '口碑≥60 时只交 130 币，否则扣口碑',
        tags: ['口碑检定≥60', '省资金', '看平时人缘'],
        effect: { special: 'exam_day5_rep' }
      }
    },
    10: {
      day: 10,
      badge: '第二考 · 同行围剿危机',
      title: '折扣超市截断县里批发通道',
      npc: '鸿运折扣超市马老板',
      avatarId: 'rival',
      emotion: 'scheming',
      desc: '“小本买卖还想跟我抢乡镇市场？县里三家大批发部我都包圆了，看你寒假前拿什么卖！”',
      optA: {
        label: '靠代收包裹与货车熟人破局',
        sub: '若曾建代收角则零成本逆转并大涨口碑！',
        tags: ['暗线联动', '口碑+10', '破解卡货'],
        effect: { special: 'exam_day10_service' }
      },
      optB: {
        label: '咬牙加价现款去邻县拉货',
        sub: '保住寒假货源但耗费资金与精力',
        tags: ['资金-380', '精力-18', '得6件掌机/面'],
        effect: { cash: -380, energy: -18, grantItems: [{ id: 'noodle', qty: 4 }, { id: 'console', qty: 2 }], rep: 4 }
      }
    },
    15: {
      day: 15,
      badge: '第三考 · 寒潮冻雨保供战',
      title: '大雪封路三日·全村鲜货紧缺',
      npc: '裹着棉大衣的村长',
      avatarId: 'grandpa',
      emotion: 'worried',
      desc: '“国道结了厚冰，拉菜车进不来！村里老人孩子都指望你这柜台，你打算按什么价出货？”',
      optA: {
        label: '坚持平价保供还送热姜茶',
        sub: '少收一时差价，换来十里八乡死忠口碑',
        tags: ['口碑+14', '良心+14', '精力-14', '明日起售价+10%'],
        effect: { rep: 14, conscience: 14, energy: -14, permBonus: 0.10, revenue: 320 }
      },
      optB: {
        label: '趁紧缺翻倍涨价狠收一波',
        sub: '立收大笔周转金，但街坊难免寒心',
        tags: ['资金+680', '营业额+680', '口碑-12', '良心-14'],
        effect: { cash: 680, revenue: 680, rep: -12, conscience: -14 }
      }
    },
    20: {
      day: 20,
      badge: '第四考 · 腊月小年大单冲刺',
      title: '镇棉纺厂急订百份小年慰问包',
      npc: '厂工会刘主任',
      avatarId: 'wholesaler',
      emotion: 'happy',
      desc: '“听说你家货正又讲究！今晚就要打包一百份糖果摔炮慰问包，干不干？干成直接结大单！”',
      optA: {
        label: '通宵挑拣鲜货高标准交单',
        sub: '耗费精力换取重磅营业额与口碑双丰收',
        tags: ['资金+1100', '营业额+1100', '精力-26', '口碑+10'],
        effect: { cash: 1100, revenue: 1100, energy: -26, rep: 10, conscience: 6 }
      },
      optB: {
        label: '稳妥只接半单留足精力冲除夕',
        sub: '轻松收单不熬夜，保持好状态',
        tags: ['资金+520', '营业额+520', '精力-8', '鲜度+10'],
        effect: { cash: 520, revenue: 520, energy: -8, fresh: 10, rep: 3 }
      }
    },
    25: {
      day: 25,
      badge: '第五考 · 除夕守岁终局清算',
      title: '万家灯火除夕夜·全年收官盘点',
      npc: '笑呵呵的老支书与乡亲们',
      avatarId: 'grandpa',
      emotion: 'warm',
      desc: '“鞭炮响起来喽！今晚既要清点泛黄赊账本，也是冲刺年度终局称号的最后时刻！”',
      optA: {
        label: '请全村娃吃糖·温暖亮账收官',
        sub: '消耗小笔资金办年终答谢，大幅拔高口碑良心',
        tags: ['资金-200', '口碑+12', '良心+12', '触发除夕总清算'],
        effect: { cash: -200, rep: 12, conscience: 12, special: 'exam_day25_settle' }
      },
      optB: {
        label: '加开守岁夜宵档再冲最后一波',
        sub: '榨干最后精力换取终局营业额冲刺',
        tags: ['资金+850', '营业额+850', '精力-15', '触发除夕总清算'],
        effect: { cash: 850, revenue: 850, energy: -15, special: 'exam_day25_settle' }
      }
    }
  };

  // 赊账本角色库（讲信用老乡 vs 滑头老赖，考验识人眼光）
  var CREDIT_CUSTOMERS = [
    {
      id: 'cr_wang',
      name: '隔壁王大爷',
      avatarId: 'grandpa',
      emotion: 'warm',
      honest: true,
      amount: 95,
      repayDays: 2,
      repayMult: 1.55,
      quote: '“小孙子发烧刚退想吃大白兔，我老花镜忘带没拿零钱，记账上后天卖完土鸡蛋一准双份还你！”',
      clue: '细看：王大爷常来买盐，从不拖欠一分，还总顺手帮你看门。',
      repayNote: '王大爷天蒙蒙亮提来一篮红壳土鸡蛋，连本带谢意还清账目，还拉来两位亲戚光顾！',
      repGain: 7,
      conscienceGain: 8
    },
    {
      id: 'cr_erlaizi',
      name: '村东二赖子',
      avatarId: 'scammer',
      emotion: 'scheming',
      honest: false,
      amount: 210,
      repayDays: 3,
      repayMult: 0,
      quote: '“掌柜的咱俩谁跟谁！先拿两盒摔炮一箱汽水，别往破本子上写啦，下个月我跑大车准还！”',
      clue: '细看：他眼神躲闪、催着别记账，昨天才在村口吹牛说刚输光零花钱。',
      defaultNote: '二赖子拖了三天躲去邻镇打牌，这笔赊账打了水漂，幸好没赊更多！',
      rejectRepGain: 5
    },
    {
      id: 'cr_teacher_li',
      name: '小学李老师',
      avatarId: 'grandma',
      emotion: 'warm',
      honest: true,
      amount: 140,
      repayDays: 2,
      repayMult: 1.60,
      quote: '“班里开元旦联欢会要发零食奖品，学校经费后天批下来，先记我个人名下，保证分文不少。”',
      clue: '细看：李老师手里拿着盖红章的班费申请单，一笔一划写下签名。',
      repayNote: '李老师如约结清货款，还表扬你家货鲜价实，全班家长都认准你这小卖部！',
      repGain: 9,
      conscienceGain: 7
    },
    {
      id: 'cr_liusan',
      name: '镇上混混刘三',
      avatarId: 'scammer',
      emotion: 'scheming',
      honest: false,
      amount: 290,
      repayDays: 2,
      repayMult: 0,
      quote: '“听说你这有复古掌机？先拿两台给兄弟撑场子，明儿我大哥从省城回来双倍给你结！”',
      clue: '细看：刘三连自己住村里哪条巷都支支吾吾，典型的空手套白狼话术。',
      defaultNote: '刘三拿了货人影都没了，问一圈全村人都说他早欠了镇上好几家铺子！',
      rejectRepGain: 6
    },
    {
      id: 'cr_zhangshen',
      name: '织毛衣张婶',
      avatarId: 'grandma',
      emotion: 'happy',
      honest: true,
      amount: 120,
      repayDays: 3,
      repayMult: 1.50,
      quote: '“闺女要出嫁，先赊几斤奶糖装喜糖盒，过三天结了毛衣加工费立马送来，决不亏待你！”',
      clue: '细看：张婶十里八乡出了名的手巧守信，还塞给你两双亲手织的厚棉袜。',
      repayNote: '张婶满面春风送来账款外加一大包喜糖，见人就夸你家掌柜讲义气！',
      repGain: 8,
      conscienceGain: 8
    },
    {
      id: 'cr_qianmazi',
      name: '吹牛钱麻子',
      avatarId: 'scammer',
      emotion: 'scheming',
      honest: false,
      amount: 240,
      repayDays: 3,
      repayMult: 0,
      quote: '“老弟格局打开！我刚谈成大买卖，先赊半箱年货请客，回头带你发大财！”',
      clue: '细看：袖口沾着麻将灰，连昨天五块钱烟钱都没给隔壁理发店结。',
      defaultNote: '钱麻子所谓的大买卖纯属吹牛，人躲在邻村亲戚家死活不接话！',
      rejectRepGain: 5
    },
    {
      id: 'cr_zhao',
      name: '修车老赵',
      avatarId: 'wholesaler',
      emotion: 'warm',
      honest: true,
      amount: 165,
      repayDays: 2,
      repayMult: 1.58,
      quote: '“今早进轮胎把零钱花光了，孩子闹着要干脆面和汽水，先记本上，后天修完拖拉机就还！”',
      clue: '细看：老赵满手黑机油却把签字按得端端正正，平时还免费帮你补三轮车胎。',
      repayNote: '老赵按时连本带利还钱，还顺手帮你加固了店门口的铁皮雨棚支架！',
      repGain: 8,
      conscienceGain: 9
    },
    {
      id: 'cr_stone_grandma',
      name: '小石头奶奶',
      avatarId: 'grandma',
      emotion: 'worried',
      honest: true,
      amount: 85,
      repayDays: 3,
      repayMult: 1.65,
      quote: '“邮局汇款单后天才能取，娃眼看期末考了个双百，想先赊包奶糖和辣条奖励他。”',
      clue: '细看：老人家揣着皱巴巴的汇款通知单，眼神满是朴实与疼爱。',
      repayNote: '奶奶取到汇款第一时间赶来双份致谢，还带了自家晒的地瓜干分给店里客人！',
      repGain: 10,
      conscienceGain: 12
    }
  ];

  // 32 个本作专属深度行业事件（≥ 30 硬红线，0 重复，真实 90 年代村口小卖部门道 + 四维权衡）
  var INDUSTRY_EVENTS = [
    {
      id: 'ev_01_bottle_deposit',
      category: '进货门道',
      title: '玻璃汽水瓶押金周转',
      npc: '拉汽水的张批发',
      avatarId: 'wholesaler',
      emotion: 'happy',
      desc: '“柜台后面攒了整整三筐空汽水瓶！按行规一个瓶子退两毛押金，或者直接折价抵鲜货！”',
      optA: { label: '折价换 5 瓶冰镇汽水', sub: '空瓶循环最划算', tags: ['橘子汽水+5', '鲜度+8'], effect: { grantItems: [{ id: 'soda', qty: 5 }], fresh: 8, recipe: 'bottle_cycle' } },
      optB: { label: '直接退押金落袋', sub: '立刻补足流动金', tags: ['资金+135', '精力-4'], effect: { cash: 135, revenue: 135, energy: -4 } }
    },
    {
      id: 'ev_02_school_bell',
      category: '节气行情',
      title: '小学提前十分钟放学',
      npc: '背着双肩包的班长',
      avatarId: 'stone',
      emotion: 'happy',
      desc: '“老师开会提前放学啦！全班都揣着零花钱往村口跑，谁先占住柜台谁就买得到辣条！”',
      optA: { label: '火速开双窗口分装抢卖', sub: '全店辣条与干脆面溢价大涨', tags: ['今日售价+28%', '精力-10', '口碑+4'], effect: { todayBonus: 0.28, energy: -10, rep: 4, recipe: 'school_rush' } },
      optB: { label: '摆张小板凳按序排队', sub: '不乱不挤赢得家长夸赞', tags: ['口碑+8', '良心+5', '资金+90'], effect: { rep: 8, conscience: 5, cash: 90, revenue: 90 } }
    },
    {
      id: 'ev_03_card_craze',
      category: '邻里人情',
      title: '金闪水浒卡引爆抽卡角',
      npc: '集齐107张卡的小胖',
      avatarId: 'stone',
      emotion: 'proud',
      desc: '“听说你家这批干脆面能拆出金闪及时雨卡！咱班男生把一周早饭钱都凑一块儿了！”',
      optA: { label: '挂红布设「换卡交换角」', sub: '干脆面今日单价飙升', tags: ['干脆面+60%', '口碑+6', '精力-6'], effect: { itemBoost: { id: 'noodle', mult: 1.6 }, rep: 6, energy: -6 } },
      optB: { label: '顺手收 4 包稀缺批次货', sub: '低成本补足爆品仓位', tags: ['干脆面+4', '资金-30'], effect: { grantItems: [{ id: 'noodle', qty: 4 }], cash: -30 } }
    },
    {
      id: 'ev_04_icebox_frost',
      category: '鲜度保卫',
      title: '老冰柜结霜嗡嗡响',
      npc: '爱捣鼓电器的表弟',
      avatarId: 'wholesaler',
      emotion: 'worried',
      desc: '“哥，你这二手老冰柜霜结了三指厚，再不除霜明天汽水和奶糖全得失鲜串味！”',
      optA: { label: '立刻断电除霜换密封条', sub: '永久减缓鲜货隔夜损耗', tags: ['资金-90', '精力-10', '鲜度拉满+25'], effect: { cash: -90, energy: -10, fresh: 25, permFreshBonus: 2, recipe: 'icebox_care' } },
      optB: { label: '先拿毛巾垫着明天再说', sub: '省钱省力但今晚鲜度掉得快', tags: ['鲜度-10', '省精力'], effect: { fresh: -10 } }
    },
    {
      id: 'ev_05_wholesaler_tail',
      category: '进货门道',
      title: '县批发部临期尾货甩卖',
      npc: '开农用三轮的张批发',
      avatarId: 'wholesaler',
      emotion: 'scheming',
      desc: '“车斗里剩八包快到保质期的辣条和奶糖，三折甩给你，卖不卖看你胆量！”',
      optA: { label: '拒收临期货·死守口碑底线', sub: '老乡吃进嘴里的绝不含糊', tags: ['口碑+9', '良心+10', '鲜度+6'], effect: { rep: 9, conscience: 10, fresh: 6 } },
      optB: { label: '便宜吃进标注特价当天清', sub: '明码标价薄利快销', tags: ['资金-60', '辣条+5', '鲜度-8', '良心+2'], effect: { cash: -60, grantItems: [{ id: 'latiao', qty: 5 }], fresh: -8, conscience: 2 } }
    },
    {
      id: 'ev_06_loudspeaker_fair',
      category: '节气行情',
      title: '村口大喇叭通知加演大戏',
      npc: '村委会广播员',
      avatarId: 'grandpa',
      emotion: 'happy',
      desc: '“各位乡亲注意啦！晒谷场今晚加演《花木兰》，十里八乡都会来占座嗑零食！”',
      optA: { label: '推小板车去戏台边摆夜摊', sub: '今明双日客流溢价大涨', tags: ['今日+22%', '明日+18%', '精力-14'], effect: { todayBonus: 0.22, nextDayBonus: 0.18, energy: -14 } },
      optB: { label: '借推车改装扩充店里货架', sub: '永久扩容货架不用熬夜', tags: ['货架+5格', '精力-6'], effect: { bonusCap: 5, energy: -6 } }
    },
    {
      id: 'ev_07_cassette_music',
      category: '邻里人情',
      title: '柜台修好双卡录音机',
      npc: '修电器的表弟',
      avatarId: 'stone',
      emotion: 'happy',
      desc: '“磁带一转，《爱拼才会赢》飘出半条街，路过赶集的乡亲都忍不住进来逛两圈！”',
      optA: { label: '放大声公循环金曲揽客', sub: '今日全品类溢价上涨', tags: ['今日售价+24%', '精力+6'], effect: { todayBonus: 0.24, energy: 6 } },
      optB: { label: '顺手把货架钉牢多加一层', sub: '永久增加货架格子', tags: ['货架+4格', '口碑+3'], effect: { bonusCap: 4, rep: 3 } }
    },
    {
      id: 'ev_08_payday_envelope',
      category: '节气行情',
      title: '镇棉纺厂提前透风发奖金',
      npc: '在厂里当班长的堂哥',
      avatarId: 'wholesaler',
      emotion: 'proud',
      desc: '“偷偷跟你说，明天车间多发一笔季度奖，好多人惦记买复古掌机和大白兔回家哄娃！”',
      optA: { label: '记下内幕锁定明日爆品', sub: '免费揭晓并锁定明日暴涨货', tags: ['明日内幕x3', '口碑+3'], effect: { revealBoom: true, rep: 3 } },
      optB: { label: '请堂哥喝汽水顺带借点周转', sub: '立刻充实流动金', tags: ['资金+180', '人情+'], effect: { cash: 180, rep: 2 } }
    },
    {
      id: 'ev_09_rain_shelter',
      category: '邻里人情',
      title: '突降阵雨放学娃没带伞',
      npc: '挤在雨棚下的小学生们',
      avatarId: 'stone',
      emotion: 'worried',
      desc: '“大雨下得太急了！五六个一年级娃娃躲在雨棚下直打哆嗦，鞋都湿透了！”',
      optA: { label: '烧壶热水借出六把红塑料伞', sub: '温暖全村家长的心', tags: ['资金-45', '精力-8', '口碑+11', '良心+12'], effect: { cash: -45, energy: -8, rep: 11, conscience: 12 } },
      optB: { label: '趁下雨高价卖一次性雨衣', sub: '立刻进账但家长嘀咕', tags: ['资金+160', '营业额+160', '口碑-6', '良心-8'], effect: { cash: 160, revenue: 160, rep: -6, conscience: -8 } }
    },
    {
      id: 'ev_10_fake_coin',
      category: '赊账辨伪',
      title: '外乡货郎递来一张可疑大钞',
      npc: '戴墨镜的陌生过路客',
      avatarId: 'scammer',
      emotion: 'scheming',
      desc: '“老板拿条奶糖和两盒摔炮，找我八十块零钱！我赶大巴车快点儿！”',
      optA: { label: '举到钨丝灯下摸水印细辨', sub: '识破做旧假钞免受损失', tags: ['避损+180', '口碑+5', '精力-5'], effect: { rep: 5, energy: -5, revenue: 80, cash: 80, recipe: 'credit_eye' } },
      optB: { label: '图快直接找零促成交易', sub: '稍有大意可能吃哑巴亏', tags: ['资金-140', '吃一堑长一智'], effect: { cash: -140, rep: -2 } }
    },
    {
      id: 'ev_11_grandpa_tea',
      category: '邻里人情',
      title: '村口大槐树下象棋局',
      npc: '摇蒲扇的隔壁王大爷',
      avatarId: 'grandpa',
      emotion: 'warm',
      desc: '“掌柜的，给咱棋摊添一壶茉莉花茶呗？老哥几个边下棋边帮你吆喝汽水！”',
      optA: { label: '免费续茶还摆盘试吃干脆面', sub: '老头们成了免费活招牌', tags: ['资金-30', '口碑+9', '精力+12'], effect: { cash: -30, rep: 9, energy: 12, conscience: 5 } },
      optB: { label: '忙着理货婉拒陪聊', sub: '专心整理货架保鲜', tags: ['鲜度+12', '精力+6'], effect: { fresh: 12, energy: 6 } }
    },
    {
      id: 'ev_12_parcel_corner',
      category: '同行博弈',
      title: '镇邮递员问能不能代放包裹',
      npc: '骑绿自行车的邮递员',
      avatarId: 'wholesaler',
      emotion: 'happy',
      desc: '“村里年轻人都在外打工，寄回来的包裹没人收！你这在村口最显眼，放你店里成不？”',
      optA: { label: '爽快答应免费代收登记', sub: '每天几十号乡亲进门顺手买货', tags: ['口碑+10', '良心+8', '精力-8', '永久售价+5%'], effect: { rep: 10, conscience: 8, energy: -8, permBonus: 0.05, recipe: 'parcel_hub' } },
      optB: { label: '每件收两块钱保管费', sub: '立收代管费但人情淡了', tags: ['资金+140', '营业额+140', '口碑-4'], effect: { cash: 140, revenue: 140, rep: -4 } }
    },
    {
      id: 'ev_13_cracker_damp',
      category: '鲜度保卫',
      title: '南风回潮摔炮怕受潮',
      npc: '经验老道的杂货铺老周',
      avatarId: 'wholesaler',
      emotion: 'worried',
      desc: '“今天空气潮得很！摔炮和干脆面要是不垫石灰包防潮，回头摔不响砸了招牌！”',
      optA: { label: '买生石灰包加垫木板架空', sub: '彻底防潮保住整仓鲜度', tags: ['资金-70', '鲜度+22', '精力-8'], effect: { cash: -70, fresh: 22, energy: -8, recipe: 'cold_stock' } },
      optB: { label: '赶紧降价甩出一批回笼资金', sub: '免受潮损但单价略低', tags: ['资金+150', '营业额+150', '鲜度-5'], effect: { cash: 150, revenue: 150, fresh: -5 } }
    },
    {
      id: 'ev_14_rival_spy',
      category: '同行博弈',
      title: '折扣超市店员来抄价签',
      npc: '拿着小本本的年轻店员',
      avatarId: 'rival',
      emotion: 'scheming',
      desc: '“啧，他在你货架前鬼鬼祟祟抄价格呢，显然是镇上马老板派来探底的！”',
      optA: { label: '大方递瓶汽水聊村里冷暖', sub: '用格局感化对方套出进货价', tags: ['口碑+8', '明日内幕x3', '资金-25'], effect: { rep: 8, revealBoom: true, cash: -25, conscience: 4 } },
      optB: { label: '立刻挂出「乡亲积分换糖」牌', sub: '主打人情黏性立稳客源', tags: ['今日售价+20%', '口碑+6', '精力-6'], effect: { todayBonus: 0.20, rep: 6, energy: -6 } }
    },
    {
      id: 'ev_15_village_wedding',
      category: '节气行情',
      title: '东头老陈家办喜事急缺喜糖',
      npc: '胸戴大红花的陈大伯',
      avatarId: 'grandpa',
      emotion: 'happy',
      desc: '“迎亲车队快进村了，喜糖算漏了三十份！你这儿的大白兔奶糖我全包了！”',
      optA: { label: '红纸现扎喜庆礼袋溢价出货', sub: '大白兔行情暴涨立赚喜钱', tags: ['奶糖+65%', '资金+220', '营业额+220'], effect: { itemBoost: { id: 'candy', mult: 1.65 }, cash: 220, revenue: 220, rep: 5 } },
      optB: { label: '按平价供货再贴两挂小摔炮', sub: '结下喜事善缘口碑飙升', tags: ['口碑+12', '良心+10', '资金+110'], effect: { rep: 12, conscience: 10, cash: 110, revenue: 110 } }
    },
    {
      id: 'ev_16_return_bus',
      category: '进货门道',
      title: '长途返乡大巴停靠村口',
      npc: '拎着编织袋的打工青年',
      avatarId: 'wholesaler',
      emotion: 'warm',
      desc: '“坐了一天一夜大巴终于看见村口那盏暖黄灯！老板，先把童年辣条和橘子汽水全给我来一套！”',
      optA: { label: '端出热姜汤配「乡愁大礼包」', sub: '返乡客豪气扫货营业额大涨', tags: ['资金+320', '营业额+320', '口碑+8', '精力-8'], effect: { cash: 320, revenue: 320, rep: 8, energy: -8, recipe: 'bus_watch' } },
      optB: { label: '拉住司机谈好长期停靠合作', sub: '以后返乡客下车就进你店', tags: ['永久售价+6%', '口碑+6', '资金-80'], effect: { permBonus: 0.06, rep: 6, cash: -80 } }
    },
    {
      id: 'ev_17_power_outage',
      category: '鲜度保卫',
      title: '村西变压器跳闸停电两小时',
      npc: '拎着电工包的张电工',
      avatarId: 'wholesaler',
      emotion: 'urgent',
      desc: '“线路过载跳闸了！店里黑灯瞎火的，冰柜也停了，得赶紧想个辙！”',
      optA: { label: '点起两盏马灯照常营业陪聊', sub: '烛光小卖部氛围暖哭乡亲', tags: ['口碑+10', '良心+6', '鲜度-5', '资金+140'], effect: { rep: 10, conscience: 6, fresh: -5, cash: 140, revenue: 140 } },
      optB: { label: '趁停电早点歇息养精蓄锐', sub: '好好睡一觉把精力拉满', tags: ['精力+30', '鲜度-4'], effect: { energy: 30, fresh: -4 } }
    },
    {
      id: 'ev_18_old_classmate',
      category: '进货门道',
      title: '供销社老同学串门带货',
      npc: '在县供销社跑业务的老周',
      avatarId: 'wholesaler',
      emotion: 'happy',
      desc: '“老同学越干越红火啊！后备箱给你带了几盒正牌摔炮和奶糖，还有县里明天的报价单。”',
      optA: { label: '收下紧俏年货补仓', sub: '白得 4 件高价值货品', tags: ['摔炮+2', '奶糖+2', '鲜度+6'], effect: { grantItems: [{ id: 'cracker', qty: 2 }, { id: 'candy', qty: 2 }], fresh: 6 } },
      optB: { label: '抄下明日暴涨内幕清单', sub: '直接锁定明日 3 倍暴涨品', tags: ['明日内幕x3', '精力+8'], effect: { revealBoom: true, energy: 8 } }
    },
    {
      id: 'ev_19_grandma_phone',
      category: '邻里人情',
      title: '孤寡老人借座机听外孙声音',
      npc: '拄着拐杖的赵奶奶',
      avatarId: 'grandma',
      emotion: 'warm',
      desc: '“小老板，帮奶奶按一下这串长途号，我就听听大孙子喊一声奶奶就行……”',
      optA: { label: '免费拨通还搬软凳倒热茶', sub: '老人笑得合不拢嘴，全村赞你厚道', tags: ['资金-15', '口碑+10', '良心+12', '精力+6'], effect: { cash: -15, rep: 10, conscience: 12, energy: 6 } },
      optB: { label: '按分钟照实收长途话费', sub: '不亏本但少了一分温情', tags: ['资金+35', '营业额+35', '良心-3'], effect: { cash: 35, revenue: 35, conscience: -3 } }
    },
    {
      id: 'ev_20_lion_dance',
      category: '节气行情',
      title: '庙会舞狮队登门采买摔炮',
      npc: '敲锣打鼓的舞狮队长',
      avatarId: 'grandpa',
      emotion: 'proud',
      desc: '“掌柜的，明天庙会开锣，给你家门头舞一圈采青，顺带批点最响的摔炮！”',
      optA: { label: '封个喜庆红包请狮队门口点睛', sub: '摔炮和奶糖今日狂涨', tags: ['资金-80', '摔炮+55%', '口碑+9'], effect: { cash: -80, itemBoost: { id: 'cracker', mult: 1.55 }, rep: 9 } },
      optB: { label: '直接现结大宗摔炮订单', sub: '稳收一笔丰厚营业额', tags: ['资金+290', '营业额+290', '精力-6'], effect: { cash: 290, revenue: 290, energy: -6 } }
    },
    {
      id: 'ev_21_console_repair',
      category: '进货门道',
      title: '回收两台接触不良复古掌机',
      npc: '赶集的二手家电贩子',
      avatarId: 'wholesaler',
      emotion: 'happy',
      desc: '“这两台掌机就是电池弹簧生锈了，擦擦就能亮屏！低价转给你，修好转手能卖高价！”',
      optA: { label: '花工夫擦铜片亲手修好上架', sub: '超低价入手镇店压轴件', tags: ['资金-110', '精力-12', '复古掌机+2'], effect: { cash: -110, energy: -12, grantItems: [{ id: 'console', qty: 2 }] } },
      optB: { label: '拆了按钮配件留作售后备件', sub: '口碑提升且省钱省力', tags: ['口碑+7', '良心+5', '资金+60'], effect: { rep: 7, conscience: 5, cash: 60 } }
    },
    {
      id: 'ev_22_snow_road',
      category: '节气行情',
      title: '鹅毛大雪封住进城班车',
      npc: '搓着手哈气的乡亲们',
      avatarId: 'grandma',
      emotion: 'worried',
      desc: '“进城班车停发啦！村里孩子老人想买点零嘴年货，全指望你这村口小卖部了！”',
      optA: { label: '热乎炉子上烤红薯免费暖手', sub: '客流倍增且全村记你情分', tags: ['今日售价+22%', '口碑+10', '良心+9', '精力-10'], effect: { todayBonus: 0.22, rep: 10, conscience: 9, energy: -10 } },
      optB: { label: '趁独门生意顺势提价四成', sub: '短期暴利但口碑受损', tags: ['今日售价+42%', '口碑-9', '良心-10'], effect: { todayBonus: 0.42, rep: -9, conscience: -10 } }
    },
    {
      id: 'ev_23_neighbor_transfer',
      category: '进货门道',
      title: '邻村李婶提前回娘家转货',
      npc: '拎着大包小包的李婶',
      avatarId: 'grandma',
      emotion: 'happy',
      desc: '“闺女叫我去城里过年，我那小摊关门早，剩五件紧俏零嘴按进价转给你！”',
      optA: { label: '爽快全盘吃进帮忙锁好门', sub: '超值补货还结交好邻居', tags: ['资金-85', '辣条+3', '奶糖+2', '口碑+5'], effect: { cash: -85, grantItems: [{ id: 'latiao', qty: 3 }, { id: 'candy', qty: 2 }], rep: 5 } },
      optB: { label: '帮她挂在柜台代卖抽一成', sub: '零本钱稳收代卖收益', tags: ['资金+185', '营业额+185', '口碑+4'], effect: { cash: 185, revenue: 185, rep: 4 } }
    },
    {
      id: 'ev_24_kids_barter',
      category: '邻里人情',
      title: '小孩拿一兜干核桃换辣条',
      npc: '脸蛋红扑扑的虎头娃',
      avatarId: 'stone',
      emotion: 'happy',
      desc: '“老板叔叔，我没带零钱，这是自家树上打的薄皮核桃，能换两包辣条和一包干脆面吗？”',
      optA: { label: '笑着收下核桃多送一颗奶糖', sub: '核桃摆柜台卖给返乡客反而大赚', tags: ['资金+130', '营业额+130', '口碑+8', '良心+8'], effect: { cash: 130, revenue: 130, rep: 8, conscience: 8 } },
      optB: { label: '告诉他等攒够零钱再来买', sub: '教孩子懂规矩，省心稳妥', tags: ['精力+8', '口碑+2'], effect: { energy: 8, rep: 2 } }
    },
    {
      id: 'ev_25_health_check',
      category: '鲜度保卫',
      title: '镇上市场巡查员突击抽检',
      npc: '戴红袖标的巡查员',
      avatarId: 'wholesaler',
      emotion: 'urgent',
      desc: '“抽查商品生产日期与货架整洁度！听说镇上好几家小摊都因为货不新鲜被贴条了。”',
      optA: { label: '亮出整洁进货台账迎检', sub: '鲜度≥75 获颁「放心示范店」奖牌！', tags: ['鲜度检定≥75', '口碑+12', '奖金+240'], effect: { special: 'event_health_check' } },
      optB: { label: '立刻整理下架旧货重擦柜台', sub: '耗些精力确保万无一失', tags: ['精力-15', '鲜度+18', '口碑+4'], effect: { energy: -15, fresh: 18, rep: 4 } }
    },
    {
      id: 'ev_26_night_delivery',
      category: '同行博弈',
      title: '行动不便的退伍老兵电话叫货',
      npc: '村尾的刘大爷',
      avatarId: 'grandpa',
      emotion: 'warm',
      desc: '“天黑路滑我腿脚不便，能不能帮捎两袋大白兔奶糖和一箱汽水？我多给跑腿费。”',
      optA: { label: '亲自骑三轮免费送到炕头', sub: '不收跑腿费，赢得全村敬重', tags: ['精力-14', '口碑+13', '良心+14', '资金+120'], effect: { energy: -14, rep: 13, conscience: 14, cash: 120, revenue: 120 } },
      optB: { label: '顺路让熟客捎过去收个原价', sub: '省下精力照样做成生意', tags: ['资金+110', '营业额+110', '口碑+4'], effect: { cash: 110, revenue: 110, rep: 4 } }
    },
    {
      id: 'ev_27_tired_nap',
      category: '邻里人情',
      title: '婶子端来一碗热腾腾饺子',
      npc: '热心肠的隔壁王婶',
      avatarId: 'grandma',
      emotion: 'warm',
      desc: '“看你从早忙到晚连口热饭都没顾上吃，快趁热吃碗白菜猪肉饺子歇歇腰！”',
      optA: { label: '安心吃饺子午休半个钟头', sub: '精力大幅恢复，满血再战', tags: ['精力+36', '良心+4'], effect: { energy: 36, conscience: 4 } },
      optB: { label: '回赠一袋奶糖边吃边守柜台', sub: '精力恢复且攒下好人缘', tags: ['精力+20', '口碑+7', '资金-25'], effect: { energy: 20, rep: 7, cash: -25 } }
    },
    {
      id: 'ev_28_lucky_money_kids',
      category: '节气行情',
      title: '压岁钱小孩团伙来扫货',
      npc: '兜里鼓囊囊的村口娃们',
      avatarId: 'stone',
      emotion: 'happy',
      desc: '“老板！我们刚领完姑姑给的压岁钱！把柜台最顶上那排摔炮和辣条全拿下来！”',
      optA: { label: '推出「寒假欢喜拼盘」高价卖', sub: '立收大笔压岁钱营业额', tags: ['资金+340', '营业额+340', '精力-8'], effect: { cash: 340, revenue: 340, energy: -8 } },
      optB: { label: '劝娃留一半给爸妈还送颗糖', sub: '家长听说后天天带亲戚来光顾', tags: ['口碑+12', '良心+12', '明日售价+25%'], effect: { rep: 12, conscience: 12, nextDayBonus: 0.25 } }
    },
    {
      id: 'ev_29_village_committee_box',
      category: '节气行情',
      title: '老支书采购五保户慰问年货',
      npc: '笑呵呵的老支书',
      avatarId: 'grandpa',
      emotion: 'proud',
      desc: '“村里给十户五保老人置办年货礼盒，大家一致推荐你家货真价实！”',
      optA: { label: '挑最鲜的货打九折保质交单', sub: '稳收礼盒款又树起村口金口碑', tags: ['资金+260', '营业额+260', '口碑+10', '良心+10'], effect: { cash: 260, revenue: 260, rep: 10, conscience: 10 } },
      optB: { label: '按标准价现结加贴大红福字', sub: '回款丰厚喜气洋洋', tags: ['资金+380', '营业额+380', '口碑+4'], effect: { cash: 380, revenue: 380, rep: 4 } }
    },
    {
      id: 'ev_30_soda_crates',
      category: '进货门道',
      title: '县汽水厂换新包装清老箱',
      npc: '厂里押车员小李',
      avatarId: 'wholesaler',
      emotion: 'happy',
      desc: '“下周换红标新瓶，车上剩六瓶经典绿瓶橘子汽水，口感一模一样，便宜让给你！”',
      optA: { label: '全收下来打「怀旧限定瓶」牌', sub: '补足汽水并拉高汽水行情', tags: ['资金-45', '橘子汽水+6', '汽水+35%'], effect: { cash: -45, grantItems: [{ id: 'soda', qty: 6 }], itemBoost: { id: 'soda', mult: 1.35 } } },
      optB: { label: '只要两瓶试喝省下流动金', sub: '零花销稳健拿货', tags: ['橘子汽水+2', '精力+8'], effect: { grantItems: [{ id: 'soda', qty: 2 }], energy: 8 } }
    },
    {
      id: 'ev_31_chalkboard_promo',
      category: '同行博弈',
      title: '小学美术老师帮你画黑板报',
      npc: '提着彩色粉笔的周老师',
      avatarId: 'grandma',
      emotion: 'happy',
      desc: '“门口小黑板字掉漆啦，我用红黄粉笔给你画个年画娃娃和今日特价榜吧！”',
      optA: { label: '写上「今日鲜货榜·童叟无欺」', sub: '路过客流大增，今明售价提升', tags: ['今日+18%', '口碑+8', '精力+6'], effect: { todayBonus: 0.18, rep: 8, energy: 6 } },
      optB: { label: '顺带开辟「寻物启事便民栏」', sub: '小卖部彻底变成村口信息站', tags: ['口碑+11', '良心+8', '货架+3格'], effect: { rep: 11, conscience: 8, bonusCap: 3 } }
    },
    {
      id: 'ev_32_newyear_eve_rush',
      category: '节气行情',
      title: '返乡大哥包车拉年货回娘家',
      npc: '穿皮夹克的返乡大哥',
      avatarId: 'wholesaler',
      emotion: 'proud',
      desc: '“城里超市排队太久，还是村口小卖部东西地道！掌柜的，把压轴礼盒装满我后备箱！”',
      optA: { label: '满箱打包配齐摔炮奶糖掌机', sub: '豪爽大单助推冲刺最高阶', tags: ['资金+480', '营业额+480', '精力-10'], effect: { cash: 480, revenue: 480, energy: -10, recipe: 'eve_sprint' } },
      optB: { label: '附赠一张手写拜年贺卡合影', sub: '帮你在镇上口口相传口碑暴涨', tags: ['资金+280', '营业额+280', '口碑+11', '今日+24%'], effect: { cash: 280, revenue: 280, rep: 11, todayBonus: 0.24 } }
    }
  ];

  // 8 条老掌柜经营秘方（跨局持久化解锁）
  var RECIPES_CODEX = [
    { id: 'school_rush', name: '放学钟声抢滩法', desc: '盯紧周五放学与寒假节点，提前一天抄底辣条和干脆面，钟声一响立刻全出。' },
    { id: 'credit_eye', name: '赊账本识人三看', desc: '看落笔、看街坊口碑、看催不催记账；真老乡双倍还情，滑头老赖当场识破。' },
    { id: 'cold_stock', name: '寒潮囤炮口诀', desc: '降温天抄底橘子汽水，腊月十七逢低囤满摔炮，小年与除夕一举翻三倍。' },
    { id: 'bottle_cycle', name: '玻璃瓶押金流转术', desc: '空汽水瓶绝不白扔，攒满三筐找批发部抵鲜货，白赚一层周转润头。' },
    { id: 'icebox_care', name: '老冰柜保鲜诀', desc: '勤除厚霜、垫木板防潮，保持鲜度≥80%，不仅零损耗还能拿示范店加价。' },
    { id: 'parcel_hub', name: '代收快递聚客法', desc: '免费代收包裹加一杯热茶，把村口小亭变成乡亲每天必来的村头客厅。' },
    { id: 'bus_watch', name: '返乡大巴盯梢术', desc: '腊月二十一盯紧村口长途车，备足复古掌机与大白兔，专接年终奖大单。' },
    { id: 'eve_sprint', name: '除夕清仓守岁法', desc: '年货大集留三成压轴货，除夕夜结合口碑与暗线加成全仓清货冲刺神话结局。' }
  ];

  function getItemById(id) {
    for (var i = 0; i < ITEMS.length; i++) {
      if (ITEMS[i].id === id) return ITEMS[i];
    }
    return ITEMS[0];
  }

  function getTierForRevenue(totalRev) {
    var cur = TIERS[0];
    for (var i = 0; i < TIERS.length; i++) {
      if (totalRev >= TIERS[i].minRevenue) cur = TIERS[i];
    }
    return cur;
  }

  function getNextTier(level) {
    for (var i = 0; i < TIERS.length; i++) {
      if (TIERS[i].level === level + 1) return TIERS[i];
    }
    return null;
  }

  AIGCUtils.IndustryData = {
    THEME: THEME,
    ART_SLOTS: ART_SLOTS,
    ITEMS: ITEMS,
    TIERS: TIERS,
    TOTAL_DAYS: TOTAL_DAYS,
    DAYS: DAYS,
    BOSS_EXAMS: BOSS_EXAMS,
    CREDIT_CUSTOMERS: CREDIT_CUSTOMERS,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS,
    RECIPES_CODEX: RECIPES_CODEX,
    getItemById: getItemById,
    getTierForRevenue: getTierForRevenue,
    getNextTier: getNextTier
  };
})();
