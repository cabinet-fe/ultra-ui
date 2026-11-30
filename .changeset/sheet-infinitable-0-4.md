---
"@veltra/sheet": minor
"@veltra/desktop": minor
---

升级 `infinitable` peer 依赖至 `^0.4.0` 并适配 0.4 接口：`@veltra/sheet` 与 `@veltra/desktop`（`UFileViewer` 表格预览）同步切换至 `infinitable/sheet/io` 导入导出子路径、`SheetRange` / `SheetCellStyle` / `SheetCellStylePatch` / `SheetSelectionState` 类型名及 `SheetGrid.destroy()`。

```ts
// 旧
import { importXlsx, type CellRange } from 'infinitable/sheet'

// 新
import type { SheetRange } from 'infinitable/sheet'
import { importXlsx } from 'infinitable/sheet/io'
```
