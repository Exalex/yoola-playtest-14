/* Night Market Story Data: 3 Boomerang Story Arcs (11 Nodes) + 5 Boss Exams (Every 5 Nights) */
(function () {
  var NM = window.NM = window.NM || {};
  NM.DATA = NM.DATA || {};

  /* 3条跨天回旋镖暗线（共11个剧情节点，通过 storyFlags 真实驱动后续因果） */
  NM.DATA.STORY_NODES = [
    /* ================= 暗线3：白领辞职背水一战 ================= */
    {
      id: 'arc3_n3_mom_call',
      arc: 'family',
      arcName: '背水一战·家人与账单',
      night: 3,
      triggerPhase: 'prep',
      title: '母亲的深夜来电',
      speaker: '老妈',
      avatarId: 'mom',
      emotion: 'worried',
      desc: '手机震动，老妈听说你辞掉写字楼白领来摆摊，声音满是担忧：「实在不行回公司上班吧，你还有1800银元周转账单呢……」',
      choices: [
        {
          label: '拍张流水账本发过去，立下25夜军令状',
          preview: '埋下[军令状] | 口碑+6 | 精力+8',
          setFlags: { family_vow: true },
          effect: { rep: 6, energy: 8, conscience: 5, toast: '老妈叹了口气说等你消息，你斗志更燃了！' }
        },
        {
          label: '笑着报喜不报忧，说先闯出成绩再接她来逛',
          preview: '埋下[默默扛住] | 资金+80 | 精力-4',
          setFlags: { family_hide: true },
          effect: { silver: 80, energy: -4, conscience: 4, toast: '默默扛下压力，誓要用实打实流水证明自己！' }
        }
      ]
    },
    /* ================= 暗线1：大学城创业学妹 ================= */
    {
      id: 'arc1_n4_xuemei_meet',
      arc: 'xuemei',
      arcName: '大学城创业学妹',
      night: 4,
      triggerPhase: 'open',
      title: '雨夜借电的摄影学妹',
      speaker: '大学城学妹·林小满',
      avatarId: 'xuemei',
      emotion: 'worried',
      desc: '一位背着三脚架的学妹在摊前焦急徘徊，手机没电又没钱租大摊位，想借你充电宝并借雨棚一角拍城市夜景素材。',
      choices: [
        {
          label: '大方借充电宝、腾出一角雨棚再请吃烤肠',
          preview: '资金-30 | 精力-4 | 埋下[结缘学妹]',
          setFlags: { xuemei_helped: true },
          effect: { silver: -30, energy: -4, rep: 8, conscience: 10, toast: '林小满记下了你的摊名，说红了一定来报恩！' }
        },
        {
          label: '今晚黄金位太挤，婉拒并专心冲自己销量',
          preview: '资金+140 | 客流×1.25 | 错失结缘',
          setFlags: { xuemei_helped: false },
          effect: { silver: 140, rev: 140, speedBoost: 1.25, toast: '腾满货架冲了一波流水，学妹背着包默默离开了。' }
        }
      ]
    },
    /* ================= 暗线2：二房东霸盘 ================= */
    {
      id: 'arc2_n6_landlord_probe',
      arc: 'landlord',
      arcName: '二房东霸盘风云',
      night: 6,
      triggerPhase: 'prep',
      title: '二房东试探加收「灯电费」',
      speaker: '夜市二房东·刀疤强',
      avatarId: 'landlord',
      emotion: 'angry',
      desc: '叼着牙签的二房东刀疤强踱到你摊前，拍着摊车说以后每晚多交120银元「照明管理费」，不然就把你赶去偏僻巷尾。',
      choices: [
        {
          label: '拿出街道公示牌硬气拒交，绝不吃哑巴亏',
          preview: '埋下[硬刚二房东] | 口碑+10 | 精力-6',
          setFlags: { landlord_resist: true },
          effect: { rep: 10, energy: -6, conscience: 10, toast: '周围几个小摊主暗暗对你竖起大拇指！' }
        },
        {
          label: '先交120银元息事宁人，保住黄金位置出货',
          preview: '资金-120 | 埋下[暂且妥协] | 客流稳',
          setFlags: { landlord_pay: true },
          effect: { silver: -120, speedBoost: 1.12, conscience: -4, toast: '刀疤强得意冷笑而去，但这事显然还没完……' }
        }
      ]
    },
    {
      id: 'arc1_n9_xuemei_shoot',
      arc: 'xuemei',
      arcName: '大学城创业学妹',
      night: 9,
      triggerPhase: 'open',
      requireFlag: 'xuemei_helped',
      title: '【回旋镖】小满的首支爆款短片',
      speaker: '摄影学妹·林小满',
      avatarId: 'xuemei',
      emotion: 'excited',
      desc: '当年借她充电宝的学妹林小满兴冲冲跑回来！她账号刚涨到十万粉，专门回来免费帮你拍一支「深夜最暖铁板摊」同城探店！',
      choices: [
        {
          label: '配合拍现烤滋滋特写，给粉丝发专属试吃福利',
          preview: '口碑+16 | 客流×2.0 | 埋下[深度联手]',
          setFlags: { xuemei_collab: true },
          effect: { rep: 16, speedBoost: 2.0, priceBoost: 1.25, conscience: 6, toast: '视频当晚破十万赞，摊前瞬间排起长龙！' }
        },
        {
          label: '顺手把她介绍给整条街诚实经营的小摊主',
          preview: '口碑+18 | 良心+10 | 资金+260',
          setFlags: { xuemei_collab: true, xuemei_street_hero: true },
          effect: { rep: 18, conscience: 10, silver: 260, rev: 260, speedBoost: 1.65, toast: '小满夸你有格局，整条街摊主都成了你的铁盟友！' }
        }
      ]
    },
    {
      id: 'arc1_n9_xuemei_alt',
      arc: 'xuemei',
      arcName: '大学城创业学妹',
      night: 9,
      triggerPhase: 'open',
      requireNotFlag: 'xuemei_helped',
      title: '【回旋镖】错过的探店爆红',
      speaker: '路过的探店达人·林小满',
      avatarId: 'xuemei',
      emotion: 'happy',
      desc: '第4晚被婉拒的学妹林小满如今已是十万粉探店博主，正帮对面摊位拍爆款视频，把你这边客流吸走了一大半！',
      choices: [
        {
          label: '诚恳致歉并花180银元约她品鉴自家招牌菜',
          preview: '资金-180 | 口碑+10 | 挽回[合作契机]',
          setFlags: { xuemei_collab: true },
          effect: { silver: -180, rep: 10, speedBoost: 1.4, toast: '小满尝了你的手艺竖起大拇指，答应下次带你上镜！' }
        },
        {
          label: '不蹭别人流量，降价促销硬拼今晚单量',
          preview: '客流×1.3 | 精力-8',
          setFlags: { xuemei_collab: false },
          effect: { speedBoost: 1.3, energy: -8, toast: '靠手速和吆喝硬扛过今晚，心里暗叹当年该帮一把。' }
        }
      ]
    },
    {
      id: 'arc2_n11_landlord_hike',
      arc: 'landlord',
      arcName: '二房东霸盘风云',
      night: 11,
      triggerPhase: 'prep',
      title: '二房东霸盘翻倍涨摊费',
      speaker: '夜市二房东·刀疤强',
      avatarId: 'landlord',
      emotion: 'angry',
      desc: '见夜市人气越来越旺，刀疤强贴出通知：明起全街摊位费翻倍！十几个小摊主气得发抖，纷纷围过来问你怎么办。',
      choices: [
        {
          label: '领头收集证据，联合小摊主向街道办集体抗议',
          preview: '精力-12 | 口碑+16 | 埋下[摊主领袖]',
          setFlags: { union_leader: true },
          effect: { energy: -12, rep: 16, conscience: 15, toast: '二十位摊主联名按手印，街道办正式立案调查二房东！' }
        },
        {
          label: '不硬碰硬，连夜调研冷门高流量地铁口智取破局',
          preview: '资金+240 | 精力-8 | 埋下[独自破局]',
          setFlags: { solo_break: true },
          effect: { silver: 240, rev: 240, energy: -8, rep: 6, toast: '避开二房东锋芒，靠灵活游击反而稳住了利润！' }
        },
        {
          label: '私下塞300银元给刀疤强，换独占C位与同行免打扰',
          preview: '资金-300 | 客流×1.8 | 口碑-14 | 良心-18',
          setFlags: { landlord_deal: true },
          effect: { silver: -300, speedBoost: 1.8, priceBoost: 1.25, rep: -14, conscience: -18, toast: '拿到独享C位大赚快钱，但隔壁摊主们看你的眼神冷了。' }
        }
      ]
    },
    {
      id: 'arc3_n12_bill_due',
      arc: 'family',
      arcName: '背水一战·家人与账单',
      night: 12,
      triggerPhase: 'prep',
      title: '信用卡周转账单最后期限',
      speaker: '银行账单提醒',
      avatarId: 'boss',
      emotion: 'worried',
      desc: '辞职创业前刷出的1800银元周转账单今晚到期！若全额还清，从此轻装上阵；若资金紧张，也可分期周转。',
      choices: [
        {
          label: '咬牙全额还清账单，从此无债一身轻！',
          preview: '资金-1800(不足按余额结) | 口碑+12 | 精力+18 | 埋下[无债轻装]',
          setFlags: { debt_cleared: true },
          effect: { payDebt: 1800, rep: 12, energy: 18, conscience: 10, toast: '账单清零那一刻长舒一口气，整个人斗志拉满！' }
        },
        {
          label: '先还400银元做分期，留足本钱押注下轮爆品',
          preview: '资金-400 | 精力-6 | 埋下[分期周转]',
          setFlags: { debt_split: true },
          effect: { silver: -400, energy: -6, toast: '留住流动资金继续滚雪球，但还得加紧冲流水！' }
        }
      ]
    },
    {
      id: 'arc1_n14_xuemei_viral',
      arc: 'xuemei',
      arcName: '大学城创业学妹',
      night: 14,
      triggerPhase: 'open',
      requireAnyFlags: ['xuemei_helped', 'xuemei_collab'],
      title: '【史诗回旋镖】百万达人全网直播引流',
      speaker: '同城头部达人·林小满',
      avatarId: 'xuemei',
      emotion: 'excited',
      desc: '林小满如今已是百万粉同城探店顶流！她带摄影团队直奔你摊位：「当年下雨你借我充电宝和一角雨棚，今晚全网直播免费为你带货！」',
      choices: [
        {
          label: '全力接住泼天流量，开启限量爆单狂欢！',
          preview: '今晚客流×2.8 | 价+35% | 口碑+20 | [学妹回旋镖达成]',
          setFlags: { xuemei_viral: true },
          effect: { speedBoost: 2.8, priceBoost: 1.35, rep: 20, silver: 680, rev: 680, conscience: 8, toast: '直播间涌入十万观众，今晚直接冲上同城热搜第一！' }
        },
        {
          label: '坚持现做限购保品质，借直播打响品牌长红口碑',
          preview: '口碑+25 | 良心+12 | 资金+520 | [学妹回旋镖达成]',
          setFlags: { xuemei_viral: true },
          effect: { rep: 25, conscience: 12, silver: 520, rev: 520, priceBoost: 1.4, toast: '网友狂赞「不割韭菜的良心神摊」，回头客暴增！' }
        }
      ]
    },
    {
      id: 'arc1_n14_xuemei_miss',
      arc: 'xuemei',
      arcName: '大学城创业学妹',
      night: 14,
      triggerPhase: 'open',
      requireNoneFlags: ['xuemei_helped', 'xuemei_collab'],
      title: '【回旋镖】对面摊位一夜爆红',
      speaker: '隔壁老周',
      avatarId: 'vendor',
      emotion: 'worried',
      desc: '林小满成了百万粉探店顶流，今晚在对面摊位连麦直播，整条街游客都挤过去了！老周叹气：「当年她借电时要帮一把就好了。」',
      choices: [
        {
          label: '借溢出的排队人群，推「免排队3分钟速取烤肠」',
          preview: '客流×1.45 | 精力-8 | 顺势分流',
          effect: { speedBoost: 1.45, energy: -8, rep: 5, toast: '精准吃下对面排队溢出的客流，稳住了阵脚！' }
        },
        {
          label: '趁机复盘选品并提前休整保存精力',
          preview: '精力+16 | 资金+160',
          effect: { energy: 16, silver: 160, rev: 160, toast: '稳住心态，留足体能准备明晚的反攻！' }
        }
      ]
    },
    {
      id: 'arc2_n19_street_bid',
      arc: 'landlord',
      arcName: '二房东霸盘风云',
      night: 19,
      triggerPhase: 'prep',
      title: '【回旋镖】整条步行街经营权终极竞标',
      speaker: '街道办招标主任',
      avatarId: 'inspector',
      emotion: 'excited',
      desc: '街道办正式清退二房东刀疤强，公开招标整条步行街经营权！前期口碑与摊主支持将直接决定你的竞标底价！',
      dynamicChoices: true,
      choices: [
        {
          label: '凭摊主联名背书+真金白银，拿下整街经营权！',
          preview: '资金-1600(联名优惠) | 口碑+22 | [盘下步行街主权]',
          requireFlag: 'union_leader',
          setFlags: { won_street_bid: true },
          effect: { payBid: 1600, rep: 22, conscience: 12, rev: 4500, toast: '全场掌声雷动！你以公道底价正式拿下整街经营权！' }
        },
        {
          label: '亮出雄厚流动资金，独立豪掷竞标整街经营权！',
          preview: '资金-3200 | 营业额+4000 | [盘下步行街主权]',
          requireNotFlag: 'union_leader',
          setFlags: { won_street_bid: true },
          effect: { payBid: 3200, rep: 12, rev: 4000, toast: '虽无联名折扣，你仍凭硬核财力拍下整条步行街！' }
        },
        {
          label: '暂不争总承包权，只签3个免租核心精品摊位',
          preview: '资金+600 | 精力+15 | 轻资产稳赢',
          setFlags: { won_street_bid: false },
          effect: { silver: 600, rev: 600, energy: 15, rep: 5, toast: '放弃重资产竞标，轻装拿稳3个黄金摊位！' }
        }
      ]
    },
    {
      id: 'arc3_n22_mom_visit',
      arc: 'family',
      arcName: '背水一战·家人与账单',
      night: 22,
      triggerPhase: 'open',
      title: '【回旋镖】母亲悄悄来到步行街',
      speaker: '老妈',
      avatarId: 'mom',
      emotion: 'warm',
      desc: '人声鼎沸中，你抬头看见老妈悄悄排在队尾，手里攥着刚买的烤淀粉肠，眼眶微红地看着灯火通明的摊位：「妈错怪你了，你比在写字楼时眼睛有光多了！」',
      choices: [
        {
          label: '亲手递上一杯热甘蔗汁，请老妈坐上VIP观景座',
          preview: '精力全满 | 口碑+18 | 良心+15 | [家人圆满和解]',
          setFlags: { family_proud: true },
          effect: { fullEnergy: true, rep: 18, conscience: 15, priceBoost: 1.3, speedBoost: 1.6, toast: '老妈笑开了花，这碗深夜烟火值千金！' }
        },
        {
          label: '当场转给老妈一笔孝心礼金，一起迎接最后三夜冲刺',
          preview: '资金-300 | 精力全满 | 口碑+20 | [家人圆满和解]',
          setFlags: { family_proud: true },
          effect: { silver: -300, fullEnergy: true, rep: 20, conscience: 18, speedBoost: 1.8, toast: '老妈嘴上说别乱花，转头在亲戚群里夸了你一整晚！' }
        }
      ]
    }
  ];

  /* 每5夜一次高潮生死考（第5/10/15/20/25晚） */
  NM.DATA.BOSS_EXAMS = {
    5: {
      night: 5,
      title: '第5夜生死考 · 黄金周摊费大考',
      speaker: '夜市管理处',
      avatarId: 'inspector',
      emotion: 'excited',
      targetGross: 550,
      desc: '首个五夜节点到来！今晚客流激增但摊费考核加严：单晚成交冲破 550 银元即获「新锐摊王」奖金与口碑暴涨！',
      rewardSilver: 420,
      rewardRep: 12,
      failNote: '首考略显紧张，但稳住货源下轮必能反超！',
      successNote: '首考完美过关！获颁「夜市新锐」奖章 +420 银元！'
    },
    10: {
      night: 10,
      title: '第10夜生死考 · 台风暴雨夜清仓战',
      speaker: '气象应急广播',
      avatarId: 'inspector',
      emotion: 'worried',
      targetGross: 1200,
      desc: '台风外围暴雨突袭！透明雨衣飙至5倍价，热饮与烤肠成避雨刚需：单晚冲破 1200 银元即可赢下暴雨生死战！',
      forceTrendId: 'rainstorm_surge',
      rewardSilver: 880,
      rewardRep: 14,
      failNote: '暴雨夜客流起伏大，下回盯紧天气预报押雨衣！',
      successNote: '逆风翻盘！暴雨生死战大捷，入账 +880 银元！'
    },
    15: {
      night: 15,
      title: '第15夜生死考 · 连锁品牌空降砸盘',
      speaker: '连锁小吃督导',
      avatarId: 'boss',
      emotion: 'angry',
      targetGross: 2400,
      desc: '资本连锁品牌空降街口搞五折补贴抢客！今晚单晚成交冲破 2400 银元，用真正烟火气把砸盘者打服！',
      rewardSilver: 1500,
      rewardRep: 16,
      failNote: '连锁补贴凶猛，须靠高阶摊位与口碑差异化突围！',
      successNote: '口碑碾压资本砸盘！全街轰动，奖励 +1500 银元！'
    },
    20: {
      night: 20,
      title: '第20夜生死考 · 科技园庆功大单硬仗',
      speaker: '科技园行政总监',
      avatarId: 'boss',
      emotion: 'excited',
      targetGross: 4200,
      desc: '三家科技公司联合夜市团建！单晚流水突破 4200 银元即可锁定年度合作，巨额回款助你直冲5阶步行街！',
      rewardSilver: 2800,
      rewardRep: 18,
      failNote: '大单节奏紧迫，升阶扩容货仓后更能吃下大单！',
      successNote: '大单硬仗圆满交付！豪揽合作尾款 +2800 银元！'
    },
    25: {
      night: 25,
      title: '第25夜终局大考 · 不夜城封神之夜',
      speaker: '全城夜经济嘉年华',
      avatarId: 'xuemei',
      emotion: 'excited',
      targetGross: 6500,
      desc: '25夜征程迎最终决战！跨年烟火点亮整条步行街，全线爆品飙升，冲刺单晚 6500 银元封神收官！',
      forceTrendId: 'newyear_fireworks',
      rewardSilver: 5000,
      rewardRep: 20,
      failNote: '25夜风雨兼程圆满收官，来看看你书写了怎样的传奇！',
      successNote: '封神之夜登顶全城！终局嘉奖 +5000 银元！'
    }
  };
})();
