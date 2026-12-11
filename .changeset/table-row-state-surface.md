---
'@veltra/desktop': patch
'@veltra/mobile': patch
---

表格与组件状态底色改用主题派生值：

- `UTable` 数据区固定使用不透明实底，斑马纹 / 悬停行改用 `--u-bg-color-row-stripe` / `--u-bg-color-row-hover`，固定列与表脚滚动不再透字；斑马纹并入 4-bit 行修饰查找表，树形模式按展平可见行序取奇偶。
- `UCard` 的玻璃嵌套回落交由 `glass-surface` mixin 下发的继承变量处理，`UDialog` / `UDrawer` / `UDropdown` / `UTip` 内的卡片与移动端各层级表现一致。
- `UButton` / `USwitch` 的悬停覆盖层、`USteps` 完成态图标底色改为基于主题色的半透明派生，深色主题不再写死白色叠层。
- 修复 `UContextMenu` 展开项悬停背景回退到未定义变量的情况，改用 `--u-bg-color-option-hover`。
- 内部状态变量统一为 `--<component>-*` 命名，去掉下划线前缀。
