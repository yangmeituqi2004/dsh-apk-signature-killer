# APK signature-check notes

## Layout

An APK is a ZIP container. Signature-related paths normally live under `META-INF/`:

- `META-INF/MANIFEST.MF`
- `META-INF/CERT.SF`
- `META-INF/CERT.RSA`, `CERT.DSA`, or `CERT.EC`

`AndroidManifest.xml` carries the package identity in binary XML form. DEX and native libraries may contain signature-check strings such as `getPackageInfo`, `signatures`, `SigningInfo`, `ZipFile`, `openat`, or `svc`.

## ApkSignatureKillerEx strategy

The upstream project demonstrates two runtime-side mechanisms:

1. Replace `PackageInfo.CREATOR` so `createFromParcel` swaps the target package's signer with a fake certificate.
2. Hook `open`/`open64`/`openat`/`openat64` so reads of the original APK are redirected to `assets/SignatureKiller/origin.apk`.

A checker that opens the APK through `ZipFile(getPackageResourcePath())` reads the redirected file. A checker that uses a direct syscall such as `svc #0` with `__NR_openat` can still read the real file and is therefore stronger.

## Workflow interpretation

- `apk_signature_killer_analyze` reports the package name, embedded original APK, signature artifacts, and check candidates.
- `apk_signature_killer_patch` with `restore-embedded` replaces the wrapped APK with the embedded original. This matches the upstream design and preserves the embedded APK's signature material.
- `apk_signature_killer_patch` with `strip-signature` removes `META-INF` signature files. This changes package identity and must be called out in the final answer.
- `apk_signature_killer_verify` checks ZIP integrity at a structural level and reports the remaining signature artifacts. It does not install or run the APK.

## Residual limitations

Static verification cannot prove that an application's runtime check was bypassed on a target device. Installation, launch, and triggering the actual check path remain necessary for runtime confirmation.
