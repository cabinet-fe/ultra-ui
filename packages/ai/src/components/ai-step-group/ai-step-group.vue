<template>
  <div :class="[cls.b, bem.is('expanded', expanded), bem.is('settled', !live)]">
    <button type="button" :class="cls.e('bar')" :aria-expanded="expanded" @click="toggle">
      <slot
        name="header"
        :steps="steps"
        :live="live"
        :expanded="expanded"
        :current-step="currentStep"
        :active-tools="activeTools"
        :settled-title="settledTitle"
      >
        <!-- 走马灯：新步骤从下方进入、旧步骤向上离开；同一步骤内部更新原地响应不触发切换 -->
        <Transition :name="cls.m('swap')">
          <div v-if="isParallelActive" key="parallel-active" :class="cls.e('view')">
            <UIcon :class="[cls.e('icon'), 'is-active']">
              <component :is="headerIcon" />
            </UIcon>
            <span :class="[cls.e('title'), 'u-shine']">
              正在执行 {{ activeTools.length }} 个工具
            </span>
            <span :class="cls.e('text')">· {{ parallelToolNames }}</span>
          </div>
          <div v-else-if="live && currentStep" :key="currentStep.key" :class="cls.e('view')">
            <template v-if="currentStep.kind === 'reasoning'">
              <ThinkingIcon active :class="cls.e('icon')" />
              <span :class="[cls.e('title'), 'u-shine']">{{ locale.thinking }}…</span>
              <span v-if="latestReasoningLine" :class="cls.e('text')">
                {{ latestReasoningLine }}
              </span>
            </template>
            <template v-else>
              <UIcon :class="[cls.e('icon'), statusClass]">
                <component :is="headerIcon" />
              </UIcon>
              <span :class="[cls.e('title'), isActive && 'u-shine']">{{ toolTitle }}</span>
              <span v-if="summary" :class="cls.e('text')">{{ summary }}</span>
            </template>
          </div>
          <div v-else :key="`settled:${endStatus ?? 'done'}`" :class="cls.e('view')">
            <UIcon :class="[cls.e('icon'), endStatus ? 'is-danger' : 'is-success']">
              <CircleClose v-if="endStatus" />
              <CircleCheck v-else />
            </UIcon>
            <span :class="cls.e('title')">{{ settledTitle }}</span>
          </div>
        </Transition>
        <span v-if="steps.length > 1" :class="cls.e('count')">{{ steps.length }} 步</span>
        <UIcon :class="cls.e('chevron')"><ArrowRight /></UIcon>
      </slot>
    </button>

    <div v-if="expanded" :class="cls.e('content')">
      <slot :steps="steps">
        <template v-for="(step, index) in steps" :key="step.key">
          <slot name="step" :step="step" :index="index">
            <UAiReasoning
              v-if="step.kind === 'reasoning'"
              :content="step.part.text"
              :thinking="Boolean(step.part.streaming)"
              :duration-ms="step.part.durationMs"
            />
            <UAiToolCall
              v-else
              :tool-call="step.toolCall"
              :tool="resolveToolMeta(step.toolCall, resolvedToolMap)"
              :tool-icons="resolvedToolIcons"
              :tool-icon-matcher="resolvedToolIconMatcher"
              @respond="(approved) => emit('respond', step.toolCall.id, approved)"
              @open-panel="handleOpenPanel"
            />
          </slot>
        </template>
      </slot>
    </div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { last } from '@cat-kit/core'
import { UIcon } from '@veltra/desktop'
import { ArrowRight, CircleCheck, CircleClose } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, inject } from 'vue'

import type { AiStepGroupEmits, AiStepGroupProps, AiStepItem } from '../../types'
import { AiChatDIKey, useAiLocale } from '../_shared/di'
import ThinkingIcon from '../_shared/thinking-icon.vue'
import {
  isActiveStatus,
  isSettledStatus,
  normalizeToolsMap,
  resolveToolLabel,
  resolveToolMeta,
  toolNeedsInteraction,
  useToolCallBrief
} from '../_shared/tool-call-brief'
import { lastNonEmptyLine } from '../_shared/tool-format'
import { useAutoDisclosure } from '../_shared/use-auto-disclosure'
import { useStreamThrottle } from '../_shared/use-stream-throttle'
import { UAiReasoning } from '../ai-reasoning'
import { UAiToolCall } from '../ai-tool-call'

defineOptions({ name: 'UAiStepGroup' })

const {
  steps,
  live = false,
  endStatus,
  tools,
  toolIcons,
  toolIconMatcher,
  defaultExpanded = undefined
} = defineProps<AiStepGroupProps>()

const emit = defineEmits<AiStepGroupEmits>()

defineSlots<{
  /** 自定义步骤行折叠头 */
  header(scope: {
    steps: AiStepItem[]
    live: boolean
    expanded: boolean
    currentStep?: AiStepItem
    activeTools: Extract<AiStepItem, { kind: 'tool' }>[]
    settledTitle: string
  }): unknown
  /** 自定义步骤列表内容（覆盖默认步骤渲染） */
  default(scope: { steps: AiStepItem[] }): unknown
  /** 自定义单个步骤项渲染 */
  step(scope: { step: AiStepItem; index: number }): unknown
}>()

const cls = bem('ai-step-group')
const di = inject(AiChatDIKey, undefined)
const locale = useAiLocale()

const resolvedToolMap = computed(() => normalizeToolsMap(tools) ?? di?.tools?.value)
const resolvedToolIcons = computed(() => toolIcons ?? di?.toolIcons?.value)
const resolvedToolIconMatcher = computed(() => toolIconMatcher ?? di?.toolIconMatcher?.value)

/** 单步是否已落定 */
const isStepSettled = (step: AiStepItem): boolean => {
  if (step.kind === 'tool') return isSettledStatus(step.toolCall.status)
  return !step.part.streaming
}

/** 当前所有活跃中的工具步骤（用于并行多工具摘要） */
const activeTools = computed(() =>
  steps.filter(
    (step): step is Extract<AiStepItem, { kind: 'tool' }> =>
      step.kind === 'tool' && isActiveStatus(step.toolCall.status)
  )
)

const isParallelActive = computed(() => live && activeTools.value.length >= 2)

const parallelToolNames = computed(() =>
  activeTools.value
    .map((step) =>
      resolveToolLabel(step.toolCall, resolveToolMeta(step.toolCall, resolvedToolMap.value))
    )
    .join('、')
)

/** 当前步骤：第一个未落定的步骤；全部落定取最后一个 */
const currentStep = computed<AiStepItem | undefined>(() => {
  if (!steps.length) return undefined
  return steps.find((step) => !isStepSettled(step)) ?? last(steps)
})

/** 当前工具步的调用（并行态取首个活跃工具图标，思考步时为 undefined） */
const currentToolCall = computed(() => {
  if (isParallelActive.value) return activeTools.value[0]?.toolCall
  const step = currentStep.value
  return step?.kind === 'tool' ? step.toolCall : undefined
})

const { isActive, statusClass, headerIcon, toolTitle, summary } = useToolCallBrief(
  currentToolCall,
  {
    tools: () => resolvedToolMap.value,
    toolIcons: () => resolvedToolIcons.value,
    toolIconMatcher: () => resolvedToolIconMatcher.value
  }
)

const settledTitle = computed(() => {
  if (endStatus === 'error') return '出错了'
  if (endStatus === 'aborted') return '已停止'
  return steps.length ? locale.value.completedSteps(steps.length) : '已完成'
})

/** 是否应自动展开列表：与卡片共用 toolNeedsInteraction 单一入口；
 * 由宿主底部固定停靠授权时不再自动展开，独立挂载时 expandOnConfirm 确保确认按钮可达 */
const needsExpand = computed(() => {
  if (!live) return false
  return steps.some(
    (step) =>
      step.kind === 'tool' &&
      toolNeedsInteraction(step.toolCall, {
        tool: resolveToolMeta(step.toolCall, resolvedToolMap.value),
        di,
        expandOnConfirm: !di?.dockInteractions
      })
  )
})

const { expanded, toggle } = useAutoDisclosure({
  autoExpanded: () => needsExpand.value,
  defaultExpanded
})

const rawReasoning = computed(() => {
  const step = currentStep.value
  if (!step || step.kind !== 'reasoning' || expanded.value || !step.part.streaming) return ''
  return step.part.text
})

const throttledReasoning = useStreamThrottle(
  () => rawReasoning.value,
  () => Boolean(rawReasoning.value)
)

/** 行内右侧滚动展示的最新一行思考：取最后一行非空文本，随流式输出节流刷新 */
const latestReasoningLine = computed(() => lastNonEmptyLine(throttledReasoning.value))

const handleOpenPanel = (toolCallId: string) => {
  emit('open-panel', toolCallId)
}
</script>
