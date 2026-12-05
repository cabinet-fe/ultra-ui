---
'@veltra/compositions': patch
---

修复 `usePop` 箭头定位重复扣减 `arrowRadius` 导致 `UTip` 三角箭头与气泡错位：直接使用 `@floating-ui/dom` 返回的箭头偏移，`alignment="start"` / `"end"` 时箭头不再探出面板。
