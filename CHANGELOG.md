# Changelog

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
