---
'@veltra/desktop': patch
---

修复 `UGroupInput` 的默认插槽在类型层面推导为空对象、宿主模板写 `#default="{ item }"` 取不到 `item` / `index` 的问题。组件补充 `defineSlots` 声明，作用域类型为 `{ item: GroupItem; index: number }`；运行时行为不变。
