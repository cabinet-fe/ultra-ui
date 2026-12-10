---
'@veltra/styles': minor
'@veltra/desktop': minor
---

主题系统重构：保留 `lightTheme` / `darkTheme` 默认基座，新增 11 套带本地字体的主题，移除旧的非默认预设。

- 新增浅色主题：`warmPaperTheme`、`milkySoftTheme`、`dopaminePopTheme`、`inkWashTheme`、`frostedAcrylicTheme`、`editorialBroadsheetTheme`。
- 新增深色主题：`cinemaScopeTheme`、`techToyTheme`、`futureSciFiTheme`、`midnightVinylTheme`、`noirAtelierTheme`。
- 移除 `irisTheme`、`celadonTheme`、`guochaoTheme`、`wildTheme`、`newspaperTheme`、`auroraTheme`、`midnightTheme`、`neonTheme`、`gildedTheme`、`metalTheme`；迁移时改用上面对应的新主题，或继续使用 `lightTheme` / `darkTheme` 派生。
- `Theme` 新增 `font-family-display`、`font-family-label`、`font-weight-title`、`font-weight-body` 可选 token；`UIThemeOptions` 新增 `loadFonts`，`loadTheme` 应用主题时按需动态加载该主题字体，字体文件随 `@veltra/styles` 本地分发，不请求 CDN。
- `UButton` 语义色按钮默认文字色改用 `--u-color-on-primary`，深色主题下的亮色 success / warning / danger / info 按钮自动使用深色前景；`UButton` / `UTag` / `USegment` 支持 `button.radius`、`tag.radius`、`segment.radius` 组件级覆盖。
- `UCard`、`UDialog`、`UDrawer`、`UMessageConfirm` 标题与 `UText` 标题角色使用 `--u-font-family-display` / `--u-font-weight-title`，未声明时回落到原字体与 600 字重。
