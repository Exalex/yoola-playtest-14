(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 程序化人物情绪头像配置（与 res/art 外部头像槽位无缝兼容）
  var AVATARS = {
    boss_zhou:  { name: '实业老板周总', bg: '#1E3A5F', skin: '#FDBA74', hair: '#1E293B', outfit: '#0F172A', accent: '#FFE082', glasses: true,  hat: 'none',    artKey: 'avatar-boss-zhou' },
    rival:      { name: '黑店王老板',   bg: '#450A0A', skin: '#FDBA74', hair: '#334155', outfit: '#7F1D1D', accent: '#FF3B5C', glasses: true,  hat: 'none',    artKey: 'avatar-rival-wang' },
    fake_hu:    { name: '汽配贩子老胡', bg: '#3B2F1E', skin: '#FED7AA', hair: '#475569', outfit: '#57534E', accent: '#F59E0B', glasses: false, hat: 'cap',     artKey: 'avatar-rival-wang' },
    elder:      { name: '退休老司机陈伯',bg: '#14332B', skin: '#FDBA74', hair: '#E2E8F0', outfit: '#1E3A5F', accent: '#4ADE80', glasses: true,  hat: 'beret',   artKey: 'avatar-elder-chen' },
    customer_f: { name: '车主顾客',     bg: '#3B1D4A', skin: '#FFEDD5', hair: '#312E81', outfit: '#EC4899', accent: '#F9A8D4', glasses: false, hat: 'none',    artKey: 'avatar-customer-f' },
    customer_m: { name: '年轻车主',     bg: '#1E293B', skin: '#FED7AA', hair: '#1E293B', outfit: '#0284C7', accent: '#38BDF8', glasses: false, hat: 'none',    artKey: 'avatar-driver-m' },
    driver_m:   { name: '老司机',       bg: '#1E293B', skin: '#FDBA74', hair: '#334155', outfit: '#0F766E', accent: '#5EEAD4', glasses: false, hat: 'cap',     artKey: 'avatar-driver-m' },
    landlord:   { name: '包租公老赵',   bg: '#422006', skin: '#FDBA74', hair: '#475569', outfit: '#854D0E', accent: '#FDE047', glasses: false, hat: 'none',    artKey: 'avatar-rival-wang' },
    rescue:     { name: '救援队长老宋', bg: '#172554', skin: '#FDBA74', hair: '#1E293B', outfit: '#EA580C', accent: '#FDE047', glasses: false, hat: 'helmet',  artKey: 'avatar-driver-m' },
    club:       { name: '超跑俱乐部主', bg: '#2E1065', skin: '#FFEDD5', hair: '#0F172A', outfit: '#4C1D95', accent: '#1AD1FF', glasses: true,  hat: 'none',    artKey: 'avatar-boss-zhou' },
    inspector:  { name: '行业陈总工',   bg: '#064E3B', skin: '#FED7AA', hair: '#CBD5E1', outfit: '#0F172A', accent: '#34D399', glasses: true,  hat: 'none',    artKey: 'avatar-elder-chen' },
    supplier:   { name: '正品仓配经理', bg: '#0C4A6E', skin: '#FED7AA', hair: '#1E293B', outfit: '#0369A1', accent: '#7DD3FC', glasses: false, hat: 'cap',     artKey: 'avatar-driver-m' },
    neighbor:   { name: '早餐铺王婶',   bg: '#4A1D1F', skin: '#FFEDD5', hair: '#334155', outfit: '#D97706', accent: '#FDE68A', glasses: false, hat: 'none',    artKey: 'avatar-customer-f' },
    apprentice: { name: '机修学徒小虎', bg: '#0F2942', skin: '#FED7AA', hair: '#1E293B', outfit: '#2563EB', accent: '#60A5FA', glasses: false, hat: 'cap',     artKey: 'avatar-driver-m' },
    blogger:    { name: '探店博主阿飞', bg: '#311042', skin: '#FFEDD5', hair: '#0F172A', outfit: '#7C3AED', accent: '#1AD1FF', glasses: true,  hat: 'cap',     artKey: 'avatar-driver-m' }
  };

  // 3条跨天回旋镖深度暗线（共11个剧情节点，完全由 storyFlags 真实驱动前后因果！）
  var STORY_NODES = [
    // ══ 暗线1：【开旧面包车的神秘实业老板 · 周总】（第3天 -> 第7天 -> 第12天 -> 第21天）══
    {
      id: 'arc1_act1',
      arcId: 'arc1',
      arcName: '暗线·神秘实业老板',
      day: 3,
      badge: '暗线一 · 第一幕',
      title: '旧面包车半路抛锚：15元保险丝的试金石',
      speaker: '穿旧夹克的周老板',
      avatarId: 'boss_zhou',
      emotion: 'neutral',
      desc: '一位穿洗白夹克的大叔推来一台泥点斑斑的旧面包车：「前面大厂报价三千让换电脑总成，你帮我瞧瞧？」你钻进踏板下方用万用表一测，只是主继电器旁那颗15元保险丝松动氧化！',
      choices: [
        {
          label: '实话实说换保险丝紧固接口，只收 ¥20 工本费',
          preview: '资金+20 · 口碑+10 · 良心+15 · 埋下贵人缘',
          setFlags: { arc1_honest: true, arc1_scammed: false },
          effects: { money: 20, stock: -3, rep: 10, energy: -4, integrity: 15 },
          resultText: '周老板深深看了你一眼，收好手写收据：「小伙子，你这手艺和心术，迟早开出全城最大的店！」'
        },
        {
          label: '看他不懂车，顺势报价 ¥1800 糊弄说换了总成',
          preview: '资金+1800 · 口碑-12 · 良心-25 · 埋下隐患',
          setFlags: { arc1_scammed: true, arc1_honest: false },
          effects: { money: 1800, stock: -4, rep: -12, energy: -4, integrity: -25 },
          resultText: '周老板二话没说扫了码，临走前却悄悄拍下了你随手扔进垃圾桶的那颗旧保险丝……'
        }
      ]
    },
    {
      id: 'arc1_act2_honest',
      arcId: 'arc1',
      arcName: '暗线·神秘实业老板',
      day: 7,
      requireFlag: 'arc1_honest',
      badge: '暗线一 · 回旋镖初现',
      title: '周老板派来商务车队试水精洗',
      speaker: '周总贴身司机阿明',
      avatarId: 'driver_m',
      emotion: 'happy',
      desc: '两台锃亮的商务车停在门口！司机笑道：「上次开旧面包车的是我们实业集团周总，微服跑工地故意试人品呢！他点名让我先开两台车来试试你的精洗手艺！」',
      choices: [
        {
          label: '亲手精洗镀晶并附赠底盘体检表，绝不辜负信任',
          preview: '资金+420 · 备件-12 · 精力-10 · 口碑+12',
          setFlags: { arc1_fleet_ok: true },
          effects: { money: 420, stock: -12, rep: 12, energy: -10, integrity: 10 },
          resultText: '阿明看着镜面般的漆面连连点赞：「回去就向周总汇报，大单在后头！」'
        },
        {
          label: '正常标准快洗交车，稳稳落袋 ¥260',
          preview: '资金+260 · 备件-6 · 精力-5 · 口碑+6',
          setFlags: { arc1_fleet_ok: true },
          effects: { money: 260, stock: -6, rep: 6, energy: -5, integrity: 5 },
          resultText: '干脆利落准时交付，阿明满意地拍了车漆照片发给周总。'
        }
      ]
    },
    {
      id: 'arc1_act2_scammed',
      arcId: 'arc1',
      arcName: '暗线·神秘实业老板',
      day: 7,
      requireFlag: 'arc1_scammed',
      badge: '暗线一 · 因果反噬',
      title: '实业老板揭穿保险丝掉包：全城口碑震荡',
      speaker: '实业老板周总',
      avatarId: 'boss_zhou',
      emotion: 'angry',
      desc: '周总带着法务与行车记录仪截图上门：「那颗15元保险丝我留着呢！我原本打算把集团十二台豪车定点交给你，可惜你栽在了贪心上！」',
      choices: [
        {
          label: '诚恳鞠躬全额退赔 ¥1800 公开道歉改过自新',
          preview: '资金-1800 · 良心+12 · 止损口碑',
          setFlags: { arc1_apologized: true },
          effects: { money: -1800, rep: -4, energy: -8, integrity: 12 },
          resultText: '痛失一笔巨款，但周总收回了投诉：「知错能改，好自为之吧。」'
        },
        {
          label: '死鸭子嘴硬不认账，硬扛舆论风波',
          preview: '保住资金 · 口碑-24 · 良心-15',
          setFlags: { arc1_ruined: true },
          effects: { money: 0, rep: -24, energy: -5, integrity: -15 },
          resultText: '「15元保险丝收1800」的视频冲上本地热搜，门口瞬间冷清下来。'
        }
      ]
    },
    {
      id: 'arc1_act3_honest',
      arcId: 'arc1',
      arcName: '暗线·神秘实业老板',
      day: 12,
      requireFlag: 'arc1_honest',
      badge: '暗线一 · 阶层跃升大回旋镖',
      title: '周总亲率集团豪车队定点签约！',
      speaker: '实业老板周总',
      avatarId: 'boss_zhou',
      emotion: 'happy',
      desc: '八台迈巴赫与保时捷排成长龙停满街口！周总握住你的手：「上次15块钱修好面包车，我就知道你值得托付。集团全年豪车定点精洗保养，今天直接签协议打预付款！」',
      choices: [
        {
          label: '签下年度定点合约，收下 ¥1850 预付款并承诺透明工单',
          preview: '资金+1850 · 口碑+18 · 暗线一圆满 · 解锁尊享车队',
          setFlags: { arc1_complete: true },
          effects: { money: 1850, rep: 18, energy: -6, integrity: 12 },
          resultText: '一纸合约直接带你跨过草根瓶颈！工坊瞬间迈入高端名车圈层！'
        }
      ]
    },
    {
      id: 'arc1_act4_honest',
      arcId: 'arc1',
      arcName: '暗线·神秘实业老板',
      day: 21,
      requireFlag: 'arc1_complete',
      badge: '暗线一 · 巅峰加冕',
      title: '周总引荐市超跑俱乐部终极特单',
      speaker: '实业老板周总',
      avatarId: 'boss_zhou',
      emotion: 'happy',
      desc: '周总亲自领来市超跑俱乐部几位大佬：「这就是我跟你们提过的神医掌柜，连全碳纤超跑交给他镀晶我一百个放心！」',
      choices: [
        {
          label: '承接俱乐部年度首席合作，获赠 ¥1600 荣誉定金',
          preview: '资金+1600 · 口碑+12 · 备件+20',
          setFlags: { arc1_legend: true },
          effects: { money: 1600, stock: 20, rep: 12, integrity: 8 },
          resultText: '从5元路边补胎到超跑俱乐部御用工坊，当初一颗15元保险丝改写了人生！'
        }
      ]
    },

    // ══ 暗线2：【汽配城假机油陷阱与黑店围攻】（第6天 -> 第9天 -> 第16天 -> 第22天）══
    {
      id: 'arc2_act1',
      arcId: 'arc2',
      arcName: '暗线·假机油与黑店围攻',
      day: 6,
      badge: '暗线二 · 第一幕',
      title: '汽配城低价「进口全合成」机油上门推销',
      speaker: '汽配贩子老胡',
      avatarId: 'fake_hu',
      emotion: 'smug',
      desc: '老胡鬼鬼祟祟推来二十桶「洋品牌全合成机油」，叫价只要进价三成：「加进车里车主哪吃得出来，一桶净挣三百！」你拧盖一闻，一股刺鼻废油翻新味！',
      choices: [
        {
          label: '当场拆穿高仿防伪码，把假油贩子轰出门外！',
          preview: '口碑+8 · 良心+15 · 留存证据样本',
          setFlags: { arc2_rejected_fake: true, arc2_bought_fake: false },
          effects: { money: 0, rep: 8, energy: -4, integrity: 15 },
          resultText: '你顺手留了一小瓶样品封存，老胡临走阴恻恻丢下一句：「等着瞧，有你好看的！」'
        },
        {
          label: '贪图暴利花 ¥120 囤下这批超低价高仿油',
          preview: '资金-120 · 备件+50 · 良心-22 · 极大隐患',
          setFlags: { arc2_bought_fake: true, arc2_rejected_fake: false },
          effects: { money: -120, stock: 50, rep: -6, integrity: -22 },
          resultText: '货架瞬间塞满，可每倒一滴浑浊的机油，你心里都直打鼓……'
        }
      ]
    },
    {
      id: 'arc2_act2_honest',
      arcId: 'arc2',
      arcName: '暗线·假机油与黑店围攻',
      day: 9,
      requireFlag: 'arc2_rejected_fake',
      badge: '暗线二 · 逆风翻盘',
      title: '黑店围攻栽赃！现场低温实测揭穿假油套路',
      speaker: '黑店王老板',
      avatarId: 'rival',
      emotion: 'angry',
      desc: '黑店王老板勾结老胡买来一群人围住你店门，倒打一耙污蔑你卖假机油！你面不改色搬出冰柜，把正品与上次封存的假油样本同时倒出——假油已冻成黑膏，你的正品清澈如丝！',
      choices: [
        {
          label: '当众演示真假机油低温流动，顺带拆穿黑店换假件黑幕',
          preview: '资金+380 · 口碑+20 · 良心+16 · 赢得全城信任',
          setFlags: { arc2_exposed_blackshop: true },
          effects: { money: 380, rep: 20, energy: -10, integrity: 16 },
          resultText: '围观车主瞬间倒戈把黑店骂得抱头鼠窜，当天排队的洗车长龙堵了半条街！'
        }
      ]
    },
    {
      id: 'arc2_act2_fake',
      arcId: 'arc2',
      arcName: '暗线·假机油与黑店围攻',
      day: 9,
      requireFlag: 'arc2_bought_fake',
      badge: '暗线二 · 假油爆雷',
      title: '假机油烧瓦拉缸！车主堵门维权',
      speaker: '暴怒车主老梁',
      avatarId: 'driver_m',
      emotion: 'angry',
      desc: '用了那批低价假油的三台车接连烧机油异响！老梁带着检测报告堵在工位前，全场鸦雀无声。',
      choices: [
        {
          label: '当众砸毁全部假油，自掏 ¥680 免费换正品全合成+洗引擎',
          preview: '资金-680 · 备件-20 · 精力-12 · 挽回良心',
          setFlags: { arc2_redeemed: true },
          effects: { money: -680, stock: -20, rep: -2, energy: -12, integrity: 14 },
          resultText: '大出血赔了底裤，好在勇于担责稳住了大半街坊，老胡也被你举报落网。'
        },
        {
          label: '赖账推说是车主发动机本来就老化',
          preview: '省赔款 · 口碑-28 · 良心-24',
          setFlags: { arc2_scandal: true },
          effects: { money: 0, rep: -28, energy: -4, integrity: -24 },
          resultText: '市场监管上门约谈，工坊口碑跌入冰点！'
        }
      ]
    },
    {
      id: 'arc2_act3_honest',
      arcId: 'arc2',
      arcName: '暗线·假机油与黑店围攻',
      day: 16,
      requireFlag: 'arc2_exposed_blackshop',
      badge: '暗线二 · 行业授牌',
      title: '获评「透明汽修示范工坊」· 正品直供落地',
      speaker: '行业陈总工',
      avatarId: 'inspector',
      emotion: 'happy',
      desc: '你现场打假的视频火遍全城！品牌机油总代理主动免去中间商，给你永久直供底价，行业协会还颁发「零假件示范工坊」金字铜牌！',
      choices: [
        {
          label: '挂牌接过直供补货大礼包，坚持每桶扫码溯源',
          preview: '资金+650 · 备件+40 · 口碑+14 · 暗线二圆满',
          setFlags: { arc2_complete: true },
          effects: { money: 650, stock: 40, rep: 14, integrity: 12 },
          resultText: '透明示范工坊挂牌开业！配件成本大幅下降，再也不怕同行恶意砸盘！'
        }
      ]
    },
    {
      id: 'arc2_act4',
      arcId: 'arc2',
      arcName: '暗线·假机油与黑店围攻',
      day: 22,
      requireFlag: 'arc2_complete',
      badge: '暗线二 · 宿敌终章',
      title: '黑店王老板关门转让德国动平衡机',
      speaker: '落魄的王老板',
      avatarId: 'rival',
      emotion: 'moved',
      desc: '靠坑蒙拐骗的王老板彻底倒闭了，他红着眼推来一台八成新的进口动平衡仪：「兄弟，我服了，坑人走不远……这台机器折价 ¥450 卖你，给我留条退路。」',
      choices: [
        {
          label: '公道给价 ¥450 收下设备，鼓励他学真手艺重头再来',
          preview: '资金-450 · 口碑+12 · 良心+10 · 备件+25',
          reqMoney: 450,
          setFlags: { arc2_forgave: true },
          effects: { money: -450, stock: 25, rep: 12, integrity: 10 },
          resultText: '昔日对手彻底折服，工坊又添一台镇店神机，格局大开！'
        },
        {
          label: '压价到 ¥180 拿下，商场本就凭实力说话',
          preview: '资金-180 · 备件+20 · 良心-2',
          effects: { money: -180, stock: 20, rep: 2, integrity: -2 },
          resultText: '低成本添置了好设备，王老板默默叹口气转身离去。'
        }
      ]
    },

    // ══ 暗线3：【老旧情怀老爷车免费修复 · 退休老司机陈伯】（第11天 -> 第18天 -> 第23天）══
    {
      id: 'arc3_act1',
      arcId: 'arc3',
      arcName: '暗线·30年情怀老爷车',
      day: 11,
      badge: '暗线三 · 第一幕',
      title: '退休老司机推来陪伴30年的老桑塔纳',
      speaker: '退休老司机陈伯',
      avatarId: 'elder',
      emotion: 'moved',
      desc: '七十岁的陈伯小心擦拭着斑驳的方头老车：「它陪我跑了一辈子运输，也接过老伴出院。我就攒了 ¥200 零花钱，能不能帮我把锈斑和老漆收拾精神点？」',
      choices: [
        {
          label: '只收 ¥1 象征手工费，利用歇业时间免费全车精翻新！',
          preview: '备件-18 · 精力-16 · 口碑+14 · 良心+20 · 埋下泪点',
          setFlags: { arc3_free_restore: true, arc3_declined: false },
          effects: { money: 1, stock: -18, rep: 14, energy: -16, integrity: 20 },
          resultText: '陈伯攥着你沾满机油的手直发抖：「孩子，你这是帮我留住半辈子念想啊！」'
        },
        {
          label: '老爷车配件难找工时太高，婉拒按市场价报 ¥5000',
          preview: '保留精力与备件 · 良心-6 · 错过情怀线',
          setFlags: { arc3_declined: true, arc3_free_restore: false },
          effects: { money: 0, rep: -4, integrity: -6 },
          resultText: '陈伯摸了摸褪色的引擎盖，笑着说「不怪你，太麻烦了」，慢慢把车推走了。'
        }
      ]
    },
    {
      id: 'arc3_act2_restore',
      arcId: 'arc3',
      arcName: '暗线·30年情怀老爷车',
      day: 18,
      requireFlag: 'arc3_free_restore',
      badge: '暗线三 · 高光泪点爆发',
      title: '30年老车镜面重生！陈伯热泪盈眶引爆全城',
      speaker: '退休老司机陈伯',
      avatarId: 'elder',
      emotion: 'moved',
      desc: '揭开红绸布那一刻，三十年的老方头漆面深邃如玉、镀铬中网锃亮如新、点火一声沉稳低吼！陈伯颤巍巍抚摸车标老泪纵横，孙女拍下的短视频一夜冲上全城榜首！',
      choices: [
        {
          label: '递上钥匙笑着说：「陈伯，它还能陪您稳稳跑下一个十年！」',
          preview: '口碑+25 · 资金+880(车友慕名打赏与预约) · 暗线三圆满',
          setFlags: { arc3_complete: true },
          effects: { money: 880, rep: 25, energy: 10, integrity: 18 },
          resultText: '全城网友泪目刷屏「最有温度的修车工坊」，口碑直接封神，预约排到了下个月！'
        }
      ]
    },
    {
      id: 'arc3_act3_restore',
      arcId: 'arc3',
      arcName: '暗线·30年情怀老爷车',
      day: 23,
      requireFlag: 'arc3_complete',
      badge: '暗线三 · 情怀传承',
      title: '全城经典老爷车友会组团赠匾挂牌！',
      speaker: '退休老司机陈伯',
      avatarId: 'elder',
      emotion: 'happy',
      desc: '十几台擦得闪闪发亮的经典老车排着队鸣笛致意！陈伯代表车友会送来手书金匾「匠心修车 · 温暖全城」，还带来一批高端情怀收藏翻新单！',
      choices: [
        {
          label: '高挂金匾合影留念，承接情怀收藏车养护大单',
          preview: '资金+1400 · 口碑+15 · 精力+12',
          setFlags: { arc3_legend: true },
          effects: { money: 1400, rep: 15, energy: 12, integrity: 10 },
          resultText: '这一刻你明白，最好的招牌从不是霓虹灯，而是每一位车主心里的那份踏实。'
        }
      ]
    }
  ];

  function getStoryNodeForDay(day, flags, triggeredNodes) {
    triggeredNodes = triggeredNodes || {};
    flags = flags || {};
    for (var i = 0; i < STORY_NODES.length; i++) {
      var node = STORY_NODES[i];
      if (node.day !== day) continue;
      if (triggeredNodes[node.id]) continue;
      if (node.requireFlag && !flags[node.requireFlag]) continue;
      return node;
    }
    return null;
  }

  function getAvatarCfg(id) {
    return AVATARS[id] || AVATARS.customer_m;
  }

  AIGCUtils.StoryData = {
    AVATARS: AVATARS,
    STORY_NODES: STORY_NODES,
    getStoryNodeForDay: getStoryNodeForDay,
    getAvatarCfg: getAvatarCfg
  };
})();
