(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  var THEME = {
    title: '路边修车摊：修出超跑店',
    palette: {
      bgDeep: '#0D131C',
      bgSteel: '#172130',
      panelCard: '#1C283B',
      panelStroke: '#334155',
      goldPrimary: '#FFB020',
      goldLight: '#FFE082',
      electricCyan: '#1AD1FF',
      electricBlue: '#0EA5E9',
      emeraldZone: '#22C55E',
      emeraldGlow: '#4ADE80',
      mudDark: '#5A381C',
      mudMid: '#7C4E29',
      mudLight: '#9C6B3F',
      neonRose: '#FF3B5C',
      neonViolet: '#A855F7',
      amberWarn: '#F97316',
      textPrimary: '#F8FAFC',
      textMuted: '#94A3B8'
    }
  };

  // 5阶店铺肉眼可见跃升
  var SHOP_TIERS = [
    {
      tier: 1,
      name: '路边铁皮修车摊',
      signText: '老张补胎 5元起',
      badge: '1阶·路边摊',
      threshold: 0,
      revenueMul: 1.0,
      dailyRent: 20,
      accent: '#F59E0B',
      artKey: 'shop-tier-1',
      desc: '蓝白雨棚与手推打气筒起步，靠诚信补胎攒第一桶本钱'
    },
    {
      tier: 2,
      name: '社区快修洗车铺',
      signText: '诚信快修精洗铺',
      badge: '2阶·社区铺',
      threshold: 180,
      revenueMul: 1.38,
      dailyRent: 55,
      accent: '#38BDF8',
      artKey: 'shop-tier-2',
      desc: '卷帘门砖瓦店面落成，高压水枪冲泥与快修生意红火'
    },
    {
      tier: 3,
      name: '专业汽修精洗中心',
      signText: '金牌汽修精洗中心',
      badge: '3阶·精洗中心',
      threshold: 880,
      revenueMul: 1.92,
      dailyRent: 130,
      accent: '#22C55E',
      artKey: 'shop-tier-3',
      desc: '双柱举升机与龙门架齐全，透明工位承接中高端翻新'
    },
    {
      tier: 4,
      name: '奢华名车美容工坊',
      signText: '匠心名车定制工坊',
      badge: '4阶·名车工坊',
      threshold: 2800,
      revenueMul: 2.68,
      dailyRent: 260,
      accent: '#F59E0B',
      artKey: 'shop-tier-4',
      desc: '全景玻璃展厅与无尘镀晶间落成，豪车车主慕名排队'
    },
    {
      tier: 5,
      name: '霓虹超跑定制殿堂',
      signText: '极速超跑定制殿堂',
      badge: '5阶·超跑殿堂',
      threshold: 7200,
      revenueMul: 3.75,
      dailyRent: 460,
      accent: '#A855F7',
      artKey: 'shop-tier-5',
      desc: '蜂窝六边形LED阵列+碳纤展台，全城限量超跑指定归宿'
    }
  ];

  // 12款可收集名车图鉴
  var VEHICLES = [
    {
      id: 'ebike',
      name: '老式通勤电瓶车',
      tag: '补胎控压',
      minTier: 1,
      bodyKind: 'ebike',
      paintMain: '#22C55E',
      paintAccent: '#86EFAC',
      basePayout: 22,
      stockCost: 4,
      energyCost: 3,
      steps: ['pump'],
      dirtyKey: 'car-ebike-dirty',
      cleanKey: 'car-ebike-clean',
      lore: '街坊通勤主力，冷补胶片配2.5bar胎压最稳当。'
    },
    {
      id: 'scooter',
      name: '外卖风火轮电车',
      tag: '补胎+冲泥',
      minTier: 1,
      bodyKind: 'ebike',
      paintMain: '#FACC15',
      paintAccent: '#FEF08A',
      basePayout: 42,
      stockCost: 6,
      energyCost: 4,
      steps: ['pump', 'wash'],
      dirtyKey: 'car-ebike-dirty',
      cleanKey: 'car-ebike-clean',
      lore: '风里来雨里去的骑手坐骑，快补快冲不耽误人家跑单。'
    },
    {
      id: 'minivan',
      name: '沧桑拉货旧面包',
      tag: '冲泥+换胎',
      minTier: 1,
      bodyKind: 'van',
      paintMain: '#E2E8F0',
      paintAccent: '#94A3B8',
      basePayout: 76,
      stockCost: 8,
      energyCost: 5,
      steps: ['wash', 'wrench'],
      dirtyKey: 'car-suv-dirty',
      cleanKey: 'car-suv-clean',
      lore: '别小看沾满水泥点的面包车，方向盘后可能坐着隐形大老板。'
    },
    {
      id: 'taxi',
      name: '夜班捷达老出租',
      tag: '打气+拧螺栓',
      minTier: 1,
      bodyKind: 'sedan',
      paintMain: '#10B981',
      paintAccent: '#6EE7B7',
      basePayout: 92,
      stockCost: 8,
      energyCost: 5,
      steps: ['pump', 'wrench'],
      dirtyKey: 'car-suv-dirty',
      cleanKey: 'car-suv-clean',
      lore: '跑了八十万公里的老伙计，底盘螺丝锈得厉害得上劲拧。'
    },
    {
      id: 'suv',
      name: '泥浆硬派越野SUV',
      tag: '厚泥精洗+换毂',
      minTier: 2,
      bodyKind: 'suv',
      paintMain: '#F97316',
      paintAccent: '#FDBA74',
      basePayout: 148,
      stockCost: 11,
      energyCost: 6,
      steps: ['wash', 'wrench'],
      dirtyKey: 'car-suv-dirty',
      cleanKey: 'car-suv-clean',
      lore: '刚从河滩豁完泥回来，底盘和轮眉糊着半寸厚湿泥巴。'
    },
    {
      id: 'sedan',
      name: '德系商务中级车',
      tag: '打气+冲泥+镀晶',
      minTier: 2,
      bodyKind: 'sedan',
      paintMain: '#38BDF8',
      paintAccent: '#BAE6FD',
      basePayout: 205,
      stockCost: 12,
      energyCost: 6,
      steps: ['pump', 'wash', 'polish'],
      dirtyKey: 'car-suv-dirty',
      cleanKey: 'car-suv-clean',
      lore: '讲究漆面通透度，精洗后做一层9H镀晶立刻照出人影。'
    },
    {
      id: 'vintage',
      name: '30年情怀老爷车',
      tag: '精洗+翻新+镀晶',
      minTier: 2,
      bodyKind: 'sedan',
      paintMain: '#991B1B',
      paintAccent: '#FCA5A5',
      basePayout: 260,
      stockCost: 14,
      energyCost: 7,
      steps: ['wash', 'wrench', 'polish'],
      dirtyKey: 'car-suv-dirty',
      cleanKey: 'car-suv-clean',
      lore: '陪伴退休老司机三十载的方头经典，每一道漆面都是岁月。'
    },
    {
      id: 'luxury_fleet',
      name: '实业车队尊享商务',
      tag: '冲泥+镜面镀晶',
      minTier: 3,
      bodyKind: 'sedan',
      paintMain: '#334155',
      paintAccent: '#FDE047',
      basePayout: 360,
      stockCost: 15,
      energyCost: 6,
      steps: ['wash', 'polish'],
      dirtyKey: 'car-supercar-dirty',
      cleanKey: 'car-supercar-clean',
      lore: '周总集团定点车队专车，双拼车漆容不得半点水渍太阳纹。'
    },
    {
      id: 'roadster',
      name: '烈焰宽体GT跑车',
      tag: '冲泥+锻造毂+镀晶',
      minTier: 3,
      bodyKind: 'supercar',
      paintMain: '#FF3B5C',
      paintAccent: '#FDA4AF',
      basePayout: 440,
      stockCost: 16,
      energyCost: 7,
      steps: ['wash', 'wrench', 'polish'],
      dirtyKey: 'car-supercar-dirty',
      cleanKey: 'car-supercar-clean',
      lore: '低趴大尾翼配大六活塞卡钳，拧紧每颗钛合金螺栓都在冒火星。'
    },
    {
      id: 'supercar_blue',
      name: '电光蓝限量V12超跑',
      tag: '顶配全套翻新',
      minTier: 4,
      bodyKind: 'supercar',
      paintMain: '#0EA5E9',
      paintAccent: '#67E8F9',
      basePayout: 660,
      stockCost: 18,
      energyCost: 8,
      steps: ['wash', 'wrench', 'polish'],
      dirtyKey: 'car-supercar-dirty',
      cleanKey: 'car-supercar-clean',
      lore: '全城难得一见的限量金属蓝漆，冲净厚泥那瞬间全场屏息。'
    },
    {
      id: 'hypercar_carbon',
      name: '全碳纤赛道怪兽',
      tag: '殿堂级定制精护',
      minTier: 5,
      bodyKind: 'supercar',
      paintMain: '#6366F1',
      paintAccent: '#C4B5FD',
      basePayout: 920,
      stockCost: 20,
      energyCost: 8,
      steps: ['wash', 'wrench', 'polish'],
      dirtyKey: 'car-supercar-dirty',
      cleanKey: 'car-supercar-clean',
      lore: '裸露干碳纹理车身，只有五阶霓虹殿堂的无尘工位配得上它。'
    },
    {
      id: 'hypercar_gold',
      name: '暗金赛道VIP神车',
      tag: 'VIP加急大单',
      minTier: 1,
      bodyKind: 'supercar',
      paintMain: '#1AD1FF',
      paintAccent: '#FFE082',
      basePayout: 580,
      stockCost: 14,
      energyCost: 6,
      steps: ['wash', 'wrench', 'polish'],
      dirtyKey: 'car-supercar-dirty',
      cleanKey: 'car-supercar-clean',
      vipOnly: true,
      lore: '赛车手深夜急调的镇场战车，加急翻新给足2.5倍爽快报酬。'
    }
  ];

  // 25天汽修大亨主线周期（每5天一次高潮生死考）
  var DAYS = [
    { day: 1,  title: '第1天·铁皮开张',   targetOrders: 3, bonus: 40,   pool: ['ebike', 'scooter', 'minivan'] },
    { day: 2,  title: '第2天·街坊口传',   targetOrders: 3, bonus: 60,   pool: ['scooter', 'minivan', 'taxi'] },
    { day: 3,  title: '第3天·旧车遇贵',   targetOrders: 3, bonus: 85,   pool: ['minivan', 'scooter', 'taxi'] },
    { day: 4,  title: '第4天·水枪开冲',   targetOrders: 3, bonus: 110,  pool: ['minivan', 'suv', 'taxi'] },
    { day: 5,  title: '第5天·房租生死考', targetOrders: 3, bonus: 160,  pool: ['suv', 'minivan', 'sedan'], examId: 'exam_day5' },
    { day: 6,  title: '第6天·汽配暗流',   targetOrders: 3, bonus: 190,  pool: ['suv', 'sedan', 'taxi'] },
    { day: 7,  title: '第7天·试水大客',   targetOrders: 3, bonus: 230,  pool: ['sedan', 'suv', 'minivan'] },
    { day: 8,  title: '第8天·口碑发酵',   targetOrders: 3, bonus: 280,  pool: ['suv', 'sedan', 'suv'] },
    { day: 9,  title: '第9天·打假风暴',   targetOrders: 3, bonus: 340,  pool: ['sedan', 'suv', 'roadster'] },
    { day: 10, title: '第10天·暴雨爆单考',targetOrders: 4, bonus: 420,  pool: ['suv', 'sedan', 'suv', 'roadster'], examId: 'exam_day10' },
    { day: 11, title: '第11天·老车情怀',  targetOrders: 3, bonus: 460,  pool: ['vintage', 'sedan', 'roadster'] },
    { day: 12, title: '第12天·车队降临',  targetOrders: 4, bonus: 540,  pool: ['luxury_fleet', 'sedan', 'roadster', 'luxury_fleet'] },
    { day: 13, title: '第13天·精洗爆棚',  targetOrders: 4, bonus: 620,  pool: ['luxury_fleet', 'roadster', 'suv', 'sedan'] },
    { day: 14, title: '第14天·同行眼红',  targetOrders: 4, bonus: 700,  pool: ['roadster', 'luxury_fleet', 'supercar_blue', 'sedan'] },
    { day: 15, title: '第15天·黑店围攻考',targetOrders: 4, bonus: 820,  pool: ['roadster', 'supercar_blue', 'luxury_fleet', 'roadster'], examId: 'exam_day15' },
    { day: 16, title: '第16天·示范工坊',  targetOrders: 4, bonus: 900,  pool: ['luxury_fleet', 'supercar_blue', 'roadster', 'vintage'] },
    { day: 17, title: '第17天·名车云集',  targetOrders: 4, bonus: 1020, pool: ['supercar_blue', 'roadster', 'luxury_fleet', 'supercar_blue'] },
    { day: 18, title: '第18天·老车重生',  targetOrders: 4, bonus: 1150, pool: ['vintage', 'supercar_blue', 'roadster', 'luxury_fleet'] },
    { day: 19, title: '第19天·超跑排队',  targetOrders: 4, bonus: 1280, pool: ['supercar_blue', 'roadster', 'supercar_blue', 'luxury_fleet'] },
    { day: 20, title: '第20天·豪车大单考',targetOrders: 4, bonus: 1500, pool: ['supercar_blue', 'hypercar_carbon', 'roadster', 'supercar_blue'], examId: 'exam_day20' },
    { day: 21, title: '第21天·俱乐部邀',  targetOrders: 4, bonus: 1650, pool: ['supercar_blue', 'hypercar_carbon', 'luxury_fleet', 'roadster'] },
    { day: 22, title: '第22天·宿敌登门',  targetOrders: 4, bonus: 1820, pool: ['hypercar_carbon', 'supercar_blue', 'roadster', 'supercar_blue'] },
    { day: 23, title: '第23天·车友挂牌',  targetOrders: 4, bonus: 2000, pool: ['vintage', 'hypercar_carbon', 'supercar_blue', 'luxury_fleet'] },
    { day: 24, title: '第24天·殿堂冲刺',  targetOrders: 4, bonus: 2250, pool: ['hypercar_carbon', 'supercar_blue', 'hypercar_carbon', 'roadster'] },
    { day: 25, title: '第25天·巅峰终局考',targetOrders: 4, bonus: 2800, pool: ['hypercar_carbon', 'supercar_blue', 'hypercar_carbon', 'supercar_blue'], examId: 'exam_day25' }
  ];

  // 4项店铺设备与人力升级
  var UPGRADES = [
    {
      id: 'watergun',
      name: '高压水枪',
      shortName: '水枪',
      desc: '冲泥范围增大且镀晶提速',
      baseCost: 45,
      costMul: 1.72,
      maxLevel: 8,
      color: '#1AD1FF'
    },
    {
      id: 'gantry',
      name: '洗车龙门架',
      shortName: '龙门架',
      desc: '自动冲泥+每秒被动营收',
      baseCost: 95,
      costMul: 1.82,
      maxLevel: 8,
      color: '#38BDF8'
    },
    {
      id: 'lift',
      name: '双柱举升机',
      shortName: '举升机',
      desc: '单车工时费+22%/级',
      baseCost: 135,
      costMul: 1.88,
      maxLevel: 8,
      color: '#FFB020'
    },
    {
      id: 'apprentice',
      name: '机修学徒',
      shortName: '学徒',
      desc: '自动拧螺丝+降精力消耗',
      baseCost: 165,
      costMul: 1.88,
      maxLevel: 8,
      color: '#4ADE80'
    }
  ];

  // 每5天高潮生死考（5场）
  var EXAMS = {
    exam_day5: {
      id: 'exam_day5',
      day: 5,
      badge: '第5天 · 生死考 #1',
      title: '巷口摊位翻倍涨租与规范整改',
      speaker: '包租公老赵',
      avatarId: 'landlord',
      emotion: 'smug',
      desc: '老赵叼着烟堵在棚口：「你这修车摊最近人流旺了，下月起摊位费直接翻倍，今天先补交 ¥150 规范押金，不然明天清场！」',
      choices: [
        {
          label: '咬牙交清 ¥150 规范费并签正规租约',
          preview: '资金-150 · 口碑+8 · 精力-5',
          reqMoney: 150,
          effects: { money: -150, rep: 8, energy: -5, integrity: 5 },
          resultText: '拿到正规门面租约，再也不用提心吊胆躲清场，街坊更认你这招牌！'
        },
        {
          label: '拿口碑请社区居委会出面调解平价续租',
          preview: '需口碑≥55 · 资金-45 · 口碑+10',
          reqRep: 55,
          effects: { money: -45, rep: 10, energy: -8, integrity: 8 },
          resultText: '大爷大妈纷纷替你作证修车实诚，老赵只能按原价签了长期约！'
        },
        {
          label: '连夜搬去背街小巷避风头',
          preview: '省押金 · 精力-18 · 口碑-10',
          effects: { money: 0, rep: -10, energy: -18, integrity: -2 },
          resultText: '保住了本钱，但累得腰酸背痛，不少老熟客一时找不到你的新摊位。'
        }
      ]
    },
    exam_day10: {
      id: 'exam_day10',
      day: 10,
      badge: '第10天 · 生死考 #2',
      title: '特大暴雨涉水夜 · 全城爆单考验',
      speaker: '救援队长老宋',
      avatarId: 'rescue',
      emotion: 'shocked',
      desc: '立交桥积水退去，十几台浑身厚泥、电路受潮的车挤爆工位！隔壁趁火打劫坐地起价三倍，你的备件和精力也快见底了。',
      choices: [
        {
          label: '坚持平价通宵排障，先帮急诊车吹干点火线圈',
          preview: '备件-25 · 精力-22 · 口碑+16 · 资金+420',
          effects: { money: 420, stock: -25, energy: -22, rep: 16, integrity: 14 },
          resultText: '一夜通宵救活七台涉水车，车主们在同城群疯狂安利你的良心工坊！'
        },
        {
          label: '急调加价原厂耗材，按透明加急工时规范接单',
          preview: '资金+260 · 备件+15 · 口碑+6 · 精力-10',
          effects: { money: 260, stock: 15, energy: -10, rep: 6, integrity: 6 },
          resultText: '明码标价不欺客，保住身体节奏的同时稳稳吃下暴雨红利。'
        },
        {
          label: '趁雨夜涨价三倍专宰豪华涉水车',
          preview: '资金+1100 · 口碑-22 · 良心↓↓',
          effects: { money: 1100, stock: -15, energy: -8, rep: -22, integrity: -24 },
          resultText: '账上瞬间鼓了，但「发雨难财」的差评在本地车友群传了个遍。'
        }
      ]
    },
    exam_day15: {
      id: 'exam_day15',
      day: 15,
      badge: '第15天 · 生死考 #3',
      title: '黑店联盟9.9元洗车砸盘围攻',
      speaker: '黑店王老板',
      avatarId: 'rival',
      emotion: 'angry',
      desc: '斜对面三家黑心大厂联手推出「9.9元精洗」低价引流，实则上举升机就忽悠车主换刹车盘与减震总成，还雇人来你门口发传单抢客！',
      choices: [
        {
          label: '透明车间公开拆检：免费测刹车片厚度与电瓶寿命',
          preview: '资金-220 · 口碑+18 · 良心↑↑',
          effects: { money: -220, stock: -12, energy: -14, rep: 18, integrity: 15 },
          resultText: '车主看清黑店套路，全跑回你这做透明保养，黑店联盟不攻自破！'
        },
        {
          label: '推出老客带新精洗券，靠手艺和回头客稳住阵脚',
          preview: '资金+180 · 备件-15 · 口碑+8 · 精力-10',
          effects: { money: 180, stock: -15, energy: -10, rep: 8, integrity: 6 },
          resultText: '熟客口口相传稳住客流，工坊营收毫发无损。'
        },
        {
          label: '跟着打9.9元低价，靠推销高价添加剂把钱补回来',
          preview: '资金+760 · 口碑-18 · 良心↓↓',
          effects: { money: 760, stock: -10, energy: -12, rep: -18, integrity: -20 },
          resultText: '短期流水好看了，但老客户觉得你也变味了，不再放心把车交给你。'
        }
      ]
    },
    exam_day20: {
      id: 'exam_day20',
      day: 20,
      badge: '第20天 · 生死考 #4',
      title: '超跑俱乐部极限通宵翻新大考',
      speaker: '俱乐部林会长',
      avatarId: 'club',
      emotion: 'neutral',
      desc: '明天全城车展，赛道俱乐部半夜送来三台刚跑完拉力赛的泥浆超跑！要求零太阳纹镜面镀晶，做完给巨额赏金，做砸了双倍赔漆！',
      choices: [
        {
          label: '签下匠心品质契约：顶级镀晶液+手抛精修通宵交车',
          preview: '需口碑≥70 · 备件-30 · 精力-24 · 资金+2200',
          reqRep: 70,
          effects: { money: 2200, stock: -30, energy: -24, rep: 18, integrity: 12 },
          resultText: '晨光下三台超跑漆面如镜，车展全场追问哪家神仙工坊做的手艺！'
        },
        {
          label: '稳扎稳打只接最核心一台，保证百分百精品交付',
          preview: '备件-15 · 精力-12 · 资金+950 · 口碑+9',
          effects: { money: 950, stock: -15, energy: -12, rep: 9, integrity: 8 },
          resultText: '拒绝盲目透支，一台惊艳全场的电光蓝超跑让你稳稳圈粉俱乐部。'
        },
        {
          label: '用廉价车蜡冒充9H陶瓷镀晶蒙混过关',
          preview: '资金+1450 · 口碑-26 · 良心↓↓',
          effects: { money: 1450, stock: -8, energy: -8, rep: -26, integrity: -26 },
          resultText: '聚光灯下细纹毕露，俱乐部直接把你拉入黑名单！'
        }
      ]
    },
    exam_day25: {
      id: 'exam_day25',
      day: 25,
      badge: '第25天 · 终局巅峰考',
      title: '全城汽修行业年度匠心终评',
      speaker: '行业评审陈总工',
      avatarId: 'inspector',
      emotion: 'happy',
      desc: '二十五天打拼迎来终局检阅！从街角5元补胎一路走到今天，最后一台蒙尘压轴神车驶入工位，全城车主都在看你的收官答卷。',
      choices: [
        {
          label: '初心不改：免费复检全部老车并公开透明价目表',
          preview: '资金-300 · 口碑+20 · 良心+20 · 冲击神话',
          effects: { money: -300, rep: 20, integrity: 20, energy: -10 },
          resultText: '全场掌声雷动！街坊、实业老板与超跑玩家齐声称赞：这才是真正的大师工坊！'
        },
        {
          label: '开放连锁加盟授权，趁热签下三家分店定金',
          preview: '资金+2600 · 口碑+4 · 精力-10',
          effects: { money: 2600, rep: 4, integrity: 0, energy: -10 },
          resultText: '三家分店定金落袋，你的汽修商业版图正式席卷全城！'
        }
      ]
    }
  };

  // 32个本作专属汽修行业真实事件（含行业行话、四维权衡与诚信博弈）
  var INDUSTRY_EVENTS = [
    {
      id: 'ev_01_fuse_vs_ecu',
      minDay: 1, maxDay: 25,
      tag: '电路排障',
      title: '小白车主无法启动：20元保险丝还是2000元电脑板？',
      speaker: '新手女车主小雅',
      avatarId: 'customer_f',
      emotion: 'shocked',
      desc: '车打不着火，小雅慌张说4S店电话里让拖车换两千块的行车电脑总成。你拿试电笔一捅，发现只是点烟器短路烧了颗15元主保险丝。',
      choices: [
        { label: '实话实说换颗原厂保险丝，只收 ¥20 工本费', preview: '资金+20 · 口碑+9 · 良心+12', effects: { money: 20, stock: -3, rep: 9, energy: -4, integrity: 12 }, resultText: '小雅感动得连发三条动态夸你良心，第二天带了三位同事来做精洗！' },
        { label: '顺着话头糊弄她换总成，报一口价 ¥1600', preview: '资金+1600 · 口碑-16 · 良心-20', effects: { money: 1600, stock: -5, rep: -16, energy: -4, integrity: -20 }, resultText: '赚了黑心快钱，可她修车懂行的表哥拆开保险盒一看，当场在网上曝光了你！' }
      ]
    },
    {
      id: 'ev_02_tire_patch',
      minDay: 1, maxDay: 12,
      tag: '补胎门道',
      title: '胎壁扎钉：热补蘑菇钉还是直接劝换新胎？',
      speaker: '网约车师傅老马',
      avatarId: 'driver_m',
      emotion: 'neutral',
      desc: '老马后胎侧面胎肩扎了根长钉子，他想花30块火补凑合跑高速。你知道胎侧帘布层受压极易爆胎，补了有安全隐患。',
      choices: [
        { label: '讲清爆胎风险，成本价帮他换条平价耐磨胎', preview: '资金+95 · 备件-10 · 口碑+8 · 良心+10', effects: { money: 95, stock: -10, rep: 8, energy: -5, integrity: 10 }, resultText: '老马摸着裂开的胎肩后怕不已，直夸你懂行又替司机保命！' },
        { label: '收 ¥40 强行火补让他签免责条开走', preview: '资金+40 · 口碑-8 · 良心-10', effects: { money: 40, stock: -3, rep: -8, energy: -4, integrity: -10 }, resultText: '三天后他胎侧鼓包差点出事，在车队群里骂了你一礼拜。' }
      ]
    },
    {
      id: 'ev_03_brake_squeak',
      minDay: 1, maxDay: 25,
      tag: '底盘异响',
      title: '刹车尖叫异响：只是卡了颗小石子',
      speaker: '送娃宝妈林姐',
      avatarId: 'customer_f',
      emotion: 'shocked',
      desc: '踩刹车刺耳尖叫，林姐吓坏了以为刹车盘和卡钳全报废。你拆轮一看，刹车片还有8毫米厚，只是挡泥板缝卡了颗瓜子大的碎石。',
      choices: [
        { label: '螺丝刀挑出石子，分文不收还顺手测了胎压', preview: '精力-4 · 口碑+11 · 良心+12', effects: { money: 0, rep: 11, energy: -4, integrity: 12 }, resultText: '林姐硬塞了瓶冰绿茶，小区妈妈群全认准了你家修车摊！' },
        { label: '借机推销全套刹车盘片换新套餐 ¥880', preview: '资金+880 · 备件-12 · 口碑-14 · 良心-16', effects: { money: 880, stock: -12, rep: -14, energy: -8, integrity: -16 }, resultText: '虽挣了大钱，但拆下来的厚实旧片被她老公瞧见，口碑大跌。' }
      ]
    },
    {
      id: 'ev_04_ac_cold',
      minDay: 2, maxDay: 25,
      tag: '空调维保',
      title: '夏天空调不凉：冲洗冷凝器还是换压缩机？',
      speaker: '货拉拉小哥阿强',
      avatarId: 'driver_m',
      emotion: 'angry',
      desc: '大热天驾驶室像蒸笼，别家让阿强花1800换压缩机。你打开发动机舱，发现冷凝器表面糊满厚厚一层杨絮和泥壳，散热彻底堵死了。',
      choices: [
        { label: '调低水压精细冲透冷凝器杨絮，收 ¥35 清洗费', preview: '资金+35 · 口碑+8 · 良心+10 · 精力-5', effects: { money: 35, stock: -4, rep: 8, energy: -5, integrity: 10 }, resultText: '出风口瞬间吹出冰风！阿强激动得把你拉进了本地货运接单群。' },
        { label: '假装测出冷媒全漏，收 ¥380 加氟加检漏费', preview: '资金+380 · 口碑-10 · 良心-12', effects: { money: 380, stock: -6, rep: -10, energy: -5, integrity: -12 }, resultText: '进账不少，但阿强下周去加装行车记录仪时被拆穿了。' }
      ]
    },
    {
      id: 'ev_05_battery_jump',
      minDay: 1, maxDay: 18,
      tag: '应急救援',
      title: '深夜电瓶亏电：搭电救援还是强卖新电瓶？',
      speaker: '加班程序员小周',
      avatarId: 'customer_m',
      emotion: 'neutral',
      desc: '晚上十点忘关大灯电瓶亏电，小周打来求助。你测了内阻和健康度还有82%，搭电跑半小时就能满血复活。',
      choices: [
        { label: '骑车带应急电源搭电启动，只收 ¥30 跑腿费', preview: '资金+30 · 精力-7 · 口碑+9 · 良心+9', effects: { money: 30, rep: 9, energy: -7, integrity: 9 }, resultText: '小周连连道谢，周末直接把全组同事的车都带来精洗！' },
        { label: '忽悠电瓶已彻底报废，高价卖块新电瓶 ¥620', preview: '资金+620 · 备件-12 · 口碑-11 · 良心-14', effects: { money: 620, stock: -12, rep: -11, energy: -6, integrity: -14 }, resultText: '小周刷完码才在论坛查到只需搭电，顺手给了个长篇差评。' }
      ]
    },
    {
      id: 'ev_06_mud_paint_risk',
      minDay: 2, maxDay: 25,
      tag: '漆面门道',
      title: '泥壳越野车直接擦？先上PA预洗泡沫！',
      speaker: '越野玩家大刘',
      avatarId: 'customer_m',
      emotion: 'happy',
      desc: '大刘车漆上全是干结的粗砂砾泥壳，学徒拿起海绵就想干擦。你急忙喝止：直接拿海绵蹭砂砾，漆面全得拉出蜘蛛网划痕！',
      choices: [
        { label: '多耗点预洗泡沫软化泥沙再高压冲净', preview: '备件-10 · 精力-5 · 口碑+8 · 资金+140', effects: { money: 140, stock: -10, rep: 8, energy: -5, integrity: 8 }, resultText: '泥块整片滑落零划痕！大刘直呼你是真懂精洗的老师傅！' },
        { label: '省点泡沫耗材，直接高压顶着猛冲加擦', preview: '资金+140 · 备件-2 · 口碑-7 · 良心-6', effects: { money: 140, stock: -2, rep: -7, energy: -3, integrity: -6 }, resultText: '省了耗材，但太阳底下一照车门全是细密太阳纹，大刘脸色一沉。' }
      ]
    },
    {
      id: 'ev_07_wheel_balance',
      minDay: 3, maxDay: 25,
      tag: '底盘精修',
      title: '高速100码方向盘抖动：动平衡铅块掉了',
      speaker: '跑业务老陈',
      avatarId: 'driver_m',
      emotion: 'neutral',
      desc: '车速一过百方向盘就麻手，老陈担心变速箱或半轴出了大毛病。你扫一眼轮毂内圈，发现配重铅块只剩个双面胶印子。',
      choices: [
        { label: '上机重做四轮动平衡贴铅块，实收 ¥60', preview: '资金+60 · 备件-4 · 口碑+8 · 良心+9', effects: { money: 60, stock: -4, rep: 8, energy: -5, integrity: 9 }, resultText: '上高架一试稳如磐石！老陈逢人就夸你一眼定乾坤。' },
        { label: '借题发挥劝他做全套底盘胶套大修 ¥1100', preview: '资金+1100 · 备件-10 · 口碑-14 · 良心-16', effects: { money: 1100, stock: -10, rep: -14, energy: -9, integrity: -16 }, resultText: '钱进了腰包，老陈后来跟修理厂同学聊起才发觉上了当。' }
      ]
    },
    {
      id: 'ev_08_throttle_carbon',
      minDay: 3, maxDay: 25,
      tag: '引擎调校',
      title: '怠速发抖熄火：洗节气门还是换喷油嘴？',
      speaker: '二手车小老板阿凯',
      avatarId: 'customer_m',
      emotion: 'neutral',
      desc: '红灯起步一顿一顿的，你拆开进气管一看，节气门翻板边缘糊满黑油泥，洗干净再匹配一下怠速就能顺滑如新。',
      choices: [
        { label: '拆洗节气门+电脑匹配怠速，公道收 ¥80', preview: '资金+80 · 备件-5 · 口碑+7 · 良心+8', effects: { money: 80, stock: -5, rep: 7, energy: -6, integrity: 8 }, resultText: '油门瞬间跟脚！阿凯以后收来的二手车全送你这整备翻新！' },
        { label: '打包推销四根高价喷油嘴+积碳套餐 ¥960', preview: '资金+960 · 备件-12 · 口碑-12 · 良心-14', effects: { money: 960, stock: -12, rep: -12, energy: -7, integrity: -14 }, resultText: '阿凯本就是车贩子，回去一核价立马把你拉黑了。' }
      ]
    },
    {
      id: 'ev_09_headlight_yellow',
      minDay: 4, maxDay: 25,
      tag: '翻新绝活',
      title: '老车大灯发黄像白内障：水砂熏蒸修复',
      speaker: '老车主赵叔',
      avatarId: 'elder',
      emotion: 'happy',
      desc: '赵叔十年老车晚上照不清路，4S店让他花3200换一对大灯总成。你提出从800目到3000目水砂打磨再熏蒸镀膜，百来块搞定！',
      choices: [
        { label: '耐心五道水砂精磨+熏蒸还原透亮，收 ¥140', preview: '资金+140 · 备件-8 · 精力-8 · 口碑+10', effects: { money: 140, stock: -8, rep: 10, energy: -8, integrity: 10 }, resultText: '大灯透亮得像刚出厂！赵叔省了三千块，高兴得合不拢嘴。' },
        { label: '省事劝他直接换副厂大灯总成 ¥980', preview: '资金+980 · 备件-14 · 口碑-8 · 良心-8', effects: { money: 980, stock: -14, rep: -8, energy: -4, integrity: -8 }, resultText: '换得快进账多，可没半年副厂灯壳就起雾进水了。' }
      ]
    },
    {
      id: 'ev_10_supplier_bulk',
      minDay: 4, maxDay: 22,
      tag: '供应链',
      title: '正品耗材仓清库：特价囤一批全合成机油与镀晶液',
      speaker: '品牌仓配经理',
      avatarId: 'supplier',
      emotion: 'happy',
      desc: '正规大厂渠道换包装清老标，全合成5W-30机油和德国进口镀晶液打包价只要平时六折，保质期还有三年！',
      choices: [
        { label: '果断吃进 ¥160 补足 45% 正品库存', preview: '资金-160 · 备件+45 · 口碑+4', reqMoney: 160, effects: { money: -160, stock: 45, rep: 4, integrity: 4 }, resultText: '满满一货架原厂正品耗材入库，接下来好几天修车都不愁缺料！' },
        { label: '资金留作升阶，只买 ¥60 应急小包装', preview: '资金-60 · 备件+18', reqMoney: 60, effects: { money: -60, stock: 18 }, resultText: '稳健留住流动资金，备件也能顶一阵子。' },
        { label: '手头紧先跳过，等明天再说', preview: '无消耗 · 错过折扣', effects: { money: 0 }, resultText: '目送货车驶离，心里暗暗盘算着库存够不够撑过明后天。' }
      ]
    },
    {
      id: 'ev_11_spark_plug',
      minDay: 4, maxDay: 25,
      tag: '点火系统',
      title: '加速喘抖故障灯亮：二缸点火线圈老化',
      speaker: '快递站长老孙',
      avatarId: 'driver_m',
      emotion: 'shocked',
      desc: 'OBD读码显示二缸缺火。把一二缸点火线圈对调一测，故障码跟着跑到了一缸，确认只坏了这一根线圈，火花塞好得很。',
      choices: [
        { label: '精准单换一根原厂线圈，明码实价 ¥130', preview: '资金+130 · 备件-6 · 口碑+8 · 良心+9', effects: { money: 130, stock: -6, rep: 8, energy: -5, integrity: 9 }, resultText: '老孙看着交叉测试佩服得五体投地，站里五台电车全交给你包年！' },
        { label: '四根线圈加火花塞打包全换 ¥780', preview: '资金+780 · 备件-15 · 口碑-9 · 良心-11', effects: { money: 780, stock: -15, rep: -9, energy: -7, integrity: -11 }, resultText: '账面进账挺厚，老孙心里嘀咕怎么小毛病修这么贵。' }
      ]
    },
    {
      id: 'ev_12_rain_wiper',
      minDay: 2, maxDay: 20,
      tag: '雨季养护',
      title: '雨刮刮出油膜白雾：除油膜配静音胶条',
      speaker: '夜班护士小敏',
      avatarId: 'customer_f',
      emotion: 'neutral',
      desc: '晚上下雨对面远光一照前挡全是白花花油膜，小敏开得胆战心惊。你摸出氧化铈油膜膏，手工抛一遍就能透亮如无玻璃！',
      choices: [
        { label: '深层去油膜+镀驱水膜+换静音胶条，收 ¥68', preview: '资金+68 · 备件-6 · 精力-6 · 口碑+9', effects: { money: 68, stock: -6, rep: 9, energy: -6, integrity: 9 }, resultText: '雨水在玻璃上直接滚成水珠滑走，小敏直夸安全感拉满！' },
        { label: '图快只换副廉价雨刮收 ¥50', preview: '资金+50 · 备件-2 · 口碑-4', effects: { money: 50, stock: -2, rep: -4, energy: -2, integrity: -4 }, resultText: '油膜没去干净，下雨一刮还是吱嘎响着起白雾。' }
      ]
    },
    {
      id: 'ev_13_tire_nail_slow',
      minDay: 1, maxDay: 16,
      tag: '补胎门道',
      title: '胎压警报慢漏气：肥皂水查出气门芯老化',
      speaker: '退休大爷老魏',
      avatarId: 'elder',
      emotion: 'neutral',
      desc: '轮胎三天掉0.5个压，老魏以为扎了大钉子要换胎。你刷一圈肥皂水，只见气门嘴咕嘟嘟冒小泡，拧紧换个3块钱气门芯就行。',
      choices: [
        { label: '换新气门芯补足标准胎压，只收 ¥10 零钱', preview: '资金+10 · 口碑+10 · 良心+10', effects: { money: 10, stock: -2, rep: 10, energy: -3, integrity: 10 }, resultText: '老魏竖起大拇指，逢下棋老友就宣传你这摊子绝不坑老人！' },
        { label: '谎称轮毂变形漏气，收 ¥260 拆胎整形费', preview: '资金+260 · 口碑-13 · 良心-15', effects: { money: 260, stock: -3, rep: -13, energy: -5, integrity: -15 }, resultText: '老魏儿子回来一看气门帽都是新的，气得来摊前理论半天。' }
      ]
    },
    {
      id: 'ev_14_overtime_coffee',
      minDay: 3, maxDay: 25,
      tag: '老板状态',
      title: '连修八台腰背发僵：街坊送来热姜茶与理疗券',
      speaker: '隔壁早餐铺王婶',
      avatarId: 'neighbor',
      emotion: 'happy',
      desc: '王婶看你满手黑机油连轴转，端来一碗热汤面劝你歇二十分钟，不然身子扛不住进了医院更亏！',
      choices: [
        { label: '停工半小时吃碗热面拉伸腰背（恢复精力）', preview: '资金-25 · 精力+32 · 口碑+3', effects: { money: -25, energy: 32, rep: 3, integrity: 3 }, resultText: '浑身舒坦多了！磨刀不误砍柴工，下午冲泥拧螺丝手更稳！' },
        { label: '灌杯浓茶咬牙继续赶单，多挣一份工时', preview: '资金+145 · 精力-16', effects: { money: 145, energy: -16 }, resultText: '又多拿下两笔散单，只是肩膀酸得直抽抽。' }
      ]
    },
    {
      id: 'ev_15_shock_absorber',
      minDay: 5, maxDay: 25,
      tag: '底盘检测',
      title: '减震器轻微渗油：正常油气还是必须换总成？',
      speaker: '自驾驴友阿杰',
      avatarId: 'customer_m',
      emotion: 'neutral',
      desc: '阿杰在连锁店保养时被拍照吓唬说减震漏油快断了。你升起底盘细看，只是防尘套边一点干涸油雾，完全没滴油也没异响。',
      choices: [
        { label: '擦净油迹科普「渗油≠漏油」，不花一分冤枉钱', preview: '精力-4 · 口碑+11 · 良心+12', effects: { money: 20, rep: 11, energy: -4, integrity: 12 }, resultText: '阿杰拍案叫绝，把你的工坊标成了自驾俱乐部推荐补给站！' },
        { label: '顺水推舟替他换一对高利润减震器 ¥1250', preview: '资金+1250 · 备件-14 · 口碑-14 · 良心-16', effects: { money: 1250, stock: -14, rep: -14, energy: -8, integrity: -16 }, resultText: '账面大赚，但阿杰发帖晒旧件后被全网车友指出根本没坏。' }
      ]
    },
    {
      id: 'ev_16_paint_tree_sap',
      minDay: 5, maxDay: 25,
      tag: '漆面急救',
      title: '停树下满车松脂鸟粪：强酸腐蚀清漆层',
      speaker: '婚庆车队负责人',
      avatarId: 'club',
      emotion: 'shocked',
      desc: '头车明早接亲，前机盖却粘满硬化松脂和强酸鸟粪，硬抠会连底漆一起掉！需要柏油树胶溶解剂配合火山泥精细去污。',
      choices: [
        { label: '精细温水敷软+柏油剂+镜面还原，收 ¥260', preview: '资金+260 · 备件-10 · 精力-8 · 口碑+10', effects: { money: 260, stock: -10, rep: 10, energy: -8, integrity: 10 }, resultText: '机盖恢复深邃黑亮！婚庆车队当场预定了今后所有头车精洗！' },
        { label: '图快上粗研磨剂强抛，收 ¥220', preview: '资金+220 · 备件-4 · 口碑-8 · 良心-7', effects: { money: 220, stock: -4, rep: -8, energy: -4, integrity: -7 }, resultText: '松脂掉了，但清漆层磨薄了一圈，阳光下泛起白雾眩光纹。' }
      ]
    },
    {
      id: 'ev_17_coolant_mix',
      minDay: 6, maxDay: 25,
      tag: '油液门道',
      title: '车主混加不同颜色防冻液：差点糊成豆腐脑',
      speaker: '新手小伙阿涛',
      avatarId: 'customer_m',
      emotion: 'shocked',
      desc: '阿涛图便宜在超市买绿防冻液倒进原厂红液里，水箱里快起絮状沉淀堵水道了！必须循环彻底排空冲洗再换同配方原液。',
      choices: [
        { label: '全管路循环冲洗排空+换原厂防冻液，实收 ¥180', preview: '资金+180 · 备件-9 · 精力-6 · 口碑+9', effects: { money: 180, stock: -9, rep: 9, energy: -6, integrity: 9 }, resultText: '水温表稳稳指在90度正中，阿涛直呼救了发动机一命！' },
        { label: '直接抽一点补新液敷衍了事，收 ¥120', preview: '资金+120 · 备件-3 · 口碑-10 · 良心-11', effects: { money: 120, stock: -3, rep: -10, energy: -3, integrity: -11 }, resultText: '半个月后水箱堵死开锅，阿涛拖车回来找你算账。' }
      ]
    },
    {
      id: 'ev_18_rim_curb_rash',
      minDay: 7, maxDay: 25,
      tag: '轮毂翻新',
      title: '拉丝锻造轮毂啃马路牙子：CNC修复如新',
      speaker: '时尚博主琳琳',
      avatarId: 'customer_f',
      emotion: 'shocked',
      desc: '侧方停车把两万一只的锻造轮毂啃出深划痕，琳琳心疼得直跺脚。你展示铝焊填补+精细拉丝抛光工艺，比换新省九成！',
      choices: [
        { label: '精工铝焊找平+拉丝清漆烤干，收 ¥380', preview: '资金+380 · 备件-10 · 精力-9 · 口碑+11', effects: { money: 380, stock: -10, rep: 11, energy: -9, integrity: 10 }, resultText: '修完肉眼根本看不出修补痕迹！琳琳发了十万点赞的翻新视频！' },
        { label: '直接拿银色自喷漆草草盖住收 ¥220', preview: '资金+220 · 备件-3 · 口碑-11 · 良心-12', effects: { money: 220, stock: -3, rep: -11, energy: -3, integrity: -12 }, resultText: '洗两次车漆皮就翘边，琳琳把避雷视频置顶了三天。' }
      ]
    },
    {
      id: 'ev_19_apprentice_mistake',
      minDay: 6, maxDay: 24,
      tag: '师徒带教',
      title: '学徒忘拧紧放油螺丝：出厂前最后一眼救场',
      speaker: '机修学徒小虎',
      avatarId: 'apprentice',
      emotion: 'shocked',
      desc: '交车前你习惯性蹲下复检底盘，一眼瞥见油底壳螺丝渗出一滴金黄新机油——小虎光顾着看手机没打扭矩扳手！',
      choices: [
        { label: '立刻召回重打标准扭矩并补满机油，严教质检规矩', preview: '备件-6 · 精力-6 · 口碑+9 · 良心+10', effects: { money: 0, stock: -6, rep: 9, energy: -6, integrity: 10 }, resultText: '车主看你主动叫停复检，反而觉得你这店流程太靠谱了！小虎也彻底长了记性。' },
        { label: '偷偷拿抹布擦干油渍装作没事放车走', preview: '精力-1 · 口碑-18 · 良心-20', effects: { money: 0, rep: -18, energy: -1, integrity: -20 }, resultText: '车跑出五公里机油灯报警差点拉缸，赔款加恶评让你悔青肠子！' }
      ]
    },
    {
      id: 'ev_20_catalytic_clean',
      minDay: 8, maxDay: 25,
      tag: '年检排障',
      title: '老车年检尾气超标：清洗三元催化轻松过关',
      speaker: '面包车个体户老吴',
      avatarId: 'driver_m',
      emotion: 'neutral',
      desc: '尾气检测没过，黄牛收老吴1500包换三元催化。你接尾气分析仪一看只是轻度硫磷堵塞，打吊瓶深度清洗就能达标！',
      choices: [
        { label: '专业草酸免拆深度清洗三元，实收 ¥190', preview: '资金+190 · 备件-8 · 口碑+9 · 良心+10', effects: { money: 190, stock: -8, rep: 9, energy: -6, integrity: 10 }, resultText: '复检一次绿灯通过！老吴省下一千多块，拎来两兜自家苹果谢你。' },
        { label: '配合黄牛劝他换高价拆车件分红 ¥720', preview: '资金+720 · 口碑-12 · 良心-15', effects: { money: 720, rep: -12, energy: -4, integrity: -15 }, resultText: '拿了回扣，但旧件里珍贵的铂铑涂层被黑心拆走，良心难安。' }
      ]
    },
    {
      id: 'ev_21_supercar_jack_pad',
      minDay: 10, maxDay: 25,
      tag: '超跑门道',
      title: '超跑上举升机：必须垫专用橡胶顶胶！',
      speaker: '超跑车主凯文',
      avatarId: 'club',
      emotion: 'neutral',
      desc: '凯文的碳纤维底盘跑车第一次来换锻造胎，普通举升机铁托盘直接顶上去会把碳纤侧裙压裂，赔都赔不起！',
      choices: [
        { label: '先垫专用聚氨酯举升垫块，再按对角顺序手打扭矩', preview: '资金+420 · 备件-8 · 精力-7 · 口碑+12', effects: { money: 420, stock: -8, rep: 12, energy: -7, integrity: 10 }, resultText: '凯文看你拿扭力扳手发出「咔哒」定力声，赞叹：全城就你够专业！' },
        { label: '没垫块直接拿木板凑合顶起来省时间', preview: '资金+360 · 精力-3 · 口碑-16 · 良心-12', effects: { money: 360, rep: -16, energy: -3, integrity: -12 }, resultText: '木板打滑刮花底盘护板，赔礼道歉还丢了整个富豪圈层！' }
      ]
    },
    {
      id: 'ev_22_interior_mold',
      minDay: 7, maxDay: 25,
      tag: '内饰精护',
      title: '天窗排水管堵死：泡水地毯发霉除臭翻新',
      speaker: '职场精英顾先生',
      avatarId: 'customer_m',
      emotion: 'angry',
      desc: '大雨后车里像发霉地下室，脚垫下全能拧出水。你用细钢丝疏通四根A柱排水管，再高温蒸汽杀菌烘干，彻底治本！',
      choices: [
        { label: '通排水管+拆椅蒸汽抽洗烘干，收 ¥360', preview: '资金+360 · 备件-12 · 精力-10 · 口碑+10', effects: { money: 360, stock: -12, rep: 10, energy: -10, integrity: 10 }, resultText: '车厢散发淡淡柑橘清香，顾先生当场办了全年精洗卡！' },
        { label: '喷两瓶浓烈香水遮味草草交车，收 ¥180', preview: '资金+180 · 备件-3 · 口碑-11 · 良心-10', effects: { money: 180, stock: -3, rep: -11, energy: -3, integrity: -10 }, resultText: '太阳一晒霉味混着廉价香精直冲脑门，顾先生气得直摇头。' }
      ]
    },
    {
      id: 'ev_23_gearbox_oil',
      minDay: 9, maxDay: 25,
      tag: '传动保养',
      title: '变速箱换油：重力换油还是循环机？',
      speaker: '老实车主周哥',
      avatarId: 'driver_m',
      emotion: 'neutral',
      desc: '十万公里老自动挡轻微顿挫，外头都忽悠花两千上循环机，但老变速箱油泥多，盲目高压循环反而容易冲堵阀体！',
      choices: [
        { label: '建议稳妥重力换油+换原厂滤网，实收 ¥420', preview: '资金+420 · 备件-12 · 口碑+10 · 良心+11', effects: { money: 420, stock: -12, rep: 10, energy: -7, integrity: 11 }, resultText: '换挡丝滑如初还没伤阀体！懂行的老司机都夸你是真技术派！' },
        { label: '硬推高利润循环机大套餐 ¥1580', preview: '资金+1580 · 备件-18 · 口碑-13 · 良心-15', effects: { money: 1580, stock: -18, rep: -13, energy: -8, integrity: -15 }, resultText: '高额营收落袋，可两周后阀体卡滞打滑，口碑惨遭反噬。' }
      ]
    },
    {
      id: 'ev_24_vlog_creator',
      minDay: 8, maxDay: 25,
      tag: '全城出圈',
      title: '解压洗车博主探店：请求拍摄厚泥变镜面大片',
      speaker: '百万粉探店博主阿飞',
      avatarId: 'blogger',
      emotion: 'happy',
      desc: '阿飞扛着稳定器找上门，想把你高压水枪一冲露镜面电光漆的解压过程拍成短视频，但他想让你免费精洗他的越野车。',
      choices: [
        { label: '免费精洗全力配合，拿出看家镀晶绝活出片！', preview: '备件-14 · 精力-10 · 口碑+15 · 引爆客流', effects: { money: 0, stock: -14, rep: 15, energy: -10, integrity: 6 }, resultText: '冲泥变身视频播放破百万！全城车主专程开车几十公里来打卡！' },
        { label: '按正常标准价收 ¥240，凭真本事不搞免费合作', preview: '资金+240 · 备件-8 · 精力-6 · 口碑+6', effects: { money: 240, stock: -8, rep: 6, energy: -6, integrity: 8 }, resultText: '阿飞反倒欣赏你的硬气与手艺，自费拍完还大力推荐了你的店！' }
      ]
    },
    {
      id: 'ev_25_brake_fluid_water',
      minDay: 10, maxDay: 25,
      tag: '安全底线',
      title: '刹车油含水量超4%：山路长下坡气阻隐患',
      speaker: '川藏自驾女骑手',
      avatarId: 'customer_f',
      emotion: 'happy',
      desc: '进藏前来做全车体检，你拿笔一测刹车油含水量亮红灯超4%，跑长下坡极易沸腾刹不住！',
      choices: [
        { label: '及时更换DOT4耐高温刹车油排净空气，收 ¥180', preview: '资金+180 · 备件-8 · 口碑+10 · 良心+11', effects: { money: 180, stock: -8, rep: 10, energy: -6, integrity: 11 }, resultText: '她从高原平安归来后，寄来一面写着「护航卫士」的锦旗！' },
        { label: '觉得看着还清亮就没提，省得麻烦', preview: '精力-1 · 口碑-9 · 良心-10', effects: { money: 0, rep: -9, energy: -1, integrity: -10 }, resultText: '半路下长坡刹车发软惊出一身冷汗，幸好没出大事。' }
      ]
    },
    {
      id: 'ev_26_four_wheel_align',
      minDay: 11, maxDay: 25,
      tag: '底盘绝活',
      title: '新车啃胎跑偏：拉杆前束精确调回0.05度',
      speaker: '长途客运队长',
      avatarId: 'driver_m',
      emotion: 'neutral',
      desc: '三条新胎跑一万公里内侧全磨光了，去了两家店都没调准。你查出是下摆臂球头间隙导致动态外八，先换球头再上四轮定位！',
      choices: [
        { label: '先紧固球头再精调前束倾角，收 ¥320', preview: '资金+320 · 备件-9 · 精力-8 · 口碑+11', effects: { money: 320, stock: -9, rep: 11, energy: -8, integrity: 10 }, resultText: '松手跑直线一毫米都不偏！队长佩服得竖起双拇指！' },
        { label: '不查球头直接做个普通定位草草收 ¥160', preview: '资金+160 · 精力-4 · 口碑-8 · 良心-8', effects: { money: 160, rep: -8, energy: -4, integrity: -8 }, resultText: '没过半月轮胎又开始啃内侧，名声受损。' }
      ]
    },
    {
      id: 'ev_27_matte_paint_trap',
      minDay: 12, maxDay: 25,
      tag: '超跑漆面',
      title: '哑光磨砂车漆：千万别拿抛光机往上怼！',
      speaker: '潮牌主理人迈克',
      avatarId: 'club',
      emotion: 'shocked',
      desc: '一台原厂哑光灰超跑来精洗，学徒差点上抛光蜡——哑光漆一抛就变亮斑，整块板子报废得重喷几万块！',
      choices: [
        { label: '换用哑光专用中性洗车液与无光封体剂，收 ¥520', preview: '资金+520 · 备件-12 · 精力-7 · 口碑+12', effects: { money: 520, stock: -12, rep: 12, energy: -7, integrity: 10 }, resultText: '高级丝绒磨砂质感丝毫不毁！迈克成了你的头号回头客！' },
        { label: '嫌换药水麻烦，用普通含蜡泡沫洗完交差', preview: '资金+420 · 备件-4 · 口碑-14 · 良心-12', effects: { money: 420, stock: -4, rep: -14, energy: -4, integrity: -12 }, resultText: '漆面洗出一块块油亮反光斑，差点赔掉半个月营业额！' }
      ]
    },
    {
      id: 'ev_28_night_ambulance',
      minDay: 13, maxDay: 25,
      tag: '深夜大义',
      title: '凌晨救援：送产妇去医院的私家车半路爆胎',
      speaker: '焦急准爸爸小李',
      avatarId: 'customer_m',
      emotion: 'shocked',
      desc: '快收摊了，一台双闪狂闪的车跛着轮毂拐进路口——副驾孕妇临盆，右前胎压到铁片彻底泄气！',
      choices: [
        { label: '电动扳手三分钟极速换上备胎，一分不收挥手放行！', preview: '精力-9 · 备件-5 · 口碑+18 · 良心+18', effects: { money: 0, stock: -5, rep: 18, energy: -9, integrity: 18 }, resultText: '母子平安！三天后小李抱着红鸡蛋和喜糖敲锣打鼓来感谢你，全街都红了眼眶！' },
        { label: '按夜间应急救援价收 ¥200 后帮换备胎', preview: '资金+200 · 精力-7 · 良心-4', effects: { money: 200, stock: -5, rep: 1, energy: -7, integrity: -4 }, resultText: '顺利赶到医院，收了辛苦费但也少了几分江湖侠气。' }
      ]
    },
    {
      id: 'ev_29_pdr_dent',
      minDay: 14, maxDay: 25,
      tag: '无痕修复',
      title: '冰雹砸出车顶小坑：免喷漆无痕顶平保原厂漆',
      speaker: '收藏级车主方总',
      avatarId: 'club',
      emotion: 'neutral',
      desc: '原厂金属漆最金贵，钣金喷漆会让豪车贬值几万。你祭出无痕修复钩针与光影灯板，不用刮腻子直接顶平！',
      choices: [
        { label: '对着灯板精雕细琢两小时无痕还原，收 ¥680', preview: '资金+680 · 精力-11 · 口碑+13 · 良心+10', effects: { money: 680, rep: 13, energy: -11, integrity: 10 }, resultText: '膜厚仪一测全车原版原漆！方总直接多给了两百茶水费！' },
        { label: '省事走传统刮灰补漆流程，收 ¥520', preview: '资金+520 · 备件-10 · 精力-5 · 口碑-6', effects: { money: 520, stock: -10, rep: -6, energy: -5, integrity: -5 }, resultText: '虽然看不太出，但有轻微色差，方总有些失望。' }
      ]
    },
    {
      id: 'ev_30_turbo_hose',
      minDay: 15, maxDay: 25,
      tag: '动力排障',
      title: '涡轮增压跑车没劲：只是卡箍松脱漏气',
      speaker: '赛道青年小博',
      avatarId: 'customer_m',
      emotion: 'shocked',
      desc: '急加速嘶嘶漏气没推背感，别家一口咬定涡轮增压器报废要换两万五。你打压一测，中冷器硅胶管卡箍滑丝崩开了！',
      choices: [
        { label: '换两只加强不锈钢喉箍紧固试车，收 ¥60', preview: '资金+60 · 备件-4 · 口碑+14 · 良心+15', effects: { money: 60, stock: -4, rep: 14, energy: -5, integrity: 15 }, resultText: '增压值瞬间打满！小博成了你的死忠粉，把整个改装圈全拉来了！' },
        { label: '装模作样拆装涡轮报维修费 ¥3200', preview: '资金+3200 · 口碑-22 · 良心-24', effects: { money: 3200, stock: -6, rep: -22, energy: -6, integrity: -24 }, resultText: '狠狠捞了一票，但改装圈消息灵通，三天后人人躲着你走。' }
      ]
    },
    {
      id: 'ev_31_ceramic_warranty',
      minDay: 17, maxDay: 25,
      tag: '售后承诺',
      title: '半年前镀晶老客回店：免费做一次驱水层维护',
      speaker: '老熟客唐姐',
      avatarId: 'customer_f',
      emotion: 'happy',
      desc: '唐姐半年前在你这做过镜面镀晶，如今回来问要不要重新花两千做全套。你泼水一试，底层结晶完好，只做驱水维护就行！',
      choices: [
        { label: '坦诚告知结晶完好，免费帮她做驱水激活维护', preview: '备件-7 · 精力-6 · 口碑+13 · 良心+12', effects: { money: 0, stock: -7, rep: 13, energy: -6, integrity: 12 }, resultText: '唐姐直呼没见过这么替客户省钱的老板，当场推荐了闺蜜的保时捷！' },
        { label: '劝她重新做全套豪华镀晶 ¥1480', preview: '资金+1480 · 备件-12 · 口碑-10 · 良心-12', effects: { money: 1480, stock: -12, rep: -10, energy: -8, integrity: -12 }, resultText: '进账可观，但少了那份让人死心塌地的信任感。' }
      ]
    },
    {
      id: 'ev_32_guild_visit',
      minDay: 19, maxDay: 25,
      tag: '匠心传承',
      title: '职校汽修班带队观摩：分享一线排障真功夫',
      speaker: '汽修系张老师',
      avatarId: 'inspector',
      emotion: 'happy',
      desc: '职业技术学院带着二十名年轻学徒来参观你的工坊，想请你抽空演示一遍胎压控制、漆面还原与透明报价原则。',
      choices: [
        { label: '停单半小时亲自示范，传授「修车先修心」行规', preview: '精力-10 · 口碑+15 · 良心+14 · 获赠耗材', effects: { money: 180, stock: 22, rep: 15, energy: -10, integrity: 14 }, resultText: '年轻学徒们眼里冒光，学校还授予你「匠心实训基地」铜牌！' },
        { label: '订单太忙礼貌谢绝，专心冲刺营业额', preview: '资金+380 · 精力-6', effects: { money: 380, energy: -6 }, resultText: '一口气又赶完两台大单，流水节节攀升。' }
      ]
    }
  ];

  // 工序提示文案
  var STEP_META = {
    pump:   { label: '补胎打气', hint: '按住车身或按钮控压打气，绿区松手！', icon: 'PUMP',   color: '#4ADE80' },
    wash:   { label: '高压冲泥', hint: '划屏喷射高压水柱，冲净厚泥露镜面漆！', icon: 'WASH',   color: '#1AD1FF' },
    wrench: { label: '电动扳手', hint: '点击或划过发光螺栓，拧紧换装锻造毂！', icon: 'WRENCH', color: '#FFB020' },
    polish: { label: '镜面镀晶', hint: '左右摩擦车身抛光，拉满9H镜面高光！',  icon: 'POLISH', color: '#E879F9' }
  };

  // 8项行业绝活秘方 / 成就徽章（跨局持久保存）
  var SECRETS = [
    { id: 'sec_pump',      name: '黄金胎压手',   desc: '补胎控压精准命中完美金区 5 次' },
    { id: 'sec_wash',      name: '镜面去泥王',   desc: '累计高压冲净 12 台厚泥车辆' },
    { id: 'sec_combo',     name: '连击修车狂魔', desc: '单局达成 6 连击不间断交付' },
    { id: 'sec_arc1',      name: '15元保险丝传奇', desc: '完成实业老板周总跨天回旋镖暗线' },
    { id: 'sec_arc2',      name: '汽配打假先锋', desc: '识破假机油并击退黑店围攻' },
    { id: 'sec_arc3',      name: '老车圆梦匠人', desc: '免费翻新陈伯30年情怀老爷车' },
    { id: 'sec_tier5',     name: '五阶殿堂之主', desc: '将路边修车摊升至5阶霓虹超跑殿堂' },
    { id: 'sec_no_hosp',   name: '钢铁作息掌柜', desc: '全程0住院稳健走完25天主线' }
  ];

  // res/art 外部素材热替换插槽
  var ART_SLOTS = {
    'shop-tier-1': '',
    'shop-tier-2': '',
    'shop-tier-3': '',
    'shop-tier-4': '',
    'shop-tier-5': '',
    'car-ebike-dirty': '',
    'car-ebike-clean': '',
    'car-suv-dirty': '',
    'car-suv-clean': '',
    'car-supercar-dirty': '',
    'car-supercar-clean': '',
    'tool-watergun': '',
    'tool-wrench': '',
    'avatar-boss-zhou': '',
    'avatar-rival-wang': '',
    'avatar-elder-chen': '',
    'avatar-customer-f': '',
    'avatar-driver-m': ''
  };

  function getUpgradeCost(upg, level) {
    return Math.round(upg.baseCost * Math.pow(upg.costMul, level));
  }

  function getVehicleById(id) {
    for (var i = 0; i < VEHICLES.length; i++) {
      if (VEHICLES[i].id === id) return VEHICLES[i];
    }
    return VEHICLES[0];
  }

  AIGCUtils.IndustryData = {
    THEME: THEME,
    SHOP_TIERS: SHOP_TIERS,
    VEHICLES: VEHICLES,
    DAYS: DAYS,
    UPGRADES: UPGRADES,
    EXAMS: EXAMS,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS,
    STEP_META: STEP_META,
    SECRETS: SECRETS,
    ART_SLOTS: ART_SLOTS,
    getUpgradeCost: getUpgradeCost,
    getVehicleById: getVehicleById
  };
})();
