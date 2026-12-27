(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 3条跨天回旋镖深度暗线（共12个剧情节点，完全由 storyFlags 驱动因果闭环！）
  var STORY_ARCS = [
    {
      id: 'critic_arc',
      name: '暗线一 · 微服老编辑的锅气考',
      character: 'editor_zhou',
      summary: '城报美食专栏老编辑微服私访，从一碗蛋炒饭起见证你25天厨魂。',
      days: [4, 9, 14, 22]
    },
    {
      id: 'chef_arc',
      name: '暗线二 · 主厨被挖与20桌婚宴',
      character: 'chef_qiang',
      summary: '对家重金挖角主厨阿强，20桌婚宴前夜见人心与硬本事。',
      days: [6, 10, 16, 23]
    },
    {
      id: 'premade_arc',
      name: '暗线三 · 预制料理包的快利诱惑',
      character: 'agent_qian',
      summary: '快鲜链加盟商步步紧逼，守住铁锅现炒还是借料理包套利？',
      days: [7, 12, 18, 21]
    }
  ];

  // 12个跨天暗线剧情节点（每个节点可根据前期 storyFlags 动态分叉）
  var STORY_NODES = [
    // ================= 暗线1：微服私访的美食专栏老编辑（Day 4 / 9 / 14 / 22） =================
    {
      id: 'critic_act1',
      arcId: 'critic_arc',
      act: 1,
      day: 4,
      resolve: function () {
        return {
          speaker: 'editor_zhou',
          mood: 'serious',
          arcBadge: '暗线一 · 第1幕',
          title: '角落老先生单点蛋炒饭与青椒肉丝',
          desc: '一位穿洗白中山装、戴老花镜的老爷子独自坐到最不起眼的塑料桌边，只点两道最便宜也最考验火候基本功的家常菜：黄金蛋炒饭、青椒肉丝。',
          choices: [
            {
              text: '亲自洗锅润油，猛火现炒出粒粒跳米香',
              tags: ['精力-8', '口碑+6', '良心+8', '埋下暗线'],
              fx: { energy: -8, reputation: 6, integrity: 8, setFlags: { critic_wokhei: true }, unlockRecipe: 'pepper_pork' },
              toast: '老爷子扒完最后一粒饭，悄悄在笔记本写下「火候通透」四字！'
            },
            {
              text: '添一勺猪油再赠碗老火骨汤表心意',
              tags: ['资金-25', '精力-8', '口碑+8', '埋下暗线'],
              fx: { wallet: -25, energy: -8, reputation: 8, integrity: 10, setFlags: { critic_wokhei: true, critic_heart: true }, unlockRecipe: 'pepper_pork' },
              toast: '老爷子端起热汤连连点头，临走特意记下了你的店名！'
            },
            {
              text: '午市太忙，用焖剩的隔夜饭草草烩一盘',
              tags: ['精力+4', '口碑-4', '埋下暗线'],
              fx: { energy: 4, reputation: -4, integrity: -8, setFlags: { critic_shortcut: true } },
              toast: '老爷子只尝了两口便搁下筷子，摇摇头结账离去……'
            }
          ]
        };
      }
    },
    {
      id: 'critic_act2',
      arcId: 'critic_arc',
      act: 2,
      day: 9,
      resolve: function (flags) {
        if (flags.critic_wokhei) {
          return {
            speaker: 'editor_zhou',
            mood: 'happy',
            arcBadge: '暗线一 · 回旋镖！',
            title: '【因果应验】周老爷子带老饕团回访',
            desc: '第4天那位中山装老先生竟是《城报》美食主笔周老！他对你那盘现炒锅气念念不忘，特意带两位老饕来试招牌硬菜，还私下指点了你明厨陈列诀窍！',
            choices: [
              {
                text: '端上当季活河虾与辣子鸡全力以赴',
                tags: ['精力-8', '营业额+520', '口碑+10', '稳固暗线'],
                fx: { energy: -8, revenue: 520, reputation: 10, integrity: 5, setFlags: { critic_impressed: true } },
                toast: '周老拍案叫绝：「下周城报美食专刊，我要给你留整版位置！」'
              },
              {
                text: '谦逊请教火候秘方并免单酬谢知己',
                tags: ['资金-60', '口碑+14', '良心+8'],
                fx: { wallet: -60, reputation: 14, integrity: 8, setFlags: { critic_impressed: true, critic_mentor: true } },
                toast: '周老爽朗大笑，把三十年评菜心得全盘托出，口碑直冲云霄！'
              }
            ]
          };
        }
        return {
          speaker: 'editor_zhou',
          mood: 'angry',
          arcBadge: '暗线一 · 回旋镖！',
          title: '【因果应验】城报豆腐块点名失了锅气',
          desc: '第4天你敷衍的那位老人竟是《城报》美食老编辑周老！今天早报角落登出一篇短评《街角小馆莫忘灶头魂》，虽未直呼其名，熟客一眼认出是你家！',
          choices: [
            {
              text: '登门诚恳致歉，邀周老择日再来暗访雪耻',
              tags: ['资金-80', '精力-10', '口碑+5', '挽回暗线'],
              fx: { wallet: -80, energy: -10, reputation: 5, integrity: 8, setFlags: { critic_redemption: true } },
              toast: '周老叹道：「肯认错的掌柜还有救，五天后我再来吃一碗蛋炒饭！」'
            },
            {
              text: '不理文人酸话，闷头自己做散客生意',
              tags: ['口碑-10', '良心-4'],
              fx: { reputation: -10, integrity: -4, setFlags: { critic_lost: true } },
              toast: '不少慕名老饕转头去了别家，客流冷清了好几成。'
            }
          ]
        };
      }
    },
    {
      id: 'critic_act3',
      arcId: 'critic_arc',
      act: 3,
      day: 14,
      resolve: function (flags) {
        if (flags.critic_impressed || flags.critic_wokhei) {
          return {
            speaker: 'editor_zhou',
            mood: 'happy',
            arcBadge: '暗线一 · 爆发回旋镖！',
            title: '【整版头条】《三尺铁锅里的真锅气》引爆全城',
            desc: '清晨报亭刚开门，周老撰写的整版美食专访刷爆全城朋友圈！你从4张塑料桌起坚持现炒的故事感动无数食客，还没到十一点门口已经排起长龙！',
            choices: [
              {
                text: '限量发号保品质，每桌必出黄金锅气！',
                tags: ['营业额+1450', '口碑+12', '良心+8'],
                fx: { revenue: 1450, reputation: 12, integrity: 8, setFlags: { critic_featured: true } },
                toast: '全城寻味客蜂拥打卡！好评如潮，你一跃成为老城区头牌名店！'
              },
              {
                text: '加摆翻台桌全员冲刺接满这波泼天客流',
                tags: ['精力-16', '营业额+1850', '口碑+6'],
                fx: { energy: -16, revenue: 1850, reputation: 6, setFlags: { critic_featured: true } },
                toast: '单日流水直破天际！虽然累到腿软但账本厚了一大摞！'
              }
            ]
          };
        }
        if (flags.critic_redemption) {
          return {
            speaker: 'editor_zhou',
            mood: 'happy',
            arcBadge: '暗线一 · 雪耻回旋镖！',
            title: '【复评翻盘】周老二次暗访吃出真功夫',
            desc: '周老如约微服复评，见你亲自在灶前把一盘青椒肉丝炒得锅气腾腾、鲜嫩断生，终于欣慰点头，补发一篇《浪子回头锅气归来》！',
            choices: [
              {
                text: '立誓从此每盘菜绝不糊弄！',
                tags: ['营业额+980', '口碑+14', '良心+10'],
                fx: { revenue: 980, reputation: 14, integrity: 10, setFlags: { critic_featured: true } },
                toast: '成功雪耻逆袭！口碑瞬间回暖，订桌电话响个不停！'
              }
            ]
          };
        }
        return {
          speaker: 'aunt_li',
          mood: 'worried',
          arcBadge: '暗线一 · 余波',
          title: '隔壁酒楼登上了城报美食头条',
          desc: '周老把原本可能留给你的整版专栏给了别家老店，人家门口排起长队，街坊李婶替你直叹气。',
          choices: [
            {
              text: '苦练手艺发奋追赶，用实打实菜品挽回客流',
              tags: ['精力-10', '口碑+6', '营业额+320'],
              fx: { energy: -10, reputation: 6, revenue: 320 },
              toast: '亡羊补牢犹未晚，老街坊依然盼着你把招牌擦亮！'
            }
          ]
        };
      }
    },
    {
      id: 'critic_act4',
      arcId: 'critic_arc',
      act: 4,
      day: 22,
      resolve: function (flags) {
        if (flags.critic_featured && !flags.used_premade) {
          return {
            speaker: 'editor_zhou',
            mood: 'happy',
            arcBadge: '暗线一 · 终章加冕',
            title: '周老举荐本店参评「传世老字号金匾」',
            desc: '见你二十余日始终守住现炒底线，周老郑重递来推荐函：「全城能把塑料桌小摊做到满汉气度的，唯有你一家！三天后终局宴，我亲自为你题词！」',
            choices: [
              {
                text: '双手接过推荐函，誓夺满汉食神金匾！',
                tags: ['口碑+10', '营业额+1200', '神话条件+1'],
                fx: { reputation: 10, revenue: 1200, integrity: 8, setFlags: { critic_crown: true } },
                toast: '已获得美食界泰斗背书，神话结局近在咫尺！'
              }
            ]
          };
        }
        return {
          speaker: 'editor_zhou',
          mood: 'serious',
          arcBadge: '暗线一 · 终章回响',
          title: '周老退休前最后一次来吃晚饭',
          desc: '周老感叹市井餐饮风起云涌，临走赠你一句话：「流水起落是一时的，食客记在舌尖的锅气才是一辈子的。」',
          choices: [
            {
              text: '铭记教诲，专心冲刺第25天终局收官',
              tags: ['口碑+6', '精力+10'],
              fx: { reputation: 6, energy: 10 },
              toast: '心境通透了许多，准备迎接最终酒楼收官大考！'
            }
          ]
        };
      }
    },

    // ================= 暗线2：主厨被挖与婚宴20桌生死考（Day 6 / 10前夕 / 16 / 23） =================
    {
      id: 'chef_act1',
      arcId: 'chef_arc',
      act: 1,
      day: 6,
      resolve: function () {
        return {
          speaker: 'chef_qiang',
          mood: 'worried',
          arcBadge: '暗线二 · 第1幕',
          title: '对家「金鼎轩」私下高薪挖角阿强',
          desc: '打烊后阿强欲言又止——他老家母亲做手术急需一笔钱，恰逢对街金鼎轩老板开出翻倍月薪来挖他，还点名要他第10天前夜跳槽！',
          choices: [
            {
              text: '当场预支两百帮衬家事，再许诺营业分红',
              tags: ['资金-200', '良心+10', '口碑+5', '埋下忠义暗线'],
              fx: { wallet: -200, integrity: 10, reputation: 5, setFlags: { chef_loyal: true } },
              toast: '阿强攥紧工钱眼眶通红：「掌柜的恩情，我拿一辈子灶头手艺还！」'
            },
            {
              text: '抓紧教徒弟小豆练核心火候做双保险',
              tags: ['精力-12', '资金-60', '埋下备手暗线'],
              fx: { energy: -12, wallet: -60, setFlags: { apprentice_trained: true } },
              toast: '连熬两晚带小豆苦练颠勺，后厨多了一张顶梁柱底牌！'
            },
            {
              text: '冷面甩合同：爱干不干，走人扣当月薪',
              tags: ['资金+0', '良心-8', '埋下危机暗线'],
              fx: { integrity: -8, setFlags: { chef_cold: true } },
              toast: '阿强沉默收拾好刀具袋，后厨气氛瞬间降到冰点……'
            }
          ]
        };
      }
    },
    {
      id: 'chef_act2',
      arcId: 'chef_arc',
      act: 2,
      day: 10,
      resolve: function (flags) {
        if (flags.chef_loyal) {
          return {
            speaker: 'chef_qiang',
            mood: 'happy',
            arcBadge: '暗线二 · 忠义回旋镖！',
            title: '【因果应验】阿强怒拒三倍薪水死守婚宴！',
            desc: '张家20桌婚宴前夜，金鼎轩开出三倍高薪加违约金挖人！阿强当场把对方的红包拍回桌上：「我掌柜在我最难时救过急，这20桌婚宴我拼命也要干漂亮！」他还喊来两位老乡帮厨！',
            choices: [
              {
                text: '兄弟同心！双灶齐开迎战20桌婚宴大考',
                tags: ['精力+15', '鲜度+10', '口碑+8'],
                fx: { energy: 15, freshness: 10, reputation: 8, setFlags: { chef_stayed: true } },
                toast: '军心大振！备菜与火力全部就位，稳操胜券！'
              }
            ]
          };
        }
        return {
          speaker: 'chef_qiang',
          mood: 'shock',
          arcBadge: '暗线二 · 挖角回旋镖！',
          title: '【突发变故】大厨连夜跳槽，明日20桌婚宴告急！',
          desc: '凌晨收到阿强留信，他被金鼎轩重金挖走并带走了两名配菜！可天亮后张家20桌喜宴的宾客就要落座，违约不仅赔钱更会彻底砸穿街角招牌！',
          choices: [
            {
              text: flags.apprentice_trained ? '喊上出师的小豆亲自掌主灶硬扛！' : '老子从塑料桌炒起怕过谁！亲自上灶救场！',
              tags: [flags.apprentice_trained ? '精力-8' : '精力-16', '口碑+10', '孤勇封神'],
              fx: { energy: flags.apprentice_trained ? -8 : -16, reputation: 10, integrity: 8, setFlags: { solo_hero: true } },
              toast: flags.apprentice_trained ? '小豆切配行云流水，你亲自掌勺镇住全场！' : '你系紧围裙点燃猛火，整条老街都为你的硬气屏息！'
            }
          ]
        };
      }
    },
    {
      id: 'chef_act3',
      arcId: 'chef_arc',
      act: 3,
      day: 16,
      resolve: function (flags) {
        if (flags.chef_stayed) {
          return {
            speaker: 'chef_qiang',
            mood: 'happy',
            arcBadge: '暗线二 · 黄金回旋镖！',
            title: '阿强献上传家秘方「金汤聚宝佛跳墙」',
            desc: '经此一役，阿强彻底把饭馆当成自己家，熬了三个通宵改良出适合大酒楼的镇楼大菜，张家新郎还把全镇企业庆功宴全介绍给了你！',
            choices: [
              {
                text: '录入镇店菜谱并正式立阿强为行政总厨',
                tags: ['营业额+1350', '口碑+10', '解镇楼菜谱'],
                fx: { revenue: 1350, reputation: 10, integrity: 6, unlockRecipe: 'buddha_jumps', setFlags: { master_team: true } },
                toast: '解锁压轴秘方「金汤聚宝佛跳墙」，酒楼声望直逼巅峰！'
              }
            ]
          };
        }
        return {
          speaker: 'chef_qiang',
          mood: 'worried',
          arcBadge: '暗线二 · 反转回旋镖！',
          title: '金鼎轩全是料理包，阿强愧疚登门求归',
          desc: '原来金鼎轩挖阿强只是为了借名头，后厨全逼着热料理包，阿强气得辞职，提着老铁勺红着脸回到你店门口：「掌柜，只要肯收留，我不要分红也愿意打下手。」',
          choices: [
            {
              text: '既往不咎重新聘回，共研镇楼大菜',
              tags: ['精力+12', '口碑+8', '解镇楼菜谱'],
              fx: { energy: 12, reputation: 8, integrity: 8, unlockRecipe: 'buddha_jumps', setFlags: { master_team: true } },
              toast: '将相重逢！阿强拿出压箱底绝活，解锁「金汤聚宝佛跳墙」！'
            },
            {
              text: '好马不吃回头草，继续重用小豆自己掌舵',
              tags: ['资金+350', '口碑+4'],
              fx: { wallet: 350, reputation: 4 },
              toast: '你已练就一身铁腕掌勺功夫，后厨规矩从此更加严明！'
            }
          ]
        };
      }
    },
    {
      id: 'chef_act4',
      arcId: 'chef_arc',
      act: 4,
      day: 23,
      resolve: function (flags) {
        return {
          speaker: 'uncle_zhang',
          mood: 'happy',
          arcBadge: '暗线二 · 终章回旋镖',
          title: '对家金鼎轩撑不住，老板登门想转让旺铺',
          desc: '曾经高薪挖角抢客的金鼎轩因失了手艺门可罗雀，老板如今拎着钥匙上门，愿意低价把隔壁临街两层旺铺盘给你扩建成超级旗舰酒楼！',
          choices: [
            {
              text: '果断盘下打通门面，冲击五阶传世大酒楼！',
              tags: ['资金-900', '营业额+2400', '口碑+12'],
              fx: { wallet: -900, revenue: 2400, reputation: 12, setFlags: { rival_defeated: true } },
              toast: '两铺合璧灯火冲天！整条街角从此唯你独尊！'
            },
            {
              text: '稳健守本不盲目扩张，把现店打磨到极致',
              tags: ['口碑+10', '精力+14', '良心+6'],
              fx: { reputation: 10, energy: 14, integrity: 6, setFlags: { rival_defeated: true } },
              toast: '小而精、稳而久，老客排队宁等两小时也要吃你这口锅气！'
            }
          ]
        };
      }
    },

    // ================= 暗线3：预制菜加盟商游说（Day 7 / 12 / 18 / 21） =================
    {
      id: 'premade_act1',
      arcId: 'premade_arc',
      act: 1,
      day: 7,
      resolve: function () {
        return {
          speaker: 'agent_qian',
          mood: 'smug',
          arcBadge: '暗线三 · 第1幕',
          title: '快鲜链钱总开豪车推销「3分钟料理包」',
          desc: '西装革履的钱总递来鎏金名片：「老板何必天不亮跑菜场？用我们红烧肉、辣子鸡料理包，热水烫三分钟出餐，不用大厨、零损耗、利润直接翻倍！」',
          choices: [
            {
              text: '断然拒绝！现炒锅气才是中华饭馆的魂',
              tags: ['口碑+8', '良心+14', '埋下正道暗线'],
              fx: { reputation: 8, integrity: 14, setFlags: { refused_premade: true } },
              toast: '钱总冷笑离去：「哼，看你这股倔劲能扛几天房租！」'
            },
            {
              text: '只采购合规卤料基础底汤，主菜全现炒',
              tags: ['资金+180', '精力+8', '埋下折中暗线'],
              fx: { wallet: 180, energy: 8, integrity: 2, setFlags: { hybrid_craft: true } },
              toast: '省下了熬基础底料的时间，同时守住了铁锅现炒的核心底线。'
            },
            {
              text: '暗中进一批料理包顶高峰期省人工',
              tags: ['资金+480', '精力+16', '良心-18', '埋下雷区暗线'],
              fx: { wallet: 480, energy: 16, integrity: -18, setFlags: { used_premade: true } },
              toast: '出餐速度快得惊人，账面利润暴涨，但后厨再也闻不到葱姜炝锅香……'
            }
          ]
        };
      }
    },
    {
      id: 'premade_act2',
      arcId: 'premade_arc',
      act: 2,
      day: 12,
      resolve: function (flags) {
        if (flags.used_premade) {
          return {
            speaker: 'aunt_li',
            mood: 'angry',
            arcBadge: '暗线三 · 暴雷回旋镖！',
            title: '【因果暴雷】老饕吃出料理包味当场拍视频！',
            desc: '常来的老食客一口嚼出红烧肉里「隔水加热的焖袋味」，掀帘一看后厨成箱料理包袋，气得当场录视频发同城圈，满厅食客一片哗然！',
            choices: [
              {
                text: '当众剪毁全部料理包免单赔礼，重拾铁锅现炒！',
                tags: ['资金-420', '口碑+4', '良心+16', '痛改前非'],
                fx: { wallet: -420, reputation: 4, integrity: 16, setFlags: { used_premade: false, premade_reformed: true, refused_premade: true } },
                toast: '你当着全厅食客把料理包全扔进垃圾桶重新燃火，老街坊总算肯再给一次机会！'
              },
              {
                text: '破罐破摔改做低价快餐，不靠老饕照样跑量',
                tags: ['资金+320', '口碑-16', '良心-14'],
                fx: { wallet: 320, reputation: -16, integrity: -14, setFlags: { premade_doubledown: true } },
                toast: '老街坊彻底寒了心再也不进门，你只剩冰冷的翻台数字。'
              }
            ]
          };
        }
        return {
          speaker: 'fish_wife',
          mood: 'happy',
          arcBadge: '暗线三 · 仗义回旋镖！',
          title: '【因果应验】钱总暗中截断干货商，菜农仗义直供',
          desc: '钱总恼羞成怒，暗中施压你的干货批发商涨价断供！没想到早市翠嫂和山里农户听说你坚决不用料理包，自发联合起来平价把头茬鲜货直接送到你后门！',
          choices: [
            {
              text: '签下「早市鲜货直供联盟」，鲜度永不掉链！',
              tags: ['鲜度+18', '口碑+10', '全库存+4'],
              fx: { freshness: 18, reputation: 10, integrity: 6, stock: { chicken: 4, shrimp: 4, pork: 4 } },
              toast: '得道多助！头茬活虾土鸡直达灶台，彻底击碎资本围堵！'
            }
          ]
        };
      }
    },
    {
      id: 'premade_act3',
      arcId: 'premade_arc',
      act: 3,
      day: 18,
      resolve: function (flags) {
        if (flags.used_premade || flags.premade_doubledown) {
          return {
            speaker: 'inspector',
            mood: 'angry',
            arcBadge: '暗线三 · 寒冬回旋镖！',
            title: '同城爆发「黑心料理包」风波，门店遭严查',
            desc: '新闻曝光快鲜链某代工厂卫生超标，整条街用过其料理包的饭馆全被拉网抽检、食客避之不及！',
            choices: [
              {
                text: '停业自查缴罚款，彻底切割快鲜链',
                tags: ['资金-680', '口碑-8', '良心+10'],
                fx: { wallet: -680, reputation: -8, integrity: 10, setFlags: { used_premade: false } },
                toast: '元气大伤，但总算保住了营业执照没被封店。'
              },
              {
                text: '背靠钱总公关兜底继续换马甲卖套餐',
                tags: ['资金+500', '口碑-14', '良心-18'],
                fx: { wallet: 500, reputation: -14, integrity: -18, setFlags: { chain_partner: true } },
                toast: '账面进账滚滚，街坊却再也不认你是当年的街角大饭馆。'
              }
            ]
          };
        }
        return {
          speaker: 'aunt_li',
          mood: 'happy',
          arcBadge: '暗线三 · 封神回旋镖！',
          title: '「料理包风波」发酵，全城食客挤爆你的明厨现炒！',
          desc: '同城多家连锁馆被曝全用料理包复热，食客们彻底觉醒，纷纷冲向坚持明厨现炒的你家饭馆：「就要看师傅甩大铁锅冒火焰才敢吃！」',
          choices: [
            {
              text: '敞开透明玻璃明厨直播颠勺，趁势冲刺巅峰！',
              tags: ['营业额+2200', '口碑+14', '良心+10'],
              fx: { revenue: 2200, reputation: 14, integrity: 10, setFlags: { wokhei_icon: true } },
              toast: '你成了全城「反预制菜现炒标杆」！排队号直接发到晚九点！'
            }
          ]
        };
      }
    },
    {
      id: 'premade_act4',
      arcId: 'premade_arc',
      act: 4,
      day: 21,
      resolve: function (flags) {
        return {
          speaker: 'agent_qian',
          mood: 'serious',
          arcBadge: '暗线三 · 终极抉择',
          title: '钱总最后一次登门：品牌控股 vs 百年匠心',
          desc: '钱总收起傲慢，摊开一份厚厚合同：「哪怕我们理念不同，但我服你把小摊干成大酒楼的本事。签了它，我出资开三十家加盟店，你当甩手董事长！」',
          choices: [
            {
              text: '撕碎加盟模版！老字号要靠一口锅气传百年',
              tags: ['良心+14', '口碑+12', '坚守食神路'],
              fx: { integrity: 14, reputation: 12, setFlags: { refused_premade: true, pure_artisan: true } },
              toast: '钱总起身敬你一杯茶：「佩服，希望三年后我还能排队吃上你亲炒的菜！」'
            },
            {
              text: '签下连锁控股协议，开启资本扩张帝国',
              tags: ['营业额+5200', '良心-20', '口碑-10'],
              fx: { revenue: 5200, integrity: -20, reputation: -10, setFlags: { chain_partner: true, used_premade: true } },
              toast: '香槟开启，连锁招牌一夜挂满全城，你的商业帝国正式起航！'
            }
          ]
        };
      }
    }
  ];

  function getStoryNodeForDay(day, flags) {
    for (var i = 0; i < STORY_NODES.length; i += 1) {
      if (STORY_NODES[i].day === day) {
        var resolved = STORY_NODES[i].resolve(flags || {});
        resolved.id = STORY_NODES[i].id;
        resolved.arcId = STORY_NODES[i].arcId;
        resolved.act = STORY_NODES[i].act;
        resolved.day = STORY_NODES[i].day;
        return resolved;
      }
    }
    return null;
  }

  AIGCUtils.StoryData = {
    STORY_ARCS: STORY_ARCS,
    STORY_NODES: STORY_NODES,
    getStoryNodeForDay: getStoryNodeForDay
  };
})();
