# TabAgain

[简体中文](#中文) · [English](#english) · [下载最新版 / Download the latest release](https://github.com/notforofficial/TabAgain/releases/latest)

把 Edge 或 Chrome 窗口里的标签页保存在本机，下次可以按原窗口全部打开，也可以只打开几页。

Save Edge or Chrome tabs locally. Later, reopen them by window or pick just the pages you need.

**界面语言 / Interface languages** · English, 简体中文, 繁體中文, 日本語, 한국어, Français, Español, Italiano

---

## 中文

### 它能做什么？

把一次文献检索中打开的论文、数据库和出版社页面保存为一个会话。你可以选择一个或多个窗口。重新打开时，原先在同一窗口的标签页会一起打开，各窗口内的标签顺序和活动标签页也会保留。你也可以从会话中只挑几页打开。

### 下载与安装

从[最新发行版](https://github.com/notforofficial/TabAgain/releases/latest)下载适合你电脑的桌面安装包。两个安装包都已内置 Edge 和 Chrome 共用的扩展。

| 平台 | v2.0.0 安装包 | 安装方法 |
| --- | --- | --- |
| macOS（Apple Silicon） | `TabAgain-2.0.0-arm64.dmg` | 打开 DMG，把 TabAgain 复制到“应用程序”，再启动应用。 |
| Windows 11 x64 | `TabAgain-2.0.0-windows-x64.exe` | 运行安装程序，完成后启动 TabAgain。 |

当前安装包未签名，系统可能显示安全提示。

### 第一次使用

1. 保持 TabAgain 运行，在 **设置 → 浏览器** 中点击 **打开扩展文件夹**。
2. 在你要使用的浏览器打开扩展管理页（Edge 用 `edge://extensions`，Chrome 用 `chrome://extensions`）。开启开发人员模式，选择加载已解压的扩展，然后选中上一步打开的文件夹。
3. 回到 **设置 → 浏览器**，确认对应的 Microsoft Edge 或 Google Chrome 旁显示 **已连接**。如果两者都已连接，在 **首选浏览器** 中选定这次要用的浏览器。

**首次试用 · 保存两页，只打开一页**

1. 在这个浏览器里新开一个普通窗口，打开两个不同的 HTTPS 网页，例如一篇论文和它的期刊主页。无痕或 InPrivate 窗口不会列出，`chrome://extensions` 和 `edge://extensions` 这类浏览器内部页面在恢复时会跳过。
2. 回到 TabAgain 的 **保存窗口**，输入会话名称“文献阅读”，点击 **刷新浏览器窗口**，只勾选刚才的窗口，再点击 **保存所选窗口**。应用应提示已保存 1 个窗口、2 个标签页。
3. 在浏览器里关闭其中一页。在 TabAgain 切换到 **打开已存标签页**，找到刚保存的会话，只勾选刚关闭的那一页，点击 **打开所选标签页**。浏览器会在新窗口中打开这一页。以后要恢复整个会话时，点击 **打开全部标签页**。

删除的会话会进入 **最近删除**，可在 7 天内恢复。到期后，TabAgain 会在运行时将其彻底删除。

**手动加载扩展（可选）**

发行版另附 `TabAgain-extension-v2.0.0.zip`，供手动安装、检查或重新加载扩展。解压后，在浏览器扩展管理页选择包含 `manifest.json` 的 `TabAgain-extension` 文件夹。保存或恢复会话时，仍需保持 TabAgain 桌面应用运行。扩展名称和工具栏提示跟随浏览器的界面语言。

### 隐私与会话文件

TabAgain 在本机保存页面标题、完整网址和窗口信息。如果网址本身含有临时授权码、访问令牌或签名参数，这些值也会写入会话文件。分享前请检查网址、页面标题和本地文件路径。

扩展使用 `tabs` 读取所选浏览器的窗口和标签页信息，使用 `nativeMessaging` 与桌面应用通信，并通过 `system.display` 获取恢复窗口位置所需的显示器信息。它不会读取网页正文，也不会访问浏览器的 Cookie、密码库、网站存储（`localStorage` 和 `sessionStorage`）、浏览历史、表单内容或配置文件数据库。重新打开页面时，浏览器和网站照常处理登录与访问检查。

### 数据位置

macOS：

```text
~/Library/Application Support/TabAgain/sessions/
~/Library/Application Support/TabAgain/recently-deleted/
~/Library/Application Support/TabAgain/temporary-sessions/
```

Windows 的会话保存在 `%APPDATA%\TabAgain\sessions`，同级目录 `recently-deleted` 和 `temporary-sessions` 分别存放最近删除的会话和临时会话。用户数据不会写进应用安装包，也不会上传到云端。

### 本地开发

桌面应用使用 Electron 和 TypeScript，Edge 和 Chrome 共用一个 Manifest V3 扩展。开发环境使用 Node.js 24 和 pnpm 11。在仓库根目录运行以下命令。

```zsh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

在 macOS 上，运行 `./build-app.sh` 构建本地应用，或运行 `./build-dmg.sh` 同时构建应用和 DMG。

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

Save the papers, database searches, and publisher pages from a research session. Choose one or more browser windows. When you reopen the session, tabs that shared a window reopen together. Each window keeps its tab order and active tab. You can also pick just a few pages to open.

### Download and install

Download the desktop installer for your computer from the [latest release](https://github.com/notforofficial/TabAgain/releases/latest). Both installers include the extension shared by Microsoft Edge and Google Chrome.

| Platform | v2.0.0 installer | Installation |
| --- | --- | --- |
| macOS (Apple Silicon) | `TabAgain-2.0.0-arm64.dmg` | Open the DMG, copy TabAgain to Applications, then launch it. |
| Windows 11 x64 | `TabAgain-2.0.0-windows-x64.exe` | Run the installer, then launch TabAgain. |

The current installers are unsigned, so your operating system may show a security warning.

### First-time setup

1. Keep TabAgain running. In **Settings → Browser**, click **Open Extension Folder**.
2. Open the extensions page in the browser you want to use (`edge://extensions` in Edge or `chrome://extensions` in Chrome). Enable **Developer mode**, click **Load unpacked**, and select the folder from step 1.
3. Return to **Settings → Browser** and check that **Connected** appears next to Microsoft Edge or Google Chrome. If both are connected, set **Preferred browser** to the one you want to use.

**Try saving two pages and reopening just one**

1. Open a new regular window in that browser with two different HTTPS pages, such as a paper and its journal’s homepage. TabAgain excludes Incognito and InPrivate windows and skips internal pages such as `chrome://extensions` and `edge://extensions` when reopening tabs.
2. In **Save Windows**, enter “Literature review” as the session name, click **Refresh browser windows**, select only the new window, and click **Save Selected Windows**. The app should report that it saved 1 window and 2 tabs.
3. Close one of those tabs in the browser. In TabAgain, choose **Open Saved Tabs**, find the session you just saved, select only the page you closed, and click **Open Selected Tabs**. That page should open in a new window. To restore the whole session later, choose **Open All Tabs**.

Deleted sessions go to **Recently Deleted**, where you can restore them for 7 days. TabAgain permanently removes expired items while it is running.

**Optional manual extension setup**

The release also provides `TabAgain-extension-v2.0.0.zip` for manual installation, inspection, or reloading. Extract it and use **Load unpacked** to select the `TabAgain-extension` folder containing `manifest.json`. Keep the TabAgain desktop app running when saving or reopening a session. The extension name and toolbar tooltip follow the browser’s interface language.

### Privacy and session files

TabAgain stores page titles, full URLs, and window information on your computer. If a URL contains a temporary authorization code, access token, or signature, the session file includes that value. Check URLs, page titles, and local file paths before sharing a session file.

The extension uses `tabs` to read window and tab information from the selected browser, `nativeMessaging` to communicate with the desktop app, and `system.display` to get the display information it needs to restore window positions. It does not read page contents or access browser cookies, password stores, site storage (`localStorage` or `sessionStorage`), browsing history, form contents, or profile databases. When a page reopens, the browser and the website handle sign-in and access checks as usual.

### Data location

On macOS:

```text
~/Library/Application Support/TabAgain/sessions/
~/Library/Application Support/TabAgain/recently-deleted/
~/Library/Application Support/TabAgain/temporary-sessions/
```

On Windows, saved sessions are in `%APPDATA%\TabAgain\sessions`. The adjacent `recently-deleted` and `temporary-sessions` folders hold deleted and temporary sessions. User data is not stored inside the app bundle and is not uploaded to a cloud service.

### Local development

The desktop app uses Electron and TypeScript, with one Manifest V3 extension for Edge and Chrome. The development environment uses Node.js 24 and pnpm 11. Run these commands from the repository root.

```zsh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

On macOS, run `./build-app.sh` to build the app, or `./build-dmg.sh` to build both the app and the DMG.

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
