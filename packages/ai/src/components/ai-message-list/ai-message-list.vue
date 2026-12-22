<template>
  <div :class="cls.b">
    <UScroll
      ref="scrollRef"
      :class="cls.e('scroll')"
      :content-class="cls.e('content')"
      @scroll="handleScroll"
      @resize="handleScrollResize"
      @wheel.passive="handleWheel"
      @pointerdown="handlePointerDown"
      @touchstart.passive="handleTouchStart"
      @keydown="handleKeyDown"
    >
      <div
        v-for="turn in turns"
        :key="turn.key"
        :data-turn="turn.key"
        :class="[cls.e('turn'), bem.is('settled', !turn.live)]"
      >
        <UAiBubble
          v-if="turn.userMsg"
          :message="turn.userMsg"
          :editable="!readonly && !running"
          :renderer-props="resolvedRendererProps"
          @edit="(content, attachments) => emit('edit', turn.userMsg!.id, content, attachments)"
          @preview-image="handlePreviewImage"
        />

        <template v-for="(segment, segIndex) in turn.segments" :key="segment.key">
          <UAiStepGroup
            v-if="segment.steps.length || segment.processItems?.length"
            :steps="segment.steps"
            :live="turn.live && segIndex === turn.segments.length - 1 && !segment.blocks.length"
            :end-status="
              segIndex === turn.segments.length - 1 && !segment.blocks.length
                ? turn.tailEndStatus
                : undefined
            "
            :tools="toolMap"
            :tool-icons="resolvedToolIcons"
            :tool-icon-matcher="resolvedToolIconMatcher"
            @respond="(id, approved) => emit('respond', id, approved)"
            @open-panel="handleOpenPanel"
          >
            <template v-if="segment.processItems?.length" #default>
              <template v-for="item in segment.processItems" :key="item.key">
                <UAiReasoning
                  v-if="item.kind === 'reasoning'"
                  :content="item.part.text"
                  :thinking="false"
                  :duration-ms="item.part.durationMs"
                />
                <UAiToolCall
                  v-else-if="item.kind === 'tool'"
                  :tool-call="item.toolCall"
                  :tool="resolveToolMeta(item.toolCall, toolMap)"
                  :tool-icons="resolvedToolIcons"
                  :tool-icon-matcher="resolvedToolIconMatcher"
                  @respond="(approved) => emit('respond', item.toolCall.id, approved)"
                  @open-panel="handleOpenPanel"
                />
                <MessageParts
                  v-else
                  :blocks="[item]"
                  process-mode
                  :tools="toolMap"
                  :tool-icons="resolvedToolIcons"
                  :tool-icon-matcher="resolvedToolIconMatcher"
                  :renderer-props="resolvedRendererProps"
                  @respond="(id, approved) => emit('respond', id, approved)"
                  @open-panel="handleOpenPanel"
                  @preview-image="handlePreviewImage"
                />
              </template>
            </template>
          </UAiStepGroup>

          <MessageParts
            v-if="segment.blocks.length"
            :blocks="segment.blocks"
            :is-last-turn="turn.isLast"
            :live="turn.live"
            :final-msg="turn.finalMsg"
            :readonly="readonly"
            :duration-ms="turnDurationOf(turn)"
            :tools="toolMap"
            :tool-icons="resolvedToolIcons"
            :tool-icon-matcher="resolvedToolIconMatcher"
            :renderer-props="resolvedRendererProps"
            @respond="(id, approved) => emit('respond', id, approved)"
            @open-panel="handleOpenPanel"
            @regenerate="(id) => emit('regenerate', id)"
            @preview-image="handlePreviewImage"
          />
        </template>

        <!-- 末条消息无正文且终态为出错/中止/终结工具：状态行与操作区的载体 -->
        <UAiBubble
          v-if="turn.tailStatusMsg"
          :message="turn.tailStatusMsg"
          :is-last="turn.isLast"
          :show-regenerate="!readonly && turn.isLast"
          :duration-ms="turnDurationOf(turn)"
          :renderer-props="resolvedRendererProps"
          @regenerate="emit('regenerate', turn.tailStatusMsg.id)"
          @preview-image="handlePreviewImage"
        />
      </div>
    </UScroll>

    <WelcomeBar
      v-if="showWelcome"
      :messages="messages"
      :welcome="welcome"
      :welcome-title="welcomeTitle"
      :suggestions="suggestions"
      :get-suggestions="getSuggestions"
      :running="running"
      :readonly="readonly"
      :last-turn-duration="lastTurnDuration"
      @welcome-click="(text) => emit('welcome-click', text)"
    >
      <template v-if="$slots.welcome" #welcome>
        <slot name="welcome" />
      </template>
    </WelcomeBar>

    <Transition :name="cls.em('to-latest', 'fade')">
      <button
        v-if="showToLatest"
        type="button"
        :class="cls.e('to-latest')"
        :title="resolvedLocale.scrollToBottom"
        :aria-label="resolvedLocale.scrollToBottom"
        @click="scrollToLatest"
      >
        <UIcon><ArrowDown /></UIcon>
      </button>
    </Transition>

    <UAiSessionNav
      v-if="showNavigator"
      :class="cls.e('nav')"
      placement="left"
      :items="navigatorItems"
      :active-key="activeTurnKey"
      :scrollable="scrollable"
      @jump="jumpToTurn"
    />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { last } from '@cat-kit/core'
import { UIcon, UScroll, type ScrollPosition } from '@veltra/desktop'
import { ArrowDown } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import {
  computed,
  inject,
  nextTick,
  provide,
  shallowRef,
  useSlots,
  useTemplateRef,
  watch,
  type Slots
} from 'vue'

import type { ChatToolCall } from '../../chat/types'
import type {
  _AiMessageListExposed,
  AiMessageListEmits,
  AiMessageListProps,
  AiSessionNavItem
} from '../../types'
import { AiChatDIKey, useAiLocale } from '../_shared/di'
import { normalizeToolsMap, resolveToolMeta } from '../_shared/tool-call-brief'
import { clipText } from '../_shared/tool-format'
import { useStickScroll } from '../_shared/use-stick-scroll'
import { UAiBubble } from '../ai-bubble'
import { UAiReasoning } from '../ai-reasoning'
import { UAiSessionNav } from '../ai-session-nav'
import { UAiStepGroup } from '../ai-step-group'
import { UAiToolCall } from '../ai-tool-call'
import MessageParts from './message-parts.vue'
import { buildTurns, type ChatTurn } from './turn-model'
import { useTurnNavigator } from './use-turn-navigator'
import WelcomeBar from './welcome-bar.vue'

defineOptions({ name: 'UAiMessageList' })

const {
  messages,
  welcome,
  welcomeTitle,
  suggestions,
  getSuggestions,
  running = false,
  readonly = false,
  showWelcome = true,
  showNavigator = true,
  tools,
  toolIcons,
  toolIconMatcher,
  locale,
  rendererProps
} = defineProps<AiMessageListProps>()

const emit = defineEmits<AiMessageListEmits>()

defineSlots<{
  /** 空闲欢迎区插槽（工作中自动切换为原位工作态），无作用域参数 */
  welcome(): unknown
  /** 按工具名自定义工具结果展示，如 tool-getWeather */
  [name: `tool-${string}`]: (scope: {
    toolCall: ChatToolCall
    args: Record<string, unknown> | undefined
    result: unknown
  }) => unknown
}>()

const cls = bem('ai-message-list')
const parentDi = inject(AiChatDIKey, undefined)
const slots = useSlots()

/** 合并自身插槽与父级 DI 插槽（自身优先），保证独立挂载与嵌套透传下 tool-* 插槽均可达 */
const mergedSlotsProxy: Slots = new Proxy(slots, {
  get(target, prop, receiver) {
    if (typeof prop === 'string' && prop !== '_' && !prop.startsWith('$')) {
      return target[prop] ?? parentDi?.slots?.[prop]
    }
    return Reflect.get(target, prop, receiver)
  },
  has(target, prop) {
    if (typeof prop === 'string' && prop !== '_' && !prop.startsWith('$')) {
      return prop in target || Boolean(parentDi?.slots && prop in parentDi.slots)
    }
    return Reflect.has(target, prop)
  },
  ownKeys(target) {
    const keys = new Set<string | symbol>(Reflect.ownKeys(target))
    if (parentDi?.slots) {
      for (const key of Reflect.ownKeys(parentDi.slots)) keys.add(key)
    }
    return [...keys]
  },
  getOwnPropertyDescriptor(target, prop) {
    if (typeof prop === 'string' && prop !== '_' && !prop.startsWith('$')) {
      if (prop in target) return Reflect.getOwnPropertyDescriptor(target, prop)
      if (parentDi?.slots && prop in parentDi.slots) {
        return Reflect.getOwnPropertyDescriptor(parentDi.slots, prop)
      }
    }
    return Reflect.getOwnPropertyDescriptor(target, prop)
  }
})

const toolMap = computed(() => normalizeToolsMap(tools) ?? parentDi?.tools?.value ?? {})
const resolvedToolIcons = computed(() => toolIcons ?? parentDi?.toolIcons?.value)
const resolvedToolIconMatcher = computed(() => toolIconMatcher ?? parentDi?.toolIconMatcher?.value)
const resolvedRendererProps = computed(() => rendererProps ?? parentDi?.rendererProps?.value)
const resolvedLocale = useAiLocale(() => locale)

const handleOpenPanel = (toolCallId: string) => {
  emit('open-panel', toolCallId)
}

const handlePreviewImage = (src: string, alt?: string) => {
  emit('preview-image', src, alt)
}

provide(AiChatDIKey, {
  ...parentDi,
  slots: mergedSlotsProxy,
  tools: toolMap,
  toolIcons: resolvedToolIcons,
  toolIconMatcher: resolvedToolIconMatcher,
  rendererProps: resolvedRendererProps,
  locale: resolvedLocale,
  openPanel: handleOpenPanel,
  previewImage: handlePreviewImage
})

const isReplyToolFn = computed(() => {
  const map = toolMap.value
  const qCalls = parentDi?.questionCalls?.value
  return (call: ChatToolCall) =>
    resolveToolMeta(call, map)?.renderTo === 'reply' || Boolean(qCalls?.[call.id])
})

const turns = computed<ChatTurn[]>(() =>
  buildTurns(messages, { running, isReplyTool: isReplyToolFn.value })
)

/** 各轮次实时耗时回退表（消息自身无持久化 durationMs 时兜底） */
const turnDurations = shallowRef(new Map<string, number>())
let workStartAt = 0

watch(
  () => running,
  (isRunning, prev) => {
    if (isRunning) {
      workStartAt = Date.now()
      return
    }
    if (!prev) return
    const latest = last(turns.value)
    if (latest && workStartAt > 0) {
      const next = new Map(turnDurations.value)
      next.set(latest.key, Date.now() - workStartAt)
      turnDurations.value = next
    }
  }
)

watch(
  () => messages.length,
  (len) => {
    if (len === 0 && turnDurations.value.size > 0) {
      turnDurations.value = new Map()
    }
  }
)

const turnDurationOf = (turn: ChatTurn) =>
  !turn.live ? (turn.finalMsg?.durationMs ?? turnDurations.value.get(turn.key)) : undefined

const lastTurnDuration = computed(() => {
  const latest = last(turns.value)
  return latest ? turnDurationOf(latest) : undefined
})

const scrollRef = useTemplateRef<InstanceType<typeof UScroll>>('scrollRef')

const {
  stuck: stickToBottom,
  handleScroll: handleStickScroll,
  handleWheel,
  handlePointerDown,
  handleTouchStart,
  handleKeyDown,
  scrollToBottomIfStuck
} = useStickScroll({
  getScroller: () => scrollRef.value ?? undefined,
  bottomThreshold: 60,
  directionAware: true,
  observeContent: () => scrollRef.value?.contentRef ?? undefined
})

const showToLatest = computed(() => !stickToBottom.value && messages.length > 0)

const navigatorItems = computed<AiSessionNavItem[]>(() =>
  turns.value.map((turn, index) => {
    const rawQuestion = turn.userMsg?.content?.trim()
    return {
      key: turn.key,
      index,
      question: rawQuestion ? clipText(rawQuestion, 36) : '（无提问）',
      answer: turn.answerPreview ? clipText(turn.answerPreview, 48) : undefined
    }
  })
)

const { activeTurnKey, scrollable, updateScrollable, jumpToTurn } = useTurnNavigator({
  getContainer: () => scrollRef.value?.containerRef ?? undefined,
  turnKeys: () => turns.value.map((t) => t.key),
  enabled: () => showNavigator,
  onBeforeJump: () => {
    stickToBottom.value = false
  }
})

const handleScrollResize = () => {
  updateScrollable()
}

const handleScroll = (position: Required<ScrollPosition>) => {
  handleStickScroll(position)
  updateScrollable(position)
}

const scrollToLatest = async () => {
  stickToBottom.value = true
  await nextTick()
  scrollRef.value?.scrollTo({ y: Number.MAX_SAFE_INTEGER })
}

// 新消息加入（尤其是用户发出新提问）时恢复吸底并滚到底部；流式内容撑高交由 observeContent 自动吸底
watch(
  () => [messages.length, last(messages)?.id] as const,
  async () => {
    if (last(messages)?.role === 'user') stickToBottom.value = true
    await scrollToBottomIfStuck()
  }
)

defineExpose<_AiMessageListExposed>({ scrollToLatest, jumpToTurn })
</script>
