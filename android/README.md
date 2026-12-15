# Android 壳

把站点包成 WebView App。

- 只加载 `https://hizdyz.github.io/`，不内置网页内容（网站更新，App 自动跟着变）
- 没有离线、没有推送、没有分享入口 —— 只是"能装到桌面的快捷方式 + 全屏 WebView"
- 每次打包生成的是 **debug 签名**，可以正常安装（需允许未知来源），但以后如果换签名，覆盖安装会失败

## 打包

推到 GitHub 后，Actions 里手动跑一次 **构建 APK**，在 artifacts 里下载 `zdyz-apk.zip`，解出 `zdyz.apk`。

也可以本地跑（需 Android SDK）：

```bash
ANDROID_HOME=/path/to/sdk bash android/build.sh
```

产物：`android/out/zdyz.apk`

## 改名 / 换图标

- 应用名：`AndroidManifest.xml` 的 `android:label`
- 图标：`src/main/res/drawable/ic_foreground.xml`（自适应图标前景，Z 字形）+ `res/values/colors.xml`（底色）；旧系统兜底用 `res/mipmap/ic_launcher.png`
- 状态栏：App 会读页面的主题（雪景/纸感/深色）自动改顶栏颜色和图标明暗，逻辑在 `MainActivity.applyBar`
- 深浅色：Android 10+ 用 `Theme.DeviceDefault.DayNight`；WebView 里用 `setAlgorithmicDarkeningAllowed`（33+）/`setForceDark`（29–32）让 `prefers-color-scheme` 跟随系统
