(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  AIGCUtils.Data = AIGCUtils.Data || {};

  // ── 6大差异化结局（综合资产、口碑、良心度、暗线因果多维判定，绝不只看钱） ──
  var ENDINGS = [
    {
      id: 'ending_soul_canteen',
      isHidden: true,
      rank: 'SSR · 隐藏神话结局',
      title: '深夜灵魂食堂',
      badgeColor: '#FFD166',
      accentColor: '#FF5A1F',
      beatPercent: 99,
      conditionHint: '良心≥78、口碑≥82、三条暗线均善因结善果且总营业额≥28000',
      epilogue: '你没有把烧烤只当一门冷冰冰的生意。老郑带着工地兄弟来这里庆功，阿弦的吉他在灯笼下响彻四季，小川与你并肩守护每一份现切鲜肉的良心。整座城市失意、加班、相爱的人都知道：凌晨三点只要这盏炭火还亮着，人生就还有热乎气。'
    },
    {
      id: 'ending_tycoon',
      isHidden: false,
      rank: 'S · 巅峰商业传奇',
      title: '全城夜宵大亨',
      badgeColor: '#38E8C6',
      accentColor: '#FFD166',
      beatPercent: 95,
      conditionHint: '解锁T5总店或总营业额≥42000，口碑≥65',
      epilogue: '从城中村一辆手推炭火车起步，你在25个不眠之夜里踩准每一次炭火节奏与行业节点，打造出横扫全城的「深夜灵魂烧烤总店」，日销数千串、冷链自营，成为全城餐饮界公认的夜宵大亨！'
    },
    {
      id: 'ending_partner',
      isHidden: false,
      rank: 'A+ · 格局共赢结局',
      title: '烟火连锁掌门',
      badgeColor: '#FF8C2B',
      accentColor: '#38E8C6',
      beatPercent: 89,
      conditionHint: '达成徒弟小川合伙共赢暗线，且总营业额≥18000、口碑≥68',
      epilogue: '你懂得独行快、众行远的江湖格局。分出干股带徒弟小川共创分店，既保住了自己的身体，又把祖传撒料和炭火标准复制到全城各大夜市，师徒同心铸就一方烟火版图！'
    },
    {
      id: 'ending_night_king',
      isHidden: false,
      rank: 'A · 江湖名号结局',
      title: '夜市扛把子',
      badgeColor: '#FF3B6B',
      accentColor: '#FFD166',
      beatPercent: 82,
      conditionHint: '解锁T3以上店面且总营业额≥12000、口碑≥55',
      epilogue: '无论城管划线、台风暴雨还是连锁砸盘，都没把你压垮！如今整条夜市提起你的炭火手艺无不竖起大拇指，门外天天排起长凳，你就是当之无愧的「夜市扛把子」！'
    },
    {
      id: 'ending_corner',
      isHidden: false,
      rank: 'B · 踏实小康结局',
      title: '街角小老板',
      badgeColor: '#9B8CFF',
      accentColor: '#FFD166',
      beatPercent: 64,
      conditionHint: '顺利撑过25夜且最终资金≥1500、口碑≥35',
      epilogue: '虽然没能扩张成铺天盖地的连锁大亨，但你守着街角红火的大排档，攒下了一笔厚实家底与满墙老熟客笑脸。人间至味是清欢，这口滚烫的炭火足够把小日子过得红火安稳。'
    },
    {
      id: 'ending_home',
      isHidden: false,
      rank: 'C · 江湖历练结局',
      title: '卷铺盖回乡',
      badgeColor: '#A096B0',
      accentColor: '#FF6B6B',
      beatPercent: 32,
      conditionHint: '资金见底或口碑崩盘，黯然收摊总结教训',
      epilogue: '25夜江湖风急浪高，鲜货损耗、炭火烤焦与恶性竞争让你交了沉重学费。收起铁皮炭炉回乡休整，摸清了穿串损耗与人心冷暖的门道，来年春天再杀回这片滚烫夜市！'
    }
  ];

  // ── 行业秘方 / 成就图鉴（通过 KwaiStorage 跨局持久保存） ───────────────────
  var CODEX_RECIPES = [
    { id: 'first_sizzle', name: '第一把滋滋爆油', desc: '完美黄金火候起串，开启烟火江湖', bonus: '起串小费 +5%' },
    { id: 'combo_master', name: '炭火节奏大师', desc: '单局达成 6 连击黄金起串', bonus: '连击倍率提升' },
    { id: 'xinjiang_cumin', name: '白孜然核桃香粉', desc: '向阿力木大叔虚心请教解锁', bonus: '羊肉串售价 +15%' },
    { id: 'golden_garlic', name: '粤式金银蒜蓉酱', desc: '向退休粤菜大厨学艺解锁', bonus: '烤生蚝鲜香 +15%' },
    { id: 'vinegar_chive', name: '陈醋秘汁烤韭菜', desc: '听山西老饕指点调出秘酱', bonus: '烤韭菜口碑加成' },
    { id: 'jinzhou_kidney', name: '锦州45度斜刀腰子', desc: '向东北烧烤老炮拜师解锁', bonus: '烤腰子暴击 +20%' },
    { id: 'soul_oyster', name: '音乐节灵魂生蚝', desc: '完成阿弦音乐节联名暗线解锁', bonus: '全品小费 +12%' },
    { id: 'all_arcs_good', name: '烟火三善果', desc: '单局同时促成老郑、阿弦、小川三条暗线圆满', bonus: '解锁隐藏神话结局钥匙' }
  ];

  function evaluateEnding(state) {
    var flags = state.storyFlags || {};
    var goodArcs = 0;
    if (flags.zhengBoomerangWin) goodArcs += 1;
    if (flags.axianViralSuccess) goodArcs += 1;
    if (flags.chuanPartner) goodArcs += 1;

    var totalRev = state.totalRevenue || 0;
    var rep = state.reputation || 0;
    var cons = state.conscience || 0;
    var money = state.money || 0;

    if (cons >= 78 && rep >= 82 && goodArcs >= 3 && totalRev >= 28000) {
      return ENDINGS[0]; // 深夜灵魂食堂（隐藏）
    }
    if ((state.tierLevel >= 5 || totalRev >= 42000) && rep >= 65) {
      return ENDINGS[1]; // 全城夜宵大亨
    }
    if (flags.chuanPartner && totalRev >= 18000 && rep >= 68) {
      return ENDINGS[2]; // 烟火连锁掌门
    }
    if ((state.tierLevel >= 3 || totalRev >= 12000) && rep >= 55) {
      return ENDINGS[3]; // 夜市扛把子
    }
    if (money >= 1200 && rep >= 35 && totalRev >= 4200) {
      return ENDINGS[4]; // 街角小老板
    }
    return ENDINGS[5]; // 卷铺盖回乡
  }

  AIGCUtils.Data.ENDINGS = ENDINGS;
  AIGCUtils.Data.CODEX_RECIPES = CODEX_RECIPES;
  AIGCUtils.Data.evaluateEnding = evaluateEnding;
})();
