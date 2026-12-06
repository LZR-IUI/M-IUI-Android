# M-IUI Android

个人用的音乐播放器安卓版发布仓库，只放安装包和更新清单，不放源码。

## 下载

最新版：[Releases](https://github.com/LZR-IUI/M-IUI-Android/releases/latest)

## 更新清单

`version.json` 供 App 内更新检查使用：versionCode 比当前大才提示更新，url 为 APK 直链，另附 size / sha256 / notes。

## 发布新版本

1. 改 `android/build.ps1` 里的 versionCode / versionName，重新打包
2. 新建 Release（tag 形如 `v1.0.3`），上传 APK
3. 更新 `version.json` 的四个字段