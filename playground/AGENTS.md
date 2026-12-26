# AGENTS.md — playground

组件与图标预览站，同时是 `agent-docs/` 用法示例的来源。**示例页代码本身就是文档**，必须短到能一口气读完。

## 启动

```bash
cd playground
bun run dev        # 参考服务(7799) + 前端(7788)
bun run dev:web    # 仅前端
bun run server     # 仅参考服务
```

## 示例页硬约束

骨架固定为 `div.demo > section[]`（`h3` 标题 + 内容），样式由 `src/demo.scss` 全局提供。可用工具类：`row`（横排换行）、`stack`（竖排）、`grid`（自适应网格）、`tip`（整行说明）、`hint`（行内状态回显）。

```vue
<template>
  <div class="demo">
    <section>
      <h3>核心 API · 一句话说明这个例子演示什么</h3>
      <div class="row">...示例...</div>
      <p class="tip">仅在有坑/非直觉行为时写一行说明</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton } from '@veltra/desktop'
</script>
```

- `h3` 固定 `核心 API · 说明`，用全角间隔号 `·` 不用冒号。
- 值回显用 `span.hint`，整行说明用 `p.tip`，不混用。
- **禁止 `<style scoped>`**：排版全归 `demo.scss`。只有演示 CSS 定制（如 `:deep` 覆写）时才写，且只写必要几行。需要特殊布局用一行内联 `style="..."`。
- 禁止 `CustomCard` / 本地 `custom-card.vue`，禁止自造 `.demo__xxx`、`.xxx-demo` 之类页面级 BEM 类。
- **一个 section 只演示一个概念**，代码取最小可运行形态。禁止堆开关面板、配置工具栏、JSON 预览、事件日志。
- JSON 预览只在数据形态本身是 JSON 契约且无可读替代时出现（如 `condition-editor`），并压成一行 tip。
- 静态资源 `src` 必须写成字面量 `new URL('./samples/x.pdf', import.meta.url)`：Vite 只能静态分析字面量，写成变量后产物不 emit 文件，生产构建 404。
- 页面总量：一般组件 ≤ 60 行，复杂组件（表格 / 表单 / 富文本 / 拖拽 / AI 组合件）≤ 150 行。超了砍示例数，不砍可读性。
- 选项、表格行等数据直接内联在 script 顶部（5~10 条），不抽 `.ts` 数据文件（现有 `data.ts` / `area.ts` 保留）。
- 命名：桌面端用 `u-button` 等 kebab 标签，移动端用 `UButton` 等 PascalCase。
- 每个组件至少覆盖：基础用法、2~3 个关键 props/形态、一个有坑场景（禁用 / loading / 空态 / 受控）。**核心 API 优先于边界状态**。
- 移动端页不写 `@veltra/mobile/components/*/style`，import 只保留组件本身。
- 例外：`src/desktop/showcase`（`scenes/*.vue`）是场景组合展示，不套本规范，其 `index.vue` 只留场景切换壳。

## 导航与路由

- 侧栏 `UDualNav`，一级：Icons / Desktop / Mobile / AI Chat / Sheet。AI Chat 与 Sheet 是独立顶层入口，不挂 Desktop 分类下。
- 导航数据集中在 `src/nav-config.ts`（`demoMeta`、`buildPlaygroundMenus()`）。新增 Desktop 页：建 `src/desktop/<component-name>/index.vue` 并在 `demoMeta` 登记。
- 路径：`src/<dir>/index.vue` → `/<dir>/index`；mobile 页路由 name 为 `mobile-<name>`（与 desktop 同名目录不冲突）。
- 路由由 `import.meta.glob` 扫描 `desktop` / `mobile` / `icons` / `ai-chat` / `sheet` 生成。glob 首段为字面段，所以 `sheet-big-data`、`sheet-data-entry` **必须在 `src/router.ts` 显式 `import.meta.glob` 并入 modules**。默认重定向 `/` → `/desktop/button/index`。

## Vite 要点

- SCSS 经 `NodePackageImporter`（仓库根）解析 `pkg:@veltra/styles/...`。
- 组件按需样式**无 resolver 插件**：样式随组件模块自身 `import './style'` 加载，模板里显式 import 组件即可。
- `isCustomElement` 标记 `erd-editor`（`er-view.vue` 运行时注册，经 `er-panel.vue` 渲染在 UAiChat 右侧面板）。
- `optimizeDeps` 须纳入 `@dineug/erd-editor > elkjs/lib/elk.bundled.js`，否则 Flow / tree 自动布局失败。
- `vp build` 不依赖参考服务。

## 参考服务（dev-only，不进发布产物）

- **填报**：`GET` / `PUT /data-entry/forms/:formId/cells`（批量 upsert，空值删除），SQLite 表 `data_entry_cells` 按 `(form_id, sheet_key, row_index, col_index)` 稀疏存多 sheet 数据。前端经 `/report-api` 代理。
- **AI 建模**：`server/ai-db.ts` 领域模型 + Hono 子应用，`server/ai-db-store.ts` 经 SQLite 持久化（复用 `server/data/report-hub.db`，表含可选 `module` 中文业务模块、列定义、1-1/1-n/n-n 关系、行数据），9 个端点挂 `/ai-db`（tables / rows / stats / relationships），形状或引用非法回 400、资源不存在回 404。前端经 `/ai-db-api` 代理（rewrite 到 `/ai-db`）。单测 `server/ai-db.test.ts`、`server/ai-db-store.test.ts`。
- **DeepSeek 代理**：`POST /ai/chat/completions` 转发到 `api.deepseek.com`，`content` / `reasoning_content` / `tool_calls` 原样透传；`GET /ai/models` 返回 `deepseek-v4-flash` / `deepseek-v4-pro`（含推理等级）。Key 读 `playground/.env` 的 `DEEPSEEK_API_KEY`（回退 `VITE_DEEPSEEK_KEY`），**不下发浏览器**。上游与模型映射可用 `DEEPSEEK_BASE_URL` / `DEEPSEEK_V4_FLASH_MODEL` / `DEEPSEEK_V4_PRO_MODEL` 覆盖。
- vite proxy 用正则 `^/ai(?:/|$)`，避免把 `/ai-chat` 页面路由也代理走。
- 细节见 `server/README.md`。

## 主要演示页

- `src/ai-chat/index.vue`：同一页切换客户端驱动 / 服务端驱动 / 原子组件组合。客户端驱动走 `/ai` 代理，延迟工具合并了基础演示工具、数据库建模工具（`db-modeling/`：`api.ts`、`tools.ts`、`stats-report.vue`、`er-view.vue`、`er-panel.vue` 等，`queryData` 标记 `omitFromHistory`，`renderDataTable` 以纯 JSON 入参在右侧面板用 UTable 虚拟滚动渲染长表格 `data-table-panel.vue`）、本地 Excel 解析与分析工具（`excel/store.ts`、`excel/tools.ts`，基于 `infinitable/sheet/io` 在浏览器本地解析，原始数据不进模型上下文，`previewExcelRows` / `analyzeExcelData` 标记 `omitFromHistory`）以及上传文件预览工具（`file-preview/store.ts`、`file-preview/tools.ts`、`file-preview/file-preview-panel.vue`，通过 `resolveAttachment` 留存原始 `File` 引用，由 `previewFile` 在右侧多标签面板内调用 `UFileViewer` 预览 PDF / DOCX / OFD / Excel / CSV / 图片 / 视频 / 文本）；`exportDbExcel` 复用 `queryData` 参数查询 AI 数据库并在本地生成 `.xlsx`，以 `renderTo: 'reply'` 回复卡片（`excel/excel-export-card.vue`）提供下载按钮，文件字节暂存在 `excel/db-export.ts` 内存注册表，下载后立即释放，未下载按 TTL / 数量上限淘汰。工具栏标签展示当前已上传缓存的本地文件（Excel 显示行数，其余显示大小）。服务端驱动用 `createServerTransport` + `fake-session.ts` 页内 fake adapter，**不请求真实 session HTTP/WS**。
- `src/sheet/index.vue`：数据结构观察区 JSON 块懒渲染，超 1 万行截断（避免 65 万 span 的整页卡顿），完整数据仍可复制。
- `src/sheet-big-data/index.vue`：1 万 / 5 万 / 10 万行 × 12 列，mulberry32 seed（默认 42）可复现。`sheet.setCells` 一次批量写入（单 undo 单元）**先于挂载**，使「批量写入」与「首次渲染」分开计时。含样式池去重、冻结、`findAll` 查找、xlsx 导出计时。
- `src/sheet-data-entry/index.vue`：年度预算填报，多 sheet + 行列合计公式 + 跨表联动；提交前校验定位、提交后整表锁定；单元格级只读 `setRangeReadonly` / `setCellReadonly`；按「sheet + 格」防抖保存到 `/report-api/data-entry`。

## 验证

```bash
bun run lint && bun run build      # 仓库根
cd playground && vp dev            # 交互验证
cd playground && vp build
```

改 UI 后优先用浏览器工具验证；dev server 已在跑时先探测 7788 再决定是否启动。
