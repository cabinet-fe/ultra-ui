#!/usr/bin/env bun

/**
 * 源码驱动生成精简指令体跨主题 DESIGN.md（输出到 agent-docs/design.md）。
 *
 * 13 套预置主题清单与关键色值直接从 `@veltra/styles/theme` 实时提取，防止文档漂移。
 *
 * 用法：
 * - `bun run scripts/generate-design-docs.ts`         生成/更新 agent-docs/design.md
 * - `bun run scripts/generate-design-docs.ts --check` 校验磁盘文档与源码完全同步
 */

import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import {
  cinemaScopeTheme,
  darkTheme,
  dopaminePopTheme,
  editorialBroadsheetTheme,
  frostedAcrylicTheme,
  futureSciFiTheme,
  inkWashTheme,
  lightTheme,
  midnightVinylTheme,
  milkySoftTheme,
  noirAtelierTheme,
  techToyTheme,
  warmPaperTheme,
  type UITheme
} from '@veltra/styles/theme'

const REPO_ROOT = resolve(import.meta.dirname, '..')
export const DESIGN_DOC_PATH = join(REPO_ROOT, 'agent-docs', 'design.md')

interface PresetMeta {
  exportName: string
  theme: UITheme
  tag: string
}

const PRESETS: readonly PresetMeta[] = [
  { exportName: 'lightTheme', theme: lightTheme, tag: '默认浅灰' },
  { exportName: 'warmPaperTheme', theme: warmPaperTheme, tag: '暖棉纸/焦柿红' },
  { exportName: 'milkySoftTheme', theme: milkySoftTheme, tag: '柔雾奶油/覆盆子红' },
  { exportName: 'dopaminePopTheme', theme: dopaminePopTheme, tag: '撞色墨线/硬偏移' },
  { exportName: 'inkWashTheme', theme: inkWashTheme, tag: '宣纸水墨/朱砂' },
  { exportName: 'frostedAcrylicTheme', theme: frostedAcrylicTheme, tag: '磨砂亚克力/冷雾蓝' },
  {
    exportName: 'editorialBroadsheetTheme',
    theme: editorialBroadsheetTheme,
    tag: '新闻纸/高对比衬线'
  },
  { exportName: 'darkTheme', theme: darkTheme, tag: '默认曜石' },
  { exportName: 'cinemaScopeTheme', theme: cinemaScopeTheme, tag: '影院宽幕/钨丝橙' },
  { exportName: 'techToyTheme', theme: techToyTheme, tag: '暗黑机能/酸性绿' },
  { exportName: 'futureSciFiTheme', theme: futureSciFiTheme, tag: '科幻全息/蓝绿' },
  { exportName: 'midnightVinylTheme', theme: midnightVinylTheme, tag: '黑胶胡桃/钨丝琥珀' },
  { exportName: 'noirAtelierTheme', theme: noirAtelierTheme, tag: '近黑极简/银灰' }
]

function normalizeHex(color: string): string {
  const trimmed = color.trim()
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed
    return `#${r}${r}${g}${g}${b}${b}`
  }
  return trimmed
}

function formatPresetLine(list: readonly PresetMeta[]): string {
  return list
    .map((p) => `\`${p.exportName}\`（${p.tag}/\`${normalizeHex(p.theme.theme.color.primary)}\`）`)
    .join('、')
}

export function renderDesignDoc(): string {
  const lightList = PRESETS.filter((p) => p.theme.series === 'light')
  const darkList = PRESETS.filter((p) => p.theme.series === 'dark')
  const bp = lightTheme.theme.breakpoint

  const keywords = [
    'DESIGN.md',
    'design-md',
    '视觉规范',
    '设计规范',
    '跨主题',
    '多主题',
    '主题选型',
    '图表配色',
    'loadTheme',
    'currentTheme',
    '--u-color-on-primary',
    '--u-color-primary-text',
    '--u-shadow-emboss',
    'data-nav-variant',
    ...PRESETS.map((p) => p.exportName)
  ]

  const frontmatter = [
    '---',
    'title: "Ultra UI DESIGN.md 跨主题视觉指令"',
    'description: "Ultra UI 跨 13 套预置主题的精简指令体 DESIGN.md：约束表面分层、对比度 token、几何/阴影/动效变量、组件优先、图表动态取色与 13 套预设速查。"',
    'aliases: ["DESIGN.md", "Ultra UI DESIGN.md", "设计规范", "视觉规范", "跨主题规范"]',
    `keywords: [${keywords.map((k) => JSON.stringify(k)).join(', ')}]`,
    '---'
  ].join('\n')

  const body = `
# Ultra UI DESIGN.md

所有页面与样式必须保持主题无关，仅消费 \`--u-*\` token 与内置组件，保证在 13 套预置主题间热切换一致。

## Overview

- 入口必须先 \`import '@veltra/styles/normalize'\`，再调用 \`loadTheme(preset)\`（来自 \`@veltra/styles/theme\`；SSR 放 \`onMounted\`）。
- 派生深色主题必须显式声明 \`{ series: 'dark' }\`：\`base.new({...}, { series: 'dark' })\`。
- 浅色预设（7）：${formatPresetLine(lightList)}。
- 深色预设（6）：${formatPresetLine(darkList)}。

## Colors

- 表面层级只用：\`--u-bg-color-bottom\`（页底）→ \`--u-bg-color-middle\`（次级面板）→ \`--u-bg-color-top\`（卡片/输入/浮层）→ \`--u-bg-color-hover\`（悬停）→ \`--u-bg-color-selected\`（选中行）。
- 语义色只用：\`--u-color-{primary|success|warning|danger|info|default|disabled}\`。
- 主色实底前景必须用 \`var(--u-color-on-primary)\`，禁止硬写 \`#fff\`。
- 卡片/暗底主色文字与链接必须用 \`var(--u-color-primary-text)\`。
- 透明叠层必须用 \`rgba(var(--u-*-rgb), var(--u-alpha-subtle))\` 或 SCSS \`fn.color-a()\` / \`fn.alpha()\`（15 个 \`-rgb\` 覆盖 5 语义色、5 文字色、3 背景色、border、shadow）。
- 侧栏深浅只切容器属性 \`data-nav-variant="dark" | "light"\` 或 \`theme.withNavVariant()\`，禁止单改 \`nav['bg-color']\`。
- ECharts / Canvas 配色必须监听 \`currentTheme\` 并通过 \`getComputedStyle(document.documentElement).getPropertyValue('--u-...')\` 动态读取。

## Typography

- 字体与字号只用：\`--u-font-family\`、\`--u-font-family-display\`、\`--u-font-family-label\`、\`--u-font-weight-{title|body}\`、\`--u-font-size-{title|main|assist}-{small|default|large}\`。
- 文字色只用：\`--u-text-color-{title|main|second|placeholder|assist|disabled|white}\`。
- 文本排版优先用 \`UText\`（\`as\`: \`main-title | title | sub-title | content | additional\`）；数值指标加 \`font-variant-numeric: tabular-nums\`。

## Layout

- 间距与控件高只用：\`--u-gap-{small|default|large}\`、\`--u-form-component-height-{small|default|large}\`；禁止写死控件高度或 \`0~2px\` 零缝挤压。
- 布局用 \`ULayout\` + \`UDualNav\`/\`UNav\`，栅格用 \`UGrid\`/\`UGridItem\`，排列用 \`USpace\`，分区用 \`UCard\`。
- 响应式媒体查询在 SCSS 用 \`@use 'pkg:@veltra/styles/mixins' as m\` 的 \`m.xs/sm/md/lg\`（\`${bp.xs}/${bp.sm}/${bp.md}/${bp.lg}px\`）。

## Elevation & Depth

- 阴影只用：\`--u-shadow-sm\`（贴面）、\`--u-shadow-lg\`（浮层）、\`--u-shadow-emboss\`（控件立体/倒角/硬偏移）、\`--u-focus-ring\` / \`--u-focus-ring-danger\`。
- 毛玻璃浮层用 \`background: var(--u-bg-surface-top); backdrop-filter: var(--u-bg-filter)\`。
- 动效只用：\`--u-transition-{fast|normal|slow}\` 与 \`--u-transition-{ease|ease-out}\`，禁止写死时长与曲线。

## Shapes

- 圆角只用：\`--u-radius-{small|default|large}\`，禁止硬写定值圆角。
- 边框只用：\`--u-border\`（结构分隔）与 \`--u-border-muted\`（表单控件描边），禁止硬写 \`1px solid #...\`。

## Components

- 区块/统计卡用 \`UCard\`（\`UCardHeader\` / \`UCardContent\` / \`UCardAction\`），文本用 \`UText\`，标签用 \`UTag\`，空态用 \`UEmpty\`，加载用 \`vLoading\`，表格用 \`UTable\` + \`UPaginator\`。
- 组件显式 \`import\` 即自动加载样式，不加样式插件或样式子路径。
- 自定义块样式模板（前置：入口已 \`import '@veltra/styles/normalize'\` 与 \`loadTheme()\`）：

\`\`\`css
.custom-block {
  background: rgba(var(--u-color-primary-rgb), var(--u-alpha-subtle));
  color: var(--u-color-primary-text);
  border: var(--u-border);
  border-radius: var(--u-radius-default);
  padding: var(--u-gap-default) var(--u-gap-large);
  box-shadow: var(--u-shadow-emboss);
  transition: background var(--u-transition-fast) var(--u-transition-ease);
}
\`\`\`

## Do's and Don'ts

- **DO** 入口执行 \`normalize\` + \`loadTheme()\`；组件优先用 \`UCard\` / \`ULayout\` / \`USpace\` / \`UText\`。
- **DO** 主色实底前景用 \`--u-color-on-primary\`，主色文本用 \`--u-color-primary-text\`，叠层用 \`rgba(var(--u-*-rgb), ...)\`。
- **DO** 表面、圆角、边框、阴影、间距、动效全走 \`--u-*\`；侧栏只用 \`data-nav-variant\`；图表动态读 \`--u-*\`。
- **DON'T** 硬编码 \`#hex\`、\`rgb()\`、固定圆角、固定边框、固定阴影或固定过渡时长。
- **DON'T** 在下游 \`AGENTS.md\` 写死具体主题、用裸 \`div\` 手搓卡片，或混用 \`--el-*\` / \`--ant-*\` 与旧 \`-a-*\` / \`-alpha\` 变量。
- **DON'T** 手写裸 \`[data-theme]\` 分支、给 \`html\` 加 \`.dark\` 类，或单改 \`nav['bg-color']\`。

\`\`\`md
<!-- 下游 AGENTS.md 接入模板 -->
- UI 使用 Ultra UI（\`@veltra/*\`，文档库 \`veltra-ui\`），支持多主题切换
- 写页面与样式前先用 \`docs-search\` 读 \`veltra-ui\` 的 \`design.md\`，严格遵循跨主题 \`--u-*\` 契约与组件优先原则
\`\`\`
`

  return `${frontmatter}\n\n${body.trimStart()}`
}

async function main(): Promise<void> {
  const expected = renderDesignDoc()
  if (process.argv.includes('--check')) {
    let actual: string
    try {
      actual = await readFile(DESIGN_DOC_PATH, 'utf8')
    } catch {
      console.error(
        '[generate-design-docs] 缺少文件：agent-docs/design.md（请运行 bun run design:gen）'
      )
      process.exit(1)
    }
    if (actual !== expected) {
      console.error(
        '[generate-design-docs] agent-docs/design.md 与主题源码不同步，请运行 bun run design:gen'
      )
      process.exit(1)
    }
    console.log('[generate-design-docs] 校验通过（agent-docs/design.md 与 13 套预置主题完全同步）')
    return
  }

  await writeFile(DESIGN_DOC_PATH, expected, 'utf8')
  console.log('[generate-design-docs] 已生成 agent-docs/design.md')
}

if (import.meta.main) {
  await main()
}
