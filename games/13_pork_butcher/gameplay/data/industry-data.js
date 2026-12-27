/**
 * industry-data.js — 《菜场猪肉档：一刀准传奇》核心行业数值、肉品部位、腊味配方、5阶升档、5关考核与32个真实猪肉档行业事件
 */
(function () {
  var PB = window.PorkButcher = window.PorkButcher || {};

  // 4大真实猪肉核心进货部位
  var PORK_CUTS = [
    {
      id: 'belly',
      name: '土黑猪五花',
      shortName: '五花肉',
      baseWholesale: 16,
      baseRetail: 28,
      colorLean: '#D6454A',
      colorFat: '#FFF3E2',
      layers: 5,
      tagline: '肥瘦五层分明，红烧扣肉抢手王',
      atlasDesc: '上等土黑猪下五花，肥瘦相间五层纹理，入口化油不腻，早市大妈必抢。'
    },
    {
      id: 'ribs',
      name: '鲜猪肋排',
      shortName: '鲜肋排',
      baseWholesale: 22,
      baseRetail: 38,
      colorLean: '#CC3E44',
      colorFat: '#F8EDE0',
      layers: 3,
      hasBone: true,
      tagline: '客单价最高，逢年过节必抢断货',
      atlasDesc: '中段精肋排，骨细肉厚，糖醋排骨与冬瓜排骨汤的绝对主角，毛利亮眼。'
    },
    {
      id: 'shoulder',
      name: '前腿梅花肉',
      shortName: '梅花肉',
      baseWholesale: 15,
      baseRetail: 27,
      colorLean: '#DF555A',
      colorFat: '#FCE8D5',
      layers: 4,
      tagline: '瘦中带雪花，切丝炒菜包饺子零差评',
      atlasDesc: '猪上肩精华梅花肉，筋膜细密、久炒不柴，识货老街坊和社区食堂的头号指定部位。'
    },
    {
      id: 'trotter',
      name: '猪蹄筒子骨',
      shortName: '蹄与棒骨',
      baseWholesale: 10,
      baseRetail: 20,
      colorLean: '#E48A7E',
      colorFat: '#FFF5E8',
      layers: 2,
      hasBone: true,
      tagline: '午后巧搭售清库神器，煲汤刚需不隔夜',
      atlasDesc: '带筋前蹄配饱满大筒骨，午后搭配边角鲜肉打包成煲汤套组，清库回款还能涨口碑。'
    }
  ];

  // 4种腊味与精分割增值图鉴（含腊月灌香肠）
  var SPECIALTY_ITEMS = [
    {
      id: 'canton_sausage',
      name: '广式甜酒腊肠',
      category: '腊味秘方',
      costStock: 4,
      staminaCost: 8,
      baseProfit: 185,
      repGain: 3,
      unlockDay: 1,
      desc: '三分肥七分瘦手工切丁，拌高度汾酒与白糖灌制，油润甘香，江浙广深街坊最爱。'
    },
    {
      id: 'sichuan_sausage',
      name: '川味麻辣烟熏肠',
      category: '腊味秘方',
      costStock: 5,
      staminaCost: 9,
      baseProfit: 235,
      repGain: 4,
      unlockDay: 6,
      desc: '汉源花椒配二荆条辣椒面拌肉，松柏木微熏七日，麻香透骨，年底一抢而空。'
    },
    {
      id: 'soup_combo',
      name: '午后鲜骨煲汤套组',
      category: '清库绝活',
      costStock: 3,
      staminaCost: 5,
      baseProfit: 118,
      repGain: 3,
      unlockDay: 1,
      desc: '午后将斩剩鲜肉配猪蹄筒子骨捆绑成家常煲汤包，零隔夜损耗，深受上班族欢迎。'
    },
    {
      id: 'blackpork_giftbox',
      name: '一刀准土黑猪年货礼盒',
      category: '品牌礼盒',
      costStock: 6,
      staminaCost: 10,
      baseProfit: 360,
      repGain: 6,
      unlockDay: 13,
      desc: '精细分割五花、梅花、肋排加双味腊肠礼盒装，返乡新农人破偏见的体面爆款。'
    }
  ];

  // 5阶店铺建筑肉眼可见跃升
  var SHOP_TIERS = [
    {
      tier: 1,
      name: '菜场角木砧肉摊',
      shortName: '木砧肉摊',
      upgradeCost: 0,
      reqRep: 0,
      dailyRent: 45,
      priceMult: 1.0,
      freshHold: 0,
      customerCap: 3,
      desc: '菜场拐角老铁木大墩子，一盏红罩暖灯，靠一双准手艺打天下。'
    },
    {
      tier: 2,
      name: '红灯白砖老肉档',
      shortName: '白砖老档',
      upgradeCost: 1100,
      reqRep: 55,
      dailyRent: 80,
      priceMult: 1.16,
      freshHold: 6,
      customerCap: 4,
      desc: '白瓷砖双开标准档口，不锈钢龙门挂钩、双红灯照明，老主顾一眼认准。'
    },
    {
      tier: 3,
      name: '冷鲜精分割肉铺',
      shortName: '冷鲜肉铺',
      upgradeCost: 2600,
      reqRep: 66,
      dailyRent: 130,
      priceMult: 1.32,
      freshHold: 14,
      customerCap: 4,
      desc: '玻璃冷鲜展示柜加部位精细分割牌，隔夜保鲜力大涨，配学徒帮工打秤。'
    },
    {
      tier: 4,
      name: '土黑猪品牌专卖店',
      shortName: '黑猪专卖',
      upgradeCost: 4800,
      reqRep: 78,
      dailyRent: 190,
      priceMult: 1.52,
      freshHold: 22,
      customerCap: 5,
      desc: '红木金匾品牌店，排酸冷链柜配腊肠试吃锅，年货礼盒供不应求。'
    },
    {
      tier: 5,
      name: '城南鲜肉金字旗舰馆',
      shortName: '金字旗舰',
      upgradeCost: 8200,
      reqRep: 88,
      dailyRent: 260,
      priceMult: 1.78,
      freshHold: 30,
      customerCap: 5,
      desc: '双层国潮鲜肉体验馆，工业园食堂与星级饭店冷链直供，全城肉铺标杆。'
    }
  ];

  // 4项核心装备与帮工升级（流派构建）
  var UPGRADES = [
    {
      id: 'cleaver',
      name: '阳江锻打片肉神刀',
      maxLevel: 3,
      costs: [480, 1150, 2200],
      icon: 'knife',
      desc: '扩大一刀准容错区间并提升完美切肉打赏，刀落肉断手感丝滑。',
      effectText: ['容错+0.015斤 · 完美赏+15%', '容错+0.03斤 · 完美赏+30%', '容错+0.045斤 · 完美赏+50%']
    },
    {
      id: 'cooler',
      name: '双温风冷保鲜柜',
      maxLevel: 3,
      costs: [560, 1300, 2400],
      icon: 'cooler',
      desc: '大幅降低每日与隔夜鲜度流失，梅雨酷暑照样肉色粉亮。',
      effectText: ['日鲜度损耗-35%', '日鲜度损耗-60% · 隔夜零变质', '排酸冷鲜加成 · 全品售价+12%']
    },
    {
      id: 'stuffer',
      name: '商用双速灌肠机',
      maxLevel: 3,
      costs: [620, 1450, 2600],
      icon: 'sausage',
      desc: '灌制广式/川味香肠更省精力、单批毛利暴涨，年底旺季印钞利器。',
      effectText: ['灌肠毛利+28% · 省精力2点', '灌肠毛利+55% · 省精力3点', '灌肠毛利+90% · 解锁爆单暴击']
    },
    {
      id: 'helper',
      name: '手脚麻利打包帮工',
      maxLevel: 3,
      costs: [520, 1280, 2350],
      icon: 'helper',
      desc: '分担斩骨称重体力，每天回精力并额外提升口碑与回头客流。',
      effectText: ['每日精力恢复+12 · 口碑+1', '每日精力恢复+22 · 客单价+10%', '每日精力恢复+34 · 全场稳增口碑']
    }
  ];

  // 每5天高潮生死考（Day 5 / 10 / 15 / 20 / 25）
  var MILESTONES = [
    {
      day: 5,
      id: 'exam_day5',
      title: '第五日大考 · 摊位月租与红灯秤具年检',
      speaker: 'market_chief',
      speakerName: '菜场管理员老郑',
      emotion: 'serious',
      desc: '开档第五天，市场管理处统一收本月摊位费 ¥650，同时市监突击复检电子秤精度与鲜肉检疫票。秤准肉鲜的档口还能评上「早市诚信红旗」！',
      checkLabel: '需缴摊位费 ¥650 · 校验鲜度≥65%与口碑≥52',
      options: [
        {
          label: '爽快缴租并亮出全部检疫票与标准秤',
          preview: '资金-650 · 若鲜度≥65%口碑+8并获红旗赏+280',
          apply: function (s) {
            s.money -= 650;
            if (s.freshness >= 65 && s.reputation >= 52) {
              s.money += 280;
              s.reputation += 8;
              s.conscience += 5;
              s.storyFlags.redFlagDay5 = true;
              return '检疫票齐全、秤准零误差！老郑亲手挂上诚信红旗，市场奖励 ¥280，早市大妈纷纷围过来买肉！';
            }
            s.reputation += 2;
            return '按期缴清摊位费 ¥650，虽未拿到红旗奖励，但顺利稳住档口继续经营。';
          }
        },
        {
          label: '先缓交一半摊位费，拿新鲜筒骨熬汤请街坊',
          preview: '资金-360 · 精力-10 · 口碑+5',
          apply: function (s) {
            s.money -= 360;
            s.stamina -= 10;
            s.reputation += 5;
            s.conscience += 2;
            return '老郑看你老实肯干宽限了一半尾款，你的热汤引来不少街坊排队，顺利渡过首考。';
          }
        }
      ]
    },
    {
      day: 10,
      id: 'exam_day10',
      title: '第十日大考 · 梅雨闷热停电保鲜生死战',
      speaker: 'slaughter_chen',
      speakerName: '屠宰场老陈',
      emotion: 'urgent',
      desc: '连续三天梅雨湿热，菜场午间线路跳闸停电两小时！案板上的白条肉眼看要发粘起味，整条肉行都在慌张甩卖。',
      checkLabel: '冷柜等级或快速清库决定今日是否巨亏',
      options: [
        {
          label: '立刻加购碎冰铺底 + 现做煲汤套组半价清鲜',
          preview: '资金-240 · 鲜度+22% · 口碑+7 · 良心+6',
          apply: function (s) {
            s.money -= 240;
            var bonus = (s.upgrades.cooler || 0) >= 1 ? 140 : 0;
            s.money += bonus;
            s.freshness = Math.min(100, s.freshness + 22);
            s.reputation += 7;
            s.conscience += 6;
            return bonus > 0
              ? '多亏早配了保鲜冷柜叠加冰床，一两肉都没坏！现拆煲汤包秒空，街坊夸你最讲良心！'
              : '紧急调来两筐碎冰保住肉质，午后清鲜套组一扫而空，保住了招牌口碑！';
          }
        },
        {
          label: '连夜赶工全部改灌广式腊肠锁鲜增值',
          preview: '精力-18 · 资金+420 · 鲜度+14%',
          apply: function (s) {
            s.stamina -= 18;
            s.money += 420 + (s.upgrades.stuffer || 0) * 120;
            s.freshness = Math.min(100, s.freshness + 14);
            s.reputation += 4;
            s.atlasUnlocked.canton_sausage = true;
            return '危机秒变商机！趁肉还紧实全切成丁灌成甜酒腊肠，街坊抢着预订，反赚一笔！';
          }
        }
      ]
    },
    {
      day: 15,
      id: 'exam_day15',
      title: '第十五日大考 · 腊月前哨与同行恶性价格战',
      speaker: 'rival_lai',
      speakerName: '隔壁黑心档主老赖',
      emotion: 'smug',
      desc: '刚入冬风，隔壁老赖拉来一批来路不明的低价冻膘肉，立起大牌子全线每斤直降 3 元，门口喇叭喊得震天响，瞬间吸走一半买菜大妈！',
      checkLabel: '用真鲜肉实力与一刀准口碑正面破局',
      options: [
        {
          label: '当街做「鲜肉贴纸不湿」试验 + 现煎土黑猪五花试吃',
          preview: '资金-220 · 精力-12 · 口碑+12 · 良心+8',
          apply: function (s) {
            s.money -= 220;
            s.stamina -= 12;
            s.reputation += 12;
            s.conscience += 8;
            s.storyFlags.paperTestWin = true;
            return '草纸往你家鲜肉上一贴干爽不渗水，再一煎满街肉香！大妈们回过神来全涌回你档口排队！';
          }
        },
        {
          label: '精准挑出梅花与肋排推「一刀准免单挑战」聚人气',
          preview: '精力-15 · 资金+380 · 口碑+8',
          apply: function (s) {
            s.stamina -= 15;
            s.money += 380;
            s.reputation += 8;
            s.conscience += 4;
            return '你连切五刀误差全在 0.03 斤内，围观大爷大妈拍手叫绝，生意反超隔壁两倍！';
          }
        }
      ]
    },
    {
      day: 20,
      id: 'exam_day20',
      title: '第二十日大考 · 腊月灌肠爆单极限冲刺',
      speaker: 'canteen_wang',
      speakerName: '食堂采购王大姐',
      emotion: 'excited',
      desc: '腊月二十风干黄金期到了！整条街都在排队找你代灌广式、川味香肠，工业园和社区老主顾一口气甩来 300 斤腊味急单，全看你敢不敢接！',
      checkLabel: '检验产能、精力与资金周转的巅峰冲刺',
      options: [
        {
          label: '高薪请两名熟手连夜加灌，保质保量吃下大单',
          preview: '精力-16 · 资金+1250 · 口碑+10 · 鲜度+8%',
          apply: function (s) {
            s.stamina -= 16;
            var bonus = (s.upgrades.stuffer || 0) * 260 + (s.storyFlags.canteenContract ? 450 : 0);
            s.money += 1250 + bonus;
            s.reputation += 10;
            s.freshness = Math.min(100, s.freshness + 8);
            s.conscience += 5;
            s.atlasUnlocked.sichuan_sausage = true;
            return '全员通宵奋战，两百斤广式、川味香肠一字排开油光发亮，单日狂收 ¥' + (1250 + bonus) + '！';
          }
        },
        {
          label: '限量精做百斤精品年货礼盒，宁缺毋滥守口碑',
          preview: '精力-8 · 资金+760 · 口碑+12 · 良心+7',
          apply: function (s) {
            s.stamina -= 8;
            s.money += 760;
            s.reputation += 12;
            s.conscience += 7;
            s.atlasUnlocked.blackpork_giftbox = true;
            return '限量礼盒一小时抢空，既保住身体精力，又把品牌溢价彻底打响！';
          }
        }
      ]
    },
    {
      day: 25,
      id: 'exam_day25',
      title: '第二十五日终局 · 除夕年猪王金字招牌评定',
      speaker: 'market_chief',
      speakerName: '菜场评审团与街坊代表',
      emotion: 'happy',
      desc: '二十五天风雨打拼来到除夕早市！全城农贸协会、社区食堂代表与百位老街坊齐聚档口，共同评定今年「城南鲜肉金字招牌」，你准备如何打响收官压轴一战？',
      checkLabel: '压轴收官表现将直接计入最终人生战报评级',
      options: [
        {
          label: '开宰整头高山土黑猪，当场表演「蒙眼一刀准」回馈老客',
          preview: '精力-10 · 资金+1580 · 口碑+14 · 良心+8',
          apply: function (s) {
            s.stamina -= 10;
            s.money += 1580;
            s.reputation += 14;
            s.conscience += 8;
            return '手起刀落一斤二两分毫不差！满菜场喝彩声震屋顶，除夕年猪一小时抢购一空！';
          }
        },
        {
          label: '给独居老人免费送斤腊肠与筒子骨，用情义封神收官',
          preview: '资金+880 · 口碑+18 · 良心+15',
          apply: function (s) {
            s.money += 880;
            s.reputation += 18;
            s.conscience += 15;
            return '老街坊眼眶泛红竖起大拇指，社区媒体争相报道，你的档口成了全城最有温度的招牌！';
          }
        }
      ]
    }
  ];

  // 32个本作专属真实猪肉档行业事件（0凑数重复，每条含行业行话、四维权衡与实质分化选项）
  var INDUSTRY_EVENTS = [
    {
      id: 'evt_01_warm_pork',
      title: '凌晨三点抢「热鲜土黑猪」',
      speaker: 'slaughter_chen',
      speakerName: '屠宰场老陈',
      emotion: 'excited',
      desc: '刚过检疫线的两扇高山散养土黑猪冒着热气，膘厚白润，但批发价每斤比普通白猪贵 4 元，隔壁几家都在犹豫。',
      options: [
        { label: '咬牙包下半扇土黑猪，主打高端鲜香', preview: '资金-280 · 库存+10斤 · 鲜度+12% · 口碑+5', effect: { money: -280, stock: 10, freshness: 12, reputation: 5, conscience: 3 } },
        { label: '稳健拿半扇普通鲜白条，留足周转本金', preview: '资金-140 · 库存+8斤 · 鲜度+4%', effect: { money: -140, stock: 8, freshness: 4 } }
      ]
    },
    {
      id: 'evt_02_remove_skin',
      title: '大妈要求「去皮剔筋不加价」',
      speaker: 'auntie_li',
      speakerName: '精明大妈李婶',
      emotion: 'serious',
      desc: '李婶挑了一块前腿梅花肉，非让你把皮削得干干净净、白筋全剔掉，还要按带皮原价称重，后面还排着四个熟客。',
      options: [
        { label: '笑呵呵爽快去皮剔筋，猪皮留着熬冻送人', preview: '资金-28 · 精力-5 · 口碑+6 · 良心+4', effect: { money: -28, stamina: -5, reputation: 6, conscience: 4 } },
        { label: '耐心解释损耗行规，折中去皮每斤微加1元', preview: '资金+45 · 口碑+1', effect: { money: 45, reputation: 1 } }
      ]
    },
    {
      id: 'evt_03_red_lamp_rule',
      title: '生鲜灯新规：撤换偏色美颜红灯',
      speaker: 'inspector',
      speakerName: '市监巡查员小周',
      emotion: 'serious',
      desc: '新规落地严查偏色「生鲜美颜灯」，全菜场都在抢购高显色白光灯。换灯要花一笔钱，但真鲜肉根本不怕白光照！',
      options: [
        { label: '当场换上合规高显色白光灯，真鲜不怕照', preview: '资金-180 · 口碑+9 · 良心+7', effect: { money: -180, reputation: 9, conscience: 7 } },
        { label: '先调暗旧灯凑合两天，省下灯具预算', preview: '口碑-4 · 良心-5', effect: { reputation: -4, conscience: -5 } }
      ]
    },
    {
      id: 'evt_04_soup_bones',
      title: '午后滞销筒子骨巧搭售',
      speaker: 'helper_xiaohu',
      speakerName: '帮工小伙阿乐',
      emotion: 'happy',
      desc: '下午两点早市散了，案板还剩 5 斤带肉大筒骨和两只前蹄，放过夜准掉色。阿乐提议斩成段搭点碎肉做煲汤包。',
      options: [
        { label: '挥刀斩段配葱姜，推出 38 元老火煲汤套组', preview: '精力-7 · 资金+210 · 鲜度+9% · 口碑+4', effect: { stamina: -7, money: 210, freshness: 9, reputation: 4 } },
        { label: '低价整盘批给楼下粉面馆熬高汤', preview: '资金+115 · 鲜度+6%', effect: { money: 115, freshness: 6 } }
      ]
    },
    {
      id: 'evt_05_minced_meat',
      title: '宝妈指定「纯手工剁饺子馅」',
      speaker: 'mom_lin',
      speakerName: '年轻宝妈林姐',
      emotion: 'happy',
      desc: '林姐嫌电动绞肉机发热发柴、洗不干净，点名让你用双刀把两斤三肥七瘦的前腿肉纯手工剁成石榴籽馅。',
      options: [
        { label: '双刀齐舞哒哒响，十来分钟剁出弹牙手工馅', preview: '精力-9 · 资金+138 · 口碑+6 · 良心+3', effect: { stamina: -9, money: 138, reputation: 6, conscience: 3 } },
        { label: '当面用开水烫洗绞肉机再绞，省力又卫生', preview: '精力-3 · 资金+92 · 口碑+2', effect: { stamina: -3, money: 92, reputation: 2 } }
      ]
    },
    {
      id: 'evt_06_spare_ribs_cut',
      title: '小排斩段讲究「一寸见方」',
      speaker: 'chef_qiang',
      speakerName: '私房菜主厨阿强',
      emotion: 'serious',
      desc: '街口私房菜馆临时缺 8 斤精肋排，要求避开硬脊骨、每块斩成精准一寸小段，不能带碎骨渣，做得好以后天天拿货。',
      options: [
        { label: '换重斩骨刀精修去碎渣，分毫不马虎', preview: '精力-10 · 库存-6斤 · 资金+340 · 口碑+7', effect: { stamina: -10, stock: -6, money: 340, reputation: 7, conscience: 3 } },
        { label: '连大排带小排混着快斩，赶时间交货', preview: '精力-4 · 库存-6斤 · 资金+210 · 口碑-3', effect: { stamina: -4, stock: -6, money: 210, reputation: -3, conscience: -2 } }
      ]
    },
    {
      id: 'evt_07_scale_calibration',
      title: '老街坊自带弹簧秤复称挑刺',
      speaker: 'grandpa_zhou',
      speakerName: '倔脾气周大爷',
      emotion: 'serious',
      desc: '周大爷拎着一把用了二十年的老杆秤，买完一斤半五花非要当众复称，菜场过道瞬间围了一圈看热闹的街坊。',
      options: [
        { label: '大大方方拿去复称，少一钱直接白送整块肉', preview: '资金+120 · 口碑+9 · 良心+5', effect: { money: 120, reputation: 9, conscience: 5 } },
        { label: '顺手添块小瘦肉「饶头」，笑呵呵化干戈', preview: '资金+65 · 口碑+5 · 良心+3', effect: { money: 65, reputation: 5, conscience: 3 } }
      ]
    },
    {
      id: 'evt_08_pork_liver',
      title: '凌晨抢手副产品：粉嫩土猪肝与粉肠',
      speaker: 'slaughter_chen',
      speakerName: '屠宰场老陈',
      emotion: 'happy',
      desc: '老陈私下给你留了一副极品沙肝和两条雪白粉肠，老广煲粥炒猪肝抢破头，就是极考验早市两小时内卖完。',
      options: [
        { label: '全部拿下，早市一开立刻挂牌限量现切', preview: '资金-90 · 资金+270 · 精力-6 · 口碑+5', effect: { money: 180, stamina: -6, reputation: 5 } },
        { label: '只拿猪肝不碰易坏粉肠，稳妥保鲜', preview: '资金+95 · 鲜度+3%', effect: { money: 95, freshness: 3 } }
      ]
    },
    {
      id: 'evt_09_canton_wine',
      title: '老街坊自带高度玫瑰露酒来灌肠',
      speaker: 'auntie_li',
      speakerName: '老主顾陈阿姨',
      emotion: 'happy',
      desc: '陈阿姨拎着自家珍藏的玫瑰露酒和 15 斤订单来找你代灌广式腊肠，要求手工切条不绞泥，每斤愿付 12 元加工费加买你的肉。',
      options: [
        { label: '手切一厘米见方肉丁，古法慢灌锁住酒香', preview: '精力-12 · 资金+460 · 口碑+8 · 解锁广式图鉴', effect: { stamina: -12, money: 460, reputation: 8, conscience: 4, unlockAtlas: 'canton_sausage' } },
        { label: '用粗孔绞肉盘快灌，当天就能提货', preview: '精力-5 · 资金+260 · 口碑+2', effect: { stamina: -5, money: 260, reputation: 2 } }
      ]
    },
    {
      id: 'evt_10_sichuan_pepper',
      title: '川渝老乡团购正宗麻辣烟熏肠',
      speaker: 'chef_qiang',
      speakerName: '工地包工头老刘',
      emotion: 'excited',
      desc: '附近工地二十个川渝兄弟想吃家乡味，点名用汉源红花椒和二荆条灌 25 斤川味香肠，做得地道年后全工地都在你这买肉。',
      options: [
        { label: '现炒花椒磨粉配柏枝熏香，做足川味魂', preview: '精力-13 · 资金+520 · 口碑+9 · 解锁川味图鉴', effect: { stamina: -13, money: 520, reputation: 9, conscience: 4, unlockAtlas: 'sichuan_sausage' } },
        { label: '按普通微辣配方灌制，省时省料', preview: '精力-5 · 资金+280 · 口碑+1', effect: { stamina: -5, money: 280, reputation: 1 } }
      ]
    },
    {
      id: 'evt_11_knife_sharpen',
      title: '老磨刀匠路过菜场吆喝「磨剪子呛菜刀」',
      speaker: 'grandpa_zhou',
      speakerName: '磨刀老师傅',
      emotion: 'happy',
      desc: '连切几天肋排，你的片肉刀刃微微卷口。老师傅扛着天然青石水磨凳路过，开价 80 元精磨全套五把肉刀。',
      options: [
        { label: '全套五把刀水磨开锋，磨完吹毛断发', preview: '资金-80 · 精力+8 · 明日完美切肉更顺手', effect: { money: -80, stamina: 8, reputation: 3 } },
        { label: '自己拿磨刀棒蹭两下省点开支', preview: '精力-5 · 资金+0', effect: { stamina: -5 } }
      ]
    },
    {
      id: 'evt_12_rainy_morning',
      title: '暴雨倾盆早市客流锐减',
      speaker: 'helper_xiaohu',
      speakerName: '帮工小伙阿乐',
      emotion: 'worried',
      desc: '天刚亮下起瓢泼大雨，菜场过道积水没过鞋底，早市一小时只来了三个熟客，案板上还压着十几斤鲜肉。',
      options: [
        { label: '在小区业主群发「雨天鲜肉送货上门」接龙', preview: '精力-11 · 资金+310 · 口碑+8 · 鲜度+8%', effect: { stamina: -11, money: 310, reputation: 8, conscience: 4, freshness: 8 } },
        { label: '提前把肉收进冷柜保鲜，歇半天养精力', preview: '精力+14 · 鲜度-4% · 资金-40', effect: { stamina: 14, freshness: -4, money: -40 } }
      ]
    },
    {
      id: 'evt_13_pork_belly_layers',
      title: '东坡肉行家专挑「硬肋五层花」',
      speaker: 'chef_qiang',
      speakerName: '退休老厨师吴伯',
      emotion: 'serious',
      desc: '吴伯家里办金婚宴要做东坡肉，非要切一整条方方正正的四寸硬肋下五花，绝不能拿奶脯软五花糊弄。',
      options: [
        { label: '忍痛拆开镇档整扇黑猪，切出最正下五花', preview: '库存-4斤 · 资金+265 · 口碑+8 · 良心+5', effect: { stock: -4, money: 265, reputation: 8, conscience: 5 } },
        { label: '拿外观相近的边角五花顶上，省下好料', preview: '库存-4斤 · 资金+190 · 口碑-6 · 良心-7', effect: { stock: -4, money: 190, reputation: -6, conscience: -7 } }
      ]
    },
    {
      id: 'evt_14_short_video_visit',
      title: '本地探店博主举着手机拍「一刀准挑战」',
      speaker: 'blogger_kai',
      speakerName: '市井探店阿凯',
      emotion: 'excited',
      desc: '拥有十万街坊粉的美食探店博主路过你档口，举着云台喊话：老板敢不敢盲切一斤六两梅花肉，误差半两内我免费帮你吆喝！',
      options: [
        { label: '擦亮菜刀当场接招，凭真本事一刀定音', preview: '精力-6 · 资金+240 · 口碑+11', effect: { stamina: -6, money: 240, reputation: 11, conscience: 3 } },
        { label: '低调摆手谢绝炒作，先把眼前老街坊伺候好', preview: '口碑+4 · 良心+4 · 精力+4', effect: { reputation: 4, conscience: 4, stamina: 4 } }
      ]
    },
    {
      id: 'evt_15_chopping_block_crack',
      title: '老铁木肉墩干裂起木刺',
      speaker: 'helper_xiaohu',
      speakerName: '帮工小伙阿乐',
      emotion: 'worried',
      desc: '北风一起，用了三年的铁木大圆墩边缘裂开一道细缝，斩骨头时容易掉木屑粘在肉上，极影响卫生观感。',
      options: [
        { label: '花 160 元请木匠刨平刷盐水箍铁圈，彻底翻新', preview: '资金-160 · 鲜度+8% · 口碑+6 · 良心+5', effect: { money: -160, freshness: 8, reputation: 6, conscience: 5 } },
        { label: '拿湿抹布盖着凑合斩，月底再换新墩子', preview: '口碑-4 · 鲜度-5%', effect: { reputation: -4, freshness: -5 } }
      ]
    },
    {
      id: 'evt_16_pig_feed_rumor',
      title: '菜场流传「猪价明天要大跌」小道消息',
      speaker: 'slaughter_chen',
      speakerName: '同行老周',
      emotion: 'worried',
      desc: '早市还没收摊，传言外省生猪调运放开、明早屠宰场白条批发价可能暴跌，同行都在恐慌性甩货。',
      options: [
        { label: '不传谣不贱卖，按正常节奏把鲜肉卖给熟客', preview: '资金+145 · 口碑+4 · 精力+4', effect: { money: 145, reputation: 4, stamina: 4 } },
        { label: '午后精准推出满 60 送猪骨活动，快速回笼本金', preview: '库存-5斤 · 资金+240 · 口碑+6', effect: { stock: -5, money: 240, reputation: 6 } }
      ]
    },
    {
      id: 'evt_17_neck_meat_secret',
      title: '行家低价求购「护心肉与二层肉」',
      speaker: 'chef_qiang',
      speakerName: '烧烤店老板大军',
      emotion: 'excited',
      desc: '一头猪身上只有几两黄金六两肉（猪颈雪花）和护心肉，大军想高价包圆你今后一周所有的珍稀零星部位。',
      options: [
        { label: '精细分割单列价目，跟烧烤店签稳定小单', preview: '精力-6 · 资金+290 · 口碑+5', effect: { stamina: -6, money: 290, reputation: 5 } },
        { label: '留给每天最早排队的街坊按平价尝鲜', preview: '资金+110 · 口碑+9 · 良心+6', effect: { money: 110, reputation: 9, conscience: 6 } }
      ]
    },
    {
      id: 'evt_18_lard_cracklings',
      title: '板油肥膘堆积，熬猪油还是做油渣',
      speaker: 'auntie_li',
      speakerName: '老主顾李婶',
      emotion: 'happy',
      desc: '精修瘦肉和梅花肉切下来八斤雪白猪板油，直接卖肥肉没人要，但老一辈冬天拌面炒青菜就馋那口猪油香。',
      options: [
        { label: '小火慢熬装玻璃罐，配酥脆猪油渣热卖', preview: '精力-8 · 资金+230 · 口碑+7', effect: { stamina: -8, money: 230, reputation: 7, conscience: 3 } },
        { label: '打八折卖给街角酥饼铺做起酥油', preview: '资金+125 · 精力+2', effect: { money: 125, stamina: 2 } }
      ]
    },
    {
      id: 'evt_19_old_woman_short_change',
      title: '独居阿婆凑不够零钱想买半斤瘦肉',
      speaker: 'grandpa_zhou',
      speakerName: '巷尾独居赵阿婆',
      emotion: 'worried',
      desc: '赵阿婆攥着皱巴巴的八块钱，小声问能不能切半斤嫩里脊给生病的老伴煮粥，其实按行情得十二块。',
      options: [
        { label: '切足七两嫩里脊还搭两块筒骨，只收八块', preview: '资金-18 · 口碑+10 · 良心+10', effect: { money: -18, reputation: 10, conscience: 10 } },
        { label: '按八块钱精准切四两半，明码标价童叟无欺', preview: '资金+8 · 口碑+2 · 良心+2', effect: { money: 8, reputation: 2, conscience: 2 } }
      ]
    },
    {
      id: 'evt_20_fake_blackpork_supplier',
      title: '游商兜售「便宜三成冻土黑猪」',
      speaker: 'rival_lai',
      speakerName: '陌生冻品贩子',
      emotion: 'smug',
      desc: '一个陌生贩子开着面包车在菜场后门压低声音：老弟，我这批解冻黑猪五花只要 10 块一斤，放红灯底下谁也看不出来！',
      options: [
        { label: '厉声轰走并举报给市场管理处，绝不砸招牌', preview: '口碑+8 · 良心+12 · 鲜度+4%', effect: { reputation: 8, conscience: 12, freshness: 4 } },
        { label: '暗中吃进一箱掺着卖，赚把快钱', preview: '资金+360 · 鲜度-18% · 口碑-12 · 良心-18', effect: { money: 360, freshness: -18, reputation: -12, conscience: -18 } }
      ]
    },
    {
      id: 'evt_21_winter_solstice',
      title: '冬至包饺子潮：前腿肉馅卖到脱销',
      speaker: 'auntie_li',
      speakerName: '早市排队街坊们',
      emotion: 'excited',
      desc: '明天就是冬至！大妈们早早就来抢「三肥七瘦前腿肉」，队尾一直排到了菜场大门口，你临时还能联系屠宰场加急补货。',
      options: [
        { label: '火速调车加急补进 14 斤前腿肉，趁潮大卖', preview: '资金-190 · 库存+14斤 · 资金+460 · 精力-10', effect: { money: 270, stock: 14, stamina: -10, reputation: 6 } },
        { label: '按现有鲜肉限购每人两斤，绝不涨价哄抢', preview: '库存-5斤 · 资金+190 · 口碑+10 · 良心+6', effect: { stock: -5, money: 190, reputation: 10, conscience: 6 } }
      ]
    },
    {
      id: 'evt_22_pork_blood_tofu',
      title: '杀猪菜旺季：新鲜血旺与拆骨肉爆火',
      speaker: 'slaughter_chen',
      speakerName: '屠宰场老陈',
      emotion: 'happy',
      desc: '气温骤降，街坊们都馋酸菜白肉血旺锅。老陈送来几盆刚凝好的鲜猪血和拆骨头肉，问你要不要顺带搭售。',
      options: [
        { label: '配好五花白肉+鲜血旺套装，一锅端回家', preview: '精力-6 · 资金+265 · 口碑+6', effect: { stamina: -6, money: 265, reputation: 6 } },
        { label: '专心卖好本行精品肉，谢绝杂项省心力', preview: '精力+8 · 口碑+1', effect: { stamina: 8, reputation: 1 } }
      ]
    },
    {
      id: 'evt_23_sausage_drying_rain',
      title: '阴雨回南天：晾晒香肠怕发霉起酸',
      speaker: 'helper_xiaohu',
      speakerName: '帮工小伙阿乐',
      emotion: 'worried',
      desc: '屋檐下挂着街坊寄存代晾的八十斤香肠，天气预报说明晚有回南雾气，不处理容易长白霉砸了腊味名声。',
      options: [
        { label: '连夜搬进里屋开除湿风机与炭盆微烘', preview: '资金-110 · 精力-9 · 口碑+9 · 良心+7', effect: { money: -110, stamina: -9, reputation: 9, conscience: 7 } },
        { label: '逐个打电话让街坊提前取回家自晾', preview: '精力-4 · 口碑+3 · 良心+3', effect: { stamina: -4, reputation: 3, conscience: 3 } }
      ]
    },
    {
      id: 'evt_24_hotel_trial_order',
      title: '老字号酒楼总厨来挑「扣肉方子」',
      speaker: 'chef_qiang',
      speakerName: '金鼎酒楼总厨',
      emotion: 'serious',
      desc: '本地老字号酒楼办婚宴需要 20 斤规格统一的五花扣肉方子，肥膘厚度要求误差不超 3 毫米，先拿你这试单。',
      options: [
        { label: '亲自量尺精切二十块标准方肉，惊艳总厨', preview: '精力-12 · 库存-8斤 · 资金+490 · 口碑+10', effect: { stamina: -12, stock: -8, money: 490, reputation: 10, conscience: 4 } },
        { label: '档口散客太忙，稳妥先接一半十斤试单', preview: '精力-5 · 库存-4斤 · 资金+230 · 口碑+4', effect: { stamina: -5, stock: -4, money: 230, reputation: 4 } }
      ]
    },
    {
      id: 'evt_25_apprentice_mistake',
      title: '帮工切排骨差点伤手，切歪了一大块',
      speaker: 'helper_xiaohu',
      speakerName: '帮工小伙阿乐',
      emotion: 'worried',
      desc: '阿乐急着帮老客斩排骨，手滑把一块两斤精肋排斩得参差不齐，吓得满脸通红，主动说从自己工钱里扣。',
      options: [
        { label: '先检查没伤到手，亲自教他按骨缝下刀技巧', preview: '资金-45 · 精力-5 · 口碑+5 · 良心+8', effect: { money: -45, stamina: -5, reputation: 5, conscience: 8 } },
        { label: '严肃立规矩扣半天工钱，碎排折价卖掉', preview: '资金+55 · 良心-3 · 精力+2', effect: { money: 55, conscience: -3, stamina: 2 } }
      ]
    },
    {
      id: 'evt_26_community_groupbuy',
      title: '小区团长谈「生鲜社区团购」合作',
      speaker: 'mom_lin',
      speakerName: '锦绣园团长林姐',
      emotion: 'excited',
      desc: '隔壁三个新建小区全是年轻上班族，早上起不来逛菜场，团长想每周在你这团 30 份切好分装的「一顿鲜肉盒」。',
      options: [
        { label: '购入真空托盘做精细分装，打通年轻人市场', preview: '资金-150 · 资金+430 · 精力-9 · 口碑+8', effect: { money: 280, stamina: -9, reputation: 8, conscience: 4 } },
        { label: '只接周末大单，平时专注服务菜场老街坊', preview: '资金+140 · 口碑+3', effect: { money: 140, reputation: 3 } }
      ]
    },
    {
      id: 'evt_27_pork_skin_jelly',
      title: '老街坊求购刮毛干净的「精品肉皮」',
      speaker: 'auntie_li',
      speakerName: '爱做皮冻的张姨',
      emotion: 'happy',
      desc: '冬天家家户户爱熬水晶肉皮冻，可嫌自己拔猪毛太麻烦。你档口每天去皮积攒的肉皮，用喷枪燎净刮白就能卖高价。',
      options: [
        { label: '午休用火枪燎净刮白切丝，瞬间抢购一空', preview: '精力-7 · 资金+195 · 口碑+6', effect: { stamina: -7, money: 195, reputation: 6 } },
        { label: '买肉满 50 元免费送一张鲜肉皮，狂刷好评', preview: '口碑+9 · 良心+6', effect: { reputation: 9, conscience: 6 } }
      ]
    },
    {
      id: 'evt_28_night_rest_choice',
      title: '凌晨一点腰酸背痛：熬夜抢头批还是养精蓄锐',
      speaker: 'slaughter_chen',
      speakerName: '闹钟与酸痛的肩膀',
      emotion: 'tired',
      desc: '连轴转了几天，凌晨两点半闹钟响时你肩膀僵得抬不起来。今天屠宰场头批好肉紧俏，但硬扛怕把身子熬垮。',
      options: [
        { label: '贴两片膏药咬牙冲屠宰场，抢下头批鲜肋排', preview: '精力-12 · 库存+9斤 · 资金+160 · 鲜度+10%', effect: { stamina: -12, stock: 9, money: 160, freshness: 10 } },
        { label: '让老陈代留二批鲜肉，多睡两小时保住精力', preview: '精力+24 · 资金-45 · 鲜度-3%', effect: { stamina: 24, money: -45, freshness: -3 } }
      ]
    },
    {
      id: 'evt_29_quarantine_stamp',
      title: '新客质疑「猪皮蓝紫检疫章洗不掉」',
      speaker: 'mom_lin',
      speakerName: '初逛菜场的小白领',
      emotion: 'worried',
      desc: '一位年轻顾客盯着猪皮上的紫色滚筒章皱眉发抖，怀疑是不是劣质色素，引得旁边两位路人也停步观望。',
      options: [
        { label: '微笑科普「食品级检疫合格章」并展示今日双证', preview: '资金+115 · 口碑+8 · 良心+5', effect: { money: 115, reputation: 8, conscience: 5 } },
        { label: '顺手把带章的猪皮削掉换块净面，快速成交', preview: '资金+85 · 口碑+3', effect: { money: 85, reputation: 3 } }
      ]
    },
    {
      id: 'evt_30_smoked_bacon',
      title: '山里表叔送来果木熏腊肉秘方',
      speaker: 'cousin_ming',
      speakerName: '山乡表叔',
      emotion: 'happy',
      desc: '表叔进城顺道带来一袋橘子皮与柏树枝，教你做不发黑、琥珀透亮的「果木腊五花」，腊月里比鲜肉毛利翻一番！',
      options: [
        { label: '当场拿 6 斤五花试做首批琥珀腊肉，预售爆单', preview: '库存-6斤 · 精力-9 · 资金+440 · 口碑+7', effect: { stock: -6, stamina: -9, money: 440, reputation: 7, conscience: 3 } },
        { label: '先把秘方记进肉铺秘籍，请表叔吃顿好饭', preview: '资金-60 · 精力+10 · 口碑+4', effect: { money: -60, stamina: 10, reputation: 4 } }
      ]
    },
    {
      id: 'evt_31_year_end_pig_auction',
      title: '乡下生态农场喊你包「整头三百斤年猪」',
      speaker: 'slaughter_chen',
      speakerName: '农场主老韩',
      emotion: 'excited',
      desc: '年底生态农场出栏一批吃红薯玉米长大的 300 斤散养年猪，整头包下能省 25% 进价，但得一次掏出 ¥680 订金。',
      options: [
        { label: '果断拍板包下整头年猪，早市全部位现拆爆卖', preview: '资金-680 · 库存+22斤 · 鲜度+18% · 口碑+9', effect: { money: -680, stock: 22, freshness: 18, reputation: 9, conscience: 5 } },
        { label: '联合隔壁熟识的羊肉档合伙拼半头，稳健控制风险', preview: '资金-320 · 库存+11斤 · 鲜度+10% · 口碑+4', effect: { money: -320, stock: 11, freshness: 10, reputation: 4 } }
      ]
    },
    {
      id: 'evt_32_giftbox_custom_order',
      title: '企业工会定制 30 盒「鲜肉腊味年礼」',
      speaker: 'canteen_wang',
      speakerName: '园区工会李主任',
      emotion: 'excited',
      desc: '听说了你一刀准和零隔夜的好口碑，园区工会想订 30 份年终福利礼盒（每盒含土黑猪五花+肋排+双味腊肠），要求三天内齐货！',
      options: [
        { label: '精选上等部位加定制红金礼盒，打响品牌名号', preview: '精力-14 · 资金+820 · 口碑+11 · 解锁礼盒图鉴', effect: { stamina: -14, money: 820, reputation: 11, conscience: 5, unlockAtlas: 'blackpork_giftbox' } },
        { label: '精简包装按实在斤两让利，主打性价比口碑', preview: '精力-8 · 资金+520 · 口碑+9 · 良心+7', effect: { stamina: -8, money: 520, reputation: 9, conscience: 7 } }
      ]
    }
  ];

  // 日常早市顾客角色与真实口播台词库
  var CUSTOMER_TEMPLATES = [
    { id: 'auntie_li', name: '买菜大妈李婶', cutBias: 'belly', weights: [1.0, 1.2, 1.5], lines: ['老板！切 {w} 斤土黑猪五花，肥瘦相间做红烧肉！', '小伙子，一刀给我片 {w} 斤下五花，别带硬皮哈！'] },
    { id: 'grandpa_zhou', name: '倔脾气周大爷', cutBias: 'shoulder', weights: [0.8, 1.0, 1.4], lines: ['给我切 {w} 斤前腿梅花肉，回家包酸菜饺子！', '别糊弄老头子，一刀准切 {w} 斤梅花瘦肉！'] },
    { id: 'mom_lin', name: '宝妈林姐', cutBias: 'ribs', weights: [0.9, 1.2, 1.6], lines: ['老板来 {w} 斤精肋排，给娃炖玉米胡萝卜汤！', '挑肉厚骨细的，给我斩 {w} 斤鲜肋排！'] },
    { id: 'chef_qiang', name: '饭店采买阿强', cutBias: 'belly', weights: [1.5, 1.8, 2.0], lines: ['急着回后厨！速切 {w} 斤精品五花，准秤才算本事！', '切 {w} 斤梅花肉炒回锅，一刀准我给你加小费！'] },
    { id: 'canteen_wang', name: '食堂采购王大姐', cutBias: 'shoulder', weights: [1.4, 1.6, 2.0], lines: ['今天先试拿 {w} 斤鲜梅花肉，足秤新鲜才签长单！', '切 {w} 斤上等鲜肉，给园区工人加餐可马虎不得！'] },
    { id: 'uncle_zhao', name: '煲汤老广陈叔', cutBias: 'trotter', weights: [1.0, 1.3, 1.7], lines: ['靓仔，切 {w} 斤猪蹄配筒子骨，今晚煲花生眉豆汤！', '来 {w} 斤鲜棒骨带点瘦肉，越鲜越好！'] },
    { id: 'blogger_kai', name: '市井探店阿凯', cutBias: 'ribs', weights: [1.1, 1.3, 1.5], lines: ['镜头开着呢老板！一刀切 {w} 斤鲜排骨亮亮绝活！', '听说你菜场神刀手，切个 {w} 斤五花让我见识下！'] }
  ];

  // 图鉴全集（4大肉品部位 + 4大腊味/礼盒绝活 = 8大行业图鉴）
  var ATLAS_ITEMS = PORK_CUTS.map(function (c) {
    return { id: c.id, name: c.name, category: '猪肉部位', desc: c.atlasDesc, color: c.colorLean };
  }).concat(SPECIALTY_ITEMS.map(function (s) {
    return { id: s.id, name: s.name, category: s.category, desc: s.desc, color: '#D97B29' };
  }));

  PB.IndustryData = {
    PORK_CUTS: PORK_CUTS,
    SPECIALTY_ITEMS: SPECIALTY_ITEMS,
    SHOP_TIERS: SHOP_TIERS,
    UPGRADES: UPGRADES,
    MILESTONES: MILESTONES,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS,
    CUSTOMER_TEMPLATES: CUSTOMER_TEMPLATES,
    ATLAS_ITEMS: ATLAS_ITEMS
  };
})();
