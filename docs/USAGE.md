# 工具使用说明

安装插件后，DSH 会话中可直接调用以下工具。

## 1. `apk_signature_killer_info`

无参数。返回：

- 上游项目地址与 commit
- 过签机制两段摘要（PM 层签名替换、native 层 APK 路径替换）
- 对抗方式（直接 syscall 绕 PLT hook）
- 内置源码文件清单

调用示例（对 Agent 说）：

```text
用 apk_signature_killer_info 说明这个插件内置了什么。
```

## 2. `apk_signature_killer_source`

参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `file` | string | 否 | 源码文件路径；省略时返回文件清单 |

可选值：

```text
killer/src/main/java/bin/mt/signature/KillerApplication.java
killer/src/main/c/mt_jni.c
app/src/main/java/bin/mt/test/MainActivity.java
app/src/main/c/openat.c
```

调用示例：

```text
用 apk_signature_killer_source 读取 killer/src/main/c/mt_jni.c
```

返回内容是源码全文，适合逐段分析：

- `KillerApplication.java`：Java 层 `killPM` / `killOpen` 初始化与路径识别逻辑
- `mt_jni.c`：xhook 注册与 `hookApkPath` JNI 实现
- `MainActivity.java`：三种签名读取路径（API、APK Zip、直接 syscall）
- `openat.c`：arm/aarch64 内联汇编直调 `__NR_openat`

## 典型研究流程

1. 先调用 `apk_signature_killer_info` 建立整体认识。
2. 调用 `apk_signature_killer_source` 读取 `KillerApplication.java`，观察 `killPM` 替换 `CREATOR` 的时机与缓存清理点。
3. 读取 `mt_jni.c`，确认 hook 的目标 libc 函数与替换条件。
4. 读取 `MainActivity.java` / `openat.c`，对比常被 hook 的 API 与 syscall 直调的差异。

所有返回均来自插件内嵌文本，不依赖网络；源码版权归上游作者，详见仓库 LICENSE 中的第三方声明。
