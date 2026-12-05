# 安装

## 在 DSH 中安装

1. 获取仓库：

   ```bash
   git clone https://github.com/yangmeituqi2004/dsh-apk-signature-killer.git
   ```

2. 打开 DSH 插件管理器，执行 `install_bundle`：

   ```text
   plugin_manager → install_bundle
   target: <仓库目录的绝对路径>
   ```

   在 Windows 上路径示例：

   ```text
   D:\YANG\Desktop\APK\RainbowKing\dsh-apk-signature-killer
   ```

3. 确认返回结果中：

   - `application: applied`
   - `warnings: []`
   - 插件已启用

4. 验证 Skill 与工具：

   ```text
   Skill 目录应出现：apk-signature-killer
   工具应出现：
     apk_signature_killer_info
     apk_signature_killer_analyze
     apk_signature_killer_patch
     apk_signature_killer_verify
     apk_signature_killer_source
   ```

   对 Agent 说“用 `apk_signature_killer_info` 解决 `<apk>` 的签名校验问题”，Skill 应自动加载并触发 `analyze → patch → verify` 流程。

如果需要重新安装，先 `remove_bundle` 卸载旧包，再 `install_bundle` 安装新目录；重复安装同一路径可能报 already-installed。

## 克隆本项目

本仓库公开在 https://github.com/yangmeituqi2004/dsh-apk-signature-killer ，克隆即可获得完整插件文件：

```bash
git clone https://github.com/yangmeituqi2004/dsh-apk-signature-killer.git
cd dsh-apk-signature-killer
```

克隆后按上面的“在 DSH 中安装”步骤把目录安装为 bundle 即可。

README 会作为仓库首页说明；`docs/DETAIL.md` / `docs/DETAIL.zh.md` 是 DSH 插件详情页展示内容；`LICENSE` 与第三方声明需保留，便于他人复现研究内容。
