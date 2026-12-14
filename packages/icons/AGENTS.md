# AGENTS.md — @veltra/icons

SVG 图标 → Vue SFC，支持 tree-shaking。

## 使用

```ts
import { Search, Close } from '@veltra/icons/normal'
import { Logo, FontColor } from '@veltra/icons/colorful'
```

## 目录结构

```
src/
├── index.ts
├── normal.ts       # ⚠️ 自动生成
├── colorful.ts     # ⚠️ 自动生成
└── vue/            # ⚠️ 自动生成 .vue SFC
scripts/
├── rename-svg-icons.ts
├── format-svg.ts
├── gen-vue-icons.ts
└── gen-icon-barrels.ts
```

## 工作流

```bash
bun run icons:rename
bun run icons:format
bun run icons:gen
bun run icons:build-vue   # vp pack
vp run build              # icons:gen + icons:build-vue（定义在 vite.config.ts run.tasks.build）
```

`normal.ts`、`colorful.ts`、`vue/` 勿手改；新增 SVG 后在包内跑 `vp run build`（或在仓库根跑 `vp run -F @veltra/icons build`）。

## 依赖

- **peer**：`vue`
- **devDependencies**：`svgo`

## 发布

`package.json` 的 `files: ["dist", "src"]` 必须保留。npm 发布遵从仓库根 `.gitignore` 的 `dist` 规则，缺 `files` 时 `dist` 会被整体排除，`exports` 全部失效（1.5.1 事故）。`scripts/verify-release-tarballs.ts` 会校验该字段。

## 验证

```bash
bun run lint
vp run -F @veltra/icons build
bun run build    # 仓库根全仓构建
```
