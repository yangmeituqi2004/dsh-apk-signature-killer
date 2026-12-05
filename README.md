# dsh-apk-signature-killer

把 [ApkSignatureKillerEx](https://github.com/L-JINBIN/ApkSignatureKillerEx) 的核心原理与关键源码打包成 DeepSeek Harness（DSH）插件。安装后，会话里会多出两个 Agent 工具：一个给出项目与机制摘要，一个按文件名读取内置源码全文。数据全部内嵌在插件中，使用时不依赖网络。

- 上游项目：`https://github.com/L-JINBIN/ApkSignatureKillerEx`（commit `3e6a8dc`）
- 插件 id：`dsh-apk-signature-killer`
- Cordis 插件点：`apk-signature-killer`
- 许可：MIT（见 [LICENSE](LICENSE)）；上游源码版权归原作者，引用仅用于技术研究与教学复现。

## 它做什么

| 工具 | 参数 | 返回 |
| --- | --- | --- |
| `apk_signature_killer_info` | 无 | 项目概览、`killPM` / `killOpen` 过签机制、直调 syscall 的对抗方式 |
| `apk_signature_killer_source` | `file`（可选） | 省略时列出 4 个内置源码文件；传入路径时返回对应源码全文 |

内置源码：

1. `killer/src/main/java/bin/mt/signature/KillerApplication.java`
2. `killer/src/main/c/mt_jni.c`
3. `app/src/main/java/bin/mt/test/MainActivity.java`
4. `app/src/main/c/openat.c`

机制速览：

- `killPM`：替换 `PackageInfo.CREATOR`，在 `createFromParcel` 时将目标包的 `signatures[0]` 与 `signingInfo` 的 APK signer 替换为假证书；用 `HiddenApiBypass` 放开隐藏 API，并清空 `sPackageInfoCache`、`Parcel.mCreators`、`sPairedCreators`。
- `killOpen`：从 `/proc/self/maps` 定位自身 `base.apk`，把 APK 内 `assets/SignatureKiller/origin.apk` 释放到应用数据目录；native 层用 xhook hook `open`、`open64`、`openat`、`openat64`，命中原 APK 路径时改开 `origin.apk`。
- 对抗方式：`signatureFromSVC()` 用内联汇编 `svc #0` 直接调用 `__NR_openat`，绕过 PLT 层 hook 读取真实 APK 证书。

## 安装

在 DSH 中通过插件管理器安装本地 bundle：

```text
plugin_manager → install_bundle
target: <本仓库绝对路径>
```

也可先克隆再安装：

```bash
git clone https://github.com/yangmeituqi2004/dsh-apk-signature-killer.git
```

然后在 DSH 的插件管理器里选择该目录。安装后确认 `application: applied`，并在工具列表中看到 `apk_signature_killer_info` 与 `apk_signature_killer_source`。完整步骤见 [docs/INSTALL.md](docs/INSTALL.md)。

## 使用

直接对 Agent 说：

- “用 `apk_signature_killer_info` 说明这个项目的过签原理。”
- “用 `apk_signature_killer_source` 读取 `killer/src/main/c/mt_jni.c`。”

更多示例见 [docs/USAGE.md](docs/USAGE.md)。

## 仓库结构

```text
dsh-apk-signature-killer/
├── index.js                  # 插件入口，内嵌 4 份源码与两个工具定义
├── package.json              # bundle 清单，零运行时依赖
├── cordis.patch.yml          # Cordis 插件注入点
├── icon.svg                  # 36x36 插件图标
├── locale/
│   ├── en.json
│   └── zh.json
├── docs/
│   ├── DETAIL.md             # 插件详情（英文）
│   ├── DETAIL.zh.md          # 插件详情（中文）
│   ├── preview.svg           # 640x300 详情预览图
│   ├── SOURCE.md             # 上游源码与模块关系说明
│   ├── INSTALL.md            # 安装说明
│   ├── USAGE.md              # 工具使用说明
│   └── ROADMAP.md            # 项目看板/路线图说明
├── sources/README.MD         # 上游 README 原文
├── CHANGELOG.md
├── CONTRIBUTING.md
├── .gitignore
└── LICENSE
```

## 设计取舍

- **零依赖**：早期版本 `import { defineTool } from '@deepseek-ai/dsh-tools'` 在 bundle 运行时解析失败；改为在 `index.js` 内联一个最小 `defineTool`，不再需要 `dependencies`。
- **无 `Config` 导出**：`export const Config = {}` 会被 Cordis 当成配置 schema，激活时调用 `.validate()` 报 `TypeError`；本插件不需要配置项，因此不导出。
- **源码内嵌**：工具读取的是插件内字符串，不联网、不写文件，适合离线研究会话。

## 关于原始 GitHub 项目板

用户给出的 `https://github.com/users/yangmeituqi2004/projects/1` 当前返回 404，公开 profile 的项目页显示 0 个公开项目，因此看板卡片内容无法从公开页面读取。本仓库按“把看板内容改写成插件文件”的目标，把插件的功能、机制、源码来源、安装与使用整理为这里的 README 与 `docs/ROADMAP.md`。若看板卡片原文另有条目，可继续并入 [docs/ROADMAP.md](docs/ROADMAP.md)。

## 发布到 GitHub

本仓库已按公开仓库布局整理。创建远程并推送：

```bash
# 需要 GitHub token 或已配置凭据
gh repo create dsh-apk-signature-killer --public --source=. --remote=origin --push
# 或
git remote add origin https://github.com/yangmeituqi2004/dsh-apk-signature-killer.git
git branch -M main
git push -u origin main
```

详细命令与 API 方式见 [docs/INSTALL.md](docs/INSTALL.md) 的“发布”一节。

### 上架 DSH 插件广场

仓库内 `publishing/` 已备齐上架材料：

- [publishing/PUBLISH.md](publishing/PUBLISH.md)：从推送仓库到官方目录投稿、自建索引的完整手册。
- [publishing/awesome-dsh-plugin/yangmeituqi2004__dsh-apk-signature-killer.yml](publishing/awesome-dsh-plugin/yangmeituqi2004__dsh-apk-signature-killer.yml)：官方目录投稿条目。
- [publishing/market-index/index.json](publishing/market-index/index.json)：自建索引，添加给 DSH 即可立刻搜索安装，无需等待官方审阅。
- `assets/icon-180.png`：投稿用位图图标。

推送仓库后，把投稿 yml 复制到 awesome-dsh-plugin 的 `data/plugins/` 开 PR；或先把自建索引 URL 加进 DSH 的索引源立即使用。
