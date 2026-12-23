# @veltra/compositions

## 2.9.0

### Patch Changes

- 70f26e3: 升级 `@cat-kit/core` 与 `@cat-kit/fe` peer 依赖范围至 `^1.3.0`。
- 70f26e3: 修复 `useCssTransition` 在 CSS 过渡时长为空串或非法值时返回 `NaN` 的问题，现统一回退为 `0`。

## 2.8.6

### Patch Changes

- f037203: 修复 `usePop` 浮层箭头首次定位失真、翻转方向后残留旧偏移及贴近圆角溢出的问题；修复 `UTip` 复用或翻转时方向状态未同步的问题，优化浅色与暗色模式气泡阴影并避免箭头拦截指针事件。

## 2.8.5

No changes in this release.

## 2.8.4

No changes in this release.

## 2.8.3

No changes in this release.

## 2.8.2

### Patch Changes

- f8077db: 修复 `UKanban` 跨列拖拽时卡片重复与视图冻结异常。

## 2.8.1

No changes in this release.

## 2.8.0

No changes in this release.

## 2.7.2

No changes in this release.

## 2.7.1

### Patch Changes

- 4a0bf59: 修复 `usePop` 箭头定位重复扣减 `arrowRadius` 导致 `UTip` 三角箭头与气泡错位：直接使用 `@floating-ui/dom` 返回的箭头偏移，`alignment="start"` / `"end"` 时箭头不再探出面板。

## 2.7.0

No changes in this release.

## 2.6.6

### Patch Changes

- 33ab23b: 修复 UKanban 的两个拖拽缺陷：
  
  - `change` 改为在一次拖拽真正结束后才触发，只触发一次。此前 `onSort` / `onTransfer` 在 dragover 阶段就会通知，消费者照文档「拖完落库」接入时会在拖拽中途回填 `columns`，松手后拖拽库仍写入旧对象，同一张卡片按 `cardKey` 渲染两份。**行为变更**：依赖「指针进入目标列即触发」的下游需改用 `update:columns`，或将落库逻辑放到拖拽结束后。
  - 虚拟滚动下列在拖拽期间被外部整体替换（WS 推送 / 轮询刷新）不再整列消失：冻结窗口改为按 `cardKey` 重新绑定到新列表的等价卡片，此前按对象引用过滤会让源列渲染成空且松手后也无法恢复。
  
  `@veltra/compositions` 补充重导出 `@formkit/drag-and-drop` 的 `state` 与 `isDragState`，供需要监听全局拖拽生命周期的组件使用。

## 2.6.5

No changes in this release.

## 2.6.4

No changes in this release.

## 2.6.3

No changes in this release.

## 2.6.2

No changes in this release.

## 2.6.1

No changes in this release.

## 2.6.0

No changes in this release.

## 2.5.0

### Patch Changes

- 661d418: `useDnD` 默认隐藏拖拽占位元素（无需额外配置），并同步清理 `UKanban` 中冗余的占位样式配置。

## 2.4.0

No changes in this release.

## 2.3.0

No changes in this release.

## 2.2.0

No changes in this release.

## 2.1.0

No changes in this release.

## 2.0.1

No changes in this release.

## 2.0.0

2026-05-08 的历史发布，版本号已被该次发布占用；该版本内容对应仓库早期状态，与 2.0.x 当前内容不一致，请使用 2.0.1 及以上版本。

## 1.16.1

No changes in this release.

## 1.16.0

No changes in this release.

## 1.15.8

No changes in this release.

## 1.15.7

No changes in this release.

## 1.15.6

No changes in this release.

## 1.15.5

No changes in this release.

## 1.15.4

No changes in this release.

## 1.15.3

No changes in this release.

## 1.15.2

No changes in this release.

## 1.15.1

No changes in this release.

## 1.15.0

No changes in this release.

## 1.14.1

No changes in this release.

## 1.14.0

No changes in this release.

## 1.13.3

No changes in this release.

## 1.13.2

No changes in this release.

## 1.13.1

No changes in this release.

## 1.13.0

No changes in this release.

## 1.12.1

No changes in this release.

## 1.12.0

No changes in this release.

## 1.11.0

### Minor Changes

- d32074a: useConfig 新增全局 ai 配置键

## 1.10.0

No changes in this release.

## 1.9.2

No changes in this release.

## 1.9.1

No changes in this release.

## 1.9.0

No changes in this release.

## 1.8.5

No changes in this release.

## 1.8.4

No changes in this release.

## 1.8.3

No changes in this release.

## 1.8.2

### Patch Changes

- 60e6cba: - 修复浮层（UDropdown / UTip 等）向上弹出时内容高度变化不再紧贴触发器的问题：usePop 监听浮层内容尺寸变化自动重新定位，select 搜索过滤后面板变矮仍保持贴住触发器

## 1.8.1

No changes in this release.

## 1.8.0

No changes in this release.

## 1.7.19

No changes in this release.

## 1.7.18

No changes in this release.

## 1.7.17

No changes in this release.

## 1.7.16

No changes in this release.

## 1.7.15

No changes in this release.

## 1.7.14

No changes in this release.

## 1.7.13

No changes in this release.

## 1.7.12

No changes in this release.

## 1.7.11

No changes in this release.

## 1.7.10

No changes in this release.

## 1.7.9

No changes in this release.

## 1.7.8

## 1.7.7

## 1.7.6

## 1.7.5

## 1.7.4

## 1.7.3

### Patch Changes

- 5548294: 适配 `@cat-kit/core` 1.2：用 `copy()` 替代已移除的 `o().copy()`，peer 最低版本提升至 1.2.1。

## 1.7.2

## 1.7.1

## 1.7.0

## 1.6.6

## 1.6.5

## 1.6.4

## 1.6.3

## 1.6.2

## 1.6.1

## 1.6.0

## 1.5.0

## 1.4.0

### Patch Changes

- @veltra/utils@1.4.0

## 1.3.10

### Patch Changes

- @veltra/utils@1.3.10

## 1.3.9

### Patch Changes

- b7fe083: useDnD 易用性增强：排序/跨容器转移结果自动写回数据，无需手动 `onSort` splice。`values` 新增支持响应式数组（原地 splice 写回，非响应式纯数组由内部副本持有并同步原数组）、getter / 只读 computed；新增 `filter` 选项支持只对数据的可见子集排序并自动合并回原数组（未命中项保持相对顺序）；新增 `parent` 选项支持动态容器（元素出现/替换/移除时自动初始化/重建/销毁）；新增 `onReorder` 回调用于只读数据源写回。

  新增 `ancientLightTheme` 古风主题 preset。

  - @veltra/utils@1.3.9

## 1.3.8

### Patch Changes

- @veltra/utils@1.3.8

## 1.3.7

### Patch Changes

- @veltra/utils@1.3.7

## 1.3.6

### Patch Changes

- @veltra/utils@1.3.6

## 1.3.5

### Patch Changes

- @veltra/utils@1.3.5

## 1.3.4

### Patch Changes

- b9e0bd1: 新增 useDnD 拖拽排序组合式函数，并重导出 @formkit/drag-and-drop 生态 API
  - @veltra/utils@1.3.4

## 1.3.3

### Patch Changes

- @veltra/utils@1.3.3

## 1.3.2

### Patch Changes

- @veltra/utils@1.3.2

## 1.3.1

### Patch Changes

- @veltra/utils@1.3.1

## 1.3.0

### Patch Changes

- @veltra/utils@1.3.0

## 1.2.34

### Patch Changes

- @veltra/utils@1.2.34

## 1.2.33

### Patch Changes

- @veltra/utils@1.2.33

## 1.2.32

### Patch Changes

- @veltra/utils@1.2.32

## 1.2.31

### Patch Changes

- @veltra/utils@1.2.31

## 1.2.30

### Patch Changes

- @veltra/utils@1.2.30

## 1.2.29

### Patch Changes

- @veltra/utils@1.2.29

## 1.2.28

### Patch Changes

- @veltra/utils@1.2.28

## 1.2.27

### Patch Changes

- @veltra/utils@1.2.27

## 1.2.26

### Patch Changes

- @veltra/utils@1.2.26

## 1.2.25

### Patch Changes

- Updated dependencies [e6a0721]
  - @veltra/utils@1.2.25

## 1.2.24

### Patch Changes

- @veltra/utils@1.2.24

## 1.2.23

### Patch Changes

- @veltra/utils@1.2.23

## 1.2.22

### Patch Changes

- @veltra/utils@1.2.22

## 1.2.21

### Patch Changes

- @veltra/utils@1.2.21

## 1.2.20

### Patch Changes

- @veltra/utils@1.2.20

## 1.2.19

### Patch Changes

- @veltra/utils@1.2.19

## 1.2.18

### Patch Changes

- @veltra/utils@1.2.18

## 1.2.17

### Patch Changes

- @veltra/utils@1.2.17

## 1.2.16

### Patch Changes

- @veltra/utils@1.2.16

## 1.2.15

### Patch Changes

- @veltra/utils@1.2.15

## 1.2.14

### Patch Changes

- @veltra/utils@1.2.14

## 1.2.13

### Patch Changes

- @veltra/utils@1.2.13

## 1.2.12

### Patch Changes

- @veltra/utils@1.2.12

## 1.2.11

### Patch Changes

- @veltra/utils@1.2.11

## 1.2.10

### Patch Changes

- @veltra/utils@1.2.10

## 1.2.9

### Patch Changes

- @veltra/utils@1.2.9

## 1.2.8

### Patch Changes

- @veltra/utils@1.2.8

## 1.2.7

### Patch Changes

- @veltra/utils@1.2.7

## 1.2.6

### Patch Changes

- @veltra/utils@1.2.6

## 1.2.5

### Patch Changes

- @veltra/utils@1.2.5

## 1.2.4

### Patch Changes

- @veltra/utils@1.2.4

## 1.2.3

### Patch Changes

- @veltra/utils@1.2.3

## 1.2.2

### Patch Changes

- @veltra/utils@1.2.2

## 1.2.1

### Patch Changes

- Updated dependencies [acadad3]
  - @veltra/utils@1.2.1

## 1.2.0

### Patch Changes

- Updated dependencies [a9b9eff]
  - @veltra/utils@1.2.0

## 1.1.36

### Patch Changes

- @veltra/utils@1.1.36

## 1.1.35

### Patch Changes

- @veltra/utils@1.1.35

## 1.1.34

### Patch Changes

- @veltra/utils@1.1.34

## 1.1.33

### Patch Changes

- @veltra/utils@1.1.33

## 1.1.32

### Patch Changes

- @veltra/utils@1.1.32

## 1.1.31

### Patch Changes

- @veltra/utils@1.1.31

## 1.1.30

### Patch Changes

- @veltra/utils@1.1.30

## 1.1.29

### Patch Changes

- @veltra/utils@1.1.29

## 1.1.28

### Patch Changes

- @veltra/utils@1.1.28

## 1.1.27

### Patch Changes

- @veltra/utils@1.1.27

## 1.1.26

### Patch Changes

- @veltra/utils@1.1.26

## 1.1.25

### Patch Changes

- @veltra/utils@1.1.25

## 1.1.24

### Patch Changes

- @veltra/utils@1.1.24

## 1.1.23

### Patch Changes

- @veltra/utils@1.1.23

## 1.1.22

### Patch Changes

- @veltra/utils@1.1.22

## 1.1.21

### Patch Changes

- @veltra/utils@1.1.21

## 1.1.20

### Patch Changes

- @veltra/utils@1.1.20

## 1.1.19

### Patch Changes

- @veltra/utils@1.1.19

## 1.1.18

### Patch Changes

- 503ad2b: 重构条件编辑器数据模型与求值机制；@cat-kit/\* 依赖结构调整为 peerDependencies；各类构建配置与类型修复
- Updated dependencies [503ad2b]
  - @veltra/utils@1.1.18

## 1.1.17

### Patch Changes

- @veltra/utils@1.1.17

## 1.1.16

### Patch Changes

- @veltra/utils@1.1.16

## 1.1.15

### Patch Changes

- @veltra/utils@1.1.15

## 1.1.14

### Patch Changes

- @veltra/utils@1.1.14

## 1.1.13

### Patch Changes

- @veltra/utils@1.1.13

## 1.1.12

### Patch Changes

- @veltra/utils@1.1.12

## 1.1.11

### Patch Changes

- @veltra/utils@1.1.11

## 1.1.10

### Patch Changes

- @veltra/utils@1.1.10

## 1.1.9

### Patch Changes

- ca68f74: chore: republish all packages since 1.1.8 was not published
- Updated dependencies [ca68f74]
  - @veltra/utils@1.1.9

## 1.1.8

### Patch Changes

- @veltra/utils@1.1.8

## 1.1.7

### Patch Changes

- @veltra/utils@1.1.7

## 1.1.6

### Patch Changes

- @veltra/utils@1.1.6

## 1.1.5

### Patch Changes

- 14c03c0: fix(desktop): 重构 action、batch-edit 组件逻辑与样式，简化 table 固定列实现，更新 form-item 与 dialog/drawer 样式
  - @veltra/utils@1.1.5

## 1.1.4

### Patch Changes

- @veltra/utils@1.1.4

## 1.1.3

### Patch Changes

- Updated dependencies
  - @veltra/utils@1.1.3

## 1.1.2

### Patch Changes

- ef0ef2d: Refine shared expand transitions and related component/theme behavior.
- Updated dependencies [ef0ef2d]
  - @veltra/utils@1.1.2

## 1.1.1

### Patch Changes

- @veltra/utils@1.1.1

## 1.1.0

### Patch Changes

- @veltra/utils@1.1.0

## 1.0.15

### Patch Changes

- @veltra/utils@1.0.15

## 1.0.14

### Patch Changes

- 3da006a: - desktop: 重写 expression-editor，移除 lexical 依赖；batch-edit 合并精简实现
  - desktop: action / cascade / code-editor / dialog / layout / number-input / table / tree 体验与样式细节优化
  - icons: 新增 dot 图标
  - styles: 调整 spring 动效曲线
  - compositions: 精简 use-drag 内部实现
  - @veltra/utils@1.0.14

## 1.0.13

### Patch Changes

- @veltra/utils@1.0.13

## 1.0.12

### Patch Changes

- @veltra/utils@1.0.12

## 1.0.11

### Patch Changes

- @veltra/utils@1.0.11

## 1.0.10

### Patch Changes

- @veltra/utils@1.0.10

## 1.0.9

### Patch Changes

- 更新 @cat-kit/fe 到 1.1.2 版本
- 81dbe41: 重构 use-lock -> use-user-action, 更加符合直觉
- 组件优化
- Updated dependencies [81dbe41]
- Updated dependencies
  - @veltra/utils@1.0.9

## 1.0.8

### Patch Changes

- f758a81: 修复样式问题
- Updated dependencies [f758a81]
  - @veltra/utils@1.0.8

## 1.0.7

### Patch Changes

- a91e7a8: 新增面包屑组件
- Updated dependencies [a91e7a8]
  - @veltra/utils@1.0.7

## 1.0.6

### Patch Changes

- ab2d8e6: 新增一个 vite 包
- Updated dependencies [ab2d8e6]
  - @veltra/utils@1.0.6

## 1.0.5

### Patch Changes

- @veltra/utils@1.0.5

## 1.0.4

### Patch Changes

- Updated dependencies
  - @veltra/utils@1.0.4

## 1.0.3

### Patch Changes

- Fix published package manifests to strip `exports.development` conditions from npm tarballs during release.
- Updated dependencies
  - @veltra/utils@1.0.3

## 1.0.2

### Patch Changes

- 修复发布流程，确保发布到 npm 的内部包依赖不会保留 `workspace:*`，而是展开为对应版本号。
- Updated dependencies
  - @veltra/utils@1.0.2

## 1.0.1

### Patch Changes

- @veltra/utils@1.0.1
