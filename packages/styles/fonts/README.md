# 主题字体

本目录字体由 `scripts/fetch-theme-fonts.ts` 从 Google Fonts 下载，随 `@veltra/styles` 本地分发，运行时不请求 CDN。

- 每个字体族一个 `<slug>.css` + `<slug>/` 目录；CSS 内 `font-family` 使用设计文档约定的名称（如 `DM Sans Variable`），并按 Google Fonts 的 `unicode-range` 切片。
- 字体版权与许可以 Google Fonts 对应字体页为准（绝大多数为 SIL Open Font License 1.1；`Inter`、`Geist` 等以各自仓库声明的许可证为准）。
- 更新或新增字族时，在 `scripts/fetch-theme-fonts.ts` 的 `FONTS` 中登记。`bun run fonts:gen cinzel manrope fraunces` 只下载指定字族并重建完整的加载索引，省略参数会下载全部字族。将许可文件放在对应字族目录中。
- 用 `bun run fonts:gen --check` 离线核对索引、CSS 字族和本地文件。渲染时按字体栈中的字族名称匹配，名称应与 `family` 完全一致。
