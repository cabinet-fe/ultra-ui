<template>
  <FormControl>
    <template v-if="readonly">{{ displayedValue || FORM_EMPTY_CONTENT }}</template>

    <div
      v-else
      v-bind="$attrs"
      :class="[cls.b, cls.m(size), bem.is('disabled', disabled), bem.is('active', sheetVisible)]"
      :aria-expanded="sheetVisible"
      aria-haspopup="dialog"
      role="combobox"
      @click="handleTriggerClick"
    >
      <span v-if="$slots.prefix" :class="cls.e('prefix')">
        <slot name="prefix" />
      </span>

      <span :class="[cls.e('value'), bem.is('placeholder', !displayedValue)]">
        {{ displayedValue || placeholder }}
      </span>

      <span :class="cls.e('icons')">
        <button
          v-if="showClear"
          :class="cls.e('clear')"
          type="button"
          aria-label="清除"
          @click.stop="handleClear"
        >
          <Close />
        </button>
        <span v-else :class="cls.e('arrow')" aria-hidden="true">
          <ArrowDown />
        </span>
      </span>
    </div>

    <BottomSheet
      v-model:visible="sheetVisible"
      :title="placeholder"
      :content-class="contentClass"
      :content-style="contentStyle"
    >
      <div v-if="filterable" :class="cls.e('search')">
        <input
          ref="searchRef"
          v-model="queryString"
          :class="cls.e('search-input')"
          type="text"
          placeholder="搜索"
          enterkeyhint="search"
        />
      </div>

      <div v-if="loading" :class="cls.e('loading')">加载中...</div>

      <ul
        v-else-if="options.length"
        :class="[cls.e('options'), bem.is('grid', !!grid)]"
        :style="gridStyle"
      >
        <li
          v-for="(option, index) of options"
          :key="getFieldValue(option, valueKey)"
          :class="[cls.e('option'), bem.is('selected', isSelected(option))]"
          role="option"
          :aria-selected="isSelected(option)"
          @click="handleSelect(option)"
        >
          <slot :option :index>
            <span :class="cls.e('option-label')">
              {{ getFieldValue(option, labelKey) }}
            </span>
          </slot>

          <span v-if="isSelected(option) && !grid" :class="cls.e('check')" aria-hidden="true">
            <Check />
          </span>
        </li>
      </ul>

      <div v-else :class="cls.e('empty')">暂无数据</div>
    </BottomSheet>

    <template #preview="{ value }">{{
      getFieldValue(findOption(value), labelKey) ?? value
    }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { ArrowDown, Check, Close } from '@veltra/icons/normal'
import { useSelectOptions } from '@veltra/ui-shared'
import { FORM_EMPTY_CONTENT, getFieldValue } from '@veltra/utils'
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'

import { bem } from '../../shared/bem'
import type { SelectEmits, SelectProps } from '../../types/select'
import { BottomSheet } from '../_internal/bottom-sheet'

defineOptions({ name: 'USelect', inheritAttrs: false })

const props = withDefaults(defineProps<SelectProps>(), {
  labelKey: 'label',
  valueKey: 'value',
  placeholder: '请选择',
  clearable: true,
  disabled: undefined,
  readonly: undefined
})

defineSlots<{
  prefix?: () => any
  default?: (scope: { option: Record<string, any>; index: number }) => any
}>()

const cls = bem('select')

const emitEvent = defineEmits<SelectEmits>()
const localModel = defineModel<SelectProps['modelValue']>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const labelKey = computed(() => props.labelKey || 'label')
const valueKey = computed(() => props.valueKey || 'value')

const filterable = computed(() => props.filterable || typeof props.options === 'function')

const {
  queryString,
  loading,
  options,
  allOptions,
  temOptionsToCreatedOptions,
  clearCreatedOptions
} = useSelectOptions({ props, immediate: false })

/** 内部展示文案，仅由选项推导（未命中时展示 text 兜底）；经 update:text 通知父级 */
const label = shallowRef<string>()
const selected = shallowRef<Record<string, any>>()

const displayedValue = computed(() => {
  if (label.value) return label.value

  if (selected.value) return getFieldValue(selected.value, labelKey.value)
  // 未命中选项：优先展示 text 兜底文案，避免露出不可读的编码
  return props.text ?? String(model.value ?? '')
})

const sheetVisible = shallowRef(false)
const searchRef = useTemplateRef<HTMLInputElement>('searchRef')

/** 移动端无 hover：有值且可清除即展示清除按钮 */
const showClear = computed(() => {
  return props.clearable && !disabled.value && !!displayedValue.value
})

/** 选中临时选项后待转正标记：面板关闭后再落定，与 desktop 行为一致 */
let pendingTempPromote = false

/** 抑制内部写入引起的外部回显同步 */
let suppressEcho = false

/** 更新内部文案；值变化时 emit update:text（readonly 纯展示，不通知父级） */
function setLabel(next?: string) {
  if (label.value === next) return
  label.value = next
  if (!readonly.value) emit('update:text', next)
}

function findOption(value: unknown) {
  return allOptions.value.find((option) => getFieldValue(option, valueKey.value) === value)
}

function syncSelected(modelValue: any) {
  if (modelValue !== undefined && modelValue !== null && modelValue !== '') {
    selected.value = findOption(modelValue)
    if (selected.value) {
      setLabel(getFieldValue(selected.value, labelKey.value))
    } else if (props.text) {
      // 未命中但有 text 兜底：文案以父级为准，不回发
      label.value = undefined
    } else {
      // 未命中且无兜底：如实通知父级当前没有可展示文案
      setLabel(undefined)
    }
  } else {
    selected.value = undefined
    setLabel(undefined)
  }
}

// 回显：以 allOptions 匹配，避免过滤列表缺项时清掉已选文案
watch(
  [model, allOptions],
  ([modelValue]) => {
    if (suppressEcho) {
      suppressEcho = false
      return
    }
    syncSelected(modelValue)
  },
  { immediate: true }
)

watch(sheetVisible, (visible) => {
  if (visible) {
    // 关闭动画期间被重新打开时补一次转正，保证已选临时项落到完整列表
    promotePendingTemp()
    // 面板展开后清空查询并聚焦搜索框，可立即输入查询
    if (filterable.value) {
      queryString.value = ''
      nextTick(() => searchRef.value?.focus())
    }
  } else {
    // 面板关闭后再清空查询并转正临时项，避免列表瞬间恢复全量导致面板闪烁
    queryString.value = ''
    promotePendingTemp()
    suppressEcho = false
  }
})

/** 落定待转正的临时选项 */
function promotePendingTemp() {
  if (!pendingTempPromote) return
  pendingTempPromote = false
  temOptionsToCreatedOptions()
}

function isSelected(option: Record<string, any>) {
  if (selected.value === option) return true
  return getFieldValue(option, valueKey.value) === model.value
}

function handleTriggerClick() {
  if (disabled.value) return
  sheetVisible.value = true
}

/** 单选：写入值与文案后收起面板 */
function handleSelect(option: Record<string, any>) {
  const value = getFieldValue(option, valueKey.value)
  selected.value = option

  suppressEcho = true
  model.value = value
  setLabel(getFieldValue(option, labelKey.value))
  emit('change', option)

  if (option.__isTemp) {
    // 转正延迟到面板关闭后：动画期间保持过滤列表
    pendingTempPromote = true
  }

  sheetVisible.value = false
}

function handleClear() {
  selected.value = undefined
  setLabel(undefined)
  clearCreatedOptions()
  suppressEcho = true
  model.value = undefined
  emit('change', undefined)
}

const gridStyle = computed(() => {
  if (!props.grid) return undefined
  const cols = props.grid.cols
  const gap = props.grid.gap !== undefined ? `${props.grid.gap}px` : undefined
  return { gridTemplateColumns: `repeat(${cols}, minmax(0px, 1fr))`, rowGap: gap, columnGap: gap }
})
</script>
