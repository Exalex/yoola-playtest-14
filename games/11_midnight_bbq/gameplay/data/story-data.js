(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  AIGCUtils.Data = AIGCUtils.Data || {};

  // ── 3条跨天回旋镖深度暗线（共12个剧情节点，完全由 storyFlags 真实状态机驱动） ──
  // 暗线1【失意中年建筑包工头老郑】：Day 3 → Day 8 → Day 13（地痞砸场回旋镖+百人团餐）→ Day 21
  // 暗线2【网红音乐博主阿弦】：Day 7 → Day 11 → Day 16（百万播放排队潮考验出品）→ Day 22
  // 暗线3【熬夜伤身与徒弟小川】：Day 6 → Day 12 → Day 18（徒弟分红/单干格局抉择）→ Day 23

  var STORY_ARCS = [
    {
      arcId: 'zheng',
      arcName: '暗线一 · 失意包工头老郑',
      summaryGood: '寒夜两串免费烤腰子，换来地痞砸场时工地兄弟镇场与百人宵夜团餐大单。',
      summaryCold: '当年按规矩划清界限，后来地痞上门只能独自破财消灾，少了一帮过命交情。'
    },
    {
      arcId: 'axian',
      arcName: '暗线二 · 深夜民谣博主阿弦',
      summaryGood: '一盘蒜蓉生蚝结下烟火缘，百万播放引爆排队潮仍稳住现烤出品，终获音乐节联名。',
      summaryCold: '错过深夜吉他声的奇缘，或是爆红后品控失守，烟火口碑险些反噬。'
    },
    {
      arcId: 'xiaochuan',
      arcName: '暗线三 · 熬夜透支与徒弟小川',
      summaryGood: '倾囊相授又大方给干股，师徒联手合伙把一家炭火小摊做成全城连锁传奇。',
      summaryCold: '咬牙独自硬扛或与徒弟反目单干，终局面对同行价格战只能孤军奋战。'
    }
  ];

  // 12个跨天剧情节点（支持按 storyFlags 动态生成正文与选项）
  var STORY_NODES = [
    // ═══ 暗线1：包工头老郑（4幕） ═══════════════════════════════════════════
    {
      id: 'zheng_act1',
      arcId: 'zheng',
      act: 1,
      day: 3,
      speaker: '包工头老郑',
      role: '灰头土脸的工地汉子',
      mood: 'sad',
      title: '【深夜众生相】角落里独饮的包工头',
      getBody: function () {
        return '凌晨一点，穿安全鞋的中年汉子独自守着两瓶啤酒发呆。一聊才知他叫老郑，垫资干活被甲方拖欠半年工程款，发不出工友工资不敢回家，口袋里只够点两串最便宜的素菜。';
      },
      getChoices: function () {
        return [
          {
            label: '免费加烤两串大腰子，坐下陪他碰杯打气',
            preview: '成本-45 / 良心+12 / 埋下过命人情',
            fx: { money: -45, stamina: -6, rep: 8, conscience: 12 },
            setFlags: { zhengHelped: true, zhengBond: 1 }
          },
          {
            label: '生意难做按单收钱，客气劝他早点回家',
            preview: '稳收+24 / 省精力 / 错失人情线',
            fx: { money: 24, rep: 0, conscience: -3 },
            setFlags: { zhengHelped: false, zhengBond: 0 }
          }
        ];
      }
    },
    {
      id: 'zheng_act2',
      arcId: 'zheng',
      act: 2,
      day: 8,
      speaker: '包工头老郑',
      role: '工地项目领队',
      mood: 'determined',
      title: '【暗线递进】老郑带着工友再登门',
      getBody: function (flags) {
        if (flags.zhengHelped) {
          return '老郑笑呵呵带了五个工友来捧场，把上次欠的人情记在心上：「兄弟，新接了个抢工期市政活，这周先记账还是现结？等结算了绝亏不了你！」';
        }
        return '老郑路过摊口顺手买了两把羊肉串打包，神色匆匆：「忙完手头这批工程款再说，这年头谁都不容易。」';
      },
      getChoices: function (flags) {
        if (flags.zhengHelped) {
          return [
            {
              label: '豪气送一打冰啤，告诉他「先吃饱再谈账」',
              preview: '垫付-90 / 口碑+10 / 老郑深交↑↑',
              fx: { money: -90, rep: 10, conscience: 10 },
              setFlags: { zhengDeepTrust: true, zhengBond: 2 }
            },
            {
              label: '亲兄弟明算账，打九折现结落袋为安',
              preview: '现收+260 / 口碑+5 / 稳健往来',
              fx: { money: 260, rep: 5, conscience: 3 },
              setFlags: { zhengDeepTrust: false, zhengBond: 1 }
            }
          ];
        }
        return [
          {
            label: '多送他一串烤韭菜套套近乎',
            preview: '小支出 / 缓和关系',
            fx: { money: 68, rep: 3, conscience: 2 },
            setFlags: { zhengBond: 1 }
          },
          {
            label: '按标价打包送客继续忙活',
            preview: '稳收+85 / 保持路人关系',
            fx: { money: 85 },
            setFlags: { zhengBond: 0 }
          }
        ];
      }
    },
    {
      id: 'zheng_act3',
      arcId: 'zheng',
      act: 3,
      day: 13,
      speaker: '地痞刀疤强 / 老郑',
      role: '回旋镖高燃名场面',
      mood: 'excited',
      title: '【因果回旋镖】地痞砸场与工地庆功团！',
      getBody: function (flags) {
        if (flags.zhengHelped) {
          return '三个地痞一脚踹翻塑料凳要收六百块「卫生保护费」！千钧一发之际，二十多个戴安全帽的汉子推门高喊——正是刚结清工程款来庆功的老郑！老郑一把按住刀疤强肩膀：「这摊主是我落难时给热腰子吃的大哥，你们动一下试试？」地痞抱头鼠窜，老郑当场拍板签下工地百人宵夜团餐！';
        }
        return '三个地痞借着酒劲踢翻炭灰桶，开口索要六百块「片区保护费」，周围摊主都不敢出头。你孤立无援，只能硬着头皮自行应对。';
      },
      getChoices: function (flags) {
        if (flags.zhengHelped) {
          return [
            {
              label: '满炉炭火全开，给工地兄弟烤最横的庆功宴！',
              preview: '回旋镖大爆！资金+1280 / 口碑+16 / 团餐到手',
              fx: { money: 1280, rep: 16, stamina: -10, conscience: 8 },
              setFlags: { zhengBoomerangWin: true, zhengBond: 3 }
            },
            {
              label: '与老郑定下长期工地夜宵直供协议',
              preview: '资金+980 / 每日稳健加成 / 良心+10',
              fx: { money: 980, rep: 14, conscience: 10, passiveBonus: 120 },
              setFlags: { zhengBoomerangWin: true, zhengBond: 3 }
            }
          ];
        }
        return [
          {
            label: '破财免灾掏钱息事宁人保住摊子',
            preview: '资金-560 / 口碑-6 / 憋屈止损',
            fx: { money: -560, rep: -6, stamina: -8 },
            setFlags: { zhengBoomerangWin: false }
          },
          {
            label: '当众录像报警死磕到底',
            preview: '资金-180 / 精力-16 / 口碑+4',
            fx: { money: -180, stamina: -16, rep: 4, conscience: 6 },
            setFlags: { zhengBoomerangWin: false }
          }
        ];
      }
    },
    {
      id: 'zheng_act4',
      arcId: 'zheng',
      act: 4,
      day: 21,
      speaker: '包工头老郑',
      role: '市政工程承包商',
      mood: 'happy',
      title: '【暗线终章】老郑回馈冷链大礼',
      getBody: function (flags) {
        if (flags.zhengBoomerangWin) {
          return '老郑开着崭新皮卡停在店门口，递过一把冷链货柜钥匙：「兄弟，工地二期全款到账！我帮你谈下屠宰场直供价，还给你赞助台商用急冻冰柜，咱干到全城第一！」';
        }
        return '老郑在街对面买了栋商铺准备做建材店，路过你摊前点点头：「听说你生意做得不错，以后有机会再合作。」';
      },
      getChoices: function (flags) {
        if (flags.zhengBoomerangWin) {
          return [
            {
              label: '谢过老哥厚礼，立下老郑专属永久贵宾桌',
              preview: '资金+1100 / 鲜度拉满 / 口碑+12',
              fx: { money: 1100, freshness: 25, rep: 12, conscience: 8 },
              setFlags: { zhengArcComplete: true }
            },
            {
              label: '婉拒白拿，用未来团餐抵扣冰柜款',
              preview: '资金+750 / 鲜度拉满 / 良心+14',
              fx: { money: 750, freshness: 25, rep: 15, conscience: 14 },
              setFlags: { zhengArcComplete: true }
            }
          ];
        }
        return [
          {
            label: '笑着举杯祝福老郑生意兴隆',
            preview: '口碑+4 / 保持体面',
            fx: { rep: 4, money: 120 },
            setFlags: { zhengArcComplete: false }
          }
        ];
      }
    },

    // ═══ 暗线2：网红音乐博主阿弦（4幕） ═══════════════════════════════════════
    {
      id: 'axian_act1',
      arcId: 'axian',
      act: 1,
      day: 7,
      speaker: '吉他青年阿弦',
      role: '街头民谣音乐博主',
      mood: 'happy',
      title: '【深夜众生相】炭火旁的即兴吉他声',
      getBody: function () {
        return '背着旧吉他的年轻人阿弦刚被商业广场保安劝离，抱着琴站在你炭炉旁暖手，顺手拨了一段《深夜烟火》，把两桌食客听得连连叫好。他摸摸空肚子不好意思地笑。';
      },
      getChoices: function () {
        return [
          {
            label: '请他吃半打蒜蓉烤生蚝，邀他常来摊前弹唱',
            preview: '成本-68 / 口碑+10 / 结识潜力博主',
            fx: { money: -68, rep: 10, conscience: 8 },
            setFlags: { axianHosted: true, axianBond: 1 }
          },
          {
            label: '怕太热闹引来投诉，委婉请他去别处唱',
            preview: '省事无耗 / 错过流量奇缘',
            fx: { stamina: 4, rep: -2 },
            setFlags: { axianHosted: false, axianBond: 0 }
          }
        ];
      }
    },
    {
      id: 'axian_act2',
      arcId: 'axian',
      act: 2,
      day: 11,
      speaker: '音乐博主阿弦',
      role: '上升期短视频创作者',
      mood: 'excited',
      title: '【暗线递进】镜头对准滋滋冒油的烤架',
      getBody: function (flags) {
        if (flags.axianHosted) {
          return '阿弦带着补光灯回来：「老板，上次在你这儿唱的那条片段涨了八万赞！粉丝都在问烤生蚝在哪家！今晚能拍一段你现穿鲜羊肉、炭火撒孜然的特写不？」';
        }
        return '刷同城热榜时，你看见上次那个背吉他的阿弦在隔壁夜市弹唱火了，评论区刷满「好想吃那家烧烤」。';
      },
      getChoices: function (flags) {
        if (flags.axianHosted) {
          return [
            {
              label: '大大方方亮出后厨现穿鲜肉与黄金烤技',
              preview: '口碑+12 / 鲜度需够 / 蓄力百万爆款',
              fx: { rep: 12, stamina: -8, conscience: 6, money: 220 },
              setFlags: { axianFilmed: true, axianBond: 2 }
            },
            {
              label: '低调只让拍炭火特写，怕突然爆单忙不过来',
              preview: '稳收+150 / 口碑+5 / 流量温和',
              fx: { rep: 5, money: 150 },
              setFlags: { axianFilmed: false, axianBond: 1 }
            }
          ];
        }
        return [
          {
            label: '专心练好自己的火候，酒香不怕巷子深',
            preview: '精力+6 / 稳扎稳打',
            fx: { stamina: 6, rep: 3 },
            setFlags: { axianFilmed: false }
          }
        ];
      }
    },
    {
      id: 'axian_act3',
      arcId: 'axian',
      act: 3,
      day: 16,
      speaker: '排队长龙 & 阿弦',
      role: '回旋镖流量大考',
      mood: 'excited',
      title: '【因果回旋镖】百万播放引爆全城排队潮！',
      getBody: function (flags) {
        if (flags.axianHosted && flags.axianFilmed) {
          return '爆了！！阿弦那条《凌晨两点，这盘蒜蓉生蚝治好了我的精神内耗》冲破 180 万播放！刚出摊巷口就排起八十米长龙！但这恰是网红店最致命的生死坎：你是赶工偷减火候赚快钱，还是限号死守现烤出品？';
        }
        if (flags.axianHosted) {
          return '阿弦那条炭火弹唱视频小火了一把，今晚摊前比平时多出一倍年轻食客打卡，你迎来了一波稳健客流红利！';
        }
        return '今晚同城热搜被隔壁街的网红烧烤占满，你这边客流被分走两成，只能靠老街坊和扎实回头客苦撑。';
      },
      getChoices: function (flags) {
        if (flags.axianHosted && flags.axianFilmed) {
          return [
            {
              label: '坚持限号现烤+给排队食客免费派冰酸梅汤',
              preview: '资金+1350 / 口碑+20 / 良心+12 / 彻底封神',
              fx: { money: 1350, rep: 20, conscience: 12, stamina: -14 },
              setFlags: { axianViralSuccess: true, axianBond: 3 }
            },
            {
              label: '提前预烤半成品猛冲翻台率狂收账',
              preview: '资金+1850 / 口碑-14 / 差评反噬警告',
              fx: { money: 1850, rep: -14, conscience: -12, stamina: -8 },
              setFlags: { axianViralSuccess: false, axianBond: 1 }
            }
          ];
        }
        if (flags.axianHosted) {
          return [
            {
              label: '认真烤好每一串新客订单留住回头率',
              preview: '资金+640 / 口碑+10 / 精力-8',
              fx: { money: 640, rep: 10, stamina: -8 },
              setFlags: { axianViralSuccess: true, axianBond: 2 }
            }
          ];
        }
        return [
          {
            label: '给老街坊送份拍黄瓜稳住基本盘',
            preview: '资金+180 / 口碑+6',
            fx: { money: 180, rep: 6, conscience: 4 },
            setFlags: { axianViralSuccess: false }
          }
        ];
      }
    },
    {
      id: 'axian_act4',
      arcId: 'axian',
      act: 4,
      day: 22,
      speaker: '音乐博主阿弦',
      role: '城市音乐节特邀嘉宾',
      mood: 'happy',
      title: '【暗线终章】深夜音乐节「烟火联名摊」',
      getBody: function (flags) {
        if (flags.axianViralSuccess) {
          return '阿弦拿着金色邀请函冲进店里：「哥！市里办秋夜草地音乐节，主办方特批我带一家心头好夜宵摊做主舞台联名！整座城都在等咱们的蒜蓉生蚝和炭烤羊肉！」';
        }
        return '城市草地音乐节开幕，满屏都是别人家的网红联名摊，你守着炭火静静翻着串，盘算着如何把老客留得更久。';
      },
      getChoices: function (flags) {
        if (flags.axianViralSuccess) {
          return [
            {
              label: '扛起炭炉奔赴主舞台，唱响「烟火一哥」名号！',
              preview: '资金+1580 / 口碑+16 / 解锁灵魂秘方',
              fx: { money: 1580, rep: 16, stamina: -10, conscience: 8, unlockRecipe: 'soul_oyster' },
              setFlags: { axianArcComplete: true }
            }
          ];
        }
        return [
          {
            label: '推出「深夜听歌免冰啤」活动自造烟火氛围',
            preview: '资金+420 / 口碑+6',
            fx: { money: 420, rep: 6, stamina: -6 },
            setFlags: { axianArcComplete: false }
          }
        ];
      }
    },

    // ═══ 暗线3：熬夜伤身与徒弟小川（4幕） ═══════════════════════════════════
    {
      id: 'xiaochuan_act1',
      arcId: 'xiaochuan',
      act: 1,
      day: 6,
      speaker: '农村小伙小川',
      role: '想学手艺的年轻人',
      mood: 'nervous',
      title: '【深夜众生相】凌晨四点的眩晕与敲门学徒',
      getBody: function () {
        return '连续通宵到凌晨四点，你站起来收炭盆时眼前猛地一黑、耳鸣不止。正扶着桌沿喘气，一个叫小川的憨厚小伙推车过来帮忙：「叔，我看你太熬人了！管顿宵夜教我烤串行吗，重活脏活我全干！」';
      },
      getChoices: function () {
        return [
          {
            label: '收下小川当徒弟，管饭给津贴一起扛夜班',
            preview: '资金-100 / 精力+18 / 开启师徒线',
            fx: { money: -100, stamina: 18, conscience: 8, rep: 4 },
            setFlags: { tookApprentice: true, chuanBond: 1 }
          },
          {
            label: '怕教会徒弟饿死师傅，自己咬牙继续硬扛',
            preview: '省津贴 / 精力-14 / 孤胆独行',
            fx: { stamina: -14, money: 80 },
            setFlags: { tookApprentice: false, chuanBond: 0 }
          }
        ];
      }
    },
    {
      id: 'xiaochuan_act2',
      arcId: 'xiaochuan',
      act: 2,
      day: 12,
      speaker: '徒弟小川',
      role: '烤串学徒',
      mood: 'determined',
      title: '【暗线递进】半夜偷记秘制撒料配比',
      getBody: function (flags) {
        if (flags.tookApprentice) {
          return '你起夜拿水，撞见小川打着手电在记你秘制干碟和刷油的温度笔记。小川吓得一哆嗦：「师父对不起！我只是怕自己记性笨，烤不出您那股滋滋冒油的香劲……」';
        }
        return '又是一个凌晨四点，你独自顶着黑眼圈穿完最后两盆羊肉，手腕酸得发抖。医生朋友发微信警告你：再不找帮手分担，迟早要躺进急诊室。';
      },
      getChoices: function (flags) {
        if (flags.tookApprentice) {
          return [
            {
              label: '拍拍他肩膀倾囊相授，手把手教控温秘诀',
              preview: '精力+12 / 良心+12 / 师徒同心↑↑',
              fx: { stamina: 12, conscience: 12, rep: 6 },
              setFlags: { chuanTaughtAll: true, chuanBond: 2 }
            },
            {
              label: '严厉训斥并把核心撒料锁进柜子留一手',
              preview: '防泄密 / 小川寒心 / 师徒裂痕',
              fx: { stamina: -4, conscience: -6 },
              setFlags: { chuanTaughtAll: false, chuanBond: 0 }
            }
          ];
        }
        return [
          {
            label: '花钱去诊所挂瓶营养液缓口气',
            preview: '资金-140 / 精力+22',
            fx: { money: -140, stamina: 22 },
            setFlags: { chuanTaughtAll: false }
          },
          {
            label: '灌两罐冰美式硬顶到底',
            preview: '精力-10 / 省钱伤身',
            fx: { stamina: -10, money: 90 },
            setFlags: { chuanTaughtAll: false }
          }
        ];
      }
    },
    {
      id: 'xiaochuan_act3',
      arcId: 'xiaochuan',
      act: 3,
      day: 18,
      speaker: '徒弟小川',
      role: '出师烤串骨干',
      mood: 'worried',
      title: '【因果回旋镖】徒弟摊牌：分红合伙还是自立门户？',
      getBody: function (flags) {
        if (flags.tookApprentice) {
          return flags.chuanTaughtAll
            ? '一手带大的小川如今翻串控火炉火纯青。打烊后他郑重端茶开口：「师父，家里催我成家立业，隔壁商圈有个空铺我想接。要是您愿意带我一起做分店分干股，我一辈子跟着您干；不行我就只能自己出去闯闯。」'
            : '小川把围裙叠得整整齐齐放在案板上：「师父，我在这儿干了半个多月，核心配方您一直防着我。我攒了点本钱，打算去街尾自己支个烤炉单干了。」';
        }
        return '连轴转十八个通宵，你终于在翻串时剧烈晕眩差点栽倒在炭炉边，被好心邻摊送去卫生院挂了一夜水，不得不重新审视单打独斗的极限。';
      },
      getChoices: function (flags) {
        if (flags.tookApprentice) {
          return [
            {
              label: '拿出20%分店干股，师徒联手合伙开连锁！',
              preview: '资金-300 / 精力+24 / 合伙共赢线开启！',
              fx: { money: -300, stamina: 24, rep: 14, conscience: 14 },
              setFlags: { chuanPartner: true, chuanRival: false, chuanBond: 3 }
            },
            {
              label: '分钱免谈！当场散伙各走各的独木桥',
              preview: '保住当前资金 / 小川成对手 / 精力-12',
              fx: { stamina: -12, rep: -6, conscience: -8 },
              setFlags: { chuanPartner: false, chuanRival: true, chuanBond: 0 }
            }
          ];
        }
        return [
          {
            label: '缴清急诊费休整半夜，雇高薪临工帮衬',
            preview: '资金-360 / 精力+26 / 稳住身体',
            fx: { money: -360, stamina: 26, rep: 2 },
            setFlags: { chuanPartner: false, chuanRival: false }
          }
        ];
      }
    },
    {
      id: 'xiaochuan_act4',
      arcId: 'xiaochuan',
      act: 4,
      day: 23,
      speaker: '合伙人小川',
      role: '分店掌柜 / 同行对手',
      mood: 'excited',
      title: '【暗线终章】终局前夕的师徒回旋镖',
      getBody: function (flags) {
        if (flags.chuanPartner) {
          return '小川带着分店团队连夜赶来增援，把备货、穿串、冰啤冷链打理得井井有条，还上缴首周分店盈利分红：「师父您歇着掌主火就行，咱们师徒牌子已经打响半座城！」';
        }
        if (flags.chuanRival) {
          return '小川在街尾支起一模一样风格的烧烤摊，打着「老字号真传」招牌降价抢走不少老客。你独自守在炭炉前烟熏火燎，心里五味杂陈。';
        }
        return '临近第25夜冲刺，你凭着铁人般的毅力独自撑到了现在，虽然筋疲力尽，但每一串的味道都牢牢攥在自己手里。';
      },
      getChoices: function (flags) {
        if (flags.chuanPartner) {
          return [
            {
              label: '师徒击掌立誓：做全城最有温度的烟火连锁！',
              preview: '资金+1450 / 精力+20 / 口碑+16 / 圆满共赢',
              fx: { money: 1450, stamina: 20, rep: 16, conscience: 10 },
              setFlags: { chuanArcComplete: true }
            }
          ];
        }
        if (flags.chuanRival) {
          return [
            {
              label: '升级秘制羊肉串与炭烤大腰子正面硬拼手艺',
              preview: '资金+360 / 精力-14 / 口碑+6',
              fx: { money: 360, stamina: -14, rep: 6 },
              setFlags: { chuanArcComplete: false }
            }
          ];
        }
        return [
          {
            label: '咬牙稳住节奏迎接最后两夜巅峰冲刺',
            preview: '资金+380 / 口碑+6',
            fx: { money: 380, rep: 6, stamina: -6 },
            setFlags: { chuanArcComplete: false }
          }
        ];
      }
    }
  ];

  AIGCUtils.Data.STORY_ARCS = STORY_ARCS;
  AIGCUtils.Data.STORY_NODES = STORY_NODES;
})();
