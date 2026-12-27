(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  AIGCUtils.Data = AIGCUtils.Data || {};

  // ── 5种核心烧烤品类（真实穿串损耗、火候节奏、毛利结构） ───────────────────
  var SKEWERS = [
    {
      id: 'lamb',
      name: '秘制羊肉串',
      shortName: '羊肉串',
      artKey: 'item-lamb',
      cost: 6,
      price: 18,
      cookTime: 5.4,
      flipAt: 0.44,
      goldenStart: 0.70,
      goldenEnd: 0.90,
      spoilRate: 0.14,
      color: '#D96B27',
      accent: '#FF9E44',
      desc: '肥瘦三七现切现穿，走量王牌，炭火旺时最香。',
      lore: '老饕行话：三瘦夹两肥，落炭先逼羊油，再撒粗粒孜然。'
    },
    {
      id: 'oyster',
      name: '蒜蓉烤生蚝',
      shortName: '烤生蚝',
      artKey: 'item-oyster',
      cost: 12,
      price: 34,
      cookTime: 6.2,
      flipAt: 0.46,
      goldenStart: 0.72,
      goldenEnd: 0.90,
      spoilRate: 0.28,
      color: '#5EC2B7',
      accent: '#FFE08A',
      desc: '活蚝开壳铺金银蒜蓉，利润高但隔夜极易死蚝损耗。',
      lore: '生蚝开口咕嘟冒汁那一秒起壳最鲜，过火十秒缩成干肉。'
    },
    {
      id: 'kidney',
      name: '炭烤大腰子',
      shortName: '烤腰子',
      artKey: 'item-kidney',
      cost: 14,
      price: 42,
      cookTime: 6.6,
      flipAt: 0.45,
      goldenStart: 0.73,
      goldenEnd: 0.89,
      spoilRate: 0.22,
      color: '#C84B52',
      accent: '#FF857A',
      desc: '外裹羊尾网油，控火黄金窗窄，烤好大哥小费翻倍。',
      lore: '去臊全靠片白筋，网油滴炭火窜起蓝焰，外焦里嫩才叫绝。'
    },
    {
      id: 'chive',
      name: '脆嫩烤韭菜',
      shortName: '烤韭菜',
      artKey: 'item-chive',
      cost: 4,
      price: 15,
      cookTime: 4.2,
      flipAt: 0.42,
      goldenStart: 0.68,
      goldenEnd: 0.87,
      spoilRate: 0.20,
      color: '#48B86A',
      accent: '#8CF09E',
      desc: '出餐极快解腻搭子，火太大一眨眼就烤成黑草。',
      lore: '烤青菜讲究勤翻轻刷，油水锁住菜叶才脆甜不塞牙。'
    },
    {
      id: 'eggplant',
      name: '秘酱烤茄子',
      shortName: '烤茄子',
      artKey: 'item-eggplant',
      cost: 8,
      price: 26,
      cookTime: 7.0,
      flipAt: 0.48,
      goldenStart: 0.72,
      goldenEnd: 0.92,
      spoilRate: 0.12,
      color: '#8E54B8',
      accent: '#D59BF6',
      desc: '慢火焖软对剖铺蒜蓉肉末，回头客最认的口碑菜。',
      lore: '整根烤出虎皮再划刀，热油泼在蒜蓉葱花上，整条街都能闻见。'
    }
  ];

  // ── 5阶店铺建筑跃升 ────────────────────────────────────────────────────────
  var SHOP_TIERS = [
    {
      level: 1,
      name: '城中村手推炭火车',
      shortName: '手推炭火车',
      artKey: 'tier-1-cart',
      threshold: 0,
      grillSlots: 3,
      priceBonus: 1.0,
      queueMax: 4,
      rentEvery5: 380,
      badgeColor: '#F4A236',
      desc: '铁皮手推车加两盏暖灯笼，城中村巷口第一缕炭火烟。'
    },
    {
      level: 2,
      name: '街角霓虹大排档',
      shortName: '霓虹大排档',
      artKey: 'tier-2-stall',
      threshold: 2400,
      grillSlots: 4,
      priceBonus: 1.15,
      queueMax: 6,
      rentEvery5: 900,
      badgeColor: '#FF6B4A',
      desc: '支起蓝篷挂上闪烁双色霓虹，塑料圆桌摆开半条街。'
    },
    {
      level: 3,
      name: '烟火网红炭烤屋',
      shortName: '网红炭烤屋',
      artKey: 'tier-3-shop',
      threshold: 8200,
      grillSlots: 4,
      priceBonus: 1.32,
      queueMax: 8,
      rentEvery5: 1900,
      badgeColor: '#FF3B6B',
      desc: '租下砖木临街明档，排烟罩加金字木匾，门外排起长凳。'
    },
    {
      level: 4,
      name: '不夜城双层烧烤城',
      shortName: '双层烧烤城',
      artKey: 'tier-4-hall',
      threshold: 20000,
      grillSlots: 4,
      priceBonus: 1.52,
      queueMax: 10,
      rentEvery5: 3600,
      badgeColor: '#38E8C6',
      desc: '上下双层露台灯火通明，独立冷库配冰啤墙，半城夜猫打卡地。'
    },
    {
      level: 5,
      name: '深夜灵魂烧烤总店',
      shortName: '灵魂烧烤总店',
      artKey: 'tier-5-flagship',
      threshold: 42000,
      grillSlots: 4,
      priceBonus: 1.78,
      queueMax: 12,
      rentEvery5: 5500,
      badgeColor: '#FFD166',
      desc: '国潮飞檐地标总店，流金牌匾「烟火一哥」，慰藉全城深夜灵魂。'
    }
  ];

  // ── 店铺升级配置 ──────────────────────────────────────────────────────────
  var UPGRADES = [
    {
      id: 'beer_cooler',
      name: '冰啤冷柜',
      maxLv: 4,
      costs: [220, 560, 1280, 2600],
      desc: '高毛利冰啤搭售单价大幅提升',
      effectText: function (lv) { return '每打冰啤 +¥' + (26 + lv * 16); }
    },
    {
      id: 'helper_cook',
      name: '烤串小哥',
      maxLv: 3,
      costs: [380, 960, 2200],
      desc: '自动翻面与起串，省精力稳出餐',
      effectText: function (lv) { return lv === 0 ? '未雇佣' : ('Lv.' + lv + ' 自动翻面起串'); }
    },
    {
      id: 'smokeless_grill',
      name: '无烟炭炉',
      maxLv: 4,
      costs: [260, 680, 1450, 2800],
      desc: '控温更稳，黄金爆油窗口更宽',
      effectText: function (lv) { return '黄金窗 +' + (lv * 4) + '%'; }
    },
    {
      id: 'spice_blend',
      name: '秘制撒料',
      maxLv: 4,
      costs: [240, 620, 1380, 2700],
      desc: '刷油撒孜然暴击小费倍率更高',
      effectText: function (lv) { return '撒料暴击 +' + (35 + lv * 18) + '%'; }
    }
  ];

  // ── 32个本作专属真实夜宵烧烤行业事件（零凑数、含行业行话与四维真实权衡） ───
  var INDUSTRY_EVENTS = [
    {
      id: 'ev_01_chengguan_line',
      title: '城管夜巡查划线',
      speaker: '城管老周',
      role: '片区巡查队长',
      mood: 'stern',
      body: '「老板，今儿起夜市统一划黄线，你这两张折叠桌压到盲道了！赶紧收进线内，别让我开单。」',
      choices: [
        { label: '立刻收桌进线并递瓶凉茶', preview: '精力↓ / 口碑↑ / 规范经营', fx: { stamina: -6, rep: 5, conscience: 4, money: -20 } },
        { label: '先口头答应等走后再摆出', preview: '省精力 / 罚款隐患 / 良心↓', fx: { rep: -5, conscience: -6, money: -90 } }
      ]
    },
    {
      id: 'ev_02_dead_oysters',
      title: '凌晨开箱见死蚝',
      speaker: '海鲜批发老陈',
      role: '水产档口老板',
      mood: 'nervous',
      body: '刚卸下两泡沫箱生蚝，挑开一看有十几只张嘴发臭。老陈陪笑：「天热难免折损，多撒点蒜蓉辣椒盖盖味就行。」',
      choices: [
        { label: '宁亏本全数倒掉，只卖活蚝', preview: '鲜度↑ / 资金↓ / 良心↑↑', fx: { money: -75, freshness: 14, rep: 6, conscience: 8 } },
        { label: '挑半开壳的加倍蒜蓉凑合烤', preview: '省本钱 / 口碑↓↓ / 良心↓↓', fx: { money: 45, rep: -10, conscience: -12 } }
      ]
    },
    {
      id: 'ev_03_drunk_table',
      title: '凌晨两点醉汉拍桌',
      speaker: '花臂大哥',
      role: '喝高的熟客',
      mood: 'angry',
      body: '三号桌喝了两箱冰啤开始拍桌摔瓶，吼着说烤腰子没熟透要免单，旁边两桌年轻姑娘吓得直往后缩。',
      choices: [
        { label: '笑脸递热面汤再补烤两串腰子', preview: '成本↓ / 口碑↑↑ / 精力↓', fx: { money: -55, stamina: -8, rep: 7, conscience: 5 } },
        { label: '亮出价目牌硬刚报警威慑', preview: '保住账款 / 惊散邻桌 / 口碑↓', fx: { money: 60, stamina: -5, rep: -4 } }
      ]
    },
    {
      id: 'ev_04_charcoal_hike',
      title: '机制无烟炭突涨价',
      speaker: '炭行小赵',
      role: '燃料配送员',
      mood: 'worried',
      body: '「哥，环保严查，耐烧果木机制炭一箱涨了三十块！要不换一批便宜碎杂炭？就是烟大火星乱蹦。」',
      choices: [
        { label: '咬牙囤优质果木炭保火候', preview: '资金↓ / 口碑↑ / 鲜香加分', fx: { money: -110, rep: 5, conscience: 4 } },
        { label: '先拿碎杂炭顶两天省成本', preview: '资金省 / 呛客口碑↓', fx: { money: -30, rep: -5, stamina: -4 } }
      ]
    },
    {
      id: 'ev_05_fake_lamb',
      title: '鸭肉充羊低价货',
      speaker: '游走冻品贩',
      role: '神秘冻品推销',
      mood: 'sly',
      body: '一辆面包车停在暗巷口，贩子压低声音：「鸭脯泡羊油冻卷，成本只要真羊腿肉三分之一，夜市一半摊子都在用！」',
      choices: [
        { label: '当场轰走，坚持鲜羊腿现穿', preview: '口碑↑↑ / 良心↑↑ / 成本正常', fx: { rep: 7, conscience: 10, freshness: 8 } },
        { label: '悄悄掺两成压低穿串成本', preview: '资金↑↑ / 良心↓↓↓ / 差评风险', fx: { money: 190, rep: -9, conscience: -15 } }
      ]
    },
    {
      id: 'ev_06_taxi_fleet',
      title: '午夜的哥车队打卡',
      speaker: '的哥老刘',
      role: '夜班出租车队长',
      mood: 'happy',
      body: '「老板，我们夜班车队六个人刚交班，就想吃口热乎羊肉串配蒜蓉茄子，能不能快点出餐给个车队熟客价？」',
      choices: [
        { label: '打八折加送六碗紫菜蛋花汤', preview: '单笔利润↓ / 口碑↑↑ / 精力↓', fx: { money: 120, rep: 9, stamina: -8, conscience: 5 } },
        { label: '按原价现点现烤绝不打折', preview: '资金↑ / 口碑平 / 正常耗力', fx: { money: 180, rep: 2, stamina: -6 } }
      ]
    },
    {
      id: 'ev_07_beer_shortage',
      title: '冰啤冷柜突发断供',
      speaker: '啤酒业务员',
      role: '酒水代理',
      mood: 'worried',
      body: '今晚气温闷热，冰啤卖爆到见底！隔壁烟酒店愿意紧急匀十箱冰镇啤酒，但每箱要加收二十块跑腿费。',
      choices: [
        { label: '立刻高价调货绝不断冰啤', preview: '先垫资金 / 搭售大赚 / 口碑↑', fx: { money: 165, rep: 5, stamina: -4 } },
        { label: '改推常温啤酒加冰桶将就', preview: '零垫资 / 客嫌不够冰口碑↓', fx: { money: 40, rep: -4 } }
      ]
    },
    {
      id: 'ev_08_skewer_prep_cut',
      title: '穿串手艺临时掉链子',
      speaker: '兼职穿串阿姨',
      role: '后厨帮工',
      mood: 'nervous',
      body: '「老板不好意思，孙子发烧我得先回家，案板上还剩三十斤羊腿肉没穿完，你看这可咋办？」',
      choices: [
        { label: '照发全天工钱，自己熬夜穿完', preview: '精力↓↓ / 鲜度↑ / 良心↑↑', fx: { stamina: -15, freshness: 15, conscience: 8, rep: 4 } },
        { label: '少穿一半今晚提前收摊歇业', preview: '省精力 / 少卖半场营收↓', fx: { stamina: 8, money: -60 } }
      ]
    },
    {
      id: 'ev_09_foodie_blackmail',
      title: '探店达人吃霸王餐',
      speaker: '墨镜美食号',
      role: '三万粉本地博主',
      mood: 'sly',
      body: '一位举着自拍杆的博主吃完两百块串，晃着手机笑道：「这顿免单再给三百车马费，我给你夸上同城榜，不然就写肉不新鲜。」',
      choices: [
        { label: '当众亮出当天屠宰票据硬刚到底', preview: '口碑↑↑ / 良心↑ / 耗时耗神', fx: { rep: 8, conscience: 9, stamina: -7, money: 120 } },
        { label: '花钱消灾免单送走省麻烦', preview: '资金↓↓ / 省心 / 憋屈', fx: { money: -180, rep: -2, conscience: -3 } }
      ]
    },
    {
      id: 'ev_10_cumin_secret',
      title: '新疆老乡聊起撒料',
      speaker: '阿力木大叔',
      role: '路过货运司机',
      mood: 'happy',
      body: '大叔闻着炭香停下来尝了两串：「你家肉鲜，就是孜然磨太细落火就苦！得用半碎白孜然配一点点核桃粉提香。」',
      choices: [
        { label: '虚心请教并送两串腰子换秘方', preview: '小亏成本 / 秘方加成 / 口碑↑↑', fx: { money: -35, rep: 8, spiceTipBonus: 0.12, unlockRecipe: 'xinjiang_cumin' } },
        { label: '笑着客套几句仍按老法子烤', preview: '稳妥无耗 / 错过秘方', fx: { rep: 2 } }
      ]
    },
    {
      id: 'ev_11_rain_drizzle',
      title: '半夜突降毛毛细雨',
      speaker: '邻摊炒粉哥',
      role: '夜市老邻居',
      mood: 'worried',
      body: '眼看十一点刚上客，天上飘起冷雨。顾客纷纷想散，隔壁炒粉哥喊你一起拉块大彩条布搭成连棚。',
      choices: [
        { label: '出钱买大棚布与邻摊合搭雨棚', preview: '资金↓ / 留住雨夜客 / 口碑↑↑', fx: { money: -95, rep: 7, stamina: -6, conscience: 5 } },
        { label: '收起外桌只做打包带走', preview: '省力无投入 / 营业额略降', fx: { money: 45, stamina: 4, rep: -1 } }
      ]
    },
    {
      id: 'ev_12_night_nurse',
      title: '急诊科护士凌晨来买宵夜',
      speaker: '林护士',
      role: '市医院夜班护士',
      mood: 'tired',
      body: '凌晨两点半刚下手术台，姑娘疲惫地问：「老板，炭还没灭吧？我就想吃一根烤茄子配两串韭菜，实在太饿了。」',
      choices: [
        { label: '重燃余炭现烤，多送两串羊肉', preview: '精力↓ / 口碑↑↑ / 良心↑↑', fx: { stamina: -7, rep: 8, conscience: 10, money: 32 } },
        { label: '如实说炉已封火请她明晚再来', preview: '保住精力 / 错过温情口碑', fx: { stamina: 6, rep: -2 } }
      ]
    },
    {
      id: 'ev_13_oyster_garlic_oil',
      title: '金银蒜蓉火候顿悟',
      speaker: '老厨师食客',
      role: '退休粤菜大厨',
      mood: 'happy',
      body: '老爷子边剥生蚝边点拨：「蒜末洗两遍水再分生熟炸，一半炸金黄一半拌生蒜，浇上去不苦还香透半条巷！」',
      choices: [
        { label: '连夜试炸三锅练出金银蒜酱', preview: '精力↓ / 成本↓ / 解锁秘方', fx: { stamina: -9, money: -60, rep: 7, unlockRecipe: 'golden_garlic' } },
        { label: '记在本子上改天再慢慢试', preview: '无消耗 / 口碑小涨', fx: { rep: 3 } }
      ]
    },
    {
      id: 'ev_14_neighbor_smoke',
      title: '楼上住户嫌油烟大',
      speaker: '三楼王阿姨',
      role: '临街老住户',
      mood: 'angry',
      body: '「小伙子，你这炭烟直往我家阳台上灌，刚晒的床单全是孜然味！再不装净化管我就打环保热线！」',
      choices: [
        { label: '立刻装抽烟风管并拎盒水果致歉', preview: '资金↓↓ / 彻底息事 / 口碑↑↑', fx: { money: -160, rep: 8, conscience: 7 } },
        { label: '调整炉头朝向口头安抚应付', preview: '不花钱 / 邻里埋雷口碑↓', fx: { rep: -6, conscience: -5 } }
      ]
    },
    {
      id: 'ev_15_college_grad',
      title: '毕业生散伙饭包圆桌',
      speaker: '班长小陈',
      role: '大四应届生',
      mood: 'happy',
      body: '十二个大学生红着眼眶涌进摊位：「老板！明天各奔东西，预算不多，能不能帮我们拼一桌管饱的炭火青春套餐？」',
      choices: [
        { label: '特配青春大拼盘再送两打冰啤', preview: '成本微降 / 大单营收 / 感动口碑', fx: { money: 240, rep: 10, stamina: -10, conscience: 8 } },
        { label: '按标准菜单计价实打实出餐', preview: '稳妥高毛利 / 正常口碑', fx: { money: 310, rep: 3, stamina: -8 } }
      ]
    },
    {
      id: 'ev_16_oil_price',
      title: '色拉油与辣椒面齐涨',
      speaker: '粮油店老板',
      role: '批发商',
      mood: 'worried',
      body: '「二荆条辣椒面和纯菜籽油都涨了，你要不要换成便宜复配调和油？刷在串上一样亮晶晶。」',
      choices: [
        { label: '坚持纯菜籽油配石臼二荆条', preview: '资金↓ / 口碑↑ / 良心↑', fx: { money: -85, rep: 5, conscience: 6 } },
        { label: '换便宜调和油控制月底毛利', preview: '资金省 / 香气略降口碑↓', fx: { money: 50, rep: -5, conscience: -6 } }
      ]
    },
    {
      id: 'ev_17_lost_wallet',
      title: '收桌捡到厚厚钱包',
      speaker: '收桌帮手',
      role: '夜宵摊收银',
      mood: 'nervous',
      body: '凌晨三点打扫时在塑料凳下捡到一个鼓鼓的皮夹，里面有身份证、银行卡和两千多现钱，失主还没找回来。',
      choices: [
        { label: '原封不动锁进抽屉并托片警寻人', preview: '失主重谢口碑↑↑ / 良心↑↑', fx: { money: 150, rep: 11, conscience: 12 } },
        { label: '等三天没人认领再说', preview: '心里发虚 / 良心↓', fx: { rep: -3, conscience: -7 } }
      ]
    },
    {
      id: 'ev_18_spice_allergy',
      title: '老客带广东朋友吃微辣',
      speaker: '粤语食客阿杰',
      role: '外地出差客',
      mood: 'happy',
      body: '「老板，我一点辣都吃不得，但好想尝尝你家烤茄子和烤生蚝，能不能单独留半边炭网烤纯原味？」',
      choices: [
        { label: '刷净半边烤网专烤原味鲜香', preview: '精力↓ / 口碑↑↑ / 熟客引流', fx: { stamina: -6, rep: 7, money: 110, conscience: 4 } },
        { label: '忙不过来建议只点微辣凑合', preview: '省精力 / 顾客略失望', fx: { money: 50, rep: -3 } }
      ]
    },
    {
      id: 'ev_19_delivery_app',
      title: '外卖平台经理上门拉新',
      speaker: '平台地推经理',
      role: '外卖区域经理',
      mood: 'sly',
      body: '「老板，上线外卖抽成23%再加满减补贴，我给你置顶三天流量！不过烧烤闷在锡纸盒里送过去会回软哦。」',
      choices: [
        { label: '自费定制透气炭烤保温锡纸盒上线', preview: '前期投入 / 营收↑ / 守住口感', fx: { money: 180, rep: 6, stamina: -8 } },
        { label: '婉拒抽成，专注线下现烤烟火气', preview: '保毛利 / 口碑稳 / 省精力', fx: { rep: 4, stamina: 5 } }
      ]
    },
    {
      id: 'ev_20_night_singer_busker',
      title: '隔壁夜市起火虚惊一场',
      speaker: '消防宣传员',
      role: '社区安全员',
      mood: 'stern',
      body: '两条街外有摊位炭盆引燃纸箱冒大烟，安全员连夜挨家检查灭火器与隔热铁板，提醒大家千万不能大意。',
      choices: [
        { label: '立刻配齐干粉灭火器与防风铁围挡', preview: '资金↓ / 安全满格 / 口碑↑', fx: { money: -130, rep: 6, conscience: 6 } },
        { label: '借邻摊旧灭火器先应付检查', preview: '省钱 / 安全隐患口碑↓', fx: { rep: -5, conscience: -6 } }
      ]
    },
    {
      id: 'ev_21_worldcup_screen',
      title: '球赛之夜投影大屏热潮',
      speaker: '老熟客大鹏',
      role: '铁杆球迷',
      mood: 'excited',
      body: '「老板！今晚有焦点球赛，咱租台投影仪挂白布上，我拉足球群三十个哥们全来你家撸串喝冰啤！」',
      choices: [
        { label: '咬牙租投影加备双倍冰啤', preview: '精力↓ / 营业额爆棚 / 口碑↑', fx: { money: 340, stamina: -12, rep: 8 } },
        { label: '怕吵到周边居民只开小电视静音看', preview: '小赚安稳 / 精力损耗低', fx: { money: 130, rep: 3, stamina: -4 } }
      ]
    },
    {
      id: 'ev_22_lamb_tail_fat',
      title: '屠宰场抢手羊尾油',
      speaker: '清真肉铺老马',
      role: '鲜肉供应商',
      mood: 'happy',
      body: '老马清晨发消息：「刚杀了两头内蒙羔羊，留了五斤顶极羊尾油给你裹腰子穿羊肉，要就赶紧现钱提走！」',
      choices: [
        { label: '立刻全包下提升今晚全线肉香', preview: '资金↓ / 鲜度↑↑ / 口碑↑↑', fx: { money: -120, freshness: 18, rep: 8 } },
        { label: '只拿两斤先控一下流动资金', preview: '小支出 / 稳健补鲜', fx: { money: -45, freshness: 8, rep: 3 } }
      ]
    },
    {
      id: 'ev_23_rival_poach',
      title: '对门烧烤店挖你穿串熟手',
      speaker: '熟手穿串大姐',
      role: '核心帮工',
      mood: 'worried',
      body: '大姐难为情开口：「老板，对门新开那家愿意多给四百块一个月拉我过去，可我在这儿干习惯了，挺舍不得……」',
      choices: [
        { label: '当场涨薪五百再加夜宵奖金留人', preview: '资金↓ / 鲜度稳 / 人心凝聚', fx: { money: -150, freshness: 12, stamina: 8, conscience: 7 } },
        { label: '祝福她高就，自己加紧招新人顶上', preview: '省钱 / 短期精力↓↓', fx: { stamina: -12, freshness: -6, rep: 1 } }
      ]
    },
    {
      id: 'ev_24_midnight_programmer',
      title: '加班程序员独自庆生',
      speaker: '背双肩包小哥',
      role: '互联网研发',
      mood: 'tired',
      body: '零点零五分，小哥对着手机屏幕叹气，点了十串羊肉串和一瓶冰啤，轻声嘟囔：「又是一个人在公司过完生日。」',
      choices: [
        { label: '烤根大茄子插根小葱当蜡烛送他', preview: '小成本 / 治愈口碑↑↑ / 良心↑↑', fx: { money: -25, rep: 9, conscience: 10 } },
        { label: '多撒把芝麻祝他生日快乐', preview: '零成本 / 温暖小加分', fx: { rep: 4, conscience: 4 } }
      ]
    },
    {
      id: 'ev_25_ice_machine',
      title: '制冰机半夜罢工',
      speaker: '维修师傅',
      role: '制冷急修',
      mood: 'stern',
      body: '酷暑夜制冰机压缩机跳闸，没冰块镇不住啤酒和生蚝保鲜！急修师傅说半夜上门换电容要一百八。',
      choices: [
        { label: '立刻叫急修保住生蚝鲜度与冰啤', preview: '资金↓ / 鲜度↑↑ / 不误高峰', fx: { money: -180, freshness: 15, rep: 5 } },
        { label: '先去便利店买袋装冰凑合撑到天亮', preview: '花费少 / 精力↓ / 鲜度略跌', fx: { money: -60, stamina: -8, freshness: -6 } }
      ]
    },
    {
      id: 'ev_26_secret_chive_sauce',
      title: '老酱油醋激发烤韭菜奇香',
      speaker: '山西食客老郭',
      role: '老饕食客',
      mood: 'excited',
      body: '「老板，你刷韭菜的酱里滴两滴三年老陈醋配一点点白糖试试，解腻提鲜绝了！」',
      choices: [
        { label: '当场调酱试烤送他一盘品鉴', preview: '解锁秘方 / 口碑↑↑', fx: { money: -20, rep: 7, unlockRecipe: 'vinegar_chive' } },
        { label: '谢过建议继续保持原版蒜香', preview: '稳妥无变化', fx: { rep: 2 } }
      ]
    },
    {
      id: 'ev_27_power_outage',
      title: '片区变压器短时跳闸',
      speaker: '整街食客',
      role: '宵夜人群',
      mood: 'nervous',
      body: '十点半整条街突然漆黑一片，只剩炭炉红彤彤的火光映着人脸，食客们一阵骚动准备结账离开。',
      choices: [
        { label: '点起应急露营灯唱起老歌搞烛光烧烤', preview: '氛围拉满 / 营业额↑ / 口碑↑↑', fx: { money: 210, rep: 10, stamina: -7 } },
        { label: '赶紧打手电把已点串结账送客', preview: '稳妥止损 / 营收平平', fx: { money: 70, rep: 2 } }
      ]
    },
    {
      id: 'ev_28_group_coupon',
      title: '本地生活团购谈合作',
      speaker: '团购商务小吴',
      role: '同城渠道',
      mood: 'happy',
      body: '「老板，推个68元双人烟火套餐引流吧？虽然单客毛利薄点，但能帮你把工作日冷门时段坐满！」',
      choices: [
        { label: '上架真材实料套餐，绝不缩水份量', preview: '引流增收 / 口碑↑↑ / 精力↓', fx: { money: 230, rep: 8, stamina: -9, conscience: 6 } },
        { label: '套餐串做小半号保住高毛利', preview: '短期大赚 / 差评反噬口碑↓↓', fx: { money: 310, rep: -10, conscience: -10 } }
      ]
    },
    {
      id: 'ev_29_kidney_net_fat',
      title: '腰子网油包裹手法突破',
      speaker: '东北烧烤老炮',
      role: '同行前辈',
      mood: 'happy',
      body: '一位曾干过十年锦州烧烤的老哥路过指点：「腰子切片要斜着走刀45度，刷油别太早，先烤定型再落秘酱！」',
      choices: [
        { label: '敬杯冰啤拜师学下锦州刀法', preview: '解锁秘方 / 精力↓ / 口碑↑↑', fx: { money: -30, stamina: -5, rep: 8, unlockRecipe: 'jinzhou_kidney' } },
        { label: '礼貌道谢继续练自己的手法', preview: '省力平稳', fx: { rep: 2 } }
      ]
    },
    {
      id: 'ev_30_sanitation_check',
      title: '夜市卫生突击抽检',
      speaker: '食安抽检员',
      role: '市场监管人员',
      mood: 'stern',
      body: '「今晚抽查生熟分开、冰箱温度与健康证公示，整条街只有三家能拿『示范红榜』贴纸！」',
      choices: [
        { label: '大大方方敞开冰柜迎检争红榜', preview: '口碑↑↑ / 良心↑ / 需高鲜度支撑', fx: { rep: 10, conscience: 8, money: 140 } },
        { label: '赶紧临时收拾台面勉强过关', preview: '精力↓ / 无奖无罚', fx: { stamina: -6, rep: 1 } }
      ]
    },
    {
      id: 'ev_31_couple_reconcile',
      title: '吵架小情侣在摊前和好',
      speaker: '年轻情侣',
      role: '深夜食客',
      mood: 'happy',
      body: '姑娘哭着说男朋友总忘她不吃葱，男生手足无措。你默默端上一盘无葱蒜蓉烤茄子，两人破涕为笑点了一大桌。',
      choices: [
        { label: '附赠两串蜜汁烤羊肉祝长长久久', preview: '口碑↑↑ / 良心↑ / 甜心加单', fx: { money: 165, rep: 8, conscience: 6 } },
        { label: '笑而不语专心把后续串烤到完美', preview: '稳健营收 / 口碑↑', fx: { money: 190, rep: 4 } }
      ]
    },
    {
      id: 'ev_32_wholesale_discount',
      title: '凌晨菜市尾货鲜韭菜茄子',
      speaker: '菜农大伯',
      role: '城郊种植户',
      mood: 'happy',
      body: '天快亮时大伯推着三轮来问：「地里刚割的紫皮嫩茄和头刀韭菜，收摊前低价清给你，个个带露水！」',
      choices: [
        { label: '公道价全收下再送大伯两串热串', preview: '鲜度↑↑ / 良心↑↑ / 备货充足', fx: { money: -70, freshness: 20, conscience: 8, stockBonus: 10 } },
        { label: '使劲压价到半价收货', preview: '省本钱 / 鲜度↑ / 良心↓', fx: { money: -35, freshness: 14, conscience: -5, stockBonus: 8 } }
      ]
    }
  ];

  // ── 每5夜高潮生死考（Day 5 / 10 / 15 / 20 / 25） ─────────────────────────
  var BOSS_TRIALS = {
    5: {
      id: 'boss_day5',
      day: 5,
      title: '【第5夜生死考】夜市划线整治与首期摊位费',
      speaker: '夜市管理处老孙',
      role: '夜市片区负责人',
      mood: 'stern',
      body: '开摊满五夜，第一道生死坎到了！片区今晚收第一期规范摊位费与环保抽烟押金（¥380），同时严查无证摊贩。扛过去你就在这条街真正站稳脚跟！',
      choices: [
        { label: '痛快缴清摊位费并拿下黄金转角位', preview: '资金-380 / 口碑+12 / 永久客流升', fx: { money: -380, rep: 12, conscience: 6, bossCleared: 1 } },
        { label: '先交一半押金承诺做通宵补差额', preview: '资金-190 / 精力-16 / 口碑+4', fx: { money: -190, stamina: -16, rep: 4, bossCleared: 1 } },
        { label: '转战巷尾冷门小位避开高摊费', preview: '资金-80 / 口碑-6 / 稳住底线', fx: { money: -80, rep: -6, bossCleared: 1 } }
      ]
    },
    10: {
      id: 'boss_day10',
      day: 10,
      title: '【第10夜生死考】台风雷雨夜·鲜货滞销生死局',
      speaker: '气象预警广播',
      role: '突发极端天气',
      mood: 'angry',
      body: '暴雨倾盆大风掀棚！冷柜里囤着满满鲜羊肉和活生蚝，再卖不出去明早全得臭在箱里，今晚不破局就要血亏一大笔！',
      choices: [
        { label: '连夜发熟客群做「雨夜送串到楼下」', preview: '精力-18 / 救回鲜货大赚 / 口碑+14', fx: { money: 480, stamina: -18, freshness: 12, rep: 14, conscience: 6, bossCleared: 2 } },
        { label: '半价甩卖保本回笼流动资金', preview: '资金+220 / 鲜度清空 / 稳妥保命', fx: { money: 220, stamina: -6, rep: 4, bossCleared: 2 } },
        { label: '支起双层避雨棚硬守现场等雨停', preview: '租金耗资 / 雨后暴客盈利', fx: { money: 340, stamina: -12, rep: 7, bossCleared: 2 } }
      ]
    },
    15: {
      id: 'boss_day15',
      day: 15,
      title: '【第15夜生死考】连锁烧烤巨头半价砸盘狙击',
      speaker: '连锁店运营总监',
      role: '斜对门新店竞争对手',
      mood: 'sly',
      body: '斜对门新开了家资本连锁烧烤，挂出「羊肉串1元一串、啤酒免费喝」的横幅狂抢客流！街坊都盯着看你这家老摊怎么接招。',
      choices: [
        { label: '明档现场切鲜羊腿+免费试吃对决品质', preview: '资金-260 / 口碑+18 / 铁粉反超', fx: { money: -260, rep: 18, conscience: 10, revBonus: 720, bossCleared: 3 } },
        { label: '跟进打七折价格战拼流水', preview: '营收+420 / 精力-16 / 伤元气', fx: { money: 420, stamina: -16, rep: 3, bossCleared: 3 } },
        { label: '推出「深夜冰啤烤腰子买一送一」错位反击', preview: '稳健盈利+580 / 口碑+10', fx: { money: 580, stamina: -10, rep: 10, bossCleared: 3 } }
      ]
    },
    20: {
      id: 'boss_day20',
      day: 20,
      title: '【第20夜生死考】百人企业团建大单极限挑战',
      speaker: '科技园行政主管',
      role: '大客户代表',
      mood: 'excited',
      body: '附近园区突发百人庆功夜宵大单，点名要2小时内送达600串现烤精品串配50打冰啤！接住了名利双收，烤砸了口碑翻车！',
      choices: [
        { label: '全员火力全开双炉齐烤，死守黄金火候', preview: '精力-20 / 豪赚¥1680 / 口碑+16', fx: { money: 1680, stamina: -20, rep: 16, conscience: 6, bossCleared: 4 } },
        { label: '分批派送先保品质不贪急单', preview: '精力-10 / 稳收¥980 / 口碑+10', fx: { money: 980, stamina: -10, rep: 10, bossCleared: 4 } },
        { label: '拉上邻摊老友分成合作共吃大单', preview: '分润收¥1180 / 口碑+14 / 良心+10', fx: { money: 1180, stamina: -8, rep: 14, conscience: 10, bossCleared: 4 } }
      ]
    },
    25: {
      id: 'boss_day25',
      day: 25,
      title: '【第25夜终局大考】全城夜宵争霸赛·烟火一哥加冕夜',
      speaker: '城市美食节评委团',
      role: '全城食客与媒体',
      mood: 'excited',
      body: '最后一夜！整座城市的夜猫子、老街坊、工地兄弟与美食博主齐聚你的炭炉前，全城「烟火一哥」终局评选就在今宵揭晓！',
      choices: [
        { label: '拿出全部压箱底秘方，请老街坊共举冰啤', preview: '终局冲刺 / 营业额+2200 / 口碑+18', fx: { money: 2200, rep: 18, conscience: 12, stamina: -12, bossCleared: 5 } },
        { label: '推限量炭火尊享席位，冲刺全城营收纪录', preview: '终局冲刺 / 营业额+3200 / 精力-16', fx: { money: 3200, rep: 6, stamina: -16, bossCleared: 5 } }
      ]
    }
  };

  AIGCUtils.Data.SKEWERS = SKEWERS;
  AIGCUtils.Data.SHOP_TIERS = SHOP_TIERS;
  AIGCUtils.Data.UPGRADES = UPGRADES;
  AIGCUtils.Data.INDUSTRY_EVENTS = INDUSTRY_EVENTS;
  AIGCUtils.Data.BOSS_TRIALS = BOSS_TRIALS;
})();
