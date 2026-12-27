# 外部精绘素材热替换目录

将生成的 PNG 或 WEBP 素材按 `flow-asset-manifest.json` 对应文件名放入本目录，并在 `gameplay/play/art-loader.js` 的 `INSTALLED_ART` 登记键名，即可自动替换对应程序化 Canvas 绘图。
