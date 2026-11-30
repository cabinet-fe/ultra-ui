---
"@veltra/icons": patch
---

修复 1.5.1 未包含 `dist` 构建产物、安装后无法解析任何子路径的问题。

1.5.1 的 tarball 只有 `src`，缺少 `exports` 指向的 `dist`，导入任一入口都会失败：

```ts
import { Search } from '@veltra/icons/normal'
// error: Cannot find module '@veltra/icons/normal'
```

`package.json` 补齐 `files: ["dist", "src"]`，发布产物与其它包一致，`@veltra/icons`、`@veltra/icons/normal`、`@veltra/icons/colorful` 三个子路径恢复可用。
