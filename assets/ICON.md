# App Icon / 应用图标

## 中文

- `AppIcon-source.png` 是 1024 x 1024、带透明背景的图标母版。
- `AppIcon.icns` 是 macOS 应用打包时使用的文件。
- `.icns` 中的小尺寸图层经过单独的光学放大处理，以便在访达列表视图中保持清晰、醒目。
- 这套图形于 2026-08-01 专门为现名 `TabAgain` 的项目生成，并在本地完成透明背景处理和 macOS 图标尺寸转换。
- 图形使用四段连续交叠的冷色飘带和中心留白，表达标签页的聚合、循环与再次打开。
- 设计没有刻意使用或模仿 Microsoft Edge 标志及其他第三方应用图标。

`build-app.sh` 只复制已经准备好的 `AppIcon.icns`，不会在打包时重新设计或修改图标。

## English

- `AppIcon-source.png` is the 1024 x 1024 source artwork with transparent outer corners.
- `AppIcon.icns` is the file used when packaging the macOS app.
- Its small icon representations are optically enlarged so the artwork remains clear and visible in Finder list view.
- The artwork was generated specifically for the project now named `TabAgain` on 2026-08-01, then processed locally for transparency and standard macOS icon sizes.
- Four continuous, overlapping cool-color ribbons and a central opening represent collected tabs, continuity, and opening them again.
- The design does not intentionally use or imitate the Microsoft Edge mark or another third-party app icon.

`build-app.sh` only copies the prepared `AppIcon.icns`; it does not redesign or modify the icon during packaging.
