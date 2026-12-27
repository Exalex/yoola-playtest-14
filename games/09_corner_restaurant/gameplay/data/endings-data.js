(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 6个差异化多维结局（绝不只看资产，综合总营业额、口碑、良心锅气度、店铺阶位与三条暗线因果）
  var ENDINGS = [
    {
      id: 'mythic_god',
      rarity: '神话隐藏结局',
      title: '满汉食神 · 百年御膳传奇',
      badge: '御膳金匾',
      color: '#FFD95A',
      summary: '从巷口四张塑料桌到五重飞檐中华老字号，你用25天铁骨现炒征服了老编辑周老、守住了20桌婚宴忠义、击碎了预制菜诱惑。省台纪录片与城市必吃榜齐声加冕，你的大铁锅成了全城不灭的烟火传奇！',
      unlockHint: '总营业额≥35000、口碑≥80、良心≥75，且城报头条+婚宴封神+坚守现炒全部达成'
    },
    {
      id: 'wokhei_master',
      rarity: '巅峰好评结局',
      title: '烟火宗师 · 全城排队金字招牌',
      badge: '锅气宗师',
      color: '#FF8A3D',
      summary: '你的三层大酒楼每晚灯火通明、拿号排到巷尾。食客们都说，走进你家听见滋啦爆锅声、闻见葱姜辣椒香，才算真正吃了一顿活生生的中餐！',
      unlockHint: '总营业额≥20000、口碑≥70且良心≥60'
    },
    {
      id: 'chain_tycoon',
      rarity: '商战资本结局',
      title: '连锁大亨 · 资本餐饮帝国掌门',
      badge: '资本大亨',
      color: '#63B3ED',
      summary: '你借快鲜链与资本扩张迅速开出几十家分店，账面营业额翻了十倍、坐拥豪车写字楼。偶尔路过老巷口闻见爆炒香，你会想起那口当年最沉的大铁锅。',
      unlockHint: '签约加盟/采用料理包路线（或良心<45）且总营业额≥14000'
    },
    {
      id: 'warm_alley',
      rarity: '暖心市井结局',
      title: '巷口灯火 · 街坊心中的深夜食堂',
      badge: '暖心掌柜',
      color: '#68D391',
      summary: '虽未执着于做全城最大酒楼，但你的饭馆永远留着一盏暖红灯笼。加班归来的白领、下工的街坊、回乡的游子，推门总能吃上一口滚烫现炒与人情味。',
      unlockHint: '口碑≥68且良心≥68完成25天经营'
    },
    {
      id: 'iron_survivor',
      rarity: '励志创业结局',
      title: '铁锅不凉 · 逆风翻盘老掌柜',
      badge: '百炼掌柜',
      color: '#F6AD55',
      summary: '25天里房租催逼、暴雨断货、大厨风波接连不断，但你硬是咬牙把铁锅守到最后一天。懂得了早市验鲜与后厨门道的你，二刷必能直冲满汉巅峰！',
      unlockHint: '稳健经营完成25天酒楼之路'
    },
    {
      id: 'dusty_sign',
      rarity: '警醒复盘结局',
      title: '招牌蒙尘 · 歇业复盘录',
      badge: '卷土重来',
      color: '#FC8181',
      summary: '餐饮从来不是稳妥买卖——口碑崩盘、食材失鲜或体力反复透支让招牌暂时蒙尘。收好这本创业血泪账，重整灶台二刷，从第一碗现炒蛋炒饭再战江湖！',
      unlockHint: '口碑跌破15或资金链断裂被迫歇业'
    }
  ];

  // 10项跨局持久成就墙（KwaiStorage 跨局保存）
  var ACHIEVEMENTS = [
    { id: 'first_crit', name: '初露锅气', desc: '首次触发猛火黄金锅气暴击', icon: '火' },
    { id: 'combo_8', name: '十连爆香', desc: '单日猛火颠勺达成 8 连锅气暴击', icon: '连' },
    { id: 'tier_3', name: '两层排档王', desc: '店铺升阶至 3 阶临街两层大排档', icon: '楼' },
    { id: 'tier_5', name: '中华老字号', desc: '店铺跃升至最高 5 阶传世御膳老字号', icon: '尊' },
    { id: 'exam_5', name: '五星明厨', desc: '完美通过第5天房租与明厨红黑榜考核', icon: '洁' },
    { id: 'wedding_hero', name: '婚宴定乾坤', desc: '顶住挖角变故成功交付20桌婚宴生死战', icon: '喜' },
    { id: 'critic_headline', name: '城报头版', desc: '靠真锅气赢得周老整版美食推荐', icon: '报' },
    { id: 'anti_premade', name: '铁骨拒料理包', desc: '全程坚守现炒底线拒绝预制菜诱惑', icon: '魂' },
    { id: 'recipe_master', name: '硬菜大满贯', desc: '累计解锁 8 道及以上中华招牌硬菜谱', icon: '谱' },
    { id: 'mythic_clear', name: '满汉食神', desc: '达成神话隐藏结局「满汉食神」', icon: '神' }
  ];

  function evaluateEnding(st, forcedBankrupt) {
    var flags = st.storyFlags || {};
    if (forcedBankrupt || st.reputation <= 12) {
      return ENDINGS[5]; // dusty_sign
    }
    var mythicOk = st.totalRevenue >= 35000 &&
      st.reputation >= 80 &&
      st.integrity >= 75 &&
      Boolean(flags.critic_featured) &&
      Boolean(flags.wedding_legend || flags.chef_stayed) &&
      !flags.used_premade &&
      !flags.chain_partner;
    if (mythicOk) {
      return ENDINGS[0]; // mythic_god
    }
    if ((flags.chain_partner || flags.used_premade || st.integrity < 45) && st.totalRevenue >= 14000) {
      return ENDINGS[2]; // chain_tycoon
    }
    if (st.totalRevenue >= 20000 && st.reputation >= 70 && st.integrity >= 60) {
      return ENDINGS[1]; // wokhei_master
    }
    if (st.reputation >= 68 && st.integrity >= 68) {
      return ENDINGS[3]; // warm_alley
    }
    return ENDINGS[4]; // iron_survivor
  }

  function buildArcRecap(flags) {
    var f = flags || {};
    var lines = [];
    if (f.critic_crown) {
      lines.push('【美食专栏】周老力荐入选传世金匾，城报整版头条引爆全城！');
    } else if (f.critic_featured) {
      lines.push('【美食专栏】坚持蛋炒饭现炒锅气，赢得周老整版专访盛赞！');
    } else if (f.critic_lost) {
      lines.push('【美食专栏】初试蛋炒饭敷衍了事，错失城报头版推介良机。');
    } else {
      lines.push('【美食专栏】以朴实烟火气获周老临别勉励，灶头初心未忘。');
    }

    if (f.chef_stayed && f.master_team) {
      lines.push('【主厨婚宴】重情留住阿强拿下20桌婚宴，共创镇楼佛跳墙！');
    } else if (f.wedding_legend) {
      lines.push('【主厨婚宴】顶住前夜挖角亲自掌勺救下20桌婚宴，一战封神！');
    } else {
      lines.push('【主厨婚宴】历经后厨人事风波稳住阵脚，磨炼出掌勺硬功夫。');
    }

    if (f.pure_artisan || (f.refused_premade && !f.chain_partner)) {
      lines.push('【现炒之路】铁骨拒绝料理包与买断，成全城明厨现炒标杆！');
    } else if (f.chain_partner || f.used_premade) {
      lines.push('【现炒之路】拥抱快鲜链与连锁资本，换来高速扩张与巨额营收。');
    } else {
      lines.push('【现炒之路】在效率与匠心之间走稳折中路线，平稳度过25天。');
    }
    return lines;
  }

  AIGCUtils.EndingsData = {
    ENDINGS: ENDINGS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    evaluateEnding: evaluateEnding,
    buildArcRecap: buildArcRecap
  };
})();
