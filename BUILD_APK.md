# 推送至 GitHub 自动构建 Android APK 指南

本项目已内置 **Capacitor (`capacitor.config.json`)** 与 **GitHub Actions (`.github/workflows/build-apk.yml`)** 自动打包流水线，无需在本地安装 Android Studio 或配置 Android SDK，推送代码到 GitHub 后即可在云端自动编译出可直接安装到安卓手机的 `.apk` 安装包。

## 操作步骤

### 1. 推送代码到 GitHub 仓库
```bash
git init
git add .
git commit -m "init: 可转债临期套利Android应用"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
git push -u origin main
```

### 2. 在 GitHub Actions 下载 APK
1. 打开你的 GitHub 仓库，点击顶部菜单栏 **Actions**。
2. 点击最新触发的 **Build Android APK** 工作流（首次构建约需 3~5 分钟）。
3. 构建完成后，在页面底部 **Artifacts** 区域点击 **`cbond-arbitrage-android-apk`** 下载压缩包。
4. 解压得到 `cbond-arbitrage-debug.apk`，发送到安卓手机直接安装即可（数据 100% 本地离线存储在手机中，无需云端服务器或 API 密钥）。

### 3. 可选：打 Tag 自动发布 Release 下载链接
```bash
git tag v1.0.0
git push origin v1.0.0
```
推送 `v*` 标签后，工作流会自动在仓库的 **Releases** 页面生成正式版本并附带 `.apk` 直接下载链接。
