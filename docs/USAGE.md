# 工具与 Skill 使用说明

安装后，DSH 会话中有一个自动加载的 Skill（`apk-signature-killer`）和 5 个 Agent 工具。

## 触发 Skill

只要请求命中以下任一条件，Skill 会自动进入上下文：

- 要求检测、绕过、移除或验证 Android APK 的签名校验；
- 提到 `apk_signature_killer_info`；
- 给了一个重打包后签名校验失败的 APK。

Skill 规定 `apk_signature_killer_info` 是**路由入口**而不是最终答案，Agent 必须继续调用 `analyze → patch → verify`，最后报告输出路径、SHA-256 和静态验证边界。

自然语言示例：

```text
用 apk_signature_killer_info 解决 D:/YANG/Desktop/APK/RainbowKing/analysis/base.apk 的签名校验问题。
```

## 1. `apk_signature_killer_info`

参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `apkPath` | string | 否 | 目标 APK 路径；给出时顺带提取包名 |

返回项目概览、`killPM` / `killOpen` 机制、syscall 对抗方式、内置源码清单，以及强制执行的 `analyze → patch → verify` 工作流说明。

## 2. `apk_signature_killer_analyze`

参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `apkPath` | string | 是 | 目标 APK 路径 |

返回：

- SHA-256 与 ZIP 条目数；
- 从 AndroidManifest.xml 提取的包名；
- 是否存在内嵌的 `assets/SignatureKiller/origin.apk`；
- `META-INF/*.SF`、`*.RSA` / `*.DSA` / `*.EC` 签名文件；
- 静态 signature-check 候选点（如 `getPackageInfo`）；
- 推荐补丁策略：有内嵌原始 APK 推荐 `restore-embedded`，否则 `strip-signature`。

## 3. `apk_signature_killer_patch`

参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `apkPath` | string | 是 | 输入 APK 路径 |
| `outputPath` | string | 否 | 输出路径；省略时写到系统临时目录 |
| `strategy` | string | 是 | `restore-embedded` 或 `strip-signature` |

- `restore-embedded`：把外壳 APK 替换为内嵌的 `assets/SignatureKiller/origin.apk`，保留包身份与签名。
- `strip-signature`：移除 `META-INF/*.SF` 与 `*.RSA/DSA/EC`，会改变包身份。

返回输出路径、SHA-256 与替换/移除说明，并提示下一步调用 `verify`。

## 4. `apk_signature_killer_verify`

参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `apkPath` | string | 是 | 待验证 APK 路径 |

返回 ZIP 是否可解析、条目数、包名、签名材料状态与 SHA-256。末尾明确写出边界：静态验证不证明设备运行时校验已被绕过，仍需安装并触发真实校验路径。

## 5. `apk_signature_killer_source`

参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `file` | string | 否 | 源码文件路径；省略时返回清单 |

可选值：

```text
killer/src/main/java/bin/mt/signature/KillerApplication.java
killer/src/main/c/mt_jni.c
app/src/main/java/bin/mt/test/MainActivity.java
app/src/main/c/openat.c
```

## 完整研究流程

1. 对 Agent 说“用 `apk_signature_killer_info` 解决 `<apk>` 的签名校验问题”，让 Skill 加载。
2. Agent 调 `info(apkPath)` 建立整体认识。
3. Agent 调 `analyze(apkPath)` 识别签名材料与候选校验点。
4. Agent 调 `patch(apkPath, outputPath, strategy)` 生成补丁 APK。
5. Agent 调 `verify(outputPath)` 做静态验证。
6. 阅读最终结果中的输出路径、SHA-256 与验证边界；如需运行时结论，自行安装并触发实际校验路径。

源码版权归上游作者，详见仓库 LICENSE 中的第三方声明。
