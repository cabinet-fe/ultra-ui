<template>
  <FormControl>
    <u-dropdown
      v-if="!readonly"
      v-bind="$attrs"
      trigger="click"
      :class="[cls.b, bem.is('disabled', disabled), bem.is('focus', dropdownVisible)]"
      ref="dropdownRef"
      v-model:visible="dropdownVisible"
      :content-class="[cls.e('panel'), cls.em('panel', size), contentClass]"
      :content-style="contentStyle"
      :disabled="disabled"
      :min-width="minWidth"
      :width="width"
      @keydown="handleKeydown"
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
          @keydown="handleKeydown"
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
            <u-icon v-else :class="cls.e('arrow')" key="arrow">
              <ArrowDown />
            </u-icon>
          </template>
        </u-input>
      </template>

      <template #content>
        <!--
        单选列表。虚拟化启用时，内容容器 height 由 useVirtualizer 命令式写入；
        此处 content-style 仅承担 grid 相关样式，避免 height 变化触发模板重渲染。
      -->
        <div v-if="loading" :class="cls.e('loading')">
          <ULoading type="dual-ring" />
        </div>
        <u-scroll
          v-else-if="options.length"
          tag="ul"
          :class="cls.e('options')"
          ref="scrollRef"
          :content-class="[
            cls.e('options-wrap'),
            bem.is('virtual', virtualEnabled),
            bem.is('grid', !!grid)
          ]"
          :content-style="{
            gridTemplateColumns: grid ? `repeat(${grid.cols}, minmax(0px, 1fr))` : undefined,
            gridGap: grid ? withUnit(grid.gap, 'px') : undefined
          }"
        >
          <template v-if="virtualEnabled">
            <!-- @vue-ignore -->
            <li
              v-for="{ option, index, val, label, key, offset } of virtualOptions"
              :class="[optionClass, bem.is('selected', index === currentIndex)]"
              @click="handleSelect(option, index)"
              :key="key"
              :style="{ transform: `translateY(${offset}px)` }"
              :data-index="index"
              :ref="(el) => measureElement(index, el as Element | null)"
            >
              <slot v-bind="{ option, index }">
                {{ label }}
              </slot>
            </li>
          </template>

          <template v-else>
            <li
              v-for="(option, index) of options"
              :class="[optionClass, bem.is('selected', index === currentIndex)]"
              @click="handleSelect(option, index)"
              :data-index="index"
              :title="renderOptionLabel(option)"
              :key="getFieldValue(option, valueKey)"
            >
              <slot v-bind="{ option, index }">
                {{ renderOptionLabel(option) }}
              </slot>
            </li>
          </template>
        </u-scroll>

        <div v-else :class="cls.e('empty')">
          <UEmpty />
        </div>
      </template>
    </u-dropdown>

    <template v-else>
      {{ displayedValue || FORM_EMPTY_CONTENT }}
    </template>
    <template #preview="{ value }">
      {{ renderOptionLabel(allOptions[findOptionIndex(value)]) ?? value }}
    </template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl, useUserAction, useVirtualizer } from '@veltra/compositions'
import { ArrowDown, Close } from '@veltra/icons/normal'
import { useSelectOptions } from '@veltra/ui-shared'
import {
  bem,
  fieldKey,
  FORM_EMPTY_CONTENT,
  getFieldValue,
  renderLabelTemplate,
  scrollIntoContainerView,
  withUnit
} from '@veltra/utils'
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'

import type {
  SelectEmits,
  SelectProps,
  _SelectExposed,
  DropdownExposed,
  InputExposed,
  ScrollExposed
} from '../../types'
import { UDropdown } from '../dropdown'
import { UEmpty } from '../empty'
import { UIcon } from '../icon'
import { UInput } from '../input'
import { ULoading } from '../loading'
import { UScroll } from '../scroll'
import { useKeyboard } from './use-keyboard'

defineOptions({ name: 'USelect', inheritAttrs: false })

const props = withDefaults(defineProps<SelectProps>(), {
  valueKey: 'value',
  placeholder: '请选择',
  clearable: true,
  disabled: undefined,
  readonly: undefined
})

const emitEvent = defineEmits<SelectEmits>()
const localModel = defineModel<any>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

defineSlots<{
  prefix?: () => any
  default?: (scope: { option: Record<string, any>; index: number }) => any
}>()

const cls = bem('select')

const labelKey = computed(() => fieldKey(props.labelKey, 'label'))
const valueKey = computed(() => fieldKey(props.valueKey, 'value'))

/** 选项展示文案：labelTemplate 渲染结果优先，未配置模板或引用字段缺失时回退 labelKey 取值 */
function renderOptionLabel(option: Record<string, any> | undefined) {
  if (!option) return undefined
  return renderLabelTemplate(props.labelTemplate, option) ?? getFieldValue(option, labelKey.value)
}

/** update:text 回发文案：显式配置 labelKey 时取原始取值；未配置时模板渲染结果即标签，与展示文案一致 */
function optionEmitText(option: Record<string, any>) {
  return props.labelKey === undefined
    ? renderOptionLabel(option)
    : getFieldValue(option, labelKey.value)
}

const optionClass = cls.e('option')

const currentIndex = shallowRef(-1)
/** 内部展示文案，仅由选项推导（未命中时展示 text 兜底）；经 update:text 通知父级 */
const label = shallowRef<string>()
const selected = shallowRef<Record<string, any>>()

const displayedValue = computed(() => {
  if (label.value) return label.value

  if (selected.value) return renderOptionLabel(selected.value)
  // 未命中选项：优先展示 text 兜底文案，避免露出不可读的编码
  return props.text ?? String(model.value ?? '')
})

const dropdownRef = shallowRef<DropdownExposed>()
const scrollRef = shallowRef<ScrollExposed>()
const inputRef = useTemplateRef<InputExposed>('inputRef')

const filterable = computed(() => {
  return props.filterable || typeof props.options === 'function'
})

const {
  queryString,
  loading,
  options,
  allOptions,
  temOptionsToCreatedOptions,
  clearCreatedOptions
} = useSelectOptions({ props, immediate: true })

const dropdownVisible = shallowRef(false)

/** 选中临时选项后待转正标记:面板关闭后再落定,避免关闭动画期间列表恢复全量导致面板变长 */
let pendingTempPromote = false

/**
 * 是否处于查询态：决定触发输入框显示查询串还是选中标签。
 * 与面板可见状态解耦 —— 选择后立即退出查询态，
 * 不等面板关闭动画结束（否则显示值会延迟一个动画时长才恢复）。
 */
const querying = shallowRef(false)

const inputValue = computed(() => {
  if (filterable.value && querying.value) return queryString.value
  return displayedValue.value
})

/** 查询态下已选标签降级为占位提示 */
const inputPlaceholder = computed(() => {
  if (filterable.value && querying.value && displayedValue.value) {
    return displayedValue.value
  }
  return props.placeholder
})

function handleQueryInput(value: string) {
  if (!filterable.value) return
  queryString.value = value
}

const hovered = shallowRef(false)

const showClear = computed(() => {
  return props.clearable && !disabled.value && hovered.value && !!displayedValue.value
})

/**
 * 点击输入框时在 capture 阶段完成开合。
 * 过滤模式只打开、不关闭，避免打断输入；非过滤模式切换开合。
 * 箭头和留白仍交给 dropdown 的 click。
 */
function handleTriggerClickCapture(e: MouseEvent) {
  if (disabled.value) return
  if (!(e.target instanceof HTMLInputElement)) return

  // capture 与 dropdown 的 bubble click 会在同一毫秒内先后绑定。
  // Vue 会丢掉后绑定的那个，非过滤模式下面板就打不开。开合放在先执行的 capture 里。
  e.stopPropagation()
  if (filterable.value) {
    if (!dropdownVisible.value) dropdownRef.value?.open()
    return
  }
  if (dropdownVisible.value) dropdownRef.value?.close()
  else dropdownRef.value?.open()
}

const { userAction, isUserActive } = useUserAction()

/** 更新内部文案；值变化时 emit update:text（readonly 纯展示，不通知父级）。next：展示文案（模板渲染结果）；text：回发文案（见 optionEmitText），缺省同 next */
function setLabel(next?: string, text: string | undefined = next) {
  if (label.value === next) return
  label.value = next
  if (!readonly.value) emit('update:text', text)
}

function findOptionIndex(value: unknown) {
  return allOptions.value.findIndex((option) => getFieldValue(option, valueKey.value) === value)
}

/** 按 modelValue 与完整选项列表同步高亮索引、选中项与显示标签（外部回显用，O(n)） */
function syncSelected(modelValue: any) {
  // 查询输入期间高亮第一项（创建模式下通常是临时项，便于回车创建）
  if (queryString.value) {
    currentIndex.value = options.value.length ? 0 : -1
    return
  }

  if (!allOptions.value.length) return

  if (modelValue !== undefined && modelValue !== null && modelValue !== '') {
    currentIndex.value = findOptionIndex(modelValue)
    selected.value = allOptions.value[currentIndex.value]
    if (selected.value) {
      setLabel(renderOptionLabel(selected.value), optionEmitText(selected.value))
    } else if (props.text) {
      // 未命中但有 text 兜底：文案以父级为准，不回发
      label.value = undefined
    } else {
      // 未命中且无兜底：如实通知父级当前没有可展示文案
      setLabel(undefined)
    }
  } else {
    currentIndex.value = -1
    selected.value = undefined
    setLabel(undefined)
  }
}

// 回显：以 allOptions 匹配，避免过滤列表缺项时清掉已选文案；用户动作期内跳过
watch(
  [model, allOptions],
  ([modelValue]) => {
    if (isUserActive()) return
    syncSelected(modelValue)
  },
  { immediate: true }
)

// 过滤时单独同步高亮（allOptions 不变，不会触发上方回显 watch）
watch([queryString, options], () => {
  if (!queryString.value) return
  currentIndex.value = options.value.length ? 0 : -1
})

const baseVirtualEnabled = computed(() => options.value.length > 80)
const virtualEnabled = computed(() => baseVirtualEnabled.value && !props.grid)

const { virtualizer, items } = useVirtualizer({
  count: computed(() => options.value.length),
  scrollEl: () => scrollRef.value?.containerRef ?? null,
  contentEl: () => (virtualEnabled.value ? (scrollRef.value?.contentRef ?? null) : null),
  gap: 4,
  estimateSize: () => 40
})

const virtualOptions = computed(() => {
  const _options = options.value
  return items.value.map((item) => {
    const option = _options[item.index]!
    return {
      option,
      index: item.index,
      label: renderOptionLabel(option),
      val: getFieldValue(option, valueKey.value),
      key: item.index,
      offset: item.start
    }
  })
})

const measureElement: (index: number, el: Element | null) => void = (index, el) =>
  virtualizer.measureElement(index, el)

function scrollTo(index: number): void {
  virtualizer.scrollToIndex(index, { align: 'center' })
}

watch([scrollRef, virtualEnabled], ([scroll, virtualEnabled]) => {
  if (!scroll || model.value == null) return

  if (virtualEnabled) {
    const index = options.value.findIndex((option) => option === selected.value)
    index !== -1 && dropdownVisible.value && nextTick(() => scrollTo(index))
  } else {
    const selectedEl = scroll?.contentRef?.getElementsByClassName('is-selected')[0]
    if (selectedEl) {
      scrollIntoContainerView(selectedEl as HTMLElement, scroll.containerRef ?? null)
    }
  }
})

/** 落定待转正的临时选项（面板 DOM 已卸载，列表恢复全量用户不可见） */
function promotePendingTemp() {
  if (!pendingTempPromote) return
  pendingTempPromote = false
  temOptionsToCreatedOptions()
}

watch(dropdownVisible, (visible) => {
  if (visible) {
    // 关闭动画期间被重新打开时补一次转正，保证已选临时项落到完整列表
    promotePendingTemp()
    if (filterable.value) {
      queryString.value = ''
      querying.value = true
      nextTick(() => inputRef.value?.el?.focus())
    }
  } else {
    // 面板完全关闭（动画结束、DOM 卸载）后才清空查询串并转正，关闭动画期间列表保持过滤态
    querying.value = false
    queryString.value = ''
    promotePendingTemp()
  }
})

/** 单选：用户动作内 O(1) 写入值与文案，跳过 modelValue 回显的 O(n) 查找 */
const handleSelect = userAction((option: Record<string, any>, _index: number) => {
  const value = getFieldValue(option, valueKey.value)
  selected.value = option

  model.value = value
  setLabel(renderOptionLabel(option), optionEmitText(option))
  emit('change', option)
  if (option.__isTemp) {
    // 转正延迟到面板关闭后：动画期间保持过滤列表，避免列表瞬间恢复全量导致面板变长闪烁
    pendingTempPromote = true
  }
  // 立即退出查询态，输入框同步恢复显示选中标签；查询串保留至面板关闭，避免关闭动画期间列表恢复全量
  querying.value = false
  // 按当前列表定位高亮（临时项尚未转正，仍在过滤列表中，通常为 0）
  currentIndex.value = options.value.findIndex(
    (item) => getFieldValue(item, valueKey.value) === value
  )
  if (currentIndex.value >= 0) {
    selected.value = options.value[currentIndex.value]
  }
  dropdownRef.value?.close()
})

const handleClear = userAction(() => {
  selected.value = undefined
  currentIndex.value = -1
  setLabel(undefined)
  clearCreatedOptions()
  model.value = undefined
  emit('change', undefined)
})

function getCurrentEl() {
  return scrollRef.value?.contentRef?.querySelector('li.is-selected') as HTMLElement | undefined
}

const { handleKeydown } = useKeyboard({
  options,
  currentIndex,
  selectOption: handleSelect,
  getCurrentEl
})
</script>
