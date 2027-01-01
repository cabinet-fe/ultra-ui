<template>
  <FormControl>
    <u-dropdown
      v-if="!readonly"
      v-bind="$attrs"
      trigger="click"
      ref="dropdownRef"
      :class="[cls.b, cls.m(size), bem.is('disabled', disabled), bem.is('focus', dropdownVisible)]"
      :content-class="[cls.e('panel'), cls.em('panel', size), contentClass]"
      :content-style="contentStyle"
      :min-width="minWidth"
      :width="width"
      @mouseenter="hovered = true"
      @mouseleave="hovered = false"
      :disabled="disabled"
      @update:visible="handleDropdownVisible"
    >
      <template #trigger>
        <span :class="cls.e('placeholder')" v-if="!filterable && !model?.length">
          {{ placeholder }}
        </span>

        <div v-if="model?.length || filterable" :class="cls.e('tags')">
          <u-tag
            v-for="option of tags"
            :key="option[valueKey]"
            :closable="!disabled"
            size="small"
            @close="handleClose(option)"
          >
            {{ renderOptionLabel(option) }}
          </u-tag>
          <u-tag v-if="restTag" key="__rest__" size="small"> {{ restTag }}+ </u-tag>

          <input
            v-if="filterable"
            ref="inputRef"
            :class="cls.e('input')"
            v-model="queryString"
            :placeholder="model?.length ? '' : placeholder"
            :disabled="disabled"
            @click.stop="handleInputClick"
            @input="handleInput"
            @keydown.enter.prevent="handleCreateByEnter"
          />
        </div>

        <u-icon
          v-if="clearable && model?.length && hovered && !disabled"
          :class="cls.e('clear')"
          @click.stop="handleClear"
        >
          <Close />
        </u-icon>

        <u-icon :class="cls.e('arrow')" v-else><ArrowDown /></u-icon>
      </template>

      <template #content>
        <div :class="cls.e('content-header')">
          <u-checkbox
            :model-value="allChecked"
            :indeterminate="indeterminate"
            @update:model-value="handleCheckAll"
            :disabled="max !== undefined"
            :readonly="readonly"
          >
            全选
          </u-checkbox>

          <span> 已选 {{ model?.length }}/{{ max ?? options?.length ?? 0 }} </span>
        </div>

        <!--
        虚拟化启用时内容容器 height 由 useVirtualizer 命令式写入；
        模板不再绑定 totalSize，避免尺寸变化引起重渲染。
      -->
        <div v-if="loading" :class="cls.e('loading')">
          <ULoading type="dual-ring" />
        </div>
        <u-scroll
          tag="ul"
          :class="[cls.e('options')]"
          ref="scrollRef"
          v-else-if="options.length"
          :content-class="[cls.e('options-wrap'), bem.is('virtual', virtualEnabled)]"
        >
          <template v-if="virtualEnabled">
            <u-multi-select-option
              v-for="{ option, index, key, label, offset } of virtualOptions"
              :option="option"
              :disabled="isDisabled(option)"
              :key="key"
              :style="{ transform: `translateY(${offset}px)` }"
              @check="handleCheck(option, $event)"
              :checked="checkedSet.has(option)"
              :index="index"
              :measure-element="measureElement"
            >
              <slot v-bind="{ option, index }">
                {{ label }}
              </slot>
            </u-multi-select-option>
          </template>

          <template v-else>
            <u-multi-select-option
              v-for="(option, index) of options"
              :option="option"
              :disabled="isDisabled(option)"
              :key="getFieldValue(option, valueKey)"
              @check="handleCheck(option, $event)"
              :checked="checkedSet.has(option)"
            >
              <slot v-bind="{ option, index }">
                {{ renderOptionLabel(option) }}
              </slot>
            </u-multi-select-option>
          </template>
        </u-scroll>

        <div v-else :class="cls.e('empty')">
          <UEmpty />
        </div>
      </template>
    </u-dropdown>

    <div v-else-if="model?.length" :class="[cls.m(size), cls.e('readonly-tags')]">
      <div :class="cls.e('tags')">
        <ReadonlyTags :labels="getLabels(model)" :limit="readonlyVisibilityLimit" size="small" />
      </div>
    </div>

    <template v-else>
      {{ FORM_EMPTY_CONTENT }}
    </template>
    <template #preview="{ value }">
      <ReadonlyTags :labels="getLabels(value)" :limit="readonlyVisibilityLimit" size="small" />
    </template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl, useVirtualizer } from '@veltra/compositions'
import { ArrowDown, Close } from '@veltra/icons/normal'
import { useMultiSelectOptions } from '@veltra/ui-shared'
import {
  bem,
  fieldKey,
  FORM_EMPTY_CONTENT,
  getFieldValue,
  renderLabelTemplate
} from '@veltra/utils'
import {
  computed,
  nextTick,
  shallowRef,
  shallowReactive,
  watch,
  provide,
  useTemplateRef
} from 'vue'

import type {
  MultiSelectEmits,
  MultiSelectProps,
  ScrollExposed,
  DropdownExposed
} from '../../types'
import { ReadonlyTags } from '../_internal/readonly-tags'
import { UCheckbox } from '../checkbox'
import { UDropdown } from '../dropdown'
import { UEmpty } from '../empty'
import { UIcon } from '../icon'
import { ULoading } from '../loading'
import { UScroll } from '../scroll'
import { UTag } from '../tag'
import { MultiSelectDIKey } from './di'
import UMultiSelectOption from './multi-select-option.vue'

defineOptions({ name: 'UMultiSelect', inheritAttrs: false })

const props = withDefaults(defineProps<MultiSelectProps>(), {
  labelKey: 'label',
  valueKey: 'value',
  placeholder: '请选择',
  clearable: true,
  visibilityLimit: 3,
  disabled: undefined,
  readonly: undefined,
  minWidth: '220px'
})

const emitEvent = defineEmits<MultiSelectEmits>()
const localModel = defineModel<Array<string | number>>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const cls = bem('multi-select')

const labelKey = computed(() => fieldKey(props.labelKey, 'label'))
const valueKey = computed(() => fieldKey(props.valueKey, 'value'))

/** 选项展示文案：labelTemplate 渲染结果优先，未配置模板或引用字段缺失时回退 labelKey 取值 */
function renderOptionLabel(option: Record<string, any> | undefined) {
  if (!option) return undefined
  return renderLabelTemplate(props.labelTemplate, option) ?? getFieldValue(option, labelKey.value)
}

const scrollRef = shallowRef<ScrollExposed>()

const hovered = shallowRef(false)

const {
  queryString,
  loading,
  options,
  optionsMap,
  promoteTempOption,
  resolveEnterOption,
  removeCreatedOption,
  clearCreatedOptions
} = useMultiSelectOptions({ props, immediate: true })

const virtualEnabled = computed(() => options.value.length > 80)

const { virtualizer, items } = useVirtualizer({
  estimateSize: () => 40,
  count: computed(() => options.value.length),
  scrollEl: () => scrollRef.value?.containerRef ?? null,
  contentEl: () => (virtualEnabled.value ? (scrollRef.value?.contentRef ?? null) : null)
})

const virtualOptions = computed(() => {
  const _options = options.value
  return items.value.map((v) => {
    const option = _options[v.index]!
    const val = getFieldValue(option, valueKey.value)
    return {
      option,
      index: v.index,
      val,
      key: v.index,
      offset: v.start,
      label: renderOptionLabel(option)
    }
  })
})

const measureElement: (index: number, el: Element | null) => void = (index, el) =>
  virtualizer.measureElement(index, el)

const filterable = computed(() => {
  return props.filterable || props.creatable || typeof props.options === 'function'
})

const checkedSet = shallowReactive<Set<Record<string, any>>>(new Set())
const allChecked = computed(() => {
  return checkedSet.size === options.value.length
})
const indeterminate = computed(() => {
  return checkedSet.size > 0 && !allChecked.value
})

const dropdownRef = shallowRef<DropdownExposed>()

let internalChange = false

watch(
  [model, optionsMap],
  ([model, optionsMap]) => {
    if (internalChange) {
      internalChange = false
      return
    }
    checkedSet.clear()
    if (optionsMap.size && model?.length) {
      model.forEach((v) => {
        const option = optionsMap.get(v)
        option && checkedSet.add(option)
      })
    }
  },
  { immediate: true }
)

const emitChange = () => {
  emit('change', Array.from(checkedSet))
}

const tags = computed(() => {
  let tags: Record<string, any>[] = []
  let { visibilityLimit } = props
  if (visibilityLimit < 0) {
    visibilityLimit = 0
  }

  if (disabled.value || readonly.value) {
    visibilityLimit = model.value?.length ?? 0
  }

  model.value?.slice(0, visibilityLimit).forEach((k) => {
    const option = optionsMap.value.get(k)
    option && tags.push(option)
  })

  return tags
})

const restTag = computed(() => {
  return (model.value?.length ?? 0) - tags.value.length
})

function getLabels(values: (string | number)[]) {
  const map = optionsMap.value
  return values.map((value) => String(renderOptionLabel(map.get(value)) ?? value))
}

const dropdownVisible = shallowRef(false)

const inputRef = useTemplateRef<HTMLInputElement>('inputRef')

const handleDropdownVisible = (visible: boolean) => {
  dropdownVisible.value = visible
  if (!visible) {
    queryString.value = ''
  }
}

/**
 * 拦截输入区域的点击（@click.stop）：阻止 dropdown 的 trigger 开合切换，
 * 保持面板展开以不中断输入。
 */
const handleInputClick = () => {
  if (!dropdownVisible.value) dropdownRef.value?.open()
}

/**
 * 键入过滤词时确保面板展开。不监听 focus：模态弹框打开时会把焦点移入面板内
 * 第一个可聚焦元素（正是本输入框），监听 focus 会让下拉随弹框打开而自动展开。
 */
const handleInput = () => {
  if (!dropdownVisible.value) dropdownRef.value?.open()
}

/** 勾选后把焦点还给输入框，便于连续输入过滤 */
const refocusInput = () => {
  if (!filterable.value) return
  nextTick(() => inputRef.value?.focus())
}

const handleCheck = (option: Record<string, any>, checked: boolean) => {
  if (checked) {
    if (option.__isTemp && props.creatable) {
      const created = promoteTempOption(option)
      checkedSet.add(created)
      internalChange = true
      model.value = [...(model.value ?? []), getFieldValue(created, valueKey.value)!]
      queryString.value = ''
    } else if (!checkedSet.has(option)) {
      checkedSet.add(option)
      internalChange = true
      model.value = [...(model.value ?? []), getFieldValue(option, valueKey.value)!]
    }
  } else {
    checkedSet.delete(option)
    const val = getFieldValue(option, valueKey.value)
    internalChange = true
    model.value = (model.value ?? []).filter((v) => v !== val)
    removeCreatedOption(val)
  }

  emitChange()
  dropdownRef.value?.updateDropdown()
  refocusInput()
}

const handleCheckAll = (checked: boolean) => {
  if (checked) {
    options.value.forEach((option) => {
      if (!option.__isTemp) checkedSet.add(option)
    })
    internalChange = true
    model.value = Array.from(checkedSet).map((option) => getFieldValue(option, valueKey.value)!)
  } else {
    checkedSet.clear()
    internalChange = true
    model.value = []
    if (props.creatable) clearCreatedOptions()
  }

  emitChange()
  dropdownRef.value?.updateDropdown()
}

const handleClear = () => {
  checkedSet.clear()
  internalChange = true
  model.value = []
  if (props.creatable) clearCreatedOptions()
  emit('change', [])
}

const handleClose = (option: Record<string, any>) => {
  checkedSet.delete(option)
  const val = getFieldValue(option, valueKey.value)
  internalChange = true
  model.value = (model.value ?? []).filter((v) => v !== val)
  removeCreatedOption(val)
  emitChange()
}

const handleCreateByEnter = () => {
  if (!props.creatable) return
  const qs = queryString.value?.trim()
  if (!qs) return

  const option = resolveEnterOption(qs)
  if (!checkedSet.has(option)) {
    checkedSet.add(option)
    internalChange = true
    model.value = [...(model.value ?? []), getFieldValue(option, valueKey.value)!]
  }
  queryString.value = ''
  emitChange()
  dropdownRef.value?.updateDropdown()
}

const isDisabled = (option: Record<string, any>) => {
  const { max } = props
  return max !== undefined && checkedSet.size >= max && !checkedSet.has(option)
}

const optionClass = cls.e('option')
const rippleClass = cls.e('ripple')
const checkboxClass = cls.e('checkbox')

provide(MultiSelectDIKey, { optionClass, rippleClass, checkboxClass })
</script>
