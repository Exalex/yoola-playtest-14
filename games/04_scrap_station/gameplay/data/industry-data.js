(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 6 大真实收荒品类（涵盖紫铜、黄铜、废铝、废纸板、旧空调拆机、老电机旧木料）
  var COMMODITIES = [
    {
      id: 'copper',
      slotKey: 'item-copper',
      name: '亮紫铜',
      unit: '捆',
      basePrice: 195,
      minPrice: 100,
      maxPrice: 390,
      volatility: 0.32,
      decayWeight: 0.2,
      accent: '#EE8C42',
      tag: '高波暴利'
    },
    {
      id: 'brass',
      slotKey: 'item-brass',
      name: '黄铜阀件',
      unit: '箱',
      basePrice: 145,
      minPrice: 80,
      maxPrice: 280,
      volatility: 0.25,
      decayWeight: 0.2,
      accent: '#E5B84B',
      tag: '水暖硬货'
    },
    {
      id: 'aluminum',
      slotKey: 'item-aluminum',
      name: '生熟废铝',
      unit: '袋',
      basePrice: 88,
      minPrice: 48,
      maxPrice: 170,
      volatility: 0.24,
      decayWeight: 0.3,
      accent: '#9CB8D4',
      tag: '工业刚需'
    },
    {
      id: 'cardboard',
      slotKey: 'item-cardboard',
      name: '干废纸板',
      unit: '摞',
      basePrice: 38,
      minPrice: 18,
      maxPrice: 82,
      volatility: 0.23,
      decayWeight: 1.5,
      accent: '#CFA062',
      tag: '走量怕潮'
    },
    {
      id: 'ac_unit',
      slotKey: 'item-appliance',
      name: '旧空调拆机',
      unit: '台',
      basePrice: 265,
      minPrice: 145,
      maxPrice: 510,
      volatility: 0.30,
      decayWeight: 0.8,
      accent: '#5DB5D6',
      tag: '铜管暴利'
    },
    {
      id: 'motor_old',
      slotKey: 'item-cabinet',
      name: '老电机旧柜',
      unit: '件',
      basePrice: 340,
      minPrice: 185,
      maxPrice: 690,
      volatility: 0.34,
      decayWeight: 0.7,
      accent: '#C47748',
      tag: '拆芯翻新'
    }
  ];

  // 10 件珍稀废品与老物件图鉴（跨局持久保存）
  var TREASURES = [
    {
      id: 'motor',
      slotKey: 'treasure-motor',
      name: '无氧纯铜大电机',
      rarity: 'rare',
      rarityLabel: '拆机尖货',
      baseValue: 720,
      color: '#F39A4A',
      desc: '砸开厚锈铸铁壳，里头竟是足秤无氧紫铜绕组！'
    },
    {
      id: 'ac_evap',
      slotKey: 'treasure-copper-coil',
      name: '老式双排紫铜蒸发器',
      rarity: 'rare',
      rarityLabel: '拆机尖货',
      baseValue: 860,
      color: '#FF9E57',
      desc: '二十年前老柜机拆下的加厚紫铜管，单拆铜料就翻三倍！'
    },
    {
      id: 'caliper',
      slotKey: 'treasure-caliper',
      name: '军工黄铜游标卡尺',
      rarity: 'rare',
      rarityLabel: '厂房旧藏',
      baseValue: 980,
      color: '#E7C15A',
      desc: '老机械厂精密量具，刻度丝毫不差，藏家出高价求购！'
    },
    {
      id: 'console',
      slotKey: 'treasure-console',
      name: '原盒红白卡带主机',
      rarity: 'rare',
      rarityLabel: '怀旧绝版',
      baseValue: 1120,
      color: '#52C9B2',
      desc: '泡沫盒说明书全套在，连双柄都崭新如初！'
    },
    {
      id: 'sewing',
      slotKey: 'treasure-sewing',
      name: '金标铸铁脚踏缝纫机',
      rarity: 'epic',
      rarityLabel: '镇店老物件',
      baseValue: 1420,
      color: '#D8A45C',
      desc: '描金双狮徽标亮如当年，复古陈列馆立马抢着收！'
    },
    {
      id: 'clock',
      slotKey: 'treasure-clock',
      name: '三五牌黄铜机械座钟',
      rarity: 'epic',
      rarityLabel: '镇店老物件',
      baseValue: 1780,
      color: '#FFD15C',
      desc: '发条上满准点叮当报时，纯黄铜齿轮丝毫不卡！'
    },
    {
      id: 'alloy_part',
      slotKey: 'treasure-alloy',
      name: '特种铍青铜航空阀芯',
      rarity: 'epic',
      rarityLabel: '特种稀料',
      baseValue: 2250,
      color: '#69C6FF',
      desc: '老机电厂报废库存里的稀有高导特种合金，冶炼厂专车抢购！'
    },
    {
      id: 'bronze',
      slotKey: 'treasure-bronze',
      name: '双耳三足青铜老香炉',
      rarity: 'epic',
      rarityLabel: '镇店老物件',
      baseValue: 2680,
      color: '#34D3A9',
      desc: '绿锈包浆沉手温润，款识清晰，行家一眼开出天价！'
    },
    {
      id: 'camphor_box',
      slotKey: 'treasure-camphor',
      name: '清末铜锁雕花樟木箱',
      rarity: 'legend',
      rarityLabel: '传世绝品',
      baseValue: 3280,
      color: '#F5B056',
      desc: '开箱满屋樟香不散，鱼尾铜合页与双喜锁扣完好无损！'
    },
    {
      id: 'rosewood',
      slotKey: 'treasure-rosewood',
      name: '老雕花黄花梨传家匣',
      rarity: 'legend',
      rarityLabel: '传世绝品',
      baseValue: 4100,
      color: '#FFB84D',
      desc: '榫卯严丝合缝，鬼脸纹如山水流云，拆出一件直接翻盘！'
    }
  ];

  // 6 条真实收荒防骗行家秘笈（图鉴持久化）
  var FRAUD_TRICKS = [
    { id: 'magnet_copper', name: '强磁刮皮辨铜包铝', desc: '线头切口一刮发白、强磁微吸，就是铜包铝冒充亮紫铜。' },
    { id: 'pinch_cardboard', name: '手捏回弹测注水纸板', desc: '纸箱芯发凉发软、一捏渗水痕，专挑中层夹心压水秤。' },
    { id: 'knock_motor', name: '掂重听声识空心电机', desc: '外壳刷漆崭新却轻飘发空，多半早被抽光铜线填了水泥。' },
    { id: 'ac_pipe_check', name: '割口查旧空调铝管', desc: '部分翻新旧机把紫铜连接管换成了刷漆铝管，切口立现原形。' },
    { id: 'steel_drop', name: '药水点测分304与201', desc: '不锈钢真伪肉眼难辨，一滴锰检药水变红的就是廉价201料。' },
    { id: 'nameplate_alloy', name: '看老铭牌识特种合金', desc: '老国营厂军工铭牌件常含铍铜钨钢，按普通废铁称就亏大了。' }
  ];

  // 3 类盲收旧货堆模板
  var PILE_TEMPLATES = [
    {
      id: 'alley',
      name: '城中村老宅堆',
      tag: '易出老木匣/怀旧物件',
      baseCost: 190,
      color: '#C78A4E'
    },
    {
      id: 'factory',
      name: '拆迁厂房废料堆',
      tag: '易出紫铜管/特种电机',
      baseCost: 270,
      color: '#5B8FB9'
    },
    {
      id: 'market',
      name: '旧货集市杂物堆',
      tag: '高几率绝版老物件',
      baseCost: 350,
      color: '#46A88D'
    }
  ];

  // 3 种真实盲收骗局类型
  var FRAUD_TRAPS = [
    {
      id: 'copper_clad_alu',
      trickId: 'magnet_copper',
      name: '铜包铝冒充亮紫铜',
      shortHint: '警惕! 铜包铝骗局',
      bustedText: '你一刀刮开线皮露出白铝芯，当场揭穿铜包铝骗局，对方赔付违约银元！',
      trappedText: '切开才发觉外红内白竟是铜包铝！按废铝处理亏了本钱，长了个大教训！'
    },
    {
      id: 'wet_cardboard',
      trickId: 'pinch_cardboard',
      name: '夹心注水湿纸板',
      shortHint: '警惕! 注水纸板秤',
      bustedText: '你伸手插进纸板夹层一摸全是冷水，揪出注水压秤猫腻，反拿赔偿还涨口碑！',
      trappedText: '拆开捆绳里层全是浇透的湿烂纸板，纸厂拒收只能晒干贱卖！'
    },
    {
      id: 'hollow_motor',
      trickId: 'knock_motor',
      name: '水泥灌芯空心电机',
      shortHint: '警惕! 空心假电机',
      bustedText: '你一锤敲在端盖声音沉闷，拆盖倒出半斤水泥块，当场识破空心假电机！',
      trappedText: '砸开电机外壳傻眼了——里头铜绕组早被抽空，全灌了河沙水泥压秤！'
    }
  ];

  // 18 条真实大盘快讯
  var MARKET_NEWS = [
    { commodityId: 'copper', dir: 1, text: '电缆厂急补无氧铜杆订单，亮紫铜收购价强势飙升！' },
    { commodityId: 'copper', dir: -1, text: '港口废铜集中清关放量，亮紫铜迎来低位抄底窗！' },
    { commodityId: 'brass', dir: 1, text: '卫浴铸造厂旺季抢料，黄铜阀件报价全线走高！' },
    { commodityId: 'brass', dir: -1, text: '老旧小区集中换水表，黄铜阀件货源充足价偏低。' },
    { commodityId: 'aluminum', dir: 1, text: '新能源型材厂满产收熟铝，生熟废铝行情节节攀升！' },
    { commodityId: 'aluminum', dir: -1, text: '再生铝锭库存高位整理，废铝处于低吸建仓区间。' },
    { commodityId: 'cardboard', dir: 1, text: '电商大促瓦楞原纸告急，干废纸板打包站抢着收！' },
    { commodityId: 'cardboard', dir: -1, text: '阴雨天纸厂严控含水率，废纸板门市报价小幅回落。' },
    { commodityId: 'ac_unit', dir: 1, text: '空调铜管拆解利润走高，整机旧空调抢收价暴涨！' },
    { commodityId: 'ac_unit', dir: -1, text: '写字楼集中换装中央空调，旧空调拆机件便宜放货！' },
    { commodityId: 'motor_old', dir: 1, text: '老厂重型电机与复古木柜双热，收货价应声大涨！' },
    { commodityId: 'motor_old', dir: -1, text: '老街改造批量清仓，老电机与旧木料低价甩卖！' },
    { commodityId: 'copper', dir: 1, text: '伦铜夜盘跳空拉升，本地冶炼厂连夜上调紫铜牌价！' },
    { commodityId: 'ac_unit', dir: 1, text: '老式双排铜管柜机一机难求，旧空调拆机价创新高！' },
    { commodityId: 'cardboard', dir: 1, text: '周边大纸厂高价收一级黄板纸，干纸板出货正当时！' },
    { commodityId: 'brass', dir: 1, text: '五金厂回炉急缺H59黄铜料，黄铜阀件溢价收货！' },
    { commodityId: 'aluminum', dir: -1, text: '门窗厂集中清出断桥铝边角料，废铝现阶段偏便宜。' },
    { commodityId: 'motor_old', dir: 1, text: '铜绕组拆解行家齐聚收货，老电机旧柜报价飙红！' }
  ];

  // 32 个本作专属行业事件（真收荒门道、行业行话、四维权衡、绝无重复凑数）
  var INDUSTRY_EVENTS = [
    {
      id: 'ev_01_copper_clad',
      title: '切口发白的“光亮紫铜”',
      speaker: '外地游商',
      portrait: 'rival',
      mood: 'scheming',
      category: '防骗交锋',
      minDay: 2,
      maxDay: 24,
      body: '一名陌生面包车司机卸下五捆亮闪闪的“剥皮光亮紫铜”，喊价只比行情低两成，催着你赶紧过磅结账走人。',
      choices: [
        {
          label: '拿斜口钳剪开线芯刮皮验货',
          tags: ['精力↓', '防骗↑', '避坑赚赔偿'],
          effects: { energy: -10, fraudSense: 8, rep: 5, funds: 260, unlockTrick: 'magnet_copper', bustFraud: true },
          outcome: '一剪开线芯白晃晃全是铝！你当场揪出铜包铝骗局，对方怕惊动街坊赔了误工费灰溜溜跑了。'
        },
        {
          label: '图便宜按八折先收下两捆试试',
          tags: ['资金↓', '口碑↓', '惨吃暗亏'],
          effects: { funds: -320, rep: -4, fraudSense: 3 },
          outcome: '拉进院里一称轻得离谱，全是镀铜铝线！回炉厂只给废铝价，白白折了三百多银元。'
        }
      ]
    },
    {
      id: 'ev_02_wet_cardboard',
      title: '沉得蹊跷的黄板纸箱',
      speaker: '夜市收荒贩',
      portrait: 'worker',
      mood: 'worried',
      category: '防骗交锋',
      minDay: 2,
      maxDay: 24,
      body: '一车捆得严严实实的瓦楞纸板过地磅居然压出一千二百斤，外层晒得干干爽爽，可车厢底下却隐约滴着浑水。',
      choices: [
        {
          label: '割绳抽查中层，按含水率扣杂',
          tags: ['精力↓', '口碑↑', '防骗↑'],
          effects: { energy: -8, rep: 6, fraudSense: 7, funds: 180, unlockTrick: 'pinch_cardboard', bustFraud: true },
          outcome: '抽出一看里头夹着浇透水的烂纸板和两块红砖！你立下“不收水货”规矩，街坊直夸行家。'
        },
        {
          label: '看在熟面孔份上睁一只眼收了',
          tags: ['资金↓', '干燥度↓', '库存+'],
          effects: { funds: -160, freshness: -18, stockAdd: { id: 'cardboard', qty: 4 } },
          outcome: '湿纸板一进库把旁边好纸箱全捂潮了，院里干燥度骤降，纸厂老板还扣了你的水杂秤。'
        }
      ]
    },
    {
      id: 'ev_03_ac_dismantle',
      title: '老宾馆淘汰二十台定频空调',
      speaker: '宾馆后勤老周',
      portrait: 'neighbor',
      mood: 'happy',
      category: '拆机暴利',
      minDay: 3,
      maxDay: 24,
      body: '路口老宾馆翻新，淘汰一批二十年前的老式定频空调，外机死沉。懂行的人都知道，老定频冷凝器全是加厚纯紫铜管！',
      choices: [
        {
          label: '通宵亲手割管拆压缩机卖纯铜',
          tags: ['资金↑↑', '精力↓↓', '口碑↑'],
          effects: { funds: 680, energy: -24, rep: 5, unlockTrick: 'ac_pipe_check' },
          outcome: '拧开散热片全是亮红加厚紫铜管！单拆紫铜与纯铜压缩机就净赚一笔大横财！'
        },
        {
          label: '按整机收进仓库等行情大涨再出',
          tags: ['资金↓', '空调库存+3', '精力微耗'],
          effects: { funds: -420, energy: -6, stockAdd: { id: 'ac_unit', qty: 3 } },
          outcome: '三台足料老空调稳稳入库，留着精力盯大盘，待铜价一拉升就能整机高位套现。'
        }
      ]
    },
    {
      id: 'ev_04_hollow_motor',
      title: '刷着新漆的“矿山大电机”',
      speaker: '二手掮客',
      portrait: 'rival',
      mood: 'scheming',
      category: '防骗交锋',
      minDay: 3,
      maxDay: 24,
      body: '二手掮客拉来两台刚喷过蓝漆的“重型纯铜电机”，满嘴跑火车说里头至少能拆出六十斤无氧紫铜丝。',
      choices: [
        {
          label: '抡锤敲壳听声，拧开端盖验绕组',
          tags: ['精力↓', '防骗↑', '揭穿赚口碑'],
          effects: { energy: -10, fraudSense: 8, rep: 6, funds: 220, unlockTrick: 'knock_motor', bustFraud: true },
          outcome: '端盖一卸掉出一堆水泥块！铜线早被抽干换了铝片，你当众拆穿骗局，周边同行全服气。'
        },
        {
          label: '怕得罪掮客，降点价收一台拆拆看',
          tags: ['资金↓', '精力↓'],
          effects: { funds: -280, energy: -8, fraudSense: 4 },
          outcome: '拆开果然是水泥灌芯空心壳，只卖了点废铸铁钱，暗暗记下“新漆盖老壳必有鬼”。'
        }
      ]
    },
    {
      id: 'ev_05_304_steel',
      title: '餐馆拆迁的不锈钢厨具',
      speaker: '餐馆老板娘',
      portrait: 'neighbor',
      mood: 'worried',
      category: '行家鉴宝',
      minDay: 3,
      maxDay: 24,
      body: '闭店大排档清出一整套不锈钢操作台和汤桶，老板娘一口咬定当年花大价钱买的食品级304，要按高价结算。',
      choices: [
        {
          label: '掏出锰检药水当场滴测分档过磅',
          tags: ['口碑↑', '防骗↑', '稳赚差价'],
          effects: { funds: 340, rep: 5, fraudSense: 6, energy: -6, unlockTrick: 'steel_drop' },
          outcome: '药水一点，汤桶不变色是真304，操作台瞬间变红是201！分档按质定价，老板娘心服口服。'
        },
        {
          label: '全按304高价收下图个爽快口碑',
          tags: ['资金↓', '口碑↑↑', '良心↑'],
          effects: { funds: -200, rep: 10, conscience: 6 },
          outcome: '虽多贴了点本钱，但老板娘逢人便夸你敞亮不欺生，连带介绍来好几家商铺的长期废料。'
        }
      ]
    },
    {
      id: 'ev_06_scale_calib',
      title: '电子地磅偏了半斤',
      speaker: '伙计阿明',
      portrait: 'worker',
      mood: 'worried',
      category: '良心经营',
      minDay: 2,
      maxDay: 23,
      body: '收摊清点时阿明发现，新装的电子地磅底下卡了块碎铁片，每次过磅都会少显两斤，今天好几个散户都没察觉。',
      choices: [
        {
          label: '连夜清理校准，贴告示给街坊补差价',
          tags: ['资金↓', '口碑↑↑', '良心↑↑'],
          effects: { funds: -140, rep: 12, conscience: 10, energy: -6 },
          outcome: '第二天街坊领到补退的零钱感动坏了，“巷口废品站一两不缺”的金字招牌传遍三条街！'
        },
        {
          label: '悄悄抠掉铁片算了，就当没发生过',
          tags: ['精力微耗', '良心↓'],
          effects: { energy: -4, conscience: -8, rep: -2 },
          outcome: '地磅是修好了，可昨晚多扣的几十斤秤心里总觉得不踏实。'
        }
      ]
    },
    {
      id: 'ev_07_rain_tarp',
      title: '午后突降雷阵雨',
      speaker: '伙计阿明',
      portrait: 'worker',
      mood: 'worried',
      category: '货场应急',
      minDay: 2,
      maxDay: 24,
      body: '天色瞬间压黑，豆大雨点噼里啪啦砸下来！院里刚收的干废纸板和几台老电机还露天码在空地上。',
      choices: [
        {
          label: '冒雨拉加厚防雨苫布，垫高纸板垛',
          tags: ['干燥度↑↑', '精力↓', '资金微出'],
          effects: { freshness: 24, energy: -16, funds: -80 },
          outcome: '淋成落汤鸡总算把整院货保住了，纸板干爽如初，隔壁站泡汤的货反而把明天纸价顶高了！'
        },
        {
          label: '只盖紫铜电机，纸板淋湿算了',
          tags: ['干燥度↓↓', '省精力'],
          effects: { freshness: -20, energy: -4 },
          outcome: '核心金属保住了，可一垛干纸板淋得发软，明天出货怕是要被纸厂扣掉不少水分秤。'
        }
      ]
    },
    {
      id: 'ev_08_wire_stripper',
      title: '二手全自动剥线机转让',
      speaker: '邻镇站长',
      portrait: 'neighbor',
      mood: 'happy',
      category: '设备升级',
      minDay: 4,
      maxDay: 20,
      body: '邻镇一家小站转行，八成新的双刀剥铜线机急转！有了它，废电缆不用火烧直接出光亮铜米，环保又多卖两成价。',
      choices: [
        {
          label: '咬牙买下剥线机，告别烧线灰',
          tags: ['资金↓', '口碑↑', '紫铜行情↑'],
          effects: { funds: -480, rep: 8, conscience: 6, priceBoost: { id: 'copper', pct: 18 } },
          outcome: '咔咔一过机，黑胶皮瞬间吐出金灿灿光亮铜丝！冶炼厂当场给你的紫铜开出高价牌！'
        },
        {
          label: '留住周转金，手工剥线先撑着',
          tags: ['资金不变', '精力↓'],
          effects: { energy: -10, funds: 120 },
          outcome: '省下了设备本钱，自己抡美工刀剥出几捆亮铜丝，虽然手酸但账面稳当。'
        }
      ]
    },
    {
      id: 'ev_09_fire_check',
      title: '片区消防突击查堆垛',
      speaker: '消防李科长',
      portrait: 'official',
      mood: 'worried',
      category: '合规经营',
      minDay: 5,
      maxDay: 24,
      body: '片区安全检查组突击上门，盯着你院里紧挨配电箱的废纸板堆皱紧眉头：“可燃物距电箱不足三米，必须整改！”',
      choices: [
        {
          label: '立刻配齐干粉灭火器，重码防火通道',
          tags: ['资金↓', '精力↓', '口碑↑↑'],
          effects: { funds: -220, energy: -12, rep: 10, freshness: 12 },
          outcome: '整改利索规范，检查组把你列为片区安全标杆站，以后大厂清废料都优先放行给你！'
        },
        {
          label: '嘴上答应先拖几天，凑合糊弄过去',
          tags: ['口碑↓↓', '罚款风险'],
          effects: { funds: -380, rep: -10, conscience: -5 },
          outcome: '三天后复查撞个正着，直接开了整改罚单还贴了黄牌警示，真是因小失大！'
        }
      ]
    },
    {
      id: 'ev_10_stolen_cable',
      title: '深夜来路不明的崭新铜缆',
      speaker: '蒙面男子',
      portrait: 'rival',
      mood: 'scheming',
      category: '良心红线',
      minDay: 4,
      maxDay: 23,
      body: '快打烊时有人骑无牌摩托扛来三卷崭新粗铜电缆，切口还带着工地专用油漆标，压低声音愿按市场价三折急出。',
      choices: [
        {
          label: '严词拒收并记下车特征报给片区保安',
          tags: ['良心↑↑', '口碑↑↑', '避开大祸'],
          effects: { conscience: 12, rep: 10, funds: 200 },
          outcome: '果然是工地失窃电缆！派出所表扬你守法有原则，还发了治安配合奖，园区信任度飙升！'
        },
        {
          label: '贪图三折暴利偷偷收进暗仓',
          tags: ['资金↑↑', '良心↓↓', '口碑↓↓'],
          effects: { funds: 720, conscience: -20, rep: -14 },
          outcome: '虽然倒手捞了一笔横财，但半夜查赃吓出一身冷汗，街坊风声也变得不大对劲。'
        }
      ]
    },
    {
      id: 'ev_11_old_books',
      title: '旧书报堆里翻出泛黄邮册',
      speaker: '王婶',
      portrait: 'neighbor',
      mood: 'happy',
      category: '街坊人情',
      minDay: 2,
      maxDay: 22,
      body: '街坊王婶按废纸价卖了一麻袋旧书报，你分拣时发现夹底竟有一本八十年代纪念邮票册，品相极好。',
      choices: [
        {
          label: '主动叫住王婶，按收藏行价补给差价',
          tags: ['资金微出', '口碑↑↑', '良心↑↑'],
          effects: { funds: 240, rep: 12, conscience: 10 },
          outcome: '王婶拉着你的手连声道谢，把邮册折价托你代出，第二天把整栋楼的老住户全领来卖铜卖铁！'
        },
        {
          label: '一声不吭收进自己口袋卖给古玩摊',
          tags: ['资金↑↑', '良心↓'],
          effects: { funds: 560, conscience: -10, rep: -4 },
          outcome: '邮册悄悄卖了五百多银元，可回头见了王婶总有点不敢抬头对视。'
        }
      ]
    },
    {
      id: 'ev_12_copper_rumor',
      title: '业内群传“冶炼厂停炉检修”',
      speaker: '大货车老陈',
      portrait: 'worker',
      mood: 'worried',
      category: '行情博弈',
      minDay: 3,
      maxDay: 22,
      body: '拉货司机老陈抽着烟透风：“省里两家大铜厂传闻月底检修，明天废紫铜说不定要大涨，也可能是大户放风出货！”',
      choices: [
        {
          label: '花点茶水费托熟人核实排产表',
          tags: ['资金微出', '紫铜暴涨+', '稳操胜券'],
          effects: { funds: -90, priceBoost: { id: 'copper', pct: 24 }, energy: -5 },
          outcome: '核实属实！冶炼厂赶检修前疯狂抢备紫铜库存，你的亮紫铜报价直接拉出大阳线！'
        },
        {
          label: '不信小道消息，稳健把仓里货翻晒整备',
          tags: ['干燥度↑', '精力↑'],
          effects: { freshness: 15, energy: 12 },
          outcome: '你稳坐钓鱼台，趁空档把仓库拾掇得干爽利索，精力也跟着缓过来了。'
        }
      ]
    },
    {
      id: 'ev_13_broken_baler',
      title: '液压打包机油管崩了',
      speaker: '伙计阿明',
      portrait: 'worker',
      mood: 'worried',
      category: '设备突发',
      minDay: 6,
      maxDay: 24,
      body: '正赶着把一院纸板打成方包发车，液压打包机“砰”一声崩了高压油管，废纸堆得满院转不开身！',
      choices: [
        {
          label: '立刻请机修师傅换原装高压管',
          tags: ['资金↓', '干燥度↑', '口碑↑'],
          effects: { funds: -260, freshness: 16, rep: 4 },
          outcome: '两小时修好如初，打包方正紧实，来拉货的纸厂司机夸你这包码得最省运费！'
        },
        {
          label: '自己缠生料带凑合顶着，人工捆绳',
          tags: ['精力↓↓', '省本钱'],
          effects: { energy: -22, funds: 90 },
          outcome: '省了修理费，可累得腰酸背痛，手掌都勒出一道道麻绳红印。'
        }
      ]
    },
    {
      id: 'ev_14_brass_valves',
      title: '老供暖站拆出成筐黄铜阀门',
      speaker: '工程队赵工',
      portrait: 'official',
      mood: 'happy',
      category: '大单直采',
      minDay: 4,
      maxDay: 23,
      body: '供暖管网改造，赵工手头有两百斤老式厚壁黄铜闸阀，嫌挨个去锈麻烦，问你敢不敢一口价整批包圆。',
      choices: [
        {
          label: '当场用锉刀试亮色，爽快包圆囤货',
          tags: ['资金↓', '黄铜库存+4', '口碑↑'],
          effects: { funds: -390, stockAdd: { id: 'brass', qty: 4 }, rep: 5, energy: -8 },
          outcome: '一锉下去金黄透亮，全是高纯度H62黄铜！四箱硬货稳稳进仓，逢高一抛就是暴利！'
        },
        {
          label: '只帮赵工代销抽一成中间费',
          tags: ['资金↑', '零风险'],
          effects: { funds: 260, energy: -4 },
          outcome: '不压本钱稳赚两百六银元介绍费，赵工记住了你的靠谱，下次有大活还找你。'
        }
      ]
    },
    {
      id: 'ev_15_alu_window',
      title: '断桥铝门窗边角料甩卖',
      speaker: '门窗厂小吴',
      portrait: 'worker',
      mood: 'happy',
      category: '拆解门道',
      minDay: 3,
      maxDay: 23,
      body: '装修旺季，门窗厂堆满带隔热胶条和铁螺丝的断桥铝切段。带胶条卖价贱，扒净隔热条按纯6063熟铝卖能翻近一倍！',
      choices: [
        {
          label: '加班拔铁钉拆胶条，提纯成6063光铝',
          tags: ['资金↑↑', '精力↓', '废铝行情↑'],
          effects: { funds: 440, energy: -16, priceBoost: { id: 'aluminum', pct: 16 } },
          outcome: '分拣出来的银白光铝条在太阳下晃眼，铝锭厂抢着高价拉走！'
        },
        {
          label: '按毛料直接囤两袋进仓周转',
          tags: ['资金↓', '废铝库存+3'],
          effects: { funds: -180, stockAdd: { id: 'aluminum', qty: 3 } },
          outcome: '低成本收了三袋废铝，省时省力，留着大盘走强时顺势出货。'
        }
      ]
    },
    {
      id: 'ev_16_grandma_cart',
      title: '八旬拾荒阿婆推车爬坡',
      speaker: '拾荒陈阿婆',
      portrait: 'granny',
      mood: 'worried',
      category: '市井温情',
      minDay: 2,
      maxDay: 24,
      body: '烈日当头，八旬陈阿婆拉着一板车矿泉水瓶和碎纸壳，在巷口陡坡喘得直不起腰，车轮还卡进了排水沟。',
      choices: [
        {
          label: '冲上去帮推车，高出一成收货还送绿豆汤',
          tags: ['资金微出', '精力↓', '口碑↑↑', '良心↑↑'],
          effects: { funds: -60, energy: -8, rep: 11, conscience: 12 },
          outcome: '阿婆眼眶红红地谢了又谢，路过街坊拍下称赞，你站里一下午客流络绎不绝！'
        },
        {
          label: '按正常行价收货，客客气气结清',
          tags: ['资金微进', '平稳'],
          effects: { funds: 90, conscience: 2 },
          outcome: '公道交易不占便宜，阿婆拿了银元高高兴兴回去了。'
        }
      ]
    },
    {
      id: 'ev_17_circuit_board',
      title: '老网吧淘汰一批主板电源',
      speaker: '网吧老板',
      portrait: 'neighbor',
      mood: 'happy',
      category: '拆机鉴宝',
      minDay: 5,
      maxDay: 24,
      body: '街角开了十五年的老网吧彻底升级，清出四十台厚重主机箱，里头老电源沉甸甸，主板金手指亮闪闪！',
      choices: [
        {
          label: '细拆金手指主板与电源铜线圈',
          tags: ['资金↑↑', '精力↓', '防骗↑'],
          effects: { funds: 580, energy: -18, fraudSense: 5 },
          outcome: '老式台达电源里全是足料紫铜线圈，加上高含金量旧主板，电子拆解商直接给满高价！'
        },
        {
          label: '按统货秤直接倒给下家赚快差价',
          tags: ['资金↑', '省精力'],
          effects: { funds: 280, energy: -4 },
          outcome: '不费吹灰之力倒手落袋二百八银元，留足体力迎接下一波大行情。'
        }
      ]
    },
    {
      id: 'ev_18_neighbor_noise',
      title: '楼上住户投诉装卸吵人',
      speaker: '居委会张姐',
      portrait: 'neighbor',
      mood: 'worried',
      category: '街坊关系',
      minDay: 6,
      maxDay: 23,
      body: '最近大车进出频繁，砸电机拆铜管的叮当声吵醒了午休住户，居委会张姐上门沟通，气氛有些紧张。',
      choices: [
        {
          label: '铺橡胶减震垫，定下午休静音时段',
          tags: ['资金↓', '口碑↑↑', '良心↑'],
          effects: { funds: -180, rep: 12, conscience: 8 },
          outcome: '砸料底下垫了厚轮胎皮，声音立减大半！住户气消了，还主动把家里旧家电全送来。'
        },
        {
          label: '硬顶一句“办了执照白天干活怕啥”',
          tags: ['口碑↓↓', '省本钱'],
          effects: { rep: -12, conscience: -6 },
          outcome: '话虽硬气，可往后街坊们宁可多走两里地也不愿进你院子卖废品了。'
        }
      ]
    },
    {
      id: 'ev_19_factory_alloy',
      title: '老国营厂铭牌报废阀体',
      speaker: '退休库管员',
      portrait: 'master',
      mood: 'happy',
      category: '行家鉴宝',
      minDay: 7,
      maxDay: 24,
      body: '一批带着模糊铝制铭牌的旧工业阀体混在废铁堆里被拉来，表面黑漆漆的，普通废品站全按一块五一斤的生铁收。',
      choices: [
        {
          label: '擦净老铭牌用强磁测试，识出特种合金',
          tags: ['资金↑↑', '防骗↑', '解锁秘笈'],
          effects: { funds: 760, fraudSense: 8, energy: -10, unlockTrick: 'nameplate_alloy' },
          outcome: '强磁完全不吸，铭牌刻着稀有耐蚀镍铜牌号！按特种合金交冶炼厂，翻了整整十五倍！'
        },
        {
          label: '当普通废铁混装直接转手',
          tags: ['资金微进'],
          effects: { funds: 150 },
          outcome: '匆匆按废铁出掉了，事后听说下家拆出特种合金大赚一笔，懊恼拍大腿！'
        }
      ]
    },
    {
      id: 'ev_20_night_shift',
      title: '钢厂连夜加价急收亮铜',
      speaker: '钢厂采购员',
      portrait: 'official',
      mood: 'happy',
      category: '大盘风口',
      minDay: 5,
      maxDay: 24,
      body: '傍晚接到采购电话：邻市冶炼厂连夜缺料保炉温，明天一早开秤亮紫铜与黄铜全线提价抢收！',
      choices: [
        {
          label: '连夜整理货场备齐干货，迎接明日冲高',
          tags: ['紫铜大涨+', '干燥度↑', '精力↓'],
          effects: { priceBoost: { id: 'copper', pct: 26 }, freshness: 14, energy: -12 },
          outcome: '货场紫铜码得整整齐齐，次日大盘一开果然冲上高位！'
        },
        {
          label: '按原价先出点现货落袋为安，早点歇息',
          tags: ['资金↑', '精力↑'],
          effects: { funds: 320, energy: 15 },
          outcome: '稳字当头先落袋三百二银元，睡个踏实觉养足精神。'
        }
      ]
    },
    {
      id: 'ev_21_old_bicycle',
      title: '废铁堆里的二八凤凰老单车',
      speaker: '拆迁队小哥',
      portrait: 'worker',
      mood: 'happy',
      category: '捡漏奇遇',
      minDay: 3,
      maxDay: 22,
      body: '拆迁队拉来一车杂铁，底下压着一辆七十年代双杠二八老单车，全铜车铃锃亮，原厂漆面居然还能擦出来！',
      choices: [
        {
          label: '除锈上油翻新，转给复古影视道具组',
          tags: ['资金↑↑', '精力↓', '口碑↑'],
          effects: { funds: 620, energy: -14, rep: 5 },
          outcome: '擦得油光水滑一拍照，复古道具组一眼相中，比当废铁卖足足多出二十倍价！'
        },
        {
          label: '拆下黄铜车铃留用，车架直接卖废铁',
          tags: ['资金↑', '黄铜+1'],
          effects: { funds: 180, stockAdd: { id: 'brass', qty: 1 } },
          outcome: '利索拆完省心省力，稳赚一笔小利。'
        }
      ]
    },
    {
      id: 'ev_22_battery_acid',
      title: '破损老电瓶渗液隐患',
      speaker: '伙计阿明',
      portrait: 'worker',
      mood: 'worried',
      category: '环保合规',
      minDay: 6,
      maxDay: 23,
      body: '收来的一批废电瓶里有三组外壳裂了缝，稀酸渗在水泥地上直冒白沫。有黑心贩子教唆你“倒进下水道省处理费”。',
      choices: [
        {
          label: '掏钱请危废合规车密封收运，严守底线',
          tags: ['资金↓', '良心↑↑', '口碑↑↑'],
          effects: { funds: -240, conscience: 12, rep: 10, freshness: 10 },
          outcome: '环保巡查恰巧路过，见你规范建了防渗托盘大加赞赏，推荐你对接大型正规蓄电池厂！'
        },
        {
          label: '偷偷冲水排走，省下危废处置费',
          tags: ['省钱', '良心↓↓', '口碑↓↓'],
          effects: { funds: 120, conscience: -18, rep: -14 },
          outcome: '刺鼻气味顺着阴沟冒出来，街坊议论纷纷，你的口碑狠狠跌了一截。'
        }
      ]
    },
    {
      id: 'ev_23_apprentice',
      title: '踏实小伙上门求学收荒',
      speaker: '返乡小伙阿强',
      portrait: 'worker',
      mood: 'happy',
      category: '团队壮大',
      minDay: 8,
      maxDay: 22,
      body: '老家来的踏实小伙想跟着你学看金属成色、学拆空调铜管，不怕脏不怕累，管饭就行。',
      choices: [
        {
          label: '收下当学徒，开足工钱手把手带',
          tags: ['资金↓', '精力↑↑', '口碑↑'],
          effects: { funds: -200, energy: 28, rep: 8, conscience: 6 },
          outcome: '多了个得力帮手替你扛包过磅，你一下子轻松大半，看行情拆旧货更有余力了！'
        },
        {
          label: '人手够用，请他吃碗面婉言谢绝',
          tags: ['资金微出', '良心↑'],
          effects: { funds: -30, conscience: 4, rep: 3 },
          outcome: '小伙感激你的实在，临走还把村口几家准备拆旧厂的线报免费留给了你。'
        }
      ]
    },
    {
      id: 'ev_24_antique_dealer',
      title: '古玩市场行家登门淘货',
      speaker: '古玩老马',
      portrait: 'official',
      mood: 'scheming',
      category: '鉴宝博弈',
      minDay: 9,
      maxDay: 24,
      body: '古玩贩子老马盯上你角落里一只带铜活页的老樟木箱，轻描淡写报价三百：“就一破木箱子，卖我吧。”',
      choices: [
        {
          label: '细看榫卯与包浆，咬死行情绝不贱卖',
          tags: ['资金↑↑', '防骗↑', '拆穿压价'],
          effects: { funds: 780, fraudSense: 6, rep: 4 },
          outcome: '你随口点出这是全榫卯老樟木配鱼尾铜页，老马脸色一变，乖乖加价到七百八才拿走！'
        },
        {
          label: '不愿耗神纠缠，四百银元痛快出手',
          tags: ['资金↑', '省心'],
          effects: { funds: 400, energy: 6 },
          outcome: '落袋四百银元清出库位，省心省力继续盯紧主业金属大盘。'
        }
      ]
    },
    {
      id: 'ev_25_price_war',
      title: '新开废品站贴单疯狂抢客',
      speaker: '伙计阿明',
      portrait: 'worker',
      mood: 'worried',
      category: '商业竞争',
      minDay: 10,
      maxDay: 24,
      body: '两公里外新开一家废品站，打出“纸板加价两毛”的大横幅抢散户，院里上午客流明显稀了不少。',
      choices: [
        {
          label: '推“免费上门拆旧空调+透明电子秤”留住老客',
          tags: ['精力↓', '口碑↑↑', '空调库存+2'],
          effects: { energy: -14, rep: 12, stockAdd: { id: 'ac_unit', qty: 2 } },
          outcome: '对手靠缺斤短两补贴高价没撑三天就露馅，街坊全跑回你这儿，还顺手收了两台好空调！'
        },
        {
          label: '跟着打价格战贴本抢三天纸板',
          tags: ['资金↓', '纸板库存+6'],
          effects: { funds: -240, stockAdd: { id: 'cardboard', qty: 6 } },
          outcome: '虽多花点本钱，但把周边六摞优质干纸板全锁进自家仓库，坐等大盘反弹翻倍！'
        }
      ]
    },
    {
      id: 'ev_26_hospital_clinic',
      title: '老腰拉伤与急货撞车',
      speaker: '街坊诊所刘大夫',
      portrait: 'granny',
      mood: 'worried',
      category: '精力权衡',
      minDay: 8,
      maxDay: 24,
      body: '连日扛重型铜电机，早上弯腰搬地磅突然闪了老腰！偏偏今天还有一车老旧实木柜等着过秤。',
      choices: [
        {
          label: '去诊所贴膏药歇半晌，雇脚夫帮搬',
          tags: ['资金↓', '精力↑↑', '护身长久'],
          effects: { funds: -180, energy: 34, freshness: 8 },
          outcome: '身体才是起大楼的本钱！贴上药膏休整半晌，浑身舒坦，干起活来效率翻倍！'
        },
        {
          label: '咬牙硬扛搬完这车再说',
          tags: ['资金↑', '精力↓↓'],
          effects: { funds: 460, energy: -28 },
          outcome: '硬扛着把这单赚到手，可腰酸得直冒虚汗，千万留神别把精力熬空进医院！'
        }
      ]
    },
    {
      id: 'ev_27_factory_cable',
      title: '倒闭纺织厂清仓粗铜线',
      speaker: '厂区留守老杨',
      portrait: 'master',
      mood: 'happy',
      category: '暴利奇遇',
      minDay: 11,
      maxDay: 24,
      body: '老纺织厂清算旧配电房，拉出一批足尺国标粗紫铜母排和旧电机，急着三天内腾空厂房，价格比市面低近三成！',
      choices: [
        {
          label: '凑齐本金整车吃下紫铜母排',
          tags: ['资金↓', '紫铜库存+4', '血赚机会'],
          effects: { funds: -520, stockAdd: { id: 'copper', qty: 4 }, energy: -10 },
          outcome: '四捆沉甸甸的无氧铜排码进院子，光看着那红金成色就知道这波稳赚大钱！'
        },
        {
          label: '挑最划算的一半收下，稳守流转金',
          tags: ['资金↓', '紫铜库存+2'],
          effects: { funds: -260, stockAdd: { id: 'copper', qty: 2 }, energy: -5 },
          outcome: '进退自如，既抄了便宜亮紫铜，又留足了应付突发考核的备用资金。'
        }
      ]
    },
    {
      id: 'ev_28_smart_scale',
      title: '给货场装上联网电子报价屏',
      speaker: '伙计阿明',
      portrait: 'worker',
      mood: 'happy',
      category: '货场升级',
      minDay: 12,
      maxDay: 24,
      body: '阿明提议在门口立块透明行情牌，每天明码标出紫铜、黄铜、废铝与纸板当日收价，让散户看得明明白白。',
      choices: [
        {
          label: '花钱立大字行情牌，打响透明招牌',
          tags: ['资金↓', '口碑↑↑', '防骗↑'],
          effects: { funds: -260, rep: 14, conscience: 8, fraudSense: 4 },
          outcome: '明码标价一挂，周边收荒散户全把你当“本地金属行情基准站”，客源滚滚而来！'
        },
        {
          label: '粉笔写黑板一样管用，省钱实在',
          tags: ['精力微耗', '口碑↑'],
          effects: { energy: -4, rep: 5 },
          outcome: '大黑板工工整整写满今日牌价，接地气又亲切，街坊看了都夸实在。'
        }
      ]
    },
    {
      id: 'ev_29_copper_fake_mix',
      title: '麻袋底暗藏铁砣的“杂铜”',
      speaker: '游走贩子',
      portrait: 'rival',
      mood: 'scheming',
      category: '防骗交锋',
      minDay: 12,
      maxDay: 24,
      body: '有贩子拉来四大麻袋碎黄铜水龙头，口口声声全拆净了，可你拎起袋底却感觉硬邦邦坠手得很。',
      choices: [
        {
          label: '倒空麻袋过磁铁，揪出底舱生铁砣',
          tags: ['精力↓', '防骗↑', '识破骗局'],
          effects: { energy: -8, fraudSense: 8, rep: 6, funds: 310, bustFraud: true },
          outcome: '一倒袋滚出四块生锈大铁坨！你按真铜净重扣秤并立规矩，再没人敢在你眼皮底下掺铁！'
        },
        {
          label: '只抽查最上面一袋就按总重付钱',
          tags: ['资金↓', '吃亏长记性'],
          effects: { funds: -360, fraudSense: 4 },
          outcome: '人一走拆袋才见底舱全是废铁块，白白按黄铜价买了四十斤铁！'
        }
      ]
    },
    {
      id: 'ev_30_community_recycle',
      title: '街道邀请协办“环保旧物换新日”',
      speaker: '街道李科长',
      portrait: 'official',
      mood: 'happy',
      category: '政企口碑',
      minDay: 14,
      maxDay: 24,
      body: '街道筹办大型社区再生资源日，看中你站里口碑好，邀你带队进驻三个大社区设点回收旧家电与金属。',
      choices: [
        {
          label: '欣然接下，出人出力做口碑大单',
          tags: ['精力↓', '口碑↑↑', '大笔入账'],
          effects: { energy: -18, rep: 14, conscience: 10, funds: 640 },
          outcome: '一天收满两大车优质旧家电与干纸板，街道发了锦旗，社区物业全签了长期合作！'
        },
        {
          label: '只派阿明去摆个宣传点，自己守大盘',
          tags: ['口碑↑', '省精力'],
          effects: { rep: 5, funds: 220, energy: -4 },
          outcome: '既露了脸赚了口碑，又没耽误自家货场逢高出货的好时机。'
        }
      ]
    },
    {
      id: 'ev_31_bulk_exporter',
      title: '大型再生冶炼厂直采考察',
      speaker: '冶炼厂总监',
      portrait: 'official',
      mood: 'happy',
      category: '产业跃升',
      minDay: 16,
      maxDay: 24,
      body: '省重点再生铜铝冶炼厂采购总监突访你的货场，专门看你的分拣纯度、干燥度与账本信誉，准备授牌直供供应商！',
      choices: [
        {
          label: '展示精分亮紫铜与干爽库房，力争直供牌',
          tags: ['资金↑↑', '口碑↑↑', '全线利好'],
          effects: { funds: 880, rep: 12, freshness: 10, priceBoost: { id: 'copper', pct: 20 } },
          outcome: '总监对你的精分纯度赞不绝口，当场签下直供加价协议，跳过中间商利润暴涨！'
        },
        {
          label: '先交一笔试单样品，稳扎稳打建立合作',
          tags: ['资金↑', '稳健推进'],
          effects: { funds: 460, rep: 6 },
          outcome: '首批样品化验纯度高达99.2%，冶炼厂立项把你拉进重点合作名录！'
        }
      ]
    },
    {
      id: 'ev_32_vintage_tv',
      title: '老剧场仓库清出成套复古音响',
      speaker: '老剧场放映员',
      portrait: 'master',
      mood: 'happy',
      category: '压轴捡漏',
      minDay: 18,
      maxDay: 24,
      body: '八十年代老电影院改造，清出一对沉甸甸的纯铜线圈电子管功放和木箱喇叭，外行人当破烂，懂行的眼冒金光！',
      choices: [
        {
          label: '当机立断高价收下，转给发烧友收藏馆',
          tags: ['资金↑↑', '精力↓', '口碑↑'],
          effects: { funds: 1180, energy: -12, rep: 8 },
          outcome: '通电一试音色暖厚如流金！音响收藏馆直接开出天价收走，冲刺大楼又近一大步！'
        },
        {
          label: '拆出纯铜大变压器按紫铜入仓',
          tags: ['紫铜库存+3', '稳健获利'],
          effects: { stockAdd: { id: 'copper', qty: 3 }, funds: 320 },
          outcome: '光两颗足料紫铜环牛变压器就值回票价，还白得三捆亮紫铜库存！'
        }
      ]
    }
  ];

  AIGCUtils.ScrapIndustryData = {
    COMMODITIES: COMMODITIES,
    TREASURES: TREASURES,
    FRAUD_TRICKS: FRAUD_TRICKS,
    PILE_TEMPLATES: PILE_TEMPLATES,
    FRAUD_TRAPS: FRAUD_TRAPS,
    MARKET_NEWS: MARKET_NEWS,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS
  };
})();
