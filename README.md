# dsh-apk-signature-killer

把 [ApkSignatureKillerEx](https://github.com/L-JINBIN/ApkSignatureKillerEx) 的核心原理与关键源码打包成 DeepSeek Harness（DSH）插件，并附带一个可自动加载的 `apk-signature-killer` Skill。

安装后，只要对 Agent 说“用 `apk_signature_killer_info` 解决这个 APK 的签名校验问题”，Skill 会自动进入上下文，Agent 会按 `info → analyze → patch → verify` 的强制流程处理真实 APK，而不是只返回一段原理介绍。

- 上游项目：`https://github.com/L-JINBIN/ApkSignatureKillerEx`（commit `3e6a8dc`）
- 插件 id：`dsh-apk-signature-killer`
- Skill 名：`apk-signature-killer`
- 许可：MIT（见 [LICENSE](LICENSE)）；上游源码版权归原作者，引用仅用于技术研究与教学复现。

## 它做什么

### Skill：`apk-signature-killer`

`description: Use when a user asks to detect, bypass, remove, or verify Android APK signature checks, mentions apk_signature_killer_info, or provides an APK that fails signature verification after repackaging.`

Skill 明确把 `apk_signature_killer_info` 当作**路由入口**而非最终答案，规定必须先分析、再打补丁、最后静态验证，并要求报告输出路径、SHA-256 与验证边界。它位于 `skills/apk-signature-killer/`，随 bundle 一起安装，安装后自动出现在会话 Skill 目录中。

### 五个 Agent 工具

| 工具 | 参数 | 返回 |
| --- | --- | --- |
| `apk_signature_killer_info` | `apkPath`（可选） | 项目概览、过签机制、直调 syscall 的对抗方式、**强制工作流说明**；给路径时附带包名 |
| `apk_signature_killer_analyze` | `apkPath`（必填） | SHA-256、ZIP 条目数、包名、内嵌 `origin.apk`、签名文件、signature-check 候选点、推荐策略 |
| `apk_signature_killer_patch` | `apkPath`、`outputPath`（可选）、`strategy`（必填：`restore-embedded` / `strip-signature`） | 生成补丁 APK，返回输出路径、SHA-256 与移除/替换说明 |
| `apk_signature_killer_verify` | `apkPath`（必填） | 静态验证 ZIP 完整性、包名、签名材料状态与 SHA-256 |
| `apk_signature_killer_source` | `file`（可选） | 省略时列出 4 个内置源码文件；传入路径时返回对应源码全文 |

### 标准流程

```text
用户："用 apk_signature_killer_info 解决这个 APK 的签名校验问题"
  1) apk_signature_killer_info(apkPath)      → 建立整体认识，读取工作流
  2) apk_signature_killer_analyze(apkPath)   → 识别签名材料、校验候选点、推荐策略
  3) apk_signature_killer_patch(...)         → restore-embedded 或 strip-signature
  4) apk_signature_killer_verify(outputPath) → 静态验证
  5) 报告输出路径 / SHA-256 / 验证边界
```

两种补丁策略：

- `restore-embedded`：把外壳 APK 替换为内嵌的 `assets/SignatureKiller/origin.apk`，保留原包身份与签名。适用于带内嵌原始 APK 的外壳样本。
- `strip-signature`：移除 `META-INF/*.SF` 与 `*.RSA/DSA/EC`，会改变包身份。适用于普通重打包样本。

**验证边界**：工具做的是静态验证，证明 ZIP 结构、包名与签名材料状态；它不构成设备运行时校验已被绕过的证明，仍需安装并触发真实校验路径。

### 内置源码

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

然后在 DSH 的插件管理器里选择该目录。安装后确认 `application: applied`，并在工具列表中看到 5 个 `apk_signature_killer_*` 工具、在 Skill 目录中看到 `apk-signature-killer`。完整步骤见 [docs/INSTALL.md](docs/INSTALL.md)。

## 使用

直接对 Agent 说：

- “用 `apk_signature_killer_info` 解决 `analysis/base.apk` 的签名校验问题。”
- “用 `apk_signature_killer_analyze` 看看这个重打包 APK 的签名材料。”
- “用 `apk_signature_killer_patch` 按 `strip-signature` 处理，输出到 `build/out.apk`。”
- “用 `apk_signature_killer_verify` 验证 `build/out.apk`。”
- “用 `apk_signature_killer_source` 读取 `killer/src/main/c/mt_jni.c`。”

更多示例见 [docs/USAGE.md](docs/USAGE.md)。

## 仓库结构

```text
dsh-apk-signature-killer/
├── index.js                  # 插件入口：skill provider + 5 个工具
├── apk-utils.mjs             # 零依赖 ZIP 读写（store/deflate）、SHA-256、签名材料识别
├── package.json              # bundle 清单，零运行时依赖
├── cordis.patch.yml          # Cordis 插件注入点
├── icon.svg                  # 36x36 插件图标
├── locale/
│   ├── en.json
│   └── zh.json
├── skills/
│   └── apk-signature-killer/
│       ├── SKILL.md          # 自动加载的工作流技能
│       └── references/
│           └── apk-signature-checks.md
├── tests/
│   ├── workflow.test.mjs     # 单元测试：skill + 5 工具 + 最小 APK 端到端
│   └── acceptance.mjs        # 真实 APK 验收脚本
├── docs/
│   ├── DETAIL.md             # 插件详情（英文）
│   ├── DETAIL.zh.md          # 插件详情（中文）
│   ├── preview.svg           # 640x300 详情预览图
│   ├── SOURCE.md             # 上游源码与模块关系说明
│   ├── INSTALL.md            # 安装说明
│   ├── USAGE.md              # 工具与工作流使用说明
│   └── ROADMAP.md            # 项目看板/路线图说明
├── sources/README.MD         # 上游 README 原文
├── CHANGELOG.md
├── CONTRIBUTING.md
├── .gitignore
└── LICENSE
```

## 设计与验证取舍

- **零依赖**：早期版本 `import { defineTool } from '@deepseek-ai/dsh-tools'` 在 bundle 运行时解析失败；改为在 `index.js` 内联一个最小 `defineTool`，不再需要 `dependencies`。
- **无 `Config` 导出**：`export const Config = {}` 会被 Cordis 当成配置 schema，激活时调用 `.validate()` 报 `TypeError`；本插件不需要配置项，因此不导出。
- **ZIP 兼容**：真实 APK 大量使用 deflate（method 8），`apk-utils.mjs` 同时支持 store(0) 与 deflate(8)，写出时统一用 store 保证可复现。
- **Skill 与工具共用**：Skill 负责“何时做、按什么顺序做”，工具负责“实际读写 APK”；两者都在同一个 bundle 内，无外部网络依赖。
- **TDD 证据**：`node --test tests/workflow.test.mjs` 3 项通过；`node tests/acceptance.mjs <apk>` 对真实 `analysis/base.apk` 完成 info→analyze→patch→verify，输出静态验证通过。

## 关于原始 GitHub 项目板

用户给出的 `https://github.com/users/yangmeituqi2004/projects/1` 当前返回 404，公开 profile 的项目页显示 0 个公开项目，因此看板卡片内容未能从公开页面取得。本仓库按“把看板内容改写成插件文件”的目标，把插件的功能、机制、源码来源、安装与使用整理为这里的 README 与 `docs/ROADMAP.md`。若看板卡片原文另有条目，可继续并入 [docs/ROADMAP.md](docs/ROADMAP.md)。

## 发布到 GitHub

本仓库已公开在 https://github.com/yangmeituqi2004/dsh-apk-signature-killer ，main 分支已推送，topic 已设置。克隆安装：

```bash
git clone https://github.com/yangmeituqi2004/dsh-apk-signature-killer.git
```

详细命令与 API 方式见 [docs/INSTALL.md](docs/INSTALL.md) 的“发布”一节。

### 上架 DSH 插件广场

仓库内 `publishing/` 已备齐上架材料：

- [publishing/PUBLISH.md](publishing/PUBLISH.md)：从推送仓库到官方目录投稿、自建索引的完整手册。
- [publishing/awesome-dsh-plugin/yangmeituqi2004__dsh-apk-signature-killer.yml](publishing/awesome-dsh-plugin/yangmeituqi2004__dsh-apk-signature-killer.yml)：官方目录投稿条目。
- [publishing/market-index/index.json](publishing/market-index/index.json)：自建索引，添加给 DSH 即可立刻搜索安装，无需等待官方审阅。
- `assets/icon-180.png`：投稿用位图图标。

推送仓库后，把投稿 yml 复制到 awesome-dsh-plugin 的 `data/plugins/` 开 PR；或先把自建索引 URL 加进 DSH 的索引源立即使用。
