---
title: UAiMessageList AI 消息展示与编排组件
description: '@veltra/ai 独立导出的 11 个展示与状态编排组件：UAiMessageList（支持有序 parts 渲染与编辑重发）、UAiBubble、UAiStepGroup（并行工具摘要）、UAiToolCall、UAiReasoning、UAiQuestionCard、UAiSidePanel、UAiMessageQueue、UAiJobBar、UAiApprovalBanner（统一 ChatApprovalInteraction）与 UAiSessionNav。'
aliases:
  [
    AiMessageList,
    AiBubble,
    AiStepGroup,
    AiToolCall,
    AiReasoning,
    AiQuestionCard,
    AiSidePanel,
    AiMessageQueue,
    AiJobBar,
    AiApprovalBanner,
    AiSessionNav,
    AI 消息列表
  ]
keywords:
  [
    UAiBubble,
    UAiStepGroup,
    UAiToolCall,
    UAiReasoning,
    UAiQuestionCard,
    UAiSidePanel,
    UAiMessageQueue,
    UAiJobBar,
    UAiApprovalBanner,
    UAiSessionNav,
    AiStepItem,
    ChatApprovalInteraction,
    AskQuestionItem,
    useChatPanel,
    useQueueEditor,
    durationMs,
    toolIconMatcher,
    open-panel,
    preview-image,
    scrollToLatest
  ]
---

# UAiMessageList AI 消息展示与编排组件

`@veltra/ai` 导出 11 个可脱离 `UAiChat` 独立挂载的展示与编排组件：消息流渲染（`UAiMessageList`、`UAiBubble`、`UAiStepGroup`、`UAiToolCall`、`UAiReasoning`）、交互与侧边工作区（`UAiQuestionCard`、`UAiSidePanel`）以及队列/作业/审批/导航（`UAiMessageQueue`、`UAiJobBar`、`UAiApprovalBanner`、`UAiSessionNav`）。所有组件无 `AiChatDIKey` 注入时仅靠显式 props / emits / slots 即可独立运行，并可配合 `useChatPanel` 与 `useQueueEditor` 复用面板与队列编辑逻辑。

## 快速上手

前置：应用入口已执行 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`。`UAiMessageList` 根节点 `height: 100%`，父容器必须给明确高度。

```vue
<script setup lang="ts">
import { UAiMessageList, type ChatMessage } from '@veltra/ai'
import { ref } from 'vue'

const messages = ref<ChatMessage[]>([
  { id: 'u1', role: 'user', content: '解释一下流式渲染' },
  {
    id: 'a1',
    role: 'assistant',
    status: 'done',
    durationMs: 1200,
    parts: [
      { type: 'reasoning', id: 'r1', text: '组织简明要点。', durationMs: 400 },
      {
        type: 'text',
        id: 't1',
        text: '流式输出按增量写入 `parts` 并结合 `smooth-mark` 增量引擎渲染。'
      }
    ]
  }
])
</script>

<template>
  <div style="height: 360px">
    <UAiMessageList
      :messages="messages"
      :welcome="['继续提问示例']"
      @welcome-click="
        (text) => messages.push({ id: String(Date.now()), role: 'user', content: text })
      "
    />
  </div>
</template>
```

## API 签名

```ts
import type {
  AiLocale,
  AiMarkdownOptions,
  AskQuestionAnswer,
  AskQuestionItem,
  ChatApprovalInteraction,
  ChatAssistantMessage,
  ChatAttachment,
  ChatJob,
  ChatMessage,
  ChatQueuedMessage,
  ChatReasoningPart,
  ChatTool,
  ChatToolCall,
  ChatToolMeta
} from '@veltra/ai'
import type { Component } from 'vue'

export interface AiMessageListProps {
  messages: ChatMessage[]
  welcome?: string | string[]
  /** 默认 false */
  running?: boolean
  /** 只读：禁用欢迎语发送、消息编辑与重新生成，默认 false */
  readonly?: boolean
  /** 是否显示常驻欢迎/工作态栏，默认 true */
  showWelcome?: boolean
  /** 是否显示会话轮次圆点导航，默认 true */
  showNavigator?: boolean
  tools?: (ChatTool | ChatToolMeta)[] | Record<string, ChatTool | ChatToolMeta | undefined>
  toolIcons?: Record<string, Component>
  toolIconMatcher?: (name: string) => Component | undefined
  locale?: Partial<AiLocale>
  rendererProps?: AiMarkdownOptions
}

export interface AiMessageListEmits {
  (e: 'respond', toolCallId: string, approved: boolean): void
  (e: 'regenerate', messageId?: string): void
  (e: 'edit', messageId: string, content: string, attachments?: ChatAttachment[]): void
  (e: 'welcome-click', text: string): void
  (e: 'open-panel', toolCallId: string): void
  (e: 'preview-image', src: string, alt?: string): void
}

export interface AiMessageListExposed {
  scrollToLatest: () => Promise<void>
  jumpToTurn: (key: string) => void
}

export interface AiBubbleProps {
  message: ChatMessage
  /** 指定渲染文本（缺省按 message 推导） */
  content?: string
  /** 默认 false */
  isLast?: boolean
  /** 是否展示操作区；未传时仅 assistant 终态展示 */
  showActions?: boolean
  /** 是否展示重新生成按钮；未传时跟随 isLast */
  showRegenerate?: boolean
  /** 是否允许编辑用户消息并重发，默认 false */
  editable?: boolean
  /** 本轮总用时（ms） */
  durationMs?: number
  rendererProps?: AiMarkdownOptions
}

export interface AiBubbleEmits {
  (e: 'regenerate'): void
  (e: 'edit', content: string, attachments?: ChatAttachment[]): void
  (e: 'copy', content: string): void
  (e: 'preview-image', src: string, alt?: string): void
}

/** 步骤项判别联合 */
export type AiStepItem =
  | { key: string; kind: 'reasoning'; part: ChatReasoningPart; message: ChatAssistantMessage }
  | { key: string; kind: 'tool'; toolCall: ChatToolCall; message: ChatAssistantMessage }

export interface AiStepGroupProps {
  steps: AiStepItem[]
  /** 默认 false */
  live?: boolean
  endStatus?: 'error' | 'aborted'
  tools?: (ChatTool | ChatToolMeta)[] | Record<string, ChatTool | ChatToolMeta | undefined>
  toolIcons?: Record<string, Component>
  toolIconMatcher?: (name: string) => Component | undefined
  defaultExpanded?: boolean
}

export interface AiStepGroupEmits {
  (e: 'respond', toolCallId: string, approved: boolean): void
  (e: 'open-panel', toolCallId: string): void
}

export interface AiToolCallProps {
  toolCall: ChatToolCall
  tool?: ChatTool | ChatToolMeta
  toolIcons?: Record<string, Component>
  toolIconMatcher?: (name: string) => Component | undefined
  defaultExpanded?: boolean
}

export interface AiToolCallEmits {
  (e: 'respond', approved: boolean): void
  (e: 'open-panel', toolCallId: string): void
}

export interface AiReasoningProps {
  content: string
  /** 默认 false */
  thinking?: boolean
  /** 思考耗时（ms，由数据层持久化，>= 1000ms 时标题报耗时） */
  durationMs?: number
  /** 默认 false */
  defaultExpanded?: boolean
}

export interface AiQuestionCardProps {
  /** 提问稳定标识，防止父级重算清空作答草稿 */
  questionKey?: string
  questions: AskQuestionItem[]
  /** 有值时展示只读已答摘要 */
  answers?: AskQuestionAnswer[]
  error?: string
}

export interface AiQuestionCardEmits {
  (e: 'submit', answers: AskQuestionAnswer[]): void
}

export interface AiSidePanelTab {
  key: string
  label: string
  icon?: Component
  status?: ChatToolCallStatus
  closable?: boolean
}

export interface AiSidePanelProps {
  toolCall?: ChatToolCall
  tool?: ChatTool | ChatToolMeta
  toolIcons?: Record<string, Component>
  toolIconMatcher?: (name: string) => Component | undefined
  /** 标题优先级：title > tool.panelTitle > tool.label > toolCall.name（传入 tabs 时由标签栏承载） */
  title?: string
  icon?: Component
  /** 面板标签页列表；非空时头部切换为水平标签栏 */
  tabs?: readonly AiSidePanelTab[]
  /** 当前激活标签 key，支持 v-model:active-tab */
  activeTab?: string
  /** 标签是否可关闭，默认 true；可被单个 tab.closable 覆写 */
  tabsClosable?: boolean
  /** 支持 v-model:fullscreen；无标签栏时切换 toolCall.id 或按 Escape 退出全屏，有标签栏时全屏切换标签保持全屏 */
  fullscreen?: boolean
  /** 默认 true */
  refreshable?: boolean
  /** 默认 true */
  fullscreenable?: boolean
  /** 默认 true */
  closable?: boolean
}

export interface AiSidePanelEmits {
  (e: 'update:fullscreen', fullscreen: boolean): void
  (e: 'update:activeTab', key: string): void
  (e: 'close-tab', key: string): void
  (e: 'refresh'): void
  (e: 'close'): void
}

export interface AiSidePanelExposed {
  fullscreen: boolean
  refresh: () => void
}

export interface AiMessageQueueProps {
  queue: ChatQueuedMessage[]
  /** 默认 false */
  readonly?: boolean
}

export interface AiMessageQueueEmits {
  (e: 'start-now', id: string): void
  (e: 'edit', id: string): void
  (e: 'remove', id: string): void
}

export interface AiJobBarProps {
  jobs: ChatJob[]
  toolIcons?: Record<string, Component>
  /** 默认 true */
  defaultExpanded?: boolean
}

export interface AiApprovalBannerProps {
  /** 待审批交互列表 */
  interactions?: ChatApprovalInteraction[]
  /** interactions 别名 */
  approvals?: ChatApprovalInteraction[]
  /** 正在提交响应的交互 id 集合（对应按钮置 loading/disabled） */
  loadingIds?: Set<string> | string[]
  /** 是否仅展示未绑定 callId 的审批项，默认 true */
  filterUnlinked?: boolean
}

export interface AiApprovalBannerEmits {
  (e: 'respond', id: string, approved: boolean): void
}

export interface AiSessionNavItem {
  key: string
  index: number
  question: string
  answer?: string
}

export interface AiSessionNavProps {
  items: AiSessionNavItem[]
  activeKey?: string
  /** 默认 true */
  scrollable?: boolean
  /** 显示导航的最小轮次数，默认 3 */
  minItems?: number
  /** 导航停靠位置，默认 'left' */
  placement?: 'left' | 'right'
}

export interface AiSessionNavEmits {
  (e: 'jump', key: string): void
}
```

## 参数说明

| 组件                | 必填参数     | 关键默认值与约束                                                                                                                                                                                                     |
| ------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UAiMessageList`    | `messages`   | `running=false`、`readonly=false`、`showWelcome=true`、`showNavigator=true`；按 `ChatAssistantMessage.parts` 顺序渲染，向下 `provide` 合并后的 `tools`/`toolIcons`/`toolIconMatcher`/`locale`/`slots`                |
| `UAiBubble`         | `message`    | `isLast=false`、`editable=false`、`showActions=undefined`、`showRegenerate=undefined`；`durationMs` 单位 ms（`<60s` 显示 `Xs`，`>=60s` 显示 `Xm Ys`）；用户消息在 `editable: true` 时可原地编辑重发                  |
| `UAiStepGroup`      | `steps`      | `live=false`、`defaultExpanded=undefined`；多个工具并行活跃时头部自动切换为「正在执行 N 个工具 · …」；`endStatus` 仅 `'error' \| 'aborted'` 着危险色                                                                 |
| `UAiToolCall`       | `toolCall`   | `defaultExpanded=undefined`；未传 `autoCollapse` 时，自定义卡片内 `render`/插槽保持展开，通用卡片与 `panel` 工具完成后自动折叠；卡片头部不渲染 `toolCall.durationMs`                                                 |
| `UAiReasoning`      | `content`    | `thinking=false`、`defaultExpanded=false`；展开区限高 `220px` 且流式自动吸底；`durationMs >= 1000` 时标题显示「思考了 …」，亚秒级显示 `locale.thoughtProcess`                                                        |
| `UAiQuestionCard`   | `questions`  | `answers` 非空切入只读摘要态；支持 `questionKey` 隔离草稿、单选自动跳下一题、多选 `UCheckbox`、`(推荐)` 徽标与键盘快捷键（`1-9` / `Enter` / `←` `→`）                                                                |
| `UAiSidePanel`      | 无（全可选） | `tabsClosable=true`、`refreshable=true`、`fullscreenable=true`、`closable=true`、`fullscreen=false`；传入 `tabs` 时头部渲染水平标签栏并允许全屏内切换标签，无 `tabs` 时切换 `toolCall.id` 或按 `Escape` 自动退出全屏 |
| `UAiMessageQueue`   | `queue`      | `readonly=false`（`true` 隐藏操作按钮）；空数组不渲染                                                                                                                                                                |
| `UAiJobBar`         | `jobs`       | `defaultExpanded=true`；`status === 'running'` 文字带 `u-shine` 扫光；空数组不渲染                                                                                                                                   |
| `UAiApprovalBanner` | 无           | 读取 `interactions ?? approvals ?? []`；`filterUnlinked=true` 时仅保留无 `callId` 项；`loadingIds` 命中时禁用重复点击；过滤为空不渲染                                                                                |
| `UAiSessionNav`     | `items`      | `scrollable=true`、`minItems=3`、`placement='left'`；需同时满足 `items.length >= minItems && scrollable` 才渲染                                                                                                      |

## 方法与事件

- **`UAiMessageList`**：事件 `respond(toolCallId, approved)` / `regenerate(messageId?)` / `edit(messageId, content, attachments?)` / `welcome-click(text)` / `open-panel(toolCallId)` / `preview-image(src, alt?)`；插槽 `#welcome`、`#tool-<name>="{ toolCall, args, result }"`；Exposed `scrollToLatest(): Promise<void>`、`jumpToTurn(key: string): void`。
- **`UAiBubble`**：事件 `regenerate()`、`edit(content, attachments?)`、`copy(content)`、`preview-image(src, alt?)`；插槽 `default="{ message, content, streaming }"`、`#actions="{ message, durationMs, copied, canCopy, copy, regenerate }"`、`#actions-append="{ message, copied, canCopy, copy, regenerate }"`。
- **`UAiStepGroup`**：事件 `respond(toolCallId, approved)`、`open-panel(toolCallId)`；插槽 `#header="{ steps, live, expanded, currentStep, activeTools, settledTitle }"`、`default="{ steps }"`、`#step="{ step, index }"`。
- **`UAiToolCall`**：事件 `respond(approved)`、`open-panel(toolCallId)`；插槽 `#header-extra="{ toolCall }"`、`default="{ toolCall, args, result }"`。
- **`UAiSidePanel`**：事件 `update:fullscreen`、`update:activeTab`、`close-tab(key)`、`refresh`、`close`；插槽 `#header-actions="{ fullscreen, refresh }"`、`default="{ toolCall, args, result, activeTab, refreshKey }"`；Exposed `fullscreen`、`refresh()`（重建内部渲染实例）。
- **`UAiApprovalBanner`**：事件 `respond(id, approved)`；插槽 `default="{ item, loading, approve, reject }"`、`#actions="{ item, loading, approve, reject }"`。
- **`UAiQuestionCard` / `UAiMessageQueue` / `UAiSessionNav`**：分别派发 `submit(answers)`、`start-now(id)` / `edit(id)` / `remove(id)`、`jump(key)`；`UAiReasoning` 仅提供 `default` 插槽，`UAiJobBar` 无事件与插槽。

## 典型示例

### 脱离 UAiChat 组合列表、useChatPanel 侧边面板与图片预览

```vue
<script setup lang="ts">
import {
  UAiMessageList,
  UAiSidePanel,
  defineToolMeta,
  useChatPanel,
  type AiMessageListExposed,
  type ChatMessage
} from '@veltra/ai'
import { UImagePreviewer, ULayout } from '@veltra/desktop'
import { computed, ref, shallowRef, useTemplateRef } from 'vue'

const listRef = useTemplateRef<AiMessageListExposed>('listRef')
const fullscreen = ref(false)
const previewOpen = ref(false)
const previewTarget = shallowRef<{ src: string; alt?: string } | null>(null)

const inspectTool = defineToolMeta<{ service: string }, { healthy: boolean; latencyMs: number }>({
  name: 'inspectReport',
  label: '巡检报告',
  renderTo: 'panel',
  panelTitle: (args) => (args?.service ? `巡检 · ${args.service}` : '系统巡检详情')
})

const tools = [inspectTool]
const toolMap = computed(() => Object.fromEntries(tools.map((t) => [t.name, t])))

const messages = ref<ChatMessage[]>([
  { id: 'u1', role: 'user', content: '查看服务巡检详情' },
  {
    id: 'a1',
    role: 'assistant',
    status: 'done',
    parts: [
      {
        type: 'tool',
        id: 'call-1',
        toolCall: {
          id: 'call-1',
          name: 'inspectReport',
          arguments: '{"service":"gateway"}',
          status: 'success',
          result: '{"healthy":true,"latencyMs":28}',
          durationMs: 320
        }
      },
      { type: 'text', id: 't1', text: '已生成巡检快照，点击卡片「查看面板」可打开右侧详情。' }
    ]
  }
])

// useChatPanel 管理 renderTo: 'panel' 的语义复用、LRU 上限、自动打开与单轮聚焦节流
const { activePanelCall, activeTabKey, panelTabs, openPanel, selectTab, closeTab, closePanel } =
  useChatPanel({ messages, toolMap })

const handlePreviewImage = (src: string, alt?: string) => {
  if (!src) return
  previewTarget.value = { src, alt }
  previewOpen.value = true
}
</script>

<template>
  <ULayout
    style="position: relative; height: 480px"
    :cols="activePanelCall ? ['1fr', '380px'] : ['1fr']"
    rows="1fr"
    :resizable="Boolean(activePanelCall)"
  >
    <UAiMessageList
      ref="listRef"
      :messages="messages"
      :tools="tools"
      @open-panel="openPanel"
      @preview-image="handlePreviewImage"
    />
    <UAiSidePanel
      v-if="activePanelCall"
      v-model:fullscreen="fullscreen"
      :tool-call="activePanelCall"
      :tool="toolMap[activePanelCall.name]"
      :tabs="panelTabs"
      :active-tab="activeTabKey ?? undefined"
      @update:active-tab="selectTab"
      @close-tab="closeTab"
      @close="closePanel"
    />
    <UImagePreviewer
      v-model:open="previewOpen"
      :src="previewTarget?.src"
      :alt="previewTarget?.alt"
    />
  </ULayout>
</template>
```

### 独立使用提问卡、审批横幅、作业条与队列条

```vue
<script setup lang="ts">
import {
  UAiApprovalBanner,
  UAiJobBar,
  UAiMessageQueue,
  UAiQuestionCard,
  type AskQuestionAnswer,
  type AskQuestionItem,
  type ChatApprovalInteraction,
  type ChatJob,
  type ChatQueuedMessage
} from '@veltra/ai'
import { ref } from 'vue'

const questions: AskQuestionItem[] = [
  { header: '环境', question: '选择目标部署环境', options: ['测试环境 (推荐)', '生产环境'] }
]
const answers = ref<AskQuestionAnswer[]>()
const jobs = ref<ChatJob[]>([{ id: 'j1', kind: 'bash', label: '构建静态资源', status: 'running' }])
const interactions = ref<ChatApprovalInteraction[]>([
  {
    id: 'rpc-1',
    kind: 'approval',
    payload: { approvalId: 'a1', toolName: 'deploy', reason: '发布版本到生产集群' }
  }
])
const loadingIds = ref<string[]>([])
const queue = ref<ChatQueuedMessage[]>([{ id: 'q1', content: '发布完成后发送变更摘要' }])

const handleApproval = (id: string, approved: boolean) => {
  loadingIds.value = [...loadingIds.value, id]
  console.log('审批结果：', id, approved)
  interactions.value = interactions.value.filter((item) => item.id !== id)
  loadingIds.value = loadingIds.value.filter((item) => item !== id)
}
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 10px">
    <UAiQuestionCard
      question-key="deploy-env"
      :questions="questions"
      :answers="answers"
      @submit="(res) => (answers = res)"
    />
    <UAiApprovalBanner
      :interactions="interactions"
      :loading-ids="loadingIds"
      @respond="handleApproval"
    />
    <UAiJobBar :jobs="jobs" />
    <UAiMessageQueue
      :queue="queue"
      @start-now="(id) => console.log('插队：', id)"
      @edit="(id) => console.log('编辑：', id)"
      @remove="(id) => (queue = queue.filter((q) => q.id !== id))"
    />
  </div>
</template>
```

## 注意事项

> [!WARNING]
>
> - **v3 属性与类型重命名**：
>   - `UAiBubble` 与 `UAiReasoning` 的耗时属性为 `durationMs`（不再是 `duration`）；`UAiReasoning` 已移除 `cacheKey`，耗时由 `ChatReasoningPart.durationMs` 持久化。
>   - `UAiApprovalBanner` 数据类型已切换为 `ChatApprovalInteraction[]`（通过 `interactions` 或别名 `approvals` 传入），不再使用已删除的 `ChatPendingApproval`。
>   - `AiStepItem` 改为判别联合（`kind: 'reasoning'` 携带 `part: ChatReasoningPart`；`kind: 'tool'` 携带 `toolCall: ChatToolCall`）。
> - **`UAiSidePanel` 全屏定位**：`fullscreen: true` 使用 `position: absolute; inset: 0;` 铺满父容器，外层必须设置 `position: relative` 与明确高度。
> - **未导出内部组件**：`UAiOrb`、`reply-tool.vue`、`AiMarkdown`、`AskQuestionRender`、`createAskQuestionTool` 均不对外导出；隐藏 `UAiMessageList` 粒子球欢迎栏传入 `:show-welcome="false"`。
> - **`UAiQuestionCard` 跳过语义**：点击「跳过」放弃整组提问，立即触发 `submit` 且所有项均为 `{ question, answer: '', skipped: true }`；存在未作答题时「提交」不可用。
