# 开发规范

包内细节以各包 `AGENTS.md` 为准（desktop / sheet / ai 等），本文件只写仓库级约定。

## 命名

| 对象   | 规则                          | 示例                                              |
| ------ | ----------------------------- | ------------------------------------------------- |
| 组件   | `U` + PascalCase              | `UButton`、`USelect`                              |
| CSS 类 | `u-` + BEM                    | `u-button`、`u-button__icon`                      |
| 指令   | `v` + camelCase               | `vRipple`、`vClickOutside`                        |
| 目录   | kebab-case                    | `date-picker`、`number-input`                     |
| 类型   | `<Name>Props` / `<Name>Emits` | `ButtonProps`；内部 Exposed 加 `_` 前缀，导出去掉 |

`defineOptions({ name })` 用带 `U` 前缀的组件名（如 `UButton`）。

## 目录与代码结构

- 库代码在 `packages/<pkg>/src/`。组件目录：`src/components/<name>/` 同时有 `index.ts`（导出 `U*`）与 `style.ts`；一级 `*.vue` 的 script 首部 `import './style'`，样式经 sideEffects 随组件按需加载，宿主显式导入组件即可。
- desktop 类型在 `src/types/<name>.ts`，不放组件目录。
- 增删组件无需生成表；仓库根 `bun run style:check` 校验样式跟随约定，并视情况更新 playground 演示。
- 别名（dev）：`@veltra/<pkg>` → `packages/<pkg>/src`（各包 exports 的 `veltra-dev` 条件置于 `import` 之前，由 vite `resolve.conditions` 与其 tsconfig `customConditions` 命中）。
- playground 演示：`playground/src/desktop/<name>/index.vue` 等，导航登记在 `nav-config.ts`。

## 代码风格

- 格式化 / lint：根 `vite.config.ts` 的 `fmt`、`lint`。不要复述规则，改配置即改行为。
- 注释与包内 AGENTS：中文；技术标识保留英文。
- 禁止 `@ts-ignore`、`oxlint-disable` 一类跳过检查的注释。
- TypeScript 6.x，各包 tsconfig 基于 `@cat-kit/tsconfig`。
- `sideEffects`：组件 `style.ts`、指令样式、`@veltra/styles` 的 `.scss` / 副作用入口、`.css`、`.scss`。
- Sass 用 `pkg:@veltra/styles/...`，不要硬编码颜色/阴影；通用暗色走语义 token，单组件局部明暗 fallback 允许使用 `@include m.dark` + `fn.component-var(...)`，仍禁止手写裸 `[data-theme]` 分支。
- macOS clone 后 `core.ignorecase=false`（`scripts/setup-git.ts` / postinstall）。

## 测试

- 单测：包内 `__test__/` 或 `*.test.ts`，Vitest；测试环境默认 node，需要 DOM 的文件在文件头加 `// @vitest-environment happy-dom`（sheet 的 SheetGrid 测试挂 canvas mock，node 环境自动跳过）。
- 根 `bun run test`（`vp test`）；单包 `cd packages/<pkg> && vp test`；增量 `bun run test:changed`（`scripts/test-changed.ts` 按 git 改动映射受影响包，根级文件回退全量，纯文档改动跳过）。
- 根 `test.projects`：desktop、mobile、ai、styles、utils、compositions、sheet、ofd-core、ui-shared、playground。未列入的包当前无统一 test 项目。
- 改公开行为或修 bug 应补/更新测试。没有「每个 PR 必须新增用例」的额外门禁。
- 任务收尾：`bun run lint` 全过 + `bun run test:changed` 绿；全量测试与构建留给发版前（`.github/workflows/release.yml`）或本地 `bun run ci:verify`。

## 接口

- 对宿主的契约是各包 `exports`（含 `veltra-dev` → src、`import` → dist）。不要把未导出的类成员方法当公开 API。
- 内部 `@veltra/*` peer 在已发布 manifest 中写具体版本范围（如 `^2.0.0`），**不要改成 `workspace:*`**（changesets 会把范围内升级连锁成 major）。
- 电子表格模型/引擎统一取 npm 包 `infinitable`：模型与 SheetGrid 走 `/sheet` 子路径，公式注册表 API（`registerFormulaFunction` / `listFormulaFunctions` 等）走主入口。

## 版本与发布

- changesets：`vp changeset` / `bun run changeset`。`fixed` 一组同版本——核心 `utils/styles/compositions/directives/desktop`；`sheet` / `ai` / `icons` / `mobile` 独立版本线（`ofd-core` 为 private 不发版）。
- `ignore`：`playground`。
- `___experimentalUnsafeOptions_WILL_CHANGE_IN_PATCH.onlyUpdatePeerDependentsWhenOutOfRange` 已开。
- 发版（默认本地）：`bun run release`（`scripts/release.ts`，dev 分支）→ 构建测试 → 打包校验 → 提交推送 → 发布 `publishConfig.registry` 指定的私有源并打 tag；发版提交正文带 `[local-release]` 标记，`release.yml` 会跳过。公开发布仍走 `bun run release:public`（`scripts/release-public.ts`）→ 推送后由 `.github/workflows/release.yml` 构建 → lint/test → normalize → 校验 tarball → changesets publish → GitHub Release。
- commit：`simple-git-hooks` → `cat-cli verify-commit`，格式 `<type>[(<scope>)][!]: <subject>`。pre-commit：`vp staged`。提交前本地应过 `bun run lint`。
- 若改动触及公共导出/API，宣称完成前须使用 `docs-gen` 技能增量同步 `agent-docs/` 文档，并跑一次 `bun run build` 确认产物可构建。

## 文档长度

`AGENTS.md` 只写**从代码看不出来的东西**：硬约束、契约、坑、禁止项。凡是能从 `package.json`、目录结构、类型定义直接读出的事实（依赖清单、文件树、逐组件描述、验证命令全文），不要抄进文档。

- 单份 `AGENTS.md` 上限 **8 KB / 300 行**，两者任一超标就动手删。
- 超了就按顺序处理：① 删可从代码读出的事实；② 合并同类条目；③ 仍超则把整块能力搬成按需读的 skill reference，`AGENTS.md` 只留一行指针。
- 长段落拆成分条列表可以，但拆完必须比原来短——只拆不删等于没精简。

## 明确禁止

- 手改生成物：`packages/icons` 的 `normal.ts` / `colorful.ts` / `vue/`
- compositions re-export `@veltra/styles/theme`
- 用 lint disable / `@ts-ignore` 绕过检查
- 把规范全文写回根 `AGENTS.md`
