<template>
  <FormControl>
    <u-dropdown
      v-if="!readonly"
      v-bind="$attrs"
      :class="[cls.b, bem.is('disabled', disabled)]"
      trigger="click"
      :content-class="[cls.e('panel'), cls.em('panel', size), contentClass]"
      :content-style="contentStyle"
      ref="dropdownRef"
      v-model:visible="dropdownVisible"
      :min-width="minWidth"
      :width="width"
      :disabled="disabled"
      @update:visible="handleDropdownVisible"
      @mouseenter="hovered = true"
      @mouseleave="hovered = false"
    >
      <template #trigger>
        <u-input
          ref="inputRef"
          :size="size"
          :disabled="disabled"
          :readonly="readonly"
          :placeholder="inputPlaceholder"
          :clearable="false"
          :model-value="inputValue"
          @update:model-value="handleQueryInput"
          :native-readonly="!filterable || !querying"
          @click.capture="handleTriggerClickCapture"
        >
          <template #prefix v-if="$slots.prefix">
            <slot name="prefix" />
          </template>
          <template #suffix>
            <u-icon
              v-if="showClear"
              :class="cls.e('clear')"
              title="清除"
              key="clear"
              @click.stop="handleClear"
            >
              <Close />
            </u-icon>
            <u-icon v-else :class="cls.e('arrow')" key="arrow"><ArrowDown /></u-icon>
          </template>
        </u-input>
      </template>
      <template #content>
        <div v-if="remoteLoading" :class="cls.e('loading')">
          <ULoading type="dual-ring" />
        </div>
        <u-tree
          v-else
          v-bind="treeProps"
          :data="treeData"
          :selected="model"
          @update:selected="handleSelect"
          ref="treeRef"
          selectable
          :class="cls.e('content-tree')"
          :slots="slots"
          scroll-to-view
        />
      </template>
    </u-dropdown>

    <template v-else>
      {{ displayText || FORM_EMPTY_CONTENT }}
    </template>
    <template #preview="{ value }">
      {{ renderNodeLabel(findNode(value)) ?? value }}
    </template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { debounce, dfs, o } from '@cat-kit/core'
import { useFormControl, useUserAction } from '@veltra/compositions'
import { ArrowDown, Close } from '@veltra/icons/normal'
import { bem, fieldKey, FORM_EMPTY_CONTENT, renderLabelTemplate } from '@veltra/utils'
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'

import type { TreeSelectProps, TreeSelectEmits, TreeExposed, InputExposed } from '../../types'
import { UDropdown } from '../dropdown'
import { UIcon } from '../icon'
import { UInput } from '../input'
import { ULoading } from '../loading'
import { UTree } from '../tree'
import type { TreeSlotsScope } from '../tree/di'

defineOptions({ name: 'UTreeSelect', inheritAttrs: false })

const props = withDefaults(defineProps<TreeSelectProps>(), {
  valueKey: 'value',
  placeholder: '请选择',
  expandAll: false,
  clearable: true,
  disabled: undefined,
  readonly: undefined,
  filterable: false,
  minWidth: '280px'
})

const emitEvent = defineEmits<TreeSelectEmits>()
const localModel = defineModel<string | number>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const slots = defineSlots<{ default?: (props: TreeSlotsScope) => any; prefix?: () => any }>()

const treeProps = computed(() => {
  return o(props as Record<string, any>).omit([
    'tips',
    'field',
    'placeholder',
    'disabled',
    'label',
    'labelWidth',
    'labelPosition',
    'rules',
    'span',
    'text',
    'readonly',
    'modelValue',
    'data',
    'contentClass',
    'contentStyle',
    'minWidth',
    'width'
  ])
})

const cls = bem('tree-select')

const labelKey = computed(() => fieldKey(props.labelKey, 'label'))
const valueKey = computed(() => fieldKey(props.valueKey, 'value'))

/** 节点展示文案：labelTemplate 渲染结果优先，未配置模板或引用字段缺失时回退 labelKey 取值 */
function renderNodeLabel(data: Record<string, any> | undefined | null) {
  if (!data) return undefined
  return renderLabelTemplate(props.labelTemplate, data) ?? o(data).get(labelKey.value)
}

/** update:text 回发文案：显式配置 labelKey 时取原始取值；未配置时模板渲染结果即标签，与展示文案一致 */
function nodeEmitText(data: Record<string, any>) {
  return props.labelKey === undefined ? renderNodeLabel(data) : o(data).get(labelKey.value)
}

const filterable = computed(() => props.filterable || typeof props.data === 'function')

const qs = shallowRef('')

const treeRef = shallowRef<TreeExposed>()

const remoteData = shallowRef<Record<string, any>[]>()

const treeData = computed(() => (typeof props.data === 'function' ? remoteData.value : props.data))

const remoteLoading = shallowRef(false)
/** 远程请求序号；响应返回时序号不一致说明已有更新的请求，结果作废 */
let remoteSeq = 0

const debouncedRemoteSearch = debounce(
  async (
    query: string,
    dataFn: (qs: string) => Promise<Record<string, any>[]> | Record<string, any>[]
  ) => {
    const seq = ++remoteSeq
    remoteLoading.value = true
    try {
      const data = await dataFn(query)
      // 响应到达时查询词可能已变化或已有更新的请求，过期结果直接丢弃
      if (seq !== remoteSeq || query !== qs.value) return
      remoteData.value = data ?? []
      // 搜索结果展示完整命中路径，与本地过滤自动展开祖先的行为对齐
      if (query) nextTick(() => treeRef.value?.expandAll())
    } finally {
      if (seq === remoteSeq) remoteLoading.value = false
    }
  },
  200
)

watch(
  [qs, () => props.data],
  ([query, data]) => {
    if (typeof data === 'function') {
      debouncedRemoteSearch(query, data)
      return
    }
    treeRef.value?.filter(query)
  },
  { immediate: true }
)

/** 内部展示文案，仅由 data 推导（未命中时展示 text 兜底）；经 update:text 通知父级 */
const label = shallowRef<string>()

const displayText = computed(() => {
  if (!(model.value || model.value === 0)) return undefined
  return label.value ?? props.text
})

const dropdownVisible = shallowRef(false)

/**
 * 是否处于查询态：决定触发输入框显示查询串还是选中标签。
 * 与面板可见状态解耦 —— 选择后立即退出查询态，
 * 不等面板关闭动画结束（否则显示值会延迟一个动画时长才恢复）。
 */
const querying = shallowRef(false)

const inputRef = useTemplateRef<InputExposed>('inputRef')

/** 更新内部文案；值变化时 emit update:text（readonly 纯展示，不通知父级）。next：展示文案（模板渲染结果）；text：回发文案（见 nodeEmitText），缺省同 next */
function setLabel(next?: string, text: string | undefined = next) {
  if (label.value === next) return
  label.value = next
  if (!readonly.value) emit('update:text', text)
}

const inputValue = computed(() => {
  if (filterable.value && querying.value) return qs.value
  return displayText.value
})

/** 查询态下已选标签降级为占位提示 */
const inputPlaceholder = computed(() => {
  if (filterable.value && querying.value && displayText.value) {
    return displayText.value
  }
  return props.placeholder
})

function handleQueryInput(value: string) {
  if (!filterable.value) return
  qs.value = value
}

const hovered = shallowRef(false)

const showClear = computed(() => {
  if (!props.clearable || disabled.value || !hovered.value) return false
  return !!displayText.value
})

/**
 * 点击输入框时在 capture 阶段完成开合。
 * 过滤模式只打开、不关闭，避免打断输入；非过滤模式切换开合。
 * 箭头和留白仍交给 dropdown 的 click。
 */
function handleTriggerClickCapture(e: MouseEvent) {
  if (disabled.value) return
  if (!(e.target instanceof HTMLInputElement)) return

  // 与 USelect 相同：避免 Vue 吞掉同一毫秒内后绑定的 bubble click。
  e.stopPropagation()
  if (filterable.value) {
    if (!dropdownVisible.value) dropdownRef.value?.open()
    return
  }
  if (dropdownVisible.value) dropdownRef.value?.close()
  else dropdownRef.value?.open()
}

watch(dropdownVisible, (visible) => {
  if (visible && filterable.value) {
    querying.value = true
    nextTick(() => inputRef.value?.el?.focus())
  } else if (!visible) {
    querying.value = false
  }
})

const dropdownRef = shallowRef<InstanceType<typeof UDropdown>>()

const { userAction, isUserActive } = useUserAction()

const handleClear = userAction(() => {
  model.value = ''
  setLabel(undefined)
  emit('clear')
  emit('change', undefined)
})

function findNode(value: string | number) {
  let found: Record<string, any> | undefined
  for (const item of treeData.value ?? []) {
    dfs(
      item,
      (node) => {
        if (node[valueKey.value] !== value) return
        found = node
        return true
      },
      props.childrenKey
    )
    if (found) return found
  }
}

/** 外部回显：按 data 查找 label（O(n)）；用户动作期内跳过 */
watch(
  [treeData, model],
  ([data, modelVal]) => {
    if (isUserActive()) return
    if (modelVal === undefined || modelVal === null || modelVal === '') {
      setLabel(undefined)
      return
    }

    // 数据未就绪（远程加载等）：保留现有文案与父级 text 兜底，避免中途被清空
    if (!data?.length) return

    const node = findNode(modelVal)
    if (node) {
      setLabel(renderNodeLabel(node), nodeEmitText(node))
    } else if (props.text) {
      // 未命中但有 text 兜底：文案以父级为准，不回发
      label.value = undefined
    } else {
      // 未命中且无兜底：如实通知父级当前没有可展示文案
      setLabel(undefined)
    }
  },
  { immediate: true }
)

/** 用户选择：O(1) 写入值与文案，跳过 data 回显查找 */
const handleSelect = userAction(
  (selected?: string | number, selectedData?: Record<string, any>) => {
    model.value = selected ?? ''

    if (selectedData) {
      setLabel(renderNodeLabel(selectedData), nodeEmitText(selectedData))
    } else {
      setLabel(undefined)
    }

    emit('change', selectedData)
    // 立即退出查询态，输入框同步恢复显示选中标签
    querying.value = false
    qs.value = ''
    dropdownRef.value?.close()
  }
)
const handleDropdownVisible = (visible: boolean) => {
  if (!visible) {
    qs.value = ''
  }
}
</script>
