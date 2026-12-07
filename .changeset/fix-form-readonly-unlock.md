---
'@veltra/desktop': patch
'@veltra/mobile': patch
---

修复 `UForm` 只读时，组合控件显式传 `readonly=false` 无法解锁内部子控件。

此前组合控件（`USelect` / `UTreeSelect` / `UDatePicker` / `UTimePicker` / `UCascade` / `UAutoComplete` / `UPalette` / `UCheckboxGroup` / `UMultiSelect` / `UMultiTreeSelect` / `UConditionEditor` / `UCodeEditor`）内部的 `UInput` / `UCheckbox` / `USelect` 拿不到外层解析后的 `readonly`，而是越级继承 `UForm` 的 `readonly`：下拉触发器退化成纯文本点不开，面板内的复选框点不动。现在内部控件一律以组合控件自身的只读状态为准。

两处随之统一的表现：

- `UTree` 没有只读态，节点复选框不再被表单只读拦截，与行点击勾选的行为一致。
- `UConditionEditor` 只读时内部下拉统一保持禁用的控件形态，`UCodeEditor` 只读时语言下拉仍可切换；此前是否退化成纯文本取决于只读来自自身还是表单。
