---
name: apk-signature-killer
description: Use when a user asks to detect, bypass, remove, or verify Android APK signature checks, mentions apk_signature_killer_info, or provides an APK that fails signature verification after repackaging.
---

# APK Signature Killer Workflow

## Overview

Treat `apk_signature_killer_info` as the router, not the final answer. It starts a workflow that inspects the APK, chooses a bypass or restore strategy, produces a new APK, and verifies the result. ApkSignatureKillerEx demonstrates two mechanisms: spoofing `PackageInfo` signatures and redirecting APK reads to an embedded original. Direct syscall reads can still observe the real APK and are the most reliable verification path.

## Required flow

1. Call `apk_signature_killer_info(apkPath)` when an APK path is available. Use its workflow line, not the project summary alone, as the next-step contract.
2. Call `apk_signature_killer_analyze(apkPath)`. Record package name, signature artifacts, embedded APK candidates, and signature-check candidates.
3. Call `apk_signature_killer_patch(apkPath, outputPath, strategy)`:
   - `restore-embedded`: replace the outer APK with the embedded original APK when one is present. This is the ApkSignatureKillerEx-compatible path.
   - `strip-signature`: remove signature artifacts from the APK if no trusted embedded original exists. Use only after the user accepts that this changes package identity.
4. Call `apk_signature_killer_verify(apkPath)` on the output. A successful run reports signature artifact state and checks that the patched file is a valid ZIP with an Android manifest.
5. Return the output path, SHA-256, verification text, and the residual limitation: static verification cannot prove runtime behavior on a device.

## Quick reference

| Step | Tool | Required evidence |
| --- | --- | --- |
| Route | `apk_signature_killer_info` | Workflow instructions and tool names |
| Analyze | `apk_signature_killer_analyze` | Package name, embedded APK, signature files, check candidates |
| Patch | `apk_signature_killer_patch` | New APK path and strategy |
| Verify | `apk_signature_killer_verify` | Signature artifact state and ZIP validity |
| Source | `apk_signature_killer_source` | Only when explaining the mechanism or extending the plugin |

## Common mistakes

- Stopping after `apk_signature_killer_info` and returning only project history.
- Claiming a patched APK without running `apk_signature_killer_patch`.
- Claiming signature removal worked without running `apk_signature_killer_verify` on the output.
- Treating a missing embedded APK as fatal: use `strip-signature` when appropriate and disclose the identity change.
- Treating static verification as runtime proof. Installation and execution on the target device are still required.

## References

- `references/apk-signature-checks.md`: APK ZIP layout, check locations, and interpretation of verification results.
