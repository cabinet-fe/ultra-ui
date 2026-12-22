<template>
  <div
    :class="[
      cls.e('welcome'),
      bem.is('working', isWorking),
      bem.is('empty', !isWorking && isEmpty)
    ]"
  >
    <slot v-if="!isWorking && $slots.welcome" name="welcome" />
    <div v-else :class="cls.e('welcome-inner')">
      <UAiOrb ref="orb" :size="orbSize" :status="orbStatus" />
      <div v-if="isWorking" :class="cls.e('working')">
        <template v-if="running">
          <span :class="[cls.e('working-text'), 'u-shine']">工作中…</span>
          <AiElapsedTimer
            :class="cls.e('working-time')"
            :running="running"
            :start-at="workStartAt"
          />
        </template>
        <span v-else-if="lastTurnDuration != null" :class="cls.e('working-time')">
          用时 {{ formatDuration(lastTurnDuration) }}
        </span>
      </div>
      <template v-else>
        <div v-if="isEmpty && welcomeTitle" :class="cls.e('welcome-title')">
          {{ welcomeTitle }}
        </div>
        <Transition :name="cls.em('welcome', 'fade')">
          <div
            v-if="displayItems.length"
            ref="items"
            :class="[cls.e('welcome-items'), bem.is('single', displayItems.length === 1)]"
            @wheel="handleItemsWheel"
          >
            <button
              v-for="(item, index) in displayItems"
              :key="`${index}-${item}`"
              type="button"
              :class="cls.e('welcome-item')"
              :disabled="readonly"
              :title="item"
              @click="!readonly && emit('welcome-click', item)"
            >
              <span :class="cls.e('welcome-item-text')">{{ item }}</span>
              <UIcon v-if="isEmpty" :class="cls.e('welcome-item-arrow')"><ArrowRight /></UIcon>
            </button>
          </div>
        </Transition>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { last } from '@cat-kit/core'
import { UIcon } from '@veltra/desktop'
import { ArrowRight } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  ref,
  useTemplateRef,
  watch
} from 'vue'

import { getMessageText } from '../../chat/message-helpers'
import type { ChatMessage } from '../../chat/types'
import AiElapsedTimer from '../_shared/elapsed-timer.vue'
import { formatDuration } from '../_shared/format-duration'
import type { AiOrbExposed, AiOrbReaction, AiOrbStatus } from '../_shared/orb/types'
import { isActiveStatus } from '../_shared/tool-call-brief'

defineOptions({ name: 'UAiMessageListWelcomeBar' })

const UAiOrb = defineAsyncComponent(() => import('../_shared/orb/ai-orb.vue'))

/** 粒子球直径（px） */
const ORB_SIZE = 30
/** 空会话欢迎态粒子球直径（px） */
const ORB_SIZE_EMPTY = 42
/** 生成结束 / 失败后工作态短暂停留，播完表情与耗时再恢复空闲态 */
const WORKING_LINGER_MS = 2500

const {
  messages,
  welcome,
  welcomeTitle,
  suggestions,
  getSuggestions,
  running = false,
  readonly = false,
  lastTurnDuration
} = defineProps<{
  messages: ChatMessage[]
  welcome?: string | string[]
  welcomeTitle?: string
  suggestions?: string[]
  getSuggestions?: (messages: ChatMessage[]) => Promise<string[]>
  running?: boolean
  readonly?: boolean
  lastTurnDuration?: number
}>()

const emit = defineEmits<{ (e: 'welcome-click', text: string): void }>()

defineSlots<{ welcome(): unknown }>()

const cls = bem('ai-message-list')

const isEmpty = computed(() => messages.length === 0)

const welcomeItems = computed(() => {
  if (!welcome) return []
  return (Array.isArray(welcome) ? welcome : [welcome]).filter(Boolean)
})

/** getSuggestions 异步返回的动态追问（与外部受控 suggestions 分离，外部优先） */
const autoSuggestions = ref<string[]>([])
let suggestSeq = 0

/**
 * 当前展示的快捷提问：
 * - 空会话：静态 welcome
 * - 有消息：优先外部 suggestions，其次 getSuggestions 异步结果；都未配置时留空（只留粒子球）
 */
const displayItems = computed(() => {
  if (isEmpty.value) return welcomeItems.value
  if (suggestions !== undefined) return suggestions.filter(Boolean)
  return autoSuggestions.value
})

const itemsRef = useTemplateRef<HTMLDivElement>('items')

const handleItemsWheel = (e: WheelEvent) => {
  if (isEmpty.value) return
  const el = itemsRef.value
  if (!el || el.scrollWidth <= el.clientWidth) return
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
    el.scrollLeft += e.deltaY
    e.preventDefault()
  }
}

const finishing = ref(false)
const workStartAt = ref<number>()
let finishTimer: ReturnType<typeof setTimeout> | undefined

const isWorking = computed(() => Boolean(running || finishing.value))
const orbSize = computed(() => (!isWorking.value && isEmpty.value ? ORB_SIZE_EMPTY : ORB_SIZE))

const orbRef = useTemplateRef<AiOrbExposed>('orb')

/** 工具调用失败的 id 去重集合：同一次失败只播一次沮丧表情 */
const reactedToolErrorIds = new Set<string>()

/** 工具调用失败的轻量指纹（错误数 + 最后一个错误 id）：避免每个 delta 都分配完整 id 列表 */
const toolErrorFingerprint = computed(() => {
  let count = 0
  let lastId = ''
  for (const msg of messages) {
    if (msg.role !== 'assistant') continue
    for (const part of msg.parts) {
      if (part.type === 'tool' && part.toolCall.status === 'error') {
        count += 1
        lastId = part.toolCall.id
      }
    }
  }
  return `${count}|${lastId}`
})

// 工具调用失败 → 粒子球抖动熄暗（frustrated）；仅指纹变化时进回调，同一失败只 react 一次
watch(toolErrorFingerprint, () => {
  for (const msg of messages) {
    if (msg.role !== 'assistant') continue
    for (const part of msg.parts) {
      if (part.type !== 'tool') continue
      const call = part.toolCall
      if (call.status !== 'error' || reactedToolErrorIds.has(call.id)) continue
      reactedToolErrorIds.add(call.id)
      orbRef.value?.react('frustrated')
    }
  }
})

/**
 * 粒子球状态：空闲或收尾停留 → idle；工具调用进行中（流式参数 / 排队 / 待确认 / 执行中）→ tool-calling；
 * 正文输出中 → speaking；其余生成阶段（思考等）→ thinking
 */
const orbStatus = computed<AiOrbStatus>(() => {
  if (!running) return 'idle'
  const latest = last(messages)
  if (latest?.role !== 'assistant' || latest.status !== 'streaming') return 'thinking'
  const calling = latest.parts.some(
    (part) =>
      part.type === 'tool' &&
      (isActiveStatus(part.toolCall.status) || part.toolCall.status === 'awaiting-confirm')
  )
  if (calling) return 'tool-calling'
  return getMessageText(latest) ? 'speaking' : 'thinking'
})

const fetchAutoSuggestions = () => {
  if (suggestions !== undefined || !getSuggestions) return
  const latest = last(messages)
  if (latest?.role !== 'assistant' || latest.status !== 'done') return

  const seq = ++suggestSeq
  void getSuggestions(messages)
    .then((result) => {
      if (seq !== suggestSeq || running) return
      autoSuggestions.value = Array.isArray(result) ? result.filter(Boolean) : []
    })
    .catch(() => {
      if (seq === suggestSeq) autoSuggestions.value = []
    })
}

watch(
  () => running,
  (isRunning, prev) => {
    if (isRunning) {
      clearTimeout(finishTimer)
      finishing.value = false
      workStartAt.value = Date.now()
      suggestSeq += 1
      autoSuggestions.value = []
      return
    }
    if (!prev) return

    // 清除会话后列表已空：跳过结束停留，立刻恢复欢迎语
    if (messages.length === 0) {
      finishing.value = false
      return
    }

    finishing.value = true
    const latest = last(messages)
    let reaction: AiOrbReaction | undefined
    if (latest?.role === 'assistant') {
      if (latest.status === 'done') reaction = 'happy'
      else if (latest.status === 'error') reaction = 'frustrated'
    }
    if (reaction) {
      nextTick(() => orbRef.value?.react(reaction))
    }
    fetchAutoSuggestions()
    finishTimer = setTimeout(() => {
      finishing.value = false
    }, WORKING_LINGER_MS)
  },
  { immediate: true }
)

watch(
  () => messages.length,
  (len) => {
    if (len > 0) return
    clearTimeout(finishTimer)
    reactedToolErrorIds.clear()
    suggestSeq += 1
    autoSuggestions.value = []
    finishing.value = false
  }
)

onBeforeUnmount(() => {
  clearTimeout(finishTimer)
  suggestSeq += 1
})
</script>
