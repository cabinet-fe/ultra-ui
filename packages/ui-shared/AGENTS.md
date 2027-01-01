# AGENTS.md — @veltra/ui-shared

`@veltra/desktop` 与 `@veltra/mobile` 共用的**组件实现内部逻辑**私有包。`private` 不发版，由两端以 `devDependencies`（`workspace:*`）+ `pack.deps.alwaysBundle` 打包进各自产物，宿主无需安装。

## 边界

- 只放两端共用、仅服务组件实现的状态、派生、操作、辅助算法与内部类型；公共能力继续由 `@veltra/utils` / `@veltra/compositions` 提供，禁止把现有公共 API 搬进来或从本包重导出。
- 禁止依赖 `@veltra/desktop` / `@veltra/mobile` 的组件或类型，禁止两端互引；跨包使用本包一律走包名 `@veltra/ui-shared`，禁止直引 `src`。
- 模板、BEM、样式、插槽、图标、交互入口、提交策略、移动滚动锁与手势留在各端；本包不导出样式或主题。
- 共享函数用最小结构类型、响应式 props、ref/getter 与必要回调；不写 `isMobile` 分支、空转发层或为相似代码硬凑的通用框架。默认值、事件顺序、v-model、expose 与公开类型由消费组件保持原样。

## 结构

- 按功能就近存放，例如 `src/select/use-select-options.ts`、同目录 `__test__/`。
- 只从 `src/index.ts` 具名导出两端确实使用的符号；不为单个函数另建子路径入口。
- 仅声明真实使用的依赖（`package.json` 的 peerDependencies）；新增能力先确认能否复用内部库。
- 两端开发态经 `veltra-dev` 条件解析到 `src`；发布构建把本包产物落到各自的 `dist/ui-shared/**`，由组件相对路径引用。

## 验证

```bash
bunx vp test run packages/ui-shared
cd packages/ui-shared && bunx vp pack
bun run build    # 两端打包链路（alwaysBundle）需一并确认
```
