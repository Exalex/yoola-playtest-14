(function () {
  // 外部美术一键替换注册表：
  // 后续单队列出图落地到 res/art/<key>.png 或 .webp 后，将对应键值设为文件名即可自动接管 Canvas 精绘。
  // 为空或未启用时零网络探针、自动回退本地程序化 Canvas 精绘。
  window.CORNER_ART_REGISTRY = {
    tier_1_stall: '',
    tier_2_diner: '',
    tier_3_pavilion: '',
    tier_4_palace: '',
    tier_5_landmark: '',
    dish_chicken: '',
    dish_shrimp: '',
    dish_pork: '',
    dish_banquet: '',
    chef_master: '',
    char_boss: '',
    char_chef_qiang: '',
    char_editor_zhou: '',
    char_agent_qian: '',
    char_inspector: '',
    char_fish_wife: '',
    char_uncle_zhang: '',
    char_aunt_li: '',
    char_blogger: ''
  };
})();
