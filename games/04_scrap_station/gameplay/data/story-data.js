(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 3 条跨天回旋镖暗线元信息（供图鉴追踪 & 结局战报因果回顾）
  var ARC_META = [
    {
      id: 'arc_master',
      name: '暗线一 · 老厂退休机电师',
      character: '郑师傅',
      portrait: 'master'
    },
    {
      id: 'arc_rival',
      name: '暗线二 · 黑心同行掺假压价',
      character: '刀疤强',
      portrait: 'rival'
    },
    {
      id: 'arc_heirloom',
      name: '暗线三 · 拆迁老宅传家旧匣',
      character: '林阿婆',
      portrait: 'granny'
    }
  ];

  // 12 个跨天回旋镖剧情节点（3 条暗线 × 4 幕，真实由 storyFlags 状态机驱动前后因果）
  var STORY_NODES = [
    // ================= 暗线 1：老厂退休机电师 · 郑师傅 =================
    {
      id: 'master_act1',
      arcId: 'arc_master',
      act: 1,
      day: 4,
      badge: '跨天暗线 · 老厂机电师 (1/4)',
      title: '退休郑师傅搬运旧机床',
      speaker: '退休机电师 郑师傅',
      portrait: 'master',
      mood: 'worried',
      getBody: function () {
        return '老国营机电厂退休的郑师傅搬家清理阳台，一台沉甸甸的老台钻和几箱旧工具有心无力。他腰腿不好，怯生生问你愿不愿意顺手帮着扛下楼。';
      },
      getChoices: function () {
        return [
          {
            label: '二话不说免费帮搬，坚决拒收工费',
            tags: ['精力↓', '口碑↑', '良心↑', '埋下人情'],
            effects: { energy: -14, rep: 8, conscience: 10, setFlags: { master_helped: true } },
            outcome: '你满头大汗把旧机床稳稳搬上车，死活不收劳务费。郑师傅眼里满是赞许，递给你一张写着电话的纸条：“小伙子厚道，往后有门道我教你！”'
          },
          {
            label: '按行规收足两百银元搬运费再搭把手',
            tags: ['资金↑', '精力↓', '公事公办'],
            effects: { funds: 200, energy: -10, setFlags: { master_helped: false } },
            outcome: '郑师傅痛快付清工费连声道谢，客客气气握了握手，各自忙活去了。'
          }
        ];
      }
    },
    {
      id: 'master_act2',
      arcId: 'arc_master',
      act: 2,
      day: 11,
      badge: '回旋镖触发 · 老厂机电师 (2/4)',
      title: '郑师傅拎工具箱登门授艺',
      speaker: '退休机电师 郑师傅',
      portrait: 'master',
      mood: 'happy',
      getBody: function (flags) {
        if (flags.master_helped) {
          return '【第4天伏笔应验！】郑师傅特地拎着强磁铁、锉刀和老卡尺找上门来：“那天你帮我搬机床一分不收，今天我教你辨特种铍青铜、挑加厚紫铜空调管的绝活，再送你一块样品！”';
        }
        return '郑师傅路过你的废品站歇脚，见你正对着一堆杂合金犯难，随口提点了几句，问你愿不愿意掏点拜师茶钱学两招真功夫。';
      },
      getChoices: function (flags) {
        if (flags.master_helped) {
          return [
            {
              label: '虚心泡茶请教，记下全套合金与拆机诀窍',
              tags: ['防骗↑↑', '拆机溢价+', '赠特种样品'],
              effects: { fraudSense: 30, rep: 8, funds: 450, unlockTrick: 'nameplate_alloy', setFlags: { master_taught: true } },
              outcome: '郑师傅倾囊相授！你防骗眼力暴涨 +30%，拆解旧空调与老电机暴利加成永久激活，还获赠一块高价特种铜样！'
            }
          ];
        }
        return [
          {
            label: '奉上四百银元束脩，诚恳请郑师傅指点',
            tags: ['资金↓', '防骗↑', '亡羊补牢'],
            effects: { funds: -400, fraudSense: 20, rep: 4, unlockTrick: 'nameplate_alloy', setFlags: { master_taught: true } },
            outcome: '郑师傅收了茶礼，耐心教你认清了铜包铝与老厂铭牌合金，总算补上了这门硬功夫！'
          },
          {
            label: '客气道谢，自己慢慢摸索行道',
            tags: ['省钱', '错过绝技'],
            effects: { fraudSense: 4, setFlags: { master_taught: false } },
            outcome: '郑师傅点点头离去了，你继续靠自己实战攒经验。'
          }
        ];
      }
    },
    {
      id: 'master_act3',
      arcId: 'arc_master',
      act: 3,
      day: 17,
      badge: '回旋镖触发 · 老厂机电师 (3/4)',
      title: '老机电厂核心车间拆迁包场',
      speaker: '退休机电师 郑师傅',
      portrait: 'master',
      mood: 'proud',
      getBody: function (flags) {
        if (flags.master_taught) {
          return '【师徒联手！】老机械厂整体技改拆迁，核心车间有一批高纯无氧铜母线和特种合金轴瓦要公开竞标！郑师傅提前把精确含铜量算得一清二楚，力荐你果断出手！';
        }
        return '老机械厂核心车间拆迁招标，几家大站都在抢这批旧设备，但里头铁铜混杂，外行根本估不准真实铜量。';
      },
      getChoices: function (flags) {
        if (flags.master_taught) {
          return [
            {
              label: '凭郑师傅精准测算底价，果断拿下核心包场',
              tags: ['巨额入账↑↑', '紫铜+5', '口碑↑↑'],
              effects: { funds: 1850, rep: 14, stockAdd: { id: 'copper', qty: 5 }, energy: -14, setFlags: { master_resolved: true } },
              outcome: '一拆机果然全是加厚无氧铜母排！同行个个看呆，你这一战直接轰动全城回收圈！'
            }
          ];
        }
        return [
          {
            label: '硬着头皮加价盲拍，拼一把运气',
            tags: ['资金波动', '精力↓'],
            effects: { funds: 420, energy: -16, rep: 4, setFlags: { master_resolved: false } },
            outcome: '因拿不准合金配比报价保守，虽小赚四百多银元，却把最肥的一块特种铜料让别人抢走了。'
          },
          {
            label: '没底气不盲冲，稳守自家门市',
            tags: ['精力↑', '零风险'],
            effects: { energy: 10, setFlags: { master_resolved: false } },
            outcome: '你按兵不动保住资金，暗叹早知当初真该把郑师傅的绝活学到手。'
          }
        ];
      }
    },
    {
      id: 'master_act4',
      arcId: 'arc_master',
      act: 4,
      day: 22,
      badge: '暗线终章 · 老厂机电师 (4/4)',
      title: '工业区老厂联名定点委托',
      speaker: '退休机电师 郑师傅',
      portrait: 'master',
      mood: 'proud',
      getBody: function (flags) {
        if (flags.master_resolved) {
          return '【人情终成大业！】郑师傅联合三位老厂设备科长上门，把整个工业片区未来一年的废铜废电机定点回收协议直接签给了你：“当年帮扛一台旧台钻，换来今天一条大财路！”';
        }
        return '工业片区重新筛选定点废品站，郑师傅听说你一直踏实干活，还是顺嘴替你美言了两句，争取到一笔散单。';
      },
      getChoices: function (flags) {
        if (flags.master_resolved) {
          return [
            {
              label: '郑重签约，敬郑师傅一杯感恩茶',
              tags: ['资金↑↑', '口碑↑↑', '良心↑', '暗线圆满'],
              effects: { funds: 2400, rep: 15, conscience: 10, setFlags: { master_legacy: true } },
              outcome: '工业片区定点铜料通道彻底打通！全城同行都传颂你与郑师傅的知遇佳话！'
            }
          ];
        }
        return [
          {
            label: '接下片区散单，认真履约',
            tags: ['资金↑', '口碑↑'],
            effects: { funds: 680, rep: 6, setFlags: { master_legacy: false } },
            outcome: '凭着踏实服务稳稳赚下六百八银元，也算在工业区站稳了脚跟。'
          }
        ];
      }
    },

    // ================= 暗线 2：黑心同行掺假压价 · 刀疤强 =================
    {
      id: 'rival_act1',
      arcId: 'arc_rival',
      act: 1,
      day: 6,
      badge: '跨天暗线 · 黑心同行 (1/4)',
      title: '刀疤强登门拉拢“压价水秤”',
      speaker: '隔壁站老板 刀疤强',
      portrait: 'rival',
      mood: 'scheming',
      getBody: function () {
        return '片区老牌站老板“刀疤强”晃着大金链进院，皮笑肉不笑地递烟：“咱俩联手把街坊紫铜收价压低三成、电子秤暗调两成水份，多出来的利润平分，干不干？”';
      },
      getChoices: function () {
        return [
        {
          label: '当场硬气拒绝：“我的秤一两不短！”',
          tags: ['口碑↑↑', '良心↑↑', '结下梁子'],
          effects: { rep: 10, conscience: 12, setFlags: { rival_refused: true, rival_colluded: false } },
          outcome: '刀疤强脸色一沉，冷哼一声摔门而去：“行，你有种！走着瞧！”街坊听见后纷纷竖大拇指。'
        },
        {
          label: '暗中默许配合，先分一笔黑心快钱',
          tags: ['资金↑↑', '良心↓↓', '口碑↓↓'],
          effects: { funds: 750, conscience: -18, rep: -12, setFlags: { rival_refused: false, rival_colluded: true } },
          outcome: '七百五十银元立马到手，可刀疤强走时那抹狡诈的笑，让你心里莫名发毛。'
        }
      ];
      }
    },
    {
      id: 'rival_act2',
      arcId: 'arc_rival',
      act: 2,
      day: 9,
      badge: '回旋镖触发 · 黑心同行 (2/4)',
      title: '刀疤强设局：夹心注水纸板大车',
      speaker: '神秘大货司机',
      portrait: 'rival',
      mood: 'scheming',
      getBody: function (flags) {
        if (flags.rival_refused) {
          return '【第6天梁子爆发！】刀疤强暗中雇生面孔拉来一整车“急售干纸板+底层亮紫铜”，要价奇低想一举套空你的周转资金！你细看发现纸箱底渗冷水、铜线切口泛白！';
        }
        return '刀疤强托人拉来一车号称“抵债便宜货”的纸板与紫铜，催着你立刻掏钱接盘，可货箱角落却透着股古怪潮气。';
      },
      getChoices: function (flags, state) {
        var smartBonus = (state && state.fraudSense >= 35) ? '（眼力识破！）' : '';
        return [
          {
            label: '美工刀剖箱+强磁刮皮，拍照留证当场揭穿' + smartBonus,
            tags: ['防骗↑↑', '口碑↑↑', '握住反杀铁证'],
            effects: { energy: -12, fraudSense: 15, rep: 12, funds: 520, unlockTrick: 'pinch_cardboard', bustFraud: true, setFlags: { rival_exposed: true, rival_trapped: false } },
            outcome: '一刀剖开全是注水湿纸板与铜包铝！司机慌神招认是刀疤强指使，你拍下铁证留底，并让对方赔了五百二银元！'
          },
          {
            label: '贪图低价直接转款收整车',
            tags: ['资金↓↓', '干燥度↓↓', '惨中圈套'],
            effects: { funds: -720, freshness: -25, rep: -6, setFlags: { rival_exposed: false, rival_trapped: true } },
            outcome: '大货车一溜烟跑没影，你拆开整车傻眼了——里头全是水泡烂纸板和铜包铝，周转金遭重创！'
          }
        ];
      }
    },
    {
      id: 'rival_act3',
      arcId: 'arc_rival',
      act: 3,
      day: 15,
      badge: '回旋镖触发 · 黑心同行 (3/4)',
      title: '工业园独家回收权公开招标',
      speaker: '工业园 李科长',
      portrait: 'official',
      mood: 'proud',
      getBody: function (flags) {
        if (flags.rival_exposed) {
          return '【铁证反杀时刻！】工业园管委会招标独家废金属回收权，刀疤强在会上造谣抹黑你。你手里正攥着第9天他注水纸板、铜包铝设局的铁证照片！';
        }
        return '工业园管委会招标独家废金属回收权，刀疤强抢先报了恶性低价并四处抹黑你的货场，现场气氛剑拔弩张！';
      },
      getChoices: function (flags) {
        if (flags.rival_exposed) {
          return [
            {
              label: '当众亮出注水与铜包铝铁证，反将一军拿下独家权！',
              tags: ['资金↑↑', '口碑↑↑', '全品类永久溢价+10%'],
              effects: { funds: 1680, rep: 18, conscience: 8, setFlags: { rival_defeated: true } },
              outcome: '铁证一出满堂哗然！刀疤强当场被取消资格灰头土脸溜走，你一举夺得工业园独家回收权，大盘出货永久加价 +10%！'
            }
          ];
        }
        return [
          {
            label: '当场请评委验自家透明秤与干爽库房，凭硬口碑逆袭',
            tags: ['资金↓保证金', '口碑↑', '奋力抢标'],
            effects: { funds: -300, rep: 12, energy: -14, setFlags: { rival_defeated: true } },
            outcome: '凭着过硬口碑与现场实测，你硬是从刀疤强手里虎口夺食拿下独家合作权！'
          },
          {
            label: '暂避锋芒放弃招标，专注街坊散货',
            tags: ['省钱省力', '错失大单'],
            effects: { energy: 10, setFlags: { rival_defeated: false } },
            outcome: '刀疤强得意洋洋签走了园区合同，你暗下决心绝不再让黑心同行占上风。'
          }
        ];
      }
    },
    {
      id: 'rival_act4',
      arcId: 'arc_rival',
      act: 4,
      day: 21,
      badge: '暗线终章 · 黑心同行 (4/4)',
      title: '刀疤强资金断链灰溜溜撤场',
      speaker: '隔壁站老板 刀疤强',
      portrait: 'rival',
      mood: 'worried',
      getBody: function (flags) {
        if (flags.rival_defeated) {
          return '【彻底逆袭！】失去园区订单又因缺斤短两被街坊抵制，刀疤强资金链彻底断裂，灰头土脸来问你愿不愿意低价接盘他的两台大打包机和老客户名单。';
        }
        return '刀疤强因长期掺假被冶炼厂拉黑退货，焦头烂额急着回笼资金，主动上门低价甩卖手头积压的亮紫铜。';
      },
      getChoices: function (flags) {
        if (flags.rival_defeated) {
          return [
            {
              label: '公道折价收下设备，整合片区成为头号回收大站',
              tags: ['资金↑↑', '口碑↑↑', '暗线圆满'],
              effects: { funds: 1950, rep: 12, conscience: 6, setFlags: { rival_takeover: true } },
              outcome: '你不趁火打劫给足残值，顺利吞并整个片区客源，彻底坐稳废品界头把交椅！'
            }
          ];
        }
        return [
          {
            label: '逐捆验清真伪后低价吃下亮紫铜',
            tags: ['紫铜库存+3', '防骗↑'],
            effects: { funds: -240, stockAdd: { id: 'copper', qty: 3 }, fraudSense: 6, setFlags: { rival_takeover: false } },
            outcome: '验过强磁确认全是真紫铜，低位抄了三捆硬货，总算出了口恶气。'
          }
        ];
      }
    },

    // ================= 暗线 3：拆迁老宅传家旧匣 · 林阿婆 =================
    {
      id: 'heirloom_act1',
      arcId: 'arc_heirloom',
      act: 1,
      day: 7,
      badge: '跨天暗线 · 老宅传家旧匣 (1/4)',
      title: '旧匣夹层惊现泛黄家书与老契据',
      speaker: '古玩贩子老马',
      portrait: 'granny',
      mood: 'worried',
      getBody: function () {
        return '老宅拆迁清出一只雕花樟木旧匣，你整理暗格时赫然发现一叠民国泛黄家书、老房产契据与一枚长命银锁！古玩贩子老马恰巧看见，掏出一千二银元要连匣带信全收走。';
      },
      getChoices: function () {
        return [
        {
          label: '谢绝高价，妥善封存家书证件挨户寻失主',
          tags: ['良心↑↑', '口碑↑', '埋下大福报'],
          effects: { conscience: 18, rep: 10, energy: -8, setFlags: { box_kept_for_owner: true, box_sold_away: false } },
          outcome: '老马摇头直呼你傻，你却把旧匣擦净放进柜台最里层：“那是人家几代人的念想，再多银元也不卖！”'
        },
        {
          label: '一锤定音卖给古玩贩子，立刻套现扩站',
          tags: ['资金↑↑↑', '良心↓↓'],
          effects: { funds: 1200, conscience: -22, rep: -6, setFlags: { box_kept_for_owner: false, box_sold_away: true } },
          outcome: '一千二银元瞬间充实了账面，可看着老马匆匆把家书揣进包里，你心底隐隐掠过一丝不安。'
        }
      ];
      }
    },
    {
      id: 'heirloom_act2',
      arcId: 'arc_heirloom',
      act: 2,
      day: 13,
      badge: '回旋镖触发 · 老宅传家旧匣 (2/4)',
      title: '海外归乡林阿婆含泪寻匣',
      speaker: '寻根失主 林阿婆',
      portrait: 'granny',
      mood: 'happy',
      getBody: function (flags) {
        if (flags.box_kept_for_owner) {
          return '【第7天善念回响！】顺着你贴在巷口的寻人启事，七十多岁的林阿婆扶着儿子急匆匆赶来！见到完好无损的家书与银锁，阿婆当场热泪盈眶，塞来一厚叠谢礼银元！';
        }
        return '七十多岁的林阿婆辗转打听到老宅旧匣曾流进你的站里，满怀期盼来问家书下落，得知已被转卖，老人瞬间红了眼眶黯然离去。';
      },
      getChoices: function (flags) {
        if (flags.box_kept_for_owner) {
          return [
            {
              label: '分文不取原物奉还：“物归原主最开心！”',
              tags: ['良心↑↑↑', '口碑↑↑', '厚道封神'],
              effects: { conscience: 22, rep: 16, setFlags: { box_returned: true, box_took_fee: false } },
              outcome: '林阿婆一家深深鞠躬致谢，儿子暗暗记下了你的名字与废品站门牌，连夸“难得一见的厚道企业家”！'
            },
            {
              label: '收下五百银元保管谢礼，宾主尽欢',
              tags: ['资金↑', '良心↑', '口碑↑'],
              effects: { funds: 500, conscience: 10, rep: 10, setFlags: { box_returned: true, box_took_fee: true } },
              outcome: '林阿婆执意要你收下心意，合家欢喜捧回传家旧匣，街坊全都夸你仁义。'
            }
          ];
        }
        return [
          {
            label: '深感愧疚，帮阿婆写下古玩贩子去向并赔礼',
            tags: ['良心微补', '口碑↓'],
            effects: { conscience: 4, rep: -6, setFlags: { box_returned: false } },
            outcome: '阿婆叹息着拿着纸条去古玩城碰运气，你暗暗发誓往后再也不做亏心买卖。'
          }
        ];
      }
    },
    {
      id: 'heirloom_act3',
      arcId: 'arc_heirloom',
      act: 3,
      day: 19,
      badge: '回旋镖触发 · 老宅传家旧匣 (3/4)',
      title: '绿色循环产业园抛来橄榄枝',
      speaker: '产业园投资人 林总',
      portrait: 'official',
      mood: 'proud',
      getBody: function (flags) {
        if (flags.box_returned) {
          return '【厚道迎来泼天贵人！】林阿婆的儿子正是市高新绿色循环产业园的投资人林总！他专程登门：“能把传家旧匣原封归还的老板，才配进驻我们的现代循环大厦！免押入驻，还给你打通钢厂直供！”';
        }
        return '市高新绿色循环产业园开放招商，你想申请入驻，可评委审查口碑与诚信档案时眉头紧皱，要求缴纳高额诚信保证金。';
      },
      getChoices: function (flags) {
        if (flags.box_returned) {
          return [
            {
              label: '接下免押入驻与直供通道，开启起大楼腾飞之路！',
              tags: ['资金↑↑↑', '口碑↑↑', '全品类溢价+10%'],
              effects: { funds: 3200, rep: 16, conscience: 10, setFlags: { box_blessing: true } },
              outcome: '林总大笔一挥签下免押扶植协议，启动支持金立刻到账，大厂直供渠道全开，起大楼指日可待！'
            }
          ];
        }
        return [
          {
            label: '咬牙缴纳保证金换取普通展位',
            tags: ['资金↓', '口碑↑'],
            effects: { funds: -650, rep: 6, setFlags: { box_blessing: false } },
            outcome: '花钱买了个外围席位，看着当年归还旧匣本可握住的机缘，心里五味杂陈。'
          },
          {
            label: '守住自己现有地盘，靠大盘硬拼到底',
            tags: ['保住本金'],
            effects: { energy: 10, setFlags: { box_blessing: false } },
            outcome: '你深吸一口气，决定靠这几天精准操作把最后几波铜价吃满！'
          }
        ];
      }
    },
    {
      id: 'heirloom_act4',
      arcId: 'arc_heirloom',
      act: 4,
      day: 24,
      badge: '暗线终章 · 老宅传家旧匣 (4/4)',
      title: '挂牌“全城诚信循环示范站”',
      speaker: '林阿婆与老街坊',
      portrait: 'granny',
      mood: 'proud',
      getBody: function (flags) {
        if (flags.box_blessing) {
          return '【隐藏厚道大亨之钥点亮！】林阿婆亲自带着老街坊和产业园代表敲锣打鼓上门，为你挂上鎏金大匾——“诚信循环示范站”！全城再生资源大户争相来合作，明天终局总验收必成传奇！';
        }
        return '收官前夕，老街坊们陆续赶来清仓卖旧货，大家感慨你这二十多天一路从小三轮拼到今天真不容易。';
      },
      getChoices: function (flags) {
        if (flags.box_blessing) {
          return [
            {
              label: '亲手揭开金匾红绸，誓做百年厚道大亨！',
              tags: ['资金↑↑', '口碑拉满', '解锁隐藏神话线'],
              effects: { funds: 2600, rep: 15, conscience: 12, setFlags: { heirloom_legend: true } },
              outcome: '红绸落下掌声雷动！三轮摊到循环大厦的诚信佳话传遍全城，隐藏神话结局大门已为你敞开！'
            }
          ];
        }
        return [
          {
            label: '请街坊喝大碗茶，迎战明天第25天收官！',
            tags: ['精力↑', '口碑↑', '资金↑'],
            effects: { energy: 20, rep: 6, funds: 520, setFlags: { heirloom_legend: false } },
            outcome: '大家举杯相祝，你抖擞精神准备迎接第25天终局总验收！'
          }
        ];
      }
    }
  ];

  // 每 5 天一次高潮生死考（Day 5 / 10 / 15 / 20 / 25）
  var BOSS_EXAMS = [
    {
      day: 5,
      id: 'boss_day5',
      badge: '第5天生死考 · 首轮立脚',
      title: '巷口摊位租金与规范堆放验收',
      speaker: '物业包租公',
      portrait: 'official',
      mood: 'worried',
      getBody: function (state) {
        return '开业满五天，包租公带着物业来收首期摊位场地费 600 银元，同时检查货堆整洁度。手头有本钱或好口碑就能轻松过关！当前银元：' + state.funds + '，口碑：' + state.reputation + '。';
      },
      getChoices: function (state) {
        var repDiscount = state.reputation >= 68;
        var fee = repDiscount ? 380 : 600;
        return [
          {
            label: repDiscount ? '凭街坊高口碑减免，痛快交租 380 银元' : '按时足额交租 600 银元并整顿货场',
            tags: [repDiscount ? '口碑减免!' : '资金-' + fee, '口碑↑', '干燥度↑'],
            effects: { funds: -fee, rep: 8, freshness: 18 },
            outcome: repDiscount
              ? '街坊纷纷替你美言，包租公爽快减免二百二银元，还把隔壁半间库棚免费借你堆铜！'
              : '准时交齐租金，货场井井有条，第一关稳稳挺过，大干一场的底气更足了！'
          },
          {
            label: '连夜帮物业免费清运建筑废料抵扣一半租金',
            tags: ['资金-260', '精力↓↓', '稳渡难关'],
            effects: { funds: -260, energy: -24, rep: 4 },
            outcome: '虽然累得胳膊发麻，可保住了宝贵周转金，还顺手从建筑废料里挑出几根亮铜管！'
          }
        ];
      }
    },
    {
      day: 10,
      id: 'boss_day10',
      badge: '第10天生死考 · 极端天气',
      title: '梅雨台风突袭货场保卫战',
      speaker: '气象预警广播',
      portrait: 'worker',
      mood: 'worried',
      getBody: function (state) {
        return '十天大考降临！台风裹挟大暴雨横扫全城，低洼废品站普遍被淹！你当前仓库存货 ' + (state.totalStockCache || 0) + ' 件，干燥度 ' + state.freshness + '%，必须立刻决断！';
      },
      getChoices: function () {
        return [
          {
            label: '掏 850 银元紧急搭起加高彩钢防雨棚',
            tags: ['资金-850', '干燥度拉满', '口碑↑', '纸板暴涨+'],
            effects: { funds: -850, freshness: 45, rep: 10, priceBoost: { id: 'cardboard', pct: 28 } },
            outcome: '防雨钢棚稳如泰山！全城湿纸板惨遭扣秤，唯有你的干爽货被纸厂抢着高价拉走！'
          },
          {
            label: '冒狂风通宵抢搬垫高，硬扛台风夜',
            tags: ['精力↓↓', '干燥度保住', '省大钱'],
            effects: { energy: -28, freshness: 15, funds: -180 },
            outcome: '浑身湿透熬过台风夜，好在绝大部分好货安然无恙，保住了核心元气！'
          }
        ];
      }
    },
    {
      day: 15,
      id: 'boss_day15',
      badge: '第15天生死考 · 同行砸盘',
      title: '铜价闪崩与黑心同行联手挤兑',
      speaker: '金属大盘预警',
      portrait: 'rival',
      mood: 'scheming',
      getBody: function (state) {
        return '中盘生死劫！几家大贩子趁夜盘震荡恶意砸低收购牌价，散布谣言逼散户恐慌挤兑，妄图趁乱吞并你的地盘！你当前口碑 ' + state.reputation + '，银元 ' + state.funds + '。';
      },
      getChoices: function (state) {
        var strong = state.reputation >= 72 || state.funds >= 2200;
        return [
          {
            label: strong ? '稳价托底照常收铜，凭高口碑正面反击！' : '动用备用金稳价抄底，绝不向砸盘低头',
            tags: ['紫铜库存+3', '紫铜反弹+', '口碑↑↑'],
            effects: { funds: -450, stockAdd: { id: 'copper', qty: 3 }, rep: 14, priceBoost: { id: 'copper', pct: 32 } },
            outcome: '你逆势挂出公道收铜牌，次日冶炼厂急单爆发铜价报复性暴涨，砸盘同行全赔穿了底裤！'
          },
          {
            label: '暂缓收高波铜料，清点库存稳健渡过风波',
            tags: ['资金+360', '精力↑', '稳字当头'],
            effects: { funds: 360, energy: 14, rep: 2 },
            outcome: '以柔克刚避开了正面火拼，虽然少抄了一波便宜铜，但账面银元安稳如山。'
          }
        ];
      }
    },
    {
      day: 20,
      id: 'boss_day20',
      badge: '第20天生死考 · 冲刺大单',
      title: '大型钢厂万斤特种紫铜急单',
      speaker: '钢厂采购总监',
      portrait: 'official',
      mood: 'proud',
      getBody: function (state) {
        return '距离收官只剩五天！大型钢厂放出万斤特种紫铜与旧空调铜管紧急直采大单，履约成功即可获巨额奖金，直接冲刺循环产业大厦！当前银元 ' + state.funds + '。';
      },
      getChoices: function (state) {
        var hasEdge = state.storyFlags.master_taught || state.storyFlags.rival_defeated || state.reputation >= 80;
        return [
          {
            label: hasEdge ? '动用行业人脉与绝技，满格拿下钢厂急单！' : '投入 1200 银元调货冲刺钢厂急单',
            tags: [hasEdge ? '人脉加成! 暴赚' : '投入1200搏大回报', '口碑↑↑', '精力↓'],
            effects: hasEdge
              ? { funds: 3600, rep: 15, energy: -18 }
              : { funds: 2100, rep: 10, energy: -22 },
            outcome: hasEdge
              ? '老厂人脉+精分绝技双剑合璧，万斤无氧紫铜提前六小时交货，钢厂当场结清巨额溢价奖金！'
              : '全站连轴转圆满交货！钢厂验收一次性通过，巨额回款让你的大楼蓝图近在咫尺！'
          },
          {
            label: '稳健接下三成配额，不冒断流风险',
            tags: ['资金+1100', '精力微耗', '稳健推进'],
            effects: { funds: 1100, rep: 5, energy: -8 },
            outcome: '稳稳吃下三成配额入账一千一银元，保留满满精力和资金冲刺最后五天！'
          }
        ];
      }
    },
    {
      day: 25,
      id: 'boss_day25',
      badge: '第25天终局总验收 · 收荒起大楼',
      title: '二十五天收荒帝国落成总评审',
      speaker: '行业协会总评委',
      portrait: 'boss',
      mood: 'proud',
      isFinal: true,
      getBody: function (state) {
        return '二十五天风雨兼程迎来收官时刻！市再生资源协会、老街坊与大厂代表齐聚你的货场，即将按你的总营业额、口碑声誉、良心厚道度与暗线因果，揭晓你的传奇称号！';
      },
      getChoices: function () {
        return [
          {
            label: '清仓结算总账，揭晓我的发家致富人生战报！',
            tags: ['终局清算', '多维定结局', '解锁成就墙'],
            effects: { rep: 5 },
            outcome: '全仓尾货按最高阶溢价结算完毕，二十五天收荒史诗正式定格！'
          }
        ];
      }
    }
  ];

  AIGCUtils.ScrapStoryData = {
    ARC_META: ARC_META,
    STORY_NODES: STORY_NODES,
    BOSS_EXAMS: BOSS_EXAMS
  };
})();
