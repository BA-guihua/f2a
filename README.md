# Aura 2FA — 纯离线手机双因素认证（PWA）

零构建、无后端、无广告的轻量 2FA 验证器，兼容 **GitHub** 及所有标准 **TOTP（RFC 6238）** 服务。所有密钥只保存在你的设备本地，断网/飞行模式下依然可用。

## 主要功能

- **实时扫码添加**：优先调用原生 `BarcodeDetector`，自动回退内置离线 `jsQR`，支持深色模式反色二维码。
- **拍照 / 相册截图识图**：在任何环境下都能直接通过照片或截图识别二维码。
- **粘贴 `otpauth://` 链接**：自动解析并实时预览当前验证码。
- **手动输入 Setup Key**：内置 GitHub、Google、Cloudflare 等快捷标签，保存前可实时核对 6 位验证码。
- **类原生体验**：等宽大号验证码、平滑 SVG 倒计时圆环、最后 5 秒提醒并预览下一组验证码、点击一键复制 + 震动反馈、深浅色主题切换。
- **本地备份与迁移**：支持导出/导入 JSON 备份（自动去重）。
- **无依赖容错**：非 HTTPS 局域网访问时自动降级到纯 JS HMAC（SHA-1/256/512）与兼容剪贴板复制。

## 1. 本机快速预览

在项目目录运行：

```bash
python serve.py
```

浏览器打开 `http://localhost:8080` 即可体验。

## 2. 免费部署到手机（推荐 HTTPS）

手机浏览器需要 **HTTPS** 才能启用 **实时摄像头扫码** 与 **完整 PWA 离线安装**，仓库已内置 `.github/workflows/pages.yml` 与 `.nojekyll`，推荐按以下流程操作：

### 方案 A：GitHub Pages 自动部署（已预置工作流）

1. 在 GitHub（`BA-guihua`）使用仓库 `f2a`（若使用 **私有仓库** 且无 GitHub Pro，可能无法开启 GitHub Pages，可直接看下方方案 B）。源码不含任何 2FA 密钥，且 `.gitignore` 已自动忽略备份 JSON。
2. 在本目录推送代码到 `main` 分支：
   ```bash
   git remote add origin https://github.com/BA-guihua/f2a.git
   git push -u origin main
   ```
3. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
4. 工作流会自动把运行所需的静态文件（`index.html`、`styles.css`、`manifest.webmanifest`、`sw.js`、`.nojekyll`、`src/`、`vendor/`、`icons/`）发布到 `https://BA-guihua.github.io/f2a/`。

> **小提示（先绑再上云）**：如果你急着现在先完成 GitHub 2FA 绑定，可以先运行 `python serve.py` 在电脑 `http://localhost:8080` 绑定并保存 **Recovery Codes**；等后续推送上线后，在电脑端「设置 → 导出 JSON 备份文件」，传到手机 HTTPS 版 Aura 2FA 导入即可（导入完毕记得删除临时传输的备份文件）。

### 方案 B：Vercel / Cloudflare Pages / Netlify（私有仓库免费推荐）

直接关联私有仓库 `BA-guihua/f2a`（零构建命令、输出目录保持根目录 `.`），即可免费获得 HTTPS 链接并添加到手机主屏幕。

## 3. 安装到手机主屏幕

- **iPhone / iPad (Safari)**：打开部署后的 HTTPS 链接 → 点击底部分享按钮 → **添加到主屏幕**。
- **Android (Chrome / Edge)**：打开链接 → 点击右上角菜单 `⋮` → **安装应用 / 添加到主屏幕**。

## 4. 绑定 GitHub 2FA 注意事项

1. 在 GitHub 打开 `Settings → Password and authentication → Two-factor authentication → Authenticator app`。
2. 用 Aura 2FA 扫描页面二维码，或点击 `setup key` 复制到 Aura 2FA「手动输入」。
3. 把 Aura 2FA 显示的 6 位验证码填回 GitHub 完成绑定。
4. **重要！** 绑定完成后立即下载并离线保存 GitHub 提供的 **Recovery Codes（恢复代码）**；另外定期在 Aura 2FA「设置 → 导出 JSON 备份文件」离线保存，避免误清浏览器缓存或换机导致无法登录。

## 目录结构

```text
aura-2fa/
├── index.html              # PWA 入口页面
├── styles.css              # 移动端优先样式（深/浅主题、安全区适配）
├── manifest.webmanifest    # PWA 清单
├── sw.js                   # 离线优先 Service Worker
├── serve.py                # 本地预览脚本
├── icons/                  # SVG / 192px / 512px PNG 图标
├── vendor/jsQR.js          # 本地离线二维码解码库
├── src/
│   ├── totp.js             # RFC 4226/6238 核心引擎（含纯 JS HMAC 降级）
│   ├── storage.js          # localStorage 存储与 JSON 备份导入导出
│   ├── scanner.js          # 双引擎摄像头/图片扫码
│   ├── icons.js            # 服务商图标与配色
│   └── app.js              # 主应用交互逻辑
└── tests/
    └── totp.test.mjs       # RFC 官方测试向量单元测试
```

## 运行单元测试

```bash
node tests/totp.test.mjs
```
