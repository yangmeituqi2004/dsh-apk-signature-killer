# 发布到 GitHub 与 DSH 插件广场

本目录是发布材料，不属于插件运行时代码。插件本体已安装验证通过，下面是把它公开并让它在 DSH 插件广场可见的完整步骤。

## 现状与前提

| 项目 | 状态 |
| --- | --- |
| 插件 bundle | 已完成，工具 `apk_signature_killer_info` / `apk_signature_killer_source` 已注册 |
| 本地 git 仓库 | `D:\YANG\Desktop\APK\RainbowKing\dsh-apk-signature-killer`，分支 main，工作区干净 |
| GitHub 仓库 | 已创建并推送：https://github.com/yangmeituqi2004/dsh-apk-signature-killer （public） |
| GitHub 凭据 | 已通过 Git Credential Manager 保存 x-access-token（public_repo）；git push 无需额外配置 |
| Topics | 已设置 `dsh-plugin`、`dsh`、`deepseek-harness`、`apk`、`signature-verification`、`reverse-engineering` |
| npm 登录 | 当前 `npm whoami` 返回 ENEEDAUTH，publish 前需先执行 `npm login` |

本仓库已公开且包含完整插件文件；下面的步骤 1 只用于换账号/换设备时复现。后续远端动作可直接使用已配置的 Git 凭据。

## 步骤 1：创建并推送公开仓库（已完成，供复现）

仓库已创建在 `yangmeituqi2004/dsh-apk-signature-killer`，main 分支已推送，topic 已设置。若需要在另一台机器复现：

```bash
cd /d/YANG/Desktop/APK/RainbowKing/dsh-apk-signature-killer
git remote add origin https://github.com/yangmeituqi2004/dsh-apk-signature-killer.git
git branch -M main
git push -u origin main
```

GitHub 上已通过 API 设置 topics：`dsh-plugin`、`dsh`、`deepseek-harness`、`apk`、`signature-verification`、`reverse-engineering`。

仓库创建于 2026-12-06；官方目录要求仓库创建满 1 天，第二天再提交第 3 步的 PR。

## 步骤 2：确认图标 URL 可用

投稿条目用的图标是仓库内位图，推送后应能访问：

```text
https://raw.githubusercontent.com/yangmeituqi2004/dsh-apk-signature-killer/main/assets/icon-180.png
```

图标由 `publishing/tools/make_icon.py` 生成，已经是 180x180 PNG。如果浏览器打开 404，说明分支不是 main 或文件未推送。

## 步骤 3：向官方插件目录投稿（让所有人都能在广场搜到）

官方目录：`https://github.com/awesome-dsh-plugin/awesome-dsh-plugin`

投稿只新增一个文件，不要改 README（README 是生成的）：

```bash
# 先 fork 到自己账号并 clone
git clone https://github.com/<你的账号>/awesome-dsh-plugin.git
cd awesome-dsh-plugin
cp /d/YANG/Desktop/APK/RainbowKing/dsh-apk-signature-killer/publishing/awesome-dsh-plugin/yangmeituqi2004__dsh-apk-signature-killer.yml data/plugins/
git checkout -b add-dsh-apk-signature-killer
git add data/plugins/yangmeituqi2004__dsh-apk-signature-killer.yml
git commit -m "feat(plugins): add yangmeituqi2004/dsh-apk-signature-killer"
git push -u origin add-dsh-apk-signature-killer
```

然后在 GitHub 上开 Pull Request 到上游 `main`。条目内容：

```yaml
url: https://github.com/yangmeituqi2004/dsh-apk-signature-killer
name: yangmeituqi2004/dsh-apk-signature-killer
category: security
description:
  en: 'DSH plugin that bundles ApkSignatureKillerEx reference sources and exposes two read-only tools explaining Android signature-verification bypass and syscall-based countermeasures.'
  zh: 'DSH 插件，内嵌 ApkSignatureKillerEx 参考源码，提供两个只读工具说明 Android 签名校验绕过与直调 syscall 的对抗方式。'
icon: https://raw.githubusercontent.com/yangmeituqi2004/dsh-apk-signature-killer/main/assets/icon-180.png
```

本地预检（可选，跑的就是 CI 校验）：

```bash
npm ci && node scripts/generate-readme.mjs
```

CI 通过只是前置条件，维护者还会人工读仓库，确认代码与描述一致。描述里提到的工具名都真实存在于 `index.js`。

## 步骤 4（可选）：自建索引，先让自己的 DSH 找到它

不想等官方审阅时，用 `publishing/market-index/index.json`。里面的 `commit` 已固定为插件本体的稳定提交 `684df7ab4282e3cbad66048f86e1aae243cc4563`——这个提交包含完整可安装的插件（bundle 清单、入口、图标、详情文档），且不含索引自身，所以以后再改索引也不会让安装目标漂移。该提交必须已经推送到远端，安装才能成功。

若要改成其他版本，先在仓库里 `git rev-parse HEAD` 拿到 SHA，替换 `publishing/market-index/index.json` 里的 `commit` 字段，重新提交并推送即可。注意索引文件本身在仓库里，指向 HEAD 会造成"索引指向的提交还包含正在改的索引"的自引用，因此建议始终指向一个已经推送、内容稳定的历史提交。

然后把 `index.json` 放到一个可公开访问的地址，例如推送后直接用：

```text
https://raw.githubusercontent.com/yangmeituqi2004/dsh-apk-signature-killer/main/publishing/market-index/index.json
```

在 DSH 插件广场里“添加索引源/自定义索引”填入该 URL，即可搜索并安装 `dsh-apk-signature-killer`。这种方式不需要官方目录审阅，但只有添加了这个索引的用户能看到。

索引校验可用 DSH 自带的解析器：

```js
import { parseMarketIndex } from '@deepseek-ai/dsh-plugin-market-index'
const url = 'https://raw.githubusercontent.com/yangmeituqi2004/dsh-apk-signature-killer/main/publishing/market-index/index.json'
const index = parseMarketIndex(JSON.parse(jsonText), url)
```

## 步骤 5（可选，改善安装体验）：npm 或 Release tarball

官方目录推荐二选一，避免用户安装时走源码构建授权：

- npm：先确认包名未被占用，把 `package.json` 的 `private` 改为 `false`（或删除），再 `npm publish --access public`。当前未登录 npm。
- Release tarball：`npm pack` 生成 `.tgz`，在 GitHub Release 上传，然后在 yml 里加：
  ```yaml
  tarball: https://github.com/yangmeituqi2004/dsh-apk-signature-killer/releases/download/v1.0.0/dsh-apk-signature-killer-1.0.0.tgz
  ```

两者都不做，插件仍然可以通过 Git 源码方式安装。

## 验证

官方索引发布后（CDN 有缓存，合并后可能要等几分钟）：

```text
https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json?q=dsh-apk-signature-killer
```

插件广场里搜索 `dsh-apk-signature-killer`，详情应显示图标、描述与安装按钮。

## 故障排查

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| push 要求用户名 | 无凭据 | `gh auth login` 或配置 token |
| CI 报 filename slug 不匹配 | 文件名与 url 推导不一致 | 保持 `yangmeituqi2004__dsh-apk-signature-killer.yml` |
| CI 报 icon 类型错误 | 用了 SVG | 用仓库里的 `assets/icon-180.png` |
| CI 报仓库不足 1 天 | 刚创建 | 等满 24 小时再提交 PR |
| 广场搜不到 | CDN 缓存 / 索引未更新 | 等几分钟；自建索引路径可立即生效 |
| 工具在会话里看不到 | 插件安装后需新会话 | 重开会话或重连 DSH |
