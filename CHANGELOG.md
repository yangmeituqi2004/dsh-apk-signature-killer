# Changelog

## 1.0.0

- 首个公开版本。
- 以本地 bundle 形式提供 `dsh-apk-signature-killer`，Cordis 注入 id 为 `apk-signature-killer`。
- 新增 `apk_signature_killer_info`：项目概览 + 过签/对抗机制摘要。
- 新增 `apk_signature_killer_source`：按文件名读取 4 份内置源码，省略参数返回清单。
- 内置上游 `ApkSignatureKillerEx` commit `3e6a8dc` 的关键源码与 README。
- 补齐 README、LICENSE、安装/使用/路线图文档。
- 修复三处构建问题：移除运行时 `dsh-tools` 导入与 `workspace:*` 依赖、删除 `Config` 导出。
