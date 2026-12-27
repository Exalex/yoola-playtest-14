# 外部美术可替换插槽目录 (`res/art/`)

本目录用于无痛替换后续生成的 PNG / WEBP 美术素材。
- 未放入素材时，渲染层自动走本地高精度 Canvas 2D 程序化精绘，零报错、零占位符。
- 放入对应 `<assetKey>.png` 或 `<assetKey>.webp` 后，在 `gameplay/play/art-loader.js` 的 `INSTALLED_ART` 映射中启用对应键名，即可优先使用外部精绘素材渲染。

支持键名清单：
- 店铺/货车 4 阶：`tier-1-tricycle`、`tier-2-pickup`、`tier-3-truck`、`tier-4-hall`
- 6 种年货：`goods-chicken`、`goods-bacon`、`goods-seeds`、`goods-lantern`、`goods-pear`、`goods-mushroom`
