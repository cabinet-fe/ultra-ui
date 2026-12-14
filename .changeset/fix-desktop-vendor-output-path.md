---
"@veltra/desktop": patch
---

修复 `UCodeEditor` 内联的 CodeMirror 依赖在 `unbundle` 构建下输出到 `dist/node_modules/` 被打包忽略导致下游构建 `UNRESOLVED_IMPORT` 的问题。
