<template>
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
</template>

<script lang="ts" setup>
import './style'
import { debounce, dfs, o } from '@cat-kit/core'
import { useFormFallbackProps, useUserAction } from '@veltra/compositions'
import { ArrowDown, Close } from '@veltra/icons/normal'
import {
  TREE_SELECT_REMOTE_DEBOUNCE,
  createRemoteTreeLoader,
  isTreeSelectLoader,
  resolveTreeSelectLabelUpdate,
  treeSelectFilterable
} from '@veltra/ui-shared/tree-select/logic.ts'
import { bem, fieldKey, FORM_EMPTY_CONTENT, renderLabelTemplate } from '@veltra/utils'
import { injectFormContext } from '@veltra/utils'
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

const emit = defineEmits<TreeSelectEmits>()

const slots = defineSlots<{ default?: (props: TreeSlotsScope) => any; prefix?: () => any }>()

const treeProps = computed(() => {
  return o(props as Record<string, any>).omit([
    'tips',
    'field',
    'placeholder',
    'disabled',
    'label',
    'text',
    'readonly',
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

const filterable = computed(() => treeSelectFilterable(props.filterable, props.data))

const qs = shallowRef('')

const treeRef = shallowRef<TreeExposed>()

const remoteData = shallowRef<Record<string, any>[]>()

const treeData = computed(() => (typeof props.data === 'function' ? remoteData.value : props.data))

const remoteLoading = shallowRef(false)
const remoteTree = createRemoteTreeLoader()

const debouncedRemoteSearch = debounce(
  async (
    query: string,
    dataFn: (qs: string) => Promise<Record<string, any>[]> | Record<string, any>[]
  ) => {
    const id = remoteTree.start()
    remoteLoading.value = true
    try {
      const data = await dataFn(query)
      const accepted = remoteTree.accept(id, query, qs.value, data)
      // 响应到达时查询词可能已变化或已有更新的请求，过期结果直接丢弃
      if (!accepted) return
      remoteData.value = accepted
      // 搜索结果展示完整命中路径，与本地过滤自动展开祖先的行为对齐
      if (query) nextTick(() => treeRef.value?.expandAll())
    } finally {
      if (remoteTree.isCurrent(id)) remoteLoading.value = false
    }
  },
  TREE_SELECT_REMOTE_DEBOUNCE
)

watch(
  [qs, () => props.data],
  ([query, data]) => {
    if (isTreeSelectLoader(data)) {
      debouncedRemoteSearch(query, data)
      return
    }
    treeRef.value?.filter(query)
  },
  { immediate: true }
)

const model = defineModel<string | number>()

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

const { formProps } = injectFormContext()

const { size, disabled, readonly } = useFormFallbackProps([formProps ?? {}, props])

const dropdownRef = shallowRef<InstanceType<typeof UDropdown>>()

const { userAction, isUserActive } = useUserAction()

const handleClear = userAction(() => {
  model.value = ''
  setLabel(undefined)
  emit('clear')
  emit('change', undefined)
})

/** 外部回显：按 data 查找 label（O(n)）；用户动作期内跳过 */
watch(
  [treeData, model],
  ([data, modelVal]) => {
    if (isUserActive()) return

    let matched: { label?: string; text?: string } | undefined
    if (data?.length) {
      const childrenKey = props.childrenKey ?? 'children'
      data.some((item) => {
        let founded = false
        dfs(
          item,
          (record) => {
            if (record[valueKey.value] === modelVal) {
              matched = { label: renderNodeLabel(record), text: nodeEmitText(record) }
              founded = true
              return true
            }
          },
          childrenKey
        )
        return founded
      })
    }

    const update = resolveTreeSelectLabelUpdate({
      modelValue: modelVal,
      dataEmpty: !data?.length,
      holdWhenDataEmpty: true,
      matched,
      fallbackText: props.text
    })
    if (update.type === 'hold') return
    if (update.type === 'fallback') {
      // 未命中但有 text 兜底：文案以父级为准，不回发
      label.value = undefined
      return
    }
    if (update.type === 'set') {
      setLabel(update.label, update.text)
      return
    }
    setLabel(undefined)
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
