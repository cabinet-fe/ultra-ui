---
'@veltra/mobile': patch
---

`UFormItem` 根节点新增 `is-readonly` 状态类，只读时的 label 次级色从 `.um-form.is-readonly` 下沉到 `.um-form-item.is-readonly`，只在表单项自身只读时生效。

由此支持「整表只读、局部字段可编辑」：`UForm` 保持 `readonly`，只给可编辑的字段传 `:readonly="false"`，该字段的 label 恢复主文字色并保留行内错误提示位。
