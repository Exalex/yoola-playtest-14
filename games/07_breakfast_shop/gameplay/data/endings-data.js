(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 6 Multi-Dimensional Endings (evaluated by lifetime revenue, reputation, conscience, shopTier & storyFlags)
  var ENDINGS = [
    {
      id: 'mythic_beacon',
      tier: '神话隐藏结局',
      badgeColor: '#FFD95A',
      accentColor: '#FF6B35',
      title: '全城晨光灯塔·百年烟火掌门',
      subtitle: '德财兼备 · 三线圆满的终极传奇',
      summary: '从凌晨五点街角油条车一路做到全城烟火总部，你守住了现磨豆浆与清亮好油的良心底线，社区老街坊为你挂起「暖胃灯塔」锦旗，父母体检安康搬进电梯新房。你用一碗热浆证明：慢火厚道，也能成就百年大业！',
      replayHint: '已解锁最高神话荣耀！可继续收集全 10 本秘方图鉴或体验商界大亨路线。'
    },
    {
      id: 'corp_tycoon',
      tier: '商界巅峰结局',
      badgeColor: '#5BC0EB',
      accentColor: '#FFD95A',
      title: '写字楼团餐大亨·晨光连锁王',
      subtitle: '资本破局 · 掌控全城白领的清晨',
      summary: '你顶住面粉涨价潮与 7 天压账危机，凭借透气锁脆保温盒和极致出餐效率硬生生撬开了科创园三栋写字楼的早餐大动脉。自动双排蒸箱轰鸣运转，你已成为令连锁同行敬畏的早市商业巨头！',
      replayHint: '二刷提示：兼顾老街坊人情线与带父母体检新房心愿，可解锁隐藏神话结局！'
    },
    {
      id: 'community_legend',
      tier: '口碑传奇结局',
      badgeColor: '#2ECC71',
      accentColor: '#FFE066',
      title: '老街烟火守望者·社区暖胃人',
      subtitle: '口碑封神 · 整座街区的清晨记忆',
      summary: '哪怕面对同行砸盘与恶意谣言，你始终坚持凌晨三点半现揉老面、石磨现磨黄豆。高三学生、环卫大爷和街坊邻里把你的早点铺推上本地热榜第一——每一缕腾腾白雾，都是这座城市最踏实的温暖。',
      replayHint: '二刷提示：同步攻克企业团餐大单与家庭暖心线，冲击 5 阶总部神话结局！'
    },
    {
      id: 'steady_boss',
      tier: '富足小康结局',
      badgeColor: '#F6C265',
      accentColor: '#E58342',
      title: '巷口金字招牌·五点致富王',
      subtitle: '稳扎稳打 · 钱箱满满的体面掌柜',
      summary: '二十五个凌晨五点风雨无阻，你用娴熟的油锅火候和自动化厨具把小推车做成了红火旺铺。钱箱日进斗金、回头客络绎不绝，靠双手稳稳撑起了属于自己的体面小康生活！',
      replayHint: '二刷提示：深入推进社区大爷、写字楼大单与父母体检三条暗线，解锁更多高阶结局！'
    },
    {
      id: 'profit_hollow',
      tier: '警示反思结局',
      badgeColor: '#E74C3C',
      accentColor: '#C08497',
      title: '逐利失心·空留油烟味',
      subtitle: '账面虽盈 · 却失了清晨烟火魂',
      summary: '你用速溶豆浆粉、复炸老油与压榨人情换来了短期的账面盈余，铺子门脸虽然换大了，可晨练大爷不再驻足，高三母女去了别家。清晨五点的街角灯火明亮，却少了最珍贵的口碑与温度。',
      replayHint: '二刷提示：守住石磨现磨与清油底线，多帮扶老街坊，体验彻底反转的暖心回旋镖！'
    },
    {
      id: 'comeback_grit',
      tier: '卷土重来结局',
      badgeColor: '#9B89B3',
      accentColor: '#F6C265',
      title: '铁血早市人·来年再开锅',
      subtitle: '百炼成钢 · 摸透行当的创业孤勇者',
      summary: '这一轮经历了寒潮醒面、资金紧绷甚至凌晨透支的考验，虽未登顶连锁巨头，但你已经彻底摸清了 190 度控油温、防红温唱号和自动化省精力的全部门道。带着已解锁的秘方图鉴重启，下一局必将一路起飞！',
      replayHint: '二刷提示：尽早升级「收银大姨」与「自动蒸箱」护住精力，巧用工地现结单渡过资金关！'
    }
  ];

  function evaluateEnding(st) {
    var flags = (st && st.storyFlags) || {};
    var rev = (st && st.save && st.save.lifetimeRevenue) || 0;
    var rep = (st && st.reputation) || 50;
    var cons = (st && st.conscience) || 50;
    var tier = (st && st.save && st.save.shopTier) || 1;
    var hosp = (st && st.hospitalCount) || 0;

    var chosen = ENDINGS[3]; // steady_boss default

    if (rev >= 3600 && rep >= 80 && cons >= 75 && (flags.community_hero || flags.community_arc_mastered) && (flags.family_dream_won || flags.parents_checkup === 'done') && hosp <= 1) {
      chosen = ENDINGS[0]; // mythic_beacon
    } else if ((rep < 42 || cons < 42) && rev >= 1200) {
      chosen = ENDINGS[4]; // profit_hollow
    } else if (rev >= 3200 && (flags.corp_channel_won || flags.corp_settled === 'heroic') && tier >= 4) {
      chosen = ENDINGS[1]; // corp_tycoon
    } else if (rep >= 76 && cons >= 70 && (flags.community_hero || flags.helped_neighbors === 'generous')) {
      chosen = ENDINGS[2]; // community_legend
    } else if (rev >= 1800 && tier >= 3) {
      chosen = ENDINGS[3]; // steady_boss
    } else {
      chosen = ENDINGS[5]; // comeback_grit
    }

    // Compute city beat percentile (52% .. 99.6%)
    var score = rev * 0.012 + rep * 0.35 + cons * 0.25 + tier * 5 - hosp * 6;
    if (flags.community_hero) score += 8;
    if (flags.corp_channel_won) score += 8;
    if (flags.family_dream_won) score += 8;
    var pct = Math.max(54, Math.min(99.6, 50 + score * 0.42));
    pct = Math.round(pct * 10) / 10;

    // Build 3-arc boomerang causal recap bullets
    var recaps = [];
    if (flags.community_arc_mastered) {
      recaps.push('社区人情：获赠「暖胃灯塔」锦旗，全街坊推你上热榜');
    } else if (flags.community_hero) {
      recaps.push('社区人情：谣言风波中街坊联名力挺，逆风大翻盘');
    } else if (flags.helped_neighbors === 'generous') {
      recaps.push('社区人情：坚持留热浆加蛋，赢得满巷街坊好感');
    } else {
      recaps.push('社区人情：公事公办稳经营，未深度激活街坊联名线');
    }

    if (flags.corp_channel_won) {
      recaps.push('团餐渠道：扛过压账与涨价潮，签下科创园三栋楼长约');
    } else if (flags.corp_settled === 'penalty') {
      recaps.push('团餐渠道：试吃省料遭抽检扣罚，吃一堑长一智');
    } else if (flags.corp_settled === 'heroic' || flags.corp_settled === 'steady') {
      recaps.push('团餐渠道：稳妥回款渡过面粉涨价潮，打通白领客源');
    } else {
      recaps.push('团餐渠道：坚守现结不压账，稳扎稳打保流动资金');
    }

    if (flags.family_dream_won) {
      recaps.push('家庭暖心：设备解放双手+父母体检无恙，圆梦电梯新房');
    } else if (flags.parents_checkup === 'done') {
      recaps.push('家庭暖心：亲自陪父母完成全面体检，亲情事业两不误');
    } else if (hosp > 0) {
      recaps.push('家庭暖心：早起透支进过急诊 ' + hosp + ' 次，切记善用自动设备');
    } else {
      recaps.push('家庭暖心：保住身子骨跑完25天，下次可冲刺父母新房线');
    }

    return {
      ending: chosen,
      beatPct: pct,
      recaps: recaps
    };
  }

  AIGCUtils.EndingsData = {
    ENDINGS: ENDINGS,
    evaluateEnding: evaluateEnding
  };
})();
