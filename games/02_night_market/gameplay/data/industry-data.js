/* Night Market Industry Data: 8 Goods, 3 Spots, 12 Trends, 5 Tiers, 32 Authentic Events, 16 Codex Entries */
(function () {
  var NM = window.NM = window.NM || {};
  NM.DATA = NM.DATA || {};

  NM.DATA.TIERS = [
    {
      tier: 1,
      name: '折叠铁板三轮车',
      shortName: '铁板三轮车',
      desc: '街角烟火起步，轻装快周转',
      threshold: 0,
      capacity: 24,
      speedBonus: 1.0,
      priceBonus: 1.0,
      badgeColor: '#FF8A3D',
      artKey: 'stall_tier_1'
    },
    {
      tier: 2,
      name: '国潮灯笼网红摊',
      shortName: '灯笼网红摊',
      desc: '双炉爆香霓虹招牌，排队人气涨',
      threshold: 3500,
      capacity: 36,
      speedBonus: 1.25,
      priceBonus: 1.12,
      badgeColor: '#FF4F8B',
      artKey: 'stall_tier_2'
    },
    {
      tier: 3,
      name: '霓虹餐车星光档',
      shortName: '星光餐车档',
      desc: '复古改装餐车配音响，回头客稳增',
      threshold: 12000,
      capacity: 50,
      speedBonus: 1.5,
      priceBonus: 1.24,
      badgeColor: '#2CE8F5',
      artKey: 'stall_tier_3'
    },
    {
      tier: 4,
      name: '双层集装箱潮玩市集',
      shortName: '集装箱市集',
      desc: '天台串灯打卡地标，单价客流双飞',
      threshold: 32000,
      capacity: 68,
      speedBonus: 1.78,
      priceBonus: 1.38,
      badgeColor: '#B56BFF',
      artKey: 'stall_tier_4'
    },
    {
      tier: 5,
      name: '不夜城黄金步行街',
      shortName: '黄金步行街',
      desc: '整条霓虹步行街总掌柜，灯火不夜',
      threshold: 75000,
      capacity: 92,
      speedBonus: 2.15,
      priceBonus: 1.55,
      badgeColor: '#FFD166',
      artKey: 'stall_tier_5'
    }
  ];

  NM.DATA.GOODS = [
    {
      id: 'sausage',
      name: '烤淀粉肠',
      shortName: '淀粉肠',
      baseCost: 10,
      baseSell: 22,
      perishable: true,
      fadSensitive: false,
      tag: '鲜货走量',
      tip: '刚需硬通货，鲜货隔夜折损一半',
      color: '#FF6B2C',
      artKey: 'item_sausage'
    },
    {
      id: 'warmer',
      name: '暖宝宝贴',
      shortName: '暖宝宝',
      baseCost: 14,
      baseSell: 29,
      perishable: false,
      fadSensitive: false,
      tag: '寒流爆单',
      tip: '寒流骤降时单价直冲3.5倍',
      color: '#FF7E5F',
      artKey: 'item_warmer'
    },
    {
      id: 'raincoat',
      name: '加厚雨衣',
      shortName: '透明雨衣',
      baseCost: 12,
      baseSell: 25,
      perishable: false,
      fadSensitive: false,
      tag: '暴雨×5',
      tip: '晴天滞销，暴雨夜翻5倍抢空',
      color: '#4DA6FF',
      artKey: 'item_raincoat'
    },
    {
      id: 'bobo',
      name: '发光波波球',
      shortName: '波波球',
      baseCost: 22,
      baseSell: 48,
      perishable: false,
      fadSensitive: true,
      tag: '网红风口',
      tip: '演唱会与浪漫夜翻番，过气易压货',
      color: '#FF4FD8',
      artKey: 'item_bobo'
    },
    {
      id: 'lemon',
      name: '手打柠檬茶',
      shortName: '柠檬茶',
      baseCost: 25,
      baseSell: 56,
      perishable: true,
      fadSensitive: false,
      tag: '鲜榨解暑',
      tip: '暴打香水柠檬，夏夜利润极厚',
      color: '#2EE59D',
      artKey: 'item_lemon'
    },
    {
      id: 'case',
      name: '创意手机壳',
      shortName: '手机壳',
      baseCost: 34,
      baseSell: 74,
      perishable: false,
      fadSensitive: true,
      tag: '校园热宠',
      tip: '大学城溢价高，须防款式3夜过气',
      color: '#2CE8F5',
      artKey: 'item_case'
    },
    {
      id: 'blindbox',
      name: '潮玩盲盒',
      shortName: '潮玩盒',
      baseCost: 62,
      baseSell: 138,
      perishable: false,
      fadSensitive: true,
      tag: '高客单王',
      tip: '漫展步行街暴利，退潮期易砸手里',
      color: '#FFD166',
      artKey: 'item_blindbox'
    },
    {
      id: 'cane',
      name: '热甘蔗马蹄汁',
      shortName: '热甘蔗汁',
      baseCost: 18,
      baseSell: 42,
      perishable: true,
      fadSensitive: false,
      tag: '口碑招牌',
      tip: '现榨热饮自带回头客，每晚稳涨口碑',
      color: '#A7E84C',
      artKey: 'item_cane'
    }
  ];

  NM.DATA.SPOTS = [
    {
      id: 'subway',
      name: '地铁口流动位',
      shortName: '地铁口',
      rent: 35,
      energyCost: 18,
      traffic: 1.08,
      desc: '摊费低 · 需随时转场略费精力',
      boostGoods: ['sausage', 'warmer', 'raincoat'],
      boostMul: 1.24,
      color: '#2CE8F5'
    },
    {
      id: 'campus',
      name: '大学城后街',
      shortName: '大学城',
      rent: 85,
      energyCost: 14,
      traffic: 1.4,
      desc: '学生扎堆 · 饮品手机壳复购旺',
      boostGoods: ['lemon', 'case', 'sausage', 'cane'],
      boostMul: 1.3,
      color: '#2EE59D'
    },
    {
      id: 'riverside',
      name: '步行街C位',
      shortName: '步行街',
      rent: 170,
      energyCost: 11,
      traffic: 1.82,
      desc: '黄金C位 · 波波球潮玩暴涨',
      boostGoods: ['bobo', 'blindbox', 'lemon', 'cane'],
      boostMul: 1.4,
      color: '#FFD166'
    }
  ];

  NM.DATA.TRENDS = [
    {
      id: 'cold_snap',
      title: '突降强寒流',
      weather: 'snow',
      weatherLabel: '寒潮降温',
      tip: '全城骤降12度！暖宝宝×3.5、烤肠与热甘蔗汁卖爆',
      hotGoods: { warmer: 3.5, sausage: 2.2, cane: 2.3 },
      coolGoods: { lemon: 0.65 },
      trafficMul: 1.12,
      badgeColor: '#38D9FF'
    },
    {
      id: 'concert_out',
      title: '顶流演唱会散场',
      weather: 'spotlight',
      weatherLabel: '星夜热浪',
      tip: '三万歌迷涌出体育馆！发光波波球与淀粉肠被抢空',
      hotGoods: { bobo: 3.2, sausage: 2.5, lemon: 2.4 },
      coolGoods: { raincoat: 0.7 },
      trafficMul: 1.48,
      badgeColor: '#FF4F8B'
    },
    {
      id: 'rainstorm_surge',
      title: '突袭暴雨夜',
      weather: 'rain',
      weatherLabel: '暴雨倾盆',
      tip: '全城骤降大雨！透明雨衣直冲5倍价，热甘蔗汁救场',
      hotGoods: { raincoat: 5.0, cane: 2.4, warmer: 2.0 },
      coolGoods: { bobo: 0.6, case: 0.75 },
      trafficMul: 1.05,
      badgeColor: '#4DA6FF'
    },
    {
      id: 'qixi_night',
      title: '七夕江畔浪漫夜',
      weather: 'hearts',
      weatherLabel: '星河微风',
      tip: '情侣打卡步行街！发光波波球与潮玩盲盒翻番热卖',
      hotGoods: { bobo: 3.3, blindbox: 2.6 },
      coolGoods: { warmer: 0.7, raincoat: 0.75 },
      trafficMul: 1.42,
      badgeColor: '#FF69B4'
    },
    {
      id: 'market_day',
      title: '街道合规市集日',
      weather: 'lantern',
      weatherLabel: '华灯初上',
      tip: '官方夜经济文化节！全品类走俏且免除一半摊位费',
      hotGoods: { sausage: 2.5, case: 2.6, cane: 2.5 },
      coolGoods: {},
      rentDiscount: 0.5,
      trafficMul: 1.38,
      badgeColor: '#FFD166'
    },
    {
      id: 'campus_open',
      title: '高校迎新狂欢夜',
      weather: 'clear',
      weatherLabel: '秋高气爽',
      tip: '新生结伴逛后街！创意手机壳与手打柠檬茶断货',
      hotGoods: { case: 3.1, lemon: 2.5, sausage: 2.1 },
      coolGoods: { raincoat: 0.75 },
      trafficMul: 1.32,
      badgeColor: '#2EE59D'
    },
    {
      id: 'anime_expo',
      title: '二次元漫展散场',
      weather: 'spotlight',
      weatherLabel: '霓虹星夜',
      tip: '同好夜游一条街！潮玩盲盒直冲3.4倍，手机壳跟涨',
      hotGoods: { blindbox: 3.4, case: 2.6, bobo: 2.2 },
      coolGoods: {},
      trafficMul: 1.36,
      badgeColor: '#B56BFF'
    },
    {
      id: 'hot_summer',
      title: '桑拿闷热夏夜',
      weather: 'clear',
      weatherLabel: '晴热无风',
      tip: '夜宵解暑刚需！手打柠檬茶×3.3，烤淀粉肠排队爆单',
      hotGoods: { lemon: 3.3, sausage: 2.4 },
      coolGoods: { warmer: 0.6, cane: 0.8 },
      trafficMul: 1.28,
      badgeColor: '#FF9F2C'
    },
    {
      id: 'drizzle_cool',
      title: '连绵夜雨降温',
      weather: 'rain',
      weatherLabel: '细雨微凉',
      tip: '湿冷夜雨不断！透明雨衣×3.4、暖宝宝与热甘蔗汁吃香',
      hotGoods: { raincoat: 3.4, warmer: 2.9, cane: 2.4 },
      coolGoods: { lemon: 0.72 },
      trafficMul: 1.0,
      badgeColor: '#66A3FF'
    },
    {
      id: 'kol_festival',
      title: '同城探店美食节',
      weather: 'lantern',
      weatherLabel: '烟火满街',
      tip: '全城达人扫街打卡！烤肠、热甘蔗汁与潮玩盲盒大热',
      hotGoods: { sausage: 3.0, blindbox: 2.8, cane: 2.6 },
      coolGoods: {},
      trafficMul: 1.44,
      badgeColor: '#FF6B2C'
    },
    {
      id: 'weekend_girls',
      title: '周末闺蜜扫街夜',
      weather: 'hearts',
      weatherLabel: '晚风怡人',
      tip: '闺蜜团拼单狂欢！波波球、手机壳与柠檬茶供不应求',
      hotGoods: { bobo: 3.0, case: 2.8, lemon: 2.3 },
      coolGoods: { raincoat: 0.75 },
      trafficMul: 1.34,
      badgeColor: '#FF5AA5'
    },
    {
      id: 'newyear_fireworks',
      title: '跨年烟火不夜城',
      weather: 'lantern',
      weatherLabel: '璀璨烟火',
      tip: '全城人潮涌向步行街！全线爆品飙升，终局冲刺大行情',
      hotGoods: { bobo: 3.6, blindbox: 3.5, sausage: 2.8, cane: 2.8, warmer: 2.6 },
      coolGoods: {},
      trafficMul: 1.65,
      badgeColor: '#FFD166'
    }
  ];

  /* 32个本作专属都市夜市行业事件（真实行话 + 四维权衡 + 实质分化选项） */
  NM.DATA.INDUSTRY_EVENTS = [
    {
      id: 'ind_01_wholesale_tail',
      title: '批发城尾货捡漏',
      speaker: '老批发行陈叔',
      avatarId: 'vendor',
      emotion: 'excited',
      tag: '供应链门道',
      desc: '义乌发来的20盒潮流盲盒外箱略压痕，内袋全新，陈叔问你要不要半价截胡？',
      choices: [
        {
          label: '当场验收吃下8盒尾货',
          preview: '资金-240 | 盲盒+8 | 精力-4',
          effect: { silver: -240, addItem: { id: 'blindbox', qty: 8 }, energy: -4, toast: '捡漏8盒正版盲盒，成本直接腰斩！' }
        },
        {
          label: '只挑品相最完美的3盒',
          preview: '资金-110 | 盲盒+3 | 口碑+4',
          effect: { silver: -110, addItem: { id: 'blindbox', qty: 3 }, rep: 4, toast: '宁缺毋滥，顾客夸你选品讲究！' }
        }
      ]
    },
    {
      id: 'ind_02_fad_crash',
      title: '网红爆品3天过气危机',
      speaker: '隔壁饰品摊老周',
      avatarId: 'vendor',
      emotion: 'worried',
      tag: '行情排雷',
      desc: '短视频同款热潮退得太快，满街都在甩卖同款手机壳，你手里货怕砸手里。',
      choices: [
        {
          label: '搭烤肠搞「买一送贴纸」组合清货',
          preview: '库存变现 | 口碑+6 | 精力-6',
          effect: { clearFadAt: 0.92, rep: 6, energy: -6, toast: '组合打法妙解过气货，老客纷纷买单！' }
        },
        {
          label: '直接6折大甩卖快速回笼银元',
          preview: '快速回血 | 精力+4',
          effect: { clearFadAt: 0.65, energy: 4, toast: '断臂止损保住流动资金，绝不死扛过气货！' }
        }
      ]
    },
    {
      id: 'ind_03_sausage_meat',
      title: '淀粉肠真肉含量风波',
      speaker: '好奇食客',
      avatarId: 'foodie',
      emotion: 'worried',
      tag: '食安口碑',
      desc: '同城热议淀粉肠配料表，几个顾客举着手机问你家肠是不是正规大厂鸡肉肠？',
      choices: [
        {
          label: '当场亮出进货质检单并免费试吃',
          preview: '口碑+12 | 良心+8 | 资金-45',
          effect: { silver: -45, rep: 12, conscience: 8, priceBoost: 1.18, toast: '亮单试吃圈粉无数，整晚单价涨18%！' }
        },
        {
          label: '改推无添加热甘蔗汁转移焦点',
          preview: '口碑+5 | 甘蔗汁+4',
          effect: { rep: 5, addItem: { id: 'cane', qty: 4 }, toast: '顺势打出健康热饮招牌，化解质疑！' }
        }
      ]
    },
    {
      id: 'ind_04_rain_ethics',
      title: '突降阵雨的雨衣定价',
      speaker: '被淋湿的上班族',
      avatarId: 'foodie',
      emotion: 'worried',
      tag: '商业伦理',
      desc: '大雨突袭，对面摊主把12块成本的雨衣喊到80银元，顾客跑到你摊前问价。',
      choices: [
        {
          label: '平价微利救急，顺带送张热饮券',
          preview: '口碑+14 | 良心+12 | 资金+180',
          effect: { silver: 180, rev: 180, rep: 14, conscience: 12, toast: '雪中送炭赢尽人心，微信群里全在夸你！' }
        },
        {
          label: '随行就市高溢价出货',
          preview: '资金+420 | 口碑-10 | 良心-12',
          effect: { silver: 420, rev: 420, rep: -10, conscience: -12, toast: '一口气入账420银元，但路人吐槽太狠！' }
        }
      ]
    },
    {
      id: 'ind_05_rival_dump',
      title: '同行隔壁五折砸盘',
      speaker: '新来摊主阿豪',
      avatarId: 'vendor',
      emotion: 'angry',
      tag: '摊位商战',
      desc: '隔壁新支起一模一样的烤肠摊，大喇叭喊着「半价亏本交朋友」抢走一半排队！',
      choices: [
        {
          label: '秘制干碟撒料+外脆里嫩现烤迎战',
          preview: '口碑+10 | 成交价+22% | 精力-8',
          effect: { rep: 10, energy: -8, priceBoost: 1.22, speedBoost: 1.25, toast: '拼手艺不拼低价，吃过一口的都排回来了！' }
        },
        {
          label: '主动串门提议错位经营各卖各的爆品',
          preview: '口碑+8 | 良心+6 | 精力-3',
          effect: { rep: 8, conscience: 6, energy: -3, speedBoost: 1.15, toast: '化敌为友错开品类，整条街氛围更好了！' }
        }
      ]
    },
    {
      id: 'ind_06_power_trip',
      title: '夜市配电箱突然跳闸',
      speaker: '夜市电工师傅',
      avatarId: 'inspector',
      emotion: 'worried',
      tag: '现场应急',
      desc: '高峰期整排霓虹灯瞬间熄灭，客流开始往别处散，抢修还得二十分钟。',
      choices: [
        {
          label: '掏出备用户外电源点亮复古氛围灯',
          preview: '资金-70 | 口碑+11 | 客流×1.6',
          effect: { silver: -70, rep: 11, speedBoost: 1.6, priceBoost: 1.15, toast: '全场独你一家亮灯，反成最火打卡点！' }
        },
        {
          label: '借手机手电筒慢工出细活顺便歇会儿',
          preview: '精力+12 | 资金+90',
          effect: { energy: 12, silver: 90, rev: 90, toast: '趁黑喘口气回满状态，老客依旧捧场！' }
        }
      ]
    },
    {
      id: 'ind_07_c_spot_bid',
      title: '步行街拐角C位临时竞价',
      speaker: '市集招商老梁',
      avatarId: 'inspector',
      emotion: 'happy',
      tag: '点位博弈',
      desc: '主街入口黄金拐角原摊主请假一晚，老梁问你愿不愿加价拿下今晚C位？',
      choices: [
        {
          label: '拍板加价拿下黄金拐角C位',
          preview: '资金-140 | 客流×1.8 | 价+25%',
          effect: { silver: -140, speedBoost: 1.8, priceBoost: 1.25, toast: '黄金拐角曝光拉满，收银声停不下来！' }
        },
        {
          label: '守住原摊位省下固定成本',
          preview: '口碑+4 | 精力+6',
          effect: { rep: 4, energy: 6, toast: '稳扎稳打守住老客群，心里踏实！' }
        }
      ]
    },
    {
      id: 'ind_08_fake_receipt',
      title: '未到账截图逃单纠纷',
      speaker: '匆忙离开的青年',
      avatarId: 'foodie',
      emotion: 'angry',
      tag: '收银防坑',
      desc: '高峰忙得脚不沾地，有人晃了下旧付款截图拿走两盒潮玩就往人群里钻！',
      choices: [
        {
          label: '开启语音收款播报并礼貌追回货款',
          preview: '资金+180 | 精力-6 | 排雷成功',
          effect: { silver: 180, rev: 180, energy: -6, rep: 3, toast: '装上到账语音播报，成功追回180银元！' }
        },
        {
          label: '不耽误排队大客流，花钱买个教训',
          preview: '客流×1.35 | 精力+4',
          effect: { speedBoost: 1.35, energy: 4, toast: '顾大局保住黄金10分钟，后面赚回来！' }
        }
      ]
    },
    {
      id: 'ind_09_lemon_water',
      title: '香水柠檬供货商缺斤少两',
      speaker: '果蔬车配送员',
      avatarId: 'vendor',
      emotion: 'worried',
      tag: '品控底线',
      desc: '今晚送来的香水柠檬半箱发蔫，配送员压低声音说「加点香精冰块顾客喝不出」。',
      choices: [
        {
          label: '当场拒收烂果，高价现买新鲜青柠',
          preview: '资金-95 | 口碑+13 | 良心+10',
          effect: { silver: -95, rep: 13, conscience: 10, priceBoost: 1.15, toast: '真材实料一口喝得出，柠檬茶回头客暴涨！' }
        },
        {
          label: '挑出勉强能用的凑合撑过今晚',
          preview: '资金+120 | 口碑-9 | 良心-10',
          effect: { silver: 120, rep: -9, conscience: -10, toast: '省了原料钱，但两位老客皱眉留下了差评。' }
        }
      ]
    },
    {
      id: 'ind_10_rider_group',
      title: '深夜外卖骑手团餐',
      speaker: '夜班骑手队长',
      avatarId: 'foodie',
      emotion: 'happy',
      tag: '暖心人脉',
      desc: '八位刚跑完晚高峰的骑手停在路边，想给兄弟们一人来份烤肠配热饮垫肚子。',
      choices: [
        {
          label: '给骑手兄弟打8折再多送两杯热甘蔗汁',
          preview: '资金+220 | 口碑+12 | 良心+9',
          effect: { silver: 220, rev: 220, rep: 12, conscience: 9, toast: '骑手们把你的摊位推荐给了半个片区！' }
        },
        {
          label: '按原价极速出餐保证不误接单',
          preview: '资金+310 | 精力-5',
          effect: { silver: 310, rev: 310, energy: -5, toast: '两分钟搞定全团热餐，效率拉满！' }
        }
      ]
    },
    {
      id: 'ind_11_kol_freeloader',
      title: '小网红索要免单霸王餐',
      speaker: '自称探店博主',
      avatarId: 'foodie',
      emotion: 'angry',
      tag: '流量辨真',
      desc: '一个几千粉的小号架着补光灯，要求免费拿走全套盲盒和饮品，否则就拍避雷视频。',
      choices: [
        {
          label: '打开摊位监控直录，客气请走不惯着',
          preview: '口碑+10 | 良心+8 | 精力-5',
          effect: { rep: 10, conscience: 8, energy: -5, toast: '围观路人纷纷拍手叫好，反而帮你发了好评！' }
        },
        {
          label: '送根烤肠笑脸打发，省得节外生枝',
          preview: '资金-20 | 精力+5',
          effect: { silver: -20, energy: 5, toast: '花小钱消灾，专心服务真正买单的顾客。' }
        }
      ]
    },
    {
      id: 'ind_12_dorm_party',
      title: '大学寝室联谊大扫货',
      speaker: '大三班长',
      avatarId: 'xuemei',
      emotion: 'excited',
      tag: '学生爆单',
      desc: '两个联谊寝室十二人涌到摊前，要打包波波球、柠檬茶和烤肠去江边开派对！',
      choices: [
        {
          label: '送一串氛围贴纸，整单9折极速出货',
          preview: '连击拉满 | 瞬销8件 | 口碑+7',
          effect: { bulkSell: 8, bulkMul: 0.92, comboBoost: 8, rep: 7, toast: '连击瞬间拉满！学生们欢呼着满载而归！' }
        },
        {
          label: '主打精品现做不打折，精卖4件高客单',
          preview: '高价销4件 | 单价×1.25',
          effect: { bulkSell: 4, bulkMul: 1.25, rep: 4, toast: '坚持品质不降价，单笔毛利创今晚新高！' }
        }
      ]
    },
    {
      id: 'ind_13_street_line',
      title: '街道规范划线督查',
      speaker: '市集巡查员',
      avatarId: 'inspector',
      emotion: 'happy',
      tag: '合规经营',
      desc: '巡查员拿着卷尺检查摊位越线与垃圾桶配备，你平时收摊都把地面擦得锃亮。',
      choices: [
        {
          label: '展示自带防油地垫与分类垃圾袋',
          preview: '口碑+11 | 退还今晚摊费',
          effect: { rep: 11, refundRent: true, conscience: 6, toast: '获评「文明样板摊」，今晚摊费全额返还！' }
        },
        {
          label: '主动帮忙整理公共通道顺便领扶持金',
          preview: '资金+240 | 良心+7 | 精力-6',
          effect: { silver: 240, rev: 240, conscience: 7, energy: -6, toast: '获发文明市集鼓励金 +240 银元！' }
        }
      ]
    },
    {
      id: 'ind_14_secondhand_fridge',
      title: '二手透明展示冰柜捡漏',
      speaker: '转行饮品店老板',
      avatarId: 'vendor',
      emotion: 'happy',
      tag: '硬件升级',
      desc: '街尾奶茶店升级设备，一台九成新的LED展示冰柜只要190银元，能大幅保鲜饮品！',
      choices: [
        {
          label: '果断搬回冰柜，鲜货隔夜损耗减半',
          preview: '资金-190 | 今晚生鲜0损耗 | 口碑+6',
          effect: { silver: -190, noSpoilTonight: true, rep: 6, toast: '装上LED展示冰柜，今晚鲜货零损耗！' }
        },
        {
          label: '手头资金要留着押明天风口，先不买',
          preview: '资金+0 | 精力+5',
          effect: { energy: 5, toast: '保住流动资金灵活度，明日好抄底爆品！' }
        }
      ]
    },
    {
      id: 'ind_15_short_video_throttle',
      title: '同城短视频突然限流',
      speaker: '夜市运营交流群',
      avatarId: 'xuemei',
      emotion: 'worried',
      tag: '同城引流',
      desc: '平时发摊位视频都有几千同城曝光，今晚刚发的视频播放卡在200不动了。',
      choices: [
        {
          label: '改拍现烤滋滋冒油近景+真实收摊对账',
          preview: '客流×1.55 | 口碑+7 | 精力-5',
          effect: { speedBoost: 1.55, rep: 7, energy: -5, toast: '真实烟火气破局，同城顾客顺着定位找来了！' }
        },
        {
          label: '不纠结线上，直接靠门口试吃香飘半条街',
          preview: '资金-35 | 成交价+20%',
          effect: { silver: -35, priceBoost: 1.2, toast: '实打实的烤肠香气比任何推流都管用！' }
        }
      ]
    },
    {
      id: 'ind_16_craft_collab',
      title: '美院学生手作摊联名',
      speaker: '美院插画生',
      avatarId: 'xuemei',
      emotion: 'excited',
      tag: '创意破圈',
      desc: '隔壁摆手绘明信片的美院同学，想把你的烤肠和柠檬茶画成联名徽章一起卖！',
      choices: [
        {
          label: '五五分成推出「夜市限定联名款」',
          preview: '口碑+10 | 成交价+28% | 精力-5',
          effect: { rep: 10, priceBoost: 1.28, energy: -5, toast: '限定联名款火出圈，年轻人排队合影买单！' }
        },
        {
          label: '直接花80银元买断设计印在包装袋上',
          preview: '资金-80 | 口碑+12 | 良心+5',
          effect: { silver: -80, rep: 12, conscience: 5, toast: '国潮包装袋太吸睛，整条街都提着你的袋子！' }
        }
      ]
    },
    {
      id: 'ind_17_speaker_war',
      title: '广场舞音箱与叫卖冲突',
      speaker: '领舞王阿姨',
      avatarId: 'mom',
      emotion: 'angry',
      tag: '邻里公关',
      desc: '王阿姨嫌你摊位招揽顾客的音乐盖过了她的广场舞节奏，带队过来理论。',
      choices: [
        {
          label: '立刻调低音量，顺手请阿姨们喝热甘蔗汁',
          preview: '资金-55 | 口碑+12 | 客流×1.45',
          effect: { silver: -55, rep: 12, speedBoost: 1.45, conscience: 6, toast: '跳完舞的二十位阿姨全来你摊前排起长队！' }
        },
        {
          label: '干脆关掉音响改成纯人声押韵吆喝',
          preview: '口碑+6 | 精力-8 | 成交价+15%',
          effect: { rep: 6, energy: -8, priceBoost: 1.15, toast: '顺口溜吆喝声逗乐路人，气氛格外热闹！' }
        }
      ]
    },
    {
      id: 'ind_18_gas_safety',
      title: '夜宵摊消防燃气阀突检',
      speaker: '消防安全专员',
      avatarId: 'inspector',
      emotion: 'worried',
      tag: '安全底线',
      desc: '安全专员抽检整条街的燃气软管与干粉灭火器，发现旁边两家软管老化被勒令停业。',
      choices: [
        {
          label: '立刻更换防爆金属软管并配齐双灭火器',
          preview: '资金-110 | 口碑+10 | 良心+10',
          effect: { silver: -110, rep: 10, conscience: 10, toast: '安全过关获贴绿标，顾客逛得格外安心！' }
        },
        {
          label: '先用自带电烤炉临时替代，安全省钱',
          preview: '精力-5 | 口碑+4',
          effect: { energy: -5, rep: 4, toast: '灵活切换电烤炉顺利通过抽检！' }
        }
      ]
    },
    {
      id: 'ind_19_lantern_upgrade',
      title: '氛围灯串提升打卡率',
      speaker: '灯具店小哥',
      avatarId: 'vendor',
      emotion: 'happy',
      tag: '视觉陈列',
      desc: '夜市同款暖光国潮灯串打折促销，挂在雨棚下拍照出片率能翻倍。',
      choices: [
        {
          label: '入手国潮霓虹灯串立刻装上摊车',
          preview: '资金-120 | 口碑+9 | 价+22%',
          effect: { silver: -120, rep: 9, priceBoost: 1.22, toast: '氛围感拉满，路过的情侣都忍不住停步拍照！' }
        },
        {
          label: '把现有灯泡擦亮调整打光角度省预算',
          preview: '精力-4 | 口碑+3',
          effect: { energy: -4, rep: 3, toast: '巧调打光角度，烤肠色泽更诱人了！' }
        }
      ]
    },
    {
      id: 'ind_20_pickpocket',
      title: '人群中揪出顺手牵羊',
      speaker: '热心老顾客',
      avatarId: 'foodie',
      emotion: 'angry',
      tag: '市井侠气',
      desc: '排队拥挤时，你眼尖发现有人正伸手摸前面女生帆布包里的手机！',
      choices: [
        {
          label: '大喊一声「同学你东西掉了」机智喝止',
          preview: '口碑+15 | 良心+12 | 资金+150',
          effect: { rep: 15, conscience: 12, silver: 150, rev: 150, toast: '女生感激不已，顺手拉来一帮朋友疯狂捧场！' }
        },
        {
          label: '轻拍女生递烤肠顺势提醒她看好随身包',
          preview: '口碑+9 | 良心+8',
          effect: { rep: 9, conscience: 8, toast: '不动声色化解风险，小偷灰溜溜走了。' }
        }
      ]
    },
    {
      id: 'ind_21_puddle_board',
      title: '雨后积水摊前借木板',
      speaker: '路过的宝妈',
      avatarId: 'mom',
      emotion: 'worried',
      tag: '细节服务',
      desc: '阵雨过后摊前洼地积了一滩水，穿白鞋的顾客都在路口犹豫要不要跨过来。',
      choices: [
        {
          label: '找来厚实防滑木板搭出干净干爽通道',
          preview: '精力-6 | 口碑+11 | 客流×1.5',
          effect: { energy: -6, rep: 11, speedBoost: 1.5, conscience: 6, toast: '细节赢天下！顾客赞不绝口纷纷跨板消费！' }
        },
        {
          label: '主动撑伞走到路边把热货送到顾客手上',
          preview: '精力-8 | 成交价+24% | 口碑+8',
          effect: { energy: -8, priceBoost: 1.24, rep: 8, toast: '贴心送货到路边，感动了一整条街！' }
        }
      ]
    },
    {
      id: 'ind_22_overtime_worker',
      title: '深夜十一点的加班打工人',
      speaker: '背双肩包的程序员',
      avatarId: 'foodie',
      emotion: 'worried',
      tag: '深夜烟火',
      desc: '快收摊时，一位满脸疲惫的年轻人盯着烤炉轻声说：「老板，还有热的吗？加班忘吃晚饭了。」',
      choices: [
        {
          label: '重新开火烤透，多送一根肠和一杯热汁',
          preview: '精力-5 | 口碑+12 | 良心+12',
          effect: { energy: -5, rep: 12, conscience: 12, silver: 60, rev: 60, toast: '他红着眼眶道谢，发朋友圈给你带来了大波夜宵粉！' }
        },
        {
          label: '把最后两份热货按成本价打包递给他',
          preview: '口碑+6 | 良心+6 | 资金+45',
          effect: { rep: 6, conscience: 6, silver: 45, rev: 45, toast: '一顿热乎宵夜，照亮了彼此奋斗的深夜。' }
        }
      ]
    },
    {
      id: 'ind_23_campus_sponsor',
      title: '高校十佳歌手赛求赞助',
      speaker: '学生会外联部',
      avatarId: 'xuemei',
      emotion: 'happy',
      tag: '校园渠道',
      desc: '大学城周末办千人草坪音乐节，学生会问你要不要赞助一批饮品券换现场摊牌位？',
      choices: [
        {
          label: '出资160银元赞助现场打卡立牌',
          preview: '资金-160 | 口碑+14 | 客流×1.7',
          effect: { silver: -160, rep: 14, speedBoost: 1.7, toast: '草坪音乐节散场千人直奔你的摊位打卡！' }
        },
        {
          label: '不花银元，用「凭门票第二杯半价」置换',
          preview: '口碑+8 | 客流×1.35',
          effect: { rep: 8, speedBoost: 1.35, toast: '零额外成本撬动校园精准流量，教科书级引流！' }
        }
      ]
    },
    {
      id: 'ind_24_malicious_review',
      title: '同城论坛恶意黑帖',
      speaker: '老主顾小陈',
      avatarId: 'foodie',
      emotion: 'angry',
      tag: '危机公关',
      desc: '疑似竞争对手发匿名帖造谣你用隔夜食材，不少路人刷到帖子在摊前观望。',
      choices: [
        {
          label: '架起透明操作台全程现切现烤自证清白',
          preview: '口碑+13 | 良心+8 | 精力-7',
          effect: { rep: 13, conscience: 8, energy: -7, priceBoost: 1.15, toast: '明厨亮灶粉碎谣言，围观群众直接转粉！' }
        },
        {
          label: '邀请老主顾们现场品鉴写实评反击',
          preview: '资金-60 | 口碑+10',
          effect: { silver: -60, rep: 10, toast: '几十条真实好评顶上热帖，黑帖不攻自破！' }
        }
      ]
    },
    {
      id: 'ind_25_supply_lock',
      title: '冷链供应商预告涨价',
      speaker: '批发部张经理',
      avatarId: 'vendor',
      emotion: 'worried',
      tag: '成本锁定',
      desc: '节前物流紧张，下周热门爆品进价预计普涨两成，张经理给你留了老客锁价名额。',
      choices: [
        {
          label: '预付150银元锁定两箱热销货平价配额',
          preview: '资金-150 | 烤肠+6 | 暖宝宝+5',
          effect: { silver: -150, addItem: { id: 'sausage', qty: 6 }, addItem2: { id: 'warmer', qty: 5 }, toast: '提前锁价囤好硬通货，利润空间大幅拉开！' }
        },
        {
          label: '多找两家源头货盘比价，绝不吊死一棵树',
          preview: '精力-5 | 口碑+4 | 资金+80',
          effect: { energy: -5, rep: 4, silver: 80, toast: '谈成新渠道返利80银元，议价能力升级！' }
        }
      ]
    },
    {
      id: 'ind_26_thermos_mod',
      title: '寒潮保温桶改装妙招',
      speaker: '隔壁老卤味叔',
      avatarId: 'vendor',
      emotion: 'happy',
      tag: '工艺迭代',
      desc: '天一冷热饮半小时就凉，老叔教你用双层不锈钢桶加温控底垫，口感烫嘴香甜！',
      choices: [
        {
          label: '立刻花90银元改装恒温热饮桶',
          preview: '资金-90 | 成交价+24% | 口碑+8',
          effect: { silver: -90, priceBoost: 1.24, rep: 8, toast: '每一杯都热乎醇香，老叔的经验值千金！' }
        },
        {
          label: '请老叔喝杯茶记下配方，明晚再改',
          preview: '资金-20 | 口碑+5 | 精力+5',
          effect: { silver: -20, rep: 5, energy: 5, toast: '学到老江湖的保暖窍门，顺便结下好人缘！' }
        }
      ]
    },
    {
      id: 'ind_27_bargain_aunties',
      title: '砍价天团围摊磨价',
      speaker: '精明阿姨团',
      avatarId: 'mom',
      emotion: 'happy',
      tag: '话术博弈',
      desc: '五位阿姨围着潮玩和手机壳从原价砍到腰斩，围观路人越聚越多。',
      choices: [
        {
          label: '笑夸阿姨眼光好，推「满3件送暖宝宝」不降单价',
          preview: '瞬销6件 | 口碑+8 | 成交价稳',
          effect: { bulkSell: 6, bulkMul: 1.05, rep: 8, toast: '不降价只加赠，阿姨们满意极了还帮你拉客！' }
        },
        {
          label: '咬定明码标价不还价，用专业介绍镇场',
          preview: '口碑+6 | 精力-4 | 价+16%',
          effect: { rep: 6, energy: -4, priceBoost: 1.16, toast: '明码标价童叟无欺，年轻顾客更信任你了！' }
        }
      ]
    },
    {
      id: 'ind_28_guild_vote',
      title: '夜市自治公约投票',
      speaker: '街道商户代表',
      avatarId: 'inspector',
      emotion: 'happy',
      tag: '行业格局',
      desc: '整条街商议建立「明码标价+统一收尾清洁」公约，有人嫌麻烦想投反对票。',
      choices: [
        {
          label: '带头签字倡议把夜市做成城市金字招牌',
          preview: '口碑+13 | 良心+10 | 精力-5',
          effect: { rep: 13, conscience: 10, energy: -5, toast: '你的格局赢得整条街敬重，招牌越擦越亮！' }
        },
        {
          label: '附议支持并建议设立周末主题引流日',
          preview: '口碑+9 | 客流×1.4',
          effect: { rep: 9, speedBoost: 1.4, toast: '主题日建议获采纳，今晚人气明显抬升！' }
        }
      ]
    },
    {
      id: 'ind_29_old_master_tip',
      title: '隐退老摊主传授选品诀',
      speaker: '摆摊二十年赵大爷',
      avatarId: 'vendor',
      emotion: 'warm',
      tag: '行家口诀',
      desc: '赵大爷看你做事踏实，递来一杯浓茶：「小伙子记住，晴天拼颜值，雨天拼刚需，爆品别恋战！」',
      choices: [
        {
          label: '虚心请教并把口诀抄进秘方本',
          preview: '口碑+8 | 精力+10 | 价+18%',
          effect: { rep: 8, energy: 10, priceBoost: 1.18, toast: '听君一席话，出摊选品心里更有底气了！' }
        },
        {
          label: '帮大爷收完最后两箱货，获赠私藏货源单',
          preview: '精力-6 | 资金+260 | 良心+8',
          effect: { energy: -6, silver: 260, rev: 260, conscience: 8, toast: '大爷把私藏平价渠道介绍给你，立省260银元！' }
        }
      ]
    },
    {
      id: 'ind_30_tourist_bus',
      title: '旅游大巴夜游团空降',
      speaker: '本地导游小吴',
      avatarId: 'boss',
      emotion: 'excited',
      tag: '大客流爆发',
      desc: '两辆省外夜游大巴刚停在步行街口，四十名游客举着手机想尝最有烟火气的特色摊！',
      choices: [
        {
          label: '推出「城市夜市必吃三件套」套餐抢单',
          preview: '瞬销10件 | 连击×2.5 | 口碑+9',
          effect: { bulkSell: 10, bulkMul: 1.12, comboBoost: 9, rep: 9, toast: '套餐打法一举清空十件货，连击燃爆全场！' }
        },
        {
          label: '给导游留两份伴手礼，换下周继续带团来',
          preview: '资金+320 | 口碑+11',
          effect: { silver: 320, rev: 320, rep: 11, toast: '口碑传遍旅行团，收银箱瞬间鼓起来！' }
        }
      ]
    },
    {
      id: 'ind_31_late_clearance',
      title: '收摊前半小时生鲜抉择',
      speaker: '摊位助手小李',
      avatarId: 'xuemei',
      emotion: 'worried',
      tag: '控损哲学',
      desc: '离收摊只剩半小时，炉子上还剩些烤肠和鲜榨饮品，留到明晚会折损一半。',
      choices: [
        {
          label: '搞「收摊盲袋八折宠粉」一扫而空',
          preview: '鲜货清仓 | 口碑+9 | 良心+5',
          effect: { clearPerishableAt: 0.85, rep: 9, conscience: 5, toast: '收摊盲袋秒空，不浪费一颗食材还圈了粉！' }
        },
        {
          label: '把余货送给街口值夜班的环卫大叔',
          preview: '口碑+14 | 良心+14 | 精力+6',
          effect: { clearPerishableAt: 0.0, rep: 14, conscience: 14, energy: 6, toast: '环卫大叔笑着道谢，整条街都传开了你的暖心！' }
        }
      ]
    },
    {
      id: 'ind_32_vip_group_buy',
      title: '科技园团建大客户包场',
      speaker: '互联网公司行政总监',
      avatarId: 'boss',
      emotion: 'excited',
      tag: '团建大单',
      desc: '旁边写字楼庆功团建，行政总监看中你摊位干净有格调，想直接按溢价整摊包圆！',
      isRewardOffer: true,
      choices: [
        {
          label: '▶ 请团建大客户1.25倍溢价全包清仓',
          preview: '一键清空库存 | 1.25倍高额回血',
          isReward: true,
          rewardKey: 'vip_buyout',
          effect: {}
        },
        {
          label: '坚持留货给散客，收下试吃合作定金',
          preview: '资金+140 | 口碑+6',
          effect: { silver: 140, rev: 140, rep: 6, toast: '收下140银元定金，顺便稳住了排队老客！' }
        }
      ]
    }
  ];

  /* 16项跨局持久保存的「爆品图鉴与摊王秘方」 */
  NM.DATA.CODEX = [
    { id: 'cx_sausage', cat: '爆品', name: '开花烤淀粉肠', desc: '斜切花刀油温八成，刷秘制蒜蓉辣酱，夜市永远的流量锚点。', unlockBy: 'sell_sausage' },
    { id: 'cx_warmer', cat: '爆品', name: '寒潮暖宝宝', desc: '盯紧气象台寒潮预警，提前一天备货，降温夜单价直冲3.5倍。', unlockBy: 'sell_warmer' },
    { id: 'cx_raincoat', cat: '爆品', name: '暴雨透明雨衣', desc: '平时压箱底，暴雨突袭夜翻5倍抢空，切记平价救急更赢口碑。', unlockBy: 'sell_raincoat' },
    { id: 'cx_bobo', cat: '爆品', name: '星光波波球', desc: '演唱会散场与七夕夜神器，但须提防热潮退去砸在手里。', unlockBy: 'sell_bobo' },
    { id: 'cx_lemon', cat: '爆品', name: '暴打香水柠檬茶', desc: '手锤出香是灵魂，大学城与闷热夏夜利润极厚的排队王。', unlockBy: 'sell_lemon' },
    { id: 'cx_case', cat: '爆品', name: '国潮创意手机壳', desc: '迎新与漫展夜爆单，记住网红款三天换一茬，切勿盲目满仓。', unlockBy: 'sell_case' },
    { id: 'cx_blindbox', cat: '爆品', name: '鎏金潮玩盲盒', desc: '步行街高客单印钞机，搭配C位与高口碑一晚抵三天。', unlockBy: 'sell_blindbox' },
    { id: 'cx_cane', cat: '爆品', name: '热甘蔗马蹄汁', desc: '现榨热饮自带回头客光环，每卖出一批都能稳步拉高摊位口碑。', unlockBy: 'sell_cane' },
    { id: 'cx_tip_weather', cat: '秘方', name: '看天押风口诀', desc: '寒流押暖宝宝、暴雨押雨衣、散场押波波球，逆向囤货利润翻倍。', unlockBy: 'night_3' },
    { id: 'cx_tip_fad', cat: '秘方', name: '防过气铁律', desc: '网红潮货连续热卖后会进入衰退期，看到过气预警须果断清仓。', unlockBy: 'night_7' },
    { id: 'cx_tip_spot', cat: '秘方', name: '点位算账法', desc: '货少时守地铁口省摊费，满仓高价货直冲步行街C位赚溢价。', unlockBy: 'tier_2' },
    { id: 'cx_tip_energy', cat: '秘方', name: '老火汤续航术', desc: '老板精力跌破警戒线记得备货期休整，进急诊停业一夜最亏。', unlockBy: 'night_10' },
    { id: 'cx_arc_xuemei', cat: '人脉', name: '学妹探店全网爆火', desc: '雨夜借出一个充电宝，十天后收获全城头部探店达人的免费直播！', unlockBy: 'flag_xuemei_viral' },
    { id: 'cx_arc_street', cat: '传奇', name: '整街经营权竞标书', desc: '团结摊主告别二房东盘剥，亲手拍下整条步行街的合法经营权。', unlockBy: 'flag_won_street_bid' },
    { id: 'cx_arc_family', cat: '初心', name: '母亲的深夜一碗肠', desc: '还清账单、闯出名堂，让默默牵挂你的家人露出骄傲笑容。', unlockBy: 'flag_family_proud' },
    { id: 'cx_tier_5', cat: '巅峰', name: '不夜城黄金总掌柜', desc: '从折叠铁板三轮车一路跃升至5阶黄金步行街，灯火彻夜不熄。', unlockBy: 'tier_5' }
  ];
})();
