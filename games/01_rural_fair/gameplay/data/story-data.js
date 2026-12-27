(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 10 个鲜活市井人物程序化头像配置（用于剧情弹窗徽章，无外图也极具辨识度）
  var AVATARS = {
    zhou:       { name: '货车司机老周', role: '冷链兄弟', bg: '#2B5B7A', skin: '#E9B993', hat: 'cap',    hatColor: '#243B4A', cloth: '#3A5A6B', beard: true },
    zhao:       { name: '批发商赵老板', role: '县城霸主', bg: '#5B1A1D', skin: '#E5B28C', hat: 'fedora', hatColor: '#2B2220', cloth: '#422022', glasses: true },
    mother:     { name: '母亲',         role: '老宅牵挂', bg: '#7A3E2D', skin: '#F0C7A4', hat: 'bun',    hatColor: '#4A4340', cloth: '#9E3A36', scarf: '#D97B29' },
    auntie:     { name: '村口王大妈',   role: '集市风向', bg: '#9C3D24', skin: '#F2C59E', hat: 'scarf',  hatColor: '#D93B3B', cloth: '#B84B32' },
    banquet:    { name: '喜宴总管',     role: '百桌大主顾', bg: '#8C5319', skin: '#ECC09B', hat: 'chef',   hatColor: '#FAF3E3', cloth: '#B82828' },
    chen:       { name: '市管所老陈',   role: '公平秤官', bg: '#2C4B6E', skin: '#E2B48E', hat: 'brim',   hatColor: '#1E344D', cloth: '#2F4D6D' },
    broker:     { name: '二道贩子胡三', role: '压价老油条', bg: '#4E3928', skin: '#DEB089', hat: 'beanie', hatColor: '#3B3028', cloth: '#594230', glasses: true },
    chief:      { name: '老支书',       role: '村部掌舵', bg: '#3B5E3E', skin: '#E6B892', hat: 'mao',    hatColor: '#3B4A3D', cloth: '#445C46', beard: true },
    influencer: { name: '返乡网红小美', role: '直播带集', bg: '#9E2A5C', skin: '#FAD5B8', hat: 'beret',  hatColor: '#E54B6B', cloth: '#D94366' },
    uncle:      { name: '二舅',         role: '旧债亲戚', bg: '#634A2E', skin: '#E3B690', hat: 'fur',    hatColor: '#4A3622', cloth: '#5C4631', beard: true }
  };

  // =========================================================================
  // 3 条跨天回旋镖深度暗线（共 12 个剧情节点，靠 storyFlags 状态机真实驱动）
  // =========================================================================
  // 暗线 1【落魄货车司机老周】：D3 -> D8 -> D11 -> D21（并联动 D15 同行断货大考）
  // 暗线 2【县城霸道批发商赵老板】：D7 -> D12 -> D18 -> D23
  // 暗线 3【家里老宅修缮与尊严线】：D4 -> D13 -> D19 -> D24

  function getStoryNodeForDay(day, flags) {
    var f = flags || {};

    // ---------------- 暗线 1：落魄货车司机老周 ----------------
    if (day === 3) {
      return {
        id: 'arc_zhou_1',
        arc: 'zhou',
        act: 1,
        badge: '暗线一 · 货车司机老周 · 第1幕',
        title: '大雪封路 · 泥沟里的落魄货车',
        speaker: '货车司机老周',
        avatar: 'zhou',
        mood: 'worried',
        desc: '腊月初七突降大雪，镇外土坡上一辆旧冷链货车陷死在泥沟里。司机老周手冻得发紫，一天没吃热饭，正冲过路三轮车挥手求助。',
        options: [
          {
            label: '免费送他一兜热腊肉+喊两个乡亲一起推车脱困',
            tags: ['资金-110 精力-10', '口碑+10 良心+14', '埋下过命人情'],
            setFlags: { zhou_helped: true, zhou_act1: 'helped' },
            effects: { silver: -110, stamina: -10, rep: 10, conscience: 14 },
            toast: '老周哽咽记下你大名：“兄弟这份情，老周拿命记着！”'
          },
          {
            label: '谈好收 180 银元推车茶水费，才肯搭把手',
            tags: ['资金+180 精力-6', '良心-10', '纯粹买卖'],
            setFlags: { zhou_charged: true, zhou_act1: 'charged' },
            effects: { silver: 180, stamina: -6, conscience: -10, rep: -3 },
            toast: '老周默默掏出皱巴巴的银元，道了声谢便驱车离去。'
          },
          {
            label: '赶着去三六九大集抢早市黄金位，摆手绕路走',
            tags: ['省精力+4', '口碑-4', '擦肩而过'],
            setFlags: { zhou_ignored: true, zhou_act1: 'ignored' },
            effects: { stamina: 4, rep: -4 },
            toast: '你赶上了早市头波人流，后视镜里老周还在雪地里垫木板。'
          }
        ]
      };
    }

    if (day === 8) {
      if (f.zhou_helped) {
        return {
          id: 'arc_zhou_2_helped',
          arc: 'zhou',
          act: 2,
          badge: '暗线一 · 老周回音 · 第2幕',
          title: '老周顺路塞来一张「山货产地单」',
          speaker: '货车司机老周',
          avatar: 'zhou',
          mood: 'happy',
          desc: '老周把刚跑通后山冷链线的货车停在你摊外，悄悄塞来两盒头茬花菇和一张手写单：“兄弟，县城赵老板盯上你了，下周他们可能断你货，到时吱一声！”',
          options: [
            {
              label: '收下花菇回赠一坛热酒，互相留紧联系方式',
              tags: ['入库3盒花菇', '鲜度+10', '结成货源暗盟'],
              setFlags: { zhou_warned: true, zhou_bond: 2 },
              effects: { addGood: { id: 'mushroom', qty: 3 }, freshnessBoost: 10, rep: 6 },
              toast: '老周拍胸脯：“真到断货那天，我连夜给你拉产地一手货！”'
            },
            {
              label: '坚持按产地价付 180 银元，绝不白拿兄弟心血',
              tags: ['资金-180', '入库4盒花菇', '口碑+10 良心+10'],
              setFlags: { zhou_warned: true, zhou_bond: 3 },
              effects: { silver: -180, addGood: { id: 'mushroom', qty: 4 }, rep: 10, conscience: 10 },
              toast: '老周敬你重情重义，多搬了一整盒深山花菇放你车上！'
            }
          ]
        };
      }
      return {
        id: 'arc_zhou_2_cold',
        arc: 'zhou',
        act: 2,
        badge: '暗线一 · 江湖传闻 · 第2幕',
        title: '老周跑起后山冷链专线，与你擦肩而过',
        speaker: '货车司机老周',
        avatar: 'zhou',
        mood: 'stern',
        desc: '曾经陷在雪沟里的老周如今换了带冷机的大货车，在县城农贸口风风火火卸鲜货。见着你只淡淡点了点头，没多寒暄。',
        options: [
          {
            label: '递根烟赔个笑脸，想托他匀点产地平价货',
            tags: ['资金-220', '入库2盒花菇', '公事公办'],
            setFlags: { zhou_act2: 'buy_only' },
            effects: { silver: -220, addGood: { id: 'mushroom', qty: 2 } },
            toast: '老周只按市价匀了两盒货，公事公办。'
          },
          {
            label: '互不相欠，靠自己腿脚去乡下找散户收货',
            tags: ['精力-8', '资金+160', '自力更生'],
            setFlags: { zhou_act2: 'solo' },
            effects: { stamina: -8, silver: 160, turnover: 160 },
            toast: '你咬牙多跑了两个村子，心里隐隐后悔雪天没搭把手。'
          }
        ]
      };
    }

    if (day === 11) {
      if (f.zhou_helped) {
        return {
          id: 'arc_zhou_3_boomerang',
          arc: 'zhou',
          act: 3,
          badge: '回旋镖触发 · 老周冷链救场 · 第3幕',
          title: '二道贩子联合断货！老周连夜开冷链车破局！',
          speaker: '货车司机老周',
          avatar: 'zhou',
          mood: 'excited',
          desc: '凌晨三点，批发市场真把你拉进黑名单！正当全集等着看你空车笑话时，两道雪亮车灯刺破寒雾——老周开着满载腊肉、土鸡和花菇的冷链车直接停在你摊口：“雪天那兜热腊肉我记着呢，今天产地半价拉来救场，以后长期直供你！”',
          options: [
            {
              label: '热泪握手接货！签下长期产地直供协议',
              tags: ['入库6件硬货', '永久进货88折', '口碑+16 解锁同盟'],
              setFlags: { zhou_alliance: true, discountActive: true },
              effects: {
                addGoodsBatch: [
                  { id: 'bacon', qty: 2 },
                  { id: 'mushroom', qty: 2 },
                  { id: 'chicken', qty: 2 }
                ],
                rep: 16,
                conscience: 10,
                freshnessBoost: 20
              },
              toast: '【回旋镖高光】老周冷链直供生效！今后进货享产地折扣！'
            },
            {
              label: '匀出两成货分给同被排挤的村口小摊主，结成乡亲联盟',
              tags: ['入库4件硬货', '永久进货88折', '口碑+24 良心+18'],
              setFlags: { zhou_alliance: true, discountActive: true, village_union: true },
              effects: {
                addGoodsBatch: [
                  { id: 'bacon', qty: 2 },
                  { id: 'mushroom', qty: 2 }
                ],
                rep: 24,
                conscience: 18,
                freshnessBoost: 20
              },
              toast: '十里八乡小摊主齐声为你叫好，二道贩子彻底孤立！'
            }
          ]
        };
      }
      return {
        id: 'arc_zhou_3_miss',
        arc: 'zhou',
        act: 3,
        badge: '因果回响 · 货源卡脖子 · 第3幕',
        title: '二道贩子突然抬价断供，孤立无援！',
        speaker: '二道贩子胡三',
        avatar: 'broker',
        mood: 'scheming',
        desc: '一大早几个档口联手把你拒之门外！听说老周刚帮隔壁口碑好的摊主拉来一车产地鲜货，而你只能硬扛高价货源。',
        options: [
          {
            label: '忍痛掏 420 银元高价吃进急用货，保住摊子不断顿',
            tags: ['资金-420', '入库3件腊肉', '渡过危机'],
            setFlags: { zhou_missed_rescue: true },
            effects: { silver: -420, addGood: { id: 'bacon', qty: 3 } },
            toast: '暗暗叹气：要是第3天雪地里帮了老周一把，今天何至于此。'
          },
          {
            label: '拉下脸跑去邻镇折腾大半夜找零散农户拼货',
            tags: ['精力-22', '入库2件土鸡', '保住银元'],
            setFlags: { zhou_missed_rescue: true },
            effects: { stamina: -22, addGood: { id: 'chicken', qty: 2 } },
            toast: '累得腰酸背痛，总算凑上两笼活鸡没开天窗。'
          }
        ]
      };
    }

    if (day === 21) {
      if (f.zhou_alliance) {
        return {
          id: 'arc_zhou_4_partner',
          arc: 'zhou',
          act: 4,
          badge: '暗线一终章 · 老周冷链合伙 · 第4幕',
          title: '老周邀你年后合股成立「县乡直供冷链社」',
          speaker: '货车司机老周',
          avatar: 'zhou',
          mood: 'happy',
          desc: '“兄弟，咱俩一车冷链配你百摊口碑，这二十天已经把十里八乡名号打响了！这 1800 银元是山里合作社提前打来的年货分红！”',
          options: [
            {
              label: '签下良心合股契约：承诺不压农户价、不卖隔夜货',
              tags: ['资金+1800', '口碑+14 良心+14', '神话关键拼图'],
              setFlags: { zhou_complete: true },
              effects: { silver: 1800, turnover: 1800, rep: 14, conscience: 14 },
              toast: '【老周线圆满】寒雪一兜腊肉，换来十里八乡冷链铁哥们！'
            },
            {
              label: '把分红先折算成满车年货硬通货，冲刺最后五天暴赚',
              tags: ['入库8件硬货', '营收+1200', '口碑+8'],
              setFlags: { zhou_complete: true },
              effects: {
                turnover: 1200,
                rep: 8,
                addGoodsBatch: [
                  { id: 'bacon', qty: 3 },
                  { id: 'mushroom', qty: 3 },
                  { id: 'wine', qty: 2 }
                ]
              },
              toast: '【老周线圆满】冷链车直接给你补满八件高价年货！'
            }
          ]
        };
      }
      return {
        id: 'arc_zhou_4_end',
        arc: 'zhou',
        act: 4,
        badge: '暗线一尾声 · 各自奔前程 · 第4幕',
        title: '老周车队驶过高速口，鸣笛致意',
        speaker: '货车司机老周',
        avatar: 'zhou',
        mood: 'neutral',
        desc: '老周的三辆冷链车排成队开往县城，他摇下车窗朝你摆了摆手：“生意不错，回头有机会再合作。”',
        options: [
          {
            label: '抱拳回礼，打定主意下回赶集定多交真心朋友',
            tags: ['精力+8', '口碑+4'],
            setFlags: { zhou_ended_plain: true },
            effects: { stamina: 8, rep: 4 },
            toast: '江湖路远，留个念想待下局再续。'
          }
        ]
      };
    }

    // ---------------- 暗线 2：县城霸道批发商赵老板 ----------------
    if (day === 7) {
      return {
        id: 'arc_zhao_1',
        arc: 'zhao',
        act: 1,
        badge: '暗线二 · 批发商赵老板 · 第1幕',
        title: '县城霸主低价砸盘+造谣你缺斤短两！',
        speaker: '批发商赵老板',
        avatar: 'zhao',
        mood: 'angry',
        desc: '县城农贸口霸主赵老板摇着大金表冷笑：“一个推破三轮的也敢抢我生意？”他当场把对面摊价砍掉三成，还雇俩托儿大喊你家货缺斤短两！',
        options: [
          {
            label: '请村口大妈团当众复秤验鲜度，打一场口碑反击战！',
            tags: ['精力-14', '口碑+16 良心+10', '走口碑反击线'],
            setFlags: { zhao_path: 'reputation' },
            effects: { stamina: -14, rep: 16, conscience: 10, silver: 320, turnover: 320 },
            toast: '大妈团当场拆穿恶托，围观乡亲反手抢光你半车鲜货！'
          },
          {
            label: '不陪他耗低端散货，掏 260 银元改做国潮礼盒错峰打击！',
            tags: ['资金-260', '高客单溢价+15%', '走高端礼盒线'],
            setFlags: { zhao_path: 'giftbox', giftboxRouteBonus: true },
            effects: { silver: -260, rep: 8, turnover: 450 },
            toast: '城里客专挑体面礼盒买单，赵老板低价散货根本够不着！'
          },
          {
            label: '咬牙跟着降价拼出血战，保住销量绝不退半步！',
            tags: ['资金-180 精力-12', '抢回营收+540', '走硬拼价格线'],
            setFlags: { zhao_path: 'pricewar' },
            effects: { silver: 360, turnover: 540, stamina: -12, rep: 2 },
            toast: '杀敌一千自损八百，但总算在县城站稳了脚跟！'
          }
        ]
      };
    }

    if (day === 12) {
      var zp = f.zhao_path || 'reputation';
      if (zp === 'reputation') {
        return {
          id: 'arc_zhao_2_rep',
          arc: 'zhao',
          act: 2,
          badge: '回旋镖触发 · 乡亲护摊 · 第2幕',
          title: '赵老板抢租摊位？大妈团连夜帮你占好头排！',
          speaker: '村口王大妈',
          avatar: 'auntie',
          mood: 'excited',
          desc: '赵老板花钱想把你赶出农贸口，没成想你第7天攒下的口碑发了威！王大妈带着二十多位老主顾天没亮就给你围出头排黄金位，赵老板灰头土脸气得直跺脚！',
          options: [
            {
              label: '给护摊乡亲每人抓一大把热瓜子，趁热开市大卖！',
              tags: ['营收+760', '口碑+12', '稳压赵老板一头'],
              setFlags: { zhao_beaten_r2: true },
              effects: { silver: 760, turnover: 760, rep: 12 },
              toast: '人气爆棚！赵老板摊前冷冷清清开始急眼冒进囤货。'
            },
            {
              label: '顺势推出「老主顾保鲜卡」，锁定未来一周回头客',
              tags: ['营收+480', '口碑+16', '明日客流+25%'],
              setFlags: { zhao_beaten_r2: true },
              effects: { silver: 480, turnover: 480, rep: 16, nextTrafficBonus: 0.25 },
              toast: '口碑护城河彻底建起，赵老板一拳打在棉花上！'
            }
          ]
        };
      }
      if (zp === 'giftbox') {
        return {
          id: 'arc_zhao_2_gift',
          arc: 'zhao',
          act: 2,
          badge: '回旋镖触发 · 礼盒反杀 · 第2幕',
          title: '高端礼盒名震县城，大单位找上门绕开赵老板！',
          speaker: '批发商赵老板',
          avatar: 'zhao',
          mood: 'surprised',
          desc: '赵老板砸价砸得自己没利润，你第7天布局的国潮年礼却被县医院后勤看中！一口气要订三十套高端腊肉花菇礼盒！',
          options: [
            {
              label: '高标准交付三十套礼盒，彻底甩开低价泥潭',
              tags: ['精力-12', '大单+1160', '口碑+10'],
              setFlags: { zhao_beaten_r2: true },
              effects: { silver: 1160, turnover: 1160, rep: 10, stamina: -12 },
              toast: '赵老板眼睁睁看着大单飞走，急火攻心决定孤注囤冻货！'
            },
            {
              label: '再投 200 银元印上咱自家金字招牌，打响品牌',
              tags: ['资金-200', '营收+920', '口碑+16'],
              setFlags: { zhao_beaten_r2: true },
              effects: { silver: 720, turnover: 920, rep: 16, stamina: -8 },
              toast: '十里八乡开始认准你的金字年货招牌！'
            }
          ]
        };
      }
      return {
        id: 'arc_zhao_2_war',
        arc: 'zhao',
        act: 2,
        badge: '暗线二 · 惨烈商战 · 第2幕',
        title: '赵老板加码挖走帮工，价格战两败俱伤',
        speaker: '批发商赵老板',
        avatar: 'zhao',
        mood: 'scheming',
        desc: '连打五天价格战双方都快见底，赵老板居然加价挖你熟客，逼你做抉择。',
        options: [
          {
            label: '咬牙给老主顾加赠试吃稳住军心，等他资金链先断',
            tags: ['精力-14', '营收+580', '口碑+6'],
            setFlags: { zhao_beaten_r2: true },
            effects: { silver: 580, turnover: 580, stamina: -14, rep: 6 },
            toast: '你撑住了，听说赵老板借高息囤了满仓冻货准备翻盘！'
          },
          {
            label: '暂时退回乡镇戏台养精蓄锐，避开县城消耗战',
            tags: ['精力+12', '稳守周转银'],
            setFlags: { zhao_retreat: true },
            effects: { stamina: 12, silver: 240, turnover: 240 },
            toast: '留得青山在，静待赵老板自己露出破绽。'
          }
        ]
      };
    }

    if (day === 18) {
      return {
        id: 'arc_zhao_3_acquire',
        arc: 'zhao',
        act: 3,
        badge: '回旋镖高潮 · 反向盘下大仓 · 第3幕',
        title: '赵老板高价囤货遭遇回暖崩盘，急转县城大仓库！',
        speaker: '批发商赵老板',
        avatar: 'zhao',
        mood: 'worried',
        desc: '风水轮流转！赵老板借债囤了满仓冰鲜冻货，偏逢两天回暖冷机又罢工，彻底资金断裂！他低声下气找上门：“兄弟，1800 银元把县城大仓和三百个老客名单全盘给你，算我栽了！”',
        options: [
          {
            label: '豪气出手 1800 银元反向盘下赵老板大仓库！（资金不足可分期抵押）',
            tags: ['资金-1800(可赊)', '货箱永久+30', '全品售价+15% 冲大王'],
            setFlags: { zhao_acquired: true, zhao_act3: 'acquired' },
            effects: { acquireWarehouse: 1800, rep: 14, conscience: 4 },
            toast: '【逆袭高光】反向盘下县城大仓！仓容+30、全品溢价+15%！'
          },
          {
            label: '只花 650 银元收编他的优质老客单与冷柜，并留他当库管',
            tags: ['资金-650', '口碑+16 良心+12', '全品售价+8%'],
            setFlags: { zhao_recruited: true, zhao_act3: 'recruited' },
            effects: { silver: -650, rep: 16, conscience: 12, extraPriceBonus: 0.08, extraCapacity: 14 },
            toast: '赵老板羞愧红了眼眶，死心塌地帮你打理县城批发渠道！'
          },
          {
            label: '冷眼拒绝：当初你断我活路，如今我只顾守好自己摊子',
            tags: ['零花销', '精力+8', '独善其身'],
            setFlags: { zhao_act3: 'refused' },
            effects: { stamina: 8, silver: 200 },
            toast: '赵老板黯然关门离去，县城农贸口再无拦路虎。'
          }
        ]
      };
    }

    if (day === 23) {
      if (f.zhao_acquired || f.zhao_recruited) {
        return {
          id: 'arc_zhao_4_ally',
          arc: 'zhao',
          act: 4,
          badge: '暗线二终章 · 化敌为友 · 第4幕',
          title: '赵老板心服口服，替你牵线高速服务区与县厂总单！',
          speaker: '批发商赵老板',
          avatar: 'zhao',
          mood: 'happy',
          desc: '“以前我只认钱不认人，跟你交手才懂啥叫行道！”赵老板递来一份 2400 银元的县工业园年货直采大单，彻底向你抱拳认输！',
          options: [
            {
              label: '收下大单并分他一成辛苦费，县城江湖彻底一统！',
              tags: ['资金+2160', '口碑+14 良心+8', '年货大王根基'],
              setFlags: { zhao_complete: true },
              effects: { silver: 2160, turnover: 2400, rep: 14, conscience: 8 },
              toast: '【赵老板线圆满】化宿敌为助力，大单进账 2160 银元！'
            },
            {
              label: '趁势高价吞下全部利润，把营业额推上新巅峰',
              tags: ['资金+2400', '营收+2400', '霸气冲榜'],
              setFlags: { zhao_complete: true },
              effects: { silver: 2400, turnover: 2400, rep: 6 },
              toast: '【赵老板线圆满】2400 银元工业园大单全额落袋！'
            }
          ]
        };
      }
      return {
        id: 'arc_zhao_4_solo',
        arc: 'zhao',
        act: 4,
        badge: '暗线二尾声 · 独领风骚 · 第4幕',
        title: '农贸口旧招牌撤下，街坊都认你做新掌柜',
        speaker: '市管所老陈',
        avatar: 'chen',
        mood: 'happy',
        desc: '老陈笑着拍你肩膀：“赵老板彻底退场了，现在县城农贸口说起买年货，大伙头一个念你名字！”',
        options: [
          {
            label: '挂上自家大红灯笼，迎接最后两天除夕井喷！',
            tags: ['营收+650', '口碑+8'],
            setFlags: { zhao_ended_plain: true },
            effects: { silver: 650, turnover: 650, rep: 8 },
            toast: '农贸口客流全聚拢过来，最后冲刺势如破竹！'
          }
        ]
      };
    }

    // ---------------- 暗线 3：老宅修缮与尊严线 ----------------
    if (day === 4) {
      return {
        id: 'arc_family_1',
        arc: 'family',
        act: 1,
        badge: '暗线三 · 老宅与尊严 · 第1幕',
        title: '母亲腊月老腰伤复发，老屋瓦缝直漏寒风',
        speaker: '母亲',
        avatar: 'mother',
        mood: 'worried',
        desc: '腊月初八早晨，母亲帮着理货时突然扶着腰直不起身，偏偏老宅西厢房顶又被北风掀了两片瓦。她强忍着疼说：“别花冤枉钱，你刚起步还要留本进货……”',
        options: [
          {
            label: '生意再忙娘最大！立刻掏 340 银元请县里名医+雇匠补屋顶',
            tags: ['资金-340 精力-10', '良心+24 口碑+12', '老宅安稳'],
            setFlags: { mother_cared: true, family_act1: 'cared' },
            effects: { silver: -340, stamina: -10, conscience: 24, rep: 12 },
            toast: '母亲含泪念叨你孝顺，全村街坊都竖大拇指夸你厚道！'
          },
          {
            label: '先花 60 银元买几贴普通膏药顶着，等挣足大钱再彻底治',
            tags: ['资金-60', '保住进货本钱', '良心-16'],
            setFlags: { mother_delayed: true, family_act1: 'delayed' },
            effects: { silver: -60, conscience: -16, rep: -3 },
            toast: '母亲叹了口气自己贴上膏药，你攥紧银元心里五味杂陈。'
          }
        ]
      };
    }

    if (day === 13) {
      return {
        id: 'arc_family_2',
        arc: 'family',
        act: 2,
        badge: '暗线三 · 尊严旧债 · 第2幕',
        title: '亲戚聚会，二舅提起当年借的 880 银元旧债',
        speaker: '二舅',
        avatar: 'uncle',
        mood: 'stern',
        desc: '三年前家里最难时向二舅借过 880 银元。如今听说你赶大集有了起色，二舅在亲戚饭桌上敲着筷子笑里藏刀：“听说大外甥发财啦？当年那笔救命账是不是该念念啦？”',
        options: [
          {
            label: '当场连本带利拍出 960 银元再添两盒年礼，挺直腰杆还清！',
            tags: ['资金-960(可补)', '良心+22 口碑+16', '扬眉吐气'],
            setFlags: { debt_paid: true, family_act2: 'paid' },
            effects: { payDebt: 960, conscience: 22, rep: 16 },
            toast: '满桌亲戚刮目相看！二舅红着脸把两盒年礼又塞回给你！'
          },
          {
            label: '先还 450 银元立下字据，腊月廿八前连息结清',
            tags: ['资金-450', '保周转', '良心+6 口碑+4'],
            setFlags: { debt_partial: true, family_act2: 'partial' },
            effects: { silver: -450, conscience: 6, rep: 4 },
            toast: '有借有还，二舅点点头也没再为难你。'
          },
          {
            label: '装穷哭诉生意难做，含糊推脱先赖着不还',
            tags: ['零花销', '良心-22 口碑-12', '伤了亲情'],
            setFlags: { debt_dodged: true, family_act2: 'dodged' },
            effects: { conscience: -22, rep: -12 },
            toast: '亲戚们暗暗摇头，村里开始传你「见钱眼开不认账」。'
          }
        ]
      };
    }

    if (day === 19) {
      return {
        id: 'arc_family_3_temptation',
        arc: 'family',
        act: 3,
        badge: '暗线三 · 良心试金石 · 第3幕',
        title: '小年夜黑衣贩子敲门：掺次货一晚多进 3600 银元！',
        speaker: '二道贩子胡三',
        avatar: 'broker',
        mood: 'scheming',
        desc: '腊月廿三小年夜，胡三压低帽檐拉来一车暗货：“里头是注水冻货和陈年翻新腊肉，只要掺进你高价礼盒卖，神不知鬼不觉一晚净多 3600 银元！干不干？”',
        options: [
          {
            label: '当场一扫帚轰出院门！绝不坑十里八乡街坊一口年夜饭！',
            tags: ['拒绝黑利', '良心+28 口碑+18', '守住金字招牌'],
            setFlags: { clean_hands: true, tainted_goods: false },
            effects: { conscience: 28, rep: 18 },
            toast: '【清白传家】夜风凛冽，你站在门口腰杆比铁还直！'
          },
          {
            label: '利欲熏心：悄悄掺进礼盒卖给过路散客捞一把快银！',
            tags: ['立得+3600银元', '良心-48 口碑-10', '埋下暴雷隐患'],
            setFlags: { tainted_goods: true, clean_hands: false },
            effects: { silver: 3600, turnover: 3600, conscience: -48, rep: -10 },
            toast: '钱袋瞬间鼓了起来，可你整宿合不上眼，总觉外面有警笛声……'
          }
        ]
      };
    }

    if (day === 24) {
      if (f.tainted_goods) {
        return {
          id: 'arc_family_4_backfire',
          arc: 'family',
          act: 4,
          badge: '回旋镖反噬 · 次货暴雷 · 第4幕',
          title: '小年夜掺次货曝光！街坊提着礼盒上门退货！',
          speaker: '市管所老陈',
          avatar: 'chen',
          mood: 'angry',
          desc: '纸终究包不住火！城里客切开发霉翻新腊肉拍视频发了全镇群，市管所开出 1800 银元罚单，母亲红着眼把门闭上：“咱家穷过，可从没挣过昧心银子啊……”',
          options: [
            {
              label: '认罚 1800 银元并全额退赔，磕头认错挽回最后一点底线',
              tags: ['资金-1800', '口碑-20', '警钟长鸣'],
              setFlags: { family_exposed: true },
              effects: { silver: -1800, rep: -20, conscience: 8 },
              toast: '【回旋镖反噬】贪一时快银，毁了二十天辛苦攒下的口碑！'
            },
            {
              label: '死扛硬狡辩只交 900 罚款，铁了心走暴发户黑路',
              tags: ['资金-900', '口碑-35 良心-25', '毁誉参半'],
              setFlags: { family_exposed: true, shameless_tycoon: true },
              effects: { silver: -900, rep: -35, conscience: -25 },
              toast: '钱保住了一半，可十里八乡再没人愿叫你一声好掌柜。'
            }
          ]
        };
      }

      if (f.mother_cared && f.debt_paid && f.clean_hands) {
        return {
          id: 'arc_family_4_glory',
          arc: 'family',
          act: 4,
          badge: '回旋镖大团圆 · 金匾加身 · 第4幕',
          title: '老宅修葺一新！全村敲锣送来「十里八乡良心金匾」！',
          speaker: '母亲',
          avatar: 'mother',
          mood: 'happy',
          desc: '腊月廿八清晨，腰伤痊愈的母亲笑着推开翻新红漆大门！老支书领着全村乡亲敲锣打鼓抬来一块烫金大匾——孝亲、守信、绝不卖次货，你成了十里八乡口口相传的活招牌！',
          options: [
            {
              label: '扶母亲亲手揭红绸挂金匾，全集乡亲排长龙抢购年货！',
              tags: ['营收+2800', '口碑拉满 良心+20', '解锁神话资格'],
              setFlags: { family_glory: true },
              effects: { silver: 2800, turnover: 2800, rep: 25, conscience: 20, stamina: 20 },
              toast: '【老宅尊严线大圆满】良心金匾高挂，除夕前夜全城疯抢！'
            }
          ]
        };
      }

      return {
        id: 'arc_family_4_warm',
        arc: 'family',
        act: 4,
        badge: '暗线三终章 · 暖冬归家 · 第4幕',
        title: '母亲包好腊月廿八团圆饺子，盼你平安收官',
        speaker: '母亲',
        avatar: 'mother',
        mood: 'happy',
        desc: '虽然这一路起起伏伏留了些遗憾，母亲还是为你备好热饺子和新棉袄：“明儿就是腊月廿九最后一天，稳稳收完账回家过年！”',
        options: [
          {
            label: '吃碗热饺子，攒足劲冲刺除夕收官之战！',
            tags: ['精力+22', '口碑+8', '营收+680'],
            setFlags: { family_warm_end: true },
            effects: { stamina: 22, rep: 8, silver: 680, turnover: 680 },
            toast: '家的温度是最硬的底气，明日全力收官！'
          }
        ]
      };
    }

    return null;
  }

  AIGCUtils.StoryData = {
    AVATARS: AVATARS,
    getStoryNodeForDay: getStoryNodeForDay
  };
})();
