---
'@veltra/mobile': patch
---

修复 `UForm` 只读时，`UCheckboxGroup` 显式传 `readonly=false` 无法解锁内部复选框。

此前 `UCheckboxGroup` 自身能识别 `readonly=false`，但内部的 `UCheckbox` 越级继承了 `UForm` 的 `readonly`，点击被拦截、勾选不上。现在内部复选框以 `UCheckboxGroup` 自身的只读状态为准。
