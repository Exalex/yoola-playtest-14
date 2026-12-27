(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 3 条跨天回旋镖深度暗线（共 12 个剧情节点，靠 storyFlags 真实记录并触发后续因果）
  // 暗线 1：夜班外卖小哥阿明（D2 -> D7 -> D12 回旋镖逆转 -> D22 专送同盟）
  // 暗线 2：贪婪房东与连锁资本（D8 涨租逼宫 -> D14 连锁砸盘 -> D19 反击筹备 -> D23 反客为主）
  // 暗线 3：阿婆的半页残缺老汤方（D5 赠残方 -> D11 良心抉择 -> D17 集齐四味草药 -> D21 阿婆见证）
  var STORY_NODES = [
    // ── 暗线 1：夜班外卖小哥阿明 ──
    {
      id: 'arc1_d2_rain',
      arcId: 'aming',
      arcName: '暗线·夜班骑手阿明',
      day: 2,
      speaker: 'aming',
      mood: 'worried',
      title: '【雨夜】冻僵的夜班小哥阿明',
      body: '暴雨浇透了巷口，外卖小哥阿明摘下滴水的黄头盔蹲在檐下数零钱，小声问：“老板，十块钱能不能只剪半碗萝卜暖暖胃？跑了一夜还没吃饭……”',
      choices: [
        {
          label: '免费多加一勺热牛杂+满满老汤',
          tags: ['资金-25', '口碑+8', '埋下人情'],
          effects: { funds: -25, stamina: -4, reputation: 8, conscience: 14 },
          setFlags: { amingHelped: true },
          unlockRecipe: 'recipe_broth_warmth',
          toast: '阿明捧着滚烫牛杂眼眶发红：“哥，这份热乎劲我阿明记在心里了！”'
        },
        {
          label: '小本生意，按十块标准只给清萝卜',
          tags: ['资金+10', '口碑-2'],
          effects: { funds: 10, reputation: -2, conscience: -4 },
          setFlags: { amingHelped: false },
          toast: '阿明默默端碗吃完，抹把脸又骑进了漆黑雨幕中。'
        }
      ]
    },
    {
      id: 'arc1_d7_station',
      arcId: 'aming',
      arcName: '暗线·夜班骑手阿明',
      day: 7,
      speaker: 'aming',
      mood: 'happy',
      title: '【因果】骑手站点的宵夜暗流',
      dynamicBody: function (flags) {
        if (flags.amingHelped) {
          return '阿明带着四五个骑手兄弟骑车停在摊前笑道：“哥，雨夜那碗牛杂我逢人就夸！我把你拉进全区骑手宵夜群了，大伙以后下晚班全奔你这来！”';
        }
        return '几个外卖小哥路过摊前看了一眼又骑去隔壁烧烤摊，阿明冲你点点头没停下。听说隔壁最近也在悄悄打听你的老汤客源。';
      },
      dynamicChoices: function (flags) {
        if (flags.amingHelped) {
          return [
            {
              label: '立规矩：全城骑手夜宵一律免费续汤',
              tags: ['资金+160', '口碑+12', '骑手力挺'],
              effects: { funds: 160, reputation: 12, conscience: 8 },
              setFlags: { amingCrew: true },
              toast: '骑手群瞬间刷屏！夜班订单猛涨，你还收获了一群全城最铁的眼线！'
            },
            {
              label: '微笑致谢，照常迎客不搞特惠',
              tags: ['资金+120', '口碑+6'],
              effects: { funds: 120, reputation: 6 },
              setFlags: { amingCrew: true },
              toast: '阿明竖起大拇指，拉着兄弟们人手一大碗金钱牛肚！'
            }
          ];
        }
        return [
          {
            label: '主动端出试吃杯拉近夜班骑手',
            tags: ['资金-60', '鲜货-8', '口碑+4'],
            effects: { funds: -60, stock: -8, reputation: 4 },
            toast: '拉回了几位夜班零客，但终究少了雨夜那份过命交情。'
          },
          {
            label: '专心守好老街堂食街坊',
            tags: ['精力+6', '口碑+2'],
            effects: { stamina: 6, reputation: 2 },
            toast: '稳扎稳打守住巷口散客。'
          }
        ];
      }
    },
    {
      id: 'arc1_d12_review_boomerang',
      arcId: 'aming',
      arcName: '暗线·夜班骑手阿明',
      day: 12,
      speaker: 'aming',
      mood: 'happy',
      title: '【回旋镖！】恶意刷差评惊天逆转',
      dynamicBody: function (flags) {
        if (flags.amingHelped) {
          return '隔壁黑心同行雇水军在同城榜狂刷三十条一星差评污蔑你用变质货！正当你焦头烂额时，街口忽然响起一片车笛——阿明带着整整三十位骑手兄弟排队亮灯实拍辟谣！';
        }
        return '隔壁黑心同行雇水军在同城榜狂刷三十条一星差评污蔑你用变质货！门口路人指指点点，无人替你发声，今晚客流眼看要断崖暴跌！';
      },
      dynamicChoices: function (flags) {
        if (flags.amingHelped) {
          return [
            {
              label: '请全站骑手兄弟喝头锅牛杂汤，全网见证清白',
              tags: ['鲜货-10', '口碑+22', '资金+280', '封神逆袭'],
              effects: { stock: -10, reputation: 22, funds: 280, conscience: 12 },
              setFlags: { amingLegend: true },
              toast: '“三十骑手力挺雨夜赠汤老板”冲上同城热榜！黑心水军反被扒皮，口碑暴涨！'
            },
            {
              label: '拍下实况保留证据，回馈骑手专属暖心卡',
              tags: ['口碑+18', '资金+220', '精力+8'],
              effects: { reputation: 18, funds: 220, stamina: 8, conscience: 10 },
              setFlags: { amingLegend: true },
              toast: '谣言不攻自破，阿明一战替你打出全城最硬的街坊信任牌！'
            }
          ];
        }
        return [
          {
            label: '咬牙拿出四百元请全街免费试吃自证清白',
            tags: ['资金-400', '鲜货-12', '口碑-4'],
            effects: { funds: -400, stock: -12, reputation: -4 },
            setFlags: { amingLegend: false },
            toast: '大出血才勉强止住谣言扩散，若当初多结善缘何至于孤立无援……'
          },
          {
            label: '硬扛差评不回应，等风波慢慢过去',
            tags: ['口碑-18', '精力-10'],
            effects: { reputation: -18, stamina: -10 },
            setFlags: { amingLegend: false },
            toast: '一星差评挂了整整三天，新客不敢上门，老汤锅冷清了一大半。'
          }
        ];
      }
    },
    {
      id: 'arc1_d22_alliance',
      arcId: 'aming',
      arcName: '暗线·夜班骑手阿明',
      day: 22,
      speaker: 'aming',
      mood: 'happy',
      title: '【终章】老街深夜专送同盟',
      dynamicBody: function (flags) {
        if (flags.amingLegend) {
          return '已升任站长的阿明抱着一摞保温箱找上门：“哥，你快开连锁总店了！咱站点愿做你的零抽成深夜专送车队，十五分钟滚烫送达全城！”';
        }
        return '夜宵外送需求暴涨，你去联系骑手站点谈配送，对方公事公办开出了不低的夜间加急配送费。';
      },
      dynamicChoices: function (flags) {
        if (flags.amingLegend) {
          return [
            {
              label: '击掌结盟！成立“老街热汤专送队”',
              tags: ['资金+420', '口碑+12', '客单永久+15%'],
              effects: { funds: 420, reputation: 12, conscience: 8 },
              setFlags: { amingAlliance: true },
              toast: '阿明带队立誓：“当年你暖了我的胃，如今我护你开遍全城！”'
            },
            {
              label: '出资为站点添置挡风被和热茶桶',
              tags: ['资金-120', '口碑+18', '良心+15'],
              effects: { funds: -120, reputation: 18, conscience: 15 },
              setFlags: { amingAlliance: true },
              toast: '全城都在传老街牛杂摊的仁义佳话，品牌美誉度直冲顶峰！'
            }
          ];
        }
        return [
          {
            label: '付夜间加急配送费拓展外送单',
            tags: ['资金-180', '口碑+5'],
            effects: { funds: -180, reputation: 5 },
            toast: '勉强铺开了外送渠道，利润薄了不少。'
          },
          {
            label: '放弃外送，专注堂食体验',
            tags: ['精力+8', '口碑+2'],
            effects: { stamina: 8, reputation: 2 },
            toast: '守住堂食翻台，稳健迎战终局。'
          }
        ];
      }
    },

    // ── 暗线 2：贪婪房东与连锁资本 ──
    {
      id: 'arc2_d8_rent_hike',
      arcId: 'landlord',
      arcName: '暗线·骑楼房东与资本',
      day: 8,
      speaker: 'landlord',
      mood: 'smug',
      title: '【逼宫】贪婪房东狮子大开口涨租三倍',
      body: '见你摊位天天大排长龙，包租公强叔摇着大金链堵在门口：“后生仔，我这骑楼黄金口岸别人出三倍价抢呢！第十天起房租翻三倍，交不出就卷铺盖滚蛋！”',
      choices: [
        {
          label: '硬气放话：研发爆品牛杂煲拉高翻台迎战',
          tags: ['精力-14', '口碑+8', '立下商战线'],
          effects: { stamina: -14, reputation: 8 },
          setFlags: { landlordPath: 'pot_innovation' },
          unlockRecipe: 'recipe_claypot_offal',
          toast: '强叔冷哼离去，你当夜潜心研发“砂锅牛杂煲”，誓要靠硬实力站稳骑楼！'
        },
        {
          label: '咬牙交260元意向金，立誓攒钱买断铺面',
          tags: ['资金-260', '口碑+6', '买断伏笔'],
          effects: { funds: -260, reputation: 6 },
          setFlags: { landlordPath: 'buyout_plan' },
          toast: '你签下优先买断意向书：“强叔，总有一天这间骑楼写我的名字！”'
        },
        {
          label: '忍气吞声先塞360元好处费求暂缓',
          tags: ['资金-360', '口碑-4'],
          effects: { funds: -360, reputation: -4 },
          setFlags: { landlordPath: 'submit' },
          toast: '强叔揣着钞票得意大笑，胃口反而被喂得更大了。'
        }
      ]
    },
    {
      id: 'arc2_d14_capital_attack',
      arcId: 'landlord',
      arcName: '暗线·骑楼房东与资本',
      day: 14,
      speaker: 'capital',
      mood: 'smug',
      title: '【商战】资本连锁斜对面半价砸盘',
      body: '礼炮震天响！资本注资的连锁品牌“大牛坊”竟在斜对面豪华开业，全场五折狂撒传单，强叔还在一旁眉开眼笑给人家剪彩！',
      choices: [
        {
          label: '死磕祖传老汤品质：门口摆双锅请老广盲测',
          tags: ['鲜货-14', '口碑+16', '老汤+2年'],
          effects: { stock: -14, reputation: 16, brothAge: 2, conscience: 10 },
          setFlags: { capitalCounter: 'quality' },
          toast: '食客一口喝出大牛坊中央厨房冻货味，哄笑着全排回你家门前！'
        },
        {
          label: '推出夜宵限定“蒜香牛杂煲”错位反杀',
          tags: ['资金-200', '精力-12', '资金+260', '口碑+12'],
          effects: { funds: 60, stamina: -12, reputation: 12 },
          setFlags: { capitalCounter: 'product' },
          toast: '深夜砂锅香气飘过马路，把对面半价食客的魂都勾了过来！'
        },
        {
          label: '咬牙跟着半价对拼价格战',
          tags: ['资金-320', '精力-16', '口碑+3'],
          effects: { funds: -320, stamina: -16, reputation: 3 },
          setFlags: { capitalCounter: 'price_war' },
          toast: '伤敌八百自损一千，双方都烧得气喘吁吁。'
        }
      ]
    },
    {
      id: 'arc2_d19_capital_crack',
      arcId: 'landlord',
      arcName: '暗线·骑楼房东与资本',
      day: 19,
      speaker: 'capital', mood: 'angry',
      title: '【转折】资本连锁冻货穿帮客流崩盘',
      dynamicBody: function (flags) {
        if (flags.capitalCounter === 'quality' || flags.capitalCounter === 'product') {
          return '斜对面“大牛坊”取消半价补贴后原形毕露，冷库冻货腥气冲天，顾客骂声一片！强叔急得团团转，怕对面退租断了租金！';
        }
        return '价格战拖垮了两边利润，斜对面大牛坊也在悄悄缩减份量，骑楼街坊都在观望谁能笑到最后。';
      },
      dynamicChoices: function (flags) {
        return [
          {
            label: '趁势推出“老街会员老汤壶”，锁死全街回头客',
            tags: ['资金+280', '口碑+10', '精力-8'],
            effects: { funds: 280, reputation: 10, stamina: -8 },
            setFlags: { capitalWeakened: true },
            toast: '老街坊人手一把保温汤壶，你彻底稳坐骑楼第一把交椅！'
          },
          {
            label: '暗中联系房东大业主，摸清对面转让底价',
            tags: ['资金-100', '口碑+4', '反客为主底牌'],
            effects: { funds: -100, reputation: 4 },
            setFlags: { capitalWeakened: true, scoutedBuyout: true },
            toast: '你摸清了对面欠租急转的底牌，只待最后时机一击反客为主！'
          }
        ];
      }
    },
    {
      id: 'arc2_d23_reverse_buyout',
      arcId: 'landlord',
      arcName: '暗线·骑楼房东与资本',
      day: 23,
      speaker: 'landlord',
      mood: 'shocked',
      title: '【回旋镖终章！】反客为主拿下整排骑楼',
      dynamicBody: function (flags) {
        if (flags.landlordPath === 'buyout_plan' || flags.scoutedBuyout || flags.capitalCounter === 'quality') {
          return '“大牛坊”彻底关门跑路，强叔连夜赔着笑脸拎着茶叶来敲门：“老板，以前是我强叔有眼无珠！斜对面那间精装大铺我愿打六折转租给你，甚至连同老铺一起签长约！”';
        }
        return '“大牛坊”灰溜溜撤场，强叔收起傲慢，试探着问你要不要接下对面的空铺扩店。';
      },
      dynamicChoices: function (flags) {
        var discountCost = (flags.landlordPath === 'buyout_plan' || flags.scoutedBuyout) ? 480 : 750;
        return [
          {
            label: '豪气拿下双铺连通，挂起连锁总店金匾！',
            tags: ['资金-' + discountCost, '口碑+18', '击败资本'],
            effects: { funds: -discountCost, reputation: 18, totalRevenueBonus: 900 },
            setFlags: { capitalDefeated: true },
            toast: '从三轮小摊到打通双骑楼旗舰！强叔递钥匙时手都在抖，街坊掌声雷动！'
          },
          {
            label: '不贪大，压价重签五年低租保住本摊利润',
            tags: ['资金+350', '口碑+8', '稳守老铺'],
            effects: { funds: 350, reputation: 8 },
            setFlags: { capitalDefeated: false },
            toast: '强叔不敢再提涨租半个字，你以低租稳握高毛利资金流！'
          }
        ];
      }
    },

    // ── 暗线 3：阿婆的半页残缺老汤方 ──
    {
      id: 'arc3_d5_granny_recipe',
      arcId: 'granny',
      arcName: '暗线·阿婆的残缺老汤方',
      day: 5,
      speaker: 'granny',
      mood: 'warm',
      title: '【秘方】巷尾陈阿婆赠半页残方',
      body: '守摊四十年的陈阿婆拄拐走来，颤巍巍递来半页油渍泛黄的宣纸：“我看你肯凌晨洗鲜肺、不放黑心碱。这是我家传百岁老汤方，还缺四味草药秘料，切记——万不可贪快加香精！”',
      choices: [
        {
          label: '郑重接过残方，高价收第一味【新会十年陈皮】',
          tags: ['资金-120', '老汤+2年', '秘料1/4', '良心+12'],
          effects: { funds: -120, brothAge: 2, reputation: 8, conscience: 12 },
          setFlags: { grannyTrust: true, herbsCount: 1 },
          unlockRecipe: 'recipe_chenpi',
          toast: '陈皮入锅清香解腻！你发誓一定要寻齐四味失传秘料，复兴百年真骨汤！'
        },
        {
          label: '先收好方子，日后手头宽裕再寻药材',
          tags: ['老汤+1年', '口碑+4'],
          effects: { brothAge: 1, reputation: 4, conscience: 4 },
          setFlags: { grannyTrust: true, herbsCount: 0 },
          toast: '阿婆点点头，叮嘱你守住本心。'
        }
      ]
    },
    {
      id: 'arc3_d11_chemical_temptation',
      arcId: 'granny',
      arcName: '暗线·阿婆的残缺老汤方',
      day: 11,
      speaker: 'capital',
      mood: 'smug',
      title: '【良心抉择】一滴香增香剂 vs 阳春砂仁',
      body: '化工厂业务员神秘兮兮塞来一桶“百味牛骨香精”：“一滴飘香两条街，省下九成牛骨钱！”与此同时，老药铺来信说有正宗【阳春砂仁】和【紫草果】，但要价不菲。',
      choices: [
        {
          label: '把香精泼进下水道！重金买阳春砂仁与草果慢熬',
          tags: ['资金-210', '良心+22', '老汤+3年', '秘料+2'],
          effects: { funds: -210, conscience: 22, brothAge: 3, reputation: 10 },
          setFlags: { usedAdditive: false, herbsAdd: 2 },
          unlockRecipe: 'recipe_sharen',
          toast: '药香渗进骨髓，真骨慢熬出的醇厚回甘绝非化工香精能比！'
        },
        {
          label: '扛不住成本压力，偷偷掺半勺增香剂捞快利',
          tags: ['资金+420', '良心-36', '埋下暗访大雷'],
          effects: { funds: 420, conscience: -36, reputation: -4 },
          setFlags: { usedAdditive: true },
          toast: '香味确实刺鼻冲天、当晚多赚一笔，但你心里隐隐发虚，不敢抬头看陈阿婆。'
        }
      ]
    },
    {
      id: 'arc3_d17_final_herb',
      arcId: 'granny',
      arcName: '暗线·阿婆的残缺老汤方',
      day: 17,
      speaker: 'granny',
      mood: 'happy',
      title: '【秘料大成】寻找最后一味广藿香',
      dynamicBody: function (flags) {
        if (!flags.usedAdditive && (flags.herbsCount || 0) >= 2) {
          return '百年中药行掌柜听闻你泼掉化工香精的骨气，特意把压箱底的陈年【岭南广藿香】请了出来：“只有真守本心的匠人，配得上凑齐阿婆的四味老汤！”';
        }
        return '老药铺里摆着最后一味【岭南广藿香】，但掌柜见你先前汤底风评有异或收集不全，开出了高昂的试药价。';
      },
      dynamicChoices: function (flags) {
        var ready = !flags.usedAdditive && (flags.herbsCount || 0) >= 2;
        if (ready) {
          return [
            {
              label: '齐聚四味秘料！开坛合炼【百岁真骨老汤】',
              tags: ['资金-180', '老汤+4年', '单价永久+30%', '秘方圆满'],
              effects: { funds: -180, brothAge: 4, reputation: 16, conscience: 14 },
              setFlags: { herbsCount: 4, fullRecipe: true },
              unlockRecipe: 'recipe_full_master',
              toast: '四味古法草药融于一锅！金汤开沸十里飘香，全菜品身价永久飙升 30%！'
            },
            {
              label: '请陈阿婆亲自掌勺点化第一勺开锅汤',
              tags: ['资金-220', '口碑+20', '秘方圆满'],
              effects: { funds: -220, brothAge: 4, reputation: 20, conscience: 18 },
              setFlags: { herbsCount: 4, fullRecipe: true },
              unlockRecipe: 'recipe_full_master',
              toast: '陈阿婆热泪盈眶：“四十年老汤没断在我手里，老街有传人了！”'
            }
          ];
        }
        return [
          {
            label: '花高价补买广藿香尽力挽回汤底',
            tags: ['资金-280', '老汤+2年', '良心+10'],
            effects: { funds: -280, brothAge: 2, conscience: 10, reputation: 5 },
            setFlags: { herbsAdd: 1 },
            toast: '老汤醇厚度回升不少，但距离完美古方还差最后一口纯正火候。'
          },
          {
            label: '放弃高价草药，靠常规卤料继续冲业绩',
            tags: ['资金+80', '精力+6'],
            effects: { funds: 80, stamina: 6 },
            toast: '守住手头利润，专心应付每日晚市翻台。'
          }
        ];
      }
    },
    {
      id: 'arc3_d21_granny_blessing',
      arcId: 'granny',
      arcName: '暗线·阿婆的残缺老汤方',
      day: 21,
      speaker: 'granny',
      mood: 'warm',
      title: '【传承】老街牌匾题字日',
      dynamicBody: function (flags) {
        if (flags.michelinKey) {
          return '美食纪录片播出次日，街坊排到三百米外！陈阿婆把珍藏的纯铜“金剪”交到你手上：“孩子，老街牛杂的名号，以后交给你带向全城了！”';
        }
        return '临近连锁开业冲刺，陈阿婆坐在巷口看着你热火朝天的档口，叮嘱你无论开多少家分店，第一口鲜汤绝不能变味。';
      },
      dynamicChoices: function (flags) {
        return [
          {
            label: '接过传承，立誓“百店同锅真骨鲜料”',
            tags: ['口碑+12', '老汤+2年', '精力+10'],
            effects: { reputation: 12, brothAge: 2, stamina: 10, conscience: 10 },
            toast: '初心如磐，老街烟火化作冲向百年连锁的最强底气！'
          },
          {
            label: '为阿婆在店里留出永久专座与终身热汤',
            tags: ['口碑+15', '良心+12', '资金+100'],
            effects: { reputation: 15, conscience: 12, funds: 100 },
            toast: '满街食客纷纷点赞，这家牛杂摊既有手艺更有人情味！'
          }
        ];
      }
    }
  ];

  // 每 5 天一次高潮生死考（D5 / D10 / D15 / D20 / D25）
  var BOSS_EXAMS = {
    boss_d5: {
      id: 'boss_d5',
      day: 5,
      speaker: 'inspector',
      mood: 'worried',
      title: '【第5天生死考】城管合规摊位与三证大考',
      desc: '老街夜市规范整治！要保住巷口黄金摊位必须缴齐合规摊位费与健康证办证费（¥280），且街坊口碑不能太差（建议口碑≥45）。',
      requirementText: '考核条件：流动资金 ≥ ¥280 且 口碑 ≥ 45',
      evaluate: function (st) {
        var pass = st.funds >= 280 && st.reputation >= 45;
        return {
          passed: pass,
          passTitle: '合规持证，堂堂正正开档！',
          passDesc: '你利落缴齐合规摊位费 ¥280 并亮出整洁操作台，荣获“老街首批合规示范摊位”！口碑+10，解锁夜市扩档之路！',
          passEffects: { funds: -280, reputation: 10, totalRevenueBonus: 180 },
          failTitle: '资金或口碑不足，惨遭暂扣整改',
          failDesc: '未能凑齐合规费或街坊投诉偏多，被迫挪到偏僻巷尾补交罚款 ¥150，口碑-8，痛定思痛明日再战！',
          failEffects: { funds: -150, reputation: -8 }
        };
      }
    },
    boss_d10: {
      id: 'boss_d10',
      day: 10,
      speaker: 'landlord',
      mood: 'angry',
      title: '【第10天生死考】贪婪房东三倍涨租结算',
      desc: '强叔掐着表上门收三倍旺铺押金！若你在第8天早有谋划（研发牛杂煲或签买断意向）可大幅压低他的气焰。',
      requirementText: '考核条件：流动资金 ≥ ¥520（有暗线策略降至 ¥320）',
      evaluate: function (st) {
        var smart = st.storyFlags.landlordPath === 'pot_innovation' || st.storyFlags.landlordPath === 'buyout_plan';
        var need = smart ? 320 : 520;
        var pass = st.funds >= need;
        return {
          passed: pass,
          passTitle: smart ? '据理反制！稳保骑楼口岸！' : '咬牙凑齐租金，守住黄金地段！',
          passDesc: smart
            ? '凭着爆品人气与优先买断契约，强叔不敢胡来，只收了 ¥320 季度押金便灰溜溜退场！口碑+12！'
            : '你掏出 ¥520 稳住铺位，咬紧牙关誓要把这口气连本带利挣回来！口碑+6！',
          passEffects: { funds: -need, reputation: smart ? 12 : 6, totalRevenueBonus: 320 },
          failTitle: '押金缺口，被迫交出滞纳金',
          failDesc: '资金周转吃紧，被强叔强行扣走 ¥220 押金并折损口碑-10，但老街坊依旧护着你没让你倒下！',
          failEffects: { funds: -220, reputation: -10 }
        };
      }
    },
    boss_d15: {
      id: 'boss_d15',
      day: 15,
      speaker: 'capital',
      mood: 'smug',
      title: '【第15天生死考】资本连锁半价砸盘总决战',
      desc: '斜对面资本连锁“大牛坊”狂砸补贴做半价狂欢节，企图一天把你清出骑楼！唯有硬核老汤年份与深厚街坊口碑方能顶住冲击！',
      requirementText: '考核条件：口碑 ≥ 62 且 老汤年份 ≥ 8年（或已触发骑手力挺）',
      evaluate: function (st) {
        var pass = (st.reputation >= 62 && st.brothAge >= 8) || (st.reputation >= 58 && !!st.storyFlags.amingLegend);
        return {
          passed: pass,
          passTitle: '老汤完胜资本！全街食客用脚投票！',
          passDesc: '你家滚沸老汤香压一条街，食客排队绕出两个弯，大牛坊门可罗雀！当晚额外斩获 ¥560 爆单红利，口碑+14！',
          passEffects: { funds: 560, reputation: 14, totalRevenueBonus: 560 },
          failTitle: '惨烈消耗，勉强守住半壁客流',
          failDesc: '老汤火候与口碑稍欠火候，被迫降价护客损失 ¥260 利润、口碑-8，必须尽快补足老汤年份！',
          failEffects: { funds: -260, reputation: -8 }
        };
      }
    },
    boss_d20: {
      id: 'boss_d20',
      day: 20,
      speaker: 'critic',
      mood: 'happy',
      title: '【第20天生死考】美食纪录片剧组匿名暗访',
      desc: '《寻味岭南》金奖纪录片总导演乔装普通食客坐到你的摊前，一口品汤、二口验肚、三查良心底线！',
      requirementText: '考核条件：未使用化工香精 且 口碑 ≥ 70 且 老汤年份 ≥ 12年',
      evaluate: function (st) {
        if (st.storyFlags.usedAdditive) {
          return {
            passed: false,
            passTitle: '',
            passDesc: '',
            passEffects: {},
            failTitle: '【回旋镖反噬！】增香剂露馅遭取消收录！',
            failDesc: '导演一勺入口眉头紧锁：“这股化工牛骨香精瞒不过专业舌头！”剧组当场撤机，口碑暴跌-22！',
            failEffects: { reputation: -22, funds: -180 }
          };
        }
        var michelin = !!st.storyFlags.fullRecipe && st.reputation >= 72 && st.brothAge >= 12;
        var pass = st.reputation >= 65 && st.brothAge >= 10;
        if (michelin) {
          return {
            passed: true,
            setFlags: { michelinKey: true },
            passTitle: '【史诗收录！】锁定米其林市井传奇提名！',
            passDesc: '导演连喝三碗赞叹“四味古方真骨老汤，乃岭南市井绝唱！”给足十分钟特写，奖励推广爆单 ¥880，口碑+18！',
            passEffects: { funds: 880, reputation: 18, totalRevenueBonus: 880 },
            failTitle: '', failDesc: '', failEffects: {}
          };
        }
        return {
          passed: pass,
          passTitle: '纪录片点赞收录，全城慕名打卡！',
          passDesc: '剧组高度赞扬你的鲜货与火候，收录进老街美食片头，次日客流飙升，斩获 ¥520 红利与口碑+12！',
          passEffects: { funds: 520, reputation: 12, totalRevenueBonus: 520 },
          failTitle: '火候略欠，惜别主片收录',
          failDesc: '导演夸你态度诚恳，但老汤年份尚未惊艳四座，仅在花絮一闪而过。口碑+2，冲刺最后五天！',
          failEffects: { reputation: 2 }
        };
      }
    },
    boss_d25: {
      id: 'boss_d25',
      day: 25,
      speaker: 'boss',
      mood: 'happy',
      title: '【第25天终局盛典】百年老街连锁开业剪彩',
      desc: '二十五天风雨兼程，从破旧三轮车走到今日骑楼灯火！全城街坊、骑手兄弟、老陈阿婆齐聚门前，见证你的最终创业传奇！',
      requirementText: '终局综合评定：总营业额 × 店铺阶位 × 老汤口碑 × 良心暗线',
      evaluate: function (st) {
        return {
          passed: true,
          passTitle: '二十五天烟火长卷圆满收官！',
          passDesc: '剪刀咔嚓声响彻骑楼老街，属于你的创业战报与人生结局正在揭晓！',
          passEffects: { funds: 300, totalRevenueBonus: 300 },
          failTitle: '', failDesc: '', failEffects: {}
        };
      }
    }
  };

  function getStoryNodeForDay(day, flags) {
    for (var i = 0; i < STORY_NODES.length; i++) {
      if (STORY_NODES[i].day === day) {
        var raw = STORY_NODES[i];
        return {
          id: raw.id,
          arcId: raw.arcId,
          arcName: raw.arcName,
          day: raw.day,
          speaker: raw.speaker,
          mood: raw.mood,
          title: raw.title,
          body: raw.dynamicBody ? raw.dynamicBody(flags || {}) : raw.body,
          choices: raw.dynamicChoices ? raw.dynamicChoices(flags || {}) : raw.choices,
          isStory: true
        };
      }
    }
    return null;
  }

  function getBossExam(bossId) {
    return BOSS_EXAMS[bossId] || null;
  }

  AIGCUtils.StoryData = {
    STORY_NODES: STORY_NODES,
    BOSS_EXAMS: BOSS_EXAMS,
    getStoryNodeForDay: getStoryNodeForDay,
    getBossExam: getBossExam
  };
})();
