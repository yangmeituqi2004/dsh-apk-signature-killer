# Changelog

## 1.1.0

- 新增 `apk-signature-killer` Skill：提到 `apk_signature_killer_info` 或请求处理 APK 签名校验时自动进入上下文，强制 `info → analyze → patch → verify` 工作流，`info` 仅作路由入口而非最终答案。
- 新增 3 个操作工具：
  - `apk_signature_killer_analyze`：识别包名、内嵌 `origin.apk`、签名文件、signature-check 候选点与推荐策略。
  - `apk_signature_killer_patch`：支持 `restore-embedded`（还原内嵌原始 APK）与 `strip-signature`（去除签名材料）两种策略。
  - `apk_signature_killer_verify`：静态验证 ZIP 结构、包名、签名材料状态与 SHA-256。
- `apk_signature_killer_info` 增加可选 `apkPath` 参数与强制工作流说明；5 个工具全部注册并验证。
- 新增零依赖 `apk-utils.mjs`：最小 ZIP 读写（store/deflate）、CRC32、SHA-256、签名材料与包名识别，解决真实 APK 的 deflate(method 8) 条目。
- 新增 `tests/workflow.test.mjs`（3 项 TDD 单测）与 `tests/acceptance.mjs`（真实 APK 端到端验收）；对 `analysis/base.apk` 完成 info→analyze→patch→verify 全流程并通过。
- 更新 README、docs/USAGE.md、market index 与官方目录投稿描述，反映 Skill 工作流与 5 工具。

## 1.0.0

- 首个公开版本。
- 以本地 bundle 形式提供 `dsh-apk-signature-killer`，Cordis 注入 id 为 `apk-signature-killer`。
- 新增 `apk_signature_killer_info`：项目概览 + 过签/对抗机制摘要。
- 新增 `apk_signature_killer_source`：按文件名读取 4 份内置源码，省略参数返回清单。
- 内置上游 `ApkSignatureKillerEx` commit `3e6a8dc` 的关键源码与 README。
- 补齐 README、LICENSE、安装/使用/路线图文档。
- 修复三处构建问题：移除运行时 `dsh-tools` 导入与 `workspace:*` 依赖、删除 `Config` 导出。

## Unreleased

- 新增 `publishing/PUBLISH.md`：公开仓库、官方目录投稿、自建索引与安装体验的完整发布手册。
- 新增 `publishing/awesome-dsh-plugin/yangmeituqi2004__dsh-apk-signature-killer.yml`：官方插件目录投稿条目。
- 新增 `publishing/market-index/index.json`：自建 DSH 插件市场索引，提交前把 commit 占位改成真实 SHA。
- 新增 `assets/icon-180.png`：投稿用 180x180 PNG 图标，由 `publishing/tools/make_icon.py` 生成。
