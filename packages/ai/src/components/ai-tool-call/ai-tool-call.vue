<template>
  <UCollapseItem
    v-model="isExpanded"
    :class="[cls.b, bem.is(toolCall.status), bem.is('empty-body', !hasBody)]"
    :disabled="!hasBody"
    :destroy-on-collapse="destroyOnCollapse"
  >
    <template #header>
      <UIcon :class="[cls.e('status'), statusClass]">
        <component :is="headerIcon" />
      </UIcon>
      <span :class="[cls.e('name'), isActive && 'u-shine']">{{ toolTitle }}</span>
      <span v-if="summary" :class="cls.e('summary')">{{ summary }}</span>
      <span v-if="toolCall.durationMs != null" :class="cls.e('duration')">
        {{ formatDuration(toolCall.durationMs) }}
      </span>
      <slot name="header-extra" :tool-call="toolCall" />
      <span
        v-if="showInlineConfirm"
        :class="cls.e('confirm')"
        @click.stop
        @keydown.enter.stop
        @keydown.space.stop
      >
        <UButton size="small" type="primary" @click="emit('respond', true)">
          {{ locale.approve }}
        </UButton>
        <UButton size="small" text @click="emit('respond', false)">
          {{ locale.reject }}
        </UButton>
      </span>
      <span v-else-if="toolCall.status === 'awaiting-confirm'" :class="cls.e('confirm-hint')">
        待确认
      </span>
    </template>

    <slot v-if="hasBody" :tool-call="toolCall" :args="parsedArgs" :result="parsedResult">
      <div v-if="isPanel" :class="cls.e('panel-entry')">
        <span :class="cls.e('panel-hint')">内容展示在右侧面板</span>
        <UButton size="small" text type="primary" @click="handleOpenPanel">
          {{ locale.viewPanel }}
        </UButton>
      </div>
      <!-- 自定义渲染：meta.render / tool-<name> 插槽在全状态优先于通用工具视图；
           reply 工具的自定义渲染在回复流，卡片 body 只留默认参数/结果（展开列表用于回溯过程） -->
      <component
        :is="tool.render"
        v-else-if="tool?.render && !isReply"
        :tool-call="toolCall"
        :args="parsedArgs"
        :result="parsedResult"
      />
      <component :is="slotBody" v-else-if="slotBody && !isReply" />
      <template v-else>
        <pre v-if="showParamsSection" :class="cls.e('data')">{{ formattedArgs }}</pre>
        <pre
          v-if="formattedResult"
          :class="[cls.e('data'), bem.is('error', toolCall.status === 'error')]"
          >{{ formattedResult }}</pre>
        <pre v-if="formattedView" :class="cls.e('data')">{{ formattedView }}</pre>
      </template>
    </slot>
  </UCollapseItem>
</template>

<script lang="ts" setup>
import './style'
import { UButton, UCollapseItem, UIcon } from '@veltra/desktop'
import { bem } from '@veltra/utils'
import { computed, inject } from 'vue'

import type { ChatToolCall } from '../../chat/types'
import type { AiToolCallEmits, AiToolCallProps } from '../../types'
import { AiChatDIKey, useAiLocale } from '../_shared/di'
import { formatDuration } from '../_shared/format-duration'
import {
  cardHasBody,
  isSettledStatus,
  toolNeedsInteraction,
  useToolCallBrief
} from '../_shared/tool-call-brief'
import { formatToolData, isSummarizedInHeader } from '../_shared/tool-format'
import { useAutoDisclosure } from '../_shared/use-auto-disclosure'

defineOptions({ name: 'UAiToolCall' })

const {
  toolCall,
  tool: toolProp,
  toolIcons,
  toolIconMatcher,
  defaultExpanded = undefined
} = defineProps<AiToolCallProps>()

const emit = defineEmits<AiToolCallEmits>()

const slots = defineSlots<{
  /** 头部附加内容插槽 */
  'header-extra'(scope: { toolCall: ChatToolCall }): unknown
  /** 自定义工具体插槽（传入后替换整个默认 body） */
  default(scope: {
    toolCall: ChatToolCall
    args: Record<string, unknown> | undefined
    result: unknown
  }): unknown
}>()

const cls = bem('ai-tool-call')
const di = inject(AiChatDIKey, undefined)
const locale = useAiLocale()

/** 头部摘要与强类型参数/结果共用视图模型（单次 JSON 解析） */
const { tool, isActive, statusClass, headerIcon, toolTitle, parsedArgs, parsedResult, summary } =
  useToolCallBrief(() => toolCall, {
    tool: () => toolProp,
    toolIcons: () => toolIcons,
    toolIconMatcher: () => toolIconMatcher
  })

/** 面板工具：render 展示在右侧侧边面板，卡片 body 仅保留「查看面板」入口 */
const isPanel = computed(() => tool.value?.renderTo === 'panel')

/** reply 工具：render 展示在回复流（消息块），卡片 body 不再重复渲染自定义内容 */
const isReply = computed(() => tool.value?.renderTo === 'reply')

/** 是否存在自定义插槽（组件默认插槽或宿主注入的 tool-<name> 动态插槽） */
const hasCustomSlot = computed(() => Boolean(slots.default || di?.slots?.[`tool-${toolCall.name}`]))

/** 卡片内是否存在自定义展示（自定义 render 或插槽，且非 reply 工具） */
const hasCustomInCard = computed(
  () => !isReply.value && Boolean(tool.value?.render || hasCustomSlot.value)
)

/** 完成后是否自动折叠：自定义卡片默认保持展开，panel 工具与通用卡片默认收起 */
const shouldAutoCollapse = computed(
  () => tool.value?.autoCollapse ?? (isPanel.value || !hasCustomInCard.value)
)

/** 展开态是否存在可展示内容；无内容时禁用展开并隐藏箭头 */
const hasBody = computed(() =>
  cardHasBody(toolCall, tool.value, {
    hasCustomSlot: hasCustomSlot.value,
    di,
    parsedArgs: parsedArgs.value
  })
)

/** 是否在卡片顶部展示内联审批按钮（独立挂载且未被宿主底部停靠承接） */
const showInlineConfirm = computed(
  () =>
    toolCall.status === 'awaiting-confirm' &&
    !di?.dockInteractions &&
    !di?.dockedInteractionCallIds?.value.has(toolCall.id)
)

/** 单标量参数已被头部摘要逐字覆盖（或本身为空），body 不再重复展示参数块 */
const showParamsSection = computed(
  () => Boolean(toolCall.arguments) && !isSummarizedInHeader(parsedArgs.value ?? toolCall.arguments)
)

const formattedArgs = computed(() => formatToolData(toolCall.arguments))

const formattedResult = computed(() => {
  const raw = toolCall.error ?? toolCall.result
  if (raw == null || raw.trim() === '') return undefined
  return formatToolData(raw)
})

const formattedView = computed(() => {
  if (toolCall.view == null) return undefined
  const formatted = formatToolData(toolCall.view)
  return formatted.trim() ? formatted : undefined
})

/** 使用方通过 tool-<name> 插槽自定义展示（全状态均优先渲染并透传强类型参数与结果） */
const slotBody = computed(() => {
  const slot = di?.slots?.[`tool-${toolCall.name}`]
  return slot
    ? () => slot({ toolCall, args: parsedArgs.value, result: parsedResult.value })
    : undefined
})

/** 需要用户交互/展示的进行中状态 */
const needsInteraction = computed(() =>
  toolNeedsInteraction(toolCall, {
    tool: tool.value,
    hasCustomSlot: hasCustomSlot.value,
    di,
    parsedArgs: parsedArgs.value
  })
)

const isSettled = computed(() => isSettledStatus(toolCall.status))

const autoExpanded = computed(() => {
  if (!hasBody.value) return false
  return isSettled.value ? !shouldAutoCollapse.value : needsInteraction.value
})

const { expanded, setExpanded } = useAutoDisclosure({
  autoExpanded: () => autoExpanded.value,
  defaultExpanded: defaultExpanded === undefined ? undefined : defaultExpanded && hasBody.value,
  resetKey: () => toolCall.id
})

const isExpanded = computed({
  get: () => hasBody.value && expanded.value,
  set: (v: boolean) => {
    if (hasBody.value) setExpanded(v)
  }
})

/** 折叠后卸载内容 DOM：仅终态且非面板工具时启用 */
const destroyOnCollapse = computed(() => isSettled.value && !isPanel.value)

const handleOpenPanel = () => {
  emit('open-panel', toolCall.id)
}
</script>
