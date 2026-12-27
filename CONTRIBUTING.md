# 协作指南

## 从最新主线开始

每个分支聚焦一个可验收的改动。分支名可用 `feat/`、`fix/`、`docs/` 或 `test/`，提交信息写清改动对象和效果。以下以修改自取柜提示为例。

```powershell
git switch main
git pull --ff-only
git switch -c fix/locker-hours
# 修改代码并验证后，按实际变更选择文件
git add android/assets/station.js tests/check.cjs
git diff --cached
git commit -m "fix(locker): 显示取件时间与柜机开放时段的冲突"
git push -u origin HEAD
```

向 `main` 提交 Pull Request，写明复现步骤、验证环境与尚未覆盖的分支。请另一位组员复查涉及任务判定、录制或数据采集的修改。合并前检查自动化结果。请勿向主线强推或提交个人开发环境。

## 构建和测试

- **打包**　使用 PowerShell 7。可通过 `./android/build.ps1 -Sdk <SDK目录> -Jdk <JDK目录>` 显式传入路径。脚本使用 SDK 自带工具和 JDK，调试密钥首次构建时在用户目录生成。编译 APK 无需 npm。
- **界面回归**　安装 Node.js 24 和 Microsoft Edge，执行 `npm ci` 和 `npm test`。测试使用本地模拟桥，覆盖 320 和 390 像素宽度、成功与漏做、同摊合并及计时边界。
- **设备验证**　录音、录屏、权限及文件选择需在 Android 上复查。用预测试身份验证仅日志、授权录制、答疑暂停、切后台、限时保存、重复导入与历史累计。实际收音质量请在目标手机试听。
- **文档**　在安装微软雅黑的 Windows 上执行 `npm run docs:pdf`，生成 6 页计划和 1 页简报。检查分页后再提交。`docs/src/template.mjs` 依赖可选的 `@oai/artifact-tool` 环境。日常构建直接使用 `docs/数据采集模板.xlsx`，无需安装该工具。

## 修改实验时同步检查

| 变更 | 应同时核对 |
| --- | --- |
| 目标或成功条件 | `protocol.js`、`study.js`、`tests/check.cjs`、计划第 3 页 |
| 事件与导出字段 | `StudyLog.java`、`Workbook.java`、`XlsxRows.java`、空白模板和采集口径 |
| 导入格式或版本 | `ResearchArchive.java`、`Workbook.java`、版本校验及去重 |
| 授权与数据存储 | 同意页、测试计划、暂停及后台录制行为、单次分享范围 |

## 发布版本

从 5.0.0 起，课程版以 `cn.tsinghua.qxyk.course` 独立安装。后续覆盖更新应沿用课程版签名。签名证书 SHA-256 为 `6dac9a5ac17bd3b0cd7b35da6d26250e8c56363f33830db4cb48457c11806ca8`。

1. 同步 `AndroidManifest.xml` 的版本名和版本号、`study.js` 的会话版本、导入兼容规则、npm 版本与文档。更新 `CHANGELOG.md` 和下载链接。
2. 从已验证的主线提交构建。由保管密钥的维护者运行 `./android/build.ps1 -Release -SigningDirectory <仓库外签名目录>`。目录需包含既有 `release.p12` 和 `signing.txt`。不要把密钥或密码发到仓库或聊天中。
3. 用 `Get-FileHash -Algorithm SHA256` 记录正式 APK 摘要，核对签名和同包名版本的覆盖安装。用 `v主版本.次版本.修订号` 标记对应提交，在 GitHub Releases 上传正式包 `TsingRelay.apk` 和 `SHA256SUMS.txt`，设为最新正式版。README 使用稳定的 `releases/latest/download/TsingRelay.apk` 入口，发布后请从该入口下载并比对摘要。避免在 Git 历史中累计 APK。

**数据边界**　示例使用虚构信息。原始日志、累计表、音视频和真实参与者截图均应留在指定的研究存储位置。提交前用 `git diff --cached --stat` 复核文件清单。
