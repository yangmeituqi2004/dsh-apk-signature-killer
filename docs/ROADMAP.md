# 路线图

本插件当前已提供 Skill 驱动的 APK 签名校验工作流：`info → analyze → patch → verify` 五个工具，随 bundle 内置 `apk-signature-killer` Skill 与 ApkSignatureKillerEx 关键源码。

## 后续计划

- [ ] 增加更多上游源码文件（如 `xhook.c`、`CMakeLists.txt`）的可查询入口。
- [ ] 为 `restore-embedded` 策略补充更多真实样本的自测用例。
- [ ] 增加中英文示例截图，便于详情页展示。
- [ ] 补充运行时验证指引（安装到设备后触发真实校验路径的步骤）。

如需扩展，直接修改 `skills/apk-signature-killer/SKILL.md` 与 `index.js`，并补跑 `tests/workflow.test.mjs`。
