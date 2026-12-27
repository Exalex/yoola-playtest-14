(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 10个程序化人物情绪头像徽章配置（供 Canvas 精绘肖像 & 剧情弹窗使用）
  var CHARACTERS = {
    boss_self: { id: 'boss_self', name: '百宴大总管', role: '喜事总掌柜', bg: '#B21B26', skin: '#F4C9A8', hair: '#2B1B17', outfit: '#8E141D', accent: '#F4C65D', mood: 'confident', prop: 'clipboard' },
    bride_xiaoman: { id: 'bride_xiaoman', name: '林小满', role: '返乡新娘', bg: '#E85C7A', skin: '#FBE0CE', hair: '#2A1A1F', outfit: '#C81E32', accent: '#FFD875', mood: 'warm', prop: 'flower' },
    groom_dachuan: { id: 'groom_dachuan', name: '陈大川', role: '返乡新郎', bg: '#C94A38', skin: '#EAC09E', hair: '#261A16', outfit: '#3A2326', accent: '#F4C65D', mood: 'sincere', prop: 'bowtie' },
    boss_wang: { id: 'boss_wang', name: '皇冠王总', role: '垄断酒店霸主', bg: '#3E2534', skin: '#EBC4A3', hair: '#3B3438', outfit: '#1E1D24', accent: '#D8A24A', mood: 'stern', prop: 'glasses' },
    mc_ma: { id: 'mc_ma', name: '司仪老马', role: '县城金话筒', bg: '#9C2B3B', skin: '#EFC3A0', hair: '#302422', outfit: '#5E1A26', accent: '#FFD56B', mood: 'cheerful', prop: 'mic' },
    chef_zhao: { id: 'chef_zhao', name: '乡厨老赵', role: '八大碗总厨', bg: '#B85D1F', skin: '#E5B48C', hair: '#2E231D', outfit: '#F7EFE2', accent: '#D92B38', mood: 'fierce', prop: 'chefhat' },
    suona_sun: { id: 'suona_sun', name: '唢呐老孙', role: '民俗乐队班头', bg: '#A66D1A', skin: '#E2B089', hair: '#453A34', outfit: '#8C2323', accent: '#FFD15C', mood: 'joyful', prop: 'suona' },
    uncle_zhou: { id: 'uncle_zhou', name: '周叔', role: '男方家长', bg: '#4E5B6E', skin: '#E0B28F', hair: '#5A5552', outfit: '#333C4A', accent: '#D8B37C', mood: 'worried', prop: 'tea' },
    aunt_li: { id: 'aunt_li', name: '李婶', role: '女方家长', bg: '#8B3A5C', skin: '#F2CBB0', hair: '#3B2B2E', outfit: '#7C2948', accent: '#F2C166', mood: 'emotional', prop: 'scarf' },
    matchmaker_gui: { id: 'matchmaker_gui', name: '桂花姨', role: '全县金牌媒婆', bg: '#A82644', skin: '#F3C7A9', hair: '#3B2828', outfit: '#9E1F36', accent: '#FFE082', mood: 'clever', prop: 'fan' },
    landlord_gu: { id: 'landlord_gu', name: '顾房东', role: '老街门面房东', bg: '#5C4430', skin: '#DFB18D', hair: '#6A625B', outfit: '#4B3A2C', accent: '#D9A75A', mood: 'strict', prop: 'keys' }
  };

  // 3条跨天回旋镖深度暗线（共12个剧情节点，完全由真实 storyFlags 驱动因果！）
  var STORY_ARCS = [
    // ================= 暗线 1：预算紧巴巴的返乡小情侣（4幕） =================
    {
      id: 'arc1_m1',
      arc: 1,
      arcName: '暗线一 · 返乡小情侣',
      day: 3,
      speaker: 'bride_xiaoman',
      title: '【暗线一·初遇】预算紧巴巴的返乡小情侣',
      desc: '在外打工攒了三年的林小满和陈大川红着眼眶走进你的红布棚：「皇冠婚庆嫌我们只有三千八预算，直接把我们轰出来了……大总管，我们不图排场，只想要一场让爸妈不丢脸的暖心村宴。」',
      options: [
        {
          label: '接了！倒贴布景与红绸，替他们办场体面暖心村宴',
          preview: '资金-480 / 口碑+10 / 良心+12 / 埋下重磅人情回旋镖',
          effects: { money: -480, rep: 10, conscience: 12, energy: -10, setFlags: { couple_helped: true } },
          result: '你连夜剪出满院双喜窗花，请大厨熬出热腾腾八大碗。敬茶时新郎哽咽念信，全村老少跟着抹眼泪，这笔人情深深埋进了县城人心！'
        },
        {
          label: '按三千八底价给一套最简棚子，不贴本走个过场',
          preview: '资金+420 / 口碑-2 / 良心-4',
          effects: { money: 420, rep: -2, conscience: -4, setFlags: { couple_helped: false } },
          result: '小两口低着头道了谢，婚礼平淡收场，没亏本却也没留下什么念想。'
        }
      ]
    },
    {
      id: 'arc1_m2',
      arc: 1,
      arcName: '暗线一 · 返乡小情侣',
      day: 8,
      requireFlag: 'couple_helped',
      speaker: 'bride_xiaoman',
      title: '【暗线一·回响】回门送喜蛋与村里绣娘团',
      desc: '腊月初八清晨，林小满挽着陈大川提来两大篮红壳土喜蛋，身后还跟着村里三位老绣娘：「总管恩情我们记着！我妈把压箱底的手绣凤冠红绸借你装点礼堂，还帮你在邻村逢人就夸！」',
      options: [
        {
          label: '欢喜收下并聘请绣娘团合作，打造招牌手绣国潮布景',
          preview: '鲜货+14 / 口碑+9 / 良心+6 / 永久喜宴加成+12%',
          effects: { stock: 14, rep: 9, conscience: 6, setFlags: { couple_embroidery: true } },
          result: '手绣红绸一挂出，路过的新人全都停下来拍照问档期，你的招牌在村镇彻底站稳了！'
        },
        {
          label: '收下喜蛋讨彩头，工钱照市价付给绣娘绝不白占便宜',
          preview: '资金-220 / 口碑+12 / 良心+9',
          effects: { money: -220, rep: 12, conscience: 9, setFlags: { couple_embroidery: true } },
          result: '村里老人直夸你厚道讲礼数，绣娘团把最精细的双喜帐幔全留给了你！'
        }
      ]
    },
    {
      id: 'arc1_m2_alt',
      arc: 1,
      arcName: '暗线一 · 返乡小情侣',
      day: 8,
      requireFlagFalse: 'couple_helped',
      speaker: 'matchmaker_gui',
      title: '【暗线一·余波】错失温情口碑',
      desc: '桂花姨嗑着瓜子叹气：「前阵子那对小情侣办得太素净，村里人都在念叨你眼里只认大单，近两天简宴咨询少了不少。」',
      options: [
        {
          label: '虚心认错，往后无论单大小都用心摆盘布景',
          preview: '口碑+4 / 良心+4 / 精力-6',
          effects: { rep: 4, conscience: 4, energy: -6 },
          result: '亡羊补牢为时不晚，你重新擦亮红绸招牌，决心赢回街坊信任。'
        },
        {
          label: '只管做好县城大单，小单本来就不挣利润',
          preview: '资金+260 / 口碑-3',
          effects: { money: 260, rep: -3 },
          result: '账本一时好看了些，但乡镇口口相传的热度明显冷清下来。'
        }
      ]
    },
    {
      id: 'arc1_m3',
      arc: 1,
      arcName: '暗线一 · 返乡小情侣',
      day: 14,
      requireFlag: 'couple_helped',
      speaker: 'groom_dachuan',
      title: '【暗线一·回旋镖爆火!】村宴短视频冲上同城榜首',
      desc: '大回旋镖炸裂！！第3天那场感动全村的暖心村宴实拍在同城播放破百万！评论区全在问「哪家良心婚庆办的」——你的座机和手机从早响到晚，一口气涌来20对返乡新人直接打款抢预约！',
      options: [
        {
          label: '火速整理预约排期，收下20对新人诚意定金！',
          preview: '资金+5400 / 口碑+16 / 触发连续3日同城爆单热度',
          effects: { money: 5400, rep: 16, conscience: 5, viralDays: 3, setFlags: { couple_viral: true } },
          result: '二十份红彤彤的预约合同一字排开，整条县城主街都知道「百宴红娘」一战爆火！'
        },
        {
          label: '严控品质只收最急的12对，承诺绝不借热涨价一分',
          preview: '资金+3600 / 口碑+20 / 良心+10 / 触发同城爆单',
          effects: { money: 3600, rep: 20, conscience: 10, viralDays: 3, setFlags: { couple_viral: true } },
          result: '「爆火还不坐地起价！」同城博主二次转发点赞，你的金字口碑直接封神！'
        }
      ]
    },
    {
      id: 'arc1_m4',
      arc: 1,
      arcName: '暗线一 · 返乡小情侣',
      day: 22,
      requireFlag: 'couple_viral',
      speaker: 'bride_xiaoman',
      title: '【暗线一·圆满】新人带团队免费助阵收官大典',
      desc: '因村宴走红后，林小满夫妻也成了本地炙手可热的婚拍达人。临近收官，他们带着全套航拍跟拍团队主动登门，分文不取要替你拍全县十里红妆大片！',
      options: [
        {
          label: '盛情相邀！携手把县城喜宴文化拍给全城看',
          preview: '资金+2800 / 口碑+12 / 完成暗线一【返乡情深】',
          effects: { money: 2800, rep: 12, conscience: 6, setFlags: { arc1_complete: true } },
          result: '镜头里烟火气与凤冠红绸交相辉映，你从善意出发的善果，最终化作了最闪亮的金招牌！'
        }
      ]
    },

    // ================= 暗线 2：垄断县城酒店的霸道婚庆公司（4幕） =================
    {
      id: 'arc2_m1',
      arc: 2,
      arcName: '暗线二 · 打破酒店垄断',
      day: 6,
      speaker: 'boss_wang',
      title: '【暗线二·交锋】霸道皇冠婚庆上门收进场抽成',
      desc: '县城三大宾馆背后的「皇冠婚庆」王总叼着雪茄走进门，把一份霸王协议拍在桌上：「全县像样酒店都归我管！以后你接单进酒店，每桌抽三成进场费，不然连门都别想进！」',
      options: [
        {
          label: '当场撕掉霸王条款！筹划独立乡村美学流水席路线',
          preview: '口碑+8 / 良心+8 / 开启自建逆袭暗线',
          effects: { rep: 8, conscience: 8, energy: -6, setFlags: { defied_wang: true } },
          result: '王总冷笑摔门而去：「行，有骨气！腊月初九我就让你在县城请不到一个司仪、租不到一台婚车！」'
        },
        {
          label: '先交一笔进场打点费息事宁人，保住眼前酒店单',
          preview: '资金-850 / 口碑-3 / 良心-4',
          effects: { money: -850, rep: -3, conscience: -4, setFlags: { defied_wang: false } },
          result: '王总得意揣走抽成，却更加笃定你软弱可欺，暗中仍在酝酿进一步吞并。'
        }
      ]
    },
    {
      id: 'arc2_m2',
      arc: 2,
      arcName: '暗线二 · 打破酒店垄断',
      day: 9,
      speaker: 'boss_wang',
      title: '【暗线二·封杀】断你酒店进场费与司仪车队！',
      desc: '王总果然下黑手了！清晨三家酒店同时毁约拒你入场，连原本合作的司仪与婚车队长也被他双倍价钱连夜挖走！班底人心惶惶，眼前还有大吉日订单压头！',
      options: [
        {
          label: '绝地反击！自建「乡村美学流水席大棚 + 改装国潮网红花车」',
          preview: '资金-1400 / 口碑+12 / 良心+6 / 永久流水席利润+20%',
          effects: { money: -1400, rep: 12, conscience: 6, energy: -12, setFlags: { rural_aesthetics_built: true } },
          result: '你不靠黑心酒店！连夜支起竹木红绸美学大棚，把老乡的红旗和复古车扎成国潮花车，反手开辟出县城独一份的新赛道！'
        },
        {
          label: '花高价从邻县紧急借调散班司仪和车队先撑过去',
          preview: '资金-1900 / 精力-10 / 口碑+2',
          effects: { money: -1900, energy: -10, rep: 2, setFlags: { rural_aesthetics_built: false } },
          result: '总算没让眼前婚礼开天窗，但高昂的跨县调车费让你元气大伤，依然受制于人。'
        }
      ]
    },
    {
      id: 'arc2_m3',
      arc: 2,
      arcName: '暗线二 · 打破酒店垄断',
      day: 16,
      requireFlag: 'rural_aesthetics_built',
      speaker: 'suona_sun',
      title: '【暗线二·回旋镖反杀!】网红花车席卷全县，皇冠客源倒戈',
      desc: '彻底反杀！！你的乡村美学流水席配国潮网红花车把全县新人迷倒，连原定皇冠酒店的六对大户都宁愿赔违约金也要改订你家！王总气急败坏派托儿来席间装吃坏肚子，被乡厨老赵当场拿留样盘戳穿！',
      options: [
        {
          label: '当众展示鲜货留样并大度放人，顺势接管全部退单大客户！',
          preview: '资金+4800 / 口碑+18 / 良心+8 / 王总霸权崩塌',
          effects: { money: 4800, rep: 18, conscience: 8, setFlags: { wang_defeated: true } },
          result: '围观乡亲拍手称快，原本被王总挖走的司仪老马和婚车队长纷纷提着果篮回来认错归队！'
        }
      ]
    },
    {
      id: 'arc2_m4',
      arc: 2,
      arcName: '暗线二 · 打破酒店垄断',
      day: 21,
      requireFlag: 'wang_defeated',
      speaker: 'boss_wang',
      title: '【暗线二·终章】霸道王总低头求和，礼堂归入麾下',
      desc: '曾经不可一世的皇冠王总如今门可罗雀，竟提着两瓶好茶亲自登门鞠躬：「大总管，我服了！我旗下那座黄金地段老礼堂空着也是赔，愿低价并入你的品牌，只求跟着吃口实在饭！」',
      options: [
        {
          label: '收购老礼堂并废除一切霸王进场费，打造全县良心标杆',
          preview: '资金+3600 / 口碑+15 / 良心+8 / 完成暗线二【反杀垄断】',
          effects: { money: 3600, rep: 15, conscience: 8, setFlags: { arc2_complete: true } },
          result: '县城婚庆圈从此不再有黑心进场抽成，你的「百宴红娘」金匾高悬全县最繁华的十字街口！'
        }
      ]
    },

    // ================= 暗线 3：两家彩礼闹僵差点悔婚（4幕） =================
    {
      id: 'arc3_m1',
      arc: 3,
      arcName: '暗线三 · 化解彩礼悔婚',
      day: 11,
      speaker: 'uncle_zhou',
      title: '【暗线三·暗涌】彩礼与回礼账本起争执',
      desc: '订了腊月十七三十桌大席的周叔和李婶在试妆间吵得脸红脖子粗：男方嫌三金加彩礼凑得吃力，女方怕闺女嫁过去受委屈，媒婆吓得早溜了。',
      options: [
        {
          label: '暂停手头杂务，沏壶热茶耐心听两家父母倒出心里苦水',
          preview: '精力-12 / 口碑+7 / 良心+10 / 埋下化解心结伏笔',
          effects: { energy: -12, rep: 7, conscience: 10, setFlags: { betrothal_listened: true } },
          result: '你听懂了：周叔半夜偷偷借钱顾面子，李婶其实是想把彩礼全存进折子给小两口买房！两家要的都不是钱，是一份被尊重的踏实。'
        },
        {
          label: '礼貌提醒家事自家商量，自己先去盯其他单子',
          preview: '资金+240 / 良心-3',
          effects: { money: 240, conscience: -3, setFlags: { betrothal_listened: false } },
          result: '两家带着满肚子火气各回各家，这颗定时雷埋在了迎亲前夜。'
        }
      ]
    },
    {
      id: 'arc3_m2',
      arc: 3,
      arcName: '暗线三 · 化解彩礼悔婚',
      day: 17,
      speaker: 'aunt_li',
      title: '【暗线三·爆雷!】迎亲前夜彩礼闹僵差点悔婚',
      desc: '腊月十七迎亲前夜十一点！男方姑妈一句气话彻底点爆火药桶，周叔和李婶拍桌子喊着「这婚不结了」，新娘躲在里屋直哭，后厨三十桌八大碗食材已经全部下锅！！',
      options: [
        {
          label: '高情商斡旋！摊开两家真心话，提议彩礼回礼全转小家新房存单',
          requireFlag: 'betrothal_listened',
          preview: '精力-14 / 口碑+22 / 良心+14 / 触发【口碑封神】',
          effects: { energy: -14, rep: 22, conscience: 14, money: 2600, setFlags: { betrothal_healed: true } },
          result: '你一席掏心窝的话把两家各自藏着的心疼全讲透！李婶当场拿出一张早已存好的陪嫁折子，周叔抹着泪敬茶认错，小两口抱头痛哭！全县传遍：百宴红娘不只是管席面的，更是救姻缘的大贵人！'
        },
        {
          label: '硬着头皮两边打圆场，先求两家看在三十桌亲戚份上把礼办完',
          preview: '资金+800 / 口碑-4 / 精力-10',
          effects: { money: 800, rep: -4, energy: -10, setFlags: { betrothal_healed: false } },
          result: '婚礼勉强凑合着办完了，但敬酒时两家父母全程没说一句话，心里总隔着道坎。'
        }
      ]
    },
    {
      id: 'arc3_m3',
      arc: 3,
      arcName: '暗线三 · 化解彩礼悔婚',
      day: 19,
      requireFlag: 'betrothal_healed',
      speaker: 'matchmaker_gui',
      title: '【暗线三·回旋镖封神!】全县媒婆协会送来金字锦旗',
      desc: '化解彩礼悔婚的佳话传遍十里八乡！周叔李婶两家牵头，联合全县十二位资深媒婆敲锣打鼓给你送来一面「和气致祥 · 百宴红娘」鎏金锦旗！',
      options: [
        {
          label: '挂上大堂正中央！立誓每一场喜宴都护新人百年好合',
          preview: '资金+2200 / 口碑+15 / 良心+8 / 全喜宴永久溢价+15%',
          effects: { money: 2200, rep: 15, conscience: 8, setFlags: { matchmaker_blessing: true } },
          result: '从那天起，县城只要筹备婚事，长辈第一句话就是：「去请百宴红娘，有她在两家绝不红脸！」'
        }
      ]
    },
    {
      id: 'arc3_m4',
      arc: 3,
      arcName: '暗线三 · 化解彩礼悔婚',
      day: 24,
      requireFlag: 'betrothal_healed',
      speaker: 'uncle_zhou',
      title: '【暗线三·传奇前夜】全县乡亲共抬十里红妆仪仗',
      desc: '腊月廿四夜，你帮过的返乡新人、周李两家、绣娘团与全县乡亲齐聚灯火通明的大院——大家自发凑齐八抬鎏金花轿与百盏喜灯，推举你明天主持全县盛况空前的「十里红妆联姻大典」！',
      options: [
        {
          label: '热泪盈眶接过总管令旗！明早鸣锣开启十里红妆传奇！',
          preview: '精力+25 / 口碑+15 / 解锁隐藏【十里红妆传奇】结局资格',
          effects: { energy: 25, rep: 15, conscience: 10, setFlags: { arc3_complete: true } },
          result: '十里长街红灯连成星海，二十五天风风雨雨，所有的善意与匠心都在此刻凝成了传奇！'
        }
      ]
    }
  ];

  function pickStoryForDay(day, flags) {
    for (var i = 0; i < STORY_ARCS.length; i += 1) {
      var node = STORY_ARCS[i];
      if (node.day !== day) continue;
      if (node.requireFlag && !flags[node.requireFlag]) continue;
      if (node.requireFlagFalse && flags[node.requireFlagFalse]) continue;
      return node;
    }
    return null;
  }

  AIGCUtils.StoryData = {
    CHARACTERS: CHARACTERS,
    STORY_ARCS: STORY_ARCS,
    pickStoryForDay: pickStoryForDay
  };
})();
