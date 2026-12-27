/**
 * story-data.js — 《菜场猪肉档：一刀准传奇》3条跨天回旋镖深度暗线（共11幕真实 storyFlags 状态机驱动）+ 角色情绪头像配置
 */
(function () {
  var PB = window.PorkButcher = window.PorkButcher || {};

  // 人物程序化情绪头像配色与特征设定
  var CHARACTERS = {
    canteen_wang: { name: '采购王大姐', role: '工业园食堂', skin: '#F4C7A6', hair: '#2A2220', outfit: '#2B6E8C', accent: '#F2C94C', badge: '食', hairStyle: 'bun', glasses: false },
    rival_lai:    { name: '黑心老赖',   role: '隔壁猪肉档', skin: '#E7B48E', hair: '#3B2B23', outfit: '#5E2424', accent: '#E0483E', badge: '赖', hairStyle: 'slick', glasses: true },
    cousin_ming:  { name: '返乡表舅/亲戚', role: '乡邻亲友', skin: '#EDC19E', hair: '#4A3C35', outfit: '#6B4E3B', accent: '#D9A86C', badge: '亲', hairStyle: 'short', glasses: true },
    auntie_li:    { name: '买菜李婶',   role: '早市情报王', skin: '#F3C9AA', hair: '#3D322E', outfit: '#B8424A', accent: '#FFE08A', badge: '婶', hairStyle: 'perm', glasses: false },
    slaughter_chen:{ name: '屠宰场老陈', role: '肉联厂熟人', skin: '#DFAC85', hair: '#25201E', outfit: '#2E5B4E', accent: '#7AE5B8', badge: '陈', hairStyle: 'cap', glasses: false },
    market_chief: { name: '管理员老郑', role: '菜场管理处', skin: '#ECC09B', hair: '#5A5552', outfit: '#334866', accent: '#F5C443', badge: '管', hairStyle: 'short', glasses: true },
    inspector:    { name: '市监小周',   role: '市监巡查',   skin: '#F5CCA9', hair: '#1F2329', outfit: '#224C85', accent: '#9AD4FF', badge: '检', hairStyle: 'cap', glasses: false },
    helper_xiaohu:{ name: '帮工阿乐',   role: '肉铺学徒',   skin: '#F6CCA8', hair: '#241E1C', outfit: '#3E7A5C', accent: '#FFD27A', badge: '乐', hairStyle: 'spiky', glasses: false },
    mom_lin:      { name: '宝妈林姐',   role: '社区团长',   skin: '#F8D4B8', hair: '#4A2C22', outfit: '#C46478', accent: '#FFF1D0', badge: '团', hairStyle: 'long', glasses: false },
    chef_qiang:   { name: '主厨阿强',   role: '私房酒楼',   skin: '#E8B792', hair: '#231F1E', outfit: '#EFECE6', accent: '#D6382E', badge: '厨', hairStyle: 'cap', glasses: false },
    grandpa_zhou: { name: '周大爷',     role: '老街坊',     skin: '#EBC09C', hair: '#B8B4AE', outfit: '#5D534A', accent: '#E6BE73', badge: '爷', hairStyle: 'short', glasses: true },
    blogger_kai:  { name: '探店阿凯',   role: '市井美食号', skin: '#F4C9A8', hair: '#3B281E', outfit: '#D45A28', accent: '#FFE36E', badge: '探', hairStyle: 'spiky', glasses: true },
    uncle_zhao:   { name: '老广陈叔',   role: '煲汤达人',   skin: '#E6B792', hair: '#6A6560', outfit: '#4B6B5A', accent: '#F2CA6B', badge: '广', hairStyle: 'short', glasses: false }
  };

  // 3条跨天回旋镖暗线定义（共11个剧情节点，前期选择在几天后真实回旋镖触发！）
  var STORY_ARCS = [
    {
      id: 'arc_canteen',
      name: '暗线一 · 社区食堂采购王大姐',
      shortName: '食堂长约线',
      totalSteps: 4
    },
    {
      id: 'arc_rival',
      name: '暗线二 · 黑心注水档口低价砸盘',
      shortName: '破砸盘吞并线',
      totalSteps: 4
    },
    {
      id: 'arc_graduate',
      name: '暗线三 · 返乡大学生接班破偏见',
      shortName: '接班破偏见线',
      totalSteps: 3
    }
  ];

  var STORY_NODES = [
    // ================= 暗线 1：社区食堂采购王大姐（Day 3 → Day 7 → Day 11 → Day 18）=================
    {
      id: 'canteen_act1',
      arcId: 'arc_canteen',
      arcStep: 1,
      triggerDay: 3,
      condition: function () { return true; },
      title: '【暗线·第1幕】社区食堂王大姐暗访试秤',
      speaker: 'canteen_wang',
      speakerName: '食堂采购王大姐',
      emotion: 'serious',
      desc: '第三天刚开市，王大姐提着菜篮子点名要 8 斤鲜前腿肉。案板后边还剩一点昨天降价收来的微冻库存，拿冻肉掺鲜肉能立刻多赚 ¥120，但王大姐眼神毒得很。',
      options: [
        {
          label: '绝不拿冻肉充鲜肉，当面现切当天头批鲜肉且刀刀足秤',
          preview: '资金+180 · 口碑+8 · 良心+10 · 埋下「食堂信任」',
          apply: function (s) {
            s.money += 180;
            s.reputation += 8;
            s.conscience += 10;
            s.storyFlags.canteenHonestDay3 = true;
            s.storyLog.push('第3天：拒绝拿冻肉充鲜肉，一刀足秤赢得王大姐暗赞');
            return '王大姐捏了捏肉面又复核秤头，满意地点点头记下了你的档口号，说下周再来找你！';
          }
        },
        {
          label: '底层偷偷垫两斤微冻肉充鲜，先把眼下利润落袋',
          preview: '资金+310 · 口碑-6 · 良心-14 · 埋下「信任隐患」',
          apply: function (s) {
            s.money += 310;
            s.reputation -= 6;
            s.conscience -= 14;
            s.storyFlags.canteenCheatedDay3 = true;
            s.storyLog.push('第3天：图快钱掺了冻肉，王大姐眉头一皱记在心里');
            return '王大姐付了货款没多说，转身时把袋子掂了两下，眼里闪过一丝冷意……';
          }
        }
      ]
    },
    {
      id: 'canteen_act2',
      arcId: 'arc_canteen',
      arcStep: 2,
      triggerDay: 7,
      condition: function () { return true; },
      title: '【暗线·第2幕】工业园食堂断供紧急求援',
      speaker: 'canteen_wang',
      speakerName: '食堂采购王大姐',
      emotion: 'urgent',
      desc: function (s) {
        if (s.storyFlags.canteenHonestDay3) {
          return '【第3天因果回旋镖！】王大姐气喘吁吁跑来：小伙子！原供应商今早送来变质肉被我退了！我知道你第3天宁少赚也不掺冻肉，两小时内能不能帮我凑齐 16 斤鲜肉救场？';
        }
        return '工业园食堂原供应商断货，王大姐急得团团转，虽然第3天对你有些疑虑，但眼下只有你档口货还够，问你敢不敢立军令状供鲜肉？';
      },
      options: [
        {
          label: '暂停散客高价单，连夜调鲜肉按平价保供食堂救急',
          preview: '精力-12 · 资金+420 · 口碑+10 · 良心+9 · 锁定长约意向',
          apply: function (s) {
            s.stamina -= 12;
            s.money += 420;
            s.reputation += 10;
            s.conscience += 9;
            s.storyFlags.canteenRescuedDay7 = true;
            s.storyLog.push('第7天：平价救急工业园食堂，彻底征服采购王大姐');
            return '六百名工人准时吃上香喷喷的鲜肉菜！王大姐拉着你的手说，这周五她一定向园区领导力荐你！';
          }
        },
        {
          label: '趁对方急需坐地每斤加价 6 元，大赚一笔救场费',
          preview: '资金+640 · 口碑-9 · 良心-10 · 痛失长约资格',
          apply: function (s) {
            s.money += 640;
            s.reputation -= 9;
            s.conscience -= 10;
            s.storyFlags.canteenOverchargedDay7 = true;
            s.storyLog.push('第7天：趁急涨价，虽得短利却断送食堂长约');
            return '王大姐咬牙付完钱转身就走，留下一句「做生意不讲长远，以后不会再来了」。';
          }
        }
      ]
    },
    {
      id: 'canteen_act3',
      arcId: 'arc_canteen',
      arcStep: 3,
      triggerDay: 11,
      condition: function () { return true; },
      title: '【暗线·第3幕】回旋镖兑现！工业园食堂鲜肉长约',
      speaker: 'canteen_wang',
      speakerName: '食堂采购王大姐',
      emotion: 'excited',
      desc: function (s) {
        if (s.storyFlags.canteenHonestDay3 && s.storyFlags.canteenRescuedDay7) {
          return '【第3天+第7天双回旋镖爆发！】王大姐带着盖好红章的合同上门：从今天起，整个工业园三座食堂每日鲜肉供应长约全交给你！每天稳拿直供纯利 +¥220！';
        }
        if (s.storyFlags.canteenOverchargedDay7 || s.storyFlags.canteenCheatedDay3) {
          return '【前期因果反噬！】工业园食堂年度招标放榜，因为第3天冻肉或第7天涨价风波，你落选了主供应商，但王大姐给你留了最后一次「低利试用补考」机会。';
        }
        return '工业园食堂启动鲜肉直供招标，王大姐把你列进了备选名单，但需要你拿出一笔冷链质保押金展示诚意。';
      },
      options: [
        {
          label: '正式签约工业园鲜肉日供长约（每日额外稳收+¥220）',
          preview: '若前期讲诚信：直接领签约首款+¥680 + 每日+¥220！否则需押金¥260补考',
          apply: function (s) {
            if (s.storyFlags.canteenHonestDay3 && s.storyFlags.canteenRescuedDay7) {
              s.money += 680;
              s.reputation += 12;
              s.conscience += 8;
              s.dailyPassiveBonus += 220;
              s.storyFlags.canteenContract = true;
              s.storyLog.push('第11天：双回旋镖爆发！一举拿下工业园食堂每日鲜肉长约');
              return '红章落下！首笔预付货款 ¥680 当场到账，此后每天开档自动入账食堂直供纯利 ¥220！';
            }
            s.money -= 260;
            s.reputation += 6;
            s.conscience += 6;
            s.dailyPassiveBonus += 120;
            s.storyFlags.canteenContract = true;
            s.storyLog.push('第11天：缴质保押金痛改前非，拿下食堂副供应长约');
            return '虽然交了 ¥260 质保押金，好在重新挽回信任，此后每日稳增直供纯利 ¥120！';
          }
        },
        {
          label: '婉拒固定长约，专注把菜场零售单价做到极致',
          preview: '精力+12 · 口碑+4',
          apply: function (s) {
            s.stamina += 12;
            s.reputation += 4;
            s.storyLog.push('第11天：婉拒食堂长约，保持档口轻资产灵活经营');
            return '王大姐虽觉惋惜，仍常介绍园区员工下班来你档口买零售鲜肉。';
          }
        }
      ]
    },
    {
      id: 'canteen_act4',
      arcId: 'arc_canteen',
      arcStep: 4,
      triggerDay: 18,
      condition: function (s) { return !!s.storyFlags.canteenContract; },
      title: '【暗线·终幕】园区百人年货团购大回馈',
      speaker: 'canteen_wang',
      speakerName: '食堂采购王大姐',
      emotion: 'happy',
      desc: '【第11天长约大回旋镖！】因为你的鲜肉连续一周零差评，工业园八十位员工自发找王大姐拼团，要向你订购年底腊肠与土黑猪五花礼盒！',
      options: [
        {
          label: '全员按熟客惠民价精配双味腊肠礼盒，口碑封神',
          preview: '精力-10 · 资金+1180 · 口碑+12 · 暗线一圆满！',
          apply: function (s) {
            s.stamina -= 10;
            s.money += 1180;
            s.reputation += 12;
            s.conscience += 8;
            s.storyFlags.arcCanteenComplete = true;
            s.storyLog.push('第18天：【暗线一圆满】工业园百人年货大单交付，口碑传遍全区');
            return '八十份礼盒红红火火装车发走，单笔净赚 ¥1,180，食堂长约暗线完美收官！';
          }
        },
        {
          label: '推出升级版黑猪排骨豪华装，利润拉满',
          preview: '精力-12 · 资金+1460 · 口碑+8 · 暗线一圆满！',
          apply: function (s) {
            s.stamina -= 12;
            s.money += 1460;
            s.reputation += 8;
            s.conscience += 4;
            s.storyFlags.arcCanteenComplete = true;
            s.storyLog.push('第18天：【暗线一圆满】黑猪豪华年货单狂赚 ¥1460');
            return '豪华年货装大受园区管理层好评，进账 ¥1,460，食堂渠道彻底坐稳！';
          }
        }
      ]
    },

    // ================= 暗线 2：注水肉黑心档口低价砸盘（Day 4 → Day 8 → Day 14 → Day 19）=================
    {
      id: 'rival_act1',
      arcId: 'arc_rival',
      arcStep: 1,
      triggerDay: 4,
      condition: function () { return true; },
      title: '【暗线·第1幕】隔壁老赖暗藏注水肉低价挑衅',
      speaker: 'rival_lai',
      speakerName: '黑心档主老赖',
      emotion: 'smug',
      desc: '隔壁老赖的肉案湿漉漉的，肉色惨白还往外渗血水，他却叼着牙签嘲笑你：小年轻别傻乎乎卖干货了，一头猪打二十斤水多纯利几百块，要不要跟我一起干？',
      options: [
        {
          label: '当面回绝并默默留心记录其注水破绽',
          preview: '口碑+6 · 良心+10 · 埋下「破局证据」',
          apply: function (s) {
            s.reputation += 6;
            s.conscience += 10;
            s.storyFlags.rivalExposedPrep = true;
            s.storyLog.push('第4天：拒绝同流合污，暗中掌握黑心老赖注水破绽');
            return '老赖冷哼一声说迟早把你挤出菜场；而你早已把干鲜肉鉴真办法牢记于心。';
          }
        },
        {
          label: '不理挑衅，专注打磨自己的一刀准刀工',
          preview: '精力+6 · 口碑+3 · 良心+4',
          apply: function (s) {
            s.stamina += 6;
            s.reputation += 3;
            s.conscience += 4;
            s.storyLog.push('第4天：无视老赖挑衅，专心磨炼刀工');
            return '你不屑与小人纠缠，把片肉刀磨得雪亮，用实力说话。';
          }
        }
      ]
    },
    {
      id: 'rival_act2',
      arcId: 'arc_rival',
      arcStep: 2,
      triggerDay: 8,
      condition: function () { return true; },
      title: '【暗线·第2幕】隔壁降价3元砸盘抢走大妈客群！',
      speaker: 'auntie_li',
      speakerName: '早市大妈李婶',
      emotion: 'urgent',
      desc: '坏事了！第8天一早，黑心老赖挂出大红条幅「全场鲜肉直降3元」，门口排起长队，连你家好几位老主顾都被低价勾走了！',
      options: [
        {
          label: '现场演示「草纸贴鲜肉不湿」+ 免费现烤腊肠试吃！',
          preview: '资金-160 · 精力-9 · 口碑+13 · 良心+9 · 埋下「老赖崩盘」',
          apply: function (s) {
            s.money -= 160;
            s.stamina -= 9;
            s.reputation += 13;
            s.conscience += 9;
            s.storyFlags.rivalCounteredDay8 = true;
            s.storyLog.push('第8天：贴纸试鲜+腊肠试吃惊艳全场，大妈看穿注水肉猫腻');
            return '草纸往你案板鲜肉上一按干爽如新，撕下来一滴水渍没有！大妈们再一尝你煎的腊肠，立马识破隔壁注水猫腻，成群结队转回你档口！';
          }
        },
        {
          label: '咬牙跟着降价 3 元硬拼价格战',
          preview: '资金-340 · 精力-8 · 口碑+2',
          apply: function (s) {
            s.money -= 340;
            s.stamina -= 8;
            s.reputation += 2;
            s.storyLog.push('第8天：被迫卷入价格战，元气大伤');
            return '真鲜肉跟着注水肉打价格战亏得肉疼，虽保住些客流，账面却大出血。';
          }
        }
      ]
    },
    {
      id: 'rival_act3',
      arcId: 'arc_rival',
      arcStep: 3,
      triggerDay: 14,
      condition: function () { return true; },
      title: '【暗线·第3幕】大妈炒注水肉缩水半斤，找老赖理论',
      speaker: 'auntie_li',
      speakerName: '愤怒的买菜大妈们',
      emotion: 'excited',
      desc: function (s) {
        if (s.storyFlags.rivalCounteredDay8) {
          return '【第8天试鲜回旋镖！】你在第8天教大家的「纸巾验水法」传遍整个菜场！今天好几个买过老赖肉的大妈回来怒骂肉下锅出一大碗水，市监巡查也已盯上他！';
        }
        return '老赖卖的注水肉终于藏不住了，顾客买回家一炒缩水三成，菜场里议论纷纷，老赖正想把脏水泼到整条肉行。';
      },
      options: [
        {
          label: '主动配合市监抽检自家全部肉品，树立菜场诚信标杆',
          preview: '口碑+11 · 良心+9 · 资金+260 · 触发老赖查封倒计时',
          apply: function (s) {
            s.reputation += 11;
            s.conscience += 9;
            s.money += 260;
            s.storyFlags.rivalAuditDay14 = true;
            s.storyLog.push('第14天：坦然接受抽检满分过关，老赖注水肉东窗事发');
            return '你家水分检测全部优级达标，巡查员当众表扬；而隔壁老赖被抓了现行，摊位贴上了整改通知！';
          }
        },
        {
          label: '顺势发「凭老客介绍免费送二两筒骨」券，加速吸客',
          preview: '资金-90 · 口碑+10 · 资金+320',
          apply: function (s) {
            s.money += 230;
            s.reputation += 10;
            s.conscience += 5;
            s.storyFlags.rivalAuditDay14 = true;
            s.storyLog.push('第14天：老带新活动吸纳大批被坑街坊');
            return '被隔壁坑怕的街坊全涌进你档口，你趁机圈粉上百户稳定家庭客！';
          }
        }
      ]
    },
    {
      id: 'rival_act4',
      arcId: 'arc_rival',
      arcStep: 4,
      triggerDay: 19,
      condition: function (s) { return !!(s.storyFlags.rivalCounteredDay8 || s.storyFlags.rivalAuditDay14); },
      title: '【暗线·终幕】黑心档口查封！顺势吞并黄金双连档',
      speaker: 'market_chief',
      speakerName: '菜场管理员老郑',
      emotion: 'excited',
      desc: '【终极回旋镖！】注水肉黑心老赖被正式查封清退！菜场正门最黄金的相邻双连档口空了出来，老郑第一时间问你愿不愿意低价盘下打通成「菜场第一大肉铺」！',
      options: [
        {
          label: '果断盘下打通双连黄金档！（每日客流盈利再+¥260）',
          preview: '资金-520 · 每日稳增+¥260 · 口碑+14 · 暗线二圆满！',
          apply: function (s) {
            s.money -= 520;
            s.dailyPassiveBonus += 260;
            s.reputation += 14;
            s.conscience += 8;
            s.storyFlags.mergedMarketStall = true;
            s.storyFlags.arcRivalComplete = true;
            s.storyLog.push('第19天：【暗线二圆满】黑心老赖被查封，成功吞并菜场黄金双连档');
            return '红绸揭开，双开黄金档气势如虹！全菜场一半客流直奔你而来，每日稳增盈利 ¥260！';
          }
        },
        {
          label: '先租下当腊月灌肠展示工坊，稳健零压力',
          preview: '资金-220 · 每日稳增+¥140 · 口碑+9 · 暗线二圆满！',
          apply: function (s) {
            s.money -= 220;
            s.dailyPassiveBonus += 140;
            s.reputation += 9;
            s.conscience += 6;
            s.storyFlags.arcRivalComplete = true;
            s.storyLog.push('第19天：【暗线二圆满】接手隔壁改建腊味工坊，香飘整条街');
            return '现灌现挂的透明腊肠工坊成了菜场打卡点，生意红火得挡不住！';
          }
        }
      ]
    },

    // ================= 暗线 3：返乡大学生接班破偏见（Day 6 → Day 13 → Day 21）=================
    {
      id: 'grad_act1',
      arcId: 'arc_graduate',
      arcStep: 1,
      triggerDay: 6,
      condition: function () { return true; },
      title: '【暗线·第1幕】亲戚饭局冷眼：读大学回来卖猪肉丢人？',
      speaker: 'cousin_ming',
      speakerName: '爱攀比的表舅',
      emotion: 'smug',
      desc: '收档回家碰上亲戚聚餐，表舅当着一桌人阴阳怪气：「花那么多钱供你读本科，怎么跑菜场系围裙杀猪卖肉？说出去亲戚脸上都没光！」',
      options: [
        {
          label: '不卑不亢亮出「精细化部位分割账本」，靠实力打破偏见',
          preview: '口碑+7 · 良心+7 · 精力+5 · 埋下「品牌升级」种子',
          apply: function (s) {
            s.reputation += 7;
            s.conscience += 7;
            s.stamina += 5;
            s.storyFlags.gradPrideDay6 = true;
            s.storyLog.push('第6天：饭局不卑不亢，立志用精细分割把猪肉做成体面事业');
            return '你平静地说：「每一刀都是手艺，每一斤都是口碑，半个月后请表舅来我新店喝茶！」';
          }
        },
        {
          label: '沉默埋头干饭，把憋屈全化作明早磨刀拼业绩的狠劲',
          preview: '精力-5 · 资金+120 · 良心+4',
          apply: function (s) {
            s.stamina -= 5;
            s.money += 120;
            s.conscience += 4;
            s.storyFlags.gradSilentDay6 = true;
            s.storyLog.push('第6天：忍下冷眼，暗下决心用营收证明自己');
            return '你没有争辩半句，回到档口连夜画好了精细部位分割价目表。';
          }
        }
      ]
    },
    {
      id: 'grad_act2',
      arcId: 'arc_graduate',
      arcStep: 2,
      triggerDay: 13,
      condition: function () { return true; },
      title: '【暗线·第2幕】精细部位图鉴 + 年轻人「一顿鲜肉盒」爆火',
      speaker: 'mom_lin',
      speakerName: '年轻宝妈与白领客群',
      emotion: 'excited',
      desc: function (s) {
        if (s.storyFlags.gradPrideDay6) {
          return '【第6天回旋镖！】你把大学学的供应链和视觉设计用在肉铺里：画了「梅花/护心/黄金六两」部位烹饪指南，还推出洗净切丝分装盒，年轻白领排队拍照打卡！';
        }
        return '你尝试给不同部位贴上「适合炒菜/红烧/煲汤」手写教学牌，许多不敢进传统菜场的年轻人竟然围着你的摊位问不停！';
      },
      options: [
        {
          label: '投入设计定制手提鲜肉礼盒与烹饪小卡，拉高品牌溢价',
          preview: '资金-240 · 资金+620 · 口碑+11 · 解锁礼盒图鉴',
          apply: function (s) {
            s.money += 380;
            s.reputation += 11;
            s.conscience += 6;
            s.storyFlags.gradBrandDay13 = true;
            s.atlasUnlocked.blackpork_giftbox = true;
            s.storyLog.push('第13天：精细化分割与烹饪卡片爆火，肉铺成年轻人最爱潮店');
            return '白领们赞不绝口：「原来买猪肉也能这么讲究体面！」单日礼盒与分装盒大卖，净赚 ¥380！';
          }
        },
        {
          label: '重点做高复购的社区平价鲜肉包，走量稳赚',
          preview: '精力-6 · 资金+290 · 口碑+7',
          apply: function (s) {
            s.stamina -= 6;
            s.money += 290;
            s.reputation += 7;
            s.storyFlags.gradBrandDay13 = true;
            s.storyLog.push('第13天：推出社区鲜肉分装包，复购率飙升');
            return '每天下班点都有几十位上班族顺路提盒鲜肉回家，口碑一路飙升！';
          }
        }
      ]
    },
    {
      id: 'grad_act3',
      arcId: 'arc_graduate',
      arcStep: 3,
      triggerDay: 21,
      condition: function () { return true; },
      title: '【暗线·终幕】表舅登门买礼盒！读书卖肉干成体面大事业',
      speaker: 'cousin_ming',
      speakerName: '满脸佩服的表舅',
      emotion: 'happy',
      desc: '【第6天终极回旋镖！】曾经冷嘲热讽的表舅今天竟亲自排队站在你的品牌肉铺前，看着窗明几净的排酸冷柜和排成长龙的顾客，红着脸不好意思地开口：外甥，我公司年礼想找你订 20 盒土黑猪礼盒，以前是舅舅眼界窄了！',
      options: [
        {
          label: '大度笑迎亲自挑最靓的土黑猪装箱，送舅舅两斤自家腊肠',
          preview: '资金+1260 · 口碑+15 · 良心+10 · 暗线三圆满！',
          apply: function (s) {
            s.money += 1260;
            s.reputation += 15;
            s.conscience += 10;
            s.storyFlags.arcGradComplete = true;
            s.storyLog.push('第21天：【暗线三圆满】亲戚刮目相看，把菜场猪肉干成体面金字事业');
            return '表舅逢人便夸你是有本事的新农人！二十盒企业礼盒进账 ¥1,260，彻底粉碎世俗偏见！';
          }
        },
        {
          label: '按正规企业公账签品牌礼盒协议，正式迈向公司化运营',
          preview: '资金+1480 · 口碑+11 · 良心+7 · 暗线三圆满！',
          apply: function (s) {
            s.money += 1480;
            s.reputation += 11;
            s.conscience += 7;
            s.storyFlags.arcGradComplete = true;
            s.storyLog.push('第21天：【暗线三圆满】签约规范品牌年礼单，彻底赢得体面与尊严');
            return '你用一张规范对公合约和满墙好评证明：行行出状元，干实业最体面！';
          }
        }
      ]
    }
  ];

  PB.StoryData = {
    CHARACTERS: CHARACTERS,
    STORY_ARCS: STORY_ARCS,
    STORY_NODES: STORY_NODES
  };
})();
