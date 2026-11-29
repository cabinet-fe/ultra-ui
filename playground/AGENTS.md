# AGENTS.md — playground

统一组件与图标预览，调试与演示 Ultra UI。

## 启动

```bash
cd playground
bun run dev        # 参考服务（Bun, 7799：data-entry + /ai + /ai-db）+ 前端（7788）
bun run dev:web    # 仅前端；演示服务需另开 bun run server
bun run server     # 仅参考服务（填报 + DeepSeek 代理 + AI 建模内存库，同一端口）
```

## 示例页写法（硬约束）

演示页同时扮演两个角色：人看的预览、agent 抄的用法示例（`agent-docs/` 的示例以其为准）。因此**示例页的代码本身就是文档**，必须短到能一口气读完。

统一骨架（`src/demo.scss` 全局提供样式，页面不再写 `<style>`）：

```vue
<template>
  <div class="demo">
    <section>
      <h3>用法标题（一句话说清这个例子演示什么）</h3>
      <div class="row">...示例...</div>
      <p class="tip">仅在有坑/非直觉行为时写一行说明</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton } from '@veltra/desktop'
// 数据/状态
</script>
```

- 骨架：`div.demo` > 若干 `section`（`h3` 标题 + 内容）。可用工具类：`row`（横排换行）、`stack`（竖排）、`grid`（自适应网格）、`tip`（整行说明）、`hint`（行内状态回显，如"当前值：x"）。需要特殊布局时优先 `style="..."` 一行内联，不新增 `<style>`。
- `h3` 标题格式固定为 `核心 API · 一句话说明`（用全角间隔号 `·`，不用冒号）。
- 行内状态回显（值 / 计数 / 当前选中项）用 `span.hint`；整行说明用 `p.tip`，不要混用。
- **禁止**写 `<style scoped>`：所有排版由 `demo.scss` 承担。只有需要演示 CSS 定制（如 `:deep` 覆写组件内部）时才允许，且只写必要几行。
- 禁止引入 `CustomCard` / 本地 `custom-card.vue`，禁止自造 `.demo__xxx`、`.xxx-demo` 之类页面级 BEM 类。
- **极简原则**：每个 section 只演示一个概念，示例代码取**最小可运行**形态。禁止为了"展示全部 props"堆砌开关面板、配置工具栏、JSON 预览、事件日志。有坑的默认值用一行注释说明即可。
- JSON 预览只允许出现在「组件的数据形态本身就是 JSON 契约」且示例已无可读替代的场合（如 `condition-editor`），并压成一行 tip 或注释；其余组件一律用一句话描述数据结构。
- 需要静态资源（图片 / PDF / 样本文件）时，`src` 必须写成 `new URL('./samples/x.pdf', import.meta.url)` 这类**字面量**形式：Vite 只能静态分析字面量，写成变量后产物不会 emit 文件，生产构建 404。
- 页面总量：一般组件 ≤ 60 行（template + script），复杂组件（表格 / 表单 / 富文本 / 拖拽 / AI 组合件）≤ 150 行。超了就砍示例数，不砍可读性。
- 数据内联：选项、表格行等直接写在 script 顶部（5~10 条足够），不抽 `.ts` 数据文件（现有 `data.ts` / `area.ts` 保留）。
- 命名：桌面端组件用 `u-button` 等 kebab 标签，移动端用 `UButton` 等 PascalCase 标签（现有约定，保持一致）。
- 覆盖优先级：**核心 API 与典型组合 > 边界状态**。每个组件至少展示：基础用法、2~3 个关键 props/形态、一个有坑的典型场景（禁用 / loading / 空态 / 受控 etc）。
- 移动端页额外要求：不写 `@veltra/mobile/components/*/style` 手动样式导入（组件已 `import './style'` 按需加载），保持 import 只有组件本身。
- 例外页：`src/desktop/showcase` 是场景组合展示（`scenes/*.vue`），不是组件用法示例，不套本规范；其 `index.vue` 只保留场景切换壳。

## 导航

- 侧栏使用 `UDualNav`：左轨 Icons / Desktop / Mobile / AI Chat / Sheet；Icons 右栏为「图标库 / 图标组合」；Desktop 右栏为「分类 → 组件」两级导航；Mobile 右栏为组件演示一级列表；AI Chat 右栏为「AI 对话 / AI 数据库建模」；Sheet 右栏为「基础演示 / 大数据量演示 / 在线填报」
- 导航数据集中在 `src/nav-config.ts`（`demoMeta`、`buildPlaygroundMenus()`）
- 新增 Desktop 演示页：在 `src/desktop/<component-name>/index.vue` 创建文件，并在 `src/nav-config.ts` 补充 `demoMeta`
- AI Chat（`@veltra/ai`）与 Sheet（`@veltra/sheet`）为独立顶层入口，不挂在 Desktop 分类下

## 路由

- `src/desktop/<component-name>/index.vue` → `/desktop/<component-name>/index`
- `src/mobile/<name>/index.vue` → `/mobile/<name>/index`（42 个 mobile 示例页；路由 name 为 `mobile-<name>`，与 desktop 同名目录不冲突）
- `src/icons/index.vue` → `/icons/index`
- `src/icons/combo/index.vue` → `/icons/combo/index`
- `src/ai-chat/index.vue` → `/ai-chat/index`
- `src/ai-db-modeling/index.vue` → `/ai-db-modeling/index`（AI 数据库建模会话页：模糊需求经内置 askQuestion 追问（单选/多选）后建表落关系，10 个 ChatTool 走 `/ai-db-api` 内存库——建表 / 更新表带可选 `module` 中文业务模块，删表需确认；查询结果由 AI 在回复里以 markdown 表格 / 文字告知，统计分析结果（renderStats）在右侧面板打开统计报告（面板标题取 summary，生成中 / 失败态分流，面板内导出 PNG/PDF：内容区带边距、PDF 为 A4 版式带页边距、原生可选文字 + 图表位图混排、元素级分页），卡片「查看面板」入口可切回历史调用；页面为单一会话视图，`renderErDiagram` 纯渲染工具在右侧面板打开可交互 ER 图（完整 erd-editor，可拖拽 / 缩放 / 模块 chip 过滤），卡片「查看面板」入口可再次打开）
- `src/sheet/index.vue` → `/sheet/index`
- `src/sheet-big-data/index.vue` → `/sheet-big-data/index`（大数据量演示 + 性能基线）
- `src/sheet-data-entry/index.vue` → `/sheet-data-entry/index`（在线填报：单元格级只读 + 按单元格持久化演示）

由 `import.meta.glob` 分别扫描 `desktop`、`mobile`、`icons`、`ai-chat` 与 `sheet` 目录自动生成；
`src/sheet-big-data/index.vue`、`src/sheet-data-entry/index.vue`、`src/ai-db-modeling/index.vue` 等因 glob 首段为字面段（`./sheet/**` 不匹配 `sheet-big-data`、`./ai-chat/**` 不匹配 `ai-db-modeling`），
需在 `src/router.ts` 显式 `import.meta.glob` 并入 modules
（key 由顶层 `src/<name>/index.vue` 正则提取）。默认重定向 `/` → `/desktop/button/index`。

## Vite 要点

- SCSS：`NodePackageImporter`（仓库根）解析 `pkg:@veltra/styles/...`
- `VeltraUIResolver`（`@veltra/vite`）：desktop / ai / sheet 的 `U*` 组件 + 对应 `style.ts`
- `@veltra/vite` 为本 playground 的 devDependency
- vue 插件 `isCustomElement` 标记 `erd-editor`（`src/ai-db-modeling/er-view.vue` 运行时注册的自定义元素，经 `er-panel.vue` 渲染在 UAiChat 右侧面板）
- `optimizeDeps` 纳入 `@dineug/erd-editor > elkjs/lib/elk.bundled.js`（erd-editor 自动布局 worker 引 elk 预打包产物，dev 不预打包则 Flow / tree 自动布局失败）
- `server/`：参考服务（填报存取 + DeepSeek `/ai` 代理 + `/ai-db` AI 建模内存库，默认 7799）由 `bun run dev` 并行拉起；`vp build` 不依赖该服务

## 参考服务

`server/` 为 playground 本地参考服务（dev-only，不进发布产物）：

- **在线填报端点**（`src/sheet-data-entry` 演示页使用）：`GET /data-entry/forms/:formId/cells` 读取、`PUT /data-entry/forms/:formId/cells` 批量 upsert（空值删除），SQLite 表 `data_entry_cells` 按 `(form_id, sheet_key, row_index, col_index)` 主键稀疏存储多 sheet 填报数据（`server/data-entry.ts`）
- **AI 数据库建模端点**（`server/ai-db.ts`）：内存数据库（表（含可选 `module` 中文业务模块，trim 后 1~64 字符）/列定义/1-1·1-n·n-n 关系/行数据，进程重启即空），9 个端点挂 `/ai-db`——`GET/POST /ai-db/tables`、`PUT/DELETE /ai-db/tables/:name`（PUT 改名级联更新关系引用，DELETE 连带行数据与关系）、`POST/GET /ai-db/tables/:name/rows`（GET 支持 `?filter={"列":值}` 受控等值过滤，响应含 `display` 展示投影）、`POST /ai-db/stats`（过滤 + groupBy 分组 + count/sum/avg/min/max 聚合，返回分组序列、明细行与 `display` 展示投影——展示列用 comment 中文标题、主键列剔除、外键解析为关联名称、维度/聚合中文标签）、`GET/PUT /ai-db/relationships`（全量覆盖，两端表列引用必须已存在）；形状/引用非法回 400（错误结构同 `errors.ts` 的 `ConnectorError`），路径资源不存在回 404；前端经 vite proxy `/ai-db-api` 访问（rewrite 到 `/ai-db`，前缀与 SPA 路由 `/ai-db-modeling` 区分）；单测见 `server/ai-db.test.ts`（`vp test` 经 `test.include` 覆盖 `server/**/*.test.ts`）
- `bun run dev` 并行启动本服务（默认 7799，含 `/ai`）与前端；亦可 `bun run server` 单独启动（`REPORT_SERVER_PORT` 覆盖）
- 前端经 vite proxy `/report-api` 访问填报端点
- 详见 `server/README.md`

## DeepSeek AI 代理

`server/deepseek.ts` 挂在参考服务的 `/ai`，与填报端点同端口：

- API Key 从 `playground/.env` 的 `DEEPSEEK_API_KEY` 读取（兼容回退 `VITE_DEEPSEEK_KEY`），不下发浏览器
- `POST /ai/chat/completions`：OpenAI 兼容请求转发到 `https://api.deepseek.com/chat/completions`，SSE 中 `content` / `reasoning_content` / `tool_calls` 原样透传
- `GET /ai/models`：返回前端选择器模型 `deepseek-v4-flash` / `deepseek-v4-pro`（含低 / 中 / 高推理等级与默认等级）
- 前端 `src/ai-chat/index.vue` 同一页可切换两种 transport：客户端驱动用 `createOpenAITransport({ providers })` 接入 `/ai/chat/completions`（两个模型均配置 `reasoningLevels`，默认 transport 将选中等级写入 `reasoning_effort`）；服务端驱动用 `createServerTransport` + `src/ai-chat/fake-session.ts` 页内 fake adapter，**不请求 DSH 或任意真实 session HTTP/WS**。切回客户端后仍走本代理，天气/面板等客户端工具演示保留。
- vite proxy 使用正则 `^/ai(?:/|$)` → 参考服务，只代理 `/ai` 与 `/ai/*`，避免前缀匹配把 `/ai-chat` 页面路由也代理走
- 上游地址 / 模型映射可经 `DEEPSEEK_BASE_URL` / `DEEPSEEK_V4_FLASH_MODEL` / `DEEPSEEK_V4_PRO_MODEL` 覆盖

## 结构

```
src/main.ts            # normalize + demo.scss + router
src/demo.scss          # 示例页统一骨架（.demo/section）与 row / stack / grid / tip / hint 工具类
src/App.vue            # 应用壳：双栏导航 + 主题/尺寸设置 + 路由出口（mobile 页套 device-frame）
src/router.ts
src/nav-config.ts      # 导航分类与中英文元数据（含导航搜索匹配逻辑）
src/nav-search.vue     # 顶栏导航搜索触发器（⌘K）
src/nav-search-panel.vue # 导航搜索结果面板
src/device-frame.vue   # mobile 演示页手机设备外壳
vite.config.ts
src/desktop/<name>/index.vue
src/mobile/<name>/index.vue   # @veltra/mobile 组件演示（42 个示例页）
src/icons/index.vue           # 图标库预览
src/icons/combo/index.vue     # 图标组合预览
src/ai-chat/index.vue         # @veltra/ai 对话组件预览：同一页切换客户端驱动（OpenAI + Open-Meteo 天气终结工具 weather-card.vue + 右侧面板 admin-panel.vue + 待发送队列）与服务端驱动（createServerTransport + fake-session.ts 页内 fake adapter，演示未知工具卡 / 提问 / 审批横幅 / 作业条，不接真实 DSH）
src/ai-chat/fake-session.ts   # 页内 ChatSessionAdapter，不发真实 session HTTP/WS
src/ai-db-modeling/           # AI 数据库建模演示（UAiChat 客户端驱动：index.vue 单一会话页（systemPrompt 建模引导 + 欢迎语，transport 走 /ai DeepSeek 代理，ER 图经会话工具卡片 + 右侧面板访问），api.ts /ai-db-api REST 封装（9 端点契约类型 + 错误透出），tools.ts 10 个 ChatTool（获取/写入/更新/删除表（needsConfirm，表定义带可选 module 中文业务模块）、写入/查询数据（查询结果只作 AI 中间数据，不渲染结果表卡片，答案由 AI 在回复里给 markdown 表格 / 文字）、renderStats 统计报告（右侧面板工具，面板标题取 summary 入参）、获取/更新实体关系、renderErDiagram 纯渲染面板工具（execute 仅本地校验 summary，不发请求）），stats-report.vue 统计报告面板渲染体（按 toolCall 状态分流：入参流式生成中 / 校验失败 / 内容态；中文摘要 + Chart.js bar/line/pie，第二系列起挂副轴；绝对定位铺满面板体、内部滚动 + 底部常驻导出入口 PNG/PDF：PNG 走 html-to-image 整页截图、导出期间图表位图提升采样密度；PDF 走 stats-pdf-export.ts 的 pdf-lib 原生文字 + 图表 JPEG 位图混排链路（A4 版式带页边距、元素级分页、CJK 字体按用字子集化嵌入，html-to-image / pdf-lib / pdf-fontkit 均仅导出点击时动态 import，字体运行时 fetch public/fonts/）），stats-pdf-layout.ts PDF 排版纯函数（token 化中英折行 + 元素级分页计划，stats-pdf-layout.test.ts 单测），er-panel.vue renderErDiagram 的右侧面板渲染组件（按 toolCall 状态分流后复用 ER 画布），er-view.vue ER 画布（模块 chip 过滤 + 完整 erd-editor，动态 import @dineug/erd-editor/erd-editor.js，挂载时拉最新库内数据），erd-document.ts 表+关系 → erd-editor v3 storage 文档转换（按模块分区块 + 区块内网格初始布局），erd-document.test.ts 转换单测）
src/sheet/index.vue           # @veltra/sheet 电子表格预览（数据结构观察区 JSON 区块懒渲染 + 超 1 万行截断：避免 65 万 span 的整页布局/绘制秒级卡顿；完整数据走复制/放大，不受截断影响）
src/sheet-big-data/index.vue  # @veltra/sheet 大数据量演示（Phase 6：10 万行写入/渲染/查找/导出 + 样式池去重）
src/sheet-data-entry/index.vue # 在线填报演示（年度预算：多 sheet 走内置标签栏；明细表为「编制项目 × 部门金额」矩阵 + 行列合计公式，汇总页跨表公式联动；提交前校验标红定位 + 提交后整表锁定；单元格级只读 setRangeReadonly/setCellReadonly；按「sheet+格」防抖保存到 /report-api/data-entry）
```

## 浏览器调试

改 UI 后优先用浏览器工具验证；若 dev server 已在跑，先探测 7788 再决定是否启动。

## 依赖

- **dependencies**：`@cat-kit/core`、`@cat-kit/fe`、`@dineug/erd-editor`（ER 图交互编辑器，erd-editor.js 子路径动态 import）、`chart.js`（统计卡片图表）、`html-to-image`（统计报告导出 PNG，动态 import）、`infinitable`、`pdf-lib` + `pdf-fontkit`（统计报告导出 PDF 矢量文字 + 图表 JPEG 位图混排，动态 import；Noto Sans SC Regular OTF（OFL）入 `public/fonts/` 运行时 fetch）、`@veltra/ai`、`@veltra/compositions`、`@veltra/desktop`、`@veltra/directives`、`@veltra/icons`、`@veltra/mobile`、`@veltra/sheet`、`@veltra/styles`、`@veltra/utils`、`vue`、`vue-router`
- **devDependencies**：`@veltra/vite`；参考服务：`hono`、`@hono/node-server`

## 验证

```bash
# 仓库根
bun run lint
bun run build

# 本 playground
cd playground && vp dev      # 交互验证
cd playground && vp build    # 生产构建
```

## 大数据量演示页（Phase 6）

`src/sheet-big-data/index.vue`（nav-config `sheet-big-data`，Sheet 顶层菜单「大数据量演示」）：

- 规模 1 万 / 5 万 / 10 万行 × 12 列 + seed（默认 42）；mulberry32 seeded PRNG，同 seed 数据完全一致（可复现压测）。
- 流程：生成 items → `sheet.setCells(items)` 一次批量写入（单 undo 单元，初始化 `history.clear()` 不进 undo）→ 挂载 USheet。**写入先于挂载**（cell-change 无订阅者 → 耗时 = 纯模型路径），渲染由引擎一次性建模——「批量写入」与「首次渲染」分开计时（`performance.now()` + 双 rAF）。
- 样式池压测：每格 20 色循环填充（先 `stylePool.intern` 取 StyleId），面板展示池条目 ≪ 单元格数与去重率。
- 冒烟：冻结首行（`setFrozen(1,0)`）、查找计时（`findAll`，数据每 997 行埋 `NEEDLE-{row}`）、导出 xlsx（`exportWorkbookXlsx` + Blob 下载，计时 + 体积）。
- 实测基线见 `packages/sheet/AGENTS.md`「大数据量（Phase 6）」小节。
