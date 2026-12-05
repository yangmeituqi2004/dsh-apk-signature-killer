# Contributing

欢迎补充文档、修正源码摘要、增加可离线查询的工具。

## 本地检查

```bash
node --check index.js
```

`index.js` 必须保持零外部依赖：`apply(ctx)` 内通过 `ctx.tools.register(...)` 注册工具，`defineTool` 保持内联实现。这样 bundle 在 DSH 的插件运行时里可直接加载。

## 更新内置源码

上游地址：`https://github.com/L-JINBIN/ApkSignatureKillerEx`。更新 `SOURCES` 时同时更新 `PROJECT.commit` 与 `docs/SOURCE.md` 里的 commit 号，并在 `CHANGELOG.md` 记录变更。

## 插件元数据

- `package.json` 的 `dsh.bundle.patch` 指向 `cordis.patch.yml`。
- `locale/en.json` 与 `locale/zh.json` 的 `meta.detail` 分别指向 `docs/DETAIL.md` 与 `docs/DETAIL.zh.md`。
- `icon.svg` 为 36x36，详情图 `docs/preview.svg` 为 640x300；两者都应保持自包含，不引用外部资源。

## 提交前

1. 确认 `node --check index.js` 通过。
2. 重新安装 bundle 并确认 `application: applied`。
3. 确认两个工具都出现在工具列表中并能返回内容。
