# 史书抽卡数据与素材

- `history-book-data.js` 来自阶段二整理的历史人物 Excel 名录，含 2,000 个唯一人物 ID。底层人物事实数据来自 [Pantheon 2.0（Datawheel）](https://pantheon.world/data/datasets)，本仓公开的名录改编数据随 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 分发。改编包括人物事实字段的清洗、时代与地区归类，以及《山河列传》的品级、八维评分与史评。资料引文见 [Pantheon 许可页](https://pantheon.world/data/permissions)。
- 权利人确认 `cover.webp`、`desk.webp`、`ivory.png`、`page.png`、`red.png`、`room.webp`、`tabs.webp` 和 `turn.wav` 为自有素材，可随本项目和单文件版公开分发。 `scene.svg` 是《山河列传》原创像素场景。史书样式使用系统衬线字体。
- 源码版使用这些本地素材，`node tools/build-standalone.cjs` 将它们与数据一起内嵌到 `山河列传.html`。

## 重建人物名录

在主仓根目录运行以下命令。转换使用 Python 3 和 `openpyxl`，原工作簿保存在项目素材库。

```powershell
python -m pip install openpyxl
python tools/import-history-excel.py "路径/历史人物资料库_全量整理与史实审核底稿.xlsx"
node tools/build-standalone.cjs
```

转换按文本 ID 对齐工作簿的三张数据表，保留人物事实、品级、八维、相貌估算说明、史评和已核验的来源链接。模型需要的旧游戏简介、模拟愿望、天赋与未核验链接在公开数据中留空。原始编辑工作簿保留在本机素材库。
