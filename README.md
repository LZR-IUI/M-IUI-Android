# M-IUI Android

个人用的音乐播放器安卓版，仓库只放安装包和更新清单，不放源码。

## 下载

最新版：https://github.com/LZR-IUI/M-IUI-Android/releases/latest

## App 内置自动更新

App 启动 2.5 秒后会自己查一次版本（设置 → 关于 → 检查更新 也能手动查）：

1. 先问 `api.github.com/.../releases/latest` 拿最新 tag 和更新说明
2. 拿不到就退回 `version.json`（走 jsDelivr / raw 镜像）
3. 比 versionCode（拿不到就比语义版本号），更大才弹窗
4. 下载走 jsDelivr 镜像（`apk/` 目录），GitHub Release 直链只作兜底
5. 下完校 sha256，用内置 ContentProvider 交给系统安装器；首次会要求开「允许安装未知应用」

> raw.githubusercontent.com 在国内基本连不上，所以清单和下载都优先走 jsDelivr。

## 发新版本

```powershell
pwsh -File D:\M-IUI-SJ\android\release.ps1 -Version 1.0.4 -Notes "修了什么"
```

脚本会：打包 → 提交 `apk/M-IUI-x.y.z.apk` → 建 Release 并置为 Latest → 更新 `version.json`。
千万记得把 Release 标成 **Latest**（不是 prerelease），否则 App 查 `releases/latest` 拿不到它。