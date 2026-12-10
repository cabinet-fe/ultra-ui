# 主题字体

本目录字体由 `scripts/fetch-theme-fonts.ts` 从 Google Fonts 下载，随 `@veltra/styles` 本地分发，运行时不请求 CDN。

- 每个字体族一个 `<slug>.css` + `<slug>/` 目录；CSS 内 `font-family` 使用设计文档约定的名称（如 `DM Sans Variable`），并按 Google Fonts 的 `unicode-range` 切片。
- 字体版权与许可以 Google Fonts 对应字体页为准（绝大多数为 SIL Open Font License 1.1；`Inter`、`Geist` 等以各自仓库声明的许可证为准）。
- 更新字体或新增字体族：修改 `scripts/fetch-theme-fonts.ts` 的 `FONTS` 列表后执行 `bun run fonts:gen`。
