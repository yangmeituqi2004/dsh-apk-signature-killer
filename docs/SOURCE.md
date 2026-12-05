# ApkSignatureKillerEx 源码说明

来源：https://github.com/L-JINBIN/ApkSignatureKillerEx （commit 3e6a8dc）

关键源码全文通过插件工具 `apk_signature_killer_source` 读取，已内嵌在 `index.js` 的 `SOURCES` 表中：

- `killer/src/main/java/bin/mt/signature/KillerApplication.java`
- `killer/src/main/c/mt_jni.c`
- `app/src/main/java/bin/mt/test/MainActivity.java`
- `app/src/main/c/openat.c`

## 模块关系

- `killer` 模块（包名 `bin.mt.signature`，native 库 `libSignatureKiller.so`）：实现“过签”。`KillerApplication` 静态初始化同时执行 `killPM`（篡改 PackageManager 返回的签名）与 `killOpen`（xhook hook open 系列，把 APK 路径替换为 assets 内的 origin.apk）。
- `app` 模块（native 库 `libtest.so`）：演示三种签名获取路径的差异，并用直接 syscall 的 `openAt` 作为对抗手段。

## 编译要点

- AGP 7.3.0，compileSdk 32，minSdk 21，NDK 24.0.8215888。
- `killer/CMakeLists.txt`：`add_library(SignatureKiller SHARED ...)`，源码含 xhook 系列 C 文件，链 `log`。
- `app/CMakeLists.txt`：`add_library(test SHARED src/main/c/openat.c)`。
- `killer/build.gradle` 依赖 `org.lsposed.hiddenapibypass:hiddenapibypass:4.3`。
- ABI：armeabi-v7a / arm64-v8a / x86 / x86_64。
