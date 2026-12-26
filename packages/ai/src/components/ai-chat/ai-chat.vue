<template>
  <ULayout
    ref="layoutRef"
    :class="[cls.b, bem.is('resizing', resizing), bem.is('narrow', isNarrow)]"
    :cols="layoutCols"
    rows="1fr"
    :resizable="splitPanel"
    :col-min-sizes="splitPanel ? [MAIN_MIN_WIDTH, PANEL_MIN_WIDTH] : undefined"
    @resize-start="resizing = true"
    @resize-end="resizing = false"
  >
    <div :class="[cls.e('main'), bem.is('empty', isEmpty)]">
      <UAiMessageList
        :messages="messages"
        :welcome="welcome"
        :welcome-title="welcomeTitle"
        :suggestions="suggestions"
        :get-suggestions="getSuggestions"
        :running="running"
        :readonly="readonly"
        :show-navigator="!isNarrow"
        :tools="toolMap"
        :tool-icons="toolIcons"
        :tool-icon-matcher="toolIconMatcher"
        :locale="localeOverride"
        :renderer-props="rendererProps"
        @respond="respondToolCall"
        @regenerate="regenerate"
        @edit="editAndResend"
        @welcome-click="(text) => handleSend(text, [])"
        @open-panel="openPanel"
        @preview-image="previewImage"
      >
        <template v-if="$slots.welcome" #welcome>
          <slot name="welcome" />
        </template>
      </UAiMessageList>

      <div v-if="dockedQuestion || dockedApprovals.length" :class="cls.e('dock')">
        <UAiQuestionCard
          v-if="dockedQuestion"
          :key="dockedQuestion.id"
          :question-key="dockedQuestion.callId ?? dockedQuestion.id"
          :questions="dockedQuestion.payload.questions"
          @submit="(answers) => handleRespondInteraction(dockedQuestion.id, true, answers)"
        />
        <UAiApprovalBanner
          v-if="dockedApprovals.length"
          :interactions="dockedApprovals"
          :filter-unlinked="false"
          @respond="(id, approved) => handleRespondInteraction(id, approved)"
        />
      </div>

      <UAiMessageQueue
        :queue="queue"
        :readonly="readonly"
        @start-now="startQueued"
        @edit="startEdit"
        @remove="removeQueued"
      />

      <UAiJobBar :jobs="jobs" :tool-icons="toolIcons" />

      <UAiComposer
        v-if="!readonly"
        ref="composerRef"
        v-model:attachments="composerAttachments"
        :running="running"
        :placeholder="placeholder"
        :max-attachment-size="maxAttachmentSize"
        :resolve-attachment="resolveAttachment"
        @send="handleSend"
        @abort="abort"
        @preview-image="previewImage"
        @attachment-error="(err, file) => emit('attachment-error', err, file)"
      >
        <template v-if="$slots['composer-header']" #header>
          <slot name="composer-header" />
        </template>

        <template #toolbar-left="{ addAttachments, addFiles, disabled }">
          <UAiContextPicker :accept="accept" :disabled="disabled" @pick-files="addFiles" />
          <span v-if="clearable" :class="[cls.e('clear-wrap'), bem.is('disabled', !canClear)]">
            <UPopConfirm
              :title="resolvedLocale.clearConfirm"
              :confirm-text="resolvedLocale.clearSession"
              direction="top"
              alignment="start"
              @confirm="handleClear"
            >
              <template #reference>
                <button
                  type="button"
                  :class="cls.e('clear')"
                  :title="resolvedLocale.clearSession"
                  :aria-label="resolvedLocale.clearSession"
                  :disabled="!canClear"
                >
                  <UIcon><Clear /></UIcon>
                </button>
              </template>
            </UPopConfirm>
          </span>
          <slot
            name="toolbar-left"
            :add-attachments="addAttachments"
            :add-files="addFiles"
            :disabled="disabled"
          />
        </template>

        <template #toolbar-right="{ disabled }">
          <slot name="toolbar-right" :disabled="disabled" />
          <UAiContextUsage
            :usage="tokenUsage"
            :last-request-usage="lastRequestUsage"
            :context-window="currentContextWindow"
            :detail="tokenUsageDetail"
          />
          <UAiModelPicker v-if="resolvedModels.length" v-model="model" :models="resolvedModels" />
          <UAiReasoningPicker
            v-if="resolvedModels.length"
            v-model="reasoningLevel"
            :levels="reasoningLevels"
          />
        </template>

        <template v-if="$slots.action" #action="actionScope">
          <slot name="action" v-bind="actionScope" />
        </template>
      </UAiComposer>

      <UImagePreviewer
        v-model:open="previewOpen"
        :src="previewTarget?.src"
        :alt="previewTarget?.alt"
      />
    </div>

    <!-- 侧边面板（renderTo: 'panel' 的工具渲染区）；宽容器由 ULayout 分栏拖拽，窄容器降级为右侧抽屉 -->
    <UAiSidePanel
      v-if="activePanelCall"
      ref="panelRef"
      :tool-call="activePanelCall"
      :tool="resolveToolMeta(activePanelCall, toolMap)"
      :tool-icons="toolIcons"
      :tool-icon-matcher="toolIconMatcher"
      :tabs="panelTabs"
      :active-tab="activePanelCall.id"
      @update:active-tab="openPanel"
      @close-tab="closeTab"
      @close="closePanel"
    />
  </ULayout>
</template>

<script lang="ts" setup>
import './style'
import { useResizeObserver } from '@veltra/compositions'
import { UIcon, UImagePreviewer, ULayout, UPopConfirm } from '@veltra/desktop'
import { Clear } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, provide, ref, shallowRef, useSlots, useTemplateRef, watch } from 'vue'

import { isServerTransport } from '../../chat/session'
import type {
  ChatApprovalInteraction,
  ChatAssistantMessage,
  ChatAttachment,
  ChatInteractionResolution,
  ChatMessage,
  ChatQuestionInteraction,
  ChatTool,
  ChatToolCall,
  ChatToolMeta,
  ChatUserMessage
} from '../../chat/types'
import { useChat } from '../../chat/use-chat'
import { createAskQuestionTool } from '../../tools'
import type { _AiChatExposed, AiChatProps } from '../../types'
import { AiChatDIKey } from '../_shared/di'
import { resolveLocale } from '../_shared/locale'
import { resolveToolMeta } from '../_shared/tool-call-brief'
import { summarizeArguments } from '../_shared/tool-format'
import { UAiApprovalBanner } from '../ai-approval-banner'
import { UAiComposer } from '../ai-composer'
import { UAiContextPicker } from '../ai-context-picker'
import { UAiContextUsage } from '../ai-context-usage'
import { UAiJobBar } from '../ai-job-bar'
import { UAiMessageList } from '../ai-message-list'
import { UAiMessageQueue } from '../ai-message-queue'
import { UAiModelPicker } from '../ai-model-picker'
import { AskQuestionRender, UAiQuestionCard } from '../ai-question-card'
import { UAiReasoningPicker } from '../ai-reasoning-picker'
import { UAiSidePanel } from '../ai-side-panel'
import { useChatPanel } from './use-chat-panel'
import { useQueueEditor } from './use-queue-editor'

defineOptions({ name: 'UAiChat' })

const DEFAULT_BUILTIN_TOOLS: ChatTool[] = [createAskQuestionTool({ render: AskQuestionRender })]
const PANEL_MIN_WIDTH = 320
const MAIN_MIN_WIDTH = 360
const NARROW_BREAKPOINT = 680

const {
  transport,
  tools,
  builtinTools = true,
  systemPrompt,
  maxToolRounds,
  models: modelsProp,
  welcome,
  welcomeTitle,
  suggestions,
  getSuggestions,
  placeholder,
  accept,
  maxAttachmentSize,
  resolveAttachment,
  rendererProps,
  tokenUsageDetail = false,
  toolIcons,
  toolIconMatcher,
  clearable = true,
  locale: localeOverride,
  readonly = false
} = defineProps<Omit<AiChatProps, 'messages' | 'model' | 'reasoningLevel'>>()

const messagesModel = defineModel<ChatMessage[]>('messages', { default: () => [] })
const modelValue = defineModel<string | undefined>('model')
const reasoningLevelModel = defineModel<string | undefined>('reasoningLevel')

/**
 * 同步读写本地消息引用，并与 defineModel('messages') 双向桥接：
 * 受控模式下直接写 defineModel 后在同一 tick 读回会拿到尚未刷新的旧 props.messages，
 * 导致 clear / regenerate / editAndResend 紧接 runConversation 时读写错位。
 */
const internalMessages = ref<ChatMessage[]>(messagesModel.value)

watch(
  internalMessages,
  (next) => {
    if (messagesModel.value !== next) {
      messagesModel.value = next
    }
  },
  { flush: 'sync' }
)

watch(
  () => messagesModel.value,
  (next) => {
    if (next !== internalMessages.value) {
      internalMessages.value = next
    }
  }
)

const emit = defineEmits<{
  send: [message: ChatUserMessage]
  finish: [message: ChatAssistantMessage]
  error: [error: Error]
  'tool-call': [toolCall: ChatToolCall]
  'attachment-error': [error: Error, file: File]
}>()

defineSlots<{
  /** 空闲欢迎区插槽（输入框上方；工作中跳到列表末尾） */
  welcome?: () => unknown
  /** 输入区顶部扩展插槽 */
  'composer-header'?: () => unknown
  /** 输入区左下工具栏扩展插槽 */
  'toolbar-left'?: (scope: {
    addAttachments: (items: ChatAttachment[]) => void
    addFiles: (files: File[]) => Promise<void>
    disabled: boolean
  }) => unknown
  /** 输入区右下工具栏扩展插槽 */
  'toolbar-right'?: (scope: { disabled: boolean }) => unknown
  /** 输入区发送/停止操作插槽 */
  action?: (scope: {
    running: boolean
    disabled: boolean
    hasContent: boolean
    showStop: boolean
    send: () => void
    abort: () => void
  }) => unknown
  /** 按工具名自定义工具结果展示，如 tool-getWeather */
  [name: `tool-${string}`]: (scope: {
    toolCall: ChatToolCall
    args: Record<string, unknown> | undefined
    result: unknown
  }) => unknown
}>()

const cls = bem('ai-chat')
const slots = useSlots()
const resolvedLocale = computed(() => resolveLocale(localeOverride))

/** 客户端内置工具：默认注入带 AskQuestionRender 的 askQuestion；传数组时确保 askQuestion 挂有默认渲染器 */
const resolvedBuiltinTools = computed<ChatTool[]>(() => {
  if (isServerTransport(transport) || builtinTools === false) return []
  if (Array.isArray(builtinTools)) {
    const list: ChatTool[] = []
    for (const item of builtinTools) {
      list.push(
        item.name === 'askQuestion' && !item.render ? { ...item, render: AskQuestionRender } : item
      )
    }
    return list
  }
  return DEFAULT_BUILTIN_TOOLS
})

/** 按 name 查表：客户端合并内置与用户工具（同名内置优先）；session 仅使用 tools 元信息 */
const toolMap = computed<Record<string, ChatTool | ChatToolMeta | undefined>>(() => {
  const builtins = resolvedBuiltinTools.value
  const userTools = tools ?? []
  if (!builtins.length) {
    return Object.fromEntries(userTools.map((t) => [t.name, t]))
  }
  const names = new Set(builtins.map((t) => t.name))
  const merged = [...builtins, ...userTools.filter((t) => !names.has(t.name))]
  return Object.fromEntries(merged.map((t) => [t.name, t]))
})

const {
  messages,
  models: resolvedModels,
  model,
  reasoningLevel,
  running,
  error,
  queue,
  jobs,
  tokenUsage,
  lastTurnUsage,
  lastRequestUsage,
  pendingInteractions,
  questionCalls,
  send,
  abort,
  regenerate,
  editAndResend,
  clear,
  respondInteraction,
  respondToolCall,
  enqueue,
  startQueued,
  removeQueued
} = useChat({
  transport: () => transport,
  tools: () => tools,
  builtinTools: resolvedBuiltinTools,
  systemPrompt: () => systemPrompt,
  maxToolRounds: () => maxToolRounds,
  messages: internalMessages,
  models: () => modelsProp,
  model: modelValue,
  reasoningLevel: reasoningLevelModel,
  onSend: (msg) => emit('send', msg),
  onFinish: (msg) => emit('finish', msg),
  onError: (err) => emit('error', err),
  onToolCall: (call) => emit('tool-call', call)
})

/** 空会话：输入区垂直居中；有消息后自动回落到底部 */
const isEmpty = computed(() => messages.value.length === 0)

/** 有对话内容、待发送队列或生成中时允许清除，避免误触空会话 */
const canClear = computed(
  () => messages.value.length > 0 || queue.value.length > 0 || running.value
)

const currentModel = computed(() => resolvedModels.value.find((m) => m.id === model.value))
const currentContextWindow = computed(() => currentModel.value?.contextWindow)
const reasoningLevels = computed(() => currentModel.value?.reasoningLevels ?? [])

const { activePanelCall, panelTabs, panelOpen, openPanel, closeTab, closePanel } = useChatPanel({
  messages,
  toolMap,
  toolIcons: () => toolIcons,
  toolIconMatcher: () => toolIconMatcher
})

const previewOpen = ref(false)
const previewTarget = shallowRef<{ src: string; alt?: string } | null>(null)

const previewImage = (src: string, alt?: string) => {
  if (!src) return
  previewTarget.value = { src, alt }
  previewOpen.value = true
}

/** 本地记录已提交的交互响应，便于流内 AskQuestionRender 立即展示回答摘要 */
const resolvedInteractions = ref<Record<string, ChatInteractionResolution>>({})

watch([() => transport, () => messages.value.length], ([nextTransport, len], [prevTransport]) => {
  if (nextTransport !== prevTransport || len === 0) {
    if (Object.keys(resolvedInteractions.value).length > 0) {
      resolvedInteractions.value = {}
    }
  }
})

const handleRespondInteraction = (id: string, ok: boolean, value?: unknown) => {
  const target = pendingInteractions.value.find((item) => item.id === id)
  const resolution: ChatInteractionResolution = { ok, value }
  const next = { ...resolvedInteractions.value, [id]: resolution }
  const callId =
    target?.callId ?? (target && target.kind !== 'custom' ? target.payload.callId : undefined)
  if (callId) {
    next[callId] = resolution
  }
  resolvedInteractions.value = next
  respondInteraction(id, ok, value)
}

const findToolCallById = (callId: string): ChatToolCall | undefined => {
  for (const msg of messages.value) {
    if (msg.role !== 'assistant') continue
    for (const part of msg.parts) {
      if (part.type === 'tool' && part.toolCall.id === callId) return part.toolCall
    }
  }
  return undefined
}

const formatApprovalReason = (call: ChatToolCall): string => {
  const label = toolMap.value[call.name]?.label ?? call.name
  const summary = summarizeArguments(call.arguments)
  return summary ? `${label} · ${summary}` : label
}

/** 底部停靠区待答提问（取首个挂起的 question 交互） */
const dockedQuestion = computed<ChatQuestionInteraction | undefined>(() =>
  pendingInteractions.value.find(
    (item): item is ChatQuestionInteraction => item.kind === 'question'
  )
)

/** 底部停靠区待审批列表（无显式 reason 时按关联工具调用补全摘要） */
const dockedApprovals = computed<ChatApprovalInteraction[]>(() => {
  const list: ChatApprovalInteraction[] = []
  for (const item of pendingInteractions.value) {
    if (item.kind !== 'approval') continue
    const callId = item.callId ?? item.payload.callId
    const call = !item.payload.reason && callId ? findToolCallById(callId) : undefined
    if (!call) {
      list.push(item)
      continue
    }
    list.push({
      ...item,
      payload: {
        ...item.payload,
        toolName: toolMap.value[call.name]?.label ?? item.payload.toolName,
        reason: formatApprovalReason(call)
      }
    })
  }
  return list
})

/** 汇总所有已停靠交互关联的 callId，通知流内工具卡与提问卡避免重复渲染交互控件 */
const dockedInteractionCallIds = computed<ReadonlySet<string>>(() => {
  const set = new Set<string>()
  const q = dockedQuestion.value
  if (q) {
    const cid = q.callId ?? q.payload.callId
    if (cid) set.add(cid)
  }
  for (const item of dockedApprovals.value) {
    const cid = item.callId ?? item.payload.callId
    if (cid) set.add(cid)
  }
  return set
})

provide(AiChatDIKey, {
  slots,
  tools: toolMap,
  toolIcons: computed(() => toolIcons),
  toolIconMatcher: computed(() => toolIconMatcher),
  rendererProps: computed(() => rendererProps),
  locale: resolvedLocale,
  openPanel,
  previewImage,
  pendingInteractions,
  questionCalls,
  resolvedInteractions,
  respondInteraction: handleRespondInteraction,
  dockInteractions: true,
  dockedInteractionCallIds
})

const layoutRef = useTemplateRef<InstanceType<typeof ULayout>>('layoutRef')
const panelRef = useTemplateRef<InstanceType<typeof UAiSidePanel>>('panelRef')
const containerInlineSize = ref(0)
const panelWidth = ref(PANEL_MIN_WIDTH)
const resizing = ref(false)

/** 窄容器判定（< 680px 时侧边面板降级为抽屉浮层，不占 ULayout 固定列） */
const isNarrow = computed(
  () => containerInlineSize.value > 0 && containerInlineSize.value < NARROW_BREAKPOINT
)
const splitPanel = computed(() => panelOpen.value && !isNarrow.value)

const layoutCols = computed(() => (splitPanel.value ? ['1fr', `${panelWidth.value}px`] : ['1fr']))

const containerWidth = () =>
  containerInlineSize.value || ((layoutRef.value?.$el as HTMLElement | undefined)?.clientWidth ?? 0)

/** 面板默认宽度：平分容器宽度（容器宽度未知时回退 420px） */
const defaultPanelWidth = () => {
  const width = containerWidth()
  return width ? Math.round(width / 2) : 420
}

/** 钳位面板宽度在 [PANEL_MIN_WIDTH, 容器宽 - MAIN_MIN_WIDTH] 区间 */
const clampPanelWidth = (width: number) => {
  const total = containerWidth()
  const maxWidth = total
    ? Math.max(PANEL_MIN_WIDTH, total - MAIN_MIN_WIDTH)
    : Number.MAX_SAFE_INTEGER
  return Math.min(Math.max(width, PANEL_MIN_WIDTH), maxWidth)
}

useResizeObserver({
  targets: computed(() => (layoutRef.value?.$el as HTMLElement | undefined) ?? undefined),
  onResize(entries) {
    const inlineSize = entries[0]?.borderBoxSize?.[0]?.inlineSize
    if (inlineSize != null) {
      containerInlineSize.value = Math.round(inlineSize)
    }
  }
})

// 聚焦到指定了 panelWidth 的工具调用时应用其宽度；面板从关闭到打开且工具未指定宽度时
// 应用默认宽（平分容器宽度）；面板已打开时切换聚焦保持当前宽度（含用户拖拽结果）
watch(activePanelCall, (call, prevCall) => {
  if (!call) return
  const toolWidth = resolveToolMeta(call, toolMap.value)?.panelWidth
  const width = toolWidth ?? (prevCall ? undefined : defaultPanelWidth())
  if (typeof width !== 'number') return
  panelWidth.value = clampPanelWidth(width)
})

// 跟踪分栏态面板实际宽度（含用户拖拽结果）；全屏与窄容器抽屉态跳过回写
useResizeObserver({
  targets: computed(() => (panelRef.value?.$el as HTMLElement | undefined) ?? undefined),
  onResize(entries) {
    if (panelRef.value?.fullscreen || isNarrow.value) return
    const inlineSize = entries[0]?.borderBoxSize?.[0]?.inlineSize
    if (!inlineSize) return
    const width = Math.round(inlineSize)
    if (Math.abs(width - panelWidth.value) < 2) return
    panelWidth.value = width
  }
})

const composerRef = useTemplateRef<InstanceType<typeof UAiComposer>>('composerRef')
const composerAttachments = ref<ChatAttachment[]>([])

const { editingSuccessor, startEdit, submitOrSend } = useQueueEditor({
  queue,
  removeQueued,
  enqueue,
  composer: composerRef,
  attachments: composerAttachments,
  send
})

const handleSend = (content: string, attachments: ChatAttachment[]) => {
  if (readonly) return
  submitOrSend(content, attachments)
}

const handleClear = () => {
  editingSuccessor.value = undefined
  clear()
}

defineExpose<_AiChatExposed>({
  send,
  abort,
  regenerate,
  editAndResend,
  clear: handleClear,
  error,
  pendingInteractions,
  respondInteraction: handleRespondInteraction,
  tokenUsage,
  lastTurnUsage,
  queue,
  startQueued,
  removeQueued,
  enqueue
})
</script>
