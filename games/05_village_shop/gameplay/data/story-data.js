(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 3 条跨天回旋镖深度暗线（共 11 幕剧情节点，由 storyFlags 状态机真实驱动）
  var STORY_ARCS = [
    {
      id: 'arc1_stone',
      name: '暗线一 · 玻璃弹珠男孩小石头',
      shortName: '小石头玻璃弹珠',
      acts: [
        {
          id: 'arc1_act1',
          day: 2,
          actNum: 1,
          totalActs: 4,
          badge: '回旋镖暗线 · 第1幕/4',
          title: '攥着两颗弹珠的留守男孩',
          npc: '留守男孩小石头',
          avatarId: 'stone',
          emotion: 'worried',
          condition: function () { return true; },
          desc: '“叔叔，我只有五毛钱和两颗最好看的玻璃弹珠……能借你店里电话给广东打工的爸妈打一分钟吗？我想告诉他们我考了满分。”',
          optA: {
            label: '免费拨长途再塞半包辣条',
            sub: '不收钱还夸他考得好，埋下最暖人情',
            tags: ['资金-20', '口碑+8', '良心+14', '埋下暗线伏笔'],
            effect: {
              cash: -20,
              rep: 8,
              conscience: 14,
              setFlags: { stone_helped: true, arc1_stage: 1 }
            }
          },
          optB: {
            label: '照常收长途话费不赊不送',
            sub: '本小利薄按规矩办事',
            tags: ['资金+18', '营业额+18', '良心-4'],
            effect: {
              cash: 18,
              revenue: 18,
              conscience: -4,
              setFlags: { stone_helped: false, arc1_stage: -1 }
            }
          }
        },
        {
          id: 'arc1_act2',
          day: 7,
          actNum: 2,
          totalActs: 4,
          badge: '回旋镖暗线 · 第2幕/4',
          title: '弹珠换来的放学暗号',
          npc: '笑眯眯的小石头',
          avatarId: 'stone',
          emotion: 'happy',
          condition: function (flags) { return !!flags.stone_helped; },
          desc: '“叔叔！我把全班同学都叫来帮你贴大集彩纸啦！我还听大人们说，明天赶大集大家都抢你家的冰镇橘子汽水！”',
          optA: {
            label: '请小伙伴们喝汽水听行情',
            sub: '回旋镖初现！获赠汽水并锁定明日暴涨',
            tags: ['橘子汽水+4', '口碑+10', '明日内幕x3'],
            effect: {
              grantItems: [{ id: 'soda', qty: 4 }],
              rep: 10,
              conscience: 6,
              revealBoom: true,
              setFlags: { stone_poster: true, arc1_stage: 2 }
            }
          },
          optB: {
            label: '夸夸孩子塞两包干脆面致谢',
            sub: '结下更深情分，今日全店大卖',
            tags: ['今日售价+26%', '口碑+12', '良心+8'],
            effect: {
              todayBonus: 0.26,
              rep: 12,
              conscience: 8,
              setFlags: { stone_poster: true, arc1_stage: 2 }
            }
          }
        },
        {
          id: 'arc1_act3_good',
          day: 15,
          actNum: 3,
          totalActs: 4,
          badge: '回旋镖爆发 · 第3幕/4',
          title: '小石头父母返乡办厂定大单！',
          npc: '西装笔挺的小石头爸爸',
          avatarId: 'wholesaler',
          emotion: 'proud',
          condition: function (flags) { return !!flags.stone_helped; },
          desc: '“掌柜的！我们在广东攒够本回镇上办服装厂啦！娃天天念叨你请他吃辣条、免费帮打长途——全厂两百号人的年终福利，直接定点你家采购！”',
          optA: {
            label: '签下全厂福利定点采购合同',
            sub: '重磅回旋镖兑现！立收巨款+永久溢价',
            tags: ['资金+1800', '营业额+1800', '口碑+14', '永久售价+12%'],
            effect: {
              cash: 1800,
              revenue: 1800,
              rep: 14,
              conscience: 10,
              permBonus: 0.12,
              setFlags: { stone_factory_deal: true, arc1_stage: 3 }
            }
          },
          optB: {
            label: '让利一成另送全厂娃糖果',
            sub: '长线口碑拉爆，货架免费扩容',
            tags: ['资金+1200', '营业额+1200', '货架+12格', '口碑+18'],
            effect: {
              cash: 1200,
              revenue: 1200,
              bonusCap: 12,
              rep: 18,
              conscience: 16,
              permBonus: 0.08,
              setFlags: { stone_factory_deal: true, arc1_stage: 3 }
            }
          }
        },
        {
          id: 'arc1_act3_miss',
          day: 15,
          actNum: 3,
          totalActs: 4,
          badge: '错失伏笔 · 回旋镖侧影',
          title: '服装厂福利单签给了镇上超市',
          npc: '路过报信的王大爷',
          avatarId: 'grandpa',
          emotion: 'worried',
          condition: function (flags) { return flags.stone_helped === false; },
          desc: '“哎呀可惜喽！小石头爸妈从广东回来办大厂，刚把全厂两千块年终福利单签给镇上折扣超市了……”',
          optA: {
            label: '暗暗记下人情比小利更重',
            sub: '痛定思痛，打起精神管好自家柜台',
            tags: ['良心+4', '精力-5'],
            effect: { conscience: 4, energy: -5, setFlags: { arc1_stage: -2 } }
          },
          optB: {
            label: '多进两包热门货奋起直追',
            sub: '化遗憾为干劲',
            tags: ['干脆面+2', '口碑+2'],
            effect: { grantItems: [{ id: 'noodle', qty: 2 }], rep: 2, setFlags: { arc1_stage: -2 } }
          }
        },
        {
          id: 'arc1_act4',
          day: 23,
          actNum: 4,
          totalActs: 4,
          badge: '回旋镖圆满 · 终幕',
          title: '镇店之宝·七彩猫眼玻璃弹珠',
          npc: '穿着新棉袄的小石头',
          avatarId: 'stone',
          emotion: 'warm',
          condition: function (flags) { return !!flags.stone_factory_deal; },
          desc: '“叔叔，爸妈说今年再也不去远方打工啦！这颗我攒了三年的七彩猫眼大弹珠送你放收银台，祝咱小卖部红红火火一辈子！”',
          optA: {
            label: '放进玻璃柜正中当镇店之宝',
            sub: '暗线一圆满收官！冲刺除夕全品暴涨',
            tags: ['暗线1达成✓', '永久售价+10%', '良心+12', '精力+20'],
            effect: {
              permBonus: 0.10,
              conscience: 12,
              rep: 8,
              energy: 20,
              setFlags: { arc1_complete: true, arc1_stage: 4 }
            }
          },
          optB: {
            label: '回赠一台复古掌机作新年礼',
            sub: '大格局温情互动，口碑登顶',
            tags: ['暗线1达成✓', '口碑+16', '良心+18', '资金-120'],
            effect: {
              cash: -120,
              rep: 16,
              conscience: 18,
              permBonus: 0.08,
              setFlags: { arc1_complete: true, arc1_stage: 4 }
            }
          }
        }
      ]
    },
    {
      id: 'arc2_supermarket',
      name: '暗线二 · 迎战镇上折扣超市',
      shortName: '逆转折扣超市',
      acts: [
        {
          id: 'arc2_act1',
          day: 6,
          actNum: 1,
          totalActs: 4,
          badge: '商战暗线 · 第1幕/4',
          title: '红蓝传单塞满了村口门缝',
          npc: '镇上鸿运折扣超市马老板',
          avatarId: 'rival',
          emotion: 'scheming',
          desc: '镇上新开一家灯火通明的「鸿运折扣超市」，派小货车来村口发传单低价拉客，不少乡亲都坐三轮去镇上逛了！',
          optA: {
            label: '腾出角落搞免费代收快递+热茶',
            sub: '不拼低价拼服务与人情黏性',
            tags: ['资金-110', '精力-10', '口碑+10', '埋下破局伏笔'],
            effect: {
              cash: -110,
              energy: -10,
              rep: 10,
              conscience: 6,
              recipe: 'parcel_hub',
              setFlags: { supermarket_service: true, arc2_stage: 1 }
            }
          },
          optB: {
            label: '硬着头皮跟着贴出全场打折',
            sub: '贴本打价格战，暂时留住零星客流',
            tags: ['资金-150', '口碑+2', '埋下苦战线'],
            effect: {
              cash: -150,
              rep: 2,
              setFlags: { supermarket_service: false, supermarket_pricewar: true, arc2_stage: -1 }
            }
          }
        },
        {
          id: 'arc2_act2',
          day: 11,
          actNum: 2,
          totalActs: 4,
          badge: '商战暗线 · 第2幕/4',
          title: '货车司机老孙送来直采通道',
          npc: '常来取包裹的货车老孙',
          avatarId: 'wholesaler',
          emotion: 'happy',
          condition: function (flags) { return !!flags.supermarket_service; },
          desc: '“掌柜的，我跑长途总把包裹寄在你这儿，一分钱不收还帮照看！听说马老板卡你货源？我表哥在省城食品厂，以后顺路直接给你卸厂价鲜货！”',
          optA: {
            label: '签下省城直采顺风车渠道',
            sub: '彻底粉碎卡货围剿！货源鲜又便宜',
            tags: ['鲜度+20', '永久售价+8%', '获赠6件爆品'],
            effect: {
              fresh: 20,
              permBonus: 0.08,
              grantItems: [{ id: 'latiao', qty: 3 }, { id: 'cracker', qty: 3 }],
              setFlags: { supermarket_counter: true, arc2_stage: 2 }
            }
          },
          optB: {
            label: '加建村口冷鲜小库房',
            sub: '大幅扩容货架备战年货季',
            tags: ['货架+10格', '鲜度+18', '口碑+6'],
            effect: {
              bonusCap: 10,
              fresh: 18,
              rep: 6,
              setFlags: { supermarket_counter: true, arc2_stage: 2 }
            }
          }
        },
        {
          id: 'arc2_act3',
          day: 18,
          actNum: 3,
          totalActs: 4,
          badge: '商战翻盘 · 第3幕/4',
          title: '送货上门+童年情怀强势翻盘！',
          npc: '挤满柜台的村口老乡',
          avatarId: 'grandma',
          emotion: 'happy',
          condition: function (flags) { return !!flags.supermarket_counter || !!flags.supermarket_service; },
          desc: '折扣超市离村远还不送货，你推出「电话叫货半小时送到炕头 + 干脆面换卡墙 + 热茶代收」，全村男女老少重新挤爆你家小店！',
          optA: {
            label: '趁势办「怀旧童年集市日」',
            sub: '口碑与营业额双双引爆，彻底压倒对手',
            tags: ['资金+1150', '营业额+1150', '口碑+12', '精力-12'],
            effect: {
              cash: 1150,
              revenue: 1150,
              rep: 12,
              energy: -12,
              setFlags: { supermarket_win: true, arc2_stage: 3 }
            }
          },
          optB: {
            label: '给老街坊发「邻里回馈卡」',
            sub: '锁定冲刺除夕的长期溢价',
            tags: ['资金+650', '营业额+650', '永久售价+10%', '口碑+14'],
            effect: {
              cash: 650,
              revenue: 650,
              permBonus: 0.10,
              rep: 14,
              conscience: 8,
              setFlags: { supermarket_win: true, arc2_stage: 3 }
            }
          }
        },
        {
          id: 'arc2_act4',
          day: 22,
          actNum: 4,
          totalActs: 4,
          badge: '商战圆满 · 终幕',
          title: '马老板登门服软求联营',
          npc: '拱手作揖的马老板',
          avatarId: 'rival',
          emotion: 'warm',
          condition: function (flags) { return !!flags.supermarket_win; },
          desc: '“老弟我服了！大超市有大货架，可学不来你这满屋人情味！咱别互相拆台了，我把县城冷链物流共享给你，咱联营做十里八乡年货！”',
          optA: {
            label: '握手联营·你控股村口分销网',
            sub: '暗线二圆满收官！营收与阶位起飞',
            tags: ['暗线2达成✓', '资金+1500', '营业额+1500', '鲜度+20'],
            effect: {
              cash: 1500,
              revenue: 1500,
              fresh: 20,
              rep: 8,
              setFlags: { arc2_complete: true, arc2_stage: 4 }
            }
          },
          optB: {
            label: '只共享进货价·保持独立老招牌',
            sub: '暗线二圆满收官！永久降本提价',
            tags: ['暗线2达成✓', '永久售价+12%', '口碑+12', '资金+800'],
            effect: {
              cash: 800,
              revenue: 800,
              permBonus: 0.12,
              rep: 12,
              conscience: 8,
              setFlags: { arc2_complete: true, arc2_stage: 4 }
            }
          }
        }
      ]
    },
    {
      id: 'arc3_ledger',
      name: '暗线三 · 泛黄赊账本的温暖反转',
      shortName: '泛黄赊账本反转',
      acts: [
        {
          id: 'arc3_act1',
          day: 4,
          actNum: 1,
          totalActs: 3,
          badge: '温情暗线 · 第1幕/3',
          title: '泛黄蓝皮赊账本的第一页',
          npc: '冒雨买糖的孤寡刘奶奶',
          avatarId: 'grandma',
          emotion: 'worried',
          condition: function () { return true; },
          desc: '“闺女寄的汇款还没到，我头晕低血糖想买两块大白兔压压，兜里差十几块……能记账上不？”',
          optA: {
            label: '记上蓝皮本多塞半袋大白兔',
            sub: '嘱咐老人家保重身子，不急着还',
            tags: ['资金-45', '口碑+8', '良心+14', '赊账温情+1'],
            effect: {
              cash: -45,
              rep: 8,
              conscience: 14,
              ledgerKindness: 1,
              setFlags: { grandma_helped: true, arc3_stage: 1 }
            }
          },
          optB: {
            label: '贴出「小本生意概不赊账」',
            sub: '保住本金不留呆账',
            tags: ['守住流动金', '口碑-4', '良心-6'],
            effect: {
              rep: -4,
              conscience: -6,
              setFlags: { grandma_helped: false, arc3_stage: -1 }
            }
          }
        },
        {
          id: 'arc3_act2',
          day: 12,
          actNum: 2,
          totalActs: 3,
          badge: '温情暗线 · 第2幕/3',
          title: '真假赊账本·当场识破老赖',
          npc: '叼着牙签的二赖子',
          avatarId: 'scammer',
          emotion: 'scheming',
          condition: function () { return true; },
          desc: '“掌柜的！村委让我先赊一台复古掌机和三盒摔炮，写老支书账上，明儿给你结！”',
          optA: {
            label: '翻出蓝皮本核对老支书笔迹识破',
            sub: '只赊给厚道人，绝不惯着滑头老赖！',
            tags: ['保住本金', '口碑+9', '解锁识人秘方'],
            effect: {
              rep: 9,
              conscience: 6,
              recipe: 'credit_eye',
              setFlags: { scammer_caught: true, arc3_stage: 2 }
            }
          },
          optB: {
            label: '碍于面子没核实直接赊给他',
            sub: '被骗走一笔货款吃了大亏',
            tags: ['资金-240', '口碑-5', '坏账教训'],
            effect: {
              cash: -240,
              rep: -5,
              setFlags: { scammer_caught: false, arc3_stage: -2 }
            }
          }
        },
        {
          id: 'arc3_act3_warm',
          day: 25,
          actNum: 3,
          totalActs: 3,
          badge: '除夕大反转 · 终幕',
          title: '大雪除夕夜·乡亲排长队还账送年货！',
          npc: '提着腊肉冻梨的刘奶奶与老乡们',
          avatarId: 'grandma',
          emotion: 'warm',
          condition: function (flags, st) {
            var kindness = (st && st.ledgerKindness) ? st.ledgerKindness : 0;
            var goodCredits = (st && st.goodCreditsRepaid) ? st.goodCreditsRepaid : 0;
            return !!flags.grandma_helped || kindness >= 2 || goodCredits >= 2;
          },
          desc: '除夕傍晚雪花纷飞，你本以为那本泛黄赊账本要成呆账，推开门却傻了眼——刘奶奶、王大爷、受过你接济的十来户乡亲提着腊肉、冻梨、年糕排成长队，把欠款双倍塞进你手里，笑着放起鞭炮！',
          optA: {
            label: '红着眼眶收下心意·撕掉旧账页',
            sub: '暗线三温暖爆发！巨额回款+满格口碑',
            tags: ['暗线3达成✓', '资金+2200', '营业额+2200', '口碑+18', '良心+18'],
            effect: {
              cash: 2200,
              revenue: 2200,
              rep: 18,
              conscience: 18,
              setFlags: { arc3_complete: true, arc3_stage: 3 }
            }
          },
          optB: {
            label: '把泛黄账本装框留念·请大伙吃糖',
            sub: '暗线三温暖爆发！人情与口碑双封神',
            tags: ['暗线3达成✓', '资金+1650', '营业额+1650', '良心+22', '口碑+22'],
            effect: {
              cash: 1650,
              revenue: 1650,
              rep: 22,
              conscience: 22,
              setFlags: { arc3_complete: true, arc3_stage: 3 }
            }
          }
        },
        {
          id: 'arc3_act3_cold',
          day: 25,
          actNum: 3,
          totalActs: 3,
          badge: '除夕侧影 · 账本尾声',
          title: '除夕夜清冷干净的空白账本',
          npc: '独自算账的自己',
          avatarId: 'grandpa',
          emotion: 'worried',
          condition: function (flags, st) {
            var kindness = (st && st.ledgerKindness) ? st.ledgerKindness : 0;
            var goodCredits = (st && st.goodCreditsRepaid) ? st.goodCreditsRepaid : 0;
            return !flags.grandma_helped && kindness < 2 && goodCredits < 2;
          },
          desc: '翻开抽屉里的蓝皮赊账本，一页字也没写。账目清清爽爽没有坏账，窗外鞭炮阵阵，却总觉得少了点老街坊登门拜年的热乎劲儿。',
          optA: {
            label: '抓把糖分给门外放炮的娃',
            sub: '留下一丝新年暖意',
            tags: ['口碑+4', '良心+4'],
            effect: { rep: 4, conscience: 4, setFlags: { arc3_complete: false, arc3_stage: -3 } }
          },
          optB: {
            label: '打起算盘专心核对年底结余',
            sub: '盘清最后一笔营收准备封账',
            tags: ['资金+260', '营业额+260'],
            effect: { cash: 260, revenue: 260, setFlags: { arc3_complete: false, arc3_stage: -3 } }
          }
        }
      ]
    }
  ];

  function getStoryActForDay(dayNum, flags, state) {
    for (var i = 0; i < STORY_ARCS.length; i++) {
      var arc = STORY_ARCS[i];
      for (var j = 0; j < arc.acts.length; j++) {
        var act = arc.acts[j];
        if (act.day !== dayNum) continue;
        if (flags && flags['done_' + act.id]) continue;
        if (!act.condition || act.condition(flags || {}, state || {})) {
          return { arc: arc, act: act };
        }
      }
    }
    return null;
  }

  AIGCUtils.StoryData = {
    STORY_ARCS: STORY_ARCS,
    getStoryActForDay: getStoryActForDay
  };
})();
