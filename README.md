# TabAgain

保存并重新打开你的 Edge 阅读窗口和标签页。

Save and reopen your Edge reading windows and tabs.

[中文说明](#中文) · [English](#english) · [下载最新版 / Download](https://github.com/notforofficial/TabAgain/releases/latest)

---

<a id="中文"></a>

## 中文

### 这是做什么的？

如果你经常同时打开很多论文、数据库和出版社网页，这个应用可以把当前打开的 Edge 窗口和标签页保存成一个清单。

以后你可以：

- 重新打开之前保存的全部窗口和标签页；
- 只挑几篇现在需要的页面打开；
- 保留原来的窗口分组和标签页顺序。

简单来说，它保存的是“我刚才打开了哪些网页”，不是浏览器账号的完整备份。

### 下载安装

1. 打开 [Releases 下载页面](https://github.com/notforofficial/TabAgain/releases/latest)。
2. 下载最新的 `.dmg` 文件。
3. 打开 DMG，然后运行里面的 **TabAgain**。
4. 第一次保存或恢复时，macOS 可能询问是否允许应用控制 Microsoft Edge，请选择允许。

当前版本没有 Apple Developer 签名，主要供个人本地使用。只运行你自己信任的安装包。

### 三个主要功能

#### 1. Save Windows

保存当前 Edge 中选中的窗口。

1. 输入一个容易记住的名称。
2. 点击 **Refresh Edge Windows**。
3. 勾选想保存的窗口。
4. 点击 **Save Selected Windows**。

#### 2. Open Saved Tabs

从以前保存的会话中，只打开你现在需要的标签页。

这是最推荐的日常用法，因为不会一次打开几十或上百个网页。

1. 选择一个已保存的会话。
2. 勾选需要的标签页。
3. 先点击 **Preview Selected Tabs** 检查。
4. 再点击 **Open Selected Tabs**。

#### 3. Full Restore

恢复一个会话中的全部窗口和标签页。

大批量恢复可能同时访问很多网站，引发重新登录、出版社验证、图书馆代理检查或限流。标签页很多时，建议先使用 **Open Saved Tabs**。

### 界面语言

在 **Settings -> Language** 中选择界面语言。默认跟随 macOS 系统语言，也可以选择英语、简体中文、繁体中文、日语、韩语、法语、西班牙语或意大利语。

### 它会保存什么？

- 窗口顺序；
- 每个窗口里的标签页顺序；
- 哪个标签页处于活动状态；
- 页面标题和 URL；
- 窗口位置和大小；
- Edge 与 macOS 版本等基础信息。

### 它不会保存什么？

本应用不会读取、导出或备份：

- Cookie；
- 密码；
- 登录令牌；
- `localStorage` 或 `sessionStorage`；
- 浏览历史；
- 表单内容；
- Edge Profile 数据库。

### 恢复后还能保持登录吗？

有可能，但不能保证。

应用只是重新打开 URL。如果你仍在使用原来的 Edge Profile，而且网站的 Cookie 仍然有效，页面可能继续保持登录。

如果网站要求重新登录、SSO、MFA、验证码、Cloudflare、VPN 或图书馆代理验证，本应用不会也不能绕过这些检查。

### 数据保存在哪里？

图形界面的数据保存在：

```text
~/Library/Application Support/Edge Reading Session/sessions/
~/Library/Application Support/Edge Reading Session/logs/
~/Library/Application Support/Edge Reading Session/temporary-sessions/
```

`TabAgain` 会继续使用改名前的数据目录和内部应用标识，因此升级后仍能看到以前保存的会话，并保留恢复设置。如果 macOS 把改名后的应用识别为新的副本，仍可能再次询问是否允许它控制 Microsoft Edge。

Session 文件可能包含私人 URL、搜索参数、页面标题或本地文件路径，请把它们当作私人文件。

发布到 GitHub 的源代码、APP 和 DMG **不会包含你保存的网页清单或日志**。

### 常见问题

#### 应用无法控制 Edge

打开：

```text
系统设置 -> 隐私与安全性 -> 自动化
```

确认终端或 **TabAgain** 可以控制 Microsoft Edge。

#### 页面重新要求登录

这是网站或登录系统的决定，不代表恢复失败。本应用恢复 URL，不复制登录状态。

#### 恢复窗口跑到了另一块显示器

在 Settings 中把 **Window placement** 设为：

- **Current screen**：让新窗口留在当前屏幕，推荐；
- **Saved window positions**：尝试使用保存时的位置；
- **Main display**：统一放到主显示器。

#### 不想要某个会话了

选择会话后点击 **Delete Session**。应用会尽量把文件移到废纸篓，而不是直接永久删除。

### 卸载

删除应用即可卸载程序。

如需同时删除所有会话和日志，再删除：

```text
~/Library/Application Support/Edge Reading Session/
```

<details>
<summary><strong>命令行用法（高级用户）</strong></summary>

保存全部窗口：

```zsh
chmod +x save-edge-session.sh restore-edge-session.sh
./save-edge-session.sh "literature review"
```

列出当前窗口，或只保存第 1、3 个窗口：

```zsh
./save-edge-session.sh --list-windows
./save-edge-session.sh --windows 1,3 "literature review"
```

预览和恢复：

```zsh
./restore-edge-session.sh --dry-run sessions/literature-review.json
./restore-edge-session.sh sessions/literature-review.json
```

跳过已经打开的 URL：

```zsh
./restore-edge-session.sh --dedupe sessions/literature-review.json
```

只恢复每个窗口的活动标签页，并在标签页之间等待 3 秒：

```zsh
./restore-edge-session.sh --active-only --delay 3 sessions/literature-review.json
```

窗口位置选项：

```zsh
./restore-edge-session.sh --window-placement current-screen sessions/literature-review.json
./restore-edge-session.sh --window-placement saved-bounds sessions/literature-review.json
./restore-edge-session.sh --window-placement main-display sessions/literature-review.json
```

运行测试和本地打包：

```zsh
./test.sh
./build-app.sh
./build-dmg.sh
```

更多技术说明：

- [GUI 架构与隐私模型](docs/APP.md)
- [本地打包说明](docs/PACKAGING.md)

</details>

## 许可证 / License

本项目使用 [MIT License](LICENSE)。你可以使用、修改和分享代码，但需要保留许可证和版权说明。

This project is available under the [MIT License](LICENSE). You may use, modify, and share the code while keeping the license and copyright notice.

---

<a id="english"></a>

## English

### What does it do?

If you regularly keep many papers, databases, and publisher pages open, this app can save the current reading setup as a local list.

Later, you can:

- restore the full reading session;
- open only the pages you need right now;
- keep the original window groups and tab order.

In simple terms, it remembers which pages were open. It is not a full backup of your browser account.

### Download and install

1. Open the [Releases page](https://github.com/notforofficial/TabAgain/releases/latest).
2. Download the latest `.dmg`.
3. Open the DMG and run **TabAgain**.
4. The first save or restore may make macOS ask for permission to control Microsoft Edge. Allow it to continue.

The current build is unsigned and intended mainly for personal local use. Only run packages you trust.

### Three main workflows

#### 1. Save Windows

Save selected windows from the currently running Edge browser.

1. Enter a memorable session name.
2. Click **Refresh Edge Windows**.
3. Select the windows you want.
4. Click **Save Selected Windows**.

#### 2. Open Saved Tabs

Open only the tabs you need from a saved session.

This is the recommended everyday workflow because it avoids opening dozens or hundreds of pages at once.

1. Choose a saved session.
2. Select the tabs you need.
3. Click **Preview Selected Tabs** to check the list.
4. Click **Open Selected Tabs**.

#### 3. Full Restore

Restore every saved window and tab in a session.

A large restore can contact many websites at once and may trigger sign-in prompts, publisher checks, library proxy checks, or rate limits. For large sessions, consider **Open Saved Tabs** first.

### Interface language

Choose the interface language under **Settings -> Language**. The default follows the macOS system language; English, Simplified Chinese, Traditional Chinese, Japanese, Korean, French, Spanish, and Italian are also available.

### What does it save?

- window order;
- tab order inside each window;
- the active tab in each window;
- page titles and URLs;
- window position and size;
- basic Edge and macOS version information.

### What does it not save?

The app does not read, export, or back up:

- cookies;
- passwords;
- login tokens;
- `localStorage` or `sessionStorage`;
- browsing history;
- form contents;
- Edge profile databases.

### Will I stay signed in?

Possibly, but it is not guaranteed.

The app only reopens URLs. If you still use the same Edge profile and the site's cookies remain valid, a restored page may still be signed in.

If a website requires a fresh login, SSO, MFA, CAPTCHA, Cloudflare, VPN, or library proxy check, the app will not and cannot bypass it.

### Where is my data stored?

The GUI stores its data under:

```text
~/Library/Application Support/Edge Reading Session/sessions/
~/Library/Application Support/Edge Reading Session/logs/
~/Library/Application Support/Edge Reading Session/temporary-sessions/
```

`TabAgain` keeps using the pre-rename data directory and internal app identifier so existing sessions and restore settings remain available after upgrading. macOS may still ask for permission to control Microsoft Edge again if it treats the renamed app as a new copy.

Session files may contain private URLs, query parameters, page titles, or local file paths. Treat them as private files.

The source code, APP, and DMG published on GitHub **do not contain your saved sessions or logs**.

### Common questions

#### The app cannot control Edge

Open:

```text
System Settings -> Privacy & Security -> Automation
```

The first run may trigger a macOS automation prompt. Allow your terminal app, or the packaged app if using the GUI version, to control Microsoft Edge.

#### A restored page asks me to sign in again

The website or identity provider controls this. It does not necessarily mean the restore failed. The app restores URLs, not login state.

#### Windows appear on the wrong display

In Settings, change **Window placement**:

- **Current screen**: keep new windows on the active screen; recommended;
- **Saved window positions**: try the positions saved in the session;
- **Main display**: place restored windows on the main display.

#### I no longer need a saved session

Select it and click **Delete Session**. The app tries to move the file to Trash instead of permanently deleting it.

### Uninstall

Delete the app to uninstall it.

To remove all saved sessions and logs too, delete:

```text
~/Library/Application Support/Edge Reading Session/
```

<details>
<summary><strong>Command line use for advanced users</strong></summary>

Save all windows:

```zsh
chmod +x save-edge-session.sh restore-edge-session.sh
./save-edge-session.sh "literature review"
```

List current windows, or save windows 1 and 3:

```zsh
./save-edge-session.sh --list-windows
./save-edge-session.sh --windows 1,3 "literature review"
```

Preview and restore:

```zsh
./restore-edge-session.sh --dry-run sessions/literature-review.json
./restore-edge-session.sh sessions/literature-review.json
```

Skip URLs that are already open:

```zsh
./restore-edge-session.sh --dedupe sessions/literature-review.json
```

Restore only each window's active tab and wait 3 seconds between tabs:

```zsh
./restore-edge-session.sh --active-only --delay 3 sessions/literature-review.json
```

Choose window placement:

```zsh
./restore-edge-session.sh --window-placement current-screen sessions/literature-review.json
./restore-edge-session.sh --window-placement saved-bounds sessions/literature-review.json
./restore-edge-session.sh --window-placement main-display sessions/literature-review.json
```

Run tests and build local packages:

```zsh
./test.sh
./build-app.sh
./build-dmg.sh
```

More technical information:

- [GUI architecture and privacy model](docs/APP.md)
- [Local packaging notes](docs/PACKAGING.md)

</details>
