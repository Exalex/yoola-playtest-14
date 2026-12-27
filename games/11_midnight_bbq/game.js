require("./kwaiadapter.js");
require("./kwaiStandard/engines/ks-adapter.js");
require("./kwaiStandard/core/kshelper.js");
// 业务模块加载时可能立即读取 window.canvas，必须先取得主画布。
window.canvas = kshelper.GetMainCanvas("canvas");
// 快手端唯一模块装配入口：所有 require 必须写在这里。
require("./kwaiStandard/core/aigc-init.js");
require("./kwaiStandard/core/kwai-event-bus.js");
require("./kwaiStandard/loaders/subpackage-loader.js");
require("./kwaiStandard/loaders/resource-manifest.js");
require("./kwaiStandard/loaders/resource-loader.js");
require("./kwaiStandard/manager/game-logger.js");
require("./kwaiStandard/engines/spine38.js");
require("./kwaiStandard/engines/spine-fx.js");
require("./kwaiStandard/core/kwai-ad-config.js");
require("./kwaiOpenApi/kwai-login.js");
require("./kwaiOpenApi/kwai-ad.js");
require("./kwaiOpenApi/kwai-repost.js");
require("./kwaiOpenApi/kwai-shortcut.js");
require("./kwaiOpenApi/kwai-ui.js");
require("./kwaiOpenApi/kwai-network.js");
require("./kwaiOpenApi/kwai-base.js");
require("./kwaiOpenApi/kwai-render.js");
require("./kwaiOpenApi/kwai-storage.js");
require("./kwaiOpenApi/kwai-device.js");
require("./kwaiOpenApi/kwai-record.js");

// 业务模块（按依赖顺序装配，与 index.html 严格同步）
require("./gameplay/data/industry-data.js");
require("./gameplay/data/story-data.js");
require("./gameplay/data/endings-data.js");
require("./gameplay/play/art-loader.js");
require("./gameplay/play/audio.js");
require("./gameplay/play/platform.js");
require("./gameplay/play/game.js");
require("./gameplay/render/render.js");
require("./gameplay/play/input.js");

require("kwaiStandard/main.js");
