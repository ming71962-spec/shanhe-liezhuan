# 第249轮共创者合并基线（2026-12-24）

本分支根目录现为最新已验收的游戏源码，非仅预览目录。根目录的山河列传.html 为源码重新打包所得，SHA-256：b8f959fdad479c8d6e9b15ececf4b7af2b4e1cfd8ae427231d15980102ae0b10。

- 从预览220更新到249，包含兵团阵线、伤退保护、地形/建筑/动物可辨识改进、逐格城墙/城门、真实破口防守、通行与安全施工、实际占领百分比修复。
- 卡池文件 card-provider.js、historical-cards.js、history-book-data.js 及演武代码与上一公开分支一致；ShanheCardProvider / S.cardCatalog() 继续只读。
- 人物卡合并由共创者另行完成，不覆盖其工作。请基于本次预览分支提交建立自己的合并分支，不从旧 main 直接取旧游戏代码。
- 打包：node tools/build-standalone.cjs；校验：最新249已完成32 tick前后对照、20脚本语法、Chrome 512/1100、0报错/0 NaN、v13读回、2176卡和Arena指纹不变。
- 主分支未修改；未包含私人存档、诊断快照或本地配置。
