---
'@veltra/desktop': patch
---

`UCard` 内边距统一挂在根节点并暴露 `--u-card-padding` / `--u-card-gap`：标题区 / 正文区 / 操作区不再带独立内边距、不画分隔线、不分底色，区块之间只留间距，`UCardCover` 靠负 margin 通栏。移除 `--u-card-header-bg` / `--u-card-action-bg` 与 `UCardContent` 的 `cover` 属性；需要分隔线或浅色标题底时在区块内自行加 `UDivider` / 背景。
