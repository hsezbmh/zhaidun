# 推送至 GitHub 自动构建 Android APK 指南

本项目已内置 **Capacitor (`capacitor.config.json`)** 与 **GitHub Actions (`.github/workflows/build-apk.yml`)** 自动打包流水线。配置一次固定签名后，后续每次推送都会使用同一签名并自动递增 `versionCode`，手机可直接覆盖升级，不会报签名冲突，也不会丢失本地持仓和排雷记录。

## 一、配置固定签名（强烈推荐，一次配置永久生效）

### 1. 本地生成你自己的签名证书（`.jks`）
在装有 Java/JDK 的电脑终端执行（将密码替换为你自己记住的强密码）：
```bash
keytool -genkeypair -v \
  -keystore zhaidun-release.jks \
  -alias zhaidun \
  -keyalg RSA -keysize 2048 -validity 10000
```
> 请妥善保管好 `zhaidun-release.jks` 文件与密码，**不要提交到 Git 仓库**（`.gitignore` 已自动忽略 `*.jks`）。

### 2. 将证书转为 Base64 字符串
- **macOS / Linux**：
  ```bash
  base64 -i zhaidun-release.jks | tr -d '\n'
  ```
- **Windows (PowerShell)**：
  ```powershell
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("zhaidun-release.jks"))
  ```

### 3. 添加到 GitHub Repository Secrets
打开你的 GitHub 仓库 → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**，依次添加以下 4 个变量：

| Secret 名称 | 填写内容 |
| :--- | :--- |
| `ANDROID_KEYSTORE_BASE64` | 上一步生成的整段 Base64 字符串 |
| `ANDROID_KEYSTORE_PASSWORD` | 生成证书时设置的密钥库密码（Store Password） |
| `ANDROID_KEY_ALIAS` | 证书别名（上面示例为 `zhaidun`） |
| `ANDROID_KEY_PASSWORD` | 密钥密码（Key Password，通常与密钥库密码相同） |

配置完成后，工作流会自动切换为构建固定签名的正式版 `cbond-arbitrage-release.apk`（如未配置则自动回退构建 `cbond-arbitrage-debug.apk`）。

> 注意：如果手机里之前安装过旧的 `debug` 版 APK，**首次切换为固定签名 Release 版时需先卸载一次旧的 debug 版**；此后所有新版均可直接覆盖安装！

## 二、推送并下载 APK

```bash
git add .
git commit -m "chore: 启用固定签名构建 Release APK"
git push
```

1. 打开 GitHub 仓库 → **Actions** → **Build Android APK**。
2. 构建完成后在底部 **Artifacts** 下载 **`cbond-arbitrage-android-apk`** 解压安装。
3. 如需生成永久 Release 下载页，可推送版本标签：`git tag v1.0.0 && git push origin v1.0.0`。
