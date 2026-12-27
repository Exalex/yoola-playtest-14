/**
 * story-data.js — 《街头理发店：从推子到总监》3 条跨天回旋镖暗线（共 12 个因果节点）
 * 完全由 state.storyFlags 状态机驱动，前期抉择在后续指定天数产生真实回旋镖分支！
 */
(function () {
  var SB = window.StreetBarber = window.StreetBarber || {};

  // 根据 day 和当前 storyFlags 返回当日触发的暗线节点（动态计算回旋镖文本与选项）
  SB.getStoryArcNode = function (day, flags) {
    flags = flags || {};

    // =========================================================================
    // 暗线 1【社恐小伙·阿杰的逆袭】（Day 3 → Day 8 → Day 13 → Day 22）
    // =========================================================================
    if (day === 3) {
      return {
        arcId: 'arc1',
        arcName: '暗线一 · 社恐小伙的逆袭',
        act: '第1幕 / 共4幕',
        avatar: 'ajie',
        mood: 'anxious',
        speaker: '求职小伙·阿杰',
        title: '兜里只剩十二块的面试青年',
        text: '一位穿着洗发白衬衫的年轻人低头进店，厚重刘海遮住大半张脸：「师傅，我下午要去大厂面试，兜里只剩12块……您能随便帮我修一下刘海不？」',
        choices: [
          {
            label: '免单精剪逆袭碎盖 + 教他抓发技巧并打气',
            tags: ['精力-10', '口碑+9', '良心+14', '埋下人情'],
            effect: { energy: -10, rep: 9, conscience: 14, unlockHair: 'hair_ajie_fringe' },
            setFlags: { ajie_helped: true },
            feedback: '镜子里的阿杰第一次挺直了腰板，红着眼眶对你深深鞠了一躬：「哥，这顿恩情我记心里！」'
          },
          {
            label: '收下 12 元，按价快速修一下刘海',
            tags: ['资金+12', '精力-4', '口碑+1'],
            effect: { money: 12, energy: -4, rep: 1 },
            setFlags: { ajie_normal: true },
            feedback: '阿杰客气道谢后匆匆赶往公交站，彼此只是普通的擦肩过客。'
          },
          {
            label: '借口「面试改运」顺势推销 299 造型分期卡',
            tags: ['资金+150', '口碑-10', '办卡+16', '良心-15'],
            effect: { money: 150, rep: -10, cardPush: 16, conscience: -15 },
            setFlags: { ajie_scammed: true },
            feedback: '社恐的阿杰不好意思拒绝，咬牙刷了卡，出门时脚步更加沉重了。'
          }
        ]
      };
    }

    if (day === 8) {
      if (flags.ajie_helped) {
        return {
          arcId: 'arc1',
          arcName: '暗线一 · 回旋镖初现',
          act: '第2幕 / 共4幕',
          avatar: 'ajie',
          mood: 'happy',
          speaker: '精神抖擞的阿杰',
          title: '【回旋镖】面试逆袭！带着奶茶与室友回来复剪',
          text: '门铃清脆一响，上次的阿杰换上合身西装，提着三杯热奶茶笑得阳光灿烂：「哥！面试官夸我清爽干练直接发了录用通知！今天特意带两个室友来找您做造型！」',
          choices: [
            {
              label: '收下奶茶，给哥仨精心打理并合影留念',
              tags: ['资金+180', '口碑+11', '良心+6', '精力-12'],
              effect: { money: 180, rep: 11, conscience: 6, energy: -12 },
              setFlags: { ajie_bonded: true },
              feedback: '哥仨临走把你的定位发到了校友群，阿杰临走悄悄说：「等我站稳脚跟，给您带大单！」'
            }
          ]
        };
      }
      if (flags.ajie_scammed) {
        return {
          arcId: 'arc1',
          arcName: '暗线一 · 苦果回旋镖',
          act: '第2幕 / 共4幕',
          avatar: 'ajie',
          mood: 'angry',
          speaker: '同城避雷帖',
          title: '【反噬回旋镖】阿杰发帖曝光「面试办卡坑」',
          text: '早上一刷同城热榜，那天来剪发的社恐小伙发了条长帖，吐槽自己兜里没钱还被忽悠办了 299 造型卡，底下上百条评论避雷你家店！',
          choices: [
            {
              label: '主动联系阿杰全额退卡并公开致歉补救',
              tags: ['资金-150', '口碑-4', '良心+8'],
              effect: { money: -150, rep: -4, conscience: 8 },
              setFlags: { ajie_apologized: true },
              feedback: '及时退卡止损平息了风波，但这段黑历史还是让你心头一紧。'
            },
            {
              label: '冷处理不管，反正合同写明不退不换',
              tags: ['口碑-15', '良心-10'],
              effect: { rep: -15, conscience: -10 },
              feedback: '帖子越传越广，一连三天门口生客掉了一大半！'
            }
          ]
        };
      }
      return {
        arcId: 'arc1',
        arcName: '暗线一 · 擦肩而过',
        act: '第2幕 / 共4幕',
        avatar: 'ajie',
        mood: 'neutral',
        speaker: '路过的阿杰',
        title: '橱窗外的礼貌点头',
        text: '你透过玻璃看见上次的年轻人提着公文包经过，他朝你礼貌点点头，转身走进了前街一家连锁造型馆。',
        choices: [
          {
            label: '暗自感慨：做街坊生意，多一分暖心或许结果不同',
            tags: ['精力+3', '口碑+1'],
            effect: { energy: 3, rep: 1 },
            feedback: '继续低头擦亮手中的剪刀，等待下一位有缘人。'
          }
        ]
      };
    }

    if (day === 13) {
      if (flags.ajie_helped) {
        return {
          arcId: 'arc1',
          arcName: '暗线一 · 重磅回旋镖爆发',
          act: '第3幕 / 共4幕',
          avatar: 'ajie',
          mood: 'excited',
          speaker: '大厂HR主管·阿杰',
          title: '【大回旋镖】60人企业团建形象改造全包给你！',
          text: '阿杰穿着笔挺西装推门而入，把一份正式采购合同放在理发台上：「哥！我升任本地科技大厂HR主管了！公司年会 60 人形象改造预算，我力排众议全包给咱老槐树！」',
          choices: [
            {
              label: '全力接下！用心打磨 60 人专属职场造型',
              tags: ['资金+1380', '口碑+20', '精力-18', '良心+10'],
              effect: { money: 1380, rep: 20, energy: -18, conscience: 10 },
              setFlags: { ajie_corp_deal: true },
              feedback: '一战封神！科技园白领圈彻底传开你的名号，当初一次 12 元的善意换来上千倍福报！'
            }
          ]
        };
      }
      return {
        arcId: 'arc1',
        arcName: '暗线一 · 错失大单',
        act: '第3幕 / 共4幕',
        avatar: 'office',
        mood: 'neutral',
        speaker: '隔壁议论',
        title: '听说科技园有个 60 人团建大单',
        text: '老街坊闲聊提起：附近大厂 HR 把 60 人年会造型大单包给了城东一家口碑老店，要是当年多帮一把，这单说不定就落到你手里了。',
        choices: [
          {
            label: '稳住心态，扎扎实实服务好眼前每位街坊',
            tags: ['口碑+3', '精力+4'],
            effect: { rep: 3, energy: 4 },
            feedback: '错过的缘分追不回，但脚下的手艺永远不会背叛你。'
          }
        ]
      };
    }

    if (day === 22) {
      if (flags.ajie_corp_deal) {
        return {
          arcId: 'arc1',
          arcName: '暗线一 · 圆满终章',
          act: '第4幕 / 共4幕',
          avatar: 'ajie',
          mood: 'happy',
          speaker: '准新郎·阿杰',
          title: '【终极回旋镖】相亲成功！重金聘你做婚礼首席造型师',
          text: '阿杰牵着甜美的未婚妻登门，亲手挂上一面烫金锦旗「一剪定乾坤，街坊手艺光」：「哥，没有你第3天那次鼓励和逆袭发型，就没有今天的我！婚礼首席造型非你莫属！」',
          choices: [
            {
              label: '热泪盈眶接下锦旗，拿出宗师手艺打造最美婚礼造型',
              tags: ['资金+1680', '口碑+22', '良心+12', '暗线1圆满'],
              effect: { money: 1680, rep: 22, conscience: 12, energy: -10 },
              setFlags: { arc1_complete: true },
              feedback: '【暗线一·社恐小伙逆袭 圆满达成！】一面锦旗挂在正堂，见证最暖心的市井回旋镖！'
            }
          ]
        };
      }
      return null;
    }

    // =========================================================================
    // 暗线 2【隔壁“办卡跑路”花哨美容美发厅·托尼凯文】（Day 6 → Day 9 → Day 16 → Day 21）
    // =========================================================================
    if (day === 6) {
      return {
        arcId: 'arc2',
        arcName: '暗线二 · 隔壁花哨美发厅',
        act: '第1幕 / 共4幕',
        avatar: 'kevin',
        mood: 'smug',
        speaker: '隔壁总监·托尼凯文',
        title: '粉红霓虹新邻居：「充三千送三千才是王道！」',
        text: '隔壁一夜之间开了家浮夸的「皇家星耀美发」，烫着大波浪的店长凯文甩来烫金名片：「老弟，现在谁还靠 15 块剪刀挣辛苦钱？跟我一起搞联名充卡吧，三月回本！」',
        choices: [
          {
            label: '当面婉拒：「我只挣手艺良心钱，绝不玩充卡套路！」',
            tags: ['口碑+8', '良心+12', '坚守底线'],
            effect: { rep: 8, conscience: 12 },
            setFlags: { refused_kevin: true },
            feedback: '凯文嗤笑一声「土老帽，走着瞧！」转身离去，一场手艺与套路的较量正式打响。'
          },
          {
            label: '动了心，跟风推出店里专属「充 300 送 100」储值卡',
            tags: ['资金+320', '口碑-7', '办卡+18', '良心-10'],
            effect: { money: 320, rep: -7, cardPush: 18, conscience: -10 },
            setFlags: { copied_kevin_cards: true },
            feedback: '账面资金立刻鼓了一截，但老街坊进门时开始警惕地打量墙上的充卡海报。'
          }
        ]
      };
    }

    if (day === 9) {
      return {
        arcId: 'arc2',
        arcName: '暗线二 · 9.9元砸盘恶战',
        act: '第2幕 / 共4幕',
        avatar: 'kevin',
        mood: 'angry',
        speaker: '托尼凯文',
        title: '9.9元低价砸盘 + 雇水军刷差评！',
        text: '凯文彻底撕破脸！不仅挂出「全场洗剪吹 9.9 元」横幅疯狂抢客，还雇人在你门口发传单、在网上给你刷了十条「剪得像狗啃」的恶意差评！',
        choices: [
          {
            label: '门口摆椅子现场公开「盲剪绝活」+ 明码标价绝不推卡',
            tags: ['精力-16', '口碑+16', '良心+12', '硬核反击'],
            effect: { energy: -16, rep: 16, conscience: 12 },
            setFlags: { fought_honestly: true },
            feedback: '里三层外三层围满街坊拍视频叫好！真手艺面前，假差评不攻自破，老客们反而更铁了！'
          },
          {
            label: '也搞 9.9 元流血价格战硬拼',
            tags: ['资金-180', '精力-18', '口碑+2'],
            effect: { money: -180, energy: -18, rep: 2 },
            setFlags: { price_war: true },
            feedback: '累得腰酸背痛还倒贴耗材费，虽然没丢客流，但元气大伤。'
          },
          {
            label: '学凯文疯狂推销大额年卡快速套利',
            tags: ['资金+420', '口碑-18', '办卡+24', '良心-20'],
            effect: { money: 420, rep: -18, cardPush: 24, conscience: -20 },
            setFlags: { heavy_card_push: true },
            feedback: '短期进账可观，可街坊们开始把你和凯文归成了一丘之貉。'
          }
        ]
      };
    }

    if (day === 16) {
      if (flags.refused_kevin || flags.fought_honestly) {
        return {
          arcId: 'arc2',
          arcName: '暗线二 · 正义回旋镖',
          act: '第3幕 / 共4幕',
          avatar: 'auntie',
          mood: 'excited',
          speaker: '维权街坊群',
          title: '【大回旋镖】凯文卷款跑路！老客全数转投你门下！',
          text: '清晨一声巨响，隔壁「皇家星耀」连夜搬空跑路，大门紧锁，三十多位充了上千块卡的大爷大妈围在门外欲哭无泪，还有位阿姨头发刚烫一半就被赶了出来！',
          choices: [
            {
              label: '敞开大门免费帮烂尾阿姨修好发型，凭旧卡立减十元迎客',
              tags: ['精力-14', '资金+760', '口碑+24', '良心+15'],
              effect: { energy: -14, money: 760, rep: 24, conscience: 15 },
              setFlags: { absorbed_clients: true },
              feedback: '阿姨照镜子热泪盈眶！三十多位老客从此彻底认准你这明码标价的良心店，天天排长龙！'
            }
          ]
        };
      }
      return {
        arcId: 'arc2',
        arcName: '暗线二 · 信任危机回旋镖',
        act: '第3幕 / 共4幕',
        avatar: 'auntie',
        mood: 'angry',
        speaker: '恐慌的办卡顾客',
        title: '【反噬回旋镖】隔壁跑路引发挤兑退卡潮！',
        text: '隔壁凯文连夜卷款跑路，吓坏了整条街！之前在你这儿办过储值卡的顾客一窝蜂冲进店里，拍着柜台大喊：「赶紧退钱！谁知道你明天跑不跑！」',
        choices: [
          {
            label: '咬牙清点账本，全额退卡重塑信任',
            tags: ['资金-480', '口碑+4', '良心+10'],
            effect: { money: -480, rep: 4, conscience: 10 },
            feedback: '账上大出血，但靠干脆退钱勉强稳住了店面没彻底塌房。'
          },
          {
            label: '按合同拒退只允许消费抵扣',
            tags: ['口碑-20', '良心-15'],
            effect: { rep: -20, conscience: -15 },
            feedback: '顾客气愤离场，店铺门口冷清得连苍蝇都不愿飞进来。'
          }
        ]
      };
    }

    if (day === 21) {
      if (flags.absorbed_clients) {
        return {
          arcId: 'arc2',
          arcName: '暗线二 · 圆满终章',
          act: '第4幕 / 共4幕',
          avatar: 'office',
          mood: 'happy',
          speaker: '老街房东与街道办',
          title: '【终极回旋镖】低价盘下隔壁双铺 + 授牌诚信示范店',
          text: '原凯文店面的房东亲自拎茶登门：「还是你这手艺人踏实！隔壁空铺我半价租给你打通扩建！街道办还批了诚信商户扶持奖励！」',
          choices: [
            {
              label: '喜接「诚信示范商户」铜牌，打通双铺迎接辉煌！',
              tags: ['资金+980', '口碑+20', '良心+10', '暗线2圆满'],
              effect: { money: 980, rep: 20, conscience: 10 },
              setFlags: { arc2_complete: true },
              feedback: '【暗线二·坚守手艺击溃办卡跑路 圆满达成！】笑到最后的，永远是明码标价的真手艺！'
            }
          ]
        };
      }
      return null;
    }

    // =========================================================================
    // 暗线 3【老手艺传承与学徒·小虎风波】（Day 4 → Day 11 → Day 18 → Day 23）
    // =========================================================================
    if (day === 4) {
      return {
        arcId: 'arc3',
        arcName: '暗线三 · 洗头学徒的传承',
        act: '第1幕 / 共4幕',
        avatar: 'xiaohu',
        mood: 'excited',
        speaker: '洗头小弟·小虎',
        title: '半夜对着假人头练推子的乡下小伙',
        text: '19岁的洗头学徒小虎勤快老实，每天打烊后独自留下来对着假人头苦练手推剪。他鼓起勇气问你：「师父，我想学您那套盲剪和推白绝活，能教教我吗？」',
        choices: [
          {
            label: '倾囊相授！手把手教刀工，免学费还包晚饭',
            tags: ['资金-60', '精力-12', '良心+12', '培养首席'],
            effect: { money: -60, energy: -12, conscience: 12 },
            setFlags: { taught_xiaohu: true },
            feedback: '小虎激动得搓红了手，每天起得比你更早把剪刀磨得发亮，手艺突飞猛进！'
          },
          {
            label: '怕教会徒弟饿死师父，只让他专心洗头扫地',
            tags: ['精力+6', '良心-5'],
            effect: { energy: 6, conscience: -5 },
            setFlags: { kept_secrets: true },
            feedback: '小虎眼里光芒暗了一瞬，默默低下头继续擦洗头床。'
          }
        ]
      };
    }

    if (day === 11) {
      if (flags.taught_xiaohu) {
        return {
          arcId: 'arc3',
          arcName: '暗线三 · 学徒闯祸风波',
          act: '第2幕 / 共4幕',
          avatar: 'xiaohu',
          mood: 'anxious',
          speaker: '闯祸的小虎',
          title: '小虎剪毁急躁大哥鬓角，遭索赔 ¥180！',
          text: '小虎第一次独立给熟客修鬓角，紧张手滑推秃了一小块！暴脾气大哥当场拍案索赔 ¥180，小虎吓得脸都白了，掏出皱巴巴的零钱要自己赔。',
          choices: [
            {
              label: '护住徒弟亲自鞠躬赔 ¥160 + 连夜示范改成潮流渐变救场',
              tags: ['资金-160', '口碑+12', '良心+12', '徒弟忠心'],
              effect: { money: -160, rep: 12, conscience: 12, energy: -8 },
              setFlags: { protected_xiaohu: true },
              feedback: '大哥见你如此担当反而消了气，小虎偷偷抹掉眼泪发誓：「师父，这辈子我跟定您干！」'
            },
            {
              label: '当众严厉训斥并全额从他工资里扣除',
              tags: ['资金+20', '口碑-6', '良心-10', '徒弟心寒'],
              effect: { money: 20, rep: -6, conscience: -10 },
              setFlags: { xiaohu_left: true },
              feedback: '那天晚上小虎留下洗干净的围裙默默辞职了，店里只剩你一个人孤单忙活。'
            }
          ]
        };
      }
      return {
        arcId: 'arc3',
        arcName: '暗线三 · 学徒辞行',
        act: '第2幕 / 共4幕',
        avatar: 'xiaohu',
        mood: 'anxious',
        speaker: '洗头小弟·小虎',
        title: '看不到出路的小虎提出离职',
        text: '小虎递来围裙低声说：「老板，洗了一周头还是摸不到剪刀，我爸妈催我换个能学手艺的师傅，实在对不住了……」',
        choices: [
          {
            label: '临别送他一套入门剪刀，祝他前程似锦',
            tags: ['资金-50', '良心+5', '口碑+3'],
            effect: { money: -50, conscience: 5, rep: 3 },
            setFlags: { xiaohu_left: true },
            feedback: '小虎红着眼收下剪刀，你暗叹老手艺终究要敢教才能传下去。'
          }
        ]
      };
    }

    if (day === 18) {
      if (flags.protected_xiaohu && !flags.xiaohu_left) {
        return {
          arcId: 'arc3',
          arcName: '暗线三 · 分红格局大考',
          act: '第3幕 / 共4幕',
          avatar: 'xiaohu',
          mood: 'serious',
          speaker: '已成气候的小虎',
          title: '【回旋镖考验】连锁大店开八千高薪挖小虎！',
          text: '经过你悉心指点，小虎已练成独当一面的快剪高手！城中心连锁沙龙开出 8000 月薪挖角，小虎没瞒你，诚恳来问你的想法。',
          choices: [
            {
              label: '大方拿出 30% 利润分红，封他做店里首席合伙人！',
              tags: ['口碑+15', '良心+16', '客单+35%', '精力省一半'],
              effect: { rep: 15, conscience: 16, energy: 15 },
              setFlags: { xiaohu_partner: true },
              feedback: '小虎一把撕掉对方邀约！师徒齐心坐镇双工位，出单效率暴涨，客单永久提升！'
            },
            {
              label: '只谈师徒情怀画大饼，工资一分不涨',
              tags: ['良心-10', '口碑-4'],
              effect: { conscience: -10, rep: -4 },
              setFlags: { xiaohu_left: true },
              feedback: '再好的情分也经不住画饼，小虎沉默一晚后还是跳槽去了连锁店。'
            }
          ]
        };
      }
      return null;
    }

    if (day === 23) {
      if (flags.xiaohu_partner) {
        return {
          arcId: 'arc3',
          arcName: '暗线三 · 圆满终章',
          act: '第4幕 / 共4幕',
          avatar: 'xiaohu',
          mood: 'excited',
          speaker: '省赛金奖得主·小虎',
          title: '【终极回旋镖】小虎夺省技能金奖，纪录片带火老店！',
          text: '小虎高举省青年美发技能大赛金奖奖杯冲进店门！他在颁奖礼上把你传授的老式单边剃刀与推白绝活演示得惊艳全场，纪录片镜头直接对准了你们师徒！',
          choices: [
            {
              label: '师徒共同举杯，把奖杯摆上店里最显眼的荣耀墙！',
              tags: ['资金+1580', '口碑+25', '良心+15', '暗线3圆满'],
              effect: { money: 1580, rep: 25, conscience: 15 },
              setFlags: { arc3_complete: true },
              feedback: '【暗线三·老手艺传承 圆满达成！】教会徒弟不仅没饿死师父，反而让老招牌火遍全城！'
            }
          ]
        };
      }
      return null;
    }

    return null;
  };
})();
