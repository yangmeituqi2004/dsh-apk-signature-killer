# 安装与发布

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

## 离线使用

插件内嵌全部源码文本、Skill 与工具逻辑；工具运行时只读写用户显式给定的 APK 路径，不访问网络。安装后会话即可调用 5 个工具。

## 发布到 GitHub

### 方式 A：GitHub CLI

```bash
cd dsh-apk-signature-killer
gh auth login
gh repo create dsh-apk-signature-killer --public --source=. --remote=origin --push
```

### 方式 B：git + 已有凭据

```bash
cd dsh-apk-signature-killer
git init
git add .
git commit -m "feat: publish dsh-apk-signature-killer plugin"
git branch -M main
git remote add origin https://github.com/yangmeituqi2004/dsh-apk-signature-killer.git
git push -u origin main
```

### 方式 C：GitHub API 创建空仓库

```bash
curl -X POST https://api.github.com/user/repos \
  -H "Authorization: Bearer $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  -d '{"name":"dsh-apk-signature-killer","description":"DSH plugin bundling ApkSignatureKillerEx research tools","public":true}'
```

随后按方式 B 添加 remote 并推送。

### 发布后

- README 会作为仓库首页说明。
- `docs/DETAIL.md` / `docs/DETAIL.zh.md` 是 DSH 插件市场/详情页展示内容。
- `LICENSE` 与第三方声明需保留，便于他人合法复现研究内容。

### 上架插件广场

`publishing/PUBLISH.md` 是从公开仓库到 DSH 插件广场的完整手册，含官方目录投稿条目、自建索引与图标生成脚本。官方目录要求仓库创建满 1 天并带 `dsh-plugin` topic；自建索引 `publishing/market-index/index.json` 可直接添加到 DSH 索引源，立即搜索安装。
