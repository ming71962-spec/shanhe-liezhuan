# 史书抽卡数据与素材

- `history-book-data.js` 来自阶段二整理的历史人物 Excel 名录，含 2,000 个唯一人物 ID。底层人物事实数据来自 [Pantheon 2.0（Datawheel）](https://pantheon.world/data/datasets)，本仓公开的名录改编数据随 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 分发。改编包括人物事实字段的清洗、时代与地区归类，以及《山河列传》的品级、八维评分与史评。资料引文见 [Pantheon 许可页](https://pantheon.world/data/permissions)。
- 权利人确认 `cover.webp`、`desk.webp`、`ivory.png`、`page.png`、`red.png`、`room.webp`、`tabs.webp` 和 `turn.wav` 为自有素材，可随本项目和单文件版公开分发。 `scene.svg` 是《山河列传》原创像素场景。史书样式使用系统衬线字体。
- 首页的图鉴卷轴 `catalogue.png`、玉佩 `jade.webp` 和托盘角花 `tray-corner-gold.png` 复用用户提供给旧版独立抽卡仓的界面切图。
- 源码版使用这些本地素材，`node tools/build-standalone.cjs` 将它们与数据一起内嵌到 `山河列传.html`。

## 重建人物名录

在主仓根目录运行以下命令。转换使用 Python 3 和 `openpyxl`，原工作簿保存在项目素材库。

```powershell
python -m pip install openpyxl
python tools/import-history-excel.py "路径/历史人物资料库_全量整理与史实审核底稿.xlsx"
node tools/build-standalone.cjs
```

转换按文本 ID 对齐工作簿的三张数据表，保留人物事实、品级、八维、相貌估算说明、史评和已核验的来源链接。模型需要的旧游戏简介、模拟愿望、天赋与未核验链接在公开数据中留空。原始编辑工作簿保留在本机素材库。

### 墨青夜案（封面态）

- `night-room.webp`：由原项目山水底图的无桌区域重新构图和调色，夜景背景不含控件。
- `night-desk.webp`：从原山水底图独立描边裁切木案，去掉烘焙在纸面上的阴影，压暗为胡桃木色。
- `night-cover.webp`：保留原独立封面的 420∶436 轮廓、书脊和题签，保持翻页轴，夜色调色并重建透明边缘。
- `night-jade.webp`：从现有玉佩抠除白底，保留对应挂绳和圆心位置；信息标记仍由 HTML 绘制。

本次派生素材沿用原项目素材来源；原图和非封面态资源未替换。全尺寸 PNG 和生成脚本留在本次本机备份目录，发行版只读取同级 WebP。

### Ink-teal study, second visual pass

- Night room artwork has a separately composed wide variant, with layered mountain silhouettes and mist plus existing ink texture; mobile and desktop keep the same colours without stretching one aspect ratio.
- Desk and cover are colour-graded from the previous transparent originals, retaining dimensions and spine position. The narrow desk contact shadow, cost plaque and wooden shelf lip are CSS; game data stays as HTML text.
- Original assets are not replaced. The local pre-pass backup retains the previous night WebPs, source recipe, and matching HTML/CSS.


### Ink-teal study, material pass

- Procedural seamless silk WebP, original vector pine, carved seal and three stretchable border treatments (cloth, cinnabar, old paper), based on the approved composition but not containing its text or gameplay data.
- Grain added to the existing transparent book and desk artworks without changing their geometry. The texture generator and pre-pass backup are stored alongside the previous local skin backups.
- Decorative backgrounds stay behind live strings and controls; all visuals are bundled in the offline build with no external fonts.


### Ink-teal study, painted scene

- New image-generated guohua-style backdrop and separate transparent walnut desk, based on the approved art direction. Neither includes any text, UI data or book. Wide composition blends the painting into the ink landscape at the sides.
- Original book outline, pivot and dynamic tag are kept; cord recoloured cinnabar. Existing background and tabletop remain available for rollback. New assets are bundled into the offline HTML.

### Reference restoration (2026-12-16)
- night-reference-title.webp and night-reference-cover.webp: extracted from the owner-provided approved visual reference. Title stays accessible as text in HTML; volume names remain live text on the blank paper. Cover cutout retains cloth, natural paper and binding details.
- Cover screen uses the undistorted portrait background at every viewport width, with the sides fading into the silk background.

### 史书揭晓页独立素材 2026-12-16
- `folio-pixel-valley.webp`：生成的独立 300×100 像素图窗，未烙入人物和文字；浏览器以最近邻放大，角色由当前人物动态绘制。
- `folio-paper-grain.webp`：从经用户选定的预览原图无文字区域取纸纹，铺到单页，未使用整张预览当背景。

- folio-stitch-edge.webp / folio-page-stack.webp：取自已选预览的无字纸边；装订与纸叠单独分层，不碰人物图窗。
- folio-continuous-shell.webp + folio-reference-grain.webp：从最新用户参考图分离同一张书的连续外沿和无字纸纤维；页脚、装订与书口共用一个轮廓，人物图窗不改。

- folio-archival-paper.webp：主体来自日本国立公文书馆《寛政重修諸家譜》卷 1279，第 2 页两块无字衬纸，来源 [Wikimedia Commons]  https://commons.wikimedia.org/wiki/File:NAJDA-%E7%89%B9074-0001_%E5%AF%9B%E6%94%BF%E9%87%8D%E4%BF%AE%E8%AB%B8%E5%AE%B6%E8%AD%9C_%E5%B7%BB%E7%AC%AC1279.pdf（Public Domain Mark）。只裁纸面，不包含文字、馆名水印、相机背景或书边。第三块为 ambientCG Paper001 CC0 调试参考；实际动、静页仅取前两块。颜色适度校正、尺寸压缩。原始参考动画只供验收，不嵌入游戏。


### C31 cinematic book opening (2026-12-25)
- `cine-flat-cover-c31.webp`: perspective rectification of the existing `night-reference-cover.webp` into a flat front cover; local FFmpeg source quadrilateral (100,26), (385,49), (27,403), (326,454), resized to 606 × 850. No new external cover image.
- `cine-archival-left-c21d.webp`, `cine-archival-right-c21d.webp`, `cine-note-material-c17.webp`: derived from existing archival paper/folio materials; gold-flecked paper/pigment and red plum detail from The Met's Open Access public-domain objects [72711](https://www.metmuseum.org/art/collection/search/72711) and [737796](https://www.metmuseum.org/art/collection/search/737796).
- SR+ ink/seal and paper: original game seals combined with public-domain paper/pigment from Met 72711. SSR woven crane/clouds: Met Open Access public-domain [69758](https://www.metmuseum.org/art/collection/search/69758). UR woven dragon, clouds and waves: Met Open Access public-domain [70777](https://www.metmuseum.org/art/collection/search/70777). Common cloud motifs: Met Open Access public-domain [69809](https://www.metmuseum.org/art/collection/search/69809). The artwork is extracted into local derivative layers, not a copied game UI or intact artwork.
- The runtime and standalone include embedded local images. No network asset download at run time. Source experiment and derivation notes remain in the separate C31 experimental directory.
