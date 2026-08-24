# TabAgain

🌐 **English, 简体中文, 繁體中文, 日本語, 한국어, Français, Español, Italiano**

Save the browser windows and tabs you want, then open them again later.

保存你需要的浏览器窗口和标签页，以后再继续打开。

TabAgain is built with Electron and TypeScript and uses one shared extension for **Microsoft Edge** and **Google Chrome**.

TabAgain 使用 Electron 和 TypeScript 构建，通过同一个浏览器扩展连接 **Microsoft Edge** 和 **Google Chrome**。

[中文](#中文) · [English](#english) · [Releases](https://github.com/notforofficial/TabAgain/releases)

---

## 中文

### 它能做什么？

如果你经常同时打开很多论文、数据库或出版社页面，TabAgain 可以：

- 保存一个或多个浏览器窗口；
- 保留窗口分组、标签页顺序和活动标签页；
- 从已保存的会话中，只打开现在需要的标签页；
- 一次重新打开整个已保存会话；
- 在 Edge 和 Chrome 之间选择要连接的浏览器。

它保存的是网页标题、URL 和窗口信息，不是浏览器账号的完整备份。

### 当前状态

- 提供 macOS Apple Silicon 和 Windows 11 安装包。
- Edge 与 Chrome 使用同一套 Manifest V3 扩展。
- 当前安装包没有 Apple Developer 或 Windows 代码签名，系统可能显示安全提示。

### 下载内容

在 [Releases](https://github.com/notforofficial/TabAgain/releases/latest) 页面可以下载：

- `TabAgain-2.0.0-arm64.dmg`：macOS Apple Silicon 安装包；
- `TabAgain-2.0.0-windows-x64.exe`：Windows 11 x64 安装包；
- `TabAgain-extension-v2.0.0.zip`：Edge 与 Chrome 共用的独立扩展包。

正常安装时，应用安装包已经包含同一份扩展，可以直接在设置中点击 **Reveal Extension Folder**。独立扩展包主要用于手动安装、检查或重新加载扩展。解压后，在浏览器扩展管理页选择“加载解压缩的扩展”，并选择其中包含 `manifest.json` 的 `TabAgain-extension` 文件夹。扩展需要与正在运行的 TabAgain 应用连接，不能代替桌面应用独立保存或恢复会话。

### 第一次使用

1. 打开 TabAgain。
2. 点击 **Settings**。
3. 点击 **Reveal Extension Folder**。
4. 在 Edge 打开 `edge://extensions`，或在 Chrome 打开 `chrome://extensions`。
5. 打开“开发人员模式”，点击“加载解压缩的扩展”，选择刚才显示的文件夹。
6. 保持 TabAgain 运行。浏览器连接成功后，就可以刷新并保存窗口。

浏览器扩展需要 `tabs`、`nativeMessaging` 和 `system.display` 权限，用于按你的操作读取窗口、标签页标题和 URL，以及恢复窗口位置。它不会读取网页正文或登录数据。

扩展使用与 TabAgain 应用一致的图标，并支持英语、简体中文、繁体中文、日语、韩语、法语、西班牙语和意大利语。扩展名称、说明和悬停提示会跟随 Edge 或 Chrome 的界面语言。

### 两个主要功能

**Save Windows**

输入会话名称，刷新浏览器窗口，勾选要保存的窗口，然后保存。

**Open Saved Tabs**

选择已保存会话后，可以只勾选并打开一部分标签页，也可以直接打开全部标签页。

删除的会话会进入 **最近删除**，7 天内可以恢复；到期后会在 TabAgain 运行时自动彻底删除。

### 隐私边界

TabAgain 不会读取、导出或修改：

- Cookie、密码或登录令牌；
- `localStorage` 或 `sessionStorage`；
- 浏览历史和表单内容；
- Edge 或 Chrome Profile 数据库；
- 网站身份验证状态。

它不能绕过 Cloudflare、CAPTCHA、MFA、SSO、VPN、代理或网站风险检查。恢复只是重新打开 URL。

会话文件可能包含私人 URL、查询参数、页面标题或本地文件路径，请把它们当作私人文件。

### 数据位置

macOS：

```text
~/Library/Application Support/TabAgain/sessions/
~/Library/Application Support/TabAgain/recently-deleted/
~/Library/Application Support/TabAgain/temporary-sessions/
```

Windows 使用当前用户的标准应用数据目录。用户数据不会写进应用安装包，也不会上传到云端。

### 本地开发

需要 Node.js、pnpm，以及已经下载好的项目依赖：

```zsh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

macOS 本地应用和 DMG：

```zsh
./build-app.sh
./build-dmg.sh
```

独立浏览器扩展 ZIP：

```zsh
./build-extension-zip.sh
```

Windows 安装包需要在 Windows 上构建：

```powershell
pnpm run package:win
```

更多技术信息见 [应用架构](docs/APP.md) 和 [打包说明](docs/PACKAGING.md)。

---

## English

### What does it do?

If you regularly keep many papers, databases, or publisher pages open, TabAgain can:

- save one or more browser windows;
- preserve window grouping, tab order, and active tabs;
- open only the tabs you currently need from a saved session;
- reopen an entire saved session;
- connect to either Edge or Chrome.

It stores page titles, URLs, and window information. It is not a full backup of your browser account.

### Current status

- macOS Apple Silicon and Windows 11 installers are available.
- Edge and Chrome use the same Manifest V3 extension.
- Current installers are unsigned, so the operating system may show a security warning.

### Downloads

The [latest release](https://github.com/notforofficial/TabAgain/releases/latest) provides:

- `TabAgain-2.0.0-arm64.dmg`: macOS Apple Silicon installer;
- `TabAgain-2.0.0-windows-x64.exe`: Windows 11 x64 installer;
- `TabAgain-extension-v2.0.0.zip`: standalone extension package shared by Edge and Chrome.

The desktop installers already contain the same extension, so the normal setup is to click **Reveal Extension Folder** in Settings. The standalone ZIP is provided for manual installation, inspection, or reloading. Extract it, choose **Load unpacked** on the browser extensions page, and select the `TabAgain-extension` folder that contains `manifest.json`. The extension must connect to the running TabAgain desktop app and cannot save or restore sessions by itself.

### First-time setup

1. Open TabAgain.
2. Open **Settings**.
3. Click **Reveal Extension Folder**.
4. Open `edge://extensions` in Edge or `chrome://extensions` in Chrome.
5. Enable Developer mode, choose **Load unpacked**, and select the revealed folder.
6. Keep TabAgain running. Once the browser connects, refresh and save your windows.

The extension uses the `tabs`, `nativeMessaging`, and `system.display` permissions to read window/tab titles and URLs when you ask, and to restore window placement. It does not read page contents or sign-in data.

The extension uses the same icon as the TabAgain app and supports English, Simplified Chinese, Traditional Chinese, Japanese, Korean, French, Spanish, and Italian. Its name, description, and toolbar tooltip follow the Edge or Chrome interface language.

### Two main workflows

**Save Windows**

Enter a session name, refresh browser windows, select the windows you want, and save them.

**Open Saved Tabs**

Choose a saved session, then open selected tabs or reopen all tabs.

Deleted sessions go to **Recently Deleted**, where they can be restored for 7 days. TabAgain permanently removes expired items while it is running.

### Privacy boundary

TabAgain does not read, export, or modify:

- cookies, passwords, or login tokens;
- `localStorage` or `sessionStorage`;
- browsing history or form contents;
- Edge or Chrome profile databases;
- website authentication state.

It cannot bypass Cloudflare, CAPTCHA, MFA, SSO, VPN, proxy, or site risk checks. Restore actions only reopen URLs.

Session files may contain private URLs, query parameters, page titles, or local file paths. Treat them as private files.

### Data location

On macOS:

```text
~/Library/Application Support/TabAgain/sessions/
~/Library/Application Support/TabAgain/recently-deleted/
~/Library/Application Support/TabAgain/temporary-sessions/
```

Windows uses the current user's standard application-data directory. User data is not stored inside the app bundle and is not uploaded to a cloud service.

### Local development

Install Node.js, pnpm, and the project dependencies, then run:

```zsh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

Build the local macOS app and DMG:

```zsh
./build-app.sh
./build-dmg.sh
```

Build the standalone browser-extension ZIP:

```zsh
./build-extension-zip.sh
```

Build the Windows installer on Windows:

```powershell
pnpm run package:win
```

See [App architecture](docs/APP.md) and [Packaging](docs/PACKAGING.md) for technical details.

## License / 许可证

TabAgain is available under the [MIT License](LICENSE).

TabAgain 使用 [MIT License](LICENSE)。
