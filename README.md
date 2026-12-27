# 清闲易刻 · Tsing Relay

校园二手集市　·　*A Campus Secondhand Marketplace*

[![构建与回归测试](https://github.com/Hank-Zhang166/HCL_Group3/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Hank-Zhang166/HCL_Group3/actions/workflows/ci.yml)
[![版本](https://img.shields.io/badge/Android-v4.4.0-762784)](https://github.com/Hank-Zhang166/HCL_Group3/releases/tag/v4.4.0)

人机交互第三小组 · P4 高保真原型与用户测试

在 500 件示例商品中搜索、看摊主信誉、约面交，或在毕业集市把同一摊的几样东西约在一起取。也可以让「帮我找」持续留意新货。应用离线运行，交易、消息、估价与柜机均为模拟。

**[下载 Android 安装包](https://github.com/Hank-Zhang166/HCL_Group3/releases/download/v4.4.0/Qingxianyike-4.4.0.apk)**　·　[一页优化简报](docs/本轮优化简报.pdf)　·　[用户测试计划](docs/用户测试计划.pdf)　·　[更新记录](CHANGELOG.md)

![清闲易刻校园集市插画](android/assets/market-market.svg)

## 在手机上体验

1. 安装发布页中的 APK。最低系统为 Android 10，已在 Android 15 模拟器上验证。升级时请使用同一签名的正式包并保留应用数据。
2. 直接浏览集市，或在首页右上角进入「用户测试」。可以仅记录操作。只有画面与声音均获授权时才生成 MP4，建议预留至少 1.3 GB 空间。
3. 测试从最多 60 秒的自由探索开始，包含 3 道教学和两轮各 4 道正式题，最后填写问卷与反馈。预计用时 25–28 分钟。第 26 分钟进入问卷，第 30 分钟自动保存，主动暂停和后台时间另计。

## 主试如何收集资料

| 使用场景 | 操作 |
| --- | --- |
| 同一台手机 | 保存后点「打开所在文件夹」，在 `Download/清闲易刻/清闲易刻测试汇总.xlsx` 查看历次记录。 |
| 多台手机 | 每位参与者选择「仅分享本次记录」。主试在「我的 → 汇总测试记录」导入 JSON，可多选，重复编号会跳过。录像按编号另行保管。 |
| 复核数据 | 先另存汇总表再批注。自动导出会重新生成工作簿。可读取的 4.2、4.3 原始单人表只作历史记录。 |

**保护参与者隐私。** 主动暂停答疑时仍会录制已授权的画面和声音，切到后台停止采集。共用设备由主试保管。公开仓库只收录[空白模板](docs/数据采集模板.xlsx)，请勿将实测记录上传至代码、Issue、PR 或 Release。

## 开发入口

在 Windows 上准备 PowerShell 7、JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0。设置 `JAVA_HOME`、`ANDROID_HOME` 后，从仓库根目录运行以下命令。

```powershell
./android/build.ps1
```

调试包位于 `build/TsingRelay-debug.apk`。调试签名独立，请用专用模拟器或测试机，以免影响正式采集。运行下面的回归测试还需要 Node.js 24 和 Microsoft Edge。

```powershell
npm ci
npm test
```

| 目录 | 维护内容 |
| --- | --- |
| [android/src](android/src/cn/tsinghua/qxyk) | Java 原生容器、录制、计时、记录迁移与工作簿导出 |
| [android/assets](android/assets) | WebView 界面、商品资源、任务与计分逻辑 |
| [tests](tests) | Playwright 正常完成、关键遗漏、合并预约和限时测试 |
| [docs](docs) | 计划、简报、[设计修订记录](docs/设计修订记录.html)与空白模板。HTML 下载后本地打开，保留同目录 PDF。 |
| [docs/src](docs/src) | 计划、简报与模板的生成源文件 |

组员请阅读[协作指南](CONTRIBUTING.md)，了解如何提交变更、重建文档和发布版本。
