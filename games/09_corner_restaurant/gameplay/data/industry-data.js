(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};

  // 角色档案与程序化情绪头像配置
  var CHARACTERS = {
    boss: { id: 'boss', name: '我（掌柜）', role: '街角饭馆主理人', coat: '#B5301C', hair: '#231815', hat: 'bandana', badge: '掌' },
    chef_qiang: { id: 'chef_qiang', name: '阿强师傅', role: '猛火掌勺主厨', coat: '#F5EFE2', hair: '#2A1D18', hat: 'toque', badge: '厨' },
    editor_zhou: { id: 'editor_zhou', name: '周老爷子', role: '城报美食专栏老编辑', coat: '#4A5568', hair: '#C8C6C0', hat: 'glasses', badge: '评' },
    agent_qian: { id: 'agent_qian', name: '钱总', role: '快鲜链加盟商总监', coat: '#24344D', hair: '#1E1A18', hat: 'suit', badge: '商' },
    inspector: { id: 'inspector', name: '陈督察', role: '街道食安明厨检查员', coat: '#2B5B84', hair: '#25211E', hat: 'cap', badge: '检' },
    fish_wife: { id: 'fish_wife', name: '鲜鱼翠嫂', role: '早市河鲜老摊主', coat: '#2E7D5B', hair: '#2D201B', hat: 'scarf', badge: '鲜' },
    uncle_zhang: { id: 'uncle_zhang', name: '张大叔', role: '村里红白喜事总管', coat: '#9E2A2B', hair: '#4A433D', hat: 'none', badge: '喜' },
    aunt_li: { id: 'aunt_li', name: '街坊李婶', role: '巷口十年老回头客', coat: '#8E4A6B', hair: '#3B2F2B', hat: 'bun', badge: '邻' },
    blogger: { id: 'blogger', name: '阿探', role: '同城寻味探店达人', coat: '#D97706', hair: '#362317', hat: 'beret', badge: '探' }
  };

  // 12道招牌硬菜谱图鉴（通过经营、早市、事件与暗线解锁，跨局持久保存）
  var RECIPES = [
    { id: 'egg_rice', name: '黄金蛋炒饭', tier: 1, tag: '基本功试金石', dishArt: 'chicken', bonus: '出菜基础单价 +4%', unlockHint: '开店即会：米粒粒粒分明挂蛋液，最见掌勺功底。' },
    { id: 'pepper_pork', name: '翡翠青椒肉丝', tier: 1, tag: '锅气代表作', dishArt: 'pork', bonus: '黄金锅气单价 +5%', unlockHint: '猛火快炒八秒断生，青椒脆嫩肉丝滑口。' },
    { id: 'spicy_chicken', name: '歌乐山辣子土鸡', tier: 1, tag: '高利招牌', dishArt: 'chicken', bonus: '土鸡类出菜 +8%', unlockHint: '早市抄底散养土鸡并出锅即可入谱。' },
    { id: 'braised_shrimp', name: '油焖大河虾', tier: 1, tag: '镇店硬菜', dishArt: 'shrimp', bonus: '河虾类出菜 +8%', unlockHint: '早市抄底活蹦河虾并出锅即可入谱。' },
    { id: 'dongpo_pork', name: '秘制东坡红烧肉', tier: 1, tag: '爆款翻台', dishArt: 'pork', bonus: '五花肉出菜 +8%', unlockHint: '早市抄底三层五花肉并出锅即可入谱。' },
    { id: 'chili_fish', name: '湘味剁椒鱼头', tier: 2, tag: '回头客必点', dishArt: 'shrimp', bonus: '口碑获取 +6%', unlockHint: '升至2阶红砖炒菜馆或早市事件解锁。' },
    { id: 'drypot_tripe', name: '干锅爆炒肥肠', tier: 2, tag: '夜宵下酒王', dishArt: 'pork', bonus: '连击倍率上限提升', unlockHint: '通过后厨行业事件或连击达6次解锁。' },
    { id: 'boiled_fish', name: '沸腾水煮活鱼', tier: 3, tag: '明档吸睛王', dishArt: 'shrimp', bonus: '鲜度衰减减缓', unlockHint: '升至3阶两层大排档自动解锁。' },
    { id: 'squirrel_fish', name: '松鼠桂鱼', tier: 3, tag: '宴席撑场菜', dishArt: 'chicken', bonus: '喜宴大单收益 +10%', unlockHint: '完成第10天婚宴大考或口碑达75解锁。' },
    { id: 'braised_abalone', name: '老火鲍汁扣鹅掌', tier: 4, tag: '包厢压轴菜', dishArt: 'pork', bonus: '包厢茶位费翻倍', unlockHint: '升至4阶满汉大酒楼自动解锁。' },
    { id: 'buddha_jumps', name: '金汤聚宝佛跳墙', tier: 4, tag: '镇楼重器', dishArt: 'banquet', bonus: '单日营业额 +10%', unlockHint: '主厨暗线或第16天名厨协作解锁。' },
    { id: 'imperial_feast', name: '满汉全席聚宝鼎', tier: 5, tag: '传世御膳', dishArt: 'banquet', bonus: '全菜品收益 +15%', unlockHint: '升至5阶中华老字号或达成神话暗线解锁。' }
  ];

  // 34个本作专属真实中餐馆行业事件（覆盖早市验鲜、后厨火候、明厨卫生、同行竞争、食客百态、成本博弈）
  var INDUSTRY_EVENTS = [
    {
      id: 'ind_01_water_shrimp',
      minDay: 1, maxDay: 24,
      speaker: 'fish_wife', mood: 'alert',
      title: '早市河虾疑有压秤水袋',
      desc: '天还没亮，隔壁新来的水产贩子报价比翠嫂低三成，但你伸手一捏泡沫箱底，冰水沉得离谱，活虾弹跳也发软。',
      choices: [
        { text: '坚持从翠嫂拿现捞活虾', tags: ['资金-45', '鲜度+14', '口碑+5'], fx: { wallet: -45, freshness: 14, reputation: 5, integrity: 4, stock: { shrimp: 3 } }, toast: '活虾下锅红亮脆弹，老客直呼鲜掉眉毛！' },
        { text: '贪便宜收一批低价水货', tags: ['资金-15', '鲜度-12', '口碑-6'], fx: { wallet: -15, freshness: -12, reputation: -6, integrity: -6, stock: { shrimp: 3 } }, toast: '缩水严重还带腥味，有食客吃出不对劲。' }
      ]
    },
    {
      id: 'ind_02_free_range_chicken',
      minDay: 1, maxDay: 24,
      speaker: 'fish_wife', mood: 'happy',
      title: '山里农户挑来六只走地老母鸡',
      desc: '早市收尾时老乡拉着一笼麻羽走地鸡，爪子细硬带黄油，炖汤爆炒都绝配，但要一次性全收。',
      choices: [
        { text: '咬牙全盘吃下备做招牌', tags: ['资金-70', '鲜度+12', '土鸡+5'], fx: { wallet: -70, freshness: 12, reputation: 4, stock: { chicken: 5 }, unlockRecipe: 'spicy_chicken' }, toast: '散养土鸡入灶香气飘半条街！' },
        { text: '只挑两只试水保流动资金', tags: ['资金-28', '土鸡+2', '精力+4'], fx: { wallet: -28, freshness: 5, energy: 4, stock: { chicken: 2 } }, toast: '稳妥周转，账面资金更宽裕。' }
      ]
    },
    {
      id: 'ind_03_pork_belly_cut',
      minDay: 2, maxDay: 24,
      speaker: 'chef_qiang', mood: 'serious',
      title: '屠宰场头茬三层精品五花',
      desc: '肉铺老板凌晨四点给你留了半扇肋条五花，肥瘦五层分明，烧出来颤巍巍油而不腻，就是得自己赶早去扛。',
      choices: [
        { text: '凌晨骑三轮亲去拉货', tags: ['精力-10', '资金-55', '五花+5', '口碑+5'], fx: { energy: -10, wallet: -55, freshness: 10, reputation: 5, stock: { pork: 5 }, unlockRecipe: 'dongpo_pork' }, toast: '头茬五花切四方坨，炖出一锅琥珀油光！' },
        { text: '多睡会儿等上午送普通肉', tags: ['精力+8', '资金-35', '鲜度-4'], fx: { energy: 8, wallet: -35, freshness: -4, stock: { pork: 3 } }, toast: '补了回笼觉，可惜五花偏肥翻台慢了些。' }
      ]
    },
    {
      id: 'ind_04_明厨_hood_oil',
      minDay: 2, maxDay: 24,
      speaker: 'inspector', mood: 'serious',
      title: '抽油烟机风道积油滴滴答答',
      desc: '午市刚过，猛火灶上方烟罩边缘开始挂油珠，既呛眼又有明火窜烟道隐患，洗一次专业风道要花一笔工钱。',
      choices: [
        { text: '立刻请师傅彻底拆洗风道', tags: ['资金-95', '口碑+7', '良心+6'], fx: { wallet: -95, reputation: 7, integrity: 6, freshness: 4 }, toast: '明厨锃亮无油垢，路过食客看了都放心！' },
        { text: '自己拿碱水擦个表面撑两天', tags: ['精力-12', '口碑-4'], fx: { energy: -12, reputation: -4, integrity: -4 }, toast: '满身油烟味累得腰酸，后厨看着还是发暗。' }
      ]
    },
    {
      id: 'ind_05_waste_oil_buyer',
      minDay: 2, maxDay: 24,
      speaker: 'agent_qian', mood: 'smug',
      title: '黑衣收油贩子后门搭讪',
      desc: '晚市收摊时，一个开无牌面包车的汉子敲后门，出高价买你的潲水油，还神秘兮兮推销「低价复炼红油」。',
      choices: [
        { text: '轰出门并签正规餐厨回收单', tags: ['口碑+6', '良心+10', '资金+25'], fx: { wallet: 25, reputation: 6, integrity: 10 }, toast: '正规台账贴在明厨墙上，老街坊竖起大拇指！' },
        { text: '图高价私卖废油不管去向', tags: ['资金+140', '良心-15', '口碑-8'], fx: { wallet: 140, reputation: -8, integrity: -15 }, toast: '账面多了笔横财，但心里总觉得对不住街坊。' }
      ]
    },
    {
      id: 'ind_06_gas_pressure',
      minDay: 3, maxDay: 23,
      speaker: 'chef_qiang', mood: 'shock',
      title: '晚高峰煤气罐结霜火压骤降',
      desc: '正值七点翻台最高峰，两只大液化气钢瓶外皮结满白霜，火焰发黄发飘，炒不出猛火锅气，三桌客人开始催菜。',
      choices: [
        { text: '加急换双联猛火阀稳住蓝焰', tags: ['资金-85', '口碑+6', '精力-6'], fx: { wallet: -85, reputation: 6, energy: -6 }, toast: '火苗呼的一声蹿蓝，锅气回归客桌掌声一片！' },
        { text: '用温水浇瓶硬扛出完这波单', tags: ['精力-14', '口碑-5'], fx: { energy: -14, reputation: -5 }, toast: '几道菜出了水汤没锅气，老饕皱着眉头结账。' }
      ]
    },
    {
      id: 'ind_07_blogger_freeload',
      minDay: 3, maxDay: 24,
      speaker: 'blogger', mood: 'smug',
      title: '自称十万粉探店达人要求免单',
      desc: '举着补光灯的小伙点满一桌河虾土鸡红烧肉，拍完照压低声音说：「老板免单再补两百车马费，我给你夸上同城热榜。」',
      choices: [
        { text: '硬气拒免单：好菜靠口碑不靠吹', tags: ['资金+160', '口碑+6', '良心+6'], fx: { wallet: 160, reputation: 6, integrity: 6 }, toast: '隔壁桌大爷拍手叫好，顺手发圈帮咱引来一拨真食客！' },
        { text: '送道小菜换他如实拍灶台现炒', tags: ['资金+90', '口碑+9', '鲜度-3'], fx: { wallet: 90, reputation: 9, freshness: -3, integrity: 2 }, toast: '镜头拍到滋滋冒火的大铁锅，视频引来不少年轻食客！' },
        { text: '全免单塞红包求他猛夸', tags: ['资金-150', '口碑-4', '良心-6'], fx: { wallet: -150, reputation: -4, integrity: -6 }, toast: '捧杀招来一堆挑刺客，反倒落了下乘。' }
      ]
    },
    {
      id: 'ind_08_old_neighbor_tab',
      minDay: 2, maxDay: 22,
      speaker: 'aunt_li', mood: 'worried',
      title: '老街坊工地发薪延迟想赊顿饭',
      desc: '常来捧场的李婶带着刚下夜班的儿子来吃面，摸遍口袋少了几十块，红着脸问能不能先记账月底结。',
      choices: [
        { text: '大气免单还多添一勺红烧肉', tags: ['资金-30', '口碑+10', '良心+8'], fx: { wallet: -30, reputation: 10, integrity: 8 }, toast: '李婶逢人便夸你厚道，整条巷子成了你的活招牌！' },
        { text: '客气记在账本上照价月底结', tags: ['口碑+4', '良心+3'], fx: { reputation: 4, integrity: 3 }, toast: '不伤体面又有规矩，月底李婶准时把账结清。' }
      ]
    },
    {
      id: 'ind_09_rainstorm_awning',
      minDay: 3, maxDay: 24,
      speaker: 'aunt_li', mood: 'alert',
      title: '午后突降大暴雨打湿门口摊位',
      desc: '豆大的雨点砸下来，外摆桌椅瞬间淋透，客流眼看要断，但刚炖好的一锅红烧肉香气正浓。',
      choices: [
        { text: '撑防雨棚递姜茶留住避雨客', tags: ['精力-10', '资金+110', '口碑+8'], fx: { energy: -10, wallet: 110, reputation: 8, integrity: 5 }, toast: '雨天一碗热姜茶配现炒热菜，避雨客全变成死忠粉！' },
        { text: '提前收外摆趁雨休整养精力', tags: ['精力+16', '鲜度-5'], fx: { energy: 16, freshness: -5 }, toast: '养足了精神，可惜几份备菜放久了鲜度略降。' }
      ]
    },
    {
      id: 'ind_10_delivery_rush',
      minDay: 3, maxDay: 24,
      speaker: 'chef_qiang', mood: 'alert',
      title: '雨天外卖爆单骑手挤满门口',
      desc: '堂食已经坐满，外卖单又滴滴响个不停，骑手焦急催餐，但猛火现炒每锅最多出两份。',
      choices: [
        { text: '咬牙现炒并给骑手倒热茶致歉', tags: ['精力-12', '资金+190', '口碑+6'], fx: { energy: -12, wallet: 190, reputation: 6, integrity: 4 }, toast: '虽累到胳膊发酸，但全五星好评刷满屏幕！' },
        { text: '把几份大锅炖菜提前盛盒提速', tags: ['资金+150', '精力-4', '口碑-4'], fx: { wallet: 150, energy: -4, reputation: -4, integrity: -3 }, toast: '出餐快了一倍，但有食客评论「不如堂食脆爽」。' }
      ]
    },
    {
      id: 'ind_11_freezer_power',
      minDay: 4, maxDay: 24,
      speaker: 'chef_qiang', mood: 'shock',
      title: '老冰柜压缩机半夜罢工',
      desc: '清晨推开后厨门，冰柜温度飙到十二度，里头存着昨日剩下的半盆鲜虾和五花肉，闻着隐约有点发闷。',
      choices: [
        { text: '宁亏本全数倒掉立刻买新冰柜', tags: ['资金-140', '鲜度+16', '良心+10', '口碑+5'], fx: { wallet: -140, freshness: 16, reputation: 5, integrity: 10 }, toast: '严守食安底线，新冰柜制冷极稳，绝不卖隔夜坏货！' },
        { text: '加重辣椒花椒盖味照样下锅', tags: ['资金+40', '鲜度-18', '口碑-12', '良心-14'], fx: { wallet: 40, freshness: -18, reputation: -12, integrity: -14 }, toast: '有食客吃出异味当场拍桌离席，口碑大受打击！' }
      ]
    },
    {
      id: 'ind_12_red_oil_secret',
      minDay: 4, maxDay: 23,
      speaker: 'chef_qiang', mood: 'happy',
      title: '阿强提议熬一桶秘制复合红油',
      desc: '用二荆条、子弹头、灯笼椒配草果香叶，分三次控温泼菜籽油，熬好能把辣子鸡和肥肠的香味顶上一个大台阶。',
      choices: [
        { text: '舍得下好料小火慢熬三小时', tags: ['资金-80', '精力-8', '口碑+8', '解菜谱'], fx: { wallet: -80, energy: -8, reputation: 8, integrity: 4, unlockRecipe: 'drypot_tripe' }, toast: '红油亮若琥珀、辣而不燥，解锁秘方「干锅爆炒肥肠」！' },
        { text: '买现成桶装辣油省时省力', tags: ['资金-25', '精力+5', '口碑-2'], fx: { wallet: -25, energy: 5, reputation: -2 }, toast: '省了功夫，味道却少了那股勾魂的复合椒香。' }
      ]
    },
    {
      id: 'ind_13_food_sample_check',
      minDay: 5, maxDay: 24,
      speaker: 'inspector', mood: 'serious',
      title: '食安办突击抽检留样与进货票',
      desc: '陈督察拿着执法记录仪进后厨，重点查48小时菜品留样柜、生熟砧板分色和早市肉菜检疫票据。',
      choices: [
        { text: '坦然迎检展示明厨分色台账', tags: ['口碑+10', '良心+8', '资金+80'], fx: { reputation: 10, integrity: 8, wallet: 80 }, toast: '拿下街道「食安示范店」红榜贴门头，街坊更信赖！' },
        { text: '临时手忙脚乱补台账交整改费', tags: ['资金-110', '精力-10', '口碑-5'], fx: { wallet: -110, energy: -10, reputation: -5 }, toast: '吃一堑长一智，以后进货单每笔都得贴齐！' }
      ]
    },
    {
      id: 'ind_14_rival_price_war',
      minDay: 5, maxDay: 24,
      speaker: 'aunt_li', mood: 'worried',
      title: '对面新开快餐店打9.9元盖饭砸盘',
      desc: '斜对面亮起刺眼灯箱，全场料理包盖饭九块九还送饮料，中午把不少图便宜的上班族吸了过去。',
      choices: [
        { text: '推出明档现炒18元锅气快餐硬刚', tags: ['精力-8', '口碑+8', '资金+130'], fx: { energy: -8, reputation: 8, wallet: 130, integrity: 5 }, toast: '热锅现炒满街飘香，吃腻料理包的白领全跑回来了！' },
        { text: '跟着降价赔本甩卖抢人头', tags: ['资金-90', '精力-12', '口碑+2'], fx: { wallet: -90, energy: -12, reputation: 2 }, toast: '忙了一天账面反而倒贴，价格战伤敌八百自损一千。' }
      ]
    },
    {
      id: 'ind_15_cut_finger',
      minDay: 6, maxDay: 23,
      speaker: 'chef_qiang', mood: 'worried',
      title: '配菜学徒小豆切椒划伤手指',
      desc: '晚市备料太急，年轻学徒小豆不小心划破左手食指，血滴在砧板边，吓得脸色发白。',
      choices: [
        { text: '立刻消毒换新砧板送医还发慰问金', tags: ['资金-95', '精力-8', '良心+10', '口碑+6'], fx: { wallet: -95, energy: -8, integrity: 10, reputation: 6 }, toast: '换了整套新刀板严防污染，后厨兄弟们更死心塌地！' },
        { text: '缠创可贴让他戴手套继续切', tags: ['精力-2', '良心-10', '口碑-6'], fx: { energy: -2, integrity: -10, reputation: -6 }, toast: '后厨人心寒了半截，干活效率反倒降了下来。' }
      ]
    },
    {
      id: 'ind_16_fish_head_season',
      minDay: 6, maxDay: 24,
      speaker: 'fish_wife', mood: 'happy',
      title: '水库大花鲢开捕鱼头肥美',
      desc: '水库头网起鱼，个个六七斤重的大花鲢鱼头，肉厚胶质满，配老坛剁椒上锅清蒸一绝！',
      choices: [
        { text: '抢购十颗大鱼头推当季头牌菜', tags: ['资金-90', '口碑+8', '鲜度+10', '解菜谱'], fx: { wallet: -90, reputation: 8, freshness: 10, stock: { shrimp: 3 }, unlockRecipe: 'chili_fish' }, toast: '剁椒鱼头端上桌满堂喝彩，解锁招牌「湘味剁椒鱼头」！' },
        { text: '只进两颗留给熟客预约', tags: ['资金-30', '口碑+4', '鲜度+5'], fx: { wallet: -30, reputation: 4, freshness: 5 }, toast: '饥饿营销吊足熟客胃口，零损耗稳稳落袋！' }
      ]
    },
    {
      id: 'ind_17_bad_review_extort',
      minDay: 6, maxDay: 24,
      speaker: 'blogger', mood: 'alert',
      title: '线上评分突现三条雷同恶意差评',
      desc: '后台一夜之间冒出三条措辞一模一样的差评，连菜名都写错了，明显是同行雇水军抹黑。',
      choices: [
        { text: '晒出明厨监控与当晚实拍公开回应', tags: ['精力-8', '口碑+9', '良心+6'], fx: { energy: -8, reputation: 9, integrity: 6 }, toast: '热心老客纷纷晒实拍力挺，谣言不攻自破反涨一波粉！' },
        { text: '花钱找公关删帖买好评对冲', tags: ['资金-150', '良心-8'], fx: { wallet: -150, integrity: -8 }, toast: '差评虽压下去了，但这笔冤枉钱花得肉疼。' }
      ]
    },
    {
      id: 'ind_18_old_broth_pot',
      minDay: 7, maxDay: 24,
      speaker: 'chef_qiang', mood: 'happy',
      title: '老汤卤锅要不要加鸡骨猪筒骨续命',
      desc: '卤水越老越香，但每天都得下真材实料的大棒骨和老母鸡吊鲜，隔壁有人劝你加一勺增香膏省八成成本。',
      choices: [
        { text: '雷打不动天天筒骨老鸡吊真高汤', tags: ['资金-75', '鲜度+10', '口碑+7', '良心+8'], fx: { wallet: -75, freshness: 10, reputation: 7, integrity: 8 }, toast: '掀开锅盖醇厚骨香扑鼻，绝无科技狠活口干感！' },
        { text: '偷懒放半勺复合增香粉顶一顶', tags: ['资金+50', '良心-12', '口碑-7'], fx: { wallet: 50, integrity: -12, reputation: -7 }, toast: '老饕喝两口就发觉喉咙发齁，连汤都没喝完。' }
      ]
    },
    {
      id: 'ind_19_pipe_gas_upgrade',
      minDay: 8, maxDay: 24,
      speaker: 'inspector', mood: 'happy',
      title: '街道补贴「瓶改管」安全天然气',
      desc: '街道推行餐饮液化气改管道天然气工程，不仅火力更稳、彻底告别半夜换罐，街道还能补贴一半施工费。',
      choices: [
        { text: '立刻报名改造，一劳永逸', tags: ['资金-180', '精力+12', '口碑+8', '良心+6'], fx: { wallet: -180, energy: 12, reputation: 8, integrity: 6 }, toast: '猛火蓝焰稳如泰山，每天少扛四个煤气罐轻松多了！' },
        { text: '等手头更宽裕再说', tags: ['精力-6'], fx: { energy: -6 }, toast: '继续扛钢瓶换气，晚高峰得时刻盯着气压表。' }
      ]
    },
    {
      id: 'ind_20_chef_back_pain',
      minDay: 8, maxDay: 24,
      speaker: 'chef_qiang', mood: 'worried',
      title: '连轴转猛火颠勺阿强腰肌劳损',
      desc: '重铁锅单手一天颠几百次，阿强晚上直不起腰，但明日刚好是周末客流大高峰。',
      choices: [
        { text: '批他带薪休半天理疗，我亲自顶灶', tags: ['资金-80', '精力-12', '口碑+6', '良心+8'], fx: { wallet: -80, energy: -12, reputation: 6, integrity: 8 }, toast: '阿强感动得眼眶发红，歇好后出菜比以往更利索！' },
        { text: '贴两片膏药让他咬牙顶完周末', tags: ['资金+60', '口碑-4', '良心-8'], fx: { wallet: 60, reputation: -4, integrity: -8 }, toast: '勉强撑过周末，菜品火候却明显不如平时稳定。' }
      ]
    },
    {
      id: 'ind_21_byob_wine',
      minDay: 8, maxDay: 24,
      speaker: 'uncle_zhang', mood: 'happy',
      title: '包厢大桌熟客自带两箱陈年白酒',
      desc: '张大叔带镇上几个厂长来聚餐，拎着自己珍藏的好酒，笑眯眯问：「老板，开瓶费怎么算？」',
      choices: [
        { text: '爽快免开瓶费还送冰镇酸梅汤', tags: ['口碑+9', '资金+220', '良心+5'], fx: { reputation: 9, wallet: 220, integrity: 5 }, toast: '厂长们喝得痛快加点了三道大硬菜，当场预订下周聚餐！' },
        { text: '按行规每瓶收50元服务费', tags: ['资金+160', '口碑-3'], fx: { wallet: 160, reputation: -3 }, toast: '账是收齐了，客人走时却觉得少了份市井人情味。' }
      ]
    },
    {
      id: 'ind_22_drain_smell',
      minDay: 9, maxDay: 24,
      speaker: 'inspector', mood: 'alert',
      title: '后厨隔油池满溢散发异味',
      desc: '连续几天爆单，地沟隔油池浮油厚了一层，隐约飘进前厅角落，影响用餐体验。',
      choices: [
        { text: '停业一小时彻底抽清换装除味阀', tags: ['资金-110', '精力-6', '口碑+7', '鲜度+8'], fx: { wallet: -110, energy: -6, reputation: 7, freshness: 8, integrity: 5 }, toast: '前厅空气清清爽爽，食客纷纷夸咱们干净讲究！' },
        { text: '喷两瓶空气清新剂先混过去', tags: ['资金-20', '口碑-8', '良心-6'], fx: { wallet: -20, reputation: -8, integrity: -6 }, toast: '香精混着油味更呛人，靠里两桌客人草草买单走人。' }
      ]
    },
    {
      id: 'ind_23_porcelain_plates',
      minDay: 10, maxDay: 24,
      speaker: 'aunt_li', mood: 'happy',
      title: '陶瓷厂尾货一批青花瓷大菜盘',
      desc: '老同学介绍一批景德镇外贸尾单青花瓷盘，厚实保温不上缺口，用来盛硬菜排面直接翻倍！',
      choices: [
        { text: '成套拿下淘汰缺口塑料盘', tags: ['资金-160', '口碑+10', '鲜度+4'], fx: { wallet: -160, reputation: 10, freshness: 4, integrity: 4 }, toast: '硬菜落青花瓷盘，食客举起手机拍个不停！' },
        { text: '旧盘子还能用先省下这笔钱', tags: ['资金+0', '精力+4'], fx: { energy: 4 }, toast: '精打细算过日子，把本钱留给早市进鲜货。' }
      ]
    },
    {
      id: 'ind_24_autumn_crab',
      minDay: 11, maxDay: 24,
      speaker: 'fish_wife', mood: 'happy',
      title: '金秋湖蟹膏满黄肥直供一筐',
      desc: '翠嫂凌晨截下两筐青背白肚大湖蟹，拿来做香辣年糕炒蟹利润丰厚，就是鲜货隔夜就掉膘。',
      choices: [
        { text: '全收做今晚限量香辣炒蟹爆单', tags: ['资金-150', '资金+360', '精力-10', '口碑+8'], fx: { wallet: 210, energy: -10, reputation: 8, freshness: 8 }, toast: '一晚抢购一空！香辣蟹膏配锅巴让老饕舔盘子！' },
        { text: '进半筐稳妥试水避免损耗', tags: ['资金+95', '精力-4', '鲜度+5'], fx: { wallet: 95, energy: -4, freshness: 5, reputation: 3 }, toast: '零压货稳稳收官，账面鲜度双保险。' }
      ]
    },
    {
      id: 'ind_25_garbage_sort',
      minDay: 11, maxDay: 24,
      speaker: 'inspector', mood: 'serious',
      title: '厨余湿垃圾分类联合督查',
      desc: '环保与街道联合巡查，要求剩菜骨头与塑料餐盒严格干湿分离，并配齐密封清运桶。',
      choices: [
        { text: '购置全套分类密封桶规范操作', tags: ['资金-100', '口碑+7', '良心+8'], fx: { wallet: -100, reputation: 7, integrity: 8 }, toast: '后巷干净无蝇虫，连楼上住户都夸咱是好邻居！' },
        { text: '随便混装被开整改罚单', tags: ['资金-140', '口碑-6'], fx: { wallet: -140, reputation: -6, integrity: -5 }, toast: '既交了罚单又丢了面子，赶紧老实整改。' }
      ]
    },
    {
      id: 'ind_26_night_bbq_crossover',
      minDay: 12, maxDay: 24,
      speaker: 'blogger', mood: 'happy',
      title: '十点后夜宵街爆火要不要加炭火烧烤',
      desc: '夏夜十点后整条街全是喝啤酒的年轻人，有人建议支个无烟炭火炉加卖现炒小龙虾与羊肉串。',
      choices: [
        { text: '加开两小时夜宵档赚足烟火气', tags: ['精力-16', '资金+320', '口碑+7'], fx: { energy: -16, wallet: 320, reputation: 7 }, toast: '午夜十二点依然翻台，成了整条街最亮的灯火！' },
        { text: '坚持十点准时打烊保明日早市精力', tags: ['精力+18', '鲜度+6'], fx: { energy: 18, freshness: 6 }, toast: '养足精神明早五点抢头茬鲜货，细水长流！' }
      ]
    },
    {
      id: 'ind_27_wedding_add_tables',
      minDay: 12, maxDay: 24,
      speaker: 'uncle_zhang', mood: 'shock',
      title: '喜宴临时多来四桌远房亲戚',
      desc: '刚开席半小时，主家满头大汗跑进后厨：「远道亲戚全到了，临时加四桌硬菜，钱照双倍加急算！」',
      choices: [
        { text: '双灶全开连颠八锅硬菜救急', tags: ['精力-14', '资金+420', '口碑+10'], fx: { energy: -14, wallet: 420, reputation: 10, integrity: 5 }, toast: '二十分钟端齐四桌热腾腾硬菜，主家感动得直作揖！' },
        { text: '诚实说明鲜货不够只加两桌家常', tags: ['资金+180', '口碑+4', '精力-5'], fx: { wallet: 180, energy: -5, reputation: 4, integrity: 4 }, toast: '不乱充数保品质，主家也理解咱的实在。' }
      ]
    },
    {
      id: 'ind_28_dumpling_festival',
      minDay: 13, maxDay: 24,
      speaker: 'aunt_li', mood: 'happy',
      title: '降温寒潮街坊想吃现包手擀饺子',
      desc: '一夜北风气温骤降，巷口大爷大妈念叨着热汤水饺和红烧羊蝎子锅。',
      choices: [
        { text: '趁冷推现熬羊汤锅+手工水饺', tags: ['精力-10', '资金+280', '口碑+9', '良心+5'], fx: { energy: -10, wallet: 280, reputation: 9, integrity: 5 }, toast: '窗外飘冷雨，屋里哈白气，一碗热汤暖透人心！' },
        { text: '照常卖招牌炒菜省去和面功夫', tags: ['精力+6', '资金+110'], fx: { energy: 6, wallet: 110 }, toast: '节奏不乱，稳稳保住招牌菜出品。' }
      ]
    },
    {
      id: 'ind_29_supplier_credit',
      minDay: 14, maxDay: 24,
      speaker: 'fish_wife', mood: 'serious',
      title: '老供货商家里急用钱求提前结货款',
      desc: '平时都是月底月结，翠嫂这月儿子考上大学差一笔学费，不好意思地问能不能先结清半月菜款。',
      choices: [
        { text: '二话不说当场结清还多封个贺礼', tags: ['资金-220', '鲜度+14', '口碑+8', '良心+10'], fx: { wallet: -220, freshness: 14, reputation: 8, integrity: 10, stock: { shrimp: 4, chicken: 4 } }, toast: '此后早市第一筐极品活虾，翠嫂雷打不动只留给你！' },
        { text: '按合同月底结款拒绝通融', tags: ['鲜度-6', '良心-6'], fx: { freshness: -6, integrity: -6 }, toast: '公事公办虽没错，但好货优先权悄悄流去了别家。' }
      ]
    },
    {
      id: 'ind_30_invoice_compliance',
      minDay: 15, maxDay: 24,
      speaker: 'uncle_zhang', mood: 'serious',
      title: '镇企财务结账要求开正规餐饮发票',
      desc: '越来越多大公司来订包厢团建，财务点名要正规电子发票，规范建账虽然多交点税，但能接更大企单！',
      choices: [
        { text: '升级正规收银税控系统，坦荡经营', tags: ['资金-150', '口碑+9', '良心+10'], fx: { wallet: -150, reputation: 9, integrity: 10 }, toast: '企事业单位团建单源源不断，彻底迈进正规大酒楼！' },
        { text: '找借口推脱只收零散散客', tags: ['口碑-6', '资金-60'], fx: { reputation: -6, wallet: -60 }, toast: '白白错失三家大厂的季度聚餐长期合同。' }
      ]
    },
    {
      id: 'ind_31_electric_wok_tech',
      minDay: 16, maxDay: 24,
      speaker: 'chef_qiang', mood: 'happy',
      title: '厨具展试推「静音大功率猛火炉」',
      desc: '新款商业猛火炉瞬间升温快三成，排热少还不熏人，后厨夏天再也不像蒸桑拿，就是换一台不便宜。',
      choices: [
        { text: '咬牙给主灶换装猛火新设备', tags: ['资金-260', '精力+16', '口碑+7'], fx: { wallet: -260, energy: 16, reputation: 7 }, toast: '出菜提速还省体力，阿强笑称「多干十年都不累」！' },
        { text: '老灶顺手继续用省下设备款', tags: ['精力-4', '资金+40'], fx: { energy: -4, wallet: 40 }, toast: '老铁锅配老灶台，全靠一身硬功夫撑场。' }
      ]
    },
    {
      id: 'ind_32_mystery_taster',
      minDay: 17, maxDay: 24,
      speaker: 'editor_zhou', mood: 'alert',
      title: '传闻省城「必吃榜」评委本周暗访',
      desc: '业内传出风声，省城美食评委组正在老城区随机暗访，既看招牌硬菜火候，也看普通青菜和洗手间卫生。',
      choices: [
        { text: '全员大扫除+严控每盘菜锅气迎考', tags: ['精力-12', '资金-120', '口碑+12', '鲜度+10'], fx: { energy: -12, wallet: -120, reputation: 12, freshness: 10, integrity: 6 }, toast: '每一桌散客都按评委标准端上热腾腾好菜，满堂赞誉！' },
        { text: '平常心做好每日现炒不搞表面功夫', tags: ['口碑+6', '精力+4', '良心+6'], fx: { reputation: 6, energy: 4, integrity: 6 }, toast: '真本事不怕暗访，平实烟火气最打动人心。' }
      ]
    },
    {
      id: 'ind_33_year_end_banquet',
      minDay: 19, maxDay: 24,
      speaker: 'uncle_zhang', mood: 'happy',
      title: '岁末商会尾牙宴诚邀定制十道压轴菜',
      desc: '老城区商会筹办年度尾牙答谢宴，想在你店里包场十五桌，要求必须有拿得出手的镇楼大菜！',
      choices: [
        { text: '亲自掌勺备齐海参大虾满汉硬菜', tags: ['精力-14', '资金+620', '口碑+10'], fx: { energy: -14, wallet: 620, reputation: 10, integrity: 5 }, toast: '商会会长举杯称赞「全城第一烟火大酒楼」！' },
        { text: '只接十桌精品小宴保证每道菜完美', tags: ['精力-6', '资金+380', '口碑+8'], fx: { energy: -6, wallet: 380, reputation: 8, integrity: 6 }, toast: '宁缺毋滥，十桌宾客个个赞不绝口！' }
      ]
    },
    {
      id: 'ind_34_apprentice_graduation',
      minDay: 20, maxDay: 24,
      speaker: 'chef_qiang', mood: 'happy',
      title: '学徒小豆出师能否独当一面掌二灶',
      desc: '跟了你快一个月的学徒小豆苦练颠勺，铁锅里沙子都颠磨亮了，今晚想亲自炒一桌拿手菜给你验收。',
      choices: [
        { text: '放手让他掌二灶并涨薪提成', tags: ['资金-120', '精力+20', '口碑+8', '良心+8'], fx: { wallet: -120, energy: 20, reputation: 8, integrity: 8 }, toast: '双灶齐鸣锅气冲天，老板终于不用天天透支熬夜了！' },
        { text: '先留在配菜岗再磨半年稳扎稳打', tags: ['精力+6', '鲜度+8'], fx: { energy: 6, freshness: 8 }, toast: '刀工越发精湛，备料鲜度与速度双双提升。' }
      ]
    }
  ];

  // 每5天一次高潮生死考（Day 5 / 10 / 15 / 20 / 25）
  var BOSS_EXAMS = {
    5: {
      day: 5,
      speaker: 'inspector',
      mood: 'serious',
      title: '第5天生死考 · 房租到期与明厨红黑榜',
      subtitle: '交完第一笔房租，街道明厨亮灶突击评定同步上门！',
      rentCost: 260,
      checkDesc: '考核要求：交齐260房租，且鲜度≥50、口碑≥48即获「五星明厨」金榜加持！',
      passCheck: function (st) { return st.wallet >= 260 && st.freshness >= 50 && st.reputation >= 48; },
      choices: [
        {
          text: '痛快交租 + 敞开明厨迎检争五星',
          tags: ['资金-260', '达标口碑+12', '客流暴涨'],
          onApply: function (st) {
            var ok = st.wallet >= 260 && st.freshness >= 50 && st.reputation >= 48;
            st.wallet = Math.max(0, st.wallet - 260);
            if (ok) {
              st.reputation = Math.min(100, st.reputation + 12);
              st.integrity = Math.min(100, st.integrity + 8);
              st.storyFlags.exam5_passed = true;
              return { revenueBonus: 420, toast: '考评全优！「五星明厨」挂门头，奖励营业额 +420！' };
            }
            st.reputation = Math.max(10, st.reputation - 6);
            return { revenueBonus: 120, toast: '房租已结但鲜度或口碑略欠，贴了整改提醒单，加油补齐！' };
          }
        },
        {
          text: '跟房东商量分期付半租，留钱买鲜货',
          tags: ['资金-140', '鲜度+14', '口碑-3'],
          onApply: function (st) {
            st.wallet = Math.max(0, st.wallet - 140);
            st.freshness = Math.min(100, st.freshness + 14);
            st.reputation = Math.max(10, st.reputation - 3);
            return { revenueBonus: 180, toast: '保住了流动资金与满鲜库存，稳住阵脚迈向下一阶段！' };
          }
        }
      ]
    },
    10: {
      day: 10,
      speaker: 'uncle_zhang',
      mood: 'shock',
      title: '第10天生死考 · 20桌婚宴生死战',
      subtitle: '张家20桌大喜开席在即，前夜后厨突发大厨挖角变故！',
      rentCost: 420,
      checkDesc: '考核要求：扛下20桌硬菜全席交付！若前期善待阿强或培养小豆，轻松封神；否则需老板拼精力亲自颠勺！',
      passCheck: function (st) { return st.energy >= 35 || Boolean(st.storyFlags.chef_loyal) || Boolean(st.storyFlags.apprentice_trained); },
      choices: [
        {
          text: '亲自系围裙猛火连颠20桌死守招牌！',
          tags: ['一战封神', '营业额+1600', '口碑+14'],
          onApply: function (st) {
            var hasAlly = Boolean(st.storyFlags.chef_loyal || st.storyFlags.apprentice_trained);
            var energyCost = hasAlly ? 10 : 26;
            st.energy = Math.max(8, st.energy - energyCost);
            st.reputation = Math.min(100, st.reputation + 14);
            st.integrity = Math.min(100, st.integrity + 8);
            st.storyFlags.wedding_legend = true;
            st.storyFlags.exam10_passed = true;
            return {
              revenueBonus: hasAlly ? 1850 : 1600,
              unlockRecipe: 'squirrel_fish',
              toast: hasAlly ? '阿强/小豆鼎力并肩！20桌婚宴零失误封神，解锁「松鼠桂鱼」！' : '你挥汗猛颠20桌救场成功！一战封神，解锁「松鼠桂鱼」！'
            };
          }
        },
        {
          text: '花重金请临时外援厨师团队救急',
          tags: ['资金-420', '营业额+1200', '精力-6'],
          onApply: function (st) {
            st.wallet = Math.max(0, st.wallet - 420);
            st.energy = Math.max(10, st.energy - 6);
            st.reputation = Math.min(100, st.reputation + 7);
            st.storyFlags.exam10_passed = true;
            return { revenueBonus: 1200, unlockRecipe: 'squirrel_fish', toast: '虽花了一笔外援费，20桌婚宴稳妥落幕，街坊赞不绝口！' };
          }
        }
      ]
    },
    15: {
      day: 15,
      speaker: 'agent_qian',
      mood: 'smug',
      title: '第15天生死考 · 暴雨断供与同行半价砸盘',
      subtitle: '连日暴雨菜价翻倍，对面连锁店祭出「半价料理包套餐」全面围剿！',
      rentCost: 650,
      checkDesc: '考核要求：口碑≥65或有周老爷子城报推荐加持，即可靠现炒锅气反杀夺回满堂客流！',
      passCheck: function (st) { return st.reputation >= 65 || Boolean(st.storyFlags.critic_featured); },
      choices: [
        {
          text: '亮出城报推荐+现炒锅气正面硬刚！',
          tags: ['口碑+12', '良心+8', '反杀营业额'],
          onApply: function (st) {
            var strong = st.reputation >= 65 || Boolean(st.storyFlags.critic_featured);
            st.energy = Math.max(10, st.energy - 12);
            st.integrity = Math.min(100, st.integrity + 8);
            st.storyFlags.exam15_passed = true;
            if (strong) {
              st.reputation = Math.min(100, st.reputation + 12);
              return { revenueBonus: 2200, toast: '食客排长队撑现炒！对面半价料理包无人问津，营业额 +2200！' };
            }
            st.reputation = Math.min(100, st.reputation + 5);
            return { revenueBonus: 980, toast: '顶住了雨天砸盘压力，保住老客基本盘！' };
          }
        },
        {
          text: '跟风推出特价简餐保流水过冬',
          tags: ['资金+850', '口碑-6', '良心-8'],
          onApply: function (st) {
            st.reputation = Math.max(15, st.reputation - 6);
            st.integrity = Math.max(0, st.integrity - 8);
            return { revenueBonus: 850, toast: '稳住了短期营业额，但老饕唏嘘咱丢了点硬气。' };
          }
        }
      ]
    },
    20: {
      day: 20,
      speaker: 'editor_zhou',
      mood: 'serious',
      title: '第20天生死考 · 省台暗访与资本并购抉择',
      subtitle: '省电视台《烟火中国》摄制组突访后厨，同日钱总拍出重金支票要买断招牌！',
      rentCost: 900,
      checkDesc: '考核要求：坚守现炒锅气、良心≥65且鲜度≥55，上省台镜头一夜爆红；或拿资本分红走连锁大亨路！',
      passCheck: function (st) { return st.integrity >= 65 && st.freshness >= 55; },
      choices: [
        {
          text: '婉拒买断！敞开明厨让省台拍真锅气',
          tags: ['良心+12', '口碑+14', '上省台爆火'],
          onApply: function (st) {
            var clean = st.integrity >= 60 && st.freshness >= 50;
            st.integrity = Math.min(100, st.integrity + 12);
            st.storyFlags.tv_spotlight = clean;
            st.storyFlags.exam20_passed = true;
            if (clean) {
              st.reputation = Math.min(100, st.reputation + 14);
              return { revenueBonus: 3600, toast: '《烟火中国》黄金档播出！外地食客拖箱排队，营业额 +3600！' };
            }
            st.reputation = Math.min(100, st.reputation + 6);
            return { revenueBonus: 1600, toast: '顶住压力守住了牌匾，口碑稳步回升！' };
          }
        },
        {
          text: '签下快鲜链区域联营协议拿巨额现款',
          tags: ['资金+4800', '口碑-12', '良心-22'],
          onApply: function (st) {
            st.reputation = Math.max(18, st.reputation - 12);
            st.integrity = Math.max(0, st.integrity - 22);
            st.storyFlags.used_premade = true;
            st.storyFlags.chain_partner = true;
            return { revenueBonus: 4800, toast: '签字费瞬间到账，你踏上了连锁资本扩张之路！' };
          }
        }
      ]
    },
    25: {
      day: 25,
      speaker: 'editor_zhou',
      mood: 'happy',
      title: '第25天终局大考 · 满汉全席厨王收官夜',
      subtitle: '25天酒楼之路迎来终极检阅！全城老饕、美食专栏与商会名流齐聚一堂！',
      rentCost: 0,
      checkDesc: '最后一道压轴大席，将结合你25天的累计营业额、口碑、良心与三条暗线回旋镖，揭晓你的最终人生结局！',
      passCheck: function () { return true; },
      choices: [
        {
          text: '燃起三尺蓝焰，奉上压轴满汉全席！',
          tags: ['终局加冕', '口碑+10', '揭晓结局'],
          onApply: function (st) {
            st.reputation = Math.min(100, st.reputation + 10);
            st.storyFlags.exam25_passed = true;
            var bonus = 2400 + (st.storyFlags.critic_featured ? 1200 : 0) + (st.storyFlags.wedding_legend ? 1000 : 0) + (st.storyFlags.refused_premade ? 1000 : 0);
            return { revenueBonus: bonus, unlockRecipe: 'imperial_feast', finishCareer: true, toast: '满汉全席轰动全城！正在生成你的发家致富人生战报卡！' };
          }
        },
        {
          text: '用一碗现炒黄金蛋炒饭致敬初心收官',
          tags: ['良心+12', '口碑+12', '揭晓结局'],
          onApply: function (st) {
            st.reputation = Math.min(100, st.reputation + 12);
            st.integrity = Math.min(100, st.integrity + 12);
            st.storyFlags.exam25_passed = true;
            return { revenueBonus: 2200, finishCareer: true, toast: '大道至简，粒粒金黄见初心！正在揭晓你的传世结局！' };
          }
        }
      ]
    }
  };

  AIGCUtils.IndustryData = {
    CHARACTERS: CHARACTERS,
    RECIPES: RECIPES,
    INDUSTRY_EVENTS: INDUSTRY_EVENTS,
    BOSS_EXAMS: BOSS_EXAMS
  };
})();
