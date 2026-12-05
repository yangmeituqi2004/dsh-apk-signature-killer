import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  collectEntries,
  findPackageName,
  readZip,
  sha256,
  signatureEntries,
  checkCandidates,
  writeZipLike,
} from './apk-utils.mjs'

export const name = 'apk-signature-killer'
export const inject = ['tools', 'skills']

// Minimal tool-definition builder. The DSH tool registry accepts a plain
// ToolDefinition-shaped object; building it locally keeps this bundle dependency-free.
function defineTool(options) {
  const properties = {}
  const required = []
  for (const [key, spec] of Object.entries(options.parameters || {})) {
    const { required: isRequired, ...node } = spec
    properties[key] = node
    if (isRequired === true) required.push(key)
  }
  const parameters = { type: 'object', properties }
  if (required.length) parameters.required = required
  return {
    name: options.name,
    description: options.description,
    parameters,
    output: {
      schema: options.output.schema,
      render: options.output.render,
    },
    async execute(args, exec) {
      return options.execute(args, exec)
    },
  }
}


const PROJECT = {
  name: 'ApkSignatureKillerEx',
  url: 'https://github.com/L-JINBIN/ApkSignatureKillerEx',
  commit: '3e6a8dc7de1b108dc70647f62bc499d7b68852b2',
  description: '演示 MT 去除签名校验功能的原理，以及它的一种对抗方式。',
}

const SOURCES = {
  'killer/src/main/java/bin/mt/signature/KillerApplication.java': `package bin.mt.signature;

import android.annotation.SuppressLint;
import android.app.Application;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import android.os.Environment;
import android.os.Parcel;
import android.os.Parcelable;
import android.util.Base64;

import org.lsposed.hiddenapibypass.HiddenApiBypass;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.Field;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

public class KillerApplication extends Application {
    public static final String URL = "https://github.com/L-JINBIN/ApkSignatureKillerEx";

    static {
        String packageName = "bin.mt.signature";
        String signatureData = "MIICwzCCAaugAwIBAgIERUjRgzANBgkqhkiG9w0BAQsFADASMRAwDgYDVQQDEwdBbmRyb2lkMB4X\n" +
                "DTIyMTIyNDE0NDkzMloXDTQ3MTIxODE0NDkzMlowEjEQMA4GA1UEAxMHQW5kcm9pZDCCASIwDQYJ\n" +
                "KoZIhvcNAQEBBQADggEPADCCAQoCggEBAKjVjd0eL4NPJW4uBR40hDkHtwdTQ7INP3hqgIs7U/kM\n" +
                "gck2MtNIFSPYJVDZKwuLWgZLAKSDu9607indxUWftfTwJ9ynUfzoVq39+RAkRqe/XnL5WdLM0v5H\n" +
                "CRtJW/nPBevunhJdoelCJJY1MsAl+WJCpSdfkkkeC0uXYeVYzCVwietIMfHEJOdEvjdXna0mdfuR\n" +
                "1NqA85K8RGj9FLEdOKy0ZnMQbHzCp1/FwJSXpOqAuoKsttrmAji7FfsqXVRhk+dTBBGybCzVtaDH\n" +
                "sIGyKzdsF2mKUPL3f0Q8XLKbkHRLmHGdVQlysIrrH7kn6Bx82cZTuYdPBUkrBO6w2NdMa+UCAwEA\n" +
                "AaMhMB8wHQYDVR0OBBYEFNL0ebiSTntg/5Hcar3/MEUdlYRHMA0GCSqGSIb3DQEBCwUAA4IBAQBg\n" +
                "v60JCBcJT+unHuVJge2wqEWjoUXV4JJG0Vn6kURbfiiC2rAtFOq6CFk+50HXyg2ZahosQ4ZPf8oT\n" +
                "yG1/+JQaw9QUvB4TtwwdCr9i9IvAjjAFT6ariY0bOJNJvTjsmHJMptjNFQt4DPdveuknQv3Ztemb\n" +
                "5BaxlpTegSZzL1ReOpKIygWf7qTqDnTtZsipt/OMttkn/dnhA9iiGJ5Jy+HLXQOc7+QgTYGPyAX5\n" +
                "2IcWd9l5OrWShpflwsNHsAAU5MMAO/sWR/F/7zxKa50Ve67ta/7rUOkkcD3D0taUBsUeAo6n6rSs\n" +
                "9Rk4tPEQRm59UJoof9cho7PxsMcTGb9UiNuJ\n";
        killPM(packageName, signatureData);
        killOpen(packageName);
    }

    private static void killPM(String packageName, String signatureData) {
        Signature fakeSignature = new Signature(Base64.decode(signatureData, Base64.DEFAULT));
        Parcelable.Creator<PackageInfo> originalCreator = PackageInfo.CREATOR;
        Parcelable.Creator<PackageInfo> creator = new Parcelable.Creator<PackageInfo>() {
            @Override
            public PackageInfo createFromParcel(Parcel source) {
                PackageInfo packageInfo = originalCreator.createFromParcel(source);
                if (packageInfo.packageName.equals(packageName)) {
                    if (packageInfo.signatures != null && packageInfo.signatures.length > 0) {
                        packageInfo.signatures[0] = fakeSignature;
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        if (packageInfo.signingInfo != null) {
                            Signature[] signaturesArray = packageInfo.signingInfo.getApkContentsSigners();
                            if (signaturesArray != null && signaturesArray.length > 0) {
                                signaturesArray[0] = fakeSignature;
                            }
                        }
                    }
                }
                return packageInfo;
            }

            @Override
            public PackageInfo[] newArray(int size) {
                return originalCreator.newArray(size);
            }
        };
        try {
            findField(PackageInfo.class, "CREATOR").set(null, creator);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            HiddenApiBypass.addHiddenApiExemptions("Landroid/os/Parcel;", "Landroid/content/pm", "Landroid/app");
        }
        try {
            Object cache = findField(PackageManager.class, "sPackageInfoCache").get(null);
            cache.getClass().getMethod("clear").invoke(cache);
        } catch (Throwable ignored) {
        }
        try {
            Map<?, ?> mCreators = (Map<?, ?>) findField(Parcel.class, "mCreators").get(null);
            mCreators.clear();
        } catch (Throwable ignored) {
        }
        try {
            Map<?, ?> sPairedCreators = (Map<?, ?>) findField(Parcel.class, "sPairedCreators").get(null);
            sPairedCreators.clear();
        } catch (Throwable ignored) {
        }
    }

    private static Field findField(Class<?> clazz, String fieldName) throws NoSuchFieldException {
        try {
            Field field = clazz.getDeclaredField(fieldName);
            field.setAccessible(true);
            return field;
        } catch (NoSuchFieldException e) {
            while (true) {
                clazz = clazz.getSuperclass();
                if (clazz == null || clazz.equals(Object.class)) {
                    break;
                }
                try {
                    Field field = clazz.getDeclaredField(fieldName);
                    field.setAccessible(true);
                    return field;
                } catch (NoSuchFieldException ignored) {
                }
            }
            throw e;
        }
    }

    private static void killOpen(String packageName) {
        try {
            System.loadLibrary("SignatureKiller");
        } catch (Throwable e) {
            System.err.println("Load SignatureKiller library failed");
            return;
        }
        String apkPath = getApkPath(packageName);
        if (apkPath == null) {
            System.err.println("Get apk path failed");
            return;
        }
        File apkFile = new File(apkPath);
        File repFile = new File(getDataFile(packageName), "origin.apk");
        try (ZipFile zipFile = new ZipFile(apkFile)) {
            String name = "assets/SignatureKiller/origin.apk";
            ZipEntry entry = zipFile.getEntry(name);
            if (entry == null) {
                System.err.println("Entry not found: " + name);
                return;
            }
            if (!repFile.exists() || repFile.length() != entry.getSize()) {
                try (InputStream is = zipFile.getInputStream(entry); OutputStream os = new FileOutputStream(repFile)) {
                    byte[] buf = new byte[102400];
                    int len;
                    while ((len = is.read(buf)) != -1) {
                        os.write(buf, 0, len);
                    }
                }
            }
        } catch (IOException e) {
            throw new RuntimeException(e);
        }
        hookApkPath(apkFile.getAbsolutePath(), repFile.getAbsolutePath());
    }

    @SuppressLint("SdCardPath")
    private static File getDataFile(String packageName) {
        String username = Environment.getExternalStorageDirectory().getName();
        if (username.matches("\\\\d+")) {
            File file = new File("/data/user/" + username + "/" + packageName);
            if (file.canWrite()) {
                return file;
            }
        }
        return new File("/data/data/" + packageName);
    }

    private static String getApkPath(String packageName) {
        try (BufferedReader reader = new BufferedReader(new FileReader("/proc/self/maps"))) {
            String line;
            while ((line = reader.readLine()) != null) {
                String[] arr = line.split("\\\\s+");
                String path = arr[arr.length - 1];
                if (isApkPath(packageName, path)) {
                    return path;
                }
            }
            return null;
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private static boolean isApkPath(String packageName, String path) {
        if (!path.startsWith("/") || !path.endsWith(".apk")) {
            return false;
        }
        String[] splitStr = path.substring(1).split("/", 6);
        int splitCount = splitStr.length;
        if (splitCount == 4 || splitCount == 5) {
            if (splitStr[0].equals("data") && splitStr[1].equals("app") && splitStr[splitCount - 1].equals("base.apk")) {
                return splitStr[splitCount - 2].startsWith(packageName);
            }
            if (splitStr[0].equals("mnt") && splitStr[1].equals("asec") && splitStr[splitCount - 1].equals("pkg.apk")) {
                return splitStr[splitCount - 2].startsWith(packageName);
            }
        } else if (splitCount == 3) {
            if (splitStr[0].equals("data") && splitStr[1].equals("app")) {
                return splitStr[2].startsWith(packageName);
            }
        } else if (splitCount == 6) {
            if (splitStr[0].equals("mnt") && splitStr[1].equals("expand") && splitStr[3].equals("app") && splitStr[5].equals("base.apk")) {
                return splitStr[4].endsWith(packageName);
            }
        }
        return false;
    }

    private static native void hookApkPath(String apkPath, String repPath);
}
`,
  'killer/src/main/c/mt_jni.c': `#include <jni.h>
#include <sys/types.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <malloc.h>
#include <unistd.h>
#include <dirent.h>
#include <stdbool.h>
#include <string.h>
#include "xhook.h"
#include "xh_log.h"

const char *apkPath__;
const char *repPath__;

int (*old_open)(const char *, int, mode_t);
static int openImpl(const char *pathname, int flags, mode_t mode) {
    if (strcmp(pathname, apkPath__) == 0){
        return old_open(repPath__, flags, mode);
    }
    return old_open(pathname, flags, mode);
}

int (*old_open64)(const char *, int, mode_t);
static int open64Impl(const char *pathname, int flags, mode_t mode) {
    if (strcmp(pathname, apkPath__) == 0){
        return old_open64(repPath__, flags, mode);
    }
    return old_open64(pathname, flags, mode);
}

int (*old_openat)(int, const char*, int, mode_t);
static int openatImpl(int fd, const char *pathname, int flags, mode_t mode) {
    if (strcmp(pathname, apkPath__) == 0){
        return old_openat(fd, repPath__, flags, mode);
    }
    return old_openat(fd, pathname, flags, mode);
}

int (*old_openat64)(int, const char*, int, mode_t);
static int openat64Impl(int fd, const char *pathname, int flags, mode_t mode) {
    if (strcmp(pathname, apkPath__) == 0){
        return old_openat64(fd, repPath__, flags, mode);
    }
    return old_openat64(fd, pathname, flags, mode);
}

JNIEXPORT void JNICALL
Java_bin_mt_signature_KillerApplication_hookApkPath(JNIEnv *env, __attribute__((unused)) jclass clazz, jstring apkPath, jstring repPath) {
    apkPath__ = (*env)->GetStringUTFChars(env, apkPath, 0);
    repPath__ = (*env)->GetStringUTFChars(env, repPath, 0);

    xhook_register(".*\\\\.so$", "openat64", openat64Impl, (void **) &old_openat64);
    xhook_register(".*\\\\.so$", "openat", openatImpl, (void **) &old_openat);
    xhook_register(".*\\\\.so$", "open64", open64Impl, (void **) &old_open64);
    xhook_register(".*\\\\.so$", "open", openImpl, (void **) &old_open);

    xhook_refresh(0);
}
`,
  'app/src/main/java/bin/mt/test/MainActivity.java': `package bin.mt.test;

public class MainActivity extends Activity {

    public static class App extends Application {
        static {
            new bin.mt.signature.KillerApplication(); // 注释掉这句即可关闭过签
        }
    }

    static {
        System.loadLibrary("test");
    }

    // 三种签名 MD5 获取方式：
    // signatureFromAPI: PackageManager.getPackageInfo(...).signatures[0] -> 过签后被换成假签名
    // signatureFromAPK: ZipFile(getPackageResourcePath()) 读 META-INF/*.RSA -> 被 open hook 替换为 origin.apk，得假签名
    // signatureFromSVC: ParcelFileDescriptor.adoptFd(openAt(path)) 直接 syscall 打开真实 APK -> 得真签名
    // 期望值 3bf8931788824c6a1f2c6f6ff80f6b21；SVC 方式更可靠但并非绝对安全。

    private static native int openAt(String path);
}
`,
  'app/src/main/c/openat.c': `#include <unistd.h>
#include <sys/syscall.h>
#include "openat.h"
#include <jni.h>
#include <android/log.h>

#define STR_HELPER(x) #x
#define STR(x) STR_HELPER(x)

intptr_t openAt(intptr_t fd, const char *path, intptr_t flag) {
#if defined(__arm__)
    intptr_t r;
    asm volatile(
    "mov r0, %1\\n\\t"
    "mov r1, %2\\n\\t"
    "mov r2, %3\\n\\t"
    "mov ip, r7\\n\\t"
    ".cfi_register r7, ip\\n\\t"
    "mov r7, #" STR(__NR_openat) "\\n\\t"
    "svc #0\\n\\t"
    "mov r7, ip\\n\\t"
    ".cfi_restore r7\\n\\t"
    "mov %0, r0\\n\\t"
    : "=r" (r)
    : "r" (fd), "r" (path), "r" (flag));
    return r;
#elif defined(__aarch64__)
    intptr_t r;
    asm volatile(
    "mov x0, %1\\n\\t"
    "mov x1, %2\\n\\t"
    "mov x2, %3\\n\\t"
    "mov x8, #" STR(__NR_openat) "\\n\\t"
    "svc #0\\n\\t"
    "mov %0, x0\\n\\t"
    : "=r" (r)
    : "r" (fd), "r" (path), "r" (flag));
    return r;
#else
    return (intptr_t) syscall(__NR_openat, fd, path, flag);
#endif
}

JNIEXPORT jint JNICALL
Java_bin_mt_test_MainActivity_openAt(JNIEnv *env, __attribute__((unused)) jclass clazz, jstring path) {
    const char* p = (*env)->GetStringUTFChars(env, path, 0);
    __android_log_print(ANDROID_LOG_INFO, "openAt", "path=%s", p);
    intptr_t fd = openAt(AT_FDCWD, p, O_RDONLY);
    return fd;
}
`,
}

const SOURCE_FILES = Object.keys(SOURCES)

const renderText = (_args, value) => [{ type: 'text', text: value }]

const SKILL_NAME = 'apk-signature-killer'
const SKILL_DIRECTORY = join(fileURLToPath(new URL('./skills/', import.meta.url)), SKILL_NAME)

function parseSkill(raw, path) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(raw)
  if (!match) throw new Error(`${path}: no YAML frontmatter`)
  const description = /^description:\s*(.+)$/m.exec(match[1])?.[1]
  if (!description) throw new Error(`${path}: no description`)
  return { description: description.trim(), content: raw.slice(match[0].length).trim() }
}

async function readSkill(signal) {
  const path = join(SKILL_DIRECTORY, 'SKILL.md')
  const raw = await readFile(path, { encoding: 'utf8', signal })
  return parseSkill(raw, path)
}

function resolveOutputPath(apkPath, outputPath) {
  if (outputPath) return outputPath
  return /\.apk$/i.test(apkPath) ? apkPath.replace(/\.apk$/i, '.nosig.apk') : `${apkPath}.nosig.apk`
}

export function apply(ctx, _config) {
  ctx.skills.registerProvider(control => ({
    name: 'dsh-apk-signature-killer',
    async list(options) {
      const skill = await readSkill(options?.signal)
      const candidate = {
        name: SKILL_NAME,
        description: skill.description,
        invocation: { modelInvocable: true, userInvocable: true },
        provider: 'dsh-apk-signature-killer',
        source: 'bundled',
        rank: 600,
        resourceBase: { kind: 'directory', path: SKILL_DIRECTORY.split(sep).join('/') },
        locator: join(SKILL_DIRECTORY, 'SKILL.md'),
      }
      return [candidate]
    },
    async get(candidate, options) {
      const skill = await readSkill(options?.signal)
      const { rank: _rank, locator: _locator, ...summary } = candidate
      return { ...summary, content: skill.content }
    },
  }))

  ctx.tools.register(defineTool({
    name: 'apk_signature_killer_info',
    description: '返回 ApkSignatureKillerEx 概览；给出 apkPath 时把它编排为 analyze → patch → verify 工作流。',
    parameters: {
      apkPath: { type: 'string', description: '待分析 APK 的绝对路径（可选）' },
    },
    output: { schema: { type: 'string' }, render: renderText },
    async execute(args) {
      const lines = [
        `项目: ${PROJECT.name} (${PROJECT.url})`,
        `commit: ${PROJECT.commit}`,
        `说明: ${PROJECT.description}`,
        '',
        '过签原理：',
        '1) killPM 替换 PackageInfo.CREATOR，createFromParcel 时把目标包的 signatures[0] 与 signingInfo APK signer 换成假证书；用 HiddenApiBypass 放开隐藏 API，并清空 sPackageInfoCache / Parcel.mCreators / sPairedCreators。',
        '2) killOpen 从 /proc/self/maps 找到自身 base.apk，把 APK 内 assets/SignatureKiller/origin.apk 释放到应用数据目录，native hook open/open64/openat/openat64，凡打开原 APK 路径就改开 origin.apk。',
        '',
        '对抗方式：',
        '使用直接 syscall（内联汇编 svc #0 调 __NR_openat）打开真实 APK 并读取 META-INF 证书，绕过 PLT 层 xhook；即 MainActivity.signatureFromSVC()。',
        '',
        '工作流（必须按顺序执行，不要只返回原理）：',
        '1) apk_signature_killer_analyze(apkPath) 识别包名、内嵌 origin.apk、签名文件与校验候选点。',
        "2) apk_signature_killer_patch(apkPath, outputPath, strategy='restore-embedded' | 'strip-signature') 生成补丁 APK。",
        '3) apk_signature_killer_verify(outputPath) 验证输出；最后报告输出路径、SHA-256 与静态验证边界。',
        '',
        `已内置源码文件: ${SOURCE_FILES.join(', ')}`,
      ]
      if (args?.apkPath) {
        try {
          const entries = collectEntries(readZip(args.apkPath))
          lines.push(`目标 APK: ${args.apkPath}`)
          lines.push(`包名: ${findPackageName(entries)}`)
        } catch (error) {
          lines.push(`目标 APK 读取失败: ${String(error)}`)
        }
      }
      return lines.join('\n')
    },
  }))

  ctx.tools.register(defineTool({
    name: 'apk_signature_killer_analyze',
    description: '读取 APK（ZIP）结构，识别包名、内嵌原始 APK、META-INF 签名材料与签名校验候选点。',
    parameters: {
      apkPath: { type: 'string', description: '待分析 APK 的绝对路径', required: true },
    },
    output: { schema: { type: 'string' }, render: renderText },
    async execute(args) {
      const zip = readZip(args.apkPath)
      const entries = collectEntries(zip)
      const embedded = entries.find(entry => /(^|\/)assets\/SignatureKiller\/origin\.apk$/i.test(entry.name))
      const signatures = signatureEntries(entries)
      const candidates = checkCandidates(entries)
      return [
        `[OK] APK: ${args.apkPath}`,
        `SHA-256: ${sha256(args.apkPath)}`,
        `条目数: ${entries.length}`,
        `包名: ${findPackageName(entries)}`,
        `内嵌原始 APK: ${embedded ? `${embedded.name} (${embedded.data.length} bytes)` : '无'}`,
        `签名文件: ${signatures.length ? signatures.join(', ') : '无'}`,
        `signature-check candidates: ${candidates.length ? candidates.join(', ') : '无'}`,
        `推荐策略: ${embedded ? 'restore-embedded' : 'strip-signature'}`,
      ].join('\n')
    },
  }))

  ctx.tools.register(defineTool({
    name: 'apk_signature_killer_patch',
    description: '生成补丁 APK：restore-embedded 还原内嵌原始 APK；strip-signature 移除签名材料（会改变包身份）。',
    parameters: {
      apkPath: { type: 'string', description: '输入 APK 的绝对路径', required: true },
      outputPath: { type: 'string', description: '输出 APK 路径（可选）' },
      strategy: {
        type: 'string',
        enum: ['restore-embedded', 'strip-signature'],
        description: '补丁策略',
        required: true,
      },
    },
    output: { schema: { type: 'string' }, render: renderText },
    async execute(args) {
      const strategy = args.strategy || 'restore-embedded'
      const outputPath = resolveOutputPath(args.apkPath, args.outputPath)
      await mkdir(dirname(outputPath), { recursive: true })
      const entries = collectEntries(readZip(args.apkPath))
      if (strategy === 'restore-embedded') {
        const embedded = entries.find(entry => /(^|\/)assets\/SignatureKiller\/origin\.apk$/i.test(entry.name))
        if (!embedded) throw new Error(`${args.apkPath}: no embedded assets/SignatureKiller/origin.apk`)
        await writeFile(outputPath, embedded.data)
        return [
          '[OK] restore-embedded',
          `输入: ${args.apkPath}`,
          `输出: ${outputPath}`,
          `SHA-256: ${sha256(outputPath)}`,
          '说明: 输出为内嵌原始 APK；下一步调用 apk_signature_killer_verify。',
        ].join('\n')
      }
      if (strategy !== 'strip-signature') throw new Error(`unknown strategy: ${strategy}`)
      const removed = signatureEntries(entries)
      const kept = entries.filter(entry => !/^META-INF\/.+\.(RSA|DSA|EC|SF)$/i.test(entry.name))
      writeZipLike(outputPath, kept)
      return [
        '[OK] strip-signature',
        `输入: ${args.apkPath}`,
        `输出: ${outputPath}`,
        `移除: ${removed.length ? removed.join(', ') : '无'}`,
        `SHA-256: ${sha256(outputPath)}`,
        '注意: 移除签名材料会改变 APK 包身份；下一步调用 apk_signature_killer_verify。',
      ].join('\n')
    },
  }))

  ctx.tools.register(defineTool({
    name: 'apk_signature_killer_verify',
    description: '静态验证补丁 APK：检查 ZIP 完整性、包名、签名材料状态与 SHA-256。',
    parameters: {
      apkPath: { type: 'string', description: '待验证 APK 的绝对路径', required: true },
    },
    output: { schema: { type: 'string' }, render: renderText },
    async execute(args) {
      const entries = collectEntries(readZip(args.apkPath))
      const signatures = signatureEntries(entries)
      return [
        '[OK] APK 结构可解析',
        `路径: ${args.apkPath}`,
        `SHA-256: ${sha256(args.apkPath)}`,
        `条目数: ${entries.length}`,
        `包名: ${findPackageName(entries)}`,
        `签名材料: ${signatures.length ? signatures.join(', ') : '无'}`,
        '边界: 静态验证不证明设备运行时校验已被绕过；仍需安装并触发实际校验路径。',
      ].join('\n')
    },
  }))

  ctx.tools.register(defineTool({
    name: 'apk_signature_killer_source',
    description: '读取插件内置的 ApkSignatureKillerEx 关键源码文件全文。省略 file 时返回文件清单。',
    parameters: {
      file: { type: 'string', enum: SOURCE_FILES, description: '源码文件路径', required: true },
    },
    output: { schema: { type: 'string' }, render: renderText },
    async execute(args) {
      if (!args.file) return SOURCE_FILES.join('\n')
      const text = SOURCES[args.file]
      if (text === undefined) return `Unknown source file: ${args.file}`
      return text
    },
  }))
}
