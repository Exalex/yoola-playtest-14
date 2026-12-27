(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 32 authentic breakfast-shop industry events (zero filler, real craft & 4-stat tradeoffs)
  var EVENTS = [
    {
      id: 'ind_01_winter_proof',
      category: 'proofing',
      title: '凌晨三点半·面团醒发偏慢',
      character: 'boss',
      mood: 'worried',
      minDay: 2,
      maxDay: 14,
      body: '今早倒春寒降了六度，凌晨三点半掀开面盆一看，老面酵头只发到六成。若硬炸油条会发死咬不动，等醒透又怕误了五点开摊。',
      choices: [
        {
          label: '温水隔盆催醒，晚十分钟出第一锅',
          tags: ['鲜度↑', '口碑↑', '精力↓'],
          effects: { freshness: 14, reputation: 6, energy: -8, conscience: 5, nextDayMod: { goldenBonus: 0.15 } },
          resultText: '第一锅晚了十分钟，但油条蓬松起大泡，老街坊咬一口直夸手艺稳。',
          recipeUnlock: 'old_starter'
        },
        {
          label: '多加一勺泡打粉抢点开锅',
          tags: ['资金↑', '口碑↓', '鲜度↓'],
          effects: { funds: 70, freshness: -12, reputation: -7, conscience: -8 },
          resultText: '准点赶上了头波客流，可几位懂行大爷吃出碱味，嘀咕今早油条不如昨儿香。'
        }
      ]
    },
    {
      id: 'ind_02_soymilk_powder',
      category: 'soymilk',
      title: '推销员兜售速溶豆浆粉',
      character: 'supplier',
      mood: 'happy',
      minDay: 2,
      maxDay: 18,
      body: '批发市场老周拎来两袋浓香豆浆粉：「老板，石磨泡豆磨浆又费电又费腰，冲这个一桶成本压到两毛，浓稠还挂壁！」',
      choices: [
        {
          label: '谢绝！坚持泡满八小时石磨现磨',
          tags: ['口碑↑', '良心↑', '鲜度↑', '资金↓'],
          effects: { funds: -55, freshness: 12, reputation: 9, conscience: 10, flag: { pure_soymilk: true } },
          resultText: '石磨磨出的头道浆豆香飘半条街，老周竖起大拇指：「难怪你家回头客多！」',
          recipeUnlock: 'stone_soymilk'
        },
        {
          label: '买一袋兑在早高峰热桶里省成本',
          tags: ['资金↑↑', '口碑↓↓', '良心↓'],
          effects: { funds: 130, freshness: -16, reputation: -12, conscience: -14, flag: { used_powder: true } },
          resultText: '账面省出一百多块，可常客抿一口就皱眉：「味儿发甜糊嗓子，换粉了？」'
        }
      ]
    },
    {
      id: 'ind_03_oil_clarity',
      category: 'oil',
      title: '油锅复炸次数到红线',
      character: 'auntie',
      mood: 'worried',
      minDay: 3,
      maxDay: 22,
      body: '大口油锅连炸三天，锅底沉了一层面渣，油色开始发暗。换整桶新一级压榨油要花一笔，滤渣续炸能省下半桶本钱。',
      choices: [
        {
          label: '整锅倒净刷锅，换透亮新油开炸',
          tags: ['资金↓', '鲜度↑↑', '口碑↑'],
          effects: { funds: -95, freshness: 18, reputation: 8, conscience: 8, nextDayMod: { priceMult: 1.12 } },
          resultText: '清亮新油一下面胚滋啦开花，油条金黄不腻口，食客路过一眼看清你家油干净。',
          recipeUnlock: 'gold_double_fry'
        },
        {
          label: '细漏勺撇去黑渣，再凑合炸一早',
          tags: ['资金↑', '鲜度↓', '口碑↓'],
          effects: { funds: 45, freshness: -14, reputation: -8, conscience: -10 },
          resultText: '省下了油钱，但收摊时油烟呛人，两条发深的油条被挑剔顾客退了回来。'
        }
      ]
    },
    {
      id: 'ind_04_pork_belly_choice',
      category: 'supply',
      title: '冷鲜前腿肉与冻肉差价',
      character: 'supplier',
      mood: 'warm',
      minDay: 2,
      maxDay: 20,
      body: '四点肉联厂送货车到了：当天宰杀的土猪前腿肉贵四成，隔壁摊主都改拿冷库冻肉馅，说蒸熟了大葱姜水一盖谁也尝不出。',
      choices: [
        {
          label: '咬牙要当天鲜前腿，现剁葱姜皮冻',
          tags: ['资金↓', '鲜度↑↑', '口碑↑'],
          effects: { funds: -80, freshness: 16, reputation: 8, conscience: 8, nextDayMod: { priceMult: 1.1 } },
          resultText: '揭笼一刻肉汁顺着包子褶往外冒，白领咬一口直呼「比连锁店香三条街」！',
          recipeUnlock: 'juicy_pork_bao'
        },
        {
          label: '一半鲜肉掺一半冻肉压住成本',
          tags: ['资金↑', '鲜度↓', '口碑↓'],
          effects: { funds: 65, freshness: -10, reputation: -5, conscience: -6 },
          resultText: '成本稳住了，不过挑嘴的老食客觉得今天肉馅略柴，少买了一笼。'
        }
      ]
    },
    {
      id: 'ind_05_rush_queue_order',
      category: 'rush',
      title: '七点半排长龙·大爷险红温',
      character: 'grandpa',
      mood: 'angry',
      minDay: 3,
      maxDay: 24,
      body: '早七点四十上班族和买菜大爷挤成一团，后排拿零钱的大爷连喊三声「先来后到懂不懂」，眼看脸色涨红要拍摊走人！',
      choices: [
        {
          label: '立出「堂食/打包双队」并高声唱号',
          tags: ['口碑↑', '精力↓', '防红温'],
          effects: { reputation: 9, energy: -7, nextDayMod: { patienceBonus: 0.2 } },
          resultText: '队伍瞬间顺畅一半，大爷消了气还顺手夸你会管事：「这叫号声听着就利索！」',
          recipeUnlock: 'rush_call_order'
        },
        {
          label: '先打发扫码快单，让大爷多等会儿',
          tags: ['资金↑', '口碑↓↓'],
          effects: { funds: 85, reputation: -11, conscience: -5 },
          resultText: '快单翻台赚了点快钱，但大爷黑着脸甩袖走了，还在巷口唠叨了半上午。'
        }
      ]
    },
    {
      id: 'ind_06_overnight_buns',
      category: 'proofing',
      title: '昨夜剩半笼冷肉包怎么处理',
      character: 'auntie',
      mood: 'worried',
      minDay: 4,
      maxDay: 23,
      body: '昨天下雨收摊剩了十二个肉包放进冷柜，今早回笼复蒸看着还白胖，只是面皮发紧没有头笼松软。',
      choices: [
        {
          label: '绝不回笼卖客！煎成焦香生煎当员工餐',
          tags: ['鲜度↑', '精力↑', '良心↑'],
          effects: { freshness: 10, energy: 10, reputation: 5, conscience: 9 },
          resultText: '自己和大姨吃得热乎踏实，头笼出给顾客的全是现包现蒸，口碑稳稳涨。'
        },
        {
          label: '掺在头笼里按原价顺手卖掉',
          tags: ['资金↑', '鲜度↓', '口碑↓↓'],
          effects: { funds: 75, freshness: -14, reputation: -10, conscience: -12 },
          resultText: '卖是卖出去了，可有两个包子皮硬馅干，被顾客发了条吐槽动态。'
        }
      ]
    },
    {
      id: 'ind_07_rider_hurry',
      category: 'rush',
      title: '外卖骑手超时求插队',
      character: 'rider',
      mood: 'worried',
      minDay: 3,
      maxDay: 24,
      body: '穿黄马甲的骑手小哥满头大汗冲进来：「老板救个急！这单还剩四分钟超时要扣我半天跑单费，能先帮装两根油条一杯浆吗？」',
      choices: [
        {
          label: '跟前面大姐打声招呼，给骑手开快窗',
          tags: ['口碑↑', '良心↑', '精力↓'],
          effects: { reputation: 7, conscience: 7, energy: -5, funds: 40 },
          resultText: '大姐爽快点头，小哥连声道谢，此后天天把周边高单价早餐单往你铺子推荐！'
        },
        {
          label: '一视同仁严守先来后到排队规矩',
          tags: ['口碑↑', '稳健'],
          effects: { reputation: 4, freshness: 3 },
          resultText: '排队的街坊觉得你公平靠谱，小哥虽然着急但也认理，下次提前五分钟来取。'
        }
      ]
    },
    {
      id: 'ind_08_scallion_egg_craft',
      category: 'oil',
      title: '铁板双蛋火候新琢磨',
      character: 'boss',
      mood: 'proud',
      minDay: 3,
      maxDay: 20,
      body: '铸铁煎板烧热后滋滋响，你想琢磨出一道招牌「焦边溏心双蛋」：用猪油润锅、撒头茬小香葱与现磨椒盐。',
      choices: [
        {
          label: '提前备料试煎十份，磨出黄金焦边手法',
          tags: ['资金↓', '口碑↑', '单价↑'],
          effects: { funds: -50, energy: -6, reputation: 8, nextDayMod: { priceMult: 1.14 } },
          resultText: '蛋白起脆蕾丝金边、蛋黄一戳流金，年轻人举着手机拍完就排长队来买！',
          recipeUnlock: 'crispy_twin_egg'
        },
        {
          label: '保持普通快煎省工夫',
          tags: ['精力↑'],
          effects: { energy: 8, funds: 30 },
          resultText: '稳扎稳打保住体力，早高峰出餐节奏一点没乱。'
        }
      ]
    },
    {
      id: 'ind_09_soybean_origin',
      category: 'soymilk',
      title: '东北非转基因新黄豆到港',
      character: 'supplier',
      mood: 'proud',
      minDay: 4,
      maxDay: 21,
      body: '粮油老周悄悄留了三袋黑龙江新季圆黄豆，出浆率比陈豆高两成、豆腥味极淡，就是单袋贵出九十块。',
      choices: [
        {
          label: '全包下来！把「东北新豆现磨」挂上牌',
          tags: ['资金↓', '鲜度↑↑', '口碑↑↑'],
          effects: { funds: -90, freshness: 20, reputation: 11, conscience: 6 },
          resultText: '入口顺滑回甘，好几位宝妈专程绕两条街来你摊上给娃打早浆！'
        },
        {
          label: '照旧拿普通陈豆控住预算',
          tags: ['资金稳', '鲜度↓'],
          effects: { funds: 25, freshness: -6 },
          resultText: '手头留了余粮，不过煮豆浆得多撇两遍沫才能压住豆腥。'
        }
      ]
    },
    {
      id: 'ind_10_city_inspector',
      category: 'inspection',
      title: '早市卫生抽检突击上门',
      character: 'inspector',
      mood: 'worried',
      minDay: 5,
      maxDay: 24,
      body: '市监专员清晨六点半带快检箱巡查：重点查健康证上墙、油烟罩滤网、防蝇防尘盖与原料进货台账。',
      choices: [
        {
          label: '大方敞开操作台，出示每日台账与健康证',
          tags: ['口碑↑↑', '鲜度↑', '资金↓'],
          effects: { funds: -45, reputation: 12, freshness: 10, conscience: 9 },
          resultText: '专员查完油质酸价连连点头，顺手贴上「笑脸示范早点铺」蓝牌，路人信任感拉满！'
        },
        {
          label: '手忙脚乱临时遮掩未记全的进货单',
          tags: ['资金↓', '口碑↓', '精力↓'],
          effects: { funds: -110, reputation: -8, energy: -10 },
          resultText: '被开了整改提示单并补办台账，折腾出一身汗，吃一堑长一智。'
        }
      ]
    },
    {
      id: 'ind_11_steam_pressure',
      category: 'proofing',
      title: '双层竹蒸笼漏气塌皮',
      character: 'auntie',
      mood: 'shocked',
      minDay: 4,
      maxDay: 19,
      body: '老竹蒸笼边沿磨裂漏蒸汽，顶层肉包蒸出来容易「鬼捏头」塌陷缩成死面团！修笼布慢，买新笼要花一笔。',
      choices: [
        {
          label: '立马换购加厚老竹新笼+纯棉透气笼布',
          tags: ['资金↓', '鲜度↑', '速度↑'],
          effects: { funds: -85, freshness: 14, reputation: 6, nextDayMod: { cookSpeed: 1.15 } },
          resultText: '蒸汽锁得严严实实，揭盖白雾滚滚，个个大肉包白胖挺括不塌皮！'
        },
        {
          label: '拿湿毛巾缠住缝隙先顶一天',
          tags: ['省钱', '精力↓', '鲜度↓'],
          effects: { energy: -9, freshness: -8, funds: 20 },
          resultText: '勉强熬过早高峰，但每笼多蒸了两分钟，手忙脚乱差点误单。'
        }
      ]
    },
    {
      id: 'ind_12_construction_foreman',
      category: 'supply',
      title: '工地老刘提前来订硬核早饭',
      character: 'foreman',
      mood: 'happy',
      minDay: 5,
      maxDay: 24,
      body: '附近地铁工地老刘蹲摊边抽烟：「兄弟，干重活吃不饱撑不到中午！油条给炸瓷实点、豆浆给加勺白糖，我带十二个工友天天来！」',
      choices: [
        {
          label: '定制「工友顶饱双油条+甜浆套餐」实惠管饱',
          tags: ['资金↑↑', '口碑↑', '精力↓'],
          effects: { funds: 140, reputation: 7, energy: -9, conscience: 6 },
          resultText: '十二个汉子清晨六点准时坐满摊前，爽朗笑声把整条街的烟火气都点旺了！'
        },
        {
          label: '按标准小份出餐不额外加量',
          tags: ['鲜度↑', '资金↑'],
          effects: { funds: 55, freshness: 5 },
          resultText: '老刘只带了三个人光顾，说味道不错但干体力活得再配两个馒头。'
        }
      ]
    },
    {
      id: 'ind_13_rainy_morning',
      category: 'rush',
      title: '突发暴雨·早市客流腰斩',
      character: 'boss',
      mood: 'worried',
      minDay: 6,
      maxDay: 23,
      body: '五点半天降瓢泼大雨，街上行人稀少，可三点半已经和好了两大盆面、磨满两大桶热豆浆，卖不完就全砸手里！',
      choices: [
        {
          label: '在社区群喊「雨天送热姜茶+顺路免打包费」',
          tags: ['资金↑', '口碑↑↑', '精力↓'],
          effects: { funds: 95, reputation: 11, energy: -10, conscience: 7 },
          resultText: '打伞来买的街坊挤满红棚檐下，不仅清空了鲜货，还圈了一大波铁粉！'
        },
        {
          label: '干脆收半火保鲜，少炸点止损',
          tags: ['精力↑', '资金↓'],
          effects: { energy: 12, funds: -45, freshness: -6 },
          resultText: '趁雨歇了口气保住体能，不过当天流水淡了不少。'
        }
      ]
    },
    {
      id: 'ind_14_rival_coupon',
      category: 'community',
      title: '斜对面新开连锁早点一元揽客',
      character: 'rival',
      mood: 'proud',
      minDay: 7,
      maxDay: 23,
      body: '斜对面新挂起明晃晃的连锁招牌，拉横幅「一元油条豆浆连送三天」，你这边排队肉眼可见短了一截！',
      choices: [
        {
          label: '绝不打价格战！切开油条现场比酥脆与豆香',
          tags: ['口碑↑↑', '鲜度↑', '良心↑'],
          effects: { reputation: 12, freshness: 10, conscience: 8, nextDayMod: { priceMult: 1.1 } },
          resultText: '街坊试完对面廉价复热货，三天后全笑呵呵排回你摊前：「还是五点现炸香！」'
        },
        {
          label: '跟着全场七折硬拼客流',
          tags: ['资金↓', '精力↓', '客流↑'],
          effects: { funds: -75, energy: -12, reputation: 5, nextDayMod: { rushBonus: 1.15 } },
          resultText: '守住了人流量，但忙活一早几乎平本，腰酸背痛得赶紧调整策略。'
        }
      ]
    },
    {
      id: 'ind_15_sesame_paste',
      category: 'soymilk',
      title: '老中医建议添黑芝麻核桃浆',
      character: 'grandpa',
      mood: 'warm',
      minDay: 6,
      maxDay: 24,
      body: '巷口老中医晨练路过提点：「秋冬早起湿气重，你现磨豆浆底子好，加烘香黑芝麻和碎核桃，单价能提三成还不愁卖。」',
      choices: [
        {
          label: '现炒黑芝麻配核桃，推限定「晨光养生浆」',
          tags: ['资金↓', '口碑↑', '单价↑↑'],
          effects: { funds: -65, reputation: 9, freshness: 10, nextDayMod: { priceMult: 1.16 } },
          resultText: '满锅焦香四溢，养生浆成了白领和阿姨们的抢手爆款！',
          recipeUnlock: 'black_sesame_milk'
        },
        {
          label: '先把经典四件套出餐速度磨到极致',
          tags: ['精力↑', '出餐稳'],
          effects: { energy: 8, reputation: 3 },
          resultText: '品类精简翻台极快，早高峰失误率几乎归零。'
        }
      ]
    },
    {
      id: 'ind_16_oil_temp_gauge',
      category: 'oil',
      title: '190度精准油温控火门道',
      character: 'boss',
      mood: 'proud',
      minDay: 5,
      maxDay: 22,
      body: '油温低于170度油条吸油发腻，高于210度外焦里生。老面点师傅传你口诀：「筷子插油起细密银泡，下胚三秒翻身！」',
      choices: [
        {
          label: '花钱装数显油温探针，锁定190度黄金线',
          tags: ['资金↓', '鲜度↑', '完美窗↑'],
          effects: { funds: -75, freshness: 12, reputation: 7, nextDayMod: { goldenBonus: 0.2 } },
          resultText: '每根油条色泽像琥珀般均匀，咔嚓一声脆得掉渣！'
        },
        {
          label: '凭手感目测火候，省下设备钱',
          tags: ['资金稳', '精力↓'],
          effects: { funds: 25, energy: -6, reputation: 3 },
          resultText: '靠专注盯锅省了一笔，但高峰一分神差点炸过两根。'
        }
      ]
    },
    {
      id: 'ind_17_food_blogger',
      category: 'community',
      title: '本地探店博主清晨来拍烟火气',
      character: 'student',
      mood: 'happy',
      minDay: 8,
      maxDay: 24,
      body: '扛相机的探店博主凌晨五点半蹲点拍掀蒸笼白雾，问你愿不愿意免单两份早餐让他拍一段「五点打工人治愈早餐」。',
      choices: [
        {
          label: '热情请吃头锅油条肉包，顺带介绍老街坊',
          tags: ['口碑↑↑', '客流↑', '良心↑'],
          effects: { funds: -25, reputation: 14, conscience: 5, nextDayMod: { rushBonus: 1.2 } },
          resultText: '视频里腾腾热气和真实笑容爆火，次日好多人专门跨区来打卡！'
        },
        {
          label: '怕网红排队挤走老主顾，礼貌婉拒摆拍',
          tags: ['口碑↑', '精力↑'],
          effects: { reputation: 6, energy: 8 },
          resultText: '老街坊听完直乐：「老板实在，不搞虚头巴脑的，咱天天来捧场！」'
        }
      ]
    },
    {
      id: 'ind_18_flour_protein',
      category: 'proofing',
      title: '中筋面粉与高筋面粉配比',
      character: 'supplier',
      mood: 'warm',
      minDay: 6,
      maxDay: 23,
      body: '面粉厂业务员提醒：纯高筋粉炸油条太韧、纯低筋粉一夹就断，按七比三复配再加少量菜籽油揉面，口感才叫外酥内软。',
      choices: [
        {
          label: '升级七三黄金复配专用粉，清晨现揉醒面',
          tags: ['资金↓', '鲜度↑↑', '口碑↑'],
          effects: { funds: -70, freshness: 16, reputation: 8, conscience: 5 },
          resultText: '撕开油条里面蜂窝均匀拉丝，食客一吃就知道你肯下真功夫！'
        },
        {
          label: '继续用通用散装面粉维持低价',
          tags: ['资金↑', '鲜度↓'],
          effects: { funds: 45, freshness: -5 },
          resultText: '面粉成本低，但天气潮湿时油条放凉容易发软。'
        }
      ]
    },
    {
      id: 'ind_19_broken_change_box',
      category: 'community',
      title: '大爷忘带手机掏出一把皱零钱',
      character: 'grandpa',
      mood: 'worried',
      minDay: 4,
      maxDay: 24,
      body: '早高峰扫码声此起彼伏，一位独居老爷爷颤巍巍数了半天一毛五毛硬币还差两块，后面年轻人已经开始看表叹气。',
      choices: [
        {
          label: '笑着抹零多塞个热蛋：「大爷慢走，够啦！」',
          tags: ['口碑↑↑', '良心↑↑', '资金↓'],
          effects: { funds: -15, reputation: 11, conscience: 12 },
          resultText: '后面几个赶地铁的小伙子瞬间安静，反而扫码多买了两份说要支持良心铺！'
        },
        {
          label: '请大爷先让到一边数齐再买',
          tags: ['翻台快', '良心↓', '口碑↓'],
          effects: { funds: 45, reputation: -6, conscience: -8 },
          resultText: '队伍走快了两分钟，可大爷低着头攥着硬币慢慢走开了。'
        }
      ]
    },
    {
      id: 'ind_20_sweet_tofu_pudding',
      category: 'soymilk',
      title: '甜咸豆腐脑之争引围观',
      character: 'student',
      mood: 'happy',
      minDay: 7,
      maxDay: 24,
      body: '南北食客在摊前争得面红耳赤：南方姑娘要桂花蜜甜豆花，北方大哥要虾皮紫菜榨菜卤，都喊你出新品站队！',
      choices: [
        {
          label: '左右双桶齐上！「桂花甜派与鲜卤咸派」全满足',
          tags: ['资金↓', '口碑↑↑', '秘方解锁'],
          effects: { funds: -60, reputation: 12, freshness: 8, energy: -7 },
          resultText: '一碗桂花甜豆花配一碗虾皮卤，南北食客握手言和，直呼你这早点铺懂生活！',
          recipeUnlock: 'osmanthus_tofu'
        },
        {
          label: '稳守原味现磨热豆浆不折腾',
          tags: ['精力↑', '鲜度↑'],
          effects: { energy: 9, freshness: 6 },
          resultText: '省去洗桶备卤的繁琐，精力充沛迎战早高峰。'
        }
      ]
    },
    {
      id: 'ind_21_gas_cylinder_swap',
      category: 'supply',
      title: '煤气罐高峰期突见红线',
      character: 'auntie',
      mood: 'shocked',
      minDay: 8,
      maxDay: 24,
      body: '刚到七点十分，蒸笼底下的火苗突然发蓝变小——主气罐见底了，备用罐阀门有点生锈，换罐得停火三分钟！',
      choices: [
        {
          label: '立刻停火规范换罐验漏，安全第一绝不凑合',
          tags: ['安全↑', '口碑↑', '良心↑', '精力↓'],
          effects: { reputation: 7, conscience: 10, energy: -6, funds: -35 },
          resultText: '三分钟稳妥换好并肥皂水测漏，街坊夸你安全意识硬核，吃得踏实！'
        },
        {
          label: '摇晃气罐勉强熬完高峰再换',
          tags: ['风险↑', '鲜度↓', '良心↓'],
          effects: { freshness: -12, reputation: -9, conscience: -12, funds: 30 },
          resultText: '火力忽大忽小蒸出半锅夹生包，被市监路过严肃口头警告了一顿。'
        }
      ]
    },
    {
      id: 'ind_22_shaobing_combo',
      category: 'proofing',
      title: '隔壁烧饼铺提议联名夹油条',
      character: 'foreman',
      mood: 'happy',
      minDay: 9,
      maxDay: 24,
      body: '隔壁烤椒盐烧饼的张师傅过来串门：「你家油条脆、我家烧饼酥，不如合推一份『烧饼夹油条』双绝套餐，两家互相引流！」',
      choices: [
        {
          label: '拍手成交！搞定巷口碳水双绝联动',
          tags: ['资金↑', '口碑↑↑', '秘方解锁'],
          effects: { funds: 85, reputation: 11, freshness: 6, nextDayMod: { priceMult: 1.12 } },
          resultText: '热烧饼咔嚓夹进刚出锅的脆油条，香气直冲天灵盖，两家门口双双爆单！',
          recipeUnlock: 'shaobing_youtiao'
        },
        {
          label: '客气婉拒，专注自家单品利润',
          tags: ['资金稳', '精力↑'],
          effects: { energy: 7, funds: 35 },
          resultText: '不用分账对单，一个人管账清爽干脆。'
        }
      ]
    },
    {
      id: 'ind_23_early_shift_helper',
      category: 'rush',
      title: '下岗阿姨想来打三小时早班零工',
      character: 'auntie',
      mood: 'warm',
      minDay: 6,
      maxDay: 22,
      body: '住后巷的李阿姨手脚利索，每天只想干五点半到八点半三小时补贴家用，工钱公道还能帮你装袋找零擦桌子。',
      choices: [
        {
          label: '痛快聘下并包她一份热乎早饭',
          tags: ['精力↑↑', '口碑↑', '良心↑', '资金↓'],
          effects: { funds: -75, energy: 18, reputation: 7, conscience: 9 },
          resultText: '李阿姨装袋麻利又会唠嗑，你终于不用边炸油条边找零，腰背轻松一大截！'
        },
        {
          label: '自己多扛一阵省下人工费',
          tags: ['省钱', '精力↓↓'],
          effects: { funds: 55, energy: -14 },
          resultText: '钱箱多留了几张票子，可收摊后手腕酸得连筷子都拿不稳。'
        }
      ]
    },
    {
      id: 'ind_24_plastic_bag_upgrade',
      category: 'inspection',
      title: '薄塑料袋烫破溅豆浆',
      character: 'manager',
      mood: 'angry',
      minDay: 7,
      maxDay: 24,
      body: '早高峰一位穿白衬衫的白领刚拎起豆浆袋，廉价薄袋遇热一裂，豆浆差点泼湿电脑包，现场气氛瞬间尴尬！',
      choices: [
        {
          label: '当场免单赔干洗费，并全线换加厚食品级防漏杯',
          tags: ['资金↓', '口碑↑↑', '单价↑'],
          effects: { funds: -95, reputation: 13, conscience: 8, nextDayMod: { priceMult: 1.1 } },
          resultText: '白领反而不好意思收干洗费，第二天带着整部门同事来买你家的防漏杯热浆！'
        },
        {
          label: '套两层普通袋凑合，口头道歉了事',
          tags: ['口碑↓', '鲜度↓'],
          effects: { reputation: -9, conscience: -5 },
          resultText: '省了包装升级钱，但白领写字楼群里悄悄传开了「打包容易漏」的差评。'
        }
      ]
    },
    {
      id: 'ind_25_power_outage_dawn',
      category: 'supply',
      title: '凌晨四点老街片区临时停电',
      character: 'boss',
      mood: 'shocked',
      minDay: 10,
      maxDay: 24,
      body: '凌晨四点一刻突然一片漆黑！电磨豆浆机停转，好在液化气油锅和竹蒸笼不受影响，应急电源撑不到天亮。',
      choices: [
        {
          label: '搬出备用石磨手摇磨豆+应急灯坚持出摊',
          tags: ['口碑↑↑', '精力↓↓', '资金↑'],
          effects: { reputation: 14, energy: -16, funds: 110, freshness: 10 },
          resultText: '昏暗巷口唯独你这盏暖灯亮着热气腾腾，整条街的早起打工人把你当成了救星！'
        },
        {
          label: '趁停电补觉两小时，天亮来电再开',
          tags: ['精力↑↑', '资金↓'],
          effects: { energy: 22, funds: -60, reputation: -4 },
          resultText: '难得睡了个回笼觉元气大回血，错过头波早客但状态拉满。'
        }
      ]
    },
    {
      id: 'ind_26_cold_chain_box',
      category: 'supply',
      title: '企业团餐保温箱标准升级',
      character: 'manager',
      mood: 'warm',
      minDay: 11,
      maxDay: 24,
      body: '想承接大型写字楼与园区早点，普通泡沫箱送半小时油条就捂软了！定制透气保温餐盒能让油条送达时依然酥脆。',
      choices: [
        {
          label: '投资定制透气双层保温餐盒打通团餐口碑',
          tags: ['资金↓', '鲜度↑', '秘方解锁'],
          effects: { funds: -110, freshness: 15, reputation: 10, nextDayMod: { priceMult: 1.14 } },
          resultText: '写字楼开盒那一刻油条居然还咔嚓脆，行政部纷纷把你拉进长期供应商名单！',
          recipeUnlock: 'corp_warm_box'
        },
        {
          label: '继续沿用普通打包袋专注堂食',
          tags: ['资金稳', '精力↑'],
          effects: { funds: 30, energy: 6 },
          resultText: '省去大笔定制耗材款，稳守街坊堂食基本盘。'
        }
      ]
    },
    {
      id: 'ind_27_egg_price_hike',
      category: 'supply',
      title: '鲜土鸡蛋批发价一夜跳涨',
      character: 'supplier',
      mood: 'worried',
      minDay: 10,
      maxDay: 24,
      body: '受禽料波动影响，鲜土鸡蛋每箱暴涨四成！同行纷纷把双蛋改单蛋或悄悄提价两块，老顾客正盯着你的价目牌。',
      choices: [
        {
          label: '贴出成本透明告示：老客原价不缩水，自己扛一周',
          tags: ['资金↓', '口碑↑↑', '良心↑↑'],
          effects: { funds: -85, reputation: 14, conscience: 11 },
          resultText: '实诚告示赢来满堂喝彩，好多街坊主动多带份油条豆浆帮你撑场！'
        },
        {
          label: '顺势上调一块钱稳住毛利',
          tags: ['资金↑', '口碑↓'],
          effects: { funds: 95, reputation: -6 },
          resultText: '保住了每日净盈余，大部分理智顾客也能理解行情波动。'
        }
      ]
    },
    {
      id: 'ind_28_night_prep_burnout',
      category: 'proofing',
      title: '连轴转两周·凌晨三点闹钟险失灵',
      character: 'boss',
      mood: 'worried',
      minDay: 11,
      maxDay: 24,
      body: '连续十多天三点半爬起来泡豆发面，眼皮重得像灌了铅。闹钟响到第四遍才惊醒，太阳穴突突直跳。',
      choices: [
        {
          label: '花钱请夜班帮厨代发面，自己踏实多睡两小时',
          tags: ['资金↓', '精力↑↑', '鲜度↑'],
          effects: { funds: -90, energy: 26, freshness: 8 },
          resultText: '睡饱的清晨神清气爽，出餐手速翻倍还不暴躁，真切懂了「老板别拿命换钱」！'
        },
        {
          label: '冷水抹脸喝浓茶，咬牙硬顶出摊',
          tags: ['资金↑', '精力↓↓'],
          effects: { funds: 65, energy: -18 },
          resultText: '硬生生扛完一早，可收摊蹲下系鞋带时眼前一阵发黑，得当心透支红线！'
        }
      ]
    },
    {
      id: 'ind_29_school_exam_morning',
      category: 'community',
      title: '模拟考清晨·家长求讨好彩头',
      character: 'student',
      mood: 'warm',
      minDay: 13,
      maxDay: 24,
      body: '重点中学大考清晨，门口挤满送考家长，都想要「一根油条配两个金黄煎蛋」讨个满分一百分的好彩头！',
      choices: [
        {
          label: '免费附赠手写祝福签「热食暖胃·落笔生花」',
          tags: ['口碑↑↑', '资金↑', '良心↑'],
          effects: { funds: 120, reputation: 13, conscience: 10, energy: -6 },
          resultText: '家长们笑逐颜开抢着转发朋友圈，「五点满分油条双蛋」成了全区新名片！'
        },
        {
          label: '推出高价「状元套餐」趁机提价一倍',
          tags: ['资金↑↑', '口碑↓↓', '良心↓↓'],
          effects: { funds: 210, reputation: -15, conscience: -16 },
          resultText: '当天钱箱鼓了不少，但家长群里骂声一片：「连孩子的钱都要狠宰！」'
        }
      ]
    },
    {
      id: 'ind_30_franchise_offer',
      category: 'community',
      title: '外地加盟商想花大钱买你的牌子',
      character: 'rival',
      mood: 'happy',
      minDay: 16,
      maxDay: 24,
      body: '一位精明投资客找上门，愿直接付一笔品牌授权费借你招牌在别的区开快招店，但直言为了利润他们会用冷冻半成品。',
      choices: [
        {
          label: '严词拒绝！宁可慢扩张也绝不砸掉现炸口碑',
          tags: ['口碑↑↑', '良心↑↑', '鲜度↑'],
          effects: { reputation: 15, conscience: 14, freshness: 8 },
          resultText: '老食客听说后拍案叫好：「这才是真正想做百年老字号的掌门气度！」'
        },
        {
          label: '收下授权费补足扩店流动资金',
          tags: ['资金↑↑↑', '口碑↓↓', '良心↓↓'],
          effects: { funds: 340, reputation: -18, conscience: -18 },
          resultText: '账上立刻多出一大笔资金，可不久后别区食客骂声反噬到了你总店头上。'
        }
      ]
    },
    {
      id: 'ind_31_stainless_kitchen',
      category: 'inspection',
      title: '全明厨亮灶透明玻璃改造',
      character: 'inspector',
      mood: 'proud',
      minDay: 15,
      maxDay: 24,
      body: '街道评选「全城最放心晨光厨房」，只要把后厨改造成落地明厨玻璃窗，让顾客亲眼看见石磨现磨与换新油，就能获官媒推荐！',
      choices: [
        {
          label: '干脆利落投入改造，把良心彻底亮给全城看',
          tags: ['资金↓', '口碑↑↑', '鲜度↑'],
          effects: { funds: -140, reputation: 16, freshness: 14, conscience: 10 },
          resultText: '清晨阳光透进亮堂堂的明厨，热气白雾和干净操作台成了整条街最美的招牌！'
        },
        {
          label: '等手里更宽裕些以后再改',
          tags: ['资金稳', '精力↑'],
          effects: { energy: 8, funds: 25 },
          resultText: '保住了手头资金，继续按稳健节奏把每日流水打牢。'
        }
      ]
    },
    {
      id: 'ind_32_neighborhood_banquet',
      category: 'community',
      title: '老街修路尘土飞扬·感恩环卫班',
      character: 'grandpa',
      mood: 'warm',
      minDay: 17,
      maxDay: 24,
      body: '老街连夜抢修沥青路，十来位环卫和市政工人忙到清晨五点半满身灰尘，缩在街角啃凉馒头。',
      choices: [
        {
          label: '端出两大盘头锅油条和热豆浆请师傅们免费吃',
          tags: ['口碑↑↑', '良心↑↑', '资金↓'],
          effects: { funds: -70, reputation: 15, conscience: 15, energy: -4 },
          resultText: '师傅们捧着热瓷碗眼里闪光，次日特意把你铺子门口路面修得平平整整、连下水道都清干净！'
        },
        {
          label: '半价优惠招呼，兼顾成本与人情',
          tags: ['口碑↑', '良心↑', '资金稳'],
          effects: { funds: 25, reputation: 7, conscience: 6 },
          resultText: '大家喝上热浆连声道谢，既暖了人心也没伤到店铺流水。'
        }
      ]
    }
  ];

  // Every 5 Days Climax Boss Exams (Day 5, 10, 15, 20, 25)
  var BOSS_EXAMS = {
    5: {
      day: 5,
      title: '第 5 天生死考 · 摊位费与规范首考',
      character: 'inspector',
      mood: 'worried',
      subtitle: '首轮早市生存检验',
      desc: '开摊满五天，街道管理处收头期摊位与水电费180，同时早七点半迎来开张后首波通勤大高峰！',
      fee: 180,
      targetRevenue: 240,
      shiftMod: { rushBonus: 1.15, patienceBonus: -0.06 },
      passReward: { reputation: 8, freshness: 10 },
      passText: '稳稳交齐摊位费并顶住早高峰，你的早点铺在巷口彻底扎下了根！',
      failText: '虽险些被早高峰冲乱阵脚，但凑齐费用熬过了头道坎，接下来得尽快升厨具！'
    },
    10: {
      day: 10,
      title: '第 10 天生死考 · 寒潮冻雨醒面危机',
      character: 'boss',
      mood: 'shocked',
      subtitle: '极端低温双重考验',
      desc: '一夜骤降寒潮冻雨！面团发酵速度变慢、老客怕冷耐心缩短，今日需保住鲜度与口碑并冲过 360 营收线！',
      fee: 240,
      targetRevenue: 360,
      weather: 'rain',
      shiftMod: { cookSpeed: 0.9, patienceBonus: -0.1, priceMult: 1.15 },
      passReward: { reputation: 10, freshness: 12, energy: 8 },
      passText: '冻雨清晨你一锅金黄热油条暖透了半条街，逆风翻盘赢得满堂喝彩！',
      failText: '寒潮确实凶险，食材周转吃紧，赶紧升级恒温设备或备好救场单！'
    },
    15: {
      day: 15,
      title: '第 15 天生死考 · 同行砸盘与食安风暴',
      character: 'rival',
      mood: 'angry',
      subtitle: '口碑与人情大回旋镖',
      desc: '对面连锁资本砸半价抢客并散播恶评，铺子面临生死存亡！全城街坊都在看你能否用真手艺与前期积攒的人情杀出重围！',
      fee: 320,
      targetRevenue: 480,
      shiftMod: { rushBonus: 1.25, patienceBonus: -0.08, priceMult: 1.2 },
      passReward: { reputation: 14, funds: 220 },
      passText: '靠真材实料与老街坊力挺彻底击退恶意砸盘，你的铺子登上了本地烟火热榜！',
      failText: '恶意竞争啃走了一截客流，但只要守住口碑底线，还有翻盘的后手！'
    },
    20: {
      day: 20,
      title: '第 20 天生死考 · 300份大单压账与涨价潮',
      character: 'manager',
      mood: 'worried',
      subtitle: '供应链与流动资金终极博弈',
      desc: '面粉粮油全线涨价，房租原料款与企业团购交付撞在同一天！扛住这波高峰出餐与资金调度，就能彻底打通全城渠道！',
      fee: 420,
      targetRevenue: 620,
      shiftMod: { rushBonus: 1.32, priceMult: 1.25 },
      passReward: { reputation: 12, funds: 300 },
      passText: '极限调度完美交付，粮油商和企业行政部齐齐服气，你的商业版图彻底起飞！',
      failText: '资金链险象环生，幸亏咬牙熬了下来，最后五天务必放手冲刺终局！'
    },
    25: {
      day: 25,
      title: '第 25 天终局大考 · 全城晨光金牌争霸',
      character: 'grandpa',
      mood: 'proud',
      subtitle: '25天早市传奇决战之晨',
      desc: '五点钟声敲响！老街坊、写字楼白领、探店达人与评审团齐聚铺前，这一场早高峰将决定你《烟火早餐铺》的最终传奇结局！',
      fee: 0,
      targetRevenue: 780,
      shiftMod: { rushBonus: 1.4, priceMult: 1.35 },
      passReward: { reputation: 15, funds: 400 },
      passText: '漫天晨光映照金黄油锅与笑脸，你用25个凌晨五点写就了整座城市的烟火传奇！',
      failText: '收摊钟声敲响，25天风雨兼程落下帷幕，每一滴凌晨的汗水都铸就了你的成长！'
    }
  };

  // 10 Authentic Breakfast Recipes & Craft Codex (persisted across runs)
  var RECIPES = [
    { id: 'old_starter', name: '三点半老面酵头', tag: '发面门道', desc: '寒夜温水隔盆控温醒发，面胚蜂窝饱满不酸不死。', bonus: '油条鲜度与脆度提升' },
    { id: 'gold_double_fry', name: '190度黄金复炸油条', tag: '油锅火候', desc: '清油下胚三秒翻身，金黄酥脆咔嚓掉渣不吸油。', bonus: '完美火候额外加分' },
    { id: 'stone_soymilk', name: '石磨三滤头道豆浆', tag: '现磨工艺', desc: '东北新豆泡满八小时，石磨细碾三遍滤渣豆香浓郁。', bonus: '口碑稳步增长' },
    { id: 'juicy_pork_bao', name: '葱油流心鲜肉大包', tag: '蒸笼绝活', desc: '当天土猪前腿肉配高汤皮冻，十八道匀褶白胖多汁。', bonus: '蒸笼单价提升' },
    { id: 'crispy_twin_egg', name: '铸铁焦边溏心双蛋', tag: '铁板秘技', desc: '猪油润铁板撒翠绿香葱，蛋白脆边金黄蛋黄流心。', bonus: '双蛋连击爽感拉满' },
    { id: 'rush_call_order', name: '早高峰防红温唱号阵', tag: '门店调度', desc: '堂食打包分流高声唱号，七点半排长龙依旧有序。', bonus: '顾客耐心更持久' },
    { id: 'black_sesame_milk', name: '现炒黑芝麻核桃浆', tag: '秋冬爆款', desc: '石磨豆浆底配现炒黑芝麻碎核桃，醇厚回甘高毛利。', bonus: '白领点单溢价高' },
    { id: 'osmanthus_tofu', name: '南北双绝桂花卤豆花', tag: '人气招牌', desc: '左手桂花蜜甜豆花，右手虾皮榨菜鲜卤，南北通吃。', bonus: '街坊好感暴涨' },
    { id: 'shaobing_youtiao', name: '巷口双绝烧饼夹油条', tag: '联名碳水', desc: '椒盐酥烧饼现夹刚起锅脆油条，整条街最香碳水王。', bonus: '单笔订单更丰厚' },
    { id: 'corp_warm_box', name: '透气锁脆团餐保温盒', tag: '渠道利器', desc: '双层透气排湿结构，写字楼送达半小时油条依然酥脆。', bonus: '企业团餐口碑封神' }
  ];

  AIGCUtils.IndustryData = {
    EVENTS: EVENTS,
    BOSS_EXAMS: BOSS_EXAMS,
    RECIPES: RECIPES
  };
})();
