/**
 * endings-data.js — 《街头理发店：从推子到总监》6 大差异化结局 + 称号与人生战报评定
 * 多维综合判定：最终资产 × 口碑声誉 × 良心度 × 办卡度 × 3条暗线因果 × 店铺阶数 × 二刷神话词条
 */
(function () {
  var SB = window.StreetBarber = window.StreetBarber || {};

  SB.ENDINGS = [
    {
      id: 'ending_myth_master',
      title: '金剪刀国潮宗师',
      badge: '神话隐藏结局 · SSR',
      color: '#FFD972',
      accent: '#D63A2F',
      beatPercent: 99,
      summary: '从老槐树下 15 元一把电推子，到执掌城市首席美学沙龙。你帮社恐少年逆袭成大厂主管，靠过硬手艺熬走办卡黑店，更以大格局分红托举学徒夺得省赛金奖——全城皆知，你的剪刀里有江湖最暖的良心与绝活！',
      unlockHint: '3条暗线全圆满 + 口碑≥85 + 良心≥78 + 店铺≥4阶（或二刷集齐7款图鉴）'
    },
    {
      id: 'ending_chief_director',
      title: '全城排队的首席总监',
      badge: '手艺巅峰结局 · SR',
      color: '#F0B43A',
      accent: '#2264B8',
      beatPercent: 94,
      summary: '你凭借炉火纯青的「只要剪一点点」神级刀工与超高口碑，一路把街边摊干成了全城潮人排号打卡的明星沙龙。不靠办卡套路，单凭手艺就站上了行业巅峰！',
      unlockHint: '总营业额≥5500 + 口碑≥74 + 店铺≥4阶'
    },
    {
      id: 'ending_oldstreet_guardian',
      title: '老街灯火守艺人',
      badge: '口碑温暖结局 · SR',
      color: '#26A46E',
      accent: '#F0B43A',
      beatPercent: 86,
      summary: '你或许没开出金碧辉煌的连锁大厦，却守住了老街最有温度的那盏红白蓝三色灯。三代街坊从小到大都认准你这把不推卡的推子，人间烟火因你格外踏实。',
      unlockHint: '良心≥72 + 口碑≥68'
    },
    {
      id: 'ending_card_tycoon',
      title: '霓虹连锁大老板',
      badge: '办卡流派结局 · R',
      color: '#E06B9F',
      accent: '#2264B8',
      beatPercent: 78,
      summary: '你把办卡话术与充值套餐玩到了极致，短短 25 天资金翻倍、连开数家霓虹分店。虽然同城论坛天天调侃「剪发五分钟、办卡半小时」，但厚厚的账本确实闪闪发光。',
      unlockHint: '办卡倾向≥45 + 资产≥3200 + 良心<55'
    },
    {
      id: 'ending_alley_craftsman',
      title: '巷口老推子手艺人',
      badge: '踏实求生结局 · N',
      color: '#C79A6B',
      accent: '#6E5446',
      beatPercent: 64,
      summary: '经历暴雨停水、同行砸盘与五次房租大考，你咬牙稳住了这间街头理发小店。虽然离顶级总监还差临门一脚，但手艺在手、街坊在侧，二刷必能冲上巅峰！',
      unlockHint: '稳健撑过 25 天营业周期'
    },
    {
      id: 'ending_bankrupt',
      title: '推子收摊·江湖再见',
      badge: '翻车结局 · B',
      color: '#E04338',
      accent: '#4A2E1E',
      beatPercent: 28,
      summary: '或是房租压垮资金链，或是剪毁推卡透支了老街口碑，老槐树下的红白蓝灯柱暂时熄灭。别灰心——记好这回踩过的坑，擦亮推子二刷东山再起！',
      unlockHint: '资金耗尽破产或口碑清零关店'
    }
  ];

  SB.evaluateEnding = function (state, meta) {
    var flags = state.storyFlags || {};
    var arcsDone = (flags.arc1_complete ? 1 : 0) + (flags.arc2_complete ? 1 : 0) + (flags.arc3_complete ? 1 : 0);
    var atlasCount = Object.keys((meta && meta.unlockedHairs) || {}).length;
    var isSecondRun = (meta && meta.playthroughCount || 0) >= 1;

    if (state.bankrupt || state.rep <= 0) {
      return SB.ENDINGS[5];
    }
    if ((arcsDone >= 3 && state.rep >= 85 && state.conscience >= 78 && state.shopTier >= 4) ||
        (isSecondRun && arcsDone >= 2 && state.rep >= 82 && state.conscience >= 75 && atlasCount >= 7)) {
      return SB.ENDINGS[0];
    }
    if (state.cardPush >= 45 && state.totalRevenue >= 3200 && state.conscience < 55) {
      return SB.ENDINGS[3];
    }
    if (state.totalRevenue >= 5500 && state.rep >= 74 && state.shopTier >= 4) {
      return SB.ENDINGS[1];
    }
    if (state.conscience >= 72 && state.rep >= 68) {
      return SB.ENDINGS[2];
    }
    return SB.ENDINGS[4];
  };

  SB.buildArcRecap = function (flags) {
    flags = flags || {};
    var lines = [];
    if (flags.arc1_complete) {
      lines.push('● 社恐小伙阿杰逆袭大厂HR，婚礼首席与60人团建大单全托付于你');
    } else if (flags.ajie_corp_deal) {
      lines.push('● 第3天免单帮阿杰逆袭，第13天收获大厂60人团建大单');
    } else if (flags.ajie_scammed) {
      lines.push('● 曾向求职小伙推卡，惨遭同城发帖曝光口碑受损');
    } else {
      lines.push('● 与求职青年阿杰擦肩而过，未结下深厚人情');
    }

    if (flags.arc2_complete) {
      lines.push('● 坚守明码标价熬走跑路黑店凯文，获授诚信示范商户并扩建双铺');
    } else if (flags.absorbed_clients) {
      lines.push('● 隔壁花哨美发厅卷款跑路后，你免费补救老客口碑封神');
    } else if (flags.heavy_card_push) {
      lines.push('● 跟风狂推储值卡，隔壁跑路时遭遇街坊挤兑退卡风波');
    } else {
      lines.push('● 在9.9元砸盘商战中稳扎稳打守住了自家门面');
    }

    if (flags.arc3_complete) {
      lines.push('● 倾囊相授并分红30%留住小虎，师徒共夺省赛金奖名扬全城');
    } else if (flags.xiaohu_partner) {
      lines.push('● 拿出利润分红留下学徒小虎，师徒并肩效率翻倍');
    } else if (flags.xiaohu_left) {
      lines.push('● 洗头小弟小虎遗憾离开，独自扛起整间理发店');
    } else {
      lines.push('● 凭一己之力挥动推子，走完25天街头创业路');
    }
    return lines;
  };
})();
