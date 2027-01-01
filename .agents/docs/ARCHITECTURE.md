# 架构

## 业务架构

Ultra UI 是 Vue 3 组件与能力库。主用户是 cabinet-fe 内部业务前端，同时按公开 npm 库维护（作用域 `@veltra/*`）。

核心域：

- 桌面 UI：`@veltra/desktop` 及底层 utils / styles / compositions / directives / icons
- 电子表格：`@veltra/sheet`（USheet）；模型/公式/IO/网格来自 npm 包 `infinitable`（`/sheet` 子路径，IO 在 `/sheet/io` 子路径）
- 版式文档：`@veltra/ofd-core`（零依赖 OFD 解析渲染内核，SVG 页面输出；desktop `u-file-viewer` 的 ofd 预览只做组件壳）
- AI 对话：`@veltra/ai`（UAiChat、useChat 与 `@veltra/ai/chat` 无头入口、可插拔 transport）
- 移动 UI：`@veltra/mobile`（`um-` BEM 前缀，API 与 desktop 同名组件对齐、按 NutUI 移动惯例允许分叉）

对外交付：npm 包。文档站 `ultra-ui-doc` 在本仓库外。`playground` 不发布，但是官方参考实现：组件预览，以及填报单元格存取、DeepSeek AI 代理，宿主可对照接入。

库本身无账号、无服务端状态；业务数据由宿主管。

## 技术架构

发布单元是 `packages/*` 下的可发布 `@veltra/*` 库（`vp pack` → `dist/`）；`ofd-core`、`ui-shared` 为 private 包，不独立发版。宿主安装所需包，peer 由宿主提供（`vue`、`@cat-kit/core`、`@cat-kit/fe`、以及声明为 peer 的其它 `@veltra/*`）。内部 `@veltra/*` peer 直接写具体 semver 范围（如 `^2.0.0`、`^1.5.0`，不用 `workspace:*`）；`@cat-kit/*` / `vue` / `infinitable` 经根 `catalog:` 统一管理；`playground` 与 `desktop` 的 private 依赖 `@veltra/ofd-core`、`desktop` / `mobile` 的 private 依赖 `@veltra/ui-shared` 用 `workspace:*` 链到源码并打包进产物。

进程边界仅存在于本地预览，不是生产服务：

| 进程                              | 端口 | 职责                                                                                                             |
| --------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------- |
| playground 前端（Vite）           | 7788 | 组件/图标/AI/Sheet 演示                                                                                          |
| playground 参考服务（Bun + Hono） | 7799 | 填报单元格存取、AI 建模（`/ai-db`，SQLite 持久化）与 DeepSeek `/ai` 代理（Key 不下发浏览器） |

分层（库内）：

- 无框架核心：`utils`（无 Vue 组件）、`ofd-core`（零依赖 OFD 解析渲染）
- Vue 能力：compositions（公共组合式能力）、ui-shared（两端组件实现共用的私有逻辑，打包进 desktop/mobile）、directives、desktop/mobile/ai/sheet/icons 组件
- 渲染适配：`infinitable/sheet`（npm 统一入口包 `infinitable` 的 ListTable 引擎 + sheet 模型层，自包含不携带 hucre 运行时依赖）；desktop 的 Excel 预览经动态 import 按需分包
- 构建辅助：已无组件 resolver 插件。样式随组件模块自身按需加载，仓库根 `bun run style:check` 校验 `<name>/style.ts` 与 `*.vue` 的 `import './style'` 约定。
- 主题：`@veltra/styles` 的 SCSS token + `@veltra/styles/theme`（运行时依赖 compositions 的 `useConfig`；compositions 不得 re-export theme）

CI：`.github/workflows/release.yml`（手动触发或 dev 分支公开发版：跳过本地发版提交 → 清掉 `publishConfig.registry` 私有源 → 解析发布范围（与 `changeset publish` 同源）→ 只构建待发布包及其内部依赖闭包 → 全仓 lint + 待发布包 test → normalize manifest → 校验待发布包 tarball → changesets publish → GitHub Release）。本地发版由 `bun run release` 直接完成构建、打包校验、提交推送、发布私有源与打 tag。

### 技术栈

来源：根 `package.json`、`vite.config.ts`、各包 `package.json` / AGENTS.md。

| 层                      | 选型                                                                                           | 备注                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 语言 / runtime          | TypeScript ^7.1（含 `@vue/content-mapper` + `tsrs`）、Bun（packageManager bun@1.4）            | 库代码 ESM；Vue 构建经 `scripts/sfc-ts-resolver.ts` 适配 `compiler-sfc` |
| 框架                    | Vue 3.5+（Composition API + `<script setup>`）                                                 | peer；playground 另用 vue-router                                  |
| 样式                    | SCSS（sass-embedded）+ BEM + CSS 变量                                                          | `@use 'pkg:@veltra/styles/...'`，构建需 `NodePackageImporter`     |
| 表格渲染 / IO           | `infinitable`（npm 统一入口：`/sheet` 子路径 + `/sheet/io` 导入导出 + 主入口公式 API，自包含） | sheet / desktop / playground 直连                                 |
| 富文本 / PDF / Markdown | Lexical、pdfjs-dist（desktop）；smooth-mark（ai）                                              | 见各包 dependencies                                               |
| 版式文档 OFD            | 自研 `@veltra/ofd-core`（DecompressionStream + DOMParser，零依赖）                             | desktop file-viewer 组件壳调用                                    |
| 构建 / 包管理           | Vite+（`vp`）、workspaces `packages/*` + `playground`                                          | 根 `vite.config.ts` 只管 test/lint/fmt/run/staged；库 pack 在包内 |
| 测试                    | Vitest（`vp test`）、happy-dom                                                                 | 根 test.projects 列出参与包                                       |
| 校验 / 格式化           | Oxlint + tsgolint + Oxfmt                                                                      | `vp lint` 含 typeCheck；`vp fmt`                                  |
| 发布                    | @changesets/cli、本地发版到私有源、公开发版 access public                                      | 见 `DEV-STANDARDS.md`「版本与发布」；ignore `playground`          |
| 关键 peer               | `@cat-kit/core`、`@cat-kit/fe`、`@veltra/icons`、vue                                           | 宿主安装；内部 `@veltra/*` peer 写具体 semver 范围（如 `^2.0.0`） |
