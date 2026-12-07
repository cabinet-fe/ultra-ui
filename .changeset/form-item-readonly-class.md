---
'@veltra/desktop': patch
'@veltra/mobile': patch
---

`UFormItem` 根节点新增 `is-readonly` 状态类，表单项级的只读视觉从 `.u-form.is-readonly` 下沉到 `.u-form-item.is-readonly`（移动端为 `.um-form-item.is-readonly`）：桌面端的 label 次级色与值的浅色圆角条、移动端的 label 次级色，都只在表单项自身只读时生效。

由此支持「整表只读、局部字段可编辑」：`UForm` 保持 `readonly`，只给可编辑的字段传 `:readonly="false"`，该字段不再被套上只读灰条与次级 label。表单级的 `.u-form.is-readonly` 只保留只读行距。

迁移：若曾用 `.u-form.is-readonly .u-form-item__content` 一类选择器定制只读表单项，请改为 `.u-form-item.is-readonly` 下的选择器。
